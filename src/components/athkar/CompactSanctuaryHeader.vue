<script setup>
import { computed, ref } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import DailyCompletionRing from '@/components/DailyCompletionRing.vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  atmosphere: { type: Object, required: true },
  hijriDate: { type: String, required: true },
  categoryLabel: { type: String, required: true },
  progress: { type: Object, required: true },
  morningPercent: { type: Number, default: 0 },
  eveningPercent: { type: Number, default: 0 },
  afterPrayerPercent: { type: Number, default: 0 },
  tasbihPercent: { type: Number, default: 0 },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['open-end-of-day', 'open-add-custom', 'select-pillar']);
const ringMenuOpen = ref(false);

const overallPercent = computed(() =>
  Math.round(
    (Math.min(100, props.morningPercent) +
      Math.min(100, props.eveningPercent) +
      Math.min(100, props.afterPrayerPercent) +
      Math.min(100, props.tasbihPercent)) /
      4
  )
);

const progressSummary = computed(() => {
  if (props.progress.total === 0) return 'لا توجد أذكار في هذا القسم حالياً';
  if (props.progress.isComplete) return 'أتممت أذكار هذا القسم بحمد الله ✓';
  const done = formatNumber(props.progress.completed, { numeralStyle: props.numeralStyle });
  const total = formatNumber(props.progress.total, { numeralStyle: props.numeralStyle });
  return `أنجزت ${done} من ${total}`;
});

function handlePillarSelect(key) {
  ringMenuOpen.value = false;
  emit('select-pillar', key);
}
</script>

<template>
  <v-card class="athkar-hero-card compact-sanctuary-card px-4 py-3 mb-3" rounded="xl">
    <IslamicOrnament variant="filigree" :size="96" class="compact-ornament" />

    <div class="d-flex align-center justify-space-between ga-3 position-relative flex-wrap">
      <!-- Right (Start in RTL): Category Focus + Compact Atmosphere & Hijri Date -->
      <div class="flex-grow-1 min-w-0">
        <div class="d-flex align-center flex-wrap ga-2 mb-1">
          <span class="hero-atmosphere-pill">{{ atmosphere.badge }}</span>
          <span class="text-caption opacity-80 text-truncate">{{ hijriDate }}</span>
        </div>

        <div class="d-flex align-baseline flex-wrap ga-2">
          <h1 class="text-h6 font-weight-bold line-height-tight mb-0">
            {{ categoryLabel }}
          </h1>
          <span class="text-caption opacity-85 num-tabular">
            {{ progressSummary }}
          </span>
        </div>
      </div>

      <!-- Left (End in RTL): Compact Daily Ring Trigger + Quick Actions -->
      <div class="d-flex align-center ga-1 flex-shrink-0">
        <v-menu
          v-model="ringMenuOpen"
          location="bottom end"
          :close-on-content-click="false"
        >
          <template #activator="{ props: ringProps }">
            <v-btn
              v-bind="ringProps"
              size="small"
              rounded="pill"
              variant="tonal"
              color="white"
              class="compact-ring-btn num-tabular"
              title="حلقة الإنجاز اليومي"
            >
              <v-icon icon="mdi-chart-donut" size="16" start color="#F5D87E" />
              {{ formatNumber(overallPercent, { numeralStyle }) }}%
            </v-btn>
          </template>

          <v-card class="athkar-hero-card pa-2" rounded="xl" width="248">
            <DailyCompletionRing
              :morning-percent="morningPercent"
              :evening-percent="eveningPercent"
              :after-prayer-percent="afterPrayerPercent"
              :tasbih-percent="tasbihPercent"
              @select-pillar="handlePillarSelect"
            />
          </v-card>
        </v-menu>

        <v-btn
          size="small"
          rounded="pill"
          class="hero-gold-pill font-weight-bold px-3"
          prepend-icon="mdi-share-variant-outline"
          @click="emit('open-end-of-day')"
        >
          ختم اليوم
        </v-btn>

        <v-btn
          icon="mdi-plus"
          size="small"
          rounded="pill"
          variant="tonal"
          color="white"
          aria-label="إضافة ذكر خاص"
          title="إضافة ذكر خاص"
          @click="emit('open-add-custom')"
        />
      </div>
    </div>
  </v-card>
</template>

<style scoped>
.compact-sanctuary-card {
  position: relative;
  overflow: hidden;
}

.compact-ornament {
  position: absolute;
  inset-inline-end: -22px;
  top: -22px;
  color: #f5d87e;
  opacity: 0.45;
}

.hero-atmosphere-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.66rem;
  font-weight: 700;
  background: rgba(245, 216, 126, 0.2);
  color: #f6dc8a;
  border: 1px solid rgba(245, 216, 126, 0.32);
}

.compact-ring-btn {
  background: rgba(255, 255, 255, 0.12) !important;
  border: 1px solid rgba(255, 255, 255, 0.2);
  font-weight: 700;
  font-size: 0.74rem;
}

.min-w-0 {
  min-width: 0;
}
</style>
