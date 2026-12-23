import React from 'react';

// الحجز للمرضى بس (والزائر بيتحول لتسجيل الدخول) — الدكتور والعيادة مايشوفوش أزرار الحجز
function canBook() {
  return window.CWAccess ? window.CWAccess.canBook() : true;
}

// صفحة الإشعارات: تذكيرات الحجز الحقيقية من السيرفر (قبل الموعد بيوم + قبله بساعة).
// المريض يقدر يحذف التذكير أو يأجّله أو يغيّر وقته، والتغيير بيتحفظ على السيرفر.
export const pageConfig = {
  "title": "العيادة الرقمية | الإشعارات",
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
      "src": "../JS/notifications.js",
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

export default function NotificationsPage() {
  return (
    <main className="container notification-page cw-notifications">
      <div className="top-bar cw-page-head">
        <div>
          <h1 className="cw-page-title">
            <i className="bi bi-bell" aria-hidden="true"></i>
            <span data-en={"Notifications"} data-ar={"الإشعارات"}>{"الإشعارات"}</span>
            <span className="cw-count-pill" id="notifCount" aria-live="polite"></span>
          </h1>
          <p className="cw-page-sub" data-en={"Booking reminders: one a day before your appointment and one an hour before. You can delete a reminder, postpone it, or change its time."} data-ar={"تذكيرات الحجز: واحد قبل الموعد بيوم وواحد قبله بساعة. تقدر تحذف التذكير أو تأجّله أو تغيّر وقته."}>
            {"تذكيرات الحجز: واحد قبل الموعد بيوم وواحد قبله بساعة. تقدر تحذف التذكير أو تأجّله أو تغيّر وقته."}
          </p>
        </div>
        {canBook() && (
          <a className="btn btn-primary btn-sm" href="booking.html" data-en={"Book an appointment"} data-ar={"احجز موعد"}>
            <i className="bi bi-calendar-plus" aria-hidden="true"></i> {"احجز موعد"}
          </a>
        )}
      </div>

      {/* رسالة عامة (خطأ في التحميل أو في إجراء) */}
      <div id="notifAlert" className="d-none" role="alert" aria-live="polite"></div>

      {/* محتاج تسجيل دخول */}
      <div id="notifLogin" className="cw-empty d-none">
        <i className="bi bi-lock d-block mb-2" aria-hidden="true"></i>
        <strong className="d-block mb-1" data-en={"Sign in to see your reminders"} data-ar={"سجّل الدخول عشان تشوف تذكيراتك"}>
          {"سجّل الدخول عشان تشوف تذكيراتك"}
        </strong>
        <span data-en={"Booking reminders appear here once you sign in."} data-ar={"تذكيرات الحجز بتظهر هنا بعد تسجيل الدخول."}>
          {"تذكيرات الحجز بتظهر هنا بعد تسجيل الدخول."}
        </span>
        <div className="mt-3">
          <a className="btn btn-primary btn-sm" href="login.html" data-en={"Sign in"} data-ar={"تسجيل الدخول"}>{"تسجيل الدخول"}</a>
        </div>
      </div>

      {/* حالة فاضية */}
      <div id="notificationsEmpty" className="cw-empty d-none">
        <i className="bi bi-bell-slash d-block mb-2" aria-hidden="true"></i>
        <strong className="d-block mb-1" data-en={"No reminders right now"} data-ar={"مفيش تذكيرات دلوقتي"}>
          {"مفيش تذكيرات دلوقتي"}
        </strong>
        <span data-en={"When you book an appointment, two reminders are created for it."} data-ar={"أول ما تحجز موعد، بيتعملّه تذكيرين تلقائيًا."}>
          {"أول ما تحجز موعد، بيتعملّه تذكيرين تلقائيًا."}
        </span>
        <div className="mt-3">
          {canBook() && (<a className="btn btn-primary btn-sm" href="booking.html" data-en={"Book an appointment"} data-ar={"احجز موعد"}>{"احجز موعد"}</a>)}
        </div>
      </div>

      {/* جاري التحميل */}
      <div id="notificationsLoading" className="cw-empty">
        <i className="bi bi-hourglass-split d-block mb-2" aria-hidden="true"></i>
        <span data-en={"Loading your reminders..."} data-ar={"جاري تحميل تذكيراتك..."}>{"جاري تحميل تذكيراتك..."}</span>
      </div>

      {/* التذكيرات */}
      <div id="notificationsList" className="cw-reminder-list" aria-live="polite"></div>
    </main>
  );
}
