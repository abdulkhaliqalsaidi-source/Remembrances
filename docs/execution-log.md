# سجل مراحل التنفيذ — أذكار المسلم

## المرحلة التأسيسية (مكتملة)
- فحص كامل لبنية المشروع (`Vue 3`, `Vuetify 3`, `Pinia`, `Electron`, `Capacitor Android`).
- تسجيل قياسات الحزمة المبدئية قبل التحسين:
  - إجمالي `dist/`: `5971.84 KB` (`JS: 559.04 KB`, `CSS: 704.79 KB`, `Fonts: 4366.95 KB`, `MDI Webfont: 3522.21 KB`).
- إصلاح أيقونة غير موجودة (`mdi-sparkles` -> `mdi-star-four-points-outline`) في `AthkarView.vue` و`ThikrCard.vue`.
- إنشاء أداة استخراج الأيقونات المتجهية SVG ([scripts/extract_mdi_svg.py](file:///C:/Users/ali/Desktop/ascher/Remembrances/scripts/extract_mdi_svg.py)) وإنشاء [src/utils/icons.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/utils/icons.js) واستبدال خط `@mdi/font` الثقيل بـ `mdi-svg` في [src/plugins/vuetify.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/plugins/vuetify.js).
- تحسين تحميل الخطوط المحلية إلى WOFF2 فقط (`Arabic + Latin`) عبر [src/assets/styles/fonts.css](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/assets/styles/fonts.css).
- إنشاء ملف المتغيرات التصميمية [src/assets/styles/tokens.css](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/assets/styles/tokens.css) بأربعة ثيمات متكاملة.
- إنشاء وحدة تنسيق الأرقام والتواريخ الموحدة [src/utils/formatters.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/utils/formatters.js).
- إنشاء المكونات المشتركة في `src/components/common/` (`SectionCard`, `EmptyStateCard`, `ProgressRingSvg`, `ArabicTextBlock`).
- تحديث الإعدادات الافتراضية بتوافق رجعي كامل في `electron/store.js` و`src/utils/capacitorBridge.js` و`src/stores/appStore.js`.

---

## المرحلة الأولى: إعادة بناء الشاشة الرئيسية وصدفة التطبيق (مكتملة)
- إعادة هيكلة [src/views/AthkarView.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/views/AthkarView.vue) وفق فلسفة **«الذكر أولاً»**:
  - تقليص البطل العلوي إلى [CompactSanctuaryHeader.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/athkar/CompactSanctuaryHeader.vue) مع قائمة منبثقة لحلقة الإنجاز اليومي.
  - استبدال شبكة التصنيفات الطويلة بشريط تصنيفات أفقي مدمج [CategoryStripBar.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/athkar/CategoryStripBar.vue) مع نافذة «كل التصنيفات».
  - رفع بطاقة القراءة والعد التفاعلي إلى صدارة الشاشة عبر [FocusThikrReader.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/athkar/FocusThikrReader.vue).
  - إضافة [ThikrQuickJumpDialog.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/athkar/ThikrQuickJumpDialog.vue) للانتقال السريع لأي ذكر داخل التصنيف.
- إعادة بناء [src/App.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/App.vue) وفصل [WebFloatingToast.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/WebFloatingToast.vue)، وإضافة شريط تنقل جانبي للشاشات العريضة (`>= 840px`) مع إيقاف المؤقتات في الخلفية عند إخفاء النافذة.
- توحيد تنسيق الأرقام والتواريخ الهجرية والميلادية والأوقات في جميع الشاشات والمكونات.

---

## المرحلة الثانية: القراءة والتفاعل الحسي والمسبحة والصلاة (مكتملة)
- تنفيذ الانتقالات الاتجاهية الناعمة بين الأذكار المتوافقة مع RTL (`thikr-next` / `thikr-prev`)، ودعم السحب باللمس وأسهم لوحة المفاتيح و`Space` و`Escape`.
- إنشاء **وضع القراءة النقية** عبر [PureReadingOverlay.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/athkar/PureReadingOverlay.vue).
- إعادة بناء [src/views/TasbihView.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/views/TasbihView.vue) وتقسيمها إلى:
  - [TasbihBeadStage.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/tasbih/TasbihBeadStage.vue): مدار 24 خرزة متحركة وثلاث خامات تفاعلية (**العقيق الزمردي**، **خشب العود**، **الصدف اللؤلؤي**) مع عدّاد الدورات.
  - [TasbihControlsCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/tasbih/TasbihControlsCard.vue): منتقي الذكر السريع والأهداف وخامة المسبحة.
  - [TasbihStatsCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/tasbih/TasbihStatsCard.vue) و[TasbihPocketOverlay.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/tasbih/TasbihPocketOverlay.vue).
- إعادة بناء [src/views/PrayerView.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/views/PrayerView.vue) وتقسيمها إلى:
  - [PrayerStageHero.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/prayer/PrayerStageHero.vue): 6 خلفيات للمراحل اليومية (`fajr`, `sunrise`, `dhuhr`, `asr`, `maghrib`, `isha`) مع قوس الشمس/القمر والعد التنازلي.
  - [PrayerTimelineCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/prayer/PrayerTimelineCard.vue): خط زمني عمودي يوضح الصلوات الفائتة والحالية والقادمة وتنبيهات قبل/عند/بعد الأذان.
  - [PrayerOccasionsCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/prayer/PrayerOccasionsCard.vue) و[PrayerSettingsCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/prayer/PrayerSettingsCard.vue).

---

## المرحلة الثالثة: الأداء وتجربة المنصات (مكتملة)
- تطبيق Tree-shaking كامل للأيقونات (82 أيقونة SVG متجهية في [src/utils/icons.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/utils/icons.js)) وإلغاء تحميل خطوط `@mdi/font` (توفير `3522.21 KB`).
- تقسيم الحزم عبر `build.rolldownOptions.output.codeSplitting` في [vite.config.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/vite.config.js) (`vuetify`, `vue-core`, `adhan`, `athkar-data`) مع إزالة تحذير تجاوز 500 KB وتقليل حزمة الدخول الأولية `index.js` من `513.98 KB` إلى `153.96 KB` (`49.27 KB gzip`).
- تحميل نوافذ الحوار غير الحرجة بشكل غير متزامن (`defineAsyncComponent` لـ `CustomThikrDialog`, `EndOfDayCardDialog`, `OnboardingFlow`).
- تطوير [ToastView.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/views/ToastView.vue) بإضافة زر النسخ، عرض الفضل، شارة التثبيت عند التمرير، ومنع وميض نافذة التطبيق ومزامنة الصوت مع لحظة الظهور الفعلية.
- دعم التخطيط المتكيف على Windows (شريط جانبي + عمودان على `>= 840px`).
- تحسين تجربة Android في مجلد `android/`:
  - إعداد Splash Screen عبر `Theme.SplashScreen` و`SplashScreen.installSplashScreen(this)` في [MainActivity.java](file:///C:/Users/ali/Desktop/ascher/Remembrances/android/app/src/main/java/com/athkar/muslim/app/MainActivity.java) و[styles.xml](file:///C:/Users/ali/Desktop/ascher/Remembrances/android/app/src/main/res/values/styles.xml) و[values-night/styles.xml](file:///C:/Users/ali/Desktop/ascher/Remembrances/android/app/src/main/res/values-night/styles.xml).
  - إنشاء ويدجت الشاشة الرئيسية دون إنترنت [AthkarWidgetProvider.java](file:///C:/Users/ali/Desktop/ascher/Remembrances/android/app/src/main/java/com/athkar/muslim/app/AthkarWidgetProvider.java) مع تخطيط RTL وزر التبديل في [athkar_widget_layout.xml](file:///C:/Users/ali/Desktop/ascher/Remembrances/android/app/src/main/res/layout/athkar_widget_layout.xml) وتسجيله في [AndroidManifest.xml](file:///C:/Users/ali/Desktop/ascher/Remembrances/android/app/src/main/AndroidManifest.xml).
  - مزامنة أصول الويب عبر `npx cap copy android`؛ ولم يتم بناء APK محلياً بناءً على توجيه المستخدم بأن البناء يتم عبر GitHub Actions.

---

## المرحلة الرابعة: التخصيص والنضج (مكتملة)
- تنفيذ الثيمات الأربعة (`athkarLight`, `athkarDark`, `athkarSepia`, `athkarOled`) + الوضع التلقائي `system`.
- إعادة تصميم [src/views/SettingsView.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/views/SettingsView.vue) وتقسيمها إلى 6 مكونات متخصصة في `src/components/settings/`:
  - [SettingsStatusHero.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/settings/SettingsStatusHero.vue)
  - [SettingsAppearanceCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/settings/SettingsAppearanceCard.vue) (مع المعاينة الحية وتنسيق الأرقام الموحد)
  - [SettingsRemindersCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/settings/SettingsRemindersCard.vue)
  - [SettingsAudioQuietCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/settings/SettingsAudioQuietCard.vue)
  - [QuietHabitsCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/settings/QuietHabitsCard.vue) (سجل 14 يوماً وإحصاءات تحفيزية هادئة)
  - [SettingsSystemBackupCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/settings/SettingsSystemBackupCard.vue)
- إضافة البحث الفوري داخل الإعدادات بتطبيع عربي متجاهل للتشكيل.
- تحسين الاستيراد والنسخ الاحتياطي في `electron/main.js` و`capacitorBridge.js` مع ملخص العناصر المستعادة وتحديث الإحصاءات والمختصر العام فورياً.

---

## المرحلة النهائية: المراجعة الشاملة والقياسات (مكتملة)
- **مقارنة الأداء وحجم الحزمة (`dist/`):**
  - إجمالي الحزمة: **`5971.84 KB`** ⬅️ **`1719.66 KB`** (**انخفاض 71.2%**)
  - الخطوط الكلية: **`4366.95 KB`** ⬅️ **`327.24 KB`** (**انخفاض 92.5%**)
  - خطوط `@mdi/font`: **`3522.21 KB`** ⬅️ **`0.00 KB`** (استبدال بـ 82 أيقونة SVG متجهية)
  - ملفات CSS: **`704.79 KB`** ⬅️ **`399.57 KB`** (**انخفاض 43.3%**)
  - حزمة JS الأساسية `index.js`: **`513.98 KB`** ⬅️ **`153.96 KB`** (**انخفاض 70.0%**)
- **نتائج الاختبارات:**
  - `npm test` (Vitest): **8 ملفات اختبار، 35 اختباراً ناجحاً** (تغطية الأذكار، المسبحة، مواقيت الصلاة، المناسبات، الجدولة، التخزين والنسخ الاحتياطي، تنسيق الأرقام والتواريخ، الثيمات الـ 4 وتكامل أيقونات SVG).
  - `npm run build` (`vite build`): ناجح خلال `2.75s` دون تحذيرات حجم (`index.js: 152.90 KB`).
  - `npx cap copy android`: ناجح خلال `266.67ms`.
  - فحص `node -c` لـ `electron/main.js` و`electron/preload.js` و`electron/store.js`: ناجح.
- **تحسين تصميم شاشة الإعدادات (Master-Detail + Flat Hierarchy):**
  - استبدال الصناديق المتداخلة بصفوف إعدادات مسطحة مفصولة بخطوط دقيقة وفواصل توسّع ناعمة (`v-expand-transition`).
  - إضافة فهرس تنقل جانبي للشاشات العريضة (`>= 840px`) مع ملخص حي لكل قسم، وشريط تصنيفات أفقي للهاتف.
  - ترقية منتقي الثيمات إلى بطاقات معاينة مصغرة (`Theme Thumbnails`) تمثّل الألوان الحقيقية للثيمات الأربعة + التلقائي مع وضوح التباين وإطار التركيز (`focus-visible`).
- **القيود الموثّقة:**
  - بناء Android APK الفعلي (`gradlew assembleDebug`) لم يُنفذ محلياً بناءً على توجيه المستخدم، وسيُنفذ عبر سير عمل GitHub Actions ([android-apk.yml](file:///C:/Users/ali/Desktop/ascher/Remembrances/.github/workflows/android-apk.yml))؛ وبالمثل لم يتم تشغيل التطبيق على جهاز Android حقيقي في هذه البيئة.
