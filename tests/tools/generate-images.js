/* Regenerates the social-share image and app icons from the site's colours and text.
   Run from the tests folder:
     npm run images            share image only (assets/img/og-image.png)
     npm run images -- all     share image and app icons
   Uses the site's own self-hosted font, so no internet connection is needed. */
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const OUT = path.resolve(__dirname, '..', '..', 'assets');
const WOFF2 = fs.readFileSync(path.join(OUT, 'fonts', 'plus-jakarta-sans-latin-wght-normal.woff2')).toString('base64');
const FONT = `<style>@font-face{font-family:'Plus Jakarta Sans';font-weight:200 800;src:url(data:font/woff2;base64,${WOFF2}) format('woff2')}</style>`;

const OG = `<!DOCTYPE html><html><head>${FONT}<style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#F1F5F9;background:#0F172A;
  background-image:radial-gradient(60% 60% at 90% 0%,rgba(20,184,166,.28),transparent),radial-gradient(55% 60% at 0% 10%,rgba(14,165,233,.30),transparent);
  display:flex;flex-direction:column;justify-content:center;padding:0 90px}
.badge{display:inline-flex;align-items:center;gap:12px;align-self:flex-start;padding:10px 22px;border-radius:999px;border:1px solid rgba(56,189,248,.3);background:rgba(30,41,59,.6);color:#94A3B8;font-size:24px;font-weight:500}
.badge i{width:12px;height:12px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 6px rgba(34,197,94,.2)}
.logo{font-size:44px;font-weight:800;margin:40px 0 10px}.logo span{color:#2DD4BF}.logo small{font-size:28px;font-weight:600;color:#94A3B8;margin-left:10px}
h1{font-size:72px;line-height:1.05;max-width:1000px;letter-spacing:-.02em;font-weight:800;background:linear-gradient(90deg,#38BDF8,#2DD4BF);-webkit-background-clip:text;background-clip:text;color:transparent}
p{font-size:32px;font-weight:700;margin-top:22px}
.tg{display:flex;gap:14px;margin-top:44px}
.tg span{padding:10px 20px;border-radius:14px;border:1px solid rgba(56,189,248,.3);background:#1E293B;font-size:22px;font-weight:700;color:#94A3B8}
.bar{position:absolute;left:0;right:0;bottom:0;height:10px;background:linear-gradient(90deg,#0EA5E9,#14B8A6)}
</style></head><body>
<span class="badge"><i></i>Available for freelance projects</span>
<div class="logo">Shanza<span>.</span> <small>Full-stack web developer</small></div>
<h1>Websites, booking systems and admin dashboards</h1>
<p>For growing businesses: built, tested and launched.</p>
<div class="tg"><span>HTML5</span><span>CSS3</span><span>JavaScript</span><span>WordPress</span><span>Supabase</span><span>Vercel</span></div>
<div class="bar"></div></body></html>`;

const ICON = size => `<!DOCTYPE html><html><head>${FONT}<style>
*{margin:0}body{width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;
background:linear-gradient(135deg,#0EA5E9,#14B8A6);font-family:'Plus Jakarta Sans',Arial,sans-serif;
font-weight:800;font-size:${Math.round(size * .58)}px;color:#fff;letter-spacing:-.02em}
</style></head><body>S</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const shot = async (html, w, h, file) => {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, file) });
    await page.close();
    console.log('wrote assets/' + file);
  };
  await shot(OG, 1200, 630, 'img/og-image.png');
  if (process.argv[2] === 'all') {
    await shot(ICON(180), 180, 180, 'icons/apple-touch-icon.png');   // iOS rounds the corners itself
    await shot(ICON(192), 192, 192, 'icons/icon-192.png');
    await shot(ICON(512), 512, 512, 'icons/icon-512.png');
  }
  await browser.close();
})();
