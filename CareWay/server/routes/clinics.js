const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const User = require('../models/User');
const JoinRequest = require('../models/JoinRequest');
const Invitation = require('../models/Invitation');
const { protect, authorize } = require('../middleware/auth');
const { CERT_DIR } = require('../middleware/uploadCertificates');
const { imgUrl, clinicPublic, doctorPublic, clinicRating, CLINIC_FIELDS, DOCTOR_FIELDS } = require('../utils/format');

const isId = (id) => mongoose.isValidObjectId(id);
const clinicOnly = [protect, authorize('clinic')];

// كل حسابات role = clinic هي عيادات. الفلتر ده بيستثني أي حساب قديم اتسجل
// قبل كده كـ معمل تحاليل أو مركز أشعة (الميزة دي اتشالت خلاص) عشان مايظهرش كعيادة.
const LEGACY_PROVIDER_FILTER = { clinicType: { $nin: ['lab', 'radiology'] } };

// ── صاحب العيادة (لازم قبل /:id) ─────────────────────────────────

// pending / rejected: طلبات الانضمام — approved: الأطباء الحاليين (الافتراضي pending)
router.get('/me/requests', clinicOnly, async(req, res) => {
    const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';

    if (status === 'approved') {
        const doctors = await User.find({ role: 'doctor', clinic: req.user._id }).select(DOCTOR_FIELDS).lean();
        return res.json({ doctors: doctors.map(doctorPublic) });
    }

    const reqs = await JoinRequest.find({ clinic: req.user._id, status })
        .populate('applicant', 'firstName lastName email phone image').sort({ createdAt: -1 }).lean();

    res.json({
        doctors: reqs.filter((r) => r.applicant).map((r) => ({
            _id: r._id,
            name: `${r.applicant.firstName || ''} ${r.applicant.lastName || ''}`.trim(),
            email: r.applicant.email,
            phone: r.phone || r.applicant.phone || '',
            image: imgUrl(r.applicant.image),
            specialization: r.specialization,
            jobTitle: r.jobTitle,
            experienceYears: r.experienceYears,
            licenseNumber: r.licenseNumber,
            bio: r.bio,
            rejectionReason: r.rejectionReason,
            createdAt: r.createdAt,
            certificates: r.certificates.map((c, i) => ({ index: i, name: c.originalName, type: c.mimetype }))
        }))
    });
});

// فتح شهادة (بس صاحب العيادة اللي الطلب ليها)
router.get('/me/requests/:id/certificates/:index', clinicOnly, async(req, res) => {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const jr = await JoinRequest.findOne({ _id: req.params.id, clinic: req.user._id }).lean();
    const cert = jr && jr.certificates[Number(req.params.index)];
    if (!cert) return res.status(404).json({ error: 'الشهادة غير موجودة' });
    const file = path.join(CERT_DIR, path.basename(cert.file));
    if (!fs.existsSync(file)) return res.status(404).json({ error: 'الملف غير موجود' });
    res.type(cert.mimetype).sendFile(file);
});

// موافقة: المريض نفسه بيتحول لدكتور تابع للعيادة
// التخصص مش بييجي من الطلب — بياخده من العيادة، لأن العيادة هي اللي ليها التخصص.
router.patch('/me/doctors/:id/approve', clinicOnly, async(req, res) => {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const jr = await JoinRequest.findOne({ _id: req.params.id, clinic: req.user._id, status: 'pending' });
    if (!jr) return res.status(404).json({ error: 'الطلب غير موجود أو اتحسم قبل كده' });

    const user = await User.findById(jr.applicant);
    if (!user) return res.status(404).json({ error: 'حساب المتقدّم غير موجود' });
    // الموافقة على طلب الانضمام لحساب دكتور بس. حساب المريض مايتحولش لدكتور
    // من هنا: المريض مبقى ليه طلب انضمام أصلاً (الحجز هو طريقه الوحيد).
    if (user.role !== 'doctor') {
        return res.status(409).json({ error: 'الموافقة على طلب الانضمام لحسابات الدكاتره بس — الحساب ده مش حساب دكتور' });
    }

    user.role = 'doctor';
    user.clinic = req.user._id;
    user.specialization = req.user.specialization || '';
    user.experience = jr.experienceYears;
    if (jr.licenseNumber) user.licenseNumber = jr.licenseNumber;
    if (jr.bio) user.bio = jr.bio;
    if (jr.phone) user.phone = jr.phone;
    await user.save();

    jr.status = 'approved';
    jr.specialization = user.specialization;
    jr.rejectionReason = '';
    jr.decidedAt = new Date();
    await jr.save();

    // أي طلبات تانية لنفس الشخص لعيادات تانية تتقفل
    await JoinRequest.updateMany({ applicant: user._id, status: 'pending' }, { status: 'rejected', rejectionReason: 'تم قبوله في عيادة أخرى', decidedAt: new Date() });
    // وأي دعوة قديمة من عيادة تانية تتلغي
    await Invitation.updateMany({ doctor: user._id, status: 'pending' }, { status: 'cancelled', decidedAt: new Date() });
    res.json({ message: 'تمت الموافقة، الحساب بقى حساب دكتور' });
});

