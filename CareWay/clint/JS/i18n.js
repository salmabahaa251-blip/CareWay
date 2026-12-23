// ============================================================
// i18n.js — نصوص وأرقام وتواريخ الموقع في مكان واحد
// ------------------------------------------------------------
// قبل كده كان في ٥ نسخ من قاموس التخصصات (cards.js, clinic-profile.js,
// clinic-requests.js, reg.js, main.js) وكل واحدة ناقصة حاجة، فكانت بعض
// التخصصات بتظهر بالإنجليزي في الصفحة العربية. هنا القاموس واحد، وبيتحدّث
// من /api/specialties كمان، فأي تخصص جديد يضيفه الأدمن بيظهر بعنوانه العربي.
//
// الأرقام: أرقام لاتينية (0-9) زي باقي الموقع، بأسماء شهور عربية
// (22 ديسمبر 2026) — عشان الكروت والأسعار والتواريخ تبقى بشكل واحد.
// ============================================================
(function () {
    var CACHE_KEY = 'cw_specialties';

    var FALLBACK_SPEC = {
        'Pediatrics': 'طب الأطفال',
        'General Medicine': 'الطب العام',
        'Internal Medicine': 'الطب الداخلي',
        'Diabetes': 'السكري',
        'Gynecology': 'أمراض النساء',
        'Cardiology': 'أمراض القلب',
        'Dermatology': 'الأمراض الجلدية',
        'Dentistry': 'طب الأسنان'
    };

    var STATUS = {
        pending: { ar: 'قيد المراجعة', en: 'Pending' },
        approved: { ar: 'مقبول', en: 'Approved' },
        accepted: { ar: 'مقبول', en: 'Accepted' },
        rejected: { ar: 'مرفوض', en: 'Rejected' },
        ended: { ar: 'منتهي', en: 'Ended' },
        cancelled: { ar: 'ملغي', en: 'Cancelled' },
        confirmed: { ar: 'مؤكد', en: 'Confirmed' },
        checkedin: { ar: 'تم الحضور', en: 'Checked in' }
    };

    var DAYS = {
        sunday: { ar: 'الأحد', en: 'Sunday' },
        monday: { ar: 'الإثنين', en: 'Monday' },
        tuesday: { ar: 'الثلاثاء', en: 'Tuesday' },
        wednesday: { ar: 'الأربعاء', en: 'Wednesday' },
        thursday: { ar: 'الخميس', en: 'Thursday' },
        friday: { ar: 'الجمعة', en: 'Friday' },
        saturday: { ar: 'السبت', en: 'Saturday' }
    };

    var map = Object.assign({}, FALLBACK_SPEC);

    function isEn() {
        try { return localStorage.getItem('lang') === 'en'; } catch (e) { return false; }
    }

    // نص بلغتين: بيرجّع العربي افتراضيًا والإنجليزي لو اللغة إنجليزي
    function t(ar, en) {
        return isEn() ? (en == null ? ar : en) : ar;
    }

    function readCache() {
        try {
            var raw = localStorage.getItem(CACHE_KEY);
            if (!raw) return;
            JSON.parse(raw).forEach(function (s) {
                if (s && s.value && s.ar) map[s.value] = s.ar;
            });
        } catch (e) { /* كاش قديم — مش مشكلة */ }
    }

    function loadSpecialties() {
        if (!window.DCApi || !window.DCApi.base) return Promise.resolve();
        return window.DCApi.request('/specialties', { auth: false })
            .then(function (data) {
                var list = (data && data.specialties) || [];
                list.forEach(function (s) {
                    if (s && s.value && s.ar) map[s.value] = s.ar;
                });
                try { localStorage.setItem(CACHE_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
                document.dispatchEvent(new CustomEvent('cw:specialties'));
            })
            .catch(function () { /* الشبكة وقعت — بنكمل بالقاموس اللي في الإيد */ });
    }

    // اسم التخصص: لو جاي عربي زي ما هو، ولو إنجليزي بنترجمه
    function spec(value) {
        var v = String(value == null ? '' : value).trim();
        if (!v) return '';
        if (/[\u0600-\u06FF]/.test(v)) return v;
        return map[v] || v;
    }

    // بتحوّل أسماء التخصصات الإنجليزية جوه نص حر (زي نبذة الدكتور) للعربي
    function text(value) {
        var s = String(value == null ? '' : value);
        if (!s || isEn()) return s;
        Object.keys(map).forEach(function (en) {
            if (!en || !map[en]) return;
            var re = new RegExp('(^|[^A-Za-z])' + en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-z])', 'g');
            s = s.replace(re, function (m, a, b) { return a + map[en] + b; });
        });
        return s;
    }

    function statusLabel(status) {
        var key = String(status || '').toLowerCase();
        var item = STATUS[key];
        if (!item) return status || '';
        return isEn() ? item.en : item.ar;
    }

    // ── الأرقام والتواريخ ───────────────────────────────────────
    var LOCALE = 'ar-EG-u-nu-latn';

    function num(value, fallback) {
        var n = Number(value);
        if (!isFinite(n)) return fallback == null ? '0' : fallback;
        try {
            return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }).format(n);
        } catch (e) {
            return String(n);
        }
    }

    function money(value) {
        return num(value) + ' ' + t('جنيه', 'EGP');
    }

    function date(value) {
        if (!value) return '-';
        var d = value instanceof Date ? value : new Date(value);
        if (isNaN(d.getTime())) return '-';
        try {
            return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
        } catch (e) {
            return d.toISOString().slice(0, 10);
        }
    }

    function dateTime(value) {
        if (!value) return '-';
        var d = value instanceof Date ? value : new Date(value);
        if (isNaN(d.getTime())) return '-';
        try {
            return new Intl.DateTimeFormat(LOCALE, {
                day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit'
            }).format(d);
        } catch (e) {
            return date(d);
        }
    }

    // ساعة بصيغة "10:30 ص" من نص "10:30" أو Date
    function time(value) {
        if (!value) return '';
        if (value instanceof Date) {
            return new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' }).format(value);
        }
        var m = String(value).match(/^(\d{1,2}):(\d{2})/);
        if (!m) return String(value);
        var h = Number(m[1]);
        var suffix = h < 12 ? t('ص', 'AM') : t('م', 'PM');
        var h12 = h % 12 === 0 ? 12 : h % 12;
        return h12 + ':' + m[2] + ' ' + suffix;
    }

    // مدى ساعة واحدة: "10:00 ص - 11:30 ص"
    function timeRange(from, to) {
        var a = time(from);
        var b = time(to);
        if (!a) return b;
        if (!b) return a;
        return a + ' - ' + b;
    }

    // اسم اليوم من مفتاح الجدول (sunday → الأحد)
    function day(key) {
        var k = String(key || '').toLowerCase();
        var item = DAYS[k];
        if (!item) return key || '';
        return isEn() ? item.en : item.ar;
    }

    function rating(value) {
        var n = Number(value) || 0;
        return n ? n.toFixed(1) : t('جديد', 'New');
    }

    readCache();

    // ── تبديل اللغة: أي ملف بيرسم محتوى من السيرفر بيسجّل دالة هنا ──────
    // من غير كده الكروت والجداول والقوائم اللي اترسمت بالجافاسكريبت كانت
    // بتفضل بلغة قديمة بعد ما المستخدم يدوس على تبديل اللغة.
    var langListeners = [];

    function onLangChange(fn) {
        if (typeof fn === 'function') langListeners.push(fn);
    }

    document.addEventListener('digital-clinic:language', function(event) {
        var lang = event.detail && event.detail.language === 'en' ? 'en' : 'ar';
        langListeners.forEach(function(fn) {
            try { fn(lang); } catch (e) { /* ملف واحد وقع مش الموقع كله */ }
        });
    });

    window.CWI18n = {
        isEn: isEn,
        t: t,
        spec: spec,
        text: text,
        statusLabel: statusLabel,
        num: num,
        money: money,
        date: date,
        dateTime: dateTime,
        time: time,
        timeRange: timeRange,
        day: day,
        rating: rating,
        loadSpecialties: loadSpecialties,
        onLangChange: onLangChange
    };

    // بنجيب التخصصات مرة واحدة لكل صفحة (بعد ما DCApi يتحمّل)
    function boot() {
        if (window.DCApi) loadSpecialties();
        else setTimeout(boot, 60);
    }
    boot();
})();
