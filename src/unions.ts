import unionsData from './data/unions.json';
import { BDGeo } from './core';
import type { BDGeoConfig, UnionEntity } from './core/types';

export const unions: UnionEntity[] = unionsData as UnionEntity[];

/**
 * Create a BDGeo instance preloaded with all 4,540 Bangladesh unions.
 */
export function createBDGeoWithUnions(config: BDGeoConfig = {}): BDGeo {
  return new BDGeo({
    ...config,
    unions: config.unions ?? unions,
  });
}
