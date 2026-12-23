const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { syncBookingReminders, cancelBookingReminders } = require('../utils/reminders');

const router = express.Router();

// المصادقة والصلاحيات من مكان واحد (middleware/auth.js) — مفيش نسخة تانية هنا.
const { protect: auth, authorize: requireRole } = require('../middleware/auth');

// ── Helpers ──────────────────────────────────────────────────
const norm = (s) => String(s || '')
    .toLowerCase()
    .replace(/^\s*(dr\.?|د\.?|دكتور|دكتورة)\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();

// مين يقدر يسجّل حضور الحجز ده؟
// دكتور: الحجز مربوط بيه بـ doctorRef (حساب دكتور حقيقي في Mongo). عيادة: الحجز مربوط بعيادتها بـ clinicRef.
// المطابقة بالاسم باقية كخطة احتياطية للحجوزات القديمة اللي اتعملت قبل ما الدكاتره تبقى في الداتابيز.
function canCheckIn(user, booking) {
    // المطابقة بالاسم للاحتياطي بس: للحجوزات القديمة اللي اتعملت قبل ما يبقى فيه doctorRef/clinicRef.
    // لو الحجز مربوط بحساب، الاسم مش بيسمح لأي حد تاني يسجّل حضور.
    if (user.role === 'doctor') {
        const full = norm(`${user.firstName} ${user.lastName}`);
        return (
            String(booking.doctorId) === String(user._id) ||
            (booking.doctorRef && booking.doctorRef.equals(user._id)) ||
            (!booking.doctorRef && full && norm(booking.doctorName) === full)
        );
    }
    if (user.role === 'clinic') {
        return (
            String(booking.clinicId) === String(user._id) ||
            (booking.clinicRef && booking.clinicRef.equals(user._id)) ||
            (!booking.clinicRef && !!user.clinicName && norm(booking.clinicName) === norm(user.clinicName))
        );
    }
    return false;
}

const str = (v, max = 300) => (v === undefined || v === null ? undefined : String(v).trim().slice(0, max));

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// تاريخ حقيقي مش مجرد شكل صح (2026-02-31 مثلًا مرفوض)
function realDate(value) {
    if (!DATE_RE.test(String(value || ''))) return null;
    const [y, m, d] = String(value).split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
}

const dayKeyOf = (date) => {
    const dt = realDate(date);
    return dt ? DAY_KEYS[dt.getDay()] : null;
};

// مواعيد الدكتور في يوم معيّن (من schedule). لو الدكتور لسه محددش مواعيده → null (يعني مفيش تقييد).
function scheduleTimesFor(doctor, date) {
    const key = dayKeyOf(date);
    const schedule = (doctor && doctor.schedule) || {};
    const times = Array.isArray(schedule[key]) ? schedule[key].filter((t) => TIME_RE.test(t)) : [];
    return times.length ? times : null;
}

const WORK_START = '08:00';
const WORK_END = '21:00';
const withinWorkHours = (time) => time >= WORK_START && time <= WORK_END;

// ── التحقق من بيانات الحجز ──────────────────────────────────
// بيرجّع { field, message } لأول حقل ناقص/غلط، عشان الفرونت يعلّم الحقل نفسه
// بدل رسالة عامة "حصل خطأ".
function validateBookingPayload(b, { doctor }) {
    const date = str(b.appointmentDate, 10);
    const time = str(b.bookingTime, 5);

    if (!date) return { field: 'appointmentDate', message: 'اختار تاريخ الموعد' };
    if (!realDate(date)) return { field: 'appointmentDate', message: 'تاريخ الموعد غير صحيح (الشكل المطلوب YYYY-MM-DD)' };
    if (date < todayStr()) return { field: 'appointmentDate', message: 'تاريخ الموعد لازم يكون النهارده أو بعد كده' };
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 180);
    const maxStr = `${maxDate.getFullYear()}-${String(maxDate.getMonth() + 1).padStart(2, '0')}-${String(maxDate.getDate()).padStart(2, '0')}`;
    if (date > maxStr) return { field: 'appointmentDate', message: 'أقصى مدة للحجز ٦ شهور قدام' };

    if (!time) return { field: 'bookingTime', message: 'اختار وقت الموعد' };
    if (!TIME_RE.test(time)) return { field: 'bookingTime', message: 'وقت الموعد غير صحيح (الشكل المطلوب HH:MM)' };
    if (!withinWorkHours(time)) return { field: 'bookingTime', message: 'المواعيد المتاحة من ٨ الصبح لـ ٩ بالليل' };

    const allowed = scheduleTimesFor(doctor, date);
    if (allowed && !allowed.includes(time)) {
        return { field: 'bookingTime', message: 'الوقت ده مش من مواعيد الدكتور في اليوم ده' };
    }

    if (!doctor) {
        return { field: 'doctorId', message: 'اختار الدكتور' };
    }

    const name = str(b.patientName, 120);
    if (!name || name.length < 2) return { field: 'patientName', message: 'اكتب اسمك الكامل' };

    const email = str(b.patientEmail, 120);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { field: 'patientEmail', message: 'البريد الإلكتروني غير صحيح' };
    }

    const phone = str(b.patientPhone, 30);
    if (!phone) return { field: 'patientPhone', message: 'رقم الهاتف مطلوب' };
    const digits = phone.replace(/[^\d]/g, '');
    if (digits.length < 7 || digits.length > 15) {
        return { field: 'patientPhone', message: 'رقم الهاتف لازم يكون من ٧ لـ ١٥ رقم' };
    }

    const notes = str(b.notes, 1000);
    if (notes && notes.length > 1000) return { field: 'notes', message: 'الملاحظات أطول من ١٠٠٠ حرف' };

    return null;
}

