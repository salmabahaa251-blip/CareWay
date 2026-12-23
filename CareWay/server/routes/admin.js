// لوحة الأدمن — كل الراوتات هنا محمية: protect + isAdmin
const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const JoinRequest = require('../models/JoinRequest');
const Booking = require('../models/Booking');
const Specialty = require('../models/Specialty');
const AuditLog = require('../models/AuditLog');
const ContactMessage = require('../models/ContactMessage');
const adminOnly = require('../middleware/admin');
const { CERT_DIR } = require('../middleware/uploadCertificates');
const { ensureSeed, isValidSpecialty } = require('../utils/specialties');
const { imgUrl } = require('../utils/format');

router.use(adminOnly);

const isId = (id) => mongoose.isValidObjectId(id);
const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// حقل الأدمن بيتقبل بالشكلين: isAdmin (الموديل) و is_admin (لو حد عدّل الداتابيز بإيده)
const isAdminDoc = (u) => !!u && (u.isAdmin === true || u.is_admin === true);
const ADMIN_ONLY = { $or: [{ isAdmin: true }, { is_admin: true }] };
const NOT_ADMIN = { isAdmin: { $ne: true }, is_admin: { $ne: true } };
const fullName = (u) => `${u.firstName || ''} ${u.lastName || ''}`.trim();
const displayName = (u) => u.clinicName || fullName(u) || u.email || '';
const pageOpts = (q, def = 15) => {
    const limit = Math.min(Math.max(parseInt(q.limit, 10) || def, 1), 100);
    const page = Math.max(parseInt(q.page, 10) || 1, 1);
    return { limit, page, skip: (page - 1) * limit };
};

async function audit(req, action, target, details) {
    try {
        await AuditLog.create({
            admin: req.user._id,
            adminName: displayName(req.user),
            action,
            targetUser: target && target._id,
            targetName: target ? displayName(target) : '',
            details,
            ip: req.ip || ''
        });
    } catch (e) { console.error('audit failed', e.message); }
}

function userRow(u) {
    const admin = isAdminDoc(u);
    return {
        _id: u._id,
        name: displayName(u),
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        phone: u.phone || '',
        role: admin ? 'admin' : u.role,
        isAdmin: admin,
        isActive: u.isActive !== false,
        clinicName: u.clinicName || '',
        specialization: u.specialization || '',
        mapsUrl: u.mapsUrl || '',
        clinic: u.clinic && u.clinic._id ? { _id: u.clinic._id, name: displayName(u.clinic) } : null,
        image: imgUrl(u.image),
        createdAt: u.createdAt
    };
}

const bookingRow = (b) => ({
    _id: b._id,
    code: b.code,
    patientId: b.patient && b.patient._id ? b.patient._id : b.patient,
    patientName: b.patientName || (b.patient && b.patient.firstName ? fullName(b.patient) : ''),
    doctorName: b.doctorName || '',
    clinicName: b.clinicName || '',
    bookingDay: b.bookingDay || '',
    bookingTime: b.bookingTime || '',
    status: b.status,
    amountPaid: b.amountPaid || 0,
    createdAt: b.createdAt
});

// ── أنا أدمن؟ (الصفحة بتستخدمه للتحقق) ──────────────────────────
router.get('/me', (req, res) => res.json({
    user: { _id: req.user._id, firstName: req.user.firstName, lastName: req.user.lastName, email: req.user.email, isAdmin: true }
}));

