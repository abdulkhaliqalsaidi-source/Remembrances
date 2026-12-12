import { createApp } from 'vue';
import { createPinia } from 'pinia';
import './assets/styles/main.css';
import App from './App.vue';
import router from './router';
import vuetify from './plugins/vuetify';
import { useAppStore } from './stores/appStore';

const isToastHash =
  typeof window !== 'undefined' && window.location.hash.startsWith('#/toast');

if (isToastHash) {
  document.documentElement.style.background = 'transparent';
  document.body.style.background = 'transparent';
}

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
app.use(router);
app.use(vuetify);

async function bootstrap() {
  try {
    await router.isReady();
    if (isToastHash || router.currentRoute.value?.meta?.standalone) {
      await useAppStore(pinia).init({ standalone: true });
    }
  } finally {
    app.mount('#app');
  }
}

bootstrap();
