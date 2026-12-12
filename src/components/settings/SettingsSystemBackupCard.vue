<script setup>
import SectionCard from '@/components/common/SectionCard.vue';

defineProps({
  settings: { type: Object, required: true },
  appInfo: { type: Object, required: true },
  isPhoneMode: { type: Boolean, default: false },
});

const emit = defineEmits(['update', 'update-nested', 'export-backup', 'import-backup']);

const SHORTCUT_PRESETS = [
  { value: 'CommandOrControl+Alt+A', label: 'Ctrl + Alt + A' },
  { value: 'CommandOrControl+Shift+A', label: 'Ctrl + Shift + A' },
  { value: 'Alt+Z', label: 'Alt + Z' },
];
</script>

<template>
  <SectionCard
    :title="isPhoneMode ? 'النسخ الاحتياطي وحول التطبيق' : 'النظام والنسخ الاحتياطي'"
    :subtitle="
      isPhoneMode
        ? 'حفظ واستعادة بياناتك بأمان ومعلومات الإصدار'
        : 'إعدادات سطح المكتب وحفظ واستعادة بياناتك بأمان'
    "
    :icon="isPhoneMode ? 'mdi-backup-restore' : 'mdi-laptop'"
  >
    <div v-if="!isPhoneMode" class="settings-rows mb-4">
      <div class="setting-row">
        <div class="setting-row-meta">
          <div class="setting-row-title">التشغيل التلقائي مع ويندوز</div>
          <div class="setting-row-sub">يعمل تلقائياً في الخلفية عند إقلاع الجهاز</div>
        </div>
        <v-switch
          :model-value="settings.autoLaunch"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="emit('update', { autoLaunch: Boolean($event) })"
        />
      </div>

      <v-divider />

      <div class="setting-row">
        <div class="setting-row-meta">
          <div class="setting-row-title">البدء مصغراً في شريط النظام</div>
          <div class="setting-row-sub">إخفاء النافذة تلقائياً في Tray عند التشغيل</div>
        </div>
        <v-switch
          :model-value="settings.startMinimized"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="emit('update', { startMinimized: Boolean($event) })"
        />
      </div>

      <v-divider />

      <div class="setting-row">
        <div class="setting-row-meta">
          <div class="setting-row-title">كتم الإشعارات في وضع ملء الشاشة</div>
          <div class="setting-row-sub">إيقاف التنبيهات تلقائياً أثناء العروض والاجتماعات</div>
        </div>
        <v-switch
          :model-value="settings.fullscreenDnd"
          color="primary"
          density="compact"
          hide-details
          @update:model-value="emit('update', { fullscreenDnd: Boolean($event) })"
        />
      </div>

      <v-divider />

      <div class="setting-block">
        <div class="setting-row">
          <div class="setting-row-meta">
            <div class="setting-row-title">اختصار لوحة المفاتيح العام</div>
            <div class="setting-row-sub">إظهار أو إخفاء التطبيق من أي مكان في ويندوز</div>
          </div>
          <v-switch
            :model-value="settings.globalShortcut?.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="emit('update-nested', 'globalShortcut', { enabled: Boolean($event) })"
          />
        </div>

        <v-expand-transition>
          <div v-if="settings.globalShortcut?.enabled" class="setting-sub-area">
            <v-select
              :model-value="settings.globalShortcut?.accelerator || 'CommandOrControl+Alt+A'"
              :items="SHORTCUT_PRESETS"
              item-title="label"
              item-value="value"
              label="مفاتيح الاختصار"
              density="compact"
              variant="outlined"
              hide-details
              @update:model-value="emit('update-nested', 'globalShortcut', { accelerator: $event })"
            />
          </div>
        </v-expand-transition>
      </div>
    </div>

    <!-- Backup & Restore Actions -->
    <v-row dense>
      <v-col cols="6">
        <v-btn
          block
          color="primary"
          variant="tonal"
          prepend-icon="mdi-export"
          @click="emit('export-backup')"
        >
          تصدير نسخة احتياطية
        </v-btn>
      </v-col>
      <v-col cols="6">
        <v-btn
          block
          color="secondary"
          variant="tonal"
          prepend-icon="mdi-import"
          @click="emit('import-backup')"
        >
          استعادة نسخة احتياطية
        </v-btn>
      </v-col>
    </v-row>

    <div class="d-flex align-center justify-space-between text-caption text-medium-emphasis mt-4 pt-3 app-meta-footer">
      <span>الإصدار {{ appInfo.version }}</span>
      <v-chip size="x-small" color="success" variant="tonal" prepend-icon="mdi-shield-check-outline">
        يعمل دون إنترنت 100%
      </v-chip>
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

.app-meta-footer {
  border-top: 1px solid var(--athkar-border);
}
</style>
