<template>
  <v-container class="py-3 px-3" fluid>
    <!-- Phrase & Target Controls -->
    <v-card class="athkar-surface-card pa-4 mb-3" color="surface" rounded="xl">
      <div class="d-flex align-center ga-2 mb-3">
        <v-select
          :model-value="tasbihStore.phrase"
          :items="phraseOptions"
          label="الذكر المختار"
          density="compact"
          variant="outlined"
          hide-details
          class="flex-grow-1"
          @update:model-value="tasbihStore.setPhrase($event)"
        />
        <v-btn
          icon="mdi-pencil-outline"
          size="small"
          variant="tonal"
          color="primary"
          title="كتابة ذكر مخصص"
          @click="openCustomPhraseDialog"
        />
        <v-btn
          :icon="appStore.settings.soundEnabled ? 'mdi-volume-high' : 'mdi-volume-off'"
          size="small"
          variant="tonal"
          :color="appStore.settings.soundEnabled ? 'secondary' : 'medium-emphasis'"
          :title="appStore.settings.soundEnabled ? 'إيقاف صوت بلوغ الهدف' : 'تفعيل صوت بلوغ الهدف'"
          @click="toggleSoundQuick"
        />
      </div>

      <div class="d-flex align-center justify-space-between flex-wrap ga-2">
        <span class="text-caption font-weight-bold text-medium-emphasis">هدف الدورة:</span>
        <div class="d-flex align-center ga-1 flex-wrap">
          <v-chip
            v-for="preset in targetPresets"
            :key="preset"
            size="small"
            :color="tasbihStore.target === preset ? 'primary' : 'default'"
            :variant="tasbihStore.target === preset ? 'flat' : 'tonal'"
            class="num-tabular font-weight-bold"
            @click="tasbihStore.setTarget(preset)"
          >
            {{ preset }}
          </v-chip>
          <v-chip
            size="small"
            :color="!targetPresets.includes(tasbihStore.target) ? 'primary' : 'default'"
            :variant="!targetPresets.includes(tasbihStore.target) ? 'flat' : 'tonal'"
            prepend-icon="mdi-tune"
            class="num-tabular font-weight-bold"
            @click="openCustomTargetDialog"
          >
            {{ !targetPresets.includes(tasbihStore.target) ? `${tasbihStore.target}` : 'مخصص' }}
          </v-chip>
        </div>
      </div>
    </v-card>

    <!-- Centerpiece Interactive Tasbih Medallion -->
    <v-card class="athkar-surface-card pa-4 mb-3 text-center tasbih-stage" color="surface" rounded="xl">
      <IslamicOrnament variant="filigree" :size="112" class="stage-ornament text-secondary" />

      <div class="tasbih-phrase-box mb-3 position-relative">
        <p class="athkar-text tasbih-phrase text-primary font-weight-bold mb-0">
          {{ tasbihStore.phrase }}
        </p>
      </div>

      <!-- Precision SVG Progress Ring + Medallion Button -->
      <div class="d-flex justify-center my-2 position-relative">
        <div class="medallion-wrap d-inline-flex align-center justify-center position-relative">
          <!-- Expanding pulse ring on tap -->
          <span
            v-if="rippleActive"
            class="tap-ripple-ring"
          />

          <svg class="tasbih-ring-svg" width="212" height="212" viewBox="0 0 212 212" aria-hidden="true">
            <defs>
              <linearGradient id="tasbihArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" :stop-color="isDarkTheme ? '#4EB883' : '#145333'" />
                <stop offset="100%" :stop-color="isDarkTheme ? '#E2BD5D' : '#C4952B'" />
              </linearGradient>
              <linearGradient id="tasbihArcDoneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" :stop-color="isDarkTheme ? '#4EB883' : '#1E7E48'" />
                <stop offset="100%" :stop-color="isDarkTheme ? '#7CE0AC' : '#3CA368'" />
              </linearGradient>
            </defs>

            <!-- Outer delicate bead ticks -->
            <circle
              cx="106"
              cy="106"
              r="102"
              fill="none"
              stroke="var(--athkar-border-strong)"
              stroke-width="1.5"
              stroke-dasharray="2 8"
            />

            <!-- Track ring -->
            <circle
              cx="106"
              cy="106"
              r="91"
              fill="none"
              stroke="var(--athkar-emerald-soft)"
              stroke-width="10"
            />

            <!-- Animated progress arc -->
            <circle
              cx="106"
              cy="106"
              r="91"
              fill="none"
              :stroke="isGoalReached ? 'url(#tasbihArcDoneGrad)' : 'url(#tasbihArcGrad)'"
              stroke-width="10"
              stroke-linecap="round"
              :stroke-dasharray="ringCircumference"
              :stroke-dashoffset="ringDashOffset"
              transform="rotate(-90 106 106)"
              class="tasbih-ring-arc"
            />
          </svg>

          <v-btn
            class="tasbih-medallion-btn"
            :class="{
              'tasbih-medallion-btn--done': isGoalReached,
              'tasbih-medallion-btn--tap': tapScaleActive,
            }"
            :color="isGoalReached ? 'success' : 'primary'"
            elevation="0"
            @click="handleTap"
          >
            <div class="d-flex flex-column align-center">
              <span class="tasbih-count num-tabular">{{ tasbihStore.currentCount }}</span>
              <span class="text-caption opacity-85 num-tabular">
                من {{ tasbihStore.target }}
              </span>
              <span class="tasbih-remaining-pill mt-1 num-tabular">
                <template v-if="isGoalReached">
                  مكتمل ✓
                </template>
                <template v-else>
                  متبقي {{ remainingCount }}
                </template>
              </span>
            </div>
          </v-btn>
        </div>
      </div>

      <!-- Goal Reached Banner or Subtle Hint -->
      <div class="mt-3 position-relative">
        <div
          v-if="isGoalReached"
          class="goal-banner pa-2 px-3 rounded-xl d-flex align-center justify-space-between ga-2 mb-2"
        >
          <span class="text-caption font-weight-bold text-success d-flex align-center ga-1">
            <v-icon icon="mdi-check-decagram" size="18" />
            ما شاء الله! بلغت الهدف ({{ tasbihStore.target }})
          </span>
          <v-btn
            size="x-small"
            color="success"
            variant="flat"
            rounded="pill"
            prepend-icon="mdi-restart"
            @click="tasbihStore.resetCurrent()"
          >
            دورة جديدة
          </v-btn>
        </div>

        <div class="d-flex align-center justify-space-between px-1">
          <span class="text-caption text-medium-emphasis">
            اضغط على الدائرة أو مفتاح <kbd class="kbd-hint">Space</kbd> للتسبيح
          </span>

          <v-btn
            size="small"
            variant="text"
            color="medium-emphasis"
            prepend-icon="mdi-refresh"
            :disabled="tasbihStore.currentCount === 0"
            @click="tasbihStore.resetCurrent()"
          >
            تصفير
          </v-btn>
        </div>
      </div>
    </v-card>

    <!-- Daily & Weekly Stats -->
    <v-card class="athkar-surface-card pa-4" color="surface" rounded="xl">
      <div class="d-flex align-center justify-space-between mb-3">
        <div class="d-flex align-center ga-2">
          <v-avatar color="surface-variant" size="30" rounded="lg">
            <v-icon icon="mdi-chart-bar" size="18" color="primary" />
          </v-avatar>
          <span class="text-subtitle-2 font-weight-bold text-primary">
            سجل التسبيحات
          </span>
        </div>
        <span class="text-caption text-medium-emphasis num-tabular">
          نسبة الدورة: {{ tasbihStore.progressPercent }}%
        </span>
      </div>

      <v-row dense class="mb-4">
        <v-col cols="4">
          <v-sheet class="stat-tile pa-2 text-center rounded-xl" color="surface-variant">
            <div class="text-caption text-medium-emphasis">اليوم</div>
            <div class="text-subtitle-1 font-weight-bold text-primary num-tabular">
              {{ tasbihStore.todayCount.toLocaleString('ar-EG') }}
            </div>
          </v-sheet>
        </v-col>
        <v-col cols="4">
          <v-sheet class="stat-tile pa-2 text-center rounded-xl" color="surface-variant">
            <div class="text-caption text-medium-emphasis">7 أيام</div>
            <div class="text-subtitle-1 font-weight-bold text-secondary num-tabular">
              {{ tasbihStore.weeklyTotal.toLocaleString('ar-EG') }}
            </div>
          </v-sheet>
        </v-col>
        <v-col cols="4">
          <v-sheet class="stat-tile pa-2 text-center rounded-xl" color="surface-variant">
            <div class="text-caption text-medium-emphasis">الإجمالي</div>
            <div class="text-subtitle-1 font-weight-bold text-high-emphasis num-tabular">
              {{ tasbihStore.totalAllTime.toLocaleString('ar-EG') }}
            </div>
          </v-sheet>
        </v-col>
      </v-row>

      <!-- 7-day Mini Bar Chart -->
      <div class="weekly-bars d-flex align-end justify-space-between ga-2 pt-1">
        <div
          v-for="(day, idx) in tasbihStore.last7Days"
          :key="day.key"
          class="bar-col d-flex flex-column align-center flex-grow-1"
        >
          <span class="bar-num text-caption text-medium-emphasis mb-1 num-tabular">
            {{ day.count > 0 ? day.count : '·' }}
          </span>
          <div class="bar-track">
            <div
              class="bar-fill"
              :class="{
                'bar-fill--today': idx === tasbihStore.last7Days.length - 1,
                'bar-fill--empty': day.count === 0,
              }"
              :style="{ height: `${getBarHeight(day.count)}%` }"
            />
          </div>
          <span
            class="bar-label text-caption mt-1"
            :class="idx === tasbihStore.last7Days.length - 1 ? 'font-weight-bold text-primary' : 'text-medium-emphasis'"
          >
            {{ day.label }}
          </span>
        </div>
      </div>
    </v-card>

    <!-- Custom Target Dialog -->
    <v-dialog v-model="customTargetDialog" max-width="350">
      <v-card class="athkar-surface-card pa-4" color="surface" rounded="xl">
        <h3 class="text-subtitle-1 font-weight-bold text-primary mb-3">تحديد هدف مخصص</h3>
        <v-text-field
          v-model.number="customTargetInput"
          type="number"
          min="1"
          max="100000"
          label="عدد التسبيحات المستهدف"
          variant="outlined"
          density="compact"
          autofocus
          @keyup.enter="saveCustomTarget"
        />
        <div class="d-flex justify-end ga-2 mt-2">
          <v-btn variant="text" @click="customTargetDialog = false">إلغاء</v-btn>
          <v-btn color="primary" variant="flat" @click="saveCustomTarget">حفظ</v-btn>
        </div>
      </v-card>
    </v-dialog>

    <!-- Custom Phrase Dialog -->
    <v-dialog v-model="customPhraseDialog" max-width="350">
      <v-card class="athkar-surface-card pa-4" color="surface" rounded="xl">
        <h3 class="text-subtitle-1 font-weight-bold text-primary mb-3">كتابة ذكر مخصص</h3>
        <v-text-field
          v-model="customPhraseInput"
          label="نص الذكر"
          variant="outlined"
          density="compact"
          autofocus
          @keyup.enter="saveCustomPhrase"
        />
        <div class="d-flex justify-end ga-2 mt-2">
          <v-btn variant="text" @click="customPhraseDialog = false">إلغاء</v-btn>
          <v-btn color="primary" variant="flat" @click="saveCustomPhrase">حفظ</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import { useTasbihStore, TASBIH_PHRASES } from '@/stores/tasbihStore';
