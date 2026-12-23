// كارد موحّد (تصميم واحد) للعيادات والدكاتره في كل الموقع.
// بيستخدم نفس كلاسات .ah-dr-card الموجودة في style.css + تحسينات في src/components/dc-card.css
(function() {
    var API = window.DCApi.origin();

    // صورة بديلة (SVG) لو الصورة مش موجودة أو ماتحمّلتش
    var FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#dff3ee"/>' +
        '<g fill="#087f79" opacity=".55"><rect x="176" y="96" width="48" height="108" rx="10"/><rect x="146" y="126" width="108" height="48" rx="10"/></g></svg>');

    function isEn() { return localStorage.getItem('lang') === 'en'; }

    // نص ثنائي اللغة: بنحط data-en / data-ar عشان تبديل اللغة يشتغل على الكروت كمان
    function bi(ar, en) {
        return 'data-ar="' + esc(ar) + '" data-en="' + esc(en) + '">' + esc(isEn() ? en : ar);
    }

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function imgSrc(src) {
        if (!src) return FALLBACK;
        return /^(https?:|data:)/.test(src) ? src : API + src;
    }

    // اسم التخصص: قاموس واحد في JS/i18n.js بدل نسخة في كل ملف
    function spec(s) {
        if (isEn()) return s || '';
        return window.CWI18n ? CWI18n.spec(s) : (s || '');
    }

    function stars(rating, count) {
        var r = Math.max(0, Math.min(5, Number(rating) || 0));
        if (!r) {
            return '<div class="dc-rating dc-rating--none"><span ' + bi('لا توجد تقييمات بعد', 'No reviews yet') + '</span></div>';
        }
        return '<div class="dc-rating" aria-label="' + r.toFixed(1) + ' / 5">' +
            '<span class="dc-stars" style="--pct:' + (r / 5 * 100) + '%" aria-hidden="true">★★★★★</span>' +
            '<span class="dc-rating__num">' + r.toFixed(1) + '</span>' +
            (count ? '<span class="dc-rating__count">(' + esc(count) + ')</span>' : '') + '</div>';
    }

    /**
     * o: { href, linkClass, image, alt, pill, title, meta, rating, reviewCount, actions }
     * actions: HTML جاهز لأزرار الكارد
     */
    function card(o) {
        return '<article class="ah-dr-card dc-card">' +
            (o.href ? '<a href="' + esc(o.href) + '" class="dc-card__link ' + esc(o.linkClass || '') + '" aria-label="' + esc(o.title) + '"></a>' : '') +
            '<div class="ah-dr-img-wrap"><img src="' + esc(imgSrc(o.image)) + '" alt="' + esc(o.alt || o.title) + '" loading="lazy">' +
            (o.pill ? '<span class="ah-dr-spec-pill">' + esc(o.pill) + '</span>' : '') + '</div>' +
            '<div class="ah-dr-body">' +
            '<h3 class="ah-dr-name">' + esc(o.title) + '</h3>' +
            (o.meta ? '<p class="ah-dr-meta">' + o.meta + '</p>' : '') +
            stars(o.rating, o.reviewCount) +
            (o.actions ? '<div class="dc-card__actions">' + o.actions + '</div>' : '') +
            '</div></article>';
    }

    function btn(href, ar, en, cls) {
        return '<a class="ah-dr-btn ' + (cls || '') + '" href="' + esc(href) + '" ' + bi(ar, en) + '</a>';
    }

    // كارد عيادة (الهوم + أي قائمة عيادات)
    // الصيدلية والمعمل اللي العيادة ضافتهم بيظهروا كشرائح صغيرة تحت العنوان.
    function linkedChips(c) {
        var chips = [];
        if (c.pharmacy) {
            var phName = c.pharmacy.name || (isEn() ? 'Pharmacy' : 'صيدلية');
            chips.push('<span class="dc-linked" title="' + esc(phName) + '"><i class="bi bi-capsule" aria-hidden="true"></i> ' + esc(phName) + '</span>');
        }
        if (c.lab) {
            var labName = c.lab.name || (isEn() ? 'Labs &amp; imaging' : 'معمل وأشعة');
            chips.push('<span class="dc-linked" title="' + esc(labName) + '"><i class="bi bi-droplet" aria-hidden="true"></i> ' + esc(labName) + '</span>');
        }
        return chips.length ? '<div class="dc-linked-row">' + chips.join('') + '</div>' : '';
    }

    function clinicCard(c) {
        var href = '/HTML/clinic-profile.html?id=' + encodeURIComponent(c._id);
        var n = Number(c.doctorsCount) || 0;
        var meta = (c.address ? '<i class="bi bi-geo-alt"></i> ' + esc(c.address) : '') +
            (n ? ' · <span ' + bi(n + ' أطباء', n + ' doctors') + '</span>' : '');
        return card({
            href: href,
            image: c.image,
            pill: spec(c.specialization),
            title: c.name,
            meta: meta + linkedChips(c),
            rating: c.rating,
            reviewCount: c.reviewCount,
            actions: btn(href, 'عرض الملف', 'View Profile')
        });
    }

    // كارد دكتور. opts: { profileHref, bookHref }
    function doctorCard(d, opts) {
        opts = opts || {};
        // الحجز للمرضى بس (والزائر بيتحول لتسجيل الدخول) — الدكتور والعيادة مايشوفوش زرار الحجز
        var canBook = window.CWAccess ? CWAccess.canBook() : true;
        var clinicLine = d.clinicName ? ' — ' + esc(d.clinicName) : '';
        var meta = esc(spec(d.specialization)) + clinicLine +
            (d.experienceYears ? '<br><span ' + bi(d.experienceYears + '+ سنوات خبرة', d.experienceYears + '+ years of experience') + '</span>' : '');
        return card({
            href: opts.profileHref,
            linkClass: 'dp-profile-link',
            image: d.image,
            title: d.name,
            pill: spec(d.specialization),
            meta: meta,
            rating: d.rating,
            reviewCount: d.reviewCount,
            actions: (opts.bookHref && canBook ? btn(opts.bookHref, 'احجز', 'Book Now') : '')
        });
    }

    window.DCCards = { esc: esc, imgSrc: imgSrc, spec: spec, stars: stars, card: card, clinicCard: clinicCard, doctorCard: doctorCard, FALLBACK: FALLBACK, API: API };
})();
