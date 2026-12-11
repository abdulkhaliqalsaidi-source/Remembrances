<template>
  <v-container class="py-3 px-3" fluid>
    <!-- Atmospheric Prayer Hero Card -->
    <v-card
      class="prayer-hero pa-4 mb-3 text-center"
      :style="{ background: heroGradient }"
      rounded="xl"
    >
      <IslamicOrnament variant="filigree" :size="146" class="prayer-ornament" />

      <div class="d-flex align-center justify-space-between ga-2 mb-3 position-relative">
        <div class="text-start">
          <div class="text-caption font-weight-bold">{{ hijriDateStr }}</div>
          <div class="text-caption opacity-75 gregorian-sub">{{ gregorianDateStr }}</div>
        </div>

        <v-chip
          size="small"
          variant="flat"
          prepend-icon="mdi-map-marker"
          class="font-weight-bold cursor-pointer hero-gold-pill"
          @click="scrollToLocationSettings"
        >
          {{ prayerConfig.cityName || 'مكة المكرمة' }}
        </v-chip>
      </div>

      <div class="position-relative my-1">
        <div class="text-caption opacity-85">الصلاة القادمة</div>
        <div class="text-h4 font-weight-bold my-1">
          {{ nextPrayerLabel }}
        </div>
        <div class="countdown-readout num-tabular" dir="ltr">
          {{ countdownText }}
        </div>
        <div class="text-caption opacity-80 mt-1 num-tabular" dir="ltr">
          {{ nextPrayerExactTime }}
        </div>
      </div>

      <!-- Elapsed window progress between previous and next prayer -->
      <div class="mt-3 position-relative">
        <v-progress-linear
          :model-value="windowProgressPercent"
          height="5"
          rounded
          color="secondary"
          bg-color="rgba(255, 255, 255, 0.2)"
        />
      </div>
    </v-card>

    <!-- Today's Islamic Occasions Banner (Friday Kahf, White Days, Fasting) -->
    <v-card
      v-if="appStore.todayOccasions.length > 0"
      class="athkar-surface-card pa-3 mb-3"
      color="surface"
      rounded="xl"
    >
      <div class="d-flex align-center ga-2 mb-2">
        <v-icon icon="mdi-star-crescent" size="18" color="secondary" />
        <span class="text-subtitle-2 font-weight-bold text-primary">مناسبات وتذكيرات اليوم</span>
      </div>
      <div
        v-for="occ in appStore.todayOccasions"
        :key="occ.key"
        class="occasion-row pa-2 px-3 rounded-lg mb-1"
      >
        <div class="d-flex align-center justify-space-between ga-2">
          <span class="text-caption font-weight-bold text-primary">{{ occ.title }}</span>
          <v-chip size="x-small" color="secondary" variant="tonal">{{ occ.badge }}</v-chip>
        </div>
        <div class="text-caption text-medium-emphasis mt-1">{{ occ.body }}</div>
      </div>
    </v-card>

    <!-- Prayer Times Timeline List -->
    <v-card class="athkar-surface-card mb-3 pa-2" color="surface" rounded="xl">
      <div class="d-flex align-center justify-space-between px-3 pt-2 pb-1">
        <span class="text-subtitle-2 font-weight-bold text-primary">مواقيت اليوم</span>
        <v-chip
          v-if="prayerConfig.enabled"
          size="x-small"
          color="primary"
          variant="tonal"
          prepend-icon="mdi-bell-ring-outline"
        >
          تذكير بعد الأذان بـ {{ prayerConfig.delayMinutes }} د
        </v-chip>
      </div>

      <div class="prayer-rows-wrap mt-1">
        <div
          v-for="row in prayerRows"
          :key="row.key"
          class="prayer-row d-flex align-center justify-space-between pa-2 px-3 rounded-xl mb-1"
          :class="{
            'prayer-row--next': prayerData?.nextPrayer === row.key,
            'prayer-row--passed': isPrayerPassed(row.key),
          }"
        >
          <div class="d-flex align-center ga-3">
            <v-avatar
              size="36"
              rounded="lg"
              :color="prayerData?.nextPrayer === row.key ? 'primary' : 'surface-variant'"
              :variant="prayerData?.nextPrayer === row.key ? 'flat' : 'tonal'"
            >
              <v-icon
                :icon="row.icon"
                size="19"
                :color="prayerData?.nextPrayer === row.key ? undefined : 'primary'"
              />
            </v-avatar>

            <div>
              <div class="d-flex align-center ga-2">
                <span
                  class="text-body-2"
                  :class="prayerData?.nextPrayer === row.key ? 'font-weight-bold text-primary' : 'font-weight-medium'"
                >
                  {{ row.label }}
                </span>
                <v-chip
                  v-if="prayerData?.nextPrayer === row.key"
                  size="x-small"
                  color="secondary"
                  variant="flat"
                  class="font-weight-bold"
                >
                  القادمة
                </v-chip>
                <v-icon
                  v-else-if="isPrayerPassed(row.key)"
                  icon="mdi-check"
                  size="14"
                  color="success"
                />
              </div>
              <div
                v-if="prayerConfig.enabled && row.key !== 'sunrise'"
                class="text-caption text-medium-emphasis reminder-tag num-tabular"
              >
                أذكار ما بعد الصلاة +{{ prayerConfig.delayMinutes }} د
              </div>
            </div>
          </div>

          <span
            class="text-body-1 font-weight-bold num-tabular"
            :class="prayerData?.nextPrayer === row.key ? 'text-primary' : 'text-high-emphasis'"
            dir="ltr"
          >
            {{ formatTime(prayerData?.times?.[row.key]) }}
          </span>
        </div>
      </div>
    </v-card>

    <!-- Location & Calculation Settings -->
    <v-card id="prayer-location-card" class="athkar-surface-card pa-4 mb-3" color="surface" rounded="xl">
      <div class="d-flex align-center justify-space-between mb-3">
        <div class="d-flex align-center ga-2">
          <v-avatar color="surface-variant" size="32" rounded="lg">
            <v-icon icon="mdi-map-marker-outline" size="18" color="primary" />
          </v-avatar>
          <div>
            <h2 class="text-subtitle-1 font-weight-bold text-primary line-height-tight">
              المدينة وطريقة الحساب
            </h2>
            <div class="text-caption text-medium-emphasis">
              حساب فلكي محلي دون إنترنت
            </div>
          </div>
        </div>

        <v-btn
          size="x-small"
          variant="tonal"
          color="secondary"
          prepend-icon="mdi-crosshairs-gps"
          @click="openCoordsDialog"
        >
          إحداثيات مخصصة
        </v-btn>
      </div>

      <v-autocomplete
        :model-value="prayerConfig.cityKey"
        :items="cityItems"
        item-title="displayName"
        item-value="key"
        label="اختر المدينة"
        density="compact"
        variant="outlined"
        class="mb-1"
        hide-details
        @update:model-value="onSelectCity"
      />
      <div class="text-caption text-medium-emphasis mb-3 px-1 num-tabular" dir="ltr">
        {{ Number(prayerConfig.latitude).toFixed(4) }}°, {{ Number(prayerConfig.longitude).toFixed(4) }}°
      </div>

      <v-select
        :model-value="prayerConfig.calculationMethod"
        :items="methods"
        item-title="label"
        item-value="key"
        label="طريقة الحساب المعتمدة"
        density="compact"
        variant="outlined"
        class="mb-3"
        hide-details
        @update:model-value="updatePrayerSetting({ calculationMethod: $event })"
      />

      <div class="text-caption font-weight-bold text-medium-emphasis mb-1">المذهب الفقهي لصلاة العصر</div>
      <v-btn-toggle
        :model-value="prayerConfig.madhab"
        mandatory
        color="primary"
        variant="outlined"
        density="compact"
        divided
        class="w-100 mb-1"
        @update:model-value="updatePrayerSetting({ madhab: $event })"
      >
        <v-btn value="Shafi" class="flex-grow-1" size="small">الجمهور</v-btn>
        <v-btn value="Hanafi" class="flex-grow-1" size="small">الحنفي</v-btn>
      </v-btn-toggle>
      <div class="text-caption text-medium-emphasis mb-3">
        {{ prayerConfig.madhab === 'Hanafi' ? 'الحنفي (تأخير وقت العصر حتى يصير ظل الشيء مثليه)' : 'الجمهور: الشافعي والمالكي والحنبلي (ظل الشيء مثله)' }}
      </div>

      <v-divider class="my-3" />

      <div class="post-prayer-box pa-3 rounded-xl">
        <v-switch
          :model-value="prayerConfig.prePrayerEnabled"
          label="تذكير قبل الأذان للاستعداد للصلاة"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="updatePrayerSetting({ prePrayerEnabled: Boolean($event) })"
        />
        <v-text-field
          v-if="prayerConfig.prePrayerEnabled"
          :model-value="prayerConfig.prePrayerMinutes"
          type="number"
          min="1"
          max="60"
          label="التنبيه قبل الأذان بـ (دقائق)"
          density="compact"
          variant="outlined"
          hide-details
          class="mt-2 mb-2"
          @change="onPrePrayerChange($event.target.value)"
        />

        <v-divider class="my-2" />

        <v-switch
          :model-value="prayerConfig.adhanAlertEnabled"
          label="تنبيه عند دخول وقت الأذان"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="updatePrayerSetting({ adhanAlertEnabled: Boolean($event) })"
        />

        <v-divider class="my-2" />

        <v-switch
          :model-value="prayerConfig.enabled"
          label="تفعيل إشعار أذكار ما بعد الصلاة"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="updatePrayerSetting({ enabled: Boolean($event) })"
        />
        <v-text-field
          v-if="prayerConfig.enabled"
          :model-value="prayerConfig.delayMinutes"
          type="number"
          min="1"
          max="60"
          label="التذكير بعد الأذان بـ (دقائق)"
          density="compact"
          variant="outlined"
          hide-details
          class="mt-3"
          @change="onDelayChange($event.target.value)"
        />
      </div>
    </v-card>

    <!-- Custom Coordinates Dialog -->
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

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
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

