// Badge.Team Christmas card 2027: the moon's party trick. Brought back to its spot in
// the sky, the moon spins up and turns into a disco ball that sweeps beams of light
// over the scene. moon.js starts it (window.CardDisco.start) and stops it on a grab.
// Built by gen_card.py from src/disco.js.
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  const MORPH_MS = 1700;      // moon -> disco ball
  const STOP_MS = 450;        // disco ball -> moon
  const SPIN = 2.2;           // rad/s once it is going
  const BANDS = 14;           // rows of mirror tiles, pole to pole
  const BEAMS = 8;
  const SPOTS = 42;           // reflections drifting over the scene
  const COLOURS = ['255,70,190', '70,200,255', '255,225,80', '120,255,140', '190,110,255', '255,140,60'];
  const LIGHT = norm([-0.5, -0.6, 0.62]);   // key light, top left, towards the viewer

  let beamCanvas = null, ballCanvas = null, state = null;

  function norm(v) { const l = Math.hypot(...v); return v.map((c) => c / l); }
  const smooth = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  const hash = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };

  function canvas(cls) {
    const c = document.createElement('canvas');
    c.className = cls;
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    return c;
  }

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = root.clientWidth, h = root.clientHeight;
    for (const c of [beamCanvas, ballCanvas]) {
      const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
    }
    return { w, h };
  }

  function drawBall(ctx, x, y, R, spin, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const halo = ctx.createRadialGradient(x, y, R * 0.8, x, y, R * 1.9);
    halo.addColorStop(0, 'rgba(225,232,255,0.4)');
    halo.addColorStop(1, 'rgba(225,232,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, R * 1.9, 0, Math.PI * 2); ctx.fill();

    const body = ctx.createRadialGradient(x - R * 0.35, y - R * 0.35, R * 0.1, x, y, R);
    body.addColorStop(0, '#8e9ab3');
    body.addColorStop(1, '#232838');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.clip();
    const band = Math.PI / BANDS;
    for (let i = 0; i < BANDS; i++) {
      const p0 = -Math.PI / 2 + i * band, p1 = p0 + band, pm = (p0 + p1) / 2;
      const n = Math.max(4, Math.round(2 * BANDS * Math.cos(pm)));
      const step = (Math.PI * 2) / n, gap = band * 0.07;
      for (let j = 0; j < n; j++) {
        const t0 = j * step + spin + (i % 2) * step * 0.5, t1 = t0 + step, tm = (t0 + t1) / 2;
        const nx = Math.cos(pm) * Math.sin(tm), ny = Math.sin(pm), nz = Math.cos(pm) * Math.cos(tm);
        if (nz <= 0.03) continue;                     // round the back
        const lit = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
        const glint = Math.pow(lit, 28);
        const h = hash(i, j);
        const b = 70 + 120 * nz * (0.55 + 0.45 * h);
        let rr = b * 0.86, gg = b * 0.92, bb = b;
        if (h > 0.9) {                                // a few tiles catch a coloured beam
          const c = COLOURS[(i + j) % COLOURS.length].split(',').map(Number);
          rr = rr * 0.5 + c[0] * 0.5; gg = gg * 0.5 + c[1] * 0.5; bb = bb * 0.5 + c[2] * 0.5;
        }
        rr += (255 - rr) * glint; gg += (255 - gg) * glint; bb += (255 - bb) * glint;
        ctx.fillStyle = `rgb(${rr | 0},${gg | 0},${bb | 0})`;
        ctx.beginPath();
        const corners = [[p0 + gap, t0 + gap], [p0 + gap, t1 - gap], [p1 - gap, t1 - gap], [p1 - gap, t0 + gap]];
        corners.forEach(([ph, th], k) => {
          const px = x + R * Math.cos(ph) * Math.sin(th), py = y + R * Math.sin(ph);
          if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // rim shade and a soft specular
    const rim = ctx.createRadialGradient(x, y, R * 0.7, x, y, R);
    rim.addColorStop(0, 'rgba(10,12,30,0)');
    rim.addColorStop(1, 'rgba(10,12,30,0.55)');
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    const spec = ctx.createRadialGradient(x - R * 0.4, y - R * 0.45, 0, x - R * 0.4, y - R * 0.45, R * 0.35);
    spec.addColorStop(0, 'rgba(255,255,255,0.55)');
    spec.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = spec;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawBeams(ctx, x, y, R, spin, k, w, h, now) {
    const L = Math.hypot(w, h) * 1.2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < BEAMS; i++) {
      const a = spin * 0.45 + (i * Math.PI * 2) / BEAMS + Math.sin(spin * 0.3 + i) * 0.3;
      const half = 0.045 + 0.02 * Math.sin(spin * 0.7 + i * 2);
      const c = COLOURS[i % COLOURS.length];
      const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
      const g = ctx.createLinearGradient(x, y, ex, ey);
      g.addColorStop(0, `rgba(${c},${0.5 * k})`);
      g.addColorStop(0.35, `rgba(${c},${0.2 * k})`);
      g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a - half) * L, y + Math.sin(a - half) * L);
      ctx.lineTo(x + Math.cos(a + half) * L, y + Math.sin(a + half) * L);
      ctx.closePath();
      ctx.fill();
    }
    // reflections of the mirror tiles, drifting over everything
    for (const s of state.spots) {
      const a = s.a + spin * s.speed;
      const d = s.d * L * 0.55;
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.85;
      const twinkle = 0.55 + 0.45 * Math.sin(now / 1000 * s.tw + s.a * 5);
      const r = s.size * (0.6 + 0.4 * twinkle);
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${s.c},${0.65 * k * twinkle})`);
      g.addColorStop(1, `rgba(${s.c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function frame(now) {
    const s = state;
    if (!s) return;
    const dt = Math.min(0.05, (now - s.last) / 1000);
    s.last = now;
    const k = Math.min(1, (now - s.t0) / MORPH_MS);            // morph progress
    const out = s.stopAt ? Math.min(1, (now - s.stopAt) / STOP_MS) : 0;
    const keep = 1 - out;
    const still = reduced && reduced.matches;

    const omega = (still ? 0 : SPIN * (0.3 + 2.2 * (1 - k) * k + 0.7 * k)) * keep;
    s.spin += omega * dt;
    if (k < 1 || out) s.opts.spin(omega * dt);                  // the moon spins up as it morphs
    s.opts.fade(1 - smooth(0.3, 0.85, k) * keep);

    const { w, h } = fit();
    const { x, y, r } = s.opts.where();
    const beams = smooth(0.55, 1, k) * keep;
    if (beams > 0) drawBeams(beamCanvas.getContext('2d'), x, y, r, s.spin, beams, w, h, now);
    const ball = smooth(0.25, 0.8, k) * keep;
    if (ball > 0) drawBall(ballCanvas.getContext('2d'), x, y, r * (0.9 + 0.1 * smooth(0.25, 1, k)), s.spin, ball);

    if (out >= 1) {
      s.opts.fade(1);
      beamCanvas.remove(); ballCanvas.remove();
      beamCanvas = ballCanvas = null;
      state = null;
      if (s.opts.done) s.opts.done();
      return;
    }
    requestAnimationFrame(frame);
  }

  // opts: where() -> {x, y, r} in screen px; spin(radians) turns the moon image;
  // fade(opacity) sets the moon image's opacity; done() when it is a moon again
  const announce = (on) => document.dispatchEvent(new CustomEvent('card:disco', { detail: { on } }));

  function start(opts) {
    announce(true);   // music.js crossfades to the disco version
    if (state) { state.stopAt = null; return; }
    beamCanvas = canvas('disco-beams');
    ballCanvas = canvas('disco-ball');
    const spots = Array.from({ length: SPOTS }, () => ({
      a: Math.random() * Math.PI * 2, d: 0.15 + Math.random() * 0.85,
      speed: (Math.random() < 0.5 ? -1 : 1) * (0.15 + Math.random() * 0.35),
      size: 4 + Math.random() * 10, tw: 1 + Math.random() * 3,
      c: COLOURS[(Math.random() * COLOURS.length) | 0],
    }));
    const now = performance.now();
    state = { opts, t0: now, last: now, stopAt: null, spin: 0, spots };
    requestAnimationFrame(frame);
  }

  function stop() {
    if (state && !state.stopAt) { state.stopAt = performance.now(); announce(false); }
  }

  window.CardDisco = { start, stop, get active() { return !!state && !state.stopAt; } };
})();
