/* Adegan kabinet beranda untuk Parkir Kilat. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = window.Supis.scenes.kit;

  const car = (x, y, w, h, color, glass) =>
    '<rect x="' + (x + 2) + '" y="' + (y + 3) + '" width="' + w + '" height="' + h + '" rx="7" fill="#0a0f1d" opacity=".5"/>' +
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="7" fill="' + color + '"/>' +
    '<rect x="' + (x + w * 0.24) + '" y="' + (y + h * 0.2) + '" width="' + w * 0.52 + '" height="' + h * 0.6 + '" rx="4" fill="' + glass + '" opacity=".85"/>' +
    '<rect x="' + (x + w * 0.31) + '" y="' + (y + h * 0.27) + '" width="' + w * 0.38 + '" height="' + h * 0.46 + '" rx="3" fill="' + color + '"/>';

  window.Supis.scenes.define('parkir-kilat', {
    screen: () => `
      <rect ${WIDE} fill="#141c30"/>
      <rect x="26" y="8" width="132" height="134" rx="8" fill="#26324d"/>
      <path d="M26 8h132M26 142h132M26 8v134M158 8v44M158 98v44" stroke="#8ea3c9" stroke-width="5" stroke-linecap="round"/>
      <g stroke="#ffffff" stroke-width="1.6" opacity=".28"><path d="M70 12v126M114 12v126M30 52h124M30 98h124"/></g>
      <circle cx="92" cy="75" r="62" fill="#ffe9a6" opacity=".09"/>
      ${car(34, 16, 56, 26, '#3f8df0', '#122640')}
      ${car(120, 14, 28, 74, '#e4483d', '#3a0f12')}
      ${car(34, 106, 80, 28, '#35b27a', '#0e3526')}
      <path d="M158 60h42M158 90h42" stroke="#ffd23f" stroke-width="3" stroke-dasharray="8 6"/>
      <g class="mv">
        <path d="M100 66l54-12v42l-54-12z" fill="#fff3b0" opacity=".28"/>
        <rect x="40" y="64" width="60" height="28" rx="11" fill="#0a0f1d" opacity=".5"/>
        <rect x="38" y="60" width="60" height="28" rx="11" fill="#ffc61a"/>
        <rect x="52" y="64" width="34" height="20" rx="6" fill="#17283a"/>
        <rect x="56" y="65" width="21" height="18" rx="5" fill="#ffe06a"/>
        <circle cx="94" cy="66" r="2.600" fill="#fffde8"/><circle cx="94" cy="82" r="2.600" fill="#fffde8"/>
      </g>
      ${at([[178, 75]], '<path d="M-8-9L6 0L-8 9Z" fill="#7dffa8"/>')}`,
    panel: buttons([[56, '#ffc61a'], [100, '#3f8df0'], [144, '#e4483d']]),
  });
})();
