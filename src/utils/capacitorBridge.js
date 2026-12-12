import * as adhan from 'adhan';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import builtInAthkar from '../../data/athkar.json';

const STORAGE_PREFIX = 'athkar_cap_v1_';
const CHANNEL_ATHKAR = 'athkar_reminders';
const CHANNEL_PRAYER = 'prayer_alerts';
const CHANNEL_OCCASIONS = 'islamic_occasions';

const CITIES = [
  { key: 'makkah', name: 'مكة المكرمة', country: 'السعودية', latitude: 21.4225, longitude: 39.8262, method: 'UmmAlQura', timeZone: 'Asia/Riyadh' },
  { key: 'madinah', name: 'المدينة المنورة', country: 'السعودية', latitude: 24.4672, longitude: 39.6111, method: 'UmmAlQura', timeZone: 'Asia/Riyadh' },
  { key: 'riyadh', name: 'الرياض', country: 'السعودية', latitude: 24.7136, longitude: 46.6753, method: 'UmmAlQura', timeZone: 'Asia/Riyadh' },
  { key: 'jeddah', name: 'جدة', country: 'السعودية', latitude: 21.5433, longitude: 39.1728, method: 'UmmAlQura', timeZone: 'Asia/Riyadh' },
  { key: 'dammam', name: 'الدمام', country: 'السعودية', latitude: 26.4207, longitude: 50.0888, method: 'UmmAlQura', timeZone: 'Asia/Riyadh' },
  { key: 'cairo', name: 'القاهرة', country: 'مصر', latitude: 30.0444, longitude: 31.2357, method: 'Egyptian', timeZone: 'Africa/Cairo' },
  { key: 'alexandria', name: 'الإسكندرية', country: 'مصر', latitude: 31.2001, longitude: 29.9187, method: 'Egyptian', timeZone: 'Africa/Cairo' },
  { key: 'jerusalem', name: 'القدس', country: 'فلسطين', latitude: 31.7683, longitude: 35.2137, method: 'MuslimWorldLeague', timeZone: 'Asia/Jerusalem' },
  { key: 'amman', name: 'عمّان', country: 'الأردن', latitude: 31.9454, longitude: 35.9284, method: 'MuslimWorldLeague', timeZone: 'Asia/Amman' },
  { key: 'dubai', name: 'دبي', country: 'الإمارات', latitude: 25.2048, longitude: 55.2708, method: 'Dubai', timeZone: 'Asia/Dubai' },
  { key: 'abudhabi', name: 'أبوظبي', country: 'الإمارات', latitude: 24.4539, longitude: 54.3773, method: 'Dubai', timeZone: 'Asia/Dubai' },
  { key: 'doha', name: 'الدوحة', country: 'قطر', latitude: 25.2854, longitude: 51.5310, method: 'Qatar', timeZone: 'Asia/Qatar' },
  { key: 'kuwait', name: 'الكويت', country: 'الكويت', latitude: 29.3759, longitude: 47.9774, method: 'Kuwait', timeZone: 'Asia/Kuwait' },
  { key: 'manama', name: 'المنامة', country: 'البحرين', latitude: 26.2285, longitude: 50.5860, method: 'UmmAlQura', timeZone: 'Asia/Bahrain' },
  { key: 'muscat', name: 'مسقط', country: 'عُمان', latitude: 23.5880, longitude: 58.3829, method: 'UmmAlQura', timeZone: 'Asia/Muscat' },
  { key: 'baghdad', name: 'بغداد', country: 'العراق', latitude: 33.3152, longitude: 44.3661, method: 'MuslimWorldLeague', timeZone: 'Asia/Baghdad' },
  { key: 'damascus', name: 'دمشق', country: 'سوريا', latitude: 33.5138, longitude: 36.2765, method: 'MuslimWorldLeague', timeZone: 'Asia/Damascus' },
  { key: 'beirut', name: 'بيروت', country: 'لبنان', latitude: 33.8938, longitude: 35.5018, method: 'MuslimWorldLeague', timeZone: 'Asia/Beirut' },
  { key: 'rabat', name: 'الرباط', country: 'المغرب', latitude: 34.0209, longitude: -6.8416, method: 'MuslimWorldLeague', timeZone: 'Africa/Casablanca' },
  { key: 'casablanca', name: 'الدار البيضاء', country: 'المغرب', latitude: 33.5731, longitude: -7.5898, method: 'MuslimWorldLeague', timeZone: 'Africa/Casablanca' },
  { key: 'tunis', name: 'تونس', country: 'تونس', latitude: 36.8065, longitude: 10.1815, method: 'MuslimWorldLeague', timeZone: 'Africa/Tunis' },
  { key: 'algiers', name: 'الجزائر', country: 'الجزائر', latitude: 36.7538, longitude: 3.0588, method: 'MuslimWorldLeague', timeZone: 'Africa/Algiers' },
  { key: 'khartoum', name: 'الخرطوم', country: 'السودان', latitude: 15.5007, longitude: 32.5599, method: 'Egyptian', timeZone: 'Africa/Khartoum' },
  { key: 'sanaa', name: 'صنعاء', country: 'اليمن', latitude: 15.3694, longitude: 44.1910, method: 'UmmAlQura', timeZone: 'Asia/Aden' },
  { key: 'istanbul', name: 'إسطنبول', country: 'تركيا', latitude: 41.0082, longitude: 28.9784, method: 'Turkey', timeZone: 'Europe/Istanbul' },
  { key: 'kualalumpur', name: 'كوالالمبور', country: 'ماليزيا', latitude: 3.1390, longitude: 101.6869, method: 'Singapore', timeZone: 'Asia/Kuala_Lumpur' },
  { key: 'jakarta', name: 'جاكرتا', country: 'إندونيسيا', latitude: -6.2088, longitude: 106.8456, method: 'Singapore', timeZone: 'Asia/Jakarta' },
  { key: 'london', name: 'لندن', country: 'المملكة المتحدة', latitude: 51.5072, longitude: -0.1276, method: 'MoonsightingCommittee', timeZone: 'Europe/London' },
  { key: 'paris', name: 'باريس', country: 'فرنسا', latitude: 48.8566, longitude: 2.3522, method: 'MuslimWorldLeague', timeZone: 'Europe/Paris' },
  { key: 'newyork', name: 'نيويورك', country: 'الولايات المتحدة', latitude: 40.7128, longitude: -74.0060, method: 'NorthAmerica', timeZone: 'America/New_York' },
  { key: 'toronto', name: 'تورنتو', country: 'كندا', latitude: 43.6532, longitude: -79.3832, method: 'NorthAmerica', timeZone: 'America/Toronto' },
];

