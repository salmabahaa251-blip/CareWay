import React, { useEffect, useState } from 'react';

// الصفحات الأساسية. الرئيسية هي اللي بتعرض العيادات وتخصصاتها.
const primaryLinks = [
  { href: 'index.html', en: 'Home', ar: 'الرئيسية' },
  { href: 'About.html', en: 'About', ar: 'عن العيادة' },
  { href: 'medical_tips.html', en: 'Health tips', ar: 'نصائح صحية' }
];

const featureLinks = [
  { href: 'booking.html', en: 'Book an appointment', ar: 'حجز موعد' },
  // أضفت #doctors عشان ما يبقاش active مع "عن العيادة" (غيّر الـ id حسب صفحتك)
  { href: 'About.html#doctors', en: 'Find a doctor', ar: 'ابحث عن طبيب' },
  { href: 'profile.html', en: 'My profile', ar: 'ملفي الشخصي' },
  { href: 'notifications.html', en: 'Notifications', ar: 'الإشعارات' },
  { href: 'contact.html', en: 'Contact', ar: 'تواصل معنا' },
  { href: 'terms-and-conditions.html', en: 'Terms', ar: 'الشروط والأحكام' }
];

// "تذكرني" بتحفظ الجلسة في localStorage، ومن غيرها في sessionStorage (نفس منطق profile.js)
function sessionStore() {
  return localStorage.getItem('token') ? localStorage : sessionStorage;
}

function getStoredUser() {
  const store = sessionStore();
  if (!store.getItem('token')) return null;
  try {
    return JSON.parse(store.getItem('user') || 'null');
  } catch {
    return null;
  }
}

function pageHref(file) {
  return `/HTML/${encodeURI(file)}`;
}

function NavigationLink({ item, language, activePage, onNavigate }) {
  const active = activePage.toLowerCase() === item.href.toLowerCase();

  return (
    <a
      className={`dc-nav__link${active ? ' is-active' : ''}`}
      href={pageHref(item.href)}
      aria-current={active ? 'page' : undefined}
      onClick={onNavigate}
    >
      {item[language]}
    </a>
  );
}

