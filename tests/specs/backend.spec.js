// Phase 4: back-end readiness — nothing real is contacted. Supabase is mocked
// with page.route / a stubbed fetch, and the Vercel function runs locally.
const { test, expect } = require('./helpers');   // isolated from the real Supabase project
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');
const AxeBuilder = require('@axe-core/playwright').default;
const { trackErrors, open, fillInquiry, withConfig } = require('./helpers');

const ROOT = path.resolve(__dirname, '..', '..');
const SB = 'https://demo-project.supabase.co';
const KEY = 'sb_publishable_TESTONLY';

/* Record CSP violations from the moment the page starts */
async function watchCSP(page) {
  await page.addInitScript(() => {
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', e => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
}

// ---------------------------------------------------------------------------
test.describe('Vercel config and security headers', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const csp = vercel.headers.find(h => h.source === '/(.*)').headers.find(x => x.key === 'Content-Security-Policy').value;

  for (const file of ['index.html', '404.html', 'admin/index.html', 'work/portfolio-website.html', 'work/hotel-management-system.html', 'work/quotation-calculator.html']) {
    test(`CSP allows the inline theme script in ${file} (hash matches)`, () => {
      const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
      const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
      expect(inline.length).toBe(1);
      const hash = crypto.createHash('sha256').update(inline[0]).digest('base64');
      expect(csp).toContain(`'sha256-${hash}'`);
      expect(html).not.toMatch(/\sstyle="/);           // inline style attributes would be blocked
      expect(html).not.toMatch(/\son[a-z]+="/);        // so would inline event handlers
    });
  }

  for (const url of ['/', '/missing-page', '/admin', '/work/portfolio-website', '/work/hotel-management-system', '/work/quotation-calculator']) {
    test(`${url} loads under the CSP with no violations or errors`, async ({ page }) => {
      const errors = trackErrors(page);
      await watchCSP(page);
      const res = await page.goto(url);
      expect(res.headers()['content-security-policy']).toBe(csp);
      expect(res.headers()['x-content-type-options']).toBe('nosniff');
      expect(res.headers()['x-frame-options']).toBe('DENY');
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => window.__csp)).toEqual([]);
      // the 404 page itself is reported as a failed resource; nothing else may fail
      expect(errors.filter(e => !(url === '/missing-page' && /status of 404/.test(e)))).toEqual([]);
    });
  }

  test('admin area and API are kept out of search engines', async ({ request }) => {
    const admin = await request.get('/admin');
    expect(admin.headers()['x-robots-tag']).toContain('noindex');
    expect(admin.headers()['cache-control']).toBe('no-store');
    expect(await admin.text()).toContain('<meta name="robots" content="noindex, nofollow">');
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toMatch(/^Disallow: \/admin$/m);
    expect(robots).toMatch(/^Disallow: \/api\/$/m);
  });

  test('.vercelignore keeps tests, migrations and docs off the live site', () => {
    const ignore = fs.readFileSync(path.join(ROOT, '.vercelignore'), 'utf8').split('\n');
    for (const p of ['tests/', 'supabase/', 'docs/']) expect(ignore).toContain(p);
    expect(ignore).not.toContain('api/');
  });
});

// ---------------------------------------------------------------------------
test.describe('Database migration', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261207000000_inquiries.sql'), 'utf8');

  test('columns match what the form sends', async ({ page }) => {
    let sent;
    await withConfig(page, { inquiryEndpoint: '/api/inquiry' });
    await page.route('**/api/inquiry', r => { sent = r.request().postDataJSON(); r.fulfill({ status: 201, json: { ok: true } }); });
    await open(page);
    await fillInquiry(page);
    await page.click('#sb');
    await expect(page.locator('#ok')).toBeVisible();
    for (const col of Object.keys(sent)) expect(sql, `column ${col}`).toMatch(new RegExp(`^\\s+${col}\\s`, 'm'));
  });

  test('row level security: visitors may only insert, admins read and update', () => {
    expect(sql).toMatch(/alter table public\.inquiries\s+enable row level security/);
    expect(sql).toMatch(/for insert\s+to anon, authenticated/);
    expect(sql).toMatch(/for select\s+to authenticated\s+using \(\(select public\.is_admin\(\)\)\)/);
    expect(sql).toMatch(/for update\s+to authenticated\s+using \(\(select public\.is_admin\(\)\)\)/);
    expect(sql).not.toMatch(/for select\s+to anon/);
    expect(sql).toMatch(/revoke all on public\.inquiries\s+from anon, authenticated/);
  });
});

