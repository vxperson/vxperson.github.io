/* The stack: five glass slabs, one per layer of a computer, drawn in one fragment shader.
   Slab order, bottom to top: flint, nexec-lgc, nexec, hibrid, cyan1de. */
(() => {
  'use strict';
  const canvas = document.querySelector('canvas[data-stack]');
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return; // the CSS stack stays visible

  const N = 5;
  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 u_res, u_shift;
uniform float u_time, u_light, u_dist, u_yaw, u_pitch, u_target, u_gone;
uniform float u_h[5], u_w[5];
uniform vec3 u_c1, u_c2, u_c3;

float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float line(float d, float w, float aa){ return 1. - smoothstep(w, w + aa, abs(d)); }
float fill(float d, float aa){ return 1. - smoothstep(0., aa, d); }

// What is etched into each slab
float etch(int i, vec2 p, float aa, float t){
  if (i == 4) { // desktop: a panel and three windows
    float v = fill(box(p - vec2(0., -.8), vec2(.82, .045), .045), aa) * .9;
    v += line(box(p - vec2(-.42, .1), vec2(.4, .68), .06), .006, aa) + .16 * fill(box(p - vec2(-.42, .1), vec2(.4, .68), .06), aa);
    v += line(box(p - vec2(.44, -.25), vec2(.38, .33), .06), .006, aa) + .34 * fill(box(p - vec2(.44, -.25), vec2(.38, .33), .06), aa);
    v += line(box(p - vec2(.44, .47), vec2(.38, .31), .06), .006, aa) + .1 * fill(box(p - vec2(.44, .47), vec2(.38, .31), .06), aa);
    return v;
  }
  if (i == 3) { // packages: a grid of boxes, some being installed
    vec2 g = p * 3.2, c = floor(g), f = fract(g) - .5;
    if (max(abs(c.x + .5), abs(c.y + .5)) > 3.) return 0.;
    float on = smoothstep(.55, 1., sin(t * .9 + hash(c) * 6.28));
    float d = box(f, vec2(.36), .1);
    return line(d, .012, aa * 3.2) * .7 + fill(d, aa * 3.2) * (.06 + .6 * on);
  }
  if (i == 2) { // UEFI: a menu with a moving selection
    float v = line(box(p, vec2(.74, .66), .08), .006, aa), s = mod(floor(t * .6), 4.);
    for (int k = 0; k < 4; k++) {
      float on = 1. - min(abs(float(k) - s), 1.);
      v += fill(box(p - vec2(0., -.42 + float(k) * .28), vec2(.62, .09), .05), aa) * (.12 + .75 * on);
    }
    return v;
  }
  if (i == 1) { // BIOS: a sector of bytes
    vec2 g = (p + .8) * 10., c = floor(g), f = fract(g) - .5;
    if (min(c.x, c.y) < 0. || max(c.x, c.y) > 15.) return 0.;
    float b = hash(c + floor(t * .7 + hash(c.yx) * 5.) * .13);
    return fill(box(f, vec2(.33), .08), aa * 10.) * (.08 + .7 * b * b * b);
  }
  // boot media: a controller with traces
  float v = line(box(p, vec2(.26), .06), .008, aa) + .3 * fill(box(p, vec2(.26), .06), aa);
  vec2 q = abs(p); if (q.x < q.y) q = q.yx;
  float lane = abs(fract(q.y * 12.) - .5) / 12.;
  if (q.x > .28 && q.x < .86 && q.y < .25) v += line(lane, .007, aa) * (.35 + .65 * smoothstep(.75, 1., sin(q.x * 9. - t * 3. + floor(q.y * 12.) * 1.7)));
  v += line(box(p, vec2(.86), .12), .005, aa) * .5;
  return v;
}

void over(inout vec4 dst, vec3 c, float a){
  a = clamp(a, 0., 1.);
  float k = a * mix(.42, 1., u_light);       // dark mode adds light, light mode tints
  dst = vec4(c * a, k) + dst * (1. - k);
}

void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - u_res) / min(u_res.y, u_res.x * 1.25) - u_shift;
  float cy = cos(u_yaw), sy = sin(u_yaw), cp = cos(u_pitch), sp = sin(u_pitch);
  vec3 fw = -vec3(sy * cp, sp, cy * cp), rt = vec3(cy, 0., -sy), up = cross(rt, fw);
  vec3 ro = -fw * u_dist + vec3(0., u_target, 0.);
  vec3 rd = normalize(fw * 2.6 + rt * uv.x + up * uv.y);
  vec4 o = vec4(0.);

  // The shaft of light through the middle
  float ta = -dot(ro.xz, rd.xz) / dot(rd.xz, rd.xz), ya = ro.y + rd.y * ta;
  float da = length(ro.xz + rd.xz * ta);
  float ends = 1. - smoothstep(1.2, 3.4, abs(ya));
  float pulse = pow(.5 + .5 * sin(ya * 3.2 - u_time * 1.7), 6.);
  float shaft = (exp(-da * da * 420.) * (.55 + .6 * pulse) + exp(-da * 5.) * .16) * ends;
  vec3 shaftC = mix(u_c1, u_c2, .5 + .5 * sin(ya * 1.3 + u_time * .3));
  over(o, shaftC, shaft);
  // Halo behind everything
  over(o, u_c3, exp(-dot(uv, uv) * 1.1) * mix(.34, .2, u_light));

  for (int i = 0; i < 5; i++) {
    float fi = float(i), w = u_w[i];
    if (fi == u_gone) continue;
    vec3 tone = fi < 2. ? mix(u_c3, u_c1, fi * .5) : mix(u_c1, u_c2, (fi - 2.) * .5);
    float glow = .45 + .9 * w;
    for (int j = 2; j >= 0; j--) {
      float t = (u_h[i] - float(j) * .028 - ro.y) / rd.y;
      if (t < 0.) continue;
      vec2 p = ro.xz + rd.xz * t;
      float d = box(p, vec2(1.), .16), aa = t * 1.6 / (2.6 * min(u_res.y, u_res.x * 1.25)) * 2.;
      float inside = fill(d, aa);
      float rim = line(d + .008, .007, aa);
      if (j > 0) { over(o, tone, rim * .38 * glow); continue; }
      float r = length(p);
      over(o, mix(tone, vec3(0.), mix(.72, -.0, u_light)), inside * mix(.5, .13, u_light));
      over(o, tone, inside * (.1 + .16 * w + exp(-r * r * 5.) * (.3 + .3 * w)));
      over(o, tone, exp(-max(d, 0.) * 9.) * (1. - inside) * (.05 + .3 * w));
      over(o, mix(tone, vec3(1.), .25 * (1. - u_light)), rim * (.75 + .5 * w));
      over(o, mix(tone, vec3(1.), .2 * w * (1. - u_light)), inside * etch(i, p, aa, u_time) * glow * .75);
    }
  }
  over(o, mix(shaftC, vec3(1.), .5 * (1. - u_light)), exp(-da * da * 900.) * ends * (.25 + .5 * pulse));

  // Motes rising with the light
  for (int k = 0; k < 12; k++) {
    float fk = float(k), a = fk * 2.4 + u_time * .05;
    vec3 m = vec3(cos(a), 0., sin(a)) * (.5 + hash(vec2(fk, 1.)) * 1.3);
    m.y = mod(hash(vec2(fk, 2.)) * 5. + u_time * (.08 + .1 * hash(vec2(fk, 3.))), 5.) - 2.5;
    vec3 q = m - ro; float dm = length(cross(q, rd));
    over(o, u_c2, exp(-dm * dm * 9000.) * .8 * (1. - smoothstep(1.6, 2.5, abs(m.y))));
  }
  o.rgb += (hash(gl_FragCoord.xy) - .5) / 255. * o.a; // dither, so the glow does not band
  gl_FragColor = clamp(o, 0., 1.);
}`;

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('stack:', gl.getProgramInfoLog(prog));
    return;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = (name) => gl.getUniformLocation(prog, name);
  const loc = Object.fromEntries(['res', 'shift', 'time', 'light', 'dist', 'yaw', 'pitch', 'target', 'gone', 'h', 'w', 'c1', 'c2', 'c3'].map((n) => [n, u('u_' + n)]));

  const root = document.documentElement;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const product = canvas.dataset.layer !== undefined;
  let focus = product ? Number(canvas.dataset.layer) : -1;
  gl.uniform1f(loc.gone, canvas.dataset.gone === undefined ? -1 : Number(canvas.dataset.gone));

  // Everything that moves eases towards a target
  const now = { h: [], w: [], yaw: 0.72, pitch: 0.5, dist: product ? 7.5 : 11, target: 0, sx: 0, sy: 0 };
  const mouse = { x: 0, y: 0 };
  for (let i = 0; i < N; i++) { now.h[i] = 0; now.w[i] = 0; }

  const aims = () => {
    const wide = canvas.clientWidth > 900;
    const tall = canvas.clientHeight / Math.min(canvas.clientHeight, canvas.clientWidth * 1.25); // half the view, in scene units
    const open = focus >= 0 ? 0.34 : 0;
    const h = [], w = [];
    for (let i = 0; i < N; i++) {
      h[i] = (i - 2) * 0.5 + (focus < 0 ? 0 : Math.sign(i - focus) * open);
      w[i] = i === focus ? 1 : 0;
    }
    return {
      h, w,
      yaw: 0.72 + mouse.x * 0.28,
      pitch: 0.5 - mouse.y * 0.16,
      dist: (product ? 5.4 : 7.4) * (wide ? 1 : 1.4 * Math.max(1, 1.73 / tall)),
      target: focus < 0 ? 0 : h[focus] * (product ? 0.95 : 0.55),
      sx: wide ? (canvas.clientWidth / canvas.clientHeight) * 0.42 : 0,
      sy: wide ? 0 : tall * 0.54,
    };
  };

  const step = (k) => {
    const a = aims();
    for (let i = 0; i < N; i++) {
      now.h[i] += (a.h[i] - now.h[i]) * k;
      now.w[i] += (a.w[i] - now.w[i]) * k;
    }
    ['yaw', 'pitch', 'dist', 'target', 'sx', 'sy'].forEach((n) => { now[n] += (a[n] - now[n]) * k; });
  };

  const readColors = () => {
    const css = getComputedStyle(root);
    ['c1', 'c2', 'c3'].forEach((n) => {
      const hex = css.getPropertyValue('--' + n).trim().slice(1);
      gl.uniform3f(loc[n], ...[0, 2, 4].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255));
    });
    gl.uniform1f(loc.light, root.dataset.theme === 'light' ? 1 : 0);
  };

  let scale = Math.min(window.devicePixelRatio || 1, 1.5) * (window.innerWidth < 700 ? 0.7 : 0.85);
  const resize = () => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(loc.res, canvas.width, canvas.height);
  };

  const draw = (time) => {
    gl.uniform1f(loc.time, time);
    gl.uniform1fv(loc.h, now.h);
    gl.uniform1fv(loc.w, now.w);
    gl.uniform2f(loc.shift, now.sx, now.sy);
    gl.uniform1f(loc.yaw, now.yaw + (still.matches ? 0 : Math.sin(time * 0.17) * 0.12));
    gl.uniform1f(loc.pitch, now.pitch);
    gl.uniform1f(loc.dist, now.dist);
    gl.uniform1f(loc.target, now.target);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let frame = 0, last = 0, slow = 0, onScreen = true;
  const loop = (ms) => {
    frame = 0;
    const dt = Math.min(ms - last, 100) || 16;
    last = ms;
    // Drop the resolution when frames keep arriving late
    if (ms > 2500) slow = dt > 24 ? slow + 1 : Math.max(0, slow - 1); // page load is always janky, so skip it
    if (slow > 24 && scale > 0.35) { scale *= 0.8; slow = 0; resize(); }
    step(1 - Math.exp(-dt / 260));
    draw(ms / 1000);
    run();
  };
  const run = () => {
    if (still.matches) { step(1); draw(4); return; }
    if (!frame && onScreen && !document.hidden) frame = requestAnimationFrame(loop);
  };

  window.vxStack = { focus(i) { if (i !== focus) { focus = i; run(); } } };

  readColors();
  resize();
  root.classList.add('webgl');
  new MutationObserver(() => { readColors(); run(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-scheme'] });
  // Resizing wipes the canvas, so redraw before the browser paints or it flickers
  new ResizeObserver(() => { resize(); draw(still.matches ? 4 : last / 1000); run(); }).observe(canvas);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; last = performance.now(); run(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { last = performance.now(); run(); });
  still.addEventListener('change', run);
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('webgl'));
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || still.matches) return;
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  run();
})();
