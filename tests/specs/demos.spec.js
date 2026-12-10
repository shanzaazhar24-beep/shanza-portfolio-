// Functional tests: validation and behaviour of every interactive part of the page.
const { test, expect } = require('./helpers');   // isolated from the real Supabase project
const { addCSS, trackErrors, open, fillInquiry, withConfig } = require('./helpers');

let errors;
test.beforeEach(async ({ page }) => {
  errors = trackErrors(page);
  await open(page);
});
test.afterEach(() => expect(errors).toEqual([]));

/* ---------------------------------------------------------------------------
   Demo tabs
   --------------------------------------------------------------------------- */
test('demo tabs show exactly one panel and mark the selected tab', async ({ page }) => {
  for (const t of ['1', '2', '3', '0']) {
    await page.click(`#dt [data-t="${t}"]`);
    for (const p of ['0', '1', '2', '3']) {
      const panel = page.locator(`.dpn[data-p="${p}"]`);
      p === t ? await expect(panel).toBeVisible() : await expect(panel).toBeHidden();
      await expect(page.locator(`#dt [data-t="${p}"]`)).toHaveAttribute('aria-selected', String(p === t));
    }
  }
});

/* ---------------------------------------------------------------------------
   Demo 1 — multi-step form
   --------------------------------------------------------------------------- */
test.describe('Demo: multi-step form', () => {
  test('every step validates', async ({ page }) => {
    const msg = page.locator('#a1m');
    await page.click('#a1x');
    await expect(msg).toHaveText('Please enter your name.');
    await page.fill('#a1n', 'Demo User');
    await page.fill('#a1e', 'bad@');
    await page.click('#a1x');
    await expect(msg).toHaveText('Please enter a valid email.');
    await page.fill('#a1e', 'demo@example.com');
    await page.click('#a1x');
    await expect(msg).toHaveText('');
    await page.click('#a1x');
    await expect(msg).toHaveText('Please select a service.');
    await page.selectOption('#a1s', 'Management System');
    await page.click('#a1x');
    await page.fill('#a1r', 'too short');
    await page.click('#a1x');
    await expect(msg).toHaveText('Please add a few details (10+ characters).');
  });

  test('review shows the answers as text, Previous goes back, Try again resets', async ({ page }) => {
    await page.fill('#a1n', '<b>Demo</b> User');
    await page.fill('#a1e', 'demo@example.com');
    await page.click('#a1x');
    await page.selectOption('#a1s', 'WordPress Website');
    await page.click('#a1x');
    await page.fill('#a1r', 'A WordPress site with a blog');
    await page.click('#a1x');
    const sum = page.locator('#a1v');
    await expect(sum).toContainText('<b>Demo</b> User');
    await expect(sum.locator('b', { hasText: 'Demo' }).filter({ hasText: /^Demo$/ })).toHaveCount(0);
    await expect(sum).toContainText('WordPress Website');
    await expect(page.locator('#a1p li.on')).toHaveCount(4);

    await page.click('#a1b');
    await expect(page.locator('#a1 fieldset').nth(2)).toBeVisible();
    await expect(page.locator('#a1p li.on')).toHaveCount(3);
    await page.click('#a1x');

    await page.click('#a1c');
    await expect(page.locator('#a1d')).toBeVisible();
    await page.click('#a1r2');
    await expect(page.locator('#a1 fieldset').nth(0)).toBeVisible();
    await expect(page.locator('#a1n')).toHaveValue('');
    await expect(page.locator('#a1p')).toBeVisible();
    await expect(page.locator('#a1p li.on')).toHaveCount(1);
  });
});

/* ---------------------------------------------------------------------------
   Demo 2 — quotation calculator
   --------------------------------------------------------------------------- */
