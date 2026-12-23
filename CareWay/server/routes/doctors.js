const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const User = require('../models/User');
const JoinRequest = require('../models/JoinRequest');
const Invitation = require('../models/Invitation');
const { protect, authorize } = require('../middleware/auth');
const uploadCertificates = require('../middleware/uploadCertificates');
const uploadDoctorSignup = require('../middleware/uploadDoctorSignup');
const { doctorPublic, DOCTOR_FIELDS } = require('../utils/format');
const rateLimit = require('../middleware/rateLimit');

const signupLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, message: 'طلبات تسجيل كتير من نفس الجهاز. جرّب بعد شوية' });

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const removeFiles = (files) => (files || []).forEach((f) => fs.unlink(f.path, () => {}));

// سنوات الخبرة: لو الحقل فاضي أو مش رقم نستخدم 1، لكن الصفر نفسه قيمة صحيحة
const years = (v) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n >= 0 ? n : 1;
};

// ── 0) تسجيل دكتور جديد من صفحة التسجيل (عام، من غير توكن) ───────
// بيعمل حساب بدور doctor (من غير عيادة) + طلب انضمام pending للعيادة المختارة.
// لما العيادة توافق، نفس الحساب بيتربط بالعيادة وبياخد تخصصها (clinics.js → approve).
router.post('/register', signupLimit, uploadDoctorSignup, async(req, res) => {
    const photo = (req.files && req.files.image && req.files.image[0]) || null;
    const certs = (req.files && req.files.certificates) || [];
    const cleanup = () => [photo, ...certs].filter(Boolean).forEach((f) => fs.unlink(f.path, () => {}));
    const fail = (code, error) => { cleanup(); return res.status(code).json({ error }); };
    let user = null;

    try {
        const b = req.body;
        const firstName = String(b.firstName || '').trim();
        const lastName = String(b.lastName || '').trim();
        const email = String(b.email || '').trim().toLowerCase();
        const password = String(b.password || '');
        const phone = String(b.phone || '').trim();

        if (!firstName || !lastName) return fail(400, 'الاسم مطلوب');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, 'البريد الإلكتروني غير صحيح');
        if (password.length < 8) return fail(400, 'كلمة المرور لازم تكون 8 أحرف على الأقل');
        if (!phone) return fail(400, 'رقم الهاتف مطلوب');
        if (!photo) return fail(400, 'الصورة الشخصية مطلوبة');
        if (!certs.length) return fail(400, 'ارفع شهادة واحدة على الأقل');
        // التخصص مش بيختاره الدكتور: العيادة هي اللي ليها التخصص
        const clinic = mongoose.isValidObjectId(b.clinicId)
            ? await User.findOne({ _id: b.clinicId, role: 'clinic' }).select('specialization').lean()
            : null;
        if (!clinic) return fail(404, 'العيادة غير موجودة، اختار عيادة من القايمة');
        const specialization = clinic.specialization || '';
        if (await User.exists({ email })) return fail(409, 'البريد الإلكتروني مسجّل بالفعل');

        // الحساب بيتعمل بدور doctor من الأول عشان العيادة تقدر توافق عليه
        // (الموافقة بتقبل حساب دكتور بس). لحد الموافقة: مفيش عيادة، فمش ظاهر
        // في قايمة الأطباء العامة ولا حد يقدر يحجز عنده.
        user = await User.create({
            role: 'doctor',
            firstName,
            lastName,
            email,
            password,
            phone,
            image: '/uploads/' + photo.filename
        });

        await JoinRequest.create({
            clinic: b.clinicId,
            applicant: user._id,
            specialization,
            jobTitle: String(b.jobTitle || '').trim().slice(0, 100),
            experienceYears: years(b.experienceYears),
            licenseNumber: String(b.licenseNumber || '').trim().slice(0, 60),
            phone,
            bio: String(b.bio || '').trim().slice(0, 1000),
            certificates: certs.map((f) => ({ file: f.filename, originalName: f.originalname, mimetype: f.mimetype }))
        });

        res.status(201).json({ message: 'تم إنشاء حسابك وإرسال طلبك للعيادة. سجّل دخول وانتظر الموافقة.' });
    } catch (err) {
        console.error(err);
        // لو الحساب اتعمل والطلب فشل: نمسح الحساب عشان ميبقاش حساب ناقص
        if (user) await User.deleteOne({ _id: user._id }).catch(() => {});
        if (err.code === 11000) return fail(409, 'البريد الإلكتروني مسجّل بالفعل');
        if (err.name === 'ValidationError') return fail(400, Object.values(err.errors)[0].message);
        fail(500, 'حصل خطأ في السيرفر');
    }
});

