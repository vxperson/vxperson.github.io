/* The page background: circuit traces with light running through them.
   Three canvases keep it cheap: a tiny one stretched to fit for the drifting color,
   one for the traces, drawn once and then only moved, and one for the moving light. */
(() => {
  'use strict';
  const [glowCanvas, traceCanvas, canvas] = document.querySelectorAll('.backdrop canvas');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const glow = glowCanvas.getContext('2d');
  const trace = traceCanvas.getContext('2d');

  const root = document.documentElement;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = { x: -999, y: -999 };
  const LANE = 13;
  let w = 0, h = 0, period = 0, traces = [], all = null, pulses = [], colors = [];
  let frame = 0, last = 0, clock = 0;

  // Buses of parallel lanes: straight, a 45 degree jog, straight again
  const build = () => {
    traces = [];
    all = new Path2D();
    const rand = (a, b) => a + Math.random() * (b - a);
    const buses = Math.round((w * period) / 95000);
    for (let n = 0; n < buses; n++) {
      const flip = Math.random() < 0.45; // horizontal instead of vertical
      const [across, along] = flip ? [period, w] : [w, period];
      const lanes = Math.ceil(rand(1, 5));
      const x = rand(0, across), start = rand(-0.1, 0.7) * along;
      const jog = rand(40, 190) * (Math.random() < 0.5 ? -1 : 1);
      const first = rand(90, 340), second = rand(90, 420);
      for (let k = 0; k < lanes; k++) {
        const o = k * LANE, bend = start + first - Math.sign(jog) * o * 0.414;
        const from = start + rand(0, 50), to = bend + Math.abs(jog) + second + rand(-40, 40);
        const pts = [[x + o, from], [x + o, bend], [x + o + jog, bend + Math.abs(jog)], [x + o + jog, to]].map(([a, b]) => (flip ? [b, a] : [a, b]));
        const path = new Path2D();
        pts.forEach(([a, b], i) => (i ? path.lineTo(a, b) : path.moveTo(a, b)));
        all.addPath(path);
        [pts[0], pts[3]].forEach(([a, b]) => { all.moveTo(a + 3, b); all.arc(a, b, 3, 0, Math.PI * 2); });
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        traces.push({ path, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], length: bend - from + Math.abs(jog) * Math.SQRT2 + to - bend - Math.abs(jog) });
      }
    }
    pulses = Array.from({ length: Math.min(26, Math.ceil(traces.length / 4)) }, () => spawn(true));
  };

  const spawn = (early) => {
    const trace = traces[Math.floor(Math.random() * traces.length)];
    return { trace, at: early ? Math.random() * trace.length : -Math.random() * 500, speed: 110 + Math.random() * 190, tail: 50 + Math.random() * 90, color: Math.floor(Math.random() * 3) };
  };

  const drawTraces = () => {
    // Two copies, so sliding up by one period lands on the same picture
    traceCanvas.width = Math.round(w * dpr);
    traceCanvas.height = Math.round(period * 2 * dpr);
    trace.strokeStyle = colors[0];
    trace.globalAlpha = root.dataset.theme === 'light' ? 0.13 : 0.1;
    [0, period].forEach((y) => {
      trace.setTransform(dpr, 0, 0, dpr, 0, y * dpr);
      trace.stroke(all);
    });
  };

  const drawGlow = () => {
    const gw = glowCanvas.width, gh = glowCanvas.height, size = Math.max(gw, gh), drift = window.scrollY / 1400;
    glow.clearRect(0, 0, gw, gh);
    [[2, 0.14, 0.12, 0.5, 0.27], [0, 0.96, 0.85, 0.48, 0.25], [1, 0.55, 1.05, 0.4, 0.15]].forEach(([color, x, y, r, alpha], i) => {
      const gx = (x + Math.sin(clock * (0.09 + i * 0.02) + i * 2) * 0.13) * gw;
      const gy = (y + Math.cos(clock * (0.07 + i * 0.02) + i) * 0.1 + Math.sin(drift + i * 2.1) * 0.16) * gh;
      const fill = glow.createRadialGradient(gx, gy, 0, gx, gy, size * r);
      fill.addColorStop(0, colors[color]);
      fill.addColorStop(0.5, colors[color] + '5c');
      fill.addColorStop(1, colors[color] + '00');
      glow.globalAlpha = alpha;
      glow.fillStyle = fill;
      glow.fillRect(0, 0, gw, gh);
    });
  };

  let dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    h = height;
    // Keep the drawing on height changes unless it no longer fits
    if (width !== w || height > period) { w = width; period = Math.round(height * 1.4); build(); drawTraces(); }
    glowCanvas.width = 128;
    glowCanvas.height = Math.max(1, Math.round(128 * height / width));
  };

  const readColors = () => {
    const css = getComputedStyle(root);
    colors = ['--c1', '--c2', '--c3'].map((n) => css.getPropertyValue(n).trim());
  };

  const draw = (dt) => {
    ctx.clearRect(0, 0, w, h);
    const shift = -((Math.max(0, window.scrollY) * 0.22) % period);
    clock += dt;
    drawGlow();
    traceCanvas.style.transform = `translateY(${shift}px)`;
    pulses.forEach((p, i) => {
      p.at += p.speed * dt;
      if (p.at - p.tail > p.trace.length) pulses[i] = spawn(false);
    });
    for (const y of [shift, shift + period]) {
      if (y > h || y + period < 0) continue;
      ctx.save();
      ctx.translate(0, y);
      if (mouse.x > -999) { // traces near the cursor light up
        const my = mouse.y - y, R = 300;
        const spot = ctx.createRadialGradient(mouse.x, my, 0, mouse.x, my, R);
        spot.addColorStop(0, colors[1]);
        spot.addColorStop(1, colors[0] + '00');
        ctx.strokeStyle = spot;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.6;
        traces.forEach(({ path, box }) => {
          if (box[0] < mouse.x + R && box[2] > mouse.x - R && box[1] < my + R && box[3] > my - R) ctx.stroke(path);
        });
      }
      ctx.lineCap = 'round';
      pulses.forEach((p) => {
        if (p.at < 0) return;
        // A dash as long as the tail, slid along the trace
        const head = Math.min(p.at, p.trace.length), tail = Math.max(0, p.at - p.tail);
        ctx.strokeStyle = colors[p.color];
        [[1, 5, 0.12], [1, 1.6, 0.4], [0.35, 2, 0.85]].forEach(([part, width, alpha]) => {
          const from = head - (head - tail) * part;
          if (head - from < 0.5) return;
          ctx.setLineDash([head - from, p.trace.length * 2]);
          ctx.lineDashOffset = -from;
          ctx.lineWidth = width;
          ctx.globalAlpha = alpha;
          ctx.stroke(p.trace.path);
        });
      });
      ctx.restore();
    }
  };

  const loop = (ms) => {
    frame = 0;
    draw(Math.min((ms - last) / 1000, 0.05));
    last = ms;
    run();
  };
  const run = () => {
    if (still.matches) { draw(0); return; }
    if (!frame && !document.hidden) frame = requestAnimationFrame(loop);
  };

  readColors();
  resize();
  new MutationObserver(() => { readColors(); drawTraces(); run(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-scheme'] });
  // Resizing wipes a canvas, so redraw before the browser paints or it flickers
  new ResizeObserver(() => { resize(); draw(0); run(); }).observe(canvas);
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', run);
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || still.matches) return;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  }, { passive: true });
  root.addEventListener('pointerleave', () => { mouse.x = -999; });
  run();
})();
