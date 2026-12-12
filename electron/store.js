const Store = require('electron-store');

const DEFAULT_SETTINGS = {
  theme: 'system', // 'light' | 'dark' | 'sepia' | 'oled' | 'system'
  dynamicTheme: true,
  highContrast: false,
  hapticsEnabled: true,
  onboardingCompleted: false,
  fontScale: 2, // 1 (small) | 2 (medium) | 3 (large) | 4 (xlarge)
  numeralStyle: 'latn', // 'latn' | 'arab'
  tasbihMaterial: 'jade', // 'jade' | 'wood' | 'pearl'
  pureReadingMode: false,
  autoLaunch: true,
  startMinimized: false,
  notificationStyle: 'custom', // 'native' | 'custom'
  toastConfig: {
    position: 'bottom-right', // 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
    durationSeconds: 15, // 5..60
  },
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
    prePrayerEnabled: false,
    prePrayerMinutes: 10,
    adhanAlertEnabled: false,
    cityKey: 'makkah',
    cityName: 'مكة المكرمة',
    latitude: 21.4225,
    longitude: 39.8262,
    calculationMethod: 'UmmAlQura',
    madhab: 'Shafi',
  },
  occasionsReminder: {
    enabled: true,
    fridayKahf: true,
    fridaySalawat: true,
    mondayThursdayFasting: false,
    whiteDaysFasting: false,
    reminderTime: '09:00',
  },
  quietHours: {
    enabled: true,
    start: '23:00',
    end: '05:00',
  },
  globalShortcut: {
    enabled: true,
    accelerator: 'CommandOrControl+Alt+A',
  },
  fullscreenDnd: true,
  pauseUntil: null,
};

