<script setup>
import { computed } from 'vue';
import SectionCard from '@/components/common/SectionCard.vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  stats: {
    type: Object,
    default: () => ({ dailyActivity: {}, currentStreak: 0, bestStreak: 0 }),
  },
  numeralStyle: { type: String, default: 'latn' },
});

const DAY_SHORT = ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const last14Days = computed(() => {
  const activity = props.stats?.dailyActivity || {};
  const today = new Date();
  const days = [];
  for (let i = 13; i >= 0; i -= 1) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    const key = formatDateKey(dt);
    const entry = activity[key] || { athkarCompleted: 0, tasbihCount: 0 };
    const athkar = Number(entry.athkarCompleted) || 0;
    const tasbih = Number(entry.tasbihCount) || 0;
    const score = athkar * 3 + tasbih;
    let level = 0;
    if (score >= 40) level = 3;
    else if (score >= 12) level = 2;
    else if (score > 0) level = 1;

    days.push({
      key,
      dayShort: DAY_SHORT[dt.getDay()],
      isToday: i === 0,
      athkar,
      tasbih,
      level,
    });
  }
  return days;
});

const totals = computed(() => {
  return last14Days.value.reduce(
    (acc, d) => {
      acc.athkar += d.athkar;
      acc.tasbih += d.tasbih;
      if (d.level > 0) acc.activeDays += 1;
      return acc;
    },
    { athkar: 0, tasbih: 0, activeDays: 0 }
  );
});

const quietReflection = computed(() => {
  const streak = props.stats?.currentStreak || 0;
  if (streak >= 7) {
    return 'ثباتٌ هادئ مبارك — «أحبُّ الأعمال إلى الله أدومها وإن قلّ».';
  }
  if (streak >= 2) {
    return 'خطوةٌ متصلة في الذكر والطمأنينة — واصل على قدر استطاعتك برفق.';
  }
  if (totals.value.activeDays > 0) {
    return 'كل تسبيحة وذكرٍ يُكتب لك أثره — اجعل لنفسك ورداً يسيراً يومياً.';
  }
  return 'ابدأ بذكرٍ واحدٍ أو بضع تسبيحاتٍ هادئة ليتسجّل يومك الأول في السجل.';
});
</script>

<template>
  <SectionCard
    title="سجل العادات الهادئة"
    subtitle="متابعة لطيفة لمواظبتك دون ضغط أو صخب"
    icon="mdi-leaf"
    icon-color="success"
  >
    <template #actions>
      <v-chip size="x-small" color="secondary" variant="tonal" prepend-icon="mdi-fire" class="num-tabular font-weight-bold">
        {{ formatNumber(stats.currentStreak || 0, { numeralStyle }) }} يوم
      </v-chip>
    </template>

    <div class="habit-grid mb-4">
      <div
        v-for="day in last14Days"
        :key="day.key"
        class="habit-cell"
        :class="[
          `habit-cell--lv${day.level}`,
          { 'habit-cell--today': day.isToday },
        ]"
        :title="`${day.key}: ${day.athkar} ذكر • ${day.tasbih} تسبيحة`"
      >
        <span class="habit-cell-day">{{ day.dayShort }}</span>
      </div>
    </div>

    <v-row dense class="mb-3">
      <v-col cols="4">
        <v-sheet class="habit-stat pa-2 text-center rounded-xl" color="surface-variant">
          <div class="text-caption text-medium-emphasis">أيام نشطة</div>
          <div class="text-subtitle-2 font-weight-bold text-primary num-tabular">
            {{ formatNumber(totals.activeDays, { numeralStyle }) }} / {{ formatNumber(14, { numeralStyle }) }}
          </div>
        </v-sheet>
      </v-col>
      <v-col cols="4">
        <v-sheet class="habit-stat pa-2 text-center rounded-xl" color="surface-variant">
          <div class="text-caption text-medium-emphasis">أذكار الفترة</div>
          <div class="text-subtitle-2 font-weight-bold text-secondary num-tabular">
            {{ formatNumber(totals.athkar, { numeralStyle }) }}
          </div>
        </v-sheet>
      </v-col>
      <v-col cols="4">
        <v-sheet class="habit-stat pa-2 text-center rounded-xl" color="surface-variant">
          <div class="text-caption text-medium-emphasis">أطول سلسلة</div>
          <div class="text-subtitle-2 font-weight-bold text-high-emphasis num-tabular">
            {{ formatNumber(stats.bestStreak || 0, { numeralStyle }) }} يوم
          </div>
        </v-sheet>
      </v-col>
    </v-row>

    <div class="quiet-reflection pa-3 rounded-xl text-caption text-on-surface-variant">
      {{ quietReflection }}
    </div>
  </SectionCard>
</template>

<style scoped>
.habit-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
}

.habit-cell {
  height: 32px;
  border-radius: 10px;
  border: 1px solid var(--athkar-border);
  background: var(--athkar-emerald-soft);
  display: flex;
  align-items: center;
  justify-content: center;
}

.habit-cell--lv1 {
  background: rgba(26, 122, 68, 0.24);
  border-color: rgba(26, 122, 68, 0.34);
}

.habit-cell--lv2 {
  background: rgba(26, 122, 68, 0.52);
  border-color: rgba(26, 122, 68, 0.65);
  color: #ffffff;
}

.habit-cell--lv3 {
  background: linear-gradient(135deg, #0f4d2e 0%, #248a54 100%);
  border-color: transparent;
  color: #ffffff;
}

.habit-cell--today {
  box-shadow: 0 0 0 2px rgb(var(--v-theme-secondary));
}

.habit-cell-day {
  font-size: 0.66rem;
  font-weight: 700;
}

.habit-stat {
  border: 1px solid var(--athkar-border);
}

.quiet-reflection {
  background: var(--athkar-gold-soft);
  border: 1px solid var(--athkar-gold-border);
  line-height: 1.65;
}
</style>
