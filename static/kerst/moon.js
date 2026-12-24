// Badge.Team Christmas card 2027: the moon is a ball you can grab and throw.
// It bends the tree and knocks snow off it (tree.js, window.CardTree) and burns out
// the neon letters it hits (neon.js, window.CardNeon). Dragged back to its spot in the
// sky and let go there, it snaps home and becomes a disco ball (disco.js, window.CardDisco).
// Other things it can hit register with window.CardMoon.addCollider() (stamp.js).
// Built by gen_card.py from src/moon.js.
(() => {
  'use strict';
  const card = document.querySelector('.card');
  const moon = document.querySelector('.moon');
  if (!card || !moon) return;
  const root = document.documentElement;

  // geometry of moon.svg, in card (viewBox) units
  const CARD_H = 1500, MOON_X = 899.5, MOON_Y = 559.5, MOON_R = 77.5, IMG = 470;
  const GRAVITY = 2.6;      // viewport heights per s^2
  const BOUNCE = 0.72;      // energy kept on each bounce
  const ROLL_DRAG = 0.35;   // fraction of rolling speed kept per second on the ground
  const MAX_SPEED = 5000;   // px/s
  const AWAY = 2.5;         // moon radii from its spot that count as having left it
  const SNAP_RADIUS = 1.6;  // let go within this many radii of its spot...
  const SNAP_SPEED = 0.15;  // ...moving slower than this (viewport heights/s): it snaps home
  const SNAP_MS = 380;

  let r = 0, x = 0, y = 0, vx = 0, vy = 0, angle = 0;
  let free = false;         // false: pinned to its spot on the card
  let hx = 0, hy = 0;       // that spot, in screen px
  let away = false;         // has left its spot since it was last there
  let snapping = null;      // the running snap-home animation
  let drag = null, running = false, last = 0;
  let suppressClick = false; // a grab must not also click what is under the moon
  let gone = false;          // popped out of existence (game over, invaders.js)
  // more things to bounce off: fn(m) with m = {x, y, r, vx, vy, dt} in screen px, changed in place;
  // returns false (not touching), 'bounce' (it moved the moon) or 'ground' (the moon rests on it)
  const colliders = [];

  const W = () => root.clientWidth;
  const H = () => root.clientHeight;

  function draw() {
    moon.style.transform =
      `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angle}rad)`;
  }

  function clamp() {
    x = Math.min(Math.max(x, r), W() - r);
    y = Math.min(Math.max(y, r), H() - r);
  }

  function layout() {
    const b = card.getBoundingClientRect();
    const scale = b.height / CARD_H;
    r = MOON_R * scale;
    moon.style.width = moon.style.height = `${IMG * scale}px`;
    hx = b.left + MOON_X * scale;
    hy = b.top + MOON_Y * scale;
    if (free) clamp();
    else if (!snapping) { x = hx; y = hy; }
    draw();
    if (free) start();
  }

  function start() {
    if (free && !drag && !snapping && !running) { running = true; last = performance.now(); requestAnimationFrame(step); }
  }

  // Let the tree push the moon (and the moon the tree). Returns true when it moved the moon.
  function hitTree(dt, dragging) {
    if (window.CardNeon) window.CardNeon.moon({ x, y, r, vx, vy });
    // in invaders mode the tree lets the moon through, so it can reach the aliens
    if (!window.CardTree || (window.CardInvaders && window.CardInvaders.active)) return false;
    const m = { x, y, r, vx, vy, dt, dragging };
    if (!window.CardTree.moon(m)) return false;
    x = m.x; y = m.y; vx = m.vx; vy = m.vy;
    return true;
  }

  // the registered colliders (not in invaders mode: like the tree, they let the moon through)
  function hitOthers(dt) {
    if (!colliders.length || (window.CardInvaders && window.CardInvaders.active)) return { hit: false, ground: false };
    let hit = false, ground = false;
    for (const fn of colliders) {
      const m = { x, y, r, vx, vy, dt };
      const res = fn(m);
      if (!res) continue;
      x = m.x; y = m.y; vx = m.vx; vy = m.vy;
      if (res === 'ground') ground = true; else hit = true;
    }
    return { hit, ground };
  }

  function step(now) {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    if (drag || snapping) { running = false; return; }

    const floor = H() - r, right = W() - r;
    vy += GRAVITY * H() * dt;
    x += vx * dt;
    y += vy * dt;

    if (x < r)      { blip(Math.abs(vx), 'side', 0); x = r;     vx =  Math.abs(vx) * BOUNCE; }
    if (x > right)  { blip(Math.abs(vx), 'side', W()); x = right; vx = -Math.abs(vx) * BOUNCE; }
    if (y < r)      { blip(Math.abs(vy), 'top', x); y = r;     vy =  Math.abs(vy) * BOUNCE; }
    let hit = hitTree(dt, false);
    const others = hitOthers(dt);
    hit = hit || others.hit;
    const onGround = y >= floor || others.ground;
    if (y >= floor) {
      y = floor;
      if (vy > 0) blip(vy, 'floor', x);
      vy = -Math.abs(vy) * BOUNCE;
    }
    if (onGround) {
      if (Math.abs(vy) < GRAVITY * H() * 0.06) vy = 0;   // settle instead of buzzing
      vx *= Math.pow(ROLL_DRAG, dt);
    }
    angle += (vx * dt) / r;   // roll
    noteAway();
    draw();

    if (!hit && onGround && vy === 0 && Math.abs(vx) < 3) { running = false; return; }
    requestAnimationFrame(step);
  }

  function noteAway() {
    if (Math.hypot(x - hx, y - hy) > r * AWAY) away = true;
  }

  // glide back into the sky, then party
  function party() {
    if (window.CardDisco) {
      window.CardDisco.start({
        where: () => ({ x, y, r }),
        spin: (da) => { angle += da; draw(); },
        fade: (o) => { moon.style.opacity = o >= 1 ? '' : String(o); },
      });
    }
  }
  function snapHome() {
    const token = {}, fx = x, fy = y, t0 = performance.now();
    snapping = token;
    free = false; vx = vy = 0; running = false;
    const tick = (now) => {
      if (snapping !== token) return;              // grabbed again on the way
      const t = Math.min(1, (now - t0) / SNAP_MS), e = 1 - Math.pow(1 - t, 3);
      x = fx + (hx - fx) * e;
      y = fy + (hy - fy) * e;
      draw();
      if (t < 1) { requestAnimationFrame(tick); return; }
      snapping = null;
      away = false;
      layout();
      party();
    };
    requestAnimationFrame(tick);
  }

  // a Pong-style "pu-du" when the moon bounces off an edge of the screen: two quick
  // square-wave notes, louder for a harder hit; soft touches (settling, rolling) stay quiet
  let lastBlip = 0;
  function blip(speed, edge, at) {
    const A = window.CardAudio;
    if (!A || !A.context || A.muted || !A.voice) return;
    const hard = Math.min(1, speed / (H() * 1.6));
    if (hard < 0.08) return;
    const now = performance.now();
    if (now - lastBlip < 70) return;
    lastBlip = now;
    const ctx = A.context, t = ctx.currentTime, out = A.voice(at);
    const hi = edge === 'floor' ? 330 : 494;          // the floor sounds a little lower
    const level = 0.05 + 0.13 * hard;
    [[hi, 0, 0.045], [hi * 0.75, 0.055, 0.07]].forEach(([freq, delay, len]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + delay);
      g.gain.exponentialRampToValueAtTime(level, t + delay + 0.004);
      g.gain.setValueAtTime(level, t + delay + len * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + len);
      o.connect(g).connect(out);
      o.start(t + delay);
      o.stop(t + delay + len + 0.02);
    });
  }

  const onDisc = (e) => Math.hypot(e.clientX - x, e.clientY - y) <= r * 1.15;

  // The image itself ignores the pointer (its glow would block clicks on the badge);
  // the page listens instead and only reacts on the disc.
  addEventListener('pointerdown', (e) => {
    if (gone || drag || !e.isPrimary || !onDisc(e)) return;
    if (e.target instanceof Element && e.target.closest('.badge-zoom, .badge-backdrop')) return;
    e.preventDefault();
    snapping = null;
    if (window.CardDisco) window.CardDisco.stop();   // a disco ball turns back into the moon
    free = true;
    vx = vy = 0;
    suppressClick = true;
    drag = { id: e.pointerId, dx: x - e.clientX, dy: y - e.clientY,
             hist: [[e.clientX, e.clientY, e.timeStamp]], t: e.timeStamp };
    root.classList.add('moon-grab');
  });

  addEventListener('pointermove', (e) => {
    if (!drag) { root.classList.toggle('moon-hover', !gone && onDisc(e)); return; }
    if (e.pointerId !== drag.id) return;
    const dt = Math.max(0.001, (e.timeStamp - drag.t) / 1000);
    const px = x, py = y;
    x = e.clientX + drag.dx;
    y = e.clientY + drag.dy;
    clamp();
    noteAway();
    vx = (x - px) / dt; vy = (y - py) / dt;   // for the tree only; the throw uses hist
    drag.t = e.timeStamp;
    drag.hist.push([e.clientX, e.clientY, e.timeStamp]);
    while (drag.hist.length > 2 && e.timeStamp - drag.hist[0][2] > 100) drag.hist.shift();
    // (only a thrown moon hits things: dragging it through the scene does nothing)
    draw();
  });

  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const h = drag.hist, a = h[0], b = h[h.length - 1];
    const dt = (b[2] - a[2]) / 1000;
    vx = vy = 0;
    // throw with the speed of the last ~100 ms of movement (none if the pointer paused)
    if (dt > 0 && e.timeStamp - b[2] < 80) {
      vx = (b[0] - a[0]) / dt;
      vy = (b[1] - a[1]) / dt;
      const s = Math.hypot(vx, vy);
      if (s > MAX_SPEED) { vx *= MAX_SPEED / s; vy *= MAX_SPEED / s; }
    }
    drag = null;
    root.classList.remove('moon-grab');
    // brought back to its spot and let go gently (not thrown): it snaps home
    if (away && Math.hypot(vx, vy) < SNAP_SPEED * H() && Math.hypot(x - hx, y - hy) < r * SNAP_RADIUS) {
      snapHome();
      return;
    }
    start();
  }
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);

  // swallow the click that follows a grab, so the badge under the moon does not open
  addEventListener('click', (e) => {
    if (!suppressClick) return;
    suppressClick = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);
  addEventListener('pointerdown', () => { if (!drag) suppressClick = false; }, true);

  // double-click / double-tap the moon to hang it back in the sky
  addEventListener('dblclick', (e) => {
    if (!onDisc(e)) return;
    free = false; vx = vy = 0; angle = 0; running = false; away = false; snapping = null;
    layout();
  });

  // the tree wakes a resting moon when it swings back into it
  // game over (invaders.js): the moon pops out of existence, and later fades back in at home
  function vanish() {
    if (gone) return null;
    if (window.CardDisco) window.CardDisco.stop();
    gone = true;
    drag = null; snapping = null; running = false; vx = vy = 0;
    root.classList.remove('moon-grab', 'moon-hover');
    moon.classList.add('is-gone');
    return { x, y, r };
  }
  function restore() {
    if (!gone) return;
    free = false; away = false; angle = 0;
    layout();
    moon.classList.remove('is-gone');
    moon.classList.add('is-returning');
    setTimeout(() => { moon.classList.remove('is-returning'); gone = false; }, 1300);
  }

  window.CardMoon = {
    wake: start,
    vanish,
    restore,
    addCollider: (fn) => { colliders.push(fn); },
    // the secret word "disco" (badge.js): home to the sky, and party
    disco() {
      if (gone || drag) return;
      if (free || snapping) snapHome(); else party();
    },
    // the phone was shaken (eggs.js): a moon lying about gets tossed up
    shake(strength = 1) {
      if (gone || drag || snapping || !free) return;
      vx += (Math.random() - 0.5) * W() * 1.5 * strength;
      vy -= H() * (0.8 + Math.random() * 0.8) * strength;
      start();
    },
    // where the moon is (screen px) and whether it is flying after a throw (sleigh.js,
    // invaders.js): only a thrown moon hits things, not one being held or hanging in the sky
    where: () => ({ x, y, r, vx, vy, thrown: free && !drag && !snapping && running }),
  };

  addEventListener('resize', layout);
  if (moon.complete) layout(); else moon.addEventListener('load', layout);
  layout();
})();
