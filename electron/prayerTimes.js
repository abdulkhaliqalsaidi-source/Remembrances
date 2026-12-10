const adhan = require('adhan');

const CITIES = [
  { key: 'makkah', name: 'مكة المكرمة', country: 'السعودية', latitude: 21.4225, longitude: 39.8262, method: 'UmmAlQura' },
  { key: 'madinah', name: 'المدينة المنورة', country: 'السعودية', latitude: 24.4672, longitude: 39.6111, method: 'UmmAlQura' },
  { key: 'riyadh', name: 'الرياض', country: 'السعودية', latitude: 24.7136, longitude: 46.6753, method: 'UmmAlQura' },
  { key: 'jeddah', name: 'جدة', country: 'السعودية', latitude: 21.5433, longitude: 39.1728, method: 'UmmAlQura' },
  { key: 'dammam', name: 'الدمام', country: 'السعودية', latitude: 26.4207, longitude: 50.0888, method: 'UmmAlQura' },
  { key: 'cairo', name: 'القاهرة', country: 'مصر', latitude: 30.0444, longitude: 31.2357, method: 'Egyptian' },
  { key: 'alexandria', name: 'الإسكندرية', country: 'مصر', latitude: 31.2001, longitude: 29.9187, method: 'Egyptian' },
  { key: 'jerusalem', name: 'القدس', country: 'فلسطين', latitude: 31.7683, longitude: 35.2137, method: 'MuslimWorldLeague' },
  { key: 'amman', name: 'عمّان', country: 'الأردن', latitude: 31.9454, longitude: 35.9284, method: 'MuslimWorldLeague' },
  { key: 'dubai', name: 'دبي', country: 'الإمارات', latitude: 25.2048, longitude: 55.2708, method: 'Dubai' },
  { key: 'abudhabi', name: 'أبوظبي', country: 'الإمارات', latitude: 24.4539, longitude: 54.3773, method: 'Dubai' },
  { key: 'doha', name: 'الدوحة', country: 'قطر', latitude: 25.2854, longitude: 51.5310, method: 'Qatar' },
  { key: 'kuwait', name: 'الكويت', country: 'الكويت', latitude: 29.3759, longitude: 47.9774, method: 'Kuwait' },
  { key: 'manama', name: 'المنامة', country: 'البحرين', latitude: 26.2285, longitude: 50.5860, method: 'UmmAlQura' },
  { key: 'muscat', name: 'مسقط', country: 'عُمان', latitude: 23.5880, longitude: 58.3829, method: 'UmmAlQura' },
  { key: 'baghdad', name: 'بغداد', country: 'العراق', latitude: 33.3152, longitude: 44.3661, method: 'MuslimWorldLeague' },
  { key: 'damascus', name: 'دمشق', country: 'سوريا', latitude: 33.5138, longitude: 36.2765, method: 'MuslimWorldLeague' },
  { key: 'beirut', name: 'بيروت', country: 'لبنان', latitude: 33.8938, longitude: 35.5018, method: 'MuslimWorldLeague' },
  { key: 'rabat', name: 'الرباط', country: 'المغرب', latitude: 34.0209, longitude: -6.8416, method: 'MuslimWorldLeague' },
  { key: 'casablanca', name: 'الدار البيضاء', country: 'المغرب', latitude: 33.5731, longitude: -7.5898, method: 'MuslimWorldLeague' },
  { key: 'tunis', name: 'تونس', country: 'تونس', latitude: 36.8065, longitude: 10.1815, method: 'MuslimWorldLeague' },
  { key: 'algiers', name: 'الجزائر', country: 'الجزائر', latitude: 36.7538, longitude: 3.0588, method: 'MuslimWorldLeague' },
  { key: 'khartoum', name: 'الخرطوم', country: 'السودان', latitude: 15.5007, longitude: 32.5599, method: 'Egyptian' },
  { key: 'sanaa', name: 'صنعاء', country: 'اليمن', latitude: 15.3694, longitude: 44.1910, method: 'UmmAlQura' },
  { key: 'istanbul', name: 'إسطنبول', country: 'تركيا', latitude: 41.0082, longitude: 28.9784, method: 'Turkey' },
  { key: 'kualalumpur', name: 'كوالالمبور', country: 'ماليزيا', latitude: 3.1390, longitude: 101.6869, method: 'Singapore' },
  { key: 'jakarta', name: 'جاكرتا', country: 'إندونيسيا', latitude: -6.2088, longitude: 106.8456, method: 'Singapore' },
  { key: 'london', name: 'لندن', country: 'المملكة المتحدة', latitude: 51.5072, longitude: -0.1276, method: 'MoonsightingCommittee' },
  { key: 'paris', name: 'باريس', country: 'فرنسا', latitude: 48.8566, longitude: 2.3522, method: 'MuslimWorldLeague' },
  { key: 'newyork', name: 'نيويورك', country: 'الولايات المتحدة', latitude: 40.7128, longitude: -74.0060, method: 'NorthAmerica' },
  { key: 'toronto', name: 'تورنتو', country: 'كندا', latitude: 43.6532, longitude: -79.3832, method: 'NorthAmerica' },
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

function resolveCalculationParams(methodKey, madhabKey) {
  const factory = adhan.CalculationMethod[methodKey] || adhan.CalculationMethod.UmmAlQura;
  const params = factory();
  params.madhab = madhabKey === 'Hanafi' ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;
  return params;
}

function calculatePrayerTimes(date = new Date(), prayerConfig = {}) {
  const lat = Number(prayerConfig.latitude);
  const lon = Number(prayerConfig.longitude);
  const coords = new adhan.Coordinates(
    Number.isFinite(lat) ? lat : 21.4225,
    Number.isFinite(lon) ? lon : 39.8262
  );
  const params = resolveCalculationParams(
    prayerConfig.calculationMethod || 'UmmAlQura',
    prayerConfig.madhab || 'Shafi'
  );

  const pt = new adhan.PrayerTimes(coords, date, params);
  const current = pt.currentPrayer(date);
  let next = pt.nextPrayer(date);
  let nextTime = next !== adhan.Prayer.None ? pt.timeForPrayer(next) : null;

  if (!nextTime) {
    const tomorrow = new Date(date);
    tomorrow.setDate(date.getDate() + 1);
    const tomorrowPt = new adhan.PrayerTimes(coords, tomorrow, params);
    next = adhan.Prayer.Fajr;
    nextTime = tomorrowPt.fajr;
  }

  return {
    dateISO: date.toISOString(),
    cityName: prayerConfig.cityName || 'مكة المكرمة',
    calculationMethod: prayerConfig.calculationMethod || 'UmmAlQura',
    madhab: prayerConfig.madhab || 'Shafi',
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
    nextPrayerTime: nextTime ? nextTime.toISOString() : null,
  };
}

function getPrayerDatesForScheduler(date = new Date(), settings = {}) {
  const cfg = settings.postPrayerReminder || {};
  const lat = Number(cfg.latitude);
  const lon = Number(cfg.longitude);
  const coords = new adhan.Coordinates(
    Number.isFinite(lat) ? lat : 21.4225,
    Number.isFinite(lon) ? lon : 39.8262
  );
  const params = resolveCalculationParams(cfg.calculationMethod || 'UmmAlQura', cfg.madhab || 'Shafi');
  const pt = new adhan.PrayerTimes(coords, date, params);
  return {
    fajr: pt.fajr,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
  };
}

module.exports = {
  CITIES,
  CALCULATION_METHODS,
  calculatePrayerTimes,
  getPrayerDatesForScheduler,
};
