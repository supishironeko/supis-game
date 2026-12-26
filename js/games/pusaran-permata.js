/* Pusaran Permata — Match-3 Swap & Cascade Gem Puzzle (50 Ruang Bazar, 5 Babak, Mode Pusaran Demam, 3 Kesulitan).
   Vanilla JS IIFE, 'use strict', tanpa framework/Path2D. */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;

  const Supis = window.Supis;
  const W = 480;
  const H = 680;
  const ROWS = 8;
  const COLS = 8;
  const CELL = 56;
  const BOARD_W = COLS * CELL;
  const BOARD_H = ROWS * CELL;
  const BOARD_X = Math.floor((W - BOARD_W) / 2);
  const BOARD_Y = 142;

  /* ---------- Suara Web Audio Kustom ---------- */
  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'permata-swap': [
        ['triangle', 420, 640, 0.07, 0.22, 0],
        ['sine', 780, 960, 0.06, 0.12, 0.03],
      ],
      'permata-bad': [
        ['triangle', 260, 170, 0.09, 0.24, 0],
        ['triangle', 190, 130, 0.1, 0.2, 0.07],
      ],
      'permata-pop': [
        ['sine', 660, 880, 0.1, 0.24, 0],
        ['triangle', 1320, 1568, 0.12, 0.14, 0.03],
      ],
      'permata-line': [
        ['noise', 1800, 4200, 0.18, 0.24, 0],
        ['triangle', 440, 1320, 0.22, 0.26, 0],
        ['sine', 1568, 2093, 0.18, 0.15, 0.06],
      ],
      'permata-bomb': [
        ['noise', 1100, 160, 0.28, 0.44, 0],
        ['triangle', 220, 68, 0.28, 0.34, 0],
        ['sine', 520, 260, 0.16, 0.18, 0.04],
      ],
      'permata-prism': [
        ['sine', 523, 1047, 0.18, 0.2, 0],
        ['sine', 784, 1568, 0.2, 0.2, 0.06],
        ['triangle', 1047, 2093, 0.28, 0.22, 0.12],
        ['noise', 4500, 2200, 0.22, 0.18, 0.08],
      ],
      'permata-ice': [
        ['noise', 5600, 2800, 0.08, 0.26, 0],
        ['sine', 1760, 2349, 0.09, 0.16, 0.01],
      ],
      'permata-relic': [
        ['triangle', 659, 659, 0.09, 0.22, 0],
        ['triangle', 880, 880, 0.09, 0.22, 0.08],
        ['sine', 1319, 1760, 0.26, 0.24, 0.16],
      ],
      'permata-fever': [
        ['triangle', 523, 784, 0.1, 0.22, 0],
        ['triangle', 659, 1047, 0.11, 0.22, 0.07],
        ['sine', 1047, 1568, 0.18, 0.24, 0.14],
        ['sine', 1568, 2093, 0.26, 0.2, 0.22],
      ],
    });
  }

  /* ---------- Pengaturan Kesulitan ---------- */
  const DIFFS = {
    easy: { key: 'easy', label: 'Santai', moveDelta: 5, scoreMult: 1, earlyFiveColors: true },
    normal: { key: 'normal', label: 'Normal', moveDelta: 0, scoreMult: 1, earlyFiveColors: false },
    hard: { key: 'hard', label: 'Kilat', moveDelta: -3, scoreMult: 1.35, earlyFiveColors: false },
  };

  /* ---------- Pembantu Pola Papan 8x8 ---------- */
  function rectCells(r1, c1, r2, c2) {
    const out = [];
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) out.push([r, c]);
    }
    return out;
  }

  function checkerCells(r1, c1, r2, c2, parity) {
    const out = [];
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        if ((r + c) % 2 === parity) out.push([r, c]);
      }
    }
    return out;
  }

  function cornersDiamond() {
    return [
      [0, 0], [0, 1], [1, 0],
      [0, 6], [0, 7], [1, 7],
      [6, 0], [7, 0], [7, 1],
      [6, 7], [7, 6], [7, 7],
    ];
  }

  function cornersCross() {
    return [
      [0, 0], [0, 1], [1, 0], [1, 1],
      [0, 6], [0, 7], [1, 6], [1, 7],
      [6, 0], [6, 1], [7, 0], [7, 1],
      [6, 6], [6, 7], [7, 6], [7, 7],
    ];
  }

  function hourglassHoles() {
    return [
      [2, 0], [3, 0], [4, 0], [5, 0],
      [2, 7], [3, 7], [4, 7], [5, 7],
      [3, 1], [4, 1], [3, 6], [4, 6],
    ];
  }

  function centerPillarHoles() {
    return [[3, 3], [3, 4], [4, 3], [4, 4]];
  }

  function gateHoles() {
    return [
      [0, 0], [0, 7], [3, 0], [4, 0],
      [3, 7], [4, 7], [7, 0], [7, 7],
    ];
  }

  function twinAlleyHoles() {
    return [
      [1, 2], [2, 2], [5, 2], [6, 2],
      [1, 5], [2, 5], [5, 5], [6, 5],
    ];
  }

  function archHoles() {
    return [
      [0, 0], [0, 1], [0, 6], [0, 7],
      [1, 0], [1, 7], [7, 3], [7, 4],
    ];
  }

  /* ---------- 50 Ruang Bazar Unik (5 Babak, Boss di Lv 10, 20, 30, 40, 50) ---------- */
  const LEVELS = [
    // ===== BABAK 1 (Lv 1–10): Pasar Lentera & Embun Beku =====
    {
      name: 'Gerbang Lentera',
      goal: 'Raih 1.200 poin untuk membuka tirai bazar malam.',
      moves: 18,
      colors: 5,
      targetScore: 1200,
      requireScore: true,
    },
    {
      name: 'Kios Rubi Merah',
      goal: 'Kumpulkan 14 Rubi dan raih 1.500 poin di kios permata.',
      moves: 19,
      colors: 5,
      targetScore: 1500,
      requireScore: true,
      collect: { 0: 14 },
    },
    {
      name: 'Lorong Zamrud Kembar',
      goal: 'Kumpulkan 14 Zamrud dan 14 Safir dengan bantuan Permata Garis.',
      moves: 20,
      colors: 5,
      targetScore: 1800,
      collect: { 1: 14, 2: 14 },
    },
    {
      name: 'Panggung Topas Bintang',
      goal: 'Kumpulkan 18 Topas dan tembus 2.400 poin memakai Bom Permata.',
      moves: 21,
      colors: 6,
      targetScore: 2400,
      requireScore: true,
      collect: { 3: 18 },
    },
    {
      name: 'Kubah Pelangi Malam',
      goal: 'Kumpulkan 15 Kecubung dan 15 Mutiara dengan kekuatan Permata Pelangi.',
      moves: 22,
      colors: 6,
      targetScore: 2800,
      collect: { 4: 15, 5: 15 },
    },
    {
      name: 'Paviliun Embun Beku',
      goal: 'Cairkan 12 ubin Es Beku yang menyelimuti pusat paviliun.',
      moves: 20,
      colors: 5,
      targetScore: 1800,
      ice: rectCells(2, 2, 4, 5),
    },
    {
      name: 'Taman Kristal Salju',
      goal: 'Cairkan 16 ubin Es Beku berpola papan catur salju.',
      moves: 22,
      colors: 5,
      targetScore: 2200,
      ice: checkerCells(1, 1, 6, 6, 0).slice(0, 16),
    },
    {
      name: 'Kolam Cermin Es',
      goal: 'Cairkan 18 ubin Es Beku dan kumpulkan 12 Safir berkilau.',
      moves: 23,
      colors: 6,
      targetScore: 2600,
      ice: rectCells(2, 1, 4, 6),
      collect: { 2: 12 },
    },
    {
      name: 'Menara Gletser Emas',
      goal: 'Cairkan 20 ubin Es Beku termasuk es tebal berlapis ganda di inti.',
      moves: 24,
      colors: 6,
      targetScore: 3000,
      ice: rectCells(2, 2, 5, 5).concat([[1, 3], [1, 4], [6, 3], [6, 4]]),
      iceDouble: rectCells(3, 3, 4, 4),
    },
    {
      name: 'Istana Musim Dingin',
      goal: 'Ujian Babak 1: Cairkan seluruh 24 ubin Es Beku penjaga aula tengah bazar.',
      boss: true,
      moves: 25,
      colors: 6,
      targetScore: 3400,
      ice: rectCells(2, 1, 5, 6),
      iceDouble: [[3, 2], [3, 5], [4, 2], [4, 5]],
    },

    // ===== BABAK 2 (Lv 11–20): Gudang Rantai & Jalur Relik =====
    {
      name: 'Gudang Rantai Kuningan',
      goal: 'Bebaskan 10 permata terantai besi di gudang pusaka.',
      moves: 22,
      colors: 5,
      targetScore: 2200,
      chains: [
        [2, 2], [2, 5], [3, 3], [3, 4], [4, 2],
        [4, 5], [5, 3], [5, 4], [3, 1], [4, 6],
      ],
    },
    {
      name: 'Pintu Berlian Terkunci',
      goal: 'Putuskan 12 Rantai Besi di arena bazar berbentuk berlian.',
      moves: 23,
      colors: 6,
      targetScore: 2600,
      holes: cornersDiamond(),
      chains: [
        [2, 2], [2, 5], [3, 2], [3, 5], [4, 2], [4, 5],
        [5, 2], [5, 5], [3, 3], [3, 4], [4, 3], [4, 4],
      ],
    },
    {
      name: 'Persimpangan Salib Perak',
      goal: 'Putuskan 12 Rantai Besi dan kumpulkan 14 Rubi di papan salib.',
      moves: 24,
      colors: 6,
      targetScore: 3000,
      holes: cornersCross(),
      chains: [
        [2, 2], [2, 5], [3, 1], [3, 6], [4, 1], [4, 6],
        [5, 2], [5, 5], [2, 3], [2, 4], [5, 3], [5, 4],
      ],
      collect: { 0: 14 },
    },
    {
      name: 'Brankas Beku Berantai',
      goal: 'Cairkan 14 ubin Es Beku sekaligus bebaskan 10 Rantai Besi.',
      moves: 25,
      colors: 6,
      targetScore: 3400,
      holes: [[0, 0], [0, 7], [7, 0], [7, 7], [3, 3], [4, 4]],
      ice: [
        [1, 2], [1, 5], [2, 2], [2, 3], [2, 4], [2, 5],
        [5, 2], [5, 3], [5, 4], [5, 5], [6, 2], [6, 5],
        [3, 2], [4, 5],
      ],
      chains: [
        [2, 1], [2, 6], [3, 1], [3, 6], [4, 1], [4, 6],
        [5, 1], [5, 6], [1, 3], [6, 4],
      ],
    },
    {
      name: 'Benteng Kunci Ganda',
      goal: 'Cairkan 16 Es Beku dan putuskan 12 Rantai Besi di cincin berlian.',
      moves: 26,
      colors: 6,
      targetScore: 3800,
      holes: cornersDiamond(),
      ice: rectCells(2, 2, 5, 5),
      chains: [
        [1, 3], [1, 4], [2, 1], [2, 6], [3, 1], [3, 6],
        [4, 1], [4, 6], [5, 1], [5, 6], [6, 3], [6, 4],
      ],
    },
    {
      name: 'Ruang Relik Pertama',
      goal: 'Turunkan 2 Relik Emas sampai ke dasar papan bazar.',
      moves: 22,
      colors: 5,
      targetScore: 2600,
      relics: { count: 2, cols: [2, 5] },
    },
    {
      name: 'Jalur Karavan Emas',
      goal: 'Turunkan 2 Relik Emas sambil mencairkan 12 ubin Es Beku.',
      moves: 24,
      colors: 6,
      targetScore: 3200,
      relics: { count: 2, cols: [2, 5] },
      ice: rectCells(4, 2, 6, 5),
    },
    {
      name: 'Pilar Rantai Pusaka',
      goal: 'Turunkan 3 Relik Emas menembus 10 Rantai Besi di ruang berlubang.',
      moves: 26,
      colors: 6,
      targetScore: 3600,
      holes: [[3, 0], [4, 0], [3, 7], [4, 7]],
      relics: { count: 3, cols: [1, 4, 6] },
      chains: [
        [3, 1], [3, 2], [3, 5], [3, 6], [4, 2],
        [4, 3], [4, 4], [4, 5], [5, 1], [5, 6],
      ],
    },
    {
      name: 'Singgasana Tiga Bintang',
      goal: 'Turunkan 3 Relik Emas, cairkan 12 Es Beku, dan bebaskan 8 Rantai Besi.',
      moves: 27,
      colors: 6,
      targetScore: 4200,
      holes: [[0, 0], [0, 7], [1, 0], [1, 7]],
      relics: { count: 3, cols: [2, 4, 5] },
      ice: rectCells(4, 2, 6, 5),
      chains: [
        [2, 2], [2, 5], [3, 1], [3, 6], [4, 1], [4, 6], [5, 3], [5, 4],
      ],
    },
    {
      name: 'Mahkota Bazar Bintang',
      goal: 'Ujian Babak 2: Turunkan 3 Relik Emas, cairkan 16 Es Beku, dan bebaskan 10 Rantai Besi demi mahkota bazar!',
      boss: true,
      moves: 28,
      colors: 6,
      targetScore: 4800,
      holes: [[0, 0], [0, 7], [7, 0], [7, 7]],
      relics: { count: 3, cols: [2, 3, 5] },
      ice: rectCells(3, 2, 6, 5),
      iceDouble: [[4, 3], [4, 4], [5, 3], [5, 4]],
      chains: [
        [2, 1], [2, 6], [3, 1], [3, 6], [4, 1],
        [4, 6], [5, 1], [5, 6], [2, 3], [2, 4],
      ],
    },

    // ===== BABAK 3 (Lv 21–30): Koridor Jam Pasir & Es Berlapis =====
    {
      name: 'Jam Pasir Rembulan',
      goal: 'Kumpulkan 18 Zamrud dan 18 Topas di arena jam pasir bersudut sempit.',
      moves: 24,
      colors: 5,
      targetScore: 3400,
      holes: hourglassHoles(),
      collect: { 1: 18, 3: 18 },
    },
    {
      name: 'Lentera Pilar Tengah',
      goal: 'Cairkan 16 Es Beku mengelilingi pilar batu di jantung bazar.',
      moves: 25,
      colors: 5,
      targetScore: 3600,
      holes: centerPillarHoles(),
      ice: [
        [2, 2], [2, 3], [2, 4], [2, 5],
        [3, 2], [3, 5], [4, 2], [4, 5],
        [5, 2], [5, 3], [5, 4], [5, 5],
        [1, 3], [1, 4], [6, 3], [6, 4],
      ],
      iceDouble: [[2, 3], [2, 4], [5, 3], [5, 4]],
    },
    {
      name: 'Koridor Ganda Kecubung',
      goal: 'Bebaskan 10 Rantai Besi dan kumpulkan 16 Kecubung di dua lorong batu.',
      moves: 25,
      colors: 6,
      targetScore: 3900,
      holes: twinAlleyHoles(),
      chains: [
        [2, 1], [3, 2], [4, 2], [5, 1], [2, 6],
        [3, 5], [4, 5], [5, 6], [3, 3], [4, 4],
      ],
      collect: { 4: 16 },
    },
    {
      name: 'Cermin Gletser Kembar',
      goal: 'Cairkan 18 Es Beku berlapis ganda di sisi kanan dan kiri gerbang.',
      moves: 26,
      colors: 6,
      targetScore: 4200,
      holes: gateHoles(),
      ice: rectCells(1, 2, 3, 5).concat(rectCells(5, 2, 6, 4)),
      iceDouble: [[2, 2], [2, 3], [2, 4], [2, 5], [5, 3]],
    },
    {
      name: 'Jalur Relik Jam Pasir',
      goal: 'Turunkan 2 Relik Emas menembus pinggang sempit jam pasir yang beku.',
      moves: 26,
      colors: 5,
      targetScore: 4400,
      holes: hourglassHoles(),
      relics: { count: 2, cols: [3, 4] },
      ice: rectCells(3, 2, 5, 5),
    },
    {
      name: 'Peti Mutiara Terantai',
      goal: 'Kumpulkan 20 Mutiara sambil memutuskan 12 Rantai Besi di sekitar pilar.',
      moves: 26,
      colors: 6,
      targetScore: 4500,
      holes: centerPillarHoles(),
      chains: [
        [1, 2], [1, 5], [2, 2], [2, 5], [3, 1], [3, 6],
        [4, 1], [4, 6], [5, 2], [5, 5], [6, 2], [6, 5],
      ],
      collect: { 5: 20 },
    },
    {
      name: 'Kios Berlian Salju',
      goal: 'Cairkan 16 ubin Es Ganda dan raih 4.600 poin di kios berlian.',
      moves: 27,
      colors: 6,
      targetScore: 4600,
      requireScore: true,
      holes: cornersDiamond(),
      ice: rectCells(2, 2, 5, 5),
      iceDouble: [[2, 3], [2, 4], [3, 2], [3, 5], [4, 2], [4, 5], [5, 3], [5, 4]],
    },
    {
      name: 'Gerbang Karavan Kembar',
      goal: 'Turunkan 3 Relik Emas melewati lengkung gerbang dan 8 Rantai Besi.',
      moves: 27,
      colors: 6,
      targetScore: 4800,
      holes: archHoles(),
      relics: { count: 3, cols: [2, 5, 6] },
      chains: [
        [2, 2], [2, 5], [3, 2], [3, 5],
        [4, 2], [4, 5], [5, 2], [5, 5],
      ],
    },
    {
      name: 'Balkon Rubi & Es',
      goal: 'Cairkan 14 Es Beku, putuskan 10 Rantai, dan kumpulkan 16 Rubi.',
      moves: 28,
      colors: 6,
      targetScore: 5000,
      holes: twinAlleyHoles(),
      ice: rectCells(2, 3, 5, 4).concat([[3, 1], [4, 1], [3, 6], [4, 6], [1, 3], [6, 4]]),
      chains: [
        [1, 1], [1, 6], [2, 3], [2, 4], [5, 3],
        [5, 4], [6, 1], [6, 6], [3, 0], [4, 7],
      ],
      collect: { 0: 16 },
    },
    {
      name: 'Kubah Gletser Sultan',
      goal: 'Ujian Babak 3: Turunkan 3 Relik Emas, cairkan Es Ganda di jam pasir, dan putuskan 10 Rantai!',
      boss: true,
      moves: 29,
      colors: 6,
      targetScore: 5400,
      holes: hourglassHoles(),
      relics: { count: 3, cols: [2, 4, 5] },
      ice: rectCells(2, 2, 5, 5),
      iceDouble: [[3, 3], [3, 4], [4, 3], [4, 4]],
      chains: [
        [1, 2], [1, 5], [2, 2], [2, 5], [5, 2],
        [5, 5], [6, 2], [6, 5], [3, 2], [4, 5],
      ],
    },

    // ===== BABAK 4 (Lv 31–40): Brankas Pusaka & Labirin Cermin =====
    {
      name: 'Brankas Catur Kristal',
      goal: 'Cairkan 18 ubin Es Ganda berpola catur di ruang bazar tertutup.',
      moves: 26,
      colors: 6,
      targetScore: 4800,
      holes: [[0, 0], [0, 7], [7, 0], [7, 7]],
      ice: checkerCells(1, 1, 6, 6, 1),
      iceDouble: checkerCells(2, 2, 5, 5, 1),
    },
    {
      name: 'Lorong Safir Berantai',
      goal: 'Kumpulkan 20 Safir dan bebaskan 12 Rantai Besi di salib perak.',
      moves: 27,
      colors: 6,
      targetScore: 5000,
      holes: cornersCross(),
      chains: [
        [1, 3], [1, 4], [2, 2], [2, 5], [3, 2], [3, 5],
        [4, 2], [4, 5], [5, 2], [5, 5], [6, 3], [6, 4],
      ],
      collect: { 2: 20 },
    },
    {
      name: 'Terowongan Relik Kembar',
      goal: 'Turunkan 3 Relik Emas mengitari pilar tengah yang dikelilingi Es Beku.',
      moves: 27,
      colors: 6,
      targetScore: 5200,
      holes: centerPillarHoles(),
      relics: { count: 3, cols: [1, 2, 6] },
      ice: [
        [2, 1], [2, 2], [2, 5], [2, 6],
        [5, 1], [5, 2], [5, 5], [5, 6],
        [3, 1], [3, 6], [4, 1], [4, 6],
      ],
      iceDouble: [[2, 2], [2, 5], [5, 2], [5, 5]],
    },
    {
      name: 'Teras Topas & Zamrud',
      goal: 'Kumpulkan 18 Topas dan 18 Zamrud sambil memecah 12 Es Beku.',
      moves: 28,
      colors: 6,
      targetScore: 5400,
      holes: gateHoles(),
      ice: rectCells(2, 2, 5, 5).slice(0, 12),
      collect: { 1: 18, 3: 18 },
    },
    {
      name: 'Benteng Rantai Kembar',
      goal: 'Putuskan 14 Rantai Besi dan cairkan 12 Es Beku di dua lorong sempit.',
      moves: 28,
      colors: 6,
      targetScore: 5600,
      holes: twinAlleyHoles(),
      ice: rectCells(2, 3, 5, 4).concat([[3, 2], [4, 2], [3, 5], [4, 5]]),
      chains: [
        [0, 2], [0, 5], [2, 0], [2, 7], [3, 1], [3, 6],
        [4, 1], [4, 6], [5, 0], [5, 7], [7, 2], [7, 5],
        [3, 3], [4, 4],
      ],
    },
    {
      name: 'Kubah Mutiara Beku',
      goal: 'Raih 5.800 poin dan cairkan 16 ubin Es Ganda di lengkung istana.',
      moves: 28,
      colors: 6,
      targetScore: 5800,
      requireScore: true,
      holes: archHoles(),
      ice: rectCells(2, 2, 5, 5),
      iceDouble: rectCells(3, 2, 4, 5),
    },
    {
      name: 'Peti Relik Berlian',
      goal: 'Turunkan 3 Relik Emas menembus 12 Es Beku dan 10 Rantai di papan berlian.',
      moves: 29,
      colors: 6,
      targetScore: 6000,
      holes: cornersDiamond(),
      relics: { count: 3, cols: [2, 3, 5] },
      ice: rectCells(3, 2, 5, 5),
      chains: [
        [2, 2], [2, 3], [2, 4], [2, 5],
        [3, 1], [3, 6], [4, 1], [4, 6], [5, 3], [5, 4],
      ],
    },
    {
      name: 'Aula Cermin Kecubung',
      goal: 'Kumpulkan 22 Kecubung, cairkan 14 Es Beku, dan bebaskan 8 Rantai.',
      moves: 29,
      colors: 6,
      targetScore: 6200,
      holes: gateHoles(),
      ice: [
        [1, 2], [1, 5], [2, 2], [2, 3], [2, 4], [2, 5],
        [5, 2], [5, 3], [5, 4], [5, 5], [6, 2], [6, 5],
        [3, 3], [4, 4],
      ],
      chains: [
        [2, 1], [2, 6], [3, 2], [3, 5],
        [4, 2], [4, 5], [5, 1], [5, 6],
      ],
      collect: { 4: 22 },
    },
    {
      name: 'Menara Empat Relik',
      goal: 'Turunkan 4 Relik Emas melalui jembatan batu berselimut es tebal.',
      moves: 30,
      colors: 6,
      targetScore: 6500,
      holes: [[0, 0], [0, 7], [3, 0], [4, 0], [3, 7], [4, 7]],
      relics: { count: 4, cols: [1, 3, 4, 6] },
      ice: rectCells(4, 1, 5, 6),
      iceDouble: [[4, 3], [4, 4], [5, 3], [5, 4]],
    },
    {
      name: 'Gerbang Naga Safir',
      goal: 'Ujian Babak 4: Turunkan 3 Relik Emas, kumpulkan 16 Safir, dan hancurkan Es Ganda + Rantai!',
      boss: true,
      moves: 31,
      colors: 6,
      targetScore: 6800,
      holes: cornersDiamond(),
      relics: { count: 3, cols: [2, 4, 5] },
      ice: rectCells(2, 2, 5, 5),
      iceDouble: [[3, 2], [3, 3], [3, 4], [3, 5], [4, 3], [4, 4]],
      chains: [
        [2, 1], [2, 6], [3, 1], [3, 6],
        [4, 1], [4, 6], [5, 1], [5, 6],
      ],
      collect: { 2: 16 },
    },

    // ===== BABAK 5 (Lv 41–50): Istana Astral & Puncak Bazar =====
    {
      name: 'Taman Bintang Astral',
      goal: 'Raih 6.800 poin dan kumpulkan 20 Rubi dengan ledakan Mode Pusaran Demam.',
      moves: 28,
      colors: 6,
      targetScore: 6800,
      requireScore: true,
      holes: centerPillarHoles(),
      collect: { 0: 20 },
      chains: [
        [2, 2], [2, 3], [2, 4], [2, 5],
        [5, 2], [5, 3], [5, 4], [5, 5],
      ],
    },
    {
      name: 'Katedral Kristal Ganda',
      goal: 'Cairkan 20 ubin Es Ganda yang mengunci aula katedral salib.',
      moves: 29,
      colors: 6,
      targetScore: 7000,
      holes: cornersCross(),
      ice: rectCells(2, 2, 5, 5).concat([[1, 3], [1, 4], [6, 3], [6, 4]]),
      iceDouble: rectCells(2, 2, 5, 5),
    },
    {
      name: 'Jembatan Relik Astral',
      goal: 'Turunkan 4 Relik Emas melewati pinggang jam pasir berantai besi.',
      moves: 30,
      colors: 6,
      targetScore: 7200,
      holes: hourglassHoles(),
      relics: { count: 4, cols: [2, 3, 4, 5] },
      chains: [
        [2, 2], [2, 5], [3, 2], [3, 5],
        [4, 2], [4, 5], [5, 2], [5, 5],
      ],
    },
    {
      name: 'Brankas Empat Warna',
      goal: 'Kumpulkan 14 Rubi, 14 Zamrud, dan 14 Topas sambil memutus 12 Rantai.',
      moves: 30,
      colors: 6,
      targetScore: 7400,
      holes: gateHoles(),
      chains: [
        [1, 2], [1, 5], [2, 1], [2, 6], [3, 3], [3, 4],
        [4, 3], [4, 4], [5, 1], [5, 6], [6, 2], [6, 5],
      ],
      collect: { 0: 14, 1: 14, 3: 14 },
    },
    {
      name: 'Cincin Es & Besi',
      goal: 'Cairkan 18 Es Ganda dan putuskan 14 Rantai Besi mengelilingi pilar pusat.',
      moves: 30,
      colors: 6,
      targetScore: 7600,
      holes: centerPillarHoles(),
      ice: [
        [1, 2], [1, 3], [1, 4], [1, 5],
        [2, 1], [2, 2], [2, 5], [2, 6],
        [5, 1], [5, 2], [5, 5], [5, 6],
        [6, 2], [6, 3], [6, 4], [6, 5],
        [3, 2], [4, 5],
      ],
      iceDouble: [[2, 2], [2, 5], [5, 2], [5, 5], [3, 2], [4, 5]],
      chains: [
        [2, 3], [2, 4], [3, 1], [3, 5], [3, 6],
        [4, 1], [4, 2], [4, 6], [5, 3], [5, 4],
        [1, 1], [1, 6], [6, 1], [6, 6],
      ],
    },
    {
      name: 'Karavan Langit Malam',
      goal: 'Turunkan 4 Relik Emas dan cairkan 16 Es Beku di lorong kembar.',
      moves: 31,
      colors: 6,
      targetScore: 7800,
      holes: twinAlleyHoles(),
      relics: { count: 4, cols: [1, 3, 4, 6] },
      ice: rectCells(3, 1, 4, 6).concat([[5, 3], [5, 4], [6, 3], [6, 4]]),
      iceDouble: [[3, 3], [3, 4], [4, 3], [4, 4]],
    },
    {
      name: 'Kubah Mutiara Agung',
      goal: 'Kumpulkan 24 Mutiara dan cairkan 16 Es Ganda di lengkung gerbang.',
      moves: 31,
      colors: 6,
      targetScore: 8000,
      holes: archHoles(),
      ice: rectCells(2, 2, 5, 5),
      iceDouble: [[2, 2], [2, 5], [3, 3], [3, 4], [4, 3], [4, 4], [5, 2], [5, 5]],
      chains: [[1, 3], [1, 4], [3, 1], [3, 6], [4, 1], [4, 6]],
      collect: { 5: 24 },
    },
    {
      name: 'Benteng Pusaran Emas',
      goal: 'Raih 8.200 poin, cairkan 16 Es Beku, dan bebaskan 12 Rantai di papan berlian.',
      moves: 31,
      colors: 6,
      targetScore: 8200,
      requireScore: true,
      holes: cornersDiamond(),
      ice: rectCells(2, 2, 5, 5),
      iceDouble: rectCells(3, 3, 4, 4),
      chains: [
        [1, 2], [1, 5], [2, 1], [2, 6], [3, 1], [3, 6],
        [4, 1], [4, 6], [5, 1], [5, 6], [6, 2], [6, 5],
      ],
    },
    {
      name: 'Gerbang Bintang Terakhir',
      goal: 'Turunkan 4 Relik Emas, cairkan 16 Es Ganda, dan putuskan 12 Rantai Besi.',
      moves: 32,
      colors: 6,
      targetScore: 8600,
      holes: gateHoles(),
      relics: { count: 4, cols: [2, 3, 4, 5] },
      ice: rectCells(3, 2, 6, 5),
      iceDouble: [[4, 2], [4, 3], [4, 4], [4, 5], [5, 3], [5, 4]],
      chains: [
        [2, 1], [2, 2], [2, 5], [2, 6],
        [3, 1], [3, 6], [4, 1], [4, 6],
        [5, 1], [5, 6], [1, 3], [1, 4],
      ],
    },
    {
      name: 'Singgasana Pusaran Abadi',
      goal: 'Ujian Babak 5: Turunkan 4 Relik Emas, cairkan 18 Es Ganda, dan bebaskan 12 Rantai demi Mahkota Abadi!',
      boss: true,
      moves: 34,
      colors: 6,
      targetScore: 9500,
      holes: [[0, 0], [0, 7], [7, 0], [7, 7]],
      relics: { count: 4, cols: [2, 3, 4, 5] },
      ice: rectCells(3, 2, 6, 5).concat([[2, 3], [2, 4]]),
      iceDouble: [[3, 3], [3, 4], [4, 2], [4, 3], [4, 4], [4, 5], [5, 3], [5, 4]],
      chains: [
        [1, 2], [1, 5], [2, 1], [2, 6], [3, 1], [3, 6],
        [4, 1], [4, 6], [5, 1], [5, 6], [6, 1], [6, 6],
      ],
    },
  ];

  /* ---------- Mount Shell & Canvas ---------- */
  const shell = Supis.mount({
    id: 'pusaran-permata',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'moves', label: 'Langkah', value: 20 },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Pusaran Permata',
      text: 'Tukar permata berfaset, picu Mode Pusaran Demam 2×, dan taklukkan 50 ruang bazar malam.',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Kilat' },
        ],
      },
    ],
    campaign: LEVELS,
    onStart,
    onReady,
    onPause,
    onResume,
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Pusaran Permata');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  /* ---------- State Permainan ---------- */
  let currentLevelIdx = 0;
  let currentDiff = DIFFS.normal;
  let colorCount = 5;
  let grid = [];
  let bottomRow = [];
  let nextGemId = 1;

  let score = 0;
  let moves = 20;
  let target2 = 2400;
  let target3 = 3600;

  let collectTargets = {};
  let collectProgress = {};
  let iceTotal = 0;
  let iceRemaining = 0;
  let chainsTotal = 0;
  let chainsRemaining = 0;
  let relicsTotal = 0;
  let relicsCollected = 0;
  let relicsSpawned = 0;
  let relicCols = [2, 5];

  let phase = 'idle'; // 'idle' | 'swapping' | 'reverting' | 'clearing' | 'falling' | 'celebrating'
  let phaseTimer = 0;
  let swapState = null; // { r1, c1, r2, c2, g1, g2 }
  let pendingClear = null; // { cells: Map, spawns: Array }
  let lastSwapCells = [];
  let combo = 0;

  // Mode Pusaran Demam (Gem Fever): terisi oleh kaskade/kombo & spesial
  let feverCharge = 0; // 0..100
  let feverActive = false;
  let feverTurns = 0;
  let feverPendingBlast = false;
  let feverJustTriggered = false;

  let selected = null; // { r, c }
  let cursor = { r: 3, c: 3, visible: false };
  let dragStart = null; // { r, c, x, y, pointerId }

  let idleTimer = 0;
  let hintMove = null; // { r1, c1, r2, c2 }
  let animTime = 0;
  let shakeTime = 0;
  let shakeMag = 0;

  let particles = [];
  let blastRings = [];
  let popups = [];
  let banner = null; // { text, sub, timer, maxTimer }

  /* ---------- Pembantu Utilitas ---------- */
  function getSkin() {
    return (Supis.skins && Supis.skins.data && Supis.skins.data('pusaran-permata')) || null;
  }

  function cellCenterX(c) {
    return BOARD_X + (c + 0.5) * CELL;
  }

  function cellCenterY(r) {
    return BOARD_Y + (r + 0.5) * CELL;
  }

  function inBounds(r, c) {
    return r >= 0 && r < ROWS && c >= 0 && c < COLS;
  }

  function keyOf(r, c) {
    return r + ',' + c;
  }

  function randomColor() {
    return Math.floor(Math.random() * colorCount);
  }

  function makeGem(color, r, c, special, isRelic) {
    return {
      id: nextGemId++,
      color: isRelic || special === 'prism' ? -1 : color,
      special: special || null,
      isRelic: Boolean(isRelic),
      x: cellCenterX(c),
      y: cellCenterY(r),
      vy: 0,
      scale: 1,
      alpha: 1,
    };
  }

  function updateHud() {
    shell.setHud('level', (currentLevelIdx + 1) + '/' + LEVELS.length);
    shell.setHud('score', Math.round(score));
    shell.setHud('moves', Math.max(0, moves));
  }

  function showBanner(text, sub, dur) {
    banner = { text, sub: sub || '', timer: dur || 1.25, maxTimer: dur || 1.25 };
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color: color || '#fff7d6', life: 0.95, maxLife: 0.95 });
  }

  function addShake(mag, dur) {
    if (Supis.reducedMotion) return;
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  function spawnSparks(x, y, count, colorHint) {
    const skin = getSkin();
    const palette = (skin && skin.sparkColors) || ['#ffe394', '#ff7597', '#7ee8ff', '#ffffff'];
    const total = Supis.reducedMotion ? Math.min(4, count) : count;
    for (let i = 0; i < total; i++) {
      const a = flair() * Math.PI * 2;
      const spd = 60 + flair() * 170;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        size: 3 + flair() * 3.5,
        rot: flair() * Math.PI * 2,
        vrot: (flair() - 0.5) * 9,
        color: i % 2 === 0 && colorHint ? colorHint : palette[i % palette.length],
        life: 0.42 + flair() * 0.34,
        maxLife: 0.76,
        alpha: 1,
      });
    }
  }

  function spawnRing(x, y, maxR, color) {
    blastRings.push({ kind: 'ring', x, y, r: 10, maxR, color, life: 0.34, maxLife: 0.34, alpha: 1 });
  }

  function spawnBeam(kind, pos, color) {
    if (kind === 'beamH') {
      blastRings.push({
        kind: 'beamH',
        x1: BOARD_X,
        x2: BOARD_X + BOARD_W,
        y: cellCenterY(pos),
        thickness: 22,
        color,
        life: 0.32,
        maxLife: 0.32,
        alpha: 1,
      });
    } else {
      blastRings.push({
        kind: 'beamV',
        x: cellCenterX(pos),
        y1: BOARD_Y,
        y2: BOARD_Y + BOARD_H,
        thickness: 22,
        color,
        life: 0.32,
        maxLife: 0.32,
        alpha: 1,
      });
    }
  }

  function gemColorHex(colorIdx) {
    const skin = getSkin();
    if (skin && skin.gems && colorIdx >= 0 && colorIdx < skin.gems.length) {
      return skin.gems[colorIdx].mid;
    }
    const fallback = ['#f43f5e', '#10b981', '#3b82f6', '#f59e0b', '#a855f7', '#e2e8f0'];
    return fallback[colorIdx] || '#f8d878';
  }

  /* ---------- Pembentukan Papan Awal ---------- */
  function initLevel(levelIndex, diffKey) {
    currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    currentDiff = DIFFS[diffKey] || DIFFS.normal;
    const lv = LEVELS[currentLevelIdx];

    colorCount = lv.colors;
    if (currentDiff.earlyFiveColors && currentLevelIdx < 10) {
      colorCount = Math.min(colorCount, 5);
    }

    moves = Math.max(10, lv.moves + currentDiff.moveDelta);
    score = 0;
    target2 = Math.round(lv.targetScore * 1.45);
    target3 = Math.round(lv.targetScore * 2.05);

    collectTargets = {};
    collectProgress = {};
    if (lv.collect) {
      for (const k of Object.keys(lv.collect)) {
        const cIdx = Number(k);
        collectTargets[cIdx] = lv.collect[k];
        collectProgress[cIdx] = 0;
      }
    }

    // Inisialisasi grid kosong
    grid = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) {
        row.push({ hole: false, ice: 0, chain: false, gem: null });
      }
      grid.push(row);
    }

    // Lubang papan
    if (lv.holes) {
      for (const [r, c] of lv.holes) {
        if (inBounds(r, c)) grid[r][c].hole = true;
      }
    }

    // Hitung baris terbawah aktif tiap kolom (untuk pengumpulan relik)
    bottomRow = new Array(COLS).fill(ROWS - 1);
    for (let c = 0; c < COLS; c++) {
      let br = -1;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (!grid[r][c].hole) {
          br = r;
          break;
        }
      }
      bottomRow[c] = br;
    }

    // Es beku
    iceTotal = 0;
    if (lv.ice) {
      for (const [r, c] of lv.ice) {
        if (inBounds(r, c) && !grid[r][c].hole) {
          grid[r][c].ice = 1;
        }
      }
    }
    if (lv.iceDouble) {
      for (const [r, c] of lv.iceDouble) {
        if (inBounds(r, c) && !grid[r][c].hole) {
          grid[r][c].ice = 2;
        }
      }
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) iceTotal += grid[r][c].ice;
    }
    iceRemaining = iceTotal;

    // Rantai besi
    chainsTotal = 0;
    if (lv.chains) {
      for (const [r, c] of lv.chains) {
        if (inBounds(r, c) && !grid[r][c].hole) {
          grid[r][c].chain = true;
          chainsTotal++;
        }
      }
    }
    chainsRemaining = chainsTotal;

    // Relik emas
    relicsTotal = lv.relics ? lv.relics.count : 0;
    relicsCollected = 0;
    relicsSpawned = 0;
    relicCols = (lv.relics && lv.relics.cols) || [2, 5];

    populateCleanBoard();

    // Letakkan relik awal di baris teratas kolom relik (maksimal 2 relik di papan awal)
    if (relicsTotal > 0) {
      const initialRelics = Math.min(2, relicsTotal);
      for (let i = 0; i < initialRelics; i++) {
        const col = relicCols[i % relicCols.length];
        for (let r = 0; r < ROWS - 2; r++) {
          if (!grid[r][col].hole && !grid[r][col].chain) {
            grid[r][col].gem = makeGem(-1, r, col, null, true);
            relicsSpawned++;
            break;
          }
        }
      }
      if (findValidMoves().length === 0) {
        shuffleBoard(true);
      }
    }

    phase = 'idle';
    phaseTimer = 0;
    swapState = null;
    pendingClear = null;
    lastSwapCells = [];
    combo = 0;
    feverCharge = 0;
    feverActive = false;
    feverTurns = 0;
    feverPendingBlast = false;
    feverJustTriggered = false;
    selected = null;
    dragStart = null;
    idleTimer = 0;
    hintMove = null;
    particles = [];
    blastRings = [];
    popups = [];
    banner = null;

    // Posisikan kursor di sel aktif tengah
    cursor = { r: 3, c: 3, visible: false };
    if (grid[cursor.r][cursor.c].hole) {
      outer: for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (!grid[r][c].hole) {
            cursor.r = r;
            cursor.c = c;
            break outer;
          }
        }
      }
    }

    updateHud();
  }

  function causesMatchAt(r, c, color) {
    // Cek 2 kiri
    if (
      c >= 2 &&
      !grid[r][c - 1].hole &&
      !grid[r][c - 2].hole &&
      grid[r][c - 1].gem &&
      grid[r][c - 2].gem &&
      grid[r][c - 1].gem.color === color &&
      grid[r][c - 2].gem.color === color
    ) {
      return true;
    }
    // Cek 2 atas
    if (
      r >= 2 &&
      !grid[r - 1][c].hole &&
      !grid[r - 2][c].hole &&
      grid[r - 1][c].gem &&
      grid[r - 2][c].gem &&
      grid[r - 1][c].gem.color === color &&
      grid[r - 2][c].gem.color === color
    ) {
      return true;
    }
    return false;
  }

  function populateCleanBoard() {
    for (let attempt = 0; attempt < 40; attempt++) {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (grid[r][c].hole) {
            grid[r][c].gem = null;
            continue;
          }
          const choices = [];
          for (let col = 0; col < colorCount; col++) {
            if (!causesMatchAt(r, c, col)) choices.push(col);
          }
          const picked = choices.length ? choices[Math.floor(Math.random() * choices.length)] : randomColor();
          grid[r][c].gem = makeGem(picked, r, c, null, false);
        }
      }
      if (!hasAnyMatch() && findValidMoves().length > 0) return;
    }
    // Fallback jaminan: paksa satu langkah valid tanpa match-3 awal
    ensureGuaranteedMove();
  }

  function ensureGuaranteedMove() {
    // Cari pola 3 sel bebas sejajar + 1 tetangga untuk menjamin langkah valid
    for (let r = 0; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS - 2; c++) {
        const a = grid[r][c];
        const b = grid[r][c + 1];
        const d = grid[r + 1][c + 2];
        const e = grid[r][c + 2];
        if (!a.hole && !b.hole && !d.hole && !e.hole && !d.chain && !e.chain && a.gem && b.gem && d.gem && e.gem) {
          if (!a.gem.isRelic && !b.gem.isRelic && !d.gem.isRelic && !e.gem.isRelic) {
            const targetCol = a.gem.color >= 0 ? a.gem.color : 0;
            const otherCol = (targetCol + 1) % colorCount;
            a.gem.color = targetCol;
            b.gem.color = targetCol;
            e.gem.color = otherCol;
            d.gem.color = targetCol;
            if (!hasAnyMatch() && findValidMoves().length > 0) return;
          }
        }
      }
    }
  }

  /* ---------- Deteksi Match & Langkah Valid ---------- */
  function hasAnyMatch() {
    // Horizontal
    for (let r = 0; r < ROWS; r++) {
      let run = 1;
      for (let c = 1; c < COLS; c++) {
        const prev = grid[r][c - 1].gem;
        const curr = grid[r][c].gem;
        if (prev && curr && prev.color >= 0 && prev.color === curr.color) {
          run++;
          if (run >= 3) return true;
        } else {
          run = 1;
        }
      }
    }
    // Vertikal
    for (let c = 0; c < COLS; c++) {
      let run = 1;
      for (let r = 1; r < ROWS; r++) {
        const prev = grid[r - 1][c].gem;
        const curr = grid[r][c].gem;
        if (prev && curr && prev.color >= 0 && prev.color === curr.color) {
          run++;
          if (run >= 3) return true;
        } else {
          run = 1;
        }
      }
    }
    return false;
  }

  function findMatchGroups() {
    const hRuns = [];
    const vRuns = [];

    // Scan horizontal
    for (let r = 0; r < ROWS; r++) {
      let c = 0;
      while (c < COLS) {
        const g = grid[r][c].gem;
        if (!g || g.color < 0) {
          c++;
          continue;
        }
        let end = c + 1;
        while (end < COLS && grid[r][end].gem && grid[r][end].gem.color === g.color) end++;
        const len = end - c;
        if (len >= 3) {
          const cells = [];
          for (let k = c; k < end; k++) cells.push({ r, c: k });
          hRuns.push({ dir: 'h', color: g.color, len, cells });
        }
        c = end;
      }
    }

    // Scan vertikal
    for (let c = 0; c < COLS; c++) {
      let r = 0;
      while (r < ROWS) {
        const g = grid[r][c].gem;
        if (!g || g.color < 0) {
          r++;
          continue;
        }
        let end = r + 1;
        while (end < ROWS && grid[end][c].gem && grid[end][c].gem.color === g.color) end++;
        const len = end - r;
        if (len >= 3) {
          const cells = [];
          for (let k = r; k < end; k++) cells.push({ r: k, c });
          vRuns.push({ dir: 'v', color: g.color, len, cells });
        }
        r = end;
      }
    }

    const allRuns = hRuns.concat(vRuns);
    if (!allRuns.length) return [];

    // Gabungkan run beririsan yang warnanya sama
    const cellToRuns = new Map();
    allRuns.forEach((run, idx) => {
      for (const cell of run.cells) {
        const k = keyOf(cell.r, cell.c);
        if (!cellToRuns.has(k)) cellToRuns.set(k, []);
        cellToRuns.get(k).push(idx);
      }
    });

    const visited = new Set();
    const groups = [];
    for (let i = 0; i < allRuns.length; i++) {
      if (visited.has(i)) continue;
      const queue = [i];
      visited.add(i);
      const runIndices = [];
      while (queue.length) {
        const cur = queue.shift();
        runIndices.push(cur);
        for (const cell of allRuns[cur].cells) {
          const neighbors = cellToRuns.get(keyOf(cell.r, cell.c)) || [];
          for (const nb of neighbors) {
            if (!visited.has(nb) && allRuns[nb].color === allRuns[cur].color) {
              visited.add(nb);
              queue.push(nb);
            }
          }
        }
      }

      const cellMap = new Map();
      let maxH = 0;
      let maxV = 0;
      const color = allRuns[runIndices[0]].color;
      const hKeys = new Set();
      const vKeys = new Set();

      for (const idx of runIndices) {
        const run = allRuns[idx];
        if (run.dir === 'h') maxH = Math.max(maxH, run.len);
        else maxV = Math.max(maxV, run.len);
        for (const cell of run.cells) {
          const k = keyOf(cell.r, cell.c);
          cellMap.set(k, cell);
          if (run.dir === 'h') hKeys.add(k);
          else vKeys.add(k);
        }
      }

      let intersection = null;
      for (const k of hKeys) {
        if (vKeys.has(k)) {
          intersection = cellMap.get(k);
          break;
        }
      }

      groups.push({
        color,
        maxH,
        maxV,
        intersection,
        cells: Array.from(cellMap.values()),
      });
    }

    return groups;
  }

  function findValidMoves() {
    const valid = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cellA = grid[r][c];
        if (cellA.hole || cellA.chain || !cellA.gem) continue;
        const dirs = [
          [0, 1],
          [1, 0],
        ];
        for (const [dr, dc] of dirs) {
          const r2 = r + dr;
          const c2 = c + dc;
          if (!inBounds(r2, c2)) continue;
          const cellB = grid[r2][c2];
          if (cellB.hole || cellB.chain || !cellB.gem) continue;

          const gA = cellA.gem;
          const gB = cellB.gem;

          // Spesial + spesial selalu valid
          if (gA.special && gB.special) {
            valid.push({ r1: r, c1: c, r2, c2, priority: 10 });
            continue;
          }
          // Pelangi + permata biasa selalu valid
          if ((gA.special === 'prism' && !gB.isRelic) || (gB.special === 'prism' && !gA.isRelic)) {
            valid.push({ r1: r, c1: c, r2, c2, priority: 9 });
            continue;
          }
          // Tukar sementara untuk cek match
          cellA.gem = gB;
          cellB.gem = gA;
          const ok = hasAnyMatch();
          cellA.gem = gA;
          cellB.gem = gB;
          if (ok) {
            valid.push({ r1: r, c1: c, r2, c2, priority: 1 });
          }
        }
      }
    }
    return valid;
  }

  function shuffleBoard(silent) {
    const freeCells = [];
    const colors = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c];
        if (!cell.hole && !cell.chain && cell.gem && !cell.gem.isRelic && !cell.gem.special) {
          freeCells.push({ r, c });
          colors.push(cell.gem.color);
        }
      }
    }

    for (let attempt = 0; attempt < 35; attempt++) {
      for (let i = colors.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = colors[i];
        colors[i] = colors[j];
        colors[j] = tmp;
      }
      for (let i = 0; i < freeCells.length; i++) {
        const { r, c } = freeCells[i];
        grid[r][c].gem.color = colors[i];
      }
      if (!hasAnyMatch() && findValidMoves().length > 0) {
        if (!silent) {
          showBanner('Papan Dikocok Ulang!', 'Langkah baru siap dimainkan', 1.35);
          Supis.sound.play('permata-swap', 1.2);
        }
        return;
      }
    }

    // Jika warna terlalu sedikit untuk memicu langkah alami, buat ulang warna bebas secara bersih
    for (const { r, c } of freeCells) {
      grid[r][c].gem.color = randomColor();
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c];
        if (!cell.hole && !cell.chain && cell.gem && !cell.gem.isRelic && !cell.gem.special) {
          if (causesMatchAt(r, c, cell.gem.color)) {
            for (let col = 0; col < colorCount; col++) {
              if (!causesMatchAt(r, c, col)) {
                cell.gem.color = col;
                break;
              }
            }
          }
        }
      }
    }
    if (findValidMoves().length === 0) ensureGuaranteedMove();
    if (!silent) {
      showBanner('Papan Dikocok Ulang!', 'Permata tersusun ulang', 1.35);
      Supis.sound.play('permata-swap', 1.2);
    }
  }

  /* ---------- Aksi Tukar & Eksekusi Ledakan ---------- */
  function canSwapCells(r1, c1, r2, c2) {
    if (phase !== 'idle' || shell.state !== 'playing') return false;
    if (!inBounds(r1, c1) || !inBounds(r2, c2)) return false;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
    const a = grid[r1][c1];
    const b = grid[r2][c2];
    if (a.hole || b.hole || a.chain || b.chain || !a.gem || !b.gem) return false;
    return true;
  }

  function startSwap(r1, c1, r2, c2) {
    if (!canSwapCells(r1, c1, r2, c2)) return false;
    selected = null;
    hintMove = null;
    idleTimer = 0;
    swapState = {
      r1,
      c1,
      r2,
      c2,
      g1: grid[r1][c1].gem,
      g2: grid[r2][c2].gem,
    };
    phase = 'swapping';
    phaseTimer = 0;
    Supis.sound.play('permata-swap');
    return true;
  }

  function mostFrequentColor() {
    const counts = new Array(colorCount).fill(0);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const g = grid[r][c].gem;
        if (g && g.color >= 0 && g.color < colorCount) counts[g.color]++;
      }
    }
    let best = 0;
    for (let i = 1; i < counts.length; i++) {
      if (counts[i] > counts[best]) best = i;
    }
    return best;
  }

  function expandSpecialChain(initialMap, skipSpawnKeys) {
    const finalCells = new Map(initialMap);
    const triggered = new Set();
    const queue = Array.from(initialMap.values());
    let usedLine = false;
    let usedBomb = false;
    let usedPrism = false;

    const addCell = (r, c) => {
      if (!inBounds(r, c) || grid[r][c].hole) return;
      const g = grid[r][c].gem;
      if (!g || g.isRelic) return;
      const k = keyOf(r, c);
      if (!finalCells.has(k)) {
        const entry = { r, c };
        finalCells.set(k, entry);
        queue.push(entry);
      }
    };

    while (queue.length) {
      const { r, c } = queue.shift();
      const k = keyOf(r, c);
      if (triggered.has(k) || (skipSpawnKeys && skipSpawnKeys.has(k))) continue;
      const g = grid[r][c].gem;
      if (!g || !g.special) continue;
      triggered.add(k);

      if (g.special === 'lineH') {
        usedLine = true;
        spawnBeam('beamH', r, gemColorHex(g.color));
        for (let cc = 0; cc < COLS; cc++) addCell(r, cc);
      } else if (g.special === 'lineV') {
        usedLine = true;
        spawnBeam('beamV', c, gemColorHex(g.color));
        for (let rr = 0; rr < ROWS; rr++) addCell(rr, c);
      } else if (g.special === 'bomb') {
        usedBomb = true;
        spawnRing(cellCenterX(c), cellCenterY(r), CELL * 1.9, gemColorHex(g.color));
        addShake(5, 0.18);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) addCell(r + dr, c + dc);
        }
      } else if (g.special === 'prism') {
        usedPrism = true;
        const targetCol = mostFrequentColor();
        spawnRing(cellCenterX(c), cellCenterY(r), CELL * 3.4, '#f0abfc');
        addShake(6, 0.22);
        for (let rr = 0; rr < ROWS; rr++) {
          for (let cc = 0; cc < COLS; cc++) {
            const gg = grid[rr][cc].gem;
            if (gg && gg.color === targetCol) addCell(rr, cc);
          }
        }
      }
    }

    if (usedPrism) Supis.sound.play('permata-prism');
    else if (usedBomb) Supis.sound.play('permata-bomb');
    else if (usedLine) Supis.sound.play('permata-line');

    return finalCells;
  }

  function finishSwapEvaluation() {
    const { r1, c1, r2, c2, g1, g2 } = swapState;
    // Terapkan posisi tukar pada grid
    grid[r1][c1].gem = g2;
    grid[r2][c2].gem = g1;
    g2.x = cellCenterX(c1);
    g2.y = cellCenterY(r1);
    g1.x = cellCenterX(c2);
    g1.y = cellCenterY(r2);

    const isDualSpecial = Boolean(g1.special && g2.special);
    const isPrismSwap =
      (g1.special === 'prism' && !g2.isRelic) || (g2.special === 'prism' && !g1.isRelic);

    if (isDualSpecial || isPrismSwap) {
      moves = Math.max(0, moves - 1);
      combo = 1;
      lastSwapCells = [
        { r: r1, c: c1 },
        { r: r2, c: c2 },
      ];
      updateHud();

      const clearMap = new Map();
      const addTarget = (r, c) => {
        if (!inBounds(r, c) || grid[r][c].hole) return;
        const gg = grid[r][c].gem;
        if (gg && !gg.isRelic) clearMap.set(keyOf(r, c), { r, c });
      };

      // Sel yang ditukar ikut dibersihkan
      addTarget(r1, c1);
      addTarget(r2, c2);

      if (g1.special === 'prism' && g2.special === 'prism') {
        // Pelangi + Pelangi: Sapu seluruh papan!
        showBanner('KOMBO PELANGI GANDA!', 'Seluruh papan tersapu!', 1.2);
        Supis.sound.play('permata-prism', 1.15);
        addShake(9, 0.3);
        spawnRing(BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H / 2, BOARD_W * 0.65, '#f0abfc');
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) addTarget(r, c);
        }
      } else if (g1.special === 'prism' || g2.special === 'prism') {
        const other = g1.special === 'prism' ? g2 : g1;
        const targetColor = other.color >= 0 ? other.color : mostFrequentColor();
        const upgradeType = other.special; // null | 'lineH' | 'lineV' | 'bomb'
        Supis.sound.play('permata-prism');
        addShake(6, 0.22);
        if (upgradeType) {
          showBanner('KOMBO PELANGI SPESIAL!', 'Semua permata sewarna meledak!', 1.15);
        }
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const gg = grid[r][c].gem;
            if (gg && gg.color === targetColor) {
              if (upgradeType) {
                gg.special = upgradeType === 'bomb' ? 'bomb' : (r + c) % 2 === 0 ? 'lineH' : 'lineV';
              }
              addTarget(r, c);
            }
          }
        }
      } else if (
        (g1.special === 'lineH' || g1.special === 'lineV') &&
        (g2.special === 'lineH' || g2.special === 'lineV')
      ) {
        // Garis + Garis: Tanda tambah penuh (+)
        showBanner('KOMBO SALIB CAHAYA!', 'Satu baris & kolom disapu!', 1.05);
        Supis.sound.play('permata-line', 1.12);
        addShake(6, 0.22);
        spawnBeam('beamH', r2, '#fde047');
        spawnBeam('beamV', c2, '#7ee8ff');
        for (let c = 0; c < COLS; c++) addTarget(r2, c);
        for (let r = 0; r < ROWS; r++) addTarget(r, c2);
      } else if (g1.special === 'bomb' && g2.special === 'bomb') {
        // Bom + Bom: Ledakan raksasa 5x5
        showBanner('BOM MEGA 5×5!', 'Ledakan raksasa!', 1.1);
        Supis.sound.play('permata-bomb', 0.9);
        addShake(9, 0.28);
        spawnRing(cellCenterX(c2), cellCenterY(r2), CELL * 3.1, '#fb923c');
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) addTarget(r2 + dr, c2 + dc);
        }
      } else {
        // Garis + Bom: 3 baris & 3 kolom penuh!
        showBanner('KOMBO GARIS × BOM!', '3 baris & 3 kolom meledak!', 1.15);
        Supis.sound.play('permata-bomb', 1.1);
        Supis.sound.play('permata-line', 1.05);
        addShake(8, 0.26);
        for (let d = -1; d <= 1; d++) {
          if (inBounds(r2 + d, 0)) {
            spawnBeam('beamH', r2 + d, '#fb923c');
            for (let c = 0; c < COLS; c++) addTarget(r2 + d, c);
          }
          if (inBounds(0, c2 + d)) {
            spawnBeam('beamV', c2 + d, '#fde047');
            for (let r = 0; r < ROWS; r++) addTarget(r, c2 + d);
          }
        }
      }

      // Cegah special awal di (r1,c1)/(r2,c2) dari meledak ganda secara tak terduga dengan mengizinkan rantai dari sel lain
      const finalCells = expandSpecialChain(clearMap, new Set([keyOf(r1, c1), keyOf(r2, c2)]));
      pendingClear = { cells: finalCells, spawns: [], bonusScore: 220 };
      phase = 'clearing';
      phaseTimer = 0;
      swapState = null;
      return;
    }

    // Tukar biasa: cek match
    const groups = findMatchGroups();
    if (!groups.length) {
      // Tidak valid -> kembalikan
      grid[r1][c1].gem = g1;
      grid[r2][c2].gem = g2;
      phase = 'reverting';
      phaseTimer = 0;
      Supis.sound.play('permata-bad');
      return;
    }

    moves = Math.max(0, moves - 1);
    combo = 0;
    lastSwapCells = [
      { r: r1, c: c1 },
      { r: r2, c: c2 },
    ];
    updateHud();
    swapState = null;
    queueMatchesClear(groups);
  }

  function pickSpawnCell(group) {
    // 1. Utamakan sel yang baru ditukar jika ada di grup & tidak terantai
    for (const sc of lastSwapCells) {
      for (const cell of group.cells) {
        if (cell.r === sc.r && cell.c === sc.c && !grid[cell.r][cell.c].chain) {
          return cell;
        }
      }
    }
    // 2. Jika bentuk L/T, pakai titik irisan
    if (group.intersection && !grid[group.intersection.r][group.intersection.c].chain) {
      return group.intersection;
    }
    // 3. Pilih tengah grup
    return group.cells[Math.floor(group.cells.length / 2)];
  }

  function queueMatchesClear(groups) {
    combo++;
    const initialMap = new Map();
    const spawns = [];
    const spawnKeys = new Set();

    for (const grp of groups) {
      for (const cell of grp.cells) {
        initialMap.set(keyOf(cell.r, cell.c), cell);
      }

      // Tentukan apakah grup membentuk permata spesial
      let specialType = null;
      if (grp.maxH >= 5 || grp.maxV >= 5) {
        specialType = 'prism';
      } else if (grp.maxH >= 3 && grp.maxV >= 3) {
        specialType = 'bomb';
      } else if (grp.maxH === 4) {
        specialType = 'lineH';
      } else if (grp.maxV === 4) {
        specialType = 'lineV';
      }

      if (specialType) {
        const pos = pickSpawnCell(grp);
        const k = keyOf(pos.r, pos.c);
        if (!spawnKeys.has(k)) {
          spawnKeys.add(k);
          spawns.push({
            r: pos.r,
            c: pos.c,
            color: specialType === 'prism' ? -1 : grp.color,
            special: specialType,
          });
        }
      }
    }

    // Jalankan reaksi berantai untuk spesial yang ikut terkena match (bukan yang baru lahir)
    const finalCells = expandSpecialChain(initialMap, null);

    // Nada meningkat merdu sesuai cascade kombo + banner & micro-shake!
    const pitch = 1 + Math.min(combo - 1, 8) * 0.1;
    Supis.sound.play('permata-pop', pitch);
    if (combo >= 4) {
      showBanner('LEGENDARIS! KOMBO ×' + combo + '!', 'Pusaran permata tak terbendung!', 1.15);
      addPopup(W / 2, BOARD_Y + BOARD_H * 0.42, 'LEGENDARIS! ×' + combo, '#fde047');
      addShake(6.5, 0.22);
    } else if (combo === 3) {
      showBanner('DAHSYAT! KOMBO ×3!', 'Ledakan berantai membara!', 1.0);
      addPopup(W / 2, BOARD_Y + BOARD_H * 0.44, 'DAHSYAT! ×3', '#fb923c');
      addShake(4.5, 0.16);
    } else if (combo === 2) {
      showBanner('HEBAT! KOMBO ×2!', 'Runtuhan berantai!', 0.88);
      addPopup(W / 2, BOARD_Y + BOARD_H * 0.46, 'HEBAT! ×2', '#7ee8ff');
      addShake(2.8, 0.11);
    }

    pendingClear = { cells: finalCells, spawns, bonusScore: 0 };
    lastSwapCells = [];
    phase = 'clearing';
    phaseTimer = 0;
  }

  function addFeverCharge(amount) {
    if (feverActive) return;
    feverCharge = Math.min(100, feverCharge + amount);
    if (feverCharge >= 100) {
      feverActive = true;
      feverTurns = 3;
      feverPendingBlast = true;
      feverJustTriggered = true;
      Supis.sound.play('permata-fever');
      showBanner('PUSARAN DEMAM 2×!', 'Skor 2× & Ledakan Spesial Gratis!', 1.35);
      addPopup(W / 2, BOARD_Y + 64, 'PUSARAN DEMAM 2×!', '#fde047');
      spawnSparks(BOARD_X + BOARD_W * 0.25, BOARD_Y + 40, 14, '#fde047');
      spawnSparks(BOARD_X + BOARD_W * 0.75, BOARD_Y + 40, 14, '#f0abfc');
      addShake(6, 0.22);
    }
  }

  function triggerFeverFreeBlast() {
    feverPendingBlast = false;
    // Pilih sel bernilai tinggi (es / rantai / bawah relik / tengah papan) untuk ledakan spesial gratis
    let best = null;
    let bestVal = -Infinity;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c];
        if (cell.hole || !cell.gem || cell.gem.isRelic) continue;
        let val = 10 - Math.abs(r - 3.5) - Math.abs(c - 3.5);
        if (cell.ice > 0) val += 14 + cell.ice * 6;
        if (cell.chain) val += 16;
        if (cell.gem.color >= 0 && cell.gem.color in collectTargets && (collectProgress[cell.gem.color] || 0) < collectTargets[cell.gem.color]) {
          val += 10;
        }
        if (relicsTotal > 0 && grid.some((row, above) => above < r && row[c].gem && row[c].gem.isRelic)) {
          val += 12;
        }
        if (val > bestVal) {
          bestVal = val;
          best = { r, c };
        }
      }
    }
    if (!best) return false;

    const clearMap = new Map();
    const addTarget = (r, c) => {
      if (!inBounds(r, c) || grid[r][c].hole) return;
      const gg = grid[r][c].gem;
      if (gg && !gg.isRelic) clearMap.set(keyOf(r, c), { r, c });
    };

    // Ledakan spesial gratis: Bom 3×3 + pancaran cahaya silang
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) addTarget(best.r + dr, best.c + dc);
    }
    for (let c = 0; c < COLS; c++) addTarget(best.r, c);
    const finalCells = expandSpecialChain(clearMap, null);
    if (!finalCells.size) return false;

    spawnRing(cellCenterX(best.c), cellCenterY(best.r), CELL * 2.4, '#fde047');
    spawnBeam('beamH', best.r, '#f0abfc');
    Supis.sound.play('permata-bomb', 1.12);
    Supis.sound.play('permata-line', 1.15);
    addPopup(cellCenterX(best.c), cellCenterY(best.r) - 18, 'LEDAKAN DEMAM!', '#fde047');
    addShake(6.5, 0.22);

    pendingClear = { cells: finalCells, spawns: [], bonusScore: 180, isFeverBlast: true };
    phase = 'clearing';
    phaseTimer = 0;
    return true;
  }

  function commitPendingClear() {
    if (!pendingClear) return;
    const { cells, spawns, bonusScore } = pendingClear;
    const spawnMap = new Map();
    for (const sp of spawns) spawnMap.set(keyOf(sp.r, sp.c), sp);

    const comboMult = 1 + (combo - 1) * 0.35;
    let gained = bonusScore || 0;
    let hitIce = false;
    let sumX = 0;
    let sumY = 0;
    let clearedCount = 0;

    for (const { r, c } of cells.values()) {
      const cell = grid[r][c];
      const g = cell.gem;
      if (!g || g.isRelic) continue;

      const cx = cellCenterX(c);
      const cy = cellCenterY(r);
      sumX += cx;
      sumY += cy;
      clearedCount++;

      // Hitung koleksi warna
      if (g.color >= 0 && g.color in collectTargets) {
        collectProgress[g.color] = Math.min(collectTargets[g.color], (collectProgress[g.color] || 0) + 1);
      }

      // Putuskan rantai besi bila ada
      if (cell.chain) {
        cell.chain = false;
        chainsRemaining = Math.max(0, chainsRemaining - 1);
        gained += 90;
        hitIce = true;
        spawnSparks(cx, cy, 8, '#cbd5e1');
      }

      // Cairkan es beku bila ada
      if (cell.ice > 0) {
        cell.ice -= 1;
        iceRemaining = Math.max(0, iceRemaining - 1);
        gained += 80;
        hitIce = true;
        spawnSparks(cx, cy, 8, '#bae6fd');
      }

      // Partikel permata pecah
      spawnSparks(cx, cy, g.special ? 14 : 8, gemColorHex(g.color));
      gained += g.special ? 110 : 50;

      // Hapus atau ubah menjadi spesial baru
      const sp = spawnMap.get(keyOf(r, c));
      if (sp) {
        cell.gem = makeGem(sp.color, r, c, sp.special, false);
        spawnRing(cx, cy, CELL * 0.85, '#fffbeb');
      } else {
        cell.gem = null;
      }
    }

    if (hitIce) Supis.sound.play('permata-ice');

    // Isi meteran Mode Pusaran Demam dari match, kaskade kombo, dan ledakan spesial
    if (!pendingClear.isFeverBlast && clearedCount > 0) {
      const chargeGain = 14 + Math.max(0, combo - 1) * 22 + (spawns.length > 0 ? 16 : 0) + (clearedCount >= 5 ? 12 : 0);
      addFeverCharge(chargeGain);
    }

    const feverMult = feverActive ? 2 : 1;
    const totalPoints = Math.round(gained * comboMult * currentDiff.scoreMult * feverMult);
    if (totalPoints > 0) {
      score += totalPoints;
      if (clearedCount > 0) {
        const txt = feverActive ? '+' + totalPoints + ' (2×)' : '+' + totalPoints;
        addPopup(sumX / clearedCount, sumY / clearedCount, txt, feverActive || combo >= 2 ? '#fde047' : '#ffffff');
      }
    }

    pendingClear = null;
    updateHud();
    applyGravityAndRefill();
  }

  function collectBottomRelics() {
    let collectedAny = false;
    for (let c = 0; c < COLS; c++) {
      const br = bottomRow[c];
      if (br < 0) continue;
      const cell = grid[br][c];
      if (cell.gem && cell.gem.isRelic) {
        const cx = cellCenterX(c);
        const cy = cellCenterY(br);
        cell.gem = null;
        relicsCollected++;
        const pts = Math.round(500 * currentDiff.scoreMult * (feverActive ? 2 : 1));
        score += pts;
        Supis.sound.play('permata-relic');
        spawnSparks(cx, cy, 20, '#fde047');
        spawnRing(cx, cy, CELL * 1.4, '#fde047');
        addPopup(cx, cy - 10, '+' + pts + ' RELIK!', '#fde047');
        collectedAny = true;
      }
    }
    if (collectedAny) updateHud();
    return collectedAny;
  }

  function applyGravityAndRefill() {
    let movedAny = false;

    for (let c = 0; c < COLS; c++) {
      // Kumpulkan slot bebas (non-hole, non-chain) dari bawah ke atas
      const freeRows = [];
      const existingGems = [];
      for (let r = ROWS - 1; r >= 0; r--) {
        const cell = grid[r][c];
        if (cell.hole || cell.chain) continue;
        freeRows.push(r);
        if (cell.gem) {
          existingGems.push(cell.gem);
          cell.gem = null;
        }
      }

      // Letakkan kembali permata yang sudah ada dari bawah ke atas
      let idx = 0;
      for (; idx < existingGems.length; idx++) {
        const targetR = freeRows[idx];
        const g = existingGems[idx];
        const targetY = cellCenterY(targetR);
        grid[targetR][c].gem = g;
        g.x = cellCenterX(c);
        if (Math.abs(g.y - targetY) > 1) movedAny = true;
      }

      // Isi slot kosong di atas dengan permata baru
      let spawnOffset = 1;
      for (; idx < freeRows.length; idx++) {
        const targetR = freeRows[idx];
        let spawnRelicHere = false;
        const activeRelics = relicsSpawned - relicsCollected;
        if (
          relicsSpawned < relicsTotal &&
          activeRelics < 2 &&
          idx === freeRows.length - 1 &&
          (relicCols.includes(c) || (activeRelics === 0 && bottomRow[c] >= 4))
        ) {
          spawnRelicHere = true;
          relicsSpawned++;
        }
        const g = makeGem(spawnRelicHere ? -1 : randomColor(), targetR, c, null, spawnRelicHere);
        g.x = cellCenterX(c);
        g.y = BOARD_Y - spawnOffset * CELL + CELL * 0.25;
        g.vy = 180;
        spawnOffset++;
        grid[targetR][c].gem = g;
        movedAny = true;
      }
    }

    if (movedAny) {
      phase = 'falling';
      phaseTimer = 0;
    } else {
      afterFallSettled();
    }
  }

  function afterFallSettled() {
    // Cek relik mencapai dasar kolom aktif
    if (collectBottomRelics()) {
      applyGravityAndRefill();
      return;
    }

    // Cek cascade match baru
    const groups = findMatchGroups();
    if (groups.length > 0) {
      queueMatchesClear(groups);
      return;
    }

    // Jika Mode Pusaran Demam baru menyala, picu 1 ledakan permata spesial gratis!
    if (feverPendingBlast && !isMissionComplete()) {
      if (triggerFeverFreeBlast()) return;
    }

    // Papan benar-benar tenang
    onBoardSettled();
  }

  function isMissionComplete() {
    const lv = LEVELS[currentLevelIdx];
    if (lv.requireScore && score < lv.targetScore) return false;
    for (const k of Object.keys(collectTargets)) {
      if ((collectProgress[k] || 0) < collectTargets[k]) return false;
    }
    if (iceRemaining > 0) return false;
    if (chainsRemaining > 0) return false;
    if (relicsCollected < relicsTotal) return false;
    return true;
  }

  function computeStars(remainingMoves, finalScore) {
    if (remainingMoves >= 6 || finalScore >= target3) return 3;
    if (remainingMoves >= 3 || finalScore >= target2) return 2;
    return 1;
  }

  function onBoardSettled() {
    if (isMissionComplete()) {
      const remMoves = Math.max(0, moves);
      const bonus = Math.round(remMoves * 150 * currentDiff.scoreMult);
      if (bonus > 0) {
        score += bonus;
        showBanner('MISI TUNTAS!', 'Bonus Sisa Langkah +' + bonus, 1.2);
      } else {
        showBanner('MISI TUNTAS!', 'Ruang bazar berhasil ditaklukkan!', 1.2);
      }
      updateHud();
      spawnSparks(W * 0.3, BOARD_Y + 120, 18, '#fde047');
      spawnSparks(W * 0.7, BOARD_Y + 160, 18, '#7ee8ff');
      phase = 'celebrating';
      phaseTimer = 0;
      return;
    }

    if (moves <= 0) {
      phase = 'idle';
      shell.finish({
        result: 'lose',
        score: Math.round(score),
        stars: 0,
        title: 'Langkah Habis',
        message: 'Misi ruang bazar belum tuntas. Coba lagi dengan kombo spesial!',
      });
      return;
    }

    // Kurangi durasi langkah Mode Pusaran Demam (tidak mengurangi di langkah pemicunya)
    if (feverActive) {
      if (feverJustTriggered) {
        feverJustTriggered = false;
      } else {
        feverTurns--;
        if (feverTurns <= 0) {
          feverActive = false;
          feverCharge = 0;
        }
      }
    }

    phase = 'idle';
    idleTimer = 0;
    hintMove = null;

    if (findValidMoves().length === 0) {
      shuffleBoard(false);
    }
  }

  /* ---------- Kontrol Input: Pointer & Keyboard ---------- */
  function pointToCell(pt) {
    const c = Math.floor((pt.x - BOARD_X) / CELL);
    const r = Math.floor((pt.y - BOARD_Y) / CELL);
    if (!inBounds(r, c)) return null;
    if (grid[r][c].hole) return null;
    return { r, c };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (shell.state !== 'playing' || phase !== 'idle') return;
    if (canvas.setPointerCapture && e.pointerId !== undefined) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        /* abaikan di lingkungan mock */
      }
    }
    const pt = view.toLogical(e);
    const cell = pointToCell(pt);
    cursor.visible = false;
    if (!cell) {
      selected = null;
      return;
    }
    dragStart = { r: cell.r, c: cell.c, x: pt.x, y: pt.y, pointerId: e.pointerId, swiped: false };
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragStart || dragStart.swiped || shell.state !== 'playing' || phase !== 'idle') return;
    if (dragStart.pointerId !== undefined && e.pointerId !== undefined && e.pointerId !== dragStart.pointerId) return;
    const pt = view.toLogical(e);
    const dx = pt.x - dragStart.x;
    const dy = pt.y - dragStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    dragStart.swiped = true;
    let nr = dragStart.r;
    let nc = dragStart.c;
    if (Math.abs(dx) > Math.abs(dy)) nc += dx > 0 ? 1 : -1;
    else nr += dy > 0 ? 1 : -1;
    startSwap(dragStart.r, dragStart.c, nr, nc);
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!dragStart) return;
    const info = dragStart;
    dragStart = null;
    if (info.swiped || shell.state !== 'playing' || phase !== 'idle') return;

    const pt = view.toLogical(e);
    const cell = pointToCell(pt) || { r: info.r, c: info.c };
    const target = grid[cell.r][cell.c];
    if (!target || target.hole || target.chain || !target.gem) {
      selected = null;
      return;
    }

    if (!selected) {
      selected = { r: cell.r, c: cell.c };
      Supis.sound.play('click');
    } else if (selected.r === cell.r && selected.c === cell.c) {
      selected = null;
    } else if (Math.abs(selected.r - cell.r) + Math.abs(selected.c - cell.c) === 1) {
      startSwap(selected.r, selected.c, cell.r, cell.c);
    } else {
      selected = { r: cell.r, c: cell.c };
      Supis.sound.play('click');
    }
  });

  canvas.addEventListener('pointercancel', () => {
    dragStart = null;
  });

  function moveCursor(dr, dc) {
    cursor.visible = true;
    let nr = cursor.r + dr;
    let nc = cursor.c + dc;
    while (inBounds(nr, nc) && grid[nr][nc].hole) {
      nr += dr;
      nc += dc;
    }
    if (inBounds(nr, nc) && !grid[nr][nc].hole) {
      cursor.r = nr;
      cursor.c = nc;
    }
  }

  shell.onKey((code) => {
    if (shell.state !== 'playing') return false;
    const isMove = code === 'ArrowUp' || code === 'KeyW' || code === 'ArrowDown' || code === 'KeyS' || code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowRight' || code === 'KeyD';
    const isAct = code === 'Space' || code === 'Enter';
    if (!isMove && !isAct) return false;
    if (phase !== 'idle') return true;
    let dr = 0;
    let dc = 0;
    if (code === 'ArrowUp' || code === 'KeyW') dr = -1;
    else if (code === 'ArrowDown' || code === 'KeyS') dr = 1;
    else if (code === 'ArrowLeft' || code === 'KeyA') dc = -1;
    else if (code === 'ArrowRight' || code === 'KeyD') dc = 1;

    if (dr !== 0 || dc !== 0) {
      cursor.visible = true;
      if (selected) {
        const sr = selected.r;
        const sc = selected.c;
        const tr = sr + dr;
        const tc = sc + dc;
        if (startSwap(sr, sc, tr, tc)) {
          cursor.r = tr;
          cursor.c = tc;
        } else {
          selected = null;
          moveCursor(dr, dc);
        }
      } else {
        moveCursor(dr, dc);
      }
      return true;
    }

    if (isAct) {
      cursor.visible = true;
      const cell = grid[cursor.r][cursor.c];
      if (!cell || cell.hole || cell.chain || !cell.gem) {
        selected = null;
        return true;
      }
      if (selected && selected.r === cursor.r && selected.c === cursor.c) {
        selected = null;
      } else {
        selected = { r: cursor.r, c: cursor.c };
        Supis.sound.play('click');
      }
      return true;
    }
    return false;
  });

  /* ---------- Siklus Hidup Shell ---------- */
  function onStart(info) {
    const levelNum = (info && info.level) || shell.level || 1;
    const diffKey = (info && info.options && info.options.diff) || (shell.options && shell.options.diff) || 'normal';
    initLevel(levelNum - 1, diffKey);
  }

  function onReady() {
    const levelNum = shell.level || 1;
    const diffKey = (shell.options && shell.options.diff) || 'normal';
    initLevel(levelNum - 1, diffKey);
  }

  function onPause() {
    dragStart = null;
  }

  function onResume() {
    dragStart = null;
  }

  /* ---------- Update Loop ---------- */
  function update(dt) {
    const step = Math.min(0.05, Math.max(0.001, dt || 1 / 60));
    animTime += step;

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - step);
      if (shakeTime === 0) shakeMag = 0;
    }

    // Update partikel
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= step;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 260 * step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.rot += p.vrot * step;
      p.alpha = p.life / p.maxLife;
    }

    // Update cincin/sorotan ledakan
    for (let i = blastRings.length - 1; i >= 0; i--) {
      const r = blastRings[i];
      r.life -= step;
      if (r.life <= 0) {
        blastRings.splice(i, 1);
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.alpha = 1 - prog;
      if (r.kind === 'ring') r.r = 10 + (r.maxR - 10) * prog;
    }

    // Update popup skor
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= step;
      if (pop.life <= 0) {
        popups.splice(i, 1);
        continue;
      }
      pop.y -= 36 * step;
    }

    if (banner) {
      banner.timer -= step;
      if (banner.timer <= 0) banner = null;
    }

    if (shell.state !== 'playing') return;

    if (phase === 'idle') {
      idleTimer += step;
      if (idleTimer >= 5.0 && !hintMove) {
        const valid = findValidMoves();
        if (valid.length > 0) {
          valid.sort((a, b) => b.priority - a.priority);
          hintMove = valid[0];
        }
      }
    } else if (phase === 'swapping') {
      const dur = 0.14;
      phaseTimer += step;
      const t = Math.min(1, phaseTimer / dur);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const { r1, c1, r2, c2, g1, g2 } = swapState;
      const x1 = cellCenterX(c1);
      const y1 = cellCenterY(r1);
      const x2 = cellCenterX(c2);
      const y2 = cellCenterY(r2);
      g1.x = x1 + (x2 - x1) * ease;
      g1.y = y1 + (y2 - y1) * ease;
      g2.x = x2 + (x1 - x2) * ease;
      g2.y = y2 + (y1 - y2) * ease;
      if (t >= 1) {
        finishSwapEvaluation();
      }
    } else if (phase === 'reverting') {
      const dur = 0.14;
      phaseTimer += step;
      const t = Math.min(1, phaseTimer / dur);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const { r1, c1, r2, c2, g1, g2 } = swapState;
      const x1 = cellCenterX(c1);
      const y1 = cellCenterY(r1);
      const x2 = cellCenterX(c2);
      const y2 = cellCenterY(r2);
      g1.x = x2 + (x1 - x2) * ease;
      g1.y = y2 + (y1 - y2) * ease;
      g2.x = x1 + (x2 - x1) * ease;
      g2.y = y1 + (y2 - y1) * ease;
      if (t >= 1) {
        g1.x = x1;
        g1.y = y1;
        g2.x = x2;
        g2.y = y2;
        swapState = null;
        phase = 'idle';
      }
    } else if (phase === 'clearing') {
      const dur = 0.18;
      phaseTimer += step;
      const t = Math.min(1, phaseTimer / dur);
      if (pendingClear) {
        for (const { r, c } of pendingClear.cells.values()) {
          const g = grid[r][c].gem;
          if (g && !g.isRelic) {
            g.scale = Math.max(0.05, 1 - t * 0.9);
            g.alpha = Math.max(0, 1 - t);
          }
        }
      }
      if (t >= 1) {
        commitPendingClear();
      }
    } else if (phase === 'falling') {
      let stillMoving = false;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const g = grid[r][c].gem;
          if (!g) continue;
          const targetY = cellCenterY(r);
          if (g.y < targetY - 0.5) {
            g.vy = Math.min(1250, (g.vy || 220) + 2600 * step);
            g.y = Math.min(targetY, g.y + g.vy * step);
            if (g.y < targetY - 0.5) stillMoving = true;
            else g.vy = 0;
          } else {
            g.y = targetY;
            g.vy = 0;
          }
          g.x = cellCenterX(c);
          g.scale = 1;
          g.alpha = 1;
        }
      }
      if (!stillMoving) {
        afterFallSettled();
      }
    } else if (phase === 'celebrating') {
      phaseTimer += step;
      if (phaseTimer >= 0.45) {
        const stars = computeStars(Math.max(0, moves), score);
        const lv = LEVELS[currentLevelIdx];
        phase = 'idle';
        shell.finish({
          result: 'win',
          score: Math.round(score),
          stars,
          title: lv.name + ' Tuntas!',
          message: 'Sisa ' + Math.max(0, moves) + ' langkah • Skor total ' + Math.round(score).toLocaleString('id-ID') + '.',
        });
      }
    }
  }

  /* ---------- Render Kanvas ---------- */
  function roundedRectPath(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawIceOverlay(x, y, size, level) {
    ctx.save();
    roundedRectPath(x + 2, y + 2, size - 4, size - 4, 8);
    ctx.fillStyle = level >= 2 ? 'rgba(186, 230, 253, 0.46)' : 'rgba(125, 211, 252, 0.28)';
    ctx.fill();
    ctx.strokeStyle = level >= 2 ? '#e0f2fe' : '#7dd3fc';
    ctx.lineWidth = level >= 2 ? 2.4 : 1.5;
    ctx.stroke();

    // Kilau diagonal es & retakan jika lapisan 1
    ctx.strokeStyle = 'rgba(255,255,255,0.58)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 14);
    ctx.lineTo(x + 18, y + 6);
    ctx.moveTo(x + size - 16, y + size - 7);
    ctx.lineTo(x + size - 7, y + size - 16);
    if (level === 1) {
      ctx.moveTo(x + 12, y + size - 12);
      ctx.lineTo(x + size * 0.5, y + size * 0.55);
      ctx.lineTo(x + size - 14, y + 14);
    }
    ctx.stroke();

    if (level >= 2) {
      roundedRectPath(x + 6, y + 6, size - 12, size - 12, 5);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawChainOverlay(x, y, size) {
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';

    // Rantai silang diagonal
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 8);
    ctx.lineTo(x + size - 8, y + size - 8);
    ctx.moveTo(x + size - 8, y + 8);
    ctx.lineTo(x + 8, y + size - 8);
    ctx.stroke();

    // Kilau mata rantai terang
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.4;
    for (let i = 1; i <= 3; i++) {
      const f = i / 4;
      const p1x = x + 8 + (size - 16) * f;
      const p1y = y + 8 + (size - 16) * f;
      const p2y = y + size - 8 - (size - 16) * f;
      ctx.beginPath();
      ctx.arc(p1x, p1y, 3.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p1x, p2y, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Kunci gembok mini di tengah
    roundedRectPath(x + size / 2 - 5, y + size / 2 - 4, 10, 9, 2.5);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawMissionHeader(skin, t) {
    const th = (skin && skin.theme) || {
      panelBg: 'rgba(18,15,42,0.86)',
      panelBorder: 'rgba(232,188,92,0.55)',
      accent: '#f8d878',
    };
    const lv = LEVELS[currentLevelIdx];

    // Panel kartu header bazar
    roundedRectPath(14, 12, W - 28, 114, 14);
    ctx.fillStyle = th.panelBg;
    ctx.fill();
    ctx.strokeStyle = th.panelBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Baris atas: Nama Ruang Bazar + Badge Babak/Boss + Badge Kesulitan
    ctx.fillStyle = lv.boss ? '#fde047' : '#fff6dc';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const babak = Math.floor(currentLevelIdx / 10) + 1;
    const prefix = lv.boss ? '★ BOSS B' + babak + ' • ' : 'B' + babak + ' R' + (currentLevelIdx + 1) + ' • ';
    ctx.fillText(prefix + lv.name, 26, 34);

    // Badge kesulitan
    const badgeW = 72;
    const badgeX = W - 28 - badgeW;
    roundedRectPath(badgeX, 22, badgeW, 24, 12);
    ctx.fillStyle =
      currentDiff.key === 'hard'
        ? 'rgba(244, 63, 94, 0.28)'
        : currentDiff.key === 'easy'
          ? 'rgba(16, 185, 129, 0.28)'
          : 'rgba(232, 188, 92, 0.24)';
    ctx.fill();
    ctx.strokeStyle = th.accent;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#fffbeb';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(currentDiff.label, badgeX + badgeW / 2, 34);

    // Kumpulkan daftar misi aktif
    const missions = [];
    if (lv.requireScore) {
      missions.push({
        type: 'score',
        label: Math.min(Math.round(score), lv.targetScore) + '/' + lv.targetScore,
        done: score >= lv.targetScore,
      });
    }
    for (const k of Object.keys(collectTargets)) {
      const cIdx = Number(k);
      const cur = collectProgress[cIdx] || 0;
      const tgt = collectTargets[cIdx];
      missions.push({
        type: 'gem',
        color: cIdx,
        label: cur + '/' + tgt,
        done: cur >= tgt,
      });
    }
    if (iceTotal > 0) {
      missions.push({
        type: 'ice',
        label: 'Es ' + iceRemaining,
        done: iceRemaining <= 0,
      });
    }
    if (chainsTotal > 0) {
      missions.push({
        type: 'chain',
        label: 'Rantai ' + chainsRemaining,
        done: chainsRemaining <= 0,
      });
    }
    if (relicsTotal > 0) {
      missions.push({
        type: 'relic',
        label: relicsCollected + '/' + relicsTotal,
        done: relicsCollected >= relicsTotal,
      });
    }

    const gap = 8;
    const availW = W - 56;
    const itemW = Math.min(138, (availW - gap * (missions.length - 1)) / Math.max(1, missions.length));
    const totalW = itemW * missions.length + gap * (missions.length - 1);
    const startX = (W - totalW) / 2;
    const itemY = 54;
    const itemH = 58;

    missions.forEach((m, idx) => {
      const mx = startX + idx * (itemW + gap);
      roundedRectPath(mx, itemY, itemW, itemH, 10);
      ctx.fillStyle = m.done ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255, 255, 255, 0.06)';
      ctx.fill();
      ctx.strokeStyle = m.done ? '#34d399' : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const iconCx = mx + itemW / 2;
      const iconCy = itemY + 21;

      if (m.type === 'gem' && skin) {
        skin.drawGem(ctx, { color: m.color, special: null, isRelic: false }, iconCx, iconCy, 28, t, {});
      } else if (m.type === 'relic' && skin) {
        skin.drawGem(ctx, { color: -1, special: null, isRelic: true }, iconCx, iconCy, 28, t, {});
      } else if (m.type === 'ice') {
        drawIceOverlay(iconCx - 12, iconCy - 12, 24, 2);
      } else if (m.type === 'chain') {
        drawChainOverlay(iconCx - 13, iconCy - 13, 26);
      } else {
        // Ikon bintang skor
        ctx.fillStyle = '#f8d878';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 === 0 ? 11 : 5;
          const px = iconCx + Math.cos(a) * r;
          const py = iconCy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = m.done ? '#86efac' : '#f8f4ff';
      ctx.font = '700 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.done ? '✓ Selesai' : m.label, mx + itemW / 2, itemY + 46);
    });
  }

  function drawFooterPanel(skin) {
    const th = (skin && skin.theme) || {
      panelBg: 'rgba(18,15,42,0.86)',
      panelBorder: 'rgba(232,188,92,0.55)',
      accent: '#f8d878',
    };

    roundedRectPath(14, 602, W - 28, 66, 12);
    ctx.fillStyle = th.panelBg;
    ctx.fill();
    ctx.strokeStyle = th.panelBorder;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Bilah progres bintang (target2 & target3)
    const barX = 28;
    const barY = 616;
    const barW = W - 56;
    const barH = 12;
    roundedRectPath(barX, barY, barW, barH, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fill();

    const pct = Math.min(1, score / Math.max(1, target3));
    if (pct > 0) {
      const grad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      grad.addColorStop(0, '#f59e0b');
      grad.addColorStop(0.6, '#fde047');
      grad.addColorStop(1, '#34d399');
      roundedRectPath(barX, barY, Math.max(10, barW * pct), barH, 6);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Penanda bintang 1★, 2★, 3★
    const marks = [
      { pos: Math.min(0.45, LEVELS[currentLevelIdx].targetScore / Math.max(1, target3)), lit: isMissionComplete(), label: '★' },
      { pos: Math.min(0.76, target2 / Math.max(1, target3)), lit: score >= target2, label: '★★' },
      { pos: 0.98, lit: score >= target3, label: '★★★' },
    ];
    ctx.font = '700 10px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const mk of marks) {
      const mx = barX + barW * mk.pos;
      ctx.fillStyle = mk.lit ? '#fde047' : 'rgba(255,255,255,0.45)';
      ctx.fillText(mk.label, mx, barY + 6);
    }

    // Bilah Mode Pusaran Demam (Gem Fever) & tips bawah
    const fBarX = 28;
    const fBarY = 636;
    const fBarW = 148;
    const fBarH = 11;
    roundedRectPath(fBarX, fBarY, fBarW, fBarH, 5.5);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fill();
    const fPct = feverActive ? 1 : Math.max(0, Math.min(1, feverCharge / 100));
    if (fPct > 0) {
      const fGrad = ctx.createLinearGradient(fBarX, fBarY, fBarX + fBarW, fBarY);
      fGrad.addColorStop(0, feverActive ? '#f43f5e' : '#a855f7');
      fGrad.addColorStop(0.55, '#f59e0b');
      fGrad.addColorStop(1, '#fde047');
      roundedRectPath(fBarX, fBarY, Math.max(8, fBarW * fPct), fBarH, 5.5);
      ctx.fillStyle = fGrad;
      ctx.fill();
    }
    ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = feverActive ? '#fde047' : '#e9d5ff';
    ctx.fillText(
      feverActive ? 'DEMAM 2× (' + feverTurns + ' lgk)' : 'DEMAM ' + Math.round(feverCharge) + '%',
      fBarX,
      657
    );

    // Tips kanan: peringatan langkah rendah atau panduan spesial
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    if (feverActive) {
      ctx.fillStyle = '#fde047';
      ctx.fillText('Aura Pusaran Demam Aktif • Skor 2×!', W - 26, 648);
    } else if (moves <= 5 && shell.state === 'playing') {
      ctx.fillStyle = '#fda4af';
      ctx.fillText('Sisa ' + moves + ' langkah! Rangkai permata spesial!', W - 26, 648);
    } else {
      ctx.fillStyle = '#dcd2f7';
      ctx.fillText('4=Garis • L/T=Bom • 5=Pelangi • Kombo=Demam', W - 26, 648);
    }
  }

  function render(t) {
    const time = t !== undefined ? t : animTime;
    const skin = getSkin();
    const th = (skin && skin.theme) || {
      tileA: '#1b193c',
      tileB: '#231e49',
      tileBorder: 'rgba(232,188,92,0.22)',
      accent: '#f8d878',
    };

    ctx.save();
    if (shakeTime > 0 && shakeMag > 0) {
      const ox = (Math.random() - 0.5) * shakeMag * 2;
      const oy = (Math.random() - 0.5) * shakeMag * 2;
      ctx.translate(ox, oy);
    }

    // 1. Latar malam bazar sesuai skin
    if (skin && skin.drawBackdrop) {
      skin.drawBackdrop(ctx, W, H, time);
    } else {
      ctx.fillStyle = '#11152c';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Panel header misi
    drawMissionHeader(skin, time);

    // 3. Bingkai papan 8x8 + Aura Bazar Berkilau saat Mode Pusaran Demam
    if (skin && skin.drawBoardFrame) {
      skin.drawBoardFrame(ctx, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, time);
    }
    if (feverActive) {
      const pulse = Supis.reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(time * 8);
      ctx.save();
      roundedRectPath(BOARD_X - 5, BOARD_Y - 5, BOARD_W + 10, BOARD_H + 10, 14);
      ctx.strokeStyle = 'rgba(253, 224, 71, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 4;
      ctx.stroke();
      roundedRectPath(BOARD_X - 9, BOARD_Y - 9, BOARD_W + 18, BOARD_H + 18, 17);
      ctx.strokeStyle = 'rgba(240, 171, 252, ' + (pulse * 0.55).toFixed(2) + ')';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      if (!Supis.reducedMotion) {
        for (let i = 0; i < 8; i++) {
          const perim = ((time * 0.22 + i / 8) % 1) * 4;
          let sx = BOARD_X;
          let sy = BOARD_Y;
          if (perim < 1) { sx = BOARD_X + perim * BOARD_W; sy = BOARD_Y - 5; }
          else if (perim < 2) { sx = BOARD_X + BOARD_W + 5; sy = BOARD_Y + (perim - 1) * BOARD_H; }
          else if (perim < 3) { sx = BOARD_X + (3 - perim) * BOARD_W; sy = BOARD_Y + BOARD_H + 5; }
          else { sx = BOARD_X - 5; sy = BOARD_Y + (4 - perim) * BOARD_H; }
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f0abfc';
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 4. Ubin papan & lapisan Es Beku (di belakang permata)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c];
        if (cell.hole) continue;
        const tx = BOARD_X + c * CELL;
        const ty = BOARD_Y + r * CELL;

        roundedRectPath(tx + 2, ty + 2, CELL - 4, CELL - 4, 8);
        ctx.fillStyle = (r + c) % 2 === 0 ? th.tileA : th.tileB;
        ctx.fill();
        ctx.strokeStyle = th.tileBorder;
        ctx.lineWidth = 1;
        ctx.stroke();

        if (cell.ice > 0) {
          drawIceOverlay(tx, ty, CELL, cell.ice);
        }
      }
    }

    // Panah emas keluar untuk level Relik
    if (relicsTotal > 0) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 5);
      ctx.fillStyle = 'rgba(253, 224, 71, ' + pulse + ')';
      for (let c = 0; c < COLS; c++) {
        const br = bottomRow[c];
        if (br < 0) continue;
        const cx = cellCenterX(c);
        const by = BOARD_Y + (br + 1) * CELL + 5;
        ctx.beginPath();
        ctx.moveTo(cx, by + 6);
        ctx.lineTo(cx - 6, by - 1);
        ctx.lineTo(cx + 6, by - 1);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 5. Kursor keyboard
    if (cursor.visible && shell.state === 'playing') {
      const cx = BOARD_X + cursor.c * CELL;
      const cy = BOARD_Y + cursor.r * CELL;
      roundedRectPath(cx + 2, cy + 2, CELL - 4, CELL - 4, 9);
      ctx.strokeStyle = '#fff8c2';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    // 6. Permata di dalam papan (diklip ke area papan agar jatuh dari atas mulus)
    ctx.save();
    roundedRectPath(BOARD_X - 2, BOARD_Y - 2, BOARD_W + 4, BOARD_H + 4, 10);
    ctx.clip();

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c];
        if (cell.hole || !cell.gem) continue;
        const g = cell.gem;
        const isSel = Boolean(selected && selected.r === r && selected.c === c);
        const isHint = Boolean(
          hintMove &&
            ((hintMove.r1 === r && hintMove.c1 === c) || (hintMove.r2 === r && hintMove.c2 === c))
        );
        const bob = isSel ? Math.sin(time * 8) * 2 : 0;

        if (skin && skin.drawGem) {
          skin.drawGem(ctx, g, g.x, g.y + bob, CELL, time, {
            selected: isSel,
            hint: isHint,
            r,
            c,
            ice: cell.ice,
            chain: cell.chain,
          });
        }

        // Gambar rantai besi di atas permata yang terantai
        if (cell.chain) {
          drawChainOverlay(BOARD_X + c * CELL, BOARD_Y + r * CELL, CELL);
        }
      }
    }

    // 7. Cincin & sorotan ledakan spesial
    for (const ring of blastRings) {
      if (skin && skin.drawBlastRing) skin.drawBlastRing(ctx, ring);
    }

    ctx.restore();

    // 8. Partikel percikan
    for (const p of particles) {
      if (skin && skin.drawSpark) skin.drawSpark(ctx, p);
    }

    // 9. Popup skor melayang
    for (const pop of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      ctx.font = '800 16px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0f0b24';
      ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // 10. Banner kombo / auto-shuffle
    if (banner) {
      const alpha = Math.min(1, banner.timer * 3, (banner.maxTimer - banner.timer) * 6 + 0.25);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      const bw = 310;
      const bh = banner.sub ? 54 : 38;
      const bx = (W - bw) / 2;
      const by = BOARD_Y + BOARD_H / 2 - bh / 2;
      roundedRectPath(bx, by, bw, bh, 14);
      ctx.fillStyle = 'rgba(18, 12, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = th.accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fff5cc';
      ctx.font = '800 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(banner.text, W / 2, by + (banner.sub ? 21 : 19));
      if (banner.sub) {
        ctx.fillStyle = '#d6c8f5';
        ctx.font = '600 12px system-ui, -apple-system, sans-serif';
        ctx.fillText(banner.sub, W / 2, by + 40);
      }
      ctx.restore();
    }

    // 11. Panel footer bintang & legenda
    drawFooterPanel(skin);

    ctx.restore();
  }

  /* ---------- Jalankan Loop & Siap ---------- */
  shell.loop(update, render);
  /* ---------- AI ---------- */

  // Menilai tiap tukaran yang sah dari papan yang terlihat. Permata yang akan jatuh dari atas tidak bisa ia tebak.
  const brain = { grid: null, wait: 0, move: null };

  /** Permata yang ikut pecah karena runtuhan, dihitung dari permata yang sudah ada di papan saja. */
  function judgeFall(groups) {
    const before = grid.map((row) => row.map((cell) => cell.gem));
    let value = 0;
    for (let depth = 1; groups.length && depth < 5; depth++) {
      if (depth > 1) value += groups.reduce((sum, group) => sum + group.cells.length, 0) * (1 + depth * 0.7);
      for (const group of groups) for (const { r, c } of group.cells) grid[r][c].gem = null;
      for (let c = 0; c < COLS; c++) {
        const free = grid.map((row) => row[c]).filter((cell) => !cell.hole && !cell.chain).reverse();
        const gems = free.map((cell) => cell.gem).filter(Boolean);
        free.forEach((cell, i) => { cell.gem = gems[i] || null; });
      }
      groups = findMatchGroups();
    }
    grid.forEach((row, r) => row.forEach((cell, c) => { cell.gem = before[r][c]; }));
    return value;
  }

  function judgeSwap({ r1, c1, r2, c2, priority }, level) {
    const a = grid[r1][c1];
    const b = grid[r2][c2];
    if (priority === 10) return 40;
    if (priority === 9) {
      const { color } = a.gem.special === 'prism' ? b.gem : a.gem;
      return 14 + grid.flat().filter((cell) => cell.gem && cell.gem.color === color).length * 1.5;
    }
    [a.gem, b.gem] = [b.gem, a.gem];
    // Match di bawah lebih sering memicu runtuhan. Pemula biasanya mencari dari atas.
    let value = Math.max(r1, r2) * (level === 'easy' ? -3 : 0.5);
    const groups = findMatchGroups();
    if (level === 'hard') value += judgeFall(groups);
    for (const group of groups) {
      const longest = Math.max(group.maxH, group.maxV);
      value += longest >= 5 ? 20 : group.maxH >= 3 && group.maxV >= 3 ? 13 : longest === 4 ? 9 : 0;
      for (const { r, c } of group.cells) {
        const { gem, ice, chain } = grid[r][c];
        value += 1 + (ice ? 3 : 0) + (chain ? 4 : 0) + (gem.special ? 9 : 0);
        if (gem.color in collectTargets && collectProgress[gem.color] < collectTargets[gem.color]) value += 2;
        if (grid.some((row, above) => above < r && row[c].gem && row[c].gem.isRelic)) value += 3;
      }
    }
    [a.gem, b.gem] = [b.gem, a.gem];
    return value;
  }

  function pickSwap(ai) {
    let best = null;
    for (const move of findValidMoves()) {
      const value = judgeSwap(move, ai.level) + (ai.rand() - 0.5) * (1 - ai.skill) * 40;
      if (!best || value > best.value) best = Object.assign(move, { value });
    }
    // Sesekali salah lihat: tukarannya tidak menghasilkan apa-apa dan kembali lagi.
    if (best && ai.rand() < (1 - ai.skill) * 0.16) {
      const r = Math.floor(ai.rand() * ROWS);
      const c = Math.floor(ai.rand() * (COLS - 1));
      if (canSwapCells(r, c, r, c + 1)) return { r1: r, c1: c, r2: r, c2: c + 1 };
    }
    return best;
  }

  shell.bot((dt, ai) => {
    if (brain.grid !== grid) Object.assign(brain, { grid, wait: 1.2, move: null });
    if (phase !== 'idle') return;
    brain.wait -= dt;
    if (brain.wait > 0) return;
    if (!brain.move) {
      brain.move = pickSwap(ai);
      if (brain.move) selected = { r: brain.move.r1, c: brain.move.c1 };
      brain.wait = 0.3;
      return;
    }
    const { r1, c1, r2, c2 } = brain.move;
    startSwap(r1, c1, r2, c2);
    brain.move = null;
    brain.wait = (4.2 - 3.6 * ai.skill) * (0.6 + 0.8 * ai.rand());
  });

  shell.ready();
})();
