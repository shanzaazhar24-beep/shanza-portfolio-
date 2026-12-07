/* ==========================================================================
   inquiry-form.js — the 5-step "Start a Project" form
   ========================================================================== */
(() => {
  $('#types').innerHTML = TYPES.map(t => `<label><input type="radio" name="type" value="${t}"> ${t}</label>`).join('');

  const FS = $$('#pf fieldset');
  let st = 0;                                  // current step (0–4)
  const v = id => $('#' + id).value.trim();

  /* Show step n */
  function go(n) {
    st = n;
    FS.forEach((f, i) => f.hidden = i !== n);
    $$('#prog li').forEach((l, i) => l.classList.toggle('on', i <= n));
    $('#bk').hidden = n === 0;
    $('#nx').hidden = n === 4;
    $('#sb').hidden = n !== 4;
    $('#err').textContent = '';
    if (n === 4) review();
  }

  /* Validate step n; returns an error message or '' */
  function check(n) {
    if (n === 0) {
      if (v('name').length < 2) return 'Please enter your full name.';
      if (!okE(v('email'))) return 'Please enter a valid email address.';
    }
    if (n === 1 && !$('input[name=type]:checked')) return 'Please choose a project type.';
    if (n === 2 && v('desc').length < 10) return 'Please describe your project (at least 10 characters).';
    if (n === 3) {
      if (!v('budget')) return 'Please select an estimated budget.';
      if (!v('date') && !$('#flex').checked) return 'Please choose a date or tick “timeline is flexible”.';
    }
    return '';
  }

  /* Form values, using the database column names */
  const data = () => ({
    name: v('name'), email: v('email'), phone: v('phone'), company: v('company'),
    project_type: ($('input[name=type]:checked') || {}).value || '',
    description: v('desc'), features: v('feat'), existing_url: v('url'),
    budget: v('budget'), completion_date: v('date') || null, flexible_timeline: $('#flex').checked
  });

  /* Step 5 summary, each row with an Edit button that jumps back to its step */
  function review() {
    const d = data(), L = [
      ['Name', d.name, 0], ['Email', d.email, 0], ['Phone', d.phone || '—', 0], ['Company', d.company || '—', 0],
      ['Project type', d.project_type, 1],
      ['Description', d.description, 2], ['Features', d.features || '—', 2], ['Website', d.existing_url || '—', 2],
      ['Budget', d.budget, 3], ['Timeline', d.flexible_timeline ? 'Flexible' : d.completion_date || '—', 3]
    ];
    $('#rv').innerHTML = L.map(([k, x, s]) => `<div><b>${k}</b><span></span><button type="button" class="btn g sm" data-e="${s}">Edit</button></div>`).join('');
    $$('#rv div').forEach((r, i) => r.querySelector('span').textContent = L[i][1]);   // user text via textContent
  }

  $('#rv').onclick = e => { const b = e.target.closest('[data-e]'); if (b) go(+b.dataset.e); };
  $('#nx').onclick = () => { const m = check(st); m ? $('#err').textContent = m : go(st + 1); };
  $('#bk').onclick = () => go(st - 1);

  $('#pf').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#err'), sb = $('#sb');
    for (let i = 0; i < 4; i++) { const m = check(i); if (m) { go(i); err.textContent = m; return; } }
    if (!isBackendReady()) {
      err.textContent = 'This form is not connected to a database yet, so nothing was sent. Please email me directly at ' + CFG.email + '.';
      return;
    }
    sb.disabled = true; sb.textContent = 'Sending…'; err.textContent = '';
    try {
      await submitInquiry(data());
      $('#pf').hidden = true; $('#prog').hidden = true; $('#ok').hidden = false;
    } catch (x) {
      err.textContent = 'Sorry, your inquiry could not be sent. Please try again or email ' + CFG.email + '.';
    } finally {
      sb.disabled = false; sb.textContent = 'Submit Inquiry';
    }
  });
})();
