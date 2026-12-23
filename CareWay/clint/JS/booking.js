// ============================================================
// booking.js — صفحة الحجز (Care Way)
// الحجز بقى بتاريخ محدد + وقت محدد، والسيرفر هو اللي بيحكم:
// أي ميعاد محجوز بيرجع 409 SLOT_TAKEN، والصفحة بتعرض رسالة واضحة
// وتحدّث المواعيد المتاحة بدل ما تسيب المريض يحاول تاني بالغلط.
// ============================================================

function specName(value) { return window.CWI18n ? CWI18n.spec(value) : (value || ""); }
function cash(value) { return window.CWI18n ? CWI18n.money(value) : (value + " جنيه"); }

function _el(id) {
    return document.getElementById(id) || { addEventListener: function() {}, classList: { add: function() {}, remove: function() {}, toggle: function() {} } };
}

const token = localStorage.getItem("token");
const currentUser = JSON.parse(localStorage.getItem("user") || "null");
if (!token || !currentUser) {
    // الرسالة بلغة الصفحة اللي المريض جاي منها (العربي افتراضي)
    const isEnglish = localStorage.getItem("lang") === "en";
    localStorage.setItem("loginRequiredMessage", isEnglish
        ? "Please sign in first to complete your booking."
        : "سجّل دخول الأول عشان تكمّل الحجز.");
    window.location.href = "login.html";
}

// الحجز للمرضى بس: الدكتور والعيادة والمعمل ومركز الأشعة مايحجزوش
const BOOKING_ROLE = currentUser && (currentUser.userType || currentUser.role);
const BOOKING_BLOCKED = !!currentUser && BOOKING_ROLE !== "patient";

let selectedSlot = null;
let lastBookingData = null;

let clinics = [];
let doctorsCache = [];
let currentClinic = null;

const selectClinic = document.getElementById("select-clinic");
const selectDoctor = document.getElementById("select-dr");
const dateInput = document.getElementById("appt-date");
const timeSelect = document.getElementById("select-time");

function isEn() { return document.documentElement.lang === "en" || localStorage.getItem("lang") === "en"; }
function txt(ar, en) { return isEn() ? en : ar; }

// ── التواريخ ────────────────────────────────────────────────
const DAY_KEYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDaysStr(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function weekdayOf(dateStr) {
    const d = new Date(`${dateStr}T12:00:00`);
    return Number.isNaN(d.getTime()) ? null : DAY_KEYS[d.getDay()];
}

// 2026-12-27 → السبت ٢٧ ديسمبر 2026 / Sunday 27 December 2026
function fmtDate(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))) return dateStr || "";
    const d = new Date(`${dateStr}T12:00:00`);
    try {
        return new Intl.DateTimeFormat(isEn() ? "en-GB" : "ar-EG", {
            weekday: "long", day: "numeric", month: "long", year: "numeric"
        }).format(d);
    } catch (e) {
        return dateStr;
    }
}

function fmtDateTime(dateStr, time) {
    return `${fmtDate(dateStr)} — ${clock(time)}`;
}

function clock(value) { return window.CWI18n ? CWI18n.time(value) : (value || ""); }

// ── رسائل الحقول ────────────────────────────────────────────
const FIELD_MAP = {
    patientName: { input: "nam", error: "np" },
    patientEmail: { input: "em", error: "ep" },
    patientPhone: { input: "ph-n", error: "php" },
    appointmentDate: { input: "appt-date", error: "date-error" },
    bookingTime: { input: "select-time", error: "time-error" },
    doctorId: { input: "select-dr", error: "seldr" },
    clinicId: { input: "select-clinic", error: "cl" },
    birth: { input: "birth", error: "bip" },
    notes: { input: "note", error: "nop" }
};

function clearFieldError(field) {
    const map = FIELD_MAP[field];
    if (!map) return;
    const input = document.getElementById(map.input);
    const err = document.getElementById(map.error);
    if (input) { input.classList.remove("is-invalid"); input.removeAttribute("aria-invalid"); }
    if (err) err.textContent = "";
}

function clearAllErrors() {
    Object.keys(FIELD_MAP).forEach(clearFieldError);
    setAlert("");
}

