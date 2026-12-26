/* Panah Angin • 2D Physics Archery dengan Gravitasi, Angin, Apel, Perisai, Lampion, Gong & Fokus Badai.
   Vanilla JS (IIFE, 'use strict'), kanvas 480x680, 50 ujian panahan (5 Babak), 3 kesulitan, 4 skin. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const TAU = Math.PI * 2;
  const W = 480;
  const H = 680;
  const GROUND_Y = 626;
  const BOW_X = 76;
  const BOW_Y = 532;
  const GRAVITY = 560;
  const WIND_ACCEL = 22;
  const MIN_SPEED = 360;
  const MAX_SPEED = 940;
  const MIN_ANGLE = -1.42;
  const MAX_ANGLE = 0.36;
  const ARROW_LEN = 38;
  const SPLIT_BTN = { x: 332, y: 634, w: 136, h: 34 };

  // Definisi 7 cue suara Web Audio khusus Panah Angin
  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'panah-draw': [
        ['triangle', 170, 265, 0.08, 0.16, 0],
        ['noise', 1400, 900, 0.05, 0.09, 0],
      ],
      'panah-release': [
        ['noise', 3400, 1200, 0.09, 0.24, 0],
        ['triangle', 420, 180, 0.11, 0.22, 0],
      ],
      'panah-hit': [
        ['noise', 1600, 420, 0.06, 0.26, 0],
        ['triangle', 320, 190, 0.09, 0.28, 0],
      ],
      'panah-bull': [
        ['sine', 880, 880, 0.14, 0.22, 0],
        ['triangle', 1319, 1319, 0.2, 0.2, 0.05],
        ['sine', 1760, 1760, 0.28, 0.18, 0.11],
      ],
      'panah-wood': [
        ['noise', 1100, 320, 0.05, 0.28, 0],
        ['square', 150, 95, 0.08, 0.16, 0],
      ],
      'panah-gong': [
        ['sine', 523, 512, 0.42, 0.24, 0],
        ['triangle', 1046, 1020, 0.34, 0.16, 0.01],
        ['sine', 1568, 1520, 0.26, 0.12, 0.02],
      ],
      'panah-boom': [
        ['noise', 1900, 110, 0.36, 0.46, 0],
        ['triangle', 170, 42, 0.34, 0.34, 0],
        ['sawtooth', 120, 48, 0.22, 0.14, 0.04],
      ],
      'panah-fever': [
        ['triangle', 660, 880, 0.1, 0.22, 0],
        ['sine', 990, 1320, 0.14, 0.22, 0.06],
        ['sine', 1320, 1760, 0.22, 0.2, 0.14],
      ],
      'panah-gold': [
        ['sine', 1047, 1319, 0.1, 0.22, 0],
        ['triangle', 1568, 2093, 0.2, 0.22, 0.06],
      ],
    });
  }

  const DIFFS = {
    easy: {
      label: 'Santai',
      arrowDelta: 3,
      windMult: 0.5,
      previewDots: 22,
      scoreMult: 1,
    },
    normal: {
      label: 'Normal',
      arrowDelta: 0,
      windMult: 1,
      previewDots: 13,
      scoreMult: 1,
    },
    hard: {
      label: 'Angin Kencang',
      arrowDelta: -1,
      windMult: 1.4,
      previewDots: 7,
      scoreMult: 1.35,
    },
  };

  /* 50 Ujian Panahan (5 Babak, Boss di Lv 10, 20, 30, 40, 50) dengan nama & tujuan unik.
     targets: { x, y, r, mx, my, speed, phase, gold }
     apples:  { px, py, rope, swing, speed, phase }
     shields: { x, y, w, h, mx, my, speed, phase }
     lanterns:{ x, y, r, blast, my, speed, phase }
     gongs:   { x, y, len, angle } — angle = sudut garis permukaan gong (rad) */
  const BASE_LEVELS = [
    {
      name: 'Halaman Bambu',
      goal: 'Kenali tarikan busur dan bidik pusat emas pada 2 sasaran diam.',
      arrows: 8,
      wind: 0,
      gust: 0,
      targets: [
        { x: 320, y: 495, r: 29 },
        { x: 405, y: 385, r: 28 },
      ],
    },
    {
      name: 'Tangga Jerami',
      goal: 'Sesuaikan elevasi tarikan untuk menaklukkan 3 sasaran bertingkat.',
      arrows: 8,
      wind: 0,
      gust: 0,
      targets: [
        { x: 270, y: 515, r: 28 },
        { x: 350, y: 405, r: 27 },
        { x: 420, y: 285, r: 26 },
      ],
    },
    {
      name: 'Ayunan Pagi',
      goal: 'Baca irama naik-turun sasaran bergerak dan lepas panah di saat tepat.',
      arrows: 8,
      wind: 0,
      gust: 0,
      targets: [
        { x: 300, y: 420, r: 27, my: 70, speed: 1.4, phase: 0 },
        { x: 405, y: 360, r: 26, my: 85, speed: 1.7, phase: 1.8 },
        { x: 375, y: 525, r: 26 },
      ],
    },
    {
      name: 'Jejak Merpati',
      goal: 'Perhitungkan gerak mendatar dan vertikal sasaran untuk mencetak Tepat Jantung.',
      arrows: 9,
      wind: 0,
      gust: 0,
      targets: [
        { x: 325, y: 310, r: 26, mx: 65, speed: 1.5, phase: 0.4 },
        { x: 395, y: 450, r: 25, my: 75, speed: 1.9, phase: 2.1 },
        { x: 310, y: 530, r: 25, mx: 50, speed: 1.8, phase: 3.5 },
        { x: 425, y: 220, r: 24 },
      ],
    },
    {
      name: 'Sepoi Barat',
      goal: 'Manfaatkan dorongan angin sore yang memperjauh laju panahmu.',
      arrows: 9,
      wind: 3.2,
      gust: 0,
      targets: [
        { x: 315, y: 485, r: 27 },
        { x: 395, y: 365, r: 26 },
        { x: 425, y: 245, r: 25 },
      ],
    },
    {
      name: 'Angin Melawan',
      goal: 'Tarik busur lebih penuh untuk menembus hembusan angin dari depan.',
      arrows: 9,
      wind: -3.5,
      gust: 0,
      targets: [
        { x: 295, y: 455, r: 27 },
        { x: 385, y: 345, r: 26, my: 65, speed: 1.6, phase: 0.7 },
        { x: 415, y: 515, r: 25 },
      ],
    },
    {
      name: 'Apel Kebun',
      goal: 'Bidik apel merah berayun untuk poin tinggi dan pengisian cepat Panah Belah.',
      arrows: 9,
      wind: 2.0,
      gust: 0,
      targets: [
        { x: 395, y: 495, r: 26 },
        { x: 420, y: 315, r: 25 },
      ],
      apples: [
        { px: 290, py: 220, rope: 110, swing: 0.42, speed: 1.9, phase: 0 },
        { px: 360, py: 180, rope: 105, swing: 0.45, speed: 2.1, phase: 2.2 },
      ],
    },
    {
      name: 'Tarian Daun',
      goal: 'Ikuti arah daun maple yang melayang dan taklukkan sasaran di angin kencang.',
      arrows: 10,
      wind: -4.2,
      gust: 0,
      targets: [
        { x: 325, y: 470, r: 26, my: 60, speed: 1.8, phase: 0.5 },
        { x: 420, y: 385, r: 25, my: 75, speed: 2.0, phase: 2.4 },
      ],
      apples: [
        { px: 280, py: 210, rope: 95, swing: 0.48, speed: 2.2, phase: 1.0 },
        { px: 385, py: 155, rope: 100, swing: 0.42, speed: 1.8, phase: 3.1 },
      ],
    },
    {
      name: 'Perisai Kayu',
      goal: 'Tembak melambung tinggi melewati perisai kayu untuk mengenai sasaran di belakangnya.',
      arrows: 9,
      wind: 1.5,
      gust: 0,
      shields: [
        { x: 250, y: 470, w: 18, h: 175 },
      ],
      targets: [
        { x: 345, y: 505, r: 27 },
        { x: 415, y: 420, r: 26 },
        { x: 385, y: 290, r: 25 },
      ],
    },
    {
      name: 'Lampion Senja',
      goal: 'Panah lampion merah menyala untuk meledakkan beberapa sasaran sekaligus.',
      arrows: 8,
      wind: -1.5,
      gust: 0,
      lanterns: [
        { x: 365, y: 425, r: 20, blast: 112 },
      ],
      targets: [
        { x: 325, y: 365, r: 25 },
        { x: 415, y: 400, r: 25 },
        { x: 355, y: 500, r: 25 },
        { x: 415, y: 235, r: 24 },
      ],
    },
    {
      name: 'Menara Perisai',
      goal: 'Kombinasikan tembakan melambung dan ledakan lampion melewati dua perisai.',
      arrows: 10,
      wind: 2.2,
      gust: 0,
      shields: [
        { x: 235, y: 500, w: 18, h: 150 },
        { x: 325, y: 315, w: 18, h: 135 },
      ],
      lanterns: [
        { x: 395, y: 475, r: 20, blast: 108 },
      ],
      targets: [
        { x: 365, y: 535, r: 24 },
        { x: 425, y: 430, r: 24 },
        { x: 420, y: 295, r: 24 },
      ],
      apples: [
        { px: 280, py: 165, rope: 90, swing: 0.36, speed: 2.0, phase: 0.6 },
      ],
    },
    {
      name: 'Jembatan Api',
      goal: 'Picu reaksi berantai dua lampion saat celah perisai kayu bergerak terbuka.',
      arrows: 10,
      wind: 2.8,
      gust: 0,
      shields: [
        { x: 248, y: 410, w: 18, h: 135, my: 85, speed: 1.7, phase: 0 },
      ],
      lanterns: [
        { x: 335, y: 420, r: 20, blast: 108 },
        { x: 405, y: 360, r: 20, blast: 108 },
      ],
      targets: [
        { x: 315, y: 505, r: 24 },
        { x: 380, y: 465, r: 24 },
        { x: 425, y: 285, r: 24 },
        { x: 350, y: 270, r: 24 },
      ],
    },
    {
      name: 'Gema Gong',
      goal: 'Pantulkan panah dari gong perunggu untuk menyambar sasaran tersembunyi.',
      arrows: 9,
      wind: 0,
      gust: 0,
      gongs: [
        { x: 345, y: 180, len: 104, angle: 0.24 },
      ],
      shields: [
        { x: 265, y: 455, w: 18, h: 210 },
      ],
      targets: [
        { x: 385, y: 495, r: 27 },
        { x: 420, y: 375, r: 26 },
        { x: 318, y: 525, r: 26 },
      ],
    },
    {
      name: 'Angin Berubah',
      goal: 'Amati panji angin yang berubah-ubah sebelum melepaskan tembakan.',
      arrows: 10,
      wind: 0.5,
      gust: 3.2,
      gustSpeed: 0.75,
      gongs: [
        { x: 375, y: 175, len: 94, angle: 0.32 },
      ],
      targets: [
        { x: 315, y: 490, r: 25, my: 55, speed: 1.7, phase: 0.2 },
        { x: 415, y: 445, r: 25 },
        { x: 365, y: 325, r: 24, mx: 45, speed: 1.6, phase: 2.0 },
      ],
      apples: [
        { px: 280, py: 185, rope: 100, swing: 0.44, speed: 2.1, phase: 1.2 },
      ],
    },
    {
      name: 'Bilik Perunggu',
      goal: 'Manfaatkan dua gong pantul untuk menjangkau sasaran di balik benteng kayu.',
      arrows: 10,
      wind: -2.0,
      gust: 1.6,
      gustSpeed: 0.7,
      gongs: [
        { x: 310, y: 170, len: 96, angle: 0.22 },
        { x: 448, y: 345, len: 104, angle: Math.PI / 2 - 0.14 },
      ],
      shields: [
        { x: 258, y: 445, w: 18, h: 200 },
      ],
      targets: [
        { x: 345, y: 520, r: 26 },
        { x: 375, y: 380, r: 25 },
        { x: 340, y: 270, r: 24 },
        { x: 410, y: 540, r: 24 },
      ],
    },
    {
      name: 'Gema Lampion',
      goal: 'Pantulkan panah lewat gong menuju lampion tersembunyi untuk ledakan besar.',
      arrows: 10,
      wind: 1.8,
      gust: 1.8,
      gustSpeed: 0.85,
      gongs: [
        { x: 350, y: 165, len: 104, angle: 0.26 },
      ],
      shields: [
        { x: 270, y: 450, w: 18, h: 215 },
      ],
      lanterns: [
        { x: 385, y: 455, r: 21, blast: 118 },
      ],
      targets: [
        { x: 345, y: 520, r: 24 },
        { x: 425, y: 480, r: 24 },
        { x: 400, y: 365, r: 24 },
      ],
      apples: [
        { px: 230, py: 180, rope: 95, swing: 0.4, speed: 2.2, phase: 0.9 },
      ],
    },
    {
      name: 'Gerbang Bergerak',
      goal: 'Temukan celah di antara dua perisai bergerak dan kunci sasaran cepat.',
      arrows: 11,
      wind: 3.0,
      gust: 1.5,
      gustSpeed: 0.9,
      shields: [
        { x: 225, y: 390, w: 18, h: 120, my: 95, speed: 1.9, phase: 0 },
        { x: 320, y: 420, w: 18, h: 120, my: 95, speed: 2.1, phase: Math.PI },
      ],
      targets: [
        { x: 395, y: 500, r: 24, my: 65, speed: 2.3, phase: 0.4 },
        { x: 420, y: 315, r: 24, my: 65, speed: 2.4, phase: 2.2 },
        { x: 275, y: 265, r: 24, mx: 40, speed: 2.0, phase: 1.3 },
      ],
      apples: [
        { px: 380, py: 150, rope: 90, swing: 0.46, speed: 2.4, phase: 0.7 },
      ],
    },
    {
      name: 'Badai Maple',
      goal: 'Kuasai badai daun maple dengan Panah Belah untuk menyapu arena.',
      arrows: 11,
      wind: -3.8,
      gust: 2.2,
      gustSpeed: 1.0,
      lanterns: [
        { x: 375, y: 430, r: 20, blast: 110, my: 45, speed: 1.6, phase: 0.5 },
      ],
      targets: [
        { x: 310, y: 495, r: 24, mx: 45, speed: 2.2, phase: 0 },
        { x: 420, y: 470, r: 24, my: 65, speed: 2.4, phase: 1.5 },
        { x: 385, y: 295, r: 23, mx: 50, speed: 2.3, phase: 3.1 },
      ],
      apples: [
        { px: 275, py: 180, rope: 100, swing: 0.5, speed: 2.5, phase: 0.3 },
        { px: 415, py: 145, rope: 95, swing: 0.46, speed: 2.3, phase: 2.4 },
      ],
    },
    {
      name: 'Benteng Pagoda',
      goal: 'Padukan pantulan gong, ledakan lampion, dan bidikan melambung di halaman pagoda.',
      arrows: 12,
      wind: 2.4,
      gust: 2.0,
      gustSpeed: 0.95,
      gongs: [
        { x: 315, y: 158, len: 96, angle: 0.24 },
        { x: 450, y: 315, len: 96, angle: Math.PI / 2 - 0.12 },
      ],
      shields: [
        { x: 245, y: 455, w: 18, h: 140, my: 65, speed: 1.8, phase: 0.6 },
        { x: 345, y: 350, w: 18, h: 110, my: 60, speed: 2.0, phase: 2.4 },
      ],
      lanterns: [
        { x: 400, y: 470, r: 20, blast: 112 },
        { x: 295, y: 290, r: 19, blast: 98 },
      ],
      targets: [
        { x: 365, y: 535, r: 24 },
        { x: 430, y: 430, r: 23 },
        { x: 300, y: 225, r: 23 },
        { x: 415, y: 245, r: 23, my: 40, speed: 2.1, phase: 1.0 },
      ],
      apples: [
        { px: 280, py: 350, rope: 75, swing: 0.44, speed: 2.3, phase: 0.2 },
      ],
    },
    {
      name: 'Ujian Pendekar Angin',
      goal: 'UJIAN BABAK 2: Padukan angin, pantulan gong, lampion, dan Tepat Jantung untuk lulus Babak 2!',
      arrows: 12,
      wind: -2.6,
      gust: 2.8,
      gustSpeed: 1.05,
      gongs: [
        { x: 335, y: 155, len: 102, angle: 0.25 },
        { x: 452, y: 350, len: 100, angle: Math.PI / 2 - 0.14 },
      ],
      shields: [
        { x: 245, y: 425, w: 18, h: 135, my: 85, speed: 2.1, phase: 0.3 },
      ],
      lanterns: [
        { x: 390, y: 465, r: 20, blast: 115 },
        { x: 360, y: 295, r: 20, blast: 106 },
      ],
      targets: [
        { x: 345, y: 530, r: 23, mx: 32, speed: 2.0, phase: 0.2 },
        { x: 425, y: 490, r: 23, my: 50, speed: 2.3, phase: 1.7 },
        { x: 415, y: 265, r: 23, my: 45, speed: 2.4, phase: 2.9 },
        { x: 300, y: 265, r: 23 },
      ],
      apples: [
        { px: 270, py: 155, rope: 92, swing: 0.48, speed: 2.5, phase: 0.5 },
        { px: 400, py: 330, rope: 75, swing: 0.45, speed: 2.4, phase: 2.1 },
      ],
    },
  ];

  // Babak 3–5 (Lv 21–50): Target Emas Bonus, Sasaran Ganda, Angin Bergelombang & Boss Babak 30/40/50
  const EXTRA_LEVEL_SPECS = [
    // === BABAK 3: LEMBAH EMAS & SASARAN GANDA (Lv 21–30) ===
    { name: 'Sasaran Emas Pertama', goal: 'Kenali Target Emas bergerak cepat yang memberi poin 2× dan +1 panah ekstra!', act: 3, arrows: 10, wind: 1.4, gust: 0.8, gold: 1, twins: 1, staticT: 1 },
    { name: 'Ayunan Kembar', goal: 'Tembak sepasang Sasaran Ganda yang bergerak berlawanan arah secara presisi.', act: 3, arrows: 10, wind: -1.8, gust: 1.0, twins: 2, apples: 1 },
    { name: 'Taman Lampion Emas', goal: 'Pecahkan lampion senja untuk meruntuhkan sasaran ganda sekaligus target emas.', act: 3, arrows: 10, wind: 2.2, gust: 1.2, gold: 1, lanterns: 1, twins: 1, staticT: 1 },
    { name: 'Bambu Kembar Timur', goal: 'Jaga Fokus Badai tiga tembakan beruntun demi menggandakan skor panahan!', act: 3, arrows: 11, wind: 2.6, gust: 1.4, gold: 1, twins: 1, apples: 2 },
    { name: 'Gerbang Perisai Emas', goal: 'Tembak melambung melewati perisai kayu menuju target emas di balik benteng.', act: 3, arrows: 11, wind: -2.2, gust: 1.3, gold: 1, shields: 1, staticT: 2, apples: 1 },
    { name: 'Gema Lembah Emas', goal: 'Pantulkan anak panah dari gong perunggu menuju gugusan sasaran bawah.', act: 3, arrows: 11, wind: 1.5, gust: 1.5, gold: 1, gongs: 1, shields: 1, staticT: 2, lanterns: 1 },
    { name: 'Hujan Apel Emas', goal: 'Sambar dua apel berayun dan target emas cepat untuk mengisi Panah Belah instan.', act: 3, arrows: 11, wind: -2.8, gust: 1.4, gold: 1, apples: 2, twins: 1 },
    { name: 'Pelataran Gong Kembar', goal: 'Gunakan dua gong pantul di sudut berlawanan untuk menjangkau sasaran tinggi.', act: 3, arrows: 12, wind: 2.0, gust: 1.6, gold: 1, gongs: 2, staticT: 2, twins: 1 },
    { name: 'Benteng Lampion Kembar', goal: 'Picu ledakan berantai dua lampion saat celah perisai kayu sedang terbuka.', act: 3, arrows: 12, wind: -2.5, gust: 1.8, gold: 1, shields: 1, lanterns: 2, staticT: 2, apples: 1 },
    { name: 'Ujian Menara Emas', goal: 'UJIAN BABAK 3: Taklukkan 2 Target Emas, sasaran ganda, perisai bergerak & gong!', act: 3, boss: true, arrows: 14, wind: 2.4, gust: 2.0, gold: 2, twins: 1, shields: 1, lanterns: 1, gongs: 1, apples: 1 },

    // === BABAK 4: BADAI GELOMBANG & HALILINTAR (Lv 31–40) ===
    { name: 'Gelombang Angin Pertama', goal: 'Waspadai Angin Bergelombang yang berubah irama di tengah penerbangan panah!', act: 4, arrows: 11, wind: 1.6, gust: 2.4, gustWave: true, gold: 1, twins: 1, staticT: 1 },
    { name: 'Puncak Seruling Angin', goal: 'Selaraskan tarikan busur dengan puncak hembusan angin bergelombang.', act: 4, arrows: 11, wind: -2.4, gust: 2.5, gustWave: true, gold: 1, twins: 1, apples: 2 },
    { name: 'Tebing Perisai Bergeser', goal: 'Lewati dua perisai naik-turun dan hancurkan sasaran ganda di baliknya.', act: 4, arrows: 12, wind: 2.0, gust: 2.2, gustWave: true, shields: 2, twins: 1, staticT: 1, gold: 1 },
    { name: 'Lentera Badai Sore', goal: 'Arahkan Panah Belah ke lampion bergerak saat angin bergelombang bertiup.', act: 4, arrows: 12, wind: -2.6, gust: 2.4, gustWave: true, lanterns: 2, twins: 1, gold: 1, apples: 1 },
    { name: 'Kuil Gema Halilintar', goal: 'Pantulkan panah dari gong perunggu menembus pusaran angin bergelombang.', act: 4, arrows: 12, wind: 1.8, gust: 2.6, gustWave: true, gongs: 2, shields: 1, staticT: 2, gold: 1 },
    { name: 'Tarian Tiga Sasaran', goal: 'Cetak rentetan Tepat Jantung untuk bonus panah ekstra di arena bergerak cepat.', act: 4, arrows: 12, wind: -3.0, gust: 2.5, gustWave: true, twins: 2, gold: 1, apples: 1 },
    { name: 'Jembatan Badai Daun', goal: 'Amati pusaran daun maple dan sambar target emas sebelum angin berbalik arah.', act: 4, arrows: 13, wind: 2.8, gust: 2.7, gustWave: true, shields: 1, lanterns: 1, gold: 2, staticT: 2, apples: 1 },
    { name: 'Menara Gong Bergelombang', goal: 'Rangkai pantulan gong dan ledakan lampion untuk membersihkan benteng tinggi.', act: 4, arrows: 13, wind: -2.2, gust: 2.8, gustWave: true, gongs: 2, lanterns: 2, shields: 1, staticT: 2, gold: 1 },
    { name: 'Lorong Halilintar', goal: 'Pertahankan Fokus Badai 2× melewati celah perisai ganda dan apel cepat.', act: 4, arrows: 13, wind: 3.1, gust: 2.6, gustWave: true, shields: 2, apples: 2, gold: 1, twins: 1 },
    { name: 'Ujian Badai Halilintar', goal: 'UJIAN BABAK 4: Kuasai badai bergelombang dengan 2 Target Emas, 2 gong & 2 lampion!', act: 4, boss: true, arrows: 15, wind: -2.8, gust: 3.0, gustWave: true, gold: 2, twins: 1, shields: 1, lanterns: 2, gongs: 2, apples: 2 },

    // === BABAK 5: PUNCAK DEWA PANAH (Lv 41–50) ===
    { name: 'Gerbang Langit Senja', goal: 'Masuki Babak Akhir: taklukkan sasaran ganda gesit dan target emas melayang.', act: 5, arrows: 13, wind: 2.5, gust: 2.8, gustWave: true, gold: 2, twins: 1, staticT: 1, apples: 1 },
    { name: 'Benteng Awan Berapi', goal: 'Ledakkan dua lampion di antara perisai bergerak dalam hembusan badai.', act: 5, arrows: 13, wind: -2.9, gust: 2.8, gustWave: true, shields: 2, lanterns: 2, staticT: 2, gold: 1, apples: 1 },
    { name: 'Panggung Gema Naga', goal: 'Gunakan dua gong pantul di langit sore untuk menyambar target emas ganda.', act: 5, arrows: 13, wind: 2.2, gust: 3.0, gustWave: true, gongs: 2, gold: 2, twins: 1, shields: 1 },
    { name: 'Kebun Dewa Musim Gugur', goal: 'Bidik dua apel cepat dan sasaran ganda tanpa memutus rentetan Fokus Badai.', act: 5, arrows: 14, wind: -3.2, gust: 2.9, gustWave: true, apples: 2, twins: 2, gold: 1 },
    { name: 'Menara Angin Barat', goal: 'Tembus angin kencang bergelombang menuju tiga lapis pertahanan perisai.', act: 5, arrows: 14, wind: -3.4, gust: 3.0, gustWave: true, shields: 2, lanterns: 1, gold: 2, staticT: 2 },
    { name: 'Kubah Lampion Emas', goal: 'Picu reaksi berantai lampion untuk menyapu sasaran ganda sekaligus apel.', act: 5, arrows: 14, wind: 2.8, gust: 3.1, gustWave: true, lanterns: 2, twins: 1, apples: 2, gold: 2 },
    { name: 'Teras Pendekar Sejati', goal: 'Gabungkan Panah Belah, pantulan gong, dan tembakan melambung presisi tinggi.', act: 5, arrows: 15, wind: -2.6, gust: 3.2, gustWave: true, gongs: 2, shields: 2, lanterns: 1, gold: 2, staticT: 2 },
    { name: 'Pusaran Angin Kembar', goal: 'Kunci ritme dua pasang sasaran ganda di puncak badai angin bergelombang.', act: 5, arrows: 15, wind: 3.3, gust: 3.2, gustWave: true, twins: 2, gold: 2, lanterns: 1, apples: 1 },
    { name: 'Gerbang Mahkota Angin', goal: 'Ujian pra-final: bersihkan seluruh formasi benteng, apel & target emas!', act: 5, arrows: 15, wind: -3.1, gust: 3.3, gustWave: true, gongs: 2, shields: 2, lanterns: 2, gold: 2, twins: 1, apples: 2 },
    { name: 'Mahkota Dewa Angin', goal: 'UJIAN BABAK 5 (FINAL): Taklukkan panggung puncak 3 Target Emas, 2 gong, 2 lampion & badai!', act: 5, boss: true, arrows: 17, wind: -2.8, gust: 3.4, gustWave: true, gongs: 2, shields: 1, lanterns: 2, gold: 3, twins: 1, apples: 2 },
  ];

  function buildExtraLevel(sp, idx) {
    const n = 21 + idx;
    const targets = [];
    const apples = [];
    const shields = [];
    const lanterns = [];
    const gongs = [];

    // Perisai (tetap menyisakan ruang tembak melambung / celah bergerak)
    if (sp.shields >= 1) {
      shields.push({
        x: 232 + (n % 3) * 8,
        y: 435,
        w: 18,
        h: 120,
        my: sp.act >= 4 || sp.boss ? 72 : 52,
        speed: 1.55 + (n % 4) * 0.16,
        phase: idx * 0.7,
      });
    }
    if (sp.shields >= 2) {
      shields.push({
        x: 316,
        y: 350,
        w: 18,
        h: 105,
        my: 66,
        speed: 1.85 + (n % 3) * 0.15,
        phase: idx * 0.7 + Math.PI,
      });
    }

    // Gong Pantul
    if (sp.gongs >= 1) {
      gongs.push({ x: 332 + (n % 3) * 10, y: 156, len: 104, angle: 0.24 });
    }
    if (sp.gongs >= 2) {
      gongs.push({ x: 450, y: 335, len: 100, angle: Math.PI / 2 - 0.14 });
    }

    // Lampion Ledak
    if (sp.lanterns >= 1) {
      lanterns.push({
        x: 378,
        y: 448,
        r: 20,
        blast: 115,
        my: sp.act >= 4 ? 36 : 0,
        speed: 1.5,
        phase: idx * 0.5,
      });
    }
    if (sp.lanterns >= 2) {
      lanterns.push({
        x: 358,
        y: 296,
        r: 20,
        blast: 108,
        my: 28,
        speed: 1.65,
        phase: idx * 0.9 + 1.4,
      });
    }

    // Sasaran diam / dasar
    const staticSpots = [
      { x: 342, y: 522, r: 24 },
      { x: 420, y: 405, r: 24 },
      { x: 398, y: 268, r: 23 },
    ];
    for (let i = 0; i < (sp.staticT || 0) && i < staticSpots.length; i++) {
      targets.push(Object.assign({}, staticSpots[i]));
    }

    // Sasaran Ganda (pasangan bergerak sinkron berlawanan)
    for (let p = 0; p < (sp.twins || 0); p++) {
      const baseX = p === 0 ? 355 : 418;
      const baseY = p === 0 ? 468 : 318;
      const spd = 1.65 + (sp.act - 3) * 0.22 + p * 0.2;
      targets.push({ x: baseX - 36, y: baseY, r: 24, my: 56, speed: spd, phase: p * 1.1 });
      targets.push({ x: baseX + 36, y: baseY, r: 24, my: 56, speed: spd, phase: p * 1.1 + Math.PI });
    }

    // Target Emas Bonus bergerak cepat!
    const goldSpots = [
      { x: 375, y: 248, mx: 52, my: 22, speed: 2.25 },
      { x: 416, y: 505, mx: 0, my: 58, speed: 2.4 },
      { x: 315, y: 335, mx: 42, my: 32, speed: 2.5 },
    ];
    for (let g = 0; g < (sp.gold || 0) && g < goldSpots.length; g++) {
      const gs = goldSpots[g];
      targets.push({
        x: gs.x,
        y: gs.y,
        r: 21,
        mx: gs.mx,
        my: gs.my,
        speed: gs.speed + (sp.act - 3) * 0.15,
        phase: idx * 0.8 + g * 2.0,
        gold: true,
      });
    }

    // Apel Berayun
    const appleSpots = [
      { px: 282, py: 158, rope: 88, swing: 0.42, speed: 2.1, phase: idx * 0.6 },
      { px: 404, py: 146, rope: 84, swing: 0.44, speed: 2.25, phase: idx * 0.6 + 2.1 },
    ];
    for (let a = 0; a < (sp.apples || 0) && a < appleSpots.length; a++) {
      apples.push(Object.assign({}, appleSpots[a]));
    }

    return {
      name: sp.name,
      goal: sp.goal,
      act: sp.act,
      boss: Boolean(sp.boss),
      arrows: sp.arrows,
      wind: sp.wind,
      gust: sp.gust || 0,
      gustSpeed: 0.8 + (sp.act - 3) * 0.15,
      gustWave: Boolean(sp.gustWave),
      targets,
      apples,
      shields,
      lanterns,
      gongs,
    };
  }

  const LEVELS = BASE_LEVELS.map((lv, idx) =>
    Object.assign({ act: idx < 10 ? 1 : 2, boss: idx === 9 || idx === 19 }, lv)
  ).concat(EXTRA_LEVEL_SPECS.map(buildExtraLevel));

  // Utilitas matematika & geometri
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function distPointToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 1e-6) {
      t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    }
    const cx = x1 + dx * t;
    const cy = y1 + dy * t;
    return { dist: Math.hypot(px - cx, py - cy), cx, cy, t };
  }

  function roundedRect(ctx, x, y, w, h, r) {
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

  function drawMapleBg(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.32, -size * 0.35);
    ctx.lineTo(size * 0.92, -size * 0.4);
    ctx.lineTo(size * 0.46, size * 0.14);
    ctx.lineTo(size * 0.65, size * 0.68);
    ctx.lineTo(0, size * 0.42);
    ctx.lineTo(-size * 0.65, size * 0.68);
    ctx.lineTo(-size * 0.46, size * 0.14);
    ctx.lineTo(-size * 0.92, -size * 0.4);
    ctx.lineTo(-size * 0.32, -size * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // State permainan
  let currentLevel = 1;
  let diffKey = 'normal';
  let diff = DIFFS.normal;
  let score = 0;
  let arrowsLeft = 8;
  let bullseyes = 0;
  let combo = 1;
  let hitStreak = 0;
  let perfectStreak = 0;
  let feverActive = false;
  let feverFlash = 0;
  let splitCharge = 0;
  let splitReady = false;
  let splitArmed = false;
  let simTime = 0;
  let baseWind = 0;
  let gustAmp = 0;
  let gustSpeed = 0.7;
  let gustWave = false;
  let currentWind = 0;
  let shotSeq = 0;
  let shotCooldown = 0;
  let endState = null; // { result, timer }
  let shake = 0;
  let recoil = 0;
  let drawSoundTimer = 0;

  // Bidikan (pointer & keyboard)
  let aimAngle = -0.58;
  let aimPower = 0.64;
  let aimMode = 'keyboard'; // 'drag' | 'keyboard'
  let drag = null; // { pointerId, startX, startY, curX, curY, active }

  // Entitas arena
  let targets = [];
  let apples = [];
  let shields = [];
  let lanterns = [];
  let gongs = [];
  let arrows = [];
  let shotHits = {}; // shotId -> boolean
  let particles = [];
  let shockwaves = [];
  let floats = [];

  // Daun maple latar yang melayang mengikuti angin sungguhan
  const leaves = [];
  const LEAF_COLORS = ['#c93b24', '#de5f2b', '#e88b33', '#b32d1c', '#f0ab3c'];
  for (let i = 0; i < 24; i++) {
    leaves.push({
      x: ((i * 53) % W),
      y: ((i * 37) % (GROUND_Y - 20)),
      size: 4 + (i % 4) * 1.4,
      rot: (i * 1.3) % TAU,
      spin: (i % 2 ? 1 : -1) * (1.2 + (i % 3) * 0.6),
      vy: 18 + (i % 5) * 6,
      phase: i * 0.9,
      color: LEAF_COLORS[i % LEAF_COLORS.length],
    });
  }

  // Batang bambu dekoratif latar
  const bamboos = [
    { x: 24, w: 12, tilt: 0.03, shade: '#4e6b3d' },
    { x: 46, w: 9, tilt: 0.04, shade: '#64854a' },
    { x: 118, w: 8, tilt: 0.035, shade: '#749456' },
    { x: 432, w: 11, tilt: -0.02, shade: '#557240' },
    { x: 458, w: 14, tilt: -0.03, shade: '#456035' },
  ];

  // Mount ke Supis shell
  const shell = Supis.mount({
    id: 'panah-angin',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'arrows', label: 'Panah', value: 8 },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Panah Angin',
      text: 'Tarik busur, rasakan arah angin musim gugur, nyalakan Fokus Badai, dan taklukkan 50 ujian panahan (5 Babak)!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Angin Kencang' },
        ],
      },
    ],
    campaign: LEVELS,
    onStart(info) {
      setupLevel(info.level || shell.level || 1, (info.options && info.options.diff) || shell.options.diff || 'normal');
    },
    onReady() {
      setupLevel(shell.level || 1, shell.options.diff || 'normal');
    },
    onPause() {
      drag = null;
    },
    onResume() {
      drag = null;
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Panah Angin');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  function getSkin() {
    return (Supis.skins && Supis.skins.data && Supis.skins.data('panah-angin')) || null;
  }

  function playSound(cue, pitch) {
    if (Supis.sound && Supis.sound.play) Supis.sound.play(cue, pitch);
  }

  function addFloat(x, y, text, color, scale) {
    floats.push({
      x,
      y,
      text,
      color: color || '#fff7dc',
      scale: scale || 1,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function addShockwave(x, y, maxR, color) {
    shockwaves.push({
      x,
      y,
      r: 8,
      maxR,
      color: color || '#ffd966',
      life: 0.42,
      maxLife: 0.42,
    });
  }

  function spawnParticles(x, y, count, colors, speed, opts) {
    const o = opts || {};
    const list = colors && colors.length ? colors : ['#ffd966', '#e8682c', '#fff4d4'];
    for (let i = 0; i < count; i++) {
      const ang = (o.baseAngle !== undefined ? o.baseAngle + (Math.random() - 0.5) * (o.spread || 1.4) : Math.random() * TAU);
      const spd = speed * (0.45 + Math.random() * 0.75);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (o.lift || 40),
        size: (o.size || 4.2) * (0.7 + Math.random() * 0.7),
        rot: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 10,
        color: list[i % list.length],
        life: (o.life || 0.65) * (0.7 + Math.random() * 0.5),
        maxLife: o.life || 0.65,
        gravity: o.gravity !== undefined ? o.gravity : 340,
        useSkin: Boolean(o.useSkin),
      });
    }
  }

  function updateHud() {
    shell.setHud('level', currentLevel + '/' + LEVELS.length);
    shell.setHud('score', score);
    shell.setHud('arrows', arrowsLeft);
  }

  function computeWind(t) {
    let raw = baseWind;
    if (gustAmp) {
      raw += Math.sin(t * gustSpeed) * gustAmp;
      if (gustWave) {
        raw += Math.sin(t * gustSpeed * 2.1 + 1.1) * gustAmp * 0.32;
      }
    }
    return raw * diff.windMult;
  }

  function feverMultiplier() {
    if (!feverActive) return 1;
    return hitStreak >= 5 ? 2.0 : 1.5;
  }

  function onPerfectHit(x, y) {
    perfectStreak++;
    if (perfectStreak > 0 && perfectStreak % 3 === 0) {
      arrowsLeft++;
      addFloat(x, y - 48, '+1 PANAH SEMPURNA!', '#88ff9c', 1.05);
      addShockwave(BOW_X, BOW_Y, 54, '#88ff9c');
    }
  }

  function checkFeverActivate(x, y) {
    if (hitStreak >= 3) {
      const wasActive = feverActive;
      feverActive = true;
      if (!wasActive) {
        feverFlash = 1.0;
        playSound('panah-fever');
        addShockwave(BOW_X, BOW_Y, 72, '#ffe052');
        addFloat(W / 2, 130, 'FOKUS BADAI! ' + feverMultiplier() + '× SKOR!', '#ffe45c', 1.25);
        shake = Math.max(shake, 5);
      }
    }
  }

  function setupLevel(lvNum, dk) {
    currentLevel = clamp(lvNum || 1, 1, LEVELS.length);
    diffKey = DIFFS[dk] ? dk : 'normal';
    diff = DIFFS[diffKey];
    const def = LEVELS[currentLevel - 1];

    score = 0;
    arrowsLeft = Math.max(5, def.arrows + diff.arrowDelta);
    bullseyes = 0;
    combo = 1;
    hitStreak = 0;
    perfectStreak = 0;
    feverActive = false;
    feverFlash = 0;
    splitCharge = 0;
    splitReady = false;
    splitArmed = false;
    simTime = 0;
    baseWind = def.wind || 0;
    gustAmp = def.gust || 0;
    gustSpeed = def.gustSpeed || 0.75;
    gustWave = Boolean(def.gustWave);
    currentWind = computeWind(0);
    shotSeq = 0;
    shotCooldown = 0;
    endState = null;
    shake = 0;
    recoil = 0;
    drag = null;

    aimAngle = -0.58;
    aimPower = 0.64;
    aimMode = 'keyboard';

    targets = (def.targets || []).map((t, idx) => ({
      id: idx,
      baseX: t.x,
      baseY: t.y,
      x: t.x,
      y: t.y,
      r: t.r || 26,
      mx: t.mx || 0,
      my: t.my || 0,
      speed: t.speed || 0,
      phase: t.phase || 0,
      gold: Boolean(t.gold),
      hit: false,
      hitFlash: 0,
      sway: 0,
      swayVel: 0,
    }));

    apples = (def.apples || []).map((a, idx) => {
      const theta = Math.sin(a.phase || 0) * (a.swing || 0.4);
      const rope = a.rope || 95;
      return {
        id: idx,
        px: a.px,
        py: a.py,
        rope,
        swing: a.swing || 0.4,
        speed: a.speed || 2.0,
        phase: a.phase || 0,
        x: a.px + Math.sin(theta) * rope,
        y: a.py + Math.cos(theta) * rope,
        r: 15,
        hit: false,
      };
    });

    shields = (def.shields || []).map((s, idx) => ({
      id: idx,
      baseX: s.x,
      baseY: s.y,
      x: s.x,
      y: s.y,
      w: s.w || 18,
      h: s.h || 140,
      mx: s.mx || 0,
      my: s.my || 0,
      speed: s.speed || 0,
      phase: s.phase || 0,
      shake: 0,
    }));

    lanterns = (def.lanterns || []).map((l, idx) => ({
      id: idx,
      baseX: l.x,
      baseY: l.y,
      x: l.x,
      y: l.y,
      r: l.r || 20,
      blast: l.blast || 110,
      my: l.my || 0,
      speed: l.speed || 0,
      phase: l.phase || 0,
      exploded: false,
    }));

    gongs = (def.gongs || []).map((g, idx) => ({
      id: idx,
      x: g.x,
      y: g.y,
      len: g.len || 96,
      angle: g.angle || 0,
      ringTimer: 0,
      hitPulse: 0,
    }));

    arrows = [];
    shotHits = {};
    particles = [];
    shockwaves = [];
    floats = [];
    updateHud();
  }

  function remainingObjectives() {
    let n = 0;
    for (const t of targets) if (!t.hit) n++;
    for (const a of apples) if (!a.hit) n++;
    return n;
  }

  function totalObjectives() {
    return targets.length + apples.length;
  }

  function toggleSplit() {
    if (!splitReady) return false;
    splitArmed = !splitArmed;
    playSound('click');
    addFloat(BOW_X + 34, BOW_Y - 54, splitArmed ? 'PANAH BELAH AKTIF!' : 'PANAH BELAH DISIMPAN', '#ffe066', 0.92);
    return true;
  }

  function fireShot() {
    if (shell.state !== 'playing' || endState) return false;
    if (arrowsLeft <= 0 || shotCooldown > 0) return false;

    const power = clamp(aimPower, 0.18, 1);
    const angle = clamp(aimAngle, MIN_ANGLE, MAX_ANGLE);
    const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;
    const isSplit = splitReady && splitArmed;

    arrowsLeft--;
    shotSeq++;
    const sid = shotSeq;
    shotHits[sid] = false;
    shotCooldown = 0.16;
    recoil = 1;

    const offsets = isSplit ? [-0.085, 0, 0.085] : [0];
    if (isSplit) {
      splitReady = false;
      splitArmed = false;
      splitCharge = 0;
    }

    for (const da of offsets) {
      const a = angle + da;
      const sx = BOW_X + Math.cos(a) * 26;
      const sy = BOW_Y + Math.sin(a) * 26;
      arrows.push({
        shotId: sid,
        x: sx,
        y: sy,
        prevX: sx,
        prevY: sy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        angle: a,
        active: true,
        stuck: null,
        out: false,
        split: isSplit,
        bounces: 0,
        gongCooldown: 0,
        trail: [{ x: sx, y: sy }],
        trailTimer: 0,
      });
    }

    playSound('panah-release', isSplit ? 1.15 : 1);
    updateHud();
    return true;
  }

  function awardCharge(amount) {
    if (splitReady) return;
    splitCharge = Math.min(3, splitCharge + amount);
    if (splitCharge >= 3) {
      splitReady = true;
      splitArmed = true;
      addFloat(BOW_X + 40, BOW_Y - 62, 'PANAH BELAH SIAP!', '#ffe46b', 1.05);
    }
  }

  function hitTarget(target, arrow, distFromCenter) {
    const skin = getSkin();
    const sparkCols = (skin && skin.sparkColors) || ['#ffe066', '#e8682c', '#fff4d4'];

    if (!target.hit) {
      target.hit = true;
      target.hitFlash = 1;
      const isBull = distFromCenter <= target.r * 0.36;
      const isInner = distFromCenter <= target.r * 0.7;

      hitStreak++;
      checkFeverActivate(target.x, target.y);

      if (isBull || target.gold) {
        bullseyes++;
        combo = Math.min(5, combo + 1);
        onPerfectHit(target.x, target.y);
      } else {
        perfectStreak = 0;
      }

      const fMult = feverMultiplier();
      const basePts = (isBull ? 180 : isInner ? 110 : 70) * (target.gold ? 2 : 1);
      const pts = Math.round(basePts * combo * fMult * diff.scoreMult);
      score += pts;
      if (arrow) shotHits[arrow.shotId] = true;

      if (target.gold) {
        arrowsLeft++;
        awardCharge(2);
        playSound('panah-gold', 1 + Math.min(0.45, (hitStreak - 1) * 0.08));
        addShockwave(target.x, target.y, target.r * 2.8, '#ffe85c');
        addShockwave(target.x, target.y, target.r * 1.7, '#ffffff');
        addFloat(target.x, target.y - target.r - 12, 'TARGET EMAS! +1 PANAH +' + pts, '#ffe85c', 1.15);
        shake = Math.max(shake, 5.5);
        spawnParticles(target.x, target.y, 22, ['#fff6b0', '#ffd23f', '#ff9b26', '#ffffff'], 220, { useSkin: true });
      } else if (isBull) {
        awardCharge(2);
        playSound('panah-bull', 1 + Math.min(0.55, (combo - 1) * 0.08 + (feverActive ? 0.1 : 0)));
        addShockwave(target.x, target.y, target.r * 2.4, '#ffe169');
        if (feverActive) addShockwave(target.x, target.y, target.r * 1.5, '#ff8e3c');
        addFloat(target.x, target.y - target.r - 12, 'TEPAT JANTUNG! +' + pts, '#ffe873', 1.12);
        if (combo > 1) {
          addFloat(target.x, target.y - target.r - 32, 'KOMBO ×' + combo, '#ff9c42', 0.95);
        }
        shake = Math.max(shake, feverActive ? 6 : 4.5);
        spawnParticles(target.x, target.y, feverActive ? 24 : 18, sparkCols, 195, { useSkin: true });
      } else {
        awardCharge(1);
        playSound('panah-hit', 1 + Math.min(0.4, (hitStreak - 1) * 0.07));
        addFloat(target.x, target.y - target.r - 10, '+' + pts, feverActive ? '#ffe680' : '#fff5dc', 0.96);
        if (feverActive) addShockwave(target.x, target.y, target.r * 1.5, '#ffe066');
        spawnParticles(target.x, target.y, feverActive ? 14 : 10, sparkCols, 140, { useSkin: true });
      }
      updateHud();
    } else {
      playSound('panah-hit', 0.9);
      spawnParticles(target.x, target.y, 6, sparkCols, 100, { useSkin: true });
    }

    // Goyangan pegas papan sasaran akibat impuls panah
    if (arrow) {
      target.swayVel += (arrow.vx >= 0 ? 1 : -1) * clamp(Math.hypot(arrow.vx, arrow.vy) * 0.015, 5, 13);
      // Simpan posisi relatif panah yang menancap pada papan
      const dx = arrow.x - target.x;
      const dy = arrow.y - target.y;
      const c = Math.cos(-target.sway);
      const s = Math.sin(-target.sway);
      arrow.active = false;
      arrow.stuck = {
        kind: 'target',
        ref: target,
        rx: dx * c - dy * s,
        ry: dx * s + dy * c,
        relAngle: arrow.angle - target.sway,
      };
    }
  }

  function hitApple(apple, arrow) {
    if (apple.hit) return;
    apple.hit = true;
    bullseyes++;
    hitStreak++;
    combo = Math.min(5, combo + 1);
    checkFeverActivate(apple.x, apple.y);
    onPerfectHit(apple.x, apple.y);
    const pts = Math.round(240 * combo * feverMultiplier() * diff.scoreMult);
    score += pts;
    if (arrow) shotHits[arrow.shotId] = true;
    awardCharge(2);
    playSound('panah-bull', 1.15 + Math.min(0.4, (hitStreak - 1) * 0.06));
    addShockwave(apple.x, apple.y, 44, '#ff6b4a');
    addFloat(apple.x, apple.y - 24, 'APEL TEPAT! +' + pts, '#ffeb7a', 1.08);
    spawnParticles(apple.x, apple.y, 16, ['#d93326', '#ff704d', '#fff0c8', '#5c9c46'], 175, { useSkin: false });
    shake = Math.max(shake, 4);
    updateHud();
  }

  function explodeLantern(lantern, arrow) {
    if (lantern.exploded) return;
    lantern.exploded = true;
    if (arrow) {
      shotHits[arrow.shotId] = true;
      arrow.active = false;
      arrow.out = true;
    }

    playSound('panah-boom');
    shake = Math.max(shake, 9);
    addShockwave(lantern.x, lantern.y, lantern.blast, '#ff7832');
    addShockwave(lantern.x, lantern.y, lantern.blast * 0.65, '#ffe678');
    spawnParticles(lantern.x, lantern.y, 26, ['#ff4524', '#ff9830', '#ffe873', '#fff6d6'], 260, { gravity: 180, life: 0.85 });
    addFloat(lantern.x, lantern.y - 24, 'LEDAAK!', '#ffbe55', 1.18);

    // Hancurkan target & apel dalam radius ledakan
    for (const t of targets) {
      if (t.hit) continue;
      if (Math.hypot(t.x - lantern.x, t.y - lantern.y) <= lantern.blast + t.r) {
        t.hit = true;
        t.hitFlash = 1;
        t.swayVel += (t.x >= lantern.x ? 1 : -1) * 11;
        hitStreak++;
        const pts = Math.round(140 * combo * diff.scoreMult);
        score += pts;
        awardCharge(1);
        addFloat(t.x, t.y - t.r - 8, '+' + pts, '#ffd873', 0.96);
        spawnParticles(t.x, t.y, 12, ['#ff7e36', '#ffe478', '#fff4d4'], 160);
      }
    }
    for (const a of apples) {
      if (a.hit) continue;
      if (Math.hypot(a.x - lantern.x, a.y - lantern.y) <= lantern.blast + a.r) {
        hitApple(a, arrow);
      }
    }
    // Reaksi berantai antar lampion
    for (const other of lanterns) {
      if (other.exploded) continue;
      if (Math.hypot(other.x - lantern.x, other.y - lantern.y) <= lantern.blast + other.r) {
        explodeLantern(other, arrow);
      }
    }
    updateHud();
  }

  function checkShotMissReset(shotId) {
    if (shotHits[shotId]) return;
    // Pastikan semua panah dari tembakan ini sudah berhenti
    for (const a of arrows) {
      if (a.shotId === shotId && a.active) return;
    }
    // Tembakan meleset total -> reset streak, fokus badai & kombo
    combo = 1;
    hitStreak = 0;
    perfectStreak = 0;
    feverActive = false;
  }

  function updateMovingEntities(dt) {
    currentWind = computeWind(simTime);

    for (const t of targets) {
      t.x = t.baseX + (t.mx ? Math.sin(simTime * t.speed + t.phase) * t.mx : 0);
      t.y = t.baseY + (t.my ? Math.sin(simTime * t.speed + t.phase) * t.my : 0);
      // Osilasi pegas teredam ketika papan tertancap panah
      t.swayVel += (-48 * t.sway - 5.5 * t.swayVel) * dt;
      t.sway += t.swayVel * dt;
      if (t.hitFlash > 0) t.hitFlash = Math.max(0, t.hitFlash - dt * 2.4);
    }

    for (const a of apples) {
      if (a.hit) continue;
      const theta = Math.sin(simTime * a.speed + a.phase) * a.swing + currentWind * 0.015;
      a.x = a.px + Math.sin(theta) * a.rope;
      a.y = a.py + Math.cos(theta) * a.rope;
    }

    for (const s of shields) {
      s.x = s.baseX + (s.mx ? Math.sin(simTime * s.speed + s.phase) * s.mx : 0);
      s.y = s.baseY + (s.my ? Math.sin(simTime * s.speed + s.phase) * s.my : 0);
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 3);
    }

    for (const l of lanterns) {
      if (l.exploded) continue;
      l.x = l.baseX + Math.sin(simTime * 1.8 + l.phase) * 5 + currentWind * 0.9;
      l.y = l.baseY + (l.my ? Math.sin(simTime * l.speed + l.phase) * l.my : 0);
    }

    for (const g of gongs) {
      if (g.ringTimer > 0) g.ringTimer = Math.max(0, g.ringTimer - dt);
      if (g.hitPulse > 0) g.hitPulse = Math.max(0, g.hitPulse - dt * 2.5);
    }
  }

  function stepArrow(arrow, dt) {
    const SUBSTEPS = 4;
    const sdt = dt / SUBSTEPS;
    const windAx = currentWind * WIND_ACCEL;

    for (let step = 0; step < SUBSTEPS; step++) {
      if (!arrow.active) break;

      arrow.prevX = arrow.x;
      arrow.prevY = arrow.y;
      arrow.vx += windAx * sdt;
      arrow.vy += GRAVITY * sdt;
      arrow.x += arrow.vx * sdt;
      arrow.y += arrow.vy * sdt;
      arrow.angle = Math.atan2(arrow.vy, arrow.vx);
      if (arrow.gongCooldown > 0) arrow.gongCooldown -= sdt;

      // 1. Cek pantulan Gong Perunggu
      if (arrow.gongCooldown <= 0 && arrow.bounces < 3) {
        let bounced = false;
        for (const g of gongs) {
          const half = g.len * 0.5;
          const gx1 = g.x - Math.cos(g.angle) * half;
          const gy1 = g.y - Math.sin(g.angle) * half;
          const gx2 = g.x + Math.cos(g.angle) * half;
          const gy2 = g.y + Math.sin(g.angle) * half;
          const res = distPointToSeg(arrow.x, arrow.y, gx1, gy1, gx2, gy2);
          if (res.dist <= 10.5) {
            let nx = -Math.sin(g.angle);
            let ny = Math.cos(g.angle);
            let dot = arrow.vx * nx + arrow.vy * ny;
            if (dot > 0) {
              nx = -nx;
              ny = -ny;
              dot = -dot;
            }
            // Pantulan elastis terhadap normal gong
            arrow.vx = (arrow.vx - 2 * dot * nx) * 0.94;
            arrow.vy = (arrow.vy - 2 * dot * ny) * 0.94;
            arrow.x = res.cx + nx * 12;
            arrow.y = res.cy + ny * 12;
            arrow.angle = Math.atan2(arrow.vy, arrow.vx);
            arrow.bounces++;
            arrow.gongCooldown = 0.055;
            g.ringTimer = 0.7;
            g.hitPulse = 1;
            const pts = Math.round(40 * diff.scoreMult);
            score += pts;
            updateHud();
            playSound('panah-gong', 1 + arrow.bounces * 0.06);
            addShockwave(res.cx, res.cy, 44, '#f7d26a');
            addFloat(res.cx, res.cy - 18, 'PANTUL! +' + pts, '#ffe680', 0.96);
            spawnParticles(res.cx, res.cy, 12, ['#ffe57a', '#d99a32', '#ffffff'], 155);
            shake = Math.max(shake, 3.2);
            bounced = true;
            break;
          }
        }
        if (bounced) continue;
      }

      // 2. Cek Lampion Ledak
      for (const l of lanterns) {
        if (l.exploded) continue;
        const res = distPointToSeg(l.x, l.y, arrow.prevX, arrow.prevY, arrow.x, arrow.y);
        if (res.dist <= l.r + 3) {
          explodeLantern(l, arrow);
          break;
        }
      }
      if (!arrow.active) break;

      // 3. Cek Apel Berayun (panah menembus apel!)
      for (const a of apples) {
        if (a.hit) continue;
        const res = distPointToSeg(a.x, a.y, arrow.prevX, arrow.prevY, arrow.x, arrow.y);
        if (res.dist <= a.r + 3) {
          hitApple(a, arrow);
        }
      }

      // 4. Cek Sasaran Papan Jerami (menancap pada bidang pusat papan agar Bullseye akurat!)
      let stuckOnTarget = false;
      for (const t of targets) {
        let hitX = null;
        let hitY = null;
        let hitDist = Infinity;

        // Melintasi bidang vertikal pusat papan (x = t.x)
        const dx0 = arrow.prevX - t.x;
        const dx1 = arrow.x - t.x;
        if ((dx0 <= 0 && dx1 >= 0) || (dx0 >= 0 && dx1 <= 0)) {
          const denom = arrow.x - arrow.prevX;
          const frac = Math.abs(denom) > 1e-6 ? clamp((t.x - arrow.prevX) / denom, 0, 1) : 0.5;
          const iy = arrow.prevY + (arrow.y - arrow.prevY) * frac;
          const d = Math.abs(iy - t.y);
          if (d <= t.r + 2) {
            hitX = t.x;
            hitY = iy;
            hitDist = d;
          }
        }

        // Melintasi bidang horizontal pusat papan (y = t.y) untuk tembakan melambung/pantulan curam
        const dy0 = arrow.prevY - t.y;
        const dy1 = arrow.y - t.y;
        if ((dy0 <= 0 && dy1 >= 0) || (dy0 >= 0 && dy1 <= 0)) {
          const denom = arrow.y - arrow.prevY;
          const frac = Math.abs(denom) > 1e-6 ? clamp((t.y - arrow.prevY) / denom, 0, 1) : 0.5;
          const ix = arrow.prevX + (arrow.x - arrow.prevX) * frac;
          const d = Math.abs(ix - t.x);
          if (d <= t.r + 2 && d < hitDist) {
            hitX = ix;
            hitY = t.y;
            hitDist = d;
          }
        }

        if (hitX !== null) {
          arrow.x = hitX;
          arrow.y = hitY;
          hitTarget(t, arrow, hitDist);
          stuckOnTarget = true;
          break;
        }
      }
      if (stuckOnTarget) break;

      // 5. Cek Perisai Kayu Penghalang
      let stuckOnShield = false;
      for (const s of shields) {
        const hw = s.w * 0.5 + 2;
        const hh = s.h * 0.5 + 2;
        if (arrow.x >= s.x - hw && arrow.x <= s.x + hw && arrow.y >= s.y - hh && arrow.y <= s.y + hh) {
          arrow.active = false;
          arrow.stuck = {
            kind: 'shield',
            ref: s,
            rx: arrow.x - s.x,
            ry: arrow.y - s.y,
            angle: arrow.angle,
          };
          s.shake = 0.25;
          playSound('panah-wood');
          spawnParticles(arrow.x, arrow.y, 9, ['#a66b3c', '#734522', '#e0b37e'], 115);
          checkShotMissReset(arrow.shotId);
          stuckOnShield = true;
          break;
        }
      }
      if (stuckOnShield) break;

      // 6. Cek Tanah Kebun
      if (arrow.y >= GROUND_Y) {
        arrow.y = GROUND_Y;
        arrow.active = false;
        arrow.stuck = { kind: 'ground' };
        playSound('panah-wood', 0.85);
        spawnParticles(arrow.x, GROUND_Y, 8, ['#9c7248', '#c48d56', '#78964e'], 95);
        checkShotMissReset(arrow.shotId);
        break;
      }

      // 7. Keluar batas layar
      if (arrow.x > W + 95 || arrow.x < -95 || arrow.y > H + 70) {
        arrow.active = false;
        arrow.out = true;
        checkShotMissReset(arrow.shotId);
        break;
      }
    }

    // Perbarui jejak panah
    if (arrow.active) {
      arrow.trailTimer += dt;
      if (arrow.trailTimer >= 0.018) {
        arrow.trailTimer = 0;
        arrow.trail.push({ x: arrow.x, y: arrow.y });
        if (arrow.trail.length > 14) arrow.trail.shift();
      }
    }
  }

  function updateStuckArrows() {
    for (const a of arrows) {
      if (!a.stuck) continue;
      if (a.stuck.kind === 'target') {
        const t = a.stuck.ref;
        const c = Math.cos(t.sway);
        const s = Math.sin(t.sway);
        a.x = t.x + a.stuck.rx * c - a.stuck.ry * s;
        a.y = t.y + a.stuck.rx * s + a.stuck.ry * c;
        a.angle = a.stuck.relAngle + t.sway;
      } else if (a.stuck.kind === 'shield') {
        const sh = a.stuck.ref;
        a.x = sh.x + a.stuck.rx;
        a.y = sh.y + a.stuck.ry;
      }
    }
  }

  function updateLeaves(dt) {
    const wx = currentWind * 26;
    for (const lf of leaves) {
      lf.x += (wx + Math.sin(simTime * 1.7 + lf.phase) * 14) * dt;
      lf.y += (lf.vy + Math.abs(currentWind) * 2.5) * dt;
      lf.rot += (lf.spin + currentWind * 0.25) * dt;
      if (lf.y > GROUND_Y + 8) {
        lf.y = -12;
        lf.x = ((lf.x + 137) % W + W) % W;
      }
      if (lf.x > W + 16) lf.x = -14;
      if (lf.x < -16) lf.x = W + 14;
    }
  }

  function update(dt) {
    simTime += dt;
    if (shotCooldown > 0) shotCooldown = Math.max(0, shotCooldown - dt);
    if (shake > 0) shake = Math.max(0, shake - dt * 22);
    if (recoil > 0) recoil = Math.max(0, recoil - dt * 5.5);
    if (drawSoundTimer > 0) drawSoundTimer = Math.max(0, drawSoundTimer - dt);
    if (feverFlash > 0) feverFlash = Math.max(0, feverFlash - dt * 2.2);

    // Kontrol keyboard mulus untuk sudut & tenaga
    if (!drag && !endState) {
      let moved = false;
      if (shell.keys.has('ArrowUp') || shell.keys.has('KeyW')) {
        aimAngle = clamp(aimAngle - 1.15 * dt, MIN_ANGLE, MAX_ANGLE);
        moved = true;
      }
      if (shell.keys.has('ArrowDown') || shell.keys.has('KeyS')) {
        aimAngle = clamp(aimAngle + 1.15 * dt, MIN_ANGLE, MAX_ANGLE);
        moved = true;
      }
      if (shell.keys.has('ArrowRight') || shell.keys.has('KeyD')) {
        aimPower = clamp(aimPower + 0.72 * dt, 0.18, 1);
        moved = true;
      }
      if (shell.keys.has('ArrowLeft') || shell.keys.has('KeyA')) {
        aimPower = clamp(aimPower - 0.72 * dt, 0.18, 1);
        moved = true;
      }
      if (moved) aimMode = 'keyboard';
    }

    updateMovingEntities(dt);
    updateLeaves(dt);

    // Perbarui panah aktif
    let activeCount = 0;
    for (const a of arrows) {
      if (a.active) {
        stepArrow(a, dt);
        if (a.active) activeCount++;
      }
    }
    updateStuckArrows();

    // Perbarui partikel, gelombang kejut, teks melayang
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.alpha = p.life / p.maxLife;
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        shockwaves.splice(i, 1);
        continue;
      }
      const f = 1 - sw.life / sw.maxLife;
      sw.r = 8 + (sw.maxR - 8) * (1 - (1 - f) * (1 - f));
    }

    for (let i = floats.length - 1; i >= 0; i--) {
      const fl = floats[i];
      fl.life -= dt;
      if (fl.life <= 0) {
        floats.splice(i, 1);
        continue;
      }
      fl.y -= 28 * dt;
    }

    // Evaluasi menang / kalah
    const rem = remainingObjectives();
    if (!endState) {
      if (rem === 0) {
        endState = { result: 'win', timer: 0.55 };
      } else if (arrowsLeft === 0 && activeCount === 0) {
        endState = { result: 'lose', timer: 0.45 };
      }
    } else {
      endState.timer -= dt;
      if (endState.timer <= 0) {
        const res = endState.result;
        endState = null;
        if (res === 'win') {
          const arrowBonus = Math.round(arrowsLeft * 90 * diff.scoreMult);
          score = Math.max(0, Math.round(score + arrowBonus));
          updateHud();
          const stars = (arrowsLeft >= 3 && bullseyes >= 1) ? 3 : (arrowsLeft >= 2 ? 2 : 1);
          const lv = LEVELS[currentLevel - 1];
          shell.finish({
            result: 'win',
            title: currentLevel === LEVELS.length ? 'Pendekar Angin!' : 'Ujian Tuntas!',
            message: lv.name + ' selesai! Sisa ' + arrowsLeft + ' panah, ' + bullseyes + ' Tepat Jantung' + (arrowBonus ? ' (+' + arrowBonus + ' bonus panah).' : '.'),
            score,
            stars,
          });
        } else {
          shell.finish({
            result: 'lose',
            title: 'Panah Habis',
            message: 'Masih ada ' + rem + ' sasaran tersisa. Baca arah angin dan coba lagi!',
            score: Math.max(0, Math.round(score)),
            stars: 0,
          });
        }
      }
    }
  }

  /* ---------- Rendering Halaman Bambu Musim Gugur Sore ---------- */

  function drawBackground(time) {
    // Langit sore krem-persik keemasan
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#fbead2');
    sky.addColorStop(0.55, '#f3cfa4');
    sky.addColorStop(1, '#e7b17c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, GROUND_Y);

    // Halo & matahari sore hangat
    const sunX = 368;
    const sunY = 148;
    const halo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 130);
    halo.addColorStop(0, 'rgba(255, 248, 224, 0.82)');
    halo.addColorStop(0.45, 'rgba(255, 214, 150, 0.35)');
    halo.addColorStop(1, 'rgba(255, 198, 128, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 130, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#fff5dc';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, TAU);
    ctx.fill();

    // Awan tipis bergerak lambat
    ctx.fillStyle = 'rgba(255, 245, 228, 0.45)';
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 195 + time * (6 + currentWind * 2.5)) % (W + 140) + W + 140) % (W + 140) - 70;
      const cy = 96 + i * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 48 + i * 8, 12, 0, 0, TAU);
      ctx.ellipse(cx + 24, cy - 5, 32, 10, 0, 0, TAU);
      ctx.fill();
    }

    // Siluet pegunungan jauh
    ctx.fillStyle = '#d69c6d';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(0, 488);
    ctx.quadraticCurveTo(95, 428, 195, 476);
    ctx.quadraticCurveTo(310, 405, 415, 460);
    ctx.quadraticCurveTo(455, 442, W, 468);
    ctx.lineTo(W, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Bukit depan lebih hangat
    ctx.fillStyle = '#c48354';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(0, 540);
    ctx.quadraticCurveTo(130, 495, 250, 535);
    ctx.quadraticCurveTo(375, 482, W, 528);
    ctx.lineTo(W, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Siluet Pagoda kayu 3 tingkat di bukit kanan
    ctx.save();
    ctx.fillStyle = '#8f4d2e';
    const px = 382;
    const py = 512;
    // Dasar pagoda
    ctx.fillRect(px - 22, py - 24, 44, 34);
    for (let tier = 0; tier < 3; tier++) {
      const ty = py - 24 - tier * 24;
      const rw = 36 - tier * 7;
      ctx.fillRect(px - rw * 0.55, ty - 16, rw * 1.1, 18);
      // Atap melengkung khas pagoda
      ctx.beginPath();
      ctx.moveTo(px - rw - 8, ty + 2);
      ctx.quadraticCurveTo(px - rw * 0.5, ty - 4, px, ty - 14);
      ctx.quadraticCurveTo(px + rw * 0.5, ty - 4, px + rw + 8, ty + 2);
      ctx.lineTo(px + rw - 2, ty + 6);
      ctx.lineTo(px - rw + 2, ty + 6);
      ctx.closePath();
      ctx.fill();
    }
    // Puncak menara
    ctx.fillRect(px - 2, py - 104, 4, 20);
    ctx.restore();

    // Rumpun bambu melambai halus mengikuti angin
    const bend = currentWind * 3.4 + Math.sin(time * 1.6) * 4;
    for (const b of bamboos) {
      ctx.save();
      ctx.strokeStyle = b.shade;
      ctx.lineWidth = b.w;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(b.x, GROUND_Y + 4);
      ctx.quadraticCurveTo(b.x + bend * 0.45, GROUND_Y * 0.52, b.x + bend, 18);
      ctx.stroke();

      // Ruas bambu horizontal
      ctx.strokeStyle = 'rgba(248, 232, 184, 0.45)';
      ctx.lineWidth = 2;
      for (let seg = 1; seg <= 6; seg++) {
        const f = seg / 7;
        const sx = b.x + bend * f * f;
        const sy = GROUND_Y - (GROUND_Y - 18) * f;
        ctx.beginPath();
        ctx.moveTo(sx - b.w * 0.52, sy);
        ctx.lineTo(sx + b.w * 0.52, sy);
        ctx.stroke();

        // Daun bambu kecil di beberapa ruas
        if (seg >= 3 && seg <= 6) {
          ctx.fillStyle = b.shade;
          const dir = (seg % 2 === 0 ? 1 : -1);
          ctx.beginPath();
          ctx.ellipse(sx + dir * 13, sy - 4, 12, 3.2, dir * 0.35 + bend * 0.008, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Pagar kayu kebun rendah di latar belakang
    ctx.fillStyle = '#754629';
    ctx.fillRect(0, GROUND_Y - 22, W, 5);
    ctx.fillRect(0, GROUND_Y - 10, W, 4);
    for (let fx = 16; fx < W; fx += 46) {
      ctx.fillRect(fx, GROUND_Y - 30, 7, 32);
    }

    // Tanah kebun musim gugur & pita bawah
    const gnd = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    gnd.addColorStop(0, '#6e4527');
    gnd.addColorStop(0.28, '#4e2e1b');
    gnd.addColorStop(1, '#311b10');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

    // Garis rumput kering hangat di tepi tanah
    ctx.fillStyle = '#8b6e39';
    ctx.fillRect(0, GROUND_Y - 3, W, 6);
  }

  function drawLeaves() {
    for (const lf of leaves) {
      drawMapleBg(ctx, lf.x, lf.y, lf.size, lf.rot, lf.color);
    }
  }

  function drawArcher(time) {
    const skin = getSkin();
    const pull = drag ? aimPower : (aimMode === 'keyboard' ? aimPower * 0.65 : 0.2);
    const drawPull = Math.max(0, pull - recoil * 0.6);

    ctx.save();
    // Alas batu pijakan pemanah
    ctx.fillStyle = '#7d6e60';
    roundedRect(ctx, BOW_X - 42, GROUND_Y - 12, 84, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#a39382';
    ctx.fillRect(BOW_X - 36, GROUND_Y - 11, 72, 4);

    // Kaki pemanah
    ctx.strokeStyle = '#332018';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(BOW_X - 10, BOW_Y + 42);
    ctx.lineTo(BOW_X - 20, GROUND_Y - 10);
    ctx.moveTo(BOW_X + 2, BOW_Y + 42);
    ctx.lineTo(BOW_X + 12, GROUND_Y - 10);
    ctx.stroke();

    // Syal merah pendekar berkibar sesuai arah angin
    const scarfWave = Math.sin(time * 5.5) * 4;
    const scarfDir = currentWind >= 0 ? -1 : -1;
    const scarfLen = 28 + Math.abs(currentWind) * 3.5;
    ctx.strokeStyle = '#c93424';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(BOW_X - 6, BOW_Y + 4);
    ctx.quadraticCurveTo(
      BOW_X - 18 + currentWind * 2,
      BOW_Y + 8 + scarfWave,
      BOW_X + scarfDir * scarfLen + currentWind * 4,
      BOW_Y + 14 - scarfWave
    );
    ctx.stroke();

    // Badan jubah bambu
    ctx.fillStyle = '#4c663b';
    roundedRect(ctx, BOW_X - 18, BOW_Y + 4, 28, 44, 9);
    ctx.fill();
    // Sabuk terakota
    ctx.fillStyle = '#b54524';
    ctx.fillRect(BOW_X - 18, BOW_Y + 26, 28, 7);

    // Kepala & topi caping bambu
    ctx.fillStyle = '#f0c49a';
    ctx.beginPath();
    ctx.arc(BOW_X - 4, BOW_Y - 10, 10, 0, TAU);
    ctx.fill();

    // Caping bambu miring elegan
    ctx.fillStyle = '#cfa052';
    ctx.strokeStyle = '#6e471b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(BOW_X - 26, BOW_Y - 13);
    ctx.quadraticCurveTo(BOW_X - 4, BOW_Y - 30, BOW_X + 18, BOW_Y - 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lengan depan memegang busur
    const armX = BOW_X + Math.cos(aimAngle) * 18;
    const armY = BOW_Y + Math.sin(aimAngle) * 18;
    ctx.strokeStyle = '#3d5230';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(BOW_X - 4, BOW_Y + 10);
    ctx.lineTo(armX, armY);
    ctx.stroke();

    // Aura Fokus Badai menyala di sekitar pemanah & busur
    if (feverActive) {
      const auraR = 46 + Math.sin(time * 8) * 5;
      const aura = ctx.createRadialGradient(BOW_X, BOW_Y + 6, 8, BOW_X, BOW_Y + 6, auraR);
      aura.addColorStop(0, 'rgba(255, 232, 110, 0.52)');
      aura.addColorStop(0.6, 'rgba(255, 145, 42, 0.24)');
      aura.addColorStop(1, 'rgba(255, 145, 42, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(BOW_X, BOW_Y + 6, auraR, 0, TAU);
      ctx.fill();
    }

    // Busur animatif dari skin aktif
    const readyArrow = arrowsLeft > 0 && !endState && shotCooldown <= 0.04;
    if (skin && skin.drawBow) {
      skin.drawBow(ctx, BOW_X, BOW_Y, aimAngle, drawPull, time, {
        readyArrow,
        splitArmed: (splitReady && splitArmed) || feverActive,
      });
    }

    ctx.restore();
  }

  function drawAimPreview() {
    if (shell.state !== 'playing' || arrowsLeft <= 0 || endState) return;
    const show = Boolean(drag) || aimMode === 'keyboard';
    if (!show) return;

    const power = clamp(aimPower, 0.18, 1);
    const angle = clamp(aimAngle, MIN_ANGLE, MAX_ANGLE);
    const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;
    const vx0 = Math.cos(angle) * speed;
    const vy0 = Math.sin(angle) * speed;
    const windAx = currentWind * WIND_ACCEL;
    const sx = BOW_X + Math.cos(angle) * 26;
    const sy = BOW_Y + Math.sin(angle) * 26;

    // Titik lintasan memperhitungkan gravitasi & angin
    const dots = diff.previewDots;
    const dtStep = 0.032;
    ctx.save();
    for (let i = 1; i <= dots; i++) {
      const t = i * dtStep;
      const px = sx + vx0 * t + 0.5 * windAx * t * t;
      const py = sy + vy0 * t + 0.5 * GRAVITY * t * t;
      if (px > W + 10 || py > GROUND_Y) break;
      const alpha = (1 - i / (dots + 2)) * 0.85;
      const rad = Math.max(1.8, 4.2 - (i / dots) * 2.2);
      ctx.fillStyle = (splitReady && splitArmed)
        ? 'rgba(255, 224, 92, ' + alpha + ')'
        : 'rgba(84, 38, 18, ' + alpha + ')';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 248, 226, ' + (alpha * 0.85) + ')';
      ctx.beginPath();
      ctx.arc(px, py, rad * 0.55, 0, TAU);
      ctx.fill();
    }

    // Panel indikator daya & sudut di dekat pemanah
    const deg = Math.round((-angle * 180) / Math.PI);
    const pct = Math.round(power * 100);
    const bx = 18;
    const by = GROUND_Y + 12;
    const bw = 148;
    const bh = 12;

    ctx.fillStyle = 'rgba(24, 12, 7, 0.72)';
    roundedRect(ctx, bx - 4, by - 4, bw + 8, 36, 8);
    ctx.fill();

    // Bar tenaga
    ctx.fillStyle = '#3d2417';
    roundedRect(ctx, bx, by, bw, bh, 5);
    ctx.fill();
    const fillCol = power < 0.45 ? '#7ec462' : power < 0.78 ? '#f2b844' : '#e0532c';
    ctx.fillStyle = fillCol;
    roundedRect(ctx, bx, by, bw * power, bh, 5);
    ctx.fill();

    ctx.fillStyle = '#fdf2de';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('DAYA ' + pct + '%  ·  ' + deg + '°', bx + 2, by + 15);

    ctx.restore();
  }

  function drawTargets() {
    for (const t of targets) {
      ctx.save();
      // Tiang penyangga kayu bila diam di bawah, atau tali gantung bila melayang tinggi
      if (t.y > 410 && t.mx === 0 && t.my === 0) {
        ctx.strokeStyle = '#6b4124';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(t.x, t.y + t.r * 0.6);
        ctx.lineTo(t.x, GROUND_Y + 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(92, 54, 28, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(t.x, 54);
        ctx.lineTo(t.x, t.y - t.r);
        ctx.stroke();
      }

      ctx.translate(t.x, t.y);
      ctx.rotate(t.sway);

      // Bingkai sasaran (emas berkilau bila Target Emas Bonus!)
      if (t.gold) {
        const gAura = ctx.createRadialGradient(0, 0, t.r * 0.4, 0, 0, t.r * 1.75);
        gAura.addColorStop(0, 'rgba(255, 230, 96, 0.65)');
        gAura.addColorStop(1, 'rgba(255, 196, 48, 0)');
        ctx.fillStyle = gAura;
        ctx.beginPath();
        ctx.arc(0, 0, t.r * 1.75, 0, TAU);
        ctx.fill();

        ctx.fillStyle = '#ffd54a';
        ctx.beginPath();
        ctx.arc(0, 0, t.r + 3.5, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#995c0c';
        ctx.lineWidth = 2;
        ctx.stroke();

        const goldRings = [
          [t.r, '#fff7cc'],
          [t.r * 0.76, '#f2a418'],
          [t.r * 0.52, '#fff5b8'],
          [t.r * 0.3, '#ff4d2e'],
        ];
        for (const [rr, col] of goldRings) {
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, TAU);
          ctx.fillStyle = col;
          ctx.fill();
        }
      } else {
        // Bingkai jerami luar
        ctx.fillStyle = '#c49654';
        ctx.beginPath();
        ctx.arc(0, 0, t.r + 3, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#6b4124';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Cincin sasaran merah-putih-emas klasik
        const rings = [
          [t.r, '#f8edd8'],
          [t.r * 0.76, '#c93828'],
          [t.r * 0.54, '#f8edd8'],
          [t.r * 0.34, '#f2b82e'],
        ];
        for (const [rr, col] of rings) {
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, TAU);
          ctx.fillStyle = col;
          ctx.fill();
        }
      }

      // Titik kilau di pusat emas
      ctx.fillStyle = '#fff8cf';
      ctx.beginPath();
      ctx.arc(-t.r * 0.08, -t.r * 0.08, t.r * 0.11, 0, TAU);
      ctx.fill();

      // Efek kilat saat baru terkena & lencana tuntas
      if (t.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 240, 150, ' + (t.hitFlash * 0.65) + ')';
        ctx.beginPath();
        ctx.arc(0, 0, t.r + 4, 0, TAU);
        ctx.fill();
      }
      if (t.hit) {
        ctx.strokeStyle = '#5bb856';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, t.r + 5, 0, TAU);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  function drawApples() {
    for (const a of apples) {
      if (a.hit) continue;
      ctx.save();
      // Tali gantung dari atas
      ctx.strokeStyle = '#754c29';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(a.x, a.y - a.r + 2);
      ctx.stroke();

      // Simpul gantung di atas
      ctx.fillStyle = '#59361a';
      ctx.beginPath();
      ctx.arc(a.px, a.py, 4, 0, TAU);
      ctx.fill();

      // Badan apel merah mengkilap
      ctx.translate(a.x, a.y);
      const grad = ctx.createRadialGradient(-4, -5, 2, 0, 0, a.r + 2);
      grad.addColorStop(0, '#ff7b5c');
      grad.addColorStop(0.55, '#d6291e');
      grad.addColorStop(1, '#8c1512');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(-3.5, 1, a.r * 0.86, 0, TAU);
      ctx.arc(3.5, 1, a.r * 0.86, 0, TAU);
      ctx.fill();

      // Kilau cahaya apel
      ctx.fillStyle = 'rgba(255, 244, 224, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-5, -4, 3.2, 5.2, -0.35, 0, TAU);
      ctx.fill();

      // Tangkai & daun hijau
      ctx.strokeStyle = '#5c3618';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -a.r + 3);
      ctx.lineTo(2, -a.r - 5);
      ctx.stroke();

      ctx.fillStyle = '#4e9940';
      ctx.beginPath();
      ctx.ellipse(7, -a.r - 2, 6, 2.8, -0.35, 0, TAU);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawShields() {
    for (const s of shields) {
      ctx.save();
      const jx = s.shake > 0 ? Math.sin(simTime * 55) * s.shake * 8 : 0;
      ctx.translate(s.x + jx, s.y);

      // Badan kayu gelap tebal
      const grad = ctx.createLinearGradient(-s.w / 2, 0, s.w / 2, 0);
      grad.addColorStop(0, '#8f5932');
      grad.addColorStop(0.5, '#6b3e1f');
      grad.addColorStop(1, '#4a2912');
      ctx.fillStyle = grad;
      roundedRect(ctx, -s.w / 2, -s.h / 2, s.w, s.h, 5);
      ctx.fill();
      ctx.strokeStyle = '#331b0b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Pita besi perunggu penguat perisai
      ctx.fillStyle = '#b88c4a';
      ctx.fillRect(-s.w / 2 - 1, -s.h * 0.34, s.w + 2, 8);
      ctx.fillRect(-s.w / 2 - 1, s.h * 0.34 - 8, s.w + 2, 8);

      // Paku paku kecil
      ctx.fillStyle = '#f5dc9d';
      for (const py of [-s.h * 0.34 + 4, s.h * 0.34 - 4]) {
        ctx.beginPath();
        ctx.arc(0, py, 2, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawLanterns(time) {
    for (const l of lanterns) {
      if (l.exploded) continue;
      ctx.save();
      // Tali gantung lampion
      ctx.strokeStyle = '#6e3d20';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(l.x, 54);
      ctx.lineTo(l.x, l.y - l.r);
      ctx.stroke();

      ctx.translate(l.x, l.y);
      const pulse = 1 + Math.sin(time * 6 + l.phase) * 0.08;

      // Pijar hangat lampion
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, l.r * 2.3 * pulse);
      glow.addColorStop(0, 'rgba(255, 224, 112, 0.72)');
      glow.addColorStop(0.5, 'rgba(242, 92, 36, 0.32)');
      glow.addColorStop(1, 'rgba(242, 92, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, l.r * 2.3 * pulse, 0, TAU);
      ctx.fill();

      // Badan lampion kertas merah-oranye
      const body = ctx.createRadialGradient(0, -3, 3, 0, 0, l.r);
      body.addColorStop(0, '#ffe97d');
      body.addColorStop(0.45, '#f26526');
      body.addColorStop(1, '#a82118');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(0, 0, l.r * 0.92, l.r, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#6e1b12';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tulang vertikal lampion
      ctx.strokeStyle = 'rgba(110, 27, 18, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, l.r * 0.45, l.r, 0, 0, TAU);
      ctx.stroke();

      // Tutup atas-bawah emas & rumbai
      ctx.fillStyle = '#d99a32';
      ctx.fillRect(-8, -l.r - 3, 16, 5);
      ctx.fillRect(-7, l.r - 2, 14, 4);
      ctx.strokeStyle = '#f2b840';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, l.r + 2);
      ctx.lineTo(Math.sin(time * 5) * 3, l.r + 12);
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawGongs() {
    for (const g of gongs) {
      ctx.save();
      ctx.translate(g.x, g.y);
      const vib = g.ringTimer > 0 ? Math.sin(simTime * 55) * g.ringTimer * 3.5 : 0;
      ctx.rotate(g.angle);

      // Riak gema saat baru dipantuli
      if (g.hitPulse > 0) {
        ctx.strokeStyle = 'rgba(255, 232, 128, ' + g.hitPulse + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, vib, g.len * 0.56 * (1.2 - g.hitPulse * 0.2), 14 + (1 - g.hitPulse) * 16, 0, 0, TAU);
        ctx.stroke();
      }

      // Batang gong perunggu berkilau
      const half = g.len * 0.5;
      const grad = ctx.createLinearGradient(0, -8, 0, 8);
      grad.addColorStop(0, '#fff2a6');
      grad.addColorStop(0.45, '#e0a534');
      grad.addColorStop(1, '#8c5316');
      ctx.fillStyle = grad;
      roundedRect(ctx, -half, -7 + vib, g.len, 14, 7);
      ctx.fill();
      ctx.strokeStyle = '#5e340c';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Tonjolan tengah gong
      ctx.fillStyle = '#ffe580';
      ctx.beginPath();
      ctx.arc(0, vib, 6.5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#8c5316';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawArrows(time) {
    const skin = getSkin();
    for (const a of arrows) {
      if (a.out) continue;
      if (a.active && skin && skin.drawTrail) {
        skin.drawTrail(ctx, a.trail, time, { split: a.split });
      }
      if (skin && skin.drawArrow) {
        skin.drawArrow(ctx, a.x, a.y, a.angle, time, { len: ARROW_LEN, split: a.split });
      }
    }
  }

  function drawEffects() {
    const skin = getSkin();
    for (const sw of shockwaves) {
      ctx.save();
      ctx.globalAlpha = sw.life / sw.maxLife;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of particles) {
      if (p.useSkin && skin && skin.drawSpark) {
        skin.drawSpark(ctx, p);
      } else {
        ctx.save();
        ctx.globalAlpha = clamp(p.alpha || 1, 0, 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.6, -p.size * 0.6, p.size * 1.2, p.size * 1.2);
        ctx.restore();
      }
    }

    for (const fl of floats) {
      ctx.save();
      ctx.globalAlpha = clamp(fl.life / fl.maxLife, 0, 1);
      ctx.font = 'bold ' + Math.round(14 * fl.scale) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(34, 15, 7, 0.82)';
      ctx.fillText(fl.text, fl.x + 1.5, fl.y + 1.5);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  function drawArenaHud(time) {
    ctx.save();

    // 1. Panel Penunjuk Angin di atas tengah
    const wx = 128;
    const wy = 12;
    const ww = 224;
    const wh = 36;
    ctx.fillStyle = 'rgba(46, 24, 15, 0.84)';
    roundedRect(ctx, wx, wy, ww, wh, 10);
    ctx.fill();
    ctx.strokeStyle = '#e6a55a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const absW = Math.abs(currentWind);
    const windLabel = absW < 0.2
      ? 'ANGIN TENANG'
      : 'ANGIN ' + (currentWind > 0 ? '▶ ' : '◀ ') + absW.toFixed(1) + (gustWave ? ' ≈≈' : gustAmp > 0 ? ' ~' : '');
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(windLabel, wx + ww / 2, wy + 5);

    // Bar penunjuk arah & kekuatan angin
    const barX = wx + 20;
    const barY = wy + 22;
    const barW = ww - 40;
    const barH = 7;
    ctx.fillStyle = '#24120a';
    roundedRect(ctx, barX, barY, barW, barH, 3);
    ctx.fill();

    // Garis tengah bar angin
    const mid = barX + barW / 2;
    const frac = clamp(currentWind / 8, -1, 1);
    if (Math.abs(frac) > 0.02) {
      const fillW = (barW / 2) * Math.abs(frac);
      ctx.fillStyle = currentWind > 0 ? '#7ad46c' : '#f28246';
      roundedRect(ctx, frac > 0 ? mid : mid - fillW, barY, fillW, barH, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3d4';
    ctx.fillRect(mid - 1, barY - 1, 2, barH + 2);

    // 2. Sisa Sasaran di pojok kanan atas
    const rem = remainingObjectives();
    const tot = totalObjectives();
    ctx.fillStyle = 'rgba(46, 24, 15, 0.84)';
    roundedRect(ctx, W - 104, 12, 90, 36, 10);
    ctx.fill();
    ctx.strokeStyle = '#e6a55a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Ikon sasaran mini
    ctx.fillStyle = '#c93828';
    ctx.beginPath();
    ctx.arc(W - 84, 30, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f8edd8';
    ctx.beginPath();
    ctx.arc(W - 84, 30, 5.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f2b82e';
    ctx.beginPath();
    ctx.arc(W - 84, 30, 2.8, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((tot - rem) + '/' + tot, W - 68, 30);

    // 3. Fokus Badai / Kombo & Bullseye badge di pojok kiri atas
    if (feverActive || combo > 1 || bullseyes > 0) {
      ctx.fillStyle = feverActive ? 'rgba(138, 52, 12, 0.92)' : 'rgba(46, 24, 15, 0.84)';
      roundedRect(ctx, 14, 12, 106, 36, 10);
      ctx.fill();
      ctx.strokeStyle = feverActive ? '#ffe85c' : (combo > 1 ? '#ffd859' : '#d69952');
      ctx.lineWidth = feverActive ? 2.2 : 1.6;
      ctx.stroke();

      ctx.fillStyle = feverActive ? '#fff8b8' : '#ffe173';
      ctx.font = 'bold 11.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        feverActive ? 'BADAI ' + feverMultiplier() + '×' : (combo > 1 ? 'KOMBO ×' + combo : 'JANTUNG: ' + bullseyes),
        67,
        30
      );
    }

    // 4. Tombol & Meter Panah Belah (Split 3 Panah) di bawah kanan
    const sb = SPLIT_BTN;
    const pulse = splitReady && splitArmed ? 0.5 + 0.5 * Math.sin(time * 7) : 0;
    ctx.fillStyle = splitReady
      ? (splitArmed ? 'rgba(196, 88, 28, 0.94)' : 'rgba(72, 42, 24, 0.92)')
      : 'rgba(34, 18, 11, 0.86)';
    roundedRect(ctx, sb.x, sb.y, sb.w, sb.h, 8);
    ctx.fill();
    ctx.strokeStyle = splitReady ? (splitArmed ? '#ffe375' : '#e0a552') : 'rgba(214, 156, 94, 0.45)';
    ctx.lineWidth = splitReady && splitArmed ? 2.2 : 1.4;
    ctx.stroke();

    if (pulse > 0) {
      ctx.fillStyle = 'rgba(255, 224, 102, ' + (pulse * 0.22) + ')';
      roundedRect(ctx, sb.x + 2, sb.y + 2, sb.w - 4, sb.h - 4, 6);
      ctx.fill();
    }

    ctx.fillStyle = splitReady ? '#fff9e0' : '#d6b694';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(
      splitReady ? (splitArmed ? '3× BELAH AKTIF [E]' : 'BELAH SIAP [E]') : 'PANAH BELAH',
      sb.x + sb.w / 2,
      sb.y + 5
    );

    // 3 segmen pengisian
    const segGap = 5;
    const segW = (sb.w - 24 - segGap * 2) / 3;
    for (let i = 0; i < 3; i++) {
      const filled = splitReady || splitCharge >= i + 1;
      ctx.fillStyle = filled ? '#ffd859' : '#4a2b1a';
      roundedRect(ctx, sb.x + 12 + i * (segW + segGap), sb.y + 21, segW, 7, 3);
      ctx.fill();
    }

    ctx.restore();
  }

  function render(time) {
    ctx.save();
    if (shake > 0 && !Supis.reducedMotion) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    drawBackground(time);
    drawLeaves();
    drawGongs();
    drawShields();
    drawLanterns(time);
    drawTargets();
    drawApples();
    drawAimPreview();
    drawArcher(time);
    drawArrows(time);
    drawEffects();
    drawArenaHud(time);

    ctx.restore();
  }

  /* ---------- Kontrol Pointer & Keyboard ---------- */

  function isInsideSplitBtn(pt) {
    return pt.x >= SPLIT_BTN.x && pt.x <= SPLIT_BTN.x + SPLIT_BTN.w &&
           pt.y >= SPLIT_BTN.y && pt.y <= SPLIT_BTN.y + SPLIT_BTN.h;
  }

  function updateAimFromDrag() {
    if (!drag) return;
    const dx = drag.startX - drag.curX;
    const dy = drag.startY - drag.curY;
    const dist = Math.hypot(dx, dy);
    if (dist >= 12) {
      drag.active = true;
      aimMode = 'drag';
      aimAngle = clamp(Math.atan2(dy, dx), MIN_ANGLE, MAX_ANGLE);
      aimPower = clamp(dist / 145, 0.18, 1);
    } else {
      drag.active = false;
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || endState) return;
    const pt = view.toLogical(event);
    if (isInsideSplitBtn(pt)) {
      toggleSplit();
      return;
    }
    if (arrowsLeft <= 0) return;
    if (canvas.setPointerCapture && event.pointerId !== undefined) {
      try { canvas.setPointerCapture(event.pointerId); } catch (e) { /* abaikan */ }
    }
    drag = {
      pointerId: event.pointerId,
      startX: pt.x,
      startY: pt.y,
      curX: pt.x,
      curY: pt.y,
      active: false,
    };
    if (drawSoundTimer <= 0) {
      playSound('panah-draw');
      drawSoundTimer = 0.25;
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drag) return;
    if (drag.pointerId !== undefined && event.pointerId !== undefined && drag.pointerId !== event.pointerId) return;
    const pt = view.toLogical(event);
    drag.curX = pt.x;
    drag.curY = pt.y;
    updateAimFromDrag();
  });

  function finishDrag(event, cancel) {
    if (!drag) return;
    if (drag.pointerId !== undefined && event.pointerId !== undefined && drag.pointerId !== event.pointerId) return;
    const wasActive = drag.active;
    drag = null;
    if (!cancel && wasActive) {
      fireShot();
    }
  }

  canvas.addEventListener('pointerup', (event) => finishDrag(event, false));
  canvas.addEventListener('pointercancel', (event) => finishDrag(event, true));

  shell.onKey((code, info) => {
    if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' ||
        code === 'KeyW' || code === 'KeyS' || code === 'KeyA' || code === 'KeyD') {
      aimMode = 'keyboard';
      return true;
    }
    if ((code === 'Space' || code === 'Enter') && !(info && info.repeat)) {
      fireShot();
      return true;
    }
    if (code === 'KeyE' && !(info && info.repeat)) {
      toggleSplit();
      return true;
    }
    return false;
  });

  // Inisialisasi awal & jalankan loop
  setupLevel(1, shell.options.diff || 'normal');
  shell.loop(update, render);
  /* ---------- AI ---------- */

  /** Nilai satu bidikan bila dilepas pada waktu tertentu: lintasan dan gerak sasaran sama dengan update. */
  function foresee(angle, power, at) {
    const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;
    let x = BOW_X + Math.cos(angle) * 26;
    let y = BOW_Y + Math.sin(angle) * 26;
    let vx = Math.cos(angle) * speed;
    let vy = Math.sin(angle) * speed;
    let value = 0;
    let bounces = 0;
    let quiet = 0;
    const eaten = new Set();
    const sway = (o, t, key) => o['base' + key.toUpperCase()] + (o['m' + key] ? Math.sin(t * o.speed + o.phase) * o['m' + key] : 0);
    const dt = 1 / 120;
    for (let i = 0; i < 300; i++) {
      const t = at + i * dt;
      const wind = computeWind(t);
      const px = x;
      const py = y;
      vx += wind * WIND_ACCEL * dt;
      vy += GRAVITY * dt;
      x += vx * dt;
      y += vy * dt;
      quiet -= dt;
      for (const g of gongs) {
        if (quiet > 0 || bounces > 2) break;
        const gx = Math.cos(g.angle) * g.len * 0.5;
        const gy = Math.sin(g.angle) * g.len * 0.5;
        const near = distPointToSeg(x, y, g.x - gx, g.y - gy, g.x + gx, g.y + gy);
        if (near.dist > 10.5) continue;
        let nx = -Math.sin(g.angle);
        let ny = Math.cos(g.angle);
        if (vx * nx + vy * ny > 0) { nx = -nx; ny = -ny; }
        const dot = vx * nx + vy * ny;
        vx = (vx - 2 * dot * nx) * 0.94;
        vy = (vy - 2 * dot * ny) * 0.94;
        x = near.cx + nx * 12;
        y = near.cy + ny * 12;
        bounces++;
        quiet = 0.055;
      }
      for (const l of lanterns) {
        if (l.exploded || distPointToSeg(l.x, l.y, px, py, x, y).dist > l.r + 3) continue;
        for (const o of targets.concat(apples)) if (!o.hit && Math.hypot(o.x - l.x, o.y - l.y) <= l.blast + o.r) value += 150;
        return value;
      }
      for (const a of apples) {
        if (a.hit || eaten.has(a)) continue;
        const theta = Math.sin(t * a.speed + a.phase) * a.swing + wind * 0.015;
        const near = distPointToSeg(a.px + Math.sin(theta) * a.rope, a.py + Math.cos(theta) * a.rope, px, py, x, y);
        if (near.dist > a.r) continue;
        eaten.add(a);
        value += 240;
      }
      for (const o of targets) {
        const tx = sway(o, t, 'x');
        const ty = sway(o, t, 'y');
        const off = (px - tx) * (x - tx) <= 0 ? Math.abs(y - ty) : (py - ty) * (y - ty) <= 0 ? Math.abs(x - tx) : Infinity;
        if (off <= o.r) return value + (o.hit ? 0 : off < o.r * 0.36 ? 200 - off : off < o.r * 0.7 ? 110 : 70);
      }
      for (const s of shields) {
        if (Math.abs(x - sway(s, t, 'x')) <= s.w / 2 + 2 && Math.abs(y - sway(s, t, 'y')) <= s.h / 2 + 2) return value;
      }
      if (y >= GROUND_Y || x > W + 95 || x < -95) return value;
    }
    return value;
  }

  // Waktu lepas ditentukan dulu. Sebelum itu AI membandingkan banyak bidikan, lalu menarik busur perlahan.
  let brain = {};
  if (Supis.bot) shell.bot((dt, ai) => {
    if (brain.targets !== targets) brain = { targets };
    if (endState || arrowsLeft <= 0 || arrows.some((a) => a.active)) return;
    const slack = 1 - ai.skill;
    if (!brain.at) Object.assign(brain, { at: simTime + 0.9 + slack * (1.6 + ai.rand() * 1.6), best: { value: -1 }, goal: null });
    const left = brain.at - simTime;
    if (left > 0.5) {
      const goals = targets.concat(apples).filter((o) => !o.hit).concat(lanterns.filter((l) => !l.exploded), gongs);
      const until = performance.now() + 3; // jangan sampai menahan layar pemain
      for (let n = 0; n < 2 + 3 * ai.skill && performance.now() < until; n++) {
        const close = brain.best.value > 0 && ai.rand() < 0.6;
        let angle = close ? brain.best.angle + (ai.rand() - 0.5) * 0.05 : -1.4 + ai.rand() * 1.6;
        let power = close ? brain.best.power + (ai.rand() - 0.5) * 0.05 : -1;
        if (!close) {
          // Tenaga yang melewati satu benda pada sudut ini, dihitung tanpa angin lalu digeser sedikit.
          const o = goals[Math.floor(ai.rand() * goals.length)];
          const dx = o.x - BOW_X;
          const drop = o.y - BOW_Y - Math.tan(angle) * dx;
          if (dx < 20 || drop <= 0) continue;
          power = (Math.sqrt(GRAVITY * dx * dx / (2 * drop)) / Math.cos(angle) - MIN_SPEED) / (MAX_SPEED - MIN_SPEED) + (ai.rand() - 0.5) * 0.2;
          if (power < 0.1 || power > 1.1) continue;
        }
        const value = foresee(clamp(angle, MIN_ANGLE, MAX_ANGLE), clamp(power, 0.18, 1), brain.at);
        if (value > brain.best.value) brain.best = { value, angle, power };
      }
      return;
    }
    if (!brain.goal) {
      const miss = slack ** 2 * 0.5;
      brain.goal = {
        angle: brain.best.angle + (ai.rand() + ai.rand() - 1) * miss,
        power: brain.best.power + (ai.rand() + ai.rand() - 1) * miss,
      };
      playSound('panah-draw');
    }
    aimMode = 'keyboard';
    const share = Math.min(1, dt / Math.max(dt, left));
    aimAngle += (brain.goal.angle - aimAngle) * share;
    aimPower += (brain.goal.power - aimPower) * share;
    if (left > dt / 2) return;
    fireShot();
    brain.at = 0;
  });

  shell.ready();
})();
