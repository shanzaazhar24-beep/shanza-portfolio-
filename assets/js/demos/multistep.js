/* ==========================================================================
   demos/multistep.js — demo 1: 4-step form (nothing is saved or sent)
   ========================================================================== */
(() => {
  let s = 0;
  const f = $$('#a1 fieldset'), pg = $$('#a1p li'), m = $('#a1m'), g = id => $('#' + id).value.trim();
  const LAST = f.length - 1;   // review step (3)

  function show(n, focus = true) {
    s = n;
    f.forEach((x, i) => x.hidden = i !== n);
    pg.forEach((l, i) => l.classList.toggle('on', i <= n));
    $('#a1b').hidden = !n;
    $('#a1x').hidden = n === LAST;
    $('#a1c').hidden = n !== LAST;
    showError(m, '');
    if (n === LAST) rows($('#a1v'), [['Name', g('a1n')], ['Email', g('a1e')], ['Service', g('a1s')], ['Requirements', g('a1r')]]);
    if (focus) focusStep(f[n]);
  }

  /* Returns [message, field] or null */
  function chk() {
    if (s === 0) {
      if (g('a1n').length < 2) return ['Please enter your name.', $('#a1n')];
      if (!okE(g('a1e'))) return ['Please enter a valid email.', $('#a1e')];
    }
    if (s === 1 && !g('a1s')) return ['Please select a service.', $('#a1s')];
    if (s === 2 && g('a1r').length < 10) return ['Please add a few details (10+ characters).', $('#a1r')];
    return null;
  }

  function next() { const e = chk(); e ? showError(m, ...e) : show(s + 1); }

  $('#a1x').onclick = next;
  $('#a1b').onclick = () => show(s - 1);
  $('#a1').addEventListener('submit', e => {
    e.preventDefault();
    /* Pressing Enter in a field submits the form: before the last step, treat it as "Next" */
    if (s < LAST) { next(); return; }
    $('#a1').hidden = true; $('#a1p').hidden = true; $('#a1d').hidden = false;
    $('#a1d h3').focus();
  });
  $('#a1r2').onclick = () => {
    $('#a1').reset();
    $('#a1').hidden = false; $('#a1p').hidden = false; $('#a1d').hidden = true;
    show(0);
  };
})();
