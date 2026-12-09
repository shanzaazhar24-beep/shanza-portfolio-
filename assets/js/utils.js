/* ==========================================================================
   utils.js — small shared helpers used by the other scripts
   ========================================================================== */

/* DOM shortcuts */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* Short message at the bottom of the screen */
function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('s');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('s'), 3200);
}

/* ---- Form validation feedback ------------------------------------------
   showError(errEl, message, field): shows the message, marks the field
   aria-invalid, links it to the message and moves focus to it.
   showError(errEl, '') clears the message and every invalid mark nearby. */
function showError(errEl, msg, field) {
  const scope = errEl.closest('form, .c') || document;
  scope.querySelectorAll('[aria-invalid="true"]').forEach(f => {
    f.removeAttribute('aria-invalid');
    if (f.getAttribute('aria-describedby') === errEl.id) f.removeAttribute('aria-describedby');
  });
  errEl.textContent = msg || '';
  if (msg && field) {
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', errEl.id);
    const target = field.matches('input, select, textarea') ? field : field.querySelector('input, select, textarea');
    if (target) target.focus();
  }
}

/* Move focus to a form step's heading so screen readers announce "Step 2 of 5 · …" */
function focusStep(fieldset) {
  const legend = fieldset && fieldset.querySelector('legend');
  if (legend) legend.focus({ preventScroll: true });
}

/* Basic email format check */
const okE = x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);

/* ---- Safe rendering ----------------------------------------------------
   Content from data.js / config.js (and later Supabase) is never parsed as
   HTML. h() builds elements; strings become text nodes, so tags or scripts
   inside data show as plain text.
     h('p', { class: 'note' }, 'Hello ', h('b', {}, name))
   Props: class, text, style (object of CSS properties), on<Event> (function),
   anything else becomes an attribute. null/false props and children are skipped. */
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'style') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter(c => c != null && c !== false));
  return e;
}

/* Icon as an element. Icon markup comes only from the fixed list in icons.js. */
const tpl = document.createElement('template');
function icon(n, s) {
  tpl.innerHTML = I(n, s);
  return tpl.content.firstElementChild;
}

/* Only allow web, email and phone links (or relative paths) — never javascript: or data: */
function safeUrl(u) {
  if (!u) return '';
  try {
    const url = new URL(String(u), document.baseURI);
    const ok = ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)
      || url.protocol === new URL(document.baseURI).protocol;   // relative path (also when opened from disk)
    return ok ? url.href : '';
  } catch (e) { return ''; }
}

/* ---- Dates (visitor's local time, not UTC) ---- */
const pad2 = n => String(n).padStart(2, '0');
/* Date → 'YYYY-MM-DD' in local time */
const localISO = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
/* 'YYYY-MM-DD' + n days → 'YYYY-MM-DD' */
const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return localISO(new Date(y, m - 1, d + n)); };
/* Whole days between two 'YYYY-MM-DD' strings */
const daysBetween = (a, b) => {
  const t = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 864e5);
};

/* Fill a .sum element with label/value rows, using textContent (safe for user input) */
function rows(el, L) {
  el.replaceChildren();
  L.forEach(([k, x]) => {
    const d = document.createElement('div'), b = document.createElement('b'), sp = document.createElement('span');
    b.textContent = k;
    sp.textContent = x;
    d.append(b, sp);
    el.append(d);
  });
}

/* Fade sections in as they scroll into view (elements with class .rv) */
const revealObserver = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); revealObserver.unobserve(e.target); }
}), { threshold: .08 });
