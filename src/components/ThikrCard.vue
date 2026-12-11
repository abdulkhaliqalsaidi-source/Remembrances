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
        <div class="d-flex align-center ga-2 flex-wrap">
          <span v-if="orderIndex" class="thikr-index-badge num-tabular">
            {{ orderIndex }}
          </span>

          <v-chip
            v-if="completed"
            size="x-small"
            color="success"
            variant="tonal"
            prepend-icon="mdi-check-circle"
            class="font-weight-bold"
          >
            تم بحمد الله
          </v-chip>

          <v-chip
            v-else
            size="x-small"
            :color="active ? 'primary' : 'secondary'"
            variant="tonal"
            class="font-weight-bold num-tabular"
          >
            <template v-if="active">
              <span class="active-pulse-dot me-1" />
            </template>
            التكرار: {{ item.repeat }}
          </v-chip>
        </div>

        <div class="d-flex align-center ga-1" @click.stop>
          <v-btn
            v-if="item.isCustom"
            icon="mdi-pencil-outline"
            size="x-small"
            variant="text"
            color="primary"
            title="تعديل الذكر المخصّص"
            @click="$emit('edit', item)"
          />
          <v-btn
            v-if="item.isCustom"
            icon="mdi-delete-outline"
            size="x-small"
            variant="text"
            color="error"
            title="حذف الذكر المخصّص"
            @click="$emit('delete', item)"
          />
          <v-btn
            v-if="remaining < item.repeat"
            icon="mdi-restart"
            size="x-small"
            variant="text"
            color="medium-emphasis"
            title="إعادة عدّاد هذا الذكر"
            @click="$emit('reset', item)"
          />
          <v-btn
            :icon="copied ? 'mdi-check' : 'mdi-content-copy'"
            size="x-small"
            variant="text"
            :color="copied ? 'success' : 'medium-emphasis'"
            title="نسخ الذكر"
            @click="handleCopyClick"
          />
          <v-btn
            :icon="favorite ? 'mdi-heart' : 'mdi-heart-outline'"
            size="x-small"
            variant="text"
            :color="favorite ? 'error' : 'medium-emphasis'"
            :title="favorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'"
            @click="$emit('toggle-favorite', item.id)"
          />
        </div>
      </div>

      <!-- Arabic Thikr Text -->
      <p
        class="athkar-text mb-3"
        :class="completed ? 'text-medium-emphasis' : 'text-high-emphasis'"
      >
        {{ item.text }}
      </p>

      <!-- Virtue callout -->
      <div
        v-if="item.virtue"
        class="athkar-virtue virtue-callout pa-2 px-3 rounded-lg mb-3"
      >
        <div class="d-flex align-start ga-2">
          <v-icon icon="mdi-sparkles" size="15" color="secondary" class="mt-1 flex-shrink-0" />
          <span class="text-on-surface-variant">{{ item.virtue }}</span>
        </div>
      </div>

      <!-- Footer: Source & Interactive Counter -->
      <div class="d-flex align-center justify-space-between ga-3 pt-1">
        <span class="athkar-source text-medium-emphasis flex-grow-1">
          {{ item.source }}
        </span>

        <v-btn
          :color="completed ? 'success' : 'primary'"
          :variant="completed ? 'tonal' : 'flat'"
          rounded="pill"
          size="small"
          class="counter-btn font-weight-bold px-4"
          :class="{ 'counter-btn--pulse': pulseAnimating }"
          @click.stop="handleCounterTap"
        >
          <template v-if="completed">
            <v-icon icon="mdi-check-all" start size="16" />
            مكتمل
          </template>
          <template v-else>
            <span class="text-body-2 font-weight-bold">{{ remaining }}</span>
            <span class="mx-1 opacity-65 text-caption">/</span>
            <span class="opacity-80 text-caption">{{ item.repeat }}</span>
          </template>
        </v-btn>
      </div>
    </div>

    <!-- Bottom edge micro-progress bar -->
    <div class="card-progress-track">
      <div
        class="card-progress-fill"
        :class="{ 'card-progress-fill--done': completed }"
        :style="{ width: `${progressPercent}%` }"
      />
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
    }, 180);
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
}

.thikr-card:hover {
  border-color: var(--athkar-border-strong) !important;
}

.thikr-card:active {
  transform: scale(0.994);
}

.thikr-card--active {
  border-color: var(--athkar-border-strong) !important;
  border-inline-start: 4px solid rgb(var(--v-theme-secondary)) !important;
  box-shadow: var(--athkar-shadow-glow) !important;
}

.thikr-card--done {
  opacity: 0.86;
  border-color: rgba(26, 122, 68, 0.28) !important;
  background: linear-gradient(180deg, rgb(var(--v-theme-surface)) 0%, var(--athkar-emerald-soft) 100%) !important;
}

.thikr-index-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border-radius: 8px;
  font-size: 0.72rem;
  font-weight: 700;
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
}

.active-pulse-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
  display: inline-block;
}

.virtue-callout {
  background: var(--athkar-gold-soft);
  border-inline-start: 3px solid rgb(var(--v-theme-secondary));
}

.counter-btn {
  min-width: 96px;
  height: 38px !important;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 4px 12px rgba(15, 77, 46, 0.18);
  transition: transform 0.14s ease, box-shadow 0.2s ease;
}

.counter-btn--pulse {
  transform: scale(0.93);
}

.card-progress-track {
  height: 3px;
  width: 100%;
  background: var(--athkar-emerald-soft);
}

.card-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-secondary)));
  transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.card-progress-fill--done {
  background: rgb(var(--v-theme-success));
}
</style>
