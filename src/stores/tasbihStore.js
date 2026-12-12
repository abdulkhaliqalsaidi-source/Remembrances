import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { getAthkarAPI } from '@/utils/bridge';

export const TASBIH_PHRASES = [
  'سبحان الله',
  'الحمد لله',
  'الله أكبر',
  'لا إله إلا الله',
  'أستغفر الله',
  'سبحان الله وبحمده',
  'لا حول ولا قوة إلا بالله',
  'اللهم صلِّ على نبينا محمد',
];

export function formatDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function pruneHistory(history, keepDays = 30, now = new Date()) {
  const out = {};
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - keepDays);
  const cutoffMs = cutoff.getTime();
  for (const [k, v] of Object.entries(history || {})) {
    const dt = new Date(`${k}T00:00:00`);
    if (!Number.isNaN(dt.getTime()) && dt.getTime() >= cutoffMs && Number(v) > 0) {
      out[k] = Number(v);
    }
  }
  return out;
}

export const useTasbihStore = defineStore('tasbih', () => {
  const currentCount = ref(0);
  const target = ref(33);
  const phrase = ref('سبحان الله');
  const cyclesCompleted = ref(0);
  const dailyHistory = ref({});
  const totalAllTime = ref(0);

  async function load() {
    const api = getAthkarAPI();
    if (!api) return;
    const saved = await api.getTasbih();
    if (saved) {
      target.value = Number(saved.target) > 0 ? Number(saved.target) : 33;
      const loadedCount = Number(saved.currentCount) || 0;
      currentCount.value = loadedCount >= target.value ? 0 : loadedCount;
      phrase.value = saved.phrase || 'سبحان الله';
      cyclesCompleted.value = Number(saved.cyclesCompleted) || 0;
      dailyHistory.value = saved.dailyHistory || {};
      totalAllTime.value = Number(saved.totalAllTime) || 0;
    }
  }

  async function persist() {
    const api = getAthkarAPI();
    if (!api) return;
    await api.saveTasbih({
      currentCount: currentCount.value,
      target: target.value,
      phrase: phrase.value,
      cyclesCompleted: cyclesCompleted.value,
      dailyHistory: { ...dailyHistory.value },
      totalAllTime: totalAllTime.value,
    });
  }

  const todayCount = computed(() => {
    const key = formatDateKey(new Date());
    return Number(dailyHistory.value[key]) || 0;
  });

  const last7Days = computed(() => {
    const days = [];
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('ar-SA', { weekday: 'short' });
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = formatDateKey(d);
      days.push({
        key,
        label: i === 0 ? 'اليوم' : formatter.format(d),
        count: Number(dailyHistory.value[key]) || 0,
      });
    }
    return days;
  });

  const weeklyTotal = computed(() =>
    last7Days.value.reduce((sum, day) => sum + day.count, 0)
  );

  const progressPercent = computed(() => {
    if (target.value <= 0) return 0;
    return Math.min(100, Math.round((currentCount.value / target.value) * 100));
  });

  async function increment(now = new Date()) {
    const todayKey = formatDateKey(now);
    const nextCount = currentCount.value + 1;
    const goalReached = nextCount >= target.value;

    totalAllTime.value += 1;
    if (goalReached) {
      cyclesCompleted.value += 1;
      currentCount.value = 0;
    } else {
      currentCount.value = nextCount;
    }

    const updatedHistory = pruneHistory(
      {
        ...dailyHistory.value,
        [todayKey]: (Number(dailyHistory.value[todayKey]) || 0) + 1,
      },
      30,
      now
    );
    dailyHistory.value = updatedHistory;
    await persist();

    return {
      count: nextCount,
      currentCount: currentCount.value,
      goalReached,
      cyclesCompleted: cyclesCompleted.value,
    };
  }

  async function resetCurrent() {
    currentCount.value = 0;
    await persist();
  }

  async function setTarget(newTarget) {
    const parsed = Number(newTarget);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    target.value = Math.min(100000, Math.floor(parsed));
    if (currentCount.value >= target.value) {
      currentCount.value = 0;
    }
    await persist();
  }

  async function setPhrase(newPhrase) {
    const trimmed = String(newPhrase || '').trim();
    if (!trimmed) return;
    phrase.value = trimmed;
    await persist();
  }

  return {
    currentCount,
    target,
    phrase,
    cyclesCompleted,
    dailyHistory,
    totalAllTime,
    todayCount,
    last7Days,
    weeklyTotal,
    progressPercent,
    load,
    increment,
    resetCurrent,
    setTarget,
    setPhrase,
  };
});
