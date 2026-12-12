<script setup>
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import WebFloatingToast from '@/components/WebFloatingToast.vue';
import { useAppStore } from '@/stores/appStore';
import { useAthkarStore } from '@/stores/athkarStore';
import { useTasbihStore } from '@/stores/tasbihStore';
import { playNotificationChime } from '@/composables/useSound';
import { applyDocumentAtmosphere } from '@/composables/useTimeAtmosphere';
import { formatRemainingDuration, formatTime } from '@/utils/formatters';
import { getAthkarAPI } from '@/utils/bridge';

const OnboardingFlow = defineAsyncComponent(() => import('@/components/OnboardingFlow.vue'));

const route = useRoute();
const router = useRouter();
const appStore = useAppStore();
const athkarStore = useAthkarStore();
const tasbihStore = useTasbihStore();

const navTabs = [
  { value: '/', label: 'الأذكار', icon: 'mdi-book-open-variant' },
  { value: '/tasbih', label: 'المسبحة', icon: 'mdi-counter' },
  { value: '/prayer', label: 'الصلاة', icon: 'mdi-mosque' },
  { value: '/settings', label: 'الإعدادات', icon: 'mdi-cog-outline' },
];

const PRAYER_SHORT_NAMES = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const currentRoute = computed(() => route.path || '/');
const isStandalone = computed(() => {
  if (route.matched.length > 0) {
    return Boolean(route.meta?.standalone);
  }
  return typeof window !== 'undefined' && window.location.hash.startsWith('#/toast');
});

const cleanups = [];
const onboardingOpen = ref(false);
const webToastPayload = ref(null);
const nextPrayerInfo = ref(null);
const prayerNowMs = ref(Date.now());
let webToastTimer = null;
let prayerRefreshTimer = null;

const isDarkResolved = computed(() =>
  appStore.resolvedThemeName === 'athkarDark' || appStore.resolvedThemeName === 'athkarOled'
);

const webToastPosition = computed(
  () =>
    appStore.settings?.toastConfig?.position ||
    webToastPayload.value?.toastConfig?.position ||
    'bottom-right'
);

const nextPrayerChipLabel = computed(() => {
  const info = nextPrayerInfo.value;
  if (!info?.nextPrayer || !info?.nextPrayerTime) return '';
  const name = PRAYER_SHORT_NAMES[info.nextPrayer];
  if (!name) return '';
  const diffMs = new Date(info.nextPrayerTime).getTime() - prayerNowMs.value;
  const rem = formatRemainingDuration(diffMs, {
    compact: true,
    numeralStyle: appStore.numeralStyle,
  });
  return `${name} ${rem}`;
});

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
    return { color: 'warning', icon: 'mdi-bell-off-outline', label: 'متوقف مؤقتاً', pulse: false };
  }
  if (appStore.schedulerStatus?.inQuietHours) {
    return { color: 'info', icon: 'mdi-moon-waning-crescent', label: 'ساعات الصمت', pulse: false };
  }
  return { color: 'primary', icon: 'mdi-bell-outline', label: 'التذكير نشط', pulse: true };
});

const nextReminderSummary = computed(() => {
  if (appStore.isPaused && appStore.settings.pauseUntil) {
    const t = formatTime(appStore.settings.pauseUntil, { numeralStyle: appStore.numeralStyle });
    return `متوقف مؤقتاً حتى الساعة ${t}`;
  }
  if (appStore.schedulerStatus?.inQuietHours) {
    return `في وضع عدم الإزعاج (${appStore.settings.quietHours.start} – ${appStore.settings.quietHours.end})`;
  }
  const nextAt = appStore.schedulerStatus?.nextReminderAt;
  if (nextAt) {
    const t = formatTime(nextAt, { numeralStyle: appStore.numeralStyle });
    return `التذكير القادم: ${t}`;
  }
  return 'التذكير الدوري مفعّل في الخلفية';
});

function showWebToast(payload) {
  webToastPayload.value = payload;
  clearTimeout(webToastTimer);
  const secs = Math.max(
    5,
    Math.min(
      60,
      Number(appStore.settings?.toastConfig?.durationSeconds ?? payload?.toastConfig?.durationSeconds) || 15
    )
  );
  webToastTimer = setTimeout(() => {
    webToastPayload.value = null;
  }, secs * 1000);
}

function dismissWebToast() {
  clearTimeout(webToastTimer);
  webToastPayload.value = null;
}

async function handleWebToastAction(action) {
  const api = getAthkarAPI();
  const thikrId = webToastPayload.value?.thikr?.id || null;
  const category = webToastPayload.value?.category || webToastPayload.value?.thikr?.category || 'all';
  if (action === 'read') {
    dismissWebToast();
    if (api?.sendToastAction) await api.sendToastAction('read', { thikrId, category });
    appStore.showToast('تم احتساب الذكر ✓', 'success');
  } else if (action === 'next') {
    if (api?.sendToastAction) await api.sendToastAction('next', { thikrId });
  }
}

async function refreshHeaderPrayer() {
  const api = getAthkarAPI();
  if (api?.getPrayerTimes) {
    try {
      const res = await api.getPrayerTimes();
      if (res) nextPrayerInfo.value = res;
    } catch {
      // Ignore
    }
  }
}

