<script setup>
import { computed } from 'vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import { formatTime } from '@/utils/formatters';

const props = defineProps({
  isPaused: { type: Boolean, default: false },
  pauseUntil: { type: Number, default: null },
  schedulerStatus: { type: Object, default: () => ({}) },
  quietHours: { type: Object, default: () => ({ start: '23:00', end: '05:00' }) },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['test', 'pause', 'resume']);

const statusInfo = computed(() => {
  if (props.isPaused) {
    return {
      icon: 'mdi-bell-off-outline',
      badge: 'متوقف مؤقتاً',
      title: 'التذكير متوقف مؤقتاً',
      subtitle: `يستأنف تلقائياً الساعة ${pauseLabel.value}`,
    };
  }
  if (props.schedulerStatus?.inQuietHours) {
    return {
      icon: 'mdi-moon-waning-crescent',
      badge: 'ساعات الصمت',
      title: 'وضع الهدوء نشط حالياً',
      subtitle: `صامت من ${props.quietHours.start} إلى ${props.quietHours.end}`,
    };
  }
  const nextAt = props.schedulerStatus?.nextReminderAt;
  if (nextAt) {
    const t = formatTime(nextAt, { numeralStyle: props.numeralStyle });
    return {
      icon: 'mdi-bell-ring-outline',
      badge: 'نشط',
      title: 'منظومة التذكير تعمل بانتظام',
      subtitle: `التذكير القادم: الساعة ${t}`,
    };
  }
  return {
    icon: 'mdi-bell-check-outline',
    badge: 'جاهز',
    title: 'منظومة التذكير مفعّلة',
    subtitle: 'يعمل في الخلفية بأمان دون اتصال بالإنترنت',
  };
});

const pauseLabel = computed(() => {
  if (!props.pauseUntil) return '';
  return formatTime(props.pauseUntil, { numeralStyle: props.numeralStyle });
});
</script>

<template>
  <v-card class="athkar-hero-card settings-hero pa-4 mb-4" rounded="xl">
    <IslamicOrnament variant="filigree" :size="108" class="settings-ornament" />

    <div class="d-flex align-center justify-space-between ga-3 position-relative flex-wrap">
      <div class="d-flex align-center ga-3">
        <div class="hero-icon-box">
          <v-icon :icon="statusInfo.icon" size="20" color="#F5D87E" />
        </div>
        <div>
          <div class="d-flex align-center ga-2 mb-1">
            <span class="text-subtitle-2 font-weight-bold">{{ statusInfo.title }}</span>
            <span class="status-tag">{{ statusInfo.badge }}</span>
          </div>
          <div class="text-caption opacity-85 num-tabular">{{ statusInfo.subtitle }}</div>
        </div>
      </div>

      <div class="d-flex align-center ga-2 flex-wrap">
        <template v-if="isPaused">
          <v-btn
            size="small"
            color="warning"
            variant="flat"
            rounded="pill"
            prepend-icon="mdi-play"
            class="font-weight-bold"
            @click="emit('resume')"
          >
            استئناف الآن
          </v-btn>
        </template>
        <template v-else>
          <v-btn
            size="small"
            variant="tonal"
            color="white"
            rounded="pill"
            @click="emit('pause', '1h')"
          >
            إيقاف ساعة
          </v-btn>
          <v-btn
            size="small"
            variant="tonal"
            color="white"
            rounded="pill"
            @click="emit('pause', 'tomorrow')"
          >
            حتى الغد
          </v-btn>
        </template>

        <v-btn
          size="small"
          variant="flat"
          rounded="pill"
          prepend-icon="mdi-bell-check-outline"
          class="font-weight-bold hero-gold-pill"
          @click="emit('test')"
        >
          تجربة الإشعار
        </v-btn>
      </div>
    </div>
  </v-card>
</template>

<style scoped>
.settings-hero {
  position: relative;
  overflow: hidden;
}

.settings-ornament {
  position: absolute;
  inset-inline-end: -22px;
  top: -22px;
  color: #f5d87e;
  opacity: 0.42;
}

.hero-icon-box {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.status-tag {
  font-size: 0.66rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(245, 216, 126, 0.18);
  color: #f6dc8a;
  border: 1px solid rgba(245, 216, 126, 0.28);
}
</style>
