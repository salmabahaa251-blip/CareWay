import React from 'react';

export const pageConfig = {
  "title": "العيادة الرقمية | تسجيل الدخول",
  "bodyClass": "",
  "language": "ar",
  "direction": "rtl",
  "styles": [
    "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css",
    "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css",
    "../CSS/style.css"
  ],
  "inlineStyles": [
    "\n        /* تحسين الموبايل بدون تغيير الكلاسات */\n        \n        body {\n            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;\n            background: linear-gradient(135deg, var(--teal-white) 0%, #f1fefd 100%);\n            min-height: 100vh;\n        }\n        \n        .navbar {\n            background: rgba(255, 255, 255, 0.95) !important;\n            backdrop-filter: blur(10px);\n            box-shadow: 0 2px 20px rgba(0, 0, 0, 0.1);\n        }\n        \n        .card {\n            border: none;\n            box-shadow: 0 10px 40px rgba(8, 127, 121, 0.1);\n            transition: transform 0.3s ease, box-shadow 0.3s ease;\n        }\n        \n        .card:hover {\n            transform: translateY(-5px);\n            box-shadow: 0 20px 60px rgba(8, 127, 121, 0.15);\n        }\n        \n        .btn-primary {\n            background: linear-gradient(135deg, var(--primary-teal), var(--light-teal));\n            border: none;\n            transition: all 0.3s ease;\n            box-shadow: 0 4px 15px rgba(8, 127, 121, 0.3);\n        }\n        \n        .btn-primary:hover {\n            background: linear-gradient(135deg, var(--dark-teal), var(--primary-teal));\n            transform: translateY(-2px);\n            box-shadow: 0 6px 20px rgba(8, 127, 121, 0.4);\n        }\n        \n        .btn-outline-secondary {\n            border-color: var(--primary-teal);\n            color: var(--primary-teal);\n            transition: all 0.3s ease;\n        }\n        \n        .btn-outline-secondary:hover {\n            background: var(--primary-teal);\n            border-color: var(--primary-teal);\n            transform: translateY(-2px);\n        }\n        \n        .btn-check:checked+.btn-outline-secondary {\n            background: var(--primary-teal);\n            border-color: var(--primary-teal);\n            color: #fff;\n        }\n        \n        .form-control {\n            border: 2px solid #e9ecef;\n            transition: all 0.3s ease;\n        }\n        \n        .form-control:focus {\n            border-color: var(--primary-teal);\n            box-shadow: 0 0 0 0.2rem rgba(8, 127, 121, 0.25);\n        }\n        \n        .badge {\n            background: linear-gradient(135deg, var(--primary-teal), var(--light-teal)) !important;\n        }\n        \n        .text-decoration-none:hover {\n            color: var(--primary-teal) !important;\n        }\n        \n        @media (max-width: 992px) {\n            /* navbar buttons */\n            .navbar .btn {\n                width: 100%;\n            }\n            .navbar .container-fluid>div:last-child {\n                display: flex;\n                flex-direction: column;\n                gap: 10px;\n                margin-top: 10px;\n            }\n        }\n        \n        @media (max-width: 768px) {\n            .navbar-brand {\n                font-size: 1.2rem;\n            }\n            .navbar-nav .nav-link {\n                padding: 8px 12px;\n                font-size: 0.9rem;\n            }\n            h1 {\n                font-size: 1.6rem;\n            }\n            .card-body {\n                padding: 25px !important;\n            }\n            .form-control-lg {\n                font-size: 0.95rem;\n            }\n            .btn-lg {\n                font-size: 0.95rem;\n                padding: 10px;\n            }\n            .text-white p {\n                font-size: 0.9rem;\n            }\n            .text-white h2 {\n                font-size: 1.5rem;\n            }\n        }\n    "
  ],
  "scripts": [
    {
      "src": "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js",
      "attributes": {},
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
      "src": null,
      "attributes": {},
      "content": "\n        (function() {\n            var API_URL = (window.DCApi ? window.DCApi.base() : '/api') + '/auth/login';\n\n            // غيّري أسماء الصفحات دي لصفحات الداشبورد بتاعتك لما تتعمل\n            var PAGES = {\n                patient: 'profile.html',\n                doctor: 'profile.html',\n                clinic: 'profile.html'\n            };\n\n            var $ = function(id) {\n                return document.getElementById(id);\n            };\n            var form = $('loginForm');\n            var btn = $('loginBtn');\n            var serverError = $('loginServerError');\n\n            function currentRole() {\n                return document.querySelector('input[name=\"role\"]:checked').value;\n            }\n\n            function updateRoleUI() {\n                var isDoctor = currentRole() === 'doctor';\n                $('signupBox').classList.toggle('d-none', isDoctor);\n                $('googleBtn').classList.toggle('d-none', isDoctor);\n                $('doctorNote').classList.toggle('d-none', !isDoctor);\n            }\n            document.querySelectorAll('input[name=\"role\"]').forEach(function(r) {\n                r.addEventListener('change', updateRoleUI);\n            });\n\n            // لو جاي من صفحة التسجيل: اختار نوع الحساب واظهر رسالة النجاح\n            var params = new URLSearchParams(window.location.search);\n            var roleParam = params.get('role');\n            if (['patient', 'doctor', 'clinic'].indexOf(roleParam) !== -1) {\n                var radio = document.querySelector('input[name=\"role\"][value=\"' + roleParam + '\"]');\n                if (radio) radio.checked = true;\n            }\n            if (params.get('registered') === '1') {\n                $('loginSuccess').classList.remove('d-none');\n            }\n            updateRoleUI();\n\n            function validate() {\n                var email = $('loginEmail').value.trim();\n                var badEmail = email.indexOf('@') < 1 || email.indexOf('.') < 0;\n                var badPass = !$('loginPassword').value;\n                $('loginEmailError').classList.toggle('d-none', !badEmail);\n                $('loginPasswordError').classList.toggle('d-none', !badPass);\n                return !badEmail && !badPass;\n            }\n\n            form.addEventListener('submit', async function(e) {\n                e.preventDefault();\n                e.stopImmediatePropagation();\n                serverError.classList.add('d-none');\n                if (!validate()) return;\n\n                btn.disabled = true;\n                try {\n                    var res = await fetch(API_URL, {\n                        method: 'POST',\n                        headers: {\n                            'Content-Type': 'application/json'\n                        },\n                        body: JSON.stringify({\n                            role: currentRole(),\n                            email: $('loginEmail').value.trim(),\n                            password: $('loginPassword').value\n                        })\n                    });\n                    var json = await res.json();\n                    if (!res.ok) {\n                        serverError.textContent = json.error || (localStorage.getItem('lang') === 'en' ? 'Wrong email or password' : 'بيانات الدخول غير صحيحة');\n                        serverError.classList.remove('d-none');\n                        btn.disabled = false;\n                        return;\n                    }\n\n                    // \"تذكرني\" = localStorage، من غيرها = sessionStorage (بيتمسح لما تقفلي المتصفح)\n                    var remember = $('remember').checked;\n                    var store = localStorage; // باقي الصفحات (النافبار/البروفايل/الحجز) بتقرا من localStorage بس\n                    var other = sessionStorage;\n                    ['token', 'role', 'user', 'mustChangePassword', 'needsPhoto'].forEach(function(k) {\n                        other.removeItem(k);\n                    });\n\n                    store.setItem('token', json.token);\n                    store.setItem('role', json.user.role);\n                    json.user.userType = json.user.role;\n                    store.setItem('user', JSON.stringify(json.user));\n                    store.setItem('mustChangePassword', String(!!json.mustChangePassword));\n                    store.setItem('needsPhoto', String(!!json.needsPhoto));\n\n                    // حساب الأدمن بيفتح على لوحة الأدمن على طول\n                    window.location.href = json.user.isAdmin ? 'admin.html' : (PAGES[json.user.role] || 'index.html');\n                } catch (err) {\n                    serverError.textContent = localStorage.getItem('lang') === 'en' ? 'Can not reach the server' : 'مش قادرين نوصل للسيرفر';\n                    serverError.classList.remove('d-none');\n                    btn.disabled = false;\n                }\n            });\n        })();\n    "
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


export default function loginPage() {
  return (
    <main className="cw-split">
      <div className="container">
        <div className="cw-split__grid">

          <div className="cw-form-card">
            <div className="cw-form-head">
              <span className="cw-form-eyebrow">
                <i className="bi bi-shield-lock-fill" aria-hidden="true"></i>
                <span data-en="Welcome back" data-ar="مرحباً بعودتك">{"مرحباً بعودتك"}</span>
              </span>
              <h1 className="cw-form-title" data-en="Sign in to your account" data-ar="تسجيل الدخول إلى حسابك">{"تسجيل الدخول إلى حسابك"}</h1>
              <p className="cw-form-sub" data-en="Enter your details to reach your bookings, reminders and visits." data-ar="أدخل بياناتك للوصول لحجوزاتك وتذكيراتك وزياراتك.">{"أدخل بياناتك للوصول لحجوزاتك وتذكيراتك وزياراتك."}</p>
            </div>

            <div id="loginSuccess" className="alert alert-success small d-none" role="status" data-en="Account created successfully. Please log in." data-ar="تم إنشاء الحساب بنجاح. سجّل الدخول الآن.">{"تم إنشاء الحساب بنجاح. سجّل الدخول الآن."}</div>

            <form id="loginForm" className="cw-form" noValidate={true}>

              <div className="cw-field">
                <span className="form-label fw-semibold" id="loginRoleLabel" data-en="Sign in as" data-ar="تسجيل الدخول كـ">{"تسجيل الدخول كـ"}</span>
                <div className="cw-role-grid" role="radiogroup" aria-labelledby="loginRoleLabel">
                  <label className="cw-role">
                    <input type="radio" name="role" id="rolePatient" defaultValue="patient" defaultChecked={true} />
                    <span className="cw-role__icon"><i className="bi bi-person-heart" aria-hidden="true"></i></span>
                    <span>
                      <span className="cw-role__title" data-en="Patient" data-ar="مريض">{"مريض"}</span>
                      <span className="cw-role__desc" data-en="Your bookings and visits" data-ar="حجوزاتك وزياراتك">{"حجوزاتك وزياراتك"}</span>
                    </span>
                  </label>

                  <label className="cw-role">
                    <input type="radio" name="role" id="roleDoctor" defaultValue="doctor" />
                    <span className="cw-role__icon"><i className="bi bi-clipboard2-pulse" aria-hidden="true"></i></span>
                    <span>
                      <span className="cw-role__title" data-en="Doctor" data-ar="دكتور">{"دكتور"}</span>
                      <span className="cw-role__desc" data-en="Your schedule and requests" data-ar="مواعيدك وطلباتك">{"مواعيدك وطلباتك"}</span>
                    </span>
                  </label>

                  <label className="cw-role">
                    <input type="radio" name="role" id="roleClinic" defaultValue="clinic" />
                    <span className="cw-role__icon"><i className="bi bi-hospital" aria-hidden="true"></i></span>
                    <span>
                      <span className="cw-role__title" data-en="Provider" data-ar="عيادة أو معمل">{"عيادة أو معمل"}</span>
                      <span className="cw-role__desc" data-en="Clinic, lab or radiology" data-ar="عيادة، معمل، أو أشعة">{"عيادة، معمل، أو أشعة"}</span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="cw-field">
                <label htmlFor="loginEmail" className="form-label fw-semibold">
                  <span data-en="Email address" data-ar="البريد الإلكتروني">{"البريد الإلكتروني"}</span>
                  <span className="cw-req" aria-hidden="true">*</span>
                </label>
                <input type="email" className="form-control" id="loginEmail" placeholder={"name@example.com"} autoComplete="email" dir="ltr" required={true} data-en-placeholder={"name@example.com"} data-ar-placeholder={"name@example.com"} />
                <small className="cw-field-error d-none" id="loginEmailError" data-en="Please enter a valid email address" data-ar="يرجى إدخال بريد إلكتروني صحيح">{"يرجى إدخال بريد إلكتروني صحيح"}</small>
              </div>

              <div className="cw-field">
                <label htmlFor="loginPassword" className="form-label fw-semibold">
                  <span data-en="Password" data-ar="كلمة المرور">{"كلمة المرور"}</span>
                  <span className="cw-req" aria-hidden="true">*</span>
                </label>
                <input type="password" className="form-control" id="loginPassword" placeholder={"أدخل كلمة المرور"} autoComplete="current-password" dir="ltr" required={true} data-en-placeholder={"Enter your password"} data-ar-placeholder={"أدخل كلمة المرور"} />
                <small className="cw-field-error d-none" id="loginPasswordError" data-en="Password is required" data-ar="كلمة المرور مطلوبة">{"كلمة المرور مطلوبة"}</small>
              </div>

              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div className="form-check">
                  <input className="form-check-input" type="checkbox" id="remember" />
                  <label className="form-check-label" htmlFor="remember" data-en="Remember me for 30 days" data-ar="تذكرني لمدة 30 يوماً">{"تذكرني لمدة 30 يوماً"}</label>
                </div>
                <a href="#" className="small text-decoration-none fw-bold" data-en="Forgot password?" data-ar="هل نسيت كلمة المرور؟">{"هل نسيت كلمة المرور؟"}</a>
              </div>

              <div id="loginServerError" className="alert alert-danger small d-none" role="alert"></div>

              <button type="submit" id="loginBtn" className="btn btn-primary btn-lg w-100 cw-form-submit">
                <span data-en="Sign in" data-ar="تسجيل الدخول">{"تسجيل الدخول"}</span>
              </button>

              <button type="button" id="googleBtn" className="btn btn-outline-secondary btn-lg w-100 d-flex align-items-center justify-content-center gap-2">
                <i className="bi bi-google" aria-hidden="true"></i>
                <span data-en="Sign in with Google" data-ar="تسجيل الدخول بواسطة جوجل">{"تسجيل الدخول بواسطة جوجل"}</span>
              </button>
            </form>

            <p id="signupBox" className="text-center mt-3 mb-0" style={{ "color": "var(--clinic-muted)" }}>
              <span data-en="Don't have an account?" data-ar="ليس لديك حساب؟">{"ليس لديك حساب؟"}</span>{" "}
              <a href="reg.html" className="fw-bold text-decoration-none">
                <span data-en="Create one" data-ar="إنشاء حساب">{"إنشاء حساب"}</span>
              </a>
            </p>

            <div id="doctorNote" className="cw-alert cw-alert--info d-none mt-3">
              <i className="bi bi-info-circle-fill" aria-hidden="true"></i>
              <div data-en="Doctor accounts are created by the clinic. If you don't have one yet, ask your clinic to add you." data-ar="حسابات الأطباء بتتعمل من خلال العيادة. لو معندكش حساب، اطلب من العيادة تضيفك.">{"حسابات الأطباء بتتعمل من خلال العيادة. لو معندكش حساب، اطلب من العيادة تضيفك."}</div>
            </div>
          </div>

          <aside className="cw-split__side cw-side-panel cw-side-panel--sticky">
            <div className="cw-panel">
              <div className="cw-panel__icon">
                <i className="bi bi-shield-lock-fill" aria-hidden="true"></i>
              </div>
              <h2 data-en="Secure and fast sign-in" data-ar="تسجيل دخول آمن وسريع">{"تسجيل دخول آمن وسريع"}</h2>
              <p data-en="Manage bookings, patient details and health info from one secure place." data-ar="إدارة الحجوزات، تفاصيل المرضى، والمعلومات الصحية من مكان واحد آمن.">{"إدارة الحجوزات، تفاصيل المرضى، والمعلومات الصحية من مكان واحد آمن."}</p>

              <ul className="cw-panel__list">
                <li>
                  <i className="bi bi-lightning-charge-fill" aria-hidden="true"></i>
                  <div>
                    <strong data-en="Quick access" data-ar="وصول سريع">{"وصول سريع"}</strong>
                    <span data-en="Sign in with the details you registered with." data-ar="ادخل بنفس البيانات اللي سجلت بيها.">{"ادخل بنفس البيانات اللي سجلت بيها."}</span>
                  </div>
                </li>
                <li>
                  <i className="bi bi-file-earmark-lock-fill" aria-hidden="true"></i>
                  <div>
                    <strong data-en="Private records" data-ar="بيانات محمية">{"بيانات محمية"}</strong>
                    <span data-en="Your health records are private and secure." data-ar="سجلاتك الصحية خاصة وآمنة.">{"سجلاتك الصحية خاصة وآمنة."}</span>
                  </div>
                </li>
                <li>
                  <i className="bi bi-grid-1x2-fill" aria-hidden="true"></i>
                  <div>
                    <strong data-en="One dashboard" data-ar="لوحة تحكم واحدة">{"لوحة تحكم واحدة"}</strong>
                    <span data-en="Bookings, reminders and tips in one place." data-ar="المواعيد والتذكيرات والنصائح في مكان واحد.">{"المواعيد والتذكيرات والنصائح في مكان واحد."}</span>
                  </div>
                </li>
              </ul>
            </div>
          </aside>

        </div>
      </div>
    </main>
  );
}
