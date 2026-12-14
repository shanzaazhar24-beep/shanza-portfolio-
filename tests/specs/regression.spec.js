// Regression tests: each block proves one bug from the audit is fixed.
// These assert the CORRECT behaviour, so they fail on the pre-Phase-2 code.
const { test, expect } = require('./helpers');   // isolated from the real Supabase project
const fs = require('fs');
const path = require('path');
const { addCSS, trackErrors, open, expectNoOverflow, fillInquiry } = require('./helpers');

/* ---------------------------------------------------------------------------
   Bug 1 — Previous / Next / Submit all visible at once
   --------------------------------------------------------------------------- */
test.describe('Bug 1: multi-step form buttons', () => {
  test('inquiry form shows only the buttons for the current step', async ({ page }) => {
    await open(page);
    await expect(page.locator('#nx')).toBeVisible();
    await expect(page.locator('#bk')).toBeHidden();
    await expect(page.locator('#sb')).toBeHidden();

    await page.fill('#name', 'Test Visitor');
    await page.fill('#email', 'visitor@example.com');
    await page.click('#nx');
    await expect(page.locator('#bk')).toBeVisible();
    await expect(page.locator('#nx')).toBeVisible();
    await expect(page.locator('#sb')).toBeHidden();

    await page.click('#bk');
    await fillInquiry(page);   // to the review step
    await expect(page.locator('#bk')).toBeVisible();
    await expect(page.locator('#nx')).toBeHidden();
    await expect(page.locator('#sb')).toBeVisible();
  });

  test('demo form shows only the buttons for the current step and hides progress when done', async ({ page }) => {
    await open(page);
    await expect(page.locator('#a1x')).toBeVisible();
    await expect(page.locator('#a1b')).toBeHidden();
    await expect(page.locator('#a1c')).toBeHidden();

    await page.fill('#a1n', 'Demo User');
    await page.fill('#a1e', 'demo@example.com');
    await page.click('#a1x');
    await page.selectOption('#a1s', 'Booking System');
    await page.click('#a1x');
    await page.fill('#a1r', 'Some project requirements');
    await page.click('#a1x');
    await expect(page.locator('#a1b')).toBeVisible();
    await expect(page.locator('#a1x')).toBeHidden();
    await expect(page.locator('#a1c')).toBeVisible();

    await page.click('#a1c');
    await expect(page.locator('#a1d')).toBeVisible();
    await expect(page.locator('#a1')).toBeHidden();
    await expect(page.locator('#a1p')).toBeHidden();   // progress bar was stuck visible before
  });
});

/* ---------------------------------------------------------------------------
   Bug 2 — horizontal scrolling on phones (the case found in the audit)
   --------------------------------------------------------------------------- */
test.describe('Bug 2: no horizontal overflow on phones', () => {
  for (const width of [320, 375, 390]) {
    test(`form button rows fit at ${width}px on every step`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      await open(page);
      await expectNoOverflow(page, 'step 1');
      for (const sel of ['#pf .nav2', '#a1 .nav2']) {
        const box = await page.locator(sel).boundingBox();
        expect(box.x + box.width).toBeLessThanOrEqual(width);
      }
      await fillInquiry(page);
      await expectNoOverflow(page, 'review step');
    });
  }
});

/* ---------------------------------------------------------------------------
   Bug 3 — Enter key skipped steps
   --------------------------------------------------------------------------- */
test.describe('Bug 3: Enter key acts as Next, never skips steps', () => {
  test('demo form: Enter on step 1 goes to step 2, not "Demo complete"', async ({ page }) => {
    await open(page);
    await page.fill('#a1n', 'Demo User');
    await page.fill('#a1e', 'demo@example.com');
    await page.press('#a1e', 'Enter');
    await expect(page.locator('#a1d')).toBeHidden();
    await expect(page.locator('#a1 fieldset').nth(1)).toBeVisible();
    await expect(page.locator('#a1m')).toHaveText('');
  });

  test('demo form: Enter with invalid data shows the error and stays on step 1', async ({ page }) => {
    await open(page);
    await page.fill('#a1n', 'Demo User');
    await page.fill('#a1e', 'not-an-email');
    await page.press('#a1e', 'Enter');
    await expect(page.locator('#a1 fieldset').nth(0)).toBeVisible();
    await expect(page.locator('#a1m')).toHaveText('Please enter a valid email.');
    await expect(page.locator('#a1d')).toBeHidden();
  });

  test('inquiry form: Enter advances one step at a time and validates', async ({ page }) => {
    await open(page);
    await page.fill('#name', 'Test Visitor');
    await page.press('#name', 'Enter');
    await expect(page.locator('#err')).toHaveText('Please enter a valid email address.');
    await expect(page.locator('#pf fieldset').nth(0)).toBeVisible();

    await page.fill('#email', 'visitor@example.com');
    await page.press('#email', 'Enter');
    await expect(page.locator('#pf fieldset').nth(1)).toBeVisible();
    await expect(page.locator('#err')).toHaveText('');   // no jump-ahead error any more
  });
});

