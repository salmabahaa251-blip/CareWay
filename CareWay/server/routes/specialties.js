const router = require('express').Router();
const Specialty = require('../models/Specialty');
const User = require('../models/User');
const { ensureSeed } = require('../utils/specialties');

// عام: التخصصات المتاحة (للتسجيل وصفحات العيادات وكروت التخصصات في الرئيسية)
// مع عدد العيادات في كل تخصص — الرقم من الداتابيز مش مكتوب في الصفحة.
// التخصص ملك العيادة، والكارت بيعدّ العيادات مش الدكاتره.
router.get('/', async(req, res) => {
    try {
        await ensureSeed();
        const list = await Specialty.find({ active: true })
            .select('value en ar descriptionAr descriptionEn icon order')
            .sort({ order: 1, ar: 1 })
            .lean();

        const counts = await User.aggregate([
            { $match: { role: 'clinic', isActive: { $ne: false }, clinicType: { $nin: ['lab', 'radiology'] }, specialization: { $nin: [null, ''] } } },
            { $group: { _id: '$specialization', n: { $sum: 1 } } }
        ]);
        const byValue = counts.reduce((acc, row) => { acc[row._id] = row.n; return acc; }, {});

        res.json({
            specialties: list.map((s) => ({
                value: s.value,
                en: s.en,
                ar: s.ar,
                descriptionAr: s.descriptionAr || '',
                descriptionEn: s.descriptionEn || '',
                icon: s.icon || 'fa-stethoscope',
                order: s.order,
                clinicsCount: byValue[s.value] || 0
            }))
        });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'تعذّر تحميل التخصصات' });
    }
});

module.exports = router;
