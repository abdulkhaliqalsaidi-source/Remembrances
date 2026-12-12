<script setup>
import { computed, onUnmounted, ref } from 'vue';
import ArabicTextBlock from '@/components/common/ArabicTextBlock.vue';
import ProgressRingSvg from '@/components/common/ProgressRingSvg.vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  item: { type: Object, required: true },
  index: { type: Number, required: true },
  total: { type: Number, required: true },
  remaining: { type: Number, required: true },
  completed: { type: Boolean, default: false },
  favorite: { type: Boolean, default: false },
  categoryPercent: { type: Number, default: 0 },
  transitionName: { type: String, default: 'thikr-next' },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits([
  'decrement',
  'step',
  'reset',
  'copy',
  'toggle-favorite',
  'edit',
  'delete',
  'open-pure-mode',
  'open-list',
]);

const tapPulse = ref(false);
const copied = ref(false);
let pulseTimer = null;
let copyTimer = null;
let touchStartX = 0;
let touchStartY = 0;

const repeatTotal = computed(() => Math.max(1, Number(props.item.repeat) || 1));

const itemPercent = computed(() => {
  const done = Math.max(0, repeatTotal.value - Math.max(0, props.remaining));
  return Math.min(100, Math.round((done / repeatTotal.value) * 100));
});

const counterRingColor = computed(() =>
  props.completed ? 'rgb(var(--v-theme-success))' : 'rgb(var(--v-theme-secondary))'
);

function triggerPulse() {
  tapPulse.value = false;
  requestAnimationFrame(() => {
    tapPulse.value = true;
    clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => {
      tapPulse.value = false;
    }, 150);
  });
}

function handleTap() {
  if (props.completed) return;
  triggerPulse();
  emit('decrement', props.item);
}

function handleCopy() {
  copied.value = true;
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copied.value = false;
  }, 1500);
  emit('copy', props.item);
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

onUnmounted(() => {
  clearTimeout(pulseTimer);
  clearTimeout(copyTimer);
});
</script>

