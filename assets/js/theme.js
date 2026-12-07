/* ==========================================================================
   theme.js — light/dark toggle.
   The saved theme is applied earlier by a tiny inline script in <head>,
   so the page never flashes the wrong theme.
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const dark = () => root.dataset.theme !== 'light';
  const setIcon = () => { $('#theme').innerHTML = I(dark() ? 'sun' : 'moon', 20); };

  $('#theme').onclick = () => {
    const next = dark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    setIcon();
  };
  setIcon();
})();