/* ---------------------------------------------------------------------------
   Bug 4 — mobile menu state
   --------------------------------------------------------------------------- */
test.describe('Bug 4: mobile menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await open(page);
  });

  test('opening sets aria-expanded, label and shows the menu', async ({ page }) => {
    const burger = page.locator('#burger');
    await expect(burger).toHaveAttribute('aria-expanded', 'false');
    await expect(burger).toHaveAttribute('aria-controls', 'menu');
    await burger.click();
    await expect(burger).toHaveAttribute('aria-expanded', 'true');
    await expect(burger).toHaveAttribute('aria-label', 'Close menu');
    await expect(page.locator('#menu')).toBeVisible();
  });

  test('tapping a link closes the menu and resets aria-expanded', async ({ page }) => {
    await page.click('#burger');
    await page.click('#menu a[href="#about"]');
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#burger')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#burger')).toHaveAttribute('aria-label', 'Open menu');
  });

  test('Escape closes the menu and returns focus to the menu button', async ({ page }) => {
    await page.click('#burger');
    await page.locator('#menu a').first().focus();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#burger')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#burger')).toBeFocused();
  });

  test('tapping outside the menu closes it', async ({ page }) => {
    await page.click('#burger');
    await page.mouse.click(180, 600);
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#burger')).toHaveAttribute('aria-expanded', 'false');
  });

  test('resizing to desktop and back leaves the menu closed', async ({ page }) => {
    await page.click('#burger');
    await page.setViewportSize({ width: 1024, height: 740 });
    await page.waitForTimeout(100);   // let the browser report the new width
    await page.setViewportSize({ width: 375, height: 740 });
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#burger')).toHaveAttribute('aria-expanded', 'false');
  });
});

/* ---------------------------------------------------------------------------
   Bug 5 — quote extras labels didn't match what they add to the total
   --------------------------------------------------------------------------- */
test('Bug 5: each extra adds exactly the PKR amount on its label', async ({ page }) => {
  await open(page);
  await page.click('#dt [data-t="1"]');
  const num = s => Number(s.replace(/[^\d]/g, ''));
  const labels = page.locator('#qx label');
  const count = await labels.count();
  expect(count).toBe(4);
  for (let i = 0; i < count; i++) {
    const label = await labels.nth(i).innerText();
    const m = label.match(/\(\+PKR ([\d,]+)\)/);
    expect(m, `label "${label}" shows a PKR amount`).not.toBeNull();
    const before = num(await page.locator('#qt').innerText());
    await labels.nth(i).locator('input').check();
    const after = num(await page.locator('#qt').innerText());
    expect(after - before).toBe(num(m[1]));
  }
  // underlying prices unchanged: Admin dashboard 250 × 10
  await expect(labels.first()).toContainText('Admin dashboard (+PKR 2,500)');
});

/* ---------------------------------------------------------------------------
   Bug 6 — About highlights overflowed at 320px
   --------------------------------------------------------------------------- */
test('Bug 6: About highlight cards fit inside the page at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  const wrap = await page.locator('#about').boundingBox();
  const cards = page.locator('#hl .c');
  expect(await cards.count()).toBe(6);
  for (let i = 0; i < 6; i++) {
    const b = await cards.nth(i).boundingBox();
    expect(b.x).toBeGreaterThanOrEqual(wrap.x - 0.5);
    expect(b.x + b.width).toBeLessThanOrEqual(wrap.x + wrap.width + 0.5);
  }
  await expectNoOverflow(page);
});

/* ---------------------------------------------------------------------------
   Bug 7 — device light/dark preference
   --------------------------------------------------------------------------- */
