/* Server-side checks for one "Start a Project" inquiry.
   Mirrors the browser checks in assets/js/inquiry-form.js and the database
   constraints in supabase/migrations. Files in api/_lib are not routes. */

const LIMITS = {
  name: [2, 100], email: [3, 254], phone: [0, 30], company: [0, 120],
  project_type: [1, 60], description: [10, 5000], features: [0, 5000],
  existing_url: [0, 500], budget: [1, 60]
};
const REQUIRED = {
  name: 'Please enter your full name.', email: 'Please enter a valid email address.',
  project_type: 'Please choose a project type.', budget: 'Please select an estimated budget.',
  description: 'Please describe your project (at least 10 characters).'
};

const str = x => (typeof x === 'string' ? x.trim() : '');
const okEmail = x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
const okPhone = x => /^\+?[\d\s()-]{7,20}$/.test(x);
const okSite = x => { try { const u = new URL(x); return /^https?:$/.test(u.protocol) && u.hostname.includes('.'); } catch (e) { return false; } };
const okDate = x => {   // real calendar date in YYYY-MM-DD (2026-02-31 is refused)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const d = new Date(x + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === x;
};

/* Earliest acceptable completion date: yesterday in UTC, so a visitor
   whose local "today" is behind UTC is never refused. */
function minDate(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
  return d.toISOString().slice(0, 10);
}

/* Returns { row } with only the allowed columns, or { error, field }. */
function validateInquiry(body, now = new Date()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Invalid request.', field: null };
  const row = {};
  for (const k of Object.keys(LIMITS)) row[k] = str(body[k]);
  if (row.existing_url && !/^https?:\/\//i.test(row.existing_url)) row.existing_url = 'https://' + row.existing_url;

  for (const [k, [min, max]] of Object.entries(LIMITS)) {
    const n = row[k].length;
    if (n > max) return { error: `The ${k.replace('_', ' ')} field is too long (${max} characters at most).`, field: k };
    if (n < min) return { error: REQUIRED[k], field: k };
  }
  if (!okEmail(row.email)) return { error: 'Please enter a valid email address.', field: 'email' };
  if (row.phone && !okPhone(row.phone)) return { error: 'Please enter a valid phone number, or leave it empty.', field: 'phone' };
  if (row.existing_url && !okSite(row.existing_url)) return { error: 'Please enter a valid website address.', field: 'existing_url' };

  row.flexible_timeline = body.flexible_timeline === true;
  const date = str(body.completion_date);
  if (date) {
    if (!okDate(date)) return { error: 'Please choose a valid completion date.', field: 'completion_date' };
    if (date < minDate(now)) return { error: 'Please choose a completion date that is today or later.', field: 'completion_date' };
  }
  row.completion_date = date || null;
  if (!row.completion_date && !row.flexible_timeline) return { error: 'Please choose a date or tick “timeline is flexible”.', field: 'completion_date' };

  /* Optional text columns: store NULL rather than '' */
  for (const k of ['phone', 'company', 'features', 'existing_url']) if (!row[k]) row[k] = null;
  return { row };
}

module.exports = { validateInquiry, minDate, LIMITS };
