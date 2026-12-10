<template>
  <v-app
    :theme="appStore.resolvedThemeName"
    :class="{ 'bg-transparent': isStandalone }"
  >
    <!-- Refined Top App Bar -->
    <v-app-bar
      v-if="!isStandalone"
      flat
      height="58"
      class="athkar-app-bar"
    >
      <div class="d-flex align-center ga-2 ps-3">
        <IslamicOrnament variant="emblem" :size="30" />
        <div class="d-flex flex-column">
          <span class="text-body-1 font-weight-bold text-primary line-height-tight">
            أذكار المسلم
          </span>
          <span class="text-caption text-medium-emphasis app-subtitle">
            {{ routeSubtitle }}
          </span>
        </div>
      </div>

      <v-spacer />

      <div class="d-flex align-center ga-1 pe-2">
        <!-- Quick Reminder Status & Pause Menu -->
        <v-menu location="bottom end" :offset="8">
          <template #activator="{ props: menuProps }">
            <v-chip
              v-bind="menuProps"
              size="small"
              :color="statusChip.color"
              variant="tonal"
              class="status-pill font-weight-medium"
            >
              <template #prepend>
                <span
                  v-if="statusChip.pulse"
                  class="status-dot me-1"
                />
                <v-icon
                  v-else
                  :icon="statusChip.icon"
                  size="14"
                  class="me-1"
                />
              </template>
              {{ statusChip.label }}
              <v-icon icon="mdi-chevron-down" size="14" end class="opacity-70" />
            </v-chip>
          </template>

          <v-card class="athkar-surface-card pa-2" min-width="230" rounded="xl">
            <div class="px-3 py-2">
              <div class="text-caption font-weight-bold text-primary">حالة التذكير</div>
              <div class="text-caption text-medium-emphasis mt-1">
                {{ nextReminderSummary }}
              </div>
            </div>
            <v-divider class="my-1" />
            <v-list density="compact" nav class="py-0">
              <v-list-item
                v-if="appStore.isPaused"
                prepend-icon="mdi-play-circle-outline"
                title="استئناف التذكير الآن"
                rounded="lg"
                base-color="success"
                @click="appStore.resumeReminders()"
              />
              <template v-else>
                <v-list-item
                  prepend-icon="mdi-pause-circle-outline"
                  title="إيقاف مؤقت لمدة ساعة"
                  rounded="lg"
                  @click="appStore.pauseReminders('1h')"
                />
                <v-list-item
                  prepend-icon="mdi-bell-sleep-outline"
                  title="إيقاف مؤقت حتى الغد"
                  rounded="lg"
                  @click="appStore.pauseReminders('tomorrow')"
                />
              </template>
              <v-list-item
                prepend-icon="mdi-bell-check-outline"
                title="إرسال إشعار تجريبي"
                rounded="lg"
                @click="sendQuickTest"
              />
              <v-divider class="my-1" />
              <v-list-item
                prepend-icon="mdi-cog-outline"
                title="إعدادات التذكير"
                rounded="lg"
                @click="navigateTo('/settings')"
              />
            </v-list>
          </v-card>
        </v-menu>

        <!-- Theme Switcher -->
        <v-btn
          :icon="appStore.resolvedThemeName === 'athkarDark' ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          size="small"
          variant="tonal"
          color="primary"
          class="theme-toggle-btn"
          :title="appStore.resolvedThemeName === 'athkarDark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'"
          @click="cycleTheme"
        />
      </div>
    </v-app-bar>

    <!-- Main View -->
    <v-main :class="isStandalone ? 'bg-transparent' : 'bg-background'">
      <div :class="isStandalone ? '' : 'app-content-frame'">
        <router-view v-slot="{ Component }">
          <transition name="view-fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </v-main>

    <!-- Refined Bottom Dock Navigation -->
    <v-bottom-navigation
      v-if="!isStandalone"
      :model-value="currentRoute"
      color="primary"
      grow
      height="64"
      elevation="0"
      class="athkar-bottom-dock"
      @update:model-value="navigateTo"
    >
      <v-btn
        v-for="tab in navTabs"
        :key="tab.value"
        :value="tab.value"
        class="dock-btn"
        :class="{ 'dock-btn--active': currentRoute === tab.value }"
      >
        <div class="dock-icon-pill">
          <v-icon :icon="tab.icon" size="21" />
        </div>
        <span class="dock-label">{{ tab.label }}</span>
      </v-btn>
    </v-bottom-navigation>

    <!-- Global Toast Feedback -->
    <v-snackbar
      v-model="appStore.snackbar.show"
      :color="appStore.snackbar.color"
      timeout="2500"
      location="top"
      rounded="pill"
      elevation="4"
    >
      <div class="d-flex align-center ga-2">
        <v-icon
          :icon="appStore.snackbar.color === 'error' ? 'mdi-alert-circle-outline' : 'mdi-check-circle-outline'"
          size="18"
        />
        <span>{{ appStore.snackbar.text }}</span>
      </div>
    </v-snackbar>
  </v-app>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import { useAppStore } from '@/stores/appStore';
import { useAthkarStore } from '@/stores/athkarStore';
import { playNotificationChime } from '@/composables/useSound';
import { getAthkarAPI } from '@/utils/bridge';

const route = useRoute();
const router = useRouter();
const appStore = useAppStore();
const athkarStore = useAthkarStore();

