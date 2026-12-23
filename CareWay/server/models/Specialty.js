const mongoose = require('mongoose');

// التخصصات اللي العيادات والدكاتره بيختاروا منها. value = الاسم الإنجليزي (هو اللي بيتخزن في User.specialization)
// الوصف والأيقونة بيتعرضوا في كارت التخصص بالصفحة الرئيسية — يعني الكارت كله من الداتابيز.
const specialtySchema = new mongoose.Schema({
    value: { type: String, required: true, unique: true, trim: true },
    en: { type: String, required: true, trim: true },
    ar: { type: String, required: true, trim: true },
    descriptionAr: { type: String, trim: true, default: '' },
    descriptionEn: { type: String, trim: true, default: '' },
    // كلاس أيقونة Font Awesome (من غير fa-solid)
    icon: { type: String, trim: true, default: 'fa-stethoscope' },
    order: { type: Number, default: 100 },
    active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Specialty', specialtySchema);
