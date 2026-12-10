import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  isInQuietHours,
  pickNextRandomThikr,
  createScheduler,
} = require('../electron/scheduler.js');

const sampleAthkar = [
  { id: 'morning-001', category: 'morning', text: 'آية الكرسي', repeat: 1, tags: ['صباح', 'بعد الصلاة'] },
  { id: 'morning-002', category: 'morning', text: 'سورة الإخلاص', repeat: 3, tags: ['صباح', 'بعد الصلاة'] },
  { id: 'evening-001', category: 'evening', text: 'أمسينا وأمسى الملك لله', repeat: 1, tags: ['مساء'] },
];

function makeHarness({ settingsOverrides = {}, prayerProvider = null, startMs } = {}) {
  let nowMs = startMs ?? new Date(2026, 5, 10, 10, 0, 0).getTime();
  let state = { lastRandomThikrId: null, lastSentKeys: {} };
  const notifications = [];

  const settings = {
    randomReminder: { enabled: true, intervalMinutes: 30 },
    morningEveningReminder: { enabled: true, morningTime: '06:00', eveningTime: '17:00' },
    postPrayerReminder: { enabled: false, delayMinutes: 10 },
    quietHours: { enabled: true, start: '23:00', end: '05:00' },
    pauseUntil: null,
    ...settingsOverrides,
  };

  const scheduler = createScheduler({
    getSettings: () => settings,
    getAthkarList: () => sampleAthkar,
    getState: () => state,
    saveState: (next) => { state = next; },
    onNotify: (payload) => notifications.push({ ...payload, firedAt: nowMs }),
    getPrayerTimesForDate: prayerProvider,
    nowProvider: () => nowMs,
  });

  return {
    scheduler,
    notifications,
    settings,
    setNow: (ms) => { nowMs = ms; },
    advanceMs: (ms) => { nowMs += ms; },
    getNow: () => nowMs,
    getState: () => state,
  };
}

describe('Quiet hours helper', () => {
  it('handles overnight midnight-wrapping quiet hours accurately (23:00 to 05:00)', () => {
    const qh = { enabled: true, start: '23:00', end: '05:00' };
    expect(isInQuietHours(new Date(2026, 5, 10, 22, 59), qh)).toBe(false);
    expect(isInQuietHours(new Date(2026, 5, 10, 23, 0), qh)).toBe(true);
    expect(isInQuietHours(new Date(2026, 5, 10, 1, 30), qh)).toBe(true);
    expect(isInQuietHours(new Date(2026, 5, 10, 4, 59), qh)).toBe(true);
    expect(isInQuietHours(new Date(2026, 5, 10, 5, 0), qh)).toBe(false);
  });

  it('handles same-day quiet hours and disabled state', () => {
    expect(isInQuietHours(new Date(2026, 5, 10, 13, 30), { enabled: true, start: '13:00', end: '15:00' })).toBe(true);
    expect(isInQuietHours(new Date(2026, 5, 10, 15, 0), { enabled: true, start: '13:00', end: '15:00' })).toBe(false);
    expect(isInQuietHours(new Date(2026, 5, 10, 23, 30), { enabled: false, start: '23:00', end: '05:00' })).toBe(false);
  });
});

describe('Random non-repeating thikr selection', () => {
  it('never picks the exact same thikr twice in a row across 100 iterations', () => {
    let prevId = null;
    for (let i = 0; i < 100; i++) {
      const picked = pickNextRandomThikr(sampleAthkar, prevId);
      expect(picked).not.toBeNull();
      expect(picked.id).not.toBe(prevId);
      prevId = picked.id;
    }
  });

  it('returns the only item safely if list has length 1', () => {
    const only = [sampleAthkar[0]];
    expect(pickNextRandomThikr(only, only[0].id)).toEqual(only[0]);
  });
});

