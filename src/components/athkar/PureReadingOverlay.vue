<script setup>
import { computed, ref } from 'vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  item: { type: Object, default: null },
  index: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  remaining: { type: Number, default: 0 },
  completed: { type: Boolean, default: false },
  categoryLabel: { type: String, default: '' },
  transitionName: { type: String, default: 'thikr-next' },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['update:modelValue', 'decrement', 'step']);

const tapPulse = ref(false);
let touchStartX = 0;
let touchStartY = 0;

const repeatTotal = computed(() => Math.max(1, Number(props.item?.repeat) || 1));

const progressPercent = computed(() => {
  if (props.total <= 0) return 0;
  return Math.round(((props.index + 1) / props.total) * 100);
});

function close() {
  emit('update:modelValue', false);
}

function handleTap() {
  if (!props.item || props.completed) return;
  if (typeof window !== 'undefined' && window.getSelection()?.toString()?.trim()) return;
  tapPulse.value = true;
  setTimeout(() => {
    tapPulse.value = false;
  }, 140);
  emit('decrement', props.item);
}

function onTouchStart(e) {
  const touch = e.changedTouches?.[0];
  if (!touch) return;
  touchStartX = touch.clientX;
  touchStartY = touch.clientY;
}

function onTouchEnd(e) {
  const touch = e.changedTouches?.[0];
  if (!touch) return;
  const dx = touch.clientX - touchStartX;
  const dy = touch.clientY - touchStartY;
  if (Math.abs(dx) < 55 || Math.abs(dy) > Math.abs(dx) * 0.85) return;
  if (dx < 0) emit('step', 1);
  else emit('step', -1);
}
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    fullscreen
    transition="fade-transition"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div
      class="pure-reading-shell bg-background d-flex flex-column"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <!-- Subtle top reading line -->
      <div class="pure-top-track">
        <div class="pure-top-fill" :style="{ width: `${progressPercent}%` }" />
      </div>

      <!-- Quiet Minimal Top Bar -->
      <div class="pure-header d-flex align-center justify-space-between px-4 py-3">
        <div class="d-flex align-center ga-2">
          <span class="text-caption font-weight-bold text-primary">{{ categoryLabel }}</span>
          <span class="text-caption text-medium-emphasis num-tabular">
            {{ formatNumber(index + 1, { numeralStyle }) }} / {{ formatNumber(total, { numeralStyle }) }}
          </span>
        </div>
        <v-btn
          size="small"
          variant="tonal"
          color="primary"
          rounded="pill"
          prepend-icon="mdi-close"
          @click="close"
        >
          إنهاء القراءة النقية
        </v-btn>
      </div>

      <!-- Distraction-free Sacred Text Canvas -->
      <div class="pure-body flex-grow-1 d-flex align-center justify-center px-5 px-sm-8" @click="handleTap">
        <Transition :name="transitionName" mode="out-in">
          <div v-if="item" :key="item.id" class="pure-text-wrap text-center">
            <p class="athkar-text pure-text text-high-emphasis mb-4">
              {{ item.text }}
            </p>
            <p v-if="item.virtue" class="athkar-virtue text-medium-emphasis mb-0">
              {{ item.virtue }}
            </p>
          </div>
        </Transition>
      </div>

      <!-- Minimal Bottom Controls & Calm Counter -->
      <div class="pure-footer d-flex align-center justify-space-between px-5 py-4">
        <v-btn
          icon="mdi-chevron-right"
          variant="tonal"
          color="primary"
          :disabled="index <= 0"
          aria-label="الذكر السابق"
          @click="emit('step', -1)"
        />

        <button
          type="button"
          class="pure-counter-pill num-tabular"
          :class="{
            'pure-counter-pill--done': completed,
            'pure-counter-pill--pulse': tapPulse,
          }"
          @click="handleTap"
        >
          <template v-if="completed">
            <v-icon icon="mdi-check" size="18" />
            <span>مكتمل</span>
          </template>
          <template v-else>
            <span>{{ formatNumber(remaining, { numeralStyle }) }}</span>
            <span class="opacity-70">/ {{ formatNumber(repeatTotal, { numeralStyle }) }}</span>
          </template>
        </button>

        <v-btn
          icon="mdi-chevron-left"
          variant="tonal"
          color="primary"
          :disabled="index >= total - 1"
          aria-label="الذكر التالي"
          @click="emit('step', 1)"
        />
      </div>
    </div>
  </v-dialog>
</template>

<style scoped>
.pure-reading-shell {
  width: 100%;
  height: 100%;
  padding-top: env(safe-area-inset-top, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  touch-action: pan-y;
}

.pure-top-track {
  height: 3px;
  width: 100%;
  background: var(--athkar-emerald-soft);
}

.pure-top-fill {
  height: 100%;
  background: rgb(var(--v-theme-secondary));
  transition: width 0.25s var(--athkar-ease);
}

.pure-body {
  cursor: pointer;
  overflow-y: auto;
}

.pure-text-wrap {
  max-width: 680px;
  width: 100%;
}

.pure-text {
  font-size: calc(1.75rem * var(--athkar-font-scale));
  line-height: 2.35;
}

.pure-counter-pill {
  appearance: none;
  border: 1.5px solid var(--athkar-gold-border);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-primary));
  font-family: inherit;
  font-size: 1.15rem;
  font-weight: 800;
  padding: 10px 26px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  box-shadow: var(--athkar-shadow-sm);
  transition: transform 0.12s var(--athkar-ease), background-color 0.2s ease;
}

.pure-counter-pill--pulse {
  transform: scale(0.94);
}

.pure-counter-pill--done {
  background: rgb(var(--v-theme-success));
  color: rgb(var(--v-theme-on-success));
  border-color: transparent;
}

.thikr-next-enter-active,
.thikr-next-leave-active,
.thikr-prev-enter-active,
.thikr-prev-leave-active {
  transition: opacity 0.2s var(--athkar-ease), transform 0.22s var(--athkar-ease);
}

.thikr-next-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}

.thikr-next-leave-to {
  opacity: 0;
  transform: translateX(20px);
}

.thikr-prev-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.thikr-prev-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}
</style>
