const adhan = require('adhan');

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

  const matchedCity = CITIES.find((c) => c.key === prayerConfig.cityKey);
  return {
    dateISO: date.toISOString(),
    cityName: prayerConfig.cityName || 'مكة المكرمة',
    timeZone: prayerConfig.timeZone || matchedCity?.timeZone || null,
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
