/* Regenerates the social-share image and app icons from the site's colours and text.
   Run from the tests folder:  npm run images   (needs internet once, for the web font) */
const { chromium } = require('@playwright/test');
const path = require('path');

const OUT = path.resolve(__dirname, '..', '..', 'assets');
const FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800&display=block">';

const OG = `<!DOCTYPE html><html><head>${FONT}<style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#F1F5F9;background:#0F172A;
  background-image:radial-gradient(60% 60% at 90% 0%,rgba(20,184,166,.28),transparent),radial-gradient(55% 60% at 0% 10%,rgba(14,165,233,.30),transparent);
  display:flex;flex-direction:column;justify-content:center;padding:0 90px}
.badge{display:inline-flex;align-items:center;gap:12px;align-self:flex-start;padding:10px 22px;border-radius:999px;border:1px solid rgba(56,189,248,.3);background:rgba(30,41,59,.6);color:#94A3B8;font-size:24px;font-weight:500}
.badge i{width:12px;height:12px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 6px rgba(34,197,94,.2)}
.logo{font-size:44px;font-weight:800;margin:40px 0 6px}.logo span{color:#2DD4BF}
h1{font-size:84px;line-height:1.05;letter-spacing:-.02em;font-weight:800;background:linear-gradient(90deg,#38BDF8,#2DD4BF);-webkit-background-clip:text;background-clip:text;color:transparent}
p{font-size:32px;font-weight:700;margin-top:22px}
.tg{display:flex;gap:14px;margin-top:44px}
.tg span{padding:10px 20px;border-radius:14px;border:1px solid rgba(56,189,248,.3);background:#1E293B;font-size:22px;font-weight:700;color:#94A3B8}
.bar{position:absolute;left:0;right:0;bottom:0;height:10px;background:linear-gradient(90deg,#0EA5E9,#14B8A6)}
</style></head><body>
<span class="badge"><i></i>Available for Freelance Projects</span>
<div class="logo">Shanza<span>.</span></div>
<h1>Full-Stack Web Developer</h1>
<p>Turning Ideas Into Powerful Digital Experiences.</p>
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
  await shot(ICON(180), 180, 180, 'icons/apple-touch-icon.png');   // iOS rounds the corners itself
  await shot(ICON(192), 192, 192, 'icons/icon-192.png');
  await shot(ICON(512), 512, 512, 'icons/icon-512.png');
  await browser.close();
})();