function setFieldError(field, message) {
    const map = FIELD_MAP[field];
    if (!map) return;
    const input = document.getElementById(map.input);
    const err = document.getElementById(map.error);
    if (input) { input.classList.add("is-invalid"); input.setAttribute("aria-invalid", "true"); }
    if (err) err.textContent = message;
}

// رسالة عامة فوق الفورم (تعارض ميعاد / خطأ سيرفر) — بنفس شكل التنبيهات في الموقع
function setAlert(message, type) {
    const box = document.getElementById("bookingAlert");
    if (!box) return;
    if (!message) {
        box.className = "d-none";
        box.innerHTML = "";
        return;
    }
    box.className = "cw-alert cw-alert--" + (type || "warning");
    box.innerHTML = `<i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><div>${message}</div>`;
    box.setAttribute("role", "alert");
}

function setSelectMessage(select, ar, en) {
    if (!select) return;
    select.innerHTML = "";
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = txt(ar, en);
    opt.setAttribute("data-ar", ar);
    opt.setAttribute("data-en", en);
    select.appendChild(opt);
}

function getClinicName(id) {
    const c = clinics.find(function(x) { return String(x._id) === String(id); });
    return c ? c.name : "";
}

function getSelectedDoctor() {
    const id = selectDoctor ? selectDoctor.value : "";
    return doctorsCache.find(function(d) { return String(d._id) === String(id); }) || null;
}

function doctorFee(doc) {
    const fee = doc ? Number(doc.consultationFee) : 0;
    return fee > 0 ? fee : 0;
}

function feeText(doc) {
    const fee = doctorFee(doc);
    return fee > 0 ? cash(fee) : txt("يحدده المركز", "Set by the provider");
}

// ── تحميل العيادات ──────────────────────────────────────────
async function loadClinics() {
    if (!selectClinic) return [];
    if (typeof DCApi === "undefined") {
        setSelectMessage(selectClinic, "تعذّر تحميل الجهات", "Could not load providers");
        return [];
    }
    setSelectMessage(selectClinic, "جاري تحميل الجهات...", "Loading providers...");
    selectClinic.disabled = true;

    try {
        clinics = await DCApi.clinics();
    } catch (e) {
        setSelectMessage(selectClinic, "تعذّر تحميل الجهات. تأكد إن السيرفر شغال.", "Could not load providers. Make sure the server is running.");
        return [];
    }

    setSelectMessage(selectClinic, "اختر", "Select");
    selectClinic.firstChild.value = "select";
    clinics.forEach(function(c) {
        const opt = document.createElement("option");
        opt.value = c._id;
        opt.textContent = c.name + (c.specialization ? " — " + specName(c.specialization) : "");
        selectClinic.appendChild(opt);
    });
    selectClinic.disabled = false;

    if (!clinics.length) {
        setSelectMessage(selectClinic, "لا توجد جهات مسجلة بعد", "No providers registered yet");
        selectClinic.firstChild.value = "select";
    }
    return clinics;
}

const clinicsReady = loadClinics();

// ── تغيير الجهة → أطباؤها ───────────────────────────────────
async function onClinicChange() {
    const clinicId = selectClinic ? selectClinic.value : "";
    doctorsCache = [];
    clearFieldError("doctorId");
    clearFieldError("clinicId");
    setAlert("");

    currentClinic = clinics.find(function(c) { return String(c._id) === String(clinicId); }) || null;
    applyProviderMode();
    resetTimes(txt("اختار التاريخ الأول", "Pick the date first"));

    if (selectDoctor) setSelectMessage(selectDoctor, "اختر دكتوراً", "Select a doctor");
    updateSummary();

    if (!clinicId || clinicId === "select") return;

    if (selectDoctor) {
        selectDoctor.disabled = true;
        setSelectMessage(selectDoctor, "جاري تحميل الأطباء...", "Loading doctors...");
    }

    try {
        const data = await DCApi.clinic(clinicId);
        doctorsCache = data.doctors || [];
    } catch (e) {
        if (selectDoctor) setSelectMessage(selectDoctor, "تعذّر تحميل أطباء الجهة", "Could not load the provider's doctors");
        return;
    }

    if (!selectDoctor) return;
    selectDoctor.disabled = false;
    setSelectMessage(selectDoctor, "اختر دكتوراً", "Select a doctor");

    if (!doctorsCache.length) {
        setSelectMessage(selectDoctor, "الجهة دي مفيش فيها أطباء مسجلين لسه", "No doctors registered here yet");
        return;
    }

    doctorsCache.forEach(function(dr) {
        const opt = document.createElement("option");
        opt.value = dr._id;
        opt.textContent = dr.name + (dr.specialization ? " — " + specName(dr.specialization) : "");
        selectDoctor.appendChild(opt);
    });
    refreshTimes();
}

