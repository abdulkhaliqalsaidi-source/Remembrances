<script setup>
import { computed, ref } from 'vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  categories: { type: Array, required: true },
  selectedKey: { type: String, required: true },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['select']);

const allSheetOpen = ref(false);
const PRIMARY_KEYS = ['morning', 'evening', 'after_prayer', 'sleep', 'istighfar', 'custom', 'favorites', 'all'];

const stripCategories = computed(() => {
  const primaries = props.categories.filter((c) => PRIMARY_KEYS.includes(c.key));
  if (primaries.some((c) => c.key === props.selectedKey)) return primaries;
  const active = props.categories.find((c) => c.key === props.selectedKey);
  return active ? [active, ...primaries] : primaries;
});

function pickCategory(key) {
  emit('select', key);
  allSheetOpen.value = false;
}
</script>

<template>
  <div class="category-strip-wrap mb-3">
    <div class="category-strip-scroll" role="tablist" aria-label="تصنيفات الأذكار">
      <button
        v-for="cat in stripCategories"
        :key="cat.key"
        type="button"
        role="tab"
        :aria-selected="selectedKey === cat.key"
        class="cat-pill"
        :class="{
          'cat-pill--active': selectedKey === cat.key,
          'cat-pill--complete': cat.complete && selectedKey !== cat.key,
        }"
        @click="pickCategory(cat.key)"
      >
        <v-icon :icon="cat.icon" size="15" />
        <span class="cat-pill-label">{{ cat.label }}</span>
        <v-icon
          v-if="cat.complete"
          icon="mdi-check-circle"
          size="13"
          :color="selectedKey === cat.key ? undefined : 'success'"
        />
        <span v-else class="cat-pill-count num-tabular">
          {{ formatNumber(cat.count, { numeralStyle }) }}
        </span>
      </button>

      <button
        type="button"
        class="cat-pill cat-pill--more"
        aria-label="عرض كل التصنيفات"
        @click="allSheetOpen = true"
      >
        <v-icon icon="mdi-dots-grid" size="15" />
        <span class="cat-pill-label">المزيد</span>
      </button>
    </div>

    <v-dialog v-model="allSheetOpen" max-width="460">
      <v-card class="athkar-surface-card pa-4" color="surface" rounded="xl">
        <div class="d-flex align-center justify-space-between mb-3">
          <div class="d-flex align-center ga-2">
            <v-avatar color="surface-variant" size="32" rounded="lg">
              <v-icon icon="mdi-view-grid-outline" size="18" color="primary" />
            </v-avatar>
            <h3 class="text-subtitle-1 font-weight-bold text-primary">جميع تصنيفات الأذكار</h3>
          </div>
          <v-btn icon="mdi-close" size="x-small" variant="text" aria-label="إغلاق" @click="allSheetOpen = false" />
        </div>

        <div class="all-cats-grid">
          <button
            v-for="cat in categories"
            :key="cat.key"
            type="button"
            class="all-cat-tile"
            :class="{
              'all-cat-tile--active': selectedKey === cat.key,
              'all-cat-tile--complete': cat.complete,
            }"
            @click="pickCategory(cat.key)"
          >
            <div class="d-flex align-center justify-space-between w-100">
              <span class="all-cat-icon">
                <v-icon :icon="cat.icon" size="18" />
              </span>
              <v-icon
                v-if="cat.complete"
                icon="mdi-check-circle"
                size="15"
                :color="selectedKey === cat.key ? undefined : 'success'"
              />
              <span v-else class="text-caption font-weight-bold opacity-75 num-tabular">
                {{ formatNumber(cat.count, { numeralStyle }) }}
              </span>
            </div>
            <span class="text-caption font-weight-bold">{{ cat.label }}</span>
          </button>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
.category-strip-wrap {
  width: 100%;
}

.category-strip-scroll {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  padding: 2px 1px;
  scrollbar-width: none;
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
}

.category-strip-scroll::-webkit-scrollbar {
  display: none;
}

.cat-pill {
  appearance: none;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 13px;
  border-radius: 999px;
  border: 1px solid var(--athkar-border);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.25;
  cursor: pointer;
  box-shadow: var(--athkar-shadow-sm);
  transition: background-color 0.18s var(--athkar-ease), border-color 0.18s var(--athkar-ease), transform 0.12s ease;
}

.cat-pill:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.cat-pill:active {
  transform: scale(0.96);
}

.cat-pill--active {
  background: var(--athkar-active-chip-bg);
  color: var(--athkar-active-chip-fg);
  border-color: transparent;
}

.cat-pill--complete {
  border-color: rgba(26, 122, 68, 0.35);
}

.cat-pill--more {
  border-color: var(--athkar-border-strong);
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
}

.cat-pill-label {
  white-space: nowrap;
}

.cat-pill-count {
  font-size: 0.7rem;
  opacity: 0.75;
}

.all-cats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

@media (max-width: 440px) {
  .all-cats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.all-cat-tile {
  appearance: none;
  border: 1px solid var(--athkar-border);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
  font-family: inherit;
  border-radius: 14px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  cursor: pointer;
  text-align: start;
  transition: border-color 0.16s ease, transform 0.12s ease;
}

.all-cat-tile:active {
  transform: scale(0.97);
}

.all-cat-tile--active {
  background: var(--athkar-active-chip-bg);
  color: var(--athkar-active-chip-fg);
  border-color: transparent;
}

.all-cat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
}

.all-cat-tile--active .all-cat-icon {
  background: rgba(255, 255, 255, 0.18);
  color: inherit;
}
</style>
