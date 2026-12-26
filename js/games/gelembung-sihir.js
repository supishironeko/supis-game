/* Gelembung Sihir — Classic Hex-Grid Bubble Shooter Alkimia.
   50 ruang alkimia (5 Babak + 5 Boss), Demam Alkimia 2×, 3 tingkat kesulitan, longsor gugus, tukar ramuan, peluru pelangi, 4 skin. */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;

  const Supis = window.Supis;
  const TAU = Math.PI * 2;

  /* ---------- Suara Web Audio Kustom ---------- */
  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'sihir-shoot': [
        ['triangle', 340, 760, 0.085, 0.24, 0],
        ['sine', 820, 1280, 0.06, 0.12, 0.015],
      ],
      'sihir-bounce': [
        ['sine', 1120, 1480, 0.055, 0.18, 0],
        ['triangle', 740, 960, 0.05, 0.11, 0],
      ],
      'sihir-stick': [
        ['triangle', 260, 180, 0.07, 0.22, 0],
        ['sine', 520, 410, 0.05, 0.1, 0],
      ],
      'sihir-pop': [
        ['sine', 580, 1180, 0.09, 0.22, 0],
        ['triangle', 980, 1560, 0.11, 0.16, 0.03],
      ],
      'sihir-drop': [
        ['sine', 660, 990, 0.09, 0.2, 0],
        ['triangle', 1320, 1568, 0.11, 0.13, 0.025],
      ],
      'sihir-bomb': [
        ['noise', 1600, 140, 0.28, 0.45, 0],
        ['sawtooth', 190, 48, 0.26, 0.24, 0],
        ['triangle', 520, 220, 0.18, 0.18, 0.04],
      ],
      'sihir-swap': [
        ['triangle', 520, 780, 0.055, 0.2, 0],
        ['triangle', 780, 1040, 0.06, 0.17, 0.05],
      ],
      'sihir-rainbow': [
        ['sine', 523, 659, 0.09, 0.18, 0],
        ['sine', 784, 1047, 0.1, 0.18, 0.07],
        ['triangle', 1319, 1568, 0.16, 0.18, 0.14],
      ],
      'sihir-fever': [
        ['triangle', 440, 659, 0.09, 0.22, 0],
        ['sine', 659, 988, 0.11, 0.22, 0.06],
        ['triangle', 988, 1480, 0.15, 0.24, 0.12],
        ['sine', 1480, 1976, 0.22, 0.2, 0.19],
      ],
    });
  }

  /* ---------- Konstanta Arena & Geometri Hex ---------- */
  const W = 480;
  const H = 680;
  const R = 20;
  const D = R * 2;
  const ROW_H = R * Math.sqrt(3);
  const WALL_LEFT = 20;
  const WALL_RIGHT = 460;
  const CEIL_BASE = 36;
  const DANGER_Y = 532;
  const CANNON_X = 240;
  const CANNON_Y = 612;
  const SWAP_X = 114;
  const SWAP_Y = 620;
  const SWAP_HIT_R = 42;
  const METER_X = 366;
  const METER_Y = 620;
  const SHOT_SPEED = 980;
  const MAX_ROWS = 18;
  const MIN_ANGLE = -Math.PI + 0.17;
  const MAX_ANGLE = -0.17;
  const RAINBOW_NEED = 5;

  /* ---------- Palet Warna Ramuan (Ramah Buta Warna dengan Simbol Unik) ---------- */
  const COLORS = [
    { key: 'R', name: 'Rubi', fill: '#ff4d6d', light: '#ff9eb0', deep: '#8a1230', symbol: 'diamond' },
    { key: 'G', name: 'Zamrud', fill: '#2de38b', light: '#99ffd0', deep: '#0d6b43', symbol: 'leaf' },
    { key: 'B', name: 'Safir', fill: '#38bdf8', light: '#a8e6ff', deep: '#0e4f7a', symbol: 'drop' },
    { key: 'Y', name: 'Ambar', fill: '#fbbf24', light: '#ffe899', deep: '#8a5209', symbol: 'star' },
    { key: 'P', name: 'Kecubung', fill: '#c084fc', light: '#e9ccff', deep: '#581f87', symbol: 'moon' },
  ];
  const COLOR_MAP = { R: 0, G: 1, B: 2, Y: 3, P: 4 };

  /* ---------- 3 Pilihan Kesulitan ---------- */
  const DIFFS = {
    easy: {
      label: 'Santai',
      shotDelta: 6,
      minShots: 18,
      aimBounces: 2,
      aimMaxDist: 960,
      dropOffset: 2,
      scoreMult: 1,
    },
    normal: {
      label: 'Normal',
      shotDelta: 0,
      minShots: 16,
      aimBounces: 1,
      aimMaxDist: 640,
      dropOffset: 0,
      scoreMult: 1,
    },
    hard: {
      label: 'Ahli',
      shotDelta: -4,
      minShots: 14,
      aimBounces: 1,
      aimMaxDist: 420,
      dropOffset: -1,
      scoreMult: 1.35,
    },
  };

  /* ---------- 50 Ruang Alkimia Unik (5 Babak, Boss di Lv 10, 20, 30, 40, 50) ----------
     Kode peta:
       . = kosong
       R G B Y P = ramuan normal
       r g b y p = ramuan beku (butuh 2x sentuh/letup)
       O = gelembung bom (radius 2 sel)
       # = gelembung batu (hanya jatuh lewat longsor / hancur bom)
       * = Bintang Inti terperangkap
     Baris genap (0,2,4,...) max 11 karakter; baris ganjil (1,3,5,...) max 10 karakter. */
  const LEVELS = [
    // ===== BABAK 1 (Lv 1–10): Beranda Embun, Beku & Bom =====
    {
      name: 'Beranda Embun',
      goal: 'Letupkan gugus 3 ramuan sewarna untuk membersihkan seluruh ruang.',
      shots: 24,
      dropEvery: 0,
      goldTarget: 2200,
      map: [
        'RRGGBBYYRRG',
        'RRGGBBYYRR',
        '.GGBBYYRRG.',
        '..BBYYRRG.',
      ],
    },
    {
      name: 'Lengkung Kaca',
      goal: 'Bidik celah atas agar dua sayap gelembung runtuh bersamaan.',
      shots: 24,
      dropEvery: 0,
      goldTarget: 2500,
      map: [
        'RR..GGG..BB',
        'RR.GGYGG.BB',
        'YY.GYYYG.YY',
        'YY..BBB..RR',
        '.R.......B.',
      ],
    },
    {
      name: 'Menara Pakis',
      goal: 'Pantulkan ramuan di dinding kaca untuk memutus puncak menara.',
      shots: 25,
      dropEvery: 0,
      goldTarget: 2700,
      map: [
        '..RR...BB..',
        '.RRG...GBB',
        '.GYY...YYG.',
        '.BBY...YRR',
        '..B.....R..',
      ],
    },
    {
      name: 'Jembatan Senja',
      goal: 'Putuskan tumpuan di sisi kiri dan kanan agar gugus tengah longsor.',
      shots: 25,
      dropEvery: 0,
      goldTarget: 3000,
      map: [
        'GG.......YY',
        'GGRRRRRRYY',
        '.BBBBBBBBY.',
        '..RRGGYYBB',
        '...GGBBR...',
      ],
    },
    {
      name: 'Taman Lentera',
      goal: 'Runtuhkan empat lentera gantung dengan tembakan beruntun.',
      shots: 26,
      dropEvery: 0,
      goldTarget: 3200,
      map: [
        'R.GG.BB.YY.',
        'R.GG.BB.YY',
        'Y.RR.GG.BB.',
        'Y.RR.GG.BB',
        '..B...Y..R.',
      ],
    },
    {
      name: 'Kamar Kristal',
      goal: 'Cairkan Gelembung Beku dua kali sentuh untuk membersihkan kaca.',
      shots: 27,
      dropEvery: 6,
      goldTarget: 3300,
      map: [
        'RRGGBBYYRRG',
        'rrggbbyyrr',
        '.GGBBYYRRG.',
        '..BBYYRR..',
      ],
    },
    {
      name: 'Tungku Percik',
      goal: 'Sentuh Gelembung Bom untuk meledakkan seluruh gugus di sekitarnya.',
      shots: 24,
      dropEvery: 6,
      goldTarget: 3400,
      map: [
        'RRGGYBYGGRR',
        'RGGYOOYGGR',
        '.BBG..GBB..',
        '..R.OO.BR.',
        '...YY.GY...',
      ],
    },
    {
      name: 'Kubah Salju',
      goal: 'Gunakan bom di tengah kubah untuk mencairkan selimut es sekaligus.',
      shots: 27,
      dropEvery: 6,
      goldTarget: 3600,
      map: [
        '..BBrrggBB.',
        '.BBrrOoggB',
        '.YYggbbyyY.',
        '..YYrrrrY.',
        '...GGBBG...',
      ],
    },
    {
      name: 'Lorong Gema',
      goal: 'Pantulkan bidikan ke dinding untuk mengincar bom di balik pilar beku.',
      shots: 27,
      dropEvery: 5,
      goldTarget: 3800,
      map: [
        'O.RR.GG.BB.',
        'r.RR.GG.BO',
        'y.BB.YY.rr.',
        'y.BB.YY.gg',
        '..GG.RR.YY.',
      ],
    },
    {
      name: 'Kebun Embun Beku',
      goal: 'Ujian Babak 1: Padukan pantulan sudut dan ledakan bom demi longsor berlipat.',
      boss: true,
      shots: 28,
      dropEvery: 5,
      goldTarget: 4100,
      map: [
        'RR..GG..BB.',
        'rrO.ggO.bb',
        'YYG.BBR.GGY',
        'YYG.BBR.GG',
        '.BB..YY..RR',
      ],
    },

    // ===== BABAK 2 (Lv 11–20): Batu Granit, 5 Warna & Bintang Inti =====
    {
      name: 'Pilar Granit',
      goal: 'Batu tak bisa dicocokkan—putuskan gantungan di atasnya agar jatuh.',
      shots: 26,
      dropEvery: 6,
      goldTarget: 4000,
      map: [
        'RR.PP.GG.BB',
        'RR.PP.GG.B',
        '##.##.##.##',
        'YY.BB.RR.P',
        '.Y..B..R.P.',
      ],
    },
    {
      name: 'Gerbang Kecubung',
      goal: 'Kenali ramuan kelima ungu kecubung dan runtuhkan pagar batu.',
      shots: 28,
      dropEvery: 5,
      goldTarget: 4200,
      map: [
        'PPGGYYBBRRP',
        'PPGGYYBBRR',
        '.###.O.###.',
        '..YYPPBBGG',
        '...RRPPYY..',
      ],
    },
    {
      name: 'Benteng Lumut',
      goal: 'Bidik celah sempit di antara batu untuk memicu bom tersembunyi.',
      shots: 28,
      dropEvery: 5,
      goldTarget: 4400,
      map: [
        'RRGGBBPPYYR',
        '#RR#OO#PP#',
        '.#GG##BB#..',
        '..ppYYrrgg',
        '...BBPPGG..',
      ],
    },
    {
      name: 'Cermin Kembar',
      goal: 'Pecahkan dua jangkar di atas pilar batu sebelum peluru menipis.',
      shots: 29,
      dropEvery: 5,
      goldTarget: 4600,
      map: [
        '.PP.....YY.',
        'PPGG...GGY',
        '##BB...BB##',
        'rrPPOPPPbb',
        '.YY.....RR.',
      ],
    },
    {
      name: 'Aula Batu Bulan',
      goal: 'Runtuhkan kubah granit raksasa lewat dua titik lemah di puncak.',
      shots: 30,
      dropEvery: 5,
      goldTarget: 4900,
      map: [
        '..GG...PP..',
        '.GGRR#RRPP',
        '.#BBO#OBB#.',
        '..yyGGGyy.',
        '...PPBBRR..',
      ],
    },
    {
      name: 'Ruang Bintang',
      goal: 'Bebaskan semua Bintang Inti sebelum langit-langit menekan turun.',
      shots: 28,
      dropEvery: 5,
      goldTarget: 4600,
      map: [
        'RRGG*B*GGRR',
        'RRGGBBBGGR',
        '.YYPPBBPPY.',
        '..GGYYYYGG',
      ],
    },
    {
      name: 'Sangkar Es',
      goal: 'Cairkan segel beku dan jatuhkan Bintang Inti dari sangkarnya.',
      shots: 29,
      dropEvery: 5,
      goldTarget: 4800,
      map: [
        '.RR..PP..BB',
        'r*r.p*p.b*b',
        'GGG.YYY.PPP',
        '.#G.#Y.#P.',
        '..RRBBGGYY.',
      ],
    },
    {
      name: 'Kawah Alkimia',
      goal: 'Ledakkan bom di dinding kawah untuk membebaskan tiga Bintang Inti.',
      shots: 30,
      dropEvery: 4,
      goldTarget: 5100,
      map: [
        'PP*GG*BB*PP',
        'PPrOgggObb',
        '.#YYBBBBYY#',
        '..RRPPGGrr',
        '...BBOORR..',
      ],
    },
    {
      name: 'Menara Rembulan',
      goal: 'Tembus perisai batu dan es di bawah tekanan langit-langit cepat.',
      shots: 31,
      dropEvery: 4,
      goldTarget: 5400,
      map: [
        'GG*RR.PP*BB',
        'gg#rr.pp#b',
        'YYOYY.BBOYY',
        '.RRGG.PPGG',
        '..*YY.RR*..',
      ],
    },
    {
      name: 'Ramuan Agung',
      goal: 'Ujian Babak 2: Bebaskan seluruh Bintang Inti dan kuasai Rumah Kaca.',
      boss: true,
      shots: 34,
      dropEvery: 4,
      goldTarget: 6000,
      map: [
        'PP*RR*GG*BB',
        'pp#rrOgg#b',
        'YYBBOYYBBYY',
        '.rrGG*PPbb',
        '..PPYYGGRR.',
      ],
    },

    // ===== BABAK 3 (Lv 21–30): Menara Bom & Gugus Gantung Raksasa =====
    {
      name: 'Lampu Gantung Rubi',
      goal: 'Putuskan dua tangkai atas agar lampu gantung raksasa longsor sekaligus!',
      shots: 26,
      dropEvery: 6,
      goldTarget: 4800,
      map: [
        '..RR...GG..',
        '.RRY...YGG',
        '.YYBBRRBBY.',
        '.BBPPGGPPB',
        '..PPRRYYP..',
        '...GGBBR..',
      ],
    },
    {
      name: 'Menara Bom Kembar',
      goal: 'Picu rantai bom di dua menara untuk memicu Demam Alkimia seketika.',
      shots: 26,
      dropEvery: 5,
      goldTarget: 5000,
      map: [
        '.RR.O.O.BB.',
        '.RGOYOYOGB',
        '.GGBB.BBGG.',
        '.YYO...OYY',
        '..PP...PP..',
      ],
    },
    {
      name: 'Gugus Tirai Zamrud',
      goal: 'Bidik celah samping untuk memotong tirai gelembung raksasa di tengah.',
      shots: 27,
      dropEvery: 5,
      goldTarget: 5200,
      map: [
        'GG.......BB',
        'GGR.PP.RBB',
        '.RRYYYYYRR.',
        '.YYBBGGBBY',
        '..PPRRRPP..',
        '...GGYYB..',
      ],
    },
    {
      name: 'Teras Percik Berantai',
      goal: 'Rangkai ledakan tiga tingkat bom untuk menyapu seluruh teras kaca.',
      shots: 27,
      dropEvery: 5,
      goldTarget: 5400,
      map: [
        'RRGGBBYYPPR',
        'rOggbbOyyP',
        '.GGYYOOBBG.',
        '..PPrrggPP',
        '...RROOBB..',
      ],
    },
    {
      name: 'Jangkar Bintang Gantung',
      goal: 'Bebaskan 3 Bintang Inti dengan meruntuhkan gugus gantung raksasa.',
      shots: 28,
      dropEvery: 5,
      goldTarget: 5500,
      map: [
        '.BB..YY..PP',
        '.BB.GYYG.P',
        '.#G*RBB*G#.',
        '..RRP*PPRR',
        '...YYGGYY..',
      ],
    },
    {
      name: 'Silo Bom Ambar',
      goal: 'Pantulkan bidikan ke sisi dinding untuk menyalakan bom tersembunyi di atas.',
      shots: 28,
      dropEvery: 5,
      goldTarget: 5600,
      map: [
        'YY.OO.OO.YY',
        'yy#GG#GG#y',
        '.RRBBPPBBR.',
        '.RRO.PP.OR',
        '..GGYYYYGG.',
      ],
    },
    {
      name: 'Chandelier Kristal',
      goal: 'Runtuhkan tiga gugus kristal gantung dan cairkan lapisan esnya.',
      shots: 29,
      dropEvery: 5,
      goldTarget: 5800,
      map: [
        'RR..GGG..BB',
        'rr.gYYg.bb',
        'PP.YBBY.PP.',
        'PP.RggR.PP',
        '.Y..O.O..R.',
      ],
    },
    {
      name: 'Rantai Kuali Berapi',
      goal: 'Ledakkan bom berderet vertikal untuk membersihkan kawah batu.',
      shots: 29,
      dropEvery: 4,
      goldTarget: 6000,
      map: [
        'RRGGBOBGGRR',
        '#RGGYOYGG#',
        '.#BBPOPBB#.',
        '..YYrOrYY.',
        '...PPBBRR..',
      ],
    },
    {
      name: 'Jembatan Bintang Kembar',
      goal: 'Putuskan ujung jembatan agar empat Bintang Inti dan batu jatuh bersamaan.',
      shots: 30,
      dropEvery: 4,
      goldTarget: 6200,
      map: [
        'GG.......PP',
        'GG*RRRRR*P',
        '.##BBOBB##.',
        '.YY*GGG*YY',
        '..PPBBRRPP.',
      ],
    },
    {
      name: 'Menara Bom Alkimia',
      goal: 'Ujian Babak 3: Runtuhkan menara bom kembar dan bebaskan 4 Bintang Inti!',
      boss: true,
      shots: 33,
      dropEvery: 4,
      goldTarget: 6800,
      map: [
        'RR*O.GG.O*B',
        'rr#OGYYGO#',
        '.PPBB*BBPP.',
        '.pp#O*O#bb',
        '..YYGGRRYY.',
        '...PPBBGG.',
      ],
    },

    // ===== BABAK 4 (Lv 31–40): Benteng Es & Batu Strategis =====
    {
      name: 'Gerbang Granit Beku',
      goal: 'Bidik celah di antara dua gerbang batu untuk mencairkan ruang es.',
      shots: 28,
      dropEvery: 5,
      goldTarget: 5800,
      map: [
        'RRGG###BBRR',
        'rrgg#O#bbr',
        '.PPYYGGYYP.',
        '.pp#BBBB#p',
        '..RRPPYYGG.',
      ],
    },
    {
      name: 'Lorong Pantul Safir',
      goal: 'Gunakan pantulan dinding ganda untuk menyusup ke puncak menara es.',
      shots: 29,
      dropEvery: 5,
      goldTarget: 6000,
      map: [
        '...BBBBB...',
        '..bbOOOBb.',
        '.##RRGGRR#.',
        '.#YYPPPPY#',
        '..GGRRBBGG.',
      ],
    },
    {
      name: 'Kamar Gletser Berlapis',
      goal: 'Cairkan tiga lapis gelembung beku sambil menjaga jarak dari garis bahaya.',
      shots: 30,
      dropEvery: 5,
      goldTarget: 6200,
      map: [
        'rrggbbyyppr',
        'RRGGBBYYPP',
        '.rrOggbbOy.',
        '..PPYYGGRR',
        '...bbppyy..',
      ],
    },
    {
      name: 'Benteng Tiga Lengkung',
      goal: 'Putuskan tiga lengkung batu dengan menyasar ramuan di atas jangkarnya.',
      shots: 30,
      dropEvery: 4,
      goldTarget: 6300,
      map: [
        'RR.GG.BB.PP',
        'RR.GG.BB.P',
        '##O##.##O##',
        'yyPrrGbbRyy',
        '.YY.RR.BB..',
      ],
    },
    {
      name: 'Sangkar Batu Bintang',
      goal: 'Bebaskan 3 Bintang Inti yang terkunci di balik dinding batu dan es.',
      shots: 30,
      dropEvery: 4,
      goldTarget: 6400,
      map: [
        'PP*RR.GG*BB',
        'pp#rr.gg#b',
        '.#YYO*OYY#.',
        '..RRBBPPGG',
        '...YYPPRR..',
      ],
    },
    {
      name: 'Celah Kristal Kembar',
      goal: 'Susupkan tembakan ke celah tengah untuk meledakkan inti bom kristal.',
      shots: 30,
      dropEvery: 4,
      goldTarget: 6500,
      map: [
        'BBGG.O.GGBB',
        'bb#G.Y.G#b',
        '.#RRYYYRR#.',
        '.PP#BOB#PP',
        '..YYrrggYY.',
      ],
    },
    {
      name: 'Taman Es Berduri',
      goal: 'Runtuhkan duri-duri batu gantung dengan memutus baris beku di puncak.',
      shots: 31,
      dropEvery: 4,
      goldTarget: 6700,
      map: [
        'rr.GG.bb.YY',
        'RR#gg#BB#y',
        '.PP#O#PP#O.',
        '..YYRRBBGG',
        '...#P..#R..',
      ],
    },
    {
      name: 'Kubah Bintang Salju',
      goal: 'Bebaskan 4 Bintang Inti di bawah hujan tekanan langit-langit cepat.',
      shots: 31,
      dropEvery: 4,
      goldTarget: 6900,
      map: [
        'RR*GG*BB*PP',
        'rr#gg#bb#p',
        '.YYOYYYYOY.',
        '..RR*GGPPB',
        '...BBrrYY..',
      ],
    },
    {
      name: 'Menara Batu & Api',
      goal: 'Ledakkan dua tumpukan bom untuk menghancurkan benteng granit.',
      shots: 32,
      dropEvery: 4,
      goldTarget: 7100,
      map: [
        'PPGG#O#BBRR',
        'pp#G#O#B#r',
        '.RRYYBYYRR.',
        '.#gg#O#bb#',
        '..PPYYGGRR.',
      ],
    },
    {
      name: 'Kubah Kristal Gletser',
      goal: 'Ujian Babak 4: Bebaskan 4 Bintang Inti di balik pagar batu dan es berlapis!',
      boss: true,
      shots: 35,
      dropEvery: 4,
      goldTarget: 7600,
      map: [
        'PP*rr#gg*BB',
        'ppOrr*ggOb',
        '.#YYBBBBY#.',
        '.rr#G*G#bb',
        '..PPYYGGRR.',
        '...BBOOPP.',
      ],
    },

    // ===== BABAK 5 (Lv 41–50): Puncak Rumah Kaca & Uji Agung Alkimia =====
    {
      name: 'Gugus Langit Senja',
      goal: 'Picu Demam Alkimia lewat longsor gugus raksasa di langit rumah kaca.',
      shots: 30,
      dropEvery: 4,
      goldTarget: 7000,
      map: [
        'RR...PP...G',
        'RRY.PBBP.YG',
        '.YYGGRRGGY.',
        '.##BBPPBB#',
        '..RRYYYYRR.',
        '...PPGGPP.',
      ],
    },
    {
      name: 'Katedral Bom Kembar',
      goal: 'Nyalakan katedral bom untuk meruntuhkan pilar batu dan es sekaligus.',
      shots: 31,
      dropEvery: 4,
      goldTarget: 7200,
      map: [
        'GG.O.PP.O.B',
        'gg#O#pp#O#',
        '.RRYYBBYYR.',
        '.#rrOggObb',
        '..PPBBRRYY.',
      ],
    },
    {
      name: 'Jembatan Bintang Astral',
      goal: 'Putuskan jembatan gantung untuk membebaskan 4 Bintang Inti secara beruntun.',
      shots: 32,
      dropEvery: 4,
      goldTarget: 7400,
      map: [
        'PP.......RR',
        'PP*GG*BB*R',
        '.##YYOYY##.',
        '.ggRR*PPbb',
        '..BBGGYYPP.',
      ],
    },
    {
      name: 'Peti Alkimia Terkunci',
      goal: 'Tembus lapisan ganda batu dan es untuk membersihkan inti peti kaca.',
      shots: 32,
      dropEvery: 4,
      goldTarget: 7500,
      map: [
        'rr#BB#GG#pp',
        'RR#bbOgg#P',
        '.YYPPRRPPY.',
        '.#GG#O#BB#',
        '..rrYYbbPP.',
      ],
    },
    {
      name: 'Menara Lima Bintang',
      goal: 'Bebaskan 5 Bintang Inti dengan memanfaatkan Peluru Pelangi & bom.',
      shots: 33,
      dropEvery: 4,
      goldTarget: 7800,
      map: [
        'RR*GG*BB*YY',
        'rr#ggObb#y',
        '.PP*YYYY*P.',
        '.#RRGGBB#p',
        '..YYOORRGG.',
      ],
    },
    {
      name: 'Gua Kristal Gantung',
      goal: 'Runtuhkan empat stalaktit kristal raksasa sebelum langit-langit turun.',
      shots: 32,
      dropEvery: 4,
      goldTarget: 7900,
      map: [
        'GG.BB.PP.RR',
        'gg.bb.pp.r',
        'YY#RR#GG#BB',
        'yy.OO.OO.p',
        '.RR.PP.YY..',
      ],
    },
    {
      name: 'Aula Cermin Agung',
      goal: 'Pantulkan bidikan melintasi dua dinding batu untuk meledakkan kubah bintang.',
      shots: 33,
      dropEvery: 4,
      goldTarget: 8100,
      map: [
        '.PP*GGGG*BB',
        '.pp#gOOg#b',
        '.#RRYYYYR#.',
        '.rr#B**B#p',
        '..GGPPBBRR.',
      ],
    },
    {
      name: 'Tungku Surya Abadi',
      goal: 'Rangkai ledakan bom dan Demam Alkimia untuk menembus perisai es ganda.',
      shots: 34,
      dropEvery: 4,
      goldTarget: 8400,
      map: [
        'RR*O#PP#O*B',
        'rrgg#OO#bb',
        '.#YYGGGGY#.',
        '.pp#R*R#yy',
        '..BBPPYYRR.',
      ],
    },
    {
      name: 'Gerbang Puncak Kaca',
      goal: 'Bebaskan 5 Bintang Inti melewati benteng batu, es, dan menara bom.',
      shots: 35,
      dropEvery: 4,
      goldTarget: 8800,
      map: [
        'PP*RR*GG*BB',
        'pp#rrOgg#b',
        '.#YYB*BYY#.',
        '.rr#O*O#bb',
        '..GGPPYYRR.',
        '...BBGGPP.',
      ],
    },
    {
      name: 'Mahkota Alkimia Abadi',
      goal: 'Ujian Babak 5: Bebaskan seluruh 5 Bintang Inti dan kuasai Rumah Kaca Abadi!',
      boss: true,
      shots: 38,
      dropEvery: 4,
      goldTarget: 9600,
      map: [
        'PP*RR*GG*BB',
        'pp#rO*Or#b',
        '.YYBBOOBBY.',
        '.#rrG*Gbb#',
        '..PPYYGGRR.',
        '...BBOOPP.',
      ],
    },
  ];

  /* ---------- Mount Shell & Canvas ---------- */
  let shell;
  const DIFF_CHOICES = [
    { value: 'easy', label: 'Santai' },
    { value: 'normal', label: 'Normal' },
    { value: 'hard', label: 'Ahli' },
  ];

  shell = Supis.mount({
    id: 'gelembung-sihir',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'shots', label: 'Peluru', value: 24 },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Gelembung Sihir',
      text: 'Bidik ramuan sewarna, nyalakan Demam Alkimia 2×, dan runtuhkan gugus gelembung di 50 ruang alkimia.',
    },
    options: [
      { id: 'diff', label: 'Kesulitan', value: 'normal', choices: DIFF_CHOICES },
    ],
    campaign: LEVELS,
    onStart: startRound,
    onReady: prepareReady,
    onPause: () => { isAiming = false; },
    onResume: () => { isAiming = false; },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Gelembung Sihir');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  /* ---------- State Permainan ---------- */
  let grid = [];
  let levelIdx = 0;
  let diffKey = 'normal';
  let diff = DIFFS.normal;
  let score = 0;
  let shotsLeft = 24;
  let aimAngle = -Math.PI / 2;
  let isAiming = false;
  let pointerActive = false;
  let currentShot = null; // { color: 0..4 | 'rainbow' }
  let nextShot = null;
  let activeProj = null; // { x, y, vx, vy, color, trail }
  let ceilingY = CEIL_BASE;
  let ceilingVisualY = CEIL_BASE;
  let dropLimit = 0;
  let missCount = 0;
  let rainbowCharge = 0;
  let streak = 0;
  let feverActive = false;
  let feverShots = 0;
  let levelHasStars = false;
  let totalStars = 0;
  let freedStars = 0;
  let recoil = 0;
  let swapAnim = 0;
  let shake = 0;
  let simTime = 0;
  let pendingEndCheck = false;

  let particles = [];
  let fallingBubbles = [];
  let freedEffects = [];
  let popups = [];
  let ringWaves = [];
  let ambientMotes = [];

  // Inisialisasi kunang-kunang latar rumah kaca
  for (let i = 0; i < 24; i++) {
    ambientMotes.push({
      x: WALL_LEFT + ((i * 73) % (WALL_RIGHT - WALL_LEFT)),
      y: 60 + ((i * 97) % (DANGER_Y - 80)),
      r: 1.4 + (i % 3) * 0.9,
      phase: i * 1.13,
      speed: 0.4 + (i % 4) * 0.18,
      gold: i % 2 === 0,
    });
  }

  /* ---------- Helper Hex Grid ---------- */
  function isRowOdd(r) {
    return (r & 1) === 1;
  }

  function rowCols(r) {
    return isRowOdd(r) ? 10 : 11;
  }

  function cellX(r, c) {
    return WALL_LEFT + (isRowOdd(r) ? D : R) + c * D;
  }

  function cellY(r) {
    return ceilingY + R + r * ROW_H;
  }

  function cellDrawY(r) {
    return ceilingVisualY + R + r * ROW_H;
  }

  function makeEmptyGrid() {
    const g = [];
    for (let r = 0; r < MAX_ROWS; r++) {
      g.push(new Array(rowCols(r)).fill(null));
    }
    return g;
  }

  function inBounds(r, c) {
    return r >= 0 && r < MAX_ROWS && c >= 0 && c < rowCols(r);
  }

  function getNeighbors(r, c) {
    const odd = isRowOdd(r);
    const list = [
      [r, c - 1],
      [r, c + 1],
      [r - 1, odd ? c : c - 1],
      [r - 1, odd ? c + 1 : c],
      [r + 1, odd ? c : c - 1],
      [r + 1, odd ? c + 1 : c],
    ];
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const nr = list[i][0];
      const nc = list[i][1];
      if (inBounds(nr, nc)) out.push([nr, nc]);
    }
    return out;
  }

  function presentColors() {
    const set = new Set();
    for (let r = 0; r < MAX_ROWS; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        if (cell && cell.type === 'normal' && cell.color >= 0) {
          set.add(cell.color);
        }
      }
    }
    return Array.from(set);
  }

  function pickNextColor() {
    const colors = presentColors();
    if (colors.length === 0) return 0;
    return colors[Math.floor(Math.random() * colors.length)];
  }

  function refreshLoadedShots() {
    const colors = presentColors();
    if (colors.length === 0) return;
    if (currentShot && currentShot.color !== 'rainbow' && !colors.includes(currentShot.color)) {
      currentShot.color = colors[Math.floor(Math.random() * colors.length)];
    }
    if (nextShot && nextShot.color !== 'rainbow' && !colors.includes(nextShot.color)) {
      nextShot.color = colors[Math.floor(Math.random() * colors.length)];
    }
  }

  function getSkin() {
    if (Supis.skins && Supis.skins.data) {
      return Supis.skins.data('gelembung-sihir');
    }
    return null;
  }

  function syncHud() {
    shell.setHud('level', (levelIdx + 1) + '/' + LEVELS.length);
    shell.setHud('score', score);
    shell.setHud('shots', shotsLeft);
  }

  function addScore(basePoints, x, y, label) {
    const feverMult = feverActive ? 2 : 1;
    const pts = Math.max(0, Math.round(basePoints * diff.scoreMult * feverMult));
    score += pts;
    syncHud();
    if (x !== undefined && y !== undefined) {
      popups.push({
        x,
        y,
        vy: -42,
        text: label || (feverActive ? '+' + pts + ' (2×)' : '+' + pts),
        color: feverActive || pts >= 300 ? '#ffe47a' : '#a5f8ee',
        life: 0.95,
        maxLife: 0.95,
      });
    }
    return pts;
  }

  /* ---------- Muat Level ---------- */
  function loadLevel(idx, chosenDiff) {
    levelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    diffKey = DIFFS[chosenDiff] ? chosenDiff : 'normal';
    diff = DIFFS[diffKey];

    const lv = LEVELS[levelIdx];
    grid = makeEmptyGrid();
    totalStars = 0;
    freedStars = 0;

    for (let r = 0; r < lv.map.length && r < MAX_ROWS; r++) {
      const line = lv.map[r].replace(/\s+/g, '');
      const cols = rowCols(r);
      for (let c = 0; c < line.length && c < cols; c++) {
        const ch = line[c];
        if (ch === '.') continue;
        if (ch === '#') {
          grid[r][c] = { type: 'stone', color: -1, frozen: false, pulse: (r + c) * 0.4 };
        } else if (ch === 'O') {
          grid[r][c] = { type: 'bomb', color: -1, frozen: false, pulse: (r + c) * 0.5 };
        } else if (ch === '*') {
          grid[r][c] = { type: 'star', color: -1, frozen: false, pulse: (r + c) * 0.6 };
          totalStars++;
        } else {
          const upper = ch.toUpperCase();
          if (upper in COLOR_MAP) {
            grid[r][c] = {
              type: 'normal',
              color: COLOR_MAP[upper],
              frozen: ch !== upper,
              pulse: (r * 0.35 + c * 0.25),
            };
          }
        }
      }
    }

    levelHasStars = totalStars > 0;
    score = 0;
    shotsLeft = Math.max(diff.minShots, lv.shots + diff.shotDelta);
    ceilingY = CEIL_BASE;
    ceilingVisualY = CEIL_BASE;
    missCount = 0;
    if (lv.dropEvery > 0) {
      dropLimit = Math.max(2, lv.dropEvery + diff.dropOffset);
    } else {
      dropLimit = diffKey === 'hard' ? 6 : 0;
    }

    rainbowCharge = 0;
    streak = 0;
    feverActive = false;
    feverShots = 0;
    aimAngle = -Math.PI / 2;
    isAiming = false;
    pointerActive = false;
    activeProj = null;
    recoil = 0;
    swapAnim = 0;
    shake = 0;
    pendingEndCheck = false;

    particles = [];
    fallingBubbles = [];
    freedEffects = [];
    popups = [];
    ringWaves = [];

    currentShot = { color: pickNextColor() };
    nextShot = { color: pickNextColor() };
    syncHud();
  }

  function prepareReady() {
    const lv = (shell.level || 1) - 1;
    const d = (shell.options && shell.options.diff) || 'normal';
    loadLevel(lv, d);
  }

  function startRound(ev) {
    const lv = ((ev && ev.level) || shell.level || 1) - 1;
    const d = (ev && ev.options && ev.options.diff) || (shell.options && shell.options.diff) || 'normal';
    loadLevel(lv, d);
  }

  /* ---------- Efek Visual & Partikel ---------- */
  function spawnBurst(x, y, colorHex, count, special) {
    const skin = getSkin();
    const sparks = (skin && skin.sparkColors) || ['#6df2e2', '#ffd978', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + flair() * 0.5;
      const spd = 70 + flair() * 170;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 3 + flair() * 3.8,
        rot: flair() * TAU,
        vrot: (flair() - 0.5) * 9,
        color: i % 3 === 0 ? sparks[i % sparks.length] : (colorHex || sparks[0]),
        alpha: 1,
        age: 0,
        life: 0.45 + flair() * 0.35,
        kind: special && i % 2 === 0 ? 'special' : 'normal',
      });
    }
  }

  function spawnRing(x, y, maxR, color) {
    ringWaves.push({ x, y, r: 8, maxR, color, alpha: 0.9 });
  }

  /* ---------- Raycast Garis Bidik (Pantul Dinding) ---------- */
  function computeAimPath() {
    const pts = [{ x: CANNON_X, y: CANNON_Y }];
    let x = CANNON_X;
    let y = CANNON_Y;
    let vx = Math.cos(aimAngle);
    let vy = Math.sin(aimAngle);
    const step = 6;
    let dist = 0;
    let bounces = 0;
    const hitR2 = (R * 1.78) * (R * 1.78);
    let hit = false;

    while (dist < diff.aimMaxDist && !hit) {
      x += vx * step;
      y += vy * step;
      dist += step;

      if (x - R <= WALL_LEFT) {
        x = WALL_LEFT + R;
        vx = Math.abs(vx);
        pts.push({ x, y });
        bounces++;
        if (bounces > diff.aimBounces) break;
      } else if (x + R >= WALL_RIGHT) {
        x = WALL_RIGHT - R;
        vx = -Math.abs(vx);
        pts.push({ x, y });
        bounces++;
        if (bounces > diff.aimBounces) break;
      }

      if (y - R <= ceilingY) {
        y = ceilingY + R;
        pts.push({ x, y });
        hit = true;
        break;
      }

      // Cek tabrakan dengan sel terisi
      for (let r = 0; r < MAX_ROWS; r++) {
        const cy = cellY(r);
        if (Math.abs(cy - y) > D) continue;
        const row = grid[r];
        for (let c = 0; c < row.length; c++) {
          if (!row[c]) continue;
          const dx = x - cellX(r, c);
          const dy = y - cy;
          if (dx * dx + dy * dy <= hitR2) {
            pts.push({ x, y });
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
    }

    if (!hit) pts.push({ x, y });
    return { pts, hit };
  }

  /* ---------- Aksi Pemain: Tukar & Tembak ---------- */
  function swapShots() {
    if (shell.state !== 'playing' || activeProj || pendingEndCheck) return false;
    if (!currentShot || !nextShot) return false;
    const tmp = currentShot;
    currentShot = nextShot;
    nextShot = tmp;
    swapAnim = 1;
    Supis.sound.play('sihir-swap');
    return true;
  }

  function fireShot() {
    if (shell.state !== 'playing' || activeProj || pendingEndCheck || !currentShot || shotsLeft <= 0) return false;
    const shotColor = currentShot.color;
    shotsLeft--;
    currentShot = nextShot;
    nextShot = { color: pickNextColor() };
    recoil = 1;

    activeProj = {
      x: CANNON_X + Math.cos(aimAngle) * 28,
      y: CANNON_Y + Math.sin(aimAngle) * 28,
      vx: Math.cos(aimAngle) * SHOT_SPEED,
      vy: Math.sin(aimAngle) * SHOT_SPEED,
      color: shotColor,
      trail: [],
    };
    syncHud();
    Supis.sound.play('sihir-shoot');
    return true;
  }

  /* ---------- Penempelan & Resolusi Hex ---------- */
  function findSnapCell(px, py, hitRow, hitCol) {
    let candidates = [];

    if (hitRow >= 0 && hitCol >= 0) {
      const nb = getNeighbors(hitRow, hitCol);
      for (let i = 0; i < nb.length; i++) {
        const nr = nb[i][0];
        const nc = nb[i][1];
        if (!grid[nr][nc]) candidates.push([nr, nc]);
      }
    } else {
      // Menyentuh langit-langit -> baris 0
      const cols = rowCols(0);
      for (let c = 0; c < cols; c++) {
        if (!grid[0][c]) candidates.push([0, c]);
      }
    }

    if (candidates.length === 0) {
      // Fallback: cari semua sel kosong terdekat yang bertetangga dengan sel terisi atau baris 0
      for (let r = 0; r < MAX_ROWS; r++) {
        const cols = rowCols(r);
        for (let c = 0; c < cols; c++) {
          if (grid[r][c]) continue;
          if (r === 0 || getNeighbors(r, c).some(([nr, nc]) => grid[nr][nc])) {
            candidates.push([r, c]);
          }
        }
      }
    }

    let best = null;
    let bestD2 = Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const r = candidates[i][0];
      const c = candidates[i][1];
      const dx = px - cellX(r, c);
      const dy = py - cellY(r);
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = [r, c];
      }
    }
    return best;
  }

  function freeStarAt(r, c) {
    const cell = grid[r][c];
    if (!cell || cell.type !== 'star') return;
    const x = cellX(r, c);
    const y = cellDrawY(r);
    grid[r][c] = null;
    freedStars++;
    freedEffects.push({ x, y, vy: -95, rot: 0, alpha: 1, life: 1.1 });
    spawnBurst(x, y, '#ffe47a', 14, true);
    spawnRing(x, y, 48, '#ffd978');
    addScore(450, x, y, 'BINTANG +450');
    Supis.sound.play('sihir-rainbow');
  }

  function triggerBombs(startBombs) {
    const destroyed = new Set();
    const queue = [];
    for (let i = 0; i < startBombs.length; i++) {
      queue.push(startBombs[i]);
    }
    const explodedBombs = new Set();
    let count = 0;

    while (queue.length > 0) {
      const [br, bc] = queue.shift();
      const bKey = br + ',' + bc;
      if (explodedBombs.has(bKey)) continue;
      explodedBombs.add(bKey);

      const bx = cellX(br, bc);
      const by = cellDrawY(br);
      spawnBurst(bx, by, '#ff7a3d', 22, true);
      spawnRing(bx, by, 92, '#ff8d4d');
      shake = Math.max(shake, 8);
      Supis.sound.play('sihir-bomb');

      // BFS jarak hex <= 2 dari (br, bc)
      const visited = new Set([bKey]);
      const bfs = [[br, bc, 0]];
      while (bfs.length > 0) {
        const [cr, cc, dist] = bfs.shift();
        const k = cr + ',' + cc;
        const cell = grid[cr][cc];
        if (cell) {
          if (cell.type === 'bomb' && !explodedBombs.has(k)) {
            queue.push([cr, cc]);
          }
          if (!destroyed.has(k)) {
            destroyed.add(k);
            if (cell.type === 'star') {
              freeStarAt(cr, cc);
            } else {
              const cx = cellX(cr, cc);
              const cy = cellDrawY(cr);
              const colHex = cell.type === 'normal' ? COLORS[cell.color].fill : '#ffa65c';
              grid[cr][cc] = null;
              spawnBurst(cx, cy, colHex, 7, false);
              count++;
            }
          }
        }
        if (dist < 2) {
          const nb = getNeighbors(cr, cc);
          for (let j = 0; j < nb.length; j++) {
            const nk = nb[j][0] + ',' + nb[j][1];
            if (!visited.has(nk)) {
              visited.add(nk);
              bfs.push([nb[j][0], nb[j][1], dist + 1]);
            }
          }
        }
      }
    }

    if (count > 0) {
      addScore(count * 80, CANNON_X, 260, 'BOM +' + Math.round(count * 80 * diff.scoreMult));
    }
    return count > 0;
  }

  function collectSameColorCluster(startR, startC, targetColor) {
    const visited = new Set([startR + ',' + startC]);
    const queue = [[startR, startC]];
    const cluster = [];

    while (queue.length > 0) {
      const [r, c] = queue.shift();
      cluster.push([r, c]);
      const nb = getNeighbors(r, c);
      for (let i = 0; i < nb.length; i++) {
        const nr = nb[i][0];
        const nc = nb[i][1];
        const k = nr + ',' + nc;
        if (visited.has(k)) continue;
        const cell = grid[nr][nc];
        if (!cell) continue;
        if ((cell.type === 'normal' && cell.color === targetColor) || cell.type === 'rainbow') {
          visited.add(k);
          queue.push([nr, nc]);
        }
      }
    }
    return cluster;
  }

  function dropDisconnected() {
    const anchored = new Set();
    const queue = [];

    const topCols = rowCols(0);
    for (let c = 0; c < topCols; c++) {
      if (grid[0][c]) {
        anchored.add('0,' + c);
        queue.push([0, c]);
      }
    }

    while (queue.length > 0) {
      const [r, c] = queue.shift();
      const nb = getNeighbors(r, c);
      for (let i = 0; i < nb.length; i++) {
        const nr = nb[i][0];
        const nc = nb[i][1];
        const k = nr + ',' + nc;
        if (!anchored.has(k) && grid[nr][nc]) {
          anchored.add(k);
          queue.push([nr, nc]);
        }
      }
    }

    const detached = [];
    for (let r = 0; r < MAX_ROWS; r++) {
      const cols = rowCols(r);
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell && !anchored.has(r + ',' + c)) {
          detached.push([r, c, cell]);
        }
      }
    }

    if (detached.length === 0) return 0;

    let dropIdx = 0;
    for (let i = 0; i < detached.length; i++) {
      const [r, c, cell] = detached[i];
      if (cell.type === 'star') {
        freeStarAt(r, c);
      } else {
        const x = cellX(r, c);
        const y = cellDrawY(r);
        grid[r][c] = null;
        dropIdx++;
        const pts = 90 + dropIdx * 20;
        fallingBubbles.push({
          x,
          y,
          vx: (x - CANNON_X) * 0.28 + (flair() - 0.5) * 90,
          vy: -120 - flair() * 85,
          cell,
          pts,
          order: dropIdx,
          bounced: false,
        });
      }
    }

    if (dropIdx >= 3) {
      popups.push({
        x: CANNON_X,
        y: 300,
        vy: -36,
        text: 'LONGSOR ×' + dropIdx + '!',
        color: '#ffd978',
        life: 1.15,
        maxLife: 1.15,
      });
    }
    return detached.length;
  }

  function landProjectile(px, py, hitRow, hitCol) {
    const proj = activeProj;
    activeProj = null;

    const snap = findSnapCell(px, py, hitRow, hitCol);
    if (!snap) {
      checkRoundEnd();
      return;
    }

    const [sr, sc] = snap;
    const isRainbow = proj.color === 'rainbow';
    grid[sr][sc] = {
      type: isRainbow ? 'rainbow' : 'normal',
      color: isRainbow ? -1 : proj.color,
      frozen: false,
      pulse: 0,
    };

    const sx = cellX(sr, sc);
    const sy = cellDrawY(sr);
    let didPop = false;
    let meltedAny = false;

    // 1. Cek apakah menyentuh Gelembung Bom atau Bintang Inti secara langsung
    const adjBombs = [];
    const adjStars = [];
    const snapNeighbors = getNeighbors(sr, sc);
    for (let i = 0; i < snapNeighbors.length; i++) {
      const [nr, nc] = snapNeighbors[i];
      if (!grid[nr][nc]) continue;
      if (grid[nr][nc].type === 'bomb') adjBombs.push([nr, nc]);
      else if (grid[nr][nc].type === 'star') adjStars.push([nr, nc]);
    }

    if (adjStars.length > 0) {
      for (let i = 0; i < adjStars.length; i++) {
        freeStarAt(adjStars[i][0], adjStars[i][1]);
      }
      didPop = true;
    }

    if (adjBombs.length > 0) {
      grid[sr][sc] = null;
      triggerBombs(adjBombs);
      didPop = true;
    } else if (isRainbow) {
      // Peluru Pelangi cocok dengan semua warna yang disentuhnya + bebaskan bintang tetangga
      const touchedColors = new Set();
      for (let i = 0; i < snapNeighbors.length; i++) {
        const [nr, nc] = snapNeighbors[i];
        const nbCell = grid[nr][nc];
        if (!nbCell) continue;
        if (nbCell.type === 'star') {
          freeStarAt(nr, nc);
          didPop = true;
        } else if (nbCell.type === 'normal') {
          touchedColors.add(nbCell.color);
        }
      }

      if (touchedColors.size > 0) {
        const toClear = new Map();
        toClear.set(sr + ',' + sc, [sr, sc]);
        for (const col of touchedColors) {
          const cluster = collectSameColorCluster(sr, sc, col);
          for (let i = 0; i < cluster.length; i++) {
            toClear.set(cluster[i][0] + ',' + cluster[i][1], cluster[i]);
          }
        }
        let popped = 0;
        const poppedCoords = [];
        for (const [r, c] of toClear.values()) {
          const cell = grid[r][c];
          if (!cell) continue;
          const bx = cellX(r, c);
          const by = cellDrawY(r);
          if (cell.frozen) {
            cell.frozen = false;
            meltedAny = true;
            spawnBurst(bx, by, '#a8efff', 8, false);
            addScore(40, bx, by);
          } else {
            const colHex = cell.type === 'normal' ? COLORS[cell.color].fill : '#ffe47a';
            grid[r][c] = null;
            spawnBurst(bx, by, colHex, 10, true);
            poppedCoords.push([r, c]);
            popped++;
          }
        }
        if (popped > 0) {
          didPop = true;
          spawnRing(sx, sy, 66, '#ffe899');
          addScore(popped * (55 + streak * 15), sx, sy);
          Supis.sound.play('sihir-pop', 1.15);
          // Bebaskan bintang / cairkan es di sebelah yang meletup
          processPopNeighbors(poppedCoords);
        }
      } else if (didPop) {
        grid[sr][sc] = null;
      } else {
        Supis.sound.play('sihir-stick');
      }
    } else {
      // Peluru warna biasa
      const cluster = collectSameColorCluster(sr, sc, proj.color);
      if (cluster.length >= 3) {
        didPop = true;
        let popped = 0;
        const poppedCoords = [];
        for (let i = 0; i < cluster.length; i++) {
          const [r, c] = cluster[i];
          const cell = grid[r][c];
          if (!cell) continue;
          const bx = cellX(r, c);
          const by = cellDrawY(r);
          if (cell.frozen) {
            cell.frozen = false;
            meltedAny = true;
            spawnBurst(bx, by, '#b8f3ff', 9, false);
            addScore(40, bx, by, 'CAIR +40');
          } else {
            const colHex = cell.type === 'normal' ? COLORS[cell.color].fill : '#ffe47a';
            grid[r][c] = null;
            spawnBurst(bx, by, colHex, 9, cluster.length >= 5);
            poppedCoords.push([r, c]);
            popped++;
          }
        }
        if (popped > 0) {
          const pitch = Math.min(1.5, 1 + streak * 0.08);
          Supis.sound.play('sihir-pop', pitch);
          spawnRing(sx, sy, 52, COLORS[proj.color].light);
          addScore(popped * (50 + streak * 15), sx, sy);
          processPopNeighbors(poppedCoords);
        }
      } else {
        // Jika tidak 3+, sentuhan langsung peluru warna sama tetap mencairkan tetangga beku
        for (let i = 0; i < snapNeighbors.length; i++) {
          const [nr, nc] = snapNeighbors[i];
          const nbCell = grid[nr][nc];
          if (nbCell && nbCell.frozen && nbCell.color === proj.color) {
            nbCell.frozen = false;
            meltedAny = true;
            const bx = cellX(nr, nc);
            const by = cellDrawY(nr);
            spawnBurst(bx, by, '#b8f3ff', 8, false);
            addScore(40, bx, by, 'CAIR +40');
          }
        }
        Supis.sound.play(meltedAny ? 'sihir-bounce' : 'sihir-stick');
      }
    }

    // 2. Longsor Gugus (Avalanche)
    const dropped = dropDisconnected();
    if (dropped > 0) didPop = true;

    // 3. Kombo, Demam Alkimia (Elixir Fever), Peluru Pelangi, & Tekanan Langit-Langit
    if (didPop) {
      streak++;
      missCount = 0;

      // Aktifkan atau perpanjang Demam Alkimia saat tembakan beruntun >= 3 atau longsor gugus >= 3!
      const triggeredFeverNow = !feverActive && (streak >= 3 || dropped >= 3);
      if (triggeredFeverNow) {
        feverActive = true;
        feverShots = 4;
        Supis.sound.play('sihir-fever');
        shake = Math.max(shake, 6);
        spawnRing(CANNON_X, CANNON_Y, 84, '#ffe47a');
        spawnBurst(CANNON_X, CANNON_Y - 12, '#6df2e2', 14, true);
        popups.push({
          x: CANNON_X,
          y: CANNON_Y - 82,
          vy: -36,
          text: 'DEMAM ALKIMIA 2×!',
          color: '#ffe47a',
          life: 1.45,
          maxLife: 1.45,
        });
      } else if (feverActive) {
        if (dropped >= 3 || streak >= 4) {
          feverShots = 4;
        } else {
          feverShots--;
          if (feverShots <= 0) feverActive = false;
        }
      }

      // Selama Demam Alkimia atau longsor >= 3, pengisian Peluru Pelangi 2× lebih cepat!
      const chargeGain = feverActive || dropped >= 3 ? 2 : 1;
      rainbowCharge += chargeGain + (triggeredFeverNow ? 1 : 0);
      if (rainbowCharge >= RAINBOW_NEED) {
        rainbowCharge = Math.max(0, rainbowCharge - RAINBOW_NEED);
        if (currentShot && currentShot.color !== 'rainbow') {
          currentShot.color = 'rainbow';
        } else if (nextShot) {
          nextShot.color = 'rainbow';
        }
        Supis.sound.play('sihir-rainbow');
        popups.push({
          x: CANNON_X,
          y: CANNON_Y - 58,
          vy: -34,
          text: 'PELURU PELANGI!',
          color: '#ffe899',
          life: 1.25,
          maxLife: 1.25,
        });
      }
    } else {
      streak = 0;
      if (feverActive) {
        feverShots--;
        if (feverShots <= 0) feverActive = false;
      }
      if (dropLimit > 0 && !meltedAny) {
        missCount++;
        if (missCount >= dropLimit) {
          missCount = 0;
          ceilingY += ROW_H;
          shake = Math.max(shake, 5);
          Supis.sound.play('sihir-stick', 0.72);
          popups.push({
            x: CANNON_X,
            y: ceilingY + 26,
            vy: -20,
            text: 'LANGIT-LANGIT TURUN!',
            color: '#ff9eb0',
            life: 1.0,
            maxLife: 1.0,
          });
        }
      }
    }

    refreshLoadedShots();
    if (fallingBubbles.length > 0 && isBoardCleared()) {
      pendingEndCheck = true;
    } else {
      checkRoundEnd();
    }
  }

  function processPopNeighbors(poppedCoords) {
    const secondaryBombs = [];
    const seen = new Set();
    for (let i = 0; i < poppedCoords.length; i++) {
      const nb = getNeighbors(poppedCoords[i][0], poppedCoords[i][1]);
      for (let j = 0; j < nb.length; j++) {
        const [nr, nc] = nb[j];
        const k = nr + ',' + nc;
        if (seen.has(k)) continue;
        seen.add(k);
        const cell = grid[nr][nc];
        if (!cell) continue;
        if (cell.type === 'star') {
          freeStarAt(nr, nc);
        } else if (cell.type === 'bomb') {
          secondaryBombs.push([nr, nc]);
        } else if (cell.frozen) {
          cell.frozen = false;
          const bx = cellX(nr, nc);
          const by = cellDrawY(nr);
          spawnBurst(bx, by, '#b8f3ff', 7, false);
          addScore(40, bx, by);
        }
      }
    }
    if (secondaryBombs.length > 0) {
      triggerBombs(secondaryBombs);
    }
  }

  /* ---------- Kondisi Menang / Kalah ---------- */
  function isBoardCleared() {
    let remainingStars = 0;
    let remainingClearable = 0;
    for (let r = 0; r < MAX_ROWS; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        if (!cell) continue;
        if (cell.type === 'star') remainingStars++;
        if (cell.type !== 'stone') remainingClearable++;
      }
    }
    return (levelHasStars && remainingStars === 0) || remainingClearable === 0;
  }

  function checkRoundEnd() {
    if (shell.state !== 'playing') return;

    let remainingStars = 0;
    let remainingClearable = 0;
    let reachedDanger = false;

    for (let r = 0; r < MAX_ROWS; r++) {
      const row = grid[r];
      const yBot = cellY(r) + R;
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        if (!cell) continue;
        if (yBot >= DANGER_Y) reachedDanger = true;
        if (cell.type === 'star') remainingStars++;
        if (cell.type !== 'stone') remainingClearable++;
      }
    }

    const won = (levelHasStars && remainingStars === 0) || remainingClearable === 0;
    if (won) {
      // Runtuhkan semua gelembung batu tersisa + selesaikan poin falling bubbles
      for (let i = 0; i < fallingBubbles.length; i++) {
        score += Math.round(fallingBubbles[i].pts * diff.scoreMult);
      }
      fallingBubbles = [];
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < rowCols(r); c++) {
          if (grid[r][c]) {
            const x = cellX(r, c);
            const y = cellDrawY(r);
            grid[r][c] = null;
            spawnBurst(x, y, '#ffd978', 6, true);
          }
        }
      }

      const shotBonus = Math.round(shotsLeft * 120 * diff.scoreMult);
      score = Math.max(0, Math.round(score + shotBonus));
      syncHud();

      const lv = LEVELS[levelIdx];
      let stars = 1;
      if (shotsLeft >= 8 || score >= lv.goldTarget) stars = 3;
      else if (shotsLeft >= 4) stars = 2;

      shell.finish({
        result: 'win',
        title: 'Ruang Tuntas!',
        message: lv.name + ' dibersihkan dengan sisa ' + shotsLeft + ' peluru (bonus +' + shotBonus + ').',
        score,
        stars,
      });
      return;
    }

    if (reachedDanger) {
      shell.finish({
        result: 'lose',
        title: 'Garis Bahaya Terlampaui',
        message: 'Gugus gelembung menyentuh batas bawah kuali. Coba bidik gantungan atas lebih cepat!',
        score: Math.max(0, Math.round(score)),
        stars: 0,
      });
      return;
    }

    if (shotsLeft <= 0 && !activeProj) {
      shell.finish({
        result: 'lose',
        title: 'Ramuan Habis',
        message: 'Peluru ramuan telah habis sebelum ' + LEVELS[levelIdx].name + ' tuntas.',
        score: Math.max(0, Math.round(score)),
        stars: 0,
      });
    }
  }

  /* ---------- Kontrol Mouse, Sentuh, & Keyboard ---------- */
  function pointAimAt(pt) {
    const dx = pt.x - CANNON_X;
    const dy = pt.y - CANNON_Y;
    if (dy > -16) {
      aimAngle = dx < 0 ? MIN_ANGLE : MAX_ANGLE;
      return;
    }
    const raw = Math.atan2(dy, dx);
    aimAngle = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, raw));
  }

  function isSwapHit(pt) {
    const dx1 = pt.x - SWAP_X;
    const dy1 = pt.y - SWAP_Y;
    if (dx1 * dx1 + dy1 * dy1 <= SWAP_HIT_R * SWAP_HIT_R) return true;
    // Ketuk langsung pada badan kuali juga menukar ramuan
    const dx2 = pt.x - CANNON_X;
    const dy2 = pt.y - CANNON_Y;
    return dx2 * dx2 + dy2 * dy2 <= 36 * 36;
  }

  canvas.addEventListener('contextmenu', (e) => {
    if (e && e.preventDefault) e.preventDefault();
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (shell.state !== 'playing') return;
    if (e.button === 2) {
      swapShots();
      return;
    }
    const pt = view.toLogical(e);
    if (isSwapHit(pt)) {
      swapShots();
      return;
    }
    pointerActive = true;
    isAiming = true;
    pointAimAt(pt);
    if (canvas.setPointerCapture && e.pointerId !== undefined) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* abaikan */ }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (shell.state !== 'playing') return;
    const pt = view.toLogical(e);
    if (pointerActive || e.pointerType === 'mouse') {
      if (!isSwapHit(pt)) pointAimAt(pt);
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!pointerActive) return;
    pointerActive = false;
    isAiming = false;
    if (shell.state !== 'playing') return;
    const pt = view.toLogical(e);
    if (isSwapHit(pt)) return;
    pointAimAt(pt);
    fireShot();
  });

  canvas.addEventListener('pointercancel', () => {
    pointerActive = false;
    isAiming = false;
  });

  shell.onKey((code, e) => {
    if (shell.state !== 'playing') return false;
    if (code === 'Space' || code === 'ArrowUp' || code === 'Enter') {
      if (!e || !e.repeat) fireShot();
      return true;
    } else if (code === 'KeyX') {
      if (!e || !e.repeat) swapShots();
      return true;
    } else if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowDown' || code === 'KeyA' || code === 'KeyD') {
      return true;
    }
    return false;
  });

  /* ---------- Update Loop (60 Hz) ---------- */
  function update(dt) {
    simTime += dt;
    if (recoil > 0) recoil = Math.max(0, recoil - dt * 5.2);
    if (swapAnim > 0) swapAnim = Math.max(0, swapAnim - dt * 4.5);
    if (shake > 0) shake = Math.max(0, shake - dt * 24);
    ceilingVisualY += (ceilingY - ceilingVisualY) * Math.min(1, dt * 12);

    // Update partikel & efek
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.rot += p.vrot * dt;
      p.alpha = Math.max(0, 1 - p.age / p.life);
      if (p.age >= p.life) particles.splice(i, 1);
    }

    for (let i = ringWaves.length - 1; i >= 0; i--) {
      const rw = ringWaves[i];
      rw.r += (rw.maxR - rw.r) * Math.min(1, dt * 10) + dt * 45;
      rw.alpha -= dt * 2.4;
      if (rw.alpha <= 0) ringWaves.splice(i, 1);
    }

    for (let i = freedEffects.length - 1; i >= 0; i--) {
      const fe = freedEffects[i];
      fe.y += fe.vy * dt;
      fe.rot += dt * 4.5;
      fe.life -= dt;
      fe.alpha = Math.max(0, fe.life / 1.1);
      if (fe.life <= 0) freedEffects.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y += pop.vy * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    // Longsor gugus jatuh ke kuali bawah
    for (let i = fallingBubbles.length - 1; i >= 0; i--) {
      const fb = fallingBubbles[i];
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      fb.vy += 760 * dt;
      if (fb.x - R < WALL_LEFT) {
        fb.x = WALL_LEFT + R;
        fb.vx = Math.abs(fb.vx) * 0.7;
      } else if (fb.x + R > WALL_RIGHT) {
        fb.x = WALL_RIGHT - R;
        fb.vx = -Math.abs(fb.vx) * 0.7;
      }
      if (fb.y >= CANNON_Y - 12) {
        const colHex = fb.cell.type === 'normal' ? COLORS[fb.cell.color].fill : '#cbd5e1';
        spawnBurst(fb.x, CANNON_Y - 14, colHex, 7, fb.order >= 3);
        addScore(fb.pts, fb.x, CANNON_Y - 32);
        const pitch = Math.min(1.85, 0.95 + fb.order * 0.09);
        Supis.sound.play('sihir-drop', pitch);
        fallingBubbles.splice(i, 1);
      }
    }

    if (pendingEndCheck && fallingBubbles.length === 0) {
      pendingEndCheck = false;
      checkRoundEnd();
    }

    if (shell.state !== 'playing') return;

    // Putar bidikan dengan Keyboard (tahan Shift untuk halus)
    const keys = shell.keys;
    if (keys) {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      if (left !== right) {
        const fine = keys.has('ShiftLeft') || keys.has('ShiftRight');
        const speed = fine ? 0.58 : 1.75;
        aimAngle += (right ? 1 : -1) * speed * dt;
        aimAngle = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, aimAngle));
      }
    }

    // Gerakan peluru dengan sub-stepping agar tak tembus dinding/gelembung
    if (activeProj) {
      const totalDist = SHOT_SPEED * dt;
      const steps = Math.max(1, Math.ceil(totalDist / 7));
      const subDt = dt / steps;
      const hitR2 = (R * 1.78) * (R * 1.78);

      for (let s = 0; s < steps && activeProj; s++) {
        activeProj.x += activeProj.vx * subDt;
        activeProj.y += activeProj.vy * subDt;

        // Pantulan dinding kiri & kanan
        if (activeProj.x - R <= WALL_LEFT) {
          activeProj.x = WALL_LEFT + R;
          activeProj.vx = Math.abs(activeProj.vx);
          Supis.sound.play('sihir-bounce');
          spawnBurst(WALL_LEFT + 4, activeProj.y, '#9beeff', 5, false);
        } else if (activeProj.x + R >= WALL_RIGHT) {
          activeProj.x = WALL_RIGHT - R;
          activeProj.vx = -Math.abs(activeProj.vx);
          Supis.sound.play('sihir-bounce');
          spawnBurst(WALL_RIGHT - 4, activeProj.y, '#9beeff', 5, false);
        }

        // Jejak peluru
        if (s === steps - 1) {
          activeProj.trail.push({ x: activeProj.x, y: activeProj.y });
          if (activeProj.trail.length > 10) activeProj.trail.shift();
        }

        // Tabrakan langit-langit
        if (activeProj.y - R <= ceilingY) {
          activeProj.y = ceilingY + R;
          landProjectile(activeProj.x, activeProj.y, -1, -1);
          break;
        }

        // Tabrakan dengan gelembung di grid
        let hitR = -1;
        let hitC = -1;
        let bestD2 = hitR2;
        for (let r = 0; r < MAX_ROWS; r++) {
          const cy = cellY(r);
          if (Math.abs(cy - activeProj.y) > D) continue;
          const row = grid[r];
          for (let c = 0; c < row.length; c++) {
            if (!row[c]) continue;
            const dx = activeProj.x - cellX(r, c);
            const dy = activeProj.y - cy;
            const d2 = dx * dx + dy * dy;
            if (d2 <= bestD2) {
              bestD2 = d2;
              hitR = r;
              hitC = c;
            }
          }
        }

        if (hitR >= 0) {
          landProjectile(activeProj.x, activeProj.y, hitR, hitC);
          break;
        }
      }
    }
  }

  /* ---------- Render Rumah Kaca Alkimia & Gelembung ---------- */
  function drawBackground(t) {
    // Gradien langit senja biru-teal
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0f2232');
    bg.addColorStop(0.45, '#19374d');
    bg.addColorStop(0.82, '#132c3f');
    bg.addColorStop(1, '#0b1b28');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Cahaya bulan di atas tengah rumah kaca
    const moonGrad = ctx.createRadialGradient(W * 0.72, 118, 10, W * 0.72, 118, 175);
    moonGrad.addColorStop(0, 'rgba(220, 248, 255, 0.24)');
    moonGrad.addColorStop(0.45, 'rgba(110, 210, 224, 0.08)');
    moonGrad.addColorStop(1, 'rgba(16, 35, 51, 0)');
    ctx.fillStyle = moonGrad;
    ctx.fillRect(0, 0, W, 340);

    ctx.beginPath();
    ctx.arc(W * 0.72, 118, 34, 0, TAU);
    ctx.fillStyle = 'rgba(232, 249, 255, 0.16)';
    ctx.fill();

    // Jendela lengkung rumah kaca gotik
    ctx.save();
    ctx.strokeStyle = 'rgba(122, 198, 214, 0.13)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const archX = 95 + i * 145;
      ctx.beginPath();
      ctx.arc(archX, 170, 68, Math.PI, TAU);
      ctx.lineTo(archX + 68, DANGER_Y);
      ctx.moveTo(archX - 68, 170);
      ctx.lineTo(archX - 68, DANGER_Y);
      ctx.stroke();
    }
    // Palang jendela horizontal
    for (let y = 170; y <= 460; y += 96) {
      ctx.beginPath();
      ctx.moveTo(WALL_LEFT, y);
      ctx.lineTo(WALL_RIGHT, y);
      ctx.stroke();
    }
    ctx.restore();

    // Siluet daun pakis di sisi kiri dan kanan
    ctx.save();
    ctx.fillStyle = 'rgba(9, 24, 34, 0.48)';
    for (const side of [-1, 1]) {
      const baseX = side < 0 ? WALL_LEFT : WALL_RIGHT;
      for (let f = 0; f < 5; f++) {
        const fy = 150 + f * 78;
        const sway = Supis.reducedMotion ? 0 : Math.sin(t * 1.1 + f * 0.9) * 3;
        ctx.beginPath();
        ctx.moveTo(baseX, fy);
        ctx.quadraticCurveTo(baseX - side * 26, fy - 18 + sway, baseX - side * 46, fy - 6 + sway);
        ctx.quadraticCurveTo(baseX - side * 24, fy + 10 + sway, baseX, fy + 14);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Debu alkimia bercahaya lembut
    for (let i = 0; i < ambientMotes.length; i++) {
      const m = ambientMotes[i];
      const phase = t * m.speed + m.phase;
      const mx = m.x + Math.sin(phase) * 8;
      const my = m.y + Math.cos(phase * 0.8) * 6;
      const a = 0.18 + (Math.sin(phase * 1.7) + 1) * 0.16;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, TAU);
      ctx.fillStyle = m.gold ? ('rgba(243, 198, 105, ' + a.toFixed(2) + ')') : ('rgba(109, 242, 226, ' + a.toFixed(2) + ')');
      ctx.fill();
    }

    // Dinding kaca kiri & kanan dengan bingkai kuningan tipis
    ctx.fillStyle = 'rgba(7, 17, 26, 0.56)';
    ctx.fillRect(0, 0, WALL_LEFT, H);
    ctx.fillRect(WALL_RIGHT, 0, W - WALL_RIGHT, H);

    ctx.strokeStyle = 'rgba(232, 185, 90, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WALL_LEFT, 0);
    ctx.lineTo(WALL_LEFT, H);
    ctx.moveTo(WALL_RIGHT, 0);
    ctx.lineTo(WALL_RIGHT, H);
    ctx.stroke();

    // Panel meja alkimia di bawah garis bahaya
    const deskGrad = ctx.createLinearGradient(0, DANGER_Y, 0, H);
    deskGrad.addColorStop(0, 'rgba(12, 28, 42, 0.65)');
    deskGrad.addColorStop(1, 'rgba(7, 17, 26, 0.96)');
    ctx.fillStyle = deskGrad;
    ctx.fillRect(WALL_LEFT, DANGER_Y, WALL_RIGHT - WALL_LEFT, H - DANGER_Y);
  }

  function drawCeiling(t) {
    const y = ceilingVisualY;
    // Badan langit-langit kuningan-teal
    const cGrad = ctx.createLinearGradient(0, 0, 0, y);
    cGrad.addColorStop(0, '#0a1926');
    cGrad.addColorStop(0.75, '#19364a');
    cGrad.addColorStop(1, '#3a5d6e');
    ctx.fillStyle = cGrad;
    ctx.fillRect(WALL_LEFT, 0, WALL_RIGHT - WALL_LEFT, y);

    // Balok kuningan bawah langit-langit
    ctx.fillStyle = '#c89742';
    ctx.fillRect(WALL_LEFT, y - 6, WALL_RIGHT - WALL_LEFT, 6);
    ctx.fillStyle = '#ffe6a3';
    ctx.fillRect(WALL_LEFT, y - 6, WALL_RIGHT - WALL_LEFT, 2);

    // Baris atas: nama ruang & info tekanan langit-langit / bintang / babak boss
    const lv = LEVELS[levelIdx];
    const babak = Math.floor(levelIdx / 10) + 1;
    ctx.font = '700 12px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = lv.boss ? '#ffe082' : '#e8f5f6';
    const prefix = lv.boss ? '★ BOSS B' + babak + ' • ' : 'B' + babak + ' • ';
    ctx.fillText(prefix + lv.name, WALL_LEFT + 10, Math.max(15, y - 19));

    if (levelHasStars) {
      const left = Math.max(0, totalStars - freedStars);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe082';
      ctx.fillText('Bintang: ' + freedStars + '/' + totalStars + (left === 0 ? ' ✓' : ''), W / 2, Math.max(15, y - 19));
    }

    if (dropLimit > 0) {
      const rem = dropLimit - missCount;
      const warn = rem <= 1;
      const blink = warn ? 0.55 + Math.sin(t * 10) * 0.45 : 1;
      ctx.save();
      ctx.globalAlpha = blink;
      ctx.textAlign = 'right';
      ctx.fillStyle = warn ? '#ff7c94' : '#9ed9e3';
      ctx.fillText('Turun: ' + rem, WALL_RIGHT - 10, Math.max(15, y - 19));
      ctx.restore();
    }
  }

  function drawDangerLine(t) {
    let closest = 0;
    for (let r = 0; r < MAX_ROWS; r++) {
      const row = grid[r];
      for (let c = 0; c < row.length; c++) {
        if (row[c]) {
          const yBot = cellDrawY(r) + R;
          if (yBot > closest) closest = yBot;
        }
      }
    }
    const near = closest > DANGER_Y - ROW_H * 2.2;
    const pulse = near ? 0.5 + Math.sin(t * 8) * 0.45 : 0.45;
    ctx.save();
    ctx.strokeStyle = near ? ('rgba(255, 92, 122, ' + pulse.toFixed(2) + ')') : 'rgba(243, 198, 105, 0.42)';
    ctx.lineWidth = near ? 2.4 : 1.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(WALL_LEFT + 4, DANGER_Y);
    ctx.lineTo(WALL_RIGHT - 4, DANGER_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawColorSymbol(x, y, r, symbol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.strokeStyle = 'rgba(10, 24, 36, 0.32)';
    ctx.lineWidth = 1;
    const s = r * 0.4;

    if (symbol === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.15);
      ctx.lineTo(s * 0.9, 0);
      ctx.lineTo(0, s * 1.15);
      ctx.lineTo(-s * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (symbol === 'leaf') {
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.1);
      ctx.quadraticCurveTo(s * 1.1, -s * 0.15, 0, s * 1.1);
      ctx.quadraticCurveTo(-s * 1.1, -s * 0.15, 0, -s * 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (symbol === 'drop') {
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.2);
      ctx.quadraticCurveTo(s * 1.05, s * 0.15, 0, s * 1.05);
      ctx.quadraticCurveTo(-s * 1.05, s * 0.15, 0, -s * 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (symbol === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const rr = i % 2 === 0 ? s * 1.15 : s * 0.45;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Bulan sabit / kristal segitiga
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.1);
      ctx.lineTo(s * 1.05, s * 0.85);
      ctx.lineTo(-s * 1.05, s * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStarShape(x, y, outerR, innerR, points, rot, fill) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const rr = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawBubble(x, y, r, cell, t) {
    ctx.save();

    if (cell.type === 'rainbow' || cell.color === 'rainbow') {
      // Gelembung Pelangi
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, '#ffe47a');
      grad.addColorStop(0.68, '#4de8d6');
      grad.addColorStop(1, '#c084fc');
      ctx.beginPath();
      ctx.arc(x, y, r - 1, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Cincin spektrum berputar
      const cols = ['#ff4d6d', '#fbbf24', '#2de38b', '#38bdf8', '#c084fc'];
      for (let i = 0; i < 5; i++) {
        const a = t * 2.5 + (i * TAU) / 5;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56, 3.2, 0, TAU);
        ctx.fillStyle = cols[i];
        ctx.fill();
      }
      drawStarShape(x, y, r * 0.48, r * 0.2, 4, t * 2, '#ffffff');
      ctx.restore();
      return;
    }

    if (cell.type === 'stone') {
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.15, x, y, r);
      grad.addColorStop(0, '#94a3b8');
      grad.addColorStop(0.55, '#475569');
      grad.addColorStop(1, '#1e293b');
      ctx.beginPath();
      ctx.arc(x, y, r - 1, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#cbd5e188';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Retakan batu
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.45, y - r * 0.2);
      ctx.lineTo(x - r * 0.05, y + r * 0.08);
      ctx.lineTo(x + r * 0.4, y - r * 0.25);
      ctx.moveTo(x - r * 0.05, y + r * 0.08);
      ctx.lineTo(x + r * 0.18, y + r * 0.52);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (cell.type === 'bomb') {
      const pulse = 1 + Math.sin(t * 7 + (cell.pulse || 0)) * 0.06;
      const grad = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
      grad.addColorStop(0, '#ffae66');
      grad.addColorStop(0.45, '#b82436');
      grad.addColorStop(1, '#2a0d18');
      ctx.beginPath();
      ctx.arc(x, y, (r - 1) * pulse, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#ff984f';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Inti percikan bom
      drawStarShape(x, y, r * 0.58, r * 0.26, 6, t * 3.5, '#ffe37a');
      ctx.beginPath();
      ctx.arc(x, y, r * 0.22, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
      return;
    }

    if (cell.type === 'star') {
      const aura = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.35);
      aura.addColorStop(0, 'rgba(255, 232, 138, 0.65)');
      aura.addColorStop(1, 'rgba(255, 212, 82, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.35, 0, TAU);
      ctx.fill();

      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      grad.addColorStop(0, '#fffbe6');
      grad.addColorStop(0.45, '#ffd452');
      grad.addColorStop(1, '#9c5c0c');
      ctx.beginPath();
      ctx.arc(x, y, r - 1, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#fff3b8';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawStarShape(x, y, r * 0.64, r * 0.28, 5, t * 1.4, '#ffffff');
      ctx.restore();
      return;
    }

    // Gelembung Ramuan Kaca Berwarna
    const cDef = COLORS[cell.color] || COLORS[0];
    const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.1, x, y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.24, cDef.light);
    grad.addColorStop(0.68, cDef.fill);
    grad.addColorStop(1, cDef.deep);

    ctx.beginPath();
    ctx.arc(x, y, r - 1, 0, TAU);
    ctx.fillStyle = grad;
    ctx.fill();

    // Tepi kaca bercahaya
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Simbol mungil ramah buta warna
    drawColorSymbol(x, y + 1, r, cDef.symbol);

    // Kilau lengkung kaca atas-kiri
    ctx.beginPath();
    ctx.ellipse(x - r * 0.34, y - r * 0.36, r * 0.28, r * 0.15, -0.65, 0, TAU);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fill();

    // Lapisan Gelembung Beku (jika frozen)
    if (cell.frozen) {
      ctx.fillStyle = 'rgba(186, 242, 255, 0.38)';
      ctx.beginPath();
      ctx.arc(x, y, r - 0.5, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = '#e0faff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 - Math.PI / 6;
        const px = x + Math.cos(a) * (r - 2);
        const py = y + Math.sin(a) * (r - 2);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      // Garis es silang halus
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.52, y - r * 0.35);
      ctx.lineTo(x + r * 0.48, y + r * 0.35);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawAimLine(t) {
    if (shell.state !== 'playing' || activeProj || pendingEndCheck) return;
    const { pts, hit } = computeAimPath();
    if (pts.length < 2) return;

    const col = currentShot && currentShot.color === 'rainbow'
      ? '#ffe899'
      : (currentShot ? COLORS[currentShot.color].light : '#6df2e2');

    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = isAiming ? 0.88 : 0.55;
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -t * 36;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Titik target di ujung garis bidik
    const end = pts[pts.length - 1];
    ctx.globalAlpha = hit ? 0.85 : 0.45;
    ctx.beginPath();
    ctx.arc(end.x, end.y, hit ? R * 0.78 : 5, 0, TAU);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawControlsDeck(t, skin) {
    // 1. Wadah Ramuan Cadangan (Kiri: Tukar [X])
    ctx.save();
    const swPulse = swapAnim > 0 ? 1 + Math.sin(swapAnim * Math.PI) * 0.16 : 1;
    ctx.translate(SWAP_X, SWAP_Y);
    ctx.scale(swPulse, swPulse);

    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, TAU);
    ctx.fillStyle = 'rgba(18, 42, 60, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(243, 198, 105, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Panah tukar melingkar
    ctx.strokeStyle = '#6df2e2';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 34, -0.7, 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 34, Math.PI - 0.7, Math.PI + 0.7);
    ctx.stroke();

    if (nextShot) {
      drawBubble(0, 0, 15.5, { type: nextShot.color === 'rainbow' ? 'rainbow' : 'normal', color: nextShot.color, frozen: false }, t);
    }
    ctx.restore();

    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#cbe7ec';
    ctx.fillText('TUKAR [X]', SWAP_X, SWAP_Y + 44);

    // 2. Tabung Energi Pelangi (Kanan)
    ctx.save();
    ctx.translate(METER_X, METER_Y);
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, TAU);
    ctx.fillStyle = 'rgba(18, 42, 60, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(109, 242, 226, 0.58)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 5 mutiara pengisi pelangi
    const rbCols = ['#ff4d6d', '#fbbf24', '#2de38b', '#38bdf8', '#c084fc'];
    const readyRainbow = currentShot && currentShot.color === 'rainbow';
    for (let i = 0; i < RAINBOW_NEED; i++) {
      const a = -Math.PI / 2 + (i * TAU) / RAINBOW_NEED;
      const px = Math.cos(a) * 16;
      const py = Math.sin(a) * 16;
      const lit = readyRainbow || i < rainbowCharge;
      ctx.beginPath();
      ctx.arc(px, py, lit ? 5.2 : 3.8, 0, TAU);
      ctx.fillStyle = lit ? rbCols[i] : 'rgba(158, 200, 209, 0.25)';
      ctx.fill();
      if (lit) {
        ctx.strokeStyle = '#ffffffaa';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    drawStarShape(0, 0, 7.5, 3.2, 4, t * (readyRainbow ? 4 : 1), readyRainbow ? '#ffe899' : '#7ea8b5');
    ctx.restore();

    ctx.fillStyle = readyRainbow ? '#ffe47a' : '#cbe7ec';
    ctx.fillText(readyRainbow ? 'PELANGI SIAP!' : ('PELANGI ' + rainbowCharge + '/' + RAINBOW_NEED), METER_X, METER_Y + 44);

    // 3. Kuali Meriam Utama (Tengah) dari Skin + Aura Demam Alkimia menyala!
    const isCurrentRainbow = !!(currentShot && currentShot.color === 'rainbow');
    if (feverActive) {
      const fPulse = Supis.reducedMotion ? 0.85 : 0.72 + 0.28 * Math.sin(t * 9);
      ctx.save();
      const aura = ctx.createRadialGradient(CANNON_X, CANNON_Y, 10, CANNON_X, CANNON_Y, 64);
      aura.addColorStop(0, 'rgba(255, 228, 122, ' + (0.62 * fPulse).toFixed(2) + ')');
      aura.addColorStop(0.55, 'rgba(109, 242, 226, ' + (0.34 * fPulse).toFixed(2) + ')');
      aura.addColorStop(1, 'rgba(109, 242, 226, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(CANNON_X, CANNON_Y, 64, 0, TAU);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 228, 122, ' + fPulse.toFixed(2) + ')';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(CANNON_X, CANNON_Y, 44 + (Supis.reducedMotion ? 0 : Math.sin(t * 10) * 3), 0, TAU);
      ctx.stroke();

      // Pijar tepi dinding rumah kaca saat Demam Alkimia
      ctx.strokeStyle = 'rgba(255, 228, 122, ' + (0.55 * fPulse).toFixed(2) + ')';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(WALL_LEFT + 1, ceilingVisualY);
      ctx.lineTo(WALL_LEFT + 1, DANGER_Y);
      ctx.moveTo(WALL_RIGHT - 1, ceilingVisualY);
      ctx.lineTo(WALL_RIGHT - 1, DANGER_Y);
      ctx.stroke();

      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe47a';
      ctx.fillText('DEMAM ALKIMIA 2× (' + feverShots + ')', CANNON_X, DANGER_Y + 18);
      ctx.restore();
    }
    if (skin && skin.drawCannon) {
      skin.drawCannon(ctx, CANNON_X, CANNON_Y, aimAngle, t, {
        recoil,
        rainbow: isCurrentRainbow || feverActive,
      });
    } else {
      ctx.beginPath();
      ctx.arc(CANNON_X, CANNON_Y, 26, 0, TAU);
      ctx.fillStyle = feverActive ? '#ffe47a' : '#c48f38';
      ctx.fill();
    }

    // Gelembung aktif bertengger di mulut kuali
    if (currentShot && !activeProj) {
      const bx = CANNON_X + Math.cos(aimAngle) * (10 - recoil * 4);
      const by = CANNON_Y + Math.sin(aimAngle) * (10 - recoil * 4);
      const colHex = isCurrentRainbow ? '#ffe899' : COLORS[currentShot.color].fill;
      if (skin && skin.drawBubbleGlow) {
        skin.drawBubbleGlow(ctx, bx, by, R - 2, colHex, t, { rainbow: isCurrentRainbow });
      }
      drawBubble(bx, by, R - 2, { type: isCurrentRainbow ? 'rainbow' : 'normal', color: currentShot.color, frozen: false }, t);
    }
  }

  function render(time) {
    const t = typeof time === 'number' ? time : simTime;
    const skin = getSkin();

    ctx.save();
    if (shake > 0 && !Supis.reducedMotion) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    drawBackground(t);
    drawDangerLine(t);
    drawAimLine(t);

    // Gambar seluruh grid gelembung
    for (let r = 0; r < MAX_ROWS; r++) {
      const row = grid[r];
      const cy = cellDrawY(r);
      for (let c = 0; c < row.length; c++) {
        const cell = row[c];
        if (!cell) continue;
        drawBubble(cellX(r, c), cy, R, cell, t);
      }
    }

    drawCeiling(t);

    // Gelembung longsor yang jatuh melenting ke kuali
    for (let i = 0; i < fallingBubbles.length; i++) {
      const fb = fallingBubbles[i];
      drawBubble(fb.x, fb.y, R * 0.94, fb.cell, t);
    }

    // Peluru melesat + jejak khas skin
    if (activeProj) {
      const isRb = activeProj.color === 'rainbow';
      const colHex = isRb ? '#ffe899' : COLORS[activeProj.color].fill;
      if (skin && skin.drawTrail) {
        skin.drawTrail(ctx, activeProj.trail, R, colHex, t, { rainbow: isRb });
      }
      if (skin && skin.drawBubbleGlow) {
        skin.drawBubbleGlow(ctx, activeProj.x, activeProj.y, R - 1, colHex, t, { rainbow: isRb });
      }
      drawBubble(activeProj.x, activeProj.y, R - 1, { type: isRb ? 'rainbow' : 'normal', color: activeProj.color, frozen: false }, t);
    }

    drawControlsDeck(t, skin);

    // Gelombang cincin ledakan
    for (let i = 0; i < ringWaves.length; i++) {
      const rw = ringWaves[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, rw.alpha);
      ctx.strokeStyle = rw.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rw.x, rw.y, rw.r, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Efek Bintang Inti bebas terbang
    for (let i = 0; i < freedEffects.length; i++) {
      const fe = freedEffects[i];
      ctx.save();
      ctx.globalAlpha = fe.alpha;
      drawStarShape(fe.x, fe.y, 18, 8, 5, fe.rot, '#ffe88a');
      ctx.restore();
    }

    // Partikel percikan khas skin
    for (let i = 0; i < particles.length; i++) {
      if (skin && skin.drawPopEffect) {
        skin.drawPopEffect(ctx, particles[i]);
      } else {
        const p = particles[i];
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }
    }

    // Teks skor & kombo melayang
    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      ctx.font = '700 14px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#091824';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  /* ---------- Mulai Loop & Siap ---------- */
  shell.loop(update, render);
  /* ---------- AI ---------- */

  /** Sel tempat peluru akan menempel bila ditembakkan ke sudut ini, memakai langkah yang sama dengan update. */
  function foresee(angle) {
    let x = CANNON_X + Math.cos(angle) * 28;
    let y = CANNON_Y + Math.sin(angle) * 28;
    let vx = Math.cos(angle) * 7;
    const vy = Math.sin(angle) * 7;
    while (y - R > ceilingY) {
      x += vx;
      y += vy;
      if (x - R <= WALL_LEFT) { x = WALL_LEFT + R; vx = Math.abs(vx); }
      else if (x + R >= WALL_RIGHT) { x = WALL_RIGHT - R; vx = -Math.abs(vx); }
      const near = Math.floor((y - ceilingY - R) / ROW_H);
      let hit = null;
      let best = (R * 1.78) ** 2;
      for (let r = Math.max(0, near - 1); r <= Math.min(MAX_ROWS - 1, near + 2); r++) {
        const side = Math.floor((x - cellX(r, 0)) / D);
        for (let c = Math.max(0, side); c <= Math.min(rowCols(r) - 1, side + 1); c++) {
          const d2 = grid[r][c] ? (x - cellX(r, c)) ** 2 + (y - cellY(r)) ** 2 : Infinity;
          if (d2 <= best) { best = d2; hit = [r, c]; }
        }
      }
      if (hit) return findSnapCell(x, y, hit[0], hit[1]);
    }
    return findSnapCell(x, ceilingY + R, -1, -1);
  }

  /** Nilai satu warna di satu sel: yang meletup, yang longsor, bintang, dan bom. */
  function worth([row, col], color) {
    const around = getNeighbors(row, col).filter(([r, c]) => grid[r][c]);
    const kinds = around.map(([r, c]) => grid[r][c]);
    const tones = color === 'rainbow' ? [...new Set(kinds.filter((k) => k.type === 'normal').map((k) => k.color))] : [color];
    let value = kinds.filter((k) => k.type === 'star').length * 9 + kinds.filter((k) => k.type === 'bomb').length * 7;
    const gone = new Set();
    for (const tone of tones) {
      const cluster = collectSameColorCluster(row, col, tone);
      if (cluster.length < 3 && color !== 'rainbow') {
        value += (cluster.length - 1) * 1.2 + kinds.filter((k) => k.frozen && k.color === tone).length;
        continue;
      }
      for (const [r, c] of cluster) {
        const cell = grid[r][c];
        if (cell && cell.frozen) value += 1;
        else gone.add(r + ',' + c);
      }
    }
    if (!gone.size) return cellY(row) + D >= DANGER_Y ? -40 : value - row * 0.12;
    // Yang masih tergantung ke langit-langit. Sisanya ikut longsor.
    const held = new Set();
    const queue = [];
    const hold = (r, c) => {
      const key = r + ',' + c;
      if (!grid[r][c] || held.has(key) || gone.has(key)) return;
      held.add(key);
      queue.push([r, c]);
    };
    for (let c = 0; c < rowCols(0); c++) hold(0, c);
    while (queue.length) for (const [r, c] of getNeighbors(...queue.pop())) hold(r, c);
    grid.forEach((line, r) => line.forEach((cell, c) => {
      if (cell && !held.has(r + ',' + c)) value += cell.type === 'star' ? 12 : gone.has(r + ',' + c) ? 1.5 : 2;
    }));
    return value + 4;
  }

  // Menilai beberapa sudut tiap langkah, menukar ramuan bila perlu, lalu memutar kuali ke sudut terbaik.
  let brain = {};
  if (Supis.bot) shell.bot((dt, ai) => {
    if (brain.grid !== grid) brain = { grid, wait: 0.8 };
    const slack = 1 - ai.skill;
    if (activeProj || pendingEndCheck || !currentShot) return;
    brain.wait -= dt;
    if (!brain.best) Object.assign(brain, { best: { value: -Infinity }, tried: 0, seen: new Map() });
    const total = Math.round(6 + 100 * ai.skill ** 2);
    for (let n = 0; n < 3 && brain.tried < total; n++, brain.tried++) {
      const angle = MIN_ANGLE + (MAX_ANGLE - MIN_ANGLE) * (brain.tried + ai.rand()) / total;
      const cell = foresee(angle);
      if (!cell) continue;
      for (const shot of [currentShot, nextShot]) {
        const swap = shot !== currentShot;
        if (swap && (!shot || ai.level === 'easy')) continue;
        const key = cell + ':' + shot.color;
        if (!brain.seen.has(key)) brain.seen.set(key, worth(cell, shot.color) + ai.rand() * slack ** 2 * 18);
        const value = brain.seen.get(key) - (swap ? 0.5 : 0);
        if (value > brain.best.value) brain.best = { value, angle, swap };
      }
    }
    if (brain.tried < total || brain.wait > 0) return;
    if (brain.goal === undefined) {
      if (brain.best.swap) swapShots();
      brain.goal = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, brain.best.angle + (ai.rand() + ai.rand() - 1) * slack ** 2 * 0.3));
    }
    const turn = brain.goal - aimAngle;
    const most = (0.7 + 2.4 * ai.skill) * dt;
    aimAngle += Math.max(-most, Math.min(most, turn));
    if (Math.abs(turn) > most) return;
    fireShot();
    brain = { grid, wait: 0.15 + slack * (1 + ai.rand() * 1.5) };
  });

  shell.ready();
})();
