import React from 'react';

export const pageConfig = {
  "title": "العيادة الرقمية | الشروط والأحكام",
  "bodyClass": "",
  "language": "ar",
  "direction": "rtl",
  "styles": [
    "https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css",
    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css",
    "../CSS/style.css"
  ],
  "inlineStyles": [
    "\n        /* Hero */\n        .tc-hero {\n            background: linear-gradient(135deg, var(--dark-teal) 0%, var(--primary-teal) 60%, var(--light-teal) 100%);\n            padding: 64px 0 48px;\n            text-align: center;\n            position: relative;\n            overflow: hidden;\n        }\n\n        .tc-hero::before {\n            content: \"\";\n            position: absolute;\n            inset: 0;\n            background: radial-gradient(circle at 20% 50%, rgba(255, 255, 255, 0.08), transparent 55%),\n                radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.06), transparent 45%);\n            pointer-events: none;\n        }\n\n        .tc-hero h1 {\n            color: #fff;\n            font-weight: 800;\n            font-size: clamp(1.8rem, 4vw, 2.6rem);\n            margin-bottom: 10px;\n            position: relative;\n        }\n\n        .tc-hero p {\n            color: rgba(255, 255, 255, 0.85);\n            font-size: 1.05rem;\n            position: relative;\n        }\n\n        .tc-hero-icon {\n            width: 68px;\n            height: 68px;\n            background: rgba(255, 255, 255, 0.18);\n            border-radius: 50%;\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            margin: 0 auto 20px;\n            font-size: 1.7rem;\n            color: #fff;\n            backdrop-filter: blur(6px);\n            position: relative;\n        }\n\n        /* Section */\n        .tc-section {\n            background: var(--teal-white);\n            padding: 56px 0 48px;\n        }\n\n        /* Cards */\n        .tc-card {\n            background: #fff;\n            border-radius: 18px;\n            box-shadow: 0 8px 28px rgba(8, 127, 121, 0.09);\n            padding: 28px;\n            height: 100%;\n            transition: transform 0.3s ease, box-shadow 0.3s ease;\n            border: none;\n            position: relative;\n            overflow: hidden;\n        }\n\n        .tc-card::before {\n            content: \"\";\n            position: absolute;\n            top: 0;\n            width: 5px;\n            height: 100%;\n        }\n\n        html[dir=\"rtl\"] .tc-card::before {\n            right: 0;\n            border-radius: 0 18px 18px 0;\n        }\n\n        html[dir=\"ltr\"] .tc-card::before {\n            left: 0;\n            border-radius: 18px 0 0 18px;\n        }\n\n        .tc-card:hover {\n            transform: translateY(-6px);\n            box-shadow: 0 18px 40px rgba(8, 127, 121, 0.16);\n        }\n\n        .tc-card--teal::before {\n            background: var(--primary-teal);\n        }\n\n        .tc-card--red::before {\n            background: #e05c6a;\n        }\n\n        .tc-card--yellow::before {\n            background: #f0a500;\n        }\n\n        .tc-card--mint::before {\n            background: #28a745;\n        }\n\n        .tc-card--gray::before {\n            background: #6c757d;\n        }\n\n        /* Icon wrap */\n        .tc-icon-wrap {\n            width: 48px;\n            height: 48px;\n            border-radius: 12px;\n            display: flex;\n            align-items: center;\n            justify-content: center;\n            font-size: 1.25rem;\n            margin-bottom: 16px;\n        }\n\n        .tc-icon--teal {\n            background: var(--extra-light-teal);\n            color: var(--dark-teal);\n        }\n\n        .tc-icon--red {\n            background: #ffd6d6;\n            color: #c0392b;\n        }\n\n        .tc-icon--yellow {\n            background: #fff3cd;\n            color: #856404;\n        }\n\n        .tc-icon--mint {\n            background: #d4edda;\n            color: #155724;\n        }\n\n        .tc-icon--gray {\n            background: #e9ecef;\n            color: #495057;\n        }\n\n        .tc-card h6 {\n            font-weight: 700;\n            font-size: 1rem;\n            color: var(--dark-teal);\n            margin-bottom: 10px;\n        }\n\n        .tc-card p {\n            color: #4b6b72;\n            font-size: 0.92rem;\n            line-height: 1.75;\n            margin: 0;\n        }\n\n        .tc-card strong {\n            color: var(--primary-teal);\n        }\n\n        /* Agree section */\n        .tc-agree-wrap {\n            background: linear-gradient(135deg, var(--primary-teal), var(--light-teal));\n            padding: 48px 0;\n            text-align: center;\n        }\n\n        .tc-agree-wrap p {\n            color: rgba(255, 255, 255, 0.88);\n            margin-bottom: 20px;\n            font-size: 1rem;\n        }\n\n        .btn-agree {\n            background: #fff;\n            color: var(--primary-teal);\n            border: none;\n            padding: 12px 40px;\n            border-radius: 50px;\n            font-weight: 700;\n            font-size: 1rem;\n            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);\n            transition: all 0.3s ease;\n            cursor: pointer;\n        }\n\n        .btn-agree:hover {\n            background: var(--dark-teal);\n            color: #fff;\n            transform: translateY(-2px);\n            box-shadow: 0 10px 28px rgba(0, 0, 0, 0.18);\n        }\n\n        /* Dark mode */\n        .dark .tc-section {\n            background: #0b1414;\n        }\n\n        .dark .tc-card {\n            background: #15302f;\n            box-shadow: 0 8px 28px rgba(0, 0, 0, 0.3);\n        }\n\n        .dark .tc-card h6 {\n            color: var(--light-teal);\n        }\n\n        .dark .tc-card p {\n            color: #9eb8bf;\n        }\n\n        .dark .tc-icon--teal {\n            background: rgba(101, 197, 183, 0.15);\n        }\n\n        .dark .tc-icon--red {\n            background: rgba(224, 92, 106, 0.15);\n        }\n\n        .dark .tc-icon--yellow {\n            background: rgba(240, 165, 0, 0.15);\n        }\n\n        .dark .tc-icon--mint {\n            background: rgba(40, 167, 69, 0.15);\n        }\n\n        .dark .tc-icon--gray {\n            background: rgba(108, 117, 125, 0.15);\n        }\n    "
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
      "src": "../JS/navbar.js",
      "attributes": {},
      "content": null
    }
  ]
};