import { useAppStore } from '@/stores/appStore';
import { playNotificationChime } from '@/composables/useSound';

const tasbihStore = useTasbihStore();
const appStore = useAppStore();

const targetPresets = [33, 99, 100, 1000];
const customTargetDialog = ref(false);
const customTargetInput = ref(33);
const customPhraseDialog = ref(false);
const customPhraseInput = ref('');
const tapScaleActive = ref(false);
const rippleActive = ref(false);
let tapTimer = null;
let rippleTimer = null;

const phraseOptions = computed(() => {
  if (TASBIH_PHRASES.includes(tasbihStore.phrase)) return TASBIH_PHRASES;
  return [tasbihStore.phrase, ...TASBIH_PHRASES];
});

const isDarkTheme = computed(() => appStore.resolvedThemeName === 'athkarDark');
const isGoalReached = computed(() => tasbihStore.currentCount >= tasbihStore.target);
const remainingCount = computed(() => Math.max(0, tasbihStore.target - tasbihStore.currentCount));

const ringCircumference = 2 * Math.PI * 91;
const ringDashOffset = computed(() => {
  const pct = Math.min(100, Math.max(0, tasbihStore.progressPercent));
  return ringCircumference * (1 - pct / 100);
});

const maxWeeklyCount = computed(() =>
  Math.max(1, ...tasbihStore.last7Days.map((d) => d.count))
);

