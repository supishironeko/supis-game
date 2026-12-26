/* Adegan kabinet beranda untuk Ludo Raja. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = window.Supis.scenes.kit;

  function ludoScene() {
    const pawn = (color, rim) =>
      '<ellipse cy="8" rx="8" ry="3.5" fill="#180e06" opacity=".35"/>' +
      '<path d="M-6 7L-2-4H2L6 7Z" fill="' + color + '" stroke="#1a120b" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<circle cy="-7" r="5" fill="' + color + '" stroke="' + rim + '" stroke-width="1.5"/>';
    const star = '<path d="M0-5L1.6-1.6L5.5-1.2L2.5 1.3L3.4 5L0 3L-3.4 5L-2.5 1.3L-5.5-1.2L-1.6-1.6Z" fill="#ffd24a" stroke="#7a4c00" stroke-width="1"/>';
    return `
      <rect ${WIDE} fill="#1b346e"/>
      <rect x="-120" y="96" width="440" height="140" fill="#11224d"/>
      <rect x="30" y="6" width="140" height="138" rx="10" fill="#6b3d1b" stroke="#ffd24a" stroke-width="3"/>
      <rect x="36" y="12" width="128" height="126" rx="5" fill="#fbf2dd"/>
      <rect x="36" y="12" width="50" height="50" rx="4" fill="#d93848" stroke="#4a161c" stroke-width="1.5"/>
      <rect x="114" y="12" width="50" height="50" rx="4" fill="#239e5b" stroke="#0f4729" stroke-width="1.5"/>
      <rect x="36" y="88" width="50" height="50" rx="4" fill="#2e6ee6" stroke="#112b66" stroke-width="1.5"/>
      <rect x="114" y="88" width="50" height="50" rx="4" fill="#d99216" stroke="#5c3a04" stroke-width="1.5"/>
      <rect x="44" y="20" width="34" height="34" rx="4" fill="#fffaf0"/>
      <rect x="122" y="20" width="34" height="34" rx="4" fill="#fffaf0"/>
      <rect x="44" y="96" width="34" height="34" rx="4" fill="#fffaf0"/>
      <rect x="122" y="96" width="34" height="34" rx="4" fill="#fffaf0"/>
      <rect x="94" y="20" width="12" height="42" fill="#239e5b" opacity=".82"/>
      <rect x="94" y="88" width="12" height="42" fill="#2e6ee6" opacity=".82"/>
      <rect x="44" y="69" width="42" height="12" fill="#d93848" opacity=".82"/>
      <rect x="114" y="69" width="42" height="12" fill="#d99216" opacity=".82"/>
      <polygon points="86,62 114,62 100,75" fill="#239e5b"/>
      <polygon points="86,88 114,88 100,75" fill="#2e6ee6"/>
      <polygon points="86,62 86,88 100,75" fill="#d93848"/>
      <polygon points="114,62 114,88 100,75" fill="#d99216"/>
      <circle cx="100" cy="75" r="7" fill="#ffd24a" stroke="#5c3a04" stroke-width="1.5"/>
      ${at([[52, 82], [92, 32], [148, 68], [108, 118]], star)}
      ${at([[56, 36], [138, 36]], pawn('#d93848', '#fff'))}
      ${at([[138, 112]], pawn('#d99216', '#fff'))}
      ${at([[60, 112], [88, 100]], pawn('#2e6ee6', '#ffe47a'))}
      <g class="mv">
        <g transform="translate(106 76) rotate(-14)">
          <rect x="-13" y="-13" width="26" height="26" rx="5" fill="#fff8e8" stroke="#3d240d" stroke-width="2.2"/>
          <circle cx="-6" cy="-6" r="2.3" fill="#c82d32"/><circle cx="6" cy="-6" r="2.3" fill="#c82d32"/>
          <circle cx="-6" cy="0" r="2.3" fill="#c82d32"/><circle cx="6" cy="0" r="2.3" fill="#c82d32"/>
          <circle cx="-6" cy="6" r="2.3" fill="#c82d32"/><circle cx="6" cy="6" r="2.3" fill="#c82d32"/>
        </g>
      </g>`;
  }

  window.Supis.scenes.define('ludo-raja', {
    screen: ludoScene,
    panel: buttons([[56, '#ffd24a'], [104, '#3f7cff'], [146, 'var(--coral)']]),
  });
})();
