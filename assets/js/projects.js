/* ==========================================================================
   projects.js — project filter, project cards and the details dialog
   ========================================================================== */
(() => {
  /* Link button, or a greyed-out placeholder when the URL is empty */
  const btn = (u, n, k) => u
    ? `<a class="btn ${k} sm" href="${u}" target="_blank" rel="noopener">${n}</a>`
    : `<span class="btn ${k} sm off" aria-disabled="true" title="Link not added yet">${n}</span>`;

  function draw(cat) {
    $('#pj').innerHTML = PJ.map((p, i) => ({ p, i }))
      .filter(({ p }) => cat === 'All Projects' || p.c.includes(cat))
      .map(({ p, i }) => `<article class="c pc ${p.f ? 'f' : ''}">`
        + `<div class="shot">${p.shot ? `<img src="${p.shot}" alt="${p.t} screenshot" loading="lazy" style="width:100%;height:100%;object-fit:cover">` : I('img', 30) + 'Screenshot placeholder'}</div>`
        + `<div class="pb"><div class="cat">${p.c[0]}${p.f ? '<span class="star">Featured</span>' : ''}</div>`
        + `<h3>${p.t}</h3><p>${p.d}</p>`
        + `<ul class="kf">${p.k.map(k => `<li>${k}</li>`).join('')}</ul>`
        + `<div class="tg">${p.s.map(s => `<span>${s}</span>`).join('')}</div>`
        + `<div class="pa">${btn(p.live, 'Live Demo', 'p')}${btn(p.gh, 'GitHub', 'g')}<button class="btn g sm" data-i="${i}">View Details</button></div>`
        + `</div></article>`).join('');
  }

  /* Category filter */
  $('#fl').innerHTML = CATS.map((c, i) => `<button class="${i ? '' : 'on'}" data-c="${c}">${c}</button>`).join('');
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
    $('#mb').innerHTML = `<div class="cat">${p.c.join(' · ')}</div><h3 id="mt">${p.t}</h3>`
      + `<h4>Overview</h4><p>${p.d}</p>`
      + `<h4>Problem</h4><p>${p.pr || 'The business needed a clear, professional online presence.'}</p>`
      + `<h4>Solution</h4><p>${p.so || 'A responsive website designed around the business’s products and services.'}</p>`
      + `<h4>Features</h4><ul>${p.k.map(k => `<li>${k}</li>`).join('')}</ul>`
      + `<h4>Technologies</h4><p>${p.s.join(', ')}</p>`;
    $('#md').showModal();
  };
  $('#mc').onclick = () => $('#md').close();
  $('#md').addEventListener('click', e => { if (e.target.id === 'md') $('#md').close(); });   // click on backdrop
})();
