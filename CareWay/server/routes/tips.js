const router = require('express').Router();
const Tip = require('../models/Tip');

// عام: النصائح الصحية المنشورة (صفحة نصائح طبية)
router.get('/', async(req, res) => {
    try {
        const list = await Tip.find({ active: true })
            .select('titleAr titleEn bodyAr bodyEn icon category order')
            .sort({ order: 1, createdAt: 1 })
            .lean();
        res.json({ tips: list });
    } catch (e) {
        console.error('tips:', e.message);
        res.status(500).json({ error: 'تعذّر تحميل النصائح' });
    }
});

module.exports = router;
