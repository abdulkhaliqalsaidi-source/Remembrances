<template>
  <v-card
    :id="`thikr-${item.id}`"
    class="thikr-card athkar-surface-card mb-3"
    :class="{
      'thikr-card--active': active && !completed,
      'thikr-card--done': completed,
    }"
    color="surface"
    rounded="xl"
    @click="handleCardTap"
  >
    <div class="pa-4 pb-3">
      <!-- Top metadata & action row -->
      <div class="d-flex align-center justify-space-between mb-3 ga-2">
        <div class="d-flex align-center ga-2">
          <span v-if="orderIndex" class="thikr-index-badge num-tabular">
            {{ orderIndex }}
          </span>
          <span
            v-if="completed"
            class="status-badge status-badge--done"
          >
            <v-icon icon="mdi-check-circle" size="13" />
            مكتمل بحمد الله
          </span>
          <span
            v-else
            class="status-badge"
            :class="{ 'status-badge--active': active }"
          >
            <span v-if="active" class="active-pulse-dot" />
            التكرار {{ item.repeat }}×
          </span>
        </div>

        <div class="d-flex align-center ga-1" @click.stop>
          <v-btn
            v-if="item.isCustom"
            icon="mdi-pencil-outline"
            size="x-small"
            variant="text"
            color="primary"
            aria-label="تعديل الذكر المخصّص"
            @click="$emit('edit', item)"
          />
          <v-btn
            v-if="item.isCustom"
            icon="mdi-delete-outline"
            size="x-small"
            variant="text"
            color="error"
            aria-label="حذف الذكر المخصّص"
            @click="$emit('delete', item)"
          />
          <v-btn
            v-if="remaining < item.repeat"
            icon="mdi-restart"
            size="x-small"
            variant="text"
            color="medium-emphasis"
            aria-label="إعادة عدّاد هذا الذكر"
            @click="$emit('reset', item)"
          />
          <v-btn
            :icon="copied ? 'mdi-check' : 'mdi-content-copy'"
            size="x-small"
            variant="text"
            :color="copied ? 'success' : 'medium-emphasis'"
            aria-label="نسخ الذكر"
            @click="handleCopyClick"
          />
          <v-btn
            :icon="favorite ? 'mdi-heart' : 'mdi-heart-outline'"
            size="x-small"
            variant="text"
            :color="favorite ? 'error' : 'medium-emphasis'"
            :aria-label="favorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'"
            @click="$emit('toggle-favorite', item.id)"
          />
        </div>
      </div>

      <!-- Calligraphic Manuscript Reading Box -->
      <div class="manuscript-box pa-3 px-4 rounded-xl mb-3">
        <p
          class="athkar-text mb-0"
          :class="completed ? 'text-medium-emphasis' : 'text-high-emphasis'"
        >
          {{ item.text }}
        </p>
      </div>

      <!-- Virtue callout -->
      <div
        v-if="item.virtue"
        class="athkar-virtue virtue-callout pa-2 px-3 rounded-lg mb-3"
      >
        <div class="d-flex align-start ga-2">
          <v-icon icon="mdi-star-four-points-outline" size="15" color="secondary" class="mt-1 flex-shrink-0" />
          <span class="text-on-surface-variant">{{ item.virtue }}</span>
        </div>
      </div>

      <!-- Source line -->
      <div v-if="item.source" class="athkar-source text-medium-emphasis mb-3 px-1">
        {{ item.source }}
      </div>

      <!-- Full-width Tactile Counter Bar (Thumb-friendly on mobile & dramatic on desktop) -->
      <button
        type="button"
        class="tactile-counter-bar"
        :class="{
          'tactile-counter-bar--done': completed,
          'tactile-counter-bar--pulse': pulseAnimating,
        }"
        @click.stop="handleCounterTap"
      >
        <span
          class="tactile-counter-fill"
          :style="{ width: `${progressPercent}%` }"
        />
        <span class="tactile-counter-content">
          <template v-if="completed">
            <v-icon icon="mdi-check-decagram" size="18" />
            <span>تم بحمد الله ({{ item.repeat }} / {{ item.repeat }})</span>
          </template>
          <template v-else>
            <span class="counter-action-label">اضغط للعدّ</span>
            <span class="counter-readout num-tabular">
              <strong>{{ remaining }}</strong>
              <span class="opacity-70"> / {{ item.repeat }}</span>
            </span>
          </template>
        </span>
      </button>
    </div>
  </v-card>
