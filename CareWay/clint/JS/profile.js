// الجلسة: "تذكرني" بتحفظها في localStorage، ومن غيرها في sessionStorage
const sessionStore = localStorage.getItem('token') ? localStorage : sessionStorage;
const token = sessionStore.getItem('token');
let user = null;
try {
    user = JSON.parse(sessionStore.getItem('user') || 'null');
} catch {
    sessionStore.removeItem('user');
}

// تسجيل الدخول من السيرفر بيرجّع role (مش userType): نوحّدهم عشان باقي الصفحة تشتغل على النوع الصح
if (user && !user.userType && user.role) user.userType = user.role;

// لو اتفتح لينك QR (?checkin=CODE) والدكتور مش مسجّل دخول: نحفظ الكود ونكمله بعد الدخول
(function() {
    const c = new URLSearchParams(window.location.search).get('checkin');
    if (c) localStorage.setItem('pendingCheckin', c);
})();

// Check if user data exists
if (!user) {
    sessionStore.removeItem('token');
    window.location.href = 'login.html';
}

// Redirect to login if no token
if (!token) {
    window.location.href = 'login.html';
}

// التخزين المحلي هنا للحجوزات بس (نسخة المتصفح اللي booking.js بيكتبها).
// مفيش مستخدمين ولا باسوردات في المتصفح — الدخول والبيانات على السيرفر.
function localBookings() {
    return JSON.parse(localStorage.getItem('bookings') || '[]');
}

function saveLocalBookings(bookings) {
    localStorage.setItem('bookings', JSON.stringify(bookings));
}

function userBookings(userId) {
    return localBookings().filter(b => b.userId == userId);
}

// طلبات لحساب المستخدم نفسه (/api/auth/...)
async function authApi(path, method, body) {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    let res;
    try {
        res = await fetch(SERVER + '/api/auth' + path, {
            method: method || 'GET',
            headers: Object.assign({ Authorization: 'Bearer ' + token }, body && !isForm ? { 'Content-Type': 'application/json' } : {}),
            body: body ? (isForm ? body : JSON.stringify(body)) : undefined
        });
    } catch (e) {
        throw new Error('تعذّر الاتصال بالسيرفر');
    }
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (res.status === 401) {
        alert('الجلسة انتهت، سجّل الدخول من جديد');
        window.location.href = 'login.html';
        throw new Error('unauthorized');
    }
    if (!res.ok) throw new Error(data.error || 'حصل خطأ في السيرفر');
    return data;
}

// تحديث الجلسة المحلية بعد أي تعديل في السيرفر (الاسم/التليفون/الصورة)
// بنكتب في نفس المكان اللي الجلسة متخزنة فيه (localStorage مع "تذكرني"، وإلا sessionStorage)
function refreshSessionUser(updated) {
    if (!updated) return;
    user = Object.assign({}, user, updated, { userType: ROLE });
    sessionStore.setItem('user', JSON.stringify(user));
    if (localStorage.getItem('token')) localStorage.setItem('user', JSON.stringify(user));
}

// ── فصل العرض حسب نوع الحساب (مريض / دكتور / عيادة) ──────────────
// أي عنصر عليه data-role="doctor" أو "patient doctor" بيظهر بس لو نوع الحساب ضمنهم.
const ROLE = ['patient', 'doctor', 'clinic'].includes(user && (user.userType || user.role)) ? (user.userType || user.role) : 'patient';
const SERVER = window.DCApi.origin();

function roleAllows(el) {
    const roles = (el.getAttribute('data-role') || '').split(/\s+/).filter(Boolean);
    return !roles.length || roles.includes(ROLE);
}

function applyRoleView() {
    document.querySelectorAll('[data-role]').forEach(el => {
        if (roleAllows(el)) {
            el.hidden = false;
            el.style.removeProperty('display');
        } else {
            el.hidden = true;
            el.style.display = 'none';
        }
    });
    document.body.setAttribute('data-user-role', ROLE);
}

// التابات المسموحة: اللي ليها عنصر في القايمة ومسموح لنوع الحساب + الباقي (زي profile) لأي حد
function isTabAllowed(tabName) {
    const item = document.querySelector(`.menu-item[data-tab="${tabName}"]`);
    return !item || roleAllows(item);
}

function absImg(src) {
    if (!src) return '';
    return /^(https?:|data:)/.test(src) ? src : SERVER + src;
}

// بيانات الحساب لو الحساب جاي من السيرفر (مش موجود في الـ localStorage القديم)
function sessionProfile(u) {
    const img = absImg(u.image || u.profilePicture || u.clinicImage);
    return {
        id: u.id || u._id,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        phone: u.phone,
        username: u.username,
        gender: u.gender,
        dateOfBirth: u.dateOfBirth,
        userType: ROLE,
        specialization: u.specialization,
        clinicName: u.clinicName,
        clinicAddress: u.address || u.clinicAddress,
        clinicImage: ROLE === 'clinic' ? img : '',
        profilePicture: img
    };
}

