# shanza-portfolio-
Professional Full-Stack Web Developer Portfolio showcasing websites, web applications, management systems, and interactive forms.

Plain HTML, CSS and JavaScript — no build step. Open `index.html` directly in a browser, or deploy the folder as-is to Vercel.

**Back end:** connected to Supabase. The "Start a Project" form saves inquiries to the database
using the publishable key, and `/admin` is the private dashboard (Supabase Auth plus an admin list).
Vercel deployment and the optional `/api/inquiry` function are prepared but not deployed yet.
Setup, deployment and checks: **[docs/SETUP.md](docs/SETUP.md)**. Live read-only check:
`npm run check:supabase` in `tests/`.

The automated tests never contact the real project: they block Supabase and use mocks.

## Folder structure

```
index.html                  Page markup
work/                       Case-study pages: portfolio-website, hotel-management-system, quotation-calculator
404.html                    "Page not found" page (served automatically by Vercel)
admin/index.html            Private inquiries dashboard (sign-in; needs Supabase)
robots.txt                  Search-engine rules (points to the sitemap)
sitemap.xml                 Public pages for search engines (home + case studies)
site.webmanifest            App name, colours and icons (home-screen install)
vercel.json                 Vercel settings: clean URLs, security headers (CSP), caching
.vercelignore               Folders that are not uploaded to Vercel (tests, migrations, docs)
api/
├── inquiry.js              Vercel function POST /api/inquiry: validates, spam/rate checks, saves to Supabase
└── _lib/inquiry.js         Server-side validation rules (not a route)
supabase/
├── migrations/             Database tables + Row Level Security (run once in Supabase)
└── README.md
docs/SETUP.md               Account setup, environment variables and deployment checklist
docs/CONTENT.md             Adding your CV, links, portrait, screenshots, testimonials; changing the domain
assets/
├── icons/                  favicon.svg, apple-touch-icon.png, icon-192/512.png
├── fonts/                  Plus Jakarta Sans (self-hosted, SIL Open Font License)
├── img/                    og-image.png (social share preview, 1200×630)
│   └── work/               Case-study screenshots of this site (npm run shots)
├── css/
│   ├── base.css            Colors & theme tokens, reset, typography, layout helpers
│   ├── components.css      Buttons, cards, tags, forms, dialog, FAQ accordion, toast
│   ├── sections.css        Header, hero, about, tools, services, case studies, demos, how I work, form, footer + mobile rules
│   ├── work.css            Case-study pages only
│   └── admin.css           Extra layout for the admin page only
└── js/
    ├── config.js           ✏️  Your email, social links, CV, Supabase settings
    ├── data.js             ✏️  All page content: tools, skills, services, projects, process, FAQ, testimonials…
    ├── icons.js            SVG icons
    ├── logos.js            Brand logos for the tools section (Simple Icons, CC0)
    ├── utils.js            Shared helpers: safe rendering h(), safeUrl(), local dates, toast, motion moments
    ├── api.js              Back-end calls: Vercel endpoint, direct Supabase, or not connected
    ├── theme.js            System / Light / Dark switch
    ├── nav.js              Mobile menu, active link, back-to-top, phone "Start a project" bar
    ├── page.js             Case-study pages: footer year
    ├── render.js           Builds sections from data.js, wires links from config.js
    ├── projects.js         Project filter, cards and details dialog
    ├── inquiry-form.js     "Start a Project" 5-step form
    ├── admin.js            Admin dashboard: sign-in, inquiry list, filters, details, status
    └── demos/              Live demos: tabs, multi-step form, quote calculator, booking, dashboard
tests/                      Browser tests (separate from the site; nothing in the page loads them)
├── specs/regression.spec.js   One test group per fixed bug
├── specs/demos.spec.js        Validation and behaviour of every form, demo and link
├── specs/responsive.spec.js   320–1440px × dark/light: overflow, layout, console errors
├── specs/a11y.spec.js         axe-core WCAG 2.2 AA scans + keyboard/screen-reader checks
├── specs/seo-perf.spec.js     Meta tags, icons, structured data, sitemap, 404, no-JS, page weight
├── specs/backend.spec.js      CSP + headers, migration, API function, form back-end modes, admin (all mocked)
├── specs/design.spec.js       Touch targets, button system, type scale, focus, content visible without JS
├── specs/layout.spec.js       Tools, services, How I work, phone row and bar, form and thank-you
├── specs/work.spec.js         Case-study pages: links, images, axe, overflow, theme
├── tools/generate-images.js   Rebuilds og-image and icons (npm run images)
├── tools/case-shots.js        Rebuilds the case-study screenshots (npm run shots, with the server running)
├── tools/check-supabase.js    Read-only check of the live Supabase project (npm run check:supabase)
└── server.js                  Local stand-in for Vercel (vercel.json headers, clean URLs, /api functions)
```

## Common edits

| To change… | Edit |
|---|---|
| Email, GitHub, LinkedIn, WhatsApp, CV link | `assets/js/config.js` |
| Projects (add `live`, `gh`, `shot` URLs) | `PJ` in `assets/js/data.js` |
| Tools, skills, services, process, FAQ | `assets/js/data.js` |
| Case-study pages | `work/*.html` |
| Testimonials (section appears once filled) | `TESTI` in `assets/js/data.js` |
| Colors | Tokens at the top of `assets/css/base.css` |
| Portrait, CV, screenshots, own domain | Step by step in [docs/CONTENT.md](docs/CONTENT.md) |
| Share image / icons | Edit `tests/tools/generate-images.js`, then `npm run images` in `tests/` |

Scripts load with `defer` in the order listed in `index.html`; `config.js`, `data.js`, `icons.js` and `utils.js` must stay first.

**Content-Security-Policy:** `vercel.json` only allows scripts from the site itself plus the small
theme script in `<head>`, identified by its hash. If you edit that inline script, update the
`sha256-…` value in `vercel.json` (`npm test` fails and prints the mismatch if you forget). Don't add
other inline `<script>` blocks, `style="…"` attributes or `onclick="…"` attributes — put code in
`assets/js/` and styles in `assets/css/`.

## Safe rendering

Text from `data.js` and `config.js` is always inserted as text with `h()` (never as HTML), and links go through `safeUrl()`, which refuses `javascript:` and `data:` URLs. Keep using these when adding content — they are what makes it safe to load projects or testimonials from a database later.

## Accessibility

Keep these when changing the page: the skip link, `required` on required fields, `showError()` for
validation messages (marks the field, links the message, moves focus), `aria-pressed` on filters and the
tab pattern in `demos/tabs.js`. `tests/specs/a11y.spec.js` scans the page with axe-core and fails on any
WCAG 2.2 AA violation.

## Running the tests

Requires Node.js 18+. From the `tests` folder:

```bash
npm install
npx playwright install chromium
npm test
```

