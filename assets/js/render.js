/* ==========================================================================
   render.js — builds the content sections from data.js and wires the
   contact/social links from config.js
   ========================================================================== */
(() => {
  /* ---- Social + contact links ---- */
  const SOC = [['gh', 'github', 'GitHub'], ['in', 'linkedin', 'LinkedIn'], ['mail', 'email', 'Email']];
  $('#soc').innerHTML = SOC.map(([i, k, n]) =>
    `<a class="ib" data-cfg="${k}" href="#" aria-label="${n}">${I(i, 20)}</a>`).join('');

  $('#cl').innerHTML = [['mail', 'email', 'Email'], ['wa', 'whatsapp', 'WhatsApp'], ['gh', 'github', 'GitHub'], ['in', 'linkedin', 'LinkedIn']]
    .map(([i, k, n]) => `<a class="row" data-cfg="${k}" href="#"><span class="ico" style="margin:0">${I(i)}</span>${n}${k === 'email' ? ': ' + CFG.email : ''}</a>`).join('');

  /* Every element with data-cfg="key" gets its URL from CFG[key] */
  $$('[data-cfg]').forEach(a => {
    const k = a.dataset.cfg, v = CFG[k];
    if (v) {
      a.href = k === 'email' ? 'mailto:' + v : k === 'whatsapp' ? 'https://wa.me/' + v : v;
      if (k !== 'email') { a.target = '_blank'; a.rel = 'noopener'; }
    } else {
      a.addEventListener('click', e => { e.preventDefault(); toast('This link has not been added yet.'); });
    }
  });

  /* ---- About highlights ---- */
  $('#hl').innerHTML = HL.map(([i, t]) => `<div class="c">${I(i, 20)}${t}</div>`).join('');

  /* ---- Skills ---- */
  $('#sk').innerHTML = SK.map(([t, l, x]) => `<div class="c"><h3>${t}</h3><div class="tg">${l.map(n =>
    `<span class="${x ? 'l' : ''}">${COL[n] ? `<i class="lg" style="background:${COL[n]}">${n.replace(/[^A-Z]/g, '').slice(0, 2) || n[0]}</i>` : I('tick', 14)}${n}</span>`
  ).join('')}</div></div>`).join('');

  /* ---- Services ---- */
  $('#sv').innerHTML = SV.map(([i, t, d]) => `<div class="c"><div class="ico">${I(i)}</div><h3>${t}</h3><p>${d}</p></div>`).join('');

  /* ---- Process ---- */
  $('#tl').innerHTML = PR.map(([t, d]) => `<div class="c"><h3>${t}</h3><p>${d}</p></div>`).join('');

  /* ---- Why me ---- */
  $('#wy').innerHTML = WY.map(([i, t, d]) => `<div class="c"><div class="ico">${I(i)}</div><h3>${t}</h3><p>${d}</p></div>`).join('');

  /* ---- FAQ ---- */
  $('#fq').innerHTML = FQ.map(([q, a]) => `<details><summary>${q}${I('chev', 18)}</summary><p>${a}</p></details>`).join('');

  /* ---- Testimonials (section stays hidden while TESTI is empty) ---- */
  if (TESTI.length) {
    $('#testimonials').hidden = false;
    $('#ts').innerHTML = TESTI.map(t =>
      `<figure class="c"><blockquote>“${t.q}”</blockquote><figcaption class="note"><b>${t.n}</b>${t.r ? ', ' + t.r : ''}</figcaption></figure>`).join('');
    revealObserver.observe($('#testimonials'));
  }
})();
