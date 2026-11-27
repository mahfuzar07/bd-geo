import { useMemo } from 'react';
import data from '../data/bd-data.json';
import { BDGeo } from '../core';
import type {
  BDGeoConfig,
  CityCorporationEntity,
  District,
  Division,
  EntityReference,
  QueryOptions,
  SearchOptions,
  SearchResult,
  SubDistrictEntity,
  ThanaEntity,
  Upazila,
  UseBangladeshResult,
  UseDistrictsResult,
  UseDivisionsResult,
  UseUpazilasResult,
} from '../types';

const divisions = data.divisions as Division[];
const districts = data.districts as District[];
const upazilas = data.upazilas as Upazila[];

// ──────────────────────────────────────────────
// Legacy v1.0.0 hooks (preserved for backward compatibility)
// ──────────────────────────────────────────────

export function useDivisions(): UseDivisionsResult {
  return { divisions };
}

export function useDistricts(divisionId?: number): UseDistrictsResult {
  const filtered = useMemo(() => {
    if (!divisionId) return districts;
    return districts.filter((d) => d.division_id === divisionId);
  }, [divisionId]);

  return { districts: filtered };
}

export function useUpazilas(districtId?: number): UseUpazilasResult {
  const filtered = useMemo(() => {
    if (!districtId) return upazilas;
    return upazilas.filter((u) => u.district_id === districtId);
  }, [districtId]);

  return { upazilas: filtered };
}

export function useBangladesh(): UseBangladeshResult {
  const getDistrictsByDivision = useMemo(
    () => (divisionId: number) => districts.filter((d) => d.division_id === divisionId),
    [],
  );

  const getUpazilasByDistrict = useMemo(
    () => (districtId: number) => upazilas.filter((u) => u.district_id === districtId),
    [],
  );

  const getDivisionById = useMemo(
    () => (id: number) => divisions.find((d) => d.id === id),
    [],
  );

  const getDistrictById = useMemo(
    () => (id: number) => districts.find((d) => d.id === id),
    [],
  );

  const getUpazilaById = useMemo(
    () => (id: number) => upazilas.find((u) => u.id === id),
    [],
  );

  return {
    divisions,
    districts,
    upazilas,
    getDistrictsByDivision,
    getUpazilasByDistrict,
    getDivisionById,
    getDistrictById,
    getUpazilaById,
  };
}

// ──────────────────────────────────────────────
// v2.0.0 Hooks powered by BDGeo
// ──────────────────────────────────────────────

const sharedGeo = new BDGeo();

export function useBDGeo(config?: BDGeoConfig): BDGeo {
  return useMemo(() => (config ? new BDGeo(config) : sharedGeo), [config]);
}

export function useGeoSearch(query: string, options?: SearchOptions): SearchResult[] {
  return useMemo(() => sharedGeo.search(query, options), [query, options]);
}

export function useCityCorporations(
  districtOrDivisionRef?: EntityReference,
  options?: QueryOptions,
): CityCorporationEntity[] {
  return useMemo(() => {
    if (!districtOrDivisionRef) return sharedGeo.getCityCorporations(options);
    const byDistrict = sharedGeo.getCityCorporationsByDistrict(districtOrDivisionRef, options);
    if (byDistrict.length > 0) return byDistrict;
    return sharedGeo.getCityCorporationsByDivision(districtOrDivisionRef, options);
  }, [districtOrDivisionRef, options?.language]);
}

export function useThanas(
  districtOrCityCorpRef?: EntityReference,
  options?: QueryOptions,
): ThanaEntity[] {
  return useMemo(() => {
    if (!districtOrCityCorpRef) return sharedGeo.getThanas(options);
    const byCityCorp = sharedGeo.getThanasByCityCorporation(districtOrCityCorpRef, options);
    if (byCityCorp.length > 0) return byCityCorp;
    const byDistrict = sharedGeo.getThanasByDistrict(districtOrCityCorpRef, options);
    if (byDistrict.length > 0) return byDistrict;
    return typeof districtOrCityCorpRef === 'string'
      ? sharedGeo.getThanasByMetropolitan(districtOrCityCorpRef, options)
      : [];
  }, [districtOrCityCorpRef, options?.language]);
}

export function useSubDistricts(
  districtRef?: EntityReference,
  options?: QueryOptions,
): SubDistrictEntity[] {
  return useMemo(() => {
    if (!districtRef) {
      return [...sharedGeo.getThanas(options), ...sharedGeo.getUpazilas(options)];
    }
    return sharedGeo.getSubDistrictsByDistrict(districtRef, options);
  }, [districtRef, options?.language]);
}
