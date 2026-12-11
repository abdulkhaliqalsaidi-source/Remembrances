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

  function itemsForCategory(catKey) {
    if (catKey === 'all') return items.value;
    if (catKey === 'favorites') {
      return items.value.filter((item) => favorites.value.includes(item.id));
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
    const q = searchQuery.value.trim();
    if (!q) return base;
    return base.filter(
      (item) =>
        matchesArabicSearch(item.text, q) ||
        matchesArabicSearch(item.virtue || '', q) ||
        matchesArabicSearch(item.source || '', q)
    );
  });

  function isCompleted(thikrId) {
    ensureTodayProgress();
    return progress.value.completedIds.includes(thikrId);
  }

  function getRemaining(item) {
    ensureTodayProgress();
    if (isCompleted(item.id)) return 0;
    const saved = progress.value.counts[item.id];
    return typeof saved === 'number' ? saved : Number(item.repeat) || 1;
  }

  const categoryProgress = computed(() => {
    const list = itemsForCategory(selectedCategory.value);
    const total = list.length;
    const completed = list.filter((it) => isCompleted(it.id)).length;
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
    return list.every((it) => isCompleted(it.id));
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
   * Decrements counter for a thikr; returns { completedNow: boolean, nextThikrId: string|null }.
   */
  async function decrementThikr(item) {
    ensureTodayProgress();
    const current = getRemaining(item);
    if (current <= 0) {
      return { completedNow: false, nextThikrId: null };
    }
    const nextCount = current - 1;
    const nextCounts = { ...progress.value.counts, [item.id]: nextCount };
    const nextCompleted = new Set(progress.value.completedIds);
    let completedNow = false;

    if (nextCount <= 0) {
      nextCompleted.add(item.id);
      completedNow = true;
    }

    progress.value = {
      date: progress.value.date,
      completedIds: Array.from(nextCompleted),
      counts: nextCounts,
    };
    await persistProgress();

    let nextThikrId = null;
    if (completedNow) {
      const visible = filteredItems.value;
      const idx = visible.findIndex((x) => x.id === item.id);
      const after = visible.slice(idx + 1).find((x) => !isCompleted(x.id));
      const before = visible.slice(0, idx).find((x) => !isCompleted(x.id));
      nextThikrId = after?.id || before?.id || null;
      if (nextThikrId) {
        activeThikrId.value = nextThikrId;
      }
    }

    return { completedNow, nextThikrId };
  }

  async function resetThikr(item) {
    ensureTodayProgress();
    const nextCounts = { ...progress.value.counts };
    delete nextCounts[item.id];
    progress.value = {
      date: progress.value.date,
      completedIds: progress.value.completedIds.filter((id) => id !== item.id),
      counts: nextCounts,
    };
    await persistProgress();
  }

  async function resetCategoryProgress(catKey = selectedCategory.value) {
    ensureTodayProgress();
    const idsToReset = new Set(itemsForCategory(catKey).map((it) => it.id));
    const nextCounts = { ...progress.value.counts };
    for (const id of idsToReset) {
      delete nextCounts[id];
    }
    progress.value = {
      date: progress.value.date,
      completedIds: progress.value.completedIds.filter((id) => !idsToReset.has(id)),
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
    return favorites.value.includes(thikrId);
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
