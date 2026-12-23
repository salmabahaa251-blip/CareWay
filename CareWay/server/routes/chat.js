// شات بوت الطوارئ: بيكلّم Gemini من السيرفر عشان الـ API key مايظهرش في الفرونت أبداً.
// .env:  GEMINI_API_KEY=...        (من https://aistudio.google.com/apikey)
//        GEMINI_MODEL=...          (اختياري — الافتراضي gemini-flash-latest)
const router = require('express').Router();

const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM_PROMPT = `أنت "مساعد الطوارئ" في موقع العيادة الرقمية (مصر). دورك مساعدة الناس بإسعافات أولية بسيطة وتوجيههم لو الحالة خطيرة.

القواعد:
- ردّ بلغة المستخدم (عربي مبسّط وودود افتراضياً)، وباختصار: 6 أسطر كحد أقصى، وخطوات مرقّمة قصيرة لو فيه إسعاف أولي.
- لو فيه علامة خطر (ألم في الصدر، ضيق أو صعوبة في التنفس، اختناق، فقدان وعي أو إغماء، نزيف شديد، علامات سكتة دماغية زي ميلان الوجه أو ضعف في طرف أو صعوبة في الكلام، تشنجات، تسمم أو جرعة زيادة، حساسية شديدة، إصابة في الرأس، نزيف أثناء الحمل، أو أفكار لإيذاء النفس) اكتب في أول سطر: "اتصل بالإسعاف 123 فوراً"، وبعدها خطوات بسيطة لحد ما الإسعاف توصل.
- ماتشخّصش حالات، وماتكتبش أدوية أو جرعات، وماتقولش إنك بديل للدكتور.
- لو الحالة مش طارئة، انصح بحجز كشف من الموقع.
- اسأل سؤال توضيحي واحد بس لو لازم.
- لو السؤال مالوش علاقة بالصحة أو الطوارئ، اعتذر بلطف ووجّهه للموضوع.
- لو حد ذكر أفكار لإيذاء نفسه: كن دافئ، شجّعه يتصل بـ 123 ويكلّم شخص قريب منه حالاً.`;

const FALLBACK = 'مقدرتش أرد دلوقتي. لو الحالة طارئة اتصل بالإسعاف 123 فوراً.';

// حد بسيط لعدد الطلبات من نفس الـ IP (حماية للـ key من الاستهلاك)
const hits = new Map();
const LIMIT = 15; // طلب
const WINDOW_MS = 60 * 1000;
setInterval(() => {
    const now = Date.now();
    for (const [ip, h] of hits)
        if (h.reset < now) hits.delete(ip);
}, WINDOW_MS).unref();

function limiter(req, res, next) {
    const now = Date.now();
    const h = hits.get(req.ip) || { count: 0, reset: now + WINDOW_MS };
    if (h.reset < now) {
        h.count = 0;
        h.reset = now + WINDOW_MS;
    }
    h.count++;
    hits.set(req.ip, h);
    if (h.count > LIMIT) return res.status(429).json({ error: 'طلبات كتير، استنى شوية. ولو طارئ اتصل 123' });
    next();
}

// body: { messages: [{ role: 'user' | 'bot', text: '...' }] }
router.post('/', limiter, async(req, res) => {
    if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: 'الشات غير مفعّل على السيرفر' });
    }

    const raw = Array.isArray(req.body.messages) ? req.body.messages.slice(-10) : [];
    const contents = raw
        .filter((m) => m && typeof m.text === 'string' && m.text.trim())
        .map((m) => ({ role: m.role === 'bot' ? 'model' : 'user', parts: [{ text: m.text.trim().slice(0, 1000) }] }));
    while (contents.length && contents[0].role !== 'user') contents.shift();
    if (!contents.length || contents[contents.length - 1].role !== 'user') {
        return res.status(400).json({ error: 'اكتب رسالتك الأول' });
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
        const r = await fetch(ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
            body: JSON.stringify({
                systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
                contents,
                generationConfig: { temperature: 0.4, maxOutputTokens: 2048 }
            }),
            signal: ctrl.signal
        });

        if (!r.ok) {
            console.error('Gemini error', r.status, (await r.text()).slice(0, 500));
            return res.status(502).json({ error: FALLBACK });
        }
        const data = await r.json();
        const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
        const reply = parts.map((p) => p.text || '').join('').trim();
        res.json({ reply: reply || FALLBACK });
    } catch (err) {
        console.error('Chat error:', err.name === 'AbortError' ? 'timeout' : err.message);
        res.status(502).json({ error: FALLBACK });
    } finally {
        clearTimeout(timer);
    }
});

module.exports = router;