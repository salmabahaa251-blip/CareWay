import React from 'react';

const DEFAULT_AVATAR = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#BDE4E9"/>' +
  '<circle cx="60" cy="46" r="22" fill="#198DA0"/><path d="M16 120c0-26 20-44 44-44s44 18 44 44z" fill="#198DA0"/></svg>'
);

const profileCss = `
body {
  background-color: var(--teal-white);
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.navbar {
  background: rgba(255, 255, 255, 0.95) !important;
  backdrop-filter: blur(10px);
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.1);
}

.sidebar {
  background: linear-gradient(135deg, var(--primary-teal), var(--light-teal));
  color: white;
  min-height: 100vh;
  padding: 30px 20px;
  border-radius: 0;
  border-start-end-radius: 20px;
  border-end-end-radius: 20px;
  box-shadow: 5px 0 20px rgba(25, 141, 160, 0.2);
}

[dir="rtl"] .sidebar {
  box-shadow: -5px 0 20px rgba(25, 141, 160, 0.2);
}

.profile-pic {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: white;
  object-fit: cover;
  margin-bottom: 20px;
  border: 4px solid white;
  cursor: pointer;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.profile-pic:hover {
  transform: scale(1.05);
  box-shadow: 0 10px 30px rgba(255, 255, 255, 0.3);
}

.pr-card {
  width: 100%;
  border: 1px solid rgba(8, 127, 121, 0.18);
  border-radius: 14px;
  padding: 0.9rem 1rem;
  margin-bottom: 0.75rem;
  background: #fff;
}

.pr-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.35rem;
}

.pr-card__name {
  font-weight: 700;
  color: var(--teal-text, #173b3a);
  text-decoration: none;
}

.pr-card__name:hover { text-decoration: underline; }

.pr-badge {
  display: inline-block;
  border-radius: 999px;
  padding: 0.1rem 0.6rem;
  font-size: 0.78rem;
  font-weight: 700;
  margin-bottom: 0.35rem;
}

.pr-badge--lab { background: #e6f0ff; color: #1d4ed8; }
.pr-badge--radiology { background: #fff1e6; color: #b45309; }
.pr-badge--clinic { background: #e3f6f2; color: #0f766e; }

.pr-status {
  font-size: 0.78rem;
  font-weight: 700;
  border-radius: 999px;
  padding: 0.1rem 0.6rem;
  background: #eef2f1;
  color: #4b5c5b;
}

.pr-status--approved, .pr-status--accepted { background: #e3f6f2; color: #0f766e; }
.pr-status--rejected { background: #fdeaea; color: #b42318; }
.pr-status--pending { background: #fff6e5; color: #b45309; }

.pr-amount { font-size: 0.9rem; margin-top: 0.35rem; color: var(--teal-text, #173b3a); }
.pr-message { font-size: 0.88rem; color: #5b6b6a; margin: 0.4rem 0 0; }
.pr-actions { display: flex; gap: 0.5rem; margin-top: 0.6rem; flex-wrap: wrap; }

.menu-item {
  padding: 12px 15px;
  margin: 10px 0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  color: rgba(255, 255, 255, 0.8);
  border-inline-start: 3px solid transparent;
}

.menu-item:hover,
.menu-item.active {
  background: rgba(255, 255, 255, 0.2);
  border-inline-start: 3px solid white;
  color: white;
  transform: translateX(5px);
}

[dir="rtl"] .menu-item:hover,
[dir="rtl"] .menu-item.active {
  transform: translateX(-5px);
}

.logout-btn {
  width: 100%;
  margin-top: 30px;
  background: rgba(255, 255, 255, 0.2);
  border: 2px solid white;
  color: white;
  padding: 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.logout-btn:hover {
  background: white;
  color: var(--primary-teal);
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(255, 255, 255, 0.3);
}

.main-content {
  padding: 40px;
}

.section {
  display: none;
}

.section.active {
  display: block;
}

.card {
  border: 0;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  border-radius: 15px;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.form-control,
.form-select {
  border-radius: 8px;
  border: 1px solid #ddd;
  padding: 10px 15px;
  transition: all 0.3s ease;
}

.form-control:focus,
.form-select:focus {
  border-color: var(--primary-teal);
  box-shadow: 0 0 0 0.2rem rgba(25, 141, 160, 0.25);
}

.btn-primary {
  background: var(--primary-teal);
  border: 0;
  border-radius: 8px;
  padding: 10px 25px;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(25, 141, 160, 0.3);
}

.btn-primary:hover {
  background: var(--light-teal);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(25, 141, 160, 0.4);
}

.booking-card {
  background: white;
  padding: 20px;
  border-radius: 10px;
  margin-bottom: 15px;
  border-inline-start: 4px solid var(--primary-teal);
  transition: transform 0.3s ease;
}

.booking-card:hover {
  transform: translateX(5px);
}

[dir="rtl"] .booking-card:hover {
  transform: translateX(-5px);
}

.upload-area {
  border: 2px dashed var(--primary-teal);
  border-radius: 10px;
  padding: 30px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: rgba(25, 141, 160, 0.05);
}

.upload-area:hover {
  background: rgba(25, 141, 160, 0.1);
  border-color: var(--light-teal);
}

.booking-menu {
  position: relative;
  z-index: 2;
}

.booking-menu .btn {
  border-radius: 50%;
  width: 34px;
  height: 34px;
  padding: 0;
  line-height: 1;
}

.booking-qr {
  width: 116px;
  padding: 6px;
  margin: 0 auto;
  background: #fff;
  border: 1px solid #d4edf5;
  border-radius: 8px;
  cursor: pointer;
}

.booking-qr svg {
  display: block;
  width: 100%;
  height: auto;
}

.booking-qr-lg {
  width: 240px;
  padding: 10px;
  cursor: default;
}

.booking-highlight {
  animation: bookingPulse 1.6s ease 2;
}

@keyframes bookingPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(25, 141, 160, 0); }
  50% { box-shadow: 0 0 0 6px rgba(25, 141, 160, 0.35); }
}

@media (max-width: 768px) {
  .sidebar {
    border-radius: 0;
    min-height: auto;
    padding: 20px;
  }

  .main-content {
    padding: 20px;
  }

  .profile-pic {
    width: 80px;
    height: 80px;
  }

  .profile-name {
    font-size: 1.2rem;
  }
}
`;

