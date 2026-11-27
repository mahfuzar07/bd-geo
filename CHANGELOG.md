# Changelog

All notable changes to `@mahfuzar/bd-geo` will be documented in this file.

## [2.1.0] - 2026-11-27

### Added
- **All 12 Bangladesh City Corporations**: `DNCC`, `DSCC`, `CCC`, `GCC`, `NCC`, `KCC`, `RCC`, `SCC`, `BCC`, `RpCC`, `COCC`, `MCC` with bilingual names, short codes, ward counts, establishment years, metropolitan police codes, and coordinates.
- **116 Metropolitan & City Corporation Thanas** across all **8 Metropolitan Police jurisdictions** (`DMP` 50, `CMP` 16, `KMP` 8, `RMP` 12, `SMP` 6, `BMP` 4, `RpMP` 6, `GMP` 8) and non-metropolitan City Corporations (`NCC` 3, `COCC` 2, `MCC` 1) with English/Bangla names, coordinates, and spelling aliases.
- **New Query APIs on `BDGeo`**:
  - `getCityCorporations`, `getCityCorporation`, `getCityCorporationsByDivision`, `getCityCorporationsByDistrict`
  - `getThanas`, `getThana`, `getThanasByDistrict`, `getThanasByCityCorporation`, `getThanasByMetropolitan`
  - `getSubDistrictsByDistrict` and `{ includeThanas: true }` option on `getUpazilasByDistrict`
- **New React Hooks** (`@mahfuzar/bd-geo/react`): `useCityCorporations`, `useThanas`, `useSubDistricts`.
- **District-Aware ADM3 Polygon Matching**: Upgraded `fetch-and-build.mjs` with point-in-polygon district containment so metropolitan thana boundaries (`Gulshan`, `Mirpur`, `Dhanmondi`, `Panchlaish`, `Sonadanga`, `Boalia`, etc.) match their proper `thana` entities without colliding with rural upazilas of the same name.
- **Bilingual Address & Search Enhancements**: `resolveEntity`, `getHierarchy`, `getAddress`, `search`, and `reverseGeocode` now include `cityCorporation` and `thana` levels plus alias matching (`DNCC`, `Uttara`, `Vatara`, `Bashundhara R/A`, etc.).

## [2.0.0] - 2026-11-26

### Added
- **Framework-agnostic `BDGeo` core engine** with O(1) `Map`-based lookup indexes, zero runtime dependencies, and full Node.js / Browser / Edge compatibility.
- **Expanded Administrative Dataset**:
  - 8 Divisions (with official BBS codes, English & Bangla names, centroids, portal URLs)
  - 64 Districts (Zilas)
  - 495 Upazilas (up from 89 in v1.0.0)
  - 4,540 Unions via optional `@mahfuzar/bd-geo/unions` subpath
  - Extensible domain models & registration APIs (`registerVillages`, `registerMouzas`, `registerProvider`) for Village (Gram) and Mouza data
- **Geospatial & GeoJSON Toolkit** (`@mahfuzar/bd-geo/geospatial`):
  - 2D & 3D coordinate support (`latitude`, `longitude`, `altitude`, `elevation`)
  - Coordinate validation, Haversine distance (`km`, `m`, `mi`), bounding box calculation
  - Point-in-polygon (including hole rings) & point-in-multipolygon
  - Offline reverse geocoding (`reverseGeocode` / `getLocationByCoordinates`) with GeoJSON boundary polygons (`@mahfuzar/bd-geo/boundaries` for ADM1/ADM2 and `@mahfuzar/bd-geo/boundaries/upazilas` for ADM3)
  - Offline forward geocoding (`forwardGeocode`), `findNearest`, `findWithinRadius`, `distanceBetween`
  - GeoJSON import/export/validation
- **First-class Bilingual Support (English + Bangla)**:
  - Bangla Unicode NFC & decomposed-nukta normalization
  - English spelling-variant normalization (`Chittagong`/`Chattogram`, `Comilla`/`Cumilla`, `Barisal`/`Barishal`, `Bogra`/`Bogura`, `Jessore`/`Jashore`)
  - Language-aware queries and formatted addresses (`{ language: 'en' | 'bn' }`)
- **Reproducible Data Pipeline**: `npm run data:sync` (`scripts/data-pipeline/fetch-and-build.mjs`)
- **Automated Test Suite**: Vitest unit, integration, geospatial, and data-integrity tests
- **Bilingual Documentation**: `README.md` (English) and `README.bn.md` (Bangla)

### Changed (Breaking Changes from v1.0.0)
- **React hooks moved to `@mahfuzar/bd-geo/react`**: `useDivisions`, `useDistricts`, `useUpazilas`, and `useBangladesh` are now exported from `@mahfuzar/bd-geo/react` so the main `@mahfuzar/bd-geo` entry point has zero React dependency and runs in Node.js without React installed. `react` is now an optional peer dependency.
- **Fixed `package.json` exports**: Replaced broken `./dist/index.cjs` reference with valid `./dist/index.js` (CJS) and `./dist/index.mjs` (ESM) subpath exports.

## [1.0.0] - Initial Release
- React hooks (`useDivisions`, `useDistricts`, `useUpazilas`, `useBangladesh`) with 8 divisions, 64 districts, and 89 upazilas.
