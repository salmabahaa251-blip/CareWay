// Doctor profile page — البيانات بتتجاب من السيرفر (GET /api/doctors/:id)
// مفيش كتالوج ثابت: أي دكتور بيتعرض هنا لازم يكون حساب حقيقي في الداتابيز.

var DP_DEFAULT_IMAGE = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#BDE4E9"/>' +
    '<circle cx="60" cy="46" r="22" fill="#198DA0"/><path d="M16 120c0-26 20-44 44-44s44 18 44 44z" fill="#198DA0"/></svg>'
);

function dpIsEn() {
    return localStorage.getItem('lang') === 'en' || document.documentElement.lang === 'en';
}

function dpT(ar, en) {
    return dpIsEn() ? en : ar;
}

// أسماء التخصص والأيام والأرقام من JS/i18n.js (نسخة واحدة للموقع)
function dpSpec(value) {
    return window.CWI18n ? CWI18n.spec(value) : (value || '');
}

function dpDay(key) {
    if (window.CWI18n) return CWI18n.day(key);
    return key || '';
}

function dpNum(value) {
    return window.CWI18n ? CWI18n.num(value) : String(value == null ? '' : value);
}

function dpTime(value) {
    return window.CWI18n ? CWI18n.time(value) : String(value || '');
}

function dpEscape(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function(ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
}

function dpStars(rating) {
    var r = Math.max(0, Math.min(5, Number(rating) || 0));
    var html = '';
    for (var i = 1; i <= 5; i++) {
        if (i <= Math.floor(r)) html += '<i class="fas fa-star"></i>';
        else if (i === Math.floor(r) + 1 && r % 1 >= 0.25) html += '<i class="fas fa-star-half-alt"></i>';
        else html += '<i class="far fa-star"></i>';
    }
    return html;
}

function dpImageUrl(src) {
    if (!src) return DP_DEFAULT_IMAGE;
    if (window.DCApi) return DCApi.imageUrl(src) || DP_DEFAULT_IMAGE;
    return src;
}

document.addEventListener('DOMContentLoaded', function() {
    var params = new URLSearchParams(window.location.search);
    var doctorId = params.get('id');
    var notFoundEl = document.getElementById('dpNotFound');
    var profileEl = document.getElementById('dpProfile');

    if (!doctorId) {
        if (notFoundEl) notFoundEl.classList.remove('d-none');
        return;
    }

    if (typeof DCApi === 'undefined') {
        if (notFoundEl) notFoundEl.classList.remove('d-none');
        return;
    }

    DCApi.doctor(doctorId)
        .then(function(doctor) {
            if (!doctor) throw new Error('not found');
            renderDoctor(doctor);
        })
        .catch(function() {
            if (notFoundEl) notFoundEl.classList.remove('d-none');
        });

    // تغيير اللغة: نعيد رسم البروفايل
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() {
            DCApi.doctor(doctorId).then(function(d) { if (d) renderDoctor(d); }).catch(function() {});
        });
    }

    function renderDoctor(doctor) {
        if (!profileEl) return;
        profileEl.classList.remove('d-none');

        document.title = dpT('العيادة الرقمية | ', 'Care Way | ') + doctor.name;

        document.getElementById('dpName').textContent = doctor.name || '-';
        document.getElementById('dpSpecialization').textContent = dpSpec(doctor.specialization);
        document.getElementById('dpClinic').textContent = doctor.clinicName || dpT('عيادة', 'Clinic');

        var img = document.getElementById('dpImage');
        img.src = dpImageUrl(doctor.image);
        img.alt = doctor.name || '';
        img.onerror = function() { this.onerror = null; this.src = DP_DEFAULT_IMAGE; };

        var bio = document.getElementById('dpBio');
        if (doctor.bio) {
            bio.textContent = window.CWI18n ? CWI18n.text(doctor.bio) : doctor.bio;
            bio.classList.remove('fst-italic');
        } else {
            bio.textContent = dpT('لا توجد نبذة عن الطبيب بعد.', 'No bio added for this doctor yet.');
            bio.classList.add('fst-italic');
        }

        // رابط موقع العيادة على خرائط جوجل (لو العيادة مسجلاه)
        var mapsWrap = document.getElementById('dpMapsWrap');
        var mapsLink = document.getElementById('dpMapsLink');
        var mapsTarget = doctor.clinicMapsUrl || doctor.mapsUrl;
        if (mapsWrap && mapsLink && mapsTarget) {
            mapsWrap.classList.remove('d-none');
            mapsLink.href = mapsTarget;
        }

        document.getElementById('dpExperience').textContent = dpNum(Number(doctor.experienceYears) || 0) + '+';
        document.getElementById('dpReviewCount').textContent = dpNum(Number(doctor.reviewCount) || 0);

        var ratingText = (Number(doctor.rating) || 0).toFixed(1);
        document.getElementById('dpRatingValue').textContent = ratingText;
        document.getElementById('dpRatingValue2').textContent = ratingText;
        var starsEl = document.getElementById('dpStars');
        starsEl.innerHTML = dpStars(doctor.rating);
        starsEl.setAttribute('aria-label', ratingText + ' / 5');

        // خدمات الطبيب: سجلات الدكاتره فيها التخصص (مفيش قايمة خدمات منفصلة)
        var services = doctor.specialization ? [dpSpec(doctor.specialization)] : [];
        document.getElementById('dpServicesCount').textContent = services.length;
        document.getElementById('dpServicesList').innerHTML = services.length ?
            services.map(function(service) {
                return '<span class="dp-service-tag">' + dpEscape(service) + '</span>';
            }).join('') :
            '<p class="text-muted mb-0">' + dpEscape(dpT('غير محدد', 'Not specified')) + '</p>';

        // زرار الحجز: بيروح لصفحة الحجز بالعيادة والدكتور الحقيقيين
        var bookBtn = document.getElementById('dpBookBtn');
        if (bookBtn) {
            // الحجز للمرضى بس — الدكتور والعيادة والمعمل مايحجزوش
            var sessionUser = null;
            try { sessionUser = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null'); } catch (e) {}
            var sessionRole = sessionUser && (sessionUser.userType || sessionUser.role);
            var canBook = window.CWAccess ? CWAccess.canBook() : (!sessionUser || sessionRole === 'patient');
            if (!canBook) {
                bookBtn.classList.add('d-none');
            } else {
                bookBtn.href = 'booking.html?clinic=' + encodeURIComponent(doctor.clinicId || '') +
                    '&doctorId=' + encodeURIComponent(doctor._id);
            }
        }

        var scheduleEl = document.getElementById('dpSchedule');
        var days = Object.entries(doctor.schedule || {}).filter(function(entry) {
            return Array.isArray(entry[1]) && entry[1].length;
        });
        if (!days.length) {
            scheduleEl.innerHTML = '<p class="text-muted mb-0">' +
                dpEscape(dpT('المواعيد بتتحدد عند الحجز.', 'Schedule available upon booking.')) + '</p>';
        } else {
            scheduleEl.innerHTML = days.map(function(entry) {
                var day = entry[0];
                var slots = entry[1];
                var label = dpDay(day);
                return (
                    '<div class="dp-schedule-row">' +
                        '<span class="dp-schedule-day">' + dpEscape(label) + '</span>' +
                        '<span class="dp-schedule-time"><bdi>' + dpEscape(slots.map(dpTime).join('، ')) + '</bdi></span>' +
                    '</div>'
                );
            }).join('');
        }

        initReviews(doctor);
    }
});