if (selectClinic) selectClinic.addEventListener("change", function() { void onClinicChange(); });
if (selectDoctor) {
    selectDoctor.addEventListener("change", function() {
        clearFieldError("doctorId");
        refreshTimes();
        updateSummary();
    });
}

// ── المواعيد المتاحة ────────────────────────────────────────
function resetTimes(placeholder) {
    if (!timeSelect) return;
    timeSelect.innerHTML = "";
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = placeholder || txt("اختر وقتاً", "Select a time");
    timeSelect.appendChild(opt);
    const hint = document.getElementById("slots-hint");
    if (hint) hint.textContent = "";
}

// مواعيد الدكتور في يوم معيّن (من جدوله في الداتابيز)
function doctorTimesFor(doctor, dateStr) {
    if (!doctor) return null;
    const day = weekdayOf(dateStr);
    const times = (doctor.schedule && doctor.schedule[day]) || [];
    return Array.isArray(times) ? times.filter(Boolean) : [];
}

async function fetchTaken(dateStr) {
    if (typeof DCApi === "undefined" || !dateStr) return [];
    const doctor = getSelectedDoctor();
    const params = new URLSearchParams({ date: dateStr });
    if (doctor) params.set("doctorId", doctor._id);
    else if (currentClinic) params.set("clinicId", currentClinic._id);
    try {
        const data = await DCApi.request("/bookings/slots?" + params.toString(), { auth: false });
        return data.taken || [];
    } catch (e) {
        return [];
    }
}

let refreshToken = 0;

async function refreshTimes() {
    if (!timeSelect) return;
    const hint = document.getElementById("slots-hint");
    const dateStr = dateInput ? dateInput.value : "";
    clearFieldError("bookingTime");

    if (!dateStr) {
        resetTimes(txt("اختار التاريخ الأول", "Pick the date first"));
        if (hint) hint.textContent = "";
        return;
    }
    if (!getSelectedDoctor()) {
        resetTimes(txt("اختار الدكتور الأول", "Pick the doctor first"));
        return;
    }

    const doctor = getSelectedDoctor();
    let times = doctorTimesFor(doctor, dateStr);

    if (!times || !times.length) {
        resetTimes(txt("مفيش مواعيد في اليوم ده", "No slots on this day"));
        if (hint) hint.textContent = txt("اختار يوم تاني — الدكتور مش متاح في اليوم ده.", "Pick another day — the doctor is not available on this date.");
        return;
    }

    // الوقت اللي عدّى النهارده مايتعرضش
    const today = todayStr();
    if (dateStr === today) {
        const now = new Date();
        const nowMinutes = now.getHours() * 60 + now.getMinutes() + 30;
        times = times.filter(function(t) {
            const [h, m] = t.split(":").map(Number);
            return h * 60 + m > nowMinutes;
        });
        if (!times.length) {
            resetTimes(txt("مفيش مواعيد فاضلة النهارده", "No slots left today"));
            if (hint) hint.textContent = txt("اختار يوم تاني.", "Pick another day.");
            return;
        }
    }

    const mine = ++refreshToken;
    const taken = await fetchTaken(dateStr);
    if (mine !== refreshToken) return; // طلب قديم — النتيجة دي مش بتاعت الاختيار الحالي

    timeSelect.innerHTML = "";
    const first = document.createElement("option");
    first.value = "";
    first.textContent = txt("اختار وقتاً", "Select a time");
    timeSelect.appendChild(first);

    times.forEach(function(t) {
        const opt = document.createElement("option");
        opt.value = t;
        const busy = taken.includes(t);
        opt.textContent = clock(t) + (busy ? txt(" — محجوز", " — booked") : "");
        if (busy) { opt.disabled = true; opt.setAttribute("data-taken", "1"); }
        timeSelect.appendChild(opt);
    });

    if (hint) {
        hint.textContent = taken.length
            ? txt("المواعيد المعلّمة «محجوز» اتاخدت خلاص.", "Slots marked booked are already taken.")
            : txt("المواعيد دي من جدول الدكتور في اليوم المختار.", "These times come from the doctor's schedule on that day.");
    }
    updateSummary();
}

