// ============================================================================
// config/app.js — إعدادات التشغيل في مكان واحد
// ----------------------------------------------------------------------------
// كل حاجة بتتغير عند الدبلوي (الدومين، البورت، مكان الفرونت، المصادر المسموحة)
// بتتقرا من هنا. مفيش أي عنوان مكتوب بالإيد في الفرونت ولا في الراوتات،
// فالسيرفر هو اللي بيقول للفرونت يكلّم فين.
//
// على جهازك: مفيش أي إعداد مطلوب غير MONGO_URI و JWT_SECRET.
// على السيرفر (دبلوي):
//   PUBLIC_BASE_URL=https://careway.example.com   ← دومين الموقع
//   وخلاص. الفرونت بياخد عنوان الـ API من /config.js اللي السيرفر بيطلّعه.
// ============================================================================
const path = require('path');

const env = process.env;
const trimSlash = (value) => String(value || '').trim().replace(/\/+$/, '');

const PORT = Number(env.PORT) || 5000;

// دومين الموقع في الإنتاج (من غير / في الآخر). فاضي على جهازك.
const PUBLIC_BASE_URL = trimSlash(env.PUBLIC_BASE_URL);

// عنوان الـ API اللي الفرونت بيتكلم معاه:
//  - لو الموقع والـ API على نفس الدومين: '/api' (الحالة العادية، ومفيش CORS خالص)
//  - لو الـ API على دومين تاني: حطي API_BASE_URL أو PUBLIC_BASE_URL
const API_BASE = trimSlash(env.API_BASE_URL) || (PUBLIC_BASE_URL ? PUBLIC_BASE_URL + '/api' : '/api');

// مكان أصل الملفات المرفوعة (صور الحسابات) — بيتحسب من نفس عنوان الـ API
const UPLOADS_BASE = API_BASE.replace(/\/api$/, '') + '/uploads';

// الفرونت الجاهز بعد `npm run build` (clint/dist). لو مش موجود السيرفر بيشتغل API بس.
const CLIENT_DIR = path.resolve(env.CLIENT_DIR || path.join(__dirname, '..', '..', 'clint', 'dist'));

// ── صفحات الموقع (الراوتينج هنا، مش في الفرونت) ─────────────────────────────
// اسم الصفحة → ملف HTML جوه dist. كل صفحة بتتخدم على مسارين:
//   /booking.html  (الشكل القديم، عشان اللينكات الداخلية)
//   /booking       (شكل نضيف للدبلوي وللينكات اللي بتتبعت للناس)
const PAGE_FILES = {
    index: 'index.html',
    booking: 'HTML/booking.html',
    login: 'HTML/login.html',
    reg: 'HTML/reg.html',
    profile: 'HTML/profile.html',
    notifications: 'HTML/notifications.html',
    admin: 'HTML/admin.html',
    About: 'HTML/About.html',
    contact: 'HTML/contact.html',
    medical_tips: 'HTML/medical_tips.html',
    'clinic-profile': 'HTML/clinic-profile.html',
    'doctor-profile': 'HTML/doctor-profile.html',
    'terms-and-conditions': 'HTML/terms-and-conditions.html',
};

// أسماء قصيرة مفهومة للناس (اختيارية) → نفس الصفحات
const PAGE_ALIASES = {
    '/': 'index',
    '/home': 'index',
    '/about': 'About',
    '/tips': 'medical_tips',
    '/terms': 'terms-and-conditions',
    '/clinic': 'clinic-profile',
    '/doctor': 'doctor-profile',
};

// المصادر المسموحة للـ CORS: دومين الموقع + أي حاجة في CORS_ORIGINS.
// في الوضع العادي (نفس الدومين) مش محتاجين CORS خالص.
const CORS_ORIGINS = [
    ...(PUBLIC_BASE_URL ? [PUBLIC_BASE_URL] : []),
    ...String(env.CORS_ORIGINS || '')
        .split(',')
        .map((origin) => trimSlash(origin))
        .filter(Boolean),
];

// في التطوير بنسمح لسيرفر Vite على أجهزة/بورتات مختلفة
if (env.NODE_ENV !== 'production') {
    CORS_ORIGINS.push(
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4173',
        'http://127.0.0.1:4173'
    );
}

module.exports = {
    PORT,
    PUBLIC_BASE_URL,
    API_BASE,
    UPLOADS_BASE,
    CLIENT_DIR,
    PAGE_FILES,
    PAGE_ALIASES,
    CORS_ORIGINS: [...new Set(CORS_ORIGINS)],
};
