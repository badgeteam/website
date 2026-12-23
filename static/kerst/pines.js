// Badge.Team Christmas card 2027: the pine trees on the hills are fireworks. Click one
// and it shakes, shoots up into the sky trailing sparks and bursts (fireworks.js);
// a while later a new one grows back from behind the hill.
// The pines are drawn here instead of in card_background.svg, on a layer lined up with
// every repeat of that background, so they can leave. Built by gen_card.py from src/pines.js.
(() => {
  'use strict';
  const card = document.querySelector('.card');
  if (!card) return;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement;
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  // in card (viewBox) units, per repeat of the background
  const CARD_W = 1080, CARD_H = 1500;
  const PINES = [[18, 1058, 30], [93, 1030, 38], [145, 1050, 30], [897, 1053, 30], [963, 1010, 40], [1025, 1052, 32]];                 // [x, tip y, half width]
  const BASE_Y = 1175;
  const COLOUR = '#1b1755';
  const SKY = 'M-200,-3000 H1280 V1124 H1080 C1025,1124 1005,1078 945,1078 C820,1078 640,1096 450,1108 C300,1116 150,1124 0,1124 H-200 Z';              // everything above the hill the pines stand behind
  const SHAKE_MS = 320;
  const FLIGHT_MS = [900, 1250];
  const REGROW_MS = [20000, 45000];
  const GROW_MS = 1400;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'bg-pines');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs><clipPath id="pine-sky" clipPathUnits="userSpaceOnUse"><path d="${SKY}"/></clipPath></defs>`;
  const world = document.createElementNS(SVG_NS, 'g');
  svg.appendChild(world);
  (document.getElementById('layer-pines') || document.body).appendChild(svg);

  const tiles = new Map();     // repeat index -> its <g>
  const rand = (a, b) => a + Math.random() * (b - a);
  let scale = 1, cardLeft = 0, cardTop = 0;

  function makeTile(k) {
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('transform', `translate(${k * CARD_W} 0)`);
    g.setAttribute('clip-path', 'url(#pine-sky)');
    PINES.forEach(([x, tip, half]) => {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('class', 'bg-pine');
      p.setAttribute('fill', COLOUR);
      p.setAttribute('d', `M${x},${tip} L${x + half},${BASE_Y} L${x - half},${BASE_Y} Z`);
      p.pine = { k, x, tip, half, busy: false };
      g.appendChild(p);
    });
    world.appendChild(g);
    return g;
  }

  function layout() {
    const b = card.getBoundingClientRect();
    scale = b.height / CARD_H;
    cardLeft = b.left; cardTop = b.top;
    world.setAttribute('transform', `translate(${b.left} ${b.top}) scale(${scale})`);
    const tw = CARD_W * scale;
    const first = Math.floor(-b.left / tw) - 1, last = Math.ceil((root.clientWidth - b.left) / tw);
    for (let k = first; k <= last; k++) if (!tiles.has(k)) tiles.set(k, makeTile(k));
    for (const [k, g] of tiles) if (k < first || k > last) { g.remove(); tiles.delete(k); }
  }

  // card units (of repeat k) <-> screen px
  const toScreen = (k, x, y) => [cardLeft + (k * CARD_W + x) * scale, cardTop + y * scale];
  const toCard = (k, sx, sy) => [(sx - cardLeft) / scale - k * CARD_W, (sy - cardTop) / scale];

  function launch(p) {
    const P = p.pine;
    if (P.busy || !window.CardFireworks) return;
    P.busy = true;
    p.classList.add('lit');
    const { kind, x: sx, y: sy } = window.CardFireworks.plan();
    const [tx, ty] = toCard(P.k, sx, sy);
    const mid = (P.tip + BASE_Y) / 2;                 // the pine's centre
    const dx = tx - P.x, dy = ty - mid;               // its whole flight
    const bend = rand(-0.35, 0.35) * Math.abs(dy);    // a gentle curve to one side
    const t0 = performance.now(), dur = rand(...FLIGHT_MS);
    const still = reduced && reduced.matches;
    const [px] = toScreen(P.k, P.x, P.tip);
    const sound = window.CardFireworks.sound;
    let whooshed = false;
    if (sound && !still) sound.fizz(px, SHAKE_MS / 1000);

    const tick = (now) => {
      const t = now - t0;
      if (t < SHAKE_MS && !still) {                   // fizzing before lift-off
        const j = Math.sin(t / 9) * 2.2;
        p.setAttribute('transform', `translate(${j.toFixed(2)} 0)`);
        if (Math.random() < 0.5) window.CardFireworks.trail(...toScreen(P.k, P.x + rand(-P.half, P.half) * 0.6, BASE_Y - 30));
        requestAnimationFrame(tick);
        return;
      }
      if (!whooshed) { whooshed = true; if (sound) sound.launch(px, (dur / 1000) * 0.9); }
      const u = Math.min(1, (t - (still ? 0 : SHAKE_MS)) / dur);
      const e = u * u * (3 - 2 * u);                  // speeds up, then slows to the burst
      const ox = dx * e + bend * 4 * e * (1 - e), oy = dy * e;
      // lean into the direction of flight
      const vx = dx + bend * 4 * (1 - 2 * e), vy = dy;
      const lean = (Math.atan2(vx, -vy) * 180) / Math.PI;
      p.setAttribute('transform',
        `translate(${ox.toFixed(1)} ${oy.toFixed(1)}) rotate(${lean.toFixed(1)} ${P.x} ${mid})`);
      const [bx, by] = toScreen(P.k, P.x + ox, BASE_Y - 20 + oy);
      window.CardFireworks.trail(bx, by, 2);
      if (u < 1) { requestAnimationFrame(tick); return; }
      p.style.visibility = 'hidden';
      p.classList.remove('lit');
      window.CardFireworks.burst(...toScreen(P.k, tx, ty), kind);
      setTimeout(() => regrow(p), rand(...REGROW_MS));
    };
    requestAnimationFrame(tick);
  }

  // a new pine comes up from behind the hill
  function regrow(p) {
    const P = p.pine;
    const height = BASE_Y - P.tip;
    p.setAttribute('transform', `translate(0 ${height})`);
    p.style.visibility = '';
    const t0 = performance.now();
    const tick = (now) => {
      const u = Math.min(1, (now - t0) / GROW_MS), e = 1 - Math.pow(1 - u, 3);
      p.setAttribute('transform', `translate(0 ${(height * (1 - e)).toFixed(1)})`);
      if (u < 1) requestAnimationFrame(tick);
      else { p.removeAttribute('transform'); P.busy = false; }
    };
    requestAnimationFrame(tick);
  }

  // Hit-testing is done here rather than by the browser: Chrome does not reliably hit
  // clipped content. A pine is hit inside its shape and above the hill it stands behind.
  const skyPath = svg.querySelector('#pine-sky path');
  function pineAt(cx, cy) {
    for (const [, g] of tiles) {
      const ctm = g.getScreenCTM();
      if (!ctm) continue;
      const pt = new DOMPoint(cx, cy).matrixTransform(ctm.inverse());
      if (!skyPath.isPointInFill(pt)) continue;
      for (const p of g.children) {
        if (!p.pine.busy && p.isPointInFill(pt)) return p;
      }
    }
    return null;
  }
  // only clicks that reach the page itself: not the card's drawing, the moon or a dialog
  const onSky = (e) => e.target === document.body || e.target === root || e.target.closest?.('.sky-layer');
  addEventListener('click', (e) => {
    if (e.defaultPrevented || !onSky(e)) return;
    const p = pineAt(e.clientX, e.clientY);
    if (p) launch(p);
  });
  addEventListener('pointermove', (e) => {
    root.classList.toggle('pine-hover', !!(onSky(e) && pineAt(e.clientX, e.clientY)));
  }, { passive: true });

  addEventListener('resize', layout);
  layout();
})();
