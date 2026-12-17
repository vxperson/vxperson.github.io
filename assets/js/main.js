/* vxperson.com — small, dependency-free interactions */
(() => {
  'use strict';

  const root = document.documentElement;
  const THEME_KEY = 'vx-theme';

  /* ------------------------------------------------------------------------
     Theme toggle
     ------------------------------------------------------------------------ */

  const themeToggle = document.querySelector('.theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const currentTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');

  const syncThemeUI = () => {
    const theme = currentTheme();
    const next = theme === 'dark' ? 'light' : 'dark';
    if (themeToggle) {
      const label = next === 'light' ? 'Switch to light theme' : 'Switch to dark theme';
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#07090c' : '#f5f6f3');
    }
  };

  syncThemeUI();

  themeToggle?.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (err) {
      /* private mode / storage disabled — theme still switches for this page */
    }
    syncThemeUI();
  });

  const lightMq = window.matchMedia('(prefers-color-scheme: light)');
  const onSchemeChange = (event) => {
    let stored = null;
    try {
      stored = localStorage.getItem(THEME_KEY);
    } catch (err) {
      /* ignore */
    }
    if (stored === 'light' || stored === 'dark') return;
    root.dataset.theme = event.matches ? 'light' : 'dark';
    syncThemeUI();
  };

  if (typeof lightMq.addEventListener === 'function') {
    lightMq.addEventListener('change', onSchemeChange);
  } else if (typeof lightMq.addListener === 'function') {
    lightMq.addListener(onSchemeChange);
  }

  /* ------------------------------------------------------------------------
     Header state + mobile navigation
     ------------------------------------------------------------------------ */

  const header = document.querySelector('.site-header');
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');

  const onScroll = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const setNav = (open) => {
    nav?.classList.toggle('is-open', open);
    header?.classList.toggle('menu-open', open);
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
  };

  navToggle?.addEventListener('click', () => {
    setNav(!nav?.classList.contains('is-open'));
  });

  nav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setNav(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav?.classList.contains('is-open')) {
      setNav(false);
      navToggle?.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (nav?.classList.contains('is-open') && header && !header.contains(event.target)) {
      setNav(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 860 && nav?.classList.contains('is-open')) setNav(false);
  });

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */

  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     cyan1de screenshot carousel + lightbox
     ------------------------------------------------------------------------ */

  const carousel = document.querySelector('[data-carousel]');

  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('.carousel__slide'));
    const dots = Array.from(carousel.querySelectorAll('[data-slide]'));
    const caption = carousel.querySelector('[data-carousel-caption]');
    const expandBtn = carousel.querySelector('.carousel__expand');
    const lightbox = document.getElementById('lightbox');
    const lbImg = lightbox?.querySelector('.lightbox__img');
    const lbCaption = lightbox?.querySelector('.lightbox__caption');
    const lbCount = lightbox?.querySelector('[data-lightbox-count]');
    const lbClose = lightbox?.querySelector('.lightbox__close');
    const lbPrev = lightbox?.querySelector('[data-lightbox-prev]');
    const lbNext = lightbox?.querySelector('[data-lightbox-next]');
    let index = 0;

    const updateLightbox = () => {
      if (!lightbox || !lbImg) return;
      const slide = slides[index];
      const img = slide?.querySelector('img');
      if (!img) return;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      if (lbCaption) lbCaption.textContent = slide.dataset.caption || img.alt;
      if (lbCount) lbCount.textContent = `${index + 1} / ${slides.length}`;
    };

    const render = (next) => {
      index = (next + slides.length) % slides.length;
      slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
      dots.forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-pressed', String(active));
      });
      if (caption) caption.textContent = slides[index]?.dataset.caption || '';
      if (lightbox?.open) updateLightbox();
    };

    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => render(i));
    });

    carousel.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        render(index + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        render(index - 1);
      }
    });

    const openLightbox = () => {
      if (!lightbox || typeof lightbox.showModal !== 'function') {
        const img = slides[index]?.querySelector('img');
        if (img) window.open(img.currentSrc || img.src, '_blank', 'noopener');
        return;
      }
      updateLightbox();
      if (!lightbox.open) lightbox.showModal();
    };

    expandBtn?.addEventListener('click', openLightbox);
    lbClose?.addEventListener('click', () => lightbox?.close());
    lbPrev?.addEventListener('click', () => render(index - 1));
    lbNext?.addEventListener('click', () => render(index + 1));

    lightbox?.addEventListener('click', (event) => {
      if (event.target === lightbox) lightbox.close();
    });

    lightbox?.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        render(index - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        render(index + 1);
      }
    });

    lightbox?.addEventListener('close', () => expandBtn?.focus());
  }

  /* ------------------------------------------------------------------------
     Footer year
     ------------------------------------------------------------------------ */

  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
