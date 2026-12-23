const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * الدكتور بيقدّم طلب انضمام لعيادة من صفحة العيادة (status = pending).
 * صاحب العيادة يوافق (approved) أو يرفض (rejected).
 * الدكتور مايقدرش يسجّل دخول إلا لو status = approved، وبعدها يضيف مواعيده (schedule).
 */
const doctorSchema = new mongoose.Schema({
    clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic', required: true, index: true },
    customId: { type: Number, unique: true },

    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true, default: '' },

    specialization: { type: String, trim: true, default: '' },
    experienceYears: { type: Number, default: 1, min: 0 },
    bio: { type: String, trim: true, default: '' },
    image: { type: String, default: '' },

    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    rejectionReason: { type: String, default: '' },
    decidedAt: { type: Date },

    consultationFee: { type: Number, default: 0, min: 0 },
    // { sunday: ["09:00","10:30"], monday: [...] }
    schedule: { type: mongoose.Schema.Types.Mixed, default: {} },

    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 }
}, { timestamps: true, minimize: false });

doctorSchema.pre('validate', async function(next) {
    if (this.customId) return next();
    for (let i = 0; i < 10; i++) {
        const id = Math.floor(100000 + Math.random() * 900000);
        if (!(await this.constructor.exists({ customId: id }))) {
            this.customId = id;
            return next();
        }
    }
    next(new Error('Could not generate customId'));
});

doctorSchema.methods.setPassword = async function(plain) {
    this.passwordHash = await bcrypt.hash(plain, 10);
};
doctorSchema.methods.checkPassword = function(plain) {
    return bcrypt.compare(plain, this.passwordHash);
};

/** الشكل اللي بيروح للفرونت (من غير الباسورد). */
doctorSchema.methods.toPublic = function() {
    const o = this.toObject();
    delete o.passwordHash;
    delete o.__v;
    return o;
};

/** نفس شكل user اللي profile.js بيستخدمه بعد تسجيل الدخول. */
doctorSchema.methods.toSessionUser = function() {
    const [firstName, ...rest] = this.name.split(' ');
    return {
        id: this._id,
        customId: this.customId,
        userType: 'doctor',
        role: 'doctor',
        firstName,
        lastName: rest.join(' '),
        email: this.email,
        phone: this.phone,
        specialization: this.specialization,
        clinicId: this.clinic,
        profilePicture: this.image,
        consultationFee: this.consultationFee,
        schedule: this.schedule,
        rating: this.rating
    };
};

module.exports = mongoose.model('Doctor', doctorSchema);
module.exports.DAYS = DAYS;