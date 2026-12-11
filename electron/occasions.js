/**
 * Offline Hijri calendar & Islamic occasions detector.
 * Uses Node/Chromium built-in Intl Islamic calendar (no network required).
 */

function parseIntlNumeric(str) {
  if (typeof str !== 'string') return NaN;
  const western = str.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  return parseInt(western.replace(/[^\d]/g, ''), 10);
}

/**
 * Extracts Hijri { day, month, year, formatted } for a given Date.
 */
function getHijriInfo(date = new Date()) {
  let day = null;
  let month = null;
  let year = null;
  let formatted = '';

  const calendars = ['en-u-ca-islamic-umalqura', 'en-u-ca-islamic'];
  for (const locale of calendars) {
    try {
      const parts = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      }).formatToParts(date);
      const d = parseIntlNumeric(parts.find((p) => p.type === 'day')?.value || '');
      const m = parseIntlNumeric(parts.find((p) => p.type === 'month')?.value || '');
      const y = parseIntlNumeric(parts.find((p) => p.type === 'year')?.value || '');
      if (Number.isFinite(d) && Number.isFinite(m) && Number.isFinite(y)) {
        day = d;
        month = m;
        year = y;
        break;
      }
    } catch {
      // Try fallback calendar
    }
  }

  try {
    formatted = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    try {
      formatted = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
    } catch {
      formatted = date.toLocaleDateString('ar-EG');
    }
  }

  return { day, month, year, formatted };
}

/**
 * Returns active Islamic occasions for `date` according to `occasionsConfig`.
 * Each item has: { key, title, body, badge, icon }
 */
function getTodayOccasions(date = new Date(), occasionsConfig = {}) {
  const cfg = {
    enabled: true,
    fridayKahf: true,
    fridaySalawat: true,
    mondayThursdayFasting: false,
    whiteDaysFasting: false,
    ...occasionsConfig,
  };

  if (!cfg.enabled) return [];

  const occasions = [];
  const weekday = date.getDay(); // 0=Sun, 1=Mon, 4=Thu, 5=Fri
  const hijri = getHijriInfo(date);

  if (weekday === 5) {
    if (cfg.fridayKahf) {
      occasions.push({
        key: 'friday-kahf',
        title: 'نور ما بين الجمعتين • سورة الكهف',
        body: 'لا تنسَ قراءة سورة الكهف اليوم؛ مَن قرأ سورة الكهف في يوم الجمعة أضاء له من النور ما بين الجمعتين.',
        badge: 'يوم الجمعة',
        icon: 'mdi-book-open-page-variant',
      });
    }
    if (cfg.fridaySalawat) {
      occasions.push({
        key: 'friday-salawat',
        title: 'أكثروا من الصلاة على النبي ﷺ',
        body: 'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ — إنَّ من أفضل أيامكم يوم الجمعة فأكثروا عليَّ من الصلاة فيه.',
        badge: 'الجمعة',
        icon: 'mdi-heart-outline',
      });
    }
  }

  if (cfg.mondayThursdayFasting) {
    if (weekday === 0) {
      occasions.push({
        key: 'fasting-monday-eve',
        title: 'تذكير بصيام يوم الإثنين غداً',
        body: 'تُعرض الأعمال يوم الإثنين والخميس؛ نوّي صيام غدٍ الإثنين احتساباً للأجر.',
        badge: 'سنة الصيام',
        icon: 'mdi-moon-waxing-crescent',
      });
    } else if (weekday === 3) {
      occasions.push({
        key: 'fasting-thursday-eve',
        title: 'تذكير بصيام يوم الخميس غداً',
        body: 'تُعرض الأعمال يوم الإثنين والخميس؛ نوّي صيام غدٍ الخميس احتساباً للأجر.',
        badge: 'سنة الصيام',
        icon: 'mdi-moon-waxing-crescent',
      });
    }
  }

  if (cfg.whiteDaysFasting && hijri.day) {
    if (hijri.day === 12) {
      occasions.push({
        key: 'white-days-eve',
        title: 'غداً تبدأ الأيام البيض (13–15 هجري)',
        body: 'صيام ثلاثة أيام من كل شهر صيام الدهر كله؛ تبدأ غداً الأيام البيض.',
        badge: 'الأيام البيض',
        icon: 'mdi-circle-slice-8',
      });
    } else if (hijri.day >= 13 && hijri.day <= 15) {
      occasions.push({
        key: `white-day-${hijri.day}`,
        title: `اليوم ${hijri.day} هجري • من الأيام البيض`,
        body: 'اليوم من الأيام البيض (13، 14، 15) من الشهر الهجري؛ تقبّل الله صيامك وطاعتك.',
        badge: 'الأيام البيض',
        icon: 'mdi-brightness-1',
      });
    }
  }

  return occasions;
}

module.exports = {
  getHijriInfo,
  getTodayOccasions,
};
