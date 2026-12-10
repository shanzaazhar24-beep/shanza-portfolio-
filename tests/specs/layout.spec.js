// Phase 2.4 — restructure and responsive: tools with real logos, five services,
// one "How I work" section, the swipeable "More work" row and the phone action bar.
// Phase 2.5 — form and conversion: what happens next, contact details beside the
// form, the budget currency hint and the thank-you message.
const { test, expect, open, expectNoOverflow, withConfig, fillInquiry, trackErrors } = require('./helpers');
const AxeBuilder = require('@axe-core/playwright').default;

test.describe('Sections', () => {
  test('tools show a real logo next to each name, learning tools are marked', async ({ page }) => {
    await open(page);
    const items = page.locator('#stack li');
    await expect(items).toHaveCount(11);
    await expect(page.locator('#stack li svg[aria-hidden="true"] path')).toHaveCount(11);
    await expect(page.locator('#stack li.l')).toHaveText([/React\.js\s*Learning/, /Node\.js\s*Learning/]);
    await expect(page.locator('#sk h3')).toHaveText(['Front end and CMS', 'Back end, data and deployment', 'Forms and business tools']);
  });

  test('five services, each with who it suits and what you get, and no prices', async ({ page }) => {
    await open(page);
    const cards = page.locator('#sv > .c');
    await expect(cards).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      await expect(cards.nth(i).locator('.ideal')).toContainText('Ideal for:');
      await expect(cards.nth(i).locator('.gets li')).toHaveCount(3);
    }
    await expect(page.locator('#services')).not.toContainText(/PKR|Rs\.?|\$\d/);
  });

  test('process and expectations are one "How I work" section', async ({ page }) => {
    await open(page);
    await expect(page.locator('#process h2')).toHaveText('How I work');
    await expect(page.locator('#tl > li')).toHaveCount(6);
    await expect(page.locator('#wy > li')).toHaveCount(4);
    await expect(page.locator('#why')).toHaveCount(0);
  });
});

test.describe('Phones', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('"More work" is a sideways row; each card is reached by keyboard', async ({ page }) => {
    await open(page);
    const row = page.locator('#pj');
    expect(await row.evaluate(e => e.scrollWidth > e.clientWidth + 100)).toBe(true);
    expect(await row.evaluate(e => getComputedStyle(e).scrollSnapType)).toContain('x');
    await expectNoOverflow(page, 'More work row');
    // Tabbing to the last card's button scrolls it into the row's view
    const last = page.locator('#pj [data-i]').last();
    await last.focus();
    const [box, rowBox] = [await last.boundingBox(), await row.boundingBox()];
    expect(box.x).toBeGreaterThanOrEqual(rowBox.x - 1);
    expect(box.x + box.width).toBeLessThanOrEqual(rowBox.x + rowBox.width + 1);
  });

  test('"Start a project" bar appears after the hero and hides at the form', async ({ page }) => {
    await open(page);
    const bar = page.locator('#mbar');
    await expect(bar).toBeHidden();                       // hero on screen
    await page.locator('#services').scrollIntoViewIfNeeded();
    await expect(bar).toBeVisible();
    await expect(bar.locator('a')).toHaveAttribute('href', '#start');
    const box = await bar.locator('a').boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    await page.locator('#start').scrollIntoViewIfNeeded();
    await expect(bar).toBeHidden();
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));   // footer
    await expect(bar).toBeHidden();
  });

  test('tablets and desktops keep "Start a project" in the header instead of the bar', async ({ page }) => {
    for (const width of [820, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await expect(page.locator('header .hire'), `${width}px`).toBeVisible();
      await page.locator('#services').scrollIntoViewIfNeeded();
      await expect(page.locator('#mbar'), `${width}px`).toBeHidden();
    }
  });

  test('the page is shorter on phones than before the restructure', async ({ page }) => {
    await open(page);
    // Was about 19,200px before Group 2; the restructure brought it down by more than a quarter
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(14500);
  });
});

test.describe('Form and conversion', () => {
  test('the form sits beside what happens next and the contact details', async ({ page }) => {
    await open(page);
    await expect(page.locator('#start .after .next > li')).toHaveCount(3);
    await expect(page.locator('#start #contact #cl a[data-cfg="email"]')).toHaveAttribute('href', /^mailto:/);
    await expect(page.locator('main > section#contact')).toHaveCount(0);
    // the menu's Contact link opens the merged section
    await expect(page.locator('#menu a', { hasText: 'Contact' })).toHaveAttribute('href', '#start');
  });

  test('links opened directly, such as /#contact, land on their section', async ({ page }) => {
    for (const id of ['contact', 'faq']) {   // any deep link, opened directly
      await page.goto('about:blank');
      await page.goto('/#' + id);
      await page.waitForTimeout(400);
      const box = await page.locator('#' + id).boundingBox();
      expect(box.y, id).toBeGreaterThanOrEqual(60);   // below the sticky header
      expect(box.y, id).toBeLessThan(200);
    }
  });

  test('the budget field says the ranges are in PKR', async ({ page }) => {
    await open(page);
    await expect(page.locator('#budget')).toHaveAttribute('aria-describedby', 'budget-hint');
    await expect(page.locator('#budget-hint')).toContainText('Pakistani rupees (PKR)');
  });

  test('after a successful send, the thank-you message offers next steps', async ({ page }) => {
    const errors = trackErrors(page);
    await withConfig(page, { inquiryEndpoint: '/api/inquiry' });
    await page.route('**/api/inquiry', r => r.fulfill({ status: 201, json: { ok: true } }));
    await open(page);
    await fillInquiry(page);
    await page.click('#sb');
    await expect(page.locator('#ok h3')).toBeFocused();
    await expect(page.locator('#ok')).toContainText('quote and a realistic timeline');
    await expect(page.locator('#ok a[href="#projects"]')).toBeVisible();
    await expect(page.locator('#ok a[data-cfg="email"]')).toHaveAttribute('href', /^mailto:/);
    const r = await new AxeBuilder({ page }).include('#start').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map(v => v.id)).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test.describe('Launch review fixes', () => {
  test('if the observer never reports, the moments still appear when scrolled to', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript(() => {
      window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };   // never calls back
    });
    await page.goto('/');
    await expect(page.locator('#tl')).toHaveClass(/rv-wait/);
    await page.locator('#tl').scrollIntoViewIfNeeded();
    await expect(page.locator('#tl')).not.toHaveClass(/rv-wait/);
    await expect.poll(() => page.locator('#tl li').last().evaluate(e => getComputedStyle(e).opacity)).toBe('1');
  });

  test('keyboard focus on a case-study card draws a ring around the whole card', async ({ page }) => {
    await open(page);
    const link = page.locator('#projects .case h3 a').nth(1);
    await link.focus();
    const ring = await link.evaluate(a => {
      const s = getComputedStyle(a, '::after'), card = a.closest('.case').getBoundingClientRect(), r = a.getBoundingClientRect();
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), covers: card.width > r.width };
    });
    expect(ring).toEqual({ style: 'solid', width: 3, covers: true });
  });
});
