// ============================================================================
// routes/pages.js — راوتينج صفحات الموقع (على الباك، مش في الفرونت)
// ----------------------------------------------------------------------------
// السيرفر هو اللي بيقرر أي صفحة تتفتح على أي مسار:
//   /            → الرئيسية
//   /booking     → صفحة الحجز
//   /clinic?id=  → ملف العيادة
//   ...
// الفرونت بقى ملفات HTML جاهزة في clint/dist، والسيرفر بيخدمها زي أي API.
// كده الدبلوي بيبقى: build للفرونت + node server.js، ومفيش سيرفر تاني.
// ============================================================================
const express = require('express');
const fs = require('fs');
const path = require('path');
const { CLIENT_DIR, PAGE_FILES, PAGE_ALIASES } = require('../config/app');

const router = express.Router();

function pageFile(key) {
    const rel = PAGE_FILES[key];
    if (!rel) return null;
    const file = path.resolve(CLIENT_DIR, rel);
    // أمان: الملف لازم يفضل جوه مجلد الفرونت
    if (!file.startsWith(CLIENT_DIR + path.sep) && file !== CLIENT_DIR) return null;
    return fs.existsSync(file) ? file : null;
}

// بنحقن اسم الصفحة في الـ HTML عشان الفرونت يعرف يفتح أي مكوّن،
// حتى لو المسار في المتصفح اسمه مختلف (مثلاً /clinic → clinic-profile).
const htmlCache = new Map();
function pageHtml(key) {
    const file = pageFile(key);
    if (!file) return null;
    if (!htmlCache.has(file)) {
        const html = fs.readFileSync(file, 'utf8');
        const inject = '<script>window.__CW_PAGE__=' + JSON.stringify(key) + ';</script>\n</head>';
        htmlCache.set(file, html.includes('</head>') ? html.replace('</head>', inject) : html);
    }
    return htmlCache.get(file);
}

function send(key, res, next) {
    const html = pageHtml(key);
    if (!html) return next();
    res.set('Cache-Control', 'no-cache');
    res.type('html').send(html);
}

// 1) المسارات النضيفة: /services /booking /login ...
for (const key of Object.keys(PAGE_FILES)) {
    if (key === 'index') continue;
    router.get('/' + key, (req, res, next) => send(key, res, next));
    // 2) نفس الشكل القديم بالـ .html عشان أي لينك قديم يفضل شغال
    router.get('/' + key + '.html', (req, res, next) => send(key, res, next));
}

// 3) الأسماء القصيرة: /about /tips /clinic /doctor ...
for (const [route, key] of Object.entries(PAGE_ALIASES)) {
    if (route === '/') continue;
    router.get(route, (req, res, next) => send(key, res, next));
}

// 4) الرئيسية
router.get('/', (req, res, next) => send('index', res, next));
router.get('/index.html', (req, res, next) => send('index', res, next));

// 5) أي مسار صفحة مش موجود → صفحة 404 بسيطة (مش JSON ومش صفحة الرئيسية)
router.use((req, res) => {
    res.status(404).type('html').send(`<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>الصفحة غير موجودة — Care Way</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5faf8;color:#173b3a;
       font-family:'Tajawal','Segoe UI',Tahoma,sans-serif;text-align:center;padding:24px}
  h1{font-size:clamp(1.6rem,4vw,2.4rem);margin:0 0 8px}
  p{color:#4f6863;margin:0 0 24px}
  a{display:inline-block;background:#087f79;color:#fff;text-decoration:none;padding:12px 24px;border-radius:12px;font-weight:700}
</style></head>
<body><main>
  <h1>الصفحة غير موجودة</h1>
  <p>الرابط اللي فتحتيه مش موجود. ارجعي للرئيسية وجرّبي تاني.</p>
  <p style="font-size:.9rem;opacity:.8">Page not found.</p>
  <a href="/">الرئيسية</a>
</main></body></html>`);
});

module.exports = router;
module.exports.CLIENT_DIR = CLIENT_DIR;
