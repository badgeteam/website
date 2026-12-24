// Badge.Team Christmas card 2027: the badger and the snake in the stamp.
// - The moon (moon.js, CardMoon.addCollider) knocks their Christmas hats off; they tumble into
//   the snow, and a click puts them back on.
// - While the grid floor of the computer's picture runs (click the computer), the computer is
//   solid too. Hit it hard and it goes off like an old CRT (static, then the
//   picture collapses to a line, then a dot), and the sky behind the card turns into a big,
//   moving version of its synthwave picture (the dance-pop music plays then, music.js). Click
//   the dark computer and the sky does the same CRT trick back to the night sky; then the
//   computer comes back on.
// - Click the computer while it is on, and the lines of its grid floor run (click again: stop).
// None of it collides while a space invaders game is on (moon.js leaves the colliders out then).
// Built by gen_card.py from src/stamp.js.
(() => {
  'use strict';
  const stamp = document.getElementById('card-stamp');
  if (!stamp) return;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const PARTS = {"monitor": "g1755", "screen": "g1754", "sky": "path1718", "sun": ["path1731", "path1725", "path1722", "path1752"], "tile": "st23", "line": "path159-1-5"};
  const monitor = document.getElementById(PARTS.monitor);
  const screenG = document.getElementById(PARTS.screen);
  const skyPath = document.getElementById(PARTS.sky);
  const hatEls = [...stamp.querySelectorAll('.hat')];
  const sw = document.getElementById('synthwave');
  const root = document.documentElement;
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const calm = () => !!(reduced && reduced.matches);
  const el = (tag, attrs = {}, parent = null) => {
    const e = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (t) => Math.max(0, Math.min(1, t));
  const easeIn = (t) => t * t;
  const isGame = () => !!(window.CardInvaders && window.CardInvaders.active);

  // ---- sound (music.js's effects bus) -----------------------------------------------------
  const audio = () => {
    const A = window.CardAudio;
    return A && A.context && !A.muted && A.voice ? A : null;
  };
  function tone(x, type, f0, f1, dur, level, delay = 0) {
    const A = audio();
    if (!A) return;
    const ctx = A.context, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(A.voice(x));
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function hiss(x, dur, level = 0.09) {
    const A = audio();
    if (!A) return;
    const ctx = A.context, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = A.noise();
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.03);
    g.gain.setValueAtTime(level, t + dur - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp).connect(g).connect(A.voice(x));
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }
  // the deflection stops: a thump and a falling whine
  const powerDown = (x, big) => {
    tone(x, 'sine', big ? 110 : 160, 40, 0.18, big ? 0.45 : 0.3);
    tone(x, 'sine', big ? 2400 : 3200, 120, big ? 0.6 : 0.4, 0.05);
  };
  // the tube warms up: a thump and a rising whine
  const powerUp = (x) => {
    tone(x, 'sine', 90, 45, 0.2, 0.4);
    tone(x, 'sine', 140, 2600, 0.45, 0.04, 0.03);
  };
  const plop = (x, up) => tone(x, 'triangle', up ? 300 : 520, up ? 700 : 180, 0.16, 0.12);

  // ---- where things are on screen (cached; the layout only changes on resize) ---------------
  let ctm = null, monitorBox = null;
  function measure() {
    ctm = stamp.getScreenCTM();
    const b = monitor && monitor.getBoundingClientRect();
    monitorBox = b && b.width ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null;
    for (const h of hats) h.screen = null;
  }
  addEventListener('resize', () => { ctm = null; });
  const ensure = () => { if (!ctm) measure(); };
  const toScreen = (x, y) => [ctm.a * x + ctm.c * y + ctm.e, ctm.b * x + ctm.d * y + ctm.f];
  const scale = () => Math.hypot(ctm.a, ctm.b);        // screen px per stamp unit

  // circle (moon) against a box: push it out, bounce it off; returns the impact or null
  function bounceOffBox(m, box, bounce, friction) {
    const cx = Math.max(box.l, Math.min(m.x, box.r)), cy = Math.max(box.t, Math.min(m.y, box.b));
    let dx = m.x - cx, dy = m.y - cy, dist = Math.hypot(dx, dy);
    if (dist >= m.r) return null;
    let nx, ny, pen;
    if (dist > 0.001) { nx = dx / dist; ny = dy / dist; pen = m.r - dist; }
    else {
      // centre inside the box: out by the nearest side
      const sides = [[m.x - box.l, -1, 0], [box.r - m.x, 1, 0], [m.y - box.t, 0, -1], [box.b - m.y, 0, 1]];
      sides.sort((a, b) => a[0] - b[0]);
      [, nx, ny] = sides[0];
      pen = sides[0][0] + m.r;
    }
    m.x += nx * pen;
    m.y += ny * pen;
    const vn = m.vx * nx + m.vy * ny;
    if (vn < 0) {
      m.vx -= (1 + bounce) * vn * nx;
      m.vy -= (1 + bounce) * vn * ny;
      // a little friction along the surface
      const tx = -ny, ty = nx, vt = m.vx * tx + m.vy * ty;
      m.vx -= vt * friction * tx;
      m.vy -= vt * friction * ty;
    }
    return { speed: Math.max(0, -vn), top: ny < -0.7 };
  }

  // ---- the hats -------------------------------------------------------------------------------
  const GRAVITY = 1000;               // stamp units / s^2 (about the tree's snow)
  const hats = hatEls.map((e) => {
    const b = e.getBBox();
    return { e, w2: b.width / 2, h2: b.height / 2, cx: b.x + b.width / 2, cy: b.y + b.height / 2,
      state: 'on', x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, ground: 0, tilt: 0, screen: null };
  });
  let hatsRunning = false, hatsLast = 0;

  function placeHat(h) {
    h.e.setAttribute('transform', h.state === 'on' ? '' :
      `translate(${h.x.toFixed(2)} ${h.y.toFixed(2)}) rotate(${h.a.toFixed(1)} ${h.cx.toFixed(2)} ${h.cy.toFixed(2)})`);
  }
  // the hat on its head, as a box on screen (a little smaller than its outline)
  function hatBox(h) {
    if (!h.screen) {
      const [l, t] = toScreen(h.cx - h.w2 * 0.85, h.cy - h.h2 * 0.8);
      const [r, b] = toScreen(h.cx + h.w2 * 0.85, h.cy + h.h2 * 0.8);
      h.screen = { l, t, r, b };
    }
    return h.screen;
  }
  // the visible screen, in stamp units: the hats bounce off its sides
  function viewInStamp() {
    const inv = ctm.inverse();
    const p = (x, y) => [inv.a * x + inv.c * y + inv.e, inv.b * x + inv.d * y + inv.f];
    const [l] = p(0, 0), [r] = p(root.clientWidth, 0);
    return { l, r };
  }

  function knockHat(h, m) {
    const k = scale();
    h.state = 'flying';
    h.vx = (m.vx * 0.5) / k + (Math.random() - 0.5) * 120;
    h.vy = Math.min(0, (m.vy * 0.4) / k) - 420 - Math.random() * 200;
    h.va = (m.vx >= 0 ? 1 : -1) * (420 + Math.random() * 480);
    h.ground = 400 + Math.random() * 22 - h.cy;   // where its middle comes to rest, as an offset
    h.tilt = (Math.random() - 0.5) * 50;
    h.e.classList.add('is-off');
    const [sx] = toScreen(h.cx, h.cy);
    tone(sx, 'triangle', 900, 300, 0.12, 0.1);
    startHats();
  }
  function startHats() {
    if (!hatsRunning) { hatsRunning = true; hatsLast = performance.now(); requestAnimationFrame(stepHats); }
  }
  function stepHats(now) {
    const dt = Math.min(0.033, (now - hatsLast) / 1000);
    hatsLast = now;
    ensure();
    const view = viewInStamp();
    let busy = false;
    for (const h of hats) {
      if (h.state !== 'flying') continue;
      busy = true;
      h.vy += GRAVITY * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.a += h.va * dt;
      // its lowest point, turned as it is
      const rad = (h.a * Math.PI) / 180;
      const reach = Math.abs(h.w2 * Math.sin(rad)) + Math.abs(h.h2 * Math.cos(rad));
      const side = Math.abs(h.w2 * Math.cos(rad)) + Math.abs(h.h2 * Math.sin(rad));
      if (h.cx + h.x - side < view.l) { h.x = view.l + side - h.cx; h.vx = Math.abs(h.vx) * 0.5; }
      if (h.cx + h.x + side > view.r) { h.x = view.r - side - h.cx; h.vx = -Math.abs(h.vx) * 0.5; }
      const floor = h.ground + h.h2 - reach;
      if (h.y > floor) {
        h.y = floor;
        if (h.vy > 140) {                       // bounce in the snow
          h.vy = -h.vy * 0.3;
          h.vx *= 0.6;
          h.va *= 0.5;
        } else {
          h.vy = 0;
          h.vx *= Math.pow(0.02, dt);
          // settle on its side or brim, near where it is turning to
          const target = Math.round((h.a - h.tilt) / 360) * 360 + h.tilt;
          h.va = (target - h.a) * 6;
          if (Math.abs(h.vx) < 4 && Math.abs(target - h.a) < 0.5) { h.a = target; h.state = 'down'; }
        }
      }
      placeHat(h);
    }
    if (busy) requestAnimationFrame(stepHats); else hatsRunning = false;
  }

  // click a fallen hat: it flies home and sits down again
  function returnHat(h) {
    if (h.state === 'on' || h.state === 'returning') return;
    h.state = 'returning';
    const x0 = h.x, y0 = h.y, a0 = ((h.a % 360) + 540) % 360 - 180, t0 = performance.now();
    const dur = calm() ? 250 : 750;
    const [sx] = toScreenSafe(h);
    plop(sx, true);
    const tick = (now) => {
      const t = clamp01((now - t0) / dur), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      h.x = lerp(x0, 0, e);
      h.y = lerp(y0, 0, e) - Math.sin(Math.PI * t) * 90;
      h.a = lerp(a0, 0, e);
      placeHat(h);
      if (t < 1) { requestAnimationFrame(tick); return; }
      h.state = 'on'; h.x = h.y = h.a = 0;
      h.e.classList.remove('is-off');
      placeHat(h);
      plop(sx, false);
    };
    requestAnimationFrame(tick);
  }
  const toScreenSafe = (h) => { ensure(); return toScreen(h.cx + h.x, h.cy + h.y); };
  for (const h of hats) {
    h.e.addEventListener('click', (e) => {
      if (h.state === 'on') return;
      e.stopPropagation();
      returnHat(h);
    });
  }

  // ---- the computer: its screen, and what can be drawn over it -------------------------------
  // All of it in the coordinates of the picture group (PARTS.screen); the frame of the computer
  // is drawn after that group, so it covers the edges of anything drawn in it.
  let scr = null;    // the screen's geometry, measured once
  function screenGeometry() {
    if (scr) return scr;
    const tiles = [...screenG.querySelectorAll(`.${PARTS.tile}`)];
    const sky = skyPath.getBBox();
    let l = sky.x, r = sky.x + sky.width, top = sky.y, bottom = sky.y + sky.height;
    for (const t of tiles) {
      const b = t.getBBox();
      l = Math.min(l, b.x); r = Math.max(r, b.x + b.width); bottom = Math.max(bottom, b.y + b.height);
    }
    const horizon = sky.y + sky.height;
    scr = { tiles, l, r, top, bottom, horizon, cx: (l + r) / 2, cy: (top + bottom) / 2,
      w: r - l, h: bottom - top };
    // the screen's shape: the sky, plus the floor with rounded lower corners
    // (the sky's lower edge dips in the middle, behind the sun: the body of the screen is a
    // box from just under its rounded top corners)
    const rr = 4.5;
    const boxD = (y) => `M${l} ${y}H${r}V${bottom - rr}Q${r} ${bottom} ${r - rr} ${bottom}` +
      `H${l + rr}Q${l} ${bottom} ${l} ${bottom - rr}Z`;
    const defs = el('defs', {}, screenG);
    const clip = el('clipPath', { id: 'stamp-screen-clip' }, defs);
    el('use', { href: `#${PARTS.sky}` }, clip);
    el('path', { d: boxD(top + rr) }, clip);
    el('path', { d: boxD(horizon - 0.6) }, el('clipPath', { id: 'stamp-floor-clip' }, defs));
    const noise = el('filter', { id: 'stamp-crt-noise', x: '0', y: '0', width: '1', height: '1',
      'color-interpolation-filters': 'sRGB' }, defs);
    scr.turb = el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.75 1.1', numOctaves: '1',
      seed: '1', result: 'n' }, noise);
    el('feColorMatrix', { type: 'matrix', values: '2.4 0 0 0 -0.75  2.4 0 0 0 -0.75  2.4 0 0 0 -0.75  0 0 0 0 1' }, noise);
    return scr;
  }

  // ---- the CRT effect on the computer -----------------------------------------------------------
  let crt = null;
  function crtLayer() {
    if (crt) return crt;
    const g = screenGeometry();
    const layer = el('g', { class: 'stamp-crt', 'clip-path': 'url(#stamp-screen-clip)', display: 'none' }, screenG);
    const box = { x: g.l - 1, y: g.top - 1, width: g.w + 2, height: g.h + 2 };
    const black = el('rect', { ...box, fill: '#07060c' }, layer);
    const beam = el('g', {}, layer);
    el('rect', { ...box, fill: '#888', filter: 'url(#stamp-crt-noise)' }, beam);
    const white = el('rect', { ...box, fill: '#f4f8ff', opacity: '0' }, beam);
    const dot = el('circle', { cx: g.cx, cy: g.cy, r: '1.6', fill: '#fff', display: 'none' }, layer);
    crt = { layer, black, beam, white, dot, g };
    return crt;
  }

  let monitorState = 'on'; cursor();     // on, busy (an effect running), off (dark: the sky is synthwave)

  // static, then the picture collapses to a line and a dot, then dark; done() when dark
  function monitorOff(done) {
    const c = crtLayer(), g = c.g;
    stopGrid(true);
    monitorState = 'busy'; cursor();
    c.layer.setAttribute('display', '');
    c.layer.removeAttribute('opacity');
    c.black.setAttribute('opacity', '1');
    c.beam.setAttribute('display', '');
    c.dot.setAttribute('display', 'none');
    ensure();
    const [sx] = toScreen(g.cx, g.cy);
    const STATIC = calm() ? 0 : 1000, V = 170, H = 150, DOT = 430;
    if (STATIC) hiss(sx, STATIC / 1000);
    const t0 = performance.now();
    let lastSeed = 0, powered = false;
    const tick = (now) => {
      const t = now - t0;
      let sx2 = 1, sy2 = 1, white = 0;
      if (t < STATIC) {
        if (now - lastSeed > 45) { lastSeed = now; c.g.turb.setAttribute('seed', String((Math.random() * 1000) | 0)); }
        white = Math.random() * 0.12;
      } else if (t < STATIC + V) {
        if (!powered) { powered = true; powerDown(sx, false); }
        const u = easeIn((t - STATIC) / V);
        sy2 = lerp(1, 0.012, u);
        white = u;
      } else if (t < STATIC + V + H) {
        const u = easeIn((t - STATIC - V) / H);
        sy2 = 0.012;
        sx2 = lerp(1, 0.02, u);
        white = 1;
      } else if (t < STATIC + V + H + DOT) {
        c.beam.setAttribute('display', 'none');
        c.dot.setAttribute('display', '');
        const u = (t - STATIC - V - H) / DOT;
        c.dot.setAttribute('r', lerp(1.6, 0.3, u).toFixed(2));
        c.dot.setAttribute('opacity', (1 - u).toFixed(2));
        requestAnimationFrame(tick);
        return;
      } else {
        c.dot.setAttribute('display', 'none');
        monitorState = 'off'; cursor();
        if (done) done();
        return;
      }
      c.beam.setAttribute('transform',
        `translate(${g.cx} ${g.cy}) scale(${sx2.toFixed(4)} ${sy2.toFixed(4)}) translate(${-g.cx} ${-g.cy})`);
      c.white.setAttribute('opacity', white.toFixed(3));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // back on: the dark fades off the synthwave picture
  function monitorOn() {
    const c = crtLayer();
    monitorState = 'busy'; cursor();
    c.beam.setAttribute('display', 'none');
    const t0 = performance.now(), dur = calm() ? 400 : 1400;
    const tick = (now) => {
      const u = clamp01((now - t0) / dur);
      c.layer.setAttribute('opacity', (1 - u * u).toFixed(3));
      if (u < 1) { requestAnimationFrame(tick); return; }
      c.layer.setAttribute('display', 'none');
      c.layer.removeAttribute('opacity');
      monitorState = 'on'; cursor();
    };
    requestAnimationFrame(tick);
  }

  // ---- the moon against the computer and the hats ---------------------------------------------
  const HIT_SPEED = 0.28;      // viewport heights per second: a hit this hard turns the computer off
  function collide(m) {
    if (isGame()) return false;
    ensure();
    let res = false;
    for (const h of hats) {
      if (h.state !== 'on') continue;
      const b = hatBox(h);
      if (m.x + m.r < b.l || m.x - m.r > b.r || m.y + m.r < b.t || m.y - m.r > b.b) continue;
      const cx = Math.max(b.l, Math.min(m.x, b.r)), cy = Math.max(b.t, Math.min(m.y, b.b));
      if (Math.hypot(m.x - cx, m.y - cy) < m.r && Math.hypot(m.vx, m.vy) > 120) {
        knockHat(h, m);
        m.vx *= 0.85; m.vy *= 0.85;
        res = 'bounce';
      }
    }
    // the computer is only solid while its grid runs (a click on it starts that)
    if (monitorBox && gridRun && !gridRun.stopping) {
      const hit = bounceOffBox(m, monitorBox, 0.55, 0.15);
      if (hit) {
        if (hit.speed > HIT_SPEED * root.clientHeight && monitorState === 'on') monitorOff(skyOn);
        else if (hit.speed > 60) tone(m.x, 'sine', 140, 60, 0.1, Math.min(0.3, hit.speed / 4000));
        res = hit.top && Math.abs(m.vy) < 0.25 * root.clientHeight ? 'ground' : 'bounce';
      }
    }
    return res;
  }

  // ---- the grid floor of the computer's picture runs ---------------------------------------
  // The tiles are measured once: rows of them (the horizontal lines are the gaps between rows)
  // and the vertical lines (the gaps between neighbours in a row, followed from row to row).
  // While running, a copy of the floor is drawn over the picture: the same vertical lines,
  // and horizontal lines sliding towards you along a curve fitted to the drawn ones.
  let grid = null, gridRun = null;
  function gridGeometry() {
    if (grid) return grid;
    const g = screenGeometry();
    const tiles = g.tiles.map((t) => {
      const b = t.getBBox();
      return { t, top: b.y, bottom: b.y + b.height, x0: b.x, x1: b.x + b.width };
    }).sort((a, b) => a.top - b.top);
    const rows = [];
    for (const tile of tiles) {
      const row = rows.find((r) => Math.abs(r.top - tile.top) < 0.35);
      if (row) row.tiles.push(tile); else rows.push({ top: tile.top, tiles: [tile] });
    }
    const median = (a) => { const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; };
    for (const row of rows) {
      row.top = median(row.tiles.map((t) => t.top));
      row.bottom = median(row.tiles.map((t) => t.bottom));
      row.mid = (row.top + row.bottom) / 2;
      // each tile's left and right edge at the middle of the row
      for (const tile of row.tiles) {
        const len = tile.t.getTotalLength(), near = (row.bottom - row.top) * 0.3;
        let lo = Infinity, hi = -Infinity;
        for (let i = 0; i < 64; i++) {
          const p = tile.t.getPointAtLength((len * i) / 64);
          if (Math.abs(p.y - row.mid) <= near) { lo = Math.min(lo, p.x); hi = Math.max(hi, p.x); }
        }
        tile.l = lo === Infinity ? tile.x0 : lo;
        tile.r = hi === -Infinity ? tile.x1 : hi;
      }
      row.tiles.sort((a, b) => a.l - b.l);
      row.gaps = [];
      for (let i = 1; i < row.tiles.length; i++) {
        const a = row.tiles[i - 1], b = row.tiles[i];
        row.gaps.push({ x: (a.r + b.l) / 2, w: Math.max(0.2, b.l - a.r) });
      }
    }
    rows.sort((a, b) => a.top - b.top);
    // vertical lines: number the gaps outwards from the one nearest the middle
    const lines = new Map();
    for (const row of rows) {
      if (!row.gaps.length) continue;
      let c = 0;
      row.gaps.forEach((gp, i) => { if (Math.abs(gp.x - g.cx) < Math.abs(row.gaps[c].x - g.cx)) c = i; });
      row.gaps.forEach((gp, i) => {
        const k = i - c;
        if (!lines.has(k)) lines.set(k, []);
        lines.get(k).push([gp.x, row.mid]);
      });
    }
    const vw = median(rows.flatMap((r) => r.gaps.map((gp) => gp.w)));
    const verticals = [...lines.values()].map((pts) => {
      if (pts.length === 1) pts.unshift([g.cx, g.horizon]);
      const ext = (p, q, y) => [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1] || 1), y];
      return [ext(pts[0], pts[1], g.horizon - 1), ...pts, ext(pts[pts.length - 2], pts[pts.length - 1], g.bottom + 2)];
    });
    // horizontal lines: the horizon, then the gaps between rows; fit y = a + b t + c t^2
    const hs = [[0, (g.horizon + rows[0].top) / 2, rows[0].top - g.horizon]];
    for (let i = 1; i < rows.length; i++) hs.push([i, (rows[i - 1].bottom + rows[i].top) / 2, rows[i].top - rows[i - 1].bottom]);
    const hw = median(hs.map((h) => h[2]).filter((w) => w > 0.2)) || 0.8;
    const fit = quadFit(hs.map((h) => [h[0], h[1]]));
    const lineFill = getComputedStyle(document.getElementById(PARTS.line)).fill;
    const tileFill = getComputedStyle(g.tiles[0]).fill;
    grid = { verticals, vw, hw, fit, lineFill, tileFill, rows: rows.length };
    return grid;
  }
  function quadFit(pts) {
    // least squares for y = a + b t + c t^2
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, y0 = 0, y1 = 0, y2 = 0;
    for (const [t, y] of pts) {
      s0++; s1 += t; s2 += t * t; s3 += t ** 3; s4 += t ** 4; y0 += y; y1 += t * y; y2 += t * t * y;
    }
    const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
      + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const M = [[s0, s1, s2], [s1, s2, s3], [s2, s3, s4]], D = det(M);
    const col = (i, v) => M.map((row, r) => row.map((x, c) => (c === i ? v[r] : x)));
    const v = [y0, y1, y2];
    const a = det(col(0, v)) / D, b = det(col(1, v)) / D, c = det(col(2, v)) / D;
    return (t) => a + b * t + c * t * t;
  }

  // seconds for a line to move on to the next one's place: brisk, as the screen is small
  const GRID_PERIOD = 0.3;
  const GRID_FADE = 350;       // ms for the lines to light up and to dim again (card.css)
  function startGrid() {
    ensure();
    tone(toScreen(screenGeometry().cx, screenGeometry().cy)[0], 'square', 220, 880, 0.12, 0.05);
    if (gridRun) { gridRun.stopping = 0; gridRun.layer.classList.add('is-lit'); return; }
    const g = screenGeometry(), G = gridGeometry();
    // the lines take their colour from `color`, so card.css can light them up while they run
    const layer = el('g', { class: 'stamp-grid', 'clip-path': 'url(#stamp-floor-clip)', color: G.lineFill });
    screenG.insertBefore(layer, crt ? crt.layer : null);   // under the CRT effect
    el('rect', { x: g.l - 1, y: g.horizon - 1, width: g.w + 2, height: g.bottom - g.horizon + 3, fill: G.tileFill }, layer);
    el('rect', { x: g.l - 1, y: G.fit(0) - G.hw / 2, width: g.w + 2, height: G.hw, fill: 'currentColor' }, layer);
    for (const pts of G.verticals) {
      el('polyline', { points: pts.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' '), fill: 'none',
        stroke: 'currentColor', 'stroke-width': G.vw.toFixed(2), 'stroke-linejoin': 'round' }, layer);
    }
    const bars = [];
    for (let n = 0; n <= G.rows + 2; n++) {
      bars.push(el('rect', { x: g.l - 1, width: g.w + 2, height: G.hw, fill: 'currentColor' }, layer));
    }
    gridRun = { layer, bars, phase: 0, last: performance.now(), stopping: 0 };
    layer.getBoundingClientRect();           // (so the colour change below transitions)
    layer.classList.add('is-lit');
    const tick = (now) => {
      const r = gridRun;
      if (!r) return;
      const before = r.phase;
      r.phase = (r.phase + (now - r.last) / 1000 / GRID_PERIOD) % 1;
      r.last = now;
      // stop once dimmed again, where the lines are back in their drawn places, so the swap
      // to the picture underneath does not show
      if (r.stopping && now >= r.stopping && r.phase < before) { stopGrid(true); return; }
      r.bars.forEach((bar, n) => {
        const t = n + 1 + r.phase - 1;
        const y = G.fit(t);
        const show = t > 0.12 && y < g.bottom + 2;
        bar.setAttribute('y', show ? (y - G.hw / 2).toFixed(2) : '-9999');
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function stopGrid(now) {
    if (!gridRun) return;
    if (!now) {
      gridRun.stopping = performance.now() + GRID_FADE;
      gridRun.layer.classList.remove('is-lit');
      ensure();
      tone(toScreen(screenGeometry().cx, screenGeometry().cy)[0], 'square', 880, 220, 0.12, 0.05);
      return;
    }
    gridRun.layer.remove();
    gridRun = null;
  }

  // ---- the synthwave sky ---------------------------------------------------------------------
  let skyState = 'night'; cursor();      // night, busy, synthwave
  const announce = (on) => document.dispatchEvent(new CustomEvent('card:synthwave', { detail: { on } }));
  const flash = sw && sw.querySelector('.sw-flash');

  // the big picture, made the first time it is needed: the sun is the computer's own sun bands
  // (<use>), the floor's vertical lines fan out from the middle of the horizon (the horizontal
  // ones are in the page, animated by card.css)
  let skyBuilt = false;
  function buildSky() {
    if (skyBuilt) return;
    skyBuilt = true;
    const bands = PARTS.sun.map((id) => document.getElementById(id)).filter(Boolean);
    if (bands.length) {
      let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
      for (const band of bands) {
        const bb = band.getBBox();
        l = Math.min(l, bb.x); t = Math.min(t, bb.y); r = Math.max(r, bb.x + bb.width); b = Math.max(b, bb.y + bb.height);
      }
      const sun = el('svg', { class: 'sw-sun', viewBox: `${l} ${t} ${r - l} ${b - t}` });
      sun.style.aspectRatio = `${r - l} / ${b - t}`;
      for (const band of bands) el('use', { href: `#${band.id}` }, sun);
      sw.querySelector('.sw-sky').appendChild(sun);
    }
    // viewBox 2000 x 500, vanishing point at the top middle; "slice" keeps the lines' spacing in
    // proportion to the floor's height on any screen
    const floor = el('svg', { viewBox: '0 0 2000 500', preserveAspectRatio: 'xMidYMin slice', fill: '#b13fe0' });
    const VP = 1000, STEP = 70, BOTTOM = 500;
    for (let k = -60; k <= 60; k++) {
      const x = VP + k * STEP * 2.2, w = 5;
      el('path', { d: `M${VP - 0.15} 0L${VP + 0.15} 0L${(x + w).toFixed(1)} ${BOTTOM * 2.2}L${(x - w).toFixed(1)} ${BOTTOM * 2.2}Z` }, floor);
    }
    const fl = sw.querySelector('.sw-floor');
    fl.insertBefore(floor, fl.firstChild);
  }

  // ---- the neon mountains: the music's spectrum ---------------------------------------------
  // A ridge mirrored around the middle: the bass at the outer ends, the treble towards the sun
  // (which the tree mostly hides). Quiet, or muted, it settles into plain mountains: each point
  // has a resting height, and the sound lifts it. Drawn only while the synthwave sky is up.
  const WAVE_POINTS = 26;      // ridge points each side of the middle
  const WAVE_LOW = 45, WAVE_HIGH = 9000;   // Hz at the outer end and at the middle
  let wave = null;
  function buildWave() {
    const canvas = document.createElement('canvas');
    canvas.className = 'sw-wave';
    sw.querySelector('.sw-sky').appendChild(canvas);
    // resting heights (0..1): a few rolling peaks, lower towards the middle
    const rest = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i <= WAVE_POINTS; i++) {
      const u = i / WAVE_POINTS;            // 0 at the outer end, 1 at the middle
      rest.push((0.25 + 0.3 * Math.abs(Math.sin(u * 7.3 + 1)) + 0.2 * rnd()) * (1 - 0.55 * u));
    }
    wave = { canvas, ctx: canvas.getContext('2d'), rest, level: new Float32Array(WAVE_POINTS + 1),
      bins: null, data: null, on: false, w: 0, h: 0,
      jitter: Array.from({ length: 64 }, () => (rnd() - 0.5) * 0.12) };
  }
  function sizeWave() {
    const c = wave.canvas, dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (w !== wave.w || h !== wave.h) { c.width = wave.w = w; c.height = wave.h = h; }
  }
  // which analyser bins belong to each ridge point (log-spaced frequencies)
  function waveBins(an) {
    const ny = an.context.sampleRate / 2, n = an.frequencyBinCount, bins = [];
    for (let i = 0; i <= WAVE_POINTS; i++) {
      const f0 = WAVE_LOW * Math.pow(WAVE_HIGH / WAVE_LOW, i / (WAVE_POINTS + 1));
      const f1 = WAVE_LOW * Math.pow(WAVE_HIGH / WAVE_LOW, (i + 1) / (WAVE_POINTS + 1));
      const b0 = Math.min(n - 1, Math.floor((f0 / ny) * n));
      bins.push([b0, Math.max(b0 + 1, Math.min(n, Math.ceil((f1 / ny) * n)))]);
    }
    return bins;
  }
  function drawWave() {
    const { ctx, w, h, rest, level } = wave;
    const an = window.CardAudio && window.CardAudio.analyser;
    if (an && !calm()) {
      if (!wave.data || wave.data.length !== an.frequencyBinCount) {
        wave.data = new Uint8Array(an.frequencyBinCount);
        wave.bins = waveBins(an);
      }
      an.getByteFrequencyData(wave.data);
      for (let i = 0; i <= WAVE_POINTS; i++) {
        const [b0, b1] = wave.bins[i];
        let peak = 0;
        for (let b = b0; b < b1; b++) peak = Math.max(peak, wave.data[b]);
        // treble is quieter than bass: lift it a little the further in it is
        const v = Math.min(1, (peak / 255) * (1 + 0.6 * (i / WAVE_POINTS)));
        level[i] = Math.pow(v, 1.6);
      }
    } else level.fill(0);
    ctx.clearRect(0, 0, w, h);
    const mid = w / 2, step = mid / WAVE_POINTS, top = h * 0.04;
    // ridge points, left end to right end through the middle
    const pts = [];
    for (let k = -WAVE_POINTS - 1; k <= WAVE_POINTS + 1; k++) {
      const i = Math.max(0, WAVE_POINTS - Math.abs(k));
      const lift = Math.max(rest[i] * 0.55, Math.min(1, rest[i] * 0.45 + level[i] * 0.75));
      pts.push([mid + k * step, h - (h - top) * lift]);
    }
    // low-poly faces, shaded from the upper left (as the mountains in front, gen_card.py)
    const faces = lowpoly(pts, h);
    // each face is outlined in its own colour first (closing the hairline seams antialiasing
    // leaves between neighbours), then all edges get one faint line
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    faces.forEach(([a, b, c, shade], j) => {
      const t = Math.max(0, Math.min(1, 0.15 + 0.85 * shade + wave.jitter[j % wave.jitter.length]));
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle = `rgb(${Math.round(30 + 92 * t)},${Math.round(11 + 30 * t)},${Math.round(52 + 110 * t)})`;
      ctx.fill();
      ctx.stroke();
    });
    ctx.beginPath();
    for (const [a, b, c] of faces) {
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.closePath();
    }
    ctx.strokeStyle = 'rgba(20, 6, 38, .22)';
    ctx.lineWidth = Math.max(0.5, h / 260);
    ctx.stroke();
    // the neon ridge: a soft wide line under a thin bright one
    ctx.beginPath();
    pts.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255, 92, 214, .35)';
    ctx.lineWidth = Math.max(3, h / 22);
    ctx.stroke();
    ctx.strokeStyle = '#ff5cd6';
    ctx.lineWidth = Math.max(1.5, h / 60);
    ctx.stroke();
  }
  // ridge points (left to right, y down) -> triangles [a, b, c, shade 0..1] down to the foot:
  // a row of points halfway down between ridge and foot, each face tilted in depth (ridge far,
  // foot near) and lit from the left, a little from above: slopes facing left are bright
  const LIGHT = (() => { const v = [-0.8, 0.45, -0.4], l = Math.hypot(...v); return v.map((q) => q / l); })();
  function lowpoly(ridge, foot) {
    let top = foot;
    for (const p of ridge) top = Math.min(top, p[1]);
    const D = foot - top || 1;
    const mid = [], base = [];
    for (let i = 0; i + 1 < ridge.length; i++) {
      const [x0, y0] = ridge[i], [x1, y1] = ridge[i + 1], y = (y0 + y1) / 2;
      mid.push([(x0 + x1) / 2, y + 0.5 * (foot - y)]);
      base.push([x1, foot]);
    }
    const out = [];
    const face = (a, za, b, zb, c, zc) => {
      const A = [a[0], foot - a[1], za * D], B = [b[0], foot - b[1], zb * D], C = [c[0], foot - c[1], zc * D];
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (n[1] < 0) n = n.map((q) => -q);
      const ln = Math.hypot(n[0], n[1], n[2]) || 1;
      out.push([a, b, c, Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / ln)]);
    };
    for (let i = 0; i < mid.length; i++) {
      face(ridge[i], 1, ridge[i + 1], 1, mid[i], 0.5);
      if (i + 1 < mid.length) {
        face(ridge[i + 1], 1, mid[i], 0.5, mid[i + 1], 0.5);
        face(mid[i], 0.5, mid[i + 1], 0.5, base[i], 0);
        face(mid[i + 1], 0.5, base[i], 0, base[i + 1], 0);
      }
    }
    return out;
  }

  function startWave() {
    if (!wave) buildWave();
    if (wave.on) return;
    wave.on = true;
    const tick = () => {
      if (!wave.on) return;
      sizeWave();
      drawWave();
      if (!calm()) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function stopWave() { if (wave) wave.on = false; }

  // the sky turns on like a tube warming up: a dot, a line, the picture
  function skyOn() {
    if (!sw || skyState !== 'night') return;
    skyState = 'busy'; cursor();
    buildSky();
    sw.hidden = false;
    startWave();
    powerUp(root.clientWidth / 2);
    const done = () => { root.classList.add('synthwave'); skyState = 'synthwave'; cursor(); announce(true); };
    if (calm() || !sw.animate) {
      sw.animate ? sw.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 }).onfinish = done : done();
      return;
    }
    sw.animate([
      { transform: 'scale(0.004, 0.003)', offset: 0 },
      { transform: 'scale(1, 0.003)', offset: 0.35 },
      { transform: 'scale(1, 1)', offset: 1 },
    ], { duration: 750, easing: 'ease-in' }).onfinish = done;
    flash.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { duration: 900, fill: 'forwards' });
  }

  // and back off: static over the whole sky, then it collapses (the night sky is behind it)
  let staticCanvas = null;
  function skyOff(done) {
    if (!sw || skyState !== 'synthwave') return;
    skyState = 'busy'; cursor();
    announce(false);
    const x = root.clientWidth / 2;
    const finish = () => {
      sw.hidden = true;
      if (staticCanvas) staticCanvas.style.display = 'none';
      flash.getAnimations().forEach((a) => a.cancel());
      skyState = 'night'; cursor();
      stopWave();
      if (done) done();
    };
    if (calm() || !sw.animate) {
      root.classList.remove('synthwave');
      sw.animate ? sw.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500 }).onfinish = finish : finish();
      return;
    }
    // static: a small canvas of noise, stretched over the screen, new noise every frame
    if (!staticCanvas) {
      staticCanvas = document.createElement('canvas');
      staticCanvas.className = 'sw-static';
      sw.appendChild(staticCanvas);
    }
    const cw = Math.ceil(root.clientWidth / 3), ch = Math.ceil(root.clientHeight / 3);
    staticCanvas.width = cw;
    staticCanvas.height = ch;
    staticCanvas.style.display = '';
    const ctx = staticCanvas.getContext('2d');
    const img = ctx.createImageData(cw, ch), px = new Uint32Array(img.data.buffer);
    const STATIC = 1000, t0 = performance.now();
    hiss(x, STATIC / 1000 + 0.1, 0.12);
    const noise = (now) => {
      for (let i = 0; i < px.length; i++) {
        const v = (Math.random() * 256) | 0;
        px[i] = 0xff000000 | (v << 16) | (v << 8) | v;
      }
      ctx.putImageData(img, 0, 0);
      if (now - t0 < STATIC) { requestAnimationFrame(noise); return; }
      // the night sky comes back behind the collapsing picture
      root.classList.remove('synthwave');
      powerDown(x, true);
      sw.animate([
        { transform: 'scale(1, 1)' },
        { transform: 'scale(1, 0.004)', offset: 0.45 },
        { transform: 'scale(0.003, 0.004)', offset: 0.75, opacity: 1 },
        { transform: 'scale(0.003, 0.004)', opacity: 0 },
      ], { duration: 900, easing: 'ease-in' }).onfinish = finish;
      flash.animate([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 1 }], { duration: 900, fill: 'forwards' });
    };
    requestAnimationFrame(noise);
  }

  // ---- clicking the computer ---------------------------------------------------------------------
  // the hand only shows when a click does something: on (the grid runs), or dark with the
  // synthwave sky up (back to the night); not while an effect is running
  function cursor() {
    if (monitor) monitor.classList.toggle('is-clickable', monitorState === 'on' || (monitorState === 'off' && skyState === 'synthwave'));
  }
  if (monitor) {
    monitor.classList.add('stamp-monitor');
    cursor();
    monitor.addEventListener('click', () => {
      if (monitorState === 'on') { if (gridRun && !gridRun.stopping) stopGrid(false); else startGrid(); }
      else if (monitorState === 'off' && skyState === 'synthwave') skyOff(monitorOn);
    });
  }

  if (window.CardMoon && window.CardMoon.addCollider) window.CardMoon.addCollider(collide);

  window.CardStamp = {
    // the secret word "synthwave" (badge.js): as if the moon hit the computer
    synthwave() { if (monitorState === 'on' && skyState === 'night') monitorOff(skyOn); },
    night() { if (monitorState === 'off' && skyState === 'synthwave') skyOff(monitorOn); },
    hats: () => hats.map((h) => h.state),
  };
})();
