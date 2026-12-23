import React, { useEffect, useState } from 'react';
import heroSlideOne from '../assets/hero-slide-1.jpg';
import heroDoctorSlide from '../assets/hero-slide-doctor.jpg';
import heroSlideThree from '../assets/hero-slide-3.jpg';

// الحجز للمرضى بس (والزائر بيتحول لتسجيل الدخول) — الدكتور والعيادة مايشوفوش أزرار الحجز
function canBook() {
  return window.CWAccess ? window.CWAccess.canBook() : true;
}

// الصفحة الرئيسية: كل محتواها من السيرفر.
//   العيادات المسجلة  → /api/clinics        (JS/home-clinics.js)  — سلايدر
//   التخصصات الطبية   → /api/specialties    (JS/home-specialties.js)
//   أرقام المنصة      → /api/public/stats   (JS/home-stats.js)
// صور الهيرو محفوظة محلياً داخل أصول المشروع.
export const pageConfig = {
  title: 'العيادة الرقمية',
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
    { src: '../JS/theme.js', attributes: {}, content: null },
    { src: '../JS/main.js', attributes: {}, content: null },
    { src: '../JS/home-stats.js', attributes: {}, content: null },
    { src: '../JS/home-clinics.js', attributes: {}, content: null },
    { src: '../JS/home-specialties.js', attributes: {}, content: null },
    { src: '../JS/navbar.js', attributes: {}, content: null }
  ]
};

