<script setup>
import { computed, defineAsyncComponent, onActivated, onDeactivated, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import CompactSanctuaryHeader from '@/components/athkar/CompactSanctuaryHeader.vue';
import CategoryStripBar from '@/components/athkar/CategoryStripBar.vue';
import FocusThikrReader from '@/components/athkar/FocusThikrReader.vue';
import PureReadingOverlay from '@/components/athkar/PureReadingOverlay.vue';
import ThikrQuickJumpDialog from '@/components/athkar/ThikrQuickJumpDialog.vue';
import StreakInsightsCard from '@/components/StreakInsightsCard.vue';
import EmptyStateCard from '@/components/common/EmptyStateCard.vue';
import { useAthkarStore } from '@/stores/athkarStore';
import { useAppStore } from '@/stores/appStore';
import { useTasbihStore } from '@/stores/tasbihStore';
import { CATEGORIES, getCategoryMeta } from '@/utils/categories';
import { formatHijriDate, formatNumber } from '@/utils/formatters';
import { resolveTimeAtmosphere } from '@/composables/useTimeAtmosphere';
import { hapticTap, hapticSuccess } from '@/composables/useHaptics';

const CustomThikrDialog = defineAsyncComponent(() => import('@/components/CustomThikrDialog.vue'));
const EndOfDayCardDialog = defineAsyncComponent(() => import('@/components/EndOfDayCardDialog.vue'));

const router = useRouter();
const athkarStore = useAthkarStore();
const appStore = useAppStore();
const tasbihStore = useTasbihStore();

const searchOpen = ref(false);
const customDialogOpen = ref(false);
const endOfDayDialogOpen = ref(false);
const quickJumpOpen = ref(false);
const editingCustomItem = ref(null);
const srAnnouncement = ref('');
const transitionName = ref('thikr-next');

const pureReadingMode = computed({
  get: () => Boolean(appStore.settings.pureReadingMode),
  set: (val) => appStore.updateSettings({ pureReadingMode: Boolean(val) }),
});

const atmosphere = computed(() => resolveTimeAtmosphere());
const currentCategoryMeta = computed(() => getCategoryMeta(athkarStore.selectedCategory));
const hijriTodayLabel = computed(() =>
  formatHijriDate(new Date(), { numeralStyle: appStore.numeralStyle })
);

const categorySummaries = computed(() =>
  CATEGORIES.map((cat) => {
    const list = athkarStore.itemsForCategory(cat.key);
    return {
      ...cat,
      count: list.length,
      complete:
        cat.key !== 'all' &&
        cat.key !== 'favorites' &&
        list.length > 0 &&
        athkarStore.isCategoryComplete(cat.key),
    };
  })
);

const effectiveActiveId = computed(() => {
  const list = athkarStore.filteredItems;
  if (list.length === 0) return null;
  if (athkarStore.activeThikrId && list.some((it) => it.id === athkarStore.activeThikrId)) {
    return athkarStore.activeThikrId;
  }
  const firstPending = list.find((it) => !athkarStore.isCompleted(it.id));
  return firstPending ? firstPending.id : list[0].id;
});

const focusedIndex = computed(() => {
  const list = athkarStore.filteredItems;
  if (list.length === 0) return -1;
  const idx = list.findIndex((it) => it.id === effectiveActiveId.value);
  return idx >= 0 ? idx : 0;
});

const focusedItem = computed(() => {
  const list = athkarStore.filteredItems;
  if (list.length === 0 || focusedIndex.value < 0) return null;
  return list[focusedIndex.value];
});

const focusedRemaining = computed(() =>
  focusedItem.value ? athkarStore.getRemaining(focusedItem.value) : 0
);

const focusedCompleted = computed(() =>
  focusedItem.value ? athkarStore.isCompleted(focusedItem.value.id) : false
);

const emptyStateConfig = computed(() => {
  if (athkarStore.searchQuery) {
    return {
      icon: 'mdi-magnify',
      title: 'لا توجد نتائج مطابقة للبحث',
      description: 'جرّب البحث بكلمات أبسط أو امسح مربع البحث.',
    };
  }
  if (athkarStore.selectedCategory === 'favorites') {
    return {
      icon: 'mdi-heart-outline',
      title: 'قائمة المفضلة فارغة حالياً',
      description: 'اضغط على أيقونة القلب لإضافة أي ذكر إلى مفضلتك السريعة.',
    };
  }
  if (athkarStore.selectedCategory === 'custom') {
    return {
      icon: 'mdi-notebook-heart-outline',
      title: 'لم تُضف أدعية أو أذكاراً خاصة بك بعد',
      description: 'أضف أدعيتك وأذكارك الخاصة لتظهر هنا وتُدرج في التذكير الدوري.',
    };
  }
  return {
    icon: 'mdi-book-open-page-variant-outline',
    title: 'لم تُضَف أذكار هذا التصنيف بعد',
    description: 'اختر تصنيفاً آخر من الشريط العلوي أو أضف ذكراً مخصّصاً جديداً.',
  };
});

function pillarPercent(catKey) {
  const list = athkarStore.itemsForCategory(catKey);
  if (list.length === 0) return 0;
  const done = list.filter((it) => athkarStore.isCompleted(it.id, catKey)).length;
  return Math.round((done / list.length) * 100);
}

function selectCategory(key) {
  hapticTap(appStore.settings.hapticsEnabled);
  transitionName.value = 'thikr-next';
  athkarStore.selectedCategory = key;
  athkarStore.activeThikrId = null;
}

function handleSelectPillar(key) {
  hapticTap(appStore.settings.hapticsEnabled);
  if (key === 'tasbih') {
    router.push('/tasbih');
    return;
  }
  athkarStore.selectedCategory = key;
  athkarStore.activeThikrId = null;
}

function toggleSearchBar() {
  searchOpen.value = !searchOpen.value;
  if (!searchOpen.value) {
    athkarStore.searchQuery = '';
  }
}

async function cycleFontScale() {
  hapticTap(appStore.settings.hapticsEnabled);
  const cur = Number(appStore.settings.fontScale) || 2;
  const next = cur >= 4 ? 1 : cur + 1;
  await appStore.updateSettings({ fontScale: next });
}

function stepFocus(delta) {
  const list = athkarStore.filteredItems;
  if (list.length === 0) return;
  transitionName.value = delta >= 0 ? 'thikr-next' : 'thikr-prev';
  const nextIdx = Math.max(0, Math.min(list.length - 1, focusedIndex.value + delta));
  if (nextIdx !== focusedIndex.value) {
    hapticTap(appStore.settings.hapticsEnabled);
  }
  athkarStore.activeThikrId = list[nextIdx].id;
}

function selectFromList(id) {
  const list = athkarStore.filteredItems;
  const targetIdx = list.findIndex((it) => it.id === id);
  transitionName.value = targetIdx >= focusedIndex.value ? 'thikr-next' : 'thikr-prev';
  athkarStore.activeThikrId = id;
}

async function handleDecrement(item) {
  if (!item || athkarStore.isCompleted(item.id)) return;
  transitionName.value = 'thikr-next';
  const { completedNow } = await athkarStore.decrementThikr(item);
  if (completedNow) {
    hapticSuccess(appStore.settings.hapticsEnabled);
    srAnnouncement.value = 'تم إكمال الذكر بحمد الله';
    if (athkarStore.selectedCategory === 'evening' && athkarStore.isCategoryComplete('evening')) {
      setTimeout(() => {
        endOfDayDialogOpen.value = true;
      }, 450);
    }
  } else {
    hapticTap(appStore.settings.hapticsEnabled);
    srAnnouncement.value = `بقي ${athkarStore.getRemaining(item)}`;
  }
}

async function confirmCategoryReset() {
  await athkarStore.resetCategoryProgress();
  athkarStore.activeThikrId = null;
  appStore.showToast(`تم تصفير عدّاد ${currentCategoryMeta.value.label}`, 'info');
}

function openAddCustomDialog() {
  editingCustomItem.value = null;
  customDialogOpen.value = true;
}

function openEditCustomDialog(item) {
  editingCustomItem.value = item;
  customDialogOpen.value = true;
}

async function handleSaveCustom(payload) {
  try {
    if (payload.id) {
      await athkarStore.updateCustomThikr(payload.id, payload);
      appStore.showToast('تم تحديث الذكر المخصّص', 'success');
    } else {
      const created = await athkarStore.addCustomThikr(payload);
      athkarStore.selectedCategory = 'custom';
      if (created?.id) athkarStore.activeThikrId = created.id;
      appStore.showToast('تمت إضافة الذكر إلى أدعيتك الخاصة', 'success');
    }
  } catch {
    appStore.showToast('تعذّر حفظ الذكر المخصّص', 'error');
  }
}

async function handleDeleteCustom(item) {
  if (!item?.id) return;
  await athkarStore.deleteCustomThikr(item.id);
  athkarStore.activeThikrId = null;
  appStore.showToast('تم حذف الذكر المخصّص', 'info');
}

async function handleCopy(item) {
  try {
    await navigator.clipboard.writeText(item.text);
    appStore.showToast('تم نسخ الذكر إلى الحافظة', 'success');
  } catch {
    appStore.showToast('تعذّر نسخ النص', 'error');
  }
}

function onKeyDown(e) {
  if (customDialogOpen.value || endOfDayDialogOpen.value || quickJumpOpen.value) return;
  if (e.key === 'Escape' && pureReadingMode.value) {
    pureReadingMode.value = false;
    return;
  }
  const tag = e.target?.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;

  if (e.code === 'Space' || e.key === ' ') {
    if (focusedItem.value && !focusedCompleted.value) {
      e.preventDefault();
      handleDecrement(focusedItem.value);
    }
    return;
  }
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stepFocus(1);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    stepFocus(-1);
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown));
onActivated(() => window.addEventListener('keydown', onKeyDown));
onDeactivated(() => window.removeEventListener('keydown', onKeyDown));
onUnmounted(() => window.removeEventListener('keydown', onKeyDown));
</script>

