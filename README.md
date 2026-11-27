# @mahfuzar/bd-geo

Comprehensive, bilingual (**English & Bangla**) Bangladesh geographical data, administrative hierarchy, and offline geospatial toolkit for Node.js, TypeScript, Browsers, and React.

> বাংলা সংস্করণের জন্য দেখুন: [README.bn.md](./README.bn.md)

## Features

- **Complete Administrative Data**:
  - **8 Divisions** (with official BBS codes, English & Bangla names, centroids, portal URLs)
  - **64 Districts (Zilas)**
  - **12 City Corporations** (`DNCC`, `DSCC`, `CCC`, `GCC`, `NCC`, `KCC`, `RCC`, `SCC`, `BCC`, `RpCC`, `COCC`, `MCC`)
  - **495 Upazilas (Sub-districts)**
  - **116 Metropolitan & City Corporation Thanas** across all **8 Metropolitan Police jurisdictions** (`DMP`, `CMP`, `KMP`, `RMP`, `SMP`, `BMP`, `RpMP`, `GMP`) and non-MP City Corporations (`NCC`, `COCC`, `MCC`)
  - **4,540 Unions** (optional subpath `@mahfuzar/bd-geo/unions` to keep core bundle small)
  - **Extensible Village (Gram) & Mouza Support** (`registerVillages`, `registerMouzas`, `registerProvider`)
- **Offline Geospatial & GeoJSON Toolkit**:
  - 2D & 3D coordinates (`latitude`, `longitude`, `altitude`, `elevation`)
  - Coordinate validation, Haversine distance (`km`, `m`, `mi`), bounding box calculations
  - Point-in-polygon (with hole support) & point-in-multipolygon
  - Offline reverse geocoding (`reverseGeocode` / `getLocationByCoordinates`) with GeoJSON boundaries (`@mahfuzar/bd-geo/boundaries` & `@mahfuzar/bd-geo/boundaries/upazilas`)
  - Offline forward geocoding (`forwardGeocode`), `findNearest`, `findWithinRadius`, `distanceBetween`
  - GeoJSON `Point`, `Feature`, and `FeatureCollection` export/import/validation
- **First-Class Bilingual Support**:
  - English & Bangla (`{ language: 'en' | 'bn' }`) across queries and formatted addresses
  - Bangla Unicode NFC & decomposed nukta normalization
  - English spelling-variant normalization (`Chittagong`/`Chattogram`, `Comilla`/`Cumilla`, `Barisal`/`Barishal`, `Bogra`/`Bogura`, `Jessore`/`Jashore`)
- **Zero Runtime Dependencies** & **Tree-Shakeable Subpath Exports**
- **React Hooks** via `@mahfuzar/bd-geo/react` (backward-compatible with v1.0.0)

---

## Installation

```bash
npm install @mahfuzar/bd-geo
```

---

## Quick Start

### TypeScript / JavaScript (Node.js, Deno, Bun, Browser)

```ts
import { BDGeo } from '@mahfuzar/bd-geo';

const geo = new BDGeo();

// Divisions in English or Bangla
const divisionsEn = geo.getDivisions({ language: 'en' });
const divisionsBn = geo.getDivisions({ language: 'bn' });

// Hierarchy queries (accepts slug ID, BBS code, English name, or Bangla name)
const dhakaDistricts = geo.getDistrictsByDivision('dhaka');
const dhakaUpazilas = geo.getUpazilasByDistrict('ঢাকা');
const dhakaAllSubDistricts = geo.getUpazilasByDistrict('dhaka', { includeThanas: true });

// City Corporations & Metropolitan Thanas
const dhakaCityCorps = geo.getCityCorporationsByDistrict('dhaka'); // DNCC, DSCC
const dnccThanas = geo.getThanasByCityCorporation('DNCC'); // 26 thanas
const dmpThanas = geo.getThanasByMetropolitan('DMP'); // all 50 DMP thanas
const cmpThanas = geo.getThanasByMetropolitan('CMP'); // all 16 CMP thanas

// Bilingual search
const savarResults = geo.search('সাভার');
const chattogramResults = geo.search('Chittagong'); // alias-aware

// Full hierarchy & formatted address
const hierarchy = geo.getHierarchy('savar');
const addressBn = geo.getAddress('savar', { language: 'bn' });
// => "সাভার, ঢাকা জেলা, ঢাকা বিভাগ"
```

---

