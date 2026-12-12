<script setup>
import { onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import SectionCard from '@/components/common/SectionCard.vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  settings: { type: Object, required: true },
  numeralStyle: { type: String, default: 'latn' },
  isPhoneMode: { type: Boolean, default: false },
  platform: { type: String, default: 'win32' },
});

const emit = defineEmits(['update', 'update-nested']);
const router = useRouter();

const RANDOM_PRESETS = [1, 2, 3, 5, 15, 30, 60];

const TOAST_POSITIONS = [
  { value: 'bottom-right', label: 'أسفل يمين الشاشة' },
  { value: 'bottom-left', label: 'أسفل يسار الشاشة' },
  { value: 'top-right', label: 'أعلى يمين الشاشة' },
  { value: 'top-left', label: 'أعلى يسار الشاشة' },
];

const TOAST_DURATIONS = [5, 10, 15, 30, 60];
let intervalDebounce = null;

function onCustomIntervalInput(val) {
  clearTimeout(intervalDebounce);
  intervalDebounce = setTimeout(() => {
    onCustomIntervalChange(val);
  }, 350);
}

function onCustomIntervalChange(val) {
  clearTimeout(intervalDebounce);
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0.5) return;
  const clamped = Math.max(0.5, Math.min(480, Math.round(num * 2) / 2));
  emit('update-nested', 'randomReminder', { intervalMinutes: clamped });
}

function onPrayerDelayChange(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return;
  const clamped = Math.max(1, Math.min(60, Math.floor(num)));
  emit('update-nested', 'postPrayerReminder', { delayMinutes: clamped });
}

onUnmounted(() => {
  clearTimeout(intervalDebounce);
});
</script>

