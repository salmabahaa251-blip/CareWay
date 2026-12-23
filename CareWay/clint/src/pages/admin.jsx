import React from 'react';

const adminCss = `
.ad-stat { border-radius: 14px; padding: 18px; background: #fff; box-shadow: 0 2px 10px rgba(0,0,0,.08); height: 100%; }
.ad-stat__n { font-size: 2rem; font-weight: 800; color: var(--primary-teal); line-height: 1.1; }
.ad-stat__l { color: #5b7276; font-size: .9rem; }
body.dark .ad-stat { background: #112221; }
body.dark .ad-stat__l { color: #b8dad8; }
.ad-tabs .nav-link { color: var(--primary-teal); border: 1px solid var(--primary-teal); }
.ad-tabs .nav-link.active,
.ad-tabs .nav-link.active:hover,
.ad-tabs .nav-link.active:focus { background: var(--primary-teal); color: #fff !important; }
.ad-table th { white-space: nowrap; }
.ad-avatar { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; background: #bde4e9; }
.ad-cats .btn { white-space: nowrap; }
.ad-mono { direction: ltr; unicode-bidi: embed; }
/* style.css فيها قاعدة عامة span { color: #89dcd8 } — بنرجّع لون النص العادي جوه اللوحة */
#adminGate .ad-mono, #adminApp .ad-mono, #userModal .ad-mono { color: inherit; }
#adminGate code { color: #7a1c22; background: rgba(255,255,255,.55); padding: 0 .25rem; border-radius: .25rem; }
/* design-system.css بيلوّن أي زرار outline بالتيل، فزراير الحذف والإيقاف كانت بتبان زي الزراير العادية.
   هنا بنرجّع لونها الصح جوه اللوحة بس. */
#adminApp .btn-outline-danger, #userModal .btn-outline-danger { background-color: transparent !important; color: #dc3545 !important; border: 1px solid #dc3545 !important; }
#adminApp .btn-outline-danger:hover, #userModal .btn-outline-danger:hover { background-color: #dc3545 !important; color: #fff !important; }
#adminApp .btn-outline-warning, #userModal .btn-outline-warning { background-color: transparent !important; color: #a16207 !important; border: 1px solid #ffc107 !important; }
#adminApp .btn-outline-warning:hover, #userModal .btn-outline-warning:hover { background-color: #ffc107 !important; color: #212529 !important; }
#adminApp .btn-outline-dark, #userModal .btn-outline-dark { background-color: transparent !important; color: #212529 !important; border: 1px solid #6c757d !important; }
#adminApp .btn-outline-dark:hover, #userModal .btn-outline-dark:hover { background-color: #212529 !important; color: #fff !important; }
body.dark #adminApp .btn-outline-dark, body.dark #userModal .btn-outline-dark { color: #e7fefc !important; border-color: #b8dad8 !important; }
.ad-stat--go { cursor: pointer; transition: transform .15s ease, box-shadow .15s ease; }
.ad-stat--go:hover { transform: translateY(-2px); box-shadow: 0 6px 18px rgba(8,127,121,.18); }
`;

