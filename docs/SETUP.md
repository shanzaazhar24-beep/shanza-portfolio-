# Back end and deployment setup

The site is ready to deploy, but nothing is connected yet: no account, key or domain has been
added. Follow these steps when you are ready. Until then the site works fully, and the
"Start a Project" form offers to send the same inquiry from the visitor's email app.

**Never put a secret key in any file in this repository.** Only the *publishable* Supabase key may go
in `assets/js/config.js`. The *secret* key goes only into Vercel's environment variables.

---

## What you need

| Account / item | Used for | Cost |
|---|---|---|
| Supabase project | Database for inquiries, admin login | Free plan is enough |
| Vercel account, connected to this GitHub repository | Hosting, `/api/inquiry` function, security headers | Free (Hobby) plan is enough |
| A domain (optional) | Your address, e.g. `yourname.dev`; needed for canonical/sitemap tags | Paid yearly |
| Your own content | CV PDF, GitHub and LinkedIn URLs, WhatsApp number, profile photo, project links and screenshots | — |

---

## 1. Supabase: database

1. Create a project at supabase.com. Pick a region close to your visitors and save the database password somewhere safe.
2. Open **SQL Editor** → **New query**, paste all of
   `supabase/migrations/20261207000000_inquiries.sql`, and click **Run**. This creates:
   - `inquiries`: one row per form submission (`status`: new / pending / completed / archived)
   - `admin_users`: the list of accounts allowed to use the admin dashboard
   - Row Level Security: visitors can **only add** inquiries; only admins can read, update or delete them
3. Open **Project Settings → API Keys** and note:
   - the **Project URL** (`https://xxxx.supabase.co`)
   - the **publishable** key (`sb_publishable_…`, or the legacy `anon` key): safe to put in the page
   - the **secret** key (`sb_secret_…`, or the legacy `service_role` key): server only, never in the page or in git

## 2. Supabase: your admin login

1. **Authentication → Users → Add user → Create new user**: enter your email and a strong password, and tick *Auto confirm*.
2. **Authentication → Sign In / Providers**: turn **off** "Allow new users to sign up".
   Nobody else can see inquiries even with sign-ups on, because they aren't on the admin list, but there is no reason to allow sign-ups.
3. In **SQL Editor**, add yourself to the admin list (use the same email as in step 1):
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'YOUR-LOGIN-EMAIL';
   ```

## 3. Vercel: deploy

1. At vercel.com: **Add New → Project → Import** this GitHub repository.
2. Framework preset: **Other**. Leave Build Command and Output Directory empty, because the site has no build step.
3. **Settings → Environment Variables** (Production and Preview):

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | your Project URL |
   | `SUPABASE_SECRET_KEY` | the **secret** key (for a legacy key you may use `SUPABASE_SERVICE_ROLE_KEY` instead) |
   | `ALLOWED_ORIGINS` | optional: your live address(es), comma-separated, e.g. `https://yourname.dev,https://www.yourname.dev` |

4. Deploy. `vercel.json` adds the security headers; `.vercelignore` keeps `tests/`, `supabase/` and `docs/` off the live site.
5. Choose which branch goes live under **Settings → Git → Production Branch**. Everything in this
   project was built on `claude/sleepy-pascal-kdbqaq`; review it and merge it into `main` yourself when you are happy.

## 4. Connect the page

**Status: done.** `assets/js/config.js` holds the project URL and the publishable key, and
`inquiryEndpoint` is empty. The form therefore saves straight to Supabase with the publishable key.
Row Level Security lets visitors add inquiries and nothing else. The admin dashboard signs in with
Supabase Auth.

**Later, after deploying on Vercel** (recommended, for server-side checks, the spam trap and a rate limit):

1. With automatic API access for new tables disabled, give the Vercel function's role permission to
   add inquiries. Run this once in the SQL Editor; it changes permissions only:
   ```sql
   grant usage on schema public to anon, authenticated, service_role;
   grant insert (name, email, phone, company, project_type, description, features,
                 existing_url, budget, completion_date, flexible_timeline)
     on public.inquiries to service_role;
   ```
2. Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in Vercel (step 3).
3. In `config.js`, set `inquiryEndpoint: '/api/inquiry'` and commit.

Never put the secret key in `config.js` or any other file. Only the publishable key belongs there.

## 5. Check it works

1. **Read-only health check.** From the `tests` folder, run `npm run check:supabase`. Using only the
   publishable key, it confirms that visitors cannot read, change or delete inquiries or see the admin
   list, that they can add one, and that the sign-in service answers. It saves nothing.
2. Submit a test inquiry on the site. You should see "Thank you!".
3. Open `/admin` and sign in with your admin login. The inquiry should be listed. Change its status, then sign out.
4. If someone reads `https://YOUR-PROJECT.supabase.co/rest/v1/inquiries?select=*` with the publishable
   key, they must get **permission denied (401)**, because visitors cannot read inquiries.

## 6. After you have a domain

- **Vercel → Settings → Domains**: add the domain.
- `index.html`: add `<link rel="canonical" href="https://YOUR-DOMAIN/">` and `<meta property="og:url" …>`
  (see the comment in `<head>`), and make `og:image`/`twitter:image` absolute URLs.
- Create `sitemap.xml` and add the `Sitemap:` line to `robots.txt` (see the comment there).
- Set `ALLOWED_ORIGINS` in Vercel to the new address.
- **Supabase → Authentication → URL Configuration**: set Site URL to your domain (used in password-reset emails).

---

## Security notes

- **Content-Security-Policy** (`vercel.json`): scripts may come only from the site plus the inline
  theme script, which is allowed by its hash. If you edit that script in `index.html`, `404.html` or
  `admin/index.html`, update the hash. `npm test` (in `tests/`) fails and shows the new value.
  The policy allows `connect-src https://*.supabase.co`. If you later add other services (analytics,
  email), add their addresses to the policy.
- **Admin page** is `noindex`, uncached and not linked from the site. Its protection is the database
  (RLS + `admin_users`), not the page: without an admin login it shows nothing. The session is kept in
  `sessionStorage` and ends when the tab closes.
- **Rate limit** in `api/inquiry.js` is per server instance (best effort). For a hard limit, add a
  rate-limit rule for `/api/inquiry` in **Vercel → Firewall**.
- **Keys**: if a secret key is ever exposed, rotate it in Supabase (**API Keys**) and update the
  Vercel variable.

## Possible next steps

- Email notification for each new inquiry, e.g. a Supabase Database Webhook to an email service such as Resend. That needs its own account and API key.
- Load projects and testimonials from Supabase tables so the admin can edit them. The page already renders everything as text with `h()`, so database content is safe to show.
- Vercel Web Analytics (enable in the dashboard; add its script host to the CSP).
