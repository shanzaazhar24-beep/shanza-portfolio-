/* ==========================================================================
   api.js — every call to the back end lives here.
   Which back end is used depends on config.js:
     • CFG.inquiryEndpoint set  → POST to that URL (the Vercel function in
       api/inquiry.js, e.g. '/api/inquiry'). Recommended: validation and
       spam checks run on the server, and no database key is in the page.
     • otherwise supabaseUrl + supabaseKey set → insert straight into
       Supabase with the public key (Row Level Security only lets visitors
       add inquiries, never read them).
     • neither → not connected: the form offers a pre-filled email instead.
   ========================================================================== */

const backendMode = () => CFG.inquiryEndpoint ? 'endpoint'
  : (CFG.supabaseUrl && CFG.supabaseKey ? 'supabase' : 'none');
const isBackendReady = () => backendMode() !== 'none';

/* Supabase REST headers. New-style keys (sb_publishable_…) go only in "apikey";
   legacy JWT keys also go in Authorization. A signed-in user's token always does. */
function sbHeaders(token) {
  const hd = { apikey: CFG.supabaseKey, 'Content-Type': 'application/json' };
  const bearer = token || (CFG.supabaseKey.startsWith('sb_') ? '' : CFG.supabaseKey);
  if (bearer) hd.Authorization = 'Bearer ' + bearer;
  return hd;
}
const sbUrl = path => CFG.supabaseUrl.replace(/\/+$/, '') + path;

/* Save one "Start a Project" inquiry. Throws if the request fails. */
async function submitInquiry(data) {
  const mode = backendMode();
  if (mode === 'none') throw new Error('not configured');
  const r = mode === 'endpoint'
    ? await fetch(CFG.inquiryEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data)
    })
    : await fetch(sbUrl('/rest/v1/inquiries'), {
      method: 'POST',
      headers: { ...sbHeaders(), Prefer: 'return=minimal' },
      body: JSON.stringify(data)
    });
  if (!r.ok) throw new Error(String(r.status));
}
