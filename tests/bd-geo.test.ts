import { describe, expect, it } from 'vitest';
import { BDGeo } from '../src';
import { createBDGeoWithUnions } from '../src/unions';

describe('BDGeo Hierarchy, Bilingual & Search API', () => {
  const geo = createBDGeoWithUnions();

  it('queries divisions, districts, upazilas, and unions by slug, name, code, and Bangla name', () => {
    expect(geo.getDivisions()).toHaveLength(8);

    const dhakaDistricts = geo.getDistrictsByDivision('dhaka');
    expect(dhakaDistricts.length).toBe(13);

    expect(geo.getDistrictsByDivision('ঢাকা')).toHaveLength(13);
    expect(geo.getDistrictsByDivision('BD30')).toHaveLength(13);

    const dhakaUpazilas = geo.getUpazilasByDistrict('dhaka');
    expect(dhakaUpazilas.length).toBeGreaterThanOrEqual(5);

    const savarUnions = geo.getUnionsByUpazila('savar');
    expect(savarUnions.length).toBeGreaterThan(5);
    expect(geo.getUnionsByUpazila('সাভার').length).toBe(savarUnions.length);
  });

  it('supports bilingual English and Bangla output without Banglish fallback', () => {
    const enDivs = geo.getDivisions({ language: 'en' });
    const bnDivs = geo.getDivisions({ language: 'bn' });

    expect(enDivs.some((d) => d.name === 'Dhaka')).toBe(true);
    expect(bnDivs.some((d) => d.bnName === 'ঢাকা')).toBe(true);

    const bnAddress = geo.getAddress('savar', { language: 'bn' });
    expect(bnAddress).toContain('সাভার');
    expect(bnAddress).toContain('ঢাকা জেলা');
    expect(bnAddress).toContain('ঢাকা বিভাগ');

    const enAddress = geo.getAddress('savar', { language: 'en' });
    expect(enAddress).toBe('Savar, Dhaka, Dhaka');
  });

  it('normalizes Bangla Unicode decomposed nukta characters and English aliases in search', () => {
    // Decomposed ড + ় vs precomposed ড়
    const decomposed = 'বগু\u09A1\u09BCা';
    const hitsBn = geo.search(decomposed);
    expect(hitsBn.length).toBeGreaterThan(0);
    expect(hitsBn[0].entity.id).toBe('bogura');

    // English spelling aliases
    expect(geo.search('Chittagong')[0].entity.id).toBe('chattogram');
    expect(geo.search('Comilla')[0].entity.id).toBe('cumilla');
    expect(geo.search('Barisal')[0].entity.id).toBe('barishal');
    expect(geo.search('Bogra')[0].entity.id).toBe('bogura');
    expect(geo.search('Jessore')[0].entity.id).toBe('jashore');
  });

  it('builds complete hierarchy paths and handles invalid IDs gracefully', () => {
    const hierarchy = geo.getHierarchy('savar');
    expect(hierarchy?.division?.id).toBe('dhaka');
    expect(hierarchy?.district?.id).toBe('dhaka');
    expect(hierarchy?.upazila?.id).toBe('savar');
    expect(hierarchy?.path).toHaveLength(3);

    expect(geo.getHierarchy('non-existent-place')).toBeUndefined();
    expect(geo.getDistrictsByDivision('non-existent')).toEqual([]);
    expect(geo.getAddress('non-existent')).toBeUndefined();
  });

  it('supports extensible Village and Mouza registration', () => {
    const customGeo = new BDGeo();
    customGeo.registerVillages([
      {
        id: 'aminbazar-village-1',
        name: 'Aminbazar',
        bnName: 'আমিনবাজার',
        level: 'village',
        parentId: 'savar-aminbazar',
        unionId: 'savar-aminbazar',
        upazilaId: 'savar',
        districtId: 'dhaka',
        divisionId: 'dhaka',
        latitude: 23.792,
        longitude: 90.295,
      },
    ]);
    customGeo.registerMouzas([
      {
        id: 'savar-mouza-1',
        name: 'Bank Town',
        bnName: 'ব্যাংক টাউন',
        jlNumber: 'JL-12',
        level: 'mouza',
        parentId: 'savar',
        upazilaId: 'savar',
        districtId: 'dhaka',
        divisionId: 'dhaka',
      },
    ]);

    expect(customGeo.getMouzasByUpazila('savar')).toHaveLength(1);
    expect(customGeo.search('আমিনবাজার')[0].entity.level).toBe('village');
  });
});
