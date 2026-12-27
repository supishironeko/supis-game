/* Irama Kilat: adegan layar & panel kabinet untuk beranda SUPIS GAME. */
(function () {
  'use strict';

  const { WIDE, at, buttons } = Supis.scenes.kit;

  function iramaScene() {
    const spark = '<path d="M-6 0Q0-1 0-6Q1 0 6 0Q0 1 0 6Q-1 0-6 0" fill="#fff4a8"/>';
    const eqHeights = [18, 30, 22, 38, 46, 34, 42, 26, 32, 18];
    const eqBars = eqHeights.map((h, i) => {
      const x = 34 + i * 13.5;
      const col = i % 3 === 0 ? '#ff3d9a' : i % 3 === 1 ? '#26e8ff' : '#ffd24c';
      return '<rect x="' + x.toFixed(1) + '" y="' + (56 - h) + '" width="9.5" height="' + h + '" rx="2" fill="' + col + '" opacity=".85"/>';
    }).join('');

    return (
      '<defs>' +
      '<linearGradient id="sc-irama-bg" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#120729"/>' +
      '<stop offset="55%" stop-color="#2b0c4d"/>' +
      '<stop offset="100%" stop-color="#0b0618"/>' +
      '</linearGradient>' +
      '<linearGradient id="sc-irama-track" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#1e103d"/>' +
      '<stop offset="100%" stop-color="#0e0720"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<rect ' + WIDE + ' fill="url(#sc-irama-bg)"/>' +
      // Sorotan laser konser menyilang di latar
      '<polygon points="-10,0 18,0 92,150 48,150" fill="#ff3d9a" opacity=".2"/>' +
      '<polygon points="182,0 210,0 152,150 108,150" fill="#26e8ff" opacity=".2"/>' +
      '<polygon points="88,0 112,0 134,150 66,150" fill="#ffd24c" opacity=".12"/>' +
      // Bar equalizer menyala di belakang panggung
      eqBars +
      // Jalur nada perspektif 4 lajur
      '<polygon points="62,54 138,54 184,154 16,154" fill="url(#sc-irama-track)" stroke="#ff3d9a" stroke-width="2.4"/>' +
      '<path d="M81 54 58 154M100 54V154M119 54 142 154" stroke="#ffffff" stroke-width="1.2" opacity=".24"/>' +
      '<path d="M51 78h98M41 102h118" stroke="#ffffff" stroke-width="1" opacity=".2"/>' +
      // Ekor nada tahan (hold) di jalur 2
      '<polygon points="82,66 96,66 96,98 76,98" fill="#26e8ff" opacity=".5"/>' +
      // Garis pukul (hit line) berkilau
      '<line x1="28" y1="124" x2="172" y2="124" stroke="#ffe169" stroke-width="3.5"/>' +
      // Nada jatuh di jalur 1, 2, 4
      '<rect x="44" y="106" width="26" height="9" rx="4.5" fill="#ff3d9a" stroke="#ffffff" stroke-width="1.3"/>' +
      '<rect x="74" y="92" width="24" height="9" rx="4.5" fill="#26e8ff" stroke="#ffffff" stroke-width="1.3"/>' +
      '<rect x="128" y="72" width="22" height="8" rx="4" fill="#a8ff52" stroke="#ffffff" stroke-width="1.2"/>' +
      // Nada kilat utama (.mv) mendekati garis pukul di jalur 3
      '<g class="mv">' +
      '<rect x="102" y="116" width="28" height="11" rx="5.5" fill="#ffd24c" stroke="#ffffff" stroke-width="1.8"/>' +
      '<path d="M111 121.5h10" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>' +
      '</g>' +
      // Empat tombol pukul besar di bagian bawah
      '<rect x="28" y="130" width="32" height="14" rx="4" fill="#ff3d9a"/>' +
      '<rect x="65" y="130" width="32" height="14" rx="4" fill="#26e8ff"/>' +
      '<rect x="103" y="130" width="32" height="14" rx="4" fill="#ffd24c"/>' +
      '<rect x="140" y="130" width="32" height="14" rx="4" fill="#a8ff52"/>' +
      at([[24, 34], [176, 30], [116, 122], [164, 96]], spark)
    );
  }

  Supis.scenes.define('irama-kilat', {
    screen: iramaScene,
    panel: buttons([[42, '#ff3d9a'], [80, '#26e8ff'], [118, '#ffd24c'], [156, '#a8ff52']]),
  });
})();
