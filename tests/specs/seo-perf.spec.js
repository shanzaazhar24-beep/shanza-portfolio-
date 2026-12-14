// SEO and performance checks for the static site.
const { test, expect } = require('./helpers');   // isolated from the real Supabase project
const { trackErrors } = require('./helpers');
const SITE = 'https://shanza-portfolio-seven.vercel.app';   // live address used in canonical and share tags

test.describe('SEO', () => {
  test('title, description and one h1', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Shanza | Freelance Full-Stack Developer — Websites, Booking & Management Systems');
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
    // absolute addresses on the live site (share previews need them), served from this folder
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', SITE + '/');
    expect(await meta('meta[property="og:url"]')).toBe(SITE + '/');
    for (const sel of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
      const url = await meta(sel);
      expect(url, sel).toBe(SITE + '/assets/img/og-image.png');
      const res = await request.get(new URL(url).pathname);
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

  test('structured data is valid JSON-LD describing the person and the site', async ({ page }) => {
    await page.goto('/');
    const json = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(json['@context']).toBe('https://schema.org');
    const person = json['@graph'].find(x => x['@type'] === 'Person');
    const site = json['@graph'].find(x => x['@type'] === 'WebSite');
    expect(person.name).toBe('Shanza');
    expect(person.jobTitle).toBe('Full-Stack Web Developer');
    expect(person.url).toBe(SITE + '/');
    expect(site.url).toBe(SITE + '/');
    expect(site.author['@id']).toBe(person['@id']);
  });

  test('sitemap lists the home page and the case studies, and robots.txt points to it', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    expect(locs).toEqual([SITE + '/', SITE + '/work/portfolio-website', SITE + '/work/hotel-management-system', SITE + '/work/quotation-calculator']);
    for (const loc of locs) expect((await request.get(new URL(loc).pathname)).status(), loc).toBe(200);
    expect(xml).not.toContain('/admin');
    expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap: ' + SITE + '/sitemap.xml');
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

  test('scripts never block rendering; the self-hosted font is preloaded', async ({ page }) => {
    await page.goto('/');
    const blocking = await page.locator('script[src]:not([defer]):not([async])').count();
    expect(blocking).toBe(0);
    const preload = page.locator('link[rel="preload"][as="font"]');
    await expect(preload).toHaveAttribute('href', 'assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2');
    await expect(preload).toHaveAttribute('crossorigin', '');
  });

  // Phase 2.1: fonts come from the site itself (no third-party requests, works under a strict CSP)
  for (const url of ['/', '/missing-page', '/admin']) {
    test(`${url} uses the self-hosted Plus Jakarta Sans and contacts no font service`, async ({ page }) => {
      const external = [];
      page.on('request', r => { if (!r.url().startsWith('http://localhost')) external.push(r.url()); });
      const fontFiles = [];
      page.on('response', r => { if (r.request().resourceType() === 'font') fontFiles.push([r.url().replace(/^http:\/\/[^/]+/, ''), r.status()]); });
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.fonts.check('700 16px "Plus Jakarta Sans"'))).toBe(true);
      expect(await page.evaluate(() => [...document.fonts].some(f => f.family.replace(/"/g, '') === 'Plus Jakarta Sans' && f.status === 'loaded'))).toBe(true);
      expect(fontFiles).toContainEqual(['/assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2', 200]);
      expect(external.filter(u => /font/i.test(u))).toEqual([]);
      expect(await page.locator('link[href*="fonts.googleapis"], link[href*="fonts.gstatic"]').count()).toBe(0);
    });
  }

  test('font licence ships with the font files', async ({ request }) => {
    const licence = await (await request.get('/assets/fonts/OFL.txt')).text();
    expect(licence).toContain('SIL Open Font License, Version 1.1');
    expect(licence).toContain('Plus Jakarta Sans');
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
