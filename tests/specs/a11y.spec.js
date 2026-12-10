// Accessibility: automated WCAG 2.2 AA scans (axe-core) in many UI states,
// plus keyboard and screen-reader behaviour that scanners can't check.
const { test, expect } = require('./helpers');   // isolated from the real Supabase project
const AxeBuilder = require('@axe-core/playwright').default;
const { addCSS, open, fillInquiry } = require('./helpers');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function scan(page, label) {
  // finish reveal animations and transitions so colours are final
  await addCSS(page, '*{transition:none!important;animation:none!important}');
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const found = r.violations.map(v => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
  expect(found, `axe violations — ${label}`).toEqual([]);
}

/* ---------------------------------------------------------------------------
   axe scans: 2 widths × 2 themes × several interactive states
   --------------------------------------------------------------------------- */
for (const theme of ['dark', 'light']) {
  for (const [name, width] of [['desktop', 1280], ['mobile', 375]]) {
    test(`axe: ${name} ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: theme });
      await open(page);
      await scan(page, 'initial');

      // validation errors visible + review step
      await page.click('#nx');
      await page.click('#a1x');
      await scan(page, 'form errors');
      await fillInquiry(page);
      await page.click('#sb');   // "not connected" message with email link
      await scan(page, 'inquiry review + fallback message');

      for (const t of ['1', '2', '3']) {
        await page.click(`#dt [data-t="${t}"]`);
        if (t === '2') await page.click('#bk1');
        await scan(page, `demo tab ${t}`);
      }

      if (width <= 860) {
        await page.click('#burger');
        await scan(page, 'mobile menu open');
        await page.keyboard.press('Escape');
      }

      await page.locator('#pj [data-i]').first().click();
      await scan(page, 'project dialog');
    });
  }
}

test('axe: 404 page', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');
  await scan(page, '404');
});

/* ---------------------------------------------------------------------------
   Keyboard and screen-reader behaviour
   --------------------------------------------------------------------------- */
test('skip link is the first Tab stop and moves focus to the main content', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Tab');
  const skip = page.locator('a.skip');
  await expect(skip).toBeFocused();
  const box = await skip.boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(0);   // visible on screen when focused
  await page.keyboard.press('Enter');
  await expect(page.locator('main#main')).toBeFocused();
});

test('demo tabs follow the ARIA tabs pattern with arrow keys', async ({ page }) => {
  await open(page);
  const tab = i => page.locator(`#tab-${i}`);
  await expect(tab(0)).toHaveAttribute('aria-controls', 'panel-0');
  await expect(page.locator('#panel-0')).toHaveAttribute('role', 'tabpanel');
  await expect(tab(1)).toHaveAttribute('tabindex', '-1');
  await tab(0).focus();
  await page.keyboard.press('ArrowRight');
  await expect(tab(1)).toBeFocused();
  await expect(tab(1)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel-1')).toBeVisible();
  await page.keyboard.press('End');
  await expect(tab(3)).toBeFocused();
  await page.keyboard.press('ArrowRight');   // wraps around
  await expect(tab(0)).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(tab(3)).toHaveAttribute('aria-selected', 'true');
  await expect(tab(0)).toHaveAttribute('tabindex', '-1');
});

test('project filters expose their pressed state and announce the result count', async ({ page }) => {
  await open(page);
  await expect(page.locator('#fl button').first()).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#fl button', { hasText: 'E-commerce' }).click();
  await expect(page.locator('#fl button', { hasText: 'E-commerce' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#fl button').first()).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#pjn')).toHaveText('Showing 2 projects');
});

test('form errors mark the field invalid, link the message and move focus to it', async ({ page }) => {
  await open(page);
  await page.fill('#name', 'Test Visitor');
  await page.click('#nx');
  const email = page.locator('#email');
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAttribute('aria-describedby', 'err');
  await expect(email).toBeFocused();
  await email.fill('visitor@example.com');
  await page.click('#nx');
  await expect(email).not.toHaveAttribute('aria-invalid', 'true');
  // the new step's heading receives focus and says which step of how many
  const legend = page.locator('#pf fieldset').nth(1).locator('legend');
  await expect(legend).toBeFocused();
  await expect(legend).toContainText('Step 2 of 5');
});

test('required fields are exposed as required', async ({ page }) => {
  await open(page);
  for (const id of ['name', 'email', 'desc', 'budget', 'a1n', 'a1e', 'a1s', 'a1r', 'bi', 'bo', 'br', 'bn', 'be']) {
    await expect(page.locator('#' + id)).toHaveAttribute('required', '');
  }
  await expect(page.locator('#types')).toHaveAttribute('aria-required', 'true');
});

test('theme switch: the button names the current choice and opens System / Light / Dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page);
  const btn = page.locator('#theme');
  await expect(btn).toHaveAttribute('aria-label', 'Theme: System (dark). Change theme');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#theme-system')).toBeFocused();   // focus goes to the current choice
  await expect(page.locator('#theme-system')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#theme-light')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(btn).toBeFocused();
  await expect(btn).toHaveAttribute('aria-label', 'Theme: Light. Change theme');
  await expect(page.locator('#tmenu')).toBeHidden();
  // Escape closes the panel and returns focus to the button
  await btn.click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#tmenu')).toBeHidden();
  await expect(btn).toBeFocused();
});

test('axe: theme panel open', async ({ page }) => {
  await open(page);
  await page.click('#theme');
  await scan(page, 'theme panel');
});

test('active menu link is marked aria-current', async ({ page }) => {
  await open(page);
  await addCSS(page, 'html{scroll-behavior:auto!important}');
  await page.click('#menu a[href="#projects"]');
  await expect(page.locator('#menu a[href="#projects"]')).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('#menu a[aria-current]')).toHaveCount(1);
});

test('mobile menu contains a Start a project button that closes the menu', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await open(page);
  await page.click('#burger');
  const hire = page.locator('#menu .m-only a');
  await expect(hire).toBeVisible();
  await expect(hire).toHaveText('Start a project');
  await hire.click();
  await expect(page.locator('#menu')).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(hire).toBeHidden();   // desktop has its own Start a project button
});
