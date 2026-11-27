export { B as BDGeo } from './bd-geo-CN-T8oQM.mjs';
import { A as AnyAdminEntity, L as Language } from './types-DqnraJ2c.mjs';
export { a as AdminLevel, B as BDGeoConfig, b as BoundaryFeature, c as BoundaryFeatureCollection, d as BoundaryProperties, e as BoundingBox, C as CityCorporationEntity, f as Coordinate, g as Coordinate2D, h as Coordinate3D, D as DatasetMetadata, i as DistanceSearchResult, j as DistanceUnit, k as District, l as DistrictEntity, m as Division, n as DivisionEntity, E as EntityReference, F as ForwardGeocodeResult, G as GeoDataProvider, o as GeoEntity, p as GeoJSONFeature, q as GeoJSONFeatureCollection, r as GeoJSONGeometry, s as GeoJSONMultiPolygon, t as GeoJSONPoint, u as GeoJSONPolygon, H as HierarchyResult, v as LocalizedGeoEntity, M as MetropolitanCode, w as MouzaEntity, Q as QueryOptions, R as ReverseGeocodeOptions, x as ReverseGeocodeResult, S as SearchOptions, y as SearchResult, z as SubDistrictEntity, T as ThanaEntity, U as UnionEntity, I as Upazila, J as UpazilaEntity, K as UpazilaQueryOptions, N as UseBangladeshResult, O as UseDistrictsResult, P as UseDivisionsResult, V as UseUpazilasResult, W as VillageEntity } from './types-DqnraJ2c.mjs';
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