// ── إحصائيات ───────────────────────────────────────────────────
router.get('/stats', async(req, res) => {
    await ensureSeed(); // عشان عدد التخصصات يطلع صح من أول فتحة للوحة
    const [patients, doctors, clinics, admins, suspended, pendingRequests, bookings, specialties] = await Promise.all([
        User.countDocuments({ role: 'patient', ...NOT_ADMIN }),
        User.countDocuments({ role: 'doctor', ...NOT_ADMIN }),
        User.countDocuments({ role: 'clinic', clinicType: { $nin: ['lab', 'radiology'] }, ...NOT_ADMIN }),
        User.countDocuments(ADMIN_ONLY),
        User.countDocuments({ isActive: false }),
        JoinRequest.countDocuments({ status: 'pending' }),
        Booking.countDocuments(),
        Specialty.countDocuments()
    ]);
    res.json({ patients, doctors, clinics, admins, suspended, total: patients + doctors + clinics + admins, pendingRequests, bookings, specialties });
});

// ── الحسابات ───────────────────────────────────────────────────
router.get('/users', async(req, res) => {
    const { role, q, status } = req.query;
    const filter = {};
    const and = [];
    if (role === 'admin') and.push(ADMIN_ONLY);
    else if (['patient', 'doctor', 'clinic'].includes(role)) {
        filter.role = role;
        and.push(NOT_ADMIN);
    }
    if (status === 'suspended') filter.isActive = false;
    else if (status === 'active') filter.isActive = { $ne: false };
    if (q && String(q).trim()) {
        const re = new RegExp(escRe(String(q).trim().slice(0, 60)), 'i');
        and.push({ $or: [{ firstName: re }, { lastName: re }, { email: re }, { phone: re }, { clinicName: re }] });
    }
    if (and.length) filter.$and = and;
    const { limit, page, skip } = pageOpts(req.query);
    const [rows, total] = await Promise.all([
        User.find(filter).populate('clinic', 'clinicName firstName lastName').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        User.countDocuments(filter)
    ]);
    res.json({ users: rows.map(userRow), total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

router.get('/users/:id', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الحساب غير موجود' });
    const u = await User.findById(req.params.id).populate('clinic', 'clinicName firstName lastName').lean();
    if (!u) return res.status(404).json({ error: 'الحساب غير موجود' });
    const out = {...userRow(u), address: u.address || '', consultationFee: u.consultationFee || 0, experience: u.experience || 0, licenseNumber: u.licenseNumber || '', bio: u.bio || '', schedule: u.schedule || {}, rating: u.rating || 0, reviewCount: u.reviewCount || 0, mustChangePassword: !!u.mustChangePassword };
    if (u.role === 'clinic') {
        const docs = await User.find({ role: 'doctor', clinic: u._id }).sort({ createdAt: -1 }).lean();
        out.doctors = docs.map(userRow);
    }
    res.json({ user: out });
});

// تعديل بيانات حساب (قايمة بيضا بالحقول؛ isAdmin و role و الباسورد مش بيتعدلوا من هنا)
router.patch('/users/:id', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الحساب غير موجود' });
    const u = await User.findById(req.params.id);
    if (!u) return res.status(404).json({ error: 'الحساب غير موجود' });
    if (isAdminDoc(u) && String(u._id) !== String(req.user._id)) return res.status(403).json({ error: 'مينفعش تعدّل حساب أدمن تاني' });
    const b = req.body || {};
    const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
    const changes = {};

    for (const [k, max] of[['firstName', 60], ['lastName', 60], ['phone', 30], ['clinicName', 100], ['address', 200], ['licenseNumber', 60], ['bio', 1000]]) {
        if (b[k] !== undefined) changes[k] = str(b[k], max);
    }
    if (changes.firstName === '' || changes.lastName === '') return res.status(400).json({ error: 'الاسم الأول والأخير مطلوبين' });

    if (b.email !== undefined) {
        const email = str(b.email, 120).toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'البريد الإلكتروني غير صحيح' });
        if (email !== u.email && await User.exists({ email, _id: { $ne: u._id } })) return res.status(409).json({ error: 'البريد مستخدم بالفعل' });
        changes.email = email;
    }
    if (b.specialization !== undefined) {
        const sp = str(b.specialization, 100);
        if (sp && sp !== u.specialization && !(await isValidSpecialty(sp))) return res.status(400).json({ error: 'التخصص غير موجود في القايمة' });
        changes.specialization = sp;
    }
    for (const k of['consultationFee', 'experience']) {
        if (b[k] !== undefined && b[k] !== '') {
            const n = Number(b[k]);
            if (!Number.isFinite(n) || n < 0) return res.status(400).json({ error: 'قيمة رقمية غير صحيحة' });
            changes[k] = n;
        }
    }

    Object.assign(u, changes);
    await u.save();
    await audit(req, 'user.update', u, { fields: Object.keys(changes) });
    res.json({ message: 'تم حفظ التعديلات' });
});

