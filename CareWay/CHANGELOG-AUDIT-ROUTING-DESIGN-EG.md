# قائمة التغييرات — المراجعة الشاملة + الراوتينج + الديزاين

**التاريخ:** 22 ديسمبر 2026
**النطاق:** مراجعة كل حاجة (اختبارات + صلاحيات) · تنظيف الملفات · نقل الراوتينج للباك · تحسين الشكل

---

## 1) اتضاف

| الملف | الوظيفة |
| --- | --- |
| `server/config/app.js` | **كل إعدادات التشغيل في مكان واحد**: البورت، `PUBLIC_BASE_URL`، `API_BASE_URL`، مكان الفرونت، جدول الصفحات، والـ CORS |
| `server/routes/pages.js` | راوتينج الصفحات على الباك: `/` `/services` `/booking` … + صفحة 404 + حقن اسم الصفحة في الـ HTML |
| `server/routes/config.js` | `GET /config.js` بيرجّع `window.CARE_WAY_CONFIG` (عنوان الـ API) و`GET /api/config` للفحص |
| `server/middleware/rateLimit.js` | حد طلبات بسيط في الذاكرة (حماية الدخول والتسجيل) |
| `clint/public/config.js` | نسخة احتياطية من الإعدادات للتطوير (`npm run dev`) — السيرفر بيغطّي عليها |
| `clint/public/favicon.svg` | أيقونة الموقع (كانت 404 في كل صفحة) |
| `clint/src/polish.css` | آخر طبقة ستايل: المسافات، الهيرو، الكروت، زر الشات، التنبيهات، الدارك، الموبايل |
| `screenshots/before` و`screenshots/after` | صور قبل/بعد (دليل، مش جزء من التطبيق) |
| `AUDIT-REPORT-AR.md` | تقرير المراجعة الكامل |

## 2) اتغيّر

### السيرفر

| الملف | التغيير |
| --- | --- |
| `server/server.js` | بيستخدم `config/app.js`؛ CORS بيسمح نفس الدومين دايمًا + القايمة؛ `/config.js` قبل الملفات الساكنة؛ بيخدم الفرونت الجاهز؛ راوتينج الصفحات؛ راوترات `clinic` و`doctor` الميتة اتشالت؛ `trust proxy` |
| `server/routes/bookings.js` | التحقق من المستخدم من `middleware/auth.js` (بيتأكد من إيقاف الحساب)؛ المبلغ بيتحسب من سعر الكشف مش من المتصفح؛ تسجيل الحضور بالاسم للحجوزات القديمة بس |
| `server/routes/reviews.js` | نفس التحقق المشترك بدل النسخة المحلية |
| `server/routes/notifications.js` | نفس التحقق المشترك + صلاحية «مريض» بس + تنظيف الاستيرادات |
| `server/routes/auth.js` | حد لمحاولات الدخول (20/15 دقيقة) والتسجيل (10/ساعة) |
| `server/routes/doctors.js` | حد لطلبات تسجيل الدكاترة (10/ساعة) |
| `server/scripts/seed-demo.js` | صور البيانات التجريبية بتاخد تدرّجات من عيلة ألوان الموقع بدل ألوان عشوائية |
| `server/.env.example` | شرح `PUBLIC_BASE_URL` و`API_BASE_URL` و`CLIENT_DIR` و`CORS_ORIGINS` وإزاي الدبلوي بقى متغير واحد |

### الفرونت

