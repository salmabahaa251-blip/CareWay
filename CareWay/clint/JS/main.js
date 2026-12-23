function main() {
    // Smooth Scroll
    // الأطباء بقوا في الداتابيز — صفحات الأطباء بتقرا منهم عن طريق /api/doctors
    var SPECIALTY_BY_SLUG = {
        "pd": "Pediatrics",
        "intr-med": "Internal Medicine",
        "dib": "Diabetes",
        "ob/gyn": "Gynecology"
    };

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();

            const target = document.querySelector(this.getAttribute('href'));

            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });


    // Fade In Animation
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver(function (entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);

    document.querySelectorAll('.ah-fade-in').forEach(element => {
        observer.observe(element);
    });


    // Mobile Menu Toggle (UPDATED)
    const toggle = document.getElementById("ah-menu-toggle");
    const navLinks = document.querySelector(".ah-nav-links");

    if (toggle && navLinks) {
        toggle.onclick = function () {
            navLinks.classList.toggle("active");
        };
    }




    // Visual upgrades for scroll and section reveal
    const navbar = document.querySelector(".navbar");
    if (navbar) {
        const updateNavbarState = () => {
            navbar.classList.toggle("scrolled", window.scrollY > 24);
        };
        updateNavbarState();
        window.addEventListener("scroll", updateNavbarState);
    }

    const revealTargets = document.querySelectorAll(
        ".ba-who .card, .ba-benefits .card, .ba-specialties .card, .ba-stats .ba-stat-card, .ba-testimonials .ba-review-card, .footer .col-md-4"
    );

    if (revealTargets.length) {
        revealTargets.forEach((el, index) => {
            el.classList.add("reveal-item");
            el.style.transitionDelay = `${Math.min(index * 60, 320)}ms`;
        });

        const revealObserver = new IntersectionObserver(
            (entries, observerRef) => {
                entries.forEach((entry) => {
                    // لو العنصر ظاهر، أو عدّى فوق الشاشة (سكرول سريع أو قفزة للأسفل)
                    // بنكشفه برضه — قبل كده كان بيفضل مخفي للأبد
                    if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
                        entry.target.classList.add("revealed");
                        observerRef.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
        );

        revealTargets.forEach((el) => revealObserver.observe(el));
    }

    const statsSection = document.querySelector(".ba-stats");
    if (statsSection) {
        const statNumbers = statsSection.querySelectorAll(".ba-stat-number[data-count]");
        let statsAnimated = false;

        const animateStat = (el) => {
            const target = parseInt(el.getAttribute("data-count"), 10);
            if (!target || Number.isNaN(target)) return;

            const duration = 1600;
            const start = performance.now();

            const tick = (now) => {
                const progress = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                el.textContent = window.CWI18n ? CWI18n.num(Math.floor(target * eased)) : Math.floor(target * eased).toLocaleString();
                if (progress < 1) requestAnimationFrame(tick);
                else el.textContent = window.CWI18n ? CWI18n.num(target) : target.toLocaleString();
            };

            requestAnimationFrame(tick);
        };

        const statsObserver = new IntersectionObserver(
            (entries, observerRef) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting || statsAnimated) return;
                    statsAnimated = true;
                    statNumbers.forEach(animateStat);
                    observerRef.disconnect();
                });
            },
            { threshold: 0.35 }
        );

        statsObserver.observe(statsSection);
    }

    // كروت التخصصات بتترسم بعد تحميل الصفحة من /api/specialties، فبنسمع للضغط
    // على مستوى الصفحة بدل ما نربط كل زرار وقت التحميل.
    document.addEventListener("click", (event) => {
        const btn = event.target.closest(".view-clinics-btn");
        if (!btn) return;
        showClinicsModal(btn.getAttribute("data-specialty") || "");
    });

    // مودال "عرض العيادات" في قسم التخصصات: بيجيب عيادات التخصص من السيرفر.
    // التخصص ملك العيادة، وأكتر من عيادة ممكن يكونوا في نفس التخصص.
    async function showClinicsModal(specialtyValue) {
        const container = document.getElementById("modalClinicsContainer");
        const modalEl = document.getElementById("clinicsModal");
        if (!container || !modalEl) return;

        // القيمة بقت اسم التخصص نفسه من الداتابيز؛ الخريطة القديمة (slugs) لسه مدعومة
        const specialty = SPECIALTY_BY_SLUG[specialtyValue] || specialtyValue || "";
        const isEn = localStorage.getItem('lang') === 'en';

        container.innerHTML = "<p class='text-center text-muted'>" +
            (isEn ? "Loading clinics..." : "جاري تحميل العيادات...") + "</p>";

        bootstrap.Modal.getOrCreateInstance(modalEl).show();

        try {
            const clinics = await DCApi.clinics();
            const filtered = (clinics || []).filter(function(c) {
                return !specialty || c.specialization === specialty;
            });

            if (filtered.length === 0) {
                container.innerHTML = "<p class='text-center text-muted'>" +
                    (isEn ? "No clinics in this specialty yet." : "مفيش عيادات في التخصص ده لسه.") + "</p>";
                return;
            }

            container.innerHTML = filtered.map(function(c) {
                return "<div class='col-md-4 mb-3'>" + DCCards.clinicCard(c) + "</div>";
            }).join("");
        } catch (e) {
            container.innerHTML = "<p class='text-center text-danger'>" +
                (isEn ? "Could not load clinics. Make sure the server is running." : "تعذّر تحميل العيادات. تأكد إن السيرفر شغال.") + "</p>";
        }
    }

    // Clean up modal backdrop only — never remove while offcanvas is open
    document.addEventListener('hidden.bs.modal', function () {
        if (document.querySelector('.modal.show')) return;
        if (document.querySelector('.offcanvas.show')) return;

        document.querySelectorAll('.modal-backdrop, .offcanvas-backdrop').forEach((el) => el.remove());
        document.body.classList.remove('modal-open', 'offcanvas-open');
        document.body.style.paddingRight = '';
        document.body.style.overflow = '';

        document.activeElement?.blur();
    });

    
}

main()