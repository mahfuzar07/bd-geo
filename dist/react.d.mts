import { B as BDGeo } from './bd-geo-C_bQYhW1.mjs';
import { B as BDGeoConfig, z as UseBangladeshResult, I as UseDistrictsResult, J as UseDivisionsResult, S as SearchOptions, w as SearchResult, K as UseUpazilasResult } from './types-CzDqf3WQ.mjs';
export { j as District, l as Division, x as Upazila } from './types-CzDqf3WQ.mjs';

declare function useDivisions(): UseDivisionsResult;
declare function useDistricts(divisionId?: number): UseDistrictsResult;
declare function useUpazilas(districtId?: number): UseUpazilasResult;
declare function useBangladesh(): UseBangladeshResult;
declare function useBDGeo(config?: BDGeoConfig): BDGeo;
declare function useGeoSearch(query: string, options?: SearchOptions): SearchResult[];

export { UseBangladeshResult, UseDistrictsResult, UseDivisionsResult, UseUpazilasResult, useBDGeo, useBangladesh, useDistricts, useDivisions, useGeoSearch, useUpazilas };
