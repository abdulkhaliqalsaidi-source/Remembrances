import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { getCategoryMeta } from '@/utils/categories';
import { matchesArabicSearch } from '@/utils/arabic';
import { getAthkarAPI } from '@/utils/bridge';

function localTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const useAthkarStore = defineStore('athkar', () => {
  const items = ref([]);
  const selectedCategory = ref('morning');
  const searchQuery = ref('');
  const favorites = ref([]);
  const progress = ref({
    date: localTodayStr(),
    completedIds: [],
    counts: {},
  });
  const activeThikrId = ref(null);
  const loading = ref(false);

  async function loadAll() {
    loading.value = true;
    try {
      const api = getAthkarAPI();
      if (api) {
        const [loadedItems, loadedFavs, loadedProgress] = await Promise.all([
          api.getAthkar(),
          api.getFavorites(),
          api.getProgress(),
        ]);
        items.value = Array.isArray(loadedItems) ? loadedItems : [];
        favorites.value = Array.isArray(loadedFavs) ? loadedFavs : [];
        progress.value = loadedProgress || { date: localTodayStr(), completedIds: [], counts: {} };
      } else if (import.meta.env?.DEV) {
        const mod = await import('../../data/athkar.json');
        items.value = Array.isArray(mod.default) ? mod.default : [];
      }
    } finally {
      loading.value = false;
    }
  }

  function ensureTodayProgress() {
    const today = localTodayStr();
    if (progress.value.date !== today) {
      progress.value = { date: today, completedIds: [], counts: {} };
      const api = getAthkarAPI();
      if (api) {
        api.saveProgress(progress.value);
      }
    }
  }

  const completedSet = computed(() => new Set(Array.isArray(progress.value?.completedIds) ? progress.value.completedIds : []));
  const completedBaseIdsSet = computed(() => {
    const out = new Set();
    for (const key of completedSet.value) {
      const idx = String(key).indexOf('::');
      out.add(idx >= 0 ? String(key).slice(idx + 2) : String(key));
    }
    return out;
  });
  const favoritesSet = computed(() => new Set(Array.isArray(favorites.value) ? favorites.value : []));

  function resolveScopeCategory(itemOrId, catKey = selectedCategory.value) {
    if (catKey && catKey !== 'all' && catKey !== 'favorites') {
      return catKey;
    }
    const id = typeof itemOrId === 'string' ? itemOrId : itemOrId?.id;
    const item =
      typeof itemOrId === 'object' && itemOrId
        ? itemOrId
        : items.value.find((it) => it.id === id);
    return item?.category || 'all';
  }

  function resolveProgressKey(itemOrId, catKey = selectedCategory.value) {
    const id = typeof itemOrId === 'string' ? itemOrId : itemOrId?.id;
    if (!id) return '';
    return `${resolveScopeCategory(itemOrId, catKey)}::${id}`;
  }

  function itemsForCategory(catKey) {
    if (catKey === 'all') return items.value;
    if (catKey === 'favorites') {
      return items.value.filter((item) => favoritesSet.value.has(item.id));
    }
    const meta = getCategoryMeta(catKey);
    return items.value.filter(
      (item) =>
        item.category === catKey ||
        (meta.tag && Array.isArray(item.tags) && item.tags.includes(meta.tag))
    );
  }

  const filteredItems = computed(() => {
    const base = itemsForCategory(selectedCategory.value);
    const q = String(searchQuery.value || '').trim();
    if (!q) return base;
    return base.filter(
      (item) =>
        matchesArabicSearch(item.text, q) ||
        matchesArabicSearch(item.virtue || '', q) ||
        matchesArabicSearch(item.source || '', q)
    );
  });

  function isCompleted(thikrId, catKey = selectedCategory.value) {
    if (!thikrId) return false;
    if (catKey === 'all' || catKey === 'favorites') {
      return completedBaseIdsSet.value.has(thikrId);
    }
    return completedSet.value.has(`${catKey}::${thikrId}`);
  }

  function getRemaining(item, catKey = selectedCategory.value) {
    if (!item) return 0;
    if (isCompleted(item.id, catKey)) return 0;
    const key = resolveProgressKey(item, catKey);
    const saved = progress.value?.counts?.[key];
    return typeof saved === 'number' && Number.isFinite(saved) ? saved : Number(item.repeat) || 1;
  }

  const categoryProgress = computed(() => {
    const catKey = selectedCategory.value;
    const list = itemsForCategory(catKey);
    const total = list.length;
    const completed = list.filter((it) => isCompleted(it.id, catKey)).length;
    return {
      total,
      completed,
      isComplete: total > 0 && completed === total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });

  function isCategoryComplete(catKey) {
    const list = itemsForCategory(catKey);
    if (list.length === 0) return false;
    return list.every((it) => isCompleted(it.id, catKey));
  }

  async function persistProgress() {
    const api = getAthkarAPI();
    if (api) {
      await api.saveProgress({
        date: progress.value.date,
        completedIds: [...progress.value.completedIds],
        counts: { ...progress.value.counts },
      });
    }
  }

  /**
   * Decrements counter for a thikr scoped to `catKey`; returns { completedNow: boolean, nextThikrId: string|null }.
   */
  async function decrementThikr(item, catKey = selectedCategory.value) {
    if (!item || !item.id) {
      return { completedNow: false, nextThikrId: null };
    }
    ensureTodayProgress();
    const current = getRemaining(item, catKey);
    if (current <= 0) {
      return { completedNow: false, nextThikrId: null };
    }
    const key = resolveProgressKey(item, catKey);
    const nextCount = Math.max(0, current - 1);
    const prevCounts = progress.value?.counts && typeof progress.value.counts === 'object' ? progress.value.counts : {};
    const nextCounts = { ...prevCounts, [key]: nextCount };
    const nextCompleted = new Set(Array.isArray(progress.value?.completedIds) ? progress.value.completedIds : []);
    let completedNow = false;

    if (nextCount <= 0) {
      nextCompleted.add(key);
      completedNow = true;
    }

    progress.value = {
      date: progress.value?.date || localTodayStr(),
      completedIds: Array.from(nextCompleted),
      counts: nextCounts,
    };
    try {
      await persistProgress();
    } catch {
      // Keep optimistic local state even if storage fails
    }

    let nextThikrId = null;
    if (completedNow) {
      const visible = filteredItems.value;
      const idx = visible.findIndex((x) => x.id === item.id);
      const after = visible.slice(idx + 1).find((x) => !isCompleted(x.id, catKey));
      const before = visible.slice(0, idx).find((x) => !isCompleted(x.id, catKey));
      nextThikrId = after?.id || before?.id || null;
      if (nextThikrId) {
        activeThikrId.value = nextThikrId;
      }
    }

    return { completedNow, nextThikrId };
  }

  async function resetThikr(item, catKey = selectedCategory.value) {
    if (!item || !item.id) return;
    ensureTodayProgress();
    const key = resolveProgressKey(item, catKey);
    const nextCounts = { ...progress.value.counts };
    delete nextCounts[key];
    delete nextCounts[item.id];
    progress.value = {
      date: progress.value.date,
      completedIds: progress.value.completedIds.filter((id) => id !== key && id !== item.id),
      counts: nextCounts,
    };
    await persistProgress();
  }

  async function resetCategoryProgress(catKey = selectedCategory.value) {
    ensureTodayProgress();
    const list = itemsForCategory(catKey);
    const keysToReset = new Set();
    for (const it of list) {
      keysToReset.add(resolveProgressKey(it, catKey));
      keysToReset.add(it.id);
    }
    const nextCounts = { ...progress.value.counts };
    for (const key of keysToReset) {
      delete nextCounts[key];
    }
    progress.value = {
      date: progress.value.date,
      completedIds: progress.value.completedIds.filter((id) => {
        if (keysToReset.has(id)) return false;
        if (catKey === 'all') return false;
        return true;
      }),
      counts: nextCounts,
    };
    await persistProgress();
  }

  async function toggleFavorite(thikrId) {
    const api = getAthkarAPI();
    if (api) {
      favorites.value = await api.toggleFavorite(thikrId);
    } else {
      const set = new Set(favorites.value);
      if (set.has(thikrId)) set.delete(thikrId);
      else set.add(thikrId);
      favorites.value = Array.from(set);
    }
  }

  function isFavorite(thikrId) {
    return favoritesSet.value.has(thikrId);
  }

  function focusThikr(thikrPayload) {
    if (!thikrPayload) return;
    const targetId = typeof thikrPayload === 'string' ? thikrPayload : thikrPayload.id;
    const found = items.value.find((it) => it.id === targetId);
    if (found) {
      if (thikrPayload.category) {
        selectedCategory.value = thikrPayload.category;
      } else {
        selectedCategory.value = found.category || 'all';
      }
      searchQuery.value = '';
      activeThikrId.value = found.id;
    } else if (thikrPayload.category) {
      selectedCategory.value = thikrPayload.category;
    }
  }

  function applyExternalProgress(nextProgress) {
    if (nextProgress && typeof nextProgress === 'object') {
      progress.value = {
        date: nextProgress.date || localTodayStr(),
        completedIds: Array.isArray(nextProgress.completedIds) ? nextProgress.completedIds : [],
        counts: nextProgress.counts && typeof nextProgress.counts === 'object' ? nextProgress.counts : {},
      };
    }
  }

  async function addCustomThikr(input) {
    const api = getAthkarAPI();
    let created;
    if (api && api.addCustomThikr) {
      created = await api.addCustomThikr(input);
    } else {
      created = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: 'custom',
        text: String(input?.text || '').trim(),
        repeat: Math.max(1, Number(input?.repeat) || 1),
        virtue: String(input?.virtue || '').trim(),
        source: String(input?.source || '').trim() || 'ذكر مخصّص',
        tags: ['أدعيتي'],
        isCustom: true,
        includeInReminders: input?.includeInReminders !== false,
      };
    }
    if (created) {
      items.value = [created, ...items.value];
    }
    return created;
  }

  async function updateCustomThikr(id, patch) {
    const api = getAthkarAPI();
    let updated;
    if (api && api.updateCustomThikr) {
      updated = await api.updateCustomThikr(id, patch);
    } else {
      const existing = items.value.find((it) => it.id === id);
      if (!existing) return null;
      updated = {
        ...existing,
        ...patch,
        repeat: Math.max(1, Number(patch?.repeat ?? existing.repeat) || 1),
      };
    }
    if (updated) {
      items.value = items.value.map((it) => (it.id === id ? updated : it));
    }
    return updated;
  }

  async function deleteCustomThikr(id) {
    const api = getAthkarAPI();
    if (api && api.deleteCustomThikr) {
      await api.deleteCustomThikr(id);
    }
    items.value = items.value.filter((it) => it.id !== id);
    favorites.value = favorites.value.filter((fid) => fid !== id);
  }

  return {
    items,
    selectedCategory,
    searchQuery,
    favorites,
    progress,
    activeThikrId,
    loading,
    filteredItems,
    categoryProgress,
    loadAll,
    ensureTodayProgress,
    itemsForCategory,
    isCompleted,
    getRemaining,
    isCategoryComplete,
    decrementThikr,
    resetThikr,
    resetCategoryProgress,
    toggleFavorite,
    isFavorite,
    focusThikr,
    applyExternalProgress,
    addCustomThikr,
    updateCustomThikr,
    deleteCustomThikr,
  };
});
