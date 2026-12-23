/**
 * Navbar menu + settings panel — single control, no double-toggle flicker
 */
(function () {
    if (window.__dcNavbarReady) return;

    function initNavbar() {
        if (typeof bootstrap === 'undefined') return;
        window.__dcNavbarReady = true;

        const menu = document.getElementById('navbarNavAltMarkup');
        const toggler = document.querySelector('.navbar-toggler[data-bs-target="#navbarNavAltMarkup"]');
        const sideModal = document.getElementById('sideModal');

        if (!menu || !toggler) return;

        // Stop Bootstrap Collapse from fighting our handlers
        const oldCollapse = bootstrap.Collapse.getInstance(menu);
        if (oldCollapse) oldCollapse.dispose();
        toggler.removeAttribute('data-bs-toggle');

        let menuOpen = false;
        let offcanvasOpen = false;
        let blockOutsideCloseUntil = 0;

        function isMenuOpen() {
            return menu.classList.contains('show');
        }

        function setTogglerState(open) {
            menuOpen = open;
            toggler.classList.toggle('collapsed', !open);
            toggler.setAttribute('aria-expanded', open ? 'true' : 'false');
        }

        function openMenu() {
            menu.classList.remove('collapsing');
            menu.classList.add('show');
            menu.style.height = '';
            setTogglerState(true);
        }

        function closeMenu() {
            menu.classList.remove('show', 'collapsing');
            menu.style.height = '';
            setTogglerState(false);
        }

        function toggleMenu() {
            if (isMenuOpen()) closeMenu();
            else openMenu();
        }

        let offcanvas = null;
        if (sideModal) {
            const oldOffcanvas = bootstrap.Offcanvas.getInstance(sideModal);
            if (oldOffcanvas) oldOffcanvas.dispose();

            offcanvas = new bootstrap.Offcanvas(sideModal, { backdrop: true, scroll: false });

            sideModal.addEventListener('shown.bs.offcanvas', () => {
                offcanvasOpen = true;
            });
            sideModal.addEventListener('hidden.bs.offcanvas', () => {
                offcanvasOpen = false;
                cleanupBodyIfIdle();
            });
        }

        function cleanupBodyIfIdle() {
            if (document.querySelector('.modal.show') || document.querySelector('.offcanvas.show')) return;
            document.querySelectorAll('.modal-backdrop, .offcanvas-backdrop').forEach((el) => el.remove());
            document.body.classList.remove('modal-open', 'offcanvas-open');
            document.body.style.removeProperty('overflow');
            document.body.style.removeProperty('padding-right');
        }

        function openSettings() {
            closeMenu();
            blockOutsideCloseUntil = Date.now() + 400;
            offcanvas?.show();
        }

        function closeSettings() {
            if (!sideModal?.classList.contains('show')) return;
            offcanvas?.hide();
        }

        // Hamburger
        toggler.setAttribute('aria-controls', 'navbarNavAltMarkup');
        toggler.setAttribute('aria-label', 'Toggle navigation');

        toggler.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopImmediatePropagation();
            blockOutsideCloseUntil = Date.now() + 400;
            toggleMenu();
        });

        menu.querySelectorAll('.nav-link').forEach((link) => {
            link.addEventListener('click', closeMenu);
        });

        menu.querySelectorAll('a.btn').forEach((btn) => {
            btn.addEventListener('click', closeMenu);
        });

        // Settings gear — one handler only (no data-bs-toggle)
        document.querySelectorAll('[data-bs-target="#sideModal"]').forEach((btn) => {
            btn.removeAttribute('data-bs-toggle');
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopImmediatePropagation();
                if (offcanvasOpen) closeSettings();
                else openSettings();
            });
        });

        // Settings close (X) — one handler only
        sideModal?.querySelectorAll('.btn-close').forEach((btn) => {
            btn.removeAttribute('data-bs-dismiss');
            btn.setAttribute('aria-label', 'Close');
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopImmediatePropagation();
                closeSettings();
            });
        });

        // Tap outside closes menu (not right after open)
        document.addEventListener('click', (e) => {
            if (Date.now() < blockOutsideCloseUntil) return;
            if (!isMenuOpen()) return;
            if (toggler.contains(e.target) || menu.contains(e.target)) return;
            closeMenu();
        });
    }

    function waitForBootstrap(retries) {
        if (typeof bootstrap !== 'undefined') {
            initNavbar();
            return;
        }
        if (retries <= 0) return;
        setTimeout(() => waitForBootstrap(retries - 1), 50);
    }

    function start() {
        waitForBootstrap(80);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
