/* ==========================================================================
   inquiry-form.js — the 5-step "Start a Project" form
   ========================================================================== */
(() => {
  $('#types').replaceChildren(...TYPES.map(t =>
    h('label', {}, h('input', { type: 'radio', name: 'type', value: t }), ' ' + t)));

  const FS = $$('#pf fieldset');
  const LAST = FS.length - 1;                  // review step (4)
  const err = $('#err');
  let st = 0;                                  // current step (0–4)
  const v = id => $('#' + id).value.trim();

  /* Completion date can't be in the past (visitor's local date) */
  $('#date').min = localISO();

  /* Website: accept "example.com" as well as "https://example.com" */
  const withScheme = u => (u && !/^https?:\/\//i.test(u) ? 'https://' + u : u);
  const validSite = u => { try { const x = new URL(withScheme(u)); return /^https?:$/.test(x.protocol) && x.hostname.includes('.'); } catch (e) { return false; } };

  /* Show step n */
  function go(n, focus = true) {
    st = n;
    FS.forEach((f, i) => f.hidden = i !== n);
    $$('#prog li').forEach((l, i) => l.classList.toggle('on', i <= n));
    $('#bk').hidden = n === 0;
    $('#nx').hidden = n === LAST;
    $('#sb').hidden = n !== LAST;
    showError(err, '');
    if (n === LAST) review();
    if (focus) focusStep(FS[n]);
  }

  /* Validate step n; returns [message, field] or null */
  function check(n) {
    if (n === 0) {
      if (v('name').length < 2) return ['Please enter your full name.', $('#name')];
      if (!okE(v('email'))) return ['Please enter a valid email address.', $('#email')];
      if (v('phone') && !/^\+?[\d\s()-]{7,20}$/.test(v('phone'))) return ['Please enter a valid phone number, or leave it empty.', $('#phone')];
    }
    if (n === 1 && !$('input[name=type]:checked')) return ['Please choose a project type.', $('#types')];
    if (n === 2) {
      if (v('desc').length < 10) return ['Please describe your project (at least 10 characters).', $('#desc')];
      if (v('url') && !validSite(v('url'))) return ['Please enter a valid website address, e.g. example.com.', $('#url')];
    }
    if (n === 3) {
      if (!v('budget')) return ['Please select an estimated budget.', $('#budget')];
      if (!v('date') && !$('#flex').checked) return ['Please choose a date or tick “timeline is flexible”.', $('#date')];
      if (v('date') && v('date') < localISO()) return ['Please choose a completion date that is today or later.', $('#date')];
    }
    return null;
  }

  /* Validate the current step, then move forward */
  function next() {
    const e = check(st);
    e ? showError(err, ...e) : go(st + 1);
  }

  /* Form values, using the database column names (supabase/migrations) */
  const data = () => ({
    name: v('name'), email: v('email'), phone: v('phone'), company: v('company'),
    project_type: ($('input[name=type]:checked') || {}).value || '',
    description: v('desc'), features: v('feat'), existing_url: withScheme(v('url')),
    budget: v('budget'), completion_date: v('date') || null, flexible_timeline: $('#flex').checked
  });

  const summary = d => [
    ['Name', d.name, 0], ['Email', d.email, 0], ['Phone', d.phone || '—', 0], ['Company', d.company || '—', 0],
    ['Project type', d.project_type, 1],
    ['Description', d.description, 2], ['Features', d.features || '—', 2], ['Website', d.existing_url || '—', 2],
    ['Budget', d.budget, 3], ['Timeline', d.flexible_timeline ? 'Flexible' : d.completion_date || '—', 3]
  ];

  /* Step 5 summary, each row with an Edit button that jumps back to its step */
  function review() {
    $('#rv').replaceChildren(...summary(data()).map(([k, x, s]) => h('div', {},
      h('b', {}, k), h('span', {}, x),
      h('button', { type: 'button', class: 'btn g sm', 'data-e': s, 'aria-label': `Edit ${k.toLowerCase()}` }, 'Edit'))));
  }

  /* Until the form is connected, the visitor can send the same inquiry from their own email app */
  const mailto = d => 'mailto:' + CFG.email
    + '?subject=' + encodeURIComponent('Project inquiry: ' + d.project_type + ' — ' + d.name)
    + '&body=' + encodeURIComponent(summary(d).map(([k, x]) => `${k}: ${x}`).join('\n'));

  /* Swap the form for the thank-you message */
  function done() {
    $('#pf').hidden = true; $('#prog').hidden = true; $('#ok').hidden = false;
    $('#ok h3').focus();
  }

  $('#rv').onclick = e => { const b = e.target.closest('[data-e]'); if (b) go(+b.dataset.e); };
  $('#nx').onclick = next;
  $('#bk').onclick = () => go(st - 1);

  $('#pf').addEventListener('submit', async e => {
    e.preventDefault();
    /* Pressing Enter in a field submits the form: before the last step, treat it as "Next" */
    if (st < LAST) { next(); return; }
    const sb = $('#sb');
    for (let i = 0; i < LAST; i++) { const m = check(i); if (m) { go(i, false); showError(err, ...m); return; } }
    /* Spam trap: people never see the hidden "hp" field, bots fill it in. Pretend it worked. */
    if (v('hp')) { done(); return; }
    if (!isBackendReady()) {
      const link = h('a', { href: mailto(data()) }, 'send it from your email app');
      showError(err, '');
      err.append('This form is not connected to a database yet, so nothing was sent. You can ', link,
        ' (your answers are filled in) or email me directly at ' + CFG.email + '.');
      link.focus();
      return;
    }
    sb.disabled = true; sb.textContent = 'Sending…'; showError(err, '');
    try {
      await submitInquiry(data());
      done();
    } catch (x) {
      showError(err, 'Sorry, your inquiry could not be sent. Please try again or email ' + CFG.email + '.');
    } finally {
      sb.disabled = false; sb.textContent = 'Submit Inquiry';
    }
  });
})();
