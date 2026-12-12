<script setup>
import { formatNumber } from '@/utils/formatters';

defineProps({
  modelValue: { type: Boolean, default: false },
  items: { type: Array, default: () => [] },
  activeId: { type: String, default: null },
  categoryLabel: { type: String, default: '' },
  isCompletedFn: { type: Function, required: true },
  getRemainingFn: { type: Function, required: true },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['update:modelValue', 'select']);

function pick(id) {
  emit('select', id);
  emit('update:modelValue', false);
}
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    max-width="520"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card class="athkar-surface-card pa-4" color="surface" rounded="xl">
      <div class="d-flex align-center justify-space-between mb-3">
        <div class="d-flex align-center ga-2">
          <v-avatar color="surface-variant" size="32" rounded="lg">
            <v-icon icon="mdi-format-list-bulleted" size="18" color="primary" />
          </v-avatar>
          <div>
            <h3 class="text-subtitle-1 font-weight-bold text-primary line-height-tight">
              قائمة {{ categoryLabel }}
            </h3>
            <div class="text-caption text-medium-emphasis num-tabular">
              {{ formatNumber(items.length, { numeralStyle }) }} ذكر
            </div>
          </div>
        </div>
        <v-btn icon="mdi-close" size="x-small" variant="text" aria-label="إغلاق" @click="emit('update:modelValue', false)" />
      </div>

      <div class="jump-list-scroll">
        <button
          v-for="(item, idx) in items"
          :key="item.id"
          type="button"
          class="jump-row"
          :class="{
            'jump-row--active': item.id === activeId,
            'jump-row--done': isCompletedFn(item.id),
          }"
          @click="pick(item.id)"
        >
          <span class="jump-index num-tabular">
            {{ formatNumber(idx + 1, { numeralStyle }) }}
          </span>
          <span class="jump-text flex-grow-1 text-truncate">{{ item.text }}</span>
          <v-icon
            v-if="isCompletedFn(item.id)"
            icon="mdi-check-circle"
            size="16"
            color="success"
          />
          <span v-else class="text-caption font-weight-bold text-secondary num-tabular">
            {{ formatNumber(getRemainingFn(item), { numeralStyle }) }}×
          </span>
        </button>
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.jump-list-scroll {
  max-height: 58vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.jump-row {
  appearance: none;
  border: 1px solid var(--athkar-border);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  border-radius: 12px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  text-align: start;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.jump-row--active {
  border-color: rgb(var(--v-theme-primary));
  background: var(--athkar-emerald-soft);
}

.jump-row--done {
  opacity: 0.7;
}

.jump-index {
  width: 24px;
  height: 24px;
  border-radius: 8px;
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
  font-size: 0.72rem;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.jump-text {
  font-family: var(--athkar-arabic-font);
  font-size: 1rem;
  min-width: 0;
}
</style>
