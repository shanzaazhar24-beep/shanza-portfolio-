/* Captures the screenshots used on the portfolio case-study page
   (assets/img/work/*.jpg) from the site itself.
   Run from the tests folder with the test server running (node server.js):
     npm run shots
   The admin dashboard is shown signed in to a mocked Supabase with fictional
   sample inquiries, so no real account, key or data is used. CSP is bypassed
   only so the tool can switch off animations before each capture. */
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173';
const OUT = path.resolve(__dirname, '..', '..', 'assets', 'img', 'work');
const CONFIG_SRC = fs.readFileSync(path.resolve(__dirname, '..', '..', 'assets', 'js', 'config.js'), 'utf8');
const SB = 'https://demo-project.supabase.co';
const config = values => CONFIG_SRC.replace(/};\s*$/, '};\nObject.assign(CFG, ' + JSON.stringify(values) + ');\n');

const ADMIN = { id: '11111111-1111-1111-1111-111111111111', email: 'admin@example.com' };
const day = n => new Date(Date.UTC(2026, 10, 30 - n, 9)).toISOString();
const ROWS = [   // fictional sample inquiries
  ['Sample Guest House', 'Booking System', 'Under PKR 50,000', 'new'],
  ['Demo Bakery', 'Business Website', 'PKR 50,000 – 100,000', 'new'],
  ['Example Clinic', 'Business Website', 'Not sure yet', 'pending'],
  ['Test Shop', 'E-commerce Store', 'PKR 100,000 – 200,000', 'pending'],
  ['Sample Tutors', 'Management System', 'Not sure yet', 'completed'],
  ['Demo Studio', 'WordPress Website', 'Under PKR 50,000', 'completed']
].map(([name, type, budget, status], i) => ({
  id: 'r' + i, created_at: day(i * 3), name, email: `hello${i}@example.com`, phone: null, company: null,
  project_type: type, description: 'Fictional sample inquiry.', features: null, existing_url: null,
  budget, completion_date: null, flexible_timeline: true, status
}));

async function offline(page, values = {}) {
  const body = config({ inquiryEndpoint: '', supabaseUrl: '', supabaseKey: '', ...values });
  await page.route('**/assets/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body }));
}

async function mockSupabase(page) {
  await page.route(SB + '/**', r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/auth/v1/token') return r.fulfill({ json: { access_token: 't', refresh_token: 'r', expires_in: 3600, user: ADMIN } });
    if (u.pathname === '/rest/v1/admin_users') return r.fulfill({ json: [{ user_id: ADMIN.id }] });
    if (u.pathname === '/rest/v1/inquiries') return r.fulfill({ json: ROWS });
    return r.fulfill({ status: 404, json: {} });
  });
}

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}.rv-wait{opacity:1!important;transform:none!important}' });
  await page.waitForTimeout(200);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const shot = async (opts, url, file, prep) => {
    const ctx = await browser.newContext({ colorScheme: 'dark', reducedMotion: 'reduce', bypassCSP: true, ...opts });
    const page = await ctx.newPage();
    await page.addInitScript(() => { try { localStorage.setItem('theme', 'dark'); } catch (e) {} });
    await offline(page, prep ? { supabaseUrl: SB, supabaseKey: 'sb_publishable_SAMPLE' } : {});
    if (prep) await mockSupabase(page);
    await page.goto(BASE + url);
    if (prep) await prep(page);
    await settle(page);
    await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 80 });
    await ctx.close();
    console.log('wrote assets/img/work/' + file);
  };

  await shot({ viewport: { width: 1280, height: 800 } }, '/', 'portfolio-home.jpg');
  await shot({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, '/', 'portfolio-phone.jpg');
  await shot({ viewport: { width: 1280, height: 800 } }, '/admin', 'portfolio-admin.jpg', async page => {
    await page.fill('#le', ADMIN.email);
    await page.fill('#lp', 'sample-password');
    await page.click('#lsb');
    await page.locator('#v-dash').waitFor();
    await page.locator('#dt tr').first().waitFor();
  });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
