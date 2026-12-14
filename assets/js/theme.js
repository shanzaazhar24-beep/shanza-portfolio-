/* ==========================================================================
   theme.js — System / Light / Dark switch.
   The starting theme is set earlier by a tiny inline script in <head>
   (saved choice, otherwise the device setting), so the page never flashes
   the wrong theme. Choices are saved as localStorage.theme = 'light' | 'dark';
   "System" removes the saved choice, and the page then follows the device
   setting, including when it changes.
   The theme button opens a small panel with the three options.
   ========================================================================== */
(() => {
  const root = document.documentElement;
  const btn = $('#theme');
  const OPTIONS = [['system', 'System', 'monitor'], ['light', 'Light', 'sun'], ['dark', 'Dark', 'moon']];
  const NAMES = { system: 'System', light: 'Light', dark: 'Dark' };
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;

  const saved = () => { try { const t = localStorage.getItem('theme'); return t === 'light' || t === 'dark' ? t : 'system'; } catch (e) { return 'system'; } };
  const device = () => (mq && mq.matches ? 'light' : 'dark');

  /* Panel: built here so every page with a #theme button gets it */
  const wrap = h('span', { class: 'tw' });
  btn.replaceWith(wrap);
  const panel = h('div', { class: 'tmenu', id: 'tmenu', role: 'group', 'aria-label': 'Colour theme', hidden: true },
    OPTIONS.map(([v, label, ic]) => h('button', { type: 'button', id: 'theme-' + v, 'data-t': v }, icon(ic, 18), label)));
  wrap.append(btn, panel);
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'tmenu');

  /* The button shows the current choice; the options mark it as pressed */
  const show = () => {
    const choice = saved();
    root.dataset.theme = choice === 'system' ? device() : choice;
    btn.innerHTML = I(OPTIONS.find(o => o[0] === choice)[2], 20);
    btn.setAttribute('aria-label', `Theme: ${NAMES[choice]}${choice === 'system' ? ' (' + root.dataset.theme + ')' : ''}. Change theme`);
    $$('#tmenu button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === choice)));
  };

  const open = state => {
    panel.hidden = !state;
    btn.setAttribute('aria-expanded', String(state));
    if (state) (panel.querySelector('[aria-pressed="true"]') || panel.querySelector('button')).focus();
  };

  btn.onclick = () => open(panel.hidden);
  panel.onclick = e => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    try { b.dataset.t === 'system' ? localStorage.removeItem('theme') : localStorage.setItem('theme', b.dataset.t); } catch (err) {}
    show();
    open(false);
    btn.focus();
  };
  wrap.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); open(false); btn.focus(); }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !panel.hidden) {   // move between the options
      e.preventDefault();
      const bs = [...panel.querySelectorAll('button')];
      const i = bs.indexOf(document.activeElement);
      bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus();
    }
  });
  document.addEventListener('click', e => { if (!panel.hidden && !wrap.contains(e.target)) open(false); });
  wrap.addEventListener('focusout', e => { if (!panel.hidden && !wrap.contains(e.relatedTarget)) open(false); });

  /* Follow the device setting while "System" is chosen */
  if (mq) mq.addEventListener('change', () => { if (saved() === 'system') show(); });

  show();
})();