const prayerRows = [
  { key: 'fajr', label: 'الفجر', icon: 'mdi-weather-sunset-up' },
  { key: 'sunrise', label: 'الشروق', icon: 'mdi-white-balance-sunny' },
  { key: 'dhuhr', label: 'الظهر', icon: 'mdi-weather-sunny' },
  { key: 'asr', label: 'العصر', icon: 'mdi-sun-clock-outline' },
  { key: 'maghrib', label: 'المغرب', icon: 'mdi-weather-sunset-down' },
  { key: 'isha', label: 'العشاء', icon: 'mdi-weather-night' },
];

const PRAYER_AR_NAMES = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const heroGradient = computed(() => {
  const next = prayerData.value?.nextPrayer;
  switch (next) {
    case 'fajr':
      return 'linear-gradient(135deg, #0D2622 0%, #16483A 55%, #1E5D47 100%)';
    case 'sunrise':
      return 'linear-gradient(135deg, #164A32 0%, #246844 60%, #7C6024 100%)';
    case 'dhuhr':
      return 'linear-gradient(135deg, #124B30 0%, #1B6B43 60%, #155333 100%)';
    case 'asr':
      return 'linear-gradient(135deg, #144D31 0%, #236B42 60%, #6B5723 100%)';
    case 'maghrib':
      return 'linear-gradient(135deg, #163E2C 0%, #2A4C38 48%, #744424 100%)';
    case 'isha':
    default:
      return 'linear-gradient(135deg, #0C251C 0%, #133B2A 55%, #0F2B21 100%)';
  }
});

