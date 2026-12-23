// تحويل حساب موجود لأدمن (أو سحب الصلاحية):
//   npm run make-admin user@example.com
//   npm run make-admin user@example.com -- --revoke
// الحساب لازم يكون مسجّل قبل كده (سجّله عادي من صفحة التسجيل). رابط الداتا بيز من .env
//
// الحقل اللي بيتحكم في الصلاحية في موديل User اسمه isAdmin (حرف A كابيتال، boolean).
// لو عدّلتي الداتابيز بإيدك في Atlas: isAdmin = true (Boolean) على مستند المستخدم.
// الحقل بالشكل التاني is_admin مقبول برضه من السيرفر، والسكريبت ده بيوحّد الاتنين.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

(async() => {
    const email = (process.argv[2] || '').trim().toLowerCase();
    const revoke = process.argv.includes('--revoke');
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI || process.env.DB_URI || process.env.DATABASE_URL;
    if (!email || email.startsWith('--')) { console.error('الاستخدام: node scripts/make-admin.js <email> [--revoke]');
        process.exit(1); }
    if (!uri) { console.error('مش لاقي رابط الداتا بيز في .env (MONGO_URI). حط اسم المتغير اللي عندك في السطر uri في السكريبت');
        process.exit(1); }

    await mongoose.connect(uri);
    const user = await User.findOne({ email });
    if (!user) { console.error('مفيش حساب بالإيميل ده: ' + email);
        process.exit(1); }

    user.isAdmin = !revoke;
    user.is_admin = !revoke; // نفس الحقل بالشكل التاني — بنخليهم متطابقين
    if (!revoke) user.isActive = true; // حساب موقوف مش هيعرف يدخل أصلاً
    await user.save();

    // نتأكد من الداتابيز نفسها بعد الحفظ
    const saved = await User.findOne({ email }).lean();
    const ok = saved.isAdmin === true && saved.is_admin === true;
    console.log(revoke ? 'تم سحب صلاحية الأدمن من ' + email : 'تم! ' + email + ' بقى أدمن.');
    console.log('القيمة في الداتابيز: isAdmin = ' + saved.isAdmin + ' — is_admin = ' + saved.is_admin + ' — role = ' + saved.role + ' — isActive = ' + saved.isActive);
    if (!ok) console.log('⚠️ الحفظ مش مظبوط، راجعي الاتصال بالداتابيز.');
    if (!revoke) console.log('اعملي تسجيل خروج ودخول من جديد — الحساب هيفتح على لوحة الأدمن على طول (/HTML/admin.html).');
    await mongoose.disconnect();
})().catch((e) => { console.error(e.message);
    process.exit(1); });
