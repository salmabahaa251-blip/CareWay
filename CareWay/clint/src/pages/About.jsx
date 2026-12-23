import React from 'react';

// الحجز للمرضى بس (والزائر بيتحول لتسجيل الدخول) — الدكتور والعيادة مايشوفوش أزرار الحجز
function canBook() {
  return window.CWAccess ? window.CWAccess.canBook() : true;
}

// صفحة "عن العيادة": كل رقم وكل جهة فيها من الداتابيز (JS/about-content.js).
//   /api/public/stats → أطباء / جهات / مرضى / حجوزات
//   /api/specialties  → عدد التخصصات
//   /api/clinics      → الجهات المسجلة اللي بتظهر في شريط "جهات على المنصة"
// مفيش تاريخ متألف ولا أرقام مكتوبة في الصفحة.
export const pageConfig = {
  title: 'العيادة الرقمية | عن الموقع',
  bodyClass: 'light',
  language: 'ar',
  direction: 'rtl',
  styles: [
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css',
    '../CSS/style.css'
  ],
  inlineStyles: [],
  scripts: [
    { src: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js', attributes: {}, content: null },
    { src: '../JS/cards.js', attributes: {}, content: null },
    { src: '../JS/carousel.js', attributes: {}, content: null },
    { src: '../JS/about-content.js', attributes: {}, content: null },
    { src: '../JS/doctors-slider.js', attributes: {}, content: null },
    { src: '../JS/theme.js', attributes: {}, content: null },
    { src: '../JS/navbar.js', attributes: {}, content: null }
  ]
};

export default function AboutPage() {
  return (
    <main>
      <div className="container-fluid m-bg py-5">
        <div className="row text-light align-items-center">
          <div className="col-12 col-lg-7 text-center text-lg-start px-4">
            <h1 className="display-3 fw-bold" data-en="About Care Way" data-ar="عن العيادة الرقمية">عن العيادة الرقمية</h1>
            <p className="mt-4 lead" data-en="Care Way connects patients with clinics. Every clinic has its own profile with its specialty, its doctors, working hours and prices." data-ar="العيادة الرقمية بتربط المريض بالعيادات. كل عيادة ليها ملف فيه تخصصها ودكاترتها ومواعيدها وأسعارها.">
              العيادة الرقمية بتربط المريض بالعيادات. كل عيادة ليها ملف فيه تخصصها ودكاترتها ومواعيدها وأسعارها.
            </p>
            <div className="d-flex gap-3 justify-content-center justify-content-lg-start mt-4 flex-wrap">
              {canBook() && (
                <a className="btn btn-light rounded-pill px-4 py-2" href="booking.html">
                  <i className="fa-regular fa-calendar" aria-hidden="true"></i> حجز
                </a>
              )}
              <a className="btn btn-outline-light rounded-pill px-4 py-2" href="index.html#clinics">اعرف أكثر</a>
            </div>

            <div className="row mt-5 g-3">
              <div className="col-6 col-md-3">
                <h3 id="aboutDoctors">0</h3>
                <p data-en="Doctors" data-ar="أطباء">أطباء</p>
              </div>
              <div className="col-6 col-md-3">
                <h3 id="aboutProvidersStat">0</h3>
                <p data-en="Clinics" data-ar="عيادات مسجلة">عيادات مسجلة</p>
              </div>
              <div className="col-6 col-md-3">
                <h3 id="aboutPatients">0</h3>
                <p data-en="Patients" data-ar="مرضى">مرضى</p>
              </div>
              <div className="col-6 col-md-3">
                <h3 id="aboutBookings">0</h3>
                <p data-en="Bookings" data-ar="حجوزات">حجوزات</p>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-5 d-flex justify-content-center mt-5 mt-lg-0">
            <div className="card p-4 custom-glass-card text-white text-center" style={{ maxWidth: '70%' }}>
              <div className="mb-3">
                <div className="bg-white bg-opacity-25 d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: '60px', height: '60px' }}>
                  <i className="fa-regular fa-hospital fa-2x" aria-hidden="true"></i>
                </div>
              </div>
              <h5 className="fw-bold" data-en="On the platform now" data-ar="على المنصة دلوقتي">على المنصة دلوقتي</h5>
              <hr className="border-white border-opacity-25" />
              <div className="row">
                <div className="col-6 border-end">
                  <h4 id="aboutSpecialties">0</h4>
                  <p className="small" data-en="Specialties" data-ar="تخصص">تخصص</p>
                </div>
                <div className="col-6">
                  <h4 id="aboutClinics">0</h4>
                  <p className="small" data-en="Clinics" data-ar="عيادة">عيادة</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section id="ah-about">
        <div className="ah-container">
          <div className="ah-history-grid">
            <div className="ah-history-content">
              <h2 data-en="What the platform is" data-ar="المنصة دي إيه؟">المنصة دي إيه؟</h2>
              <div className="ah-history-text">
                <p data-en="Care Way is a booking platform, not a single clinic. Clinics register on it with their own accounts, and patients book with them directly." data-ar="العيادة الرقمية منصة حجز، مش عيادة واحدة. العيادات بتسجل عليها بحساباتها، والمريض بيحجز فيها على طول.">
                  العيادة الرقمية منصة حجز، مش عيادة واحدة. العيادات بتسجل عليها بحساباتها، والمريض بيحجز فيها على طول.
                </p>
                <p data-en="A doctor joins a clinic by request, and the clinic can invite doctors. The clinic profile shows the doctors under it, and each doctor has his own page with working hours and consultation fee." data-ar="الدكتور بينضم لعيادة بطلب، والعيادة بتقدر تبعتله دعوة. ملف العيادة بيعرض الدكاتره اللي فيها، ولكل دكتور صفحة فيها مواعيده وسعر الكشف.">
                  الدكتور بينضم لعيادة بطلب، والعيادة بتقدر تبعتله دعوة. ملف العيادة بيعرض الدكاتره اللي فيها، ولكل دكتور صفحة فيها مواعيده وسعر الكشف.
                </p>
                <p data-en="The specialty belongs to the clinic, and the doctors inside it share that specialty. Two clinics can have the same specialty with different names." data-ar="التخصص تابع للعيادة، والدكاترة اللي جواها بنفس التخصص. وممكن عيادتين يكونوا في نفس التخصص وكل واحدة باسمها.">
                  التخصص تابع للعيادة، والدكاترة اللي جواها بنفس التخصص. وممكن عيادتين يكونوا في نفس التخصص وكل واحدة باسمها.
                </p>
                <p data-en="From its account the clinic adds the pharmacy and the labs/imaging centre it works with, and they show on its page with their location and contact." data-ar="العيادة من حسابها بتضيف الصيدلية والمعمل أو مركز الأشعة اللي بتتعامل معاهم، وبيظهروا في صفحتها بمكانهم وتواصلهم.">
                  العيادة من حسابها بتضيف الصيدلية والمعمل أو مركز الأشعة اللي بتتعامل معاهم، وبيظهروا في صفحتها بمكانهم وتواصلهم.
                </p>
              </div>
            </div>
            <div className="ah-history-steps">
              <h3 className="h5 mb-3" data-en="How it works" data-ar="بتشتغل إزاي؟">بتشتغل إزاي؟</h3>
              <ol className="ah-steps mb-0">
                <li><span data-en="Create a patient account and sign in" data-ar="اعمل حساب مريض وسجّل الدخول">اعمل حساب مريض وسجّل الدخول</span></li>
                <li><span data-en="Pick a clinic and one of its doctors" data-ar="اختار العيادة والدكتور اللي فيها">اختار العيادة والدكتور اللي فيها</span></li>
                <li><span data-en="Confirm the appointment and get a booking code" data-ar="أكّد الموعد وخد كود الحجز">أكّد الموعد وخد كود الحجز</span></li>
                <li><span data-en="The clinic page shows the pharmacy and the lab it works with" data-ar="صفحة العيادة بتعرض الصيدلية والمعمل اللي بتتعامل معاهم">صفحة العيادة بتعرض الصيدلية والمعمل اللي بتتعامل معاهم</span></li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className="ah-vision-section">
        <div className="ah-container">
          <h2 className="ah-section-title" data-en="What we're building" data-ar="بنبني إيه؟">بنبني إيه؟</h2>
          <p className="ah-section-subtitle" data-en="One place to book with clinics in Egypt" data-ar="مكان واحد تحجز فيه عند العيادات في مصر">مكان واحد تحجز فيه عند العيادات في مصر</p>

          <div className="ah-vision-grid">
            <div className="ah-vision-card">
              <div className="ah-vision-icon ah-emerald">✔</div>
              <h3 data-en="Clear prices" data-ar="أسعار واضحة">أسعار واضحة</h3>
              <p data-en="The consultation fee and working hours are on the doctor's page before you book." data-ar="سعر الكشف ومواعيد العمل بيظهروا في صفحة الدكتور قبل ما تحجز.">سعر الكشف ومواعيد العمل بيظهروا في صفحة الدكتور قبل ما تحجز.</p>
            </div>
            <div className="ah-vision-card">
              <div className="ah-vision-icon ah-blue">❤</div>
              <h3 data-en="Pharmacy and lab on the clinic page" data-ar="الصيدلية والمعمل في صفحة العيادة">الصيدلية والمعمل في صفحة العيادة</h3>
              <p data-en="The clinic adds the pharmacy and the labs/imaging centre it works with, with their location and contact, so the patient knows where to go next." data-ar="العيادة بتضيف الصيدلية والمعمل أو مركز الأشعة اللي بتتعامل معاهم بمكانهم وتواصلهم، فالمريض يعرف يروح فين بعد الكشف.">العيادة بتضيف الصيدلية والمعمل أو مركز الأشعة اللي بتتعامل معاهم بمكانهم وتواصلهم، فالمريض يعرف يروح فين بعد الكشف.</p>
            </div>
            <div className="ah-vision-card">
              <div className="ah-vision-icon ah-purple">⚡</div>
              <h3 data-en="One account for everyone" data-ar="حساب واحد لكل حد">حساب واحد لكل حد</h3>
              <p data-en="Patients, doctors and clinics each have their own account and their own dashboard." data-ar="المريض والدكتور والعيادة لكل واحد حساب ولوحة خاصة بيه.">المريض والدكتور والعيادة لكل واحد حساب ولوحة خاصة بيه.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="doctors" className="ah-doctors-section">
        <div className="ah-container-lg">
          <h2 className="ah-section-title" data-en="Recommended doctors" data-ar="دكاترة نرشحهم لك">دكاترة نرشحهم لك</h2>
          <p className="ah-section-subtitle" data-en="A team of doctors across different specialties" data-ar="فريق من الأطباء في تخصصات مختلفة">فريق من الأطباء في تخصصات مختلفة</p>
          <div className="cw-carousel" id="doctorsCarousel">
            <button
              type="button"
              className="cw-carousel__nav cw-carousel__nav--prev"
              id="sliderPrev"
              aria-label="السابق"
              data-ar-aria="السابق"
              data-en-aria="Previous"
            >
              <i className="fa-solid fa-chevron-right cw-i-rtl" aria-hidden="true"></i>
              <i className="fa-solid fa-chevron-left cw-i-ltr" aria-hidden="true"></i>
            </button>
            <div className="cw-carousel__viewport" id="sliderViewport">
              <div className="cw-carousel__track" id="doctorsTrack"></div>
            </div>
            <button
              type="button"
              className="cw-carousel__nav cw-carousel__nav--next"
              id="sliderNext"
              aria-label="التالي"
              data-ar-aria="التالي"
              data-en-aria="Next"
            >
              <i className="fa-solid fa-chevron-left cw-i-rtl" aria-hidden="true"></i>
              <i className="fa-solid fa-chevron-right cw-i-ltr" aria-hidden="true"></i>
            </button>
          </div>
          <div className="cw-carousel__dots" id="sliderDots"></div>
        </div>
      </section>

      <section className="ah-partners-section">
        <div className="ah-container">
          <h2 className="ah-section-title" data-en="Clinics on the platform" data-ar="عيادات على المنصة">عيادات على المنصة</h2>
          <p className="ah-section-subtitle" data-en="Clinics registered on Care Way" data-ar="عيادات مسجلة على العيادة الرقمية">عيادات مسجلة على العيادة الرقمية</p>

          <div className="row g-4 text-center" id="aboutProviders">
          </div>
          <p id="aboutProvidersEmpty" className="text-center text-muted d-none" data-en="No clinics registered yet." data-ar="لا توجد عيادات مسجلة بعد.">لا توجد عيادات مسجلة بعد.</p>
        </div>
      </section>

    </main>
  );
}