## Optional Heavy Datasets (Tree-Shakeable Subpaths)

To keep the core bundle lightweight, 4,540 unions and multi-megabyte GeoJSON boundary polygons are exposed via dedicated subpaths:

### 1. Unions (`@mahfuzar/bd-geo/unions`)

```ts
import { createBDGeoWithUnions } from '@mahfuzar/bd-geo/unions';

const geo = createBDGeoWithUnions();
const unions = geo.getUnionsByUpazila('savar');
```

### 2. Boundary Polygons & Pinpoint Reverse Geocoding (`@mahfuzar/bd-geo/boundaries`)

```ts
import { createBDGeoWithBoundaries } from '@mahfuzar/bd-geo/boundaries';
import { upazilaBoundaries } from '@mahfuzar/bd-geo/boundaries/upazilas';

const geo = createBDGeoWithBoundaries({
  boundaries: [upazilaBoundaries],
});

const location = geo.getLocationByCoordinates(
  { latitude: 23.7937, longitude: 90.4066, altitude: 14 },
  { language: 'en' },
);

console.log(location.accuracy); // 'polygon'
console.log(location.division?.name, location.district?.name, location.upazila?.name);
console.log(location.formattedAddress);
```

### 3. Standalone Geospatial Utilities (`@mahfuzar/bd-geo/geospatial`)

```ts
import {
  haversineDistance,
  isValidCoordinate,
  isPointInPolygon,
  calculateBoundingBox,
  toGeoJSONPoint,
} from '@mahfuzar/bd-geo/geospatial';

const km = haversineDistance(
  { latitude: 23.8103, longitude: 90.4125 },
  { latitude: 22.3569, longitude: 91.7832 },
);
```

### 4. React Hooks (`@mahfuzar/bd-geo/react`)

```tsx
import {
  useDivisions,
  useDistricts,
  useCityCorporations,
  useUpazilas,
  useThanas,
  useSubDistricts,
  useBangladesh,
  useBDGeo,
  useGeoSearch,
} from '@mahfuzar/bd-geo/react';
```

---

## Extensibility: Villages, Mouzas & Custom Data

```ts
import { BDGeo } from '@mahfuzar/bd-geo';

const geo = new BDGeo();

geo.registerVillages([
  {
    id: 'aminbazar-village-1',
    name: 'Aminbazar',
    bnName: 'আমিনবাজার',
    level: 'village',
    parentId: 'savar-aminbazar',
    unionId: 'savar-aminbazar',
    upazilaId: 'savar',
    districtId: 'dhaka',
    divisionId: 'dhaka',
  },
]);
```

---

## Data Sources, Licensing & Known Limitations

| Dataset | Source | License | Coverage |
| --- | --- | --- | --- |
| Divisions, Districts, Upazilas, Unions | [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode) (BBS geocodes) | MIT | 8 Divisions, 64 Districts, 495 Upazilas, 4,540 Unions |
| ADM1 Boundaries (Divisions) | [geoBoundaries](https://www.geoboundaries.org/) | CC0 1.0 | 8 Division polygons |
| ADM2 & ADM3 Boundaries (Districts & Upazilas) | [geoBoundaries](https://www.geoboundaries.org/) (BBS / OCHA ROAP) | CC BY 3.0 IGO | 64 District polygons, 544 Upazila polygons |

**Known Limitations**:
- **Villages & Mouzas**: Complete, open-licensed national machine-readable village/mouza datasets are not currently available; the package provides full types, indexes, and `registerVillages` / `registerMouzas` / `registerProvider` APIs without fabricating records.
- **Union Polygons**: Union-level boundary polygons are not bundled; `reverseGeocode` resolves down to Upazila/District/Division via polygon containment and optionally falls back to nearest union centroid (`includeUnion: true`).
- **Altitude / Elevation**: Not provided by source datasets and never fabricated.

---

## Migration Guide (v1.0.0 → v2.0.0)

If you are upgrading from `v1.0.0` and using the React hooks (`useDivisions`, `useDistricts`, `useUpazilas`, `useBangladesh`), update your import path from `@mahfuzar/bd-geo` to `@mahfuzar/bd-geo/react`:

```diff
- import { useDivisions, useDistricts } from '@mahfuzar/bd-geo';
+ import { useDivisions, useDistricts } from '@mahfuzar/bd-geo/react';
```

All hook signatures and return types remain 100% backward-compatible.

---

## License

MIT © Mahfuzar Rahman
