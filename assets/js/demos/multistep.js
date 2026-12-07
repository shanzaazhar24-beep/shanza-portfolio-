/* ==========================================================================
   demos/multistep.js — demo 1: 4-step form (nothing is saved or sent)
   ========================================================================== */
(() => {
  let s = 0;
  const f = $$('#a1 fieldset'), pg = $$('#a1p li'), m = $('#a1m'), g = id => $('#' + id).value.trim();
  const LAST = f.length - 1;   // review step (3)

  function show(n) {
    s = n;
    f.forEach((x, i) => x.hidden = i !== n);
    pg.forEach((l, i) => l.classList.toggle('on', i <= n));
    $('#a1b').hidden = !n;
    $('#a1x').hidden = n === LAST;
    $('#a1c').hidden = n !== LAST;
    m.textContent = '';
    if (n === LAST) rows($('#a1v'), [['Name', g('a1n')], ['Email', g('a1e')], ['Service', g('a1s')], ['Requirements', g('a1r')]]);
  }

  function chk() {
    if (s === 0) {
      if (g('a1n').length < 2) return 'Please enter your name.';
      if (!okE(g('a1e'))) return 'Please enter a valid email.';
    }
    if (s === 1 && !g('a1s')) return 'Please select a service.';
    if (s === 2 && g('a1r').length < 10) return 'Please add a few details (10+ characters).';
    return '';
  }

  function next() { const e = chk(); e ? m.textContent = e : show(s + 1); }

  $('#a1x').onclick = next;
  $('#a1b').onclick = () => show(s - 1);
  $('#a1').addEventListener('submit', e => {
    e.preventDefault();
    /* Pressing Enter in a field submits the form: before the last step, treat it as "Next" */
    if (s < LAST) { next(); return; }
    $('#a1').hidden = true; $('#a1p').hidden = true; $('#a1d').hidden = false;
  });
  $('#a1r2').onclick = () => {
    $('#a1').reset();
    $('#a1').hidden = false; $('#a1p').hidden = false; $('#a1d').hidden = true;
    show(0);
  };
})();
