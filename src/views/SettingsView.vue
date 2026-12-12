<script setup>
import { computed, ref } from 'vue';
import SettingsStatusHero from '@/components/settings/SettingsStatusHero.vue';
import QuietHabitsCard from '@/components/settings/QuietHabitsCard.vue';
import SettingsAppearanceCard from '@/components/settings/SettingsAppearanceCard.vue';
import SettingsRemindersCard from '@/components/settings/SettingsRemindersCard.vue';
import SettingsAudioQuietCard from '@/components/settings/SettingsAudioQuietCard.vue';
import SettingsSystemBackupCard from '@/components/settings/SettingsSystemBackupCard.vue';
import EmptyStateCard from '@/components/common/EmptyStateCard.vue';
import { useAppStore } from '@/stores/appStore';
import { useAthkarStore } from '@/stores/athkarStore';
import { matchesArabicSearch } from '@/utils/arabic';
import { formatNumber } from '@/utils/formatters';
import { getAthkarAPI } from '@/utils/bridge';

const appStore = useAppStore();
const athkarStore = useAthkarStore();
const searchQuery = ref('');
const activeCategory = ref('all');

const settings = computed(() => appStore.settings);
const isSearching = computed(() => String(searchQuery.value || '').trim().length > 0);

const THEME_LABELS = {
  light: 'نهاري',
  sepia: 'ورقي',
  dark: 'ليلي',
  oled: 'OLED',
  system: 'تلقائي',
};

const FONT_LABELS = {
  1: 'صغير',
  2: 'متوسط',
  3: 'كبير',
  4: 'كبير جداً',
};

const CATEGORIES = computed(() => [
  {
    key: 'all',
    label: 'جميع الإعدادات',
    shortLabel: 'الكل',
    icon: 'mdi-view-grid-outline',
    summary: 'عرض كافة الأقسام',
  },
  {
    key: 'appearance',
    label: 'المظهر والقراءة',
    shortLabel: 'المظهر',
    icon: 'mdi-palette-outline',
    summary: `${THEME_LABELS[settings.value.theme] || 'تلقائي'} · ${FONT_LABELS[settings.value.fontScale] || 'متوسط'}`,
  },
  {
    key: 'reminders',
    label: 'التذكير والإشعارات',
    shortLabel: 'التذكير',
    icon: 'mdi-bell-ring-outline',
    summary: settings.value.randomReminder?.enabled
      ? `كل ${formatNumber(settings.value.randomReminder.intervalMinutes, { numeralStyle: appStore.numeralStyle })} د`
      : 'موقوف',
  },
  {
    key: 'audioQuiet',
    label: 'الصوت وساعات الصمت',
    shortLabel: 'الصوت',
    icon: 'mdi-moon-waning-crescent',
    summary: settings.value.quietHours?.enabled
      ? `${settings.value.quietHours.start} – ${settings.value.quietHours.end}`
      : 'ساعات الصمت متوقفة',
  },
  {
    key: 'habits',
    label: 'سجل العادات الهادئة',
    shortLabel: 'العادات',
    icon: 'mdi-leaf',
    summary: `${formatNumber(appStore.stats.currentStreak || 0, { numeralStyle: appStore.numeralStyle })} يوم مواظبة`,
  },
  {
    key: 'systemBackup',
    label: appStore.isPhoneMode ? 'النسخ الاحتياطي وحول التطبيق' : 'النظام والنسخ الاحتياطي',
    shortLabel: appStore.isPhoneMode ? 'النسخ' : 'النظام',
    icon: appStore.isPhoneMode ? 'mdi-backup-restore' : 'mdi-laptop',
    summary: `الإصدار ${appStore.appInfo.version}`,
  },
]);

const sectionKeywords = computed(() => ({
  habits: 'سجل العادات الهادئة مواظبة سلسلة احصاءات نشاط يومي',
  reminders:
    appStore.appInfo.platform === 'android'
      ? 'انماط التذكير الاشعارات ذكر عشوائي الصباح المساء بعد الصلاة مناسبات جمعة كهف صيام ايام بيض'
      : 'انماط التذكير الاشعارات ذكر عشوائي الصباح المساء بعد الصلاة نافذة مخصصة موضع مدة مناسبات جمعة كهف صيام ايام بيض',
  audioQuiet: 'ساعات الصمت عدم الازعاج الصوت نغمة تنبيه هادئ كتم',
  appearance: 'المظهر الثيمات السمة نهاري ورقي ليلي oled تلقائي حجم الخط الارقام معاينة حية تباين عالي اهتزاز ثيم زمني',
  systemBackup: appStore.isPhoneMode
    ? 'النسخ الاحتياطي تصدير استيراد استعادة حفظ بيانات الاصدار حول التطبيق'
    : 'النظام ويندوز تشغيل تلقائي شريط النظام tray ملء الشاشة اختصار لوحة المفاتيح نسخ احتياطي تصدير استيراد استعادة',
}));