function navigateTo(path) {
  if (path && path !== route.path) {
    router.push(path);
  }
}

async function cycleTheme() {
  const order = ['light', 'sepia', 'dark', 'oled'];
  const cur = appStore.settings.theme === 'system'
    ? (isDarkResolved.value ? 'dark' : 'light')
    : (appStore.settings.theme || 'light');
  const next = order[(order.indexOf(cur) + 1) % order.length];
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
    prayerNowMs.value = Date.now();
    athkarStore.ensureTodayProgress();
    refreshHeaderPrayer();
  }
}

onMounted(async () => {
  await appStore.init({ standalone: isStandalone.value });
  if (!isStandalone.value && !appStore.settings.onboardingCompleted) {
    onboardingOpen.value = true;
  }
  if (!isStandalone.value) {
    await Promise.all([athkarStore.loadAll(), tasbihStore.load(), refreshHeaderPrayer()]);
    prayerRefreshTimer = setInterval(() => {
      if (document.hidden) return;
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
          applyDocumentAtmosphere({
            dynamicTheme: updated.dynamicTheme !== false,
            highContrast: Boolean(updated.highContrast),
          });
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
      api.onToastPayload && !isStandalone.value && !window.athkarAPI
        ? api.onToastPayload((payload) => {
            if (payload) showWebToast(payload);
          })
        : () => {},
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
  clearTimeout(webToastTimer);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
});
</script>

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
                <span v-if="statusChip.pulse" class="status-dot me-1" />
                <v-icon v-else :icon="statusChip.icon" size="14" class="me-1" />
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

        <v-btn
          :icon="isDarkResolved ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          size="small"
          variant="tonal"
          color="primary"
          class="theme-toggle-btn"
          title="تبديل السمة (نهاري / ورقي / ليلي / OLED)"
          @click="cycleTheme"
        />
      </div>
    </v-app-bar>

    <!-- Main View with Adaptive Desktop Side Rail -->
    <v-main :class="isStandalone ? 'bg-transparent' : 'bg-background sanctuary-main'">
      <div :class="isStandalone ? '' : 'desktop-layout-shell'">
        <aside v-if="!isStandalone" class="desktop-side-rail" aria-label="التنقل الرئيسي لسطح المكتب">
          <nav class="side-rail-nav">
            <button
              v-for="tab in navTabs"
              :key="tab.value"
              type="button"
              class="side-rail-item"
              :class="{ 'side-rail-item--active': currentRoute === tab.value }"
              @click="navigateTo(tab.value)"
            >
              <v-icon :icon="tab.icon" size="20" />
              <span>{{ tab.label }}</span>
            </button>
          </nav>
        </aside>

        <div :class="isStandalone ? '' : 'app-content-frame app-content-frame--desktop flex-grow-1'">
          <router-view v-slot="{ Component }">
            <keep-alive :exclude="['ToastView']">
              <component :is="Component" />
            </keep-alive>
          </router-view>
        </div>
      </div>
    </v-main>

    <!-- Mobile / Compact Floating Bottom Dock -->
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

    <v-snackbar
      v-if="!isStandalone"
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

    <WebFloatingToast
      v-if="!isStandalone"
      :payload="webToastPayload"
      :position="webToastPosition"
      @dismiss="dismissWebToast"
      @action="handleWebToastAction"
    />

    <OnboardingFlow
      v-if="!isStandalone && onboardingOpen"
      v-model="onboardingOpen"
    />
  </v-app>
</template>

<style scoped>
.athkar-app-bar {
  background: rgb(var(--v-theme-surface)) !important;
  border-bottom: 1px solid var(--athkar-border);
}

@media (hover: hover) {
  .athkar-app-bar {
    background: var(--athkar-glass-bg) !important;
    backdrop-filter: blur(12px);
  }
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

.desktop-layout-shell {
  display: flex;
  align-items: flex-start;
  max-width: 1240px;
  margin: 0 auto;
  width: 100%;
}

.desktop-side-rail {
  display: none;
}

@media (min-width: 840px) {
  .desktop-side-rail {
    display: block;
    width: 188px;
    flex-shrink: 0;
    position: sticky;
    top: 70px;
    padding: 12px 12px 12px 4px;
  }

  .floating-dock-shell {
    display: none !important;
  }
}

.side-rail-nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px;
  border-radius: 20px;
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--athkar-border);
  box-shadow: var(--athkar-shadow-sm);
}

.side-rail-item {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.72);
  font-family: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  padding: 10px 12px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.side-rail-item:hover {
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
}

.side-rail-item--active {
  background: var(--athkar-active-chip-bg);
  color: var(--athkar-active-chip-fg);
  font-weight: 700;
}

.floating-dock-shell {
  position: fixed;
  inset-inline: 0;
  bottom: calc(10px + env(safe-area-inset-bottom, 0px));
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
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--athkar-gold-border);
  box-shadow: var(--athkar-shadow-md), var(--athkar-surface-highlight);
  transform: translateZ(0);
}

@media (hover: hover) {
  .floating-dock {
    background: var(--athkar-dock-bg);
    backdrop-filter: blur(14px);
  }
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
  transition: transform 0.2s var(--athkar-ease);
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
