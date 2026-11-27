/**
 * Core domain models and TypeScript types for @mahfuzar/bd-geo.
 */

export type Language = 'en' | 'bn';

export type AdminLevel =
  | 'division'
  | 'district'
  | 'cityCorporation'
  | 'upazila'
  | 'thana'
  | 'union'
  | 'village'
  | 'mouza';

export type MetropolitanCode =
  | 'DMP'
  | 'CMP'
  | 'KMP'
  | 'RMP'
  | 'SMP'
  | 'BMP'
  | 'RpMP'
  | 'GMP';

export type DistanceUnit = 'km' | 'm' | 'mi';

/**
 * 2D geographical coordinate (WGS 84).
 */
export interface Coordinate2D {
  latitude: number;
  longitude: number;
}

/**
 * 3D geographical coordinate.
 * Distinguishes `altitude` (sensor/object height above reference datum)
 * from `elevation` (terrain height above mean sea level).
 */
export interface Coordinate3D extends Coordinate2D {
  altitude?: number;
  elevation?: number;
}

export type Coordinate = Coordinate2D | Coordinate3D;

/**
 * [minLon, minLat, maxLon, maxLat]
 */
export type BoundingBox = [number, number, number, number];

export interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number] | [number, number, number];
}

export interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface GeoJSONMultiPolygon {
  type: 'MultiPolygon';
  coordinates: number[][][][];
}

export type GeoJSONGeometry = GeoJSONPoint | GeoJSONPolygon | GeoJSONMultiPolygon;

export interface GeoJSONFeature<
  G extends GeoJSONGeometry = GeoJSONGeometry,
  P = Record<string, unknown>,
> {
  type: 'Feature';
  geometry: G;
  properties: P;
  id?: string | number;
}

export interface GeoJSONFeatureCollection<
  G extends GeoJSONGeometry = GeoJSONGeometry,
  P = Record<string, unknown>,
> {
  type: 'FeatureCollection';
  features: Array<GeoJSONFeature<G, P>>;
}

export interface BoundaryProperties {
  id: string;
  code?: string;
  name: string;
  bnName?: string;
  level: AdminLevel;
  parentId?: string;
  shapeName?: string;
  shapeISO?: string;
  bbox?: BoundingBox;
}

export type BoundaryFeature = GeoJSONFeature<
  GeoJSONPolygon | GeoJSONMultiPolygon,
  BoundaryProperties
>;

export type BoundaryFeatureCollection = GeoJSONFeatureCollection<
  GeoJSONPolygon | GeoJSONMultiPolygon,
  BoundaryProperties
>;

/**
 * Base administrative entity shared across all 6 hierarchy levels.
 */
export interface GeoEntity {
  id: string;
  legacyId?: number;
  code?: string;
  name: string;
  bnName: string;
  level: AdminLevel;
  parentId?: string;
  latitude?: number;
  longitude?: number;
  altitude?: number;
  elevation?: number;
  url?: string;
  aliases?: string[];
  metadata?: Record<string, unknown>;
}

export interface DivisionEntity extends GeoEntity {
  level: 'division';
}

export interface DistrictEntity extends GeoEntity {
  level: 'district';
  parentId: string;
  divisionId: string;
}

export interface CityCorporationEntity extends GeoEntity {
  level: 'cityCorporation';
  shortCode: string;
  parentId: string;
  districtId: string;
  divisionId: string;
  isMetropolitan: boolean;
  metropolitanCode?: MetropolitanCode;
  wardsCount?: number;
  establishedYear?: number;
}

export interface UpazilaEntity extends GeoEntity {
  level: 'upazila';
  parentId: string;
  districtId: string;
  divisionId: string;
}

export interface ThanaEntity extends GeoEntity {
  level: 'thana';
  parentId: string;
  districtId: string;
  divisionId: string;
  cityCorporationId?: string;
  metropolitanCode?: MetropolitanCode;
  isMetropolitan: boolean;
}

export type SubDistrictEntity = UpazilaEntity | ThanaEntity;

export interface UnionEntity extends GeoEntity {
  level: 'union';
  parentId: string;
  upazilaId: string;
  districtId: string;
  divisionId: string;
}

export interface VillageEntity extends GeoEntity {
  level: 'village';
  parentId: string;
  unionId: string;
  upazilaId: string;
  districtId: string;
  divisionId: string;
}

export interface MouzaEntity extends GeoEntity {
  level: 'mouza';
  parentId: string;
  jlNumber?: string;
  unionId?: string;
  upazilaId: string;
  districtId: string;
  divisionId: string;
}

export type AnyAdminEntity =
  | DivisionEntity
  | DistrictEntity
  | CityCorporationEntity
  | UpazilaEntity
  | ThanaEntity
  | UnionEntity
  | VillageEntity
  | MouzaEntity;

/**
 * Localized view of an administrative entity when a `language` option is passed.
 */
