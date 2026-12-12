<script setup>
import { formatNumber } from '@/utils/formatters';

defineProps({
  phrase: { type: String, required: true },
  phraseOptions: { type: Array, required: true },
  target: { type: Number, required: true },
  targetPresets: { type: Array, required: true },
  material: { type: String, default: 'jade' },
  soundEnabled: { type: Boolean, default: true },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits([
  'update:phrase',
  'update:target',
  'update:material',
  'open-custom-phrase',
  'open-custom-target',
  'toggle-sound',
  'open-pocket-mode',
]);

const MATERIALS = [
  { key: 'jade', label: 'عقيق زمردي', dotClass: 'mat-dot--jade' },
  { key: 'wood', label: 'خشب العود', dotClass: 'mat-dot--wood' },
  { key: 'pearl', label: 'صدف لؤلؤي', dotClass: 'mat-dot--pearl' },
];

const QUICK_PHRASES = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'أستغفر الله'];
</script>

<template>
  <v-card class="athkar-surface-card pa-4" color="surface" rounded="xl">
    <!-- Phrase Selector + Quick Utility Icons -->
    <div class="d-flex align-center ga-2 mb-2">
      <v-select
        :model-value="phrase"
        :items="phraseOptions"
        label="الذكر المختار"
        density="compact"
        variant="outlined"
        hide-details
        class="flex-grow-1"
        @update:model-value="emit('update:phrase', $event)"
      />
      <v-btn
        icon="mdi-pencil-outline"
        size="small"
        variant="tonal"
        color="primary"
        title="كتابة ذكر مخصص"
        aria-label="كتابة ذكر مخصص"
        @click="emit('open-custom-phrase')"
      />
      <v-btn
        :icon="soundEnabled ? 'mdi-volume-high' : 'mdi-volume-off'"
        size="small"
        variant="tonal"
        :color="soundEnabled ? 'secondary' : 'medium-emphasis'"
        title="صوت بلوغ الهدف"
        aria-label="تبديل صوت بلوغ الهدف"
        @click="emit('toggle-sound')"
      />
      <v-btn
        icon="mdi-cellphone-off"
        size="small"
        variant="tonal"
        color="primary"
        title="وضع الجيب (شاشة سوداء لتوفير البطارية)"
        aria-label="تفعيل وضع الجيب"
        @click="emit('open-pocket-mode')"
      />
    </div>

    <!-- Quick Phrase Pills -->
    <div class="d-flex align-center ga-1 flex-wrap mb-3">
      <v-chip
        v-for="qp in QUICK_PHRASES"
        :key="qp"
        size="x-small"
        :color="phrase === qp ? 'primary' : 'default'"
        :variant="phrase === qp ? 'flat' : 'tonal'"
        class="font-weight-medium"
        @click="emit('update:phrase', qp)"
      >
        {{ qp }}
      </v-chip>
    </div>

    <!-- Target Presets -->
    <div class="d-flex align-center justify-space-between flex-wrap ga-2 mb-3">
      <span class="text-caption font-weight-bold text-medium-emphasis">هدف الدورة:</span>
      <div class="d-flex align-center ga-1 flex-wrap">
        <v-chip
          v-for="preset in targetPresets"
          :key="preset"
          size="small"
          :color="target === preset ? 'primary' : 'default'"
          :variant="target === preset ? 'flat' : 'tonal'"
          class="num-tabular font-weight-bold"
          @click="emit('update:target', preset)"
        >
          {{ formatNumber(preset, { numeralStyle }) }}
        </v-chip>
        <v-chip
          size="small"
          :color="!targetPresets.includes(target) ? 'primary' : 'default'"
          :variant="!targetPresets.includes(target) ? 'flat' : 'tonal'"
          prepend-icon="mdi-tune"
          class="num-tabular font-weight-bold"
          @click="emit('open-custom-target')"
        >
          {{ !targetPresets.includes(target) ? formatNumber(target, { numeralStyle }) : 'مخصص' }}
        </v-chip>
      </div>
    </div>

    <!-- 3 Interactive Bead Materials Picker -->
    <div class="d-flex align-center justify-space-between flex-wrap ga-2 pt-2 material-row">
      <span class="text-caption font-weight-bold text-medium-emphasis">خامة المسبحة:</span>
      <div class="d-flex align-center ga-1 flex-wrap">
        <button
          v-for="mat in MATERIALS"
          :key="mat.key"
          type="button"
          class="mat-pill"
          :class="{ 'mat-pill--active': material === mat.key }"
          @click="emit('update:material', mat.key)"
        >
          <span class="mat-dot" :class="mat.dotClass" />
          <span>{{ mat.label }}</span>
        </button>
      </div>
    </div>
  </v-card>
</template>

<style scoped>
.material-row {
  border-top: 1px dashed var(--athkar-border);
}

.mat-pill {
  appearance: none;
  border: 1px solid var(--athkar-border);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.mat-pill--active {
  border-color: rgb(var(--v-theme-primary));
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
}

.mat-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.22);
}

.mat-dot--jade {
  background: radial-gradient(circle at 35% 30%, #44b57b, #0f4d2e);
}

.mat-dot--wood {
  background: radial-gradient(circle at 35% 30%, #a5693f, #4c2a17);
}

.mat-dot--pearl {
  background: radial-gradient(circle at 35% 30%, #ffffff, #d9cdb7);
}
</style>
