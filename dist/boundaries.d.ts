import { B as BDGeo } from './bd-geo-Ci3UzF_j.js';
import { B as BDGeoConfig, c as BoundaryFeatureCollection } from './types-CzDqf3WQ.js';

declare const divisionBoundaries: BoundaryFeatureCollection;
declare const districtBoundaries: BoundaryFeatureCollection;
/**
 * Create a BDGeo instance preloaded with division (ADM1) and district (ADM2) GeoJSON polygons.
 */
declare function createBDGeoWithBoundaries(config?: BDGeoConfig): BDGeo;

export { createBDGeoWithBoundaries, districtBoundaries, divisionBoundaries };