const CALCULATION_METHODS = [
  { key: 'UmmAlQura', label: 'أم القرى (مكة المكرمة)' },
  { key: 'Egyptian', label: 'الهيئة المصرية العامة للمساحة' },
  { key: 'MuslimWorldLeague', label: 'رابطة العالم الإسلامي' },
  { key: 'Kuwait', label: 'وزارة الأوقاف الكويتية' },
  { key: 'Qatar', label: 'تقويم قطر' },
  { key: 'Dubai', label: 'دبي' },
  { key: 'Turkey', label: 'رئاسة الشؤون الدينية التركية' },
  { key: 'Karachi', label: 'جامعة العلوم الإسلامية بكراتشي' },
  { key: 'NorthAmerica', label: 'الجمعية الإسلامية بأمريكا الشمالية (ISNA)' },
  { key: 'MoonsightingCommittee', label: 'لجنة تحري الهلال' },
  { key: 'Singapore', label: 'سنغافورة وماليزيا' },
];

const DEFAULT_SETTINGS = {
  theme: 'system',
  dynamicTheme: true,
  highContrast: false,
  hapticsEnabled: true,
  onboardingCompleted: false,
  fontScale: 2,
  numeralStyle: 'latn',
  tasbihMaterial: 'jade',
  pureReadingMode: false,
  autoLaunch: false,
  startMinimized: false,
  notificationStyle: 'custom',
  toastConfig: { position: 'bottom-right', durationSeconds: 15 },
  soundEnabled: true,
  soundTone: 'calm',
  randomReminder: { enabled: true, intervalMinutes: 15 },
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
  globalShortcut: { enabled: false, accelerator: 'CommandOrControl+Alt+A' },
  fullscreenDnd: false,
  pauseUntil: null,
};

function todayKey(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(dateKey, delta) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + delta));
}

