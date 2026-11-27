import defaultDivisions from '../data/divisions.json';
import defaultDistricts from '../data/districts.json';
import defaultCityCorporations from '../data/city-corporations.json';
import defaultUpazilas from '../data/upazilas.json';
import defaultThanas from '../data/thanas.json';
import defaultAdm1Boundaries from '../data/boundaries-adm1.json';
import datasetMetadata from '../data/metadata.json';
import {
  coordinateFromGeoJSON,
  entitiesToGeoJSONFeatureCollection,
  haversineDistance,
  isPointInGeometry,
  isValidCoordinate,
  normalizeCoordinate,
} from '../geospatial';
import {
  containsBangla,
  formatHierarchyAddress,
  getEntityName,
  normalizeBangla,
  normalizeEnglish,
} from '../utils';
import type {
  AdminLevel,
  AnyAdminEntity,
  BDGeoConfig,
  BoundaryFeature,
  BoundaryFeatureCollection,
  CityCorporationEntity,
  Coordinate,
  Coordinate2D,
  DatasetMetadata,
  DistanceSearchResult,
  DistanceUnit,
  DistrictEntity,
  DivisionEntity,
  EntityReference,
  ForwardGeocodeResult,
  GeoDataProvider,
  GeoEntity,
  GeoJSONFeatureCollection,
  GeoJSONPoint,
  HierarchyResult,
  Language,
  MetropolitanCode,
  MouzaEntity,
  QueryOptions,
  ReverseGeocodeOptions,
  ReverseGeocodeResult,
  SearchOptions,
  SearchResult,
  SubDistrictEntity,
  ThanaEntity,
  UnionEntity,
  UpazilaEntity,
  UpazilaQueryOptions,
  VillageEntity,
} from './types';

/**
 * Core Bangladesh Geographical Data & Geospatial Engine.
 *
 * Framework-agnostic, zero-runtime-dependency class with O(1) indexed lookups,
 * bilingual English/Bangla support, GeoJSON utilities, and extensible providers.
 */
export class BDGeo {
  private readonly defaultLanguage: Language;

  private divisions: DivisionEntity[] = [];
  private districts: DistrictEntity[] = [];
  private cityCorporations: CityCorporationEntity[] = [];
  private upazilas: UpazilaEntity[] = [];
  private thanas: ThanaEntity[] = [];
  private unions: UnionEntity[] = [];
  private villages: VillageEntity[] = [];
  private mouzas: MouzaEntity[] = [];

  // O(1) lookup indexes
  private byId = new Map<string, AnyAdminEntity>();
  private byLevelAndId = new Map<string, AnyAdminEntity>();
  private byCode = new Map<string, AnyAdminEntity>();
  private byLevelAndNameEn = new Map<string, AnyAdminEntity[]>();
  private byLevelAndNameBn = new Map<string, AnyAdminEntity[]>();

  private districtsByDivision = new Map<string, DistrictEntity[]>();
  private cityCorporationsByDivision = new Map<string, CityCorporationEntity[]>();
  private cityCorporationsByDistrict = new Map<string, CityCorporationEntity[]>();
  private cityCorporationsByShortCode = new Map<string, CityCorporationEntity>();
  private upazilasByDistrict = new Map<string, UpazilaEntity[]>();
  private thanasByDistrict = new Map<string, ThanaEntity[]>();
  private thanasByCityCorporation = new Map<string, ThanaEntity[]>();
  private thanasByMetropolitan = new Map<string, ThanaEntity[]>();
  private unionsByUpazila = new Map<string, UnionEntity[]>();
  private villagesByUnion = new Map<string, VillageEntity[]>();
  private mouzasByUnion = new Map<string, MouzaEntity[]>();
  private mouzasByUpazila = new Map<string, MouzaEntity[]>();

  // Spatial boundaries keyed by AdminLevel
  private boundariesByLevel = new Map<AdminLevel, BoundaryFeature[]>();

