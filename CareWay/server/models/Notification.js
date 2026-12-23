const mongoose = require('mongoose');

/**
 * تذكير حجز (إشعار جوه الموقع).
 * كل حجز بيعمل تذكيرين: واحد قبل الموعد بيوم، وواحد قبله بساعة.
 * المريض يقدر يحذف التذكير أو يأجّله أو يغيّر وقته، والتذكيرات بتتظبط
 * تلقائيًا لو الموعد اتغيّر أو الحجز اتلغى.
 */
const notificationSchema = new mongoose.Schema({
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    bookingCode: { type: String, trim: true },

    // day-before: قبل الموعد بيوم | hour-before: قبله بساعة
    kind: { type: String, enum: ['day-before', 'hour-before'], required: true },
    // المسافة بين التذكير والموعد بالدقايق (1440 / 60) — بتتغيّر لو المريض أجّل التذكير
    offsetMinutes: { type: Number, required: true, min: 0 },

    appointmentAt: { type: Date, required: true },
    scheduledFor: { type: Date, required: true, index: true },

    doctorName: { type: String, trim: true, default: '' },
    clinicName: { type: String, trim: true, default: '' },

    // pending: مستني | dismissed: المريض حذفه | cancelled: الحجز اتلغى أو الموعد عدّى
    status: { type: String, enum: ['pending', 'dismissed', 'cancelled'], default: 'pending', index: true },
}, { timestamps: true });

notificationSchema.index({ patient: 1, scheduledFor: 1 });
notificationSchema.index({ booking: 1, kind: 1 }, { unique: true });

notificationSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.__v;
        return ret;
    },
});

module.exports = mongoose.model('Notification', notificationSchema);
