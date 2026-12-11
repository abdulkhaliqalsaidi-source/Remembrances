<template>
  <v-container class="py-3 px-3 athkar-view" fluid>
    <!-- Hero Progress & Contextual Greeting Card -->
    <v-card class="athkar-hero-card pa-4 mb-3" rounded="xl">
      <IslamicOrnament
        variant="filigree"
        :size="136"
        class="hero-ornament"
      />

      <div class="d-flex align-center justify-space-between ga-3 position-relative">
        <div class="flex-grow-1">
          <div class="d-flex align-center flex-wrap ga-2 mb-1">
            <span class="hero-calligraphy-greeting">
              {{ timeGreeting }}
            </span>
          </div>
          <div class="text-caption opacity-75 mb-2">
            {{ hijriTodayLabel }}
          </div>
          <div class="text-h6 font-weight-bold d-flex align-center flex-wrap ga-2 line-height-tight">
            <span>{{ currentCategoryMeta.label }}</span>
            <v-chip
              v-if="suggestedSwitch"
              size="x-small"
              variant="flat"
              class="cursor-pointer font-weight-bold hero-gold-pill"
              @click="athkarStore.selectedCategory = suggestedSwitch.key"
            >
              انتقل لـ{{ suggestedSwitch.label }}
              <v-icon icon="mdi-arrow-left" size="12" end />
            </v-chip>
          </div>

          <div class="text-caption opacity-85 mt-1 num-tabular">
            <template v-if="athkarStore.categoryProgress.total === 0">
              لا توجد أذكار مسجلة في هذا التصنيف حالياً
            </template>
            <template v-else-if="athkarStore.categoryProgress.isComplete">
              أتممت جميع أذكار هذا القسم بحمد الله ✓
            </template>
            <template v-else>
              أنجزت {{ athkarStore.categoryProgress.completed }} من أصل {{ athkarStore.categoryProgress.total }} أذكار
            </template>
          </div>
        </div>

        <v-progress-circular
          v-if="athkarStore.categoryProgress.total > 0"
          :model-value="athkarStore.categoryProgress.percent"
          :size="64"
          :width="5.5"
          :color="athkarStore.categoryProgress.isComplete ? '#7CE0AC' : '#F5D87E'"
          bg-color="rgba(255, 255, 255, 0.16)"
          class="flex-shrink-0 hero-ring"
        >
          <span class="text-body-2 font-weight-bold num-tabular text-white">
            {{ athkarStore.categoryProgress.percent }}%
          </span>
        </v-progress-circular>
      </div>

      <!-- Toolbar inside Hero -->
      <div
        v-if="athkarStore.filteredItems.length > 0 || athkarStore.categoryProgress.completed > 0"
        class="d-flex align-center justify-space-between flex-wrap ga-2 mt-3 pt-2 hero-toolbar position-relative"
      >
        <!-- View Mode Switcher: List vs Focus -->
        <div class="d-flex align-center ga-1">
          <v-btn-toggle
            v-model="viewMode"
            mandatory
            density="compact"
            rounded="pill"
            class="hero-mode-toggle"
          >
            <v-btn value="list" size="x-small" prepend-icon="mdi-format-list-bulleted">
              قائمة
            </v-btn>
            <v-btn value="focus" size="x-small" prepend-icon="mdi-card-text-outline">
              تركيز
            </v-btn>
          </v-btn-toggle>

          <v-btn
            v-if="viewMode === 'list' && athkarStore.categoryProgress.completed > 0 && !athkarStore.categoryProgress.isComplete"
            size="x-small"
            rounded="pill"
            :variant="hideCompleted ? 'flat' : 'tonal'"
            :color="hideCompleted ? undefined : 'white'"
            :class="{ 'hero-gold-pill font-weight-bold': hideCompleted }"
            :prepend-icon="hideCompleted ? 'mdi-eye-outline' : 'mdi-eye-off-outline'"
            @click="hideCompleted = !hideCompleted"
          >
            {{ hideCompleted ? 'إظهار المكتمل' : 'إخفاء المكتمل' }}
          </v-btn>
          <v-btn
            size="x-small"
            rounded="pill"
            variant="tonal"
            color="white"
            prepend-icon="mdi-plus"
            @click="openAddCustomDialog"
          >
            إضافة ذكر
          </v-btn>
        </div>

        <!-- Safe Reset with confirmation menu -->
        <v-menu v-if="athkarStore.categoryProgress.completed > 0" location="bottom end">
          <template #activator="{ props: resetProps }">
            <v-btn
              v-bind="resetProps"
              size="x-small"
              rounded="pill"
              variant="text"
              color="white"
              prepend-icon="mdi-refresh"
              class="opacity-90"
            >
              تصفير
            </v-btn>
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
    </v-card>

    <!-- Search Field -->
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
      class="mb-3 athkar-search-field"
    >
      <template v-if="athkarStore.searchQuery" #append-inner>
        <v-chip size="x-small" color="primary" variant="tonal" class="num-tabular me-1">
          {{ athkarStore.filteredItems.length }} نتيجة
        </v-chip>
      </template>
    </v-text-field>

    <!-- Category Chips -->
    <div class="categories-strip mb-3">
      <v-chip-group
        v-model="athkarStore.selectedCategory"
        mandatory
        show-arrows
        selected-class="category-chip--active"
        class="py-0"
      >
        <v-chip
          v-for="cat in categorySummaries"
          :key="cat.key"
          :value="cat.key"
          size="small"
          variant="tonal"
          class="me-1 category-chip"
          :class="{ 'opacity-55': cat.count === 0 && cat.key !== 'favorites' }"
          :prepend-icon="cat.icon"
        >
          <span>{{ cat.label }}</span>
          <v-icon
            v-if="cat.complete"
            icon="mdi-check-circle"
            size="14"
            end
            color="success"
          />
          <span
            v-else-if="cat.count > 0"
            class="cat-count-badge ms-1 num-tabular"
          >
            {{ cat.count }}
          </span>
        </v-chip>
      </v-chip-group>
    </div>

    <!-- Streak & Weekly Insights -->
    <StreakInsightsCard
      v-if="!athkarStore.searchQuery"
      :stats="appStore.stats"
    />

    <!-- Loading State -->
    <div v-if="athkarStore.loading" class="py-8 text-center">
      <v-progress-circular indeterminate color="primary" />
    </div>

    <!-- Empty State -->
    <v-card
      v-else-if="athkarStore.filteredItems.length === 0"
      class="athkar-surface-card pa-6 text-center mt-2"
      color="surface"
      rounded="xl"
    >
      <v-avatar color="surface-variant" size="58" class="mb-3">
        <v-icon
          :icon="athkarStore.selectedCategory === 'favorites' ? 'mdi-heart-outline' : 'mdi-book-open-page-variant-outline'"
          size="28"
          color="secondary"
        />
      </v-avatar>
      <div class="text-subtitle-1 font-weight-bold mb-1">
        <template v-if="athkarStore.searchQuery">
          لا توجد نتائج مطابقة للبحث
        </template>
        <template v-else-if="athkarStore.selectedCategory === 'favorites'">
          قائمة المفضلة فارغة حالياً
        </template>
        <template v-else-if="athkarStore.selectedCategory === 'custom'">
          لم تُضف أدعية أو أذكاراً خاصة بك بعد
        </template>
        <template v-else>
          لم تُضَف أذكار هذا التصنيف بعد
        </template>
      </div>
      <p class="text-caption text-medium-emphasis mb-3">
        <template v-if="athkarStore.searchQuery">
          جرّب البحث بكلمات أبسط أو امسح مربع البحث.
        </template>
        <template v-else-if="athkarStore.selectedCategory === 'favorites'">
          اضغط على أيقونة القلب بجانب أي ذكر لإضافته إلى مفضلتك السريعة.
        </template>
        <template v-else-if="athkarStore.selectedCategory === 'custom'">
          أضف أدعيتك وأذكارك الخاصة لتظهر هنا وتُدرج تلقائياً في التذكير الدوري.
        </template>
        <template v-else>
          اختر تصنيفاً آخر من الأعلى أو أضف ذكراً مخصّصاً جديداً.
        </template>
      </p>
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
    </v-card>

    <!-- FOCUS MODE (Distraction-free single thikr reader) -->
    <div v-else-if="viewMode === 'focus'" class="focus-stage">
      <!-- Completion Celebration in Focus Mode -->
      <v-card
        v-if="athkarStore.categoryProgress.isComplete && !athkarStore.searchQuery"
        class="athkar-surface-card pa-6 text-center mb-3"
        color="surface"
        rounded="xl"
      >
        <v-avatar color="success" variant="tonal" size="64" class="mb-3">
          <v-icon icon="mdi-check-decagram" size="34" color="success" />
        </v-avatar>
        <h3 class="text-h6 font-weight-bold text-primary mb-1">
          تقبّل الله طاعتك!
        </h3>
        <p class="text-body-2 text-medium-emphasis mb-4">
          أتممت جميع {{ currentCategoryMeta.label }} ({{ athkarStore.categoryProgress.total }}) بحمد الله.
        </p>
        <div class="d-flex justify-center ga-2 flex-wrap">
          <v-btn
            color="primary"
            variant="tonal"
            prepend-icon="mdi-format-list-bulleted"
            @click="viewMode = 'list'"
          >
            عرض القائمة
          </v-btn>
          <v-btn
            color="secondary"
            variant="flat"
            prepend-icon="mdi-refresh"
            @click="confirmCategoryReset"
          >
            قراءة من جديد
          </v-btn>
        </div>
      </v-card>

      <!-- Focused Single Thikr Card -->
      <v-card
        v-if="focusedItem"
        class="athkar-surface-card focus-card pa-5"
        color="surface"
        rounded="xl"
      >
        <div class="d-flex align-center justify-space-between mb-3">
          <div class="d-flex align-center ga-2">
            <v-chip size="x-small" color="primary" variant="tonal" class="font-weight-bold num-tabular">
              ذكر {{ focusedIndex + 1 }} من {{ athkarStore.filteredItems.length }}
            </v-chip>
            <v-chip
              v-if="athkarStore.isCompleted(focusedItem.id)"
              size="x-small"
              color="success"
              variant="flat"
              prepend-icon="mdi-check"
            >
              مكتمل
            </v-chip>
          </div>

          <div class="d-flex align-center ga-1">
            <v-btn
              icon="mdi-chevron-right"
              size="small"
              variant="tonal"
              :disabled="focusedIndex <= 0"
              title="الذكر السابق (سهم يمين)"
              @click="stepFocus(-1)"
            />
            <v-btn
              icon="mdi-chevron-left"
              size="small"
              variant="tonal"
              :disabled="focusedIndex >= athkarStore.filteredItems.length - 1"
              title="الذكر التالي (سهم يسار)"
              @click="stepFocus(1)"
            />
          </div>
        </div>

        <p class="athkar-text focus-athkar-text text-high-emphasis mb-4">
          {{ focusedItem.text }}
        </p>

        <div
          v-if="focusedItem.virtue"
          class="athkar-virtue focus-virtue pa-3 rounded-lg mb-4"
        >
          <div class="d-flex align-start ga-2">
            <v-icon icon="mdi-sparkles" size="16" color="secondary" class="mt-1 flex-shrink-0" />
            <span class="text-on-surface-variant">{{ focusedItem.virtue }}</span>
          </div>
        </div>

        <div class="text-center mb-4">
          <div class="d-inline-flex position-relative align-center justify-center">
            <svg class="focus-ring-svg" width="128" height="128" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r="56"
                fill="none"
                stroke="var(--athkar-emerald-soft)"
                stroke-width="7"
              />
              <circle
                cx="64"
                cy="64"
                r="56"
                fill="none"
                :stroke="athkarStore.isCompleted(focusedItem.id) ? 'rgb(var(--v-theme-success))' : 'rgb(var(--v-theme-primary))'"
                stroke-width="7"
                stroke-linecap="round"
                :stroke-dasharray="focusRingCircumference"
                :stroke-dashoffset="focusRingOffset"
                transform="rotate(-90 64 64)"
                class="focus-ring-arc"
              />
            </svg>
            <v-btn
              class="focus-tap-btn"
              :color="athkarStore.isCompleted(focusedItem.id) ? 'success' : 'primary'"
              elevation="2"
              @click="handleDecrement(focusedItem)"
            >
              <div class="d-flex flex-column align-center">
                <template v-if="athkarStore.isCompleted(focusedItem.id)">
                  <v-icon icon="mdi-check" size="30" />
                  <span class="text-caption font-weight-bold">تم</span>
                </template>
                <template v-else>
                  <span class="text-h4 font-weight-bold num-tabular">
                    {{ athkarStore.getRemaining(focusedItem) }}
                  </span>
                  <span class="text-caption opacity-80 num-tabular">
                    من {{ focusedItem.repeat }}
                  </span>
                </template>
              </div>
            </v-btn>
          </div>
          <div class="text-caption text-medium-emphasis mt-2">
            اضغط الدائرة أو مفتاح المسافة (Space) للتسبيح والانتقال التلقائي
          </div>
        </div>

        <v-divider class="mb-3" />

        <div class="d-flex align-center justify-space-between ga-2">
          <span class="athkar-source text-medium-emphasis flex-grow-1">
            {{ focusedItem.source }}
          </span>
          <div class="d-flex align-center ga-1">
            <v-btn
              v-if="athkarStore.getRemaining(focusedItem) < focusedItem.repeat"
              icon="mdi-restart"
              size="small"
              variant="text"
              title="إعادة عدّاد هذا الذكر"
              @click="athkarStore.resetThikr(focusedItem)"
            />
            <v-btn
              icon="mdi-content-copy"
              size="small"
              variant="text"
              title="نسخ الذكر"
              @click="handleCopy(focusedItem)"
            />
            <v-btn
              :icon="athkarStore.isFavorite(focusedItem.id) ? 'mdi-heart' : 'mdi-heart-outline'"
              size="small"
              variant="text"
              :color="athkarStore.isFavorite(focusedItem.id) ? 'error' : 'medium-emphasis'"
              title="المفضلة"
              @click="athkarStore.toggleFavorite(focusedItem.id)"
            />
          </div>
        </div>
      </v-card>
    </div>

    <!-- LIST MODE -->
    <template v-else>
      <div class="d-flex align-center justify-space-between mb-2 px-1">
        <span class="text-caption text-medium-emphasis">
          اضغط على البطاقة أو مفتاح <kbd class="kbd-hint">Space</kbd> للعد التلقائي
        </span>
        <span v-if="hideCompleted && hiddenCompletedCount > 0" class="text-caption text-primary font-weight-medium">
          تم إخفاء {{ hiddenCompletedCount }} مكتمل
        </span>
      </div>

      <transition-group name="fade-slide" tag="div">
        <ThikrCard
          v-for="(item, idx) in visibleListItems"
          :key="item.id"
          :item="item"
          :order-index="idx + 1"
          :remaining="athkarStore.getRemaining(item)"
          :completed="athkarStore.isCompleted(item.id)"
          :favorite="athkarStore.isFavorite(item.id)"
          :active="effectiveActiveId === item.id"
          @activate="athkarStore.activeThikrId = $event"
          @decrement="handleDecrement"
          @reset="athkarStore.resetThikr($event)"
          @copy="handleCopy"
          @toggle-favorite="athkarStore.toggleFavorite($event)"
          @edit="openEditCustomDialog"
          @delete="handleDeleteCustom"
        />
      </transition-group>
    </template>

    <!-- Custom Thikr Add/Edit Dialog -->
    <CustomThikrDialog
      v-model="customDialogOpen"
      :editing-item="editingCustomItem"
      @save="handleSaveCustom"
    />
  </v-container>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import ThikrCard from '@/components/ThikrCard.vue';
