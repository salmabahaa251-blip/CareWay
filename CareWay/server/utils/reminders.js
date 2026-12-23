// تذكيرات الحجز: تذكير قبل الموعد بيوم وتذكير قبله بساعة.
// الدالة دي هي المصدر الوحيد: بتتندب لما الحجز يتعمل، ولما الموعد يتغيّر،
// ولما الحجز يتلغى — فالتذكيرات بتفضل مظبوطة على الموعد الحالي دايمًا.
const Notification = require('../models/Notification');

const KINDS = [
    { kind: 'day-before', minutes: 24 * 60 },
    { kind: 'hour-before', minutes: 60 },
];

const HOUR = 60 * 60 * 1000;

// ينشئ/يحدّث تذكيري الحجز حسب الموعد الحالي.
// - الموعد في الماضي أو الحجز ملغي → التذكيرات بتتلغي.
// - تذكير وقته عدّى (مثلًا الحجز بعد نص ساعة) مش بيتعمل، عشان ما يظهرش إشعار متأخر.
async function syncBookingReminders(booking, now = new Date()) {
    if (!booking) return [];
    const appointmentAt = booking.appointmentAt;
    const active = booking.status !== 'Cancelled' && appointmentAt instanceof Date && !Number.isNaN(appointmentAt.getTime());

    if (!active) {
        await Notification.updateMany(
            { booking: booking._id, status: 'pending' },
            { $set: { status: 'cancelled' } }
        );
        return [];
    }

    const saved = [];
    for (const { kind, minutes } of KINDS) {
        const scheduledFor = new Date(appointmentAt.getTime() - minutes * 60 * 1000);
        const existing = await Notification.findOne({ booking: booking._id, kind });

        // التذكير اللي وقته عدّى خلاص: لو مش موجود ما نعملوش، ولو موجود ولسه مستني بيتلغي
        if (scheduledFor.getTime() <= now.getTime()) {
            if (existing && existing.status === 'pending') {
                existing.status = 'cancelled';
                await existing.save();
            }
            continue;
        }

        const fields = {
            patient: booking.patient,
            booking: booking._id,
            bookingCode: booking.code,
            kind,
            offsetMinutes: minutes,
            appointmentAt,
            scheduledFor,
            doctorName: booking.doctorName || '',
            clinicName: booking.clinicName || '',
        };

        if (existing) {
            // المريض لو كان حذف التذكير بيفضل محذوف، إلا لو الموعد نفسه اتغيّر
            const sameAppointment = existing.appointmentAt && existing.appointmentAt.getTime() === appointmentAt.getTime();
            existing.set(fields);
            if (sameAppointment) existing.status = existing.status === 'dismissed' ? 'dismissed' : 'pending';
            else existing.status = 'pending';
            await existing.save();
            saved.push(existing);
        } else {
            const made = await Notification.create({ ...fields, status: 'pending' });
            saved.push(made);
        }
    }
    return saved;
}

async function cancelBookingReminders(bookingId) {
    await Notification.updateMany({ booking: bookingId, status: 'pending' }, { $set: { status: 'cancelled' } });
}

module.exports = { KINDS, HOUR, syncBookingReminders, cancelBookingReminders };
