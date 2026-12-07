/* ==========================================================================
   inquiry-form.js — the 5-step "Start a Project" form
   ========================================================================== */
(() => {
  $('#types').replaceChildren(...TYPES.map(t =>
    h('label', {}, h('input', { type: 'radio', name: 'type', value: t }), ' ' + t)));

  const FS = $$('#pf fieldset');
  const LAST = FS.length - 1;                  // review step (4)
  let st = 0;                                  // current step (0–4)
  const v = id => $('#' + id).value.trim();

  /* Completion date can't be in the past (visitor's local date) */
  $('#date').min = localISO();

  /* Show step n */
  function go(n) {
    st = n;
    FS.forEach((f, i) => f.hidden = i !== n);
    $$('#prog li').forEach((l, i) => l.classList.toggle('on', i <= n));
    $('#bk').hidden = n === 0;
    $('#nx').hidden = n === LAST;
    $('#sb').hidden = n !== LAST;
    $('#err').textContent = '';
    if (n === LAST) review();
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
      if (v('date') && v('date') < localISO()) return 'Please choose a completion date that is today or later.';
    }
    return '';
  }

  /* Validate the current step, then move forward */
  function next() {
    const m = check(st);
    m ? $('#err').textContent = m : go(st + 1);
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
    $('#rv').replaceChildren(...L.map(([k, x, s]) => h('div', {},
      h('b', {}, k), h('span', {}, x), h('button', { type: 'button', class: 'btn g sm', 'data-e': s }, 'Edit'))));
  }

  $('#rv').onclick = e => { const b = e.target.closest('[data-e]'); if (b) go(+b.dataset.e); };
  $('#nx').onclick = next;
  $('#bk').onclick = () => go(st - 1);

  $('#pf').addEventListener('submit', async e => {
    e.preventDefault();
    /* Pressing Enter in a field submits the form: before the last step, treat it as "Next" */
    if (st < LAST) { next(); return; }
    const err = $('#err'), sb = $('#sb');
    for (let i = 0; i < LAST; i++) { const m = check(i); if (m) { go(i); err.textContent = m; return; } }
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
