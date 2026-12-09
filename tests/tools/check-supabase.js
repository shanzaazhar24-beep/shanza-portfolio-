/* Read-only health check of the live Supabase project in assets/js/config.js.
   Run from the tests folder:  npm run check:supabase
   Uses only the publishable key, exactly like a visitor's browser. It never
   creates, changes or deletes data: insert permission is checked with an
   inquiry the database must reject (description too short).
   Exit code 1 if any check fails. */
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'js', 'config.js'), 'utf8');
const CFG = new Function(src + '; return CFG;')();
const URL_ = (CFG.supabaseUrl || '').replace(/\/+$/, '');
const KEY = CFG.supabaseKey || '';

let failed = 0;
const say = (ok, label, detail = '') => {
  if (ok === false) failed++;
  console.log(`${ok === true ? 'PASS' : ok === false ? 'FAIL' : 'WARN'}  ${label}${detail ? '  — ' + detail : ''}`);
};

async function call(method, p, body, extra = {}) {
  const r = await fetch(URL_ + p, {
    method,
    headers: { apikey: KEY, 'Content-Type': 'application/json', ...extra },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch (e) {}
  return { status: r.status, json, text };
}

(async () => {
  if (!URL_ || !KEY) { console.log('config.js has no supabaseUrl/supabaseKey — nothing to check.'); process.exit(1); }
  if (!KEY.startsWith('sb_publishable_')) say(false, 'config.js key is a publishable key', 'expected sb_publishable_…');
  else say(true, 'config.js key is a publishable key');
  console.log(`Project: ${URL_}\n`);

  const bad = { name: 'Health check', email: 'check@example.com', project_type: 'Other', description: 'short', budget: 'Not sure yet', flexible_timeline: true };

  const s = await call('GET', '/auth/v1/settings');
  say(s.status === 200, 'Auth service reachable with the publishable key', `HTTP ${s.status}`);
  if (s.json) say(s.json.disable_signup ? true : null, 'Public sign-ups disabled',
    s.json.disable_signup ? '' : 'still ON — turn off in Authentication → Sign In / Providers (non-admins still see nothing)');

  const read = await call('GET', '/rest/v1/inquiries?select=id&limit=1');
  say(read.json && read.json.code === '42501', 'Visitors cannot read inquiries', `HTTP ${read.status} ${read.json && read.json.code}`);

  const adm = await call('GET', '/rest/v1/admin_users?select=user_id&limit=1');
  say(adm.json && adm.json.code === '42501', 'Visitors cannot read the admin list', `HTTP ${adm.status} ${adm.json && adm.json.code}`);

  const isAdmin = await call('POST', '/rest/v1/rpc/is_admin', {});
  say(isAdmin.status === 200 && isAdmin.text.trim() === 'false', 'is_admin() exists and is false for visitors', `HTTP ${isAdmin.status} ${isAdmin.text.trim()}`);

  const ins = await call('POST', '/rest/v1/inquiries', bad, { Prefer: 'return=minimal' });
  say(ins.json && ins.json.code === '23514', 'Visitors may add inquiries (probe rejected by a check constraint, nothing saved)', `HTTP ${ins.status} ${ins.json && ins.json.code}`);

  const st = await call('POST', '/rest/v1/inquiries', { ...bad, status: 'completed' }, { Prefer: 'return=minimal' });
  say(st.json && st.json.code === '42501', 'Visitors cannot set the status', `HTTP ${st.status} ${st.json && st.json.code}`);

  const notes = await call('POST', '/rest/v1/inquiries', { ...bad, admin_notes: 'x' }, { Prefer: 'return=minimal' });
  say(notes.json && notes.json.code === '42501', 'Visitors cannot set admin notes', `HTTP ${notes.status} ${notes.json && notes.json.code}`);

  const none = '?id=eq.00000000-0000-0000-0000-000000000000';
  const up = await call('PATCH', '/rest/v1/inquiries' + none, { status: 'completed' });
  say(up.json && up.json.code === '42501', 'Visitors cannot update inquiries', `HTTP ${up.status} ${up.json && up.json.code}`);
  const del = await call('DELETE', '/rest/v1/inquiries' + none);
  say(del.json && del.json.code === '42501', 'Visitors cannot delete inquiries', `HTTP ${del.status} ${del.json && del.json.code}`);

  const login = await call('POST', '/auth/v1/token?grant_type=password', { email: 'no-such-user@example.invalid', password: 'not-a-real-password' });
  say(login.status === 400, 'Sign-in endpoint answers (unknown account refused)', `HTTP ${login.status} ${login.json && (login.json.error_code || login.json.error)}`);

  console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('Could not reach Supabase:', e.message); process.exit(1); });
