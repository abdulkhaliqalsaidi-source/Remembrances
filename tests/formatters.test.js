import { describe, it, expect } from 'vitest';
import {
  applyNumeralStyle,
  formatNumber,
  formatTime,
  formatHijriDate,
  formatGregorianDate,
  formatRemainingDuration,
  formatCountdownHMS,
} from '../src/utils/formatters.js';

describe('Unified Arabic Numeral & Date Formatters', () => {
  it('converts digits accurately between latn and arab styles', () => {
    expect(applyNumeralStyle('1234567890', 'latn')).toBe('1234567890');
    expect(applyNumeralStyle('1234567890', 'arab')).toBe('١٢٣٤٥٦٧٨٩٠');

    expect(formatNumber(1250, { numeralStyle: 'latn' })).toBe('1,250');
    expect(formatNumber(1250, { numeralStyle: 'arab' })).toBe('١,٢٥٠');
    expect(formatNumber(33, { numeralStyle: 'arab', useGrouping: false })).toBe('٣٣');
  });

  it('formats countdowns and remaining durations consistently', () => {
    expect(formatCountdownHMS(3665 * 1000, 'latn')).toBe('01:01:05');
    expect(formatCountdownHMS(3665 * 1000, 'arab')).toBe('٠١:٠١:٠٥');

    expect(formatRemainingDuration(95 * 60 * 1000, { compact: true, numeralStyle: 'latn' })).toBe('1س 35د');
    expect(formatRemainingDuration(95 * 60 * 1000, { compact: false, numeralStyle: 'arab' })).toBe('١ س ٣٥ د');
    expect(formatRemainingDuration(15 * 60 * 1000, { compact: false, numeralStyle: 'latn' })).toBe('15 دقيقة');
  });

  it('formats Hijri, Gregorian dates and time cleanly without throwing', () => {
    const sample = new Date(2026, 4, 15, 14, 30, 0);
    const hijri = formatHijriDate(sample, { numeralStyle: 'latn' });
    const greg = formatGregorianDate(sample, { numeralStyle: 'arab' });
    const timeStr = formatTime(sample, { numeralStyle: 'latn' });

    expect(typeof hijri).toBe('string');
    expect(hijri.length).toBeGreaterThan(4);
    expect(greg).toMatch(/[٠-٩]/);
    expect(timeStr).not.toBe('--:--');
    expect(formatTime(null)).toBe('--:--');
  });
});
