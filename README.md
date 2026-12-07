# shanza-portfolio-
Professional Full-Stack Web Developer Portfolio showcasing websites, web applications, management systems, and interactive forms.

Plain HTML, CSS and JavaScript — no build step. Open `index.html` directly in a browser, or deploy the folder as-is to Vercel.

## Folder structure

```
index.html                  Page markup
404.html                    "Page not found" page (served automatically by Vercel)
robots.txt                  Search-engine rules
site.webmanifest            App name, colours and icons (home-screen install)
assets/
├── icons/                  favicon.svg, apple-touch-icon.png, icon-192/512.png
├── img/                    og-image.png (social share preview, 1200×630)
├── css/
│   ├── base.css            Colors & theme tokens, reset, typography, layout helpers
│   ├── components.css      Buttons, cards, tags, forms, dialog, FAQ accordion, toast
│   └── sections.css        Header, hero, about, skills, projects, demos, footer + mobile rules
└── js/
    ├── config.js           ✏️  Your email, social links, CV, Supabase settings
    ├── data.js             ✏️  All page content: skills, services, projects, FAQ, testimonials…
    ├── icons.js            SVG icons
    ├── utils.js            Shared helpers: safe rendering h(), safeUrl(), local dates, toast, scroll-reveal
    ├── api.js              Back-end calls (inquiry form → Supabase)
    ├── theme.js            Light/dark toggle
    ├── nav.js              Mobile menu, active link, back-to-top
    ├── render.js           Builds sections from data.js, wires links from config.js
    ├── projects.js         Project filter, cards and details dialog
    ├── inquiry-form.js     "Start a Project" 5-step form
    └── demos/              Live demos: tabs, multi-step form, quote calculator, booking, dashboard
tests/                      Browser tests (separate from the site; nothing in the page loads them)
├── specs/regression.spec.js   One test group per fixed bug
├── specs/demos.spec.js        Validation and behaviour of every form, demo and link
├── specs/responsive.spec.js   320–1440px × dark/light: overflow, layout, console errors
├── specs/a11y.spec.js         axe-core WCAG 2.2 AA scans + keyboard/screen-reader checks
├── specs/seo-perf.spec.js     Meta tags, icons, structured data, 404, no-JS, page weight
├── tools/generate-images.js   Rebuilds og-image and icons (npm run images)
└── server.js                  Tiny static server used by the tests
```

## Common edits

| To change… | Edit |
|---|---|
| Email, GitHub, LinkedIn, WhatsApp, CV link | `assets/js/config.js` |
| Projects (add `live`, `gh`, `shot` URLs) | `PJ` in `assets/js/data.js` |
| Skills, services, process, FAQ | `assets/js/data.js` |
| Testimonials (section appears once filled) | `TESTI` in `assets/js/data.js` |
| Colors | Tokens at the top of `assets/css/base.css` |
| Profile photo | Add `assets/img/profile.webp`, then follow the comment in `index.html` (hero section) |
| Share image / icons | Edit `tests/tools/generate-images.js`, then `npm run images` in `tests/` |

Scripts load with `defer` in the order listed in `index.html`; `config.js`, `data.js`, `icons.js` and `utils.js` must stay first.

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

