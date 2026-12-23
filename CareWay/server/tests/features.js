// اختبارات الميزات الجديدة على قاعدة بيانات مؤقتة (MongoMemoryServer).
// التشغيل: npm run test:features   (من فولدر server)
// بيشغّل السيرفر الحقيقي على بورت عشوائي وبيتكلم معاه HTTP زي الفرونت بالظبط.
const path = require('path');
const { spawn } = require('child_process');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const SECRET = 'test-secret-' + Date.now();
process.env.JWT_SECRET = SECRET;

const User = require('../models/User');
const JoinRequest = require('../models/JoinRequest');

let pass = 0;
const fails = [];
function check(name, ok, extra) {
    if (ok) { pass += 1; console.log('  ✓ ' + name); }
    else { fails.push(name + (extra ? ' — ' + JSON.stringify(extra) : '')); console.log('  ✗ ' + name + (extra ? ' — ' + JSON.stringify(extra) : '')); }
}

let PORT;
async function api(p, opts = {}) {
    const headers = {};
    if (opts.token) headers.Authorization = 'Bearer ' + opts.token;
    let body = opts.body;
    if (body && !(body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }
    const res = await fetch(`http://127.0.0.1:${PORT}/api${p}`, { method: opts.method || 'GET', headers, body });
    let data = null;
    try { data = await res.json(); } catch (e) { /* رد فاضي */ }
    return { status: res.status, data: data || {} };
}

const tokenFor = (u) => jwt.sign({ id: u._id, role: u.role }, SECRET, { expiresIn: '1h' });

async function waitForServer(proc) {
    return new Promise((resolve, reject) => {
        let out = '';
        const t = setTimeout(() => reject(new Error('server did not start: ' + out)), 25000);
        proc.stdout.on('data', (d) => {
            out += d.toString();
            if (out.includes('Server running on port')) { clearTimeout(t); resolve(); }
        });
        proc.stderr.on('data', (d) => { out += d.toString(); });
        proc.on('exit', (code) => { clearTimeout(t); reject(new Error('server exited ' + code + ': ' + out)); });
    });
}

async function makeUser(data) {
    return User.create({ password: 'Passw0rd!', ...data });
}

(async() => {
    const mongo = await MongoMemoryServer.create();
    const uri = mongo.getUri();
    await mongoose.connect(uri);

    PORT = 5100 + Math.floor(Math.random() * 300);
    const proc = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
        env: { ...process.env, MONGO_URI: uri, JWT_SECRET: SECRET, PORT: String(PORT), CORS_ORIGINS: 'http://localhost:5173' },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    await waitForServer(proc);

    try {
        console.log('\n— الحسابات الأساسية —');
        const clinicA = await makeUser({ role: 'clinic', firstName: 'أحمد', lastName: 'النور', email: 'clinicA@t.test', clinicName: 'عيادة النور', specialization: 'Pediatrics', address: 'الدقي', mapsUrl: 'https://www.google.com/maps/search/?api=1&query=30.03,31.21' });
        // عيادة تانية بنفس التخصص (الأطفال) وباسم مختلف — التخصص مش فريد
        const clinicB = await makeUser({ role: 'clinic', firstName: 'هدى', lastName: 'البسمة', email: 'clinicB@t.test', clinicName: 'عيادة البسمة', specialization: 'Pediatrics', address: 'مدينة نصر' });
        const clinicF = await makeUser({ role: 'clinic', firstName: 'سمير', lastName: 'الأمل', email: 'clinicF@t.test', clinicName: 'عيادة الأمل', specialization: 'Gynecology', address: 'المنصورة' });
        const doctorD = await makeUser({ role: 'doctor', firstName: 'كريم', lastName: 'عبد الله', email: 'doctorD@t.test', specialization: 'Pediatrics', clinic: clinicA._id, consultationFee: 300 });
        const doctorG = await makeUser({ role: 'doctor', firstName: 'دينا', lastName: 'فاروق', email: 'doctorG@t.test', specialization: 'Gynecology', clinic: clinicF._id });
        // دكتور في العيادة التانية (البسمة) — عشان الحجز عندها
        const doctorH = await makeUser({ role: 'doctor', firstName: 'لمياء', lastName: 'صابر', email: 'doctorH@t.test', specialization: 'Pediatrics', clinic: clinicB._id, consultationFee: 180 });
        const patientE = await makeUser({ role: 'patient', firstName: 'محمد', lastName: 'السيد', email: 'patientE@t.test' });
        check('الحسابات اتزرعت', !!(clinicA._id && clinicB._id && doctorD._id && patientE._id));

        const tClinicA = tokenFor(clinicA);
        const tClinicB = tokenFor(clinicB);
        const tClinicF = tokenFor(clinicF);
        const tDoctorD = tokenFor(doctorD);
        const tDoctorG = tokenFor(doctorG);
        const tPatient = tokenFor(patientE);

        // ── تسجيل الجهات من الفورم ──────────────────────────────
        console.log('\n— تسجيل جهة جديدة: النوع ورابط الخرائط —');
        const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6300010000050001', 'hex');
        const regForm = (fields) => {
            const fd = new FormData();
            Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
            fd.append('image', new Blob([png], { type: 'image/png' }), 'photo.png');
            return fd;
        };
        let r = await api('/auth/register', { method: 'POST', body: regForm({ role: 'clinic', firstName: 'ن', lastName: 'ج', email: 'noSpec@t.test', password: 'Passw0rd!', clinicName: 'بدون تخصص', address: 'القاهرة' }) });
        check('تسجيل عيادة من غير تخصص → 400', r.status === 400, r.data);

        r = await api('/auth/register', { method: 'POST', body: regForm({ role: 'clinic', firstName: 'ن', lastName: 'ج', email: 'badMap@t.test', password: 'Passw0rd!', clinicName: 'لينك غلط', specialization: 'Pediatrics', address: 'القاهرة', mapsUrl: 'https://example.com/place' }) });
        check('رابط مش خرائط جوجل → 400', r.status === 400, r.data);

        r = await api('/auth/register', { method: 'POST', body: regForm({ role: 'clinic', firstName: 'منى', lastName: 'دلتا', email: 'newClinic@t.test', password: 'Passw0rd!', clinicName: 'عيادة جديدة', specialization: 'Dentistry', address: 'طنطا', mapsUrl: 'https://maps.app.goo.gl/xyz123' }) });
        check('تسجيل عيادة بتخصص ورابط خرائط → 201', r.status === 201, r.data);
        check('التخصص اتحفظ على العيادة', r.data.user && r.data.user.specialization === 'Dentistry', r.data.user && r.data.user.specialization);
        check('رابط الخرائط اتحفظ', r.data.user && r.data.user.mapsUrl === 'https://maps.app.goo.gl/xyz123', r.data.user && r.data.user.mapsUrl);

        // ── ميزة المعامل والشراكات اتشالت ───────────────────────
        console.log('\n— المعامل ومراكز الأشعة والشراكات: اتشالت من المنصة —');
        r = await api('/partnerships', { method: 'POST', token: tClinicA, body: { recipientId: clinicF._id, subscription: 1500 } });
        check('راوت الشراكات مش موجود → 404', r.status === 404, r.data);
        r = await api('/clinics/' + clinicA._id + '/partners');
        check('راوت شركاء العيادة مش موجود → 404', r.status === 404, r.data);

        // ── دعوة دكتور ──────────────────────────────────────────
        console.log('\n— دعوة دكتور من عيادة + قبول الدكتور —');
        r = await api('/clinics/me/doctor-directory', { token: tClinicA });
        check('قايمة الدكاتره للعيادة (بدون إيميلات)', r.status === 200 && (r.data.doctors || []).every((d) => !d.email), r.data.doctors);
        check('قايمة الدكاتره فيها دكتور من عيادة تانية', (r.data.doctors || []).some((d) => String(d._id) === String(doctorG._id)));

        r = await api('/clinics/me/invitations', { method: 'POST', token: tClinicA, body: { doctorId: doctorG._id, message: 'انضم لفريقنا' } });
        check('العيادة تبعت دعوة لدكتور → 201', r.status === 201, r.data);
        r = await api('/clinics/me/invitations', { method: 'POST', token: tClinicA, body: { doctorId: doctorG._id } });
        check('دعوة مكررة → 409', r.status === 409, r.data);

        r = await api('/doctors/me/invitations', { token: tDoctorG });
        const inv = (r.data.invitations || []).find((i) => i.status === 'pending');
        check('الدكتور يشوف الدعوة', r.status === 200 && !!inv, r.data.invitations);
        r = await api(`/doctors/me/invitations/${inv._id}/accept`, { method: 'PATCH', token: tDoctorG });
        check('الدكتور يقبل الدعوة → 200', r.status === 200, r.data);
        const doctorGAfter = await User.findById(doctorG._id).lean();
        check('الدكتور اتنقل للعيادة الجديدة', String(doctorGAfter.clinic) === String(clinicA._id), String(doctorGAfter.clinic));
        check('الدكتور خد تخصص العيادة الجديدة', doctorGAfter.specialization === 'Pediatrics', doctorGAfter.specialization);
        r = await api('/clinics/me/invitations', { token: tClinicA });
        check('العيادة تشوف الدعوة accepted', (r.data.invitations || []).some((i) => i.status === 'accepted'));

        // ── طلب انضمام من حساب مريض: العيادة ماينفعش توافق ──────────
        console.log('\n— حساب المريض مايتحولش لدكتور بالموافقة —');
        const jr = await JoinRequest.create({ clinic: clinicA._id, applicant: patientE._id, specialization: 'General Medicine', experienceYears: 3, certificates: [] });
        r = await api(`/clinics/me/doctors/${jr._id}/approve`, { method: 'PATCH', token: tClinicA });
        check('العيادة ما توافقش على حساب مريض → 409', r.status === 409, r.data);
        const patientAfter = await User.findById(patientE._id).lean();
        check('حساب المريض فضل مريض', patientAfter.role === 'patient', { role: patientAfter.role });
        check('الطلب فضل pending', (await JoinRequest.findById(jr._id).lean()).status === 'pending');

        // ── طلب الانضمام: دكاتره بس ──────────────────────────────
        console.log('\n— طلب الانضمام لحسابات الدكاتره بس —');
        const patientM = await makeUser({ role: 'patient', firstName: 'سلمى', lastName: 'فؤاد', email: 'patientM@t.test' });
        const tPatientM = tokenFor(patientM);
        const applyFd = new FormData();
        applyFd.append('clinicId', String(clinicB._id));
        applyFd.append('jobTitle', 'أخصائي');
        applyFd.append('certificates', new Blob([Buffer.from('%PDF-1.4')], { type: 'application/pdf' }), 'c.pdf');
        r = await api('/doctors/apply', { method: 'POST', token: tPatientM, body: applyFd });
        check('المريض مايقدرش يبعت طلب انضمام → 403', r.status === 403, r.data);
        const applyFd2 = new FormData();
        applyFd2.append('clinicId', String(clinicB._id));
        applyFd2.append('certificates', new Blob([Buffer.from('%PDF-1.4')], { type: 'application/pdf' }), 'c.pdf');
        r = await api('/doctors/apply', { method: 'POST', token: tClinicB, body: applyFd2 });
        check('العيادة ما تقدرش تقدّم كدكتور → 403', r.status === 403, r.data);
        r = await api('/doctors/apply', { method: 'POST', body: applyFd2 });
        check('من غير تسجيل دخول → 401', r.status === 401, r.data);
        r = await api('/doctors/join', { method: 'POST', token: tPatientM, body: { doctorId: String(doctorD._id) } });
        check('مفيش راوت لطلب الانضمام لدكتور → 404', r.status === 404, r.data);
        r = await api('/doctors/my-request', { token: tPatientM });
        check('حالة الطلب بتتقرا عادي (قراءة بس)', r.status === 200 && 'request' in r.data, r.data);

        // دكتور بيقدّم لعيادة تانية: 201، والعيادة توافق فينتقل بتخصصها
        const doctorZ = await makeUser({ role: 'doctor', firstName: 'زياد', lastName: 'منير', email: 'doctorZ@t.test', specialization: 'Pediatrics', clinic: clinicA._id });
        const tDoctorZ = tokenFor(doctorZ);
        const applyFd3 = new FormData();
        applyFd3.append('clinicId', String(clinicF._id));
        applyFd3.append('jobTitle', 'استشاري');
        applyFd3.append('certificates', new Blob([Buffer.from('%PDF-1.4')], { type: 'application/pdf' }), 'c.pdf');
        r = await api('/doctors/apply', { method: 'POST', token: tDoctorZ, body: applyFd3 });
        check('الدكتور يبعت طلب انضمام لعيادة تانية → 201', r.status === 201, r.data);
        const jrDoc = await JoinRequest.findOne({ applicant: doctorZ._id, status: 'pending' }).lean();
        check('الطلب اتسجل في الداتابيز', !!jrDoc, jrDoc);
        r = await api(`/clinics/me/doctors/${jrDoc._id}/approve`, { method: 'PATCH', token: tClinicF });
        check('العيادة توافق على طلب دكتور → 200', r.status === 200, r.data);
        const doctorMoved = await User.findById(doctorZ._id).lean();
        check('الدكتور انتقل للعيادة الجديدة', String(doctorMoved.clinic) === String(clinicF._id), String(doctorMoved.clinic));
        check('الدكتور خد تخصص العيادة الجديدة', doctorMoved.specialization === 'Gynecology', doctorMoved.specialization);
        check('الدكتور فضل دكتور', doctorMoved.role === 'doctor', doctorMoved.role);

        // ── المسار الكامل: تسجيل دكتور → موافقة العيادة → دكتور في العيادة ──
        console.log('\n— المسار الكامل لتسجيل دكتور جديد —');
        const newDocEmail = 'fullpath' + Date.now() + '@t.test';
        const regFull = new FormData();
        regFull.append('firstName', 'ياسمين'); regFull.append('lastName', 'شاكر');
        regFull.append('email', newDocEmail); regFull.append('password', 'Passw0rd!');
        regFull.append('phone', '01055556666'); regFull.append('clinicId', String(clinicF._id));
        regFull.append('jobTitle', 'أخصائي'); regFull.append('experienceYears', '6');
        regFull.append('licenseNumber', 'LIC-77'); regFull.append('bio', 'خبرة في النساء والتوليد');
        regFull.append('image', new Blob([Buffer.from('png')], { type: 'image/png' }), 'p.png');
        regFull.append('certificates', new Blob([Buffer.from('%PDF-1.4')], { type: 'application/pdf' }), 'c.pdf');
        r = await api('/doctors/register', { method: 'POST', body: regFull });
        check('تسجيل دكتور جديد → 201', r.status === 201, r.data);
        const pendingDoc = await User.findOne({ email: newDocEmail }).lean();
        check('الحساب اتعمل بدور دكتور', pendingDoc && pendingDoc.role === 'doctor', pendingDoc && pendingDoc.role);
        check('الحساب لسه من غير عيادة', pendingDoc && !pendingDoc.clinic, pendingDoc && String(pendingDoc.clinic));
        const pendingReq = await JoinRequest.findOne({ applicant: pendingDoc._id, status: 'pending' }).lean();
        check('فيه طلب انضمام pending للعيادة', !!pendingReq);
        r = await api('/auth/login', { method: 'POST', body: { role: 'doctor', email: newDocEmail, password: 'Passw0rd!' } });
        check('الدكتور الجديد يدخل قبل الموافقة (role=doctor) → 200', r.status === 200 && !!r.data.token, r.data.error);
        r = await api('/doctors');
        check('الدكتور قبل الموافقة مش ظاهر في قايمة الأطباء', !(r.data.doctors || []).some((d) => String(d._id) === String(pendingDoc._id)));
        r = await api(`/clinics/me/doctors/${pendingReq._id}/approve`, { method: 'PATCH', token: tClinicF });
        check('العيادة توافق على طلب الدكتور الجديد → 200', r.status === 200, r.data);
        const approvedDoc = await User.findById(pendingDoc._id).lean();
        check('بقى دكتور في العيادة', approvedDoc.role === 'doctor' && String(approvedDoc.clinic) === String(clinicF._id), { role: approvedDoc.role, clinic: String(approvedDoc.clinic) });
        check('وخد تخصص العيادة', approvedDoc.specialization === 'Gynecology', approvedDoc.specialization);
        r = await api('/doctors');
        check('بقى ظاهر في قايمة الأطباء بعد الموافقة', (r.data.doctors || []).some((d) => String(d._id) === String(pendingDoc._id)));
        r = await api('/bookings', { method: 'POST', token: (await api('/auth/login', { method: 'POST', body: { role: 'doctor', email: newDocEmail, password: 'Passw0rd!' } })).data.token, body: { localId: Date.now() + 77, clinicId: String(clinicF._id), doctorId: String(pendingDoc._id), appointmentDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10), bookingTime: '10:00', patientName: 'س', patientPhone: '01000000000' } });
        check('الدكتور الجديد مايحجزش → 403', r.status === 403, r.data);

        // ── الحجز ممنوع لغير المرضى ─────────────────────────────
        console.log('\n— منع الحجز لحسابات الدكتور والعيادة والمعمل —');
        // المواعيد بقت بتواريخ (مش أسماء أيام): isoDate(10) = بعد ١٠ أيام
        const isoDate = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); };
        const bookingBody = { localId: Date.now(), clinicId: String(clinicA._id), doctorId: String(doctorD._id), appointmentDate: isoDate(10), bookingTime: '10:30', patientName: 'سلمى خالد', patientPhone: '01123456789' };
        r = await api('/bookings', { method: 'POST', token: tDoctorD, body: bookingBody });
        check('الدكتور مايحجزش → 403', r.status === 403, r.data);
        r = await api('/bookings', { method: 'POST', token: tClinicA, body: bookingBody });
        check('العيادة ما تحجزش → 403', r.status === 403, r.data);
        r = await api('/bookings', { method: 'POST', token: tDoctorG, body: bookingBody });
        check('دكتور تاني مايحجزش → 403', r.status === 403, r.data);

        const patientF = await makeUser({ role: 'patient', firstName: 'سلمى', lastName: 'خالد', email: 'patientF@t.test' });
        const tPatientF = tokenFor(patientF);
        r = await api('/bookings', { method: 'POST', token: tPatientF, body: { ...bookingBody, localId: Date.now() + 1 } });
        check('المريض يحجز في العيادة → 201', r.status === 201, r.data);

        // كل الحجوزات على عيادة ودكتور: من غير دكتور مرفوض
        r = await api('/bookings', { method: 'POST', token: tPatientF, body: { localId: Date.now() + 2, clinicId: String(clinicB._id), appointmentDate: isoDate(3), bookingTime: '11:00', patientName: 'سلمى خالد', patientPhone: '01123456789', notes: 'كشف' } });
        check('حجز من غير دكتور مرفوض → 400', r.status === 400 && r.data.field === 'doctorId', r.data);

        r = await api('/bookings/mine', { token: tPatientF });
        check('حجوزات المريض راجعة بالكود', r.status === 200 && (r.data.bookings || []).length === 1 && !!r.data.bookings[0].code);

        // ── منع الحجز المزدوج (تاريخ + وقت) ────────────────────
        console.log('\n— الحجز المزدوج: ميعاد واحد مايتحجزش مرتين —');
        const patientH = await makeUser({ role: 'patient', firstName: 'نورا', lastName: 'سعيد', email: 'patientH@t.test' });
        const tPatientH = tokenFor(patientH);
        const slotDate = isoDate(12);
        const firstSlot = { localId: Date.now() + 30, clinicId: String(clinicA._id), doctorId: String(doctorD._id), appointmentDate: slotDate, bookingTime: '12:00', patientName: 'نورا سعيد', patientPhone: '01099998888' };
        r = await api('/bookings', { method: 'POST', token: tPatientH, body: firstSlot });
        check('أول حجز على الميعاد → 201', r.status === 201, r.data);
        const firstLocalId = r.data.booking && r.data.booking.localId;
        r = await api('/bookings', { method: 'POST', token: tPatientF, body: { ...firstSlot, localId: Date.now() + 31 } });
        check('مريض تاني على نفس الميعاد → 409 SLOT_TAKEN', r.status === 409 && r.data.code === 'SLOT_TAKEN', r.data);
        check('رسالة التعارض واضحة للمريض', typeof r.data.message === 'string' && r.data.message.length > 10, r.data);

        r = await api('/bookings/slots?date=' + slotDate + '&doctorId=' + doctorD._id);
        check('المواعيد المحجوزة بترجع في /bookings/slots', r.status === 200 && (r.data.taken || []).includes('12:00'), r.data);

        r = await api('/bookings', { method: 'POST', token: tPatientF, body: { ...firstSlot, localId: Date.now() + 32, appointmentDate: '2026-02-31' } });
        check('تاريخ مستحيل (31 فبراير) مرفوض → 400', r.status === 400 && r.data.field === 'appointmentDate', r.data);
        r = await api('/bookings', { method: 'POST', token: tPatientF, body: { ...firstSlot, localId: Date.now() + 33, bookingTime: '25:99' } });
        check('وقت غير صحيح مرفوض → 400', r.status === 400 && r.data.field === 'bookingTime', r.data);
        r = await api('/bookings', { method: 'POST', token: tPatientF, body: { ...firstSlot, localId: Date.now() + 34, appointmentDate: isoDate(-2) } });
        check('تاريخ في الماضي مرفوض → 400', r.status === 400 && r.data.field === 'appointmentDate', r.data);

        // ── تذكيرات الحجز: يوم قبل + ساعة قبل ──────────────────
        console.log('\n— تذكيرات الحجز —');
        r = await api('/notifications', { token: tPatientH });
        const reminders = r.data.notifications || [];
        check('كل حجز بيعمل تذكيرين', r.status === 200 && reminders.length === 2, reminders);
        check('التذكيرات قبل الموعد بيوم وبساعة', reminders.some((n) => n.kind === 'day-before') && reminders.some((n) => n.kind === 'hour-before'), reminders.map((n) => n.kind));

        const dayReminder = reminders.find((n) => n.kind === 'day-before');
        const hourReminder = reminders.find((n) => n.kind === 'hour-before');
        r = await api('/notifications/' + dayReminder._id, { method: 'PATCH', token: tPatientH, body: { action: 'postpone', postponeMinutes: 60 } });
        check('تأجيل التذكير بيغيّر وقته', r.status === 200 && new Date(r.data.notification.scheduledFor).getTime() === new Date(dayReminder.scheduledFor).getTime() + 3600000, r.data);

        const newTime = new Date(Date.now() + 5 * 3600 * 1000).toISOString();
        r = await api('/notifications/' + hourReminder._id, { method: 'PATCH', token: tPatientH, body: { action: 'retime', scheduledFor: newTime } });
        check('تعديل وقت التذكير شغال', r.status === 200 && new Date(r.data.notification.scheduledFor).getTime() === new Date(newTime).getTime(), r.data);

        r = await api('/notifications/' + hourReminder._id, { method: 'PATCH', token: tPatientH, body: { action: 'retime', scheduledFor: new Date(Date.now() - 60000).toISOString() } });
        check('تذكير في الماضي مرفوض → 400', r.status === 400, r.data);

        r = await api('/notifications/' + hourReminder._id, { method: 'DELETE', token: tPatientH });
        check('حذف التذكير شغال', r.status === 200, r.data);
        r = await api('/notifications', { token: tPatientH });
        check('التذكير المحذوف اختفى من القايمة', (r.data.notifications || []).length === 1, r.data.notifications);

        // الموعد اتغيّر → التذكيرات بتتظبط
        r = await api('/bookings/' + firstLocalId, { method: 'PATCH', token: tPatientH, body: { appointmentDate: isoDate(14), bookingTime: '12:30' } });
        check('تعديل الموعد شغال', r.status === 200 && r.data.booking.appointmentDate === isoDate(14), r.data);
        r = await api('/notifications', { token: tPatientH });
        const movedReminder = (r.data.notifications || [])[0];
        check('التذكيرات اتحركت مع الموعد الجديد', movedReminder && new Date(movedReminder.appointmentAt).toISOString().slice(0, 10) === isoDate(14), movedReminder);

        r = await api('/bookings/' + firstLocalId, { method: 'PATCH', token: tPatientH, body: { appointmentDate: isoDate(10), bookingTime: '10:30' } });
        check('تعديل الموعد لميعاد محجوز → 409', r.status === 409 && r.data.code === 'SLOT_TAKEN', r.data);

        // الإلغاء بيرجّع الميعاد متاح تاني
        r = await api('/bookings/' + firstLocalId, { method: 'DELETE', token: tPatientH });
        check('إلغاء الحجز شغال', r.status === 200, r.data);
        r = await api('/notifications', { token: tPatientH });
        check('تذكيرات الحجز الملغي اتلغت', (r.data.notifications || []).length === 0, r.data.notifications);
        r = await api('/bookings', { method: 'POST', token: tPatientF, body: { ...firstSlot, localId: Date.now() + 40 } });
        check('بعد الإلغاء الميعاد رجع متاح لغيره → 201', r.status === 201, r.data);

        // ── التقييم والمراجعة ───────────────────────────────────
        console.log('\n— التقييم والمراجعة —');
        r = await api('/reviews', { method: 'POST', token: tPatientH, body: { providerId: String(clinicA._id), doctorId: String(doctorD._id), rating: 5, comment: 'دكتور ممتاز والانتظار قصير.' } });
        check('تقديم تقييم بالنجوم والتعليق → 201', r.status === 201 && r.data.review.rating === 5, r.data);
        r = await api('/doctors/' + doctorD._id);
        check('التقييم بيظهر في بروفايل الدكتور', r.data.doctor.rating === 5 && r.data.doctor.reviewCount === 1, { rating: r.data.doctor.rating, count: r.data.doctor.reviewCount });
        r = await api('/reviews?doctorId=' + doctorD._id);
        check('قايمة تقييمات الدكتور بترجع التعليق', r.status === 200 && (r.data.reviews || []).length === 1 && r.data.reviews[0].comment.includes('ممتاز'), r.data);
        r = await api('/reviews', { method: 'POST', token: tPatientH, body: { providerId: String(clinicA._id), doctorId: String(doctorD._id), rating: 4, comment: 'تحديث لتقييمي بعد زيارة تانية.' } });
        check('نفس المريض يقدر يعدّل تقييمه', r.status === 200 && r.data.updated === true, r.data);
        r = await api('/reviews?doctorId=' + doctorD._id);
        check('التقييم المعدّل مش متكرر', (r.data.reviews || []).length === 1 && r.data.summary.rating === 4, r.data.summary);
        r = await api('/reviews', { method: 'POST', token: tPatientH, body: { providerId: String(clinicA._id), doctorId: String(doctorD._id), rating: 9, comment: 'نجوم غلط' } });
        check('تقييم خارج ١..٥ مرفوض → 400', r.status === 400 && r.data.field === 'rating', r.data);
        r = await api('/reviews', { method: 'POST', token: tPatientH, body: { providerId: String(clinicA._id), doctorId: String(doctorD._id), rating: 5, comment: 'قصير' } });
        check('تعليق قصير جدًا مرفوض → 400', r.status === 400 && r.data.field === 'comment', r.data);
        r = await api('/reviews', { method: 'POST', token: tDoctorD, body: { providerId: String(clinicA._id), rating: 5, comment: 'دكتور بيقيّم نفسه' } });
        check('الدكتور مايقدرش يقيّم → 403', r.status === 403, r.data);
        r = await api('/reviews', { method: 'POST', body: { providerId: String(clinicA._id), rating: 5, comment: 'من غير تسجيل دخول' } });
        check('التقييم محتاج تسجيل دخول → 401', r.status === 401, r.data);
        r = await api('/reviews', { method: 'POST', token: tPatientF, body: { providerId: String(clinicB._id), rating: 4, comment: 'العيادة منظمة والاستقبال سريع.' } });
        check('تقييم عيادة من غير حجز → 201', r.status === 201, r.data);
        r = await api('/clinics/' + clinicB._id);
        check('تقييم العيادة بيظهر في بروفايلها', r.data.clinic.rating === 4 && r.data.clinic.reviewCount === 1, r.data.clinic);

        // ── التقييم بعد تأكيد الحضور بالـ QR ────────────────────
        console.log('\n— التقييم بعد الحضور: تنبيه بعد الـ QR من غير ما التقييم يتقفل —');
        const patientK = await makeUser({ role: 'patient', firstName: 'هدى', lastName: 'فؤاد', email: 'patientK@t.test' });
        const tPatientK = tokenFor(patientK);

        // التقييم مفتوح في أي وقت: مريض من غير أي حجز يقدر يقيّم
        r = await api('/reviews', { method: 'POST', token: tPatientK, body: { providerId: String(clinicB._id), rating: 5, comment: 'الكشف كان سريع والاستقبال محترم.' } });
        check('التقييم مفتوح من غير أي حجز (مفيش قفل) → 201', r.status === 201, r.data);
        check('تقييم من غير حضور مايتعلّمش «حجز حقيقي»', r.data.review && r.data.review.verified === false, r.data.review);

        r = await api('/reviews/pending', { token: tPatientK });
        check('قبل الحضور: مفيش طلبات تقييم', r.status === 200 && (r.data.pending || []).length === 0, r.data);

        // حجز عند الدكتور ثم تسجيل الحضور بالـ QR
        r = await api('/bookings', { method: 'POST', token: tPatientK, body: { localId: Date.now() + 60, clinicId: String(clinicA._id), doctorId: String(doctorD._id), appointmentDate: isoDate(1), bookingTime: '09:00', patientName: 'هدى فؤاد', patientPhone: '01012345678' } });
        check('حجز جديد عند الدكتور → 201', r.status === 201, r.data);
        const attendedCode = r.data.booking.code;

        r = await api('/reviews/pending', { token: tPatientK });
        check('الحجز المؤكد لسه مش طلب تقييم', (r.data.pending || []).length === 0, r.data);

        r = await api('/bookings/checkin', { method: 'POST', token: tDoctorD, body: { code: attendedCode } });
        check('الدكتور يسجّل الحضور بالـ QR → 200', r.status === 200, r.data);

        r = await api('/reviews/pending', { token: tPatientK });
        const pend = (r.data.pending || [])[0];
        check('بعد الحضور: طلب تقييم للدكتور', r.status === 200 && (r.data.pending || []).length === 1 && pend.target === 'doctor', r.data);
        check('طلب التقييم فيه كود الحجز والدكتور والجهة', !!(pend && pend.bookingCode === attendedCode && String(pend.doctorId) === String(doctorD._id) && String(pend.providerId) === String(clinicA._id)), pend);

        r = await api('/reviews', { method: 'POST', token: tPatientK, body: { providerId: String(clinicA._id), doctorId: String(doctorD._id), rating: 5, comment: 'زيارة منظمة والدكتور شرح كل حاجة بالتفصيل.' } });
        check('تقييم بعد الحضور → 201', r.status === 201, r.data);
        check('التقييم اتعلّم «حجز حقيقي» لوحده من غير كود', r.data.review && r.data.review.verified === true, r.data.review);

        r = await api('/reviews/pending', { token: tPatientK });
        check('بعد ما قيّم: الطلب اختفى', (r.data.pending || []).length === 0, r.data);

        // العيادة تسجّل الحضور بالـ QR والتقييم بيبقى على العيادة
        r = await api('/bookings', { method: 'POST', token: tPatientK, body: { localId: Date.now() + 61, clinicId: String(clinicB._id), doctorId: String(doctorH._id), appointmentDate: isoDate(1), bookingTime: '11:00', patientName: 'هدى فؤاد', patientPhone: '01012345678' } });
        check('حجز تاني في عيادة تانية → 201', r.status === 201, r.data);
        const clinicBCode = r.data.booking.code;
        r = await api('/bookings/checkin', { method: 'POST', token: tClinicB, body: { code: clinicBCode } });
        check('العيادة تسجّل الحضور → 200', r.status === 200, r.data);
        r = await api('/reviews/pending', { token: tPatientK });
        check('بعد الحضور: طلب تقييم', (r.data.pending || []).length >= 1, r.data);
        r = await api('/reviews', { method: 'POST', token: tPatientK, body: { providerId: String(clinicB._id), rating: 4, comment: 'النتيجة طلعت في نفس اليوم والاستقبال منظم.' } });
        check('تقييم العيادة بعد الحضور معلّم verified', (r.status === 201 || r.status === 200) && r.data.review.verified === true, r.data);

        r = await api('/reviews/pending', { token: tPatientH });
        check('مريض تاني (حجز ملغي بس) مالوش طلبات تقييم', (r.data.pending || []).length === 0, r.data);
        r = await api('/reviews/pending', { token: tDoctorD });
        check('الدكتور مالوش طلبات تقييم (مش مريض)', r.status === 200 && (r.data.pending || []).length === 0, r.data);


        // ── القوايم والتخصصات والبروفايل ─────────────────────────
        console.log('\n— القوايم: العيادات والتخصصات + البروفايل —');
        r = await api('/clinics');
        const peds = (r.data.clinics || []).filter((c) => c.specialization === 'Pediatrics');
        check('قايمة العيادات بترجع العيادات', r.status === 200 && (r.data.clinics || []).length >= 3, (r.data.clinics || []).length);
        check('عيادتين بنفس التخصص مسموحين', peds.length >= 2, peds.map((c) => c.name));
        check('قايمة العيادات مافيهاش نوع جهة', (r.data.clinics || []).every((c) => !('clinicType' in c)));
        r = await api('/clinics/' + clinicA._id);
        check('بروفايل العيادة فيه أطباؤها', r.status === 200 && (r.data.doctors || []).length >= 1);
        check('بروفايل العيادة فيه رابط الخرائط', r.data.clinic && r.data.clinic.mapsUrl.startsWith('https://'));
        check('بروفايل العيادة مافيهوش شراكات', !('partners' in r.data));
        r = await api('/doctors/' + doctorD._id);
        check('بروفايل الدكتور شغال', r.status === 200 && r.data.doctor.name.includes('كريم'));

        // ── التخصص ملك العيادة ──────────────────────────────────
        console.log('\n— التخصص ملك العيادة + الصيدلية والمعمل —');
        r = await api('/specialties');
        const pedsCard = (r.data.specialties || []).find((x) => x.value === 'Pediatrics');
        check('كارت التخصص بيعدّ العيادات مش الدكاتره', pedsCard && pedsCard.clinicsCount >= 2 && !('doctorsCount' in pedsCard), pedsCard);

        // العيادة تضيف صيدلية ومعمل
        r = await api('/auth/me', { method: 'PUT', token: tClinicA, body: {
            pharmacyName: 'صيدلية النور', pharmacyAddress: '14 شارع التحرير، الدقي', pharmacyPhone: '0223456701', pharmacyMapsUrl: 'https://maps.app.goo.gl/ph1',
            labName: 'معمل الدقة', labAddress: '8 شارع الجيزة، المهندسين', labPhone: '0223456702', labMapsUrl: 'https://maps.app.goo.gl/lb1'
        } });
        check('العيادة تحفظ الصيدلية والمعمل → 200', r.status === 200, r.data);
        r = await api('/clinics/' + clinicA._id);
        check('الصيدلية ظاهرة على كارت العيادة', r.data.clinic.pharmacy && r.data.clinic.pharmacy.name === 'صيدلية النور' && r.data.clinic.pharmacy.phone === '0223456701', r.data.clinic.pharmacy);
        check('المعمل ظاهر على كارت العيادة', r.data.clinic.lab && r.data.clinic.lab.name === 'معمل الدقة', r.data.clinic.lab);
        r = await api('/clinics');
        const withPharmacy = (r.data.clinics || []).find((c) => String(c._id) === String(clinicA._id));
        check('الصيدلية والمعمل بيظهروا في قايمة العيادات كمان', !!(withPharmacy && withPharmacy.pharmacy && withPharmacy.lab));
        const withoutLinked = (r.data.clinics || []).find((c) => String(c._id) === String(clinicF._id));
        check('العيادة اللي ماضافتش حاجة بترجع null', !!(withoutLinked && withoutLinked.pharmacy === null && withoutLinked.lab === null));

        r = await api('/auth/me', { method: 'PUT', token: tClinicA, body: { pharmacyMapsUrl: 'https://example.com/not-maps' } });
        check('رابط صيدلية مش خرائط جوجل مرفوض → 400', r.status === 400, r.data);

        r = await api('/auth/me', { method: 'PUT', token: tClinicA, body: { pharmacyName: '', pharmacyAddress: '', pharmacyPhone: '', pharmacyMapsUrl: '', labName: '', labAddress: '', labPhone: '', labMapsUrl: '' } });
        check('العيادة تقدر تشيل الصيدلية والمعمل', r.status === 200, r.data);
        r = await api('/clinics/' + clinicA._id);
        check('بعد الحذف بيرجعوا null', r.data.clinic.pharmacy === null && r.data.clinic.lab === null, r.data.clinic);

        // تخصص العيادة بيتغير → أطباؤها بيتغيروا معاها
        r = await api('/auth/me', { method: 'PUT', token: tClinicB, body: { specialization: 'Dermatology' } });
        check('العيادة تغيّر تخصصها → 200', r.status === 200, r.data);
        const doctorAfterSpec = await User.findById(doctorD._id).lean();
        check('تخصص العيادة التانية اتغير', doctorAfterSpec && doctorAfterSpec.specialization === 'Pediatrics');

        // ── الإحصائيات العامة + لوحة الأدمن ─────────────────────
        console.log('\n— الإحصائيات ولوحة الأدمن —');
        r = await api('/public/stats');
        check('إحصائيات عامة فيها عدد العيادات', r.status === 200 && r.data.clinics >= 3, r.data);
        check('إحصائيات عامة فيها عدد الدكاتره والمرضى', r.data.doctors >= 1 && r.data.patients >= 3, r.data);
        check('إحصائيات عامة مافيهاش معامل ولا أشعة', !('labs' in r.data) && !('radiology' in r.data), r.data);

        clinicA.isAdmin = true;
        await clinicA.save();
        const tAdmin = tokenFor(clinicA);
        r = await api('/admin/stats', { token: tAdmin });
        check('لوحة الأدمن شغالة للأدمن', r.status === 200 && typeof r.data.clinics === 'number', r.data);
        r = await api('/admin/stats', { token: tPatientF });
        check('لوحة الأدمن مرفوضة للمريض → 403', r.status === 403, r.data);

        // ── روابط كارت الحجز (موديول الفرونت): أوبر + مكان الصيدلية والمعمل ──
        // الموديول بيشتغل في المتصفح (window)، فبنحمّله هنا في sandbox وبنختبر
        // بناء اللينكات نفسها: إحداثيات أوبر، بديل العنوان، وإخفاء اللي مش موجود.
        console.log('\n— روابط كارت الحجز: أوبر + مكان الصيدلية والمعمل —');
        const vm = require('vm');
        const fs = require('fs');
        const linksSrc = fs.readFileSync(path.join(__dirname, '..', '..', 'clint', 'JS', 'booking-links.js'), 'utf8');
        const sandbox = {
            window: {},
            document: { addEventListener() {} },
            location: { origin: 'http://127.0.0.1' },
            URLSearchParams,
            encodeURIComponent,
            console
        };
        vm.createContext(sandbox);
        vm.runInContext(linksSrc, sandbox);
        const BL = sandbox.window.BookingLinks;
        check('موديول روابط الحجز بيتحمّل', !!BL && typeof BL.render === 'function' && typeof BL.uberUrl === 'function');

        const coords1 = BL.coordsFromUrl('https://www.google.com/maps/search/?api=1&query=30.0381,31.2118');
        check('إحداثيات العيادة من رابط ?query=lat,lng', coords1 && coords1.lat === 30.0381 && coords1.lng === 31.2118, coords1);
        const coords2 = BL.coordsFromUrl('https://www.google.com/maps/@30.0626,31.2497,15z');
        check('إحداثيات العيادة من رابط @lat,lng', coords2 && coords2.lat === 30.0626 && coords2.lng === 31.2497, coords2);
        const coords3 = BL.coordsFromUrl('https://www.google.com/maps/place/x/data=!3d31.0409!4d31.3785');
        check('إحداثيات العيادة من رابط !3d!4d', coords3 && coords3.lat === 31.0409 && coords3.lng === 31.3785, coords3);
        check('رابط خرائط مختصر من غير إحداثيات بيرجع null', BL.coordsFromUrl('https://maps.app.goo.gl/ph1') === null);
        check('إحداثيات بره النطاق مرفوضة', BL.coordsFromUrl('https://www.google.com/maps/search/?api=1&query=300,500') === null);

        const clinicWithCoords = {
            name: 'عيادة النور للأطفال',
            address: '12 شارع التحرير، الدقي، الجيزة',
            mapsUrl: 'https://www.google.com/maps/search/?api=1&query=30.0381,31.2118',
            pharmacy: { name: 'صيدلية النور', address: '14 شارع التحرير', mapsUrl: 'https://maps.app.goo.gl/ph1' },
            lab: { name: 'معمل الدقة', address: '8 شارع الجيزة', mapsUrl: 'https://maps.app.goo.gl/lb1' }
        };
        const uber = BL.uberUrl(clinicWithCoords);
        check('رابط أوبر Universal Link', uber.indexOf('https://m.uber.com/ul/?') === 0, uber);
        check('رابط أوبر بيبدأ من مكان المريض الحالي', uber.indexOf('pickup=my_location') > -1, uber);
        check('رابط أوبر بيحط إحداثيات العيادة كوجهة', uber.indexOf('dropoff%5Blatitude%5D=30.038100') > -1 && uber.indexOf('dropoff%5Blongitude%5D=31.211800') > -1, uber);
        check('رابط أوبر فيه اسم العيادة والعنوان', uber.indexOf('dropoff%5Bnickname%5D=') > -1 && uber.indexOf('dropoff%5Bformatted_address%5D=') > -1, uber);

        const clinicAddressOnly = { name: 'عيادة الشفاء', address: '5 شارع مصطفى النحاس، مدينة نصر', mapsUrl: 'https://maps.app.goo.gl/xyz', pharmacy: null, lab: null };
        const uberAddress = BL.uberUrl(clinicAddressOnly);
        check('عيادة من غير إحداثيات: أوبر بالعنوان', uberAddress.indexOf('dropoff%5Bformatted_address%5D=') > -1 && uberAddress.indexOf('latitude') === -1, uberAddress);
        check('عيادة من غير مكان خالص: مفيش زرار أوبر', BL.uberUrl({ name: 'عيادة', address: '', mapsUrl: '' }) === '');

        const fullHtml = BL.render(clinicWithCoords);
        check('الكارت فيه ٣ روابط لما الصيدلية والمعمل موجودين', (fullHtml.match(/class="bk-link /g) || []).length === 3, fullHtml);
        check('الكارت فيه لينك أوبر', fullHtml.indexOf('bk-link--uber') > -1);
        check('الكارت فيه لينك مكان الصيدلية', fullHtml.indexOf('bk-link--pharmacy') > -1 && fullHtml.indexOf('https://maps.app.goo.gl/ph1') > -1);
        check('الكارت فيه لينك مكان المعمل', fullHtml.indexOf('bk-link--lab') > -1 && fullHtml.indexOf('https://maps.app.goo.gl/lb1') > -1);
        check('الروابط بتفتح في تاب جديد بأمان', (fullHtml.match(/target="_blank"/g) || []).length === 3 && fullHtml.indexOf('rel="noopener noreferrer"') > -1);
        check('الكارت بلغة عربية افتراضيًا', fullHtml.indexOf('اطلب أوبر للعيادة') > -1, fullHtml);
        check('عيادة من غير صيدلية ولا معمل: مفيش أي لينك', BL.render({ name: 'عيادة البسمة', address: '3 شارع عباس العقاد', mapsUrl: 'https://www.google.com/maps/search/?api=1&query=30.0607,31.3405' }).indexOf('bk-link--pharmacy') === -1);
        check('صيدلية بعنوان من غير رابط خرائط: بحث خرائط بالعنوان', BL.placeUrl({ name: 'صيدلية', address: '7 شارع مصطفى النحاس', mapsUrl: '' }) === 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('7 شارع مصطفى النحاس'));
        check('مكان من غير عنوان ولا رابط: مفيش لينك', BL.placeUrl({ name: 'صيدلية' }) === '');
        check('نسخة المودال فوق الخلفية الغامقة', BL.render(clinicWithCoords, { onDark: true }).indexOf('bk-links--on-dark') > -1);

    } catch (err) {
        fails.push('استثناء: ' + err.message);
        console.error(err);
    } finally {
        proc.kill('SIGKILL');
        await mongoose.disconnect();
        await mongo.stop();
    }

    console.log(`\nالنتيجة: ${pass} نجح، ${fails.length} فشل`);
    if (fails.length) {
        fails.forEach((f) => console.log(' - ' + f));
        process.exit(1);
    }
    process.exit(0);
})();
