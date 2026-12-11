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
        <!-- Next Prayer Quick Countdown Chip -->
        <v-chip
          v-if="nextPrayerChipLabel"
          size="x-small"
          color="secondary"
          variant="tonal"
          prepend-icon="mdi-mosque"
          class="cursor-pointer font-weight-bold num-tabular"
          title="الوقت المتبقي للصلاة القادمة"
          @click="navigateTo('/prayer')"
        >
          {{ nextPrayerChipLabel }}
        </v-chip>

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
    <v-main :class="isStandalone ? 'bg-transparent' : 'bg-background sanctuary-main'">
      <div :class="isStandalone ? '' : 'app-content-frame'">
        <router-view v-slot="{ Component }">
          <transition name="view-fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </v-main>

    <!-- Floating Sanctuary Bottom Dock -->
    <div v-if="!isStandalone" class="floating-dock-shell">
      <nav class="floating-dock" aria-label="التنقل الرئيسي">
        <button
          v-for="tab in navTabs"
          :key="tab.value"
          type="button"
          class="floating-dock-item"
          :class="{ 'floating-dock-item--active': currentRoute === tab.value }"
          @click="navigateTo(tab.value)"
        >
          <span class="floating-dock-icon">
            <v-icon :icon="tab.icon" size="20" />
          </span>
          <span class="floating-dock-label">{{ tab.label }}</span>
        </button>
      </nav>
    </div>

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
import { computed, onMounted, onUnmounted, ref } from 'vue';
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
const nextPrayerInfo = ref(null);
const prayerNowMs = ref(Date.now());
let prayerRefreshTimer = null;

const PRAYER_SHORT_NAMES = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const nextPrayerChipLabel = computed(() => {
  const info = nextPrayerInfo.value;
  if (!info?.nextPrayer || !info?.nextPrayerTime) return '';
  const name = PRAYER_SHORT_NAMES[info.nextPrayer];
  if (!name) return '';
  const diffMins = Math.max(0, Math.round((new Date(info.nextPrayerTime).getTime() - prayerNowMs.value) / 60000));
  const h = Math.floor(diffMins / 60);
  const m = diffMins % 60;
  const rem = h > 0 ? `${h}س ${m}د` : `${m}د`;
  return `${name} ${rem}`;
});

async function refreshHeaderPrayer() {
  const api = getAthkarAPI();
  if (api && api.getPrayerTimes) {
    try {
      const res = await api.getPrayerTimes();
      if (res) nextPrayerInfo.value = res;
    } catch {
      // Ignore
    }
  }
}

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
    const res = await api.triggerTestNotification();
    if (res && res.ok === false) {
      appStore.showToast('يرجى السماح بإذن الإشعارات من إعدادات الجهاز', 'warning');
    } else {
      appStore.showToast('تم إرسال الإشعار التجريبي', 'success');
    }
  } else {
    appStore.showToast('الإشعار التجريبي غير متاح في هذه البيئة', 'info');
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
    await refreshHeaderPrayer();
    prayerRefreshTimer = setInterval(() => {
      prayerNowMs.value = Date.now();
      if (
        nextPrayerInfo.value?.nextPrayerTime &&
        prayerNowMs.value > new Date(nextPrayerInfo.value.nextPrayerTime).getTime() + 1000
      ) {
        refreshHeaderPrayer();
      }
    }, 30000);
  }
  document.addEventListener('visibilitychange', handleVisibilityChange);

  const api = getAthkarAPI();
  if (api) {
    cleanups.push(
      api.onOpenRoute((targetPath) => {
        if (targetPath) router.push(targetPath);
      }),
      api.onNavigateToThikr(async (thikrPayload) => {
        await router.push('/');
        athkarStore.focusThikr(thikrPayload);
      }),
      api.onSettingsUpdated((updated) => {
        if (updated) {
          appStore.settings = updated;
          appStore.applyFontScale(updated.fontScale);
          refreshHeaderPrayer();
          appStore.refreshOccasions();
        }
      }),
      api.onSchedulerUpdated((status) => {
        if (status) appStore.schedulerStatus = status;
      }),
      api.onPlaySound((tone) => {
        playNotificationChime(tone);
      }),
      api.onProgressUpdated
        ? api.onProgressUpdated((nextProgress) => {
            athkarStore.applyExternalProgress(nextProgress);
          })
        : () => {},
      api.onStatsUpdated
        ? api.onStatsUpdated((nextStats) => {
            if (nextStats) appStore.stats = nextStats;
          })
        : () => {}
    );
  }
});

onUnmounted(() => {
  if (prayerRefreshTimer) clearInterval(prayerRefreshTimer);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
});
</script>

<style scoped>
.athkar-app-bar {
  background: var(--athkar-glass-bg) !important;
  backdrop-filter: blur(18px);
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
  display: inline-block;
  animation: sanctuaryPulse 2.4s ease-in-out infinite;
}

.theme-toggle-btn {
  width: 34px !important;
  height: 34px !important;
  border-radius: 10px !important;
}

.floating-dock-shell {
  position: fixed;
  inset-inline: 0;
  bottom: 10px;
  z-index: 1004;
  display: flex;
  justify-content: center;
  padding: 0 14px;
  pointer-events: none;
}

.floating-dock {
  pointer-events: auto;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  width: 100%;
  max-width: 440px;
  padding: 6px;
  border-radius: 22px;
  background: var(--athkar-dock-bg);
  backdrop-filter: blur(20px);
  border: 1px solid var(--athkar-gold-border);
  box-shadow: var(--athkar-shadow-md), var(--athkar-surface-highlight);
}

.floating-dock-item {
  appearance: none;
  border: none;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.64);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 6px 4px;
  border-radius: 16px;
  cursor: pointer;
  font-family: inherit;
  transition: color 0.18s ease, background-color 0.2s ease, transform 0.16s ease;
}

.floating-dock-item:hover {
  color: rgb(var(--v-theme-primary));
  background: var(--athkar-emerald-soft);
}

.floating-dock-item:active {
  transform: scale(0.95);
}

.floating-dock-item--active {
  color: rgb(var(--v-theme-primary));
  background: var(--athkar-emerald-soft);
  box-shadow: inset 0 0 0 1px var(--athkar-border-strong);
}

.floating-dock-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.floating-dock-item--active .floating-dock-icon {
  transform: translateY(-1px);
}

.floating-dock-label {
  font-size: 0.7rem;
  font-weight: 600;
  line-height: 1.2;
}

.floating-dock-item--active .floating-dock-label {
  font-weight: 700;
}
</style>
