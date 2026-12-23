const mongoose = require('mongoose');
const crypto = require('crypto');

// حروف من غير اللي بتتشابه (0/O و 1/I/L) — 32 حرف بالظبط فمفيش انحياز في الاختيار
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 حرف (من غير I و O) فمفيش انحياز في الاختيار

function randomChars(n) {
    const bytes = crypto.randomBytes(n);
    let out = '';
    for (let i = 0; i < n; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
    return out;
}

const bookingSchema = new mongoose.Schema({
    // كود الحجز اللي بيتحط في الـ QR — عشوائي ومش متوقَّع (DC-XXXXXXXX-XXXX)
    code: { type: String, required: true, unique: true, index: true },

    // المريض (صاحب الحساب اللي عمل الحجز)
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    patientName: { type: String, trim: true },
    patientEmail: { type: String, trim: true, lowercase: true },
    patientPhone: { type: String, trim: true },

    // رقم الحجز عند العميل (Date.now()) — بنستخدمه لربط حجز الـ localStorage بحجز السيرفر
    localId: { type: Number },

    // الدكتور: الأرقام جاية من dr.js (قديمة) فبنخزنها نص + الاسم، ولو بقى عندك دكتور حقيقي في Mongo حط doctorRef
    doctorId: { type: String, trim: true },
    doctorName: { type: String, trim: true },
    doctorRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    clinicId: { type: String, trim: true },
    clinicName: { type: String, trim: true },
    clinicRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // الموعد: تاريخ YYYY-MM-DD + وقت HH:MM.
    // bookingDay فاضل للتجربة القديمة (اسم اليوم) لكن كل الحجوزات الجديدة بتتخزن بتاريخ.
    appointmentDate: { type: String, trim: true, index: true },
    bookingDay: { type: String, trim: true },
    bookingTime: { type: String, trim: true },
    // الموعد كـ Date (تاريخ + وقت) — منه بيتحسب وقت التذكيرات
    appointmentAt: { type: Date, index: true },

    // مفتاح الميعاد اللي بيمنع الحجز المزدوج: الجهة|التاريخ|الوقت
    // (فهرس unique تحت) — حجز واحد بس لكل ميعاد عند نفس الدكتور/الجهة.
    slotKey: { type: String, trim: true },

    notes: { type: String, trim: true },

    amountPaid: { type: Number, default: 0, min: 0 },
    isFollowUp: { type: Boolean, default: false },

    status: { type: String, enum: ['Confirmed', 'CheckedIn', 'Cancelled'], default: 'Confirmed', index: true },
    checkedInAt: { type: Date },
    checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// نفس الحجز المحلي ما يتسجلش مرتين لنفس المريض
bookingSchema.index({ patient: 1, localId: 1 }, { unique: true, partialFilterExpression: { localId: { $type: 'number' } } });

// ── منع الحجز المزدوج على مستوى الداتابيز ───────────────────────────────
// ميعاد واحد لكل (دكتور/جهة + تاريخ + وقت) طالما الحجز مؤكد أو حاضر.
// الحجز الملغي بيخرج من الفهرس، فالميعاد بيرجع متاح تاني لوحده.
bookingSchema.index(
    { slotKey: 1 },
    {
        unique: true,
        name: 'one_active_booking_per_slot',
        partialFilterExpression: {
            slotKey: { $type: 'string' },
            status: { $in: ['Confirmed', 'CheckedIn'] },
        },
    }
);

// مفتاح الميعاد: لو الحجز على دكتور بنستخدم الدكتور، ولو جهة من غير دكاترة (معمل/أشعة) بنستخدم الجهة
bookingSchema.statics.slotKeyFor = function({ doctorRef, doctorId, clinicRef, clinicId, appointmentDate, bookingTime }) {
    const provider = doctorRef || doctorId || clinicRef || clinicId;
    if (!provider || !appointmentDate || !bookingTime) return undefined;
    return `${String(provider)}|${appointmentDate}|${bookingTime}`;
};

// تاريخ + وقت → Date (بتوقيت السيرفر، وهو نفس توقيت المستخدم هنا)
bookingSchema.statics.appointmentDateOf = function(date, time) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return null;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time || ''))) return null;
    const d = new Date(`${date}T${time}:00`);
    return Number.isNaN(d.getTime()) ? null : d;
};

bookingSchema.statics.generateCode = function() {
    return `DC-${randomChars(8)}-${randomChars(4)}`;
};

bookingSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.__v;
        return ret;
    },
});

module.exports = mongoose.model('Booking', bookingSchema);
