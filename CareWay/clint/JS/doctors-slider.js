// ============================================================
// doctors-slider.js — سلايدر "دكاترة نرشحهم لك" (صفحة عن الموقع)
// الأطباء من GET /api/doctors، والسلايدر نفسه من JS/carousel.js (نفس سلايدر الرئيسية).
// ============================================================
(function() {
    var tries = 0;
    var state = { doctors: [], carousel: null };

    function t(ar, en) { return localStorage.getItem('lang') === 'en' ? en : ar; }
    function esc(v) { return window.DCCards ? window.DCCards.esc(v) : String(v == null ? '' : v); }

    function cardFor(doc) {
        var profileHref = '/HTML/doctor-profile.html?id=' + encodeURIComponent(doc._id);
        var bookHref = 'booking.html?clinic=' + encodeURIComponent(doc.clinicId || '') +
            '&doctorId=' + encodeURIComponent(doc._id);
        return '<div class="cw-carousel__item">' +
            DCCards.doctorCard(doc, { profileHref: profileHref, bookHref: bookHref }) +
            '</div>';
    }

    function render() {
        var track = document.getElementById('doctorsTrack');
        if (!track) return;
        if (!state.doctors.length) {
            track.innerHTML = '<p class="text-muted text-center w-100 py-4">' +
                esc(t('لا يوجد أطباء مسجلين بعد.', 'No doctors registered yet.')) + '</p>';
            if (state.carousel) state.carousel.refresh();
            return;
        }
        track.innerHTML = state.doctors.map(cardFor).join('');
        if (!state.carousel && window.CWCarousel) {
            state.carousel = window.CWCarousel.create({
                carousel: document.getElementById('doctorsCarousel'),
                viewport: document.getElementById('sliderViewport'),
                track: track,
                prev: document.getElementById('sliderPrev'),
                next: document.getElementById('sliderNext'),
                dots: document.getElementById('sliderDots')
            });
        }
        if (state.carousel) state.carousel.refresh();
    }

    function load() {
        var track = document.getElementById('doctorsTrack');
        if (!track || !window.DCApi || !window.DCCards || !window.CWCarousel) return false;
        track.innerHTML = '<p class="text-muted text-center w-100 py-4">' +
            esc(t('جاري تحميل الأطباء...', 'Loading doctors...')) + '</p>';
        DCApi.doctors()
            .then(function(list) {
                state.doctors = list || [];
                render();
            })
            .catch(function() {
                state.doctors = [];
                track.innerHTML = '<p class="text-muted text-center w-100 py-4">' +
                    esc(t('تعذّر تحميل الأطباء. تأكد إن السيرفر شغال.', 'Could not load doctors. Make sure the server is running.')) + '</p>';
            });
        return true;
    }

    (function wait() {
        if (load()) return;
        if (++tries < 100) setTimeout(wait, 50);
    })();

    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() {
            if (!state.doctors.length) return;
            render();
            if (state.carousel) state.carousel.reset();
        });
    }
})();
