// لوحة طلبات انضمام الدكاتره داخل صفحة البروفايل لصاحب العيادة.
// بتتحط نفسها تلقائياً أعلى #manageClinicDoctors (أو داخل #clinicJoinRequests لو موجود).
(function() {
    var API = window.DCApi.origin();
    var store = localStorage.getItem('token') ? localStorage : sessionStorage;
    var token = store.getItem('token');
    var user = null;
    try { user = JSON.parse(store.getItem('user') || 'null'); } catch (e) {}
    if (!token || !user || (user.userType || user.role) !== 'clinic') return;

    function spec(s) { return window.CWI18n ? (CWI18n.spec(s) || '-') : (s || '-'); }

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function img(src) { return window.DCCards ? window.DCCards.imgSrc(src) : (!src ? '' : (/^https?:|^data:/.test(src) ? src : API + src)); }

    function api(path, opts) {
        opts = opts || {};
        opts.headers = Object.assign({ 'Authorization': 'Bearer ' + token }, opts.headers || {});
        return fetch(API + path, opts).then(function(r) {
            return r.json().then(function(j) {
                if (!r.ok) throw new Error(j.error || 'حصل خطأ');
                return j;
            });
        });
    }

    var panel;

    function mount() {
        var host = document.getElementById('clinicJoinRequests');
        if (!host) {
            var section = document.getElementById('manageClinicDoctors');
            if (!section) return false;
            host = document.createElement('div');
            host.id = 'clinicJoinRequests';
            section.insertBefore(host, section.firstChild);
        }
        host.innerHTML =
            '<div class="dp-card mb-4">' +
            '<h5 class="dp-card-title">طلبات انضمام الأطباء</h5>' +
            '<p class="small text-muted mb-3">لينك صفحة عيادتك للأطباء: <bdi><a id="crLink" href="#" target="_blank"></a></bdi></p>' +
            '<div id="crPending"></div>' +
            '<h6 class="dp-card-title mt-4 mb-2">أطباء العيادة</h6>' +
            '<div id="crApproved"></div>' +
            '</div>';
        panel = host;
        return true;
    }

    function certButtons(d) {
        if (!d.certificates || !d.certificates.length) return '<span class="small text-muted">لا توجد شهادات</span>';
        return d.certificates.map(function(c) {
            return '<button type="button" class="btn btn-sm btn-outline-secondary me-1 mb-1" data-act="cert" data-id="' + esc(d._id) + '" data-i="' + c.index + '">' +
                '<i class="bi bi-file-earmark-medical"></i> ' + esc(c.name || ('شهادة ' + (c.index + 1))) + '</button>';
        }).join('');
    }

    function pendingRow(d) {
        return '<div class="border rounded-3 p-3 mb-3">' +
            '<div class="d-flex flex-wrap align-items-start gap-3">' +
            '<img src="' + esc(img(d.image)) + '" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:50%">' +
            '<div class="flex-grow-1"><strong>' + esc(d.name) + '</strong>' +
            '<div class="small text-muted">' + esc(spec(d.specialization)) + (d.jobTitle ? ' — ' + esc(d.jobTitle) : '') + ' — ' + esc(d.experienceYears) + '+ سنوات خبرة</div>' +
            '<div class="small text-muted"><bdi>' + esc(d.email) + '</bdi> · <bdi>' + esc(d.phone || '-') + '</bdi>' +
            (d.licenseNumber ? ' · رخصة: <bdi>' + esc(d.licenseNumber) + '</bdi>' : '') + '</div>' +
            (d.bio ? '<div class="small mt-2">' + esc(d.bio) + '</div>' : '') +
            '<div class="mt-2">' + certButtons(d) + '</div></div>' +
            '<div class="d-flex gap-2">' +
            '<button class="btn btn-primary btn-sm" data-act="approve" data-id="' + esc(d._id) + '">قبول</button>' +
            '<button class="btn btn-outline-danger btn-sm" data-act="reject" data-id="' + esc(d._id) + '">رفض</button>' +
            '</div></div></div>';
    }

    function approvedRow(d) {
        return '<div class="d-flex align-items-center gap-3 border rounded-3 p-2 mb-2">' +
            '<img src="' + esc(img(d.image)) + '" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:50%">' +
            '<div class="flex-grow-1"><strong>' + esc(d.name) + '</strong> <span class="small text-muted">' + esc(spec(d.specialization)) + '</span></div>' +
            '<button class="btn btn-outline-danger btn-sm" data-act="remove" data-id="' + esc(d._id) + '">إزالة</button></div>';
    }

    async function refresh() {
        try {
            var r = await Promise.all([api('/api/clinics/me/requests?status=pending'), api('/api/clinics/me/requests?status=approved')]);
            document.getElementById('crPending').innerHTML = r[0].doctors.length ?
                r[0].doctors.map(pendingRow).join('') : '<p class="text-muted mb-0">لا توجد طلبات جديدة.</p>';
            document.getElementById('crApproved').innerHTML = r[1].doctors.length ?
                r[1].doctors.map(approvedRow).join('') : '<p class="text-muted mb-0">لا يوجد أطباء في العيادة بعد.</p>';
        } catch (e) {
            document.getElementById('crPending').innerHTML = '<div class="alert alert-danger mb-0">' + esc(e.message) + '</div>';
        }
    }

    // الشهادة محمية، فبنجيبها بالتوكن وبنفتحها في تاب جديد
    async function openCertificate(id, i) {
        var w = window.open('', '_blank'); // نفتح التاب الأول عشان الـ popup blocker
        try {
            var res = await fetch(API + '/api/clinics/me/requests/' + id + '/certificates/' + i, { headers: { Authorization: 'Bearer ' + token } });
            if (!res.ok) throw new Error('تعذّر فتح الشهادة');
            var blob = await res.blob();
            if (w) w.location = URL.createObjectURL(blob);
        } catch (err) {
            if (w) w.close();
            alert(err.message);
        }
    }

    async function onClick(e) {
        var btn = e.target.closest('button[data-act]');
        if (!btn) return;
        var id = btn.dataset.id;
        try {
            if (btn.dataset.act === 'cert') {
                return openCertificate(id, btn.dataset.i);
            } else if (btn.dataset.act === 'approve') {
                if (!confirm('الموافقة هتحوّل حساب المريض ده لحساب دكتور في عيادتك. متأكد؟')) return;
                await api('/api/clinics/me/doctors/' + id + '/approve', { method: 'PATCH' });
            } else if (btn.dataset.act === 'reject') {
                var reason = prompt('سبب الرفض (اختياري):');
                if (reason === null) return;
                await api('/api/clinics/me/doctors/' + id + '/reject', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ reason: reason })
                });
            } else if (btn.dataset.act === 'remove') {
                if (!confirm('إزالة الدكتور من العيادة؟ حسابه هيرجع حساب مريض.')) return;
                await api('/api/clinics/me/doctors/' + id, { method: 'DELETE' });
            }
            refresh();
        } catch (err) {
            alert(err.message);
        }
    }

    function start() {
        if (!mount()) return;
        panel.addEventListener('click', onClick);
        var id = user.id || user._id;
        if (id) {
            var url = new URL('/HTML/clinic-profile.html?id=' + id, location.href).href;
            var a = document.getElementById('crLink');
            a.href = url;
            a.textContent = url;
        }
        refresh();
    }

    // تغيير اللغة: نعيد رسم الطلبات
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() { try { void refresh(); } catch (e) {} });
    }

    // الصفحة في React: بنستنى لحد ما #manageClinicDoctors يتعمل
    var tries = 0;
    (function wait() {
        if (document.getElementById('manageClinicDoctors') || document.getElementById('clinicJoinRequests')) { start(); return; }
        if (++tries < 100) setTimeout(wait, 100);
    })();
})();