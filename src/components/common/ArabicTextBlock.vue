<script setup>
defineProps({
  text: { type: String, required: true },
  muted: { type: Boolean, default: false },
  large: { type: Boolean, default: false },
  interactive: { type: Boolean, default: false },
});

const emit = defineEmits(['tap']);

function handleClick() {
  if (typeof window !== 'undefined' && window.getSelection()?.toString()?.trim()) {
    return;
  }
  emit('tap');
}
</script>

<template>
  <div
    class="arabic-text-box pa-4 rounded-xl"
    :class="{ 'arabic-text-box--interactive': interactive }"
    @click="handleClick"
  >
    <p
      class="athkar-text mb-0"
      :class="{
        'arabic-text-large': large,
        'text-medium-emphasis': muted,
        'text-high-emphasis': !muted,
      }"
    >
      {{ text }}
    </p>
  </div>
</template>

<style scoped>
.arabic-text-box {
  background: var(--athkar-emerald-soft);
  border: 1px solid var(--athkar-border);
  transition: background-color 0.2s var(--athkar-ease), border-color 0.2s var(--athkar-ease);
}

.arabic-text-box--interactive {
  cursor: pointer;
}

.arabic-text-box--interactive:hover {
  border-color: var(--athkar-border-strong);
}

.arabic-text-large {
  font-size: calc(1.56rem * var(--athkar-font-scale));
  line-height: 2.3;
}
</style>
