/* Pancing Juara: adegan layar & panel kabinet untuk beranda SUPIS GAME. */
(function () {
  'use strict';

  const { WIDE, STICK, at, buttons } = Supis.scenes.kit;

  function pancingScene() {
    const ripple = '<ellipse rx="22" ry="5" fill="none" stroke="#d8f8ff" stroke-width="1.8" opacity=".68"/>';
    const glint = '<path d="M-5 0Q0-1 0-5Q1 0 5 0Q0 1 0 5Q-1 0-5 0" fill="#fff7c2"/>';
    return (
      '<defs>' +
      '<linearGradient id="sc-pj-sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#144e6b"/>' +
      '<stop offset="58%" stop-color="#48a8b8"/>' +
      '<stop offset="100%" stop-color="#ffd992"/>' +
      '</linearGradient>' +
      '<linearGradient id="sc-pj-water" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#197896"/>' +
      '<stop offset="55%" stop-color="#0d4a66"/>' +
      '<stop offset="100%" stop-color="#062838"/>' +
      '</linearGradient>' +
      '</defs>' +
      // Langit senja dan matahari lembut
      '<rect ' + WIDE + ' fill="url(#sc-pj-sky)"/>' +
      '<circle cx="146" cy="52" r="22" fill="#fff2b2" opacity=".92"/>' +
      '<circle cx="146" cy="52" r="34" fill="#ffd480" opacity=".28"/>' +
      // Bukit tepi danau
      '<path d="M-120 76Q-40 48 30 76T170 66T320 76V96H-120Z" fill="#0d4054" opacity=".65"/>' +
      // Permukaan dan kedalaman air
      '<rect x="-120" y="76" width="440" height="150" fill="url(#sc-pj-water)"/>' +
      // Pantulan matahari di air
      '<path d="M126 84h40M130 92h32M135 100h22M139 109h14" stroke="#ffe599" stroke-width="3" stroke-linecap="round" opacity=".55"/>' +
      // Riak air di tempat pelampung dan ikan melompat
      '<g transform="translate(124 106)">' + ripple + '<ellipse rx="12" ry="3" fill="none" stroke="#ffffff" stroke-width="1.6" opacity=".85"/></g>' +
      // Joran melengkung dari kiri bawah
      '<path d="M10 156Q36 96 86 44" fill="none" stroke="#784212" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M10 156Q36 96 86 44" fill="none" stroke="#e2a44c" stroke-width="3.2" stroke-linecap="round"/>' +
      // Senar menuju ikan melompat
      '<path d="M86 44Q112 66 122 88" fill="none" stroke="#eefcff" stroke-width="1.7"/>' +
      // Pelampung merah putih di air
      '<circle cx="104" cy="112" r="4.5" fill="#ffffff" stroke="#163547" stroke-width="1.4"/>' +
      '<path d="M99.5 112a4.5 4.5 0 0 1 9 0z" fill="#ef4444"/>' +
      // Ikan melompat berkilau (.mv bergerak saat disorot)
      '<g transform="translate(124 84) rotate(-26)"><g class="mv">' +
      '<path d="M-20 0Q-6-13 14-8Q24-2 24 0Q24 2 14 8Q-6 13-20 0Z" fill="#fbbf24" stroke="#5e2a06" stroke-width="2"/>' +
      '<path d="M-18 0L-30-9L-26 0L-30 9Z" fill="#f97316" stroke="#5e2a06" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M-4-9Q4-17 11-8" fill="#f97316" stroke="#5e2a06" stroke-width="1.6"/>' +
      '<circle cx="13" cy="-2" r="2.2" fill="#162836"/>' +
      '<path d="M-6 2Q4 6 12 2" fill="none" stroke="#fef3c7" stroke-width="2" stroke-linecap="round"/>' +
      '</g></g>' +
      // Percikan kilau air
      at([[110, 96], [142, 92], [134, 68]], glint)
    );
  }

  Supis.scenes.define('pancing-juara', {
    screen: pancingScene,
    panel: STICK + buttons([[134, '#2dd4bf'], [166, '#f59e0b']]),
  });
})();