// إيقاف / تفعيل
router.patch('/users/:id/status', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الحساب غير موجود' });
    const u = await User.findById(req.params.id);
    if (!u) return res.status(404).json({ error: 'الحساب غير موجود' });
    if (isAdminDoc(u)) return res.status(403).json({ error: 'مينفعش توقف حساب أدمن' });
    u.isActive = req.body.isActive === true;
    await u.save();
    await audit(req, u.isActive ? 'user.activate' : 'user.suspend', u);
    res.json({ message: u.isActive ? 'تم تفعيل الحساب' : 'تم إيقاف الحساب', isActive: u.isActive });
});

// كلمة مرور مؤقتة جديدة (بتظهر للأدمن مرة واحدة)
router.post('/users/:id/reset-password', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الحساب غير موجود' });
    const u = await User.findById(req.params.id);
    if (!u) return res.status(404).json({ error: 'الحساب غير موجود' });
    if (isAdminDoc(u)) return res.status(403).json({ error: 'مينفعش تعيّن كلمة مرور لأدمن من هنا' });
    const temp = crypto.randomBytes(9).toString('base64url'); // 12 حرف
    u.password = temp;
    u.mustChangePassword = true;
    await u.save();
    await audit(req, 'user.reset_password', u);
    res.json({ password: temp });
});

const removeCertFiles = (reqs) => reqs.forEach((r) => (r.certificates || []).forEach((c) => fs.unlink(path.join(CERT_DIR, path.basename(c.file)), () => {})));

router.delete('/users/:id', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الحساب غير موجود' });
    const u = await User.findById(req.params.id);
    if (!u) return res.status(404).json({ error: 'الحساب غير موجود' });
    if (isAdminDoc(u)) return res.status(403).json({ error: 'مينفعش تحذف حساب أدمن' });

    if (u.role === 'clinic') {
        // أطباء العيادة بيرجعوا مرضى عاديين
        await User.updateMany({ role: 'doctor', clinic: u._id }, { role: 'patient', $unset: { clinic: 1 } });
    }
    const reqs = await JoinRequest.find({ $or: [{ applicant: u._id }, { clinic: u._id }] });
    removeCertFiles(reqs);
    await JoinRequest.deleteMany({ _id: { $in: reqs.map((r) => r._id) } });
    await audit(req, 'user.delete', u, { role: u.role, email: u.email });
    await u.deleteOne();
    res.json({ message: 'تم حذف الحساب' });
});

// الدخول بحساب مستخدم (توكن لساعتين) — الأدمن بيحتفظ بتوكنه عشان يرجع
router.post('/users/:id/impersonate', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الحساب غير موجود' });
    const u = await User.findById(req.params.id);
    if (!u) return res.status(404).json({ error: 'الحساب غير موجود' });
    if (isAdminDoc(u)) return res.status(403).json({ error: 'مينفعش تدخل بحساب أدمن' });
    if (u.isActive === false) return res.status(409).json({ error: 'الحساب موقوف، فعّله الأول' });
    const token = jwt.sign({ id: u._id, impersonatedBy: String(req.user._id) }, process.env.JWT_SECRET, { expiresIn: '2h' });
    await audit(req, 'user.impersonate', u);
    res.json({ token, user: {...u.toJSON(), id: String(u._id), userType: u.role } });
});

