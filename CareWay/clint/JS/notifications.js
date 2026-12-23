// ============================================================
// notifications.js — تذكيرات الحجز
// كل حجز بيعمل تذكيرين على السيرفر (قبل الموعد بيوم + قبله بساعة).
// هنا بنعرضهم، وبنخلي المريض يحذف التذكير أو يأجّله أو يغيّر وقته.
// ============================================================
(function() {
    var listEl = document.getElementById('notificationsList');
    var emptyEl = document.getElementById('notificationsEmpty');
    var loginEl = document.getElementById('notifLogin');
    var loadingEl = document.getElementById('notificationsLoading');
    var countEl = document.getElementById('notifCount');
    var alertEl = document.getElementById('notifAlert');

    var token = localStorage.getItem('token') || sessionStorage.getItem('token');
    var user = null;
    try { user = JSON.parse(localStorage.getItem('user') || sessionStorage.getItem('user') || 'null'); } catch (e) { user = null; }

    function isEn() { return localStorage.getItem('lang') === 'en' || document.documentElement.lang === 'en'; }
    function t(ar, en) { return isEn() ? en : ar; }

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    var LOCALE = function() { return isEn() ? 'en-GB' : 'ar-EG'; };

    function fmtDate(iso) {
        var d = new Date(iso);
        if (isNaN(d.getTime())) return '-';
        try {
            return new Intl.DateTimeFormat(LOCALE(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
        } catch (e) { return d.toLocaleDateString(); }
    }

    function fmtTime(iso) {
        var d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        try {
            return new Intl.DateTimeFormat(LOCALE(), { hour: '2-digit', minute: '2-digit' }).format(d);
        } catch (e) { return d.toTimeString().slice(0, 5); }
    }

    // "بعد ٣ ساعات" / "بعد ٤٠ دقيقة"
    function relative(iso) {
        var diff = new Date(iso).getTime() - Date.now();
        if (isNaN(diff)) return '';
        if (diff <= 0) return t('حان وقت التذكير', 'Due now');
        var mins = Math.round(diff / 60000);
        if (mins < 60) return t('بعد ' + mins + ' دقيقة', 'in ' + mins + ' min');
        var hours = Math.round(mins / 60);
        if (hours < 24) return t('بعد ' + hours + ' ساعة', 'in ' + hours + ' h');
        var days = Math.round(hours / 24);
        return t('بعد ' + days + ' يوم', 'in ' + days + ' days');
    }

    function kindLabel(kind) {
        return kind === 'day-before'
            ? t('تذكير قبل الموعد بيوم', 'Reminder a day before')
            : t('تذكير قبل الموعد بساعة', 'Reminder an hour before');
    }

    function kindIcon(kind) {
        return kind === 'day-before' ? 'bi-calendar-event' : 'bi-alarm';
    }

    // قيمة input[type=datetime-local] من تاريخ ISO (بتوقيت الجهاز)
    function toLocalInput(iso) {
        var d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        var pad = function(n) { return String(n).padStart(2, '0'); };
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function showAlert(message, type) {
        if (!alertEl) return;
        if (!message) { alertEl.className = 'd-none'; alertEl.innerHTML = ''; return; }
        alertEl.className = 'cw-alert cw-alert--' + (type || 'info');
        alertEl.innerHTML = '<i class="bi bi-info-circle-fill" aria-hidden="true"></i><div>' + message + '</div>';
    }

    function api(path, opts) {
        if (!window.DCApi) return Promise.reject(new Error(t('تعذّر الاتصال بالسيرفر', 'Could not reach the server')));
        return window.DCApi.request(path, opts);
    }

    var state = [];

    function card(n) {
        var due = new Date(n.scheduledFor).getTime() <= Date.now();
        var chipClass = due ? 'cw-chip--due' : 'cw-chip--soon';
        var who = [n.doctorName, n.clinicName].filter(Boolean).join(' · ') || n.clinicName || '-';

        return '' +
            '<article class="cw-reminder" data-id="' + esc(n._id) + '">' +
                '<div class="cw-reminder__icon"><i class="bi ' + kindIcon(n.kind) + '" aria-hidden="true"></i></div>' +
                '<div class="cw-reminder__body">' +
                    '<div class="cw-reminder__head">' +
                        '<h2 class="cw-reminder__title">' + esc(kindLabel(n.kind)) + '</h2>' +
                        '<span class="cw-chip ' + chipClass + '">' + esc(relative(n.scheduledFor)) + '</span>' +
                    '</div>' +
                    '<p class="cw-reminder__meta"><i class="bi bi-calendar-check" aria-hidden="true"></i> ' +
                        esc(fmtDate(n.appointmentAt)) + ' — ' + esc(fmtTime(n.appointmentAt)) + '</p>' +
                    '<p class="cw-reminder__meta"><i class="bi bi-person-badge" aria-hidden="true"></i> ' + esc(who) + '</p>' +
                    '<p class="cw-reminder__meta"><i class="bi bi-bell" aria-hidden="true"></i> ' +
                        esc(t('وقت التذكير: ', 'Reminder at: ')) + esc(fmtDate(n.scheduledFor)) + ' — ' + esc(fmtTime(n.scheduledFor)) + '</p>' +
                    (n.bookingCode ? '<p class="cw-reminder__meta"><i class="bi bi-upc-scan" aria-hidden="true"></i> <bdi>' + esc(n.bookingCode) + '</bdi></p>' : '') +
                    '<div class="cw-reminder__actions">' +
                        '<div class="dropdown">' +
                            '<button class="btn btn-sm btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">' +
                                '<i class="bi bi-clock-history" aria-hidden="true"></i> ' + esc(t('تأجيل', 'Postpone')) +
                            '</button>' +
                            '<ul class="dropdown-menu">' +
                                '<li><button class="dropdown-item" data-action="postpone" data-minutes="30">' + esc(t('٣٠ دقيقة', '30 minutes')) + '</button></li>' +
                                '<li><button class="dropdown-item" data-action="postpone" data-minutes="60">' + esc(t('ساعة', '1 hour')) + '</button></li>' +
                                '<li><button class="dropdown-item" data-action="postpone" data-minutes="120">' + esc(t('ساعتين', '2 hours')) + '</button></li>' +
                                '<li><button class="dropdown-item" data-action="postpone" data-minutes="720">' + esc(t('١٢ ساعة', '12 hours')) + '</button></li>' +
                            '</ul>' +
                        '</div>' +
                        '<button class="btn btn-sm btn-outline-secondary" data-action="retime">' +
                            '<i class="bi bi-pencil-square" aria-hidden="true"></i> ' + esc(t('تغيير الوقت', 'Change time')) +
                        '</button>' +
                        '<button class="btn btn-sm btn-outline-danger" data-action="delete">' +
                            '<i class="bi bi-trash" aria-hidden="true"></i> ' + esc(t('حذف', 'Delete')) +
                        '</button>' +
                    '</div>' +
                    '<div class="cw-reminder__retime d-none">' +
                        '<label class="form-label" for="rt-' + esc(n._id) + '">' + esc(t('وقت التذكير الجديد', 'New reminder time')) + '</label>' +
                        '<div class="cw-reminder__retime-row">' +
                            '<input type="datetime-local" class="form-control form-control-sm" id="rt-' + esc(n._id) + '" value="' + esc(toLocalInput(n.scheduledFor)) + '" max="' + esc(toLocalInput(n.appointmentAt)) + '">' +
                            '<button class="btn btn-sm btn-primary" data-action="save-retime">' + esc(t('حفظ', 'Save')) + '</button>' +
                            '<button class="btn btn-sm btn-outline-secondary" data-action="cancel-retime">' + esc(t('إلغاء', 'Cancel')) + '</button>' +
                        '</div>' +
                        '<small class="form-text">' + esc(t('لازم يكون قبل ميعاد الحجز.', 'It has to be before the appointment.')) + '</small>' +
                    '</div>' +
                '</div>' +
            '</article>';
    }

    function render() {
        if (!listEl) return;
        if (loadingEl) loadingEl.classList.add('d-none');

        if (countEl) {
            countEl.textContent = state.length ? String(state.length) : '';
            countEl.hidden = !state.length;
        }
        if (emptyEl) emptyEl.classList.toggle('d-none', state.length > 0);
        listEl.innerHTML = state.map(card).join('');
    }

    async function load() {
        if (!token) {
            if (loadingEl) loadingEl.classList.add('d-none');
            if (loginEl) loginEl.classList.remove('d-none');
            return;
        }

        // التذكيرات بتاعة حجوزات المرضى. الدكتور والعيادة مالهمش تذكيرات،
        // فبنوضّح لهم في الصفحة بدل ما نبعت طلب السيرفر بيرفضه (403) ويسيب خطأ.
        var accountRole = user && (user.userType || user.role);
        if (accountRole && accountRole !== 'patient') {
            if (loadingEl) loadingEl.classList.add('d-none');
            if (loginEl) loginEl.classList.add('d-none');
            if (emptyEl) emptyEl.classList.add('d-none');
            if (countEl) countEl.textContent = '';
            showAlert(
                esc(t('تذكيرات الحجز بتاعة حجوزات المرضى. حسابك (' + (accountRole === 'doctor' ? 'دكتور' : 'عيادة') + ') بيدير شغله من صفحة الملف الشخصي.',
                    'Booking reminders belong to patient bookings. Your account (' + (accountRole === 'doctor' ? 'doctor' : 'clinic') + ') is managed from the profile page.')) +
                ' <a class="alert-link" href="profile.html">' + esc(t('افتح الملف الشخصي', 'Open the profile')) + '</a>',
                'info'
            );
            return;
        }
        try {
            var data = await api('/notifications');
            state = data.notifications || [];
            render();
        } catch (err) {
            if (loadingEl) loadingEl.classList.add('d-none');
            if (err.status === 401) {
                if (loginEl) loginEl.classList.remove('d-none');
                return;
            }
            showAlert(esc(err.message || t('تعذّر تحميل التذكيرات', 'Could not load reminders')), 'danger');
        }
    }

    async function act(id, action, extra) {
        var buttons = listEl.querySelectorAll('[data-action]');
        buttons.forEach(function(b) { b.disabled = true; });
        showAlert('');
        try {
            if (action === 'delete') {
                await api('/notifications/' + id, { method: 'DELETE' });
                showAlert(esc(t('اتحذف التذكير.', 'Reminder deleted.')), 'success');
            } else if (action === 'postpone') {
                await api('/notifications/' + id, { method: 'PATCH', body: { action: 'postpone', postponeMinutes: extra } });
                showAlert(esc(t('اتأجل التذكير.', 'Reminder postponed.')), 'success');
            } else if (action === 'retime') {
                await api('/notifications/' + id, { method: 'PATCH', body: { action: 'retime', scheduledFor: extra } });
                showAlert(esc(t('اتغيّر وقت التذكير.', 'Reminder time changed.')), 'success');
            }
            await load();
            setTimeout(function() { showAlert(''); }, 4000);
        } catch (err) {
            showAlert(esc(err.message || t('الإجراء ما تمّش، جرّب تاني.', 'That did not work, try again.')), 'danger');
            await load();
        }
    }

    if (listEl) {
        listEl.addEventListener('click', function(e) {
            var btn = e.target.closest('[data-action]');
            if (!btn) return;
            var cardEl = e.target.closest('.cw-reminder');
            if (!cardEl) return;
            var id = cardEl.getAttribute('data-id');
            var action = btn.getAttribute('data-action');

            if (action === 'delete') {
                if (!confirm(t('تحذف التذكير ده؟', 'Delete this reminder?'))) return;
                void act(id, 'delete');
            } else if (action === 'postpone') {
                void act(id, 'postpone', Number(btn.getAttribute('data-minutes')));
            } else if (action === 'retime') {
                var box = cardEl.querySelector('.cw-reminder__retime');
                if (box) box.classList.toggle('d-none');
            } else if (action === 'cancel-retime') {
                var box2 = cardEl.querySelector('.cw-reminder__retime');
                if (box2) box2.classList.add('d-none');
            } else if (action === 'save-retime') {
                var input = cardEl.querySelector('input[type=datetime-local]');
                if (!input || !input.value) return;
                var when = new Date(input.value);
                if (isNaN(when.getTime())) return;
                void act(id, 'retime', when.toISOString());
            }
        });
    }

    if (window.CWI18n && CWI18n.onLangChange) {
        CWI18n.onLangChange(function() { render(); });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() { void load(); });
    } else {
        void load();
    }
})();
