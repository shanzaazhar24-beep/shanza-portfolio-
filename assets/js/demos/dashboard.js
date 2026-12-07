/* ==========================================================================
   demos/dashboard.js — demo 4: admin dashboard over fictional records (DB in data.js)
   ========================================================================== */
(() => {
  const count = k => DB.filter(r => r[3] === k).length;

  /* Stat tiles */
  $('#as').replaceChildren(...[['Total', DB.length], ['New', count('new')], ['Pending', count('pending')], ['Completed', count('completed')]]
    .map(([k, n]) => h('div', { class: 'c' }, h('small', {}, k), h('b', {}, String(n)))));

  /* Bar chart: inquiries per project type */
  const ty = [...new Set(DB.map(r => r[2]))], cn = ty.map(t => DB.filter(r => r[2] === t).length), mx = Math.max(...cn);
  $('#ab').replaceChildren(...ty.map((t, i) => h('div', { title: `${t}: ${cn[i]}` },
    h('i', { style: { height: `${cn[i] / mx * 80}%` } }), t.split(' ')[0], h('span', { class: 'sr-only' }, `: ${cn[i]}`))));

  /* Table with search + status filter */
  const STATUS = ['new', 'pending', 'completed'];
  function draw() {
    const q = $('#aq').value.toLowerCase(), f = $('#af').value;
    const L = DB.filter(r => (!f || r[3] === f) && (!q || r.slice(0, 3).join(' ').toLowerCase().includes(q)));
    $('#at').replaceChildren(...(L.length ? L : [['', 'No matching records', '', '', '']]).map(r =>
      h('tr', {}, r.map((x, i) => h('td', {},
        i === 3 && x ? h('span', { class: 'st' + (STATUS.includes(x) ? ' ' + x : '') }, x) : x)))));
  }

  $('#aq').oninput = draw;
  $('#af').onchange = draw;
  draw();
})();