function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function deepMerge(target, source) {
  const out = { ...target };
  for (const [k, v] of Object.entries(source || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
      out[k] = deepMerge(out[k], v);
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function computeStreaks(dailyActivity, curKey) {
  const activeDates = Object.entries(dailyActivity || {})
    .filter(([, e]) => e && ((e.athkarCompleted || 0) > 0 || (e.tasbihCount || 0) > 0))
    .map(([dk]) => dk)
    .sort();
  if (activeDates.length === 0) return { currentStreak: 0, bestStreak: 0, lastActiveDate: null };

  let best = 0;
  let run = 0;
  let prev = null;
  for (const dk of activeDates) {
    run = prev && addDays(prev, 1) === dk ? run + 1 : 1;
    if (run > best) best = run;
    prev = dk;
  }
  const lastActiveDate = activeDates[activeDates.length - 1];
  const yesterday = addDays(curKey, -1);
  let current = 0;
  if (lastActiveDate === curKey || lastActiveDate === yesterday) {
    const set = new Set(activeDates);
    let cursor = lastActiveDate;
    while (set.has(cursor)) {
      current += 1;
      cursor = addDays(cursor, -1);
    }
  }
  return { currentStreak: current, bestStreak: best, lastActiveDate };
}

function getHijriDay(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric' }).formatToParts(date);
    const val = parts.find((p) => p.type === 'day')?.value || '';
    const num = parseInt(val.replace(/[^\d]/g, ''), 10);
    return Number.isFinite(num) ? num : null;
  } catch {
    return null;
  }
}

function computeTodayOccasions(date, cfg) {
  if (!cfg?.enabled) return [];
  const list = [];
  const wd = date.getDay();
  const hDay = getHijriDay(date);

  if (wd === 5) {
    if (cfg.fridayKahf) {
      list.push({
        key: 'friday-kahf',
        title: 'نور ما بين الجمعتين • سورة الكهف',
        body: 'لا تنسَ قراءة سورة الكهف اليوم؛ مَن قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين.',
        badge: 'يوم الجمعة',
      });
    }
    if (cfg.fridaySalawat) {
      list.push({
        key: 'friday-salawat',
        title: 'أكثروا من الصلاة على النبي ﷺ',
        body: 'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ.',
        badge: 'الجمعة',
      });
    }
  }
  if (cfg.mondayThursdayFasting) {
    if (wd === 0) {
      list.push({
        key: 'fasting-monday-eve',
        title: 'تذكير بصيام يوم الإثنين غداً',
        body: 'تُعرض الأعمال يوم الإثنين والخميس؛ نوّي صيام غدٍ الإثنين احتساباً للأجر.',
        badge: 'سنة الصيام',
      });
    } else if (wd === 3) {
      list.push({
        key: 'fasting-thursday-eve',
        title: 'تذكير بصيام يوم الخميس غداً',
        body: 'تُعرض الأعمال يوم الإثنين والخميس؛ نوّي صيام غدٍ الخميس احتساباً للأجر.',
        badge: 'سنة الصيام',
      });
    }
  }
  if (cfg.whiteDaysFasting && hDay) {
    if (hDay === 12) {
      list.push({
        key: 'white-days-eve',
        title: 'غداً تبدأ الأيام البيض (13–15 هجري)',
        body: 'صيام ثلاثة أيام من كل شهر صيام الدهر كله.',
        badge: 'الأيام البيض',
      });
    } else if (hDay >= 13 && hDay <= 15) {
      list.push({
        key: `white-day-${hDay}`,
        title: `اليوم ${hDay} هجري • من الأيام البيض`,
        body: 'اليوم من الأيام البيض؛ تقبّل الله صيامك وطاعتك.',
        badge: 'الأيام البيض',
      });
    }
  }
  return list;
}

function isCapacitorNative() {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

let channelReady = false;

async function ensureAndroidChannel() {
  if (!isCapacitorNative() || channelReady) return;
  try {
    await Promise.all([
      LocalNotifications.createChannel({
        id: CHANNEL_ATHKAR,
        name: 'تذكير الأذكار الدورية',
        description: 'إشعارات الأذكار العشوائية وأذكار الصباح والمساء',
        importance: 4,
        visibility: 1,
        vibration: true,
      }),
      LocalNotifications.createChannel({
        id: CHANNEL_PRAYER,
        name: 'تنبيهات مواقيت الصلاة',
        description: 'تذكير قبل الأذان، الأذان، وأذكار ما بعد الصلاة',
        importance: 4,
        visibility: 1,
        vibration: true,
      }),
      LocalNotifications.createChannel({
        id: CHANNEL_OCCASIONS,
        name: 'المناسبات الإسلامية',
        description: 'تذكير سورة الكهف، الصيام، والأيام البيض',
        importance: 3,
        visibility: 1,
        vibration: true,
      }),
    ]);
    channelReady = true;
  } catch {
    // Ignore on non-Android or older API
  }
}

async function ensureNotificationPermission() {
  if (!isCapacitorNative()) return false;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  } catch {
    return false;
  }
}

async function canUseExactAlarms() {
  if (!isCapacitorNative()) return false;
  try {
    const res = await LocalNotifications.checkExactNotificationSetting();
    return res?.exact_alarm === 'granted';
  } catch {
    return false;
  }
}

export function createCapacitorBridge() {
  const listeners = new Map();

  function emit(channel, payload) {
    const set = listeners.get(channel);
    if (!set) return;
    for (const cb of set) {
      try {
        cb(payload);
      } catch {
        // Ignore subscriber error
      }
    }
  }

  function subscribe(channel, cb) {
    if (typeof cb !== 'function') return () => {};
    if (!listeners.has(channel)) listeners.set(channel, new Set());
    listeners.get(channel).add(cb);
    return () => listeners.get(channel)?.delete(cb);
  }

  function loadSettings() {
    return deepMerge(DEFAULT_SETTINGS, readJSON('settings', {}));
  }

  function loadStats() {
    const saved = readJSON('stats', { dailyActivity: {}, bestStreak: 0 });
    const dailyActivity = saved.dailyActivity && typeof saved.dailyActivity === 'object' ? saved.dailyActivity : {};
    const streaks = computeStreaks(dailyActivity, todayKey());
    return {
      dailyActivity,
      currentStreak: streaks.currentStreak,
      bestStreak: Math.max(streaks.bestStreak, Number(saved.bestStreak) || 0),
      lastActiveDate: streaks.lastActiveDate,
    };
  }

  function recordActivity({ athkarCompleted, tasbihCount }) {
    const cur = loadStats();
    const tk = todayKey();
    const prev = cur.dailyActivity[tk] || { athkarCompleted: 0, tasbihCount: 0 };
    const dailyActivity = {
      ...cur.dailyActivity,
      [tk]: {
        athkarCompleted: typeof athkarCompleted === 'number' ? athkarCompleted : prev.athkarCompleted || 0,
        tasbihCount: typeof tasbihCount === 'number' ? tasbihCount : prev.tasbihCount || 0,
      },
    };
    const streaks = computeStreaks(dailyActivity, tk);
    const next = {
      dailyActivity,
      currentStreak: streaks.currentStreak,
      bestStreak: Math.max(streaks.bestStreak, cur.bestStreak || 0),
      lastActiveDate: streaks.lastActiveDate,
    };
    writeJSON('stats', next);
    emit('stats:updated', next);
    return next;
  }

  function calcPrayerTimes(params) {
    const settings = loadSettings();
    const cfg = params ? { ...settings.postPrayerReminder, ...params } : settings.postPrayerReminder;
    const now = new Date();
    const coords = new adhan.Coordinates(Number(cfg.latitude) || 21.4225, Number(cfg.longitude) || 39.8262);
    const factory = adhan.CalculationMethod[cfg.calculationMethod] || adhan.CalculationMethod.UmmAlQura;
    const calcParams = factory();
    calcParams.madhab = cfg.madhab === 'Hanafi' ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;

    const pt = new adhan.PrayerTimes(coords, now, calcParams);
    const current = pt.currentPrayer(now);
    let next = pt.nextPrayer(now);
    let nextTime = next !== adhan.Prayer.None ? pt.timeForPrayer(next) : null;
    if (!nextTime) {
      const tomorrow = new Date(now);
      tomorrow.setDate(now.getDate() + 1);
      const tPt = new adhan.PrayerTimes(coords, tomorrow, calcParams);
      next = adhan.Prayer.Fajr;
      nextTime = tPt.fajr;
    }

    const matchedCity = CITIES.find((c) => c.key === cfg.cityKey);
    return {
      dateISO: now.toISOString(),
      cityName: cfg.cityName || 'مكة المكرمة',
      timeZone: cfg.timeZone || matchedCity?.timeZone || null,
      calculationMethod: cfg.calculationMethod || 'UmmAlQura',
      madhab: cfg.madhab || 'Shafi',
      times: {
        fajr: pt.fajr.toISOString(),
        sunrise: pt.sunrise.toISOString(),
        dhuhr: pt.dhuhr.toISOString(),
        asr: pt.asr.toISOString(),
        maghrib: pt.maghrib.toISOString(),
        isha: pt.isha.toISOString(),
      },
      currentPrayer: current,
      nextPrayer: next,
      nextPrayerTime: nextTime.toISOString(),
    };
  }

  async function syncAndroidNotifications(settings = loadSettings()) {
    if (!isCapacitorNative()) return;
    try {
      await ensureAndroidChannel();
      const granted = await ensureNotificationPermission();
      if (!granted) return;

      const exactAllowed = await canUseExactAlarms();

      const pending = await LocalNotifications.getPending();
      if (pending?.notifications?.length) {
        await LocalNotifications.cancel({
          notifications: pending.notifications.map((n) => ({ id: n.id })),
        });
      }

      if (settings.pauseUntil && Number(settings.pauseUntil) > Date.now()) return;

      const toSchedule = [];
      const custom = readJSON('customAthkar', []).filter((x) => x && x.includeInReminders !== false);
      const pool = [...custom, ...(Array.isArray(builtInAthkar) ? builtInAthkar : [])];
      const pickRandom = () => pool[Math.floor(Math.random() * pool.length)] || { text: 'سبحان الله وبحمده' };

      const makeScheduleAt = (dateObj) =>
        exactAllowed ? { at: dateObj, allowWhileIdle: true } : { at: dateObj };

      const makeScheduleOn = (hour, minute) =>
        exactAllowed
          ? { on: { hour, minute }, repeats: true, allowWhileIdle: true }
          : { on: { hour, minute }, repeats: true };

      // 1) Periodic random reminders (schedule next 24 upcoming alerts)
      if (settings.randomReminder?.enabled) {
        const mins = Math.max(0.5, Number(settings.randomReminder.intervalMinutes) || 15);
        for (let i = 1; i <= 24; i += 1) {
          const item = pickRandom();
          toSchedule.push({
            id: 100 + i,
            channelId: CHANNEL_ATHKAR,
            title: 'أذكار المسلم',
            body: item.text.slice(0, 140),
            schedule: makeScheduleAt(new Date(Date.now() + Math.round(i * mins * 60 * 1000))),
          });
        }
      }

      // 2) Morning & Evening daily schedules
      if (settings.morningEveningReminder?.enabled) {
        const [mh, mm] = String(settings.morningEveningReminder.morningTime || '06:00').split(':').map(Number);
        const [eh, em] = String(settings.morningEveningReminder.eveningTime || '17:00').split(':').map(Number);
        if (Number.isFinite(mh) && Number.isFinite(mm)) {
          toSchedule.push({
            id: 201,
            channelId: CHANNEL_ATHKAR,
            title: 'أذكار الصباح',
            body: 'حان وقت قراءة أذكار الصباح — ألا بذكر الله تطمئن القلوب.',
            schedule: makeScheduleOn(mh, mm),
          });
        }
        if (Number.isFinite(eh) && Number.isFinite(em)) {
          toSchedule.push({
            id: 202,
            channelId: CHANNEL_ATHKAR,
            title: 'أذكار المساء',
            body: 'حان وقت قراءة أذكار المساء — أمسينا وأمسى الملك لله.',
            schedule: makeScheduleOn(eh, em),
          });
        }
      }

      // 3) Prayer alerts for today's remaining prayers
      const pCfg = settings.postPrayerReminder || {};
      if (pCfg.enabled || pCfg.prePrayerEnabled || pCfg.adhanAlertEnabled) {
        const pt = calcPrayerTimes();
        const labels = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
        let nid = 300;
        for (const [key, label] of Object.entries(labels)) {
          const ms = new Date(pt.times[key]).getTime();
          if (pCfg.prePrayerEnabled) {
            const at = ms - (Number(pCfg.prePrayerMinutes) || 10) * 60000;
            if (at > Date.now()) {
              toSchedule.push({
                id: nid++,
                channelId: CHANNEL_PRAYER,
                title: `اقترب موعد صلاة ${label}`,
                body: `بقي ${pCfg.prePrayerMinutes || 10} دقائق على أذان ${label}.`,
                schedule: makeScheduleAt(new Date(at)),
              });
            }
          }
          if (pCfg.adhanAlertEnabled && ms > Date.now()) {
            toSchedule.push({
              id: nid++,
              channelId: CHANNEL_PRAYER,
              title: `حان الآن موعد أذان ${label}`,
              body: `حيَّ على الصلاة، حيَّ على الفلاح — ${pCfg.cityName || 'مكة المكرمة'}.`,
              schedule: makeScheduleAt(new Date(ms)),
            });
          }
          if (pCfg.enabled) {
            const at = ms + (Number(pCfg.delayMinutes) || 10) * 60000;
            if (at > Date.now()) {
              toSchedule.push({
                id: nid++,
                channelId: CHANNEL_PRAYER,
                title: `أذكار بعد صلاة ${label}`,
                body: 'أستغفر الله (ثلاثاً)، اللهم أنت السلام ومنك السلام.',
                schedule: makeScheduleAt(new Date(at)),
              });
            }
          }
        }
      }

      if (toSchedule.length > 0) {
        await LocalNotifications.schedule({ notifications: toSchedule });
      }
    } catch {
      // Ignore notification scheduling errors
    }
  }

  // Automatically initialize & schedule notifications on Android OR start web periodic timer on PC browser
  let webTimerId = null;
  let lastWebThikrId = null;

  function isWebInQuietHours(now, quietHours) {
    if (!quietHours?.enabled) return false;
    const parse = (s) => {
      const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim());
      return m ? Number(m[1]) * 60 + Number(m[2]) : null;
    };
    const start = parse(quietHours.start);
    const end = parse(quietHours.end);
    if (start === null || end === null || start === end) return false;
    const cur = now.getHours() * 60 + now.getMinutes();
    return start < end ? cur >= start && cur < end : cur >= start || cur < end;
  }

  function pickWebRandomThikr() {
    const custom = readJSON('customAthkar', []).filter((x) => x && x.includeInReminders !== false);
    const pool = [...custom, ...(Array.isArray(builtInAthkar) ? builtInAthkar : [])];
    if (pool.length === 0) return { id: 'fallback', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', repeat: 1, category: 'all' };
    const candidates = pool.length > 1 ? pool.filter((x) => x.id !== lastWebThikrId) : pool;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
    lastWebThikrId = chosen.id;
    return chosen;
  }

  function dispatchWebNotification(thikr, title = 'أذكار المسلم') {
    const s = loadSettings();
    const payload = {
      type: 'random',
      title,
      body: thikr.text.slice(0, 140),
      thikr,
      category: thikr.category || 'all',
      toastConfig: s.toastConfig || { position: 'bottom-right', durationSeconds: 15 },
    };
    if (s.soundEnabled) {
      emit('sound:play', s.soundTone || 'calm');
    }
    emit('toast:payload', payload);
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(title, { body: payload.body });
      } catch {
        // Ignore browser notification error; in-page toast is already shown
      }
    }
    return payload;
  }

  function restartWebScheduler(settings = loadSettings()) {
    if (isCapacitorNative()) return;
    if (webTimerId) {
      clearInterval(webTimerId);
      webTimerId = null;
    }
    if (!settings.randomReminder?.enabled) return;
    const mins = Math.max(0.5, Number(settings.randomReminder.intervalMinutes) || 3);
    const ms = Math.round(mins * 60 * 1000);
    webTimerId = setInterval(() => {
      const curSettings = loadSettings();
      if (!curSettings.randomReminder?.enabled) return;
      if (curSettings.pauseUntil && Number(curSettings.pauseUntil) > Date.now()) return;
      if (isWebInQuietHours(new Date(), curSettings.quietHours)) return;
      dispatchWebNotification(pickWebRandomThikr());
    }, ms);
  }

  if (isCapacitorNative()) {
    setTimeout(() => {
      syncAndroidNotifications(loadSettings());
    }, 800);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          syncAndroidNotifications(loadSettings());
        }
      });
    }
  } else {
    restartWebScheduler(loadSettings());
  }

  return {
    getAppInfo: async () => ({
      version: '1.0.0',
      isPackaged: isCapacitorNative(),
      platform: isCapacitorNative() ? 'android' : 'web',
      logPath: '',
    }),
    hideWindow: async () => true,
    showWindow: async () => true,
    minimizeWindow: async () => true,

    getAthkar: async () => {
      const custom = readJSON('customAthkar', []);
      return [...custom, ...(Array.isArray(builtInAthkar) ? builtInAthkar : [])];
    },
    getCustomAthkar: async () => readJSON('customAthkar', []),
    addCustomThikr: async (input) => {
      const list = readJSON('customAthkar', []);
      const item = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category: 'custom',
        text: String(input?.text || '').trim(),
        repeat: Math.max(1, Math.min(1000, Math.floor(Number(input?.repeat) || 1))),
        virtue: String(input?.virtue || '').trim(),
        source: String(input?.source || '').trim() || 'ذكر مخصّص',
        tags: ['أدعيتي'],
        isCustom: true,
        includeInReminders: input?.includeInReminders !== false,
        createdAt: new Date().toISOString(),
      };
      writeJSON('customAthkar', [item, ...list]);
      syncAndroidNotifications();
      return item;
    },
    updateCustomThikr: async (id, patch) => {
      const list = readJSON('customAthkar', []);
      let updated = null;
      const next = list.map((it) => {
        if (it.id !== id) return it;
        updated = {
          ...it,
          ...patch,
          repeat: Math.max(1, Math.min(1000, Math.floor(Number(patch?.repeat ?? it.repeat) || 1))),
        };
        return updated;
      });
      writeJSON('customAthkar', next);
      syncAndroidNotifications();
      return updated;
    },
    deleteCustomThikr: async (id) => {
      const list = readJSON('customAthkar', []).filter((it) => it.id !== id);
      writeJSON('customAthkar', list);
      syncAndroidNotifications();
      return list;
    },

    getSettings: async () => loadSettings(),
    updateSettings: async (partial) => {
      const merged = deepMerge(loadSettings(), partial || {});
      writeJSON('settings', merged);
      emit('settings:updated', merged);
      syncAndroidNotifications(merged);
      restartWebScheduler(merged);
      return merged;
    },
    exportSettingsBackup: async () => {
      const backup = {
        app: 'athkar-app',
        version: 2,
        exportedAt: new Date().toISOString(),
        settings: loadSettings(),
        favorites: readJSON('favorites', []),
        customAthkar: readJSON('customAthkar', []),
        tasbih: readJSON('tasbih', {}),
        stats: loadStats(),
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `athkar-backup-${todayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      return { canceled: false };
    },
    importSettingsBackup: async () =>
      new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = async () => {
          const file = input.files?.[0];
          if (!file) return resolve({ canceled: true });
          try {
            const parsed = JSON.parse(await file.text());
            if (!parsed || parsed.app !== 'athkar-app') {
              throw new Error('ملف النسخة الاحتياطية غير صالح');
            }
            const merged = deepMerge(DEFAULT_SETTINGS, parsed.settings || {});
            writeJSON('settings', merged);
            let restoredFavs = readJSON('favorites', []);
            if (Array.isArray(parsed.favorites)) {
              restoredFavs = Array.from(new Set(parsed.favorites.filter((id) => typeof id === 'string')));
              writeJSON('favorites', restoredFavs);
            }
            let restoredCustom = readJSON('customAthkar', []);
            if (Array.isArray(parsed.customAthkar)) {
              restoredCustom = parsed.customAthkar.filter((it) => it && typeof it.text === 'string' && it.text.trim());
              writeJSON('customAthkar', restoredCustom);
            }
            if (parsed.tasbih && typeof parsed.tasbih === 'object') writeJSON('tasbih', parsed.tasbih);
            if (parsed.stats && typeof parsed.stats === 'object') writeJSON('stats', parsed.stats);
            emit('settings:updated', merged);
            emit('stats:updated', loadStats());
            syncAndroidNotifications(merged);
            restartWebScheduler(merged);
            resolve({
              canceled: false,
              settings: merged,
              summary: {
                customAthkar: restoredCustom.length,
                favorites: restoredFavs.length,
              },
            });
          } catch (err) {
            reject(err);
          }
        };
        input.click();
      }),

    getProgress: async () => {
      const tk = todayKey();
      const saved = readJSON('progress', { date: tk, completedIds: [], counts: {} });
      if (saved.date !== tk) {
        const reset = { date: tk, completedIds: [], counts: {} };
        writeJSON('progress', reset);
        return reset;
      }
      return saved;
    },
    saveProgress: async (nextProgress) => {
      const normalized = {
        date: todayKey(),
        completedIds: Array.isArray(nextProgress?.completedIds) ? nextProgress.completedIds : [],
        counts: nextProgress?.counts && typeof nextProgress.counts === 'object' ? nextProgress.counts : {},
      };
      writeJSON('progress', normalized);
      recordActivity({ athkarCompleted: normalized.completedIds.length });
      return normalized;
    },
    getStats: async () => loadStats(),
    getFavorites: async () => readJSON('favorites', []),
    toggleFavorite: async (thikrId) => {
      const set = new Set(readJSON('favorites', []));
      if (set.has(thikrId)) set.delete(thikrId);
      else set.add(thikrId);
      const arr = Array.from(set);
      writeJSON('favorites', arr);
      return arr;
    },

    getTasbih: async () => ({
      currentCount: 0,
      target: 33,
      phrase: 'سبحان الله',
      cyclesCompleted: 0,
      dailyHistory: {},
      totalAllTime: 0,
      ...readJSON('tasbih', {}),
    }),
    saveTasbih: async (nextTasbih) => {
      writeJSON('tasbih', nextTasbih);
      const todayTasbih = Number(nextTasbih?.dailyHistory?.[todayKey()]) || 0;
      recordActivity({ tasbihCount: todayTasbih });
      return nextTasbih;
    },

    getSchedulerStatus: async () => {
      const s = loadSettings();
      const paused = Boolean(s.pauseUntil && Number(s.pauseUntil) > Date.now());
      const mins = Math.max(1, Number(s.randomReminder?.intervalMinutes) || 15);
      return {
        paused,
        pauseUntil: s.pauseUntil || null,
        inQuietHours: false,
        nextReminderAt: !paused && s.randomReminder?.enabled ? Date.now() + mins * 60000 : null,
      };
    },
    pauseReminders: async (mode) => {
      let until = Date.now() + 60 * 60 * 1000;
      if (mode === 'tomorrow') {
        const t = new Date();
        t.setDate(t.getDate() + 1);
        t.setHours(6, 0, 0, 0);
        until = t.getTime();
      }
      const merged = deepMerge(loadSettings(), { pauseUntil: until });
      writeJSON('settings', merged);
      syncAndroidNotifications(merged);
      return merged;
    },
    resumeReminders: async () => {
      const merged = deepMerge(loadSettings(), { pauseUntil: null });
      writeJSON('settings', merged);
      syncAndroidNotifications(merged);
      return merged;
    },
    triggerTestNotification: async () => {
      const pool = Array.isArray(builtInAthkar) ? builtInAthkar : [];
      const item = pool[Math.floor(Math.random() * pool.length)] || { text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ' };
      if (isCapacitorNative()) {
        try {
          await ensureAndroidChannel();
          const granted = await ensureNotificationPermission();
          if (!granted) {
            return { ok: false, reason: 'permission_denied' };
          }
          await LocalNotifications.schedule({
            notifications: [
              {
                id: Math.floor(Date.now() % 100000) + 1000,
                channelId: CHANNEL_ATHKAR,
                title: 'أذكار المسلم (إشعار تجريبي)',
                body: item.text.slice(0, 140),
                schedule: { at: new Date(Date.now() + 1000) },
              },
            ],
          });
          // Also ensure background reminders are scheduled now that permission is granted
          syncAndroidNotifications(loadSettings());
          return { ok: true };
        } catch (err) {
          return { ok: false, reason: String(err?.message || 'schedule_failed') };
        }
      }
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {
          // Ignore permission request failure
        }
      }
      dispatchWebNotification(item, 'أذكار المسلم (إشعار تجريبي)');
      return { ok: true };
    },

    getPrayerTimes: async (params) => calcPrayerTimes(params),
    getCities: async () => ({ cities: CITIES, methods: CALCULATION_METHODS }),
    getTodayOccasions: async () => computeTodayOccasions(new Date(), loadSettings().occasionsReminder),

    getToastPayload: async () => null,
    sendToastAction: async (action, payload) => {
      if (action === 'next') {
        dispatchWebNotification(pickWebRandomThikr());
        return true;
      }
      if (action === 'read' && payload?.thikrId) {
        const tk = todayKey();
        const saved = readJSON('progress', { date: tk, completedIds: [], counts: {} });
        const set = new Set(Array.isArray(saved.completedIds) ? saved.completedIds : []);
        const cat = payload?.category;
        const key =
          cat && cat !== 'all' && cat !== 'favorites' && !String(payload.thikrId).includes('::')
            ? `${cat}::${payload.thikrId}`
            : payload.thikrId;
        set.add(key);
        const nextProgress = {
          date: tk,
          completedIds: Array.from(set),
          counts: { ...(saved.counts || {}), [key]: 0 },
        };
        writeJSON('progress', nextProgress);
        emit('progress:updated', nextProgress);
        recordActivity({ athkarCompleted: nextProgress.completedIds.length });
        return true;
      }
      return true;
    },

    onOpenRoute: (cb) => subscribe('nav:openRoute', cb),
    onNavigateToThikr: (cb) => subscribe('nav:openThikr', cb),
    onSettingsUpdated: (cb) => subscribe('settings:updated', cb),
    onSchedulerUpdated: (cb) => subscribe('scheduler:updated', cb),
    onToastPayload: (cb) => subscribe('toast:payload', cb),
    onPlaySound: (cb) => subscribe('sound:play', cb),
    onProgressUpdated: (cb) => subscribe('progress:updated', cb),
    onStatsUpdated: (cb) => subscribe('stats:updated', cb),
  };
}