// ── التقييمات: قراءة + عرض + تقديم تقييم جديد ────────────────
function dpReviewCard(review) {
    var stars = '';
    for (var i = 1; i <= 5; i++) stars += i <= review.rating ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>';
    var date = '';
    try {
        date = new Intl.DateTimeFormat(dpIsEn() ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(review.createdAt));
    } catch (e) { date = ''; }
    return '<article class="cw-review">' +
        '<div class="cw-review__head">' +
            '<span class="cw-review__name">' + dpEscape(review.patientName || dpT('مريض', 'Patient')) + '</span>' +
            '<span class="cw-review__stars" aria-label="' + dpEscape(review.rating + ' / 5') + '">' + stars + '</span>' +
        '</div>' +
        (review.verified ? '<span class="cw-chip cw-chip--ok">' + dpEscape(dpT('تقييم من حجز حقيقي', 'Verified booking')) + '</span>' : '') +
        '<p class="cw-review__text">' + dpEscape(review.comment) + '</p>' +
        (date ? '<time class="cw-review__date">' + dpEscape(date) + '</time>' : '') +
    '</article>';
}

async function loadReviews(doctor) {
    var listEl = document.getElementById('dpReviewsList');
    var summaryEl = document.getElementById('dpReviewsSummary');
    if (!listEl || !window.DCApi) return;

    try {
        var data = await DCApi.request('/reviews?doctorId=' + encodeURIComponent(doctor._id), { auth: false });
        var reviews = data.reviews || [];
        var summary = data.summary || { rating: 0, count: 0 };

        if (summaryEl) {
            summaryEl.textContent = summary.count
                ? dpT('متوسط ' + Number(summary.rating).toFixed(1) + ' من 5 (' + summary.count + ' تقييم)',
                      'Average ' + Number(summary.rating).toFixed(1) + ' of 5 (' + summary.count + ' reviews)')
                : '';
        }

        listEl.innerHTML = reviews.length
            ? reviews.map(dpReviewCard).join('')
            : '<p class="text-muted mb-0">' + dpEscape(dpT('لا توجد تقييمات بعد — كن أول من يقيّم.', 'No reviews yet — be the first to rate.')) + '</p>';
    } catch (e) {
        listEl.innerHTML = '<p class="text-muted mb-0">' + dpEscape(dpT('تعذّر تحميل التقييمات.', 'Could not load the reviews.')) + '</p>';
    }
}

