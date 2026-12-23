( () => {
    // تطبيق اللغة فوراً لمنع وميض الاتجاه
    const savedLang = localStorage.getItem("lang");
    const isArabicInitial = savedLang !== "en";

    document.documentElement.setAttribute("dir", isArabicInitial ? "rtl" : "ltr");
    document.documentElement.setAttribute("lang", isArabicInitial ? "ar" : "en");

    // تطبيق الثيم فوراً لمنع الوميض
    const savedTheme = localStorage.getItem("theme");
    const isDarkInitial = savedTheme === "dark";
    document.body?.classList.toggle("dark", isDarkInitial);
    document.body?.classList.toggle("light", !isDarkInitial);

    let isArabic = isArabicInitial;

    function applyLanguage(arabic) {
        isArabic = arabic;
        const html = document.documentElement;
        html.setAttribute("dir", arabic ? "rtl" : "ltr");
        html.setAttribute("lang", arabic ? "ar" : "en");

        document.querySelectorAll("[data-en][data-ar]").forEach((el) => {
            el.style.unicodeBidi = "plaintext";
            const textNode = [...el.childNodes].find(
                (n) => n.nodeType === 3 && n.textContent.trim() !== ""
            );
            if (textNode) {
                textNode.textContent = arabic ? " " + el.dataset.ar + " " : " " + el.dataset.en + " ";
            } else {
                const allText = [...el.childNodes].filter((n) => n.nodeType === 3);
                if (allText.length > 0) {
                    allText[allText.length - 1].textContent = arabic
                        ? " " + el.dataset.ar
                        : " " + el.dataset.en;
                }
            }
        });

        document.querySelectorAll("[data-en-placeholder][data-ar-placeholder]").forEach((el) => {
            el.placeholder = arabic ? el.dataset.arPlaceholder : el.dataset.enPlaceholder;
        });

        document.querySelectorAll("[data-en-alt][data-ar-alt]").forEach((el) => {
            el.setAttribute("alt", arabic ? el.dataset.arAlt : el.dataset.enAlt);
        });

        document.querySelectorAll("[data-en-aria][data-ar-aria]").forEach((el) => {
            el.setAttribute("aria-label", arabic ? el.dataset.arAria : el.dataset.enAria);
        });

        document.querySelectorAll("[data-en-title][data-ar-title]").forEach((el) => {
            el.setAttribute("title", arabic ? el.dataset.arTitle : el.dataset.enTitle);
        });

        document.querySelectorAll("option[data-en][data-ar]").forEach((el) => {
            el.textContent = arabic ? el.dataset.ar : el.dataset.en;
        });

        const langBtn = document.getElementById("languge");
        if (langBtn) {
            const langText = [...langBtn.childNodes].find(
                (n) => n.nodeType === 3 && n.textContent.trim() !== ""
            );
            if (langText) {
                langText.textContent = arabic ? " اللغة الإنجليزية " : " Arabic Language ";
            }
        }

        const titles = {
            'index.html': { en: 'Care Way | Book a doctor', ar: 'العيادة الرقمية | احجز عند دكتور' },
            'About.html': { en: 'Care Way | About', ar: 'العيادة الرقمية | عن الموقع' },
            'booking.html': { en: 'Care Way | Booking', ar: 'العيادة الرقمية | الحجز' },
            'contact.html': { en: 'Care Way | Contact', ar: 'العيادة الرقمية | تواصل معنا' },
            'reg.html': { en: 'Care Way | Create account', ar: 'العيادة الرقمية | إنشاء حساب' },
            'login.html': { en: 'Care Way | Sign in', ar: 'العيادة الرقمية | تسجيل الدخول' },
            'doctor-profile.html': { en: 'Care Way | Doctor profile', ar: 'العيادة الرقمية | ملف الطبيب' },
            'clinic-profile.html': { en: 'Care Way | Clinic profile', ar: 'العيادة الرقمية | ملف العيادة' },
            'profile.html': { en: 'Care Way | My account', ar: 'العيادة الرقمية | حسابي' },
            'admin.html': { en: 'Care Way | Admin dashboard', ar: 'العيادة الرقمية | لوحة الأدمن' },
            'notifications.html': { en: 'Care Way | Notifications', ar: 'العيادة الرقمية | الإشعارات' },
            'terms-and-conditions.html': { en: 'Care Way | Terms', ar: 'العيادة الرقمية | الشروط والأحكام' },
            'medical_tips.html': { en: 'Care Way | Health tips', ar: 'العيادة الرقمية | نصائح طبية' },
        };
        const page = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
        if (titles[page]) document.title = arabic ? titles[page].ar : titles[page].en;

        localStorage.setItem("lang", arabic ? "ar" : "en");
    }

    document.addEventListener("digital-clinic:language", (event) => {
        applyLanguage(event.detail?.language === "ar");
    });

    document.addEventListener("DOMContentLoaded", () => {
        // رابط التنقل النشط
        const navLinks = document.querySelectorAll(".nav-link");
        const currentPage = location.pathname.split("/").pop() || "index.html";
        navLinks.forEach((link) => {
            link.classList.remove("active");
            if (link.getAttribute("href") === currentPage) {
                link.classList.add("active");
            }
        });

        // الوضع الداكن
        const darkModeToggleBtn = document.getElementById("dark-mode");
        const darkModeIcon = darkModeToggleBtn?.querySelector("i");

        function syncThemeToggleIcon(isDark) {
            if (!darkModeIcon) return;
            darkModeIcon.classList.remove("fa-toggle-on", "fa-toggle-off");
            darkModeIcon.classList.add(isDark ? "fa-toggle-on" : "fa-toggle-off");
        }

        function applyTheme(isDark) {
            document.body.classList.toggle("dark", isDark);
            document.body.classList.toggle("light", !isDark);
            document.getElementById("sideModal")?.classList.toggle("dark", isDark);
            document.getElementById("sideModal")?.classList.toggle("light", !isDark);
            document.getElementById("list-group")?.classList.toggle("dark", isDark);
            document.getElementById("list-group")?.classList.toggle("light", !isDark);
            syncThemeToggleIcon(isDark);
        }

        document.addEventListener("digital-clinic:theme", (event) => {
            applyTheme(event.detail?.theme === "dark");
        });

        applyTheme(isDarkInitial);

        if (darkModeToggleBtn && !darkModeToggleBtn.dataset.themeBound) {
            darkModeToggleBtn.dataset.themeBound = "1";
            darkModeToggleBtn.addEventListener("click", () => {
                const isDark = !document.body.classList.contains("dark");
                applyTheme(isDark);
                localStorage.setItem("theme", isDark ? "dark" : "light");
            });
        }

        // اللغة — تطبيق العربية عند التحميل
        applyLanguage(isArabicInitial);

        const langBtn = document.getElementById("languge");
        if (langBtn && !langBtn.dataset.langBound) {
            langBtn.dataset.langBound = "1";
            langBtn.addEventListener("click", function () {
                applyLanguage(!isArabic);
            });
        }
    });

    // ── عناصر بتترسم بعد تحميل الصفحة ─────────────────────────────
    // الفورم اللي بيتولّد بالجافاسكريبت (دعوة دكتور، شات الطوارئ، قوايم، كروت)
    // ماكانش بياخد اللغة الحالية، فالبلاس هولدر بيفضل عربي في الصفحة الإنجليزية.
    // هنا بنطبّق نفس القواعد على أي عنصر جديد.
    function applyToTree(root) {
        if (!root || root.nodeType !== 1) return;
        var lang = isArabic;
        root.querySelectorAll('[data-en-placeholder][data-ar-placeholder]').forEach(function(el) {
            el.placeholder = lang ? el.dataset.arPlaceholder : el.dataset.enPlaceholder;
        });
        root.querySelectorAll('[data-en-alt][data-ar-alt]').forEach(function(el) {
            el.setAttribute('alt', lang ? el.dataset.arAlt : el.dataset.enAlt);
        });
        root.querySelectorAll('[data-en-aria][data-ar-aria]').forEach(function(el) {
            el.setAttribute('aria-label', lang ? el.dataset.arAria : el.dataset.enAria);
        });
        root.querySelectorAll('[data-en-title][data-ar-title]').forEach(function(el) {
            el.setAttribute('title', lang ? el.dataset.arTitle : el.dataset.enTitle);
        });
        root.querySelectorAll('option[data-en][data-ar]').forEach(function(el) {
            el.textContent = lang ? el.dataset.ar : el.dataset.en;
        });
        if (!lang) {
            root.querySelectorAll('[data-en][data-ar]').forEach(function(el) {
                var nodes = Array.prototype.filter.call(el.childNodes, function(n) {
                    return n.nodeType === 3 && n.textContent.trim() !== '';
                });
                if (nodes.length) nodes[nodes.length - 1].textContent = ' ' + el.dataset.en + ' ';
            });
        }
    }

    if (typeof MutationObserver !== 'undefined' && document.body) {
        new MutationObserver(function(records) {
            records.forEach(function(rec) {
                Array.prototype.forEach.call(rec.addedNodes || [], function(node) {
                    if (node.nodeType === 1) applyToTree(node);
                });
            });
        }).observe(document.body, { childList: true, subtree: true });
    }

    window.CWTheme = {
        applyLanguage: function(arabic) { applyLanguage(arabic); applyToTree(document.body); }
    };
})();