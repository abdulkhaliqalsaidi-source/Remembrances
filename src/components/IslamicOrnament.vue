<template>
  <!-- Emblem variant: miniature rounded emerald & gold crescent badge -->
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
      rx="11"
      fill="url(#athkarBadgeGrad)"
      stroke="#DFB852"
      stroke-width="1.6"
    />
    <path
      d="M23.5 10.6C18.1 11.4 14 16 14 21.6C14 27.6 18.9 32.5 24.9 32.5C26.9 32.5 28.8 31.9 30.4 31C28.8 31.4 27.1 31.3 25.4 30.5C20.9 28.5 18.8 23.2 20.8 18.7C21.8 16.5 23.6 14.8 25.8 13.8C25.1 12.6 24.4 11.5 23.5 10.6Z"
      fill="#F3D478"
    />
    <path
      d="M27.5 14.2L28.5 17L31.3 18L28.5 19L27.5 21.8L26.5 19L23.7 18L26.5 17L27.5 14.2Z"
      fill="#F3D478"
    />
    <defs>
      <linearGradient id="athkarBadgeGrad" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
        <stop stop-color="#1A683F" />
        <stop offset="1" stop-color="#0E3D24" />
      </linearGradient>
    </defs>
  </svg>

  <!-- Corner geometric 8-point star filigree for hero cards -->
  <svg
    v-else
    :width="size"
    :height="size"
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="ornament-filigree"
    aria-hidden="true"
  >
    <g stroke="currentColor" stroke-width="1.1" opacity="0.22">
      <rect x="24" y="24" width="72" height="72" rx="4" />
      <rect x="24" y="24" width="72" height="72" rx="4" transform="rotate(45 60 60)" />
      <circle cx="60" cy="60" r="24" />
      <circle cx="60" cy="60" r="46" stroke-dasharray="3 4" />
      <path d="M60 12L66 54L108 60L66 66L60 108L54 66L12 60L54 54L60 12Z" />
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
    default: 120,
  },
});
</script>

<style scoped>
.ornament-filigree {
  pointer-events: none;
  user-select: none;
}
</style>