const visibleSections = computed(() => {
  const q = String(searchQuery.value || '').trim();
  const keywords = sectionKeywords.value;
  if (q) {
    return {
      habits: matchesArabicSearch(keywords.habits, q),
      reminders: matchesArabicSearch(keywords.reminders, q),
      audioQuiet: matchesArabicSearch(keywords.audioQuiet, q),
      appearance: matchesArabicSearch(keywords.appearance, q),
      systemBackup: matchesArabicSearch(keywords.systemBackup, q),
    };
  }
  if (activeCategory.value === 'all') {
    return { habits: true, reminders: true, audioQuiet: true, appearance: true, systemBackup: true };
  }
  return {
    habits: activeCategory.value === 'habits',
    reminders: activeCategory.value === 'reminders',
    audioQuiet: activeCategory.value === 'audioQuiet',
    appearance: activeCategory.value === 'appearance',
    systemBackup: activeCategory.value === 'systemBackup',
  };
});

const hasAnyMatch = computed(() => Object.values(visibleSections.value).some(Boolean));

function selectCategory(key) {
  activeCategory.value = key;
  if (isSearching.value) searchQuery.value = '';
}

async function updateSettings(patch) {
  await appStore.updateSettings(patch);
}

async function updateNested(section, patch) {
  await appStore.updateSettings({
    [section]: {
      ...settings.value[section],
      ...patch,
    },
  });
}

async function sendTestNotification() {
  const api = getAthkarAPI();
  if (!api) {
    appStore.showToast('الإشعار التجريبي غير متاح في هذه البيئة', 'info');
    return;
  }
  const res = await api.triggerTestNotification();
  if (res && res.ok === false) {
    appStore.showToast('يرجى السماح بإذن الإشعارات للتطبيق من إعدادات الجهاز', 'warning');
  } else {
    appStore.showToast('تم إرسال الإشعار التجريبي', 'success');
  }
}

async function exportBackup() {
  const api = getAthkarAPI();
  if (!api) return;
  try {
    const res = await api.exportSettingsBackup();
    if (!res?.canceled) {
      appStore.showToast('تم تصدير النسخة الاحتياطية بنجاح ✓', 'success');
    }
  } catch {
    appStore.showToast('تعذّر تصدير النسخة الاحتياطية', 'error');
  }
}

async function importBackup() {
  const api = getAthkarAPI();
  if (!api) return;
  try {
    const res = await api.importSettingsBackup();
    if (!res?.canceled && res?.settings) {
      appStore.settings = res.settings;
      appStore.applyFontScale(res.settings.fontScale);
      await athkarStore.loadAll();
      if (api.getStats) {
        const refreshedStats = await api.getStats();
        if (refreshedStats) appStore.stats = refreshedStats;
      }
      const sum = res.summary;
      const details = sum
        ? ` (${sum.customAthkar} ذكر خاص، ${sum.favorites} مفضلة)`
        : '';
      appStore.showToast(`تم استعادة النسخة الاحتياطية بنجاح${details} ✓`, 'success');
    }
  } catch {
    appStore.showToast('ملف النسخة الاحتياطية غير صالح', 'error');
  }
}
</script>

