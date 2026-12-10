/**
 * Normalizes Arabic text by removing diacritics (tashkeel), Quranic annotation marks,
 * tatweel, and unifying alef/yaa/taa-marbuta forms for reliable offline search.
 *
 * @param {string} input
 * @returns {string}
 */
export function normalizeArabic(input) {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Checks whether an Arabic source text contains a query ignoring diacritics.
 *
 * @param {string} text
 * @param {string} query
 * @returns {boolean}
 */
export function matchesArabicSearch(text, query) {
  const q = normalizeArabic(query);
  if (!q) return true;
  return normalizeArabic(text).includes(q);
}
