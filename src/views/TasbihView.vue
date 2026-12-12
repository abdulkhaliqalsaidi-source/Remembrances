<script setup>
import { computed, onActivated, onDeactivated, onMounted, onUnmounted, ref } from 'vue';
import TasbihControlsCard from '@/components/tasbih/TasbihControlsCard.vue';
import TasbihBeadStage from '@/components/tasbih/TasbihBeadStage.vue';
import TasbihStatsCard from '@/components/tasbih/TasbihStatsCard.vue';
import TasbihPocketOverlay from '@/components/tasbih/TasbihPocketOverlay.vue';
import { useTasbihStore, TASBIH_PHRASES } from '@/stores/tasbihStore';
import { useAppStore } from '@/stores/appStore';
import { playNotificationChime } from '@/composables/useSound';
import { hapticTap, hapticSuccess } from '@/composables/useHaptics';
import { formatNumber } from '@/utils/formatters';

const tasbihStore = useTasbihStore();
const appStore = useAppStore();

const targetPresets = [33, 99, 100, 1000];
const pocketMode = ref(false);
const customTargetDialog = ref(false);
const customTargetInput = ref(33);
const customPhraseDialog = ref(false);
const customPhraseInput = ref('');
const celebratingGoal = ref(false);
let goalCelebrationTimer = null;

const phraseOptions = computed(() => {
  if (TASBIH_PHRASES.includes(tasbihStore.phrase)) return TASBIH_PHRASES;
  return [tasbihStore.phrase, ...TASBIH_PHRASES];
});

const isDarkTheme = computed(
  () => appStore.resolvedThemeName === 'athkarDark' || appStore.resolvedThemeName === 'athkarOled'
);

const activeMaterial = computed(() => appStore.settings.tasbihMaterial || 'jade');

async function handleTap() {
  clearTimeout(goalCelebrationTimer);
  celebratingGoal.value = false;
  const { goalReached } = await tasbihStore.increment();
  if (goalReached) {
    celebratingGoal.value = true;
    goalCelebrationTimer = setTimeout(() => {
      celebratingGoal.value = false;
    }, 650);
    hapticSuccess(appStore.settings.hapticsEnabled);
    if (appStore.settings.soundEnabled) {
      playNotificationChime(appStore.settings.soundTone || 'calm');
    }
    const label = formatNumber(tasbihStore.target, { numeralStyle: appStore.numeralStyle });
    appStore.showToast(`ما شاء الله! بلغت هدف ${label} تسبيحة وتم تصفير العدّاد ✓`, 'success');
  } else {
    hapticTap(appStore.settings.hapticsEnabled);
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

onActivated(() => window.addEventListener('keydown', onKeyDown));
onDeactivated(() => window.removeEventListener('keydown', onKeyDown));
onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown);
  clearTimeout(goalCelebrationTimer);
});
</script>

<template>
  <v-container class="py-3 px-3" fluid>
    <div class="tasbih-adaptive-grid">
      <div class="tasbih-col-stage">
        <TasbihBeadStage
          :phrase="tasbihStore.phrase"
          :current-count="tasbihStore.currentCount"
          :target="tasbihStore.target"
          :cycles-completed="tasbihStore.cyclesCompleted"
          :celebrating-goal="celebratingGoal"
          :progress-percent="tasbihStore.progressPercent"
          :material="activeMaterial"
          :is-dark-theme="isDarkTheme"
          :numeral-style="appStore.numeralStyle"
          @tap="handleTap"
          @reset="tasbihStore.resetCurrent()"
        />
      </div>

      <div class="tasbih-col-side d-flex flex-column ga-3">
        <TasbihControlsCard
          :phrase="tasbihStore.phrase"
          :phrase-options="phraseOptions"
          :target="tasbihStore.target"
          :target-presets="targetPresets"
          :material="activeMaterial"
          :sound-enabled="appStore.settings.soundEnabled"
          :numeral-style="appStore.numeralStyle"
          @update:phrase="tasbihStore.setPhrase($event)"
          @update:target="tasbihStore.setTarget($event)"
          @update:material="appStore.updateSettings({ tasbihMaterial: $event })"
          @open-custom-phrase="openCustomPhraseDialog"
          @open-custom-target="openCustomTargetDialog"
          @toggle-sound="toggleSoundQuick"
          @open-pocket-mode="pocketMode = true"
        />

        <TasbihStatsCard
          :today-count="tasbihStore.todayCount"
          :weekly-total="tasbihStore.weeklyTotal"
          :total-all-time="tasbihStore.totalAllTime"
          :progress-percent="tasbihStore.progressPercent"
          :last7-days="tasbihStore.last7Days"
          :numeral-style="appStore.numeralStyle"
        />
      </div>
    </div>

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

    <TasbihPocketOverlay
      v-model="pocketMode"
      :phrase="tasbihStore.phrase"
      :current-count="tasbihStore.currentCount"
      :target="tasbihStore.target"
      :celebrating-goal="celebratingGoal"
      :numeral-style="appStore.numeralStyle"
      @tap="handleTap"
    />
  </v-container>
</template>

<style scoped>
.tasbih-adaptive-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

@media (min-width: 840px) {
  .tasbih-adaptive-grid {
    grid-template-columns: 1.05fr 0.95fr;
    align-items: start;
  }
}
</style>
