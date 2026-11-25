import type {
  BoundingBox,
  Coordinate,
  Coordinate2D,
  Coordinate3D,
  DistanceUnit,
} from '../core/types';

const EARTH_RADIUS_KM = 6371.0088;

/**
 * Bangladesh approximate geographical bounds (with small coastal/maritime buffer).
 */
export const BANGLADESH_BBOX: BoundingBox = [88.0, 20.3, 92.7, 26.7];

/**
 * Validate whether a coordinate has finite WGS84 latitude [-90, 90] and longitude [-180, 180].
 */
export function isValidCoordinate(coord: unknown): coord is Coordinate {
  if (!coord || typeof coord !== 'object') return false;
  const c = coord as Record<string, unknown>;
  if (typeof c.latitude !== 'number' || typeof c.longitude !== 'number') return false;
  if (!Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return false;
  if (c.latitude < -90 || c.latitude > 90) return false;
  if (c.longitude < -180 || c.longitude > 180) return false;
  if (c.altitude !== undefined && (typeof c.altitude !== 'number' || !Number.isFinite(c.altitude))) {
    return false;
  }
  if (c.elevation !== undefined && (typeof c.elevation !== 'number' || !Number.isFinite(c.elevation))) {
    return false;
  }
  return true;
}

/**
 * Check whether a coordinate falls within Bangladesh's approximate bounding box.
 */
export function isWithinBangladeshBounds(coord: Coordinate2D): boolean {
  if (!isValidCoordinate(coord)) return false;
  const [minLon, minLat, maxLon, maxLat] = BANGLADESH_BBOX;
  return (
    coord.longitude >= minLon &&
    coord.longitude <= maxLon &&
    coord.latitude >= minLat &&
    coord.latitude <= maxLat
  );
}

/**
 * Normalize a 2D or 3D coordinate object without inventing altitude/elevation.
 */
export function normalizeCoordinate(coord: Coordinate): Coordinate3D {
  if (!isValidCoordinate(coord)) {
    throw new RangeError(
      `Invalid coordinate: latitude=${String((coord as Coordinate2D)?.latitude)}, longitude=${String((coord as Coordinate2D)?.longitude)}`,
    );
  }
  const normalized: Coordinate3D = {
    latitude: coord.latitude,
    longitude: coord.longitude,
  };
  if ('altitude' in coord && coord.altitude !== undefined) {
    normalized.altitude = coord.altitude;
  }
  if ('elevation' in coord && coord.elevation !== undefined) {
    normalized.elevation = coord.elevation;
  }
  return normalized;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Calculate great-circle distance between two coordinates using the Haversine formula.
 */
export function haversineDistance(
  a: Coordinate2D,
  b: Coordinate2D,
  unit: DistanceUnit = 'km',
): number {
  if (!isValidCoordinate(a) || !isValidCoordinate(b)) {
    throw new RangeError('Invalid coordinate provided to haversineDistance');
  }

  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const km = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));

  if (unit === 'm') return km * 1000;
  if (unit === 'mi') return km * 0.621371192;
  return km;
}

/**
 * Calculate the axis-aligned bounding box [minLon, minLat, maxLon, maxLat] for a list of coordinates.
 */
export function calculateBoundingBox(coords: Coordinate2D[]): BoundingBox {
  if (!Array.isArray(coords) || coords.length === 0) {
    throw new RangeError('Cannot calculate bounding box of an empty coordinate list');
  }
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;

  for (const c of coords) {
    if (!isValidCoordinate(c)) {
      throw new RangeError('Invalid coordinate in calculateBoundingBox');
    }
    if (c.longitude < minLon) minLon = c.longitude;
    if (c.latitude < minLat) minLat = c.latitude;
    if (c.longitude > maxLon) maxLon = c.longitude;
    if (c.latitude > maxLat) maxLat = c.latitude;
  }

  return [minLon, minLat, maxLon, maxLat];
}

/**
 * Check if a coordinate lies inside a bounding box [minLon, minLat, maxLon, maxLat].
 */
export function isPointInBoundingBox(coord: Coordinate2D, bbox: BoundingBox): boolean {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  return (
    coord.longitude >= minLon &&
    coord.longitude <= maxLon &&
    coord.latitude >= minLat &&
    coord.latitude <= maxLat
  );
}
