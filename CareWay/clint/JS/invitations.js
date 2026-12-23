// دعوات العيادات للدكاتره (العكس بتاع طلب الانضمام).
// بيتحمّل في صفحة البروفايل: بيدخل كارت "دعوة دكتور" جوه #manageClinicDoctors،
// وبيملي #doctorInvitationsBody لدعوات العيادات اللي وصلت للدكتور.
(function() {
    var store = localStorage.getItem('token') ? localStorage : sessionStorage;
    var token = store.getItem('token');
    var user = null;
    try { user = JSON.parse(store.getItem('user') || localStorage.getItem('user') || 'null'); } catch (e) {}
    if (!token || !user) return;

    var ROLE = user.userType || user.role;
    if (ROLE !== 'clinic' && ROLE !== 'doctor') return;

    var API = window.DCApi.base();

    var STATUS_AR = { pending: 'قيد المراجعة', approved: 'معتمدة', rejected: 'مرفوضة', accepted: 'مقبولة', cancelled: 'ملغاة' };

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function img(src) {
        if (!src) return '';
        return /^(https?:|data:)/.test(src) ? src : API.replace(/\/api$/, '') + src;
    }

    async function api(path, opts) {
        opts = opts || {};
        var headers = Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {});
        var body = opts.body;
        if (body && !(body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify(body);
        }
        var res = await fetch(API + path, { method: opts.method || 'GET', headers: headers, body: body });
        var data = {};
        try { data = await res.json(); } catch (e) {}
        if (!res.ok) {
            var err = new Error(data.error || data.message || 'حصل خطأ');
            err.status = res.status;
            throw err;
        }
        return data;
    }

    // ── دعوة دكتور (للعيادات بس) ────────────────────────────────
    function renderInviteDoctor() {
        var host = document.getElementById('clinicJoinRequests');
        if (!host || document.getElementById('invInviteCard')) return;
        var card = document.createElement('div');
        card.id = 'invInviteCard';
        card.className = 'dp-card mb-4';
        card.innerHTML =
            '<h5 class="dp-card-title">دعوة دكتور للانضمام</h5>' +
            '<p class="small text-muted">اختار دكتور من القايمة وابعتله دعوة. لو قبل، حسابه هيتنسب لعيادتك على طول وبياخد تخصص العيادة.</p>' +
            '<div class="row g-3 align-items-end">' +
            '<div class="col-md-7"><label class="form-label">الدكتور</label><select class="form-select" id="invDoctor"><option value="">جاري تحميل الدكاتره...</option></select></div>' +
            '<div class="col-md-3"><label class="form-label">رسالة (اختياري)</label><input class="form-control" id="invMessage" maxlength="500" placeholder="انضم لفريقنا" data-en-placeholder="Join our team" data-ar-placeholder="انضم لفريقنا" /></div>' +
            '<div class="col-md-2"><button class="btn btn-primary w-100" type="button" id="invSend">إرسال الدعوة</button></div>' +
            '</div>' +
            '<div id="invMsg" class="mt-3"></div>' +
            '<h6 class="dp-card-title mt-4">دعوات بعتها</h6><div id="invList"><p class="text-muted mb-0">جاري التحميل...</p></div>';
        host.insertBefore(card, host.firstChild);

        var select = document.getElementById('invDoctor');
        function loadDoctors() {
            api('/clinics/me/doctor-directory').then(function(d) {
                var list = (d.doctors || []).filter(function(x) { return !x.inMyClinic; });
                if (!list.length) {
                    select.innerHTML = '<option value="">مفيش دكاتره متاحين</option>';
                    return;
                }
                select.innerHTML = '<option value="">اختار الدكتور</option>' + list.map(function(x) {
                    var label = x.name + (x.specialization ? ' — ' + x.specialization : '') + (x.clinicName ? ' (في ' + x.clinicName + ')' : '') + (x.invited ? ' — دعوة مرسلة' : '');
                    return '<option value="' + esc(x._id) + '"' + (x.invited ? ' disabled' : '') + '>' + esc(label) + '</option>';
                }).join('');
            }).catch(function(err) {
                select.innerHTML = '<option value="">' + esc(err.message) + '</option>';
            });
        }

        function loadInvitations() {
            api('/clinics/me/invitations').then(function(d) {
                var rows = d.invitations || [];
                var el = document.getElementById('invList');
                el.innerHTML = rows.length ? rows.map(function(i) {
                    return '<div class="d-flex align-items-center gap-2 border rounded-3 p-2 mb-2">' +
                        '<img src="' + esc(img(i.doctor.image)) + '" alt="" style="width:38px;height:38px;object-fit:cover;border-radius:50%">' +
                        '<div class="flex-grow-1"><strong>' + esc(i.doctor.name) + '</strong> <span class="small text-muted">' + esc(i.doctor.specialization) + '</span></div>' +
                        '<span class="pr-status pr-status--' + esc(i.status) + '">' + esc(STATUS_AR[i.status] || i.status) + '</span>' +
                        (i.status === 'pending' ? '<button class="btn btn-outline-danger btn-sm" data-inv-cancel="' + esc(i._id) + '">إلغاء</button>' : '') +
                        '</div>';
                }).join('') : '<p class="text-muted mb-0">مفيش دعوات مرسلة.</p>';
            }).catch(function(err) {
                document.getElementById('invList').innerHTML = '<div class="alert alert-danger mb-0">' + esc(err.message) + '</div>';
            });
        }

        document.getElementById('invSend').addEventListener('click', async function() {
            var box = document.getElementById('invMsg');
            box.innerHTML = '';
            if (!select.value) {
                box.innerHTML = '<div class="alert alert-warning mb-0">اختار الدكتور الأول</div>';
                return;
            }
            try {
                await api('/clinics/me/invitations', { method: 'POST', body: { doctorId: select.value, message: document.getElementById('invMessage').value.trim() } });
                box.innerHTML = '<div class="alert alert-success mb-0">تم إرسال الدعوة للدكتور.</div>';
                document.getElementById('invMessage').value = '';
                loadDoctors();
                loadInvitations();
            } catch (err) {
                box.innerHTML = '<div class="alert alert-danger mb-0">' + esc(err.message) + '</div>';
            }
        });

        card.addEventListener('click', async function(e) {
            var btn = e.target.closest('button[data-inv-cancel]');
            if (!btn) return;
            if (!confirm('إلغاء الدعوة؟')) return;
            try {
                await api('/clinics/me/invitations/' + btn.dataset.invCancel, { method: 'DELETE' });
                loadDoctors();
                loadInvitations();
            } catch (err) {
                alert(err.message);
            }
        });

        loadDoctors();
        loadInvitations();
    }

    // ── دعوات العيادات (للدكتور) ────────────────────────────────
    async function renderDoctorInvitations(host) {
        host.innerHTML = '<div class="dp-card mb-4"><h5 class="dp-card-title">دعوات العيادات</h5>' +
            '<p class="small text-muted">لما عيادة تبعتلك دعوة، هتلاقيها هنا. لو قبلت، حسابك هيتنسب للعيادة وتظهر في صفحتها.</p>' +
            '<div id="invInbox"><p class="text-muted mb-0">جاري التحميل...</p></div></div>';

        try {
            var data = await api('/doctors/me/invitations');
            var rows = data.invitations || [];
            var box = document.getElementById('invInbox');
            if (!rows.length) {
                box.innerHTML = '<p class="text-muted mb-0">مفيش دعوات لسه.</p>';
                return;
            }
            box.innerHTML = rows.map(function(i) {
                var c = i.clinic || {};
                var pending = i.status === 'pending';
                return '<div class="pr-card">' +
                    '<div class="pr-card__head"><a class="pr-card__name" href="/HTML/clinic-profile.html?id=' + esc(c._id) + '">' + esc(c.name) + '</a>' +
                    '<span class="pr-status pr-status--' + esc(i.status) + '">' + esc(STATUS_AR[i.status] || i.status) + '</span></div>' +
                    (c.address ? '<div class="small text-muted"><i class="bi bi-geo-alt"></i> ' + esc(c.address) + '</div>' : '') +
                    (i.message ? '<p class="pr-message">' + esc(i.message) + '</p>' : '') +
                    (pending ? '<div class="pr-actions">' +
                        '<button class="btn btn-primary btn-sm" data-inv-act="accept" data-id="' + esc(i._id) + '">قبول</button>' +
                        '<button class="btn btn-outline-danger btn-sm" data-inv-act="reject" data-id="' + esc(i._id) + '">رفض</button></div>' : '') +
                    '</div>';
            }).join('');
        } catch (err) {
            document.getElementById('invInbox').innerHTML = '<div class="alert alert-danger mb-0">' + esc(err.message) + '</div>';
        }
    }

    async function onDoctorInvitationClick(e) {
        var btn = e.target.closest('button[data-inv-act]');
        if (!btn) return;
        var act = btn.dataset.invAct;
        try {
            if (act === 'accept' && !confirm('قبول الدعوة؟ هتنتسب للعيادة دي.')) return;
            await api('/doctors/me/invitations/' + btn.dataset.id + '/' + act, { method: 'PATCH' });
            // تحديث الجلسة المحلية (العيادة والتخصص بيتغيروا)
            try {
                var me = await api('/auth/me');
                if (me && me.user) {
                    var merged = Object.assign({}, user, me.user, { userType: 'doctor' });
                    store.setItem('user', JSON.stringify(merged));
                    if (localStorage.getItem('token')) localStorage.setItem('user', JSON.stringify(merged));
                }
            } catch (e) {}
            window.location.reload();
        } catch (err) {
            alert(err.message);
        }
    }

    // تغيير اللغة: نعيد رسم الدعوات
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() {
            try {
                if (document.getElementById('clinicJoinRequests')) {
                    var card = document.getElementById('invInviteCard');
                    if (card) card.remove();
                    renderInviteDoctor();
                }
            } catch (e) {}
            try {
                var dh = document.getElementById('doctorInvitationsBody') || document.getElementById('doctorInvitations');
                if (dh && ROLE === 'doctor') void renderDoctorInvitations(dh);
            } catch (e) {}
        });
    }

    // ── التركيب ─────────────────────────────────────────────────
    var tries = 0;
    (function wait() {
        var doctorHost = document.getElementById('doctorInvitationsBody') || document.getElementById('doctorInvitations');
        var clinicHost = document.getElementById('clinicJoinRequests');
        if (!clinicHost && !doctorHost) {
            if (++tries < 150) return setTimeout(wait, 100);
            return;
        }

        if (ROLE === 'clinic' && clinicHost) {
            renderInviteDoctor();
        }

        if (ROLE === 'doctor' && doctorHost) {
            renderDoctorInvitations(doctorHost);
            doctorHost.addEventListener('click', onDoctorInvitationClick);
        }
    })();
})();
