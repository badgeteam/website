// Badge.Team Christmas card 2027: the moon burns out the "Merry Christmas" neon.
// A letter the moon touches sparks and flickers, then goes dark like a dead tube;
// after a while it sputters back on.
// moon.js calls window.CardNeon.moon() while the moon moves. Built by gen_card.py
// from src/neon.js.
(() => {
  'use strict';
  const card = document.querySelector('.card');
  const glyphs = [...document.querySelectorAll('#card-neon .neon-glyph')];
  const layer = document.getElementById('card-sparks');
  if (!card || !glyphs.length || !layer) return;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const CARD_H = 1500;
  const FLICKER_MS = 950;      // sparking before the tube dies (matches the CSS animation)
  const RELIGHT_MS = [18000, 36000];   // how long a letter stays dark
  const WARMUP_MS = 1400;       // its flicker back on (matches the CSS animation)
  const SPARKS = 16;           // per burst; a second, smaller burst follows mid-flicker
  const GRAVITY = 1300;        // card px/s^2
  const STREAK = 0.03;         // streak length: seconds of flight
  const COLOURS = ['#ffffff', '#fff4b8', '#ffd36e', '#ff9ad5', '#ff5fbf'];
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  const lit = new Set(glyphs);
  const bits = [];
  let running = false, last = 0;

  // a few points of the moon's disc, in screen px
  function discPoints(m) {
    const pts = [[m.x, m.y]];
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      pts.push([m.x + Math.cos(a) * m.r * 0.97, m.y + Math.sin(a) * m.r * 0.97]);
      if (i % 2 === 0) pts.push([m.x + Math.cos(a) * m.r * 0.6, m.y + Math.sin(a) * m.r * 0.6]);
    }
    return pts;
  }

  // the points (screen px) of `pts` that fall on the letter's shape, or null
  function touching(g, pts, m) {
    const b = g.getBoundingClientRect();
    if (m.x + m.r < b.left || m.x - m.r > b.right || m.y + m.r < b.top || m.y - m.r > b.bottom) return null;
    const ctm = g.getScreenCTM();
    if (!ctm) return null;
    const inv = ctm.inverse();
    const hits = pts.filter(([x, y]) => g.isPointInFill(new DOMPoint(x, y).matrixTransform(inv)));
    return hits.length ? hits : null;
  }

  function burst(x, y, n, vx, vy) {
    for (let i = 0; i < n; i++) {
      // a short streak along its flight, like a spark from a broken tube
      const el = document.createElementNS(SVG_NS, 'line');
      el.setAttribute('stroke', COLOURS[(Math.random() * COLOURS.length) | 0]);
      el.setAttribute('stroke-width', (2 + Math.random() * 2).toFixed(1));
      el.setAttribute('stroke-linecap', 'round');
      layer.appendChild(el);
      const a = Math.random() * Math.PI * 2, speed = 160 + Math.random() * 420;
      bits.push({ el, x, y, vx: Math.cos(a) * speed + vx, vy: Math.sin(a) * speed - 120 + vy,
        born: performance.now(), life: 320 + Math.random() * 520 });
    }
    start();
  }

  function burnOut(g, hits, m) {
    lit.delete(g);
    const b = card.getBoundingClientRect();
    const k = b.height / CARD_H;
    const sx = hits.reduce((s, p) => s + p[0], 0) / hits.length;
    const sy = hits.reduce((s, p) => s + p[1], 0) / hits.length;
    const x = (sx - b.left) / k, y = (sy - b.top) / k;
    const vx = (m.vx / k) * 0.08, vy = (m.vy / k) * 0.08;
    if (reduced && reduced.matches) { die(g); return; }
    g.classList.add('sparking');
    burst(x, y, SPARKS, vx, vy);
    setTimeout(() => burst(x, y, SPARKS / 2, 0, 0), FLICKER_MS * 0.45);
    setTimeout(() => { g.classList.remove('sparking'); die(g); }, FLICKER_MS);
  }

  function die(g) {
    g.classList.add('dead');
    const wait = RELIGHT_MS[0] + Math.random() * (RELIGHT_MS[1] - RELIGHT_MS[0]);
    setTimeout(() => relight(g), wait);
  }

  // the tube sputters back on; it can be hit again once it is fully lit
  function relight(g) {
    g.classList.remove('dead');
    if (reduced && reduced.matches) { lit.add(g); return; }
    g.classList.add('relighting');
    setTimeout(() => { g.classList.remove('relighting'); lit.add(g); }, WARMUP_MS);
  }

  function start() {
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
  }

  function step(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    for (let i = bits.length - 1; i >= 0; i--) {
      const s = bits[i];
      const age = (now - s.born) / s.life;
      if (age >= 1) { s.el.remove(); bits.splice(i, 1); continue; }
      s.vy += GRAVITY * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.el.setAttribute('x1', s.x.toFixed(1));
      s.el.setAttribute('y1', s.y.toFixed(1));
      s.el.setAttribute('x2', (s.x - s.vx * STREAK).toFixed(1));
      s.el.setAttribute('y2', (s.y - s.vy * STREAK).toFixed(1));
      s.el.setAttribute('opacity', (1 - age * age).toFixed(2));
    }
    if (bits.length) requestAnimationFrame(step);
    else running = false;
  }

  // Called by moon.js with the moon in screen px: {x, y, r, vx, vy}
  function moon(m) {
    if (!lit.size) return;
    const pts = discPoints(m);
    for (const g of lit) {
      const hits = touching(g, pts, m);
      if (hits) burnOut(g, hits, m);
    }
  }

  window.CardNeon = { moon };
})();
