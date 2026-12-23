// ============================================================
// booking-links.js — روابط كارت الحجز بعد الحجز
// ------------------------------------------------------------
// اللي بيظهر على كارت الحجز (وصفحة الحجز بعد التأكيد):
//   1. زرار أوبر: Universal Link بيروح من مكان المريض الحالي لمكان العيادة،
//      من غير أي API key (m.uber.com/ul — نفس اللينك اللي أوبر بتنشره).
//   2. مكان الصيدلية اللي العيادة ضافتها في حسابها (لينك خرائط).
//   3. مكان المعمل اللي العيادة ضافته في حسابها (لينك خرائط).
//
// الصيدلية والمعمل مش شراكات: دول حقلين العيادة نفسها بتكتبهم من حسابها،
// ولو ماضافتهمش (أو ماضافتش مكانهم) مبيظهرش أي لينك ليهم خالص.
// كل حاجة هنا بلغتين وبتترسم تاني لوحدها لما المستخدم يغيّر اللغة.
// ============================================================
window.BookingLinks = (function() {
    // عيادة → بياناتها (الاسم/العنوان/الخريطة/الصيدلية/المعمل) عشان مانكررش الطلب
    var clinicCache = {};
    // العناصر اللي اترسمت: بتترسم تاني لما اللغة تتغير
    var mounted = [];

    function t(ar, en) {
        return window.CWI18n ? CWI18n.t(ar, en) : ar;
    }

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function(ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function apiOrigin() {
        if (window.DCApi && window.DCApi.origin) return window.DCApi.origin();
        return location.origin;
    }

    // ── إحداثيات العيادة من رابط خرائط جوجل ──────────────────────
    // العيادة بتسجّل رابط خرائط جوجل (وده اللي السيرفر بيقبله)، والروابط دي
    // بأشكال مختلفة: /@lat,lng,15z أو ?api=1&query=lat,lng أو !3d..!4d..
    var NUM = '(-?\\d{1,3}(?:\\.\\d+)?)';
    var COORD_PATTERNS = [
        new RegExp('!3d' + NUM + '!4d' + NUM), // .../data=!3d30.03!4d31.21
        new RegExp('@' + NUM + ',' + NUM), // .../@30.03,31.21,15z
        new RegExp('[?&](?:q|query|ll|center|destination|sll|daddr)=' + NUM + '%2C' + NUM, 'i'),
        new RegExp('[?&](?:q|query|ll|center|destination|sll|daddr)=' + NUM + ',' + NUM, 'i')
    ];

    function coordsFromUrl(url) {
        var text = String(url || '');
        if (!text) return null;
        for (var i = 0; i < COORD_PATTERNS.length; i++) {
            var match = text.match(COORD_PATTERNS[i]);
            if (!match) continue;
            var lat = Number(match[1]);
            var lng = Number(match[2]);
            if (!isFinite(lat) || !isFinite(lng)) continue;
            if (Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
            return { lat: lat, lng: lng };
        }
        return null;
    }

    // ── رابط أوبر: من مكان المريض الحالي للعيادة ─────────────────
    // من غير مكان للعيادة (لا إحداثيات ولا عنوان) مفيش زرار خالص — أحسن من
    // زرار بيفتح أوبر من غير وجهة.
    function uberUrl(clinic) {
        if (!clinic) return '';
        var coords = coordsFromUrl(clinic.mapsUrl);
        var address = String(clinic.address || '').trim();
        var name = String(clinic.name || clinic.clinicName || '').trim();
        if (!coords && !address) return '';

        var params = new URLSearchParams();
        params.set('action', 'setPickup');
        params.set('pickup', 'my_location'); // مكان المريض الحالي
        if (coords) {
            params.set('dropoff[latitude]', coords.lat.toFixed(6));
            params.set('dropoff[longitude]', coords.lng.toFixed(6));
        }
        if (address) params.set('dropoff[formatted_address]', address);
        if (name) params.set('dropoff[nickname]', name);
        return 'https://m.uber.com/ul/?' + params.toString();
    }

    // ── مكان الصيدلية / المعمل ───────────────────────────────────
    // رابط الخرائط اللي العيادة كتبته، ولو مكنش فيه بس العنوان موجود بنبني
    // بحث خرائط بالعنوان. مفيش مكان → مفيش لينك.
    function placeUrl(place) {
        if (!place) return '';
        if (place.mapsUrl) return place.mapsUrl;
        if (place.address) return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place.address);
        return '';
    }

    function chip(icon, text, href, label, kind) {
        return '<a class="bk-link bk-link--' + kind + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"' +
            ' title="' + esc(label) + '" aria-label="' + esc(label) + '">' +
            '<i class="bi ' + icon + '" aria-hidden="true"></i>' +
            '<span class="bk-link__text">' + esc(text) + '</span>' +
            '</a>';
    }

    // ── رسم الروابط ─────────────────────────────────────────────
    function render(clinic, options) {
        var opts = options || {};
        if (!clinic) return '';
        var links = [];

        var uber = uberUrl(clinic);
        if (uber) {
            links.push(chip('bi-car-front', t('اطلب أوبر للعيادة', 'Request an Uber to the clinic'), uber,
                t('افتح أوبر واختار العيادة كوجهة الرحلة', 'Open Uber with the clinic as your destination'), 'uber'));
        }

        var pharmacyUrl = placeUrl(clinic.pharmacy);
        if (pharmacyUrl) {
            var pharmacyName = (clinic.pharmacy && clinic.pharmacy.name) || t('الصيدلية', 'Pharmacy');
            links.push(chip('bi-capsule', pharmacyName, pharmacyUrl,
                t('افتح مكان الصيدلية على خرائط جوجل', 'Open the pharmacy location on Google Maps'), 'pharmacy'));
        }

        var labUrl = placeUrl(clinic.lab);
        if (labUrl) {
            var labName = (clinic.lab && clinic.lab.name) || t('المعمل', 'Lab');
            links.push(chip('bi-droplet', labName, labUrl,
                t('افتح مكان المعمل على خرائط جوجل', 'Open the lab location on Google Maps'), 'lab'));
        }

        if (!links.length) return '';
        return '<div class="bk-links' + (opts.onDark ? ' bk-links--on-dark' : '') + '">' + links.join('') + '</div>';
    }

    // يحط الروابط جوه عنصر، وبيخفي العنصر خالص لو مفيش ولا لينك.
    // live: العنصر بيتعاد رسمه لوحده لما اللغة تتغير (للمودال اللي نصوصه بتتغير
    // مع اللغة). كارت الحجز في الملف الشخصي بيتعاد رسمه كله مع الصفحة،
    // فسايبناه من غير live عشان ما يبقاش نص الكارت بلغة والروابط بلغة تانية.
    function mount(el, clinic, options) {
        if (!el) return '';
        var opts = options || {};
        var html = render(clinic, opts);
        el.innerHTML = html;
        el.classList.toggle('d-none', !html);
        mounted = mounted.filter(function(item) { return item.el !== el; });
        if (html && opts.live) mounted.push({ el: el, clinic: clinic, options: opts });
        return html;
    }

    // ── بيانات العيادة من الـ API (مرة واحدة لكل عيادة) ─────────
    function loadClinic(clinicId) {
        if (!clinicId) return Promise.resolve(null);
        var key = String(clinicId);
        if (Object.prototype.hasOwnProperty.call(clinicCache, key)) return Promise.resolve(clinicCache[key]);
        return fetch(apiOrigin() + '/api/clinics/' + encodeURIComponent(key))
            .then(function(res) {
                if (!res.ok) return null;
                return res.json();
            })
            .then(function(data) {
                var clinic = (data && data.clinic) || null;
                clinicCache[key] = clinic;
                return clinic;
            })
            .catch(function() { return null; }); // الشبكة وقعت: مفيش روابط، مش مشكلة
    }

    // تغيير اللغة: الروابط اللي على الصفحة بتترسم تاني بلغة جديدة
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() {
            mounted = mounted.filter(function(item) { return item.el && item.el.isConnected !== false; });
            mounted.forEach(function(item) { mount(item.el, item.clinic, item.options); });
        });
    }

    return {
        render: render,
        mount: mount,
        loadClinic: loadClinic,
        uberUrl: uberUrl,
        placeUrl: placeUrl,
        coordsFromUrl: coordsFromUrl
    };
})();
