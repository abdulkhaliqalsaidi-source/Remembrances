import { describe, it, expect, beforeEach } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const storeModule = require('../electron/store.js');

function makeMemoryStore() {
  const data = storeModule.createDefaultStoreData();
  return {
    get(key) {
      return data[key];
    },
    set(key, val) {
      data[key] = val;
    },
  };
}

describe('Store backup export/import, defaults & daily reset', () => {
  beforeEach(() => {
    storeModule.setStoreForTesting(makeMemoryStore());
  });

  it('validates backup schema and merges settings safely', () => {
    const initial = storeModule.getSettings();
    expect(initial.fontScale).toBe(2);
    expect(initial.quietHours.start).toBe('23:00');

    storeModule.updateSettings({ fontScale: 4, soundEnabled: false });
    const backup = storeModule.exportBackup();
    expect(backup.app).toBe('athkar-app');
    expect(backup.settings.fontScale).toBe(4);
    expect(backup.settings.soundEnabled).toBe(false);

    expect(() => storeModule.importBackup({ invalid: true })).toThrow();

    const imported = storeModule.importBackup({
      app: 'athkar-app',
      settings: { fontScale: 3 },
      favorites: ['morning-001', 'morning-002'],
    });
    expect(imported.settings.fontScale).toBe(3);
    expect(imported.settings.quietHours.end).toBe('05:00');
    expect(imported.favorites).toEqual(['morning-001', 'morning-002']);
  });

  it('resets daily progress automatically when date changes', () => {
    storeModule.saveProgress({
      date: '2026-01-01',
      completedIds: ['morning-001'],
      counts: { 'morning-002': 1 },
    });
    const tomorrow = new Date(2099, 0, 2);
    const nextDayProgress = storeModule.getProgress(tomorrow);
    expect(nextDayProgress.completedIds).toEqual([]);
    expect(nextDayProgress.counts).toEqual({});
  });
});
