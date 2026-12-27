/* Adegan kabinet beranda untuk Perang Laut. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = window.Supis.scenes.kit;

  function perangLautScene() {
    const grid =
      '<path d="M24 14h152M24 44h152M24 74h152M24 104h152M24 134h152M24 14v120M62 14v120M100 14v120M138 14v120M176 14v120" stroke="#53b8f0" stroke-width="1" opacity=".28"/>';
    const splash = '<circle r="6" fill="none" stroke="#b3eeff" stroke-width="2"/><circle r="2.2" fill="#e6fbff"/>';
    const hit = '<circle r="9" fill="#ff5a3c" opacity=".85"/><circle r="5" fill="#ffd447"/><path d="M-5-5l10 10M5-5l-10 10" stroke="#fff7d6" stroke-width="2" stroke-linecap="round"/>';
    return `
      <rect ${WIDE} fill="#07223d"/>
      <rect x="-120" y="76" width="440" height="160" fill="#0b3154"/>
      <path d="M-120 34q40-8 80 0t80 0 80 0 80 0 80 0 80 0" fill="none" stroke="#62c4f5" stroke-width="2" opacity=".22"/>
      <path d="M-120 116q40-8 80 0t80 0 80 0 80 0 80 0 80 0" fill="none" stroke="#62c4f5" stroke-width="2" opacity=".22"/>
      ${grid}
      <circle cx="100" cy="74" r="56" fill="none" stroke="#42f59b" stroke-width="1.6" opacity=".35"/>
      <circle cx="100" cy="74" r="32" fill="none" stroke="#42f59b" stroke-width="1.4" opacity=".45"/>
      <path d="M100 74L142 36" stroke="#42f59b" stroke-width="2.5" stroke-linecap="round" opacity=".75"/>
      <g transform="translate(56 96)">
        <path d="M-26-8H16Q28 0 16 8H-26Q-32 0-26-8Z" fill="#7c96b0" stroke="#081a2b" stroke-width="2"/>
        <rect x="-10" y="-4" width="16" height="8" rx="2" fill="#32475e" stroke="#e2f2ff" stroke-width="1.2"/>
        <path d="M-20 0H14" stroke="#e2f2ff" stroke-width="1.4" opacity=".75"/>
      </g>
      <g transform="translate(136 56)">
        <path d="M-22-7H14Q24 0 14 7H-22Q-28 0-22-7Z" fill="#823442" stroke="#210c11" stroke-width="2"/>
        <rect x="-8" y="-3.5" width="12" height="7" rx="1.5" fill="#421720" stroke="#ffc4b8" stroke-width="1.1"/>
      </g>
      ${at([[44, 40], [156, 114], [116, 116]], splash)}
      ${at([[132, 56]], hit)}
      <path d="M58 92Q96 28 130 52" fill="none" stroke="#ffe066" stroke-width="2.4" stroke-dasharray="5 4" stroke-linecap="round"/>
      <g class="mv">
        <g transform="translate(132 56)">
          <circle r="16" fill="none" stroke="#ffd447" stroke-width="2.2"/>
          <path d="M-20 0h7M13 0h7M0-20v7M0 13v7" stroke="#ffd447" stroke-width="2.2" stroke-linecap="round"/>
        </g>
      </g>`;
  }

  window.Supis.scenes.define('perang-laut', {
    screen: perangLautScene,
    panel: buttons([[52, '#2a7de1'], [94, '#42f59b'], [134, '#ff9f43'], [168, 'var(--coral)']]),
  });
})();
