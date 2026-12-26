/* Kabinet Dek Naga: naga merah melingkari tiga kartu menyala di depan bulan emas. */
(function () {
  'use strict';

  const { scenes } = window.Supis;
  const { WIDE, at, buttons } = scenes.kit;

  const API = 'M0-8C.5-4 5-2.500 5 2a5 5 0 0 1-10 0c0-2 1.300-3 1.600-5 1.500.9 1.900 1.800 2 3C.2-2 .8-5 0-8z';
  const SURYA = '<circle r="4"/><path d="M0-8v3M0 8V5M-8 0h3M8 0H5M-5.600-5.600l2 2M5.600-5.600l-2 2M-5.600 5.600l2-2M5.600 5.600l-2-2" stroke="#fff6dc" stroke-width="2" stroke-linecap="round"/>';

  function card(x, y, turn, color, deep, digit, symbol) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + turn + ')">' +
      '<rect x="-20" y="-28" width="40" height="56" rx="6" fill="#1a0610" opacity=".55" transform="translate(2 4)"/>' +
      '<rect x="-20" y="-28" width="40" height="56" rx="6" fill="#f0bd62" stroke="#5a2c10" stroke-width="2"/>' +
      '<rect x="-16.500" y="-24.500" width="33" height="49" rx="4" fill="' + color + '"/>' +
      '<path d="M-16.500 8q4 6 8.200 0 4 6 8.300 0 4 6 8.200 0 4 6 8.300 0v13q0 3.500-3.500 3.500h-26q-3.500 0-3.500-3.500z" fill="' + deep + '" opacity=".6"/>' +
      '<path d="M-16.500-20q0-4.500 4-4.500h25q4 0 4 4.500v7q-16 7-33 3z" fill="#fff" opacity=".3"/>' +
      '<text y="6" text-anchor="middle" font-family="Bungee, sans-serif" font-size="24" fill="#fffaf0" stroke="' + deep + '" stroke-width="4" paint-order="stroke">' + digit + '</text>' +
      '<g transform="translate(0 16)" fill="#fff6dc">' + symbol + '</g></g>';
  }

  const BODY = 'M22 132C-6 96 40 74 74 96S136 140 166 116 176 58 140 46';

  function screen() {
    return (
      '<defs><radialGradient id="dn-sky" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#ff9a4d"/><stop offset=".4" stop-color="#a3203a"/><stop offset="1" stop-color="#24071a"/></radialGradient></defs>' +
      '<rect ' + WIDE + ' fill="url(#dn-sky)"/>' +
      '<circle cx="100" cy="60" r="50" fill="#ffd98a" opacity=".9"/><circle cx="100" cy="60" r="42" fill="#ffecb8"/>' +
      '<path d="M-120 150V112q30-22 60-6 24-26 52-4 22-16 44 2 26 14 52 0 30-20 58 0 26-18 54 0 30-16 60 4 26-14 60 6v36z" fill="#4a0f2a"/>' +
      '<g fill="none" stroke-linecap="round">' +
      '<path d="' + BODY + '" stroke="#3d0814" stroke-width="21"/><path d="' + BODY + '" stroke="#e2482f" stroke-width="15"/>' +
      '<path d="' + BODY + '" stroke="#ffcf7a" stroke-width="5" stroke-dasharray="3 4.500" transform="translate(0 3)"/></g>' +
      card(62, 78, -14, '#2a8bec', '#0b2f7a', '7', '<path d="M0-8c3 5 5 7 5 10.500a5 5 0 0 1-10 0C-5-1-3-3 0-8z"/>') +
      card(138, 80, 14, '#eda11c', '#8a4a04', '9', SURYA) +
      '<g class="mv">' + card(100, 68, 0, '#e23b2e', '#7c0f1f', '8', '<path d="' + API + '"/>') + '</g>' +
      '<g class="mv" transform="translate(140 42)">' +
      '<path d="M4-8Q18-14 26-24M14-15l10 0" fill="none" stroke="#ffe9b0" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M6-10q14-2 18 8-2 10-12 14 8 0 12 6-14 4-24-6z" fill="#ffcf7a" stroke="#3d0814" stroke-width="2"/>' +
      '<path d="M12-9Q2-15-8-9q-10-1-19 5-4 5 1 9 12 0 20 5 12 4 18-4 5-8 0-15z" fill="#e2482f" stroke="#3d0814" stroke-width="2.500" stroke-linejoin="round"/>' +
      '<path d="M-26 5l3 5 3-4 3 5 3-3" fill="#fffbe8"/><circle cx="-3" cy="-3" r="3.600" fill="#fff2a0"/><path d="M-3-6v6" stroke="#1c0a14" stroke-width="1.800"/>' +
      '<path d="M-24-2q-12-8-18 2M-24 3q-10 2-12 12" fill="none" stroke="#ffd98a" stroke-width="2" stroke-linecap="round"/></g>' +
      at([[20, 26], [178, 22], [34, 58], [186, 98], [-40, 40], [240, 50]], '<path d="M0-5l1.400 3.600L5 0 1.400 1.400 0 5-1.400 1.400-5 0l3.600-1.400z" fill="#ffe9a8"/>')
    );
  }

  scenes.define('dek-naga', {
    screen,
    panel:
      '<g stroke="var(--ink)" stroke-width="2"><rect x="38" y="5" width="13" height="18" rx="2.500" fill="#e23b2e" transform="rotate(-9 44 14)"/>' +
      '<rect x="53" y="4" width="13" height="18" rx="2.500" fill="#2a8bec"/><rect x="68" y="5" width="13" height="18" rx="2.500" fill="#eda11c" transform="rotate(9 74 14)"/></g>' +
      buttons([[112, '#5cb8ff'], [150, 'var(--coral)']]),
  });
})();