import IslamicOrnament from '@/components/IslamicOrnament.vue';
import CustomThikrDialog from '@/components/CustomThikrDialog.vue';
import StreakInsightsCard from '@/components/StreakInsightsCard.vue';
import { useAthkarStore } from '@/stores/athkarStore';
import { useAppStore } from '@/stores/appStore';
import { CATEGORIES, getCategoryMeta } from '@/utils/categories';

const athkarStore = useAthkarStore();
const appStore = useAppStore();

const viewMode = ref('list'); // 'list' | 'focus'
const hideCompleted = ref(false);
const customDialogOpen = ref(false);
const editingCustomItem = ref(null);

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
      await athkarStore.addCustomThikr(payload);
      athkarStore.selectedCategory = 'custom';
      appStore.showToast('تمت إضافة الذكر إلى أدعيتك الخاصة', 'success');
    }
  } catch {
    appStore.showToast('تعذّر حفظ الذكر المخصّص', 'error');
  }
}

async function handleDeleteCustom(item) {
  if (!item?.id) return;
  await athkarStore.deleteCustomThikr(item.id);
  appStore.showToast('تم حذف الذكر المخصّص', 'info');
}

const currentCategoryMeta = computed(() => getCategoryMeta(athkarStore.selectedCategory));

const timeGreeting = computed(() => {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) return 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ';
  if (hour >= 12 && hour < 15) return 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ';
  return 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ';
});