const navTabs = [
  { value: '/', label: 'الأذكار', icon: 'mdi-book-open-variant' },
  { value: '/tasbih', label: 'المسبحة', icon: 'mdi-counter' },
  { value: '/prayer', label: 'الصلاة', icon: 'mdi-mosque' },
  { value: '/settings', label: 'الإعدادات', icon: 'mdi-cog-outline' },
];

const currentRoute = computed(() => route.path || '/');
const isStandalone = computed(() => Boolean(route.meta?.standalone));
const cleanups = [];

const routeSubtitle = computed(() => {
  switch (currentRoute.value) {
    case '/tasbih':
      return 'المسبحة الإلكترونية';
    case '/prayer':
      return 'مواقيت الصلاة والأذان';
    case '/settings':
      return 'التفضيلات والتذكير';
    default:
      return 'حصن المسلم اليومي';
  }
});

const statusChip = computed(() => {
  if (appStore.isPaused) {
    return {
      color: 'warning',
      icon: 'mdi-bell-off-outline',
      label: 'متوقف مؤقتاً',
      pulse: false,
    };
  }
  if (appStore.schedulerStatus?.inQuietHours) {
    return {
      color: 'info',
      icon: 'mdi-moon-waning-crescent',
      label: 'ساعات الصمت',
      pulse: false,
    };
  }
  return {
    color: 'primary',
    icon: 'mdi-bell-outline',
    label: 'التذكير نشط',
    pulse: true,
  };
});

const nextReminderSummary = computed(() => {
  if (appStore.isPaused && appStore.settings.pauseUntil) {
    const t = new Date(appStore.settings.pauseUntil).toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `متوقف مؤقتاً حتى الساعة ${t}`;
  }
  if (appStore.schedulerStatus?.inQuietHours) {
    return `في وضع عدم الإزعاج (${appStore.settings.quietHours.start} – ${appStore.settings.quietHours.end})`;
  }
  const nextAt = appStore.schedulerStatus?.nextReminderAt;
  if (nextAt) {
    const t = new Date(nextAt).toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `التذكير القادم: ${t}`;
  }
  return 'التذكير الدوري مفعّل في الخلفية';
});

function navigateTo(path) {
  if (path && path !== route.path) {
    router.push(path);
  }
}

async function cycleTheme() {
  const next = appStore.resolvedThemeName === 'athkarDark' ? 'light' : 'dark';
  await appStore.updateSettings({ theme: next });
}

async function sendQuickTest() {
  const api = getAthkarAPI();
  if (api) {
    await api.triggerTestNotification();
    appStore.showToast('تم إرسال الإشعار التجريبي', 'success');
  } else {
    appStore.showToast('الإشعار التجريبي متاح داخل تطبيق سطح المكتب', 'info');
  }
}

function handleVisibilityChange() {
  if (!document.hidden && !isStandalone.value) {
    athkarStore.ensureTodayProgress();
  }
}

onMounted(async () => {
  await appStore.init();
  if (!isStandalone.value) {
    await athkarStore.loadAll();
  }
  document.addEventListener('visibilitychange', handleVisibilityChange);

  if (window.athkarAPI) {
    cleanups.push(
      window.athkarAPI.onOpenRoute((targetPath) => {
        if (targetPath) router.push(targetPath);
      }),
      window.athkarAPI.onNavigateToThikr(async (thikrPayload) => {
        await router.push('/');
        athkarStore.focusThikr(thikrPayload);
      }),
      window.athkarAPI.onSettingsUpdated((updated) => {
        if (updated) {
          appStore.settings = updated;
          appStore.applyFontScale(updated.fontScale);
        }
      }),
      window.athkarAPI.onSchedulerUpdated((status) => {
        if (status) appStore.schedulerStatus = status;
      }),
      window.athkarAPI.onPlaySound((tone) => {
        playNotificationChime(tone);
      })
    );
  }
});

onUnmounted(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
});
</script>

<style scoped>
.athkar-app-bar {
  background: var(--athkar-glass-bg) !important;
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--athkar-border);
}

.line-height-tight {
  line-height: 1.25;
}

.app-subtitle {
  font-size: 0.7rem !important;
  line-height: 1.2;
}

.status-pill {
  cursor: pointer;
  font-size: 0.72rem !important;
  height: 28px !important;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgb(var(--v-theme-success));
  box-shadow: 0 0 0 3px rgba(30, 126, 72, 0.22);
  display: inline-block;
}

.theme-toggle-btn {
  width: 34px !important;
  height: 34px !important;
  border-radius: 10px !important;
}

.athkar-bottom-dock {
  background: var(--athkar-dock-bg) !important;
  backdrop-filter: blur(14px);
  border-top: 1px solid var(--athkar-border);
}

.dock-btn {
  min-width: 64px !important;
  height: 100% !important;
  border-radius: 0 !important;
  letter-spacing: 0 !important;
}

.dock-btn :deep(.v-btn__content) {
  flex-direction: column;
  gap: 2px;
}

.dock-icon-pill {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 28px;
  border-radius: 999px;
  transition: background-color 0.2s ease, transform 0.2s ease;
}

.dock-btn--active .dock-icon-pill {
  background: var(--athkar-emerald-soft);
  transform: translateY(-1px);
}

.dock-label {
  font-size: 0.72rem;
  font-weight: 600;
  transition: font-weight 0.15s ease;
}

.dock-btn--active .dock-label {
  font-weight: 700;
}
</style>
