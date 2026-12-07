// Shared helpers for the specs
const { expect } = require('@playwright/test');

/* Collect page errors and console errors (fonts that fail to load offline are ignored) */
function trackErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)\.com/.test(m.text())) errors.push('console: ' + m.text());
  });
  return errors;
}

/* Open the page with all reveal animations finished, so element positions are final */
async function open(page, url = '/') {
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);   // web font loaded, so text heights are final
  await page.addStyleTag({ content: '.rv{opacity:1!important;transform:none!important}' });
}

/* Elements that stick out past the edges of the viewport, and the page's scroll width.
   Content inside a box that scrolls or clips (the dashboard table and chart) is
   contained by that box, so only the box itself is checked. */
async function overflow(page) {
  return page.evaluate(() => {
    const cw = document.documentElement.clientWidth;
    const clipped = e => {
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
        if (getComputedStyle(a).overflowX !== 'visible') return true;
      }
      return false;
    };
    const wide = [...document.querySelectorAll('body *')].filter(e => {
      if (clipped(e)) return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (r.right > cw + 0.5 || r.left < -0.5);
    }).map(e => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().replace(/\s+/g, '.') : ''}`);
    return { scrollWidth: document.documentElement.scrollWidth, clientWidth: cw, wide };
  });
}

async function expectNoOverflow(page, label = '') {
  const o = await overflow(page);
  expect(o.wide, `elements past the right edge ${label}`).toEqual([]);
  expect(o.scrollWidth, `page scroll width ${label}`).toBeLessThanOrEqual(o.clientWidth);
}

/* Fill and advance through the "Start a Project" form up to the review step */
async function fillInquiry(page, { date = '' } = {}) {
  await page.fill('#name', 'Test Visitor');
  await page.fill('#email', 'visitor@example.com');
  await page.click('#nx');
  await page.check('input[name=type][value="Booking System"]');
  await page.click('#nx');
  await page.fill('#desc', 'A booking website for a small guest house.');
  await page.click('#nx');
  await page.selectOption('#budget', { index: 2 });
  if (date) await page.fill('#date', date); else await page.check('#flex');
  await page.click('#nx');
}

module.exports = { trackErrors, open, overflow, expectNoOverflow, fillInquiry };
