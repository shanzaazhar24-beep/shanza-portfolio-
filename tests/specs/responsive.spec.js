// Device matrix: every width × both themes. In each, walk through the interactive
// states and check for horizontal overflow, console errors and the right layout.
const { test, expect } = require('./helpers');   // isolated from the real Supabase project
const { trackErrors, open, expectNoOverflow, fillInquiry } = require('./helpers');

const WIDTHS = [
  ['mobile', 320], ['mobile', 375], ['mobile', 390],
  ['tablet', 768], ['tablet', 860], ['tablet', 1024],
  ['desktop', 1280], ['desktop', 1440]
];

for (const theme of ['dark', 'light']) {
  for (const [device, width] of WIDTHS) {
    test(`${device} ${width}px, ${theme} mode`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.setViewportSize({ width, height: device === 'mobile' ? 740 : 900 });
      await page.emulateMedia({ colorScheme: theme });
      await open(page);

      /* Theme follows the device, design tokens unchanged (Ocean Blue, Teal, Navy) */
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const tokens = await page.evaluate(() => {
        const cs = getComputedStyle(document.documentElement);
        return ['--p', '--a', '--bg', '--text'].map(v => cs.getPropertyValue(v).trim());
      });
      expect(tokens).toEqual(theme === 'dark'
        ? ['#0EA5E9', '#14B8A6', '#0F172A', '#F1F5F9']
        : ['#0EA5E9', '#14B8A6', '#F8FAFC', '#0F172A']);

      /* Navigation layout for this width */
      if (width <= 860) {
        await expect(page.locator('#burger')).toBeVisible();
        await expect(page.locator('#menu')).toBeHidden();
        // phones use the bottom bar instead; tablets keep the header button
        if (width <= 520) await expect(page.locator('.hire')).toBeHidden();
        else await expect(page.locator('.hire')).toBeVisible();
      } else {
        await expect(page.locator('#burger')).toBeHidden();
        await expect(page.locator('#menu')).toBeVisible();
        await expect(page.locator('.hire')).toBeVisible();
      }
      await expectNoOverflow(page, 'initial');

      if (width <= 860) {
        await page.click('#burger');
        await expect(page.locator('#menu')).toBeVisible();
        await expectNoOverflow(page, 'menu open');
        await page.keyboard.press('Escape');
        await expect(page.locator('#menu')).toBeHidden();
      }

      /* FAQ all open */
      await page.locator('#fq details').evaluateAll(ds => ds.forEach(d => { d.open = true; }));
      await expectNoOverflow(page, 'FAQ open');

      /* Project dialog */
      await page.locator('#pj [data-i]').first().click();
      const box = await page.locator('#md').boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      await page.click('#mc');

      /* Inquiry form: one Next button only on step 1, then every step to review */
      await expect(page.locator('#pf .nav2 .btn:visible')).toHaveCount(1);
      await page.click('#nx');   // validation error visible
      await expectNoOverflow(page, 'inquiry error');
      await fillInquiry(page);
      await expect(page.locator('#pf .nav2 .btn:visible')).toHaveCount(2);   // Previous + Submit
      await expectNoOverflow(page, 'inquiry review');
      await page.click('#sb');   // "not connected" message with the email fallback link
      await expect(page.locator('#err a[href^="mailto:"]')).toBeVisible();
      await expectNoOverflow(page, 'inquiry fallback message');

      /* Demo 1: review + done */
      await page.fill('#a1n', 'Demo User');
      await page.fill('#a1e', 'demo@example.com');
      await page.click('#a1x');
      await page.selectOption('#a1s', 'Booking System');
      await page.click('#a1x');
      await page.fill('#a1r', 'Requirements for the demo');
      await page.click('#a1x');
      await expectNoOverflow(page, 'demo form review');
      await page.click('#a1c');
      await expectNoOverflow(page, 'demo form done');

      /* Demo 2: quote with every extra */
      await page.click('#dt [data-t="1"]');
      await page.locator('#qx input').evaluateAll(cs => cs.forEach(c => { c.checked = true; }));
      await page.locator('#qp').dispatchEvent('input');
      await expectNoOverflow(page, 'quote');

      /* Demo 3: booking summary */
      await page.click('#dt [data-t="2"]');
      const d = new Date(), iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
      const inDate = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3), outDate = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 5);
      await page.fill('#bi', iso(inDate));
      await page.fill('#bo', iso(outDate));
      await page.selectOption('#br', 'Deluxe Room');
      await page.fill('#bn', 'Demo Guest');
      await page.fill('#be', 'guest@example.com');
      await page.click('#bk1');
      await expect(page.locator('#bsum')).toBeVisible();
      await expectNoOverflow(page, 'booking summary');

      /* Demo 4: dashboard (the table scrolls inside its own box on small screens) */
      await page.click('#dt [data-t="3"]');
      await expectNoOverflow(page, 'dashboard');
      const tbl = await page.locator('.tbl').boundingBox();
      expect(tbl.x + tbl.width).toBeLessThanOrEqual(width);

      expect(errors).toEqual([]);
    });
  }
}
