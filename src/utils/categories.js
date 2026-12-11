export const CATEGORIES = [
  { key: 'all', label: 'الكل', icon: 'mdi-view-grid-outline', tag: null },
  { key: 'morning', label: 'أذكار الصباح', icon: 'mdi-weather-sunny', tag: 'صباح' },
  { key: 'evening', label: 'أذكار المساء', icon: 'mdi-weather-night', tag: 'مساء' },
  { key: 'after_prayer', label: 'بعد الصلاة', icon: 'mdi-mosque', tag: 'بعد الصلاة' },
  { key: 'sleep', label: 'أذكار النوم', icon: 'mdi-bed-outline', tag: 'نوم' },
  { key: 'wakeup', label: 'الاستيقاظ', icon: 'mdi-alarm', tag: 'استيقاظ' },
  { key: 'home', label: 'المنزل', icon: 'mdi-home-outline', tag: 'منزل' },
  { key: 'food', label: 'الطعام', icon: 'mdi-silverware-fork-knife', tag: 'طعام' },
  { key: 'travel', label: 'السفر', icon: 'mdi-airplane', tag: 'سفر' },
  { key: 'distress', label: 'الكرب', icon: 'mdi-hand-heart-outline', tag: 'كرب' },
  { key: 'istighfar', label: 'الاستغفار', icon: 'mdi-heart-pulse', tag: 'استغفار' },
  { key: 'custom', label: 'أدعيتي الخاصة', icon: 'mdi-notebook-heart-outline', tag: 'أدعيتي' },
  { key: 'favorites', label: 'المفضلة', icon: 'mdi-heart', tag: null },
];

export function getCategoryMeta(key) {
  return CATEGORIES.find((c) => c.key === key) || CATEGORIES[0];
}