<template>
  <SectionCard
    title="التذكير والإشعارات"
    subtitle="ضبط التردد اليومي، أوقات الصباح والمساء، وشكل البطاقة"
    icon="mdi-bell-ring-outline"
  >
    <div class="settings-rows">
      <!-- 1. Random Reminder -->
      <div class="setting-block">
        <div class="setting-row">
          <div class="setting-row-meta">
            <div class="setting-row-title">ذكر عشوائي دوري</div>
            <div class="setting-row-sub">تنبيه متجدد دون تكرار الذكر مرتين متتاليتين</div>
          </div>
          <v-switch
            :model-value="settings.randomReminder.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="emit('update-nested', 'randomReminder', { enabled: Boolean($event) })"
          />
        </div>

        <v-expand-transition>
          <div v-if="settings.randomReminder.enabled" class="setting-sub-area">
            <div class="d-flex align-center ga-1 flex-wrap mb-2">
              <v-chip
                v-for="preset in RANDOM_PRESETS"
                :key="preset"
                size="small"
                :color="settings.randomReminder.intervalMinutes === preset ? 'primary' : 'default'"
                :variant="settings.randomReminder.intervalMinutes === preset ? 'flat' : 'tonal'"
                class="num-tabular"
                @click="emit('update-nested', 'randomReminder', { intervalMinutes: preset })"
              >
                {{ formatNumber(preset, { numeralStyle }) }} د
              </v-chip>
            </div>
            <v-text-field
              :model-value="settings.randomReminder.intervalMinutes"
              type="number"
              min="0.5"
              max="480"
              step="0.5"
              label="فترة مخصصة بالدقائق (0.5 – 480)"
              density="compact"
              variant="outlined"
              hide-details
              @update:model-value="onCustomIntervalInput($event)"
              @change="onCustomIntervalChange($event.target.value)"
            />
          </div>
        </v-expand-transition>
      </div>

      <v-divider />

      <!-- 2. Morning & Evening -->
      <div class="setting-block">
        <div class="setting-row">
          <div class="setting-row-meta">
            <div class="setting-row-title">أذكار الصباح والمساء</div>
            <div class="setting-row-sub">تذكير يومي في الموعدين المحددين</div>
          </div>
          <v-switch
            :model-value="settings.morningEveningReminder.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="emit('update-nested', 'morningEveningReminder', { enabled: Boolean($event) })"
          />
        </div>

        <v-expand-transition>
          <v-row v-if="settings.morningEveningReminder.enabled" dense class="setting-sub-area">
            <v-col cols="6">
              <v-text-field
                :model-value="settings.morningEveningReminder.morningTime"
                type="time"
                label="وقت الصباح"
                density="compact"
                variant="outlined"
                hide-details
                @change="emit('update-nested', 'morningEveningReminder', { morningTime: $event.target.value })"
              />
            </v-col>
            <v-col cols="6">
              <v-text-field
                :model-value="settings.morningEveningReminder.eveningTime"
                type="time"
                label="وقت المساء"
                density="compact"
                variant="outlined"
                hide-details
                @change="emit('update-nested', 'morningEveningReminder', { eveningTime: $event.target.value })"
              />
            </v-col>
          </v-row>
        </v-expand-transition>
      </div>

      <v-divider />

      <!-- 3. Post-Prayer -->
      <div class="setting-block">
        <div class="setting-row">
          <div class="setting-row-meta">
            <div class="setting-row-title">أذكار ما بعد الصلاة</div>
            <div class="setting-row-sub">
              وفق مواقيت {{ settings.postPrayerReminder.cityName || 'مكة المكرمة' }}
            </div>
          </div>
          <v-switch
            :model-value="settings.postPrayerReminder.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="emit('update-nested', 'postPrayerReminder', { enabled: Boolean($event) })"
          />
        </div>

        <v-expand-transition>
          <div v-if="settings.postPrayerReminder.enabled" class="setting-sub-area">
            <v-text-field
              :model-value="settings.postPrayerReminder.delayMinutes"
              type="number"
              min="1"
              max="60"
              label="التذكير بعد الأذان بـ (دقائق)"
              density="compact"
              variant="outlined"
              hide-details
              class="mb-2"
              @change="onPrayerDelayChange($event.target.value)"
            />
            <v-btn
              size="x-small"
              variant="text"
              color="primary"
              prepend-icon="mdi-mosque"
              class="px-0"
              @click="router.push('/prayer')"
            >
              تعديل المدينة وطريقة الحساب من تبويب «الصلاة»
            </v-btn>
          </div>
        </v-expand-transition>
      </div>

      <template v-if="platform !== 'android'">
        <v-divider />

        <!-- 4. Notification Style -->
        <div class="setting-block py-3">
          <div class="setting-row-title mb-1">نمط عرض الإشعار</div>
          <div class="setting-row-sub mb-3">اختر بين إشعار النظام الافتراضي أو بطاقة الذكر العائمة</div>

          <v-row dense>
            <v-col cols="6">
              <button
                type="button"
                class="style-choice w-100 pa-3 rounded-xl text-center"
                :class="{ 'style-choice--active': settings.notificationStyle === 'native' }"
                @click="emit('update', { notificationStyle: 'native' })"
              >
                <div class="wireframe-preview mx-auto mb-2">
                  <div class="wf-bar wf-bar--short" />
                  <div class="wf-bar wf-bar--long" />
                </div>
                <div class="text-caption font-weight-bold">إشعار النظام</div>
                <div class="text-caption text-medium-emphasis choice-sub">
                  {{ isPhoneMode ? 'إشعار الهاتف الأصلي' : 'إشعار ويندوز الأصلي' }}
                </div>
              </button>
            </v-col>
            <v-col cols="6">
              <button
                type="button"
                class="style-choice w-100 pa-3 rounded-xl text-center"
                :class="{ 'style-choice--active': settings.notificationStyle === 'custom' }"
                @click="emit('update', { notificationStyle: 'custom' })"
              >
                <div class="wireframe-preview wireframe-preview--custom mx-auto mb-2">
                  <div class="wf-bar wf-bar--gold" />
                  <div class="wf-bar wf-bar--long" />
                  <div class="d-flex ga-1 mt-1">
                    <span class="wf-pill" />
                    <span class="wf-pill wf-pill--outline" />
                  </div>
                </div>
                <div class="text-caption font-weight-bold">نافذة مخصصة</div>
                <div class="text-caption text-medium-emphasis choice-sub">بطاقة عائمة بزر قرأته / التالي</div>
              </button>
            </v-col>
          </v-row>

          <v-expand-transition>
            <div v-if="settings.notificationStyle === 'custom'" class="mt-3 pt-2">
              <v-select
                :model-value="settings.toastConfig?.position || 'bottom-right'"
                :items="TOAST_POSITIONS"
                item-title="label"
                item-value="value"
                label="موضع ظهور الإشعار"
                density="compact"
                variant="outlined"
                hide-details
                class="mb-2"
                @update:model-value="emit('update-nested', 'toastConfig', { position: $event })"
              />
              <div class="d-flex align-center justify-space-between flex-wrap ga-2">
                <span class="text-caption text-medium-emphasis">مدة بقاء الإشعار:</span>
                <div class="d-flex align-center ga-1 flex-wrap">
                  <v-chip
                    v-for="sec in TOAST_DURATIONS"
                    :key="sec"
                    size="small"
                    :color="(settings.toastConfig?.durationSeconds || 15) === sec ? 'primary' : 'default'"
                    :variant="(settings.toastConfig?.durationSeconds || 15) === sec ? 'flat' : 'tonal'"
                    class="num-tabular"
                    @click="emit('update-nested', 'toastConfig', { durationSeconds: sec })"
                  >
                    {{ formatNumber(sec, { numeralStyle }) }} ث
                  </v-chip>
                </div>
              </div>
            </div>
          </v-expand-transition>
        </div>
      </template>

      <v-divider />

      <!-- 5. Islamic Occasions -->
      <div class="setting-block">
        <div class="setting-row">
          <div class="setting-row-meta">
            <div class="setting-row-title">المناسبات الإسلامية</div>
            <div class="setting-row-sub">سورة الكهف والصلاة على النبي ﷺ الجمعة، الصيام، والأيام البيض</div>
          </div>
          <v-switch
            :model-value="settings.occasionsReminder?.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="emit('update-nested', 'occasionsReminder', { enabled: Boolean($event) })"
          />
        </div>

        <v-expand-transition>
          <div v-if="settings.occasionsReminder?.enabled" class="setting-sub-area">
            <v-switch
              :model-value="settings.occasionsReminder?.fridayKahf"
              label="تذكير بسورة الكهف يوم الجمعة"
              color="primary"
              density="compact"
              hide-details
              @update:model-value="emit('update-nested', 'occasionsReminder', { fridayKahf: Boolean($event) })"
            />
            <v-switch
              :model-value="settings.occasionsReminder?.fridaySalawat"
              label="تذكير بالصلاة على النبي ﷺ يوم الجمعة"
              color="primary"
              density="compact"
              hide-details
              @update:model-value="emit('update-nested', 'occasionsReminder', { fridaySalawat: Boolean($event) })"
            />
            <v-switch
              :model-value="settings.occasionsReminder?.mondayThursdayFasting"
              label="تذكير بصيام الإثنين والخميس (ليلتها)"
              color="primary"
              density="compact"
              hide-details
              @update:model-value="emit('update-nested', 'occasionsReminder', { mondayThursdayFasting: Boolean($event) })"
            />
            <v-switch
              :model-value="settings.occasionsReminder?.whiteDaysFasting"
              label="تذكير بصيام الأيام البيض (13–15 هجري)"
              color="primary"
              density="compact"
              hide-details
              @update:model-value="emit('update-nested', 'occasionsReminder', { whiteDaysFasting: Boolean($event) })"
            />
            <v-text-field
              :model-value="settings.occasionsReminder?.reminderTime || '09:00'"
              type="time"
              label="وقت إرسال تذكير المناسبات"
              density="compact"
              variant="outlined"
              hide-details
              class="mt-2"
              @change="emit('update-nested', 'occasionsReminder', { reminderTime: $event.target.value })"
            />
          </div>
        </v-expand-transition>
      </div>
    </div>
  </SectionCard>
