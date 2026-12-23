// صفحة "عن الموقع": الأرقام والعيادات كلها من الداتابيز.
//   /api/public/stats  → عدد الدكاتره والعيادات والمرضى والحجوزات
//   /api/specialties   → عدد التخصصات
//   /api/clinics       → العيادات المسجلة اللي بتظهر في شريط "عيادات على المنصة"
// مفيش رقم ولا اسم عيادة مكتوب في الصفحة.
(function() {
    var API = window.DCApi.base();
    var tries = 0;

    function isEn() { return localStorage.getItem('lang') === 'en'; }
    function t(ar, en) { return isEn() ? en : ar; }
    function num(v) { return window.CWI18n ? CWI18n.num(v) : String(v == null ? 0 : v); }
    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function setText(id, value) {
        var el = document.getElementById(id);
        if (el) el.textContent = num(value || 0);
    }

    async function loadStats() {
        try {
            var res = await fetch(API + '/public/stats');
            if (!res.ok) throw new Error('bad status');
            var d = await res.json();
            setText('aboutDoctors', d.doctors);
            setText('aboutProvidersStat', d.providers);
            setText('aboutPatients', d.patients);
            setText('aboutBookings', d.bookings);
            setText('aboutClinics', d.clinics);
        } catch (e) {
            /* الأرقام بتفضل صفر لو السيرفر مش شغال */
        }
    }

    async function loadSpecialtyCount() {
        try {
            var res = await fetch(API + '/specialties');
            if (!res.ok) throw new Error('bad status');
            var d = await res.json();
            setText('aboutSpecialties', (d.specialties || []).length);
        } catch (e) { /* skip */ }
    }

    async function loadProviders() {
        var host = document.getElementById('aboutProviders');
        var empty = document.getElementById('aboutProvidersEmpty');
        if (!host) return;
        try {
            var res = await fetch(API + '/clinics');
            if (!res.ok) throw new Error('bad status');
            var data = await res.json();
            var list = (data.clinics || []).slice(0, 6);
            if (!list.length) {
                host.innerHTML = '';
                if (empty) empty.classList.remove('d-none');
                return;
            }
            if (empty) empty.classList.add('d-none');
            host.innerHTML = list.map(function(c) {
                var spec = window.CWI18n ? CWI18n.spec(c.specialization) : (c.specialization || '');
                return '<div class="col-6 col-md-4 col-lg-2">' +
                    '<a class="ah-partner-card p-3 shadow-sm rounded bg-white d-block text-decoration-none h-100" href="/HTML/clinic-profile.html?id=' + encodeURIComponent(c._id) + '">' +
                    '<i class="fas fa-house-medical text-primary fs-1 mb-2" aria-hidden="true"></i>' +
                    '<p class="mb-1 fw-semibold">' + esc(c.name) + '</p>' +
                    '<span class="small text-muted">' + esc(spec) + '</span>' +
                    '</a></div>';
            }).join('');
        } catch (e) {
            host.innerHTML = '<p class="text-muted">' + esc(t('تعذّر تحميل العيادات. تأكد إن السيرفر شغال.', 'Could not load clinics. Make sure the server is running.')) + '</p>';
        }
    }

    function start() {
        if (!document.getElementById('aboutProviders') && !document.getElementById('aboutDoctors')) return false;
        void loadStats();
        void loadSpecialtyCount();
        void loadProviders();
        return true;
    }

    // تغيير اللغة: نعيد تحميل الأرقام والكروت
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() { void start(); });
    }

    (function wait() {
        if (start()) return;
        if (++tries < 100) setTimeout(wait, 50);
    })();
})();