export default function Navbar() {
  const [language, setLanguage] = useState(() => localStorage.getItem('lang') === 'en' ? 'en' : 'ar');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(getStoredUser);
  // جلسة الأدمن المحفوظة لما يدخل بحساب مستخدم (admin.js بيكتبها في adminBackup)
  const [adminBackup] = useState(() => {
    try {
      return !!(JSON.parse(localStorage.getItem('adminBackup') || 'null') || {}).token;
    } catch {
      return false;
    }
  });
  const activePage = decodeURIComponent(window.location.pathname.split('/').pop() || 'index.html');
  const isArabic = language === 'ar';
  const role = user ? (user.userType || user.role) : null;
  // الأدمن مالوش لازمة يتفرج على الموقع: بيفتح اللوحة بس
  const isAdmin = !!user && user.isAdmin === true;
  const canBook = !!user && !isAdmin && role !== 'doctor' && role !== 'clinic'; // العيادات والدكاتره مايحجزوش

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
    localStorage.setItem('lang', language);
    document.dispatchEvent(new CustomEvent('digital-clinic:language', {
      detail: { language }
    }));
  }, [language, isArabic]);

  useEffect(() => {
    document.body.classList.toggle('dark', darkMode);
    document.body.classList.toggle('light', !darkMode);
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
    document.dispatchEvent(new CustomEvent('digital-clinic:theme', {
      detail: { theme: darkMode ? 'dark' : 'light' }
    }));
  }, [darkMode]);

  // إغلاق القائمة بالضغط برا أو Escape
  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onClickOutside = (e) => {
      if (!e.target.closest('.dc-nav__menu, .dc-nav__menu-button')) setMenuOpen(false);
    };

    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [menuOpen]);

  function logout() {
    ['token', 'user'].forEach((k) => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    });
    setUser(null);
    window.location.assign(pageHref('login.html'));
  }

  // رجوع من "الدخول بحساب مستخدم" لحساب الأدمن
  function returnToAdmin() {
    try {
      const backup = JSON.parse(localStorage.getItem('adminBackup') || 'null');
      if (!backup || !backup.token) return;
      localStorage.setItem('token', backup.token);
      if (backup.user) {
        localStorage.setItem('user', JSON.stringify(backup.user));
        if (backup.user.role) localStorage.setItem('role', backup.user.role);
      }
      localStorage.removeItem('adminBackup');
      window.location.assign(pageHref('admin.html'));
    } catch {
      /* لو الحفظ باظ منفعش نعمل حاجة */
    }
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="dc-header">
      <div className="dc-nav">
        <a className="dc-nav__brand" href={pageHref('index.html')} aria-label={isArabic ? 'العيادة الرقمية، الرئيسية' : ' Care Way, home'}>
          <span className="dc-nav__brand-icon" aria-hidden="true"><i className="fa-solid fa-heart-pulse" /></span>
          <span>{isArabic ? 'العيادة الرقمية' : 'Care Way'}</span>
        </a>

        {!isAdmin && (
          <nav className="dc-nav__primary" aria-label={isArabic ? 'التنقل الرئيسي' : 'Primary navigation'}>
            {primaryLinks.map((item) => (
              <NavigationLink key={item.href} item={item} language={language} activePage={activePage} />
            ))}
          </nav>
        )}

        <div className="dc-nav__actions">
          <button
            className="dc-nav__icon-button dc-nav__language"
            type="button"
            aria-label={isArabic ? 'Switch to English' : 'التبديل إلى العربية'}
            title={isArabic ? 'English' : 'العربية'}
            onClick={() => setLanguage(isArabic ? 'en' : 'ar')}
          >
            <i className="fa-solid fa-globe" aria-hidden="true" />
            <span>{isArabic ? 'EN' : 'عربي'}</span>
          </button>
          <button
            className="dc-nav__icon-button"
            type="button"
            aria-label={isArabic ? (darkMode ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن') : (darkMode ? 'Enable light mode' : 'Enable dark mode')}
            title={isArabic ? 'تغيير المظهر' : 'Toggle appearance'}
            onClick={() => setDarkMode((current) => !current)}
          >
            <i className={`fa-solid ${darkMode ? 'fa-sun' : 'fa-moon'}`} aria-hidden="true" />
          </button>
          {!user && (
            <a className="dc-nav__book" href={pageHref('login.html')} aria-label={isArabic ? 'تسجيل الدخول' : 'Sign in'}>
              <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />
              <span>{isArabic ? 'تسجيل الدخول' : 'Sign in'}</span>
            </a>
          )}
          {canBook && (
            <a className="dc-nav__book" href={pageHref('booking.html')}>
              <i className="fa-regular fa-calendar-check" aria-hidden="true" />
              <span>{isArabic ? 'احجز موعدًا' : 'Book now'}</span>
            </a>
          )}
          {user?.isAdmin && (
            <a className="dc-nav__book" href={pageHref('admin.html')} title={isArabic ? 'لوحة الأدمن' : 'Admin dashboard'}>
              <i className="fa-solid fa-shield-halved" aria-hidden="true" />
              <span>{isArabic ? 'لوحة الأدمن' : 'Admin'}</span>
            </a>
          )}
          {adminBackup && (
            <button className="dc-nav__book" type="button" onClick={returnToAdmin} title={isArabic ? 'رجوع لحساب الأدمن' : 'Back to admin account'}>
              <i className="fa-solid fa-rotate-left" aria-hidden="true" />
              <span>{isArabic ? 'رجوع للأدمن' : 'Back to admin'}</span>
            </button>
          )}
          <button
            className="dc-nav__menu-button"
            type="button"
            aria-label={isArabic ? 'فتح قائمة الصفحات' : 'Open page menu'}
            aria-expanded={menuOpen}
            aria-controls="dc-nav-menu"
            onClick={() => setMenuOpen((current) => !current)}
          >
            <i className={`fa-solid ${menuOpen ? 'fa-xmark' : 'fa-bars'}`} aria-hidden="true" />
            <span className="dc-nav__menu-label">{isArabic ? 'المزيد' : 'More'}</span>
          </button>
        </div>

        <div id="dc-nav-menu" className={`dc-nav__menu${menuOpen ? ' is-open' : ''}`}>
          {!isAdmin && (
            <div className="dc-nav__menu-section dc-nav__mobile-primary">
              {primaryLinks.map((item) => (
                <NavigationLink key={item.href} item={item} language={language} activePage={activePage} onNavigate={closeMenu} />
              ))}
            </div>
          )}
          {!isAdmin && (
            <div className="dc-nav__menu-section">
              {featureLinks.filter((item) => item.href !== 'booking.html' || canBook).map((item) => (
                <NavigationLink key={item.href} item={item} language={language} activePage={activePage} onNavigate={closeMenu} />
              ))}
            </div>
          )}
          <div className="dc-nav__menu-account">
            {user ? (
              <>
                <span className="dc-nav__user-name">{user.firstName || user.clinicName || (isArabic ? 'حسابي' : 'My account')}</span>
                {!isAdmin && (
                  <a className="dc-nav__link" href={pageHref('profile.html')} onClick={closeMenu}>{isArabic ? 'لوحة الحساب' : 'Account dashboard'}</a>
                )}
                {user.isAdmin && (
                  <a className="dc-nav__link" href={pageHref('admin.html')} onClick={closeMenu}>{isArabic ? 'لوحة الأدمن' : 'Admin dashboard'}</a>
                )}
                {adminBackup && (
                  <button className="dc-nav__link" type="button" onClick={returnToAdmin}>{isArabic ? 'رجوع لحساب الأدمن' : 'Back to admin account'}</button>
                )}
                <button className="dc-nav__link dc-nav__logout" type="button" onClick={logout}>{isArabic ? 'تسجيل الخروج' : 'Sign out'}</button>
              </>
            ) : (
              <>
                <a className="dc-nav__link" href={pageHref('login.html')} onClick={closeMenu}>{isArabic ? 'تسجيل الدخول' : 'Sign in'}</a>
                <a className="dc-nav__link" href={pageHref('reg.html')} onClick={closeMenu}>{isArabic ? 'إنشاء حساب' : 'Create account'}</a>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}