test.describe('Demo: quotation calculator', () => {
  test.beforeEach(async ({ page }) => { await page.click('#dt [data-t="1"]'); });

  test('default total = (base + per page × pages) × 10', async ({ page }) => {
    // Business website: 300 + 40 × 5 = 500 → PKR 5,000
    await expect(page.locator('#qt')).toHaveText('PKR 5,000');
    await expect(page.locator('#qsum')).toHaveText('Business website, 5 pages');
    await expect(page.locator('#qpv')).toHaveText('5');
  });

  test('service, page count and extras all update the total and summary', async ({ page }) => {
    await page.selectOption('#qs', 'Custom web application');   // 800 + 90 × n
    await page.fill('#qp', '1');
    await expect(page.locator('#qpv')).toHaveText('1');
    await expect(page.locator('#qt')).toHaveText('PKR 8,900');
    await expect(page.locator('#qsum')).toHaveText('Custom web application, 1 page');
    await page.fill('#qp', '20');
    await expect(page.locator('#qt')).toHaveText('PKR 26,000');
    await page.check('#qx input[value="User login"]');           // +150
    await page.check('#qx input[value="Booking feature"]');      // +200
    await expect(page.locator('#qt')).toHaveText('PKR 29,500');
    await expect(page.locator('#qsum')).toHaveText('Custom web application, 20 pages, User login, Booking feature');
    await page.uncheck('#qx input[value="User login"]');
    await expect(page.locator('#qt')).toHaveText('PKR 28,000');
  });
});

/* ---------------------------------------------------------------------------
   Demo 3 — booking
   --------------------------------------------------------------------------- */
test.describe('Demo: booking', () => {
  test.use({ timezoneId: 'Asia/Karachi' });
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-05T09:00:00Z'));
    await page.reload();
    await page.click('#dt [data-t="2"]');
  });

  test('every validation message', async ({ page }) => {
    const msg = page.locator('#bm');
    await page.click('#bk1');
    await expect(msg).toHaveText('Choose your check-in and check-out dates.');
    await page.fill('#bi', '2027-01-10');
    await page.fill('#bo', '2027-01-10');
    await page.click('#bk1');
    await expect(msg).toHaveText('Choose a check-out date after your check-in date.');
    await page.fill('#bo', '2027-01-12');
    await page.click('#bk1');
    await expect(msg).toHaveText('Please select a room.');
    await page.selectOption('#br', 'Family Suite');
    await page.fill('#bn', 'A');
    await page.fill('#be', 'guest@example.com');
    await page.click('#bk1');
    await expect(msg).toHaveText('Enter your name and a valid email.');
    await page.fill('#bn', 'Demo Guest');
    await page.fill('#be', 'guest@');
    await page.click('#bk1');
    await expect(msg).toHaveText('Enter your name and a valid email.');
    await expect(page.locator('#bsum')).toBeHidden();
  });

  test('valid booking shows the summary; confirm shows a toast and nothing is sent', async ({ page }) => {
    const requests = [];
    page.on('request', r => { if (!r.url().startsWith('http://localhost') && !/fonts\./.test(r.url())) requests.push(r.url()); });
    await page.fill('#bi', '2027-01-10');
    await page.fill('#bo', '2027-01-12');
    await page.selectOption('#br', 'Family Suite');
    await page.selectOption('#bg', '3');
    await page.fill('#bn', 'Demo Guest');
    await page.fill('#be', 'guest@example.com');
    await page.click('#bk1');
    await expect(page.locator('#bm')).toHaveText('');
    const sum = page.locator('#bs');
    await expect(sum).toContainText('Family Suite');
    await expect(sum).toContainText('2027-01-10 to 2027-01-12 (2 nights)');
    await expect(sum).toContainText('3');
    await expect(sum).toContainText('PKR 36,000');
    await page.click('#bk2');
    await expect(page.locator('#bsum')).toBeHidden();
    await expect(page.locator('#toast')).toHaveText('Demo booking confirmed. Nothing was saved or sent.');
    expect(requests).toEqual([]);
  });

  test('an error after a successful review hides the old summary', async ({ page }) => {
    await page.fill('#bi', '2027-01-10');
    await page.fill('#bo', '2027-01-11');
    await page.selectOption('#br', 'Standard Room');
    await page.fill('#bn', 'Demo Guest');
    await page.fill('#be', 'guest@example.com');
    await page.click('#bk1');
    await expect(page.locator('#bs')).toContainText('(1 night)');
    await page.selectOption('#br', '');
    await page.click('#bk1');
    await expect(page.locator('#bm')).toHaveText('Please select a room.');
    await expect(page.locator('#bsum')).toBeHidden();
  });
});

/* ---------------------------------------------------------------------------
   Demo 4 — admin dashboard
   --------------------------------------------------------------------------- */
