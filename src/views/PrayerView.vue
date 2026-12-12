<script setup>
import { computed, onActivated, onDeactivated, onMounted, onUnmounted, ref } from 'vue';
import PrayerStageHero from '@/components/prayer/PrayerStageHero.vue';
import PrayerOccasionsCard from '@/components/prayer/PrayerOccasionsCard.vue';
import PrayerTimelineCard from '@/components/prayer/PrayerTimelineCard.vue';
import PrayerSettingsCard from '@/components/prayer/PrayerSettingsCard.vue';
import { useAppStore } from '@/stores/appStore';
import { getAthkarAPI } from '@/utils/bridge';

const appStore = useAppStore();
const prayerConfig = computed(() => appStore.settings.postPrayerReminder);

const cities = ref([
  { key: 'makkah', name: 'مكة المكرمة', country: 'السعودية', latitude: 21.4225, longitude: 39.8262, method: 'UmmAlQura' },
  { key: 'cairo', name: 'القاهرة', country: 'مصر', latitude: 30.0444, longitude: 31.2357, method: 'Egyptian' },
  { key: 'riyadh', name: 'الرياض', country: 'السعودية', latitude: 24.7136, longitude: 46.6753, method: 'UmmAlQura' },
]);
const methods = ref([
  { key: 'UmmAlQura', label: 'أم القرى (مكة المكرمة)' },
  { key: 'Egyptian', label: 'الهيئة المصرية العامة للمساحة' },
  { key: 'MuslimWorldLeague', label: 'رابطة العالم الإسلامي' },
]);
const prayerData = ref(null);
const nowMs = ref(Date.now());
const coordsDialog = ref(false);
const customCityName = ref('');
const customLat = ref(21.4225);
const customLon = ref(39.8262);
let tickTimer = null;

function scrollToLocationSettings() {
  const el = document.getElementById('prayer-location-card');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function computeLocalFallback() {
  try {
    const adhan = await import('adhan');
    const cfg = prayerConfig.value;
    const coords = new adhan.Coordinates(Number(cfg.latitude) || 21.4225, Number(cfg.longitude) || 39.8262);
    const factory = adhan.CalculationMethod[cfg.calculationMethod] || adhan.CalculationMethod.UmmAlQura;
    const params = factory();
    params.madhab = cfg.madhab === 'Hanafi' ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;
    const now = new Date();
    const pt = new adhan.PrayerTimes(coords, now, params);
    const current = pt.currentPrayer(now);
    let next = pt.nextPrayer(now);
    let nextTime = next !== adhan.Prayer.None ? pt.timeForPrayer(next) : null;
    if (!nextTime) {
      const tomorrow = new Date(now);
      tomorrow.setDate(now.getDate() + 1);
      const tPt = new adhan.PrayerTimes(coords, tomorrow, params);
      next = adhan.Prayer.Fajr;
      nextTime = tPt.fajr;
    }
    prayerData.value = {
      dateISO: now.toISOString(),
      cityName: cfg.cityName,
      times: {
        fajr: pt.fajr.toISOString(),
        sunrise: pt.sunrise.toISOString(),
        dhuhr: pt.dhuhr.toISOString(),
        asr: pt.asr.toISOString(),
        maghrib: pt.maghrib.toISOString(),
        isha: pt.isha.toISOString(),
      },
      currentPrayer: current,
      nextPrayer: next,
      nextPrayerTime: nextTime.toISOString(),
    };
  } catch {
    // Ignore fallback failure
  }
}

async function refreshPrayerTimes() {
  const api = getAthkarAPI();
  if (api) {
    const res = await api.getPrayerTimes();
    if (res) prayerData.value = res;
  } else {
    await computeLocalFallback();
  }
}

async function updatePrayerSetting(patch) {
  await appStore.updateSettings({
    postPrayerReminder: {
      ...prayerConfig.value,
      ...patch,
    },
  });
  await refreshPrayerTimes();
}

async function onSelectCity(cityKey) {
  const city = cities.value.find((c) => c.key === cityKey);
  if (!city) return;
  await updatePrayerSetting({
    cityKey: city.key,
    cityName: city.name,
    latitude: city.latitude,
    longitude: city.longitude,
    calculationMethod: city.method,
  });
}

function openCoordsDialog() {
  customCityName.value = prayerConfig.value.cityName || 'موقع مخصص';
  customLat.value = prayerConfig.value.latitude;
  customLon.value = prayerConfig.value.longitude;
  coordsDialog.value = true;
}

async function saveCustomCoords() {
  await updatePrayerSetting({
    cityKey: 'custom',
    cityName: customCityName.value || 'موقع مخصص',
    latitude: Number(customLat.value) || 21.4225,
    longitude: Number(customLon.value) || 39.8262,
  });
  coordsDialog.value = false;
}

function startCountdownTimer() {
  if (tickTimer) return;
  nowMs.value = Date.now();
  tickTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    nowMs.value = Date.now();
    if (
      prayerData.value?.nextPrayerTime &&
      nowMs.value > new Date(prayerData.value.nextPrayerTime).getTime() + 1000
    ) {
      refreshPrayerTimes();
    }
  }, 1000);
}

