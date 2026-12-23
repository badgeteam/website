// Badge.Team Christmas card 2027: click "2027" to launch a firework. A rocket of light
// arcs through the sky and bursts; now and then the burst draws the Nicolai Electronics
// symbol (white for its dark part, orange for the rest). Drawn on a canvas between the
// background and the card, so it happens behind the tree. Built by gen_card.py from
// src/fireworks.js.
(() => {
  'use strict';
  const launcher = document.getElementById('card-2027');
  if (!launcher) return;
  const root = document.documentElement;
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  // the symbol: viewBox, transforms (outer first) and its two shapes
  const LOGO = {"viewBox": [0.0, 0.0, 70.327897, 70.327894], "transforms": [[1, 0, 0, 1, 134.54456, -181.61719], [0.69013971, 0.0, 0.0, 0.69013971, -20.120101, 64.101379]], "shapes": [{"d": "m -120.36455,177.99416 c -3.55327,0 -6.79493,0.0918 -7.20421,0.20361 -0.51681,0.14113 -4.25718,3.70256 -12.2437,11.6582 -0.0785,0.0781 -0.13356,0.13456 -0.2067,0.20774 a 16.888751,16.888752 0 0 0 -8.89093,-2.543 16.888751,16.888752 0 0 0 -16.88889,16.88889 16.888751,16.888752 0 0 0 16.88889,16.88889 16.888751,16.888752 0 0 0 16.88889,-16.88889 16.888751,16.888752 0 0 0 -2.63085,-9.01599 l 10.05727,-10.08207 h 4.00337 4.00286 l 10.19886,10.30997 10.19886,10.30996 v 4.30672 4.30619 l -10.87376,10.99468 c -1.79129,1.81117 -3.20655,3.26684 -4.65501,4.7532 a 8.9083588,8.9083588 0 0 1 0.23513,0.078 8.9083588,8.9083588 0 0 1 0.81287,0.3638 8.9083588,8.9083588 0 0 1 0.77256,0.44287 8.9083588,8.9083588 0 0 1 0.72399,0.5178 8.9083588,8.9083588 0 0 1 0.66921,0.58808 8.9083588,8.9083588 0 0 1 0.60668,0.65112 8.9083588,8.9083588 0 0 1 0.53898,0.709 8.9083588,8.9083588 0 0 1 0.46561,0.75913 8.9083588,8.9083588 0 0 1 0.38706,0.80201 8.9083588,8.9083588 0 0 1 0.0811,0.22221 c 7.019696,-7.03466 17.145231,-17.33604 17.387568,-17.79013 0.200369,-0.37544 0.288642,-2.6602 0.287319,-7.4414 -0.0013,-6.14602 -0.04887,-6.97061 -0.43408,-7.54838 -0.633455,-0.95009 -23.122507,-23.61937 -23.985617,-24.17785 -0.67384,-0.436 -1.25322,-0.47439 -7.19336,-0.47439 z m -28.54554,17.06717 a 9.2819804,9.2819814 0 0 1 9.28212,9.28213 9.2819804,9.2819814 0 0 1 -9.28212,9.28212 9.2819804,9.2819814 0 0 1 -9.28212,-9.28212 9.2819804,9.2819814 0 0 1 9.28212,-9.28213 z m 34.18964,34.70228 a 8.9083588,8.9083588 0 0 0 -8.9085,8.9085 8.9083588,8.9083588 0 0 0 8.9085,8.9085 8.9083588,8.9083588 0 0 0 8.9085,-8.9085 8.9083588,8.9083588 0 0 0 -8.9085,-8.9085 z m 0.004,4.39249 a 4.4985625,4.4985625 0 0 1 4.49843,4.49844 4.4985625,4.4985625 0 0 1 -4.49843,4.49843 4.4985625,4.4985625 0 0 1 -4.49843,-4.49843 4.4985625,4.4985625 0 0 1 4.49843,-4.49844 z", "colour": "white"}, {"d": "m -114.80003,195.54864 a 8.9083588,8.9083588 0 0 0 -8.9085,8.9085 8.9083588,8.9083588 0 0 0 0.54725,3.04168 c -1.89341,1.86593 -3.84643,3.79076 -6.18877,6.13916 -8.14366,8.16472 -11.76489,11.95946 -11.90625,12.47727 -0.11172,0.40928 -0.20308,3.65146 -0.20308,7.20473 0,5.94014 0.0379,6.51952 0.47387,7.19336 0.55848,0.86311 23.22776,23.35216 24.17785,23.98562 0.57705,0.38473 1.39627,0.43249 7.42435,0.43408 4.68678,10e-4 6.94262,-0.0873 7.31739,-0.28732 0.33782,-0.18029 6.242107,-5.95898 12.124321,-11.77138 a 16.888751,16.888752 0 0 0 9.157581,2.70061 16.888751,16.888752 0 0 0 16.888891,-16.88889 16.888751,16.888752 0 0 0 -16.888891,-16.88889 16.888751,16.888752 0 0 0 -16.888894,16.88889 16.888751,16.888752 0 0 0 2.549716,8.88318 l -10.034014,9.92394 h -4.18269 -4.18269 l -10.30996,-10.19834 -10.30945,-10.19886 v -4.00338 -4.00285 l 10.69082,-10.66498 c 2.11169,-2.10653 3.86298,-3.88061 5.57485,-5.61413 a 8.9083588,8.9083588 0 0 0 3.0763,0.555 8.9083588,8.9083588 0 0 0 8.9085,-8.9085 8.9083588,8.9083588 0 0 0 -8.9085,-8.9085 z m 0.004,4.3925 a 4.4985625,4.4985625 0 0 1 4.49844,4.49843 4.4985625,4.4985625 0 0 1 -4.49844,4.49844 4.4985625,4.4985625 0 0 1 -4.49843,-4.49844 4.4985625,4.4985625 0 0 1 4.49843,-4.49843 z m 34.011882,29.39666 a 9.2819804,9.2819814 0 0 1 9.28212,9.28212 9.2819804,9.2819814 0 0 1 -9.28212,9.28212 9.2819804,9.2819814 0 0 1 -9.282123,-9.28212 9.2819804,9.2819814 0 0 1 9.282123,-9.28212 z", "colour": "orange"}]};
  const LOGO_CHANCE = 0.25;       // chance a burst is the symbol...
  const LOGO_AT_LEAST = 5;        // ...and at the latest every this many bursts
  const LOGO_POINTS = 700;        // particles in a symbol burst
  const MAX_ROCKETS = 6;
  const PALETTES = [
    ['#ffd36e', '#fff1c4'], ['#ff4d6d', '#ffffff'], ['#4cc9ff', '#b8f1ff'],
    ['#7dff7a', '#ffe27a'], ['#ff6ad5', '#b78cff'], ['#ff8a1c', '#ffffff'], ['#ffffff', '#c8d8ff'],
  ];
  const ORANGE = '#ff6a00', WHITE = '#ffffff';

  let canvas = null, ctx = null, w = 0, h = 0, running = false, last = 0, quietSince = 0;
  let sinceLogo = 0, logoPoints = null;
  const rockets = [], sparks = [], flashes = [];

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[(Math.random() * list.length) | 0];

  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'fireworks';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    ctx = canvas.getContext('2d');
    fit();
  }

  function fit() {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = root.clientWidth; h = root.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Points of the symbol, normalised to [-0.5, 0.5] around its centre, sampled from the
  // shapes filled on a small offscreen canvas. Each point: [x, y, colour].
  function sampleLogo() {
    const N = 160;
    const [vx, vy, vw, vh] = LOGO.viewBox;
    const off = document.createElement('canvas');
    off.width = off.height = N;
    const c = off.getContext('2d', { willReadFrequently: true });
    const s = N / Math.max(vw, vh);
    const found = LOGO.shapes.map((shape) => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, N, N);
      c.setTransform(s, 0, 0, s, -vx * s, -vy * s);
      for (const m of LOGO.transforms) c.transform(...m);
      c.fill(new Path2D(shape.d));
      const data = c.getImageData(0, 0, N, N).data;
      const pts = [];
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) if (data[(y * N + x) * 4 + 3] > 128) pts.push([x, y]);
      }
      return { pts, colour: shape.colour === 'white' ? WHITE : ORANGE };
    });
    const total = found.reduce((n, f) => n + f.pts.length, 0);
    const out = [];
    for (const f of found) {
      const want = Math.round((LOGO_POINTS * f.pts.length) / total);
      for (let i = 0; i < want; i++) {
        const [x, y] = f.pts[(Math.random() * f.pts.length) | 0];
        out.push([(x + Math.random()) / N - 0.5, (y + Math.random()) / N - 0.5, f.colour]);
      }
    }
    return out;
  }

  function origin() {
    const r = launcher.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }

  // opts.logo: true / false forces the kind of burst (default: now and then the symbol)
  function launch(opts = {}) {
    if (rockets.length >= MAX_ROCKETS) return;
    ensureCanvas();
    const [sx, sy] = origin();
    sinceLogo++;
    const logo = typeof opts.logo === 'boolean' ? opts.logo
      : sinceLogo >= LOGO_AT_LEAST || (sinceLogo > 1 && Math.random() < LOGO_CHANCE);
    if (logo) sinceLogo = 0;
    // a random spot in the sky; a symbol burst stays fully in view
    // and away from the moon, which hangs in front of the fireworks
    const half = logo ? logoSize() / 2 + 16 : 0;
    const moon = document.querySelector('.moon');
    const mr = moon ? moon.getBoundingClientRect() : null;
    const moonR = mr ? (mr.width * 77.5) / 470 : 0;   // the disc inside moon.svg's glow
    let tx = 0, ty = 0;
    for (let i = 0; i < 12; i++) {
      tx = rand(Math.max(0.06 * w, half), Math.min(0.94 * w, w - half));
      ty = rand(Math.max(0.07 * h, half), Math.max(Math.max(0.07 * h, half) + 1, 0.42 * h));
      if (!mr || Math.hypot(tx - (mr.left + mr.width / 2), ty - (mr.top + mr.height / 2))
          > moonR + (logo ? half : Math.min(w, h) * 0.18)) break;
    }
    // curve: a control point off to one side and above the straight line
    const mx = (sx + tx) / 2, my = (sy + ty) / 2, len = Math.hypot(tx - sx, ty - sy);
    const side = Math.random() < 0.5 ? -1 : 1;
    const nx = -(ty - sy) / (len || 1), ny = (tx - sx) / (len || 1);   // normal to the line
    const bow = side * rand(0.2, 0.45) * len;
    const cx = mx + nx * bow;
    const cy = my + ny * bow - rand(0.1, 0.3) * len;                    // and a lift
    rockets.push({ sx, sy, cx, cy, tx, ty, t: 0, dur: rand(0.9, 1.3), logo, px: sx, py: sy });
    if (!(reduced && reduced.matches)) flashes.push({ x: sx, y: sy, r: 40, t: 0, life: 0.25, a: 0.5 });
    start();
  }

  function bezier(r, t) {
    const u = 1 - t;
    return [u * u * r.sx + 2 * u * t * r.cx + t * t * r.tx, u * u * r.sy + 2 * u * t * r.cy + t * t * r.ty];
  }

  const logoSize = () => Math.max(200, Math.min(420, Math.min(w, h) * 0.45));

  function burst(x, y, logo) {
    const scale = Math.min(w, h);
    if (!(reduced && reduced.matches)) flashes.push({ x, y, r: scale * 0.35, t: 0, life: 0.35, a: 0.6 });
    if (logo) {
      if (!logoPoints) logoPoints = sampleLogo();
      const size = logoSize();
      for (const [ox, oy, colour] of logoPoints) {
        sparks.push({ kind: 'shape', x, y, x0: x, y0: y, ox: ox * size, oy: oy * size, colour,
          t: 0, life: rand(3.0, 3.6), hold: rand(1.8, 2.2), r: rand(1.6, 2.4) });
      }
      return;
    }
    const [a, b] = pick(PALETTES);
    const n = (rand(90, 140)) | 0, speed = scale * rand(0.42, 0.6);
    for (let i = 0; i < n; i++) addSpark(x, y, speed * Math.sqrt(rand(0.15, 1)), i % 3 ? a : b, rand(1.7, 2.6));
  }

  function addSpark(x, y, speed, colour, life) {
    const ang = Math.random() * Math.PI * 2;
    sparks.push({ kind: 'peony', x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
      colour, t: 0, life, r: rand(1.6, 2.4) });
  }

  function start() {
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
  }

  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const g = h * 0.32;                                  // gravity, px/s^2

    // fade the old frame instead of clearing it: that leaves the trails
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.82, dt * 60)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.t += dt;
      const k = 1 - f.t / f.life;
      if (k <= 0) { flashes.splice(i, 1); continue; }
      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      grad.addColorStop(0, `rgba(255,244,214,${f.a * k * k})`);
      grad.addColorStop(1, 'rgba(255,244,214,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t = Math.min(1, r.t + dt / r.dur);
      const e = 1 - Math.pow(1 - r.t, 2);                // slows towards the top
      const [x, y] = bezier(r, e);
      ctx.strokeStyle = 'rgba(255,236,190,0.9)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(r.px, r.py); ctx.lineTo(x, y); ctx.stroke();
      const head = ctx.createRadialGradient(x, y, 0, x, y, 14);
      head.addColorStop(0, 'rgba(255,255,255,1)');
      head.addColorStop(0.3, 'rgba(255,220,150,0.7)');
      head.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = head;
      ctx.fillRect(x - 14, y - 14, 28, 28);
      if (Math.random() < 0.6) {                         // a few sparks shed along the way
        sparks.push({ kind: 'peony', x, y, vx: rand(-30, 30), vy: rand(10, 60), colour: '#ffcf7a',
          t: 0, life: rand(0.3, 0.6), r: 1.1 });
      }
      r.px = x; r.py = y;
      if (r.t >= 1) { rockets.splice(i, 1); burst(x, y, r.logo); }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.t += dt;
      if (s.t >= s.life) { sparks.splice(i, 1); continue; }
      const px = s.x, py = s.y;
      if (s.kind === 'shape') {
        // a pattern shell: the shape grows out of the burst, holds, then droops
        const grow = 1 - Math.exp(-s.t * 5.5);
        const droop = Math.max(0, s.t - s.hold);
        s.x = s.x0 + s.ox * grow;
        s.y = s.y0 + s.oy * grow + 0.5 * g * 0.45 * droop * droop;
      } else {
        const drag = Math.exp(-1.9 * dt);
        s.vx *= drag; s.vy = s.vy * drag + g * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
      }
      const age = s.t / s.life;
      const fadeFrom = s.kind === 'shape' ? 0.75 : 0.65;
      let alpha = age < fadeFrom ? 1 : 1 - (age - fadeFrom) / (1 - fadeFrom);
      if (age > fadeFrom - 0.1 && Math.random() < 0.3) alpha *= 0.25;   // twinkle as it burns out
      ctx.globalAlpha = Math.max(0, alpha);
      // the symbol keeps its colours: overlapping additive trails would wash the orange out
      ctx.globalCompositeOperation = s.kind === 'shape' ? 'source-over' : 'lighter';
      ctx.strokeStyle = s.colour;
      ctx.lineWidth = s.r * 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(s.x + 0.01, s.y); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';

    // keep fading the trails for a moment after the last spark, then rest
    if (rockets.length || sparks.length || flashes.length) quietSince = now;
    if (now - quietSince < 1200) { requestAnimationFrame(step); return; }
    ctx.clearRect(0, 0, w, h);
    running = false;
  }

  launcher.setAttribute('tabindex', '0');
  launcher.setAttribute('role', 'button');
  launcher.setAttribute('aria-label', '2027. Launch a firework');
  launcher.addEventListener('click', () => launch());
  launcher.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launch(); }
  });
  addEventListener('resize', fit);
  window.CardFireworks = { launch };
})();
