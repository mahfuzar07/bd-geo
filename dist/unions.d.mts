import { B as BDGeo } from './bd-geo-CN-T8oQM.mjs';
import { B as BDGeoConfig, U as UnionEntity } from './types-DqnraJ2c.mjs';

declare const unions: UnionEntity[];
/**
 * Create a BDGeo instance preloaded with all 4,540 Bangladesh unions.
 */
declare function createBDGeoWithUnions(config?: BDGeoConfig): BDGeo;

export { createBDGeoWithUnions, unions };
