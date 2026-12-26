/* Gambar kabinet Tebas Buah: papan kayu Nusantara, buah tropis terbelah, durian, dan tebasan kilau. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { WIDE, STICK, at, buttons } = Supis.scenes.kit;

  const glint = '<path d="M-5 0Q0-1 0-6Q1 0 5 0Q0 1 0 6Q-1 0-5 0" fill="#fff9c7"/>';

  function screen() {
    const durianSpikes = Array.from({ length: 12 }, (_, i) =>
      '<polygon points="-3.2,-18 3.2,-18 0,-24" transform="rotate(' + (i * 30) + ')"/>'
    ).join('');

    return (
      '<rect ' + WIDE + ' fill="#2b180e"/>' +
      '<path d="M-120 26H320M-120 56H320M-120 86H320M-120 116H320" stroke="#422616" stroke-width="2"/>' +
      '<circle cx="100" cy="70" r="68" fill="#5e361c" opacity=".45"/>' +
      // Percikan jus di papan belakang
      '<circle cx="66" cy="54" r="14" fill="#ff3b52" opacity=".32"/>' +
      '<circle cx="144" cy="48" r="11" fill="#c43c7a" opacity=".35"/>' +
      '<circle cx="130" cy="108" r="13" fill="#ff9e2b" opacity=".28"/>' +
      // Durian berduri di kanan bawah
      '<g transform="translate(152 104)">' +
      '<g fill="#7fa332" stroke="#1f2e08" stroke-width="1.4">' + durianSpikes + '</g>' +
      '<circle r="17.5" fill="#9bc23c" stroke="#1f2e08" stroke-width="2"/>' +
      '<path d="M-7 -6L2 2L-3 10" fill="none" stroke="#ffe570" stroke-width="2.4" stroke-linecap="round"/>' +
      '</g>' +
      // Manggis di kanan atas
      '<g transform="translate(148 40)">' +
      '<circle r="13" fill="#5c1747" stroke="#1d0818" stroke-width="2"/>' +
      '<path d="M-9 -9Q0 -15 9 -9Q4 -4 0 -7Q-4 -4 -9 -9Z" fill="#4cb538" stroke="#163b0d" stroke-width="1.3"/>' +
      '<ellipse cx="-4" cy="-2" rx="3" ry="1.8" fill="#d97cc4" opacity=".6"/>' +
      '</g>' +
      // Bom kecil di kiri bawah sebagai peringatan
      '<g transform="translate(42 114)">' +
      '<circle r="14" fill="none" stroke="#ff4838" stroke-width="1.5" stroke-dasharray="3 3" opacity=".8"/>' +
      '<circle r="11" fill="#232832" stroke="#0c0f14" stroke-width="2"/>' +
      '<path d="M5 -9Q10 -15 14 -13" fill="none" stroke="#d9a45b" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="15" cy="-13" r="3.4" fill="#ffd147"/>' +
      '</g>' +
      // Semangka terbelah dua di tengah dengan efek gerak .mv
      '<g class="mv">' +
      '<g transform="translate(82 64) rotate(-32)">' +
      '<path d="M-24 0A24 24 0 0 1 24 0Z" fill="#2d7a36" stroke="#0f2b12" stroke-width="2"/>' +
      '<path d="M-20 0A20 20 0 0 1 20 0Z" fill="#ecfad8"/>' +
      '<path d="M-18 0A18 18 0 0 1 18 0Z" fill="#f53b52"/>' +
      '<circle cx="-7" cy="-7" r="1.8" fill="#1e1014"/><circle cx="0" cy="-10" r="1.8" fill="#1e1014"/><circle cx="7" cy="-7" r="1.8" fill="#1e1014"/>' +
      '</g>' +
      '<g transform="translate(96 80) rotate(-32)">' +
      '<path d="M-24 0A24 24 0 0 0 24 0Z" fill="#2d7a36" stroke="#0f2b12" stroke-width="2"/>' +
      '<path d="M-20 0A20 20 0 0 0 20 0Z" fill="#ecfad8"/>' +
      '<path d="M-18 0A18 18 0 0 0 18 0Z" fill="#f53b52"/>' +
      '<circle cx="-6" cy="7" r="1.8" fill="#1e1014"/><circle cx="6" cy="7" r="1.8" fill="#1e1014"/>' +
      '</g>' +
      // Jejak bilah berkilau membelah layar
      '<path d="M22 108Q88 74 176 22Q96 82 28 116Z" fill="#7ed321" opacity=".48"/>' +
      '<path d="M24 111Q90 77 176 22Q93 80 26 113Z" fill="#ffffff"/>' +
      '</g>' +
      at([[46, 36], [118, 52], [176, 22], [108, 126]], glint)
    );
  }

  const panel = STICK + buttons([[134, '#7ed321'], [166, 'var(--coral)']]);

  Supis.scenes.define('tebas-buah', { screen, panel });
})();
