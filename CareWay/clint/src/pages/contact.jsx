import React from 'react';

// صفحة "تواصل معنا": الفورم بيبعت الرسالة لـ POST /api/public/contact وبتتخزن في
// الداتابيز وتظهر في لوحة الأدمن (JS/forms.js). مفيش إيميل ولا تليفون مؤقت هنا.
export const pageConfig = {
  title: 'العيادة الرقمية | تواصل معنا',
  bodyClass: 'light',
  language: 'ar',
  direction: 'rtl',
  styles: [
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css',
    'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css',
    '../CSS/style.css'
  ],
  inlineStyles: [],
  scripts: [
    { src: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js', attributes: {}, content: null },
    { src: '../JS/theme.js', attributes: {}, content: null },
    { src: '../JS/forms.js', attributes: {}, content: null },
    { src: '../JS/navbar.js', attributes: {}, content: null }
  ]
};

export default function ContactPage() {
  return (
    <main className="contact-section py-5">
      <div className="container">
        <div className="text-center mb-5">
          <h1 className="fw-bold" data-en="Have some questions?" data-ar="هل لديك أسئلة؟">هل لديك أسئلة؟</h1>
          <p className="text-muted" data-en="Send us a message and the team will reply to your email." data-ar="ابعت لنا رسالة وفريق المنصة هيرد عليك على بريدك الإلكتروني.">
            ابعت لنا رسالة وفريق المنصة هيرد عليك على بريدك الإلكتروني.
          </p>
        </div>

        <div className="row g-4 align-items-stretch justify-content-center">
          <div className="col-lg-5">
            <div className="card p-4 h-100">
              <div className="d-flex align-items-center mb-4">
                <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center" style={{ width: '60px', height: '60px' }}>
                  <i className="bi bi-envelope-paper-fill fs-4" aria-hidden="true"></i>
                </div>
                <div className="ms-3">
                  <h2 className="h5 mb-1" data-en="Need help?" data-ar="تحتاج مساعدة؟">تحتاج مساعدة؟</h2>
                  <p className="mb-0 text-muted" data-en="The form goes straight to the platform team." data-ar="الرسالة بتروح على طول لفريق المنصة.">
                    الرسالة بتروح على طول لفريق المنصة.
                  </p>
                </div>
              </div>

              <ul className="contact-help list-unstyled mb-0">
                <li>
                  <i className="bi bi-person-badge" aria-hidden="true"></i>
                  <span data-en="Problem with your account? Write the email you registered with." data-ar="مشكلة في حسابك؟ اكتب البريد اللي سجلت بيه.">
                    مشكلة في حسابك؟ اكتب البريد اللي سجلت بيه.
                  </span>
                </li>
                <li>
                  <i className="bi bi-calendar-check" aria-hidden="true"></i>
                  <span data-en="Problem with a booking? Write the booking code that starts with DC" data-ar="مشكلة في حجز؟ اكتب كود الحجز اللي بيبدأ بـ DC">
                    مشكلة في حجز؟ اكتب كود الحجز اللي بيبدأ بـ DC
                  </span>
                </li>
                <li>
                  <i className="bi bi-building" aria-hidden="true"></i>
                  <span data-en="Have a clinic? Write your clinic account email." data-ar="عندك عيادة؟ اكتب بريد حساب العيادة.">
                    عندك عيادة؟ اكتب بريد حساب العيادة.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="card p-4 h-100">
              <div id="contactSuccess" className="alert alert-success d-none" role="alert" data-en="Your message was sent. We'll reply to your email." data-ar="رسالتك اتبعتت. هترد عليك على بريدك الإلكتروني.">
                رسالتك اتبعتت. هترد عليك على بريدك الإلكتروني.
              </div>
              <div id="contactError" className="alert alert-danger d-none" role="alert"></div>

              <form id="contactForm" className="px-2 px-md-3" noValidate={true}>
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label" htmlFor="contactFirstName" data-en="First name" data-ar="الاسم الأول">الاسم الأول</label>
                    <input type="text" className="form-control" id="contactFirstName" placeholder="الاسم الأول" name="firstName" required={true} data-en-placeholder="First name" data-ar-placeholder="الاسم الأول" />
                    <div className="invalid-feedback" data-en="Please enter your first name." data-ar="الرجاء إدخال اسمك الأول.">الرجاء إدخال اسمك الأول.</div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label" htmlFor="contactLastName" data-en="Last name" data-ar="اسم العائلة">اسم العائلة</label>
                    <input type="text" className="form-control" id="contactLastName" placeholder="اسم العائلة" name="lastName" required={true} data-en-placeholder="Last name" data-ar-placeholder="اسم العائلة" />
                    <div className="invalid-feedback" data-en="Please enter your last name." data-ar="الرجاء إدخال اسم العائلة.">الرجاء إدخال اسم العائلة.</div>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="contactEmail" data-en="Email" data-ar="البريد الإلكتروني">البريد الإلكتروني</label>
                  <input type="email" className="form-control" id="contactEmail" placeholder="name@example.com" name="email" dir="ltr" required={true} data-en-placeholder="name@example.com" data-ar-placeholder="name@example.com" />
                  <div className="invalid-feedback" data-en="Please enter a valid email address." data-ar="الرجاء إدخال بريد إلكتروني صحيح.">الرجاء إدخال بريد إلكتروني صحيح.</div>
                </div>

                <div className="mb-4">
                  <label className="form-label" htmlFor="contactMessage" data-en="Message" data-ar="الرسالة">الرسالة</label>
                  <textarea className="form-control" id="contactMessage" rows={5} placeholder="اكتب رسالتك..." name="message" required={true} data-en-placeholder="Your message..." data-ar-placeholder="اكتب رسالتك..."></textarea>
                  <div className="invalid-feedback" data-en="Please enter your message." data-ar="الرجاء إدخال رسالتك.">الرجاء إدخال رسالتك.</div>
                </div>

                <button type="submit" className="btn btn-primary w-100" id="contactSubmit" data-en="Send message" data-ar="إرسال الرسالة">إرسال الرسالة</button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
