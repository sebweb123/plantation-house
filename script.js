/* ============================================================
   PLANTATION HOUSE — Homepage behaviour
   - Header hairline on scroll
   - Scroll-triggered reveals (GSAP ScrollTrigger, IO fallback)
   - Subtle hero/collage parallax
   - Marquee: CSS-driven by default; GSAP only enhances pause-on-hover
   All motion respects prefers-reduced-motion.
   ============================================================ */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     1. HEADER — add hairline/background once the page scrolls
     ---------------------------------------------------------- */
  var header = document.getElementById('siteHeader');
  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });

  /* ----------------------------------------------------------
     2. MOBILE DRAWER — hamburger toggles the full-screen menu
     ---------------------------------------------------------- */
  var hamburger = document.querySelector('.hamburger');
  var mobileMenu = document.getElementById('mobileMenu');

  function setMenu(open) {
    if (!hamburger || !mobileMenu) return;
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';   // lock scroll while open
  }

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', function () {
      setMenu(hamburger.getAttribute('aria-expanded') !== 'true');
    });
    // Close after choosing a destination.
    mobileMenu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    // Close on Escape.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    // If the viewport grows past the desktop breakpoint, ensure it's closed.
    window.matchMedia('(min-width: 820px)').addEventListener('change', function (e) {
      if (e.matches) setMenu(false);
    });
  }

  /* ----------------------------------------------------------
     3. REVEALS + PARALLAX
     Reduced motion → reveal everything immediately, no parallax.
     ---------------------------------------------------------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  if (prefersReduced) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
    return; // skip all animation wiring
  }

  var lenis;
  function initLenis() {
    if (typeof Lenis === 'undefined') return;

    lenis = new Lenis({
      duration: 1.2,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      smoothTouch: false
    });

    lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add(function (time) {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);
  }

  function initCustomCursor() {
    var cursorEl = document.getElementById('customCursor');
    if (!cursorEl) return;

    var hasFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!hasFinePointer) return;

    var xTo = gsap.quickTo(cursorEl, "x", { duration: 0.15, ease: "power3.out" });
    var yTo = gsap.quickTo(cursorEl, "y", { duration: 0.15, ease: "power3.out" });

    window.addEventListener('mousemove', function (e) {
      xTo(e.clientX);
      yTo(e.clientY);
    });

    document.addEventListener('mouseenter', function () {
      cursorEl.style.opacity = '1';
    });
    document.addEventListener('mouseleave', function () {
      cursorEl.style.opacity = '0';
    });

    var hoverSelectors = 'a, button, select, input, textarea, [role="button"], .hamburger, .btn';
    var darkSelectors = '.ticker, .site-footer, .btn--outline.header__book';
    
    document.addEventListener('mouseover', function (e) {
      if (e.target.closest(hoverSelectors)) {
        cursorEl.classList.add('is-hovering');
      } else {
        cursorEl.classList.remove('is-hovering');
      }

      if (e.target.closest(darkSelectors)) {
        cursorEl.classList.add('is-dark-bg');
      } else {
        cursorEl.classList.remove('is-dark-bg');
      }
    });
  }

  function initWithGSAP() {
    gsap.registerPlugin(ScrollTrigger);

    // Initialize Lenis smooth scroll and custom cursor
    initLenis();
    initCustomCursor();

    // Hero wordmark — SplitText per-word reveal.
    initWordmark();

    // Staggered fade-up reveals — slow, never bouncy.
    reveals.forEach(function (el) {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: function () { el.classList.add('is-visible'); }
      });
    });

    // Subtle parallax depth on any [data-parallax] element.
    gsap.utils.toArray('[data-parallax]').forEach(function (el) {
      var depth = parseFloat(el.getAttribute('data-parallax')) || 0;
      gsap.to(el, {
        yPercent: depth * 100,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      });
    });
  }

  /* ----------------------------------------------------------
     3b. HERO WORDMARK — GSAP SplitText word reveal.
     Each word is wrapped in an overflow:hidden mask and slides up
     from below, one after another (sequential stagger).
     ---------------------------------------------------------- */
  function initWordmark() {
    var wm = document.getElementById('hero-wordmark');
    if (!wm) return;

    // SplitText missing (CDN blocked) → just show the wordmark as-is.
    if (typeof SplitText === 'undefined') {
      wm.classList.add('is-ready');
      return;
    }

    gsap.registerPlugin(SplitText);

    // Split into words; `mask: 'words'` wraps each word in its own
    // overflow:hidden container so the upward slide is clipped.
    var split = new SplitText(wm, {
      type: 'words',
      wordsClass: 'wordmark__word',
      mask: 'words'
    });

    // Masks now exist — safe to reveal (no pre-animation flash).
    wm.classList.add('is-ready');

    gsap.from(split.words, {
      yPercent: 115,          // start fully below the mask edge
      duration: 1.1,
      ease: 'power3.out',
      stagger: 0.18,          // word after word
      delay: 0.15
    });
  }

  // IntersectionObserver fallback if GSAP fails to load from CDN.
  function initFallbackReveals() {
    // No GSAP at all → show the wordmark statically.
    var wm = document.getElementById('hero-wordmark');
    if (wm) wm.classList.add('is-ready');

    if (!('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ----------------------------------------------------------
     4. MARQUEE — CSS animation runs on its own. We only need to
     guarantee pause-on-hover works even via keyboard focus, and
     keep speed constant. The CSS `:hover` rule already pauses it;
     here we add focus/touch parity without any library.
     ---------------------------------------------------------- */
  function initTicker() {
    var ticker = document.querySelector('.ticker');
    var track = document.getElementById('tickerTrack');
    if (!ticker || !track) return;

    // Pause when the strip (or anything inside) receives keyboard focus.
    ticker.addEventListener('focusin', function () {
      track.style.animationPlayState = 'paused';
    });
    ticker.addEventListener('focusout', function () {
      track.style.animationPlayState = '';
    });
  }

  // Boot once DOM + (deferred) GSAP scripts are ready.
  window.addEventListener('load', function () {
    if (window.gsap && window.ScrollTrigger) {
      initWithGSAP();
    } else {
      initFallbackReveals();
    }
    initTicker();
  });
})();