export default function TermsAndConditionsPage() {
  return (
    <>
      {"\n\n    "}
      
      {"\n    "}
      
      {"\n\n    "}
      
      {"\n    "}
      
      {"\n    "}
      
      {"\n    "}
      <div className={"tc-hero"}>{"\n        "}<div className={"tc-hero-icon"}>{"\n            "}<i className={"fa-solid fa-file-shield"}></i>{"\n        "}</div>{"\n        "}<h1 data-en={"Terms & Conditions"} data-ar={"الشروط والأحكام"}>{"الشروط والأحكام"}</h1>{"\n        "}<p data-en={"Please read the following terms carefully before using our services."} data-ar={"يرجى قراءة الشروط التالية بعناية قبل استخدام خدماتنا."}>{"يرجى قراءة الشروط التالية بعناية قبل استخدام\n            خدماتنا."}</p>{"\n    "}</div>
      {"\n\n    "}
      
      {"\n    "}
      <section className={"tc-section"}>{"\n        "}<div className={"container"}>{"\n            "}<div className={"row g-4"}>{"\n\n                "}<div className={"col-12 col-md-6 col-lg-4"}>{"\n                    "}<div className={"tc-card tc-card--teal"}>{"\n                        "}<div className={"tc-icon-wrap tc-icon--teal"}>{"\n                            "}<i className={"fa-regular fa-calendar-check"}></i>{"\n                        "}</div>{"\n                        "}<h6 data-en={"Appointment Modification"} data-ar={"تعديل المواعيد"}>{"تعديل المواعيد"}</h6>{"\n                        "}<p data-en={"To change an appointment, cancel the booking from \"My bookings\" and book a new slot."} data-ar={"لتغيير الموعد، الغي الحجز من صفحة \"حجوزاتي\" واحجز ميعاد جديد."}>{"\n                            لتغيير الموعد، الغي الحجز من صفحة \"حجوزاتي\" واحجز ميعاد جديد.\n                        "}</p>{"\n                    "}</div>{"\n                "}</div>{"\n\n                "}<div className={"col-12 col-md-6 col-lg-4"}>{"\n                    "}<div className={"tc-card tc-card--red"}>{"\n                        "}<div className={"tc-icon-wrap tc-icon--red"}>{"\n                            "}<i className={"fa-solid fa-ban"}></i>{"\n                        "}</div>{"\n                        "}<h6 data-en={"Cancellation Policy"} data-ar={"سياسة الإلغاء"}>{"سياسة الإلغاء"}</h6>{"\n                        "}<p data-en={"A 20% administrative fee will be deducted upon cancellation of any confirmed appointment."} data-ar={"سيتم خصم رسوم إدارية بنسبة 20% عند إلغاء أي موعد مؤكد."}>{"\n                            سيتم خصم رسوم إدارية بنسبة "}<strong><bdi>{"20%"}</bdi></strong>{" عند إلغاء أي موعد مؤكد.\n                        "}</p>{"\n                    "}</div>{"\n                "}</div>{"\n\n                "}<div className={"col-12 col-md-6 col-lg-4"}>{"\n                    "}<div className={"tc-card tc-card--yellow"}>{"\n                        "}<div className={"tc-icon-wrap tc-icon--yellow"}>{"\n                            "}<i className={"fa-solid fa-qrcode"}></i>{"\n                        "}</div>{"\n                        "}<h6 data-en={"Booking code and QR"} data-ar={"كود الحجز وQR"}>{"كود الحجز وQR"}</h6>{"\n                        "}<p data-en={"Every booking has a code and a QR. The provider records your attendance with that code."} data-ar={"كل حجز ليه كود وQR، والجهة بتسجّل حضورك بالكود."}>{"\n                            كل حجز ليه كود وQR، والجهة بتسجّل حضورك بالكود.\n                        "}</p>{"\n                    "}</div>{"\n                "}</div>{"\n\n                "}<div className={"col-12 col-md-6"}>{"\n                    "}<div className={"tc-card tc-card--mint"}>{"\n                        "}<div className={"tc-icon-wrap tc-icon--mint"}>{"\n                            "}<i className={"fa-solid fa-user-check"}></i>{"\n                        "}</div>{"\n                        "}<h6 data-en={"User Responsibility"} data-ar={"مسؤولية المستخدم"}>{"مسؤولية المستخدم"}</h6>{"\n                        "}<p data-en={"Users must provide accurate personal and booking information. False data may result in cancellation without refund."} data-ar={"يجب على المستخدم تقديم معلومات شخصية وبيانات حجز دقيقة. البيانات الخاطئة قد تؤدي إلى إلغاء الحجز دون استرداد."}>{"\n                            يجب على المستخدم تقديم معلومات شخصية وبيانات حجز دقيقة. البيانات الخاطئة قد تؤدي إلى إلغاء\n                            الحجز دون استرداد.\n                        "}</p>{"\n                    "}</div>{"\n                "}</div>{"\n\n                "}<div className={"col-12 col-md-6"}>{"\n                    "}<div className={"tc-card tc-card--gray"}>{"\n                        "}<div className={"tc-icon-wrap tc-icon--gray"}>{"\n                            "}<i className={"fa-solid fa-shield-halved"}></i>{"\n                        "}</div>{"\n                        "}<h6 data-en={"Medical Center Rights"} data-ar={"حقوق المركز الطبي"}>{"حقوق المركز الطبي"}</h6>{"\n                        "}<p data-en={"The medical center reserves the right to update these terms at any time without prior notice."} data-ar={"يحق للمركز الطبي تحديث هذه الشروط في أي وقت دون إشعار مسبق."}>{"\n                            يحق للمركز الطبي تحديث هذه الشروط في أي وقت دون إشعار مسبق.\n                        "}</p>{"\n                    "}</div>{"\n                "}</div>{"\n\n            "}</div>{"\n        "}</div>{"\n    "}</section>
      {"\n\n    "}
      
      {"\n    "}
      <div className={"tc-agree-wrap"}>{"\n        "}<p data-en={"By clicking 'I Agree', you confirm that you have read and accepted all the terms above."} data-ar={"بالنقر على أوافق، فإنك تؤكد أنك قرأت وقبلت جميع الشروط المذكورة أعلاه."}>{"\n            بالنقر على \"أوافق\"، فإنك تؤكد أنك قرأت وقبلت جميع الشروط المذكورة أعلاه.\n        "}</p>{"\n        "}<button className={"btn-agree"} onClick={() => { window.acceptTerms() }} data-en={"I Agree"} data-ar={"أوافق"}>{"أوافق"}</button>{"\n    "}</div>
      {"\n\n    "}
      
      {"\n    "}
      
      {"\n\n    "}
      {"\n    "}
      {"\n    "}
      {"\n\n"}
    </>
  );
}
