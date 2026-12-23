import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fortawesome/fontawesome-free/css/all.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import './components/booking-card.css';
import './components/dc-card.css';
import '../JS/api.js'; // عنوان السيرفر من /config.js + طلبات مشتركة (لازم قبل أي سكريبت تاني)
import '../JS/i18n.js'; // النصوص والتخصصات والأرقام والتواريخ في مكان واحد
import '../JS/cw-alert.js'; // التنبيهات: شكل واحد واتجاه واحد في كل صفحة
import '../JS/chatbot.js'; // شات الطوارئ: أيقونة ثابتة في كل الصفحات
import '../JS/checkin-notify.js'; // إشعار المريض لما حضوره يتسجّل
import '../JS/review-prompt.js'; // تنبيه «قيّم زيارتك» بعد ما الحضور يتأكد بالـ QR
import './components/footer.css';
import designSystemUrl from './design-system.css?url';
import polishUrl from './polish.css?url'; // آخر طبقة: لمحات الشكل النهائية
import './react-app.css';
import './components/navbar.css';

// صورة بديلة لأي <img> ماتحمّلتش (الرابط باظ أو السيرفر مش راد)
const IMG_FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#dff3ee"/><g fill="#087f79" opacity=".55"><rect x="176" y="96" width="48" height="108" rx="10"/><rect x="146" y="126" width="108" height="48" rx="10"/></g></svg>'
);
const HERO_FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 800" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#075b59"/><stop offset="1" stop-color="#087f79"/></linearGradient></defs><rect width="1920" height="800" fill="url(#g)"/></svg>'
);
document.addEventListener('error', (event) => {
  const el = event.target;
  if (!el || el.tagName !== 'IMG' || el.dataset.fallbackApplied) return;
  el.dataset.fallbackApplied = '1';
  el.src = el.classList.contains('ba-hero-slide') ? HERO_FALLBACK : IMG_FALLBACK;
}, true);

const pageModules = import.meta.glob('./pages/*.jsx');
const pageStyles = import.meta.glob('../CSS/*.css', {
  eager: true,
  import: 'default',
  query: '?url'
});
const pageScripts = import.meta.glob('../JS/*.js', {
  eager: true,
  import: 'default',
  query: '?url'
});

function getCurrentPage() {
  // السيرفر بيقول الصفحة اسمها إيه (window.__CW_PAGE__) لما الراوت يبقى نضيف
  // زي /clinic أو /about. لو مفيش (Vite dev)، بنستنتجها من اسم الملف.
  if (window.__CW_PAGE__) return `./pages/${window.__CW_PAGE__}.jsx`;
  const file = decodeURIComponent(window.location.pathname.split('/').pop() || 'index.html');
  const pageName = file.toLowerCase() === 'index.html' ? 'index' : file.replace(/\.html$/i, '');
  return `./pages/${pageName}.jsx`;
}

function App() {
  const [currentPage, setCurrentPage] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const loadPage = async () => {
      const loadModule = pageModules[getCurrentPage()] ?? pageModules['./pages/index.jsx'];
      const pageModule = await loadModule();
      if (!cancelled) setCurrentPage(pageModule);
    };

    void loadPage();
    return () => {
      cancelled = true;
    };
  }, []);

  const Page = currentPage?.default;
  const pageConfig = currentPage?.pageConfig;

  useEffect(() => {
    if (!pageConfig) return;

    // اللغة المختارة من النافبار لها الأولوية على إعدادات الصفحة الثابتة (rtl/ar)
    const isEnglish = localStorage.getItem('lang') === 'en';

    document.title = pageConfig.title || document.querySelector('.react-page h1')?.textContent || 'العيادة الرقمية';
    document.documentElement.lang = isEnglish ? 'en' : pageConfig.language;
    document.documentElement.dir = isEnglish ? 'ltr' : pageConfig.direction;
    document.body.className = pageConfig.bodyClass;
    document.body.classList.toggle('dark', localStorage.getItem('theme') === 'dark');
    document.body.classList.toggle('light', localStorage.getItem('theme') !== 'dark');

    pageConfig.styles.forEach((source) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = pageStyles[source] ?? source;
      document.head.append(link);
    });

    pageConfig.inlineStyles.forEach((content) => {
      const style = document.createElement('style');
      style.textContent = content;
      document.head.append(style);
    });

    const designLink = document.createElement('link');
    designLink.rel = 'stylesheet';
    designLink.href = designSystemUrl;
    document.head.append(designLink);

    // آخر ملف ستايل بيتحمّل: لمحات الشكل (مسافات، هيرو، كروت، زر الشات)
    if (!document.querySelector('link[data-cw-polish]')) {
      const polishLink = document.createElement('link');
      polishLink.rel = 'stylesheet';
      polishLink.href = polishUrl;
      polishLink.dataset.cwPolish = '1';
      document.head.append(polishLink);
    }

    let cancelled = false;
    const loadScripts = async () => {
      for (const source of pageConfig.scripts) {
        if (cancelled) return;
        const script = document.createElement('script');
        Object.entries(source.attributes).forEach(([name, value]) => script.setAttribute(name, value));

        if (source.src) {
          script.src = pageScripts[source.src] ?? source.src;
          await new Promise((resolve) => {
            script.onload = resolve;
            script.onerror = resolve;
            document.body.append(script);
          });
        } else {
          script.textContent = source.content;
          document.body.append(script);
        }
      }

      if (!cancelled) {
        document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
        if (!pageConfig.title) {
          document.title = document.querySelector('.react-page h1')?.textContent.trim() || 'العيادة الرقمية';
        }
      }
    };

    void loadScripts();
    return () => {
      cancelled = true;
    };
  }, [pageConfig]);

  return (
    <>
      <Navbar />
      <div className="react-page">{Page ? <Page /> : <div role="status" aria-live="polite">جاري تحميل الصفحة...</div>}</div>
      <Footer />
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);