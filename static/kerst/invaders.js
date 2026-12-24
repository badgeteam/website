// Badge.Team Christmas card 2027: once Santa's sleigh has been knocked out of the sky,
// pixel-art space invaders start dropping in. Hit one with a thrown moon for points;
// the score (in a little pixel font) shows up top right after the first hit. If one
// reaches the snow it is game over: the moon pops, and five seconds later it all restarts.
// Built by gen_card.py from src/invaders.js.
(() => {
  'use strict';
  // in the foreground: their own layer in front of the card (see card.css .invaders-layer)
  const layer = document.createElement('div');
  layer.className = 'invaders-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const root = document.documentElement;

  // ---- the aliens: two frames each, 'X' is a pixel. Original designs in the 8-bit style.
  const TYPES = {
    zipper: {           // small and quick
      points: 10000, weight: 0.15, step: 170, frames: [
        ['..XXXX..', '.XXXXXX.', 'XX.XX.XX', 'XXXXXXXX', '.X.XX.X.', 'X..XX..X'],
        ['..XXXX..', '.XXXXXX.', 'XX.XX.XX', 'XXXXXXXX', '.XX..XX.', 'X.X..X.X'],
      ],
    },
    cyclops: {          // one big eye
      points: 5000, weight: 0.35, step: 250, frames: [
        ['....XXX....', '..XXXXXXX..', '.XXX...XXX.', 'XXX..X..XXX', 'XXXX...XXXX',
          '.XXXXXXXXX.', '..X.X.X.X..', '.X.X...X.X.'],
        ['....XXX....', '..XXXXXXX..', '.XXX...XXX.', 'XXX.X...XXX', 'XXXX...XXXX',
          '.XXXXXXXXX.', '..X.X.X.X..', 'X.X.....X.X'],
      ],
    },
    clawd: {            // rare: the orange Claude robot, little arms out, shuffling its feet
      points: 50000, weight: 0.04, step: 210, colour: '#e8875f', frames: [
        ['..XXXXXXX..', '..X.XXX.X..', '..XXXXXXX..', 'XXXXXXXXXXX', '..XXXXXXX..', '..X.X.X.X..', '..X.X.X.X..'],
        ['..XXXXXXX..', '..X.XXX.X..', 'XXXXXXXXXXX', '..XXXXXXX..', '..XXXXXXX..', '..X.X.X.X..', '.X..X.X..X.'],
      ],
    },
    chomper: {          // big, slow, all teeth
      points: 1000, weight: 0.46, step: 330, frames: [
        ['.X........X.', '..X......X..', '..XXXXXXXX..', '.XXXXXXXXXX.', 'XX.XX..XX.XX',
          'XXXXXXXXXXXX', 'XX.X.XX.X.XX', '...XX..XX...'],
        ['X..........X', '.X........X.', '..XXXXXXXX..', '.XXXXXXXXXX.', 'XX.XX..XX.XX',
          'XXXXXXXXXXXX', 'X.X.X..X.X.X', '.XX......XX.'],
      ],
    },
  };
  const BOOM = ['X...X...X', '.X..X..X.', '..X...X..', 'XX.....XX', '..X...X..', '.X..X..X.', 'X...X...X'];
  const COLOURS = ['#ff3cac', '#39ff14', '#00e5ff', '#ffe600', '#ff7a00', '#b14cff', '#ff2a2a'];
  const MAX_ALIVE = 5;
  const SPAWN_MS = [3500, 9000];
  const CARD_H = 1500;
  const GROUND = 1235;          // card y of the snow: an invader touching it is game over
  const POP_AFTER_MS = 1500;    // game over: the moon pops this long after...
  const BACK_AFTER_MS = 5000;   // ...and comes back this long after that

  // ---- a 5x7 pixel font for the score
  const FONT = {
    0: ['.XXX.', 'X...X', 'X..XX', 'X.X.X', 'XX..X', 'X...X', '.XXX.'],
    1: ['..X..', '.XX..', '..X..', '..X..', '..X..', '..X..', '.XXX.'],
    2: ['.XXX.', 'X...X', '....X', '...X.', '..X..', '.X...', 'XXXXX'],
    3: ['XXXX.', '....X', '....X', '.XXX.', '....X', '....X', 'XXXX.'],
    4: ['...X.', '..XX.', '.X.X.', 'X..X.', 'XXXXX', '...X.', '...X.'],
    5: ['XXXXX', 'X....', 'XXXX.', '....X', '....X', 'X...X', '.XXX.'],
    6: ['.XXX.', 'X....', 'X....', 'XXXX.', 'X...X', 'X...X', '.XXX.'],
    7: ['XXXXX', '....X', '...X.', '..X..', '.X...', '.X...', '.X...'],
    8: ['.XXX.', 'X...X', 'X...X', '.XXX.', 'X...X', 'X...X', '.XXX.'],
    9: ['.XXX.', 'X...X', 'X...X', '.XXXX', '....X', '....X', '.XXX.'],
    S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
    C: ['.XXX.', 'X...X', 'X....', 'X....', 'X....', 'X...X', '.XXX.'],
    O: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
    R: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
    E: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
    G: ['.XXX.', 'X...X', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXXX'],
    A: ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
    M: ['X...X', 'XX.XX', 'X.X.X', 'X.X.X', 'X...X', 'X...X', 'X...X'],
    V: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..'],
    '+': ['.....', '..X..', '..X..', 'XXXXX', '..X..', '..X..', '.....'],
    ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[(Math.random() * list.length) | 0];

  // rows of 'X' -> one SVG path of unit squares
  function pixels(rows, ox = 0, oy = 0) {
    let d = '';
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === 'X') d += `M${ox + x},${oy + y}h1v1h-1z`;
    });
    return d;
  }
  function text(str) {
    let d = '', x = 0;
    for (const ch of str) { d += pixels(FONT[ch] || FONT[' '], x, 0); x += 6; }
    return { d, w: x - 1, h: 7 };
  }
  function sprite(rows, colour, px) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    const w = rows[0].length, h = rows.length;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width', w * px);
    svg.setAttribute('height', h * px);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.style.color = colour;
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('fill', 'currentColor');
    path.setAttribute('d', pixels(rows));
    svg.appendChild(path);
    return { svg, path };
  }

  // ---- 8-bit sound (music.js's effects bus) -------------------------------------
  function audio() {
    const A = window.CardAudio;
    return A && A.context && !A.muted && A.voice ? A : null;
  }
  // crunchy noise (held at a falling, low sample rate) and a square wave diving down
  function explosionSound(x) {
    const A = audio();
    if (!A) return;
    const ctx = A.context, t = ctx.currentTime, out = A.voice(x), sr = ctx.sampleRate;
    const len = Math.round(sr * 0.5), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    for (let i = 0, hold = 0, v = 0; i < len; i++) {
      const k = i / len;
      hold -= (7000 * (1 - k) + 500) / sr;
      if (hold <= 0) { v = Math.random() < 0.5 ? -1 : 1; hold = 1; }
      d[i] = v * Math.pow(1 - k, 1.6) * 0.45;
    }
    const n = ctx.createBufferSource();
    n.buffer = b;
    n.connect(out);
    n.start(t);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(880, t);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.3);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + 0.34);
  }
  // a little arpeggio for the points; higher and longer for the rare ones
  function scoreSound(x, points) {
    const A = audio();
    if (!A) return;
    const ctx = A.context, t = ctx.currentTime + 0.12, out = A.voice(x);
    const notes = points >= 50000 ? [523, 659, 784, 1047, 784, 1047, 1319, 1568, 2093]
      : points >= 10000 ? [523, 659, 784, 1047, 1319] : points >= 5000 ? [523, 659, 784, 1047] : [440, 659];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = t + i * 0.055;
      o.type = 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.06, at + 0.005);
      g.gain.setValueAtTime(0.06, at + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
      o.connect(g).connect(out);
      o.start(at); o.stop(at + 0.07);
    });
  }

  // ---- the score, top right, after the first hit ----------------------------------
  let score = 0, shown = 0, scoreBox = null, scoreDigits = null, live = null;
  const DIGITS = 7, SCORE_PX = 3;
  function showScore() {
    if (scoreBox) return;
    scoreBox = document.createElement('div');
    scoreBox.className = 'score';
    const label = text('SCORE');
    const svg = document.createElementNS(SVG_NS, 'svg');
    const w = label.w + 6 + DIGITS * 6 - 1;
    svg.setAttribute('viewBox', `-1 -1 ${w + 2} 9`);
    svg.setAttribute('width', (w + 2) * SCORE_PX);
    svg.setAttribute('height', 9 * SCORE_PX);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<path class="score-label" d="${label.d}"/><path class="score-digits" transform="translate(${label.w + 6} 0)"/>`;
    scoreDigits = svg.querySelector('.score-digits');
    live = document.createElement('span');
    live.className = 'visually-hidden';
    live.setAttribute('aria-live', 'polite');
    scoreBox.append(svg, live);
    document.body.appendChild(scoreBox);
  }
  function drawScore(n) {
    scoreDigits.setAttribute('d', text(String(n).padStart(DIGITS, '0')).d);
  }
  let counting = false;
  function addScore(points) {
    showScore();
    score += points;
    live.textContent = `Score ${score}`;
    if (counting) return;
    counting = true;
    const tick = () => {                              // count up like an arcade machine
      const gap = score - shown;
      shown += Math.max(100, Math.ceil(gap / 8 / 100) * 100);
      if (shown >= score) shown = score;
      drawScore(shown);
      if (shown < score) requestAnimationFrame(tick); else counting = false;
    };
    requestAnimationFrame(tick);
  }

  // ---- the invaders ---------------------------------------------------------------
  const alive = [];
  let px = 4, running = false, spawnTimer = 0, started = false;
  // 'game': hits score, an invader on the snow is game over (the sleigh stays away).
  // 'relaxed' (after a game over): the sleigh flies again, invaders just drift in and fade
  // out on the snow, until an invader or the sleigh is hit and the game is on again.
  let mode = 'off';

  function size() { px = Math.max(3, Math.min(6, Math.round(Math.min(root.clientWidth, root.clientHeight) / 150))); }

  function chooseType() {
    let r = Math.random();
    for (const [name, t] of Object.entries(TYPES)) { if ((r -= t.weight) <= 0) return [name, t]; }
    return ['chomper', TYPES.chomper];
  }

  function spawn(force) {
    spawnTimer = setTimeout(spawn, rand(...SPAWN_MS));
    if (document.hidden || alive.length >= MAX_ALIVE) return;
    size();
    const [name, type] = TYPES[force] ? [force, TYPES[force]] : chooseType();
    const colour = type.colour || pick(COLOURS);
    const { svg, path } = sprite(type.frames[0], colour, px);
    const w = type.frames[0][0].length * px, h = type.frames[0].length * px;
    const el = document.createElement('div');
    el.className = 'invader';
    el.style.setProperty('--glow', colour);
    el.appendChild(svg);
    layer.appendChild(el);
    const vw = root.clientWidth, vh = root.clientHeight;
    const x = rand(0.05 * vw, 0.95 * vw - w);
    const lane = rand(120, 320);                         // how far it marches each way
    alive.push({
      el, path, type, name, colour, w, h, x, y: -h - 4, frame: 0,
      targetY: rand(0.06, 0.3) * vh, left: Math.max(4, x - lane / 2), right: Math.min(vw - w - 4, x + lane / 2),
      dir: Math.random() < 0.5 ? -1 : 1, nextStep: performance.now(), phase: 'drop',
    });
    start();
  }

  function place(a) { a.el.style.transform = `translate(${Math.round(a.x)}px, ${Math.round(a.y)}px)`; }

  function moonHit(a) {
    const m = window.CardMoon && window.CardMoon.where && window.CardMoon.where();
    if (!m || !m.thrown) return null;
    const nx = Math.max(a.x, Math.min(m.x, a.x + a.w)), ny = Math.max(a.y, Math.min(m.y, a.y + a.h));
    return Math.hypot(m.x - nx, m.y - ny) < m.r ? m : null;
  }

  function explode(a) {
    const cx = a.x + a.w / 2, cy = a.y + a.h / 2;
    explosionSound(cx);
    scoreSound(cx, a.type.points);
    addScore(a.type.points);
    // the explosion sprite in its place, flickering out
    a.path.setAttribute('d', pixels(BOOM));
    a.el.querySelector('svg').setAttribute('viewBox', `0 0 ${BOOM[0].length} ${BOOM.length}`);
    a.el.classList.add('boom');
    setTimeout(() => a.el.remove(), 420);
    // pixel debris
    for (let i = 0; i < 14; i++) {
      const bit = document.createElement('div');
      bit.className = 'invader-bit';
      Object.assign(bit.style, { width: `${px}px`, height: `${px}px`, background: a.colour, left: '0', top: '0' });
      layer.appendChild(bit);
      const ang = rand(0, Math.PI * 2), sp = rand(80, 260);
      debris.push({ el: bit, x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 80, born: performance.now(), life: rand(500, 900) });
    }
    popPoints(cx, cy, a.type.points, a.colour);
  }

  // the points, floating up from where they were won
  function popPoints(x, y, points, colour) {
    const pop = document.createElement('div');
    pop.className = 'score-pop';
    const t = text(`+${points}`);
    pop.innerHTML = `<svg viewBox="0 0 ${t.w} 7" width="${t.w * 2}" height="14" shape-rendering="crispEdges"><path d="${t.d}" fill="${colour}"/></svg>`;
    pop.style.left = `${x - t.w}px`;
    pop.style.top = `${y - 7}px`;
    layer.appendChild(pop);
    setTimeout(() => pop.remove(), 1100);
  }

  const DOUBLE_DROP = 0.15;      // the chance that a turn takes an invader down two rows
  const debris = [];
  function start() {
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
  }
  let last = 0;
  function step(now) {
    const dt = Math.min(50, now - last) / 1000;
    last = now;
    const ground = groundY();
    for (let i = alive.length - 1; i >= 0; i--) {
      const a = alive[i];
      if (over) break;                                  // frozen while it is game over
      if (moonHit(a)) { alive.splice(i, 1); explode(a); if (mode === 'relaxed') play(); continue; }
      if (now < a.nextStep) continue;
      // moves in jerky steps, flipping between its two frames
      a.frame ^= 1;
      a.path.setAttribute('d', pixels(a.type.frames[a.frame]));
      const stepPx = px * 2;
      if (a.phase === 'drop') {
        a.y += stepPx * 3;
        if (a.y >= a.targetY) { a.y = a.targetY; a.phase = 'march'; }
        a.nextStep = now + 60;
      } else {
        // march side to side, a row lower at every turn (now and then two: the second row on
        // the next step), and quicker the lower it gets
        if (a.extraRow) { a.extraRow = false; a.y += a.h * 0.6; }
        else {
          a.x += a.dir * stepPx;
          if (a.x <= a.left || a.x >= a.right) {
            a.dir *= -1;
            a.y += a.h * 0.6;
            a.extraRow = Math.random() < DOUBLE_DROP;
          }
        }
        const low = Math.min(1, Math.max(0, a.y / ground));
        a.nextStep = now + a.type.step * (1 - 0.55 * low);
      }
      place(a);
      if (a.y + a.h >= ground) {
        if (mode === 'game') { gameOver(a); break; }
        alive.splice(i, 1);                           // relaxed: it just fades away
        a.el.classList.add('fading');
        setTimeout(() => a.el.remove(), 900);
      }
    }
    for (let i = debris.length - 1; i >= 0; i--) {
      const b = debris[i], age = (now - b.born) / b.life;
      if (age >= 1) { b.el.remove(); debris.splice(i, 1); continue; }
      b.vy += 600 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.el.style.transform = `translate(${Math.round(b.x)}px, ${Math.round(b.y)}px)`;
      b.el.style.opacity = String(age > 0.6 ? (Math.random() < 0.5 ? 0 : 1 - age) : 1);  // 8-bit flicker
    }
    if (alive.length || debris.length) requestAnimationFrame(step);
    else running = false;
  }

  // the snow line on screen
  function groundY() {
    const card = document.querySelector('.card');
    if (!card) return root.clientHeight - 20;
    const b = card.getBoundingClientRect();
    return Math.min(root.clientHeight - 10, b.top + (GROUND * b.height) / CARD_H);
  }

  // ---- game over --------------------------------------------------------------------
  let over = false, overBox = null;
  // the classic falling, wobbling 8-bit "you lost"
  function dyingSound() {
    const A = audio();
    if (!A) return;
    const ctx = A.context, t = ctx.currentTime + 0.05, out = A.voice(root.clientWidth / 2);
    const notes = [[494, 0.18], [466, 0.18], [440, 0.18], [415, 0.7]];
    let at = t;
    for (const [f, len] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(f, at);
      if (len > 0.5) {                                  // the last one wobbles and sags
        const lfo = ctx.createOscillator(), depth = ctx.createGain();
        lfo.frequency.value = 7;
        depth.gain.value = 18;
        lfo.connect(depth).connect(o.frequency);
        lfo.start(at); lfo.stop(at + len);
        o.frequency.linearRampToValueAtTime(f * 0.8, at + len);
      }
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.09, at + 0.01);
      g.gain.setValueAtTime(0.09, at + len * 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      o.connect(g).connect(out);
      o.start(at); o.stop(at + len + 0.02);
      at += len + 0.04;
    }
  }

  function showGameOver() {
    const t = text('GAME OVER');
    const scale = Math.max(5, Math.min(14, Math.round(root.clientWidth / 110)));
    overBox = document.createElement('div');
    overBox.className = 'game-over';
    overBox.setAttribute('role', 'status');
    overBox.innerHTML = `<svg viewBox="-1 -1 ${t.w + 2} 9" width="${(t.w + 2) * scale}" height="${9 * scale}"
      shape-rendering="crispEdges" aria-hidden="true"><path d="${t.d}"/></svg><span class="visually-hidden">Game over</span>`;
    document.body.appendChild(overBox);
  }

  function gameOver(culprit) {
    if (over) return;
    over = true;
    clearTimeout(spawnTimer);
    culprit.el.classList.add('landed');
    dyingSound();
    if (window.CardMusic && window.CardMusic.pause) window.CardMusic.pause(0.5);
    showGameOver();
    // the moon pops out of existence, like a firework (drawn in front of the card for it)
    setTimeout(() => {
      const m = window.CardMoon && window.CardMoon.vanish && window.CardMoon.vanish();
      if (m && window.CardFireworks) {
        root.classList.add('moon-pop');
        window.CardFireworks.burst(m.x, m.y, 'peony');
        setTimeout(() => root.classList.remove('moon-pop'), 3000);
      }
    }, POP_AFTER_MS);
    // and then it all starts again
    setTimeout(() => {
      if (window.CardMoon && window.CardMoon.restore) window.CardMoon.restore();
      if (window.CardMusic && window.CardMusic.resume) window.CardMusic.resume();
      if (overBox) { overBox.classList.add('leaving'); const b = overBox; setTimeout(() => b.remove(), 600); overBox = null; }
      for (const a of alive.splice(0)) { a.el.classList.add('boom'); setTimeout(() => a.el.remove(), 420); }
      score = 0; shown = 0;
      if (scoreBox) { scoreBox.remove(); scoreBox = null; }
      over = false;
      relax();
      spawnTimer = setTimeout(spawn, rand(3000, 5000));
    }, POP_AFTER_MS + BACK_AFTER_MS);
  }

  // the game is on: from the sleigh crash (card:sleigh-gone), or a hit while relaxed
  const announce = (on) => document.dispatchEvent(new CustomEvent('card:game', { detail: { on } }));
  function play() {
    mode = 'game';
    announce(true);   // music.js: the 8-bit version
    document.dispatchEvent(new CustomEvent('card:sleigh-retire'));
    if (!started) { started = true; spawnTimer = setTimeout(spawn, rand(1500, 3500)); }
  }
  let wasRelaxed = false;   // once relaxed mode has been reached, the sleigh is worth points
  function relax() {
    mode = 'relaxed';
    wasRelaxed = true;
    announce(false);
    document.dispatchEvent(new CustomEvent('card:sleigh-return'));
  }
  const begin = play;
  const SLEIGH_POINTS = 10000;
  document.addEventListener('card:sleigh-hit', (e) => {
    if (!wasRelaxed) return;
    const { x, y } = e.detail || {};
    addScore(SLEIGH_POINTS);
    scoreSound(x || root.clientWidth / 2, SLEIGH_POINTS);
    popPoints(x || root.clientWidth / 2, y || 80, SLEIGH_POINTS, '#ffe600');
  });
  document.addEventListener('card:sleigh-gone', begin);
  window.CardInvaders = {
    get active() { return mode === 'game'; },   // the moon flies through the tree then (moon.js)
    get mode() { return mode; },
    // for trying it out: put the invaders down on the snow (they land at their next step)
    sink: () => alive.forEach((a) => { if (a.phase !== 'drop') a.y = groundY() - a.h + 1; }),
    begin,
    // for trying it out; kind: zipper, cyclops, chomper or clawd
    spawn: (kind) => { if (mode === 'off') begin(); clearTimeout(spawnTimer); spawn(kind); },
    gameOver: () => alive[0] && gameOver(alive[0]),
  };
})();
