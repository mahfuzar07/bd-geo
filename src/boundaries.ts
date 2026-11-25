import adm1Data from './data/boundaries-adm1.json';
import adm2Data from './data/boundaries-adm2.json';
import { BDGeo } from './core';
import type { BDGeoConfig, BoundaryFeatureCollection } from './core/types';

export const divisionBoundaries: BoundaryFeatureCollection =
  adm1Data as BoundaryFeatureCollection;

export const districtBoundaries: BoundaryFeatureCollection =
  adm2Data as BoundaryFeatureCollection;

/**
 * Create a BDGeo instance preloaded with division (ADM1) and district (ADM2) GeoJSON polygons.
 */
export function createBDGeoWithBoundaries(config: BDGeoConfig = {}): BDGeo {
  const extra = config.boundaries
    ? Array.isArray(config.boundaries)
      ? config.boundaries
      : [config.boundaries]
    : [];
  return new BDGeo({
    ...config,
    boundaries: [divisionBoundaries, districtBoundaries, ...extra],
  });
}
