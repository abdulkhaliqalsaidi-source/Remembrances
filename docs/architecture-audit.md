# تقرير تحليل البنية الحالية — تطبيق «أذكار المسلم»

## 1. نظرة عامة على التقنيات والمنصات
- **الواجهة الأمامية:** Vue `^3.5.13` + Pinia `^3.0.4` + Vue Router `^4.5.0` (Hash history ليتوافق مع `file://` وCapacitor) + Vuetify `^3.7.0` (RTL مفعّل، لغة عربية `ar`).
- **سطح المكتب (Windows):** Electron `26.5.0` عبر [electron/main.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/electron/main.js)، و[electron/preload.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/electron/preload.js) مع عزل السياق (`contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`) و`electron-store@^8.2.0` للتخزين المحلي.
- **الهاتف (Android):** Capacitor `^8.6.3` (`com.athkar.muslim.app`) مع `@capacitor/local-notifications` و`@capacitor/haptics` وطبقة تجريد [src/utils/capacitorBridge.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/utils/capacitorBridge.js) المتوافقة مع نفس واجهة `window.athkarAPI` عبر [src/utils/bridge.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/utils/bridge.js).
- **الحساب الفلكي والبيانات:** `adhan@^4.4.6` لحساب مواقيت الصلاة محلياً دون إنترنت، و[data/athkar.json](file:///C:/Users/ali/Desktop/ascher/Remembrances/data/athkar.json) للأذكار الموثقة across 10 تصنيفات أساسية.

## 2. جرد الوظائف الحالية
- قراءة الأذكار حسب التصنيف، العد التفاعلي بالتسبيح والنقر، المفضلة، البحث العربي المتسامح مع التشكيل والهمزات ([src/utils/arabic.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/utils/arabic.js)).
- إضافة وتعديل وحذف الأذكار والأدعية الخاصة وإدراجها في التذكير الدوري.
- نظام جدولة التذكيرات ([electron/scheduler.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/electron/scheduler.js)): ذكر عشوائي دوري (دون تكرار متتالٍ)، أذكار الصباح والمساء، تذكيرات قبل الأذان وعند الأذان وبعد الصلاة، المناسبات الإسلامية (الكهف والصلاة على النبي يوم الجمعة، صيام الإثنين والخميس، الأيام البيض)، ساعات الصمت، والإيقاف المؤقت.
- نافذة الإشعار المخصصة ([src/views/ToastView.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/views/ToastView.vue)) وإشعار النظام الأصلي، وكتم الإشعارات أثناء وضع ملء الشاشة ([electron/fullscreen.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/electron/fullscreen.js)) واختصار لوحة المفاتيح العام وTray.
- المسبحة الإلكترونية ([src/stores/tasbihStore.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/stores/tasbihStore.js)) مع أهداف مخصصة وسجل 7 أيام ووضع الجيب OLED.
- مواقيت الصلاة دون إنترنت مع 31 مدينة و11 طريقة حساب ومذهبين (الجمهور/الحنفي).
- النسخ الاحتياطي والاستعادة بصيغة JSON (`version: 2`).

## 3. نقاط الضعف والمشكلات المكتشفة في البنية الأساسية
1. **تضخم ملفات الشاشات (Mega-SFCs):**
   - `AthkarView.vue` (1034 سطراً)، `SettingsView.vue` (959 سطراً)، `PrayerView.vue` (720 سطراً)، `TasbihView.vue` (658 سطراً)، `App.vue` (682 سطراً).
2. **أولوية المحتوى في الشاشة الرئيسية:**
   - البطل العلوي الكبير + شبكة التصنيفات ذات الـ 8 بلاطات + شريط المواظبة تدفع بطاقة الذكر إلى أسفل الشاشة.
3. **عدم توحيد تنسيق الأرقام والتواريخ:**
   - تباين بين `.toLocaleString('ar-EG')` و`ar-SA` و`ar-SA-u-ca-islamic` و`ar-SA-u-ca-islamic-umalqura` وأرقام نصية خام.
4. **أداء الحزمة والأيقونات والخطوط:**
   - القياس الأساسي لحزمة `dist/` قبل التحسين:
     - إجمالي الحزمة: **`5971.84 KB`** (~5.97 MB)
     - حزمة JS: **`559.04 KB`** (مع تحذير Rollup/Rolldown لتجاوز `index.js` حد `500 KB`: `513.98 KB`)
     - حزمة CSS: **`704.79 KB`** (تتضمن `30,062` سطراً من `@mdi/font/css/materialdesignicons.css`)
     - ملفات الخطوط الكلية: **`4366.95 KB`**، منها **`3522.21 KB`** لملفات `@mdi/font` (`ttf`, `eot`, `woff`, `woff2`) لـ 74 أيقونة فقط، إضافة إلى ملفات `latin-ext` و`.woff` غير الضرورية لخطي `Amiri` و`Cairo`.
   - اكتشاف أيقونة مفقودة فعلياً في `@mdi/font@7.4.47`: `mdi-sparkles` في `AthkarView.vue` و`ThikrCard.vue` تم استبدالها بـ `mdi-star-four-points-outline`.
5. **المزايا المطلوبة لتطويرها:**
   - فصل المكونات إلى وحدات متماسكة، وضع القراءة النقية، تخطيط Windows المتكيف على الشاشات العريضة، 4 ثيمات متكاملة (`Light`, `Dark`, `Sepia`, `OLED`)، خامات المسبحة الثلاث، الخط الزمني للصلوات، البحث والمعاينة الحية في الإعدادات، سجل العادات الهادئة، وتحسينات Android (Splash + Widget + Edge-to-Edge).
