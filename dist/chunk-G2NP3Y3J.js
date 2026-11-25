'use strict';

// src/geospatial/coordinates.ts
var EARTH_RADIUS_KM = 6371.0088;
var BANGLADESH_BBOX = [88, 20.3, 92.7, 26.7];
function isValidCoordinate(coord) {
  if (!coord || typeof coord !== "object") return false;
  const c = coord;
  if (typeof c.latitude !== "number" || typeof c.longitude !== "number") return false;
  if (!Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return false;
  if (c.latitude < -90 || c.latitude > 90) return false;
  if (c.longitude < -180 || c.longitude > 180) return false;
  if (c.altitude !== void 0 && (typeof c.altitude !== "number" || !Number.isFinite(c.altitude))) {
    return false;
  }
  if (c.elevation !== void 0 && (typeof c.elevation !== "number" || !Number.isFinite(c.elevation))) {
    return false;
  }
  return true;
}
function isWithinBangladeshBounds(coord) {
  if (!isValidCoordinate(coord)) return false;
  const [minLon, minLat, maxLon, maxLat] = BANGLADESH_BBOX;
  return coord.longitude >= minLon && coord.longitude <= maxLon && coord.latitude >= minLat && coord.latitude <= maxLat;
}
function normalizeCoordinate(coord) {
  if (!isValidCoordinate(coord)) {
    throw new RangeError(
      `Invalid coordinate: latitude=${String(coord == null ? void 0 : coord.latitude)}, longitude=${String(coord == null ? void 0 : coord.longitude)}`
    );
  }
  const normalized = {
    latitude: coord.latitude,
    longitude: coord.longitude
  };
  if ("altitude" in coord && coord.altitude !== void 0) {
    normalized.altitude = coord.altitude;
  }
  if ("elevation" in coord && coord.elevation !== void 0) {
    normalized.elevation = coord.elevation;
  }
  return normalized;
}
function toRadians(deg) {
  return deg * Math.PI / 180;
}
function haversineDistance(a, b, unit = "km") {
  if (!isValidCoordinate(a) || !isValidCoordinate(b)) {
    throw new RangeError("Invalid coordinate provided to haversineDistance");
  }
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const km = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  if (unit === "m") return km * 1e3;
  if (unit === "mi") return km * 0.621371192;
  return km;
}
function calculateBoundingBox(coords) {
  if (!Array.isArray(coords) || coords.length === 0) {
    throw new RangeError("Cannot calculate bounding box of an empty coordinate list");
  }
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  for (const c of coords) {
    if (!isValidCoordinate(c)) {
      throw new RangeError("Invalid coordinate in calculateBoundingBox");
    }
    if (c.longitude < minLon) minLon = c.longitude;
    if (c.latitude < minLat) minLat = c.latitude;
    if (c.longitude > maxLon) maxLon = c.longitude;
    if (c.latitude > maxLat) maxLat = c.latitude;
  }
  return [minLon, minLat, maxLon, maxLat];
}
function isPointInBoundingBox(coord, bbox) {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  return coord.longitude >= minLon && coord.longitude <= maxLon && coord.latitude >= minLat && coord.latitude <= maxLat;
}

// src/geospatial/geometry.ts
function isPointInRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
function isPointInPolygon(coord, polygon, bbox) {
  if (!isValidCoordinate(coord)) return false;
  if (bbox && !isPointInBoundingBox(coord, bbox)) return false;
  const rings = Array.isArray(polygon) ? polygon : polygon.coordinates;
  if (!rings || rings.length === 0) return false;
  if (!isPointInRing(coord.longitude, coord.latitude, rings[0])) {
    return false;
  }
  for (let i = 1; i < rings.length; i++) {
    if (isPointInRing(coord.longitude, coord.latitude, rings[i])) {
      return false;
    }
  }
  return true;
}
function isPointInMultiPolygon(coord, multiPolygon, bbox) {
  if (!isValidCoordinate(coord)) return false;
  if (bbox && !isPointInBoundingBox(coord, bbox)) return false;
  const polygons = Array.isArray(multiPolygon) ? multiPolygon : multiPolygon.coordinates;
  for (const rings of polygons) {
    if (isPointInPolygon(coord, rings)) {
      return true;
    }
  }
  return false;
}
function isPointInGeometry(coord, geometry, bbox) {
  if (geometry.type === "Polygon") {
    return isPointInPolygon(coord, geometry, bbox);
  }
  if (geometry.type === "MultiPolygon") {
    return isPointInMultiPolygon(coord, geometry, bbox);
  }
  return false;
}

// src/geospatial/geojson.ts
function toGeoJSONPoint(coord) {
  if (!isValidCoordinate(coord)) {
    throw new RangeError("Invalid coordinate provided to toGeoJSONPoint");
  }
  const elevationValue = "altitude" in coord && coord.altitude !== void 0 ? coord.altitude : "elevation" in coord && coord.elevation !== void 0 ? coord.elevation : void 0;
  return {
    type: "Point",
    coordinates: elevationValue !== void 0 ? [coord.longitude, coord.latitude, elevationValue] : [coord.longitude, coord.latitude]
  };
}
function entityToGeoJSONFeature(entity) {
  if (entity.latitude === void 0 || entity.longitude === void 0) {
    throw new Error(`Entity "${entity.id}" does not have latitude/longitude coordinates`);
  }
  return {
    type: "Feature",
    id: entity.id,
    geometry: toGeoJSONPoint({
      latitude: entity.latitude,
      longitude: entity.longitude,
      altitude: entity.altitude,
      elevation: entity.elevation
    }),
    properties: entity
  };
}
function entitiesToGeoJSONFeatureCollection(entities) {
  const features = [];
  for (const entity of entities) {
    if (entity.latitude !== void 0 && entity.longitude !== void 0) {
      features.push(entityToGeoJSONFeature(entity));
    }
  }
  return {
    type: "FeatureCollection",
    features
  };
}
function coordinateFromGeoJSON(geojson) {
  const point = geojson.type === "Feature" ? geojson.geometry : geojson;
  if (!point || point.type !== "Point" || !Array.isArray(point.coordinates)) {
    throw new Error("Expected a valid GeoJSON Point or Point Feature");
  }
  const [longitude, latitude, altitude] = point.coordinates;
  const coord = altitude !== void 0 ? { latitude, longitude, altitude } : { latitude, longitude };
  if (!isValidCoordinate(coord)) {
    throw new RangeError("GeoJSON Point contains out-of-range coordinates");
  }
  return coord;
}
function isValidGeoJSON(input) {
  if (!input || typeof input !== "object") return false;
  const obj = input;
  switch (obj.type) {
    case "Point":
      return Array.isArray(obj.coordinates) && obj.coordinates.length >= 2 && typeof obj.coordinates[0] === "number" && typeof obj.coordinates[1] === "number" && isValidCoordinate({
        longitude: obj.coordinates[0],
        latitude: obj.coordinates[1]
      });
    case "Polygon":
      return Array.isArray(obj.coordinates) && obj.coordinates.length > 0;
    case "MultiPolygon":
      return Array.isArray(obj.coordinates) && obj.coordinates.length > 0;
    case "Feature":
      return obj.geometry !== void 0 && isValidGeoJSON(obj.geometry);
    case "FeatureCollection":
      return Array.isArray(obj.features) && obj.features.every((f) => isValidGeoJSON(f));
    default:
      return false;
  }
}

exports.BANGLADESH_BBOX = BANGLADESH_BBOX;
exports.calculateBoundingBox = calculateBoundingBox;
exports.coordinateFromGeoJSON = coordinateFromGeoJSON;
exports.entitiesToGeoJSONFeatureCollection = entitiesToGeoJSONFeatureCollection;
exports.entityToGeoJSONFeature = entityToGeoJSONFeature;
exports.haversineDistance = haversineDistance;
exports.isPointInBoundingBox = isPointInBoundingBox;
exports.isPointInGeometry = isPointInGeometry;
exports.isPointInMultiPolygon = isPointInMultiPolygon;
exports.isPointInPolygon = isPointInPolygon;
exports.isValidCoordinate = isValidCoordinate;
exports.isValidGeoJSON = isValidGeoJSON;
exports.isWithinBangladeshBounds = isWithinBangladeshBounds;
exports.normalizeCoordinate = normalizeCoordinate;
exports.toGeoJSONPoint = toGeoJSONPoint;
//# sourceMappingURL=chunk-G2NP3Y3J.js.map
//# sourceMappingURL=chunk-G2NP3Y3J.js.map