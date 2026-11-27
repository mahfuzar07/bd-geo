import { B as BDGeoConfig, U as UnionEntity, W as VillageEntity, w as MouzaEntity, c as BoundaryFeatureCollection, G as GeoDataProvider, E as EntityReference, a as AdminLevel, A as AnyAdminEntity, Q as QueryOptions, n as DivisionEntity, l as DistrictEntity, C as CityCorporationEntity, J as UpazilaEntity, z as SubDistrictEntity, T as ThanaEntity, M as MetropolitanCode, H as HierarchyResult, S as SearchOptions, y as SearchResult, f as Coordinate, R as ReverseGeocodeOptions, x as ReverseGeocodeResult, F as ForwardGeocodeResult, i as DistanceSearchResult, j as DistanceUnit, q as GeoJSONFeatureCollection, t as GeoJSONPoint, D as DatasetMetadata } from './types-DqnraJ2c.mjs';

/**
 * Core Bangladesh Geographical Data & Geospatial Engine.
 *
 * Framework-agnostic, zero-runtime-dependency class with O(1) indexed lookups,
 * bilingual English/Bangla support, GeoJSON utilities, and extensible providers.
 */
declare class BDGeo {
    private readonly defaultLanguage;
    private divisions;
    private districts;
    private cityCorporations;
    private upazilas;
    private thanas;
    private unions;
    private villages;
    private mouzas;
    private byId;
    private byLevelAndId;
    private byCode;
    private byLevelAndNameEn;
    private byLevelAndNameBn;
    private districtsByDivision;
    private cityCorporationsByDivision;
    private cityCorporationsByDistrict;
    private cityCorporationsByShortCode;
    private upazilasByDistrict;
    private thanasByDistrict;
    private thanasByCityCorporation;
    private thanasByMetropolitan;
    private unionsByUpazila;
    private villagesByUnion;
    private mouzasByUnion;
    private mouzasByUpazila;
    private boundariesByLevel;
    constructor(config?: BDGeoConfig);
    private indexEntity;
    private rebuildIndexes;
    /**
     * Load or replace union-level records (e.g. from `@mahfuzar/bd-geo/unions`).
     */
    loadUnions(unions: UnionEntity[]): this;
    /**
     * Register village-level records.
     */
    registerVillages(villages: VillageEntity[]): this;
    /**
     * Register mouza-level records.
     */
    registerMouzas(mouzas: MouzaEntity[]): this;
    /**
     * Load GeoJSON boundary polygons for point-in-polygon reverse geocoding.
     */
    loadBoundaries(collection: BoundaryFeatureCollection): this;
    /**
     * Register a custom GeoDataProvider (e.g., villages, mouzas, boundaries, or updated datasets).
     */
    registerProvider(provider: GeoDataProvider): this;
    private formatEntityList;
    /**
     * Resolve an entity by ID, BBS code, legacy numeric ID, English name, Bangla name,
     * Coordinate, or GeoJSON Point.
     */
    resolveEntity(ref: EntityReference, preferredLevel?: AdminLevel): AnyAdminEntity | undefined;
    private getEntitiesByLevel;
    getById(id: string): AnyAdminEntity | undefined;
    getByCode(code: string): AnyAdminEntity | undefined;
    getDivisions(options?: QueryOptions): DivisionEntity[];
    getDivision(ref: EntityReference): DivisionEntity | undefined;
    getDistricts(options?: QueryOptions): DistrictEntity[];
    getDistrict(ref: EntityReference): DistrictEntity | undefined;
    getDistrictsByDivision(divisionRef: EntityReference, options?: QueryOptions): DistrictEntity[];
    getCityCorporations(options?: QueryOptions): CityCorporationEntity[];
    getCityCorporation(ref: EntityReference): CityCorporationEntity | undefined;
    getCityCorporationsByDivision(divisionRef: EntityReference, options?: QueryOptions): CityCorporationEntity[];
    getCityCorporationsByDistrict(districtRef: EntityReference, options?: QueryOptions): CityCorporationEntity[];
    getUpazilas(options?: QueryOptions): UpazilaEntity[];
    getUpazila(ref: EntityReference): UpazilaEntity | undefined;
    getUpazilasByDistrict(districtRef: EntityReference, options?: QueryOptions & {
        includeThanas?: false;
    }): UpazilaEntity[];
    getUpazilasByDistrict(districtRef: EntityReference, options: QueryOptions & {
        includeThanas: true;
    }): SubDistrictEntity[];
    getThanas(options?: QueryOptions): ThanaEntity[];
    getThana(ref: EntityReference): ThanaEntity | undefined;
    getThanasByDistrict(districtRef: EntityReference, options?: QueryOptions): ThanaEntity[];
    getThanasByCityCorporation(cityCorpRef: EntityReference, options?: QueryOptions): ThanaEntity[];
    getThanasByMetropolitan(metroCode: MetropolitanCode | string, options?: QueryOptions): ThanaEntity[];
    getSubDistrictsByDistrict(districtRef: EntityReference, options?: QueryOptions): SubDistrictEntity[];
    getUnions(options?: QueryOptions): UnionEntity[];
    getUnion(ref: EntityReference): UnionEntity | undefined;
    getUnionsByUpazila(upazilaRef: EntityReference, options?: QueryOptions): UnionEntity[];
    getVillagesByUnion(unionRef: EntityReference, options?: QueryOptions): VillageEntity[];
    getMouzasByUnion(unionRef: EntityReference, options?: QueryOptions): MouzaEntity[];
    getMouzasByUpazila(upazilaRef: EntityReference, options?: QueryOptions): MouzaEntity[];
    /**
     * Build the full parent-to-child administrative hierarchy for any entity reference.
     */
    getHierarchy(ref: EntityReference): HierarchyResult | undefined;
    /**
     * Format a human-readable bilingual address for any entity reference or coordinate.
     */
    getAddress(ref: EntityReference, options?: QueryOptions): string | undefined;
    /**
     * Search administrative entities by English name, Bangla name, ID, BBS code, or parentId.
     */
    search(query: string, options?: SearchOptions): SearchResult[];
    /**
     * Reverse geocode GPS coordinates to the most specific verified administrative level.
     * Uses point-in-polygon when boundaries are loaded, falling back to nearest centroid
     * without fabricating missing boundary precision.
     */
    reverseGeocode(coord: Coordinate, options?: ReverseGeocodeOptions): ReverseGeocodeResult;
    /**
     * Alias for `reverseGeocode`.
     */
    getLocationByCoordinates(coord: Coordinate, options?: ReverseGeocodeOptions): ReverseGeocodeResult;
    /**
     * Offline forward geocoding: resolve a location name, ID, code, or comma-separated
     * administrative address to coordinates and hierarchy.
     */
    forwardGeocode(address: string, options?: QueryOptions): ForwardGeocodeResult | undefined;
    private findNearestFromList;
    /**
     * Find the nearest administrative entity to a coordinate.
     */
    findNearest(coord: Coordinate, options?: {
        level?: AdminLevel;
        maxDistanceKm?: number;
    }): DistanceSearchResult | undefined;
    /**
     * Find all administrative entities within a given radius (km) of a coordinate,
     * sorted by ascending distance.
     */
    findWithinRadius(coord: Coordinate, radiusKm: number, options?: {
        level?: AdminLevel | AdminLevel[];
        limit?: number;
    }): DistanceSearchResult[];
    /**
     * Calculate distance between two coordinates or entity references.
     */
    distanceBetween(a: EntityReference, b: EntityReference, unit?: DistanceUnit): number;
    private resolveCoordinate;
    /**
     * Export entities of a given administrative level as a GeoJSON FeatureCollection.
     */
    toGeoJSON(level?: AdminLevel): GeoJSONFeatureCollection<GeoJSONPoint, AnyAdminEntity>;
    /**
     * Return dataset metadata, sources, licenses, and runtime counts.
     */
    getMetadata(): DatasetMetadata;
}

export { BDGeo as B };
