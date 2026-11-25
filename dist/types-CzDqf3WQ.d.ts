/**
 * Core domain models and TypeScript types for @mahfuzar/bd-geo.
 */
type Language = 'en' | 'bn';
type AdminLevel = 'division' | 'district' | 'upazila' | 'union' | 'village' | 'mouza';
type DistanceUnit = 'km' | 'm' | 'mi';
/**
 * 2D geographical coordinate (WGS 84).
 */
interface Coordinate2D {
    latitude: number;
    longitude: number;
}
/**
 * 3D geographical coordinate.
 * Distinguishes `altitude` (sensor/object height above reference datum)
 * from `elevation` (terrain height above mean sea level).
 */
interface Coordinate3D extends Coordinate2D {
    altitude?: number;
    elevation?: number;
}
type Coordinate = Coordinate2D | Coordinate3D;
/**
 * [minLon, minLat, maxLon, maxLat]
 */
type BoundingBox = [number, number, number, number];
interface GeoJSONPoint {
    type: 'Point';
    coordinates: [number, number] | [number, number, number];
}
interface GeoJSONPolygon {
    type: 'Polygon';
    coordinates: number[][][];
}
interface GeoJSONMultiPolygon {
    type: 'MultiPolygon';
    coordinates: number[][][][];
}
type GeoJSONGeometry = GeoJSONPoint | GeoJSONPolygon | GeoJSONMultiPolygon;
interface GeoJSONFeature<G extends GeoJSONGeometry = GeoJSONGeometry, P = Record<string, unknown>> {
    type: 'Feature';
    geometry: G;
    properties: P;
    id?: string | number;
}
interface GeoJSONFeatureCollection<G extends GeoJSONGeometry = GeoJSONGeometry, P = Record<string, unknown>> {
    type: 'FeatureCollection';
    features: Array<GeoJSONFeature<G, P>>;
}
interface BoundaryProperties {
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
type BoundaryFeature = GeoJSONFeature<GeoJSONPolygon | GeoJSONMultiPolygon, BoundaryProperties>;
type BoundaryFeatureCollection = GeoJSONFeatureCollection<GeoJSONPolygon | GeoJSONMultiPolygon, BoundaryProperties>;
/**
 * Base administrative entity shared across all 6 hierarchy levels.
 */
interface GeoEntity {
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
    metadata?: Record<string, unknown>;
}
interface DivisionEntity extends GeoEntity {
    level: 'division';
}
interface DistrictEntity extends GeoEntity {
    level: 'district';
    parentId: string;
    divisionId: string;
}
interface UpazilaEntity extends GeoEntity {
    level: 'upazila';
    parentId: string;
    districtId: string;
    divisionId: string;
}
interface UnionEntity extends GeoEntity {
    level: 'union';
    parentId: string;
    upazilaId: string;
    districtId: string;
    divisionId: string;
}
interface VillageEntity extends GeoEntity {
    level: 'village';
    parentId: string;
    unionId: string;
    upazilaId: string;
    districtId: string;
    divisionId: string;
}
interface MouzaEntity extends GeoEntity {
    level: 'mouza';
    parentId: string;
    jlNumber?: string;
    unionId?: string;
    upazilaId: string;
    districtId: string;
    divisionId: string;
}
type AnyAdminEntity = DivisionEntity | DistrictEntity | UpazilaEntity | UnionEntity | VillageEntity | MouzaEntity;
/**
 * Localized view of an administrative entity when a `language` option is passed.
 */
interface LocalizedGeoEntity<T extends GeoEntity = GeoEntity> {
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
type EntityReference = string | number | GeoJSONPoint | Coordinate;
interface QueryOptions {
    language?: Language;
}
interface SearchOptions {
    level?: AdminLevel | AdminLevel[];
    parentId?: string;
    language?: Language;
    limit?: number;
}
interface SearchResult<T extends GeoEntity = AnyAdminEntity> {
    entity: T;
    displayName: string;
    score: number;
    matchedField: 'id' | 'code' | 'name' | 'bnName' | 'alias';
}
interface HierarchyResult {
    division?: DivisionEntity;
    district?: DistrictEntity;
    upazila?: UpazilaEntity;
    union?: UnionEntity;
    village?: VillageEntity;
    mouza?: MouzaEntity;
    path: AnyAdminEntity[];
}
interface ReverseGeocodeOptions {
    language?: Language;
    /** Maximum distance (km) when falling back to nearest centroid. */
    maxDistanceKm?: number;
    /** Whether to include union-level centroid fallback if unions are loaded. */
    includeUnion?: boolean;
}
interface ReverseGeocodeResult {
    coordinate: Coordinate3D;
    matchedLevel: AdminLevel | null;
    accuracy: 'polygon' | 'centroid' | 'none';
    distanceKm?: number;
    division?: DivisionEntity;
    district?: DistrictEntity;
    upazila?: UpazilaEntity;
    union?: UnionEntity;
    village?: VillageEntity;
    mouza?: MouzaEntity;
    formattedAddress?: string;
}
interface ForwardGeocodeResult {
    query: string;
    coordinate: Coordinate2D;
    entity: AnyAdminEntity;
    hierarchy: HierarchyResult;
    formattedAddress: string;
    confidence: number;
}
interface DistanceSearchResult<T extends GeoEntity = AnyAdminEntity> {
    entity: T;
    distanceKm: number;
    coordinate: Coordinate2D;
}
/**
 * Extensible provider interface for custom datasets (villages, mouzas, POIs, etc.).
 */
interface GeoDataProvider {
    name: string;
    divisions?: DivisionEntity[];
    districts?: DistrictEntity[];
    upazilas?: UpazilaEntity[];
    unions?: UnionEntity[];
    villages?: VillageEntity[];
    mouzas?: MouzaEntity[];
    boundaries?: BoundaryFeatureCollection[];
}
interface BDGeoConfig {
    defaultLanguage?: Language;
    divisions?: DivisionEntity[];
    districts?: DistrictEntity[];
    upazilas?: UpazilaEntity[];
    unions?: UnionEntity[];
    villages?: VillageEntity[];
    mouzas?: MouzaEntity[];
    boundaries?: BoundaryFeatureCollection | BoundaryFeatureCollection[];
    providers?: GeoDataProvider[];
}
interface DatasetMetadata {
    generatedAt: string;
    counts: {
        divisions: number;
        districts: number;
        upazilas: number;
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
interface Division {
    id: number;
    name: string;
    bn_name: string;
}
interface District {
    id: number;
    division_id: number;
    name: string;
    bn_name: string;
}
interface Upazila {
    id: number;
    district_id: number;
    name: string;
    bn_name: string;
}
interface UseDivisionsResult {
    divisions: Division[];
}
interface UseDistrictsResult {
    districts: District[];
}
interface UseUpazilasResult {
    upazilas: Upazila[];
}
interface UseBangladeshResult {
    divisions: Division[];
    districts: District[];
    upazilas: Upazila[];
    getDistrictsByDivision: (divisionId: number) => District[];
    getUpazilasByDistrict: (districtId: number) => Upazila[];
    getDivisionById: (id: number) => Division | undefined;
    getDistrictById: (id: number) => District | undefined;
    getUpazilaById: (id: number) => Upazila | undefined;
}

export type { AnyAdminEntity as A, BDGeoConfig as B, Coordinate as C, DatasetMetadata as D, EntityReference as E, ForwardGeocodeResult as F, GeoDataProvider as G, HierarchyResult as H, UseDistrictsResult as I, UseDivisionsResult as J, UseUpazilasResult as K, Language as L, MouzaEntity as M, QueryOptions as Q, ReverseGeocodeOptions as R, SearchOptions as S, UnionEntity as U, VillageEntity as V, AdminLevel as a, BoundaryFeature as b, BoundaryFeatureCollection as c, BoundaryProperties as d, BoundingBox as e, Coordinate2D as f, Coordinate3D as g, DistanceSearchResult as h, DistanceUnit as i, District as j, DistrictEntity as k, Division as l, DivisionEntity as m, GeoEntity as n, GeoJSONFeature as o, GeoJSONFeatureCollection as p, GeoJSONGeometry as q, GeoJSONMultiPolygon as r, GeoJSONPoint as s, GeoJSONPolygon as t, LocalizedGeoEntity as u, ReverseGeocodeResult as v, SearchResult as w, Upazila as x, UpazilaEntity as y, UseBangladeshResult as z };
