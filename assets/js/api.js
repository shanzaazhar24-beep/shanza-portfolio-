/* ==========================================================================
   api.js — every call to the back end lives here, so switching from
   direct Supabase to a Vercel API route later only changes this file.
   ========================================================================== */

/* True once CFG.supabaseUrl and CFG.supabaseKey are filled in */
const isBackendReady = () => Boolean(CFG.supabaseUrl && CFG.supabaseKey);

/* Save one "Start a Project" inquiry. Throws if the request fails. */
async function submitInquiry(data) {
  const r = await fetch(CFG.supabaseUrl + '/rest/v1/inquiries', {
    method: 'POST',
    headers: {
      apikey: CFG.supabaseKey,
      Authorization: 'Bearer ' + CFG.supabaseKey,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify(data)
  });
  if (!r.ok) throw new Error(r.status);
}
