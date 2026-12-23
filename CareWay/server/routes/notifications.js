const express = require('express');
const mongoose = require('mongoose');
const Notification = require('../models/Notification');

const router = express.Router();

// المصادقة من مكان واحد (middleware/auth.js)
const { protect: auth, authorize } = require('../middleware/auth');

function view(n) {
    return {
        _id: n._id,
        kind: n.kind,
        bookingCode: n.bookingCode || '',
        appointmentAt: n.appointmentAt,
        scheduledFor: n.scheduledFor,
        offsetMinutes: n.offsetMinutes,
        doctorName: n.doctorName || '',
        clinicName: n.clinicName || '',
        status: n.status,
    };
}

// ── GET /api/notifications  (مريض) — تذكيراتي ────────────────
router.get('/', auth, authorize('patient'), async(req, res) => {
    try {
        const rows = await Notification.find({ patient: req.user._id, status: 'pending' })
            .sort({ scheduledFor: 1 })
            .lean();
        const now = Date.now();
        res.json({
            notifications: rows.map(view),
            counts: {
                total: rows.length,
                due: rows.filter((n) => new Date(n.scheduledFor).getTime() <= now).length,
            },
        });
    } catch (err) {
        console.error('list notifications:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

// ── PATCH /api/notifications/:id  (مريض) ─────────────────────
// action = postpone: تأجيل (postponeMinutes)
// action = retime:   تغيير الوقت (scheduledFor)
// action = dismiss:  حذف التذكير
router.patch('/:id', auth, authorize('patient'), async(req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'التذكير غير موجود' });
        const n = await Notification.findOne({ _id: req.params.id, patient: req.user._id, status: 'pending' });
        if (!n) return res.status(404).json({ message: 'التذكير غير موجود' });

        const body = req.body || {};
        const action = String(body.action || '').trim();
        const now = new Date();

        if (action === 'dismiss') {
            n.status = 'dismissed';
            await n.save();
            return res.json({ ok: true, dismissed: true });
        }

        let next = null;
        if (action === 'postpone') {
            const minutes = Number(body.postponeMinutes);
            if (!Number.isFinite(minutes) || minutes < 5 || minutes > 720) {
                return res.status(400).json({ message: 'مدة التأجيل لازم تكون من ٥ دقايق لـ ١٢ ساعة', field: 'postponeMinutes' });
            }
            const base = new Date(Math.max(now.getTime(), new Date(n.scheduledFor).getTime()));
            next = new Date(base.getTime() + minutes * 60 * 1000);
        } else if (action === 'retime') {
            next = new Date(body.scheduledFor);
        } else {
            return res.status(400).json({ message: 'الإجراء غير معروف', field: 'action' });
        }

        if (Number.isNaN(next.getTime())) {
            return res.status(400).json({ message: 'وقت التذكير غير صحيح', field: 'scheduledFor' });
        }
        if (next.getTime() <= now.getTime()) {
            return res.status(400).json({ message: 'وقت التذكير لازم يكون بعد دلوقتي', field: 'scheduledFor' });
        }
        if (next.getTime() >= new Date(n.appointmentAt).getTime()) {
            return res.status(400).json({ message: 'التذكير لازم يكون قبل ميعاد الحجز', field: 'scheduledFor' });
        }

        n.scheduledFor = next;
        n.offsetMinutes = Math.max(0, Math.round((new Date(n.appointmentAt).getTime() - next.getTime()) / 60000));
        await n.save();
        res.json({ notification: view(n) });
    } catch (err) {
        console.error('update notification:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

// ── DELETE /api/notifications/:id  (مريض) — حذف التذكير ──────
router.delete('/:id', auth, authorize('patient'), async(req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.json({ ok: true });
        await Notification.updateOne({ _id: req.params.id, patient: req.user._id }, { $set: { status: 'dismissed' } });
        res.json({ ok: true });
    } catch (err) {
        console.error('delete notification:', err);
        res.status(500).json({ message: 'خطأ في السيرفر' });
    }
});

module.exports = router;
