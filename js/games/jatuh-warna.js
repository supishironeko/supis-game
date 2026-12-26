/* Jatuh Warna • Puzzle Balok Jatuh Taktis Modern (7-Bag, SRS Wall-Kick, Hold, Ghost, Hiper-Kombo Fever, 50 Misi).
   Tanpa Path2D, Vanilla JS murni, kompatibel penuh desktop & layar sentuh. */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;

  const Supis = window.Supis;
  const { sound, skins } = Supis;

  // Definisi 8 efek suara Web Audio kustom
  if (sound && sound.define) {
    sound.define({
      'jatuh-move': [['triangle', 520, 620, 0.032, 0.14, 0]],
      'jatuh-rot': [['triangle', 600, 880, 0.055, 0.18, 0], ['sine', 960, 1180, 0.04, 0.09, 0.02]],
      'jatuh-drop': [['noise', 1100, 320, 0.06, 0.24, 0], ['triangle', 260, 110, 0.085, 0.28, 0]],
      'jatuh-lock': [['triangle', 310, 190, 0.055, 0.2, 0], ['noise', 900, 450, 0.03, 0.1, 0]],
      'jatuh-clear': [
        ['triangle', 523, 659, 0.09, 0.22, 0],
        ['sine', 784, 1047, 0.14, 0.2, 0.05],
      ],
      'jatuh-quad': [
        ['square', 523, 523, 0.08, 0.12, 0],
        ['square', 659, 659, 0.08, 0.12, 0.07],
        ['square', 784, 784, 0.09, 0.12, 0.14],
        ['triangle', 1047, 1319, 0.28, 0.26, 0.21],
        ['sine', 1568, 1568, 0.24, 0.16, 0.26],
      ],
      'jatuh-hold': [['sine', 440, 660, 0.06, 0.18, 0], ['triangle', 660, 520, 0.06, 0.14, 0.05]],
      'jatuh-gem': [
        ['sine', 1175, 1568, 0.12, 0.2, 0],
        ['triangle', 1568, 2093, 0.18, 0.18, 0.06],
        ['noise', 5600, 2600, 0.05, 0.1, 0.02],
      ],
      'jatuh-fever': [
        ['triangle', 523, 784, 0.08, 0.2, 0],
        ['triangle', 784, 1175, 0.1, 0.22, 0.06],
        ['sine', 1047, 1568, 0.16, 0.24, 0.12],
        ['sine', 1568, 2093, 0.22, 0.2, 0.19],
      ],
    });
  }

  /* ---------- Konstanta Layout & Mekanik ---------- */
  const W = 480;
  const H = 680;
  const COLS = 10;
  const ROWS = 20;
  const CELL = 27;
  const WELL_X = 22;
  const WELL_Y = 28;
  const WELL_W = COLS * CELL; // 270
  const WELL_H = ROWS * CELL; // 540

  const PANEL_X = 306;
  const PANEL_W = 158;

  const HOLD_BOX = { x: PANEL_X, y: 28, w: PANEL_W, h: 94 };
  const NEXT_BOX = { x: PANEL_X, y: 134, w: PANEL_W, h: 240 };
  const GOAL_BOX = { x: PANEL_X, y: 386, w: PANEL_W, h: 104 };
  const COMBO_BOX = { x: PANEL_X, y: 502, w: PANEL_W, h: 66 };

  // 5 tombol taktil bawah kanvas (y = 582..668)
  const BTN_Y = 582;
  const BTN_H = 86;
  const BTN_W = 84;
  const BTN_GAP = 7;
  const BTN_START_X = 16;
  const TOUCH_BUTTONS = [
    { id: 'left', icon: '◀', label: 'Kiri', x: BTN_START_X + 0 * (BTN_W + BTN_GAP), y: BTN_Y, w: BTN_W, h: BTN_H },
    { id: 'right', icon: '▶', label: 'Kanan', x: BTN_START_X + 1 * (BTN_W + BTN_GAP), y: BTN_Y, w: BTN_W, h: BTN_H },
    { id: 'rot', icon: '↻', label: 'Putar', x: BTN_START_X + 2 * (BTN_W + BTN_GAP), y: BTN_Y, w: BTN_W, h: BTN_H },
    { id: 'drop', icon: '⬇', label: 'Jatuh', x: BTN_START_X + 3 * (BTN_W + BTN_GAP), y: BTN_Y, w: BTN_W, h: BTN_H },
    { id: 'hold', icon: '⇄', label: 'Simpan', x: BTN_START_X + 4 * (BTN_W + BTN_GAP), y: BTN_Y, w: BTN_W, h: BTN_H },
  ];

  const DIFFS = {
    easy: { label: 'Santai', speedMult: 0.75, lockDelay: 0.65, scoreMult: 1.0, riseMult: 1.35 },
    normal: { label: 'Normal', speedMult: 1.0, lockDelay: 0.5, scoreMult: 1.0, riseMult: 1.0 },
    hard: { label: 'Gravitasi Kilat', speedMult: 1.4, lockDelay: 0.42, scoreMult: 1.35, riseMult: 0.8 },
  };

  const DAS = 0.145;
  const ARR = 0.042;
  const CLEAR_DURATION = 0.24;
  const MAX_LOCK_RESETS = 12;

  /* ---------- Bentuk 7 Tetromino & Tabel SRS Wall-Kick ---------- */
  const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

  const SHAPES = {
    I: [
      [[0, 1], [1, 1], [2, 1], [3, 1]],
      [[2, 0], [2, 1], [2, 2], [2, 3]],
      [[0, 2], [1, 2], [2, 2], [3, 2]],
      [[1, 0], [1, 1], [1, 2], [1, 3]],
    ],
    O: [
      [[1, 0], [2, 0], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [2, 1]],
    ],
    T: [
      [[1, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [1, 1], [2, 1], [1, 2]],
      [[0, 1], [1, 1], [2, 1], [1, 2]],
      [[1, 0], [0, 1], [1, 1], [1, 2]],
    ],
    S: [
      [[1, 0], [2, 0], [0, 1], [1, 1]],
      [[1, 0], [1, 1], [2, 1], [2, 2]],
      [[1, 1], [2, 1], [0, 2], [1, 2]],
      [[0, 0], [0, 1], [1, 1], [1, 2]],
    ],
    Z: [
      [[0, 0], [1, 0], [1, 1], [2, 1]],
      [[2, 0], [1, 1], [2, 1], [1, 2]],
      [[0, 1], [1, 1], [1, 2], [2, 2]],
      [[1, 0], [0, 1], [1, 1], [0, 2]],
    ],
    J: [
      [[0, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [2, 0], [1, 1], [1, 2]],
      [[0, 1], [1, 1], [2, 1], [2, 2]],
      [[1, 0], [1, 1], [0, 2], [1, 2]],
    ],
    L: [
      [[2, 0], [0, 1], [1, 1], [2, 1]],
      [[1, 0], [1, 1], [1, 2], [2, 2]],
      [[0, 1], [1, 1], [2, 1], [0, 2]],
      [[0, 0], [1, 0], [1, 1], [1, 2]],
    ],
  };

  // Offset wall-kick SRS dalam koordinat layar (y positif ke bawah)
  const KICKS_JLSTZ = {
    '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  };

  const KICKS_I = {
    '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
    '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  };

  /* ---------- 50 Misi Unik Kampanye (5 Babak, Boss di Lv 10, 20, 30, 40, 50) ---------- */
  // Preset baris dasar menggunakan string 10 karakter: '.' kosong, 'G' sampah, 'M' permata, 'B' bom emas
  const LEVELS = [
    // ===== BABAK 1 (Lv 1–10): Studio Dasar & Tambang Permata =====
    {
      name: 'Langkah Pertama',
      goal: 'Bersihkan 6 garis penuh untuk menguasai ritme studio.',
      mode: 'lines',
      target: 6,
      gravity: 1.15,
      riseInterval: 0,
      star2: 950,
      star3: 1750,
      preset: [],
    },
    {
      name: 'Jatuh Presisi',
      goal: 'Tuntaskan 7 garis menggunakan Jatuh Keras dan Simpan.',
      mode: 'lines',
      target: 7,
      gravity: 1.35,
      riseInterval: 0,
      star2: 1200,
      star3: 2100,
      preset: [],
    },
    {
      name: 'Ritme Safir',
      goal: 'Runtuhkan 8 garis penuh sambil membangun kombo beruntun.',
      mode: 'lines',
      target: 8,
      gravity: 1.6,
      riseInterval: 0,
      star2: 1450,
      star3: 2500,
      preset: [],
    },
    {
      name: 'Menara Rapi',
      goal: 'Bersihkan 10 garis saat gravitasi studio mulai menanjak.',
      mode: 'lines',
      target: 10,
      gravity: 1.85,
      riseInterval: 0,
      star2: 1900,
      star3: 3200,
      preset: [],
    },
    {
      name: 'Ujian Akrilik',
      goal: 'Selesaikan 12 garis penuh dan taklukkan kecepatan babak awal.',
      mode: 'lines',
      target: 12,
      gravity: 2.15,
      riseInterval: 0,
      star2: 2400,
      star3: 4000,
      preset: [],
    },
    {
      name: 'Lapisan Kuarsa',
      goal: 'Gali dan pecahkan 3 batu permata berkilau di dasar sumur.',
      mode: 'gems',
      target: 3,
      gravity: 1.55,
      riseInterval: 0,
      star2: 1100,
      star3: 1900,
      preset: [
        'GGG.MGG.GG',
        'GG.GGGM.GG',
        'GGMGGG.GGG',
      ],
    },
    {
      name: 'Tambang Topaz',
      goal: 'Pecahkan 4 batu permata yang terkubur di sela balok sampah.',
      mode: 'gems',
      target: 4,
      gravity: 1.75,
      riseInterval: 0,
      star2: 1400,
      star3: 2350,
      preset: [
        'GG.MGGGG.G',
        'GGGG.GMGG.',
        'G.GGGMGGGG',
        'GGGGG.G.MG',
      ],
    },
    {
      name: 'Lorong Zamrud',
      goal: 'Buka celah tumpukan dan gali 5 batu permata terpendam.',
      mode: 'gems',
      target: 5,
      gravity: 1.95,
      riseInterval: 0,
      star2: 1750,
      star3: 2850,
      preset: [
        'G.GMGGGG.G',
        'GGGG.MGGGG',
        'GGMGGG.GGG',
        'GGGG.GGGMG',
        'G.GGGGMGGG',
      ],
    },
    {
      name: 'Kubah Rubi',
      goal: 'Runtuhkan 6 batu permata yang tersusun bergelombang.',
      mode: 'gems',
      target: 6,
      gravity: 2.15,
      riseInterval: 0,
      star2: 2100,
      star3: 3350,
      preset: [
        'GG.MGGGGGG',
        'GGGGGMGG.G',
        'G.MGGGGGGG',
        'GGGG.GGMGG',
        'GGGMGGGG.G',
        'GGGG.GMGGG',
      ],
    },
    {
      name: 'Harta Safir',
      goal: 'Ujian Babak 1: Tuntaskan penggalian 7 batu permata hingga dasar bersih.',
      boss: true,
      mode: 'gems',
      target: 7,
      gravity: 2.35,
      riseInterval: 0,
      star2: 2450,
      star3: 3850,
      preset: [
        'GG.MGGGGGG',
        'GGGG.GMGGG',
        'GMGGGG.GGG',
        'GGGGMGG.GG',
        'GG.GGGMGGG',
        'GGGG.MGGGG',
        'GGGMGGGG.G',
      ],
    },

    // ===== BABAK 2 (Lv 11–20): Balok Bom Emas & Gelombang Pertama =====
    {
      name: 'Ledakan Emas',
      goal: 'Picu 3 balok bom emas untuk menyapu baris tambahan di bawahnya.',
      mode: 'bombs',
      target: 3,
      gravity: 2.0,
      riseInterval: 0,
      star2: 1400,
      star3: 2400,
      preset: [
        'GG.BGGGG.G',
        'GGGGGG.GGG',
        'GGGG.BGGGG',
        'G.GGGGGGGG',
        'GGBGGG.GGG',
        'GGGG.GGGGG',
      ],
    },
    {
      name: 'Tekanan Dasar',
      goal: 'Bersihkan 10 garis sambil menahan gelombang sampah naik.',
      mode: 'lines',
      target: 10,
      gravity: 2.25,
      riseInterval: 18,
      star2: 2100,
      star3: 3400,
      preset: [
        'GG.BGGGGGG',
        'GGGGGG.GGG',
      ],
    },
    {
      name: 'Rantai Bom',
      goal: 'Ledakkan 4 balok bom emas untuk meruntuhkan tumpukan berlapis.',
      mode: 'bombs',
      target: 4,
      gravity: 2.4,
      riseInterval: 0,
      star2: 1850,
      star3: 3000,
      preset: [
        'G.GBGGGGGG',
        'GGGG.GBGGG',
        'GGGGGG.GGG',
        'GGBGGG.GGG',
        'GGGG.BGGGG',
        'GG.GGGGGGG',
      ],
    },
    {
      name: 'Gelombang Biru',
      goal: 'Hancurkan 12 garis sebelum gelombang sampah memenuhi sumur.',
      mode: 'lines',
      target: 12,
      gravity: 2.55,
      riseInterval: 15,
      star2: 2600,
      star3: 4100,
      preset: [
        'GG.BGGGGGG',
        'GGGG.GGGGG',
        'GGGGGBGG.G',
      ],
    },
    {
      name: 'Detonasi Ganda',
      goal: 'Picu 5 balok bom emas di tengah tekanan sampah berkala.',
      mode: 'bombs',
      target: 5,
      gravity: 2.65,
      riseInterval: 16,
      star2: 2300,
      star3: 3700,
      preset: [
        'GG.BGGGGGG',
        'GGGG.GBGGG',
        'G.BGGGGGGG',
        'GGGGGBGG.G',
        'GGGBGG.GGG',
        'GGGG.GGGGG',
      ],
    },
    {
      name: 'Galian Kilat',
      goal: 'Gali 5 batu permata saat gelombang sampah merangkak naik.',
      mode: 'gems',
      target: 5,
      gravity: 2.8,
      riseInterval: 17,
      star2: 2100,
      star3: 3400,
      preset: [
        'GG.MGBGGGG',
        'GGGG.MGGGG',
        'GMGGGG.GGG',
        'GGGGMGG.GG',
        'GG.GGGMGGG',
      ],
    },
    {
      name: 'Lapisan Berlapis',
      goal: 'Hancurkan 6 batu permata dengan bantuan 2 balok bom emas.',
      mode: 'gems',
      target: 6,
      gravity: 3.05,
      riseInterval: 15,
      star2: 2500,
      star3: 4000,
      preset: [
        'G.MBGGGGGG',
        'GGGG.GMGGG',
        'GGMGGG.GGG',
        'GGGG.BGGMG',
        'GMGGGG.GGG',
        'GG.GGGMGGG',
      ],
    },
    {
      name: 'Arus Gravitasi',
      goal: 'Bersihkan 14 garis di gravitasi cepat dengan gelombang sampah.',
      mode: 'lines',
      target: 14,
      gravity: 3.35,
      riseInterval: 13.5,
      star2: 3200,
      star3: 5000,
      preset: [
        'GG.BGGGGGG',
        'GGGG.GGGGG',
        'GGGGGBGG.G',
        'G.GGGGGGGG',
      ],
    },
    {
      name: 'Mahkota Permata',
      goal: 'Gali 7 batu permata di bawah tekanan gravitasi tinggi.',
      mode: 'gems',
      target: 7,
      gravity: 3.65,
      riseInterval: 13,
      star2: 3000,
      star3: 4700,
      preset: [
        'GG.MGBGGGG',
        'GGGG.MGGGG',
        'GMGGGG.GGG',
        'GGGGMBG.GG',
        'GG.GGGMGGG',
        'GGGG.MGGGG',
        'GGGMGGGG.G',
      ],
    },
    {
      name: 'Puncak Akrilik',
      goal: 'Ujian Babak 2: Gali 8 batu permata di puncak gravitasi studio!',
      boss: true,
      mode: 'gems',
      target: 8,
      gravity: 4.0,
      riseInterval: 12,
      star2: 3600,
      star3: 5600,
      preset: [
        'GG.MGBGGGG',
        'GGGG.GMGGG',
        'GMGGGG.GGG',
        'GGGG.BGGMG',
        'GG.GGGMGGG',
        'GGGGMBG.GG',
        'GMGGGG.GGG',
        'GG.GGMGGGG',
      ],
    },

    // ===== BABAK 3 (Lv 21–30): Galian Permata Dalam & Gelombang Terpola =====
    {
      name: 'Tangga Kuarsa',
      goal: 'Gali 6 batu permata yang membentuk tangga celah diagonal.',
      mode: 'gems',
      target: 6,
      gravity: 2.9,
      riseInterval: 0,
      star2: 2600,
      star3: 4200,
      preset: [
        'GG.MGGGG.G',
        'GGG.MGGGGG',
        'GGGG.MGBGG',
        'GGGGG.MGGG',
        'GGGG.MGGGG',
        'GGG.MGGGGG',
      ],
    },
    {
      name: 'Gelombang Tangga',
      goal: 'Bersihkan 14 garis sambil mengendalikan gelombang sampah berpola tangga.',
      mode: 'lines',
      target: 14,
      gravity: 3.1,
      riseInterval: 14,
      risePattern: 'stairs',
      star2: 3300,
      star3: 5200,
      preset: [
        'GGGBGGGG.G',
        'GGGGGGG.GG',
        'GGGGGG.GGG',
      ],
    },
    {
      name: 'Sumur Bom Kembar',
      goal: 'Picu 6 balok bom emas berpasangan untuk menyapu sumur dalam.',
      mode: 'bombs',
      target: 6,
      gravity: 3.2,
      riseInterval: 15,
      risePattern: 'center',
      star2: 2900,
      star3: 4600,
      preset: [
        'GG.BGGGG.G',
        'GGGG.BGGGG',
        'G.BGGGGGGG',
        'GGGGGBGG.G',
        'GGBGGGG.GG',
        'GGGG.GBGGG',
        'GG.GGGGGGG',
      ],
    },
    {
      name: 'Lembah Berlian Dalam',
      goal: 'Gali 7 batu permata yang terkubur di lembah celah tengah.',
      mode: 'gems',
      target: 7,
      gravity: 3.35,
      riseInterval: 15,
      risePattern: 'center',
      star2: 3100,
      star3: 4900,
      preset: [
        'GGGM..GGGG',
        'GGGG.GGGGG',
        'GGGB..MGGG',
        'GGGG.MGGGG',
        'GGGM..BGGG',
        'GGGG.MGGGG',
        'GGGM..MGGG',
      ],
    },
    {
      name: 'Sprint Hiper-Kombo',
      goal: 'Nyalakan Hiper-Kombo Fever dan tuntaskan 16 garis dengan cepat!',
      mode: 'lines',
      target: 16,
      gravity: 3.55,
      riseInterval: 0,
      star2: 3800,
      star3: 6000,
      preset: [
        'GGG.BGGGGG',
        'GGG.GGGGGG',
        'GGG.BGGGGG',
        'GGG.GGGGGG',
      ],
    },
    {
      name: 'Pilar Zigzag Emas',
      goal: 'Ledakkan 6 balok bom emas saat gelombang zigzag bergantian kanan-kiri.',
      mode: 'bombs',
      target: 6,
      gravity: 3.6,
      riseInterval: 14,
      risePattern: 'zigzag',
      star2: 3200,
      star3: 5100,
      preset: [
        'G.BGGGGGGG',
        'GGGGGGGB.G',
        'G.BGGGGGGG',
        'GGGGGGGB.G',
        'G.BGGGGGGG',
        'GGGGGGGB.G',
      ],
    },
    {
      name: 'Terowongan Zamrud Dalam',
      goal: 'Gali 8 batu permata melintasi lorong sempit berpola tangga.',
      mode: 'gems',
      target: 8,
      gravity: 3.7,
      riseInterval: 14,
      risePattern: 'stairs',
      star2: 3600,
      star3: 5700,
      preset: [
        'GG.MGGGGGG',
        'GGG.MGBGGG',
        'GGGG.MGGGG',
        'GGGGG.MGGG',
        'GGGG.BMGGG',
        'GGG.MGGGGG',
        'GG.MGGGGGG',
        'G.MGGGGGGG',
      ],
    },
    {
      name: 'Tepi Bergelombang',
      goal: 'Bersihkan 16 garis saat gelombang sampah terbuka di tepi kiri-kanan.',
      mode: 'lines',
      target: 16,
      gravity: 3.85,
      riseInterval: 12.5,
      risePattern: 'edges',
      star2: 4000,
      star3: 6300,
      preset: [
        '.GGGBGGGGG',
        'GGGGGBGGG.',
        '.GGGGGGGGG',
      ],
    },
    {
      name: 'Rantai Detonasi Dalam',
      goal: 'Picu 7 balok bom emas untuk meruntuhkan delapan lapisan batuan.',
      mode: 'bombs',
      target: 7,
      gravity: 3.95,
      riseInterval: 13.5,
      risePattern: 'stairs',
      star2: 3700,
      star3: 5800,
      preset: [
        'GG.BGGGGGG',
        'GGGG.BGGGG',
        'GGBGGG.GGG',
        'GGGGGBGG.G',
        'GG.BGGGGGG',
        'GGGG.GBGGG',
        'G.BGGGGGGG',
        'GGGGGG.GGG',
      ],
    },
    {
      name: 'Kawah Permata Dalam',
      goal: 'Ujian Babak 3: Gali 9 batu permata dalam dengan bantuan bom emas & gelombang tangga!',
      boss: true,
      mode: 'gems',
      target: 9,
      gravity: 4.15,
      riseInterval: 13,
      risePattern: 'stairs',
      star2: 4300,
      star3: 6800,
      preset: [
        'GG.MGBGGGG',
        'GGGG.MGGGG',
        'GMGGGG.GGG',
        'GGGGMGG.GG',
        'GG.BGGMGGG',
        'GGGG.MGGGG',
        'GGGMGGGG.G',
        'GG.BGGMGGG',
        'GGGG.GMGGG',
      ],
    },

    // ===== BABAK 4 (Lv 31–40): Gelombang Terpola & Uji Kecepatan Gravitasi =====
    {
      name: 'Gravitasi Kilat I',
      goal: 'Uji kecepatan pertama: bersihkan 14 garis pada gravitasi berkecepatan tinggi!',
      mode: 'lines',
      target: 14,
      gravity: 4.4,
      riseInterval: 0,
      star2: 3900,
      star3: 6200,
      preset: [],
    },
    {
      name: 'Sumur Tengah Bergema',
      goal: 'Gali 7 batu permata sementara gelombang berpola celah tengah terus naik.',
      mode: 'gems',
      target: 7,
      gravity: 4.25,
      riseInterval: 12.5,
      risePattern: 'center',
      star2: 3800,
      star3: 6000,
      preset: [
        'GGGM..BGGG',
        'GGGB..MGGG',
        'GGGM..GGGG',
        'GGGM..GGGG',
        'GGGG..MGGG',
        'GGGM..BGGG',
        'GGGG..MGGG',
      ],
    },
    {
      name: 'Badai Zigzag',
      goal: 'Bersihkan 16 garis menghadapi gelombang sampah zigzag yang rapat.',
      mode: 'lines',
      target: 16,
      gravity: 4.5,
      riseInterval: 11.5,
      risePattern: 'zigzag',
      star2: 4400,
      star3: 6900,
      preset: [
        'G.BGGGGGGG',
        'GGGGGGGB.G',
        'G.GGGGGGGG',
      ],
    },
    {
      name: 'Pabrik Bom Neon',
      goal: 'Picu 7 balok bom emas di gravitasi cepat dengan celah pinggir.',
      mode: 'bombs',
      target: 7,
      gravity: 4.55,
      riseInterval: 12,
      risePattern: 'edges',
      star2: 4100,
      star3: 6400,
      preset: [
        '.BGGGGGGGG',
        'GGGGGGGGB.',
        '.GBGGGGGGG',
        'GGGGGGGBG.',
        '.BGGGGGGGG',
        'GGGGGGGGB.',
        '.GGBGGGGGG',
      ],
    },
    {
      name: 'Gravitasi Kilat II',
      goal: 'Uji refleks: runtuhkan 16 garis dengan gravitasi menembus batas studio!',
      mode: 'lines',
      target: 16,
      gravity: 4.9,
      riseInterval: 0,
      star2: 4600,
      star3: 7200,
      preset: [
        'GGGG.BGGGG',
        'GGGG.GGGGG',
      ],
    },
    {
      name: 'Brankas Rubi Dalam',
      goal: 'Gali 8 batu permata berlapis bom di tengah gelombang tangga cepat.',
      mode: 'gems',
      target: 8,
      gravity: 4.65,
      riseInterval: 12,
      risePattern: 'stairs',
      star2: 4400,
      star3: 6900,
      preset: [
        'G.MBGGGGGG',
        'GG.MGGGGGG',
        'GGG.MGBGGG',
        'GGGG.MGGGG',
        'GGGGG.MGGG',
        'GGGGGG.MGG',
        'GGGGGB.MGG',
        'GGGG.MGGGG',
      ],
    },
    {
      name: 'Menara Bom Ganda',
      goal: 'Ledakkan 8 balok bom emas untuk menembus tumpukan gravitasi kilat.',
      mode: 'bombs',
      target: 8,
      gravity: 4.8,
      riseInterval: 12,
      risePattern: 'center',
      star2: 4500,
      star3: 7100,
      preset: [
        'GGB..BGGGG',
        'GGGG.GGGGG',
        'GGB..BGGGG',
        'GGGG.GGGGG',
        'GGB..BGGGG',
        'GGGG.GGGGG',
        'GGB..BGGGG',
      ],
    },
    {
      name: 'Arus Tepi Kilat',
      goal: 'Bersihkan 18 garis di bawah tekanan gelombang tepi dan gravitasi 5×.',
      mode: 'lines',
      target: 18,
      gravity: 5.1,
      riseInterval: 11,
      risePattern: 'edges',
      star2: 5000,
      star3: 7800,
      preset: [
        '.GGGBGGGGG',
        'GGGGGBGGG.',
        '.GGGBGGGGG',
      ],
    },
    {
      name: 'Tambang Safir Kilat',
      goal: 'Gali 9 batu permata dengan bantuan bom emas di gravitasi ekstrem.',
      mode: 'gems',
      target: 9,
      gravity: 5.2,
      riseInterval: 11.5,
      risePattern: 'zigzag',
      star2: 4900,
      star3: 7600,
      preset: [
        'G.MBGGGGGG',
        'GGGGGGGM.G',
        'G.MGGGGGGG',
        'GGGGGGMB.G',
        'G.MGGGGGGG',
        'GGGGGGGM.G',
        'G.MBGGGGGG',
        'GGGGGGGM.G',
        'G.MGGGGGGG',
      ],
    },
    {
      name: 'Badai Gravitasi Neon',
      goal: 'Ujian Babak 4: Bersihkan 18 garis di badai gravitasi kilat & gelombang zigzag!',
      boss: true,
      mode: 'lines',
      target: 18,
      gravity: 5.5,
      riseInterval: 10.5,
      risePattern: 'zigzag',
      star2: 5400,
      star3: 8400,
      preset: [
        'G.BGGGGGGG',
        'GGGGGGGB.G',
        'G.BGGGGGGG',
        'GGGGGGGB.G',
      ],
    },

    // ===== BABAK 5 (Lv 41–50): Grandmaster Akrilik & Ujian Abadi =====
    {
      name: 'Galian Astral I',
      goal: 'Gali 8 batu permata di ruang astral dengan gravitasi tinggi.',
      mode: 'gems',
      target: 8,
      gravity: 5.3,
      riseInterval: 11.5,
      risePattern: 'stairs',
      star2: 5000,
      star3: 7900,
      preset: [
        'GG.MGBGGGG',
        'GGG.MGGGGG',
        'GGGG.MGGGG',
        'GGGGG.MBGG',
        'GGGG.MGGGG',
        'GGG.MGGGGG',
        'GG.MBGGGGG',
        'G.MGGGGGGG',
      ],
    },
    {
      name: 'Ledakan Supernova',
      goal: 'Picu 8 balok bom emas secara beruntun di kecepatan puncak studio.',
      mode: 'bombs',
      target: 8,
      gravity: 5.45,
      riseInterval: 11,
      risePattern: 'zigzag',
      star2: 5100,
      star3: 8000,
      preset: [
        'G.BGGGGG.G',
        'GGGG.BGGGG',
        'GGBGGG.GGG',
        'GGGGGBGG.G',
        'GG.BGGGGGG',
        'GGGG.GBGGG',
        'G.BGGGGGGG',
        'GGGGGGGB.G',
      ],
    },
    {
      name: 'Lorong Cahaya 20',
      goal: 'Tuntaskan maraton 20 garis dengan Hiper-Kombo Fever tanpa henti!',
      mode: 'lines',
      target: 20,
      gravity: 5.6,
      riseInterval: 11.5,
      risePattern: 'center',
      star2: 5800,
      star3: 9000,
      preset: [
        'GGGB..GGGG',
        'GGGG..BGGG',
        'GGGB..GGGG',
      ],
    },
    {
      name: 'Kawah Berlian Ganda',
      goal: 'Gali 9 batu permata berpasangan di dasar kawah gravitasi kilat.',
      mode: 'gems',
      target: 9,
      gravity: 5.7,
      riseInterval: 11,
      risePattern: 'edges',
      star2: 5500,
      star3: 8600,
      preset: [
        '.MGBGGGGGG',
        'GGGGGGGMG.',
        '.MGGBGGGGG',
        'GGGGGGMGG.',
        '.MGGGGGGGG',
        'GGGGGGGMG.',
        '.MGBGGGGGG',
        'GGGGGGGMG.',
        '.MGGGGGGGG',
      ],
    },
    {
      name: 'Uji Kecepatan Agung',
      goal: 'Tunjukkan refleks master: bersihkan 18 garis di gravitasi super cepat!',
      mode: 'lines',
      target: 18,
      gravity: 6.0,
      riseInterval: 0,
      star2: 5600,
      star3: 8800,
      preset: [
        'GGGG.BGGGG',
        'GGGG.BGGGG',
      ],
    },
    {
      name: 'Rantai Bom Abadi',
      goal: 'Ledakkan 9 balok bom emas di tengah gelombang tangga tanpa jeda.',
      mode: 'bombs',
      target: 9,
      gravity: 5.85,
      riseInterval: 10.5,
      risePattern: 'stairs',
      star2: 5600,
      star3: 8800,
      preset: [
        '.BGGGGGGGG',
        'G.BGGGGGGG',
        'GG.BGGGGGG',
        'GGG.BGGGGG',
        'GGGG.BGGGG',
        'GGGGG.BGGG',
        'GGGGGG.BGG',
        'GGGGGGG.BG',
        'GGGGGGGG.B',
      ],
    },
    {
      name: 'Sumur Permata Sembilan',
      goal: 'Gali 9 batu permata dengan 3 bom emas penolong di celah tengah.',
      mode: 'gems',
      target: 9,
      gravity: 6.0,
      riseInterval: 10.5,
      risePattern: 'center',
      star2: 5900,
      star3: 9200,
      preset: [
        'GGGM..BGGG',
        'GGGG..MGGG',
        'GGGM..GGGG',
        'GGGB..MGGG',
        'GGGM..GGGG',
        'GGGG..MGGG',
        'GGGM..BGGG',
        'GGGG..MGGG',
        'GGGM..GGGG',
      ],
    },
    {
      name: 'Gelombang Master 22',
      goal: 'Bersihkan 22 garis menembus gelombang sampah zigzag berkecepatan tinggi!',
      mode: 'lines',
      target: 22,
      gravity: 6.15,
      riseInterval: 10,
      risePattern: 'zigzag',
      star2: 6400,
      star3: 10000,
      preset: [
        'G.BGGGGGGG',
        'GGGGGGGB.G',
        'G.BGGGGGGG',
        'GGGGGGGB.G',
      ],
    },
    {
      name: 'Gerbang Puncak Studio',
      goal: 'Gali 10 batu permata terakhir sebelum menghadapi Ujian Abadi.',
      mode: 'gems',
      target: 10,
      gravity: 6.25,
      riseInterval: 10,
      risePattern: 'stairs',
      star2: 6500,
      star3: 10200,
      preset: [
        'GG.MGBGGGG',
        'GGG.MGGGGG',
        'GGGG.MGBGG',
        'GGGGG.MGGG',
        'GGGG.MGGGG',
        'GGG.MBGGGG',
        'GG.MGGGGGG',
        'G.MGGGGGGG',
        'GG.MGBGGGG',
        'GGG.MGGGGG',
      ],
    },
    {
      name: 'Mahkota Gravitasi Abadi',
      goal: 'Ujian Babak 5: Gali 10 batu permata dalam di puncak gravitasi dengan bom emas & gelombang tangga!',
      boss: true,
      mode: 'gems',
      target: 10,
      gravity: 6.4,
      riseInterval: 9.8,
      risePattern: 'stairs',
      star2: 7200,
      star3: 11200,
      preset: [
        'G.MBGGGGGG',
        'GG.MGGGGGG',
        'GGG.MBGGGG',
        'GGGG.MGGGG',
        'GGGGG.MBGG',
        'GGGG.MGGGG',
        'GGG.MBGGGG',
        'GG.MGGGGGG',
        'G.MBGGGGGG',
        'GG.MGGGGGG',
      ],
    },
  ];

  /* ---------- Variabel Status Permainan ---------- */
  let board = [];
  let bag = [];
  let nextQueue = [];
  let active = null; // { type, x, y, rot }
  let holdType = null;
  let holdUsed = false;

  let currentLevelIdx = 0;
  let diffKey = 'normal';
  let score = 0;
  let linesCleared = 0;
  let goalProgress = 0;
  let combo = -1;
  let maxCombo = 0;
  let b2b = false;
  let quadCount = 0;
  let touchedDanger = false;

  // Mode Hiper-Kombo / Back-to-Back Fever
  let feverActive = false;
  let feverTimer = 0;
  let feverTier = 0;
  let riseStep = 0;

  let fallAccum = 0;
  let lockTimer = 0;
  let lockResets = 0;
  let isGrounded = false;
  let riseTimer = 0;

  // Animasi penghapusan baris
  let clearingRows = []; // daftar indeks baris yang sedang disapu
  let clearTimer = 0;
  let pendingClearMeta = null;

  // Efek visual (partikel, teks melayang, sinar hard drop, getar layar)
  let sparks = [];
  let popups = [];
  let dropBeams = [];
  let lockFlashes = [];
  let shakeTime = 0;
  let shakeMag = 0;
  let animTime = 0;

  // Input DAS/ARR (keyboard & tombol sentuh kiri/kanan terpisah agar tidak bentrok)
  let touchDir = 0; // -1, 0, +1
  let activeTouchBtn = null;
  let moveDir = 0;
  let dasTimer = 0;
  let arrTimer = 0;
  let wellGesture = null;

  let view = null;
  let shell = null;

  /* ---------- Utilitas Papan & 7-Bag ---------- */
  function createEmptyBoard() {
    const grid = [];
    for (let r = 0; r < ROWS; r++) {
      grid.push(new Array(COLS).fill(null));
    }
    return grid;
  }

  function refillBag() {
    const items = PIECE_TYPES.slice();
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
    bag.push(...items);
  }

  function popFromBag() {
    if (bag.length === 0) refillBag();
    return bag.shift();
  }

  function ensureNextQueue() {
    while (nextQueue.length < 7) {
      nextQueue.push(popFromBag());
    }
  }

  function pieceCells(type, x, y, rot) {
    const shape = SHAPES[type][rot & 3];
    const out = [];
    for (let i = 0; i < shape.length; i++) {
      out.push([x + shape[i][0], y + shape[i][1]]);
    }
    return out;
  }

  function canPlace(type, x, y, rot) {
    const cells = pieceCells(type, x, y, rot);
    for (let i = 0; i < cells.length; i++) {
      const cx = cells[i][0];
      const cy = cells[i][1];
      if (cx < 0 || cx >= COLS || cy >= ROWS) return false;
      if (cy >= 0 && board[cy][cx] !== null) return false;
    }
    return true;
  }

  function computeGhostY(piece) {
    if (!piece) return 0;
    let gy = piece.y;
    while (canPlace(piece.type, piece.x, gy + 1, piece.rot)) {
      gy++;
    }
    return gy;
  }

  function checkDangerZone() {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r][c] !== null) {
          touchedDanger = true;
          return true;
        }
      }
    }
    return false;
  }

  function getSkin() {
    return (skins && skins.data && skins.data('jatuh-warna')) || null;
  }

  function getLevelDef() {
    return LEVELS[currentLevelIdx] || LEVELS[0];
  }

  function getDiffDef() {
    return DIFFS[diffKey] || DIFFS.normal;
  }

  function updateHud() {
    if (!shell) return;
    const lv = getLevelDef();
    shell.setHud('level', (currentLevelIdx + 1) + '/' + LEVELS.length);
    shell.setHud('score', Math.max(0, Math.round(score)));
    shell.setHud('goal', Math.min(goalProgress, lv.target) + '/' + lv.target);
  }

  function addPopup(text, x, y, color, scale) {
    popups.push({
      text,
      x,
      y,
      color: color || '#ffffff',
      scale: scale || 1,
      life: 0,
      maxLife: 0.95,
    });
  }

  function spawnSparks(x, y, count, colors) {
    const skin = getSkin();
    const palette = colors || (skin && skin.sparkColors) || ['#7dd3fc', '#ffffff', '#facc15'];
    for (let i = 0; i < count; i++) {
      const a = flair() * Math.PI * 2;
      const spd = 45 + flair() * 140;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 2.5 + flair() * 3.5,
        rot: flair() * Math.PI * 2,
        vrot: (flair() - 0.5) * 8,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0,
        maxLife: 0.35 + flair() * 0.35,
      });
    }
  }

  function triggerShake(mag, dur) {
    if (Supis.reducedMotion) return;
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  /* ---------- Siklus Balok & Mekanik Utama ---------- */
  function spawnPiece(forcedType) {
    ensureNextQueue();
    const type = forcedType || nextQueue.shift();
    ensureNextQueue();
    const startX = 3;
    const startY = type === 'I' ? -1 : 0;
    const rot = 0;

    if (!canPlace(type, startX, startY, rot)) {
      // Coba naik 1 baris bila ada celah
      if (canPlace(type, startX, startY - 1, rot)) {
        active = { type, x: startX, y: startY - 1, rot };
      } else {
        active = null;
        endLose('Sumur penuh — balok baru tak punya ruang muncul.');
        return false;
      }
    } else {
      active = { type, x: startX, y: startY, rot };
    }

    fallAccum = 0;
    lockTimer = 0;
    lockResets = 0;
    isGrounded = !canPlace(active.type, active.x, active.y + 1, active.rot);
    return true;
  }

  function tryMove(dx, dy, silent) {
    if (!active || clearingRows.length > 0) return false;
    if (!canPlace(active.type, active.x + dx, active.y + dy, active.rot)) return false;
    active.x += dx;
    active.y += dy;
    const nowGrounded = !canPlace(active.type, active.x, active.y + 1, active.rot);
    if (dy === 0 && isGrounded && lockResets < MAX_LOCK_RESETS) {
      lockTimer = 0;
      lockResets++;
    }
    if (dy > 0) {
      lockTimer = 0;
    }
    isGrounded = nowGrounded;
    if (!silent && dx !== 0 && sound) sound.play('jatuh-move');
    return true;
  }

  function tryRotate(dir) {
    if (!active || clearingRows.length > 0) return false;
    if (active.type === 'O') {
      if (sound) sound.play('jatuh-rot');
      return true;
    }
    const from = active.rot;
    const to = (from + (dir > 0 ? 1 : 3)) & 3;
    const key = from + '>' + to;
    const kicks = (active.type === 'I' ? KICKS_I[key] : KICKS_JLSTZ[key]) || [[0, 0]];

    for (let i = 0; i < kicks.length; i++) {
      const kx = kicks[i][0];
      const ky = kicks[i][1];
      if (canPlace(active.type, active.x + kx, active.y + ky, to)) {
        active.x += kx;
        active.y += ky;
        active.rot = to;
        if (isGrounded && lockResets < MAX_LOCK_RESETS) {
          lockTimer = 0;
          lockResets++;
        }
        isGrounded = !canPlace(active.type, active.x, active.y + 1, active.rot);
        if (sound) sound.play('jatuh-rot');
        return true;
      }
    }
    return false;
  }

  function tryHold() {
    if (!active || holdUsed || clearingRows.length > 0) return false;
    const prev = holdType;
    holdType = active.type;
    holdUsed = true;
    if (sound) sound.play('jatuh-hold');
    if (prev) {
      spawnPiece(prev);
    } else {
      spawnPiece(null);
    }
    return true;
  }

  function hardDrop() {
    if (!active || clearingRows.length > 0) return false;
    const startY = active.y;
    const gy = computeGhostY(active);
    const dist = Math.max(0, gy - startY);
    const diff = getDiffDef();

    if (dist > 0) {
      const cells = pieceCells(active.type, active.x, gy, active.rot);
      let minC = COLS;
      let maxC = 0;
      for (const [cx] of cells) {
        if (cx < minC) minC = cx;
        if (cx > maxC) maxC = cx;
      }
      dropBeams.push({
        x: WELL_X + minC * CELL,
        y: WELL_Y + Math.max(0, startY) * CELL,
        w: (maxC - minC + 1) * CELL,
        h: Math.max(CELL, (gy - Math.max(0, startY) + 1) * CELL),
        life: 0,
        maxLife: 0.16,
      });
      score += Math.round(dist * 2 * diff.scoreMult);
    }

    active.y = gy;
    if (sound) sound.play('jatuh-drop');
    triggerShake(2.2, 0.08);
    lockActivePiece();
    return true;
  }

  function lockActivePiece() {
    if (!active) return;
    const cells = pieceCells(active.type, active.x, active.y, active.rot);
    let toppedOut = false;

    for (let i = 0; i < cells.length; i++) {
      const cx = cells[i][0];
      const cy = cells[i][1];
      if (cy < 0) {
        toppedOut = true;
      } else if (cy < ROWS && cx >= 0 && cx < COLS) {
        board[cy][cx] = active.type;
        lockFlashes.push({ c: cx, r: cy, life: 0, maxLife: 0.14 });
      }
    }

    if (sound) sound.play('jatuh-lock');
    active = null;
    holdUsed = false;

    if (toppedOut) {
      updateHud();
      endLose('Tumpukan mencapai puncak sumur!');
      return;
    }

    checkDangerZone();

    // Cari baris penuh
    const fullRows = [];
    for (let r = 0; r < ROWS; r++) {
      let full = true;
      for (let c = 0; c < COLS; c++) {
        if (board[r][c] === null) {
          full = false;
          break;
        }
      }
      if (full) fullRows.push(r);
    }

    if (fullRows.length > 0) {
      // Perluas sapuan bila ada Balok Bom Emas ('B') — tiap bom menyapu 1 baris tambahan di bawahnya
      // (bom di baris tambahan ikut terhitung tapi tidak meledak lagi: kalau berantai, misi bom tuntas dengan balok pertama).
      const clearSet = new Set(fullRows);
      let bombsTriggered = 0;

      for (const r of fullRows) {
        let hasBomb = false;
        for (let c = 0; c < COLS; c++) {
          if (board[r][c] === 'B') {
            hasBomb = true;
            bombsTriggered++;
          }
        }
        if (hasBomb && r + 1 < ROWS) clearSet.add(r + 1);
      }

      const allRows = Array.from(clearSet).sort((a, b) => a - b);
      let gemsHit = 0;
      let bombsHit = 0;
      for (const r of allRows) {
        for (let c = 0; c < COLS; c++) {
          if (board[r][c] === 'M') gemsHit++;
          if (board[r][c] === 'B') bombsHit++;
        }
      }

      clearingRows = allRows;
      clearTimer = CLEAR_DURATION;
      pendingClearMeta = {
        naturalLines: fullRows.length,
        totalLines: allRows.length,
        gemsHit,
        bombsHit,
        bombsTriggered,
      };

      // Efek partikel & audio langsung saat baris pecah
      const midRow = allRows[Math.floor(allRows.length / 2)];
      const midY = WELL_Y + (midRow + 0.5) * CELL;
      for (const r of allRows) {
        for (let i = 0; i < 6; i++) {
          spawnSparks(WELL_X + ((i + 0.5) * WELL_W) / 6, WELL_Y + (r + 0.5) * CELL, 3);
        }
      }

      combo++;
      if (combo > maxCombo) maxCombo = combo;

      const isQuad = fullRows.length >= 4;
      const diff = getDiffDef();
      const basePoints = [0, 100, 300, 500, 800][Math.min(4, fullRows.length)] || 800;
      const extraSweepPoints = Math.max(0, allRows.length - fullRows.length) * 140;
      let earned = basePoints + extraSweepPoints;

      // Mode Hiper-Kombo / Back-to-Back Fever: aktif saat hapus baris berturut-turut (combo >= 1) atau Quad (4 baris)!
      const triggersFever = combo >= 1 || isQuad;
      if (triggersFever) {
        const wasActive = feverActive;
        feverActive = true;
        feverTimer = wasActive
          ? Math.min(14.0, feverTimer + (isQuad ? 5.0 : 3.2))
          : (isQuad ? 11.0 : 9.0);
        feverTier = Math.min(5, feverTier + (isQuad ? 2 : 1));
        if (!wasActive) {
          if (sound) sound.play('jatuh-fever');
          addPopup(isQuad ? 'B2B QUAD FEVER!' : 'HIPER-KOMBO FEVER!', WELL_X + WELL_W / 2, midY - 42, '#fde047', 1.2);
          triggerShake(5.5, 0.24);
        }
        earned = Math.round(earned * (isQuad && b2b ? 1.85 : 1.5)) + feverTier * 85;
      }

      if (isQuad) {
        quadCount++;
        if (b2b) {
          earned = Math.round(earned * 1.5);
          addPopup('BACK-TO-BACK QUAD!', WELL_X + WELL_W / 2, midY - 22, '#facc15', 1.18);
        } else {
          addPopup('QUAD!', WELL_X + WELL_W / 2, midY - 18, '#67e8f9', 1.15);
        }
        b2b = true;
        if (sound) sound.play('jatuh-quad');
        triggerShake(5, 0.22);
      } else {
        b2b = false;
        const pitch = Math.min(1.65, 1 + combo * 0.08 + (fullRows.length - 1) * 0.06);
        if (sound) sound.play('jatuh-clear', pitch);
        if (fullRows.length >= 2) {
          addPopup(fullRows.length === 3 ? 'TRIPLE!' : 'DOUBLE!', WELL_X + WELL_W / 2, midY - 14, '#7dd3fc', 1.05);
        }
        triggerShake(fullRows.length >= 3 ? 3.5 : 2, 0.12);
      }

      if (combo >= 1) {
        earned += combo * 65;
        addPopup('KOMBO ×' + (combo + 1), WELL_X + WELL_W / 2, midY + 10, '#5eead4', 1.0);
      }

      if (gemsHit > 0) {
        earned += gemsHit * 180;
        if (sound) sound.play('jatuh-gem');
        addPopup('PERMATA +' + gemsHit, WELL_X + WELL_W / 2, midY - 36, '#5eead4', 1.08);
      }

      if (bombsHit > 0) {
        earned += bombsHit * 160;
        if (sound) sound.play('jatuh-gem', 0.88);
        addPopup('BOM SAPU!', WELL_X + WELL_W / 2, midY + 26, '#fbbf24', 1.12);
        triggerShake(5.5, 0.24);
      }

      pendingClearMeta.spawnBonusBomb = combo >= 2 || (feverActive && (fullRows.length >= 2 || isQuad));

      score += Math.round(earned * diff.scoreMult);
      updateHud();
    } else {
      combo = -1;
      updateHud();
      spawnPiece(null);
    }
  }

  function finishLineClear() {
    if (clearingRows.length === 0) return;
    const clearSet = new Set(clearingRows);
    const nextBoard = [];
    for (let r = 0; r < ROWS; r++) {
      if (!clearSet.has(r)) nextBoard.push(board[r]);
    }
    while (nextBoard.length < ROWS) {
      nextBoard.unshift(new Array(COLS).fill(null));
    }
    board = nextBoard;

    const meta = pendingClearMeta || { totalLines: clearingRows.length, gemsHit: 0, bombsHit: 0 };
    linesCleared += meta.totalLines;

    const lv = getLevelDef();
    if (lv.mode === 'lines') {
      goalProgress += meta.totalLines;
    } else if (lv.mode === 'gems') {
      goalProgress += meta.gemsHit;
    } else if (lv.mode === 'bombs') {
      goalProgress += meta.bombsHit;
    }

    clearingRows = [];
    pendingClearMeta = null;
    clearTimer = 0;
    updateHud();

    if (goalProgress >= lv.target) {
      endWin();
      return;
    }

    // Bonus balok Bom Emas lebih sering pada kombo tinggi / Hiper-Kombo Fever!
    if (meta.spawnBonusBomb) {
      spawnFeverBonusBomb();
    }

    spawnPiece(null);
  }

  function spawnFeverBonusBomb() {
    // Cari blok biasa/sampah (bukan M/B) di papan dari atas ke bawah agar pemain segera bisa meledakkannya
    const candidates = [];
    for (let r = 4; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = board[r][c];
        if (ch !== null && ch !== 'M' && ch !== 'B') {
          candidates.push([r, c]);
        }
      }
      if (candidates.length >= 6) break;
    }
    if (candidates.length === 0) return false;
    const [br, bc] = candidates[Math.floor(Math.random() * candidates.length)];
    board[br][bc] = 'B';
    const bx = WELL_X + (bc + 0.5) * CELL;
    const by = WELL_Y + (br + 0.5) * CELL;
    spawnSparks(bx, by, 10, ['#fde047', '#fbbf24', '#ffffff']);
    addPopup('BONUS BOM EMAS!', WELL_X + WELL_W / 2, Math.max(WELL_Y + 40, by - 14), '#fde047', 1.05);
    return true;
  }

  function pushGarbageRow() {
    // Jika baris teratas sudah berisi, sumur meluap → kalah
    for (let c = 0; c < COLS; c++) {
      if (board[0][c] !== null) {
        endLose('Gelombang sampah mendorong tumpukan melewati puncak!');
        return;
      }
    }
    board.shift();
    const lv = getLevelDef();
    let hole;
    if (lv.risePattern === 'stairs') {
      hole = riseStep % COLS;
    } else if (lv.risePattern === 'zigzag') {
      hole = riseStep % 2 === 0 ? (1 + (riseStep % 3)) : (COLS - 2 - (riseStep % 3));
    } else if (lv.risePattern === 'center') {
      hole = 3 + (riseStep % 4);
    } else if (lv.risePattern === 'edges') {
      hole = riseStep % 2 === 0 ? 0 : COLS - 1;
    } else {
      hole = Math.floor(Math.random() * COLS);
    }
    riseStep++;
    const row = new Array(COLS).fill('G');
    row[hole] = null;
    board.push(row);

    // Jika balok aktif sekarang bertabrakan, angkat 1 baris agar tidak terjebak
    if (active && !canPlace(active.type, active.x, active.y, active.rot)) {
      if (canPlace(active.type, active.x, active.y - 1, active.rot)) {
        active.y -= 1;
      } else {
        active = null;
        endLose('Gelombang sampah menghimpit balok di puncak sumur!');
        return;
      }
    }
    checkDangerZone();
    triggerShake(2.8, 0.14);
    addPopup('SAMPAH NAIK!', WELL_X + WELL_W / 2, WELL_Y + WELL_H - 36, '#fb7185', 0.95);
    if (sound) sound.play('jatuh-lock', 0.72);
  }

  /* ---------- Akhir Ronde & Bintang ---------- */
  function endWin() {
    if (!shell || shell.state !== 'playing') return;
    const lv = getLevelDef();
    const diff = getDiffDef();
    const bonus = Math.round((250 + currentLevelIdx * 25) * diff.scoreMult);
    score = Math.max(0, Math.round(score + bonus));
    updateHud();

    let stars = 1;
    if (score >= lv.star2 || !touchedDanger) stars = 2;
    if (score >= lv.star3 || ((maxCombo >= 2 || quadCount >= 1) && score >= lv.star2)) stars = 3;

    shell.finish({
      result: 'win',
      title: 'Misi Tuntas!',
      message: lv.name + ' selesai dengan skor ' + Supis.formatNumber(score) + ' (' + stars + '★).',
      score,
      stars,
    });
  }

  function endLose(reason) {
    if (!shell || shell.state !== 'playing') return;
    const finalScore = Math.max(0, Math.round(score));
    updateHud();
    shell.finish({
      result: 'lose',
      title: 'Sumur Penuh',
      message: reason || 'Tumpukan mencapai puncak. Coba susun lebih rapat dan manfaatkan Simpan!',
      score: finalScore,
      stars: 0,
    });
  }

  /* ---------- Memuat Level & Reset ---------- */
  function loadLevel(levelNumber, nextDiff) {
    currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, (levelNumber || 1) - 1));
    diffKey = DIFFS[nextDiff] ? nextDiff : 'normal';
    const lv = getLevelDef();

    board = createEmptyBoard();
    bag = [];
    nextQueue = [];
    active = null;
    holdType = null;
    holdUsed = false;

    score = 0;
    linesCleared = 0;
    goalProgress = 0;
    combo = -1;
    maxCombo = 0;
    b2b = false;
    quadCount = 0;
    touchedDanger = false;
    feverActive = false;
    feverTimer = 0;
    feverTier = 0;
    riseStep = 0;

    fallAccum = 0;
    lockTimer = 0;
    lockResets = 0;
    isGrounded = false;
    riseTimer = lv.riseInterval > 0 ? lv.riseInterval * getDiffDef().riseMult : 0;

    clearingRows = [];
    clearTimer = 0;
    pendingClearMeta = null;

    sparks = [];
    popups = [];
    dropBeams = [];
    lockFlashes = [];
    shakeTime = 0;
    shakeMag = 0;

    touchDir = 0;
    activeTouchBtn = null;
    moveDir = 0;
    dasTimer = 0;
    arrTimer = 0;
    wellGesture = null;

    // Terapkan preset baris dasar (permata / bom / sampah) di dasar sumur
    const preset = lv.preset || [];
    const startRow = ROWS - preset.length;
    for (let i = 0; i < preset.length; i++) {
      const str = preset[i];
      const r = startRow + i;
      for (let c = 0; c < COLS && c < str.length; c++) {
        const ch = str[c];
        if (ch === 'G' || ch === 'M' || ch === 'B') {
          board[r][c] = ch;
        }
      }
    }

    ensureNextQueue();
    updateHud();
  }

  /* ---------- Update Loop (60 Hz) ---------- */
  function getDesiredMoveDir() {
    if (touchDir !== 0) return touchDir;
    const keys = shell ? shell.keys : null;
    if (!keys) return 0;
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  function update(dt) {
    animTime += dt;

    // Efek visual selalu diperbarui halus
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMag = 0;
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        sparks.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 280 * dt;
        p.rot += p.vrot * dt;
        p.alpha = 1 - p.life / p.maxLife;
      }
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life += dt;
      pop.y -= 26 * dt;
      if (pop.life >= pop.maxLife) popups.splice(i, 1);
    }

    for (let i = dropBeams.length - 1; i >= 0; i--) {
      dropBeams[i].life += dt;
      if (dropBeams[i].life >= dropBeams[i].maxLife) dropBeams.splice(i, 1);
    }

    for (let i = lockFlashes.length - 1; i >= 0; i--) {
      lockFlashes[i].life += dt;
      if (lockFlashes[i].life >= lockFlashes[i].maxLife) lockFlashes.splice(i, 1);
    }

    if (!shell || shell.state !== 'playing') return;

    // Timer Mode Hiper-Kombo Fever
    if (feverActive) {
      feverTimer = Math.max(0, feverTimer - dt);
      if (feverTimer <= 0) {
        feverActive = false;
        feverTier = 0;
      }
    }

    // Sedang memutar animasi sapuan hapus baris
    if (clearingRows.length > 0) {
      clearTimer -= dt;
      if (clearTimer <= 0) finishLineClear();
      return;
    }

    if (!active) return;

    // DAS/ARR geser kiri-kanan
    const desired = getDesiredMoveDir();
    if (desired !== moveDir) {
      moveDir = desired;
      dasTimer = 0;
      arrTimer = 0;
    } else if (moveDir !== 0) {
      dasTimer += dt;
      if (dasTimer >= DAS) {
        arrTimer += dt;
        while (arrTimer >= ARR) {
          arrTimer -= ARR;
          if (!tryMove(moveDir, 0, false)) break;
        }
      }
    }

    // Gelombang sampah naik (bila level memilikinya)
    const lv = getLevelDef();
    const diff = getDiffDef();
    if (lv.riseInterval > 0) {
      riseTimer -= dt;
      if (riseTimer <= 0) {
        riseTimer = lv.riseInterval * diff.riseMult;
        pushGarbageRow();
        if (!active || shell.state !== 'playing') return;
      }
    }

    // Gravitasi & Soft Drop
    const keys = shell.keys;
    const softDrop = keys && (keys.has('ArrowDown') || keys.has('KeyS'));
    const baseRate = lv.gravity * diff.speedMult;
    const rate = softDrop ? Math.max(18, baseRate * 6) : baseRate;

    isGrounded = !canPlace(active.type, active.x, active.y + 1, active.rot);
    if (!isGrounded) {
      fallAccum += rate * dt;
      while (fallAccum >= 1) {
        fallAccum -= 1;
        if (tryMove(0, 1, true)) {
          if (softDrop) {
            score += Math.round(1 * diff.scoreMult);
            updateHud();
          }
        } else {
          fallAccum = 0;
          isGrounded = true;
          break;
        }
      }
    } else {
      fallAccum = 0;
      lockTimer += dt * (softDrop ? 2.2 : 1);
      if (lockTimer >= diff.lockDelay) {
        lockActivePiece();
      }
    }
  }

  /* ---------- Gambar Kanvas 480×680 ---------- */
  function roundedRect(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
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

  function drawMiniPiece(ctx, skin, type, cx, cy, cellSize, time, dim) {
    if (!type || !skin) return;
    const shape = SHAPES[type][0];
    let minX = 99;
    let maxX = -99;
    let minY = 99;
    let maxY = -99;
    for (const [sx, sy] of shape) {
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    const pw = (maxX - minX + 1) * cellSize;
    const ph = (maxY - minY + 1) * cellSize;
    const ox = cx - pw / 2 - minX * cellSize;
    const oy = cy - ph / 2 - minY * cellSize;
    for (const [sx, sy] of shape) {
      skin.drawCell(ctx, ox + sx * cellSize, oy + sy * cellSize, cellSize, type, time, { dim: Boolean(dim) });
    }
  }

  function drawPanelCard(ctx, box, title, accent) {
    roundedRect(ctx, box.x, box.y, box.w, box.h, 10);
    ctx.fillStyle = 'rgba(16, 23, 41, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.26)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Header label
    ctx.fillStyle = accent || '#7dd3fc';
    ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, box.x + 11, box.y + 8);
  }

  function render(time) {
    if (!view) return;
    const ctx = view.ctx;
    const t = typeof time === 'number' ? time : animTime;
    const skin = getSkin();
    const th = (skin && skin.theme) || {
      bgTop: '#0d1221',
      bgMid: '#131b31',
      bgBot: '#0b0f1c',
      accent: '#38bdf8',
      accent2: '#67e8f9',
      wellBg: '#0a0e1a',
      wellBorder: '#38bdf8',
      gridLine: 'rgba(125, 211, 252, 0.085)',
    };

    ctx.save();

    // Latar studio arang-safir
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Garis studio dekoratif lembut di belakang
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.05)';
    ctx.lineWidth = 1;
    for (let y = 60; y < H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Getaran mikro pada area sumur saat Quad/Bom/Hard Drop
    let sx = 0;
    let sy = 0;
    if (shakeTime > 0 && shakeMag > 0) {
      sx = (Math.random() - 0.5) * shakeMag * 2;
      sy = (Math.random() - 0.5) * shakeMag * 2;
    }

    ctx.save();
    ctx.translate(sx, sy);

    // Bingkai Sumur 10×20 + Efek Kilat Tepi Papan saat Hiper-Kombo Fever!
    const dangerActive = checkDangerPresent();
    roundedRect(ctx, WELL_X - 4, WELL_Y - 4, WELL_W + 8, WELL_H + 8, 10);
    ctx.fillStyle = th.wellBg;
    ctx.fill();
    ctx.strokeStyle = dangerActive ? '#fb7185' : feverActive ? '#fde047' : th.wellBorder;
    ctx.lineWidth = dangerActive || feverActive ? 2.6 : 1.8;
    ctx.stroke();

    if (feverActive) {
      const fAlpha = Supis.reducedMotion ? 0.8 : 0.65 + 0.35 * Math.sin(t * 14);
      ctx.save();
      // Pijar luar tepi papan
      roundedRect(ctx, WELL_X - 7, WELL_Y - 7, WELL_W + 14, WELL_H + 14, 12);
      ctx.strokeStyle = 'rgba(103, 232, 249, ' + (fAlpha * 0.65).toFixed(2) + ')';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Efek kilat listrik melompat di tepi kiri & kanan papan
      if (!Supis.reducedMotion) {
        for (const sideX of [WELL_X - 4, WELL_X + WELL_W + 4]) {
          ctx.beginPath();
          const segs = 12;
          for (let s = 0; s <= segs; s++) {
            const yy = WELL_Y + (WELL_H * s) / segs;
            const jitter = s === 0 || s === segs ? 0 : Math.sin(t * 28 + s * 2.7 + sideX) * 4.5;
            if (s === 0) ctx.moveTo(sideX + jitter, yy);
            else ctx.lineTo(sideX + jitter, yy);
          }
          ctx.strokeStyle = 'rgba(253, 224, 71, ' + fAlpha.toFixed(2) + ')';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(103, 232, 249, ' + (fAlpha * 0.85).toFixed(2) + ')';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Grid tipis presisi di dalam sumur
    ctx.strokeStyle = th.gridLine;
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      const gx = WELL_X + c * CELL + 0.5;
      ctx.beginPath();
      ctx.moveTo(gx, WELL_Y);
      ctx.lineTo(gx, WELL_Y + WELL_H);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      const gy = WELL_Y + r * CELL + 0.5;
      ctx.beginPath();
      ctx.moveTo(WELL_X, gy);
      ctx.lineTo(WELL_X + WELL_W, gy);
      ctx.stroke();
    }

    // Garis batas bahaya (baris ke-4)
    const dangerY = WELL_Y + 4 * CELL;
    ctx.save();
    ctx.strokeStyle = dangerActive
      ? 'rgba(251, 113, 133, ' + (0.45 + 0.35 * Math.sin(t * 7)) + ')'
      : 'rgba(251, 113, 133, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(WELL_X + 2, dangerY);
    ctx.lineTo(WELL_X + WELL_W - 2, dangerY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Peringatan gelombang sampah akan naik (< 2.6 detik)
    const lv = getLevelDef();
    if (lv.riseInterval > 0 && riseTimer > 0 && riseTimer < 2.6 && shell && shell.state === 'playing') {
      const warnAlpha = 0.14 + 0.16 * (0.5 + 0.5 * Math.sin(t * 14));
      ctx.fillStyle = 'rgba(251, 113, 133, ' + warnAlpha + ')';
      ctx.fillRect(WELL_X, WELL_Y + WELL_H - CELL, WELL_W, CELL);
    }

    // Sinar Hard Drop di belakang balok
    for (const beam of dropBeams) {
      const a = (1 - beam.life / beam.maxLife) * 0.26;
      const bgGrad = ctx.createLinearGradient(beam.x, beam.y, beam.x, beam.y + beam.h);
      bgGrad.addColorStop(0, 'rgba(125, 211, 252, 0)');
      bgGrad.addColorStop(1, 'rgba(125, 211, 252, ' + a + ')');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(beam.x, beam.y, beam.w, beam.h);
    }

    // Gambar sel terkunci di sumur
    if (skin) {
      const flashMap = new Map();
      for (const fl of lockFlashes) {
        flashMap.set(fl.r + ',' + fl.c, 1 - fl.life / fl.maxLife);
      }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = board[r][c];
          if (!cell) continue;
          const fl = flashMap.get(r + ',' + c) || 0;
          skin.drawCell(ctx, WELL_X + c * CELL, WELL_Y + r * CELL, CELL, cell, t, {
            locked: true,
            row: r,
            col: c,
            flash: fl * 0.65,
          });
        }
      }

      // Gambar Ghost Piece & Balok Aktif
      if (active && clearingRows.length === 0) {
        const gy = computeGhostY(active);
        const ghostCells = pieceCells(active.type, active.x, gy, active.rot);
        for (const [cx, cy] of ghostCells) {
          if (cy >= 0 && cy < ROWS) {
            skin.drawCell(ctx, WELL_X + cx * CELL, WELL_Y + cy * CELL, CELL, active.type, t, {
              ghost: true,
              row: cy,
              col: cx,
            });
          }
        }

        const activeCells = pieceCells(active.type, active.x, active.y, active.rot);
        const lockPulse = isGrounded ? Math.min(0.45, (lockTimer / getDiffDef().lockDelay) * 0.45) : 0;
        for (const [cx, cy] of activeCells) {
          if (cy >= 0 && cy < ROWS) {
            skin.drawCell(ctx, WELL_X + cx * CELL, WELL_Y + cy * CELL, CELL, active.type, t, {
              active: true,
              row: cy,
              col: cx,
              flash: lockPulse,
            });
          }
        }
      }

      // Sapuan sinar pada baris yang sedang pecah
      if (clearingRows.length > 0) {
        const progress = 1 - Math.max(0, clearTimer) / CLEAR_DURATION;
        for (const r of clearingRows) {
          skin.drawClearSweep(ctx, WELL_X, WELL_Y + r * CELL, WELL_W, CELL, progress, t);
        }
      }

      // Partikel percikan
      for (const p of sparks) {
        skin.drawSpark(ctx, p);
      }
    }

    // Popups teks melayang (KOMBO / QUAD / PERMATA / BOM SAPU)
    for (const pop of popups) {
      const alpha = Math.max(0, 1 - pop.life / pop.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 ' + Math.round(14 * pop.scale) + 'px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#070b16';
      ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore(); // selesai transform getaran sumur

    /* ---------- Panel Samping Kanan ---------- */
    // 1. Kartu Simpan (Hold)
    drawPanelCard(ctx, HOLD_BOX, 'SIMPAN (C)', th.accent);
    if (holdType && skin) {
      drawMiniPiece(ctx, skin, holdType, HOLD_BOX.x + HOLD_BOX.w / 2, HOLD_BOX.y + 58, 17, t, holdUsed);
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Kosong', HOLD_BOX.x + HOLD_BOX.w / 2, HOLD_BOX.y + 58);
    }

    // 2. Kartu Berikutnya (3 Balok)
    drawPanelCard(ctx, NEXT_BOX, 'BERIKUTNYA', th.accent);
    if (skin) {
      for (let i = 0; i < 3; i++) {
        const pieceType = nextQueue[i];
        if (!pieceType) continue;
        const slotY = NEXT_BOX.y + 56 + i * 68;
        if (i > 0) {
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(NEXT_BOX.x + 14, slotY - 34);
          ctx.lineTo(NEXT_BOX.x + NEXT_BOX.w - 14, slotY - 34);
          ctx.stroke();
        }
        drawMiniPiece(ctx, skin, pieceType, NEXT_BOX.x + NEXT_BOX.w / 2, slotY, i === 0 ? 18 : 15, t, false);
      }
    }

    // 3. Kartu Progres Misi
    const modeLabel = lv.mode === 'gems' ? 'GALI PERMATA' : lv.mode === 'bombs' ? 'PICU BOM EMAS' : 'BERSIHKAN GARIS';
    drawPanelCard(ctx, GOAL_BOX, modeLabel, '#5eead4');

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(Math.min(goalProgress, lv.target) + ' / ' + lv.target, GOAL_BOX.x + 12, GOAL_BOX.y + 28);

    // Bilah progres misi
    const barX = GOAL_BOX.x + 12;
    const barY = GOAL_BOX.y + 58;
    const barW = GOAL_BOX.w - 24;
    const barH = 10;
    const ratio = Math.max(0, Math.min(1, goalProgress / Math.max(1, lv.target)));
    roundedRect(ctx, barX, barY, barW, barH, 5);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fill();
    if (ratio > 0) {
      roundedRect(ctx, barX, barY, Math.max(8, barW * ratio), barH, 5);
      const pg = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      pg.addColorStop(0, '#38bdf8');
      pg.addColorStop(1, '#34d399');
      ctx.fillStyle = pg;
      ctx.fill();
    }

    // Info gelombang sampah atau level nama pendek di bawah bilah
    ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (lv.riseInterval > 0) {
      const secs = Math.max(0, Math.ceil(riseTimer));
      ctx.fillStyle = riseTimer < 3 ? '#fb7185' : '#cbd5e1';
      ctx.fillText('Sampah naik: ' + secs + ' dtk', GOAL_BOX.x + 12, GOAL_BOX.y + 76);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Baris: ' + linesCleared + ' · ' + getDiffDef().label, GOAL_BOX.x + 12, GOAL_BOX.y + 76);
    }

    // 4. Kartu Kombo & Status Hiper-Kombo Fever
    drawPanelCard(ctx, COMBO_BOX, feverActive ? 'HIPER-KOMBO FEVER' : 'KOMBO & BONUS', feverActive ? '#fde047' : '#fbbf24');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (feverActive) {
      ctx.fillStyle = '#fde047';
      ctx.font = '800 15px system-ui, -apple-system, sans-serif';
      ctx.fillText('FEVER ×1.5 · ' + Math.ceil(feverTimer) + 'd', COMBO_BOX.x + 12, COMBO_BOX.y + 27);
      const fBarX = COMBO_BOX.x + 12;
      const fBarY = COMBO_BOX.y + 49;
      const fBarW = COMBO_BOX.w - 24;
      roundedRect(ctx, fBarX, fBarY, fBarW, 6, 3);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();
      roundedRect(ctx, fBarX, fBarY, Math.max(6, fBarW * Math.min(1, feverTimer / 14)), 6, 3);
      ctx.fillStyle = '#67e8f9';
      ctx.fill();
    } else if (combo >= 1) {
      ctx.fillStyle = '#5eead4';
      ctx.font = '800 17px system-ui, -apple-system, sans-serif';
      ctx.fillText('KOMBO ×' + (combo + 1), COMBO_BOX.x + 12, COMBO_BOX.y + 29);
    } else if (b2b) {
      ctx.fillStyle = '#fde047';
      ctx.font = '800 15px system-ui, -apple-system, sans-serif';
      ctx.fillText('B2B SIAP ×1.5', COMBO_BOX.x + 12, COMBO_BOX.y + 30);
    } else {
      const babak = Math.floor(currentLevelIdx / 10) + 1;
      ctx.fillStyle = lv.boss ? '#fde047' : '#cbd5e1';
      ctx.font = '700 12.5px system-ui, -apple-system, sans-serif';
      const label = lv.boss ? '★ BOSS B' + babak + ' · ' + lv.name.slice(0, 10) : 'B' + babak + ' Lv' + (currentLevelIdx + 1) + ' · ' + lv.name.slice(0, 10);
      ctx.fillText(label, COMBO_BOX.x + 12, COMBO_BOX.y + 31);
    }

    /* ---------- Baris 5 Tombol Sentuh Taktil di Bawah Sumur ---------- */
    for (const btn of TOUCH_BUTTONS) {
      const pressed = activeTouchBtn === btn.id;
      roundedRect(ctx, btn.x, btn.y + (pressed ? 2 : 0), btn.w, btn.h - (pressed ? 2 : 0), 12);
      const bGrad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
      if (pressed) {
        bGrad.addColorStop(0, '#0284c7');
        bGrad.addColorStop(1, '#1d4ed8');
      } else if (btn.id === 'drop') {
        bGrad.addColorStop(0, '#1e3a5f');
        bGrad.addColorStop(1, '#132544');
      } else {
        bGrad.addColorStop(0, '#1a243d');
        bGrad.addColorStop(1, '#11182c');
      }
      ctx.fillStyle = bGrad;
      ctx.fill();

      ctx.strokeStyle = pressed ? '#67e8f9' : btn.id === 'drop' ? 'rgba(56, 189, 248, 0.65)' : 'rgba(125, 211, 252, 0.34)';
      ctx.lineWidth = pressed ? 2 : 1.3;
      ctx.stroke();

      // Kilau tepi atas tombol akrilik
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(btn.x + 8, btn.y + 3 + (pressed ? 2 : 0), btn.w - 16, 3);

      // Ikon besar
      ctx.fillStyle = pressed ? '#ffffff' : btn.id === 'drop' ? '#7dd3fc' : '#e2efff';
      ctx.font = '700 24px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(btn.icon, btn.x + btn.w / 2, btn.y + 34 + (pressed ? 2 : 0));

      // Label teks kecil rapi
      ctx.fillStyle = pressed ? '#e0f2fe' : '#94a3b8';
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + 66 + (pressed ? 2 : 0));
    }

    ctx.restore();
  }

  function checkDangerPresent() {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r] && board[r][c] !== null) return true;
      }
    }
    return false;
  }

  /* ---------- Input Keyboard & Pointer/Sentuh ---------- */
  function hitRect(pt, rect) {
    return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
  }

  function handleKey(code, info) {
    if (!shell || shell.state !== 'playing') return false;
    const isRepeat = Boolean(info && info.repeat);

    if (code === 'ArrowLeft' || code === 'KeyA') {
      if (!isRepeat) {
        tryMove(-1, 0, false);
        moveDir = -1;
        dasTimer = 0;
        arrTimer = 0;
      }
      return true;
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      if (!isRepeat) {
        tryMove(1, 0, false);
        moveDir = 1;
        dasTimer = 0;
        arrTimer = 0;
      }
      return true;
    }
    if (code === 'ArrowDown' || code === 'KeyS') {
      if (!isRepeat && tryMove(0, 1, true)) {
        score += Math.round(1 * getDiffDef().scoreMult);
        updateHud();
      }
      return true;
    }
    if (code === 'ArrowUp' || code === 'KeyX' || code === 'KeyW') {
      if (!isRepeat) tryRotate(1);
      return true;
    }
    if (code === 'KeyZ') {
      if (!isRepeat) tryRotate(-1);
      return true;
    }
    if (code === 'Space') {
      if (!isRepeat) hardDrop();
      return true;
    }
    if (code === 'KeyC' || code === 'ShiftLeft' || code === 'ShiftRight') {
      if (!isRepeat) tryHold();
      return true;
    }
    return false;
  }

  function attachPointerControls(canvas) {
    canvas.style.touchAction = 'none';

    canvas.addEventListener('pointerdown', (event) => {
      if (!shell || shell.state !== 'playing') return;
      const pt = view.toLogical(event);

      // 1. Cek 5 tombol bawah kanvas
      for (const btn of TOUCH_BUTTONS) {
        if (hitRect(pt, btn)) {
          activeTouchBtn = btn.id;
          if (canvas.setPointerCapture && event.pointerId !== undefined) {
            try { canvas.setPointerCapture(event.pointerId); } catch (e) { /* abaikan */ }
          }
          if (btn.id === 'left') {
            touchDir = -1;
            tryMove(-1, 0, false);
            moveDir = -1;
            dasTimer = 0;
            arrTimer = 0;
          } else if (btn.id === 'right') {
            touchDir = 1;
            tryMove(1, 0, false);
            moveDir = 1;
            dasTimer = 0;
            arrTimer = 0;
          } else if (btn.id === 'rot') {
            tryRotate(1);
          } else if (btn.id === 'drop') {
            hardDrop();
          } else if (btn.id === 'hold') {
            tryHold();
          }
          return;
        }
      }

      // 2. Ketuk kotak Simpan (Hold) di panel kanan
      if (hitRect(pt, HOLD_BOX)) {
        tryHold();
        return;
      }

      // 3. Gestur usap / ketuk di area sumur
      if (pt.x >= WELL_X && pt.x <= WELL_X + WELL_W && pt.y >= WELL_Y && pt.y <= WELL_Y + WELL_H) {
        wellGesture = {
          id: event.pointerId,
          startX: pt.x,
          startY: pt.y,
          lastStepX: pt.x,
          moved: false,
          dropped: false,
        };
        if (canvas.setPointerCapture && event.pointerId !== undefined) {
          try { canvas.setPointerCapture(event.pointerId); } catch (e) { /* abaikan */ }
        }
      }
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!wellGesture || !shell || shell.state !== 'playing') return;
      if (wellGesture.id !== undefined && event.pointerId !== undefined && event.pointerId !== wellGesture.id) return;
      if (wellGesture.dropped) return;

      const pt = view.toLogical(event);
      const dxStep = pt.x - wellGesture.lastStepX;
      const totalDy = pt.y - wellGesture.startY;
      const totalDx = pt.x - wellGesture.startX;

      // Usap bawah dominan → Hard Drop
      if (totalDy > 44 && Math.abs(totalDy) > Math.abs(totalDx) * 1.35) {
        wellGesture.moved = true;
        wellGesture.dropped = true;
        hardDrop();
        return;
      }

      // Geser kiri/kanan tiap 24px
      const STEP_PX = 24;
      while (Math.abs(pt.x - wellGesture.lastStepX) >= STEP_PX) {
        const dir = pt.x > wellGesture.lastStepX ? 1 : -1;
        wellGesture.lastStepX += dir * STEP_PX;
        wellGesture.moved = true;
        tryMove(dir, 0, false);
      }
      void dxStep;
    });

    function clearPointer(event) {
      if (activeTouchBtn) {
        if (activeTouchBtn === 'left' || activeTouchBtn === 'right') {
          touchDir = 0;
        }
        activeTouchBtn = null;
      }
      if (wellGesture) {
        const g = wellGesture;
        wellGesture = null;
        if (!g.moved && !g.dropped && shell && shell.state === 'playing') {
          const pt = event && event.clientX !== undefined ? view.toLogical(event) : { x: g.startX, y: g.startY };
          const dist = Math.hypot(pt.x - g.startX, pt.y - g.startY);
          if (dist < 18) tryRotate(1);
        }
      }
    }

    canvas.addEventListener('pointerup', clearPointer);
    canvas.addEventListener('pointercancel', clearPointer);
  }

  /* ---------- Mount ke SUPIS Shell ---------- */
  shell = Supis.mount({
    id: 'jatuh-warna',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'goal', label: 'Misi', value: '0/6' },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Jatuh Warna',
      text: 'Susun balok warna, nyalakan Hiper-Kombo Fever, gali permata dalam, dan taklukkan 50 misi studio akrilik.',
      primary: 'Mulai',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Gravitasi Kilat' },
        ],
      },
    ],
    campaign: LEVELS,
    onReady() {
      loadLevel(shell.level, shell.options.diff);
      render(animTime);
    },
    onStart(info) {
      const lv = (info && info.level) || shell.level || 1;
      const diff = (info && info.options && info.options.diff) || shell.options.diff || 'normal';
      loadLevel(lv, diff);
      spawnPiece(null);
      render(animTime);
    },
    onPause() {
      touchDir = 0;
      activeTouchBtn = null;
      wellGesture = null;
    },
    onResume() {
      touchDir = 0;
      activeTouchBtn = null;
    },
  });

  view = Supis.canvas(shell.stage, W, H, 'Arena Jatuh Warna');
  attachPointerControls(view.canvas);
  shell.onKey(handleKey);
  shell.loop(update, render);
  /* ---------- AI ---------- */

  // Semua tempat jatuh balok ini dinilai dengan rumus tetris yang umum: rendah, rata, dan tanpa lubang.
  const brain = { bag: null, piece: null, goal: null, wait: 0, tries: 0 };

  function judgeWell(type, x, rot, level, isStacker) {
    if (!canPlace(type, x, 0, rot)) return null;
    const cells = pieceCells(type, x, computeGhostY({ type, x, y: 0, rot }), rot);
    const rowsBefore = board.map((row) => row.slice());
    for (const [cx, cy] of cells) rowsBefore[cy][cx] = type;
    let value = -4.5 * (ROWS - cells.reduce((sum, cell) => sum + cell[1], 0) / 4);
    const full = rowsBefore.filter((row) => row.every(Boolean));
    const treasure = getLevelDef().mode === 'gems' ? 'M' : 'B';
    for (const row of full) value += 3.4 + 25 * row.filter((cell) => cell === treasure).length;
    const rows = rowsBefore.filter((row) => !row.every(Boolean));
    const top = rows.findIndex((row) => row.some(Boolean));
    for (let r = Math.max(0, top); top >= 0 && r < rows.length; r++) {
      for (let c = 0; c <= COLS; c++) {
        if (Boolean(rows[r][c - 1] || c === 0) !== Boolean(rows[r][c] || c === COLS)) value -= 3.2;
      }
    }
    for (let c = 0; c < COLS; c++) {
      let covered = false;
      let well = 0;
      for (let r = 0; r < rows.length; r++) {
        const isFull = Boolean(rows[r][c]);
        if (!isFull && covered) value -= rows[r - 1][c] ? 17 : 8; // lubang
        covered = covered || isFull;
        const isWell = !covered && (c === 0 || rows[r][c - 1]) && (c === COLS - 1 || rows[r][c + 1]);
        well = isWell ? well + 1 : 0;
        if (!isStacker || c < COLS - 1) value -= 3.4 * well;
      }
    }
    // Selama masih rendah, menunggu beberapa garis sekaligus nilainya lebih besar.
    if (full.length === 1 && !full[0].some((cell) => 'GMB'.includes(cell)) && ROWS - top < 11) value -= { easy: 0, medium: 12, hard: isStacker ? 30 : 16 }[level];
    // Jago menyisakan kolom kanan untuk QUAD selama tumpukannya masih rendah.
    if (isStacker && full.length < 4 && ROWS - top < 11 && cells.some((cell) => cell[0] === COLS - 1)) value -= 45;
    if (isStacker && full.length === 4) value += 80;
    return value;
  }

  function bestLanding(type, ai) {
    const isStacker = ai.level === 'hard' && getLevelDef().mode === 'lines' && !getLevelDef().riseInterval;
    let best = { value: -Infinity, x: active.x, rot: 0 };
    for (let rot = 0; rot < (type === 'O' ? 1 : 4); rot++) {
      for (let x = -2; x < COLS; x++) {
        const value = judgeWell(type, x, rot, ai.level, isStacker);
        if (value === null) continue;
        const felt = value + (ai.rand() - 0.5) * (1 - ai.skill) * 60;
        if (felt > best.value) best = { value: felt, x, rot };
      }
    }
    return best;
  }

  shell.bot((dt, ai) => {
    if (brain.bag !== bag) Object.assign(brain, { bag, piece: null });
    if (!active || clearingRows.length) return;
    if (brain.piece !== active) ai.hold('ArrowDown', false);
    if (brain.piece !== active) Object.assign(brain, { piece: active, goal: null, tries: 0, wait: (0.4 + 6 * (1 - ai.skill) ** 2) * (0.6 + 0.8 * ai.rand()) });
    brain.wait -= dt;
    if (brain.wait > 0) return;
    brain.wait = 0.34 - 0.27 * ai.skill;
    if (!brain.goal) {
      brain.goal = bestLanding(active.type, ai);
      if (ai.level === 'easy' || holdUsed) return;
      if (bestLanding(holdType || nextQueue[0], ai).value > brain.goal.value + 8) ai.press('KeyC');
      return;
    }
    const { x, rot } = brain.goal;
    if (brain.tries++ > 14) ai.press('Space');
    else if (active.rot !== rot) ai.press(((rot - active.rot) & 3) === 3 ? 'KeyZ' : 'ArrowUp');
    else if (active.x !== x) ai.press(active.x < x ? 'ArrowRight' : 'ArrowLeft');
    else if (ai.level === 'easy') ai.hold('ArrowDown', true); // Santai menurunkannya biasa saja
    else ai.press('Space');
  });

  shell.ready();
})();