describe('Scheduler modes & resilience', () => {
  it('fires random reminder after configured interval and does not repeat consecutively', () => {
    const h = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: true, intervalMinutes: 15 },
        morningEveningReminder: { enabled: false },
      },
      startMs: new Date(2026, 5, 10, 10, 0, 0).getTime(),
    });

    h.scheduler.start();
    // 10 minutes later -> not yet
    h.advanceMs(10 * 60 * 1000);
    h.scheduler.evaluate(h.getNow());
    expect(h.notifications).toHaveLength(0);

    // Move past 15 minutes (in small normal ticks <= 2 min)
    h.advanceMs(5 * 60 * 1000);
    // Simulate normal tick sequence so lastTickAt isn't a sleep jump:
    h.scheduler.stop();

    // Test clean small-tick progression:
    const h2 = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: true, intervalMinutes: 15 },
        morningEveningReminder: { enabled: false },
      },
      startMs: new Date(2026, 5, 10, 10, 0, 0).getTime(),
    });
    h2.scheduler.start();
    for (let m = 1; m <= 15; m++) {
      h2.advanceMs(60 * 1000);
      h2.scheduler.evaluate(h2.getNow());
    }
    expect(h2.notifications).toHaveLength(1);
    const firstId = h2.notifications[0].thikr.id;

    for (let m = 1; m <= 15; m++) {
      h2.advanceMs(60 * 1000);
      h2.scheduler.evaluate(h2.getNow());
    }
    expect(h2.notifications).toHaveLength(2);
    expect(h2.notifications[1].thikr.id).not.toBe(firstId);
  });

  it('suppresses notifications during quiet hours and temporary pause', () => {
    const h = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: true, intervalMinutes: 15 },
        morningEveningReminder: { enabled: false },
        quietHours: { enabled: true, start: '23:00', end: '05:00' },
      },
      startMs: new Date(2026, 5, 10, 23, 0, 0).getTime(),
    });
    h.scheduler.start();
    for (let m = 1; m <= 15; m++) {
      h.advanceMs(60 * 1000);
      h.scheduler.evaluate(h.getNow());
    }
    expect(h.notifications).toHaveLength(0);

    // Outside quiet hours but paused
    const hPaused = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: true, intervalMinutes: 15 },
        morningEveningReminder: { enabled: false },
        pauseUntil: new Date(2026, 5, 10, 12, 0, 0).getTime(),
      },
      startMs: new Date(2026, 5, 10, 10, 0, 0).getTime(),
    });
    hPaused.scheduler.start();
    for (let m = 1; m <= 15; m++) {
      hPaused.advanceMs(60 * 1000);
      hPaused.scheduler.evaluate(hPaused.getNow());
    }
    expect(hPaused.notifications).toHaveLength(0);
  });

  it('fires morning and evening reminders exactly once per day at configured times', () => {
    const h = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: false },
        morningEveningReminder: { enabled: true, morningTime: '06:00', eveningTime: '17:00' },
      },
      startMs: new Date(2026, 5, 10, 5, 59, 0).getTime(),
    });
    h.scheduler.start();
    h.advanceMs(60 * 1000); // 06:00
    h.scheduler.evaluate(h.getNow());
    h.advanceMs(60 * 1000); // 06:01
    h.scheduler.evaluate(h.getNow());

    expect(h.notifications).toHaveLength(1);
    expect(h.notifications[0].type).toBe('morning');

    // Evening at 17:00
    h.setNow(new Date(2026, 5, 10, 16, 59, 0).getTime());
    h.scheduler.evaluate(h.getNow());
    h.advanceMs(60 * 1000); // 17:00
    h.scheduler.evaluate(h.getNow());
    h.advanceMs(60 * 1000); // 17:01
    h.scheduler.evaluate(h.getNow());

    expect(h.notifications).toHaveLength(2);
    expect(h.notifications[1].type).toBe('evening');
  });

  it('triggers post-prayer reminder after configured delay', () => {
    const dhuhrTime = new Date(2026, 5, 10, 12, 15, 0);
    const h = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: false },
        morningEveningReminder: { enabled: false },
        postPrayerReminder: { enabled: true, delayMinutes: 10 },
      },
      prayerProvider: () => ({ dhuhr: dhuhrTime }),
      startMs: new Date(2026, 5, 10, 12, 24, 0).getTime(),
    });
    h.scheduler.start();
    h.scheduler.evaluate(h.getNow()); // 12:24 (not yet, target 12:25)
    expect(h.notifications).toHaveLength(0);

    h.advanceMs(60 * 1000); // 12:25
    h.scheduler.evaluate(h.getNow());
    expect(h.notifications).toHaveLength(1);
    expect(h.notifications[0].type).toBe('after_prayer');
    expect(h.notifications[0].prayer).toBe('dhuhr');
  });

  it('recalculates after OS sleep/wake or clock jump without flooding missed notifications', () => {
    const h = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: true, intervalMinutes: 15 },
        morningEveningReminder: { enabled: true, morningTime: '06:00', eveningTime: '17:00' },
      },
      startMs: new Date(2026, 5, 10, 5, 50, 0).getTime(),
    });
    h.scheduler.start();

    // Simulate laptop sleeping from 05:50 until 11:30 AM (over 5.5 hours missed!)
    h.setNow(new Date(2026, 5, 10, 11, 30, 0).getTime());
    const result = h.scheduler.onSystemResume();

    // Must NOT flood with 20 missed random reminders or stale 06:00 morning alert!
    expect(h.notifications).toHaveLength(0);
    // Next scheduled random reminder should be recalculated to ~11:45 AM
    expect(result.nextReminderAt).toBe(new Date(2026, 5, 10, 11, 45, 0).getTime());
  });

  it('recalculates gracefully if system clock/timezone jumps backward', () => {
    const h = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: true, intervalMinutes: 30 },
        morningEveningReminder: { enabled: false },
      },
      startMs: new Date(2026, 5, 10, 14, 0, 0).getTime(),
    });
    h.scheduler.start();

    // Clock jumps backward 2 hours (e.g. timezone shift)
    h.setNow(new Date(2026, 5, 10, 12, 0, 0).getTime());
    const result = h.scheduler.evaluate(h.getNow());

    expect(h.notifications).toHaveLength(0);
    expect(result.nextReminderAt).toBe(new Date(2026, 5, 10, 12, 30, 0).getTime());
  });

  it('supports sub-5-minute intervals (e.g. 2 minutes and 0.5 minute = 30s)', () => {
    const h = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: true, intervalMinutes: 2 },
        morningEveningReminder: { enabled: false },
      },
      startMs: new Date(2026, 5, 10, 10, 0, 0).getTime(),
    });
    h.scheduler.start();

    h.advanceMs(60 * 1000);
    h.scheduler.evaluate(h.getNow());
    expect(h.notifications).toHaveLength(0);

    h.advanceMs(60 * 1000); // 2 minutes total
    h.scheduler.evaluate(h.getNow());
    expect(h.notifications).toHaveLength(1);

    const hHalf = makeHarness({
      settingsOverrides: {
        randomReminder: { enabled: true, intervalMinutes: 0.5 },
        morningEveningReminder: { enabled: false },
      },
      startMs: new Date(2026, 5, 10, 10, 0, 0).getTime(),
    });
    hHalf.scheduler.start();
    hHalf.advanceMs(30 * 1000);
    hHalf.scheduler.evaluate(hHalf.getNow());
    expect(hHalf.notifications).toHaveLength(1);
  });
});
