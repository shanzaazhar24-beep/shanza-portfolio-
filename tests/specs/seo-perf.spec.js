// SEO and performance checks for the static site.
const { test, expect } = require('./helpers');   // isolated from the real Supabase project
const { trackErrors } = require('./helpers');

test.describe('SEO', () => {
  test('title, description and one h1', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Shanza | Full-Stack Web Developer');
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(desc.length).toBeGreaterThan(70);
    expect(desc.length).toBeLessThanOrEqual(160);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('social preview tags point to files that exist', async ({ page, request }) => {
    await page.goto('/');
    const meta = async sel => page.locator(sel).getAttribute('content');
    for (const sel of ['meta[property="og:title"]', 'meta[property="og:description"]', 'meta[property="og:type"]',
      'meta[property="og:site_name"]', 'meta[property="og:image:alt"]', 'meta[name="twitter:card"]',
      'meta[name="twitter:title"]', 'meta[name="twitter:description"]']) {
      expect(await meta(sel), sel).toBeTruthy();
    }
    expect(await meta('meta[name="twitter:card"]')).toBe('summary_large_image');
    for (const sel of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const res = await request.get('/' + (await meta(sel)));
      expect(res.status(), sel).toBe(200);
      expect(res.headers()['content-type']).toContain('image/png');
    }
    // og:image is 1200×630
    const size = await page.evaluate(() => new Promise(r => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight]); i.src = 'assets/img/og-image.png'; }));
    expect(size).toEqual([1200, 630]);
  });

  test('icons and web manifest load', async ({ page, request }) => {
    await page.goto('/');
    for (const sel of ['link[rel="icon"]', 'link[rel="apple-touch-icon"]', 'link[rel="manifest"]']) {
      const href = await page.locator(sel).getAttribute('href');
      expect((await request.get('/' + href)).status(), sel).toBe(200);
    }
    const manifest = await (await request.get('/site.webmanifest')).json();
    expect(manifest.name).toBe('Shanza | Full-Stack Web Developer');
    for (const icon of manifest.icons) expect((await request.get('/' + icon.src)).status(), icon.src).toBe(200);
  });

  test('structured data is valid JSON-LD describing the person', async ({ page }) => {
    await page.goto('/');
    const json = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(json['@context']).toBe('https://schema.org');
    expect(json['@type']).toBe('Person');
    expect(json.name).toBe('Shanza');
    expect(json.jobTitle).toBe('Full-Stack Web Developer');
  });

  test('robots.txt allows crawling; unknown pages get the 404 page with noindex', async ({ page, request }) => {
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toMatch(/User-agent: \*\s+Allow: \//);
    const res = await page.goto('/no-such-page');
    expect(res.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Page not found');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('a.btn.p')).toHaveAttribute('href', '/');
  });

  test('without JavaScript, static content is visible (not stuck invisible)', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/');
    for (const id of ['about', 'contact', 'start']) {
      expect(await page.locator('#' + id).evaluate(e => getComputedStyle(e).opacity), id).toBe('1');
    }
    await expect(page.locator('#about h2')).toBeVisible();
    await expect(page.locator('.nojs')).toBeVisible();
    await ctx.close();
  });
});

test.describe('Performance', () => {
  test('no inline style attributes in the HTML (strict CSP ready)', async ({ request }) => {
    for (const url of ['/', '/404.html']) {
      const html = (await (await request.get(url)).text()).replace(/<!--[\s\S]*?-->/g, '');
      expect(html.match(/\sstyle="/g), url).toBeNull();
    }
  });

  test('scripts never block rendering; fonts connect early', async ({ page }) => {
    await page.goto('/');
    const blocking = await page.locator('script[src]:not([defer]):not([async])').count();
    expect(blocking).toBe(0);
    await expect(page.locator('link[rel="preconnect"][href="https://fonts.gstatic.com"]')).toHaveAttribute('crossorigin', '');
  });

  test('first-party page weight stays small (< 150 KB uncompressed, excluding the share image)', async ({ page }) => {
    const sizes = [];
    page.on('response', async r => {
      if (r.url().startsWith('http://localhost') && r.request().resourceType() !== 'image') {
        try { sizes.push((await r.body()).length); } catch (e) {}
      }
    });
    const errors = trackErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    const total = sizes.reduce((a, b) => a + b, 0);
    expect(total).toBeLessThan(150 * 1024);
    expect(errors).toEqual([]);
  });

  test('page is interactive quickly on a local server (DOMContentLoaded < 1.5 s)', async ({ page }) => {
    await page.goto('/');
    const dcl = await page.evaluate(() => performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd);
    expect(dcl).toBeLessThan(1500);
  });
});
