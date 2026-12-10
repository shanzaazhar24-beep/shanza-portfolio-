/* ==========================================================================
   page.js — shared behaviour for the case-study pages (work/*.html):
   footer year. The theme button is handled by theme.js.
   ========================================================================== */
(() => {
  const yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();
})();
