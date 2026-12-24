// Badge.Team Christmas card 2027: small things that happen by themselves.
// - Shake your phone: the tree sways and loses its snow, snow whirls down over the card like
//   in a snow globe, and a moon lying about gets tossed up (tree.js, moon.js). iPhones ask
//   permission for the motion sensor first, which a page may only do on a tap: tapping the tree
//   asks (and gives it a little shake).
// - Leave the card alone for a while and the badger and the snake doze off: Zs float up from
//   them and the badge on the tree snores (badge.js). Any touch or key wakes them.
// Built by gen_card.py from src/eggs.js.
(() => {
  'use strict';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  // ---- idle: dozing off ---------------------------------------------------------------------
  const IDLE_MS = 120000;
  let lastActive = performance.now(), asleep = false, idleTimer = 0, zzz = [];

  function addZs() {
    const stamp = document.getElementById('card-stamp');
    if (!stamp) return;
    // from the top right of each head (under its hat, wherever the hat is now)
    for (const [id, size] of [['hat-badger', 1], ['hat-snake', 0.6]]) {
      const hat = document.getElementById(id);
      if (!hat) continue;
      const b = hat.getBBox();
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'zzz');
      g.setAttribute('transform', `translate(${(b.x + b.width * 0.92).toFixed(1)} ${(b.y + b.height * 0.5).toFixed(1)}) scale(${size})`);
      for (let k = 0; k < 3; k++) {
        const z = document.createElementNS(SVG_NS, 'path');
        z.setAttribute('class', `z z${k + 1}`);
        z.setAttribute('d', 'M0 0H12L0 14H12');
        g.appendChild(z);
      }
      stamp.appendChild(g);
      zzz.push(g);
    }
  }

  function sleep() {
    if (asleep) return;
    asleep = true;
    addZs();
    if (window.CardBadge) window.CardBadge.sleep(true);
  }
  function wake() {
    if (!asleep) return;
    asleep = false;
    for (const g of zzz) {
      g.classList.add('waking');
      setTimeout(() => g.remove(), 400);
    }
    zzz = [];
    if (window.CardBadge) window.CardBadge.sleep(false);
  }
  function check() {
    idleTimer = 0;
    const left = IDLE_MS - (performance.now() - lastActive);
    if (left <= 0) sleep(); else idleTimer = setTimeout(check, left + 50);
  }
  function active() {
    lastActive = performance.now();
    if (asleep) wake();
    if (!idleTimer) idleTimer = setTimeout(check, IDLE_MS + 50);
  }
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    addEventListener(type, active, { capture: true, passive: true });
  }
  // browsers send a pointermove when the page changes under a pointer that is not moving:
  // only real movement counts
  let px = -1, py = -1;
  addEventListener('pointermove', (e) => {
    if (Math.abs(e.clientX - px) + Math.abs(e.clientY - py) < 3) return;
    px = e.clientX; py = e.clientY;
    active();
  }, { capture: true, passive: true });
  active();

  // ---- shaking the phone ------------------------------------------------------------------------
  const JOLT = 13;            // m/s^2 of movement (gravity left out) that counts as a jolt
  const JOLTS = 3;            // this many within SHAKE_MS make a shake
  const SHAKE_MS = 1000, REST_MS = 1500;
  let jolts = [], above = false, peak = 0, lastShake = 0, g0 = null, listening = false;

  function shake(strength) {
    active();
    if (window.CardTree && window.CardTree.shake) window.CardTree.shake(strength);
    if (window.CardMoon && window.CardMoon.shake) window.CardMoon.shake(strength);
  }

  function onMotion(e) {
    let a = e.acceleration;
    let x, y, z;
    if (a && a.x != null) ({ x, y, z } = a);
    else {
      // only acceleration with gravity in it: take a slow average away as gravity
      a = e.accelerationIncludingGravity;
      if (!a || a.x == null) return;
      g0 = g0 ? { x: g0.x * 0.9 + a.x * 0.1, y: g0.y * 0.9 + a.y * 0.1, z: g0.z * 0.9 + a.z * 0.1 } : { ...a };
      x = a.x - g0.x; y = a.y - g0.y; z = a.z - g0.z;
    }
    const mag = Math.hypot(x, y, z || 0), now = performance.now();
    if (mag > JOLT && !above) { jolts.push(now); peak = Math.max(peak, mag); }
    above = mag > JOLT * 0.7 ? (above || mag > JOLT) : false;
    jolts = jolts.filter((t) => now - t < SHAKE_MS);
    if (!jolts.length) peak = 0;
    if (jolts.length >= JOLTS && now - lastShake > REST_MS) {
      lastShake = now;
      jolts = [];
      const strength = reduced && reduced.matches ? 0.4 : Math.min(1.4, peak / 25);
      peak = 0;
      shake(strength);
    }
  }
  function listen() {
    if (listening) return;
    listening = true;
    addEventListener('devicemotion', onMotion);
  }

  const DME = window.DeviceMotionEvent;
  const askFirst = DME && typeof DME.requestPermission === 'function';   // iOS
  if (DME && !askFirst) listen();
  let asked = false;
  const tree = document.getElementById('card-tree');
  if (tree) {
    tree.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('#badge')) return;   // that opens the badge
      if (window.CardTree && window.CardTree.shake) window.CardTree.shake(0.3, false);
      if (askFirst && !asked) {
        asked = true;
        DME.requestPermission().then((state) => {
          if (state !== 'granted') return;
          listen();
          if (window.CardBadge) window.CardBadge.say('Shake me!');
        }).catch(() => {});
      }
    });
  }

  window.CardIdle = { sleep, wake, shake: (s = 1) => shake(s) };
})();