// Load profile on page load
document.addEventListener('DOMContentLoaded', () => {
    if (!user || !token) return;

    applyRoleView();
    loadProfile();

    if (ROLE === 'doctor') {
        displayDoctorInfo();
    } else if (ROLE === 'clinic') {
        displayClinicInfo();
    } else {
        loadBookings();
    }

    document.getElementById('editProfileForm').addEventListener('submit', updateProfile);
    document.getElementById('changePasswordForm').addEventListener('submit', changePassword);
    document.getElementById('picUpload').addEventListener('change', uploadProfilePicture);
    document.getElementById('editPicUpload').addEventListener('change', uploadProfilePicture);

    if (user) {
        if (ROLE === 'clinic') {
            document.getElementById('userName').textContent = user.clinicName || `${user.firstName} ${user.lastName}`;
        } else {
            document.getElementById('userName').textContent = `${user.firstName} ${user.lastName}`;
        }
        document.getElementById('userId').textContent = user.customId ? `ID: #${String(user.customId).padStart(6, '0')}` : '';
    }

    const tabFromHash = window.location.hash.replace('#', '');
    if (tabFromHash) {
        switchTab(tabFromHash);
    }

    processUrlCheckin();
});

// Switch between sections
function switchTab(tabName) {
    if (!isTabAllowed(tabName)) tabName = 'profile'; // تاب مش بتاع نوع الحساب ده
    if (window.stopCheckinScanner) window.stopCheckinScanner(); // قفل الكاميرا لما نسيب التاب
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
        section.style.display = 'none';
    });

    const section = document.getElementById(tabName);
    if (section) {
        section.style.display = 'block';
        if (tabName === 'doctorDashboard') loadDoctorDashboard();
        section.classList.add('active');
    }

    let menuItem = null;
    const eventTarget = window.event && window.event.target;
    if (eventTarget && typeof eventTarget.closest === 'function') {
        menuItem = eventTarget.closest('.menu-item');
    }
    if (!menuItem) {
        menuItem = document.querySelector(`.menu-item[onclick*="switchTab('${tabName}')"]`) ||
            document.querySelector(`.menu-item[data-tab="${tabName}"]`);
    }
    if (menuItem) menuItem.classList.add('active');
}
// Load user profile
async function loadProfile() {
    try {
        // بيانات الحساب من السيرفر (هو المصدر الرسمي)
        let userData = sessionProfile(user);
        try {
            const me = await authApi('/me');
            if (me && me.user) {
                user = Object.assign({}, user, me.user, { userType: ROLE });
                sessionStore.setItem('user', JSON.stringify(user));
                if (localStorage.getItem('token')) localStorage.setItem('user', JSON.stringify(user));
                userData = sessionProfile(user);
            }
        } catch (e) {
            if (e.message === 'unauthorized') return;
            console.warn('Profile refresh skipped:', e.message);
        }

        document.getElementById('displayFirstName').textContent = userData.firstName || '-';
        document.getElementById('displayLastName').textContent = userData.lastName || '-';
        document.getElementById('displayEmail').textContent = userData.email || '-';
        document.getElementById('displayPhone').textContent = userData.phone || '-';
        document.getElementById('displayGender').textContent = userData.gender || '-';
        document.getElementById('displayDOB').textContent = userData.dateOfBirth ? cwDate(userData.dateOfBirth) : '-';
        document.getElementById('displayUsername').textContent = userData.username || '-';

        if (ROLE === 'clinic') {
            document.getElementById('displayClinicName').textContent = userData.clinicName || '-';
            document.getElementById('displayClinicSpecialization').textContent = specAr(userData.specialization) || '-';
            document.getElementById('displayClinicAddress').textContent = userData.clinicAddress || '-';
            const clinicImg = document.getElementById('displayClinicImage');
            if (userData.clinicImage) {
                clinicImg.src = userData.clinicImage;
                clinicImg.style.display = 'block';
                document.getElementById('profilePic').src = userData.clinicImage;
            }
            // رابط خرائط جوجل اللي الجهة سجلت بيه
            const locEl = document.getElementById('displayClinicLocation');
            if (locEl) {
                locEl.innerHTML = user.mapsUrl
                    ? '<a href="' + escapeHtml(user.mapsUrl) + '" target="_blank" rel="noopener noreferrer">افتح الموقع على خرائط جوجل</a>'
                    : '-';
            }
            if (document.getElementById('editClinicMapUrl')) document.getElementById('editClinicMapUrl').value = user.mapsUrl || '';
            // الصيدلية والمعمل المرتبطين بالعيادة
            fillLinkedInputs(user);
            if (document.getElementById('editClinicName')) document.getElementById('editClinicName').value = user.clinicName || '';
            if (document.getElementById('editClinicAddress')) document.getElementById('editClinicAddress').value = user.address || '';
            if (document.getElementById('editClinicSpecialization') && user.specialization) {
                document.getElementById('editClinicSpecialization').value = user.specialization;
            }
        } else {
            const bookings = userBookings(user.id || user._id);
            document.getElementById('displayBookingStatus').textContent = bookings.length > 0 ?
                pt('محجوز (' + bookings.length + ')', `Booked (${bookings.length})`) :
                pt('لا توجد حجوزات', 'No bookings');
            if (userData.profilePicture) {
                document.getElementById('profilePic').src = userData.profilePicture;
            }
        }

        document.getElementById('editFirstName').value = userData.firstName || '';
        document.getElementById('editLastName').value = userData.lastName || '';
        document.getElementById('editPhone').value = userData.phone || '';
        document.getElementById('editGender').value = userData.gender || '';
        document.getElementById('editDOB').value = userData.dateOfBirth || '';
        document.getElementById('editUsername').value = userData.username || '';
        // تخصص الدكتور للعرض بس — جاي من العيادة
        const specReadonly = document.getElementById('editDoctorSpecialization');
        if (specReadonly) specReadonly.value = specAr(user.specialization) || '';
        if (ROLE === 'doctor' && document.getElementById('editClinicMapUrl')) {
            document.getElementById('editClinicMapUrl').value = user.mapsUrl || '';
        }

    } catch (error) {
        console.error('Error loading profile:', error);
        alert(pt('تعذّر تحميل الملف الشخصي', 'Failed to load profile'));
    }
}

