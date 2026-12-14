// Case-study pages (work/*.html): load cleanly, are accessible in both themes,
// fit every screen, and link back to the portfolio.
const { test, expect, open, trackErrors, expectNoOverflow, addCSS } = require('./helpers');
const AxeBuilder = require('@axe-core/playwright').default;

const PAGES = ['/work/portfolio-website', '/work/hotel-management-system', '/work/quotation-calculator'];
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const url of PAGES) {
  test.describe(url, () => {
    test('loads with one h1, a canonical URL and working links', async ({ page, request }) => {
      const errors = trackErrors(page);
      await open(page, url);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://shanza-portfolio-seven.vercel.app' + url);
      await expect(page.locator('#yr')).toHaveText(String(new Date().getFullYear()));
      // every link on the page lands on a page or file that exists
      const hrefs = await page.locator('a[href]').evaluateAll(as => [...new Set(as.map(a => a.href))]);
      for (const href of hrefs) {
        const u = new URL(href);
        if (u.origin !== new URL(page.url()).origin) continue;
        expect((await request.get(u.pathname)).status(), href).toBe(200);
      }
      expect(errors).toEqual([]);
    });

    test('images have alt text and dimensions, and load', async ({ page }) => {
      await open(page, url);
      const imgs = page.locator('main img');
      for (let i = 0; i < await imgs.count(); i++) {
        const img = imgs.nth(i);
        await img.scrollIntoViewIfNeeded();
        await expect(img).toHaveAttribute('alt', /\w{3}/);
        await expect(img).toHaveAttribute('width', /^\d+$/);
        await expect(img).toHaveAttribute('height', /^\d+$/);
        await expect.poll(() => img.evaluate(e => e.complete && e.naturalWidth)).toBeGreaterThan(0);
      }
    });

    for (const theme of ['dark', 'light']) {
      test(`axe: ${theme}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: theme });
        await open(page, url);
        await addCSS(page, '*{transition:none!important;animation:none!important}');
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`)).toEqual([]);
      });
    }

    test('fits 320, 390 and 1440 wide screens', async ({ page }) => {
      for (const width of [320, 390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await open(page, url);
        await expectNoOverflow(page, `${url} at ${width}`);
      }
    });
  });
}

test('theme button works on a case-study page and is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, PAGES[0]);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.click('#theme');
  await page.click('#theme-light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await open(page, '/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('each case study links to the next and back to the portfolio', async ({ page }) => {
  for (const [i, url] of PAGES.entries()) {
    await open(page, url);
    const next = page.locator('.cs-cta a.btn.g');
    await expect(next).toHaveAttribute('href', PAGES[(i + 1) % PAGES.length].split('/').pop());
    await expect(page.locator('footer a.fl-home')).toHaveAttribute('href', '../');
  }
});
