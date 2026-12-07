/* ==========================================================================
   nav.js — mobile menu, back-to-top, footer year, active-link highlight,
   scroll-reveal
   ========================================================================== */
(() => {
  /* Mobile menu — one function keeps the class, icon, label and aria-expanded in sync */
  const menu = $('#menu'), burger = $('#burger');
  const isOpen = () => menu.classList.contains('open');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    burger.innerHTML = I(open ? 'x' : 'menu', 20);
  }
  setMenu(false);
  burger.onclick = () => setMenu(!isOpen());
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  /* Escape closes the menu and returns focus to the menu button */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) { setMenu(false); burger.focus(); }
  });
  /* Tap/click outside the header closes the menu.
     composedPath() is used because the button's icon is swapped during the click,
     which detaches e.target from the page before this listener runs. */
  const header = $('header.nav');
  document.addEventListener('click', e => {
    if (isOpen() && !e.composedPath().includes(header)) setMenu(false);
  });
  /* Growing past the mobile breakpoint resets the menu */
  matchMedia('(min-width: 861px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  /* Back to top + copyright year */
  $('#top').innerHTML = I('up', 18);
  $('#top').onclick = () => scrollTo({ top: 0 });
  $('#yr').textContent = new Date().getFullYear();

  /* Highlight the menu link of the section currently on screen */
  const links = $$('#menu a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => {
      const on = a.dataset.s === e.target.id;
      a.classList.toggle('act', on);
      on ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current');
    });
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section').forEach(s => { if (links.some(a => a.dataset.s === s.id)) spy.observe(s); });

  /* Scroll-reveal */
  $$('.rv').forEach(e => revealObserver.observe(e));
})();
