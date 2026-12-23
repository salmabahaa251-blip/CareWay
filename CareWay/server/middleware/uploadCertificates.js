// رفع شهادات الدكتور (صور أو PDF). بنفس أسلوب upload.js بتاعك بس:
//  - بتتحفظ في backend/private/certificates (مش في /uploads) عشان مايبقاش ليها لينك عام،
//    والعيادة بس هي اللي تقدر تفتحها من خلال route محمي.
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const CERT_DIR = path.join(__dirname, '..', 'private', 'certificates');
try { fs.mkdirSync(CERT_DIR, { recursive: true }); } catch (e) {}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, CERT_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
});

const allowed = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.pdf': 'application/pdf'
};

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed[ext] && file.mimetype === allowed[ext]) return cb(null, true);
    cb(new Error('الشهادة لازم تكون صورة (jpg, png, webp) أو PDF'));
};

// حقل الملفات: certificates — حد أقصى 5 ملفات، كل واحد 5 ميجا
const parser = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 5 },
}).array('certificates', 5);

// بيرجّع JSON لو فيه خطأ في الرفع
module.exports = (req, res, next) => parser(req, res, (err) => {
    if (!err) return next();
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'الشهادة أكبر من 5 ميجا' :
        err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE' ? 'الحد الأقصى 5 شهادات' :
        err.message;
    res.status(400).json({ error: msg });
});

module.exports.CERT_DIR = CERT_DIR;