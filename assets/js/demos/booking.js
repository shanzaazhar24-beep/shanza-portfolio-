/* ==========================================================================
   demos/booking.js — demo 3: hotel booking (illustrative prices, nothing saved)
   ========================================================================== */
(() => {
  const t = new Date().toISOString().slice(0, 10);
  $('#bi').min = t;
  $('#bo').min = t;
  const R = { 'Standard Room': 8000, 'Deluxe Room': 12000, 'Family Suite': 18000 };   // PKR per night
  const m = $('#bm');

  $('#br').innerHTML = '<option value="">Select room…</option>' + Object.keys(R).map(k => `<option>${k}</option>`).join('');

  $('#bk1').onclick = () => {
    const i = $('#bi').value, o = $('#bo').value, r = $('#br').value, n = $('#bn').value.trim(), e = $('#be').value.trim();
    const nt = (new Date(o) - new Date(i)) / 864e5;   // nights
    if (!i || !o || !(nt > 0)) return m.textContent = 'Choose a check-out date after your check-in date.';
    if (!r) return m.textContent = 'Please select a room.';
    if (n.length < 2 || !okE(e)) return m.textContent = 'Enter your name and a valid email.';
    m.textContent = '';
    rows($('#bs'), [
      ['Room', r],
      ['Dates', i + ' to ' + o + ' (' + nt + ' night' + (nt > 1 ? 's' : '') + ')'],
      ['Guests', $('#bg').value],
      ['Guest', n],
      ['Demo total', 'PKR ' + (R[r] * nt).toLocaleString('en-US')]
    ]);
    $('#bsum').hidden = false;
  };

  $('#bk2').onclick = () => {
    $('#bsum').hidden = true;
    toast('Demo booking confirmed. Nothing was saved or sent.');
  };
})();
