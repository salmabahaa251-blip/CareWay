// الهوم: سلايدر الجهات المسجلة (عيادات + معامل + مراكز أشعة) من /api/clinics.
// الضغط على الكارد بيفتح ملف الجهة. السلايدر نفسه في JS/carousel.js.
(function() {
    var API = window.DCApi.origin();
    var tries = 0;
    var state = { list: [], carousel: null };

    function t(ar, en) { return localStorage.getItem('lang') === 'en' ? en : ar; }
    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function render(host, empty) {
        if (!state.list.length) {
            host.innerHTML = '';
            empty.classList.remove('d-none');
            if (state.carousel) state.carousel.refresh();
            return;
        }
        empty.classList.add('d-none');
        host.innerHTML = state.list.map(function(c) {
            return '<div class="cw-carousel__item">' + window.DCCards.clinicCard(c) + '</div>';
        }).join('');
        if (!state.carousel && window.CWCarousel) {
            state.carousel = window.CWCarousel.create({
                carousel: document.getElementById('homeClinicsCarousel'),
                viewport: document.getElementById('homeClinicsViewport'),
                track: host,
                prev: document.getElementById('homeClinicsPrev'),
                next: document.getElementById('homeClinicsNext'),
                dots: document.getElementById('homeClinicsDots')
            });
        }
        if (state.carousel) state.carousel.refresh();
    }

    async function load() {
        var host = document.getElementById('homeClinics');
        var empty = document.getElementById('homeClinicsEmpty');
        if (!host || !empty) return false;
        if (!window.DCCards || !window.CWCarousel) return false;

        host.innerHTML = '<p class="text-muted text-center py-4 w-100">' + esc(t('جاري تحميل الجهات...', 'Loading providers...')) + '</p>';
        try {
            var res = await fetch(API + '/api/clinics');
            if (!res.ok) throw new Error('bad status');
            var data = await res.json();
            state.list = data.clinics || [];
            render(host, empty);
        } catch (e) {
            state.list = [];
            host.innerHTML = '<p class="text-danger text-center py-4 w-100">' +
                esc(t('تعذّر تحميل الجهات. تأكد إن السيرفر شغال.', 'Could not load providers. Make sure the server is running.')) + '</p>';
        }
        return true;
    }

    (function wait() {
        if (load()) return;
        if (++tries < 100) setTimeout(wait, 50);
    })();

    // تبديل اللغة: الكروت بتترسم من جديد باللغة الجديدة
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() {
            var host = document.getElementById('homeClinics');
            var empty = document.getElementById('homeClinicsEmpty');
            if (!host || !empty || !state.list.length) return;
            render(host, empty);
            if (state.carousel) state.carousel.reset();
        });
    }
})();
