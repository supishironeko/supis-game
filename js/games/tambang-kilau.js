/* Tambang Kilau — Swinging Claw Gold & Crystal Miner di 50 lorong gua steampunk (5 Babak).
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
      'kilau-fever': [
        ['triangle', 523, 784, 0.1, 0.24, 0],
        ['triangle', 784, 1047, 0.12, 0.24, 0.08],
        ['sine', 1047, 1568, 0.22, 0.24, 0.16],
        ['sine', 1568, 2093, 0.24, 0.2, 0.24],
      ],
      'kilau-magnet': [
        ['sine', 440, 880, 0.14, 0.22, 0],
        ['triangle', 880, 1320, 0.16, 0.2, 0.08],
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
    rainbow: { r: 16, value: 920, weight: 0.65, valuable: true, kind: 'rainbow' },
    chest: { r: 22, value: 780, weight: 2.2, valuable: true, kind: 'chest' },
    'relic-mag': { r: 18, value: 420, weight: 0.95, valuable: true, kind: 'magnet' },
    'rock-s': { r: 20, value: 25, weight: 3.5, valuable: false, kind: 'rock' },
    'rock-l': { r: 29, value: 45, weight: 5.2, valuable: false, kind: 'rock' },
    bag: { r: 20, value: 240, weight: 1.5, valuable: true, kind: 'bag' },
    mouse: { r: 17, value: 480, weight: 0.85, valuable: true, kind: 'mouse' },
    cmouse: { r: 17, value: 720, weight: 0.72, valuable: true, kind: 'mouse' },
    tnt: { r: 20, value: 0, weight: 1.0, valuable: false, kind: 'tnt' },
  };

  // Pembentuk tata letak deterministik tanpa tumpang tindih untuk lorong Babak 2–5
  function makeRng(seed) {
    let s = (seed * 2654435761) >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildProceduralItems(lvIdx, spec) {
    const rng = makeRng(lvIdx * 7919 + 1337);
    const placed = [];

    function fits(x, y, r) {
      if (x - r < 42 || x + r > W - 42 || y - r < 236 || y + r > H - 46) return false;
      for (let i = 0; i < placed.length; i++) {
        const o = placed[i];
        const minD = r + o.r + 10;
        if (Math.hypot(x - o.x, y - o.y) < minD) return false;
      }
      return true;
    }

    function addItem(t, x, y, extra) {
      const sp = ITEM_SPECS[t];
      const obj = Object.assign({ t, x: Math.round(x), y: Math.round(y) }, extra || {});
      placed.push({ x: obj.x, y: obj.y, r: sp.r, item: obj });
      return obj;
    }

    // 1. Jalur tikus bergerak (baris terpisah rapi)
    const mouseLanes = [268, 430, 548];
    const totalMice = (spec.mice || 0) + (spec.cmice || 0);
    for (let m = 0; m < totalMice; m++) {
      const isCrystal = m < (spec.cmice || 0);
      const laneY = mouseLanes[m % mouseLanes.length] + (m >= 3 ? 28 : 0);
      const dir = m % 2 === 0 ? 1 : -1;
      const spd = (isCrystal ? 132 : 102) + Math.min(48, lvIdx * 1.1) + (m % 2) * 14;
      const startX = dir > 0 ? 95 + rng() * 90 : 295 + rng() * 90;
      addItem(isCrystal ? 'cmouse' : 'mouse', startX, laneY, {
        minX: 56,
        maxX: W - 56,
        vx: Math.round(spd * dir),
      });
    }

    // 2. Kluster TNT + permata + batu di sekitarnya (untuk sensasi ledakan berantai!)
    const tntCount = spec.tnt || 0;
    const tntAnchors = [
      { x: 158, y: 355 },
      { x: 322, y: 355 },
      { x: 240, y: 418 },
    ];
    for (let k = 0; k < tntCount && k < tntAnchors.length; k++) {
      const anc = tntAnchors[k];
      const tx = anc.x + (rng() - 0.5) * 18;
      const ty = anc.y + (rng() - 0.5) * 18;
      if (fits(tx, ty, ITEM_SPECS.tnt.r)) {
        addItem('tnt', tx, ty);
        const nearGem = spec.rainbow && k === 0 ? 'rainbow' : 'diamond';
        const offsets = [
          { dx: -44, dy: 34, t: nearGem },
          { dx: 44, dy: 34, t: 'crystal' },
          { dx: 0, dy: -46, t: 'rock-s' },
        ];
        for (const off of offsets) {
          if (fits(tx + off.dx, ty + off.dy, ITEM_SPECS[off.t].r)) {
            addItem(off.t, tx + off.dx, ty + off.dy);
          }
        }
      }
    }

    // 3. Tempatkan daftar barang utama pada zona kedalaman ideal
    const queue = [];
    for (let i = 0; i < (spec.rainbow || 0); i++) queue.push({ t: 'rainbow', yMin: 350, yMax: 615 });
    for (let i = 0; i < (spec.chest || 0); i++) queue.push({ t: 'chest', yMin: 400, yMax: 610 });
    for (let i = 0; i < (spec.magnet || 0); i++) queue.push({ t: 'relic-mag', yMin: 270, yMax: 470 });
    for (let i = 0; i < (spec.diamond || 0); i++) queue.push({ t: 'diamond', yMin: 320, yMax: 620 });
    for (let i = 0; i < (spec.crystal || 0); i++) queue.push({ t: 'crystal', yMin: 275, yMax: 590 });
    for (let i = 0; i < (spec.bag || 0); i++) queue.push({ t: 'bag', yMin: 255, yMax: 520 });
    for (let i = 0; i < (spec.goldL || 0); i++) queue.push({ t: 'gold-l', yMin: 455, yMax: 615 });
    for (let i = 0; i < (spec.goldM || 0); i++) queue.push({ t: 'gold-m', yMin: 280, yMax: 540 });
    for (let i = 0; i < (spec.goldS || 0); i++) queue.push({ t: 'gold-s', yMin: 255, yMax: 440 });
    for (let i = 0; i < (spec.rockL || 0); i++) queue.push({ t: 'rock-l', yMin: 320, yMax: 510 });
    for (let i = 0; i < (spec.rockS || 0); i++) queue.push({ t: 'rock-s', yMin: 285, yMax: 470 });

    for (let q = 0; q < queue.length; q++) {
      const entry = queue[q];
      const sp = ITEM_SPECS[entry.t];
      for (let attempt = 0; attempt < 55; attempt++) {
        const x = 58 + rng() * (W - 116);
        const y = entry.yMin + rng() * (entry.yMax - entry.yMin);
        if (fits(x, y, sp.r)) {
          addItem(entry.t, x, y);
          break;
        }
      }
    }

    return placed.map((p) => p.item);
  }

  // 50 Lorong Tambang unik dalam 5 Babak (Boss/Ujian Babak di Lv 10, 20, 30, 40, 50)
  const HANDCRAFTED_LEVELS = [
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
      goal: 'UJIAN BABAK 1: Picu ledakan Tong TNT berantai untuk membuka gugusan emas & berlian terkubur!',
      act: 1,
      boss: true,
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
  ];

  // Babak 2–5 (Lv 11–50): 40 lorong baru dengan item Relik Magnet, Peti Harta, Kristal Pelangi, Tikus Kristal & Boss Babak
  const EXTRA_SPECS = [
    // === BABAK 2: LEMBAH KRISTAL & REL (Lv 11–20) ===
    { name: 'Kamar Kristal Berlapis', goal: 'Tembus lapisan batu granit dengan TNT dan panen barisan kristal murni.', act: 2, time: 64, target: 3200, dynamite: 2, tnt: 2, diamond: 3, crystal: 3, goldL: 2, goldM: 1, mice: 1, rockS: 2 },
    { name: 'Tambang Bawah Rel', goal: 'Kuasai lorong padat berisi tikus gesit, kantong misteri, dan Tong TNT pusat.', act: 2, time: 65, target: 3400, dynamite: 3, tnt: 1, diamond: 3, crystal: 3, bag: 2, goldL: 2, mice: 2, rockL: 1 },
    { name: 'Sarang Naga Kristal', goal: 'Masuki Gua Naga Kristal dan panen berlian biru di balik kawalan batu.', act: 2, time: 66, target: 3600, dynamite: 3, tnt: 2, diamond: 4, crystal: 3, bag: 1, goldL: 2, mice: 2, rockL: 1 },
    { name: 'Teras Permata Purba', goal: 'Runtuhkan benteng granit purba lewat TNT berantai dan sambar semua berlian.', act: 2, time: 66, target: 3800, dynamite: 3, tnt: 2, diamond: 4, crystal: 3, bag: 2, goldL: 2, mice: 2, rockS: 2 },
    { name: 'Sumur Gema Amethyst', goal: 'Nyala Demam Emas tiga kali beruntun untuk menyapu kristal ungu bernilai tinggi.', act: 2, time: 66, target: 4000, dynamite: 3, tnt: 1, diamond: 4, crystal: 5, bag: 1, goldM: 2, mice: 2, rockS: 2 },
    { name: 'Persimpangan Lori Tua', goal: 'Bidik celah rel sempit untuk menangkap dua tikus berlian tanpa mengenai batu.', act: 2, time: 67, target: 4200, dynamite: 3, tnt: 2, diamond: 4, crystal: 4, bag: 2, goldL: 2, mice: 2, rockL: 1 },
    { name: 'Lubang Kuarsa Biru', goal: 'Utamakan permata ringan agar kombo Demam Emas menyala sejak awal ronde.', act: 2, time: 67, target: 4400, dynamite: 3, tnt: 1, diamond: 5, crystal: 4, bag: 2, goldL: 2, mice: 2, rockS: 2 },
    { name: 'Galeri Cahaya Lentera', goal: 'Padukan Ramuan Kuat dari kantong misteri dengan tarikan emas raksasa.', act: 2, time: 68, target: 4600, dynamite: 3, tnt: 2, diamond: 5, crystal: 3, bag: 3, goldL: 3, mice: 2, rockL: 1 },
    { name: 'Bilik Urat Emas', goal: 'Bersihkan batu penghalang dengan Dinamit Saku demi membuka urat berlian.', act: 2, time: 68, target: 4800, dynamite: 3, tnt: 2, diamond: 5, crystal: 4, bag: 2, goldL: 3, mice: 2, rockL: 2 },
    { name: 'Penjaga Gua Kristal', goal: 'UJIAN BABAK 2: Taklukkan lorong bos kristal berisi tiga tikus berlian & TNT ganda!', act: 2, boss: true, time: 70, target: 5200, dynamite: 3, tnt: 3, diamond: 6, crystal: 4, bag: 2, goldL: 2, mice: 3, rockL: 1 },

    // === BABAK 3: KHAZANAH RELIK & PETI HARTA (Lv 21–30) ===
    { name: 'Ruang Peti Harta', goal: 'Kenali Peti Harta Relik berisi emas melimpah serta kejutan Ramuan atau Dinamit!', act: 3, time: 68, target: 5000, dynamite: 3, tnt: 1, chest: 2, diamond: 4, crystal: 3, goldL: 2, mice: 1, rockS: 2 },
    { name: 'Lorong Magnet Relik', goal: 'Tarik Magnet Relik untuk menyedot seketika permata & emas di sekelilingnya!', act: 3, time: 68, target: 5200, dynamite: 3, tnt: 1, magnet: 2, chest: 1, diamond: 4, crystal: 4, goldM: 2, mice: 1, rockS: 2 },
    { name: 'Gudang Kapal Uap', goal: 'Gunakan Magnet Relik di dekat gugusan kristal untuk mendongkrak kombo kilau.', act: 3, time: 69, target: 5400, dynamite: 3, tnt: 2, magnet: 2, chest: 2, diamond: 4, crystal: 4, goldL: 2, mice: 2, rockL: 1 },
    { name: 'Kolam Emas Kuno', goal: 'Angkat peti harta raksasa saat Demam Emas aktif untuk skor berlipat ganda.', act: 3, time: 69, target: 5600, dynamite: 3, tnt: 1, chest: 3, magnet: 1, diamond: 4, crystal: 3, bag: 2, goldL: 2, mice: 2, rockS: 2 },
    { name: 'Kubah Roda Tembaga', goal: 'Rangkai ledakan Tong TNT dan sedotan Magnet Relik di jantung kubah tembaga.', act: 3, time: 70, target: 5800, dynamite: 3, tnt: 2, magnet: 2, chest: 2, diamond: 5, crystal: 3, goldL: 2, mice: 2, rockL: 1 },
    { name: 'Balkon Harta Karun', goal: 'Jaga ritme capit tanpa meleset ke batu granit demi menjaga Demam Emas 2×.', act: 3, time: 70, target: 6000, dynamite: 3, tnt: 2, chest: 3, magnet: 2, diamond: 4, crystal: 4, goldL: 2, mice: 2, rockL: 1 },
    { name: 'Brankas Saudagar Gua', goal: 'Buka tiga peti harta tersembunyi di balik pertahanan batu dan tikus cepat.', act: 3, time: 70, target: 6200, dynamite: 3, tnt: 2, chest: 3, magnet: 2, diamond: 5, crystal: 3, bag: 1, goldL: 2, mice: 2, rockS: 2 },
    { name: 'Stasiun Relik Barat', goal: 'Padukan tarik cepat Magnet Relik dengan panen berlian biru beruntun.', act: 3, time: 71, target: 6400, dynamite: 3, tnt: 2, magnet: 3, chest: 2, diamond: 5, crystal: 4, goldM: 2, mice: 2, rockL: 1 },
    { name: 'Tebing Kunang Emas', goal: 'Bidik celah sempit di antara granit untuk meraih peti harta dan berlian dasar.', act: 3, time: 71, target: 6600, dynamite: 3, tnt: 2, chest: 3, magnet: 2, diamond: 5, crystal: 4, bag: 2, goldL: 2, mice: 2, rockL: 2 },
    { name: 'Benteng Relik Purba', goal: 'UJIAN BABAK 3: Bongkar brankas bos berisi 3 Peti Harta, Magnet Relik & 3 TNT!', act: 3, boss: true, time: 73, target: 7000, dynamite: 3, tnt: 3, chest: 3, magnet: 2, diamond: 5, crystal: 4, goldL: 2, mice: 2, rockL: 1 },

    // === BABAK 4: LORONG PELANGI & TIKUS KRISTAL (Lv 31–40) ===
    { name: 'Gua Kristal Pelangi', goal: 'Temukan Kristal Pelangi super ringan bernilai tinggi yang langsung memicu kilau!', act: 4, time: 70, target: 6600, dynamite: 3, tnt: 1, rainbow: 2, chest: 2, magnet: 1, diamond: 4, crystal: 3, mice: 1, rockS: 2 },
    { name: 'Lintasan Tikus Kristal', goal: 'Tangkap Tikus Kristal ungu yang melesat lebih lincah dengan permata besar.', act: 4, time: 70, target: 6900, dynamite: 3, tnt: 1, rainbow: 2, cmice: 2, chest: 2, magnet: 1, diamond: 4, crystal: 3, rockS: 2 },
    { name: 'Prisma Bawah Tanah', goal: 'Gabungkan Kristal Pelangi dan Demam Emas 2× untuk memecahkan rekor skor.', act: 4, time: 71, target: 7200, dynamite: 3, tnt: 2, rainbow: 3, cmice: 1, chest: 2, magnet: 2, diamond: 4, crystal: 3, rockL: 1 },
    { name: 'Jembatan Spektrum', goal: 'Waspadai batu besar dan fokus menyambar Kristal Pelangi serta Tikus Kristal.', act: 4, time: 71, target: 7400, dynamite: 3, tnt: 2, rainbow: 3, cmice: 2, chest: 2, magnet: 1, diamond: 4, crystal: 4, rockL: 1 },
    { name: 'Menara Faset Cahaya', goal: 'Picu Tong TNT untuk memanen kluster pelangi secara instan dan menjaga kombo.', act: 4, time: 72, target: 7600, dynamite: 3, tnt: 2, rainbow: 3, cmice: 2, chest: 2, magnet: 2, diamond: 4, crystal: 3, rockS: 2 },
    { name: 'Tambang Aurora Dalam', goal: 'Tarik Magnet Relik terlebih dulu lalu kejar dua Tikus Kristal super cepat.', act: 4, time: 72, target: 7900, dynamite: 3, tnt: 2, rainbow: 3, cmice: 2, chest: 3, magnet: 2, diamond: 4, crystal: 3, rockL: 1 },
    { name: 'Lembah Opal Berkilau', goal: 'Manfaatkan Dinamit Saku jika salah jepit batu agar Demam Emas tidak padam.', act: 4, time: 72, target: 8100, dynamite: 4, tnt: 2, rainbow: 4, cmice: 2, chest: 2, magnet: 2, diamond: 4, crystal: 3, rockL: 1 },
    { name: 'Gardu Kuarsa Raksasa', goal: 'Sapu lorong penuh permata warna-warni sebelum lonceng tambang berbunyi.', act: 4, time: 73, target: 8400, dynamite: 4, tnt: 2, rainbow: 4, cmice: 2, chest: 3, magnet: 2, diamond: 4, crystal: 3, rockS: 2 },
    { name: 'Katedral Kristal Kuno', goal: 'Kuasai kecepatan ayunan tinggi untuk menyambar 4 Kristal Pelangi murni.', act: 4, time: 73, target: 8700, dynamite: 4, tnt: 2, rainbow: 4, cmice: 3, chest: 2, magnet: 2, diamond: 4, crystal: 3, rockL: 1 },
    { name: 'Naga Kristal Pelangi', goal: 'UJIAN BABAK 4: Hadapi lorong bos penuh 5 Kristal Pelangi, 3 Tikus Kristal & TNT!', act: 4, boss: true, time: 75, target: 9200, dynamite: 4, tnt: 3, rainbow: 5, cmice: 3, chest: 2, magnet: 2, diamond: 4, crystal: 3, rockL: 1 },

    // === BABAK 5: JANTUNG MAGMA & MAHKOTA TAMBANG (Lv 41–50) ===
    { name: 'Gerbang Inti Magma', goal: 'Masuki Babak Akhir: panen relik legendaris di kedalaman gua magma berkilau.', act: 5, time: 72, target: 9000, dynamite: 4, tnt: 2, rainbow: 4, cmice: 2, chest: 3, magnet: 2, diamond: 5, crystal: 3, rockL: 1 },
    { name: 'Dapur Emas Vulkanik', goal: 'Pertahankan rentetan Kombo Kilau di lorong terpadat penuh peti & pelangi.', act: 5, time: 73, target: 9300, dynamite: 4, tnt: 2, rainbow: 5, cmice: 2, chest: 3, magnet: 2, diamond: 4, crystal: 3, rockL: 1 },
    { name: 'Terowongan Bara Berlian', goal: 'Ledakkan rantai TNT untuk membersihkan batu sekaligus menyalakan Demam Emas.', act: 5, time: 73, target: 9600, dynamite: 4, tnt: 3, rainbow: 5, cmice: 2, chest: 3, magnet: 2, diamond: 4, crystal: 3, rockS: 2 },
    { name: 'Kubah Intan Abadi', goal: 'Kumpulkan berlian biru dan kristal pelangi dalam kecepatan ayun tingkat ahli.', act: 5, time: 74, target: 9900, dynamite: 4, tnt: 2, rainbow: 5, cmice: 3, chest: 3, magnet: 2, diamond: 5, crystal: 3, rockL: 1 },
    { name: 'Singgasana Relik Emas', goal: 'Borong empat Peti Harta Relik dan sedot kristal sekitar dengan Magnet Relik.', act: 5, time: 74, target: 10200, dynamite: 4, tnt: 2, rainbow: 5, cmice: 2, chest: 4, magnet: 3, diamond: 4, crystal: 3, rockL: 1 },
    { name: 'Lorong Meteor Kristal', goal: 'Kejar tiga Tikus Kristal super gesit di antara kluster berlian dan pelangi.', act: 5, time: 75, target: 10600, dynamite: 4, tnt: 3, rainbow: 5, cmice: 3, chest: 3, magnet: 2, diamond: 5, crystal: 3, rockL: 1 },
    { name: 'Jantung Tambang Kilau', goal: 'Taklukkan lorong legendaris penuh berlian purba, peti harta & rantai ledakan!', act: 5, time: 75, target: 11000, dynamite: 4, tnt: 3, rainbow: 6, cmice: 3, chest: 3, magnet: 2, diamond: 5, crystal: 3, rockL: 1 },
    { name: 'Kawah Permata Abadi', goal: 'Jaga Demam Emas 2× tanpa putus demi menembus target skor puluhan ribu!', act: 5, time: 76, target: 11400, dynamite: 4, tnt: 3, rainbow: 6, cmice: 3, chest: 3, magnet: 3, diamond: 5, crystal: 3, rockS: 2 },
    { name: 'Pintu Mahkota Gua', goal: 'Uji ketajaman bidikan di lorong pra-puncak dengan harta karun terkaya.', act: 5, time: 76, target: 11800, dynamite: 4, tnt: 3, rainbow: 6, cmice: 3, chest: 4, magnet: 3, diamond: 5, crystal: 3, rockL: 1 },
    { name: 'Mahkota Tambang Kilau', goal: 'UJIAN BABAK 5 (FINAL): Sapu bersih Mahkota Gua penuh Kristal Pelangi, Peti Relik & 3 TNT!', act: 5, boss: true, time: 80, target: 12500, dynamite: 5, tnt: 3, rainbow: 7, cmice: 3, chest: 4, magnet: 3, diamond: 5, crystal: 3, rockL: 1 },
  ];

  const LEVELS = HANDCRAFTED_LEVELS.map((lv, idx) => Object.assign({ act: 1, boss: idx === 9 }, lv)).concat(
    EXTRA_SPECS.map((sp, i) => {
      const lvNum = 11 + i;
      return {
        name: sp.name,
        goal: sp.goal,
        act: sp.act,
        boss: Boolean(sp.boss),
        time: sp.time,
        target: sp.target,
        dynamite: sp.dynamite,
        items: buildProceduralItems(lvNum, sp),
      };
    })
  );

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
  let feverTimer = 0;
  let feverFlash = 0;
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
  let magBeams = [];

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
        alpha: 1,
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
    feverTimer = 0;
    feverFlash = 0;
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
    magBeams = [];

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

  function feverMultiplier() {
    if (feverTimer <= 0) return 1;
    return comboStreak >= 5 ? 2.0 : 1.5;
  }

  function triggerFever(px, py) {
    const wasActive = feverTimer > 0;
    feverTimer = Math.min(10.5, Math.max(feverTimer + 2.5, 8.5));
    if (!wasActive) {
      feverFlash = 1.0;
      if (Supis.sound) Supis.sound.play('kilau-fever');
      triggerShake(0.22, 5);
      shocks.push({ x: ANCHOR_X, y: ANCHOR_Y + 26, r: 12, maxR: 150, life: 0.45, maxLife: 0.45, color: '#ffe052' });
      addPopup(W / 2, 168, 'DEMAM EMAS! ' + feverMultiplier() + '× SKOR!', '#ffe45c', 1.32);
      spawnParticles(px, py, 22, ['#fff8b0', '#ffd23f', '#ff9b26', '#ffffff'], {
        speedMin: 70,
        speedMax: 240,
        coin: true,
        upBoost: 60,
      });
    }
  }

  function triggerMagnetHarvest(magItem, origX, origY) {
    if (Supis.sound) Supis.sound.play('kilau-magnet');
    triggerShake(0.18, 4.5);
    shocks.push({ x: origX, y: origY, r: 10, maxR: 120, life: 0.4, maxLife: 0.4, color: '#6ef2ff' });
    addPopup(origX, origY - 14, 'MAGNET RELIK!', '#7df5ff', 1.2);
    let pulled = 0;
    for (let i = 0; i < items.length; i++) {
      const other = items[i];
      if (!other.alive || other === magItem || !other.valuable) continue;
      if (Math.hypot(other.x - origX, other.y - origY) <= 125 + other.r) {
        other.alive = false;
        magBeams.push({ x1: origX, y1: origY, x2: other.x, y2: other.y, life: 0.45, maxLife: 0.45 });
        awardItem(other, other.x, other.y, true);
        pulled++;
        if (pulled >= 3) break;
      }
    }
  }

  function awardItem(item, px, py, fromTnt) {
    const skin = activeSkin();
    const sparkCols = (skin && skin.sparkColors) || ['#ffe596', '#ffae3b', '#ffffff'];

    if (item.kind === 'rock') {
      comboStreak = 0;
      feverTimer = 0;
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
    if (comboStreak >= 3) {
      triggerFever(px, py);
    }
    const mult = comboMultiplier(comboStreak);
    const fMult = feverMultiplier();
    const totalMult = mult * fMult;

    if (item.kind === 'bag') {
      // Kantong Misteri: rotasi adil antara Ramuan Kuat 12d, Emas Bonus, dan +1 Dinamit
      const roll = bagSeq % 3;
      bagSeq++;
      let chosen = roll;
      if (chosen === 2 && dynamite >= 4) chosen = 0;
      if (chosen === 1 && strongTimer > 5) chosen = 0;

      if (chosen === 1) {
        strongTimer = 12;
        const pts = Math.round(160 * totalMult * diff.scoreMult);
        score += pts;
        addPopup(px, py - 10, 'RAMUAN KUAT 12d!', '#72ff9e', 1.15);
        addPopup(px, py + 12, '+' + pts, '#ffe27a', 0.95);
        spawnParticles(px, py, 16, ['#72ff9e', '#ffe27a', '#ffffff'], { useSkin: true });
      } else if (chosen === 2) {
        dynamite++;
        const pts = Math.round(140 * totalMult * diff.scoreMult);
        score += pts;
        addPopup(px, py - 10, '+1 DINAMIT SAKU!', '#ff9457', 1.15);
        addPopup(px, py + 12, '+' + pts, '#ffe27a', 0.95);
        spawnParticles(px, py, 14, ['#ff7b3b', '#ffe27a', '#ffffff'], { useSkin: true });
      } else {
        const bonusBase = 380 + (item.id % 3) * 60;
        const pts = Math.round(bonusBase * totalMult * diff.scoreMult);
        score += pts;
        addPopup(px, py - 8, 'EMAS MISTERI +' + pts + '!', '#ffd859', 1.15);
        spawnParticles(px, py, 18, sparkCols, { useSkin: true, coin: true });
      }
      if (Supis.sound) Supis.sound.play('kilau-gold');
    } else if (item.kind === 'chest') {
      const pts = Math.round(item.value * totalMult * diff.scoreMult);
      score += pts;
      if (dynamite < 4 && (item.id % 2 === 0)) {
        dynamite++;
        addPopup(px, py - 16, 'PETI RELIK +1 DINAMIT!', '#ffd859', 1.2);
      } else {
        strongTimer = Math.max(strongTimer, 9);
        addPopup(px, py - 16, 'PETI RELIK! KUAT 9d!', '#72ff9e', 1.2);
      }
      addPopup(px, py + 8, '+' + pts, '#ffe86b', 1.12);
      if (Supis.sound) Supis.sound.play('kilau-gold', 1.14);
      triggerShake(0.14, 4);
      spawnParticles(px, py, 24, ['#fff7b0', '#ffd23f', '#ff9b26', '#72ff9e'], { useSkin: true, coin: true });
    } else if (item.kind === 'rainbow') {
      const pts = Math.round(item.value * totalMult * diff.scoreMult);
      score += pts;
      feverTimer = Math.min(10.5, Math.max(feverTimer + 3.0, 6.0));
      if (Supis.sound) Supis.sound.play('kilau-gem', 1.22);
      triggerShake(0.16, 4.5);
      addPopup(px, py - 12, 'KRISTAL PELANGI +' + pts + '!', '#ff9cf5', 1.24);
      spawnParticles(px, py, 22, ['#ff6ec7', '#ffe45c', '#6ef2ff', '#a8ff78', '#ffffff'], { useSkin: true, coin: true });
    } else if (item.kind === 'magnet') {
      const pts = Math.round(item.value * totalMult * diff.scoreMult);
      score += pts;
      addPopup(px, py - 6, '+' + pts, '#7ff3ff', 1.1);
      spawnParticles(px, py, 16, ['#7ff3ff', '#ffe27a', '#ffffff'], { useSkin: true });
      if (!fromTnt) {
        triggerMagnetHarvest(item, item.origX || px, item.origY || py);
      }
    } else {
      const pts = Math.round(item.value * totalMult * diff.scoreMult);
      score += pts;
      const isGem = item.kind === 'gem' || item.kind === 'mouse';
      if (Supis.sound) Supis.sound.play(isGem ? 'kilau-gem' : 'kilau-gold', feverTimer > 0 ? 1.12 : 1);
      const col = item.type === 'cmouse'
        ? '#f39cff'
        : (item.type === 'diamond' || item.kind === 'mouse'
          ? '#7ff3ff'
          : (item.type === 'crystal' ? '#df9cff' : '#ffe066'));
      addPopup(px, py - 6, '+' + pts, col, totalMult >= 2.5 ? 1.22 : 1.0);
      if (feverTimer > 0) triggerShake(0.08, 2.5);
      spawnParticles(px, py, isGem || feverTimer > 0 ? 18 : 12, isGem ? ['#ffffff', col, '#ffe596'] : sparkCols, {
        useSkin: true,
        coin: (skin && skin.id === 'naga') || feverTimer > 0,
      });
    }

    if (comboStreak >= 2 && !fromTnt) {
      const pitch = 1 + Math.min(0.75, (comboStreak - 1) * 0.12);
      if (Supis.sound) Supis.sound.play('kilau-combo', pitch);
      const label = feverTimer > 0
        ? 'DEMAM ×' + totalMult.toFixed(1).replace(/\.0$/, '') + '!'
        : 'KOMBO ×' + mult + '!';
      addPopup(ANCHOR_X, ANCHOR_Y + 34, label, feverTimer > 0 ? '#ffe85c' : '#ffcf4d', feverTimer > 0 ? 1.14 : 1.05);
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
    if (feverTimer > 0) {
      feverTimer = Math.max(0, feverTimer - dt);
    }
    if (feverFlash > 0) {
      feverFlash = Math.max(0, feverFlash - dt * 2.2);
    }
    for (let i = magBeams.length - 1; i >= 0; i--) {
      magBeams[i].life -= dt;
      if (magBeams[i].life <= 0) magBeams.splice(i, 1);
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
      const extSpd = feverTimer > 0 ? EXTEND_SPEED * 1.22 : EXTEND_SPEED;
      claw.length += extSpd * dt;
      gearAngle += dt * (feverTimer > 0 ? 12 : 9.5);
      claw.openAmt += (0.95 - claw.openAmt) * Math.min(1, dt * 12);

      const tip = clawTip();

      // Jejak partikel skin / Demam Emas saat capit melesat
      if ((feverTimer > 0 || (skin && skin.id !== 'perunggu')) && Math.random() < 0.45) {
        spawnParticles(tip.x, tip.y, 1, feverTimer > 0 ? ['#fff6a8', '#ffd23f', '#ff9b26'] : skin.sparkColors, {
          speedMin: 10,
          speedMax: 35,
          sizeMin: 2,
          sizeMax: 3.6,
          gravity: skin && skin.id === 'magma' ? -40 : 20,
          life: 0.35,
          useSkin: true,
          coin: feverTimer > 0,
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
        const pad = it.valuable ? (feverTimer > 0 ? 13 : 11) : 8;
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
          hit.origX = hit.x;
          hit.origY = hit.y;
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
      let speed = feverTimer > 0 ? EMPTY_RETRACT_SPEED * 1.18 : EMPTY_RETRACT_SPEED;
      if (claw.grabbed) {
        const basePull = 520 / (1 + claw.grabbed.weight * 0.54);
        const feverBoost = feverTimer > 0 ? 1.45 : 1.0;
        speed = strongTimer > 0 ? Math.max(385, basePull * 2.15 * (feverTimer > 0 ? 1.18 : 1)) : basePull * feverBoost;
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
    } else if (it.kind === 'rainbow') {
      const r = it.r;
      const hueShift = Math.sin(t * 4 + it.seed) * 0.5 + 0.5;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
      aura.addColorStop(0, hueShift > 0.5 ? 'rgba(255, 130, 240, 0.6)' : 'rgba(110, 242, 255, 0.6)');
      aura.addColorStop(0.55, 'rgba(255, 224, 90, 0.25)');
      aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1, 0, TAU);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(r * 0.92, -r * 0.28);
      ctx.lineTo(r * 0.62, r * 1.0);
      ctx.lineTo(-r * 0.62, r * 1.0);
      ctx.lineTo(-r * 0.92, -r * 0.28);
      ctx.closePath();
      const rg = ctx.createLinearGradient(-r, -r, r, r);
      rg.addColorStop(0, '#ff77d9');
      rg.addColorStop(0.35, '#ffe866');
      rg.addColorStop(0.68, '#66f2ff');
      rg.addColorStop(1, '#a970ff');
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      drawStar(ctx, 0, -r * 0.25, 6 + Math.sin(t * 5 + it.seed) * 1.8, 2, 4, t * 2.6, '#ffffff');
    } else if (it.kind === 'chest') {
      const r = it.r;
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.6);
      aura.addColorStop(0, 'rgba(255, 212, 74, 0.45)');
      aura.addColorStop(1, 'rgba(255, 212, 74, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.6, 0, TAU);
      ctx.fill();

      // Badan peti kayu & bingkai emas
      roundedRect(ctx, -r * 0.95, -r * 0.68, r * 1.9, r * 1.45, 5);
      const cg = ctx.createLinearGradient(0, -r * 0.7, 0, r * 0.8);
      cg.addColorStop(0, '#b56022');
      cg.addColorStop(0.45, '#7a3b11');
      cg.addColorStop(1, '#4a2107');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = '#ffd54a';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Garis tutup & kunci permata
      ctx.fillStyle = '#ffd54a';
      ctx.fillRect(-r * 0.95, -2, r * 1.9, 4);
      ctx.fillStyle = '#fff5b8';
      roundedRect(ctx, -5, -5, 10, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#ff3d68';
      ctx.beginPath();
      ctx.arc(0, 1, 2.5, 0, TAU);
      ctx.fill();
      drawStar(ctx, -r * 0.45, -r * 0.36, 4.2, 1.5, 4, t * 2.4, '#ffffff');
    } else if (it.kind === 'magnet') {
      const r = it.r;
      const pulse = 1 + Math.sin(t * 5 + it.seed) * 0.1;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.8 * pulse);
      aura.addColorStop(0, 'rgba(100, 240, 255, 0.5)');
      aura.addColorStop(1, 'rgba(100, 240, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.8 * pulse, 0, TAU);
      ctx.fill();

      // Tapal kuda Magnet Relik
      ctx.strokeStyle = '#e8384f';
      ctx.lineWidth = 7;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(0, -1, r * 0.62, Math.PI, 0);
      ctx.lineTo(r * 0.62, r * 0.65);
      ctx.moveTo(-r * 0.62, -1);
      ctx.lineTo(-r * 0.62, r * 0.65);
      ctx.stroke();

      // Ujung kutub perak berkilau
      ctx.fillStyle = '#e4f7ff';
      ctx.fillRect(-r * 0.62 - 3.5, r * 0.35, 7, r * 0.4);
      ctx.fillRect(r * 0.62 - 3.5, r * 0.35, 7, r * 0.4);
      drawStar(ctx, 0, -r * 0.62, 4.5, 1.5, 4, t * 3, '#7ef5ff');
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

      // Permata besar berkilau di punggung tikus! (Berlian biru atau Kristal Pelangi untuk cmouse)
      ctx.save();
      ctx.translate(-3, -10 + Math.abs(runCycle) * -1.4);
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(5, -5);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fillStyle = it.type === 'cmouse' ? '#f07aff' : '#6cf2ff';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      drawStar(ctx, 0, -2, 3.8, 1.3, 4, t * 4, '#ffffff');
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

    if (feverTimer > 0) {
      const fMult = feverMultiplier();
      roundedRect(ctx, pillX, pillY, 174, pillH, 9);
      ctx.fillStyle = 'rgba(130, 62, 8, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#ffe85c';
      ctx.lineWidth = 2;
      ctx.stroke();

      const ratio = Math.min(1, feverTimer / 10.5);
      roundedRect(ctx, pillX + 8, pillY + 24, 158 * ratio, 5, 2.5);
      ctx.fillStyle = '#ffe85c';
      ctx.fill();

      ctx.fillStyle = '#fff9c4';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('DEMAM EMAS ' + fMult + '× (' + feverTimer.toFixed(1) + 'd)', pillX + 10, pillY + 13);
    } else if (strongTimer > 0) {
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

    // Aura neon emas saat Demam Emas aktif
    if (feverTimer > 0) {
      const pulse = 0.22 + 0.14 * Math.sin(t * 9);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 72, ' + (0.65 + pulse).toFixed(2) + ')';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 100, W - 6, H - 103);
      if (feverFlash > 0) {
        ctx.fillStyle = 'rgba(255, 232, 110, ' + (feverFlash * 0.24).toFixed(2) + ')';
        ctx.fillRect(0, 100, W, H - 100);
      }
      ctx.restore();
    }

    // Sinar sedot Magnet Relik
    for (let i = 0; i < magBeams.length; i++) {
      const mb = magBeams[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, mb.life / mb.maxLife);
      ctx.strokeStyle = '#78f4ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(mb.x1, mb.y1);
      ctx.lineTo(mb.x2, mb.y2);
      ctx.stroke();
      ctx.restore();
    }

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
    const clawOpts = { strong: strongTimer > 0 || feverTimer > 0, grabbing: Boolean(claw.grabbed) };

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
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'time', label: 'Waktu', value: '1:00' },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Tambang Kilau',
      text: 'Ayunkan capit di 50 lorong tambang (5 Babak), picu Demam Emas lewat kombo beruntun, dan rebut Kristal Pelangi, Peti Harta, serta Magnet Relik!',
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
        else if (feverTimer > 1) pull *= 1.45;
        if (it.kind === 'magnet') {
          for (const near of items) {
            if (near.alive && near !== it && near.valuable && Math.hypot(near.x - it.x, near.y - it.y) <= 125 + near.r) value += near.value * 0.7;
          }
        }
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