function publicView(b) {
    return {
        code: b.code,
        localId: b.localId,
        status: b.status,
        patientName: b.patientName,
        doctorId: b.doctorId,
        clinicId: b.clinicId,
        doctorName: b.doctorName,
        clinicName: b.clinicName,
        appointmentDate: b.appointmentDate || '',
        appointmentAt: b.appointmentAt || null,
        bookingDay: b.bookingDay,
        bookingTime: b.bookingTime,
        notes: b.notes,
        checkedInAt: b.checkedInAt,
    };
}

const SLOT_TAKEN = {
    message: 'الميعاد ده محجوز بالفعل. اختار ميعاد تاني من المواعيد المتاحة.',
    code: 'SLOT_TAKEN',
    conflict: true,
};

// ── GET /api/bookings/slots?date=&doctorId=&clinicId=  (عام) ──
// المواعيد المحجوزة في يوم معيّن عشان الفرونت يعلّمها "محجوز" قبل ما المريض يحاول.
router.get('/slots', async(req, res) => {
    try {
        const date = String(req.query.date || '');
        if (!realDate(date)) return res.status(400).json({ message: 'تاريخ غير صحيح' });

        const filter = { appointmentDate: date, status: { $in: ['Confirmed', 'CheckedIn'] } };
        // الميعاد بيتحسب على الدكتور لو الحجز على دكتور، وعلى الجهة نفسها لو معمل/مركز أشعة
        if (req.query.doctorId && mongoose.isValidObjectId(req.query.doctorId)) {
            filter.doctorRef = req.query.doctorId;
        } else if (req.query.clinicId && mongoose.isValidObjectId(req.query.clinicId)) {
            filter.clinicRef = req.query.clinicId;
            filter.doctorRef = null;
        }
        const rows = await Booking.find(filter).select('bookingTime slotKey').lean();
        res.json({ date, taken: [...new Set(rows.map((r) => r.bookingTime).filter(Boolean))] });
    } catch (err) {
        console.error('slots:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

// ── POST /api/bookings  (مريض) — تسجيل حجز وإرجاع الكود (idempotent بـ localId) ──
router.post('/', auth, requireRole('patient'), async(req, res) => {
    try {
        const b = req.body || {};
        const localId = Number(b.localId);
        if (!Number.isFinite(localId)) return res.status(400).json({ message: 'localId مطلوب', field: 'localId' });

        // نفس الطلب اتعمل قبل كده → نرجّع نفس الحجز (مش حجز تاني)
        const existing = await Booking.findOne({ patient: req.user._id, localId });
        if (existing) return res.json({ booking: publicView(existing) });

        // الدكتور والعيادة الحقيقيين: لو الـ id موجود في الداتابيز بنربط الحجز بيهم (doctorRef/clinicRef)
        // وناخد الاسم من الداتابيز نفسها بدل النص اللي جاي من المتصفح.
        let doctorName = str(b.doctorName, 120);
        let clinicName = str(b.clinicName, 120);
        let doctorRef = null;
        let clinicRef = null;
        let doctorDoc = null;

        if (mongoose.isValidObjectId(b.doctorId)) {
            doctorDoc = await User.findOne({ _id: b.doctorId, role: 'doctor' }).select('firstName lastName clinic schedule isActive').lean();
            if (doctorDoc) {
                doctorRef = doctorDoc._id;
                doctorName = `${doctorDoc.firstName || ''} ${doctorDoc.lastName || ''}`.trim() || doctorName;
                if (doctorDoc.clinic) clinicRef = doctorDoc.clinic;
            }
        }
        if (mongoose.isValidObjectId(b.clinicId)) {
            const clinic = await User.findOne({ _id: b.clinicId, role: 'clinic' }).select('clinicName firstName lastName').lean();
            if (clinic) {
                clinicRef = clinic._id;
                clinicName = clinic.clinicName || `${clinic.firstName || ''} ${clinic.lastName || ''}`.trim() || clinicName;
            }
        }
        // الدكتور لازم يكون تابع للعيادة اللي الحجز عليها
        if (doctorDoc && doctorDoc.clinic && clinicRef && String(doctorDoc.clinic) !== String(clinicRef)) {
            return res.status(400).json({ message: 'الدكتور ده مش تابع للعيادة المختارة', field: 'doctorId' });
        }

        const invalid = validateBookingPayload(b, { doctor: doctorDoc });
        if (invalid) return res.status(400).json({ ...invalid, code: 'VALIDATION' });

        const appointmentDate = str(b.appointmentDate, 10);
        const bookingTime = str(b.bookingTime, 5);
        const appointmentAt = Booking.appointmentDateOf(appointmentDate, bookingTime);
        if (!appointmentAt) return res.status(400).json({ message: 'تاريخ أو وقت غير صحيح', field: 'appointmentDate', code: 'VALIDATION' });

        const slotKey = Booking.slotKeyFor({
            doctorRef,
            doctorId: doctorRef ? undefined : str(b.doctorId, 60),
            clinicRef,
            clinicId: clinicRef ? undefined : str(b.clinicId, 60),
            appointmentDate,
            bookingTime,
        });

        // فحص التعارض قبل الحفظ — رسالة واضحة للمريض
        const taken = await Booking.findOne({ slotKey, status: { $in: ['Confirmed', 'CheckedIn'] } }).select('_id').lean();
        if (taken) return res.status(409).json(SLOT_TAKEN);

        const data = {
            patient: req.user._id,
            localId,
            patientName: str(b.patientName) || `${req.user.firstName} ${req.user.lastName}`,
            patientEmail: str(b.patientEmail, 120),
            patientPhone: str(b.patientPhone, 30),
            doctorId: str(b.doctorId, 60),
            doctorName,
            doctorRef,
            clinicId: str(b.clinicId, 60),
            clinicName,
            clinicRef,
            appointmentDate,
            bookingDay: appointmentDate, // توافق مع الحجوزات القديمة اللي بتقرا bookingDay
            bookingTime,
            appointmentAt,
            slotKey,
            notes: str(b.notes, 1000),
            // المبلغ بيتحسب من السيرفر (سعر الكشف المسجّل عند الدكتور) مش من المتصفح
            amountPaid: b.isFollowUp ? 0 : Math.max(0, Number(doctorDoc && doctorDoc.consultationFee) || 0),
            isFollowUp: !!b.isFollowUp,
        };

        for (let attempt = 0; attempt < 5; attempt++) {
            try {
                const created = await Booking.create({ ...data, code: Booking.generateCode() });
                // تذكيرين: قبل الموعد بيوم وقبله بساعة
                await syncBookingReminders(created);
                return res.status(201).json({ booking: publicView(created) });
            } catch (err) {
                if (err && err.code === 11000) {
                    // تعارض على مفتاح الميعاد = حجزين في نفس اللحظة على نفس الميعاد
                    if (err.keyPattern && err.keyPattern.slotKey) {
                        return res.status(409).json(SLOT_TAKEN);
                    }
                    // تكرار على (patient, localId) = طلبين متزامنين لنفس الحجز → رجّع الموجود
                    const again = await Booking.findOne({ patient: req.user._id, localId });
                    if (again) return res.json({ booking: publicView(again) });
                    continue; // تكرار الكود (نادر جدًا) → جرّب كود تاني
                }
                throw err;
            }
        }
        res.status(500).json({ message: 'تعذّر إنشاء كود الحجز' });
    } catch (err) {
        console.error('create booking:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

// ── GET /api/bookings/mine  (مريض) — الكود والحالة لكل حجوزاتي ──
router.get('/mine', auth, requireRole('patient'), async(req, res) => {
    try {
        const list = await Booking.find({ patient: req.user._id }).sort({ createdAt: -1 });
        res.json({ bookings: list.map(publicView) });
    } catch (err) {
        console.error('list bookings:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

// ── PATCH /api/bookings/:localId  (مريض) — تعديل التاريخ/الوقت ──
router.patch('/:localId', auth, requireRole('patient'), async(req, res) => {
    try {
        const localId = Number(req.params.localId);
        if (!Number.isFinite(localId)) return res.status(400).json({ message: 'رقم الحجز غير صحيح' });
        const booking = await Booking.findOne({ patient: req.user._id, localId });
        if (!booking) return res.status(404).json({ message: 'الحجز غير موجود' });
        if (booking.status !== 'Confirmed') {
            return res.status(409).json({ message: 'لا يمكن تعديل هذا الحجز' });
        }

        const body = req.body || {};
        const date = str(body.appointmentDate || body.bookingDay, 10);
        const time = str(body.bookingTime, 5);
        if (!date && !time) return res.status(400).json({ message: 'مفيش تعديل في الطلب', field: 'appointmentDate' });

        const nextDate = date || booking.appointmentDate;
        const nextTime = time || booking.bookingTime;

        const doctorDoc = booking.doctorRef
            ? await User.findById(booking.doctorRef).select('schedule').lean()
            : null;
        const invalid = validateBookingPayload(
            { appointmentDate: nextDate, bookingTime: nextTime, patientName: booking.patientName || 'x', patientPhone: booking.patientPhone || '0000000' },
            { doctor: doctorDoc }
        );
        if (invalid) return res.status(400).json({ ...invalid, code: 'VALIDATION' });

        const slotKey = Booking.slotKeyFor({
            doctorRef: booking.doctorRef,
            doctorId: booking.doctorId,
            clinicRef: booking.clinicRef,
            clinicId: booking.clinicId,
            appointmentDate: nextDate,
            bookingTime: nextTime,
        });

        const taken = await Booking.findOne({
            _id: { $ne: booking._id },
            slotKey,
            status: { $in: ['Confirmed', 'CheckedIn'] },
        }).select('_id').lean();
        if (taken) return res.status(409).json(SLOT_TAKEN);

        booking.appointmentDate = nextDate;
        booking.bookingDay = nextDate;
        booking.bookingTime = nextTime;
        booking.appointmentAt = Booking.appointmentDateOf(nextDate, nextTime);
        booking.slotKey = slotKey;
        try {
            await booking.save();
        } catch (err) {
            if (err && err.code === 11000 && err.keyPattern && err.keyPattern.slotKey) {
                return res.status(409).json(SLOT_TAKEN);
            }
            throw err;
        }

        // الموعد اتغيّر → التذكيرات بتتظبط على الموعد الجديد
        await syncBookingReminders(booking);
        res.json({ booking: publicView(booking) });
    } catch (err) {
        console.error('update booking:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

// ── DELETE /api/bookings/:localId  (مريض) — إلغاء (بنحتفظ بالسجل) ──
router.delete('/:localId', auth, requireRole('patient'), async(req, res) => {
    try {
        const localId = Number(req.params.localId);
        if (!Number.isFinite(localId)) return res.status(400).json({ message: 'رقم الحجز غير صحيح' });
        const booking = await Booking.findOne({ patient: req.user._id, localId });
        if (!booking) return res.json({ ok: true });
        if (booking.status === 'CheckedIn') {
            return res.status(409).json({ message: 'تم تسجيل حضورك بالفعل ولا يمكن الإلغاء' });
        }
        booking.status = 'Cancelled';
        await booking.save();
        // الحجز اتلغى → تذكيراته بتتلغي (والميعاد بيرجع متاح لغيره)
        await cancelBookingReminders(booking._id);
        res.json({ ok: true });
    } catch (err) {
        console.error('cancel booking:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

// ── POST /api/bookings/checkin  (دكتور/عيادة) — سكان الـ QR ──
router.post('/checkin', auth, requireRole('doctor', 'clinic'), async(req, res) => {
    try {
        const code = String((req.body || {}).code || '').trim().toUpperCase();
        if (!/^DC-[A-Z0-9]{8}-[A-Z0-9]{4}$/.test(code)) {
            return res.status(400).json({ message: 'كود الحجز غير صحيح' });
        }

        const booking = await Booking.findOne({ code });
        if (!booking) return res.status(404).json({ message: 'لا يوجد حجز بهذا الكود' });

        if (!canCheckIn(req.user, booking)) {
            return res.status(403).json({ message: 'هذا الحجز ليس لك أو لعيادتك' });
        }
        if (booking.status === 'Cancelled') {
            return res.status(409).json({ message: 'هذا الحجز ملغي' });
        }
        if (booking.status === 'CheckedIn') {
            return res.status(409).json({
                message: 'تم تسجيل حضور هذا الحجز من قبل',
                booking: publicView(booking),
            });
        }

        // تحديث ذرّي: لو اتعمل سكان مرتين في نفس اللحظة واحد بس ينجح
        const updated = await Booking.findOneAndUpdate({ _id: booking._id, status: 'Confirmed' }, { $set: { status: 'CheckedIn', checkedInAt: new Date(), checkedInBy: req.user._id } }, { new: true });
        if (!updated) {
            return res.status(409).json({ message: 'تم تسجيل حضور هذا الحجز من قبل' });
        }

        // الحجز بقى "حاضر" — التذكيرات مش محتاجة تشتغل تاني
        await cancelBookingReminders(updated._id);

        // تنبيه فقط (مش منع) لو الحجز بتاريخ محدد ومش النهارده
        let warning;
        if (updated.appointmentDate) {
            const today = todayStr();
            if (updated.appointmentDate !== today) warning = `موعد الحجز ${updated.appointmentDate} وليس اليوم`;
        }

        res.json({ message: 'تم تسجيل الحضور', warning, booking: publicView(updated) });
    } catch (err) {
        console.error('checkin:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

module.exports = router;