export const pageConfig = {
  title: 'العيادة الرقمية | الملف الشخصي',
  bodyClass: '',
  language: 'ar',
  direction: 'rtl',
  styles: [
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css',
    'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css',
    '../CSS/style.css'
  ],
  inlineStyles: [profileCss],
  scripts: [
    { src: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js', attributes: {}, content: null },
    { src: '../JS/theme.js', attributes: {}, content: null },
    { src: 'https://cdn.jsdelivr.net/npm/axios/dist/axios.min.js', attributes: {}, content: null },
    { src: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', attributes: {}, content: null },
    { src: '../JS/booking-qr.js', attributes: {}, content: null },
    { src: '../JS/booking-links.js', attributes: {}, content: null },
    { src: '../JS/jsqr.js', attributes: {}, content: null },
    { src: '../JS/doctor-status.js', attributes: {}, content: null },
    { src: '../JS/profile.js', attributes: {}, content: null },
    { src: '../JS/qr-scanner.js', attributes: {}, content: null },
    { src: '../JS/clinic-requests.js', attributes: {}, content: null },
    { src: '../JS/invitations.js', attributes: {}, content: null },
    { src: '../JS/navbar.js', attributes: {}, content: null }
  ]
};

// حقل عرض (label + قيمة)
function Field({ ar, en, id, col = 'col-md-6', role, children }) {
  return (
    <div className={`${col} mb-3`} data-role={role}>
      <label className="text-muted small" data-en={en} data-ar={ar}>{ar}</label>
      {children || <p className="mb-2" id={id}>-</p>}
    </div>
  );
}

// عنصر في القايمة الجانبية
function MenuItem({ tab, icon, ar, en, role = 'patient doctor clinic' }) {
  return (
    <div className="menu-item" data-tab={tab} data-role={role} onClick={() => window.switchTab(tab)}>
      <i className={`bi ${icon}`}></i> <span data-en={en} data-ar={ar}>{ar}</span>
    </div>
  );
}

// تسجيل حضور مريض: بالكاميرا بس (مسح QR الحجز). مفيش إدخال كود يدوي.
function CheckinCard({ inputId }) {
  return (
    <div className="card p-4 mb-4">
      <h5 className="mb-2" data-en="Patient Check-in" data-ar="تسجيل حضور مريض">تسجيل حضور مريض</h5>
      <p className="text-muted small mb-3" data-en="Open the camera and scan the patient's booking QR. The patient is notified as soon as the check-in is recorded." data-ar="افتح الكاميرا وامسح QR الحجز عند المريض. المريض بيوصله إشعار أول ما الحضور يتسجّل.">
        افتح الكاميرا وامسح QR الحجز عند المريض. المريض بيوصله إشعار أول ما الحضور يتسجّل.
      </p>
      <div>
        <button type="button" className="btn btn-primary" id={`${inputId}ScanBtn`} onClick={() => window.toggleCheckinScanner(inputId)}>
          <i className="bi bi-camera-fill"></i> <span data-en="Scan with camera" data-ar="مسح بالكاميرا">مسح بالكاميرا</span>
        </button>
      </div>
      <div id={`${inputId}Scanner`} className="checkin-scanner d-none mt-3">
        <video id={`${inputId}Video`} playsInline muted></video>
        <div className="checkin-scanner__frame"></div>
        <div id={`${inputId}ScanMsg`} className="checkin-scanner__msg" aria-live="polite"></div>
      </div>
      <div id={`${inputId}Result`} className="mt-3" aria-live="polite"></div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <div className="container-fluid profile-dashboard">
        <div className="row g-0">

          {/* ───────── Sidebar ───────── */}
          <div className="col-12 col-md-3 sidebar">
            <div className="text-center">
              <img
                id="profilePic"
                src={DEFAULT_AVATAR}
                alt="Profile"
                className="profile-pic"
                onClick={() => document.getElementById('picUpload').click()}
              />
              <input type="file" id="picUpload" style={{ display: 'none' }} accept="image/*" />
              <div className="profile-name" id="userName"></div>
              <div className="profile-id" id="userId"></div>
            </div>

            <div>
              <MenuItem tab="profile" icon="bi-person-fill" ar="ملفي الشخصي" en="My Profile" />
              <MenuItem tab="editProfile" icon="bi-pencil-square" ar="تعديل الملف" en="Edit Profile" />
              <MenuItem tab="bookings" icon="bi-calendar-check" ar="حجوزاتي" en="My Bookings" role="patient" />
              <MenuItem tab="myPatients" icon="bi-people-fill" ar="مرضاي" en="My Patients" role="doctor" />
              <MenuItem tab="doctorDashboard" icon="bi-speedometer2" ar="المواعيد" en="Appointments" role="doctor" />
              <MenuItem tab="consultationFees" icon="bi-cash-coin" ar="سعر الكشف" en="Consultation Fee" role="doctor" />
              <MenuItem tab="manageClinicDoctors" icon="bi-people" ar="إدارة الأطباء" en="Manage Doctors" role="clinic" />
              <MenuItem tab="clinicLinked" icon="bi-shop" ar="الصيدلية والمعمل" en="Pharmacy & lab" role="clinic" />
              <MenuItem tab="doctorInvitations" icon="bi-envelope-paper" ar="دعوات العيادات" en="Clinic invitations" role="doctor" />
              <MenuItem tab="changePassword" icon="bi-lock" ar="تغيير كلمة المرور" en="Change Password" />
            </div>

            <button className="logout-btn" onClick={() => window.logout()}>
              <i className="bi bi-box-arrow-right"></i> <span data-en="Logout" data-ar="تسجيل الخروج">تسجيل الخروج</span>
            </button>
          </div>

          {/* ───────── Content ───────── */}
          <div className="col-12 col-md-9 main-content profile-dashboard__content">

            {/* My profile */}
            <div id="profile" className="section active">
              <h2 className="mb-4" data-en="My Profile Information" data-ar="معلومات ملفي الشخصي">معلومات ملفي الشخصي</h2>
              <div className="card p-4">
                <div className="row">
                  <Field ar="الاسم الأول" en="First Name" id="displayFirstName" />
                  <Field ar="اسم العائلة" en="Last Name" id="displayLastName" />
                  <Field ar="البريد الإلكتروني" en="Email" id="displayEmail" />
                  <Field ar="الهاتف" en="Phone" id="displayPhone" />
                  <Field ar="الجنس" en="Gender" id="displayGender" role="patient doctor" />
                  <Field ar="تاريخ الميلاد" en="Date of Birth" id="displayDOB" role="patient doctor" />
                  <Field ar="اسم المستخدم" en="Username" id="displayUsername" col="col-md-12" />
                  <Field ar="حالة الحجز" en="Booking Status" id="displayBookingStatus" col="col-md-12" role="patient" />
                  <Field ar="التخصص" en="Specialty" id="displayDoctorSpecialization" col="col-md-12" role="doctor" />
                  <Field ar="اسم العيادة" en="Clinic Name" id="displayClinicName" col="col-md-12" role="clinic" />
                  <Field ar="تخصص العيادة" en="Clinic Specialty" id="displayClinicSpecialization" role="clinic" />
                  <Field ar="عنوان العيادة" en="Clinic Address" id="displayClinicAddress" role="clinic" />
                  <Field ar="موقع العيادة" en="Clinic Location" id="displayClinicLocation" col="col-md-12" role="clinic" />
                  <Field ar="صورة العيادة" en="Clinic Photo" col="col-md-12" role="clinic">
                    <img
                      id="displayClinicImage"
                      alt="صورة العيادة"
                      className="img-fluid rounded-3 mt-2"
                      style={{ maxHeight: '200px', display: 'none' }}
                    />
                  </Field>
                </div>
              </div>
            </div>

            {/* Edit profile */}
            <div id="editProfile" className="section">
              <h2 className="mb-4" data-en="Edit Profile Information" data-ar="تعديل معلومات الملف">تعديل معلومات الملف</h2>
              <div className="card p-4">
                <form id="editProfileForm">
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label" data-en="First Name" data-ar="الاسم الأول">الاسم الأول</label>
                      <input type="text" className="form-control" id="editFirstName" required />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label" data-en="Last Name" data-ar="اسم العائلة">اسم العائلة</label>
                      <input type="text" className="form-control" id="editLastName" required />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label" data-en="Phone" data-ar="الهاتف">الهاتف</label>
                      <input type="tel" className="form-control" id="editPhone" />
                    </div>
                    <div className="col-md-6 mb-3" data-role="patient doctor">
                      <label className="form-label" data-en="Gender" data-ar="الجنس">الجنس</label>
                      <select className="form-select" id="editGender">
                        <option value="" data-en="Select Gender" data-ar="اختر الجنس">اختر الجنس</option>
                        <option value="Male" data-en="Male" data-ar="ذكر">ذكر</option>
                        <option value="Female" data-en="Female" data-ar="أنثى">أنثى</option>
                      </select>
                    </div>
                    <div className="col-md-6 mb-3" data-role="patient doctor">
                      <label className="form-label" data-en="Date of Birth" data-ar="تاريخ الميلاد">تاريخ الميلاد</label>
                      <input type="date" className="form-control" id="editDOB" />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label" data-en="Username" data-ar="اسم المستخدم">اسم المستخدم</label>
                      <input type="text" className="form-control" id="editUsername" />
                    </div>

                    {/* دكتور: التخصص بييجي من العيادة ومش بيتعدل من هنا */}
                    <div className="col-md-6 mb-3" data-role="doctor">
                      <label className="form-label" data-en="Specialty (from your clinic)" data-ar="التخصص (من العيادة)">التخصص (من العيادة)</label>
                      <input type="text" className="form-control" id="editDoctorSpecialization" disabled />
                      <small className="text-muted" data-en="The clinic owns the specialty. Ask the clinic to change it." data-ar="التخصص تابع للعيادة. اطلب من العيادة تغييره لو محتاج.">التخصص تابع للعيادة. اطلب من العيادة تغييره لو محتاج.</small>
                    </div>

                    {/* عيادة */}
                    <div className="col-md-6 mb-3" data-role="clinic">
                      <label className="form-label" data-en="Clinic Name" data-ar="اسم العيادة">اسم العيادة</label>
                      <input type="text" className="form-control" id="editClinicName" />
                    </div>
                    <div className="col-md-6 mb-3" data-role="clinic">
                      <label className="form-label" data-en="Clinic Specialty" data-ar="تخصص العيادة">تخصص العيادة</label>
                      <select className="form-select" id="editClinicSpecialization"></select>
                    </div>
                    <div className="col-md-12 mb-3" data-role="clinic">
                      <label className="form-label" data-en="Clinic Address" data-ar="عنوان العيادة">عنوان العيادة</label>
                      <input type="text" className="form-control" id="editClinicAddress" />
                    </div>

                    <div className="col-md-12 mb-3" data-role="clinic">
                      <label className="form-label" data-en="Clinic location (Google Maps link)" data-ar="موقع العيادة (رابط خرائط جوجل)">موقع العيادة (رابط خرائط جوجل)</label>
                      <div className="input-group" dir="ltr">
                        <input type="url" className="form-control" id="editClinicMapUrl" dir="ltr" placeholder="https://maps.google.com/..." data-en-placeholder="https://maps.google.com/..." data-ar-placeholder="https://maps.google.com/..." />
                        <button type="button" className="btn btn-outline-primary" id="useMyLocationBtn">
                          <i className="bi bi-crosshair"></i> <span data-en="Use my location" data-ar="موقعي الحالي">موقعي الحالي</span>
                        </button>
                      </div>
                      <small className="text-muted" data-en="Open your clinic on Google Maps, tap Share, and paste the link here." data-ar="افتح عيادتك على خرائط جوجل، اضغط مشاركة، والصق الرابط هنا.">افتح عيادتك على خرائط جوجل، اضغط مشاركة، والصق الرابط هنا.</small>
                    </div>

                    <div className="col-md-12 mb-3">
                      <label className="form-label" data-en="Profile Picture" data-ar="الصورة الشخصية">الصورة الشخصية</label>
                      <div className="upload-area" onClick={() => document.getElementById('editPicUpload').click()}>
                        <i className="bi bi-cloud-arrow-up" style={{ fontSize: '2rem', color: 'var(--primary-teal)' }}></i>
                        <p className="mt-2 mb-0" data-en="Click to upload your image" data-ar="اضغط لرفع صورتك">اضغط لرفع صورتك</p>
                      </div>
                      <input type="file" id="editPicUpload" style={{ display: 'none' }} accept="image/*" />
                    </div>
                    <div className="col-md-12">
                      <button type="submit" className="btn btn-primary" data-en="Save Changes" data-ar="حفظ التغييرات">حفظ التغييرات</button>
                    </div>
                  </div>
                </form>
              </div>
            </div>

            {/* Patient: bookings */}
            <div id="bookings" className="section">
              <h2 className="mb-4" data-en="My Bookings" data-ar="حجوزاتي">حجوزاتي</h2>
              <div id="bookingsList"></div>
              <div id="noBookings" className="alert alert-info" style={{ display: 'none' }}>
                <span data-en="You haven't made any bookings yet." data-ar="لم تقم بأي حجوزات بعد.">لم تقم بأي حجوزات بعد.</span>{' '}
                <a href="booking.html" data-en="Book now" data-ar="احجز الآن">احجز الآن</a>
              </div>
            </div>

            {/* Doctor: appointments */}
            <div id="doctorDashboard" className="section">
              <h2 className="mb-4" data-en="Appointments" data-ar="المواعيد">المواعيد</h2>

              <CheckinCard inputId="checkinCode" />

              <div className="card p-4 mb-4">
                <h5 className="mb-3" data-en="Add a New Slot" data-ar="إضافة موعد جديد">إضافة موعد جديد</h5>
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label" data-en="Day" data-ar="اليوم">اليوم</label>
                    <select className="form-select" id="newSlotDay">
                      <option value="sunday">الأحد</option>
                      <option value="monday">الإثنين</option>
                      <option value="tuesday">الثلاثاء</option>
                      <option value="wednesday">الأربعاء</option>
                      <option value="thursday">الخميس</option>
                      <option value="friday">الجمعة</option>
                      <option value="saturday">السبت</option>
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label" data-en="Time" data-ar="الوقت">الوقت</label>
                    <input type="time" className="form-control" id="newSlotTime" />
                  </div>
                  <div className="col-md-4 d-flex align-items-end">
                    <button className="btn btn-primary w-100" onClick={() => window.addSlot()} data-en="Add Slot" data-ar="إضافة">إضافة</button>
                  </div>
                </div>
              </div>

              <div className="card p-4 mb-4">
                <h5 className="mb-3" data-en="Upcoming Appointments" data-ar="المواعيد القادمة">المواعيد القادمة</h5>
                <div id="upcomingAppointments"></div>
              </div>

              <div className="card p-4 mb-4">
                <h5 className="mb-3" data-en="Past Appointments" data-ar="المواعيد السابقة">المواعيد السابقة</h5>
                <div id="pastAppointments"></div>
              </div>

              <div className="card p-4">
                <h5 className="mb-3" data-en="My Slots" data-ar="مواعيدي المتاحة للحجز">مواعيدي المتاحة للحجز</h5>
                <div id="availableSlots"></div>
              </div>
            </div>

            {/* Doctor: patients */}
            <div id="myPatients" className="section">
              <h2 className="mb-4" data-en="My Patients" data-ar="مرضاي">مرضاي</h2>
              <div className="card p-4">
                <div id="patientsList"></div>
                <div id="noPatientsMsg" className="alert alert-info mb-0" data-en="No patients yet" data-ar="لا يوجد مرضى بعد">لا يوجد مرضى بعد</div>
              </div>
            </div>

            {/* Doctor: fee */}
            <div id="consultationFees" className="section">
              <h2 className="mb-4" data-en="Consultation Fee" data-ar="سعر الكشف">سعر الكشف</h2>
              <div className="card p-4" style={{ maxWidth: '500px' }}>
                <div className="mb-3">
                  <label className="form-label" data-en="Consultation Fee (EGP)" data-ar="سعر الكشف (جنيه)">سعر الكشف (جنيه)</label>
                  <input type="number" className="form-control" id="doctorFee" min="0" />
                  <small className="text-muted" data-en="This fee shows on your profile and on the doctor pages" data-ar="السعر ده بيظهر في ملف الجهة وفي صفحات الدكاتره">السعر ده بيظهر في ملف الجهة وفي صفحات الدكاتره</small>
                </div>
                <button className="btn btn-primary" onClick={() => window.saveFees()} data-en="Save" data-ar="حفظ">حفظ</button>
              </div>
            </div>

            {/* Clinic: doctors */}
            <div id="manageClinicDoctors" className="section">
              <h2 className="mb-4" data-en="Manage Clinic Doctors" data-ar="إدارة أطباء العيادة">إدارة أطباء العيادة</h2>
              <CheckinCard inputId="clinicCheckinCode" />
              {/* طلبات انضمام الدكاتره + أطباء العيادة (بيتملي من JS/clinic-requests.js) */}
              <div id="clinicJoinRequests"></div>
            </div>

            {/* Clinic: pharmacy + lab linked to the clinic */}
            <div id="clinicLinked" className="section">
              <h2 className="mb-4" data-en="Pharmacy and lab" data-ar="الصيدلية والمعمل">الصيدلية والمعمل</h2>
              <div className="card p-4">
                <p className="text-muted" data-en="Add the pharmacy and the labs/imaging centre you work with. They show on your public page next to your clinic details, with their location and contact." data-ar="ضيف الصيدلية والمعمل أو مركز الأشعة اللي بتتعامل معاهم. هيظهروا في صفحتك العامة جنب بيانات العيادة، بمكانهم وتواصلهم.">
                  ضيف الصيدلية والمعمل أو مركز الأشعة اللي بتتعامل معاهم. هيظهروا في صفحتك العامة جنب بيانات العيادة، بمكانهم وتواصلهم.
                </p>

                <h3 className="h6 fw-bold mt-2 mb-3" data-en="Pharmacy" data-ar="الصيدلية">الصيدلية</h3>
                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="editPharmacyName" data-en="Pharmacy name" data-ar="اسم الصيدلية">اسم الصيدلية</label>
                    <input type="text" className="form-control" id="editPharmacyName" placeholder="مثال: صيدلية النور" data-en-placeholder="e.g. Al Nour Pharmacy" data-ar-placeholder="مثال: صيدلية النور" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="editPharmacyPhone" data-en="Phone" data-ar="التليفون">التليفون</label>
                    <input type="tel" className="form-control" id="editPharmacyPhone" dir="ltr" placeholder="02xxxxxxxx" data-en-placeholder="02xxxxxxxx" data-ar-placeholder="02xxxxxxxx" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="editPharmacyAddress" data-en="Address" data-ar="العنوان">العنوان</label>
                    <input type="text" className="form-control" id="editPharmacyAddress" placeholder="الشارع، المنطقة، المدينة" data-en-placeholder="Street, area, city" data-ar-placeholder="الشارع، المنطقة، المدينة" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="editPharmacyMapsUrl" data-en="Location (Google Maps link)" data-ar="الموقع (رابط خرائط جوجل)">الموقع (رابط خرائط جوجل)</label>
                    <input type="url" className="form-control" id="editPharmacyMapsUrl" dir="ltr" placeholder="https://maps.app.goo.gl/..." data-en-placeholder="https://maps.app.goo.gl/..." data-ar-placeholder="https://maps.app.goo.gl/..." />
                  </div>
                </div>

                <h3 className="h6 fw-bold mb-3" data-en="Labs and imaging" data-ar="معمل التحاليل والأشعة">معمل التحاليل والأشعة</h3>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="editLabName" data-en="Lab / imaging centre name" data-ar="اسم المعمل أو مركز الأشعة">اسم المعمل أو مركز الأشعة</label>
                    <input type="text" className="form-control" id="editLabName" placeholder="مثال: معمل الدقة" data-en-placeholder="e.g. Al Dikka Lab" data-ar-placeholder="مثال: معمل الدقة" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="editLabPhone" data-en="Phone" data-ar="التليفون">التليفون</label>
                    <input type="tel" className="form-control" id="editLabPhone" dir="ltr" placeholder="02xxxxxxxx" data-en-placeholder="02xxxxxxxx" data-ar-placeholder="02xxxxxxxx" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="editLabAddress" data-en="Address" data-ar="العنوان">العنوان</label>
                    <input type="text" className="form-control" id="editLabAddress" placeholder="الشارع، المنطقة، المدينة" data-en-placeholder="Street, area, city" data-ar-placeholder="الشارع، المنطقة، المدينة" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label" htmlFor="editLabMapsUrl" data-en="Location (Google Maps link)" data-ar="الموقع (رابط خرائط جوجل)">الموقع (رابط خرائط جوجل)</label>
                    <input type="url" className="form-control" id="editLabMapsUrl" dir="ltr" placeholder="https://maps.app.goo.gl/..." data-en-placeholder="https://maps.app.goo.gl/..." data-ar-placeholder="https://maps.app.goo.gl/..." />
                  </div>
                </div>

                <div id="linkedMsg" className="mt-3"></div>
                <button type="button" className="btn btn-primary mt-3" onClick={() => window.saveLinkedPlaces()} data-en="Save" data-ar="حفظ">حفظ</button>
              </div>
            </div>

            {/* Doctor: clinic invitations */}
            <div id="doctorInvitations" className="section">
              <h2 className="mb-4" data-en="Clinic invitations" data-ar="دعوات العيادات">دعوات العيادات</h2>
              <div id="doctorInvitationsBody"></div>
            </div>

            {/* Change password */}
            <div id="changePassword" className="section">
              <h2 className="mb-4" data-en="Change Password" data-ar="تغيير كلمة المرور">تغيير كلمة المرور</h2>
              <div className="card p-4" style={{ maxWidth: '500px' }}>
                <form id="changePasswordForm">
                  <div className="mb-3">
                    <label className="form-label" data-en="Current Password" data-ar="كلمة المرور الحالية">كلمة المرور الحالية</label>
                    <input type="password" className="form-control" id="oldPassword" required />
                    <small className="text-danger d-none" id="oldPasswordError" data-en="Incorrect current password" data-ar="كلمة المرور الحالية غير صحيحة">كلمة المرور الحالية غير صحيحة</small>
                  </div>
                  <div className="mb-3">
                    <label className="form-label" data-en="New Password" data-ar="كلمة المرور الجديدة">كلمة المرور الجديدة</label>
                    <input type="password" className="form-control" id="newPassword" required />
                    <small className="text-muted" data-en="At least 8 characters" data-ar="8 أحرف على الأقل">8 أحرف على الأقل</small>
                  </div>
                  <div className="mb-3">
                    <label className="form-label" data-en="Confirm Password" data-ar="تأكيد كلمة المرور">تأكيد كلمة المرور</label>
                    <input type="password" className="form-control" id="confirmPassword" required />
                    <small className="text-danger d-none" id="confirmPasswordError" data-en="Passwords do not match" data-ar="كلمتا المرور غير متطابقتين">كلمتا المرور غير متطابقتين</small>
                  </div>
                  <button type="submit" className="btn btn-primary w-100" data-en="Change Password" data-ar="تغيير كلمة المرور">تغيير كلمة المرور</button>
                </form>
              </div>
            </div>

          </div>
        </div>
      </div>

      <div className="modal fade" id="qrModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content text-center">
            <div className="modal-header border-0 pb-0">
              <h6 className="modal-title" data-en="Booking QR code" data-ar="رمز الحجز">رمز الحجز</h6>
              <button type="button" className="btn-close ms-0" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body" id="qrModalBody"></div>
          </div>
        </div>
      </div>


    </>
  );
}