// ── 1) دكتور مسجّل دخول بيقدّم لعيادة (فورم + شهادات) ─────────────
// الطلب ده لحسابات الدكاتره بس: المريض مبقى يقدر يبعت طلب انضمام لعيادة
// ولا لدكتور (الحجز هو طريقه الوحيد)، والعيادة مايقدّمش لنفسها.
// المريض بيدخل من فورم تسجيل الدكتور (POST /register فوق) اللي بيعمل حساب + طلب.
router.post('/apply', protect, authorize('doctor'), uploadCertificates, async(req, res) => {
    const files = req.files || [];
    const fail = (code, error) => { removeFiles(files); return res.status(code).json({ error }); };
    try {
        const b = req.body;
        const clinic = mongoose.isValidObjectId(b.clinicId)
            ? await User.findOne({ _id: b.clinicId, role: 'clinic' }).select('specialization').lean()
            : null;
        if (!clinic) return fail(404, 'العيادة غير موجودة');
        // التخصص بييجي من العيادة، مش من الفورم
        const specialization = clinic.specialization || '';
        if (req.user.clinic && String(req.user.clinic) === String(b.clinicId)) {
            return fail(409, 'انت في العيادة دي بالفعل');
        }
        if (!files.length) return fail(400, 'ارفع شهادة واحدة على الأقل');
        if (await JoinRequest.exists({ applicant: req.user._id, status: 'pending' })) {
            return fail(409, 'عندك طلب قيد المراجعة بالفعل');
        }

        await JoinRequest.create({
            clinic: b.clinicId,
            applicant: req.user._id,
            specialization,
            jobTitle: String(b.jobTitle || '').trim().slice(0, 100),
            experienceYears: years(b.experienceYears),
            licenseNumber: String(b.licenseNumber || '').trim().slice(0, 60),
            phone: String(b.phone || '').trim().slice(0, 30),
            bio: String(b.bio || '').trim().slice(0, 1000),
            certificates: files.map((f) => ({ file: f.filename, originalName: f.originalname, mimetype: f.mimetype }))
        });
        res.status(201).json({ message: 'تم إرسال طلبك للعيادة. هتوصلك الموافقة أو الرفض هنا في الصفحة.' });
    } catch (err) {
        console.error(err);
        if (err.code === 11000) return fail(409, 'عندك طلب قيد المراجعة بالفعل');
        fail(500, 'حصل خطأ في السيرفر');
    }
});

// ── 1.5) حالة طلب الانضمام بتاع المستخدم الحالي (قراءة بس) ────────
// الراوت ده فضل عشان صفحة البروفايل وصفحة العيادة يعرضوا حالة الطلب.
router.get('/my-request', protect, async(req, res) => {
    const r = await JoinRequest.findOne({ applicant: req.user._id }).sort({ createdAt: -1 })
        .populate('clinic', 'clinicName firstName lastName').lean();
    if (!r) return res.json({ request: null, role: req.user.role });
    res.json({
        role: req.user.role,
        request: {
            _id: r._id,
            status: r.status,
            rejectionReason: r.rejectionReason,
            clinicId: r.clinic && r.clinic._id,
            clinicName: r.clinic ? (r.clinic.clinicName || `${r.clinic.firstName || ''} ${r.clinic.lastName || ''}`.trim()) : '',
            createdAt: r.createdAt
        }
    });
});