export interface LocalizedGeoEntity<T extends GeoEntity = GeoEntity> {
  id: string;
  code?: string;
  name: string;
  bnName: string;
  displayName: string;
  level: T['level'];
  parentId?: string;
  latitude?: number;
  longitude?: number;
  entity: T;
}

export type EntityReference = string | number | GeoJSONPoint | Coordinate;

export interface QueryOptions {
  language?: Language;
}

export interface UpazilaQueryOptions extends QueryOptions {
  includeThanas?: boolean;
}

export interface SearchOptions {
  level?: AdminLevel | AdminLevel[];
  parentId?: string;
  language?: Language;
  limit?: number;
}

export interface SearchResult<T extends GeoEntity = AnyAdminEntity> {
  entity: T;
  displayName: string;
  score: number;
  matchedField: 'id' | 'code' | 'name' | 'bnName' | 'alias';
}

export interface HierarchyResult {
  division?: DivisionEntity;
  district?: DistrictEntity;
  cityCorporation?: CityCorporationEntity;
  upazila?: UpazilaEntity;
  thana?: ThanaEntity;
  union?: UnionEntity;
  village?: VillageEntity;
  mouza?: MouzaEntity;
  path: AnyAdminEntity[];
}

export interface ReverseGeocodeOptions {
  language?: Language;
  /** Maximum distance (km) when falling back to nearest centroid. */
  maxDistanceKm?: number;
  /** Whether to include union-level centroid fallback if unions are loaded. */
  includeUnion?: boolean;
}

export interface ReverseGeocodeResult {
  coordinate: Coordinate3D;
  matchedLevel: AdminLevel | null;
  accuracy: 'polygon' | 'centroid' | 'none';
  distanceKm?: number;
  division?: DivisionEntity;
  district?: DistrictEntity;
  cityCorporation?: CityCorporationEntity;
  upazila?: UpazilaEntity;
  thana?: ThanaEntity;
  union?: UnionEntity;
  village?: VillageEntity;
  mouza?: MouzaEntity;
  formattedAddress?: string;
}

export interface ForwardGeocodeResult {
  query: string;
  coordinate: Coordinate2D;
  entity: AnyAdminEntity;
  hierarchy: HierarchyResult;
  formattedAddress: string;
  confidence: number;
}

export interface DistanceSearchResult<T extends GeoEntity = AnyAdminEntity> {
  entity: T;
  distanceKm: number;
  coordinate: Coordinate2D;
}

/**
 * Extensible provider interface for custom datasets (villages, mouzas, POIs, etc.).
 */
export interface GeoDataProvider {
  name: string;
  divisions?: DivisionEntity[];
  districts?: DistrictEntity[];
  cityCorporations?: CityCorporationEntity[];
  upazilas?: UpazilaEntity[];
  thanas?: ThanaEntity[];
  unions?: UnionEntity[];
  villages?: VillageEntity[];
  mouzas?: MouzaEntity[];
  boundaries?: BoundaryFeatureCollection[];
}

export interface BDGeoConfig {
  defaultLanguage?: Language;
  divisions?: DivisionEntity[];
  districts?: DistrictEntity[];
  cityCorporations?: CityCorporationEntity[];
  upazilas?: UpazilaEntity[];
  thanas?: ThanaEntity[];
  unions?: UnionEntity[];
  villages?: VillageEntity[];
  mouzas?: MouzaEntity[];
  boundaries?: BoundaryFeatureCollection | BoundaryFeatureCollection[];
  providers?: GeoDataProvider[];
}

export interface DatasetMetadata {
  generatedAt: string;
  counts: {
    divisions: number;
    districts: number;
    cityCorporations: number;
    upazilas: number;
    thanas: number;
    unions: number;
    villages: number;
    mouzas: number;
    boundaries: Record<string, number>;
  };
  sources: Array<{
    name: string;
    url: string;
    license: string;
    levels: AdminLevel[];
    notes: string;
  }>;
  limitations: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Legacy v1.0.0 types (preserved for 100% backward compatibility)
// ─────────────────────────────────────────────────────────────────────────────

export interface Division {
  id: number;
  name: string;
  bn_name: string;
}

export interface District {
  id: number;
  division_id: number;
  name: string;
  bn_name: string;
}

export interface Upazila {
  id: number;
  district_id: number;
  name: string;
  bn_name: string;
}

export interface UseDivisionsResult {
  divisions: Division[];
}

export interface UseDistrictsResult {
  districts: District[];
}

export interface UseUpazilasResult {
  upazilas: Upazila[];
}

export interface UseBangladeshResult {
  divisions: Division[];
  districts: District[];
  upazilas: Upazila[];
  getDistrictsByDivision: (divisionId: number) => District[];
  getUpazilasByDistrict: (districtId: number) => Upazila[];
  getDivisionById: (id: number) => Division | undefined;
  getDistrictById: (id: number) => District | undefined;
  getUpazilaById: (id: number) => Upazila | undefined;
}
