// إشعار المريض: لما الدكتور/العيادة يمسح QR الحجز ويسجّل الحضور،
// بيظهر للمريض فوراً (وهو فاتح أي صفحة في الموقع) إن حجزه تم.
(function() {
    if (window.__checkinNotify) return;
    window.__checkinNotify = true;

    var token = localStorage.getItem('token');
    var user = null;
    try { user = JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) {}
    var role = user && (user.userType || user.role);
    if (!token || role !== 'patient') return;

    var API = window.DCApi ? window.DCApi.base() : '/api';
    var SEEN_KEY = 'seenCheckins';
    var DAY = 24 * 60 * 60 * 1000;

    function en() { return localStorage.getItem('lang') === 'en'; }

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function(c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function seenSet() {
        try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')); } catch (e) { return new Set(); }
    }

    function saveSeen(set) {
        try { localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(set).slice(-100))); } catch (e) {}
    }

    var st = document.createElement('style');
    st.textContent =
        '#ckToastWrap{position:fixed;top:84px;left:50%;transform:translateX(-50%);z-index:2147483100;display:flex;flex-direction:column;gap:10px;width:min(440px,calc(100vw - 24px))}' +
        '.ck-toast{display:flex;gap:12px;align-items:flex-start;background:#fff;color:#173b3a;border:1px solid #65c5b7;border-inline-start:6px solid #087f79;border-radius:12px;padding:14px 16px;box-shadow:0 14px 38px rgba(0,0,0,.22);animation:ckIn .35s ease}' +
        '.ck-toast i{font-size:1.6rem;color:#087f79;line-height:1}' +
        '.ck-toast strong{display:block;margin-bottom:2px}' +
        '.ck-toast button{margin-inline-start:auto;background:none;border:0;font-size:1.3rem;line-height:1;cursor:pointer;color:inherit;opacity:.6}' +
        '@keyframes ckIn{from{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:none}}' +
        'body.dark .ck-toast{background:#15302f;color:#e7fefc;border-color:#2c514f;border-inline-start-color:#65c5b7}' +
        'body.dark .ck-toast i{color:#65c5b7}';
    document.head.appendChild(st);

    function toast(b) {
        var wrap = document.getElementById('ckToastWrap');
        if (!wrap) {
            wrap = document.createElement('div');
            wrap.id = 'ckToastWrap';
            wrap.setAttribute('role', 'status');
            wrap.setAttribute('aria-live', 'polite');
            document.body.appendChild(wrap);
        }
        var who = [b.doctorName, b.clinicName].filter(Boolean).join(' — ');
        var el = document.createElement('div');
        el.className = 'ck-toast';
        el.innerHTML = '<i class="bi bi-check-circle-fill"></i><div><strong>' +
            (en() ? 'Your attendance was registered' : 'تم تسجيل حضورك') + '</strong>' +
            (en() ? 'Your booking QR was scanned' : 'كود حجزك اتقري') + (who ? (en() ? ' at ' : ' عند ') + '<bdi>' + esc(who) + '</bdi>' : '') + '.</div>' +
            '<button type="button" aria-label="close">&times;</button>';
        el.querySelector('button').addEventListener('click', function() { el.remove(); });
        wrap.appendChild(el);
        setTimeout(function() { el.remove(); }, 12000);
    }

    var busy = false;
    async function poll() {
        if (busy || document.hidden) return;
        busy = true;
        try {
            var res = await fetch(API + '/bookings/mine', { headers: { Authorization: 'Bearer ' + token } });
            if (res.status === 401) { clearInterval(timer); return; }
            if (!res.ok) return;
            var data = await res.json();
            var seen = seenSet(),
                fresh = [];
            (data.bookings || []).forEach(function(b) {
                if (b.status !== 'CheckedIn' || seen.has(b.code)) return;
                seen.add(b.code);
                // نبلّغ بس بالحضور الجديد (آخر 24 ساعة)، مش بالقديم
                if (b.checkedInAt && Date.now() - new Date(b.checkedInAt).getTime() < DAY) fresh.push(b);
            });
            if (fresh.length) {
                saveSeen(seen);
                fresh.forEach(toast);
                if (navigator.vibrate) navigator.vibrate(150);
                window.dispatchEvent(new CustomEvent('booking:checkedin', { detail: fresh }));
            } else {
                saveSeen(seen);
            }
        } catch (e) { /* السيرفر مش متاح: نحاول في الدورة الجاية */ } finally { busy = false; }
    }

    var timer = setInterval(poll, 5000);
    document.addEventListener('visibilitychange', function() { if (!document.hidden) poll(); });
    poll();
})();