test.describe('Demo: admin dashboard', () => {
  test.beforeEach(async ({ page }) => { await page.click('#dt [data-t="3"]'); });

  test('stats and chart match the sample data', async ({ page }) => {
    await expect(page.locator('#as .c b')).toHaveText(['8', '3', '3', '2']);
    await expect(page.locator('#ab > div')).toHaveCount(6);
    await expect(page.locator('#at tr')).toHaveCount(8);
    await expect(page.locator('#at .st.pending')).toHaveCount(3);
  });

  test('search and status filter, separately and together', async ({ page }) => {
    await page.fill('#aq', 'sample');
    await expect(page.locator('#at tr')).toHaveCount(3);
    await page.selectOption('#af', 'pending');
    await expect(page.locator('#at tr')).toHaveCount(2);
    await page.fill('#aq', '');
    await expect(page.locator('#at tr')).toHaveCount(3);
    await page.fill('#aq', 'e-commerce');
    await expect(page.locator('#at tr')).toHaveCount(1);
    await expect(page.locator('#at tr td').nth(0)).toHaveText('D-102');
    await page.fill('#aq', 'no such client');
    await expect(page.locator('#at tr')).toHaveCount(1);
    await expect(page.locator('#at')).toHaveText('No matching records');
  });
});

/* ---------------------------------------------------------------------------
   "Start a Project" inquiry form (not connected yet — must not send anything)
   --------------------------------------------------------------------------- */
test.describe('Inquiry form', () => {
  test('every step validates', async ({ page }) => {
    const err = page.locator('#err');
    await page.click('#nx');
    await expect(err).toHaveText('Please enter your full name.');
    await page.fill('#name', 'Test Visitor');
    await page.fill('#email', 'visitor@');
    await page.click('#nx');
    await expect(err).toHaveText('Please enter a valid email address.');
    await page.fill('#email', 'visitor@example.com');
    await page.click('#nx');
    await page.click('#nx');
    await expect(err).toHaveText('Please choose a project type.');
    await page.check('input[name=type][value="Other"]');
    await page.click('#nx');
    await page.fill('#desc', 'short');
    await page.click('#nx');
    await expect(err).toHaveText('Please describe your project (at least 10 characters).');
    await page.fill('#desc', 'A complete description');
    await page.click('#nx');
    await page.click('#nx');
    await expect(err).toHaveText('Please select an estimated budget.');
    await page.selectOption('#budget', 'Not sure yet');
    await page.click('#nx');
    await expect(err).toHaveText('Please choose a date or tick “timeline is flexible”.');
  });

  test('review lists answers as text and Edit jumps back to the right step', async ({ page }) => {
    await page.fill('#company', '<i>Acme</i>');
    await fillInquiry(page);
    const rv = page.locator('#rv');
    await expect(rv).toContainText('Test Visitor');
    await expect(rv).toContainText('<i>Acme</i>');
    await expect(rv.locator('i')).toHaveCount(0);
    await expect(rv).toContainText('Booking System');
    await expect(rv).toContainText('Flexible');
    await expect(page.locator('#prog li.on')).toHaveCount(5);
    await rv.locator('[data-e="2"]').first().click();   // Description row
    await expect(page.locator('#pf fieldset').nth(2)).toBeVisible();
    await expect(page.locator('#prog li.on')).toHaveCount(3);
  });

  test('submitting explains the form is not connected and sends nothing', async ({ page }) => {
    const sent = [];
    page.on('request', r => { if (r.url().includes('/rest/v1/')) sent.push(r.url()); });
    await fillInquiry(page);
    await page.click('#sb');
    await expect(page.locator('#err')).toContainText('This form is not connected to a database yet, so nothing was sent.');
    await expect(page.locator('#ok')).toBeHidden();
    expect(sent).toEqual([]);
  });
});

/* ---------------------------------------------------------------------------
   Projects, dialog, links, theme, back to top
   --------------------------------------------------------------------------- */
