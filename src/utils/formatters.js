/**
 * Unified number, date, Hijri date, and time formatting across the app.
 */

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/**
 * Converts Western digits 0-9 into Eastern Arabic-Indic digits when requested.
 *
 * @param {string|number} value
 * @param {'latn'|'arab'} numeralStyle
 * @returns {string}
 */
export function applyNumeralStyle(value, numeralStyle = 'latn') {
  const str = String(value ?? '');
  if (numeralStyle !== 'arab') return str;
  return str.replace(/\d/g, (d) => ARABIC_INDIC_DIGITS[Number(d)]);
}

/**
 * Formats an integer or number consistently with grouping and optional numeral style.
 *
 * @param {number|string} value
 * @param {{ numeralStyle?: 'latn'|'arab', useGrouping?: boolean }} [options]
 * @returns {string}
 */
export function formatNumber(value, { numeralStyle = 'latn', useGrouping = true } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return applyNumeralStyle(value ?? 0, numeralStyle);
  const formatted = useGrouping ? num.toLocaleString('en-US') : String(num);
  return applyNumeralStyle(formatted, numeralStyle);
}

/**
 * Formats a Date or ISO timestamp as localized Arabic time (HH:MM).
 *
 * @param {Date|string|number} input
 * @param {{ timeZone?: string|null, numeralStyle?: 'latn'|'arab' }} [options]
 * @returns {string}
 */
export function formatTime(input, { timeZone = null, numeralStyle = 'latn' } = {}) {
  if (!input) return '--:--';
  const dt = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(dt.getTime())) return '--:--';

  const locale = numeralStyle === 'arab' ? 'ar-SA' : 'ar-SA-u-nu-latn';
  const opts = { hour: '2-digit', minute: '2-digit' };
  if (timeZone) opts.timeZone = timeZone;

  try {
    return applyNumeralStyle(dt.toLocaleTimeString(locale, opts), numeralStyle);
  } catch {
    return applyNumeralStyle(
      dt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
      numeralStyle
    );
  }
}

/**
 * Formats a Hijri date using Umm al-Qura calendar with safe fallback.
 *
 * @param {Date|number} [input]
 * @param {{ includeWeekday?: boolean, includeYear?: boolean, numeralStyle?: 'latn'|'arab' }} [options]
 * @returns {string}
 */
export function formatHijriDate(
  input = new Date(),
  { includeWeekday = true, includeYear = true, numeralStyle = 'latn' } = {}
) {
  const dt = input instanceof Date ? input : new Date(input);
  const opts = {
    day: 'numeric',
    month: 'long',
    ...(includeWeekday ? { weekday: 'long' } : {}),
    ...(includeYear ? { year: 'numeric' } : {}),
  };

  const locales = [
    numeralStyle === 'arab' ? 'ar-SA-u-ca-islamic-umalqura' : 'ar-SA-u-ca-islamic-umalqura-nu-latn',
    numeralStyle === 'arab' ? 'ar-SA-u-ca-islamic' : 'ar-SA-u-ca-islamic-nu-latn',
  ];

  for (const loc of locales) {
    try {
      const formatted = new Intl.DateTimeFormat(loc, opts).format(dt);
      return applyNumeralStyle(formatted, numeralStyle);
    } catch {
      // Try next calendar locale
    }
  }
  return formatGregorianDate(dt, { includeWeekday, includeYear, numeralStyle });
}

/**
 * Formats a Gregorian date in Arabic consistently.
 *
 * @param {Date|number} [input]
 * @param {{ includeWeekday?: boolean, includeYear?: boolean, numeralStyle?: 'latn'|'arab' }} [options]
 * @returns {string}
 */
export function formatGregorianDate(
  input = new Date(),
  { includeWeekday = false, includeYear = true, numeralStyle = 'latn' } = {}
) {
  const dt = input instanceof Date ? input : new Date(input);
  const opts = {
    day: 'numeric',
    month: 'long',
    ...(includeWeekday ? { weekday: 'long' } : {}),
    ...(includeYear ? { year: 'numeric' } : {}),
  };
  const loc = numeralStyle === 'arab' ? 'ar-EG' : 'ar-EG-u-nu-latn';
  return applyNumeralStyle(dt.toLocaleDateString(loc, opts), numeralStyle);
}

/**
 * Formats a remaining duration in minutes into a compact Arabic label (e.g. "1س 25د" or "12 د").
 *
 * @param {number} diffMs
 * @param {{ compact?: boolean, numeralStyle?: 'latn'|'arab' }} [options]
 * @returns {string}
 */
export function formatRemainingDuration(diffMs, { compact = false, numeralStyle = 'latn' } = {}) {
  const diffMins = Math.max(0, Math.round(diffMs / 60000));
  const h = Math.floor(diffMins / 60);
  const m = diffMins % 60;
  let text;
  if (compact) {
    text = h > 0 ? `${h}س ${m}د` : `${m}د`;
  } else {
    text = h > 0 ? `${h} س ${m} د` : `${m} دقيقة`;
  }
  return applyNumeralStyle(text, numeralStyle);
}

/**
 * Formats countdown seconds into HH:MM:SS.
 *
 * @param {number} diffMs
 * @param {'latn'|'arab'} [numeralStyle]
 * @returns {string}
 */
export function formatCountdownHMS(diffMs, numeralStyle = 'latn') {
  const totalSec = Math.max(0, Math.floor(diffMs / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return applyNumeralStyle(`${h}:${m}:${s}`, numeralStyle);
}
