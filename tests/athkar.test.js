import { describe, it, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeArabic, matchesArabicSearch } from '../src/utils/arabic.js';
import { useAthkarStore } from '../src/stores/athkarStore.js';

const athkarData = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../data/athkar.json'), 'utf8')
);

describe('data/athkar.json validation', () => {
  it('contains complete authenticated athkar across all 10 categories with required schema fields', () => {
    expect(Array.isArray(athkarData)).toBe(true);
    expect(athkarData.length).toBeGreaterThanOrEqual(50);
    const ids = new Set();
    const categories = new Set();
    for (const item of athkarData) {
      expect(typeof item.id).toBe('string');
      expect(item.id.length).toBeGreaterThan(0);
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);

      expect(typeof item.category).toBe('string');
      categories.add(item.category);
      expect(typeof item.text).toBe('string');
      expect(item.text.length).toBeGreaterThan(5);
      expect(typeof item.repeat).toBe('number');
      expect(item.repeat).toBeGreaterThanOrEqual(1);
      expect(typeof item.source).toBe('string');
      expect(item.source.length).toBeGreaterThan(0);
      expect(Array.isArray(item.tags)).toBe(true);
    }

    for (const expectedCat of [
      'morning',
      'evening',
      'after_prayer',
      'sleep',
      'wakeup',
      'home',
      'food',
      'travel',
      'distress',
      'istighfar',
    ]) {
      expect(categories.has(expectedCat)).toBe(true);
    }
  });
});

describe('Arabic search normalization', () => {
  it('ignores tashkeel and normalizes hamza/yaa/taa marbuta', () => {
    const withTashkeel = 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ';
    expect(normalizeArabic(withTashkeel)).toBe('سبحان الله وبحمده');
    expect(matchesArabicSearch(withTashkeel, 'سبحان الله')).toBe(true);
    expect(matchesArabicSearch('أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ', 'اصبحنا')).toBe(true);
    expect(matchesArabicSearch('رَضِيتُ بِاللَّهِ رَبًّا', 'غير موجود')).toBe(false);
  });
});

describe('AthkarStore counter and favorites', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('decrements counter, marks item complete at 0, and advances to next item', async () => {
    const store = useAthkarStore();
    store.items = athkarData.slice(0, 3);
    store.selectedCategory = 'morning';

    const second = store.items[1]; // repeat: 3
    expect(store.getRemaining(second)).toBe(3);

    const r1 = await store.decrementThikr(second);
    expect(r1.completedNow).toBe(false);
    expect(store.getRemaining(second)).toBe(2);

    await store.decrementThikr(second);
    const r3 = await store.decrementThikr(second);
    expect(r3.completedNow).toBe(true);
    expect(store.isCompleted(second.id)).toBe(true);
    expect(r3.nextThikrId).toBe(store.items[2].id);
  });

  it('toggles favorites accurately', async () => {
    const store = useAthkarStore();
    await store.toggleFavorite('morning-001');
    expect(store.isFavorite('morning-001')).toBe(true);
    await store.toggleFavorite('morning-001');
    expect(store.isFavorite('morning-001')).toBe(false);
  });

  it('filters categories by primary category and tags, and searches without diacritics', () => {
    const store = useAthkarStore();
    store.items = athkarData;

    store.selectedCategory = 'after_prayer';
    expect(store.filteredItems.length).toBeGreaterThanOrEqual(4);

    store.selectedCategory = 'all';
    store.searchQuery = 'رضيت بالله ربا';
    expect(store.filteredItems.some((item) => item.id === 'morning-009')).toBe(true);
  });

  it('adds, updates, and deletes custom user adhkar', async () => {
    const store = useAthkarStore();
    const created = await store.addCustomThikr({
      text: 'اللهم إنك عفو تحب العفو فاعف عني',
      repeat: 3,
      virtue: 'دعاء ليلة القدر',
    });
    expect(created.isCustom).toBe(true);
    expect(created.category).toBe('custom');
    expect(store.itemsForCategory('custom')).toHaveLength(1);

    const updated = await store.updateCustomThikr(created.id, { repeat: 7 });
    expect(updated.repeat).toBe(7);

    await store.deleteCustomThikr(created.id);
    expect(store.itemsForCategory('custom')).toHaveLength(0);
  });

  it('tracks completion independently per category for shared athkar', async () => {
    const store = useAthkarStore();
    store.items = athkarData;

    const shared = store.items.find((it) => it.id === 'morning-001');
    expect(shared).toBeTruthy();

    store.selectedCategory = 'after_prayer';
    await store.decrementThikr(shared);

    expect(store.isCompleted('morning-001', 'after_prayer')).toBe(true);
    expect(store.isCompleted('morning-001', 'morning')).toBe(false);
    expect(store.isCompleted('morning-001', 'evening')).toBe(false);
    expect(store.isCompleted('morning-001', 'sleep')).toBe(false);
  });
});