_el("appt-date").addEventListener("change", function() {
    clearFieldError("appointmentDate");
    void refreshTimes();
});
_el("select-time").addEventListener("change", function() {
    clearFieldError("bookingTime");
    updateSummary();
});

// ── ملخص الموعد ─────────────────────────────────────────────
function updateSummary() {
    const card = document.getElementById("price-card");
    if (!card) return;

    const clinicVal = selectClinic ? selectClinic.value : "";
    const doctor = getSelectedDoctor();
    const dateVal = dateInput ? dateInput.value : "";
    const timeVal = timeSelect ? timeSelect.value : "";

    const ready = clinicVal && clinicVal !== "select" && dateVal && timeVal && doctor;

    if (!ready) { card.classList.add("d-none"); return; }

    document.getElementById("summary-clinic").textContent = currentClinic ? currentClinic.name : "-";
    document.getElementById("summary-doctor").textContent = doctor ? doctor.name : "-";
    document.getElementById("summary-time").textContent = fmtDateTime(dateVal, timeVal);
    document.getElementById("summary-price").textContent = feeText(doctor);
    card.classList.remove("d-none");
}

// ── التحقق من الفورم ────────────────────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm() {
    clearAllErrors();
    let firstBad = null;
    const bad = function(field, message) {
        setFieldError(field, message);
        if (!firstBad) firstBad = field;
    };

    const name = (document.getElementById("nam") || {}).value || "";
    const email = (document.getElementById("em") || {}).value || "";
    const phone = (document.getElementById("ph-n") || {}).value || "";
    const birth = (document.getElementById("birth") || {}).value || "";
    const note = (document.getElementById("note") || {}).value || "";
    const dateVal = dateInput ? dateInput.value : "";
    const timeVal = timeSelect ? timeSelect.value : "";

    if (!name.trim()) bad("patientName", txt("اكتب اسمك الكامل.", "Enter your full name."));
    else if (name.trim().length < 2) bad("patientName", txt("الاسم قصير جدًا.", "That name looks too short."));

    if (!email.trim()) bad("patientEmail", txt("اكتب بريدك الإلكتروني.", "Enter your email address."));
    else if (!EMAIL_RE.test(email.trim())) bad("patientEmail", txt("الشكل الصح: name@example.com", "Use the format name@example.com"));

    if (!phone.trim()) bad("patientPhone", txt("اكتب رقم الموبايل.", "Enter your phone number."));
    else {
        const digits = phone.replace(/[^\d]/g, "");
        if (digits.length < 7 || digits.length > 15) bad("patientPhone", txt("رقم الموبايل لازم يكون من ٧ لـ ١٥ رقم.", "Phone number must be 7 to 15 digits."));
    }

    if (!birth) bad("birth", txt("اختار تاريخ ميلادك.", "Pick your birth date."));

    if (!selectClinic || !selectClinic.value || selectClinic.value === "select") {
        bad("clinicId", txt("اختار الجهة.", "Choose the provider."));
    }
    if (!selectDoctor || !selectDoctor.value) {
        bad("doctorId", txt("اختار الدكتور.", "Choose the doctor."));
    }
    if (!dateVal) bad("appointmentDate", txt("اختار تاريخ الموعد.", "Pick the appointment date."));
    else if (dateVal < todayStr()) bad("appointmentDate", txt("التاريخ ده عدّى، اختار يوم جاي.", "That date has passed — pick an upcoming day."));
    if (!timeVal) bad("bookingTime", txt("اختار وقت الموعد.", "Pick the appointment time."));
    if (!note.trim()) bad("notes", txt("اكتب سبب الزيارة.", "Tell us what the visit is for."));
    else if (note.trim().length < 10) bad("notes", txt("اكتب ١٠ حروف على الأقل.", "Write at least 10 characters."));

    if (firstBad) {
        const map = FIELD_MAP[firstBad];
        const el = map && document.getElementById(map.input);
        if (el && el.focus) el.focus();
        return false;
    }
    return true;
}

