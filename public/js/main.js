/*
 * Halcyon Atlas: interactions and scroll-driven 3D motion.
 *
 * - Works without animation: navigation, filters and image fallbacks run first.
 * - All motion lives inside gsap.matchMedia() blocks gated on
 *   `prefers-reduced-motion: no-preference`, so it is skipped (and reverted live)
 *   for people who prefer reduced motion.
 * - Only transforms and opacity are animated, which keeps it on the compositor at 60fps.
 */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------------------------------------------------------------------- */
  /* Images: fade in when loaded, show branded fallback if they fail        */
  /* ---------------------------------------------------------------------- */
  function initImages() {
    $$('.media img').forEach((img) => {
      const media = img.closest('.media');
      const loaded = () => img.classList.add('is-loaded');
      const failed = () => {
        img.classList.add('is-broken');
        if (media) media.classList.add('is-broken');
      };
      if (img.complete) {
        if (img.naturalWidth > 0) loaded();
        else if (img.currentSrc || img.src) failed();
      } else {
        img.addEventListener('load', loaded, { once: true });
        img.addEventListener('error', failed, { once: true });
      }
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Header: solid after scrolling, hides on the way down, returns going up */
  /* ---------------------------------------------------------------------- */
  function initHeader() {
    const header = $('[data-header]');
    if (!header) return;
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 40);
      if (!root.classList.contains('nav-open')) {
        if (y > lastY + 6 && y > 420) header.classList.add('is-hidden');
        else if (y < lastY - 6 || y <= 420) header.classList.remove('is-hidden');
      }
      if (Math.abs(y - lastY) > 6) lastY = y;
      ticking = false;
    };

    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
    update();
  }

  /* ---------------------------------------------------------------------- */
  /* Mobile navigation overlay                                              */
  /* ---------------------------------------------------------------------- */
  function initNav() {
    const toggle = $('[data-nav-toggle]');
    const nav = $('[data-nav]');
    if (!toggle || !nav) return;
    const label = $('.sr-only', toggle);

    const isOpen = () => root.classList.contains('nav-open');
    const setOpen = (open) => {
      root.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      label.textContent = open ? 'Close menu' : 'Open menu';
      if (open) setTimeout(() => { const first = $('.nav-link', nav); if (first) first.focus(); }, 350);
    };

    toggle.addEventListener('click', () => setOpen(!isOpen()));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });

    // Escape closes; Tab is kept inside the open menu.
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.focus();
      } else if (e.key === 'Tab') {
        const focusables = [toggle, ...$$('a', nav)];
        const i = focusables.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          focusables[focusables.length - 1].focus();
        } else if (!e.shiftKey && i === focusables.length - 1) {
          e.preventDefault();
          focusables[0].focus();
        }
      }
    });

    window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
      if (e.matches && isOpen()) setOpen(false);
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Destination filter                                                     */
  /* ---------------------------------------------------------------------- */
  function initFilter() {
    const bar = $('[data-filter]');
    if (!bar) return;
    const cards = $$('[data-region]');
    const status = $('[data-filter-status]');

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-value]');
      if (!btn) return;
      const value = btn.dataset.filterValue;
      $$('[data-filter-value]', bar).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));

      const shown = [];
      cards.forEach((card) => {
        const match = value === 'all' || card.dataset.region === value;
        card.hidden = !match;
        if (match) shown.push(card);
      });

      if (status) {
        const where = value === 'all' ? '' : ` in ${btn.textContent.trim()}`;
        status.textContent = `Showing ${shown.length} destination${shown.length === 1 ? '' : 's'}${where}.`;
      }

      if (window.gsap && root.classList.contains('motion-ok')) {
        shown.forEach((c) => { c.dataset.revealed = '1'; });
        window.gsap.fromTo(
          shown,
          { opacity: 0, y: 40, rotationX: -10, transformPerspective: 1000 },
          { opacity: 1, y: 0, rotationX: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, overwrite: true }
        );
      }
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Showcase progress bar (native horizontal scroll mode)                  */
  /* ---------------------------------------------------------------------- */
  function initShowcaseProgress() {
    const section = $('[data-showcase]');
    if (!section) return;
    const viewport = $('[data-showcase-viewport]', section);
    const bar = $('[data-showcase-bar]', section);
    const update = () => {
      if (section.classList.contains('is-pinned')) return;
      const max = viewport.scrollWidth - viewport.clientWidth;
      const p = max > 0 ? viewport.scrollLeft / max : 1;
      bar.style.transform = `scaleX(${Math.max(0.08, p)})`;
    };
    viewport.addEventListener('scroll', update, { passive: true });
    update();
  }

  /** Wraps each word of an element in a span (once) and returns the spans. */
  function splitWords(el) {
    if (!el.dataset.split) {
      const words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      words.forEach((w, i) => {
        const span = document.createElement('span');
        span.className = 'word';
        span.textContent = i < words.length - 1 ? `${w} ` : w;
        el.appendChild(span);
      });
      el.dataset.split = '1';
    }
    return $$('.word', el);
  }

  /* Run the non-animated essentials first. */
  initImages();
  initHeader();
  initNav();
  initFilter();
  initShowcaseProgress();

  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) {
    root.classList.remove('motion-ok');
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  window.__halcyonMotion = true;

  const MOTION = '(prefers-reduced-motion: no-preference)';
  const mm = gsap.matchMedia();

  /* ---------------------------------------------------------------------- */
  /* 1. Pinned 3D destination carousel (desktop). Created first so later    */
  /*    triggers account for the pin spacing.                               */
  /* ---------------------------------------------------------------------- */
  mm.add(`${MOTION} and (min-width: 1024px)`, () => {
    const section = $('[data-showcase]');
    if (!section) return undefined;
    const viewport = $('[data-showcase-viewport]', section);
    const track = $('[data-showcase-track]', section);
    const bar = $('[data-showcase-bar]', section);
    const items = $$('.showcase-item', track);
    const cards = items.map((li) => $('[data-showcase-card]', li));

    section.classList.add('is-pinned');
    viewport.scrollLeft = 0;

    let padL = 0;
    let padR = 0;
    let metrics = [];
    const measure = () => {
      const cs = getComputedStyle(viewport);
      padL = parseFloat(cs.paddingLeft);
      padR = parseFloat(cs.paddingRight);
      metrics = items.map((li) => ({ left: li.offsetLeft, width: li.offsetWidth }));
    };
    const distance = () => Math.max(0, track.scrollWidth - (viewport.clientWidth - padL - padR));

    const setters = cards.map((c) => ({
      ry: gsap.quickSetter(c, 'rotationY', 'deg'),
      z: gsap.quickSetter(c, 'z', 'px'),
      o: gsap.quickSetter(c, 'opacity'),
    }));

    // Cards turn toward the viewer as they approach the centre, like pages in a book.
    const update3d = () => {
      const x = gsap.getProperty(track, 'x');
      const half = window.innerWidth / 2;
      metrics.forEach((m, i) => {
        const centre = padL + x + m.left + m.width / 2;
        const offset = gsap.utils.clamp(-1.4, 1.4, (centre - half) / half);
        setters[i].ry(offset * -24);
        setters[i].z(-Math.abs(offset) * 180);
        setters[i].o(1 - Math.min(Math.abs(offset), 1.4) * 0.28);
      });
    };

    measure();
    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      onUpdate: update3d,
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefreshInit: measure,
        onRefresh: update3d,
        onUpdate: (self) => gsap.set(bar, { scaleX: Math.max(0.08, self.progress) }),
      },
    });
    update3d();

    return () => {
      section.classList.remove('is-pinned');
      gsap.set(cards, { clearProps: 'transform,opacity' });
    };
  });

  /* ---------------------------------------------------------------------- */
  /* 2. Core motion (all screen sizes)                                      */
  /* ---------------------------------------------------------------------- */
  mm.add(MOTION, () => {
    root.classList.add('motion-ok');

    /* Home hero: intro, then a scroll-driven "fly-through" in 3D. */
    const hero = $('[data-hero]');
    if (hero) {
      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .fromTo('[data-hero-bg]', { scale: 1.3 }, { scale: 1.05, duration: 2.8 }, 0)
        .fromTo('[data-hero-line]',
          { yPercent: 115, rotationX: -55, opacity: 0 },
          { yPercent: 0, rotationX: 0, opacity: 1, duration: 1.6, stagger: 0.12 }, 0.25)
        .fromTo('[data-hero-item]', { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, stagger: 0.12 }, 0.8);

      const tl = gsap.timeline({
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
      });
      // The landscape tips back and away while the headline recedes into depth.
      tl.to('[data-hero-scene]', { rotationX: 14, scale: 1.12, yPercent: 10, ease: 'none' }, 0)
        .to('[data-hero-content]', { yPercent: -30, z: -320, rotationX: 18, opacity: 0, ease: 'none' }, 0)
        .to('[data-hero-glow]', { opacity: 0, ease: 'none' }, 0);
      // Mist layers rise at different speeds, set by their depth value.
      $$('[data-hero-mist]', hero).forEach((layer) => {
        const depth = parseFloat(layer.dataset.heroMist) || 0.5;
        tl.to(layer, { yPercent: -45 * depth, scale: 1 + 0.35 * depth, ease: 'none' }, 0);
      });
    }

    /* Inner-page heroes: zoom-settle intro, then parallax on scroll. */
    const pageHero = $('[data-page-hero]');
    if (pageHero) {
      const media = $('[data-page-hero-media]', pageHero);
      const content = $('[data-page-hero-content]', pageHero);
      gsap.fromTo(media, { scale: 1.2 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
      gsap.fromTo(content.children,
        { opacity: 0, y: 40, rotationX: -25, transformPerspective: 900, transformOrigin: '50% 100%' },
        { opacity: 1, y: 0, rotationX: 0, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.15 });
      const st = { trigger: pageHero, start: 'top top', end: 'bottom top', scrub: true };
      gsap.to(media, { yPercent: 14, ease: 'none', scrollTrigger: st });
      gsap.to(content, { yPercent: -28, opacity: 0, ease: 'none', scrollTrigger: { ...st } });
    }

    /* Generic reveal: rise and un-tilt toward the viewer. */
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => {
        const els = batch.filter((el) => !el.dataset.revealed);
        els.forEach((el) => { el.dataset.revealed = '1'; });
        gsap.fromTo(els,
          { opacity: 0, y: 56, rotationX: -14, transformPerspective: 1000, transformOrigin: '50% 0%' },
          { opacity: 1, y: 0, rotationX: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, overwrite: 'auto' });
      },
    });

    /* Cards that swing in on the Y axis, like opening doors. */
    ScrollTrigger.batch('[data-flip]', {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.fromTo(batch,
        { opacity: 0, rotationY: -65, z: -220, transformOrigin: '0% 50%' },
        { opacity: 1, rotationY: 0, z: 0, duration: 1.5, ease: 'expo.out', stagger: 0.12 }),
    });

    /* Statement text lights up word by word as you scroll. */
    $$('[data-words]').forEach((el) => {
      gsap.fromTo(splitWords(el), { opacity: 0.14 }, {
        opacity: 1,
        ease: 'none',
        stagger: 0.05,
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: true },
      });
    });

    /* Layered collages: each image moves at a speed set by its depth. */
    $$('[data-collage]').forEach((collage) => {
      $$('[data-depth]', collage).forEach((el) => {
        const d = parseFloat(el.dataset.depth) || 1;
        gsap.fromTo(el,
          { y: 70 * d, rotationX: 8, rotation: -1.5 * d, transformPerspective: 1200 },
          { y: -70 * d, rotationX: -8, rotation: 1.5 * d, ease: 'none',
            scrollTrigger: { trigger: collage, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });

    /* Background parallax inside clipped frames. */
    $$('[data-parallax-img]').forEach((el) => {
      gsap.fromTo(el, { yPercent: -8 }, {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });

    /* Package images open from a clipped frame and turn toward the reader. */
    $$('[data-reveal-media]').forEach((el) => {
      const flip = el.closest('.pkg-row--flip') ? -1 : 1;
      gsap.fromTo(el,
        { clipPath: 'inset(14% 12% 14% 12% round 22px)', rotationY: 14 * flip, transformPerspective: 1400 },
        { clipPath: 'inset(0% 0% 0% 0% round 22px)', rotationY: 0, duration: 1.8, ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });

    return () => {
      // Allow elements to reveal again if motion is re-enabled.
      $$('[data-revealed]').forEach((el) => delete el.dataset.revealed);
    };
  });

  /* ---------------------------------------------------------------------- */
  /* 3. Pointer-driven depth (mouse / trackpad only)                        */
  /* ---------------------------------------------------------------------- */
  mm.add(`${MOTION} and (hover: hover) and (pointer: fine)`, () => {
    const cleanups = [];

    // Hero layers drift against the cursor at different strengths.
    const hero = $('[data-hero]');
    if (hero) {
      const layers = [
        [$('[data-hero-bg]', hero), 18],
        ...$$('[data-hero-mist]', hero).map((m) => [m, 60 * (parseFloat(m.dataset.heroMist) || 0.5)]),
        [$('[data-hero-content]', hero), -14],
      ].map(([el, amount]) => ({
        x: gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3' }),
        y: gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3' }),
        amount,
      }));
      const sceneTurn = gsap.quickTo('[data-hero-scene]', 'rotationY', { duration: 1.6, ease: 'power3' });
      const onMove = (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        layers.forEach((l) => { l.x(-nx * l.amount); l.y(-ny * l.amount); });
        sceneTurn(nx * 3);
      };
      hero.addEventListener('pointermove', onMove);
      cleanups.push(() => hero.removeEventListener('pointermove', onMove));
    }

    // Cards tilt toward the pointer with a soft moving highlight.
    $$('[data-tilt]').forEach((el) => {
      const rx = gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power3' });
      const ry = gsap.quickTo(el, 'rotationY', { duration: 0.7, ease: 'power3' });
      gsap.set(el, { transformPerspective: 1000 });
      const move = (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        ry((px - 0.5) * 10);
        rx((0.5 - py) * 8);
        el.style.setProperty('--mx', `${px * 100}%`);
        el.style.setProperty('--my', `${py * 100}%`);
      };
      const leave = () => { rx(0); ry(0); };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      cleanups.push(() => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      });
    });

    return () => cleanups.forEach((fn) => fn());
  });

  /* Reduced motion: show everything in its final state. */
  mm.add('(prefers-reduced-motion: reduce)', () => {
    root.classList.remove('motion-ok');
  });

  // Recalculate trigger positions once fonts and images have settled.
  window.addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
