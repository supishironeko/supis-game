/* Layang Raja: adegan layar & panel kabinet untuk beranda SUPIS GAME. */
(function () {
  'use strict';

  const { WIDE, STICK, at, buttons } = Supis.scenes.kit;

  function layangScene() {
    const cloud = '<path d="M-18 5a6 6 0 0 1 3-11q3-8 12-7 5-5 12-1 7 0 6 7 6 2 5 7 0 5-6 5z" fill="#fff2dc" opacity=".45"/>';
    const spark = '<path d="M-7 0Q0-1 0-7Q1 0 7 0Q0 1 0 7Q-1 0-7 0" fill="#fff7b8"/>';
    return (
      '<defs>' +
      '<linearGradient id="sc-layang-sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#2c3570"/>' +
      '<stop offset="54%" stop-color="#d86336"/>' +
      '<stop offset="100%" stop-color="#ffd074"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<rect ' + WIDE + ' fill="url(#sc-layang-sky)"/>' +
      '<circle cx="148" cy="108" r="28" fill="#ffe699" opacity=".9"/>' +
      '<circle cx="148" cy="108" r="42" fill="#ffd27d" opacity=".28"/>' +
      at([[34, 34], [156, 46], [-42, 48], [244, 38]], cloud) +
      // Kawanan burung kecil di kejauhan
      '<path d="M126 30q4-4 8 0q4-4 8 0M144 37q3-3 6 0q3-3 6 0" fill="none" stroke="#3b1d2e" stroke-width="1.6" stroke-linecap="round" opacity=".65"/>' +
      // Benang gelasan melengkung saling bersilangan
      '<path d="M46 150Q66 106 78 52" fill="none" stroke="#fff7e2" stroke-width="2.2"/>' +
      '<path d="M168 150Q110 100 132 42" fill="none" stroke="#ffd4d4" stroke-width="2"/>' +
      // Percikan api gesekan benang tepat di titik silang
      '<g transform="translate(103 96)">' + spark + '<circle r="3" fill="#ff9f2e"/></g>' +
      // Layangan lawan di kanan
      '<g transform="translate(134 42) rotate(16)">' +
      '<path d="M0 16q6 10-4 20t4 16" fill="none" stroke="#ffd166" stroke-width="2" stroke-linecap="round"/>' +
      '<polygon points="0,-16 14,-2 0,16 -14,-2" fill="#3152a8" stroke="#131c42" stroke-width="2"/>' +
      '<polygon points="0,-16 14,-2 0,2 -14,-2" fill="#5ce1e6" opacity=".85"/>' +
      '</g>' +
      // Layangan pemain (.mv bergerak saat disorot)
      '<g transform="translate(76 50) rotate(-18)"><g class="mv">' +
      '<path d="M0 19q-7 12 4 22t-5 18" fill="none" stroke="#ffd166" stroke-width="2.4" stroke-linecap="round"/>' +
      '<polygon points="0,-20 18,-3 0,19 -18,-3" fill="#ff5d38" stroke="#5e170a" stroke-width="2.2"/>' +
      '<polygon points="-18,-3 0,3 18,-3 0,19" fill="#ffd166"/>' +
      '<polygon points="0,-20 9,-3 0,3 -9,-3" fill="#fff6e0"/>' +
      '<path d="M0-19V18M-16-3q16-5 32 0" fill="none" stroke="#fff9eb" stroke-width="1.2" opacity=".7"/>' +
      '</g></g>' +
      // Siluet genteng kampung Nusantara & pohon kelapa di bawah
      '<path d="M-120 136l26-14 26 14h24l24-15 24 15h14l26-16 26 16h24q10-18 20 0h26l22-14 22 14h32l24-15 24 15v90h-440z" fill="#23142b"/>' +
      '<path d="M24 132q2-18 8-30m0 0q-10-6-18-2m18 2q10-8 18-3m-18 3q-10 2-14 10m14-10q10 2 14 9" fill="none" stroke="#23142b" stroke-width="2.5" stroke-linecap="round"/>'
    );
  }

  Supis.scenes.define('layang-raja', {
    screen: layangScene,
    panel: STICK + buttons([[134, '#38bdf8'], [166, '#ff6b35']]),
  });
})();
