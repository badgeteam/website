// Badge.Team Christmas card 2027: Jingle Bells, starting on the first interaction (so no
// autoplay block). Its versions loop in step on one audio clock and crossfade: the disco
// (nu-disco) version while the moon is a disco ball, the 8-bit version while a space invaders
// game is on (invaders.js), the dance-pop version while the synthwave sky is up (stamp.js), and
// the normal version otherwise (in that order: disco wins over the rest).
// A button (or the M key) mutes it and the sound effects; the choice is remembered. Built by gen_card.py from
// src/music.js.
(() => {
  'use strict';
  const button = document.getElementById('music-toggle');
  // the share preview (gen_card.py renders the page with ?share) shows no controls
  if (button && /[?&]share\b/.test(location.search)) button.hidden = true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { if (button) button.hidden = true; return; }

  const TRACKS = {"normal": {"ogg": "music/jingle_bells_normal.ogg", "mp3": "music/jingle_bells_normal.mp3"}, "disco": {"ogg": "music/jingle_bells_nudisco.ogg", "mp3": "music/jingle_bells_nudisco.mp3"}, "8bit": {"ogg": "music/jingle_bells_8bit.ogg", "mp3": "music/jingle_bells_8bit.mp3"}, "synthwave": {"ogg": "music/jingle_bells_dancepop.ogg", "mp3": "music/jingle_bells_dancepop.mp3"}};            // { normal: {ogg, mp3}, disco: {...}, '8bit': {...}, synthwave: {...} }
  const PRELOAD = ['normal', 'disco'];  // fetched after load; the others the first time they are needed
  const VOLUME = 0.55;
  const SFX_VOLUME = 0.8;               // fireworks and other effects (fireworks.js)
  const FADE_IN = 1.5, CROSSFADE = 1.2; // seconds
  const STORE = 'card-music-muted';

  const ogg = new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== '';
  let analyser = null;                  // the music's spectrum (CardAudio.analyser)
  let ctx = null, master = null, started = false, disco = false, game = false, synth = false;
  const gains = {};                     // track -> its gain, once it is playing
  let loopStart = 0, loopLength = 0;    // when the loop started (audio clock), and its length
  let sfx = null;                       // effects bus: gain -> compressor -> speakers
  let paused = false;                   // the music held back (game over), effects still play
  let loading = null;
  const lazy = {};                      // track -> promise of it playing (those not preloaded)
  let muted = false;
  try { muted = localStorage.getItem(STORE) === '1'; } catch (e) { /* no storage */ }

  // fetch the music once the card itself has loaded; decode it once there is a context
  const fetched = {};
  const fetchTrack = (k) => fetched[k] || (fetched[k] = fetch(TRACKS[k][ogg ? 'ogg' : 'mp3']).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.arrayBuffer();
  }));
  const prefetch = () => Promise.all(PRELOAD.map(fetchTrack));
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 500));
  if (document.readyState === 'complete') idle(prefetch);
  else addEventListener('load', () => idle(prefetch), { once: true });

  function decode(data) {
    // the old callback form of decodeAudioData still works in older Safari
    return new Promise((res, rej) => ctx.decodeAudioData(data.slice(0), res, rej));
  }

  function load() {
    if (!loading) loading = prefetch().then((data) => Promise.all(data.map(decode)))
      .catch((e) => { console.warn('music: could not load', e.message); loading = null; throw e; });
    return loading;
  }

  // which version should be playing now
  const target = () => (disco ? 'disco' : game && TRACKS['8bit'] ? '8bit'
    : synth && TRACKS.synthwave ? 'synthwave' : 'normal');

  // start one version looping, in step with the others (at the same point in the loop)
  function play(key, buffer, at) {
    const g = ctx.createGain();
    g.gain.value = key === target() ? 1 : 0;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = loopLength;
    src.connect(g).connect(master);
    const offset = Math.max(0, (at - loopStart) % loopLength);
    src.start(at, offset);
    gains[key] = g;
  }

  function mix(seconds = CROSSFADE) {
    const want = target();
    for (const [k, g] of Object.entries(gains)) ramp(g.gain, k === want ? 1 : 0, seconds);
    // the other versions are only fetched the first time they are wanted
    if (!gains[want] && started && !lazy[want]) {
      lazy[want] = fetchTrack(want).then(decode).then((b) => {
        play(want, b, ctx.currentTime + 0.05);
        mix();
      }).catch((e) => console.warn(`music: no ${want} version,`, e.message));
    }
  }

  function ramp(param, to, seconds) {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(to, now + seconds);
  }

  function begin(buffers) {
    if (started || !buffers) return;
    started = true;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    // a tap on the music (not the effects), for the synthwave sky's mountains (stamp.js)
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.78;
    master.connect(analyser);
    // all versions loop over the same length from the same start, so they stay in step
    loopLength = Math.min(...buffers.map((b) => b.duration));
    loopStart = ctx.currentTime + 0.1;
    PRELOAD.forEach((k, i) => play(k, buffers[i], loopStart));
    // if a game or the synthwave sky is already on, its version follows; muted music is held back
    if (!gains.normal || target() !== 'normal') mix(0.01);
    else gains.normal.gain.value = 1;
    if (!muted && !paused) ramp(master.gain, VOLUME, FADE_IN);
  }

  // the first click, tap or key press: browsers only allow sound after one
  function wake() {
    if (!ctx) {
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 6;
      sfx = ctx.createGain();
      sfx.gain.value = muted ? 0 : SFX_VOLUME;
      sfx.connect(comp).connect(ctx.destination);
      load().then(begin).catch(() => {});
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    if (started && ctx.state === 'running') off();
  }
  const events = ['pointerdown', 'pointerup', 'keydown', 'touchend'];
  const off = () => events.forEach((t) => removeEventListener(t, wake, true));
  events.forEach((t) => addEventListener(t, wake, true));

  function setDisco(on) { disco = on; if (started) mix(); }
  function setGame(on) { game = on; if (started) mix(); }
  function setSynth(on) { synth = on; if (started) mix(); }
  document.addEventListener('card:disco', (e) => setDisco(!!e.detail.on));
  document.addEventListener('card:game', (e) => setGame(!!e.detail.on));
  document.addEventListener('card:synthwave', (e) => setSynth(!!e.detail.on));

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem(STORE, m ? '1' : '0'); } catch (e) { /* no storage */ }
    if (button) {
      button.setAttribute('aria-pressed', String(m));
      button.setAttribute('aria-label', m ? 'Turn sound on' : 'Mute sound');
      button.classList.toggle('is-muted', m);
    }
    if (master) ramp(master.gain, m || paused ? 0 : VOLUME, 0.4);
    if (sfx) ramp(sfx.gain, m ? 0 : SFX_VOLUME, 0.2);
  }

  // for sound effects: the audio context once sound is allowed, and the bus to play into
  let noiseBuf = null;
  window.CardAudio = {
    get context() { return ctx && ctx.state === 'running' ? ctx : null; },
    get out() { return sfx; },
    get muted() { return muted; },
    // the music as it plays (after the mute), or null before it has started
    get analyser() { return analyser; },
    // two seconds of white noise to play from (loop it, start at a random offset)
    noise() {
      if (!noiseBuf) {
        const n = ctx.sampleRate * 2;
        noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }
      return noiseBuf;
    },
    // a gain to play into, panned left/right by a screen x
    voice(x) {
      const g = ctx.createGain();
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.max(-0.8, Math.min(0.8, (x / Math.max(1, document.documentElement.clientWidth)) * 2 - 1));
        g.connect(p).connect(sfx);
      } else g.connect(sfx);
      return g;
    },
  };
  if (button) {
    button.addEventListener('click', () => setMuted(!muted));
    setMuted(muted);
  }
  addEventListener('keydown', (e) => {
    if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) setMuted(!muted);
  });

  // for checking from the console: what is playing, and how loud each version is
  window.CardMusic = {
    // hold the music back (invaders.js: game over), and bring the normal version back
    pause(fade = 0.6) { paused = true; if (master) ramp(master.gain, 0, fade); },
    resume(fade = 1.5) {
      paused = false;
      disco = false;
      game = false;
      if (started) mix(0.01);
      if (master && !muted) ramp(master.gain, VOLUME, fade);
    },
    state: () => ({ context: ctx ? ctx.state : 'none', started, disco, game, synth, muted, format: ogg ? 'ogg' : 'mp3',
      playing: target(), gains: Object.fromEntries(Object.entries(gains).map(([k, g]) => [k, +g.gain.value.toFixed(3)])),
      master: master ? +master.gain.value.toFixed(3) : null, loop: +loopLength.toFixed(3) }),
  };

  // no music from a tab in the background
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (started) ctx.resume();
  });
})();
