// صفحة "نصائح طبية": النصائح بتتجاب من /api/tips (داتابيز) وبتتقسم على التصنيفات
// (نصائح يومية / تغذية / صحة نفسية). مفيش نص مكتوب في الصفحة.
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

    var GROUPS = [
        { key: 'daily', host: 'tipsDaily', empty: 'tipsDailyEmpty', count: 'tipsDailyCount' },
        { key: 'nutrition', host: 'tipsNutrition', empty: 'tipsNutritionEmpty', count: 'tipsNutritionCount' },
        { key: 'mental', host: 'tipsMental', empty: 'tipsMentalEmpty', count: 'tipsMentalCount' }
    ];

    function cardFor(tip) {
        var title = isEn() ? (tip.titleEn || tip.titleAr) : (tip.titleAr || tip.titleEn);
        var body = isEn() ? (tip.bodyEn || tip.bodyAr) : (tip.bodyAr || tip.bodyEn);
        return '<div class="col-12 col-md-6 col-lg-4">' +
            '<article class="ba-tip-card card h-100">' +
            '<h3 class="h6"><i class="fa-solid ' + esc(tip.icon || 'fa-heart-pulse') + ' fa-xl" aria-hidden="true"></i> ' +
            '<span>' + esc(title) + '</span></h3>' +
            '<p class="mb-0">' + esc(body) + '</p>' +
            '</article></div>';
    }

    async function load() {
        if (!document.getElementById('tipsDaily')) return false;
        try {
            var res = await fetch(API + '/tips');
            if (!res.ok) throw new Error('bad status');
            var data = await res.json();
            var tips = data.tips || [];
            GROUPS.forEach(function(g) {
                var host = document.getElementById(g.host);
                var empty = document.getElementById(g.empty);
                var count = document.getElementById(g.count);
                if (!host) return;
                var list = tips.filter(function(tip) { return (tip.category || 'daily') === g.key; });
                host.innerHTML = list.map(cardFor).join('');
                if (empty) empty.classList.toggle('d-none', list.length > 0);
                if (count) {
                    count.textContent = list.length
                        ? (isEn() ? list.length + (list.length === 1 ? ' tip' : ' tips') : num(list.length) + ' نصيحة')
                        : '';
                }
            });
        } catch (e) {
            GROUPS.forEach(function(g) {
                var host = document.getElementById(g.host);
                if (host) host.innerHTML = '<p class="text-muted">' +
                    esc(t('تعذّر تحميل النصائح. تأكد إن السيرفر شغال.', 'Could not load tips. Make sure the server is running.')) + '</p>';
            });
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
