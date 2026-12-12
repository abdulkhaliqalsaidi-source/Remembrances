<script setup>
import { computed } from 'vue';
import SectionCard from '@/components/common/SectionCard.vue';

const props = defineProps({
  prayerConfig: { type: Object, required: true },
  cities: { type: Array, default: () => [] },
  methods: { type: Array, default: () => [] },
});

const emit = defineEmits(['select-city', 'update-setting', 'open-coords']);

const cityItems = computed(() =>
  props.cities.map((c) => ({
    ...c,
    displayName: `${c.name} (${c.country})`,
  }))
);

function onMinutesChange(key, val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return;
  emit('update-setting', { [key]: Math.max(1, Math.min(60, Math.floor(num))) });
}
</script>

<template>
  <SectionCard
    id="prayer-location-card"
    title="إعدادات الموقع والحساب"
    subtitle="حساب فلكي محلي دون إنترنت"
    icon="mdi-map-marker-outline"
  >
    <template #actions>
      <v-btn
        size="x-small"
        variant="tonal"
        color="secondary"
        prepend-icon="mdi-crosshairs-gps"
        @click="emit('open-coords')"
      >
        إحداثيات مخصصة
      </v-btn>
    </template>

    <!-- Group 1: Location -->
    <div class="prayer-group pa-3 rounded-xl mb-3">
      <div class="text-caption font-weight-bold text-primary mb-2">1. الموقع الجغرافي</div>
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
        @update:model-value="emit('select-city', $event)"
      />
      <div class="text-caption text-medium-emphasis px-1 num-tabular" dir="ltr">
        {{ Number(prayerConfig.latitude).toFixed(4) }}°, {{ Number(prayerConfig.longitude).toFixed(4) }}°
      </div>
    </div>

    <!-- Group 2: Calculation Method & Madhab -->
    <div class="prayer-group pa-3 rounded-xl mb-3">
      <div class="text-caption font-weight-bold text-primary mb-2">2. طريقة الحساب والمذهب</div>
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
        @update:model-value="emit('update-setting', { calculationMethod: $event })"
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
        @update:model-value="emit('update-setting', { madhab: $event })"
      >
        <v-btn value="Shafi" class="flex-grow-1" size="small">الجمهور</v-btn>
        <v-btn value="Hanafi" class="flex-grow-1" size="small">الحنفي</v-btn>
      </v-btn-toggle>
      <div class="text-caption text-medium-emphasis">
        {{
          prayerConfig.madhab === 'Hanafi'
            ? 'الحنفي (تأخير وقت العصر حتى يصير ظل الشيء مثليه)'
            : 'الجمهور: الشافعي والمالكي والحنبلي (ظل الشيء مثله)'
        }}
      </div>
    </div>

    <!-- Group 3: Prayer Alerts -->
    <div class="prayer-group pa-3 rounded-xl">
      <div class="text-caption font-weight-bold text-primary mb-2">3. تنبيهات الصلاة والأذكار</div>
      <v-switch
        :model-value="prayerConfig.prePrayerEnabled"
        label="تذكير قبل الأذان للاستعداد للصلاة"
        color="primary"
        density="compact"
        hide-details
        @update:model-value="emit('update-setting', { prePrayerEnabled: Boolean($event) })"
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
        @change="onMinutesChange('prePrayerMinutes', $event.target.value)"
      />

      <v-divider class="my-2" />

      <v-switch
        :model-value="prayerConfig.adhanAlertEnabled"
        label="تنبيه عند دخول وقت الأذان"
        color="primary"
        density="compact"
        hide-details
        @update:model-value="emit('update-setting', { adhanAlertEnabled: Boolean($event) })"
      />

      <v-divider class="my-2" />

      <v-switch
        :model-value="prayerConfig.enabled"
        label="تفعيل إشعار أذكار ما بعد الصلاة"
        color="primary"
        density="compact"
        hide-details
        @update:model-value="emit('update-setting', { enabled: Boolean($event) })"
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
        class="mt-2"
        @change="onMinutesChange('delayMinutes', $event.target.value)"
      />
    </div>
  </SectionCard>
</template>

<style scoped>
.prayer-group {
  background: var(--athkar-emerald-soft);
  border: 1px solid var(--athkar-border);
}
</style>
