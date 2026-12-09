/* ==========================================================================
   demos/tabs.js — switches between the four live demo panels.
   Keyboard: ←/→ move between tabs, Home/End jump to the first/last
   (WAI-ARIA tabs pattern; only the selected tab is in the Tab order).
   ========================================================================== */
(() => {
  const tabs = $$('#dt [role="tab"]');

  function select(b, focus) {
    tabs.forEach(x => {
      const on = x === b;
      x.classList.toggle('on', on);
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
    });
    $$('.dpn').forEach(p => p.hidden = p.dataset.p !== b.dataset.t);
    if (focus) b.focus();
  }

  $('#dt').onclick = e => { const b = e.target.closest('[role="tab"]'); if (b) select(b); };
  $('#dt').onkeydown = e => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    select(tabs[(to + tabs.length) % tabs.length], true);
  };
})();
