import React, { useEffect, useState } from 'react';

const QUICK_LINKS = [
  { href: 'index.html', ar: 'الرئيسية', en: 'Home' },
  { href: 'About.html', ar: 'عن الموقع', en: 'About' },
  { href: 'medical_tips.html', ar: 'نصائح طبية', en: 'Medical Tips' },
  { href: 'contact.html', ar: 'تواصل معنا', en: 'Contact us' },
];

const TEXT = {
  ar: {
    brand: 'العيادة الرقمية',
    tagline: 'منصة حجز للعيادات — كل عيادة بتخصصها ودكاترتها.',
    links: 'روابط سريعة',
    contact: 'تواصل معنا',
    contactNote: 'عندك سؤال أو مشكلة في حسابك أو حجز؟ ابعتلنا من صفحة التواصل وفريق المنصة هيرد عليك على بريدك.',
    contactLink: 'صفحة التواصل',
    rights: 'جميع الحقوق محفوظة',
  },
  en: {
    brand: 'Care Way',
    tagline: 'A booking platform for clinics — each clinic with its specialty and doctors.',
    links: 'Quick Links',
    contact: 'Contact Us',
    contactNote: 'A question, or an issue with your account or booking? Send us a message and the team will reply to your email.',
    contactLink: 'Contact page',
    rights: 'All Rights Reserved',
  },
};

export default function Footer() {
  const [language, setLanguage] = useState(() => (localStorage.getItem('lang') === 'en' ? 'en' : 'ar'));

  useEffect(() => {
    const onLanguage = (event) => setLanguage(event.detail?.language === 'en' ? 'en' : 'ar');
    document.addEventListener('digital-clinic:language', onLanguage);
    return () => document.removeEventListener('digital-clinic:language', onLanguage);
  }, []);

  const t = TEXT[language];
  return (
    <footer className="dc-footer">
      <div className="dc-footer__inner">
        <div className="dc-footer__col">
          <h3 className="dc-footer__brand">{t.brand}</h3>
          <p>{t.tagline}</p>
        </div>
        <nav className="dc-footer__col" aria-label={t.links}>
          <h4 className="dc-footer__title">{t.links}</h4>
          <ul className="dc-footer__list">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}><a href={link.href}>{link[language]}</a></li>
            ))}
          </ul>
        </nav>
        <div className="dc-footer__col">
          <h4 className="dc-footer__title">{t.contact}</h4>
          <p>{t.contactNote}</p>
          <a className="dc-footer__contact-link" href="contact.html">{t.contactLink}</a>
        </div>
      </div>
      <p className="dc-footer__copy">© {new Date().getFullYear()} {t.brand} | {t.rights}</p>
    </footer>
  );
}