// Update profile
async function updateProfile(e) {
    e.preventDefault();
    const profileData = {
        firstName: document.getElementById('editFirstName').value.trim(),
        lastName: document.getElementById('editLastName').value.trim(),
        phone: document.getElementById('editPhone').value.trim()
    };
    // بيانات الجهة (اسم العيادة/التخصص/العنوان/رابط الخرائط) — كانت بتتعرض في الفورم ومش بتتحفظ
    if (ROLE === 'clinic') {
        const nameEl = document.getElementById('editClinicName');
        const specEl = document.getElementById('editClinicSpecialization');
        const addrEl = document.getElementById('editClinicAddress');
        const mapEl = document.getElementById('editClinicMapUrl');
        if (nameEl) profileData.clinicName = nameEl.value.trim();
        if (specEl) profileData.specialization = specEl.value;
        if (addrEl) profileData.address = addrEl.value.trim();
        if (mapEl) profileData.mapsUrl = mapEl.value.trim();
    }
    if (ROLE === 'doctor') {
        const mapEl = document.getElementById('editClinicMapUrl');
        if (mapEl) profileData.mapsUrl = mapEl.value.trim();
    }
    try {
        const data = await authApi('/me', 'PUT', profileData);
        refreshSessionUser(data.user);
        alert(pt('تم تحديث بياناتك', 'Profile updated successfully'));
        loadProfile();
    } catch (error) {
        console.error('Error updating profile:', error);
        if (error.message !== 'unauthorized') alert(error.message || pt('تعذّر تحديث البيانات', 'Failed to update profile'));
    }
}

// ── الصيدلية والمعمل المرتبطين بالعيادة ───────────────────────
const LINKED_FIELDS = [
    ['editPharmacyName', 'pharmacyName'],
    ['editPharmacyAddress', 'pharmacyAddress'],
    ['editPharmacyPhone', 'pharmacyPhone'],
    ['editPharmacyMapsUrl', 'pharmacyMapsUrl'],
    ['editLabName', 'labName'],
    ['editLabAddress', 'labAddress'],
    ['editLabPhone', 'labPhone'],
    ['editLabMapsUrl', 'labMapsUrl']
];

function fillLinkedInputs(data) {
    if (!data) return;
    LINKED_FIELDS.forEach(function(pair) {
        const el = document.getElementById(pair[0]);
        if (el) el.value = data[pair[1]] || '';
    });
}

async function saveLinkedPlaces() {
    const box = document.getElementById('linkedMsg');
    const payload = {};
    LINKED_FIELDS.forEach(function(pair) {
        const el = document.getElementById(pair[0]);
        if (el) payload[pair[1]] = el.value.trim();
    });

    // رابط الخرائط لازم يكون رابط خرائط جوجل (نفس قاعدة التسجيل)
    const MAPS_RE = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;
    for (const key of ['pharmacyMapsUrl', 'labMapsUrl']) {
        if (payload[key] && !MAPS_RE.test(payload[key])) {
            if (box) box.innerHTML = '<div class="cw-alert cw-alert--danger" role="alert"><i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><div>' +
                pt('رابط الموقع لازم يكون رابط خرائط جوجل.', 'The location link has to be a Google Maps link.') + '</div></div>';
            return;
        }
    }

    if (box) box.innerHTML = '';
    try {
        const data = await authApi('/me', 'PUT', payload);
        refreshSessionUser(data.user);
        fillLinkedInputs(data.user || {});
        if (box) box.innerHTML = '<div class="cw-alert cw-alert--success" role="alert"><i class="bi bi-check-circle-fill" aria-hidden="true"></i><div>' +
            pt('تم حفظ الصيدلية والمعمل.', 'Pharmacy and lab saved.') + '</div></div>';
    } catch (error) {
        if (box) box.innerHTML = '<div class="cw-alert cw-alert--danger" role="alert"><i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i><div>' +
            escapeHtml(error.message || pt('تعذّر الحفظ', 'Could not save')) + '</div></div>';
    }
}

window.saveLinkedPlaces = saveLinkedPlaces;

// Upload profile picture (بتترفع على السيرفر مش بتتحفظ في المتصفح)
async function uploadProfilePicture(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
        alert('الصورة لازم تكون أقل من 3 ميجا');
        return;
    }
    const formData = new FormData();
    formData.append('image', file);
    try {
        const data = await authApi('/me/photo', 'PUT', formData);
        refreshSessionUser(data.user);
        document.getElementById('profilePic').src = absImg(data.image);
        alert(pt('تم تحديث صورتك', 'Profile picture updated successfully'));
    } catch (error) {
        console.error('Error uploading picture:', error);
        if (error.message !== 'unauthorized') alert(error.message || pt('تعذّر رفع الصورة', 'Failed to upload picture'));
    }
}

