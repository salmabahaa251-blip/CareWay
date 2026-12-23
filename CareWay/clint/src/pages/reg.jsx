import React from 'react';

// صفحة التسجيل: مريض / عيادة / دكتور.
// الشكل: كارت فورم مريح (أقسام + عمودين) وجنبه لوحة تعرّف بالمزايا.
// كل النصوص بلغتين (data-en / data-ar) عشان تبديل اللغة يشتغل على الصفحة كلها،
// وكل التنبيهات بنفس نظام .cw-alert اللي بيتبع اتجاه الصفحة.
// الـ ids هنا مربوطة بـ JS/reg.js — أي تغيير في الأسماء لازم يتغير هناك كمان.
export const pageConfig = {
  "title": "التسجيل | العيادة الرقمية",
  "bodyClass": "",
  "language": "ar",
  "direction": "rtl",
  "styles": [
    "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css",
    "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css",
    "../CSS/style.css"
  ],
  "inlineStyles": [],
  "scripts": [
    {
      "src": "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js",
      "attributes": {
        "integrity": "sha384-FKyoEForCGlyvwx9Hj09JcYn3nv7wiPVlz7YYwJrWVcXK/BmnVDxM+D2scQbITxI",
        "crossorigin": "anonymous"
      },
      "content": null
    },
    {
      "src": "../JS/theme.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/api.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/reg.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/forms.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/navbar.js",
      "attributes": {},
      "content": null
    }
  ]
};

