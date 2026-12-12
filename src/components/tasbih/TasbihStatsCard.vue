<script setup>
import { computed } from 'vue';
import SectionCard from '@/components/common/SectionCard.vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  todayCount: { type: Number, default: 0 },
  weeklyTotal: { type: Number, default: 0 },
  totalAllTime: { type: Number, default: 0 },
  progressPercent: { type: Number, default: 0 },
  last7Days: { type: Array, default: () => [] },
  numeralStyle: { type: String, default: 'latn' },
});

const maxWeeklyCount = computed(() =>
  Math.max(1, ...props.last7Days.map((d) => d.count))
);

function getBarHeight(count) {
  if (count <= 0) return 8;
  return Math.max(14, Math.round((count / maxWeeklyCount.value) * 100));
}
</script>

<template>
  <SectionCard title="سجل التسبيحات" icon="mdi-chart-bar">
    <template #actions>
      <span class="text-caption text-medium-emphasis num-tabular">
        نسبة الدورة: {{ formatNumber(progressPercent, { numeralStyle }) }}%
      </span>
    </template>

    <v-row dense class="mb-4">
      <v-col cols="4">
        <v-sheet class="stat-tile pa-2 text-center rounded-xl" color="surface-variant">
          <div class="text-caption text-medium-emphasis">اليوم</div>
          <div class="text-subtitle-1 font-weight-bold text-primary num-tabular">
            {{ formatNumber(todayCount, { numeralStyle }) }}
          </div>
        </v-sheet>
      </v-col>
      <v-col cols="4">
        <v-sheet class="stat-tile pa-2 text-center rounded-xl" color="surface-variant">
          <div class="text-caption text-medium-emphasis">7 أيام</div>
          <div class="text-subtitle-1 font-weight-bold text-secondary num-tabular">
            {{ formatNumber(weeklyTotal, { numeralStyle }) }}
          </div>
        </v-sheet>
      </v-col>
      <v-col cols="4">
        <v-sheet class="stat-tile pa-2 text-center rounded-xl" color="surface-variant">
          <div class="text-caption text-medium-emphasis">الإجمالي</div>
          <div class="text-subtitle-1 font-weight-bold text-high-emphasis num-tabular">
            {{ formatNumber(totalAllTime, { numeralStyle }) }}
          </div>
        </v-sheet>
      </v-col>
    </v-row>

    <div class="weekly-bars d-flex align-end justify-space-between ga-2 pt-1">
      <div
        v-for="(day, idx) in last7Days"
        :key="day.key"
        class="bar-col d-flex flex-column align-center flex-grow-1"
      >
        <span class="bar-num text-caption text-medium-emphasis mb-1 num-tabular">
          {{ day.count > 0 ? formatNumber(day.count, { numeralStyle }) : '·' }}
        </span>
        <div class="bar-track">
          <div
            class="bar-fill"
            :class="{
              'bar-fill--today': idx === last7Days.length - 1,
              'bar-fill--empty': day.count === 0,
            }"
            :style="{ height: `${getBarHeight(day.count)}%` }"
          />
        </div>
        <span
          class="bar-label text-caption mt-1"
          :class="idx === last7Days.length - 1 ? 'font-weight-bold text-primary' : 'text-medium-emphasis'"
        >
          {{ day.label }}
        </span>
      </div>
    </div>
  </SectionCard>
</template>

<style scoped>
.stat-tile {
  border: 1px solid var(--athkar-border);
}

.weekly-bars {
  height: 118px;
}

.bar-col {
  height: 100%;
}

.bar-track {
  width: 18px;
  height: 70px;
  background: var(--athkar-emerald-soft);
  border-radius: 999px;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}

.bar-fill {
  width: 100%;
  background: rgb(var(--v-theme-primary));
  border-radius: 999px;
  transition: height 0.28s var(--athkar-ease);
}

.bar-fill--today {
  background: linear-gradient(180deg, rgb(var(--v-theme-secondary)), rgb(var(--v-theme-primary)));
}

.bar-fill--empty {
  opacity: 0.25;
}

.bar-num {
  font-size: 0.68rem;
  min-height: 16px;
}

.bar-label {
  font-size: 0.68rem;
}
</style>
