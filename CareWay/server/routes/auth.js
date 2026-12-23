const express = require('express');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const upload = require('../middleware/upload');
const { protect } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');

const router = express.Router();

const signToken = (user) =>
    jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES || '7d',
    });

const removeFile = (file) => {
    if (file && file.path) fs.unlink(file.path, () => {});
};

// روابط خرائط جوجل بس: بنقبل رابط maps من جوجل أو رابط مختصر، وغير كده بنرفض برسالة واضحة.
// بترجع '' لو الحقل فاضي، وfalse لو الرابط مش رابط خرائط جوجل.
const MAPS_RE = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;
function cleanMapsUrl(value) {
    const url = String(value == null ? '' : value).trim().slice(0, 500);
    if (!url) return '';
    return MAPS_RE.test(url) ? url : false;
}

// الحقول المرتبطة بالعيادة: صيدلية + معمل تحاليل/أشعة (اختيارية، العيادة بتضيفها من حسابها)
const LINKED_PLACES = [
    { prefix: 'pharmacy', label: 'الصيدلية' },
    { prefix: 'lab', label: 'المعمل' }
];

// حد لمحاولات التسجيل والدخول من نفس الـ IP (ضد السبام وتخمين الباسورد)
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'محاولات دخول كتير. استنى ربع ساعة وجرّب تاني' });
const registerLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, message: 'حسابات كتير من نفس الجهاز. جرّب بعد شوية' });

// POST /api/auth/register  (مريض أو عيادة بس، ومعاهم صورة)
router.post('/register', registerLimit, upload, async(req, res) => {
    const b = req.body;
    try {
        if (!['patient', 'clinic'].includes(b.role)) {
            removeFile(req.file);
            return res.status(400).json({ error: 'التسجيل متاح للمريض والعيادة فقط' });
        }
        if (!req.file) {
            return res.status(400).json({ error: 'الصورة مطلوبة' });
        }
        if (!b.firstName || !b.lastName || !b.email || !b.password) {
            removeFile(req.file);
            return res.status(400).json({ error: 'البيانات الأساسية ناقصة' });
        }
        if (b.password.length < 8) {
            removeFile(req.file);
            return res.status(400).json({ error: 'كلمة المرور لازم 8 أحرف على الأقل' });
        }
        // العيادة هي اللي ليها التخصص، فالتخصص مطلوب في التسجيل
        if (b.role === 'clinic' && (!b.clinicName || !b.address || !b.specialization)) {
            removeFile(req.file);
            return res.status(400).json({ error: 'بيانات العيادة ناقصة: الاسم والتخصص والعنوان مطلوبين' });
        }
        const mapsUrl = b.role === 'clinic' ? cleanMapsUrl(b.mapsUrl) : '';
        if (mapsUrl === false) {
            removeFile(req.file);
            return res.status(400).json({ error: 'رابط الموقع لازم يكون رابط خرائط جوجل (Google Maps)' });
        }

        const exists = await User.findOne({ email: b.email.toLowerCase().trim() });
        if (exists) {
            removeFile(req.file);
            return res.status(409).json({ error: 'البريد الإلكتروني مسجل قبل كده' });
        }

        const data = {
            role: b.role,
            firstName: b.firstName,
            lastName: b.lastName,
            email: b.email,
            password: b.password,
            phone: b.phone,
            image: `/uploads/${req.file.filename}`,
        };
        if (b.role === 'clinic') {
            data.clinicName = b.clinicName;
            data.specialization = b.specialization || '';
            data.address = b.address;
            data.mapsUrl = mapsUrl;
        }

        const user = await User.create(data);
        res.status(201).json({ message: 'تم إنشاء الحساب', user });
    } catch (err) {
        removeFile(req.file);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/auth/login  (مريض / دكتور / عيادة)
router.post('/login', loginLimit, async(req, res) => {
    try {
        const { role, email, password } = req.body || {};
        if (!role || !email || !password) {
            return res.status(400).json({ error: 'البيانات ناقصة' });
        }
        if (!['patient', 'doctor', 'clinic'].includes(role)) {
            return res.status(400).json({ error: 'نوع الحساب غير صحيح' });
        }

        const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
        const ok = user && user.role === role && (await user.matchPassword(password));
        if (!ok) {
            return res.status(401).json({ error: 'البريد أو كلمة المرور أو نوع الحساب غير صحيح' });
        }
        if (user.isActive === false) {
            return res.status(403).json({ error: 'الحساب موقوف، تواصل مع الإدارة' });
        }

        res.json({
            token: signToken(user),
            user,
            mustChangePassword: user.mustChangePassword,
            needsPhoto: user.role === 'doctor' && !user.image,
        });
    } catch (err) {
        console.error('login:', err.message);
        res.status(500).json({ error: 'حصل خطأ في السيرفر' });
    }
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
    res.json({ user: req.user });
});

// PUT /api/auth/me — تعديل البيانات الأساسية (الاسم/التليفون، وللعيادة بيانات العيادة)
router.put('/me', protect, async(req, res) => {
    try {
        const b = req.body || {};
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });

        const text = (v, max) => String(v === undefined || v === null ? '' : v).trim().slice(0, max);

        if (b.firstName !== undefined) {
            const firstName = text(b.firstName, 60);
            if (!firstName) return res.status(400).json({ error: 'الاسم الأول مطلوب' });
            user.firstName = firstName;
        }
        if (b.lastName !== undefined) {
            const lastName = text(b.lastName, 60);
            if (!lastName) return res.status(400).json({ error: 'الاسم الأخير مطلوب' });
            user.lastName = lastName;
        }
        if (b.phone !== undefined) user.phone = text(b.phone, 30);

        if (user.role === 'clinic') {
            if (b.clinicName !== undefined) {
                const clinicName = text(b.clinicName, 120);
                if (!clinicName) return res.status(400).json({ error: 'اسم العيادة مطلوب' });
                user.clinicName = clinicName;
            }
            let specialtyChanged = false;
            if (b.specialization !== undefined) {
                const spec = text(b.specialization, 100);
                if (!spec) return res.status(400).json({ error: 'تخصص العيادة مطلوب' });
                specialtyChanged = spec !== (user.specialization || '');
                user.specialization = spec;
            }
            if (b.address !== undefined) user.address = text(b.address, 200);
            if (b.mapsUrl !== undefined) {
                const maps = cleanMapsUrl(b.mapsUrl);
                if (maps === false) return res.status(400).json({ error: 'رابط الموقع لازم يكون رابط خرائط جوجل (Google Maps)' });
                user.mapsUrl = maps;
            }

            // الصيدلية والمعمل المرتبطين بالعيادة: مكان + تواصل
            for (const place of LINKED_PLACES) {
                const nameKey = place.prefix + 'Name';
                const addressKey = place.prefix + 'Address';
                const phoneKey = place.prefix + 'Phone';
                const mapsKey = place.prefix + 'MapsUrl';
                if (b[nameKey] !== undefined) user[nameKey] = text(b[nameKey], 120);
                if (b[addressKey] !== undefined) user[addressKey] = text(b[addressKey], 200);
                if (b[phoneKey] !== undefined) user[phoneKey] = text(b[phoneKey], 30);
                if (b[mapsKey] !== undefined) {
                    const maps = cleanMapsUrl(b[mapsKey]);
                    if (maps === false) return res.status(400).json({ error: 'رابط موقع ' + place.label + ' لازم يكون رابط خرائط جوجل (Google Maps)' });
                    user[mapsKey] = maps;
                }
            }

            await user.save();

            // تخصص العيادة بيتغير → كل أطباء العيادة بياخدوا نفس التخصص
            if (specialtyChanged) {
                await User.updateMany({ role: 'doctor', clinic: user._id }, { specialization: user.specialization });
            }

            return res.json({ user });
        }

        // رابط الخريطة متاح للدكتور كمان (بيظهر في بروفايله)
        if (user.role === 'doctor' && b.mapsUrl !== undefined) {
            const maps = cleanMapsUrl(b.mapsUrl);
            if (maps === false) return res.status(400).json({ error: 'رابط الموقع لازم يكون رابط خرائط جوجل (Google Maps)' });
            user.mapsUrl = maps;
        }

        await user.save();
        res.json({ user });
    } catch (err) {
        console.error('update profile:', err.message);
        if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors)[0].message });
        res.status(500).json({ error: 'حصل خطأ في السيرفر' });
    }
});

