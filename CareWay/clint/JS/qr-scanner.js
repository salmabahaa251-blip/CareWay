// ماسح QR بالكاميرا لتسجيل حضور المريض (حساب الدكتور والعيادة).
// - بيستخدم BarcodeDetector لو المتصفح بيدعمه، وإلا مكتبة jsQR (JS/jsqr.js).
// - الكاميرا بتشتغل بس على https أو localhost (قيد من المتصفح).
(function() {
    var CODE_RE = /^DC-[A-Z0-9]{8}-[A-Z0-9]{4}$/;
    var state = null; // { inputId, stream, raf, stopped }

    function $(id) { return document.getElementById(id); }

    function en() { return localStorage.getItem('lang') === 'en'; }

    function t(ar, e) { return en() ? e : ar; }

    // ستايل الماسح (بيتحقن مرة واحدة)
    if (!$('qrScannerStyle')) {
        var st = document.createElement('style');
        st.id = 'qrScannerStyle';
        st.textContent =
            '.checkin-scanner{position:relative;max-width:440px;border-radius:12px;overflow:hidden;background:#000}' +
            '.checkin-scanner video{display:block;width:100%;max-height:320px;object-fit:cover}' +
            '.checkin-scanner__frame{position:absolute;inset:18% 18%;border:3px solid #65c5b7;border-radius:14px;box-shadow:0 0 0 999px rgba(0,0,0,.35);pointer-events:none}' +
            '.checkin-scanner__msg{position:absolute;left:0;right:0;bottom:0;padding:6px 10px;background:rgba(0,0,0,.6);color:#fff;font-size:.82rem;text-align:center}';
        document.head.appendChild(st);
    }

    function els(inputId) {
        return { box: $(inputId + 'Scanner'), video: $(inputId + 'Video'), msg: $(inputId + 'ScanMsg'), btn: $(inputId + 'ScanBtn'), input: null };
    }

    function setBtn(inputId, on) {
        var b = els(inputId).btn;
        if (!b) return;
        b.innerHTML = '<i class="bi ' + (on ? 'bi-camera-video-off-fill' : 'bi-camera-fill') + '"></i> ' + (on ? t('إيقاف الكاميرا', 'Stop camera') : t('مسح بالكاميرا', 'Scan with camera'));
        b.classList.toggle('btn-outline-primary', !on);
        b.classList.toggle('btn-outline-danger', on);
    }

    function say(inputId, text) {
        var m = els(inputId).msg;
        if (m) m.textContent = text || '';
    }

    function stop() {
        if (!state) return;
        var s = state;
        state = null;
        s.stopped = true;
        if (s.raf) cancelAnimationFrame(s.raf);
        if (s.stream) s.stream.getTracks().forEach(function(tr) { tr.stop(); });
        var e = els(s.inputId);
        if (e.video) { e.video.pause();
            e.video.srcObject = null; }
        if (e.box) e.box.classList.add('d-none');
        setBtn(s.inputId, false);
    }

    function cameraError(err) {
        var n = err && err.name;
        if (n === 'NotAllowedError' || n === 'SecurityError') return t('اسمح للمتصفح باستخدام الكاميرا من أيقونة القفل جنب الرابط، وبعدين جرّب تاني.', 'Allow camera access from the lock icon next to the address bar, then try again.');
        if (n === 'NotFoundError' || n === 'OverconstrainedError') return t('مفيش كاميرا متاحة على الجهاز ده.', 'No camera found on this device.');
        if (n === 'NotReadableError') return t('الكاميرا مستخدمة في برنامج تاني. اقفله وجرّب تاني.', 'The camera is in use by another app.');
        return t('تعذّر تشغيل الكاميرا.', 'Could not start the camera.');
    }

    // بيرجّع كود الحجز من نص الـ QR (لينك فيه ?checkin= أو الكود نفسه) أو ''
    function codeFrom(text) {
        var c = (window.BookingQR && BookingQR.extractCode) ? BookingQR.extractCode(text) : String(text || '').trim().toUpperCase();
        return CODE_RE.test(c) ? c : '';
    }

    async function start(inputId) {
        stop();
        var e = els(inputId);
        if (!e.box || !e.video) return;

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            alert(t('الكاميرا بتشتغل بس على https أو localhost. افتح الموقع من رابط آمن.', 'The camera only works on https or localhost.'));
            return;
        }
        var stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
        } catch (err) {
            e.box.classList.remove('d-none');
            say(inputId, cameraError(err));
            return;
        }

        state = { inputId: inputId, stream: stream, raf: 0, stopped: false, last: -1e9, badAt: -1e9 };
        var me = state;
        e.video.srcObject = stream;
        e.video.setAttribute('playsinline', '');
        e.video.muted = true;
        try { await e.video.play(); } catch (x) {}
        e.box.classList.remove('d-none');
        setBtn(inputId, true);
        say(inputId, t('وجّه الكاميرا ناحية QR الحجز', 'Point the camera at the booking QR'));

        var detector = null;
        if ('BarcodeDetector' in window) {
            try { detector = new BarcodeDetector({ formats: ['qr_code'] }); } catch (x) { detector = null; }
        }
        var canvas = document.createElement('canvas');
        var ctx = canvas.getContext('2d', { willReadFrequently: true });

        async function read() {
            if (detector) {
                var found = await detector.detect(e.video);
                return found && found[0] ? found[0].rawValue : '';
            }
            if (typeof jsQR !== 'function') return '';
            var vw = e.video.videoWidth,
                vh = e.video.videoHeight;
            if (!vw || !vh) return '';
            var scale = Math.min(1, 640 / vw);
            canvas.width = Math.round(vw * scale);
            canvas.height = Math.round(vh * scale);
            ctx.drawImage(e.video, 0, 0, canvas.width, canvas.height);
            var img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            var res = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
            return res ? res.data : '';
        }

        async function tick(now) {
            if (me.stopped) return;
            me.raf = requestAnimationFrame(tick);
            if (now - me.last < 150 || e.video.readyState < 2) return; // ~6 مرات في الثانية
            me.last = now;
            var text = '';
            try { text = await read(); } catch (x) { return; }
            if (me.stopped || !text) return;

            var code = codeFrom(text);
            if (!code) {
                if (now - me.badAt > 2000) { me.badAt = now;
                    say(inputId, t('ده مش QR حجز تبع العيادة الرقمية.', 'This is not a Digital Clinic booking QR.')); }
                return;
            }
            // اتقرا: نقفل الكاميرا ونسجّل الحضور
            stop();
            if (navigator.vibrate) navigator.vibrate(120);
            if (typeof window.checkInCode === 'function') window.checkInCode(inputId, code);
        }
        me.raf = requestAnimationFrame(tick);
    }

    window.toggleCheckinScanner = function(inputId) {
        if (state && state.inputId === inputId) stop();
        else start(inputId);
    };
    window.stopCheckinScanner = stop;

    document.addEventListener('visibilitychange', function() { if (document.hidden) stop(); });
    window.addEventListener('pagehide', stop);
})();