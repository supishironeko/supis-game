/* Catur Raja • gambar kabinet: papan miring di taman istana, raja emas berhadapan dengan kuda gelap. */
(function () {
  'use strict';

  const { scenes } = window.Supis;
  const { WIDE, at, STICK, buttons } = scenes.kit;

  const PION = '<path d="M-7 0h14l-3-5q-3-4-2-9a6 6 0 1 0-4 0q1 5-2 9z"/>';
  const KUDA = '<path d="M-13 0h27q2-16-3-28-5-11-16-12l-2-7-5 6q-7 4-9 12l-6 8q-1 6 5 7l9-4q-1 6-6 10-3 4-3 8z"/>';
  const RAJA = '<path d="M-14 0h28l-4-7q-5-5-5-17h4l1-4h-4q6-5 7-13-6-6-11-6v-4h4v-4h-4v-5h-4v5h-4v4h4v4q-5 0-11 6 1 8 7 13h-4l1 4h4q0 12-5 17z"/>';

  function screen() {
    let petak = '';
    // Papan dalam perspektif: tiap baris makin lebar ke bawah
    const y = [76, 88, 103, 122, 150], w = [118, 146, 180, 224, 290];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      const x = (k, i) => 100 - w[k] / 2 + (w[k] * i) / 8;
      petak += '<path d="M' + x(r, c).toFixed(1) + ' ' + y[r] + 'L' + x(r, c + 1).toFixed(1) + ' ' + y[r] + ' ' + x(r + 1, c + 1).toFixed(1) + ' ' + y[r + 1] + ' ' + x(r + 1, c).toFixed(1) + ' ' + y[r + 1] + 'z" fill="' + ((r + c) % 2 ? '#8a5529' : '#f3dcae') + '"/>';
    }
    return (
      '<defs><linearGradient id="cr-langit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a4e"/><stop offset=".55" stop-color="#b0573f"/><stop offset="1" stop-color="#f4b860"/></linearGradient>' +
      '<linearGradient id="cr-emas" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a86c1c"/><stop offset=".35" stop-color="#fff3c0"/><stop offset=".6" stop-color="#e8b04a"/><stop offset="1" stop-color="#8a5210"/></linearGradient>' +
      '<linearGradient id="cr-gelap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1c0d0a"/><stop offset=".35" stop-color="#8a5a48"/><stop offset=".65" stop-color="#3d1f16"/><stop offset="1" stop-color="#120604"/></linearGradient></defs>' +
      '<rect ' + WIDE + ' fill="url(#cr-langit)"/>' +
      '<circle cx="100" cy="56" r="34" fill="#ffe6a3" opacity=".9"/>' +
      '<g fill="#4a2038"><path d="M-120 80V52l14-8 14 8v12h22V40l16-10 16 10v24h24V80zM320 80V52l-14-8-14 8v12h-22V40l-16-10-16 10v24h-24V80z"/></g>' +
      '<path d="M-120 76h440v90h-440z" fill="#5a2f18"/>' + petak +
      '<g fill="url(#cr-gelap)" stroke="#120604" stroke-width="1.5">' + at([[62, 90], [84, 88], [140, 90]], PION) + '</g>' +
      '<g fill="url(#cr-emas)" stroke="#5a3206" stroke-width="1.5">' + at([[36, 128], [168, 130]], PION) + '</g>' +
      '<g transform="translate(132 118) scale(1.1)" fill="url(#cr-gelap)" stroke="#120604" stroke-width="1.5">' + KUDA + '</g>' +
      '<g transform="translate(78 134) scale(1.25)"><g class="mv" fill="url(#cr-emas)" stroke="#5a3206" stroke-width="1.5" stroke-linejoin="round">' + RAJA + '</g></g>'
    );
  }

  scenes.define('catur-raja', { screen, panel: STICK + buttons([[124, 'var(--surface)'], [150, '#3d1f16'], [176, 'var(--coin)']]) });
})();
