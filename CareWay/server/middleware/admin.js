// صلاحيات الأدمن: لازم توكن صالح + isAdmin === true (من الداتا بيز مش من التوكن)
// is_admin (snake_case) مقبول برضه لو الحساب اتعدّل بإيد في الداتابيز.
const { protect } = require('./auth');

const requireAdmin = (req, res, next) => {
    const user = req.user;
    const isAdmin = !!user && (user.isAdmin === true || user.is_admin === true);
    if (isAdmin) return next();
    res.status(403).json({ error: 'الصفحة دي للأدمن فقط' });
};

module.exports = [protect, requireAdmin];
