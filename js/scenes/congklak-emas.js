/* Adegan kabinet beranda untuk Congklak Emas. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = window.Supis.scenes.kit;

  function congklakScene() {
    const pit = (x, y, gold) =>
      '<circle cx="' + x + '" cy="' + y + '" r="10.5" fill="' + (gold ? '#5e3804' : '#2d1407') + '" stroke="' + (gold ? '#ffd85c' : '#b87d35') + '" stroke-width="1.8"/>' +
      '<circle cx="' + (x - 3) + '" cy="' + (y - 2) + '" r="2.6" fill="#d9974c"/>' +
      '<circle cx="' + (x + 3) + '" cy="' + (y - 1) + '" r="2.6" fill="#f2c478"/>' +
      '<circle cx="' + x + '" cy="' + (y + 3) + '" r="2.6" fill="#b56728"/>';

    let pits = '';
    const xs = [48, 74, 100, 126, 152];
    for (let i = 0; i < xs.length; i++) {
      pits += pit(xs[i], 58, i === 2);
      pits += pit(xs[i], 92, i === 2);
    }

    const glint = '<path d="M-5 0Q0-1 0-6Q1 0 5 0Q0 1 0 6Q-1 0-5 0" fill="#fff4b8"/>';

    return `
      <rect ${WIDE} fill="#1f1108"/>
      <path d="M-120 98H320V225H-120Z" fill="#140a04"/>
      <path d="M-120 26Q40 12 200 26T320 20V-75H-120Z" fill="#30190c"/>
      <path d="M18 44Q100 26 182 44Q198 75 182 106Q100 124 18 106Q2 75 18 44Z" fill="#331607" transform="translate(0 5)"/>
      <path d="M18 44Q100 26 182 44Q198 75 182 106Q100 124 18 106Q2 75 18 44Z" fill="#753d18" stroke="#e6b347" stroke-width="3"/>
      <ellipse cx="24" cy="75" rx="11" ry="22" fill="#291105" stroke="#e6b347" stroke-width="2"/>
      <ellipse cx="176" cy="75" rx="11" ry="22" fill="#291105" stroke="#ffd85c" stroke-width="2.2"/>
      ${at([[24, 66], [22, 74], [26, 82], [176, 62], [174, 70], [178, 78], [175, 86]], '<circle r="3" fill="#f5c66c"/>')}
      ${pits}
      <path d="M126 92Q152 60 176 75" fill="none" stroke="#ffd85c" stroke-width="2.2" stroke-dasharray="4 4"/>
      <g class="mv">
        <g transform="translate(152 66)">
          <circle r="6.5" fill="#ffd85c" stroke="#472304" stroke-width="1.8"/>
          <ellipse cx="-2" cy="-2" rx="2.4" ry="1.4" fill="#fffbe6"/>
        </g>
      </g>
      ${at([[100, 24], [176, 36], [28, 36], [100, 130]], glint)}`;
  }

  window.Supis.scenes.define('congklak-emas', {
    screen: congklakScene,
    panel: buttons([[54, '#e6b347'], [100, '#c46b29'], [146, '#ffd85c']]),
  });
})();
