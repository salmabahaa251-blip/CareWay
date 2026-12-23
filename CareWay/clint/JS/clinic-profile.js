// صفحة العيادة: clinic-profile?id=<id>
// - بتعرض العيادة وتخصصها وأطباءها ورابط موقعها على الخريطة.
// - بتعرض الصيدلية والمعمل اللي العيادة ضافتهم (مكان + تواصل).
// - المريض المسجّل دخول يقدر يقدّم كدكتور (فورم + شهادات).
(function() {
    var API = window.DCApi.origin();
    var $ = function(id) { return document.getElementById(id); };

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function img(src) {
        if (window.DCCards) return window.DCCards.imgSrc(src);
        return !src ? '' : (/^https?:|^data:/.test(src) ? src : API + src);
    }

    function cpT(ar, en) { return window.CWI18n ? CWI18n.t(ar, en) : ar; }

    function spec(s) { return window.CWI18n ? CWI18n.spec(s) : (s || ''); }

    var token = localStorage.getItem('token') || sessionStorage.getItem('token');
    var user = null;
    try { user = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null'); } catch (e) {}
    var role = user && (user.userType || user.role);
    // الحجز للمرضى بس: الزائر بيشوف الزرار (وبيتحول لتسجيل الدخول)، والدكتور والعيادة لأ
    var isPatient = window.CWAccess ? CWAccess.canBook() : (!user || role === 'patient');
    var clinicId = new URLSearchParams(location.search).get('id');

    // ── بيانات الجهة ────────────────────────────────────────────
    function showNotFound() {
        $('cpLoading').classList.add('d-none');
        $('cpNotFound').classList.remove('d-none');
    }

    async function loadClinic() {
        if (!clinicId) return showNotFound();
        try {
            var res = await fetch(API + '/api/clinics/' + encodeURIComponent(clinicId));
            if (!res.ok) return showNotFound();
            var data = await res.json();
            renderClinic(data.clinic, data.doctors || []);
            setupApply(data.clinic);
        } catch (e) {
            $('cpLoading').textContent = cpT('تعذّر الاتصال بالسيرفر', 'Could not reach the server');
        }
    }

    // الصيدلية والمعمل: العيادة بتضيفهم من حسابها، وبيظهروا هنا بمكانهم وتواصلهم
    function linkedCard(place, kind) {
        var isPharmacy = kind === 'pharmacy';
        var icon = isPharmacy ? 'bi-capsule' : 'bi-droplet';
        var title = isPharmacy ? cpT('صيدلية', 'Pharmacy') : cpT('معمل تحاليل وأشعة', 'Labs & imaging');
        var rows = '';
        if (place.address) rows += '<p class="mb-1"><i class="bi bi-geo-alt"></i> ' + esc(place.address) + '</p>';
        if (place.phone) {
            rows += '<p class="mb-1"><i class="bi bi-telephone"></i> <a href="tel:' + esc(place.phone.replace(/\s/g, '')) + '"><bdi>' + esc(place.phone) + '</bdi></a></p>';
        }
        if (place.mapsUrl) {
            rows += '<p class="mb-0"><i class="bi bi-map"></i> <a href="' + esc(place.mapsUrl) + '" target="_blank" rel="noopener noreferrer">' + cpT('افتح الموقع على خرائط جوجل', 'Open the location on Google Maps') + '</a></p>';
        }
        return '<div class="col-md-6"><div class="dp-linked-card dp-linked-card--' + kind + '">' +
            '<span class="dp-linked-card__icon" aria-hidden="true"><i class="bi ' + icon + '"></i></span>' +
            '<div class="dp-linked-card__body">' +
            '<span class="dp-linked-card__kind">' + esc(title) + '</span>' +
            '<h3 class="dp-linked-card__name">' + esc(place.name || title) + '</h3>' +
            rows +
            '</div></div></div>';
    }

    function renderLinked(c) {
        var section = $('cpLinkedSection');
        var host = $('cpLinked');
        if (!section || !host) return;
        var cards = [];
        if (c.pharmacy) cards.push(linkedCard(c.pharmacy, 'pharmacy'));
        if (c.lab) cards.push(linkedCard(c.lab, 'lab'));
        if (!cards.length) {
            section.classList.add('d-none');
            host.innerHTML = '';
            return;
        }
        section.classList.remove('d-none');
        host.innerHTML = cards.join('');
    }

    function renderClinic(c, doctors) {
        document.title = 'العيادة الرقمية | ' + c.name;
        $('cpName').textContent = c.name;
        $('cpSpecialization').textContent = spec(c.specialization) || '-';
        renderClinicRating(c);
        $('cpAddress').textContent = c.address || '-';
        $('cpPhone').textContent = c.phone || '-';
        $('cpImage').src = img(c.image);
        $('cpImage').alt = c.name;

        // رابط خرائط جوجل اللي الجهة سجلت بيه
        if (c.mapsUrl) {
            $('cpMapsWrap').classList.remove('d-none');
            $('cpMapsLink').href = c.mapsUrl;
            $('cpMapsLink').textContent = cpT('افتح الموقع على خرائط جوجل', 'Open the location on Google Maps');
        }

        // زرار الحجز: للمرضى بس (الدكاتره والعيادات والمعامل مايحجزوش)
        var bookWrap = $('cpBookWrap');
        var blocked = $('cpBookBlocked');
        if (bookWrap && blocked) {
            if (isPatient) {
                bookWrap.classList.remove('d-none');
                $('cpBookBtn').href = 'booking.html?clinic=' + encodeURIComponent(c._id);
            } else if (user) {
                blocked.classList.remove('d-none');
                blocked.textContent = cpT('الحجز متاح لحسابات المرضى فقط. حسابك (' + (role === 'doctor' ? 'دكتور' : 'عيادة') + ') بيدير شغله من الملف الشخصي.',
                    'Booking is for patient accounts only. Your account (' + (role === 'doctor' ? 'doctor' : 'clinic') + ') is managed from the profile page.');
            } else {
                bookWrap.classList.remove('d-none');
                $('cpBookBtn').href = 'booking.html?clinic=' + encodeURIComponent(c._id);
            }
        }

        // الأطباء: الكارد بيفتح بروفايل الدكتور
        $('cpDoctors').innerHTML = doctors.map(function(d) {
            var href = 'doctor-profile.html?id=' + encodeURIComponent(d._id);
            return '<div class="col-md-6 col-lg-4">' + window.DCCards.card({
                href: href,
                image: d.image,
                title: d.name,
                pill: spec(d.specialization),
                meta: esc(spec(d.specialization)) + (d.experienceYears ? ' · ' + esc(d.experienceYears) + '+ سنوات خبرة' : '') +
                    (d.consultationFee ? '<br><i class="bi bi-cash-coin"></i> ' + esc(d.consultationFee) + ' جنيه' : ''),
                rating: d.rating,
                reviewCount: d.reviewCount,
                actions: '<a class="ah-dr-btn" href="' + esc(href) + '">' + cpT('الملف الشخصي', 'Profile') + '</a>' +
                    (isPatient ? '<a class="ah-dr-btn ah-dr-btn--ghost" href="booking.html?clinic=' + encodeURIComponent(c._id) + '&doctorId=' + encodeURIComponent(d._id) + '">' + cpT('احجز', 'Book') + '</a>' : '')
            }) + '</div>';
        }).join('');
        $('cpNoDoctors').classList.toggle('d-none', doctors.length > 0);
        $('cpNoDoctors').textContent = cpT('لا يوجد أطباء في هذه العيادة بعد.', 'No doctors in this clinic yet.');

        renderLinked(c);

        $('cpLoading').classList.add('d-none');
        $('cpNotFound').classList.remove('d-none');
    }

    async function loadClinic() {
        if (!clinicId) return showNotFound();
        try {
            var res = await fetch(API + '/api/clinics/' + encodeURIComponent(clinicId));
            if (!res.ok) return showNotFound();
            var data = await res.json();
            renderClinic(data.clinic, data.doctors || []);
            setupApply(data.clinic);
        } catch (e) {
            $('cpLoading').textContent = cpT('تعذّر الاتصال بالسيرفر', 'Could not reach the server');
        }
    }

    // الصيدلية والمعمل: العيادة بتضيفهم من حسابها، وبيظهروا هنا بمكانهم وتواصلهم
    function linkedCard(place, kind) {
        var isPharmacy = kind === 'pharmacy';
        var icon = isPharmacy ? 'bi-capsule' : 'bi-droplet';
        var title = isPharmacy ? cpT('صيدلية', 'Pharmacy') : cpT('معمل تحاليل وأشعة', 'Labs & imaging');
        var rows = '';
        if (place.address) rows += '<p class="mb-1"><i class="bi bi-geo-alt"></i> ' + esc(place.address) + '</p>';
        if (place.phone) {
            rows += '<p class="mb-1"><i class="bi bi-telephone"></i> <a href="tel:' + esc(place.phone.replace(/\s/g, '')) + '"><bdi>' + esc(place.phone) + '</bdi></a></p>';
        }
        if (place.mapsUrl) {
            rows += '<p class="mb-0"><i class="bi bi-map"></i> <a href="' + esc(place.mapsUrl) + '" target="_blank" rel="noopener noreferrer">' + cpT('افتح الموقع على خرائط جوجل', 'Open the location on Google Maps') + '</a></p>';
        }
        return '<div class="col-md-6"><div class="dp-linked-card dp-linked-card--' + kind + '">' +
            '<span class="dp-linked-card__icon" aria-hidden="true"><i class="bi ' + icon + '"></i></span>' +
            '<div class="dp-linked-card__body">' +
            '<span class="dp-linked-card__kind">' + esc(title) + '</span>' +
            '<h3 class="dp-linked-card__name">' + esc(place.name || title) + '</h3>' +
            rows +
            '</div></div></div>';
    }

    function renderLinked(c) {
        var section = $('cpLinkedSection');
        var host = $('cpLinked');
        if (!section || !host) return;
        var cards = [];
        if (c.pharmacy) cards.push(linkedCard(c.pharmacy, 'pharmacy'));
        if (c.lab) cards.push(linkedCard(c.lab, 'lab'));
        if (!cards.length) {
            section.classList.add('d-none');
            host.innerHTML = '';
            return;
        }
        section.classList.remove('d-none');
        host.innerHTML = cards.join('');
    }

    function renderClinic(c, doctors) {
        document.title = 'العيادة الرقمية | ' + c.name;
        $('cpName').textContent = c.name;
        $('cpSpecialization').textContent = spec(c.specialization) || '-';
        renderClinicRating(c);
        $('cpAddress').textContent = c.address || '-';
        $('cpPhone').textContent = c.phone || '-';
        $('cpImage').src = img(c.image);
        $('cpImage').alt = c.name;

        // رابط خرائط جوجل اللي الجهة سجلت بيه
        if (c.mapsUrl) {
            $('cpMapsWrap').classList.remove('d-none');
            $('cpMapsLink').href = c.mapsUrl;
            $('cpMapsLink').textContent = cpT('افتح الموقع على خرائط جوجل', 'Open the location on Google Maps');
        }

        // زرار الحجز: للمرضى بس (الدكاتره والعيادات والمعامل مايحجزوش)
        var bookWrap = $('cpBookWrap');
        var blocked = $('cpBookBlocked');
        if (bookWrap && blocked) {
            if (isPatient) {
                bookWrap.classList.remove('d-none');
                $('cpBookBtn').href = 'booking.html?clinic=' + encodeURIComponent(c._id);
            } else if (user) {
                blocked.classList.remove('d-none');
                blocked.textContent = cpT('الحجز متاح لحسابات المرضى فقط. حسابك (' + (role === 'doctor' ? 'دكتور' : 'عيادة') + ') بيدير شغله من الملف الشخصي.',
                    'Booking is for patient accounts only. Your account (' + (role === 'doctor' ? 'doctor' : 'clinic') + ') is managed from the profile page.');
            } else {
                bookWrap.classList.remove('d-none');
                $('cpBookBtn').href = 'booking.html?clinic=' + encodeURIComponent(c._id);
            }
        }

        // الأطباء: الكارد بيفتح بروفايل الدكتور
        $('cpDoctors').innerHTML = doctors.map(function(d) {
            var href = 'doctor-profile.html?id=' + encodeURIComponent(d._id);
            return '<div class="col-md-6 col-lg-4">' + window.DCCards.card({
                href: href,
                image: d.image,
                title: d.name,
                pill: spec(d.specialization),
                meta: esc(spec(d.specialization)) + (d.experienceYears ? ' · ' + esc(d.experienceYears) + '+ سنوات خبرة' : '') +
                    (d.consultationFee ? '<br><i class="bi bi-cash-coin"></i> ' + esc(d.consultationFee) + ' جنيه' : ''),
                rating: d.rating,
                reviewCount: d.reviewCount,
                actions: '<a class="ah-dr-btn" href="' + esc(href) + '">' + cpT('الملف الشخصي', 'Profile') + '</a>' +
                    (isPatient ? '<a class="ah-dr-btn ah-dr-btn--ghost" href="booking.html?clinic=' + encodeURIComponent(c._id) + '&doctorId=' + encodeURIComponent(d._id) + '">' + cpT('احجز', 'Book') + '</a>' : '')
            }) + '</div>';
        }).join('');
        $('cpNoDoctors').classList.toggle('d-none', doctors.length > 0);
        $('cpNoDoctors').textContent = cpT('لا يوجد أطباء في هذه العيادة بعد.', 'No doctors in this clinic yet.');

        renderLinked(c);

        $('cpLoading').classList.add('d-none');
        $('cpContent').classList.remove('d-none');
        initReviews(c);
    }

    // ── التقييم: النجوم في الهيدر + قايمة التقييمات + فورم التقييم ──
    function starsHtml(rating) {
        var r = Math.max(0, Math.min(5, Number(rating) || 0));
        var html = '';
        for (var i = 1; i <= 5; i++) {
            if (i <= Math.floor(r)) html += '<i class="fas fa-star"></i>';
            else if (i === Math.floor(r) + 1 && r % 1 >= 0.25) html += '<i class="fas fa-star-half-alt"></i>';
            else html += '<i class="far fa-star"></i>';
        }
        return html;
    }

    function renderClinicRating(c) {
        var box = $('cpRating');
        if (!box) return;
        var rating = Number(c.rating) || 0;
        var count = Number(c.reviewCount) || 0;
        box.innerHTML = count
            ? '<span class="dp-stars" aria-label="' + rating + ' / 5">' + starsHtml(rating) + '</span>' +
              '<span class="dp-rating-value">' + rating.toFixed(1) + '</span>' +
              '<span class="dp-review-count">(' + count + ' ' + cpT('تقييمات', 'reviews') + ')</span>'
            : '<span class="dp-review-count">' + cpT('لسه مفيش تقييمات', 'No ratings yet') + '</span>';
    }

    function reviewCard(r) {
        var date = '';
        try {
            date = new Intl.DateTimeFormat(window.CWI18n && CWI18n.isEn && CWI18n.isEn() ? 'en-GB' : 'ar-EG',
                { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(r.createdAt));
        } catch (e) { date = ''; }
        return '<article class="cw-review">' +
            '<div class="cw-review__head">' +
                '<span class="cw-review__name">' + esc(r.patientName || cpT('مريض', 'Patient')) + '</span>' +
                '<span class="cw-review__stars" aria-label="' + esc(r.rating + ' / 5') + '">' + starsHtml(r.rating) + '</span>' +
            '</div>' +
            '<p class="cw-review__text">' + esc(r.comment) + '</p>' +
            (date ? '<time class="cw-review__date">' + esc(date) + '</time>' : '') +
        '</article>';
    }

    async function loadReviews(c) {
        var listEl = $('cpReviewsList');
        var summaryEl = $('cpReviewsSummary');
        if (!listEl) return;
        try {
            var res = await fetch(API + '/api/reviews?providerId=' + encodeURIComponent(c._id));
            var data = await res.json();
            var reviews = data.reviews || [];
            var summary = data.summary || { rating: 0, count: 0 };
            if (summaryEl) {
                summaryEl.textContent = summary.count
                    ? cpT('متوسط ' + Number(summary.rating).toFixed(1) + ' من 5 (' + summary.count + ' تقييم)',
                          'Average ' + Number(summary.rating).toFixed(1) + ' of 5 (' + summary.count + ' reviews)')
                    : '';
            }
            listEl.innerHTML = reviews.length
                ? reviews.map(reviewCard).join('')
                : '<p class="text-muted mb-0">' + cpT('لسه مفيش تقييمات — كن أول من يقيّم.', 'No reviews yet — be the first to rate.') + '</p>';
        } catch (e) {
            listEl.innerHTML = '<p class="text-muted mb-0">' + cpT('تعذّر تحميل التقييمات.', 'Could not load the reviews.') + '</p>';
        }
    }

    function initReviews(c) {
        var form = $('cpReviewForm');
        var notice = $('cpReviewNotice');
        if (!form || !notice) return;

        void loadReviews(c);

        var sessionToken = localStorage.getItem('token') || sessionStorage.getItem('token');
        var sessionUser = user;
        var sessionRole = sessionUser && (sessionUser.userType || sessionUser.role);

        if (!sessionToken || !sessionUser) {
            form.classList.add('d-none');
            notice.innerHTML = '<div class="cw-alert cw-alert--info"><i class="bi bi-info-circle-fill" aria-hidden="true"></i><div>' +
                cpT('التقييم متاح للمرضى المسجّلين. ', 'Rating is for signed-in patients. ') +
                '<a class="alert-link" href="login.html">' + cpT('سجّل الدخول', 'Sign in') + '</a></div></div>';
            return;
        }
        if (sessionRole !== 'patient') {
            form.classList.add('d-none');
            notice.innerHTML = '<div class="cw-alert cw-alert--info"><i class="bi bi-info-circle-fill" aria-hidden="true"></i><div>' +
                cpT('التقييم متاح لحسابات المرضى بس.', 'Only patient accounts can rate.') + '</div></div>';
            return;
        }

        form.classList.remove('d-none');
        notice.innerHTML = '';

        // المريض اللي حضَر هنا ولسه مقيّمش: تنبيه صغير فوق الفورم (التقييم مفتوح برضه)
        if (window.CWReviewPrompt) {
            CWReviewPrompt.pending().then(function(list) {
                var hit = (list || []).filter(function(p) {
                    return p.target === 'provider' && String(p.providerId) === String(c._id);
                })[0];
                if (!hit) return;
                var when = hit.appointmentDate ? (window.CWI18n ? CWI18n.date(hit.appointmentDate) : hit.appointmentDate) : '';
                notice.innerHTML =
                    '<div class="cw-alert cw-alert--success"><i class="bi bi-check-circle-fill" aria-hidden="true"></i><div>' +
                        '<strong>' + cpT('حضورك اتأكد بالـ QR', 'Your check-in was confirmed by QR') + '</strong> ' +
                        (when
                            ? cpT('يوم ' + when + '. قيّم زيارتك من الفورم تحت، رأيك بيساعد غيرك.',
                                  'on ' + when + '. Rate your visit below — it helps others.')
                            : cpT('قيّم زيارتك من الفورم تحت، رأيك بيساعد غيرك.',
                                  'Rate your visit below — it helps others.')) +
                    '</div></div>';
            });
        }

        // onsubmit بدل addEventListener عشان إعادة رسم الصفحة (تغيير اللغة) ماتكررش الـ handler
        form.onsubmit = async function(e) {
            e.preventDefault();
            var ratingEl = form.querySelector('input[name="cpRating"]:checked');
            var commentEl = $('cpReviewComment');
            var ratingErr = $('cpRatingError');
            var commentErr = $('cpCommentError');
            var btn = $('cpReviewSubmit');

            if (ratingErr) ratingErr.textContent = '';
            if (commentErr) commentErr.textContent = '';
            if (commentEl) commentEl.classList.remove('is-invalid');

            var ok = true;
            if (!ratingEl) {
                if (ratingErr) ratingErr.textContent = cpT('اختار من نجمة لخمس نجوم.', 'Pick a rating from one to five stars.');
                ok = false;
            }
            var comment = commentEl ? commentEl.value.trim() : '';
            if (comment.length < 10) {
                if (commentErr) commentErr.textContent = cpT('اكتب تعليق من ١٠ حروف على الأقل.', 'Write at least 10 characters.');
                if (commentEl) commentEl.classList.add('is-invalid');
                ok = false;
            }
            if (!ok) return;

            if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = cpT('جاري الإرسال...', 'Sending...'); }

            try {
                var res = await fetch(API + '/api/reviews', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessionToken },
                    body: JSON.stringify({ providerId: c._id, rating: Number(ratingEl.value), comment: comment })
                });
                var json = await res.json();
                if (!res.ok) throw Object.assign(new Error(json.message || cpT('التقييم ما اتحفظش', 'Rating was not saved')), { data: json });

                notice.innerHTML = '<div class="cw-alert cw-alert--success"><i class="bi bi-check-circle-fill" aria-hidden="true"></i><div>' +
                    (json.updated ? cpT('تم تحديث تقييمك. شكرًا لك!', 'Your rating was updated. Thank you!') : cpT('تم حفظ تقييمك. شكرًا لك!', 'Your rating was saved. Thank you!')) +
                    '</div></div>';
                form.reset();

                if (json.providerRating) {
                    renderClinicRating({ rating: json.providerRating.rating, reviewCount: json.providerRating.reviewCount });
                }
                await loadReviews(c);
                if (window.CWReviewPrompt) void CWReviewPrompt.refresh();
            } catch (err) {
                notice.innerHTML = '<div class="cw-alert cw-alert--danger"><i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><div>' +
                    esc(err.message || cpT('حصل خطأ، جرّب تاني.', 'Something went wrong, try again.')) + '</div></div>';
                if (err.data && err.data.field === 'rating' && ratingErr) ratingErr.textContent = err.message;
                if (err.data && err.data.field === 'comment' && commentErr) commentErr.textContent = err.message;
            } finally {
                if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || btn.textContent; }
            }
        };
    }

    // ── طلب الانضمام: حسابات الدكاتره بس ────────────────────────
    // المريض مبقى يقدر يبعت طلب انضمام (الحجز هو طريقه الوحيد)، والعيادة
    // مايقدّمش لنفسها. اللي بيشوف الفورم ويبعت هو حساب دكتور مسجّل دخول.
    function state(type, html) {
        var host = $('cpApplyState');
        if (!host) return;
        var kind = type === 'secondary' ? 'info' : (type === 'error' ? 'danger' : type);
        host.innerHTML = '<div class="cw-alert cw-alert--' + kind + '" role="alert">' +
            '<i class="bi ' + (window.CWAlert ? CWAlert.icon(kind) : 'bi-info-circle-fill') + '" aria-hidden="true"></i>' +
            '<div>' + html + '</div></div>';
    }

    function showForm(show) { $('cpApplyForm').classList.toggle('d-none', !show); }

    async function setupApply(clinic) {
        showForm(false);
        // التخصص ملك العيادة: بنعرضه للدكتور بدل ما يختاره بنفسه
        var specEl = $('cpApplySpec');
        if (specEl) {
            specEl.textContent = clinic.specialization
                ? cpT('التخصص: ' + spec(clinic.specialization), 'Specialty: ' + clinic.specialization)
                : '';
            specEl.classList.toggle('d-none', !clinic.specialization);
        }
        var regLink = 'reg.html?type=doctor&clinic=' + encodeURIComponent(clinic._id);
        if (!token || !user) {
            return state('info',
                cpT('دكتور؟', 'A doctor?') + ' <a class="alert-link" href="' + regLink + '">' + cpT('سجّل كدكتور في العيادة دي', 'Register as a doctor here') + '</a> · ' +
                cpT('عندك حساب؟', 'Have an account?') + ' <a class="alert-link" href="login.html">' + cpT('تسجيل الدخول', 'Sign in') + '</a>.');
        }
        if (role === 'clinic') return state('info', cpT('حساب العيادة مايقدرش يقدّم كدكتور.', 'A clinic account cannot apply as a doctor.'));
        // المريض: مفيش طلب انضمام — الحجز هو الطريق الوحيد
        if (role !== 'doctor') {
            return state('info', cpT('طلب الانضمام للعيادة متاح لحسابات الدكاتره بس.', 'Joining a clinic is for doctor accounts only.') + ' ' +
                cpT('لو انت دكتور', 'If you are a doctor') + ' <a class="alert-link" href="' + regLink + '">' + cpT('سجّل من هنا', 'register here') + '</a>.');
        }

        var info;
        try {
            var res = await fetch(API + '/api/doctors/my-request', { headers: { Authorization: 'Bearer ' + token } });
            if (res.status === 401) {
                return state('warning', cpT('الجلسة انتهت.', 'Your session ended.') + ' <a class="alert-link" href="login.html">' + cpT('سجّل الدخول تاني', 'Sign in again') + '</a>');
            }
            info = await res.json();
        } catch (e) {
            return state('danger', cpT('تعذّر الاتصال بالسيرفر', 'Could not reach the server'));
        }

        var r = info.request;
        if (r && r.status === 'pending') {
            return state('info', cpT('طلبك لـ', 'Your request to') + ' <strong>' + esc(r.clinicName) + '</strong> ' + cpT('لسه تحت المراجعة.', 'is still under review.'));
        }
        if (r && r.status === 'rejected') {
            state('warning', cpT('العيادة رفضت طلبك السابق', 'The clinic rejected your last request') + (r.rejectionReason ? ': ' + esc(r.rejectionReason) : '') + '. ' + cpT('ممكن تقدّم تاني.', 'You can apply again.'));
        }
        showForm(true);
    }

    function msg(type, text) {
        var host = $('cpApplyMsg');
        if (!host) return;
        var kind = type === 'error' ? 'danger' : type;
        host.innerHTML = '<div class="cw-alert cw-alert--' + kind + '" role="alert">' +
            '<i class="bi ' + (window.CWAlert ? CWAlert.icon(kind) : 'bi-info-circle-fill') + '" aria-hidden="true"></i>' +
            '<div>' + esc(text) + '</div></div>';
    }

    function bindForm() {
        if (!$('dCerts') || !$('cpApplyForm')) return;
        $('dCerts').addEventListener('change', function() {
            $('dCertsList').textContent = Array.prototype.map.call(this.files, function(f) { return f.name; }).join(' ، ');
        });

        $('cpApplyForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            var files = $('dCerts').files;
            if (!files.length) return msg('warning', cpT('ارفع شهادة واحدة على الأقل', 'Upload at least one certificate'));
            if (files.length > 5) return msg('warning', cpT('الحد الأقصى 5 شهادات', 'Up to 5 certificates'));
            for (var i = 0; i < files.length; i++) {
                if (files[i].size > 5 * 1024 * 1024) return msg('warning', cpT('الملف "' + files[i].name + '" أكبر من 5 ميجا', 'The file "' + files[i].name + '" is larger than 5 MB'));
            }

            var fd = new FormData();
            fd.append('clinicId', clinicId);
            fd.append('jobTitle', $('dTitle').value.trim());
            fd.append('experienceYears', $('dExp').value);
            fd.append('licenseNumber', $('dLicense').value.trim());
            fd.append('phone', $('dPhone').value.trim());
            fd.append('bio', $('dBio').value.trim());
            for (var j = 0; j < files.length; j++) fd.append('certificates', files[j]);

            var btn = $('cpApplyBtn');
            btn.disabled = true;
            try {
                var res = await fetch(API + '/api/doctors/apply', {
                    method: 'POST',
                    headers: { Authorization: 'Bearer ' + token },
                    body: fd
                });
                var json = await res.json();
                if (!res.ok) { msg('danger', json.error || cpT('حصل خطأ', 'Something went wrong')); btn.disabled = false; return; }
                $('cpApplyForm').reset();
                $('cpApplyMsg').innerHTML = '';
                showForm(false);
                state('success', esc(json.message));
            } catch (err) {
                msg('danger', cpT('تعذّر الاتصال بالسيرفر', 'Could not reach the server'));
                btn.disabled = false;
            }
        });
    }

    // تغيير اللغة: نعيد رسم بيانات العيادة
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() { try { void loadClinic(); } catch (e) {} });
    }

    // في React العناصر بتظهر بعد تحميل السكريبت، فبنستنى لحد ما تترسم
    var tries = 0;
    (function wait() {
        if ($('cpName')) {
            bindForm();
            loadClinic();
            return;
        }
        if (++tries < 100) setTimeout(wait, 50);
    })();
})();
