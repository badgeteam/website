// Badge.Team Christmas card 2027: old badges lie half-buried in the snow, at angles,
// out towards the sides of the screen. Only as many as fit beside the card are shown
// (none on a narrow phone). Built by gen_card.py from src/snowbadges.js.
(() => {
  'use strict';
  const card = document.querySelector('.card');
  const layer = document.getElementById('layer-ground');
  if (!card || !layer) return;
  const root = document.documentElement;

  // file, aspect (width / height), longest side in card units
  const BADGES = [{"src": "badges_web/bornhack2026.svg", "aspect": 0.7484, "size": 165}, {"src": "badges_web/disobey2019.svg", "aspect": 0.9752, "size": 170}, {"src": "badges_web/eth0.svg", "aspect": 1.0, "size": 160}, {"src": "badges_web/hackerhotel2020.svg", "aspect": 0.5714, "size": 205}, {"src": "badges_web/hackerhotel2024.svg", "aspect": 0.7939, "size": 195}, {"src": "badges_web/hh2019.svg", "aspect": 0.5339, "size": 215}, {"src": "badges_web/konsool.svg", "aspect": 1.0, "size": 200}, {"src": "badges_web/mch2022.svg", "aspect": 1.5266, "size": 230}, {"src": "badges_web/sha2017.svg", "aspect": 1.1131, "size": 170}];
  const CARD_H = 1500;
  // empty snow at the card's own bottom corners (card units): x up to LEFT_X, from RIGHT_X
  const LEFT_X = 190, RIGHT_X = 885, CARD_W = 1080;
  const SNOW_TOP = 1300, SNOW_BOTTOM = 1480;   // where a badge's middle may sit (card units)
  const DEPTH = [0.7, 1.15];                   // size further back .. up front
  const MARGIN = 10;                           // px from the screen edge and between badges
  const MIN_PX = 54;                           // smaller than this on screen: not worth showing
  const BURIED = [0.32, 0.5];                  // share of a badge's height under the drift
  const SNOW = '#f2f6ff', DRIFT_TOP = '#e2e9fa', SHADOW = 'rgba(150, 165, 215, 0.35)';

  // the same layout every time for this visit: a seeded random
  let seed = (Math.random() * 2 ** 31) | 0;
  const seeded = (s) => () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

  const box = document.createElement('div');
  box.className = 'snow-badges';
  box.setAttribute('aria-hidden', 'true');
  layer.appendChild(box);
  const imgs = new Map();   // file -> <img>, kept so a re-layout does not reload them

  function drift(w, h, rnd) {
    // a mound of snow with a lumpy top, w x h px; the bottom edge melts into the snow
    const n = 5, pts = [];
    // a hill: lumpy on top, its ends coming down to the snow
    for (let i = 0; i <= n; i++) pts.push([(w * i) / n, i === 0 || i === n ? h * 0.97 : h * (0.16 + 0.2 * rnd())]);
    let d = `M0,${h} L${pts[0][0]},${pts[0][1].toFixed(1)}`;
    for (let i = 1; i <= n; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      d += ` Q${((x0 + x1) / 2).toFixed(1)},${(Math.min(y0, y1) - h * 0.12).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
    }
    d += ` L${w},${h} Z`;
    const id = `drift-${Math.round(rnd() * 1e9)}`;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${DRIFT_TOP}"/><stop offset="0.35" stop-color="${SNOW}"/>
        <stop offset="0.75" stop-color="${SNOW}"/><stop offset="1" stop-color="${SNOW}" stop-opacity="0"/></linearGradient></defs>
      <path d="${d}" fill="url(#${id})"/></svg>`;
  }

  function layout() {
    const rnd = seeded(seed);
    box.replaceChildren();
    const vw = root.clientWidth, vh = root.clientHeight;
    const b = card.getBoundingClientRect();
    const k = b.height / CARD_H;
    const yLo = b.top + SNOW_TOP * k, yHi = Math.max(yLo, Math.min(vh - 30, b.top + SNOW_BOTTOM * k));
    const sides = [
      { lo: MARGIN, hi: b.left + LEFT_X * k },               // left: screen edge .. card's empty corner
      { lo: b.left + RIGHT_X * k, hi: vw - MARGIN },        // right
    ];
    const placed = [];
    const order = BADGES.map((badge, i) => [rnd(), i]).sort((a, c) => a[0] - c[0]).map(([, i]) => BADGES[i]);
    let side = rnd() < 0.5 ? 0 : 1;

    for (const badge of order) {
      // where it lies (further back is higher up and smaller), its size on screen and a lean
      const depth = rnd();
      const y = yLo + depth * (yHi - yLo);
      const long = badge.size * k * (DEPTH[0] + depth * (DEPTH[1] - DEPTH[0]));
      const w = badge.aspect >= 1 ? long : long * badge.aspect;
      const h = badge.aspect >= 1 ? long / badge.aspect : long;
      if (long < MIN_PX) continue;
      const angle = (rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 32);
      const a = (angle * Math.PI) / 180;
      const bw = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
      const bh = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
      let spot = null;
      for (const s of [side, 1 - side]) {
        const S = sides[s];
        if (S.hi - S.lo < bw) continue;                     // not enough room on this side
        for (let tries = 0; tries < 24 && !spot; tries++) {
          const x = S.lo + bw / 2 + rnd() * (S.hi - S.lo - bw);
          const clear = placed.every((p) => Math.abs(p.x - x) > (p.bw + bw) / 2 + MARGIN
            || Math.abs(p.y - y) > (p.bh + bh) / 2 * 0.6);
          if (clear) spot = { x, y, s };
        }
        if (spot) break;
      }
      if (!spot) continue;
      side = 1 - spot.s;                                    // alternate sides
      placed.push({ x: spot.x, y: spot.y, bw, bh });

      const buried = BURIED[0] + rnd() * (BURIED[1] - BURIED[0]);
      const el = document.createElement('div');
      el.className = 'snow-badge';
      Object.assign(el.style, { left: `${spot.x}px`, top: `${spot.y}px`, zIndex: String(Math.round(depth * 100)) });
      // shadow on the snow behind it, the badge, then the drift in front
      const shadow = document.createElement('div');
      shadow.className = 'snow-badge-shadow';
      Object.assign(shadow.style, { width: `${bw * 1.1}px`, height: `${bh * 0.22}px`,
        left: `${-bw * 0.55 + bw * 0.06 * Math.sign(angle)}px`, top: `${bh * (0.5 - buried) - bh * 0.1}px`,
        background: `radial-gradient(closest-side, ${SHADOW}, transparent)` });
      let img = imgs.get(badge.src);
      if (!img) {
        img = new Image();
        img.decoding = 'async';
        img.fetchPriority = 'low';
        img.alt = '';
        img.draggable = false;
        img.src = badge.src;
        imgs.set(badge.src, img);
      }
      Object.assign(img.style, { width: `${w}px`, height: `${h}px`, left: `${-w / 2}px`, top: `${-h / 2}px`,
        transform: `rotate(${angle.toFixed(1)}deg)` });
      const dw = bw * 1.5, dh = bh * (buried + 0.2);
      const mound = document.createElement('div');
      mound.className = 'snow-badge-drift';
      Object.assign(mound.style, { left: `${-dw / 2}px`, top: `${bh / 2 - dh + bh * 0.04}px` });
      mound.innerHTML = drift(dw, dh, rnd);
      el.append(shadow, img, mound);
      box.appendChild(el);
    }
  }

  let timer = 0, ready = false;
  addEventListener('resize', () => { if (ready) { clearTimeout(timer); timer = setTimeout(layout, 120); } });
  // the badges are extras: start loading them only once the card itself has loaded
  const go = () => {
    ready = true;
    (window.requestIdleCallback || ((fn) => setTimeout(fn, 200)))(layout, { timeout: 1500 });
  };
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
})();
