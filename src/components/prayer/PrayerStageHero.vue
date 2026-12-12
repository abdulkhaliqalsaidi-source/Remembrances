<script setup>
import { computed } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import { formatCountdownHMS, formatGregorianDate, formatHijriDate, formatTime } from '@/utils/formatters';

const props = defineProps({
  prayerData: { type: Object, default: null },
  cityName: { type: String, default: 'مكة المكرمة' },
  nowMs: { type: Number, required: true },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['scroll-location']);

const PRAYER_AR_NAMES = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const STAGE_LABELS = {
  fajr: 'نسائم الفجر',
  sunrise: 'إشراقة الضحى',
  dhuhr: 'سكينة الظهيرة',
  asr: 'فيء العصر',
  maghrib: 'شفق المغرب',
  isha: 'هدوء العشاء',
};

const STAGE_GRADIENTS = {
  fajr: 'linear-gradient(135deg, #0B2528 0%, #16484A 52%, #1E5D55 100%)',
  sunrise: 'linear-gradient(135deg, #164A32 0%, #246844 55%, #8C6A25 100%)',
  dhuhr: 'linear-gradient(135deg, #10492E 0%, #1B6B43 58%, #145333 100%)',
  asr: 'linear-gradient(135deg, #174B30 0%, #2B6A42 52%, #7D5E24 100%)',
  maghrib: 'linear-gradient(135deg, #241F29 0%, #52392F 48%, #8F4F24 100%)',
  isha: 'linear-gradient(135deg, #09181A 0%, #102D29 55%, #0D2024 100%)',
};

const nextKey = computed(() => props.prayerData?.nextPrayer || 'fajr');
const currentStageKey = computed(() => props.prayerData?.currentPrayer && props.prayerData.currentPrayer !== 'none' ? props.prayerData.currentPrayer : nextKey.value);

const heroGradient = computed(() => STAGE_GRADIENTS[currentStageKey.value] || STAGE_GRADIENTS.isha);
const stageLabel = computed(() => STAGE_LABELS[currentStageKey.value] || 'مواقيت اليوم');
const nextPrayerLabel = computed(() => PRAYER_AR_NAMES[nextKey.value] || '—');

const hijriDateStr = computed(() =>
  formatHijriDate(props.nowMs, { numeralStyle: props.numeralStyle })
);

const gregorianDateStr = computed(() =>
  formatGregorianDate(props.nowMs, { numeralStyle: props.numeralStyle })
);

const countdownText = computed(() => {
  const targetIso = props.prayerData?.nextPrayerTime;
  if (!targetIso) return '--:--:--';
  const diff = Math.max(0, new Date(targetIso).getTime() - props.nowMs);
  return formatCountdownHMS(diff, props.numeralStyle);
});

const nextPrayerExactTime = computed(() => {
  const iso = props.prayerData?.nextPrayerTime;
  if (!iso) return '';
  return `الأذان الساعة ${formatTime(iso, { timeZone: props.prayerData?.timeZone, numeralStyle: props.numeralStyle })}`;
});

const windowProgressPercent = computed(() => {
  const times = props.prayerData?.times;
  const nextTimeIso = props.prayerData?.nextPrayerTime;
  if (!times || !nextTimeIso) return 0;
  const nextMs = new Date(nextTimeIso).getTime();
  const orderedMs = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
    .map((k) => new Date(times[k]).getTime())
    .filter((ms) => Number.isFinite(ms));
  const prevMs = orderedMs.filter((ms) => ms <= props.nowMs).pop();
  if (!prevMs || nextMs <= prevMs) return 0;
  const ratio = (props.nowMs - prevMs) / (nextMs - prevMs);
  return Math.max(2, Math.min(100, Math.round(ratio * 100)));
});

const celestialOrb = computed(() => {
  const t = Math.max(0, Math.min(1, windowProgressPercent.value / 100));
  const angle = Math.PI * (1 - t);
  const cx = 120 + 104 * Math.cos(angle);
  const cy = 50 - 38 * Math.sin(angle);
  return { x: Math.round(cx * 10) / 10, y: Math.round(cy * 10) / 10 };
});
</script>

<template>
  <v-card
    class="prayer-hero pa-4 text-center"
    :style="{ background: heroGradient }"
    rounded="xl"
  >
    <IslamicOrnament variant="filigree" :size="140" class="prayer-ornament" />

    <div class="d-flex align-center justify-space-between ga-2 mb-3 position-relative">
      <div class="text-start">
        <div class="d-flex align-center ga-2 mb-1">
          <span class="stage-badge">{{ stageLabel }}</span>
        </div>
        <div class="text-caption font-weight-bold">{{ hijriDateStr }}</div>
        <div class="text-caption opacity-75 gregorian-sub">{{ gregorianDateStr }}</div>
      </div>

      <v-chip
        size="small"
        variant="flat"
        prepend-icon="mdi-map-marker"
        class="font-weight-bold cursor-pointer hero-gold-pill"
        @click="emit('scroll-location')"
      >
        {{ cityName || 'مكة المكرمة' }}
      </v-chip>
    </div>

    <div class="position-relative my-1">
      <div class="text-caption opacity-85">الصلاة القادمة</div>
      <div class="text-h4 font-weight-bold my-1">{{ nextPrayerLabel }}</div>
      <div class="countdown-readout num-tabular" dir="ltr">
        {{ countdownText }}
      </div>
      <div class="text-caption opacity-80 mt-1 num-tabular" dir="ltr">
        {{ nextPrayerExactTime }}
      </div>
    </div>

    <div class="mt-2 position-relative d-flex justify-center">
      <svg width="240" height="58" viewBox="0 0 240 58" aria-hidden="true">
        <path
          d="M 16 50 A 104 104 0 0 1 224 50"
          fill="none"
          stroke="rgba(255, 255, 255, 0.22)"
          stroke-width="3"
          stroke-dasharray="4 4"
          stroke-linecap="round"
        />
        <circle :cx="celestialOrb.x" :cy="celestialOrb.y" r="9" fill="rgba(245, 216, 126, 0.28)" />
        <circle :cx="celestialOrb.x" :cy="celestialOrb.y" r="5" fill="#F5D87E" />
      </svg>
    </div>
  </v-card>
</template>

<style scoped>
.prayer-hero {
  position: relative;
  overflow: hidden;
  color: #ffffff !important;
  border: 1px solid rgba(226, 189, 93, 0.28) !important;
  box-shadow: var(--athkar-shadow-md) !important;
  transition: background 0.4s ease;
}

.prayer-ornament {
  position: absolute;
  inset-inline-end: -24px;
  bottom: -24px;
  color: #f3d478;
  opacity: 0.5;
}

.stage-badge {
  display: inline-flex;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.66rem;
  font-weight: 700;
  background: rgba(245, 216, 126, 0.2);
  color: #f6dc8a;
  border: 1px solid rgba(245, 216, 126, 0.34);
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
</style>
