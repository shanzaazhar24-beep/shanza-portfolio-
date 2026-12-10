/* ==========================================================================
   render.js — builds the content sections from data.js and wires the
   contact/social links from config.js.
   All content is inserted as text via h() (utils.js), never parsed as HTML.
   ========================================================================== */
(() => {
  /* ---- Social + contact links ---- */
  const SOC = [['gh', 'github', 'GitHub'], ['in', 'linkedin', 'LinkedIn'], ['mail', 'email', 'Email']];
  $('#soc').prepend(...SOC.map(([i, k, n]) =>
    h('a', { class: 'ib', 'data-cfg': k, href: '#', 'aria-label': n }, icon(i, 20))));

  $('#cl').replaceChildren(...[['mail', 'email', 'Email'], ['wa', 'whatsapp', 'WhatsApp'], ['gh', 'github', 'GitHub'], ['in', 'linkedin', 'LinkedIn']]
    .map(([i, k, n]) => h('a', { class: 'row', 'data-cfg': k, href: '#' },
      h('span', { class: 'ico', style: { margin: '0' } }, icon(i)),
      n + (k === 'email' ? ': ' + CFG.email : ''))));

  /* Every element with data-cfg="key" gets its URL from CFG[key].
     A link that is not set in config.js (or is unsafe) is not shown at all. */
  $$('[data-cfg]').forEach(a => {
    const k = a.dataset.cfg, v = CFG[k];
    const url = !v ? ''
      : k === 'email' ? 'mailto:' + v
      : k === 'whatsapp' ? 'https://wa.me/' + encodeURIComponent(String(v).replace(/\D/g, ''))
      : safeUrl(v);
    if (url) {
      a.href = url;
      a.hidden = false;
      if (k !== 'email') { a.target = '_blank'; a.rel = 'noopener'; }
    } else {
      a.hidden = true;
      a.removeAttribute('href');
    }
  });

  /* ---- About highlights ---- */
  $('#hl').replaceChildren(...HL.map(([i, t]) => h('div', { class: 'c' }, icon(i, 20), t)));

  /* ---- Tools (real logos from logos.js, decorative: the name follows) ---- */
  $('#stack').replaceChildren(...TOOLS.map(([k, label, learning]) => h('li', { class: learning ? 'l' : null },
    logo(k, 28), h('span', {}, label, learning ? h('small', {}, 'Learning') : null))));

  /* ---- Skills ---- */
  $('#sk').replaceChildren(...SK.map(([t, l]) => h('div', {},
    h('h3', {}, t),
    h('ul', { class: 'tg' }, l.map(n => h('li', {}, n))))));

  /* ---- Services ---- */
  $('#sv').replaceChildren(...SV.map(([i, t, d, ideal, gets]) => h('article', { class: 'c' },
    h('div', { class: 'ico' }, icon(i)),
    h('h3', {}, t), h('p', {}, d),
    h('p', { class: 'ideal' }, h('b', {}, 'Ideal for: '), ideal),
    h('ul', { class: 'gets', 'aria-label': 'What you get' }, gets.map(g => h('li', {}, icon('tick', 16), g))))));

  /* ---- How I work: steps and what to expect ---- */
  $('#tl').replaceChildren(...PR.map(([t, d]) => h('li', {}, h('h3', {}, t), h('p', {}, d))));
  $('#wy').replaceChildren(...WY.map(([i, t, d]) => h('li', {}, icon(i, 20), h('div', {}, h('b', {}, t), h('span', {}, d)))));

  /* ---- FAQ ---- */
  $('#fq').replaceChildren(...FQ.map(([q, a]) => h('details', {},
    h('summary', {}, q, icon('chev', 18)), h('p', {}, a))));

  /* ---- Testimonials (section stays hidden while TESTI is empty) ---- */
  if (TESTI.length) {
    $('#testimonials').hidden = false;
    $('#ts').replaceChildren(...TESTI.map(t => h('figure', { class: 'c' },
      h('blockquote', {}, `“${t.q}”`),
      h('figcaption', { class: 'note' }, h('b', {}, t.n), t.r ? ', ' + t.r : ''))));
  }
})();