// ── تأكيد الموعد ────────────────────────────────────────────
_el("confirm-appointment-btn").addEventListener("click", function(e) {
    e.preventDefault();
    if (BOOKING_BLOCKED) { showBookingBlocked(); return; }
    if (!validateForm()) return;

    const doctor = getSelectedDoctor();
    const dateVal = dateInput.value;
    const timeVal = timeSelect.value;

    document.getElementById("confirm-specialty").textContent = currentClinic ? currentClinic.name : "-";
    document.getElementById("confirm-doctor").textContent = doctor ? doctor.name : "-";
    document.getElementById("confirm-datetime").textContent = fmtDateTime(dateVal, timeVal);
    document.getElementById("confirm-price").textContent = feeText(doctor);

    selectedSlot = {
        doctorId: doctor ? doctor._id : null,
        doctorName: doctor ? doctor.name : undefined,
        clinicId: selectClinic.value,
        clinicName: getClinicName(selectClinic.value),
        date: dateVal,
        time: timeVal,
        fee: doctorFee(doctor)
    };

    const confirmModalEl = document.getElementById("bookingConfirmModal");
    if (!confirmModalEl) return;
    let confirmModal = bootstrap.Modal.getInstance(confirmModalEl);
    if (!confirmModal) confirmModal = new bootstrap.Modal(confirmModalEl);
    confirmModal.show();
});

_el("confirmBookingBtn").addEventListener("click", function() {
    const confirmModalEl = document.getElementById("bookingConfirmModal");
    const confirmModal = bootstrap.Modal.getInstance(confirmModalEl);
    if (confirmModal) confirmModal.hide();
    setTimeout(openPaymentModal, 350);
});

// ── حفظ الحجز: السيرفر الأول، وبعدها المتصفح ────────────────
async function submitBooking() {
    if (!selectedSlot) {
        setAlert(txt("اختار الميعاد الأول.", "Choose a time first."), "danger");
        return;
    }

    const payError = document.getElementById("payError");
    if (payError) { payError.className = "d-none mt-3"; payError.textContent = ""; }

    const submitBtn = document.querySelector("#paymentForm button[type=submit]");
    if (submitBtn) { submitBtn.disabled = true; submitBtn.dataset.label = submitBtn.textContent; submitBtn.textContent = txt("جاري الحجز...", "Booking..."); }

    const isFollowUp = document.getElementById("paymentForm").dataset.followUp === "true";
    const bookingItem = {
        id: Date.now(),
        userId: currentUser.id || currentUser._id,
        doctorId: selectedSlot.doctorId,
        doctorName: selectedSlot.doctorName,
        clinicId: selectedSlot.clinicId,
        clinicName: selectedSlot.clinicName,
        appointmentDate: selectedSlot.date,
        bookingDay: selectedSlot.date,
        bookingTime: selectedSlot.time,
        bookingDate: new Date().toISOString(),
        patientName: document.getElementById("nam").value.trim(),
        patientEmail: document.getElementById("em").value.trim(),
        patientPhone: document.getElementById("ph-n").value.trim(),
        notes: document.getElementById("note").value.trim(),
        amountPaid: isFollowUp ? 0 : selectedSlot.fee,
        status: "Confirmed",
        isFollowUp
    };

    try {
        if (!window.BookingQR) throw new Error(txt("تعذّر تسجيل الحجز", "Could not save the booking"));
        const saved = await BookingQR.register(bookingItem);
        bookingItem.code = saved.code;
        bookingItem.status = saved.status;

        const bookings = getBookings();
        bookings.push(bookingItem);
        saveBookings(bookings);
        lastBookingData = bookingItem;

        const payModalEl = document.getElementById("paymodal");
        const payModal = bootstrap.Modal.getInstance(payModalEl);
        if (payModal) payModal.hide();

        setAlert("");
        showBookingSuccessModal();
        showBookingSuccessLinks(bookingItem);
        resetForm();
    } catch (err) {
        // الميعاد اتحجز في نفس اللحظة من مريض تاني — رسالة واضحة + تحديث المواعيد
        if (err && err.status === 409) {
            const payModalEl = document.getElementById("paymodal");
            const payModal = bootstrap.Modal.getInstance(payModalEl);
            if (payModal) payModal.hide();

            setAlert(
                txt("الميعاد ده اتحجز للأسف قبل ما تأكد. اختار ميعاد تاني من المواعيد المتاحة — المواعيد المحجوزة معلّمة «محجوز».",
                    "That slot was taken just before you confirmed. Pick another time — booked slots are marked as booked."),
                "warning"
            );
            await refreshTimes();
            setFieldError("bookingTime", txt("الميعاد محجوز، اختار ميعاد تاني.", "This slot is taken — choose another one."));
            if (payError) payError.className = "d-none mt-3";
            return;
        }
        if (err && err.data && err.data.field) setFieldError(err.data.field, err.message);
        if (payError) {
            payError.className = "mt-3";
            payError.innerHTML = `<div class="cw-alert cw-alert--danger"><i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><div>${err.message || txt("حصل خطأ، جرّب تاني.", "Something went wrong, try again.")}</div></div>`;
        }
    } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.label || submitBtn.textContent; }
    }
}

