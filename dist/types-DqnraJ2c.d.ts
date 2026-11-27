/**
 * Core domain models and TypeScript types for @mahfuzar/bd-geo.
 */
type Language = 'en' | 'bn';
type AdminLevel = 'division' | 'district' | 'cityCorporation' | 'upazila' | 'thana' | 'union' | 'village' | 'mouza';
type MetropolitanCode = 'DMP' | 'CMP' | 'KMP' | 'RMP' | 'SMP' | 'BMP' | 'RpMP' | 'GMP';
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
    aliases?: string[];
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
interface CityCorporationEntity extends GeoEntity {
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
interface UpazilaEntity extends GeoEntity {
    level: 'upazila';
    parentId: string;
    districtId: string;
    divisionId: string;
}
interface ThanaEntity extends GeoEntity {
    level: 'thana';
    parentId: string;
    districtId: string;
    divisionId: string;
    cityCorporationId?: string;
    metropolitanCode?: MetropolitanCode;
    isMetropolitan: boolean;
}
type SubDistrictEntity = UpazilaEntity | ThanaEntity;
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
type AnyAdminEntity = DivisionEntity | DistrictEntity | CityCorporationEntity | UpazilaEntity | ThanaEntity | UnionEntity | VillageEntity | MouzaEntity;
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
interface UpazilaQueryOptions extends QueryOptions {
    includeThanas?: boolean;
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
    cityCorporation?: CityCorporationEntity;
    upazila?: UpazilaEntity;
    thana?: ThanaEntity;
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
    cityCorporation?: CityCorporationEntity;
    upazila?: UpazilaEntity;
    thana?: ThanaEntity;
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
    cityCorporations?: CityCorporationEntity[];
    upazilas?: UpazilaEntity[];
    thanas?: ThanaEntity[];
    unions?: UnionEntity[];
    villages?: VillageEntity[];
    mouzas?: MouzaEntity[];
    boundaries?: BoundaryFeatureCollection[];
}
interface BDGeoConfig {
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
interface DatasetMetadata {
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

export type { AnyAdminEntity as A, BDGeoConfig as B, CityCorporationEntity as C, DatasetMetadata as D, EntityReference as E, ForwardGeocodeResult as F, GeoDataProvider as G, HierarchyResult as H, Upazila as I, UpazilaEntity as J, UpazilaQueryOptions as K, Language as L, MetropolitanCode as M, UseBangladeshResult as N, UseDistrictsResult as O, UseDivisionsResult as P, QueryOptions as Q, ReverseGeocodeOptions as R, SearchOptions as S, ThanaEntity as T, UnionEntity as U, UseUpazilasResult as V, VillageEntity as W, AdminLevel as a, BoundaryFeature as b, BoundaryFeatureCollection as c, BoundaryProperties as d, BoundingBox as e, Coordinate as f, Coordinate2D as g, Coordinate3D as h, DistanceSearchResult as i, DistanceUnit as j, District as k, DistrictEntity as l, Division as m, DivisionEntity as n, GeoEntity as o, GeoJSONFeature as p, GeoJSONFeatureCollection as q, GeoJSONGeometry as r, GeoJSONMultiPolygon as s, GeoJSONPoint as t, GeoJSONPolygon as u, LocalizedGeoEntity as v, MouzaEntity as w, ReverseGeocodeResult as x, SearchResult as y, SubDistrictEntity as z };