// ---------------------------------------------------------------------------
test.describe('Vercel function api/inquiry.js', () => {
  const handler = require(path.join(ROOT, 'api/inquiry.js'));
  const good = {
    name: 'Test Visitor', email: 'visitor@example.com', phone: '', company: '', project_type: 'Booking System',
    description: 'A booking website for a small guest house.', features: '', existing_url: 'example.com',
    budget: 'Not sure yet', completion_date: null, flexible_timeline: true
  };

  /* Call the handler like Vercel would and collect the response */
  async function call({ method = 'POST', body = good, headers = {}, raw } = {}) {
    const payload = raw !== undefined ? raw : JSON.stringify(body);
    const req = Readable.from([Buffer.from(payload)]);
    Object.assign(req, { method, headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.' + Math.floor(Math.random() * 250), ...headers } });
    const out = { status: 0, headers: {}, body: '' };
    const res = {
      set statusCode(v) { out.status = v; }, get statusCode() { return out.status; },
      setHeader: (k, v) => { out.headers[k.toLowerCase()] = v; },
      end: b => { out.body = b ? JSON.parse(b) : null; }
    };
    await handler(req, res);
    return out;
  }

  let calls, env;
  test.beforeEach(() => {
    calls = [];
    env = { ...process.env };
    handler._hits.clear();
    global.__realFetch = global.__realFetch || global.fetch;
    global.fetch = async (url, opts) => { calls.push({ url, opts }); return new Response(null, { status: 201 }); };
  });
  test.afterEach(() => { process.env = env; global.fetch = global.__realFetch; });

  test('only POST with JSON is accepted', async () => {
    expect((await call({ method: 'GET' })).status).toBe(405);
    expect((await call({ headers: { 'content-type': 'text/plain' } })).status).toBe(415);
    expect((await call({ raw: '{not json' })).status).toBe(400);
    expect((await call({ raw: 'x'.repeat(30000) })).status).toBe(413);
  });

  test('answers 503 until Supabase environment variables are set', async () => {
    delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SECRET_KEY; delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const r = await call();
    expect(r.status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  test('validates every field on the server', async () => {
    const cases = [
      [{ name: 'A' }, 'name'], [{ email: 'nope' }, 'email'], [{ phone: 'abc' }, 'phone'],
      [{ project_type: '' }, 'project_type'], [{ description: 'short' }, 'description'],
      [{ existing_url: 'not a site' }, 'existing_url'], [{ budget: '' }, 'budget'],
      [{ flexible_timeline: false, completion_date: null }, 'completion_date'],
      [{ completion_date: '2020-01-01' }, 'completion_date'], [{ completion_date: '2030-02-31' }, 'completion_date'],
      [{ description: 'x'.repeat(5001) }, 'description']
    ];
    for (const [patch, field] of cases) {
      const r = await call({ body: { ...good, ...patch } });
      expect(r.status, JSON.stringify(patch)).toBe(400);
      expect(r.body.field).toBe(field);
    }
    expect(calls).toHaveLength(0);
  });

  test('inserts only the allowed columns with the secret key from the environment', async () => {
    process.env.SUPABASE_URL = SB + '/';
    process.env.SUPABASE_SECRET_KEY = 'sb_secret_TESTONLY';
    const r = await call({ body: { ...good, status: 'completed', admin_notes: 'x', id: 'abc', extra: 1 } });
    expect(r.status).toBe(201);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(SB + '/rest/v1/inquiries');
    expect(calls[0].opts.headers.apikey).toBe('sb_secret_TESTONLY');
    expect(calls[0].opts.headers.Authorization).toBeUndefined();   // new-style keys are not JWTs
    expect(calls[0].opts.headers.Prefer).toBe('return=minimal');
    const row = JSON.parse(calls[0].opts.body);
    expect(Object.keys(row).sort()).toEqual(['budget', 'company', 'completion_date', 'description', 'email', 'existing_url',
      'features', 'flexible_timeline', 'name', 'phone', 'project_type']);
    expect(row.existing_url).toBe('https://example.com');
    expect(row.phone).toBeNull();
  });

  test('legacy service_role JWT key is also sent as a Bearer token', async () => {
    process.env.SUPABASE_URL = SB;
    delete process.env.SUPABASE_SECRET_KEY;
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'eyJTESTONLY';
    expect((await call()).status).toBe(201);
    expect(calls[0].opts.headers.Authorization).toBe('Bearer eyJTESTONLY');
  });

  test('spam trap, rate limit, allowed origins and Supabase errors', async () => {
    process.env.SUPABASE_URL = SB; process.env.SUPABASE_SECRET_KEY = 'sb_secret_TESTONLY';
    expect((await call({ body: { ...good, hp_field: 'http://spam' } })).status).toBe(200);
    expect(calls).toHaveLength(0);

    const ip = { 'x-forwarded-for': '198.51.100.7' };
    for (let i = 0; i < 5; i++) expect((await call({ headers: ip })).status).toBe(201);
    const limited = await call({ headers: ip });
    expect(limited.status).toBe(429);
    expect(limited.headers['retry-after']).toBe('600');

    process.env.ALLOWED_ORIGINS = 'https://example.com, https://www.example.com';
    expect((await call({ headers: { origin: 'https://evil.test' } })).status).toBe(403);
    expect((await call({ headers: { origin: 'https://www.example.com' } })).status).toBe(201);
    delete process.env.ALLOWED_ORIGINS;

    global.fetch = async () => new Response('{"message":"boom"}', { status: 500 });
    expect((await call()).status).toBe(502);
    global.fetch = async () => { throw new Error('offline'); };
    expect((await call()).status).toBe(502);
  });
});

// ---------------------------------------------------------------------------
test.describe('Shipped Supabase configuration', () => {
  const src = fs.readFileSync(path.join(ROOT, 'assets/js/config.js'), 'utf8');
  const CFG = new Function(src + '; return CFG;')();

  test('config.js points at the project with a publishable key, never a secret one', () => {
    expect(CFG.supabaseUrl).toMatch(/^https:\/\/[a-z0-9]{20}\.supabase\.co$/);
    expect(CFG.supabaseKey).toMatch(/^sb_publishable_[A-Za-z0-9_-]+$/);
    expect(CFG.inquiryEndpoint).toBe('');   // direct mode until the Vercel function is deployed
  });

  test('no secret or service_role key anywhere in the site files', () => {
    const files = [];
    const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
      const f = path.join(d, e.name);
      if (e.isDirectory()) { if (!['node_modules', '.git', 'tests', 'test-results'].includes(e.name)) walk(f); }
      else if (/\.(js|html|json|md|txt|sql|webmanifest)$/.test(e.name)) files.push(f);
    });
    walk(ROOT);
    for (const f of files) {
      const t = fs.readFileSync(f, 'utf8');
      expect(t, f).not.toMatch(/sb_secret_[A-Za-z0-9_-]{8,}/);
      expect(t, f).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./);   // JWT (legacy anon/service_role keys)
    }
  });

  test('the form sends to the configured project with only the publishable key (Supabase mocked)', async ({ page }) => {
    const errors = trackErrors(page);
    await watchCSP(page);
    let req;
    await withConfig(page, { supabaseUrl: CFG.supabaseUrl, supabaseKey: CFG.supabaseKey });
    await page.route(CFG.supabaseUrl + '/rest/v1/inquiries', r => { req = r.request(); r.fulfill({ status: 201, body: '' }); });
    await open(page);
    await fillInquiry(page);
    await page.click('#sb');
    await expect(page.locator('#ok')).toBeVisible();
    expect(req.headers().apikey).toBe(CFG.supabaseKey);
    expect(req.headers().authorization).toBeUndefined();
    expect(await page.evaluate(() => window.__csp)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('admin page with the shipped config shows the sign-in form', async ({ page }) => {
    await withConfig(page, { supabaseUrl: CFG.supabaseUrl, supabaseKey: CFG.supabaseKey });
    await page.goto('/admin');
    await expect(page.locator('#v-login')).toBeVisible();
    await expect(page.locator('#v-setup')).toBeHidden();
  });

  test('tests never reach the real project: unmocked Supabase requests are blocked', async ({ page }) => {
    await withConfig(page, { supabaseUrl: CFG.supabaseUrl, supabaseKey: CFG.supabaseKey });
    const failed = [];
    page.on('requestfailed', r => failed.push(r.url()));
    await open(page);
    await fillInquiry(page);
    await page.click('#sb');
    await expect(page.locator('#err')).toContainText('could not be sent');
    expect(failed.some(u => u.startsWith(CFG.supabaseUrl))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
test.describe('Inquiry form back-end modes', () => {
  test('endpoint mode: the real local /api/inquiry answers 503 and the visitor sees a clear error', async ({ page }) => {
    await withConfig(page, { inquiryEndpoint: '/api/inquiry' });
    await open(page);
    await fillInquiry(page);
    await page.click('#sb');
    await expect(page.locator('#err')).toContainText('could not be sent');
    await expect(page.locator('#ok')).toBeHidden();
    await expect(page.locator('#sb')).toHaveText('Submit Inquiry');
    await expect(page.locator('#sb')).toBeEnabled();
  });

  test('endpoint mode: success shows the thank-you message', async ({ page }) => {
    const errors = trackErrors(page);
    let req;
    await withConfig(page, { inquiryEndpoint: '/api/inquiry' });
    await page.route('**/api/inquiry', r => { req = r.request(); r.fulfill({ status: 201, json: { ok: true } }); });
    await open(page);
    await fillInquiry(page);
    await page.click('#sb');
    await expect(page.locator('#ok')).toBeVisible();
    await expect(page.locator('#ok h3')).toBeFocused();
    expect(req.method()).toBe('POST');
    expect(req.headers()['content-type']).toBe('application/json');
    expect(req.postDataJSON()).toMatchObject({ name: 'Test Visitor', project_type: 'Booking System', flexible_timeline: true, completion_date: null });
    expect(errors).toEqual([]);
  });

  test('direct Supabase mode: publishable key in apikey only, minimal response, allowed by the CSP', async ({ page }) => {
    const errors = trackErrors(page);
    await watchCSP(page);
    let req;
    await withConfig(page, { supabaseUrl: SB, supabaseKey: KEY });
    await page.route(SB + '/rest/v1/inquiries', r => { req = r.request(); r.fulfill({ status: 201, body: '' }); });
    await open(page);
    await fillInquiry(page);
    await page.click('#sb');
    await expect(page.locator('#ok')).toBeVisible();
    const hd = req.headers();
    expect(hd.apikey).toBe(KEY);
    expect(hd.authorization).toBeUndefined();
    expect(hd.prefer).toBe('return=minimal');
    expect(await page.evaluate(() => window.__csp)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('spam trap: a filled hidden field pretends success and sends nothing', async ({ page }) => {
    let sent = false;
    await withConfig(page, { inquiryEndpoint: '/api/inquiry' });
    await page.route('**/api/inquiry', r => { sent = true; r.fulfill({ status: 201, json: {} }); });
    await open(page);
    await expect(page.locator('#hp')).toHaveAttribute('tabindex', '-1');
    expect(await page.locator('.hp').getAttribute('aria-hidden')).toBe('true');
    await page.locator('#hp').fill('http://spam.example', { force: true });
    await fillInquiry(page);
    await page.click('#sb');
    await expect(page.locator('#ok')).toBeVisible();
    expect(sent).toBe(false);
  });

  test('the spam trap is never reached with Tab', async ({ page }) => {
    await open(page);
    await page.focus('#company');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement.id)).not.toBe('hp');
  });
});

// ---------------------------------------------------------------------------
test.describe('Admin dashboard', () => {
  const ADMIN = { id: '11111111-1111-1111-1111-111111111111', email: 'admin@example.com' };
  const ROWS = [
    { id: 'a1', created_at: '2026-12-01T10:00:00Z', name: '<img src=x onerror="window.__xss=1">', email: 'one@example.com', phone: null, company: 'Acme', project_type: 'Business Website', description: 'Line one\nLine two', features: null, existing_url: 'javascript:alert(1)', budget: 'Not sure yet', completion_date: null, flexible_timeline: true, status: 'new' },
    { id: 'a2', created_at: '2026-11-20T10:00:00Z', name: 'Second Client', email: 'two@example.com', phone: '+92 300 0000000', company: null, project_type: 'Booking System', description: 'Booking site for a guest house.', features: 'Calendar', existing_url: 'https://example.com', budget: 'Under PKR 50,000', completion_date: '2027-01-15', flexible_timeline: false, status: 'pending' }
  ];

  /* Mock Supabase Auth + REST. Returns the list of requests it saw. */
  async function mockSupabase(page, { admin = true, password = 'correct-horse', expire = false } = {}) {
    const seen = [];
    await page.route(SB + '/**', async r => {
      const q = r.request(), u = new URL(q.url());
      seen.push({ method: q.method(), path: u.pathname + u.search, headers: q.headers(), body: q.postData() });
      if (u.pathname === '/auth/v1/token') {
        const b = q.postDataJSON();
        if (u.searchParams.get('grant_type') === 'password' && b.password !== password) return r.fulfill({ status: 400, json: { error: 'invalid_grant', error_description: 'Invalid login credentials' } });
        return r.fulfill({ json: { access_token: 'token-1', refresh_token: 'refresh-1', expires_in: 3600, user: ADMIN } });
      }
      if (u.pathname === '/auth/v1/logout') return r.fulfill({ status: 204, body: '' });
      if (q.headers().authorization !== 'Bearer token-1') return r.fulfill({ status: 401, json: {} });
      if (u.pathname === '/rest/v1/admin_users') return r.fulfill({ json: admin ? [{ user_id: ADMIN.id }] : [] });
      if (u.pathname === '/rest/v1/inquiries' && q.method() === 'GET') return expire ? r.fulfill({ status: 401, json: {} }) : r.fulfill({ json: ROWS });
      if (u.pathname === '/rest/v1/inquiries' && q.method() === 'PATCH') return r.fulfill({ status: 204, body: '' });
      return r.fulfill({ status: 404, json: {} });
    });
    return seen;
  }

  async function signIn(page, password = 'correct-horse') {
    await page.fill('#le', ADMIN.email);
    await page.fill('#lp', password);
    await page.click('#lsb');
  }

  test('without Supabase settings it shows the setup message and makes no requests', async ({ page }) => {
    const errors = trackErrors(page);
    const reqs = [];
    page.on('request', r => { if (!r.url().startsWith('http://localhost') && !/fonts\./.test(r.url())) reqs.push(r.url()); });
    await page.goto('/admin');
    await expect(page.locator('#v-setup')).toBeVisible();
    await expect(page.locator('#v-login')).toBeHidden();
    await expect(page.locator('#v-dash')).toBeHidden();
    expect(reqs).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('wrong password shows an error on the password field', async ({ page }) => {
    await withConfig(page, { supabaseUrl: SB, supabaseKey: KEY });
    await mockSupabase(page);
    await page.goto('/admin');
    await page.click('#lsb');
    await expect(page.locator('#lerr')).toHaveText('Please enter your email address.');
    await signIn(page, 'wrong');
    await expect(page.locator('#lerr')).toHaveText('Wrong email or password.');
    await expect(page.locator('#lp')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#v-dash')).toBeHidden();
  });

  test('signed-in account that is not an admin sees "No admin access"', async ({ page }) => {
    await withConfig(page, { supabaseUrl: SB, supabaseKey: KEY });
    const seen = await mockSupabase(page, { admin: false });
    await page.goto('/admin');
    await signIn(page);
    await expect(page.locator('#v-denied')).toBeVisible();
    await expect(page.locator('#v-denied h2')).toBeFocused();
    expect(seen.some(s => s.path.startsWith('/rest/v1/inquiries'))).toBe(false);
  });

  test('admin sees inquiries as text, can filter, view details and change status', async ({ page }) => {
    const errors = trackErrors(page);
    await watchCSP(page);
    await withConfig(page, { supabaseUrl: SB, supabaseKey: KEY });
    const seen = await mockSupabase(page);
    await page.goto('/admin');
    await signIn(page);
    await expect(page.locator('#v-dash')).toBeVisible();
    await expect(page.locator('#who')).toHaveText(ADMIN.email);
    await expect(page.locator('#dt tr')).toHaveCount(2);
    await expect(page.locator('#ds')).toContainText('Total2');
    await expect(page.locator('#dn')).toHaveText('2 inquiries shown');

    // data is rendered as text, never as HTML
    await expect(page.locator('#dt tr').first()).toContainText('<img src=x onerror="window.__xss=1">');
    expect(await page.locator('#dt img').count()).toBe(0);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();

    // filters
    await page.fill('#dq', 'second');
    await expect(page.locator('#dt tr')).toHaveCount(1);
    await page.fill('#dq', '');
    await page.selectOption('#df', 'pending');
    await expect(page.locator('#dt tr')).toHaveCount(1);
    await expect(page.locator('#dt tr')).toContainText('Second Client');
    await page.selectOption('#df', '');

    // details: unsafe website link is dropped, safe one kept
    await page.getByRole('button', { name: 'View inquiry from Second Client' }).click();
    await expect(page.locator('#md')).toBeVisible();
    await expect(page.locator('#mt')).toHaveText('Second Client');
    await expect(page.locator('#md a', { hasText: 'Open website' })).toHaveAttribute('href', 'https://example.com/');
    await expect(page.locator('#md a', { hasText: 'Reply by email' })).toHaveAttribute('href', /^mailto:two@example\.com\?subject=/);
    await page.click('#mc');
    await page.locator('#dt button').first().click();
    await expect(page.locator('#md a', { hasText: 'Open website' })).toHaveCount(0);
    await expect(page.locator('#md .pre')).toHaveText('Line one\nLine two');
    await page.keyboard.press('Escape');

    // status change sends a PATCH for that row only
    await page.locator('#dt select[data-id="a1"]').selectOption('completed');
    await expect(page.locator('#toast')).toHaveText('Status changed to completed.');
    const patch = seen.find(s => s.method === 'PATCH');
    expect(patch.path).toBe('/rest/v1/inquiries?id=eq.a1');
    expect(JSON.parse(patch.body)).toEqual({ status: 'completed' });
    expect(patch.headers.authorization).toBe('Bearer token-1');
    expect(patch.headers.apikey).toBe(KEY);
    await expect(page.locator('#ds')).toContainText('Completed1');

    // every REST call is made as the signed-in user
    for (const s of seen.filter(x => x.path.startsWith('/rest/'))) expect(s.headers.authorization).toBe('Bearer token-1');

    // the session survives a reload in the same tab, then sign out clears it
    await page.reload();
    await expect(page.locator('#v-dash')).toBeVisible();
    await page.click('#out');
    await expect(page.locator('#v-login')).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem('admin-session'))).toBeNull();
    expect(seen.some(s => s.path === '/auth/v1/logout')).toBe(true);

    expect(await page.evaluate(() => window.__csp)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('an expired session returns to the sign-in form with a message', async ({ page }) => {
    await withConfig(page, { supabaseUrl: SB, supabaseKey: KEY });
    await mockSupabase(page, { expire: true });
    await page.goto('/admin');
    await signIn(page);
    await expect(page.locator('#v-login')).toBeVisible();
    await expect(page.locator('#lerr')).toHaveText('Your session has expired. Please sign in again.');
  });

  for (const theme of ['dark', 'light']) {
    test(`axe: admin sign-in and dashboard (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await withConfig(page, { supabaseUrl: SB, supabaseKey: KEY });
      await mockSupabase(page);
      await page.goto('/admin');
      await page.evaluate(() => document.fonts.ready);
      const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
      let r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(', ')}`)).toEqual([]);
      await signIn(page);
      await expect(page.locator('#dt tr')).toHaveCount(2);
      r = await new AxeBuilder({ page }).withTags(tags).analyze();
      expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(', ')}`)).toEqual([]);
    });
  }

  for (const w of [320, 768, 1280]) {
    test(`admin dashboard fits at ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 800 });
      await withConfig(page, { supabaseUrl: SB, supabaseKey: KEY });
      await mockSupabase(page);
      await page.goto('/admin');
      await signIn(page);
      await expect(page.locator('#dt tr')).toHaveCount(2);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sw).toBeLessThanOrEqual(0);
    });
  }
});
