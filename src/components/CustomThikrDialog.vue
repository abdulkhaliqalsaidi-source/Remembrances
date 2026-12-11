<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  editingItem: { type: Object, default: null },
});

const emit = defineEmits(['update:modelValue', 'save']);

const text = ref('');
const repeat = ref(1);
const virtue = ref('');
const source = ref('');
const includeInReminders = ref(true);
const errorMsg = ref('');

watch(
  () => [props.modelValue, props.editingItem],
  ([open, item]) => {
    if (!open) return;
    errorMsg.value = '';
    if (item) {
      text.value = item.text || '';
      repeat.value = Number(item.repeat) || 1;
      virtue.value = item.virtue || '';
      source.value = item.source === 'ذكر مخصّص' ? '' : (item.source || '');
      includeInReminders.value = item.includeInReminders !== false;
    } else {
      text.value = '';
      repeat.value = 1;
      virtue.value = '';
      source.value = '';
      includeInReminders.value = true;
    }
  },
  { immediate: true }
);

function close() {
  emit('update:modelValue', false);
}

function submit() {
  const cleanText = text.value.trim();
  if (!cleanText) {
    errorMsg.value = 'يرجى كتابة نص الذكر أو الدعاء';
    return;
  }
  const safeRepeat = Math.max(1, Math.min(1000, Math.floor(Number(repeat.value) || 1)));
  emit('save', {
    id: props.editingItem?.id || null,
    text: cleanText,
    repeat: safeRepeat,
    virtue: virtue.value.trim(),
    source: source.value.trim() || 'ذكر مخصّص',
    includeInReminders: Boolean(includeInReminders.value),
  });
  close();
}
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    max-width="400"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card class="athkar-surface-card pa-4" color="surface" rounded="xl">
      <div class="d-flex align-center justify-space-between mb-3">
        <div class="d-flex align-center ga-2">
          <v-avatar color="surface-variant" size="32" rounded="lg">
            <v-icon icon="mdi-notebook-heart-outline" size="18" color="primary" />
          </v-avatar>
          <h3 class="text-subtitle-1 font-weight-bold text-primary">
            {{ editingItem ? 'تعديل ذكر مخصّص' : 'إضافة ذكر أو دعاء خاص' }}
          </h3>
        </div>
        <v-btn icon="mdi-close" size="x-small" variant="text" @click="close" />
      </div>

      <v-textarea
        v-model="text"
        label="نص الذكر أو الدعاء"
        placeholder="مثال: اللهم إنك عفو تحب العفو فاعف عني..."
        rows="3"
        auto-grow
        variant="outlined"
        density="compact"
        :error-messages="errorMsg"
        class="mb-2"
      />

      <v-row dense class="mb-2">
        <v-col cols="5">
          <v-text-field
            v-model.number="repeat"
            type="number"
            min="1"
            max="1000"
            label="عدد التكرار"
            variant="outlined"
            density="compact"
            hide-details
          />
        </v-col>
        <v-col cols="7">
          <v-text-field
            v-model="source"
            label="المصدر (اختياري)"
            placeholder="ذكر مخصّص"
            variant="outlined"
            density="compact"
            hide-details
          />
        </v-col>
      </v-row>

      <v-text-field
        v-model="virtue"
        label="الفضل أو ملاحظة (اختياري)"
        variant="outlined"
        density="compact"
        hide-details
        class="mb-3"
      />

      <div class="reminder-toggle-box pa-2 px-3 rounded-lg mb-4">
        <v-switch
          v-model="includeInReminders"
          label="إدراجه في التذكير العشوائي الدوري"
          color="primary"
          density="compact"
          hide-details
        />
      </div>

      <div class="d-flex justify-end ga-2">
        <v-btn variant="text" size="small" @click="close">إلغاء</v-btn>
        <v-btn color="primary" variant="flat" size="small" prepend-icon="mdi-check" @click="submit">
          {{ editingItem ? 'حفظ التعديل' : 'إضافة' }}
        </v-btn>
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.reminder-toggle-box {
  background: var(--athkar-emerald-soft);
  border: 1px solid var(--athkar-border);
}
</style>