test.describe('Bug 7: light/dark preference', () => {
  test('follows a light device setting when nothing is saved', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('follows a dark device setting when nothing is saved', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('a saved choice wins over the device setting and survives reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await page.click('#theme');
    await page.click('#theme-dark');   // saved
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('changes live with the device setting until the visitor chooses', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.click('#theme');
    await page.click('#theme-dark');   // visitor picks dark
    await page.emulateMedia({ colorScheme: 'light' });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('theme is applied before any script file runs (no flash)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.route('**/assets/js/**', r => r.abort());
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});

/* ---------------------------------------------------------------------------
   Bug 8 — dates in local time, no past dates
   01:30 on 8 Dec in Karachi is still 7 Dec in UTC: the old code offered 7 Dec.
   --------------------------------------------------------------------------- */
test.describe('Bug 8: local dates and past-date validation', () => {
  test.use({ timezoneId: 'Asia/Karachi' });
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-07T20:30:00Z'));   // 2026-12-08 01:30 in Karachi
    await open(page);
  });

  test('earliest selectable dates use the local day', async ({ page }) => {
    await expect(page.locator('#bi')).toHaveAttribute('min', '2026-12-08');
    await expect(page.locator('#bo')).toHaveAttribute('min', '2026-12-09');
    await expect(page.locator('#date')).toHaveAttribute('min', '2026-12-08');
  });

  test('check-out minimum follows the chosen check-in', async ({ page }) => {
    await page.click('#dt [data-t="2"]');
    await page.fill('#bo', '2026-12-10');
    await page.fill('#bi', '2026-12-12');
    await page.locator('#bi').dispatchEvent('change');
    await expect(page.locator('#bo')).toHaveAttribute('min', '2026-12-13');
    await expect(page.locator('#bo')).toHaveValue('');   // stale earlier check-out cleared
  });

  test('booking rejects a typed past check-in', async ({ page }) => {
    await page.click('#dt [data-t="2"]');
    await page.fill('#bi', '2026-12-07');
    await page.fill('#bo', '2026-12-09');
    await page.click('#bk1');
    await expect(page.locator('#bm')).toHaveText('Check-in can’t be in the past.');
    await expect(page.locator('#bsum')).toBeHidden();
  });

  test('inquiry form rejects a past completion date and accepts today', async ({ page }) => {
    await fillInquiry(page, { date: '2026-12-07' });
    await expect(page.locator('#err')).toHaveText('Please choose a completion date that is today or later.');
    await expect(page.locator('#pf fieldset').nth(3)).toBeVisible();
    await page.fill('#date', '2026-12-08');
    await page.click('#nx');
    await expect(page.locator('#pf fieldset').nth(4)).toBeVisible();
    await expect(page.locator('#rv')).toContainText('2026-12-08');
  });
});

test.describe('Bug 8: nights count is right across a clock change', () => {
  test.use({ timezoneId: 'Europe/London' });
  test('27 → 30 March 2027 (UK clocks change on the 28th) is 3 nights', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-03-01T12:00:00Z'));
    await open(page);
    await page.click('#dt [data-t="2"]');
    await page.fill('#bi', '2027-03-27');
    await page.fill('#bo', '2027-03-30');
    await page.selectOption('#br', 'Deluxe Room');
    await page.fill('#bn', 'Demo Guest');
    await page.fill('#be', 'guest@example.com');
    await page.click('#bk1');
    await expect(page.locator('#bs')).toContainText('(3 nights)');
    await expect(page.locator('#bs')).toContainText('PKR 36,000');
  });
});

/* ---------------------------------------------------------------------------
   Bug 9 — sticky header covered anchor targets
   --------------------------------------------------------------------------- */
test.describe('Bug 9: anchor links land below the sticky header', () => {
  for (const width of [1280, 375]) {
    test(`every menu link at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await open(page);
      // instant scrolling, no animations: measure the final layout
      await addCSS(page, 'html{scroll-behavior:auto!important} *{transition:none!important}');
      const ids = await page.locator('#menu a[data-s]').evaluateAll(as => as.map(a => a.getAttribute('href').slice(1)));
      for (const id of ids) {
        if (width < 861) await page.click('#burger');
        await page.click(`#menu a[href="#${id}"]`);
        await page.waitForTimeout(100);
        const hb = await page.locator('header.nav').boundingBox();
        const headerBottom = hb.y + hb.height;
        const target = await page.locator('#' + id).boundingBox();
        // 2px tolerance: header's 1px border + whole-pixel scroll rounding (the old code put sections at ~0px)
        expect(target.y, `#${id} starts below the header`).toBeGreaterThanOrEqual(headerBottom - 2);
        const heading = await page.locator(`#${id} h1, #${id} h2`).first().boundingBox();
        expect(heading.y).toBeGreaterThan(headerBottom);
      }
    });
  }
});

test('Bug 9: with the real reveal animation, headings end up below the header', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const ids = await page.locator('#menu a[data-s]').evaluateAll(as => as.map(a => a.getAttribute('href').slice(1)));
  for (const id of ids) {
    await page.click(`#menu a[href="#${id}"]`);
    await page.waitForTimeout(1500);   // smooth scroll + 0.6s fade-in
    const hb = await page.locator('header.nav').boundingBox();
    const heading = await page.locator(`#${id} h1, #${id} h2`).first().boundingBox();
    expect(heading.y, `#${id} heading`).toBeGreaterThan(hb.y + hb.height);
  }
});

/* ---------------------------------------------------------------------------
   Bug 10 — data was inserted as raw HTML
   Load the page with hostile content in data.js and config.js.
   --------------------------------------------------------------------------- */
test('Bug 10: content from data/config is rendered as text, unsafe links are refused', async ({ page }) => {
  const root = path.resolve(__dirname, '..', '..');
  const evil = '<img src=x onerror="window.__xss=1">';
  let data = fs.readFileSync(path.join(root, 'assets/js/data.js'), 'utf8');
  data = data
    .replace("{t:'Restaurant Website'", `{t:'${evil}Restaurant Website'`)
    .replace("'Responsive layout'],live:'',gh:'',shot:''}", `'Responsive layout'],live:'javascript:window.__xss=2',gh:'java\\tscript:window.__xss=3',shot:'x" onerror="window.__xss=4'}`)
    .replace("['What types of websites do you develop?'", `['<b id=injected>What types</b> of websites do you develop?'`)
    .replace("['HTML5','HTML5']", `['HTML5','<svg onload=window.__xss=5>HTML5']`)
    .replace("'Mobile-first layout'", `'<img src=x onerror=window.__xss=9>Mobile-first layout'`)
    .replace('const TESTI=[];', `const TESTI=[{q:'<script>window.__xss=6<\\/script>Great work',n:'<img src=x onerror=window.__xss=7>',r:'Owner'}];`);
  let cfg = fs.readFileSync(path.join(root, 'assets/js/config.js'), 'utf8');
  cfg = cfg.replace("github: ''", "github: 'javascript:window.__xss=8'").replace("whatsapp: ''", "whatsapp: '+92 300 0000000\"><img src=x onerror=window.__xss=true>'");
  await page.route('**/assets/js/data.js', r => r.fulfill({ contentType: 'text/javascript', body: data }));
  await page.route('**/assets/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: cfg }));

  const errors = trackErrors(page);
  await open(page);
  await page.click('#pj [data-i="2"]');   // dialog renders the same data

  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(await page.locator('img[src="x"], #injected, svg[onload]').count()).toBe(0);
  await expect(page.locator('#pj article').first().locator('h3')).toHaveText(evil + 'Restaurant Website');
  await expect(page.locator('#mt')).toHaveText(evil + 'Restaurant Website');
  await expect(page.locator('#ts figure')).toContainText('<script>window.__xss=6</script>Great work');
  // javascript: links refused → left out; the screenshot URL is only ever an inert src
  const first = page.locator('#pj article').first();
  await expect(first.locator('a')).toHaveCount(0);
  await expect(first.locator('img')).toHaveCount(1);
  expect(await first.locator('img').evaluate(i => i.getAttributeNames().sort())).toEqual(['alt', 'height', 'loading', 'src', 'width']);
  expect(await page.locator('a[href^="javascript"]').count()).toBe(0);
  // WhatsApp number reduced to digits only
  await expect(page.locator('#cl a[data-cfg="whatsapp"]')).toHaveAttribute('href', 'https://wa.me/923000000000');
  // (the fake screenshot URL 404s — that load error is expected; nothing else may fail)
  expect(errors.filter(e => !e.includes('Failed to load resource'))).toEqual([]);
});
