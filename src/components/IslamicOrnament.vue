<template>
  <!-- Emblem variant: refined emerald & gold illuminated crescent badge -->
  <svg
    v-if="variant === 'emblem'"
    :width="size"
    :height="size"
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect
      x="1.5"
      y="1.5"
      width="37"
      height="37"
      rx="12"
      fill="url(#athkarBadgeGrad)"
      stroke="url(#athkarGoldRim)"
      stroke-width="1.6"
    />
    <rect
      x="4.5"
      y="4.5"
      width="31"
      height="31"
      rx="9"
      stroke="#F3D478"
      stroke-opacity="0.22"
      stroke-width="0.8"
    />
    <path
      d="M23.5 10.6C18.1 11.4 14 16 14 21.6C14 27.6 18.9 32.5 24.9 32.5C26.9 32.5 28.8 31.9 30.4 31C28.8 31.4 27.1 31.3 25.4 30.5C20.9 28.5 18.8 23.2 20.8 18.7C21.8 16.5 23.6 14.8 25.8 13.8C25.1 12.6 24.4 11.5 23.5 10.6Z"
      fill="url(#athkarCrescentGrad)"
    />
    <path
      d="M27.5 13.6L28.6 16.8L31.8 17.9L28.6 19L27.5 22.2L26.4 19L23.2 17.9L26.4 16.8L27.5 13.6Z"
      fill="#F7E096"
    />
    <defs>
      <linearGradient id="athkarBadgeGrad" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
        <stop stop-color="#1A6E43" />
        <stop offset="1" stop-color="#0A331D" />
      </linearGradient>
      <linearGradient id="athkarGoldRim" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
        <stop stop-color="#F6DC8A" />
        <stop offset="1" stop-color="#B98722" />
      </linearGradient>
      <linearGradient id="athkarCrescentGrad" x1="14" y1="10" x2="30" y2="32" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FCE7A2" />
        <stop offset="1" stop-color="#D9A83B" />
      </linearGradient>
    </defs>
  </svg>

  <!-- Intricate 12-point Andalusian geometric rosette for hero cards -->
  <svg
    v-else
    :width="size"
    :height="size"
    viewBox="0 0 140 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="ornament-filigree"
    aria-hidden="true"
  >
    <g stroke="currentColor" stroke-width="0.95" opacity="0.28">
      <circle cx="70" cy="70" r="62" stroke-dasharray="2 4" />
      <circle cx="70" cy="70" r="52" />
      <rect x="33" y="33" width="74" height="74" rx="3" />
      <rect x="33" y="33" width="74" height="74" rx="3" transform="rotate(30 70 70)" />
      <rect x="33" y="33" width="74" height="74" rx="3" transform="rotate(60 70 70)" />
      <circle cx="70" cy="70" r="24" />
      <path d="M70 14L76.5 63.5L126 70L76.5 76.5L70 126L63.5 76.5L14 70L63.5 63.5L70 14Z" />
      <circle cx="70" cy="70" r="8" fill="currentColor" fill-opacity="0.12" />
    </g>
  </svg>
</template>

<script setup>
defineProps({
  variant: {
    type: String,
    default: 'filigree', // 'emblem' | 'filigree'
  },
  size: {
    type: [Number, String],
    default: 140,
  },
});
</script>

<style scoped>
.ornament-filigree {
  pointer-events: none;
  user-select: none;
}
</style>
