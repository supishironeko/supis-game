/* Labirin Cahaya • Modern Cyber-Garden Maze Chaser
   (50 Level dalam 5 Babak + 5 Boss, Demam Neon / Light Rush Fever, 3 Kesulitan, 4 AI Penjaga). */
(function () {
  'use strict';

  const Supis = window.Supis;
  const TAU = Math.PI * 2;

  /* ---------- Suara Web Audio Kustom ---------- */
  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'labirin-dot': [
        ['sine', 660, 740, 0.045, 0.16, 0],
        ['triangle', 990, 1080, 0.04, 0.09, 0.015],
      ],
      'labirin-super': [
        ['triangle', 523, 784, 0.12, 0.22, 0],
        ['sine', 784, 1175, 0.16, 0.2, 0.07],
        ['triangle', 1047, 1568, 0.22, 0.16, 0.14],
      ],
      'labirin-eat': [
        ['square', 440, 880, 0.08, 0.13, 0],
        ['triangle', 660, 1320, 0.14, 0.22, 0.05],
        ['sine', 1320, 1760, 0.14, 0.15, 0.1],
      ],
      'labirin-dash': [
        ['noise', 1800, 4200, 0.14, 0.24, 0],
        ['triangle', 320, 960, 0.16, 0.2, 0],
        ['sine', 880, 1320, 0.12, 0.12, 0.05],
      ],
      'labirin-warp': [
        ['sine', 340, 1240, 0.16, 0.2, 0],
        ['triangle', 980, 440, 0.14, 0.15, 0.06],
      ],
      'labirin-hurt': [
        ['sawtooth', 420, 110, 0.26, 0.18, 0],
        ['noise', 1100, 220, 0.2, 0.3, 0],
        ['triangle', 220, 90, 0.24, 0.24, 0.06],
      ],
      'labirin-relic': [
        ['triangle', 880, 880, 0.08, 0.18, 0],
        ['triangle', 1175, 1175, 0.09, 0.18, 0.07],
        ['sine', 1568, 1976, 0.24, 0.2, 0.14],
      ],
      'labirin-fever': [
        ['triangle', 587, 880, 0.09, 0.2, 0],
        ['sine', 880, 1175, 0.11, 0.18, 0.04],
        ['sine', 1175, 1760, 0.18, 0.18, 0.09],
      ],
    });
  }

  /* ---------- Konstanta Arena & Grid ---------- */
  const W = 480;
  const H = 680;
  const COLS = 15;
  const ROWS = 17;
  const CELL = 30;
  const MAP_X = 15;
  const MAP_Y = 38;
  const PLAYER_BASE_SPEED = 5.6;
  const DASH_DURATION = 0.45;
  const BOOST_DURATION = 0.85;
  const RUSH_WINDOW = 1.55;
  const RUSH_FEVER_THRESHOLD = 8;

  const DIRS = {
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 },
  };
  const DIR_LIST = [DIRS.up, DIRS.left, DIRS.down, DIRS.right];

  const DIFFS = {
    easy: {
      label: 'Santai',
      lives: 4,
      ghostMult: 0.82,
      superTime: 8.0,
      scoreMult: 1.0,
      dashCooldown: 4.5,
    },
    normal: {
      label: 'Normal',
      lives: 3,
      ghostMult: 1.0,
      superTime: 6.5,
      scoreMult: 1.0,
      dashCooldown: 5.0,
    },
    hard: {
      label: 'Hantu Kilat',
      lives: 2,
      ghostMult: 1.15,
      superTime: 5.2,
      scoreMult: 1.35,
      dashCooldown: 5.0,
    },
  };

  /* Kepribadian 4 Penjaga Hantu Geometris */
  const GHOST_ROLES = [
    { role: 'chaser', name: 'Pengejar', color: '#ff4d6d', accent: '#ff9eb0', shape: 'dome', corner: { c: 13, r: 1 } },
    { role: 'ambusher', name: 'Penyergap', color: '#e056fd', accent: '#f3a6ff', shape: 'diamond', corner: { c: 1, r: 1 } },
    { role: 'patroller', name: 'Peronda', color: '#00d2ff', accent: '#99f0ff', shape: 'hex', corner: { c: 13, r: 15 } },
    { role: 'guardian', name: 'Penjaga Relik', color: '#ff9f1c', accent: '#ffd699', shape: 'oct', corner: { c: 1, r: 15 } },
  ];

  /* Hitbox tombol kontrol sentuh di bagian bawah kanvas (y = 552..674) */
  const DPAD = {
    up: { x: 88, y: 558, w: 54, h: 36, dir: 'up', label: '▲' },
    down: { x: 88, y: 632, w: 54, h: 36, dir: 'down', label: '▼' },
    left: { x: 26, y: 594, w: 56, h: 40, dir: 'left', label: '◀' },
    right: { x: 148, y: 594, w: 56, h: 40, dir: 'right', label: '▶' },
  };
  const DASH_BTN = { cx: 406, cy: 614, r: 48 };

  /* ---------- 50 Labirin Buatan Tangan (15 kolom x 17 baris) dalam 5 Babak ----------
     Simbol:
       # = dinding neon
       . = butir cahaya
       o = Lentera Super
       P = awal pemain
       G = awal penjaga (ruang terbuka)
       W = Terowongan Warp tepi kiri/kanan
       > < ^ v = Bantalan Kilat berpanah
       L = Gerbang Laser berkedip
       R = Titik muncul Relik Bonus (menyimpan butir di awal)
       (spasi) = lantai terbuka kosong */
  const LEVELS = [
    /* ================= BABAK 1 (Lv 1–10): TAMAN PERINTIS & GERBANG WARP ================= */
    {
      name: 'Taman Kunang-Kunang',
      goal: 'Kumpulkan seluruh butir cahaya dan kenali ritme dua penjaga taman.',
      act: 1, ghosts: 2, ghostSpeed: 3.35,
      theme: { wall: '#2ef2b8', accent: '#ffd666', bg1: '#071222', bg2: '#0d1f36' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.###..#..###.#',
        '#.............#',
        '#.###.#.#.###.#',
        '#.....#.#.....#',
        '###.#.....#.###',
        '#...#..G..#...#',
        '#.#... G ...#.#',
        '#...#.....#...#',
        '###.#.###.#.###',
        '#.....#.#.....#',
        '#.###.#.#.###.#',
        '#......P......#',
        '#.###..#..###.#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Pelataran Lentera',
      goal: 'Manfaatkan Lentera Super di empat sudut untuk membalikkan perburuan.',
      act: 1, ghosts: 2, ghostSpeed: 3.55,
      theme: { wall: '#32f2c8', accent: '#ffe07a', bg1: '#071324', bg2: '#0e223b' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.#.#.##.#',
        '#......#......#',
        '#.##.#####.##.#',
        '#....#...#....#',
        '####.#.#.#.####',
        '#......G......#',
        '#.##.# G #.##.#',
        '#....#...#....#',
        '####.#.#.#.####',
        '#......#......#',
        '#.##.#####.##.#',
        '#......P......#',
        '#.##.#.#.#.##.#',
        '#o...#...#...o#',
        '###############',
      ],
    },
    {
      name: 'Lorong Bambu Neon',
      goal: 'Gunakan belokan cepat dan Demam Neon tanpa jeda di lorong panjang.',
      act: 1, ghosts: 3, ghostSpeed: 3.65,
      theme: { wall: '#2ee8a5', accent: '#ffd15c', bg1: '#061420', bg2: '#0c2638' },
      map: [
        '###############',
        '#o...........o#',
        '#.#.#######.#.#',
        '#.#....#....#.#',
        '#.#.##.#.##.#.#',
        '#......#......#',
        '#.####...####.#',
        '#.#...GGG...#.#',
        '#.#.#.....#.#.#',
        '#.....###.....#',
        '#.###.....###.#',
        '#.#...###...#.#',
        '#.#.#.....#.#.#',
        '#......P......#',
        '#.#.#######.#.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Kolam Cermin Malam',
      goal: 'Tiga penjaga mulai berpatroli; jaga jarak saat melewati tengah kolam.',
      act: 1, ghosts: 3, ghostSpeed: 3.8,
      theme: { wall: '#38e8d8', accent: '#ffd666', bg1: '#071426', bg2: '#0d2540' },
      map: [
        '###############',
        '#o....###....o#',
        '#.###.###.###.#',
        '#.#.........#.#',
        '#.#.##.#.##.#.#',
        '#...#..#..#...#',
        '###.#.....#.###',
        '#....#GGG#....#',
        '#.##.......##.#',
        '#....#####....#',
        '###.#.....#.###',
        '#...#.##.#....#',
        '#.###....###..#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Taman Seribu Kelopak',
      goal: 'Kuasai jalur memutar dan habiskan butir cahaya di taman simetris.',
      act: 1, ghosts: 3, ghostSpeed: 3.9,
      theme: { wall: '#46f5c2', accent: '#ffcf5c', bg1: '#071321', bg2: '#10243d' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.#.#.##.#',
        '#.#.........#.#',
        '#...###.###...#',
        '#.#....#....#.#',
        '#..###...###..#',
        '#.#...GGG...#.#',
        '#.#.##...##.#.#',
        '#.#.........#.#',
        '#..###.#.###..#',
        '#.#....#....#.#',
        '#...###.###...#',
        '#.#....P....#.#',
        '#.##.#.#.#.##.#',
        '#o...#...#...o#',
        '###############',
      ],
    },
    {
      name: 'Gerbang Terowongan',
      goal: 'Seberangi Terowongan Warp kiri-kanan untuk mengecoh pengejaran.',
      act: 1, ghosts: 3, ghostSpeed: 3.95,
      theme: { wall: '#2ce6cc', accent: '#62d4ff', bg1: '#061226', bg2: '#0d2142' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.###..#..###.#',
        '#.#.........#.#',
        '#.#.###.###.#.#',
        '#.............#',
        '###.###.###.###',
        'W.....GGG.....W',
        '###.###.###.###',
        '#.............#',
        '#.#.###.###.#.#',
        '#.#....#....#.#',
        '#.###..#..###.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Lintasan Angin Kilat',
      goal: 'Injak Bantalan Kilat berpanah untuk melesat mendahului penjaga.',
      act: 1, ghosts: 3, ghostSpeed: 4.05,
      theme: { wall: '#30f0b4', accent: '#75e8ff', bg1: '#071324', bg2: '#0e2640' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.##.#.#.#.##.#',
        '#.............#',
        '#.^.#.###.#.^.#',
        '#...#..#..#...#',
        '###.#.....#.###',
        'W.....GGG.....W',
        '###.#.....#.###',
        '#...#..#..#...#',
        '#.v.#.###.#.v.#',
        '#.............#',
        '#.##.#####.##.#',
        '#......P......#',
        '#.###..#..###.#',
        '#o...>....<..o#',
        '###############',
      ],
    },
    {
      name: 'Jembatan Cahaya Ganda',
      goal: 'Padukan Terowongan Warp dan Bantalan Kilat di dua jalur sejajar.',
      act: 1, ghosts: 3, ghostSpeed: 4.1,
      theme: { wall: '#3df2c4', accent: '#ffd666', bg1: '#061222', bg2: '#0e2444' },
      map: [
        '###############',
        '#o...........o#',
        '#.###.###.###.#',
        '#.............#',
        'W..>..###..<..W',
        '###.#..#..#.###',
        '#...#.....#...#',
        '#.#...GGG...#.#',
        '#...#.###.#...#',
        '###.#.....#.###',
        'W..>..###..<..W',
        '#.............#',
        '#.###.#.#.###.#',
        '#.....#P#.....#',
        '#.##.......##.#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Serambi Pijar',
      goal: 'Susuri sayap kiri dan kanan dengan lonjakan kecepatan terukur.',
      act: 1, ghosts: 3, ghostSpeed: 4.18,
      theme: { wall: '#2ce8b5', accent: '#80e5ff', bg1: '#061326', bg2: '#102646' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.#.#.##.#',
        '#.^....#....^.#',
        '#.#.#######.#.#',
        '#.#.........#.#',
        '###.#.###.#.###',
        'W.....GGG.....W',
        '###.#.....#.###',
        '#.#.#.###.#.#.#',
        '#.#.........#.#',
        '#.v.#######.v.#',
        '#......#......#',
        '#.##...P...##.#',
        '#....#####....#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Alun-Alun Kilau',
      goal: 'UJIAN BABAK 1: Empat penjaga dan Raja Pengejar menghadang di alun-alun warp ganda!',
      act: 1, boss: true, ghosts: 4, ghostSpeed: 4.2,
      theme: { wall: '#42f5cc', accent: '#ffd666', bg1: '#071428', bg2: '#12284a' },
      map: [
        '###############',
        '#o....#.#....o#',
        '#.###.#.#.###.#',
        '#......>......#',
        'W.#.#######.#.W',
        '#.#....#....#.#',
        '#...##...##...#',
        '#.#..GG.GG..#.#',
        '#...##...##...#',
        '#.#....#....#.#',
        'W.#.#######.#.W',
        '#......<......#',
        '#.###.#.#.###.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },

    /* ================= BABAK 2 (Lv 11–20): GERBANG LASER & RELIK ================= */
    {
      name: 'Pintu Laser Fajar',
      goal: 'Amati irama Gerbang Laser berkedip sebelum menerobos ruang tengah.',
      act: 2, ghosts: 4, ghostSpeed: 4.22, laserCycle: 5.4,
      theme: { wall: '#32ebb8', accent: '#ff9671', bg1: '#081224', bg2: '#14223d' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.###..#..###.#',
        '#.....#L#.....#',
        '#.###.#.#.###.#',
        '#.............#',
        '###.#.L.L.#.###',
        'W....GG.GG....W',
        '###.#.....#.###',
        '#.............#',
        '#.###.#.#.###.#',
        '#.....#L#.....#',
        '#.###..#..###.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Lorong Prisma Berdenyut',
      goal: 'Lintasi koridor laser bergantian sembari waspada terhadap penyergap.',
      act: 2, ghosts: 4, ghostSpeed: 4.26, laserCycle: 5.2,
      theme: { wall: '#3bf2cb', accent: '#ff8a65', bg1: '#081326', bg2: '#162442' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.##.#.#.#.##.#',
        '#.#....L....#.#',
        '#.#.#######.#.#',
        '#..L.......L..#',
        '###.#.###.#.###',
        'W....GG.GG....W',
        '###.#.....#.###',
        '#..L.......L..#',
        '#.#.#######.#.#',
        '#.#....#....#.#',
        '#.##.#.#.#.##.#',
        '#......P......#',
        '#.###..#..###.#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Taman Sinar Kembar',
      goal: 'Sinkronkan langkah dengan gerbang cahaya di sayap utara dan selatan.',
      act: 2, ghosts: 4, ghostSpeed: 4.3, laserCycle: 5.0,
      theme: { wall: '#35e8d0', accent: '#ffad5c', bg1: '#071225', bg2: '#132544' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.L.#.##.#',
        '#......#......#',
        'W.##.#####.##.W',
        '#....#...#....#',
        '#.##.#.#.#.##.#',
        '#.#..GG.GG..#.#',
        '#.##.......##.#',
        '#....#.#.#....#',
        'W.##.#####.##.W',
        '#......#......#',
        '#.##.#.L.#.##.#',
        '#......P......#',
        '#.###..#..###.#',
        '#o...>....<..o#',
        '###############',
      ],
    },
    {
      name: 'Benteng Garis Cahaya',
      goal: 'Empat penjaga berkoordinasi di balik gerbang laser dan bantalan kilat.',
      act: 2, ghosts: 4, ghostSpeed: 4.34, laserCycle: 4.9,
      theme: { wall: '#40f5be', accent: '#ff8577', bg1: '#071122', bg2: '#16213d' },
      map: [
        '###############',
        '#o...........o#',
        '#.###.#L#.###.#',
        '#.#....#....#.#',
        '#.#.##...##.#.#',
        '#.^..#.#.#..^.#',
        '###.L.....L.###',
        'W....GG.GG....W',
        '###.L.....L.###',
        '#.v..#.#.#..v.#',
        '#.#.##...##.#.#',
        '#.#....#....#.#',
        '#.###.#L#.###.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Menara Lentera Penjaga',
      goal: 'Terobos pertahanan laser berlapis dan buru penjaga saat rapuh.',
      act: 2, ghosts: 4, ghostSpeed: 4.38, laserCycle: 4.8,
      theme: { wall: '#33efc8', accent: '#ffd15c', bg1: '#061124', bg2: '#142645' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.###.#.#.###.#',
        '#..>..#L#..<..#',
        '#.#.###.###.#.#',
        '#.#.........#.#',
        '###.L.....L.###',
        'W....GG.GG....W',
        '###.#.###.#.###',
        '#.....#.#.....#',
        '#.###..L..###.#',
        '#.#....#....#.#',
        '#.#.#######.#.#',
        '#......P......#',
        '#.###..#..###.#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Ruang Relik Pertama',
      goal: 'Ambil Relik Bonus yang muncul di pusat labirin untuk poin emas!',
      act: 2, ghosts: 4, ghostSpeed: 4.4, laserCycle: 4.8,
      theme: { wall: '#46f7c2', accent: '#ffd666', bg1: '#071224', bg2: '#152544' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.###..#..###.#',
        '#.#....L....#.#',
        '#.#.#######.#.#',
        '#..>.......<..#',
        '###.#.###.#.###',
        'W...#GG.GG#...W',
        '###.#..R..#.###',
        '#...#.....#...#',
        '#.#.#######.#.#',
        '#.#....L....#.#',
        '#.###..#..###.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Taman Kristal Berlapis',
      goal: 'Raih Relik Bonus di tengah kepungan laser dan terowongan warp.',
      act: 2, ghosts: 4, ghostSpeed: 4.44, laserCycle: 4.7,
      theme: { wall: '#3cf2da', accent: '#ffe07a', bg1: '#071326', bg2: '#16284a' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.#.#.##.#',
        '#.............#',
        'W.#.###L###.#.W',
        '#.#.#.....#.#.#',
        '#...#.###.#...#',
        '#.#..GG.GG..#.#',
        '#...#..R..#...#',
        '#.#.#.#.#.#.#.#',
        'W.#.###L###.#.W',
        '#.............#',
        '#.##.#.#.#.##.#',
        '#..>...P...<..#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Istana Bayangan Neon',
      goal: 'Padukan Lompat Kilat dan Lentera Super di labirin tiga lapis.',
      act: 2, ghosts: 4, ghostSpeed: 4.4, laserCycle: 4.6,
      theme: { wall: '#36ebb4', accent: '#ffcf5c', bg1: '#061020', bg2: '#162342' },
      map: [
        '###############',
        '#o...........o#',
        '#.#.#######.#.#',
        '#.#....L....#.#',
        '#.#.#.###.#.#.#',
        '#.^.#..#..#.^.#',
        '###.L.....L.###',
        'W....GG.GG....W',
        '###.#..R..#.###',
        '#.v.#.....#.v.#',
        '#.#.#.###.#.#.#',
        '#.#....L....#.#',
        '#.#.#######.#.#',
        '#......P......#',
        '#.###..#..###.#',
        '#o...>....<..o#',
        '###############',
      ],
    },
    {
      name: 'Koridor Penjaga Abadi',
      goal: 'Empat penjaga agresif mengawal relik; atur waktu di tiap gerbang.',
      act: 2, ghosts: 4, ghostSpeed: 4.44, laserCycle: 4.5,
      theme: { wall: '#42f5cc', accent: '#ff9666', bg1: '#071124', bg2: '#182446' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.##.#.#.#.##.#',
        '#....#...#....#',
        'W.##.#.L.#.##.W',
        '#...#.....#...#',
        '#.###.###.###.#',
        '#.#..GG.GG..#.#',
        '#.#....R....#.#',
        '#.###.###.###.#',
        'W...#.....#...W',
        '#.##.#.L.#.##.#',
        '#......#......#',
        '#.##...P...##.#',
        '#.#..#####..#.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Kuil Cahaya Abadi',
      goal: 'UJIAN BABAK 2: Taklukkan Kuil Cahaya dan rebut relik dari Raja Penjaga!',
      act: 2, boss: true, ghosts: 4, ghostSpeed: 4.32, laserCycle: 4.4,
      theme: { wall: '#4ff7c8', accent: '#ffe066', bg1: '#071226', bg2: '#192a4d' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.L.#.##.#',
        '#..>...#...<..#',
        'W.#.#######.#.W',
        '#.#....#....#.#',
        '#.L.###.###.L.#',
        '#.#..GG.GG..#.#',
        '#...#..R..#...#',
        '#.L.###.###.L.#',
        'W.#....#....#.W',
        '#.#.#######.#.#',
        '#..>...#...<..#',
        '#.##.#.P.#.##.#',
        '#......#......#',
        '#o...#...#...o#',
        '###############',
      ],
    },

    /* ================= BABAK 3 (Lv 21–30): TAMAN PRISMA WARP ================= */
    {
      name: 'Teras Prisma Biru',
      goal: 'Gunakan tiga koridor warp dan jaga Demam Neon 2× tetap menyala.',
      act: 3, ghosts: 4, ghostSpeed: 4.35, laserCycle: 5.0,
      theme: { wall: '#38e6ff', accent: '#ffd666', bg1: '#061128', bg2: '#0f244c' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.###..#..###.#',
        'W......L......W',
        '#.###.###.###.#',
        '#..>.......<..#',
        '###.#.###.#.###',
        'W....GG.GG....W',
        '###.#..R..#.###',
        '#..>.......<..#',
        '#.###.###.###.#',
        'W......L......W',
        '#.###..#..###.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Simpang Bintang Lima',
      goal: 'Susuri persimpangan bintang neon sambil melesat lewat bantalan kilat.',
      act: 3, ghosts: 4, ghostSpeed: 4.38, laserCycle: 4.9,
      theme: { wall: '#40f0ff', accent: '#ff96e6', bg1: '#081026', bg2: '#142048' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.#.#.##.#',
        '#..^.......^..#',
        '#.###.#L#.###.#',
        '#.#.........#.#',
        'W.#.##...##.#.W',
        '#....GG.GG....#',
        '###.#..R..#.###',
        '#.#...###...#.#',
        'W.#.##...##.#.W',
        '#.#.........#.#',
        '#.###.#L#.###.#',
        '#..v...P...v..#',
        '#.##.#.#.#.##.#',
        '#o...#...#...o#',
        '###############',
      ],
    },
    {
      name: 'Kanal Siber Kembar',
      goal: 'Manfaatkan kanal kilat paralel untuk mempercepat isi ulang Lompat Kilat.',
      act: 3, ghosts: 4, ghostSpeed: 4.4, laserCycle: 4.8,
      theme: { wall: '#2ce8ff', accent: '#78ffa8', bg1: '#061326', bg2: '#0f2948' },
      map: [
        '###############',
        '#o...........o#',
        '#.###.L.L.###.#',
        '#.#...>....<..#',
        '#.#.#######.#.#',
        'W...#.....#...W',
        '###.#.###.#.###',
        '#.#..GG.GG..#.#',
        '#...#..R..#...#',
        '###.#.###.#.###',
        'W...#.....#...W',
        '#.#.#######.#.#',
        '#..>...P...<..#',
        '#.###..#..###.#',
        '#.#....#....#.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Panggung Kunang Perak',
      goal: 'Tembus panggung tengah bercahaya perak tanpa memutus rantai butir.',
      act: 3, ghosts: 4, ghostSpeed: 4.42, laserCycle: 4.7,
      theme: { wall: '#66f0ff', accent: '#ffe07a', bg1: '#071224', bg2: '#162848' },
      map: [
        '###############',
        '#o....###....o#',
        '#.##..#.#..##.#',
        '#.#....L....#.#',
        'W.#.##...##.#.W',
        '#....#...#....#',
        '#.###.#.#.###.#',
        '#.#..GG.GG..#.#',
        '#......R......#',
        '#.###.#.#.###.#',
        '#..>.#...#.<..#',
        'W.#.##...##.#.W',
        '#.#....L....#.#',
        '#.##...P...##.#',
        '#.....###.....#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Menara Kaca Pelangi',
      goal: 'Pecahkan kepungan di menara kaca dengan lompatan warp bertingkat.',
      act: 3, ghosts: 4, ghostSpeed: 4.44, laserCycle: 4.7,
      theme: { wall: '#52f7da', accent: '#ff8cd8', bg1: '#091126', bg2: '#1a2048' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.###..#..###.#',
        '#.#..L...L..#.#',
        '#.#.###.###.#.#',
        'W.............W',
        '###.#.###.#.###',
        '#...#GG.GG#...#',
        '#.#....R....#.#',
        '###.#.###.#.###',
        'W.............W',
        '#.#.###.###.#.#',
        '#.#..L...L..#.#',
        '#.###..P..###.#',
        '#......#......#',
        '#o...>.#.<...o#',
        '###############',
      ],
    },
    {
      name: 'Taman Vortex Biru',
      goal: 'Putari pusaran koridor biru dan jebak penjaga dengan Lentera Super.',
      act: 3, ghosts: 4, ghostSpeed: 4.46, laserCycle: 4.6,
      theme: { wall: '#30d8ff', accent: '#ffd452', bg1: '#061124', bg2: '#102446' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.#.##.#.##.#.#',
        '#.^....L....^.#',
        '#.#.###.###.#.#',
        '#.#.........#.#',
        'W..##.###.##..W',
        '#.#..GG.GG..#.#',
        '#....#.R.#....#',
        'W..##.###.##..W',
        '#.#.........#.#',
        '#.#.###.###.#.#',
        '#.v....L....v.#',
        '#.#.##.P.##.#.#',
        '#......#......#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Gerbang Cermin Ganda',
      goal: 'Dua sisi cermin simetris; pilih waktu yang pas melewati laser tengah.',
      act: 3, ghosts: 4, ghostSpeed: 4.48, laserCycle: 4.5,
      theme: { wall: '#46f2e8', accent: '#ffad5c', bg1: '#071226', bg2: '#13284a' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.###.#.#.###.#',
        '#......>......#',
        'W.##.#.L.#.##.W',
        '#....#...#....#',
        '#.L.###.###.L.#',
        '#.#..GG.GG..#.#',
        '#....#.R.#....#',
        '#.L.###.###.L.#',
        '#....#...#....#',
        'W.##.#.L.#.##.W',
        '#......<......#',
        '#.###..P..###.#',
        '#.##.#.#.#.##.#',
        '#o...#...#...o#',
        '###############',
      ],
    },
    {
      name: 'Lembah Kunang Emas',
      goal: 'Kumpulkan panen butir rapat di lembah emas untuk memicu Demam Neon cepat.',
      act: 3, ghosts: 4, ghostSpeed: 4.5, laserCycle: 4.5,
      theme: { wall: '#ffd452', accent: '#4bf7c8', bg1: '#0c1222', bg2: '#1c243c' },
      map: [
        '###############',
        '#o...........o#',
        '#.##.##.##.##.#',
        '#..>..#L#..<..#',
        '#.##.#...#.##.#',
        'W....#.#.#....W',
        '#.###.....###.#',
        '#.#..GG.GG..#.#',
        '#......R......#',
        '#.###.#.#.###.#',
        'W....#...#....W',
        '#.##.#.#.#.##.#',
        '#..>..#L#..<..#',
        '#.##...P...##.#',
        '#.....###.....#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Serambi Kristal Angin',
      goal: 'Melesat di empat jalur angin dan rebut Relik Bonus sebelum menghilang.',
      act: 3, ghosts: 4, ghostSpeed: 4.52, laserCycle: 4.4,
      theme: { wall: '#4cf7d0', accent: '#75e8ff', bg1: '#061224', bg2: '#122646' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.#.##.#.##.#.#',
        '#.#....L....#.#',
        'W..###...###..W',
        '#.^..#.#.#..^.#',
        '###.L.....L.###',
        '#...#GG.GG#...#',
        '#.#..#.R.#..#.#',
        '###.L.....L.###',
        '#.v..#.#.#..v.#',
        'W..###...###..W',
        '#.#....L....#.#',
        '#.#.##.P.##.#.#',
        '#......#......#',
        '#o...>....<..o#',
        '###############',
      ],
    },
    {
      name: 'Gerbang Prisma Utama',
      goal: 'UJIAN BABAK 3: Tembus Gerbang Prisma bermahkota dan kalahkan kepungan empat penjaga!',
      act: 3, boss: true, ghosts: 4, ghostSpeed: 4.38, laserCycle: 4.3,
      theme: { wall: '#58f7ff', accent: '#ffe066', bg1: '#071128', bg2: '#172852' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.L.#.##.#',
        'W..>..#.#..<..W',
        '#.#.........#.#',
        '#.#.##.#.##.#.#',
        '#.L...###...L.#',
        'W....GG.GG....W',
        '#.L...#R#...L.#',
        '#.#.##...##.#.#',
        '#.#....#....#.#',
        'W..>..#.#..<..W',
        '#.##.#.L.#.##.#',
        '#......P......#',
        '#.###..#..###.#',
        '#o...........o#',
        '###############',
      ],
    },

    /* ================= BABAK 4 (Lv 31–40): BENTENG SINAR & LABIRIN SIBER ================= */
    {
      name: 'Benteng Siber Utara',
      goal: 'Masuki benteng neon berlapis dengan gerbang laser silang di tiap sudut.',
      act: 4, ghosts: 4, ghostSpeed: 4.34, laserCycle: 4.6,
      theme: { wall: '#ff70a6', accent: '#58f7ff', bg1: '#100c24', bg2: '#201742' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.###.L.L.###.#',
        '#.#....#....#.#',
        '#.#.#######.#.#',
        'W..>.......<..W',
        '###.#.###.#.###',
        '#...#GG.GG#...#',
        '#.#....R....#.#',
        '###.#.###.#.###',
        'W..>.......<..W',
        '#.#.#######.#.#',
        '#.#....L....#.#',
        '#.###..P..###.#',
        '#.##.#.#.#.##.#',
        '#o...#...#...o#',
        '###############',
      ],
    },
    {
      name: 'Koridor Gema Ungu',
      goal: 'Hindari penyergap cerdas di lorong sempit ungu dengan Lompat Kilat.',
      act: 4, ghosts: 4, ghostSpeed: 4.46, laserCycle: 4.5,
      theme: { wall: '#c77dff', accent: '#72f7ff', bg1: '#0e0b24', bg2: '#1f1844' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.#.#.##.#',
        '#.^..#L.L#..^.#',
        '#.##.......##.#',
        'W....#####....W',
        '#.###.....###.#',
        '#.#..GG.GG..#.#',
        '#...#..R..#...#',
        '#.###.###.###.#',
        'W....#...#....W',
        '#.##.#.#.#.##.#',
        '#.v..#L.L#..v.#',
        '#.##...P...##.#',
        '#.#..#####..#.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Cincin Plasma Ganda',
      goal: 'Lari mengelilingi dua cincin plasma sambil menabung skor Demam Neon.',
      act: 4, ghosts: 4, ghostSpeed: 4.48, laserCycle: 4.5,
      theme: { wall: '#ff85b3', accent: '#ffd666', bg1: '#120c22', bg2: '#24183e' },
      map: [
        '###############',
        '#o...........o#',
        '#.#.#######.#.#',
        '#.#..>.L.<..#.#',
        'W.#.#.###.#.#.W',
        '#...#..#..#...#',
        '###.L.....L.###',
        '#.#..GG.GG..#.#',
        '#...#..R..#...#',
        '###.L.....L.###',
        '#...#..#..#...#',
        'W.#.#.###.#.#.W',
        '#.#..>.L.<..#.#',
        '#.#.###P###.#.#',
        '#.#.........#.#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Taman Sirkuit Kilat',
      goal: 'Ikuti jalur sirkuit kilat satu arah untuk mengungguli kecepatan penjaga.',
      act: 4, ghosts: 4, ghostSpeed: 4.5, laserCycle: 4.4,
      theme: { wall: '#3cf2c8', accent: '#ff70a6', bg1: '#081224', bg2: '#181c44' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.###.#.#.###.#',
        '#.#.........#.#',
        'W.#.##.L.##.#.W',
        '#.^..#...#..^.#',
        '#.###.###.###.#',
        '#....GG.GG....#',
        '#.###.#R#.###.#',
        '#.v..#...#..v.#',
        'W.#.##.L.##.#.W',
        '#.#.........#.#',
        '#.###.#.#.###.#',
        '#..>...P...<..#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Menara Foton Emas',
      goal: 'Buka empat kamar sudut foton dan sergap penjaga dengan Lentera Super.',
      act: 4, ghosts: 4, ghostSpeed: 4.52, laserCycle: 4.4,
      theme: { wall: '#ffc857', accent: '#ff70a6', bg1: '#120e22', bg2: '#241c3c' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.L.#.L.##.#',
        '#......#......#',
        '#.####...####.#',
        'W.#..>.#.<..#.W',
        '#.#.##...##.#.#',
        '#....GG.GG....#',
        '###.#..R..#.###',
        '#.#.##...##.#.#',
        'W.#..>.#.<..#.W',
        '#.####...####.#',
        '#......#......#',
        '#.##.L.P.L.##.#',
        '#....#####....#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Lorong Catur Neon',
      goal: 'Pilar-pilar catur terbuka memaksa manuver belok cepat di tiap persimpangan.',
      act: 4, ghosts: 4, ghostSpeed: 4.54, laserCycle: 4.3,
      theme: { wall: '#4cf7e4', accent: '#c77dff', bg1: '#0a1026', bg2: '#1a1f48' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.#.##.#.##.#.#',
        '#..>..#L#..<..#',
        '#.##.#...#.##.#',
        'W....#.#.#....W',
        '#.#.##...##.#.#',
        '#....GG.GG....#',
        '#.#.#..R..#.#.#',
        '#....##.##....#',
        'W.#.##...##.#.W',
        '#.##.#...#.##.#',
        '#..>..#L#..<..#',
        '#.#....P....#.#',
        '#......#......#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Gerbang Nebula',
      goal: 'Gunakan tiga baris warp nebula untuk lolos dari pengepungan empat penjaga.',
      act: 4, ghosts: 4, ghostSpeed: 4.56, laserCycle: 4.3,
      theme: { wall: '#a882ff', accent: '#4cf7c8', bg1: '#0c0b28', bg2: '#1e194c' },
      map: [
        '###############',
        '#o....#.#....o#',
        '#.###.#.#.###.#',
        'W..>..#L#..<..W',
        '#.#.###.###.#.#',
        '#.#.........#.#',
        '#.L.###.###.L.#',
        'W....GG.GG....W',
        '#.L...#R#...L.#',
        '#.#.........#.#',
        '#.#.###.###.#.#',
        'W..>..#L#..<..W',
        '#.###.#.#.###.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Benteng Kubah Laser',
      goal: 'Atur ritme keluar-masuk kubah laser pusat untuk menyapu Relik Bonus.',
      act: 4, ghosts: 4, ghostSpeed: 4.58, laserCycle: 4.2,
      theme: { wall: '#ff6b9d', accent: '#ffe066', bg1: '#120a22', bg2: '#261640' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.###.#.#.###.#',
        '#.#.........#.#',
        'W.#.###L###.#.W',
        '#..^.......^..#',
        '###.L.###.L.###',
        '#...#GG.GG#...#',
        '#.#.L..R..L.#.#',
        '###.#.###.#.###',
        '#..v.......v..#',
        'W.#.###L###.#.W',
        '#.#....#....#.#',
        '#.###..P..###.#',
        '#.##.......##.#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Kastil Arus Siber',
      goal: 'Gabungkan dorongan bantalan kilat dan Lompat Kilat di koridor kastil.',
      act: 4, ghosts: 4, ghostSpeed: 4.6, laserCycle: 4.2,
      theme: { wall: '#3df2ff', accent: '#ff70a6', bg1: '#081028', bg2: '#181e4e' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.##.#.#.#.##.#',
        '#....#L.L#....#',
        'W.##.#####.##.W',
        '#.#..>....<.#.#',
        '#.#.##...##.#.#',
        '#....GG.GG....#',
        '#.###.#R#.###.#',
        '#.#.##...##.#.#',
        '#.#..>....<.#.#',
        'W.##.#####.##.W',
        '#....#L.L#....#',
        '#.##...P...##.#',
        '#.###..#..###.#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Benteng Cahaya Agung',
      goal: 'UJIAN BABAK 4: Tembus Benteng Cahaya Agung dan rebut seluruh cahaya di bawah laser cepat!',
      act: 4, boss: true, ghosts: 4, ghostSpeed: 4.44, laserCycle: 4.1,
      theme: { wall: '#ff85c0', accent: '#ffe066', bg1: '#140b26', bg2: '#28174a' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.L.#.##.#',
        'W..>...#...<..W',
        '#.#.##.#.##.#.#',
        '#.^....L....^.#',
        '###.L.###.L.###',
        'W....GG.GG....W',
        '###.#..R..#.###',
        '#.v....L....v.#',
        '#.#.##.#.##.#.#',
        'W..>...#...<..W',
        '#.##.#.L.#.##.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },

    /* ================= BABAK 5 (Lv 41–50): KUIL CAHAYA AGUNG ================= */
    {
      name: 'Pelataran Surya Neon',
      goal: 'Masuki Kuil Agung; gunakan warp dan Demam Neon 2× untuk melesat di pelataran.',
      act: 5, ghosts: 4, ghostSpeed: 4.4, laserCycle: 4.3,
      theme: { wall: '#ffe066', accent: '#4bf7c8', bg1: '#0e1126', bg2: '#222148' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.###.#L#.###.#',
        '#..>.......<..#',
        'W.##.#####.##.W',
        '#.#....#....#.#',
        '#.L.##...##.L.#',
        '#....GG.GG....#',
        '#.L.##.R.##.L.#',
        '#.#....#....#.#',
        'W.##.#####.##.W',
        '#..>.......<..#',
        '#.###.#L#.###.#',
        '#......P......#',
        '#.##.#.#.#.##.#',
        '#o...#...#...o#',
        '###############',
      ],
    },
    {
      name: 'Koridor Naga Cahaya',
      goal: 'Susuri koridor berliku naga cahaya dengan presisi belokan tanpa henti.',
      act: 5, ghosts: 4, ghostSpeed: 4.57, laserCycle: 4.3,
      theme: { wall: '#ffbe4f', accent: '#ff5d8f', bg1: '#120e24', bg2: '#261b42' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.#.#######.#.#',
        '#.#....L....#.#',
        'W..###.#.###..W',
        '#.^....#....^.#',
        '#.###.L.L.###.#',
        '#.#..GG.GG..#.#',
        '#...#..R..#...#',
        '#.###.L.L.###.#',
        '#.v....#....v.#',
        'W..###.#.###..W',
        '#.#....L....#.#',
        '#.#.###P###.#.#',
        '#......#......#',
        '#o...>....<..o#',
        '###############',
      ],
    },
    {
      name: 'Taman Bintang Abadi',
      goal: 'Tiga koridor warp saling terhubung; pecah formasi penjaga di tengah taman.',
      act: 5, ghosts: 4, ghostSpeed: 4.59, laserCycle: 4.2,
      theme: { wall: '#4bf7ff', accent: '#ffe066', bg1: '#071228', bg2: '#162854' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.#.#.##.#',
        'W....#.L.#....W',
        '#.##.###.###.##',
        '#..>.......<..#',
        '###.L.###.L.###',
        'W....GG.GG....W',
        '###.#..R..#.###',
        '#..>.......<..#',
        '#.##.###.###.##',
        'W....#.L.#....W',
        '#.##.#.#.#.##.#',
        '#......P......#',
        '#.###..#..###.#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Labirin Guntur Emas',
      goal: 'Melesat di empat jalur kilat vertikal dan buru penjaga saat Lentera Super menyala.',
      act: 5, ghosts: 4, ghostSpeed: 4.61, laserCycle: 4.2,
      theme: { wall: '#ffd452', accent: '#58f7ff', bg1: '#0d1126', bg2: '#1f234a' },
      map: [
        '###############',
        '#o...........o#',
        '#.###.#L#.###.#',
        '#.^.#..#..#.^.#',
        '#.#.##...##.#.#',
        'W.#...###...#.W',
        '###.L.....L.###',
        '#...#GG.GG#...#',
        '#.#....R....#.#',
        '###.L.....L.###',
        'W.#...###...#.W',
        '#.#.##...##.#.#',
        '#.v.#..P..#.v.#',
        '#.###.#L#.###.#',
        '#.##.......##.#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Balai Cermin Surgawi',
      goal: 'Ruang cermin penuh laser berkedip; manfaatkan Lompat Kilat untuk menerobos.',
      act: 5, ghosts: 4, ghostSpeed: 4.42, laserCycle: 4.1,
      theme: { wall: '#66ffe0', accent: '#ff85c0', bg1: '#081228', bg2: '#18244e' },
      map: [
        '###############',
        '#o....###....o#',
        '#.###.#.#.###.#',
        '#..>..#L#..<..#',
        'W.#.###.###.#.W',
        '#.#.........#.#',
        '#.L.##...##.L.#',
        '#.#..GG.GG..#.#',
        '#....#.R.#....#',
        '#.L.##...##.L.#',
        '#.#....#....#.#',
        'W.#.###.###.#.W',
        '#..>..#L#..<..#',
        '#.###..P..###.#',
        '#.##.#.#.#.##.#',
        '#o...#...#...o#',
        '###############',
      ],
    },
    {
      name: 'Menara Aurora',
      goal: 'Raih Relik Bonus di puncak menara aurora sambil menjaga nyawa tetap utuh.',
      act: 5, ghosts: 4, ghostSpeed: 4.65, laserCycle: 4.1,
      theme: { wall: '#5cf2b8', accent: '#c77dff', bg1: '#081326', bg2: '#16284c' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.L.#.L.##.#',
        '#.#....#....#.#',
        'W.#.##.#.##.#.W',
        '#..>...#...<..#',
        '#.###.###.###.#',
        '#.#..GG.GG..#.#',
        '#...#..R..#...#',
        '#.###.###.###.#',
        '#..>...#...<..#',
        'W.#.##.#.##.#.W',
        '#.#....#....#.#',
        '#.##.L.P.L.##.#',
        '#......#......#',
        '#o...>.#.<...o#',
        '###############',
      ],
    },
    {
      name: 'Benteng Pijar Langit',
      goal: 'Empat penjaga kini sangat cerdas; kuasai persimpangan laser dan warp ganda.',
      act: 5, ghosts: 4, ghostSpeed: 4.67, laserCycle: 4.0,
      theme: { wall: '#ff9e5c', accent: '#58f7ff', bg1: '#120e26', bg2: '#261d48' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.###..#..###.#',
        'W.#..L...L..#.W',
        '#.#.###.###.#.#',
        '#.^.........^.#',
        '###.#.###.#.###',
        'W....GG.GG....W',
        '###.#..R..#.###',
        '#.v.........v.#',
        '#.#.###.###.#.#',
        'W.#..L...L..#.W',
        '#.###..#..###.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: 'Gerbang Eklips Neon',
      goal: 'Menari di antara gerbang eklips berkedip dan sapu semua butir tanpa ragu.',
      act: 5, ghosts: 4, ghostSpeed: 4.68, laserCycle: 4.0,
      theme: { wall: '#c77dff', accent: '#ffe066', bg1: '#0d0a24', bg2: '#22184a' },
      map: [
        '###############',
        '#o.....#.....o#',
        '#.#.##.#.##.#.#',
        '#.#..L...L..#.#',
        'W..###.#.###..W',
        '#..>...#...<..#',
        '#.L.###.###.L.#',
        '#.#..GG.GG..#.#',
        '#...#..R..#...#',
        '#.L.###.###.L.#',
        '#..>...#...<..#',
        'W..###.#.###..W',
        '#.#..L...L..#.#',
        '#.#.##.P.##.#.#',
        '#......#......#',
        '#o.....#.....o#',
        '###############',
      ],
    },
    {
      name: 'Serambi Terakhir Cahaya',
      goal: 'Ujian terakhir sebelum Takhta; gunakan seluruh teknik warp, dash, dan Demam Neon.',
      act: 5, ghosts: 4, ghostSpeed: 4.7, laserCycle: 4.0,
      theme: { wall: '#4cf7e4', accent: '#ffe066', bg1: '#071128', bg2: '#182856' },
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.L.#.##.#',
        'W..>..#.#..<..W',
        '#.#.........#.#',
        '#.^.##.#.##.^.#',
        '###.L.....L.###',
        'W....GG.GG....W',
        '###.L..R..L.###',
        '#.v.##.#.##.v.#',
        '#.#....#....#.#',
        'W..>..#.#..<..W',
        '#.##.#.L.#.##.#',
        '#......P......#',
        '#.###..#..###.#',
        '#o...>....<..o#',
        '###############',
      ],
    },
    {
      name: 'Takhta Cahaya Abadi',
      goal: 'BOSS AKHIR BABAK 5: Taklukkan Takhta Cahaya Abadi dan jadilah Penguasa Labirin Neon!',
      act: 5, boss: true, ghosts: 4, ghostSpeed: 4.5, laserCycle: 3.9,
      theme: { wall: '#ffe066', accent: '#4bf7ff', bg1: '#100c28', bg2: '#261e56' },
      map: [
        '###############',
        '#o...>.#.<...o#',
        '#.##.#.L.#.##.#',
        'W..>...#...<..W',
        '#.#.#######.#.#',
        '#.^....#....^.#',
        '#.L.###.###.L.#',
        'W....GG.GG....W',
        '#.L.#..R..#.L.#',
        '#.v....#....v.#',
        '#.#.#######.#.#',
        'W..>...#...<..W',
        '#.##.#.L.#.##.#',
        '#......P......#',
        '#.##.#####.##.#',
        '#o...>....<..o#',
        '###############',
      ],
    },
  ];

  /* ---------- Mount Shell SUPIS ---------- */
  const shell = Supis.mount({
    id: 'labirin-cahaya',
    hud: [
      { id: 'level', label: 'Level', value: '1/' + LEVELS.length },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'lives', label: 'Nyawa', value: 3 },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Labirin Cahaya',
      text: 'Kumpulkan butir cahaya tanpa jeda untuk memicu Demam Neon 2×, gunakan Lompat Kilat & Lentera Super, dan kuasai 50 taman neon!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Hantu Kilat' },
        ],
      },
    ],
    campaign: LEVELS,
    onStart,
    onReady,
    onPause,
    onResume,
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Labirin Cahaya');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  /* ---------- State Permainan ---------- */
  let currentLevelIdx = 0;
  let diff = DIFFS.normal;
  let score = 0;
  let lives = 3;
  let livesLost = 0;
  let ghostsEaten = 0;
  let relicsCollected = 0;

  let grid = [];
  let dots = [];
  let totalDots = 0;
  let dotsRemaining = 0;
  let warpRows = new Set();
  let laserCells = [];
  let relicCell = null;
  let relic = null;
  let relicSpawned = false;

  let levelTime = 0;
  let laserState = 'open';
  let superTimer = 0;
  let superMax = 6.5;
  let eatCombo = 0;
  let dotPitchFlip = false;
  let rushStreak = 0;
  let rushTimer = 0;
  let feverActive = false;
  let feverGlow = 0;
  let readyFreeze = 0;
  let hitstop = 0;
  let shakeTimer = 0;
  let shakeAmp = 0;
  let pressedBtn = null;
  let pressedBtnTimer = 0;
  let activeSkin = null;

  let player = null;
  let playerSpawn = { c: 7, r: 13 };
  let ghosts = [];
  let ghostSpawns = [];
  let particles = [];
  let floatTexts = [];
  let fireflies = [];

  for (let i = 0; i < 18; i++) {
    fireflies.push({
      x: ((i * 73) % 450) + 15,
      y: ((i * 97) % 510) + 38,
      phase: i * 0.9,
      speed: 0.4 + (i % 5) * 0.16,
      r: 1.2 + (i % 3) * 0.6,
    });
  }

  /* ---------- Utilitas Grid & Koordinat ---------- */
  function cellToPx(cx, cy) {
    return { x: MAP_X + cx * CELL, y: MAP_Y + cy * CELL };
  }

  function isWall(c, r) {
    if (r < 0 || r >= ROWS) return true;
    if (c < 0 || c >= COLS) return !warpRows.has(r);
    return grid[r][c] === '#';
  }

  function canEnterCell(c, r, fromC, fromR, isPlayer, ignoreLaser) {
    if (r < 0 || r >= ROWS) return false;
    if (c < 0 || c >= COLS) return warpRows.has(r);
    const ch = grid[r][c];
    if (ch === '#') return false;
    if (ch === 'L' && laserState === 'closed' && !ignoreLaser) {
      if (fromC === c && fromR === r) return true;
      return false;
    }
    return true;
  }

  function getLaserState(t, cycle) {
    if (!cycle) return 'open';
    const phase = (t % cycle) / cycle;
    if (phase < 0.62) return 'open';
    if (phase < 0.76) return 'warn';
    return 'closed';
  }

  function playCue(name, pitch) {
    if (Supis.sound && Supis.sound.play) Supis.sound.play(name, pitch);
  }

  function addScore(pts, fx, fy, color) {
    const feverMul = feverActive ? 2 : 1;
    const gained = Math.max(0, Math.round(pts * feverMul * diff.scoreMult));
    score += gained;
    shell.setHud('score', score);
    if (fx !== undefined && fy !== undefined) {
      floatTexts.push({
        x: fx,
        y: fy,
        text: (feverMul > 1 ? '+' + gained + ' ×2' : '+' + gained),
        color: color || (feverMul > 1 ? '#72f7ff' : '#ffe07a'),
        life: 0.85,
        maxLife: 0.85,
      });
    }
    return gained;
  }

  function bumpLightRush(px, py) {
    const wasFever = feverActive;
    rushStreak++;
    rushTimer = RUSH_WINDOW;
    if (rushStreak >= RUSH_FEVER_THRESHOLD) {
      feverActive = true;
      if (!wasFever) {
        playCue('labirin-fever');
        spawnParticles(px, py, 16, ['#72f7ff', '#ffe066', '#ff70c0', '#ffffff'], 135);
        floatTexts.push({
          x: Math.max(76, Math.min(W - 76, px)),
          y: Math.max(60, py - 14),
          text: 'DEMAM NEON 2×!',
          color: '#72f7ff',
          life: 1.15,
          maxLife: 1.15,
        });
      }
    }
  }

  function spawnParticles(px, py, count, colors, speed) {
    const palette = colors || ['#4bf7c8', '#ffd666', '#ffffff'];
    const spd = speed || 95;
    for (let i = 0; i < count; i++) {
      const a = (TAU * i) / count + (Math.random() - 0.5) * 0.5;
      const v = spd * (0.45 + Math.random() * 0.75);
      particles.push({
        x: px,
        y: py,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        size: 2.4 + Math.random() * 2.8,
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 6,
        color: palette[i % palette.length],
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        alpha: 1,
      });
    }
  }

  /* ---------- Muat Level & Reset Posisi ---------- */
  function loadLevel(idx, keepScore) {
    currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const lv = LEVELS[currentLevelIdx];
    activeSkin = (Supis.skins && Supis.skins.data && Supis.skins.data('labirin-cahaya')) || null;

    grid = [];
    dots = [];
    totalDots = 0;
    dotsRemaining = 0;
    warpRows = new Set();
    laserCells = [];
    relicCell = null;
    relic = null;
    relicSpawned = false;
    ghostSpawns = [];
    playerSpawn = { c: 7, r: 13 };

    for (let r = 0; r < ROWS; r++) {
      const rowStr = lv.map[r];
      const gRow = [];
      const dRow = [];
      for (let c = 0; c < COLS; c++) {
        const ch = rowStr[c] || '#';
        if (ch === '.') {
          gRow.push(' ');
          dRow.push(1);
          totalDots++;
        } else if (ch === 'o') {
          gRow.push(' ');
          dRow.push(2);
          totalDots++;
        } else if (ch === 'P') {
          gRow.push(' ');
          dRow.push(0);
          playerSpawn = { c, r };
        } else if (ch === 'G') {
          gRow.push(' ');
          dRow.push(0);
          ghostSpawns.push({ c, r });
        } else if (ch === 'W') {
          gRow.push('W');
          dRow.push(0);
          warpRows.add(r);
        } else if (ch === 'L') {
          gRow.push('L');
          dRow.push(0);
          laserCells.push({ c, r });
        } else if (ch === 'R') {
          gRow.push('R');
          dRow.push(1);
          totalDots++;
          relicCell = { c, r };
        } else if (ch === '>' || ch === '<' || ch === '^' || ch === 'v') {
          gRow.push(ch);
          dRow.push(0);
        } else {
          gRow.push(ch === '#' ? '#' : ' ');
          dRow.push(0);
        }
      }
      grid.push(gRow);
      dots.push(dRow);
    }

    dotsRemaining = totalDots;
    levelTime = 0;
    laserState = 'open';
    superTimer = 0;
    eatCombo = 0;
    rushStreak = 0;
    rushTimer = 0;
    feverActive = false;
    feverGlow = 0;
    hitstop = 0;
    shakeTimer = 0;
    particles = [];
    floatTexts = [];

    if (!keepScore) {
      score = 0;
      lives = diff.lives;
      livesLost = 0;
      ghostsEaten = 0;
      relicsCollected = 0;
    }

    resetActors(false);

    shell.setHud('level', (currentLevelIdx + 1) + '/' + LEVELS.length);
    shell.setHud('score', score);
    shell.setHud('lives', lives);
  }

  function resetActors(afterHit) {
    const lv = LEVELS[currentLevelIdx];
    player = {
      x: playerSpawn.c + 0.5,
      y: playerSpawn.r + 0.5,
      dx: 0,
      dy: 0,
      faceX: 1,
      faceY: 0,
      nextDir: null,
      dashTimer: 0,
      dashCd: 0,
      boostTimer: 0,
      invulnTimer: afterHit ? 2.1 : 0.4,
      chompTimer: 0,
      lastBoostCell: '',
      trail: [],
    };

    ghosts = [];
    const count = Math.min(4, lv.ghosts || 2);
    for (let i = 0; i < count; i++) {
      const sp = ghostSpawns[i % ghostSpawns.length] || { c: 7, r: 7 };
      const spec = GHOST_ROLES[i % GHOST_ROLES.length];
      const initDir = i % 2 === 0 ? DIRS.left : DIRS.right;
      ghosts.push({
        index: i,
        role: spec.role,
        name: spec.name,
        color: spec.color,
        accent: spec.accent,
        shape: spec.shape,
        corner: spec.corner,
        bossGuard: Boolean(lv.boss && i === 0),
        homeC: sp.c,
        homeR: sp.r,
        x: sp.c + 0.5,
        y: sp.r + 0.5,
        dx: initDir.dx,
        dy: initDir.dy,
        state: 'active',
        releaseTimer: i * 0.45,
        lastDecisionCell: '',
      });
    }

    readyFreeze = afterHit ? 0.55 : 0.25;
  }

  /* ---------- Callback Shell ---------- */
  function onReady() {
    diff = DIFFS[shell.options.diff] || DIFFS.normal;
    loadLevel((shell.level || 1) - 1, false);
  }

  function onStart(info) {
    const optDiff = (info && info.options && info.options.diff) || shell.options.diff;
    diff = DIFFS[optDiff] || DIFFS.normal;
    const lvNum = (info && info.level) || shell.level || 1;
    loadLevel(lvNum - 1, false);
  }

  function onPause() {}
  function onResume() {}

  /* ---------- Input Arah & Phase Dash ---------- */
  function setDesiredDir(dirName) {
    const d = DIRS[dirName];
    if (!d || !player) return;
    player.nextDir = d;
    pressedBtn = dirName;
    pressedBtnTimer = 0.16;
  }

  function triggerDash() {
    if (!player || shell.state !== 'playing') return false;
    if (player.dashCd > 0 || player.dashTimer > 0) return false;
    player.dashTimer = DASH_DURATION;
    player.dashCd = diff.dashCooldown;
    pressedBtn = 'dash';
    pressedBtnTimer = 0.22;

    if (player.dx === 0 && player.dy === 0) {
      const cand = player.nextDir || { dx: player.faceX, dy: player.faceY };
      const c = Math.floor(player.x);
      const r = Math.floor(player.y);
      if (canEnterCell(c + cand.dx, r + cand.dy, c, r, true, true)) {
        player.dx = cand.dx;
        player.dy = cand.dy;
      }
    }

    const pos = cellToPx(player.x, player.y);
    spawnParticles(pos.x, pos.y, 12, ['#78ffe0', '#58d6ff', '#ffffff'], 135);
    playCue('labirin-dash');
    if (Supis.sound && Supis.sound.buzz) Supis.sound.buzz(22);
    return true;
  }

  shell.onKey((code) => {
    if (code === 'ArrowUp' || code === 'KeyW') {
      setDesiredDir('up');
      return true;
    }
    if (code === 'ArrowDown' || code === 'KeyS') {
      setDesiredDir('down');
      return true;
    }
    if (code === 'ArrowLeft' || code === 'KeyA') {
      setDesiredDir('left');
      return true;
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      setDesiredDir('right');
      return true;
    }
    if (code === 'Space') {
      triggerDash();
      return true;
    }
    return false;
  });

  /* Kontrol Pointer (Tombol D-Pad & Dash di kanvas + Swipe di mana saja) */
  let swipeStart = null;

  function hitControlButton(pt) {
    const ddx = pt.x - DASH_BTN.cx;
    const ddy = pt.y - DASH_BTN.cy;
    if (ddx * ddx + ddy * ddy <= (DASH_BTN.r + 8) * (DASH_BTN.r + 8)) {
      triggerDash();
      return true;
    }
    for (const key of Object.keys(DPAD)) {
      const b = DPAD[key];
      if (pt.x >= b.x - 6 && pt.x <= b.x + b.w + 6 && pt.y >= b.y - 6 && pt.y <= b.y + b.h + 6) {
        setDesiredDir(b.dir);
        return true;
      }
    }
    return false;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing') return;
    const pt = view.toLogical(event);
    if (hitControlButton(pt)) return;
    swipeStart = { x: pt.x, y: pt.y, id: event.pointerId };
    if (canvas.setPointerCapture && event.pointerId !== undefined) {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (err) {
        /* abaikan bila tidak didukung */
      }
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (shell.state !== 'playing' || !swipeStart) return;
    if (swipeStart.id !== undefined && event.pointerId !== swipeStart.id) return;
    const pt = view.toLogical(event);
    const dx = pt.x - swipeStart.x;
    const dy = pt.y - swipeStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    swipeStart.x = pt.x;
    swipeStart.y = pt.y;
    if (Math.abs(dx) > Math.abs(dy)) {
      setDesiredDir(dx > 0 ? 'right' : 'left');
    } else {
      setDesiredDir(dy > 0 ? 'down' : 'up');
    }
  });

  function endSwipe(event) {
    if (swipeStart && (swipeStart.id === undefined || event.pointerId === swipeStart.id)) {
      swipeStart = null;
    }
  }
  canvas.addEventListener('pointerup', endSwipe);
  canvas.addEventListener('pointercancel', endSwipe);

  /* ---------- Pergerakan Pemain (dengan Turn Buffering Halus + Demam Neon) ---------- */
  function updatePlayer(dt) {
    if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
    if (player.dashCd > 0) {
      // Selama Demam Neon, cooldown Phase Dash pulih 1.75× lebih cepat!
      player.dashCd = Math.max(0, player.dashCd - dt * (feverActive ? 1.75 : 1));
    }
    if (player.boostTimer > 0) player.boostTimer = Math.max(0, player.boostTimer - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.chompTimer > 0) player.chompTimer = Math.max(0, player.chompTimer - dt);

    const ignoreLaser = player.dashTimer > 0;
    const c = Math.max(0, Math.min(COLS - 1, Math.floor(player.x)));
    const r = Math.max(0, Math.min(ROWS - 1, Math.floor(player.y)));
    const cx = c + 0.5;
    const cy = r + 0.5;

    // 1. Turn Buffering
    if (player.nextDir) {
      const nd = player.nextDir;
      const isReverse = player.dx !== 0 && nd.dx === -player.dx || player.dy !== 0 && nd.dy === -player.dy;
      if (isReverse) {
        player.dx = nd.dx;
        player.dy = nd.dy;
        player.faceX = nd.dx;
        player.faceY = nd.dy;
      } else if (nd.dx !== player.dx || nd.dy !== player.dy) {
        const distToCenter = Math.hypot(player.x - cx, player.y - cy);
        const turnWindow = player.dx === 0 && player.dy === 0 ? 0.5 : 0.34;
        if (distToCenter <= turnWindow && canEnterCell(c + nd.dx, r + nd.dy, c, r, true, ignoreLaser)) {
          if (nd.dx !== 0) player.y = cy;
          if (nd.dy !== 0) player.x = cx;
          player.dx = nd.dx;
          player.dy = nd.dy;
          player.faceX = nd.dx;
          player.faceY = nd.dy;
        }
      }
    }

    // 2. Kecepatan (termasuk lonjakan Demam Neon +12%, Bantalan Kilat, & Phase Dash)
    let speed = PLAYER_BASE_SPEED;
    if (feverActive) speed *= 1.12;
    if (player.boostTimer > 0) speed *= 1.48;
    if (player.dashTimer > 0) speed *= 1.92;
    const step = speed * dt;

    if (player.dx !== 0 || player.dy !== 0) {
      let nx = player.x + player.dx * step;
      let ny = player.y + player.dy * step;

      if (player.dx !== 0) ny += (cy - ny) * Math.min(1, dt * 22);
      if (player.dy !== 0) nx += (cx - nx) * Math.min(1, dt * 22);

      // Terowongan Warp kiri-kanan
      if (warpRows.has(r)) {
        if (nx < 0.08 && player.dx < 0) {
          nx = COLS - 0.12;
          const pPos = cellToPx(nx, ny);
          spawnParticles(MAP_X + 4, pPos.y, 10, ['#58e5ff', '#c278ff', '#ffffff'], 100);
          spawnParticles(MAP_X + COLS * CELL - 4, pPos.y, 10, ['#58e5ff', '#c278ff', '#ffffff'], 100);
          playCue('labirin-warp');
          player.x = nx;
          player.y = cy;
          player.trail.length = 0;
          return;
        }
        if (nx > COLS - 0.08 && player.dx > 0) {
          nx = 0.12;
          const pPos = cellToPx(nx, ny);
          spawnParticles(MAP_X + COLS * CELL - 4, pPos.y, 10, ['#58e5ff', '#c278ff', '#ffffff'], 100);
          spawnParticles(MAP_X + 4, pPos.y, 10, ['#58e5ff', '#c278ff', '#ffffff'], 100);
          playCue('labirin-warp');
          player.x = nx;
          player.y = cy;
          player.trail.length = 0;
          return;
        }
      }

      const aheadC = c + player.dx;
      const aheadR = r + player.dy;
      const blockedAhead = !canEnterCell(aheadC, aheadR, c, r, true, ignoreLaser);

      if (blockedAhead) {
        if (player.dx > 0 && nx > cx) nx = cx;
        if (player.dx < 0 && nx < cx) nx = cx;
        if (player.dy > 0 && ny > cy) ny = cy;
        if (player.dy < 0 && ny < cy) ny = cy;

        if (Math.abs(nx - cx) < 0.01 && Math.abs(ny - cy) < 0.01 && player.nextDir) {
          const nd = player.nextDir;
          if (canEnterCell(c + nd.dx, r + nd.dy, c, r, true, ignoreLaser)) {
            player.dx = nd.dx;
            player.dy = nd.dy;
            player.faceX = nd.dx;
            player.faceY = nd.dy;
          }
        }
      }

      player.x = Math.max(0.05, Math.min(COLS - 0.05, nx));
      player.y = Math.max(0.5, Math.min(ROWS - 0.5, ny));
    }

    // Jejak ekor cahaya (lebih panjang & bercahaya saat Demam Neon!)
    const px = cellToPx(player.x, player.y);
    const maxTrail = feverActive ? 14 : 9;
    const lastT = player.trail[player.trail.length - 1];
    if (!lastT || Math.hypot(px.x - lastT.x, px.y - lastT.y) >= 4.2) {
      player.trail.push({ x: px.x, y: px.y });
      while (player.trail.length > maxTrail) player.trail.shift();
      if (feverActive && Math.random() < 0.45) {
        spawnParticles(px.x, px.y, 1, ['#72f7ff', '#ffe066', '#ff70c0'], 42);
      }
    }

    // 3. Interaksi sel (Butir, Lentera Super, Bantalan Kilat, Relik)
    const curC = Math.max(0, Math.min(COLS - 1, Math.floor(player.x)));
    const curR = Math.max(0, Math.min(ROWS - 1, Math.floor(player.y)));
    const distC = Math.hypot(player.x - (curC + 0.5), player.y - (curR + 0.5));

    if (distC < 0.42) {
      const tile = grid[curR][curC];
      if (tile === '>' || tile === '<' || tile === '^' || tile === 'v') {
        const key = curC + ',' + curR;
        if (player.lastBoostCell !== key) {
          player.lastBoostCell = key;
          player.boostTimer = BOOST_DURATION;
          const bDir = tile === '>' ? DIRS.right : tile === '<' ? DIRS.left : tile === '^' ? DIRS.up : DIRS.down;
          if ((player.dx === 0 && player.dy === 0) || (player.dx === bDir.dx && player.dy === bDir.dy)) {
            player.dx = bDir.dx;
            player.dy = bDir.dy;
            player.faceX = bDir.dx;
            player.faceY = bDir.dy;
          }
          const bPos = cellToPx(curC + 0.5, curR + 0.5);
          spawnParticles(bPos.x, bPos.y, 8, ['#62f5ff', '#ffe07a'], 95);
          playCue('labirin-dash', 1.25);
        }
      } else {
        player.lastBoostCell = '';
      }

      const dotVal = dots[curR][curC];
      if (dotVal > 0) {
        dots[curR][curC] = 0;
        dotsRemaining--;
        player.chompTimer = 0.22;
        const dPos = cellToPx(curC + 0.5, curR + 0.5);
        bumpLightRush(dPos.x, dPos.y);

        if (dotVal === 1) {
          addScore(10);
          dotPitchFlip = !dotPitchFlip;
          const pitchBase = feverActive ? 1.15 : 1.0;
          playCue('labirin-dot', dotPitchFlip ? pitchBase : pitchBase + 0.12);
          spawnParticles(dPos.x, dPos.y, feverActive ? 6 : 4, activeSkin ? activeSkin.sparkColors : ['#4bf7c8', '#ffd666'], 58);
        } else if (dotVal === 2) {
          addScore(50, dPos.x, dPos.y - 6, '#ffe07a');
          activateSuper();
          spawnParticles(dPos.x, dPos.y, 14, ['#ffd666', '#4bf7c8', '#ffffff'], 120);
          playCue('labirin-super');
          if (Supis.sound && Supis.sound.buzz) Supis.sound.buzz(28);
        }

        if (relicCell && !relicSpawned && totalDots > 0 && (totalDots - dotsRemaining) >= Math.ceil(totalDots * 0.35)) {
          relicSpawned = true;
          relic = { c: relicCell.c, r: relicCell.r, timer: 18.0, maxTimer: 18.0 };
          const rPos = cellToPx(relic.c + 0.5, relic.r + 0.5);
          spawnParticles(rPos.x, rPos.y, 14, ['#ffd666', '#fff5b8', '#4bf7c8'], 110);
        }

        if (dotsRemaining <= 0) {
          handleWin();
        }
      }

      if (relic && relic.c === curC && relic.r === curR) {
        const rPos = cellToPx(relic.c + 0.5, relic.r + 0.5);
        relic = null;
        relicsCollected++;
        bumpLightRush(rPos.x, rPos.y);
        addScore(300, rPos.x, rPos.y - 8, '#ffe066');
        spawnParticles(rPos.x, rPos.y, 18, ['#ffd666', '#ffffff', '#4bf7c8'], 140);
        playCue('labirin-relic');
      }
    }
  }

  function activateSuper() {
    superMax = diff.superTime;
    superTimer = superMax;
    eatCombo = 0;
    for (const g of ghosts) {
      if (g.state !== 'eaten') {
        g.state = 'frightened';
        g.dx = -g.dx;
        g.dy = -g.dy;
        g.lastDecisionCell = '';
      }
    }
  }

  /* ---------- AI 4 Penjaga Geometris (Makin Cerdas di Babak 3–5) ---------- */
  function chooseGhostTarget(g) {
    if (g.state === 'eaten') return { c: g.homeC, r: g.homeR };

    const lv = LEVELS[currentLevelIdx];
    const act = lv.act || 1;
    const cyclePos = levelTime % 20;
    const scatterLen = lv.boss ? 2.6 : act >= 5 ? 3.0 : act >= 3 ? 3.8 : 4.5;
    const isScatter = cyclePos < scatterLen;
    if (isScatter) return g.corner;

    const pc = Math.floor(player.x);
    const pr = Math.floor(player.y);

    if (g.role === 'chaser') {
      return { c: pc, r: pr };
    }
    if (g.role === 'ambusher') {
      const leadSteps = act >= 3 ? 3 : 4;
      return {
        c: Math.max(1, Math.min(COLS - 2, pc + player.faceX * leadSteps)),
        r: Math.max(1, Math.min(ROWS - 2, pr + player.faceY * leadSteps)),
      };
    }
    if (g.role === 'patroller') {
      const lead = ghosts[0] || g;
      const aheadC = pc + player.faceX * 2;
      const aheadR = pr + player.faceY * 2;
      const tc = aheadC + (aheadC - Math.floor(lead.x));
      const tr = aheadR + (aheadR - Math.floor(lead.y));
      return {
        c: Math.max(1, Math.min(COLS - 2, tc)),
        r: Math.max(1, Math.min(ROWS - 2, tr)),
      };
    }
    if (relic) {
      const dRelic = Math.hypot(g.x - (relic.c + 0.5), g.y - (relic.r + 0.5));
      if (dRelic > 3.5) return { c: relic.c, r: relic.r };
    }
    const dist = Math.hypot(g.x - player.x, g.y - player.y);
    return dist > (act >= 4 ? 3.5 : 4.5) ? { c: pc, r: pr } : g.corner;
  }

  function updateGhosts(dt) {
    const lv = LEVELS[currentLevelIdx];
    const baseSpeed = (lv.ghostSpeed || 3.8) * diff.ghostMult;

    for (const g of ghosts) {
      if (g.releaseTimer > 0) {
        g.releaseTimer = Math.max(0, g.releaseTimer - dt);
        continue;
      }

      const c = Math.max(0, Math.min(COLS - 1, Math.floor(g.x)));
      const r = Math.max(0, Math.min(ROWS - 1, Math.floor(g.y)));
      const cx = c + 0.5;
      const cy = r + 0.5;
      const ignoreLaser = g.state === 'eaten';

      let speed = baseSpeed * (g.bossGuard ? 1.02 : 1);
      if (g.state === 'frightened') speed *= 0.58;
      else if (g.state === 'eaten') speed *= 1.85;

      if (g.state === 'eaten' && Math.hypot(g.x - (g.homeC + 0.5), g.y - (g.homeR + 0.5)) < 0.35) {
        g.state = 'active';
        g.x = g.homeC + 0.5;
        g.y = g.homeR + 0.5;
        g.releaseTimer = 0.8;
        g.lastDecisionCell = '';
        continue;
      }

      const cellKey = c + ',' + r;
      const distCenter = Math.hypot(g.x - cx, g.y - cy);
      const blockedAhead = !canEnterCell(c + g.dx, r + g.dy, c, r, false, ignoreLaser);

      if ((distCenter < 0.16 && g.lastDecisionCell !== cellKey) || blockedAhead) {
        if (distCenter < 0.25) {
          g.x = cx;
          g.y = cy;
        }
        g.lastDecisionCell = cellKey;

        const choices = [];
        for (const d of DIR_LIST) {
          if (!canEnterCell(c + d.dx, r + d.dy, c, r, false, ignoreLaser)) continue;
          if (d.dx === -g.dx && d.dy === -g.dy) continue;
          choices.push(d);
        }
        if (choices.length === 0) {
          const rev = { dx: -g.dx, dy: -g.dy };
          if (canEnterCell(c + rev.dx, r + rev.dy, c, r, false, ignoreLaser)) {
            choices.push(rev);
          } else {
            for (const d of DIR_LIST) {
              if (canEnterCell(c + d.dx, r + d.dy, c, r, false, true)) choices.push(d);
            }
          }
        }

        if (choices.length > 0) {
          let chosen = choices[0];
          if (g.state === 'frightened') {
            let bestScore = -1e9;
            for (const d of choices) {
              const nc = c + d.dx + 0.5;
              const nr = r + d.dy + 0.5;
              const sc = Math.hypot(nc - player.x, nr - player.y) + Math.sin(levelTime * 7 + g.index * 3 + d.dx * 2) * 1.4;
              if (sc > bestScore) {
                bestScore = sc;
                chosen = d;
              }
            }
          } else {
            const target = chooseGhostTarget(g);
            let bestDist = 1e9;
            for (const d of choices) {
              const nc = c + d.dx;
              const nr = r + d.dy;
              const dd = (nc - target.c) * (nc - target.c) + (nr - target.r) * (nr - target.r);
              if (dd < bestDist) {
                bestDist = dd;
                chosen = d;
              }
            }
          }
          g.dx = chosen.dx;
          g.dy = chosen.dy;
        }
      }

      const step = speed * dt;
      let nx = g.x + g.dx * step;
      let ny = g.y + g.dy * step;

      if (g.dx !== 0) ny += (cy - ny) * Math.min(1, dt * 18);
      if (g.dy !== 0) nx += (cx - nx) * Math.min(1, dt * 18);

      if (warpRows.has(r)) {
        if (nx < 0.08 && g.dx < 0) {
          g.x = COLS - 0.12;
          g.y = cy;
          g.lastDecisionCell = '';
          continue;
        }
        if (nx > COLS - 0.08 && g.dx > 0) {
          g.x = 0.12;
          g.y = cy;
          g.lastDecisionCell = '';
          continue;
        }
      }

      if (!canEnterCell(c + g.dx, r + g.dy, c, r, false, ignoreLaser)) {
        if (g.dx > 0 && nx > cx) nx = cx;
        if (g.dx < 0 && nx < cx) nx = cx;
        if (g.dy > 0 && ny > cy) ny = cy;
        if (g.dy < 0 && ny < cy) ny = cy;
      }

      g.x = Math.max(0.05, Math.min(COLS - 0.05, nx));
      g.y = Math.max(0.5, Math.min(ROWS - 0.5, ny));

      const hitDist = Math.hypot(g.x - player.x, g.y - player.y);
      if (hitDist < 0.62 && g.state !== 'eaten') {
        if (g.state === 'frightened') {
          g.state = 'eaten';
          g.lastDecisionCell = '';
          eatCombo = Math.min(4, eatCombo + 1);
          ghostsEaten++;
          const pts = 200 * Math.pow(2, eatCombo - 1) + (g.bossGuard ? 200 : 0);
          const gp = cellToPx(g.x, g.y);
          bumpLightRush(gp.x, gp.y);
          addScore(pts, gp.x, gp.y - 8, '#78ffe0');
          spawnParticles(gp.x, gp.y, 16, ['#48a0ff', '#78ffe0', '#ffffff'], 135);
          playCue('labirin-eat', 0.92 + eatCombo * 0.16);
          hitstop = 0.06;
          shakeTimer = 0.14;
          shakeAmp = 3.5;
          if (Supis.sound && Supis.sound.buzz) Supis.sound.buzz(26);
        } else if (player.dashTimer <= 0 && player.invulnTimer <= 0) {
          handlePlayerHit();
          return;
        }
      }
    }
  }

  /* ---------- Kena Penjaga, Kalah, & Menang ---------- */
  function handlePlayerHit() {
    lives--;
    livesLost++;
    rushStreak = 0;
    rushTimer = 0;
    feverActive = false;
    shell.setHud('lives', lives);
    const pos = cellToPx(player.x, player.y);
    spawnParticles(pos.x, pos.y, 20, ['#ff4d6d', '#ffd666', '#ffffff'], 150);
    playCue('labirin-hurt');
    shakeTimer = 0.28;
    shakeAmp = 6;
    if (Supis.sound && Supis.sound.buzz) Supis.sound.buzz(60);

    if (lives <= 0) {
      const lv = LEVELS[currentLevelIdx];
      shell.finish({
        result: 'lose',
        score: Math.max(0, Math.round(score)),
        stars: 0,
        title: 'Cahaya Padam!',
        message: 'Penjaga menghentikan langkahmu di ' + lv.name + '. Gunakan Lompat Kilat & Lentera Super untuk membalikkan keadaan!',
      });
    } else {
      superTimer = 0;
      resetActors(true);
    }
  }

  function handleWin() {
    const lv = LEVELS[currentLevelIdx];
    const bossBonus = lv.boss ? 250 : 0;
    const clearBonus = 120 + (currentLevelIdx + 1) * 18 + lives * 80 + bossBonus;
    score += Math.max(0, Math.round(clearBonus * diff.scoreMult));
    shell.setHud('score', score);

    let stars = 1;
    const isHard = shell.options.diff === 'hard';
    if ((isHard && lives >= 1) || (!isHard && lives >= 2)) {
      stars = 2;
    }
    if (livesLost === 0 || (ghostsEaten + relicsCollected) >= 2) {
      stars = 3;
    }

    shell.finish({
      result: 'win',
      score: Math.max(0, Math.round(score)),
      stars,
      title: currentLevelIdx === LEVELS.length - 1 ? 'Takhta Cahaya Takluk!' : lv.boss ? 'Boss Labirin Takluk!' : 'Labirin Tuntas!',
      message: lv.name + ' bersinar penuh! Skor akhir ' + Supis.formatNumber(Math.round(score)) + '.',
    });
  }

  /* ---------- Update Loop Utama (60 Hz) ---------- */
  function update(dt) {
    if (pressedBtnTimer > 0) {
      pressedBtnTimer = Math.max(0, pressedBtnTimer - dt);
      if (pressedBtnTimer === 0) pressedBtn = null;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rot += p.vrot * dt;
      p.alpha = p.life / p.maxLife;
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }
      ft.y -= 28 * dt;
    }

    if (rushTimer > 0) {
      rushTimer = Math.max(0, rushTimer - dt);
      if (rushTimer === 0) {
        rushStreak = 0;
        feverActive = false;
      }
    }
    feverGlow += ((feverActive ? 1 : 0) - feverGlow) * Math.min(1, dt * 6);

    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (hitstop > 0) {
      hitstop = Math.max(0, hitstop - dt);
      return;
    }
    if (readyFreeze > 0) {
      readyFreeze = Math.max(0, readyFreeze - dt);
      return;
    }

    const lv = LEVELS[currentLevelIdx];
    levelTime += dt;
    laserState = getLaserState(levelTime, lv.laserCycle);

    if (superTimer > 0) {
      superTimer = Math.max(0, superTimer - dt);
      if (superTimer === 0) {
        eatCombo = 0;
        for (const g of ghosts) {
          if (g.state === 'frightened') g.state = 'active';
        }
      }
    }

    if (relic) {
      relic.timer -= dt;
      if (relic.timer <= 0) relic = null;
    }

    updatePlayer(dt);
    if (shell.state === 'playing') {
      updateGhosts(dt);
    }
  }

  /* ---------- Render Visual Taman Labirin Neon ---------- */
  function roundedRect(x, y, w, h, r) {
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

  function drawWalls(time, theme) {
    const pulse = 0.78 + Math.sin(time * 2.4) * 0.22;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] !== '#') continue;
        const x = MAP_X + c * CELL;
        const y = MAP_Y + r * CELL;
        const up = r > 0 && grid[r - 1][c] === '#';
        const dn = r < ROWS - 1 && grid[r + 1][c] === '#';
        const lt = c > 0 && grid[r][c - 1] === '#';
        const rt = c < COLS - 1 && grid[r][c + 1] === '#';

        const padL = lt ? 0 : 2;
        const padR = rt ? 0 : 2;
        const padT = up ? 0 : 2;
        const padB = dn ? 0 : 2;
        const bx = x + padL;
        const by = y + padT;
        const bw = CELL - padL - padR;
        const bh = CELL - padT - padB;
        const rad = (!up && !lt) || (!up && !rt) || (!dn && !lt) || (!dn && !rt) ? 6 : 2;

        roundedRect(bx, by, bw, bh, rad);
        ctx.fillStyle = '#0d223c';
        ctx.fill();

        ctx.strokeStyle = theme.wall;
        ctx.lineWidth = 2.1;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        if (!up) {
          ctx.moveTo(bx + (lt ? 0 : 4), by + 1);
          ctx.lineTo(bx + bw - (rt ? 0 : 4), by + 1);
        }
        if (!dn) {
          ctx.moveTo(bx + (lt ? 0 : 4), by + bh - 1);
          ctx.lineTo(bx + bw - (rt ? 0 : 4), by + bh - 1);
        }
        if (!lt) {
          ctx.moveTo(bx + 1, by + (up ? 0 : 4));
          ctx.lineTo(bx + 1, by + bh - (dn ? 0 : 4));
        }
        if (!rt) {
          ctx.moveTo(bx + bw - 1, by + (up ? 0 : 4));
          ctx.lineTo(bx + bw - 1, by + bh - (dn ? 0 : 4));
        }
        ctx.stroke();

        ctx.globalAlpha = 0.24 + pulse * 0.14;
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const midX = x + CELL / 2;
        const midY = y + CELL / 2;
        if (up) { ctx.moveTo(midX, midY); ctx.lineTo(midX, y); }
        if (dn) { ctx.moveTo(midX, midY); ctx.lineTo(midX, y + CELL); }
        if (lt) { ctx.moveTo(midX, midY); ctx.lineTo(x, midY); }
        if (rt) { ctx.moveTo(midX, midY); ctx.lineTo(x + CELL, midY); }
        ctx.stroke();

        if ((up ? 1 : 0) + (dn ? 1 : 0) + (lt ? 1 : 0) + (rt ? 1 : 0) <= 1) {
          ctx.globalAlpha = 0.65 * pulse;
          ctx.fillStyle = theme.accent;
          ctx.beginPath();
          ctx.arc(midX, midY, 2.2, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawSpecialTiles(time) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = grid[r][c];
        const cx = MAP_X + (c + 0.5) * CELL;
        const cy = MAP_Y + (r + 0.5) * CELL;

        if (ch === 'W') {
          ctx.save();
          ctx.translate(cx, cy);
          const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 14);
          grad.addColorStop(0, 'rgba(120, 240, 255, 0.85)');
          grad.addColorStop(0.6, 'rgba(168, 85, 247, 0.42)');
          grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, TAU);
          ctx.fill();

          ctx.strokeStyle = '#70f2ff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, 9.5, time * 4, time * 4 + Math.PI * 1.3);
          ctx.stroke();
          ctx.strokeStyle = '#d08aff';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, 6, -time * 5, -time * 5 + Math.PI * 1.2);
          ctx.stroke();
          ctx.restore();
        } else if (ch === '>' || ch === '<' || ch === '^' || ch === 'v') {
          const angle = ch === '>' ? 0 : ch === 'v' ? Math.PI / 2 : ch === '<' ? Math.PI : -Math.PI / 2;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle);
          roundedRect(-12, -12, 24, 24, 6);
          ctx.fillStyle = 'rgba(32, 180, 210, 0.2)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(112, 245, 255, 0.48)';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          const shift = ((time * 14) % 8) - 4;
          ctx.strokeStyle = '#72f7ff';
          ctx.lineWidth = 2.1;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const off of [-4, 2]) {
            const ox = off + shift * 0.45;
            ctx.beginPath();
            ctx.moveTo(ox - 3, -5.5);
            ctx.lineTo(ox + 3, 0);
            ctx.lineTo(ox - 3, 5.5);
            ctx.stroke();
          }
          ctx.restore();
        } else if (ch === 'L') {
          const horiz = (c > 0 && grid[r][c - 1] === '#') && (c < COLS - 1 && grid[r][c + 1] === '#');
          ctx.save();
          ctx.translate(cx, cy);
          if (!horiz) ctx.rotate(Math.PI / 2);

          ctx.fillStyle = '#ffd666';
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(side * 12, 0, 3.2, 0, TAU);
            ctx.fill();
          }

          if (laserState === 'closed') {
            ctx.strokeStyle = 'rgba(255, 72, 102, 0.42)';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(-11, 0);
            ctx.lineTo(11, 0);
            ctx.stroke();

            ctx.strokeStyle = '#ff4d6d';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-11, 0);
            ctx.lineTo(11, 0);
            ctx.stroke();

            ctx.strokeStyle = '#fff0f3';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(-11, 0);
            ctx.lineTo(11, 0);
            ctx.stroke();
          } else if (laserState === 'warn') {
            if (Math.floor(time * 14) % 2 === 0) {
              ctx.strokeStyle = '#ffd666';
              ctx.lineWidth = 2;
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(-11, 0);
              ctx.lineTo(11, 0);
              ctx.stroke();
              ctx.setLineDash([]);
            }
          } else {
            ctx.strokeStyle = 'rgba(75, 247, 200, 0.25)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([2, 4]);
            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.lineTo(10, 0);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.restore();
        }
      }
    }
  }

  function drawDotsAndRelic(time) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const d = dots[r][c];
        if (!d) continue;
        const cx = MAP_X + (c + 0.5) * CELL;
        const cy = MAP_Y + (r + 0.5) * CELL;

        if (d === 1) {
          const glow = 0.72 + Math.sin(time * 4 + c * 0.7 + r * 0.5) * 0.28;
          ctx.fillStyle = feverActive
            ? 'rgba(114, 247, 255, ' + (0.35 * glow).toFixed(2) + ')'
            : 'rgba(120, 255, 224, ' + (0.24 * glow).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(cx, cy, feverActive ? 6.0 : 5.2, 0, TAU);
          ctx.fill();

          ctx.fillStyle = feverActive ? '#fff7c2' : '#e8fff7';
          ctx.beginPath();
          ctx.arc(cx, cy, 2.7, 0, TAU);
          ctx.fill();
        } else if (d === 2) {
          const pulse = 1 + Math.sin(time * 6.5) * 0.16;
          const aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, 13 * pulse);
          aura.addColorStop(0, 'rgba(255, 232, 128, 0.95)');
          aura.addColorStop(0.55, 'rgba(75, 247, 200, 0.42)');
          aura.addColorStop(1, 'rgba(75, 247, 200, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(cx, cy, 13 * pulse, 0, TAU);
          ctx.fill();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(time * 1.4);
          ctx.beginPath();
          ctx.moveTo(0, -7.2 * pulse);
          ctx.lineTo(6.2 * pulse, 0);
          ctx.lineTo(0, 7.2 * pulse);
          ctx.lineTo(-6.2 * pulse, 0);
          ctx.closePath();
          ctx.fillStyle = '#ffd666';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    if (relic) {
      if (relic.timer < 3 && Math.floor(time * 12) % 2 === 0) return;
      const rx = MAP_X + (relic.c + 0.5) * CELL;
      const ry = MAP_Y + (relic.r + 0.5) * CELL + Math.sin(time * 5.5) * 2.5;
      const aura = ctx.createRadialGradient(rx, ry, 2, rx, ry, 18);
      aura.addColorStop(0, 'rgba(255, 230, 102, 0.95)');
      aura.addColorStop(0.55, 'rgba(255, 166, 43, 0.35)');
      aura.addColorStop(1, 'rgba(255, 166, 43, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(rx, ry, 18, 0, TAU);
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = time * 2.2 + (i * Math.PI) / 8;
        const rad = i % 2 === 0 ? 10.5 : 5.2;
        const px = rx + Math.cos(a) * rad;
        const py = ry + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#ffd666';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rx, ry, 3.6, 0, TAU);
      ctx.fillStyle = '#4bf7c8';
      ctx.fill();
    }
  }

  function drawGhost(g, time) {
    const pos = cellToPx(g.x, g.y);
    const r = 11.5;
    const hover = Math.sin(time * 7 + g.index * 1.5) * 1.6;
    const x = pos.x;
    const y = pos.y + hover;

    ctx.save();
    ctx.translate(x, y);

    if (g.state === 'eaten') {
      drawGhostEyes(r, g.dx, g.dy, false);
      ctx.restore();
      return;
    }

    const fright = g.state === 'frightened';
    const warnBlink = fright && superTimer < 2.0 && Math.floor(time * 12) % 2 === 0;
    const bodyCol = fright ? (warnBlink ? '#e8f4ff' : '#256bff') : g.color;
    const strokeCol = fright ? (warnBlink ? '#4895ff' : '#80c8ff') : g.accent;

    const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, r * 1.7);
    aura.addColorStop(0, bodyCol + '66');
    aura.addColorStop(1, bodyCol + '00');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.7, 0, TAU);
    ctx.fill();

    ctx.beginPath();
    if (g.shape === 'diamond') {
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(r * 1.02, -r * 0.05);
      ctx.lineTo(r * 0.78, r * 0.96);
      ctx.lineTo(0, r * 0.65);
      ctx.lineTo(-r * 0.78, r * 0.96);
      ctx.lineTo(-r * 1.02, -r * 0.05);
    } else if (g.shape === 'hex') {
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * TAU) / 6;
        const px = Math.cos(a) * r * 1.06;
        const py = Math.sin(a) * r * 1.06;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    } else if (g.shape === 'oct') {
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * TAU) / 8;
        const px = Math.cos(a) * r * 1.06;
        const py = Math.sin(a) * r * 1.06;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    } else {
      ctx.arc(0, -r * 0.12, r * 0.96, Math.PI, 0);
      ctx.lineTo(r * 0.96, r * 0.96);
      ctx.lineTo(r * 0.45, r * 0.66);
      ctx.lineTo(0, r * 0.98);
      ctx.lineTo(-r * 0.45, r * 0.66);
      ctx.lineTo(-r * 0.96, r * 0.96);
    }
    ctx.closePath();
    ctx.fillStyle = bodyCol;
    ctx.fill();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Mahkota emas untuk Penjaga Boss di Lv 10, 20, 30, 40, 50
    if (g.bossGuard && !fright) {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.moveTo(-6, -r - 1);
      ctx.lineTo(-4, -r - 6);
      ctx.lineTo(0, -r - 3);
      ctx.lineTo(4, -r - 6);
      ctx.lineTo(6, -r - 1);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath();
    ctx.arc(0, -r * 0.35, r * 0.45, Math.PI, 0);
    ctx.fill();

    drawGhostEyes(r, g.dx, g.dy, fright, warnBlink);

    if (fright) {
      ctx.strokeStyle = warnBlink ? '#1d4ed8' : '#e0f4ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5, 4.5);
      ctx.lineTo(-2.5, 2.8);
      ctx.lineTo(0, 4.5);
      ctx.lineTo(2.5, 2.8);
      ctx.lineTo(5, 4.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawGhostEyes(r, dx, dy, fright, warnBlink) {
    const lx = dx * 2.2;
    const ly = dy * 2.2;
    for (const side of [-1, 1]) {
      const ex = side * r * 0.34;
      const ey = -r * 0.16;
      ctx.beginPath();
      ctx.ellipse(ex, ey, r * 0.23, r * 0.27, 0, 0, TAU);
      ctx.fillStyle = fright ? (warnBlink ? '#256bff' : '#d8f0ff') : '#ffffff';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex + lx, ey + ly, r * 0.11, 0, TAU);
      ctx.fillStyle = fright ? (warnBlink ? '#ffffff' : '#102050') : '#0b1428';
      ctx.fill();
    }
  }

  function drawTopBar(time) {
    const lv = LEVELS[currentLevelIdx];
    roundedRect(14, 6, W - 28, 26, 8);
    ctx.fillStyle = 'rgba(9, 24, 44, 0.9)';
    ctx.fill();
    ctx.strokeStyle = feverActive ? '#72f7ff' : lv.boss ? '#ffe066' : 'rgba(75, 247, 200, 0.34)';
    ctx.lineWidth = feverActive || lv.boss ? 1.8 : 1.2;
    ctx.stroke();

    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lv.boss ? '#ffe066' : '#e8fff7';
    const prefix = lv.boss ? 'BOSS ' + (currentLevelIdx + 1) + '. ' : (currentLevelIdx + 1) + '. ';
    ctx.fillText(prefix + lv.name, 24, 19);

    ctx.textAlign = 'right';
    if (superTimer > 0) {
      ctx.fillStyle = '#ffe07a';
      ctx.fillText('LENTERA SUPER ' + superTimer.toFixed(1) + 'd', W - 24, 19);
    } else if (feverActive) {
      ctx.fillStyle = '#72f7ff';
      ctx.fillText('DEMAM NEON 2× (' + rushStreak + ')', W - 24, 19);
    } else if (relic) {
      ctx.fillStyle = '#ffd666';
      ctx.fillText('RELIK BONUS ' + Math.ceil(relic.timer) + 'd!', W - 24, 19);
    } else {
      ctx.fillStyle = '#70ffda';
      ctx.fillText('Cahaya: ' + (totalDots - dotsRemaining) + '/' + totalDots, W - 24, 19);
    }
  }

  function drawControlDeck(time) {
    roundedRect(14, 554, W - 28, 118, 14);
    ctx.fillStyle = 'rgba(8, 21, 40, 0.92)';
    ctx.fill();
    ctx.strokeStyle = feverActive ? 'rgba(114, 247, 255, 0.65)' : 'rgba(75, 247, 200, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // 1. D-Pad
    for (const key of Object.keys(DPAD)) {
      const b = DPAD[key];
      const active = pressedBtn === b.dir || (player && player.nextDir && player.nextDir.dx === DIRS[b.dir].dx && player.nextDir.dy === DIRS[b.dir].dy);
      roundedRect(b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = active ? 'rgba(46, 242, 184, 0.28)' : 'rgba(16, 38, 68, 0.9)';
      ctx.fill();
      ctx.strokeStyle = active ? '#4bf7c8' : 'rgba(112, 214, 196, 0.42)';
      ctx.lineWidth = active ? 2 : 1.3;
      ctx.stroke();

      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = active ? '#ffffff' : '#9eead8';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    }

    ctx.beginPath();
    ctx.arc(115, 614, 11, 0, TAU);
    ctx.fillStyle = 'rgba(75, 247, 200, 0.14)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(115, 614, 4, 0, TAU);
    ctx.fillStyle = feverActive ? '#72f7ff' : '#4bf7c8';
    ctx.fill();

    // 2. Panel status tengah (Progres + Demam Neon / Laser)
    const mx = 222;
    const mw = 114;
    roundedRect(mx, 566, mw, 94, 10);
    ctx.fillStyle = 'rgba(13, 31, 56, 0.85)';
    ctx.fill();
    ctx.strokeStyle = feverActive ? 'rgba(114, 247, 255, 0.65)' : 'rgba(255, 214, 102, 0.26)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const pct = totalDots > 0 ? (totalDots - dotsRemaining) / totalDots : 0;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = feverActive ? '#72f7ff' : '#b4dcd3';
    ctx.fillText(feverActive ? 'DEMAM 2×' : 'PROGRES', mx + mw / 2, 582);

    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = feverActive ? '#ffe066' : '#70ffda';
    ctx.fillText(Math.round(pct * 100) + '%', mx + mw / 2, 601);

    roundedRect(mx + 12, 614, mw - 24, 9, 4.5);
    ctx.fillStyle = 'rgba(7, 18, 34, 0.9)';
    ctx.fill();
    if (pct > 0) {
      roundedRect(mx + 12, 614, Math.max(8, (mw - 24) * pct), 9, 4.5);
      const pg = ctx.createLinearGradient(mx + 12, 0, mx + mw - 12, 0);
      pg.addColorStop(0, feverActive ? '#72f7ff' : '#2ce6b5');
      pg.addColorStop(1, '#ffd666');
      ctx.fillStyle = pg;
      ctx.fill();
    }

    ctx.font = '600 10px system-ui, sans-serif';
    if (superTimer > 0) {
      ctx.fillStyle = '#ffe07a';
      ctx.fillText('BURU PENJAGA!', mx + mw / 2, 642);
    } else if (feverActive) {
      ctx.fillStyle = '#72f7ff';
      ctx.fillText('KILAT CEPAT ×1.75', mx + mw / 2, 642);
    } else if (laserCells.length > 0) {
      ctx.fillStyle = laserState === 'closed' ? '#ff6b86' : laserState === 'warn' ? '#ffd666' : '#4bf7c8';
      ctx.fillText(laserState === 'closed' ? 'LASER TUTUP' : laserState === 'warn' ? 'LASER SIAGA' : 'LASER AMAN', mx + mw / 2, 642);
    } else {
      ctx.fillStyle = '#9ac9bf';
      ctx.fillText('USAP / WASD', mx + mw / 2, 642);
    }

    // 3. Tombol Phase Dash (KILAT)
    const dashReady = player && player.dashCd <= 0 && player.dashTimer <= 0;
    const dashActive = player && player.dashTimer > 0;
    const cdRatio = player ? Math.max(0, Math.min(1, 1 - player.dashCd / diff.dashCooldown)) : 1;

    ctx.save();
    ctx.translate(DASH_BTN.cx, DASH_BTN.cy);

    if (dashReady || dashActive) {
      const pulse = 1 + Math.sin(time * 6) * 0.08;
      const g = ctx.createRadialGradient(0, 0, 14, 0, 0, DASH_BTN.r * 1.25 * pulse);
      g.addColorStop(0, dashActive ? 'rgba(112, 255, 255, 0.55)' : 'rgba(46, 242, 184, 0.36)');
      g.addColorStop(1, 'rgba(46, 242, 184, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, DASH_BTN.r * 1.25 * pulse, 0, TAU);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(0, 0, DASH_BTN.r - 4, 0, TAU);
    ctx.fillStyle = dashActive ? '#17758a' : dashReady ? '#113c54' : '#0b1e36';
    ctx.fill();
    ctx.strokeStyle = dashActive ? '#8efeff' : dashReady ? '#4bf7c8' : 'rgba(130, 175, 185, 0.35)';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.strokeStyle = dashActive ? '#ffe07a' : feverActive ? '#72f7ff' : dashReady ? '#ffd666' : '#3cc8b0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, DASH_BTN.r, -Math.PI / 2, -Math.PI / 2 + TAU * cdRatio);
    ctx.stroke();

    ctx.fillStyle = dashReady || dashActive ? '#ffe07a' : '#789bb0';
    ctx.beginPath();
    ctx.moveTo(2, -24);
    ctx.lineTo(-9, -6);
    ctx.lineTo(-1, -6);
    ctx.lineTo(-5, 9);
    ctx.lineTo(10, -10);
    ctx.lineTo(2, -10);
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = dashReady || dashActive ? '#ffffff' : '#8cb0c2';
    ctx.fillText(dashActive ? 'AKTIF!' : dashReady ? 'KILAT' : player.dashCd.toFixed(1) + 'd', 0, 21);

    ctx.font = '600 9px system-ui, sans-serif';
    ctx.fillStyle = '#9ec5be';
    ctx.fillText('SPASI', 0, 33);

    ctx.restore();
  }

  function render(time) {
    const lv = LEVELS[currentLevelIdx];
    const theme = lv.theme;

    ctx.save();
    if (shakeTimer > 0) {
      const sx = Math.sin(time * 70) * shakeAmp * (shakeTimer / 0.28);
      const sy = Math.cos(time * 82) * shakeAmp * (shakeTimer / 0.28);
      ctx.translate(sx, sy);
    }

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, theme.bg1);
    bg.addColorStop(0.65, theme.bg2);
    bg.addColorStop(1, '#06101f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Aura tepi peta saat Demam Neon menyala!
    if (feverGlow > 0.04) {
      ctx.save();
      ctx.globalAlpha = feverGlow * (0.45 + 0.25 * Math.sin(time * 8));
      roundedRect(MAP_X - 5, MAP_Y - 5, COLS * CELL + 10, ROWS * CELL + 10, 12);
      ctx.strokeStyle = '#72f7ff';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    roundedRect(MAP_X - 2, MAP_Y - 2, COLS * CELL + 4, ROWS * CELL + 4, 10);
    ctx.fillStyle = 'rgba(5, 14, 28, 0.72)';
    ctx.fill();

    ctx.strokeStyle = 'rgba(75, 247, 200, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      const gx = MAP_X + c * CELL;
      ctx.moveTo(gx, MAP_Y);
      ctx.lineTo(gx, MAP_Y + ROWS * CELL);
    }
    for (let r = 1; r < ROWS; r++) {
      const gy = MAP_Y + r * CELL;
      ctx.moveTo(MAP_X, gy);
      ctx.lineTo(MAP_X + COLS * CELL, gy);
    }
    ctx.stroke();

    for (const f of fireflies) {
      const fx = f.x + Math.sin(time * f.speed + f.phase) * 10;
      const fy = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 8;
      const alpha = 0.12 + (Math.sin(time * 2.5 + f.phase) + 1) * 0.12;
      ctx.fillStyle = 'rgba(136, 255, 224, ' + alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(fx, fy, f.r, 0, TAU);
      ctx.fill();
    }

    drawWalls(time, theme);
    drawSpecialTiles(time);
    drawDotsAndRelic(time);

    for (const p of particles) {
      if (activeSkin && activeSkin.drawSpark) {
        activeSkin.drawSpark(ctx, p);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    for (const g of ghosts) {
      drawGhost(g, time);
    }

    if (player) {
      const pos = cellToPx(player.x, player.y);
      const opts = {
        dash: player.dashTimer > 0,
        super: superTimer > 0,
        fever: feverActive,
        invuln: player.invulnTimer > 0,
        chomp: player.chompTimer > 0 ? player.chompTimer / 0.22 : 0,
      };
      // Ekor cahaya ekstra menyala saat Demam Neon aktif
      if (feverGlow > 0.05 && player.trail.length > 1) {
        ctx.save();
        for (let i = 0; i < player.trail.length; i++) {
          const tp = player.trail[i];
          const frac = (i + 1) / player.trail.length;
          ctx.globalAlpha = frac * 0.42 * feverGlow;
          ctx.fillStyle = i % 2 === 0 ? '#72f7ff' : '#ffe066';
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, 3 + frac * 7, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
      if (activeSkin && activeSkin.drawTrail) {
        activeSkin.drawTrail(ctx, player.trail, 11.5, time, opts);
      }
      if (activeSkin && activeSkin.drawPlayer) {
        activeSkin.drawPlayer(ctx, pos.x, pos.y, 11.5, player.faceX, player.faceY, time, opts);
      } else {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 11.5, 0, TAU);
        ctx.fillStyle = '#4bf7c8';
        ctx.fill();
      }
    }

    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.fillStyle = '#051224';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    drawTopBar(time);
    drawControlDeck(time);

    ctx.restore();
  }

  /* ---------- AI ----------
     Tiap masuk kotak baru (atau tertahan di tempat): sebar jalur ke seluruh labirin lewat kotak yang aman dari penjaga, lalu menuju butir terdekat.
     margin: selisih waktu minimal terhadap penjaga di tiap kotak (detik). blind: peluang lupa melihat penjaga.
     stray: peluang salah belok. rest: peluang berhenti berpikir sebentar. dash: Lompat Kilat saat terjepit.
     hunt: 1 mengejar penjaga yang ketakutan, 2 juga menyimpan Lentera Super sampai penjaga berkumpul. */
  const BRAIN = {
    easy: { margin: 0.02, blind: 0.5, stray: 0.34, rest: 0.18, dash: 0.15, hunt: 0 },
    medium: { margin: 0.15, blind: 0.12, stray: 0.1, rest: 0.05, dash: 0.6, hunt: 1 },
    hard: { margin: 0.18, blind: 0.01, stray: 0.008, rest: 0.02, dash: 1, hunt: 2 },
  };
  const NAMES = Object.keys(DIRS);
  const brain = { cell: '', rest: 0, stay: 0 };
  const cellOf = (who) => [clampCell(who.x, COLS), clampCell(who.y, ROWS)];
  const clampCell = (value, size) => Math.max(0, Math.min(size - 1, Math.floor(value)));

  const dotAt = (i) => dots[Math.floor(i / COLS)][i % COLS];

  /** Jarak dari satu kotak ke semua kotak lain. allow(kotak, langkah) menyaring kotak yang boleh dilewati. */
  function spread([c0, r0], allow) {
    const steps = new Int16Array(COLS * ROWS).fill(-1);
    const from = new Int16Array(COLS * ROWS).fill(-1);
    const line = [r0 * COLS + c0];
    steps[line[0]] = 0;
    for (const i of line) {
      const c = i % COLS;
      const r = Math.floor(i / COLS);
      for (const d of DIR_LIST) {
        if (!canEnterCell(c + d.dx, r + d.dy, c, r, true, false)) continue;
        const next = (r + d.dy) * COLS + ((c + d.dx + COLS) % COLS);
        if (steps[next] >= 0 || (allow && !allow(next, steps[i] + 1))) continue;
        steps[next] = steps[i] + 1;
        from[next] = i;
        line.push(next);
      }
    }
    return { steps, from, line };
  }

  /** Detik tercepat penjaga mana pun sampai di tiap kotak. */
  function guardTimes() {
    const pace = (LEVELS[currentLevelIdx].ghostSpeed || 3.8) * diff.ghostMult;
    const times = new Float32Array(COLS * ROWS).fill(99);
    for (const g of ghosts) {
      if (g.state !== 'active') continue;
      const { steps } = spread(cellOf(g));
      for (let i = 0; i < times.length; i++) if (steps[i] >= 0) times[i] = Math.min(times[i], g.releaseTimer + (steps[i] - 0.6) / pace);
    }
    return times;
  }

  /** Kotak tujuan: penjaga yang ketakutan, relik, atau butir terdekat yang jalurnya aman. */
  function chooseCell(map, mind) {
    if (mind.hunt && superTimer > 0.8) {
      let near = null;
      for (const g of ghosts) {
        const [c, r] = cellOf(g);
        const steps = map.steps[r * COLS + c];
        if (g.state === 'frightened' && steps > 0 && steps < Math.min(9, superTimer * 4) && (!near || steps < near.steps)) near = { steps, i: r * COLS + c };
      }
      if (near) return near.i;
    }
    if (relic && mind.hunt && map.steps[relic.r * COLS + relic.c] > 0) return relic.r * COLS + relic.c;
    const left = map.line.filter((i) => map.steps[i] > 0 && dotAt(i) > 0);
    if (mind.hunt < 2 || superTimer > 0) return left[0];
    const lantern = left.find((i) => dotAt(i) === 2);
    const crowd = ghosts.filter((g) => g.state === 'active' && Math.hypot(g.x - player.x, g.y - player.y) < 6).length;
    if (lantern !== undefined && crowd > 1 && map.steps[lantern] < 7) return lantern;
    return left.find((i) => dotAt(i) === 1) || lantern;
  }

  function think(dt, ai) {
    const mind = BRAIN[ai.level];
    if (readyFreeze > 0 || !player) {
      brain.cell = '';
      brain.rest = 0;
      return;
    }
    if ((brain.rest -= dt) > 0) return;
    const [c, r] = cellOf(player);
    const key = c + ',' + r + (superTimer > 0 ? 's' : '');
    const guards = ghosts.filter((g) => g.state === 'active' && Math.hypot(g.x - player.x, g.y - player.y) < 2.4);
    brain.stay += dt;
    if (key === brain.cell && brain.stay < 0.25 && !(guards.length && mind.margin > 0.1)) return;
    brain.cell = key;
    brain.stay = 0;
    if (ai.rand() < mind.rest) {
      brain.rest = 0.25 + ai.rand() * 0.35;
      return;
    }
    const open = NAMES.filter((name) => canEnterCell(c + DIRS[name].dx, r + DIRS[name].dy, c, r, true, false));
    if (ai.rand() < mind.stray) {
      setDesiredDir(open[Math.floor(ai.rand() * open.length)]);
      return;
    }

    const times = guardTimes();
    const lazy = ai.rand() < mind.blind;
    const safe = (i, steps) => lazy || times[i] > steps / PLAYER_BASE_SPEED + mind.margin;
    const map = spread([c, r], safe);
    let to = chooseCell(map, mind);
    if (to === undefined) {
      to = map.line.reduce((best, i) => (times[i] - map.steps[i] * 0.05 > times[best] - map.steps[best] * 0.05 ? i : best), map.line[0]);
      if (guards.length && map.line.length < 6 && player.invulnTimer <= 0 && ai.rand() < mind.dash) ai.press('Space');
    }
    while (map.steps[to] > 1) to = map.from[to];
    const dc = ((to % COLS) - c + COLS + 1) % COLS - 1;
    const dr = Math.floor(to / COLS) - r;
    const name = NAMES.find((item) => DIRS[item].dx === dc && DIRS[item].dy === dr);
    if (name) setDesiredDir(name);
  }
  if (Supis.bot) shell.bot(think);

  /* ---------- Inisialisasi ---------- */
  loadLevel(0, false);
  shell.loop(update, render);
  shell.ready();
})();
