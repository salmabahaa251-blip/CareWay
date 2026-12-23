import React from 'react';

// صفحة النصائح الطبية: النصائح بتتجاب من /api/tips (JS/tips.js) وبتتقسم على
// تلات أقسام حسب التصنيف. مفيش نص ولا قايمة مكتوبة في الصفحة.
export const pageConfig = {
  title: 'العيادة الرقمية | نصائح طبية',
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
    { src: '../JS/tips.js', attributes: {}, content: null },
    { src: '../JS/theme.js', attributes: {}, content: null },
    { src: '../JS/navbar.js', attributes: {}, content: null }
  ]
};

export default function MedicalTipsPage() {
  return (
    <main>
      <header className="ba-medical-header m-bg text-center">
        <div className="container">
          <h1>
            <span data-en="Welcome to Medical Tips" data-ar="مرحباً بكم في النصائح الطبية">مرحباً بكم في النصائح الطبية</span>
          </h1>
          <p data-en="Simple, practical tips for your health" data-ar="نصائح بسيطة وعملية لصحتك">نصائح بسيطة وعملية لصحتك</p>
        </div>
      </header>

      <section className="ba-tips py-5">
        <div className="container">
          <div className="d-flex align-items-baseline flex-wrap gap-2 mb-4">
            <h2 className="mb-0 h4" data-en="Daily tips" data-ar="نصائح يومية">نصائح يومية</h2>
            <span className="tips-count" id="tipsDailyCount"></span>
          </div>
          <div className="row g-4" id="tipsDaily"></div>
          <p id="tipsDailyEmpty" className="text-muted d-none" data-en="No daily tips added yet." data-ar="لا توجد نصائح يومية مضافة بعد.">لا توجد نصائح يومية مضافة بعد.</p>
        </div>
      </section>

      <section className="ba-tips py-5 sm-timeline">
        <div className="container">
          <div className="d-flex align-items-baseline flex-wrap gap-2 mb-4">
            <h2 className="mb-0 h4" data-en="Nutrition" data-ar="تغذية">تغذية</h2>
            <span className="tips-count" id="tipsNutritionCount"></span>
          </div>
          <div className="row g-4" id="tipsNutrition"></div>
          <p id="tipsNutritionEmpty" className="text-muted d-none" data-en="No nutrition tips added yet." data-ar="لا توجد نصائح تغذية مضافة بعد.">لا توجد نصائح تغذية مضافة بعد.</p>
        </div>
      </section>

      <section className="ba-tips py-5 sm-health">
        <div className="container">
          <div className="d-flex align-items-baseline flex-wrap gap-2 mb-4">
            <h2 className="mb-0 h4" data-en="Mental health" data-ar="الصحة النفسية">الصحة النفسية</h2>
            <span className="tips-count" id="tipsMentalCount"></span>
          </div>
          <div className="row g-4" id="tipsMental"></div>
          <p id="tipsMentalEmpty" className="text-muted d-none" data-en="No mental health tips added yet." data-ar="لا توجد نصائح للصحة النفسية مضافة بعد.">لا توجد نصائح للصحة النفسية مضافة بعد.</p>
        </div>
      </section>
    </main>
  );
}
