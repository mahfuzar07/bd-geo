import { describe, expect, it } from 'vitest';
import {
  BDGeo,
  calculateBoundingBox,
  coordinateFromGeoJSON,
  haversineDistance,
  isPointInPolygon,
  isValidCoordinate,
  isValidGeoJSON,
  normalizeCoordinate,
  toGeoJSONPoint,
} from '../src';
import { createBDGeoWithBoundaries } from '../src/boundaries';
import { upazilaBoundaries } from '../src/boundaries-upazilas';

describe('Geospatial Utilities & Geocoding', () => {
  const geoWithBoundaries = createBDGeoWithBoundaries({
    boundaries: [upazilaBoundaries],
  });

  it('validates and normalizes 2D and 3D coordinates without inventing altitude', () => {
    const c2d = normalizeCoordinate({ latitude: 23.8103, longitude: 90.4125 });
    expect(c2d.altitude).toBeUndefined();
    expect(c2d.elevation).toBeUndefined();

    const c3d = normalizeCoordinate({
      latitude: 23.8103,
      longitude: 90.4125,
      altitude: 35,
      elevation: 12,
    });
    expect(c3d.altitude).toBe(35);
    expect(c3d.elevation).toBe(12);

    expect(isValidCoordinate({ latitude: 91, longitude: 90 })).toBe(false);
    expect(isValidCoordinate({ latitude: 23.8, longitude: 181 })).toBe(false);
    expect(isValidCoordinate({ latitude: NaN, longitude: 90 })).toBe(false);
    expect(() => normalizeCoordinate({ latitude: -95, longitude: 90 })).toThrow();
  });

  it('computes accurate Haversine distances and bounding boxes', () => {
    const dhaka = { latitude: 23.8103, longitude: 90.4125 };
    const chattogram = { latitude: 22.3569, longitude: 91.7832 };

    const distKm = haversineDistance(dhaka, chattogram, 'km');
    expect(distKm).toBeGreaterThan(200);
    expect(distKm).toBeLessThan(230);

    const distM = haversineDistance(dhaka, chattogram, 'm');
    expect(distM).toBeCloseTo(distKm * 1000, 3);

    const bbox = calculateBoundingBox([dhaka, chattogram]);
    expect(bbox).toEqual([90.4125, 22.3569, 91.7832, 23.8103]);
  });

  it('detects point-in-polygon including polygons with holes', () => {
    const squareWithHole = {
      type: 'Polygon' as const,
      coordinates: [
        [
          [0, 0],
          [10, 0],
          [10, 10],
          [0, 10],
          [0, 0],
        ],
        [
          [3, 3],
          [7, 3],
          [7, 7],
          [3, 7],
          [3, 3],
        ],
      ],
    };

    expect(isPointInPolygon({ latitude: 1, longitude: 1 }, squareWithHole)).toBe(true);
    expect(isPointInPolygon({ latitude: 5, longitude: 5 }, squareWithHole)).toBe(false);
    expect(isPointInPolygon({ latitude: 12, longitude: 5 }, squareWithHole)).toBe(false);
  });

  it('reverse geocodes real Bangladesh GPS coordinates using polygon containment', () => {
    // Dhaka (Banani / Gulshan border)
    const dhakaRes = geoWithBoundaries.reverseGeocode({
      latitude: 23.7937,
      longitude: 90.4066,
      altitude: 14,
    });
    expect(dhakaRes.accuracy).toBe('polygon');
    expect(dhakaRes.division?.id).toBe('dhaka');
    expect(dhakaRes.district?.id).toBe('dhaka');
    expect(dhakaRes.thana?.id).toBe('gulshan');
    expect(dhakaRes.cityCorporation?.id).toBe('dhaka-north-city-corporation');
    expect(dhakaRes.coordinate.altitude).toBe(14);

    // Dhaka Mirpur (must resolve to Dhaka Mirpur thana, NOT Kushtia Mirpur)
    const mirpurRes = geoWithBoundaries.reverseGeocode({
      latitude: 23.7935,
      longitude: 90.3627,
    });
    expect(mirpurRes.accuracy).toBe('polygon');
    expect(mirpurRes.thana?.id).toBe('dhaka-mirpur');
    expect(mirpurRes.district?.id).toBe('dhaka');

    // Chattogram Panchlaish
    const ctgRes = geoWithBoundaries.reverseGeocode({
      latitude: 22.368,
      longitude: 91.832,
    });
    expect(ctgRes.accuracy).toBe('polygon');
    expect(ctgRes.thana?.id).toBe('panchlaish');
    expect(ctgRes.cityCorporation?.id).toBe('chattogram-city-corporation');
    expect(ctgRes.district?.id).toBe('chattogram');

    // Khulna Sonadanga
    const khulnaRes = geoWithBoundaries.reverseGeocode({
      latitude: 22.818,
      longitude: 89.54,
    });
    expect(khulnaRes.accuracy).toBe('polygon');
    expect(khulnaRes.thana?.id).toBe('sonadanga');
    expect(khulnaRes.cityCorporation?.id).toBe('khulna-city-corporation');

    // Rajshahi Boalia
    const rajshahiRes = geoWithBoundaries.reverseGeocode({
      latitude: 24.374,
      longitude: 88.604,
    });
    expect(rajshahiRes.accuracy).toBe('polygon');
    expect(rajshahiRes.thana?.id).toBe('boalia');
    expect(rajshahiRes.cityCorporation?.id).toBe('rajshahi-city-corporation');

    // Sylhet City
    const sylhetRes = geoWithBoundaries.reverseGeocode({
      latitude: 24.8949,
      longitude: 91.8687,
    });
    expect(sylhetRes.accuracy).toBe('polygon');
    expect(sylhetRes.division?.id).toBe('sylhet');
    expect(sylhetRes.district?.id).toBe('sylhet');

    // Cox's Bazar
    const coxRes = geoWithBoundaries.reverseGeocode({
      latitude: 21.4272,
      longitude: 92.0058,
    });
    expect(coxRes.accuracy).toBe('polygon');
    expect(coxRes.division?.id).toBe('chattogram');
    expect(coxRes.district?.id).toBe('coxs-bazar');
  });

  it('forward geocodes, finds nearest, finds within radius, and handles GeoJSON', () => {
    const geo = new BDGeo();
    const fwd = geo.forwardGeocode('Savar');
    expect(fwd).toBeDefined();
    expect(fwd?.entity.id).toBe('savar');
    expect(fwd?.coordinate.latitude).toBeGreaterThan(23);

    const nearby = geo.findWithinRadius(
      { latitude: 23.8103, longitude: 90.4125 },
      25,
      { level: 'upazila' },
    );
    expect(nearby.length).toBeGreaterThan(3);

    const dist = geo.distanceBetween('dhaka', 'chattogram');
    expect(dist).toBeGreaterThan(180);

    const pt = toGeoJSONPoint({ latitude: 23.8103, longitude: 90.4125, altitude: 35 });
    expect(isValidGeoJSON(pt)).toBe(true);
    expect(coordinateFromGeoJSON(pt)).toEqual({
      latitude: 23.8103,
      longitude: 90.4125,
      altitude: 35,
    });

    const fc = geo.toGeoJSON('division');
    expect(fc.type).toBe('FeatureCollection');
    expect(fc.features).toHaveLength(8);
    expect(isValidGeoJSON(fc)).toBe(true);
  });
});