const hijriTodayLabel = computed(() => {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }
});

const suggestedSwitch = computed(() => {
  const hour = new Date().getHours();
  if (hour >= 15 && athkarStore.selectedCategory === 'morning') {
    return getCategoryMeta('evening');
  }
  if (hour >= 4 && hour < 11 && athkarStore.selectedCategory === 'evening') {
    return getCategoryMeta('morning');
  }
  return null;
});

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

const visibleListItems = computed(() => {
  if (!hideCompleted.value || athkarStore.categoryProgress.isComplete) {
    return athkarStore.filteredItems;
  }
  return athkarStore.filteredItems.filter((it) => !athkarStore.isCompleted(it.id));
});

const hiddenCompletedCount = computed(
  () => athkarStore.filteredItems.length - visibleListItems.value.length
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

const focusRingCircumference = 2 * Math.PI * 56;
const focusRingOffset = computed(() => {
  if (!focusedItem.value) return focusRingCircumference;
  const total = Math.max(1, Number(focusedItem.value.repeat) || 1);
  const rem = Math.max(0, athkarStore.getRemaining(focusedItem.value));
  const ratio = Math.min(1, Math.max(0, (total - rem) / total));
  return focusRingCircumference * (1 - ratio);
});

function stepFocus(delta) {
  const list = athkarStore.filteredItems;
  if (list.length === 0) return;
  const nextIdx = Math.max(0, Math.min(list.length - 1, focusedIndex.value + delta));
  athkarStore.activeThikrId = list[nextIdx].id;
}

async function confirmCategoryReset() {
  await athkarStore.resetCategoryProgress();
  hideCompleted.value = false;
  appStore.showToast(`تم تصفير عدّاد ${currentCategoryMeta.value.label}`, 'info');
}

async function scrollToCard(thikrId) {
  if (!thikrId || viewMode.value !== 'list') return;
  await nextTick();
  const el = document.getElementById(`thikr-${thikrId}`);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

async function handleDecrement(item) {
  const { completedNow, nextThikrId } = await athkarStore.decrementThikr(item);
  if (completedNow && nextThikrId) {
    setTimeout(() => {
      scrollToCard(nextThikrId);
    }, 200);
  }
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
  const tag = e.target?.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;

  if (e.code === 'Space' || e.key === ' ') {
    const activeItem = athkarStore.filteredItems.find((it) => it.id === effectiveActiveId.value);
    if (activeItem && !athkarStore.isCompleted(activeItem.id)) {
      e.preventDefault();
      handleDecrement(activeItem);
    }
    return;
  }

  if (viewMode.value === 'focus') {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepFocus(1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepFocus(-1);
    }
  }
}

watch(
  () => athkarStore.activeThikrId,
  (id) => {
    if (id && viewMode.value === 'list') scrollToCard(id);
  }
);

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
  if (athkarStore.activeThikrId) {
    scrollToCard(athkarStore.activeThikrId);
  }
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown);
});
</script>

