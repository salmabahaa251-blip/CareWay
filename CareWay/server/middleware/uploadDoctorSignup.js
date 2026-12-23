// رفع ملفات تسجيل الدكتور في طلب واحد:
//  - image         : صورته الشخصية → uploads (عام، زي باقي الصور)
//  - certificates  : شهاداته (حد أقصى 5) → private/certificates (العيادة بس تفتحها)
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { CERT_DIR } = require('./uploadCertificates');

const IMG_DIR = path.join(__dirname, '..', 'uploads');
try { fs.mkdirSync(IMG_DIR, { recursive: true }); } catch (e) {}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, file.fieldname === 'image' ? IMG_DIR : CERT_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
});

const IMG_EXT = { '.jpg': 1, '.jpeg': 1, '.png': 1, '.webp': 1 };
const CERT_EXT = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf' };

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.fieldname === 'image') {
        if (IMG_EXT[ext] && file.mimetype.startsWith('image/')) return cb(null, true);
        return cb(new Error('الصورة الشخصية لازم تكون jpg أو png أو webp'));
    }
    if (file.fieldname === 'certificates') {
        if (CERT_EXT[ext] && file.mimetype === CERT_EXT[ext]) return cb(null, true);
        return cb(new Error('الشهادة لازم تكون صورة (jpg, png, webp) أو PDF'));
    }
    cb(new Error('حقل ملفات غير متوقع'));
};

const parser = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 6 },
}).fields([{ name: 'image', maxCount: 1 }, { name: 'certificates', maxCount: 5 }]);

module.exports = (req, res, next) => parser(req, res, (err) => {
    if (!err) return next();
    // نمسح أي ملف اترفع قبل الخطأ
    Object.values(req.files || {}).flat().forEach((f) => fs.unlink(f.path, () => {}));
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'أحد الملفات أكبر من 5 ميجا' :
        err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE' ? 'الحد الأقصى 5 شهادات وصورة واحدة' :
        err.message;
    res.status(400).json({ error: msg });
});