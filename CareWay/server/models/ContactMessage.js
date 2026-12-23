const mongoose = require('mongoose');

// رسائل صفحة "تواصل معنا" — بتتخزن في الداتابيز وتظهر في لوحة الأدمن.
const contactMessageSchema = new mongoose.Schema({
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    message: { type: String, required: true, trim: true },
    // حالة الرسالة عند الأدمن
    status: { type: String, enum: ['new', 'read'], default: 'new', index: true }
}, { timestamps: true });

contactMessageSchema.set('toJSON', {
    transform: (doc, ret) => { delete ret.__v; return ret; }
});

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