<style scoped>
.hero-ornament {
  position: absolute;
  inset-inline-end: -24px;
  top: -24px;
  color: #f5d87e;
  opacity: 0.78;
}

.hero-calligraphy-greeting {
  font-family: var(--athkar-arabic-font);
  font-size: 1.08rem;
  color: #f6dc8a;
  line-height: 1.4;
}

.hero-ring {
  filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.25));
}

.line-height-tight {
  line-height: 1.25;
}

.hero-toolbar {
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}

.hero-mode-toggle {
  background: rgba(255, 255, 255, 0.12) !important;
  height: 28px !important;
}

.hero-mode-toggle :deep(.v-btn) {
  color: rgba(255, 255, 255, 0.85) !important;
  min-width: 68px;
}

.hero-mode-toggle :deep(.v-btn--active) {
  background: #ffffff !important;
  color: #145333 !important;
  font-weight: 700;
}

.athkar-search-field :deep(.v-field) {
  border: 1px solid var(--athkar-border);
  box-shadow: var(--athkar-shadow-sm);
  background: rgb(var(--v-theme-surface));
}

.categories-strip {
  overflow-x: auto;
  white-space: nowrap;
  padding-bottom: 4px;
}

.category-chip {
  border: 1px solid var(--athkar-border);
  font-weight: 600;
  transition: transform 0.15s ease, box-shadow 0.2s ease;
}

.category-chip--active {
  background: var(--athkar-active-chip-bg) !important;
  color: var(--athkar-active-chip-fg) !important;
  border-color: transparent !important;
  box-shadow: 0 4px 12px rgba(15, 77, 46, 0.22);
}

.cat-count-badge {
  font-size: 0.68rem;
  opacity: 0.78;
}

.kbd-hint {
  display: inline-block;
  padding: 1px 6px;
  font-size: 0.7rem;
  font-family: inherit;
  border-radius: 6px;
  border: 1px solid var(--athkar-border-strong);
  background: rgb(var(--v-theme-surface));
}

.focus-card {
  position: relative;
}

.focus-athkar-text {
  font-size: calc(1.52rem * var(--athkar-font-scale));
  line-height: 2.25;
}

.focus-virtue {
  background: var(--athkar-gold-soft);
  border-inline-start: 3px solid rgb(var(--v-theme-secondary));
}

.focus-ring-svg {
  display: block;
}

.focus-ring-arc {
  transition: stroke-dashoffset 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.focus-tap-btn {
  position: absolute;
  width: 98px !important;
  height: 98px !important;
  border-radius: 50% !important;
}
</style>
