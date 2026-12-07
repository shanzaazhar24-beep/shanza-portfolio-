/* ==========================================================================
   demos/tabs.js — switches between the four live demo panels
   ========================================================================== */
(() => {
  $('#dt').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('#dt button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    $$('.dpn').forEach(p => p.hidden = p.dataset.p !== b.dataset.t);
  };
})();
