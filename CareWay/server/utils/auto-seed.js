// ============================================================================
// auto-seed.js — لو قاعدة البيانات فاضية، بنزرع البيانات التجريبية أول ما السيرفر يقوم
// ----------------------------------------------------------------------------
// الهدف: أي حد يفتح المشروع يلاقي الموقع شكله شغّال (عيادات، دكاترة، حجوزات،
// تقييمات) من غير ما يشغّل أي سكريبت يدوي.
//
// - بيشتغل بس لو مفيش أي حساب في الداتابيز (أول تشغيل).
// - بيتقفل بـ AUTO_SEED=0 في .env لو مش عايزينه.
// - مش بيلمس أي بيانات موجودة: seed-demo بيتخطى الحسابات اللي إيميلها موجود.
// ============================================================================
const mongoose = require('mongoose');

async function autoSeedIfEmpty() {
    const off = String(process.env.AUTO_SEED || '').toLowerCase();
    if (off === '0' || off === 'false' || off === 'off') return { skipped: 'disabled' };
    if (mongoose.connection.readyState !== 1) return { skipped: 'not-connected' };

    const User = require('../models/User');
    const existing = await User.estimatedDocumentCount();
    if (existing > 0) return { skipped: 'not-empty', users: existing };

    const { seedDemo } = require('../scripts/seed-demo');
    console.log('قاعدة البيانات فاضية — بنزرع بيانات تجريبية عشان الموقع يبان شغّال...');
    const counts = await seedDemo({ connect: false });
    console.log('البيانات التجريبية جاهزة: عيادات ومعامل وأشعة ودكاترة ومرضى وحجوزات وتقييمات.');
    return counts;
}

module.exports = { autoSeedIfEmpty };
