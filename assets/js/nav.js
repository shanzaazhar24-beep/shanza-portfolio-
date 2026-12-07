/* ==========================================================================
   nav.js — mobile menu, back-to-top, footer year, active-link highlight,
   scroll-reveal
   ========================================================================== */
(() => {
  /* Mobile menu */
  $('#burger').innerHTML = I('menu', 20);
  $('#burger').onclick = () => {
    const o = $('#menu').classList.toggle('open');
    $('#burger').setAttribute('aria-expanded', o);
    $('#burger').innerHTML = I(o ? 'x' : 'menu', 20);
  };
  $$('#menu a').forEach(a => a.onclick = () => {
    $('#menu').classList.remove('open');
    $('#burger').innerHTML = I('menu', 20);
  });

  /* Back to top + copyright year */
  $('#top').innerHTML = I('up', 18);
  $('#top').onclick = () => scrollTo({ top: 0 });
  $('#yr').textContent = new Date().getFullYear();

  /* Highlight the menu link of the section currently on screen */
  const links = $$('#menu a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('act', a.dataset.s === e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section').forEach(s => { if (links.some(a => a.dataset.s === s.id)) spy.observe(s); });

  /* Scroll-reveal */
  $$('.rv').forEach(e => revealObserver.observe(e));
})();
