const mongoose = require('mongoose');

/**
 * العيادة. كل عيادة لها صاحب (owner) هو حساب الـ User اللي سجّل بـ role = clinic.
 * الدكاتره بتتربط بالعيادة من خلال Doctor.clinic.
 */
const clinicSchema = new mongoose.Schema({
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true },
    specialization: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    image: { type: String, default: '' }
}, { timestamps: true });

/** ينشئ Clinic من وثيقة User عيادة (بيتجاهل اختلاف أسماء الحقول). */
clinicSchema.statics.fromUser = async function(user) {
    const existing = await this.findOne({ owner: user._id });
    if (existing) return existing;
    return this.create({
        owner: user._id,
        name: user.clinicName || user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'عيادة',
        specialization: user.specialization || '',
        address: user.address || user.clinicAddress || '',
        phone: user.phone || '',
        image: user.image || user.clinicImage || ''
    });
};

module.exports = mongoose.model('Clinic', clinicSchema);