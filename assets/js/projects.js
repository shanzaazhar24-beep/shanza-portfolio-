/* ==========================================================================
   projects.js — project filter, project cards and the details dialog.
   Text is inserted via h() and links via safeUrl() (utils.js).
   ========================================================================== */
(() => {
  /* Link button, or a greyed-out placeholder when the URL is empty or unsafe */
  const btn = (u, n, k) => {
    const url = safeUrl(u);
    return url
      ? h('a', { class: `btn ${k} sm`, href: url, target: '_blank', rel: 'noopener' }, n)
      : h('span', { class: `btn ${k} sm off`, 'aria-disabled': 'true', title: 'Link not added yet' }, n);
  };

  const shot = p => {
    const src = safeUrl(p.shot);
    return h('div', { class: 'shot' }, src
      ? h('img', { src, alt: `${p.t} screenshot`, loading: 'lazy' })
      : [icon('img', 30), 'Screenshot placeholder']);
  };

  const card = (p, i) => h('article', { class: `c pc ${p.f ? 'f' : ''}` },
    shot(p),
    h('div', { class: 'pb' },
      h('div', { class: 'cat' }, p.c[0], p.f ? h('span', { class: 'star' }, 'Featured') : null),
      h('h3', {}, p.t),
      h('p', {}, p.d),
      h('ul', { class: 'kf' }, p.k.map(k => h('li', {}, k))),
      h('div', { class: 'tg' }, p.s.map(s => h('span', {}, s))),
      h('div', { class: 'pa' },
        btn(p.live, 'Live Demo', 'p'),
        btn(p.gh, 'GitHub', 'g'),
        h('button', { class: 'btn g sm', 'data-i': i }, 'View Details'))));

  function draw(cat) {
    $('#pj').replaceChildren(...PJ.map((p, i) => ({ p, i }))
      .filter(({ p }) => cat === 'All Projects' || p.c.includes(cat))
      .map(({ p, i }) => card(p, i)));
  }

  /* Category filter */
  $('#fl').replaceChildren(...CATS.map((c, i) => h('button', { class: i ? '' : 'on', 'data-c': c }, c)));
  $('#fl').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('#fl button').forEach(x => x.classList.toggle('on', x === b));
    draw(b.dataset.c);
  };
  draw('All Projects');

  /* Details dialog */
  $('#pj').onclick = e => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    const p = PJ[b.dataset.i];
    $('#mb').replaceChildren(
      h('div', { class: 'cat' }, p.c.join(' · ')),
      h('h3', { id: 'mt' }, p.t),
      h('h4', {}, 'Overview'), h('p', {}, p.d),
      h('h4', {}, 'Problem'), h('p', {}, p.pr || 'The business needed a clear, professional online presence.'),
      h('h4', {}, 'Solution'), h('p', {}, p.so || 'A responsive website designed around the business’s products and services.'),
      h('h4', {}, 'Features'), h('ul', {}, p.k.map(k => h('li', {}, k))),
      h('h4', {}, 'Technologies'), h('p', {}, p.s.join(', ')));
    $('#md').showModal();
  };
  $('#mc').onclick = () => $('#md').close();
  $('#md').addEventListener('click', e => { if (e.target.id === 'md') $('#md').close(); });   // click on backdrop
})();
