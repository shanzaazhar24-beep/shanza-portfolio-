/* ==========================================================================
   theme.js — light/dark toggle.
   The starting theme is set earlier by a tiny inline script in <head>
   (saved choice, otherwise the device setting), so the page never flashes
   the wrong theme. Until the visitor clicks the toggle, the page follows
   changes to the device's light/dark setting.
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const dark = () => root.dataset.theme !== 'light';
  /* Icon shows the mode you switch TO; the label says so for screen readers */
  const setIcon = () => {
    $('#theme').innerHTML = I(dark() ? 'sun' : 'moon', 20);
    $('#theme').setAttribute('aria-label', dark() ? 'Switch to light mode' : 'Switch to dark mode');
  };
  const saved = () => { try { return localStorage.getItem('theme'); } catch (e) { return null; } };

  $('#theme').onclick = () => {
    const next = dark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    setIcon();
  };

  /* Follow the device setting while no choice has been saved */
  const mq = window.matchMedia && matchMedia('(prefers-color-scheme: light)');
  if (mq) mq.addEventListener('change', e => {
    const s = saved();
    if (s === 'light' || s === 'dark') return;
    root.dataset.theme = e.matches ? 'light' : 'dark';
    setIcon();
  });

  setIcon();
})();
