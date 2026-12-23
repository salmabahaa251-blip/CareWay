import React from 'react';

// صفحة العيادة: clinic-profile?id=<clinicId>
// الاستايل كله من ../CSS/style.css (dp-hero / dp-card + كارد موحّد من JS/cards.js + الدارك مود)
export const pageConfig = {
  "title": "العيادة | العيادة الرقمية",
  "bodyClass": "",
  "language": "ar",
  "direction": "rtl",
  "styles": [
    "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css",
    "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css",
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
      "src": "../JS/cards.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/clinic-profile.js",
      "attributes": {},
      "content": null
    }
  ]
};

export default function clinicProfilePage() {
  return (
    <>
      <main>
        <div id="cpLoading" className="container py-5 text-center text-muted" data-en={"Loading..."} data-ar={"جاري التحميل..."}>{"جاري التحميل..."}</div>

        <div id="cpNotFound" className="container dp-not-found d-none">
          <div className="cw-alert cw-alert--warning" role="alert">
            <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
            <div>
              <span data-en={"This provider page was not found."} data-ar={"العيادة غير موجودة."}>{"العيادة غير موجودة."}</span>{" "}
              <a href="index.html" className="alert-link" data-en={"Back to home"} data-ar={"الرجوع للرئيسية"}>{"الرجوع للرئيسية"}</a>
            </div>
          </div>
        </div>

        <div id="cpContent" className="d-none">

          {/* بيانات العيادة */}
          <section className="dp-hero">
            <div className="container">
              <div className="row align-items-center g-4">
                <div className="col-lg-4 text-center">
                  <div className="dp-hero-image-wrap">
                    <img id="cpImage" className="dp-hero-image" alt="" />
                  </div>
                </div>
                <div className="col-lg-8 text-center text-lg-start">
                  <span className="dp-clinic-badge" id="cpTypeBadge"><i className="bi bi-hospital"></i> <span id="cpTypeText">عيادة</span></span>
                  <h1 className="dp-hero-name" id="cpName"></h1>
                  <p className="dp-hero-spec" id="cpSpecialization"></p>
                  <div id="cpRating" className="dp-hero-rating mb-2"></div>
                  <p className="mb-1"><i className="bi bi-geo-alt"></i> <span id="cpAddress"></span></p>
                  <p className="mb-1"><i className="bi bi-telephone"></i> <bdi id="cpPhone"></bdi></p>
                  <p className="mb-2 d-none" id="cpMapsWrap">
                    <i className="bi bi-map"></i>{' '}
                    <a id="cpMapsLink" href="#" target="_blank" rel="noopener noreferrer">افتح الموقع على خرائط جوجل</a>
                  </p>
                  <div id="cpBookWrap" className="mt-3 d-none">
                    <a id="cpBookBtn" className="btn btn-primary btn-lg rounded-3 px-4" href="booking.html">
                      <i className="bi bi-calendar-check"></i> احجز موعد
                    </a>
                  </div>
                  <p id="cpBookBlocked" className="small text-muted mt-2 mb-0 d-none"></p>
                </div>
              </div>
            </div>
          </section>

          {/* أطباء العيادة */}
          <section className="dp-content-section">
            <div className="container">
              <div className="dp-card">
                <h2 className="dp-card-title">أطباء العيادة</h2>
                <div id="cpDoctors" className="row g-4 dc-grid"></div>
                <p id="cpNoDoctors" className="text-muted mb-0 d-none">لا يوجد أطباء في هذه العيادة بعد.</p>
              </div>
            </div>
          </section>

          {/* الصيدلية والمعمل اللي العيادة ضافتهم */}
          <section className="dp-content-section d-none" id="cpLinkedSection">
            <div className="container">
              <div className="dp-card">
                <h2 className="dp-card-title">صيدلية ومعمل مرتبطين بالعيادة</h2>
                <p className="text-muted">العيادة بتضيف الصيدلية والمعمل اللي بتتعامل معاهم، بمكانهم وتواصلهم.</p>
                <div id="cpLinked" className="row g-4"></div>
              </div>
            </div>
          </section>

          {/* تقييم ومراجعة الجهة: بدل فورم "كلّم العيادة" القديم */}
          <section className="dp-content-section" id="cpReviewsSection">
            <div className="container">
              <div className="dp-card">
                <div className="cw-card-head">
                  <h2 className="dp-card-title mb-0">تقييمات المرضى</h2>
                  <span className="cw-rating-summary" id="cpReviewsSummary"></span>
                </div>
                <div id="cpReviewsList" className="cw-review-list">
                  <p className="text-muted mb-0">جاري تحميل التقييمات...</p>
                </div>
              </div>
            </div>
          </section>

          <section className="dp-message-section" id="cpRateSection">
            <div className="container">
              <div className="row justify-content-center">
                <div className="col-lg-8">
                  <div className="dp-card dp-message-card cw-review-card">
                    <div className="text-center mb-4">
                      <h2 className="dp-card-title mb-2">قيّم زيارتك</h2>
                      <p className="text-muted mb-0">اختار من نجمة لخمس نجوم واكتب تعليقك. تقييمك بيظهر هنا وفي كارت الجهة، ويدخل في متوسط التقييم.</p>
                    </div>

                    <div id="cpReviewNotice"></div>

                    <form id="cpReviewForm" className="cw-form" noValidate>
                      <div className="cw-field">
                        <span className="form-label fw-semibold" id="cpRatingLabel">تقييمك</span>
                        <div className="cw-stars" role="radiogroup" aria-labelledby="cpRatingLabel">
                          <input className="cw-stars__input" type="radio" name="cpRating" id="cpStar5" value="5" />
                          <label className="cw-stars__label" htmlFor="cpStar5"><i className="fa-solid fa-star" aria-hidden="true"></i><span className="visually-hidden">5</span></label>
                          <input className="cw-stars__input" type="radio" name="cpRating" id="cpStar4" value="4" />
                          <label className="cw-stars__label" htmlFor="cpStar4"><i className="fa-solid fa-star" aria-hidden="true"></i><span className="visually-hidden">4</span></label>
                          <input className="cw-stars__input" type="radio" name="cpRating" id="cpStar3" value="3" />
                          <label className="cw-stars__label" htmlFor="cpStar3"><i className="fa-solid fa-star" aria-hidden="true"></i><span className="visually-hidden">3</span></label>
                          <input className="cw-stars__input" type="radio" name="cpRating" id="cpStar2" value="2" />
                          <label className="cw-stars__label" htmlFor="cpStar2"><i className="fa-solid fa-star" aria-hidden="true"></i><span className="visually-hidden">2</span></label>
                          <input className="cw-stars__input" type="radio" name="cpRating" id="cpStar1" value="1" />
                          <label className="cw-stars__label" htmlFor="cpStar1"><i className="fa-solid fa-star" aria-hidden="true"></i><span className="visually-hidden">1</span></label>
                        </div>
                        <small className="cw-field-error" id="cpRatingError" role="alert"></small>
                      </div>

                      <div className="cw-field">
                        <label className="form-label fw-semibold" htmlFor="cpReviewComment">
                          تعليقك <span className="cw-req" aria-hidden="true">*</span>
                        </label>
                        <textarea id="cpReviewComment" className="form-control" rows={4} maxLength={500} placeholder="اكتب تجربتك مع الجهة (١٠ حروف على الأقل)" data-en-placeholder="Tell others about your visit (at least 10 characters)" data-ar-placeholder="اكتب تجربتك مع الجهة (١٠ حروف على الأقل)" aria-describedby="cpCommentError"></textarea>
                        <small className="form-text">حتى ٥٠٠ حرف.</small>
                        <small className="cw-field-error" id="cpCommentError" role="alert"></small>
                      </div>

                      <button type="submit" className="btn btn-primary btn-lg w-100 cw-form-submit" id="cpReviewSubmit">إرسال التقييم</button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* طلب الانضمام كدكتور — لحسابات الدكاتره بس */}
          <section className="dp-message-section" id="cpApplySection">
            <div className="container">
              <div className="dp-card dp-message-card">
                <h2 className="dp-card-title" data-en={"Join this clinic as a doctor"} data-ar={"انضم لهذه العيادة كطبيب"}>{"انضم لهذه العيادة كطبيب"}</h2>
                <p className="text-muted" data-en={"Doctor accounts can ask to join a clinic. The clinic reviews your request and, if it accepts, you move to this clinic with its specialty."} data-ar={"حسابات الدكاتره بس هي اللي تقدر تطلب الانضمام لعيادة. العيادة تراجع طلبك، ولو وافقت بتنتقل للعيادة دي بتخصصها."}>{"حسابات الدكاتره بس هي اللي تقدر تطلب الانضمام لعيادة. العيادة تراجع طلبك، ولو وافقت بتنتقل للعيادة دي بتخصصها."}</p>
                <p className="cw-apply-spec" id="cpApplySpec"></p>

                <div id="cpApplyState"></div>

                <form id="cpApplyForm" className="d-none" noValidate>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold" htmlFor="dTitle" data-en={"Job title"} data-ar={"المسمى الوظيفي"}>{"المسمى الوظيفي"}</label>
                      <input className="form-control form-control-lg rounded-3" id="dTitle" placeholder="مثال: أخصائي / استشاري" data-en-placeholder="e.g. Specialist / Consultant" data-ar-placeholder="مثال: أخصائي / استشاري" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label fw-semibold" htmlFor="dExp" data-en={"Years of experience"} data-ar={"سنوات الخبرة"}>{"سنوات الخبرة"}</label>
                      <input type="number" min={0} defaultValue="1" className="form-control form-control-lg rounded-3" id="dExp" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label fw-semibold" htmlFor="dLicense" data-en={"License number"} data-ar={"رقم رخصة المزاولة"}>{"رقم رخصة المزاولة"}</label>
                      <input className="form-control form-control-lg rounded-3" id="dLicense" />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label fw-semibold" htmlFor="dPhone" data-en={"Phone number"} data-ar={"رقم الهاتف"}>{"رقم الهاتف"}</label>
                      <input type="tel" className="form-control form-control-lg rounded-3" id="dPhone" />
                    </div>
                    <div className="col-12">
                      <label className="form-label fw-semibold" htmlFor="dBio" data-en={"About you"} data-ar={"نبذة عنك"}>{"نبذة عنك"}</label>
                      <textarea className="form-control rounded-3" id="dBio" rows={3} maxLength={1000}></textarea>
                    </div>
                    <div className="col-12">
                      <label className="form-label fw-semibold" htmlFor="dCerts" data-en={"Certificates (images or PDF, up to 5 files, 5 MB each)"} data-ar={"الشهادات (صور أو PDF، حتى 5 ملفات، كل ملف حتى 5 ميجا)"}>{"الشهادات (صور أو PDF، حتى 5 ملفات، كل ملف حتى 5 ميجا)"}</label>
                      <input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" className="form-control form-control-lg rounded-3" id="dCerts" />
                      <small className="text-muted" id="dCertsList"></small>
                    </div>
                  </div>
                  <div id="cpApplyMsg" className="mt-3"></div>
                  <button type="submit" id="cpApplyBtn" className="btn btn-primary btn-lg rounded-3 mt-3 px-5" data-en={"Send request"} data-ar={"إرسال الطلب"}>{"إرسال الطلب"}</button>
                </form>
              </div>
            </div>
          </section>

        </div>
      </main>
    </>
  );
}