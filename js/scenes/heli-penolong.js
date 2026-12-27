/* Heli Penolong: adegan layar & panel kabinet untuk beranda SUPIS GAME. */
(function () {
  'use strict';

  const { WIDE, STICK, at, buttons } = Supis.scenes.kit;

  function heliScene() {
    const rain = '<path d="M0 0L-4 12" stroke="#bae6fd" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>';
    const cloud = '<path d="M-20 5a6 6 0 0 1 3-11q3-8 12-7 5-5 12-1 7 0 6 7 6 2 5 7 0 5-6 5z" fill="#e2f1ff" opacity=".32"/>';
    return (
      '<defs>' +
      '<linearGradient id="sc-heli-sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#153859"/>' +
      '<stop offset="56%" stop-color="#3e789c"/>' +
      '<stop offset="100%" stop-color="#f2b578"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<rect ' + WIDE + ' fill="url(#sc-heli-sky)"/>' +
      at([[28, 24], [156, 30], [-48, 34], [244, 28]], cloud) +
      at([[24, 18], [58, 30], [92, 16], [132, 26], [172, 20], [42, 66], [156, 62]], rain) +
      // Bukit gelap di kejauhan
      '<path d="M-120 116Q-40 82 32 106T164 98T320 110V225H-120Z" fill="#1d354f" opacity=".75"/>' +
      // Air banjir bergelombang
      '<path d="M-120 122Q-60 114 0 122T120 122T240 122T320 122V225H-120Z" fill="#0f5d7a"/>' +
      '<path d="M-120 132Q-50 126 20 132T160 132T320 132" fill="none" stroke="#7dd3fc" stroke-width="2" opacity=".55"/>' +
      // Rumah terendam banjir dengan atap genteng & warga melambai di kiri
      '<g transform="translate(86 122)">' +
      '<rect x="-20" y="-12" width="40" height="16" fill="#e2d4be" stroke="#1e293b" stroke-width="1.8"/>' +
      '<polygon points="-25,-10 0,-26 25,-10" fill="#c2410c" stroke="#1e293b" stroke-width="1.8"/>' +
      '<circle cx="0" cy="-33" r="4.2" fill="#fde047" stroke="#1e293b" stroke-width="1.4"/>' +
      '<path d="M0-29v9M0-26l-6-5M0-26l6-5" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>' +
      '</g>' +
      // Landasan pendaratan H di kanan
      '<g transform="translate(168 122)">' +
      '<rect x="-24" y="-8" width="48" height="12" rx="2" fill="#334155" stroke="#0f172a" stroke-width="1.8"/>' +
      '<rect x="-20" y="-8" width="40" height="3" fill="#facc15"/>' +
      '<text x="0" y="1" text-anchor="middle" font-size="9" font-weight="700" fill="#facc15">H</text>' +
      '</g>' +
      // Tali penyelamat turun dari helikopter ke warga
      '<path d="M86 58V88" stroke="#fef08a" stroke-width="2" stroke-dasharray="3 2"/>' +
      // Helikopter penyelamat (.mv bergerak saat disorot)
      '<g transform="translate(86 46) rotate(4)"><g class="mv">' +
      '<path d="M-14 14h34m-28-6v6m18-6v6" fill="none" stroke="#e2e8f0" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M-10-4-34-6-37-15-31-15-28-8-10 1Z" fill="#b91c1c" stroke="#450a0a" stroke-width="1.5"/>' +
      '<ellipse cx="2" cy="0" rx="20" ry="11" fill="#dc2626" stroke="#450a0a" stroke-width="1.8"/>' +
      '<rect x="-14" y="1" width="32" height="3.5" fill="#ffffff"/>' +
      '<path d="M4-8Q17-7 19 0H4Z" fill="#7dd3fc" stroke="#450a0a" stroke-width="1.4"/>' +
      '<circle cx="-5" cy="-2" r="4" fill="#ffffff"/>' +
      '<path d="M-5-4.5v5M-7.5-2h5" stroke="#dc2626" stroke-width="1.6"/>' +
      '<path d="M0-11v-7M-34-18h68" stroke="#0f172a" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="-34" cy="-10" r="5" fill="none" stroke="#e2e8f0" stroke-width="1.5"/>' +
      '</g></g>'
    );
  }

  Supis.scenes.define('heli-penolong', {
    screen: heliScene,
    panel: STICK + buttons([[134, '#38bdf8'], [166, '#ef4444']]),
  });
})();
