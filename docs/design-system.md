# نظام التصميم — أذكار المسلم (Design System)

## 1. الفلسفة التصميمية
- **الذكر أولاً (Thikr-First):** وضع النص الشرعي في صدارة الشاشة بمساحة تنفس مريحة وخط نسخي أصيل (`Amiri`) يرتفع وضوحه عن عناصر التنقل والزينة.
- **السكينة والوقار:** استلهام ألوان السكينة والعمارة الإسلامية (الزمردي، الرق الورقي الدافئ، الذهب الهادئ) دون صخب أو تشويش بصري.
- **التدرج الهادئ:** انتقالات خفيفة (`cubic-bezier(0.22, 1, 0.36, 1)`) مع احترام تام لإعداد النظام `prefers-reduced-motion`.

## 2. الطبقات اللونية والثيمات الأربعة
تم توحيد جميع المتغيرات داخل [src/assets/styles/tokens.css](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/assets/styles/tokens.css) وربطها بثيمات Vuetify داخل [src/plugins/vuetify.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/plugins/vuetify.js):

| المعرّف | الاسم | الخلفية | السطح | الأساسي | الثانوي | الاستخدام |
| --- | --- | --- | --- | --- | --- | --- |
| `athkarLight` | ضوء السكينة (النهاري) | `#F5F1E6` | `#FFFDF9` | `#0F4D2E` | `#B5831D` | القراءة النهارية الواضحة |
| `athkarDark` | الليل الزمردي (الداكن) | `#07100C` | `#0F1C16` | `#52C48A` | `#E6C265` | الإضاءة المنخفضة المريحة |
| `athkarSepia` | الرق الورقي (الورقي) | `#EFE4CE` | `#FAF3E3` | `#1F5E3B` | `#8F5B14` | قراءة مطوّلة بدفء المخطوطات |
| `athkarOled` | سكون الليل (OLED) | `#000000` | `#0A0D0B` | `#4DC689` | `#D4AF5A` | قراءة ليلية صافية وتوفير البطارية |

- يدعم النظام أيضاً الوضع الزمني التلقائي (`fajr`, `morning`, `maghrib`, `night`) ووضع التباين العالي (`data-high-contrast="true"`).

## 3. الطباعة والأرقام والتواريخ
- **خط واجهة المستخدم:** `Cairo` (`400`, `600`, `700`) بصيغة `woff2` محلياً.
- **خط الأذكار والآيات:** `Amiri` (`400`, `700`) بصيغة `woff2` محلياً مع `4` مستويات تكبير (`--athkar-font-scale`: `0.88`, `1.0`, `1.15`, `1.32`).
- **الأرقام والتواريخ الموحّدة:** عبر [src/utils/formatters.js](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/utils/formatters.js) مع خيار موحّد للعرض (`latn` أو `arab`) وتقويم أم القرى للهجري مع `font-variant-numeric: tabular-nums`.

## 4. المكونات المشتركة
- [SectionCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/common/SectionCard.vue): حاوية أقسام موحّدة برأس وأيقونة وإجراءات.
- [EmptyStateCard.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/common/EmptyStateCard.vue): حالة فراغ موحّدة مع إمكانية الإجراء السريع.
- [ProgressRingSvg.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/common/ProgressRingSvg.vue): حلقة تقدم SVG قابلة لإعادة الاستخدام.
- [ArabicTextBlock.vue](file:///C:/Users/ali/Desktop/ascher/Remembrances/src/components/common/ArabicTextBlock.vue): صندوق قراءة النص العربي مع دعم الضغط للعد دون تعطيل تحديد النسخ.
