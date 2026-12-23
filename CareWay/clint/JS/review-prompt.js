// ============================================================
// review-prompt.js — «قيّم زيارتك» بعد ما الحضور يتأكد بالـ QR
// التقييم نفسه مفتوح في أي وقت (مفيش قفل على الفورم)؛ الملف ده بس
// بيطلب رأي المريض بعد ما يخلص الحجز فعلاً:
//   1) أول ما الدكتور/العيادة يمسحوا QR الحضور — بيظهر على طول.
//   2) لو كان مش فاتح الموقع وقت الحضور — بيظهر أول ما يفتح أي صفحة.
// الضغط على «قيّم دلوقتي» بيفتح فورم التقييم في صفحة الدكتور/الجهة.
// ============================================================
window.CWReviewPrompt = (function() {
    var DONE_KEY = 'cwReviewDone';       // أكواد حجوزات اتقفللها التنبيه نهائي
    var SNOOZE_KEY = 'cwReviewSnooze';   // كود الحجز → وقت انتهاء التأجيل
    var SNOOZE_MS = 24 * 60 * 60 * 1000; // «بعدين» = يوم
    var OPENED_MS = 3 * 24 * 60 * 60 * 1000; // «قيّم دلوقتي» = ٣ أيام لو ما كتبش تقييم

    // عنوان الـ API من إعدادات السيرفر (/config.js)
    function apiBase() {
        return window.DCApi ? window.DCApi.base() : '/api';
    }

    function token() {
        return localStorage.getItem('token') || sessionStorage.getItem('token');
    }

    function sessionUser() {
        try { return JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null'); } catch (e) { return null; }
    }

    function role() {
        var u = sessionUser();
        return u && (u.userType || u.role);
    }

    function isPatient() {
        return !!token() && role() === 'patient';
    }

    function en() {
        if (window.CWI18n && CWI18n.isEn) return CWI18n.isEn();
        return localStorage.getItem('lang') === 'en';
    }

    function t(ar, textEn) {
        return en() ? textEn : ar;
    }

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function readJson(key, fallback) {
        try {
            var v = JSON.parse(localStorage.getItem(key) || 'null');
            return v == null ? fallback : v;
        } catch (e) { return fallback; }
    }

    function writeJson(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* التخزين ممتلئ أو مقفول */ }
    }

    function doneSet() {
        var list = readJson(DONE_KEY, []);
        return new Set(Array.isArray(list) ? list : []);
    }

    function markDone(code) {
        if (!code) return;
        var set = doneSet();
        set.add(code);
        writeJson(DONE_KEY, Array.from(set).slice(-100));
    }

    function snoozed(code) {
        var map = readJson(SNOOZE_KEY, {});
        var until = Number(map && map[code]);
        return !!until && until > Date.now();
    }

    function snooze(code, ms) {
        if (!code) return;
        var map = readJson(SNOOZE_KEY, {});
        map[code] = Date.now() + (ms || SNOOZE_MS);
        writeJson(SNOOZE_KEY, map);
    }

    // ── قراءة الحجوزات اللي محتاجة تقييم من السيرفر ──────────────
    var cache = null;
    var loading = null;

    function pending(force) {
        if (!isPatient()) return Promise.resolve([]);
        if (cache && !force) return Promise.resolve(cache);
        if (loading) return loading;

        loading = fetch(apiBase() + '/reviews/pending', {
                headers: { Authorization: 'Bearer ' + token() }
            })
            .then(function(res) {
                if (!res.ok) throw new Error('pending failed');
                return res.json();
            })
            .then(function(data) {
                cache = Array.isArray(data.pending) ? data.pending : [];
                return cache;
            })
            .catch(function() {
                cache = [];
                return cache;
            })
            .then(function(list) {
                loading = null;
                return list;
            });
        return loading;
    }

    // ── الاسم والتاريخ واللينك ──────────────────────────────────
    function doctorLabel(item) {
        var name = String(item.doctorName || '').trim();
        if (!name) return t('الدكتور', 'the doctor');
        if (en()) return /^dr\b/i.test(name) ? name : 'Dr. ' + name;
        return /^(د\.|دكتور|دكتورة)/.test(name) ? name : 'د. ' + name;
    }

    function providerLabel(item) {
        return String(item.providerName || '').trim();
    }

    // تاريخ الزيارة اللي خلصت = وقت تسجيل الحضور، ولو مش موجود نحط تاريخ الموعد
    function dateLabel(item) {
        var value = item.checkedInAt || item.appointmentDate;
        if (!value) return '';
        var d = new Date(value);
        if (!Number.isNaN(d.getTime())) {
            try {
                return new Intl.DateTimeFormat(en() ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
            } catch (e) { /* نكمل بالنص الخام */ }
        }
        return String(value);
    }

    // لينك فورم التقييم في صفحة الدكتور أو الجهة (نفس فولدر الصفحة الحالية)
    function reviewHref(item) {
        var dir = location.pathname.replace(/[^/]*$/, '');
        if (item.target === 'doctor' && item.doctorId) {
            return dir + 'doctor-profile.html?id=' + encodeURIComponent(item.doctorId) + '#dpReviewsSection';
        }
        return dir + 'clinic-profile.html?id=' + encodeURIComponent(item.providerId) + '#cpReviewsSection';
    }

    function isVisible(item) {
        if (!item || !item.bookingCode) return false;
        if (doneSet().has(item.bookingCode)) return false;
        return !snoozed(item.bookingCode);
    }

    // ── الرسم ──────────────────────────────────────────────────
    var STAR_ICON = '<i class="bi bi-star-fill" aria-hidden="true"></i>';

    function starsHtml() {
        var out = '';
        for (var i = 0; i < 5; i++) out += STAR_ICON;
        return out;
    }

    function build(item, opts) {
        var who = item.target === 'doctor' ? doctorLabel(item) : providerLabel(item);
        var place = item.target === 'doctor' ? providerLabel(item) : '';
        var when = dateLabel(item);

        var text;
        if (en()) {
            text = 'Your visit with <bdi>' + esc(who) + '</bdi>' +
                (place ? ' at <bdi>' + esc(place) + '</bdi>' : '') +
                (when ? ' on ' + esc(when) : '') +
                ' is done. Tell other patients how it went with a rating and a comment.';
        } else {
            text = 'زيارتك عند <bdi>' + esc(who) + '</bdi>' +
                (place ? ' في <bdi>' + esc(place) + '</bdi>' : '') +
                (when ? ' يوم ' + esc(when) : '') +
                ' خلصت. قولنا رأيك في نجمة وتعليق عشان تفيد غيرك.';
        }

        var el = document.createElement('aside');
        el.className = 'cw-rate-prompt' + (opts && opts.fresh ? ' cw-rate-prompt--fresh' : '');
        el.setAttribute('role', 'region');
        el.setAttribute('aria-labelledby', 'cwRatePromptTitle');
        el.innerHTML =
            '<span class="cw-rate-prompt__icon">' + STAR_ICON + '</span>' +
            '<div class="cw-rate-prompt__body">' +
                (opts && opts.fresh
                    ? '<p class="cw-rate-prompt__eyebrow"><i class="bi bi-check-circle-fill" aria-hidden="true"></i> ' +
                        esc(t('تم تسجيل حضورك', 'Your check-in was recorded')) + '</p>'
                    : '') +
                '<h2 class="cw-rate-prompt__title" id="cwRatePromptTitle">' + esc(t('قيّم زيارتك', 'Rate your visit')) + '</h2>' +
                '<p class="cw-rate-prompt__text">' + text + '</p>' +
            '</div>' +
            '<div class="cw-rate-prompt__stars" aria-hidden="true">' + starsHtml() + '</div>' +
            '<div class="cw-rate-prompt__actions">' +
                '<a class="btn cw-rate-prompt__primary" href="' + esc(reviewHref(item)) + '">' +
                    esc(t('قيّم دلوقتي', 'Rate now')) +
                '</a>' +
                '<button type="button" class="btn cw-rate-prompt__later">' + esc(t('بعدين', 'Later')) + '</button>' +
                '<button type="button" class="cw-rate-prompt__close" aria-label="' + esc(t('إغلاق', 'Close')) + '">&times;</button>' +
            '</div>';

        var code = item.bookingCode;

        el.querySelector('.cw-rate-prompt__close').addEventListener('click', function() {
            markDone(code);
            close();
        });

        el.querySelector('.cw-rate-prompt__later').addEventListener('click', function() {
            snooze(code, SNOOZE_MS);
            close();
        });

        el.querySelector('.cw-rate-prompt__primary').addEventListener('click', function() {
            // دخل الفورم خلاص: منزعجوش تاني قريب، ولو قيّم فعلاً الـ pending بيتشال لوحده
            snooze(code, OPENED_MS);
        });

        return el;
    }

    var current = null;
    var currentItem = null;

    function close() {
        var host = (current && current.__wrap) || (current && current.parentNode);
        if (host && host.parentNode) host.parentNode.removeChild(host);
        current = null;
        currentItem = null;
    }

    // بنحط الكارت جوه محتوى الصفحة نفسه (مش عايم فوقها) عشان مايغطيش أي
    // زرار أو حقل في أي عرض شاشة — المحتوى بينزل تحته وخلاص.
    function show(item, opts) {
        if (!item || !document.body) return;
        close();
        current = build(item, opts);
        currentItem = item;

        var host = document.querySelector('.react-page') || document.querySelector('main') || document.body;
        var wrap = document.createElement('div');
        wrap.className = 'cw-rate-prompt-wrap';
        wrap.appendChild(current);
        host.insertBefore(wrap, host.firstChild);
        current.__wrap = wrap;

        if (opts && opts.fresh && navigator.vibrate) {
            try { navigator.vibrate(120); } catch (e) { /* مش متاح */ }
        }
    }

    // ── التشغيل ────────────────────────────────────────────────
    // صفحات فيها فورم التقييم نفسه: مفيش كارت مكرر (التنبيه اللي جوه الصفحة كفاية)
    var SKIP_PAGES = ['login.html', 'reg.html', 'doctor-profile.html', 'clinic-profile.html'];

    function skippedPage() {
        var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
        return SKIP_PAGES.indexOf(file) !== -1;
    }

    function showFirstPending() {
        return pending().then(function(list) {
            var item = (list || []).filter(isVisible)[0];
            if (item && !current) show(item, { fresh: false });
            return item || null;
        });
    }

    // الحضور اتسجّل والمريض فاتح الموقع: نطلبه على طول
    window.addEventListener('booking:checkedin', function(event) {
        var fresh = (event && event.detail) || [];
        if (!fresh.length || !isPatient() || skippedPage()) return;
        pending(true).then(function(list) {
            for (var i = 0; i < fresh.length; i++) {
                var match = (list || []).filter(function(p) { return p.bookingCode === fresh[i].code; })[0];
                if (match) {
                    show(match, { fresh: true });
                    return;
                }
            }
        });
    });

    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() {
            if (!current || !currentItem) return;
            show(currentItem, { fresh: current.classList.contains('cw-rate-prompt--fresh') });
        });
    }

    function boot() {
        if (!isPatient() || skippedPage()) return;
        // بنستنى الصفحة تترسم الأول عشان التنبيه مايزاحمش المحتوى
        setTimeout(function() { void showFirstPending(); }, 2200);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

    // بعد ما المريض يبعت تقييم: نعيد القراءة ونقفل التنبيه لو خلص
    function refresh() {
        cache = null;
        return pending(true).then(function(list) {
            if (currentItem) {
                var still = (list || []).some(function(p) { return p.bookingCode === currentItem.bookingCode; });
                if (!still) {
                    markDone(currentItem.bookingCode);
                    close();
                }
            }
            return list;
        });
    }

    return {
        pending: pending,
        refresh: refresh,
        reviewHref: reviewHref,
        show: show,
        close: close,
        markDone: markDone,
        isPatient: isPatient
    };
})();
