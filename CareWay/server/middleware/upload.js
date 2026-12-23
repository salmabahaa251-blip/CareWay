const path = require('path');
const fs = require('fs');
const multer = require('multer');

const uploadDir = path.join(__dirname, '..', 'uploads');
try { fs.mkdirSync(CERT_DIR, { recursive: true }); } catch (e) {}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
});

const allowed = ['.jpg', '.jpeg', '.png', '.webp'];

const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype.startsWith('image/') && allowed.includes(ext)) {
        return cb(null, true);
    }
    cb(new Error('الملف لازم يكون صورة (jpg, png, webp)'));
};

// صورة واحدة، حد أقصى 3 ميجا، اسم الحقل: image
module.exports = multer({
    storage,
    fileFilter,
    limits: { fileSize: 3 * 1024 * 1024 },
}).single('image');