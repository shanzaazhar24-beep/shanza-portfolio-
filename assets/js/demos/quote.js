/* ==========================================================================
   demos/quote.js — demo 2: quotation calculator (prices in data.js: QS, QX)
   Prices in data.js are in units of PKR 10; RATE converts them to PKR so the
   extras labels and the total always use the same numbers.
   ========================================================================== */
(() => {
  const RATE = 10;
  const pkr = units => 'PKR ' + (units * RATE).toLocaleString('en-US');

  $('#qs').replaceChildren(...Object.keys(QS).map(k => h('option', {}, k)));
  $('#qx').replaceChildren(...QX.map(([n, p]) =>
    h('label', {}, h('input', { type: 'checkbox', 'data-p': p, value: n }), ` ${n} (+${pkr(p)})`)));

  function calc() {
    const [b, pp] = QS[$('#qs').value], n = +$('#qp').value, ex = $$('#qx input:checked');
    const t = b + pp * n + ex.reduce((s, x) => s + +x.dataset.p, 0);
    $('#qpv').textContent = n;
    $('#qt').textContent = pkr(t);
    $('#qsum').textContent = `${$('#qs').value}, ${n} page${n > 1 ? 's' : ''}${ex.length ? ', ' + ex.map(x => x.value).join(', ') : ''}`;
  }

  $('.dm').addEventListener('input', calc);
  calc();
})();
