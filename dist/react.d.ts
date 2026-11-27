import { B as BDGeo } from './bd-geo-uYYVfOxF.js';
import { B as BDGeoConfig, N as UseBangladeshResult, E as EntityReference, Q as QueryOptions, C as CityCorporationEntity, O as UseDistrictsResult, P as UseDivisionsResult, S as SearchOptions, y as SearchResult, z as SubDistrictEntity, T as ThanaEntity, V as UseUpazilasResult } from './types-DqnraJ2c.js';
export { k as District, m as Division, M as MetropolitanCode, I as Upazila } from './types-DqnraJ2c.js';

declare function useDivisions(): UseDivisionsResult;
declare function useDistricts(divisionId?: number): UseDistrictsResult;
declare function useUpazilas(districtId?: number): UseUpazilasResult;
declare function useBangladesh(): UseBangladeshResult;
declare function useBDGeo(config?: BDGeoConfig): BDGeo;
declare function useGeoSearch(query: string, options?: SearchOptions): SearchResult[];
declare function useCityCorporations(districtOrDivisionRef?: EntityReference, options?: QueryOptions): CityCorporationEntity[];
declare function useThanas(districtOrCityCorpRef?: EntityReference, options?: QueryOptions): ThanaEntity[];
declare function useSubDistricts(districtRef?: EntityReference, options?: QueryOptions): SubDistrictEntity[];

export { CityCorporationEntity, SubDistrictEntity, ThanaEntity, UseBangladeshResult, UseDistrictsResult, UseDivisionsResult, UseUpazilasResult, useBDGeo, useBangladesh, useCityCorporations, useDistricts, useDivisions, useGeoSearch, useSubDistricts, useThanas, useUpazilas };
