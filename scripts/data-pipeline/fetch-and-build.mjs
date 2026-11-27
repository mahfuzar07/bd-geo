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
import { CITY_CORPORATIONS, THANAS } from './urban-data.mjs';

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

// Map common spelling variants between geoBoundaries (BBS/OCHA), urban thanas, and nuhil/bangladesh-geocode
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
  ['maulvi bazar', 'moulvibazar'],
  ['netrakona', 'netrokona'],
  ['netrakona sadar', 'netrokona sadar'],
  ['netrokona sadar', 'netrakona sadar'],
  ['coxs bazar', 'coxsbazar'],
  ['cox s bazar', 'coxsbazar'],
  ['jhalokati', 'jhalokathi'],
  ['khagrachhari', 'khagrachari'],
  ['anowara', 'anwara'],
  ['assasuni', 'ashashuni'],
  ['atwari', 'atowari'],
  ['bagher para', 'bagharpara'],
  ['baghai chhari', 'baghaichhari'],
  ['baghmara', 'bagmara'],
  ['banari para', 'banaripara'],
  ['barisal sadar kotwali', 'barishal sadar kotwali'],
  ['barlekha', 'baralekha'],
  ['beani bazar', 'beanibazar'],
  ['belai chhari', 'belaichhari'],
  ['bhuapur', 'bhuanpur'],
  ['biral', 'birol'],
  ['bishwambarpur', 'bishwambharpur'],
  ['bogra sadar', 'bogura sadar'],
  ['burhanuddin', 'borhanuddin'],
  ['char rajibpur', 'rajibpur'],
  ['chauhali', 'chouhali'],
  ['comilla adarsha sadar', 'adarsha sadar'],
  ['comilla sadar dakshin', 'sadar dakkhin'],
  ['dakshin sunamganj', 'shantiganj'],
  ['dakshin surma', 'dakkhin surma'],
  ['dharampasha', 'dharmapasha'],
  ['dhupchanchia', 'dupchachia'],
  ['gaffargaon', 'gafargaon'],
  ['gauripur', 'gouripur'],
  ['goalandaghat', 'goalanda'],
  ['golabganj', 'golapganj'],
  ['harinakunda', 'harinakundu'],
  ['hizla', 'hijla'],
  ['jaintiapur', 'jaintapur'],
  ['jhalokati sadar', 'jhalokathi sadar'],
  ['jurai chhari', 'jurachhari'],
  ['kawkhali betbunia', 'kawkhali'],
  ['kotali para', 'kotalipara'],
  ['lakshmichhari', 'lakkhichhari'],
  ['lohajang', 'louhajang'],
  ['manpura', 'monpura'],
  ['matlab dakshin', 'matlab dakkhin'],
  ['maulvi bazar sadar', 'moulvibazar sadar'],
  ['mirsharai', 'mirsarai'],
  ['mitha pukur', 'mithapukur'],
  ['morrelganj', 'morelganj'],
  ['naikhongchhari', 'naikkhongchhari'],
  ['nalchity', 'nalchhity'],
  ['nawabganj sadar', 'chapainawabganj sadar'],
  ['nesarabad swarupkati', 'nesarabad swarupkathi'],
  ['noakhali sadar sudharam', 'noakhali sadar'],
  ['parshuram', 'parashuram'],
  ['phulpur', 'fulpur'],
  ['ranisankail', 'ranishankail'],
  ['raumari', 'roumari'],
  ['royganj', 'rayganj'],
  ['roypur', 'raipur'],
  ['roypura', 'raipura'],
  ['saghatta', 'saghata'],
  ['sarankhola', 'sharankhola'],
  ['senbagh', 'senbag'],
  ['serajdikhan', 'sirajdikhan'],
  ['shibalaya', 'shibalay'],
  ['sonatola', 'sonatala'],
  ['sulla', 'shalla'],
  ['ullah para', 'ullapara'],
  ['wazirpur', 'ujirpur'],
  ['zanjira', 'zajira'],
  ['zianagar', 'indurkani'],
]);

function canonicalMatchKey(name) {
  const spaced = slugify(name).replace(/-/g, ' ').trim();
  const aliased = NAME_ALIASES.get(spaced) || spaced;
  return aliased.replace(/[^a-z0-9]/g, '');
}

function isPointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isPointInGeometry(lon, lat, geometry, bbox) {
  if (bbox && (lon < bbox[0] || lon > bbox[2] || lat < bbox[1] || lat > bbox[3])) {
    return false;
  }
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  for (const rings of polygons) {
    if (!rings || rings.length === 0) continue;
    if (!isPointInRing(lon, lat, rings[0])) continue;
    let inHole = false;
    for (let i = 1; i < rings.length; i++) {
      if (isPointInRing(lon, lat, rings[i])) {
        inHole = true;
        break;
      }
    }
    if (!inHole) return true;
  }
  return false;
}

