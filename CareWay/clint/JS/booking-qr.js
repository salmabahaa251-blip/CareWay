// ============================================================
// booking-qr.js — كود الحجز + QR + تسجيل الحضور (Digital Clinic)
// مشترك بين booking.html و profile.html. كل حاجة جوه window.BookingQR
// عشان ما يحصلش تضارب أسماء مع باقي السكربتات.
// ============================================================
window.BookingQR = (function() {
    // عنوان الـ API من إعدادات السيرفر (/config.js) — مفيش بورت مكتوب هنا.
    function apiBase() {
        return window.DCApi ? window.DCApi.base() : '/api';
    }

    async function request(path, options) {
        const opts = options || {};
        const headers = { 'Content-Type': 'application/json' };
        const t = localStorage.getItem('token');
        if (t) headers.Authorization = 'Bearer ' + t;

        let res;
        try {
            res = await fetch(apiBase() + path, {
                method: opts.method || 'GET',
                headers: headers,
                body: opts.body ? JSON.stringify(opts.body) : undefined
            });
        } catch (e) {
            const err = new Error('تعذّر الاتصال بالسيرفر');
            err.network = true;
            throw err;
        }

        let data = {};
        try { data = await res.json(); } catch (e) { /* رد فاضي */ }
        if (!res.ok) {
            const err = new Error(data.message || data.error || 'حدث خطأ');
            err.status = res.status;
            err.data = data;
            throw err;
        }
        return data;
    }

    // ── bookings في localStorage ─────────────────────────────
    function readLocal() { return JSON.parse(localStorage.getItem('bookings') || '[]'); }

    function writeLocal(list) { localStorage.setItem('bookings', JSON.stringify(list)); }

    function patchLocal(localId, fields) {
        const list = readLocal();
        const i = list.findIndex(function(b) { return Number(b.id) === Number(localId); });
        if (i === -1) return;
        list[i] = Object.assign({}, list[i], fields);
        writeLocal(list);
    }

    // ── السيرفر: تسجيل الحجز (آمن يتكرر) ─────────────────────
    async function register(b) {
        const data = await request('/bookings', {
            method: 'POST',
            body: {
                localId: b.id,
                doctorId: b.doctorId,
                doctorName: b.doctorName,
                clinicId: b.clinicId,
                clinicName: b.clinicName,
                bookingDay: b.bookingDay,
                appointmentDate: b.appointmentDate || b.bookingDay,
                bookingTime: b.bookingTime,
                notes: b.notes,
                amountPaid: b.amountPaid,
                isFollowUp: b.isFollowUp,
                patientName: b.patientName,
                patientEmail: b.patientEmail,
                patientPhone: b.patientPhone
            }
        });
        patchLocal(b.id, { code: data.booking.code, status: data.booking.status });
        return data.booking;
    }

    // لو الحجز المحلي ملوش كود (حجز قديم أو السيرفر كان واقع) → سجّله وهات الكود
    async function ensureCode(b) {
        if (b.code) return b.code;
        const booking = await register(b);
        return booking.code;
    }

    // مزامنة الكود والحالة من السيرفر لحجوزات localStorage
    async function syncFromServer() {
        const data = await request('/bookings/mine');
        const list = readLocal();
        let changed = false;
        data.bookings.forEach(function(sb) {
            const i = list.findIndex(function(b) { return Number(b.id) === Number(sb.localId); });
            if (i === -1) return;
            if (list[i].code !== sb.code || list[i].status !== sb.status) {
                list[i].code = sb.code;
                list[i].status = sb.status;
                changed = true;
            }
        });
        if (changed) writeLocal(list);
    }

    // تعديل موعد حجز: التاريخ + الوقت (السيرفر بيرفض لو الميعاد محجوز)
    function update(localId, date, time) {
        return request('/bookings/' + encodeURIComponent(localId), {
            method: 'PATCH',
            body: { appointmentDate: date, bookingDay: date, bookingTime: time }
        });
    }

    function cancel(localId) {
        return request('/bookings/' + encodeURIComponent(localId), { method: 'DELETE' });
    }

    // ── الدكتور/العيادة: تسجيل الحضور ─────────────────────────
    function checkIn(code) {
        return request('/bookings/checkin', { method: 'POST', body: { code: code } });
    }

    // يقبل كود مكتوب أو لينك QR كامل
    function extractCode(text) {
        const raw = String(text || '').trim();
        if (!raw) return '';
        try {
            const u = new URL(raw);
            const c = u.searchParams.get('checkin');
            if (c) return c.trim().toUpperCase();
        } catch (e) { /* مش لينك */ }
        return raw.toUpperCase();
    }

    // ── الـ QR ────────────────────────────────────────────────
    // اللينك اللي جوه الـ QR. لو بتجرّب على localhost والموبايل مش شايفه:
    // localStorage.setItem('publicBaseUrl', 'http://192.168.1.5:5173')
    function checkinUrl(code) {
        const base = localStorage.getItem('publicBaseUrl') || location.origin;
        const dir = location.pathname.replace(/[^/]*$/, '');
        const u = new URL(dir + 'profile.html', base);
        u.searchParams.set('checkin', code);
        return u.toString();
    }

    function svg(code) {
        if (typeof qrcode !== 'function') return '';
        const qr = qrcode(0, 'M');
        qr.addData(checkinUrl(code));
        qr.make();
        return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    }

    return {
        request: request,
        register: register,
        ensureCode: ensureCode,
        syncFromServer: syncFromServer,
        update: update,
        cancel: cancel,
        checkIn: checkIn,
        extractCode: extractCode,
        checkinUrl: checkinUrl,
        svg: svg
    };
})();