</template>

<style scoped>
.settings-rows {
  display: flex;
  flex-direction: column;
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 0;
}

.setting-row-meta {
  flex: 1;
  min-width: 0;
}

.setting-row-title {
  font-size: 0.875rem;
  font-weight: 700;
  color: rgb(var(--v-theme-on-surface));
}

.setting-row-sub {
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), 0.68);
  margin-top: 2px;
}

.setting-sub-area {
  padding: 4px 0 12px;
  padding-inline-start: 12px;
}

.style-choice {
  appearance: none;
  font-family: inherit;
  color: rgb(var(--v-theme-on-surface));
  border: 1.5px solid var(--athkar-border);
  background: rgb(var(--v-theme-surface));
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.style-choice:hover {
  border-color: var(--athkar-border-strong);
}

.style-choice:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.style-choice--active {
  border-color: rgb(var(--v-theme-primary));
  background: var(--athkar-emerald-soft);
}

.choice-sub {
  font-size: 0.68rem !important;
}

.wireframe-preview {
  width: 72px;
  height: 40px;
  border-radius: 8px;
  border: 1px solid var(--athkar-border-strong);
  background: rgb(var(--v-theme-surface));
  padding: 6px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
}

.wireframe-preview--custom {
  border-color: var(--athkar-gold-border);
}

.wf-bar {
  height: 4px;
  border-radius: 99px;
  background: var(--athkar-border-strong);
}

.wf-bar--short {
  width: 55%;
}

.wf-bar--long {
  width: 90%;
}

.wf-bar--gold {
  width: 60%;
  background: rgb(var(--v-theme-secondary));
}

.wf-pill {
  flex: 1;
  height: 6px;
  border-radius: 99px;
  background: rgb(var(--v-theme-primary));
}

.wf-pill--outline {
  background: var(--athkar-gold-soft);
}
</style>
