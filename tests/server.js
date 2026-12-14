/* Minimal stand-in for Vercel, used by the tests (no dependencies).
   Serves the portfolio folder (one level up) on http://localhost:4173 and,
   like Vercel:
     • applies the headers from vercel.json (so the Content-Security-Policy is tested)
     • clean URLs: /admin serves admin/index.html, /about serves about.html
     • runs api/*.js functions for /api/* requests
     • serves 404.html for anything missing */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
  '.woff2': 'font/woff2'
};

/* vercel.json "headers": path-to-regexp style sources such as /(.*) or /admin(.*) */
const VERCEL = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const RULES = (VERCEL.headers || []).map(r => ({ re: new RegExp('^' + r.source + '$'), headers: r.headers }));
const headersFor = p => Object.fromEntries(RULES.filter(r => r.re.test(p)).flatMap(r => r.headers.map(x => [x.key, x.value])));

/* Files the live site would not serve (see .vercelignore) */
const PRIVATE = /^\/(tests|supabase|docs|api\/_lib|node_modules)(\/|$)|^\/\.|\/\./;

function resolve(urlPath) {
  const file = path.join(ROOT, urlPath);
  if (!file.startsWith(ROOT) || PRIVATE.test(urlPath)) return null;
  const tries = urlPath.endsWith('/') ? [path.join(file, 'index.html')]
    : path.extname(file) ? [file] : [file + '.html', path.join(file, 'index.html')];
  return tries.find(f => fs.existsSync(f) && fs.statSync(f).isFile()) || null;
}

http.createServer(async (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  for (const [k, v] of Object.entries(headersFor(urlPath))) res.setHeader(k, v);

  const fn = urlPath.match(/^\/api\/([\w-]+)$/);
  if (fn && fs.existsSync(path.join(ROOT, 'api', fn[1] + '.js'))) {
    try { return await require(path.join(ROOT, 'api', fn[1] + '.js'))(req, res); }
    catch (e) { console.error(e); res.statusCode = 500; return res.end(); }
  }

  const file = resolve(urlPath);
  if (!file) {   // like Vercel: serve the custom 404 page
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    return res.end(fs.readFileSync(path.join(ROOT, '404.html')));
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
}).listen(PORT, () => console.log(`Serving ${ROOT} on http://localhost:${PORT}`));
