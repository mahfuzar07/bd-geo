import type { AnyAdminEntity, Language } from '../core/types';

/**
 * Common English spelling variations in Bangladesh administrative names.
 */
const ENGLISH_ALIASES: Record<string, string> = {
  barisal: 'barishal',
  chittagong: 'chattogram',
  comilla: 'cumilla',
  bogra: 'bogura',
  jessore: 'jashore',
  netrakona: 'netrokona',
  maulvibazar: 'moulvibazar',
  chapainawabganj: 'chapainababganj',
  'chapai nawabganj': 'chapainababganj',
  nawabganj: 'chapainababganj',
  jhalokati: 'jhalokathi',
  khagrachhari: 'khagrachari',
  'coxs bazar': 'coxs bazar',
  "cox's bazar": 'coxs bazar',
};

/**
 * Normalize Bangla text:
 * - Unicode NFC normalization
 * - Collapse decomposed nukta forms (ড় -> ড়, ঢ় -> ঢ়, য় -> য়)
 * - Strip zero-width joiners/non-joiners and normalize whitespace
 */
export function normalizeBangla(input: string): string {
  return input
    .normalize('NFC')
    .replace(/\u09A1\u09BC/g, '\u09DC') // ড + ় -> ড়
    .replace(/\u09A2\u09BC/g, '\u09DD') // ঢ + ় -> ঢ়
    .replace(/\u09AF\u09BC/g, '\u09DF') // য + ় -> য়
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalize English text for case-insensitive and punctuation-tolerant matching.
 */
export function normalizeEnglish(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return ENGLISH_ALIASES[cleaned] ?? cleaned;
}

/**
 * Detect whether a string contains Bengali Unicode characters (U+0980..U+09FF).
 */
export function containsBangla(input: string): boolean {
  return /[\u0980-\u09FF]/.test(input);
}

/**
 * Return the localized display name for an entity.
 * Never substitutes Banglish for Bangla.
 */
export function getEntityName(
  entity: Pick<AnyAdminEntity, 'name' | 'bnName'>,
  language: Language = 'en',
): string {
  if (language === 'bn') {
    return entity.bnName || entity.name;
  }
  return entity.name;
}

const LEVEL_LABELS_BN: Record<AnyAdminEntity['level'], string> = {
  division: 'বিভাগ',
  district: 'জেলা',
  cityCorporation: 'সিটি কর্পোরেশন',
  upazila: 'উপজেলা',
  thana: 'থানা',
  union: 'ইউনিয়ন',
  village: 'গ্রাম',
  mouza: 'মৌজা',
};

/**
 * Format an administrative hierarchy path (from top-level or leaf-level) as a readable address.
 */
export function formatHierarchyAddress(
  path: AnyAdminEntity[],
  language: Language = 'en',
): string {
  if (path.length === 0) return '';
  // Order from most specific (leaf) to broadest (division)
  const ordered = [...path].reverse();
  if (language === 'bn') {
    return ordered
      .map((item) => {
        const suffix =
          item.level === 'division' || item.level === 'district'
            ? ` ${LEVEL_LABELS_BN[item.level]}`
            : item.level === 'thana' && !item.bnName.endsWith('থানা')
              ? ` ${LEVEL_LABELS_BN.thana}`
              : '';
        return `${item.bnName}${suffix}`;
      })
      .join(', ');
  }
  return ordered.map((item) => item.name).join(', ');
}
