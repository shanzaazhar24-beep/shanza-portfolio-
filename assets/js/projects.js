/* ==========================================================================
   projects.js — "More work": project filter, compact project cards and the
   details dialog. Projects that have a case-study page (cs in data.js) are
   shown as case studies in the HTML instead.
   Text is inserted via h() and links via safeUrl() (utils.js).
   ========================================================================== */
(() => {
  /* A link button only when the URL is set and safe; otherwise nothing is shown */
  const link = (u, n, k, label) => {
    const url = safeUrl(u);
    return url ? h('a', { class: `btn ${k} sm`, href: url, target: '_blank', rel: 'noopener', 'aria-label': label }, n) : null;
  };

  /* Screenshot only when one is set */
  const shot = p => {
    const src = safeUrl(p.shot);
    return src ? h('div', { class: 'shot' }, h('img', { src, alt: `${p.t} screenshot`, loading: 'lazy', width: 640, height: 400 })) : null;
  };

  const card = (p, i) => h('article', { class: 'c pc' },
    shot(p),
    h('div', { class: 'pb' },
      h('div', { class: 'cat' }, p.c[0]),
      h('h3', {}, p.t),
      h('p', {}, p.d),
      h('div', { class: 'tg' }, p.s.map(s => h('span', {}, s))),
      h('div', { class: 'pa' },
        h('button', { type: 'button', class: 'btn g sm', 'data-i': i, 'aria-label': `View details: ${p.t}` }, 'View details'),
        link(p.live, 'Live site', 'g', `${p.t}: live site (opens in a new tab)`),
        link(p.gh, 'Code', 'g', `${p.t}: code on GitHub (opens in a new tab)`))));

  const more = PJ.map((p, i) => ({ p, i })).filter(({ p }) => !p.cs);

  function draw(cat) {
    const list = more.filter(({ p }) => cat === 'All Projects' || p.c.includes(cat));
    $('#pj').replaceChildren(...list.map(({ p, i }) => card(p, i)));
    $('#pjn').textContent = `Showing ${list.length} project${list.length === 1 ? '' : 's'}`;   // announced to screen readers
  }

  /* Category filter */
  $('#fl').replaceChildren(...CATS.map((c, i) => h('button', { type: 'button', class: i ? '' : 'on', 'data-c': c, 'aria-pressed': String(!i) }, c)));
  $('#fl').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('#fl button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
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
