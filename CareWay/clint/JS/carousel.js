// ============================================================
// carousel.js — سلايدر واحد لكل الموقع (الجهات في الرئيسية + الدكاتره في "عن الموقع")
// ------------------------------------------------------------
// مبني على scroll-snap مش على transform، عشان:
//   • السحب باللمس يشتغل طبيعي من غير أي كود إضافي.
//   • الاتجاه RTL يشتغل صح من غير حسابات معكوسة.
//   • الكيبورد (سهم يمين/شمال) شغال.
// عدد الكروت الظاهرة بيتحدد من --cw-per-base في CSS (1 موبايل / 2 تابلت / 3 ديسكتوب)،
// والسهمين والنقط بيختفوا لوحدهم لما مفيش حاجة تتزح (جهة أو اتنين بس).
// ============================================================
(function () {
    function isRtl() {
        return (document.documentElement.getAttribute('dir') || 'rtl') === 'rtl';
    }

    function clamp(v, min, max) {
        return Math.max(min, Math.min(max, v));
    }

    function create(opts) {
        var root = opts.carousel;
        var viewport = opts.viewport;
        var track = opts.track;
        var prev = opts.prev;
        var next = opts.next;
        var dots = opts.dots;
        if (!root || !viewport || !track) return null;

        var frame = 0;

        function items() {
            return Array.prototype.slice.call(track.children);
        }

        function gap() {
            var s = getComputedStyle(track);
            return parseFloat(s.columnGap || s.gap) || 0;
        }

        function basePer() {
            var raw = getComputedStyle(root).getPropertyValue('--cw-per-base');
            var n = parseInt(raw, 10);
            return isFinite(n) && n > 0 ? n : 1;
        }

        function metrics() {
            var list = items();
            if (!list.length) return { step: 0, per: 1, max: 0, total: 0 };
            var first = list[0].getBoundingClientRect().width;
            var g = gap();
            var step = first + g;
            var max = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
            var per = step ? clamp(Math.round((viewport.clientWidth + g) / step), 1, basePer()) : 1;
            return { step: step, per: per, max: max, total: list.length };
        }

        function pages(m) {
            if (!m.total) return 1;
            return Math.max(1, Math.ceil(m.total / m.per));
        }

        function offset() {
            return Math.abs(viewport.scrollLeft || 0);
        }

        function currentPage(m) {
            if (!m.step) return 0;
            var pageSize = m.step * m.per;
            return clamp(Math.round(offset() / pageSize), 0, pages(m) - 1);
        }

        function setHidden(el, hidden) {
            if (!el) return;
            el.classList.toggle('is-hidden', hidden);
            if (hidden) {
                el.setAttribute('aria-hidden', 'true');
                el.tabIndex = -1;
            } else {
                el.removeAttribute('aria-hidden');
                el.tabIndex = 0;
            }
        }

        function sync() {
            var m = metrics();
            var total = pages(m);
            var page = currentPage(m);
            var scrollable = m.max > 4 && total > 1;

            root.classList.toggle('is-static', !scrollable);

            if (dots) {
                Array.prototype.forEach.call(dots.children, function (dot, i) {
                    var active = i === page;
                    dot.classList.toggle('is-active', active);
                    if (active) dot.setAttribute('aria-current', 'true');
                    else dot.removeAttribute('aria-current');
                });
            }

            setHidden(prev, !scrollable);
            setHidden(next, !scrollable);
            setHidden(dots, !scrollable);

            var atStart = offset() < 6;
            var atEnd = offset() >= m.max - 6;
            if (prev) {
                prev.disabled = !scrollable || atStart;
                prev.classList.toggle('is-disabled', !scrollable || atStart);
            }
            if (next) {
                next.disabled = !scrollable || atEnd;
                next.classList.toggle('is-disabled', !scrollable || atEnd);
            }
        }

        function buildDots() {
            if (!dots) return;
            var m = metrics();
            var total = pages(m);
            dots.innerHTML = '';
            if (m.total && m.max > 4 && total > 1) {
                for (var i = 0; i < total; i++) {
                    var b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'cw-carousel__dot';
                    b.dataset.index = String(i);
                    b.setAttribute('aria-label', String(i + 1));
                    dots.appendChild(b);
                }
            }
            sync();
        }

        function goPage(i) {
            var m = metrics();
            var sign = isRtl() ? -1 : 1;
            var left = sign * i * m.step * m.per;
            if (viewport.scrollTo) viewport.scrollTo({ left: left, behavior: 'smooth' });
            else viewport.scrollLeft = left;
        }

        function step(dir) {
            var m = metrics();
            goPage(clamp(currentPage(m) + dir, 0, pages(m) - 1));
        }

        function onScroll() {
            if (frame) return;
            frame = requestAnimationFrame(function () {
                frame = 0;
                sync();
            });
        }

        if (prev) prev.addEventListener('click', function () { step(-1); });
        if (next) next.addEventListener('click', function () { step(1); });
        if (dots) {
            dots.addEventListener('click', function (e) {
                var btn = e.target.closest('.cw-carousel__dot');
                if (!btn) return;
                goPage(Number(btn.dataset.index) || 0);
            });
        }
        viewport.addEventListener('scroll', onScroll, { passive: true });

        viewport.setAttribute('role', 'group');
        viewport.setAttribute('aria-roledescription', 'carousel');
        if (!viewport.hasAttribute('tabindex')) viewport.tabIndex = 0;
        viewport.addEventListener('keydown', function (e) {
            var rtl = isRtl();
            if (e.key === 'ArrowRight') { step(rtl ? -1 : 1); e.preventDefault(); }
            else if (e.key === 'ArrowLeft') { step(rtl ? 1 : -1); e.preventDefault(); }
        });

        var resizeTimer = 0;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () { buildDots(); }, 180);
        });

        return {
            refresh: function () { buildDots(); },
            reset: function () { goPage(0); buildDots(); }
        };
    }

    window.CWCarousel = { create: create };
})();
