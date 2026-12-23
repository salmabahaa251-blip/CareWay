// ============================================================================
// middleware/rateLimit.js — حد بسيط لعدد الطلبات من نفس الـ IP
// ----------------------------------------------------------------------------
// بيحمي تسجيل الدخول والتسجيل من محاولات متكررة (تخمين باسورد / سبام حسابات).
// في الذاكرة، فلو شغّلت أكتر من نسخة من السيرفر كل نسخة عندها عدّادها — كفاية
// لمشروع بالحجم ده. لو كبر، اتحوّل لـ Redis.
// ============================================================================
function rateLimit({ windowMs = 60 * 1000, max = 10, message = 'طلبات كتير، استنى شوية وجرّب تاني' } = {}) {
    const hits = new Map();

    const cleanup = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of hits) if (entry.reset < now) hits.delete(key);
    }, windowMs);
    if (cleanup.unref) cleanup.unref();

    return function limiter(req, res, next) {
        const key = req.ip || req.connection.remoteAddress || 'unknown';
        const now = Date.now();
        const entry = hits.get(key) || { count: 0, reset: now + windowMs };
        if (entry.reset < now) {
            entry.count = 0;
            entry.reset = now + windowMs;
        }
        entry.count += 1;
        hits.set(key, entry);

        if (entry.count > max) {
            res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
            return res.status(429).json({ error: message });
        }
        next();
    };
}

module.exports = rateLimit;
