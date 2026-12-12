<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import { useAppStore } from '@/stores/appStore';
import { formatNumber } from '@/utils/formatters';
import { getAthkarAPI } from '@/utils/bridge';

const DEFAULT_DURATION_MS = 15000;
const appStore = useAppStore();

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
const isReady = ref(false);
const isRevealed = ref(false);
const isClosing = ref(false);
const copied = ref(false);
let tickInterval = null;
let lastTickAt = Date.now();
let cleanup = null;
let revealCleanup = null;
let revealFallbackTimer = null;
let closeTimer = null;
let copyTimer = null;
let domPatched = false;
let revealPending = false;

const isTopPosition = computed(() =>
  String(payload.value?.toastConfig?.position || '').startsWith('top-')
);

const displaySnippet = computed(() => {
  return payload.value.thikr?.text || payload.value.body || '';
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

function triggerRevealAnimation() {
  if (!domPatched) {
    revealPending = true;
    return;
  }
  revealPending = false;
  if (revealFallbackTimer) {
    clearTimeout(revealFallbackTimer);
    revealFallbackTimer = null;
  }
  isClosing.value = false;
  if (isRevealed.value) return;
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      isRevealed.value = true;
    });
  } else {
    isRevealed.value = true;
  }
  startAutoClose();
}

async function copyText() {
  const txt = displaySnippet.value;
  if (!txt) return;
  try {
    await navigator.clipboard.writeText(txt);
    copied.value = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copied.value = false;
    }, 1400);
  } catch {
    // Ignore clipboard restrictions
  }
}

async function sendAction(action) {
  const api = getAthkarAPI();
  if (!api) return;
  const reqPayload = {
    thikrId: payload.value.thikr?.id || null,
    category: payload.value.category || payload.value.thikr?.category || 'all',
  };
  if (action === 'close' || action === 'done' || action === 'read') {
    if (isClosing.value) return;
    isClosing.value = true;
    clearInterval(tickInterval);
    clearTimeout(closeTimer);
    closeTimer = setTimeout(async () => {
      await api.sendToastAction(action, reqPayload);
    }, 160);
    return;
  }
  clearTimeout(closeTimer);
  isClosing.value = false;
  await api.sendToastAction(action, reqPayload);
}

onMounted(async () => {
  document.documentElement.style.background = 'transparent';
  document.body.style.background = 'transparent';
  const api = getAthkarAPI();
  if (api) {
    cleanup = api.onToastPayload((data) => {
      if (data) {
        clearTimeout(closeTimer);
        payload.value = data;
        isClosing.value = false;
        isReady.value = true;
        if (isRevealed.value) {
          startAutoClose();
        }
      }
    });
    if (api.onToastReveal) {
      revealCleanup = api.onToastReveal(() => {
        triggerRevealAnimation();
      });
    }
    const initial = await api.getToastPayload();
    if (initial) {
      payload.value = initial;
    }
  }
  isReady.value = true;
  await nextTick();
  domPatched = true;
  if (revealPending) {
    triggerRevealAnimation();
  } else if (api?.notifyToastReady) {
    revealFallbackTimer = setTimeout(triggerRevealAnimation, 650);
    await api.notifyToastReady();
  } else {
    triggerRevealAnimation();
  }
});

onUnmounted(() => {
  clearInterval(tickInterval);
  clearTimeout(revealFallbackTimer);
  clearTimeout(closeTimer);
  clearTimeout(copyTimer);
  if (typeof cleanup === 'function') cleanup();
  if (typeof revealCleanup === 'function') revealCleanup();
});
</script>

