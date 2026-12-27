/* Adegan kabinet beranda untuk Mahjong Naga. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = window.Supis.scenes.kit;

  function mahjongScene() {
    const tile = (x, y, face, sym) =>
      '<g transform="translate(' + x + ' ' + y + ')">' +
      '<rect x="4" y="5" width="32" height="40" rx="5" fill="#071a14" opacity=".45"/>' +
      '<path d="M4 40H34L39 45H9Z" fill="#6e4219"/>' +
      '<path d="M32 3L37 8V43L32 38Z" fill="#9c6932"/>' +
      '<rect width="32" height="40" rx="5" fill="' + face + '" stroke="#5c3814" stroke-width="1.8"/>' +
      sym + '</g>';

    const bamboo =
      '<rect x="13" y="9" width="6" height="22" rx="3" fill="#13854e"/>' +
      '<path d="M10 20H22" stroke="#084226" stroke-width="2"/>' +
      '<path d="M19 16Q27 10 25 18Q21 20 19 16Z" fill="#22c55e"/>';
    const coin =
      '<circle cx="16" cy="20" r="10" fill="#f5a623" stroke="#9c5200" stroke-width="2"/>' +
      '<rect x="13" y="17" width="6" height="6" fill="#fff8e6" stroke="#9c5200" stroke-width="1.5"/>';
    const candi =
      '<rect x="7" y="25" width="18" height="6" fill="#5b2c82"/>' +
      '<rect x="10" y="19" width="12" height="6" fill="#5b2c82"/>' +
      '<polygon points="16,9 21,19 11,19" fill="#5b2c82"/>' +
      '<rect x="14" y="22" width="4" height="9" fill="#ffd454"/>';
    const dragon =
      '<path d="M9 28Q7 15 15 12H24L25 17H17Q22 25 15 29Z" fill="#b81d13" stroke="#5e0905" stroke-width="1.4"/>' +
      '<path d="M14 12L10 7M17 12L15 7" stroke="#f5b700" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="19" cy="14.5" r="1.8" fill="#ffe566"/>';
    const glint = '<path d="M-5 0Q0-1 0-6Q1 0 5 0Q0 1 0 6Q-1 0-5 0" fill="#fff5b8"/>';

    return `
      <rect ${WIDE} fill="#0b362b"/>
      <rect x="-120" y="102" width="440" height="130" fill="#07241c"/>
      <rect x="16" y="10" width="168" height="130" rx="10" fill="#114d3d" stroke="#e0b14c" stroke-width="3"/>
      <rect x="22" y="16" width="156" height="118" rx="6" fill="none" stroke="#ffd875" stroke-width="1.2" opacity=".45"/>
      ${tile(34, 78, '#e8d8b5', bamboo)}
      ${tile(68, 78, '#e8d8b5', coin)}
      ${tile(102, 78, '#e8d8b5', candi)}
      ${tile(136, 78, '#e8d8b5', bamboo)}
      ${tile(50, 50, '#f5ead0', coin)}
      ${tile(84, 50, '#f5ead0', candi)}
      ${tile(118, 50, '#f5ead0', coin)}
      <g class="mv">
        ${tile(64, 24, '#fff9eb', dragon)}
        ${tile(102, 24, '#ffe585', dragon)}
        <path d="M80 44Q100 10 118 44" fill="none" stroke="#ffd447" stroke-width="3" stroke-linecap="round" opacity=".85"/>
      </g>
      ${at([[34, 28], [166, 30], [100, 16]], glint)}`;
  }

  window.Supis.scenes.define('mahjong-naga', {
    screen: mahjongScene,
    panel: buttons([[56, '#ffd447'], [100, '#22c55e'], [144, '#38bdf8']]),
  });
})();
