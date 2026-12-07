/* ==========================================================================
   render.js — builds the content sections from data.js and wires the
   contact/social links from config.js.
   All content is inserted as text via h() (utils.js), never parsed as HTML.
   ========================================================================== */
(() => {
  /* ---- Social + contact links ---- */
  const SOC = [['gh', 'github', 'GitHub'], ['in', 'linkedin', 'LinkedIn'], ['mail', 'email', 'Email']];
  $('#soc').replaceChildren(...SOC.map(([i, k, n]) =>
    h('a', { class: 'ib', 'data-cfg': k, href: '#', 'aria-label': n }, icon(i, 20))));

  $('#cl').replaceChildren(...[['mail', 'email', 'Email'], ['wa', 'whatsapp', 'WhatsApp'], ['gh', 'github', 'GitHub'], ['in', 'linkedin', 'LinkedIn']]
    .map(([i, k, n]) => h('a', { class: 'row', 'data-cfg': k, href: '#' },
      h('span', { class: 'ico', style: { margin: '0' } }, icon(i)),
      n + (k === 'email' ? ': ' + CFG.email : ''))));

  /* Every element with data-cfg="key" gets its URL from CFG[key] */
  $$('[data-cfg]').forEach(a => {
    const k = a.dataset.cfg, v = CFG[k];
    const url = !v ? ''
      : k === 'email' ? 'mailto:' + v
      : k === 'whatsapp' ? 'https://wa.me/' + encodeURIComponent(String(v).replace(/\D/g, ''))
      : safeUrl(v);
    if (url) {
      a.href = url;
      if (k !== 'email') { a.target = '_blank'; a.rel = 'noopener'; }
    } else {
      a.setAttribute('aria-disabled', 'true');   // announced as unavailable
      a.addEventListener('click', e => { e.preventDefault(); toast('This link has not been added yet.'); });
    }
  });

  /* ---- About highlights ---- */
  $('#hl').replaceChildren(...HL.map(([i, t]) => h('div', { class: 'c' }, icon(i, 20), t)));

  /* ---- Skills ---- */
  /* Logo badges are decorative (the skill name follows). The initials use white
     or navy — whichever contrasts more with the brand colour (WCAG AA 4.5:1). */
  const lum = hex => {
    const c = hex.replace('#', '');
    const f = c.length === 3 ? c.split('').map(x => x + x) : c.match(/../g);
    const [r, g, b] = f.map(x => { const v = parseInt(x, 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const NAVY = 0.0086;   // luminance of #0F172A
  const ink = bg => { const L = lum(bg); return 1.05 / (L + .05) >= (L + .05) / (NAVY + .05) ? '#fff' : '#0F172A'; };
  const badge = n => COL[n]
    ? h('i', { class: 'lg', 'aria-hidden': 'true', style: { background: COL[n], color: ink(COL[n]) } }, n.replace(/[^A-Z]/g, '').slice(0, 2) || n[0])
    : icon('tick', 14);
  $('#sk').replaceChildren(...SK.map(([t, l, x]) => h('div', { class: 'c' },
    h('h3', {}, t),
    h('div', { class: 'tg' }, l.map(n => h('span', { class: x ? 'l' : '' }, badge(n), n))))));

  /* ---- Services ---- */
  $('#sv').replaceChildren(...SV.map(([i, t, d]) => h('div', { class: 'c' },
    h('div', { class: 'ico' }, icon(i)), h('h3', {}, t), h('p', {}, d))));

  /* ---- Process ---- */
  $('#tl').replaceChildren(...PR.map(([t, d]) => h('div', { class: 'c' }, h('h3', {}, t), h('p', {}, d))));

  /* ---- Why me ---- */
  $('#wy').replaceChildren(...WY.map(([i, t, d]) => h('div', { class: 'c' },
    h('div', { class: 'ico' }, icon(i)), h('h3', {}, t), h('p', {}, d))));

  /* ---- FAQ ---- */
  $('#fq').replaceChildren(...FQ.map(([q, a]) => h('details', {},
    h('summary', {}, q, icon('chev', 18)), h('p', {}, a))));

  /* ---- Testimonials (section stays hidden while TESTI is empty) ---- */
  if (TESTI.length) {
    $('#testimonials').hidden = false;
    $('#ts').replaceChildren(...TESTI.map(t => h('figure', { class: 'c' },
      h('blockquote', {}, `“${t.q}”`),
      h('figcaption', { class: 'note' }, h('b', {}, t.n), t.r ? ', ' + t.r : ''))));
    revealObserver.observe($('#testimonials'));
  }
})();
