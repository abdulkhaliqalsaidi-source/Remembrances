<script setup>
import SectionCard from '@/components/common/SectionCard.vue';
import { formatNumber, formatRemainingDuration, formatTime } from '@/utils/formatters';

const props = defineProps({
  prayerData: { type: Object, default: null },
  prayerConfig: { type: Object, required: true },
  nowMs: { type: Number, required: true },
  numeralStyle: { type: String, default: 'latn' },
});

const PRAYER_ROWS = [
  { key: 'fajr', label: 'الفجر', icon: 'mdi-weather-sunset-up' },
  { key: 'sunrise', label: 'الشروق', icon: 'mdi-white-balance-sunny' },
  { key: 'dhuhr', label: 'الظهر', icon: 'mdi-weather-sunny' },
  { key: 'asr', label: 'العصر', icon: 'mdi-sun-clock-outline' },
  { key: 'maghrib', label: 'المغرب', icon: 'mdi-weather-sunset-down' },
  { key: 'isha', label: 'العشاء', icon: 'mdi-weather-night' },
];

function isNext(key) {
  return props.prayerData?.nextPrayer === key;
}

function isPassed(key) {
  const iso = props.prayerData?.times?.[key];
  if (!iso) return false;
  return new Date(iso).getTime() < props.nowMs && !isNext(key);
}

function rowTime(key) {
  return formatTime(props.prayerData?.times?.[key], {
    timeZone: props.prayerData?.timeZone,
    numeralStyle: props.numeralStyle,
  });
}

function remainingForNext() {
  const iso = props.prayerData?.nextPrayerTime;
  if (!iso) return '';
  return formatRemainingDuration(new Date(iso).getTime() - props.nowMs, {
    compact: false,
    numeralStyle: props.numeralStyle,
  });
}
</script>

<template>
  <SectionCard title="الخط الزمني للصلوات" icon="mdi-mosque">
    <template #actions>
      <v-chip
        v-if="prayerConfig.enabled"
        size="x-small"
        color="primary"
        variant="tonal"
        prepend-icon="mdi-bell-ring-outline"
        class="num-tabular"
      >
        تذكير +{{ formatNumber(prayerConfig.delayMinutes, { numeralStyle }) }} د
      </v-chip>
    </template>

    <div class="timeline-list">
      <div
        v-for="(row, idx) in PRAYER_ROWS"
        :key="row.key"
        class="timeline-item"
        :class="{
          'timeline-item--next': isNext(row.key),
          'timeline-item--passed': isPassed(row.key),
        }"
      >
        <!-- Vertical Spine & Node -->
        <div class="timeline-rail" aria-hidden="true">
          <div class="timeline-node">
            <v-icon
              v-if="isPassed(row.key)"
              icon="mdi-check"
              size="12"
              color="success"
            />
            <span v-else-if="isNext(row.key)" class="node-pulse" />
          </div>
          <div v-if="idx < PRAYER_ROWS.length - 1" class="timeline-line" />
        </div>

        <!-- Prayer Card Row -->
        <div class="timeline-content d-flex align-center justify-space-between pa-2 px-3 rounded-xl">
          <div class="d-flex align-center ga-3">
            <v-avatar
              size="34"
              rounded="lg"
              :color="isNext(row.key) ? 'primary' : 'surface-variant'"
              :variant="isNext(row.key) ? 'flat' : 'tonal'"
            >
              <v-icon
                :icon="row.icon"
                size="18"
                :color="isNext(row.key) ? undefined : 'primary'"
              />
            </v-avatar>

            <div>
              <div class="d-flex align-center flex-wrap ga-2">
                <span
                  class="text-body-2"
                  :class="isNext(row.key) ? 'font-weight-bold text-primary' : 'font-weight-medium'"
                >
                  {{ row.label }}
                </span>
                <v-chip
                  v-if="isNext(row.key)"
                  size="x-small"
                  color="secondary"
                  variant="flat"
                  class="font-weight-bold num-tabular"
                >
                  بعد {{ remainingForNext() }}
                </v-chip>
              </div>
              <div
                v-if="row.key !== 'sunrise' && (prayerConfig.enabled || prayerConfig.prePrayerEnabled || prayerConfig.adhanAlertEnabled)"
                class="text-caption text-medium-emphasis reminder-tag num-tabular"
              >
                <span v-if="prayerConfig.prePrayerEnabled">
                  قبلها {{ formatNumber(prayerConfig.prePrayerMinutes, { numeralStyle }) }}د
                </span>
                <span v-if="prayerConfig.prePrayerEnabled && prayerConfig.enabled"> • </span>
                <span v-if="prayerConfig.enabled">
                  الأذكار +{{ formatNumber(prayerConfig.delayMinutes, { numeralStyle }) }}د
                </span>
              </div>
            </div>
          </div>

          <span
            class="text-body-1 font-weight-bold num-tabular"
            :class="isNext(row.key) ? 'text-primary' : 'text-high-emphasis'"
            dir="ltr"
          >
            {{ rowTime(row.key) }}
          </span>
        </div>
      </div>
    </div>
  </SectionCard>
</template>

<style scoped>
.timeline-list {
  display: flex;
  flex-direction: column;
}

.timeline-item {
  display: flex;
  align-items: stretch;
  gap: 10px;
}

.timeline-rail {
  width: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  padding-top: 14px;
}

.timeline-node {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid var(--athkar-border-strong);
  background: rgb(var(--v-theme-surface));
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.timeline-item--next .timeline-node {
  border-color: rgb(var(--v-theme-primary));
  background: var(--athkar-emerald-soft);
}

.timeline-item--passed .timeline-node {
  border-color: rgba(26, 122, 68, 0.45);
}

.node-pulse {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgb(var(--v-theme-primary));
}

.timeline-line {
  width: 2px;
  flex-grow: 1;
  min-height: 14px;
  background: var(--athkar-border);
  margin: 3px 0;
}

.timeline-content {
  flex-grow: 1;
  border: 1px solid transparent;
  margin-bottom: 6px;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.timeline-item--next .timeline-content {
  background: var(--athkar-emerald-soft);
  border-color: var(--athkar-border-strong);
}

.timeline-item--passed .timeline-content {
  opacity: 0.68;
}

.reminder-tag {
  font-size: 0.68rem !important;
}
</style>
