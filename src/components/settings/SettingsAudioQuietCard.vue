<script setup>
import SectionCard from '@/components/common/SectionCard.vue';
import { SOUND_TONES, playNotificationChime } from '@/composables/useSound';

defineProps({
  settings: { type: Object, required: true },
});

const emit = defineEmits(['update', 'update-nested']);

function onSelectTone(tone) {
  emit('update', { soundTone: tone });
  playNotificationChime(tone);
}
</script>

<template>
  <SectionCard
    title="الصوت وساعات الصمت"
    subtitle="التحكم في نغمات التذكير وفترة عدم الإزعاج"
    icon="mdi-moon-waning-crescent"
  >
    <div class="settings-rows">
      <div class="setting-block">
        <div class="setting-row">
          <div class="setting-row-meta">
            <div class="setting-row-title">ساعات الصمت (عدم الإزعاج)</div>
            <div class="setting-row-sub">كتم التنبيهات تلقائياً أثناء ساعات الراحة والنوم</div>
          </div>
          <v-switch
            :model-value="settings.quietHours.enabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="emit('update-nested', 'quietHours', { enabled: Boolean($event) })"
          />
        </div>

        <v-expand-transition>
          <v-row v-if="settings.quietHours.enabled" dense class="setting-sub-area">
            <v-col cols="6">
              <v-text-field
                :model-value="settings.quietHours.start"
                type="time"
                label="من الساعة"
                density="compact"
                variant="outlined"
                hide-details
                @change="emit('update-nested', 'quietHours', { start: $event.target.value })"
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
                @change="emit('update-nested', 'quietHours', { end: $event.target.value })"
              />
            </v-col>
          </v-row>
        </v-expand-transition>
      </div>

      <v-divider />

      <div class="setting-block">
        <div class="setting-row">
          <div class="setting-row-meta">
            <div class="setting-row-title">صوت تنبيه هادئ</div>
            <div class="setting-row-sub">نغمة لطيفة مصاحبة للإشعار أو تمام دورة التسبيح</div>
          </div>
          <v-switch
            :model-value="settings.soundEnabled"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="emit('update', { soundEnabled: Boolean($event) })"
          />
        </div>

        <v-expand-transition>
          <div v-if="settings.soundEnabled" class="d-flex align-center ga-2 setting-sub-area">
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
              aria-label="استماع للنغمة"
              @click="playNotificationChime(settings.soundTone)"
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
</style>
