const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    role: {
        type: String,
        enum: ['patient', 'doctor', 'clinic'],
        required: true,
    },

    // بيانات مشتركة
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    password: { type: String, required: true, minlength: 8, select: false },
    phone: { type: String, trim: true },
    image: { type: String }, // مثال: /uploads/abc.jpg

    // العيادة
    clinicName: { type: String, trim: true },
    address: { type: String, trim: true },
    // رابط موقع العيادة على خرائط جوجل (بيظهر في البروفايل العام)
    mapsUrl: { type: String, trim: true, default: '' },

    // العيادة هي اللي ليها التخصص، والدكاترة اللي جواها بياخدوا نفس التخصص.
    specialization: { type: String, trim: true },

    // الصيدلية المرتبطة بالعيادة (اختياري): مكان + تواصل
    pharmacyName: { type: String, trim: true, default: '' },
    pharmacyAddress: { type: String, trim: true, default: '' },
    pharmacyPhone: { type: String, trim: true, default: '' },
    pharmacyMapsUrl: { type: String, trim: true, default: '' },

    // معمل التحاليل / مركز الأشعة المرتبط بالعيادة (اختياري): مكان + تواصل
    labName: { type: String, trim: true, default: '' },
    labAddress: { type: String, trim: true, default: '' },
    labPhone: { type: String, trim: true, default: '' },
    labMapsUrl: { type: String, trim: true, default: '' },

    // الدكتور
    clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // العيادة اللي ضافته
    licenseNumber: { type: String, trim: true },
    experience: { type: Number, min: 0 },
    consultationFee: { type: Number, min: 0 },
    availabilityHours: { type: String, trim: true },
    bio: { type: String, trim: true },
    mustChangePassword: { type: Boolean, default: false },
    schedule: { type: mongoose.Schema.Types.Mixed, default: {} },

    // الإدارة: كله false/true افتراضي، والأدمن بيتعمل بس من scripts/make-admin.js
    isAdmin: { type: Boolean, default: false },
    // نفس الحقل بس بالشكل اللي بيتكتب بيه لو حد عدّل الداتابيز بإيده في Atlas (is_admin).
    // الاتنين شغالين: لو أي واحد فيهم true الحساب أدمن، والـ toJSON بيوحّدهم على isAdmin.
    is_admin: { type: Boolean },
    isActive: { type: Boolean, default: true }, // false = الحساب موقوف

    // التقييم (للعيادة والدكتور)
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
}, { timestamps: true });
// تشفير الباسورد قبل الحفظ
userSchema.pre('save', async function() {
    // توحيد حقل الأدمن: is_admin (تعديل يدوي) → isAdmin
    if (this.is_admin === true) this.isAdmin = true;
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

// هل الحساب أدمن؟ (بيقرا الشكلين)
userSchema.methods.isAdminUser = function() {
    return this.isAdmin === true || this.is_admin === true;
};

userSchema.methods.matchPassword = function(plain) {
    return bcrypt.compare(plain, this.password);
};

// ما نرجّعش الباسورد في أي رد
userSchema.set('toJSON', {
    transform: (doc, ret) => {
        if (ret.is_admin === true) ret.isAdmin = true;
        delete ret.is_admin;
        delete ret.password;
        delete ret.__v;
        return ret;
    },
});

module.exports = mongoose.model('User', userSchema);