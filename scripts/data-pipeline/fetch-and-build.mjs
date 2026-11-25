#!/usr/bin/env node
/**
 * Data-import pipeline for @mahfuzar/bd-geo.
 * Fetches official/open-licensed Bangladesh administrative & boundary datasets,
 * normalizes English/Bangla names, validates coordinates and hierarchy,
 * and outputs optimized JSON files under src/data/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const RAW_DIR = path.join(__dirname, 'raw');
const DATA_DIR = path.join(ROOT, 'src/data');

const SOURCES = {
  divisions: 'https://raw.githubusercontent.com/nuhil/bangladesh-geocode/master/divisions/divisions.json',
  districts: 'https://raw.githubusercontent.com/nuhil/bangladesh-geocode/master/districts/districts.json',
  upazilas: 'https://raw.githubusercontent.com/nuhil/bangladesh-geocode/master/upazilas/upazilas.json',
  unions: 'https://raw.githubusercontent.com/nuhil/bangladesh-geocode/master/unions/unions.json',
  adm1Meta: 'https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM1/',
  adm2Meta: 'https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM2/',
  adm3Meta: 'https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM3/',
};

function slugify(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeBangla(text) {
  return String(text || '').trim().normalize('NFC');
}

function parseCoord(val) {
  if (val === null || val === undefined || val === '') return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? Number(n.toFixed(6)) : undefined;
}

function isValidBdCoord(lat, lon) {
  if (lat === undefined || lon === undefined) return false;
  return lat >= 20.0 && lat <= 27.0 && lon >= 87.5 && lon <= 93.0;
}

async function fetchJson(url, cacheName) {
  const cachePath = path.join(RAW_DIR, cacheName);
  try {
    const cached = await fs.readFile(cachePath, 'utf8');
    return JSON.parse(cached);
  } catch {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
    const text = await res.text();
    await fs.writeFile(cachePath, text, 'utf8');
    return JSON.parse(text);
  }
}

function extractPhpMyAdminTable(json) {
  const table = Array.isArray(json) ? json.find((x) => x.type === 'table') : null;
  if (!table || !Array.isArray(table.data)) {
    throw new Error('Unexpected JSON structure from nuhil/bangladesh-geocode');
  }
  return table.data;
}

function roundCoords(coords, precision = 5) {
  if (typeof coords[0] === 'number') {
    return coords.map((n, idx) => (idx < 2 ? Number(n.toFixed(precision)) : n));
  }
  return coords.map((c) => roundCoords(c, precision));
}

function computeBBox(geometry) {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;

  function visit(coords) {
    if (typeof coords[0] === 'number') {
      const [lon, lat] = coords;
      if (lon < minLon) minLon = lon;
      if (lat < minLat) minLat = lat;
      if (lon > maxLon) maxLon = lon;
      if (lat > maxLat) maxLat = lat;
      return;
    }
    for (const c of coords) visit(c);
  }

  visit(geometry.coordinates);
  return [
    Number(minLon.toFixed(5)),
    Number(minLat.toFixed(5)),
    Number(maxLon.toFixed(5)),
    Number(maxLat.toFixed(5)),
  ];
}

// Map common spelling variants between geoBoundaries (BBS/OCHA) and nuhil/bangladesh-geocode
const NAME_ALIASES = new Map([
  ['barisal', 'barishal'],
  ['chittagong', 'chattogram'],
  ['rajshani', 'rajshahi'],
  ['comilla', 'cumilla'],
  ['bogra', 'bogura'],
  ['jessore', 'jashore'],
  ['brahmanbaria', 'brahmanbaria'],
  ['brahamanbaria', 'brahmanbaria'],
  ['chapainawabganj', 'chapainababganj'],
  ['chapai nawabganj', 'chapainababganj'],
  ['nawabganj', 'chapainababganj'],
  ['maulvibazar', 'moulvibazar'],
  ['netrakona', 'netrokona'],
  ['coxs bazar', 'coxs-bazar'],
  ['cox s bazar', 'coxs-bazar'],
  ['jhalokati', 'jhalokathi'],
  ['khagrachhari', 'khagrachari'],
  ['rangamati', 'rangamati'],
  ['bandarban', 'bandarban'],
  ['narayanganj', 'narayanganj'],
  ['narsingdi', 'narsingdi'],
  ['shariatpur', 'shariatpur'],
  ['kishoreganj', 'kishoreganj'],
  ['sirajganj', 'sirajganj'],
  ['gaibandha', 'gaibandha'],
  ['thakurgaon', 'thakurgaon'],
  ['panchagarh', 'panchagarh'],
  ['lalmonirhat', 'lalmonirhat'],
  ['nilphamari', 'nilphamari'],
  ['kurigram', 'kurigram'],
  ['habiganj', 'habiganj'],
  ['sunamganj', 'sunamganj'],
  ['moulvibazar', 'moulvibazar'],
]);

function canonicalMatchKey(name) {
  const base = slugify(name).replace(/-/g, ' ');
  return slugify(NAME_ALIASES.get(base) || base);
}

async function main() {
  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.mkdir(DATA_DIR, { recursive: true });

  console.log('Fetching administrative datasets...');
  const [rawDivs, rawDists, rawUpas, rawUnions] = await Promise.all([
    fetchJson(SOURCES.divisions, 'divisions.json').then(extractPhpMyAdminTable),
    fetchJson(SOURCES.districts, 'districts.json').then(extractPhpMyAdminTable),
    fetchJson(SOURCES.upazilas, 'upazilas.json').then(extractPhpMyAdminTable),
    fetchJson(SOURCES.unions, 'unions.json').then(extractPhpMyAdminTable),
  ]);

  // 1. Divisions
  const divByRawId = new Map();
  const divisions = rawDivs.map((row) => {
    const id = slugify(row.name);
    const lat = parseCoord(row.lat);
    const lon = parseCoord(row.lon);
    const entity = {
      id,
      legacyId: Number(row.id),
      code: row.bbs_code || undefined,
      name: row.name.trim(),
      bnName: normalizeBangla(row.bn_name),
      level: 'division',
      latitude: isValidBdCoord(lat, lon) ? lat : undefined,
      longitude: isValidBdCoord(lat, lon) ? lon : undefined,
      url: row.url || undefined,
    };
    divByRawId.set(String(row.id), entity);
    return entity;
  });

  // 2. Districts
  const distByRawId = new Map();
  const usedDistIds = new Set();
  const districts = rawDists.map((row) => {
    const parent = divByRawId.get(String(row.division_id));
    if (!parent) throw new Error(`Orphan district ${row.name} (division_id=${row.division_id})`);
    let id = slugify(row.name);
    if (usedDistIds.has(id)) id = `${parent.id}-${id}`;
    usedDistIds.add(id);

    const lat = parseCoord(row.lat);
    const lon = parseCoord(row.lon);
    const entity = {
      id,
      legacyId: Number(row.id),
      code: row.bbs_code || undefined,
      name: row.name.trim(),
      bnName: normalizeBangla(row.bn_name),
      level: 'district',
      parentId: parent.id,
      divisionId: parent.id,
      latitude: isValidBdCoord(lat, lon) ? lat : undefined,
      longitude: isValidBdCoord(lat, lon) ? lon : undefined,
      url: row.url || undefined,
    };
    distByRawId.set(String(row.id), entity);
    return entity;
  });

  // 3. Upazilas
  const upaByRawId = new Map();
  const usedUpaIds = new Set();
  const upazilas = rawUpas.map((row) => {
    const parent = distByRawId.get(String(row.district_id));
    if (!parent) throw new Error(`Orphan upazila ${row.name} (district_id=${row.district_id})`);
    let id = slugify(row.name);
    if (usedUpaIds.has(id)) id = `${parent.id}-${id}`;
    if (usedUpaIds.has(id)) id = `${id}-${row.id}`;
    usedUpaIds.add(id);

    const lat = parseCoord(row.lat);
    const lon = parseCoord(row.lon);
    const entity = {
      id,
      legacyId: Number(row.id),
      code: row.bbs_code || undefined,
      name: row.name.trim(),
      bnName: normalizeBangla(row.bn_name),
      level: 'upazila',
      parentId: parent.id,
      districtId: parent.id,
      divisionId: parent.divisionId,
      latitude: isValidBdCoord(lat, lon) ? lat : undefined,
      longitude: isValidBdCoord(lat, lon) ? lon : undefined,
      url: row.url || undefined,
    };
    upaByRawId.set(String(row.id), entity);
    return entity;
  });

  // 4. Unions
  const usedUnionIds = new Set();
  const unions = rawUnions.map((row) => {
    const parent = upaByRawId.get(String(row.upazilla_id ?? row.upazila_id));
    if (!parent) throw new Error(`Orphan union ${row.name} (upazilla_id=${row.upazilla_id})`);
    let id = `${parent.id}-${slugify(row.name)}`;
    if (usedUnionIds.has(id)) id = `${id}-${row.id}`;
    usedUnionIds.add(id);

    const lat = parseCoord(row.lat);
    const lon = parseCoord(row.lon);
    return {
      id,
      legacyId: Number(row.id),
      code: row.bbs_code || undefined,
      name: row.name.trim(),
      bnName: normalizeBangla(row.bn_name),
      level: 'union',
      parentId: parent.id,
      upazilaId: parent.id,
      districtId: parent.districtId,
      divisionId: parent.divisionId,
      latitude: isValidBdCoord(lat, lon) ? lat : undefined,
      longitude: isValidBdCoord(lat, lon) ? lon : undefined,
      url: row.url || undefined,
    };
  });

  // 5. Boundaries (geoBoundaries ADM1, ADM2, ADM3)
  console.log('Fetching geoBoundaries metadata & GeoJSON...');
  const [adm1Meta, adm2Meta, adm3Meta] = await Promise.all([
    fetchJson(SOURCES.adm1Meta, 'adm1-meta.json'),
    fetchJson(SOURCES.adm2Meta, 'adm2-meta.json'),
    fetchJson(SOURCES.adm3Meta, 'adm3-meta.json'),
  ]);

  const [adm1Geo, adm2Geo, adm3Geo] = await Promise.all([
    fetchJson(adm1Meta.simplifiedGeometryGeoJSON, 'adm1.geojson'),
    fetchJson(adm2Meta.simplifiedGeometryGeoJSON, 'adm2.geojson'),
    fetchJson(adm3Meta.simplifiedGeometryGeoJSON, 'adm3.geojson'),
  ]);

  const divByMatchKey = new Map(divisions.map((d) => [canonicalMatchKey(d.name), d]));
  const distByMatchKey = new Map(districts.map((d) => [canonicalMatchKey(d.name), d]));
  const upaByMatchKey = new Map();
  for (const u of upazilas) {
    const key = canonicalMatchKey(u.name);
    if (!upaByMatchKey.has(key)) upaByMatchKey.set(key, []);
    upaByMatchKey.get(key).push(u);
  }

  function processBoundaries(geo, level, lookupFn) {
    let matched = 0;
    const features = geo.features.map((f) => {
      const shapeName = f.properties?.shapeName || '';
      const entity = lookupFn(shapeName);
      if (entity) matched++;
      const geometry = {
        type: f.geometry.type,
        coordinates: roundCoords(f.geometry.coordinates, 4),
      };
      return {
        type: 'Feature',
        properties: {
          id: entity?.id || slugify(shapeName),
          code: entity?.code,
          name: entity?.name || shapeName,
          bnName: entity?.bnName,
          level,
          parentId: entity?.parentId,
          shapeName,
          shapeISO: f.properties?.shapeISO || undefined,
          bbox: computeBBox(geometry),
        },
        geometry,
      };
    });
    console.log(`Boundaries ${level}: ${features.length} features (${matched} matched to entities)`);
    return { type: 'FeatureCollection', features };
  }

  const adm1Boundaries = processBoundaries(adm1Geo, 'division', (name) =>
    divByMatchKey.get(canonicalMatchKey(name)),
  );
  const adm2Boundaries = processBoundaries(adm2Geo, 'district', (name) =>
    distByMatchKey.get(canonicalMatchKey(name)),
  );
  const adm3Boundaries = processBoundaries(adm3Geo, 'upazila', (name) => {
    const list = upaByMatchKey.get(canonicalMatchKey(name));
    return list && list.length === 1 ? list[0] : list?.[0];
  });

  const metadata = {
    generatedAt: new Date().toISOString(),
    counts: {
      divisions: divisions.length,
      districts: districts.length,
      upazilas: upazilas.length,
      unions: unions.length,
      villages: 0,
      mouzas: 0,
      boundaries: {
        division: adm1Boundaries.features.length,
        district: adm2Boundaries.features.length,
        upazila: adm3Boundaries.features.length,
      },
    },
    sources: [
      {
        name: 'nuhil/bangladesh-geocode',
        url: 'https://github.com/nuhil/bangladesh-geocode',
        license: 'MIT',
        levels: ['division', 'district', 'upazila', 'union'],
        notes: 'BBS geocodes, English and Bangla names, centroids (lat/lon), official portal URLs.',
      },
      {
        name: 'geoBoundaries (BGD ADM1-ADM3)',
        url: 'https://www.geoboundaries.org/',
        license: 'CC0 1.0 (ADM1) / CC BY 3.0 IGO (ADM2, ADM3 - BBS / OCHA ROAP)',
        levels: ['division', 'district', 'upazila'],
        notes: 'Simplified administrative boundary polygons.',
      },
    ],
    limitations: [
      'Village (Gram) and Mouza datasets are not bundled due to lack of a complete, open-licensed national machine-readable dataset; the API and repository interfaces fully support registering/loading them.',
      'Union-level boundary polygons are not bundled; reverse geocoding resolves down to Upazila/District/Division via polygon containment, and falls back to nearest centroid for Union where applicable.',
      'Altitude/elevation is not provided by source datasets and is therefore omitted rather than fabricated.',
    ],
  };

  await Promise.all([
    fs.writeFile(path.join(DATA_DIR, 'divisions.json'), JSON.stringify(divisions, null, 2)),
    fs.writeFile(path.join(DATA_DIR, 'districts.json'), JSON.stringify(districts, null, 2)),
    fs.writeFile(path.join(DATA_DIR, 'upazilas.json'), JSON.stringify(upazilas, null, 2)),
    fs.writeFile(path.join(DATA_DIR, 'unions.json'), JSON.stringify(unions)),
    fs.writeFile(path.join(DATA_DIR, 'boundaries-adm1.json'), JSON.stringify(adm1Boundaries)),
    fs.writeFile(path.join(DATA_DIR, 'boundaries-adm2.json'), JSON.stringify(adm2Boundaries)),
    fs.writeFile(path.join(DATA_DIR, 'boundaries-adm3.json'), JSON.stringify(adm3Boundaries)),
    fs.writeFile(path.join(DATA_DIR, 'metadata.json'), JSON.stringify(metadata, null, 2)),
  ]);

  console.log('Data pipeline complete!', metadata.counts);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
