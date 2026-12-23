import React from 'react';

// صفحة الدكتور: البيانات من GET /api/doctors/:id، والتقييمات من /api/reviews.
// "أرسل رسالة" اتشالت وبقى مكانها تقييم بالنجوم + تعليق (بيغذّي متوسط التقييم).
export const pageConfig = {
  "title": "العيادة الرقمية | الطبيب",
  "bodyClass": "",
  "language": "ar",
  "direction": "rtl",
  "styles": [
    "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css",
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
      "src": "../JS/doctor-profile.js",
      "attributes": {},
      "content": null
    }
  ]
};

export default function doctorProfilePage() {
  return (
    <>
      <main className="cw-page-doctor">
        <section id="dpNotFound" className="dp-not-found d-none">
          <div className="container">
            <div className="cw-alert cw-alert--warning">
              <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
              <div>
                <h2 className="fw-bold h5 mb-1" data-en={"Doctor Not Found"} data-ar={"الطبيب غير موجود"}>{"الطبيب غير موجود"}</h2>
                <p className="mb-2" data-en={"The link may be wrong or the doctor account was removed."} data-ar={"يمكن اللينك غلط أو حساب الدكتور اتشال."}>{"يمكن اللينك غلط أو حساب الدكتور اتشال."}</p>
                <a className="alert-link" href="index.html" data-en={"Back to home"} data-ar={"الرجوع للرئيسية"}>{"الرجوع للرئيسية"}</a>
              </div>
            </div>
          </div>
        </section>

        <div id="dpProfile" className="d-none">
          <section className="dp-hero">
            <div className="container">
              <div className="row align-items-center g-4 gy-4">
                <div className="col-12 col-lg-4 text-center mb-3 mb-lg-0">
                  <div className="dp-hero-image-wrap">
                    <img id="dpImage" alt="" className="dp-hero-image" />
                  </div>
                </div>
                <div className="col-12 col-lg-8 text-center text-lg-start">
                  <span className="dp-clinic-badge" id="dpClinic"></span>
                  <h1 className="dp-hero-name" id="dpName"></h1>
                  <p className="dp-hero-spec" id="dpSpecialization"></p>
                  <p className="mb-2 d-none" id="dpMapsWrap">
                    <i className="fa-solid fa-map-location-dot" aria-hidden="true"></i>{' '}
                    <a id="dpMapsLink" href="#" target="_blank" rel="noopener noreferrer" data-en={"Clinic location on Google Maps"} data-ar={"موقع العيادة على خرائط جوجل"}>{"موقع العيادة على خرائط جوجل"}</a>
                  </p>
                  <div className="dp-rating-wrap">
                    <div className="ba-review-stars dp-stars" id="dpStars"></div>
                    <span className="dp-rating-value" id="dpRatingValue"></span>
                    <span className="dp-review-count">{"("}<span id="dpReviewCount"></span>{" "}<span data-en={"reviews"} data-ar={"تقييمات"}>{"تقييمات"}</span>{")"}</span>
                  </div>

                  <div className="row g-3 mt-3 dp-stats-row">
                    <div className="col-6 col-md-4">
                      <div className="dp-stat-card">
                        <i className="fa-solid fa-briefcase-medical" aria-hidden="true"></i>
                        <h4 id="dpExperience"></h4>
                        <p data-en={"Years Exp."} data-ar={"سنوات الخبرة"}>{"سنوات الخبرة"}</p>
                      </div>
                    </div>
                    <div className="col-6 col-md-4">
                      <div className="dp-stat-card">
                        <i className="fa-solid fa-stethoscope" aria-hidden="true"></i>
                        <h4 id="dpServicesCount"></h4>
                        <p data-en={"Services"} data-ar={"الخدمات"}>{"الخدمات"}</p>
                      </div>
                    </div>
                    <div className="col-12 col-md-4">
                      <div className="dp-stat-card">
                        <i className="fa-solid fa-star" aria-hidden="true"></i>
                        <h4 id="dpRatingValue2"></h4>
                        <p data-en={"Rating"} data-ar={"التقييم"}>{"التقييم"}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 d-flex flex-wrap gap-2 justify-content-center justify-content-lg-start">
                    <a id="dpBookBtn" href="booking.html" className="btn btn-light rounded-pill px-4 py-2" data-en={"Book Appointment"} data-ar={"حجز موعد"}>
                      <i className="fa-regular fa-calendar" aria-hidden="true"></i> {"حجز موعد"}
                    </a>
                    <a href="#dpReviewsSection" className="btn btn-outline-light rounded-pill px-4 py-2" data-en={"Rate this doctor"} data-ar={"قيّم الدكتور"}>
                      <i className="fa-solid fa-star" aria-hidden="true"></i> {"قيّم الدكتور"}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="dp-content-section">
            <div className="container">
              <div className="row g-4">
                <div className="col-lg-7 d-flex flex-column gap-4">
                  <div className="dp-card">
                    <h3 className="dp-card-title" data-en={"About Doctor"} data-ar={"نبذة عن الطبيب"}>{"نبذة عن الطبيب"}</h3>
                    <p className="dp-bio text-muted mb-0" id="dpBio"></p>
                  </div>

                  <div className="dp-card">
                    <h3 className="dp-card-title" data-en={"Medical Services"} data-ar={"الخدمات الطبية"}>{"الخدمات الطبية"}</h3>
                    <div className="dp-services-list" id="dpServicesList"></div>
                  </div>

                  <div className="dp-card">
                    <div className="cw-card-head">
                      <h3 className="dp-card-title mb-0" data-en={"Patient Reviews"} data-ar={"تقييمات المرضى"}>{"تقييمات المرضى"}</h3>
                      <span className="cw-rating-summary" id="dpReviewsSummary"></span>
                    </div>
                    <div id="dpReviewsList" className="cw-review-list"></div>
                  </div>
                </div>

                <div className="col-lg-5">
                  <div className="dp-card dp-schedule-card">
                    <h3 className="dp-card-title" data-en={"Working Hours"} data-ar={"مواعيد العمل"}>{"مواعيد العمل"}</h3>
                    <div id="dpSchedule"></div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* التقييم والمراجعة: بدل فورم "أرسل رسالة" القديم */}
          <section className="dp-message-section" id="dpReviewsSection">
            <div className="container">
              <div className="row justify-content-center">
                <div className="col-lg-8">
                  <div className="dp-card dp-message-card cw-review-card">
                    <div className="text-center mb-4">
                      <h3 className="dp-card-title mb-2" data-en={"Rate your visit"} data-ar={"قيّم زيارتك"}>{"قيّم زيارتك"}</h3>
                      <p className="text-muted mb-0" data-en={"Pick stars from one to five and write a comment. Your rating appears on the doctor's profile and feeds the average shown above."} data-ar={"اختار من نجمة لخمس نجوم واكتب تعليقك. تقييمك بيظهر في بروفايل الدكتور ويدخل في المتوسط اللي فوق."}>{"اختار من نجمة لخمس نجوم واكتب تعليقك. تقييمك بيظهر في بروفايل الدكتور ويدخل في المتوسط اللي فوق."}</p>
                    </div>

                    <div id="dpReviewNotice"></div>

                    <form id="dpReviewForm" className="cw-form" noValidate={true}>
                      <div className="cw-field">
                        <span className="form-label fw-semibold" id="dpRatingLabel" data-en={"Your rating"} data-ar={"تقييمك"}>{"تقييمك"}</span>
                        <div className="cw-stars" role="radiogroup" aria-labelledby="dpRatingLabel" id="dpStarsInput">
                          {[5, 4, 3, 2, 1].map((n) => (
                            <React.Fragment key={n}>
                              <input className="cw-stars__input" type="radio" name="dpRating" id={`dpStar${n}`} value={n} />
                              <label className="cw-stars__label" htmlFor={`dpStar${n}`} title={String(n)}>
                                <i className="fa-solid fa-star" aria-hidden="true"></i>
                                <span className="visually-hidden">{n}</span>
                              </label>
                            </React.Fragment>
                          ))}
                        </div>
                        <small className="cw-field-error" id="dpRatingError" role="alert"></small>
                      </div>

                      <div className="cw-field">
                        <label className="form-label fw-semibold" htmlFor="dpReviewComment">
                          <span data-en={"Your comment"} data-ar={"تعليقك"}>{"تعليقك"}</span>
                          <span className="cw-req" aria-hidden="true">*</span>
                        </label>
                        <textarea id="dpReviewComment" className="form-control" rows={4} maxLength={500} placeholder={"اكتب تجربتك مع الدكتور (١٠ حروف على الأقل)"} data-en-placeholder={"Tell others about your visit (at least 10 characters)"} data-ar-placeholder={"اكتب تجربتك مع الدكتور (١٠ حروف على الأقل)"} aria-describedby="dpCommentError"></textarea>
                        <small className="form-text" data-en={"Up to 500 characters."} data-ar={"حتى ٥٠٠ حرف."}>{"حتى ٥٠٠ حرف."}</small>
                        <small className="cw-field-error" id="dpCommentError" role="alert"></small>
                      </div>

                      <button type="submit" className="btn btn-primary btn-lg w-100 cw-form-submit" id="dpReviewSubmit" data-en={"Send rating"} data-ar={"إرسال التقييم"}>{"إرسال التقييم"}</button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