<template>
  <v-container class="py-3 px-3 athkar-view" fluid>
    <!-- Compact Sanctuary Header (Thikr-First: Minimal Vertical Height) -->
    <CompactSanctuaryHeader
      :atmosphere="atmosphere"
      :hijri-date="hijriTodayLabel"
      :category-label="currentCategoryMeta.label"
      :progress="athkarStore.categoryProgress"
      :morning-percent="pillarPercent('morning')"
      :evening-percent="pillarPercent('evening')"
      :after-prayer-percent="pillarPercent('after_prayer')"
      :tasbih-percent="tasbihStore.progressPercent"
      :numeral-style="appStore.numeralStyle"
      @open-end-of-day="endOfDayDialogOpen = true"
      @open-add-custom="openAddCustomDialog"
      @select-pillar="handleSelectPillar"
    />

    <!-- Sleek Category Strip -->
    <CategoryStripBar
      :categories="categorySummaries"
      :selected-key="athkarStore.selectedCategory"
      :numeral-style="appStore.numeralStyle"
      @select="selectCategory"
    />

    <!-- Balanced Streak & Quick Utility Band -->
    <div
      class="utility-band mb-3"
      :class="{ 'utility-band--dock-only': Boolean(athkarStore.searchQuery) }"
    >
      <StreakInsightsCard
        v-if="!athkarStore.searchQuery"
        :stats="appStore.stats"
        :numeral-style="appStore.numeralStyle"
      />

      <div class="utility-dock" role="toolbar" aria-label="أدوات القراءة والبحث">
        <button
          type="button"
          class="utility-dock-btn"
          :disabled="athkarStore.filteredItems.length === 0"
          aria-label="قائمة أذكار القسم"
          title="قائمة أذكار القسم"
          @click="quickJumpOpen = true"
        >
          <v-icon icon="mdi-format-list-bulleted" size="17" />
          <span>القائمة</span>
        </button>

        <button
          type="button"
          class="utility-dock-btn"
          :class="{ 'utility-dock-btn--active': searchOpen || Boolean(athkarStore.searchQuery) }"
          aria-label="بحث في الأذكار"
          title="بحث في الأذكار"
          @click="toggleSearchBar"
        >
          <v-icon :icon="searchOpen ? 'mdi-close' : 'mdi-magnify'" size="17" />
          <span>بحث</span>
        </button>

        <button
          type="button"
          class="utility-dock-btn"
          aria-label="تغيير حجم الخط"
          title="تغيير حجم الخط"
          @click="cycleFontScale"
        >
          <v-icon icon="mdi-format-size" size="17" />
          <span>الخط</span>
        </button>

        <v-menu v-if="athkarStore.categoryProgress.completed > 0" location="bottom end">
          <template #activator="{ props: resetProps }">
            <button
              v-bind="resetProps"
              type="button"
              class="utility-dock-btn utility-dock-btn--reset"
              aria-label="تصفير عدّاد القسم"
              title="تصفير عدّاد القسم"
            >
              <v-icon icon="mdi-refresh" size="17" />
              <span>تصفير</span>
            </button>
          </template>
          <v-card class="athkar-surface-card pa-3" width="220" rounded="xl">
            <div class="text-caption font-weight-bold mb-2">
              تصفير عدّاد «{{ currentCategoryMeta.label }}»؟
            </div>
            <div class="d-flex justify-end ga-2">
              <v-btn size="x-small" variant="text">إلغاء</v-btn>
              <v-btn
                size="x-small"
                color="error"
                variant="flat"
                @click="confirmCategoryReset"
              >
                نعم، تصفير
              </v-btn>
            </div>
          </v-card>
        </v-menu>
      </div>
    </div>

    <!-- Expandable Search Bar -->
    <v-expand-transition>
      <div v-if="searchOpen || athkarStore.searchQuery" class="mb-3">
        <v-text-field
          v-model="athkarStore.searchQuery"
          placeholder="ابحث في الأذكار (بدون الحاجة للتشكيل)..."
          prepend-inner-icon="mdi-magnify"
          clearable
          density="compact"
          variant="solo"
          flat
          hide-details
          rounded="pill"
          class="athkar-search-field"
        >
          <template v-if="athkarStore.searchQuery" #append-inner>
            <v-chip size="x-small" color="primary" variant="tonal" class="num-tabular me-1">
              {{ formatNumber(athkarStore.filteredItems.length, { numeralStyle: appStore.numeralStyle }) }} نتيجة
            </v-chip>
          </template>
        </v-text-field>
      </div>
    </v-expand-transition>

    <!-- Loading State -->
    <div v-if="athkarStore.loading" class="py-8 text-center">
      <v-progress-circular indeterminate color="primary" />
    </div>

    <!-- Empty State -->
    <EmptyStateCard
      v-else-if="athkarStore.filteredItems.length === 0"
      :icon="emptyStateConfig.icon"
      :title="emptyStateConfig.title"
      :description="emptyStateConfig.description"
    >
      <v-btn
        v-if="athkarStore.selectedCategory === 'custom' && !athkarStore.searchQuery"
        size="small"
        variant="flat"
        color="primary"
        prepend-icon="mdi-plus"
        @click="openAddCustomDialog"
      >
        إضافة ذكر خاص الآن
      </v-btn>
      <v-btn
        v-if="athkarStore.searchQuery"
        size="small"
        variant="tonal"
        color="primary"
        @click="athkarStore.searchQuery = ''"
      >
        مسح البحث
      </v-btn>
    </EmptyStateCard>

    <!-- Thikr-First Focus Stage -->
    <div v-else class="focus-stage">
      <v-card
        v-if="athkarStore.categoryProgress.isComplete && !athkarStore.searchQuery"
        class="athkar-surface-card pa-4 text-center mb-3"
        color="surface"
        rounded="xl"
      >
        <div class="d-flex align-center justify-center ga-2 mb-1">
          <v-icon icon="mdi-check-decagram" size="24" color="success" />
          <h3 class="text-subtitle-1 font-weight-bold text-primary">تقبّل الله طاعتك!</h3>
        </div>
        <p class="text-caption text-medium-emphasis mb-3">
          أتممت جميع {{ currentCategoryMeta.label }} ({{ formatNumber(athkarStore.categoryProgress.total, { numeralStyle: appStore.numeralStyle }) }}) بحمد الله.
        </p>
        <div class="d-flex justify-center ga-2 flex-wrap">
          <v-btn
            size="small"
            color="primary"
            variant="flat"
            rounded="pill"
            prepend-icon="mdi-share-variant"
            @click="endOfDayDialogOpen = true"
          >
            مشاركة ختم اليوم
          </v-btn>
          <v-btn
            size="small"
            color="secondary"
            variant="tonal"
            rounded="pill"
            prepend-icon="mdi-refresh"
            @click="confirmCategoryReset"
          >
            قراءة من جديد
          </v-btn>
        </div>
      </v-card>

      <FocusThikrReader
        v-if="focusedItem"
        :item="focusedItem"
        :index="focusedIndex"
        :total="athkarStore.filteredItems.length"
        :remaining="focusedRemaining"
        :completed="focusedCompleted"
        :favorite="athkarStore.isFavorite(focusedItem.id)"
        :category-percent="athkarStore.categoryProgress.percent"
        :transition-name="transitionName"
        :numeral-style="appStore.numeralStyle"
        @decrement="handleDecrement"
        @step="stepFocus"
        @reset="athkarStore.resetThikr($event)"
        @copy="handleCopy"
        @toggle-favorite="athkarStore.toggleFavorite($event)"
        @edit="openEditCustomDialog"
        @delete="handleDeleteCustom"
        @open-pure-mode="pureReadingMode = true"
        @open-list="quickJumpOpen = true"
      />
    </div>

    <PureReadingOverlay
      v-model="pureReadingMode"
      :item="focusedItem"
      :index="focusedIndex"
      :total="athkarStore.filteredItems.length"
      :remaining="focusedRemaining"
      :completed="focusedCompleted"
      :category-label="currentCategoryMeta.label"
      :transition-name="transitionName"
      :numeral-style="appStore.numeralStyle"
      @decrement="handleDecrement"
      @step="stepFocus"
    />

    <ThikrQuickJumpDialog
      v-model="quickJumpOpen"
      :items="athkarStore.filteredItems"
      :active-id="effectiveActiveId"
      :category-label="currentCategoryMeta.label"
      :is-completed-fn="(id) => athkarStore.isCompleted(id)"
      :get-remaining-fn="(item) => athkarStore.getRemaining(item)"
      :numeral-style="appStore.numeralStyle"
      @select="selectFromList"
    />

    <CustomThikrDialog
      v-if="customDialogOpen"
      v-model="customDialogOpen"
      :editing-item="editingCustomItem"
      @save="handleSaveCustom"
    />

    <EndOfDayCardDialog
      v-if="endOfDayDialogOpen"
      v-model="endOfDayDialogOpen"
      :athkar-completed="athkarStore.progress.completedIds.length"
      :tasbih-today="tasbihStore.todayCount"
      :streak-days="appStore.stats.currentStreak || 0"
      :hijri-date="hijriTodayLabel"
      :numeral-style="appStore.numeralStyle"
      @shared="appStore.showToast($event, 'success')"
    />

    <span class="sr-only" aria-live="polite">{{ srAnnouncement }}</span>
  </v-container>