_el("paymentForm").addEventListener("submit", function(e) {
    e.preventDefault();
    void submitBooking();
});

function resetForm() {
    const form = document.getElementById("book-form");
    if (form) form.reset();
    resetTimes();
    const card = document.getElementById("price-card");
    if (card) card.classList.add("d-none");
    selectedSlot = null;
    document.getElementById("paymentForm").dataset.followUp = "false";
}

function getBookings() { return JSON.parse(localStorage.getItem("bookings") || "[]"); }
function saveBookings(bookings) { localStorage.setItem("bookings", JSON.stringify(bookings)); }

function openPaymentModal() {
    const modalElement = document.getElementById("paymodal");
    if (!modalElement) return;
    let myModal = bootstrap.Modal.getInstance(modalElement);
    if (!myModal) myModal = new bootstrap.Modal(modalElement);
    myModal.show();
}

function showBookingSuccessModal() {
    const modalElement = document.getElementById("bookingSuccessModal");
    if (!modalElement) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
    let successModal = bootstrap.Modal.getInstance(modalElement);
    if (!successModal) successModal = new bootstrap.Modal(modalElement, { backdrop: "static", keyboard: false });
    successModal.show();
}

// روابط الحجز اللي بيشوفها المريض بعد ما يحجز: أوبر للعيادة + مكان الصيدلية والمعمل
// (نفس الروابط اللي على كارت الحجز في الملف الشخصي، من نفس الملف)
async function showBookingSuccessLinks(booking) {
    const host = document.getElementById("bookingLinksSuccess");
    if (!host || !window.BookingLinks) return;
    const clinic = currentClinic || await BookingLinks.loadClinic(booking && booking.clinicId);
    BookingLinks.mount(host, clinic, { onDark: true, live: true });
}

_el("goToProfileBtn").addEventListener("click", () => { window.location.href = "profile.html#bookings"; });
_el("goToHomeBtn").addEventListener("click", () => { window.location.href = "index.html"; });

