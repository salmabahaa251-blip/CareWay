# العيادة الرقمية — Care Way

مشروع تخرج: منصة حجز للعيادات والمعامل ومراكز الأشعة.
**server/** = الـ API (Express + MongoDB). **clint/** = الموقع (Vite + React للصفحات + JavaScript للسلوك).

---

## التشغيل على جهازك

### 1) السيرفر

```bash
cd server
npm install
cp .env.example .env      # وحطي MONGO_URI و JWT_SECRET
npm run seed              # بيانات تجريبية (اختياري بس بيخلي الموقع يبان مليان)
npm run dev               # http://localhost:5000
```

### 2) الموقع

في تيرمنال تاني:

```bash
cd clint
npm install
npm run dev               # http://localhost:5173/HTML/index.html
```

سيرفر التطوير بيحوّل طلبات `/api` و `/uploads` و `/config.js` للسيرفر على 5000،
فمفيش أي عنوان أو بورت مكتوب جوه كود الموقع.

---

## النسخة النهائية (زي ما بتتعرض في المناقشة)

```bash
cd clint && npm run build          # بيطلع clint/dist
cd ../server && npm start          # بيفتح الموقع والـ API على نفس البورت
```

بعد كده الموقع كله على `http://localhost:5000` — الرئيسية من `/`، والخدمات من
`/services`، وملف الجهة من `/clinic?id=...`. مفيش سيرفر تاني ومفيش CORS.

---

## الدبلوي (تغيير إعداد واحد بس)

1. `cd clint && npm run build` — الملفات الجاهزة في `clint/dist`.
2. على السيرفر: `cd server && npm install --omit=dev`.
3. في `.env` على السيرفر:
   ```env
   MONGO_URI=...        # من Atlas
   JWT_SECRET=...       # مفتاح طويل عشوائي
   PUBLIC_BASE_URL=https://your-domain.com
   ```
4. `npm start`.

الفرونت بياخد عنوان الـ API من `/config.js` اللي السيرفر بيطلّعه، فمفيش أي ملف
في الفرونت بيتعدّل عند الدبلوي.

---

## حساب الأدمن

```bash
cd server
npm run make-admin -- doctor@demo.test     # أو أي إيميل مسجّل
```

## الحسابات التجريبية (بعد `npm run seed`)

| النوع | الإيميل | الباسورد |
| --- | --- | --- |
| عيادة | `clinic01@demo.test` | `Demo12345` |
| معمل | `lab01@demo.test` | `Demo12345` |
| مركز أشعة | `radiology01@demo.test` | `Demo12345` |
| دكتور | `doctor01@demo.test` | `Demo12345` |
| مريض | `patient01@demo.test` | `Demo12345` |

## الاختبارات

```bash
cd server && npm run test:features      # بيشغّل السيرفر على داتابيز في الذاكرة
```

## ملاحظات على الكود

- **الراوتينج على الباك:** `server/config/app.js` فيه جدول الصفحات وكل إعدادات التشغيل،
  و`server/routes/pages.js` بيخدمها. الفرونت ملفات جاهزة بس.
- **عنوان الـ API:** `server/routes/config.js` بيطلّع `/config.js`، والفرونت بيقراه من
  `window.CARE_WAY_CONFIG`. مفيش عنوان مكتوب بالإيد في أي ملف JavaScript.
- **الشكل:** `clint/src/design-system.css` (النظام البصري) و`clint/src/polish.css`
  (آخر طبقة: المسافات، الهيرو، الكروت، زر الشات).
- **الصفحات:** `clint/src/pages/*.jsx` (المحتوى)، و`clint/JS/*.js` (السلوك والطلبات).
  لو عدّلتي صفحة، عدّلي الاتنين لو المحتوى والسلوك فيهم حاجة مشتركة.
- **الشهادات** بتتحفظ في `server/private/certificates` (مش متاحة للعامة)، وبتتفتح
  من راوت محمي لصاحب العيادة أو الأدمن بس.
