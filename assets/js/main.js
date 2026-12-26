/* vxperson.com: small, dependency-free interactions */
(() => {
  'use strict';

  const root = document.documentElement;
  const THEME_KEY = 'vx-theme';
  const SCHEME_KEY = 'vx-scheme';
  const SCHEMES = ['ember', 'moss', 'harbor', 'plum', 'graphite'];
  const SCHEME_NAMES = {
    ember: 'Ember',
    moss: 'Moss',
    harbor: 'Harbor',
    plum: 'Plum',
    graphite: 'Graphite',
  };

  /* ------------------------------------------------------------------------
     Theme toggle and color scheme picker
     ------------------------------------------------------------------------ */

  const themeToggle = document.querySelector('.theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const schemePicker = document.querySelector('.scheme-picker');
  const schemeToggle = document.querySelector('.scheme-toggle');
  const schemePop = document.getElementById('scheme-pop');
  const schemeOptions = Array.from(document.querySelectorAll('[data-scheme-option]'));
  const schemeStatus = document.querySelector('[data-scheme-status]');

  const currentTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');
  const currentScheme = () => (SCHEMES.includes(root.dataset.scheme) ? root.dataset.scheme : 'harbor');

  const syncThemeUI = () => {
    const theme = currentTheme();
    const next = theme === 'dark' ? 'light' : 'dark';
    if (themeToggle) {
      const label = next === 'light' ? 'Switch to light theme' : 'Switch to dark theme';
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }
    if (themeMeta) {
      const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
      themeMeta.setAttribute('content', bg || (theme === 'dark' ? '#06121f' : '#eaf3fb'));
    }
  };

  const syncSchemeUI = (announce = false) => {
    const scheme = currentScheme();
    schemeOptions.forEach((option) => {
      option.setAttribute('aria-pressed', String(option.dataset.schemeOption === scheme));
    });
    if (announce && schemeStatus) {
      schemeStatus.textContent = `${SCHEME_NAMES[scheme] || scheme} color scheme selected.`;
    }
  };

  const setSchemePop = (open) => {
    schemePop?.classList.toggle('is-open', open);
    schemeToggle?.setAttribute('aria-expanded', String(open));
  };

  syncThemeUI();
  syncSchemeUI();

  themeToggle?.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (err) {
      /* storage disabled: theme still switches for this page */
    }
    syncThemeUI();
  });

  schemeToggle?.addEventListener('click', () => {
    const open = !schemePop?.classList.contains('is-open');
    if (open) setNav(false);
    setSchemePop(open);
  });

  schemeOptions.forEach((option) => {
    option.addEventListener('click', () => {
      const next = option.dataset.schemeOption;
      if (!SCHEMES.includes(next)) return;
      root.dataset.scheme = next;
      try {
        localStorage.setItem(SCHEME_KEY, next);
      } catch (err) {
        /* storage disabled: scheme still switches for this page */
      }
      syncSchemeUI(true);
      syncThemeUI();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && schemePop?.classList.contains('is-open')) {
      setSchemePop(false);
      schemeToggle?.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (schemePop?.classList.contains('is-open') && schemePicker && !schemePicker.contains(event.target)) {
      setSchemePop(false);
    }
  });

  const lightMq = window.matchMedia('(prefers-color-scheme: light)');
  const onSystemThemeChange = (event) => {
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
    lightMq.addEventListener('change', onSystemThemeChange);
  } else if (typeof lightMq.addListener === 'function') {
    lightMq.addListener(onSystemThemeChange);
  }

  /* ------------------------------------------------------------------------
     Header state and mobile navigation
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
    const open = !nav?.classList.contains('is-open');
    if (open) setSchemePop(false);
    setNav(open);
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
     Reveal on scroll
     ------------------------------------------------------------------------ */

  const motion = root.classList.contains('motion');
  const revealEls = document.querySelectorAll('.reveal');

  if (motion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     Scroll scenes: write progress (0 to 1) to --p and the current beat to
     data-beat. The CSS default is the finished state, so without this
     script every scene is still complete.
     ------------------------------------------------------------------------ */

  if (motion) {
    const scenes = Array.from(document.querySelectorAll('[data-scene], [data-drift]')).map((el) => ({
      el,
      beats: Number(el.dataset.scene) || 0,
      items: el.querySelectorAll('.beats > li'),
      value: null,
    }));
    let ticking = false;

    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      let moving = false;
      scenes.forEach((scene) => {
        const box = scene.el.getBoundingClientRect();
        const near = box.bottom > -vh && box.top < vh * 2;
        if (!near && scene.value !== null) return;
        const raw = scene.beats ? -box.top / Math.max(1, box.height - vh) : (vh - box.top) / (vh + box.height);
        const target = Math.min(1, Math.max(0, raw));
        const gap = scene.value === null ? 0 : target - scene.value;
        scene.value = Math.abs(gap) < 0.0008 ? target : target - gap * 0.82; // ease, so wheel steps feel smooth
        if (scene.value !== target) moving = true;
        scene.el.style.setProperty('--p', scene.value.toFixed(4));
        if (!scene.beats) return;
        const beat = Math.min(scene.beats - 1, Math.floor(scene.value * scene.beats));
        if (scene.el.dataset.beat !== String(beat)) {
          scene.el.dataset.beat = beat;
          scene.items.forEach((item, i) => item.classList.toggle('is-on', i === beat));
        }
      });
      if (moving) request();
    };
    const request = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    update();
    scenes.forEach((scene) => scene.items.forEach((item, i) => item.classList.toggle('is-on', String(i) === scene.el.dataset.beat)));
  }

  /* ------------------------------------------------------------------------
     Hub: project links and panels steer the stack (see scene.js)
     ------------------------------------------------------------------------ */

  const focusLayer = (layer) => {
    root.dataset.layer = layer;
    window.vxStack?.focus(layer);
  };

  // Back to the panel in view, or to the whole stack at the top of the page
  const focusCurrent = () => focusLayer(Number(document.querySelector('.layer.is-current')?.dataset.layer ?? -1));

  document.querySelectorAll('.index a[data-layer]').forEach((link) => {
    const layer = Number(link.dataset.layer);
    link.addEventListener('pointerenter', () => focusLayer(layer));
    link.addEventListener('focus', () => focusLayer(layer));
    link.addEventListener('pointerleave', focusCurrent);
    link.addEventListener('blur', focusCurrent);
  });

  const panels = document.querySelectorAll('.layer[data-layer]');
  if (panels.length) {
    const panelObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-current', entry.isIntersecting);
      });
      focusCurrent();
    }, { rootMargin: '-50% 0px -50% 0px' });
    panels.forEach((panel) => panelObserver.observe(panel));
  }

  /* ------------------------------------------------------------------------
     Cursor light and magnetic buttons
     ------------------------------------------------------------------------ */

  if (motion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', (event) => {
      root.style.setProperty('--mx', `${event.clientX}px`);
      root.style.setProperty('--my', `${event.clientY}px`);
    }, { passive: true });
    document.querySelectorAll('.btn').forEach((button) => {
      button.addEventListener('pointermove', (event) => {
        const box = button.getBoundingClientRect();
        button.style.translate = `${(event.clientX - box.left - box.width / 2) * 0.18}px ${(event.clientY - box.top - box.height / 2) * 0.28}px`;
      });
      button.addEventListener('pointerleave', () => { button.style.translate = ''; });
    });
  }

  /* ------------------------------------------------------------------------
     Copy buttons
     ------------------------------------------------------------------------ */

  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.parentElement.querySelector('code').textContent);
        button.textContent = 'Copied';
      } catch (err) {
        button.textContent = 'Select and copy';
      }
      setTimeout(() => { button.textContent = 'Copy'; }, 1800);
    });
  });

  /* ------------------------------------------------------------------------
     cyan1de screenshot gallery and lightbox
     ------------------------------------------------------------------------ */

  const gallery = document.querySelector('[data-gallery]');

  if (gallery) {
    const slides = Array.from(gallery.querySelectorAll('.gallery__slide'));
    const thumbs = Array.from(gallery.querySelectorAll('[data-slide]'));
    const caption = gallery.querySelector('[data-gallery-caption]');
    const expandBtn = gallery.querySelector('[data-gallery-expand]');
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
      thumbs.forEach((thumb, i) => {
        const active = i === index;
        thumb.classList.toggle('is-active', active);
        thumb.setAttribute('aria-pressed', String(active));
      });
      if (caption) caption.textContent = slides[index]?.dataset.caption || '';
      if (lightbox?.open) updateLightbox();
    };

    thumbs.forEach((thumb, i) => {
      thumb.addEventListener('click', () => render(i));
    });

    gallery.addEventListener('keydown', (event) => {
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
