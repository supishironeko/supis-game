/* Lompat Awan • Dynamic Altitude Sky Climber Platformer.
   50 puncak deterministik (5 babak + 5 Ujian Babak) yang selalu dapat didaki, 3 tingkat kesulitan,
   Mode Roket Bintang (Cloud Fever), Awan Pegas Super, Awan Geser Cepat, lompat udara aktif, kombo injak, dan langit dinamis. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const TAU = Math.PI * 2;
  const W = 480;
  const H = 680;

  const GRAVITY = 1520;
  const JUMP_VY = 720;
  const MAX_JUMP_H = (JUMP_VY * JUMP_VY) / (2 * GRAVITY); // ~170.53 px
  const MAX_SAFE_GAP = 126; // <= 74% dari MAX_JUMP_H (syarat <= 78%)
  const SPRING_VY = Math.round(JUMP_VY * Math.sqrt(1.8)); // ~966 px/s (1.8x tinggi)
  const SUPER_SPRING_VY = Math.round(JUMP_VY * Math.sqrt(2.55)); // ~1150 px/s (2.55x tinggi)
  const STOMP_VY = 865;
  const DASH_VY = 620;
  const PROPELLER_TIME = 2.2;
  const PROPELLER_VY = 600;
  const ROCKET_TIME = 1.65;
  const ROCKET_VY = 980;
  const FEVER_TIME = 5.2;
  const FEVER_CHARGE_MAX = 5;
  const MAGNET_RADIUS = 185;
  const PLAYER_R = 19;
  const ACCEL = 2650;
  const MAX_VX = 370;

  const DASH_BTN = { x: 426, y: 626, r: 34 };

  const DIFFS = {
    easy: {
      id: 'easy',
      label: 'Santai',
      platScale: 1.24,
      gapScale: 0.86,
      windScale: 0.5,
      speedScale: 0.82,
      scoreMult: 1.0,
      startShield: true,
      extraWind: 0,
    },
    normal: {
      id: 'normal',
      label: 'Normal',
      platScale: 1.0,
      gapScale: 1.0,
      windScale: 1.0,
      speedScale: 1.0,
      scoreMult: 1.0,
      startShield: false,
      extraWind: 0,
    },
    hard: {
      id: 'hard',
      label: 'Badai',
      platScale: 0.85,
      gapScale: 1.04,
      windScale: 1.45,
      speedScale: 1.18,
      scoreMult: 1.35,
      startShield: false,
      extraWind: 48,
    },
  };

  const CHAPTERS = [
    'Bab 1 · Padang Awan & Menara Senja',
    'Bab 2 · Aurora & Mahkota Galaksi',
    'Bab 3 · Pegas Super & Awan Kilat',
    'Bab 4 · Badai Komet Stratosfer',
    'Bab 5 · Singgasana Penguasa Langit',
  ];

  /* 50 puncak unik (5 babak + Boss/Ujian Babak di Lv 10, 20, 30, 40, 50) */
  const LEVELS = [
    // Bab 1 (1–10)
    { level: 1,  chapter: 0, name: 'Padang Awan Pagi',     goal: 'Pantul di awan kapas dan coba Jamur Pegas pertamamu.',                  height: 1800, baseSky: 0.00, baseW: 98, gapMin: 68, gapMax: 96,  weights: { solid: 76, spring: 24 },                                                                           storm: 0,    winds: 0, drones: 0, sideWind: 0,   powers: ['propeller'] },
    { level: 2,  chapter: 0, name: 'Bukit Kapas Lembut',   goal: 'Ikuti irama Awan Meluncur yang bergeser pelan di langit cerah.',        height: 1950, baseSky: 0.02, baseW: 95, gapMin: 72, gapMax: 100, weights: { solid: 58, moving: 24, spring: 18 },                                                               storm: 0,    winds: 0, drones: 0, sideWind: 0,   powers: ['propeller'] },
    { level: 3,  chapter: 0, name: 'Jembatan Kabut',       goal: 'Waspadai Batu Rapuh yang langsung pecah usai satu lompatan.',           height: 2100, baseSky: 0.05, baseW: 94, gapMin: 74, gapMax: 104, weights: { solid: 46, moving: 18, fragile: 20, spring: 16 },                                                  storm: 0,    winds: 0, drones: 0, sideWind: 0,   powers: ['propeller'] },
    { level: 4,  chapter: 0, name: 'Taman Jamur Langit',   goal: 'Rangkai lompatan Jamur Pegas dan Topi Baling-Baling ke puncak.',        height: 2250, baseSky: 0.08, baseW: 92, gapMin: 76, gapMax: 106, weights: { solid: 44, moving: 16, fragile: 12, spring: 28 },                                                  storm: 0,    winds: 0, drones: 0, sideWind: 0,   powers: ['propeller', 'propeller'] },
    { level: 5,  chapter: 0, name: 'Lembah Angin Timur',   goal: 'Manfaatkan Arus Angin Vertikal untuk melayang naik tanpa lelah.',       height: 2400, baseSky: 0.11, baseW: 90, gapMin: 78, gapMax: 108, weights: { solid: 44, moving: 20, fragile: 16, spring: 20 },                                                  storm: 0,    winds: 2, drones: 0, sideWind: 0,   powers: ['propeller'] },
    { level: 6,  chapter: 0, name: 'Puncak Kristal Es',    goal: 'Jaga keseimbangan di Awan Es yang licin saat mendarat.',                height: 2550, baseSky: 0.14, baseW: 90, gapMin: 80, gapMax: 110, weights: { solid: 36, moving: 16, fragile: 12, spring: 16, ice: 20 },                                         storm: 0,    winds: 1, drones: 0, sideWind: 0,   powers: ['propeller', 'shield'] },
    { level: 7,  chapter: 0, name: 'Menara Baling-Baling', goal: 'Padukan Awan Meluncur, pegas, dan Lompat Udara menuju menara.',         height: 2700, baseSky: 0.18, baseW: 88, gapMin: 82, gapMax: 112, weights: { solid: 34, moving: 28, fragile: 14, spring: 16, ice: 8 },                                          storm: 0,    winds: 2, drones: 0, sideWind: 24,  powers: ['propeller', 'propeller'] },
    { level: 8,  chapter: 0, name: 'Langit Senja Emas',    goal: 'Tembus awan senja keemasan sambil menahan hembusan angin samping.',     height: 2850, baseSky: 0.24, baseW: 88, gapMin: 84, gapMax: 114, weights: { solid: 34, moving: 22, fragile: 18, spring: 16, ice: 10 },                                         storm: 0,    winds: 2, drones: 0, sideWind: 48,  powers: ['propeller', 'shield'] },
    { level: 9,  chapter: 0, name: 'Sarang Drone Udara',   goal: 'Injak Drone Langit dari atas untuk pantulan tinggi dan bonus kombo.',   height: 3000, baseSky: 0.28, baseW: 86, gapMin: 84, gapMax: 114, weights: { solid: 36, moving: 22, fragile: 16, spring: 16, ice: 10 },                                         storm: 0,    winds: 2, drones: 3, sideWind: 42,  powers: ['shield', 'propeller'] },
    { level: 10, chapter: 0, boss: true, name: 'Gerbang Roket Awan', goal: 'Raih Roket Awan dan melesat kencang melampaui patroli drone.', height: 3150, baseSky: 0.32, baseW: 86, gapMin: 86, gapMax: 116, weights: { solid: 32, moving: 24, fragile: 16, spring: 18, ice: 10 },                                storm: 0,    winds: 2, drones: 3, sideWind: 52,  powers: ['rocket', 'shield'] },

    // Bab 2 (11–20)
    { level: 11, chapter: 1, name: 'Koridor Guntur',       goal: 'Hindari Awan Petir saat berkilat dan lindungi diri dengan Perisai.',    height: 3300, baseSky: 0.36, baseW: 84, gapMin: 86, gapMax: 116, weights: { solid: 34, moving: 22, fragile: 16, spring: 16, ice: 12 },                                         storm: 0.22, winds: 2, drones: 3, sideWind: 56,  powers: ['shield', 'propeller'] },
    { level: 12, chapter: 1, name: 'Teras Es Melayang',    goal: 'Luncur di Awan Es dan tangkap arus angin di antara awan bergerak.',     height: 3450, baseSky: 0.40, baseW: 84, gapMin: 88, gapMax: 118, weights: { solid: 24, moving: 24, fragile: 14, spring: 14, ice: 24 },                                         storm: 0.18, winds: 3, drones: 3, sideWind: 64,  powers: ['propeller', 'shield'] },
    { level: 13, chapter: 1, name: 'Pita Aurora Utara',    goal: 'Daki pita aurora ungu-hijau sambil menaklukkan drone dan batu rapuh.',  height: 3600, baseSky: 0.46, baseW: 82, gapMin: 88, gapMax: 118, weights: { solid: 26, moving: 24, fragile: 22, spring: 14, ice: 14 },                                         storm: 0.24, winds: 3, drones: 4, sideWind: 68,  powers: ['rocket', 'shield'] },
    { level: 14, chapter: 1, name: 'Badai Lintang',        goal: 'Lawan angin lintang yang berubah arah di antara petir dan pegas.',      height: 3750, baseSky: 0.50, baseW: 82, gapMin: 90, gapMax: 120, weights: { solid: 26, moving: 26, fragile: 18, spring: 18, ice: 12 },                                         storm: 0.28, winds: 3, drones: 4, sideWind: 88,  powers: ['shield', 'propeller'] },
    { level: 15, chapter: 1, name: 'Kubah Pelangi',        goal: 'Bangun kombo panjang lewat Jamur Pegas dan injakan drone beruntun.',    height: 3900, baseSky: 0.54, baseW: 80, gapMin: 90, gapMax: 120, weights: { solid: 24, moving: 24, fragile: 14, spring: 26, ice: 12 },                                         storm: 0.24, winds: 3, drones: 5, sideWind: 78,  powers: ['rocket', 'propeller'] },
    { level: 16, chapter: 1, name: 'Benteng Stratosfer',   goal: 'Masuki stratosfer berbintang dengan drone cepat dan awan meluncur.',    height: 4050, baseSky: 0.60, baseW: 80, gapMin: 92, gapMax: 120, weights: { solid: 24, moving: 28, fragile: 18, spring: 16, ice: 14 },                                         storm: 0.28, winds: 3, drones: 5, sideWind: 92,  powers: ['shield', 'rocket'] },
    { level: 17, chapter: 1, name: 'Awan Halimun Beku',    goal: 'Kuasai pijakan es sempit, batu rapuh, dan arus angin tinggi.',          height: 4200, baseSky: 0.65, baseW: 78, gapMin: 92, gapMax: 122, weights: { solid: 20, moving: 22, fragile: 20, spring: 14, ice: 24 },                                         storm: 0.28, winds: 4, drones: 5, sideWind: 96,  powers: ['propeller', 'shield', 'rocket'] },
    { level: 18, chapter: 1, name: 'Lintasan Meteor',      goal: 'Menari di antara Awan Petir dan melesat dengan Roket Awan.',            height: 4350, baseSky: 0.70, baseW: 78, gapMin: 94, gapMax: 122, weights: { solid: 22, moving: 28, fragile: 18, spring: 18, ice: 14 },                                         storm: 0.34, winds: 4, drones: 6, sideWind: 106, powers: ['rocket', 'shield', 'propeller'] },
    { level: 19, chapter: 1, name: 'Puncak Nebula',        goal: 'Taklukkan paduan seluruh rintangan langit menuju gerbang nebula.',      height: 4500, baseSky: 0.75, baseW: 76, gapMin: 94, gapMax: 122, weights: { solid: 20, moving: 26, fragile: 20, spring: 16, ice: 18 },                                         storm: 0.36, winds: 4, drones: 6, sideWind: 114, powers: ['shield', 'rocket', 'propeller'] },
    { level: 20, chapter: 1, boss: true, name: 'Mahkota Galaksi', goal: 'Pendakian tertinggi menembus stratosfer untuk merebut Mahkota Galaksi!', height: 4600, baseSky: 0.80, baseW: 75, gapMin: 94, gapMax: 122, weights: { solid: 18, moving: 28, fragile: 20, spring: 18, ice: 16 },                         storm: 0.38, winds: 4, drones: 7, sideWind: 122, powers: ['shield', 'rocket', 'propeller'] },

    // Bab 3 — Pegas Super & Awan Kilat (21–30)
    { level: 21, chapter: 2, name: 'Taman Pegas Emas',     goal: 'Coba Awan Pegas Super emas untuk melesat setinggi dua setengah lompatan!', height: 3200, baseSky: 0.16, baseW: 84, gapMin: 84, gapMax: 114, weights: { solid: 34, moving: 18, spring: 20, superspring: 18, fragile: 10 },                              storm: 0.14, winds: 2, drones: 2, sideWind: 40,  powers: ['propeller', 'shield'] },
    { level: 22, chapter: 2, name: 'Sayap Geser Kilat',    goal: 'Kejar Awan Geser Cepat berwarna pirus yang melesat lincah ke kiri-kanan.', height: 3350, baseSky: 0.22, baseW: 83, gapMin: 86, gapMax: 116, weights: { solid: 28, moving: 16, fastmoving: 24, spring: 14, superspring: 10, ice: 8 },                  storm: 0.18, winds: 2, drones: 3, sideWind: 55,  powers: ['propeller', 'rocket'] },
    { level: 23, chapter: 2, name: 'Pilar Roket Bintang',  goal: 'Picu Mode Roket Bintang dan tarik semua bintang dengan magnet pelangi!',   height: 3500, baseSky: 0.28, baseW: 82, gapMin: 86, gapMax: 116, weights: { solid: 24, fastmoving: 20, spring: 22, superspring: 20, fragile: 14 },                         storm: 0.20, winds: 3, drones: 4, sideWind: 60,  powers: ['rocket', 'propeller'] },
    { level: 24, chapter: 2, name: 'Jembatan Halilintar',  goal: 'Lewati deretan Awan Petir samping sambil melompat dari pegas super.',      height: 3650, baseSky: 0.34, baseW: 82, gapMin: 88, gapMax: 118, weights: { solid: 24, moving: 18, fastmoving: 18, superspring: 16, fragile: 12, ice: 12 },                storm: 0.30, winds: 2, drones: 4, sideWind: 70,  powers: ['shield', 'propeller'] },
    { level: 25, chapter: 2, name: 'Lembah Pelangi Cepat', goal: 'Rangkai pegas super dan injakan drone untuk menjaga pengali skor 2×.',     height: 3800, baseSky: 0.38, baseW: 80, gapMin: 88, gapMax: 118, weights: { solid: 22, fastmoving: 24, spring: 18, superspring: 18, ice: 18 },                             storm: 0.24, winds: 3, drones: 5, sideWind: 76,  powers: ['rocket', 'shield'] },
    { level: 26, chapter: 2, name: 'Menara Kristal Kilat', goal: 'Luncur di Awan Es menuju Awan Geser Cepat dan arus angin vertikal.',       height: 3950, baseSky: 0.44, baseW: 80, gapMin: 90, gapMax: 118, weights: { solid: 20, fastmoving: 22, fragile: 14, superspring: 14, ice: 22, spring: 8 },                 storm: 0.26, winds: 4, drones: 4, sideWind: 82,  powers: ['propeller', 'shield'] },
    { level: 27, chapter: 2, name: 'Sarang Angin Emas',    goal: 'Manfaatkan empat arus angin tinggi di tengah kawanan drone patroli.',      height: 4100, baseSky: 0.48, baseW: 79, gapMin: 90, gapMax: 120, weights: { solid: 22, moving: 16, fastmoving: 22, spring: 14, superspring: 16, fragile: 10 },             storm: 0.28, winds: 4, drones: 5, sideWind: 88,  powers: ['rocket', 'propeller'] },
    { level: 28, chapter: 2, name: 'Lorong Pegas Kembar',  goal: 'Melambung dari satu pegas super ke pegas berikutnya menembus awan petir.', height: 4200, baseSky: 0.52, baseW: 78, gapMin: 90, gapMax: 120, weights: { solid: 20, fastmoving: 20, spring: 20, superspring: 24, fragile: 16 },                         storm: 0.32, winds: 3, drones: 5, sideWind: 94,  powers: ['shield', 'rocket'] },
    { level: 29, chapter: 2, name: 'Gerbang Senja Petir',  goal: 'Tahan angin samping kencang sembari menghindari sambaran awan badai.',     height: 4350, baseSky: 0.56, baseW: 78, gapMin: 92, gapMax: 120, weights: { solid: 20, fastmoving: 24, fragile: 18, spring: 14, superspring: 14, ice: 10 },                storm: 0.34, winds: 4, drones: 6, sideWind: 102, powers: ['shield', 'rocket', 'propeller'] },
    { level: 30, chapter: 2, boss: true, name: 'Ujian Puncak Halilintar', goal: 'Ujian Babak 3: taklukkan badai petir dengan Awan Pegas Super & Awan Geser Cepat!', height: 4500, baseSky: 0.62, baseW: 77, gapMin: 92, gapMax: 120, weights: { solid: 18, fastmoving: 26, fragile: 16, spring: 14, superspring: 16, ice: 10 }, storm: 0.38, winds: 4, drones: 6, sideWind: 110, powers: ['shield', 'rocket', 'propeller'] },

    // Bab 4 — Badai Komet Stratosfer (31–40)
    { level: 31, chapter: 3, name: 'Sabuk Awan Patroli',   goal: 'Waspadai Awan Petir yang kini ikut meluncur pelan di jalur samping!',      height: 4100, baseSky: 0.54, baseW: 78, gapMin: 90, gapMax: 120, weights: { solid: 22, moving: 18, fastmoving: 20, spring: 14, superspring: 14, ice: 12 },                 storm: 0.30, stormMove: true, winds: 3, drones: 5, sideWind: 90,  powers: ['shield', 'propeller'] },
    { level: 32, chapter: 3, name: 'Komet Pirus',          goal: 'Kejar rangkaian Awan Geser Cepat di ketinggian aurora yang berkilau.',     height: 4250, baseSky: 0.58, baseW: 78, gapMin: 92, gapMax: 120, weights: { solid: 18, fastmoving: 30, fragile: 14, spring: 14, superspring: 14, ice: 10 },                storm: 0.30, stormMove: true, winds: 3, drones: 5, sideWind: 96,  powers: ['rocket', 'shield'] },
    { level: 33, chapter: 3, name: 'Puncak Beku Komet',    goal: 'Padukan pijakan es licin, batu rapuh, dan pelontar pegas super.',          height: 4350, baseSky: 0.62, baseW: 77, gapMin: 92, gapMax: 120, weights: { solid: 16, fastmoving: 20, fragile: 18, superspring: 16, ice: 22, spring: 8 },                 storm: 0.32, stormMove: true, winds: 4, drones: 5, sideWind: 100, powers: ['propeller', 'shield', 'rocket'] },
    { level: 34, chapter: 3, name: 'Pusaran Drone Ganda',  goal: 'Injak barisan drone langit beruntun untuk langsung masuk Roket Bintang!',  height: 4450, baseSky: 0.66, baseW: 77, gapMin: 92, gapMax: 120, weights: { solid: 20, moving: 16, fastmoving: 22, spring: 16, superspring: 16, fragile: 10 },             storm: 0.32, stormMove: true, winds: 4, drones: 7, sideWind: 104, powers: ['shield', 'rocket'] },
    { level: 35, chapter: 3, name: 'Teras Bintang Jatuh',  goal: 'Gunakan magnet bintang saat Cloud Fever menyala di langit stratosfer.',    height: 4550, baseSky: 0.70, baseW: 76, gapMin: 92, gapMax: 121, weights: { solid: 18, fastmoving: 24, fragile: 16, spring: 16, superspring: 16, ice: 10 },                storm: 0.34, stormMove: true, winds: 4, drones: 6, sideWind: 108, powers: ['rocket', 'propeller', 'shield'] },
    { level: 36, chapter: 3, name: 'Jalur Petir Lintang',  goal: 'Angin lintang menguat — baca ayunan Awan Geser Cepat sebelum mendarat.',   height: 4650, baseSky: 0.72, baseW: 76, gapMin: 94, gapMax: 121, weights: { solid: 18, fastmoving: 26, fragile: 18, spring: 12, superspring: 16, ice: 10 },                storm: 0.36, stormMove: true, winds: 4, drones: 6, sideWind: 116, powers: ['shield', 'rocket', 'propeller'] },
    { level: 37, chapter: 3, name: 'Lembah Meteor Emas',   goal: 'Rangkai lompatan super melewati badai petir menuju gugus meteor.',         height: 4750, baseSky: 0.75, baseW: 75, gapMin: 94, gapMax: 121, weights: { solid: 16, fastmoving: 22, fragile: 16, spring: 16, superspring: 20, ice: 10 },                storm: 0.36, stormMove: true, winds: 4, drones: 7, sideWind: 118, powers: ['rocket', 'shield', 'propeller'] },
    { level: 38, chapter: 3, name: 'Benteng Es Aurora',    goal: 'Kuasai lantai es melayang dan lompatan udara penyelamat di ketinggian.',   height: 4800, baseSky: 0.78, baseW: 75, gapMin: 94, gapMax: 121, weights: { solid: 16, fastmoving: 22, fragile: 18, spring: 12, superspring: 14, ice: 18 },                storm: 0.38, stormMove: true, winds: 5, drones: 7, sideWind: 120, powers: ['shield', 'propeller', 'rocket'] },
    { level: 39, chapter: 3, name: 'Gerbang Komet Biru',   goal: 'Pemanasan akhir sebelum Ujian Babak 4 di tengah badai komet biru.',        height: 4900, baseSky: 0.80, baseW: 75, gapMin: 94, gapMax: 122, weights: { solid: 16, fastmoving: 26, fragile: 18, spring: 14, superspring: 16, ice: 10 },                storm: 0.38, stormMove: true, winds: 5, drones: 7, sideWind: 124, powers: ['shield', 'rocket', 'propeller'] },
    { level: 40, chapter: 3, boss: true, name: 'Ujian Badai Komet', goal: 'Ujian Babak 4: tembus badai petir bergerak, 7 drone, dan angin stratosfer!', height: 5000, baseSky: 0.82, baseW: 74, gapMin: 94, gapMax: 122, weights: { solid: 16, fastmoving: 26, fragile: 18, spring: 14, superspring: 16, ice: 10 }, storm: 0.40, stormMove: true, winds: 5, drones: 7, sideWind: 128, powers: ['shield', 'rocket', 'propeller'] },

    // Bab 5 — Singgasana Penguasa Langit (41–50)
    { level: 41, chapter: 4, name: 'Tangga Galaksi',       goal: 'Mulai pendakian babak puncak melintasi hamparan bintang dan pegas emas.',  height: 4700, baseSky: 0.74, baseW: 75, gapMin: 92, gapMax: 121, weights: { solid: 18, fastmoving: 24, fragile: 14, spring: 16, superspring: 18, ice: 10 },                storm: 0.34, stormMove: true, winds: 4, drones: 6, sideWind: 112, powers: ['rocket', 'shield', 'propeller'] },
    { level: 42, chapter: 4, name: 'Jembatan Nebula',      goal: 'Meluncur lincah antar Awan Geser Cepat di tengah kabut nebula ungu.',      height: 4800, baseSky: 0.78, baseW: 75, gapMin: 94, gapMax: 121, weights: { solid: 16, fastmoving: 28, fragile: 16, spring: 14, superspring: 16, ice: 10 },                storm: 0.36, stormMove: true, winds: 4, drones: 7, sideWind: 118, powers: ['shield', 'rocket', 'propeller'] },
    { level: 43, chapter: 4, name: 'Menara Petir Kosmos',  goal: 'Hindari petir patroli sambil melambung tinggi lewat Awan Pegas Super.',    height: 4900, baseSky: 0.80, baseW: 74, gapMin: 94, gapMax: 121, weights: { solid: 16, fastmoving: 24, fragile: 16, spring: 14, superspring: 20, ice: 10 },                storm: 0.38, stormMove: true, winds: 5, drones: 7, sideWind: 120, powers: ['shield', 'rocket', 'propeller'] },
    { level: 44, chapter: 4, name: 'Cincin Saturnus',      goal: 'Lompati es kosmis dan batu rapuh sambil memanfaatkan arus angin vertikal.', height: 4950, baseSky: 0.82, baseW: 74, gapMin: 94, gapMax: 122, weights: { solid: 14, fastmoving: 24, fragile: 18, spring: 12, superspring: 16, ice: 16 },                storm: 0.38, stormMove: true, winds: 5, drones: 7, sideWind: 124, powers: ['propeller', 'shield', 'rocket'] },
    { level: 45, chapter: 4, name: 'Badai Bintang Emas',   goal: 'Jaga nyala Mode Roket Bintang sepanjang pendakian untuk skor fantastis!',  height: 5050, baseSky: 0.84, baseW: 74, gapMin: 94, gapMax: 122, weights: { solid: 16, fastmoving: 24, fragile: 16, spring: 16, superspring: 20, ice: 8 },                 storm: 0.40, stormMove: true, winds: 5, drones: 8, sideWind: 126, powers: ['rocket', 'rocket', 'shield'] },
    { level: 46, chapter: 4, name: 'Koridor Supernova',    goal: 'Injak kawanan drone stratosfer dan terus melaju ke puncak supernova.',     height: 5100, baseSky: 0.86, baseW: 73, gapMin: 94, gapMax: 122, weights: { solid: 16, fastmoving: 26, fragile: 18, spring: 14, superspring: 16, ice: 10 },                storm: 0.40, stormMove: true, winds: 5, drones: 8, sideWind: 128, powers: ['shield', 'rocket', 'propeller'] },
    { level: 47, chapter: 4, name: 'Pilar Langit Ketujuh', goal: 'Awan es, pegas super, dan awan kilat menguji setiap refleks pendakian.',   height: 5180, baseSky: 0.88, baseW: 73, gapMin: 95, gapMax: 122, weights: { solid: 14, fastmoving: 26, fragile: 18, spring: 12, superspring: 16, ice: 14 },                storm: 0.40, stormMove: true, winds: 5, drones: 8, sideWind: 130, powers: ['shield', 'rocket', 'propeller'] },
    { level: 48, chapter: 4, name: 'Pelabuhan Komet',      goal: 'Tembus badai angin kosmos dan tangkap ketiga Bintang Langit di jalurmu.',  height: 5250, baseSky: 0.90, baseW: 73, gapMin: 95, gapMax: 122, weights: { solid: 14, fastmoving: 28, fragile: 18, spring: 14, superspring: 16, ice: 10 },                storm: 0.42, stormMove: true, winds: 5, drones: 8, sideWind: 132, powers: ['shield', 'rocket', 'propeller'] },
    { level: 49, chapter: 4, name: 'Ambang Singgasana',    goal: 'Satu langkah menuju takhta tertinggi — padukan seluruh jurus lompatmu!',   height: 5320, baseSky: 0.92, baseW: 72, gapMin: 95, gapMax: 122, weights: { solid: 14, fastmoving: 28, fragile: 18, spring: 14, superspring: 16, ice: 10 },                storm: 0.42, stormMove: true, winds: 5, drones: 8, sideWind: 134, powers: ['shield', 'rocket', 'propeller'] },
    { level: 50, chapter: 4, boss: true, name: 'Takhta Penguasa Langit', goal: 'Ujian Babak 5: pendakian akbar 5.400 m menembus seluruh keajaiban angkasa!', height: 5400, baseSky: 0.95, baseW: 72, gapMin: 95, gapMax: 122, weights: { solid: 14, fastmoving: 28, fragile: 18, spring: 14, superspring: 18, ice: 8 }, storm: 0.42, stormMove: true, winds: 5, drones: 9, sideWind: 136, powers: ['shield', 'rocket', 'propeller'] },
  ];

  /* ---------- PRNG deterministik & pembantu matematika ---------- */

  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function wrapX(x) {
    const m = x % W;
    return m < 0 ? m + W : m;
  }

  function wrapDeltaX(from, to) {
    let d = to - from;
    if (d > W * 0.5) d -= W;
    if (d < -W * 0.5) d += W;
    return d;
  }

  function pickWeighted(rng, weights) {
    let total = 0;
    const keys = Object.keys(weights);
    for (const k of keys) total += weights[k];
    let r = rng() * total;
    for (const k of keys) {
      r -= weights[k];
      if (r <= 0) return k;
    }
    return keys[0];
  }

  /* ---------- Generator level deterministik yang dijamin selalu bisa didaki ---------- */

  function buildLevel(levelDef, diffKey) {
    const diff = DIFFS[diffKey] || DIFFS.normal;
    const diffSalt = diff.id === 'easy' ? 101 : diff.id === 'hard' ? 307 : 211;
    const rng = makeRng(levelDef.level * 7919 + diffSalt * 104729);

    const platforms = [];
    const spine = [];
    const stars = [];
    const coins = [];
    const powerups = [];
    const winds = [];
    const drones = [];

    const startPlat = {
      id: 0,
      x: W * 0.5,
      baseX: W * 0.5,
      y: 90,
      w: clamp(Math.round(142 * diff.platScale), 118, 176),
      type: 'solid',
      range: 0,
      speed: 0,
      phase: 0,
      broken: false,
      bounceAnim: 0,
      isSpine: true,
    };
    platforms.push(startPlat);
    spine.push(startPlat);

    let nextId = 1;
    let curY = startPlat.y;
    let curX = startPlat.x;
    let lastFragile = false;

    const minGap = clamp(Math.round(levelDef.gapMin * diff.gapScale), 54, MAX_SAFE_GAP - 16);
    const maxGap = clamp(Math.round(levelDef.gapMax * diff.gapScale), minGap + 8, MAX_SAFE_GAP);

    while (levelDef.height - curY > MAX_SAFE_GAP - 4) {
      let stepY = minGap + rng() * (maxGap - minGap);
      if (lastFragile) stepY = Math.min(stepY, 114);
      let nextY = Math.round(curY + stepY);
      const remain = levelDef.height - nextY;
      if (remain > 0 && remain < 58) {
        nextY = Math.round(curY + Math.min(MAX_SAFE_GAP - 6, (levelDef.height - curY) * 0.52));
      }
      if (nextY >= levelDef.height - 46) break;

      const dir = rng() < 0.5 ? -1 : 1;
      const offset = 62 + rng() * 116;
      const w = clamp(Math.round((levelDef.baseW + (rng() * 12 - 6)) * diff.platScale), 56, 134);
      const margin = Math.max(46, w * 0.5 + 14);
      let nextX = wrapX(curX + dir * offset);
      nextX = clamp(nextX, margin, W - margin);
      if (Math.abs(nextX - curX) < 38) {
        nextX = curX > W * 0.5 ? curX - 92 : curX + 92;
        nextX = clamp(nextX, margin, W - margin);
      }

      let type = pickWeighted(rng, levelDef.weights);
      if (lastFragile && type === 'fragile') type = 'solid';
      if (nextY < 260 && type === 'fragile') type = 'solid';

      let range = 0;
      let speed = 0;
      let baseX = nextX;
      if (type === 'moving' || type === 'fastmoving') {
        const capRange = type === 'fastmoving' ? 84 + Math.min(levelDef.level, 30) * 1.1 : 78 + Math.min(levelDef.level, 25) * 1.8;
        const maxRange = Math.min(baseX - margin, W - margin - baseX, capRange);
        if (maxRange < 24) {
          baseX = W * 0.5 + (rng() * 80 - 40);
          range = 48 + rng() * 30;
        } else {
          range = 24 + rng() * (maxRange - 24);
        }
        const lvSpeed = Math.min(levelDef.level, 25) * 0.028;
        const baseSpd = type === 'fastmoving' ? (1.55 + rng() * 0.65 + lvSpeed) : (1.15 + rng() * 0.85 + lvSpeed);
        speed = baseSpd * diff.speedScale;
      }

      const plat = {
        id: nextId++,
        x: baseX,
        baseX,
        y: nextY,
        w,
        type,
        range,
        speed,
        phase: rng() * TAU,
        broken: false,
        bounceAnim: 0,
        isSpine: true,
      };
      platforms.push(plat);
      spine.push(plat);

      // Pijakan samping opsional (termasuk Awan Petir & pegas pintas) tanpa mengganggu jalur aman
      if (nextY > 340 && nextY < levelDef.height - 180) {
        const sideRoll = rng();
        if (levelDef.storm > 0 && sideRoll < levelDef.storm) {
          const sx = baseX > W * 0.5 ? clamp(baseX - 155 - rng() * 45, 58, W - 58) : clamp(baseX + 155 + rng() * 45, 58, W - 58);
          const stormRange = levelDef.stormMove ? Math.min(sx - 54, W - 54 - sx, 38 + rng() * 24) : 0;
          platforms.push({
            id: nextId++,
            x: sx,
            baseX: sx,
            y: nextY + Math.round(rng() * 24 - 12),
            w: clamp(Math.round(78 * diff.platScale), 62, 102),
            type: 'storm',
            range: Math.max(0, stormRange),
            speed: stormRange > 8 ? (0.95 + rng() * 0.45) * diff.speedScale : 0,
            phase: rng() * 3.75,
            broken: false,
            bounceAnim: 0,
            isSpine: false,
          });
        } else if (sideRoll > 0.72) {
          const sx = baseX > W * 0.5 ? clamp(baseX - 150 - rng() * 55, 56, W - 56) : clamp(baseX + 150 + rng() * 55, 56, W - 56);
          const extraType = rng() < 0.14 && levelDef.level >= 21 ? 'superspring' : rng() < 0.25 ? 'spring' : 'solid';
          platforms.push({
            id: nextId++,
            x: sx,
            baseX: sx,
            y: nextY + Math.round(rng() * 28 - 14),
            w: clamp(Math.round(74 * diff.platScale), 56, 98),
            type: extraType,
            range: 0,
            speed: 0,
            phase: 0,
            broken: false,
            bounceAnim: 0,
            isSpine: false,
          });
        }
      }

      // Koin langit berirama di atas pegas atau beberapa pijakan
      if (type === 'spring' || type === 'superspring' || rng() < 0.24) {
        const count = type === 'superspring' ? 4 : type === 'spring' ? 3 : 2;
        for (let c = 0; c < count; c++) {
          coins.push({
            x: clamp(baseX + (c - (count - 1) * 0.5) * 18, 36, W - 36),
            y: nextY + 42 + c * 28,
            collected: false,
            phase: rng() * TAU,
          });
        }
      }

      lastFragile = type === 'fragile';
      curY = nextY;
      curX = baseX;
    }

    // Gerbang Puncak Awan di ketinggian target
    const summitPlat = {
      id: nextId++,
      x: W * 0.5,
      baseX: W * 0.5,
      y: levelDef.height,
      w: 256,
      type: 'summit',
      range: 0,
      speed: 0,
      phase: 0,
      broken: false,
      bounceAnim: 0,
      isSpine: true,
    };
    platforms.push(summitPlat);
    spine.push(summitPlat);

    // 3 Bintang Langit selalu berada di atas pijakan jalur aman sehingga selalu bisa diraih
    const starFracs = [0.28, 0.57, 0.84];
    const usedPlatIds = new Set();
    for (let i = 0; i < starFracs.length; i++) {
      const targetY = levelDef.height * starFracs[i];
      let best = spine[1];
      let bestDist = Infinity;
      for (let j = 1; j < spine.length - 1; j++) {
        const p = spine[j];
        if (usedPlatIds.has(p.id)) continue;
        const d = Math.abs(p.y - targetY);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      usedPlatIds.add(best.id);
      stars.push({
        id: i,
        x: best.baseX,
        y: best.y + 62,
        collected: false,
        phase: i * 1.4,
      });
    }

    // Power-up di jalur pendakian
    const pList = levelDef.powers || [];
    for (let i = 0; i < pList.length; i++) {
      const frac = (i + 0.65) / (pList.length + 0.55);
      const targetY = clamp(levelDef.height * frac, 320, levelDef.height - 460);
      let best = null;
      let bestDist = Infinity;
      for (let j = 2; j < spine.length - 2; j++) {
        const p = spine[j];
        if (usedPlatIds.has(p.id) || p.type === 'fragile') continue;
        const d = Math.abs(p.y - targetY);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      if (best) {
        usedPlatIds.add(best.id);
        powerups.push({
          type: pList[i],
          x: best.baseX,
          y: best.y + 34,
          collected: false,
          phase: rng() * TAU,
        });
      }
    }

    // Arus Angin Vertikal
    for (let i = 0; i < levelDef.winds; i++) {
      const frac = (i + 0.5) / (levelDef.winds + 0.3);
      const wy = Math.round(clamp(levelDef.height * frac, 420, levelDef.height - 340));
      const wx = clamp(80 + rng() * (W - 160), 76, W - 76);
      winds.push({
        x: wx,
        y: wy,
        w: 78,
        h: 215,
        phase: rng() * TAU,
      });
    }

    // Drone Langit patroli (selalu ditempatkan dengan ruang injak yang lega)
    for (let i = 0; i < levelDef.drones; i++) {
      const frac = (i + 0.6) / (levelDef.drones + 0.45);
      const dy = Math.round(clamp(levelDef.height * frac, 520, levelDef.height - 260));
      const baseX = clamp(120 + rng() * (W - 240), 100, W - 100);
      const range = Math.min(baseX - 46, W - 46 - baseX, 68 + rng() * 44);
      drones.push({
        id: i,
        x: baseX,
        baseX,
        y: dy,
        range: Math.max(36, range),
        speed: (1.25 + rng() * 0.7 + levelDef.level * 0.03) * diff.speedScale,
        phase: rng() * TAU,
        r: 20,
        alive: true,
      });
    }

    return {
      levelDef,
      diff,
      goalY: levelDef.height,
      platforms,
      spine,
      stars,
      coins,
      powerups,
      winds,
      drones,
    };
  }

  /* ---------- Status storm cloud ---------- */

  function stormState(plat, time) {
    // Siklus 3.75 detik: 2.2s aman -> 0.7s peringatan berkedip -> 0.85s menyetrum
    const t = (time + plat.phase) % 3.75;
    if (t < 2.2) return 'safe';
    if (t < 2.9) return 'warn';
    return 'zap';
  }

  /* ---------- Simulasi Inti Ronde ---------- */

  function createRound(levelNumber, diffKey, onEvent) {
    const idx = clamp((levelNumber || 1) - 1, 0, LEVELS.length - 1);
    const levelDef = LEVELS[idx];
    const world = buildLevel(levelDef, diffKey || 'normal');
    const emit = onEvent || function () {};

    const round = {
      world,
      level: levelDef.level,
      levelDef,
      diff: world.diff,
      goalY: world.goalY,
      time: 0,
      done: false,
      result: null, // { result: 'win'|'lose', stars, score, title, message }

      player: {
        x: W * 0.5,
        y: 120,
        prevY: 120,
        vx: 0,
        vy: JUMP_VY * 0.85,
        sx: 1,
        sy: 1,
        facing: 1,
        airReady: true,
        power: null, // 'propeller' | 'rocket' | null
        powerTimer: 0,
        shield: world.diff.startShield,
        iceTimer: 0,
        invulnTimer: 0,
        hurtTimer: 0,
        happyTimer: 0,
      },

      camY: 0,
      camTargetY: 0,
      maxAlt: 120,
      scoreBase: 0,
      altScore: 0,
      score: 0,
      starsCollected: 0,
      combo: 0,
      maxCombo: 0,
      feverCharge: 0,
      feverTimer: 0,
      feverFlash: 0,
      feverCount: 0,
      windForce: 0,
      shake: 0,
      dashFlash: 0,
      particles: [],
      popups: [],

      emit,
    };

    return round;
  }

  function addScore(r, rawPoints) {
    const feverMult = r.feverTimer > 0 ? 2 : 1;
    r.scoreBase += Math.round(rawPoints * r.diff.scoreMult * feverMult);
    r.score = Math.max(0, Math.round(r.scoreBase + r.altScore));
  }

  function addFeverCharge(r, amount) {
    if (r.feverTimer > 0) {
      r.feverTimer = Math.min(FEVER_TIME + 1.5, r.feverTimer + amount * 0.32);
      return;
    }
    r.feverCharge += amount;
    if (r.feverCharge >= FEVER_CHARGE_MAX || r.combo >= 3) {
      r.feverCharge = 0;
      r.feverTimer = FEVER_TIME;
      r.feverFlash = 0.7;
      r.feverCount += 1;
      r.player.happyTimer = Math.max(r.player.happyTimer, 1.1);
      r.shake = Math.max(r.shake, 4.5);
      spawnBurst(r, r.player.x, r.player.y + PLAYER_R, 22, ['#ff6b9d', '#ffe066', '#5ce1ff', '#72f5a8', '#c88cff', '#ffffff'], 250, 6.2, { gravity: 110 });
      spawnPopup(r, r.player.x, r.player.y + 52, 'ROKET BINTANG! 2×', '#ffe45e');
      r.emit('sound', 'awan-fever');
    }
  }

  function spawnPopup(r, x, y, text, color) {
    r.popups.push({ x, y, text, color: color || '#ffffff', life: 0.95, maxLife: 0.95 });
  }

  function spawnBurst(r, x, y, count, colors, speed, size, extra) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (i % 3) * 0.21;
      const spd = speed * (0.55 + ((i * 37) % 10) / 16);
      r.particles.push(Object.assign({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: size * (0.7 + ((i * 19) % 7) / 12),
        color: colors[i % colors.length],
        life: 0.45 + ((i * 13) % 5) * 0.08,
        maxLife: 0.72,
        rot: a,
        vrot: (i % 2 ? 1 : -1) * 5,
        gravity: 340,
      }, extra || {}));
    }
  }

  function triggerDash(r) {
    if (r.done) return false;
    const p = r.player;
    if (!p.airReady || p.power === 'rocket' || p.power === 'propeller' || p.hurtTimer > 0) return false;
    p.airReady = false;
    p.vy = Math.max(p.vy + 260, DASH_VY);
    p.sx = 0.74;
    p.sy = 1.34;
    p.happyTimer = 0.35;
    r.dashFlash = 0.32;
    spawnBurst(r, p.x, p.y + 8, 12, ['#ffffff', '#94e4ff', '#48beff'], 170, 5.5, { gravity: 60 });
    spawnPopup(r, p.x, p.y + 38, 'DASH!', '#aef0ff');
    r.emit('sound', 'awan-dash');
    return true;
  }

  function updateRound(r, dt, input) {
    if (r.done) return;
    const p = r.player;
    const w = r.world;
    r.time += dt;
    if (r.shake > 0) r.shake = Math.max(0, r.shake - dt * 28);
    if (r.dashFlash > 0) r.dashFlash = Math.max(0, r.dashFlash - dt);
    if (r.feverFlash > 0) r.feverFlash = Math.max(0, r.feverFlash - dt);
    if (r.feverTimer > 0) r.feverTimer = Math.max(0, r.feverTimer - dt);

    // Update moving, fastmoving, and patrolling storm platforms & drones
    for (const plat of w.platforms) {
      if (plat.bounceAnim > 0) plat.bounceAnim = Math.max(0, plat.bounceAnim - dt * 5);
      if ((plat.type === 'moving' || plat.type === 'fastmoving' || plat.type === 'storm') && plat.range > 0) {
        plat.x = plat.baseX + Math.sin(r.time * plat.speed + plat.phase) * plat.range;
      }
    }
    for (const d of w.drones) {
      if (!d.alive) continue;
      d.x = d.baseX + Math.sin(r.time * d.speed + d.phase) * d.range;
    }

    // Side wind (dinamis di level atas & tingkat Badai)
    const rawWind = (r.levelDef.sideWind + r.diff.extraWind) * r.diff.windScale;
    if (rawWind > 0) {
      const wave = Math.sin(r.time * 0.75 + r.level * 0.9);
      r.windForce = Math.abs(wave) > 0.28 ? wave * rawWind : 0;
    } else {
      r.windForce = 0;
    }

    // Horizontal input (keyboard & pointer)
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    if (moveDir !== 0) {
      p.vx += moveDir * ACCEL * dt;
      p.facing = moveDir > 0 ? 1 : -1;
    } else if (input.pointerActive && typeof input.pointerX === 'number') {
      const dx = wrapDeltaX(p.x, input.pointerX);
      if (Math.abs(dx) > 5) {
        const targetVx = clamp(dx * 7.8, -MAX_VX, MAX_VX);
        const steerRate = p.iceTimer > 0 ? 5.5 : 16;
        p.vx += (targetVx - p.vx) * Math.min(1, steerRate * dt);
        p.facing = dx > 0 ? 1 : -1;
      } else {
        p.vx *= p.iceTimer > 0 ? 0.96 : 0.82;
      }
    } else {
      const damp = p.iceTimer > 0 ? 0.975 : 0.86;
      p.vx *= Math.pow(damp, dt * 60);
      if (Math.abs(p.vx) < 4) p.vx = 0;
    }

    // Apply gentle side wind
    if (r.windForce !== 0 && p.power !== 'rocket') {
      p.vx += r.windForce * 1.45 * dt;
    }
    p.vx = clamp(p.vx, -MAX_VX, MAX_VX);

    // Timers
    if (p.iceTimer > 0) p.iceTimer = Math.max(0, p.iceTimer - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (p.happyTimer > 0) p.happyTimer = Math.max(0, p.happyTimer - dt);

    // Power-up aktif
    if (p.power) {
      p.powerTimer -= dt;
      p.airReady = true;
      p.vy = p.power === 'rocket' ? ROCKET_VY : PROPELLER_VY;
      if (p.power === 'rocket') {
        r.shake = Math.max(r.shake, 2.2);
        if (Math.floor(r.time * 60) % 2 === 0) {
          r.particles.push({
            x: p.x + (Math.sin(r.time * 47) * 7),
            y: p.y - 4,
            vx: (Math.cos(r.time * 31) * 35),
            vy: -240,
            size: 7.5,
            color: Math.floor(r.time * 30) % 2 ? '#ff6a33' : '#ffe156',
            life: 0.28,
            maxLife: 0.28,
            gravity: 0,
          });
        }
      }
      if (p.powerTimer <= 0) {
        p.power = null;
        p.powerTimer = 0;
        p.vy = 490;
        p.invulnTimer = Math.max(p.invulnTimer, 0.45);
      }
    } else {
      p.vy -= GRAVITY * dt;
    }

    // Arus Angin Vertikal
    for (const wz of w.winds) {
      if (
        Math.abs(wrapDeltaX(p.x, wz.x)) <= wz.w * 0.5 + 12 &&
        p.y + PLAYER_R >= wz.y &&
        p.y <= wz.y + wz.h
      ) {
        if (!p.power) {
          p.vy = Math.min(560, p.vy + 2150 * dt);
          p.airReady = true;
        }
      }
    }

    // Integrate motion + wrap-around horizontal
    p.prevY = p.y;
    p.x = wrapX(p.x + p.vx * dt);
    p.y += p.vy * dt;

    // Squash & stretch recovery
    const targetSx = p.vy > 240 ? 0.87 : p.vy < -320 ? 0.92 : 1;
    const targetSy = p.vy > 240 ? 1.15 : p.vy < -320 ? 1.09 : 1;
    p.sx += (targetSx - p.sx) * Math.min(1, 14 * dt);
    p.sy += (targetSy - p.sy) * Math.min(1, 14 * dt);

    // Jejak udara & jejak pelangi saat kombo >= 2 atau Cloud Fever aktif
    const rainbowMode = r.combo >= 2 || r.feverTimer > 0;
    if (Math.floor(r.time * 60) % (rainbowMode ? 2 : 4) === 0 && (Math.abs(p.vy) > 120 || Math.abs(p.vx) > 90)) {
      const hue = (r.time * 280) % 360;
      r.particles.push({
        x: p.x - p.facing * 4,
        y: p.y + 8,
        vx: -p.vx * 0.12,
        vy: -35,
        size: rainbowMode ? 7 : 5,
        color: rainbowMode ? 'hsl(' + hue + ', 95%, 65%)' : null,
        rainbow: rainbowMode,
        skinTrail: !rainbowMode,
        life: rainbowMode ? 0.45 : 0.36,
        maxLife: rainbowMode ? 0.45 : 0.36,
        rot: r.time * 3,
        vrot: 3.5,
        gravity: 30,
      });
    }

    // Platform collisions (saat jatuh)
    if (p.vy < 0 && !p.power) {
      for (const plat of w.platforms) {
        if (plat.broken) continue;
        const halfW = plat.w * 0.5 + 13;
        if (
          Math.abs(wrapDeltaX(p.x, plat.x)) <= halfW &&
          p.prevY >= plat.y - 8 &&
          p.y <= plat.y + 10
        ) {
          if (plat.type === 'storm' && stormState(plat, r.time) === 'zap') {
            if (p.invulnTimer <= 0) {
              if (p.shield) {
                p.shield = false;
                p.invulnTimer = 0.95;
                p.y = plat.y;
                p.vy = JUMP_VY;
                p.airReady = true;
                r.shake = 5;
                spawnBurst(r, p.x, p.y + 12, 14, ['#9cf0ff', '#ffffff', '#ffe566'], 200, 5.5);
                spawnPopup(r, p.x, p.y + 38, 'PERISAI!', '#9cf0ff');
                r.emit('sound', 'awan-zap');
              } else {
                p.vy = -250;
                p.hurtTimer = 0.42;
                p.invulnTimer = 0.65;
                r.combo = 0;
                r.feverTimer = 0;
                r.feverCharge = 0;
                r.shake = 7;
                spawnBurst(r, p.x, p.y + 10, 14, ['#ffe659', '#9966ff', '#ffffff'], 220, 5);
                spawnPopup(r, p.x, p.y + 36, 'ZAP!', '#ffe659');
                r.emit('sound', 'awan-zap');
              }
            }
            break;
          }

          // Mendarat aman!
          p.y = plat.y;
          p.airReady = true;
          plat.bounceAnim = 1;

          if (plat.type === 'superspring') {
            p.vy = SUPER_SPRING_VY;
            p.sx = 1.44;
            p.sy = 0.6;
            p.happyTimer = 0.75;
            p.invulnTimer = Math.max(p.invulnTimer, 0.72);
            r.combo += 2;
            if (r.combo > r.maxCombo) r.maxCombo = r.combo;
            const bonus = 140 + r.combo * 30;
            addScore(r, bonus);
            addFeverCharge(r, 3);
            r.shake = 6;
            spawnBurst(r, p.x, plat.y + 10, 20, ['#ffe066', '#ff6b9d', '#5ce1ff', '#ffffff'], 250, 6.2);
            spawnPopup(r, p.x, plat.y + 46, 'PEGAS SUPER! x' + r.combo, '#ffe066');
            r.emit('sound', 'awan-spring');
          } else if (plat.type === 'spring') {
            p.vy = SPRING_VY;
            p.sx = 1.38;
            p.sy = 0.65;
            p.happyTimer = 0.55;
            r.combo++;
            if (r.combo > r.maxCombo) r.maxCombo = r.combo;
            const bonus = 80 + r.combo * 25;
            addScore(r, bonus);
            addFeverCharge(r, 2);
            r.shake = 4.5;
            spawnBurst(r, p.x, plat.y + 8, 14, ['#ff6b6b', '#ffd93d', '#ffffff'], 210, 5.5);
            spawnPopup(r, p.x, plat.y + 42, r.combo >= 2 ? 'PEGAS x' + r.combo + '!' : 'PEGAS!', '#ffe066');
            r.emit('sound', 'awan-spring');
          } else if (plat.type === 'fastmoving') {
            p.vy = Math.round(JUMP_VY * 1.05);
            p.sx = 1.28;
            p.sy = 0.74;
            addScore(r, 35);
            addFeverCharge(r, 1);
            spawnBurst(r, p.x, plat.y + 6, 10, ['#5ce1ff', '#ffe066', '#ffffff'], 155, 4.8);
            spawnPopup(r, p.x, plat.y + 36, 'KILAT +35', '#7ef2ff');
            r.emit('sound', 'awan-jump');
          } else if (plat.type === 'fragile') {
            p.vy = JUMP_VY;
            p.sx = 1.24;
            p.sy = 0.78;
            plat.broken = true;
            r.combo = 0;
            r.shake = 3;
            spawnBurst(r, plat.x, plat.y, 12, ['#d9b48f', '#b38b66', '#f2dfc7'], 175, 6, { gravity: 580 });
            r.emit('sound', 'awan-break');
          } else if (plat.type === 'ice') {
            p.vy = JUMP_VY;
            p.sx = 1.24;
            p.sy = 0.78;
            p.iceTimer = 0.55;
            r.combo = 0;
            spawnBurst(r, p.x, plat.y + 4, 8, ['#d8f8ff', '#8be4ff', '#ffffff'], 135, 4.5);
            r.emit('sound', 'awan-jump');
          } else {
            p.vy = JUMP_VY;
            p.sx = 1.26;
            p.sy = 0.76;
            r.combo = 0;
            spawnBurst(r, p.x, plat.y + 4, 6, ['#ffffff', '#d6f2ff'], 110, 4.5, { gravity: 140 });
            r.emit('sound', 'awan-jump');
          }
          break;
        }
      }
    }

    // Cek sentuh Awan Petir saat melintas naik / samping
    if (p.invulnTimer <= 0 && !p.power) {
      for (const plat of w.platforms) {
        if (plat.type !== 'storm' || stormState(plat, r.time) !== 'zap') continue;
        if (
          Math.abs(wrapDeltaX(p.x, plat.x)) <= plat.w * 0.44 + 10 &&
          p.y + PLAYER_R * 1.4 >= plat.y - 10 &&
          p.y <= plat.y + 18
        ) {
          if (p.shield) {
            p.shield = false;
            p.invulnTimer = 0.95;
            p.vy = Math.max(p.vy, 540);
            r.shake = 5;
            spawnPopup(r, p.x, p.y + 38, 'PERISAI!', '#9cf0ff');
            r.emit('sound', 'awan-zap');
          } else {
            p.vy = -240;
            p.hurtTimer = 0.4;
            p.invulnTimer = 0.65;
            r.combo = 0;
            r.feverTimer = 0;
            r.feverCharge = 0;
            r.shake = 6.5;
            spawnPopup(r, p.x, p.y + 36, 'ZAP!', '#ffe659');
            r.emit('sound', 'awan-zap');
          }
          break;
        }
      }
    }

    // Drone Langit: injak dari atas untuk memantul tinggi, bahaya dari samping/bawah
    for (const d of w.drones) {
      if (!d.alive) continue;
      const dx = wrapDeltaX(p.x, d.x);
      const dy = (p.y + PLAYER_R) - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= d.r + PLAYER_R + 4) {
        if (p.power === 'rocket' || p.power === 'propeller') {
          d.alive = false;
          r.combo++;
          if (r.combo > r.maxCombo) r.maxCombo = r.combo;
          const pts = 180 + r.combo * 40;
          addScore(r, pts);
          addFeverCharge(r, 2);
          spawnBurst(r, d.x, d.y, 16, ['#ff8f5c', '#ffd93d', '#ffffff'], 230, 5.5);
          spawnPopup(r, d.x, d.y + 28, '+' + Math.round(pts * r.diff.scoreMult * (r.feverTimer > 0 ? 2 : 1)), '#ffe066');
          r.emit('sound', 'awan-stomp');
        } else if (p.vy <= 90 && p.y >= d.y - 6) {
          // Injak dari atas!
          d.alive = false;
          p.vy = STOMP_VY;
          p.airReady = true;
          p.sx = 1.35;
          p.sy = 0.68;
          p.happyTimer = 0.55;
          r.combo++;
          if (r.combo > r.maxCombo) r.maxCombo = r.combo;
          const pts = 180 + r.combo * 40;
          addScore(r, pts);
          addFeverCharge(r, 2);
          r.shake = 5.5;
          spawnBurst(r, d.x, d.y, 18, ['#ff6b6b', '#ffe066', '#66e3ff', '#ffffff'], 240, 6);
          spawnPopup(r, d.x, d.y + 32, 'INJAK! +' + Math.round(pts * r.diff.scoreMult * (r.feverTimer > 0 ? 2 : 1)), '#ffe066');
          r.emit('sound', 'awan-stomp');
        } else if (p.invulnTimer <= 0) {
          if (p.shield) {
            p.shield = false;
            d.alive = false;
            p.invulnTimer = 0.95;
            p.vy = Math.max(p.vy, 540);
            r.shake = 5;
            spawnBurst(r, d.x, d.y, 14, ['#9cf0ff', '#ffffff'], 200, 5.5);
            spawnPopup(r, p.x, p.y + 36, 'PERISAI!', '#9cf0ff');
            r.emit('sound', 'awan-zap');
          } else {
            p.vy = -240;
            p.vx = dx > 0 ? -210 : 210;
            p.hurtTimer = 0.42;
            p.invulnTimer = 0.7;
            r.combo = 0;
            r.feverTimer = 0;
            r.feverCharge = 0;
            r.shake = 7;
            spawnBurst(r, p.x, p.y + 12, 12, ['#ff5c5c', '#ffd93d'], 190, 5);
            spawnPopup(r, p.x, p.y + 36, 'ADUH!', '#ff8585');
            r.emit('sound', 'awan-zap');
          }
        }
      }
    }

    // Magnet Bintang & Koin sementara saat Mode Roket Bintang (Cloud Fever) aktif
    if (r.feverTimer > 0) {
      const pullSpeed = 480 * dt;
      for (const st of w.stars) {
        if (st.collected) continue;
        const dx = wrapDeltaX(st.x, p.x);
        const dy = (p.y + PLAYER_R) - st.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4 && dist <= MAGNET_RADIUS) {
          st.x = wrapX(st.x + (dx / dist) * pullSpeed);
          st.y += (dy / dist) * pullSpeed;
        }
      }
      for (const c of w.coins) {
        if (c.collected) continue;
        const dx = wrapDeltaX(c.x, p.x);
        const dy = (p.y + PLAYER_R) - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4 && dist <= MAGNET_RADIUS) {
          c.x = wrapX(c.x + (dx / dist) * pullSpeed);
          c.y += (dy / dist) * pullSpeed;
        }
      }
    }

    // 3 Bintang Langit
    for (const st of w.stars) {
      if (st.collected) continue;
      if (Math.hypot(wrapDeltaX(p.x, st.x), (p.y + PLAYER_R) - st.y) <= (r.feverTimer > 0 ? 42 : 34)) {
        st.collected = true;
        r.starsCollected++;
        r.combo++;
        if (r.combo > r.maxCombo) r.maxCombo = r.combo;
        const pts = 250 + r.combo * 30;
        addScore(r, pts);
        addFeverCharge(r, 2);
        p.happyTimer = 0.5;
        spawnBurst(r, st.x, st.y, 18, ['#ffe259', '#fff8c4', '#ff9f43'], 230, 6);
        spawnPopup(r, st.x, st.y + 24, 'BINTANG ' + r.starsCollected + '/3!', '#ffe45e');
        r.emit('sound', 'awan-star');
      }
    }

    // Koin langit
    for (const c of w.coins) {
      if (c.collected) continue;
      if (Math.hypot(wrapDeltaX(p.x, c.x), (p.y + PLAYER_R) - c.y) <= (r.feverTimer > 0 ? 34 : 27)) {
        c.collected = true;
        addScore(r, 40);
        addFeverCharge(r, 1);
        spawnBurst(r, c.x, c.y, 6, ['#ffe45e', '#ffffff'], 115, 4, { gravity: 120 });
        r.emit('sound', 'coin');
      }
    }

    // Power-up langit
    for (const pw of w.powerups) {
      if (pw.collected) continue;
      if (Math.hypot(wrapDeltaX(p.x, pw.x), (p.y + PLAYER_R) - pw.y) <= 32) {
        pw.collected = true;
        addScore(r, 120);
        if (pw.type === 'propeller') {
          p.power = 'propeller';
          p.powerTimer = PROPELLER_TIME;
          p.airReady = true;
          p.happyTimer = 0.8;
          spawnBurst(r, pw.x, pw.y, 14, ['#4ce0ff', '#ff5c77', '#ffe066'], 200, 5.5);
          spawnPopup(r, pw.x, pw.y + 28, 'BALING-BALING!', '#7ee8ff');
          r.emit('sound', 'powerup');
        } else if (pw.type === 'rocket') {
          p.power = 'rocket';
          p.powerTimer = ROCKET_TIME;
          p.airReady = true;
          p.happyTimer = 1.0;
          r.shake = 6;
          spawnBurst(r, pw.x, pw.y, 20, ['#ff5733', '#ffe156', '#ffffff'], 260, 6.5);
          spawnPopup(r, pw.x, pw.y + 30, 'ROKET AWAN!', '#ffd15c');
          r.emit('sound', 'awan-rocket');
        } else if (pw.type === 'shield') {
          p.shield = true;
          spawnBurst(r, pw.x, pw.y, 14, ['#9cf0ff', '#ffffff', '#63c5ff'], 185, 5.5);
          spawnPopup(r, pw.x, pw.y + 28, 'PERISAI AWAN!', '#9cf0ff');
          r.emit('sound', 'powerup');
        }
      }
    }

    // Skor ketinggian & kamera dinamis (kamera naik mengikuti puncak tertinggi)
    if (p.y > r.maxAlt) {
      r.maxAlt = p.y;
      r.altScore = Math.round(((r.maxAlt - 120) * 0.25) * r.diff.scoreMult);
      r.score = Math.max(0, Math.round(r.scoreBase + r.altScore));
    }

    const desiredCam = clamp(p.y - H * 0.44, 0, Math.max(0, r.goalY - H * 0.68));
    if (desiredCam > r.camTargetY) r.camTargetY = desiredCam;
    r.camY += (r.camTargetY - r.camY) * Math.min(1, 9.5 * dt);

    // Update partikel & popup
    for (let i = r.particles.length - 1; i >= 0; i--) {
      const pt = r.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        r.particles.splice(i, 1);
        continue;
      }
      pt.vy -= (pt.gravity || 0) * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.vrot) pt.rot = (pt.rot || 0) + pt.vrot * dt;
    }
    for (let i = r.popups.length - 1; i >= 0; i--) {
      const pop = r.popups[i];
      pop.life -= dt;
      pop.y += 42 * dt;
      if (pop.life <= 0) r.popups.splice(i, 1);
    }

    // Cek kemenangan: mencapai Gerbang Puncak Awan!
    if (p.y >= r.goalY - 12) {
      r.done = true;
      const stars = r.starsCollected >= 3 ? 3 : r.starsCollected >= 2 ? 2 : 1;
      const summitBonus = 300 + r.level * 25 + r.starsCollected * 150;
      addScore(r, summitBonus);
      spawnBurst(r, p.x, r.goalY + 20, 26, ['#ffe259', '#5ce1ff', '#ff7eb6', '#72f5a8', '#ffffff'], 280, 6.5);
      r.result = {
        result: 'win',
        stars,
        score: r.score,
        title: 'Puncak ' + r.level + ' Ditaklukkan!',
        message: 'Bintang Langit ' + r.starsCollected + '/3 · Skor ' + r.score + (r.diff.id === 'hard' ? ' (Bonus Badai 1,35×)' : '') + '.',
      };
      r.emit('finish', r.result);
      return;
    }

    // Cek kekalahan: jatuh ke bawah layar
    if (p.y < r.camY - 48) {
      r.done = true;
      r.result = {
        result: 'lose',
        stars: 0,
        score: Math.max(0, Math.round(r.score)),
        title: 'Piko Terjatuh!',
        message: 'Mencapai ' + Math.min(99, Math.max(0, Math.round(((r.maxAlt - 90) / (r.goalY - 90)) * 100))) + '% ketinggian di ' + r.levelDef.name + '.',
      };
      r.emit('finish', r.result);
    }
  }

  /* ---------- Antarmuka & Renderer ---------- */

  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'awan-jump':   [['sine', 330, 560, 0.11, 0.24, 0], ['triangle', 520, 740, 0.08, 0.14, 0.03]],
      'awan-spring': [['triangle', 260, 880, 0.18, 0.28, 0], ['sine', 660, 1180, 0.16, 0.18, 0.05]],
      'awan-dash':   [['noise', 900, 2800, 0.13, 0.26, 0], ['sine', 480, 960, 0.12, 0.22, 0]],
      'awan-break':  [['noise', 1800, 420, 0.12, 0.34, 0], ['triangle', 240, 110, 0.11, 0.22, 0]],
      'awan-star':   [['sine', 1047, 1047, 0.1, 0.2, 0], ['triangle', 1319, 1319, 0.12, 0.18, 0.06], ['sine', 1568, 1760, 0.18, 0.2, 0.12]],
      'awan-rocket': [['noise', 320, 1600, 0.35, 0.34, 0], ['sawtooth', 160, 520, 0.28, 0.16, 0]],
      'awan-stomp':  [['triangle', 220, 680, 0.13, 0.28, 0], ['square', 660, 990, 0.1, 0.13, 0.04]],
      'awan-zap':    [['sawtooth', 540, 130, 0.22, 0.22, 0], ['noise', 3200, 600, 0.18, 0.3, 0]],
      'awan-fever':  [['sine', 523, 784, 0.12, 0.22, 0], ['triangle', 784, 1175, 0.16, 0.22, 0.06], ['sine', 1175, 1568, 0.22, 0.24, 0.12]],
    });
  }

  /* Pembantu warna langit dinamis (Pagi Pastel -> Senja -> Aurora -> Stratosfer) */
  const SKY_STOPS = [
    { top: [78, 178, 245], mid: [154, 218, 255], bot: [232, 248, 255] }, // Pagi pastel
    { top: [120, 98, 198], mid: [242, 146, 128], bot: [255, 214, 148] }, // Senja keemasan
    { top: [26, 32, 92],   mid: [42, 74, 132],   bot: [34, 96, 116] },   // Pita aurora
    { top: [9, 13, 44],    mid: [22, 28, 84],    bot: [42, 34, 102] },   // Stratosfer berbintang
  ];

  function lerpRgb(a, b, t) {
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function skyColors(phase) {
    const scaled = clamp(phase, 0, 1) * (SKY_STOPS.length - 1);
    const idx = Math.min(SKY_STOPS.length - 2, Math.floor(scaled));
    const f = scaled - idx;
    const A = SKY_STOPS[idx];
    const B = SKY_STOPS[idx + 1];
    return {
      top: lerpRgb(A.top, B.top, f),
      mid: lerpRgb(A.mid, B.mid, f),
      bot: lerpRgb(A.bot, B.bot, f),
    };
  }

  function screenY(worldY, camY) {
    return H - (worldY - camY);
  }

  function drawStar5(ctx, x, y, r, fill, stroke) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI * 0.5 + (i * TAU) / 10;
      const rad = i % 2 ? r * 0.46 : r;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  function drawBackground(ctx, r, animTime) {
    const prog = clamp((r.camY / Math.max(1, r.goalY - H * 0.68)), 0, 1);
    const phase = clamp(r.levelDef.baseSky * 0.72 + prog * (1 - r.levelDef.baseSky * 0.55), 0, 1);
    const cols = skyColors(phase);

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, cols.top);
    grad.addColorStop(0.55, cols.mid);
    grad.addColorStop(1, cols.bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Bintang stratosfer (muncul lembut sejak phase > 0.42)
    if (phase > 0.42) {
      const starAlpha = clamp((phase - 0.42) / 0.35, 0, 1);
      ctx.save();
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 113 + 37) % W);
        const sy = ((i * 179 + r.camY * 0.08) % (H + 20)) - 10;
        const tw = 0.45 + 0.55 * Math.sin(animTime * 2.6 + i * 1.7);
        ctx.globalAlpha = starAlpha * tw;
        ctx.fillStyle = i % 5 === 0 ? '#ffe794' : i % 3 === 0 ? '#a8f0ff' : '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, i % 7 === 0 ? 2.1 : 1.3, 0, TAU);
        ctx.fill();
      }
      // Planet cincin pastel di stratosfer tinggi
      if (phase > 0.68) {
        const pAlpha = clamp((phase - 0.68) / 0.24, 0, 0.85);
        ctx.globalAlpha = pAlpha;
        ctx.save();
        ctx.translate(382, 128 + (r.camY * 0.02) % 30);
        ctx.fillStyle = '#c9a6ff';
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.arc(-7, -7, 15, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#ffe596';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 2, 44, 10, -0.25, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Pita Aurora (terang di phase 0.45..0.95)
    if (phase > 0.44 && phase < 0.98) {
      const aAlpha = Math.sin(clamp((phase - 0.44) / 0.54, 0, 1) * Math.PI) * 0.34;
      ctx.save();
      ctx.globalAlpha = aAlpha;
      const bands = [
        { y: 160, amp: 24, col: '#48ffc5', w: 38, spd: 1.1 },
        { y: 240, amp: 30, col: '#b36eff', w: 46, spd: 0.85 },
        { y: 310, amp: 20, col: '#5be2ff', w: 30, spd: 1.35 },
      ];
      for (const b of bands) {
        ctx.strokeStyle = b.col;
        ctx.lineWidth = b.w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = -20; x <= W + 20; x += 24) {
          const y = b.y + Math.sin(x * 0.014 + animTime * b.spd) * b.amp;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Matahari pagi / senja (phase < 0.65)
    if (phase < 0.65) {
      const sunAlpha = clamp(1 - phase / 0.65, 0, 1);
      ctx.save();
      ctx.globalAlpha = sunAlpha * 0.85;
      const sunY = 120 + phase * 180;
      const sunGrad = ctx.createRadialGradient(92, sunY, 12, 92, sunY, 82);
      sunGrad.addColorStop(0, phase > 0.25 ? '#ffe082' : '#fffbe0');
      sunGrad.addColorStop(0.5, phase > 0.25 ? 'rgba(255, 174, 96, 0.45)' : 'rgba(255, 245, 190, 0.45)');
      sunGrad.addColorStop(1, 'rgba(255, 245, 190, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(92, sunY, 82, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Pulau melayang paralaks di zona langit bawah
    if (phase < 0.5) {
      const islAlpha = clamp(1 - phase / 0.5, 0, 0.72);
      ctx.save();
      ctx.globalAlpha = islAlpha;
      for (let i = 0; i < 3; i++) {
        const ix = (i * 185 + 72) % (W - 40);
        const iy = H - ((i * 230 + 140 - r.camY * 0.16) % (H + 220)) + 40;
        ctx.fillStyle = '#97c9b6';
        ctx.beginPath();
        ctx.ellipse(ix, iy, 36, 11, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#c7a483';
        ctx.beginPath();
        ctx.moveTo(ix - 30, iy + 2);
        ctx.lineTo(ix, iy + 30);
        ctx.lineTo(ix + 30, iy + 2);
        ctx.closePath();
        ctx.fill();
        // Pohon mungil di pulau
        ctx.fillStyle = '#5eb88a';
        ctx.beginPath();
        ctx.arc(ix - 10, iy - 12, 9, 0, TAU);
        ctx.arc(ix + 8, iy - 10, 7, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Lapisan awan kapas paralaks lembut
    const cloudAlpha = clamp(0.42 - phase * 0.34, 0.06, 0.42);
    ctx.save();
    ctx.globalAlpha = cloudAlpha;
    ctx.fillStyle = phase > 0.25 && phase < 0.58 ? '#ffe2c2' : '#ffffff';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 117 + animTime * (10 + (i % 3) * 5)) % (W + 120)) - 60;
      const cy = ((i * 131 + r.camY * 0.22) % (H + 100)) - 50;
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, TAU);
      ctx.arc(cx + 20, cy + 5, 16, 0, TAU);
      ctx.arc(cx - 20, cy + 6, 15, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Garis hembusan angin samping jika aktif
    if (Math.abs(r.windForce) > 12) {
      const dir = r.windForce > 0 ? 1 : -1;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const wx = ((animTime * 260 * dir + i * 97) % (W + 120) + (W + 120)) % (W + 120) - 60;
        const wy = 90 + i * 86;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + dir * 48, wy);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawWindZone(ctx, wz, camY, time) {
    const topY = screenY(wz.y + wz.h, camY);
    const botY = screenY(wz.y, camY);
    if (botY < -40 || topY > H + 40) return;

    ctx.save();
    const grad = ctx.createLinearGradient(0, botY, 0, topY);
    grad.addColorStop(0, 'rgba(130, 232, 255, 0.04)');
    grad.addColorStop(0.5, 'rgba(154, 240, 255, 0.22)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
    ctx.fillStyle = grad;
    ctx.fillRect(wz.x - wz.w * 0.5, topY, wz.w, wz.h);

    ctx.strokeStyle = 'rgba(218, 252, 255, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const lx = wz.x - wz.w * 0.32 + i * (wz.w * 0.21);
      const offset = ((time * 165 + i * 52 + wz.phase * 30) % wz.h);
      const sy = botY - offset;
      ctx.beginPath();
      ctx.moveTo(lx + Math.sin(time * 6 + i) * 3, sy);
      ctx.lineTo(lx - Math.sin(time * 6 + i) * 3, Math.max(topY, sy - 34));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlatform(ctx, plat, camY, time) {
    if (plat.broken) return;
    const sy = screenY(plat.y, camY) + plat.bounceAnim * 6;
    if (sy < -70 || sy > H + 70) return;
    const hw = plat.w * 0.5;

    ctx.save();
    ctx.translate(plat.x, sy);

    if (plat.type === 'summit') {
      // Gerbang Puncak Awan yang megah
      const glow = ctx.createRadialGradient(0, -44, 12, 0, -44, 118);
      glow.addColorStop(0, 'rgba(255, 238, 138, 0.65)');
      glow.addColorStop(0.6, 'rgba(122, 224, 255, 0.24)');
      glow.addColorStop(1, 'rgba(255, 238, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -44, 118, 0, TAU);
      ctx.fill();

      // Gapura pelangi-emas
      ctx.strokeStyle = '#ffd242';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, -10, 62, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#fff9d6';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -10, 62, Math.PI, 0);
      ctx.stroke();

      // Tiang & bintang puncak
      ctx.fillStyle = '#fff5cc';
      ctx.strokeStyle = '#996400';
      ctx.lineWidth = 2.2;
      ctx.fillRect(-68, -14, 12, 22);
      ctx.strokeRect(-68, -14, 12, 22);
      ctx.fillRect(56, -14, 12, 22);
      ctx.strokeRect(56, -14, 12, 22);
      drawStar5(ctx, 0, -76 + Math.sin(time * 4) * 3, 16, '#ffe14d', '#8c5a00');

      // Teras awan emas lebar
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#c98b00';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-hw, -2, plat.w, 22, 11) : ctx.rect(-hw, -2, plat.w, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe994';
      ctx.fillRect(-hw + 12, 0, plat.w - 24, 6);

      ctx.font = '700 11px "Lexend", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#805200';
      ctx.fillText('GERBANG PUNCAK', 0, 14);
      ctx.restore();
      return;
    }

    if (plat.type === 'fragile') {
      // Batu Rapuh retak
      ctx.fillStyle = '#d9b58c';
      ctx.strokeStyle = '#5c4128';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-hw + 5, 0);
      ctx.lineTo(hw - 5, 0);
      ctx.lineTo(hw, 8);
      ctx.lineTo(hw - 6, 17);
      ctx.lineTo(-hw + 6, 17);
      ctx.lineTo(-hw, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Retakan
      ctx.strokeStyle = '#6e4c2e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.25, 1);
      ctx.lineTo(-hw * 0.12, 9);
      ctx.lineTo(-hw * 0.22, 16);
      ctx.moveTo(hw * 0.18, 1);
      ctx.lineTo(hw * 0.08, 10);
      ctx.lineTo(hw * 0.24, 15);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (plat.type === 'ice') {
      // Awan Es berkilau dengan es runcing di bawah
      ctx.fillStyle = '#a8ecff';
      ctx.strokeStyle = '#156d94';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-hw + 6, 0);
      ctx.lineTo(hw - 6, 0);
      ctx.quadraticCurveTo(hw, 0, hw, 8);
      ctx.lineTo(hw - 8, 15);
      ctx.lineTo(hw - 16, 23);
      ctx.lineTo(hw - 26, 15);
      ctx.lineTo(0, 24);
      ctx.lineTo(-hw + 24, 15);
      ctx.lineTo(-hw + 14, 22);
      ctx.lineTo(-hw + 6, 14);
      ctx.lineTo(-hw, 8);
      ctx.quadraticCurveTo(-hw, 0, -hw + 6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.fillRect(-hw + 9, 2, plat.w - 18, 4);
      ctx.restore();
      return;
    }

    if (plat.type === 'storm') {
      const st = stormState(plat, time);
      const isZap = st === 'zap';
      const isWarn = st === 'warn';
      ctx.fillStyle = isZap ? '#463175' : isWarn && Math.floor(time * 16) % 2 ? '#614a94' : '#4a4e69';
      ctx.strokeStyle = isZap ? '#ffe852' : isWarn ? '#ffd454' : '#22223b';
      ctx.lineWidth = isZap ? 2.8 : 2.2;
      ctx.beginPath();
      ctx.arc(-hw + 14, 7, 11, 0, TAU);
      ctx.arc(0, 5, 14, 0, TAU);
      ctx.arc(hw - 14, 7, 11, 0, TAU);
      ctx.fill();
      ctx.stroke();
      if (isZap || isWarn) {
        ctx.strokeStyle = isZap ? '#fff36b' : 'rgba(255, 224, 92, 0.8)';
        ctx.lineWidth = isZap ? 2.8 : 1.8;
        for (const ox of [-hw * 0.42, 0, hw * 0.42]) {
          ctx.beginPath();
          ctx.moveTo(ox - 3, -6);
          ctx.lineTo(ox + 4, 2);
          ctx.lineTo(ox - 2, 4);
          ctx.lineTo(ox + 5, 16);
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    // Awan Kapas (solid), Awan Meluncur (moving), Awan Geser Cepat (fastmoving), Jamur Pegas (spring), atau Awan Pegas Super (superspring)
    const isMoving = plat.type === 'moving';
    const isFast = plat.type === 'fastmoving';
    const isSuper = plat.type === 'superspring';
    ctx.fillStyle = isFast ? '#b8f7ff' : isSuper ? '#fff4cc' : isMoving ? '#d6fff4' : '#ffffff';
    ctx.strokeStyle = isFast ? '#0a7096' : isSuper ? '#b57400' : isMoving ? '#0f7368' : '#24669c';
    ctx.lineWidth = isFast || isSuper ? 2.5 : 2.2;

    // Bentuk awan kapsul empuk
    ctx.beginPath();
    ctx.arc(-hw + 12, 8, 10, Math.PI * 0.5, Math.PI * 1.5);
    ctx.lineTo(hw - 12, -2);
    ctx.arc(hw - 12, 8, 10, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();

    // Bayangan bawah pastel
    ctx.fillStyle = isFast ? '#67dbff' : isSuper ? '#ffd86b' : isMoving ? '#9cf0dc' : '#cdeaff';
    ctx.beginPath();
    ctx.arc(-hw + 12, 10, 7, Math.PI * 0.5, Math.PI * 1.2);
    ctx.lineTo(hw - 12, 10);
    ctx.arc(hw - 12, 10, 7, -Math.PI * 0.2, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-hw + 12, 8, 10, Math.PI * 0.5, Math.PI * 1.5);
    ctx.lineTo(hw - 12, -2);
    ctx.arc(hw - 12, 8, 10, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.stroke();

    if (isMoving || isFast) {
      // Panah meluncur (ganda untuk Awan Geser Cepat)
      ctx.fillStyle = isFast ? '#0c7fa8' : '#158a7c';
      const offsets = isFast ? [-18, -9, 9, 18] : [-12, 12];
      for (const ox of offsets) {
        const dir = ox < 0 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(ox, 8);
        ctx.lineTo(ox - dir * 6, 4);
        ctx.lineTo(ox - dir * 6, 12);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (plat.type === 'spring' || isSuper) {
      // Jamur Pegas (merah-koral) atau Awan Pegas Super (emas ganda berkilau)
      const lift = plat.bounceAnim * (isSuper ? 8 : 5);
      ctx.fillStyle = isSuper ? '#ffe999' : '#fff2cf';
      ctx.strokeStyle = isSuper ? '#8c5300' : '#6e231c';
      ctx.lineWidth = 1.9;
      ctx.fillRect(-8, -12 - lift, 16, 11 + lift);
      ctx.strokeRect(-8, -12 - lift, 16, 11 + lift);
      if (isSuper) {
        // Kumparan pegas emas ganda
        ctx.strokeStyle = '#d98a00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, -4 - lift * 0.4);
        ctx.lineTo(8, -7 - lift * 0.6);
        ctx.moveTo(-8, -9 - lift * 0.8);
        ctx.lineTo(8, -11 - lift);
        ctx.stroke();
      }
      ctx.fillStyle = isSuper ? '#ffb81c' : '#ff5454';
      ctx.beginPath();
      ctx.arc(0, -11 - lift, isSuper ? 18 : 16, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-7, -17 - lift, 3, 0, TAU);
      ctx.arc(0, -21 - lift, 3.4, 0, TAU);
      ctx.arc(7, -17 - lift, 2.8, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawDrone(ctx, d, camY, time) {
    if (!d.alive) return;
    const sy = screenY(d.y, camY) + Math.sin(time * 6 + d.phase) * 3.5;
    if (sy < -50 || sy > H + 50) return;

    ctx.save();
    ctx.translate(d.x, sy);
    // Baling-baling kecil atas
    const span = 18 * Math.max(0.25, Math.abs(Math.cos(time * 28 + d.phase)));
    ctx.fillStyle = '#9be8ff';
    ctx.strokeStyle = '#16364f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-span * 0.55, -20, span * 0.55, 3, 0, 0, TAU);
    ctx.ellipse(span * 0.55, -20, span * 0.55, 3, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2d3a54';
    ctx.fillRect(-2, -19, 4, 7);

    // Bantalan injak hijau di atas kepala (penanda jelas bisa diinjak!)
    ctx.fillStyle = '#53e394';
    ctx.strokeStyle = '#144d2d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -11, 13, 5, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Badan drone merah-gelap
    ctx.fillStyle = '#e84855';
    ctx.strokeStyle = '#33121b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 13.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Visor mata bercahaya
    ctx.fillStyle = '#1e1b2e';
    ctx.beginPath();
    ctx.ellipse(0, 1, 12, 6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(-4.5, 1, 2.7, 0, TAU);
    ctx.arc(4.5, 1, 2.7, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPowerup(ctx, pw, camY, time) {
    if (pw.collected) return;
    const sy = screenY(pw.y, camY) + Math.sin(time * 4.5 + pw.phase) * 5;
    if (sy < -40 || sy > H + 40) return;

    ctx.save();
    ctx.translate(pw.x, sy);
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 24);
    halo.addColorStop(0, pw.type === 'rocket' ? 'rgba(255,180,70,0.65)' : pw.type === 'shield' ? 'rgba(120,230,255,0.65)' : 'rgba(255,120,165,0.6)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, TAU);
    ctx.fill();

    if (pw.type === 'propeller') {
      ctx.fillStyle = '#ff5c77';
      ctx.strokeStyle = '#381222';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 6, 12, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4ce0ff';
      ctx.beginPath();
      ctx.ellipse(-9, -8, 9, 3, 0, 0, TAU);
      ctx.ellipse(9, -8, 9, 3, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (pw.type === 'rocket') {
      ctx.rotate(Math.sin(time * 5) * 0.12);
      ctx.fillStyle = '#ff4d4d';
      ctx.strokeStyle = '#4a1212';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 12);
      ctx.lineTo(-8, -5);
      ctx.quadraticCurveTo(0, -17, 8, -5);
      ctx.lineTo(8, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(0, -1, 4, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(118, 228, 255, 0.45)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-5, -5, 3.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCanvasHud(ctx, r, animTime) {
    // 3 Slot Bintang Langit di kiri atas
    ctx.save();
    ctx.fillStyle = 'rgba(10, 38, 68, 0.42)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(12, 12, 108, 34, 17) : ctx.rect(12, 12, 108, 34);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const lit = i < r.starsCollected;
      drawStar5(ctx, 32 + i * 33, 29, 11.5, lit ? '#ffe047' : 'rgba(255,255,255,0.22)', lit ? '#996400' : 'rgba(255,255,255,0.5)');
    }

    // Indikator Mode Roket Bintang (Cloud Fever) / Power-up aktif / Perisai
    let badgeY = 56;
    if (r.feverTimer > 0) {
      const frac = clamp(r.feverTimer / FEVER_TIME, 0, 1);
      const hue = (animTime * 220) % 360;
      ctx.fillStyle = 'rgba(18, 22, 64, 0.72)';
      ctx.fillRect(14, badgeY, 126, 20);
      ctx.fillStyle = 'hsl(' + hue + ', 92%, 62%)';
      ctx.fillRect(16, badgeY + 2, 122 * frac, 16);
      ctx.font = '700 10px "Lexend", sans-serif';
      ctx.fillStyle = '#1d1438';
      ctx.textAlign = 'center';
      ctx.fillText('ROKET BINTANG 2×', 77, badgeY + 13.5);
      badgeY += 24;
    } else if (r.feverCharge > 0) {
      const frac = clamp(r.feverCharge / FEVER_CHARGE_MAX, 0, 1);
      ctx.fillStyle = 'rgba(10, 38, 68, 0.45)';
      ctx.fillRect(14, badgeY, 104, 10);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(16, badgeY + 2, 100 * frac, 6);
      badgeY += 15;
    }
    if (r.player.power) {
      const maxT = r.player.power === 'rocket' ? ROCKET_TIME : PROPELLER_TIME;
      const frac = clamp(r.player.powerTimer / maxT, 0, 1);
      ctx.fillStyle = 'rgba(10, 38, 68, 0.5)';
      ctx.fillRect(14, badgeY, 104, 14);
      ctx.fillStyle = r.player.power === 'rocket' ? '#ff8b3d' : '#4ce0ff';
      ctx.fillRect(16, badgeY + 2, 100 * frac, 10);
      badgeY += 20;
    }
    if (r.player.shield) {
      ctx.fillStyle = 'rgba(22, 112, 168, 0.65)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(12, badgeY, 84, 22, 11) : ctx.rect(12, badgeY, 84, 22);
      ctx.fill();
      ctx.font = '700 11px "Lexend", sans-serif';
      ctx.fillStyle = '#dff9ff';
      ctx.textAlign = 'left';
      ctx.fillText('PERISAI', 24, badgeY + 15);
    }

    // Lencana Kombo Udara & Ujian Babak di tengah atas
    if (r.feverTimer > 0 || r.combo >= 2) {
      const pop = 1 + Math.sin(animTime * 14) * 0.06;
      ctx.save();
      ctx.translate(W * 0.5, 30);
      ctx.scale(pop, pop);
      ctx.fillStyle = r.feverTimer > 0 ? 'rgba(66, 24, 118, 0.78)' : 'rgba(18, 32, 74, 0.62)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-72, -16, 144, 30, 15) : ctx.rect(-72, -16, 144, 30);
      ctx.fill();
      ctx.font = '700 13.5px "Bungee", "Lexend", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe45e';
      ctx.fillText(r.feverTimer > 0 ? 'FEVER 2× · x' + Math.max(2, r.combo) : 'KOMBO x' + r.combo, 0, 5);
      ctx.restore();
    } else if (r.levelDef.boss) {
      ctx.fillStyle = 'rgba(112, 54, 10, 0.65)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(W * 0.5 - 66, 14, 132, 24, 12) : ctx.rect(W * 0.5 - 66, 14, 132, 24);
      ctx.fill();
      ctx.font = '700 11px "Lexend", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe580';
      ctx.fillText('★ UJIAN BABAK ' + (r.levelDef.chapter + 1), W * 0.5, 30);
    }

    // Indikator Angin Samping jika kencang
    if (Math.abs(r.windForce) > 22) {
      const dir = r.windForce > 0 ? '>>>' : '<<<';
      ctx.fillStyle = 'rgba(10, 38, 68, 0.45)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(W * 0.5 - 56, 52, 112, 22, 11) : ctx.rect(W * 0.5 - 56, 52, 112, 22);
      ctx.fill();
      ctx.font = '700 11px "Lexend", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#d4f6ff';
      ctx.fillText('ANGIN ' + dir, W * 0.5, 67);
    }

    // Bilah ketinggian mini di kanan atas
    const barX = W - 26;
    const barY = 24;
    const barH = 156;
    const altFrac = clamp((r.player.y - 90) / Math.max(1, r.goalY - 90), 0, 1);
    ctx.fillStyle = 'rgba(10, 38, 68, 0.42)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(barX - 5, barY, 10, barH, 5) : ctx.rect(barX - 5, barY, 10, barH);
    ctx.fill();
    ctx.fillStyle = '#53d6ff';
    const fillH = barH * altFrac;
    ctx.fillRect(barX - 3, barY + barH - fillH, 6, fillH);
    // Penanda posisi Piko
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0e4e85';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(barX, barY + barH - fillH, 6.5, 0, TAU);
    ctx.fill();
    ctx.stroke();
    drawStar5(ctx, barX, barY - 6, 7.5, '#ffe047', '#8a5a00');

    // Tombol DASH (Lompat Udara) di pojok kanan bawah kanvas
    const ready = r.player.airReady && !r.player.power;
    ctx.save();
    ctx.translate(DASH_BTN.x, DASH_BTN.y);
    const pulse = ready ? 1 + Math.sin(animTime * 7) * 0.045 : 0.94;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = ready ? 'rgba(42, 178, 255, 0.88)' : 'rgba(20, 48, 74, 0.45)';
    ctx.strokeStyle = ready ? '#ffffff' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, DASH_BTN.r, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Ikon sayap/panah ke atas + teks DASH
    ctx.fillStyle = ready ? '#ffffff' : 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(11, -4);
    ctx.lineTo(4, -4);
    ctx.lineTo(4, 3);
    ctx.lineTo(-4, 3);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-11, -4);
    ctx.closePath();
    ctx.fill();
    ctx.font = '700 10px "Lexend", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DASH', 0, 17);
    ctx.restore();

    ctx.restore();
  }

  /* ---------- Pemasangan Shell SUPIS ---------- */

  let round = createRound(1, 'normal');
  let activeDiff = 'normal';
  const pointer = { active: false, id: null, x: W * 0.5, downAt: 0, travel: 0, lastX: 0, lastY: 0 };

  function syncHud() {
    shell.setHud('level', round.level + '/' + LEVELS.length);
    shell.setHud('score', round.score);
    const pct = clamp(Math.round(((round.maxAlt - 90) / Math.max(1, round.goalY - 90)) * 100), 0, 100);
    shell.setHud('alt', (round.done && round.result && round.result.result === 'win' ? 100 : pct) + '%');
  }

  function startRound(level, diff) {
    activeDiff = diff || activeDiff || 'normal';
    pointer.active = false;
    pointer.id = null;
    round = createRound(level, activeDiff, (event, payload) => {
      if (event === 'sound' && Supis.sound) Supis.sound.play(payload);
      if (event === 'finish') {
        syncHud();
        shell.finish(payload);
      }
    });
    syncHud();
  }

  const shell = Supis.mount({
    id: 'lompat-awan',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'alt', label: 'Tinggi', value: '0%' },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Lompat Awan',
      text: 'Bantu Piko memantul naik, picu Mode Roket Bintang, dan taklukkan 50 puncak langit!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Badai' },
        ],
      },
    ],
    campaign: LEVELS,
    onStart({ level, options }) {
      startRound(level || 1, (options && options.diff) || 'normal');
    },
    onReady() {
      pointer.active = false;
      round = createRound(shell.level || 1, (shell.options && shell.options.diff) || activeDiff);
      syncHud();
    },
    onPause() {
      pointer.active = false;
    },
    onResume() {
      pointer.active = false;
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Lompat Awan');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  shell.onKey((code, info) => {
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') {
      return true;
    }
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!info || !info.repeat) triggerDash(round);
      return true;
    }
    return false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing') return;
    if (event.preventDefault) event.preventDefault();
    const pt = view.toLogical(event);
    if (Math.hypot(pt.x - DASH_BTN.x, pt.y - DASH_BTN.y) <= DASH_BTN.r + 12) {
      triggerDash(round);
      return;
    }
    if (canvas.setPointerCapture && event.pointerId !== undefined) {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (err) {
        /* abaikan bila pointer sudah lepas */
      }
    }
    pointer.active = true;
    pointer.id = event.pointerId;
    pointer.x = clamp(pt.x, 0, W);
    pointer.downAt = round.time;
    pointer.travel = 0;
    pointer.lastX = pt.x;
    pointer.lastY = pt.y;
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointer.active || (pointer.id !== null && event.pointerId !== pointer.id)) return;
    const pt = view.toLogical(event);
    pointer.travel += Math.hypot(pt.x - pointer.lastX, pt.y - pointer.lastY);
    pointer.lastX = pt.x;
    pointer.lastY = pt.y;
    pointer.x = clamp(pt.x, 0, W);
  });

  function releasePointer(event) {
    if (!pointer.active || (pointer.id !== null && event.pointerId !== pointer.id)) return;
    const quickTap = round.time - pointer.downAt < 0.22 && pointer.travel < 16;
    pointer.active = false;
    pointer.id = null;
    if (quickTap && shell.state === 'playing') triggerDash(round);
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', () => {
    pointer.active = false;
    pointer.id = null;
  });

  function getSkin() {
    if (Supis.skins && Supis.skins.data) {
      try {
        const s = Supis.skins.data('lompat-awan');
        if (s && s.draw) return s;
      } catch (err) {
        /* fallback */
      }
    }
    return null;
  }

  function render(now) {
    const t = now || round.time;
    const skin = getSkin();
    const camY = round.camY;

    ctx.save();
    if (round.shake > 0.2) {
      ctx.translate(Math.sin(t * 70) * round.shake, Math.cos(t * 58) * round.shake);
    }

    drawBackground(ctx, round, t);

    // Arus angin vertikal
    for (const wz of round.world.winds) drawWindZone(ctx, wz, camY, t);

    // Pijakan
    for (const plat of round.world.platforms) drawPlatform(ctx, plat, camY, t);

    // Koin langit
    for (const c of round.world.coins) {
      if (c.collected) continue;
      const cy = screenY(c.y, camY) + Math.sin(t * 5 + c.phase) * 3;
      if (cy < -20 || cy > H + 20) continue;
      ctx.fillStyle = '#ffd942';
      ctx.strokeStyle = '#996200';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(c.x, cy, 8, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff9cc';
      ctx.beginPath();
      ctx.arc(c.x - 2.4, cy - 2.4, 2.5, 0, TAU);
      ctx.fill();
    }

    // 3 Bintang Langit
    for (const st of round.world.stars) {
      if (st.collected) continue;
      const sy = screenY(st.y, camY) + Math.sin(t * 4 + st.phase) * 5;
      if (sy < -40 || sy > H + 40) continue;
      const halo = ctx.createRadialGradient(st.x, sy, 4, st.x, sy, 26);
      halo.addColorStop(0, 'rgba(255, 232, 92, 0.72)');
      halo.addColorStop(1, 'rgba(255, 232, 92, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(st.x, sy, 26, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.translate(st.x, sy);
      ctx.rotate(Math.sin(t * 2.5 + st.phase) * 0.2);
      drawStar5(ctx, 0, 0, 15, '#ffe14d', '#996200');
      ctx.restore();
    }

    // Power-up
    for (const pw of round.world.powerups) drawPowerup(ctx, pw, camY, t);

    // Drone Langit
    for (const d of round.world.drones) drawDrone(ctx, d, camY, t);

    // Partikel & jejak skin
    for (const pt of round.particles) {
      const py = screenY(pt.y, camY);
      if (py < -40 || py > H + 40) continue;
      const alpha = clamp(pt.life / pt.maxLife, 0, 1);
      if (pt.skinTrail && skin && skin.drawTrail) {
        const palCols = skin.trailColors || ['#ffffff'];
        skin.drawTrail(ctx, {
          x: pt.x,
          y: py,
          size: pt.size * (0.4 + alpha * 0.7),
          alpha: alpha * 0.85,
          rot: pt.rot || 0,
          color: pt.color || palCols[Math.abs(Math.floor(pt.x)) % palCols.length],
          rainbow: pt.rainbow,
        });
      } else {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color || '#ffffff';
        ctx.beginPath();
        ctx.arc(pt.x, py, pt.size * (0.45 + alpha * 0.55), 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    // Aura Pelangi & cincin magnet saat Mode Roket Bintang (Cloud Fever) aktif
    if (round.feverTimer > 0) {
      const p = round.player;
      const py = screenY(p.y + PLAYER_R, camY);
      const hue = (t * 240) % 360;
      ctx.save();
      const aura = ctx.createRadialGradient(p.x, py, 14, p.x, py, 46);
      aura.addColorStop(0, 'hsla(' + hue + ', 95%, 72%, 0.45)');
      aura.addColorStop(0.6, 'hsla(' + ((hue + 110) % 360) + ', 95%, 68%, 0.25)');
      aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, py, 46, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'hsla(' + ((hue + 50) % 360) + ', 98%, 74%, 0.7)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(p.x, py, 30 + Math.sin(t * 12) * 3, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Lingkaran kejut Lompat Udara
    if (round.dashFlash > 0) {
      const p = round.player;
      const py = screenY(p.y + PLAYER_R, camY);
      const frac = 1 - round.dashFlash / 0.32;
      ctx.save();
      ctx.globalAlpha = (1 - frac) * 0.75;
      ctx.strokeStyle = '#b4f2ff';
      ctx.lineWidth = 4 * (1 - frac) + 1;
      ctx.beginPath();
      ctx.arc(p.x, py, 20 + frac * 38, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Karakter Piko (termasuk salinan wrap-around di tepi layar agar mulus)
    const p = round.player;
    const py = screenY(p.y + PLAYER_R, camY);
    const drawAt = [p.x];
    if (p.x < 34) drawAt.push(p.x + W);
    if (p.x > W - 34) drawAt.push(p.x - W);
    for (const px of drawAt) {
      if (skin && skin.draw) {
        skin.draw(ctx, {
          x: px,
          y: py,
          vx: p.vx,
          vy: p.vy,
          sx: p.sx,
          sy: p.sy,
          facing: p.facing,
          time: t,
          airReady: p.airReady,
          power: p.power,
          shield: p.shield,
          combo: round.combo,
          happy: p.happyTimer > 0,
          hurt: p.invulnTimer > 0,
        });
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, PLAYER_R, 0, TAU);
        ctx.fill();
      }
    }

    // Popup skor melayang
    for (const pop of round.popups) {
      const pyPop = screenY(pop.y, camY);
      ctx.save();
      ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.font = '700 15px "Bungee", "Lexend", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(10, 32, 60, 0.78)';
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pyPop);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pyPop);
      ctx.restore();
    }

    ctx.restore();

    drawCanvasHud(ctx, round, t);
  }

  /* ---------- AI ----------
     Hitung awan mana yang masih terjangkau saat Piko turun, lalu geser ke titik mendaratnya.
     miss: titik mendarat bisa meleset sejauh ini (piksel), diacak tiap pantulan. every: jeda berpikir (detik).
     save: peluang ingat memakai Lompat Udara.
     stars: 0 hanya naik, 1 mengambil bintang yang dekat, 2 tidak melewatkan bintang, menginjak drone,
     dan memantul lagi di pegas yang sama untuk kombo. */
  const BRAIN = {
    easy: { every: 0.3, miss: 140, save: 0.3, stars: 0 },
    medium: { every: 0.13, miss: 66, save: 0.75, stars: 1 },
    hard: { every: 0.04, miss: 10, save: 1, stars: 2 },
  };
  const brain = { round: null, wait: 0, miss: 0, lastVy: 0, save: true, springs: 0, top: 0, since: 0, x: W / 2 };

  /** Detik sampai Piko turun melewati ketinggian y bila sekarang melaju ke atas secepat vy. */
  function fallTime(p, vy, y) {
    const inside = vy * vy + 2 * GRAVITY * (p.y - y);
    return inside < 0 ? -1 : (vy + Math.sqrt(inside)) / GRAVITY;
  }

  /** Pijakan terbaik yang masih terjangkau, atau null. */
  function chooseCloud(vy, stars) {
    const p = round.player;
    const star = stars > 1 && round.world.stars.find((item) => !item.collected && item.y > round.camY + 90 && item.y < round.camY + H);
    let best = null;
    for (const plat of round.world.platforms) {
      if (plat.broken || plat.y < round.camY + 6 || plat.y > round.camY + H) continue;
      const time = fallTime(p, vy, plat.y);
      if (time < 0.03) continue;
      if (plat.type === 'storm' && stormState(plat, round.time + time) !== 'safe') continue;
      const x = (plat.type === 'moving' || plat.type === 'fastmoving') ? plat.baseX + Math.sin((round.time + time) * plat.speed + plat.phase) * plat.range : plat.x;
      const away = Math.abs(wrapDeltaX(p.x, x));
      if (away > time * 285 + plat.w * 0.35) continue;
      let worth = plat.y * 2.2 - away * 0.6 + ({ spring: 75, superspring: 115, fastmoving: 18, summit: 500, fragile: -18, storm: -60 }[plat.type] || 0);
      if (stars > 1 && (plat.type === 'spring' || plat.type === 'superspring') && brain.springs < 4) worth += 460;
      if (star && plat.y > star.y) worth -= 700; // jangan melewati bintang yang belum diambil
      if (!best || worth > best.worth) best = { plat, x, worth };
    }
    if (stars < 2 || vy > 200) return best;
    for (const d of round.world.drones) {
      const time = d.alive ? fallTime(p, vy, d.y + 12) : -1;
      const x = d.baseX + Math.sin((round.time + time) * d.speed + d.phase) * d.range;
      if (time > 0.05 && d.y > round.camY + 20 && Math.abs(wrapDeltaX(p.x, x)) < time * 260 && !(star && d.y > star.y)) return { plat: d, x, worth: 0 };
    }
    return best;
  }

  function think(dt, ai) {
    const mind = BRAIN[ai.level];
    const p = round.player;
    if (brain.round !== round) Object.assign(brain, { round, wait: 0, miss: 0, lastVy: 0, save: true, springs: 0, top: 0, since: 0, x: p.x }); // ronde baru
    if (p.vy > brain.lastVy + 200) {
      brain.miss = (ai.rand() + ai.rand() - 1) * mind.miss;
      brain.save = ai.rand() < mind.save;
      brain.springs = p.vy > STOMP_VY ? brain.springs + 1 : 0;
    }
    brain.lastVy = p.vy;
    if (round.maxAlt > brain.top + 20) Object.assign(brain, { top: round.maxAlt, since: round.time });
    const stars = round.time - brain.since > 5 ? Math.min(1, mind.stars) : mind.stars; // terlalu lama di satu tempat: naik saja
    if ((brain.wait -= dt) <= 0) {
      brain.wait = mind.every;
      const cloud = chooseCloud(p.vy, stars);
      brain.x = wrapX((cloud ? cloud.x : W / 2) + brain.miss);
      if (stars && p.vy > 160) {
        const prize = round.world.stars.concat(round.world.powerups, round.world.coins).find((item) => !item.collected && item.y - p.y > -10 && item.y - p.y < 130 && Math.abs(wrapDeltaX(p.x, item.x)) < 110);
        if (prize) brain.x = prize.x;
      }
      if (p.vy > 0 && !p.power) {
        // Drone di atas kepala dihindari, yang di bawah kaki boleh diinjak.
        const drone = round.world.drones.find((d) => d.alive && d.y > p.y + PLAYER_R && d.y < p.y + 110 && Math.abs(wrapDeltaX(p.x, d.x)) < 50);
        if (drone && stars) brain.x = wrapX(p.x + (wrapDeltaX(p.x, drone.x) > 0 ? -90 : 90));
      }
      // Lompat Udara: penyelamat saat jatuh, atau tambahan tinggi di puncak lompatan bila ada awan yang lebih atas.
      if (p.airReady && !p.power && brain.save) {
        const lost = p.vy < -60 && !cloud;
        const higher = stars === 1 && p.vy < 120 && p.vy > -60 && chooseCloud(Math.max(p.vy + 260, DASH_VY), stars);
        if (lost || (higher && (!cloud || higher.plat.y > cloud.plat.y + 60))) ai.press('Space');
      }
    }
    const dx = wrapDeltaX(p.x, brain.x);
    ai.hold('ArrowLeft', dx < -7);
    ai.hold('ArrowRight', dx > 7);
  }
  if (Supis.bot) shell.bot(think);

  shell.loop((dt) => {
    const keys = shell.keys;
    updateRound(round, dt, {
      left: keys.has('ArrowLeft') || keys.has('KeyA'),
      right: keys.has('ArrowRight') || keys.has('KeyD'),
      pointerActive: pointer.active,
      pointerX: pointer.x,
    });
    syncHud();
  }, (now) => {
    render(now);
  });

  shell.ready();
})();
