const mongoose = require('mongoose');

// نصائح صحية عامة تظهر في صفحة "نصائح صحية" — المحتوى في الداتابيز مش مكتوب في الصفحة.
const tipSchema = new mongoose.Schema({
    titleAr: { type: String, required: true, trim: true },
    titleEn: { type: String, required: true, trim: true },
    bodyAr: { type: String, required: true, trim: true },
    bodyEn: { type: String, required: true, trim: true },
    // كلاس أيقونة Font Awesome (من غير fa-solid)
    icon: { type: String, trim: true, default: 'fa-heart-pulse' },
    // daily = نصائح يومية، nutrition = تغذية، mental = صحة نفسية
    category: { type: String, enum: ['daily', 'nutrition', 'mental'], default: 'daily', index: true },
    order: { type: Number, default: 100 },
    active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Tip', tipSchema);
