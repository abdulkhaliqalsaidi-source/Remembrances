import { createRouter, createWebHashHistory } from 'vue-router';
import AthkarView from '@/views/AthkarView.vue';
import TasbihView from '@/views/TasbihView.vue';
import PrayerView from '@/views/PrayerView.vue';
import SettingsView from '@/views/SettingsView.vue';
import ToastView from '@/views/ToastView.vue';

const routes = [
  { path: '/', name: 'athkar', component: AthkarView, meta: { title: 'الأذكار' } },
  { path: '/tasbih', name: 'tasbih', component: TasbihView, meta: { title: 'المسبحة' } },
  { path: '/prayer', name: 'prayer', component: PrayerView, meta: { title: 'الصلاة' } },
  { path: '/settings', name: 'settings', component: SettingsView, meta: { title: 'الإعدادات' } },
  { path: '/toast', name: 'toast', component: ToastView, meta: { title: 'تذكير', standalone: true } },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
