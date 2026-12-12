<script setup>
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  icon: { type: String, default: '' },
  iconColor: { type: String, default: 'primary' },
});
</script>

<template>
  <v-card class="athkar-surface-card section-card pa-4" color="surface" rounded="xl">
    <div v-if="title || icon || $slots.actions" class="d-flex align-center justify-space-between ga-2 mb-3">
      <div class="d-flex align-center ga-2">
        <v-avatar v-if="icon" color="surface-variant" size="32" rounded="lg">
          <v-icon :icon="icon" size="18" :color="iconColor" />
        </v-avatar>
        <div>
          <h2 v-if="title" class="text-subtitle-1 font-weight-bold text-primary line-height-tight">
            {{ title }}
          </h2>
          <div v-if="subtitle" class="text-caption text-medium-emphasis">
            {{ subtitle }}
          </div>
        </div>
      </div>
      <slot name="actions" />
    </div>
    <slot />
  </v-card>
</template>

<style scoped>
.section-card {
  transition: border-color 0.2s var(--athkar-ease);
}
</style>
