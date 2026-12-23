const jwt = require('jsonwebtoken');
const User = require('../models/User');

// يتأكد إن المستخدم مسجل دخول (توكن صالح)
exports.protect = async(req, res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.split(' ')[1] : null;

    if (!token) return res.status(401).json({ error: 'لازم تسجل الدخول الأول' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        if (!user) return res.status(401).json({ error: 'المستخدم غير موجود' });
        if (user.isActive === false) return res.status(403).json({ error: 'الحساب موقوف، تواصل مع الإدارة' });
        // توافق: لو الحساب متعدّل يدويًا في الداتابيز بـ is_admin بدل isAdmin
        if (user.is_admin === true) user.isAdmin = true;
        req.user = user;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'الجلسة منتهية، سجّل الدخول من جديد' });
    }
};

// يسمح بأدوار معينة بس (patient / doctor / clinic)
exports.authorize = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'مش مسموحلك بالعملية دي' });
    }
    next();
};