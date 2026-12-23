const mongoose = require('mongoose');

/**
 * تقييم ومراجعة من مريض.
 * - التقييم على الدكتور (doctor) وبيتحدّث متوسط تقييمه في User.rating.
 * - والتقييم على الجهة (provider = عيادة/معمل/مركز أشعة) وبيتحدّث متوسط تقييم الجهة.
 */
const reviewSchema = new mongoose.Schema({
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    patientName: { type: String, trim: true, default: '' },

    // الجهة اللي التقييم عليها (عيادة / معمل تحاليل / مركز أشعة)
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // الدكتور (اختياري — لو التقييم على دكتور جوه العيادة)
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },

    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 3, maxlength: 500 },

    // كود الحجز لو المريض كتبه — بنعلّم التقييم إنه من حجز حقيقي
    bookingCode: { type: String, trim: true, uppercase: true, default: '' },
    verified: { type: Boolean, default: false },
}, { timestamps: true });

// مريض واحد: تقييم واحد لكل دكتور، وتقييم واحد لكل جهة
reviewSchema.index(
    { patient: 1, doctor: 1 },
    { unique: true, partialFilterExpression: { doctor: { $type: 'objectId' } } }
);
reviewSchema.index(
    { patient: 1, provider: 1, doctor: 1 },
    { unique: true, name: 'one_review_per_patient_provider', partialFilterExpression: { doctor: null } }
);

reviewSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.__v;
        return ret;
    },
});

module.exports = mongoose.model('Review', reviewSchema);
