# Adding your own content

The site only shows facts that are already true: your projects, the tools you use and the
working demos. A few personal items were left out on purpose until you have the real thing.
This page says where each one goes. No build step is needed: edit the file, check it in a
browser, then run the tests (`npm test` in `tests/`).

Only add real material: your own photos, real screenshots of your own projects, links you
control and feedback clients actually gave. Never sample or stock content presented as yours.

## What is waiting for you

| Item | Where | Shows up when |
|---|---|---|
| CV (PDF) | `assets/docs/` + `cv` in `assets/js/config.js` | `cv` is set |
| GitHub, LinkedIn, WhatsApp | `assets/js/config.js` | each value is set |
| Portrait photo | `assets/img/portrait.webp` + one line in `index.html` | you add the line |
| Live links and code links for projects | `live` / `gh` in `PJ`, `assets/js/data.js` | each value is set |
| Screenshots for "More work" cards | `assets/img/work/` + `shot` in `PJ` | `shot` is set |
| Screenshots for the hotel and quotation case studies | `assets/img/work/` + `work/*.html` | you add the figure |
| Testimonials | `TESTI` in `assets/js/data.js` | the list has an entry |
| Own domain | see "Moving to your own domain" | — |

Anything not filled in is simply not shown: there are no empty buttons or placeholder boxes.

## CV

1. Save the PDF as `assets/docs/Shanza-CV.pdf` (create the `docs` folder inside `assets`).
2. In `assets/js/config.js` set `cv: 'assets/docs/Shanza-CV.pdf'`.

A "Download CV" link then appears under the hero buttons.

## Social and contact links

In `assets/js/config.js` set `github`, `linkedin` and `whatsapp` (a number such as
`'+92 300 1234567'`; it is turned into a wa.me link). Icons appear in the hero and in the
contact details beside the form. Leave a value empty to hide it.

## Portrait photo

Recommended: in the About section, beside the text.

1. Save a photo as `assets/img/portrait.webp`, about 800×1000 px, under 120 KB.
2. In `index.html`, in the About section, replace `<div class="hl" id="hl"></div>` with:

   ```html
   <div><img class="portrait" src="assets/img/portrait.webp" alt="Shanza" width="800" height="1000" loading="lazy" decoding="async"><div class="hl" id="hl"></div></div>
   ```

The `.portrait` style is already in `assets/css/sections.css`. The hero keeps the admin
dashboard preview, which shows real work; a comment there points back to this page.

## Projects: links and screenshots

Projects live in `PJ` in `assets/js/data.js`. Each one can have:

- `live` — the website address, e.g. `'https://example-restaurant.com'`
- `gh` — the code on GitHub
- `shot` — a screenshot, e.g. `'assets/img/work/restaurant.jpg'`

Screenshots: 1280×800 px (16:10), JPEG quality about 80, under 150 KB. The card shows the top
of the image. Projects with a `cs` value are case studies and have their own page under `work/`.

## Case-study pages

`work/hotel-management-system.html` and `work/quotation-calculator.html` describe only what is
in `data.js`. When you have real screenshots, copy a figure from `work/portfolio-website.html`:

```html
<figure class="cs-shot cs-shot-wide"><img src="../assets/img/work/hotel-dashboard.jpg" alt="Describe what the screenshot shows" width="1280" height="800" loading="lazy" decoding="async"></figure>
```

Results (bookings handled, time saved and so on) can be added once the client confirms them.

The portfolio case study uses screenshots of this site. To refresh them after a design change,
start the test server (`node server.js` in `tests/`) and run `npm run shots` in another terminal.
They show the admin dashboard with fictional sample inquiries, never real data.

## Testimonials

Add genuine feedback only, with the client's permission:

```js
const TESTI=[{q:'What the client said',n:'Client name',r:'Role or business'}];
```

The "Client feedback" section appears as soon as the list has an entry.

## Budget currency

The inquiry form's budget ranges are in Pakistani rupees, with a note for visitors outside
Pakistan. To change the ranges, edit the `<select id="budget">` options in `index.html`; the
admin dashboard shows whatever text was chosen.

## Moving to your own domain

The live address `https://shanza-portfolio-seven.vercel.app` appears in:

- `index.html` — `canonical`, `og:url`, `og:image`, `twitter:image` and the JSON-LD block
- `work/*.html` — the same tags on each case study
- `sitemap.xml` and the `Sitemap:` line in `robots.txt`
- `tests/specs/seo-perf.spec.js` and `tests/specs/work.spec.js` (the `SITE` checks)

Replace it everywhere, then run the tests.

## Share image and icons

Edit the text in `tests/tools/generate-images.js`, then run `npm run images` in `tests/`
(`npm run images -- all` also rebuilds the icons).
