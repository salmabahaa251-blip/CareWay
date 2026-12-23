const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const config = require('./config/app');

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.error('لازم تحط MONGO_URI و JWT_SECRET في ملف .env (شوف .env.example)');
    process.exit(1);
}

const app = express();

// ورا أي reverse proxy (Railway / Render / Nginx) عشان req.ip يبقى صح
app.set('trust proxy', 1);

// ── CORS ──────────────────────────────────────────────────────────
// في الوضع العادي الموقع والـ API على نفس الدومين، فمش محتاجين CORS خالص.
// القايمة بتيجي من config/app.js (دومين الدبلوي + CORS_ORIGINS في .env).
// نفس الدومين بيبقى مسموح دايمًا (الفرونت اللي السيرفر بيخدمه)، وأي دومين
// في القايمة. ده اللي بيخلي الموقع يشتغل من غير أي إعداد CORS.
const corsOptions = (req, callback) => {
    const origin = req.header('Origin');
    if (!origin) return callback(null, { origin: true });

    let host = '';
    try { host = new URL(origin).host; } catch (e) { host = ''; }
    if (host && host === req.headers.host) return callback(null, { origin: true });
    if (config.CORS_ORIGINS.includes(origin)) return callback(null, { origin: true });

    callback(new Error('Origin not allowed by CORS'));
};
app.use(cors(corsOptions));

app.use(express.json({ limit: '1mb' }));

// الصور المرفوعة
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

// ── إعدادات الفرونت (عنوان الـ API) ───────────────────────────────
// لازم قبل الملفات الساكنة عشان ياخد الأولوية على dist/config.js
app.use('/', require('./routes/config'));

// ── مسارات الـ API ────────────────────────────────────────────────
// كل الراوتات بتتسجل قبل app.listen، وكل مسار بيتسجل مرة واحدة بس.
app.get('/api/hello', (req, res) => res.json({ message: 'أهلاً من السيرفر' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/clinics', require('./routes/clinics')); // العيادات (عام) + طلبات الانضمام لصاحب العيادة
app.use('/api/doctors', require('./routes/doctors')); // تقديم الدكتور للعيادة + مواعيده
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/notifications', require('./routes/notifications')); // تذكيرات الحجز (قبل الموعد بيوم / بساعة)
app.use('/api/reviews', require('./routes/reviews')); // تقييم ومراجعة الدكتور والجهة
app.use('/api/chat', require('./routes/chat')); // شات الطوارئ (Gemini)
app.use('/api/specialties', require('./routes/specialties'));
app.use('/api/public', require('./routes/public')); // إحصائيات عامة + رسائل صفحة التواصل
app.use('/api/tips', require('./routes/tips')); // نصائح صحية (صفحة نصائح طبية)
app.use('/api/admin', require('./routes/admin'));

// أي مسار /api غير معروف يرجّع JSON بدل صفحة HTML
app.use('/api', (req, res) => res.status(404).json({ error: 'المسار غير موجود' }));

// ── الفرونت + راوتينج الصفحات ─────────────────────────────────────
// الملفات الجاهزة (بعد npm run build) والصور والأصول
app.use(express.static(config.CLIENT_DIR, { index: false, maxAge: '1h' }));
// صفحات الموقع: /services /booking /login ... (شوف config/app.js)
app.use('/', require('./routes/pages'));

// معالج الأخطاء (بما فيها أخطاء رفع الصور) — لازم يكون آخر حاجة
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.message === 'Origin not allowed by CORS') return res.status(403).json({ error: 'المصدر غير مسموح' });
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : err.status || 400;
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'حجم الصورة أكبر من 3 ميجا' : err.message;
    res.status(status).json({ error: message });
});

const PORT = config.PORT;

mongoose
    .connect(process.env.MONGO_URI)
    .then(async () => {
        console.log('MongoDB connected');
        // أول تشغيل على داتابيز فاضية: بيانات تجريبية عشان الموقع يبان شغّال
        // (بيتقفل بـ AUTO_SEED=0 في .env)
        const { autoSeedIfEmpty } = require('./utils/auto-seed');
        await autoSeedIfEmpty().catch((err) => console.error('auto-seed:', err.message));
    })
    .catch((err) => console.error('Mongo error:', err.message));

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`  API:    ${config.API_BASE}`);
    console.log(`  client: ${config.CLIENT_DIR}`);
});