  constructor(config: BDGeoConfig = {}) {
    this.defaultLanguage = config.defaultLanguage ?? 'en';

    this.divisions = (config.divisions ?? defaultDivisions) as DivisionEntity[];
    this.districts = (config.districts ?? defaultDistricts) as DistrictEntity[];
    this.cityCorporations = (config.cityCorporations ?? defaultCityCorporations) as CityCorporationEntity[];
    this.upazilas = (config.upazilas ?? defaultUpazilas) as UpazilaEntity[];
    this.thanas = (config.thanas ?? defaultThanas) as ThanaEntity[];
    this.unions = config.unions ?? [];
    this.villages = config.villages ?? [];
    this.mouzas = config.mouzas ?? [];

    this.rebuildIndexes();

    // Load lightweight ADM1 (8 division polygons, ~38KB) by default for immediate polygon containment
    this.loadBoundaries(defaultAdm1Boundaries as BoundaryFeatureCollection);

    if (config.boundaries) {
      const list = Array.isArray(config.boundaries)
        ? config.boundaries
        : [config.boundaries];
      for (const collection of list) {
        this.loadBoundaries(collection);
      }
    }

    if (config.providers) {
      for (const provider of config.providers) {
        this.registerProvider(provider);
      }
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Index Management & Extensibility
  // ───────────────────────────────────────────────────────────────────────────

  private indexEntity(entity: AnyAdminEntity): void {
    if (!this.byId.has(entity.id)) {
      this.byId.set(entity.id, entity);
    }
    this.byLevelAndId.set(`${entity.level}:${entity.id}`, entity);
    if (entity.code) {
      this.byCode.set(entity.code.toUpperCase(), entity);
    }

    const enKey = `${entity.level}:${normalizeEnglish(entity.name)}`;
    const enList = this.byLevelAndNameEn.get(enKey) ?? [];
    enList.push(entity);
    this.byLevelAndNameEn.set(enKey, enList);

    if (entity.aliases) {
      for (const alias of entity.aliases) {
        if (containsBangla(alias)) {
          const bnAliasKey = `${entity.level}:${normalizeBangla(alias)}`;
          const bnAliasList = this.byLevelAndNameBn.get(bnAliasKey) ?? [];
          if (!bnAliasList.includes(entity)) bnAliasList.push(entity);
          this.byLevelAndNameBn.set(bnAliasKey, bnAliasList);
        } else {
          const enAliasKey = `${entity.level}:${normalizeEnglish(alias)}`;
          const enAliasList = this.byLevelAndNameEn.get(enAliasKey) ?? [];
          if (!enAliasList.includes(entity)) enAliasList.push(entity);
          this.byLevelAndNameEn.set(enAliasKey, enAliasList);
        }
      }
    }

    if (entity.bnName) {
      const bnKey = `${entity.level}:${normalizeBangla(entity.bnName)}`;
      const bnList = this.byLevelAndNameBn.get(bnKey) ?? [];
      bnList.push(entity);
      this.byLevelAndNameBn.set(bnKey, bnList);
    }
  }

  private rebuildIndexes(): void {
    this.byId.clear();
    this.byLevelAndId.clear();
    this.byCode.clear();
    this.byLevelAndNameEn.clear();
    this.byLevelAndNameBn.clear();
    this.districtsByDivision.clear();
    this.cityCorporationsByDivision.clear();
    this.cityCorporationsByDistrict.clear();
    this.cityCorporationsByShortCode.clear();
    this.upazilasByDistrict.clear();
    this.thanasByDistrict.clear();
    this.thanasByCityCorporation.clear();
    this.thanasByMetropolitan.clear();
    this.unionsByUpazila.clear();
    this.villagesByUnion.clear();
    this.mouzasByUnion.clear();
    this.mouzasByUpazila.clear();

    for (const d of this.divisions) {
      this.indexEntity(d);
    }
    for (const d of this.districts) {
      this.indexEntity(d);
      const list = this.districtsByDivision.get(d.divisionId) ?? [];
      list.push(d);
      this.districtsByDivision.set(d.divisionId, list);
    }
    for (const cc of this.cityCorporations) {
      this.indexEntity(cc);
      this.cityCorporationsByShortCode.set(cc.shortCode.toUpperCase(), cc);
      const divList = this.cityCorporationsByDivision.get(cc.divisionId) ?? [];
      divList.push(cc);
      this.cityCorporationsByDivision.set(cc.divisionId, divList);
      const distList = this.cityCorporationsByDistrict.get(cc.districtId) ?? [];
      distList.push(cc);
      this.cityCorporationsByDistrict.set(cc.districtId, distList);
    }
    for (const u of this.upazilas) {
      this.indexEntity(u);
      const list = this.upazilasByDistrict.get(u.districtId) ?? [];
      list.push(u);
      this.upazilasByDistrict.set(u.districtId, list);
    }
    for (const t of this.thanas) {
      this.indexEntity(t);
      const distList = this.thanasByDistrict.get(t.districtId) ?? [];
      distList.push(t);
      this.thanasByDistrict.set(t.districtId, distList);
      if (t.cityCorporationId) {
        const ccList = this.thanasByCityCorporation.get(t.cityCorporationId) ?? [];
        ccList.push(t);
        this.thanasByCityCorporation.set(t.cityCorporationId, ccList);
      }
      if (t.metropolitanCode) {
        const metroKey = t.metropolitanCode.toUpperCase();
        const mList = this.thanasByMetropolitan.get(metroKey) ?? [];
        mList.push(t);
        this.thanasByMetropolitan.set(metroKey, mList);
      }
    }
    for (const un of this.unions) {
      this.indexEntity(un);
      const list = this.unionsByUpazila.get(un.upazilaId) ?? [];
      list.push(un);
      this.unionsByUpazila.set(un.upazilaId, list);
    }
    for (const v of this.villages) {
      this.indexEntity(v);
      const list = this.villagesByUnion.get(v.unionId) ?? [];
      list.push(v);
      this.villagesByUnion.set(v.unionId, list);
    }
    for (const m of this.mouzas) {
      this.indexEntity(m);
      if (m.unionId) {
        const uList = this.mouzasByUnion.get(m.unionId) ?? [];
        uList.push(m);
        this.mouzasByUnion.set(m.unionId, uList);
      }
      const upList = this.mouzasByUpazila.get(m.upazilaId) ?? [];
      upList.push(m);
      this.mouzasByUpazila.set(m.upazilaId, upList);
    }
  }

  /**
   * Load or replace union-level records (e.g. from `@mahfuzar/bd-geo/unions`).
   */
  public loadUnions(unions: UnionEntity[]): this {
    this.unions = unions;
    this.rebuildIndexes();
    return this;
  }

  /**
   * Register village-level records.
   */
  public registerVillages(villages: VillageEntity[]): this {
    this.villages = [...this.villages, ...villages];
    this.rebuildIndexes();
    return this;
  }

  /**
   * Register mouza-level records.
   */
  public registerMouzas(mouzas: MouzaEntity[]): this {
    this.mouzas = [...this.mouzas, ...mouzas];
    this.rebuildIndexes();
    return this;
  }

  /**
   * Load GeoJSON boundary polygons for point-in-polygon reverse geocoding.
   */
  public loadBoundaries(collection: BoundaryFeatureCollection): this {
    if (!collection || collection.type !== 'FeatureCollection' || !Array.isArray(collection.features)) {
      throw new Error('Expected a valid GeoJSON FeatureCollection for boundaries');
    }
    for (const feature of collection.features) {
      const level = feature.properties?.level;
      if (!level) continue;
      const existing = this.boundariesByLevel.get(level) ?? [];
      // Replace if same id already exists
      const idx = existing.findIndex((f) => f.properties.id === feature.properties.id);
      if (idx >= 0) {
        existing[idx] = feature;
      } else {
        existing.push(feature);
      }
      this.boundariesByLevel.set(level, existing);
    }
    return this;
  }

  /**
   * Register a custom GeoDataProvider (e.g., villages, mouzas, boundaries, or updated datasets).
   */
  public registerProvider(provider: GeoDataProvider): this {
    if (provider.divisions) this.divisions = provider.divisions;
    if (provider.districts) this.districts = provider.districts;
    if (provider.cityCorporations) this.cityCorporations = provider.cityCorporations;
    if (provider.upazilas) this.upazilas = provider.upazilas;
    if (provider.thanas) this.thanas = provider.thanas;
    if (provider.unions) this.unions = [...this.unions, ...provider.unions];
    if (provider.villages) this.villages = [...this.villages, ...provider.villages];
    if (provider.mouzas) this.mouzas = [...this.mouzas, ...provider.mouzas];
    this.rebuildIndexes();

    if (provider.boundaries) {
      for (const b of provider.boundaries) {
        this.loadBoundaries(b);
      }
    }
    return this;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Entity Resolution & Helpers
  // ───────────────────────────────────────────────────────────────────────────

  private formatEntityList<T extends AnyAdminEntity>(
    list: T[],
    options?: QueryOptions,
  ): Array<T & { displayName?: string }> {
    const lang = options?.language;
    if (!lang) return list;
    return list.map((item) => ({
      ...item,
      displayName: getEntityName(item, lang),
    }));
  }

  /**
   * Resolve an entity by ID, BBS code, legacy numeric ID, English name, Bangla name,
   * Coordinate, or GeoJSON Point.
   */
  public resolveEntity(
    ref: EntityReference,
    preferredLevel?: AdminLevel,
  ): AnyAdminEntity | undefined {
    if (typeof ref === 'object' && ref !== null) {
      const coord =
        'type' in ref && ref.type === 'Point'
          ? coordinateFromGeoJSON(ref as GeoJSONPoint)
          : (ref as Coordinate);
      const rev = this.reverseGeocode(coord);
      if (preferredLevel) {
        return rev[preferredLevel];
      }
      return (
        rev.village ??
        rev.mouza ??
        rev.union ??
        rev.thana ??
        rev.upazila ??
        rev.cityCorporation ??
        rev.district ??
        rev.division
      );
    }

    if (typeof ref === 'number') {
      const levels: AdminLevel[] = preferredLevel
        ? [preferredLevel]
        : ['division', 'district', 'cityCorporation', 'upazila', 'thana', 'union', 'village', 'mouza'];
      for (const lvl of levels) {
        const list = this.getEntitiesByLevel(lvl);
        const match = list.find((e) => e.legacyId === ref);
        if (match) return match;
      }
      return undefined;
    }

    const raw = String(ref).trim();
    if (!raw) return undefined;

    // 1. Direct ID match (prefer preferredLevel when provided)
    const lowerRaw = raw.toLowerCase();
    if (preferredLevel) {
      const exact =
        this.byLevelAndId.get(`${preferredLevel}:${raw}`) ??
        this.byLevelAndId.get(`${preferredLevel}:${lowerRaw}`);
      if (exact) return exact;
    }
    const byId = this.byId.get(raw) ?? this.byId.get(lowerRaw);
    if (byId && (!preferredLevel || byId.level === preferredLevel)) {
      return byId;
    }

    // 1.5. City Corporation shortCode match (e.g. DNCC, DSCC, CCC)
    if (!preferredLevel || preferredLevel === 'cityCorporation') {
      const byShortCode = this.cityCorporationsByShortCode.get(raw.toUpperCase());
      if (byShortCode) return byShortCode;
    }

    // 2. Direct BBS code match
    const byCode = this.byCode.get(raw.toUpperCase());
    if (byCode && (!preferredLevel || byCode.level === preferredLevel)) {
      return byCode;
    }

    // 3. Name match (Bangla or English)
    const levels: AdminLevel[] = preferredLevel
      ? [preferredLevel]
      : ['division', 'district', 'cityCorporation', 'upazila', 'thana', 'union', 'village', 'mouza'];

    if (containsBangla(raw)) {
      const bnNorm = normalizeBangla(raw);
      for (const lvl of levels) {
        const hits = this.byLevelAndNameBn.get(`${lvl}:${bnNorm}`);
        if (hits && hits.length > 0) return hits[0];
      }
    } else {
      const enNorm = normalizeEnglish(raw);
      for (const lvl of levels) {
        const hits = this.byLevelAndNameEn.get(`${lvl}:${enNorm}`);
        if (hits && hits.length > 0) return hits[0];
      }
    }

    return preferredLevel ? undefined : (byId ?? byCode);
  }

  private getEntitiesByLevel(level: AdminLevel): AnyAdminEntity[] {
    switch (level) {
      case 'division':
        return this.divisions;
      case 'district':
        return this.districts;
      case 'cityCorporation':
        return this.cityCorporations;
      case 'upazila':
        return this.upazilas;
      case 'thana':
        return this.thanas;
      case 'union':
        return this.unions;
      case 'village':
        return this.villages;
      case 'mouza':
        return this.mouzas;
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Administrative Hierarchy Query API
  // ───────────────────────────────────────────────────────────────────────────

  public getById(id: string): AnyAdminEntity | undefined {
    return this.byId.get(id) ?? this.byId.get(id.toLowerCase());
  }

  public getByCode(code: string): AnyAdminEntity | undefined {
    return this.byCode.get(code.trim().toUpperCase());
  }

  public getDivisions(options?: QueryOptions): DivisionEntity[] {
    return this.formatEntityList(this.divisions, options);
  }

  public getDivision(ref: EntityReference): DivisionEntity | undefined {
    const entity = this.resolveEntity(ref, 'division');
    return entity?.level === 'division' ? entity : undefined;
  }

  public getDistricts(options?: QueryOptions): DistrictEntity[] {
    return this.formatEntityList(this.districts, options);
  }

  public getDistrict(ref: EntityReference): DistrictEntity | undefined {
    const entity = this.resolveEntity(ref, 'district');
    return entity?.level === 'district' ? entity : undefined;
  }

  public getDistrictsByDivision(
    divisionRef: EntityReference,
    options?: QueryOptions,
  ): DistrictEntity[] {
    const div = this.getDivision(divisionRef);
    if (!div) return [];
    const list = this.districtsByDivision.get(div.id) ?? [];
    return this.formatEntityList(list, options);
  }

  public getCityCorporations(options?: QueryOptions): CityCorporationEntity[] {
    return this.formatEntityList(this.cityCorporations, options);
  }

  public getCityCorporation(ref: EntityReference): CityCorporationEntity | undefined {
    const entity = this.resolveEntity(ref, 'cityCorporation');
    return entity?.level === 'cityCorporation' ? entity : undefined;
  }

  public getCityCorporationsByDivision(
    divisionRef: EntityReference,
    options?: QueryOptions,
  ): CityCorporationEntity[] {
    const div = this.getDivision(divisionRef);
    if (!div) return [];
    const list = this.cityCorporationsByDivision.get(div.id) ?? [];
    return this.formatEntityList(list, options);
  }

  public getCityCorporationsByDistrict(
    districtRef: EntityReference,
    options?: QueryOptions,
  ): CityCorporationEntity[] {
    const dist = this.getDistrict(districtRef);
    if (!dist) return [];
    const list = this.cityCorporationsByDistrict.get(dist.id) ?? [];
    return this.formatEntityList(list, options);
  }

  public getUpazilas(options?: QueryOptions): UpazilaEntity[] {
    return this.formatEntityList(this.upazilas, options);
  }

  public getUpazila(ref: EntityReference): UpazilaEntity | undefined {
    const entity = this.resolveEntity(ref, 'upazila');
    return entity?.level === 'upazila' ? entity : undefined;
  }

  public getUpazilasByDistrict(
    districtRef: EntityReference,
    options?: QueryOptions & { includeThanas?: false },
  ): UpazilaEntity[];
  public getUpazilasByDistrict(
    districtRef: EntityReference,
    options: QueryOptions & { includeThanas: true },
  ): SubDistrictEntity[];
  public getUpazilasByDistrict(
    districtRef: EntityReference,
    options?: UpazilaQueryOptions,
  ): SubDistrictEntity[] {
    const dist = this.getDistrict(districtRef);
    if (!dist) return [];
    const upazilas = this.upazilasByDistrict.get(dist.id) ?? [];
    if (options?.includeThanas) {
      const thanas = this.thanasByDistrict.get(dist.id) ?? [];
      return this.formatEntityList([...thanas, ...upazilas], options);
    }
    return this.formatEntityList(upazilas, options);
  }

  public getThanas(options?: QueryOptions): ThanaEntity[] {
    return this.formatEntityList(this.thanas, options);
  }

  public getThana(ref: EntityReference): ThanaEntity | undefined {
    const entity = this.resolveEntity(ref, 'thana');
    return entity?.level === 'thana' ? entity : undefined;
  }

  public getThanasByDistrict(
    districtRef: EntityReference,
    options?: QueryOptions,
  ): ThanaEntity[] {
    const dist = this.getDistrict(districtRef);
    if (!dist) return [];
    const list = this.thanasByDistrict.get(dist.id) ?? [];
    return this.formatEntityList(list, options);
  }

  public getThanasByCityCorporation(
    cityCorpRef: EntityReference,
    options?: QueryOptions,
  ): ThanaEntity[] {
    const cc = this.getCityCorporation(cityCorpRef);
    if (!cc) return [];
    const list = this.thanasByCityCorporation.get(cc.id) ?? [];
    return this.formatEntityList(list, options);
  }

  public getThanasByMetropolitan(
    metroCode: MetropolitanCode | string,
    options?: QueryOptions,
  ): ThanaEntity[] {
    const key = String(metroCode ?? '').trim().toUpperCase();
    if (!key) return [];
    const list = this.thanasByMetropolitan.get(key) ?? [];
    return this.formatEntityList(list, options);
  }

  public getSubDistrictsByDistrict(
    districtRef: EntityReference,
    options?: QueryOptions,
  ): SubDistrictEntity[] {
    return this.getUpazilasByDistrict(districtRef, { ...options, includeThanas: true });
  }

  public getUnions(options?: QueryOptions): UnionEntity[] {
    return this.formatEntityList(this.unions, options);
  }

  public getUnion(ref: EntityReference): UnionEntity | undefined {
    const entity = this.resolveEntity(ref, 'union');
    return entity?.level === 'union' ? entity : undefined;
  }

  public getUnionsByUpazila(
    upazilaRef: EntityReference,
    options?: QueryOptions,
  ): UnionEntity[] {
    const upa = this.getUpazila(upazilaRef);
    if (!upa) return [];
    const list = this.unionsByUpazila.get(upa.id) ?? [];
    return this.formatEntityList(list, options);
  }

  public getVillagesByUnion(
    unionRef: EntityReference,
    options?: QueryOptions,
  ): VillageEntity[] {
    const union = this.getUnion(unionRef);
    if (!union) return [];
    const list = this.villagesByUnion.get(union.id) ?? [];
    return this.formatEntityList(list, options);
  }

  public getMouzasByUnion(
    unionRef: EntityReference,
    options?: QueryOptions,
  ): MouzaEntity[] {
    const union = this.getUnion(unionRef);
    if (!union) return [];
    const list = this.mouzasByUnion.get(union.id) ?? [];
    return this.formatEntityList(list, options);
  }

  public getMouzasByUpazila(
    upazilaRef: EntityReference,
    options?: QueryOptions,
  ): MouzaEntity[] {
    const upa = this.getUpazila(upazilaRef);
    if (!upa) return [];
    const list = this.mouzasByUpazila.get(upa.id) ?? [];
    return this.formatEntityList(list, options);
  }

  /**
   * Build the full parent-to-child administrative hierarchy for any entity reference.
   */
  public getHierarchy(ref: EntityReference): HierarchyResult | undefined {
    const entity = this.resolveEntity(ref);
    if (!entity) return undefined;

    const result: HierarchyResult = { path: [] };

    if (entity.level === 'division') {
      result.division = entity;
      result.path = [entity];
      return result;
    }

    if (entity.level === 'district') {
      const div = this.byLevelAndId.get(`division:${entity.divisionId}`) as DivisionEntity | undefined;
      result.division = div;
      result.district = entity;
      result.path = [div, entity].filter(Boolean) as AnyAdminEntity[];
      return result;
    }

    if (entity.level === 'cityCorporation') {
      const dist = this.byLevelAndId.get(`district:${entity.districtId}`) as DistrictEntity | undefined;
      const div = this.byLevelAndId.get(`division:${entity.divisionId}`) as DivisionEntity | undefined;
      result.division = div;
      result.district = dist;
      result.cityCorporation = entity;
      result.path = [div, dist, entity].filter(Boolean) as AnyAdminEntity[];
      return result;
    }

    if (entity.level === 'upazila') {
      const dist = this.byLevelAndId.get(`district:${entity.districtId}`) as DistrictEntity | undefined;
      const div = this.byLevelAndId.get(`division:${entity.divisionId}`) as DivisionEntity | undefined;
      result.division = div;
      result.district = dist;
      result.upazila = entity;
      result.path = [div, dist, entity].filter(Boolean) as AnyAdminEntity[];
      return result;
    }

    if (entity.level === 'thana') {
      const cc = entity.cityCorporationId
        ? (this.byLevelAndId.get(`cityCorporation:${entity.cityCorporationId}`) as
            | CityCorporationEntity
            | undefined)
        : undefined;
      const dist = this.byLevelAndId.get(`district:${entity.districtId}`) as DistrictEntity | undefined;
      const div = this.byLevelAndId.get(`division:${entity.divisionId}`) as DivisionEntity | undefined;
      result.division = div;
      result.district = dist;
      result.cityCorporation = cc;
      result.thana = entity;
      result.path = [div, dist, cc, entity].filter(Boolean) as AnyAdminEntity[];
      return result;
    }

    if (entity.level === 'union') {
      const upa = this.byLevelAndId.get(`upazila:${entity.upazilaId}`) as UpazilaEntity | undefined;
      const dist = this.byLevelAndId.get(`district:${entity.districtId}`) as DistrictEntity | undefined;
      const div = this.byLevelAndId.get(`division:${entity.divisionId}`) as DivisionEntity | undefined;
      result.division = div;
      result.district = dist;
      result.upazila = upa;
      result.union = entity;
      result.path = [div, dist, upa, entity].filter(Boolean) as AnyAdminEntity[];
      return result;
    }

    if (entity.level === 'village') {
      const union = this.byLevelAndId.get(`union:${entity.unionId}`) as UnionEntity | undefined;
      const upa = this.byLevelAndId.get(`upazila:${entity.upazilaId}`) as UpazilaEntity | undefined;
      const dist = this.byLevelAndId.get(`district:${entity.districtId}`) as DistrictEntity | undefined;
      const div = this.byLevelAndId.get(`division:${entity.divisionId}`) as DivisionEntity | undefined;
      result.division = div;
      result.district = dist;
      result.upazila = upa;
      result.union = union;
      result.village = entity;
      result.path = [div, dist, upa, union, entity].filter(Boolean) as AnyAdminEntity[];
      return result;
    }

    if (entity.level === 'mouza') {
      const union = entity.unionId
        ? (this.byLevelAndId.get(`union:${entity.unionId}`) as UnionEntity | undefined)
        : undefined;
      const upa = this.byLevelAndId.get(`upazila:${entity.upazilaId}`) as UpazilaEntity | undefined;
      const dist = this.byLevelAndId.get(`district:${entity.districtId}`) as DistrictEntity | undefined;
      const div = this.byLevelAndId.get(`division:${entity.divisionId}`) as DivisionEntity | undefined;
      result.division = div;
      result.district = dist;
      result.upazila = upa;
      result.union = union;
      result.mouza = entity;
      result.path = [div, dist, upa, union, entity].filter(Boolean) as AnyAdminEntity[];
      return result;
    }

    return result;
  }

  /**
   * Format a human-readable bilingual address for any entity reference or coordinate.
   */
  public getAddress(ref: EntityReference, options?: QueryOptions): string | undefined {
    const lang = options?.language ?? this.defaultLanguage;
    const hierarchy = this.getHierarchy(ref);
    if (!hierarchy || hierarchy.path.length === 0) return undefined;
    return formatHierarchyAddress(hierarchy.path, lang);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Bilingual Search
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Search administrative entities by English name, Bangla name, ID, BBS code, or parentId.
   */
  public search(query: string, options: SearchOptions = {}): SearchResult[] {
    const raw = String(query ?? '').trim();
    if (!raw) return [];

    const lang = options.language ?? this.defaultLanguage;
    const limit = options.limit ?? 20;
    const levels: AdminLevel[] = options.level
      ? Array.isArray(options.level)
        ? options.level
        : [options.level]
      : [
          'division',
          'district',
          'cityCorporation',
          'upazila',
          'thana',
          'union',
          'village',
          'mouza',
        ];

    const isBn = containsBangla(raw);
    const normBn = isBn ? normalizeBangla(raw) : '';
    const normEn = !isBn ? normalizeEnglish(raw) : '';
    const rawLower = raw.toLowerCase();
    const rawUpper = raw.toUpperCase();

    const results: SearchResult[] = [];

    for (const lvl of levels) {
      const entities = this.getEntitiesByLevel(lvl);
      for (const entity of entities) {
        if (options.parentId && entity.parentId !== options.parentId) {
          continue;
        }

        let score = 0;
        let matchedField: SearchResult['matchedField'] = 'name';

        if (entity.id.toLowerCase() === rawLower) {
          score = 1.0;
          matchedField = 'id';
        } else if (entity.code && entity.code.toUpperCase() === rawUpper) {
          score = 0.98;
          matchedField = 'code';
        } else if (
          entity.level === 'cityCorporation' &&
          entity.shortCode.toUpperCase() === rawUpper
        ) {
          score = 0.98;
          matchedField = 'alias';
        } else if (isBn) {
          const entityBn = normalizeBangla(entity.bnName);
          if (entityBn === normBn) {
            score = 0.96;
            matchedField = 'bnName';
          } else if (entityBn.startsWith(normBn)) {
            score = 0.85;
            matchedField = 'bnName';
          } else if (entityBn.includes(normBn)) {
            score = 0.7;
            matchedField = 'bnName';
          }
        } else {
          const entityEn = normalizeEnglish(entity.name);
          const rawEn = entity.name.toLowerCase();
          if (entityEn === normEn || rawEn === rawLower) {
            score = 0.96;
            matchedField = entityEn === normEn && rawEn !== rawLower ? 'alias' : 'name';
          } else if (entityEn.startsWith(normEn) || rawEn.startsWith(rawLower)) {
            score = 0.85;
            matchedField = 'name';
          } else if (entityEn.includes(normEn) || rawEn.includes(rawLower)) {
            score = 0.7;
            matchedField = 'name';
          } else if (entity.id.toLowerCase().includes(rawLower)) {
            score = 0.6;
            matchedField = 'id';
          }
        }

        if (score < 0.94 && entity.aliases?.length) {
          for (const alias of entity.aliases) {
            if (isBn && containsBangla(alias)) {
              const aliasBn = normalizeBangla(alias);
              if (aliasBn === normBn && score < 0.94) {
                score = 0.94;
                matchedField = 'alias';
              } else if (aliasBn.includes(normBn) && score < 0.72) {
                score = 0.72;
                matchedField = 'alias';
              }
            } else if (!isBn && !containsBangla(alias)) {
              const aliasEn = normalizeEnglish(alias);
              const rawAlias = alias.toLowerCase();
              if ((aliasEn === normEn || rawAlias === rawLower) && score < 0.94) {
                score = 0.94;
                matchedField = 'alias';
              } else if ((aliasEn.startsWith(normEn) || rawAlias.startsWith(rawLower)) && score < 0.82) {
                score = 0.82;
                matchedField = 'alias';
              } else if ((aliasEn.includes(normEn) || rawAlias.includes(rawLower)) && score < 0.68) {
                score = 0.68;
                matchedField = 'alias';
              }
            }
          }
        }

        if (score > 0) {
          results.push({
            entity,
            displayName: getEntityName(entity, lang),
            score,
            matchedField,
          });
        }
      }
    }

    const levelRank: Record<AdminLevel, number> = {
      division: 0,
      district: 1,
      cityCorporation: 2,
      upazila: 3,
      thana: 4,
      union: 5,
      village: 6,
      mouza: 7,
    };

    results.sort(
      (a, b) =>
        b.score - a.score ||
        levelRank[a.entity.level] - levelRank[b.entity.level] ||
        a.entity.name.localeCompare(b.entity.name),
    );
    return results.slice(0, limit);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Geospatial, Reverse & Forward Geocoding
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Reverse geocode GPS coordinates to the most specific verified administrative level.
   * Uses point-in-polygon when boundaries are loaded, falling back to nearest centroid
   * without fabricating missing boundary precision.
   */
  public reverseGeocode(
    coord: Coordinate,
    options: ReverseGeocodeOptions = {},
  ): ReverseGeocodeResult {
    const normalized = normalizeCoordinate(coord);
    const lang = options.language ?? this.defaultLanguage;
    const maxDistanceKm = options.maxDistanceKm ?? 100;

    let division: DivisionEntity | undefined;
    let district: DistrictEntity | undefined;
    let cityCorporation: CityCorporationEntity | undefined;
    let upazila: UpazilaEntity | undefined;
    let thana: ThanaEntity | undefined;
    let union: UnionEntity | undefined;
    let accuracy: ReverseGeocodeResult['accuracy'] = 'none';
    let distanceKm: number | undefined;

    // 1. Check loaded polygon boundaries from most specific to broadest
    const thanaPolygons = this.boundariesByLevel.get('thana');
    if (thanaPolygons) {
      for (const f of thanaPolygons) {
        if (isPointInGeometry(normalized, f.geometry, f.properties.bbox)) {
          thana = this.getThana(f.properties.id);
          if (thana) {
            cityCorporation = thana.cityCorporationId
              ? (this.byLevelAndId.get(`cityCorporation:${thana.cityCorporationId}`) as
                  | CityCorporationEntity
                  | undefined)
              : undefined;
            district = this.byLevelAndId.get(`district:${thana.districtId}`) as DistrictEntity | undefined;
            division = this.byLevelAndId.get(`division:${thana.divisionId}`) as DivisionEntity | undefined;
            accuracy = 'polygon';
            break;
          }
        }
      }
    }

    const upazilaPolygons = !thana ? this.boundariesByLevel.get('upazila') : undefined;
    if (upazilaPolygons) {
      for (const f of upazilaPolygons) {
        if (isPointInGeometry(normalized, f.geometry, f.properties.bbox)) {
          upazila = this.getUpazila(f.properties.id);
          if (upazila) {
            district = this.byLevelAndId.get(`district:${upazila.districtId}`) as DistrictEntity | undefined;
            division = this.byLevelAndId.get(`division:${upazila.divisionId}`) as DivisionEntity | undefined;
            accuracy = 'polygon';
            break;
          }
        }
      }
    }

    if (!district) {
      const districtPolygons = this.boundariesByLevel.get('district');
      if (districtPolygons) {
        for (const f of districtPolygons) {
          if (isPointInGeometry(normalized, f.geometry, f.properties.bbox)) {
            district = this.getDistrict(f.properties.id);
            if (district) {
              division = this.byLevelAndId.get(`division:${district.divisionId}`) as DivisionEntity | undefined;
              accuracy = 'polygon';
              break;
            }
          }
        }
      }
    }

    if (!division) {
      const divisionPolygons = this.boundariesByLevel.get('division');
      if (divisionPolygons) {
        for (const f of divisionPolygons) {
          if (isPointInGeometry(normalized, f.geometry, f.properties.bbox)) {
            division = this.getDivision(f.properties.id);
            if (division) {
              accuracy = 'polygon';
              break;
            }
          }
        }
      }
    }

    // 2. If thana/upazila wasn't resolved by polygon, find nearest within district/division (or globally)
    if (!thana && !upazila) {
      const candidates: SubDistrictEntity[] = district
        ? this.getSubDistrictsByDistrict(district.id)
        : division
          ? [
              ...this.thanas.filter((t) => t.divisionId === division!.id),
              ...this.upazilas.filter((u) => u.divisionId === division!.id),
            ]
          : [...this.thanas, ...this.upazilas];

      const nearest = this.findNearestFromList(normalized, candidates, maxDistanceKm);
      if (nearest) {
        if (nearest.entity.level === 'thana') {
          thana = nearest.entity;
          cityCorporation = thana.cityCorporationId
            ? (this.byLevelAndId.get(`cityCorporation:${thana.cityCorporationId}`) as
                | CityCorporationEntity
                | undefined)
            : undefined;
        } else {
          upazila = nearest.entity;
        }
        distanceKm = Number(nearest.distanceKm.toFixed(3));
        if (!district) {
          district = this.byLevelAndId.get(`district:${nearest.entity.districtId}`) as
            | DistrictEntity
            | undefined;
        }
        if (!division) {
          division = this.byLevelAndId.get(`division:${nearest.entity.divisionId}`) as
            | DivisionEntity
            | undefined;
        }
        if (accuracy === 'none') accuracy = 'centroid';
      }
    }

    // 3. Optional union centroid lookup if unions are loaded
    if (options.includeUnion && upazila && this.unions.length > 0) {
      const unionCandidates = this.getUnionsByUpazila(upazila.id);
      const nearestUnion = this.findNearestFromList(normalized, unionCandidates, maxDistanceKm);
      if (nearestUnion) {
        union = nearestUnion.entity;
        distanceKm = Number(nearestUnion.distanceKm.toFixed(3));
      }
    }

    const path = [division, district, cityCorporation, upazila, thana, union].filter(
      Boolean,
    ) as AnyAdminEntity[];
    const matchedLevel = path.length > 0 ? path[path.length - 1].level : null;

    return {
      coordinate: normalized,
      matchedLevel,
      accuracy,
      distanceKm,
      division,
      district,
      cityCorporation,
      upazila,
      thana,
      union,
      formattedAddress: path.length > 0 ? formatHierarchyAddress(path, lang) : undefined,
    };
  }

  /**
   * Alias for `reverseGeocode`.
   */
  public getLocationByCoordinates(
    coord: Coordinate,
    options?: ReverseGeocodeOptions,
  ): ReverseGeocodeResult {
    return this.reverseGeocode(coord, options);
  }

  /**
   * Offline forward geocoding: resolve a location name, ID, code, or comma-separated
   * administrative address to coordinates and hierarchy.
   */
  public forwardGeocode(
    address: string,
    options: QueryOptions = {},
  ): ForwardGeocodeResult | undefined {
    const raw = String(address ?? '').trim();
    if (!raw) return undefined;

    const lang = options.language ?? this.defaultLanguage;
    const parts = raw
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    // Try direct search on full string first, then on the most specific segment
    const candidates = [raw, ...(parts.length > 1 ? [parts[0]] : [])];

    for (const q of candidates) {
      const hits = this.search(q, { limit: 10, language: lang });
      for (const hit of hits) {
        if (hit.entity.latitude !== undefined && hit.entity.longitude !== undefined) {
          const hierarchy = this.getHierarchy(hit.entity.id) ?? { path: [hit.entity] };
          return {
            query: raw,
            coordinate: {
              latitude: hit.entity.latitude,
              longitude: hit.entity.longitude,
            },
            entity: hit.entity,
            hierarchy,
            formattedAddress: formatHierarchyAddress(hierarchy.path, lang),
            confidence: hit.score,
          };
        }
      }
    }

    return undefined;
  }

  private findNearestFromList<T extends GeoEntity>(
    coord: Coordinate2D,
    entities: T[],
    maxDistanceKm = Infinity,
  ): DistanceSearchResult<T> | undefined {
    let best: DistanceSearchResult<T> | undefined;

    for (const entity of entities) {
      if (entity.latitude === undefined || entity.longitude === undefined) continue;
      const target = { latitude: entity.latitude, longitude: entity.longitude };
      const dist = haversineDistance(coord, target, 'km');
      if (dist <= maxDistanceKm && (!best || dist < best.distanceKm)) {
        best = {
          entity,
          distanceKm: dist,
          coordinate: target,
        };
      }
    }

    return best;
  }

  /**
   * Find the nearest administrative entity to a coordinate.
   */
  public findNearest(
    coord: Coordinate,
    options: { level?: AdminLevel; maxDistanceKm?: number } = {},
  ): DistanceSearchResult | undefined {
    if (!isValidCoordinate(coord)) {
      throw new RangeError('Invalid coordinate provided to findNearest');
    }
    const level = options.level ?? 'upazila';
    return this.findNearestFromList(
      coord,
      this.getEntitiesByLevel(level),
      options.maxDistanceKm ?? Infinity,
    );
  }

  /**
   * Find all administrative entities within a given radius (km) of a coordinate,
   * sorted by ascending distance.
   */
  public findWithinRadius(
    coord: Coordinate,
    radiusKm: number,
    options: { level?: AdminLevel | AdminLevel[]; limit?: number } = {},
  ): DistanceSearchResult[] {
    if (!isValidCoordinate(coord)) {
      throw new RangeError('Invalid coordinate provided to findWithinRadius');
    }
    if (!Number.isFinite(radiusKm) || radiusKm < 0) {
      throw new RangeError('radiusKm must be a non-negative finite number');
    }

    const levels: AdminLevel[] = options.level
      ? Array.isArray(options.level)
        ? options.level
        : [options.level]
      : ['upazila'];

    const matches: DistanceSearchResult[] = [];
    for (const lvl of levels) {
      for (const entity of this.getEntitiesByLevel(lvl)) {
        if (entity.latitude === undefined || entity.longitude === undefined) continue;
        const target = { latitude: entity.latitude, longitude: entity.longitude };
        const dist = haversineDistance(coord, target, 'km');
        if (dist <= radiusKm) {
          matches.push({
            entity,
            distanceKm: Number(dist.toFixed(3)),
            coordinate: target,
          });
        }
      }
    }

    matches.sort((a, b) => a.distanceKm - b.distanceKm);
    return options.limit ? matches.slice(0, options.limit) : matches;
  }

  /**
   * Calculate distance between two coordinates or entity references.
   */
  public distanceBetween(
    a: EntityReference,
    b: EntityReference,
    unit: DistanceUnit = 'km',
  ): number {
    const coordA = this.resolveCoordinate(a);
    const coordB = this.resolveCoordinate(b);
    return haversineDistance(coordA, coordB, unit);
  }

  private resolveCoordinate(ref: EntityReference): Coordinate2D {
    if (typeof ref === 'object' && ref !== null) {
      if ('type' in ref && ref.type === 'Point') {
        return coordinateFromGeoJSON(ref as GeoJSONPoint);
      }
      if (isValidCoordinate(ref)) return ref;
    }
    const entity = this.resolveEntity(ref);
    if (!entity || entity.latitude === undefined || entity.longitude === undefined) {
      throw new Error(`Could not resolve coordinates for reference: ${String(ref)}`);
    }
    return { latitude: entity.latitude, longitude: entity.longitude };
  }

  /**
   * Export entities of a given administrative level as a GeoJSON FeatureCollection.
   */
  public toGeoJSON(level: AdminLevel = 'district'): GeoJSONFeatureCollection<GeoJSONPoint, AnyAdminEntity> {
    return entitiesToGeoJSONFeatureCollection(this.getEntitiesByLevel(level));
  }

  /**
   * Return dataset metadata, sources, licenses, and runtime counts.
   */
  public getMetadata(): DatasetMetadata {
    const base = datasetMetadata as DatasetMetadata;
    return {
      ...base,
      counts: {
        divisions: this.divisions.length,
        districts: this.districts.length,
        cityCorporations: this.cityCorporations.length,
        upazilas: this.upazilas.length,
        thanas: this.thanas.length,
        unions: this.unions.length,
        villages: this.villages.length,
        mouzas: this.mouzas.length,
        boundaries: {
          division: this.boundariesByLevel.get('division')?.length ?? 0,
          district: this.boundariesByLevel.get('district')?.length ?? 0,
          upazila: this.boundariesByLevel.get('upazila')?.length ?? 0,
          thana: this.boundariesByLevel.get('thana')?.length ?? 0,
        },
      },
    };
  }
}
