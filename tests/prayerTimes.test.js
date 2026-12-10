import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { CITIES, CALCULATION_METHODS, calculatePrayerTimes, getPrayerDatesForScheduler } = require('../electron/prayerTimes.js');

describe('Offline Prayer Times (adhan)', () => {
  it('computes ordered prayer times offline for Makkah and Cairo', () => {
    const sampleDate = new Date(2026, 5, 10, 8, 0, 0);
    const makkah = calculatePrayerTimes(sampleDate, {
      latitude: 21.4225,
      longitude: 39.8262,
      calculationMethod: 'UmmAlQura',
      madhab: 'Shafi',
    });

    const fajr = new Date(makkah.times.fajr).getTime();
    const sunrise = new Date(makkah.times.sunrise).getTime();
    const dhuhr = new Date(makkah.times.dhuhr).getTime();
    const asr = new Date(makkah.times.asr).getTime();
    const maghrib = new Date(makkah.times.maghrib).getTime();
    const isha = new Date(makkah.times.isha).getTime();

    expect(fajr).toBeLessThan(sunrise);
    expect(sunrise).toBeLessThan(dhuhr);
    expect(dhuhr).toBeLessThan(asr);
    expect(asr).toBeLessThan(maghrib);
    expect(maghrib).toBeLessThan(isha);
    expect(makkah.nextPrayer).toBe('dhuhr');

    expect(CITIES.length).toBeGreaterThanOrEqual(20);
    expect(CALCULATION_METHODS.length).toBeGreaterThanOrEqual(8);
  });

  it('provides valid Date instances for the scheduler post-prayer mode', () => {
    const dates = getPrayerDatesForScheduler(new Date(2026, 5, 10, 12, 0, 0), {
      postPrayerReminder: {
        latitude: 30.0444,
        longitude: 31.2357,
        calculationMethod: 'Egyptian',
        madhab: 'Shafi',
      },
    });
    expect(dates.fajr instanceof Date).toBe(true);
    expect(dates.dhuhr instanceof Date).toBe(true);
    expect(dates.asr instanceof Date).toBe(true);
    expect(dates.maghrib instanceof Date).toBe(true);
    expect(dates.isha instanceof Date).toBe(true);
  });
});
