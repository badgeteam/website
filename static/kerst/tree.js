// Badge.Team Christmas card 2027: the tree bends (and creaks) when the moon hits or pushes
// it, and snow falls off its branches in bits, with a soft rush. moon.js calls window.CardTree.moon();
// window.CardTree.shake() (a shaken phone, eggs.js) sways it and adds a snow-globe flurry.
// Built by gen_card.py from src/tree.js. Everything here is in card (viewBox) units.
(() => {
  'use strict';
  const card = document.querySelector('.card');
  const tree = document.getElementById('card-tree');
  const fx = document.getElementById('card-fx');
  if (!card || !tree || !fx) return;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const CARD_H = 1500;
  const CX = 540, BASE_Y = 1180, TOP_Y = 400;
  // per tier: top y, top half-width, middle y, middle half-width, bottom y, bottom half-width, sag
  const TIERS = [[400, 0, 525, 76.5, 612, 150, 14], [600, 62, 705, 155.5, 770, 225, 18], [765, 98, 855, 191.5, 940, 300, 20], [935, 124, 1065, 301.5, 1110, 375, 22]];
  const STIFF = 55;          // spring: 1/s^2 (about 1.2 swings a second)
  const DAMP = 3.2;          // 1/s
  const MAX_BEND = 170;      // how far the top can lean
  const PUSH = 0.9;          // share of a hit's speed that goes into the swing
  const MOON_BOUNCE = 0.35;  // share of its speed the moon keeps bouncing off
  const KNOCK_SPEED = 120;   // a hit at least this fast knocks snow off
  const SHAKE_SPEED = 280;   // branches moving faster than this shed snow
  // The lower tiers hardly sway, so their snow comes off more easily (top tier first):
  const KNOCK_EASE = [1, 1.35, 1.7, 2];     // reach of a hit
  const SHAKE_EASE = [1, 1.5, 2.2, 3];      // feel of a swing
  const GRAVITY = 1500, AIR = 0.6;
  const GROUND_TOP = 1262, GROUND_DEPTH = 150;
  const MELT_MS = 2600;
  const REGROW_MS = [14000, 28000];
  const MAX_FLAKES = 420;

  const tierEls = TIERS.map((_, i) => document.getElementById(`tier-${i + 1}`));
  const pieces = [...tree.querySelectorAll('.snow')].map((el) => ({
    el, tier: Number(el.dataset.tier) - 1, x: Number(el.dataset.x), y: Number(el.dataset.y),
    len: el.getTotalLength(), down: false,
  }));

  let bend = 0, bendV = 0, running = false, last = 0;
  const flakes = [];

  // ---- sound (music.js's effects bus): the trunk creaks, falling snow rushes -----------
  const rnd = (a, b) => a + Math.random() * (b - a);
  const audio = () => {
    const A = window.CardAudio;
    return A && A.context && !A.muted && A.voice ? A : null;
  };
  const toScreenX = (x) => {
    const b = card.getBoundingClientRect();
    return b.left + (x * b.height) / CARD_H;
  };
  let lastCreak = 0;

  // wood under strain: stick-slip, a fast train of tiny clicks through resonant filters
  function creak(x, strength) {
    const A = audio();
    if (!A) return;
    const now = performance.now();
    if (now - lastCreak < 260) return;
    lastCreak = now;
    const ctx = A.context, t = ctx.currentTime, sr = ctx.sampleRate;
    const dur = 0.3 + 0.55 * strength, n = Math.ceil(dur * sr);
    const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
    const period = rnd(0.006, 0.012), drift = rnd(-0.5, 0.7);
    for (let pos = 0; pos < n;) {
      const k = pos / n;
      const amp = Math.pow(Math.sin(Math.PI * k), 0.6) * (0.55 + 0.45 * Math.random());
      for (let j = 0; j < 48 && pos + j < n; j++) d[pos + j] += amp * Math.exp(-j / 7) * (j ? Math.random() * 2 - 1 : 1);
      pos += Math.max(8, Math.round(sr * period * (1 + drift * k) * rnd(0.8, 1.25)));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rnd(0.85, 1.15);
    const f = rnd(380, 720), out = A.voice(x);
    const g = ctx.createGain();
    g.gain.value = 0.5 + 0.7 * strength;
    for (const [freq, q, level] of [[f, 7, 1], [f * 2.4, 5, 0.45], [f * 0.5, 4, 0.5]]) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq;
      bp.Q.value = q;
      const lv = ctx.createGain();
      lv.gain.value = level;
      src.connect(bp).connect(lv).connect(g);
    }
    g.connect(out);
    src.start(t);
  }

  // snow sliding off and coming down: one soft rush for everything that falls together
  let pending = 0, pendingX = 0, rushTimer = 0;
  function rush(x) {
    pending++;
    pendingX = x;
    if (rushTimer) return;
    rushTimer = setTimeout(() => {
      rushTimer = 0;
      const amount = pending;
      pending = 0;
      const A = audio();
      if (!A) return;
      const ctx = A.context, t = ctx.currentTime, size = Math.min(1, amount / 6);
      const dur = 0.6 + 0.8 * size;
      const src = ctx.createBufferSource();
      src.buffer = A.noise();
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.7;
      bp.frequency.setValueAtTime(rnd(2600, 3400), t);
      bp.frequency.exponentialRampToValueAtTime(rnd(700, 1000), t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12 + 0.3 * size, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp).connect(g).connect(A.voice(toScreenX(pendingX)));
      src.start(t, Math.random() * 1.5);
      src.stop(t + dur + 0.05);
    }, 70);
  }

  const clampBend = (v) => Math.max(-MAX_BEND, Math.min(MAX_BEND, v));
  const sOf = (y) => Math.max(0, Math.min(1, (BASE_Y - y) / (BASE_Y - TOP_Y)));
  const share = (y) => sOf(y) ** 2;                 // how much of the top's lean reaches height y
  const offsetAt = (y) => bend * share(y);
  const slopeAt = (y) => (bend * 2 * sOf(y)) / (BASE_Y - TOP_Y);

  // each tier is rigid: turned about the middle of its lower edge, then shifted with the trunk line
  function pose(i) {
    const yb = TIERS[i][4];
    return { dx: offsetAt(yb), a: Math.atan(slopeAt(yb)), yb };
  }
  function place(i, x, y) {
    const p = pose(i), c = Math.cos(p.a), s = Math.sin(p.a);
    return [CX + (x - CX) * c - (y - p.yb) * s + p.dx, p.yb + (x - CX) * s + (y - p.yb) * c];
  }
  function draw() {
    tierEls.forEach((el, i) => {
      if (!el) return;
      const p = pose(i);
      el.setAttribute('transform', Math.abs(bend) < 0.05 ? '' :
        `translate(${p.dx.toFixed(2)} 0) rotate(${((p.a * 180) / Math.PI).toFixed(3)} ${CX} ${p.yb})`);
    });
  }

  // the tree's half-width at height y (unbent), or -1 above/below it
  function halfWidth(y) {
    let hw = -1;
    for (const [ty, thw, my, mhw, ey, ehw, sag] of TIERS) {
      if (y < ty || y > ey + sag) continue;
      const v = y <= my ? thw + ((mhw - thw) * (y - ty)) / (my - ty)
        : y <= ey ? mhw + ((ehw - mhw) * (y - my)) / (ey - my) : ehw;
      hw = Math.max(hw, v);
    }
    return hw;
  }

  function spawnFlakes(piece, vx, vy) {
    const n = 6;
    for (let j = 0; j < n && flakes.length < MAX_FLAKES; j++) {
      const pt = piece.el.getPointAtLength((piece.len * (j + 0.5)) / n);
      const [x, y] = place(piece.tier, pt.x, pt.y);
      const el = document.createElementNS(SVG_NS, 'circle');
      const r = 3 + Math.random() * 3.5;
      el.setAttribute('r', r.toFixed(1));
      el.setAttribute('cx', x.toFixed(1));
      el.setAttribute('cy', y.toFixed(1));
      fx.appendChild(el);
      flakes.push({
        el, x, y,
        vx: vx + 0.6 * bendV * share(y) + (Math.random() - 0.5) * 120,
        vy: vy - 20 - Math.random() * 140,
        ground: GROUND_TOP + Math.random() * GROUND_DEPTH,
        landed: 0,
      });
    }
  }

  function drop(piece, vx, vy) {
    piece.down = true;
    rush(piece.x);
    piece.el.classList.add('fallen');
    spawnFlakes(piece, vx, vy);
    const wait = REGROW_MS[0] + Math.random() * (REGROW_MS[1] - REGROW_MS[0]);
    setTimeout(() => { piece.down = false; piece.el.classList.remove('fallen'); }, wait);
  }

  // knock off the snow within `reach` of the moon's edge
  function knock(cx, cy, r, reach, vx, vy) {
    for (const p of pieces) {
      if (p.down) continue;
      const [x, y] = place(p.tier, p.x, p.y);
      if (Math.hypot(x - cx, y - cy) < r + reach * KNOCK_EASE[p.tier]) drop(p, vx, vy);
    }
  }

  function start() {
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
  }

  function step(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;

    bendV += (-STIFF * bend - DAMP * bendV) * dt;
    bend = clampBend(bend + bendV * dt);
    if (Math.abs(bend) < 0.05 && Math.abs(bendV) < 0.5) { bend = 0; bendV = 0; }
    draw();
    if (bend !== 0 && window.CardMoon) window.CardMoon.wake();

    // a hard swing shakes snow loose
    for (const p of pieces) {
      if (p.down) continue;
      const speed = Math.abs(bendV * share(p.y)) * SHAKE_EASE[p.tier];
      if (speed > SHAKE_SPEED && Math.random() < (dt * (speed - SHAKE_SPEED)) / 900) drop(p, 0, 0);
    }

    for (let i = flakes.length - 1; i >= 0; i--) {
      const fl = flakes[i];
      if (!fl.landed && fl.drift) {
        // flurry snow: drifts down at its own slow speed, swaying
        fl.vy += (fl.drift - fl.vy) * Math.min(1, 2 * dt);
        fl.vx *= 1 - 1.5 * dt;
        fl.x += (fl.vx + Math.sin(now / 700 + fl.phase) * 28) * dt;
        fl.y += fl.vy * dt;
        if (fl.y >= fl.ground) { fl.y = fl.ground; fl.landed = now; }
        fl.el.setAttribute('cx', fl.x.toFixed(1));
        fl.el.setAttribute('cy', fl.y.toFixed(1));
      } else if (!fl.landed) {
        fl.vy += GRAVITY * dt;
        fl.vx *= 1 - AIR * dt;
        fl.x += fl.vx * dt;
        fl.y += fl.vy * dt;
        if (fl.y >= fl.ground) { fl.y = fl.ground; fl.landed = now; }
        fl.el.setAttribute('cx', fl.x.toFixed(1));
        fl.el.setAttribute('cy', fl.y.toFixed(1));
      } else {
        const left = 1 - (now - fl.landed) / MELT_MS;
        if (left <= 0) { fl.el.remove(); flakes.splice(i, 1); continue; }
        fl.el.setAttribute('opacity', left.toFixed(2));
      }
    }

    if (bend !== 0 || flakes.length) requestAnimationFrame(step);
    else running = false;
  }

  // Called by moon.js with the moon in screen px: {x, y, r, vx, vy, dt, dragging}.
  // Updates it and returns true when the tree pushed the moon.
  function moon(m) {
    const b = card.getBoundingClientRect();
    const k = b.height / CARD_H;
    const cx = (m.x - b.left) / k, cy = (m.y - b.top) / k, r = m.r / k;
    const vx = m.vx / k, vy = m.vy / k;

    // deepest overlap, tried at a few heights across the moon
    let hit = null;
    for (const f of [-0.8, -0.5, -0.2, 0, 0.2, 0.5, 0.8]) {
      const y = cy + f * r;
      const hw = halfWidth(y);
      if (hw < 0) continue;
      const dx = cx - (CX + offsetAt(y));
      const pen = hw + Math.sqrt(1 - f * f) * r - Math.abs(dx);
      if (pen > 0 && (!hit || pen > hit.pen)) hit = { pen, y, side: Math.sign(dx) || 1 };
    }
    if (!hit) return false;
    const w = Math.max(share(hit.y), 0.04);
    start();

    if (m.dragging) {
      // the tree gives way to a moon pushed into it, and loses the snow it touches
      const before = bend;
      bend = clampBend(bend - (hit.side * hit.pen) / w);
      bendV = (bend - before) / Math.max(m.dt, 1 / 120);
      draw();
      knock(cx, cy, r, 6, vx * 0.3, vy * 0.3);
      if (Math.abs(bendV) > 120) creak(m.x, Math.min(1, Math.abs(bendV) / 900));
      return false;
    }

    const into = -hit.side;                 // the way the moon pushes the tree
    const treeV = bendV * w;                // the tree's own speed where it is hit
    const rel = vx - treeV;
    m.x += hit.side * hit.pen * k;          // out of the branches
    if (rel * into > 0) {
      const speed = Math.abs(rel);
      bendV += into * speed * PUSH * Math.sqrt(w);
      creak(m.x, Math.min(1, speed / 1600));
      m.vx = (treeV - rel * MOON_BOUNCE) * k;
      // a harder hit shakes loose the snow further from where it lands
      if (speed > KNOCK_SPEED) knock(cx, cy, r, Math.min(130, 30 + speed * 0.06), vx * 0.15, vy * 0.15);
    }
    return true;
  }

  // shaken like a snow globe: the tree sways, loses snow, and snow whirls down over the card
  const FLURRY = 140;
  function shake(strength = 1) {
    strength = Math.max(0.2, Math.min(1.5, strength));
    bendV += (Math.random() < 0.5 ? -1 : 1) * (350 + 450 * strength);
    for (const p of pieces) if (!p.down && Math.random() < 0.35 * strength) drop(p, 0, 0);
    const b = card.getBoundingClientRect(), k = b.height / CARD_H;
    const left = -b.left / k, width = innerWidth / k;   // the whole width of the screen, in card units
    const n = Math.round(FLURRY * Math.min(1, strength));
    for (let j = 0; j < n && flakes.length < MAX_FLAKES; j++) {
      const el = document.createElementNS(SVG_NS, 'circle');
      const r = 2 + Math.random() * 3.5;
      const x = left + Math.random() * width, y = -40 - Math.random() * 900;
      el.setAttribute('r', r.toFixed(1));
      el.setAttribute('cx', x.toFixed(1));
      el.setAttribute('cy', y.toFixed(1));
      fx.appendChild(el);
      flakes.push({ el, x, y, vx: (Math.random() - 0.5) * 300 * strength, vy: 0,
        drift: 140 + r * 30 + Math.random() * 60, phase: Math.random() * 7,
        ground: GROUND_TOP + Math.random() * GROUND_DEPTH, landed: 0 });
    }
    creak(innerWidth / 2, Math.min(1, strength));
    start();
  }

  window.CardTree = { moon, shake };
})();