// Change password (بتتحقق من القديمة وبتتشفر على السيرفر)
async function changePassword(e) {
    e.preventDefault();
    const oldPassword = document.getElementById('oldPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const oldPasswordError = document.getElementById('oldPasswordError');
    const confirmPasswordError = document.getElementById('confirmPasswordError');

    oldPasswordError.classList.add('d-none');
    confirmPasswordError.classList.add('d-none');

    if (newPassword !== confirmPassword) {
        confirmPasswordError.classList.remove('d-none');
        return;
    }
    if (newPassword.length < 8) {
        alert(pt('كلمة المرور الجديدة لازم تكون 8 حروف على الأقل', 'New password must be at least 8 characters'));
        return;
    }
    try {
        await authApi('/me/password', 'PUT', { oldPassword, newPassword });
        alert(pt('تم تغيير كلمة المرور', 'Password changed successfully'));
        document.getElementById('changePasswordForm').reset();
        switchTab('profile');
    } catch (error) {
        console.error('Error changing password:', error);
        if (error.message === 'كلمة المرور الحالية غير صحيحة') {
            oldPasswordError.classList.remove('d-none');
        } else if (error.message !== 'unauthorized') {
            alert(error.message || pt('تعذّر تغيير كلمة المرور', 'Failed to change password'));
        }
    }
}

// Booking card helpers
const BOOKING_TEXT = {
    en: {
        options: 'Booking options',
        edit: 'Edit',
        remove: 'Delete',
        number: 'Booking no.',
        day: 'Day',
        time: 'Time',
        notes: 'Notes',
        noNotes: 'No notes',
        save: 'Save',
        qrLoading: 'Preparing QR...',
        qrRetry: 'Retry',
        qrHint: 'Show this code to the doctor to confirm your booking',
        checkedIn: 'You were checked in',
        rate: 'Rate your visit',
        status: { Confirmed: 'Confirmed', CheckedIn: 'Checked in', Cancelled: 'Cancelled' }
    },
    ar: {
        options: 'خيارات الحجز',
        edit: 'تعديل',
        remove: 'حذف',
        number: 'رقم الحجز',
        day: 'اليوم',
        time: 'الوقت',
        notes: 'ملاحظات',
        noNotes: 'لا توجد ملاحظات',
        save: 'حفظ',
        qrLoading: 'جاري تجهيز الرمز...',
        qrRetry: 'إعادة المحاولة',
        qrHint: 'اعرض هذا الرمز على الدكتور لتأكيد حجزك',
        checkedIn: 'تم تسجيل حضورك',
        rate: 'قيّم زيارتك',
        status: { Confirmed: 'مؤكد', CheckedIn: 'تم الحضور', Cancelled: 'ملغي' }
    },
};

// نص بلغتين للرسائل السريعة (نفس منطق BOOKING_TEXT)
function pt(ar, en) {
    return localStorage.getItem('lang') === 'en' ? en : ar;
}

// التخصص والتواريخ من JS/i18n.js (نسخة واحدة للموقع)
function specAr(value) {
    return window.CWI18n ? CWI18n.spec(value) : (value || '');
}

function cwDate(value) {
    return window.CWI18n ? CWI18n.date(value) : (value || '-');
}

function cwDateTime(value) {
    return window.CWI18n ? CWI18n.dateTime(value) : (value || '-');
}

function cwMoney(value) {
    return window.CWI18n ? CWI18n.money(value) : (value + ' جنيه');
}

function bookingText() {
    return BOOKING_TEXT[localStorage.getItem('lang') === 'en' ? 'en' : 'ar'];
}

function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// Load bookings
async function loadBookings() {
    try {
        // هات الكود والحالة من السيرفر (لو السيرفر مش متاح نكمل بالمحلي)
        try { await BookingQR.syncFromServer(); } catch (e) { console.warn('Booking sync skipped:', e.message); }

        const bookings = userBookings(user.id || user._id);
        const bookingsList = document.getElementById('bookingsList');
        const noBookings = document.getElementById('noBookings');

        if (bookings.length === 0) {
            bookingsList.innerHTML = '';
            noBookings.style.display = 'block';
            return;
        }

        noBookings.style.display = 'none';
        const lang = localStorage.getItem('lang') === 'en' ? 'en' : 'ar';
        const L = BOOKING_TEXT[lang];
        bookingsList.innerHTML = bookings.map(booking => `
      <article class="booking-card bk-card">
        <div class="bk-card__head">
          <div>
            <h5 class="bk-card__title">${escapeHtml(booking.doctorName || `#${booking.doctorId}`)}</h5>
            <span class="bk-card__clinic">${escapeHtml(booking.clinicName || '-')}</span>
          </div>
          <div class="bk-card__actions">
            <span class="bk-badge">${escapeHtml(L.status[booking.status || 'Confirmed'] || booking.status)}</span>
            <div class="dropdown">
              <button type="button" class="bk-menu-btn" data-bs-toggle="dropdown" aria-expanded="false" aria-label="${L.options}">
                <i class="bi bi-three-dots-vertical"></i>
              </button>
              <ul class="dropdown-menu dropdown-menu-end">
                <li><button type="button" class="dropdown-item" onclick="toggleEditBooking(${Number(booking.id)})"><i class="bi bi-pencil"></i>${L.edit}</button></li>
                <li><button type="button" class="dropdown-item text-danger" onclick="deleteBooking(${Number(booking.id)})"><i class="bi bi-trash"></i>${L.remove}</button></li>
              </ul>
            </div>
          </div>
        </div>
        <div class="bk-card__grid">
          <div><span class="bk-field__label">${L.number}</span><span class="bk-field__value"><bdi>#${escapeHtml(booking.id)}</bdi></span></div>
          <div><span class="bk-field__label">${L.day}</span><span class="bk-field__value"><bdi>${escapeHtml(booking.appointmentDate || booking.bookingDay || '-')}</bdi></span></div>
          <div><span class="bk-field__label">${L.time}</span><span class="bk-field__value"><bdi>${escapeHtml(booking.bookingTime || '-')}</bdi></span></div>
        </div>
        <div class="bk-card__notes">
          <span class="bk-field__label">${L.notes}</span>
          <span class="bk-field__value">${escapeHtml(booking.notes || L.noNotes)}</span>
        </div>
        <div class="bk-card__links d-none"></div>
        ${booking.status === 'CheckedIn' ? `
        <div class="bk-card__qr">
          <span class="bk-checked"><i class="bi bi-check-circle-fill"></i> ${L.checkedIn}</span>
          <a class="bk-rate-link d-none" data-rate-code="${escapeHtml(booking.code || '')}" href="#dpReviewsSection"><i class="bi bi-star-fill"></i> ${L.rate}</a>
        </div>
        ` : `
        <div class="bk-card__qr">
          <div class="booking-qr" id="bkQr-${Number(booking.id)}" role="button" tabindex="0" title="${L.qrHint}" onclick="showBookingQr(${Number(booking.id)})">
            <span class="bk-qr-state">${L.qrLoading}</span>
          </div>
          <span class="bk-qr-code" id="bkQrCode-${Number(booking.id)}"></span>
          <small class="bk-qr-hint">${L.qrHint}</small>
        </div>
        `}
        <div class="row mt-3 d-none" id="editBooking-${Number(booking.id)}">
          <div class="col-md-4 mb-2">
            <input type="date" class="form-control" id="editDay-${Number(booking.id)}" value="${escapeHtml(booking.appointmentDate || booking.bookingDay || '')}" aria-label="${L.day}">
          </div>
          <div class="col-md-4 mb-2">
            <input type="time" class="form-control" id="editTime-${Number(booking.id)}" value="${escapeHtml(booking.bookingTime || '')}" aria-label="${L.time}">
          </div>
          <div class="col-md-4 mb-2">
            <button type="button" class="btn btn-primary w-100" onclick="saveBookingUpdate(${Number(booking.id)})">${L.save}</button>
          </div>
        </div>
      </article>
    `).join('');

        bookings.forEach(renderBookingQr);
        revealRateLinks(bookingsList);
        renderBookingLinks(bookingsList, bookings);
  } catch (error) {
    console.error('Error loading bookings:', error);
  }
}

// روابط الحجز على الكارت: أوبر للعيادة + مكان الصيدلية والمعمل اللي العيادة ضافتهم
// (booking-links.js بيرسمهم وبيخفي المكان خالص لو مفيش ولا لينك)
async function renderBookingLinks(container, bookings) {
    if (!window.BookingLinks || !container) return;
    const hosts = container.querySelectorAll('.bk-card__links');
    await Promise.all(bookings.map(async (booking, index) => {
        const host = hosts[index];
        // الحجز الملغي مش محتاج روابط وصول
        if (!host || booking.status === 'Cancelled') return;
        try {
            const clinic = await BookingLinks.loadClinic(booking.clinicId);
            BookingLinks.mount(host, clinic);
        } catch (e) {
            console.warn('Booking links skipped:', e.message);
        }
    }));
}

// زرار «قيّم زيارتك» على الحجز اللي حضَر ولسه مقيّمش
// (التقييم مفتوح في أي وقت، الزرار ده مجرد اختصار لصفحة الدكتور/الجهة)
function revealRateLinks(container) {
    if (!window.CWReviewPrompt || !container) return;
    CWReviewPrompt.pending().then(function(list) {
        (list || []).forEach(function(p) {
            if (!p.bookingCode) return;
            var link = container.querySelector('[data-rate-code="' + String(p.bookingCode) + '"]');
            if (!link) return;
            link.href = CWReviewPrompt.reviewHref(p);
            link.classList.remove('d-none');
        });
    });
}

// يرسم الـ QR جوه البطاقة (ولو الحجز ملوش كود يسجّله على السيرفر الأول)
async function renderBookingQr(booking) {
    if (booking.status === 'CheckedIn') return;
    const box = document.getElementById(`bkQr-${Number(booking.id)}`);
    const codeEl = document.getElementById(`bkQrCode-${Number(booking.id)}`);
    if (!box) return;
    const L = bookingText();
    try {
        const code = await BookingQR.ensureCode(booking);
        box.innerHTML = BookingQR.svg(code);
        if (codeEl) codeEl.innerHTML = `<bdi>${escapeHtml(code)}</bdi>`;
    } catch (err) {
        box.innerHTML = `<span class="bk-qr-state">${escapeHtml(err.message)} — <u>${L.qrRetry}</u></span>`;
        box.onclick = () => {
            box.onclick = () => showBookingQr(booking.id);
            box.innerHTML = `<span class="bk-qr-state">${L.qrLoading}</span>`;
            renderBookingQr(booking);
        };
    }
}

// تكبير الـ QR في نافذة (qrModal موجودة في profile.jsx)
function showBookingQr(bookingId) {
    const b = localBookings().find(x => Number(x.id) === Number(bookingId));
    const body = document.getElementById('qrModalBody');
    const modalEl = document.getElementById('qrModal');
    if (!b || !b.code || !body || !modalEl) return;
    body.innerHTML = `
        <div class="booking-qr booking-qr-lg">${BookingQR.svg(b.code)}</div>
        <p class="mt-3 mb-1 fw-bold"><bdi>${escapeHtml(b.code)}</bdi></p>
        <small class="text-muted">${bookingText().qrHint}</small>`;
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function toggleEditBooking(bookingId) {
    const editRow = document.getElementById(`editBooking-${bookingId}`);
    if (editRow) editRow.classList.toggle('d-none');
}

function saveBookingUpdate(bookingId) {
    const dayInput = document.getElementById(`editDay-${bookingId}`);
    const timeInput = document.getElementById(`editTime-${bookingId}`);

    if (!dayInput.value.trim() || !timeInput.value.trim()) {
        alert(pt('اختار التاريخ والوقت', 'Please pick both the date and the time'));
        return;
    }

    const bookings = localBookings();
    const bookingIndex = bookings.findIndex(b => b.id === bookingId && b.userId == user.id);
    if (bookingIndex === -1) {
        alert(pt('الحجز مش موجود', 'Booking not found'));
        return;
    }

    if (bookings[bookingIndex].status === 'CheckedIn') {
        alert(pt('الحضور اتسجل خلاص، الحجز ده مينفعش يتعدّل', 'Check-in is already done; this booking can no longer be edited'));
        return;
    }

    const newDate = dayInput.value.trim();
    const newTime = timeInput.value.trim();

    // السيرفر هو اللي بيقول إذا الميعاد الجديد محجوز ولا لأ
    BookingQR.update(bookingId, newDate, newTime).then(() => {
        bookings[bookingIndex].appointmentDate = newDate;
        bookings[bookingIndex].bookingDay = newDate;
        bookings[bookingIndex].bookingTime = newTime;
        bookings[bookingIndex].updatedAt = new Date().toISOString();
        saveLocalBookings(bookings);
        alert(pt('تم تحديث الحجز', 'Booking updated successfully'));
        loadBookings();
        loadProfile();
    }).catch(err => {
        if (err && err.status === 409) {
            alert(pt('الميعاد ده محجوز بالفعل. اختار ميعاد تاني.', 'That slot is already booked. Please pick another time.'));
            return;
        }
        alert(err.message || pt('التعديل ما تمّش', 'The update did not go through'));
    });
}

function deleteBooking(bookingId) {
    const bookings = localBookings();
    const booking = bookings.find(b => b.id === bookingId && b.userId == user.id);

    if (!booking) {
        alert(pt('الحجز مش موجود', 'Booking not found'));
        return;
    }

    if (booking.status === 'CheckedIn') {
        alert(pt('الحضور اتسجل خلاص، الحجز ده مينفعش يتلغي', 'Check-in is already done; this booking can no longer be cancelled'));
        return;
    }

    const deductedAmount = Math.round((booking.amountPaid || 0) * 0.2);
    const message = pt(
        'متأكد إنك عايز تلغي الحجز؟\nهيتم خصم 20% (' + cwMoney(deductedAmount) + ') من المبلغ اللي دفعته.',
        `Are you sure you want to cancel this booking?\nA cancellation fee of ${deductedAmount} EGP will be deducted from your paid amount.`
    );

    if (!confirm(message)) return;

    const updatedBookings = bookings.filter(b => !(b.id === bookingId && b.userId == user.id));
    saveLocalBookings(updatedBookings);
    BookingQR.cancel(bookingId).catch(e => console.warn('Server cancel skipped:', e.message));
    alert(pt('تم إلغاء الحجز', 'Booking cancelled successfully'));
    loadBookings();
    loadProfile();
}

// ── تسجيل حضور مريض (دكتور/عيادة) ───────────────────────────
function showCheckinResult(box, type, html) {
    if (!box) { alert(html.replace(/<[^>]*>/g, ' ')); return; }
    box.innerHTML = `<div class="alert alert-${type} mb-0">${html}</div>`;
}

// تسجيل الحضور بالكود اللي اتقرا من الـ QR (من الكاميرا أو من لينك الـ QR)
async function checkInCode(inputId, raw) {
    const box = document.getElementById(`${inputId}Result`);
    const code = BookingQR.extractCode(raw || '');

    if (!code) {
        showCheckinResult(box, 'warning', 'امسح الـ QR بالكاميرا');
        return;
    }
    showCheckinResult(box, 'info', 'جاري التحقق من الحجز...');

    try {
        const data = await BookingQR.checkIn(code);
        const b = data.booking;
        showCheckinResult(box, 'success', `
            <strong><i class="bi bi-check-circle-fill"></i> ${escapeHtml(data.message)}</strong><br>
            <bdi>${escapeHtml(b.patientName || '-')}</bdi> —
            ${escapeHtml(b.doctorName || '-')} (${escapeHtml(b.clinicName || '-')})<br>
            <bdi>${escapeHtml(b.appointmentDate || b.bookingDay || '')} ${escapeHtml(b.bookingTime || '')}</bdi>
            ${b.notes ? `<br><small>${escapeHtml(b.notes)}</small>` : ''}
            ${data.warning ? `<br><span class="text-warning-emphasis">⚠ ${escapeHtml(data.warning)}</span>` : ''}`);
    } catch (err) {
        const prev = err.data && err.data.booking;
        const extra = prev && prev.checkedInAt
            ? `<br><small><bdi>${escapeHtml(prev.patientName || '')}</bdi> — ${escapeHtml(cwDateTime(prev.checkedInAt))}</small>`
            : '';
        showCheckinResult(box, err.status === 409 ? 'warning' : 'danger', `${escapeHtml(err.message)}${extra}`);
    }
}

window.checkInCode = checkInCode;
// المريض: لما الحضور يتسجّل نحدّث كروت الحجز فوراً
window.addEventListener('booking:checkedin', () => { if (ROLE === 'patient') loadBookings(); });

// لينك الـ QR: profile.html?checkin=CODE  (أو كود محفوظ من قبل تسجيل الدخول)
function processUrlCheckin() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('checkin');
    const code = fromUrl || localStorage.getItem('pendingCheckin');
    if (!code) return;

    localStorage.removeItem('pendingCheckin');
    if (fromUrl) {
        params.delete('checkin');
        const q = params.toString();
        history.replaceState(null, '', window.location.pathname + (q ? `?${q}` : '') + window.location.hash);
    }

    const role = (user && (user.userType || user.role)) || 'patient';
    if (role !== 'doctor' && role !== 'clinic') {
        alert('رمز الحجز ده بيتمسح من حساب الدكتور أو العيادة فقط.');
        return;
    }

    const inputId = role === 'clinic' ? 'clinicCheckinCode' : 'checkinCode';
    switchTab(role === 'clinic' ? 'manageClinicDoctors' : 'doctorDashboard');
    checkInCode(inputId, code);
}

// Logout
function logout() {
    if (confirm(pt('متأكد إنك عايز تسجّل الخروج؟', 'Are you sure you want to logout?'))) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    }
}

// ── الدكتور: السعر والمواعيد بتتحفظ في MongoDB (مش localStorage) ──
async function doctorApi(path, method, body) {
    const res = await fetch(SERVER + '/api/doctors' + path, {
        method: method || 'GET',
        headers: Object.assign({ Authorization: 'Bearer ' + token }, body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined
    });
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (res.status === 401) {
        alert('الجلسة انتهت، سجّل الدخول من جديد');
        window.location.href = 'login.html';
        throw new Error('unauthorized');
    }
    if (!res.ok) throw new Error(data.error || 'حصل خطأ في السيرفر');
    return data;
}

// Display doctor-specific information
async function displayDoctorInfo() {
    if (!user || ROLE !== 'doctor') return;

    // عناصر ممكن ماتكونش موجودة في الصفحة: ماينفعش أي واحد فيهم يوقف باقي الصفحة
    const setValue = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

    setText('ratingValue', user.rating || '0');
    setText('patientsValue', user.totalPatients || '0');
    setText('displayDoctorSpecialization', specAr(user.specialization) || '-');

    try {
        const me = await doctorApi('/me');
        setValue('doctorFee', me.consultationFee || '');
        if (me.specialization) setText('displayDoctorSpecialization', specAr(me.specialization));
    } catch (e) {
        console.warn('Doctor info skipped:', e.message);
    }
}

async function saveFees() {
    const fee = document.getElementById('doctorFee').value;
    if (fee === '' || Number(fee) < 0) {
        alert('من فضلك أدخل رسوم صحيحة');
        return;
    }
    try {
        await doctorApi('/me/fees', 'PUT', { consultationFee: Number(fee) });
        alert('تم تحديث الأسعار بنجاح');
    } catch (e) {
        if (e.message !== 'unauthorized') alert(e.message);
    }
}

function displayClinicInfo() {
    if (!user || user.userType !== 'clinic') return;
    displayClinicInfoFromData(user);
}

function displayClinicInfoFromData(userData) {
    const nameEl = document.getElementById('displayClinicName');
    const specEl = document.getElementById('displayClinicSpecialization');
    const addrEl = document.getElementById('displayClinicAddress');
    const imgEl = document.getElementById('displayClinicImage');

    if (nameEl) nameEl.textContent = userData.clinicName || '-';
    if (specEl) specEl.textContent = specAr(userData.specialization) || '-';
    if (addrEl) addrEl.textContent = userData.clinicAddress || '-';
    if (imgEl && userData.clinicImage) {
        imgEl.src = userData.clinicImage;
        imgEl.style.display = 'block';
    }
    if (userData.clinicImage) {
        document.getElementById('profilePic').src = userData.clinicImage;
    }
}

function readImageFile(file) {
    return new Promise(function(resolve, reject) {
        const reader = new FileReader();
        reader.onload = function(e) { resolve(e.target.result); };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function loadDoctorDashboard() {
    if (!user || user.userType !== 'doctor') return;

    const allBookings = localBookings();
    const doctorBookings = allBookings.filter(b =>
        b.doctorId == user.id ||
        b.doctorName === `${user.firstName} ${user.lastName}`
    );

    const now = new Date();
    const upcoming = doctorBookings.filter(b => new Date(b.createdAt || 0) >= now);
    const past = doctorBookings.filter(b => new Date(b.createdAt || 0) < now);

    document.getElementById('upcomingAppointments').innerHTML = upcoming.length ?
        upcoming.map(b => `
        <div class="booking-card d-flex justify-content-between align-items-center">
          <div>
            <strong>${b.patientName || 'Patient'}</strong>
            <span class="text-muted ms-2">${b.appointmentDate || b.bookingDay || ''} — ${b.bookingTime || ''}</span>
          </div>
          <span class="badge bg-success">Upcoming</span>
        </div>`).join('') :
        '<p class="text-muted">' + pt('مفيش مواعيد جاية', 'No upcoming appointments') + '</p>';

    document.getElementById('pastAppointments').innerHTML = past.length ?
        past.map(b => `
        <div class="booking-card d-flex justify-content-between align-items-center">
          <div>
            <strong>${b.patientName || 'Patient'}</strong>
            <span class="text-muted ms-2">${b.appointmentDate || b.bookingDay || ''} — ${b.bookingTime || ''}</span>
          </div>
          <span class="badge bg-secondary">Past</span>
        </div>`).join('') :
        '<p class="text-muted">' + pt('مفيش مواعيد سابقة', 'No past appointments') + '</p>';

    loadAvailableSlots();
}

const SLOT_DAYS = {
    sunday: 'الأحد',
    monday: 'الإثنين',
    tuesday: 'الثلاثاء',
    wednesday: 'الأربعاء',
    thursday: 'الخميس',
    friday: 'الجمعة',
    saturday: 'السبت'
};

// المواعيد بتتجاب من السيرفر (MongoDB)
async function loadAvailableSlots() {
    const box = document.getElementById('availableSlots');
    if (!box) return;

    let schedule = {};
    try {
        schedule = (await doctorApi('/me/schedule')).schedule || {};
    } catch (e) {
        if (e.message !== 'unauthorized') box.innerHTML = '<p class="text-danger">' + escapeHtml(e.message) + '</p>';
        return;
    }

    const bookedTimes = localBookings()
        .filter(b => b.doctorId == user.id)
        .map(b => `${String(b.bookingDay).toLowerCase()}-${b.bookingTime}`);

    let html = '';
    Object.keys(SLOT_DAYS).forEach(day => {
        (schedule[day] || []).forEach(time => {
            const booked = bookedTimes.includes(`${day}-${time}`);
            html += `
          <div class="booking-card d-flex justify-content-between align-items-center">
            <span><strong>${SLOT_DAYS[day]}</strong> — <bdi>${escapeHtml(time)}</bdi></span>
            <span>
              <span class="badge ${booked ? 'bg-secondary' : 'bg-info'}">${booked ? pt('محجوز', 'Booked') : pt('متاح', 'Available')}</span>
              ${booked ? '' : `<button type="button" class="btn btn-sm btn-outline-danger ms-2" onclick="removeSlot('${day}','${escapeHtml(time)}')"><i class="bi bi-trash"></i></button>`}
            </span>
          </div>`;
        });
    });

    box.innerHTML = html || '<p class="text-muted">' + pt('لا توجد مواعيد بعد', 'No slots yet') + '</p>';
}

async function addSlot() {
    const day = document.getElementById('newSlotDay').value;
    const time = document.getElementById('newSlotTime').value;

    if (!time) {
        alert('اختار الوقت');
        return;
    }
    try {
        await doctorApi('/me/slots', 'POST', { day, time });
        document.getElementById('newSlotTime').value = '';
        loadAvailableSlots();
    } catch (e) {
        if (e.message !== 'unauthorized') alert(e.message);
    }
}

async function removeSlot(day, time) {
    if (!confirm('حذف الموعد ده؟')) return;
    try {
        await doctorApi('/me/slots', 'DELETE', { day, time });
        loadAvailableSlots();
    } catch (e) {
        if (e.message !== 'unauthorized') alert(e.message);
    }
}

// تغيير اللغة: نعيد رسم البيانات اللي جاية من السيرفر
if (window.CWI18n && CWI18n.onLangChange) {
    CWI18n.onLangChange(function() {
        try { loadProfile(); } catch (e) {}
        try {
            if (ROLE === 'doctor') {
                if (typeof displayDoctorInfo === 'function') displayDoctorInfo();
                if (typeof loadDoctorDashboard === 'function') loadDoctorDashboard();
            } else if (ROLE === 'clinic') {
                if (typeof displayClinicInfo === 'function') displayClinicInfo();
            } else {
                loadBookings();
            }
        } catch (e) {}
    });
}