function getFeatureSamplePoints(geometry, bbox) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const ring = polygons[0]?.[0] ?? [];
  const points = [];
  if (ring.length > 0) {
    let sumLon = 0;
    let sumLat = 0;
    for (const pt of ring) {
      sumLon += pt[0];
      sumLat += pt[1];
    }
    points.push([sumLon / ring.length, sumLat / ring.length]);
    points.push([ring[0][0], ring[0][1]]);
  }
  if (bbox) {
    points.push([(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2]);
  }
  return points;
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

  // 4.5 City Corporations & Metropolitan/Urban Thanas
  const divIds = new Set(divisions.map((d) => d.id));
  const distIds = new Set(districts.map((d) => d.id));

  const usedCityCorpIds = new Set();
  const cityCorporations = CITY_CORPORATIONS.map((cc) => {
    if (!divIds.has(cc.divisionId) || !distIds.has(cc.districtId)) {
      throw new Error(`Invalid division/district on cityCorporation ${cc.id}`);
    }
    if (usedCityCorpIds.has(cc.id)) {
      throw new Error(`Duplicate cityCorporation ID: ${cc.id}`);
    }
    usedCityCorpIds.add(cc.id);
    if (!isValidBdCoord(cc.latitude, cc.longitude)) {
      throw new Error(`Invalid coordinates on cityCorporation ${cc.id}`);
    }
    return {
      ...cc,
      name: cc.name.trim(),
      bnName: normalizeBangla(cc.bnName),
    };
  });

  const cityCorpIds = new Set(cityCorporations.map((c) => c.id));
  const usedThanaIds = new Set();
  const thanas = THANAS.map((t) => {
    if (!divIds.has(t.divisionId) || !distIds.has(t.districtId)) {
      throw new Error(`Invalid division/district on thana ${t.id}`);
    }
    if (t.cityCorporationId && !cityCorpIds.has(t.cityCorporationId)) {
      throw new Error(`Invalid cityCorporationId on thana ${t.id}`);
    }
    if (usedThanaIds.has(t.id)) {
      throw new Error(`Duplicate thana ID: ${t.id}`);
    }
    usedThanaIds.add(t.id);
    if (!isValidBdCoord(t.latitude, t.longitude)) {
      throw new Error(`Invalid coordinates on thana ${t.id}`);
    }
    return {
      ...t,
      name: t.name.trim(),
      bnName: normalizeBangla(t.bnName),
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

  const adm3EntitiesByDistrict = new Map();
  const adm3EntitiesByKey = new Map();

  function registerAdm3Candidate(entity) {
    const names = [entity.name, ...(entity.aliases ?? [])];
    const distBucket = adm3EntitiesByDistrict.get(entity.districtId) ?? new Map();
    for (const rawName of names) {
      const key = canonicalMatchKey(rawName);
      if (!key) continue;
      if (!distBucket.has(key)) distBucket.set(key, []);
      const existingDist = distBucket.get(key);
      if (!existingDist.includes(entity)) existingDist.push(entity);

      if (!adm3EntitiesByKey.has(key)) adm3EntitiesByKey.set(key, []);
      const existingGlobal = adm3EntitiesByKey.get(key);
      if (!existingGlobal.includes(entity)) existingGlobal.push(entity);
    }
    adm3EntitiesByDistrict.set(entity.districtId, distBucket);
  }

  for (const t of thanas) registerAdm3Candidate(t);
  for (const u of upazilas) registerAdm3Candidate(u);

  function pickClosestEntity(entities, sampleLon, sampleLat) {
    if (!entities || entities.length === 0) return undefined;
    if (entities.length === 1) return entities[0];
    let best = entities[0];
    let bestDist = Infinity;
    for (const candidate of entities) {
      if (candidate.latitude === undefined || candidate.longitude === undefined) continue;
      const dLat = candidate.latitude - sampleLat;
      const dLon = candidate.longitude - sampleLon;
      const d = dLat * dLat + dLon * dLon;
      if (d < bestDist) {
        bestDist = d;
        best = candidate;
      }
    }
    return best;
  }

  function processBoundaries(geo, defaultLevel, lookupFn) {
    let matched = 0;
    const features = geo.features.map((f) => {
      const shapeName = f.properties?.shapeName || '';
      const geometry = {
        type: f.geometry.type,
        coordinates: roundCoords(f.geometry.coordinates, 4),
      };
      const bbox = computeBBox(geometry);
      const entity = lookupFn(shapeName, geometry, bbox);
      if (entity) matched++;
      return {
        type: 'Feature',
        properties: {
          id: entity?.id || slugify(shapeName),
          code: entity?.code,
          name: entity?.name || shapeName,
          bnName: entity?.bnName,
          level: entity?.level || defaultLevel,
          parentId: entity?.parentId,
          shapeName,
          shapeISO: f.properties?.shapeISO || undefined,
          bbox,
        },
        geometry,
      };
    });
    console.log(`Boundaries ${defaultLevel}: ${features.length} features (${matched} matched to entities)`);
    return { type: 'FeatureCollection', features };
  }

  const adm1Boundaries = processBoundaries(adm1Geo, 'division', (name) =>
    divByMatchKey.get(canonicalMatchKey(name)),
  );
  const adm2Boundaries = processBoundaries(adm2Geo, 'district', (name) =>
    distByMatchKey.get(canonicalMatchKey(name)),
  );
  const adm3Boundaries = processBoundaries(adm3Geo, 'upazila', (name, geometry, bbox) => {
    const key = canonicalMatchKey(name);
    const samples = getFeatureSamplePoints(geometry, bbox);
    const [sampleLon, sampleLat] = samples[0] ?? [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2];

    for (const [lon, lat] of samples) {
      const distFeature = adm2Boundaries.features.find((df) =>
        isPointInGeometry(lon, lat, df.geometry, df.properties.bbox),
      );
      const distId = distFeature?.properties.id;
      if (!distId) continue;
      const hitInDist = adm3EntitiesByDistrict.get(distId)?.get(key);
      if (hitInDist && hitInDist.length > 0) {
        return pickClosestEntity(hitInDist, lon, lat);
      }
      if (distId === 'jashore' && key === 'kotwali') {
        const jashoreSadar = adm3EntitiesByDistrict.get('jashore')?.get('jashoresadar');
        if (jashoreSadar?.[0]) return jashoreSadar[0];
      }
    }

    const globalHits = adm3EntitiesByKey.get(key);
    if (!globalHits || globalHits.length === 0) return undefined;
    const closest = pickClosestEntity(globalHits, sampleLon, sampleLat);
    if (
      closest &&
      closest.latitude !== undefined &&
      closest.longitude !== undefined &&
      Math.hypot(closest.latitude - sampleLat, closest.longitude - sampleLon) <= 0.6
    ) {
      return closest;
    }
    return globalHits.length === 1 ? globalHits[0] : undefined;
  });

  const metadata = {
    generatedAt: new Date().toISOString(),
    counts: {
      divisions: divisions.length,
      districts: districts.length,
      cityCorporations: cityCorporations.length,
      upazilas: upazilas.length,
      thanas: thanas.length,
      unions: unions.length,
      villages: 0,
      mouzas: 0,
      boundaries: {
        division: adm1Boundaries.features.length,
        district: adm2Boundaries.features.length,
        upazila: adm3Boundaries.features.filter((f) => f.properties.level === 'upazila').length,
        thana: adm3Boundaries.features.filter((f) => f.properties.level === 'thana').length,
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
        name: 'Official Bangladesh City Corporations & Metropolitan Police Jurisdictions (DMP, CMP, KMP, RMP, SMP, BMP, RpMP, GMP)',
        url: 'https://bangladesh.gov.bd/',
        license: 'Public Administrative Gazette Data',
        levels: ['cityCorporation', 'thana'],
        notes: 'All 12 City Corporations, 8 Metropolitan Police units, and urban/metropolitan thanas with English and Bangla names.',
      },
      {
        name: 'geoBoundaries (BGD ADM1-ADM3)',
        url: 'https://www.geoboundaries.org/',
        license: 'CC0 1.0 (ADM1) / CC BY 3.0 IGO (ADM2, ADM3 - BBS / OCHA ROAP)',
        levels: ['division', 'district', 'upazila', 'thana'],
        notes: 'Simplified administrative boundary polygons matched to districts, upazilas, and metropolitan thanas.',
      },
    ],
    limitations: [
      'Village (Gram) and Mouza datasets are not bundled due to lack of a complete, open-licensed national machine-readable dataset; the API and repository interfaces fully support registering/loading them.',
      'Union-level boundary polygons are not bundled; reverse geocoding resolves down to Thana/Upazila/District/Division via polygon containment, and falls back to nearest centroid for Union where applicable.',
      'Some newer metropolitan police thanas (e.g. DMP 50-thana splits like Hatirjheel, Rupnagar, Bhashantek, Uttara East/West, and GMP/RpMP divisions) resolve via verified centroid fallback where upstream ADM3 boundaries predate those splits.',
      'Altitude/elevation is not provided by source datasets and is therefore omitted rather than fabricated.',
    ],
  };

  await Promise.all([
    fs.writeFile(path.join(DATA_DIR, 'divisions.json'), JSON.stringify(divisions, null, 2)),
    fs.writeFile(path.join(DATA_DIR, 'districts.json'), JSON.stringify(districts, null, 2)),
    fs.writeFile(path.join(DATA_DIR, 'city-corporations.json'), JSON.stringify(cityCorporations, null, 2)),
    fs.writeFile(path.join(DATA_DIR, 'upazilas.json'), JSON.stringify(upazilas, null, 2)),
    fs.writeFile(path.join(DATA_DIR, 'thanas.json'), JSON.stringify(thanas, null, 2)),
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
