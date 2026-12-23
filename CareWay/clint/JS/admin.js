// لوحة الأدمن — كل البيانات من السيرفر (MongoDB) عن طريق /api/admin/*
(function() {
    // عنوان السيرفر من JS/api.js زي باقي الصفحات (يشتغل من الموبايل أو أي بورت من غير تعديل كود)
    var API = window.DCApi.origin();
    var $ = function(id) { return document.getElementById(id); };
    var store = localStorage.getItem('token') ? localStorage : sessionStorage;
    var token = store.getItem('token');
    if (!token) { location.href = 'login.html'; return; }

    var ROLE_AR = { patient: 'مريض', doctor: 'دكتور', clinic: 'عيادة', admin: 'أدمن' };
    var BK_AR = { Confirmed: 'مؤكد', CheckedIn: 'تم الحضور', Cancelled: 'ملغي' };
    var BK_CLS = { Confirmed: 'primary', CheckedIn: 'success', Cancelled: 'secondary' };
    var ACTION_AR = {
        'user.update': 'تعديل حساب',
        'user.suspend': 'إيقاف حساب',
        'user.activate': 'تفعيل حساب',
        'user.delete': 'حذف حساب',
        'user.reset_password': 'إعادة تعيين كلمة مرور',
        'user.impersonate': 'دخول بحساب مستخدم',
        'request.approve': 'قبول طلب انضمام',
        'request.reject': 'رفض طلب انضمام',
        'specialty.create': 'إضافة تخصص',
        'specialty.update': 'تعديل تخصص',
        'specialty.delete': 'حذف تخصص',
        'booking.cancel': 'إلغاء حجز'
    };

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    // التاريخ والأرقام من JS/i18n.js (نفس الشكل في كل الصفحات)
    function date(d) { return d ? (window.CWI18n ? CWI18n.dateTime(d) : new Date(d).toLocaleString('ar-EG')) : '-'; }

    function img(src) {
        if (!src) return '';
        if (window.DCApi) return window.DCApi.imageUrl(src);
        return /^(https?:|data:)/.test(src) ? src : API + src;
    }

    async function api(path, opts) {
        opts = opts || {};
        var headers = { Authorization: 'Bearer ' + token };
        var body;
        if (opts.body !== undefined) {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify(opts.body);
        }
        var res;
        try {
            res = await fetch(API + '/api/admin' + path, { method: opts.method || 'GET', headers: headers, body: body });
        } catch (e) {
            var net = new Error('تعذّر الاتصال بالسيرفر');
            net.network = true;
            throw net;
        }
        var json = {};
        try { json = await res.json(); } catch (e) {}
        if (res.status === 401) { location.href = 'login.html'; throw new Error('unauthorized'); }
        if (!res.ok) {
            var err = new Error(json.error || 'حصل خطأ');
            err.status = res.status;
            throw err;
        }
        return json;
    }

    function adT(ar, en) { return window.CWI18n ? CWI18n.t(ar, en) : ar; }

    function fail(e) { if (e && e.message !== 'unauthorized') alert(e.message); }

    function pager(el, state, reload) {
        el.innerHTML = '<small class="text-muted">' + adT(state.total + ' نتيجة — صفحة ' + state.page + ' من ' + state.pages, state.total + ' results — page ' + state.page + ' of ' + state.pages) + '</small>' +
            '<div class="btn-group"><button class="btn btn-sm btn-outline-secondary" data-p="-1"' + (state.page <= 1 ? ' disabled' : '') + '>' + adT('السابق', 'Previous') + '</button>' +
            '<button class="btn btn-sm btn-outline-secondary" data-p="1"' + (state.page >= state.pages ? ' disabled' : '') + '>' + adT('التالي', 'Next') + '</button></div>';
        el.onclick = function(e) {
            var b = e.target.closest('button[data-p]');
            if (!b || b.disabled) return;
            state.page += Number(b.dataset.p);
            reload();
        };
    }

    // ── تحقق الصلاحية ثم تشغيل اللوحة ────────────────────────────
    // رسالة واضحة بدل "الصفحة دي للأدمن فقط" في كل الحالات
    function gateError(e) {
        var box = $('adminGate');
        var me = {};
        try { me = JSON.parse(store.getItem('user') || '{}'); } catch (x) {}

        if (e && e.status === 403) {
            box.innerHTML = '<div class="alert alert-danger d-inline-block text-start" style="max-width:640px">' +
                '<div class="fw-bold mb-2"><i class="bi bi-shield-exclamation"></i> الحساب اللي إنت داخل بيه مش أدمن</div>' +
                (me.email ? '<div class="small mb-2">الإيميل: <span class="ad-mono">' + esc(me.email) + '</span></div>' : '') +
                '<div class="small mb-1">عشان تخلّيه أدمن، من مجلد <code>server</code> شغّلي:</div>' +
                '<div class="small ad-mono mb-2">npm run make-admin ' + esc(me.email || 'ايميلك') + '</div>' +
                '<div class="small mb-1">أو من الداتابيز: الحقل <code>isAdmin</code> = <code>true</code> (Boolean).</div>' +
                '<div class="small">وبعدها اعمل تسجيل خروج ودخول من جديد.</div>' +
                '<a href="login.html" class="btn btn-sm btn-outline-primary mt-3">الدخول بحساب تاني</a></div>';
            return;
        }
        box.innerHTML = '<div class="alert alert-warning d-inline-block text-start" style="max-width:640px">' +
            '<div class="fw-bold mb-2"><i class="bi bi-plug"></i> مش قادر أوصل للسيرفر</div>' +
            '<div class="small mb-2">اتأكدي إن السيرفر شغال على <span class="ad-mono">' + esc(API) + '</span> (في مجلد <code>server</code>: <code>npm run dev</code>).</div>' +
            (e && e.message ? '<div class="small text-muted mb-2">' + esc(e.message) + '</div>' : '') +
            '<button type="button" class="btn btn-sm btn-outline-primary" id="gateRetry">جرّب تاني</button></div>';
        var retry = $('gateRetry');
        if (retry) retry.onclick = function() { location.reload(); };
    }

    async function init() {
        try {
            var me = await api('/me');
            try { // نسجّل isAdmin في الجلسة عشان النافبار يعرض لينك اللوحة
                var u = JSON.parse(store.getItem('user') || '{}');
                if (!u.isAdmin) {
                    u.isAdmin = true;
                    store.setItem('user', JSON.stringify(u));
                }
            } catch (e) {}
            $('adminGate').classList.add('d-none');
            $('adminApp').classList.remove('d-none');
        } catch (e) {
            if (e && e.message !== 'unauthorized') gateError(e);
            return;
        }
        bindTabs();
        loadStats();
        // عدد الرسائل الجديدة يظهر على التاب من غير ما تفتحه
        api('/messages?limit=1').then(function(r) { msgBadge(r.unread); }).catch(function() {});
    }

    var loaded = {};
    var loaders = { overview: loadStats, users: loadUsers, requests: loadRequests, specialties: loadSpecs, bookings: loadBookings, messages: loadMessages, audit: loadAudit };

    // فتح تاب من التابات أو من كروت النظرة العامة
    function showTab(name) {
        document.querySelectorAll('#adminTabs .nav-link').forEach(function(x) { x.classList.toggle('active', x.dataset.tab === name); });
        ['overview', 'users', 'requests', 'specialties', 'bookings', 'messages', 'audit'].forEach(function(t) {
            $('tab-' + t).classList.toggle('d-none', t !== name);
        });
        if (loaders[name]) loaders[name]();
    }

    // كارت "العيادات" / "الأطباء" / "المرضى" في النظرة العامة بيفتح قايمة الحسابات مفلترة
    function openFromCard(target) {
        if (target === 'requests' || target === 'bookings' || target === 'specialties') return showTab(target);
        showTab('users');
        U.status = target === 'suspended' ? 'suspended' : '';
        U.cat = target === 'suspended' ? '' : target;
        U.page = 1;
        document.querySelectorAll('#userCats button').forEach(function(b) {
            b.classList.toggle('active', b.dataset.cat === (target === 'suspended' ? 'suspended' : target));
        });
        loadUsers();
    }

    function bindTabs() {
        $('adminTabs').addEventListener('click', function(e) {
            var b = e.target.closest('button[data-tab]');
            if (!b) return;
            showTab(b.dataset.tab);
        });

        $('statsGrid').addEventListener('click', function(e) {
            var c = e.target.closest('[data-goto]');
            if (!c) return;
            openFromCard(c.dataset.goto);
        });

        $('userCats').addEventListener('click', function(e) {
            var b = e.target.closest('button[data-cat]');
            if (!b) return;
            document.querySelectorAll('#userCats button').forEach(function(x) { x.classList.toggle('active', x === b); });
            var cat = b.dataset.cat;
            U.status = cat === 'suspended' ? 'suspended' : '';
            U.cat = cat === 'suspended' ? '' : cat;
            U.page = 1;
            loadUsers();
        });
        var t1;
        $('userSearch').addEventListener('input', function() {
            clearTimeout(t1);
            var v = this.value;
            t1 = setTimeout(function() { U.q = v;
                U.page = 1;
                loadUsers(); }, 350);
        });
        $('usersBody').addEventListener('click', onUserRowClick);

        $('msgStatus').addEventListener('change', function() {
            MSG.status = this.value;
            MSG.page = 1;
            loadMessages();
        });

        $('msBody').addEventListener('click', async function(e) {
            var readBtn = e.target.closest('[data-msg-read]');
            var delBtn = e.target.closest('[data-msg-del]');
            if (readBtn) {
                try {
                    await api('/messages/' + readBtn.getAttribute('data-msg-read') + '/read', { method: 'PATCH' });
                    loadMessages();
                } catch (err) { alert(err.message); }
                return;
            }
            if (delBtn) {
                if (!confirm('تحذف الرسالة دي؟')) return;
                try {
                    await api('/messages/' + delBtn.getAttribute('data-msg-del'), { method: 'DELETE' });
                    loadMessages();
                } catch (err) { alert(err.message); }
            }
        });

        $('reqStatus').addEventListener('change', loadRequests);
        $('requestsList').addEventListener('click', onRequestClick);

        $('specForm').addEventListener('submit', addSpec);
        $('spBody').addEventListener('click', onSpecClick);

        $('bkStatus').addEventListener('change', function() { B.status = this.value;
            B.page = 1;
            loadBookings(); });
        var t2;
        $('bkSearch').addEventListener('input', function() {
            clearTimeout(t2);
            var v = this.value;
            t2 = setTimeout(function() { B.q = v;
                B.page = 1;
                loadBookings(); }, 350);
        });
        $('bkBody').addEventListener('click', async function(e) {
            var b = e.target.closest('button[data-cancel]');
            if (!b || !confirm('إلغاء الحجز ده؟')) return;
            try {
                await api('/bookings/' + b.dataset.cancel + '/cancel', { method: 'PATCH' });
                loadBookings();
            } catch (err) { fail(err); }
        });

        $('umBody').addEventListener('click', onModalClick);
        $('umBody').addEventListener('submit', onModalSubmit);
    }

    // ── نظرة عامة ───────────────────────────────────────────────
    var statsCache = null;
    async function loadStats() {
        try {
            var s = await api('/stats');
            statsCache = s;
            var cards = [
                ['bi-people-fill', s.total, 'إجمالي الحسابات', ''],
                ['bi-person-fill', s.patients, 'المرضى', 'patient'],
                ['bi-heart-pulse-fill', s.doctors, 'الأطباء', 'doctor'],
                ['bi-hospital-fill', s.clinics, 'العيادات', 'clinic'],
                ['bi-shield-lock-fill', s.admins, 'الأدمن', 'admin'],
                ['bi-slash-circle-fill', s.suspended, 'حسابات موقوفة', 'suspended'],
                ['bi-person-plus-fill', s.pendingRequests, 'طلبات انضمام معلّقة', 'requests'],
                ['bi-calendar-check-fill', s.bookings, 'إجمالي الحجوزات', 'bookings'],
                ['bi-tags-fill', s.specialties, 'التخصصات', 'specialties']
            ];
            $('statsGrid').innerHTML = cards.map(function(c) {
                var go = c[3] || '';
                return '<div class="col-6 col-md-4 col-xl-3"><div class="ad-stat' + (go ? ' ad-stat--go' : '') + '"' + (go ? ' role="button" tabindex="0" data-goto="' + go + '"' : '') + '>' +
                    '<div class="ad-stat__n"><i class="bi ' + c[0] + ' fs-4"></i> ' + esc(c[1]) + '</div><div class="ad-stat__l">' + c[2] + '</div></div></div>';
            }).join('');
            var rb = $('reqBadge');
            rb.textContent = s.pendingRequests;
            rb.classList.toggle('d-none', !s.pendingRequests);
            var cnt = { '': s.total, patient: s.patients, doctor: s.doctors, clinic: s.clinics, admin: s.admins, suspended: s.suspended };
            document.querySelectorAll('#userCats button').forEach(function(b) {
                var base = b.textContent.replace(/\s*\(\d+\)$/, '');
                b.textContent = base + ' (' + cnt[b.dataset.cat] + ')';
            });
        } catch (e) { fail(e); }
    }

    // ── الحسابات ────────────────────────────────────────────────
    var U = { cat: '', status: '', q: '', page: 1, total: 0, pages: 1 };

    function statusBadge(u) {
        return u.isActive ? '<span class="badge bg-success">نشط</span>' : '<span class="badge bg-danger">موقوف</span>';
    }

    async function loadUsers() {
        $('usersBody').innerHTML = '<tr><td colspan="9" class="text-center text-muted py-4">جاري التحميل...</td></tr>';
        try {
            var qs = new URLSearchParams({ role: U.cat, status: U.status, q: U.q, page: U.page, limit: 15 });
            var r = await api('/users?' + qs.toString());
            U.total = r.total;
            U.pages = r.pages;
            U.page = r.page;
            $('usersBody').innerHTML = r.users.length ? r.users.map(function(u) {
                var extra = u.role === 'doctor' ? esc(u.specialization) + (u.clinic ? ' — ' + esc(u.clinic.name) : '') :
                    u.role === 'clinic' ? esc(u.specialization) : '-';
                return '<tr>' +
                    '<td>' + (u.image ? '<img class="ad-avatar" src="' + esc(img(u.image)) + '" alt="">' : '<span class="ad-avatar d-inline-block"></span>') + '</td>' +
                    '<td><strong>' + esc(u.name) + '</strong></td>' +
                    '<td><span class="badge bg-info text-dark">' + ROLE_AR[u.role] + '</span></td>' +
                    '<td class="ad-mono">' + esc(u.email) + '</td>' +
                    '<td class="ad-mono">' + esc(u.phone || '-') + '</td>' +
                    '<td>' + (extra || '-') + '</td>' +
                    '<td>' + statusBadge(u) + '</td>' +
                    '<td><small>' + date(u.createdAt) + '</small></td>' +
                    '<td class="text-nowrap"><button class="btn btn-sm btn-primary" data-act="view" data-id="' + u._id + '">تفاصيل</button>' +
                    (u.isAdmin ? '' : ' <button class="btn btn-sm btn-outline-dark" data-act="login" data-id="' + u._id + '" title="الدخول بحسابه"><i class="bi bi-box-arrow-in-right"></i></button>' +
                        ' <button class="btn btn-sm btn-outline-danger" data-act="del" data-id="' + u._id + '" data-name="' + esc(u.name) + '" title="حذف الحساب"><i class="bi bi-trash"></i></button>') + '</td></tr>';
            }).join('') : '<tr><td colspan="9" class="text-center text-muted py-4">لا توجد نتائج</td></tr>';
            pager($('usersPager'), U, loadUsers);
        } catch (e) { $('usersBody').innerHTML = '<tr><td colspan="9" class="text-danger">' + esc(e.message) + '</td></tr>'; }
    }

    function onUserRowClick(e) {
        var b = e.target.closest('button[data-act]');
        if (!b) return;
        if (b.dataset.act === 'view') openUser(b.dataset.id);
        if (b.dataset.act === 'login') impersonate(b.dataset.id);
        if (b.dataset.act === 'del') deleteUser(b.dataset.id, b.dataset.name);
    }

    // حذف حساب — من القايمة أو من نافذة التفاصيل، بنفس التأكيد
    async function deleteUser(id, name) {
        var typed = prompt('حذف نهائي لحساب' + (name ? ' "' + name + '"' : '') + '. اكتب "حذف" للتأكيد:');
        if (typed !== 'حذف') return;
        try {
            await api('/users/' + id, { method: 'DELETE' });
            var modal = $('userModal');
            if (modal && modal.classList.contains('show')) bootstrap.Modal.getOrCreateInstance(modal).hide();
            current = null;
            loadUsers();
            loadStats();
        } catch (e) { fail(e); }
    }

    // الدخول بحساب مستخدم: بنحفظ جلسة الأدمن عشان يرجع منها (النافبار بيعرض زرار "رجوع للأدمن")
    async function impersonate(id) {
        if (!confirm('هتدخل بحساب المستخدم ده لمدة ساعتين، والعملية بتتسجّل في سجل العمليات. متأكد؟')) return;
        try {
            var r = await api('/users/' + id + '/impersonate', { method: 'POST' });
            var me = JSON.parse(store.getItem('user') || '{}');
            localStorage.setItem('adminBackup', JSON.stringify({ token: token, user: me, storage: store === localStorage ? 'local' : 'session' }));
            sessionStorage.removeItem('token');
            sessionStorage.removeItem('user');
            localStorage.setItem('token', r.token);
            localStorage.setItem('user', JSON.stringify(r.user));
            location.href = 'profile.html';
        } catch (e) { fail(e); }
    }

    // ── نافذة تفاصيل الحساب ─────────────────────────────────────
    var current = null; // الحساب المفتوح
    var specList = [];

    async function ensureSpecList() {
        if (specList.length) return;
        try { specList = (await api('/specialties')).specialties.filter(function(s) { return s.active; }); } catch (e) {}
    }

    function specSelect(id, value) {
        var opts = specList.map(function(s) { return '<option value="' + esc(s.value) + '"' + (s.value === value ? ' selected' : '') + '>' + esc(s.ar) + '</option>'; });
        if (value && !specList.some(function(s) { return s.value === value; })) opts.unshift('<option value="' + esc(value) + '" selected>' + esc(value) + '</option>');
        return '<select class="form-select" id="' + id + '"><option value="">—</option>' + opts.join('') + '</select>';
    }

    function field(label, inner, col) { return '<div class="' + (col || 'col-md-6') + '"><label class="form-label small text-muted">' + label + '</label>' + inner + '</div>'; }

    function input(id, v, type) { return '<input class="form-control" id="' + id + '" type="' + (type || 'text') + '" value="' + esc(v) + '">'; }

    async function openUser(id) {
        $('umTitle').textContent = adT('تفاصيل الحساب', 'Account details');
        $('umBody').innerHTML = '<p class="text-muted">جاري التحميل...</p>';
        bootstrap.Modal.getOrCreateInstance($('userModal')).show();
        try {
            await ensureSpecList();
            current = (await api('/users/' + id)).user;
            renderUser();
        } catch (e) { $('umBody').innerHTML = '<div class="alert alert-danger">' + esc(e.message) + '</div>'; }
    }

    function renderUser() {
        var u = current;
        $('umTitle').textContent = u.name + ' — ' + ROLE_AR[u.role];
        var isClinic = u.role === 'clinic',
            isDoctor = u.role === 'doctor';

        var form = '<form id="umForm" class="row g-3">' +
            field('الاسم الأول', input('f_firstName', u.firstName)) + field('الاسم الأخير', input('f_lastName', u.lastName)) +
            field('البريد الإلكتروني', input('f_email', u.email, 'email')) + field('الهاتف', input('f_phone', u.phone)) +
            (isClinic ? field('اسم العيادة', input('f_clinicName', u.clinicName)) + field('العنوان', input('f_address', u.address)) : '') +
            ((isClinic || isDoctor) ? field('التخصص', specSelect('f_specialization', u.specialization)) : '') +
            (isDoctor ? field('سعر الكشف', input('f_consultationFee', u.consultationFee, 'number')) + field('سنوات الخبرة', input('f_experience', u.experience, 'number')) +
                field('رقم الترخيص', input('f_licenseNumber', u.licenseNumber)) +
                field('نبذة', '<textarea class="form-control" id="f_bio" rows="2">' + esc(u.bio) + '</textarea>', 'col-12') : '') +
            '<div class="col-12"><button class="btn btn-primary" type="submit"' + (u.isAdmin ? ' disabled' : '') + '><i class="bi bi-save"></i> حفظ التعديلات</button></div></form>';

        var actions = u.isAdmin ? '<span class="text-muted small">حساب أدمن — محمي من التعديل والحذف والدخول.</span>' :
            '<button class="btn btn-outline-dark btn-sm" data-act="login"><i class="bi bi-box-arrow-in-right"></i> الدخول بحسابه</button> ' +
            '<button class="btn btn-sm ' + (u.isActive ? 'btn-outline-warning' : 'btn-outline-success') + '" data-act="toggle">' + (u.isActive ? '<i class="bi bi-slash-circle"></i> إيقاف الحساب' : '<i class="bi bi-check-circle"></i> تفعيل الحساب') + '</button> ' +
            '<button class="btn btn-outline-secondary btn-sm" data-act="reset"><i class="bi bi-key"></i> إعادة تعيين كلمة المرور</button> ' +
            '<button class="btn btn-outline-danger btn-sm" data-act="delete"><i class="bi bi-trash"></i> حذف الحساب</button>';

        var tabs = '<button type="button" class="btn btn-sm btn-outline-primary active" data-um="info">البيانات</button>' +
            '<button type="button" class="btn btn-sm btn-outline-primary" data-um="activity">' + (u.role === 'patient' ? 'الحجوزات' : 'المرضى والحجوزات') + '</button>' +
            (isClinic ? '<button type="button" class="btn btn-sm btn-outline-primary" data-um="doctors">الأطباء (' + (u.doctors || []).length + ')</button>' : '');

        $('umBody').innerHTML =
            '<div class="d-flex flex-wrap align-items-center gap-3 mb-3">' +
            (u.image ? '<img class="ad-avatar" style="width:64px;height:64px" src="' + esc(img(u.image)) + '" alt="">' : '') +
            '<div class="flex-grow-1"><h5 class="mb-1">' + esc(u.name) + ' ' + statusBadge(u) + '</h5><div class="text-muted small ad-mono">' + esc(u.email) + '</div>' +
            (isDoctor && u.clinic ? '<div class="small">عيادة: <strong>' + esc(u.clinic.name) + '</strong></div>' : '') +
            '<div class="small text-muted">تاريخ التسجيل: ' + date(u.createdAt) + '</div></div></div>' +
            '<div class="d-flex flex-wrap gap-2 mb-3">' + actions + '</div><hr>' +
            '<div class="btn-group mb-3" id="umTabs">' + tabs + '</div>' +
            '<div id="um-info">' + form + '</div><div id="um-activity" class="d-none"></div><div id="um-doctors" class="d-none"></div>';
    }

    async function loadActivity() {
        var box = $('um-activity');
        if (box.dataset.loaded) return;
        box.innerHTML = '<p class="text-muted">جاري التحميل...</p>';
        try {
            var r = await api('/users/' + current._id + '/activity');
            var html = '';
            if (r.patients) {
                html += '<h6>المرضى (' + r.patients.length + ')</h6><div class="table-responsive mb-4"><table class="table table-sm align-middle"><thead><tr><th>الاسم</th><th>البريد</th><th>الهاتف</th><th>عدد الحجوزات</th><th>آخر حجز</th></tr></thead><tbody>' +
                    (r.patients.length ? r.patients.map(function(p) {
                        return '<tr><td>' + esc(p.name) + '</td><td class="ad-mono">' + esc(p.email) + '</td><td class="ad-mono">' + esc(p.phone || '-') + '</td><td>' + p.visits + '</td><td><small>' + date(p.lastBooking) + '</small></td></tr>';
                    }).join('') : '<tr><td colspan="5" class="text-muted text-center">لا يوجد مرضى</td></tr>') + '</tbody></table></div>';
            }
            html += '<h6>الحجوزات (' + r.bookings.length + ')</h6><div class="table-responsive"><table class="table table-sm align-middle"><thead><tr><th>الكود</th><th>المريض</th><th>الدكتور</th><th>العيادة</th><th>الموعد</th><th>الحالة</th></tr></thead><tbody>' +
                (r.bookings.length ? r.bookings.map(function(b) {
                    return '<tr><td class="ad-mono">' + esc(b.code) + '</td><td>' + esc(b.patientName) + '</td><td>' + esc(b.doctorName) + '</td><td>' + esc(b.clinicName) + '</td><td>' + esc(b.bookingDay) + ' ' + esc(b.bookingTime) + '</td><td><span class="badge bg-' + BK_CLS[b.status] + '">' + BK_AR[b.status] + '</span></td></tr>';
                }).join('') : '<tr><td colspan="6" class="text-muted text-center">لا توجد حجوزات</td></tr>') + '</tbody></table></div>';
            box.innerHTML = html;
            box.dataset.loaded = '1';
        } catch (e) { box.innerHTML = '<div class="alert alert-danger">' + esc(e.message) + '</div>'; }
    }

    function renderDoctorsTab() {
        $('um-doctors').innerHTML = '<div class="table-responsive"><table class="table table-sm align-middle"><thead><tr><th>' + adT('الاسم', 'Name') + '</th><th>' + adT('التخصص', 'Specialty') + '</th><th>' + adT('البريد', 'Email') + '</th><th>' + adT('الحالة', 'Status') + '</th><th></th></tr></thead><tbody>' +
            ((current.doctors || []).length ? current.doctors.map(function(d) {
                return '<tr><td>' + esc(d.name) + '</td><td>' + esc(d.specialization) + '</td><td class="ad-mono">' + esc(d.email) + '</td><td>' + statusBadge(d) + '</td><td><button class="btn btn-sm btn-primary" data-open="' + d._id + '">' + adT('تفاصيل', 'Details') + '</button></td></tr>';
            }).join('') : '<tr><td colspan="5" class="text-muted text-center">' + adT('لا يوجد أطباء', 'No doctors') + '</td></tr>') + '</tbody></table></div>';
    }

    async function onModalClick(e) {
        var t = e.target.closest('button[data-um]');
        if (t) {
            document.querySelectorAll('#umTabs button').forEach(function(x) { x.classList.toggle('active', x === t); });
            ['info', 'activity', 'doctors'].forEach(function(n) { var el = $('um-' + n); if (el) el.classList.toggle('d-none', n !== t.dataset.um); });
            if (t.dataset.um === 'activity') loadActivity();
            if (t.dataset.um === 'doctors') renderDoctorsTab();
            return;
        }
        var o = e.target.closest('button[data-open]');
        if (o) return openUser(o.dataset.open);

        var b = e.target.closest('button[data-act]');
        if (!b || !current) return;
        var id = current._id;
        try {
            if (b.dataset.act === 'login') return impersonate(id);
            if (b.dataset.act === 'toggle') {
                var next = !current.isActive;
                if (!next && !confirm('إيقاف الحساب ده؟ مش هيقدر يستخدم الموقع لحد ما تفعّله.')) return;
                await api('/users/' + id + '/status', { method: 'PATCH', body: { isActive: next } });
                current.isActive = next;
                renderUser();
                loadUsers();
                loadStats();
            } else if (b.dataset.act === 'reset') {
                if (!confirm('هيتعمل كلمة مرور مؤقتة جديدة وهيتطلب منه يغيّرها. متأكد؟')) return;
                var r = await api('/users/' + id + '/reset-password', { method: 'POST' });
                prompt('كلمة المرور المؤقتة (انسخها وابعتها للمستخدم، مش هتظهر تاني):', r.password);
            } else if (b.dataset.act === 'delete') {
                return deleteUser(id, current.name);
            }
        } catch (err) { fail(err); }
    }

    async function onModalSubmit(e) {
        if (e.target.id !== 'umForm') return;
        e.preventDefault();
        var v = function(id) { var el = $(id); return el ? el.value : undefined; };
        var body = {};
        ['firstName', 'lastName', 'email', 'phone', 'clinicName', 'address', 'specialization', 'consultationFee', 'experience', 'licenseNumber', 'bio'].forEach(function(k) {
            var val = v('f_' + k);
            if (val !== undefined) body[k] = val;
        });
        try {
            await api('/users/' + current._id, { method: 'PATCH', body: body });
            alert('تم حفظ التعديلات');
            current = (await api('/users/' + current._id)).user;
            renderUser();
            loadUsers();
        } catch (err) { fail(err); }
    }

    // ── طلبات الانضمام ──────────────────────────────────────────
    async function loadRequests() {
        var box = $('requestsList');
        box.innerHTML = '<p class="text-muted">جاري التحميل...</p>';
        try {
            var st = $('reqStatus').value;
            var r = await api('/join-requests?status=' + st);
            box.innerHTML = r.requests.length ? r.requests.map(function(q) {
                var certs = q.certificates.length ? q.certificates.map(function(c) {
                    return '<button class="btn btn-sm btn-outline-secondary me-1 mb-1" data-cert="' + q._id + '" data-i="' + c.index + '"><i class="bi bi-file-earmark-medical"></i> ' + esc(c.name || ('شهادة ' + (c.index + 1))) + '</button>';
                }).join('') : '<span class="small text-muted">لا توجد شهادات</span>';
                return '<div class="dp-card mb-3"><div class="d-flex flex-wrap gap-3 align-items-start">' +
                    (q.image ? '<img class="ad-avatar" style="width:56px;height:56px" src="' + esc(img(q.image)) + '" alt="">' : '') +
                    '<div class="flex-grow-1"><strong>' + esc(q.name) + '</strong> <span class="text-muted small">← ' + esc(q.clinicName) + '</span>' +
                    '<div class="small text-muted">' + esc(q.specialization) + (q.jobTitle ? ' — ' + esc(q.jobTitle) : '') + ' — ' + esc(q.experienceYears) + ' سنوات خبرة' + (q.licenseNumber ? ' — رخصة: ' + esc(q.licenseNumber) : '') + '</div>' +
                    '<div class="small ad-mono">' + esc(q.email) + ' · ' + esc(q.phone || '-') + '</div>' +
                    (q.bio ? '<div class="small mt-1">' + esc(q.bio) + '</div>' : '') +
                    (q.status === 'rejected' && q.rejectionReason ? '<div class="small text-danger mt-1">سبب الرفض: ' + esc(q.rejectionReason) + '</div>' : '') +
                    '<div class="mt-2">' + certs + '</div></div>' +
                    (q.status === 'pending' ? '<div class="d-flex gap-2"><button class="btn btn-primary btn-sm" data-ra="approve" data-id="' + q._id + '">قبول</button><button class="btn btn-outline-danger btn-sm" data-ra="reject" data-id="' + q._id + '">رفض</button></div>' : '<span class="badge bg-' + (q.status === 'approved' ? 'success' : 'secondary') + '">' + (q.status === 'approved' ? 'مقبول' : 'مرفوض') + '</span>') +
                    '</div></div>';
            }).join('') : '<p class="text-muted">لا توجد طلبات.</p>';
        } catch (e) { box.innerHTML = '<div class="alert alert-danger">' + esc(e.message) + '</div>'; }
    }

    async function onRequestClick(e) {
        var c = e.target.closest('button[data-cert]');
        if (c) {
            var w = window.open('', '_blank');
            try {
                var res = await fetch(API + '/api/admin/join-requests/' + c.dataset.cert + '/certificates/' + c.dataset.i, { headers: { Authorization: 'Bearer ' + token } });
                if (!res.ok) throw new Error('تعذّر فتح الشهادة');
                var blob = await res.blob();
                if (w) w.location = URL.createObjectURL(blob);
            } catch (err) {
                if (w) w.close();
                alert(err.message);
            }
            return;
        }
        var b = e.target.closest('button[data-ra]');
        if (!b) return;
        try {
            if (b.dataset.ra === 'approve') {
                if (!confirm('الموافقة هتحوّل حساب المتقدّم لدكتور في العيادة دي. متأكد؟')) return;
                await api('/join-requests/' + b.dataset.id + '/approve', { method: 'PATCH' });
            } else {
                var reason = prompt('سبب الرفض (اختياري):');
                if (reason === null) return;
                await api('/join-requests/' + b.dataset.id + '/reject', { method: 'PATCH', body: { reason: reason } });
            }
            loadRequests();
            loadStats();
        } catch (err) { fail(err); }
    }

    // ── التخصصات ────────────────────────────────────────────────
    async function loadSpecs() {
        $('spBody').innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">جاري التحميل...</td></tr>';
        try {
            var r = await api('/specialties');
            specList = r.specialties.filter(function(s) { return s.active; });
            $('spBody').innerHTML = r.specialties.length ? r.specialties.map(function(s) {
                return '<tr><td><strong>' + esc(s.ar) + '</strong></td><td class="ad-mono">' + esc(s.en) + '</td><td>' + s.clinics + '</td><td>' + s.doctors + '</td>' +
                    '<td>' + (s.active ? '<span class="badge bg-success">مفعّل</span>' : '<span class="badge bg-secondary">معطّل</span>') + '</td>' +
                    '<td class="text-nowrap"><button class="btn btn-sm btn-outline-primary" data-sp="rename" data-id="' + s._id + '" data-ar="' + esc(s.ar) + '">تعديل الاسم</button> ' +
                    '<button class="btn btn-sm btn-outline-warning" data-sp="toggle" data-id="' + s._id + '" data-active="' + s.active + '">' + (s.active ? 'تعطيل' : 'تفعيل') + '</button> ' +
                    '<button class="btn btn-sm btn-outline-danger" data-sp="delete" data-id="' + s._id + '"><i class="bi bi-trash"></i></button></td></tr>';
            }).join('') : '<tr><td colspan="6" class="text-center text-muted">لا توجد تخصصات</td></tr>';
        } catch (e) { $('spBody').innerHTML = '<tr><td colspan="6" class="text-danger">' + esc(e.message) + '</td></tr>'; }
    }

    async function addSpec(e) {
        e.preventDefault();
        try {
            await api('/specialties', { method: 'POST', body: { ar: $('spAr').value, en: $('spEn').value } });
            $('specForm').reset();
            loadSpecs();
            loadStats();
        } catch (err) { fail(err); }
    }

    async function onSpecClick(e) {
        var b = e.target.closest('button[data-sp]');
        if (!b) return;
        try {
            if (b.dataset.sp === 'rename') {
                var ar = prompt('الاسم الجديد بالعربي:', b.dataset.ar);
                if (!ar) return;
                await api('/specialties/' + b.dataset.id, { method: 'PATCH', body: { ar: ar } });
            } else if (b.dataset.sp === 'toggle') {
                await api('/specialties/' + b.dataset.id, { method: 'PATCH', body: { active: b.dataset.active !== 'true' } });
            } else {
                if (!confirm('حذف التخصص ده؟')) return;
                await api('/specialties/' + b.dataset.id, { method: 'DELETE' });
            }
            loadSpecs();
            loadStats();
        } catch (err) { fail(err); }
    }

    // ── الحجوزات ────────────────────────────────────────────────
    var B = { status: '', q: '', page: 1, total: 0, pages: 1 };
    async function loadBookings() {
        $('bkBody').innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">جاري التحميل...</td></tr>';
        try {
            var r = await api('/bookings?' + new URLSearchParams({ status: B.status, q: B.q, page: B.page, limit: 15 }).toString());
            B.total = r.total;
            B.pages = r.pages;
            B.page = r.page;
            $('bkBody').innerHTML = r.bookings.length ? r.bookings.map(function(b) {
                return '<tr><td class="ad-mono">' + esc(b.code) + '</td><td>' + esc(b.patientName) + '</td><td>' + esc(b.doctorName) + '</td><td>' + esc(b.clinicName) + '</td>' +
                    '<td>' + esc(b.bookingDay) + ' ' + esc(b.bookingTime) + '</td><td>' + esc(b.amountPaid) + '</td>' +
                    '<td><span class="badge bg-' + BK_CLS[b.status] + '">' + BK_AR[b.status] + '</span></td>' +
                    '<td>' + (b.status === 'Confirmed' ? '<button class="btn btn-sm btn-outline-danger" data-cancel="' + b._id + '">إلغاء</button>' : '') + '</td></tr>';
            }).join('') : '<tr><td colspan="8" class="text-center text-muted py-4">لا توجد حجوزات</td></tr>';
            pager($('bkPager'), B, loadBookings);
        } catch (e) { $('bkBody').innerHTML = '<tr><td colspan="8" class="text-danger">' + esc(e.message) + '</td></tr>'; }
    }

    // ── رسائل صفحة التواصل ──────────────────────────────────────
    var MSG = { page: 1, total: 0, pages: 1, status: '' };

    function msgBadge(n) {
        var b = $('msgBadge');
        if (!b) return;
        if (n > 0) {
            b.textContent = n;
            b.classList.remove('d-none');
        } else {
            b.classList.add('d-none');
        }
    }

    async function loadMessages() {
        $('msBody').innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">جاري التحميل...</td></tr>';
        try {
            var q = '/messages?page=' + MSG.page + '&limit=20';
            if (MSG.status) q += '&status=' + encodeURIComponent(MSG.status);
            var r = await api(q);
            msgBadge(r.unread);
            $('msBody').innerHTML = r.messages.length ? r.messages.map(function(m) {
                return '<tr>' +
                    '<td><small>' + date(m.createdAt) + '</small></td>' +
                    '<td>' + esc(m.firstName + ' ' + m.lastName) + '</td>' +
                    '<td class="ad-mono"><a href="mailto:' + esc(m.email) + '" dir="ltr">' + esc(m.email) + '</a></td>' +
                    '<td class="small">' + esc(m.message) + '</td>' +
                    '<td>' + (m.status === 'new' ? '<span class="badge bg-warning text-dark">جديدة</span>' : '<span class="badge bg-secondary">مقروءة</span>') + '</td>' +
                    '<td class="text-nowrap">' +
                    (m.status === 'new' ? '<button class="btn btn-sm btn-outline-success me-1" data-msg-read="' + esc(m._id) + '">تعليم كمقروءة</button>' : '') +
                    '<button class="btn btn-sm btn-outline-danger" data-msg-del="' + esc(m._id) + '">حذف</button>' +
                    '</td>' +
                    '</tr>';
            }).join('') : '<tr><td colspan="6" class="text-center text-muted py-4">لا توجد رسائل</td></tr>';
            pager($('msPager'), { page: r.page, pages: r.pages, total: r.total }, loadMessages);
        } catch (e) {
            $('msBody').innerHTML = '<tr><td colspan="6" class="text-danger">' + esc(e.message) + '</td></tr>';
        }
    }

    // ── سجل العمليات ────────────────────────────────────────────
    var A = { page: 1, total: 0, pages: 1 };
    async function loadAudit() {
        $('auBody').innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">جاري التحميل...</td></tr>';
        try {
            var r = await api('/audit?page=' + A.page + '&limit=20');
            A.total = r.total;
            A.pages = r.pages;
            A.page = r.page;
            $('auBody').innerHTML = r.logs.length ? r.logs.map(function(l) {
                return '<tr><td><small>' + date(l.createdAt) + '</small></td><td>' + esc(l.adminName) + '</td><td>' + esc(ACTION_AR[l.action] || l.action) + '</td><td>' + esc(l.targetName || '-') + '</td><td class="small ad-mono">' + esc(l.details ? JSON.stringify(l.details) : '') + '</td></tr>';
            }).join('') : '<tr><td colspan="5" class="text-center text-muted py-4">لا توجد عمليات بعد</td></tr>';
            pager($('auPager'), A, loadAudit);
        } catch (e) { $('auBody').innerHTML = '<tr><td colspan="5" class="text-danger">' + esc(e.message) + '</td></tr>'; }
    }

    // تغيير اللغة: نعيد تحميل التاب المفتوح
    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() {
            var active = document.querySelector('#adminTabs .nav-link.active');
            if (active && active.dataset.tab) showTab(active.dataset.tab);
        });
    }

    // الصفحة في React: بنستنى لحد ما العناصر تترسم
    var tries = 0;
    (function wait() {
        if ($('adminTabs') && $('usersBody') && window.bootstrap) { init(); return; }
        if (++tries < 100) setTimeout(wait, 50);
    })();
})();