// ── 2) مواعيد الدكتور (بعد ما يتحول لدكتور) ─────────────────────
const doctorOnly = [protect, authorize('doctor')];

// بيانات الدكتور الحالية (السعر + التخصص + الجدول)
router.get('/me', doctorOnly, async(req, res) => {
    // تخصص الدكتور = تخصص عيادته (مصدر واحد للحقيقة)
    let specialization = req.user.specialization || '';
    if (req.user.clinic) {
        const clinic = await User.findById(req.user.clinic).select('specialization').lean();
        if (clinic) specialization = clinic.specialization || '';
    }
    res.json({
        consultationFee: req.user.consultationFee || 0,
        specialization,
        schedule: req.user.schedule || {}
    });
});

router.get('/me/schedule', doctorOnly, (req, res) => res.json({ schedule: req.user.schedule || {} }));

// استبدال الجدول كله: { schedule: { sunday: ["09:00","10:30"], ... } }
router.put('/me/schedule', doctorOnly, async(req, res) => {
    const input = req.body.schedule;
    if (!input || typeof input !== 'object') return res.status(400).json({ error: 'الجدول غير صحيح' });
    const clean = {};
    for (const [day, slots] of Object.entries(input)) {
        if (!DAYS.includes(day) || !Array.isArray(slots)) return res.status(400).json({ error: 'يوم غير صحيح: ' + day });
        if (!slots.every((t) => TIME_RE.test(t))) return res.status(400).json({ error: 'الوقت لازم يكون بصيغة HH:MM' });
        if (slots.length) clean[day] = [...new Set(slots)].sort();
    }
    req.user.schedule = clean;
    req.user.markModified('schedule');
    await req.user.save();
    res.json({ schedule: clean });
});

// إضافة موعد واحد: { day, time }
router.post('/me/slots', doctorOnly, async(req, res) => {
    const { day, time } = req.body;
    if (!DAYS.includes(day) || !TIME_RE.test(time || '')) return res.status(400).json({ error: 'اليوم أو الوقت غير صحيح' });
    const schedule = {...(req.user.schedule || {}) };
    const slots = schedule[day] || [];
    if (slots.includes(time)) return res.status(409).json({ error: 'الموعد ده موجود بالفعل' });
    schedule[day] = [...slots, time].sort();
    req.user.schedule = schedule;
    req.user.markModified('schedule');
    await req.user.save();
    res.status(201).json({ schedule });
});

// حذف موعد: { day, time }
router.delete('/me/slots', doctorOnly, async(req, res) => {
    const { day, time } = req.body;
    const schedule = {...(req.user.schedule || {}) };
    if (!schedule[day] || !schedule[day].includes(time)) return res.status(404).json({ error: 'الموعد غير موجود' });
    schedule[day] = schedule[day].filter((t) => t !== time);
    if (!schedule[day].length) delete schedule[day];
    req.user.schedule = schedule;
    req.user.markModified('schedule');
    await req.user.save();
    res.json({ schedule });
});

router.put('/me/fees', doctorOnly, async(req, res) => {
    const fee = Number(req.body.consultationFee);
    if (!Number.isFinite(fee) || fee < 0) return res.status(400).json({ error: 'رسوم غير صحيحة' });
    req.user.consultationFee = fee;
    await req.user.save();
    res.json({ consultationFee: fee });
});

// ── 2.5) دعوات العيادات للدكتور ─────────────────────────────────
// العيادة تبعت دعوة (clinics.js → POST /me/invitations) والدكتور يقبل أو يرفض من هنا.
router.get('/me/invitations', doctorOnly, async(req, res) => {
    const rows = await Invitation.find({ doctor: req.user._id })
        .populate('clinic', 'clinicName firstName lastName specialization address phone image mapsUrl')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

    res.json({
        currentClinic: req.user.clinic ? String(req.user.clinic) : null,
        invitations: rows.filter((i) => i.clinic).map((i) => ({
            _id: i._id,
            status: i.status,
            message: i.message || '',
            createdAt: i.createdAt,
            decidedAt: i.decidedAt,
            clinic: {
                _id: i.clinic._id,
                name: i.clinic.clinicName || `${i.clinic.firstName || ''} ${i.clinic.lastName || ''}`.trim(),
                specialization: i.clinic.specialization || '',
                address: i.clinic.address || '',
                phone: i.clinic.phone || '',
                image: i.clinic.image || '',
                mapsUrl: i.clinic.mapsUrl || ''
            }
        }))
    });
});

