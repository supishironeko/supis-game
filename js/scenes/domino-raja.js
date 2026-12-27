/* Adegan kabinet beranda untuk Domino Raja. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = window.Supis.scenes.kit;

  function dominoScene() {
    const pip = (x, y, c) => '<circle cx="' + x + '" cy="' + y + '" r="2.2" fill="' + c + '"/>';
    const tileH = (x, y, leftPips, rightPips, gold) =>
      '<g transform="translate(' + x + ' ' + y + ')">' +
      '<rect x="-23" y="-12" width="46" height="24" rx="4" fill="' + (gold ? '#ffe484' : '#fbf4e4') + '" stroke="' + (gold ? '#7a4700' : '#3d2410') + '" stroke-width="2"/>' +
      '<line x1="0" y1="-9" x2="0" y2="9" stroke="' + (gold ? '#8c5300' : '#8f7450') + '" stroke-width="1.6"/>' +
      leftPips + rightPips + '</g>';

    const balakV = (x, y) =>
      '<g transform="translate(' + x + ' ' + y + ')">' +
      '<rect x="-12" y="-23" width="24" height="46" rx="4" fill="#ffe070" stroke="#703e00" stroke-width="2.2"/>' +
      '<line x1="-8" y1="0" x2="8" y2="0" stroke="#7a4700" stroke-width="1.8"/>' +
      pip(-5, -15, '#b81d3d') + pip(5, -15, '#b81d3d') + pip(-5, -9, '#b81d3d') + pip(5, -9, '#b81d3d') +
      pip(-5, 9, '#b81d3d') + pip(5, 9, '#b81d3d') + pip(-5, 15, '#b81d3d') + pip(5, 15, '#b81d3d') +
      '</g>';

    const glint = '<path d="M-5 0Q0-1 0-6Q1 0 5 0Q0 1 0 6Q-1 0-5 0" fill="#fff4b8"/>';

    return `
      <rect ${WIDE} fill="#0c261d"/>
      <rect x="8" y="10" width="184" height="130" rx="14" fill="#4f2912" stroke="#d9a441" stroke-width="3"/>
      <rect x="16" y="18" width="168" height="114" rx="9" fill="#135c40" stroke="#23825c" stroke-width="1.8"/>
      ${tileH(50, 74, pip(-15, -5, '#1c8c4c') + pip(-11, 0, '#1c8c4c') + pip(-7, 5, '#1c8c4c'), pip(8, -5, '#b81d3d') + pip(16, -5, '#b81d3d') + pip(8, 0, '#b81d3d') + pip(16, 0, '#b81d3d') + pip(8, 5, '#b81d3d') + pip(16, 5, '#b81d3d'), false)}
      ${balakV(89, 74)}
      ${tileH(128, 74, pip(-16, -5, '#b81d3d') + pip(-8, -5, '#b81d3d') + pip(-16, 0, '#b81d3d') + pip(-8, 0, '#b81d3d') + pip(-16, 5, '#b81d3d') + pip(-8, 5, '#b81d3d'), pip(12, 0, '#d42c34'), false)}
      <path d="M156 74Q164 102 146 116" fill="none" stroke="#ffd85c" stroke-width="2.2" stroke-dasharray="4 4"/>
      <g class="mv">
        <g transform="translate(148 112) rotate(-10)">
          <rect x="-21" y="-11" width="42" height="22" rx="4" fill="#fffdf7" stroke="#ffd452" stroke-width="2.2"/>
          <line x1="0" y1="-8" x2="0" y2="8" stroke="#8f7450" stroke-width="1.5"/>
          ${pip(-11, 0, '#d42c34')}${pip(7, -4, '#1d63b8')}${pip(15, 4, '#1d63b8')}
        </g>
      </g>
      ${at([[32, 34], [166, 36], [89, 36], [38, 118]], glint)}`;
  }

  window.Supis.scenes.define('domino-raja', {
    screen: dominoScene,
    panel: buttons([[56, '#38bdf8'], [100, '#ffd452'], [144, '#f97316']]),
  });
})();
