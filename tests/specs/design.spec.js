// Phase 2.1 — design foundations: touch targets, one button system, type scale,
// focus visibility, and content that stays visible when JavaScript is off or fails.
const { test, expect } = require('./helpers');   // isolated from the real Supabase project
const { open, trackErrors } = require('./helpers');

/* Interactive elements that are too small to tap (under 44px tall or 24px wide).
   Links inside running text, checkboxes/radios/sliders (their labels are the target)
   and the hidden spam-trap field are skipped. A "stretched" link, whose ::after
   covers its whole card, is measured by the card it covers. */
async function smallTargets(page) {
  return page.evaluate(() => [...document.querySelectorAll('a[href], button, summary, select, input, textarea')]
    .filter(el => {
      let r = el.getBoundingClientRect();
      const after = getComputedStyle(el, '::after');
      if (after.content !== 'none' && after.position === 'absolute' && after.inset === '0px') {
        let box = el.parentElement;
        while (box && getComputedStyle(box).position === 'static') box = box.parentElement;
        if (box) r = box.getBoundingClientRect();
      }
      if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') return false;
      if (el.closest('.hp')) return false;
      if (el.matches('input[type=checkbox], input[type=radio], input[type=range]')) return false;
      if (el.matches('a:not(.btn):not(.ib)') && el.parentElement.matches('p, .err, .note')) return false;   // text links
      return r.height < 44 || r.width < 24;
    })
    .map(el => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${[...el.classList].join('.')} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().height)}px`));
}

test.describe('Touch targets (44px minimum)', () => {
  for (const [name, width] of [['phone', 390], ['tablet', 820], ['desktop', 1280]]) {
    test(`every control is at least 44px tall at ${width}px (${name})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      expect(await smallTargets(page)).toEqual([]);
      if (width < 861) {   // the open mobile menu as well
        await page.click('#burger');
        expect(await smallTargets(page)).toEqual([]);
      }
      // the other demo tabs and an open FAQ answer
      for (const t of ['1', '2', '3']) { await page.click(`#dt [data-t="${t}"]`); expect(await smallTargets(page)).toEqual([]); }
      await page.locator('#fq summary').first().click();
      expect(await smallTargets(page)).toEqual([]);
    });
  }

  test('admin sign-in, the 404 page and the case studies meet the same size', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const url of ['/admin', '/missing-page', '/work/portfolio-website', '/work/hotel-management-system', '/work/quotation-calculator']) {
      await page.goto(url);
      expect(await smallTargets(page), url).toEqual([]);
    }
  });
});

test.describe('Design system', () => {
  test('one button system: every button is primary (.p) or secondary (.g)', async ({ page }) => {
    await open(page);
    const odd = await page.locator('.btn').evaluateAll(bs => bs
      .filter(b => b.classList.contains('p') === b.classList.contains('g'))
      .map(b => b.outerHTML.slice(0, 80)));
    expect(odd).toEqual([]);
  });

  for (const [width, h1] of [[390, 38], [1440, 60]]) {   // hero headline scale (Phase 2.2)
    test(`type scale: clear heading hierarchy at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      const size = sel => page.locator(sel).first().evaluate(e => parseFloat(getComputedStyle(e).fontSize));
      const [s1, s2, s3, body] = [await size('h1'), await size('#about h2'), await size('#services h3'), await size('#about .g2 p')];
      expect(Math.abs(s1 - h1)).toBeLessThanOrEqual(1);
      expect(s1).toBeGreaterThan(s2 * 1.3);
      expect(s2).toBeGreaterThan(s3 * 1.4);
      expect(s3).toBeGreaterThan(body);
      // the same h3 size in every card grid (skills used to be a small uppercase label)
      const h3s = await page.locator('#skills h3, #services h3, #process h3').evaluateAll(hs => [...new Set(hs.map(h => getComputedStyle(h).fontSize))]);
      expect(h3s).toHaveLength(1);
      // no word in the headline is broken across lines
      expect(await page.locator('h1').evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    });
  }

  test('small uppercase labels are used sparingly (two sections)', async ({ page }) => {
    await open(page);
    await expect(page.locator('main section > .eyebrow')).toHaveCount(2);
  });

  for (const theme of ['dark', 'light']) {
    test(`keyboard focus ring has at least 3:1 contrast in ${theme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await open(page);
      const ratios = await page.evaluate(() => {
        const rgb = c => { const d = document.createElement('div'); d.style.color = c; document.body.append(d); const v = getComputedStyle(d).color.match(/\d+/g).slice(0, 3).map(Number); d.remove(); return v; };
        const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
        const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
        const cs = getComputedStyle(document.documentElement);
        const v = n => cs.getPropertyValue(n).trim();
        return [ratio(v('--focus'), v('--bg')), ratio(v('--focus'), v('--surface')), ratio(v('--focus'), v('--solid'))];
      });
      for (const r of ratios) expect(r).toBeGreaterThanOrEqual(3);
      await page.keyboard.press('Tab');
      const outline = await page.locator('a.skip').evaluate(e => getComputedStyle(e).outlineWidth);
      expect(parseFloat(outline)).toBeGreaterThanOrEqual(2);
    });
  }
});