<template>
  <div
    class="toast-shell pa-3"
    @mouseenter="pauseAutoClose"
    @mouseleave="resumeAutoClose"
  >
    <v-card
      v-if="isReady"
      class="toast-card"
      :class="{
        'toast-card--top': isTopPosition,
        'toast-card--visible': isRevealed && !isClosing,
        'toast-card--closing': isClosing,
      }"
      elevation="6"
      color="surface"
      rounded="xl"
    >
      <div class="toast-accent-bar" />

      <div class="pa-3 pb-2">
        <div class="d-flex align-center justify-space-between mb-2 ga-1">
          <div class="d-flex align-center ga-2 min-w-0">
            <IslamicOrnament variant="emblem" :size="20" />
            <span class="text-caption font-weight-bold text-primary text-truncate">
              {{ payload.title || 'أذكار المسلم' }}
            </span>
            <v-chip
              v-if="isHovering"
              size="x-small"
              color="secondary"
              variant="tonal"
              class="pause-badge"
            >
              مُثبّت
            </v-chip>
          </div>

          <div class="d-flex align-center ga-1 flex-shrink-0">
            <v-chip
              v-if="payload.thikr?.repeat > 1"
              size="x-small"
              color="secondary"
              variant="tonal"
              class="font-weight-bold num-tabular"
            >
              {{ formatNumber(payload.thikr.repeat, { numeralStyle: appStore.numeralStyle }) }}×
            </v-chip>
            <v-btn
              :icon="copied ? 'mdi-check' : 'mdi-content-copy'"
              size="x-small"
              variant="text"
              density="compact"
              :color="copied ? 'success' : undefined"
              title="نسخ الذكر"
              aria-label="نسخ الذكر"
              @click="copyText"
            />
            <v-btn
              icon="mdi-open-in-new"
              size="x-small"
              variant="text"
              density="compact"
              title="فتح في التطبيق"
              aria-label="فتح في التطبيق"
              @click="sendAction('open')"
            />
            <v-btn
              icon="mdi-close"
              size="x-small"
              variant="text"
              density="compact"
              title="إغلاق"
              aria-label="إغلاق"
              @click="sendAction('close')"
            />
          </div>
        </div>

        <p
          class="athkar-text toast-text mb-2"
          title="اضغط لقراءة الذكر كاملاً في التطبيق"
          @click="sendAction('open')"
        >
          {{ displaySnippet }}
        </p>

        <div
          v-if="payload.thikr?.virtue"
          class="toast-virtue text-caption text-medium-emphasis mb-3 px-2 py-1 rounded-lg"
        >
          {{ payload.thikr.virtue }}
        </div>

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

      <div class="toast-timer-track">
        <div
          class="toast-timer-fill"
          :style="{ width: `${progressPercent}%` }"
        />
      </div>
    </v-card>
  </div>
</template>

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
  box-shadow: 0 18px 42px rgba(8, 30, 18, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.45) !important;
  opacity: 0;
  transform: translateY(16px) scale(0.97);
  transition:
    opacity 0.34s var(--athkar-ease),
    transform 0.38s var(--athkar-ease);
  will-change: opacity, transform;
}

.toast-card.toast-card--top {
  transform: translateY(-16px) scale(0.97);
}

.toast-card.toast-card--visible {
  opacity: 1;
  transform: translateY(0) scale(1);
}

.toast-card.toast-card--closing {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
  transition:
    opacity 0.16s ease-in,
    transform 0.16s ease-in;
}

.toast-card.toast-card--top.toast-card--closing {
  transform: translateY(-8px) scale(0.98);
}

.toast-accent-bar {
  height: 4px;
  width: 100%;
  background: linear-gradient(90deg, #0f4d2e 0%, #dfb249 50%, #0f4d2e 100%);
}

.toast-text {
  font-size: 1.04rem;
  line-height: 1.88;
  max-height: 48vh;
  overflow-y: auto;
  cursor: pointer;
}

.toast-virtue {
  background: var(--athkar-gold-soft);
  border-inline-start: 2px solid rgb(var(--v-theme-secondary));
  font-size: 0.72rem !important;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pause-badge {
  font-size: 0.62rem !important;
  height: 18px !important;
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

.min-w-0 {
  min-width: 0;
}
</style>
