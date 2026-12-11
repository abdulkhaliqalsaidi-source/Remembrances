<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  stats: {
    type: Object,
    default: () => ({
      dailyActivity: {},
      currentStreak: 0,
      bestStreak: 0,
    }),
  },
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
    class="athkar-surface-card streak-bar pa-2 px-3 mb-3 cursor-pointer"
    color="surface"
    rounded="xl"
    @click="expanded = !expanded"
  >
    <div class="d-flex align-center justify-space-between ga-2">
      <div class="d-flex align-center ga-2">
        <span class="streak-flame-badge">
          <v-icon icon="mdi-fire" size="15" color="secondary" />
        </span>
        <span class="text-caption font-weight-bold text-primary num-tabular">
          سلسلة المواظبة: {{ stats.currentStreak || 0 }} يوم
        </span>
      </div>

      <div class="d-flex align-center ga-2">
        <!-- Compact 7-day dots -->
        <div class="d-flex align-center ga-1">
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
          <span>الأفضل: <strong class="text-secondary">{{ stats.bestStreak || 0 }} يوم</strong></span>
          <span>أذكار الأسبوع: <strong class="text-primary">{{ weeklyTotals.athkar }}</strong></span>
          <span>تسبيحات: <strong class="text-secondary">{{ weeklyTotals.tasbih }}</strong></span>
        </div>
      </div>
    </v-expand-transition>
  </v-card>
</template>

<style scoped>
.streak-bar {
  transition: border-color 0.2s ease, background-color 0.2s ease;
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
