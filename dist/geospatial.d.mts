import { e as BoundingBox, g as Coordinate2D, j as DistanceUnit, f as Coordinate, h as Coordinate3D, r as GeoJSONGeometry, s as GeoJSONMultiPolygon, u as GeoJSONPolygon, t as GeoJSONPoint, p as GeoJSONFeature, A as AnyAdminEntity, q as GeoJSONFeatureCollection } from './types-DqnraJ2c.mjs';

/**
 * Bangladesh approximate geographical bounds (with small coastal/maritime buffer).
 */
declare const BANGLADESH_BBOX: BoundingBox;
/**
 * Validate whether a coordinate has finite WGS84 latitude [-90, 90] and longitude [-180, 180].
 */
declare function isValidCoordinate(coord: unknown): coord is Coordinate;
/**
 * Check whether a coordinate falls within Bangladesh's approximate bounding box.
 */
declare function isWithinBangladeshBounds(coord: Coordinate2D): boolean;
/**
 * Normalize a 2D or 3D coordinate object without inventing altitude/elevation.
 */
declare function normalizeCoordinate(coord: Coordinate): Coordinate3D;
/**
 * Calculate great-circle distance between two coordinates using the Haversine formula.
 */
declare function haversineDistance(a: Coordinate2D, b: Coordinate2D, unit?: DistanceUnit): number;
/**
 * Calculate the axis-aligned bounding box [minLon, minLat, maxLon, maxLat] for a list of coordinates.
 */
declare function calculateBoundingBox(coords: Coordinate2D[]): BoundingBox;
/**
 * Check if a coordinate lies inside a bounding box [minLon, minLat, maxLon, maxLat].
 */
declare function isPointInBoundingBox(coord: Coordinate2D, bbox: BoundingBox): boolean;

/**
 * Check whether a coordinate lies inside a GeoJSON Polygon (supporting holes).
 */
declare function isPointInPolygon(coord: Coordinate2D, polygon: GeoJSONPolygon | number[][][], bbox?: BoundingBox): boolean;
/**
 * Check whether a coordinate lies inside a GeoJSON MultiPolygon.
 */
declare function isPointInMultiPolygon(coord: Coordinate2D, multiPolygon: GeoJSONMultiPolygon | number[][][][], bbox?: BoundingBox): boolean;
/**
 * Check whether a coordinate lies inside a Polygon or MultiPolygon geometry.
 */
declare function isPointInGeometry(coord: Coordinate2D, geometry: GeoJSONGeometry, bbox?: BoundingBox): boolean;

/**
 * Convert a 2D or 3D coordinate to a GeoJSON Point geometry.
 */
declare function toGeoJSONPoint(coord: Coordinate): GeoJSONPoint;
/**
 * Convert an administrative entity with coordinates into a GeoJSON Point Feature.
 */
declare function entityToGeoJSONFeature<T extends AnyAdminEntity>(entity: T): GeoJSONFeature<GeoJSONPoint, T>;
/**
 * Convert an array of administrative entities into a GeoJSON FeatureCollection.
 * Entities without coordinates are skipped.
 */
declare function entitiesToGeoJSONFeatureCollection<T extends AnyAdminEntity>(entities: T[]): GeoJSONFeatureCollection<GeoJSONPoint, T>;
/**
 * Parse a GeoJSON Point or Point Feature into a Coordinate object.
 */
declare function coordinateFromGeoJSON(geojson: GeoJSONPoint | GeoJSONFeature<GeoJSONPoint>): Coordinate;
/**
 * Validate basic GeoJSON structure (Point, Polygon, MultiPolygon, Feature, FeatureCollection).
 */
declare function isValidGeoJSON(input: unknown): boolean;

export { BANGLADESH_BBOX, calculateBoundingBox, coordinateFromGeoJSON, entitiesToGeoJSONFeatureCollection, entityToGeoJSONFeature, haversineDistance, isPointInBoundingBox, isPointInGeometry, isPointInMultiPolygon, isPointInPolygon, isValidCoordinate, isValidGeoJSON, isWithinBangladeshBounds, normalizeCoordinate, toGeoJSONPoint };
