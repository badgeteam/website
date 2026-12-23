// Badge.Team Christmas card 2027: Jingle Bells, starting on the first interaction (so no
// autoplay block). Both versions loop in step on one audio clock; when the moon turns into
// a disco ball the music crossfades to the disco version, and back when it is the moon again.
// A button (or the M key) mutes it; the choice is remembered. Built by gen_card.py from
// src/music.js.
(() => {
  'use strict';
  const button = document.getElementById('music-toggle');
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { if (button) button.hidden = true; return; }

  const TRACKS = {"normal": {"ogg": "music/jingle_bells_normal.ogg", "mp3": "music/jingle_bells_normal.mp3"}, "disco": {"ogg": "music/jingle_bells_disco.ogg", "mp3": "music/jingle_bells_disco.mp3"}};            // { normal: {ogg, mp3}, disco: {ogg, mp3} }
  const VOLUME = 0.55;
  const FADE_IN = 1.5, CROSSFADE = 1.2; // seconds
  const STORE = 'card-music-muted';

  const ogg = new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== '';
  let ctx = null, master = null, gains = null, started = false, disco = false;
  let buffers = null, loading = null;
  let muted = false;
  try { muted = localStorage.getItem(STORE) === '1'; } catch (e) { /* no storage */ }

  // fetch the music once the card itself has loaded; decode it once there is a context
  let raw = null;
  function prefetch() {
    if (raw) return raw;
    raw = Promise.all(['normal', 'disco'].map((k) =>
      fetch(TRACKS[k][ogg ? 'ogg' : 'mp3']).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.arrayBuffer();
      })));
    return raw;
  }
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 500));
  if (document.readyState === 'complete') idle(prefetch);
  else addEventListener('load', () => idle(prefetch), { once: true });

  function decode(data) {
    // the old callback form of decodeAudioData still works in older Safari
    return new Promise((res, rej) => ctx.decodeAudioData(data.slice(0), res, rej));
  }

  function load() {
    if (!loading) loading = prefetch().then((data) => Promise.all(data.map(decode)))
      .then((b) => { buffers = b; return b; })
      .catch((e) => { console.warn('music: could not load', e.message); loading = null; throw e; });
    return loading;
  }

  function ramp(param, to, seconds) {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(to, now + seconds);
  }

  function begin() {
    if (started || !buffers) return;
    started = true;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    // both versions start on the same sample and loop over the same length, so they stay in step
    const length = Math.min(buffers[0].duration, buffers[1].duration);
    const at = ctx.currentTime + 0.1;
    gains = buffers.map((buffer, i) => {
      const g = ctx.createGain();
      g.gain.value = (i === 1) === disco ? 1 : 0;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = length;
      src.connect(g).connect(master);
      src.start(at);
      return g;
    });
    if (!muted) ramp(master.gain, VOLUME, FADE_IN);
  }

  // the first click, tap or key press: browsers only allow sound after one
  function wake() {
    if (!ctx) {
      ctx = new AC();
      load().then(begin).catch(() => {});
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    if (started && ctx.state === 'running') off();
  }
  const events = ['pointerdown', 'pointerup', 'keydown', 'touchend'];
  const off = () => events.forEach((t) => removeEventListener(t, wake, true));
  events.forEach((t) => addEventListener(t, wake, true));

  function setDisco(on) {
    disco = on;
    if (!gains) return;
    ramp(gains[0].gain, on ? 0 : 1, CROSSFADE);
    ramp(gains[1].gain, on ? 1 : 0, CROSSFADE);
  }
  document.addEventListener('card:disco', (e) => setDisco(!!e.detail.on));

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem(STORE, m ? '1' : '0'); } catch (e) { /* no storage */ }
    if (button) {
      button.setAttribute('aria-pressed', String(m));
      button.setAttribute('aria-label', m ? 'Play music' : 'Mute music');
      button.classList.toggle('is-muted', m);
    }
    if (master) ramp(master.gain, m ? 0 : VOLUME, 0.4);
  }
  if (button) {
    button.addEventListener('click', () => setMuted(!muted));
    setMuted(muted);
  }
  addEventListener('keydown', (e) => {
    if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) setMuted(!muted);
  });

  // for checking from the console: what is playing, and how loud each version is
  window.CardMusic = {
    state: () => ({ context: ctx ? ctx.state : 'none', started, disco, muted, format: ogg ? 'ogg' : 'mp3',
      normal: gains ? +gains[0].gain.value.toFixed(3) : null, discoGain: gains ? +gains[1].gain.value.toFixed(3) : null,
      master: master ? +master.gain.value.toFixed(3) : null,
      loop: buffers ? buffers.map((b) => +b.duration.toFixed(3)) : null }),
  };

  // no music from a tab in the background
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (started) ctx.resume();
  });
})();