// ── نشاط الحساب: مرضى الدكتور/العيادة وحجوزاتهم، أو حجوزات المريض ──
router.get('/users/:id/activity', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الحساب غير موجود' });
    const u = await User.findById(req.params.id).lean();
    if (!u) return res.status(404).json({ error: 'الحساب غير موجود' });

    let filter;
    if (u.role === 'doctor') {
        filter = { $or: [{ doctorRef: u._id }, { doctorId: String(u._id) }] };
    } else if (u.role === 'clinic') {
        const docIds = (await User.find({ role: 'doctor', clinic: u._id }).select('_id').lean()).map((d) => d._id);
        filter = { $or: [{ clinicRef: u._id }, { clinicId: String(u._id) }, { doctorRef: { $in: docIds } }] };
    } else {
        filter = { patient: u._id };
    }

    const bookings = await Booking.find(filter).populate('patient', 'firstName lastName email phone image').sort({ createdAt: -1 }).limit(500).lean();
    const out = { role: u.role, bookings: bookings.map(bookingRow) };

    if (u.role !== 'patient') {
        const map = new Map();
        bookings.forEach((b) => {
            if (!b.patient) return;
            const id = String(b.patient._id);
            const cur = map.get(id) || { _id: b.patient._id, name: fullName(b.patient) || b.patientName || '', email: b.patient.email, phone: b.patient.phone || '', visits: 0, lastBooking: b.createdAt };
            cur.visits += 1;
            if (b.createdAt > cur.lastBooking) cur.lastBooking = b.createdAt;
            map.set(id, cur);
        });
        out.patients = [...map.values()];
    }
    res.json(out);
});

// ── طلبات انضمام الدكاتره (الأدمن يقدر يحسمها بدل العيادة) ───────
router.get('/join-requests', async(req, res) => {
    const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
    const rows = await JoinRequest.find({ status }).populate('applicant', 'firstName lastName email phone image').populate('clinic', 'clinicName firstName lastName').sort({ createdAt: -1 }).limit(200).lean();
    res.json({
        requests: rows.filter((r) => r.applicant && r.clinic).map((r) => ({
            _id: r._id,
            applicantId: r.applicant._id,
            name: fullName(r.applicant),
            email: r.applicant.email,
            phone: r.phone || r.applicant.phone || '',
            image: imgUrl(r.applicant.image),
            clinicId: r.clinic._id,
            clinicName: displayName(r.clinic),
            specialization: r.specialization,
            jobTitle: r.jobTitle,
            experienceYears: r.experienceYears,
            licenseNumber: r.licenseNumber,
            bio: r.bio,
            status: r.status,
            rejectionReason: r.rejectionReason,
            createdAt: r.createdAt,
            certificates: (r.certificates || []).map((c, i) => ({ index: i, name: c.originalName, type: c.mimetype }))
        }))
    });
});

router.get('/join-requests/:id/certificates/:index', async(req, res) => {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const jr = await JoinRequest.findById(req.params.id).lean();
    const cert = jr && jr.certificates[Number(req.params.index)];
    if (!cert) return res.status(404).json({ error: 'الشهادة غير موجودة' });
    const file = path.join(CERT_DIR, path.basename(cert.file));
    if (!fs.existsSync(file)) return res.status(404).json({ error: 'الملف غير موجود' });
    res.type(cert.mimetype).sendFile(file);
});