function getTodayDateString(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDaysToDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return getTodayDateString(dt);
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
    customAthkar: [],
    tasbih: {
      currentCount: 0,
      target: 33,
      phrase: 'سبحان الله',
      cyclesCompleted: 0,
      dailyHistory: {},
      totalAllTime: 0,
    },
    stats: {
      dailyActivity: {},
      currentStreak: 0,
      bestStreak: 0,
      lastActiveDate: null,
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

function computeStreaks(dailyActivity, todayKey) {
  const activeDates = Object.entries(dailyActivity || {})
    .filter(([, entry]) => entry && ((entry.athkarCompleted || 0) > 0 || (entry.tasbihCount || 0) > 0))
    .map(([dateKey]) => dateKey)
    .sort();

  if (activeDates.length === 0) {
    return { currentStreak: 0, bestStreak: 0, lastActiveDate: null };
  }

  let bestStreak = 0;
  let running = 0;
  let prev = null;
  for (const dk of activeDates) {
    if (prev && addDaysToDateKey(prev, 1) === dk) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prev = dk;
  }

  const lastActiveDate = activeDates[activeDates.length - 1];
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  let currentStreak = 0;
  if (lastActiveDate === todayKey || lastActiveDate === yesterdayKey) {
    let cursor = lastActiveDate;
    const activeSet = new Set(activeDates);
    while (activeSet.has(cursor)) {
      currentStreak += 1;
      cursor = addDaysToDateKey(cursor, -1);
    }
  }

  return { currentStreak, bestStreak, lastActiveDate };
}

function getStats(now = new Date()) {
  const store = getStore();
  const saved = store.get('stats') || {};
  const dailyActivity =
    saved.dailyActivity && typeof saved.dailyActivity === 'object' ? { ...saved.dailyActivity } : {};
  const todayKey = getTodayDateString(now);
  const computed = computeStreaks(dailyActivity, todayKey);
  return {
    dailyActivity,
    currentStreak: computed.currentStreak,
    bestStreak: Math.max(computed.bestStreak, Number(saved.bestStreak) || 0),
    lastActiveDate: computed.lastActiveDate,
  };
}

function recordDailyActivity({ athkarCompleted, tasbihCount } = {}, now = new Date()) {
  const store = getStore();
  const todayKey = getTodayDateString(now);
  const current = getStats(now);
  const existing = current.dailyActivity[todayKey] || { athkarCompleted: 0, tasbihCount: 0 };

  const nextEntry = {
    athkarCompleted:
      typeof athkarCompleted === 'number'
        ? Math.max(0, athkarCompleted)
        : existing.athkarCompleted || 0,
    tasbihCount:
      typeof tasbihCount === 'number' ? Math.max(0, tasbihCount) : existing.tasbihCount || 0,
  };

  const dailyActivity = {
    ...current.dailyActivity,
    [todayKey]: nextEntry,
  };

  // Prune entries older than 90 days to keep store compact
  const cutoffKey = addDaysToDateKey(todayKey, -90);
  for (const key of Object.keys(dailyActivity)) {
    if (key < cutoffKey) delete dailyActivity[key];
  }

  const streaks = computeStreaks(dailyActivity, todayKey);
  const nextStats = {
    dailyActivity,
    currentStreak: streaks.currentStreak,
    bestStreak: Math.max(streaks.bestStreak, current.bestStreak || 0),
    lastActiveDate: streaks.lastActiveDate,
  };
  store.set('stats', nextStats);
  return nextStats;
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

function saveProgress(nextProgress, now = new Date()) {
  const store = getStore();
  const today = getTodayDateString(now);
  const normalized = {
    date: today,
    completedIds: Array.isArray(nextProgress?.completedIds) ? nextProgress.completedIds : [],
    counts: nextProgress?.counts && typeof nextProgress.counts === 'object' ? nextProgress.counts : {},
  };
  store.set('progress', normalized);
  recordDailyActivity({ athkarCompleted: normalized.completedIds.length }, now);
  return normalized;
}

function markThikrCompleted(thikrId, now = new Date(), category = null) {
  if (!thikrId || typeof thikrId !== 'string') return getProgress(now);
  const current = getProgress(now);
  const completedSet = new Set(current.completedIds);
  const key =
    category && category !== 'all' && category !== 'favorites' && !thikrId.includes('::')
      ? `${category}::${thikrId}`
      : thikrId;
  completedSet.add(key);
  const nextCounts = { ...current.counts, [key]: 0 };
  return saveProgress(
    {
      date: current.date,
      completedIds: Array.from(completedSet),
      counts: nextCounts,
    },
    now
  );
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

function normalizeCustomThikr(input, existingId = null) {
  const text = typeof input?.text === 'string' ? input.text.trim() : '';
  if (!text) {
    throw new Error('نص الذكر مطلوب');
  }
  const repeatRaw = Number(input?.repeat);
  const repeat = Number.isFinite(repeatRaw) && repeatRaw >= 1 ? Math.min(1000, Math.floor(repeatRaw)) : 1;
  const virtue = typeof input?.virtue === 'string' ? input.virtue.trim() : '';
  const source = typeof input?.source === 'string' && input.source.trim() ? input.source.trim() : 'ذكر مخصّص';
  const includeInReminders = input?.includeInReminders !== false;
  const id = existingId || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    category: 'custom',
    text,
    repeat,
    virtue,
    source,
    tags: ['أدعيتي'],
    isCustom: true,
    includeInReminders,
    createdAt: input?.createdAt || new Date().toISOString(),
  };
}

function getCustomAthkar() {
  const store = getStore();
  const list = store.get('customAthkar');
  return Array.isArray(list) ? list : [];
}

function addCustomThikr(input) {
  const store = getStore();
  const list = getCustomAthkar();
  const item = normalizeCustomThikr(input);
  const next = [item, ...list];
  store.set('customAthkar', next);
  return item;
}

function updateCustomThikr(id, patch) {
  const store = getStore();
  const list = getCustomAthkar();
  const idx = list.findIndex((it) => it && it.id === id);
  if (idx === -1) {
    throw new Error('الذكر المخصّص غير موجود');
  }
  const merged = normalizeCustomThikr({ ...list[idx], ...patch }, id);
  const next = [...list];
  next[idx] = merged;
  store.set('customAthkar', next);
  return merged;
}

function deleteCustomThikr(id) {
  const store = getStore();
  const list = getCustomAthkar();
  const next = list.filter((it) => it && it.id !== id);
  store.set('customAthkar', next);
  return next;
}

function getTasbih() {
  const store = getStore();
  const saved = store.get('tasbih') || {};
  return {
    currentCount: Number.isFinite(saved.currentCount) ? saved.currentCount : 0,
    target: Number.isFinite(saved.target) && saved.target > 0 ? saved.target : 33,
    phrase: typeof saved.phrase === 'string' && saved.phrase.trim() ? saved.phrase : 'سبحان الله',
    cyclesCompleted: Number.isFinite(saved.cyclesCompleted) ? saved.cyclesCompleted : 0,
    dailyHistory: saved.dailyHistory && typeof saved.dailyHistory === 'object' ? saved.dailyHistory : {},
    totalAllTime: Number.isFinite(saved.totalAllTime) ? saved.totalAllTime : 0,
  };
}

function saveTasbih(nextTasbih, now = new Date()) {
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
  const todayKey = getTodayDateString(now);
  const todayTasbih = Number(merged.dailyHistory?.[todayKey]) || 0;
  recordDailyActivity({ tasbihCount: todayTasbih }, now);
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
    version: 2,
    exportedAt: new Date().toISOString(),
    settings: getSettings(),
    favorites: getFavorites(),
    customAthkar: getCustomAthkar(),
    tasbih: getTasbih(),
    stats: getStats(),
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
  if (Array.isArray(data.customAthkar)) {
    const sanitized = [];
    for (const raw of data.customAthkar) {
      if (raw && typeof raw.text === 'string' && raw.text.trim()) {
        sanitized.push(normalizeCustomThikr(raw, typeof raw.id === 'string' ? raw.id : null));
      }
    }
    store.set('customAthkar', sanitized);
  }
  if (data.tasbih && typeof data.tasbih === 'object') {
    saveTasbih(data.tasbih);
  }
  if (data.stats && typeof data.stats === 'object' && data.stats.dailyActivity) {
    store.set('stats', {
      dailyActivity: data.stats.dailyActivity,
      currentStreak: Number(data.stats.currentStreak) || 0,
      bestStreak: Number(data.stats.bestStreak) || 0,
      lastActiveDate: data.stats.lastActiveDate || null,
    });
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
  getStats,
  recordDailyActivity,
  getProgress,
  saveProgress,
  markThikrCompleted,
  getFavorites,
  toggleFavorite,
  getCustomAthkar,
  addCustomThikr,
  updateCustomThikr,
  deleteCustomThikr,
  getTasbih,
  saveTasbih,
  getSchedulerState,
  saveSchedulerState,
  exportBackup,
  importBackup,
};
