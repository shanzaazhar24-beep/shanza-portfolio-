/* POST /api/inquiry — Vercel serverless function (Node.js runtime).
   Checks the inquiry on the server, then inserts it into Supabase with the
   secret key, which stays in Vercel's environment variables and never
   reaches the browser.

   Environment variables (Vercel → Project → Settings → Environment Variables):
     SUPABASE_URL              https://YOUR-PROJECT.supabase.co
     SUPABASE_SECRET_KEY       secret key (sb_secret_…) or legacy service_role key
     ALLOWED_ORIGINS           optional, comma-separated, e.g. https://example.com,https://www.example.com
   Until SUPABASE_URL and SUPABASE_SECRET_KEY are set it answers 503. */

const { validateInquiry } = require('./_lib/inquiry');

const MAX_BYTES = 20 * 1024;
const WINDOW_MS = 10 * 60 * 1000, MAX_PER_WINDOW = 5;
const hits = new Map();   // best-effort rate limit per warm instance (see docs/SETUP.md)

function send(res, status, body, extra = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}

/* Vercel parses JSON bodies into req.body; plain Node (the test server) does not */
async function readBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') return JSON.parse(req.body);
    if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString('utf8'));
    return req.body;
  }
  let size = 0; const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BYTES) throw Object.assign(new Error('too large'), { status: 413 });
    chunks.push(c);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null');
}

function rateLimited(ip, now = Date.now()) {
  const recent = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

/* New secret keys (sb_secret_…) go only in "apikey"; legacy JWT keys in both headers */
function supabaseHeaders(key) {
  const hd = { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
  if (!key.startsWith('sb_')) hd.Authorization = 'Bearer ' + key;
  return hd;
}

async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });

  const allowed = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (allowed.length && !allowed.includes(req.headers.origin)) return send(res, 403, { error: 'Forbidden.' });

  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Send JSON.' });
  if (Number(req.headers['content-length']) > MAX_BYTES) return send(res, 413, { error: 'Request too large.' });

  let body;
  try { body = await readBody(req); } catch (e) { return send(res, e.status || 400, { error: e.status ? 'Request too large.' : 'Invalid JSON.' }); }

  /* Spam trap: the hidden form field is only ever filled in by bots */
  if (body && typeof body === 'object' && body.hp_field) return send(res, 200, { ok: true });

  const { row, error, field } = validateInquiry(body);
  if (error) return send(res, 400, { error, field });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  if (rateLimited(ip)) return send(res, 429, { error: 'Too many requests. Please try again later.' }, { 'Retry-After': '600' });

  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) return send(res, 503, { error: 'The inquiry form is not connected yet.' });

  try {
    const r = await fetch(url + '/rest/v1/inquiries', { method: 'POST', headers: supabaseHeaders(key), body: JSON.stringify(row) });
    if (!r.ok) {
      console.error('Supabase insert failed', r.status, await r.text().catch(() => ''));
      return send(res, 502, { error: 'Could not save the inquiry.' });
    }
  } catch (e) {
    console.error('Supabase unreachable', e.message);
    return send(res, 502, { error: 'Could not save the inquiry.' });
  }
  return send(res, 201, { ok: true });
}

module.exports = handler;
module.exports._hits = hits;   // for tests