test.describe('Content stays visible', () => {
  test('with JavaScript turned off, nothing is hidden', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.route(/^https:\/\/[^/]*\.supabase\.co\//, r => r.abort('blockedbyclient'));
    await page.goto('/');
    const hidden = await page.locator('main section:not([hidden])').evaluateAll(ss => ss
      .filter(s => getComputedStyle(s).opacity !== '1').map(s => s.id));
    expect(hidden).toEqual([]);
    await expect(page.locator('.nojs')).toBeVisible();
    await expect(page.locator('#about h2')).toBeVisible();
    await expect(page.locator('#start h2')).toBeVisible();
    await expect(page.locator('#contact h3')).toBeVisible();
    await ctx.close();
  });

  for (const file of ['nav.js', 'utils.js']) {
    test(`if ${file} fails to load, every section is still visible`, async ({ page }) => {
      await page.route(`**/assets/js/${file}`, r => r.abort());
      await page.goto('/');
      await page.waitForLoadState('load');
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(700);
      const hidden = await page.locator('main section:not([hidden])').evaluateAll(ss => ss
        .filter(s => getComputedStyle(s).opacity !== '1').map(s => s.id));
      expect(hidden).toEqual([]);
    });
  }

  test('sections no longer fade in; only the two motion moments wait for the scroll', async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.waitForLoadState('load');
    expect(await page.locator('main section.rv, main section.rv-wait').count()).toBe(0);
    await expect(page.locator('.rv-wait')).toHaveCount(3);   // the steps and two flow diagrams
    // How I work: the steps arrive in order once the list is in view
    await page.locator('#tl').scrollIntoViewIfNeeded();
    await expect(page.locator('#tl')).not.toHaveClass(/rv-wait/);
    await expect.poll(() => page.locator('#tl li').last().evaluate(e => getComputedStyle(e).opacity)).toBe('1');
    expect(errors).toEqual([]);
  });

  test('with reduced motion, waiting moments are fully visible', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.locator('#tl')).toHaveClass(/rv-wait/);
    expect(await page.locator('#tl li').first().evaluate(e => getComputedStyle(e).opacity)).toBe('1');
    expect(await page.locator('.flow.mo .node').first().evaluate(e => getComputedStyle(e).opacity)).toBe('1');
  });

  test('keyboard focus inside a waiting moment shows it immediately', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await expect(page.locator('#tl')).toHaveClass(/rv-wait/);
    const opacity = await page.evaluate(() => {
      const li = document.querySelector('#tl li');
      li.tabIndex = -1;
      li.focus();
      return getComputedStyle(li).opacity;   // same frame: no fade
    });
    expect(opacity).toBe('1');
  });
});
