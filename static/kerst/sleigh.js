// Badge.Team Christmas card 2027: every once in a while, at random, the silhouette of
// Santa's sleigh and reindeer flies through the sky behind the card, trailing sparkles.
// Built by gen_card.py from src/sleigh.js.
(() => {
  'use strict';
  const layer = document.getElementById('layer-sleigh');
  if (!layer) return;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement;
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  const FIRST_MS = [12000, 25000];   // first pass after...
  const EVERY_MS = [40000, 90000];   // ...then one every...
  const FLIGHT_S = [10, 15];         // seconds to cross the screen
  const ART_W = 520, ART_H = 130;    // the drawing below, facing right
  const CARD_H = 1500;

  // One reindeer, facing right; its legs swing about their hips (see card.css).
  const deer = (x, phase) => `
    <g class="deer" transform="translate(${x} 0)" style="--phase:${phase}s">
      <g class="deer-bob">
        <ellipse cx="30" cy="60" rx="26" ry="11"/>
        <path d="M46,54 L58,36 L66,39 L57,62 Z"/>
        <path d="M57,35 C61,29 71,29 78,33 L81,38 C75,41 66,42 60,42 Z"/>
        <path d="M58,33 L55,27 L61,31 Z"/>
        <path d="M5,55 L-2,50 L4,60 Z"/>
        <g class="antler" fill="none" stroke-width="1.8" stroke-linecap="round">
          <path d="M62,33 C60,23 56,17 51,12 M58,23 L50,22 M56,18 L59,9"/>
          <path d="M66,33 C68,24 72,18 77,13 M70,23 L78,21 M73,17 L71,8"/>
        </g>
        <g class="legs" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
          <g class="leg front" style="transform-origin:46px 64px"><path d="M46,64 L52,76 L60,80"/></g>
          <g class="leg front late" style="transform-origin:42px 65px"><path d="M42,65 L47,78 L54,83"/></g>
          <g class="leg hind" style="transform-origin:12px 64px"><path d="M12,64 L4,76 L-5,79"/></g>
          <g class="leg hind late" style="transform-origin:16px 65px"><path d="M16,65 L9,78 L1,82"/></g>
        </g>
      </g>
    </g>`;

  const ART = `
    <g class="sleigh-art" fill="#0a0922" stroke="#0a0922" filter="url(#sleigh-rim)">
      <path class="reins" fill="none" stroke-width="1.3" d="M88,55 C120,62 150,62 180,58 L272,58 L364,58 L456,58"/>
      ${deer(150, 0)}${deer(242, 0.12)}${deer(334, 0.24)}${deer(426, 0.36)}
      <g class="sled">
        <path fill="none" stroke-width="4" stroke-linecap="round" d="M2,113 C12,124 44,124 108,120 C126,119 134,108 124,99"/>
        <path fill="none" stroke-width="3" d="M26,118 L30,100 M84,119 L88,100"/>
        <path d="M8,101 L17,62 C19,53 30,51 34,59 L41,76 L96,76 C105,76 112,82 114,90 L116,101 Z"/>
        <ellipse cx="25" cy="52" rx="16" ry="21"/>
        <path d="M20,32 L25,26 L31,32 Z"/>
        <!-- Santa: hunched, beard blowing forward, hat flopping back, reins in hand -->
        <path d="M43,78 C41,60 48,47 62,46 C75,45 82,55 80,78 Z"/>
        <circle cx="68" cy="38" r="8"/>
        <path d="M63,40 C64,52 76,55 83,44 C80,40 75,38 70,38 Z"/>
        <path d="M60,35 C60,27 66,22 74,23 C80,25 81,31 78,34 Z"/>
        <path fill="none" stroke-width="4.5" stroke-linecap="round" d="M66,25 C58,19 51,22 48,29"/>
        <circle cx="47" cy="31" r="3.6"/>
        <path fill="none" stroke-width="5" stroke-linecap="round" d="M70,55 C78,57 84,57 90,54"/>
      </g>
    </g>`;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'sleigh');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <defs>
      <filter id="sleigh-rim" x="-10%" y="-20%" width="120%" height="140%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="1.2" result="d"/>
        <feGaussianBlur in="d" stdDeviation="1.4" result="b"/>
        <feFlood flood-color="#c9d5ff" flood-opacity="0.55"/>
        <feComposite in2="b" operator="in" result="rim"/>
        <feMerge><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <g class="sleigh-dust" fill="#ffe3a0"></g>
    <g class="sleigh-fly" visibility="hidden"><g class="sleigh-face">${ART}</g></g>`;
  layer.appendChild(svg);
  const fly = svg.querySelector('.sleigh-fly');
  const face = svg.querySelector('.sleigh-face');
  const dust = svg.querySelector('.sleigh-dust');

  const rand = (a, b) => a + Math.random() * (b - a);
  let flying = false;

  function pass() {
    if (flying || (reduced && reduced.matches) || document.hidden) { schedule(EVERY_MS); return; }
    flying = true;
    const w = root.clientWidth, h = root.clientHeight;
    const size = Math.max(200, Math.min(460, w * 0.32));     // drawn width in px
    const s = size / ART_W;
    const rightward = Math.random() < 0.5;
    // a clear stretch of sky: between the title and the moon, or above the card on tall screens
    const card = document.querySelector('.card');
    const b = card ? card.getBoundingClientRect() : { top: 0, height: h };
    const k = b.height / CARD_H, tall = ART_H * s;
    const bands = [[b.top + 330 * k, b.top + 480 * k - tall]];
    if (b.top > tall + 0.06 * h) bands.push([0.04 * h, b.top - tall]);
    const [lo, hi] = bands[(Math.random() * bands.length) | 0];
    const y0 = rand(lo, Math.max(lo, hi)), climb = h * rand(-0.02, 0.03);
    const wave = h * rand(0.015, 0.035), waves = rand(1, 2.2);
    const x0 = rightward ? -size - 40 : w + 40, x1 = rightward ? w + 40 : -size - 40;
    const dur = rand(...FLIGHT_S) * 1000 * Math.max(0.6, Math.min(1.2, w / 1200));
    // face the way it flies
    face.setAttribute('transform', rightward ? '' : `translate(${ART_W} 0) scale(-1 1)`);
    fly.setAttribute('visibility', 'visible');
    const bits = [];
    const t0 = performance.now();
    let lastY = y0;

    const tick = (now) => {
      const u = Math.min(1, (now - t0) / dur);
      const x = x0 + (x1 - x0) * u;
      const y = y0 - climb * u + Math.sin(u * Math.PI * 2 * waves) * wave;
      const tilt = Math.max(-8, Math.min(8, (y - lastY) * (rightward ? 1.5 : -1.5)));
      lastY = y;
      fly.setAttribute('transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(4)}) rotate(${tilt.toFixed(2)} ${ART_W / 2} ${ART_H / 2})`);

      // a trail of sparkles from the runners
      if (u < 1 && Math.random() < 0.7) {
        const c = document.createElementNS(SVG_NS, 'circle');
        const bx = rightward ? x + 8 * s : x + (ART_W - 8) * s;
        c.setAttribute('cx', (bx + rand(-6, 6)).toFixed(1));
        c.setAttribute('cy', (y + 118 * s + rand(-4, 4)).toFixed(1));
        c.setAttribute('r', rand(0.8, 2).toFixed(1));
        dust.appendChild(c);
        bits.push({ c, born: now, life: rand(900, 1800), vy: rand(4, 14) });
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i], age = (now - b.born) / b.life;
        if (age >= 1) { b.c.remove(); bits.splice(i, 1); continue; }
        b.c.setAttribute('cy', (Number(b.c.getAttribute('cy')) + b.vy / 60).toFixed(1));
        b.c.setAttribute('opacity', ((1 - age) * (0.6 + 0.4 * Math.random())).toFixed(2));
      }

      if (u < 1 || bits.length) { requestAnimationFrame(tick); return; }
      fly.setAttribute('visibility', 'hidden');
      flying = false;
      schedule(EVERY_MS);
    };
    requestAnimationFrame(tick);
  }

  function schedule([a, b]) { setTimeout(pass, rand(a, b)); }

  window.CardSleigh = { fly: pass };   // to call it in right away
  schedule(FIRST_MS);
})();
