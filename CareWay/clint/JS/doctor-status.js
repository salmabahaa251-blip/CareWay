// بانر حالة طلب انضمام الدكتور للعيادة — بيظهر أعلى صفحة البروفايل.
//  pending  : "طلبك قيد المراجعة"
//  approved : "تم قبولك" (وبيحدّث الجلسة فيتحوّل الحساب لدكتور من غير ما يسجّل خروج)
//  rejected : سبب الرفض (لو العيادة كتبته)
(function() {
    var API = window.DCApi.origin();
    var store = localStorage.getItem('token') ? localStorage : sessionStorage; // نفس منطق profile.js
    var token = store.getItem('token');
    var user = null;
    try { user = JSON.parse(store.getItem('user') || 'null'); } catch (e) {}
    if (!token || !user) return;

    var role = user.userType || user.role;
    if (role === 'clinic') return;

    function dsT(ar, en) {
        try { return localStorage.getItem('lang') === 'en' ? en : ar; } catch (e) { return ar; }
    }

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function mount(html, type, key) {
        var host = document.getElementById('doctorStatusBanner');
        if (!host) {
            host = document.createElement('div');
            host.id = 'doctorStatusBanner';
            var anchor = document.getElementById('profile') || document.querySelector('main');
            if (!anchor) return;
            anchor.insertBefore(host, anchor.firstChild);
        }
        // نفس نظام .cw-alert: أيقونة في أول سطر والمحتوى جنبها، في اتجاه الصفحة
        var kind = type === 'error' ? 'danger' : type;
        host.innerHTML = '<div class="cw-alert cw-alert--' + kind + '" role="alert">' +
            '<i class="bi ' + (window.CWAlert ? CWAlert.icon(kind) : 'bi-info-circle-fill') + '" aria-hidden="true"></i>' +
            '<div>' + html + '</div>' +
            (key ? '<button type="button" class="alert-close btn-close" aria-label="Close" data-dismiss-key="' + esc(key) + '"></button>' : '') +
            '</div>';
        var x = host.querySelector('[data-dismiss-key]');
        if (x) x.addEventListener('click', function() {
            try { localStorage.setItem(x.getAttribute('data-dismiss-key'), '1'); } catch (e) {}
            host.innerHTML = '';
        });
    }

    async function run() {
        var info;
        try {
            var res = await fetch(API + '/api/doctors/my-request', { headers: { Authorization: 'Bearer ' + token } });
            if (!res.ok) return;
            info = await res.json();
        } catch (e) { return; }

        var r = info.request;
        if (!r) return;
        var clinic = '<strong>' + esc(r.clinicName || 'العيادة') + '</strong>';

        if (r.status === 'pending') {
            return mount('<i class="bi bi-hourglass-split"></i> ' + dsT('طلب انضمامك لعيادة ', 'Your request to join ') + clinic +
                dsT(' <strong>قيد المراجعة</strong>. هتقدر تضيف مواعيدك أول ما العيادة توافق.',
                    ' <strong>is under review</strong>. You can add your schedule once the clinic approves.'), 'info');
        }

        if (r.status === 'approved' && info.role === 'doctor') {
            // الجلسة المحفوظة لسه شايفاه مريض؟ نحدّثها ونعمل ريفريش مرة واحدة
            if (role !== 'doctor') {
                user.role = 'doctor';
                user.userType = 'doctor';
                if (r.clinicId) user.clinic = r.clinicId;
                store.setItem('user', JSON.stringify(user));
                if (!sessionStorage.getItem('dsReloaded')) {
                    sessionStorage.setItem('dsReloaded', '1');
                    location.reload();
                    return;
                }
            }
            sessionStorage.removeItem('dsReloaded');
            var key = 'dc_seen_' + r._id;
            if (localStorage.getItem(key)) return;
            return mount(
                dsT('تم قبولك في ', 'You were accepted at ') + clinic + dsT('. حسابك بقى ', '. Your account is now a ') +
                '<strong>' + dsT('حساب دكتور', 'doctor account') + '</strong>' +
                dsT(' — ضيف مواعيدك من تبويب لوحة الدكتور.', ' — add your schedule from the doctor dashboard tab.'),
                'success', key);
        }

        if (r.status === 'rejected' && info.role !== 'doctor') {
            var k2 = 'dc_seen_' + r._id;
            if (localStorage.getItem(k2)) return;
            var again = r.clinicId ? ' <a class="alert-link" href="/HTML/clinic-profile.html?id=' + esc(r.clinicId) + '">' + dsT('قدّم تاني', 'Apply again') + '</a>' : '';
            return mount(
                clinic + dsT(' رفضت طلبك', ' rejected your request') + (r.rejectionReason ? ': ' + esc(r.rejectionReason) : '') +
                dsT('. حسابك فضل حساب مريض عادي.', '. Your account stays a patient account.') + again,
                'warning', k2);
        }
    }

    // الصفحة في React: بنستنى لحد ما العناصر تترسم
    var tries = 0;
    (function wait() {
        if (document.getElementById('profile') || document.querySelector('main')) { run(); return; }
        if (++tries < 100) setTimeout(wait, 100);
    })();
})();