router.patch('/join-requests/:id/approve', async(req, res) => {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const jr = await JoinRequest.findOne({ _id: req.params.id, status: 'pending' });
    if (!jr) return res.status(404).json({ error: 'الطلب غير موجود أو اتحسم قبل كده' });
    const user = await User.findById(jr.applicant);
    if (!user) return res.status(404).json({ error: 'حساب المتقدّم غير موجود' });
    if (user.role !== 'patient' || isAdminDoc(user)) return res.status(409).json({ error: 'الحساب ده مش حساب مريض' });

    user.role = 'doctor';
    user.clinic = jr.clinic;
    user.specialization = jr.specialization;
    user.experience = jr.experienceYears;
    if (jr.licenseNumber) user.licenseNumber = jr.licenseNumber;
    if (jr.bio) user.bio = jr.bio;
    if (jr.phone) user.phone = jr.phone;
    await user.save();

    jr.status = 'approved';
    jr.rejectionReason = '';
    jr.decidedAt = new Date();
    await jr.save();
    await JoinRequest.updateMany({ applicant: user._id, status: 'pending' }, { status: 'rejected', rejectionReason: 'تم قبوله في عيادة أخرى', decidedAt: new Date() });
    await audit(req, 'request.approve', user, { clinic: String(jr.clinic) });
    res.json({ message: 'تمت الموافقة، الحساب بقى حساب دكتور' });
});

router.patch('/join-requests/:id/reject', async(req, res) => {
    if (!isId(req.params.id)) return res.status(400).json({ error: 'معرّف غير صحيح' });
    const jr = await JoinRequest.findOneAndUpdate({ _id: req.params.id, status: 'pending' }, { status: 'rejected', rejectionReason: String((req.body || {}).reason || '').slice(0, 300), decidedAt: new Date() }, { returnDocument: 'after' });
    if (!jr) return res.status(404).json({ error: 'الطلب غير موجود أو اتحسم قبل كده' });
    await audit(req, 'request.reject', await User.findById(jr.applicant).lean(), { clinic: String(jr.clinic) });
    res.json({ message: 'تم رفض الطلب' });
});

// ── التخصصات ───────────────────────────────────────────────────
router.get('/specialties', async(req, res) => {
    await ensureSeed();
    const list = await Specialty.find().sort({ ar: 1 }).lean();
    const usage = await User.aggregate([{ $match: { specialization: { $nin: [null, ''] }, ...NOT_ADMIN } }, { $group: { _id: { s: '$specialization', r: '$role' }, n: { $sum: 1 } } }]);
    const use = {};
    usage.forEach((x) => {
        use[x._id.s] = use[x._id.s] || { clinic: 0, doctor: 0 };
        if (use[x._id.s][x._id.r] !== undefined) use[x._id.s][x._id.r] = x.n;
    });
    res.json({ specialties: list.map((s) => ({ _id: s._id, value: s.value, en: s.en, ar: s.ar, active: s.active, clinics: (use[s.value] || {}).clinic || 0, doctors: (use[s.value] || {}).doctor || 0 })) });
});

router.post('/specialties', async(req, res) => {
    const ar = String((req.body || {}).ar || '').trim().slice(0, 60);
    const en = String((req.body || {}).en || '').trim().slice(0, 60);
    if (!ar || !en) return res.status(400).json({ error: 'الاسم بالعربي والإنجليزي مطلوبين' });
    if (await Specialty.exists({ value: new RegExp('^' + escRe(en) + '$', 'i') })) return res.status(409).json({ error: 'التخصص ده موجود بالفعل' });
    const s = await Specialty.create({ value: en, en, ar });
    await audit(req, 'specialty.create', null, { value: s.value });
    res.status(201).json({ message: 'تمت إضافة التخصص' });
});

router.patch('/specialties/:id', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'التخصص غير موجود' });
    const s = await Specialty.findById(req.params.id);
    if (!s) return res.status(404).json({ error: 'التخصص غير موجود' });
    const b = req.body || {};
    if (b.ar !== undefined) {
        const ar = String(b.ar).trim().slice(0, 60);
        if (!ar) return res.status(400).json({ error: 'الاسم العربي مطلوب' });
        s.ar = ar;
    }
    if (b.active !== undefined) s.active = b.active === true;
    await s.save();
    await audit(req, 'specialty.update', null, { value: s.value, ar: s.ar, active: s.active });
    res.json({ message: 'تم التحديث' });
});