function getBarHeight(count) {
  if (count <= 0) return 8;
  return Math.max(14, Math.round((count / maxWeeklyCount.value) * 100));
}

function triggerTapFeedback() {
  tapScaleActive.value = true;
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => {
    tapScaleActive.value = false;
  }, 120);

  rippleActive.value = false;
  requestAnimationFrame(() => {
    rippleActive.value = true;
    clearTimeout(rippleTimer);
    rippleTimer = setTimeout(() => {
      rippleActive.value = false;
    }, 420);
  });
}

async function handleTap() {
  triggerTapFeedback();
  const { goalReached } = await tasbihStore.increment();
  if (goalReached) {
    if (appStore.settings.soundEnabled) {
      playNotificationChime(appStore.settings.soundTone || 'calm');
    }
    appStore.showToast(`ما شاء الله! بلغت هدف ${tasbihStore.target} تسبيحة ✓`, 'success');
  }
}

async function toggleSoundQuick() {
  const next = !appStore.settings.soundEnabled;
  await appStore.updateSettings({ soundEnabled: next });
  appStore.showToast(next ? 'تم تفعيل صوت التنبيه' : 'تم كتم صوت التنبيه', 'info');
}

function openCustomTargetDialog() {
  customTargetInput.value = tasbihStore.target;
  customTargetDialog.value = true;
}

