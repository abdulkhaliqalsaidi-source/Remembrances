export function resolveTimeAtmosphere(date = new Date()) {
  const mins = date.getHours() * 60 + date.getMinutes();

  if (mins >= 4 * 60 && mins < 7 * 60) {
    return {
      period: 'fajr',
      greeting: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ',
      badge: 'وقت الفجر',
      suggestedCategory: 'morning',
      ctaLabel: 'ابدأ أذكار الصباح',
      themeColor: '#0B2A2F',
    };
  }
  if (mins >= 7 * 60 && mins < 15 * 60) {
    return {
      period: 'morning',
      greeting: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
      badge: 'إشراقة الصباح',
      suggestedCategory: 'morning',
      ctaLabel: 'أذكار الصباح',
      themeColor: '#0F4D2E',
    };
  }
  if (mins >= 15 * 60 && mins < 19 * 60 + 30) {
    return {
      period: 'maghrib',
      greeting: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ',
      badge: 'طمأنينة المساء',
      suggestedCategory: 'evening',
      ctaLabel: 'ابدأ أذكار المساء',
      themeColor: '#3A2A0F',
    };
  }
  return {
    period: 'night',
    greeting: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    badge: 'سكينة الليل',
    suggestedCategory: 'sleep',
    ctaLabel: 'أذكار النوم',
    themeColor: '#07100C',
  };
}

export function applyDocumentAtmosphere({ dynamicTheme = true, highContrast = false } = {}) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (dynamicTheme) {
    const info = resolveTimeAtmosphere();
    root.setAttribute('data-atmosphere', info.period);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', info.themeColor);
  } else {
    root.removeAttribute('data-atmosphere');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#0F4D2E');
  }

  if (highContrast) {
    root.setAttribute('data-high-contrast', 'true');
  } else {
    root.removeAttribute('data-high-contrast');
  }
}