router.delete('/specialties/:id', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'التخصص غير موجود' });
    const s = await Specialty.findById(req.params.id);
    if (!s) return res.status(404).json({ error: 'التخصص غير موجود' });
    if (await User.exists({ specialization: s.value })) return res.status(409).json({ error: 'التخصص مستخدم في حسابات، عطّله بدل ما تحذفه' });
    await s.deleteOne();
    await audit(req, 'specialty.delete', null, { value: s.value });
    res.json({ message: 'تم حذف التخصص' });
});

// ── الحجوزات ───────────────────────────────────────────────────
router.get('/bookings', async(req, res) => {
    const filter = {};
    if (['Confirmed', 'CheckedIn', 'Cancelled'].includes(req.query.status)) filter.status = req.query.status;
    if (req.query.q && String(req.query.q).trim()) {
        const re = new RegExp(escRe(String(req.query.q).trim().slice(0, 60)), 'i');
        filter.$or = [{ code: re }, { patientName: re }, { doctorName: re }, { clinicName: re }];
    }
    const { limit, page, skip } = pageOpts(req.query);
    const [rows, total] = await Promise.all([Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), Booking.countDocuments(filter)]);
    res.json({ bookings: rows.map(bookingRow), total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

router.patch('/bookings/:id/cancel', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الحجز غير موجود' });
    const b = await Booking.findById(req.params.id);
    if (!b) return res.status(404).json({ error: 'الحجز غير موجود' });
    if (b.status === 'CheckedIn') return res.status(409).json({ error: 'الحضور اتسجّل، مينفعش يتلغي' });
    b.status = 'Cancelled';
    await b.save();
    await audit(req, 'booking.cancel', null, { code: b.code });
    res.json({ message: 'تم إلغاء الحجز' });
});

// ── رسائل صفحة "تواصل معنا" ─────────────────────────────────────
router.get('/messages', async(req, res) => {
    const { limit, page, skip } = pageOpts(req.query, 20);
    const filter = {};
    if (['new', 'read'].includes(req.query.status)) filter.status = req.query.status;
    const [rows, total, unread] = await Promise.all([
        ContactMessage.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        ContactMessage.countDocuments(filter),
        ContactMessage.countDocuments({ status: 'new' })
    ]);
    res.json({
        messages: rows.map((m) => ({
            _id: m._id,
            firstName: m.firstName,
            lastName: m.lastName,
            email: m.email,
            message: m.message,
            status: m.status,
            createdAt: m.createdAt
        })),
        total,
        unread,
        page,
        pages: Math.max(Math.ceil(total / limit), 1)
    });
});

router.patch('/messages/:id/read', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الرسالة غير موجودة' });
    const m = await ContactMessage.findByIdAndUpdate(req.params.id, { status: 'read' }, { new: true });
    if (!m) return res.status(404).json({ error: 'الرسالة غير موجودة' });
    res.json({ message: 'تم تعليم الرسالة كمقروءة' });
});

router.delete('/messages/:id', async(req, res) => {
    if (!isId(req.params.id)) return res.status(404).json({ error: 'الرسالة غير موجودة' });
    const m = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!m) return res.status(404).json({ error: 'الرسالة غير موجودة' });
    await audit(req, 'message.delete', null, { email: m.email });
    res.json({ message: 'تم حذف الرسالة' });
});

// ── سجل العمليات ───────────────────────────────────────────────
router.get('/audit', async(req, res) => {
    const { limit, page, skip } = pageOpts(req.query, 20);
    const [rows, total] = await Promise.all([AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(), AuditLog.countDocuments()]);
    res.json({ logs: rows.map((l) => ({ _id: l._id, adminName: l.adminName, action: l.action, targetName: l.targetName, details: l.details, createdAt: l.createdAt })), total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

module.exports = router;