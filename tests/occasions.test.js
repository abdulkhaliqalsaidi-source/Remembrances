import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { getHijriInfo, getTodayOccasions } = require('../electron/occasions.js');
const { createScheduler } = require('../electron/scheduler.js');

describe('Islamic occasions & Hijri calendar', () => {
  it('computes Hijri info offline with day, month, year, and Arabic string', () => {
    const info = getHijriInfo(new Date(2026, 4, 15, 10, 0));
    expect(typeof info.formatted).toBe('string');
    expect(info.formatted.length).toBeGreaterThan(4);
    expect(info.day).toBeGreaterThanOrEqual(1);
    expect(info.day).toBeLessThanOrEqual(30);
  });

  it('detects Friday Kahf & Salawat occasions', () => {
    // 2026-05-15 is a Friday
    const friday = new Date(2026, 4, 15, 9, 0);
    const list = getTodayOccasions(friday, {
      enabled: true,
      fridayKahf: true,
      fridaySalawat: true,
    });
    expect(list.some((o) => o.key === 'friday-kahf')).toBe(true);
    expect(list.some((o) => o.key === 'friday-salawat')).toBe(true);
  });

  it('detects Monday/Thursday fasting reminders on Sunday & Wednesday', () => {
    // 2026-05-10 is Sunday, 2026-05-13 is Wednesday
    const sunday = new Date(2026, 4, 10, 9, 0);
    const wednesday = new Date(2026, 4, 13, 9, 0);

    const sunList = getTodayOccasions(sunday, {
      enabled: true,
      mondayThursdayFasting: true,
    });
    const wedList = getTodayOccasions(wednesday, {
      enabled: true,
      mondayThursdayFasting: true,
    });

    expect(sunList.some((o) => o.key === 'fasting-monday-eve')).toBe(true);
    expect(wedList.some((o) => o.key === 'fasting-thursday-eve')).toBe(true);
  });
});

describe('Scheduler pre-prayer, adhan, and occasion alerts', () => {
  it('triggers pre-prayer and exact adhan notifications once per day', () => {
    const notified = [];
    let state = { lastRandomThikrId: null, lastSentKeys: {} };
    const dhuhrTime = new Date(2026, 4, 15, 12, 30, 0);

    const settings = {
      randomReminder: { enabled: false, intervalMinutes: 15 },
      morningEveningReminder: { enabled: false, morningTime: '06:00', eveningTime: '17:00' },
      postPrayerReminder: {
        enabled: false,
        delayMinutes: 10,
        prePrayerEnabled: true,
        prePrayerMinutes: 10,
        adhanAlertEnabled: true,
        cityName: 'مكة المكرمة',
      },
      occasionsReminder: {
        enabled: true,
        fridayKahf: true,
        fridaySalawat: false,
        reminderTime: '09:00',
      },
      quietHours: { enabled: false, start: '23:00', end: '05:00' },
      pauseUntil: null,
    };

    const scheduler = createScheduler({
      getSettings: () => settings,
      getAthkarList: () => [{ id: 'm1', category: 'morning', text: 'سبحان الله', repeat: 1 }],
      getState: () => state,
      saveState: (next) => {
        state = next;
      },
      getPrayerTimesForDate: () => ({ dhuhr: dhuhrTime }),
      onNotify: (payload) => notified.push(payload),
      nowProvider: () => new Date(2026, 4, 15, 9, 1, 0).getTime(),
    });

    // Friday 09:01 -> should fire Friday Kahf occasion
    scheduler.evaluate(new Date(2026, 4, 15, 9, 1, 0).getTime());
    expect(notified.some((n) => n.type === 'occasion' && n.occasionKey === 'friday-kahf')).toBe(true);

    // 12:20 -> 10 mins before Dhuhr -> pre_prayer
    scheduler.evaluate(new Date(2026, 4, 15, 12, 20, 30).getTime());
    expect(notified.some((n) => n.type === 'pre_prayer' && n.prayer === 'dhuhr')).toBe(true);

    // 12:30 -> exact Dhuhr -> adhan
    scheduler.evaluate(new Date(2026, 4, 15, 12, 30, 30).getTime());
    expect(notified.some((n) => n.type === 'adhan' && n.prayer === 'dhuhr')).toBe(true);
  });
});
