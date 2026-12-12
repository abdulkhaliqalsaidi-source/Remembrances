<script setup>
import { computed } from 'vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  phrase: { type: String, required: true },
  currentCount: { type: Number, default: 0 },
  target: { type: Number, default: 33 },
  celebratingGoal: { type: Boolean, default: false },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['update:modelValue', 'tap']);

const isGoalReached = computed(() => props.celebratingGoal);
const displayCount = computed(() => (props.celebratingGoal ? props.target : props.currentCount));
const remainingCount = computed(() =>
  props.celebratingGoal ? 0 : Math.max(0, props.target - props.currentCount)
);
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    fullscreen
    transition="fade-transition"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="pocket-mode-screen d-flex flex-column align-center justify-center" @click="emit('tap')">
      <v-btn
        icon="mdi-close"
        variant="text"
        color="rgba(255,255,255,0.45)"
        class="pocket-close-btn"
        aria-label="الخروج من وضع الجيب"
        @click.stop="emit('update:modelValue', false)"
      />
      <div class="pocket-phrase athkar-text mb-4">{{ phrase }}</div>
      <div class="pocket-count num-tabular">{{ formatNumber(displayCount, { numeralStyle }) }}</div>
      <div class="pocket-sub num-tabular mt-2">
        {{
          isGoalReached
            ? 'بلغت الهدف ✓'
            : `المتبقي ${formatNumber(remainingCount, { numeralStyle })} من ${formatNumber(target, { numeralStyle })}`
        }}
      </div>
      <div class="pocket-hint mt-8">اضغط في أي مكان للتسبيح</div>
    </div>
  </v-dialog>
</template>

<style scoped>
.pocket-mode-screen {
  background: #000000;
  width: 100%;
  height: 100%;
  position: relative;
  user-select: none;
  cursor: pointer;
}

.pocket-close-btn {
  position: absolute;
  top: calc(16px + env(safe-area-inset-top, 0px));
  inset-inline-end: 16px;
}

.pocket-phrase {
  color: rgba(245, 216, 126, 0.72);
  font-size: 1.45rem;
}

.pocket-count {
  font-size: 6.2rem;
  font-weight: 700;
  line-height: 1;
  color: rgba(255, 255, 255, 0.9);
}

.pocket-sub {
  font-size: 0.9rem;
  color: rgba(82, 196, 138, 0.75);
}

.pocket-hint {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.3);
}
</style>
