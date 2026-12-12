<script setup>
import { computed, onUnmounted, ref } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  phrase: { type: String, required: true },
  currentCount: { type: Number, default: 0 },
  target: { type: Number, default: 33 },
  cyclesCompleted: { type: Number, default: 0 },
  celebratingGoal: { type: Boolean, default: false },
  progressPercent: { type: Number, default: 0 },
  material: { type: String, default: 'jade' },
  isDarkTheme: { type: Boolean, default: false },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['tap', 'reset']);

const tapScaleActive = ref(false);
const rippleActive = ref(false);
let tapTimer = null;
let rippleTimer = null;

const BEAD_TOTAL = 24;
const ringCircumference = 2 * Math.PI * 86;

const isGoalReached = computed(() => props.celebratingGoal);
const displayCount = computed(() => (props.celebratingGoal ? props.target : props.currentCount));
const displayPercent = computed(() => (props.celebratingGoal ? 100 : props.progressPercent));
const remainingCount = computed(() =>
  props.celebratingGoal ? 0 : Math.max(0, props.target - props.currentCount)
);
const cycleNumber = computed(() => props.cyclesCompleted + 1);

const ringDashOffset = computed(() => {
  const pct = Math.min(100, Math.max(0, displayPercent.value));
  return ringCircumference * (1 - pct / 100);
});

const beadColors = computed(() => {
  if (props.material === 'wood') {
    return { active: '#C5854E', idle: 'rgba(165, 105, 63, 0.25)', arcStart: '#8C522B', arcEnd: '#D9A05B' };
  }
  if (props.material === 'pearl') {
    return { active: '#D4AF5A', idle: 'rgba(181, 131, 29, 0.22)', arcStart: '#A68B4C', arcEnd: '#E7D19A' };
  }
  return {
    active: props.isDarkTheme ? '#63D199' : '#1F7A4D',
    idle: 'var(--athkar-border-strong)',
    arcStart: props.isDarkTheme ? '#4EB883' : '#145333',
    arcEnd: props.isDarkTheme ? '#E2BD5D' : '#C4952B',
  };
});

const activeBeadCount = computed(() => {
  if (displayCount.value <= 0) return 0;
  const ratio = Math.min(1, displayPercent.value / 100);
  return Math.max(1, Math.round(ratio * BEAD_TOTAL));
});

const beadOrbit = computed(() => {
  const out = [];
  for (let i = 0; i < BEAD_TOTAL; i += 1) {
    const angle = ((i / BEAD_TOTAL) * 2 * Math.PI) - Math.PI / 2;
    const x = 112 + 102 * Math.cos(angle);
    const y = 112 + 102 * Math.sin(angle);
    out.push({
      index: i,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      lit: i < activeBeadCount.value,
      head: i === activeBeadCount.value - 1 && activeBeadCount.value > 0,
    });
  }
  return out;
});

function handleMedallionTap() {
  tapScaleActive.value = true;
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => {
    tapScaleActive.value = false;
  }, 120);

  rippleActive.value = false;
  requestAnimationFrame(() => {
    rippleActive.value = true;
    clearTimeout(rippleTimer);
    rippleTimer = setTimeout(() => {
      rippleActive.value = false;
    }, 420);
  });

  emit('tap');
}

onUnmounted(() => {
  clearTimeout(tapTimer);
  clearTimeout(rippleTimer);
});
</script>

