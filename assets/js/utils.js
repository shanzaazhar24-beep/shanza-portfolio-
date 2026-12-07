/* ==========================================================================
   utils.js — small shared helpers used by the other scripts
   ========================================================================== */

/* DOM shortcuts */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* Short message at the bottom of the screen */
function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('s');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('s'), 3200);
}

/* Basic email format check */
const okE = x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);

/* Fill a .sum element with label/value rows, using textContent (safe for user input) */
function rows(el, L) {
  el.replaceChildren();
  L.forEach(([k, x]) => {
    const d = document.createElement('div'), b = document.createElement('b'), sp = document.createElement('span');
    b.textContent = k;
    sp.textContent = x;
    d.append(b, sp);
    el.append(d);
  });
}

/* Fade sections in as they scroll into view (elements with class .rv) */
const revealObserver = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); revealObserver.unobserve(e.target); }
}), { threshold: .08 });
