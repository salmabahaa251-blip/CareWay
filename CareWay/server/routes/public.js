// إحصائيات عامة للصفحة الرئيسية (أرقام حقيقية من الداتابيز بدل الأرقام الثابتة في الصفحة).
const router = require('express').Router();
const User = require('../models/User');
const Booking = require('../models/Booking');
const ContactMessage = require('../models/ContactMessage');

const NOT_ADMIN = { isAdmin: { $ne: true }, is_admin: { $ne: true } };

router.get('/stats', async(req, res) => {
    try {
        const [clinics, doctors, patients, bookings] = await Promise.all([
            // كل حسابات role=clinic هي عيادات (المعامل ومراكز الأشعة اتشالت من المنصة).
            // الفلتر بيستثني الحسابات القديمة اللي كانت متسجلة كمعمل أو أشعة.
            User.countDocuments({ role: 'clinic', clinicType: { $nin: ['lab', 'radiology'] }, ...NOT_ADMIN, isActive: { $ne: false } }),
            User.countDocuments({ role: 'doctor', ...NOT_ADMIN, isActive: { $ne: false } }),
            User.countDocuments({ role: 'patient', ...NOT_ADMIN }),
            Booking.countDocuments()
        ]);
        res.json({ clinics, doctors, patients, bookings });
    } catch (err) {
        console.error('public stats:', err.message);
        res.status(500).json({ error: 'تعذّر تحميل الإحصائيات' });
    }
});

// رسالة من صفحة "تواصل معنا" — بتتخزن في الداتابيز وتظهر في لوحة الأدمن.
// (قبل كده الفورم كان بيطلع alert "تم الإرسال" ومفيش أي حاجة بتتحفظ.)
router.post('/contact', async(req, res) => {
    try {
        const firstName = String(req.body.firstName || '').trim();
        const lastName = String(req.body.lastName || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        const message = String(req.body.message || '').trim();

        if (!firstName || !lastName) return res.status(400).json({ error: 'اكتب الاسم الأول واسم العائلة.' });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'اكتب بريد إلكتروني صحيح.' });
        if (message.length < 5) return res.status(400).json({ error: 'اكتب رسالتك (٥ حروف على الأقل).' });
        if (message.length > 4000) return res.status(400).json({ error: 'الرسالة طويلة أكتر من اللازم.' });

        const saved = await ContactMessage.create({ firstName, lastName, email, message });
        res.status(201).json({ ok: true, id: saved._id });
    } catch (err) {
        console.error('contact:', err.message);
        res.status(500).json({ error: 'تعذّر إرسال الرسالة. جرّب تاني.' });
    }
});

module.exports = router;
