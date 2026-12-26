/* Tambang Kilau — Swinging Claw Gold & Crystal Miner di 15 lorong gua steampunk.
   Vanilla JS (IIFE, 'use strict'), tanpa Path2D & tanpa dependensi eksternal. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const TAU = Math.PI * 2;
  const W = 480;
  const H = 680;
  const ANCHOR_X = 240;
  const ANCHOR_Y = 104;
  const BASE_LEN = 34;
  const MAX_ANGLE = 1.24;
  const EXTEND_SPEED = 490;
  const EMPTY_RETRACT_SPEED = 550;
  const TNT_RADIUS = 90;
  const DYN_BTN = { x: 368, y: 56, w: 100, h: 36 };

  // Definisi suara Web Audio kustom Tambang Kilau
  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'kilau-cast': [
        ['noise', 2200, 900, 0.06, 0.16, 0],
        ['triangle', 460, 260, 0.11, 0.24, 0],
      ],
      'kilau-grab': [
        ['noise', 1500, 650, 0.05, 0.22, 0],
        ['square', 280, 190, 0.07, 0.14, 0],
      ],
      'kilau-gold': [
        ['triangle', 784, 784, 0.07, 0.24, 0],
        ['triangle', 1047, 1047, 0.12, 0.24, 0.055],
        ['sine', 1568, 1568, 0.16, 0.16, 0.11],
      ],
      'kilau-gem': [
        ['sine', 1175, 1175, 0.07, 0.2, 0],
        ['sine', 1568, 1568, 0.08, 0.2, 0.05],
        ['triangle', 2093, 2349, 0.18, 0.18, 0.1],
      ],
      'kilau-rock': [
        ['noise', 700, 180, 0.14, 0.34, 0],
        ['triangle', 175, 82, 0.16, 0.32, 0],
      ],
      'kilau-tnt': [
        ['noise', 2400, 95, 0.38, 0.62, 0],
        ['sawtooth', 160, 38, 0.34, 0.34, 0],
        ['noise', 1100, 160, 0.24, 0.35, 0.1],
      ],
      'kilau-combo': [
        ['triangle', 880, 1175, 0.08, 0.22, 0],
        ['sine', 1319, 1760, 0.15, 0.2, 0.05],
      ],
    });
  }

  const DIFFS = {
    easy: {
      label: 'Santai',
      timeMult: 1.25,
      swingMult: 0.8,
      targetMult: 0.85,
      scoreMult: 1.0,
      extraDynamite: 1,
    },
    normal: {
      label: 'Normal',
      timeMult: 1.0,
      swingMult: 1.0,
      targetMult: 1.0,
      scoreMult: 1.0,
      extraDynamite: 0,
    },
    hard: {
      label: 'Ganas',
      timeMult: 1.0,
      swingMult: 1.24,
      targetMult: 1.15,
      scoreMult: 1.35,
      extraDynamite: 0,
    },
  };

  const ITEM_SPECS = {
    'gold-s': { r: 15, value: 140, weight: 1.0, valuable: true, kind: 'gold' },
    'gold-m': { r: 23, value: 280, weight: 2.1, valuable: true, kind: 'gold' },
    'gold-l': { r: 32, value: 540, weight: 3.9, valuable: true, kind: 'gold' },
    crystal: { r: 17, value: 440, weight: 0.9, valuable: true, kind: 'gem' },
    diamond: { r: 14, value: 680, weight: 0.7, valuable: true, kind: 'gem' },
    'rock-s': { r: 20, value: 25, weight: 3.5, valuable: false, kind: 'rock' },
    'rock-l': { r: 29, value: 45, weight: 5.2, valuable: false, kind: 'rock' },
    bag: { r: 20, value: 240, weight: 1.5, valuable: true, kind: 'bag' },
    mouse: { r: 17, value: 480, weight: 0.85, valuable: true, kind: 'mouse' },
    tnt: { r: 20, value: 0, weight: 1.0, valuable: false, kind: 'tnt' },
  };

  // 15 Lorong Tambang unik (semua name & goal unik, tersusun rapi tanpa tumpang tindih)
  const LEVELS = [
    {
      name: 'Pintu Tambang Lama',
      goal: 'Tarik bongkahan emas berkilau di lorong pembuka hingga tembus target skor.',
      time: 55,
      target: 850,
      dynamite: 1,
      items: [
        { t: 'gold-m', x: 120, y: 290 },
        { t: 'gold-s', x: 240, y: 265 },
        { t: 'gold-m', x: 360, y: 295 },
        { t: 'gold-s', x: 175, y: 395 },
        { t: 'gold-s', x: 305, y: 395 },
        { t: 'gold-l', x: 240, y: 505 },
        { t: 'gold-m', x: 95, y: 495 },
        { t: 'gold-m', x: 385, y: 495 },
        { t: 'rock-s', x: 190, y: 320 },
      ],
    },
    {
      name: 'Lapisan Emas Hangat',
      goal: 'Hindari batu granit berat atau hancurkan seketika dengan Dinamit Saku.',
      time: 58,
      target: 1150,
      dynamite: 2,
      items: [
        { t: 'gold-s', x: 95, y: 280 },
        { t: 'gold-m', x: 240, y: 295 },
        { t: 'gold-s', x: 385, y: 280 },
        { t: 'rock-s', x: 165, y: 355 },
        { t: 'rock-s', x: 315, y: 355 },
        { t: 'gold-l', x: 125, y: 485 },
        { t: 'gold-l', x: 355, y: 485 },
        { t: 'gold-m', x: 240, y: 455 },
        { t: 'gold-s', x: 240, y: 575 },
      ],
    },
    {
      name: 'Lorong Roda Gigi',
      goal: 'Bidik celah di antara batu besar untuk mengangkat emas raksasa di dasar gua.',
      time: 60,
      target: 1450,
      dynamite: 2,
      items: [
        { t: 'gold-m', x: 100, y: 295 },
        { t: 'gold-m', x: 380, y: 295 },
        { t: 'rock-l', x: 195, y: 340 },
        { t: 'rock-l', x: 290, y: 340 },
        { t: 'gold-s', x: 242, y: 265 },
        { t: 'gold-l', x: 240, y: 490 },
        { t: 'gold-l', x: 105, y: 515 },
        { t: 'gold-l', x: 375, y: 515 },
        { t: 'gold-s', x: 175, y: 595 },
        { t: 'gold-s', x: 305, y: 595 },
      ],
    },
    {
      name: 'Celah Batu Granit',
      goal: 'Jaga Kombo Kilau beruntun tanpa kena batu demi skor maksimal.',
      time: 60,
      target: 1650,
      dynamite: 2,
      items: [
        { t: 'rock-s', x: 125, y: 305 },
        { t: 'rock-s', x: 240, y: 325 },
        { t: 'rock-s', x: 355, y: 305 },
        { t: 'gold-s', x: 185, y: 265 },
        { t: 'gold-s', x: 295, y: 265 },
        { t: 'gold-m', x: 75, y: 420 },
        { t: 'gold-m', x: 405, y: 420 },
        { t: 'gold-l', x: 165, y: 485 },
        { t: 'gold-l', x: 315, y: 485 },
        { t: 'gold-l', x: 240, y: 590 },
        { t: 'rock-l', x: 85, y: 555 },
      ],
    },
    {
      name: 'Kilau Kristal Pertama',
      goal: 'Bidik kristal ungu dan berlian biru yang ringan namun bernilai tinggi.',
      time: 60,
      target: 2000,
      dynamite: 2,
      items: [
        { t: 'crystal', x: 120, y: 300 },
        { t: 'crystal', x: 360, y: 300 },
        { t: 'diamond', x: 240, y: 365 },
        { t: 'rock-s', x: 185, y: 340 },
        { t: 'rock-s', x: 295, y: 340 },
        { t: 'gold-m', x: 95, y: 460 },
        { t: 'gold-m', x: 385, y: 460 },
        { t: 'diamond', x: 160, y: 555 },
        { t: 'diamond', x: 320, y: 555 },
        { t: 'gold-l', x: 240, y: 525 },
        { t: 'crystal', x: 240, y: 615 },
      ],
    },
    {
      name: 'Gudang Kantong Misteri',
      goal: 'Buka Kantong Misteri untuk meraih Ramuan Kuat, emas bonus, atau dinamit ekstra.',
      time: 62,
      target: 2250,
      dynamite: 2,
      items: [
        { t: 'bag', x: 155, y: 285 },
        { t: 'bag', x: 325, y: 285 },
        { t: 'gold-s', x: 240, y: 260 },
        { t: 'rock-l', x: 130, y: 400 },
        { t: 'rock-l', x: 350, y: 400 },
        { t: 'crystal', x: 240, y: 385 },
        { t: 'gold-l', x: 115, y: 535 },
        { t: 'gold-l', x: 365, y: 535 },
        { t: 'diamond', x: 240, y: 500 },
        { t: 'bag', x: 240, y: 600 },
        { t: 'crystal', x: 75, y: 345 },
      ],
    },
    {
      name: 'Terowongan Tikus Berlian',
      goal: 'Baca langkah Tikus Tambang pembawa berlian yang berlari bolak-balik di lorong.',
      time: 62,
      target: 2450,
      dynamite: 2,
      items: [
        { t: 'mouse', x: 140, y: 300, minX: 55, maxX: 425, vx: 78 },
        { t: 'mouse', x: 340, y: 425, minX: 60, maxX: 420, vx: -92 },
        { t: 'gold-m', x: 100, y: 365 },
        { t: 'gold-m', x: 380, y: 365 },
        { t: 'rock-s', x: 240, y: 365 },
        { t: 'crystal', x: 145, y: 525 },
        { t: 'crystal', x: 335, y: 525 },
        { t: 'diamond', x: 240, y: 555 },
        { t: 'gold-l', x: 85, y: 565 },
        { t: 'gold-l', x: 395, y: 565 },
        { t: 'bag', x: 240, y: 245 },
      ],
    },
    {
      name: 'Simpang Lentera Kembar',
      goal: 'Padukan Ramuan Kuat, bidikan kristal, dan tangkapan dua tikus berlian.',
      time: 64,
      target: 2700,
      dynamite: 2,
      items: [
        { t: 'bag', x: 240, y: 270 },
        { t: 'mouse', x: 130, y: 335, minX: 55, maxX: 425, vx: 96 },
        { t: 'rock-s', x: 135, y: 405 },
        { t: 'rock-s', x: 345, y: 405 },
        { t: 'diamond', x: 240, y: 410 },
        { t: 'mouse', x: 350, y: 485, minX: 60, maxX: 420, vx: -108 },
        { t: 'crystal', x: 80, y: 475 },
        { t: 'crystal', x: 400, y: 475 },
        { t: 'gold-l', x: 155, y: 575 },
        { t: 'gold-l', x: 325, y: 575 },
        { t: 'diamond', x: 240, y: 610 },
        { t: 'bag', x: 95, y: 275 },
      ],
    },
    {
      name: 'Gudang Bubuk TNT',
      goal: 'Sentuh Tong TNT merah untuk menghancurkan batu & memanen permata di sekitarnya!',
      time: 62,
      target: 2800,
      dynamite: 2,
      items: [
        { t: 'tnt', x: 158, y: 355 },
        { t: 'rock-s', x: 106, y: 378 },
        { t: 'rock-s', x: 208, y: 392 },
        { t: 'crystal', x: 118, y: 428 },
        { t: 'diamond', x: 178, y: 432 },
        { t: 'tnt', x: 322, y: 355 },
        { t: 'rock-s', x: 272, y: 392 },
        { t: 'rock-s', x: 374, y: 378 },
        { t: 'gold-m', x: 358, y: 432 },
        { t: 'diamond', x: 304, y: 434 },
        { t: 'gold-l', x: 240, y: 545 },
        { t: 'crystal', x: 105, y: 560 },
        { t: 'crystal', x: 375, y: 560 },
      ],
    },
    {
      name: 'Rantai Ledakan Batu',
      goal: 'Picu ledakan Tong TNT berantai untuk membuka gugusan emas & berlian terkubur.',
      time: 64,
      target: 3100,
      dynamite: 2,
      items: [
        { t: 'tnt', x: 240, y: 332 },
        { t: 'tnt', x: 176, y: 392 },
        { t: 'tnt', x: 304, y: 392 },
        { t: 'rock-l', x: 240, y: 412 },
        { t: 'rock-s', x: 122, y: 372 },
        { t: 'rock-s', x: 358, y: 372 },
        { t: 'diamond', x: 145, y: 458 },
        { t: 'diamond', x: 335, y: 458 },
        { t: 'crystal', x: 240, y: 482 },
        { t: 'gold-l', x: 240, y: 565 },
        { t: 'bag', x: 90, y: 495 },
        { t: 'bag', x: 390, y: 495 },
        { t: 'crystal', x: 155, y: 595 },
        { t: 'crystal', x: 325, y: 595 },
      ],
    },
    {
      name: 'Kamar Kristal Berlapis',
      goal: 'Tembus lapisan batu granit dengan TNT dan panen barisan kristal murni.',
      time: 65,
      target: 3350,
      dynamite: 2,
      items: [
        { t: 'rock-s', x: 100, y: 325 },
        { t: 'rock-s', x: 202, y: 325 },
        { t: 'rock-s', x: 278, y: 325 },
        { t: 'rock-s', x: 380, y: 325 },
        { t: 'tnt', x: 150, y: 342 },
        { t: 'tnt', x: 330, y: 342 },
        { t: 'diamond', x: 112, y: 405 },
        { t: 'crystal', x: 195, y: 405 },
        { t: 'crystal', x: 285, y: 405 },
        { t: 'diamond', x: 368, y: 405 },
        { t: 'mouse', x: 240, y: 485, minX: 65, maxX: 415, vx: 115 },
        { t: 'gold-l', x: 130, y: 575 },
        { t: 'gold-l', x: 350, y: 575 },
        { t: 'diamond', x: 240, y: 585 },
      ],
    },
    {
      name: 'Tambang Bawah Rel',
      goal: 'Kuasai lorong padat berisi tikus gesit, kantong misteri, dan Tong TNT pusat.',
      time: 66,
      target: 3600,
      dynamite: 3,
      items: [
        { t: 'mouse', x: 110, y: 275, minX: 55, maxX: 425, vx: 118 },
        { t: 'bag', x: 95, y: 350 },
        { t: 'bag', x: 385, y: 350 },
        { t: 'tnt', x: 240, y: 368 },
        { t: 'rock-l', x: 178, y: 378 },
        { t: 'rock-l', x: 302, y: 378 },
        { t: 'diamond', x: 205, y: 435 },
        { t: 'diamond', x: 275, y: 435 },
        { t: 'mouse', x: 360, y: 500, minX: 60, maxX: 420, vx: -124 },
        { t: 'gold-l', x: 100, y: 565 },
        { t: 'gold-l', x: 380, y: 565 },
        { t: 'crystal', x: 190, y: 590 },
        { t: 'crystal', x: 290, y: 590 },
        { t: 'diamond', x: 240, y: 625 },
      ],
    },
    {
      name: 'Sarang Naga Kristal',
      goal: 'Masuki Gua Naga Kristal: panen berlian besar di balik kawalan batu & tikus cepat.',
      time: 68,
      target: 3900,
      dynamite: 3,
      items: [
        { t: 'mouse', x: 150, y: 275, minX: 55, maxX: 425, vx: 130 },
        { t: 'rock-l', x: 104, y: 365 },
        { t: 'rock-l', x: 376, y: 365 },
        { t: 'tnt', x: 162, y: 390 },
        { t: 'tnt', x: 318, y: 390 },
        { t: 'diamond', x: 105, y: 445 },
        { t: 'diamond', x: 240, y: 370 },
        { t: 'diamond', x: 375, y: 445 },
        { t: 'crystal', x: 200, y: 455 },
        { t: 'crystal', x: 280, y: 455 },
        { t: 'mouse', x: 330, y: 525, minX: 60, maxX: 420, vx: -135 },
        { t: 'bag', x: 240, y: 575 },
        { t: 'gold-l', x: 105, y: 590 },
        { t: 'gold-l', x: 375, y: 590 },
        { t: 'diamond', x: 185, y: 620 },
        { t: 'diamond', x: 295, y: 620 },
      ],
    },
    {
      name: 'Teras Permata Purba',
      goal: 'Runtuhkan benteng granit purba lewat TNT berantai dan sambar semua berlian.',
      time: 70,
      target: 4250,
      dynamite: 3,
      items: [
        { t: 'bag', x: 115, y: 265 },
        { t: 'bag', x: 365, y: 265 },
        { t: 'mouse', x: 240, y: 300, minX: 60, maxX: 420, vx: 138 },
        { t: 'rock-s', x: 95, y: 365 },
        { t: 'rock-l', x: 240, y: 365 },
        { t: 'rock-s', x: 385, y: 365 },
        { t: 'tnt', x: 168, y: 385 },
        { t: 'tnt', x: 312, y: 385 },
        { t: 'diamond', x: 135, y: 450 },
        { t: 'diamond', x: 240, y: 445 },
        { t: 'diamond', x: 345, y: 450 },
        { t: 'mouse', x: 120, y: 515, minX: 55, maxX: 425, vx: -145 },
        { t: 'crystal', x: 75, y: 570 },
        { t: 'crystal', x: 405, y: 570 },
        { t: 'gold-l', x: 165, y: 590 },
        { t: 'gold-l', x: 315, y: 590 },
        { t: 'diamond', x: 240, y: 615 },
      ],
    },
    {
      name: 'Jantung Tambang Kilau',
      goal: 'Taklukkan lorong puncak penuh berlian purba, 3 tikus cepat, dan TNT berantai!',
      time: 72,
      target: 4700,
      dynamite: 3,
      items: [
        { t: 'mouse', x: 100, y: 260, minX: 55, maxX: 425, vx: 145 },
        { t: 'bag', x: 240, y: 255 },
        { t: 'rock-l', x: 118, y: 345 },
        { t: 'rock-l', x: 362, y: 345 },
        { t: 'tnt', x: 185, y: 370 },
        { t: 'tnt', x: 295, y: 370 },
        { t: 'tnt', x: 240, y: 425 },
        { t: 'diamond', x: 100, y: 415 },
        { t: 'diamond', x: 240, y: 350 },
        { t: 'diamond', x: 380, y: 415 },
        { t: 'crystal', x: 165, y: 455 },
        { t: 'crystal', x: 315, y: 455 },
        { t: 'mouse', x: 370, y: 505, minX: 60, maxX: 420, vx: -152 },
        { t: 'mouse', x: 140, y: 560, minX: 60, maxX: 420, vx: 142 },
        { t: 'diamond', x: 80, y: 610 },
        { t: 'diamond', x: 240, y: 615 },
        { t: 'diamond', x: 400, y: 610 },
        { t: 'gold-l', x: 160, y: 618 },
        { t: 'gold-l', x: 320, y: 618 },
      ],
    },
  ];

  // Pembantu gambar (tanpa Path2D)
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

  function drawStar(ctx, x, y, outerR, innerR, points, rot, fill) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function formatClock(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }

  function formatNum(n) {
    return typeof Supis.formatNumber === 'function' ? Supis.formatNumber(Math.round(n)) : String(Math.round(n));
  }

  function comboMultiplier(streak) {
    if (streak <= 1) return 1;
    return Math.min(3, 1 + (streak - 1) * 0.5);
  }

  function activeSkin() {
    if (Supis.skins && typeof Supis.skins.data === 'function') {
      const s = Supis.skins.data('tambang-kilau');
      if (s) return s;
    }
    return null;
  }

  // Elemen dekoratif gua deterministik
  const BG_STRATA = [];
  for (let i = 0; i < 18; i++) {
    BG_STRATA.push({
      x: ((i * 97 + 23) % 440) + 20,
      y: 155 + ((i * 73 + 31) % 490),
      rx: 28 + ((i * 19) % 44),
      ry: 10 + ((i * 13) % 16),
      a: ((i % 5) - 2) * 0.14,
      tone: i % 2 === 0 ? 'rgba(18, 10, 5, 0.36)' : 'rgba(72, 46, 26, 0.22)',
    });
  }

  const BG_VEINS = [];
  for (let i = 0; i < 12; i++) {
    BG_VEINS.push({
      x: 34 + ((i * 131 + 41) % 412),
      y: 175 + ((i * 97 + 19) % 455),
      size: 4 + (i % 4) * 1.6,
      color: i % 3 === 0 ? '#ffd257' : (i % 3 === 1 ? '#b26bff' : '#57dfff'),
      phase: i * 1.1,
    });
  }

  const DUST_MOTES = [];
  for (let i = 0; i < 24; i++) {
    DUST_MOTES.push({
      x: ((i * 67 + 17) % 440) + 20,
      y: 120 + ((i * 89 + 11) % 520),
      r: 1.1 + (i % 3) * 0.7,
      speed: 8 + (i % 5) * 3.5,
      phase: i * 0.85,
    });
  }

  // State ronde
  let levelNum = 1;
  let diffKey = 'normal';
  let diff = DIFFS.normal;
  let levelDef = LEVELS[0];
  let score = 0;
  let targetScore = 850;
  let timeLeft = 55;
  let totalTime = 55;
  let dynamite = 1;
  let strongTimer = 0;
  let comboStreak = 0;
  let bagSeq = 0;
  let roundTime = 0;
  let hitstop = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let gearAngle = 0;
  let animTime = 0;
  let lastClockStr = '';

  let items = [];
  let particles = [];
  let shocks = [];
  let popups = [];

  const claw = {
    state: 'idle', // 'idle' | 'extend' | 'retract'
    swingPhase: 0,
    angle: 0,
    length: BASE_LEN,
    openAmt: 0.85,
    grabbed: null,
  };

  function clawTip() {
    return {
      x: ANCHOR_X + Math.sin(claw.angle) * claw.length,
      y: ANCHOR_Y + Math.cos(claw.angle) * claw.length,
    };
  }

  function spawnParticles(x, y, count, colors, opts) {
    const o = opts || {};
    const speedMin = o.speedMin || 45;
    const speedMax = o.speedMax || 175;
    const sizeMin = o.sizeMin || 2.5;
    const sizeMax = o.sizeMax || 5.2;
    const grav = o.gravity !== undefined ? o.gravity : 240;
    const lifeBase = o.life || 0.65;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (o.upBoost || 30),
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 9,
        life: lifeBase * (0.7 + Math.random() * 0.5),
        maxLife: lifeBase,
        gravity: grav,
        color: colors[i % colors.length],
        useSkin: Boolean(o.useSkin),
        coin: Boolean(o.coin && i % 2 === 0),
        chunk: Boolean(o.chunk),
      });
    }
  }

  function addPopup(x, y, text, color, scale) {
    popups.push({
      x: Math.max(48, Math.min(W - 48, x)),
      y: Math.max(76, Math.min(H - 36, y)),
      text,
      color: color || '#ffe27a',
      scale: scale || 1,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  function triggerShake(duration, mag) {
    if (Supis.reducedMotion) return;
    shakeTime = Math.max(shakeTime, duration);
    shakeMag = Math.max(shakeMag, mag);
  }

  function updateHud() {
    shell.setHud('level', levelNum + '/' + LEVELS.length);
    shell.setHud('score', Math.round(score));
    const clk = formatClock(timeLeft);
    if (clk !== lastClockStr) {
      lastClockStr = clk;
      shell.setHud('time', clk);
    }
  }

  function buildLevel(lvIndex, chosenDiff) {
    levelNum = Math.max(1, Math.min(LEVELS.length, lvIndex || 1));
    diffKey = DIFFS[chosenDiff] ? chosenDiff : 'normal';
    diff = DIFFS[diffKey];
    levelDef = LEVELS[levelNum - 1];

    score = 0;
    targetScore = Math.round((levelDef.target * diff.targetMult) / 10) * 10;
    totalTime = Math.round(levelDef.time * diff.timeMult);
    timeLeft = totalTime;
    dynamite = levelDef.dynamite + diff.extraDynamite;
    strongTimer = 0;
    comboStreak = 0;
    bagSeq = levelNum % 3;
    roundTime = 0;
    hitstop = 0;
    shakeTime = 0;
    shakeMag = 0;
    lastClockStr = '';

    claw.state = 'idle';
    claw.swingPhase = 0;
    claw.angle = 0;
    claw.length = BASE_LEN;
    claw.openAmt = 0.85;
    claw.grabbed = null;

    particles = [];
    shocks = [];
    popups = [];

    items = levelDef.items.map((def, idx) => {
      const spec = ITEM_SPECS[def.t];
      return {
        id: idx + 1,
        type: def.t,
        kind: spec.kind,
        x: def.x,
        y: def.y,
        r: spec.r,
        value: spec.value,
        weight: spec.weight,
        valuable: spec.valuable,
        minX: def.minX !== undefined ? def.minX : def.x,
        maxX: def.maxX !== undefined ? def.maxX : def.x,
        vx: def.vx || 0,
        facing: (def.vx || 1) >= 0 ? 1 : -1,
        seed: idx * 1.7 + levelNum * 0.9,
        alive: true,
        grabbed: false,
      };
    });

    updateHud();
  }

  function remainingValuables() {
    let count = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].alive && items[i].valuable) count++;
    }
    return count;
  }

  function finishRound(won, earlyClear) {
    if (shell.state !== 'playing') return;
    if (won && earlyClear && timeLeft > 0) {
      const timeBonus = Math.round(timeLeft * 12 * diff.scoreMult);
      score += timeBonus;
    }
    const finalScore = Math.max(0, Math.round(score));
    shell.setHud('score', finalScore);

    if (won) {
      let stars = 1;
      if (finalScore >= Math.round(targetScore * 1.55)) stars = 3;
      else if (finalScore >= Math.round(targetScore * 1.25)) stars = 2;

      const msg = earlyClear
        ? 'Semua harta lorong terangkat! Skor ' + formatNum(finalScore) + ' (target ' + formatNum(targetScore) + ').'
        : 'Target tercapai! Skor ' + formatNum(finalScore) + ' dari target ' + formatNum(targetScore) + '.';
      shell.finish({
        result: 'win',
        stars,
        score: finalScore,
        title: 'Lorong Tuntas!',
        message: msg,
      });
    } else {
      shell.finish({
        result: 'lose',
        stars: 0,
        score: finalScore,
        title: 'Waktu Habis!',
        message: 'Skor ' + formatNum(finalScore) + ' belum mencapai target ' + formatNum(targetScore) + '.',
      });
    }
  }

  function checkEarlyClear() {
    if (shell.state !== 'playing') return;
    if (remainingValuables() === 0) {
      if (score >= targetScore) {
        finishRound(true, true);
      } else {
        // Jika tidak ada lagi benda tersisa sama sekali dan skor < target
        const anyLeft = items.some((it) => it.alive);
        if (!anyLeft) finishRound(false, false);
      }
    }
  }

  function awardItem(item, px, py, fromTnt) {
    const skin = activeSkin();
    const sparkCols = (skin && skin.sparkColors) || ['#ffe596', '#ffae3b', '#ffffff'];

    if (item.kind === 'rock') {
      comboStreak = 0;
      const pts = Math.max(1, Math.round(item.value * diff.scoreMult));
      score += pts;
      if (Supis.sound) Supis.sound.play('kilau-rock');
      addPopup(px, py, '+' + pts, '#c4b5a5', 0.9);
      spawnParticles(px, py, 8, ['#9c8d7e', '#6e6256', '#d1c4b4'], { chunk: true });
      updateHud();
      return;
    }

    // Semua barang berharga menaikkan Kombo Kilau!
    comboStreak++;
    const mult = comboMultiplier(comboStreak);

    if (item.kind === 'bag') {
      // Kantong Misteri: rotasi adil antara Ramuan Kuat 12d, Emas Bonus, dan +1 Dinamit
      const roll = bagSeq % 3;
      bagSeq++;
      let chosen = roll;
      if (chosen === 2 && dynamite >= 4) chosen = 0;
      if (chosen === 1 && strongTimer > 5) chosen = 0;

      if (chosen === 1) {
        strongTimer = 12;
        const pts = Math.round(160 * mult * diff.scoreMult);
        score += pts;
        addPopup(px, py - 10, 'RAMUAN KUAT 12d!', '#72ff9e', 1.15);
        addPopup(px, py + 12, '+' + pts, '#ffe27a', 0.95);
        spawnParticles(px, py, 16, ['#72ff9e', '#ffe27a', '#ffffff'], { useSkin: true });
      } else if (chosen === 2) {
        dynamite++;
        const pts = Math.round(140 * mult * diff.scoreMult);
        score += pts;
        addPopup(px, py - 10, '+1 DINAMIT SAKU!', '#ff9457', 1.15);
        addPopup(px, py + 12, '+' + pts, '#ffe27a', 0.95);
        spawnParticles(px, py, 14, ['#ff7b3b', '#ffe27a', '#ffffff'], { useSkin: true });
      } else {
        const bonusBase = 380 + (item.id % 3) * 60;
        const pts = Math.round(bonusBase * mult * diff.scoreMult);
        score += pts;
        addPopup(px, py - 8, 'EMAS MISTERI +' + pts + '!', '#ffd859', 1.15);
        spawnParticles(px, py, 18, sparkCols, { useSkin: true, coin: true });
      }
      if (Supis.sound) Supis.sound.play('kilau-gold');
    } else {
      const pts = Math.round(item.value * mult * diff.scoreMult);
      score += pts;
      const isGem = item.kind === 'gem' || item.kind === 'mouse';
      if (Supis.sound) Supis.sound.play(isGem ? 'kilau-gem' : 'kilau-gold');
      const col = item.type === 'diamond' || item.kind === 'mouse'
        ? '#7ff3ff'
        : (item.type === 'crystal' ? '#df9cff' : '#ffe066');
      addPopup(px, py - 6, '+' + pts, col, mult >= 2 ? 1.18 : 1.0);
      spawnParticles(px, py, isGem ? 16 : 12, isGem ? ['#ffffff', col, '#ffe596'] : sparkCols, {
        useSkin: true,
        coin: skin && skin.id === 'naga',
      });
    }

    if (comboStreak >= 2 && !fromTnt) {
      const pitch = 1 + Math.min(0.65, (comboStreak - 1) * 0.13);
      if (Supis.sound) Supis.sound.play('kilau-combo', pitch);
      addPopup(ANCHOR_X, ANCHOR_Y + 34, 'KOMBO ×' + mult + '!', '#ffcf4d', 1.05);
    }

    updateHud();
  }

  function detonateTnt(tntItem, depth) {
    if (!tntItem.alive) return;
    tntItem.alive = false;
    tntItem.grabbed = false;

    const tx = tntItem.x;
    const ty = tntItem.y;
    if (Supis.sound) Supis.sound.play('kilau-tnt');
    triggerShake(0.35, 9);
    shocks.push({ x: tx, y: ty, r: 10, maxR: TNT_RADIUS + 8, life: 0.36, maxLife: 0.36, color: '#ff8c38' });
    spawnParticles(tx, ty, 28, ['#fff299', '#ff7b29', '#ff361c', '#543528'], {
      speedMin: 80,
      speedMax: 290,
      sizeMin: 3,
      sizeMax: 7,
      upBoost: 50,
      life: 0.72,
    });
    addPopup(tx, ty - 14, 'DUAR! TNT!', '#ff9b42', 1.25);

    const chained = [];
    let harvested = 0;
    for (let i = 0; i < items.length; i++) {
      const other = items[i];
      if (!other.alive || other === tntItem) continue;
      const dist = Math.hypot(other.x - tx, other.y - ty);
      if (dist <= TNT_RADIUS + other.r * 0.45) {
        if (other.kind === 'tnt') {
          chained.push(other);
        } else if (other.kind === 'rock') {
          other.alive = false;
          spawnParticles(other.x, other.y, 12, ['#9c8d7e', '#63564b', '#d1c4b4'], {
            speedMin: 60,
            speedMax: 200,
            chunk: true,
          });
        } else if (other.valuable) {
          other.alive = false;
          awardItem(other, other.x, other.y, true);
          harvested++;
        }
      }
    }

    if (harvested > 0 && comboStreak >= 2 && Supis.sound) {
      const pitch = 1 + Math.min(0.65, (comboStreak - 1) * 0.12);
      Supis.sound.play('kilau-combo', pitch);
    }

    if ((depth || 0) < 4) {
      for (let i = 0; i < chained.length; i++) {
        detonateTnt(chained[i], (depth || 0) + 1);
      }
    }

    checkEarlyClear();
  }

  function castClaw() {
    if (shell.state !== 'playing') return false;
    if (claw.state !== 'idle') return false;
    claw.state = 'extend';
    claw.openAmt = 0.92;
    if (Supis.sound) Supis.sound.play('kilau-cast');
    return true;
  }

  function useDynamite() {
    if (shell.state !== 'playing') return false;
    if (claw.state !== 'retract' || !claw.grabbed || dynamite <= 0) return false;
    dynamite--;
    const target = claw.grabbed;
    claw.grabbed = null;
    target.alive = false;
    target.grabbed = false;

    const tip = clawTip();
    if (Supis.sound) Supis.sound.play('kilau-tnt');
    triggerShake(0.26, 7);
    shocks.push({ x: tip.x, y: tip.y, r: 8, maxR: 54, life: 0.28, maxLife: 0.28, color: '#ff7030' });
    spawnParticles(tip.x, tip.y, 22, ['#fff299', '#ff7b29', '#ff361c', '#8f7d6c'], {
      speedMin: 70,
      speedMax: 240,
      sizeMin: 3,
      sizeMax: 6,
      chunk: true,
    });
    addPopup(tip.x, tip.y - 12, 'BOM! BEBAS!', '#ff964f', 1.12);
    checkEarlyClear();
    return true;
  }

  function update(dt) {
    if (shell.state !== 'playing') return;

    animTime += dt;
    roundTime += dt;

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMag = 0;
    }

    // Timer ronde
    timeLeft = Math.max(0, timeLeft - dt);
    updateHud();
    if (timeLeft <= 0) {
      finishRound(score >= targetScore, false);
      return;
    }

    if (strongTimer > 0) {
      strongTimer = Math.max(0, strongTimer - dt);
    }

    // Update partikel, shockwaves, dan popup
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
      p.rot += p.vrot * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = shocks.length - 1; i >= 0; i--) {
      const s = shocks[i];
      s.life -= dt;
      if (s.life <= 0) {
        shocks.splice(i, 1);
        continue;
      }
      const f = 1 - s.life / s.maxLife;
      s.r = 8 + (s.maxR - 8) * (1 - (1 - f) * (1 - f));
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        popups.splice(i, 1);
        continue;
      }
      pop.y -= 36 * dt;
    }

    // Tikus tambang tetap berlari mulus
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.alive || it.grabbed || it.kind !== 'mouse') continue;
      it.x += it.vx * dt;
      if (it.x <= it.minX) {
        it.x = it.minX;
        it.vx = Math.abs(it.vx);
        it.facing = 1;
      } else if (it.x >= it.maxX) {
        it.x = it.maxX;
        it.vx = -Math.abs(it.vx);
        it.facing = -1;
      }
    }

    // Micro hit-stop setelah capit menjepit
    if (hitstop > 0) {
      hitstop = Math.max(0, hitstop - dt);
      return;
    }

    // Mesin status capit
    const skin = activeSkin();
    if (claw.state === 'idle') {
      const swingSpeed = 1.92 * diff.swingMult;
      claw.swingPhase += dt * swingSpeed;
      claw.angle = Math.sin(claw.swingPhase) * MAX_ANGLE;
      claw.length = BASE_LEN;
      claw.openAmt += (0.78 - claw.openAmt) * Math.min(1, dt * 10);
      gearAngle += Math.cos(claw.swingPhase) * dt * 1.4;
    } else if (claw.state === 'extend') {
      claw.length += EXTEND_SPEED * dt;
      gearAngle += dt * 9.5;
      claw.openAmt += (0.95 - claw.openAmt) * Math.min(1, dt * 12);

      const tip = clawTip();

      // Jejak partikel skin saat capit melesat
      if (skin && skin.id !== 'perunggu' && Math.random() < 0.45) {
        spawnParticles(tip.x, tip.y, 1, skin.sparkColors, {
          speedMin: 10,
          speedMax: 35,
          sizeMin: 2,
          sizeMax: 3.6,
          gravity: skin.id === 'magma' ? -40 : 20,
          life: 0.35,
          useSkin: true,
          coin: false,
        });
      }

      // Cek batas arena
      if (tip.x <= 18 || tip.x >= W - 18 || tip.y >= H - 16) {
        claw.state = 'retract';
        if (Supis.sound) Supis.sound.play('kilau-grab', 1.35);
        return;
      }

      // Cek benturan dengan benda tambang
      let hit = null;
      let bestDist = Infinity;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (!it.alive) continue;
        const dist = Math.hypot(tip.x - it.x, tip.y - it.y);
        const pad = it.valuable ? 11 : 8;
        if (dist <= it.r + pad && dist < bestDist) {
          bestDist = dist;
          hit = it;
        }
      }

      if (hit) {
        if (hit.kind === 'tnt') {
          claw.state = 'retract';
          detonateTnt(hit, 0);
        } else {
          hit.grabbed = true;
          claw.grabbed = hit;
          claw.state = 'retract';
          hitstop = 0.035;
          if (Supis.sound) Supis.sound.play('kilau-grab', hit.kind === 'rock' ? 0.78 : 1.08);
          if (hit.kind === 'rock') triggerShake(0.1, 3);
          spawnParticles(hit.x, hit.y, 7, ['#ffe8a3', '#ffffff', '#b88850'], {
            speedMin: 30,
            speedMax: 110,
            sizeMin: 2,
            sizeMax: 3.8,
            life: 0.36,
          });
        }
      }
    } else if (claw.state === 'retract') {
      let speed = EMPTY_RETRACT_SPEED;
      if (claw.grabbed) {
        const basePull = 520 / (1 + claw.grabbed.weight * 0.54);
        speed = strongTimer > 0 ? Math.max(365, basePull * 2.15) : basePull;
        claw.openAmt += (0.28 - claw.openAmt) * Math.min(1, dt * 12);
      } else {
        claw.openAmt += (0.55 - claw.openAmt) * Math.min(1, dt * 10);
      }

      claw.length = Math.max(BASE_LEN, claw.length - speed * dt);
      gearAngle -= (speed / 55) * dt;

      const tip = clawTip();
      if (claw.grabbed) {
        const offset = Math.min(18, claw.grabbed.r * 0.68);
        claw.grabbed.x = tip.x + Math.sin(claw.angle) * offset;
        claw.grabbed.y = tip.y + Math.cos(claw.angle) * offset;
      }

      if (claw.length <= BASE_LEN + 0.5) {
        claw.length = BASE_LEN;
        claw.state = 'idle';
        if (claw.grabbed) {
          const collected = claw.grabbed;
          claw.grabbed = null;
          collected.alive = false;
          collected.grabbed = false;
          awardItem(collected, ANCHOR_X, ANCHOR_Y + 26, false);
          checkEarlyClear();
        }
      }
    }
  }

  /* ---------- Penggambaran Arena & Benda Tambang ---------- */

  function drawBackground(ctx, t) {
    // Latar batu gua cokelat-obsidian hangat
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#170f09');
    bg.addColorStop(0.18, '#21150d');
    bg.addColorStop(0.55, '#2b1c12');
    bg.addColorStop(1, '#160e08');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Lapisan batu gua di belakang
    for (let i = 0; i < BG_STRATA.length; i++) {
      const s = BG_STRATA[i];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.a);
      ctx.fillStyle = s.tone;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Urat mineral berkedip halus di dinding gua
    for (let i = 0; i < BG_VEINS.length; i++) {
      const v = BG_VEINS[i];
      const pulse = 0.18 + 0.22 * (Math.sin(t * 2.2 + v.phase) * 0.5 + 0.5);
      ctx.save();
      ctx.globalAlpha = pulse;
      drawStar(ctx, v.x, v.y, v.size, v.size * 0.4, 4, v.phase, v.color);
      ctx.restore();
    }

    // Kerucut cahaya lentera keemasan hangat dari kiri & kanan atas
    const flicker = 0.94 + 0.06 * Math.sin(t * 7.3) * Math.cos(t * 11.1);
    for (const lx of [52, W - 52]) {
      const cone = ctx.createRadialGradient(lx, 118, 6, lx, 250, 260);
      cone.addColorStop(0, 'rgba(255, 206, 98, ' + (0.28 * flicker).toFixed(3) + ')');
      cone.addColorStop(0.5, 'rgba(235, 145, 48, ' + (0.1 * flicker).toFixed(3) + ')');
      cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cone;
      ctx.fillRect(0, 100, W, H - 100);
    }

    // Tiang penyangga kayu di kiri & kanan gua
    for (const px of [0, W - 14]) {
      const post = ctx.createLinearGradient(px, 0, px + 14, 0);
      post.addColorStop(0, '#361f0e');
      post.addColorStop(0.5, '#593418');
      post.addColorStop(1, '#291609');
      ctx.fillStyle = post;
      ctx.fillRect(px, 98, 14, H - 98);
      // Pengikat besi tembaga
      ctx.fillStyle = '#8f5a2c';
      for (let by = 180; by < H; by += 140) {
        ctx.fillRect(px, by, 14, 6);
      }
    }

    // Debu keemasan melayang pelan di sinar lentera
    if (!Supis.reducedMotion) {
      ctx.save();
      for (let i = 0; i < DUST_MOTES.length; i++) {
        const d = DUST_MOTES[i];
        const py = 124 + ((d.y - 124 - t * d.speed) % 520 + 520) % 520;
        const px = d.x + Math.sin(t * 1.1 + d.phase) * 10;
        ctx.globalAlpha = 0.22 + 0.25 * Math.sin(t * 2.4 + d.phase);
        ctx.fillStyle = '#ffe394';
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Rel lori & balok penyangga kayu atas (y = 94..116)
    ctx.fillStyle = '#24140a';
    ctx.fillRect(0, 0, W, 102);

    // Lori tambang kecil di atas rel kiri-tengah yang makin penuh emas seiring skor!
    drawMinecart(ctx, 142, 92, t);

    // Rel besi mendatar
    ctx.fillStyle = '#8b735b';
    ctx.fillRect(0, 96, W, 3);
    ctx.fillStyle = '#d6b692';
    ctx.fillRect(0, 96, W, 1.2);

    // Balok penyangga kayu melintang
    const beam = ctx.createLinearGradient(0, 99, 0, 116);
    beam.addColorStop(0, '#6e411d');
    beam.addColorStop(0.5, '#4d2b12');
    beam.addColorStop(1, '#2b1608');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 99, W, 16);
    ctx.strokeStyle = '#9e6734';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 99.5);
    ctx.lineTo(W, 99.5);
    ctx.stroke();

    // Paku keling di balok kayu
    ctx.fillStyle = '#c98e49';
    for (let rx = 24; rx < W; rx += 48) {
      ctx.beginPath();
      ctx.arc(rx, 107, 2.2, 0, TAU);
      ctx.fill();
    }

    // Lentera gantung kiri & kanan
    for (const lx of [52, W - 52]) {
      drawLantern(ctx, lx, 115, t, lx < 100 ? 0 : 1.7);
    }
  }

  function drawMinecart(ctx, cx, y, t) {
    ctx.save();
    ctx.translate(cx, y);

    // Tumpukan emas di dalam lori bertumbuh sesuai progres skor
    const fillRatio = Math.min(1, score / Math.max(1, targetScore));
    if (fillRatio > 0.05) {
      const h = 4 + fillRatio * 10;
      ctx.fillStyle = '#f5be36';
      ctx.beginPath();
      ctx.moveTo(-18, -12);
      ctx.quadraticCurveTo(-8, -12 - h, 0, -12 - h * 0.85);
      ctx.quadraticCurveTo(10, -12 - h * 1.05, 18, -12);
      ctx.closePath();
      ctx.fill();
      if (fillRatio > 0.4) {
        drawStar(ctx, 2, -13 - h * 0.7, 3.2, 1.2, 4, t * 2, '#fff9cc');
      }
    }

    // Badan lori besi tembaga
    ctx.beginPath();
    ctx.moveTo(-22, -14);
    ctx.lineTo(22, -14);
    ctx.lineTo(17, 0);
    ctx.lineTo(-17, 0);
    ctx.closePath();
    ctx.fillStyle = '#633c1f';
    ctx.fill();
    ctx.strokeStyle = '#c98842';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Garis penguat lori
    ctx.strokeStyle = '#3a200e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(-6, 0);
    ctx.moveTo(8, -14);
    ctx.lineTo(6, 0);
    ctx.stroke();

    // Dua roda besi
    for (const wx of [-11, 11]) {
      ctx.beginPath();
      ctx.arc(wx, 2, 4.2, 0, TAU);
      ctx.fillStyle = '#3a2c24';
      ctx.fill();
      ctx.strokeStyle = '#cfa06b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLantern(ctx, x, y, t, phase) {
    const sway = Supis.reducedMotion ? 0 : Math.sin(t * 1.9 + phase) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);

    // Kait gantung
    ctx.strokeStyle = '#9e7040';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 7);
    ctx.stroke();

    // Tudung lentera
    ctx.fillStyle = '#523117';
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.lineTo(8, 10);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();

    // Kaca menyala hangat
    const glow = ctx.createRadialGradient(0, 16, 1, 0, 16, 16);
    glow.addColorStop(0, '#fff7c4');
    glow.addColorStop(0.45, '#ffbe3d');
    glow.addColorStop(1, 'rgba(255, 160, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 16, 16, 0, TAU);
    ctx.fill();

    roundedRect(ctx, -5.5, 10, 11, 13, 3);
    ctx.fillStyle = '#ffe585';
    ctx.fill();
    ctx.strokeStyle = '#593518';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Alas lentera
    ctx.fillStyle = '#472912';
    ctx.fillRect(-6.5, 22, 13, 3);
    ctx.restore();
  }

  function drawItem(ctx, it, t) {
    ctx.save();
    ctx.translate(it.x, it.y);

    if (it.kind === 'gold') {
      const r = it.r;
      // Bayangan halus
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(2, 4, r * 1.02, r * 0.82, 0, 0, TAU);
      ctx.fill();

      // Bentuk bongkahan emas berfaset organik
      ctx.beginPath();
      const pts = 7;
      for (let i = 0; i < pts; i++) {
        const a = (i / pts) * TAU + it.seed * 0.3;
        const rad = r * (0.86 + 0.18 * Math.sin(i * 2.4 + it.seed));
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad * 0.88;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.1);
      g.addColorStop(0, '#fff7b8');
      g.addColorStop(0.38, '#ffd242');
      g.addColorStop(0.78, '#d98916');
      g.addColorStop(1, '#8c4b07');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#693605';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Faset kilap atas
      ctx.fillStyle = 'rgba(255, 252, 214, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.35);
      ctx.lineTo(r * 0.12, -r * 0.52);
      ctx.lineTo(r * 0.25, -r * 0.12);
      ctx.lineTo(-r * 0.32, -r * 0.02);
      ctx.closePath();
      ctx.fill();

      // Kilau bintang berkala
      const glint = Math.sin(t * 3.1 + it.seed);
      if (glint > 0.45) {
        drawStar(ctx, -r * 0.28, -r * 0.26, 4.5 + glint * 3, 1.5, 4, t * 2, '#ffffff');
      }
    } else if (it.type === 'crystal') {
      const r = it.r;
      // Aura ungu lembut
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.7);
      aura.addColorStop(0, 'rgba(202, 108, 255, 0.42)');
      aura.addColorStop(1, 'rgba(202, 108, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.7, 0, TAU);
      ctx.fill();

      // Tiga puncak kristal ungu berfaset
      const shards = [
        { ox: -7, oy: 3, rot: -0.35, sc: 0.72 },
        { ox: 7, oy: 3, rot: 0.35, sc: 0.75 },
        { ox: 0, oy: 0, rot: 0, sc: 1.0 },
      ];
      for (let i = 0; i < shards.length; i++) {
        const sh = shards[i];
        ctx.save();
        ctx.translate(sh.ox, sh.oy);
        ctx.rotate(sh.rot);
        ctx.scale(sh.sc, sh.sc);
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.05);
        ctx.lineTo(r * 0.52, -r * 0.15);
        ctx.lineTo(r * 0.36, r * 0.85);
        ctx.lineTo(-r * 0.36, r * 0.85);
        ctx.lineTo(-r * 0.52, -r * 0.15);
        ctx.closePath();
        const cg = ctx.createLinearGradient(-r * 0.4, -r, r * 0.4, r);
        cg.addColorStop(0, '#f5c7ff');
        cg.addColorStop(0.45, '#b84dff');
        cg.addColorStop(1, '#58158a');
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.strokeStyle = '#f3d4ff';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Garis tengah faset
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.05);
        ctx.lineTo(0, r * 0.8);
        ctx.stroke();
        ctx.restore();
      }
      drawStar(ctx, -3, -r * 0.55, 4.2, 1.5, 4, t * 2.5 + it.seed, '#ffffff');
    } else if (it.type === 'diamond') {
      const r = it.r;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.9);
      aura.addColorStop(0, 'rgba(92, 238, 255, 0.55)');
      aura.addColorStop(1, 'rgba(92, 238, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, TAU);
      ctx.fill();

      // Berlian biru potongan klasik
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.72);
      ctx.lineTo(r * 0.65, -r * 0.72);
      ctx.lineTo(r * 1.05, -r * 0.12);
      ctx.lineTo(0, r * 1.02);
      ctx.lineTo(-r * 1.05, -r * 0.12);
      ctx.closePath();
      const dg = ctx.createLinearGradient(-r, -r, r, r);
      dg.addColorStop(0, '#ffffff');
      dg.addColorStop(0.35, '#7cf2ff');
      dg.addColorStop(0.75, '#1998e6');
      dg.addColorStop(1, '#0d4e8f');
      ctx.fillStyle = dg;
      ctx.fill();
      ctx.strokeStyle = '#e0fdff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Faset dalam
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-r * 1.05, -r * 0.12);
      ctx.lineTo(r * 1.05, -r * 0.12);
      ctx.moveTo(-r * 0.65, -r * 0.72);
      ctx.lineTo(-r * 0.3, -r * 0.12);
      ctx.lineTo(0, r * 1.02);
      ctx.moveTo(r * 0.65, -r * 0.72);
      ctx.lineTo(r * 0.3, -r * 0.12);
      ctx.lineTo(0, r * 1.02);
      ctx.stroke();

      drawStar(ctx, 0, -r * 0.35, 5 + Math.sin(t * 4 + it.seed) * 1.5, 1.6, 4, t * 2, '#ffffff');
    } else if (it.kind === 'rock') {
      const r = it.r;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(2, 4, r * 1.02, r * 0.86, 0, 0, TAU);
      ctx.fill();

      ctx.beginPath();
      const pts = 8;
      for (let i = 0; i < pts; i++) {
        const a = (i / pts) * TAU + it.seed * 0.25;
        const rad = r * (0.85 + 0.16 * Math.cos(i * 3.1 + it.seed));
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad * 0.88;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const rg = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r * 1.1);
      rg.addColorStop(0, '#9c9288');
      rg.addColorStop(0.55, '#6b625a');
      rg.addColorStop(1, '#3d3630');
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.strokeStyle = '#29231f';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Retakan pahatan batu granit
      ctx.strokeStyle = 'rgba(30, 24, 20, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.18);
      ctx.lineTo(-r * 0.05, r * 0.04);
      ctx.lineTo(r * 0.3, -r * 0.24);
      ctx.moveTo(-r * 0.05, r * 0.04);
      ctx.lineTo(r * 0.1, r * 0.45);
      ctx.stroke();
    } else if (it.kind === 'bag') {
      const r = it.r;
      const bob = it.grabbed ? 0 : Math.sin(t * 3 + it.seed) * 2;
      ctx.translate(0, bob);

      // Aura misteri keemasan
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, r * 1.5);
      aura.addColorStop(0, 'rgba(255, 210, 82, 0.36)');
      aura.addColorStop(1, 'rgba(255, 210, 82, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, TAU);
      ctx.fill();

      // Leher kantong di atas
      ctx.fillStyle = '#c48d49';
      ctx.beginPath();
      ctx.moveTo(-7, -r * 0.95);
      ctx.lineTo(7, -r * 0.95);
      ctx.lineTo(4, -r * 0.52);
      ctx.lineTo(-4, -r * 0.52);
      ctx.closePath();
      ctx.fill();

      // Badan kantong gembung
      const bg = ctx.createRadialGradient(-4, -2, 2, 0, 3, r * 1.05);
      bg.addColorStop(0, '#e8b974');
      bg.addColorStop(0.65, '#ad7132');
      bg.addColorStop(1, '#633c16');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(0, 3, r * 0.92, r * 0.85, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#472a0d';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Tali pengikat emas
      ctx.strokeStyle = '#ffd659';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-6, -r * 0.54);
      ctx.lineTo(6, -r * 0.54);
      ctx.stroke();

      // Tanda tanya emas terang
      ctx.fillStyle = '#fff3b8';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, 4);
    } else if (it.kind === 'tnt') {
      const r = it.r;
      // Badan tong TNT merah
      const tg = ctx.createLinearGradient(-r, 0, r, 0);
      tg.addColorStop(0, '#8f1919');
      tg.addColorStop(0.45, '#e8352a');
      tg.addColorStop(1, '#751212');
      roundedRect(ctx, -r * 0.82, -r * 0.95, r * 1.64, r * 1.9, 6);
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.strokeStyle = '#400a0a';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Pita kuning TNT di tengah
      ctx.fillStyle = '#ffd54a';
      ctx.fillRect(-r * 0.8, -6, r * 1.6, 12);

      // Ring besi atas & bawah
      ctx.fillStyle = '#3b332e';
      ctx.fillRect(-r * 0.82, -r * 0.68, r * 1.64, 3.5);
      ctx.fillRect(-r * 0.82, r * 0.48, r * 1.64, 3.5);

      ctx.fillStyle = '#380909';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 0.5);

      // Sumbu menyala berpercik di atas tong
      ctx.strokeStyle = '#d9b98b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.quadraticCurveTo(5, -r * 1.28, 9, -r * 1.32);
      ctx.stroke();

      const spR = 4.2 + Math.sin(t * 18 + it.seed) * 1.6;
      drawStar(ctx, 10, -r * 1.34, spR, spR * 0.45, 5, t * 8, '#ffe866');
      ctx.beginPath();
      ctx.arc(10, -r * 1.34, 2.2, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else if (it.kind === 'mouse') {
      const dir = it.facing || 1;
      const runCycle = it.grabbed ? 0 : Math.sin(t * 18 + it.seed);
      ctx.scale(dir, 1);

      // Ekor melengkung di belakang
      ctx.strokeStyle = '#d99898';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14, 3);
      ctx.quadraticCurveTo(-23, -2 + runCycle * 4, -26, 5);
      ctx.stroke();

      // Kaki mungil berlari
      ctx.fillStyle = '#d99b9b';
      ctx.beginPath();
      ctx.ellipse(-6 + runCycle * 4, 10, 4.5, 2.5, 0, 0, TAU);
      ctx.ellipse(6 - runCycle * 4, 10, 4.5, 2.5, 0, 0, TAU);
      ctx.fill();

      // Badan tikus tambang
      const mg = ctx.createRadialGradient(2, -2, 2, 0, 2, 16);
      mg.addColorStop(0, '#b5a89f');
      mg.addColorStop(1, '#5e554f');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(0, 2, 15, 10, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#332d29';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Telinga bundar
      ctx.fillStyle = '#80746c';
      ctx.beginPath();
      ctx.arc(6, -6, 5.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#f2b6be';
      ctx.beginPath();
      ctx.arc(6.5, -6, 2.8, 0, TAU);
      ctx.fill();

      // Mata & hidung imut
      ctx.fillStyle = '#1c1614';
      ctx.beginPath();
      ctx.arc(10.5, 0, 2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ff8c9e';
      ctx.beginPath();
      ctx.arc(15.2, 2, 2.2, 0, TAU);
      ctx.fill();

      // Berlian biru besar berkilau di punggung tikus!
      ctx.save();
      ctx.translate(-3, -10 + Math.abs(runCycle) * -1.4);
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(5, -5);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fillStyle = '#6cf2ff';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      drawStar(ctx, 0, -2, 3.5, 1.2, 4, t * 4, '#ffffff');
      ctx.restore();
    }

    ctx.restore();
  }

  function drawTopCanvasHud(ctx, t) {
    // 1. Bilah Target Skor di bagian paling atas kanvas (y = 8..48)
    const barX = 12;
    const barY = 10;
    const barW = W - 24;
    const barH = 38;

    roundedRect(ctx, barX, barY, barW, barH, 10);
    ctx.fillStyle = 'rgba(22, 13, 7, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 165, 68, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Teks target & skor kiri/kanan
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = score >= targetScore ? '#7dffad' : '#ffe39b';
    ctx.fillText('Target: ' + formatNum(score) + ' / ' + formatNum(targetScore), barX + 12, barY + 12);

    ctx.textAlign = 'right';
    if (score >= Math.round(targetScore * 1.55)) {
      ctx.fillStyle = '#ffd859';
      ctx.fillText('★★★ MAKS!', barX + barW - 12, barY + 12);
    } else if (score >= Math.round(targetScore * 1.25)) {
      ctx.fillStyle = '#ffd859';
      ctx.fillText('★★☆ Lanjut 3★', barX + barW - 12, barY + 12);
    } else if (score >= targetScore) {
      ctx.fillStyle = '#7dffad';
      ctx.fillText('★☆☆ Tuntas!', barX + barW - 12, barY + 12);
    } else {
      ctx.fillStyle = '#d6bc9c';
      ctx.fillText(levelDef.name, barX + barW - 12, barY + 12);
    }

    // Track progres hingga 1.55x target (3 bintang)
    const trackX = barX + 12;
    const trackY = barY + 23;
    const trackW = barW - 24;
    const trackH = 9;
    const maxScale = targetScore * 1.55;
    const pct = Math.max(0, Math.min(1, score / Math.max(1, maxScale)));

    roundedRect(ctx, trackX, trackY, trackW, trackH, 4.5);
    ctx.fillStyle = '#382213';
    ctx.fill();

    if (pct > 0) {
      const fillGrad = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
      fillGrad.addColorStop(0, '#e68c24');
      fillGrad.addColorStop(0.65, '#ffd447');
      fillGrad.addColorStop(1, '#7dffad');
      roundedRect(ctx, trackX, trackY, Math.max(8, trackW * pct), trackH, 4.5);
      ctx.fillStyle = fillGrad;
      ctx.fill();
    }

    // Penanda batas 1★ (1.0x) dan 2★ (1.25x)
    for (const ratio of [1.0 / 1.55, 1.25 / 1.55]) {
      const mx = trackX + trackW * ratio;
      ctx.strokeStyle = 'rgba(255, 245, 210, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx, trackY - 1);
      ctx.lineTo(mx, trackY + trackH + 1);
      ctx.stroke();
    }

    // 2. Kiri bawah bar: Indikator Ramuan Kuat atau Kombo Kilau
    const pillX = 12;
    const pillY = 56;
    const pillW = 148;
    const pillH = 34;

    if (strongTimer > 0) {
      roundedRect(ctx, pillX, pillY, pillW, pillH, 9);
      ctx.fillStyle = 'rgba(22, 62, 38, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#72ff9e';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const ratio = Math.min(1, strongTimer / 12);
      roundedRect(ctx, pillX + 8, pillY + 24, (pillW - 16) * ratio, 5, 2.5);
      ctx.fillStyle = '#72ff9e';
      ctx.fill();

      ctx.fillStyle = '#e0ffea';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('RAMUAN KUAT ' + strongTimer.toFixed(1) + 'd', pillX + 10, pillY + 13);
    } else if (comboStreak >= 2) {
      const mult = comboMultiplier(comboStreak);
      roundedRect(ctx, pillX, pillY, 124, pillH, 9);
      ctx.fillStyle = 'rgba(84, 42, 12, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#ffd54a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#ffe680';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KOMBO ×' + mult + '!', pillX + 62, pillY + 17);
    }

    // 3. Kanan atas: Indikator & Tombol Dinamit Saku (DYN_BTN)
    const canBlast = claw.state === 'retract' && Boolean(claw.grabbed) && dynamite > 0;
    const pulse = canBlast ? 0.5 + 0.5 * Math.sin(t * 10) : 0;

    roundedRect(ctx, DYN_BTN.x, DYN_BTN.y, DYN_BTN.w, DYN_BTN.h, 9);
    if (canBlast) {
      ctx.fillStyle = 'rgba(176, 44, 22, ' + (0.86 + pulse * 0.14).toFixed(2) + ')';
    } else {
      ctx.fillStyle = dynamite > 0 ? 'rgba(48, 28, 15, 0.9)' : 'rgba(30, 18, 11, 0.65)';
    }
    ctx.fill();
    ctx.strokeStyle = canBlast ? '#ffe066' : (dynamite > 0 ? '#e08b3c' : 'rgba(156, 120, 86, 0.35)');
    ctx.lineWidth = canBlast ? 2.2 : 1.4;
    ctx.stroke();

    // Ikon mini dinamit di dalam tombol
    ctx.save();
    ctx.translate(DYN_BTN.x + 17, DYN_BTN.y + 18);
    ctx.rotate(-0.25);
    roundedRect(ctx, -4, -9, 8, 18, 2);
    ctx.fillStyle = dynamite > 0 ? '#e8382a' : '#6e4e44';
    ctx.fill();
    ctx.fillStyle = '#33231c';
    ctx.fillRect(-4, -3, 8, 2);
    ctx.fillRect(-4, 2, 8, 2);
    if (dynamite > 0) {
      drawStar(ctx, 2, -12, 3.6 + pulse * 1.4, 1.4, 4, t * 8, '#ffe666');
    }
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = canBlast ? '#fff9d6' : (dynamite > 0 ? '#fce7c8' : '#8f7965');
    ctx.fillText(canBlast ? 'BOM! [D]' : 'Dinamit', DYN_BTN.x + 30, DYN_BTN.y + 12);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = dynamite > 0 ? '#ffd55a' : '#7a6756';
    ctx.fillText('×' + dynamite, DYN_BTN.x + 30, DYN_BTN.y + 26);
  }

  function render(time) {
    const t = typeof time === 'number' ? time : animTime;
    const ctx = view.ctx;
    const skin = activeSkin();

    ctx.save();
    if (shakeTime > 0 && shakeMag > 0) {
      const sx = (Math.random() - 0.5) * shakeMag * 2;
      const sy = (Math.random() - 0.5) * shakeMag * 2;
      ctx.translate(sx, sy);
    }

    drawBackground(ctx, t);

    // Garis panduan bidik halus saat capit mengayun
    if (claw.state === 'idle' && shell.state === 'playing') {
      const tip = clawTip();
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.lineTo(tip.x + Math.sin(claw.angle) * 64, tip.y + Math.cos(claw.angle) * 64);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Gambar benda tambang yang masih diam/bebas
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.alive || it.grabbed) continue;
      drawItem(ctx, it, t);
    }

    // Gambar rantai, benda yang sedang dijepit, mesin derek, dan capit (via skin)
    const tip = clawTip();
    const clawOpts = { strong: strongTimer > 0, grabbing: Boolean(claw.grabbed) };

    if (skin) {
      skin.drawChain(ctx, ANCHOR_X, ANCHOR_Y, tip.x, tip.y, t, clawOpts);
      if (claw.grabbed && claw.grabbed.alive) {
        drawItem(ctx, claw.grabbed, t);
      }
      skin.drawClaw(ctx, tip.x, tip.y, claw.angle, claw.openAmt, t, clawOpts);
      skin.drawWinch(ctx, ANCHOR_X, ANCHOR_Y, gearAngle, t, clawOpts);
    } else {
      ctx.strokeStyle = '#c98e49';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ANCHOR_X, ANCHOR_Y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      if (claw.grabbed && claw.grabbed.alive) drawItem(ctx, claw.grabbed, t);
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 10, 0, TAU);
      ctx.fillStyle = '#e09b44';
      ctx.fill();
    }

    // Gelombang kejut TNT & Dinamit
    for (let i = 0; i < shocks.length; i++) {
      const s = shocks[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4 * (s.life / s.maxLife) + 1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Partikel ledakan & kilau skin
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.useSkin && skin) {
        skin.drawSpark(ctx, p);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.chunk) {
          ctx.fillRect(-p.size, -p.size * 0.75, p.size * 2, p.size * 1.5);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Popup skor & pesan melayang
    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i];
      const a = Math.min(1, (pop.life / pop.maxLife) * 1.5);
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = 'bold ' + Math.round(15 * pop.scale) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(18, 9, 4, 0.9)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    drawTopCanvasHud(ctx, t);
    ctx.restore();
  }

  /* ---------- Mount ke SUPIS GAME Shell ---------- */

  const shell = Supis.mount({
    id: 'tambang-kilau',
    hud: [
      { id: 'level', label: 'Level', value: '1/15' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'time', label: 'Waktu', value: '1:00' },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Tambang Kilau',
      text: 'Ayunkan capit tambang, tarik emas & kristal sebelum waktu habis, dan manfaatkan Dinamit Saku serta Tong TNT!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Ganas' },
        ],
      },
    ],
    campaign: LEVELS,
    onStart({ options, level }) {
      buildLevel(level || shell.level, (options && options.diff) || shell.options.diff);
    },
    onReady() {
      buildLevel(shell.level, shell.options.diff);
    },
    onPause() {},
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Tambang Kilau');
  view.canvas.style.touchAction = 'none';

  // Kontrol sentuh & mouse di kanvas
  view.canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing') return;
    if (event.preventDefault) event.preventDefault();
    const pos = view.toLogical(event);
    const hitDyn = pos &&
      pos.x >= DYN_BTN.x - 6 &&
      pos.x <= DYN_BTN.x + DYN_BTN.w + 6 &&
      pos.y >= DYN_BTN.y - 6 &&
      pos.y <= DYN_BTN.y + DYN_BTN.h + 6;

    if (hitDyn && claw.state === 'retract' && claw.grabbed && dynamite > 0) {
      useDynamite();
      return;
    }
    castClaw();
  });

  // Kontrol keyboard
  shell.onKey((code, info) => {
    if (info && info.repeat) return false;
    if (code === 'Space' || code === 'ArrowDown' || code === 'Enter') {
      castClaw();
      return true;
    }
    if (code === 'KeyD' || code === 'ArrowUp') {
      useDynamite();
      return true;
    }
    return false;
  });

  shell.loop(update, render);
  /* ---------- AI ---------- */

  /** Benda yang akan terjepit bila capit dilepas pada sudut ini, dan nilainya per detik menunggu. */
  function foresee(angle) {
    for (let length = BASE_LEN; ; length += 6) {
      const x = ANCHOR_X + Math.sin(angle) * length;
      const y = ANCHOR_Y + Math.cos(angle) * length;
      if (x <= 18 || x >= W - 18 || y >= H - 16) return { item: null, rate: 0 };
      const time = (length - BASE_LEN) / EXTEND_SPEED;
      for (const it of items) {
        if (!it.alive) continue;
        const run = it.kind === 'mouse' ? Math.max(it.minX, Math.min(it.maxX, it.x + it.vx * time)) : it.x;
        if (Math.hypot(x - run, y - it.y) > it.r + (it.valuable ? 11 : 8)) continue;
        let value = it.kind === 'rock' ? it.value * 0.3 : it.kind === 'bag' ? 300 : it.value;
        let pull = 520 / (1 + it.weight * 0.54);
        if (strongTimer > 1) pull = Math.max(365, pull * 2.15);
        if (it.kind === 'tnt') {
          pull = EMPTY_RETRACT_SPEED;
          value = 0;
          for (const near of items) {
            if (near.alive && near.valuable && Math.hypot(near.x - it.x, near.y - it.y) <= TNT_RADIUS + near.r * 0.45) value += near.value || 300;
          }
        }
        return { item: it, rate: value / (time + (length - BASE_LEN) / pull + 0.8) };
      }
    }
  }

  // Selama capit berayun, AI mencari sudut yang paling menguntungkan lalu melepas capit saat ayunannya sampai ke sana.
  let brain = {};
  if (Supis.bot) shell.bot((dt, ai) => {
    const slack = 1 - ai.skill;
    if (brain.items !== items) brain = { items, wait: 0.8, slip: null };
    if (claw.state === 'retract' && claw.grabbed && claw.grabbed.kind === 'rock' && dynamite > 0 && ai.level !== 'easy') {
      brain.fuse = (brain.fuse === undefined ? 0.35 + slack : brain.fuse) - dt;
      if (brain.fuse < 0 && claw.length > 150) useDynamite();
    }
    if (claw.state !== 'idle') {
      Object.assign(brain, { wait: 0.1 + slack ** 2 * (4 + ai.rand() * 3), slip: null, best: null });
      return;
    }
    brain.fuse = undefined;
    brain.wait -= dt;
    if (brain.wait > 0) return;
    if (!brain.best) {
      brain.best = 0;
      for (let n = 0; n < 40; n++) {
        const { rate } = foresee((n / 39 * 2 - 1) * MAX_ANGLE);
        brain.best = Math.max(brain.best, rate);
      }
      brain.need = 0.35 + 0.6 * ai.skill;
      return;
    }
    if (brain.slip === null) {
      // Kalau yang terbaik tidak kunjung lewat, ia mau menerima yang sedikit kurang.
      brain.need -= dt * 0.06;
      const { item, rate } = foresee(claw.angle);
      if (!item || rate < brain.best * brain.need) return;
      brain.slip = ai.rand() * slack ** 2 * 0.6;
    }
    brain.slip -= dt;
    if (brain.slip <= 0) castClaw();
  });

  shell.ready();
})();
