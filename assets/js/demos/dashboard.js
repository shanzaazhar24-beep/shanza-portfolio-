/* ==========================================================================
   demos/dashboard.js — demo 4: admin dashboard over fictional records (DB in data.js)
   ========================================================================== */
(() => {
  const count = k => DB.filter(r => r[3] === k).length;

  /* Stat tiles */
  $('#as').innerHTML = [['Total', DB.length], ['New', count('new')], ['Pending', count('pending')], ['Completed', count('completed')]]
    .map(([k, n]) => `<div class="c"><small>${k}</small><b>${n}</b></div>`).join('');

  /* Bar chart: inquiries per project type */
  const ty = [...new Set(DB.map(r => r[2]))], cn = ty.map(t => DB.filter(r => r[2] === t).length), mx = Math.max(...cn);
  $('#ab').innerHTML = ty.map((t, i) => `<div title="${t}: ${cn[i]}"><i style="height:${cn[i] / mx * 80}%"></i>${t.split(' ')[0]}</div>`).join('');

  /* Table with search + status filter */
  function draw() {
    const q = $('#aq').value.toLowerCase(), f = $('#af').value;
    const L = DB.filter(r => (!f || r[3] === f) && (!q || r.slice(0, 3).join(' ').toLowerCase().includes(q)));
    $('#at').replaceChildren(...(L.length ? L : [['', 'No matching records', '', '', '']]).map(r => {
      const tr = document.createElement('tr');
      r.forEach((x, i) => {
        const td = document.createElement('td');
        if (i === 3 && x) {
          const sp = document.createElement('span');
          sp.className = 'st ' + x;
          sp.textContent = x;
          td.append(sp);
        } else td.textContent = x;
        tr.append(td);
      });
      return tr;
    }));
  }

  $('#aq').oninput = draw;
  $('#af').onchange = draw;
  draw();
})();
