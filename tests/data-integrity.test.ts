import { describe, expect, it } from 'vitest';
import { BDGeo, isWithinBangladeshBounds } from '../src';
import { unions } from '../src/unions';
import { divisionBoundaries, districtBoundaries } from '../src/boundaries';
import { upazilaBoundaries } from '../src/boundaries-upazilas';

describe('Bangladesh Geographical Data Integrity', () => {
  const geo = new BDGeo({ unions });

  it('has complete administrative counts for divisions, districts, city corporations, upazilas, thanas, and unions', () => {
    expect(geo.getDivisions()).toHaveLength(8);
    expect(geo.getDistricts()).toHaveLength(64);
    expect(geo.getCityCorporations()).toHaveLength(12);
    expect(geo.getUpazilas()).toHaveLength(495);
    expect(geo.getThanas().length).toBeGreaterThanOrEqual(116);
    expect(geo.getThanasByMetropolitan('DMP')).toHaveLength(50);
    expect(geo.getThanasByMetropolitan('CMP')).toHaveLength(16);
    expect(geo.getThanasByMetropolitan('KMP')).toHaveLength(8);
    expect(geo.getThanasByMetropolitan('RMP')).toHaveLength(12);
    expect(geo.getThanasByMetropolitan('SMP')).toHaveLength(6);
    expect(geo.getThanasByMetropolitan('BMP')).toHaveLength(4);
    expect(geo.getThanasByMetropolitan('RpMP')).toHaveLength(6);
    expect(geo.getThanasByMetropolitan('GMP')).toHaveLength(8);
    expect(geo.getUnions()).toHaveLength(4540);
  });

  it('has unique IDs per administrative level and non-empty English/Bangla names', () => {
    const all = [
      ...geo.getDivisions(),
      ...geo.getDistricts(),
      ...geo.getCityCorporations(),
      ...geo.getUpazilas(),
      ...geo.getThanas(),
      ...geo.getUnions(),
    ];
    const keys = new Set<string>();
    for (const item of all) {
      expect(item.id).toBeTruthy();
      const key = `${item.level}:${item.id}`;
      expect(keys.has(key)).toBe(false);
      keys.add(key);

      expect(item.name.trim().length).toBeGreaterThan(0);
      expect(item.bnName.trim().length).toBeGreaterThan(0);
    }
  });

  it('maintains valid parent-child references without orphans', () => {
    const divIds = new Set(geo.getDivisions().map((d) => d.id));
    const distIds = new Set(geo.getDistricts().map((d) => d.id));
    const ccIds = new Set(geo.getCityCorporations().map((c) => c.id));
    const upaIds = new Set(geo.getUpazilas().map((u) => u.id));

    for (const d of geo.getDistricts()) {
      expect(divIds.has(d.divisionId)).toBe(true);
      expect(d.parentId).toBe(d.divisionId);
    }
    for (const cc of geo.getCityCorporations()) {
      expect(distIds.has(cc.districtId)).toBe(true);
      expect(divIds.has(cc.divisionId)).toBe(true);
      expect(cc.parentId).toBe(cc.districtId);
    }
    for (const u of geo.getUpazilas()) {
      expect(distIds.has(u.districtId)).toBe(true);
      expect(divIds.has(u.divisionId)).toBe(true);
      expect(u.parentId).toBe(u.districtId);
    }
    for (const t of geo.getThanas()) {
      expect(distIds.has(t.districtId)).toBe(true);
      expect(divIds.has(t.divisionId)).toBe(true);
      if (t.cityCorporationId) {
        expect(ccIds.has(t.cityCorporationId)).toBe(true);
      }
    }
    for (const un of geo.getUnions()) {
      expect(upaIds.has(un.upazilaId)).toBe(true);
      expect(distIds.has(un.districtId)).toBe(true);
      expect(divIds.has(un.divisionId)).toBe(true);
      expect(un.parentId).toBe(un.upazilaId);
    }
  });

  it('has valid Bangladesh coordinates whenever coordinates are present', () => {
    const all = [
      ...geo.getDivisions(),
      ...geo.getDistricts(),
      ...geo.getCityCorporations(),
      ...geo.getUpazilas(),
      ...geo.getThanas(),
      ...geo.getUnions(),
    ];
    for (const item of all) {
      if (item.latitude !== undefined && item.longitude !== undefined) {
        expect(
          isWithinBangladeshBounds({
            latitude: item.latitude,
            longitude: item.longitude,
          }),
        ).toBe(true);
      }
    }
  });

  it('includes valid GeoJSON boundary FeatureCollections for ADM1, ADM2, and ADM3', () => {
    expect(divisionBoundaries.type).toBe('FeatureCollection');
    expect(divisionBoundaries.features).toHaveLength(8);
    expect(districtBoundaries.type).toBe('FeatureCollection');
    expect(districtBoundaries.features).toHaveLength(64);
    expect(upazilaBoundaries.type).toBe('FeatureCollection');
    expect(upazilaBoundaries.features).toHaveLength(544);
  });
});