router.patch('/me/invitations/:id/accept', doctorOnly, async(req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const inv = await Invitation.findOne({ _id: req.params.id, doctor: req.user._id, status: 'pending' });
    if (!inv) return res.status(404).json({ error: 'الدعوة غير موجودة أو اتحسمت' });
    const clinic = await User.findOne({ _id: inv.clinic, role: 'clinic', isActive: { $ne: false } }).lean();
    if (!clinic) return res.status(404).json({ error: 'العيادة غير موجودة' });

    req.user.clinic = clinic._id;
    // الدكتور بياخد تخصص العيادة اللي انضم ليها
    req.user.specialization = clinic.specialization || '';
    await req.user.save();

    inv.status = 'accepted';
    inv.decidedAt = new Date();
    await inv.save();

    // دعوات تانية معلّقة تتلغي، وأي طلب انضمام معلّق ليه يتقفل
    await Invitation.updateMany({ doctor: req.user._id, status: 'pending' }, { status: 'cancelled', decidedAt: new Date() });
    await JoinRequest.updateMany({ applicant: req.user._id, status: 'pending' }, { status: 'rejected', rejectionReason: 'الدكتور انضم لعيادة تانية', decidedAt: new Date() });

    res.json({ message: 'تم قبول الدعوة، بقيت ضمن أطباء ' + (clinic.clinicName || 'العيادة'), clinicId: clinic._id });
});

router.patch('/me/invitations/:id/reject', doctorOnly, async(req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const inv = await Invitation.findOne({ _id: req.params.id, doctor: req.user._id, status: 'pending' });
    if (!inv) return res.status(404).json({ error: 'الدعوة غير موجودة أو اتحسمت' });
    inv.status = 'rejected';
    inv.decidedAt = new Date();
    await inv.save();
    res.json({ message: 'تم رفض الدعوة' });
});

// ── 3) عام: قايمة الأطباء (صفحة الحجز + صفحات الموقع) ───────────
// الأطباء بيتجابوا من الداتابيز (حسابات role = doctor اللي تابعة لعيادة).
// فلترة اختيارية: ?clinic=<id> أو ?specialization=<اسم التخصص>
router.get('/', async(req, res) => {
    try {
        const filter = { role: 'doctor', clinic: { $ne: null } };
        if (req.query.clinic) {
            if (!mongoose.isValidObjectId(req.query.clinic)) return res.status(400).json({ error: 'معرّف العيادة غير صحيح' });
            filter.clinic = req.query.clinic;
        }
        if (req.query.specialization) filter.specialization = String(req.query.specialization).trim();

        const doctors = await User.find(filter)
            .select(DOCTOR_FIELDS)
            .populate('clinic', 'clinicName address mapsUrl specialization')
            .sort({ createdAt: 1 })
            .limit(300)
            .lean();

        res.json({ doctors: doctors.map(doctorPublic) });
    } catch (err) {
        console.error('list doctors:', err.message);
        res.status(500).json({ error: 'حصل خطأ في السيرفر' });
    }
});

// ── 4) عام: بروفايل دكتور (للحجز) ───────────────────────────────
router.get('/:id', async(req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'الدكتور غير موجود' });
    const u = await User.findOne({ _id: req.params.id, role: 'doctor' }).select(DOCTOR_FIELDS).populate('clinic', 'clinicName address mapsUrl specialization').lean();
    if (!u) return res.status(404).json({ error: 'الدكتور غير موجود' });
    res.json({ doctor: doctorPublic(u) });
});

module.exports = router;