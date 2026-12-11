import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { getAthkarAPI } from '@/utils/bridge';

const FONT_SCALE_VALUES = {
  1: 0.88,
  2: 1.0,
  3: 1.15,
  4: 1.32,
};

export const useAppStore = defineStore('app', () => {
  const settings = ref({
    theme: 'system',
    fontScale: 2,
    autoLaunch: true,
    startMinimized: false,
    notificationStyle: 'native',
    toastConfig: {
      position: 'bottom-right',
      durationSeconds: 15,
    },
    soundEnabled: true,
    soundTone: 'calm',
    randomReminder: { enabled: true, intervalMinutes: 3 },
    morningEveningReminder: { enabled: true, morningTime: '06:00', eveningTime: '17:00' },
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
    quietHours: { enabled: true, start: '23:00', end: '05:00' },
    globalShortcut: {
      enabled: true,
      accelerator: 'CommandOrControl+Alt+A',
    },
    fullscreenDnd: true,
    pauseUntil: null,
  });

  const appInfo = ref({
    version: '1.0.0',
    isPackaged: false,
    platform: 'win32',
    logPath: '',
  });

  const schedulerStatus = ref({
    paused: false,
    pauseUntil: null,
    nextReminderAt: null,
    inQuietHours: false,
  });

  const stats = ref({
    dailyActivity: {},
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: null,
  });

  const todayOccasions = ref([]);

  const snackbar = ref({
    show: false,
    text: '',
    color: 'primary',
  });

  const systemDark = ref(
    typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  const resolvedThemeName = computed(() => {
    const t = settings.value?.theme || 'system';
    if (t === 'dark') return 'athkarDark';
    if (t === 'light') return 'athkarLight';
    return systemDark.value ? 'athkarDark' : 'athkarLight';
  });

  const isPaused = computed(() =>
    Boolean(settings.value?.pauseUntil && Number(settings.value.pauseUntil) > Date.now())
  );

  function applyFontScale(level) {
    const scale = FONT_SCALE_VALUES[level] || 1.0;
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--athkar-font-scale', String(scale));
    }
  }

  function showToast(text, color = 'primary') {
    snackbar.value = { show: true, text, color };
  }

  async function init() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      systemDark.value = mq.matches;
      mq.addEventListener('change', (e) => {
        systemDark.value = e.matches;
      });
    }

    const api = getAthkarAPI();
    if (api) {
      try {
        const [loadedSettings, info, status, loadedStats, loadedOccasions] = await Promise.all([
          api.getSettings(),
          api.getAppInfo(),
          api.getSchedulerStatus(),
          api.getStats ? api.getStats() : null,
          api.getTodayOccasions ? api.getTodayOccasions() : [],
        ]);
        if (loadedSettings) settings.value = { ...settings.value, ...loadedSettings };
        if (info) appInfo.value = info;
        if (status) schedulerStatus.value = status;
        if (loadedStats) stats.value = loadedStats;
        if (Array.isArray(loadedOccasions)) todayOccasions.value = loadedOccasions;
      } catch {
        // Ignore initialization errors when running outside Electron
      }
    }
    applyFontScale(settings.value.fontScale);
  }

  async function refreshOccasions() {
    const api = getAthkarAPI();
    if (api && api.getTodayOccasions) {
      try {
        const list = await api.getTodayOccasions();
        if (Array.isArray(list)) todayOccasions.value = list;
      } catch {
        // Ignore
      }
    }
  }

  async function updateSettings(partial) {
    const api = getAthkarAPI();
    if (api) {
      const updated = await api.updateSettings(partial);
      settings.value = updated;
    } else {
      const merged = { ...settings.value };
      for (const [k, v] of Object.entries(partial || {})) {
        if (v && typeof v === 'object' && !Array.isArray(v) && merged[k] && typeof merged[k] === 'object') {
          merged[k] = { ...merged[k], ...v };
        } else {
          merged[k] = v;
        }
      }
      settings.value = merged;
    }
    applyFontScale(settings.value.fontScale);
  }

  async function pauseReminders(mode) {
    const api = getAthkarAPI();
    if (api) {
      const updated = await api.pauseReminders(mode);
      settings.value = updated;
      schedulerStatus.value = await api.getSchedulerStatus();
    } else {
      let until = Date.now() + 60 * 60 * 1000;
      if (mode === 'tomorrow') {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(6, 0, 0, 0);
        until = tomorrow.getTime();
      }
      settings.value = { ...settings.value, pauseUntil: until };
      schedulerStatus.value = { ...schedulerStatus.value, paused: true, pauseUntil: until };
    }
    showToast(mode === 'tomorrow' ? 'تم إيقاف التذكير حتى الغد' : 'تم إيقاف التذكير لمدة ساعة');
  }

  async function resumeReminders() {
    const api = getAthkarAPI();
    if (api) {
      const updated = await api.resumeReminders();
      settings.value = updated;
      schedulerStatus.value = await api.getSchedulerStatus();
    } else {
      settings.value = { ...settings.value, pauseUntil: null };
      schedulerStatus.value = { ...schedulerStatus.value, paused: false, pauseUntil: null };
    }
    showToast('تم استئناف التذكير', 'success');
  }

  return {
    settings,
    appInfo,
    schedulerStatus,
    stats,
    todayOccasions,
    snackbar,
    resolvedThemeName,
    isPaused,
    init,
    refreshOccasions,
    updateSettings,
    pauseReminders,
    resumeReminders,
    applyFontScale,
    showToast,
  };
});
