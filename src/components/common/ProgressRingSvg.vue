<script setup>
import { computed } from 'vue';

const props = defineProps({
  size: { type: Number, default: 120 },
  strokeWidth: { type: Number, default: 7 },
  percent: { type: Number, default: 0 },
  trackColor: { type: String, default: 'var(--athkar-emerald-soft)' },
  fillColor: { type: String, default: 'rgb(var(--v-theme-secondary))' },
});

const center = computed(() => props.size / 2);
const radius = computed(() => Math.max(4, props.size / 2 - props.strokeWidth - 2));
const circumference = computed(() => 2 * Math.PI * radius.value);
const dashOffset = computed(() => {
  const clamped = Math.max(0, Math.min(100, props.percent));
  return circumference.value * (1 - clamped / 100);
});
</script>

<template>
  <svg
    class="progress-ring-svg"
    :width="size"
    :height="size"
    :viewBox="`0 0 ${size} ${size}`"
    aria-hidden="true"
  >
    <circle
      :cx="center"
      :cy="center"
      :r="radius"
      fill="none"
      :stroke="trackColor"
      :stroke-width="strokeWidth"
    />
    <circle
      :cx="center"
      :cy="center"
      :r="radius"
      fill="none"
      :stroke="fillColor"
      :stroke-width="strokeWidth"
      stroke-linecap="round"
      :stroke-dasharray="circumference"
      :stroke-dashoffset="dashOffset"
      :transform="`rotate(-90 ${center} ${center})`"
      class="progress-ring-arc"
    />
  </svg>
</template>

<style scoped>
.progress-ring-svg {
  display: block;
  pointer-events: none;
}

.progress-ring-arc {
  transition: stroke-dashoffset 0.25s var(--athkar-ease);
}
</style>