// رفض: المتقدّم يفضل مريض عادي
router.patch('/me/doctors/:id/reject', clinicOnly, async(req, res) => {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const jr = await JoinRequest.findOneAndUpdate({ _id: req.params.id, clinic: req.user._id, status: 'pending' }, { status: 'rejected', rejectionReason: String(req.body.reason || '').slice(0, 300), decidedAt: new Date() }, { returnDocument: 'after' });
    if (!jr) return res.status(404).json({ error: 'الطلب غير موجود أو اتحسم قبل كده' });
    res.json({ message: 'تم رفض الطلب' });
});

// إزالة دكتور من العيادة: بيرجع حساب مريض عادي
router.delete('/me/doctors/:id', clinicOnly, async(req, res) => {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const doc = await User.findOne({ _id: req.params.id, role: 'doctor', clinic: req.user._id });
    if (!doc) return res.status(404).json({ error: 'الدكتور غير موجود' });
    doc.role = 'patient';
    doc.clinic = undefined;
    await doc.save();
    await JoinRequest.updateMany({ applicant: doc._id, clinic: req.user._id, status: 'approved' }, { status: 'rejected', rejectionReason: 'تمت إزالتك من العيادة', decidedAt: new Date() });
    res.json({ message: 'تمت إزالة الدكتور من العيادة' });
});

// ── دعوة دكتور للانضمام للعيادة (العكس بتاع طلب الانضمام) ───────

// قايمة الدكاتره اللي العيادة تقدر تدعوهم (من غير إيميلاتهم)
router.get('/me/doctor-directory', clinicOnly, async(req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 60);
    const filter = { role: 'doctor', isActive: { $ne: false } };
    if (q) {
        const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filter.$or = [{ firstName: re }, { lastName: re }, { specialization: re }];
    }
    const doctors = await User.find(filter)
        .select('firstName lastName specialization experience image clinic')
        .populate('clinic', 'clinicName specialization')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

    const pending = await Invitation.find({ clinic: req.user._id, status: 'pending' }).select('doctor').lean();
    const invited = new Set(pending.map((i) => String(i.doctor)));

    res.json({
        doctors: doctors.map((d) => ({
            _id: d._id,
            name: `${d.firstName || ''} ${d.lastName || ''}`.trim(),
            specialization: d.specialization || '',
            experienceYears: d.experience || 0,
            image: imgUrl(d.image),
            clinicId: d.clinic ? d.clinic._id : null,
            clinicName: d.clinic ? (d.clinic.clinicName || '') : '',
            invited: invited.has(String(d._id)),
            inMyClinic: !!(d.clinic && String(d.clinic._id) === String(req.user._id))
        }))
    });
});

