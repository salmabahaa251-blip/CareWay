// ============================================================
// api.js — عنوان السيرفر + طلبات العيادات والأطباء المشتركة
// الأطباء والعيادات بتتجاب من الـ API (MongoDB) — مفيش كتالوج ثابت هنا.
// ============================================================
window.DCApi = (function() {
    // العنوان كله جاي من /config.js اللي السيرفر بيطلّعه (window.CARE_WAY_CONFIG).
    // مفيش أي بورت أو دومين مكتوب هنا، عشان الدبلوي يبقى تغيير إعداد على السيرفر بس.
    // للتجربة السريعة: localStorage.setItem('apiBase', 'http://192.168.1.5:5000/api')
    function config() {
        return window.CARE_WAY_CONFIG || {};
    }

    function base() {
        var custom = localStorage.getItem('apiBase');
        if (custom) return String(custom).replace(/\/+$/, '');
        var fromServer = config().apiBase;
        if (fromServer) return String(fromServer).replace(/\/+$/, '');
        if (location.protocol === 'file:') return 'http://localhost:5000/api';
        return '/api'; // نفس الدومين
    }

    // أصل السيرفر بدون /api (لصور /uploads مثلاً)
    function origin() {
        var b = base();
        if (/^https?:\/\//i.test(b)) return b.replace(/\/api$/, '');
        if (location.protocol === 'file:') return 'http://localhost:5000';
        return location.origin; // نفس الدومين
    }

    function isEn() {
        return localStorage.getItem('lang') === 'en';
    }

    function t(ar, en) {
        return isEn() ? en : ar;
    }

    // رابط الصورة: الروابط الخارجية والـ data تفضل زي ما هي، والمسار النسبي بياخد أصل السيرفر
    function imageUrl(src) {
        if (!src) return '';
        return /^(https?:|data:|blob:)/i.test(src) ? src : origin() + src;
    }

    async function request(path, options) {
        var opts = options || {};
        var headers = Object.assign({}, opts.headers || {});
        var body = opts.body;
        if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';

        var token = localStorage.getItem('token');
        if (token && opts.auth !== false) headers.Authorization = 'Bearer ' + token;

        var res;
        try {
            res = await fetch(base() + path, {
                method: opts.method || 'GET',
                headers: headers,
                body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined
            });
        } catch (e) {
            var netErr = new Error(t('تعذّر الاتصال بالسيرفر', 'Could not reach the server'));
            netErr.network = true;
            throw netErr;
        }

        var data = {};
        try { data = await res.json(); } catch (e) { /* رد فاضي */ }

        if (!res.ok) {
            var err = new Error(data.error || data.message || t('حصل خطأ في السيرفر', 'Server error'));
            err.status = res.status;
            err.data = data;
            throw err;
        }
        return data;
    }

    // العيادات المسجلة (عام)
    function clinics() {
        return request('/clinics', { auth: false }).then(function(d) { return d.clinics || []; });
    }

    // عيادة واحدة + أطباؤها (عام)
    function clinic(id) {
        return request('/clinics/' + encodeURIComponent(id), { auth: false });
    }

    // الأطباء (عام). q: { clinic: '<id>', specialization: '<name>' }
    function doctors(q) {
        var params = [];
        if (q && q.clinic) params.push('clinic=' + encodeURIComponent(q.clinic));
        if (q && q.specialization) params.push('specialization=' + encodeURIComponent(q.specialization));
        var qs = params.length ? '?' + params.join('&') : '';
        return request('/doctors' + qs, { auth: false }).then(function(d) { return d.doctors || []; });
    }

    // دكتور واحد (بروفايله العام)
    function doctor(id) {
        return request('/doctors/' + encodeURIComponent(id), { auth: false }).then(function(d) { return d.doctor; });
    }

    return {
        base: base,
        origin: origin,
        request: request,
        clinics: clinics,
        clinic: clinic,
        doctors: doctors,
        doctor: doctor,
        imageUrl: imageUrl,
        isEn: isEn,
        t: t
    };
})();

// ============================================================
// CWAccess — مين صاحب الحساب الحالي وإيه اللي مسموحله
// ------------------------------------------------------------
// الحجز للمرضى بس: الدكتور والعيادة مايحجزوش. الأزرار اللي بتودّي
// لصفحة الحجز بتتبني من هنا، والسيرفر بيرفض الطلب نفسه كمان (403)،
// فإخفاء الزرار لوحده مش الحماية.
// ============================================================
window.CWAccess = (function() {
    function user() {
        try {
            return JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null');
        } catch (e) {
            return null;
        }
    }

    function role() {
        var u = user();
        return u ? (u.userType || u.role || '') : '';
    }

    function isAdmin() {
        var u = user();
        return !!(u && u.isAdmin === true);
    }

    // الزائر (من غير حساب) بيشوف زرار الحجز وبيتحول لتسجيل الدخول،
    // المريض بيحجز، والدكتور/العيادة/الأدمن لأ.
    function canBook() {
        var r = role();
        if (!r) return true;
        if (isAdmin()) return false;
        return r === 'patient';
    }

    function isPatient() {
        return role() === 'patient';
    }

    return { user: user, role: role, isAdmin: isAdmin, isPatient: isPatient, canBook: canBook };
})();