export default function HomePage() {
  const slides = [heroSlideOne, heroDoctorSlide, heroSlideThree];
  const [activeSlide, setActiveSlide] = useState(1);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <main>
      <section id="home" className="ba-hero text-center" aria-roledescription="carousel">
        <div className="ba-hero__slides" aria-hidden="true">
          {slides.map((image, index) => (
            <img
              key={image}
              className={`ba-hero-slide${index === activeSlide ? ' active' : ''}`}
              src={image}
              alt=""
              loading={index === activeSlide ? 'eager' : 'lazy'}
              decoding="async"
            />
          ))}
        </div>
        <div className="container">
          <div className="ba-hero__text">
              <span className="ba-hero__eyebrow" data-en="Medical booking platform" data-ar="منصة حجز طبية">
                منصة حجز طبية
              </span>
              <h1 className="hero-title" data-en="Welcome to Care Way" data-ar="مرحباً بك في العيادة الرقمية">
                مرحباً بك في العيادة الرقمية
              </h1>
              <p className="hero-subtitle" data-en="Book with a clinic, pick its specialty and its doctors, all in one place." data-ar="احجز في العيادة اللي تناسبك، وتخصصها ودكاترتها في مكان واحد.">
                احجز في العيادة اللي تناسبك، وتخصصها ودكاترتها في مكان واحد.
              </p>
              <div className="ba-hero__actions">
                {canBook() && (
                  <a href="booking.html" className="btn btn-primary btn-lg" data-en="Book now" data-ar="احجز الآن">احجز الآن</a>
                )}
              </div>
          </div>
          <div className="ba-hero__indicators" role="group" aria-label="اختيار صورة الخلفية" data-ar-aria="اختيار صورة الخلفية" data-en-aria="Choose background image">
            {slides.map((image, index) => (
              <button
                key={image}
                type="button"
                className={`ba-hero__indicator${index === activeSlide ? ' is-active' : ''}`}
                aria-label={`الصورة ${index + 1}`}
                data-ar-aria={`الصورة ${index + 1}`}
                data-en-aria={`Slide ${index + 1}`}
                aria-current={index === activeSlide ? 'true' : undefined}
                onClick={() => setActiveSlide(index)}
              />
            ))}
          </div>
        </div>
      </section>

      <section id="clinics" className="ba-clinics py-5">
        <div className="container">
          <div className="cw-section-head">
            <h2 className="mb-2 fw-bold" data-en="Registered clinics" data-ar="العيادات المسجلة">العيادات المسجلة</h2>
            <p className="text-muted mb-0" data-en="Swipe through the clinics registered on the platform" data-ar="اتنقل بين العيادات المسجلة على المنصة">اتنقل بين العيادات المسجلة على المنصة</p>
          </div>

          <div className="cw-carousel" id="homeClinicsCarousel">
            <button
              type="button"
              className="cw-carousel__nav cw-carousel__nav--prev"
              id="homeClinicsPrev"
              aria-label="السابق"
              data-ar-aria="السابق"
              data-en-aria="Previous"
            >
              <i className="fa-solid fa-chevron-right cw-i-rtl" aria-hidden="true"></i>
              <i className="fa-solid fa-chevron-left cw-i-ltr" aria-hidden="true"></i>
            </button>
            <div className="cw-carousel__viewport" id="homeClinicsViewport">
              <div className="cw-carousel__track" id="homeClinics"></div>
            </div>
            <button
              type="button"
              className="cw-carousel__nav cw-carousel__nav--next"
              id="homeClinicsNext"
              aria-label="التالي"
              data-ar-aria="التالي"
              data-en-aria="Next"
            >
              <i className="fa-solid fa-chevron-left cw-i-rtl" aria-hidden="true"></i>
              <i className="fa-solid fa-chevron-right cw-i-ltr" aria-hidden="true"></i>
            </button>
          </div>
          <div className="cw-carousel__dots" id="homeClinicsDots"></div>
          <p id="homeClinicsEmpty" className="text-muted text-center d-none" data-en="No clinics registered yet." data-ar="لا توجد عيادات مسجلة بعد.">لا توجد عيادات مسجلة بعد.</p>
        </div>
      </section>

      <section className="ba-specialties py-5">
        <div className="container text-center">
          <h2 className="mb-2 fw-bold" data-en="Medical specialties" data-ar="التخصصات الطبية">التخصصات الطبية</h2>
          <p className="text-muted mb-5" data-en="Choose a specialty to see the clinics in it" data-ar="اختار تخصص تشوف العيادات اللي فيه">اختار تخصص تشوف العيادات اللي فيه</p>
          <div id="homeSpecialties" className="row g-4"></div>
          <p id="homeSpecialtiesEmpty" className="text-muted d-none" data-en="No specialties added yet." data-ar="لا توجد تخصصات مضافة بعد.">لا توجد تخصصات مضافة بعد.</p>
        </div>
      </section>

      <section className="ba-benefits py-5">
        <div className="container">
          <hr />
          <h2 className="text-center mb-5 fw-bold" data-en="What the platform does" data-ar="المنصة بتعمل إيه؟">المنصة بتعمل إيه؟</h2>
          <div className="row g-4">
            <div className="col-md-6 col-lg-3">
              <div className="card HOVER h-100 text-center border-0 shadow-sm">
                <div className="card-body">
                  <div className="bg-textteal text-white rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center" style={{ width: '50px', height: '50px' }}>
                    <i className="fas fa-calendar-check" aria-hidden="true"></i>
                  </div>
                  <p className="mb-0" data-en="Book with a clinic from one place" data-ar="حجز في العيادة من مكان واحد">حجز في العيادة من مكان واحد</p>
                </div>
              </div>
            </div>
            <div className="col-md-6 col-lg-3">
              <div className="card HOVER h-100 text-center border-0 shadow-sm">
                <div className="card-body">
                  <div className="bg-textteal text-white rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center" style={{ width: '50px', height: '50px' }}>
                    <i className="fas fa-user-doctor" aria-hidden="true"></i>
                  </div>
                  <p className="mb-0" data-en="Each clinic page shows its specialty, doctors, working hours and consultation fee" data-ar="صفحة كل عيادة فيها تخصصها ودكاترتها ومواعيدها وسعر الكشف">صفحة كل عيادة فيها تخصصها ودكاترتها ومواعيدها وسعر الكشف</p>
                </div>
              </div>
            </div>
            <div className="col-md-6 col-lg-3">
              <div className="card HOVER h-100 text-center border-0 shadow-sm">
                <div className="card-body">
                  <div className="bg-textteal text-white rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center" style={{ width: '50px', height: '50px' }}>
                    <i className="fas fa-prescription-bottle-medical" aria-hidden="true"></i>
                  </div>
                  <p className="mb-0" data-en="The clinic adds the pharmacy and the lab it works with, with their locations and contacts" data-ar="العيادة بتضيف الصيدلية والمعمل اللي بتتعامل معاهم بمكانهم وتواصلهم">العيادة بتضيف الصيدلية والمعمل اللي بتتعامل معاهم بمكانهم وتواصلهم</p>
                </div>
              </div>
            </div>
            <div className="col-md-6 col-lg-3">
              <div className="card HOVER h-100 text-center border-0 shadow-sm">
                <div className="card-body">
                  <div className="bg-textteal text-white rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center" style={{ width: '50px', height: '50px' }}>
                    <i className="fas fa-shield-halved" aria-hidden="true"></i>
                  </div>
                  <p className="mb-0" data-en="The admin dashboard reviews accounts, join requests and bookings" data-ar="لوحة الأدمن بتراجع الحسابات وطلبات الانضمام والحجوزات">لوحة الأدمن بتراجع الحسابات وطلبات الانضمام والحجوزات</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="ba-stats py-5" id="homeStats">
        <div className="container">
          <h2 className="text-center mb-2 fw-bold ba-stats-title" data-en="Platform numbers" data-ar="أرقام المنصة">
            <i className="fas fa-chart-pie me-2" aria-hidden="true"></i> أرقام المنصة
          </h2>
          <p className="text-center ba-stats-subtitle mb-5" data-en="Live counts from the platform database (demo records)" data-ar="أرقام بتتحدّث من قاعدة بيانات المنصة (بيانات تجريبية)">أرقام بتتحدّث من قاعدة بيانات المنصة (بيانات تجريبية)</p>
          <div className="row g-4 justify-content-center">
            <div className="col-md-4 col-sm-6">
              <div className="card HOVER h-100 border-0 shadow ba-stat-card text-center">
                <div className="card-body py-4 px-3">
                  <div className="ba-stat-icon ba-stat-icon--doctors" aria-hidden="true">
                    <i className="fas fa-user-md"></i>
                  </div>
                  <div className="ba-stat-value">
                    <span className="ba-stat-number" id="statDoctors">0</span>
                  </div>
                  <h3 className="ba-stat-label mb-0 h5" data-en="Doctors" data-ar="أطباء">أطباء</h3>
                  <p className="ba-stat-desc small mb-0 mt-2" data-en="Doctors registered in the platform clinics" data-ar="دكاتره مسجلين في عيادات المنصة">دكاتره مسجلين في عيادات المنصة</p>
                </div>
              </div>
            </div>
            <div className="col-md-4 col-sm-6">
              <div className="card HOVER h-100 border-0 shadow ba-stat-card text-center">
                <div className="card-body py-4 px-3">
                  <div className="ba-stat-icon ba-stat-icon--years" aria-hidden="true">
                    <i className="fas fa-house-medical"></i>
                  </div>
                  <div className="ba-stat-value">
                    <span className="ba-stat-number" id="statProviders">0</span>
                  </div>
                  <h3 className="ba-stat-label mb-0 h5" data-en="Clinics" data-ar="عيادات">عيادات</h3>
                  <p className="ba-stat-desc small mb-0 mt-2" data-en="Clinics registered on the platform" data-ar="عيادات مسجلة على المنصة">عيادات مسجلة على المنصة</p>
                </div>
              </div>
            </div>
            <div className="col-md-4 col-sm-6">
              <div className="card HOVER h-100 border-0 shadow ba-stat-card text-center">
                <div className="card-body py-4 px-3">
                  <div className="ba-stat-icon ba-stat-icon--patients" aria-hidden="true">
                    <i className="fas fa-users"></i>
                  </div>
                  <div className="ba-stat-value">
                    <span className="ba-stat-number" id="statPatients">0</span>
                  </div>
                  <h3 className="ba-stat-label mb-0 h5" data-en="Patients" data-ar="مرضى">مرضى</h3>
                  <p className="ba-stat-desc small mb-0 mt-2" data-en="Accounts registered on the platform" data-ar="حسابات مسجلة على المنصة">حسابات مسجلة على المنصة</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="modal fade" id="clinicsModal" tabIndex={-1}>
        <div className="modal-dialog modal-xl modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" data-en="Clinics" data-ar="العيادات">العيادات</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="إغلاق"></button>
            </div>
            <div className="modal-body">
              <div className="row" id="modalClinicsContainer"></div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
