import type {
  BoundingBox,
  Coordinate2D,
  GeoJSONGeometry,
  GeoJSONMultiPolygon,
  GeoJSONPolygon,
} from '../core/types';
import { isPointInBoundingBox, isValidCoordinate } from './coordinates';

/**
 * Ray-casting point-in-ring test.
 * Ring coordinates are GeoJSON [longitude, latitude] pairs.
 */
function isPointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Check whether a coordinate lies inside a GeoJSON Polygon (supporting holes).
 */
export function isPointInPolygon(
  coord: Coordinate2D,
  polygon: GeoJSONPolygon | number[][][],
  bbox?: BoundingBox,
): boolean {
  if (!isValidCoordinate(coord)) return false;
  if (bbox && !isPointInBoundingBox(coord, bbox)) return false;

  const rings = Array.isArray(polygon) ? polygon : polygon.coordinates;
  if (!rings || rings.length === 0) return false;

  // Must be inside outer ring
  if (!isPointInRing(coord.longitude, coord.latitude, rings[0])) {
    return false;
  }

  // Must not be inside any inner hole ring
  for (let i = 1; i < rings.length; i++) {
    if (isPointInRing(coord.longitude, coord.latitude, rings[i])) {
      return false;
    }
  }

  return true;
}

/**
 * Check whether a coordinate lies inside a GeoJSON MultiPolygon.
 */
export function isPointInMultiPolygon(
  coord: Coordinate2D,
  multiPolygon: GeoJSONMultiPolygon | number[][][][],
  bbox?: BoundingBox,
): boolean {
  if (!isValidCoordinate(coord)) return false;
  if (bbox && !isPointInBoundingBox(coord, bbox)) return false;

  const polygons = Array.isArray(multiPolygon)
    ? multiPolygon
    : multiPolygon.coordinates;

  for (const rings of polygons) {
    if (isPointInPolygon(coord, rings)) {
      return true;
    }
  }
  return false;
}

/**
 * Check whether a coordinate lies inside a Polygon or MultiPolygon geometry.
 */
export function isPointInGeometry(
  coord: Coordinate2D,
  geometry: GeoJSONGeometry,
  bbox?: BoundingBox,
): boolean {
  if (geometry.type === 'Polygon') {
    return isPointInPolygon(coord, geometry, bbox);
  }
  if (geometry.type === 'MultiPolygon') {
    return isPointInMultiPolygon(coord, geometry, bbox);
  }
  return false;
}