</template>

<script setup>
import { computed, onUnmounted, ref } from 'vue';

const props = defineProps({
  item: { type: Object, required: true },
  remaining: { type: Number, required: true },
  completed: { type: Boolean, default: false },
  favorite: { type: Boolean, default: false },
  active: { type: Boolean, default: false },
  orderIndex: { type: Number, default: null },
});

const emit = defineEmits(['decrement', 'reset', 'copy', 'toggle-favorite', 'activate', 'edit', 'delete']);

const copied = ref(false);
const pulseAnimating = ref(false);
let copyTimer = null;
let pulseTimer = null;

const progressPercent = computed(() => {
  const total = Math.max(1, Number(props.item.repeat) || 1);
  const done = Math.max(0, total - Math.max(0, props.remaining));
  return Math.min(100, Math.round((done / total) * 100));
});

function triggerPulse() {
  pulseAnimating.value = false;
  requestAnimationFrame(() => {
    pulseAnimating.value = true;
    clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => {
      pulseAnimating.value = false;
    }, 150);
  });
}

function handleCardTap() {
  if (typeof window !== 'undefined' && window.getSelection()?.toString()?.trim()) {
    return;
  }
  emit('activate', props.item.id);
  if (!props.completed) {
    triggerPulse();
    emit('decrement', props.item);
  }
}

function handleCounterTap() {
  emit('activate', props.item.id);
  if (!props.completed) {
    triggerPulse();
    emit('decrement', props.item);
  }
}

function handleCopyClick() {
  copied.value = true;
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copied.value = false;
  }, 1500);
  emit('copy', props.item);
}

onUnmounted(() => {
  clearTimeout(copyTimer);
  clearTimeout(pulseTimer);
});
</script>

<style scoped>
.thikr-card {
  position: relative;
  overflow: hidden;
  cursor: pointer;
  content-visibility: auto;
  contain-intrinsic-size: auto 240px;
}

.thikr-card--active {
  border-color: var(--athkar-border-strong) !important;
  border-inline-start: 4px solid rgb(var(--v-theme-secondary)) !important;
  box-shadow: var(--athkar-shadow-glow) !important;
}

.thikr-card--done {
  opacity: 0.88;
  border-color: rgba(26, 122, 68, 0.28) !important;
}

.thikr-index-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: 10px;
  font-size: 0.75rem;
  font-weight: 800;
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
  border: 1px solid var(--athkar-border);
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--athkar-gold-soft);
  color: rgb(var(--v-theme-secondary));
}

.status-badge--active {
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
}

.status-badge--done {
  background: rgba(26, 122, 68, 0.14);
  color: rgb(var(--v-theme-success));
}

.active-pulse-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  display: inline-block;
}

.manuscript-box {
  background: var(--athkar-emerald-soft);
  border: 1px solid var(--athkar-border);
}

.virtue-callout {
  background: var(--athkar-gold-soft);
  border-inline-start: 3px solid rgb(var(--v-theme-secondary));
}

.tactile-counter-bar {
  position: relative;
  overflow: hidden;
  appearance: none;
  width: 100%;
  min-height: 48px;
  border-radius: 14px;
  border: 1px solid var(--athkar-border-strong);
  background: linear-gradient(135deg, #0f4d2e 0%, #17663e 100%);
  color: #ffffff;
  font-family: inherit;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform var(--athkar-dur-tap) var(--athkar-ease);
}

.tactile-counter-bar--pulse {
  transform: scale(0.985);
}

.tactile-counter-bar--done {
  background: rgba(26, 122, 68, 0.14);
  border-color: rgba(26, 122, 68, 0.35);
  color: rgb(var(--v-theme-success));
}

.tactile-counter-fill {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  background: linear-gradient(90deg, rgba(245, 216, 126, 0.28), rgba(245, 216, 126, 0.12));
  transition: width 0.22s var(--athkar-ease);
  pointer-events: none;
}

.tactile-counter-bar--done .tactile-counter-fill {
  display: none;
}

.tactile-counter-content {
  position: relative;
  z-index: 1;
  width: 100%;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.85rem;
  font-weight: 700;
}

.tactile-counter-bar--done .tactile-counter-content {
  justify-content: center;
}

.counter-readout {
  font-size: 1rem;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
}
</style>
