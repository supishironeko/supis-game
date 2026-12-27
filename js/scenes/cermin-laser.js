/* Adegan kabinet beranda untuk Cermin Laser. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = window.Supis.scenes.kit;

  const mirror = (x, y, turn) =>
    '<g transform="translate(' + x + ' ' + y + ')"><circle r="13" fill="#4a3a5c"/><circle r="10" fill="#1d1429"/>' +
    '<rect x="-13" y="-2.500" width="26" height="5" rx="2" fill="#e6f6ff" transform="rotate(' + turn + ')"/></g>';
  const beam = (d, color) =>
    '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="9" opacity=".22" stroke-linejoin="round"/>' +
    '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="4" opacity=".75" stroke-linejoin="round"/>' +
    '<path d="' + d + '" fill="none" stroke="#ffffff" stroke-width="1.500" stroke-linejoin="round"/>';
  const gem = (x, y, color) =>
    '<circle cx="' + x + '" cy="' + y + '" r="22" fill="' + color + '" opacity=".2"/>' +
    '<path d="M' + x + ' ' + (y - 14) + 'l11 8v12l-11 8-11-8v-12z" fill="' + color + '"/>' +
    '<path d="M' + x + ' ' + (y - 14) + 'l4 10-4 18-4-18z" fill="#ffffff" opacity=".7"/>';

  window.Supis.scenes.define('cermin-laser', {
    screen: () => `
      <rect ${WIDE} fill="#170b26"/>
      <rect x="14" y="8" width="172" height="134" rx="10" fill="#26143c" stroke="#7b4fa8" stroke-width="2.500"/>
      <g stroke="#ffffff" stroke-width="1" opacity=".08"><path d="M48 8v134M83 8v134M117 8v134M152 8v134M14 42h172M14 75h172M14 108h172"/></g>
      ${beam('M34 112H100V42H156', '#ff3d8f')}
      ${beam('M100 78H156', '#45d9ff')}
      ${mirror(100, 112, 45)}
      ${mirror(100, 42, -45)}
      ${mirror(100, 78, -45)}
      <circle cx="32" cy="112" r="13" fill="#8a769c"/><rect x="36" y="106" width="15" height="12" rx="2" fill="#cbbcd8"/><circle cx="31" cy="112" r="5" fill="#ff3d8f"/>
      <g class="mv">${gem(160, 42, '#ff6bb5')}${gem(160, 78, '#62e3ff')}</g>
      ${at([[60, 34], [132, 124], [58, 78]], '<path d="M-4 0L0-4L4 0L0 4Z" fill="#ffd9f2" opacity=".7"/>')}`,
    panel: buttons([[56, '#ff3d8f'], [100, '#45d9ff'], [144, '#ffe14d']]),
  });
})();
