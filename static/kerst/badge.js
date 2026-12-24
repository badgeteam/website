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
  let baked = null;                  // the frame in the page's markup

  // once, on the badge in the card: read the LED geometry and swap the elements for the paths
  function buildPaths() {
    const n = (el, a) => Number(el.getAttribute(a));
    const whites = [...lit.querySelectorAll('[data-i]')];
    // the frame baked into the page, to show when there is no pattern to play
    baked = new Array(PIXELS).fill(0);
    for (const el of whites) baked[Number(el.dataset.i)] = Math.round(Number(el.getAttribute('opacity')) * 255);
    for (const el of lit.querySelectorAll('[data-rgb]')) {
      const rgb = (el.getAttribute('fill').match(/\d+/g) || []).map(Number);
      el.dataset.rgb.split(',').map(Number).forEach((i, k) => { baked[i] = rgb[k] || 0; });
    }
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

  // ---- the loop: the pattern, or for a while a program (a message, sleep) instead ----------
  // Wakes up only when the next frame is due: a loop on every animation frame would make the
  // browser recompute the page 60 times a second. requestAnimationFrame keeps the change in
  // step with painting, and pauses playback in background tabs.
  let pattern = null;     // { frames, fps, index, still }
  let program = null;     // { fps, next() -> frame, or null when it is over; done() }
  let loopOn = false, last = 0;

  const rate = (src) => (reduced && reduced.matches ? Math.min(src.reducedFps || REDUCED_MOTION_FPS, src.fps) : src.fps);
  const active = () => program || (pattern && !pattern.still ? pattern : null);
  const resting = () => (pattern ? pattern.frames[pattern.index] : baked);

  function kick() {
    if (!loopOn) { loopOn = true; requestAnimationFrame(tick); }
  }
  function tick(now) {
    let src = active();
    if (!src) { loopOn = false; return; }
    const step = 1000 / rate(src);
    if (now - last >= step) {
      if (src === program) {
        last = now;
        const fr = program.next();
        if (fr) show(fr);
        else {
          const over = program;
          program = null;
          show(resting());
          if (over.done) over.done();
        }
      } else {
        // catch up after a background tab without a burst of frames
        const n = pattern.frames.length;
        pattern.index = (pattern.index + Math.min(Math.floor((now - last) / step), n)) % n;
        last = now - ((now - last) % step);
        show(pattern.frames[pattern.index]);
      }
    }
    src = active();
    if (!src) { loopOn = false; return; }
    setTimeout(() => requestAnimationFrame(tick), Math.max(0, last + 1000 / rate(src) - performance.now() - 4));
  }

  // start a program now, replacing any other (the pattern carries on where it was afterwards)
  function run(p) {
    const before = program;
    program = p;
    last = 0;
    if (before && before !== p && before.done) before.done(true);
    if (!p) show(resting());
    kick();
  }

  function play(p) {
    const frames = p.frames.map((fr) => fr.map((v) => Math.max(0, Math.min(255, Number(v) | 0))));
    const fps = Number(p.fps) > 0 ? Number(p.fps) : 4;
    pattern = { frames, fps, index: 0, still: frames.length < 2 || flashesFast(frames, Math.min(fps, 60)) };
    if (!program) { show(frames[0]); last = performance.now(); }
    kick();
  }

  buildPaths();
  targets = new Set([ledsIn(lit)]);
  show(baked);

  fetch('pattern.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((p) => {
      if (!isValid(p)) throw new Error('not a valid LED matrix pattern file');
      play(p);
    })
    .catch((e) => console.warn('badge: pattern.json not loaded, showing the still frame.', e.message));

  // ---- text on the badge -----------------------------------------------------------------
  // Like the badge tool's "text to animation": the text is drawn once onto a canvas strip, one
  // canvas pixel per LED of the dense centre (GRID), and a window slides along it; the soft
  // edges of the letters become dimmer LEDs. The arms run a slow rainbow meanwhile.
  const GRID = {"w": 17, "h": 16, "cells": [[0, 5, 216], [0, 6, 192], [0, 7, 360], [0, 8, 168], [0, 9, 144], [0, 10, 120], [1, 4, 241], [1, 5, 217], [1, 6, 193], [1, 7, 361], [1, 8, 169], [1, 9, 145], [1, 10, 121], [1, 11, 97], [2, 3, 266], [2, 4, 242], [2, 5, 218], [2, 6, 194], [2, 7, 362], [2, 8, 170], [2, 9, 146], [2, 10, 122], [2, 11, 98], [2, 12, 74], [3, 2, 291], [3, 3, 267], [3, 4, 243], [3, 5, 219], [3, 6, 195], [3, 7, 363], [3, 8, 171], [3, 9, 147], [3, 10, 123], [3, 11, 99], [3, 12, 75], [3, 13, 51], [4, 1, 316], [4, 2, 292], [4, 3, 268], [4, 4, 244], [4, 5, 220], [4, 6, 196], [4, 7, 364], [4, 8, 172], [4, 9, 148], [4, 10, 124], [4, 11, 100], [4, 12, 76], [4, 13, 52], [4, 14, 28], [5, 1, 317], [5, 2, 293], [5, 3, 269], [5, 4, 245], [5, 5, 221], [5, 6, 197], [5, 7, 365], [5, 8, 173], [5, 9, 149], [5, 10, 125], [5, 11, 101], [5, 12, 77], [5, 13, 53], [5, 14, 29], [6, 0, 342], [6, 1, 318], [6, 2, 294], [6, 3, 270], [6, 4, 246], [6, 5, 222], [6, 6, 198], [6, 7, 366], [6, 8, 174], [6, 9, 150], [6, 10, 126], [6, 11, 102], [6, 12, 78], [6, 13, 54], [6, 14, 30], [6, 15, 6], [7, 0, 345], [7, 1, 321], [7, 2, 297], [7, 3, 273], [7, 4, 249], [7, 5, 225], [7, 6, 201], [7, 7, 369], [7, 8, 177], [7, 9, 153], [7, 10, 129], [7, 11, 105], [7, 12, 81], [7, 13, 57], [7, 14, 33], [7, 15, 9], [8, 0, 343], [8, 1, 319], [8, 2, 295], [8, 3, 271], [8, 4, 247], [8, 5, 223], [8, 6, 199], [8, 7, 367], [8, 8, 175], [8, 9, 151], [8, 10, 127], [8, 11, 103], [8, 12, 79], [8, 13, 55], [8, 14, 31], [8, 15, 7], [9, 0, 344], [9, 1, 320], [9, 2, 296], [9, 3, 272], [9, 4, 248], [9, 5, 224], [9, 6, 200], [9, 7, 368], [9, 8, 176], [9, 9, 152], [9, 10, 128], [9, 11, 104], [9, 12, 80], [9, 13, 56], [9, 14, 32], [9, 15, 8], [10, 0, 346], [10, 1, 322], [10, 2, 298], [10, 3, 274], [10, 4, 250], [10, 5, 226], [10, 6, 202], [10, 7, 370], [10, 8, 178], [10, 9, 154], [10, 10, 130], [10, 11, 106], [10, 12, 82], [10, 13, 58], [10, 14, 34], [10, 15, 10], [11, 1, 323], [11, 2, 299], [11, 3, 275], [11, 4, 251], [11, 5, 227], [11, 6, 203], [11, 7, 371], [11, 8, 179], [11, 9, 155], [11, 10, 131], [11, 11, 107], [11, 12, 83], [11, 13, 59], [11, 14, 35], [12, 1, 324], [12, 2, 300], [12, 3, 276], [12, 4, 252], [12, 5, 228], [12, 6, 204], [12, 7, 372], [12, 8, 180], [12, 9, 156], [12, 10, 132], [12, 11, 108], [12, 12, 84], [12, 13, 60], [12, 14, 36], [13, 2, 301], [13, 3, 277], [13, 4, 253], [13, 5, 229], [13, 6, 205], [13, 7, 373], [13, 8, 181], [13, 9, 157], [13, 10, 133], [13, 11, 109], [13, 12, 85], [13, 13, 61], [14, 3, 278], [14, 4, 254], [14, 5, 230], [14, 6, 206], [14, 7, 374], [14, 8, 182], [14, 9, 158], [14, 10, 134], [14, 11, 110], [14, 12, 86], [15, 4, 255], [15, 5, 231], [15, 6, 207], [15, 7, 375], [15, 8, 183], [15, 9, 159], [15, 10, 135], [15, 11, 111], [16, 5, 232], [16, 6, 208], [16, 7, 376], [16, 8, 184], [16, 9, 160], [16, 10, 136]], "arms": [0, 1, 2, 3, 4, 5, 11, 12, 13, 14, 15, 16, 24, 25, 26, 27, 37, 38, 39, 40, 48, 49, 50, 62, 63, 64, 72, 73, 87, 88, 96, 112, 240, 256, 264, 265, 279, 280, 288, 289, 290, 302, 303, 304, 312, 313, 314, 315, 325, 326, 327, 328, 336, 337, 338, 339, 340, 341, 347, 348, 349, 350, 351, 352, 377, 378, 379, 380, 381, 382, 383], "rgb": [[95, 119, 143, -1.238], [18, 42, 66, 2.201], [237, 261, 285, 1.249], [233, 257, 281, 0.98], [238, 262, 286, 0.985], [17, 41, 65, 2.201], [93, 117, 141, -1.85], [92, 116, 140, -1.578], [305, 329, 353, -2.762], [21, 45, 69, 1.874], [235, 259, 283, 0.969], [89, 113, 137, -1.552], [236, 260, 284, 0.955], [307, 331, 355, -2.776], [164, 188, 212, -0.346], [308, 332, 356, -2.799], [311, 335, 359, -3.122], [161, 185, 209, -0.32], [22, 46, 70, 2.182], [163, 187, 211, -0.332], [234, 258, 282, 0.982], [94, 118, 142, -1.543], [23, 47, 71, 2.518], [19, 43, 67, 2.185], [309, 333, 357, -2.52], [306, 330, 354, -2.759], [20, 44, 68, 2.162], [166, 190, 214, -0.054], [90, 114, 138, -1.55], [310, 334, 358, -2.77], [239, 263, 287, 0.633], [91, 115, 139, -1.561], [165, 189, 213, -0.318], [167, 191, 215, -0.569], [162, 186, 210, -0.314]]};
  const SS = 4;                      // supersampling: canvas pixels per LED, each way
  const TEXT_FPS = 15;               // columns a second

  // text -> { cols, rows, at(col, row) -> 0..255 }: a strip with GRID.w empty columns each side
  function strip(text, pad = GRID.w) {
    const font = `bold ${Math.round(GRID.h * 0.78 * SS)}px "Trebuchet MS", Verdana, sans-serif`;
    const c = document.createElement('canvas').getContext('2d');
    c.font = font;
    const width = Math.ceil(c.measureText(text).width / SS) + 1;
    const cols = width + 2 * pad;
    const canvas = document.createElement('canvas');
    canvas.width = cols * SS;
    canvas.height = GRID.h * SS;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.font = font;
    ctx.fillStyle = '#fff';
    const cap = ctx.measureText('H').actualBoundingBoxAscent || GRID.h * 0.55 * SS;
    ctx.fillText(text, pad * SS, (GRID.h * SS + cap) / 2);
    const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const lum = new Uint8Array(cols * GRID.h);
    for (let row = 0; row < GRID.h; row++) {
      for (let col = 0; col < cols; col++) {
        let sum = 0;
        for (let y = 0; y < SS; y++) {
          const o = ((row * SS + y) * canvas.width + col * SS) * 4 + 3;   // alpha
          for (let x = 0; x < SS; x++) sum += px[o + x * 4];
        }
        lum[row * cols + col] = Math.min(255, Math.round((sum / (SS * SS)) * 1.25));
      }
    }
    return { cols, at: (col, row) => (col >= 0 && col < cols ? lum[row * cols + col] : 0) };
  }

  function hueRgb(h, v) {
    const f = (n) => { const k = (n + h * 6) % 6; return Math.round(v * (1 - Math.max(0, Math.min(k, 4 - k, 1)))); };
    return [f(5), f(3), f(1)];
  }
  // one frame: the strip seen from column `offset`, the arms off, the colour LEDs a rainbow
  function frameAt(st, offset, t, rainbow = 150) {
    const fr = new Array(PIXELS).fill(0);
    for (const [col, row, i] of GRID.cells) fr[i] = st.at(offset + col, row);
    for (const [r, g, b, angle] of GRID.rgb) {
      const [R, G, B] = rainbow ? hueRgb(((angle / (2 * Math.PI) + t * 0.15) % 1 + 1) % 1, rainbow) : [0, 0, 0];
      fr[r] = R; fr[g] = G; fr[b] = B;
    }
    return fr;
  }

  // scroll `text` across once; resolves when it has gone by (or was replaced)
  function say(text) {
    text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!text) return Promise.resolve(false);
    const st = strip(text);
    let i = 0;
    return new Promise((resolve) => {
      run({
        fps: TEXT_FPS, reducedFps: 8,
        next: () => (i <= st.cols - GRID.w ? frameAt(st, i++, i / TEXT_FPS) : null),
        done: (replaced) => resolve(!replaced),
      });
    });
  }

  // while typing: the end of the text so far, standing still
  function preview(text) {
    const st = strip(text, 1);
    const fr = frameAt(st, Math.max(0, st.cols - GRID.w), 0);
    run({ fps: 1, next: () => fr });
  }
  function clearPreview() { if (program && program.preview) run(null); }

  // asleep (eggs.js, when nobody has touched the page for a while): a slow "zzZ", round and round
  function sleep(on) {
    if (!on) { if (program && program.sleep) run(null); return; }
    const st = strip('z z Z   ');
    let i = 0;
    const loop = st.cols - GRID.w;
    run({ fps: 6, reducedFps: 3, sleep: true, next: () => frameAt(st, GRID.w + (i++ % loop), 0, 0) });
  }

  // ---- secret words: typed (or said from the console), they set things off ----------------
  const WORDS = [
    [/2027|new ?year|fireworks?/i, () => {
      const F = window.CardFireworks;
      if (!F) return;
      [0, 350, 700, 1050, 1500].forEach((ms, k) => setTimeout(() => F.launch(k === 4 ? { kind: 'logo' } : {}), ms));
    }],
    [/disco|party/i, () => window.CardMoon && window.CardMoon.disco && window.CardMoon.disco()],
    [/ho ?ho|santa|sleigh/i, () => window.CardSleigh && window.CardSleigh.fly()],
    [/snow|shake/i, () => window.CardTree && window.CardTree.shake && window.CardTree.shake(1)],
    [/synth|retro|80s|outrun/i, () => window.CardStamp && window.CardStamp.synthwave()],
    [/^z+$|sleep|good ?night/i, () => window.CardIdle && window.CardIdle.sleep()],
  ];
  function message(text) {
    const done = say(text);
    for (const [re, fn] of WORDS) if (re.test(text)) { try { fn(); } catch (e) { console.warn(e); } }
    return done;
  }

  // ---- typing: whatever you type shows on the badge -----------------------------------------
  // Letters are taken here, before music.js and fullscreen.js see them ("m" would mute, "f" go
  // full screen); a lone m or f, with nothing typed after it, still does its job.
  const SHORTCUTS = { m: 'music-toggle', f: 'fullscreen-toggle' };
  const SUBMIT_MS = 1100, SHORTCUT_MS = 400, MAX_TYPED = 60;
  let typed = '', submitTimer = 0, shortcutTimer = 0;

  function submitTyped() {
    clearTimeout(submitTimer);
    const text = typed;
    typed = '';
    if (text.trim()) message(text); else clearPreview();
  }
  function typedChanged() {
    clearTimeout(submitTimer);
    if (!typed) { clearPreview(); return; }
    preview(typed);
    program.preview = true;
    submitTimer = setTimeout(submitTyped, SUBMIT_MS);
  }
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const t = e.target instanceof Element ? e.target : null;
    if (t && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (zoom && !typed && ['Escape', 'Enter', ' ', 'Tab'].includes(e.key)) return;     // the zoom's keys
    if (!typed && (e.key === ' ' || e.key === 'Enter') && t && t.closest('button, [role="button"], a')) return;
    if (e.key === 'Backspace' || e.key === 'Escape' || e.key === 'Enter') {
      if (!typed) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Enter') { clearTimeout(shortcutTimer); submitTyped(); return; }
      typed = e.key === 'Escape' ? '' : typed.slice(0, -1);
      typedChanged();
      return;
    }
    if (e.key.length !== 1 || (e.key === ' ' && !typed)) return;
    e.preventDefault();
    e.stopPropagation();
    if (typed.length >= MAX_TYPED) return;
    clearTimeout(shortcutTimer);
    const lone = !typed && SHORTCUTS[e.key.toLowerCase()];
    typed += e.key;
    if (lone) {
      // maybe just the shortcut: wait a moment for a second letter before showing anything
      shortcutTimer = setTimeout(() => {
        if (typed.length !== 1) return;
        typed = '';
        const button = document.getElementById(lone);
        if (button) button.click();
      }, SHORTCUT_MS);
      return;
    }
    typedChanged();
  }, true);

  // on a touch screen: hold the badge for a moment for a text field
  const LONG_PRESS_MS = 550;
  let press = null, longPressed = false, field = null;
  function openField() {
    if (field) { field.querySelector('input').focus(); return; }
    field = document.createElement('form');
    field.className = 'badge-say';
    field.innerHTML = '<input type="text" maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false" ' +
      'enterkeyhint="send" placeholder="A message for the badge" aria-label="A message for the LED badge">';
    const input = field.querySelector('input');
    const close = (send) => {
      if (!field) return;
      const text = input.value;
      field.remove();
      field = null;
      if (send && text.trim()) message(text); else clearPreview();
    };
    field.addEventListener('submit', (e) => { e.preventDefault(); close(true); });
    input.addEventListener('input', () => {
      if (input.value.trim()) { preview(input.value); program.preview = true; } else clearPreview();
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(false); } });
    input.addEventListener('blur', () => setTimeout(() => close(true), 0));
    document.body.appendChild(field);
    input.focus();
  }
  badge.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0) return;
    longPressed = false;
    press = { x: e.clientX, y: e.clientY, timer: setTimeout(() => {
      longPressed = true;
      preview('?');
      program.preview = true;
    }, LONG_PRESS_MS) };
  });
  badge.addEventListener('pointermove', (e) => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) { clearTimeout(press.timer); press = null; }
  });
  const endPress = (e) => {
    if (!press) return;
    clearTimeout(press.timer);
    press = null;
    if (longPressed && e.type !== 'pointercancel') openField();   // in the gesture: the keyboard may open
  };
  badge.addEventListener('pointerup', endPress);
  badge.addEventListener('pointercancel', (e) => { endPress(e); if (longPressed) clearPreview(); });
  badge.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---- for the curious, in the browser console ---------------------------------------------
  const api = {
    say: (text) => message(text),
    sleep: () => window.CardIdle && window.CardIdle.sleep(),
    help() {
      console.log('%cbadge.say("text")%c  scroll text across the LED badge on the tree\n' +
        '%cSecret words%c (say them, or just type on the page): 2027 · disco · hohoho · snow · synthwave · zzz',
        'font-weight:bold', '', 'font-weight:bold', '');
      return '🎄';
    },
  };
  window.badge = api;     // (this hides the #badge element's own name on window; nothing uses that)
  window.CardBadge = { say: message, sleep, preview };
  console.log('%c★ Badge.Team %cwishes you a merry Christmas and a happy 2027!',
    'color:#ffe600;font:bold 16px monospace', 'color:#ff6ec7;font:bold 14px monospace');
  console.log('Hello, fellow hacker 👋 The LED badge on the tree takes orders: badge.say("hi"). ' +
    'badge.help() tells you more.\nThe whole card, with the script that generates it, is in ' +
    new URL('src.zip', location.href).href);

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

  badge.addEventListener('click', () => { if (longPressed) { longPressed = false; return; } open(); });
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
