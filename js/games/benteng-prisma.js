/* Benteng Prisma — Neon Stained-Glass Brick Breaker (50 Level, 5 Babak, 3 Kesulitan).
   Vanilla JS murni, tanpa dependensi eksternal dan tanpa Path2D. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const TAU = Math.PI * 2;
  const W = 480;
  const H = 680;
  const WALL_L = 12;
  const WALL_R = W - 12;
  const WALL_T = 48;
  const PADDLE_Y = 626;
  const PADDLE_H = 16;
  const BALL_R = 8.5;
  const MAX_BALLS = 6;
  const OVERDRIVE_THRESHOLD = 8;
  const OVERDRIVE_DURATION = 7.5;

  const GRID_COLS = 10;
  const GRID_X = 18;
  const GRID_Y = 68;
  const BRICK_GAP = 4;
  const BRICK_W = (W - GRID_X * 2 - BRICK_GAP * (GRID_COLS - 1)) / GRID_COLS;
  const BRICK_H = 22;

  /* ---------- Definisi Suara Web Audio ---------- */
  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'prisma-hit': [
        ['triangle', 680, 920, 0.06, 0.22, 0],
        ['sine', 1360, 1100, 0.05, 0.12, 0.01],
      ],
      'prisma-break': [
        ['triangle', 740, 1180, 0.08, 0.24, 0],
        ['sine', 1480, 1980, 0.09, 0.16, 0.02],
        ['noise', 5600, 2800, 0.045, 0.14, 0],
      ],
      'prisma-tnt': [
        ['noise', 1900, 140, 0.34, 0.55, 0],
        ['triangle', 175, 48, 0.32, 0.36, 0],
        ['sine', 640, 220, 0.18, 0.16, 0.04],
      ],
      'prisma-power': [
        ['triangle', 523, 784, 0.08, 0.2, 0],
        ['triangle', 784, 1047, 0.09, 0.2, 0.07],
        ['sine', 1047, 1568, 0.16, 0.18, 0.14],
      ],
      'prisma-laser': [
        ['sawtooth', 1420, 420, 0.08, 0.15, 0],
        ['sine', 960, 320, 0.06, 0.1, 0],
      ],
      'prisma-paddle': [
        ['triangle', 320, 520, 0.075, 0.26, 0],
        ['sine', 640, 760, 0.05, 0.12, 0.015],
      ],
      'prisma-portal': [
        ['sine', 420, 1280, 0.14, 0.2, 0],
        ['triangle', 840, 520, 0.14, 0.16, 0.05],
      ],
      'prisma-fever': [
        ['triangle', 523, 784, 0.08, 0.24, 0],
        ['triangle', 784, 1047, 0.09, 0.24, 0.07],
        ['sine', 1047, 1568, 0.14, 0.24, 0.14],
        ['sine', 1568, 2093, 0.22, 0.2, 0.22],
      ],
      'prisma-prism': [
        ['sine', 1047, 1760, 0.09, 0.2, 0],
        ['triangle', 1319, 2093, 0.11, 0.16, 0.03],
      ],
    });
  }

  /* ---------- Pengaturan Kesulitan ---------- */
  const DIFFS = {
    easy: {
      label: 'Santai',
      paddleW: 114,
      ballSpeed: 345,
      lives: 4,
      scoreMult: 1.0,
      dropRate: 0.30,
      laserCd: 0.36,
    },
    normal: {
      label: 'Normal',
      paddleW: 92,
      ballSpeed: 405,
      lives: 3,
      scoreMult: 1.0,
      dropRate: 0.23,
      laserCd: 0.40,
    },
    hard: {
      label: 'Kilat',
      paddleW: 76,
      ballSpeed: 475,
      lives: 2,
      scoreMult: 1.35,
      dropRate: 0.20,
      laserCd: 0.44,
    },
  };

  /* ---------- Konfigurasi Power-up (6 Jenis) ---------- */
  const POWER_META = {
    multi:  { code: '3×', name: 'Multi-Bola', color: '#32f5ff', bg: '#0c3b52' },
    wide:   { code: '↔',  name: 'Pelontar Lebar', color: '#45ff9a', bg: '#0b422a' },
    fire:   { code: '★',  name: 'Bola Api', color: '#ff6a2b', bg: '#521d0c' },
    laser:  { code: '⚡', name: 'Meriam Laser', color: '#ff4fd8', bg: '#4f0f45' },
    magnet: { code: '∪',  name: 'Magnet', color: '#c278ff', bg: '#321459' },
    life:   { code: '+♥', name: '+1 Nyawa', color: '#ffd452', bg: '#523c0b' },
  };

  /* ---------- Palet Kaca Patri per Baris ---------- */
  const ROW_PALETTE = [
    ['#ff54d8', '#b81e98'],
    ['#a855f7', '#6b21a8'],
    ['#38bdf8', '#0284c7'],
    ['#2dd4bf', '#0d9488'],
    ['#fbbf24', '#d97706'],
    ['#fb7185', '#e11d48'],
    ['#818cf8', '#4f46e5'],
    ['#34d399', '#059669'],
  ];

  /* ---------- 50 Level Buatan Tangan dalam 5 Babak ----------
     Simbol peta (10 karakter per baris):
       '.' kosong
       '1' kaca patri normal (1 HP)
       '2' kaca pelindung (2 HP)
       '3' bata perisai / regenerasi (3 HP)
       'T' bata TNT (ledakan berantai 3x3)
       'S' dinding kaca baja (tak pecah)
       'P' bata pelangi (1 HP, pasti menjatuhkan power-up)
       'R' prisma pemantul (2 HP, memancarkan sinar silang ke bata sekitar)
     Boss / Ujian Babak: Lv 10, 20, 30, 40, 50.
  */
  const LEVELS = [
    /* ===== BABAK 1: KATEDRAL AWAL (Lv 1–10) ===== */
    {
      name: 'Gerbang Kaca',
      goal: 'Pelajari pantulan presisi dan pecahkan barisan kaca patri perdana.',
      starScore: 2200,
      map: [
        '..111111..',
        '.111PP111.',
        '1111111111',
        '.11111111.',
      ],
    },
    {
      name: 'Lengkung Neon',
      goal: 'Retakkan bata pelindung dua lapis yang menjaga lengkungan neon.',
      starScore: 2800,
      map: [
        '.22222222.',
        '2111PP1112',
        '1112222111',
        '1111111111',
        '..11..11..',
      ],
    },
    {
      name: 'Menara Pelangi',
      goal: 'Runtuhkan dua menara kristal sambil menangkap power-up pertama.',
      starScore: 3100,
      map: [
        '.22....22.',
        '.1P....P1.',
        '.11.22.11.',
        '.211PP112.',
        '.11.11.11.',
        '.11....11.',
      ],
    },
    {
      name: 'Sayap Katedral',
      goal: 'Hancurkan sayap kaca simetris dan rangkai kombo setinggi mungkin.',
      starScore: 3500,
      map: [
        '211....112',
        '2211..1122',
        '.21P22P12.',
        '..112211..',
        '.11111111.',
        '11..PP..11',
      ],
    },
    {
      name: 'Sumbu Kaca',
      goal: 'Picu bata TNT di tengah formasi untuk meledakkan kaca 3×3 sekaligus.',
      starScore: 3600,
      map: [
        '.11122111.',
        '1121T12111',
        '1111111111',
        '12T1PP1T21',
        '.11122111.',
      ],
    },
    {
      name: 'Celah Baja',
      goal: 'Bidik bola melewati celah dinding baja menuju gugus TNT di belakang.',
      starScore: 3800,
      map: [
        '1111111111',
        '12T1PP1T21',
        '1112222111',
        'SSS....SSS',
        '..111111..',
        '..21..12..',
      ],
    },
    {
      name: 'Reaksi Berantai',
      goal: 'Rantai tiga titik TNT di balik pelindung kaca untuk sapu bersih kilat.',
      starScore: 4100,
      map: [
        '2211221122',
        '2T11T11T22',
        '1122PP2211',
        '1111T11111',
        '.22111122.',
        '..11..11..',
      ],
    },
    {
      name: 'Balkon Obsidian',
      goal: 'Pantulkan bola ke sisi atas untuk menembus belakang balkon baja.',
      starScore: 4200,
      map: [
        '.11T22T11.',
        '.1P1111P1.',
        '1122222211',
        '.SS....SS.',
        '111.PP.111',
        '.22.11.22.',
      ],
    },
    {
      name: 'Gerbang Kembar',
      goal: 'Masuki portal kembar agar bola menembak ruang atas dari belakang.',
      starScore: 4300,
      portals: [
        { a: { x: 64, y: 372 }, b: { x: 416, y: 112 }, color: '#32f5ff' },
      ],
      map: [
        '..222222..',
        '..11PP11..',
        '..1T11T1..',
        'SS222222SS',
        '.11111111.',
        '..11..11..',
      ],
    },
    {
      name: 'Ujian Inti Ametis',
      goal: 'BOSS BABAK 1: Hancurkan Inti Ametis yang dijaga palang bergerak dan kaca pengawal!',
      starScore: 5400,
      boss: { name: 'Inti Ametis', hp: 14, r: 28, y: 112, vx: 82, color: '#c278ff', core: '#32f5ff' },
      movers: [
        { x: 240, y: 368, w: 86, h: 12, vx: 110, minX: 54, maxX: 426 },
      ],
      map: [
        '..........',
        '..........',
        '..........',
        '.221PP122.',
        '112T22T211',
        '.11122111.',
      ],
    },

    /* ===== BABAK 2: LORONG DIMENSI (Lv 11–20) ===== */
    {
      name: 'Pendulum Cahaya',
      goal: 'Lewati pelindung bergerak di tengah arena dan pecahkan inti kaca.',
      starScore: 4600,
      movers: [
        { x: 240, y: 356, w: 96, h: 12, vx: 115, minX: 46, maxX: 434 },
      ],
      map: [
        '.22222222.',
        '2111T11112',
        '21P2222P12',
        '1111111111',
        '..211112..',
      ],
    },
    {
      name: 'Lorong Dimensi',
      goal: 'Gunakan dua pasang portal untuk membanjiri ruang kaca bertingkat.',
      starScore: 4800,
      portals: [
        { a: { x: 56, y: 382 }, b: { x: 240, y: 84 }, color: '#32f5ff' },
        { a: { x: 424, y: 382 }, b: { x: 240, y: 204 }, color: '#ff4fd8' },
      ],
      map: [
        '111....111',
        '2T1.PP.1T2',
        '1122222211',
        '.SS1111SS.',
        '111....111',
        '2111221112',
      ],
    },
    {
      name: 'Penjaga Cermin',
      goal: 'Taklukkan dua palang pelindung bergerak yang menjaga kaca bertingkat.',
      starScore: 5000,
      movers: [
        { x: 160, y: 342, w: 84, h: 12, vx: 120, minX: 42, maxX: 438 },
        { x: 320, y: 392, w: 84, h: 12, vx: -135, minX: 42, maxX: 438 },
      ],
      map: [
        '2211PP1122',
        '2T221122T2',
        '1112222111',
        '.211T1112.',
        '..111111..',
      ],
    },
    {
      name: 'Perisai Kristal',
      goal: 'Hancurkan bata perisai 3 HP sebelum retakannya sempat pulih kembali.',
      starScore: 5200,
      map: [
        '.33333333.',
        '2111PP1112',
        '1312T21311',
        '1122112211',
        '.11111111.',
      ],
    },
    {
      name: 'Labirin Patri',
      goal: 'Telusuri celah labirin baja dan runtuhkan barisan kaca perisai rapat.',
      starScore: 5400,
      map: [
        '1133PP3311',
        '1T122221T1',
        '11S1111S11',
        '21S2332S12',
        '11..11..11',
        '.221PP122.',
      ],
    },
    {
      name: 'Hujan Prisma',
      goal: 'Pecahkan deretan bata pelangi untuk memicu hujan power-up di formasi berlian.',
      starScore: 5600,
      map: [
        '....33....',
        '...2PP2...',
        '..13TT31..',
        '.2P1331P2.',
        '..12PP21..',
        '...1221...',
        '....11....',
      ],
    },
    {
      name: 'Mahkota Berlian',
      goal: 'Tembus benteng berlian 3 HP dengan TNT tersembunyi di setiap sudut.',
      starScore: 5900,
      portals: [
        { a: { x: 52, y: 368 }, b: { x: 428, y: 368 }, color: '#c278ff' },
      ],
      map: [
        '3..3333..3',
        '2T.2PP2.T2',
        '1132TT2311',
        '.21333312.',
        '..21PP12..',
        '...1221...',
      ],
    },
    {
      name: 'Altar Gema Neon',
      goal: 'Pantulkan bola melalui portal samping untuk meledakkan salib TNT di altar.',
      starScore: 6100,
      portals: [
        { a: { x: 54, y: 368 }, b: { x: 240, y: 80 }, color: '#32f5ff' },
      ],
      map: [
        '22......22',
        '2113TT3112',
        '11T2PP2T11',
        '.SS2222SS.',
        '.21133112.',
        '..11..11..',
      ],
    },
    {
      name: 'Kubah Sinar Kembar',
      goal: 'Lewati dua pelindung kembar dan bongkar kubah kaca berlapis tiga.',
      starScore: 6300,
      movers: [
        { x: 145, y: 356, w: 78, h: 12, vx: 118, minX: 42, maxX: 438 },
        { x: 335, y: 400, w: 78, h: 12, vx: -128, minX: 42, maxX: 438 },
      ],
      map: [
        '..33PP33..',
        '.321TT123.',
        '2213223122',
        '11T1PP1T11',
        '.11222211.',
      ],
    },
    {
      name: 'Benteng Inti Obsidian',
      goal: 'BOSS BABAK 2: Manfaatkan portal kembar untuk melumpuhkan Inti Obsidian!',
      starScore: 6800,
      boss: { name: 'Inti Obsidian', hp: 18, r: 30, y: 112, vx: 98, color: '#ff4fd8', core: '#ffe44d' },
      portals: [
        { a: { x: 54, y: 394 }, b: { x: 54, y: 112 }, color: '#32f5ff' },
        { a: { x: 426, y: 394 }, b: { x: 426, y: 112 }, color: '#ff4fd8' },
      ],
      movers: [
        { x: 240, y: 362, w: 88, h: 12, vx: 125, minX: 84, maxX: 396 },
      ],
      map: [
        '..........',
        '..........',
        '..........',
        '..32PP23..',
        '.21T22T12.',
        '..113311..',
      ],
    },

    /* ===== BABAK 3: ARSITEKTUR PRISMA (Lv 21–30) ===== */
    {
      name: 'Lensa Pertama',
      goal: 'Hantam Prisma Pemantul (◈) untuk memancarkan sinar pemecah kaca sekitar!',
      starScore: 5600,
      map: [
        '..22RR22..',
        '.21R11R12.',
        '1121PP1211',
        '.11R22R11.',
        '..111111..',
      ],
    },
    {
      name: 'Pilar Refraksi',
      goal: 'Gunakan dua pilar Prisma Pemantul untuk merontokkan menara pelindung.',
      starScore: 5900,
      map: [
        '2R2....2R2',
        '212.PP.212',
        '3R312213R3',
        '2121TT1212',
        '1R122221R1',
        '.11....11.',
      ],
    },
    {
      name: 'Jembatan Kristal',
      goal: 'Tembus lengkungan baja arsitektural dan picu rantai Prisma-TNT di tengahnya.',
      starScore: 6100,
      map: [
        '.22RRRR22.',
        '21T1PP1T12',
        'SS21TT12SS',
        '.2R2222R2.',
        '..112211..',
        '..1P..P1..',
      ],
    },
    {
      name: 'Cermin Berlapis',
      goal: 'Kuasai pantulan cepat melewati palang bergerak menuju deretan prisma.',
      starScore: 6300,
      movers: [
        { x: 240, y: 360, w: 92, h: 12, vx: 132, minX: 48, maxX: 432 },
      ],
      map: [
        '32R1PP1R23',
        '2R122221R2',
        '112R22R211',
        '.21T11T12.',
        '..11PP11..',
      ],
    },
    {
      name: 'Katedral Simetri',
      goal: 'Pecahkan jendela mawar katedral dengan rangkaian prisma dan TNT di intinya.',
      starScore: 6500,
      map: [
        '...3RR3...',
        '..2RPP2R..',
        '.21T33T12.',
        '1R23TT32R1',
        '.212PP212.',
        '..12RR21..',
      ],
    },
    {
      name: 'Lorong Faset',
      goal: 'Kirim bola ke puncak katedral lewat portal untuk menyapu barisan prisma.',
      starScore: 6700,
      portals: [
        { a: { x: 56, y: 374 }, b: { x: 424, y: 98 }, color: '#32f5ff' },
      ],
      map: [
        '2R22PP22R2',
        '213R22R312',
        'SS21TT12SS',
        '.2R1221R2.',
        '1121PP1211',
      ],
    },
    {
      name: 'Sayap Serafim',
      goal: 'Runtuhkan bentangan sayap kristal berlapis tiga dengan kombo Overdrive!',
      starScore: 6900,
      map: [
        '3R2....2R3',
        '32R1..1R23',
        '2T2RPP2RT2',
        '.21322312.',
        '..12RR21..',
        '.11.11.11.',
      ],
    },
    {
      name: 'Menara Pembias',
      goal: 'Bidik celah di antara dinding baja untuk memicu reaksi prisma-ledak berantai.',
      starScore: 7100,
      map: [
        '22R3PP3R22',
        '2T1R22R1T2',
        '1S22TT22S1',
        '1S2R11R2S1',
        '21.1PP1.12',
        '.11.22.11.',
      ],
    },
    {
      name: 'Serambi Pelangi',
      goal: 'Lewati penjaga ganda di serambi kaca dan kumpulkan badai power-up!',
      starScore: 7300,
      movers: [
        { x: 150, y: 350, w: 80, h: 12, vx: 136, minX: 44, maxX: 436 },
        { x: 330, y: 396, w: 80, h: 12, vx: -136, minX: 44, maxX: 436 },
      ],
      map: [
        '3R1P22P1R3',
        '22R2TT2R22',
        '1P23RR32P1',
        '.212PP212.',
        '..112211..',
      ],
    },
    {
      name: 'Kubah Inti Safir',
      goal: 'BOSS BABAK 3: Tembus cincin Prisma Pemantul untuk meruntuhkan Inti Safir!',
      starScore: 7800,
      boss: { name: 'Inti Safir', hp: 22, r: 31, y: 112, vx: 112, color: '#38bdf8', core: '#fef08a' },
      portals: [
        { a: { x: 54, y: 386 }, b: { x: 426, y: 112 }, color: '#32f5ff' },
      ],
      map: [
        '..........',
        '..........',
        '..........',
        '2R21PP12R2',
        '21T3RR3T12',
        '.122PP221.',
      ],
    },

    /* ===== BABAK 4: BENTENG BAJA & RANTAI LEDAK (Lv 31–40) ===== */
    {
      name: 'Gerbang Besi Neon',
      goal: 'Arahkan bola melewati pintu gerbang baja menuju ruang TNT di belakangnya.',
      starScore: 7000,
      map: [
        '32T2PP2T23',
        '2R232232R2',
        '1121TT1211',
        'SS.2RR2.SS',
        '21.1PP1.12',
        '.11222211.',
      ],
    },
    {
      name: 'Kunci Dinamit',
      goal: 'Buka kunci benteng kaca dengan meledakkan lima sumbu TNT terhubung.',
      starScore: 7200,
      map: [
        '33T2222T33',
        '2R21PP12R2',
        '22T2RR2T22',
        '.212TT212.',
        '..11PP11..',
        '.21.11.12.',
      ],
    },
    {
      name: 'Balkon Ganda',
      goal: 'Manfaatkan portal kembar untuk mengebom sisi atas balkon baja berlapis.',
      starScore: 7400,
      portals: [
        { a: { x: 52, y: 380 }, b: { x: 240, y: 78 }, color: '#32f5ff' },
        { a: { x: 428, y: 380 }, b: { x: 240, y: 248 }, color: '#ff4fd8' },
      ],
      map: [
        '2R......R2',
        '2T22RR22T2',
        'SS21TT12SS',
        '.213PP312.',
        '1121221211',
      ],
    },
    {
      name: 'Rantai Halilintar',
      goal: 'Picu ledakan zig-zag dari bawah ke atas melewati palang pelindung kilat.',
      starScore: 7600,
      movers: [
        { x: 240, y: 368, w: 94, h: 12, vx: 145, minX: 48, maxX: 432 },
      ],
      map: [
        '32R3PP3R23',
        '2T223322T2',
        '12R1TT1R21',
        '21T2PP2T12',
        '.112RR211.',
      ],
    },
    {
      name: 'Benteng Catur Kaca',
      goal: 'Bongkar pola papan catur baja dan perisai 3 HP dengan sudut miring tajam.',
      starScore: 7700,
      map: [
        '3R32PP23R3',
        '2S21TT12S2',
        '32R3223R23',
        '21S2PP2S12',
        '1221RR1221',
        '.11....11.',
      ],
    },
    {
      name: 'Portal Spiral',
      goal: 'Kirim bola berputar lewat portal atas-bawah untuk menghujani inti prisma.',
      starScore: 7900,
      portals: [
        { a: { x: 54, y: 368 }, b: { x: 240, y: 80 }, color: '#c278ff' },
        { a: { x: 426, y: 368 }, b: { x: 240, y: 158 }, color: '#32f5ff' },
      ],
      map: [
        '321....123',
        '2R2T..T2R2',
        '2132PP2312',
        'SS2R..R2SS',
        '12T2222T21',
        '.112PP211.',
      ],
    },
    {
      name: 'Kubah Pengawal',
      goal: 'Hadapi dua palang penjaga cepat di bawah kubah kaca perisai tinggi.',
      starScore: 8100,
      movers: [
        { x: 148, y: 356, w: 82, h: 12, vx: 142, minX: 44, maxX: 436 },
        { x: 332, y: 404, w: 82, h: 12, vx: -150, minX: 44, maxX: 436 },
      ],
      map: [
        '.33RRRR33.',
        '32T1PP1T23',
        '2R32TT23R2',
        '1223223221',
        '.112PP211.',
      ],
    },
    {
      name: 'Menara Obsidian',
      goal: 'Runtuhkan dua menara obsidian berzirah dengan prisma penghubung di tengah.',
      starScore: 8200,
      map: [
        '332.PP.233',
        '3T3RRRR3T3',
        '2S23TT32S2',
        '212R22R212',
        '1121PP1211',
        '.21....12.',
      ],
    },
    {
      name: 'Gerbang Badai Kaca',
      goal: 'Aktifkan Prisma Overdrive untuk menembus lapisan perisai badai sebelum bos.',
      starScore: 8400,
      portals: [
        { a: { x: 54, y: 382 }, b: { x: 426, y: 382 }, color: '#ff4fd8' },
      ],
      movers: [
        { x: 240, y: 352, w: 88, h: 12, vx: 148, minX: 50, maxX: 430 },
      ],
      map: [
        '33R2PP2R33',
        '2T33TT33T2',
        '2R2R22R2R2',
        '1231PP1321',
        '.11222211.',
      ],
    },
    {
      name: 'Benteng Inti Halilintar',
      goal: 'BOSS BABAK 4: Ledakkan pengawal TNT dan hancurkan perisai Inti Halilintar!',
      starScore: 8800,
      boss: { name: 'Inti Halilintar', hp: 26, r: 31, y: 112, vx: 122, color: '#38c8ff', core: '#ffe44d' },
      movers: [
        { x: 160, y: 372, w: 78, h: 12, vx: 138, minX: 46, maxX: 434 },
        { x: 320, y: 412, w: 78, h: 12, vx: -145, minX: 46, maxX: 434 },
      ],
      map: [
        '..........',
        '..........',
        '..........',
        '32R1PP1R23',
        '2T32TT23T2',
        '1123RR3211',
        '..11..11..',
      ],
    },

    /* ===== BABAK 5: MAHKOTA KATEDRAL AGUNG (Lv 41–50) ===== */
    {
      name: 'Teras Bintang',
      goal: 'Pecahkan formasi bintang agung yang memadukan prisma, TNT, dan perisai.',
      starScore: 8400,
      map: [
        '....33....',
        '...3PP3...',
        '.2R2TT2R2.',
        '32T3RR3T23',
        '.2R2PP2R2.',
        '..123321..',
        '...1221...',
      ],
    },
    {
      name: 'Labirin Refraksi',
      goal: 'Pantulkan bola ke dalam labirin baja untuk meledakkan inti prisma.',
      starScore: 8600,
      portals: [
        { a: { x: 54, y: 376 }, b: { x: 240, y: 80 }, color: '#32f5ff' },
      ],
      map: [
        '32R....R23',
        '2T32RR23T2',
        '1S33TT33S1',
        '2S2RPP2RS2',
        '11.2222.11',
        '.21.PP.12.',
      ],
    },
    {
      name: 'Singgasana Cermin',
      goal: 'Lewati penjaga kembar berkecepatan tinggi di depan singgasana kaca.',
      starScore: 8800,
      movers: [
        { x: 150, y: 356, w: 84, h: 12, vx: 152, minX: 44, maxX: 436 },
        { x: 330, y: 404, w: 84, h: 12, vx: -158, minX: 44, maxX: 436 },
      ],
      map: [
        '33R3PP3R33',
        '32T2RR2T23',
        '2R32TT23R2',
        '122RPP2R21',
        '.11233211.',
      ],
    },
    {
      name: 'Pilar Aurora',
      goal: 'Gunakan portal ganda untuk menembus tiga pilar aurora berlapis baja.',
      starScore: 9000,
      portals: [
        { a: { x: 52, y: 386 }, b: { x: 240, y: 80 }, color: '#32f5ff' },
        { a: { x: 428, y: 386 }, b: { x: 240, y: 248 }, color: '#ff4fd8' },
      ],
      map: [
        '2R3....3R2',
        '3T23RR32T3',
        '2S22TT22S2',
        '2R31PP13R2',
        '1122332211',
        '.21.PP.12.',
      ],
    },
    {
      name: 'Jantung Ledakan',
      goal: 'Rantai enam titik TNT di pusat katedral untuk hujan skor Overdrive!',
      starScore: 9200,
      map: [
        '332T33T233',
        '2R32PP23R2',
        '2T2R33R2T2',
        '2R32TT23R2',
        '1223PP3221',
        '.112RR211.',
      ],
    },
    {
      name: 'Katedral Kembar',
      goal: 'Hancurkan dua menara katedral berlapis perisai dengan dukungan palang pantul.',
      starScore: 9300,
      movers: [
        { x: 240, y: 374, w: 96, h: 12, vx: 155, minX: 46, maxX: 434 },
      ],
      map: [
        '3R32..23R3',
        '3T3P..P3T3',
        '232RRRR232',
        '2S23TT32S2',
        '12R2PP2R21',
        '.11222211.',
      ],
    },
    {
      name: 'Perisai Abadi',
      goal: 'Runtuhkan barisan kaca perisai 3 HP sebelum sempat memulihkan retakannya.',
      starScore: 9500,
      portals: [
        { a: { x: 56, y: 368 }, b: { x: 424, y: 274 }, color: '#c278ff' },
      ],
      map: [
        '333RPP3R33',
        '3T33RR33T3',
        '23R2TT2R32',
        '2233PP3322',
        '112R22R211',
        '..11..11..',
      ],
    },
    {
      name: 'Pusaran Dimensi',
      goal: 'Kendalikan badai multi-bola melalui dua pasang portal dan dua palang penjaga.',
      starScore: 9700,
      portals: [
        { a: { x: 52, y: 392 }, b: { x: 240, y: 80 }, color: '#32f5ff' },
        { a: { x: 428, y: 392 }, b: { x: 240, y: 158 }, color: '#ff4fd8' },
      ],
      movers: [
        { x: 150, y: 354, w: 78, h: 12, vx: 148, minX: 46, maxX: 434 },
        { x: 330, y: 406, w: 78, h: 12, vx: -156, minX: 46, maxX: 434 },
      ],
      map: [
        '3R2....2R3',
        '3T32PP23T3',
        '2R33TT33R2',
        'SS2R..R2SS',
        '1232PP2321',
        '.112RR211.',
      ],
    },
    {
      name: 'Gerbang Takhta',
      goal: 'Ujian terakhir sebelum Raja Prisma: bongkar seluruh lapis benteng mahkota!',
      starScore: 10000,
      portals: [
        { a: { x: 52, y: 382 }, b: { x: 428, y: 274 }, color: '#ffd452' },
      ],
      movers: [
        { x: 240, y: 364, w: 94, h: 12, vx: 162, minX: 48, maxX: 432 },
      ],
      map: [
        '33R3PP3R33',
        '3T3RRRR3T3',
        '2S33TT33S2',
        '2R23PP32R2',
        '12T2RR2T21',
        '.11233211.',
      ],
    },
    {
      name: 'Takhta Raja Prisma',
      goal: 'BOSS AKHIR BABAK 5: Taklukkan Raja Prisma di puncak katedral neon dan raih mahkota!',
      starScore: 11200,
      boss: { name: 'Raja Prisma', hp: 32, r: 34, y: 114, vx: 136, color: '#ffd152', core: '#ff4fd8' },
      portals: [
        { a: { x: 52, y: 396 }, b: { x: 428, y: 114 }, color: '#32f5ff' },
        { a: { x: 428, y: 396 }, b: { x: 52, y: 114 }, color: '#ff4fd8' },
      ],
      movers: [
        { x: 165, y: 374, w: 80, h: 12, vx: 145, minX: 52, maxX: 428 },
        { x: 315, y: 414, w: 80, h: 12, vx: -152, minX: 52, maxX: 428 },
      ],
      map: [
        '..........',
        '..........',
        '..........',
        '33R1PP1R33',
        '2T32TT23T2',
        '12R3PP3R21',
        '.112RR211.',
      ],
    },
  ];

  /* ---------- Utilitas ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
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

  function playCue(name, pitch) {
    if (Supis.sound && Supis.sound.play) Supis.sound.play(name, pitch);
  }

  function currentSkin() {
    if (Supis.skins && Supis.skins.data) {
      try {
        const d = Supis.skins.data('benteng-prisma');
        if (d) return d;
      } catch (err) {
        /* fallback */
      }
    }
    return null;
  }

  /* ---------- State Permainan ---------- */
  let currentLevel = 1;
  let currentDiffKey = 'normal';
  let diff = DIFFS.normal;
  let score = 0;
  let lives = 3;
  let startLives = 3;
  let combo = 0;
  let maxCombo = 0;
  let overdriveTimer = 0;
  let overdriveCount = 0;
  let overdriveSparkCd = 0;
  let elapsed = 0;
  let shakeTime = 0;
  let shakeAmp = 0;
  let pointerTargetX = null;
  let pointerDown = false;
  let rngSeed = 1337;

  let paddle = {
    x: W / 2,
    y: PADDLE_Y,
    w: 92,
    baseW: 92,
    h: PADDLE_H,
    vx: 0,
    recoil: 0,
  };

  let timers = { wide: 0, fire: 0, laser: 0, magnet: 0, laserCd: 0 };
  let bricks = [];
  let balls = [];
  let powerups = [];
  let lasers = [];
  let particles = [];
  let rings = [];
  let floats = [];
  let portals = [];
  let movers = [];
  let boss = null;
  let finishPending = false;

  // Pseudo-random deterministik ringan untuk partikel & drop yang stabil
  function rand() {
    rngSeed = (rngSeed * 1664525 + 1013904223) >>> 0;
    return rngSeed / 4294967296;
  }

  function getBrickColor(type, row, col) {
    if (type === 'S') return ['#64748b', '#1e293b'];
    if (type === 'T') return ['#ff5238', '#991b1b'];
    if (type === 'P') return ['#32f5ff', '#ff4fd8'];
    if (type === 'R') return ['#38f9d7', '#8b5cf6'];
    if (type === '3') return ['#f59e0b', '#7e22ce'];
    if (type === '2') return ['#67e8f9', '#1d4ed8'];
    return ROW_PALETTE[(row + (col % 2 ? 0 : 1)) % ROW_PALETTE.length];
  }

  function buildLevel(levelNum) {
    const def = LEVELS[levelNum - 1] || LEVELS[0];
    bricks = [];
    powerups = [];
    lasers = [];
    particles = [];
    rings = [];
    floats = [];
    portals = (def.portals || []).map((p) => ({
      a: { x: p.a.x, y: p.a.y },
      b: { x: p.b.x, y: p.b.y },
      r: 18,
      color: p.color || '#32f5ff',
    }));
    movers = (def.movers || []).map((m) => ({
      x: m.x,
      y: m.y,
      w: m.w,
      h: m.h,
      vx: m.vx,
      minX: m.minX,
      maxX: m.maxX,
      flash: 0,
    }));
    boss = def.boss
      ? {
          name: def.boss.name,
          hp: def.boss.hp,
          maxHp: def.boss.hp,
          r: def.boss.r,
          x: W / 2,
          y: def.boss.y,
          baseY: def.boss.y,
          vx: def.boss.vx,
          color: def.boss.color,
          core: def.boss.core,
          flash: 0,
          phase: 0,
        }
      : null;

    def.map.forEach((rowStr, r) => {
      for (let c = 0; c < GRID_COLS && c < rowStr.length; c++) {
        const ch = rowStr[c];
        if (ch === '.' || ch === ' ') continue;
        const hp = ch === '3' ? 3 : ch === '2' || ch === 'R' ? 2 : ch === 'S' ? 999 : 1;
        const colors = getBrickColor(ch, r, c);
        bricks.push({
          row: r,
          col: c,
          x: GRID_X + c * (BRICK_W + BRICK_GAP),
          y: GRID_Y + r * (BRICK_H + BRICK_GAP),
          w: BRICK_W,
          h: BRICK_H,
          type: ch,
          hp,
          maxHp: hp,
          alive: true,
          c1: colors[0],
          c2: colors[1],
          flash: 0,
          regenTimer: 0,
          regenCount: 0,
        });
      }
    });
  }

  function spawnBallOnPaddle() {
    balls = [
      {
        x: paddle.x,
        y: paddle.y - paddle.h / 2 - BALL_R - 1,
        vx: 0,
        vy: 0,
        r: BALL_R,
        stuck: true,
        stuckOffset: 0,
        stuckTimer: 0,
        portalCd: 0,
        idleBounces: 0,
        trail: [],
      },
    ];
  }

  function updateHud() {
    shell.setHud('level', currentLevel + '/' + LEVELS.length);
    shell.setHud('score', score);
    shell.setHud('lives', lives);
  }

  function addShake(amp, dur) {
    if (Supis.reducedMotion) return;
    shakeAmp = Math.max(shakeAmp, amp);
    shakeTime = Math.max(shakeTime, dur);
  }

  function addFloat(x, y, text, color) {
    floats.push({ x, y, text, color: color || '#ffffff', life: 0.85, maxLife: 0.85 });
  }

  function addRing(x, y, maxR, color) {
    rings.push({ x, y, r: 6, maxR, color, life: 0.36, maxLife: 0.36 });
  }

  function spawnShards(x, y, color1, color2, count) {
    const skin = currentSkin();
    const n = Supis.reducedMotion ? Math.min(4, count) : count;
    for (let i = 0; i < n; i++) {
      const a = rand() * TAU;
      const sp = 55 + rand() * 190;
      const palette = skin && skin.sparkColors ? skin.sparkColors : [color1, color2, '#ffffff'];
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        size: 2.5 + rand() * 4,
        rot: rand() * TAU,
        vrot: (rand() - 0.5) * 10,
        color: i % 2 === 0 ? color1 : palette[i % palette.length],
        life: 0.35 + rand() * 0.35,
        maxLife: 0.7,
        alpha: 1,
      });
    }
  }

  function pickPowerType() {
    const r = rand();
    if (r < 0.27) return 'multi';
    if (r < 0.49) return 'wide';
    if (r < 0.68) return 'laser';
    if (r < 0.83) return 'fire';
    if (r < 0.94) return 'magnet';
    return lives < 5 ? 'life' : 'multi';
  }

  function maybeDropPowerup(x, y, guaranteed) {
    if (!guaranteed && rand() > diff.dropRate) return;
    if (powerups.length >= 4 && !guaranteed) return;
    const type = pickPowerType();
    powerups.push({
      x,
      y,
      w: 38,
      h: 18,
      vy: 142,
      type,
      phase: rand() * TAU,
    });
  }

  function applyPowerup(type, px, py) {
    const meta = POWER_META[type];
    playCue('prisma-power', 1);
    addRing(px, py, 44, meta.color);
    addFloat(px, py - 14, meta.name + '!', meta.color);
    score += Math.round(60 * diff.scoreMult);

    if (type === 'multi') {
      const active = balls.slice();
      const base = active.find((b) => !b.stuck) || active[0];
      if (base) {
        if (base.stuck) launchStuckBalls();
        const curSpeed = Math.hypot(base.vx, base.vy) || diff.ballSpeed;
        const baseAngle = Math.atan2(base.vy, base.vx);
        const offsets = [-0.36, 0.36, -0.62, 0.62];
        for (let i = 0; i < offsets.length && balls.length < MAX_BALLS; i++) {
          const a = baseAngle + offsets[i];
          const nb = {
            x: base.x,
            y: base.y,
            vx: Math.cos(a) * curSpeed,
            vy: Math.sin(a) * curSpeed,
            r: BALL_R,
            stuck: false,
            stuckOffset: 0,
            stuckTimer: 0,
            portalCd: 0.15,
            idleBounces: 0,
            trail: [],
          };
          enforceBallAngles(nb, curSpeed);
          balls.push(nb);
        }
      }
    } else if (type === 'wide') {
      timers.wide = 12;
    } else if (type === 'fire') {
      timers.fire = 9;
    } else if (type === 'laser') {
      timers.laser = 10;
      timers.laserCd = 0.05;
    } else if (type === 'magnet') {
      timers.magnet = 12;
    } else if (type === 'life') {
      lives = Math.min(5, lives + 1);
    }
    updateHud();
  }

  function fireLasers() {
    if (timers.laser <= 0 || timers.laserCd > 0) return false;
    timers.laserCd = diff.laserCd;
    const offset = paddle.w * 0.41;
    lasers.push(
      { x: paddle.x - offset, y: paddle.y - paddle.h / 2 - 10, vy: -640 },
      { x: paddle.x + offset, y: paddle.y - paddle.h / 2 - 10, vy: -640 }
    );
    playCue('prisma-laser', 1);
    return true;
  }

  function launchStuckBalls() {
    let launched = false;
    for (const b of balls) {
      if (!b.stuck) continue;
      b.stuck = false;
      b.stuckTimer = 0;
      const rel = clamp(b.stuckOffset / Math.max(20, paddle.w * 0.5), -0.85, 0.85);
      const angle = -Math.PI / 2 + (Math.abs(rel) < 0.08 ? (rand() < 0.5 ? -0.26 : 0.26) : rel * 0.92);
      b.vx = Math.cos(angle) * diff.ballSpeed;
      b.vy = Math.sin(angle) * diff.ballSpeed;
      enforceBallAngles(b, diff.ballSpeed);
      launched = true;
    }
    if (launched) {
      paddle.recoil = 1;
      playCue('prisma-paddle', 1.1);
    }
    return launched;
  }

  function enforceBallAngles(b, targetSpeed) {
    const sp = targetSpeed || Math.hypot(b.vx, b.vy) || diff.ballSpeed;
    const minVy = sp * 0.24;
    const minVx = sp * 0.11;
    if (Math.abs(b.vy) < minVy) {
      b.vy = (b.vy < 0 ? -1 : 1) * minVy;
      const rem = Math.sqrt(Math.max(1, sp * sp - b.vy * b.vy));
      b.vx = (b.vx < 0 ? -1 : 1) * rem;
    }
    if (Math.abs(b.vx) < minVx) {
      b.vx = (b.vx < 0 ? -1 : 1) * minVx;
      const rem = Math.sqrt(Math.max(1, sp * sp - b.vx * b.vx));
      b.vy = (b.vy < 0 ? -1 : 1) * rem;
    }
    const len = Math.hypot(b.vx, b.vy) || 1;
    b.vx = (b.vx / len) * sp;
    b.vy = (b.vy / len) * sp;
  }

  function countDestructibleLeft() {
    let n = 0;
    for (const br of bricks) {
      if (br.alive && br.type !== 'S') n++;
    }
    if (boss && boss.hp > 0) n++;
    return n;
  }

  function activateOverdrive(x, y) {
    overdriveTimer = OVERDRIVE_DURATION;
    overdriveCount++;
    playCue('prisma-fever', 1);
    addShake(4.8, 0.25);
    addRing(W / 2, H * 0.42, 165, '#ffe44d');
    addRing(x, y, 76, '#ff4fd8');
    addFloat(W / 2, Math.max(126, y - 22), 'PRISMA OVERDRIVE! 2× SKOR', '#ffe44d');
    spawnShards(x, y, '#ffe44d', '#32f5ff', 18);
    for (const b of balls) {
      addRing(b.x, b.y, 42, '#ffe44d');
    }
  }

  function addBreakScore(basePoints, x, y) {
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    if (combo === OVERDRIVE_THRESHOLD && overdriveTimer <= 0) {
      activateOverdrive(x, y);
    } else if (overdriveTimer > 0 && combo > OVERDRIVE_THRESHOLD && combo % 4 === 0) {
      overdriveTimer = Math.min(9.0, overdriveTimer + 1.1);
    }
    const feverMult = overdriveTimer > 0 ? 2 : 1;
    const mult = (1 + Math.min(combo - 1, 12) * 0.25) * diff.scoreMult * feverMult;
    const gained = Math.round(basePoints * mult);
    score += gained;
    updateHud();
    if (overdriveTimer > 0) {
      addFloat(x, y - 10, '+' + gained + ' (2×)', '#ffe44d');
    } else if (combo >= 3 && combo % 3 === 0) {
      addFloat(x, y - 16, 'KOMBO ×' + combo + '!', '#ffe44d');
    } else {
      addFloat(x, y - 6, '+' + gained, '#70f7ff');
    }
  }

  function triggerPrismBurst(originBrick, shattered) {
    const cx = originBrick.x + originBrick.w / 2;
    const cy = originBrick.y + originBrick.h / 2;
    playCue('prisma-prism', shattered ? 1.18 : 0.96);
    addRing(cx, cy, shattered ? 68 : 44, '#38f9d7');
    spawnShards(cx, cy, '#38f9d7', '#ff4fd8', shattered ? 14 : 7);

    // Sinar refraksi menghantam bata tetangga (samping saat kena, salib 4 arah saat pecah)
    const offsets = shattered
      ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
      : [[-1, 0], [1, 0]];
    for (const [dc, dr] of offsets) {
      const targetRow = originBrick.row + dr;
      const targetCol = originBrick.col + dc;
      for (const other of bricks) {
        if (!other.alive || other.type === 'S' || other === originBrick) continue;
        if (other.row === targetRow && other.col === targetCol) {
          damageBrick(other, 1, false, true);
          break;
        }
      }
    }
  }

  function triggerTnt(originBrick) {
    const queue = [originBrick];
    const visited = new Set([originBrick]);
    while (queue.length > 0) {
      const src = queue.shift();
      const cx = src.x + src.w / 2;
      const cy = src.y + src.h / 2;
      playCue('prisma-tnt', 1);
      addShake(6, 0.24);
      addRing(cx, cy, 78, '#ff6a2b');
      spawnShards(cx, cy, '#ff6a2b', '#ffe44d', 16);

      for (const other of bricks) {
        if (!other.alive || other.type === 'S' || visited.has(other)) continue;
        if (Math.abs(other.row - src.row) <= 1 && Math.abs(other.col - src.col) <= 1) {
          other.hp = 0;
          other.alive = false;
          const ox = other.x + other.w / 2;
          const oy = other.y + other.h / 2;
          addBreakScore(other.type === 'T' ? 85 : 65, ox, oy);
          spawnShards(ox, oy, other.c1, other.c2, 9);
          maybeDropPowerup(ox, oy, other.type === 'P');
          if (other.type === 'T') {
            visited.add(other);
            queue.push(other);
          }
        }
      }
      // Ledakan TNT dekat bos ikut melukai bos
      if (boss && boss.hp > 0) {
        const dist = Math.hypot(boss.x - cx, boss.y - cy);
        if (dist < boss.r + 74) {
          damageBoss(2, boss.x, boss.y);
        }
      }
    }
  }

  function damageBrick(br, amount, fromFire, fromPrism) {
    if (!br.alive) return;
    const cx = br.x + br.w / 2;
    const cy = br.y + br.h / 2;

    if (br.type === 'S') {
      br.flash = 1;
      playCue('prisma-hit', 0.78);
      spawnShards(cx, cy, '#94a3b8', '#e2e8f0', 4);
      return;
    }

    const effectiveDmg = fromFire ? br.hp : amount + (overdriveTimer > 0 && !fromPrism ? 1 : 0);
    br.hp -= effectiveDmg;
    br.flash = 1;
    br.regenTimer = 0;

    if (br.hp <= 0) {
      br.alive = false;
      const basePts =
        br.type === '3' ? 120 : br.type === 'R' ? 110 : br.type === '2' ? 80 : br.type === 'P' ? 90 : br.type === 'T' ? 75 : 50;
      addBreakScore(basePts, cx, cy);
      if (br.type === 'T') {
        triggerTnt(br);
      } else if (br.type === 'R' && !fromPrism) {
        triggerPrismBurst(br, true);
        maybeDropPowerup(cx, cy, false);
        addShake(2.8, 0.12);
      } else {
        const pitch = 1 + Math.min(combo, 12) * 0.065;
        playCue('prisma-break', pitch);
        spawnShards(cx, cy, br.c1, br.c2, overdriveTimer > 0 ? 14 : 10);
        maybeDropPowerup(cx, cy, br.type === 'P');
        if (overdriveTimer > 0) addShake(2.0, 0.08);
        else if (combo >= 5) addShake(2.5, 0.1);
      }
    } else {
      if (br.type === 'R' && !fromPrism) {
        triggerPrismBurst(br, false);
      } else {
        playCue('prisma-hit', 1 + (br.maxHp - br.hp) * 0.14);
        spawnShards(cx, cy, br.c1, '#ffffff', 5);
      }
    }
  }

  function damageBoss(amount, hitX, hitY) {
    if (!boss || boss.hp <= 0) return;
    boss.hp = Math.max(0, boss.hp - amount);
    boss.flash = 1;
    addBreakScore(boss.hp === 0 ? 500 : 60, hitX, hitY);
    if (boss.hp === 0) {
      playCue('prisma-tnt', 1.15);
      addShake(9, 0.38);
      addRing(boss.x, boss.y, 120, boss.color);
      addRing(boss.x, boss.y, 82, boss.core);
      spawnShards(boss.x, boss.y, boss.color, boss.core, 28);
      addFloat(boss.x, boss.y - 24, boss.name.toUpperCase() + ' RUNTUH!', '#ffe44d');
      maybeDropPowerup(boss.x, boss.y, true);
    } else {
      playCue('prisma-hit', 1.1 + (1 - boss.hp / boss.maxHp) * 0.45);
      addShake(2.2, 0.08);
      spawnShards(hitX, hitY, boss.color, '#ffffff', 7);
    }
  }

  function checkVictory() {
    if (finishPending) return;
    if (countDestructibleLeft() > 0) return;
    finishPending = true;
    const def = LEVELS[currentLevel - 1] || LEVELS[0];
    const lifeBonus = Math.round(lives * 150 * diff.scoreMult);
    score += lifeBonus;
    updateHud();

    const fullLives = lives >= startLives;
    const twoStarMinLives = currentDiffKey === 'hard' ? 1 : 2;
    let stars = 1;
    if (fullLives || score >= def.starScore) stars = 3;
    else if (lives >= twoStarMinLives) stars = 2;

    const note = fullLives
      ? 'Sempurna tanpa kehilangan nyawa! Bonus nyawa +' + lifeBonus + '.'
      : score >= def.starScore
      ? 'Kombo gemilang menembus target 3 bintang! Bonus nyawa +' + lifeBonus + '.'
      : 'Benteng ' + def.name + ' berhasil diruntuhkan! Kombo terbaik ×' + Math.max(1, maxCombo) + '.';

    shell.finish({
      result: 'win',
      title: 'Benteng Runtuh!',
      message: note,
      score: Math.max(0, Math.round(score)),
      stars,
    });
  }

  function triggerLose() {
    if (finishPending) return;
    finishPending = true;
    shell.finish({
      result: 'lose',
      title: 'Kristal Padam',
      message: 'Semua bola jatuh di ' + LEVELS[currentLevel - 1].name + '. Coba lagi dengan bidikan lebih tajam!',
      score: Math.max(0, Math.round(score)),
      stars: 0,
    });
  }

  /* ---------- Tumbukan Lingkaran vs Kotak ---------- */
  function collideCircleRect(cx, cy, r, rx, ry, rw, rh) {
    const nearX = clamp(cx, rx, rx + rw);
    const nearY = clamp(cy, ry, ry + rh);
    const dx = cx - nearX;
    const dy = cy - nearY;
    const distSq = dx * dx + dy * dy;
    if (distSq > r * r) return null;

    if (distSq > 1e-6) {
      const dist = Math.sqrt(distSq);
      return { nx: dx / dist, ny: dy / dist, overlap: r - dist };
    }
    // Pusat lingkaran tepat di dalam kotak: pilih sisi terdekat
    const left = cx - rx;
    const right = rx + rw - cx;
    const top = cy - ry;
    const bottom = ry + rh - cy;
    const min = Math.min(left, right, top, bottom);
    if (min === left) return { nx: -1, ny: 0, overlap: r + left };
    if (min === right) return { nx: 1, ny: 0, overlap: r + right };
    if (min === top) return { nx: 0, ny: -1, overlap: r + top };
    return { nx: 0, ny: 1, overlap: r + bottom };
  }

  function stepBall(b, dt) {
    if (b.stuck) {
      b.x = clamp(paddle.x + b.stuckOffset, WALL_L + b.r, WALL_R - b.r);
      b.y = paddle.y - paddle.h / 2 - b.r - 1;
      b.stuckTimer += dt;
      // Magnet otomatis melepaskan setelah 2.8 detik agar tidak diam selamanya
      if (timers.magnet > 0 && b.stuckTimer > 2.8) launchStuckBalls();
      return true;
    }

    if (b.portalCd > 0) b.portalCd = Math.max(0, b.portalCd - dt);

    const speed = Math.hypot(b.vx, b.vy) || diff.ballSpeed;
    const steps = Math.max(1, Math.ceil((speed * dt) / (b.r * 0.55)));
    const subDt = dt / steps;

    for (let s = 0; s < steps; s++) {
      b.x += b.vx * subDt;
      b.y += b.vy * subDt;

      // Dinding kiri, kanan, atas
      if (b.x - b.r < WALL_L) {
        b.x = WALL_L + b.r;
        b.vx = Math.abs(b.vx);
        b.idleBounces++;
        playCue('prisma-hit', 0.9);
      } else if (b.x + b.r > WALL_R) {
        b.x = WALL_R - b.r;
        b.vx = -Math.abs(b.vx);
        b.idleBounces++;
        playCue('prisma-hit', 0.9);
      }
      if (b.y - b.r < WALL_T) {
        b.y = WALL_T + b.r;
        b.vy = Math.abs(b.vy);
        b.idleBounces++;
        playCue('prisma-hit', 0.95);
      }

      // Anti-stuck bila bola terlalu lama tidak mengenai bata/bos
      if (b.idleBounces > 12) {
        b.idleBounces = 0;
        const nudge = (rand() < 0.5 ? -1 : 1) * 0.22;
        const ang = Math.atan2(b.vy, b.vx) + nudge;
        b.vx = Math.cos(ang) * speed;
        b.vy = Math.sin(ang) * speed;
        enforceBallAngles(b, speed);
      }

      // Jatuh ke bawah arena
      if (b.y - b.r > H + 12) {
        return false;
      }

      // Portal teleportasi
      if (b.portalCd <= 0 && portals.length > 0) {
        for (const p of portals) {
          const da = Math.hypot(b.x - p.a.x, b.y - p.a.y);
          const db = Math.hypot(b.x - p.b.x, b.y - p.b.y);
          if (da < p.r + b.r * 0.4) {
            b.x = p.b.x;
            b.y = p.b.y;
            b.portalCd = 0.35;
            b.idleBounces++; // bola bisa berputar tanpa akhir di antara dua portal
            b.trail.length = 0;
            playCue('prisma-portal', 1);
            addRing(p.a.x, p.a.y, 32, p.color);
            addRing(p.b.x, p.b.y, 36, p.color);
            break;
          } else if (db < p.r + b.r * 0.4) {
            b.x = p.a.x;
            b.y = p.a.y;
            b.portalCd = 0.35;
            b.idleBounces++;
            b.trail.length = 0;
            playCue('prisma-portal', 1.1);
            addRing(p.b.x, p.b.y, 32, p.color);
            addRing(p.a.x, p.a.y, 36, p.color);
            break;
          }
        }
      }

      // Pantulan pelontar
      if (b.vy > 0) {
        const px = paddle.x - paddle.w / 2;
        const py = paddle.y - paddle.h / 2;
        const hitP = collideCircleRect(b.x, b.y, b.r, px, py, paddle.w, paddle.h);
        if (hitP) {
          b.y = py - b.r - 0.5;
          paddle.recoil = 1;
          combo = 0;
          b.idleBounces = 0;
          if (timers.magnet > 0) {
            b.stuck = true;
            b.stuckOffset = clamp(b.x - paddle.x, -paddle.w * 0.44, paddle.w * 0.44);
            b.stuckTimer = 0;
            b.vx = 0;
            b.vy = 0;
            playCue('prisma-paddle', 1.25);
            return true;
          }
          const rel = clamp((b.x - paddle.x) / (paddle.w / 2), -1, 1);
          const english = clamp(paddle.vx * 0.00055, -0.22, 0.22);
          const angle = -Math.PI / 2 + clamp(rel * 1.08 + english, -1.16, 1.16);
          const nextSpeed = Math.min(diff.ballSpeed * 1.18, Math.max(diff.ballSpeed, speed * 1.005));
          b.vx = Math.cos(angle) * nextSpeed;
          b.vy = Math.sin(angle) * nextSpeed;
          enforceBallAngles(b, nextSpeed);
          playCue('prisma-paddle', 1);
          spawnShards(b.x, py, '#70f7ff', '#ff70e4', 5);
        }
      }

      // Pantulan pelindung bergerak (movers)
      for (const m of movers) {
        const hitM = collideCircleRect(b.x, b.y, b.r, m.x - m.w / 2, m.y - m.h / 2, m.w, m.h);
        if (hitM) {
          b.x += hitM.nx * (hitM.overlap + 0.5);
          b.y += hitM.ny * (hitM.overlap + 0.5);
          const dot = b.vx * hitM.nx + b.vy * hitM.ny;
          if (dot < 0) {
            b.vx -= 2 * dot * hitM.nx;
            b.vy -= 2 * dot * hitM.ny;
          }
          enforceBallAngles(b, speed);
          m.flash = 1;
          b.idleBounces++;
          playCue('prisma-hit', 0.82);
          spawnShards(b.x, b.y, '#70f7ff', '#ffffff', 4);
        }
      }

      // Tumbukan Bos Inti Kristal
      if (boss && boss.hp > 0) {
        const dx = b.x - boss.x;
        const dy = b.y - boss.y;
        const minD = b.r + boss.r;
        const dSq = dx * dx + dy * dy;
        if (dSq < minD * minD) {
          const dist = Math.sqrt(dSq) || 1;
          const nx = dx / dist;
          const ny = dy / dist;
          b.x = boss.x + nx * (minD + 0.8);
          b.y = boss.y + ny * (minD + 0.8);
          const dot = b.vx * nx + b.vy * ny;
          if (dot < 0) {
            b.vx -= 2 * dot * nx;
            b.vy -= 2 * dot * ny;
          }
          enforceBallAngles(b, speed);
          b.idleBounces = 0;
          const bossDmg = (timers.fire > 0 ? 2 : 1) + (overdriveTimer > 0 ? 1 : 0);
          damageBoss(bossDmg, b.x - nx * b.r, b.y - ny * b.r);
          checkVictory();
          if (finishPending) return true;
        }
      }

      // Tumbukan Bata
      const isFire = timers.fire > 0;
      const isOverdrive = overdriveTimer > 0;
      for (let i = 0; i < bricks.length; i++) {
        const br = bricks[i];
        if (!br.alive) continue;
        const hit = collideCircleRect(b.x, b.y, b.r, br.x, br.y, br.w, br.h);
        if (!hit) continue;

        const pierce = (isFire && br.type !== 'S') || (isOverdrive && br.type !== 'S' && br.hp <= 2);
        if (!pierce) {
          b.x += hit.nx * (hit.overlap + 0.4);
          b.y += hit.ny * (hit.overlap + 0.4);
          if (Math.abs(hit.nx) > Math.abs(hit.ny)) {
            b.vx = hit.nx > 0 ? Math.abs(b.vx) : -Math.abs(b.vx);
          } else {
            b.vy = hit.ny > 0 ? Math.abs(b.vy) : -Math.abs(b.vy);
          }
          enforceBallAngles(b, speed);
        }

        if (br.type !== 'S') b.idleBounces = 0;
        else b.idleBounces++;

        damageBrick(br, 1, isFire && br.type !== 'S', false);
        checkVictory();
        if (finishPending) return true;
        if (!pierce) break;
      }
    }

    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 10) b.trail.shift();
    return true;
  }

  /* ---------- Update 60 Hz ---------- */
  function update(dt) {
    elapsed += dt;

    // Timer power-up & Mode Prisma Overdrive
    for (const k of ['wide', 'fire', 'laser', 'magnet']) {
      if (timers[k] > 0) timers[k] = Math.max(0, timers[k] - dt);
    }
    if (timers.laserCd > 0) timers.laserCd = Math.max(0, timers.laserCd - dt);
    if (overdriveTimer > 0) {
      overdriveTimer = Math.max(0, overdriveTimer - dt);
      if (!Supis.reducedMotion) {
        overdriveSparkCd -= dt;
        if (overdriveSparkCd <= 0) {
          overdriveSparkCd = 0.09;
          for (const b of balls) {
            if (!b.stuck) {
              particles.push({
                x: b.x + (rand() - 0.5) * 8,
                y: b.y + (rand() - 0.5) * 8,
                vx: (rand() - 0.5) * 65,
                vy: -20 - rand() * 45,
                size: 2.2 + rand() * 2.4,
                rot: rand() * TAU,
                vrot: (rand() - 0.5) * 8,
                color: rand() < 0.5 ? '#ffe44d' : '#ff4fd8',
                life: 0.28 + rand() * 0.2,
                maxLife: 0.48,
                alpha: 1,
              });
            }
          }
        }
      }
    }

    // Transisi mulus lebar pelontar
    const desiredW = timers.wide > 0 ? Math.min(186, paddle.baseW * 1.46) : paddle.baseW;
    paddle.w += (desiredW - paddle.w) * Math.min(1, dt * 10);
    if (paddle.recoil > 0) paddle.recoil = Math.max(0, paddle.recoil - dt * 6);

    // Gerak pelontar (keyboard atau pointer)
    const prevX = paddle.x;
    const left = shell.keys.has('ArrowLeft') || shell.keys.has('KeyA');
    const right = shell.keys.has('ArrowRight') || shell.keys.has('KeyD');
    if (left || right) {
      pointerTargetX = null;
      const dir = (right ? 1 : 0) - (left ? 1 : 0);
      paddle.x += dir * 540 * dt;
    } else if (pointerTargetX !== null) {
      const diffX = pointerTargetX - paddle.x;
      paddle.x += diffX * Math.min(1, dt * 28);
    }
    paddle.x = clamp(paddle.x, WALL_L + paddle.w / 2, WALL_R - paddle.w / 2);
    paddle.vx = (paddle.x - prevX) / dt;

    // Tembakan laser otomatis berkala saat Meriam Laser aktif
    if (timers.laser > 0 && timers.laserCd <= 0) {
      fireLasers();
    }

    // Update pelindung bergerak
    for (const m of movers) {
      m.x += m.vx * dt;
      if (m.x - m.w / 2 < m.minX) {
        m.x = m.minX + m.w / 2;
        m.vx = Math.abs(m.vx);
      } else if (m.x + m.w / 2 > m.maxX) {
        m.x = m.maxX - m.w / 2;
        m.vx = -Math.abs(m.vx);
      }
      if (m.flash > 0) m.flash = Math.max(0, m.flash - dt * 5);
    }

    // Update Bos Inti Kristal
    if (boss && boss.hp > 0) {
      boss.phase += dt * 2.2;
      boss.x += boss.vx * dt;
      const minBX = WALL_L + boss.r + 22;
      const maxBX = WALL_R - boss.r - 22;
      if (boss.x < minBX) {
        boss.x = minBX;
        boss.vx = Math.abs(boss.vx);
      } else if (boss.x > maxBX) {
        boss.x = maxBX;
        boss.vx = -Math.abs(boss.vx);
      }
      boss.y = boss.baseY + Math.sin(boss.phase) * 10;
      if (boss.flash > 0) boss.flash = Math.max(0, boss.flash - dt * 6);
    }

    // Update bata (flash & regenerasi perisai 3 HP)
    for (const br of bricks) {
      if (!br.alive) continue;
      if (br.flash > 0) br.flash = Math.max(0, br.flash - dt * 6);
      if (br.type === '3' && br.hp < br.maxHp && br.regenCount < 2) {
        br.regenTimer += dt;
        if (br.regenTimer >= 7.5) {
          br.regenTimer = 0;
          br.hp++;
          br.regenCount++;
          br.flash = 1;
          addRing(br.x + br.w / 2, br.y + br.h / 2, 26, '#ffd452');
        }
      }
    }

    // Update bola
    const keptBalls = [];
    for (const b of balls) {
      if (stepBall(b, dt)) keptBalls.push(b);
      if (finishPending) return;
    }
    balls = keptBalls;

    if (balls.length === 0) {
      lives--;
      combo = 0;
      overdriveTimer = 0;
      timers.wide = 0;
      timers.fire = 0;
      timers.laser = 0;
      timers.magnet = 0;
      updateHud();
      addShake(5, 0.22);
      playCue('prisma-hit', 0.5);
      if (lives <= 0) {
        triggerLose();
        return;
      }
      spawnBallOnPaddle();
    }

    // Update tembakan laser
    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i];
      l.y += l.vy * dt;
      if (l.y < WALL_T) {
        lasers.splice(i, 1);
        continue;
      }
      let hitSomething = false;
      // Cek bos
      if (boss && boss.hp > 0 && Math.hypot(l.x - boss.x, l.y - boss.y) < boss.r + 4) {
        damageBoss(1, l.x, l.y);
        hitSomething = true;
      }
      // Cek movers
      if (!hitSomething) {
        for (const m of movers) {
          if (l.x >= m.x - m.w / 2 && l.x <= m.x + m.w / 2 && l.y >= m.y - m.h / 2 && l.y <= m.y + m.h / 2) {
            m.flash = 1;
            hitSomething = true;
            break;
          }
        }
      }
      // Cek bata
      if (!hitSomething) {
        for (const br of bricks) {
          if (!br.alive) continue;
          if (l.x >= br.x && l.x <= br.x + br.w && l.y >= br.y && l.y <= br.y + br.h) {
            damageBrick(br, 1, false);
            hitSomething = true;
            break;
          }
        }
      }
      if (hitSomething) {
        lasers.splice(i, 1);
        checkVictory();
        if (finishPending) return;
      }
    }

    // Update kapsul power-up
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.y += p.vy * dt;
      p.phase += dt * 5;
      if (p.y - p.h / 2 > H) {
        powerups.splice(i, 1);
        continue;
      }
      const px = paddle.x - paddle.w / 2;
      const py = paddle.y - paddle.h / 2;
      if (
        p.x + p.w / 2 >= px &&
        p.x - p.w / 2 <= px + paddle.w &&
        p.y + p.h / 2 >= py &&
        p.y - p.h / 2 <= py + paddle.h
      ) {
        applyPowerup(p.type, p.x, p.y);
        powerups.splice(i, 1);
      }
    }

    // Update efek visual (partikel, cincin, teks melayang, shake)
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy += 260 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      pt.alpha = clamp(pt.life / pt.maxLife, 0, 1);
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.life -= dt;
      if (rg.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      const f = 1 - rg.life / rg.maxLife;
      rg.r = 6 + f * (rg.maxR - 6);
    }

    for (let i = floats.length - 1; i >= 0; i--) {
      const fl = floats[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        floats.splice(i, 1);
        continue;
      }
      fl.y -= 34 * dt;
    }

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeAmp = 0;
    }
  }

  /* ---------- Render Katedral Kaca Patri Neon ---------- */
  function drawBackground(ctx, time) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0d081f');
    bg.addColorStop(0.55, '#1d0f3a');
    bg.addColorStop(1, '#0c0720');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Cahaya aurora lembut di latar katedral
    const shift = Supis.reducedMotion ? 0 : Math.sin(time * 0.45) * 34;
    const aur1 = ctx.createRadialGradient(120 + shift, 170, 20, 120 + shift, 170, 220);
    aur1.addColorStop(0, 'rgba(255, 79, 216, 0.16)');
    aur1.addColorStop(1, 'rgba(255, 79, 216, 0)');
    ctx.fillStyle = aur1;
    ctx.fillRect(0, 0, W, H);

    const aur2 = ctx.createRadialGradient(360 - shift, 240, 20, 360 - shift, 240, 240);
    aur2.addColorStop(0, 'rgba(50, 245, 255, 0.14)');
    aur2.addColorStop(1, 'rgba(50, 245, 255, 0)');
    ctx.fillStyle = aur2;
    ctx.fillRect(0, 0, W, H);

    // Jendela katedral kaca patri gothic tipis di belakang
    ctx.save();
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(W / 2, 220, 155, Math.PI, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, 220, 112, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * 36, 220 + Math.sin(a) * 36);
      ctx.lineTo(W / 2 + Math.cos(a) * 112, 220 + Math.sin(a) * 112);
      ctx.stroke();
    }

    // Grid perspektif synthwave di lantai bawah
    const horizon = 468;
    ctx.strokeStyle = 'rgba(50, 245, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 7; i++) {
      const f = i / 7;
      const y = horizon + f * f * (H - horizon);
      ctx.beginPath();
      ctx.moveTo(WALL_L, y);
      ctx.lineTo(WALL_R, y);
      ctx.stroke();
    }
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 28, horizon);
      ctx.lineTo(W / 2 + i * 96, H);
      ctx.stroke();
    }
    ctx.restore();

    // Bingkai dinding arena dalam (berpijar emas-magenta saat Prisma Overdrive)
    ctx.save();
    if (overdriveTimer > 0) {
      const pulse = Supis.reducedMotion ? 0.85 : 0.65 + 0.35 * Math.sin(time * 12);
      ctx.strokeStyle = 'rgba(255, 228, 77, ' + pulse + ')';
      ctx.lineWidth = 3.5;
    } else {
      ctx.strokeStyle = 'rgba(78, 242, 255, 0.45)';
      ctx.lineWidth = 2;
    }
    ctx.beginPath();
    ctx.moveTo(WALL_L, H);
    ctx.lineTo(WALL_L, WALL_T);
    ctx.lineTo(WALL_R, WALL_T);
    ctx.lineTo(WALL_R, H);
    ctx.stroke();
    ctx.restore();
  }

  function drawTopBar(ctx) {
    const def = LEVELS[currentLevel - 1] || LEVELS[0];
    ctx.save();
    ctx.fillStyle = overdriveTimer > 0 ? 'rgba(42, 12, 58, 0.92)' : 'rgba(13, 8, 31, 0.82)';
    ctx.fillRect(0, 0, W, WALL_T - 1);

    ctx.font = '700 13px "Lexend", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = overdriveTimer > 0 ? '#ffe44d' : '#e8dcff';
    ctx.fillText('LV ' + currentLevel + ' · ' + def.name, 16, 24);

    // Indikator Overdrive, power-up aktif, atau kombo di kanan
    const badges = [];
    if (overdriveTimer > 0) badges.push({ label: '✦ 2× ' + Math.ceil(overdriveTimer) + 's', color: '#ffe44d' });
    if (timers.wide > 0) badges.push({ label: '↔ ' + Math.ceil(timers.wide) + 's', color: '#45ff9a' });
    if (timers.fire > 0) badges.push({ label: '★ ' + Math.ceil(timers.fire) + 's', color: '#ff6a2b' });
    if (timers.laser > 0) badges.push({ label: '⚡ ' + Math.ceil(timers.laser) + 's', color: '#ff4fd8' });
    if (timers.magnet > 0) badges.push({ label: '∪ ' + Math.ceil(timers.magnet) + 's', color: '#c278ff' });

    let rx = W - 14;
    ctx.textAlign = 'right';
    if (badges.length > 0) {
      ctx.font = '700 11px "Lexend", system-ui, sans-serif';
      for (const b of badges) {
        const tw = ctx.measureText(b.label).width + 12;
        roundedRectPath(ctx, rx - tw, 12, tw, 22, 6);
        ctx.fillStyle = 'rgba(26, 14, 58, 0.92)';
        ctx.fill();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = b.color;
        ctx.fillText(b.label, rx - 6, 24);
        rx -= tw + 6;
      }
    } else if (combo >= 2) {
      ctx.font = '700 12px "Lexend", system-ui, sans-serif';
      ctx.fillStyle = '#ffe44d';
      ctx.fillText('KOMBO ×' + combo + ' · OD ' + Math.min(combo, OVERDRIVE_THRESHOLD) + '/' + OVERDRIVE_THRESHOLD, rx, 24);
    } else {
      ctx.font = '600 12px "Lexend", system-ui, sans-serif';
      ctx.fillStyle = '#9ceeff';
      ctx.fillText(diff.label + (currentDiffKey === 'hard' ? ' 1.35×' : ''), rx, 24);
    }
    ctx.restore();
  }

  function drawBricks(ctx, time) {
    for (const br of bricks) {
      if (!br.alive) continue;
      ctx.save();
      const grad = ctx.createLinearGradient(br.x, br.y, br.x + br.w, br.y + br.h);
      if (br.type === 'P') {
        const shift = (Math.sin(time * 4 + br.col) + 1) * 0.5;
        grad.addColorStop(0, shift > 0.5 ? '#32f5ff' : '#ffd452');
        grad.addColorStop(0.5, '#ff4fd8');
        grad.addColorStop(1, shift > 0.5 ? '#ffd452' : '#32f5ff');
      } else {
        grad.addColorStop(0, br.c1);
        grad.addColorStop(1, br.c2);
      }

      roundedRectPath(ctx, br.x, br.y, br.w, br.h, 4);
      ctx.fillStyle = br.flash > 0.2 ? '#ffffff' : grad;
      ctx.fill();

      // Bingkai kaca patri
      ctx.lineWidth = br.type === '2' || br.type === '3' || br.type === 'S' || br.type === 'R' ? 2 : 1.2;
      ctx.strokeStyle =
        br.type === 'S'
          ? '#cbd5e1'
          : br.type === 'R'
          ? '#a7f3d0'
          : br.type === '3'
          ? '#ffe44d'
          : br.type === '2'
          ? '#cffafe'
          : 'rgba(255,255,255,0.55)';
      ctx.stroke();

      // Kilau faset atas kaca
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(br.x + 3, br.y + 2);
      ctx.lineTo(br.x + br.w - 3, br.y + 2);
      ctx.lineTo(br.x + br.w - 8, br.y + br.h * 0.42);
      ctx.lineTo(br.x + 8, br.y + br.h * 0.42);
      ctx.closePath();
      ctx.fill();

      // Detail simbol khusus
      const cx = br.x + br.w / 2;
      const cy = br.y + br.h / 2;
      if (br.type === 'T') {
        const pulse = 0.75 + Math.sin(time * 8 + br.col) * 0.25;
        ctx.fillStyle = 'rgba(255, 240, 160, ' + pulse + ')';
        ctx.font = '700 10px "Lexend", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('TNT', cx, cy + 0.5);
      } else if (br.type === 'P') {
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 11px "Lexend", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', cx, cy + 0.5);
      } else if (br.type === 'R') {
        const shimmer = 0.75 + Math.sin(time * 6 + br.row + br.col) * 0.25;
        ctx.fillStyle = 'rgba(255, 255, 255, ' + shimmer + ')';
        ctx.font = '700 12px "Lexend", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('◈', cx, cy + 0.5);
      } else if (br.type === 'S') {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(br.x + 5, br.y + br.h - 4);
        ctx.lineTo(br.x + br.w - 5, br.y + 4);
        ctx.stroke();
      } else if (br.type === '3') {
        // Indikator titik HP perisai 3 lapis
        for (let h = 0; h < br.hp; h++) {
          ctx.beginPath();
          ctx.arc(cx + (h - (br.hp - 1) / 2) * 8, cy + 4, 2.2, 0, TAU);
          ctx.fillStyle = '#fff3b0';
          ctx.fill();
        }
      }

      // Garis retakan saat HP berkurang
      if (br.type !== 'S' && br.hp < br.maxHp) {
        ctx.strokeStyle = 'rgba(13, 8, 31, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(br.x + br.w * 0.3, br.y + 2);
        ctx.lineTo(cx, cy);
        ctx.lineTo(br.x + br.w * 0.65, br.y + br.h - 2);
        if (br.maxHp - br.hp >= 2) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(br.x + br.w * 0.2, br.y + br.h - 3);
        }
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  function drawPortals(ctx, time) {
    for (const p of portals) {
      for (const end of [p.a, p.b]) {
        ctx.save();
        ctx.translate(end.x, end.y);
        const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, p.r * 1.45);
        aura.addColorStop(0, p.color + 'bb');
        aura.addColorStop(0.6, p.color + '44');
        aura.addColorStop(1, p.color + '00');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 1.45, 0, TAU);
        ctx.fill();

        ctx.rotate(time * 2.6);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.85, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.48, Math.PI, TAU + Math.PI * 0.5);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawMovers(ctx) {
    for (const m of movers) {
      ctx.save();
      const x = m.x - m.w / 2;
      const y = m.y - m.h / 2;
      roundedRectPath(ctx, x, y, m.w, m.h, 6);
      const grad = ctx.createLinearGradient(x, y, x + m.w, y);
      grad.addColorStop(0, '#334155');
      grad.addColorStop(0.5, m.flash > 0.2 ? '#ffffff' : '#70f7ff');
      grad.addColorStop(1, '#334155');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBoss(ctx, time) {
    if (!boss || boss.hp <= 0) return;
    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Aura & cincin energi berputar
    const aura = ctx.createRadialGradient(0, 0, boss.r * 0.3, 0, 0, boss.r * 1.85);
    aura.addColorStop(0, boss.color + '88');
    aura.addColorStop(1, boss.color + '00');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, boss.r * 1.85, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.rotate(time * 1.2);
    ctx.strokeStyle = boss.core;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, boss.r + 7, 0, Math.PI * 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, boss.r + 7, Math.PI * 1.4, TAU - 0.15);
    ctx.stroke();
    ctx.restore();

    // Segi delapan kristal bos
    ctx.save();
    ctx.rotate(-time * 0.45);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      const rr = i % 2 === 0 ? boss.r : boss.r * 0.88;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const grad = ctx.createRadialGradient(-6, -6, 4, 0, 0, boss.r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, boss.flash > 0.2 ? '#ffffff' : boss.core);
    grad.addColorStop(1, boss.color);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Angka HP inti di tengah
    ctx.fillStyle = '#14082b';
    ctx.font = '700 13px "Lexend", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(boss.hp), 0, 1);
    ctx.restore();

    // Bar HP bos di bawah header
    const barW = 190;
    const barH = 8;
    const bx = W / 2 - barW / 2;
    const by = WALL_T + 8;
    ctx.save();
    roundedRectPath(ctx, bx, by, barW, barH, 4);
    ctx.fillStyle = 'rgba(13, 8, 31, 0.85)';
    ctx.fill();
    const ratio = boss.hp / boss.maxHp;
    roundedRectPath(ctx, bx + 1, by + 1, Math.max(4, (barW - 2) * ratio), barH - 2, 3);
    ctx.fillStyle = boss.color;
    ctx.fill();
    ctx.strokeStyle = '#ffffffaa';
    ctx.lineWidth = 1;
    roundedRectPath(ctx, bx, by, barW, barH, 4);
    ctx.stroke();
    ctx.restore();
  }

  function drawPowerups(ctx) {
    for (const p of powerups) {
      const meta = POWER_META[p.type];
      ctx.save();
      const x = p.x - p.w / 2;
      const y = p.y - p.h / 2;
      roundedRectPath(ctx, x, y, p.w, p.h, 9);
      ctx.fillStyle = meta.bg;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = meta.color;
      ctx.stroke();

      ctx.fillStyle = meta.color;
      ctx.font = '700 11px "Lexend", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.code, p.x, p.y + 0.5);
      ctx.restore();
    }
  }

  function drawLasers(ctx) {
    ctx.save();
    for (const l of lasers) {
      ctx.fillStyle = '#ff4fd8';
      ctx.fillRect(l.x - 2.5, l.y - 12, 5, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(l.x - 1, l.y - 11, 2, 13);
    }
    ctx.restore();
  }

  function drawFallbackPaddle(ctx) {
    const x = paddle.x - paddle.w / 2;
    const y = paddle.y - paddle.h / 2 + paddle.recoil * 3;
    roundedRectPath(ctx, x, y, paddle.w, paddle.h, 8);
    ctx.fillStyle = '#32f5ff';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawFallbackBall(ctx, b) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
    ctx.fillStyle = timers.fire > 0 ? '#ff6a2b' : '#ffffff';
    ctx.fill();
  }

  function render(time) {
    const ctx = view.ctx;
    if (!ctx) return;
    ctx.save();

    if (shakeTime > 0 && shakeAmp > 0) {
      const sx = (Math.sin(time * 95) * shakeAmp) * (shakeTime * 4);
      const sy = (Math.cos(time * 110) * shakeAmp) * (shakeTime * 4);
      ctx.translate(clamp(sx, -shakeAmp, shakeAmp), clamp(sy, -shakeAmp, shakeAmp));
    }

    drawBackground(ctx, time);
    drawPortals(ctx, time);
    drawBricks(ctx, time);
    drawMovers(ctx);
    drawBoss(ctx, time);
    drawPowerups(ctx);
    drawLasers(ctx);

    const skin = currentSkin();

    // Gelombang cincin
    for (const rg of rings) {
      ctx.save();
      ctx.globalAlpha = clamp(rg.life / rg.maxLife, 0, 1) * 0.85;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Partikel pecahan kaca
    for (const pt of particles) {
      if (skin && skin.drawSpark) {
        skin.drawSpark(ctx, pt);
      } else {
        ctx.save();
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        ctx.restore();
      }
    }

    // Pelontar
    if (skin && skin.drawPaddle) {
      skin.drawPaddle(ctx, paddle.x, paddle.y, paddle.w, paddle.h, time, {
        laser: timers.laser > 0,
        magnet: timers.magnet > 0,
        wide: timers.wide > 0,
        recoil: paddle.recoil,
      });
    } else {
      drawFallbackPaddle(ctx);
    }

    // Jejak & Bola
    const ballOpts = { fire: timers.fire > 0 || overdriveTimer > 0 };
    for (const b of balls) {
      if (overdriveTimer > 0) {
        ctx.save();
        const aura = ctx.createRadialGradient(b.x, b.y, b.r * 0.3, b.x, b.y, b.r * 2.4);
        aura.addColorStop(0, 'rgba(255, 228, 77, 0.72)');
        aura.addColorStop(0.55, 'rgba(255, 79, 216, 0.35)');
        aura.addColorStop(1, 'rgba(50, 245, 255, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 2.4, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      if (skin && skin.drawTrail) skin.drawTrail(ctx, b.trail, b.r, time, ballOpts);
      if (skin && skin.drawBall) skin.drawBall(ctx, b.x, b.y, b.r, time, ballOpts);
      else drawFallbackBall(ctx, b);
    }

    // Petunjuk luncur jika bola masih menempel saat bermain
    if (shell.state === 'playing' && balls.some((b) => b.stuck)) {
      ctx.save();
      ctx.globalAlpha = 0.65 + Math.sin(time * 5) * 0.25;
      ctx.fillStyle = '#e8dcff';
      ctx.font = '600 13px "Lexend", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Ketuk / tekan Spasi untuk meluncurkan bola', W / 2, PADDLE_Y - 36);
      ctx.restore();
    }

    // Floating score & combo text
    for (const fl of floats) {
      ctx.save();
      ctx.globalAlpha = clamp(fl.life / fl.maxLife, 0, 1);
      ctx.font = '700 13px "Lexend", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0d081f';
      ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    drawTopBar(ctx);
    ctx.restore();
  }

  /* ---------- Siklus Level & Shell ---------- */
  function setupRound(levelNum, diffKey) {
    currentLevel = clamp(levelNum || 1, 1, LEVELS.length);
    currentDiffKey = DIFFS[diffKey] ? diffKey : 'normal';
    diff = DIFFS[currentDiffKey];
    rngSeed = currentLevel * 7919 + (currentDiffKey === 'hard' ? 313 : currentDiffKey === 'easy' ? 107 : 211);

    score = 0;
    lives = diff.lives;
    startLives = diff.lives;
    combo = 0;
    maxCombo = 0;
    overdriveTimer = 0;
    overdriveCount = 0;
    overdriveSparkCd = 0;
    elapsed = 0;
    shakeTime = 0;
    shakeAmp = 0;
    pointerTargetX = null;
    pointerDown = false;
    finishPending = false;

    timers = { wide: 0, fire: 0, laser: 0, magnet: 0, laserCd: 0 };
    paddle.baseW = diff.paddleW;
    paddle.w = diff.paddleW;
    paddle.x = W / 2;
    paddle.y = PADDLE_Y;
    paddle.vx = 0;
    paddle.recoil = 0;

    buildLevel(currentLevel);
    spawnBallOnPaddle();
    updateHud();
  }

  const shell = Supis.mount({
    id: 'benteng-prisma',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'lives', label: 'Nyawa', value: 3 },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Benteng Prisma',
      text: 'Pantulkan bola kristal, picu Prisma Overdrive, dan runtuhkan 50 katedral kaca patri neon!',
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
    onReady() {
      const optDiff = shell.options && shell.options.diff ? shell.options.diff : 'normal';
      setupRound(shell.level, optDiff);
    },
    onStart({ options, level }) {
      const optDiff = options && options.diff ? options.diff : (shell.options && shell.options.diff) || 'normal';
      setupRound(level || shell.level, optDiff);
    },
    onPause() {
      pointerDown = false;
      pointerTargetX = null;
    },
    onResume() {
      pointerDown = false;
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Benteng Prisma');
  view.canvas.style.touchAction = 'none';

  /* ---------- Input Pointer (Mouse & Sentuh) ---------- */
  function movePaddleFromPointer(event) {
    if (shell.state !== 'playing') return;
    const pt = view.toLogical(event);
    if (!pt || !isFinite(pt.x)) return;
    pointerTargetX = clamp(pt.x, WALL_L + paddle.w / 2, WALL_R - paddle.w / 2);
  }

  view.canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing') return;
    if (event.preventDefault) event.preventDefault();
    pointerDown = true;
    if (view.canvas.setPointerCapture && event.pointerId !== undefined) {
      try {
        view.canvas.setPointerCapture(event.pointerId);
      } catch (err) {
        /* abaikan bila pointer tidak bisa dicapture */
      }
    }
    movePaddleFromPointer(event);
    if (!launchStuckBalls()) {
      fireLasers();
    }
  });

  view.canvas.addEventListener('pointermove', (event) => {
    if (shell.state !== 'playing') return;
    if (pointerDown || event.pointerType === 'mouse' || event.pointerType === undefined) {
      movePaddleFromPointer(event);
    }
  });

  function releasePointer() {
    pointerDown = false;
  }
  view.canvas.addEventListener('pointerup', releasePointer);
  view.canvas.addEventListener('pointercancel', releasePointer);

  /* ---------- Input Keyboard ---------- */
  shell.onKey((code) => {
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') {
      pointerTargetX = null;
      return true;
    }
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!launchStuckBalls()) {
        fireLasers();
      }
      return true;
    }
    return false;
  });

  shell.loop(update, render);
  /* ---------- AI ---------- */

  /** Lintasan bola sampai kembali ke garis pelontar, dengan bata yang ada sekarang. */
  function foresee(b) {
    let { x, y, vx, vy } = b;
    const speed = Math.hypot(vx, vy) || 1;
    const dt = 4 / speed;
    const broken = new Set();
    let time = 0;
    let jump = 0;
    for (; time < 6; time += dt) {
      x += vx * dt;
      y += vy * dt;
      if (x - b.r < WALL_L) vx = Math.abs(vx);
      else if (x + b.r > WALL_R) vx = -Math.abs(vx);
      if (y - b.r < WALL_T) vy = Math.abs(vy);
      if (vy > 0 && y + b.r >= paddle.y - paddle.h / 2) break;
      for (const p of portals) {
        const into = Math.hypot(x - p.a.x, y - p.a.y) < p.r + b.r * 0.4;
        if (time < jump || (!into && Math.hypot(x - p.b.x, y - p.b.y) >= p.r + b.r * 0.4)) continue;
        ({ x, y } = into ? p.b : p.a);
        jump = time + 0.35;
      }
      if (boss && boss.hp > 0 && Math.hypot(x - boss.x, y - boss.y) < boss.r + b.r) {
        broken.add(boss);
        vy = y > boss.y ? Math.abs(vy) : -Math.abs(vy);
      }
      for (const br of bricks) {
        if (!br.alive || broken.has(br) || Math.abs(br.y + br.h / 2 - y) > br.h / 2 + b.r) continue;
        const hit = collideCircleRect(x, y, b.r, br.x, br.y, br.w, br.h);
        if (!hit) continue;
        if (br.type !== 'S') broken.add(br);
        if (Math.abs(hit.nx) > Math.abs(hit.ny)) vx = hit.nx > 0 ? Math.abs(vx) : -Math.abs(vx);
        else vy = hit.ny > 0 ? Math.abs(vy) : -Math.abs(vy);
        break;
      }
    }
    return { x, time, hits: broken.size };
  }

  // Mengejar bola yang paling cepat jatuh, memilih sisi pelontar yang memantulkannya ke bata, dan mengambil kapsul bila sempat.
  let brain = {};
  if (Supis.bot) shell.bot((dt, ai) => {
    const slack = 1 - ai.skill;
    if (brain.bricks !== bricks) brain = { bricks, x: paddle.x, look: 0, target: W / 2, ball: null, wait: 0.8 };
    if (balls.some((b) => b.stuck)) {
      brain.wait -= dt;
      if (brain.wait > 0) return;
      brain.wait = 0.5 + slack;
      launchStuckBalls();
    }
    brain.look -= dt;
    if (brain.look <= 0) {
      brain.look = 0.05 + slack * 0.25;
      let next = null;
      if (brain.ball && brain.ball.vy < 0) brain.up = true;
      for (const b of balls) {
        const path = b.stuck || (b.vy < 0 && ai.level === 'easy') ? null : foresee(b);
        if (path && (!next || path.time < next.time)) next = { ...path, ball: b };
      }
      if (next) {
        // Satu bola turun, satu keputusan: titik pukul di pelontar dan melesetnya tidak berubah-ubah.
        if (brain.ball !== next.ball || brain.up || next.ball.vy < 0) {
          brain.ball = next.ball;
          brain.up = next.ball.vy < 0;
          brain.miss = (ai.rand() + ai.rand() + ai.rand() - 1.5) * slack ** 1.2 * 105;
          brain.side = (ai.rand() - 0.5) * 0.7;
          brain.most = -Infinity;
          brain.tries = Math.round(26 * ai.skill ** 3);
        }
        for (let n = 0; n < 5 && !brain.up && brain.tries > 0 && next.time > 0.15; n++, brain.tries--) {
          const side = (ai.rand() - 0.5) * 1.5;
          const a = -Math.PI / 2 + side * 1.08;
          const speed = Math.hypot(next.ball.vx, next.ball.vy);
          const path = foresee({ x: next.x, y: paddle.y - paddle.h / 2 - BALL_R - 1, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: BALL_R });
          const value = path.hits + path.hits ** 2 * 0.2 - path.time * 0.4; // kombo panjang lebih berharga
          if (value > brain.most) Object.assign(brain, { most: value, side });
        }
        brain.target = next.x + brain.miss - brain.side * paddle.w / 2;
        const drop = powerups.find((p) => p.y < paddle.y && (paddle.y - p.y) / p.vy + 0.35 < next.time);
        if (drop && ai.level !== 'easy') brain.target = drop.x;
      }
    }
    const most = (170 + 560 * ai.skill) * dt;
    brain.x += clamp(brain.target - brain.x, -most, most);
    pointerTargetX = clamp(brain.x, WALL_L + paddle.w / 2, WALL_R - paddle.w / 2);
  });

  shell.ready();
})();
