<template>
  <v-container class="py-3 px-3" fluid>
    <!-- Live Scheduler Status Card -->
    <v-card class="athkar-hero-card pa-4 mb-3" rounded="xl">
      <IslamicOrnament variant="filigree" :size="118" class="settings-ornament" />

      <div class="d-flex align-center justify-space-between ga-2 mb-2 position-relative">
        <div class="d-flex align-center ga-2">
          <v-avatar color="rgba(255,255,255,0.16)" size="36" rounded="lg">
            <v-icon :icon="statusInfo.icon" size="20" color="#F3D478" />
          </v-avatar>
          <div>
            <div class="text-subtitle-2 font-weight-bold">{{ statusInfo.title }}</div>
            <div class="text-caption opacity-85">{{ statusInfo.subtitle }}</div>
          </div>
        </div>

        <v-btn
          size="small"
          variant="flat"
          rounded="pill"
          prepend-icon="mdi-bell-check-outline"
          class="font-weight-bold hero-gold-pill"
          @click="sendTestNotification"
        >
          تجربة الإشعار
        </v-btn>
      </div>

      <div class="d-flex align-center justify-space-between flex-wrap ga-2 mt-3 pt-2 status-bar-actions position-relative">
        <template v-if="appStore.isPaused">
          <span class="text-caption opacity-90">
            متوقف حتى {{ formatPauseTime(settings.pauseUntil) }}
          </span>
          <v-btn
            size="x-small"
            color="warning"
            variant="flat"
            rounded="pill"
            prepend-icon="mdi-play"
            @click="appStore.resumeReminders()"
          >
            استئناف الآن
          </v-btn>
        </template>
        <template v-else>
          <span class="text-caption opacity-85">إيقاف مؤقت سريع:</span>
          <div class="d-flex align-center ga-1">
            <v-btn
              size="x-small"
              variant="tonal"
              color="white"
              rounded="pill"
              @click="appStore.pauseReminders('1h')"
            >
              لمدة ساعة
            </v-btn>
            <v-btn
              size="x-small"
              variant="tonal"
              color="white"
              rounded="pill"
              @click="appStore.pauseReminders('tomorrow')"
            >
              حتى الغد
            </v-btn>
          </div>
        </template>
      </div>
    </v-card>

    <!-- 1. Reminder Modes -->
    <v-card class="athkar-surface-card pa-4 mb-3" color="surface" rounded="xl">
      <div class="d-flex align-center ga-2 mb-3">
        <v-avatar color="surface-variant" size="32" rounded="lg">
          <v-icon icon="mdi-bell-ring-outline" size="18" color="primary" />
        </v-avatar>
        <h2 class="text-subtitle-1 font-weight-bold text-primary">
          أنماط التذكير والإشعارات
        </h2>
      </div>

      <!-- Random Interval Reminder -->
      <div class="setting-panel pa-3 rounded-xl mb-3">
        <div class="d-flex align-center justify-space-between">
          <div>
            <div class="text-body-2 font-weight-bold">ذكر عشوائي دوري</div>
            <div class="text-caption text-medium-emphasis">تنبيه متجدد دون تكرار متتالٍ</div>
          </div>
          <v-switch
            :model-value="settings.randomReminder.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('randomReminder', { enabled: Boolean($event) })"
          />
        </div>

        <div v-if="settings.randomReminder.enabled" class="mt-3 pt-2 panel-inner">
          <div class="d-flex align-center ga-1 flex-wrap mb-2">
            <v-chip
              v-for="preset in randomPresets"
              :key="preset.value"
              size="small"
              :color="settings.randomReminder.intervalMinutes === preset.value ? 'primary' : 'default'"
              :variant="settings.randomReminder.intervalMinutes === preset.value ? 'flat' : 'tonal'"
              @click="updateNested('randomReminder', { intervalMinutes: preset.value })"
            >
              {{ preset.label }}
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
      </div>

      <!-- Morning & Evening Reminder -->
      <div class="setting-panel pa-3 rounded-xl mb-3">
        <div class="d-flex align-center justify-space-between">
          <div>
            <div class="text-body-2 font-weight-bold">أذكار الصباح والمساء</div>
            <div class="text-caption text-medium-emphasis">تذكير يومي في الأوقات المحددة</div>
          </div>
          <v-switch
            :model-value="settings.morningEveningReminder.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('morningEveningReminder', { enabled: Boolean($event) })"
          />
        </div>

        <v-row v-if="settings.morningEveningReminder.enabled" dense class="mt-2 pt-2 panel-inner">
          <v-col cols="6">
            <v-text-field
              :model-value="settings.morningEveningReminder.morningTime"
              type="time"
              label="وقت الصباح"
              density="compact"
              variant="outlined"
              hide-details
              @change="updateNested('morningEveningReminder', { morningTime: $event.target.value })"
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
              @change="updateNested('morningEveningReminder', { eveningTime: $event.target.value })"
            />
          </v-col>
        </v-row>
      </div>

      <!-- Post-Prayer Reminder -->
      <div class="setting-panel pa-3 rounded-xl mb-4">
        <div class="d-flex align-center justify-space-between">
          <div>
            <div class="text-body-2 font-weight-bold">أذكار ما بعد الصلاة</div>
            <div class="text-caption text-medium-emphasis">
              حسب مواقيت {{ settings.postPrayerReminder.cityName || 'مكة المكرمة' }}
            </div>
          </div>
          <v-switch
            :model-value="settings.postPrayerReminder.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('postPrayerReminder', { enabled: Boolean($event) })"
          />
        </div>

        <div v-if="settings.postPrayerReminder.enabled" class="mt-2 pt-2 panel-inner">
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
      </div>

      <!-- Visual Notification Style Picker -->
      <div class="text-caption font-weight-bold text-medium-emphasis mb-2">
        نمط عرض الإشعار
      </div>
      <v-row dense>
        <v-col cols="6">
          <div
            class="choice-card pa-3 rounded-xl text-center cursor-pointer"
            :class="{ 'choice-card--active': settings.notificationStyle === 'native' }"
            @click="appStore.updateSettings({ notificationStyle: 'native' })"
          >
            <div class="wireframe-preview mx-auto mb-2">
              <div class="wf-bar wf-bar--short" />
              <div class="wf-bar wf-bar--long" />
            </div>
            <div class="text-caption font-weight-bold">إشعار ويندوز</div>
            <div class="text-caption text-medium-emphasis choice-sub">إشعار النظام الأصلي</div>
          </div>
        </v-col>
        <v-col cols="6">
          <div
            class="choice-card pa-3 rounded-xl text-center cursor-pointer"
            :class="{ 'choice-card--active': settings.notificationStyle === 'custom' }"
            @click="appStore.updateSettings({ notificationStyle: 'custom' })"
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
            <div class="text-caption text-medium-emphasis choice-sub">بطاقة عائمة بزر قرأته/التالي</div>
          </div>
        </v-col>
      </v-row>

      <!-- Custom Toast Position & Duration -->
      <div
        v-if="settings.notificationStyle === 'custom'"
        class="setting-panel pa-3 rounded-xl mt-3"
      >
        <div class="text-caption font-weight-bold text-primary mb-2">إعدادات النافذة المخصّصة</div>
        <v-select
          :model-value="settings.toastConfig?.position || 'bottom-right'"
          :items="toastPositionOptions"
          item-title="label"
          item-value="value"
          label="موضع ظهور الإشعار"
          density="compact"
          variant="outlined"
          hide-details
          class="mb-2"
          @update:model-value="updateNested('toastConfig', { position: $event })"
        />
        <div class="text-caption text-medium-emphasis mb-1">مدة بقاء الإشعار</div>
        <div class="d-flex align-center ga-1 flex-wrap">
          <v-chip
            v-for="sec in toastDurationPresets"
            :key="sec"
            size="small"
            :color="(settings.toastConfig?.durationSeconds || 15) === sec ? 'primary' : 'default'"
            :variant="(settings.toastConfig?.durationSeconds || 15) === sec ? 'flat' : 'tonal'"
            @click="updateNested('toastConfig', { durationSeconds: sec })"
          >
            {{ sec }} ث
          </v-chip>
        </div>
      </div>

      <!-- Islamic Occasions Reminders -->
      <div class="setting-panel pa-3 rounded-xl mt-3">
        <div class="d-flex align-center justify-space-between">
          <div>
            <div class="text-body-2 font-weight-bold">تذكيرات المناسبات الإسلامية</div>
            <div class="text-caption text-medium-emphasis">سورة الكهف، الصيام، والأيام البيض</div>
          </div>
          <v-switch
            :model-value="settings.occasionsReminder?.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('occasionsReminder', { enabled: Boolean($event) })"
          />
        </div>

        <div v-if="settings.occasionsReminder?.enabled" class="mt-2 pt-2 panel-inner">
          <v-switch
            :model-value="settings.occasionsReminder?.fridayKahf"
            label="تذكير بسورة الكهف يوم الجمعة"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('occasionsReminder', { fridayKahf: Boolean($event) })"
          />
          <v-switch
            :model-value="settings.occasionsReminder?.fridaySalawat"
            label="تذكير بالصلاة على النبي ﷺ يوم الجمعة"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('occasionsReminder', { fridaySalawat: Boolean($event) })"
          />
          <v-switch
            :model-value="settings.occasionsReminder?.mondayThursdayFasting"
            label="تذكير بصيام الإثنين والخميس (ليلتها)"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('occasionsReminder', { mondayThursdayFasting: Boolean($event) })"
          />
          <v-switch
            :model-value="settings.occasionsReminder?.whiteDaysFasting"
            label="تذكير بصيام الأيام البيض (13–15 هجري)"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('occasionsReminder', { whiteDaysFasting: Boolean($event) })"
          />
          <v-text-field
            :model-value="settings.occasionsReminder?.reminderTime || '09:00'"
            type="time"
            label="وقت إرسال تذكير المناسبات"
            density="compact"
            variant="outlined"
            hide-details
            class="mt-2"
            @change="updateNested('occasionsReminder', { reminderTime: $event.target.value })"
          />
        </div>
      </div>
    </v-card>

    <!-- 2. Quiet Hours & Sound -->
    <v-card class="athkar-surface-card pa-4 mb-3" color="surface" rounded="xl">
      <div class="d-flex align-center ga-2 mb-3">
        <v-avatar color="surface-variant" size="32" rounded="lg">
          <v-icon icon="mdi-moon-waning-crescent" size="18" color="primary" />
        </v-avatar>
        <h2 class="text-subtitle-1 font-weight-bold text-primary">
          ساعات الصمت والصوت
        </h2>
      </div>

      <div class="setting-panel pa-3 rounded-xl mb-3">
        <div class="d-flex align-center justify-space-between">
          <div>
            <div class="text-body-2 font-weight-bold">ساعات الصمت (عدم الإزعاج)</div>
            <div class="text-caption text-medium-emphasis">إيقاف التنبيهات تلقائياً خلال هذه الفترة</div>
          </div>
          <v-switch
            :model-value="settings.quietHours.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('quietHours', { enabled: Boolean($event) })"
          />
        </div>

        <v-row v-if="settings.quietHours.enabled" dense class="mt-2 pt-2 panel-inner">
          <v-col cols="6">
            <v-text-field
              :model-value="settings.quietHours.start"
              type="time"
              label="من الساعة"
              density="compact"
              variant="outlined"
              hide-details
              @change="updateNested('quietHours', { start: $event.target.value })"
            />
          </v-col>
          <v-col cols="6">
            <v-text-field
              :model-value="settings.quietHours.end"
              type="time"
              label="إلى الساعة"
              density="compact"
              variant="outlined"
              hide-details
              @change="updateNested('quietHours', { end: $event.target.value })"
            />
          </v-col>
        </v-row>
      </div>

      <div class="setting-panel pa-3 rounded-xl">
        <div class="d-flex align-center justify-space-between">
          <div>
            <div class="text-body-2 font-weight-bold">صوت تنبيه هادئ</div>
            <div class="text-caption text-medium-emphasis">نغمة لطيفة عند الإشعار أو تمام التسبيح</div>
          </div>
          <v-switch
            :model-value="settings.soundEnabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="appStore.updateSettings({ soundEnabled: Boolean($event) })"
          />
        </div>

        <div v-if="settings.soundEnabled" class="d-flex align-center ga-2 mt-3 pt-2 panel-inner">
          <v-select
            :model-value="settings.soundTone"
            :items="SOUND_TONES"
            item-title="label"
            item-value="value"
            label="نغمة التذكير"
            density="compact"
            variant="outlined"
            hide-details
            class="flex-grow-1"
            @update:model-value="onSelectTone($event)"
          />
          <v-btn
            icon="mdi-volume-high"
            variant="tonal"
            color="primary"
            size="small"
            title="استماع للنغمة"
            @click="playNotificationChime(settings.soundTone)"
          />
        </div>
      </div>
    </v-card>

    <!-- 3. Appearance & Font Size -->
    <v-card class="athkar-surface-card pa-4 mb-3" color="surface" rounded="xl">
      <div class="d-flex align-center ga-2 mb-3">
        <v-avatar color="surface-variant" size="32" rounded="lg">
          <v-icon icon="mdi-palette-outline" size="18" color="primary" />
        </v-avatar>
        <h2 class="text-subtitle-1 font-weight-bold text-primary">
          المظهر وحجم الخط
        </h2>
      </div>

      <!-- Visual Theme Swatches -->
      <div class="text-caption font-weight-bold text-medium-emphasis mb-2">سمة التطبيق</div>
      <v-row dense class="mb-4">
        <v-col
          v-for="t in themeOptions"
          :key="t.value"
          cols="4"
        >
          <div
            class="choice-card pa-2 text-center rounded-xl cursor-pointer"
            :class="{ 'choice-card--active': settings.theme === t.value }"
            @click="appStore.updateSettings({ theme: t.value })"
          >
            <div class="theme-swatch mx-auto mb-1" :class="`theme-swatch--${t.value}`">
              <v-icon :icon="t.icon" size="16" :color="t.iconColor" />
            </div>
            <div class="text-caption font-weight-bold">{{ t.label }}</div>
          </div>
        </v-col>
      </v-row>

      <!-- Font Scale Selector + Live Preview -->
      <div class="text-caption font-weight-bold text-medium-emphasis mb-2">
        حجم خط الأذكار (4 مستويات)
      </div>
      <v-btn-toggle
        :model-value="settings.fontScale"
        mandatory
        color="primary"
        variant="outlined"
        density="compact"
        divided
        class="w-100 mb-3"
        @update:model-value="appStore.updateSettings({ fontScale: Number($event) })"
      >
        <v-btn :value="1" class="flex-grow-1" size="small">صغير</v-btn>
        <v-btn :value="2" class="flex-grow-1" size="small">متوسط</v-btn>
        <v-btn :value="3" class="flex-grow-1" size="small">كبير</v-btn>
        <v-btn :value="4" class="flex-grow-1" size="small">كبير جداً</v-btn>
      </v-btn-toggle>

      <div class="preview-thikr-card pa-3 rounded-xl">
        <div class="athkar-text text-high-emphasis text-center mb-1">
          سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ
        </div>
        <div class="athkar-virtue text-medium-emphasis text-center">
          كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن.
        </div>
      </div>
    </v-card>

    <!-- 4. System & Backup -->
    <v-card class="athkar-surface-card pa-4 mb-3" color="surface" rounded="xl">
      <div class="d-flex align-center ga-2 mb-3">
        <v-avatar color="surface-variant" size="32" rounded="lg">
          <v-icon icon="mdi-laptop" size="18" color="primary" />
        </v-avatar>
        <h2 class="text-subtitle-1 font-weight-bold text-primary">
          النظام والنسخ الاحتياطي
        </h2>
      </div>

      <div class="setting-panel pa-3 rounded-xl mb-3">
        <div class="d-flex align-center justify-space-between mb-2">
          <div class="pe-2">
            <div class="text-body-2 font-weight-bold">التشغيل التلقائي مع ويندوز</div>
            <div class="text-caption text-medium-emphasis">يعمل تلقائياً في الخلفية عند الإقلاع</div>
          </div>
          <v-switch
            :model-value="settings.autoLaunch"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="appStore.updateSettings({ autoLaunch: Boolean($event) })"
          />
        </div>

        <v-divider class="my-2" />

        <div class="d-flex align-center justify-space-between">
          <div class="pe-2">
            <div class="text-body-2 font-weight-bold">البدء مصغراً في شريط النظام</div>
            <div class="text-caption text-medium-emphasis">إخفاء النافذة تلقائياً في Tray عند الفتح</div>
          </div>
          <v-switch
            :model-value="settings.startMinimized"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="appStore.updateSettings({ startMinimized: Boolean($event) })"
          />
        </div>

        <v-divider class="my-2" />

        <div class="d-flex align-center justify-space-between">
          <div class="pe-2">
            <div class="text-body-2 font-weight-bold">كتم الإشعارات في وضع ملء الشاشة</div>
            <div class="text-caption text-medium-emphasis">إيقاف التنبيهات تلقائياً أثناء العروض والاجتماعات</div>
          </div>
          <v-switch
            :model-value="settings.fullscreenDnd"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="appStore.updateSettings({ fullscreenDnd: Boolean($event) })"
          />
        </div>

        <v-divider class="my-2" />

        <div class="d-flex align-center justify-space-between">
          <div class="pe-2">
            <div class="text-body-2 font-weight-bold">اختصار لوحة المفاتيح العام</div>
            <div class="text-caption text-medium-emphasis">إظهار أو إخفاء التطبيق من أي مكان في ويندوز</div>
          </div>
          <v-switch
            :model-value="settings.globalShortcut?.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="updateNested('globalShortcut', { enabled: Boolean($event) })"
          />
        </div>
        <v-select
          v-if="settings.globalShortcut?.enabled"
          :model-value="settings.globalShortcut?.accelerator || 'CommandOrControl+Alt+A'"
          :items="shortcutPresets"
          item-title="label"
          item-value="value"
          label="مفاتيح الاختصار"
          density="compact"
          variant="outlined"
          hide-details
          class="mt-2"
          @update:model-value="updateNested('globalShortcut', { accelerator: $event })"
        />
      </div>

      <v-row dense>
        <v-col cols="6">
          <v-btn
            block
            color="primary"
            variant="tonal"
            size="small"
            prepend-icon="mdi-export"
            @click="exportBackup"
          >
            تصدير الإعدادات
          </v-btn>
        </v-col>
        <v-col cols="6">
          <v-btn
            block
            color="secondary"
            variant="tonal"
            size="small"
            prepend-icon="mdi-import"
            @click="importBackup"
          >
            استيراد الإعدادات
          </v-btn>
        </v-col>
      </v-row>

      <div class="d-flex align-center justify-space-between text-caption text-medium-emphasis mt-3 pt-2 app-meta-footer">
        <span>الإصدار {{ appStore.appInfo.version }}</span>
        <v-chip size="x-small" color="success" variant="tonal">
          يعمل دون إنترنت 100%
        </v-chip>
      </div>
    </v-card>
  </v-container>
