import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useTasbihStore, formatDateKey } from '../src/stores/tasbihStore.js';

describe('TasbihStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('auto-resets count to 0 upon reaching target, tracks cycles, and aggregates daily and weekly history', async () => {
    const store = useTasbihStore();
    await store.setTarget(3);
    await store.setPhrase('الحمد لله');

    const now = new Date();
    const r1 = await store.increment(now);
    const r2 = await store.increment(now);
    const r3 = await store.increment(now);

    expect(r1.goalReached).toBe(false);
    expect(r2.goalReached).toBe(false);
    expect(r3.goalReached).toBe(true);
    expect(r3.count).toBe(3);
    expect(store.currentCount).toBe(0);
    expect(store.cyclesCompleted).toBe(1);
    expect(store.todayCount).toBe(3);
    expect(store.weeklyTotal).toBe(3);
    expect(store.totalAllTime).toBe(3);

    const r4 = await store.increment(now);
    expect(r4.goalReached).toBe(false);
    expect(store.currentCount).toBe(1);
    expect(store.todayCount).toBe(4);
    expect(store.totalAllTime).toBe(4);

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    store.dailyHistory[formatDateKey(yesterday)] = 10;
    expect(store.weeklyTotal).toBe(14);

    await store.resetCurrent();
    expect(store.currentCount).toBe(0);
    expect(store.todayCount).toBe(4);
  });
});
