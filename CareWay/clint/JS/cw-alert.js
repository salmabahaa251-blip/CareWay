// ============================================================
// cw-alert.js — نظام التنبيهات الموحّد في الموقع كله
// ------------------------------------------------------------
// كل تنبيه في أي صفحة بيتبني من هنا، فبيطلع بنفس الشكل في العربي
// والإنجليزي، في الفاتح والدارك. مفيش أي اتجاه ثابت (dir) جوه التنبيه:
// كل المسافات والحدود بـ inline-start / inline-end، فالتنبيه بيتبع
// اتجاه الصفحة نفسه — RTL في العربي و LTR في الإنجليزي.
//
// الاستخدام:
//   CWAlert.show('dpReviewNotice', 'success', 'تم الحفظ');
//   CWAlert.show('dpReviewNotice', 'info', '<strong>عنوان</strong> تفاصيل', { title: '' });
//   CWAlert.toast('warning', 'لازم تسجل دخول الأول');
//   CWAlert.clear('dpReviewNotice');
// ============================================================
(function () {
    var ICONS = {
        info: 'bi-info-circle-fill',
        success: 'bi-check-circle-fill',
        warning: 'bi-exclamation-triangle-fill',
        danger: 'bi-exclamation-triangle-fill',
        error: 'bi-exclamation-triangle-fill'
    };

    var TOAST_TYPES = { info: 'info', success: 'success', warning: 'warning', danger: 'error', error: 'error' };

    function esc(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function iconFor(type) {
        return ICONS[String(type || 'info').toLowerCase()] || ICONS.info;
    }

    // HTML التنبيه: أيقونة + نص (أو عنوان + نص)
    function html(type, body, options) {
        var opts = options || {};
        var kind = String(type || 'info').toLowerCase();
        if (kind === 'error') kind = 'danger';
        if (!ICONS[kind]) kind = 'info';
        var title = opts.title ? '<strong class="cw-alert__title">' + opts.title + '</strong>' : '';
        return '<div class="cw-alert cw-alert--' + kind + '"' + (opts.role === false ? '' : ' role="alert"') + '>' +
            '<i class="bi ' + iconFor(kind) + '" aria-hidden="true"></i>' +
            '<div>' + title + body + '</div>' +
            '</div>';
    }

    // يرسم التنبيه جوه عنصر (id أو العنصر نفسه)
    function show(target, type, body, options) {
        var el = typeof target === 'string' ? document.getElementById(target) : target;
        if (!el) return null;
        el.innerHTML = html(type, body, options);
        el.classList.remove('d-none');
        return el.firstElementChild;
    }

    function clear(target) {
        var el = typeof target === 'string' ? document.getElementById(target) : target;
        if (!el) return;
        el.innerHTML = '';
        el.classList.add('d-none');
    }

    // توست عائم فوق الصفحة — بيختفي لوحده، ومكانه في اتجاه الصفحة
    function toast(type, message, duration) {
        document.querySelectorAll('.custom-alert').forEach(function (old) { old.remove(); });

        var kind = String(type || 'info').toLowerCase();
        var box = document.createElement('div');
        box.className = 'custom-alert ' + (TOAST_TYPES[kind] || 'info');
        box.setAttribute('role', 'alert');
        box.innerHTML =
            '<span class="alert-icon"><i class="bi ' + iconFor(kind) + '" aria-hidden="true"></i></span>' +
            '<span class="alert-text"></span>' +
            '<button class="alert-close" type="button" aria-label="close">&times;</button>';
        box.querySelector('.alert-text').textContent = String(message == null ? '' : message);
        box.querySelector('.alert-close').addEventListener('click', function () { box.remove(); });
        document.body.appendChild(box);

        var wait = duration == null ? 5000 : Number(duration);
        if (wait > 0) setTimeout(function () { if (box.parentElement) box.remove(); }, wait);
        return box;
    }

    window.CWAlert = {
        icon: iconFor,
        html: html,
        show: show,
        clear: clear,
        toast: toast,
        esc: esc
    };
})();