const cityItems = computed(() =>
  cities.value.map((c) => ({
    ...c,
    displayName: `${c.name} (${c.country})`,
  }))
);

const hijriDateStr = computed(() => {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(nowMs.value));
  } catch {
    return new Date(nowMs.value).toLocaleDateString('ar-EG');
  }
});

const gregorianDateStr = computed(() =>
  new Date(nowMs.value).toLocaleDateString('ar-EG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
);

const nextPrayerLabel = computed(() => {
  const key = prayerData.value?.nextPrayer;
  return PRAYER_AR_NAMES[key] || '—';
});

const nextPrayerExactTime = computed(() => {
  const iso = prayerData.value?.nextPrayerTime;
  if (!iso) return '';
  return `الأذان الساعة ${formatTime(iso)}`;
});

const countdownText = computed(() => {
  const targetIso = prayerData.value?.nextPrayerTime;
  if (!targetIso) return '--:--:--';
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs.value);
  const totalSec = Math.floor(diff / 1000);
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
});

const windowProgressPercent = computed(() => {
  const times = prayerData.value?.times;
  const nextTimeIso = prayerData.value?.nextPrayerTime;
  if (!times || !nextTimeIso) return 0;
  const nextMs = new Date(nextTimeIso).getTime();
  const orderedMs = prayerRows
    .map((r) => new Date(times[r.key]).getTime())
    .filter((ms) => Number.isFinite(ms));
  const prevMs = orderedMs.filter((ms) => ms <= nowMs.value).pop();
  if (!prevMs || nextMs <= prevMs) return 0;
  const ratio = (nowMs.value - prevMs) / (nextMs - prevMs);
  return Math.max(2, Math.min(100, Math.round(ratio * 100)));
});

