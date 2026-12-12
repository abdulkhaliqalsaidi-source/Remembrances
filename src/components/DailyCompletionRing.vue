<script setup>
import { computed } from 'vue';

const props = defineProps({
  morningPercent: { type: Number, default: 0 },
  eveningPercent: { type: Number, default: 0 },
  afterPrayerPercent: { type: Number, default: 0 },
  tasbihPercent: { type: Number, default: 0 },
});

const emit = defineEmits(['select-pillar']);

const overallPercent = computed(() =>
  Math.round(
    (Math.min(100, props.morningPercent) +
      Math.min(100, props.eveningPercent) +
      Math.min(100, props.afterPrayerPercent) +
      Math.min(100, props.tasbihPercent)) /
      4
  )
);

const rings = computed(() => [
  { key: 'morning', label: 'الصباح', r: 46, pct: props.morningPercent, color: '#6EE7B7' },
  { key: 'evening', label: 'المساء', r: 36.5, pct: props.eveningPercent, color: '#FCD34D' },
  { key: 'after_prayer', label: 'الصلاة', r: 27, pct: props.afterPrayerPercent, color: '#67E8F9' },
  { key: 'tasbih', label: 'المسبحة', r: 17.5, pct: props.tasbihPercent, color: '#FDBA74' },
]);

function dashArray(r) {
  return 2 * Math.PI * r;
}

function dashOffset(r, pct) {
  const clamped = Math.max(0, Math.min(100, pct));
  return dashArray(r) * (1 - clamped / 100);
}
</script>

<template>
  <div class="daily-ring-panel">
    <div class="ring-visual position-relative d-inline-flex align-center justify-center">
      <svg
        width="108"
        height="108"
        viewBox="0 0 108 108"
        aria-label="حلقة الإنجاز اليومي"
        class="daily-ring-svg"
        :class="{ 'daily-ring-svg--complete': overallPercent >= 100 }"
      >
        <g v-for="ring in rings" :key="ring.key">
          <circle
            cx="54"
            cy="54"
            :r="ring.r"
            fill="none"
            stroke="rgba(255, 255, 255, 0.12)"
            stroke-width="6"
          />
          <circle
            cx="54"
            cy="54"
            :r="ring.r"
            fill="none"
            :stroke="ring.color"
            stroke-width="6"
            stroke-linecap="round"
            :stroke-dasharray="dashArray(ring.r)"
            :stroke-dashoffset="dashOffset(ring.r, ring.pct)"
            transform="rotate(-90 54 54)"
            class="ring-arc"
          />
        </g>
      </svg>
      <div class="ring-center text-center">
        <v-icon v-if="overallPercent >= 100" icon="mdi-check" size="18" color="#FCD34D" />
        <span v-else class="ring-pct num-tabular">{{ overallPercent }}%</span>
      </div>
    </div>

    <div class="pillar-grid">
      <button
        v-for="ring in rings"
        :key="ring.key"
        type="button"
        class="pillar-pill"
        @click="emit('select-pillar', ring.key)"
      >
        <span class="pillar-dot" :style="{ backgroundColor: ring.color }" />
        <span class="pillar-name">{{ ring.label }}</span>
        <span class="pillar-val num-tabular">{{ Math.round(ring.pct) }}%</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.daily-ring-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 20px;
  background: rgba(0, 0, 0, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.daily-ring-svg {
  display: block;
}

.daily-ring-svg--complete {
  filter: drop-shadow(0 0 12px rgba(252, 211, 77, 0.5));
}

.ring-arc {
  transition: stroke-dashoffset var(--athkar-dur-nav) var(--athkar-ease);
}

.ring-center {
  position: absolute;
  pointer-events: none;
}

.ring-pct {
  font-size: 0.78rem;
  font-weight: 800;
  color: #ffffff;
}

.pillar-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
  width: 100%;
}

.pillar-pill {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  font-family: inherit;
  font-size: 0.65rem;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  cursor: pointer;
}

.pillar-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.pillar-name {
  flex: 1;
  text-align: start;
}

.pillar-val {
  opacity: 0.85;
}
</style>
