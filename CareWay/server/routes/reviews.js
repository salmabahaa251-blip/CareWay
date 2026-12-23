const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Review = require('../models/Review');
const Booking = require('../models/Booking');

const router = express.Router();

// المصادقة من مكان واحد (middleware/auth.js)
const { protect: auth } = require('../middleware/auth');

const round1 = (n) => Math.round(n * 10) / 10;

// بنعيد حساب المتوسط المخزّن في حساب الدكتور/الجهة بعد كل تقييم
async function recompute(targetId) {
    const rows = await Review.find({ $or: [{ doctor: targetId }, { provider: targetId }] }).select('rating').lean();
    const count = rows.length;
    const avg = count ? rows.reduce((s, r) => s + Number(r.rating || 0), 0) / count : 0;
    await User.updateOne({ _id: targetId }, { $set: { rating: count ? round1(avg) : 0, reviewCount: count } });
    return { rating: count ? round1(avg) : 0, reviewCount: count };
}

// ── الحضور المؤكد بالـ QR ────────────────────────────────────
// التقييم مفتوح في أي وقت (مفيش قفل)، لكن لما المريض يحضَر فعلًا ويسجّل
// حضوره بالـ QR، التقييم بيتعلّم "من حجز حقيقي" لوحده من غير ما يكتب كود.
function attendanceFilter(patientId, { doctorId, providerId }) {
    const filter = { patient: patientId, status: 'CheckedIn' };
    if (doctorId) filter.doctorRef = doctorId;
    else filter.clinicRef = providerId;
    return filter;
}

async function attendedBooking(patientId, targets) {
    return Booking.findOne(attendanceFilter(patientId, targets))
        .sort({ checkedInAt: -1 })
        .select('code appointmentDate bookingTime checkedInAt')
        .lean();
}

function view(r) {
    return {
        _id: r._id,
        patientName: r.patientName || '',
        rating: r.rating,
        comment: r.comment,
        verified: !!r.verified,
        createdAt: r.createdAt,
        mine: false,
    };
}

