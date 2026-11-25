export { B as BDGeo } from './bd-geo-C_bQYhW1.mjs';
import { A as AnyAdminEntity, L as Language } from './types-CzDqf3WQ.mjs';
export { a as AdminLevel, B as BDGeoConfig, b as BoundaryFeature, c as BoundaryFeatureCollection, d as BoundaryProperties, e as BoundingBox, C as Coordinate, f as Coordinate2D, g as Coordinate3D, D as DatasetMetadata, h as DistanceSearchResult, i as DistanceUnit, j as District, k as DistrictEntity, l as Division, m as DivisionEntity, E as EntityReference, F as ForwardGeocodeResult, G as GeoDataProvider, n as GeoEntity, o as GeoJSONFeature, p as GeoJSONFeatureCollection, q as GeoJSONGeometry, r as GeoJSONMultiPolygon, s as GeoJSONPoint, t as GeoJSONPolygon, H as HierarchyResult, u as LocalizedGeoEntity, M as MouzaEntity, Q as QueryOptions, R as ReverseGeocodeOptions, v as ReverseGeocodeResult, S as SearchOptions, w as SearchResult, U as UnionEntity, x as Upazila, y as UpazilaEntity, z as UseBangladeshResult, I as UseDistrictsResult, J as UseDivisionsResult, K as UseUpazilasResult, V as VillageEntity } from './types-CzDqf3WQ.mjs';
export { BANGLADESH_BBOX, calculateBoundingBox, coordinateFromGeoJSON, entitiesToGeoJSONFeatureCollection, entityToGeoJSONFeature, haversineDistance, isPointInBoundingBox, isPointInGeometry, isPointInMultiPolygon, isPointInPolygon, isValidCoordinate, isValidGeoJSON, isWithinBangladeshBounds, normalizeCoordinate, toGeoJSONPoint } from './geospatial.mjs';

/**
 * Normalize Bangla text:
 * - Unicode NFC normalization
 * - Collapse decomposed nukta forms (ড় -> ড়, ঢ় -> ঢ়, য় -> য়)
 * - Strip zero-width joiners/non-joiners and normalize whitespace
 */
declare function normalizeBangla(input: string): string;
/**
 * Normalize English text for case-insensitive and punctuation-tolerant matching.
 */
declare function normalizeEnglish(input: string): string;
/**
 * Detect whether a string contains Bengali Unicode characters (U+0980..U+09FF).
 */
declare function containsBangla(input: string): boolean;
/**
 * Return the localized display name for an entity.
 * Never substitutes Banglish for Bangla.
 */
declare function getEntityName(entity: Pick<AnyAdminEntity, 'name' | 'bnName'>, language?: Language): string;
/**
 * Format an administrative hierarchy path (from top-level or leaf-level) as a readable address.
 */
declare function formatHierarchyAddress(path: AnyAdminEntity[], language?: Language): string;

export { AnyAdminEntity, Language, containsBangla, formatHierarchyAddress, getEntityName, normalizeBangla, normalizeEnglish };