</template>

<style scoped>
.utility-band {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}

@media (min-width: 720px) {
  .utility-band {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 10px;
  }

  .utility-band--dock-only {
    grid-template-columns: minmax(0, 1fr);
  }
}

.utility-dock {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 16px;
  background: rgb(var(--v-theme-surface));
  border: 1px solid var(--athkar-border);
  box-shadow: var(--athkar-shadow-sm), var(--athkar-surface-highlight);
}

.utility-dock-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.84);
  font-family: inherit;
  font-size: 0.76rem;
  font-weight: 700;
  line-height: 1;
  height: 34px;
  padding: 0 11px;
  border-radius: 12px;
  flex: 1 1 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease, transform 0.12s ease;
}

@media (min-width: 720px) {
  .utility-dock-btn {
    flex: 0 0 auto;
    padding: 0 12px;
  }

  .utility-band--dock-only .utility-dock-btn {
    flex: 1 1 0;
  }
}

.utility-dock-btn:hover:not(:disabled) {
  background: var(--athkar-emerald-soft);
  color: rgb(var(--v-theme-primary));
}

.utility-dock-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.utility-dock-btn:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.utility-dock-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.utility-dock-btn--active {
  background: var(--athkar-active-chip-bg);
  color: var(--athkar-active-chip-fg);
}

.utility-dock-btn--active:hover:not(:disabled) {
  background: var(--athkar-active-chip-bg);
  color: var(--athkar-active-chip-fg);
}

.utility-dock-btn--reset {
  color: rgba(var(--v-theme-on-surface), 0.68);
}

.athkar-search-field :deep(.v-field) {
  border: 1px solid var(--athkar-border);
  box-shadow: var(--athkar-shadow-sm);
  background: rgb(var(--v-theme-surface));
}
</style>
