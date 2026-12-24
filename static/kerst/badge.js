// Badge.Team Christmas card 2027: the LED star badge on top of the tree.
// - Plays pattern.json (exported from the Hackerhotel 2027 badge tool). Needs http(s):
//   browsers block fetch() from file://, and then the badge keeps its baked-in frame.
// - Click (or Enter/Space) shows it large: as wide as the viewport or at real size,
//   whichever is smaller. Click, Escape or Enter puts it back.
// Built by gen_card.py from src/badge.js.
(() => {
  'use strict';
  const badge = document.getElementById('badge');       // in the card, on the top tier
  const lit = document.getElementById('badge-lit');
  if (!badge || !lit) return;

  // ---- playback --------------------------------------------------------
  const PIXELS = 16 * 24;            // frame value index = row * 24 + col
  const REDUCED_MOTION_FPS = 3;      // same cap as the badge tool's preview
  const FLASH_STEP = 0.1, FLASH_MAX_CHANGES = 6;   // WCAG 2.3.1, as in the tool

  // The white LEDs are drawn as one path per brightness level instead of one element each:
  // a frame then changes a few dozen elements instead of hundreds, and every changed element
  // makes the browser restyle and repaint. (The colour LEDs all change colour every frame,
  // so they stay one element each.)
  const LEVELS = 64;                 // brightness steps for the white LEDs: finer than the eye sees
  const SVG_NS_LED = 'http://www.w3.org/2000/svg';
  let whiteLeds = null;              // [frame index, path segment]

  // once, on the badge in the card: read the LED geometry and swap the elements for the paths
  function buildPaths() {
    const n = (el, a) => Number(el.getAttribute(a));
    const whites = [...lit.querySelectorAll('[data-i]')];
    whiteLeds = whites.map((el) => {
      const x = n(el, 'cx'), y = n(el, 'cy'), r = n(el, 'r');
      return [Number(el.dataset.i), `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`];
    });
    const white = whites.length ? whites[0].parentNode : lit;
    for (const el of whites) el.remove();
    for (let k = 1; k <= LEVELS; k++) {
      const path = document.createElementNS(SVG_NS_LED, 'path');
      path.setAttribute('data-level', k);
      path.setAttribute('opacity', (k / LEVELS).toFixed(3));
      white.appendChild(path);
    }
  }

  // the paths to drive in one copy of the badge (the card's, or the zoomed one)
  const ledsIn = (node) => ({
    levels: [...node.querySelectorAll('[data-level]')].map((el) => ({ el, d: el.getAttribute('d') || '' })),
    rgb: [...node.querySelectorAll('[data-rgb]')].map((el) => ({ el, idx: el.dataset.rgb.split(',').map(Number),
      fill: el.getAttribute('fill'), on: el.getAttribute('opacity') !== '0' })),
  });
  let targets = new Set();
  let current = null;   // the frame on show
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  const isValid = (p) => p && Array.isArray(p.frames) && p.frames.length > 0 &&
    p.frames.every((fr) => Array.isArray(fr) && fr.length === PIXELS);

  // more than three flashes in any second of the loop (same test as the tool)
  function flashesFast(frames, fps) {
    const n = frames.length;
    if (n < 2) return false;
    const means = frames.map((fr) => fr.reduce((a, v) => a + v, 0) / (fr.length * 255));
    const second = Math.max(1, Math.round(fps));
    const span = Math.max(2 * n, n + second);
    const changes = [];
    let lastSign = 0;
    for (let i = 1; i <= span; i++) {
      const d = means[i % n] - means[(i - 1) % n];
      if (Math.abs(d) < FLASH_STEP) continue;
      const sign = Math.sign(d);
      if (sign !== lastSign) changes.push(i);
      lastSign = sign;
    }
    for (let j = 0, k = 0; j < changes.length; j++) {
      while (changes[k] <= changes[j] - second) k++;
      if (j - k + 1 > FLASH_MAX_CHANGES) return true;
    }
    return false;
  }

  const setD = (slot, d) => { if (slot.d !== d) { slot.d = d; slot.el.setAttribute('d', d); } };

  function showIn(t, fr) {
    const byLevel = new Array(LEVELS + 1).fill('');
    for (const [i, seg] of whiteLeds) {
      const k = Math.round((fr[i] / 255) * LEVELS);
      if (k) byLevel[k] += seg;
    }
    t.levels.forEach((slot, j) => setD(slot, byLevel[j + 1]));

    for (const led of t.rgb) {
      const R = fr[led.idx[0]], G = fr[led.idx[1]], B = fr[led.idx[2]];
      const on = !!(R || G || B);
      if (on !== led.on) { led.on = on; led.el.setAttribute('opacity', on ? '1' : '0'); }
      const fill = `rgb(${R},${G},${B})`;
      if (on && fill !== led.fill) { led.fill = fill; led.el.setAttribute('fill', fill); }
    }
  }
  function show(fr) {
    current = fr;
    for (const t of targets) showIn(t, fr);
  }

  function play(pattern) {
    const frames = pattern.frames.map((fr) => fr.map((v) => Math.max(0, Math.min(255, Number(v) | 0))));
    const baseFps = Number(pattern.fps) > 0 ? Number(pattern.fps) : 4;
    const fps = () => (reduced && reduced.matches ? Math.min(REDUCED_MOTION_FPS, baseFps) : baseFps);
    buildPaths();
    targets = new Set([ledsIn(lit)]);
    show(frames[0]);
    if (frames.length < 2 || flashesFast(frames, fps())) return;   // hold a still frame
    let index = 0, last = performance.now();
    // Wake up only when the next frame is due: a loop on every animation frame would make the
    // browser recompute the page 60 times a second. requestAnimationFrame keeps the change in
    // step with painting, and pauses playback in background tabs.
    const tick = (now) => {
      const step = 1000 / fps();
      if (now - last >= step) {
        // catch up after a background tab without a burst of frames
        index = (index + Math.min(Math.floor((now - last) / step), frames.length)) % frames.length;
        last = now - ((now - last) % step);
        show(frames[index]);
      }
      setTimeout(() => requestAnimationFrame(tick), Math.max(0, last + step - performance.now() - 4));
    };
    requestAnimationFrame(tick);
  }

  fetch('pattern.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((p) => {
      if (!isValid(p)) throw new Error('not a valid LED matrix pattern file');
      play(p);
    })
    .catch((e) => console.warn('badge: pattern.json not loaded, showing the still frame.', e.message));

  // ---- zoom ------------------------------------------------------------
  const VIEWBOX = '-47.22 -54.25 95.36 99.88';         // the board outline, in mm
  const MM_W = 95.361, MM_H = 99.884;
  const PX_PER_MM = 96 / 25.4;                 // CSS reference pixel: 1:1 is real size
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const outline = document.getElementById('badge-outline');
  const root = document.documentElement;

  badge.setAttribute('tabindex', '0');
  badge.setAttribute('role', 'button');
  badge.setAttribute('aria-label', 'LED star badge. Show it larger');

  let zoom = null, backdrop = null, closing = false, zoomLeds = null;

  // A deep copy of the badge for the zoom, with its own clip path and glow (a <use>
  // copy loses the clip path in Chrome when it is drawn in another <svg>).
  function copyBadge() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', VIEWBOX);
    svg.setAttribute('aria-hidden', 'true');
    const defs = badge.querySelector(':scope > defs').cloneNode(true);
    const art = document.getElementById('badge-art').cloneNode(true);
    for (const node of [defs, art]) {
      for (const el of [node, ...node.querySelectorAll('[id]')]) {
        if (el.id) el.id = `${el.id}-zoom`;
      }
    }
    for (const el of art.querySelectorAll('[clip-path], [filter]')) {
      for (const attr of ['clip-path', 'filter']) {
        const v = el.getAttribute(attr);
        if (v) el.setAttribute(attr, v.replace(/#([\w-]+)\)/, '#$1-zoom)'));
      }
    }
    svg.append(defs, art);
    return svg;
  }

  function target() {
    const vw = root.clientWidth, vh = root.clientHeight;
    const width = Math.min(vw, MM_W * PX_PER_MM, (vh * MM_W) / MM_H);
    const height = (width * MM_H) / MM_W;
    return { left: (vw - width) / 2, top: (vh - height) / 2, width, height };
  }

  // transform that puts the zoomed badge (laid out at `to`) over the small one
  function fromSmall(to) {
    const r = outline.getBoundingClientRect();
    const s = r.width / to.width;
    return `translate(${r.left - to.left}px, ${r.top - to.top}px) scale(${s})`;
  }

  function placeAt(to) {
    Object.assign(zoom.style, { left: `${to.left}px`, top: `${to.top}px`,
      width: `${to.width}px`, height: `${to.height}px` });
  }

  function afterTransition(el, fn) {
    let done = false;
    const once = () => { if (!done) { done = true; fn(); } };
    el.addEventListener('transitionend', once, { once: true });
    setTimeout(once, 600);   // no transition (reduced motion) or it was interrupted
  }

  function open() {
    if (zoom) return;
    backdrop = document.createElement('div');
    backdrop.className = 'badge-backdrop';
    zoom = document.createElement('div');
    zoom.className = 'badge-zoom';
    zoom.tabIndex = -1;
    zoom.setAttribute('role', 'dialog');
    zoom.setAttribute('aria-modal', 'true');
    zoom.setAttribute('aria-label', 'LED star badge, real size. Press Escape or click to close');
    const svg = copyBadge();
    zoom.appendChild(svg);
    zoomLeds = ledsIn(svg);
    if (current) showIn(zoomLeds, current);
    targets.add(zoomLeds);                     // keeps playing the pattern

    const to = target();
    placeAt(to);
    zoom.style.transform = fromSmall(to);
    document.body.append(backdrop, zoom);
    badge.style.visibility = 'hidden';
    zoom.getBoundingClientRect();              // start the transition from the small badge
    root.classList.add('badge-open');
    zoom.style.transform = '';
    zoom.focus({ preventScroll: true });
    backdrop.addEventListener('click', close);
    zoom.addEventListener('click', close);
  }

  function close() {
    if (!zoom || closing) return;
    closing = true;
    const z = zoom, bd = backdrop;
    z.style.transform = fromSmall(target());
    root.classList.remove('badge-open');
    afterTransition(z, () => {
      z.remove(); bd.remove();
      targets.delete(zoomLeds);
      zoomLeds = null;
      badge.style.visibility = '';
      zoom = backdrop = null;
      closing = false;
      badge.focus({ preventScroll: true });
    });
  }

  badge.addEventListener('click', open);
  badge.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); open(); }
  });
  addEventListener('keydown', (e) => {
    if (!zoom) return;
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') { e.preventDefault(); zoom.focus(); }   // keep focus in the dialog
  });
  addEventListener('resize', () => {
    if (!zoom || closing) return;
    zoom.style.transition = 'none';
    placeAt(target());
    zoom.getBoundingClientRect();
    zoom.style.transition = '';
  });
})();
