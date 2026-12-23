// ============================================================================
// routes/config.js — إعدادات الفرونت وقت التشغيل
// ----------------------------------------------------------------------------
// GET /config.js  بيرجّع ملف JavaScript صغير فيه عنوان الـ API.
// الفرونت بيقراه من window.CARE_WAY_CONFIG، فمفيش أي عنوان مكتوب جوه الكود،
// ولما تعملي دبلوي مش بتلمسي الفرونت خالص — بتغيّري PUBLIC_BASE_URL في .env
// وتعملي restart للسيرفر.
// ============================================================================
const express = require('express');
const { API_BASE, UPLOADS_BASE, PUBLIC_BASE_URL } = require('../config/app');

const router = express.Router();

router.get('/config.js', (req, res) => {
    const config = {
        apiBase: API_BASE,
        uploadsBase: UPLOADS_BASE,
        siteBase: PUBLIC_BASE_URL || '',
    };

    res.type('application/javascript');
    res.set('Cache-Control', 'no-store, max-age=0');
    res.send('window.CARE_WAY_CONFIG = ' + JSON.stringify(config) + ';\n');
});

// نسخة JSON للفحص السريع بعد الدبلوي: /api/config
router.get('/api/config', (req, res) => {
    res.json({ apiBase: API_BASE, uploadsBase: UPLOADS_BASE, siteBase: PUBLIC_BASE_URL || '' });
});

module.exports = router;
