/* ==========================================================================
   demos/booking.js — demo 3: hotel booking (illustrative prices, nothing saved)
   Dates use the visitor's local calendar day, not UTC.
   ========================================================================== */
(() => {
  const today = localISO();
  const R = { 'Standard Room': 8000, 'Deluxe Room': 12000, 'Family Suite': 18000 };   // PKR per night
  const m = $('#bm'), bi = $('#bi'), bo = $('#bo');

  bi.min = today;
  bo.min = addDays(today, 1);
  /* Check-out must be at least one night after check-in */
  bi.addEventListener('change', () => {
    bo.min = addDays(bi.value && bi.value >= today ? bi.value : today, 1);
    if (bo.value && bo.value < bo.min) bo.value = '';
  });

  $('#br').replaceChildren(h('option', { value: '' }, 'Select room…'), ...Object.keys(R).map(k => h('option', {}, k)));

  $('#bk1').onclick = () => {
    const i = bi.value, o = bo.value, r = $('#br').value, n = $('#bn').value.trim(), e = $('#be').value.trim();
    $('#bsum').hidden = true;
    const fail = (msg, field) => showError(m, msg, field);
    if (!i || !o) return fail('Choose your check-in and check-out dates.', i ? bo : bi);
    if (i < today) return fail('Check-in can’t be in the past.', bi);
    const nt = daysBetween(i, o);   // nights
    if (!(nt > 0)) return fail('Choose a check-out date after your check-in date.', bo);
    if (!r) return fail('Please select a room.', $('#br'));
    if (n.length < 2 || !okE(e)) return fail('Enter your name and a valid email.', n.length < 2 ? $('#bn') : $('#be'));
    showError(m, '');
    rows($('#bs'), [
      ['Room', r],
      ['Dates', i + ' to ' + o + ' (' + nt + ' night' + (nt > 1 ? 's' : '') + ')'],
      ['Guests', $('#bg').value],
      ['Guest', n],
      ['Demo total', 'PKR ' + (R[r] * nt).toLocaleString('en-US')]
    ]);
    $('#bsum').hidden = false;
    $('#bk2').focus({ preventScroll: true });
  };

  $('#bk2').onclick = () => {
    $('#bsum').hidden = true;
    $('#bk1').focus({ preventScroll: true });   // keep keyboard focus inside the demo
    toast('Demo booking confirmed. Nothing was saved or sent.');
  };
})();
