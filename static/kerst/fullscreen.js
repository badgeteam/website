// Badge.Team Christmas card 2027: a button (and the F key) to show the card full screen.
// Hidden where the browser cannot do that (e.g. Safari on iPhone). Built by gen_card.py
// from src/fullscreen.js.
(() => {
  'use strict';
  const button = document.getElementById('fullscreen-toggle');
  if (!button) return;
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const current = () => document.fullscreenElement || document.webkitFullscreenElement;
  // not available, or the share preview (gen_card.py renders the page with ?share)
  if (!request || !exit || /[?&]share\b/.test(location.search)) { button.hidden = true; return; }

  function sync() {
    const on = !!current();
    button.classList.toggle('is-full', on);
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
  }
  function toggle() {
    if (current()) exit.call(document);
    else {
      const p = request.call(root);
      if (p && p.catch) p.catch(() => {});      // refused (e.g. inside a frame): nothing to do
    }
  }
  button.addEventListener('click', toggle);
  addEventListener('keydown', (e) => {
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) toggle();
  });
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
  sync();
})();