<template>
  <v-container class="py-3 px-3 settings-view" fluid>
    <SettingsStatusHero
      :is-paused="appStore.isPaused"
      :pause-until="settings.pauseUntil"
      :scheduler-status="appStore.schedulerStatus"
      :quiet-hours="settings.quietHours"
      :numeral-style="appStore.numeralStyle"
      @test="sendTestNotification"
      @pause="appStore.pauseReminders($event)"
      @resume="appStore.resumeReminders()"
    />

    <!-- Search Bar + Mobile Category Pills -->
    <div class="mb-3">
      <v-text-field
        v-model="searchQuery"
        placeholder="ابحث داخل الإعدادات (مثل: الثيم، الخط، الصمت، النسخ الاحتياطي)..."
        prepend-inner-icon="mdi-magnify"
        clearable
        density="compact"
        variant="solo"
        flat
        hide-details
        rounded="pill"
        class="settings-search-field mb-2"
      />

      <div class="mobile-cat-strip" role="tablist" aria-label="أقسام الإعدادات">
        <button
          v-for="cat in CATEGORIES"
          :key="cat.key"
          type="button"
          role="tab"
          :aria-selected="!isSearching && activeCategory === cat.key"
          class="mobile-cat-pill"
          :class="{ 'mobile-cat-pill--active': !isSearching && activeCategory === cat.key }"
          @click="selectCategory(cat.key)"
        >
          <v-icon :icon="cat.icon" size="15" />
          <span>{{ cat.shortLabel }}</span>
        </button>
      </div>
    </div>

    <!-- Desktop Master-Detail Layout + Clean Single-Column Content Flow -->
    <div class="settings-master-detail">
      <aside class="settings-sidebar" aria-label="فهرس الإعدادات">
        <div class="sidebar-card">
          <button
            v-for="cat in CATEGORIES"
            :key="cat.key"
            type="button"
            class="sidebar-item"
            :class="{ 'sidebar-item--active': !isSearching && activeCategory === cat.key }"
            @click="selectCategory(cat.key)"
          >
            <span class="sidebar-item-icon">
              <v-icon :icon="cat.icon" size="18" />
            </span>
            <span class="sidebar-item-text">
              <span class="sidebar-item-title">{{ cat.label }}</span>
              <span class="sidebar-item-sub num-tabular">{{ cat.summary }}</span>
            </span>
          </button>
        </div>
      </aside>

      <div class="settings-content-col">
        <EmptyStateCard
          v-if="!hasAnyMatch"
          icon="mdi-magnify"
          title="لا توجد إعدادات مطابقة للبحث"
          description="جرّب كلمات أخرى مثل: صوت، صمت، خط، ثيم، أو نسخ."
        >
          <v-btn size="small" variant="tonal" color="primary" @click="searchQuery = ''">
            عرض جميع الإعدادات
          </v-btn>
        </EmptyStateCard>

        <div v-else class="d-flex flex-column ga-4">
          <SettingsAppearanceCard
            v-if="visibleSections.appearance"
            :settings="settings"
            :numeral-style="appStore.numeralStyle"
            @update="updateSettings"
          />

          <SettingsRemindersCard
            v-if="visibleSections.reminders"
            :settings="settings"
            :numeral-style="appStore.numeralStyle"
            :is-phone-mode="appStore.isPhoneMode"
            :platform="appStore.appInfo.platform"
            @update="updateSettings"
            @update-nested="updateNested"
          />

          <SettingsAudioQuietCard
            v-if="visibleSections.audioQuiet"
            :settings="settings"
            @update="updateSettings"
            @update-nested="updateNested"
          />

          <QuietHabitsCard
            v-if="visibleSections.habits"
            :stats="appStore.stats"
            :numeral-style="appStore.numeralStyle"
          />

          <SettingsSystemBackupCard
            v-if="visibleSections.systemBackup"
            :settings="settings"
            :app-info="appStore.appInfo"
            :is-phone-mode="appStore.isPhoneMode"
            @update="updateSettings"
            @update-nested="updateNested"
            @export-backup="exportBackup"
            @import-backup="importBackup"
          />
        </div>
      </div>
    </div>
  </v-container>
</template>

<style scoped>
.settings-search-field :deep(.v-field) {
  border: 1px solid var(--athkar-border);
  box-shadow: var(--athkar-shadow-sm);
  background: rgb(var(--v-theme-surface));
}

.mobile-cat-strip {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  padding: 4px 1px;
  scrollbar-width: thin;
}

.mobile-cat-pill {
  appearance: none;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid var(--athkar-border);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

.mobile-cat-pill:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.mobile-cat-pill--active {
  background: var(--athkar-active-chip-bg);
  color: var(--athkar-active-chip-fg);
  border-color: transparent;
}

.settings-master-detail {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.settings-sidebar {
  display: none;
}

.settings-content-col {
  min-width: 0;
}

@media (min-width: 840px) {
  .mobile-cat-strip {
    display: none;
  }

  .settings-master-detail {
    grid-template-columns: 235px minmax(0, 1fr);
    align-items: start;
  }

  .settings-sidebar {
    display: block;
    position: sticky;
    top: 72px;
  }
}

.sidebar-card {
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--athkar-border);
  box-shadow: var(--athkar-shadow-sm);
  border-radius: 20px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sidebar-item {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  border-radius: 14px;
  padding: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  text-align: start;
  transition: background-color 0.16s ease, border-color 0.16s ease;
}

.sidebar-item:hover {
  background: var(--athkar-emerald-soft);
}

.sidebar-item:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.sidebar-item--active {
  background: var(--athkar-emerald-soft);
  border-color: var(--athkar-border-strong);
}

.sidebar-item-icon {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.sidebar-item--active .sidebar-item-icon {
  background: var(--athkar-active-chip-bg);
  color: var(--athkar-active-chip-fg);
}

.sidebar-item-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.sidebar-item-title {
  font-size: 0.82rem;
  font-weight: 700;
  line-height: 1.25;
}

.sidebar-item-sub {
  font-size: 0.7rem;
  color: rgba(var(--v-theme-on-surface), 0.65);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