<template>
  <v-card
    class="athkar-surface-card focus-card"
    :class="{ 'focus-card--pulse': tapPulse }"
    color="surface"
    rounded="xl"
    @touchstart.passive="onTouchStart"
    @touchend.passive="onTouchEnd"
  >
    <!-- Category Linear Progress Strip -->
    <div class="focus-progress-track">
      <div
        class="focus-progress-fill"
        :style="{ width: `${categoryPercent}%` }"
      />
    </div>

    <div class="pa-4 pa-sm-5">
      <!-- Navigation & Mode Header -->
      <div class="d-flex align-center justify-space-between ga-2 mb-3">
        <div class="d-flex align-center ga-2 flex-wrap">
          <v-chip
            size="small"
            color="primary"
            variant="tonal"
            class="font-weight-bold num-tabular cursor-pointer"
            title="عرض قائمة الأذكار والانتقال السريع"
            @click="emit('open-list')"
          >
            ذكر {{ formatNumber(index + 1, { numeralStyle }) }} من {{ formatNumber(total, { numeralStyle }) }}
            <v-icon icon="mdi-chevron-down" size="14" end />
          </v-chip>

          <v-chip
            v-if="completed"
            size="small"
            color="success"
            variant="flat"
            prepend-icon="mdi-check"
          >
            مكتمل
          </v-chip>
        </div>

        <div class="d-flex align-center ga-1">
          <v-btn
            icon="mdi-book-open-page-variant-outline"
            size="small"
            variant="tonal"
            color="secondary"
            aria-label="وضع القراءة النقية"
            title="وضع القراءة النقية"
            @click="emit('open-pure-mode')"
          />
          <v-btn
            icon="mdi-chevron-right"
            size="small"
            variant="tonal"
            :disabled="index <= 0"
            aria-label="الذكر السابق"
            @click="emit('step', -1)"
          />
          <v-btn
            icon="mdi-chevron-left"
            size="small"
            variant="tonal"
            :disabled="index >= total - 1"
            aria-label="الذكر التالي"
            @click="emit('step', 1)"
          />
        </div>
      </div>

      <!-- Smooth Directional Transition Between Athkar -->
      <Transition :name="transitionName" mode="out-in">
        <div :key="item.id" class="thikr-transition-pane">
          <ArabicTextBlock
            :text="item.text"
            :muted="completed"
            large
            interactive
            class="mb-3"
            @tap="handleTap"
          />

          <div
            v-if="item.virtue"
            class="athkar-virtue focus-virtue pa-3 rounded-lg mb-4"
          >
            <div class="d-flex align-start ga-2">
              <v-icon
                icon="mdi-star-four-points-outline"
                size="16"
                color="secondary"
                class="mt-1 flex-shrink-0"
              />
              <span class="text-on-surface-variant">{{ item.virtue }}</span>
            </div>
          </div>
        </div>
      </Transition>

      <!-- Centerpiece Circular Tap Counter -->
      <div class="text-center mb-3">
        <div class="d-inline-flex position-relative align-center justify-center">
          <ProgressRingSvg
            :size="128"
            :stroke-width="7.5"
            :percent="itemPercent"
            :fill-color="counterRingColor"
          />
          <button
            type="button"
            class="focus-tap-btn"
            :class="{
              'focus-tap-btn--done': completed,
              'focus-tap-btn--pulse': tapPulse,
            }"
            :aria-label="completed ? 'مكتمل' : `العد المتبقي ${remaining}`"
            @click="handleTap"
          >
            <template v-if="completed">
              <v-icon icon="mdi-check" size="30" />
              <span class="text-caption font-weight-bold">تم</span>
            </template>
            <template v-else>
              <span class="focus-count-num num-tabular">
                {{ formatNumber(remaining, { numeralStyle }) }}
              </span>
              <span class="focus-count-sub num-tabular">
                من {{ formatNumber(repeatTotal, { numeralStyle }) }}
              </span>
            </template>
          </button>
        </div>
        <div class="text-caption text-medium-emphasis mt-2">
          اضغط على الذكر أو الدائرة للعدّ • السحب أو الأسهم للتنقل
        </div>
      </div>

      <v-divider class="mb-3" />

      <!-- Footer: Source & Item Actions -->
      <div class="d-flex align-center justify-space-between ga-2">
        <span class="athkar-source text-medium-emphasis flex-grow-1">
          {{ item.source }}
        </span>
        <div class="d-flex align-center ga-1">
          <v-btn
            v-if="item.isCustom"
            icon="mdi-pencil-outline"
            size="small"
            variant="text"
            color="primary"
            aria-label="تعديل الذكر"
            @click="emit('edit', item)"
          />
          <v-btn
            v-if="item.isCustom"
            icon="mdi-delete-outline"
            size="small"
            variant="text"
            color="error"
            aria-label="حذف الذكر"
            @click="emit('delete', item)"
          />
          <v-btn
            v-if="remaining < repeatTotal"
            icon="mdi-restart"
            size="small"
            variant="text"
            aria-label="إعادة عدّاد هذا الذكر"
            @click="emit('reset', item)"
          />
          <v-btn
            :icon="copied ? 'mdi-check' : 'mdi-content-copy'"
            size="small"
            variant="text"
            :color="copied ? 'success' : undefined"
            aria-label="نسخ الذكر"
            @click="handleCopy"
          />
          <v-btn
            :icon="favorite ? 'mdi-heart' : 'mdi-heart-outline'"
            size="small"
            variant="text"
            :color="favorite ? 'error' : 'medium-emphasis'"
            aria-label="المفضلة"
            @click="emit('toggle-favorite', item.id)"
          />
        </div>
      </div>
    </div>
  </v-card>
</template>

<style scoped>
.focus-card {
  position: relative;
  overflow: hidden;
  border-inline-start: 4px solid rgb(var(--v-theme-secondary)) !important;
  touch-action: pan-y;
  transition: transform 0.14s var(--athkar-ease);
}

.focus-card--pulse {
  transform: scale(0.994);
}

.focus-progress-track {
  height: 4px;
  width: 100%;
  background: var(--athkar-emerald-soft);
}

.focus-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-secondary)));
  transition: width 0.28s var(--athkar-ease);
}

.focus-virtue {
  background: var(--athkar-gold-soft);
  border-inline-start: 3px solid rgb(var(--v-theme-secondary));
}

.focus-tap-btn {
  position: absolute;
  appearance: none;
  border: 2px solid rgba(245, 216, 126, 0.48);
  width: 98px;
  height: 98px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 25%, #1f7a4d 0%, #0f4d2e 65%, #09341e 100%);
  color: #ffffff;
  font-family: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10px 24px rgba(10, 53, 31, 0.28), inset 0 2px 5px rgba(255, 245, 214, 0.25);
  transition: transform 0.12s var(--athkar-ease), box-shadow 0.2s ease;
}

.focus-tap-btn--pulse {
  transform: scale(0.92);
}

.focus-tap-btn--done {
  background: radial-gradient(circle at 30% 25%, #2ba05f 0%, #1a7a44 70%, #0f4d2e 100%);
}

.focus-count-num {
  font-size: 2.05rem;
  font-weight: 800;
  line-height: 1.05;
}

.focus-count-sub {
  font-size: 0.72rem;
  opacity: 0.85;
}

/* Directional transitions between athkar (RTL-aware) */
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