</template>

<script setup>
import { computed, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import { useAppStore } from '@/stores/appStore';
import { SOUND_TONES, playNotificationChime } from '@/composables/useSound';
import { getAthkarAPI } from '@/utils/bridge';

const router = useRouter();
const appStore = useAppStore();
const settings = computed(() => appStore.settings);

const themeOptions = [
  { value: 'light', label: 'نهاري', icon: 'mdi-weather-sunny', iconColor: '#B88728' },
  { value: 'dark', label: 'ليلي', icon: 'mdi-weather-night', iconColor: '#E2BD5D' },
  { value: 'system', label: 'تلقائي', icon: 'mdi-theme-light-dark', iconColor: 'primary' },
];

const randomPresets = [
  { value: 1, label: '1 د' },
  { value: 2, label: '2 د' },
  { value: 3, label: '3 د' },
  { value: 5, label: '5 د' },
  { value: 15, label: '15 د' },
  { value: 30, label: '30 د' },
  { value: 60, label: '60 د' },
];

const toastPositionOptions = [
  { value: 'bottom-right', label: 'أسفل يمين الشاشة' },
  { value: 'bottom-left', label: 'أسفل يسار الشاشة' },
  { value: 'top-right', label: 'أعلى يمين الشاشة' },
  { value: 'top-left', label: 'أعلى يسار الشاشة' },
];

const toastDurationPresets = [5, 10, 15, 30, 60];

const shortcutPresets = [
  { value: 'CommandOrControl+Alt+A', label: 'Ctrl + Alt + A' },
  { value: 'CommandOrControl+Shift+A', label: 'Ctrl + Shift + A' },
  { value: 'Alt+Z', label: 'Alt + Z' },
];

const statusInfo = computed(() => {
  if (appStore.isPaused) {
    return {
      icon: 'mdi-bell-off-outline',
      title: 'التذكير متوقف مؤقتاً',
      subtitle: 'لن تصلك إشعارات حتى تنتهي مدة الإيقاف',
    };
  }
  if (appStore.schedulerStatus?.inQuietHours) {
    return {
      icon: 'mdi-moon-waning-crescent',
      title: 'وضع ساعات الصمت نشط',
      subtitle: `صامت من ${settings.value.quietHours.start} إلى ${settings.value.quietHours.end}`,
    };
  }
  const nextAt = appStore.schedulerStatus?.nextReminderAt;
  if (nextAt) {
    const t = new Date(nextAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
    return {
      icon: 'mdi-bell-ring-outline',
      title: 'التذكير يعمل بانتظام',
      subtitle: `موعد التذكير القادم: الساعة ${t}`,
    };
  }
  return {
    icon: 'mdi-bell-check-outline',
    title: 'منظومة التذكير جاهزة',
    subtitle: 'يعمل في الخلفية بأمان دون اتصال بالإنترنت',
  };
});

let intervalDebounce = null;

async function updateNested(section, patch) {
  await appStore.updateSettings({
    [section]: {
      ...settings.value[section],
      ...patch,
    },
  });
}

function onCustomIntervalInput(val) {
  clearTimeout(intervalDebounce);
  intervalDebounce = setTimeout(() => {
    onCustomIntervalChange(val);
  }, 350);
}

async function onCustomIntervalChange(val) {
  clearTimeout(intervalDebounce);
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0.5) return;
  const clamped = Math.max(0.5, Math.min(480, Math.round(num * 2) / 2));
  await updateNested('randomReminder', { intervalMinutes: clamped });
}

onUnmounted(() => {
  clearTimeout(intervalDebounce);
});

async function onPrayerDelayChange(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return;
  const clamped = Math.max(1, Math.min(60, Math.floor(num)));
  await updateNested('postPrayerReminder', { delayMinutes: clamped });
}

async function onSelectTone(tone) {
  await appStore.updateSettings({ soundTone: tone });
  playNotificationChime(tone);
}

async function sendTestNotification() {
  const api = getAthkarAPI();
  if (!api) {
    appStore.showToast('الإشعار التجريبي غير متاح في هذه البيئة', 'info');
    return;
  }
  const res = await api.triggerTestNotification();
  if (res && res.ok === false) {
    appStore.showToast('يرجى السماح بإذن الإشعارات للتطبيق من إعدادات الجهاز', 'warning');
  } else {
    appStore.showToast('تم إرسال الإشعار التجريبي', 'success');
  }
}

async function exportBackup() {
  const api = getAthkarAPI();
  if (!api) return;
  try {
    const res = await api.exportSettingsBackup();
    if (!res?.canceled) {
      appStore.showToast('تم تصدير النسخة الاحتياطية بنجاح', 'success');
    }
  } catch {
    appStore.showToast('تعذّر تصدير النسخة الاحتياطية', 'error');
  }
}

async function importBackup() {
  const api = getAthkarAPI();
  if (!api) return;
  try {
    const res = await api.importSettingsBackup();
    if (!res?.canceled && res?.settings) {
      appStore.settings = res.settings;
      appStore.applyFontScale(res.settings.fontScale);
      appStore.showToast('تم استعادة الإعدادات بنجاح ✓', 'success');
    }
  } catch {
    appStore.showToast('ملف النسخة الاحتياطية غير صالح', 'error');
  }
}

function formatPauseTime(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
}
</script>

<style scoped>
.settings-ornament {
  position: absolute;
  inset-inline-end: -20px;
  top: -20px;
  color: #f3d478;
  opacity: 0.6;
}

.status-bar-actions {
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}

.setting-panel {
  border: 1px solid var(--athkar-border);
  background: var(--athkar-emerald-soft);
}

.panel-inner {
  border-top: 1px dashed var(--athkar-border);
}

.choice-card {
  border: 1.5px solid var(--athkar-border);
  background: rgb(var(--v-theme-surface));
  transition: border-color 0.2s ease, background-color 0.2s ease, transform 0.15s ease;
}

.choice-card:hover {
  border-color: var(--athkar-border-strong);
}

.choice-card--active {
  border-color: rgb(var(--v-theme-primary)) !important;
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

.theme-swatch {
  width: 44px;
  height: 28px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--athkar-border-strong);
}

.theme-swatch--light {
  background: #f6f2e9;
}

.theme-swatch--dark {
  background: #0b130f;
}

.theme-swatch--system {
  background: linear-gradient(135deg, #f6f2e9 50%, #0b130f 50%);
}

.preview-thikr-card {
  background: var(--athkar-gold-soft);
  border: 1px solid var(--athkar-gold-border);
}

.app-meta-footer {
  border-top: 1px solid var(--athkar-border);
}
</style>
