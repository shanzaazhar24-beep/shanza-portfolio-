/* ==========================================================================
   admin.js — private dashboard for "Start a Project" inquiries (admin/index.html)
   Talks to Supabase over its REST API (no extra library):
     • sign in with email + password (Supabase Auth)
     • check the account is listed in admin_users
     • list inquiries, filter, view details, change status
   Access is enforced by Row Level Security in the database
   (supabase/migrations), not by this page: a visitor who opens it without
   an admin login sees nothing. The session lives in sessionStorage, so it
   ends when the tab is closed.
   ========================================================================== */
(() => {
  const KEY = 'admin-session';
  const VIEWS = ['v-setup', 'v-login', 'v-denied', 'v-dash'];
  const STATUS = ['new', 'pending', 'completed', 'archived'];
  let session = null;
  let list = [];

  /* ---- View switching ---- */
  function show(id, focus = true) {
    VIEWS.forEach(v => { $('#' + v).hidden = v !== id; });
    $('#out').hidden = !session;
    $('#who').textContent = session ? session.user.email || '' : '';
    if (focus) { const hd = $('#' + id + ' h2'); if (hd) hd.focus(); }
  }

  /* ---- Session (sessionStorage) ---- */
  function save(s) {
    session = s;
    try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); } catch (e) {}
  }
  function restore() {
    try { const s = JSON.parse(sessionStorage.getItem(KEY)); return s && s.access_token ? s : null; } catch (e) { return null; }
  }

  /* ---- Supabase Auth ---- */
  async function auth(grant, body) {
    const r = await fetch(sbUrl('/auth/v1/token?grant_type=' + grant), { method: 'POST', headers: sbHeaders(), body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error_description || j.msg || j.message || 'Sign-in failed.'), { status: r.status });
    return {
      access_token: j.access_token, refresh_token: j.refresh_token,
      expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000,
      user: { id: j.user && j.user.id, email: j.user && j.user.email }
    };
  }

  /* Fresh access token, refreshed a minute before it expires */
  async function token() {
    if (Date.now() > session.expires_at - 60000) save(await auth('refresh_token', { refresh_token: session.refresh_token }));
    return session.access_token;
  }

  class Expired extends Error {}

  /* ---- Supabase REST (PostgREST) as the signed-in user ---- */
  async function rest(path, opts = {}) {
    let tk;
    try { tk = await token(); } catch (e) { throw new Expired('Your session has expired. Please sign in again.'); }
    const r = await fetch(sbUrl('/rest/v1/' + path), { ...opts, headers: { ...sbHeaders(tk), ...(opts.headers || {}) } });
    if (r.status === 401) throw new Expired('Your session has expired. Please sign in again.');
    if (!r.ok) throw new Error(`Request failed (${r.status}).`);
    return r.status === 204 ? null : r.json();
  }

  async function signOut(message) {
    const tk = session && session.access_token;
    save(null);
    list = [];
    $('#dt').replaceChildren();
    show('v-login');
    if (message) showError($('#lerr'), message);
    if (tk) fetch(sbUrl('/auth/v1/logout'), { method: 'POST', headers: sbHeaders(tk) }).catch(() => {});
  }

  /* Run an action; an expired session sends the admin back to the sign-in form */
  async function guard(fn, errEl) {
    try { return await fn(); } catch (e) {
      if (e instanceof Expired) signOut(e.message);
      else if (errEl) showError(errEl, e.message || 'Something went wrong.');
      return undefined;
    }
  }

  /* ---- After sign-in: admin check, then the dashboard ---- */
  async function enter(focus) {
    await guard(async () => {
      const me = await rest('admin_users?select=user_id&user_id=eq.' + encodeURIComponent(session.user.id));
      if (!me.length) { show('v-denied', focus); return; }
      show('v-dash', focus);
      await load();
    }, $('#lerr'));
  }

  async function load() {
    showError($('#derr'), '');
    $('#dn').textContent = 'Loading inquiries…';
    const data = await guard(() => rest('inquiries?select=*&order=created_at.desc&limit=500'), $('#derr'));
    if (data) { list = data; draw(); }
  }

  /* ---- Dashboard ---- */
  const fmt = iso => { try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return iso; } };
  const count = s => list.filter(r => r.status === s).length;

  function draw() {
    $('#ds').replaceChildren(...[['Total', list.length], ['New', count('new')], ['Pending', count('pending')], ['Completed', count('completed')]]
      .map(([k, n]) => h('div', { class: 'c' }, h('small', {}, k), h('b', {}, String(n)))));

    const q = $('#dq').value.trim().toLowerCase(), f = $('#df').value;
    const L = list.filter(r => (!f || r.status === f)
      && (!q || [r.name, r.email, r.company, r.project_type].join(' ').toLowerCase().includes(q)));

    $('#dt').replaceChildren(...(L.length ? L.map(row) : [h('tr', {}, h('td', { colspan: 6 }, list.length ? 'No matching inquiries.' : 'No inquiries yet.'))]));
    $('#dn').textContent = `${L.length} ${L.length === 1 ? 'inquiry' : 'inquiries'} shown`;
  }

  function row(r) {
    const sel = h('select', { 'aria-label': `Status for ${r.name}`, 'data-id': r.id },
      STATUS.map(s => h('option', { value: s, selected: s === r.status }, s[0].toUpperCase() + s.slice(1))));
    sel.onchange = () => setStatus(r, sel);
    return h('tr', {},
      h('td', {}, fmt(r.created_at)),
      h('td', {}, r.name, h('span', { class: 'sub' }, r.email)),
      h('td', {}, r.project_type),
      h('td', {}, r.budget),
      h('td', {}, sel),
      h('td', {}, h('button', { type: 'button', class: 'btn g sm', 'aria-label': `View inquiry from ${r.name}`, onclick: () => details(r) }, 'View')));
  }

  async function setStatus(r, sel) {
    const before = r.status, next = sel.value;
    sel.disabled = true;
    const ok = await guard(() => rest('inquiries?id=eq.' + encodeURIComponent(r.id), {
      method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: next })
    }).then(() => true), $('#derr'));
    sel.disabled = false;
    if (ok) {
      r.status = next;
      toast(`Status changed to ${next}.`);
      draw();
      const again = $(`#dt select[data-id="${CSS.escape(r.id)}"]`);
      if (again) again.focus();
    } else sel.value = before;
  }

  /* Details dialog: every value is set as text, never as HTML */
  function details(r) {
    const mail = safeUrl('mailto:' + r.email + '?subject=' + encodeURIComponent('Re: your ' + r.project_type + ' inquiry'));
    const site = r.existing_url ? safeUrl(r.existing_url) : '';
    const sum = h('div', { class: 'sum' });
    rows(sum, [
      ['Received', new Date(r.created_at).toLocaleString()], ['Email', r.email], ['Phone', r.phone || '—'],
      ['Company', r.company || '—'], ['Project type', r.project_type], ['Budget', r.budget],
      ['Timeline', r.flexible_timeline ? 'Flexible' + (r.completion_date ? ` (preferred ${r.completion_date})` : '') : r.completion_date || '—'],
      ['Website', r.existing_url || '—'], ['Status', r.status]
    ]);
    $('#mb').replaceChildren(
      h('h3', { id: 'mt' }, r.name),
      sum,
      h('h4', {}, 'Project description'), h('p', { class: 'pre' }, r.description),
      r.features ? [h('h4', {}, 'Features'), h('p', { class: 'pre' }, r.features)] : null,
      h('p', { class: 'btns mt-20' },
        mail ? h('a', { class: 'btn p sm', href: mail }, 'Reply by email') : null,
        site ? h('a', { class: 'btn g sm', href: site, target: '_blank', rel: 'noopener noreferrer' }, 'Open website') : null));
    $('#md').showModal();
  }

  /* ---- Events ---- */
  $('#v-login').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#lerr'), email = $('#le').value.trim(), pw = $('#lp').value, sb = $('#lsb');
    if (!okE(email)) return showError(err, 'Please enter your email address.', $('#le'));
    if (!pw) return showError(err, 'Please enter your password.', $('#lp'));
    showError(err, '');
    sb.disabled = true; sb.textContent = 'Signing in…';
    try {
      save(await auth('password', { email, password: pw }));
      $('#lp').value = '';
      await enter(true);
    } catch (x) {
      showError(err, x.status === 400 ? 'Wrong email or password.' : 'Could not sign in. Please try again.', $('#lp'));
    } finally {
      sb.disabled = false; sb.textContent = 'Sign in';
    }
  });
  $('#out').onclick = () => signOut();
  $('#dr').onclick = load;
  $('#dq').oninput = draw;
  $('#df').onchange = draw;
  $('#mc').onclick = () => $('#md').close();
  $('#md').addEventListener('click', e => { if (e.target === $('#md')) $('#md').close(); });

  /* ---- Start ---- */
  if (!CFG.supabaseUrl || !CFG.supabaseKey) { show('v-setup', false); return; }
  session = restore();
  if (session) enter(false); else show('v-login', false);
})();
