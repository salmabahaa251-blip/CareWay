// كروت التخصصات في الصفحة الرئيسية: الاسم والوصف والأيقونة وعدد العيادات كلهم من
// /api/specialties (داتابيز) — مفيش قايمة ولا صور مكتوبة في الصفحة.
// التخصص ملك العيادة (مش الدكتور)، فالكارت بيعرض عدد العيادات في التخصص ده.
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

    function cardFor(s) {
        var name = isEn() ? (s.en || s.ar) : (s.ar || s.en);
        var desc = isEn() ? (s.descriptionEn || s.descriptionAr) : (s.descriptionAr || s.descriptionEn);
        var icon = s.icon || 'fa-stethoscope';
        var count = Number(s.clinicsCount) || 0;
        return '<div class="col-12 col-sm-6 col-lg-3">' +
            '<article class="card HOVER h-100 shadow-sm border-0 text-center">' +
            '<div class="card-body d-flex flex-column">' +
            '<div class="sp-icon bg-textteal text-white rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center" style="width:56px;height:56px">' +
            '<i class="fa-solid ' + esc(icon) + ' fa-lg" aria-hidden="true"></i></div>' +
            '<h3 class="h6 fw-bold mb-2">' + esc(name) + '</h3>' +
            (desc ? '<p class="text-muted small mb-3">' + esc(desc) + '</p>' : '<p class="text-muted small mb-3"></p>') +
            '<p class="sp-count mb-3">' + esc(t('عدد العيادات: ', 'Clinics: ')) + esc(num(count)) + '</p>' +
            '<button type="button" class="btn btn-primary view-clinics-btn mt-auto" data-specialty="' + esc(s.value) + '"' +
            ' data-en="View clinics" data-ar="عرض العيادات">' + esc(t('عرض العيادات', 'View clinics')) + '</button>' +
            '</div></article></div>';
    }

    async function load() {
        var host = document.getElementById('homeSpecialties');
        var empty = document.getElementById('homeSpecialtiesEmpty');
        if (!host) return false;
        try {
            var res = await fetch(API + '/specialties');
            if (!res.ok) throw new Error('bad status');
            var data = await res.json();
            var list = data.specialties || [];
            if (!list.length) {
                host.innerHTML = '';
                if (empty) empty.classList.remove('d-none');
                return true;
            }
            if (empty) empty.classList.add('d-none');
            host.innerHTML = list.map(cardFor).join('');
            document.dispatchEvent(new CustomEvent('digital-clinic:specialties-ready'));
        } catch (e) {
            host.innerHTML = '<p class="text-muted">' +
                esc(t('تعذّر تحميل التخصصات. تأكد إن السيرفر شغال.', 'Could not load specialties. Make sure the server is running.')) + '</p>';
        }
        return true;
    }

    // تغيير اللغة: نعيد رسم اللي جاي من السيرفر
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() { void load(); });
    }

    (function wait() {
        if (load()) return;
        if (++tries < 100) setTimeout(wait, 50);
    })();
})();