// إرسال دعوة
router.post('/me/invitations', clinicOnly, async(req, res) => {
    try {
        const { doctorId, message } = req.body || {};
        if (!isId(doctorId)) return res.status(400).json({ error: 'اختار الدكتور' });
        const doctor = await User.findOne({ _id: doctorId, role: 'doctor' }).select('clinic firstName lastName').lean();
        if (!doctor) return res.status(404).json({ error: 'الدكتور غير موجود' });
        if (doctor.clinic && String(doctor.clinic) === String(req.user._id)) {
            return res.status(409).json({ error: 'الدكتور ده في عيادتك بالفعل' });
        }
        const exists = await Invitation.findOne({ clinic: req.user._id, doctor: doctorId, status: 'pending' }).lean();
        if (exists) return res.status(409).json({ error: 'فيه دعوة قيد المراجعة للدكتور ده بالفعل' });

        await Invitation.create({
            clinic: req.user._id,
            doctor: doctorId,
            message: String(message || '').trim().slice(0, 500)
        });
        res.status(201).json({ message: 'تم إرسال الدعوة للدكتور' });
    } catch (err) {
        if (err.code === 11000) return res.status(409).json({ error: 'فيه دعوة قيد المراجعة للدكتور ده بالفعل' });
        console.error('invite doctor:', err.message);
        res.status(500).json({ error: 'تعذّر إرسال الدعوة' });
    }
});

// الدعوات اللي العيادة بعتتها
router.get('/me/invitations', clinicOnly, async(req, res) => {
    const rows = await Invitation.find({ clinic: req.user._id })
        .populate('doctor', 'firstName lastName specialization image clinic')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
    res.json({
        invitations: rows.filter((i) => i.doctor).map((i) => ({
            _id: i._id,
            status: i.status,
            message: i.message || '',
            createdAt: i.createdAt,
            decidedAt: i.decidedAt,
            doctor: {
                _id: i.doctor._id,
                name: `${i.doctor.firstName || ''} ${i.doctor.lastName || ''}`.trim(),
                specialization: i.doctor.specialization || '',
                image: imgUrl(i.doctor.image),
                joined: !!(i.doctor.clinic && String(i.doctor.clinic) === String(req.user._id))
            }
        }))
    });
});

// إلغاء دعوة معلّقة
router.delete('/me/invitations/:id', clinicOnly, async(req, res) => {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const inv = await Invitation.findOne({ _id: req.params.id, clinic: req.user._id, status: 'pending' });
    if (!inv) return res.status(404).json({ error: 'الدعوة غير موجودة أو اتحسمت' });
    inv.status = 'cancelled';
    inv.decidedAt = new Date();
    await inv.save();
    res.json({ message: 'تم إلغاء الدعوة' });
});

// ── عام (بدون تسجيل دخول) ───────────────────────────────────────

// كل العيادات المسجلة. التخصص مش فريد: أكتر من عيادة ممكن يكونوا في نفس التخصص.
// فلترة اختيارية: ?specialization=<اسم التخصص>
router.get('/', async(req, res) => {
    const filter = { role: 'clinic', isActive: { $ne: false }, ...LEGACY_PROVIDER_FILTER };
    const specialization = String(req.query.specialization || '').trim();
    if (specialization) filter.specialization = specialization;

    const clinics = await User.find(filter).select(CLINIC_FIELDS).sort({ createdAt: -1 }).lean();
    const docs = await User.find({ role: 'doctor', clinic: { $ne: null } }).select('clinic rating reviewCount').lean();
    const byClinic = new Map();
    docs.forEach((d) => { const k = String(d.clinic); if (!byClinic.has(k)) byClinic.set(k, []); byClinic.get(k).push(d); });
    res.json({
        clinics: clinics.map((c) => {
            const list = byClinic.get(String(c._id)) || [];
            return {...clinicPublic(c), ...clinicRating(c, list), doctorsCount: list.length };
        })
    });
});

// ملف العيادة: بياناتها + أطباؤها
router.get('/:id', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'العيادة غير موجودة' });
    const clinic = await User.findOne({ _id: req.params.id, role: 'clinic', ...LEGACY_PROVIDER_FILTER }).select(CLINIC_FIELDS).lean();
    if (!clinic) return res.status(404).json({ error: 'العيادة غير موجودة' });
    const doctors = await User.find({ role: 'doctor', clinic: clinic._id }).select(DOCTOR_FIELDS).lean();
    res.json({
        clinic: {...clinicPublic(clinic), ...clinicRating(clinic, doctors), doctorsCount: doctors.length },
        doctors: doctors.map((d) => doctorPublic({...d, specialization: clinic.specialization || d.specialization }))
    });
});

module.exports = router;
module.exports.LEGACY_PROVIDER_FILTER = LEGACY_PROVIDER_FILTER;