async function saveCustomTarget() {
  await tasbihStore.setTarget(customTargetInput.value);
  customTargetDialog.value = false;
}

function openCustomPhraseDialog() {
  customPhraseInput.value = tasbihStore.phrase;
  customPhraseDialog.value = true;
}

async function saveCustomPhrase() {
  await tasbihStore.setPhrase(customPhraseInput.value);
  customPhraseDialog.value = false;
}

function onKeyDown(e) {
  if (customTargetDialog.value || customPhraseDialog.value) return;
  const tag = e.target?.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea') return;
  if (e.code === 'Space' || e.key === ' ') {
    e.preventDefault();
    handleTap();
  }
}

onMounted(() => {
  tasbihStore.load();
  window.addEventListener('keydown', onKeyDown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown);
  clearTimeout(tapTimer);
  clearTimeout(rippleTimer);
});
</script>

<style scoped>
.tasbih-stage {
  position: relative;
  overflow: hidden;
}

.stage-ornament {
  position: absolute;
  top: -28px;
  inset-inline-start: -28px;
  opacity: 0.35;
}

.tasbih-phrase {
  font-size: calc(1.55rem * var(--athkar-font-scale));
  line-height: 1.9;
}

.medallion-wrap {
  width: 212px;
  height: 212px;
}

.tasbih-ring-svg {
  display: block;
}

.tasbih-ring-arc {
  transition: stroke-dashoffset 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.tasbih-medallion-btn {
  position: absolute;
  width: 156px !important;
  height: 156px !important;
  border-radius: 50% !important;
  background: radial-gradient(circle at 30% 25%, #1f7a4d 0%, #0f4d2e 65%, #09341e 100%) !important;
  border: 2px solid rgba(245, 216, 126, 0.45) !important;
  box-shadow: 0 14px 32px rgba(10, 53, 31, 0.34), inset 0 2px 6px rgba(255, 245, 214, 0.28) !important;
  transition: transform 0.12s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease;
}

.tasbih-medallion-btn--tap {
  transform: scale(0.93);
  box-shadow: 0 8px 20px rgba(10, 53, 31, 0.3), 0 0 0 6px rgba(245, 216, 126, 0.16) !important;
}

.tasbih-medallion-btn--done {
  background: radial-gradient(circle at 30% 25%, #2ba05f 0%, #1a7a44 68%, #0f4d2e 100%) !important;
  box-shadow: 0 14px 34px rgba(26, 122, 68, 0.38), inset 0 2px 6px rgba(255, 255, 255, 0.3) !important;
}

.tasbih-count {
  font-size: 2.65rem;
  line-height: 1.05;
  font-weight: 700;
}

.tasbih-remaining-pill {
  font-size: 0.68rem;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
}

.tap-ripple-ring {
  position: absolute;
  width: 154px;
  height: 154px;
  border-radius: 50%;
  border: 2px solid rgb(var(--v-theme-secondary));
  pointer-events: none;
  animation: tasbihRipple 0.42s ease-out forwards;
}

@keyframes tasbihRipple {
  0% {
    transform: scale(1);
    opacity: 0.65;
  }
  100% {
    transform: scale(1.36);
    opacity: 0;
  }
}

.goal-banner {
  background: var(--athkar-emerald-soft);
  border: 1px solid rgba(30, 126, 72, 0.25);
}

.kbd-hint {
  display: inline-block;
  padding: 1px 6px;
  font-size: 0.7rem;
  font-family: inherit;
  border-radius: 6px;
  border: 1px solid var(--athkar-border-strong);
  background: rgb(var(--v-theme-surface));
}

.stat-tile {
  border: 1px solid var(--athkar-border);
}

.weekly-bars {
  height: 118px;
}

.bar-col {
  height: 100%;
}

.bar-track {
  width: 18px;
  height: 70px;
  background: var(--athkar-emerald-soft);
  border-radius: 999px;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}

.bar-fill {
  width: 100%;
  background: rgb(var(--v-theme-primary));
  border-radius: 999px;
  transition: height 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.bar-fill--today {
  background: linear-gradient(180deg, rgb(var(--v-theme-secondary)), rgb(var(--v-theme-primary)));
}

.bar-fill--empty {
  opacity: 0.25;
}

.bar-num {
  font-size: 0.68rem;
  min-height: 16px;
}

.bar-label {
  font-size: 0.68rem;
}
</style>
