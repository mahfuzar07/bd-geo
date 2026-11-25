import type {
  AnyAdminEntity,
  Coordinate,
  GeoJSONFeature,
  GeoJSONFeatureCollection,
  GeoJSONPoint,
} from '../core/types';
import { isValidCoordinate } from './coordinates';

/**
 * Convert a 2D or 3D coordinate to a GeoJSON Point geometry.
 */
export function toGeoJSONPoint(coord: Coordinate): GeoJSONPoint {
  if (!isValidCoordinate(coord)) {
    throw new RangeError('Invalid coordinate provided to toGeoJSONPoint');
  }
  const elevationValue =
    'altitude' in coord && coord.altitude !== undefined
      ? coord.altitude
      : 'elevation' in coord && coord.elevation !== undefined
        ? coord.elevation
        : undefined;

  return {
    type: 'Point',
    coordinates:
      elevationValue !== undefined
        ? [coord.longitude, coord.latitude, elevationValue]
        : [coord.longitude, coord.latitude],
  };
}

/**
 * Convert an administrative entity with coordinates into a GeoJSON Point Feature.
 */
export function entityToGeoJSONFeature<T extends AnyAdminEntity>(
  entity: T,
): GeoJSONFeature<GeoJSONPoint, T> {
  if (entity.latitude === undefined || entity.longitude === undefined) {
    throw new Error(`Entity "${entity.id}" does not have latitude/longitude coordinates`);
  }
  return {
    type: 'Feature',
    id: entity.id,
    geometry: toGeoJSONPoint({
      latitude: entity.latitude,
      longitude: entity.longitude,
      altitude: entity.altitude,
      elevation: entity.elevation,
    }),
    properties: entity,
  };
}

/**
 * Convert an array of administrative entities into a GeoJSON FeatureCollection.
 * Entities without coordinates are skipped.
 */
export function entitiesToGeoJSONFeatureCollection<T extends AnyAdminEntity>(
  entities: T[],
): GeoJSONFeatureCollection<GeoJSONPoint, T> {
  const features: Array<GeoJSONFeature<GeoJSONPoint, T>> = [];
  for (const entity of entities) {
    if (entity.latitude !== undefined && entity.longitude !== undefined) {
      features.push(entityToGeoJSONFeature(entity));
    }
  }
  return {
    type: 'FeatureCollection',
    features,
  };
}

/**
 * Parse a GeoJSON Point or Point Feature into a Coordinate object.
 */
export function coordinateFromGeoJSON(
  geojson: GeoJSONPoint | GeoJSONFeature<GeoJSONPoint>,
): Coordinate {
  const point = geojson.type === 'Feature' ? geojson.geometry : geojson;
  if (!point || point.type !== 'Point' || !Array.isArray(point.coordinates)) {
    throw new Error('Expected a valid GeoJSON Point or Point Feature');
  }
  const [longitude, latitude, altitude] = point.coordinates;
  const coord: Coordinate =
    altitude !== undefined ? { latitude, longitude, altitude } : { latitude, longitude };
  if (!isValidCoordinate(coord)) {
    throw new RangeError('GeoJSON Point contains out-of-range coordinates');
  }
  return coord;
}

/**
 * Validate basic GeoJSON structure (Point, Polygon, MultiPolygon, Feature, FeatureCollection).
 */
export function isValidGeoJSON(input: unknown): boolean {
  if (!input || typeof input !== 'object') return false;
  const obj = input as Record<string, unknown>;
  switch (obj.type) {
    case 'Point':
      return (
        Array.isArray(obj.coordinates) &&
        obj.coordinates.length >= 2 &&
        typeof obj.coordinates[0] === 'number' &&
        typeof obj.coordinates[1] === 'number' &&
        isValidCoordinate({
          longitude: obj.coordinates[0],
          latitude: obj.coordinates[1],
        })
      );
    case 'Polygon':
      return Array.isArray(obj.coordinates) && obj.coordinates.length > 0;
    case 'MultiPolygon':
      return Array.isArray(obj.coordinates) && obj.coordinates.length > 0;
    case 'Feature':
      return obj.geometry !== undefined && isValidGeoJSON(obj.geometry);
    case 'FeatureCollection':
      return (
        Array.isArray(obj.features) &&
        obj.features.every((f) => isValidGeoJSON(f))
      );
    default:
      return false;
  }
}