function stopCountdownTimer() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

onMounted(async () => {
  const api = getAthkarAPI();
  if (api) {
    const meta = await api.getCities();
    if (meta) {
      cities.value = meta.cities || [];
      methods.value = meta.methods || [];
    }
  }
  await refreshPrayerTimes();
  startCountdownTimer();
});

onActivated(() => {
  refreshPrayerTimes();
  startCountdownTimer();
});

onDeactivated(stopCountdownTimer);
onUnmounted(stopCountdownTimer);
</script>

<template>
  <v-container class="py-3 px-3" fluid>
    <div class="prayer-adaptive-grid">
      <div class="d-flex flex-column ga-3">
        <PrayerStageHero
          :prayer-data="prayerData"
          :city-name="prayerConfig.cityName"
          :now-ms="nowMs"
          :numeral-style="appStore.numeralStyle"
          @scroll-location="scrollToLocationSettings"
        />

        <PrayerOccasionsCard :occasions="appStore.todayOccasions" />

        <PrayerTimelineCard
          :prayer-data="prayerData"
          :prayer-config="prayerConfig"
          :now-ms="nowMs"
          :numeral-style="appStore.numeralStyle"
        />
      </div>

      <div>
        <PrayerSettingsCard
          :prayer-config="prayerConfig"
          :cities="cities"
          :methods="methods"
          @select-city="onSelectCity"
          @update-setting="updatePrayerSetting"
          @open-coords="openCoordsDialog"
        />
      </div>
    </div>

    <v-dialog v-model="coordsDialog" max-width="350">
      <v-card class="athkar-surface-card pa-4" color="surface" rounded="xl">
        <h3 class="text-subtitle-1 font-weight-bold text-primary mb-3">إحداثيات مخصصة</h3>
        <v-text-field
          v-model="customCityName"
          label="اسم الموقع"
          density="compact"
          variant="outlined"
          class="mb-2"
        />
        <v-text-field
          v-model.number="customLat"
          type="number"
          step="0.0001"
          label="خط العرض (Latitude)"
          density="compact"
          variant="outlined"
          class="mb-2"
        />
        <v-text-field
          v-model.number="customLon"
          type="number"
          step="0.0001"
          label="خط الطول (Longitude)"
          density="compact"
          variant="outlined"
        />
        <div class="d-flex justify-end ga-2 mt-2">
          <v-btn variant="text" @click="coordsDialog = false">إلغاء</v-btn>
          <v-btn color="primary" variant="flat" @click="saveCustomCoords">حفظ</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
.prayer-adaptive-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

@media (min-width: 840px) {
  .prayer-adaptive-grid {
    grid-template-columns: 1.05fr 0.95fr;
    align-items: start;
  }
}
</style>
