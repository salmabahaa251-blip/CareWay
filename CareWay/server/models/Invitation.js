const mongoose = require('mongoose');

/**
 * دعوة من عيادة لدكتور (العكس بتاع طلب الانضمام JoinRequest).
 * العيادة بتبعت الدعوة، والدكتور يقبل (حسابه يتنسب للعيادة) أو يرفض.
 */
const invitationSchema = new mongoose.Schema({
    clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // مفتاح الدعوات الشغالة بس (عشان مايبقاش فيه أكتر من دعوة pending لنفس الدكتور من نفس العيادة)
    activePair: { type: String },

    message: { type: String, trim: true, default: '', maxlength: 500 },
    status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled'], default: 'pending', index: true },
    decidedAt: { type: Date }
}, { timestamps: true });

invitationSchema.index({ activePair: 1 }, { unique: true, partialFilterExpression: { activePair: { $type: 'string' } } });

invitationSchema.pre('save', function() {
    this.activePair = this.status === 'pending' && this.clinic && this.doctor
        ? `${this.clinic}:${this.doctor}`
        : undefined;
});

module.exports = mongoose.model('Invitation', invitationSchema);
