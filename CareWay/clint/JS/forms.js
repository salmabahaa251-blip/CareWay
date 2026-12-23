// ============================================================
// forms.js — أدوات مشتركة بسيطة (مفيش تسجيل دخول هنا)
//
// تسجيل الدخول والتسجيل بقوا على السيرفر بس:
//   - الدخول: /api/auth/login (السكريبت اللي جوه صفحة login)
//   - التسجيل: /api/auth/register و /api/doctors/register (JS/reg.js)
// مفيش تخزين مستخدمين أو باسوردات في المتصفح.
// ============================================================

// تنبيه عائم موحّد (نفس شكل التنبيهات في الموقع، وبيتبع اتجاه الصفحة)
function showCustomAlert(message, type = 'info', duration = 5000) {
  if (window.CWAlert) return window.CWAlert.toast(type, message, duration);

  document.querySelectorAll('.custom-alert').forEach(alert => alert.remove());

  const alertDiv = document.createElement('div');
  alertDiv.className = `custom-alert ${type}`;

  const iconMap = {
    success: 'bi-check-circle-fill',
    error: 'bi-exclamation-triangle-fill',
    warning: 'bi-exclamation-circle-fill',
    info: 'bi-info-circle-fill'
  };

  alertDiv.innerHTML = `
    <span class="alert-icon"><i class="bi ${iconMap[type]}"></i></span>
    <span class="alert-text"></span>
    <button class="alert-close" type="button">&times;</button>
  `;
  alertDiv.querySelector('.alert-text').textContent = String(message || '');
  alertDiv.querySelector('.alert-close').addEventListener('click', function () { alertDiv.remove(); });

  document.body.appendChild(alertDiv);

  if (duration > 0) {
    setTimeout(() => {
      if (alertDiv.parentElement) alertDiv.remove();
    }, duration);
  }

  return alertDiv;
}

// رسالة "لازم تسجل دخول الأول" اللي بتتحط قبل التحويل لصفحة الدخول
const loginRequiredMessage = localStorage.getItem('loginRequiredMessage');
if (loginRequiredMessage) {
  showCustomAlert(loginRequiredMessage, 'warning', 5000);
  localStorage.removeItem('loginRequiredMessage');
}

//Contact Form → POST /api/public/contact
// الرسالة بتتخزن في الداتابيز وبتظهر في لوحة الأدمن. قبل كده كان alert "تم الإرسال"
// ومفيش أي حاجة بتتحفظ ولا بتتبعت.
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  const API = window.DCApi.base();
  const isEn = () => localStorage.getItem('lang') === 'en';
  const msg = (ar, en) => (isEn() ? en : ar);

  const successBox = document.getElementById('contactSuccess');
  const errorBox = document.getElementById('contactError');
  const submitBtn = document.getElementById('contactSubmit');

  function field(name) { return contactForm.querySelector('[name="' + name + '"]'); }

  function mark(el, bad) {
    if (!el) return;
    el.classList.toggle('is-invalid', !!bad);
  }

  function showError(text) {
    if (!errorBox) return;
    errorBox.textContent = text;
    errorBox.classList.remove('d-none');
  }

  contactForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (errorBox) errorBox.classList.add('d-none');
    if (successBox) successBox.classList.add('d-none');

    const firstName = field('firstName');
    const lastName = field('lastName');
    const email = field('email');
    const message = field('message');
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email && email.value.trim()) || '');

    const checks = [
      [firstName, !!(firstName && firstName.value.trim())],
      [lastName, !!(lastName && lastName.value.trim())],
      [email, emailOk],
      [message, !!(message && message.value.trim().length >= 5)]
    ];
    let isValid = true;
    checks.forEach(function (pair) {
      mark(pair[0], !pair[1]);
      if (!pair[1]) isValid = false;
    });
    if (!isValid) return;

    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await fetch(API + '/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: firstName.value.trim(),
          lastName: lastName.value.trim(),
          email: email.value.trim(),
          message: message.value.trim()
        })
      });
      let data = {};
      try { data = await res.json(); } catch (e) { /* رد فاضي */ }
      if (!res.ok) throw new Error(data.error || msg('تعذّر إرسال الرسالة. جرّب تاني.', 'Could not send the message. Try again.'));

      contactForm.reset();
      checks.forEach(function (pair) { mark(pair[0], false); });
      if (successBox) {
        successBox.classList.remove('d-none');
        successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (err) {
      showError(err && err.message ? err.message : msg('تعذّر إرسال الرسالة. جرّب تاني.', 'Could not send the message. Try again.'));
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