export const pageConfig = {
  title: 'العيادة الرقمية | لوحة الأدمن',
  bodyClass: '',
  language: 'ar',
  direction: 'rtl',
  styles: [
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css',
    'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.5/font/bootstrap-icons.css',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css',
    '../CSS/style.css'
  ],
  inlineStyles: [adminCss],
  scripts: [
    { src: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js', attributes: {}, content: null },
    { src: '../JS/theme.js', attributes: {}, content: null },
    { src: '../JS/admin.js', attributes: {}, content: null },
    { src: '../JS/admin-i18n.js', attributes: {}, content: null },
    { src: '../JS/navbar.js', attributes: {}, content: null }
  ]
};

function Pager({ id }) {
  return <div id={id} className="d-flex justify-content-between align-items-center mt-3"></div>;
}

export default function AdminPage() {
  return (
    <main className="py-4">
      <div className="container-fluid px-lg-5">
        <div id="adminGate" className="text-center py-5 text-muted">جاري التحقق من الصلاحيات...</div>

        <div id="adminApp" className="d-none">
          <h2 className="fw-bold mb-3"><i className="bi bi-shield-lock-fill"></i> لوحة الأدمن</h2>

          <ul className="nav nav-pills ad-tabs mb-4 flex-wrap gap-2" id="adminTabs">
            <li className="nav-item"><button type="button" className="nav-link active" data-tab="overview"><i className="bi bi-speedometer2"></i> نظرة عامة</button></li>
            <li className="nav-item"><button type="button" className="nav-link" data-tab="users"><i className="bi bi-people-fill"></i> الحسابات</button></li>
            <li className="nav-item"><button type="button" className="nav-link" data-tab="requests"><i className="bi bi-person-plus-fill"></i> طلبات الانضمام <span className="badge bg-danger d-none" id="reqBadge"></span></button></li>
            <li className="nav-item"><button type="button" className="nav-link" data-tab="specialties"><i className="bi bi-tags-fill"></i> التخصصات</button></li>
            <li className="nav-item"><button type="button" className="nav-link" data-tab="bookings"><i className="bi bi-calendar-check"></i> الحجوزات</button></li>
            <li className="nav-item"><button type="button" className="nav-link" data-tab="messages"><i className="bi bi-envelope-fill"></i> الرسائل <span className="badge bg-danger d-none" id="msgBadge"></span></button></li>
            <li className="nav-item"><button type="button" className="nav-link" data-tab="audit"><i className="bi bi-journal-text"></i> سجل العمليات</button></li>
          </ul>

          {/* نظرة عامة */}
          <section id="tab-overview">
            <div className="row g-3" id="statsGrid"></div>
          </section>

          {/* الحسابات */}
          <section id="tab-users" className="d-none">
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-3">
              <div className="btn-group ad-cats flex-wrap" id="userCats">
                <button type="button" className="btn btn-outline-primary active" data-cat="">الكل</button>
                <button type="button" className="btn btn-outline-primary" data-cat="patient">المرضى</button>
                <button type="button" className="btn btn-outline-primary" data-cat="doctor">الأطباء</button>
                <button type="button" className="btn btn-outline-primary" data-cat="clinic">العيادات</button>
                <button type="button" className="btn btn-outline-primary" data-cat="admin">الأدمن</button>
                <button type="button" className="btn btn-outline-danger" data-cat="suspended">الموقوفين</button>
              </div>
              <input type="search" id="userSearch" className="form-control" style={{ maxWidth: 320 }} placeholder="بحث بالاسم أو البريد أو الهاتف..." />
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle ad-table">
                <thead>
                  <tr><th></th><th>الاسم</th><th>النوع</th><th>البريد</th><th>الهاتف</th><th>التخصص / العيادة</th><th>الحالة</th><th>التسجيل</th><th></th></tr>
                </thead>
                <tbody id="usersBody"></tbody>
              </table>
            </div>
            <Pager id="usersPager" />
          </section>

          {/* طلبات الانضمام */}
          <section id="tab-requests" className="d-none">
            <div className="d-flex gap-2 mb-3">
              <select id="reqStatus" className="form-select" style={{ maxWidth: 220 }}>
                <option value="pending">قيد المراجعة</option>
                <option value="approved">المقبولة</option>
                <option value="rejected">المرفوضة</option>
              </select>
            </div>
            <div id="requestsList"></div>
          </section>

          {/* التخصصات */}
          <section id="tab-specialties" className="d-none">
            <div className="dp-card mb-4">
              <h5 className="dp-card-title">إضافة تخصص جديد</h5>
              <form id="specForm" className="row g-2">
                <div className="col-md-4"><input type="text" id="spAr" className="form-control" placeholder="الاسم بالعربي (مثال: طب العيون)" maxLength={60} required /></div>
                <div className="col-md-4"><input type="text" id="spEn" className="form-control ad-mono" placeholder="Name in English (e.g. Ophthalmology)" maxLength={60} required /></div>
                <div className="col-md-4"><button type="submit" className="btn btn-primary w-100"><i className="bi bi-plus-lg"></i> إضافة</button></div>
              </form>
              <small className="text-muted">العيادات والدكاتره بيختاروا من القايمة دي وقت التسجيل.</small>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle ad-table">
                <thead><tr><th>بالعربي</th><th>English</th><th>عيادات</th><th>أطباء</th><th>الحالة</th><th></th></tr></thead>
                <tbody id="spBody"></tbody>
              </table>
            </div>
          </section>

          {/* الحجوزات */}
          <section id="tab-bookings" className="d-none">
            <div className="d-flex flex-wrap gap-2 mb-3">
              <select id="bkStatus" className="form-select" style={{ maxWidth: 200 }}>
                <option value="">كل الحالات</option>
                <option value="Confirmed">مؤكد</option>
                <option value="CheckedIn">تم الحضور</option>
                <option value="Cancelled">ملغي</option>
              </select>
              <input type="search" id="bkSearch" className="form-control" style={{ maxWidth: 320 }} placeholder="كود الحجز / مريض / دكتور / عيادة..." />
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle ad-table">
                <thead><tr><th>الكود</th><th>المريض</th><th>الدكتور</th><th>العيادة</th><th>الموعد</th><th>المبلغ</th><th>الحالة</th><th></th></tr></thead>
                <tbody id="bkBody"></tbody>
              </table>
            </div>
            <Pager id="bkPager" />
          </section>

          {/* رسائل صفحة التواصل */}
          <section id="tab-messages" className="d-none">
            <div className="d-flex flex-wrap gap-2 mb-3">
              <select id="msgStatus" className="form-select" style={{ maxWidth: 200 }}>
                <option value="">كل الرسائل</option>
                <option value="new">جديدة</option>
                <option value="read">مقروءة</option>
              </select>
            </div>
            <div className="table-responsive">
              <table className="table table-hover align-middle ad-table">
                <thead><tr><th>الوقت</th><th>الاسم</th><th>البريد</th><th>الرسالة</th><th>الحالة</th><th></th></tr></thead>
                <tbody id="msBody"></tbody>
              </table>
            </div>
            <Pager id="msPager" />
          </section>

          {/* سجل العمليات */}
          <section id="tab-audit" className="d-none">
            <div className="table-responsive">
              <table className="table table-hover align-middle ad-table">
                <thead><tr><th>الوقت</th><th>الأدمن</th><th>العملية</th><th>على</th><th>تفاصيل</th></tr></thead>
                <tbody id="auBody"></tbody>
              </table>
            </div>
            <Pager id="auPager" />
          </section>
        </div>
      </div>

      {/* تفاصيل حساب */}
      <div className="modal fade" id="userModal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-xl modal-dialog-scrollable">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="umTitle">تفاصيل الحساب</h5>
              <button type="button" className="btn-close ms-0" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div className="modal-body" id="umBody"></div>
          </div>
        </div>
      </div>
    </main>
  );
}