test.describe('Projects', () => {
  test('filters show the right number of projects', async ({ page }) => {
    // the three case studies have their own cards and pages, so "More work" lists the other six
    const expected = { 'All Projects': 6, 'Business Websites': 4, 'E-commerce': 2, 'WordPress': 1 };
    for (const [cat, n] of Object.entries(expected)) {
      await page.locator('#fl button', { hasText: cat }).click();
      await expect(page.locator('#pj article')).toHaveCount(n);
      await expect(page.locator('#fl button.on')).toHaveText(cat);
    }
  });

  test('details dialog opens with the project and closes by button, backdrop and Escape', async ({ page }) => {
    const md = page.locator('#md');
    await page.locator('#pj [data-i="3"]').click();
    await expect(md).toBeVisible();
    await expect(page.locator('#mt')).toHaveText('Women’s Bag Store');
    await expect(page.locator('#mb')).toContainText('HTML, CSS');
    await page.click('#mc');
    await expect(md).toBeHidden();
    await page.locator('#pj [data-i="2"]').click();
    await expect(page.locator('#mb')).toContainText('The business needed a clear, professional online presence.');
    await page.mouse.click(5, 5);   // backdrop
    await expect(md).toBeHidden();
    await page.locator('#pj [data-i]').first().click();
    await page.keyboard.press('Escape');
    await expect(md).toBeHidden();
  });

  test('project links that are not added yet are left out, not shown disabled', async ({ page }) => {
    await expect(page.locator('#pj .off')).toHaveCount(0);
    await expect(page.locator('#pj a')).toHaveCount(0);
    await expect(page.locator('#pj img')).toHaveCount(0);   // no screenshot set → no empty frame
    await expect(page.locator('#pj button')).toHaveCount(6);
  });

  test('case-study cards link to their pages', async ({ page, request }) => {
    const links = page.locator('#projects .case h3 a');
    await expect(links).toHaveCount(3);
    for (const href of await links.evaluateAll(as => as.map(a => a.getAttribute('href')))) {
      expect(href).toMatch(/^work\/[a-z-]+$/);
      expect((await request.get('/' + href)).status(), href).toBe(200);
    }
  });
});

test.describe('Links, theme toggle, back to top', () => {
  test('email links use the configured address; links not added yet are not shown', async ({ page }) => {
    await expect(page.locator('#soc a[data-cfg="email"]')).toHaveAttribute('href', /^mailto:.+@.+/);
    await expect(page.locator('#cl a[data-cfg="email"]')).toHaveAttribute('href', /^mailto:.+@.+/);
    for (const k of ['github', 'linkedin', 'cv', 'whatsapp']) {
      for (const el of await page.locator(`[data-cfg="${k}"]`).all()) await expect(el).toBeHidden();
    }
    await expect(page.locator('[data-cfg][href="#"]')).toHaveCount(0);   // no dead "#" links
  });

  test('links appear once they are added in config.js', async ({ page }) => {
    await withConfig(page, { github: 'https://github.com/example', linkedin: 'https://www.linkedin.com/in/example', cv: 'assets/cv.pdf', whatsapp: '+92 300 0000000' });
    await page.goto('/');
    await expect(page.locator('#soc a[data-cfg="github"]')).toHaveAttribute('href', 'https://github.com/example');
    await expect(page.locator('#soc a[data-cfg="github"]')).toHaveAttribute('rel', 'noopener');
    await expect(page.locator('#soc a[data-cfg="cv"]')).toBeVisible();
    await expect(page.locator('#cl a[data-cfg="whatsapp"]')).toHaveAttribute('href', 'https://wa.me/923000000000');
  });

  test('theme switch changes theme and icon, and System follows the device again', async ({ page }) => {
    const html = page.locator('html');
    const before = await html.getAttribute('data-theme');
    const other = before === 'dark' ? 'light' : 'dark';
    const iconBefore = await page.locator('#theme').innerHTML();
    await page.click('#theme');
    await page.click('#theme-' + other);
    await expect(html).toHaveAttribute('data-theme', other);
    expect(await page.locator('#theme').innerHTML()).not.toBe(iconBefore);
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe(other);
    await page.click('#theme');
    await page.click('#theme-system');
    await expect(html).toHaveAttribute('data-theme', before);
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBeNull();
  });

  test('theme panel closes when clicking elsewhere', async ({ page }) => {
    await page.click('#theme');
    await expect(page.locator('#tmenu')).toBeVisible();
    await page.mouse.click(5, 400);
    await expect(page.locator('#tmenu')).toBeHidden();
  });

  test('back to top returns to the top; footer shows the current year', async ({ page }) => {
    await addCSS(page, 'html{scroll-behavior:auto!important}');
    await page.locator('#top').scrollIntoViewIfNeeded();
    await page.click('#top');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('#yr')).toHaveText(String(new Date().getFullYear()));
  });
});