// ── GET /api/reviews?doctorId=&providerId=  (عام) ────────────
router.get('/', async(req, res) => {
    try {
        const { doctorId, providerId } = req.query;
        const filter = {};
        if (doctorId && mongoose.isValidObjectId(doctorId)) filter.doctor = doctorId;
        else if (providerId && mongoose.isValidObjectId(providerId)) filter.provider = providerId;
        else return res.status(400).json({ message: 'لازم تحدد الدكتور أو الجهة' });

        const rows = await Review.find(filter).sort({ createdAt: -1 }).limit(30).lean();
        const count = await Review.countDocuments(filter);
        const all = await Review.find(filter).select('rating').lean();
        const avg = all.length ? all.reduce((s, r) => s + Number(r.rating || 0), 0) / all.length : 0;

        // لو المريض مسجّل دخول بنعلّم تقييمه هو عشان يقدر يعدّله
        let mineId = null;
        const raw = (req.headers.authorization || '').replace(/^Bearer /, '');
        if (raw) {
            try {
                const decoded = jwt.verify(raw, process.env.JWT_SECRET);
                mineId = String(decoded.id || decoded.userId || decoded._id || '');
            } catch (e) { /* توكن قديم — مش مشكلة */ }
        }
        const list = rows.map((r) => ({ ...view(r), mine: mineId ? String(r.patient) === mineId : false }));

        res.json({
            reviews: list,
            summary: { rating: all.length ? round1(avg) : 0, count },
        });
    } catch (err) {
        console.error('list reviews:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

// ── GET /api/reviews/pending  (مريض) — فين محتاج يقيّم ──────────
// حجوزات حضورها اتأكد بالـ QR (آخر 30 يوم) ولسه مفيش عليها تقييم من المريض.
// التقييم نفسه مفتوح في أي وقت — الـ endpoint ده بس بيقول للواجهة تقترح عليه.
router.get('/pending', auth, async(req, res) => {
    try {
        if (req.user.role !== 'patient') return res.json({ pending: [], count: 0 });

        const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const bookings = await Booking.find({
            patient: req.user._id,
            status: 'CheckedIn',
            checkedInAt: { $gte: since },
        }).sort({ checkedInAt: -1 }).limit(30).lean();
        if (!bookings.length) return res.json({ pending: [], count: 0 });

        // تقييمات المريض الموجودة: دكتور أو جهة
        const mine = await Review.find({ patient: req.user._id }).select('doctor provider').lean();
        const done = new Set(mine.map((r) => (r.doctor ? `d:${r.doctor}` : `p:${r.provider}`)));

        // حجز على دكتور من غير عيادة مربوطة: نجيب عيادة الدكتور (التقييم محتاج جهة)
        const missingClinic = bookings.filter((b) => b.doctorRef && !b.clinicRef).map((b) => b.doctorRef);
        let clinicOfDoctor = {};
        if (missingClinic.length) {
            const docs = await User.find({ _id: { $in: missingClinic } }).select('clinic').lean();
            docs.forEach((d) => { if (d.clinic) clinicOfDoctor[String(d._id)] = d.clinic; });
        }

        const pending = [];
        const seen = new Set();
        for (const b of bookings) {
            const providerId = b.clinicRef || clinicOfDoctor[String(b.doctorRef)] || null;
            if (!providerId) continue; // التقييم محتاج جهة، والحجز ده ملوش جهة

            const target = b.doctorRef ? 'doctor' : 'provider';
            const key = b.doctorRef ? `d:${b.doctorRef}` : `p:${providerId}`;
            if (done.has(key) || seen.has(key)) continue; // اتقيّم خلاص، أو نفس الدكتور/الجهة متكرر
            seen.add(key);

            pending.push({
                bookingCode: b.code,
                target,
                doctorId: b.doctorRef ? String(b.doctorRef) : null,
                providerId: String(providerId),
                doctorName: b.doctorName || '',
                providerName: b.clinicName || '',
                appointmentDate: b.appointmentDate || '',
                bookingTime: b.bookingTime || '',
                checkedInAt: b.checkedInAt || null,
            });
        }

        res.json({ pending, count: pending.length });
    } catch (err) {
        console.error('pending reviews:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

// ── POST /api/reviews  (مريض) — تقييم + تعليق ────────────────
// نفس المريض لو قيّم نفس الدكتور/الجهة تاني، التقييم بيتحدّث بدل ما يتكرر.
router.post('/', auth, async(req, res) => {
    try {
        if (req.user.role !== 'patient') {
            return res.status(403).json({ message: 'التقييم متاح لحسابات المرضى بس' });
        }
        const b = req.body || {};
        const providerId = String(b.providerId || '');
        const doctorId = b.doctorId ? String(b.doctorId) : '';

        if (!mongoose.isValidObjectId(providerId)) return res.status(400).json({ message: 'الجهة غير موجودة', field: 'providerId' });
        const provider = await User.findOne({ _id: providerId, role: 'clinic' }).select('clinicName firstName lastName').lean();
        if (!provider) return res.status(404).json({ message: 'الجهة غير موجودة', field: 'providerId' });

        let doctor = null;
        if (doctorId) {
            if (!mongoose.isValidObjectId(doctorId)) return res.status(400).json({ message: 'الدكتور غير موجود', field: 'doctorId' });
            doctor = await User.findOne({ _id: doctorId, role: 'doctor' }).select('firstName lastName clinic').lean();
            if (!doctor) return res.status(404).json({ message: 'الدكتور غير موجود', field: 'doctorId' });
            if (doctor.clinic && String(doctor.clinic) !== String(providerId)) {
                return res.status(400).json({ message: 'الدكتور ده مش تابع للجهة دي', field: 'doctorId' });
            }
        }

        const rating = Number(b.rating);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'اختار تقييم من ١ لـ ٥ نجوم', field: 'rating' });
        }
        const comment = String(b.comment || '').trim();
        if (comment.length < 10) return res.status(400).json({ message: 'اكتب تعليق من ١٠ حروف على الأقل', field: 'comment' });
        if (comment.length > 500) return res.status(400).json({ message: 'التعليق أطول من ٥٠٠ حرف', field: 'comment' });

        const name = `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || 'مريض';

        // الحضور: لو المريض حضَر فعلًا (QR) التقييم بيتعلّم "من حجز حقيقي" لوحده.
        // كود الحجز اليدوي باقي شغال كخطة تانية، لكنه مش شرط للتقييم.
        let verified = false;
        let bookingCode = String(b.bookingCode || '').trim().toUpperCase();
        const attended = await attendedBooking(req.user._id, { doctorId: doctorId || null, providerId });
        if (attended) {
            verified = true;
            bookingCode = attended.code;
        } else if (bookingCode) {
            const booking = await Booking.findOne({ code: bookingCode, patient: req.user._id }).select('doctorRef clinicRef status').lean();
            const sameProvider = booking && String(booking.clinicRef || '') === String(providerId);
            const sameDoctor = booking && (!doctorId || String(booking.doctorRef || '') === String(doctorId));
            verified = !!(booking && sameProvider && sameDoctor);
        }

        const filter = { patient: req.user._id, provider: providerId, doctor: doctor ? doctor._id : null };
        const existing = await Review.findOne(filter);
        let review;
        if (existing) {
            existing.rating = rating;
            existing.comment = comment;
            existing.patientName = name;
            if (verified) {
                existing.verified = true;
                if (bookingCode) existing.bookingCode = bookingCode;
            }
            review = await existing.save();
        } else {
            review = await Review.create({ ...filter, patientName: name, rating, comment, bookingCode, verified });
        }

        const doctorSummary = doctor ? await recompute(doctor._id) : null;
        const providerSummary = await recompute(providerId);

        res.status(existing ? 200 : 201).json({
            review: view(review),
            updated: !!existing,
            doctorRating: doctorSummary,
            providerRating: providerSummary,
            message: existing ? 'تم تحديث تقييمك' : 'تم حفظ تقييمك',
        });
    } catch (err) {
        console.error('create review:', err);
        if (err && err.code === 11000) return res.status(409).json({ message: 'عندك تقييم بالفعل' });
        if (err && err.name === 'ValidationError') {
            const first = Object.values(err.errors)[0];
            return res.status(400).json({ message: first.message, field: first.path });
        }
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

module.exports = router;