// PUT /api/auth/me/password — تغيير كلمة المرور (بتتحقق من القديمة وبتشفّر الجديدة)
router.put('/me/password', protect, async(req, res) => {
    try {
        const { oldPassword, newPassword } = req.body || {};
        if (!oldPassword || !newPassword) return res.status(400).json({ error: 'البيانات ناقصة' });
        if (String(newPassword).length < 8) return res.status(400).json({ error: 'كلمة المرور الجديدة لازم تكون 8 أحرف على الأقل' });

        const user = await User.findById(req.user._id).select('+password');
        if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
        if (!(await user.matchPassword(String(oldPassword)))) {
            return res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة' });
        }

        user.password = String(newPassword);
        user.mustChangePassword = false;
        await user.save();
        res.json({ message: 'تم تغيير كلمة المرور' });
    } catch (err) {
        console.error('change password:', err.message);
        if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors)[0].message });
        res.status(500).json({ error: 'حصل خطأ في السيرفر' });
    }
});

// PUT /api/auth/me/photo — صورة الحساب (نفس الميدلوير بتاع التسجيل: صورة واحدة حد أقصى 3 ميجا)
router.put('/me/photo', protect, upload, async(req, res) => {
    if (!req.file) return res.status(400).json({ error: 'اختار صورة' });
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            removeFile(req.file);
            return res.status(404).json({ error: 'المستخدم غير موجود' });
        }
        const oldImage = user.image;
        user.image = `/uploads/${req.file.filename}`;
        await user.save();

        // نمسح الصورة القديمة لو كانت مرفوعة عندنا (مش رابط خارجي)
        if (oldImage && oldImage.startsWith('/uploads/')) {
            fs.unlink(path.join(__dirname, '..', oldImage), () => {});
        }
        res.json({ user, image: user.image });
    } catch (err) {
        removeFile(req.file);
        console.error('upload photo:', err.message);
        res.status(500).json({ error: 'حصل خطأ في السيرفر' });
    }
});

module.exports = router;