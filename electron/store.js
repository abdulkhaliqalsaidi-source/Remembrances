const Store = require('electron-store');

const DEFAULT_SETTINGS = {
  theme: 'system', // 'light' | 'dark' | 'system'
  fontScale: 2, // 1 (small) | 2 (medium) | 3 (large) | 4 (xlarge)
  autoLaunch: true,
  startMinimized: false,
  notificationStyle: 'native', // 'native' | 'custom'
  soundEnabled: true,
  soundTone: 'calm', // 'calm' | 'soft' | 'warm'
  randomReminder: {
    enabled: true,
    intervalMinutes: 3,
  },
  morningEveningReminder: {
    enabled: true,
    morningTime: '06:00',
    eveningTime: '17:00',
  },
  postPrayerReminder: {
    enabled: false,
    delayMinutes: 10,
    cityKey: 'makkah',
    cityName: 'مكة المكرمة',
    latitude: 21.4225,
    longitude: 39.8262,
    calculationMethod: 'UmmAlQura',
    madhab: 'Shafi',
  },
  quietHours: {
    enabled: true,
    start: '23:00',
    end: '05:00',
  },
  pauseUntil: null,
};

function getTodayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createDefaultStoreData() {
  return {
    settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
    progress: {
      date: getTodayDateString(),
      completedIds: [],
      counts: {},
    },
    favorites: [],
    tasbih: {
      currentCount: 0,
      target: 33,
      phrase: 'سبحان الله',
      dailyHistory: {},
      totalAllTime: 0,
    },
    schedulerState: {
      lastRandomThikrId: null,
      lastSentKeys: {},
    },
  };
}

let storeInstance = null;

function setStoreForTesting(customStore) {
  storeInstance = customStore;
}

function getStore() {
  if (!storeInstance) {
    storeInstance = new Store({
      name: 'athkar-config',
      defaults: createDefaultStoreData(),
    });
  }
  return storeInstance;
}

function deepMerge(target, source) {
  const output = { ...target };
  for (const key of Object.keys(source || {})) {
    const srcVal = source[key];
    const tgtVal = output[key];
    if (
      srcVal &&
      typeof srcVal === 'object' &&
      !Array.isArray(srcVal) &&
      tgtVal &&
      typeof tgtVal === 'object' &&
      !Array.isArray(tgtVal)
    ) {
      output[key] = deepMerge(tgtVal, srcVal);
    } else if (srcVal !== undefined) {
      output[key] = srcVal;
    }
  }
  return output;
}

function getSettings() {
  const store = getStore();
  const saved = store.get('settings');
  return deepMerge(DEFAULT_SETTINGS, saved || {});
}

function updateSettings(partial) {
  const store = getStore();
  const current = getSettings();
  const merged = deepMerge(current, partial || {});
  store.set('settings', merged);
  return merged;
}

function getProgress(now = new Date()) {
  const store = getStore();
  const today = getTodayDateString(now);
  const current = store.get('progress') || { date: today, completedIds: [], counts: {} };
  if (current.date !== today) {
    const reset = { date: today, completedIds: [], counts: {} };
    store.set('progress', reset);
    return reset;
  }
  return {
    date: current.date,
    completedIds: Array.isArray(current.completedIds) ? current.completedIds : [],
    counts: current.counts && typeof current.counts === 'object' ? current.counts : {},
  };
}

function saveProgress(nextProgress) {
  const store = getStore();
  const today = getTodayDateString();
  const normalized = {
    date: today,
    completedIds: Array.isArray(nextProgress?.completedIds) ? nextProgress.completedIds : [],
    counts: nextProgress?.counts && typeof nextProgress.counts === 'object' ? nextProgress.counts : {},
  };
  store.set('progress', normalized);
  return normalized;
}

function getFavorites() {
  const store = getStore();
  const list = store.get('favorites');
  return Array.isArray(list) ? list : [];
}

function toggleFavorite(thikrId) {
  const store = getStore();
  const list = new Set(getFavorites());
  if (list.has(thikrId)) {
    list.delete(thikrId);
  } else {
    list.add(thikrId);
  }
  const result = Array.from(list);
  store.set('favorites', result);
  return result;
}

function getTasbih() {
  const store = getStore();
  const saved = store.get('tasbih') || {};
  return {
    currentCount: Number.isFinite(saved.currentCount) ? saved.currentCount : 0,
    target: Number.isFinite(saved.target) && saved.target > 0 ? saved.target : 33,
    phrase: typeof saved.phrase === 'string' && saved.phrase.trim() ? saved.phrase : 'سبحان الله',
    dailyHistory: saved.dailyHistory && typeof saved.dailyHistory === 'object' ? saved.dailyHistory : {},
    totalAllTime: Number.isFinite(saved.totalAllTime) ? saved.totalAllTime : 0,
  };
}

function saveTasbih(nextTasbih) {
  const store = getStore();
  const current = getTasbih();
  const merged = {
    ...current,
    ...nextTasbih,
    dailyHistory:
      nextTasbih?.dailyHistory && typeof nextTasbih.dailyHistory === 'object'
        ? nextTasbih.dailyHistory
        : current.dailyHistory,
  };
  store.set('tasbih', merged);
  return merged;
}

function getSchedulerState() {
  const store = getStore();
  const state = store.get('schedulerState') || {};
  return {
    lastRandomThikrId: state.lastRandomThikrId || null,
    lastSentKeys: state.lastSentKeys && typeof state.lastSentKeys === 'object' ? state.lastSentKeys : {},
  };
}

function saveSchedulerState(nextState) {
  const store = getStore();
  store.set('schedulerState', nextState);
  return nextState;
}

function exportBackup() {
  return {
    app: 'athkar-app',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: getSettings(),
    favorites: getFavorites(),
    tasbih: getTasbih(),
  };
}

function importBackup(data) {
  if (!data || typeof data !== 'object' || data.app !== 'athkar-app') {
    throw new Error('ملف النسخة الاحتياطية غير صالح أو لا يخص تطبيق أذكار المسلم');
  }
  const store = getStore();
  if (data.settings && typeof data.settings === 'object') {
    const merged = deepMerge(DEFAULT_SETTINGS, data.settings);
    store.set('settings', merged);
  }
  if (Array.isArray(data.favorites)) {
    const validFavs = data.favorites.filter((id) => typeof id === 'string');
    store.set('favorites', Array.from(new Set(validFavs)));
  }
  if (data.tasbih && typeof data.tasbih === 'object') {
    saveTasbih(data.tasbih);
  }
  return exportBackup();
}

module.exports = {
  DEFAULT_SETTINGS,
  getTodayDateString,
  createDefaultStoreData,
  setStoreForTesting,
  getStore,
  getSettings,
  updateSettings,
  getProgress,
  saveProgress,
  getFavorites,
  toggleFavorite,
  getTasbih,
  saveTasbih,
  getSchedulerState,
  saveSchedulerState,
  exportBackup,
  importBackup,
};