export default function regPage() {
  return (
    <main className="cw-split">
      <div className="container">
        <div className="cw-split__grid">

          {/* ── الفورم ─────────────────────────────────────────────── */}
          <div className="cw-form-card">
            <div className="cw-form-head">
              <span className="cw-form-eyebrow">
                <i className="bi bi-person-plus-fill" aria-hidden="true"></i>
                <span data-en="Create account" data-ar="إنشاء حساب">{"إنشاء حساب"}</span>
              </span>
              <h1 className="cw-form-title" data-en="Register for Care Way" data-ar="سجّل في العيادة الرقمية">{"سجّل في العيادة الرقمية"}</h1>
              <p className="cw-form-sub" data-en="Fill your details to create an account, then book your first appointment in a couple of minutes." data-ar="أدخل بياناتك لإنشاء حساب، وبعدها احجز أول موعد في دقيقتين.">{"أدخل بياناتك لإنشاء حساب، وبعدها احجز أول موعد في دقيقتين."}</p>
            </div>

            <form id="registerForm" className="cw-form" noValidate={true}>

              {/* نوع الحساب: كروت واضحة، والقايمة الحقيقية مخفية للفاليديشن */}
              <div className="cw-field">
                <span className="form-label fw-semibold" id="userTypeLabel" data-en="I am registering as" data-ar="أسجّل بصفتي">{"أسجّل بصفتي"}</span>

                <div className="cw-role-grid" role="radiogroup" aria-labelledby="userTypeLabel">
                  <label className="cw-role" data-role-card="patient">
                    <input type="radio" name="userType" value="patient" />
                    <span className="cw-role__icon"><i className="bi bi-person-heart" aria-hidden="true"></i></span>
                    <span>
                      <span className="cw-role__title" data-en="Patient" data-ar="مريض">{"مريض"}</span>
                      <span className="cw-role__desc" data-en="Book appointments and follow your visits." data-ar="احجز مواعيدك وتابع زياراتك.">{"احجز مواعيدك وتابع زياراتك."}</span>
                    </span>
                  </label>

                  <label className="cw-role" data-role-card="doctor">
                    <input type="radio" name="userType" value="doctor" />
                    <span className="cw-role__icon"><i className="bi bi-clipboard2-pulse" aria-hidden="true"></i></span>
                    <span>
                      <span className="cw-role__title" data-en="Doctor" data-ar="دكتور">{"دكتور"}</span>
                      <span className="cw-role__desc" data-en="Join a clinic and manage your schedule." data-ar="انضم لعيادة وأدر مواعيدك.">{"انضم لعيادة وأدر مواعيدك."}</span>
                    </span>
                  </label>

                  <label className="cw-role" data-role-card="clinic">
                    <input type="radio" name="userType" value="clinic" />
                    <span className="cw-role__icon"><i className="bi bi-hospital" aria-hidden="true"></i></span>
                    <span>
                      <span className="cw-role__title" data-en="Clinic" data-ar="عيادة">{"عيادة"}</span>
                      <span className="cw-role__desc" data-en="A clinic with its specialty and doctors." data-ar="عيادة بتخصصها وأطبائها.">{"عيادة بتخصصها وأطبائها."}</span>
                    </span>
                  </label>
                </div>

                <select className="d-none" id="userTypeSelect" aria-hidden="true" tabIndex={-1} defaultValue={""}>
                  <option value="" data-en="Choose your account type..." data-ar="اختر نوع حسابك...">{"اختر نوع حسابك..."}</option>
                  <option value="patient" data-en="Patient" data-ar="مريض">{"مريض"}</option>
                  <option value="doctor" data-en="Doctor" data-ar="دكتور">{"دكتور"}</option>
                  <option value="clinic" data-en="Clinic" data-ar="عيادة">{"عيادة"}</option>
                </select>
                <small className="cw-field-error d-none" id="userTypeError" data-en="Please choose your account type" data-ar="الرجاء اختيار نوع الحساب">{"الرجاء اختيار نوع الحساب"}</small>
              </div>

              {/* بيانات الحساب */}
              <fieldset className="cw-form-section">
                <legend className="cw-form-legend">
                  <i className="bi bi-person-vcard" aria-hidden="true"></i>
                  <span data-en="Your details" data-ar="بياناتك">{"بياناتك"}</span>
                </legend>

                <div className="cw-form-row">
                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="firstName">
                      <span data-en="First name" data-ar="الاسم الأول">{"الاسم الأول"}</span>
                      <span className="cw-req" aria-hidden="true">*</span>
                    </label>
                    <input type="text" className="form-control" id="firstName" placeholder={"الاسم الأول"} autoComplete="given-name" data-en-placeholder={"First name"} data-ar-placeholder={"الاسم الأول"} />
                    <small className="cw-field-error d-none" id="firstNameError" data-en="First name is required" data-ar="الاسم الأول مطلوب">{"الاسم الأول مطلوب"}</small>
                  </div>

                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="lastName">
                      <span data-en="Last name" data-ar="اسم العائلة">{"اسم العائلة"}</span>
                      <span className="cw-req" aria-hidden="true">*</span>
                    </label>
                    <input type="text" className="form-control" id="lastName" placeholder={"اسم العائلة"} autoComplete="family-name" data-en-placeholder={"Last name"} data-ar-placeholder={"اسم العائلة"} />
                    <small className="cw-field-error d-none" id="lastNameError" data-en="Last name is required" data-ar="اسم العائلة مطلوب">{"اسم العائلة مطلوب"}</small>
                  </div>
                </div>

                <div className="cw-field">
                  <label className="form-label fw-semibold" htmlFor="registerEmail">
                    <span data-en="Email address" data-ar="البريد الإلكتروني">{"البريد الإلكتروني"}</span>
                    <span className="cw-req" aria-hidden="true">*</span>
                  </label>
                  <input type="email" className="form-control" id="registerEmail" placeholder={"name@example.com"} autoComplete="email" dir="ltr" data-en-placeholder={"name@example.com"} data-ar-placeholder={"name@example.com"} />
                  <small className="form-text" data-en="We send the booking confirmation to this address." data-ar="بنبعت تأكيد الحجز على البريد ده.">{"بنبعت تأكيد الحجز على البريد ده."}</small>
                  <small className="cw-field-error d-none" id="registerEmailError" data-en="Please enter a valid email address" data-ar="الرجاء إدخال بريد إلكتروني صحيح">{"الرجاء إدخال بريد إلكتروني صحيح"}</small>
                </div>

                <div className="cw-form-row">
                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="registerPassword">
                      <span data-en="Password" data-ar="كلمة المرور">{"كلمة المرور"}</span>
                      <span className="cw-req" aria-hidden="true">*</span>
                    </label>
                    <input type="password" className="form-control" id="registerPassword" placeholder={"8 أحرف على الأقل"} autoComplete="new-password" dir="ltr" data-en-placeholder={"At least 8 characters"} data-ar-placeholder={"8 أحرف على الأقل"} />
                    <small className="form-text" data-en="8 characters or more." data-ar="٨ حروف أو أكتر.">{"٨ حروف أو أكتر."}</small>
                    <small className="cw-field-error d-none" id="registerPasswordError" data-en="Password must be at least 8 characters" data-ar="كلمة المرور يجب أن تكون 8 أحرف على الأقل">{"كلمة المرور يجب أن تكون 8 أحرف على الأقل"}</small>
                  </div>

                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="confirmPassword">
                      <span data-en="Confirm password" data-ar="تأكيد كلمة المرور">{"تأكيد كلمة المرور"}</span>
                      <span className="cw-req" aria-hidden="true">*</span>
                    </label>
                    <input type="password" className="form-control" id="confirmPassword" placeholder={"أكد كلمة المرور"} autoComplete="new-password" dir="ltr" data-en-placeholder={"Repeat the password"} data-ar-placeholder={"أكد كلمة المرور"} />
                    <small className="cw-field-error d-none" id="confirmPasswordError" data-en="Passwords must match" data-ar="كلمتا المرور يجب أن تتطابقا">{"كلمتا المرور يجب أن تتطابقا"}</small>
                  </div>
                </div>

                <div className="cw-field">
                  <label className="form-label fw-semibold" htmlFor="phone">
                    <span data-en="Phone number" data-ar="رقم الهاتف">{"رقم الهاتف"}</span>
                    <span className="cw-req" aria-hidden="true">*</span>
                  </label>
                  <input type="tel" className="form-control" id="phone" placeholder={"01xxxxxxxxx"} autoComplete="tel" dir="ltr" inputMode="tel" data-en-placeholder={"01xxxxxxxxx"} data-ar-placeholder={"01xxxxxxxxx"} />
                  <small className="cw-field-error d-none" id="phoneError" data-en="Phone number is required" data-ar="رقم الهاتف مطلوب">{"رقم الهاتف مطلوب"}</small>
                </div>
              </fieldset>

              {/* مريض */}
              <fieldset className="cw-form-section role-fields d-none" id="patientFields">
                <legend className="cw-form-legend">
                  <i className="bi bi-image" aria-hidden="true"></i>
                  <span data-en="Your photo" data-ar="صورتك الشخصية">{"صورتك الشخصية"}</span>
                </legend>

                <div className="cw-field">
                  <label className="form-label fw-semibold" htmlFor="patientImage">
                    <span data-en="Photo (required)" data-ar="الصورة (مطلوبة)">{"الصورة (مطلوبة)"}</span>
                    <span className="cw-req" aria-hidden="true">*</span>
                  </label>
                  <input type="file" className="form-control" id="patientImage" accept="image/*" />
                  <small className="form-text" data-en="A clear photo, up to 3 MB." data-ar="صورة واضحة، حتى ٣ ميجا.">{"صورة واضحة، حتى ٣ ميجا."}</small>
                  <small className="cw-field-error d-none" id="patientImageError" data-en="Your photo is required" data-ar="الصورة الشخصية مطلوبة">{"الصورة الشخصية مطلوبة"}</small>
                  <img id="patientImagePreview" alt={"معاينة الصورة الشخصية"} className="img-fluid rounded-3 mt-3 d-none" style={{ "maxHeight": "180px" }} />
                </div>
              </fieldset>

              {/* عيادة */}
              <fieldset className="cw-form-section role-fields d-none" id="clinicFields">
                <legend className="cw-form-legend">
                  <i className="bi bi-hospital" aria-hidden="true"></i>
                  <span data-en="Clinic details" data-ar="بيانات العيادة">{"بيانات العيادة"}</span>
                </legend>

                <div className="cw-alert cw-alert--info">
                  <i className="bi bi-info-circle-fill" aria-hidden="true"></i>
                  <div data-en="The clinic owns the specialty, and every doctor in it shares the same specialty. Two clinics can have the same specialty with different names." data-ar="العيادة هي اللي ليها التخصص، وكل الدكاترة اللي جواها بنفس التخصص. وممكن عيادتين يكونوا في نفس التخصص وكل واحدة باسمها.">{"العيادة هي اللي ليها التخصص، وكل الدكاترة اللي جواها بنفس التخصص. وممكن عيادتين يكونوا في نفس التخصص وكل واحدة باسمها."}</div>
                </div>

                <div className="cw-field">
                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="clinicName">
                      <span data-en="Clinic name" data-ar="اسم العيادة">{"اسم العيادة"}</span>
                      <span className="cw-req" aria-hidden="true">*</span>
                    </label>
                    <input type="text" className="form-control" id="clinicName" placeholder={"مثال: عيادة النور للأطفال"} data-en-placeholder={"e.g. Al Nour Paediatrics"} data-ar-placeholder={"مثال: عيادة النور للأطفال"} />
                    <small className="cw-field-error d-none" id="clinicNameError" data-en="Clinic name is required" data-ar="اسم العيادة مطلوب">{"اسم العيادة مطلوب"}</small>
                  </div>

                </div>

                <div className="cw-field" data-clinic-spec>
                  <label className="form-label fw-semibold" htmlFor="clinicSpecialization">
                    <span data-en="Specialty" data-ar="التخصص">{"التخصص"}</span>
                    <span className="cw-req" aria-hidden="true">*</span>
                  </label>
                  <select className="form-select" id="clinicSpecialization" defaultValue={""}>
                    <option value="" data-en="Choose the specialty" data-ar="اختر التخصص">{"اختر التخصص"}</option>
                    <option value="Pediatrics" data-en="Pediatrics" data-ar="طب الأطفال">{"طب الأطفال"}</option>
                    <option value="General Medicine" data-en="General Medicine" data-ar="الطب العام">{"الطب العام"}</option>
                    <option value="Internal Medicine" data-en="Internal Medicine" data-ar="الطب الداخلي">{"الطب الداخلي"}</option>
                    <option value="Diabetes" data-en="Diabetes" data-ar="السكري">{"السكري"}</option>
                    <option value="Gynecology" data-en="Gynecology" data-ar="أمراض النساء">{"أمراض النساء"}</option>
                    <option value="Cardiology" data-en="Cardiology" data-ar="أمراض القلب">{"أمراض القلب"}</option>
                    <option value="Dermatology" data-en="Dermatology" data-ar="الأمراض الجلدية">{"الأمراض الجلدية"}</option>
                    <option value="Dentistry" data-en="Dentistry" data-ar="طب الأسنان">{"طب الأسنان"}</option>
                  </select>
                  <small className="cw-field-error d-none" id="clinicSpecializationError" data-en="Specialty is required" data-ar="تخصص الجهة مطلوب">{"تخصص الجهة مطلوب"}</small>
                </div>

                <div className="cw-field">
                  <label className="form-label fw-semibold" htmlFor="clinicAddressField">
                    <span data-en="Address" data-ar="العنوان">{"العنوان"}</span>
                    <span className="cw-req" aria-hidden="true">*</span>
                  </label>
                  <input type="text" className="form-control" id="clinicAddressField" placeholder={"الشارع، المنطقة، المدينة"} data-en-placeholder={"Street, area, city"} data-ar-placeholder={"الشارع، المنطقة، المدينة"} />
                  <small className="cw-field-error d-none" id="clinicAddressFieldError" data-en="Address is required" data-ar="العنوان مطلوب">{"العنوان مطلوب"}</small>
                </div>

                <div className="cw-field">
                  <label className="form-label fw-semibold" htmlFor="clinicMapsUrl">
                    <span data-en="Location on Google Maps (optional)" data-ar="الموقع على خرائط جوجل (اختياري)">{"الموقع على خرائط جوجل (اختياري)"}</span>
                  </label>
                  <input type="url" className="form-control" id="clinicMapsUrl" dir="ltr" placeholder={"https://maps.app.goo.gl/..."} data-en-placeholder={"https://maps.app.goo.gl/..."} data-ar-placeholder={"https://maps.app.goo.gl/..."} />
                  <small className="form-text" data-en="Open your place on Google Maps, tap Share, and paste the link here. It shows on your page and on the booking card." data-ar="افتح مكانك على خرائط جوجل، اضغط مشاركة، والصق الرابط هنا. هيظهر في صفحتك وفي كارت الحجز.">{"افتح مكانك على خرائط جوجل، اضغط مشاركة، والصق الرابط هنا. هيظهر في صفحتك وفي كارت الحجز."}</small>
                  <small className="cw-field-error d-none" id="clinicMapsUrlError" data-en="This has to be a Google Maps link" data-ar="الرابط لازم يكون رابط خرائط جوجل">{"الرابط لازم يكون رابط خرائط جوجل"}</small>
                </div>

                <div className="cw-field">
                  <label className="form-label fw-semibold" htmlFor="clinicImage">
                    <span data-en="Clinic photo (required)" data-ar="صورة العيادة (مطلوبة)">{"صورة العيادة (مطلوبة)"}</span>
                    <span className="cw-req" aria-hidden="true">*</span>
                  </label>
                  <input type="file" className="form-control" id="clinicImage" accept="image/*" />
                  <small className="cw-field-error d-none" id="clinicImageError" data-en="Provider photo is required" data-ar="صورة الجهة مطلوبة">{"صورة الجهة مطلوبة"}</small>
                  <img id="clinicImagePreview" alt={"معاينة صورة الجهة"} className="img-fluid rounded-3 mt-3 d-none" style={{ "maxHeight": "180px" }} />
                </div>
              </fieldset>

              {/* دكتور */}
              <fieldset className="cw-form-section role-fields d-none" id="doctorFields">
                <legend className="cw-form-legend">
                  <i className="bi bi-clipboard2-pulse" aria-hidden="true"></i>
                  <span data-en="Doctor details" data-ar="بيانات الدكتور">{"بيانات الدكتور"}</span>
                </legend>

                <div className="cw-alert cw-alert--info">
                  <i className="bi bi-info-circle-fill" aria-hidden="true"></i>
                  <div>
                    <strong className="cw-alert__title" data-en="Your account starts as a patient account" data-ar="حسابك هيبدأ كحساب مريض">{"حسابك هيبدأ كحساب مريض"}</strong>
                    <span data-en="Until the clinic approves your request. After that it turns into a doctor account and you can add your schedule." data-ar="لحد ما العيادة توافق على طلبك. بعد كده يتحوّل لحساب دكتور وتقدر تضيف مواعيدك.">{"لحد ما العيادة توافق على طلبك. بعد كده يتحوّل لحساب دكتور وتقدر تضيف مواعيدك."}</span>
                  </div>
                </div>

                <div className="cw-form-row">
                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="doctorClinic">
                      <span data-en="Clinic" data-ar="العيادة">{"العيادة"}</span>
                      <span className="cw-req" aria-hidden="true">*</span>
                    </label>
                    <select className="form-select" id="doctorClinic" defaultValue={""}>
                      <option value="" data-en="Loading clinics..." data-ar="جاري تحميل العيادات...">{"جاري تحميل العيادات..."}</option>
                    </select>
                    <small className="cw-field-error d-none" id="doctorClinicError" data-en="Choose the clinic" data-ar="يجب اختيار العيادة">{"يجب اختيار العيادة"}</small>
                  </div>

                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="doctorSpecialization">
                      <span data-en="Specialty (from the clinic)" data-ar="التخصص (من العيادة)">{"التخصص (من العيادة)"}</span>
                    </label>
                    <input type="text" className="form-control" id="doctorSpecialization" disabled placeholder={"بيتحدد لما تختار العيادة"} data-en-placeholder={"Set when you choose the clinic"} data-ar-placeholder={"بيتحدد لما تختار العيادة"} />
                    <small className="form-text" data-en="The clinic owns the specialty, so it comes with the clinic you join." data-ar="التخصص تابع للعيادة، فبييجي مع العيادة اللي تنضم لها.">{"التخصص تابع للعيادة، فبييجي مع العيادة اللي تنضم لها."}</small>
                    <small className="cw-field-error d-none" id="doctorSpecializationError" data-en="Choose the clinic first" data-ar="اختار العيادة الأول">{"اختار العيادة الأول"}</small>
                  </div>
                </div>

                <div className="cw-form-row">
                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="doctorExperience">
                      <span data-en="Years of experience" data-ar="سنوات الخبرة">{"سنوات الخبرة"}</span>
                    </label>
                    <input type="number" min="0" max="60" className="form-control" id="doctorExperience" placeholder={"5"} data-en-placeholder={"5"} data-ar-placeholder={"مثال: 5"} />
                  </div>

                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="doctorTitle">
                      <span data-en="Job title" data-ar="المسمى الوظيفي">{"المسمى الوظيفي"}</span>
                    </label>
                    <input type="text" className="form-control" id="doctorTitle" placeholder={"مثال: استشاري أطفال"} data-en-placeholder={"e.g. Consultant paediatrician"} data-ar-placeholder={"مثال: استشاري أطفال"} />
                  </div>
                </div>

                <div className="cw-field">
                  <label className="form-label fw-semibold" htmlFor="doctorLicense">
                    <span data-en="License number (optional)" data-ar="رقم الترخيص (اختياري)">{"رقم الترخيص (اختياري)"}</span>
                  </label>
                  <input type="text" className="form-control" id="doctorLicense" placeholder={"رقم الترخيص"} dir="ltr" data-en-placeholder={"License number"} data-ar-placeholder={"رقم الترخيص"} />
                </div>

                <div className="cw-field">
                  <label className="form-label fw-semibold" htmlFor="doctorBio">
                    <span data-en="About you (optional)" data-ar="نبذة عنك (اختياري)">{"نبذة عنك (اختياري)"}</span>
                  </label>
                  <textarea className="form-control" id="doctorBio" rows={3} maxLength={1000} placeholder={"خبراتك وما تقدمه للمرضى"} data-en-placeholder={"Your experience and what you offer patients"} data-ar-placeholder={"خبراتك وما تقدمه للمرضى"}></textarea>
                </div>

                <div className="cw-form-row">
                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="doctorImage">
                      <span data-en="Your photo (required)" data-ar="صورتك الشخصية (مطلوبة)">{"صورتك الشخصية (مطلوبة)"}</span>
                      <span className="cw-req" aria-hidden="true">*</span>
                    </label>
                    <input type="file" className="form-control" id="doctorImage" accept="image/*" />
                    <small className="cw-field-error d-none" id="doctorImageError" data-en="Your photo is required" data-ar="الصورة الشخصية مطلوبة">{"الصورة الشخصية مطلوبة"}</small>
                    <img id="doctorImagePreview" alt={"معاينة الصورة الشخصية"} className="img-fluid rounded-3 mt-3 d-none" style={{ "maxHeight": "180px" }} />
                  </div>

                  <div className="cw-field">
                    <label className="form-label fw-semibold" htmlFor="doctorCerts">
                      <span data-en="Certificates (required)" data-ar="الشهادات (مطلوبة)">{"الشهادات (مطلوبة)"}</span>
                      <span className="cw-req" aria-hidden="true">*</span>
                    </label>
                    <input type="file" className="form-control" id="doctorCerts" accept=".jpg,.jpeg,.png,.webp,.pdf" multiple={true} />
                    <small className="form-text" data-en="Up to 5 files, 5 MB each. Only the clinic owner sees them." data-ar="حد أقصى 5 ملفات، كل ملف حتى 5 ميجا. بتظهر لصاحب العيادة بس.">{"حد أقصى 5 ملفات، كل ملف حتى 5 ميجا. بتظهر لصاحب العيادة بس."}</small>
                    <small className="cw-field-error d-none" id="doctorCertsError" data-en="Upload at least one certificate (5 files max, 5 MB each)" data-ar="ارفع شهادة واحدة على الأقل (حد أقصى 5 ملفات، 5 ميجا لكل ملف)">{"ارفع شهادة واحدة على الأقل (حد أقصى 5 ملفات، 5 ميجا لكل ملف)"}</small>
                    <small className="form-text" id="doctorCertsList"></small>
                  </div>
                </div>
              </fieldset>

              <div className="cw-field">
                <div className="form-check">
                  <input className="form-check-input" type="checkbox" id="agreeTerms" required={true} />
                  <label className="form-check-label" htmlFor="agreeTerms">
                    <span data-en="I agree to the" data-ar="أوافق على">{"أوافق على"}</span>{" "}
                    <a href={"terms-and-conditions.html"} target={"_blank"} rel={"noopener"} className="text-decoration-none">
                      <span data-en="Terms & Conditions" data-ar="الشروط والأحكام">{"الشروط والأحكام"}</span>
                    </a>
                  </label>
                </div>
                <small className="cw-field-error d-none" id="agreeError" data-en="You must agree to continue" data-ar="يجب الموافقة للمتابعة">{"يجب الموافقة للمتابعة"}</small>
              </div>

              <button type="submit" id="registerBtn" className="btn btn-primary btn-lg w-100 cw-form-submit">
                <span data-en="Create account" data-ar="إنشاء الحساب">{"إنشاء الحساب"}</span>
              </button>
            </form>

            <p className="text-center mt-3 mb-0" style={{ "color": "var(--clinic-muted)" }}>
              <span data-en="Already have an account?" data-ar="لديك حساب بالفعل؟">{"لديك حساب بالفعل؟"}</span>{" "}
              <a href={"login.html"} className="fw-bold text-decoration-none">
                <span data-en="Sign in" data-ar="تسجيل الدخول">{"تسجيل الدخول"}</span>
              </a>
            </p>
          </div>

          {/* ── اللوحة اللي جانب الفورم ──────────────────────────────── */}
          <aside className="cw-split__side cw-side-panel cw-side-panel--sticky">
            <div className="cw-panel">
              <div className="cw-panel__icon">
                <i className="bi bi-person-plus-fill" aria-hidden="true"></i>
              </div>
              <h2 data-en="Start your medical journey" data-ar="ابدأ رحلتك الطبية">{"ابدأ رحلتك الطبية"}</h2>
              <p data-en="One account to book appointments, keep your visit history, and follow the doctors you trust." data-ar="حساب واحد تحجز بيه مواعيدك، وتحفظ زياراتك، وتتابع الدكاترة اللي بتثق فيهم.">{"حساب واحد تحجز بيه مواعيدك، وتحفظ زياراتك، وتتابع الدكاترة اللي بتثق فيهم."}</p>

              <ul className="cw-panel__list">
                <li>
                  <i className="bi bi-lightning-charge-fill" aria-hidden="true"></i>
                  <div>
                    <strong data-en="Fast registration" data-ar="تسجيل سريع">{"تسجيل سريع"}</strong>
                    <span data-en="Create your account in seconds." data-ar="أنشئ حسابك في ثوانٍ.">{"أنشئ حسابك في ثوانٍ."}</span>
                  </div>
                </li>
                <li>
                  <i className="bi bi-shield-lock-fill" aria-hidden="true"></i>
                  <div>
                    <strong data-en="Secure profile" data-ar="ملف شخصي آمن">{"ملف شخصي آمن"}</strong>
                    <span data-en="Your data is protected and private." data-ar="بياناتك محمية وخاصة.">{"بياناتك محمية وخاصة."}</span>
                  </div>
                </li>
                <li>
                  <i className="bi bi-calendar2-check-fill" aria-hidden="true"></i>
                  <div>
                    <strong data-en="Bookings in one place" data-ar="حجوزاتك في مكان واحد">{"حجوزاتك في مكان واحد"}</strong>
                    <span data-en="Every appointment, reminder and QR code in your account." data-ar="كل موعد وتذكير وكود QR في حسابك.">{"كل موعد وتذكير وكود QR في حسابك."}</span>
                  </div>
                </li>
              </ul>

              <div className="cw-panel__note">
                <span data-en="Registering as a doctor? Pick a clinic and upload your certificates — the clinic reviews the request and you get the answer on your profile page." data-ar="بتسجل كدكتور؟ اختار عيادتك وارفع شهاداتك — العيادة بتراجع الطلب وهتلاقي الرد في صفحة البروفايل.">{"بتسجل كدكتور؟ اختار عيادتك وارفع شهاداتك — العيادة بتراجع الطلب وهتلاقي الرد في صفحة البروفايل."}</span>
              </div>
            </div>
          </aside>

        </div>
      </div>
    </main>
  );
}
