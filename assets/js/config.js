/* ==========================================================================
   config.js — your links and settings. Edit these values.
   Any link left empty ('') shows a "not added yet" message when clicked.
   ========================================================================== */
const CFG = {
  email: 'shanzaazhar24@gmail.com',
  whatsapp: '',     // international number, digits only, e.g. '923001234567'
  github: '',       // full URL, e.g. 'https://github.com/your-username'
  linkedin: '',     // full URL
  cv: '',           // e.g. 'assets/docs/Shanza-CV.pdf'

  /* Back end (see docs/SETUP.md). Leave empty until your accounts are set up. */
  /* While inquiryEndpoint is empty, the form saves straight to Supabase with the
     publishable key below (Row Level Security only lets visitors ADD inquiries).
     After deploying on Vercel with its env vars set, '/api/inquiry' adds server checks. */
  inquiryEndpoint: '',
  supabaseUrl: 'https://yszyzitxqcjhwydlxqtz.supabase.co',
  supabaseKey: 'sb_publishable_NjiSe-YNvn0LZUVkZB4c_w_Vill6k66'   // publishable key — safe in the page. NEVER put the secret key here.
};