function isPrayerPassed(key) {
  const iso = prayerData.value?.times?.[key];
  if (!iso) return false;
  return new Date(iso).getTime() < nowMs.value && prayerData.value?.nextPrayer !== key;
}

function formatTime(isoStr) {
  if (!isoStr) return '--:--';
  return new Date(isoStr).toLocaleTimeString('ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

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

async function onDelayChange(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return;
  await updatePrayerSetting({ delayMinutes: Math.max(1, Math.min(60, Math.floor(num))) });
}

async function onPrePrayerChange(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return;
  await updatePrayerSetting({ prePrayerMinutes: Math.max(1, Math.min(60, Math.floor(num))) });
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

  tickTimer = setInterval(() => {
    nowMs.value = Date.now();
    if (
      prayerData.value?.nextPrayerTime &&
      nowMs.value > new Date(prayerData.value.nextPrayerTime).getTime() + 1000
    ) {
      refreshPrayerTimes();
    }
  }, 1000);
});

onUnmounted(() => {
  if (tickTimer) clearInterval(tickTimer);
});
</script>

<style scoped>
.prayer-hero {
  position: relative;
  overflow: hidden;
  color: #ffffff !important;
  border: 1px solid rgba(226, 189, 93, 0.28) !important;
  box-shadow: var(--athkar-shadow-md) !important;
}

.prayer-ornament {
  position: absolute;
  inset-inline-end: -26px;
  bottom: -26px;
  color: #f3d478;
  opacity: 0.55;
}

.gregorian-sub {
  font-size: 0.7rem !important;
}

.countdown-readout {
  font-size: 2.1rem;
  font-weight: 700;
  line-height: 1.15;
  color: #f4d373;
  letter-spacing: 0.04em;
}

.prayer-row {
  border: 1px solid transparent;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.prayer-row--next {
  background: var(--athkar-emerald-soft);
  border-color: var(--athkar-border-strong);
}

.prayer-row--passed {
  opacity: 0.65;
}

.reminder-tag {
  font-size: 0.68rem !important;
}

.line-height-tight {
  line-height: 1.25;
}

.post-prayer-box {
  background: var(--athkar-emerald-soft);
  border: 1px solid var(--athkar-border);
}

.occasion-row {
  background: var(--athkar-gold-soft);
  border-inline-start: 3px solid rgb(var(--v-theme-secondary));
}
</style>
