<script setup>
import { computed } from 'vue';
import SectionCard from '@/components/common/SectionCard.vue';
import { formatHijriDate, formatNumber } from '@/utils/formatters';

const props = defineProps({
  settings: { type: Object, required: true },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['update']);

const THEME_OPTIONS = [
  {
    value: 'light',
    label: 'نهاري',
    bg: '#F5F1E6',
    card: '#FFFDF9',
    accent: '#0F4D2E',
    line: '#CBD6CE',
  },
  {
    value: 'sepia',
    label: 'الرق الورقي',
    bg: '#EFE4CE',
    card: '#FAF3E3',
    accent: '#8F5B14',
    line: '#D8C7A8',
  },
  {
    value: 'dark',
    label: 'ليلي زمردي',
    bg: '#07100C',
    card: '#0F1C16',
    accent: '#52C48A',
    line: '#233D2F',
  },
  {
    value: 'oled',
    label: 'OLED أسود',
    bg: '#000000',
    card: '#0A0D0B',
    accent: '#D4AF5A',
    line: '#1E2822',
  },
  {
    value: 'system',
    label: 'تلقائي',
    bg: 'linear-gradient(135deg, #F5F1E6 50%, #07100C 50%)',
    card: '#FFFFFF',
    accent: '#0F4D2E',
    line: '#B6C4BC',
  },
];

const previewHijri = computed(() =>
  formatHijriDate(new Date(), { includeWeekday: false, numeralStyle: props.numeralStyle })
);
</script>

<template>
  <SectionCard
    title="المظهر والقراءة"
    subtitle="تخصيص السمات، حجم الخط، الأرقام، والتفاعل الحسي"
    icon="mdi-palette-outline"
  >
    <!-- 4 Themes + Auto System Miniature UI Thumbnails -->
    <div class="mb-5">
      <div class="text-caption font-weight-bold text-medium-emphasis mb-2">سمة التطبيق</div>
      <div class="themes-grid">
        <button
          v-for="t in THEME_OPTIONS"
          :key="t.value"
          type="button"
          class="theme-tile"
          :class="{ 'theme-tile--active': settings.theme === t.value }"
          @click="emit('update', { theme: t.value })"
        >
          <div class="theme-thumb" :style="{ background: t.bg }">
            <div class="thumb-bar" :style="{ background: t.accent }" />
            <div class="thumb-card" :style="{ background: t.card }">
              <span class="thumb-line thumb-line--lg" :style="{ background: t.line }" />
              <span class="thumb-line thumb-line--sm" :style="{ background: t.accent }" />
            </div>
            <span v-if="settings.theme === t.value" class="thumb-check">
              <v-icon icon="mdi-check" size="11" color="on-primary" />
            </span>
          </div>
          <span class="theme-tile-label">{{ t.label }}</span>
        </button>
      </div>
    </div>

    <v-divider class="mb-4" />

    <!-- Font Scale & Numeral Format -->
    <div class="settings-rows">
      <div class="setting-row">
        <div class="setting-row-meta">
          <div class="setting-row-title">حجم خط الأذكار</div>
          <div class="setting-row-sub">اختر مستوى الوضوح المريح للعين</div>
        </div>
        <v-btn-toggle
          :model-value="settings.fontScale"
          mandatory
          color="primary"
          variant="outlined"
          density="compact"
          divided
          class="flex-shrink-0"
          @update:model-value="emit('update', { fontScale: Number($event) })"
        >
          <v-btn :value="1" size="x-small">صغير</v-btn>
          <v-btn :value="2" size="x-small">متوسط</v-btn>
          <v-btn :value="3" size="x-small">كبير</v-btn>
          <v-btn :value="4" size="x-small">كبير جداً</v-btn>
        </v-btn-toggle>
      </div>

      <v-divider />

      <div class="setting-row">
        <div class="setting-row-meta">
          <div class="setting-row-title">تنسيق الأرقام</div>
          <div class="setting-row-sub">يُطبَّق على العدّادات، المواقيت، والتواريخ</div>
        </div>
        <v-btn-toggle
          :model-value="settings.numeralStyle || 'latn'"
          mandatory
          color="primary"
          variant="outlined"
          density="compact"
          divided
          class="flex-shrink-0"
          @update:model-value="emit('update', { numeralStyle: $event })"
        >
          <v-btn value="latn" size="x-small">123</v-btn>
          <v-btn value="arab" size="x-small">١٢٣</v-btn>
        </v-btn-toggle>
      </div>
    </div>

    <!-- Live Manuscript Preview -->
    <div class="live-preview-surface pa-4 rounded-xl my-4">
      <div class="d-flex align-center justify-space-between mb-2">
        <span class="preview-badge">
          <v-icon icon="mdi-eye-outline" size="13" />
          معاينة حية
        </span>
        <span class="text-caption text-medium-emphasis num-tabular">
          {{ previewHijri }} • {{ formatNumber(33, { numeralStyle }) }}×
        </span>
      </div>
      <p class="athkar-text text-high-emphasis text-center mb-1">
        سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ
      </p>
      <p class="athkar-virtue text-medium-emphasis text-center mb-0">
        كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن.
      </p>
    </div>

    <!-- Flat Toggles -->
    <div class="settings-rows">
      <div class="setting-row">
        <div class="setting-row-meta">
          <div class="setting-row-title">الأجواء الزمنية التلقائية</div>
          <div class="setting-row-sub">تدرج لوني لطيف يواكب أوقات الفجر والصباح والمغرب والليل</div>
        </div>
        <v-switch
          :model-value="settings.dynamicTheme !== false"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="emit('update', { dynamicTheme: Boolean($event) })"
        />
      </div>

      <v-divider />

      <div class="setting-row">
        <div class="setting-row-meta">
          <div class="setting-row-title">الاهتزاز اللطيف عند العدّ</div>
          <div class="setting-row-sub">استجابة لمسية عند التسبيح وإتمام كل ذكر</div>
        </div>
        <v-switch
          :model-value="settings.hapticsEnabled !== false"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="emit('update', { hapticsEnabled: Boolean($event) })"
        />
      </div>

      <v-divider />

      <div class="setting-row">
        <div class="setting-row-meta">
          <div class="setting-row-title">وضع التباين العالي</div>
          <div class="setting-row-sub">تعزيز حدود العناصر لوضوح قراءة أعلى</div>
        </div>
        <v-switch
          :model-value="Boolean(settings.highContrast)"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="emit('update', { highContrast: Boolean($event) })"
        />
      </div>
    </div>
  </SectionCard>
</template>

<style scoped>
.themes-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 520px) {
  .themes-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.theme-tile {
  appearance: none;
  border: 1.5px solid var(--athkar-border);
  background: transparent;
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  border-radius: 14px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.12s ease;
}

.theme-tile:hover {
  border-color: var(--athkar-border-strong);
}

.theme-tile:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.theme-tile--active {
  border-color: rgb(var(--v-theme-primary));
  background: var(--athkar-emerald-soft);
}

.theme-thumb {
  position: relative;
  width: 100%;
  height: 46px;
  border-radius: 9px;
  border: 1px solid rgba(128, 128, 128, 0.24);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: hidden;
}

.thumb-bar {
  width: 45%;
  height: 4px;
  border-radius: 99px;
}

.thumb-card {
  flex: 1;
  border-radius: 5px;
  padding: 4px 5px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
}

.thumb-line {
  height: 3px;
  border-radius: 99px;
}

.thumb-line--lg {
  width: 85%;
}

.thumb-line--sm {
  width: 40%;
}

.thumb-check {
  position: absolute;
  inset-inline-end: 4px;
  top: 4px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  display: flex;
  align-items: center;
  justify-content: center;
}

.theme-tile-label {
  font-size: 0.72rem;
  font-weight: 700;
}

.settings-rows {
  display: flex;
  flex-direction: column;
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 0;
  flex-wrap: wrap;
}

.setting-row-meta {
  flex: 1;
  min-width: 180px;
}

.setting-row-title {
  font-size: 0.875rem;
  font-weight: 700;
  color: rgb(var(--v-theme-on-surface));
}

.setting-row-sub {
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), 0.68);
  margin-top: 2px;
}

.live-preview-surface {
  background: var(--athkar-emerald-soft);
  border: 1px solid var(--athkar-border);
}

.preview-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.72rem;
  font-weight: 700;
  color: rgb(var(--v-theme-primary));
}
</style>
