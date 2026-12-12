<script setup>
import { onMounted, ref } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import { useAppStore } from '@/stores/appStore';
import { getAthkarAPI } from '@/utils/bridge';
import { hapticTap, hapticSuccess } from '@/composables/useHaptics';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue', 'complete']);

const appStore = useAppStore();
const step = ref(1);
const cities = ref([
  { key: 'makkah', name: 'مكة المكرمة', country: 'السعودية', latitude: 21.4225, longitude: 39.8262, method: 'UmmAlQura' },
  { key: 'riyadh', name: 'الرياض', country: 'السعودية', latitude: 24.7136, longitude: 46.6753, method: 'UmmAlQura' },
  { key: 'cairo', name: 'القاهرة', country: 'مصر', latitude: 30.0444, longitude: 31.2357, method: 'Egyptian' },
]);
const selectedCityKey = ref(appStore.settings.postPrayerReminder?.cityKey || 'makkah');
const notifEnabled = ref(false);

onMounted(async () => {
  const api = getAthkarAPI();
  if (api && api.getCities) {
    try {
      const meta = await api.getCities();
      if (meta?.cities?.length) cities.value = meta.cities;
    } catch {
      // Keep default cities
    }
  }
});

async function onCitySelect(key) {
  selectedCityKey.value = key;
  const city = cities.value.find((c) => c.key === key);
  if (!city) return;
  await appStore.updateSettings({
    postPrayerReminder: {
      ...appStore.settings.postPrayerReminder,
      cityKey: city.key,
      cityName: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
      calculationMethod: city.method,
    },
  });
}

async function enableNotificationsNow() {
  hapticTap(appStore.settings.hapticsEnabled);
  const api = getAthkarAPI();
  if (api && api.triggerTestNotification) {
    const res = await api.triggerTestNotification();
    if (res?.ok !== false) {
      notifEnabled.value = true;
      hapticSuccess(appStore.settings.hapticsEnabled);
      appStore.showToast('تم تفعيل الإشعارات بنجاح ✓', 'success');
    } else {
      appStore.showToast('يمكنك تفعيل الإشعارات لاحقاً من إعدادات الجهاز', 'info');
    }
  }
}

function nextStep() {
  hapticTap(appStore.settings.hapticsEnabled);
  if (step.value < 3) {
    step.value += 1;
  } else {
    finishOnboarding();
  }
}

async function finishOnboarding() {
  hapticSuccess(appStore.settings.hapticsEnabled);
  await appStore.updateSettings({ onboardingCompleted: true });
  emit('update:modelValue', false);
  emit('complete');
}
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    persistent
    max-width="400"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card class="onboarding-card pa-5 text-center" rounded="xl">
      <div class="d-flex justify-space-between align-center mb-3">
        <div class="d-flex ga-1">
          <span
            v-for="idx in 3"
            :key="idx"
            class="step-dot"
            :class="{ 'step-dot--active': step === idx, 'step-dot--done': step > idx }"
          />
        </div>
        <v-btn
          size="x-small"
          variant="text"
          color="medium-emphasis"
          @click="finishOnboarding"
        >
          تخطي
        </v-btn>
      </div>

      <!-- Step 1: Welcome -->
      <div v-if="step === 1" class="py-3">
        <div class="d-flex justify-center mb-4">
          <IslamicOrnament variant="emblem" :size="68" />
        </div>
        <p class="athkar-text text-primary font-weight-bold mb-2 onboarding-ayah">
          ﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾
        </p>
        <h2 class="text-h6 font-weight-bold mb-2">أهلاً بك في أذكار المسلم</h2>
        <p class="text-body-2 text-medium-emphasis mb-0">
          مساحتك الهادئة للأذكار اليومية والمسبحة ومواقيت الصلاة — يعمل 100% دون إنترنت ودون إعلانات.
        </p>
      </div>

      <!-- Step 2: City -->
      <div v-else-if="step === 2" class="py-2 text-start">
        <div class="text-center mb-4">
          <v-avatar color="surface-variant" size="56" class="mb-2">
            <v-icon icon="mdi-mosque" size="28" color="primary" />
          </v-avatar>
          <h2 class="text-h6 font-weight-bold">اختر مدينتك</h2>
          <p class="text-caption text-medium-emphasis">
            لحساب مواقيت الصلاة وتذكيرات ما بعد الصلاة بدقة محلياً دون إنترنت.
          </p>
        </div>

        <v-autocomplete
          :model-value="selectedCityKey"
          :items="cities.map((c) => ({ ...c, label: `${c.name} (${c.country})` }))"
          item-title="label"
          item-value="key"
          label="المدينة"
          variant="outlined"
          density="compact"
          hide-details
          @update:model-value="onCitySelect"
        />
      </div>

      <!-- Step 3: Notifications -->
      <div v-else class="py-2">
        <v-avatar color="surface-variant" size="56" class="mb-3">
          <v-icon icon="mdi-bell-ring-outline" size="28" color="secondary" />
        </v-avatar>
        <h2 class="text-h6 font-weight-bold mb-2">تذكير لطيف طوال اليوم</h2>
        <p class="text-body-2 text-medium-emphasis mb-4">
          اسمح بالإشعارات ليذكّرك التطبيق بأذكار الصباح والمساء والأذكار الدورية مع احترام ساعات صمتك.
        </p>

        <v-btn
          block
          :color="notifEnabled ? 'success' : 'secondary'"
          variant="tonal"
          rounded="pill"
          :prepend-icon="notifEnabled ? 'mdi-check-circle' : 'mdi-bell-check-outline'"
          class="mb-2 font-weight-bold"
          @click="enableNotificationsNow"
        >
          {{ notifEnabled ? 'تم تفعيل الإشعارات بنجاح' : 'تفعيل الإشعارات الآن' }}
        </v-btn>
      </div>

      <div class="d-flex align-center justify-space-between ga-2 mt-5">
        <v-btn
          v-if="step > 1"
          variant="text"
          size="small"
          @click="step -= 1"
        >
          السابق
        </v-btn>
        <div v-else />

        <v-btn
          color="primary"
          variant="flat"
          rounded="pill"
          class="px-6 font-weight-bold"
          @click="nextStep"
        >
          {{ step < 3 ? 'التالي' : 'ابدأ الآن' }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.onboarding-card {
  border: 1.5px solid var(--athkar-gold-border) !important;
  box-shadow: var(--athkar-shadow-md) !important;
}

.onboarding-ayah {
  font-size: 1.32rem !important;
  line-height: 1.9 !important;
}

.step-dot {
  width: 8px;
  height: 8px;
  border-radius: 99px;
  background: var(--athkar-emerald-soft);
  transition: width 0.22s var(--athkar-ease), background-color 0.22s ease;
}

.step-dot--active {
  width: 22px;
  background: rgb(var(--v-theme-primary));
}

.step-dot--done {
  background: rgb(var(--v-theme-secondary));
}
</style>
