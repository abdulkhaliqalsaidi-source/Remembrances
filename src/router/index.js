import { createRouter, createWebHashHistory } from 'vue-router';
import AthkarView from '@/views/AthkarView.vue';
import ToastView from '@/views/ToastView.vue';

const routes = [
  { path: '/', name: 'athkar', component: AthkarView, meta: { title: 'الأذكار' } },
  {
    path: '/tasbih',
    name: 'tasbih',
    component: () => import('@/views/TasbihView.vue'),
    meta: { title: 'المسبحة' },
  },
  {
    path: '/prayer',
    name: 'prayer',
    component: () => import('@/views/PrayerView.vue'),
    meta: { title: 'الصلاة' },
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/views/SettingsView.vue'),
    meta: { title: 'الإعدادات' },
  },
  {
    path: '/toast',
    name: 'toast',
    component: ToastView,
    meta: { title: 'تذكير', standalone: true },
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