function initReviews(doctor) {
    var form = document.getElementById('dpReviewForm');
    var noticeEl = document.getElementById('dpReviewNotice');
    if (!form || !noticeEl) return;

    var sessionUser = null;
    try { sessionUser = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null'); } catch (e) { sessionUser = null; }
    var role = sessionUser && (sessionUser.userType || sessionUser.role);
    var token = localStorage.getItem('token') || sessionStorage.getItem('token');

    void loadReviews(doctor);

    if (!token || !sessionUser) {
        form.classList.add('d-none');
        noticeEl.innerHTML = '<div class="cw-alert cw-alert--info"><i class="bi bi-info-circle-fill" aria-hidden="true"></i><div>' +
            dpEscape(dpT('التقييم متاح للمرضى المسجّلين. ', 'Rating is for signed-in patients. ')) +
            '<a class="alert-link" href="login.html">' + dpEscape(dpT('سجّل الدخول', 'Sign in')) + '</a>' +
            '</div></div>';
        return;
    }
    if (role !== 'patient') {
        form.classList.add('d-none');
        noticeEl.innerHTML = '<div class="cw-alert cw-alert--info"><i class="bi bi-info-circle-fill" aria-hidden="true"></i><div>' +
            dpEscape(dpT('التقييم متاح لحسابات المرضى بس.', 'Only patient accounts can rate.')) +
            '</div></div>';
        return;
    }

    // المريض اللي حضَر عنده ولسه مقيّمش: تنبيه صغير فوق الفورم.
    // التقييم نفسه مفتوح في أي وقت — التنبيه بس بيقول له إن زيارته اتأكدت.
    if (window.CWReviewPrompt) {
        CWReviewPrompt.pending().then(function(list) {
            var hit = (list || []).filter(function(p) {
                return p.target === 'doctor' && String(p.doctorId) === String(doctor._id);
            })[0];
            if (!hit || !noticeEl) return;
            var when = hit.appointmentDate ? (window.CWI18n ? CWI18n.date(hit.appointmentDate) : hit.appointmentDate) : '';
            noticeEl.innerHTML =
                '<div class="cw-alert cw-alert--success"><i class="bi bi-check-circle-fill" aria-hidden="true"></i><div>' +
                    '<strong>' + dpEscape(dpT('حضورك اتأكد بالـ QR', 'Your check-in was confirmed by QR')) + '</strong> ' +
                    dpEscape(when
                        ? dpT('يوم ' + when + '. قيّم زيارتك من الفورم تحت، رأيك بيساعد مرضى تانيين.',
                              'on ' + when + '. Rate your visit below — it helps other patients.')
                        : dpT('قيّم زيارتك من الفورم تحت، رأيك بيساعد مرضى تانيين.',
                              'Rate your visit below — it helps other patients.')) +
                '</div></div>';
        });
    }

    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        var ratingInput = form.querySelector('input[name="dpRating"]:checked');
        var commentInput = document.getElementById('dpReviewComment');
        var ratingError = document.getElementById('dpRatingError');
        var commentError = document.getElementById('dpCommentError');
        var submitBtn = document.getElementById('dpReviewSubmit');

        if (ratingError) ratingError.textContent = '';
        if (commentError) commentError.textContent = '';
        if (commentInput) commentInput.classList.remove('is-invalid');

        var ok = true;
        if (!ratingInput) {
            if (ratingError) ratingError.textContent = dpT('اختار من نجمة لخمس نجوم.', 'Pick a rating from one to five stars.');
            ok = false;
        }
        var comment = commentInput ? commentInput.value.trim() : '';
        if (comment.length < 10) {
            if (commentError) commentError.textContent = dpT('اكتب تعليق من ١٠ حروف على الأقل.', 'Write at least 10 characters.');
            if (commentInput) commentInput.classList.add('is-invalid');
            ok = false;
        }
        if (!ok) return;

        if (submitBtn) { submitBtn.disabled = true; submitBtn.dataset.label = submitBtn.textContent; submitBtn.textContent = dpT('جاري الإرسال...', 'Sending...'); }

        try {
            var res = await DCApi.request('/reviews', {
                method: 'POST',
                body: {
                    providerId: doctor.clinicId || '',
                    doctorId: doctor._id,
                    rating: Number(ratingInput.value),
                    comment: comment
                }
            });

            noticeEl.innerHTML = '<div class="cw-alert cw-alert--success"><i class="bi bi-check-circle-fill" aria-hidden="true"></i><div>' +
                dpEscape(res.updated
                    ? dpT('تم تحديث تقييمك. شكرًا لك!', 'Your rating was updated. Thank you!')
                    : dpT('تم حفظ تقييمك. شكرًا لك!', 'Your rating was saved. Thank you!')) +
                '</div></div>';

            form.reset();

            // متوسط التقييم في الصفحة بيتحدّث من بيانات السيرفر نفسها
            if (res.doctorRating) {
                var ratingText = Number(res.doctorRating.rating || 0).toFixed(1);
                var v1 = document.getElementById('dpRatingValue');
                var v2 = document.getElementById('dpRatingValue2');
                var c = document.getElementById('dpReviewCount');
                var starsEl = document.getElementById('dpStars');
                if (v1) v1.textContent = ratingText;
                if (v2) v2.textContent = ratingText;
                if (c) c.textContent = dpNum(res.doctorRating.reviewCount);
                if (starsEl) starsEl.innerHTML = dpStars(res.doctorRating.rating);
            }
            await loadReviews(doctor);
            if (window.CWReviewPrompt) void CWReviewPrompt.refresh();
        } catch (err) {
            noticeEl.innerHTML = '<div class="cw-alert cw-alert--danger"><i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><div>' +
                dpEscape(err.message || dpT('التقييم ما اتحفظش، جرّب تاني.', 'Your rating was not saved, try again.')) +
                '</div></div>';
            if (err.data && err.data.field === 'rating' && ratingError) ratingError.textContent = err.message;
            if (err.data && err.data.field === 'comment' && commentError) commentError.textContent = err.message;
        } finally {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.label || submitBtn.textContent; }
        }
    });
}
