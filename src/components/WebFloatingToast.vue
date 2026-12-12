<script setup>
import { computed } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';

const props = defineProps({
  payload: { type: Object, default: null },
  position: { type: String, default: 'bottom-right' },
});

const emit = defineEmits(['dismiss', 'action']);

const displayText = computed(
  () => props.payload?.thikr?.text || props.payload?.body || ''
);
</script>

<template>
  <v-slide-y-reverse-transition>
    <v-card
      v-if="payload"
      class="web-floating-toast pa-3"
      :class="`web-floating-toast--${position}`"
      color="surface"
      rounded="xl"
      elevation="8"
    >
      <div class="d-flex align-center justify-space-between mb-2">
        <div class="d-flex align-center ga-2">
          <IslamicOrnament variant="emblem" :size="20" />
          <span class="text-caption font-weight-bold text-primary">
            {{ payload.title || 'أذكار المسلم' }}
          </span>
        </div>
        <v-btn
          icon="mdi-close"
          size="x-small"
          variant="text"
          aria-label="إغلاق"
          @click="emit('dismiss')"
        />
      </div>
      <p class="athkar-text web-toast-text mb-3">
        {{ displayText }}
      </p>
      <div class="d-flex ga-2">
        <v-btn
          v-if="payload.thikr?.id"
          size="small"
          color="success"
          variant="flat"
          prepend-icon="mdi-check-all"
          class="flex-grow-1 font-weight-bold"
          @click="emit('action', 'read')"
        >
          قرأته
        </v-btn>
        <v-btn
          size="small"
          color="secondary"
          variant="tonal"
          append-icon="mdi-arrow-left"
          class="flex-grow-1 font-weight-bold"
          @click="emit('action', 'next')"
        >
          ذكر آخر
        </v-btn>
      </div>
    </v-card>
  </v-slide-y-reverse-transition>
</template>

<style scoped>
.web-floating-toast {
  position: fixed;
  width: min(400px, calc(100vw - 32px));
  z-index: 2000;
  border: 1.5px solid var(--athkar-gold-border) !important;
  box-shadow: var(--athkar-shadow-md) !important;
}

.web-floating-toast--bottom-right {
  right: 16px;
  bottom: 84px;
}

.web-floating-toast--bottom-left {
  left: 16px;
  bottom: 84px;
}

.web-floating-toast--top-right {
  right: 16px;
  top: 70px;
}

.web-floating-toast--top-left {
  left: 16px;
  top: 70px;
}

.web-toast-text {
  font-size: 1.04rem !important;
  line-height: 1.9 !important;
  max-height: 52vh;
  overflow-y: auto;
}
</style>
