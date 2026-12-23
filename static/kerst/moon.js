// Badge.Team Christmas card 2027: the moon is a ball you can grab and throw.
// It bends the tree and knocks snow off it (tree.js, window.CardTree) and burns out
// the neon letters it hits (neon.js, window.CardNeon).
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

  let r = 0, x = 0, y = 0, vx = 0, vy = 0, angle = 0;
  let free = false;         // false: pinned to its spot on the card
  let drag = null, running = false, last = 0;
  let suppressClick = false; // a grab must not also click what is under the moon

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
    if (free) clamp();
    else { x = b.left + MOON_X * scale; y = b.top + MOON_Y * scale; }
    draw();
    if (free) start();
  }

  function start() {
    if (free && !drag && !running) { running = true; last = performance.now(); requestAnimationFrame(step); }
  }

  // Let the tree push the moon (and the moon the tree). Returns true when it moved the moon.
  function hitTree(dt, dragging) {
    if (window.CardNeon) window.CardNeon.moon({ x, y, r, vx, vy });
    if (!window.CardTree) return false;
    const m = { x, y, r, vx, vy, dt, dragging };
    if (!window.CardTree.moon(m)) return false;
    x = m.x; y = m.y; vx = m.vx; vy = m.vy;
    return true;
  }

  function step(now) {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    if (drag) { running = false; return; }

    const floor = H() - r, right = W() - r;
    vy += GRAVITY * H() * dt;
    x += vx * dt;
    y += vy * dt;

    if (x < r)      { x = r;     vx =  Math.abs(vx) * BOUNCE; }
    if (x > right)  { x = right; vx = -Math.abs(vx) * BOUNCE; }
    if (y < r)      { y = r;     vy =  Math.abs(vy) * BOUNCE; }
    const hit = hitTree(dt, false);
    const onGround = y >= floor;
    if (onGround) {
      y = floor;
      vy = -Math.abs(vy) * BOUNCE;
      if (Math.abs(vy) < GRAVITY * H() * 0.06) vy = 0;   // settle instead of buzzing
      vx *= Math.pow(ROLL_DRAG, dt);
    }
    angle += (vx * dt) / r;   // roll
    draw();

    if (!hit && onGround && vy === 0 && Math.abs(vx) < 3) { running = false; return; }
    requestAnimationFrame(step);
  }

  const onDisc = (e) => Math.hypot(e.clientX - x, e.clientY - y) <= r * 1.15;

  // The image itself ignores the pointer (its glow would block clicks on the badge);
  // the page listens instead and only reacts on the disc.
  addEventListener('pointerdown', (e) => {
    if (drag || !e.isPrimary || !onDisc(e)) return;
    if (e.target instanceof Element && e.target.closest('.badge-zoom, .badge-backdrop')) return;
    e.preventDefault();
    free = true;
    vx = vy = 0;
    suppressClick = true;
    drag = { id: e.pointerId, dx: x - e.clientX, dy: y - e.clientY,
             hist: [[e.clientX, e.clientY, e.timeStamp]], t: e.timeStamp };
    root.classList.add('moon-grab');
  });

  addEventListener('pointermove', (e) => {
    if (!drag) { root.classList.toggle('moon-hover', onDisc(e)); return; }
    if (e.pointerId !== drag.id) return;
    const dt = Math.max(0.001, (e.timeStamp - drag.t) / 1000);
    const px = x, py = y;
    x = e.clientX + drag.dx;
    y = e.clientY + drag.dy;
    clamp();
    vx = (x - px) / dt; vy = (y - py) / dt;   // for the tree only; the throw uses hist
    drag.t = e.timeStamp;
    drag.hist.push([e.clientX, e.clientY, e.timeStamp]);
    while (drag.hist.length > 2 && e.timeStamp - drag.hist[0][2] > 100) drag.hist.shift();
    hitTree(dt, true);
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
    free = false; vx = vy = 0; angle = 0; running = false;
    layout();
  });

  // the tree wakes a resting moon when it swings back into it
  window.CardMoon = { wake: start };

  addEventListener('resize', layout);
  if (moon.complete) layout(); else moon.addEventListener('load', layout);
  layout();
})();