<template>
  <v-card class="athkar-surface-card pa-4 text-center tasbih-stage" color="surface" rounded="xl">
    <IslamicOrnament variant="filigree" :size="112" class="stage-ornament text-secondary" />

    <div class="d-flex align-center justify-center ga-2 mb-2 position-relative">
      <v-chip size="x-small" color="secondary" variant="tonal" class="num-tabular font-weight-bold">
        الدورة {{ formatNumber(cycleNumber, { numeralStyle }) }}
      </v-chip>
      <v-chip
        v-if="cyclesCompleted > 0"
        size="x-small"
        color="success"
        variant="tonal"
        class="num-tabular font-weight-bold"
      >
        أُتمّت {{ formatNumber(cyclesCompleted, { numeralStyle }) }}
      </v-chip>
    </div>

    <div class="tasbih-phrase-box mb-3 position-relative">
      <p class="athkar-text tasbih-phrase text-primary font-weight-bold mb-0">
        {{ phrase }}
      </p>
    </div>

    <!-- Interactive Bead Ring + 3-Material Medallion -->
    <div class="d-flex justify-center my-2 position-relative">
      <div class="medallion-wrap d-inline-flex align-center justify-center position-relative">
        <span v-if="rippleActive" class="tap-ripple-ring" />

        <svg class="tasbih-ring-svg" width="224" height="224" viewBox="0 0 224 224" aria-hidden="true">
          <defs>
            <linearGradient id="tasbihArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" :stop-color="beadColors.arcStart" />
              <stop offset="100%" :stop-color="beadColors.arcEnd" />
            </linearGradient>
          </defs>

          <!-- Interactive 24-Bead Outer Orbit -->
          <circle
            v-for="bead in beadOrbit"
            :key="bead.index"
            :cx="bead.x"
            :cy="bead.y"
            :r="bead.head ? 4.3 : bead.lit ? 3.2 : 2.3"
            :fill="bead.lit ? beadColors.active : beadColors.idle"
            class="bead-node"
          />

          <!-- Progress Track -->
          <circle
            cx="112"
            cy="112"
            r="86"
            fill="none"
            stroke="var(--athkar-emerald-soft)"
            stroke-width="9"
          />

          <!-- Progress Arc -->
          <circle
            cx="112"
            cy="112"
            r="86"
            fill="none"
            :stroke="isGoalReached ? 'rgb(var(--v-theme-success))' : 'url(#tasbihArcGrad)'"
            stroke-width="9"
            stroke-linecap="round"
            :stroke-dasharray="ringCircumference"
            :stroke-dashoffset="ringDashOffset"
            transform="rotate(-90 112 112)"
            class="tasbih-ring-arc"
          />
        </svg>

        <button
          type="button"
          class="tasbih-medallion-btn"
          :class="[
            `tasbih-medallion--${material}`,
            {
              'tasbih-medallion-btn--done': isGoalReached,
              'tasbih-medallion-btn--tap': tapScaleActive,
            },
          ]"
          :aria-label="`التسبيح، العدد الحالي ${currentCount}`"
          @click="handleMedallionTap"
        >
          <span class="tasbih-count num-tabular">
            {{ formatNumber(displayCount, { numeralStyle }) }}
          </span>
          <span class="tasbih-target-sub num-tabular">
            من {{ formatNumber(target, { numeralStyle }) }}
          </span>
          <span class="tasbih-remaining-pill mt-1 num-tabular">
            <template v-if="isGoalReached">مكتمل ✓</template>
            <template v-else>متبقي {{ formatNumber(remainingCount, { numeralStyle }) }}</template>
          </span>
        </button>
      </div>
    </div>

    <!-- Goal Reached Banner + Controls -->
    <div class="mt-3 position-relative">
      <div
        v-if="isGoalReached"
        class="goal-banner pa-2 px-3 rounded-xl d-flex align-center justify-center ga-2 mb-2"
      >
        <span class="text-caption font-weight-bold text-success d-flex align-center ga-1">
          <v-icon icon="mdi-check-decagram" size="18" />
          ما شاء الله! بلغت الهدف ({{ formatNumber(target, { numeralStyle }) }}) — جاري بدء دورة جديدة
        </span>
      </div>

      <div class="d-flex align-center justify-space-between px-1">
        <span class="text-caption text-medium-emphasis">
          اضغط على الدائرة أو مفتاح <kbd class="kbd-hint">Space</kbd> للتسبيح
        </span>

        <v-btn
          size="small"
          variant="text"
          color="medium-emphasis"
          prepend-icon="mdi-refresh"
          :disabled="currentCount === 0"
          @click="emit('reset')"
        >
          تصفير
        </v-btn>
      </div>
    </div>
  </v-card>