| الملف | التغيير |
| --- | --- |
| `clint/index.html` | بقى صفحة الرئيسية الحقيقية (كان تحويل بـ meta refresh) |
| `clint/HTML/*.html` (16 صفحة) | `<script src="/config.js">` قبل أي سكريبت + فافيكون |
| `clint/src/main.jsx` | بيحمّل `JS/api.js` قبل أي حاجة، و`polish.css` آخر ملف ستايل، وبيحترم `window.__CW_PAGE__` |
| `clint/JS/api.js` | العنوان من `window.CARE_WAY_CONFIG`؛ مفيش بورت ولا دومين مكتوب؛ `origin()` صح لنفس الدومين |
| `clint/JS/*.js` (14 ملف) | كل `http://localhost:5000` اتشال — بيقروا من `DCApi` |
| `clint/JS/chatbot.js` | نفس الحكاية + الشكل (زر تيل، من غير نبض) |
| `clint/JS/booking-qr.js` | العنوان من `DCApi` + بيقرا `error` و`message` |
| `clint/vite.config.js` | proxy لـ `/api` و`/uploads` و`/config.js` → `API_TARGET` (افتراضي 5000) |
| `clint/src/pages/services.jsx` | الهيرو بقى له ترجمة إنجليزي (كان عربي في الوضع الإنجليزي) + placeholder مترجم |
| `clint/src/pages/*.jsx` (7 صفحات) | شيل `api.js` المكرر من قايمة السكريبتات |
| `clint/src/design-system.css` | الفهرس المكرر في موديل `Invitation` (تحذير Mongoose) |
| `clint/README.md` | تعليمات جديدة: تشغيل، build، دبلوي بمتغير واحد، الحسابات التجريبية، الاختبارات |

### إعادة هيكلة

- `clint/Project_care_way/*` → `clint/*` (مفيش مجلد وسيط، والفرونت على الروت جنب `server/`).

## 3) اتحذف

- `server/test-gemini.js`
- `server/routes/clinic.js` و`server/routes/doctor.js` (راوترات ميتة، واحدة منهم بتحذف حساب الدكتور نهائيًا)
- `server/uploads/*.png` (17 صورة تجريبية) و`server/private/certificates/*.png`
- `.vscode/settings.json`
- `clint/src/assets/hero-doctor.svg`
- `clint/node_modules` و`clint/dist` من الحزمة (بيتولدوا بأمر واحد)

## 3.5) تحديث بعد مراجعة الصور (22 ديسمبر، مساءً)

- **شريط الأرقام:** بقى 24 / 12 / 18. السبب: حساب الأدمن كان واحد من الـ24 مريض المزروعين، والعدّاد العام بيستثني الأدمنة فكان بيطلع 23. بقى فيه حساب أدمن منفصل (`admin@demo.test`) وسكربت `make-admin-user` بيستخدمه للتصوير.
- **عنوان الشريط:** «أرقام حقيقية من المنصة» → «أرقام المنصة» + «(بيانات تجريبية)» في الوصف، متسق مع تصحيح الديك.
- **تباين الشريط:** النص التوضيحي كان غامق على التيل — بقى أبيض شفاف.
- **صور الجهات في الدارك مود:** الفلتر كان بيسحب التشبّع فبيطلع بُنّي-زيتوني؛ بقى `brightness(0.72) saturate(0.85)` فالتيل فضل تيل وغامق شوية يناسب السطح.

## 4) اتصلح في السلوك

1. حساب موقوف مبقاش يقدر يستخدم الـ API بالتوكن القديم (كان شغال في الحجز والتقييم والتذكيرات).
2. المبلغ المدفوع بقى من السيرفر مش من المتصفح.
3. تسجيل الحضور بالـ QR مبقاش بيقبل مطابقة الاسم لحجز مربوط بحساب تاني.
4. محاولات الدخول والتسجيل بقت محدودة.
5. الموقع بيشتغل على نفس الدومين من غير CORS، وأي بورت تاني في التطوير مسموح.
6. المسارات النضيفة (`/services`, `/clinic?id=`) بتفتح الصفحة الصح.
7. التنبيه العائم مبقاش يغطي النافبار.
8. تحذير Mongoose المتكرر عن الفهرس المكرر اختفى.

## 5) إزاي تتأكدي إن كل حاجة شغالة

```bash
# 1) الاختبارات (داتابيز في الذاكرة)
cd server && npm install && npm run test:features     # 103 ناجح / 0 فشل

# 2) نسخة العرض
cd clint && npm install && npm run build
cd ../server && npm start                              # http://localhost:5000

# 3) بعد الدبلوي
curl https://your-domain.com/config.js                 # لازم يرجّع apiBase
curl https://your-domain.com/api/public/stats          # لازم يرجّع 5/4/3 = 12
```
