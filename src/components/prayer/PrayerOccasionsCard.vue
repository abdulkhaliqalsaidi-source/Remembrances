<script setup>
import SectionCard from '@/components/common/SectionCard.vue';

defineProps({
  occasions: { type: Array, default: () => [] },
});
</script>

<template>
  <SectionCard
    v-if="occasions.length > 0"
    title="مناسبات وتذكيرات اليوم"
    icon="mdi-star-crescent"
    icon-color="secondary"
  >
    <div
      v-for="occ in occasions"
      :key="occ.key"
      class="occasion-row pa-2 px-3 rounded-lg mb-1"
    >
      <div class="d-flex align-center justify-space-between ga-2">
        <span class="text-caption font-weight-bold text-primary">{{ occ.title }}</span>
        <v-chip size="x-small" color="secondary" variant="tonal">{{ occ.badge }}</v-chip>
      </div>
      <div class="text-caption text-medium-emphasis mt-1">{{ occ.body }}</div>
    </div>
  </SectionCard>
</template>

<style scoped>
.occasion-row {
  background: var(--athkar-gold-soft);
  border-inline-start: 3px solid rgb(var(--v-theme-secondary));
}
</style>