</template>

<style scoped>
.tasbih-stage {
  position: relative;
  overflow: hidden;
}

.stage-ornament {
  position: absolute;
  top: -28px;
  inset-inline-start: -28px;
  opacity: 0.32;
}

.tasbih-phrase {
  font-size: calc(1.5rem * var(--athkar-font-scale));
  line-height: 1.85;
}

.medallion-wrap {
  width: 224px;
  height: 224px;
}

.tasbih-ring-svg {
  display: block;
}

.bead-node {
  transition: r 0.16s ease, fill 0.18s ease;
}

.tasbih-ring-arc {
  transition: stroke-dashoffset 0.25s var(--athkar-ease);
}

.tasbih-medallion-btn {
  position: absolute;
  appearance: none;
  width: 150px;
  height: 150px;
  border-radius: 50%;
  font-family: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  transition: transform 0.12s var(--athkar-ease), box-shadow 0.2s ease;
}

.tasbih-medallion--jade {
  background: radial-gradient(circle at 30% 25%, #1f7a4d 0%, #0f4d2e 65%, #09341e 100%);
  color: #ffffff;
  border: 2px solid rgba(245, 216, 126, 0.48);
  box-shadow: 0 14px 32px rgba(10, 53, 31, 0.34), inset 0 2px 6px rgba(255, 245, 214, 0.28);
}

.tasbih-medallion--wood {
  background:
    repeating-radial-gradient(circle at 30% 30%, rgba(255, 224, 185, 0.06) 0px, rgba(255, 224, 185, 0.06) 3px, transparent 3px, transparent 8px),
    radial-gradient(circle at 30% 25%, #8f5734 0%, #5c321b 66%, #381c0d 100%);
  color: #fff6ea;
  border: 2px solid rgba(232, 185, 118, 0.45);
  box-shadow: 0 14px 32px rgba(56, 28, 13, 0.38), inset 0 2px 6px rgba(255, 228, 192, 0.24);
}

.tasbih-medallion--pearl {
  background: radial-gradient(circle at 30% 24%, #ffffff 0%, #f1e9d8 58%, #dacbb0 100%);
  color: #203b2a;
  border: 2px solid rgba(181, 131, 29, 0.45);
  box-shadow: 0 14px 30px rgba(74, 58, 30, 0.2), inset 0 2px 8px rgba(255, 255, 255, 0.9);
}

.tasbih-medallion--pearl .tasbih-remaining-pill {
  background: rgba(15, 77, 46, 0.12);
  color: #0f4d2e;
}

.tasbih-medallion-btn--tap {
  transform: scale(0.93);
}

.tasbih-medallion-btn--done {
  box-shadow: 0 0 0 4px rgba(26, 122, 68, 0.28), 0 14px 34px rgba(26, 122, 68, 0.34);
}

.tasbih-count {
  font-size: 2.5rem;
  line-height: 1.05;
  font-weight: 800;
}

.tasbih-target-sub {
  font-size: 0.76rem;
  opacity: 0.85;
}

.tasbih-remaining-pill {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
}

.tap-ripple-ring {
  position: absolute;
  width: 150px;
  height: 150px;
  border-radius: 50%;
  border: 2px solid rgb(var(--v-theme-secondary));
  pointer-events: none;
  animation: tasbihRipple 0.42s ease-out forwards;
}

@keyframes tasbihRipple {
  0% {
    transform: scale(1);
    opacity: 0.65;
  }
  100% {
    transform: scale(1.38);
    opacity: 0;
  }
}

.goal-banner {
  background: var(--athkar-emerald-soft);
  border: 1px solid rgba(30, 126, 72, 0.25);
}

.kbd-hint {
  display: inline-block;
  padding: 1px 6px;
  font-size: 0.7rem;
  font-family: inherit;
  border-radius: 6px;
  border: 1px solid var(--athkar-border-strong);
  background: rgb(var(--v-theme-surface));
}
</style>
