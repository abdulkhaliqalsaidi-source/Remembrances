<script setup>
import { computed, ref } from 'vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  stats: {
    type: Object,
    default: () => ({
      dailyActivity: {},
      currentStreak: 0,
      bestStreak: 0,
    }),
  },
  numeralStyle: { type: String, default: 'latn' },
});

const expanded = ref(false);
const DAY_LABELS = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const last7Days = computed(() => {
  const activity = props.stats?.dailyActivity || {};
  const today = new Date();
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    const key = formatDateKey(dt);
    const entry = activity[key] || { athkarCompleted: 0, tasbihCount: 0 };
    const total = (entry.athkarCompleted || 0) + (entry.tasbihCount || 0);
    days.push({
      key,
      label: DAY_LABELS[dt.getDay()],
      isToday: i === 0,
      active: total > 0,
      athkarCompleted: entry.athkarCompleted || 0,
      tasbihCount: entry.tasbihCount || 0,
      total,
    });
  }
  return days;
});

const weeklyTotals = computed(() => {
  return last7Days.value.reduce(
    (acc, d) => {
      acc.athkar += d.athkarCompleted;
      acc.tasbih += d.tasbihCount;
      if (d.active) acc.activeDays += 1;
      return acc;
    },
    { athkar: 0, tasbih: 0, activeDays: 0 }
  );
});
</script>

<template>
  <v-card
    class="athkar-surface-card streak-bar px-3 py-2 cursor-pointer"
    color="surface"
    @click="expanded = !expanded"
  >
    <div class="streak-header-row">
      <div class="streak-label-group">
        <span class="streak-flame-badge flex-shrink-0">
          <v-icon icon="mdi-fire" size="15" color="secondary" />
        </span>
        <span class="streak-label text-caption font-weight-bold text-primary num-tabular">
          سلسلة المواظبة: {{ formatNumber(stats.currentStreak || 0, { numeralStyle }) }} يوم
        </span>
      </div>

      <div class="streak-dots-group flex-shrink-0">
        <!-- Compact 7-day dots -->
        <div class="d-flex align-center streak-dots">
          <span
            v-for="day in last7Days"
            :key="day.key"
            class="streak-dot"
            :class="{
              'streak-dot--active': day.active,
              'streak-dot--today': day.isToday,
            }"
            :title="`${day.label}: ${day.athkarCompleted} ذكر • ${day.tasbihCount} تسبيحة`"
          />
        </div>
        <v-icon
          :icon="expanded ? 'mdi-chevron-up' : 'mdi-chevron-down'"
          size="16"
          color="medium-emphasis"
        />
      </div>
    </div>

    <v-expand-transition>
      <div v-if="expanded" class="mt-3 pt-2 streak-details">
        <div class="d-flex align-center justify-space-between ga-1 mb-2">
          <div
            v-for="day in last7Days"
            :key="day.key"
            class="day-pill d-flex flex-column align-center flex-grow-1 py-1 rounded-lg"
            :class="{
              'day-pill--active': day.active,
              'day-pill--today': day.isToday,
            }"
          >
            <span class="day-label">{{ day.label }}</span>
            <v-icon
              :icon="day.active ? 'mdi-check-circle' : 'mdi-circle-outline'"
              size="14"
              :color="day.active ? 'primary' : 'medium-emphasis'"
              class="mt-1"
            />
          </div>
        </div>

        <div class="d-flex align-center justify-space-between text-caption text-medium-emphasis num-tabular">
          <span>الأفضل: <strong class="text-secondary">{{ formatNumber(stats.bestStreak || 0, { numeralStyle }) }} يوم</strong></span>
          <span>أذكار الأسبوع: <strong class="text-primary">{{ formatNumber(weeklyTotals.athkar, { numeralStyle }) }}</strong></span>
          <span>تسبيحات: <strong class="text-secondary">{{ formatNumber(weeklyTotals.tasbih, { numeralStyle }) }}</strong></span>
        </div>
      </div>
    </v-expand-transition>
  </v-card>
</template>

<style scoped>
.streak-bar {
  width: 100%;
  min-width: 0;
  border-radius: 16px !important;
  overflow: hidden;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.streak-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 26px;
}

.streak-label-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}

.streak-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.streak-dots-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.streak-dots {
  gap: 5px;
}

.streak-bar:hover {
  border-color: var(--athkar-gold-border) !important;
}

.streak-flame-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 8px;
  background: var(--athkar-gold-soft);
}

.streak-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--athkar-emerald-soft);
  border: 1px solid var(--athkar-border);
}

.streak-dot--active {
  background: rgb(var(--v-theme-primary));
  border-color: rgb(var(--v-theme-primary));
}

.streak-dot--today {
  box-shadow: 0 0 0 2px var(--athkar-gold-border);
}

.streak-details {
  border-top: 1px dashed var(--athkar-border);
}

.day-pill {
  background: var(--athkar-emerald-soft);
  border: 1px solid transparent;
}

.day-pill--active {
  border-color: var(--athkar-border-strong);
}

.day-pill--today {
  border-color: rgb(var(--v-theme-secondary));
}

.day-label {
  font-size: 0.65rem;
  font-weight: 600;
}
</style>
