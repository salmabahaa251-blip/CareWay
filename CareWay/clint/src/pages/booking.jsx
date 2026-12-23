import React from 'react';

// صفحة الحجز: الحجز بقى بتاريخ + وقت (مش اسم يوم)، والسيرفر بيرفض أي ميعاد محجوز.
// الاستايل من ../CSS/style.css + src/design-system.css (النظام البصري الموحّد).
export const pageConfig = {
  "title": "العيادة الرقمية | الحجز",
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
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/api.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/theme.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/booking-qr.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/booking-links.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/booking.js",
      "attributes": {},
      "content": null
    },
    {
      "src": "../JS/main.js",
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

export default function bookingPage() {
  return (
    <main className="py-5 cw-page-booking cw-split">
      <div className="container d-none" id="bookingBlocked"></div>

      <div className="container">
        <div className="cw-split__grid">
          <div className="cw-form-card">

                <div className="cw-form-head">
                  <span className="cw-form-eyebrow">
                    <i className="bi bi-calendar2-plus" aria-hidden="true"></i>
                    <span data-en={"Book Appointment"} data-ar={"حجز موعد"}>{"حجز موعد"}</span>
                  </span>
                  <h1 className="cw-form-title" data-en={"Book your visit"} data-ar={"احجز زيارتك"}>{"احجز زيارتك"}</h1>
                  <p className="cw-form-sub" data-en={"Pick the clinic, the doctor and an exact date and time. The slot is reserved for you the moment you confirm."} data-ar={"اختار العيادة والدكتور والتاريخ والوقت بالظبط. الميعاد بيتحجز باسمك أول ما تأكد."}>{"اختار العيادة والدكتور والتاريخ والوقت بالظبط. الميعاد بيتحجز باسمك أول ما تأكد."}</p>
                </div>

                {/* رسالة عامة للفورم (تعارض الميعاد أو خطأ من السيرفر) */}
                <div id="bookingAlert" className="d-none" role="alert" aria-live="polite"></div>

                <form id="book-form" className="cw-form" noValidate={true}>

                  <fieldset className="cw-form-section">
                    <legend className="cw-form-legend" data-en={"Your details"} data-ar={"بياناتك"}>{"بياناتك"}</legend>

                    <div className="cw-field">
                      <label className="form-label fw-semibold" htmlFor="nam">
                        <span data-en={"Full name"} data-ar={"الاسم الكامل"}>{"الاسم الكامل"}</span>
                        <span className="cw-req" aria-hidden="true">*</span>
                      </label>
                      <input type="text" id="nam" name="name" autoComplete="name" className="form-control form-control-lg" placeholder={"أدخل اسمك"} data-en-placeholder={"Enter your name"} data-ar-placeholder={"أدخل اسمك"} aria-describedby="np" />
                      <small className="cw-field-error" id="np" role="alert"></small>
                    </div>

                    <div className="row g-3">
                      <div className="cw-field col-md-6">
                        <label className="form-label fw-semibold" htmlFor="em">
                          <span data-en={"Email address"} data-ar={"البريد الإلكتروني"}>{"البريد الإلكتروني"}</span>
                          <span className="cw-req" aria-hidden="true">*</span>
                        </label>
                        <input type="email" id="em" name="email" autoComplete="email" className="form-control form-control-lg" placeholder="name@example.com" dir="ltr" aria-describedby="ep" />
                        <small className="cw-field-error" id="ep" role="alert"></small>
                      </div>

                      <div className="cw-field col-md-6">
                        <label className="form-label fw-semibold" htmlFor="ph-n">
                          <span data-en={"Phone number"} data-ar={"رقم الهاتف"}>{"رقم الهاتف"}</span>
                          <span className="cw-req" aria-hidden="true">*</span>
                        </label>
                        <input type="tel" inputMode="tel" id="ph-n" name="phone" autoComplete="tel" className="form-control form-control-lg" placeholder={"أدخل رقم هاتفك"} data-en-placeholder={"Enter your phone"} data-ar-placeholder={"أدخل رقم هاتفك"} dir="ltr" aria-describedby="php" />
                        <small className="cw-field-error" id="php" role="alert"></small>
                      </div>
                    </div>

                    <div className="cw-field">
                      <label className="form-label fw-semibold" htmlFor="birth">
                        <span data-en={"Birth date"} data-ar={"تاريخ الميلاد"}>{"تاريخ الميلاد"}</span>
                        <span className="cw-req" aria-hidden="true">*</span>
                      </label>
                      <input type="date" id="birth" name="birth" className="form-control form-control-lg" aria-describedby="bip" />
                      <small className="form-text" data-en={"Day / month / year"} data-ar={"يوم / شهر / سنة"}>{"يوم / شهر / سنة"}</small>
                      <small className="cw-field-error" id="bip" role="alert"></small>
                    </div>
                  </fieldset>

                  <fieldset className="cw-form-section">
                    <legend className="cw-form-legend" data-en={"Provider and appointment"} data-ar={"الجهة والموعد"}>{"الجهة والموعد"}</legend>

                    <div className="cw-field" id="clinic-v">
                      <label className="form-label fw-semibold" htmlFor="select-clinic">
                        <span id="clinic-label" data-en={"Choose the clinic"} data-ar={"اختر العيادة"}>{"اختر العيادة"}</span>
                        <span className="cw-req" aria-hidden="true">*</span>
                      </label>
                      <select className="form-select form-select-lg" id="select-clinic" aria-describedby="cl">
                        <option value="select" data-en={"Select"} data-ar={"اختر"}>{"اختر"}</option>
                      </select>
                      <small className="cw-field-error" id="cl" role="alert"></small>
                    </div>

                    <div className="cw-field" id="doctor-v">
                      <label className="form-label fw-semibold" htmlFor="select-dr">
                        <span data-en={"Doctor"} data-ar={"الطبيب"}>{"الطبيب"}</span>
                        <span className="cw-req" aria-hidden="true">*</span>
                      </label>
                      <select className="form-select form-select-lg" id="select-dr" defaultValue={"اختر"} aria-describedby="seldr">
                        <option data-en={"Select"} data-ar={"اختر"}>{"اختر"}</option>
                      </select>
                      <small className="cw-field-error" id="seldr" role="alert"></small>
                    </div>

                    <div className="row g-3">
                      <div className="cw-field col-md-6">
                        <label className="form-label fw-semibold" htmlFor="appt-date">
                          <span data-en={"Appointment date"} data-ar={"تاريخ الموعد"}>{"تاريخ الموعد"}</span>
                          <span className="cw-req" aria-hidden="true">*</span>
                        </label>
                        <input type="date" id="appt-date" className="form-control form-control-lg" aria-describedby="date-error" />
                        <small className="cw-field-error" id="date-error" role="alert"></small>
                      </div>

                      <div className="cw-field col-md-6">
                        <label className="form-label fw-semibold" htmlFor="select-time">
                          <span data-en={"Appointment time"} data-ar={"وقت الموعد"}>{"وقت الموعد"}</span>
                          <span className="cw-req" aria-hidden="true">*</span>
                        </label>
                        <select className="form-select form-select-lg" id="select-time" aria-describedby="time-error">
                          <option value="" data-en="Pick the date first" data-ar="اختار التاريخ الأول">{"اختار التاريخ الأول"}</option>
                        </select>
                        <small className="form-text" id="slots-hint"></small>
                        <small className="cw-field-error" id="time-error" role="alert"></small>
                      </div>
                    </div>
                  </fieldset>

                  <fieldset className="cw-form-section">
                    <legend className="cw-form-legend" data-en={"Notes"} data-ar={"ملاحظات"}>{"ملاحظات"}</legend>
                    <div className="cw-field" id="note-v">
                      <label className="form-label fw-semibold" htmlFor="note">
                        <span data-en={"What do you want to be seen for?"} data-ar={"عايز تكشف على إيه؟"}>{"عايز تكشف على إيه؟"}</span>
                        <span className="cw-req" aria-hidden="true">*</span>
                      </label>
                      <textarea id="note" name="notes" rows={3} className="form-control" placeholder={"اكتب ملاحظاتك"} data-en-placeholder={"Write your notes"} data-ar-placeholder={"اكتب ملاحظاتك"} aria-describedby="nop"></textarea>
                      <small className="form-text" data-en={"At least 10 characters — this helps the doctor prepare."} data-ar={"١٠ حروف على الأقل — بتساعد الدكتور يستعد."}>{"١٠ حروف على الأقل — بتساعد الدكتور يستعد."}</small>
                      <small className="cw-field-error" id="nop" role="alert"></small>
                    </div>
                  </fieldset>

                  <button type="button" className="btn btn-primary btn-lg w-100 cw-form-submit" id="confirm-appointment-btn" data-en={"Confirm Appointment"} data-ar={"تأكيد الموعد"}>{"تأكيد الموعد"}</button>
                </form>

                <div id="bookingLinks" className="d-none mt-3"></div>
          </div>

          <aside className="cw-split__side cw-side-panel cw-side-panel--sticky">
            {/* ملخص الموعد قبل التأكيد */}
            <div className="cw-summary-card d-none" id="price-card">
              <h2 className="cw-summary-title" data-en={"Appointment summary"} data-ar={"ملخص الموعد"}>{"ملخص الموعد"}</h2>
              <div className="cw-summary-row"><span data-en={"Provider"} data-ar={"الجهة"}>{"الجهة"}</span><b id="summary-clinic">-</b></div>
              <div className="cw-summary-row"><span data-en={"Doctor"} data-ar={"الدكتور"}>{"الدكتور"}</span><b id="summary-doctor">-</b></div>
              <div className="cw-summary-row"><span data-en={"Date & time"} data-ar={"التاريخ والوقت"}>{"التاريخ والوقت"}</span><b id="summary-time">-</b></div>
              <div className="cw-summary-row cw-summary-row--price"><span data-en={"Fee"} data-ar={"سعر الكشف"}>{"سعر الكشف"}</span><b id="summary-price">-</b></div>
              <p className="cw-summary-note" data-en={"Payment is cash at the provider."} data-ar={"الدفع نقدًا في الجهة."}>{"الدفع نقدًا في الجهة."}</p>
            </div>

            <div className="cw-info-card">
              <h2 className="fw-bold mb-3" data-en={"Easy & fast booking"} data-ar={"حجز سهل وسريع"}>{"حجز سهل وسريع"}</h2>
              <ul className="cw-info-list">
                <li>
                  <i className="fa-solid fa-calendar-check" aria-hidden="true"></i>
                  <div>
                    <strong data-en={"One patient per slot"} data-ar={"ميعاد واحد لكل مريض"}>{"ميعاد واحد لكل مريض"}</strong>
                    <p data-en={"A time slot is reserved for one patient only, so two people can never hold the same appointment."} data-ar={"الميعاد بيتحجز لمريض واحد بس، فمستحيل اتنين ياخدوا نفس الميعاد."}>{"الميعاد بيتحجز لمريض واحد بس، فمستحيل اتنين ياخدوا نفس الميعاد."}</p>
                  </div>
                </li>
                <li>
                  <i className="fa-solid fa-bell" aria-hidden="true"></i>
                  <div>
                    <strong data-en={"Two reminders"} data-ar={"تذكيرين"}>{"تذكيرين"}</strong>
                    <p data-en={"You get a reminder a day before and an hour before, and you can delete, postpone or retime them."} data-ar={"هيوصلك تذكير قبل الموعد بيوم وقبله بساعة، وتقدر تحذفه أو تأجله أو تغيّر وقته."}>{"هيوصلك تذكير قبل الموعد بيوم وقبله بساعة، وتقدر تحذفه أو تأجله أو تغيّر وقته."}</p>
                  </div>
                </li>
                <li>
                  <i className="fa-solid fa-star" aria-hidden="true"></i>
                  <div>
                    <strong data-en={"Rate after your visit"} data-ar={"قيّم بعد الزيارة"}>{"قيّم بعد الزيارة"}</strong>
                    <p data-en={"Rate the doctor and the clinic with stars and a comment from their profile."} data-ar={"قيّم الدكتور والعيادة بالنجوم واكتب تعليق من صفحتهم."}>{"قيّم الدكتور والعيادة بالنجوم واكتب تعليق من صفحتهم."}</p>
                  </div>
                </li>
              </ul>
            </div>
          </aside>

          <div className="cw-split__full">
            <div className="mt-2">
              <div id="appcards" className="row"></div>
            </div>
          </div>
        </div>
      </div>

      {/* تأكيد الحجز */}
      <div className="modal fade" id="bookingConfirmModal" tabIndex={-1} aria-labelledby="bookingConfirmLabel" aria-hidden="true">
        <div className="modal-dialog modal-dialog-scrollable modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg">
            <div className="modal-header border-0">
              <h5 className="modal-title" id="bookingConfirmLabel" data-en={"Confirm Your Booking"} data-ar={"تأكيد حجزك"}>{"تأكيد حجزك"}</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label={"إغلاق"}></button>
            </div>
            <div className="modal-body">
              <div className="booking-details">
                <div className="detail-item mb-3">
                  <strong data-en={"Provider:"} data-ar={"الجهة:"}>{"الجهة:"}</strong>
                  <p id="confirm-specialty" className="mb-0">{"-"}</p>
                </div>
                <div className="detail-item mb-3">
                  <strong data-en={"Doctor:"} data-ar={"الدكتور:"}>{"الدكتور:"}</strong>
                  <p id="confirm-doctor" className="mb-0">{"-"}</p>
                </div>
                <div className="detail-item mb-3">
                  <strong data-en={"Date & Time:"} data-ar={"التاريخ والوقت:"}>{"التاريخ والوقت:"}</strong>
                  <p id="confirm-datetime" className="mb-0">{"-"}</p>
                </div>
                <hr />
                <div className="detail-item mb-3">
                  <strong data-en={"Price:"} data-ar={"السعر:"}>{"السعر:"}</strong>
                  <p id="confirm-price" className="mb-0 fw-bold">{"-"}</p>
                </div>
              </div>
            </div>
            <div className="modal-footer border-0">
              <button type="button" className="btn btn-outline-secondary" data-bs-dismiss="modal" data-en={"Cancel"} data-ar={"إلغاء"}>{"إلغاء"}</button>
              <button type="button" className="btn btn-primary" id="confirmBookingBtn" data-en={"Proceed to Payment"} data-ar={"المتابعة للدفع"}>{"المتابعة للدفع"}</button>
            </div>
          </div>
        </div>
      </div>

      {/* الدفع نقدًا في الجهة */}
      <div className="modal fade" id="paymodal" tabIndex={-1} aria-labelledby="paymodalLabel" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="paymodalLabel" data-en={"Confirm the booking"} data-ar={"تأكيد الحجز"}>{"تأكيد الحجز"}</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label={"إغلاق"}></button>
            </div>
            <form id="paymentForm">
              <div className="modal-body">
                <p className="mb-2" data-en={"Payment is cash at the provider. No card details are needed here."} data-ar={"الدفع نقدًا في الجهة. مفيش بيانات بطاقة مطلوبة هنا."}>{"الدفع نقدًا في الجهة. مفيش بيانات بطاقة مطلوبة هنا."}</p>
                <p className="text-muted small mb-0" data-en={"The amount shown is the consultation fee on the doctor page."} data-ar={"المبلغ اللي ظاهر هو سعر الكشف الموجود في صفحة الدكتور."}>{"المبلغ اللي ظاهر هو سعر الكشف الموجود في صفحة الدكتور."}</p>
                <div id="payError" className="d-none mt-3" role="alert"></div>
              </div>
              <div className="d-flex p-3 justify-content-between">
                <button type="button" className="btn btn-outline-secondary" data-bs-dismiss="modal" data-en={"Cancel"} data-ar={"إلغاء"}>{"إلغاء"}</button>
                <button type="submit" className="btn btn-primary" data-en={"Confirm booking"} data-ar={"تأكيد الحجز"}>{"تأكيد الحجز"}</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* نجاح الحجز */}
      <div className="modal fade" id="bookingSuccessModal" tabIndex={-1} aria-labelledby="bookingSuccessLabel" aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg booking-success-modal">
            <div className="modal-body text-center text-white p-4 p-md-5">
              <div className="success-checkmark mb-3">
                <i className="fa-solid fa-check text-white" style={{ fontSize: "2rem" }}></i>
              </div>
              <h4 className="fw-bold mb-2" id="bookingSuccessLabel" data-en={"Booking Successful!"} data-ar={"تم الحجز بنجاح!"}>{"تم الحجز بنجاح!"}</h4>
              <p className="mb-2 opacity-90" data-en={"Your appointment is confirmed and saved to your account."} data-ar={"تم تأكيد موعدك وحفظه في حسابك."}>{"تم تأكيد موعدك وحفظه في حسابك."}</p>
              <p className="mb-4 opacity-90" id="successReminders" data-en={"We'll remind you a day before and an hour before."} data-ar={"هنفكّرك قبل الموعد بيوم وقبله بساعة."}>{"هنفكّرك قبل الموعد بيوم وقبله بساعة."}</p>
              <div className="booking-success-actions">
                <button type="button" id="goToHomeBtn" className="btn btn-outline-light fw-semibold" data-en={"Back to Home"} data-ar={"العودة للرئيسية"}>{"العودة للرئيسية"}</button>
                <button type="button" id="goToProfileBtn" className="btn btn-light fw-semibold" data-en={"View Booking in Profile"} data-ar={"عرض الحجز في الملف الشخصي"}>{"عرض الحجز في الملف الشخصي"}</button>
              </div>
              <div id="bookingLinksSuccess" className="d-none mt-3 text-start"></div>
            </div>
          </div>
        </div>
      </div>

      {/* متابعة */}
      <div className="modal fade" id="followUpModal" tabIndex={-1} aria-labelledby="followUpLabel" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg">
            <div className="modal-header border-0">
              <h5 className="modal-title" id="followUpLabel" data-en={"Schedule Follow-up"} data-ar={"جدول المتابعة"}>{"جدول المتابعة"}</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label={"إغلاق"}></button>
            </div>
            <div className="modal-body">
              <p data-en={"Would you like to schedule a follow-up appointment?"} data-ar={"هل تود جدولة موعد متابعة؟"}>{"هل تود جدولة موعد متابعة؟"}</p>
              <small className="text-muted" data-en={"A follow-up appointment is free and helps monitor your progress."} data-ar={"موعد المتابعة مجاني ويساعد على متابعة تقدمك."}>{"موعد المتابعة مجاني ويساعد على متابعة تقدمك."}</small>
            </div>
            <div className="modal-footer border-0">
              <button type="button" className="btn btn-outline-secondary" data-bs-dismiss="modal" data-en={"Not Now"} data-ar={"ليس الآن"}>{"ليس الآن"}</button>
              <button type="button" className="btn btn-primary" id="scheduleFollowUpBtn" data-en={"Schedule Follow-up"} data-ar={"جدول المتابعة"}>{"جدول المتابعة"}</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
