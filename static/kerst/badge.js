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

  // LED elements to drive: the badge on the tree, plus the zoomed copy while it is open
  const ledsIn = (node) => ({
    white: [...node.querySelectorAll('[data-i]')].map((el) => [el, Number(el.dataset.i)]),
    rgb: [...node.querySelectorAll('[data-rgb]')].map((el) => [el, ...el.dataset.rgb.split(',').map(Number)]),
  });
  const targets = new Set([ledsIn(lit)]);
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

  function showIn(t, fr) {
    for (const [el, i] of t.white) el.setAttribute('opacity', (fr[i] / 255).toFixed(3));
    for (const [el, r, g, b] of t.rgb) {
      const R = fr[r], G = fr[g], B = fr[b];
      el.setAttribute('fill', `rgb(${R},${G},${B})`);
      el.setAttribute('opacity', R || G || B ? '1' : '0');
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
    show(frames[0]);
    if (frames.length < 2 || flashesFast(frames, fps())) return;   // hold a still frame
    let index = 0, last = performance.now();
    const tick = (now) => {
      const step = 1000 / fps();
      if (now - last >= step) {
        // catch up after a background tab without a burst of frames
        index = (index + Math.min(Math.floor((now - last) / step), frames.length)) % frames.length;
        last = now - ((now - last) % step);
        show(frames[index]);
      }
      requestAnimationFrame(tick);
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
