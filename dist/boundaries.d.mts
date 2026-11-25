import { B as BDGeo } from './bd-geo-C_bQYhW1.mjs';
import { B as BDGeoConfig, c as BoundaryFeatureCollection } from './types-CzDqf3WQ.mjs';

declare const divisionBoundaries: BoundaryFeatureCollection;
declare const districtBoundaries: BoundaryFeatureCollection;
/**
 * Create a BDGeo instance preloaded with division (ADM1) and district (ADM2) GeoJSON polygons.
 */
declare function createBDGeoWithBoundaries(config?: BDGeoConfig): BDGeo;

export { createBDGeoWithBoundaries, districtBoundaries, divisionBoundaries };
