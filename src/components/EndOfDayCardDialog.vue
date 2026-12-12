<script setup>
import { computed, ref } from 'vue';
import { formatNumber } from '@/utils/formatters';

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  athkarCompleted: { type: Number, default: 0 },
  tasbihToday: { type: Number, default: 0 },
  streakDays: { type: Number, default: 0 },
  hijriDate: { type: String, default: '' },
  numeralStyle: { type: String, default: 'latn' },
});

const emit = defineEmits(['update:modelValue', 'shared']);
const sharing = ref(false);

const closingDua = 'اللَّهُمَّ تَقَبَّلْ مِنَّا صَالِحَ الْأَعْمَالِ، وَاجْعَلْ أَلْسِنَتَنَا رَطْبَةً بِذِكْرِكَ وَشُكْرِكَ.';

const summaryStats = computed(() => [
  { label: 'أذكار اليوم', value: formatNumber(props.athkarCompleted, { numeralStyle: props.numeralStyle }), icon: 'mdi-book-check-outline' },
  { label: 'تسبيحات', value: formatNumber(props.tasbihToday, { numeralStyle: props.numeralStyle }), icon: 'mdi-counter' },
  { label: 'سلسلة المواظبة', value: `${formatNumber(props.streakDays, { numeralStyle: props.numeralStyle })} يوم`, icon: 'mdi-fire' },
]);

function renderCardToBlob() {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('Canvas unsupported'));

    // Background emerald gradient
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, '#0A351F');
    bg.addColorStop(0.5, '#124F30');
    bg.addColorStop(1, '#082516');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle golden double frame
    ctx.strokeStyle = 'rgba(245, 216, 126, 0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 984, 1254);
    ctx.strokeStyle = 'rgba(245, 216, 126, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(66, 66, 948, 1218);

    // Header
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F5D87E';
    ctx.font = 'bold 44px Cairo, sans-serif';
    ctx.fillText('ختم اليوم • أذكار المسلم', 540, 175);

    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '28px Cairo, sans-serif';
    ctx.fillText(props.hijriDate || '', 540, 232);

    // Divider
    ctx.strokeStyle = 'rgba(245, 216, 126, 0.35)';
    ctx.beginPath();
    ctx.moveTo(260, 280);
    ctx.lineTo(820, 280);
    ctx.stroke();

    // Closing Dua
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '46px Amiri, serif';
    ctx.fillText('اللَّهُمَّ تَقَبَّلْ مِنَّا صَالِحَ الْأَعْمَالِ', 540, 405);
    ctx.fillText('وَاجْعَلْ أَلْسِنَتَنَا رَطْبَةً بِذِكْرِكَ وَشُكْرِكَ', 540, 485);

    // Stats cards
    const cards = [
      { label: 'أذكار مكتملة', val: formatNumber(props.athkarCompleted, { numeralStyle: props.numeralStyle }), x: 760 },
      { label: 'تسبيحات اليوم', val: formatNumber(props.tasbihToday, { numeralStyle: props.numeralStyle }), x: 540 },
      { label: 'أيام المواظبة', val: `${formatNumber(props.streakDays, { numeralStyle: props.numeralStyle })} يوم`, x: 320 },
    ];
    for (const c of cards) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(c.x - 100, 620, 200, 190);
      ctx.strokeStyle = 'rgba(245, 216, 126, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x - 100, 620, 200, 190);

      ctx.fillStyle = '#F5D87E';
      ctx.font = 'bold 54px Cairo, sans-serif';
      ctx.fillText(c.val, c.x, 715);

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '24px Cairo, sans-serif';
      ctx.fillText(c.label, c.x, 775);
    }

    // Footer verse
    ctx.fillStyle = '#F5D87E';
    ctx.font = '38px Amiri, serif';
    ctx.fillText('﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾', 540, 1020);

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '24px Cairo, sans-serif';
    ctx.fillText('تطبيق أذكار المسلم • يعمل دون إنترنت', 540, 1215);

    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Blob generation failed'));
    }, 'image/png');
  });
}

async function shareOrDownloadImage() {
  sharing.value = true;
  try {
    const blob = await renderCardToBlob();
    const file = new File([blob], 'athkar-day-summary.png', { type: 'image/png' });
    if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'ختم اليوم • أذكار المسلم',
        text: closingDua,
        files: [file],
      });
      emit('shared', 'تمت مشاركة بطاقة ختم اليوم ✓');
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'athkar-day-summary.png';
      a.click();
      URL.revokeObjectURL(url);
      emit('shared', 'تم حفظ بطاقة ختم اليوم كصورة ✓');
    }
  } catch {
    emit('shared', 'تعذّر إنشاء صورة البطاقة');
  } finally {
    sharing.value = false;
  }
}
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    max-width="390"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card class="athkar-hero-card pa-5 text-center" rounded="xl">
      <div class="d-flex justify-end">
        <v-btn
          icon="mdi-close"
          size="x-small"
          variant="text"
          color="white"
          aria-label="إغلاق"
          @click="emit('update:modelValue', false)"
        />
      </div>

      <v-avatar color="rgba(245, 216, 126, 0.18)" size="56" class="mb-2">
        <v-icon icon="mdi-moon-waxing-crescent" size="28" color="#F5D87E" />
      </v-avatar>

      <h3 class="text-h6 font-weight-bold mb-1">ختم اليوم بحمد الله</h3>
      <div class="text-caption opacity-80 mb-3">{{ hijriDate }}</div>

      <p class="athkar-text text-white mb-4 summary-dua">
        {{ closingDua }}
      </p>

      <v-row dense class="mb-4">
        <v-col v-for="st in summaryStats" :key="st.label" cols="4">
          <div class="summary-tile pa-2 rounded-lg">
            <v-icon :icon="st.icon" size="18" color="#F5D87E" class="mb-1" />
            <div class="text-subtitle-2 font-weight-bold num-tabular">{{ st.value }}</div>
            <div class="summary-tile-label opacity-80">{{ st.label }}</div>
          </div>
        </v-col>
      </v-row>

      <v-btn
        block
        rounded="pill"
        class="hero-gold-pill font-weight-bold"
        prepend-icon="mdi-share-variant"
        :loading="sharing"
        @click="shareOrDownloadImage"
      >
        مشاركة أو حفظ البطاقة كصورة
      </v-btn>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.summary-dua {
  font-size: 1.15rem !important;
  line-height: 1.9 !important;
}

.summary-tile {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(245, 216, 126, 0.28);
}

.summary-tile-label {
  font-size: 0.65rem;
}
</style>