// ── متابعة ──────────────────────────────────────────────────
_el("scheduleFollowUpBtn").addEventListener("click", async () => {
    const followUpModal = bootstrap.Modal.getInstance(document.getElementById("followUpModal"));
    if (followUpModal) followUpModal.hide();
    if (!lastBookingData) return;

    document.getElementById("nam").value = lastBookingData.patientName;
    document.getElementById("em").value = lastBookingData.patientEmail;
    document.getElementById("ph-n").value = lastBookingData.patientPhone;
    document.getElementById("birth").value = "";
    document.getElementById("note").value = "Follow-up appointment";

    selectClinic.value = lastBookingData.clinicId;
    await onClinicChange();

    if (lastBookingData.doctorId) {
        selectDoctor.value = lastBookingData.doctorId;
        if (selectDoctor.value) {
            await refreshTimes();
            updateSummary();
        }
    }
    document.getElementById("paymentForm").dataset.followUp = "true";
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// ── تغيير اللغة: نعيد بناء القوايم والملخص ───────────────────
async function refreshBookingLanguage() {
    if (BOOKING_BLOCKED) { showBookingBlocked(); return; }
    const clinicVal = selectClinic ? selectClinic.value : "";
    const doctorVal = selectDoctor ? selectDoctor.value : "";
    const timeVal = timeSelect ? timeSelect.value : "";

    await loadClinics();
    if (clinicVal && clinicVal !== "select") {
        selectClinic.value = clinicVal;
        if (selectClinic.value !== clinicVal) return;
        await onClinicChange();
        if (selectDoctor && doctorVal) {
            selectDoctor.value = doctorVal;
            if (selectDoctor.value) {
                await refreshTimes();
                if (timeVal) timeSelect.value = timeVal;
            }
        }
    } else if (clinicVal === "select") {
        selectClinic.value = "select";
    }
    applyProviderMode();
    updateSummary();
}

if (window.CWI18n && CWI18n.onLangChange) {
    CWI18n.onLangChange(function() { void refreshBookingLanguage(); });
}

// ── حدود التاريخ + البداية ──────────────────────────────────
(function() {
    if (!dateInput) return;
    dateInput.min = todayStr();
    dateInput.max = addDaysStr(180);
})();

document.addEventListener("DOMContentLoaded", async function() {
    const urlParams = new URLSearchParams(window.location.search);
    const clinicId = urlParams.get("clinic");
    const doctorId = urlParams.get("doctorId");
    const doctorName = urlParams.get("doctor");
    await clinicsReady;
    if (!clinicId || !selectClinic) return;

    const exists = clinics.some(function(c) { return String(c._id) === String(clinicId); });
    if (!exists) return;

    selectClinic.value = clinicId;
    await onClinicChange();

    if (!selectDoctor) return;
    if (doctorId) {
        selectDoctor.value = doctorId;
        if (selectDoctor.value) {
            refreshTimes();
            updateSummary();
        }
    } else if (doctorName) {
        Array.from(selectDoctor.options).forEach(opt => {
            if (opt.text.split(" — ")[0] === doctorName) {
                selectDoctor.value = opt.value;
                refreshTimes();
                updateSummary();
            }
        });
    }
});

// ── عنوان خانة العيادة (كل الحجوزات بقت على عيادة ودكتور) ──
function applyProviderMode() {
    if (!selectDoctor) return;
    const doctorGroup = document.getElementById("doctor-v");
    if (doctorGroup) doctorGroup.classList.remove("d-none");

    const clinicLabel = document.getElementById("clinic-label");
    if (clinicLabel) {
        const arLabel = "اختر العيادة";
        const enLabel = "Choose the clinic";
        clinicLabel.textContent = isEn() ? enLabel : arLabel;
        clinicLabel.setAttribute("data-ar", arLabel);
        clinicLabel.setAttribute("data-en", enLabel);
    }
}

// رسالة واضحة لحساب مش مريض
function showBookingBlocked() {
    const box = document.getElementById("bookingBlocked");
    const form = document.getElementById("book-form");
    if (form) form.classList.add("d-none");
    if (box) {
        box.classList.remove("d-none");
        box.innerHTML = '<div class="cw-alert cw-alert--warning"><i class="bi bi-info-circle-fill" aria-hidden="true"></i><div>' +
            '<strong>' + txt("الحجز متاح لحسابات المرضى فقط.", "Booking is for patient accounts only.") + '</strong><br>' +
            txt("حسابك الحالي (" + (BOOKING_ROLE === "doctor" ? "دكتور" : "جهة") + ") بيدير شغله من صفحة الملف الشخصي. ",
                "Your account (" + (BOOKING_ROLE === "doctor" ? "doctor" : "provider") + ") is managed from the profile page. ") +
            '<a class="alert-link" href="profile.html">' + txt("افتح الملف الشخصي", "Open the profile") + '</a>' +
            '</div></div>';
    }
}

document.addEventListener("DOMContentLoaded", function() {
    if (!BOOKING_BLOCKED) return;
    showBookingBlocked();
    const btn = document.getElementById("confirm-appointment-btn");
    if (btn) btn.disabled = true;
});
