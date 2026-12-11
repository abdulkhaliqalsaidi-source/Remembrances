<template>
  <div
    class="toast-shell pa-3"
    @mouseenter="pauseAutoClose"
    @mouseleave="resumeAutoClose"
  >
    <v-card class="toast-card" elevation="6" color="surface" rounded="xl">
      <!-- Top emerald-gold decorative strip -->
      <div class="toast-accent-bar" />

      <div class="pa-3 pb-2">
        <div class="d-flex align-center justify-space-between mb-2">
          <div class="d-flex align-center ga-2">
            <IslamicOrnament variant="emblem" :size="20" />
            <span class="text-caption font-weight-bold text-primary">
              {{ payload.title || 'أذكار المسلم' }}
            </span>
          </div>

          <div class="d-flex align-center ga-1">
            <v-chip
              v-if="payload.thikr?.repeat > 1"
              size="x-small"
              color="secondary"
              variant="tonal"
              class="font-weight-bold num-tabular"
            >
              {{ payload.thikr.repeat }}×
            </v-chip>
            <v-btn
              icon="mdi-open-in-new"
              size="x-small"
              variant="text"
              density="compact"
              title="فتح في التطبيق"
              @click="sendAction('open')"
            />
            <v-btn
              icon="mdi-close"
              size="x-small"
              variant="text"
              density="compact"
              title="إغلاق"
              @click="sendAction('close')"
            />
          </div>
        </div>

        <p
          class="athkar-text toast-text mb-3"
          title="اضغط لقراءة الذكر كاملاً في التطبيق"
          @click="sendAction('open')"
        >
          {{ displaySnippet }}
        </p>

        <div class="d-flex align-center justify-space-between ga-2">
          <v-btn
            v-if="payload.thikr?.id"
            size="small"
            color="success"
            variant="flat"
            prepend-icon="mdi-check-all"
            class="flex-grow-1 font-weight-bold"
            @click="sendAction('read')"
          >
            قرأته
          </v-btn>
          <v-btn
            v-else
            size="small"
            color="primary"
            variant="flat"
            prepend-icon="mdi-check"
            class="flex-grow-1 font-weight-bold"
            @click="sendAction('done')"
          >
            تم
          </v-btn>
          <v-btn
            size="small"
            color="secondary"
            variant="tonal"
            append-icon="mdi-arrow-left"
            class="flex-grow-1 font-weight-bold"
            @click="sendAction('next')"
          >
            ذكر آخر
          </v-btn>
        </div>
      </div>

      <!-- Auto-close progress bar -->
      <div class="toast-timer-track">
        <div
          class="toast-timer-fill"
          :style="{ width: `${progressPercent}%` }"
        />
      </div>
    </v-card>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import { getAthkarAPI } from '@/utils/bridge';

const DEFAULT_DURATION_MS = 15000;

const payload = ref({
  title: 'أذكار المسلم',
  body: '',
  thikr: null,
  category: 'all',
  toastConfig: { position: 'bottom-right', durationSeconds: 15 },
});

const durationMs = computed(() => {
  const secs = Number(payload.value?.toastConfig?.durationSeconds);
  const clamped = Number.isFinite(secs) ? Math.max(5, Math.min(60, secs)) : 15;
  return clamped * 1000;
});

const remainingMs = ref(DEFAULT_DURATION_MS);
const isHovering = ref(false);
let tickInterval = null;
let lastTickAt = Date.now();
let cleanup = null;

const displaySnippet = computed(() => {
  const txt = payload.value.thikr?.text || payload.value.body || '';
  return txt.length > 155 ? `${txt.slice(0, 155).trim()}…` : txt;
});

const progressPercent = computed(() =>
  Math.max(0, Math.min(100, Math.round((remainingMs.value / durationMs.value) * 100)))
);

function startAutoClose() {
  clearInterval(tickInterval);
  remainingMs.value = durationMs.value;
  lastTickAt = Date.now();
  tickInterval = setInterval(() => {
    const now = Date.now();
    if (!isHovering.value) {
      remainingMs.value = Math.max(0, remainingMs.value - (now - lastTickAt));
      if (remainingMs.value <= 0) {
        clearInterval(tickInterval);
        sendAction('close');
      }
    }
    lastTickAt = now;
  }, 100);
}

function pauseAutoClose() {
  isHovering.value = true;
}

function resumeAutoClose() {
  lastTickAt = Date.now();
  isHovering.value = false;
}

async function sendAction(action) {
  const api = getAthkarAPI();
  if (!api) return;
  await api.sendToastAction(action, {
    thikrId: payload.value.thikr?.id || null,
    category: payload.value.category || payload.value.thikr?.category || 'all',
  });
}

onMounted(async () => {
  document.documentElement.style.background = 'transparent';
  document.body.style.background = 'transparent';
  const api = getAthkarAPI();
  if (api) {
    cleanup = api.onToastPayload((data) => {
      if (data) {
        payload.value = data;
        startAutoClose();
      }
    });
    const initial = await api.getToastPayload();
    if (initial) {
      payload.value = initial;
    }
  }
  startAutoClose();
});

onUnmounted(() => {
  clearInterval(tickInterval);
  if (typeof cleanup === 'function') cleanup();
});
</script>

<style scoped>
.toast-shell {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
}

.toast-card {
  width: 100%;
  overflow: hidden;
  border: 1.5px solid var(--athkar-gold-border);
  box-shadow: 0 18px 42px rgba(8, 30, 18, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.65) !important;
}

.toast-accent-bar {
  height: 4px;
  width: 100%;
  background: linear-gradient(90deg, #0f4d2e 0%, #dfb249 50%, #0f4d2e 100%);
}

.toast-text {
  font-size: 1.02rem;
  line-height: 1.75;
  max-height: 86px;
  overflow: hidden;
  cursor: pointer;
}

.toast-timer-track {
  height: 3px;
  width: 100%;
  background: var(--athkar-emerald-soft);
}

.toast-timer-fill {
  height: 100%;
  background: rgb(var(--v-theme-secondary));
  transition: width 0.1s linear;
}
</style>
