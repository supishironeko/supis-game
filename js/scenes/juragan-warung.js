/* Adegan kabinet beranda untuk Juragan Warung. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = window.Supis.scenes.kit;

  function screen() {
    const stripes = Array.from({ length: 8 }, (_, i) => {
      const x = 16 + i * 21;
      const fill = i % 2 === 0 ? '#d94832' : '#fff5dc';
      return '<path d="M' + x + ' 20h21v20q0 7-10.5 7T' + x + ' 40z" fill="' + fill + '" stroke="#5c2410" stroke-width="1.4"/>';
    }).join('');
    const bowl =
      '<ellipse cy="4" rx="14" ry="5" fill="#fffaf0" stroke="#4a240e" stroke-width="1.8"/>' +
      '<path d="M-12 3a12 10 0 0 1 24 0z" fill="#e66a2c" stroke="#4a240e" stroke-width="1.6"/>' +
      '<path d="M-4-9q2-5 0-9M4-8q2-5 0-9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>';
    const drink =
      '<path d="M-7-12h14l-2 18h-10z" fill="#38d6c4" stroke="#13424a" stroke-width="1.6"/>' +
      '<path d="M2-16l4 20" stroke="#ff6552" stroke-width="2" stroke-linecap="round"/>';
    const coin =
      '<circle r="7.5" fill="#ffc531" stroke="#7a4500" stroke-width="1.8"/>' +
      '<circle r="4" fill="#ffe787"/>';

    return (
      '<rect ' + WIDE + ' fill="#ffe2a8"/>' +
      '<path d="M-120 96h440v130h-440z" fill="#e6be83"/>' +
      '<rect x="20" y="34" width="160" height="72" rx="4" fill="#f7e4c2" stroke="#6e3616" stroke-width="2.4"/>' +
      '<rect x="52" y="50" width="96" height="20" rx="4" fill="#3b1f12" stroke="#ffb02e" stroke-width="2"/>' +
      '<text x="100" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#ffe699">WARUNG</text>' +
      stripes +
      '<rect x="14" y="102" width="172" height="36" rx="4" fill="#a86028" stroke="#4f250c" stroke-width="2.4"/>' +
      '<rect x="14" y="102" width="172" height="9" fill="#d9934c" stroke="#4f250c" stroke-width="2"/>' +
      at([[62, 97]], bowl) +
      at([[102, 96]], drink) +
      at([[140, 97]], bowl) +
      '<g class="mv">' +
      at([[46, 80], [154, 78], [100, 122]], coin) +
      '</g>' +
      '<circle cx="28" cy="54" r="6" fill="#ffc531" stroke="#7a3e0d" stroke-width="1.6"/>' +
      '<circle cx="172" cy="54" r="6" fill="#ffc531" stroke="#7a3e0d" stroke-width="1.6"/>'
    );
  }

  const panel = buttons([
    [48, '#2eb85c'],
    [84, '#ffb02e'],
    [120, '#ff6552'],
    [156, '#38d6c4'],
  ]);

  window.Supis.scenes.define('juragan-warung', { screen, panel });
})();
