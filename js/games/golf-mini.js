/* Golf Mini — 50 Lubang Kejuaraan di Kepulauan Tropis (5 Babak + 5 Boss).
   Fisika 2D sub-stepped, pantulan dinding 45°, Trik Pantul (Bank-Shot & Bumper Bonus),
   Rentetan Birdie & Bola Menyala (3/3 Koin / Hot-Streak), bunker pasir, rintangan air,
   bumper bundar, palang kincir bergerak, boost pad, pipa warp, dan lereng miring. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { sound, skins } = Supis;
  const TAU = Math.PI * 2;
  const W = 480;
  const H = 680;
  const BALL_R = 9.5;
  const WALL_HALF = 6;
  const MAX_SPEED = 780;
  const MIN_SPEED = 90;
  const STOP_SPEED = 11;
  const CANCEL_DRAG = 14;
  const MAX_DRAG = 145;

  /* ---------- Efek Suara Web Audio Khusus Golf Mini (9 Cue) ---------- */
  if (sound && sound.define) {
    sound.define({
      'golf-putt': [
        ['noise', 2400, 900, 0.035, 0.28, 0],
        ['triangle', 270, 125, 0.08, 0.34, 0],
      ],
      'golf-wall': [
        ['noise', 1900, 780, 0.03, 0.22, 0],
        ['triangle', 540, 310, 0.065, 0.27, 0],
      ],
      'golf-sand': [
        ['noise', 1150, 460, 0.14, 0.25, 0],
        ['noise', 820, 340, 0.12, 0.17, 0.04],
      ],
      'golf-water': [
        ['sine', 520, 180, 0.13, 0.3, 0],
        ['noise', 2600, 620, 0.26, 0.34, 0.03],
        ['sine', 340, 760, 0.12, 0.16, 0.09],
      ],
      'golf-boost': [
        ['noise', 700, 3200, 0.22, 0.2, 0],
        ['triangle', 380, 1140, 0.22, 0.28, 0],
        ['sine', 880, 1340, 0.16, 0.16, 0.06],
      ],
      'golf-warp': [
        ['sine', 320, 960, 0.14, 0.24, 0],
        ['triangle', 960, 480, 0.14, 0.22, 0.09],
        ['sine', 640, 1280, 0.18, 0.2, 0.16],
      ],
      'golf-coin': [
        ['triangle', 1047, 1047, 0.07, 0.24, 0],
        ['sine', 1568, 1568, 0.2, 0.22, 0.06],
      ],
      'golf-cup': [
        ['noise', 1900, 850, 0.035, 0.22, 0],
        ['triangle', 340, 220, 0.07, 0.25, 0.02],
        ['triangle', 587, 587, 0.1, 0.22, 0.1],
        ['sine', 880, 880, 0.12, 0.2, 0.18],
        ['sine', 1175, 1175, 0.28, 0.24, 0.26],
      ],
      'golf-trick': [
        ['triangle', 784, 1047, 0.08, 0.22, 0],
        ['sine', 1047, 1568, 0.12, 0.22, 0.06],
        ['sine', 1568, 2093, 0.18, 0.2, 0.12],
      ],
    });
  }

  /* ---------- Kesulitan ---------- */
  const DIFFICULTIES = {
    easy: {
      label: 'Santai',
      extraStrokes: 6,
      cupR: 16.5,
      captureR: 16.2,
      maxCaptureSpeed: 500,
      previewLen: 330,
      bounceLen: 155,
      scoreMul: 0.9,
    },
    normal: {
      label: 'Normal',
      extraStrokes: 3,
      cupR: 15,
      captureR: 14.5,
      maxCaptureSpeed: 430,
      previewLen: 230,
      bounceLen: 105,
      scoreMul: 1.0,
    },
    hard: {
      label: 'Pro',
      extraStrokes: 2,
      cupR: 14,
      captureR: 13.2,
      maxCaptureSpeed: 375,
      previewLen: 130,
      bounceLen: 40,
      scoreMul: 1.35,
    },
  };

  /* ---------- Pembantu Geometri Lapangan ---------- */
  function polyWalls(pts, closed) {
    const out = [];
    const n = pts.length;
    const count = closed === false ? n - 1 : n;
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      out.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
    }
    return out;
  }

  function rectWalls(x, y, w, h) {
    return polyWalls([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
  }

  function rectPoly(x, y, w, h) {
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  }

  /* ---------- 50 Lubang Kejuaraan Buatan Tangan dalam 5 Babak (+5 Boss) ---------- */
  const LEVELS = [
    // ================= BABAK 1 (Lv 1–10): PANTAI & LAGUNA PERDANA =================
    {
      name: 'Pantai Perdana',
      goal: 'Tarik mundur lalu lepas untuk memasukkan bola lurus ke lubang bendera.',
      act: 1, par: 2,
      tee: { x: 240, y: 545 },
      cup: { x: 240, y: 145 },
      fairways: [rectPoly(155, 80, 170, 525)],
      walls: rectWalls(155, 80, 170, 525),
      coins: [{ x: 240, y: 425 }, { x: 240, y: 315 }, { x: 240, y: 225 }],
      palms: [{ x: 76, y: 165, s: 1 }, { x: 406, y: 470, s: 0.95 }],
    },
    {
      name: 'Tikungan Palem',
      goal: 'Belokkan bola di sudut L atau pantulkan lewat dinding miring 45° untuk Trik Pantul!',
      act: 1, par: 2,
      tee: { x: 160, y: 540 },
      cup: { x: 340, y: 185 },
      fairways: [
        [[90, 600], [230, 600], [230, 260], [395, 260], [395, 110], [235, 110], [90, 255]],
      ],
      walls: polyWalls([[90, 600], [230, 600], [230, 260], [395, 260], [395, 110], [235, 110], [90, 255]], true),
      coins: [{ x: 160, y: 390 }, { x: 195, y: 185 }, { x: 272, y: 185 }],
      palms: [{ x: 345, y: 455, s: 1.05 }, { x: 96, y: 120, s: 0.85 }],
    },
    {
      name: 'Pantulan Karang',
      goal: 'Manfaatkan dinding pantul 45° di pojok kanan atas untuk membidik lubang tersembunyi.',
      act: 1, par: 2,
      tee: { x: 160, y: 535 },
      cup: { x: 155, y: 175 },
      fairways: [
        [[85, 595], [395, 595], [395, 230], [260, 95], [85, 95]],
      ],
      walls: polyWalls([[85, 595], [395, 595], [395, 230], [260, 95], [85, 95]], true),
      blocks: [{ x: 85, y: 315, w: 195, h: 42 }],
      coins: [{ x: 335, y: 420 }, { x: 335, y: 255 }, { x: 245, y: 175 }],
      palms: [{ x: 420, y: 120, s: 0.85 }, { x: 54, y: 635, s: 0.75 }],
    },
    {
      name: 'Gerbang Koin',
      goal: 'Lewati dua pilar kayu berurutan dan sapu tiga koin emas agar bola menyala!',
      act: 1, par: 3,
      tee: { x: 160, y: 545 },
      cup: { x: 240, y: 150 },
      fairways: [
        [[85, 600], [395, 600], [395, 160], [325, 90], [155, 90], [85, 160]],
      ],
      walls: polyWalls([[85, 600], [395, 600], [395, 160], [325, 90], [155, 90], [85, 160]], true),
      blocks: [
        { x: 85, y: 395, w: 140, h: 36 },
        { x: 255, y: 250, w: 140, h: 36 },
      ],
      coins: [{ x: 315, y: 413 }, { x: 165, y: 268 }, { x: 240, y: 202 }],
      palms: [{ x: 64, y: 102, s: 0.8 }, { x: 416, y: 102, s: 0.8 }],
    },
    {
      name: 'Jebakan Pasir',
      goal: 'Hindari bunker pasir kuning yang meredam laju bola di sisi kiri dan kanan.',
      act: 1, par: 3,
      tee: { x: 240, y: 548 },
      cup: { x: 240, y: 145 },
      fairways: [rectPoly(90, 90, 300, 510)],
      walls: rectWalls(90, 90, 300, 510),
      blocks: [{ x: 222, y: 318, w: 36, h: 36 }],
      sands: [
        { x: 148, y: 400, rx: 52, ry: 66 },
        { x: 332, y: 265, rx: 52, ry: 66 },
      ],
      coins: [{ x: 315, y: 445 }, { x: 165, y: 265 }, { x: 240, y: 205 }],
      palms: [{ x: 44, y: 210, s: 0.8 }, { x: 436, y: 495, s: 0.85 }],
    },
    {
      name: 'Jembatan Laguna',
      goal: 'Seberangi jembatan sempit di atas laguna tanpa tercebur ke laut tropis.',
      act: 1, par: 3,
      tee: { x: 240, y: 542 },
      cup: { x: 240, y: 148 },
      fairways: [
        rectPoly(105, 415, 270, 185),
        rectPoly(198, 245, 84, 170),
        rectPoly(105, 90, 270, 155),
      ],
      walls: [
        ...polyWalls([[198, 415], [105, 415], [105, 600], [375, 600], [375, 415], [282, 415]], false),
        ...polyWalls([[198, 245], [105, 245], [105, 90], [375, 90], [375, 245], [282, 245]], false),
      ],
      coins: [{ x: 240, y: 460 }, { x: 240, y: 330 }, { x: 240, y: 210 }],
      palms: [{ x: 78, y: 330, s: 0.9 }, { x: 404, y: 330, s: 0.9 }],
    },
    {
      name: 'Bumper Kelapa',
      goal: 'Pantulkan bola di antara pelampung bumper bundar menuju lubang utara.',
      act: 1, par: 3,
      tee: { x: 240, y: 552 },
      cup: { x: 240, y: 162 },
      fairways: [rectPoly(80, 85, 320, 520)],
      walls: rectWalls(80, 85, 320, 520),
      bumpers: [
        { x: 240, y: 350, r: 21, bounce: 1.24 },
        { x: 155, y: 268, r: 19, bounce: 1.24 },
        { x: 325, y: 268, r: 19, bounce: 1.24 },
        { x: 165, y: 438, r: 17, bounce: 1.2 },
        { x: 315, y: 438, r: 17, bounce: 1.2 },
      ],
      sands: [{ x: 240, y: 108, rx: 66, ry: 17 }],
      coins: [{ x: 145, y: 350 }, { x: 335, y: 350 }, { x: 240, y: 232 }],
      palms: [{ x: 42, y: 470, s: 0.8 }, { x: 438, y: 170, s: 0.8 }],
    },
    {
      name: 'Teluk Kembar',
      goal: 'Pilih jalur kiri lewat pasir yang aman atau jalur kanan yang cepat di tepi kolam air.',
      act: 1, par: 3,
      tee: { x: 240, y: 548 },
      cup: { x: 240, y: 145 },
      fairways: [rectPoly(80, 85, 320, 515)],
      walls: rectWalls(80, 85, 320, 515),
      waters: [{ x: 192, y: 245, w: 96, h: 185 }],
      sands: [{ x: 136, y: 340, rx: 44, ry: 48 }],
      bumpers: [{ x: 344, y: 215, r: 16, bounce: 1.22 }],
      coins: [{ x: 136, y: 340 }, { x: 344, y: 340 }, { x: 240, y: 200 }],
      palms: [{ x: 42, y: 135, s: 0.78 }, { x: 438, y: 540, s: 0.82 }],
    },
    {
      name: 'Kincir Angin',
      goal: 'Atur waktu pukulan tepat saat palang kincir membuka celah gerbang tengah.',
      act: 1, par: 3,
      tee: { x: 240, y: 548 },
      cup: { x: 240, y: 145 },
      fairways: [rectPoly(105, 85, 270, 520)],
      walls: rectWalls(105, 85, 270, 520),
      blocks: [
        { x: 105, y: 325, w: 88, h: 36 },
        { x: 287, y: 325, w: 88, h: 36 },
      ],
      movers: [
        { type: 'slide', x1: 182, y1: 343, x2: 298, y2: 343, w: 46, h: 18, speed: 2.0, phase: 0 },
      ],
      coins: [{ x: 240, y: 445 }, { x: 240, y: 275 }, { x: 240, y: 205 }],
      palms: [{ x: 56, y: 340, s: 0.9 }, { x: 424, y: 340, s: 0.9 }],
    },
    {
      name: 'Pacu Kilat',
      goal: 'UJIAN BABAK 1: Bidik jalur pendorong kecepatan agar bola melesat melewati celah bumper kembar!',
      act: 1, boss: true, par: 2,
      tee: { x: 240, y: 560 },
      cup: { x: 240, y: 152 },
      fairways: [rectPoly(110, 78, 260, 530)],
      walls: rectWalls(110, 78, 260, 530),
      boosts: [{ x: 212, y: 375, w: 56, h: 108, angle: -Math.PI / 2, force: 920 }],
      bumpers: [
        { x: 175, y: 255, r: 19, bounce: 1.2 },
        { x: 305, y: 255, r: 19, bounce: 1.2 },
      ],
      sands: [{ x: 240, y: 100, rx: 72, ry: 16 }],
      coins: [{ x: 240, y: 430 }, { x: 240, y: 295 }, { x: 240, y: 212 }],
      palms: [{ x: 58, y: 160, s: 0.85 }, { x: 422, y: 495, s: 0.88 }],
    },

    // ================= BABAK 2 (Lv 11–20): KEPULAUAN KINCIR & WARP =================
    {
      name: 'Gerbang Kembar',
      goal: 'Tembus dua palang bergerak berlawanan arah dengan irama pukulan yang presisi.',
      act: 2, par: 3,
      tee: { x: 240, y: 548 },
      cup: { x: 240, y: 145 },
      fairways: [
        [[95, 600], [385, 600], [385, 145], [325, 85], [155, 85], [95, 145]],
      ],
      walls: polyWalls([[95, 600], [385, 600], [385, 145], [325, 85], [155, 85], [95, 145]], true),
      movers: [
        { type: 'slide', x1: 155, y1: 405, x2: 325, y2: 405, w: 96, h: 18, speed: 2.1, phase: 0 },
        { type: 'slide', x1: 155, y1: 255, x2: 325, y2: 255, w: 96, h: 18, speed: 2.1, phase: Math.PI },
      ],
      coins: [{ x: 165, y: 330 }, { x: 315, y: 330 }, { x: 240, y: 200 }],
      palms: [{ x: 54, y: 112, s: 0.8 }, { x: 426, y: 112, s: 0.8 }],
    },
    {
      name: 'Ketapel Karang',
      goal: 'Pacu bola di boost pad sisi kanan lalu pantulkan di sudut 45° menuju lubang kiri atas.',
      act: 2, par: 3,
      tee: { x: 145, y: 525 },
      cup: { x: 145, y: 170 },
      fairways: [
        [[85, 595], [395, 595], [395, 233], [262, 100], [85, 100], [85, 240], [270, 240], [270, 455], [85, 455]],
      ],
      walls: polyWalls(
        [[85, 595], [395, 595], [395, 233], [262, 100], [85, 100], [85, 240], [270, 240], [270, 455], [85, 455]],
        true
      ),
      boosts: [{ x: 306, y: 280, w: 52, h: 100, angle: -Math.PI / 2, force: 860 }],
      coins: [{ x: 332, y: 515 }, { x: 332, y: 305 }, { x: 235, y: 170 }],
      palms: [{ x: 155, y: 345, s: 1.05 }, { x: 420, y: 118, s: 0.8 }],
    },
    {
      name: 'Pipa Pulau',
      goal: 'Masukkan bola ke pipa warp biru agar melompat ke pulau karang di seberang laut.',
      act: 2, par: 2,
      tee: { x: 240, y: 548 },
      cup: { x: 240, y: 148 },
      fairways: [
        rectPoly(115, 390, 250, 205),
        rectPoly(115, 95, 250, 205),
      ],
      walls: [
        ...rectWalls(115, 390, 250, 205),
        ...rectWalls(115, 95, 250, 205),
      ],
      warps: [
        { ax: 240, ay: 438, bx: 240, by: 252, r: 17, color: '#29b6f6', exitAngle: -Math.PI / 2 },
      ],
      coins: [{ x: 240, y: 495 }, { x: 240, y: 205 }, { x: 240, y: 175 }],
      palms: [{ x: 64, y: 345, s: 0.9 }, { x: 416, y: 345, s: 0.9 }],
    },
    {
      name: 'Lereng Ombak',
      goal: 'Baca arah dorongan lereng miring agar bola melengkung manis menuju lubang.',
      act: 2, par: 3,
      tee: { x: 185, y: 550 },
      cup: { x: 240, y: 142 },
      fairways: [rectPoly(85, 85, 310, 520)],
      walls: rectWalls(85, 85, 310, 520),
      slopes: [
        { x: 95, y: 365, w: 290, h: 105, angle: 0, force: 175 },
        { x: 95, y: 205, w: 290, h: 105, angle: Math.PI, force: 175 },
      ],
      bumpers: [{ x: 240, y: 338, r: 17, bounce: 1.2 }],
      coins: [{ x: 285, y: 418 }, { x: 195, y: 258 }, { x: 240, y: 188 }],
      palms: [{ x: 44, y: 290, s: 0.8 }, { x: 436, y: 410, s: 0.8 }],
    },
    {
      name: 'Terowongan Kembar',
      goal: 'Pilih pipa warp biru atau ungu dan manfaatkan lereng di pulau utara.',
      act: 2, par: 3,
      tee: { x: 240, y: 548 },
      cup: { x: 240, y: 150 },
      fairways: [
        rectPoly(80, 395, 320, 205),
        rectPoly(80, 90, 320, 210),
      ],
      walls: [
        ...rectWalls(80, 395, 320, 205),
        ...rectWalls(80, 90, 320, 210),
      ],
      warps: [
        { ax: 155, ay: 445, bx: 145, by: 245, r: 16, color: '#29b6f6', exitAngle: -Math.PI / 4 },
        { ax: 325, ay: 445, bx: 335, by: 245, r: 16, color: '#b066ff', exitAngle: -Math.PI * 0.75 },
      ],
      slopes: [{ x: 92, y: 120, w: 105, h: 150, angle: 0, force: 140 }],
      sands: [{ x: 335, y: 185, rx: 38, ry: 34 }],
      coins: [{ x: 175, y: 490 }, { x: 200, y: 195 }, { x: 240, y: 210 }],
      palms: [{ x: 44, y: 348, s: 0.82 }, { x: 436, y: 348, s: 0.82 }],
    },
    {
      name: 'Benteng Kincir',
      goal: 'Lewati baling kincir berputar, pacu lewat boost pad di antara kolam, dan hindari pasir akhir.',
      act: 2, par: 4,
      tee: { x: 240, y: 560 },
      cup: { x: 240, y: 140 },
      fairways: [rectPoly(80, 80, 320, 528)],
      walls: rectWalls(80, 80, 320, 528),
      movers: [
        { type: 'windmill', x: 240, y: 440, len: 62, halfW: 7, speed: 1.45, phase: 0 },
      ],
      waters: [
        { x: 92, y: 260, w: 84, h: 98 },
        { x: 304, y: 260, w: 84, h: 98 },
      ],
      boosts: [{ x: 215, y: 265, w: 50, h: 88, angle: -Math.PI / 2, force: 820 }],
      sands: [
        { x: 142, y: 148, rx: 40, ry: 34 },
        { x: 338, y: 148, rx: 40, ry: 34 },
      ],
      coins: [{ x: 162, y: 475 }, { x: 240, y: 308 }, { x: 240, y: 198 }],
      palms: [{ x: 42, y: 120, s: 0.8 }, { x: 438, y: 540, s: 0.8 }],
    },
    {
      name: 'Kepulauan Ganda',
      goal: 'Seberangi jembatan laut ke pulau timur, masuki pipa warp, lalu taklukkan kincir pulau utara.',
      act: 2, par: 4,
      tee: { x: 152, y: 545 },
      cup: { x: 145, y: 145 },
      fairways: [
        rectPoly(75, 430, 165, 170),
        rectPoly(240, 468, 42, 74),
        rectPoly(282, 365, 128, 220),
        rectPoly(80, 82, 320, 200),
      ],
      walls: [
        ...polyWalls([[240, 468], [240, 430], [75, 430], [75, 600], [240, 600], [240, 542]], false),
        ...polyWalls([[282, 468], [282, 365], [410, 365], [410, 585], [282, 585], [282, 542]], false),
        ...rectWalls(80, 82, 320, 200),
      ],
      warps: [
        { ax: 346, ay: 412, bx: 346, by: 225, r: 16, color: '#29b6f6', exitAngle: Math.PI },
      ],
      movers: [
        { type: 'windmill', x: 245, y: 182, len: 46, halfW: 7, speed: 1.55, phase: 0.4 },
      ],
      sands: [{ x: 145, y: 235, rx: 42, ry: 22 }],
      coins: [{ x: 260, y: 505 }, { x: 346, y: 465 }, { x: 225, y: 130 }],
      palms: [{ x: 140, y: 350, s: 0.92 }, { x: 438, y: 295, s: 0.78 }],
    },
    {
      name: 'Mahkota Karang',
      goal: 'Gabungkan bumper, pipa warp, boost pad, pantulan 45°, dan gerbang kincir ke Mahkota Karang.',
      act: 2, par: 4,
      tee: { x: 240, y: 566 },
      cup: { x: 148, y: 132 },
      fairways: [
        rectPoly(80, 400, 320, 205),
        [[80, 303], [297, 303], [400, 200], [400, 182], [296, 78], [80, 78]],
      ],
      walls: [
        ...rectWalls(80, 400, 320, 205),
        ...polyWalls([[80, 303], [297, 303], [400, 200], [400, 182], [296, 78], [80, 78]], true),
      ],
      blocks: [{ x: 80, y: 178, w: 205, h: 24 }],
      sands: [{ x: 240, y: 502, rx: 44, ry: 22 }],
      bumpers: [
        { x: 145, y: 472, r: 16, bounce: 1.22 },
        { x: 294, y: 474, r: 16, bounce: 1.22 },
      ],
      warps: [
        { ax: 342, ay: 434, bx: 132, by: 250, r: 16, color: '#29b6f6', exitAngle: 0 },
      ],
      boosts: [{ x: 175, y: 226, w: 92, h: 48, angle: 0, force: 820 }],
      movers: [
        { type: 'slide', x1: 250, y1: 102, x2: 250, y2: 154, w: 16, h: 36, speed: 1.75, phase: 0 },
      ],
      coins: [{ x: 315, y: 520 }, { x: 222, y: 250 }, { x: 210, y: 132 }],
      palms: [{ x: 44, y: 350, s: 0.85 }, { x: 436, y: 350, s: 0.85 }],
    },
    {
      name: 'Teluk Pusaran',
      goal: 'Meluncur menembus celah batu dengan lereng samping menuju lubang teluk utara.',
      act: 2, par: 3,
      tee: { x: 240, y: 552 },
      cup: { x: 240, y: 142 },
      fairways: [rectPoly(90, 82, 300, 522)],
      walls: rectWalls(90, 82, 300, 522),
      blocks: [
        { x: 90, y: 355, w: 102, h: 30 },
        { x: 288, y: 355, w: 102, h: 30 },
      ],
      slopes: [
        { x: 110, y: 210, w: 110, h: 90, angle: 0, force: 145 },
        { x: 260, y: 210, w: 110, h: 90, angle: Math.PI, force: 145 },
      ],
      coins: [{ x: 240, y: 455 }, { x: 240, y: 320 }, { x: 240, y: 220 }],
      palms: [{ x: 46, y: 240, s: 0.85 }, { x: 434, y: 460, s: 0.85 }],
    },
    {
      name: 'Istana Kincir Timur',
      goal: 'UJIAN BABAK 2: Lewati sepasang kincir kembar dan masuk ke lubang istana tropis!',
      act: 2, boss: true, par: 4,
      tee: { x: 240, y: 560 },
      cup: { x: 240, y: 135 },
      fairways: [rectPoly(80, 78, 320, 532)],
      walls: rectWalls(80, 78, 320, 532),
      movers: [
        { type: 'windmill', x: 165, y: 390, len: 50, halfW: 7, speed: 1.5, phase: 0 },
        { type: 'windmill', x: 315, y: 265, len: 50, halfW: 7, speed: -1.5, phase: 1.2 },
      ],
      sands: [
        { x: 335, y: 445, rx: 38, ry: 34 },
        { x: 145, y: 210, rx: 38, ry: 34 },
      ],
      boosts: [{ x: 218, y: 460, w: 44, h: 64, angle: -Math.PI / 2, force: 760 }],
      coins: [{ x: 240, y: 490 }, { x: 240, y: 335 }, { x: 240, y: 205 }],
      palms: [{ x: 42, y: 170, s: 0.82 }, { x: 438, y: 520, s: 0.82 }],
    },

    // ================= BABAK 3 (Lv 21–30): RESOR TERUMBU & PANTULAN EMAS =================
    {
      name: 'Sudut Berlian',
      goal: 'Pantulkan bola di kedua dinding miring 45° bagian atas untuk bonus Trik Pantul!',
      act: 3, par: 2,
      tee: { x: 145, y: 540 },
      cup: { x: 335, y: 540 },
      fairways: [
        [[85, 600], [395, 600], [395, 215], [270, 90], [210, 90], [85, 215]],
      ],
      walls: polyWalls([[85, 600], [395, 600], [395, 215], [270, 90], [210, 90], [85, 215]], true),
      blocks: [{ x: 222, y: 280, w: 36, h: 320 }],
      coins: [{ x: 145, y: 360 }, { x: 240, y: 165 }, { x: 335, y: 360 }],
      palms: [{ x: 46, y: 120, s: 0.82 }, { x: 434, y: 120, s: 0.82 }],
    },
    {
      name: 'Jembatan Kembar',
      goal: 'Pilih jembatan barat atau timur di atas laut biru untuk menyeberang dengan mulus.',
      act: 3, par: 3,
      tee: { x: 240, y: 548 },
      cup: { x: 240, y: 145 },
      fairways: [
        rectPoly(85, 425, 310, 175),
        rectPoly(105, 240, 74, 185),
        rectPoly(301, 240, 74, 185),
        rectPoly(85, 85, 310, 155),
      ],
      walls: [
        ...polyWalls([[105, 425], [85, 425], [85, 600], [395, 600], [395, 425], [375, 425]], false),
        ...polyWalls([[179, 425], [301, 425]], false),
        ...polyWalls([[105, 240], [85, 240], [85, 85], [395, 85], [395, 240], [375, 240]], false),
        ...polyWalls([[179, 240], [301, 240]], false),
      ],
      coins: [{ x: 142, y: 332 }, { x: 338, y: 332 }, { x: 240, y: 195 }],
      palms: [{ x: 240, y: 332, s: 0.85 }, { x: 42, y: 332, s: 0.78 }],
    },
    {
      name: 'Lorong Pinball',
      goal: 'Menari di antara enam bumper pelampung dan raih Trik Bumper ekstra!',
      act: 3, par: 3,
      tee: { x: 240, y: 556 },
      cup: { x: 240, y: 145 },
      fairways: [rectPoly(85, 82, 310, 524)],
      walls: rectWalls(85, 82, 310, 524),
      bumpers: [
        { x: 165, y: 440, r: 20, bounce: 1.25 },
        { x: 315, y: 440, r: 20, bounce: 1.25 },
        { x: 240, y: 360, r: 22, bounce: 1.28 },
        { x: 155, y: 270, r: 19, bounce: 1.25 },
        { x: 325, y: 270, r: 19, bounce: 1.25 },
        { x: 240, y: 215, r: 15, bounce: 1.22 },
      ],
      coins: [{ x: 240, y: 475 }, { x: 130, y: 350 }, { x: 350, y: 350 }],
      palms: [{ x: 44, y: 190, s: 0.8 }, { x: 436, y: 490, s: 0.8 }],
    },
    {
      name: 'Pantai Sabit',
      goal: 'Ikuti lengkung lereng selatan dan hindari bunker pasir besar di sisi barat.',
      act: 3, par: 3,
      tee: { x: 320, y: 545 },
      cup: { x: 160, y: 145 },
      fairways: [rectPoly(85, 85, 310, 520)],
      walls: rectWalls(85, 85, 310, 520),
      sands: [
        { x: 148, y: 435, rx: 50, ry: 55 },
        { x: 332, y: 240, rx: 50, ry: 55 },
      ],
      slopes: [
        { x: 110, y: 295, w: 260, h: 70, angle: Math.PI, force: 165 },
      ],
      coins: [{ x: 300, y: 430 }, { x: 240, y: 330 }, { x: 185, y: 225 }],
      palms: [{ x: 44, y: 520, s: 0.8 }, { x: 436, y: 150, s: 0.8 }],
    },
    {
      name: 'Ketapel Ganda',
      goal: 'Naiki dua boost pad beruntun untuk melesat secepat kilat menuju bendera.',
      act: 3, par: 2,
      tee: { x: 145, y: 550 },
      cup: { x: 335, y: 145 },
      fairways: [rectPoly(85, 82, 310, 522)],
      walls: rectWalls(85, 82, 310, 522),
      blocks: [{ x: 215, y: 230, w: 32, h: 220 }],
      boosts: [
        { x: 120, y: 330, w: 50, h: 95, angle: -Math.PI / 2, force: 860 },
        { x: 185, y: 122, w: 96, h: 48, angle: 0, force: 840 },
      ],
      coins: [{ x: 145, y: 380 }, { x: 235, y: 146 }, { x: 295, y: 146 }],
      palms: [{ x: 44, y: 340, s: 0.82 }, { x: 436, y: 340, s: 0.82 }],
    },
    {
      name: 'Atol Biru',
      goal: 'Kelilingi kolam atol bulat di tengah lapangan tanpa kehilangan kendali pukulan.',
      act: 3, par: 3,
      tee: { x: 240, y: 555 },
      cup: { x: 240, y: 138 },
      fairways: [rectPoly(80, 80, 320, 525)],
      walls: rectWalls(80, 80, 320, 525),
      waters: [{ x: 240, y: 340, rx: 56, ry: 76 }],
      bumpers: [
        { x: 116, y: 340, r: 15, bounce: 1.2 },
        { x: 364, y: 340, r: 15, bounce: 1.2 },
      ],
      coins: [{ x: 155, y: 450 }, { x: 325, y: 240 }, { x: 240, y: 202 }],
      palms: [{ x: 42, y: 130, s: 0.8 }, { x: 438, y: 550, s: 0.8 }],
    },
    {
      name: 'Gerbang Beriring',
      goal: 'Tiga palang geser membuka celah bergantian; temukan ritme terbaikmu.',
      act: 3, par: 3,
      tee: { x: 240, y: 556 },
      cup: { x: 240, y: 138 },
      fairways: [rectPoly(95, 80, 290, 525)],
      walls: rectWalls(95, 80, 290, 525),
      movers: [
        { type: 'slide', x1: 155, y1: 445, x2: 325, y2: 445, w: 80, h: 16, speed: 1.9, phase: 0 },
        { type: 'slide', x1: 155, y1: 335, x2: 325, y2: 335, w: 80, h: 16, speed: 1.9, phase: 2.1 },
        { type: 'slide', x1: 155, y1: 225, x2: 325, y2: 225, w: 80, h: 16, speed: 1.9, phase: 4.2 },
      ],
      coins: [{ x: 240, y: 495 }, { x: 240, y: 390 }, { x: 240, y: 280 }],
      palms: [{ x: 50, y: 340, s: 0.84 }, { x: 430, y: 340, s: 0.84 }],
    },
    {
      name: 'Pipa Terumbu',
      goal: 'Lompati laut lewat pipa warp miring lalu hindari pasir penjaga di pulau tujuan.',
      act: 3, par: 3,
      tee: { x: 155, y: 545 },
      cup: { x: 325, y: 145 },
      fairways: [
        rectPoly(80, 405, 320, 195),
        rectPoly(80, 85, 320, 205),
      ],
      walls: [
        ...rectWalls(80, 405, 320, 195),
        ...rectWalls(80, 85, 320, 205),
      ],
      blocks: [{ x: 225, y: 405, w: 30, h: 110 }],
      warps: [
        { ax: 335, ay: 455, bx: 145, by: 235, r: 17, color: '#29b6f6', exitAngle: -Math.PI / 6 },
      ],
      sands: [{ x: 240, y: 175, rx: 42, ry: 26 }],
      coins: [{ x: 265, y: 545 }, { x: 335, y: 505 }, { x: 240, y: 120 }],
      palms: [{ x: 44, y: 345, s: 0.85 }, { x: 436, y: 345, s: 0.85 }],
    },
    {
      name: 'Koridor Zigzag',
      goal: 'Tiga dinding penyekat menantang akurasi pantulan miring dari selatan ke utara.',
      act: 3, par: 4,
      tee: { x: 145, y: 550 },
      cup: { x: 335, y: 138 },
      fairways: [rectPoly(85, 80, 310, 525)],
      walls: rectWalls(85, 80, 310, 525),
      blocks: [
        { x: 85, y: 445, w: 185, h: 28 },
        { x: 210, y: 325, w: 185, h: 28 },
        { x: 85, y: 205, w: 185, h: 28 },
      ],
      coins: [{ x: 325, y: 458 }, { x: 155, y: 338 }, { x: 325, y: 218 }],
      palms: [{ x: 44, y: 270, s: 0.8 }, { x: 436, y: 420, s: 0.8 }],
    },
    {
      name: 'Benteng Pantul Karang',
      goal: 'UJIAN BABAK 3: Padukan sudut pantul 45°, bumper, dan boost pad untuk menaklukkan Benteng Karang!',
      act: 3, boss: true, par: 3,
      tee: { x: 145, y: 548 },
      cup: { x: 145, y: 145 },
      fairways: [
        [[80, 602], [400, 602], [400, 210], [272, 82], [80, 82]],
      ],
      walls: polyWalls([[80, 602], [400, 602], [400, 210], [272, 82], [80, 82]], true),
      blocks: [{ x: 80, y: 318, w: 200, h: 36 }],
      boosts: [{ x: 312, y: 365, w: 50, h: 95, angle: -Math.PI / 2, force: 840 }],
      bumpers: [
        { x: 265, y: 495, r: 18, bounce: 1.24 },
        { x: 245, y: 195, r: 16, bounce: 1.24 },
      ],
      sands: [{ x: 155, y: 245, rx: 40, ry: 24 }],
      coins: [{ x: 336, y: 420 }, { x: 336, y: 245 }, { x: 235, y: 145 }],
      palms: [{ x: 422, y: 112, s: 0.85 }, { x: 44, y: 470, s: 0.8 }],
    },

    // ================= BABAK 4 (Lv 31–40): KEPULAUAN PUSARAN & KINCIR ANGIN =================
    {
      name: 'Tiga Pulau Mutiara',
      goal: 'Lompati dua celah laut melalui rangkaian dua pipa warp biru dan ungu.',
      act: 4, par: 3,
      tee: { x: 240, y: 558 },
      cup: { x: 240, y: 132 },
      fairways: [
        rectPoly(105, 455, 270, 145),
        rectPoly(105, 265, 270, 130),
        rectPoly(105, 80, 270, 130),
      ],
      walls: [
        ...rectWalls(105, 455, 270, 145),
        ...rectWalls(105, 265, 270, 130),
        ...rectWalls(105, 80, 270, 130),
      ],
      warps: [
        { ax: 240, ay: 492, bx: 155, by: 345, r: 16, color: '#29b6f6', exitAngle: 0 },
        { ax: 325, ay: 315, bx: 240, by: 180, r: 16, color: '#b066ff', exitAngle: -Math.PI / 2 },
      ],
      coins: [{ x: 240, y: 525 }, { x: 240, y: 330 }, { x: 240, y: 158 }],
      palms: [{ x: 56, y: 230, s: 0.84 }, { x: 424, y: 425, s: 0.84 }],
    },
    {
      name: 'Baling Angin Utara',
      goal: 'Lewati poros kincir raksasa di tengah dan hindari kolam air di kedua tepi.',
      act: 4, par: 3,
      tee: { x: 240, y: 556 },
      cup: { x: 240, y: 138 },
      fairways: [rectPoly(80, 80, 320, 525)],
      walls: rectWalls(80, 80, 320, 525),
      waters: [
        { x: 92, y: 280, w: 60, h: 120 },
        { x: 328, y: 280, w: 60, h: 120 },
      ],
      movers: [
        { type: 'windmill', x: 240, y: 340, len: 66, halfW: 7, speed: 1.55, phase: 0 },
      ],
      coins: [{ x: 240, y: 465 }, { x: 185, y: 340 }, { x: 240, y: 215 }],
      palms: [{ x: 42, y: 180, s: 0.8 }, { x: 438, y: 490, s: 0.8 }],
    },
    {
      name: 'Lereng Pusaran',
      goal: 'Empat zona lereng membentuk arus memutar; arahkan bola melawan arus dengan cerdas.',
      act: 4, par: 3,
      tee: { x: 240, y: 556 },
      cup: { x: 240, y: 142 },
      fairways: [rectPoly(82, 82, 316, 520)],
      walls: rectWalls(82, 82, 316, 520),
      slopes: [
        { x: 94, y: 375, w: 140, h: 110, angle: 0, force: 160 },
        { x: 246, y: 375, w: 140, h: 110, angle: -Math.PI / 2, force: 155 },
        { x: 246, y: 210, w: 140, h: 110, angle: Math.PI, force: 160 },
        { x: 94, y: 210, w: 140, h: 110, angle: -Math.PI / 2, force: 155 },
      ],
      blocks: [{ x: 222, y: 332, w: 36, h: 36 }],
      coins: [{ x: 315, y: 430 }, { x: 315, y: 265 }, { x: 165, y: 265 }],
      palms: [{ x: 42, y: 340, s: 0.8 }, { x: 438, y: 340, s: 0.8 }],
    },
    {
      name: 'Jembatan Baling',
      goal: 'Seberangi jembatan laguna sementara palang geser menjaga pintu masuk utara.',
      act: 4, par: 3,
      tee: { x: 240, y: 552 },
      cup: { x: 240, y: 142 },
      fairways: [
        rectPoly(95, 420, 290, 180),
        rectPoly(192, 235, 96, 185),
        rectPoly(95, 82, 290, 153),
      ],
      walls: [
        ...polyWalls([[192, 420], [95, 420], [95, 600], [385, 600], [385, 420], [288, 420]], false),
        ...polyWalls([[192, 235], [95, 235], [95, 82], [385, 82], [385, 235], [288, 235]], false),
      ],
      movers: [
        { type: 'slide', x1: 170, y1: 210, x2: 310, y2: 210, w: 68, h: 16, speed: 1.95, phase: 0 },
      ],
      coins: [{ x: 240, y: 470 }, { x: 240, y: 330 }, { x: 240, y: 185 }],
      palms: [{ x: 64, y: 330, s: 0.88 }, { x: 416, y: 330, s: 0.88 }],
    },
    {
      name: 'Arena Pelampung Emas',
      goal: 'Bumper segitiga dan boost pad di samping menciptakan jalur trik menuju lubang.',
      act: 4, par: 3,
      tee: { x: 240, y: 558 },
      cup: { x: 240, y: 140 },
      fairways: [rectPoly(80, 80, 320, 526)],
      walls: rectWalls(80, 80, 320, 526),
      boosts: [
        { x: 100, y: 315, w: 46, h: 105, angle: -Math.PI / 2, force: 840 },
        { x: 334, y: 315, w: 46, h: 105, angle: -Math.PI / 2, force: 840 },
      ],
      bumpers: [
        { x: 240, y: 415, r: 22, bounce: 1.26 },
        { x: 195, y: 315, r: 19, bounce: 1.24 },
        { x: 285, y: 315, r: 19, bounce: 1.24 },
        { x: 240, y: 235, r: 18, bounce: 1.24 },
      ],
      coins: [{ x: 123, y: 365 }, { x: 357, y: 365 }, { x: 240, y: 185 }],
      palms: [{ x: 42, y: 520, s: 0.8 }, { x: 438, y: 140, s: 0.8 }],
    },
    {
      name: 'Laguna Berpasir',
      goal: 'Navigasi antara kolam kembar dan bunker pasir di sekitar bendera utara.',
      act: 4, par: 3,
      tee: { x: 150, y: 548 },
      cup: { x: 330, y: 145 },
      fairways: [rectPoly(80, 82, 320, 522)],
      walls: rectWalls(80, 82, 320, 522),
      waters: [
        { x: 94, y: 295, w: 106, h: 78 },
        { x: 280, y: 395, w: 106, h: 78 },
      ],
      sands: [
        { x: 240, y: 205, rx: 48, ry: 34 },
      ],
      coins: [{ x: 235, y: 460 }, { x: 240, y: 345 }, { x: 330, y: 235 }],
      palms: [{ x: 42, y: 190, s: 0.8 }, { x: 438, y: 530, s: 0.8 }],
    },
    {
      name: 'Pipa Ketapel',
      goal: 'Keluar dari pipa warp langsung menuju jalur boost pad yang mengarah ke lubang!',
      act: 4, par: 3,
      tee: { x: 155, y: 545 },
      cup: { x: 330, y: 145 },
      fairways: [
        rectPoly(80, 410, 320, 190),
        rectPoly(80, 82, 320, 215),
      ],
      walls: [
        ...rectWalls(80, 410, 320, 190),
        ...rectWalls(80, 82, 320, 215),
      ],
      warps: [
        { ax: 325, ay: 465, bx: 135, by: 235, r: 17, color: '#29b6f6', exitAngle: -Math.PI / 2 },
      ],
      boosts: [
        { x: 112, y: 118, w: 48, h: 76, angle: -Math.PI / 2, force: 780 },
        { x: 175, y: 120, w: 96, h: 48, angle: 0, force: 780 },
      ],
      bumpers: [{ x: 240, y: 505, r: 18, bounce: 1.22 }],
      coins: [{ x: 245, y: 555 }, { x: 135, y: 155 }, { x: 235, y: 145 }],
      palms: [{ x: 42, y: 350, s: 0.85 }, { x: 438, y: 350, s: 0.85 }],
    },
    {
      name: 'Kincir Ganda Tropis',
      goal: 'Atur irama melewati dua kincir angin sejajar yang berputar berlawanan arah.',
      act: 4, par: 4,
      tee: { x: 240, y: 560 },
      cup: { x: 240, y: 136 },
      fairways: [rectPoly(80, 78, 320, 530)],
      walls: rectWalls(80, 78, 320, 530),
      movers: [
        { type: 'windmill', x: 240, y: 420, len: 64, halfW: 7, speed: 1.45, phase: 0 },
        { type: 'windmill', x: 240, y: 255, len: 64, halfW: 7, speed: -1.45, phase: 0.8 },
      ],
      sands: [
        { x: 130, y: 338, rx: 34, ry: 44 },
        { x: 350, y: 338, rx: 34, ry: 44 },
      ],
      coins: [{ x: 240, y: 495 }, { x: 240, y: 338 }, { x: 240, y: 185 }],
      palms: [{ x: 42, y: 220, s: 0.8 }, { x: 438, y: 460, s: 0.8 }],
    },
    {
      name: 'Sudut Cermin 45',
      goal: 'Dua sudut miring 45° berlawanan menguji keahlian tembakan pantul jarak jauh.',
      act: 4, par: 3,
      tee: { x: 330, y: 545 },
      cup: { x: 330, y: 150 },
      fairways: [
        [[85, 495], [190, 600], [395, 600], [395, 90], [190, 90], [85, 195]],
      ],
      walls: polyWalls([[85, 495], [190, 600], [395, 600], [395, 90], [190, 90], [85, 195]], true),
      blocks: [{ x: 210, y: 318, w: 185, h: 42 }],
      boosts: [{ x: 118, y: 280, w: 48, h: 110, angle: -Math.PI / 2, force: 820 }],
      coins: [{ x: 142, y: 455 }, { x: 142, y: 335 }, { x: 235, y: 150 }],
      palms: [{ x: 52, y: 115, s: 0.8 }, { x: 52, y: 575, s: 0.8 }],
    },
    {
      name: 'Gugus Pusaran Raja',
      goal: 'UJIAN BABAK 4: Taklukkan tiga pulau berwarp, kincir, dan bunker di Gugus Pusaran Raja!',
      act: 4, boss: true, par: 4,
      tee: { x: 148, y: 552 },
      cup: { x: 332, y: 138 },
      fairways: [
        rectPoly(80, 425, 320, 178),
        rectPoly(80, 82, 320, 225),
      ],
      walls: [
        ...rectWalls(80, 425, 320, 178),
        ...rectWalls(80, 82, 320, 225),
      ],
      bumpers: [
        { x: 240, y: 510, r: 18, bounce: 1.24 },
      ],
      warps: [
        { ax: 336, ay: 472, bx: 138, by: 252, r: 16, color: '#29b6f6', exitAngle: -Math.PI / 4 },
      ],
      movers: [
        { type: 'windmill', x: 238, y: 190, len: 52, halfW: 7, speed: 1.55, phase: 0.3 },
      ],
      sands: [{ x: 145, y: 132, rx: 40, ry: 24 }],
      coins: [{ x: 255, y: 560 }, { x: 336, y: 530 }, { x: 238, y: 120 }],
      palms: [{ x: 44, y: 365, s: 0.85 }, { x: 436, y: 365, s: 0.85 }],
    },

    // ================= BABAK 5 (Lv 41–50): KEJUARAAN AGUNG TROPIS =================
    {
      name: 'Teras Surya',
      goal: 'Masuki Kejuaraan Agung: seberangi dua boost pad berlawanan arah dengan kontrol presisi.',
      act: 5, par: 3,
      tee: { x: 150, y: 552 },
      cup: { x: 330, y: 140 },
      fairways: [rectPoly(80, 80, 320, 526)],
      walls: rectWalls(80, 80, 320, 526),
      blocks: [
        { x: 80, y: 385, w: 170, h: 28 },
        { x: 230, y: 245, w: 170, h: 28 },
      ],
      boosts: [
        { x: 295, y: 330, w: 54, h: 95, angle: -Math.PI / 2, force: 820 },
        { x: 125, y: 185, w: 54, h: 95, angle: -Math.PI / 2, force: 820 },
      ],
      coins: [{ x: 322, y: 400 }, { x: 152, y: 255 }, { x: 240, y: 140 }],
      palms: [{ x: 42, y: 140, s: 0.8 }, { x: 438, y: 540, s: 0.8 }],
    },
    {
      name: 'Tanjung Gelombang',
      goal: 'Lewati jembatan sempit yang dijaga lereng miring di pulau pendaratan utara.',
      act: 5, par: 3,
      tee: { x: 240, y: 550 },
      cup: { x: 325, y: 142 },
      fairways: [
        rectPoly(95, 425, 290, 175),
        rectPoly(198, 250, 84, 175),
        rectPoly(95, 82, 290, 168),
      ],
      walls: [
        ...polyWalls([[198, 425], [95, 425], [95, 600], [385, 600], [385, 425], [282, 425]], false),
        ...polyWalls([[198, 250], [95, 250], [95, 82], [385, 82], [385, 250], [282, 250]], false),
      ],
      slopes: [
        { x: 115, y: 115, w: 135, h: 110, angle: 0, force: 165 },
      ],
      sands: [{ x: 335, y: 215, rx: 36, ry: 22 }],
      coins: [{ x: 240, y: 470 }, { x: 240, y: 335 }, { x: 240, y: 142 }],
      palms: [{ x: 64, y: 338, s: 0.88 }, { x: 416, y: 338, s: 0.88 }],
    },
    {
      name: 'Istana Bumper',
      goal: 'Tujuh bumper berbaris berlian menanti tembakan pantul penuh gaya!',
      act: 5, par: 3,
      tee: { x: 240, y: 558 },
      cup: { x: 240, y: 138 },
      fairways: [rectPoly(80, 80, 320, 526)],
      walls: rectWalls(80, 80, 320, 526),
      bumpers: [
        { x: 240, y: 455, r: 19, bounce: 1.25 },
        { x: 155, y: 385, r: 19, bounce: 1.25 },
        { x: 325, y: 385, r: 19, bounce: 1.25 },
        { x: 240, y: 325, r: 22, bounce: 1.28 },
        { x: 155, y: 255, r: 19, bounce: 1.25 },
        { x: 325, y: 255, r: 19, bounce: 1.25 },
        { x: 240, y: 200, r: 15, bounce: 1.22 },
      ],
      coins: [{ x: 120, y: 460 }, { x: 360, y: 320 }, { x: 120, y: 200 }],
      palms: [{ x: 42, y: 290, s: 0.8 }, { x: 438, y: 290, s: 0.8 }],
    },
    {
      name: 'Kanal Tiga Gerbang',
      goal: 'Tembus saluran air diapit kolam dan dua gerbang geser menuju bendera emas.',
      act: 5, par: 4,
      tee: { x: 240, y: 558 },
      cup: { x: 240, y: 138 },
      fairways: [rectPoly(80, 80, 320, 526)],
      walls: rectWalls(80, 80, 320, 526),
      waters: [
        { x: 92, y: 300, w: 80, h: 120 },
        { x: 308, y: 300, w: 80, h: 120 },
      ],
      movers: [
        { type: 'slide', x1: 165, y1: 455, x2: 315, y2: 455, w: 72, h: 16, speed: 1.9, phase: 0 },
        { type: 'slide', x1: 165, y1: 235, x2: 315, y2: 235, w: 72, h: 16, speed: 1.9, phase: Math.PI },
      ],
      boosts: [{ x: 215, y: 315, w: 50, h: 90, angle: -Math.PI / 2, force: 780 }],
      coins: [{ x: 240, y: 495 }, { x: 240, y: 360 }, { x: 240, y: 185 }],
      palms: [{ x: 42, y: 150, s: 0.8 }, { x: 438, y: 540, s: 0.8 }],
    },
    {
      name: 'Kepulauan Warp Kembar',
      goal: 'Dua rute warp kiri-kanan ke pulau utara; pilih jalur terbaik melewati kincir.',
      act: 5, par: 3,
      tee: { x: 240, y: 550 },
      cup: { x: 240, y: 136 },
      fairways: [
        rectPoly(80, 405, 320, 195),
        rectPoly(80, 80, 320, 220),
      ],
      walls: [
        ...rectWalls(80, 405, 320, 195),
        ...rectWalls(80, 80, 320, 220),
      ],
      warps: [
        { ax: 145, ay: 455, bx: 145, by: 252, r: 16, color: '#29b6f6', exitAngle: -Math.PI / 4 },
        { ax: 335, ay: 455, bx: 335, by: 252, r: 16, color: '#b066ff', exitAngle: -Math.PI * 0.75 },
      ],
      movers: [
        { type: 'windmill', x: 240, y: 205, len: 50, halfW: 7, speed: 1.6, phase: 0 },
      ],
      sands: [{ x: 240, y: 475, rx: 46, ry: 28 }],
      coins: [{ x: 145, y: 515 }, { x: 335, y: 515 }, { x: 240, y: 168 }],
      palms: [{ x: 44, y: 350, s: 0.85 }, { x: 436, y: 350, s: 0.85 }],
    },
    {
      name: 'Benteng Pasir Emas',
      goal: 'Empat bunker pasir mengapit jalur cepat tengah; jaga pukulan tetap di rumput hijau.',
      act: 5, par: 3,
      tee: { x: 240, y: 558 },
      cup: { x: 240, y: 138 },
      fairways: [rectPoly(80, 80, 320, 526)],
      walls: rectWalls(80, 80, 320, 526),
      sands: [
        { x: 142, y: 440, rx: 48, ry: 52 },
        { x: 338, y: 440, rx: 48, ry: 52 },
        { x: 142, y: 245, rx: 48, ry: 52 },
        { x: 338, y: 245, rx: 48, ry: 52 },
      ],
      blocks: [
        { x: 222, y: 340, w: 36, h: 36 },
      ],
      boosts: [{ x: 218, y: 410, w: 44, h: 72, angle: -Math.PI / 2, force: 760 }],
      coins: [{ x: 240, y: 455 }, { x: 185, y: 358 }, { x: 240, y: 220 }],
      palms: [{ x: 42, y: 345, s: 0.8 }, { x: 438, y: 345, s: 0.8 }],
    },
    {
      name: 'Pantulan Cakrawala',
      goal: 'Bentuk huruf U dengan dua dinding 45° atas mengantar tembakan pantul epik!',
      act: 5, par: 3,
      tee: { x: 148, y: 545 },
      cup: { x: 332, y: 545 },
      fairways: [
        [[80, 600], [400, 600], [400, 195], [295, 90], [185, 90], [80, 195]],
      ],
      walls: polyWalls([[80, 600], [400, 600], [400, 195], [295, 90], [185, 90], [80, 195]], true),
      blocks: [{ x: 215, y: 255, w: 50, h: 345 }],
      boosts: [{ x: 122, y: 325, w: 48, h: 96, angle: -Math.PI / 2, force: 820 }],
      bumpers: [{ x: 240, y: 175, r: 17, bounce: 1.24 }],
      coins: [{ x: 148, y: 375 }, { x: 240, y: 128 }, { x: 332, y: 375 }],
      palms: [{ x: 46, y: 112, s: 0.8 }, { x: 434, y: 112, s: 0.8 }],
    },
    {
      name: 'Arus Kincir Barat',
      goal: 'Padukan lereng samping, kincir angin, dan kolam tengah dalam satu rangkaian mulus.',
      act: 5, par: 4,
      tee: { x: 240, y: 560 },
      cup: { x: 240, y: 136 },
      fairways: [rectPoly(80, 78, 320, 530)],
      walls: rectWalls(80, 78, 320, 530),
      waters: [{ x: 196, y: 315, w: 88, h: 110 }],
      slopes: [
        { x: 92, y: 315, w: 94, h: 110, angle: -Math.PI / 2, force: 165 },
        { x: 294, y: 315, w: 94, h: 110, angle: -Math.PI / 2, force: 165 },
      ],
      movers: [
        { type: 'windmill', x: 240, y: 215, len: 54, halfW: 7, speed: 1.55, phase: 0.6 },
      ],
      coins: [{ x: 138, y: 370 }, { x: 342, y: 370 }, { x: 240, y: 172 }],
      palms: [{ x: 42, y: 495, s: 0.8 }, { x: 438, y: 185, s: 0.8 }],
    },
    {
      name: 'Gerbang Final Tropis',
      goal: 'Ujian pra-final: jembatan laut, pipa warp, boost pad, dan gerbang geser beruntun.',
      act: 5, par: 4,
      tee: { x: 145, y: 545 },
      cup: { x: 145, y: 138 },
      fairways: [
        rectPoly(78, 430, 162, 170),
        rectPoly(240, 470, 44, 72),
        rectPoly(284, 375, 120, 210),
        rectPoly(80, 80, 320, 210),
      ],
      walls: [
        ...polyWalls([[240, 470], [240, 430], [78, 430], [78, 600], [240, 600], [240, 542]], false),
        ...polyWalls([[284, 470], [284, 375], [404, 375], [404, 585], [284, 585], [284, 542]], false),
        ...rectWalls(80, 80, 320, 210),
      ],
      warps: [
        { ax: 344, ay: 420, bx: 344, by: 235, r: 16, color: '#29b6f6', exitAngle: Math.PI },
      ],
      boosts: [{ x: 220, y: 212, w: 80, h: 46, angle: Math.PI, force: 780 }],
      movers: [
        { type: 'slide', x1: 145, y1: 185, x2: 265, y2: 185, w: 56, h: 16, speed: 1.9, phase: 0 },
      ],
      coins: [{ x: 262, y: 506 }, { x: 260, y: 235 }, { x: 145, y: 215 }],
      palms: [{ x: 145, y: 350, s: 0.9 }, { x: 438, y: 300, s: 0.78 }],
    },
    {
      name: 'Tahta Mahkota Samudra',
      goal: 'BOSS AKHIR BABAK 5: Gabungkan seluruh teknik tropis dan raih gelar Juara Golf Mini 50 Lubang!',
      act: 5, boss: true, par: 4,
      tee: { x: 240, y: 565 },
      cup: { x: 148, y: 132 },
      fairways: [
        rectPoly(80, 405, 320, 200),
        [[80, 305], [298, 305], [400, 203], [400, 180], [298, 78], [80, 78]],
      ],
      walls: [
        ...rectWalls(80, 405, 320, 200),
        ...polyWalls([[80, 305], [298, 305], [400, 203], [400, 180], [298, 78], [80, 78]], true),
      ],
      blocks: [{ x: 80, y: 178, w: 196, h: 24 }],
      sands: [{ x: 240, y: 500, rx: 42, ry: 22 }],
      bumpers: [
        { x: 150, y: 472, r: 16, bounce: 1.24 },
        { x: 294, y: 474, r: 16, bounce: 1.24 },
      ],
      warps: [
        { ax: 342, ay: 436, bx: 134, by: 252, r: 16, color: '#29b6f6', exitAngle: 0 },
      ],
      boosts: [{ x: 178, y: 228, w: 94, h: 48, angle: 0, force: 840 }],
      movers: [
        { type: 'slide', x1: 248, y1: 102, x2: 248, y2: 154, w: 16, h: 36, speed: 1.7, phase: 0 },
      ],
      coins: [{ x: 318, y: 522 }, { x: 225, y: 252 }, { x: 210, y: 132 }],
      palms: [{ x: 44, y: 352, s: 0.85 }, { x: 436, y: 352, s: 0.85 }],
    },
  ];

  /* ---------- Mount Shell ---------- */
  const shell = Supis.mount({
    id: 'golf-mini',
    hud: [
      { id: 'level', label: 'Lubang', value: '1/' + LEVELS.length },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'strokes', label: 'Pukulan', value: '0/5' },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Golf Mini',
      text: 'Tarik mundur untuk membidik, picu Trik Pantul & Bola Menyala 3/3 Koin, jaga Rentetan Birdie, dan taklukkan 50 lubang tropis!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Pro' },
        ],
      },
    ],
    campaign: LEVELS,
    onStart: startRound,
    onReady: onReady,
    onPause: onPause,
    onResume: onResume,
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Golf Mini');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  /* ---------- State Permainan ---------- */
  let levelIdx = 0;
  let diffKey = 'normal';
  let diff = DIFFICULTIES.normal;
  let level = LEVELS[0];
  let maxStrokes = 5;
  let strokes = 0;
  let score = 0;
  let coins = [];
  let coinsCollected = 0;
  let bumperPulse = [];

  // Mekanik seru: Rentetan Birdie, Koin Penuh (Bola Menyala), & Trik Pantul (Bank-Shot / Bumper)
  let birdieStreak = 0;
  let coinFever = false;
  let shotWallBounces = 0;
  let shotBumperHits = 0;
  let trickBonusAccum = 0;

  // Phase: 'aim' | 'rolling' | 'sinking' | 'splash' | 'done'
  let phase = 'aim';
  let simTime = 0;
  let animTime = 0;
  let shotTime = 0;
  let stillFrames = 0;
  let sinkTimer = 0;
  let splashTimer = 0;
  let sinkFrom = { x: 0, y: 0 };
  let lipOutCooldown = 0;
  let warpCooldown = 0;
  let sandSoundCd = 0;
  let boostSoundCd = 0;
  let wallSoundCd = 0;
  let inSand = false;
  let inBoost = false;
  let hasPuttedOnce = false;

  const ball = { x: 240, y: 545, vx: 0, vy: 0, spin: 0 };
  let lastSafe = { x: 240, y: 545 };
  let trail = [];
  let particles = [];
  let floaters = [];
  let banner = null;

  // Kontrol bidik (slingshot pointer + keyboard)
  let dragging = false;
  let dragPointerId = null;
  let dragStart = { x: 0, y: 0 };
  let dragCur = { x: 0, y: 0 };
  let kbAimActive = false;
  let aimAngle = -Math.PI / 2;
  let aimPower = 0.55;

  function activeSkin() {
    return (skins && skins.data && skins.data('golf-mini')) || {
      id: 'putih',
      accent: '#ffffff',
      particleColors: ['#ffffff', '#c8f0ff'],
      drawTrail() {},
      drawBall(c, x, y, r) {
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fillStyle = '#ffffff';
        c.fill();
      },
      drawParticle(c, p) {
        c.beginPath();
        c.arc(p.x, p.y, p.size, 0, TAU);
        c.fillStyle = p.color;
        c.fill();
      },
    };
  }

  function isBallBlazing() {
    return coinFever || birdieStreak >= 2;
  }

  function updateHud() {
    shell.setHud('level', (levelIdx + 1) + '/' + LEVELS.length);
    shell.setHud('score', score);
    shell.setHud('strokes', strokes + '/' + maxStrokes);
  }

  function loadHole(idx, dKey) {
    levelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    diffKey = DIFFICULTIES[dKey] ? dKey : 'normal';
    diff = DIFFICULTIES[diffKey];
    level = LEVELS[levelIdx];
    maxStrokes = level.par + diff.extraStrokes;
    strokes = 0;
    score = 0;
    coinsCollected = 0;
    coinFever = false;
    shotWallBounces = 0;
    shotBumperHits = 0;
    trickBonusAccum = 0;
    coins = (level.coins || []).map((c) => ({ x: c.x, y: c.y, taken: false, pop: 0 }));
    bumperPulse = (level.bumpers || []).map(() => 0);

    ball.x = level.tee.x;
    ball.y = level.tee.y;
    ball.vx = 0;
    ball.vy = 0;
    ball.spin = 0;
    lastSafe = { x: level.tee.x, y: level.tee.y };

    phase = 'aim';
    simTime = 0;
    shotTime = 0;
    stillFrames = 0;
    sinkTimer = 0;
    splashTimer = 0;
    lipOutCooldown = 0;
    warpCooldown = 0;
    sandSoundCd = 0;
    boostSoundCd = 0;
    wallSoundCd = 0;
    inSand = false;
    inBoost = false;
    hasPuttedOnce = false;
    dragging = false;
    dragPointerId = null;
    kbAimActive = false;
    aimAngle = Math.atan2(level.cup.y - level.tee.y, level.cup.x - level.tee.x);
    aimPower = 0.55;

    trail = [];
    particles = [];
    floaters = [];
    banner = null;
    updateHud();
  }

  /** Lubang yang ditinggal setelah memukul memutus Rentetan Birdie, supaya Restart tidak menyelamatkannya. */
  function leaveHole() {
    if (phase !== 'done' && strokes > 0) birdieStreak = 0;
  }

  function onReady() {
    leaveHole();
    loadHole((shell.level || 1) - 1, (shell.options && shell.options.diff) || 'normal');
  }

  function startRound({ options, level: lv, reason }) {
    leaveHole();
    if (reason === 'battle') birdieStreak = 0; // kedua pemain mulai dari nol
    loadHole((lv || 1) - 1, (options && options.diff) || 'normal');
  }

  function onPause() {
    dragging = false;
    dragPointerId = null;
  }

  function onResume() {
    dragging = false;
    dragPointerId = null;
  }

  /* ---------- Partikel & Teks Mengambang ---------- */
  function spawnParticles(x, y, count, colors, opts) {
    const o = opts || {};
    const speedMin = o.speedMin || 35;
    const speedMax = o.speedMax || 140;
    const sizeMin = o.sizeMin || 2.2;
    const sizeMax = o.sizeMax || 5.2;
    const lifeMin = o.lifeMin || 0.35;
    const lifeMax = o.lifeMax || 0.78;
    const kind = o.kind || 'dot';
    for (let i = 0; i < count; i++) {
      const a = o.angle !== undefined ? o.angle + (Math.random() - 0.5) * (o.spread || 1.2) : Math.random() * TAU;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      const maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color: colors[i % colors.length],
        life: maxLife,
        maxLife,
        alpha: 1,
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 9,
        kind,
        gravity: o.gravity || 0,
      });
    }
  }

  function spawnFloater(x, y, text, color) {
    floaters.push({
      x: Math.max(70, Math.min(W - 70, x)),
      y: Math.max(60, Math.min(H - 60, y)),
      text,
      color: color || '#ffe878',
      life: 1.15,
      maxLife: 1.15,
    });
  }

  function showBanner(text, sub, color) {
    banner = { text, sub: sub || '', color: color || '#ffe57a', life: 1.4, maxLife: 1.4 };
  }

  /* ---------- Geometri & Deteksi Medan ---------- */
  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1];
      const xj = pts[j][0], yj = pts[j][1];
      const intersect = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function pointNearPoly(px, py, pts, margin) {
    if (pointInPoly(px, py, pts)) return true;
    const m2 = margin * margin;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const d2 = distToSegSq(px, py, a[0], a[1], b[0], b[1]);
      if (d2 <= m2) return true;
    }
    return false;
  }

  function distToSegSq(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-8) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    const cx = x1 + dx * t;
    const cy = y1 + dy * t;
    return (px - cx) * (px - cx) + (py - cy) * (py - cy);
  }

  function isOnFairway(px, py) {
    for (const poly of level.fairways) {
      if (pointNearPoly(px, py, poly, 3.5)) return true;
    }
    return false;
  }

  function isInWater(px, py) {
    if (!isOnFairway(px, py)) return true;
    const waters = level.waters;
    if (!waters) return false;
    for (const wt of waters) {
      if (wt.rx !== undefined) {
        const nx = (px - wt.x) / wt.rx;
        const ny = (py - wt.y) / wt.ry;
        if (nx * nx + ny * ny <= 1) return true;
      } else if (px >= wt.x && px <= wt.x + wt.w && py >= wt.y && py <= wt.y + wt.h) {
        return true;
      }
    }
    return false;
  }

  function isInSand(px, py) {
    const sands = level.sands;
    if (!sands) return false;
    for (const s of sands) {
      const nx = (px - s.x) / s.rx;
      const ny = (py - s.y) / s.ry;
      if (nx * nx + ny * ny <= 1) return true;
    }
    return false;
  }

  function getMoverState(m, t) {
    if (m.type === 'slide') {
      const s = Math.sin(t * m.speed + (m.phase || 0));
      const c = Math.cos(t * m.speed + (m.phase || 0));
      const u = 0.5 + 0.5 * s;
      const du = 0.5 * m.speed * c;
      const cx = m.x1 + (m.x2 - m.x1) * u;
      const cy = m.y1 + (m.y2 - m.y1) * u;
      return {
        cx,
        cy,
        x: cx - m.w / 2,
        y: cy - m.h / 2,
        w: m.w,
        h: m.h,
        vx: (m.x2 - m.x1) * du,
        vy: (m.y2 - m.y1) * du,
      };
    }
    const a = t * m.speed + (m.phase || 0);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    return {
      a,
      x1: m.x - ca * m.len,
      y1: m.y - sa * m.len,
      x2: m.x + ca * m.len,
      y2: m.y + sa * m.len,
      ca,
      sa,
    };
  }

  /* ---------- Resolusi Tumbukan Lingkaran ---------- */
  function collideSegment(obj, x1, y1, x2, y2, padR, bounce, extraVx, extraVy) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    let t = 0;
    if (len2 > 1e-8) {
      t = Math.max(0, Math.min(1, ((obj.x - x1) * dx + (obj.y - y1) * dy) / len2));
    }
    const cx = x1 + dx * t;
    const cy = y1 + dy * t;
    let nx = obj.x - cx;
    let ny = obj.y - cy;
    const dist = Math.hypot(nx, ny);
    if (dist >= padR) return null;

    if (dist < 1e-5) {
      const len = Math.sqrt(len2) || 1;
      nx = -dy / len;
      ny = dx / len;
    } else {
      nx /= dist;
      ny /= dist;
    }

    const overlap = padR - dist;
    obj.x += nx * overlap;
    obj.y += ny * overlap;

    const rvx = obj.vx - (extraVx || 0);
    const rvy = obj.vy - (extraVy || 0);
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      obj.vx -= (1 + bounce) * vn * nx;
      obj.vy -= (1 + bounce) * vn * ny;
      return { x: cx, y: cy, nx, ny, impact: -vn };
    }
    return null;
  }

  function collideBox(obj, rx, ry, rw, rh, rad, bounce, extraVx, extraVy) {
    const cx = Math.max(rx, Math.min(rx + rw, obj.x));
    const cy = Math.max(ry, Math.min(ry + rh, obj.y));
    let nx = obj.x - cx;
    let ny = obj.y - cy;
    const dist = Math.hypot(nx, ny);
    if (dist >= rad) return null;

    let overlap = rad - dist;
    if (dist < 1e-5) {
      const dl = obj.x - rx;
      const dr = rx + rw - obj.x;
      const dt = obj.y - ry;
      const db = ry + rh - obj.y;
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) { nx = -1; ny = 0; overlap = dl + rad; }
      else if (m === dr) { nx = 1; ny = 0; overlap = dr + rad; }
      else if (m === dt) { nx = 0; ny = -1; overlap = dt + rad; }
      else { nx = 0; ny = 1; overlap = db + rad; }
    } else {
      nx /= dist;
      ny /= dist;
    }

    obj.x += nx * overlap;
    obj.y += ny * overlap;

    const rvx = obj.vx - (extraVx || 0);
    const rvy = obj.vy - (extraVy || 0);
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      obj.vx -= (1 + bounce) * vn * nx;
      obj.vy -= (1 + bounce) * vn * ny;
      return { x: cx, y: cy, nx, ny, impact: -vn };
    }
    return null;
  }

  function collideCircle(obj, cx, cy, cr, rad, bounce) {
    const nx0 = obj.x - cx;
    const ny0 = obj.y - cy;
    const dist = Math.hypot(nx0, ny0);
    const minDist = cr + rad;
    if (dist >= minDist) return null;

    const nx = dist > 1e-5 ? nx0 / dist : 0;
    const ny = dist > 1e-5 ? ny0 / dist : -1;
    obj.x += nx * (minDist - dist);
    obj.y += ny * (minDist - dist);

    const vn = obj.vx * nx + obj.vy * ny;
    if (vn < 0) {
      obj.vx -= (1 + bounce) * vn * nx;
      obj.vy -= (1 + bounce) * vn * ny;
      const sp = Math.hypot(obj.vx, obj.vy);
      if (bounce > 1.05 && sp < 170) {
        obj.vx = nx * 170;
        obj.vy = ny * 170;
      }
      return { x: cx + nx * cr, y: cy + ny * cr, nx, ny, impact: -vn };
    }
    return null;
  }

  /* ---------- Pratinjau Garis Bidik (1 Pantulan Dinding) ---------- */
  function computeAimPreview(angle, power) {
    const totalLen = Math.max(26, power * diff.previewLen);
    const step = 3.2;
    const ghost = {
      x: ball.x,
      y: ball.y,
      vx: Math.cos(angle) * 400,
      vy: Math.sin(angle) * 400,
    };
    const pts1 = [{ x: ghost.x, y: ghost.y }];
    const pts2 = [];
    let bounced = false;
    let bouncePt = null;
    let travelled = 0;
    let afterBounce = 0;

    for (let i = 0; i < 160; i++) {
      const sp = Math.hypot(ghost.vx, ghost.vy) || 1;
      ghost.x += (ghost.vx / sp) * step;
      ghost.y += (ghost.vy / sp) * step;
      travelled += step;
      if (bounced) afterBounce += step;

      let hit = null;
      for (const w of level.walls) {
        const h = collideSegment(ghost, w.x1, w.y1, w.x2, w.y2, BALL_R + WALL_HALF, 0.92);
        if (h) hit = h;
      }
      if (level.blocks) {
        for (const b of level.blocks) {
          const h = collideBox(ghost, b.x, b.y, b.w, b.h, BALL_R, 0.92);
          if (h) hit = h;
        }
      }
      if (level.bumpers) {
        for (const bp of level.bumpers) {
          const h = collideCircle(ghost, bp.x, bp.y, bp.r, BALL_R, bp.bounce || 1.2);
          if (h) hit = h;
        }
      }

      if (hit) {
        if (!bounced) {
          bounced = true;
          bouncePt = { x: ghost.x, y: ghost.y };
          pts1.push(bouncePt);
          pts2.push(bouncePt);
        } else {
          pts2.push({ x: ghost.x, y: ghost.y });
          break;
        }
      } else if (!bounced) {
        if (i % 3 === 0) pts1.push({ x: ghost.x, y: ghost.y });
      } else {
        if (i % 3 === 0) pts2.push({ x: ghost.x, y: ghost.y });
      }

      if (!bounced && travelled >= totalLen) {
        pts1.push({ x: ghost.x, y: ghost.y });
        break;
      }
      if (bounced && (afterBounce >= Math.min(diff.bounceLen, totalLen * 0.65) || travelled >= totalLen + diff.bounceLen * 0.45)) {
        pts2.push({ x: ghost.x, y: ghost.y });
        break;
      }
    }

    return { pts1, pts2, bouncePt };
  }

  /* ---------- Eksekusi Pukulan ---------- */
  function fireShot(angle, power) {
    if (shell.state !== 'playing' || phase !== 'aim') return false;
    const p = Math.max(0.06, Math.min(1, power));
    const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * p;

    lastSafe = { x: ball.x, y: ball.y };
    ball.vx = Math.cos(angle) * speed;
    ball.vy = Math.sin(angle) * speed;
    strokes += 1;
    shotWallBounces = 0;
    shotBumperHits = 0;
    phase = 'rolling';
    shotTime = 0;
    stillFrames = 0;
    hasPuttedOnce = true;
    dragging = false;
    dragPointerId = null;
    kbAimActive = false;
    trail = [{ x: ball.x, y: ball.y }];
    updateHud();

    sound.play('golf-putt', 0.9 + p * 0.28);
    if (sound.buzz) sound.buzz(14);

    const sk = activeSkin();
    const burstCount = isBallBlazing() ? 14 : sk.id === 'putih' ? 6 : 12;
    const cols = isBallBlazing() ? ['#ffe866', '#ff8533', '#ffffff'] : sk.particleColors;
    spawnParticles(ball.x, ball.y, burstCount, cols, {
      angle: angle + Math.PI,
      spread: 0.9,
      speedMin: 40,
      speedMax: 120 + p * 80,
      kind: isBallBlazing() ? 'star' : sk.id === 'emas' ? 'confetti' : sk.id === 'pantai' ? 'water' : 'skin',
    });
    return true;
  }

  /* ---------- Penyelesaian Lubang (Menang / Kalah) ---------- */
  function finishWin() {
    phase = 'done';
    const par = level.par;
    let callout = 'MASUK!';
    let calloutBonus = 40;
    if (strokes === 1) { callout = 'HOLE IN ONE!'; calloutBonus = 950; }
    else if (strokes <= par - 2) { callout = 'EAGLE!'; calloutBonus = 700; }
    else if (strokes === par - 1) { callout = 'BIRDIE!'; calloutBonus = 420; }
    else if (strokes === par) { callout = 'PAR!'; calloutBonus = 200; }
    else if (strokes === par + 1) { callout = 'BOGEY'; calloutBonus = 80; }

    // Perbarui Rentetan Birdie / Hot-Streak
    if (strokes <= par - 1) {
      birdieStreak += 1;
    } else if (strokes > par) {
      birdieStreak = 0;
    }

    let stars = 1;
    if (strokes === 1 || strokes <= par || (coinsCollected >= 3 && strokes <= par + 1)) stars = 3;
    else if (strokes <= par + 1) stars = 2;

    const strokeBonus = Math.max(0, maxStrokes - strokes) * 240;
    const coinBonus = coinsCollected * 250 + (coinsCollected === 3 ? 250 : 0);
    const streakBonus = birdieStreak >= 2 ? Math.min(5, birdieStreak) * 200 : 0; // dibatasi, supaya mengulang lubang mudah tidak menaikkan skor tanpa akhir
    const bossBonus = level.boss ? 300 : 0;
    const rawScore = 1100 + levelIdx * 60 + strokeBonus + calloutBonus + coinBonus + trickBonusAccum + streakBonus + bossBonus;
    score = Math.max(0, Math.round(rawScore * diff.scoreMul));
    updateHud();

    const streakNote = birdieStreak >= 2 ? ' · Streak ×' + birdieStreak : '';
    const trickNote = trickBonusAccum > 0 ? ' · Trik Pantul!' : '';
    shell.finish({
      result: 'win',
      title: callout,
      message: level.name + ' selesai dalam ' + strokes + ' pukulan (Par ' + par + ') · ' + coinsCollected + '/3 koin' + trickNote + streakNote + ' · Skor ' + score + '.',
      score,
      stars,
    });
  }

  function finishLose(reason) {
    phase = 'done';
    birdieStreak = 0;
    score = Math.max(0, Math.round(coinsCollected * 120 * diff.scoreMul));
    updateHud();
    shell.finish({
      result: 'lose',
      title: 'Pukulan Habis',
      message: (reason || 'Bola berhenti di luar lubang.') + ' Coba bidik sudut pantulan baru di ' + level.name + '.',
      score,
      stars: 0,
    });
  }

  /* ---------- Update Fisika 60 Hz ---------- */
  function update(dt) {
    simTime += dt;
    animTime += dt;

    if (lipOutCooldown > 0) lipOutCooldown = Math.max(0, lipOutCooldown - dt);
    if (warpCooldown > 0) warpCooldown = Math.max(0, warpCooldown - dt);
    if (sandSoundCd > 0) sandSoundCd = Math.max(0, sandSoundCd - dt);
    if (boostSoundCd > 0) boostSoundCd = Math.max(0, boostSoundCd - dt);
    if (wallSoundCd > 0) wallSoundCd = Math.max(0, wallSoundCd - dt);

    for (let i = 0; i < bumperPulse.length; i++) {
      if (bumperPulse[i] > 0) bumperPulse[i] = Math.max(0, bumperPulse[i] - dt * 4.5);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.alpha = p.life / p.maxLife;
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      f.y -= 28 * dt;
      if (f.life <= 0) floaters.splice(i, 1);
    }
    if (banner) {
      banner.life -= dt;
      if (banner.life <= 0) banner = null;
    }

    if (phase === 'aim' && shell.state === 'playing') {
      const fine = shell.keys.has('ShiftLeft') || shell.keys.has('ShiftRight');
      const turnRate = fine ? 0.85 : 2.25;
      const powRate = fine ? 0.28 : 0.65;
      if (shell.keys.has('ArrowLeft') || shell.keys.has('KeyA')) {
        aimAngle -= turnRate * dt;
        kbAimActive = true;
      }
      if (shell.keys.has('ArrowRight') || shell.keys.has('KeyD')) {
        aimAngle += turnRate * dt;
        kbAimActive = true;
      }
      if (shell.keys.has('ArrowUp') || shell.keys.has('KeyW')) {
        aimPower = Math.min(1, aimPower + powRate * dt);
        kbAimActive = true;
      }
      if (shell.keys.has('ArrowDown') || shell.keys.has('KeyS')) {
        aimPower = Math.max(0.1, aimPower - powRate * dt);
        kbAimActive = true;
      }
      return;
    }

    if (phase === 'sinking') {
      sinkTimer += dt;
      const t = Math.min(1, sinkTimer / 0.55);
      ball.x = sinkFrom.x + (level.cup.x - sinkFrom.x) * t;
      ball.y = sinkFrom.y + (level.cup.y - sinkFrom.y) * t;
      ball.spin += dt * 10;
      if (sinkTimer >= 0.55) {
        finishWin();
      }
      return;
    }

    if (phase === 'splash') {
      splashTimer += dt;
      if (splashTimer >= 0.5) {
        if (strokes >= maxStrokes) {
          finishLose('Bola terjatuh ke air dan batas pukulan habis.');
          return;
        }
        ball.x = lastSafe.x;
        ball.y = lastSafe.y;
        ball.vx = 0;
        ball.vy = 0;
        trail = [];
        phase = 'aim';
        aimAngle = Math.atan2(level.cup.y - ball.y, level.cup.x - ball.x);
      }
      return;
    }

    if (phase !== 'rolling') return;

    shotTime += dt;
    const startX = ball.x;
    const startY = ball.y;
    const speedNow = Math.hypot(ball.vx, ball.vy);
    const substeps = Math.max(8, Math.min(20, Math.ceil((speedNow * dt) / 3)));
    const sdt = dt / substeps;
    const sk = activeSkin();

    let onSlope = false;
    let fellInWater = false;
    let sankInCup = false;

    for (let s = 0; s < substeps; s++) {
      const subT = simTime - dt + sdt * (s + 1);

      // 1. Lereng Miring
      if (level.slopes) {
        for (const sl of level.slopes) {
          if (ball.x >= sl.x && ball.x <= sl.x + sl.w && ball.y >= sl.y && ball.y <= sl.y + sl.h) {
            ball.vx += Math.cos(sl.angle) * sl.force * sdt;
            ball.vy += Math.sin(sl.angle) * sl.force * sdt;
            onSlope = true;
          }
        }
      }

      // 2. Boost Pad
      let stepBoost = false;
      if (level.boosts) {
        for (const bo of level.boosts) {
          if (ball.x >= bo.x && ball.x <= bo.x + bo.w && ball.y >= bo.y && ball.y <= bo.y + bo.h) {
            ball.vx += Math.cos(bo.angle) * bo.force * sdt;
            ball.vy += Math.sin(bo.angle) * bo.force * sdt;
            stepBoost = true;
          }
        }
      }
      if (stepBoost && !inBoost && boostSoundCd <= 0) {
        sound.play('golf-boost');
        boostSoundCd = 0.35;
        spawnParticles(ball.x, ball.y, 10, ['#7eff97', '#4cf2ff', '#ffffff'], { speedMin: 70, speedMax: 180, kind: 'star' });
      }
      inBoost = stepBoost;

      // 3. Gesekan Rumput / Bunker Pasir
      const stepSand = isInSand(ball.x, ball.y);
      if (stepSand && !inSand && sandSoundCd <= 0 && Math.hypot(ball.vx, ball.vy) > 40) {
        sound.play('golf-sand');
        sandSoundCd = 0.35;
      }
      inSand = stepSand;

      const drag = stepSand ? 5.2 : 1.05;
      const decel = stepSand ? 210 : (shotTime > 9 ? 140 : 42);
      const decay = Math.exp(-drag * sdt);
      ball.vx *= decay;
      ball.vy *= decay;

      const sp = Math.hypot(ball.vx, ball.vy);
      if (sp > 1e-4) {
        const nextSp = Math.max(0, sp - decel * sdt);
        const ratio = nextSp / sp;
        ball.vx *= ratio;
        ball.vy *= ratio;
      }

      const cappedSp = Math.hypot(ball.vx, ball.vy);
      if (cappedSp > 920) {
        ball.vx = (ball.vx / cappedSp) * 920;
        ball.vy = (ball.vy / cappedSp) * 920;
      }

      // 4. Integrasi posisi
      ball.x += ball.vx * sdt;
      ball.y += ball.vy * sdt;
      ball.spin += (cappedSp * sdt) / BALL_R;

      // 5. Tumbukan Dinding Luar & Dinding Miring 45°
      for (const w of level.walls) {
        const hit = collideSegment(ball, w.x1, w.y1, w.x2, w.y2, BALL_R + WALL_HALF, 0.86);
        if (hit && hit.impact > 25) {
          shotWallBounces += 1;
          if (hit.impact > 35 && wallSoundCd <= 0) {
            sound.play('golf-wall', 0.88 + Math.min(0.4, hit.impact / 600));
            wallSoundCd = 0.05;
            spawnParticles(hit.x, hit.y, 6, sk.particleColors, {
              angle: Math.atan2(hit.ny, hit.nx),
              spread: 1.3,
              speedMin: 35,
              speedMax: 110,
              kind: sk.id === 'putih' ? 'dot' : 'skin',
            });
          }
        }
      }

      // 6. Tumbukan Balok Penghalang
      if (level.blocks) {
        for (const b of level.blocks) {
          const hit = collideBox(ball, b.x, b.y, b.w, b.h, BALL_R, 0.86);
          if (hit && hit.impact > 25) {
            shotWallBounces += 1;
            if (hit.impact > 35 && wallSoundCd <= 0) {
              sound.play('golf-wall', 0.92 + Math.min(0.35, hit.impact / 600));
              wallSoundCd = 0.05;
            }
          }
        }
      }

      // 7. Tumbukan Bumper Bundar
      if (level.bumpers) {
        for (let bi = 0; bi < level.bumpers.length; bi++) {
          const bp = level.bumpers[bi];
          const hit = collideCircle(ball, bp.x, bp.y, bp.r, BALL_R, bp.bounce || 1.22);
          if (hit) {
            bumperPulse[bi] = 1;
            shotBumperHits += 1;
            if (wallSoundCd <= 0) {
              sound.play('golf-wall', 1.32);
              wallSoundCd = 0.06;
            }
            spawnParticles(hit.x, hit.y, 9, ['#ff6e54', '#ffe57a', '#ffffff'], { speedMin: 60, speedMax: 170, kind: 'star' });
          }
        }
      }

      // 8. Tumbukan Palang Kincir / Gerbang Bergerak
      if (level.movers) {
        for (const m of level.movers) {
          const ms = getMoverState(m, subT);
          if (m.type === 'slide') {
            const hit = collideBox(ball, ms.x, ms.y, ms.w, ms.h, BALL_R, 0.88, ms.vx, ms.vy);
            if (hit) {
              shotWallBounces += 1;
              if (wallSoundCd <= 0) {
                sound.play('golf-wall', 1.12);
                wallSoundCd = 0.06;
              }
            }
          } else {
            const hitHub = collideCircle(ball, m.x, m.y, 11, BALL_R, 0.9);
            const proj = (ball.x - m.x) * ms.ca + (ball.y - m.y) * ms.sa;
            const tangVx = -ms.sa * m.speed * proj;
            const tangVy = ms.ca * m.speed * proj;
            const hitBlade = collideSegment(ball, ms.x1, ms.y1, ms.x2, ms.y2, BALL_R + (m.halfW || 7), 0.88, tangVx, tangVy);
            if (hitHub || hitBlade) {
              shotWallBounces += 1;
              if (wallSoundCd <= 0) {
                sound.play('golf-wall', 1.18);
                wallSoundCd = 0.06;
              }
            }
          }
        }
      }

      // 9. Pipa Warp
      if (level.warps && warpCooldown <= 0) {
        for (const wp of level.warps) {
          const dA = Math.hypot(ball.x - wp.ax, ball.y - wp.ay);
          const dB = Math.hypot(ball.x - wp.bx, ball.y - wp.by);
          if (dA <= wp.r + 2 || dB <= wp.r + 2) {
            const toB = dA <= wp.r + 2;
            const srcX = toB ? wp.ax : wp.bx;
            const srcY = toB ? wp.ay : wp.by;
            const dstX = toB ? wp.bx : wp.ax;
            const dstY = toB ? wp.by : wp.ay;

            spawnParticles(srcX, srcY, 12, [wp.color || '#38d9ff', '#ffffff'], { speedMin: 50, speedMax: 150, kind: 'star' });
            ball.x = dstX;
            ball.y = dstY;
            const curSp = Math.max(195, Math.hypot(ball.vx, ball.vy));
            const outAng = toB && wp.exitAngle !== undefined ? wp.exitAngle : Math.atan2(ball.vy, ball.vx);
            ball.vx = Math.cos(outAng) * curSp;
            ball.vy = Math.sin(outAng) * curSp;
            warpCooldown = 0.48;
            trail = [{ x: ball.x, y: ball.y }];
            sound.play('golf-warp');
            spawnParticles(dstX, dstY, 14, [wp.color || '#38d9ff', '#ffe878', '#ffffff'], { speedMin: 60, speedMax: 170, kind: 'star' });
            break;
          }
        }
      }

      // 10. Koin Lapangan (3 koin per lubang -> 3/3 menyalakan Bola Api!)
      for (const c of coins) {
        if (!c.taken && Math.hypot(ball.x - c.x, ball.y - c.y) <= BALL_R + 12) {
          c.taken = true;
          c.pop = 1;
          coinsCollected += 1;
          const pts = Math.round(250 * diff.scoreMul);
          score += pts;
          updateHud();
          sound.play('golf-coin', 0.95 + coinsCollected * 0.1);
          spawnParticles(c.x, c.y, 12, ['#fff4a3', '#ffd447', '#ff9f24'], { speedMin: 55, speedMax: 150, kind: 'star' });
          spawnFloater(c.x, c.y - 10, '+' + pts, '#ffe878');

          if (coinsCollected === 3 && !coinFever) {
            coinFever = true;
            sound.play('golf-trick', 1.15);
            spawnParticles(ball.x, ball.y, 18, ['#ffe866', '#ff7b29', '#ffffff'], { speedMin: 70, speedMax: 185, kind: 'star' });
            spawnFloater(ball.x, ball.y - 26, 'KOIN PENUH! BOLA MENYALA!', '#ffe866');
          }
        }
      }

      // 11. Cek Lubang (Cup Capture & Lip-out)
      const cdx = level.cup.x - ball.x;
      const cdy = level.cup.y - ball.y;
      const cdist = Math.hypot(cdx, cdy);
      const curSpeed = Math.hypot(ball.vx, ball.vy);

      if (cdist < diff.cupR + 5 && cdist > 0.2 && curSpeed < diff.maxCaptureSpeed * 1.4) {
        const pull = 235 * (1 - cdist / (diff.cupR + 5));
        ball.vx += (cdx / cdist) * pull * sdt;
        ball.vy += (cdy / cdist) * pull * sdt;
      }

      if (cdist <= diff.captureR) {
        if (curSpeed <= diff.maxCaptureSpeed) {
          sankInCup = true;
          break;
        } else if (lipOutCooldown <= 0) {
          const cross = cdx * ball.vy - cdy * ball.vx;
          const deflect = (cross >= 0 ? 1 : -1) * 0.22;
          const ca = Math.cos(deflect);
          const sa = Math.sin(deflect);
          const nvx = (ball.vx * ca - ball.vy * sa) * 0.72;
          const nvy = (ball.vx * sa + ball.vy * ca) * 0.72;
          ball.vx = nvx;
          ball.vy = nvy;
          lipOutCooldown = 0.22;
          sound.play('golf-wall', 1.45);
        }
      }

      // 12. Cek Rintangan Air
      if (isInWater(ball.x, ball.y)) {
        fellInWater = true;
        break;
      }

      if (ball.x < 12 || ball.x > W - 12 || ball.y < 12 || ball.y > H - 12) {
        fellInWater = true;
        break;
      }
    }

    // Rekam jejak & percikan pasir / bola menyala / skin
    const postSpeed = Math.hypot(ball.vx, ball.vy);
    if (postSpeed > 24) {
      trail.push({ x: ball.x, y: ball.y });
      if (trail.length > (isBallBlazing() ? 18 : 14)) trail.shift();
    }
    if (inSand && postSpeed > 55 && Math.random() < 0.45) {
      spawnParticles(ball.x, ball.y, 2, ['#f4d67a', '#e0b958', '#fff0b8'], { speedMin: 18, speedMax: 55, sizeMax: 3.4 });
    } else if (isBallBlazing() && postSpeed > 90 && Math.random() < 0.65) {
      spawnParticles(ball.x, ball.y, 2, ['#ffe866', '#ff8533', '#ffffff'], {
        speedMin: 16,
        speedMax: 65,
        sizeMax: 4.2,
        kind: 'star',
      });
    } else if (sk.id !== 'putih' && postSpeed > 180 && Math.random() < 0.35) {
      spawnParticles(ball.x, ball.y, 1, sk.particleColors, {
        speedMin: 14,
        speedMax: 52,
        sizeMax: 3.8,
        kind: sk.id === 'emas' ? 'confetti' : sk.id === 'pantai' ? 'water' : 'skin',
      });
    }

    // Bola masuk lubang!
    if (sankInCup) {
      phase = 'sinking';
      sinkTimer = 0;
      sinkFrom = { x: ball.x, y: ball.y };
      ball.vx = 0;
      ball.vy = 0;
      sound.play('golf-cup');
      if (sound.buzz) sound.buzz(35);

      // Hitung Trik Pantul (Bank-Shot / Bumper Bonus)
      const totalBounces = shotWallBounces + shotBumperHits;
      let subNote = level.name;
      if (totalBounces >= 1) {
        let trickLabel = 'TRIK PANTUL!';
        let trickPts = 350;
        if (shotBumperHits > 0) {
          trickLabel = 'TRIK BUMPER!';
          trickPts = 450 + Math.min(2, shotWallBounces) * 150;
        } else if (shotWallBounces >= 2) {
          trickLabel = 'PANTUL GANDA!';
          trickPts = 600;
        }
        trickBonusAccum += trickPts;
        score += Math.round(trickPts * diff.scoreMul);
        updateHud();
        subNote = trickLabel + ' +' + trickPts;
        sound.play('golf-trick');
        spawnFloater(level.cup.x, level.cup.y - 42, trickLabel + ' +' + trickPts, '#7ef4ff');
        spawnParticles(level.cup.x, level.cup.y, 20, ['#7ef4ff', '#ffe866', '#ffffff'], {
          speedMin: 80,
          speedMax: 220,
          sizeMin: 3,
          sizeMax: 5.5,
          kind: 'star',
        });
      }

      const par = level.par;
      let label = 'MASUK!';
      let color = '#9fffa1';
      if (strokes === 1) { label = 'HOLE IN ONE!'; color = '#ffe55c'; }
      else if (strokes <= par - 2) { label = 'EAGLE!'; color = '#ffe55c'; }
      else if (strokes === par - 1) { label = 'BIRDIE!'; color = '#8cff99'; }
      else if (strokes === par) { label = 'PAR!'; color = '#8ef0ff'; }
      showBanner(label, subNote, color);
      spawnFloater(level.cup.x, level.cup.y - 18, label, color);

      spawnParticles(level.cup.x, level.cup.y, 36, ['#ffe55c', '#ff5978', '#52e8ff', '#78f56c', '#ffffff'], {
        speedMin: 60,
        speedMax: 240,
        sizeMin: 3,
        sizeMax: 6.5,
        lifeMin: 0.55,
        lifeMax: 1.15,
        kind: 'confetti',
        gravity: 160,
      });
      return;
    }

    // Bola tercebur ke air!
    if (fellInWater) {
      phase = 'splash';
      splashTimer = 0;
      strokes += 1;
      updateHud();
      sound.play('golf-water');
      if (sound.buzz) sound.buzz(25);
      showBanner('KECEBUR! +1', 'Kembali ke posisi pukulan terakhir', '#7ef4ff');
      spawnParticles(ball.x, ball.y, 22, ['#ffffff', '#9af4ff', '#38d4f0'], {
        speedMin: 45,
        speedMax: 175,
        sizeMin: 2.8,
        sizeMax: 5.8,
        kind: 'water',
      });
      ball.vx = 0;
      ball.vy = 0;
      return;
    }

    const moved = Math.hypot(ball.x - startX, ball.y - startY);
    if (moved < 0.25) stillFrames += 1;
    else stillFrames = 0;

    const shouldStop = (!onSlope && postSpeed < STOP_SPEED) || stillFrames >= 16 || shotTime >= 13;
    if (shouldStop) {
      ball.vx = 0;
      ball.vy = 0;
      trail = [];
      if (strokes >= maxStrokes) {
        finishLose('Batas ' + maxStrokes + ' pukulan telah habis.');
      } else {
        phase = 'aim';
        aimAngle = Math.atan2(level.cup.y - ball.y, level.cup.x - ball.x);
      }
    }
  }

  /* ---------- Input Pointer (Slingshot) & Keyboard ---------- */
  function readPointerPos(event) {
    if (event.x !== undefined && event.y !== undefined && event.clientX === undefined) {
      return { x: event.x, y: event.y };
    }
    return view.toLogical(event);
  }

  function updateDragFromEvent(event) {
    dragCur = readPointerPos(event);
    const dx = dragStart.x - dragCur.x;
    const dy = dragStart.y - dragCur.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= CANCEL_DRAG) {
      aimAngle = Math.atan2(dy, dx);
      aimPower = Math.max(0.08, Math.min(1, (dist - CANCEL_DRAG) / MAX_DRAG));
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || phase !== 'aim') return;
    const pos = readPointerPos(event);
    dragging = true;
    kbAimActive = false;
    dragPointerId = event.pointerId !== undefined ? event.pointerId : 'mouse';
    dragStart = { x: pos.x, y: pos.y };
    dragCur = { x: pos.x, y: pos.y };
    if (canvas.setPointerCapture && event.pointerId !== undefined) {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (err) {
        /* abaikan bila capture gagal */
      }
    }
  });

  function onPointerMove(event) {
    if (!dragging) return;
    const pid = event.pointerId !== undefined ? event.pointerId : 'mouse';
    if (dragPointerId !== null && pid !== dragPointerId) return;
    updateDragFromEvent(event);
  }

  function onPointerUp(event) {
    if (!dragging) return;
    const pid = event.pointerId !== undefined ? event.pointerId : 'mouse';
    if (dragPointerId !== null && pid !== dragPointerId) return;
    updateDragFromEvent(event);
    const dx = dragStart.x - dragCur.x;
    const dy = dragStart.y - dragCur.y;
    const dist = Math.hypot(dx, dy);
    dragging = false;
    dragPointerId = null;
    if (dist >= CANCEL_DRAG) {
      fireShot(aimAngle, aimPower);
    }
  }

  function onPointerCancel() {
    dragging = false;
    dragPointerId = null;
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
  }

  shell.onKey((code, info) => {
    if (shell.state !== 'playing') return false;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(code)) {
      if (phase === 'aim') kbAimActive = true;
      return true;
    }
    if ((code === 'Space' || code === 'Enter') && !(info && info.repeat)) {
      if (phase === 'aim') {
        fireShot(aimAngle, aimPower);
      }
      return true;
    }
    return false;
  });

  /* ---------- Render Resor Pulau Karang Tropis ---------- */
  function tracePoly(pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  function drawOcean(t) {
    const sea = ctx.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#1da4c4');
    sea.addColorStop(0.5, '#1795b8');
    sea.addColorStop(1, '#117e9f');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(8, 86, 112, 0.25)';
    ctx.beginPath();
    ctx.ellipse(62, 610, 48, 28, -0.3, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(422, 118, 42, 26, 0.4, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 252, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let row = 0; row < 11; row++) {
      const y = 32 + row * 62;
      for (let col = 0; col < 3; col++) {
        const phaseVal = row * 1.3 + col * 2.1;
        const x = ((col * 175 + row * 48 + t * (14 + (row % 3) * 4)) % (W + 80)) - 40;
        const lift = Math.sin(t * 2.2 + phaseVal) * 2.5;
        ctx.beginPath();
        ctx.moveTo(x - 18, y + lift);
        ctx.quadraticCurveTo(x, y - 5 + lift, x + 18, y + lift);
        ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let i = 0; i < 8; i++) {
      const sx = (i * 67 + 28) % W;
      const sy = (i * 89 + 44) % H;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.4 + i * 1.7));
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2 * tw, 0, TAU);
      ctx.fill();
    }
  }

  function drawPalmTree(x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ebd082';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, TAU);
    ctx.fill();

    ctx.fillStyle = 'rgba(9, 64, 72, 0.25)';
    ctx.beginPath();
    ctx.arc(5, 6, 16, 0, TAU);
    ctx.fill();

    const sway = Math.sin(t * 1.6 + x * 0.05) * 0.08;
    for (let i = 0; i < 6; i++) {
      const a = sway + (i * TAU) / 6;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#2fa845' : '#3ec252';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(13, -7, 25, -2);
      ctx.quadraticCurveTo(13, 7, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#79e06a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(20, -1.5);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#7d4d24';
    for (let i = 0; i < 3; i++) {
      const ca = (i * TAU) / 3 + 0.5;
      ctx.beginPath();
      ctx.arc(Math.cos(ca) * 3.5, Math.sin(ca) * 3.5, 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFairways(t) {
    const foamPulse = 1 + Math.sin(t * 2.4) * 0.8;

    for (const poly of level.fairways) {
      tracePoly(poly);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(235, 253, 255, 0.5)';
      ctx.lineWidth = 22 + foamPulse * 3;
      ctx.stroke();

      ctx.strokeStyle = '#efd586';
      ctx.lineWidth = 14;
      ctx.stroke();
    }

    ctx.save();
    ctx.beginPath();
    for (const poly of level.fairways) {
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
      ctx.closePath();
    }
    ctx.clip();

    const stripeSize = 28;
    for (let y = 50; y < H; y += stripeSize) {
      ctx.fillStyle = Math.floor(y / stripeSize) % 2 === 0 ? '#4fc244' : '#43b339';
      ctx.fillRect(40, y, W - 80, stripeSize + 1);
    }

    if (level.slopes) {
      for (const sl of level.slopes) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(sl.x, sl.y, sl.w, sl.h);
        ctx.clip();
        const gx0 = sl.x + sl.w / 2 - Math.cos(sl.angle) * sl.w * 0.5;
        const gy0 = sl.y + sl.h / 2 - Math.sin(sl.angle) * sl.h * 0.5;
        const gx1 = sl.x + sl.w / 2 + Math.cos(sl.angle) * sl.w * 0.5;
        const gy1 = sl.y + sl.h / 2 + Math.sin(sl.angle) * sl.h * 0.5;
        const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
        g.addColorStop(1, 'rgba(14, 72, 24, 0.22)');
        ctx.fillStyle = g;
        ctx.fillRect(sl.x, sl.y, sl.w, sl.h);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const cols = Math.max(2, Math.floor(sl.w / 56));
        const rows = Math.max(2, Math.floor(sl.h / 46));
        const shift = (t * 28) % 34;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const ax = sl.x + ((c + 0.5) * sl.w) / cols + Math.cos(sl.angle) * (shift - 17);
            const ay = sl.y + ((r + 0.5) * sl.h) / rows + Math.sin(sl.angle) * (shift - 17);
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(sl.angle);
            ctx.beginPath();
            ctx.moveTo(-6, -6);
            ctx.lineTo(3, 0);
            ctx.lineTo(-6, 6);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      }
    }

    if (level.sands) {
      for (const s of level.sands) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, TAU);
        ctx.fillStyle = '#f2d479';
        ctx.fill();
        ctx.strokeStyle = '#d1a847';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.clip();
        ctx.strokeStyle = 'rgba(205, 160, 62, 0.38)';
        ctx.lineWidth = 2;
        for (let off = -s.ry; off <= s.ry; off += 11) {
          ctx.beginPath();
          ctx.moveTo(s.x - s.rx, s.y + off);
          ctx.quadraticCurveTo(s.x, s.y + off + 4, s.x + s.rx, s.y + off);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (level.waters) {
      for (const wt of level.waters) {
        ctx.save();
        if (wt.rx !== undefined) {
          ctx.beginPath();
          ctx.ellipse(wt.x, wt.y, wt.rx, wt.ry, 0, 0, TAU);
        } else {
          ctx.beginPath();
          ctx.rect(wt.x, wt.y, wt.w, wt.h);
        }
        ctx.fillStyle = '#189ec2';
        ctx.fill();
        ctx.strokeStyle = '#f0d889';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.clip();
        ctx.strokeStyle = 'rgba(220, 252, 255, 0.45)';
        ctx.lineWidth = 1.6;
        const cx = wt.rx !== undefined ? wt.x : wt.x + wt.w / 2;
        const cy = wt.rx !== undefined ? wt.y : wt.y + wt.h / 2;
        for (let r = 0; r < 2; r++) {
          const rad = 12 + ((t * 20 + r * 24) % 42);
          ctx.globalAlpha = Math.max(0, 1 - rad / 54);
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, TAU);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (level.boosts) {
      for (const bo of level.boosts) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(bo.x, bo.y, bo.w, bo.h);
        ctx.fillStyle = 'rgba(18, 178, 198, 0.72)';
        ctx.fill();
        ctx.strokeStyle = '#9effa8';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.clip();

        const cx = bo.x + bo.w / 2;
        const cy = bo.y + bo.h / 2;
        ctx.translate(cx, cy);
        ctx.rotate(bo.angle);
        const span = Math.max(bo.w, bo.h);
        const scroll = (t * 88) % 24;
        ctx.strokeStyle = '#f2ff80';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let px = -span; px <= span; px += 24) {
          const x = px + scroll;
          ctx.beginPath();
          ctx.moveTo(x - 8, -12);
          ctx.lineTo(x + 6, 0);
          ctx.lineTo(x - 8, 12);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    ctx.fillStyle = '#2d8f34';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.fillRect(level.tee.x - 16, level.tee.y - 9, 32, 18);
    ctx.strokeRect(level.tee.x - 16, level.tee.y - 9, 32, 18);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(level.tee.x - 10, level.tee.y, 2.2, 0, TAU);
    ctx.arc(level.tee.x + 10, level.tee.y, 2.2, 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  function drawWarps(t) {
    if (!level.warps) return;
    for (const wp of level.warps) {
      const col = wp.color || '#29b6f6';
      for (const [px, py, isOut] of [[wp.ax, wp.ay, false], [wp.bx, wp.by, true]]) {
        ctx.save();
        ctx.translate(px, py);

        ctx.fillStyle = 'rgba(10, 42, 22, 0.35)';
        ctx.beginPath();
        ctx.arc(2, 3, wp.r + 3, 0, TAU);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, wp.r + 3, 0, TAU);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, wp.r - 2.5, 0, TAU);
        ctx.fillStyle = '#092c47';
        ctx.fill();

        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        for (let k = 0; k < 2; k++) {
          const rot = (isOut ? -1 : 1) * t * 4.2 + k * Math.PI;
          ctx.beginPath();
          ctx.arc(0, 0, wp.r * 0.56, rot, rot + Math.PI * 0.72);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  function drawWallsAndBlocks() {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = 'rgba(12, 54, 24, 0.34)';
    ctx.lineWidth = WALL_HALF * 2 + 2;
    ctx.beginPath();
    for (const w of level.walls) {
      ctx.moveTo(w.x1 + 2.5, w.y1 + 3.5);
      ctx.lineTo(w.x2 + 2.5, w.y2 + 3.5);
    }
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = WALL_HALF * 2;
    ctx.beginPath();
    for (const w of level.walls) {
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
    }
    ctx.stroke();

    ctx.strokeStyle = '#c88c4a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (const w of level.walls) {
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
    }
    ctx.stroke();

    ctx.strokeStyle = '#f4d3a1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const w of level.walls) {
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
    }
    ctx.stroke();
    ctx.restore();

    if (level.blocks) {
      for (const b of level.blocks) {
        ctx.save();
        ctx.fillStyle = 'rgba(12, 54, 24, 0.3)';
        ctx.fillRect(b.x + 3, b.y + 4, b.w, b.h);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = '#c88c4a';
        ctx.fillRect(b.x + 4, b.y + 4, Math.max(2, b.w - 8), Math.max(2, b.h - 8));
        ctx.strokeStyle = '#f5e1be';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(b.x + 4.5, b.y + 4.5, Math.max(2, b.w - 9), Math.max(2, b.h - 9));
        ctx.restore();
      }
    }
  }

  function drawBumpersAndMovers(t) {
    if (level.bumpers) {
      for (let i = 0; i < level.bumpers.length; i++) {
        const bp = level.bumpers[i];
        const pulse = bumperPulse[i] || 0;
        const r = bp.r * (1 + pulse * 0.16);
        ctx.save();
        ctx.translate(bp.x, bp.y);

        ctx.fillStyle = 'rgba(10, 48, 22, 0.34)';
        ctx.beginPath();
        ctx.arc(2.5, 3.5, r, 0, TAU);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        for (let k = 0; k < 4; k++) {
          const a0 = k * (Math.PI / 2) + 0.25;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, r, a0, a0 + Math.PI / 4);
          ctx.closePath();
          ctx.fillStyle = '#f04a42';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.44, 0, TAU);
        ctx.fillStyle = pulse > 0.1 ? '#ffe86b' : '#26b0d6';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.strokeStyle = '#8d2b22';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
    }

    if (level.movers) {
      for (const m of level.movers) {
        const ms = getMoverState(m, simTime);
        if (m.type === 'slide') {
          ctx.save();
          ctx.strokeStyle = 'rgba(18, 66, 26, 0.32)';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x1, m.y1);
          ctx.lineTo(m.x2, m.y2);
          ctx.stroke();

          ctx.fillStyle = 'rgba(10, 48, 22, 0.32)';
          ctx.fillRect(ms.x + 2.5, ms.y + 3.5, ms.w, ms.h);
          ctx.fillStyle = '#f04a42';
          ctx.fillRect(ms.x, ms.y, ms.w, ms.h);

          ctx.fillStyle = '#ffffff';
          const horiz = ms.w >= ms.h;
          const stripes = 3;
          for (let k = 0; k < stripes; k++) {
            if (horiz) {
              const sx = ms.x + 6 + (k * (ms.w - 12)) / stripes;
              ctx.fillRect(sx, ms.y + 2, Math.max(4, (ms.w - 16) / (stripes * 2)), ms.h - 4);
            } else {
              const sy = ms.y + 6 + (k * (ms.h - 12)) / stripes;
              ctx.fillRect(ms.x + 2, sy, ms.w - 4, Math.max(4, (ms.h - 16) / (stripes * 2)));
            }
          }
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(ms.x, ms.y, ms.w, ms.h);
          ctx.restore();
        } else {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(10, 48, 22, 0.3)';
          ctx.lineWidth = (m.halfW || 7) * 2;
          ctx.beginPath();
          ctx.moveTo(ms.x1 + 3, ms.y1 + 4);
          ctx.lineTo(ms.x2 + 3, ms.y2 + 4);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = (m.halfW || 7) * 2;
          ctx.beginPath();
          ctx.moveTo(ms.x1, ms.y1);
          ctx.lineTo(ms.x2, ms.y2);
          ctx.stroke();

          ctx.strokeStyle = '#e8483f';
          ctx.lineWidth = (m.halfW || 7) * 1.1;
          ctx.beginPath();
          ctx.moveTo(ms.x1, ms.y1);
          ctx.lineTo(ms.x2, ms.y2);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(m.x, m.y, 12, 0, TAU);
          ctx.fillStyle = '#c88c4a';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(m.x, m.y, 4.5, 0, TAU);
          ctx.fillStyle = '#ffe57a';
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  function drawCoins(t) {
    for (let i = 0; i < coins.length; i++) {
      const c = coins[i];
      if (c.taken) continue;
      const spinScale = 0.55 + 0.45 * Math.abs(Math.cos(t * 3.4 + i * 1.1));
      const bob = Math.sin(t * 3.2 + i * 1.4) * 2;
      ctx.save();
      ctx.translate(c.x, c.y + bob);

      ctx.fillStyle = 'rgba(8, 42, 18, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 10 - bob, 8.5 * spinScale, 3.5, 0, 0, TAU);
      ctx.fill();

      ctx.scale(spinScale, 1);
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, TAU);
      ctx.fillStyle = '#ffd447';
      ctx.fill();
      ctx.strokeStyle = '#b87408';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, TAU);
      ctx.strokeStyle = '#fff5b8';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3, -3, 2, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCupAndFlag(t) {
    const cx = level.cup.x;
    const cy = level.cup.y;
    const r = diff.cupR;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 2, 0, TAU);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fillStyle = '#122915';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx + 1.5, cy + 2, r * 0.72, 0, TAU);
    ctx.fillStyle = '#071409';
    ctx.fill();

    const distBall = Math.hypot(ball.x - cx, ball.y - cy);
    const flagAlpha = distBall < 48 ? Math.max(0.28, (distBall - 12) / 36) : 1;
    const flagLift = distBall < 44 ? (1 - distBall / 44) * 14 : 0;
    ctx.globalAlpha = flagAlpha;

    ctx.strokeStyle = 'rgba(8, 38, 16, 0.28)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 18, cy + 6);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - flagLift);
    ctx.lineTo(cx, cy - 46 - flagLift);
    ctx.stroke();

    const wave = Math.sin(t * 5.2) * 3.5;
    ctx.fillStyle = level.boss ? '#ff9f1c' : '#f03a3a';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 46 - flagLift);
    ctx.quadraticCurveTo(cx + 15, cy - 42 - flagLift + wave, cx + 32, cy - 37 - flagLift - wave * 0.5);
    ctx.lineTo(cx, cy - 27 - flagLift);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffd452';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(levelIdx + 1), cx + 4, cy - 36 - flagLift);

    ctx.beginPath();
    ctx.arc(cx, cy - 47 - flagLift, 2.8, 0, TAU);
    ctx.fillStyle = '#ffe55c';
    ctx.fill();

    ctx.restore();
  }

  function powerColor(p) {
    if (p < 0.45) return '#52f06a';
    if (p < 0.78) return '#ffe04d';
    return '#ff4d4d';
  }

  function drawAimGuide() {
    if (phase !== 'aim' || shell.state !== 'playing') return;

    let active = false;
    let cancelling = false;
    let p = aimPower;

    if (dragging) {
      const dist = Math.hypot(dragStart.x - dragCur.x, dragStart.y - dragCur.y);
      if (dist >= CANCEL_DRAG) {
        active = true;
      } else if (dist > 3) {
        cancelling = true;
      }
    } else if (kbAimActive) {
      active = true;
    }

    if (cancelling) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R + 8, 0, TAU);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Lepas untuk batal', ball.x, ball.y - 24);
      ctx.restore();
      return;
    }

    if (!active) {
      if (!hasPuttedOnce && levelIdx === 0) {
        const pulse = 0.65 + 0.35 * Math.sin(animTime * 4);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = 'rgba(7, 46, 62, 0.76)';
        ctx.fillRect(W / 2 - 122, H - 62, 244, 30);
        ctx.strokeStyle = '#9fffa1';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(W / 2 - 122, H - 62, 244, 30);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Tarik mundur untuk bidik & pukul', W / 2, H - 47);
        ctx.restore();
      }
      return;
    }

    const col = powerColor(p);
    const preview = computeAimPreview(aimAngle, p);

    ctx.save();
    const pullDist = 20 + p * 64;
    const tailX = ball.x - Math.cos(aimAngle) * pullDist;
    const tailY = ball.y - Math.sin(aimAngle) * pullDist;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(tailX, tailY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tailX, tailY, 5, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();

    ctx.strokeStyle = col;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(preview.pts1[0].x, preview.pts1[0].y);
    for (let i = 1; i < preview.pts1.length; i++) {
      ctx.lineTo(preview.pts1[i].x, preview.pts1[i].y);
    }
    ctx.stroke();

    if (preview.bouncePt && preview.pts2.length > 1) {
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(preview.bouncePt.x, preview.bouncePt.y, 5.5, 0, TAU);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(preview.pts2[0].x, preview.pts2[0].y);
      for (let i = 1; i < preview.pts2.length; i++) {
        ctx.lineTo(preview.pts2[i].x, preview.pts2[i].y);
      }
      ctx.stroke();
    }

    ctx.setLineDash([]);
    const tipDist = 26 + p * 18;
    const tipX = ball.x + Math.cos(aimAngle) * tipDist;
    const tipY = ball.y + Math.sin(aimAngle) * tipDist;
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(aimAngle);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -6.5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#12361c';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    const mx = 16;
    const my = H - 30;
    const mw = 112;
    const mh = 12;
    ctx.fillStyle = 'rgba(7, 46, 62, 0.8)';
    ctx.fillRect(mx - 4, my - 18, mw + 8, 34);
    ctx.fillStyle = '#e4f9ff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('KEKUATAN ' + Math.round(p * 100) + '%', mx, my - 5);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = col;
    ctx.fillRect(mx, my, mw * p, mh);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(mx, my, mw, mh);

    ctx.restore();
  }

  function drawTopCourseBar() {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 50, 68, 0.85)';
    ctx.fillRect(14, 12, W - 28, 34);
    ctx.strokeStyle = isBallBlazing() ? '#ffe866' : level.boss ? '#ffad42' : 'rgba(154, 235, 255, 0.55)';
    ctx.lineWidth = isBallBlazing() || level.boss ? 2.0 : 1.5;
    ctx.strokeRect(14, 12, W - 28, 34);

    ctx.fillStyle = level.boss ? '#ffe566' : '#ffffff';
    ctx.font = 'bold 12.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const prefix = level.boss ? 'BOSS ' + (levelIdx + 1) + '. ' : (levelIdx + 1) + '. ';
    ctx.fillText(prefix + level.name, 24, 29);

    ctx.fillStyle = birdieStreak >= 2 ? '#ffe55c' : '#9fffa1';
    ctx.font = 'bold 11.5px sans-serif';
    ctx.textAlign = 'center';
    const midLabel = birdieStreak >= 2 ? 'PAR ' + level.par + ' · 🔥×' + birdieStreak : 'PAR ' + level.par;
    ctx.fillText(midLabel, W * 0.64, 29);

    for (let i = 0; i < 3; i++) {
      const cx = W - 78 + i * 22;
      const cy = 29;
      const got = coins[i] && coins[i].taken;
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5, 0, TAU);
      ctx.fillStyle = got ? '#ffd447' : 'rgba(255, 255, 255, 0.16)';
      ctx.fill();
      ctx.strokeStyle = got ? '#fff5b8' : 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawOverlayEffects() {
    const sk = activeSkin();
    for (const p of particles) {
      sk.drawParticle(ctx, p);
    }

    for (const f of floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life / f.maxLife));
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#09341e';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    if (banner) {
      const prog = 1 - banner.life / banner.maxLife;
      const alpha = banner.life < 0.3 ? banner.life / 0.3 : 1;
      const scale = prog < 0.14 ? 0.75 + (prog / 0.14) * 0.28 : 1;
      ctx.save();
      ctx.translate(W / 2, H * 0.36);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = 'rgba(7, 46, 62, 0.88)';
      ctx.fillRect(-142, -34, 284, 64);
      ctx.strokeStyle = banner.color;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(-142, -34, 284, 64);
      ctx.fillStyle = banner.color;
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(banner.text, 0, -6);
      if (banner.sub) {
        ctx.fillStyle = '#e8fbff';
        ctx.font = '600 12px sans-serif';
        ctx.fillText(banner.sub, 0, 18);
      }
      ctx.restore();
    }
  }

  function render(time) {
    const t = time || animTime;
    const sk = activeSkin();

    drawOcean(t);
    if (level.palms) {
      for (const pm of level.palms) {
        drawPalmTree(pm.x, pm.y, pm.s || 1, t);
      }
    }
    drawFairways(t);
    drawWarps(t);
    drawCoins(t);
    drawCupAndFlag(t);
    drawWallsAndBlocks();
    drawBumpersAndMovers(t);
    drawAimGuide();

    if (phase !== 'splash') {
      const sp = Math.hypot(ball.vx, ball.vy);
      const sinkScale = phase === 'sinking' ? Math.max(0.2, 1 - (sinkTimer / 0.55) * 0.75) : 1;

      // Aura api & kilau saat 3/3 Koin Penuh atau Hot-Streak Birdie!
      if (isBallBlazing() && sinkScale > 0.3) {
        ctx.save();
        const pulse = 1 + Math.sin(t * 10) * 0.16;
        const glow = ctx.createRadialGradient(ball.x, ball.y, BALL_R * 0.4, ball.x, ball.y, BALL_R * 2.2 * pulse);
        glow.addColorStop(0, 'rgba(255, 240, 120, 0.75)');
        glow.addColorStop(0.55, 'rgba(255, 130, 40, 0.38)');
        glow.addColorStop(1, 'rgba(255, 100, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_R * 2.2 * pulse, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      if (trail.length >= 2) {
        sk.drawTrail(ctx, trail, BALL_R, t, sp);
      }
      sk.drawBall(ctx, ball.x, ball.y, BALL_R, t, {
        spin: ball.spin,
        speed: sp,
        scale: sinkScale,
        blazing: isBallBlazing(),
      });
    }

    drawOverlayEffects();
    drawTopCourseBar();
  }

  shell.loop(update, render);

  /* ---------- AI ---------- */

  /** Gulirkan bola bayangan dengan fisika yang sama dengan update, lalu nilai hasilnya: lubang, koin, dan sisa jarak. */
  function foresee(angle, power, at) {
    const speed = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * power;
    const o = { x: ball.x, y: ball.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
    const found = new Set();
    const inside = (b) => o.x >= b.x && o.x <= b.x + b.w && o.y >= b.y && o.y <= b.y + b.h;
    let value = 0;
    let lip = 0;
    let warp = 0;
    for (let frame = 0; frame < 360; frame++) {
      const steps = Math.max(5, Math.min(20, Math.ceil(Math.hypot(o.vx, o.vy) / 180)));
      const sdt = 1 / 60 / steps;
      for (let i = 0; i < steps; i++) {
        lip -= sdt;
        warp -= sdt;
        for (const push of [level.slopes, level.boosts]) for (const b of push || []) {
          if (!inside(b)) continue;
          o.vx += Math.cos(b.angle) * b.force * sdt;
          o.vy += Math.sin(b.angle) * b.force * sdt;
        }
        const sand = isInSand(o.x, o.y);
        let sp = Math.hypot(o.vx, o.vy) || 1;
        const keep = Math.min(920, Math.max(0, sp * Math.exp(-(sand ? 5.2 : 1.05) * sdt) - (sand ? 210 : 42) * sdt)) / sp;
        o.vx *= keep;
        o.vy *= keep;
        o.x += o.vx * sdt;
        o.y += o.vy * sdt;
        for (const w of level.walls) collideSegment(o, w.x1, w.y1, w.x2, w.y2, BALL_R + WALL_HALF, 0.86);
        for (const b of level.blocks || []) collideBox(o, b.x, b.y, b.w, b.h, BALL_R, 0.86);
        for (const b of level.bumpers || []) collideCircle(o, b.x, b.y, b.r, BALL_R, b.bounce || 1.22);
        for (const m of level.movers || []) {
          const s = getMoverState(m, at + frame / 60 + sdt * i);
          if (m.type === 'slide') collideBox(o, s.x, s.y, s.w, s.h, BALL_R, 0.88, s.vx, s.vy);
          else {
            collideCircle(o, m.x, m.y, 11, BALL_R, 0.9);
            const along = ((o.x - m.x) * s.ca + (o.y - m.y) * s.sa) * m.speed;
            collideSegment(o, s.x1, s.y1, s.x2, s.y2, BALL_R + (m.halfW || 7), 0.88, -s.sa * along, s.ca * along);
          }
        }
        for (const p of level.warps || []) {
          const go = Math.hypot(o.x - p.ax, o.y - p.ay) <= p.r + 2;
          if (warp > 0 || (!go && Math.hypot(o.x - p.bx, o.y - p.by) > p.r + 2)) continue;
          const out = go && p.exitAngle !== undefined ? p.exitAngle : Math.atan2(o.vy, o.vx);
          const fast = Math.max(195, Math.hypot(o.vx, o.vy));
          Object.assign(o, { x: go ? p.bx : p.ax, y: go ? p.by : p.ay, vx: Math.cos(out) * fast, vy: Math.sin(out) * fast });
          warp = 0.48;
        }
        for (const c of coins) {
          if (c.taken || found.has(c) || Math.hypot(o.x - c.x, o.y - c.y) > BALL_R + 12) continue;
          found.add(c);
          value += 260;
        }
        const dx = level.cup.x - o.x;
        const dy = level.cup.y - o.y;
        const far = Math.hypot(dx, dy);
        sp = Math.hypot(o.vx, o.vy);
        if (far < diff.cupR + 5 && far > 0.2 && sp < diff.maxCaptureSpeed * 1.4) {
          const pull = 235 * (1 - far / (diff.cupR + 5)) * sdt;
          o.vx += (dx / far) * pull;
          o.vy += (dy / far) * pull;
        }
        if (far <= diff.captureR) {
          if (sp <= diff.maxCaptureSpeed) return value + 1500;
          if (lip <= 0) {
            const turn = dx * o.vy - dy * o.vx >= 0 ? 0.22 : -0.22;
            const { vx, vy } = o;
            o.vx = (vx * Math.cos(turn) - vy * Math.sin(turn)) * 0.72;
            o.vy = (vx * Math.sin(turn) + vy * Math.cos(turn)) * 0.72;
            lip = 0.22;
          }
        }
        if (i % 4 === 0 && isInWater(o.x, o.y)) return value - 1200;
      }
      if (Math.hypot(o.vx, o.vy) < STOP_SPEED) break;
    }
    return value - Math.hypot(level.cup.x - o.x, level.cup.y - o.y);
  }

  // Waktu pukul ditentukan dulu. Sebelum itu AI membandingkan pukulan bayangan, lalu mengayun bidikan ke yang terbaik.
  let brain = {};
  if (Supis.bot) shell.bot((dt, ai) => {
    if (brain.coins !== coins) brain = { coins };
    if (phase !== 'aim') return;
    const slack = 1 - ai.skill;
    if (!brain.at) Object.assign(brain, { at: simTime + 1.8 + slack + ai.rand(), best: { value: -Infinity }, goal: null });
    const left = brain.at - simTime;
    if (left > 0.7) {
      if (ai.level === 'easy' && ai.rand() < 0.6) return;
      const until = performance.now() + 3;
      for (let n = ai.level === 'hard' ? 2 : 1; n > 0 && performance.now() < until; n--) {
        const { best } = brain;
        const pick = ai.rand();
        const straight = Math.atan2(level.cup.y - ball.y, level.cup.x - ball.x);
        const angle = pick < 0.35 && best.angle !== undefined ? best.angle + (ai.rand() - 0.5) * 0.14
          : pick < 0.5 ? straight + (ai.rand() - 0.5) * 0.3 : ai.rand() * TAU;
        const power = pick < 0.35 && best.power ? clampPower(best.power + (ai.rand() - 0.5) * 0.2) : 0.1 + ai.rand() * 0.9;
        const value = foresee(angle, power, brain.at);
        if (value > best.value) brain.best = { value, angle, power };
      }
      return;
    }
    if (!brain.goal) {
      const miss = slack ** 2 * 0.8;
      brain.goal = {
        angle: brain.best.angle + (ai.rand() + ai.rand() - 1) * miss,
        power: clampPower(brain.best.power + (ai.rand() + ai.rand() - 1) * miss),
      };
    }
    kbAimActive = true;
    const share = Math.min(1, dt / Math.max(dt, left));
    const turn = brain.goal.angle - aimAngle;
    aimAngle += Math.atan2(Math.sin(turn), Math.cos(turn)) * share;
    aimPower += (brain.goal.power - aimPower) * share;
    if (left > dt / 2) return;
    fireShot(aimAngle, aimPower);
    brain.at = 0;
  });

  function clampPower(value) {
    return Math.max(0.08, Math.min(1, value));
  }

  shell.ready();
})();
