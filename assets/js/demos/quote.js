/* ==========================================================================
   demos/quote.js — demo 2: quotation calculator (prices in data.js: QS, QX)
   ========================================================================== */
(() => {
  $('#qs').innerHTML = Object.keys(QS).map(k => `<option>${k}</option>`).join('');
  $('#qx').innerHTML = QX.map(([n, p]) => `<label><input type="checkbox" data-p="${p}" value="${n}"> ${n} (+${p})</label>`).join('');

  function calc() {
    const [b, pp] = QS[$('#qs').value], n = +$('#qp').value, ex = $$('#qx input:checked');
    const t = b + pp * n + ex.reduce((s, x) => s + +x.dataset.p, 0);
    $('#qpv').textContent = n;
    $('#qt').textContent = 'PKR ' + (t * 10).toLocaleString('en-US');
    $('#qsum').textContent = `${$('#qs').value}, ${n} page${n > 1 ? 's' : ''}${ex.length ? ', ' + ex.map(x => x.value).join(', ') : ''}`;
  }

  $('.dm').addEventListener('input', calc);
  calc();
})();
