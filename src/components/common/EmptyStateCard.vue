<script setup>
defineProps({
  icon: { type: String, default: 'mdi-book-open-page-variant-outline' },
  iconColor: { type: String, default: 'secondary' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
});
</script>

<template>
  <v-card class="athkar-surface-card pa-6 text-center" color="surface" rounded="xl">
    <v-avatar color="surface-variant" size="56" class="mb-3">
      <v-icon :icon="icon" size="26" :color="iconColor" />
    </v-avatar>
    <div class="text-subtitle-1 font-weight-bold mb-1">{{ title }}</div>
    <p v-if="description" class="text-caption text-medium-emphasis mb-3">
      {{ description }}
    </p>
    <slot />
  </v-card>
</template>
