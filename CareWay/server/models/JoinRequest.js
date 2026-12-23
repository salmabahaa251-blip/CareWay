const mongoose = require('mongoose');

/**
 * طلب انضمام: مريض مسجّل دخول بيقدّم لعيادة كدكتور (فورم + شهادات).
 * صاحب العيادة يوافق (approved) فحساب المريض يتحول لدكتور تابع للعيادة،
 * أو يرفض (rejected) فيفضل مريض عادي.
 */
const joinRequestSchema = new mongoose.Schema({
    clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    specialization: { type: String, trim: true, required: true },
    jobTitle: { type: String, trim: true, default: '' },
    experienceYears: { type: Number, default: 1, min: 0 },
    licenseNumber: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, default: '' },

    // الملفات متخزنة في server/private/certificates (مش لينك عام)
    certificates: [{
        file: { type: String, required: true },
        originalName: { type: String, default: '' },
        mimetype: { type: String, default: '' },
        _id: false
    }],

    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    rejectionReason: { type: String, default: '' },
    decidedAt: { type: Date }
}, { timestamps: true });

// الشخص الواحد ماينفعش يبقى عنده أكتر من طلب قيد المراجعة
joinRequestSchema.index({ applicant: 1 }, { unique: true, partialFilterExpression: { status: 'pending' } });

module.exports = mongoose.model('JoinRequest', joinRequestSchema);
