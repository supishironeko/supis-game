/* Ludo Raja - Duel klasik satu papan dan kampanye Kartu Kekuatan Raja. */
(function () {
  'use strict';

  /* ---------- Konstanta Papan 15x15 & Tata Letak Kanvas ---------- */
  const W = 480;
  const H = 660;
  const BOARD_X = 15;
  const BOARD_Y = 56;
  const CELL = 30;
  const BOARD_SIZE = CELL * 15; // 450

  // Area tombol bawah (besar >= 44px di HP untuk main 1 tangan)
  const DICE_BOX = { x: 16, y: 518, w: 148, h: 130 };
  const STATUS_BOX = { x: 174, y: 518, w: 290, h: 36 };
  const CARD_SLOTS = [
    { x: 174, y: 560, w: 140, h: 88 },
    { x: 324, y: 560, w: 140, h: 88 },
  ];

  // 52 petak jalur luar searah jarum jam, mulai dari Start Seat 0 (Biru, Kiri Bawah) di (6, 13)
  const TRACK = [
    [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
    [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    [0, 7],
    [0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
    [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
    [7, 0],
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
    [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
    [14, 7],
    [14, 8], [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
    [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
    [7, 14],
    [6, 14],
  ];

  const HOME_LANES = [
    [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], // Seat 0: Biru (bawah -> tengah)
    [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],     // Seat 1: Merah (kiri -> tengah)
    [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],     // Seat 2: Hijau (atas -> tengah)
    [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]], // Seat 3: Emas (kanan -> tengah)
  ];

  const FINISH_SPOTS = [
    [[6.65, 8.22], [7.0, 8.38], [7.35, 8.22], [7.0, 7.95]], // Seat 0 bawah segitiga
    [[5.78, 6.65], [5.62, 7.0], [5.78, 7.35], [6.05, 7.0]], // Seat 1 kiri segitiga
    [[6.65, 5.78], [7.0, 5.62], [7.35, 5.78], [7.0, 6.05]], // Seat 2 atas segitiga
    [[8.22, 6.65], [8.38, 7.0], [8.22, 7.35], [7.95, 7.0]], // Seat 3 kanan segitiga
  ];

  const BASE_RECTS = [
    { col: 0, row: 9 }, // Seat 0: Kiri Bawah (Pemain)
    { col: 0, row: 0 }, // Seat 1: Kiri Atas
    { col: 9, row: 0 }, // Seat 2: Kanan Atas
    { col: 9, row: 9 }, // Seat 3: Kanan Bawah
  ];

  const BASE_OFFSETS = [
    [1.85, 2.25],
    [4.15, 2.25],
    [1.85, 4.15],
    [4.15, 4.15],
  ];

  const SEAT_START = [0, 13, 26, 39];
  const SAFE_TRACK = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const ALL_GOLD_TILES = [4, 17, 30, 43];
  const ALL_WIND_TILES = [6, 19, 32, 45];
  const ALL_PORTAL_TILES = [10, 23, 36, 49];

  const SEAT_PALETTES = [
    { name: 'Biru',  light: '#7eb2ff', main: '#2e6ee6', dark: '#143885', tint: '#dce9ff', text: '#0f2861' },
    { name: 'Merah', light: '#ff8a95', main: '#d93848', dark: '#7a1220', tint: '#ffe0e4', text: '#6e0d1a' },
    { name: 'Hijau', light: '#6be39f', main: '#239e5b', dark: '#0d522c', tint: '#dcf7e7', text: '#0c4727' },
    { name: 'Emas',  light: '#ffe07d', main: '#d99216', dark: '#734804', tint: '#fff2cc', text: '#5c3800' },
  ];

  const TRAIT_INFO = {
    player:    { label: 'KAMU',    desc: 'Pemain' },
    hunter:    { label: 'PEMBURU', desc: 'Suka memukul lawan' },
    runner:    { label: 'PELARI',  desc: 'Kejar garis rumah' },
    guardian:  { label: 'PENJAGA', desc: 'Cari petak aman' },
    tactician: { label: 'TAKTIS',  desc: 'Hitung ancaman' },
  };

  const CARDS = {
    boost:  { id: 'boost',  name: 'Dorong +2',  short: '+2 LANGKAH', desc: 'Tambah +2 dadu',  bg: '#cf6d17', rim: '#ffd98a', text: '#fff8e8' },
    shield: { id: 'shield', name: 'Perisai',    short: 'PERISAI',    desc: 'Kebal 1 putaran', bg: '#1e6bd6', rim: '#a8d5ff', text: '#f2f9ff' },
    reroll: { id: 'reroll', name: 'Dadu Ulang', short: 'GULING LAGI',desc: 'Lempar dadu lagi',bg: '#158a66', rim: '#9ef2d6', text: '#effffa' },
    flash:  { id: 'flash',  name: 'Kilat Raja', short: 'KILAT +4',   desc: 'Keluar / +4',     bg: '#7d39b8', rim: '#e3baff', text: '#faf2ff' },
  };

  const CHAPTER_INFO = [
    null,
    { title: 'Halaman Istana',  rule: 'Bintang Aman & Dorong +2',  accent: '#d9a441', banner: '#1b3d7a' },
    { title: 'Pasar Rempah',    rule: 'Petak Emas Isi Kartu',      accent: '#e69b2e', banner: '#6b3614' },
    { title: 'Medan Badai',     rule: 'Angin Dorong +4 Langkah',   accent: '#4dc4e8', banner: '#134663' },
    { title: 'Benteng Cakra',   rule: 'Portal +6 & Taruhan Pukul', accent: '#c97dff', banner: '#3c1f6b' },
    { title: 'Singgasana Raja', rule: 'Aturan Lengkap Turnamen',   accent: '#ffd447', banner: '#16204f' },
  ];

  const WIND_BOOST = 4;
  const PORTAL_BOOST = 6;

  /* ---------- Dadu 100% Adil (Dipakai Bersama Pemain & Semua AI) ---------- */
  function rollFairDie(random = Math.random) {
    return Math.floor(random() * 6) + 1;
  }

  /* ---------- Definisi 50 Level Campaign (5 Babak, Bos di 10/20/30/40/50) ---------- */
  function makeLevel(def) {
    const ch = Math.ceil(def.level / 10);
    const isBoss = def.level % 10 === 0;
    const seats = [{ seat: 0, name: 'Kamu', trait: 'player', skill: 1, boss: false }];
    for (let i = 0; i < def.foes.length; i++) {
      const f = def.foes[i];
      seats.push({
        seat: f.seat,
        name: f.name,
        trait: f.trait,
        skill: f.skill,
        boss: Boolean(f.boss),
        extraCard: f.extraCard || null,
      });
    }
    return {
      level: def.level,
      chapter: ch,
      isBoss,
      name: def.name,
      goal: def.goal,
      seats,
      tokens: def.tokens,
      startOut: def.startOut,
      exitRolls: def.exitRolls,
      goldTiles: def.goldTiles,
      windTiles: def.windTiles || [],
      portalTiles: def.portalTiles || [],
      captureBounty: Boolean(def.captureBounty),
      cardPool: def.cardPool,
      startCards: def.startCards,
      parTurns: def.parTurns,
      star3Score: def.star3Score,
    };
  }

  const campaign = [
    /* ===== BABAK 1: HALAMAN ISTANA (Lv 1-10) ===== */
    makeLevel({
      level: 1, name: 'Teras Pertama',
      goal: 'Pulangkan 2 bidak birumu lebih dulu. Dadu 5 atau 6 bisa mengeluarkan bidak.',
      tokens: 2, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 30], cardPool: ['boost'], startCards: ['boost'],
      parTurns: 24, star3Score: 2400,
      foes: [{ seat: 2, name: 'Prajurit', trait: 'runner', skill: 0.32 }],
    }),
    makeLevel({
      level: 2, name: 'Bintang Pelindung',
      goal: 'Manfaatkan petak Bintang Aman agar bidakmu tidak bisa dipukul lawan.',
      tokens: 2, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 30], cardPool: ['boost'], startCards: ['boost'],
      parTurns: 24, star3Score: 2500,
      foes: [{ seat: 2, name: 'Penjaga', trait: 'guardian', skill: 0.36 }],
    }),
    makeLevel({
      level: 3, name: 'Langkah Dorong',
      goal: 'Aktifkan kartu Dorong +2 untuk melompat tepat memukul lawan atau masuk rumah.',
      tokens: 2, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 30], cardPool: ['boost'], startCards: ['boost'],
      parTurns: 25, star3Score: 2600,
      foes: [{ seat: 2, name: 'Pemburu', trait: 'hunter', skill: 0.38 }],
    }),
    makeLevel({
      level: 4, name: 'Lomba Dua Bidak',
      goal: 'Kalahkan Pelari cepat di halaman istana dengan ritme lemparan yang efisien.',
      tokens: 2, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 17, 30, 43], cardPool: ['boost', 'reroll'], startCards: ['boost'],
      parTurns: 25, star3Score: 2650,
      foes: [{ seat: 2, name: 'Kurir', trait: 'runner', skill: 0.42 }],
    }),
    makeLevel({
      level: 5, name: 'Tiga Pasukan',
      goal: 'Kini ada 3 bidak per kubu. Gunakan kartu Dadu Ulang saat hasil kurang pas.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 17, 30, 43], cardPool: ['boost', 'reroll'], startCards: ['reroll'],
      parTurns: 32, star3Score: 3000,
      foes: [{ seat: 2, name: 'Pengawal', trait: 'guardian', skill: 0.44 }],
    }),
    makeLevel({
      level: 6, name: 'Serbuan Taman',
      goal: 'Waspadai Pemburu yang agresif mengejar bidakmu di jalur tengah.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 17, 30, 43], cardPool: ['boost', 'reroll'], startCards: ['boost'],
      parTurns: 33, star3Score: 3100,
      foes: [{ seat: 2, name: 'Pengintai', trait: 'hunter', skill: 0.48 }],
    }),
    makeLevel({
      level: 7, name: 'Gerbang Perisai',
      goal: 'Kartu Perisai hadir! Lindungi bidak unggulanmu selama satu putaran penuh.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 17, 30, 43], cardPool: ['boost', 'reroll', 'shield'], startCards: ['shield'],
      parTurns: 33, star3Score: 3150,
      foes: [{ seat: 2, name: 'Ksatria', trait: 'hunter', skill: 0.5 }],
    }),
    makeLevel({
      level: 8, name: 'Duel Pelataran',
      goal: 'Tandingi kecermatan lawan Taktis pertama di halaman istana.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 17, 30, 43], cardPool: ['boost', 'reroll', 'shield'], startCards: ['boost'],
      parTurns: 34, star3Score: 3200,
      foes: [{ seat: 2, name: 'Ahli Taktik', trait: 'tactician', skill: 0.52 }],
    }),
    makeLevel({
      level: 9, name: 'Tiga Sudut Istana',
      goal: 'Pertarungan 3 kubu pertama! Jaga jarak dari dua lawan sekaligus.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 17, 30, 43], cardPool: ['boost', 'reroll', 'shield'], startCards: ['boost'],
      parTurns: 35, star3Score: 3300,
      foes: [
        { seat: 1, name: 'Pelari Merah', trait: 'runner', skill: 0.45 },
        { seat: 2, name: 'Penjaga Hijau', trait: 'guardian', skill: 0.48 },
      ],
    }),
    makeLevel({
      level: 10, name: 'Duel Panglima',
      goal: 'BOS BABAK 1: Kalahkan Panglima Istana dan pengawalnya untuk merebut panji babak 1.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: [4, 17, 30, 43], cardPool: ['boost', 'reroll', 'shield'], startCards: ['boost', 'shield'],
      parTurns: 36, star3Score: 3600,
      foes: [
        { seat: 1, name: 'Pengawal', trait: 'hunter', skill: 0.52 },
        { seat: 2, name: 'Panglima', trait: 'tactician', skill: 0.62, boss: true, extraCard: 'boost' },
      ],
    }),

    /* ===== BABAK 2: PASAR REMPAH (Lv 11-20) ===== */
    makeLevel({
      level: 11, name: 'Lorong Kayu Manis',
      goal: 'Singgahi 4 Petak Emas Pasar Rempah untuk terus mengisi slot kartu kekuatanmu.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield'], startCards: ['boost'],
      parTurns: 34, star3Score: 3250,
      foes: [
        { seat: 1, name: 'Pedagang', trait: 'runner', skill: 0.5 },
        { seat: 2, name: 'Penimbang', trait: 'guardian', skill: 0.52 },
      ],
    }),
    makeLevel({
      level: 12, name: 'Kios Cengkeh',
      goal: 'Lawan Pemburu dan Pelari berebut petak emas. Pukul lawan saat lengah.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield'], startCards: ['reroll'],
      parTurns: 34, star3Score: 3300,
      foes: [
        { seat: 1, name: 'Perampas', trait: 'hunter', skill: 0.54 },
        { seat: 2, name: 'Pengantar', trait: 'runner', skill: 0.52 },
      ],
    }),
    makeLevel({
      level: 13, name: 'Kilat Rempah',
      goal: 'Kartu Kilat Raja terbuka! Keluarkan bidak instan atau melesat +4 langkah.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['flash'],
      parTurns: 33, star3Score: 3350,
      foes: [
        { seat: 1, name: 'Juru Emas', trait: 'guardian', skill: 0.55 },
        { seat: 2, name: 'Saudagar', trait: 'tactician', skill: 0.55 },
      ],
    }),
    makeLevel({
      level: 14, name: 'Gudang Lada',
      goal: 'Dua Pemburu mengintai di kanan-kiri. Pakai Perisai Emas pada momen genting.',
      tokens: 3, startOut: 1, exitRolls: [5, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['shield'],
      parTurns: 35, star3Score: 3400,
      foes: [
        { seat: 1, name: 'Pemburu Bara', trait: 'hunter', skill: 0.58 },
        { seat: 2, name: 'Pemburu Sutra', trait: 'hunter', skill: 0.56 },
      ],
    }),
    makeLevel({
      level: 15, name: 'Bazar Tengah Hari',
      goal: 'Mulai dari sini dadu 1 atau 6 bisa mengeluarkan bidak, dan dadu 6 memberi lempar lagi.',
      tokens: 3, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['flash'],
      parTurns: 35, star3Score: 3450,
      foes: [
        { seat: 1, name: 'Pelari Bazar', trait: 'runner', skill: 0.58 },
        { seat: 2, name: 'Penjaga Emas', trait: 'guardian', skill: 0.58 },
      ],
    }),
    makeLevel({
      level: 16, name: 'Dermaga Rempah',
      goal: 'Kebut 3 bidak dari dermaga sebelum duet Pelari menguasai Singgasana.',
      tokens: 3, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost'],
      parTurns: 35, star3Score: 3450,
      foes: [
        { seat: 1, name: 'Kelasi', trait: 'runner', skill: 0.6 },
        { seat: 2, name: 'Nakhoda', trait: 'runner', skill: 0.62 },
      ],
    }),
    makeLevel({
      level: 17, name: 'Timbangan Emas',
      goal: 'Duel taktis cepat 1 lawan 1 dengan 4 bidak penuh dan stok 2 kartu awal.',
      tokens: 4, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'flash'],
      parTurns: 40, star3Score: 3700,
      foes: [{ seat: 2, name: 'Bendahara', trait: 'tactician', skill: 0.66 }],
    }),
    makeLevel({
      level: 18, name: 'Pasar Malam',
      goal: 'Empat kubu berkumpul untuk pertama kali! Kelola 3 bidakmu di papan ramai.',
      tokens: 3, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['shield'],
      parTurns: 36, star3Score: 3600,
      foes: [
        { seat: 1, name: 'Lentera', trait: 'guardian', skill: 0.56 },
        { seat: 2, name: 'Kilau', trait: 'runner', skill: 0.58 },
        { seat: 3, name: 'Bara', trait: 'hunter', skill: 0.58 },
      ],
    }),
    makeLevel({
      level: 19, name: 'Gerbang Karavan',
      goal: 'Ujian terakhir pasar: rebut petak emas dari tiga ahli karavan.',
      tokens: 3, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'reroll'],
      parTurns: 36, star3Score: 3650,
      foes: [
        { seat: 1, name: 'Pengawal', trait: 'hunter', skill: 0.62 },
        { seat: 2, name: 'Pemandu', trait: 'tactician', skill: 0.64 },
        { seat: 3, name: 'Pelari Gurun', trait: 'runner', skill: 0.6 },
      ],
    }),
    makeLevel({
      level: 20, name: 'Raja Saudagar',
      goal: 'BOS BABAK 2: Tumbangkan Raja Saudagar dan dua pengawalnya di pasar emas.',
      tokens: 3, startOut: 2, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'flash'],
      parTurns: 34, star3Score: 3700,
      foes: [
        { seat: 1, name: 'Pengawal Emas', trait: 'guardian', skill: 0.62 },
        { seat: 2, name: 'Raja Saudagar', trait: 'tactician', skill: 0.72, boss: true, extraCard: 'flash' },
        { seat: 3, name: 'Pemburu Koin', trait: 'hunter', skill: 0.62 },
      ],
    }),

    /* ===== BABAK 3: MEDAN BADAI (Lv 21-30) ===== */
    makeLevel({
      level: 21, name: 'Hembusan Pertama',
      goal: 'Petak Angin Dorong hadir! Mendarat di petak panah biru mendorong bidak +4 langkah.',
      tokens: 3, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost'],
      parTurns: 30, star3Score: 3400,
      foes: [
        { seat: 1, name: 'Bayu', trait: 'runner', skill: 0.6 },
        { seat: 2, name: 'Awan', trait: 'guardian', skill: 0.6 },
      ],
    }),
    makeLevel({
      level: 22, name: 'Sayap Topan',
      goal: 'Gunakan Dorong +2 untuk tepat menginjak petak Angin Dorong dan melesat jauh.',
      tokens: 3, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'shield'],
      parTurns: 30, star3Score: 3450,
      foes: [
        { seat: 1, name: 'Topan', trait: 'hunter', skill: 0.64 },
        { seat: 2, name: 'Pelari Angin', trait: 'runner', skill: 0.64 },
      ],
    }),
    makeLevel({
      level: 23, name: 'Tebing Halimun',
      goal: 'Berhati-hatilah saat mendarat dari dorongan angin di hadapan lawan Taktis.',
      tokens: 3, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['shield'],
      parTurns: 31, star3Score: 3500,
      foes: [
        { seat: 1, name: 'Kabut', trait: 'guardian', skill: 0.64 },
        { seat: 2, name: 'Guntur', trait: 'tactician', skill: 0.66 },
      ],
    }),
    makeLevel({
      level: 24, name: 'Pusaran Empat Arah',
      goal: 'Empat kubu di medan badai! Kendalikan arus angin di empat sisi papan.',
      tokens: 3, startOut: 2, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['flash'],
      parTurns: 32, star3Score: 3600,
      foes: [
        { seat: 1, name: 'Badai', trait: 'hunter', skill: 0.62 },
        { seat: 2, name: 'Kilat', trait: 'runner', skill: 0.64 },
        { seat: 3, name: 'Karang', trait: 'guardian', skill: 0.62 },
      ],
    }),
    makeLevel({
      level: 25, name: 'Menara Petir',
      goal: 'Kejar 4 bidak di tengah hujan kartu dan angin dorong yang mempercepat lomba.',
      tokens: 4, startOut: 2, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'flash'],
      parTurns: 38, star3Score: 3800,
      foes: [
        { seat: 1, name: 'Halilintar', trait: 'hunter', skill: 0.66 },
        { seat: 2, name: 'Angin Utara', trait: 'runner', skill: 0.66 },
      ],
    }),
    makeLevel({
      level: 26, name: 'Selat Bergelora',
      goal: 'Empat kubu di lautan angin! Lindungi barisan depanmu memakai Perisai.',
      tokens: 3, startOut: 2, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['shield', 'boost'],
      parTurns: 33, star3Score: 3650,
      foes: [
        { seat: 1, name: 'Ombak', trait: 'hunter', skill: 0.64 },
        { seat: 2, name: 'Arus', trait: 'tactician', skill: 0.68 },
        { seat: 3, name: 'Buih', trait: 'runner', skill: 0.64 },
      ],
    }),
    makeLevel({
      level: 27, name: 'Kapal Pemburu',
      goal: 'Dua Pemburu badai mengincar bidakmu. Balas pukul untuk merampas kartu mereka.',
      tokens: 3, startOut: 2, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['shield', 'reroll'],
      parTurns: 33, star3Score: 3700,
      foes: [
        { seat: 1, name: 'Bajak Merah', trait: 'hunter', skill: 0.7 },
        { seat: 2, name: 'Bajak Hijau', trait: 'hunter', skill: 0.7 },
        { seat: 3, name: 'Penjaga Dek', trait: 'guardian', skill: 0.66 },
      ],
    }),
    makeLevel({
      level: 28, name: 'Layar Cepat',
      goal: 'Balapan kilat lawan tiga Pelari di medan berangin kencang.',
      tokens: 3, startOut: 2, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['flash', 'boost'],
      parTurns: 32, star3Score: 3700,
      foes: [
        { seat: 1, name: 'Layar Merah', trait: 'runner', skill: 0.7 },
        { seat: 2, name: 'Layar Hijau', trait: 'runner', skill: 0.72 },
        { seat: 3, name: 'Layar Emas', trait: 'runner', skill: 0.68 },
      ],
    }),
    makeLevel({
      level: 29, name: 'Mata Siklon',
      goal: 'Ujian pra-bos: kuasai petak angin dan bintang aman di pusat badai.',
      tokens: 3, startOut: 2, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'shield'],
      parTurns: 33, star3Score: 3750,
      foes: [
        { seat: 1, name: 'Siklon', trait: 'tactician', skill: 0.72 },
        { seat: 2, name: 'Taufan', trait: 'hunter', skill: 0.72 },
        { seat: 3, name: 'Pelindung', trait: 'guardian', skill: 0.7 },
      ],
    }),
    makeLevel({
      level: 30, name: 'Laksamana Badai',
      goal: 'BOS BABAK 3: Kalahkan Laksamana Badai dan armada 4 penjuru di samudra angin.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'flash'],
      parTurns: 38, star3Score: 4100,
      foes: [
        { seat: 1, name: 'Kapten Meriam', trait: 'hunter', skill: 0.72 },
        { seat: 2, name: 'Laksamana', trait: 'tactician', skill: 0.78, boss: true, extraCard: 'shield' },
        { seat: 3, name: 'Juru Layar', trait: 'runner', skill: 0.72 },
      ],
    }),

    /* ===== BABAK 4: BENTENG CAKRA (Lv 31-40) ===== */
    makeLevel({
      level: 31, name: 'Gerbang Portal',
      goal: 'Portal Cakra aktif! Mendarat di petak portal ungu melompat +6 langkah melewati sudut.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'flash'],
      parTurns: 33, star3Score: 3900,
      foes: [
        { seat: 1, name: 'Ksatria Cakra', trait: 'hunter', skill: 0.7 },
        { seat: 2, name: 'Penjaga Portal', trait: 'guardian', skill: 0.72 },
      ],
    }),
    makeLevel({
      level: 32, name: 'Taruhan Pukul',
      goal: 'Di Benteng Cakra, tiap pukulan memberi poin besar dan kartu kekuatan bonus.',
      tokens: 4, startOut: 2, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'shield'],
      parTurns: 33, star3Score: 4000,
      foes: [
        { seat: 1, name: 'Pendekar', trait: 'hunter', skill: 0.74 },
        { seat: 2, name: 'Pemanah', trait: 'tactician', skill: 0.74 },
      ],
    }),
    makeLevel({
      level: 33, name: 'Lingkar Cakra',
      goal: 'Rangkai lompatan portal +6 berturut-turut untuk meninggalkan tiga lawan sekaligus.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['reroll', 'flash'],
      parTurns: 34, star3Score: 4050,
      foes: [
        { seat: 1, name: 'Cakra Merah', trait: 'runner', skill: 0.74 },
        { seat: 2, name: 'Cakra Hijau', trait: 'tactician', skill: 0.74 },
        { seat: 3, name: 'Cakra Emas', trait: 'hunter', skill: 0.72 },
      ],
    }),
    makeLevel({
      level: 34, name: 'Dinding Perisai',
      goal: 'Tiga Penjaga memenuhi petak bintang. Pakai portal dan kartu Dorong untuk menyalip.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'boost'],
      parTurns: 35, star3Score: 4050,
      foes: [
        { seat: 1, name: 'Benteng Utara', trait: 'guardian', skill: 0.75 },
        { seat: 2, name: 'Benteng Timur', trait: 'guardian', skill: 0.75 },
        { seat: 3, name: 'Benteng Barat', trait: 'tactician', skill: 0.76 },
      ],
    }),
    makeLevel({
      level: 35, name: 'Duel Cakra Ganda',
      goal: 'Duel satu lawan satu yang sengit! Pukul bidak lawan dan klaim portal terlebih dulu.',
      tokens: 4, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['flash', 'shield'],
      parTurns: 35, star3Score: 4000,
      foes: [{ seat: 2, name: 'Juara Cakra', trait: 'tactician', skill: 0.8 }],
    }),
    makeLevel({
      level: 36, name: 'Angin dan Portal',
      goal: 'Gabungan pertama Angin Dorong (+4) dan Portal Cakra (+6) di satu papan!',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'shield'],
      parTurns: 31, star3Score: 4100,
      foes: [
        { seat: 1, name: 'Bayangan', trait: 'hunter', skill: 0.76 },
        { seat: 2, name: 'Cahaya', trait: 'runner', skill: 0.76 },
        { seat: 3, name: 'Gema', trait: 'tactician', skill: 0.76 },
      ],
    }),
    makeLevel({
      level: 37, name: 'Arena Pemburu Elit',
      goal: 'Tiga Pemburu mengincar bonus Taruhan Pukul. Jadikan Perisai dan Bintang tamengmu.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['shield', 'flash'],
      parTurns: 32, star3Score: 4200,
      foes: [
        { seat: 1, name: 'Tombak Merah', trait: 'hunter', skill: 0.78 },
        { seat: 2, name: 'Pedang Hijau', trait: 'hunter', skill: 0.78 },
        { seat: 3, name: 'Panah Emas', trait: 'hunter', skill: 0.76 },
      ],
    }),
    makeLevel({
      level: 38, name: 'Lompatan Kilat',
      goal: 'Lintasan super cepat: angin, portal, dan tiga pelari elit menanti di tiap tikungan.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['flash', 'boost'],
      parTurns: 30, star3Score: 4200,
      foes: [
        { seat: 1, name: 'Kilat Utara', trait: 'runner', skill: 0.78 },
        { seat: 2, name: 'Kilat Timur', trait: 'runner', skill: 0.8 },
        { seat: 3, name: 'Ahli Jalur', trait: 'tactician', skill: 0.78 },
      ],
    }),
    makeLevel({
      level: 39, name: 'Pelataran Mahapatih',
      goal: 'Tiga panglima cakra berjaga sebelum ruang Mahapatih. Gunakan semua kartu secara cermat.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['reroll', 'shield'],
      parTurns: 32, star3Score: 4250,
      foes: [
        { seat: 1, name: 'Patih Muda', trait: 'tactician', skill: 0.8 },
        { seat: 2, name: 'Pengawal Inti', trait: 'guardian', skill: 0.78 },
        { seat: 3, name: 'Serbuan', trait: 'hunter', skill: 0.8 },
      ],
    }),
    makeLevel({
      level: 40, name: 'Mahapatih Cakra',
      goal: 'BOS BABAK 4: Tundukkan Mahapatih Cakra dan dua pengawal cakranya untuk menuju babak puncak.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'flash'],
      parTurns: 32, star3Score: 4400,
      foes: [
        { seat: 1, name: 'Penjaga Cakra', trait: 'guardian', skill: 0.8 },
        { seat: 2, name: 'Mahapatih', trait: 'tactician', skill: 0.85, boss: true, extraCard: 'boost' },
        { seat: 3, name: 'Pemburu Cakra', trait: 'hunter', skill: 0.8 },
      ],
    }),

    /* ===== BABAK 5: SINGGASANA RAJA (Lv 41-50) ===== */
    makeLevel({
      level: 41, name: 'Gerbang Singgasana',
      goal: 'Selamat datang di Babak 5! Semua petak khusus aktif penuh untuk duel tingkat raja.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'shield'],
      parTurns: 31, star3Score: 4250,
      foes: [
        { seat: 1, name: 'Adipati', trait: 'tactician', skill: 0.82 },
        { seat: 2, name: 'Senopati', trait: 'hunter', skill: 0.82 },
        { seat: 3, name: 'Bendara', trait: 'guardian', skill: 0.8 },
      ],
    }),
    makeLevel({
      level: 42, name: 'Duel Pangeran',
      goal: 'Duel elit 1 lawan 1 melawan Pangeran Taktis dengan empat bidak penuh.',
      tokens: 4, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['flash', 'reroll'],
      parTurns: 33, star3Score: 4200,
      foes: [{ seat: 2, name: 'Pangeran', trait: 'tactician', skill: 0.86 }],
    }),
    makeLevel({
      level: 43, name: 'Balapan Mahkota',
      goal: 'Tiga Pelari Istana melesat lewat angin dan portal. Jangan biarkan mereka memimpin.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'flash'],
      parTurns: 30, star3Score: 4300,
      foes: [
        { seat: 1, name: 'Kuda Merah', trait: 'runner', skill: 0.84 },
        { seat: 2, name: 'Kuda Hijau', trait: 'runner', skill: 0.86 },
        { seat: 3, name: 'Kuda Emas', trait: 'runner', skill: 0.84 },
      ],
    }),
    makeLevel({
      level: 44, name: 'Perang Empat Panji',
      goal: 'Tiga Pemburu tangguh siap menyergap. Rencanakan pukulan balik dengan Dorong +2.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['shield', 'boost'],
      parTurns: 31, star3Score: 4350,
      foes: [
        { seat: 1, name: 'Panji Merah', trait: 'hunter', skill: 0.85 },
        { seat: 2, name: 'Panji Hijau', trait: 'hunter', skill: 0.86 },
        { seat: 3, name: 'Panji Emas', trait: 'hunter', skill: 0.84 },
      ],
    }),
    makeLevel({
      level: 45, name: 'Dewan Penasihat',
      goal: 'Hadapi tiga ahli taktik sekaligus. Setiap pilihan kartu sangat menentukan.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['reroll', 'shield'],
      parTurns: 31, star3Score: 4400,
      foes: [
        { seat: 1, name: 'Penasihat I', trait: 'tactician', skill: 0.86 },
        { seat: 2, name: 'Penasihat II', trait: 'tactician', skill: 0.88 },
        { seat: 3, name: 'Penasihat III', trait: 'guardian', skill: 0.84 },
      ],
    }),
    makeLevel({
      level: 46, name: 'Kubah Permata',
      goal: 'Mulai hanya dengan 1 bidak di luar: kelola keluar kandang, Kilat, dan portal secara efisien.',
      tokens: 4, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['flash', 'boost'],
      parTurns: 34, star3Score: 4400,
      foes: [
        { seat: 1, name: 'Permata Merah', trait: 'hunter', skill: 0.86 },
        { seat: 2, name: 'Permata Hijau', trait: 'tactician', skill: 0.88 },
        { seat: 3, name: 'Permata Emas', trait: 'runner', skill: 0.86 },
      ],
    }),
    makeLevel({
      level: 47, name: 'Benteng Pengawal Raja',
      goal: 'Tembus formasi Penjaga dan Taktis yang disiplin di sekeliling Singgasana.',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['shield', 'flash'],
      parTurns: 31, star3Score: 4450,
      foes: [
        { seat: 1, name: 'Perisai Merah', trait: 'guardian', skill: 0.88 },
        { seat: 2, name: 'Perisai Hijau', trait: 'tactician', skill: 0.88 },
        { seat: 3, name: 'Perisai Emas', trait: 'guardian', skill: 0.86 },
      ],
    }),
    makeLevel({
      level: 48, name: 'Ujian Ratu Strategi',
      goal: 'Duel kehormatan 1 lawan 1 melawan Ratu Strategi sebelum semifinal turnamen.',
      tokens: 4, startOut: 1, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'shield'],
      parTurns: 33, star3Score: 4400,
      foes: [{ seat: 2, name: 'Ratu Strategi', trait: 'tactician', skill: 0.92 }],
    }),
    makeLevel({
      level: 49, name: 'Semifinal Kerajaan',
      goal: 'Tiga juara wilayah menantangmu di ambang Turnamen Agung Raja!',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'flash'],
      parTurns: 31, star3Score: 4550,
      foes: [
        { seat: 1, name: 'Juara Barat', trait: 'hunter', skill: 0.9 },
        { seat: 2, name: 'Juara Utara', trait: 'tactician', skill: 0.92 },
        { seat: 3, name: 'Juara Timur', trait: 'runner', skill: 0.9 },
      ],
    }),
    makeLevel({
      level: 50, name: 'Turnamen Agung Raja',
      goal: 'BOS AKHIR BABAK 5: Kalahkan Raja Agung, Panglima, dan Ratu Pelari untuk merebut Mahkota Ludo Raja!',
      tokens: 4, startOut: 3, exitRolls: [1, 6],
      goldTiles: ALL_GOLD_TILES, windTiles: ALL_WIND_TILES, portalTiles: ALL_PORTAL_TILES, captureBounty: true,
      cardPool: ['boost', 'reroll', 'shield', 'flash'], startCards: ['boost', 'flash'],
      parTurns: 32, star3Score: 4800,
      foes: [
        { seat: 1, name: 'Panglima', trait: 'hunter', skill: 0.92 },
        { seat: 2, name: 'Raja Agung', trait: 'tactician', skill: 0.95, boss: true, extraCard: 'shield' },
        { seat: 3, name: 'Ratu Pelari', trait: 'runner', skill: 0.92 },
      ],
    }),
  ];

  /* ---------- Pembantu Koordinat & Geometri ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function cellCenter(col, row) {
    return {
      x: BOARD_X + (col + 0.5) * CELL,
      y: BOARD_Y + (row + 0.5) * CELL,
    };
  }

  function trackIndexFor(seatId, steps) {
    if (steps < 0 || steps > 50) return -1;
    return (SEAT_START[seatId] + steps) % 52;
  }

  function tokenCoord(seatId, tokenIdx, steps) {
    if (steps < 0) {
      const base = BASE_RECTS[seatId];
      const off = BASE_OFFSETS[tokenIdx % 4];
      return {
        x: BOARD_X + (base.col + off[0]) * CELL,
        y: BOARD_Y + (base.row + off[1]) * CELL,
      };
    }
    if (steps <= 50) {
      const idx = trackIndexFor(seatId, steps);
      return cellCenter(TRACK[idx][0], TRACK[idx][1]);
    }
    if (steps <= 55) {
      const c = HOME_LANES[seatId][steps - 51];
      return cellCenter(c[0], c[1]);
    }
    const fin = FINISH_SPOTS[seatId][tokenIdx % 4];
    return {
      x: BOARD_X + (fin[0] + 0.5) * CELL,
      y: BOARD_Y + (fin[1] + 0.5) * CELL,
    };
  }

  /* ---------- Mesin Permainan Murni (Bisa Diuji di Node Tanpa DOM/Canvas) ---------- */
  function createMatch(levelDef, onEvent, opts) {
    const o = opts || {};
    const fast = Boolean(o.fast);
    const duel = Boolean(levelDef.duel);
    const localSeat = o.localSeat || 0;
    const emit = onEvent || function () {};
    const goldSet = new Set(levelDef.goldTiles || []);
    const windSet = new Set(levelDef.windTiles || []);
    const portalSet = new Set(levelDef.portalTiles || []);
    const exitSet = new Set(levelDef.exitRolls || [6]);

    const players = levelDef.seats.map((s) => {
      const tokens = [];
      for (let i = 0; i < levelDef.tokens; i++) {
        // Posisi awal simetris dan 100% adil untuk semua kubu:
        // startOut=1 -> [0]; startOut=2 -> [0, 8]; startOut=3 -> [0, 8, 21] (semuanya Petak Bintang Aman!)
        let initSteps = -1;
        if (i < levelDef.startOut) {
          initSteps = i === 0 ? 0 : i === 1 ? 8 : 21;
        }
        tokens.push({
          id: i,
          seat: s.seat,
          steps: initSteps,
          shield: false,
        });
      }
      const cards = (levelDef.startCards || []).slice(0, 2);
      if (s.extraCard && cards.length < 2) cards.push(s.extraCard);
      return {
        seat: s.seat,
        name: s.name,
        trait: s.trait,
        skill: s.skill,
        boss: Boolean(s.boss),
        tokens,
        cards,
        captures: 0,
        finished: 0,
      };
    });

    const match = {
      levelDef,
      duel,
      localSeat,
      level: levelDef.level,
      chapter: levelDef.chapter,
      players,
      goldSet,
      windSet,
      portalSet,
      exitSet,
      turnOrderIdx: 0,
      phase: 'await_roll', // await_roll | rolling | choose | ai_decide | moving | pause_turn | over
      dieValue: 6,
      displayDie: 6,
      rollTimer: 0,
      rollDuration: fast ? 0 : 0.36,
      aiTimer: 0,
      pauseTimer: 0,
      consecutiveSixes: 0,
      activeBonus: 0,
      activeFlash: false,
      pendingShield: false,
      cardUsedThisRoll: false,
      legalMoves: [],
      selectedTokenIdx: 0,
      anim: null,
      knockAnims: [],
      score: 0,
      playerTurns: 0,
      totalTurns: 0,
      playerCaptures: 0,
      playerCardsUsed: 0,
      statusText: localSeat === 0 ? 'Ketuk dadu untuk melempar!' : 'Menunggu teman melempar dadu.',
      done: false,
      result: null, // 'win' | 'lose'
      winnerSeat: -1,
      stars: 0,
      dieCallsBySeat: { 0: 0, 1: 0, 2: 0, 3: 0 },
    };

    function currentPlayer() {
      return match.players[match.turnOrderIdx];
    }

    function addScore(pts) {
      if (duel || pts <= 0) return;
      match.score = Math.round(match.score + pts);
    }

    function grantRandomCard(pl, coord) {
      if (pl.cards.length >= 2) return null;
      const pool = levelDef.cardPool;
      if (!pool || !pool.length) return null;
      const cardId = pool[Math.floor(Math.random() * pool.length)];
      pl.cards.push(cardId);
      emit('card_gain', { seat: pl.seat, cardId, coord });
      return cardId;
    }

    function allInBase(pl) {
      for (let i = 0; i < pl.tokens.length; i++) {
        if (pl.tokens[i].steps >= 0 && pl.tokens[i].steps < 56) return false;
      }
      return true;
    }

    function canExitWith(pl, rollVal, flashActive) {
      if (duel) return rollVal === 6;
      if (flashActive) return true;
      if (exitSet.has(rollVal)) return true;
      // Aturan anti-macet 100% adil (berlaku sama untuk pemain & semua AI): jika semua bidak aktif di kandang, angka 1 atau 6 bisa keluar.
      if (allInBase(pl) && (rollVal === 1 || rollVal === 6)) return true;
      return false;
    }

    function computeMove(pl, tok, rollVal, bonus, flashActive) {
      if (tok.steps >= 56) return null;
      if (tok.steps < 0) {
        if (!canExitWith(pl, rollVal, flashActive)) return null;
        return {
          tokenId: tok.id,
          fromSteps: -1,
          toSteps: 0,
          isExit: true,
          exactHome: false,
          enterHome: false,
          stepCount: 1,
        };
      }
      const delta = rollVal + bonus + (flashActive ? 4 : 0);
      const rawNext = tok.steps + delta;
      if (duel && rawNext > 56) return null;
      if (rawNext >= 56) {
        return {
          tokenId: tok.id,
          fromSteps: tok.steps,
          toSteps: 56,
          isExit: false,
          exactHome: rawNext === 56,
          enterHome: true,
          stepCount: 56 - tok.steps,
        };
      }
      return {
        tokenId: tok.id,
        fromSteps: tok.steps,
        toSteps: rawNext,
        isExit: false,
        exactHome: false,
        enterHome: false,
        stepCount: delta,
      };
    }

    function getLegalMoves(pl, rollVal, bonus, flashActive) {
      const moves = [];
      for (let i = 0; i < pl.tokens.length; i++) {
        const mv = computeMove(pl, pl.tokens[i], rollVal, bonus, flashActive);
        if (mv) moves.push(mv);
      }
      return moves;
    }

    function canUseCard(pl, slotIdx) {
      if (match.done || match.cardUsedThisRoll) return false;
      if (match.phase !== 'choose' && match.phase !== 'ai_decide') return false;
      if (slotIdx < 0 || slotIdx >= pl.cards.length) return false;
      const cid = pl.cards[slotIdx];
      if (cid === 'reroll') return true;
      if (cid === 'boost') {
        return pl.tokens.some((t) => t.steps >= 0 && t.steps < 56);
      }
      if (cid === 'flash') {
        return pl.tokens.some((t) => t.steps < 56);
      }
      if (cid === 'shield') {
        return match.legalMoves.some((mv) => mv.toSteps >= 0 && mv.toSteps <= 50 && !pl.tokens[mv.tokenId].shield);
      }
      return false;
    }

    function useCard(slotIdx) {
      const pl = currentPlayer();
      if (!canUseCard(pl, slotIdx)) return false;
      const cid = pl.cards.splice(slotIdx, 1)[0];
      match.cardUsedThisRoll = true;
      if (pl.seat === 0) {
        match.playerCardsUsed += 1;
        addScore(25);
      }
      emit('card_use', { seat: pl.seat, cardId: cid });

      if (cid === 'reroll') {
        match.activeBonus = 0;
        match.activeFlash = false;
        match.pendingShield = false;
        match.statusText = pl.name + ' pakai Dadu Ulang!';
        startRoll(true);
        return true;
      }
      if (cid === 'boost') {
        match.activeBonus = 2;
        match.statusText = pl.name + ' pakai Dorong +2 (total ' + (match.dieValue + 2) + ')!';
      } else if (cid === 'flash') {
        match.activeFlash = true;
        match.statusText = pl.name + ' pakai Kilat Raja (Keluar / +4)!';
      } else if (cid === 'shield') {
        match.pendingShield = true;
        match.statusText = pl.name + ' siapkan Perisai Emas!';
      }

      match.legalMoves = getLegalMoves(pl, match.dieValue, match.activeBonus, match.activeFlash);
      match.selectedTokenIdx = 0;
      return true;
    }

    function startRoll(isReroll) {
      if (match.done) return false;
      if (!isReroll && match.phase !== 'await_roll') return false;
      const pl = currentPlayer();
      if (!isReroll) {
        match.activeBonus = 0;
        match.activeFlash = false;
        match.pendingShield = false;
        match.cardUsedThisRoll = false;
        match.totalTurns += 1;
        if (pl.seat === localSeat) match.playerTurns += 1;
      }
      // Dadu 100% adil: pemain dan semua AI memanggil rollFairDie() yang sama persis
      const val = rollFairDie(o.dice);
      match.dieValue = val;
      match.dieCallsBySeat[pl.seat] = (match.dieCallsBySeat[pl.seat] || 0) + 1;
      match.phase = 'rolling';
      match.rollTimer = 0;
      match.rollDuration = fast ? 0 : (pl.trait === 'player' ? 0.35 : 0.22);
      match.statusText = pl.name + ' melempar dadu...';
      emit('roll_start', { seat: pl.seat, value: val, isReroll: Boolean(isReroll) });
      if (fast) finishRoll();
      return true;
    }

    function finishRoll() {
      const pl = currentPlayer();
      match.displayDie = match.dieValue;
      if (duel) match.consecutiveSixes = match.dieValue === 6 ? match.consecutiveSixes + 1 : 0;
      match.legalMoves = getLegalMoves(pl, match.dieValue, match.activeBonus, match.activeFlash);
      const triple = duel && match.consecutiveSixes === 3;
      if (triple) match.legalMoves = [];
      match.selectedTokenIdx = 0;
      emit('roll_end', { seat: pl.seat, value: match.dieValue });

      const hasRescueCard = !match.cardUsedThisRoll && (pl.cards.includes('reroll') || pl.cards.includes('flash'));
      if (match.legalMoves.length === 0 && !hasRescueCard) {
        match.statusText = triple ? 'Tiga kali 6. Giliran berpindah.' : pl.name + ' dapat ' + match.dieValue + ' - belum ada langkah.';
        match.phase = 'pause_turn';
        match.pauseTimer = fast ? 0 : (triple ? 1.1 : 0.45);
        if (fast) passRoll();
        return;
      }

      if (pl.trait === 'player') {
        match.phase = 'choose';
        if (pl.seat !== localSeat) {
          match.statusText = 'Dadu ' + match.dieValue + '. Teman memilih bidak.';
        } else if (match.legalMoves.length === 0) {
          match.statusText = 'Dadu ' + match.dieValue + ': pakai kartu Kilat / Dadu Ulang!';
        } else if (match.legalMoves.length === 1) {
          match.statusText = 'Dadu ' + match.dieValue + ': ketuk bidak atau dadu untuk jalan.';
        } else {
          match.statusText = 'Dadu ' + match.dieValue + ': pilih bidak yang disorot.';
        }
      } else {
        match.phase = 'ai_decide';
        match.aiTimer = fast ? 0 : 0.12;
        match.statusText = pl.name + ' (' + TRAIT_INFO[pl.trait].label + ') dapat ' + match.dieValue + '.';
        if (fast) runAiDecision();
      }
    }

    function passRoll() {
      if (duel && match.dieValue === 6 && match.consecutiveSixes < 3) {
        match.phase = 'await_roll';
        match.aiTimer = 0.3;
        match.statusText = currentPlayer().name + ' dapat 6, lempar lagi!';
      } else nextTurn();
    }

    function findCapturableEnemies(moverSeat, trackIdx) {
      if (trackIdx < 0 || SAFE_TRACK.has(trackIdx)) return [];
      const victims = [];
      for (let p = 0; p < match.players.length; p++) {
        const foe = match.players[p];
        if (foe.seat === moverSeat) continue;
        const atTile = [];
        for (let t = 0; t < foe.tokens.length; t++) {
          const ft = foe.tokens[t];
          if (ft.steps >= 0 && ft.steps <= 50 && trackIndexFor(foe.seat, ft.steps) === trackIdx) {
            atTile.push(ft);
          }
        }
        // Aturan Benteng Kembar klasik Ludo: 2+ bidak sewarna di petak yang sama saling melindungi
        if (atTile.length === 1 && !atTile[0].shield) {
          victims.push({ player: foe, token: atTile[0] });
        }
      }
      return victims;
    }

    function enemyThreatAt(seatId, trackIdx) {
      if (trackIdx < 0 || SAFE_TRACK.has(trackIdx)) return 0;
      let threat = 0;
      for (let p = 0; p < match.players.length; p++) {
        const foe = match.players[p];
        if (foe.seat === seatId) continue;
        for (let t = 0; t < foe.tokens.length; t++) {
          const ft = foe.tokens[t];
          if (ft.steps < 0 || ft.steps > 50) continue;
          const fIdx = trackIndexFor(foe.seat, ft.steps);
          const dist = (trackIdx - fIdx + 52) % 52;
          if (dist >= 1 && dist <= 6 && ft.steps + dist <= 50) {
            threat += dist <= 4 ? 1.2 : 0.85;
          }
        }
      }
      return threat;
    }

    function evaluateMove(pl, mv, trait, shieldOn) {
      const tok = pl.tokens[mv.tokenId];
      let endSteps = mv.toSteps;
      let bonusSpecial = 0;

      // Perhitungkan efek Angin Dorong (+4) & Portal Cakra (+6)
      if (endSteps >= 0 && endSteps <= 50) {
        const idx0 = trackIndexFor(pl.seat, endSteps);
        if (windSet.has(idx0) && endSteps + WIND_BOOST <= 55) {
          endSteps += WIND_BOOST;
          bonusSpecial += 42;
        } else if (portalSet.has(idx0) && endSteps <= 44) {
          endSteps += PORTAL_BOOST;
          bonusSpecial += 60;
        }
      }

      const endTrack = trackIndexFor(pl.seat, endSteps);
      const startTrack = trackIndexFor(pl.seat, tok.steps);
      const victims = findCapturableEnemies(pl.seat, endTrack);
      const isSafeEnd = endSteps >= 51 || (endTrack >= 0 && SAFE_TRACK.has(endTrack));
      const isSafeStart = tok.steps < 0 || tok.steps >= 51 || (startTrack >= 0 && SAFE_TRACK.has(startTrack));
      const startThreat = isSafeStart ? 0 : enemyThreatAt(pl.seat, startTrack);
      const endThreat = (isSafeEnd || shieldOn || tok.shield) ? 0 : enemyThreatAt(pl.seat, endTrack);
      const isGold = endTrack >= 0 && goldSet.has(endTrack);

      let sc = 0;
      sc += mv.stepCount * 3.5 + bonusSpecial;
      if (mv.isExit) sc += trait === 'runner' ? 75 : 68;
      if (mv.enterHome) sc += mv.exactHome ? 210 : 155;
      if (endSteps >= 51 && tok.steps <= 50) sc += 75;
      if (isGold && pl.cards.length < 2) sc += 44;

      if (victims.length > 0) {
        const capBase = levelDef.captureBounty ? 165 : 135;
        if (trait === 'hunter') sc += capBase + 85;
        else if (trait === 'tactician') sc += capBase + 45;
        else if (trait === 'runner') sc += capBase - 25;
        else sc += capBase;
      }

      if (trait === 'runner') {
        sc += endSteps * 1.9;
      } else if (trait === 'guardian') {
        if (isSafeEnd) sc += 70;
        sc += startThreat * 46 - endThreat * 62;
      } else if (trait === 'hunter') {
        // Mendekati mangsa di depan
        if (endTrack >= 0) {
          for (let p = 0; p < match.players.length; p++) {
            const foe = match.players[p];
            if (foe.seat === pl.seat) continue;
            for (let t = 0; t < foe.tokens.length; t++) {
              const ft = foe.tokens[t];
              if (ft.steps < 0 || ft.steps > 50 || ft.shield) continue;
              const fIdx = trackIndexFor(foe.seat, ft.steps);
              if (SAFE_TRACK.has(fIdx)) continue;
              const dist = (fIdx - endTrack + 52) % 52;
              if (dist >= 1 && dist <= 6) sc += 26;
            }
          }
        }
        sc += startThreat * 14 - endThreat * 12;
      } else {
        // tactician / player bot
        sc += endSteps * 1.15;
        if (isSafeEnd) sc += 32;
        sc += startThreat * 44 - endThreat * 48;
      }

      return sc;
    }

    function chooseBestAction(pl, trait, skill, rng) {
      const rand = rng || Math.random;
      const baseMoves = getLegalMoves(pl, match.dieValue, 0, false);

      // 1. Jika tidak ada langkah sah, WAJIB coba pakai kartu penyelamat (Kilat atau Dadu Ulang)
      if (baseMoves.length === 0 && !match.cardUsedThisRoll && pl.cards.length > 0) {
        const fi = pl.cards.indexOf('flash');
        if (fi >= 0 && canUseCard(pl, fi)) return { useCardSlot: fi };
        const ri = pl.cards.indexOf('reroll');
        if (ri >= 0 && canUseCard(pl, ri)) return { useCardSlot: ri };
      }

      // 2. Cek apakah kartu taktis layak dipakai sebelum memilih bidak
      if (!match.cardUsedThisRoll && pl.cards.length > 0 && rand() < 0.35 + skill * 0.65) {
        let bestBase = -1e9;
        for (let i = 0; i < baseMoves.length; i++) {
          bestBase = Math.max(bestBase, evaluateMove(pl, baseMoves[i], trait, false));
        }

        // Cek kartu Dorong +2 atau Kilat +4 apakah memberi lompatan skor besar (pukul / masuk rumah / portal / keluar)
        for (let s = 0; s < pl.cards.length; s++) {
          const cid = pl.cards[s];
          if (!canUseCard(pl, s)) continue;
          if (cid === 'boost') {
            const alt = getLegalMoves(pl, match.dieValue, 2, false);
            let bestAlt = -1e9;
            for (let i = 0; i < alt.length; i++) bestAlt = Math.max(bestAlt, evaluateMove(pl, alt[i], trait, false));
            if (bestAlt > bestBase + 58) return { useCardSlot: s };
          } else if (cid === 'flash') {
            const alt = getLegalMoves(pl, match.dieValue, 0, true);
            let bestAlt = -1e9;
            for (let i = 0; i < alt.length; i++) bestAlt = Math.max(bestAlt, evaluateMove(pl, alt[i], trait, false));
            if (bestAlt > bestBase + 66) return { useCardSlot: s };
          } else if (cid === 'shield' && (trait === 'guardian' || trait === 'tactician' || skill > 0.6)) {
            // Pakai perisai jika langkah terbaik berakhir di posisi rawan musuh
            let bestMv = null;
            let bSc = -1e9;
            for (let i = 0; i < baseMoves.length; i++) {
              const v = evaluateMove(pl, baseMoves[i], trait, false);
              if (v > bSc) { bSc = v; bestMv = baseMoves[i]; }
            }
            if (bestMv && bestMv.toSteps >= 12 && bestMv.toSteps <= 50) {
              const tIdx = trackIndexFor(pl.seat, bestMv.toSteps);
              if (!SAFE_TRACK.has(tIdx) && enemyThreatAt(pl.seat, tIdx) > 0 && !pl.tokens[bestMv.tokenId].shield) {
                return { useCardSlot: s };
              }
            }
          } else if (cid === 'reroll' && match.dieValue <= 2 && bestBase < 38 && rand() < skill) {
            return { useCardSlot: s };
          }
        }
      }

      const moves = match.legalMoves;
      if (!moves.length) return { tokenId: -1 };
      if (moves.length === 1) return { tokenId: moves[0].tokenId };

      // Pada skill rendah, AI kadang memilih langkah acak
      if (rand() > 0.25 + skill * 0.75) {
        return { tokenId: moves[Math.floor(rand() * moves.length)].tokenId };
      }

      let bestMv = moves[0];
      let bestScore = -1e9;
      for (let i = 0; i < moves.length; i++) {
        const sc = evaluateMove(pl, moves[i], trait, match.pendingShield) + (rand() - 0.5) * (1 - skill) * 35;
        if (sc > bestScore) {
          bestScore = sc;
          bestMv = moves[i];
        }
      }
      return { tokenId: bestMv.tokenId };
    }

    function runAiDecision() {
      const pl = currentPlayer();
      const act = chooseBestAction(pl, pl.trait, pl.skill, Math.random);
      if (act.useCardSlot !== undefined) {
        useCard(act.useCardSlot);
        if (match.phase === 'rolling') return;
        const act2 = chooseBestAction(pl, pl.trait, pl.skill, Math.random);
        if (act2.tokenId >= 0) commitMove(act2.tokenId);
        else nextTurn();
        return;
      }
      if (act.tokenId >= 0) commitMove(act.tokenId);
      else nextTurn();
    }

    function commitMove(tokenId) {
      if (match.done) return false;
      if (match.phase !== 'choose' && match.phase !== 'ai_decide') return false;
      const pl = currentPlayer();
      const mv = match.legalMoves.find((m) => m.tokenId === tokenId);
      if (!mv) return false;
      const tok = pl.tokens[mv.tokenId];

      // Bangun jalur animasi petak demi petak
      const pathSteps = [];
      if (mv.isExit) {
        pathSteps.push(-1, 0);
      } else {
        for (let s = mv.fromSteps; s <= mv.toSteps; s++) pathSteps.push(s);
      }

      // Cek apakah mendarat di Angin Dorong (+4) atau Portal Cakra (+6)
      let finalSteps = mv.toSteps;
      let specialKind = null;
      if (finalSteps >= 0 && finalSteps <= 50) {
        const landIdx = trackIndexFor(pl.seat, finalSteps);
        if (windSet.has(landIdx) && finalSteps + WIND_BOOST <= 55) {
          specialKind = 'wind';
          for (let k = 1; k <= WIND_BOOST; k++) pathSteps.push(finalSteps + k);
          finalSteps += WIND_BOOST;
        } else if (portalSet.has(landIdx) && finalSteps <= 44) {
          specialKind = 'portal';
          finalSteps += PORTAL_BOOST;
          pathSteps.push(finalSteps); // lompatan portal langsung!
        }
      }

      const points = pathSteps.map((st) => tokenCoord(pl.seat, tok.id, st));
      match.anim = {
        seat: pl.seat,
        tokenId: tok.id,
        mv,
        finalSteps,
        specialKind,
        points,
        segIdx: 0,
        segT: 0,
        hopDur: fast ? 0 : (pl.trait === 'player' ? 0.105 : 0.08),
        applyShield: match.pendingShield,
      };
      match.phase = 'moving';
      match.legalMoves = [];
      emit('move_start', { seat: pl.seat, tokenId: tok.id, isExit: mv.isExit });

      if (fast) finishMove();
      return true;
    }

    function finishMove() {
      const a = match.anim;
      if (!a) return;
      match.anim = null;
      const pl = currentPlayer();
      const tok = pl.tokens[a.tokenId];
      tok.steps = a.finalSteps;
      if (a.applyShield && tok.steps >= 0 && tok.steps <= 50) {
        tok.shield = true;
      }

      const endCoord = tokenCoord(pl.seat, tok.id, tok.steps);
      const endTrack = trackIndexFor(pl.seat, tok.steps);

      // Skor langkah untuk pemain
      if (pl.seat === 0) {
        if (a.mv.isExit) addScore(45);
        else addScore(a.mv.stepCount * 6);
      }

      let extraTurn = false;
      let notes = [];

      // Efek Angin / Portal
      if (a.specialKind === 'wind') {
        if (pl.seat === 0) addScore(50);
        notes.push('Angin Dorong +' + WIND_BOOST + '!');
        emit('special', { kind: 'wind', seat: pl.seat, coord: endCoord });
      } else if (a.specialKind === 'portal') {
        if (pl.seat === 0) addScore(60);
        notes.push('Portal Cakra +' + PORTAL_BOOST + '!');
        emit('special', { kind: 'portal', seat: pl.seat, coord: endCoord });
      }

      // Cek Bintang Aman
      if (endTrack >= 0 && SAFE_TRACK.has(endTrack) && !a.mv.isExit) {
        if (pl.seat === 0) addScore(30);
        emit('safe', { seat: pl.seat, coord: endCoord });
      }

      // Cek Petak Emas / Kartu
      if (endTrack >= 0 && goldSet.has(endTrack)) {
        if (pl.seat === 0) addScore(45);
        const got = grantRandomCard(pl, endCoord);
        if (got) notes.push('Kartu ' + CARDS[got].name + '!');
        emit('gold_tile', { seat: pl.seat, coord: endCoord });
      }

      // Cek Pukul Bidak Lawan
      const victims = findCapturableEnemies(pl.seat, endTrack);
      if (victims.length > 0) {
        for (let i = 0; i < victims.length; i++) {
          const v = victims[i];
          const fromPt = tokenCoord(v.player.seat, v.token.id, v.token.steps);
          const toPt = tokenCoord(v.player.seat, v.token.id, -1);
          v.token.steps = -1;
          v.token.shield = false;
          if (!fast) {
            match.knockAnims.push({
              seat: v.player.seat,
              tokenId: v.token.id,
              from: fromPt,
              to: toPt,
              t: 0,
              dur: 0.28,
            });
          }
          pl.captures += 1;
          if (pl.seat === localSeat) {
            match.playerCaptures += 1;
            addScore(levelDef.captureBounty ? 170 : 120);
          }
          emit('capture', { attacker: pl.seat, victim: v.player.seat, coord: endCoord });
        }
        grantRandomCard(pl, endCoord);
        extraTurn = true;
        notes.push('Pukul lawan! Lempar lagi!');
      }

      // Cek Masuk Singgasana (steps === 56)
      if (tok.steps === 56) {
        tok.shield = false;
        pl.finished += 1;
        if (pl.seat === 0) {
          addScore(a.mv.exactHome ? 240 : 180);
        }
        emit('home', { seat: pl.seat, exact: a.mv.exactHome, coord: endCoord });
        if (a.mv.exactHome) {
          extraTurn = true;
          notes.push('Pas Singgasana! Lempar lagi!');
        } else {
          notes.push('Bidak sampai Singgasana!');
        }

        // Cek Menang / Kalah
        if (pl.finished >= levelDef.tokens) {
          finishMatch(pl.seat);
          return;
        }
      }

      // Cek Bonus Dadu 6 (maksimal 2 lemparan ekstra berturut agar ritme tetap adil & cepat)
      if (match.dieValue === 6 && (duel || match.consecutiveSixes < 2)) {
        if (!duel) match.consecutiveSixes += 1;
        extraTurn = true;
        if (!notes.length) notes.push('Dadu 6! Lempar lagi!');
      } else if (!extraTurn) {
        match.consecutiveSixes = 0;
      }

      if (extraTurn) {
        match.phase = 'await_roll';
        match.aiTimer = fast ? 0 : 0.13;
        match.statusText = notes.length ? notes[0] : pl.name + ' lempar lagi!';
        if (duel && pl.seat !== localSeat) match.statusText = pl.name + ' mendapat giliran lagi.';
      } else {
        match.statusText = notes.length ? notes[0] : 'Giliran selesai.';
        nextTurn();
      }
    }

    function nextTurn() {
      match.consecutiveSixes = 0;
      match.turnOrderIdx = (match.turnOrderIdx + 1) % match.players.length;
      const nextPl = currentPlayer();
      // Perisai Emas melindungi selama 1 putaran penuh dan selesai saat giliran pemiliknya tiba lagi
      for (let i = 0; i < nextPl.tokens.length; i++) {
        nextPl.tokens[i].shield = false;
      }
      match.phase = 'await_roll';
      match.aiTimer = fast ? 0 : 0.12;
      match.statusText = nextPl.seat === localSeat
        ? 'Giliranmu! Ketuk dadu untuk melempar.'
        : duel ? 'Menunggu ' + nextPl.name + ' melempar dadu.' : 'Giliran ' + nextPl.name + ' (' + TRAIT_INFO[nextPl.trait].label + ')...';
      emit('turn', { seat: nextPl.seat });
    }

    function finishMatch(winnerSeat) {
      match.done = true;
      match.phase = 'over';
      match.winnerSeat = winnerSeat;
      const won = winnerSeat === localSeat;
      match.result = won ? 'win' : 'lose';

      if (duel) {
        match.statusText = currentPlayer().name + ' memulangkan semua bidak!';
        emit('end', { result: match.result, winnerSeat });
        return;
      }

      if (won) {
        let enemyLeft = 0;
        for (let i = 1; i < match.players.length; i++) {
          enemyLeft += levelDef.tokens - match.players[i].finished;
        }
        const effBonus = Math.max(0, (levelDef.parTurns + 10 - match.playerTurns) * 12);
        const winBonus = 650 + effBonus + enemyLeft * 65 + levelDef.chapter * 40;
        addScore(winBonus);

        let feats = 0;
        if (match.playerCaptures >= 1) feats += 1;
        if (enemyLeft >= 2) feats += 1;
        if (match.playerTurns <= levelDef.parTurns) feats += 1;
        if (match.score >= levelDef.star3Score) feats += 1;
        match.stars = feats >= 2 ? 3 : feats >= 1 ? 2 : 1;
        match.statusText = 'Menang! Semua bidakmu tiba di Singgasana!';
      } else {
        const winPl = match.players.find((p) => p.seat === winnerSeat);
        match.stars = 0;
        match.statusText = (winPl ? winPl.name : 'Lawan') + ' mencapai Singgasana lebih dulu.';
      }

      emit('end', {
        result: match.result,
        winnerSeat,
        score: match.score,
        stars: match.stars,
        turns: match.playerTurns,
        captures: match.playerCaptures,
      });
    }

    function update(dt) {
      // Animasi bidak terpental pulang (tetap jalan walaupun giliran sudah pindah)
      for (let i = match.knockAnims.length - 1; i >= 0; i--) {
        const ka = match.knockAnims[i];
        ka.t += dt / ka.dur;
        if (ka.t >= 1) match.knockAnims.splice(i, 1);
      }

      if (match.done) return;

      if (match.phase === 'await_roll') {
        const pl = currentPlayer();
        if (pl.trait !== 'player') {
          match.aiTimer -= dt;
          if (match.aiTimer <= 0) startRoll(false);
        }
        return;
      }

      if (match.phase === 'rolling') {
        match.rollTimer += dt;
        const t = match.rollDuration > 0 ? match.rollTimer / match.rollDuration : 1;
        // Putar tampilan muka dadu secara deterministik (tidak menyentuh Math.random!)
        match.displayDie = ((Math.floor(match.rollTimer * 28) + match.dieValue) % 6) + 1;
        if (t >= 1) {
          finishRoll();
        }
        return;
      }

      if (match.phase === 'pause_turn') {
        match.pauseTimer -= dt;
        if (match.pauseTimer <= 0) passRoll();
        return;
      }

      if (match.phase === 'ai_decide') {
        match.aiTimer -= dt;
        if (match.aiTimer <= 0) runAiDecision();
        return;
      }

      if (match.phase === 'moving' && match.anim) {
        const a = match.anim;
        if (a.hopDur <= 0) {
          finishMove();
          return;
        }
        a.segT += dt / a.hopDur;
        while (a.segT >= 1 && a.segIdx < a.points.length - 1) {
          a.segT -= 1;
          a.segIdx += 1;
          if (a.segIdx < a.points.length - 1) {
            emit('hop', { seat: a.seat, segIdx: a.segIdx });
          }
        }
        if (a.segIdx >= a.points.length - 1) {
          finishMove();
        }
      }
    }

    function selectCycle(dir) {
      if (match.phase !== 'choose' || match.legalMoves.length === 0) return false;
      match.selectedTokenIdx = (match.selectedTokenIdx + dir + match.legalMoves.length) % match.legalMoves.length;
      return true;
    }

    function confirmSelectedMove() {
      if (match.phase !== 'choose') return false;
      if (match.legalMoves.length === 0) {
        const pl = currentPlayer();
        const fi = pl.cards.indexOf('flash');
        if (fi >= 0 && canUseCard(pl, fi)) return useCard(fi);
        const ri = pl.cards.indexOf('reroll');
        if (ri >= 0 && canUseCard(pl, ri)) return useCard(ri);
        nextTurn();
        return false;
      }
      const mv = match.legalMoves[match.selectedTokenIdx % match.legalMoves.length];
      return commitMove(mv.tokenId);
    }

    match.currentPlayer = currentPlayer;
    match.canUseCard = canUseCard;
    match.useCard = useCard;
    match.startRoll = startRoll;
    match.commitMove = commitMove;
    match.selectCycle = selectCycle;
    match.confirmSelectedMove = confirmSelectedMove;
    match.chooseBestAction = chooseBestAction;
    match.evaluateMove = evaluateMove;
    match.update = update;
    return match;
  }

  /* Satu papan, dua warna berseberangan. Dadu punya aliran acak sendiri sehingga
     animasi, keputusan komputer, dan urutan paket tidak bisa mengubah hasilnya. */
  function createDuel({ skill, seed, dice, net, fast }, onEvent) {
    const online = net.active;
    const localSeat = online && !net.first ? 2 : 0;
    const seats = [0, 2].map((seat) => {
      if (seat === localSeat) return { seat, name: 'Kamu', trait: 'player' };
      if (online) return { seat, name: 'Teman', trait: 'player' };
      const strength = { easy: 0.08, medium: 0.58, hard: 1 };
      return { seat, name: 'AI', trait: skill === 'easy' ? 'runner' : 'tactician', skill: strength[skill] };
    });
    const def = { duel: true, seats, tokens: 4, startOut: 0 };
    const game = createMatch(def, online ? handle : onEvent, { dice, localSeat, fast });

    // Slot jaringan hanya menyimpan pesan terbaru. Kirim ulang semua aksi dalam
    // giliran aktif, termasuk bonus. "r" = lempar, 0..3 = bidak. Nilai dadu dan
    // posisi akhir selalu dihitung oleh mesin di kedua sisi.
    let turn = 0;
    let actions = '';
    let pending = null;
    function handle(name, data) {
      if (name === 'turn') {
        turn++;
        actions = '';
        if (pending && pending.turn !== turn) pending = null;
      } else if (name === 'roll_start' || name === 'move_start') {
        actions += name === 'roll_start' ? 'r' : String(data.tokenId);
        if (data.seat === localSeat) net.publish({ seed, turn, actions });
      }
      if (onEvent) onEvent(name, data);
    }

    const mine = () => game.currentPlayer().seat === localSeat;
    const { startRoll, commitMove, confirmSelectedMove, update } = game;
    game.startRoll = () => mine() && startRoll(false);
    game.commitMove = (tokenId) => mine() && commitMove(tokenId);
    game.confirmSelectedMove = () => mine() && confirmSelectedMove();
    if (!online) return game;

    game.receive = (packet) => {
      if (!packet || game.done || packet.seed !== seed || typeof packet.actions !== 'string') return;
      if (packet.actions.length > 128 || !/^r[r0-3]*$/.test(packet.actions)) return;
      // Animasi di sini bisa tertinggal sedikit ketika teman mulai gilirannya.
      if (mine() && (game.phase === 'await_roll' || game.phase === 'choose')) return;
      if (packet.turn !== (mine() ? turn + 1 : turn)) return;
      if (!mine() && (packet.actions.length <= actions.length || !packet.actions.startsWith(actions))) return;
      if (!pending || packet.actions.length > pending.actions.length) pending = packet;
    };
    game.update = (dt) => {
      update(dt);
      if (!pending || game.done || mine() || pending.turn !== turn) return;
      if (game.phase !== 'await_roll' && game.phase !== 'choose') return;
      const action = pending.actions[actions.length];
      const valid = action === 'r' ? startRoll(false) : commitMove(Number(action));
      if (!valid || (pending && actions.length === pending.actions.length)) pending = null;
    };
    return game;
  }

  /* ---------- Antarmuka ---------- */
  if (typeof window === 'undefined' || !window.Supis || !window.Supis.mount) return;

  const Supis = window.Supis;
  const { sound, skins } = Supis;

  if (sound && sound.define) {
    sound.define({
      'ludo-roll':    [['noise', 1400, 620, 0.05, 0.25, 0], ['triangle', 320, 420, 0.04, 0.16, 0.06], ['noise', 1800, 740, 0.05, 0.22, 0.13], ['triangle', 460, 340, 0.05, 0.2, 0.22]],
      'ludo-land':    [['noise', 950, 320, 0.04, 0.3, 0], ['triangle', 280, 190, 0.07, 0.24, 0]],
      'ludo-hop':     [['triangle', 440, 620, 0.055, 0.22, 0]],
      'ludo-capture': [['noise', 1600, 220, 0.18, 0.45, 0], ['sawtooth', 420, 140, 0.16, 0.2, 0], ['square', 659, 988, 0.12, 0.14, 0.1]],
      'ludo-card':    [['sine', 659, 988, 0.09, 0.22, 0], ['triangle', 988, 1319, 0.14, 0.2, 0.06]],
      'ludo-wind':    [['noise', 650, 2400, 0.22, 0.26, 0], ['sine', 523, 880, 0.18, 0.18, 0.03]],
      'ludo-portal':  [['sine', 440, 1320, 0.2, 0.22, 0], ['triangle', 880, 1760, 0.18, 0.16, 0.05]],
      'ludo-home':    [['triangle', 523, 523, 0.08, 0.24, 0], ['triangle', 659, 659, 0.08, 0.24, 0.07], ['sine', 784, 1047, 0.22, 0.24, 0.14]],
      'ludo-safe':    [['sine', 784, 1047, 0.11, 0.16, 0]],
    });
  }

  // PRNG hiasan terpisah agar partikel/visual TIDAK mengganggu urutan Math.random() gameplay (syarat battle)
  let fxSeed = 0x51a7c9e3;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  let match = null;
  let particles = [];
  let floaters = [];
  let rings = [];
  let shake = 0;
  let boardCache = null;
  let boardCacheKey = '';

  function currentSkin() {
    return skins.data('ludo-raja');
  }

  function addFloater(x, y, text, color, size) {
    floaters.push({ x, y, text, color: color || '#fff6d4', size: size || 16, life: 0.85, maxLife: 0.85 });
  }

  function spawnRing(x, y, maxR, color) {
    if (Supis.reducedMotion) return;
    rings.push({ x, y, r: 8, maxR: maxR || 44, color: color || '#ffd447', life: 0.36, maxLife: 0.36 });
  }

  function trimParticles() {
    if (particles.length > 90) particles.splice(0, particles.length - 90);
  }

  function handleMatchEvent(name, data) {
    const sk = currentSkin();
    if (name === 'roll_start') {
      sound.play('ludo-roll');
    } else if (name === 'roll_end') {
      sound.play('ludo-land', data.value === 6 ? 1.25 : 1);
      if (data.value === 6 && !Supis.reducedMotion) {
        sk.spawnFx(particles, DICE_BOX.x + DICE_BOX.w * 0.5, DICE_BOX.y + 52, '#ffd447', 'card', fxRand);
        trimParticles();
      }
    } else if (name === 'hop') {
      sound.play('ludo-hop', 0.94 + Math.min(data.segIdx, 8) * 0.05);
    } else if (name === 'safe') {
      sound.play('ludo-safe');
      if (data.coord) spawnRing(data.coord.x, data.coord.y, 26, '#ffd447');
    } else if (name === 'gold_tile') {
      sound.play('ludo-card');
      if (data.coord) {
        if (!Supis.reducedMotion) sk.spawnFx(particles, data.coord.x, data.coord.y, '#ffd447', 'card', fxRand);
        trimParticles();
        addFloater(data.coord.x, data.coord.y - 12, '+KARTU!', '#ffe066', 15);
      }
    } else if (name === 'card_use') {
      sound.play('ludo-card', 1.15);
      const c = CARDS[data.cardId];
      if (c) addFloater(W * 0.5, BOARD_Y + 26, c.name.toUpperCase() + '!', c.rim, 17);
    } else if (name === 'special') {
      sound.play(data.kind === 'portal' ? 'ludo-portal' : 'ludo-wind');
      if (data.coord) {
        const col = data.kind === 'portal' ? '#c97dff' : '#4dc4e8';
        spawnRing(data.coord.x, data.coord.y, 44, col);
        if (!Supis.reducedMotion) sk.spawnFx(particles, data.coord.x, data.coord.y, col, 'card', fxRand);
        trimParticles();
        addFloater(data.coord.x, data.coord.y - 14, data.kind === 'portal' ? 'PORTAL +' + PORTAL_BOOST + '!' : 'ANGIN +' + WIND_BOOST + '!', col, 16);
      }
    } else if (name === 'capture') {
      sound.play('ludo-capture');
      if (!Supis.reducedMotion) shake = 7;
      if (data.coord) {
        const col = SEAT_PALETTES[data.attacker].main;
        spawnRing(data.coord.x, data.coord.y, 52, '#ff6b6b');
        if (!Supis.reducedMotion) sk.spawnFx(particles, data.coord.x, data.coord.y, col, 'capture', fxRand);
        trimParticles();
        addFloater(data.coord.x, data.coord.y - 16, 'PUKUL!', '#ffe169', 18);
      }
    } else if (name === 'home') {
      sound.play('ludo-home');
      if (data.coord) {
        const col = SEAT_PALETTES[data.seat].main;
        spawnRing(data.coord.x, data.coord.y, 58, '#ffd447');
        if (!Supis.reducedMotion) sk.spawnFx(particles, data.coord.x, data.coord.y, col, 'home', fxRand);
        trimParticles();
        addFloater(data.coord.x, data.coord.y - 16, data.exact ? 'PAS SINGGASANA!' : 'SINGGASANA!', '#fff3a8', 17);
      }
    } else if (name === 'end') {
      syncHud();
      const won = data.result === 'win';
      if (match.duel) {
        shell.finish({
          result: data.result,
          title: won ? 'Kamu menang!' : 'Lawan menang!',
          message: match.statusText,
        });
        return;
      }
      const lv = match.levelDef;
      const winPl = match.players.find((p) => p.seat === data.winnerSeat);
      shell.finish({
        result: data.result,
        stars: data.stars,
        score: data.score,
        title: won ? (lv.isBoss ? 'Bos Tumbang!' : 'Raja Papan!') : 'Lawan Lebih Cepat',
        message: won
          ? lv.name + ' tuntas dalam ' + data.turns + ' giliran. Skor ' + Supis.formatNumber(data.score) + '.'
          : (winPl ? winPl.name : 'Lawan') + ' lebih dulu ke Singgasana. Skor ' + Supis.formatNumber(data.score) + '.',
      });
    }
  }

  const shell = Supis.mount({
    id: 'ludo-raja',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'home',  label: 'Rumah', value: '0/2' },
    ],
    pausable: true,
    intro: {
      title: 'Ludo Raja',
      text: 'Lindungi bidakmu di petak bintang. Pukul lawan untuk mendapat giliran lagi.',
    },
    campaign,
    onStart({ level }) {
      if (shell.duel && shell.duel.active) {
        resetFx();
        const { seed, skill } = shell.duel;
        match = createDuel({ seed, skill, dice: Supis.randomFrom(seed), net: shell.net }, handleMatchEvent);
        boardCacheKey = '';
      } else startLevel(level);
    },
    onReady() {
      previewLevel(shell.level);
    },
    onPause() {},
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Ludo Raja');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  if (shell.net) shell.net.listen((packet) => {
    if (match && match.receive && (shell.state === 'playing' || shell.state === 'paused')) match.receive(packet);
  });

  document.addEventListener('supis:skin', () => {
    boardCacheKey = '';
  });

  function syncHud() {
    if (!match || match.duel) return;
    const me = match.players[0];
    shell.setHud('level', match.level + '/' + campaign.length);
    shell.setHud('score', match.score);
    shell.setHud('home', me.finished + '/' + match.levelDef.tokens);
  }

  function resetFx() {
    particles = [];
    floaters = [];
    rings = [];
    shake = 0;
  }

  function startLevel(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    match = createMatch(def, handleMatchEvent);
    boardCacheKey = '';
    syncHud();
  }

  function previewLevel(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    match = createMatch(def);
    boardCacheKey = '';
    syncHud();
  }

  /* ---------- Kontrol Mouse, Sentuh, dan Keyboard ---------- */
  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function findClickedLegalToken(pt) {
    if (!match || match.phase !== 'choose') return -1;
    const me = match.currentPlayer();
    let bestId = -1;
    let bestDist = 30; // radius ketuk besar >= 44px diameter di HP
    for (let i = 0; i < match.legalMoves.length; i++) {
      const mv = match.legalMoves[i];
      const tok = me.tokens[mv.tokenId];
      const pos = tokenCoord(me.seat, tok.id, tok.steps);
      const d = Math.hypot(pt.x - pos.x, pt.y - pos.y);
      if (d < bestDist) {
        bestDist = d;
        bestId = tok.id;
      }
    }
    return bestId;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !match || match.done) return;
    event.preventDefault();
    const pt = view.toLogical(event);
    const cur = match.currentPlayer();
    if (cur.seat !== match.localSeat) return;

    // 1. Klik nampan dadu
    if (hitRect(pt, DICE_BOX)) {
      if (match.phase === 'await_roll') {
        match.startRoll(false);
        syncHud();
      } else if (match.phase === 'choose' && match.legalMoves.length >= 1) {
        match.confirmSelectedMove();
        syncHud();
      }
      return;
    }

    // 2. Klik salah satu dari 2 slot kartu kekuatan
    for (let s = 0; s < CARD_SLOTS.length; s++) {
      if (hitRect(pt, CARD_SLOTS[s])) {
        if (match.canUseCard(cur, s)) {
          match.useCard(s);
          syncHud();
        } else if (match.phase === 'await_roll' && cur.cards[s]) {
          addFloater(CARD_SLOTS[s].x + CARD_SLOTS[s].w * 0.5, CARD_SLOTS[s].y - 6, 'Lempar dadu dulu!', '#ffd452', 14);
        }
        return;
      }
    }

    // 3. Klik bidak sendiri yang sah melangkah
    if (match.phase === 'choose') {
      const tid = findClickedLegalToken(pt);
      if (tid >= 0) {
        match.commitMove(tid);
        syncHud();
        return;
      }
      // Jika hanya 1 bidak sah dan pemain mengetuk papan di dekatnya, tetap bantu gerakkan
      if (!match.duel && match.legalMoves.length === 1 && pt.y >= BOARD_Y && pt.y <= BOARD_Y + BOARD_SIZE) {
        match.commitMove(match.legalMoves[0].tokenId);
        syncHud();
      }
    }
  });

  shell.onKey((code, info) => {
    if (!match || match.done) return false;
    const cur = match.currentPlayer();
    if (cur.seat !== match.localSeat) return false;
    if (info && info.repeat) return true;

    if (code === 'Space' || code === 'Enter') {
      if (match.phase === 'await_roll') {
        match.startRoll(false);
        syncHud();
      } else if (match.phase === 'choose') {
        match.confirmSelectedMove();
        syncHud();
      }
      return true;
    }
    if (code === 'ArrowLeft' || code === 'KeyA') {
      if (match.selectCycle(-1)) sound.play('click');
      return true;
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      if (match.selectCycle(1)) sound.play('click');
      return true;
    }
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4') {
      const idx = Number(code.slice(5)) - 1;
      if (match.phase === 'choose' && match.legalMoves.some((m) => m.tokenId === idx)) {
        match.commitMove(idx);
        syncHud();
      }
      return true;
    }
    if (code === 'KeyQ' || code === 'KeyC') {
      if (match.canUseCard(cur, 0)) {
        match.useCard(0);
        syncHud();
      }
      return true;
    }
    if (code === 'KeyW' || code === 'KeyV') {
      if (match.canUseCard(cur, 1)) {
        match.useCard(1);
        syncHud();
      }
      return true;
    }
    return false;
  });

  /* ---------- Cache Papan Statis 15x15 (Ringan 60fps!) ---------- */
  function roundRect(c, x, y, w, h, rad) {
    const r = Math.min(rad, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function drawStarIcon(c, x, y, r, fill, stroke) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.44;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 1.2;
      c.stroke();
    }
  }

  function ensureBoardCache() {
    if (!match || typeof document === 'undefined') return null;
    const sk = currentSkin();
    const key = sk.id + ':' + match.level;
    if (boardCache && boardCacheKey === key) return boardCache;

    if (!boardCache) {
      boardCache = document.createElement('canvas');
      boardCache.width = W;
      boardCache.height = BOARD_Y + BOARD_SIZE + 14;
    }
    const bc = boardCache.getContext('2d');
    const th = sk.theme;
    const activeSeatSet = new Set(match.players.map((p) => p.seat));

    bc.clearRect(0, 0, boardCache.width, boardCache.height);

    // Bingkai kayu istana berukir kuningan di sekeliling papan
    roundRect(bc, BOARD_X - 8, BOARD_Y - 8, BOARD_SIZE + 16, BOARD_SIZE + 16, 14);
    const fg = bc.createLinearGradient(0, BOARD_Y - 8, 0, BOARD_Y + BOARD_SIZE + 8);
    fg.addColorStop(0, th.frameInner);
    fg.addColorStop(1, th.frameOuter);
    bc.fillStyle = fg;
    bc.fill();
    bc.strokeStyle = th.frameRim;
    bc.lineWidth = 2.6;
    bc.stroke();

    // Alas papan utama
    roundRect(bc, BOARD_X, BOARD_Y, BOARD_SIZE, BOARD_SIZE, 6);
    bc.fillStyle = th.boardBg;
    bc.fill();

    // 1. Gambar 52 petak jalur luar
    for (let i = 0; i < TRACK.length; i++) {
      const col = TRACK[i][0];
      const row = TRACK[i][1];
      const x = BOARD_X + col * CELL;
      const y = BOARD_Y + row * CELL;
      const startSeat = SEAT_START.indexOf(i);

      if (startSeat >= 0) {
        bc.fillStyle = SEAT_PALETTES[startSeat].main;
      } else if (match.portalSet.has(i)) {
        bc.fillStyle = '#e9d6ff';
      } else if (match.windSet.has(i)) {
        bc.fillStyle = '#d4f1fc';
      } else if (match.goldSet.has(i)) {
        bc.fillStyle = '#fff0b8';
      } else if (SAFE_TRACK.has(i)) {
        bc.fillStyle = '#f5e8c8';
      } else {
        bc.fillStyle = th.tileLight;
      }
      bc.fillRect(x, y, CELL, CELL);
      bc.strokeStyle = th.tileBorder;
      bc.lineWidth = 1;
      bc.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);

      const cx = x + CELL * 0.5;
      const cy = y + CELL * 0.5;

      // Ikon petak khusus
      if (startSeat >= 0) {
        drawStarIcon(bc, cx, cy, 8.5, '#fff7dc', SEAT_PALETTES[startSeat].dark);
      } else if (SAFE_TRACK.has(i)) {
        drawStarIcon(bc, cx, cy, 9.5, '#f2b82e', '#784800');
      } else if (match.goldSet.has(i)) {
        // Simbol kartu emas
        roundRect(bc, cx - 7, cy - 9, 14, 18, 3);
        bc.fillStyle = '#f0a81e';
        bc.fill();
        bc.strokeStyle = '#6e4200';
        bc.lineWidth = 1.3;
        bc.stroke();
        drawStarIcon(bc, cx, cy, 4.5, '#fff9db');
      } else if (match.windSet.has(i)) {
        // Simbol angin dorong +3 (panah mengikuti arah jalur)
        const nextCell = TRACK[(i + 1) % 52];
        const ang = Math.atan2(nextCell[1] - row, nextCell[0] - col);
        bc.save();
        bc.translate(cx, cy);
        bc.rotate(ang);
        bc.strokeStyle = '#0e7490';
        bc.lineWidth = 2.4;
        bc.lineCap = 'round';
        bc.lineJoin = 'round';
        bc.beginPath();
        bc.moveTo(-7, -5); bc.lineTo(-1, 0); bc.lineTo(-7, 5);
        bc.moveTo(1, -5); bc.lineTo(7, 0); bc.lineTo(1, 5);
        bc.stroke();
        bc.restore();
      } else if (match.portalSet.has(i)) {
        // Simbol pusaran portal cakra +5
        bc.strokeStyle = '#7c2dc9';
        bc.lineWidth = 2.2;
        bc.beginPath();
        bc.arc(cx, cy, 9, 0, Math.PI * 2);
        bc.stroke();
        bc.fillStyle = '#b46bff';
        bc.beginPath();
        bc.arc(cx, cy, 4.5, 0, Math.PI * 2);
        bc.fill();
      }
    }

    // 2. Gambar 4 jalur rumah berwarna
    for (let s = 0; s < 4; s++) {
      const pal = SEAT_PALETTES[s];
      const lane = HOME_LANES[s];
      const active = activeSeatSet.has(s);
      for (let k = 0; k < lane.length; k++) {
        const x = BOARD_X + lane[k][0] * CELL;
        const y = BOARD_Y + lane[k][1] * CELL;
        bc.fillStyle = active ? pal.main : '#dfd6c3';
        bc.fillRect(x, y, CELL, CELL);
        bc.strokeStyle = active ? pal.dark : th.tileBorder;
        bc.lineWidth = 1;
        bc.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
        if (active) {
          bc.fillStyle = 'rgba(255, 255, 255, 0.22)';
          bc.fillRect(x + 4, y + 4, CELL - 8, CELL - 8);
        }
      }
    }

    // 3. Gambar Singgasana Tengah (3x3 = col 6..8, row 6..8)
    const hx = BOARD_X + 6 * CELL;
    const hy = BOARD_Y + 6 * CELL;
    const hs = 3 * CELL;
    const hcx = hx + hs * 0.5;
    const hcy = hy + hs * 0.5;

    const tris = [
      { seat: 0, pts: [[hx, hy + hs], [hx + hs, hy + hs], [hcx, hcy]] }, // bawah
      { seat: 1, pts: [[hx, hy], [hx, hy + hs], [hcx, hcy]] },           // kiri
      { seat: 2, pts: [[hx, hy], [hx + hs, hy], [hcx, hcy]] },           // atas
      { seat: 3, pts: [[hx + hs, hy], [hx + hs, hy + hs], [hcx, hcy]] }, // kanan
    ];
    for (let i = 0; i < tris.length; i++) {
      const tr = tris[i];
      const active = activeSeatSet.has(tr.seat);
      bc.beginPath();
      bc.moveTo(tr.pts[0][0], tr.pts[0][1]);
      bc.lineTo(tr.pts[1][0], tr.pts[1][1]);
      bc.lineTo(tr.pts[2][0], tr.pts[2][1]);
      bc.closePath();
      bc.fillStyle = active ? SEAT_PALETTES[tr.seat].main : '#cfc5b0';
      bc.fill();
      bc.strokeStyle = '#3b240c';
      bc.lineWidth = 1.5;
      bc.stroke();
    }
    // Medali mahkota di tengah Singgasana
    bc.beginPath();
    bc.arc(hcx, hcy, 15, 0, Math.PI * 2);
    bc.fillStyle = '#ffd447';
    bc.fill();
    bc.strokeStyle = '#6b4000';
    bc.lineWidth = 2;
    bc.stroke();
    // Ikon mahkota kecil di tengah
    bc.fillStyle = '#6b4000';
    bc.beginPath();
    bc.moveTo(hcx - 7, hcy + 5);
    bc.lineTo(hcx - 8, hcy - 4);
    bc.lineTo(hcx - 3, hcy);
    bc.lineTo(hcx, hcy - 6);
    bc.lineTo(hcx + 3, hcy);
    bc.lineTo(hcx + 8, hcy - 4);
    bc.lineTo(hcx + 7, hcy + 5);
    bc.closePath();
    bc.fill();

    // 4. Gambar 4 Kandang Sudut (6x6 sel = 180x180)
    for (let s = 0; s < 4; s++) {
      const br = BASE_RECTS[s];
      const bx = BOARD_X + br.col * CELL;
      const by = BOARD_Y + br.row * CELL;
      const bs = 6 * CELL;
      const pal = SEAT_PALETTES[s];
      const pl = match.players.find((p) => p.seat === s);

      bc.fillStyle = pl ? pal.main : '#d5ccb8';
      bc.fillRect(bx, by, bs, bs);
      bc.strokeStyle = pl ? pal.dark : '#9e927c';
      bc.lineWidth = 2;
      bc.strokeRect(bx + 1, by + 1, bs - 2, bs - 2);

      // Kotak gading di dalam kandang
      roundRect(bc, bx + 14, by + 34, bs - 28, bs - 48, 12);
      bc.fillStyle = pl ? '#fffaf0' : '#ece5d5';
      bc.fill();
      bc.strokeStyle = pl ? pal.dark : '#b5aa95';
      bc.lineWidth = 1.6;
      bc.stroke();

      if (pl) {
        // 4 dudukan bidak
        for (let k = 0; k < match.levelDef.tokens; k++) {
          const off = BASE_OFFSETS[k];
          const sx = BOARD_X + (br.col + off[0]) * CELL;
          const sy = BOARD_Y + (br.row + off[1]) * CELL;
          bc.beginPath();
          bc.arc(sx, sy, 15, 0, Math.PI * 2);
          bc.fillStyle = pal.tint;
          bc.fill();
          bc.strokeStyle = pal.main;
          bc.lineWidth = 2;
          bc.stroke();
        }
        // Nama & lencana sifat di bagian atas kandang
        const tag = pl.boss ? 'BOS: ' + pl.name : pl.name;
        bc.fillStyle = '#ffffff';
        bc.font = '700 13px Lexend, sans-serif';
        bc.textAlign = 'left';
        bc.textBaseline = 'middle';
        bc.fillText(tag, bx + 12, by + 17);

        // Lencana sifat di kanan atas kandang
        const trLabel = match.duel ? pal.name.toUpperCase() : TRAIT_INFO[pl.trait].label;
        bc.font = '700 10px Lexend, sans-serif';
        const tw = bc.measureText(trLabel).width + 12;
        roundRect(bc, bx + bs - tw - 10, by + 7, tw, 19, 6);
        bc.fillStyle = pl.boss ? '#ffd447' : 'rgba(10, 14, 28, 0.36)';
        bc.fill();
        bc.fillStyle = pl.boss ? '#3b2000' : '#fff8e8';
        bc.textAlign = 'center';
        bc.fillText(trLabel, bx + bs - tw * 0.5 - 10, by + 17);
      } else {
        // Sudut non-aktif: ornamen ketupat halus
        bc.strokeStyle = 'rgba(110, 96, 74, 0.25)';
        bc.lineWidth = 2;
        const cx = bx + bs * 0.5;
        const cy = by + bs * 0.5 + 8;
        bc.beginPath();
        bc.moveTo(cx, cy - 28); bc.lineTo(cx + 28, cy); bc.lineTo(cx, cy + 28); bc.lineTo(cx - 28, cy);
        bc.closePath();
        bc.stroke();
      }
    }

    boardCacheKey = key;
    return boardCache;
  }

  /* ---------- Renderer Utama ---------- */
  function drawTopBanner() {
    if (!match) return;
    const ch = CHAPTER_INFO[match.duel ? 1 : match.chapter];
    const sk = currentSkin();

    // Latar bilah atas
    ctx.fillStyle = ch.banner;
    ctx.fillRect(0, 0, W, 48);
    ctx.fillStyle = sk.theme.frameRim;
    ctx.fillRect(0, 46, W, 2.5);

    // Kiri: Babak & Nama Level
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ch.accent;
    ctx.font = match.duel ? '700 13px Lexend, sans-serif' : '700 11px Lexend, sans-serif';
    ctx.fillText(match.duel ? 'LUDO KLASIK  •  1 LAWAN 1' : 'BABAK ' + match.chapter + ': ' + ch.title.toUpperCase(), 14, 15);

    ctx.fillStyle = '#fff9eb';
    ctx.font = '700 14px Lexend, sans-serif';
    ctx.fillText(match.duel ? 'Bidakmu berwarna ' + SEAT_PALETTES[match.localSeat].name.toLowerCase() : match.levelDef.name, 14, 33);

    // Kanan: Aturan khusus babak + pil giliran aktif
    const cur = match.currentPlayer();
    const curPal = SEAT_PALETTES[cur.seat];
    const pillW = 148;
    const pillX = W - pillW - 12;
    roundRect(ctx, pillX, 9, pillW, 30, 15);
    ctx.fillStyle = curPal.main;
    ctx.fill();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.textAlign = 'center';
    const turn = cur.seat === match.localSeat ? 'GILIRAN KAMU' : (match.duel ? 'GILIRAN ' : '') + cur.name.toUpperCase();
    ctx.fillText(turn, pillX + pillW * 0.5, 24.5);
  }

  function drawActiveCornerGlow(time) {
    if (!match) return;
    const cur = match.currentPlayer();
    const br = BASE_RECTS[cur.seat];
    const bx = BOARD_X + br.col * CELL;
    const by = BOARD_Y + br.row * CELL;
    const bs = 6 * CELL;
    const alpha = 0.5 + 0.35 * Math.sin(time * 6);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 96, ' + alpha.toFixed(2) + ')';
    ctx.lineWidth = 4;
    ctx.strokeRect(bx + 2, by + 2, bs - 4, bs - 4);
    ctx.restore();
  }

  function drawAllTokens(time) {
    if (!match) return;
    const sk = currentSkin();
    const cur = match.currentPlayer();
    const legalMap = new Map();
    if (cur.seat === match.localSeat && match.phase === 'choose') {
      for (let i = 0; i < match.legalMoves.length; i++) {
        legalMap.set(match.legalMoves[i].tokenId, i);
      }
    }

    // Kelompokkan bidak diam yang berbagi koordinat sama agar tersusun rapi berdampingan
    const groups = new Map();
    const movingKey = match.anim ? match.anim.seat + ':' + match.anim.tokenId : '';
    const knockSet = new Set(match.knockAnims.map((k) => k.seat + ':' + k.tokenId));

    for (let p = 0; p < match.players.length; p++) {
      const pl = match.players[p];
      for (let t = 0; t < pl.tokens.length; t++) {
        const tok = pl.tokens[t];
        const key = pl.seat + ':' + tok.id;
        if (key === movingKey || knockSet.has(key)) continue;
        const pos = tokenCoord(pl.seat, tok.id, tok.steps);
        const bucket = Math.round(pos.x) + ',' + Math.round(pos.y);
        if (!groups.has(bucket)) groups.set(bucket, []);
        groups.get(bucket).push({ pl, tok, pos });
      }
    }

    const drawList = [];
    groups.forEach((items) => {
      const n = items.length;
      for (let i = 0; i < n; i++) {
        const it = items[i];
        let ox = 0;
        let oy = 0;
        let scale = 1;
        if (n === 2) {
          ox = i === 0 ? -6.5 : 6.5;
          scale = 0.86;
        } else if (n === 3) {
          const ang = (i * Math.PI * 2) / 3 - Math.PI / 2;
          ox = Math.cos(ang) * 7.5;
          oy = Math.sin(ang) * 6;
          scale = 0.8;
        } else if (n >= 4) {
          ox = (i % 2 === 0 ? -6.5 : 6.5);
          oy = (i < 2 ? -5 : 5);
          scale = 0.74;
        }
        const legalIdx = it.pl.seat === match.localSeat ? legalMap.get(it.tok.id) : undefined;
        const isSel = legalIdx !== undefined && legalIdx === (match.selectedTokenIdx % Math.max(1, match.legalMoves.length));
        const idleHop = legalIdx !== undefined && !Supis.reducedMotion ? Math.abs(Math.sin(time * 6 + i)) * 5 : 0;
        drawList.push({
          x: it.pos.x + ox,
          y: it.pos.y + oy,
          seat: it.pl.seat,
          r: it.tok.steps === 56 ? 9 : 11.5,
          scale,
          jump: idleHop,
          shield: it.tok.shield,
          selectable: legalIdx !== undefined,
          selected: isSel,
          badge: legalIdx !== undefined ? String(it.tok.id + 1) : '',
        });
      }
    });

    // Bidak yang sedang melompat (animasi parabola per petak!)
    if (match.anim) {
      const a = match.anim;
      const i0 = Math.min(a.segIdx, a.points.length - 1);
      const i1 = Math.min(i0 + 1, a.points.length - 1);
      const p0 = a.points[i0];
      const p1 = a.points[i1];
      const frac = clamp(a.segT, 0, 1);
      const x = p0.x + (p1.x - p0.x) * frac;
      const y = p0.y + (p1.y - p0.y) * frac;
      const jumpH = Supis.reducedMotion ? 0 : Math.sin(frac * Math.PI) * 18;
      const pl = match.players.find((p) => p.seat === a.seat);
      const tok = pl && pl.tokens[a.tokenId];
      drawList.push({
        x, y, seat: a.seat, r: 12.2, scale: 1.06, jump: jumpH,
        shield: Boolean(a.applyShield || (tok && tok.shield)),
        selectable: false, selected: false, badge: '',
      });
    }

    // Bidak yang terpental balik ke kandang
    for (let i = 0; i < match.knockAnims.length; i++) {
      const ka = match.knockAnims[i];
      const frac = clamp(ka.t, 0, 1);
      const x = ka.from.x + (ka.to.x - ka.from.x) * frac;
      const y = ka.from.y + (ka.to.y - ka.from.y) * frac;
      const jumpH = Supis.reducedMotion ? 0 : Math.sin(frac * Math.PI) * 34;
      drawList.push({
        x, y, seat: ka.seat, r: 11.5, scale: 1 - frac * 0.15, jump: jumpH,
        shield: false, selectable: false, selected: false, badge: '',
      });
    }

    // Urutkan berdasarkan y supaya kedalaman 2.5D rapi (bidak di bawah menutup yang di atas)
    drawList.sort((a, b) => a.y - b.y);
    for (let i = 0; i < drawList.length; i++) {
      const d = drawList[i];
      sk.drawPawn(ctx, d.x, d.y, d.r, SEAT_PALETTES[d.seat], time, {
        jump: d.jump,
        scale: d.scale,
        shield: d.shield,
        selectable: d.selectable,
        selected: d.selected,
        badge: d.badge,
      });
    }
  }

  function drawBottomPanel(time) {
    if (!match) return;
    const sk = currentSkin();
    const th = sk.theme;
    const cur = match.currentPlayer();
    const me = match.players[0];

    // Latar panel bawah (nampan kayu/beludru)
    ctx.fillStyle = th.trayBg;
    ctx.fillRect(0, BOARD_Y + BOARD_SIZE + 6, W, H - (BOARD_Y + BOARD_SIZE + 6));
    ctx.fillStyle = th.trayBorder;
    ctx.fillRect(0, BOARD_Y + BOARD_SIZE + 6, W, 2.5);

    // 1. Nampan Dadu 3D (kiri bawah)
    const canRoll = cur.seat === match.localSeat && match.phase === 'await_roll';
    const canQuickStep = cur.seat === match.localSeat && match.phase === 'choose' && match.legalMoves.length >= 1;
    roundRect(ctx, DICE_BOX.x, DICE_BOX.y, DICE_BOX.w, DICE_BOX.h, 14);
    ctx.fillStyle = canRoll ? SEAT_PALETTES[match.localSeat].dark : '#1b1424';
    ctx.fill();
    ctx.strokeStyle = canRoll ? '#ffd447' : th.trayBorder;
    ctx.lineWidth = canRoll ? 2.6 : 1.8;
    ctx.stroke();

    // Bantalan dalam dadu
    roundRect(ctx, DICE_BOX.x + 8, DICE_BOX.y + 8, DICE_BOX.w - 16, 86, 10);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fill();

    const rollT = match.phase === 'rolling' && match.rollDuration > 0 ? clamp(match.rollTimer / match.rollDuration, 0, 1) : 0;
    const dieRot = rollT > 0 && !Supis.reducedMotion ? rollT * Math.PI * 3.5 : 0;
    sk.drawDie(ctx, DICE_BOX.x + DICE_BOX.w * 0.5, DICE_BOX.y + 51, 52, match.displayDie, time, {
      rollT: Supis.reducedMotion ? 0 : rollT,
      rot: dieRot,
      ready: canRoll,
    });

    // Teks ajakan bawah dadu
    ctx.fillStyle = canRoll ? '#ffe47a' : '#e6dcc8';
    ctx.font = '700 14px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const diceLabel = canRoll
      ? 'KETUK DADU'
      : canQuickStep
        ? 'JALANKAN (' + (match.dieValue + match.activeBonus + (match.activeFlash ? 4 : 0)) + ')'
        : match.phase === 'rolling'
          ? 'BERGULING...'
          : match.duel ? 'TUNGGU' : cur.seat === 0 ? 'PILIH AKSI' : 'GILIRAN AI';
    ctx.fillText(diceLabel, DICE_BOX.x + DICE_BOX.w * 0.5, DICE_BOX.y + 112);

    // 2. Bar Status (kanan atas panel bawah)
    roundRect(ctx, STATUS_BOX.x, STATUS_BOX.y, STATUS_BOX.w, STATUS_BOX.h, 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 212, 71, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#fff5dc';
    ctx.font = '600 13px Lexend, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(match.statusText, STATUS_BOX.x + 11, STATUS_BOX.y + STATUS_BOX.h * 0.5 + 0.5, STATUS_BOX.w - 22);

    if (match.duel) {
      match.players.forEach((player, index) => {
        const r = CARD_SLOTS[index];
        const pal = SEAT_PALETTES[player.seat];
        roundRect(ctx, r.x, r.y, r.w, r.h, 12);
        ctx.fillStyle = pal.dark;
        ctx.fill();
        ctx.strokeStyle = player === cur ? '#ffd447' : pal.light;
        ctx.lineWidth = player === cur ? 2.4 : 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = pal.tint;
        ctx.font = '700 14px Lexend, sans-serif';
        ctx.fillText(player.name + ' • ' + pal.name, r.x + r.w / 2, r.y + 18);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 24px Lexend, sans-serif';
        ctx.fillText(player.finished + ' / 4', r.x + r.w / 2, r.y + 44);
        ctx.fillStyle = pal.tint;
        ctx.font = '600 12px Lexend, sans-serif';
        ctx.fillText('BIDAK FINIS', r.x + r.w / 2, r.y + 69);
      });
      return;
    }

    // 3. Dua Slot Kartu Kekuatan Raja (kanan bawah)
    const keysHint = ['Q', 'W'];
    for (let s = 0; s < CARD_SLOTS.length; s++) {
      const r = CARD_SLOTS[s];
      const cid = me.cards[s];
      const usable = cur.seat === 0 && match.canUseCard(me, s);

      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      if (cid) {
        const c = CARDS[cid];
        ctx.fillStyle = usable ? c.bg : '#2a2636';
        ctx.fill();
        ctx.strokeStyle = usable ? '#ffe26a' : 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = usable ? 2.6 : 1.5;
        ctx.stroke();

        // Lencana tombol shortcut [Q] / [W]
        roundRect(ctx, r.x + r.w - 28, r.y + 7, 21, 19, 5);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.fill();
        ctx.fillStyle = '#fff2c4';
        ctx.font = '700 11px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(keysHint[s], r.x + r.w - 17.5, r.y + 17);

        // Nama kartu & efek
        ctx.textAlign = 'left';
        ctx.fillStyle = usable ? c.rim : '#b5aec2';
        ctx.font = '700 11px Lexend, sans-serif';
        ctx.fillText('KARTU RAJA', r.x + 10, r.y + 18);

        ctx.fillStyle = usable ? '#ffffff' : '#d0cadb';
        ctx.font = '700 15px Lexend, sans-serif';
        ctx.fillText(c.name, r.x + 10, r.y + 42);

        ctx.fillStyle = usable ? c.text : '#9e97ad';
        ctx.font = '600 12px Lexend, sans-serif';
        ctx.fillText(c.desc, r.x + 10, r.y + 66);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 212, 71, 0.25)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = 'rgba(240, 228, 200, 0.52)';
        ctx.font = '700 13px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Slot Kartu ' + (s + 1), r.x + r.w * 0.5, r.y + 34);
        ctx.font = '600 11px Lexend, sans-serif';
        ctx.fillText('Petak Emas / Pukul', r.x + r.w * 0.5, r.y + 56);
      }
    }
  }

  function render(time) {
    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    const sk = currentSkin();
    ctx.fillStyle = sk.theme.frameOuter;
    ctx.fillRect(0, 0, W, H);

    const cache = ensureBoardCache();
    if (cache) ctx.drawImage(cache, 0, 0);

    drawTopBanner();
    drawActiveCornerGlow(time);
    drawAllTokens(time);
    drawBottomPanel(time);

    // Cincin efek
    for (let i = 0; i < rings.length; i++) {
      const rg = rings[i];
      const p = 1 - rg.life / rg.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 3 * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Partikel
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - pt.r);
        ctx.lineTo(pt.x + pt.r, pt.y);
        ctx.lineTo(pt.x, pt.y + pt.r);
        ctx.lineTo(pt.x - pt.r, pt.y);
        ctx.closePath();
        ctx.fill();
      } else if (pt.shape === 'star') {
        drawStarIcon(ctx, pt.x, pt.y, pt.r * 1.3, pt.color);
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * (0.45 + 0.55 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Teks melayang
    for (let i = 0; i < floaters.length; i++) {
      const fl = floaters[i];
      const a = clamp(fl.life / fl.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '700 ' + fl.size + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(12, 16, 30, 0.88)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function update(dt) {
    if (!match) return;
    match.update(dt);
    syncHud();

    if (shake > 0) shake = Math.max(0, shake - dt * 26);

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 210 * dt;
      }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const fl = floaters[i];
      fl.life -= dt;
      fl.y -= 30 * dt;
      if (fl.life <= 0) floaters.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
  }

  shell.loop(update, render);

  /* ---------- AI Battle (shell.bot) ---------- */
  // Menggunakan ai.rand() untuk seluruh keputusan bot, TIDAK pernah memanggil Math.random()!
  let brain = { match: null, wait: 0 };
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!match || match.done || match.duel) return;
      if (brain.match !== match) {
        brain = { match, wait: 0.25 };
      }
      const cur = match.currentPlayer();
      if (cur.seat !== 0) return;
      if (match.phase !== 'await_roll' && match.phase !== 'choose') return;

      brain.wait -= dt;
      if (brain.wait > 0) return;

      const pace = ai.level === 'easy' ? 0.72 + ai.rand() * 0.45 : ai.level === 'medium' ? 0.34 + ai.rand() * 0.2 : 0.16 + ai.rand() * 0.12;
      brain.wait = pace;

      if (match.phase === 'await_roll') {
        match.startRoll(false);
        syncHud();
        return;
      }

      if (match.phase === 'choose') {
        const trait = ai.level === 'easy' ? 'runner' : 'tactician';
        const act = match.chooseBestAction(cur, trait, ai.skill, ai.rand);
        if (act.useCardSlot !== undefined && (match.legalMoves.length === 0 || ai.level !== 'easy' || ai.rand() < 0.25)) {
          match.useCard(act.useCardSlot);
          syncHud();
          return;
        }
        if (act.tokenId >= 0) {
          match.commitMove(act.tokenId);
          syncHud();
        } else {
          match.confirmSelectedMove();
          syncHud();
        }
      }
    });
  }

  shell.ready();
})();
