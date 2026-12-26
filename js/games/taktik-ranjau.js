/* Taktik Ranjau — Modern Tactical Sonar Expedition Minesweeper.
   20 sektor samudra, 3 tingkat kesulitan, jaminan klik pertama aman 3×3,
   Chord Reveal, Peti Harta, Radar Sonar, Pelindung Hati, dan 4 skin animatif. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const TAU = Math.PI * 2;
  const W = 480;
  const H = 680;

  // Definisi 7 efek suara Web Audio kustom
  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'ranjau-dig': [
        ['triangle', 520, 740, 0.055, 0.22, 0],
        ['sine', 880, 1020, 0.05, 0.12, 0.02],
      ],
      'ranjau-chord': [
        ['triangle', 587, 880, 0.08, 0.22, 0],
        ['sine', 880, 1175, 0.11, 0.18, 0.045],
        ['sine', 1175, 1568, 0.14, 0.15, 0.09],
      ],
      'ranjau-flag': [
        ['noise', 3800, 1800, 0.035, 0.22, 0],
        ['triangle', 740, 560, 0.06, 0.2, 0.01],
      ],
      'ranjau-sonar': [
        ['sine', 1320, 1300, 0.28, 0.24, 0],
        ['sine', 660, 650, 0.34, 0.14, 0.02],
        ['sine', 1320, 1280, 0.22, 0.11, 0.22],
      ],
      'ranjau-chest': [
        ['triangle', 659, 659, 0.07, 0.2, 0],
        ['triangle', 880, 880, 0.07, 0.2, 0.06],
        ['sine', 1319, 1319, 0.12, 0.22, 0.12],
        ['sine', 1760, 1760, 0.2, 0.18, 0.18],
      ],
      'ranjau-boom': [
        ['noise', 1400, 90, 0.42, 0.58, 0],
        ['sawtooth', 165, 38, 0.38, 0.32, 0],
        ['triangle', 95, 32, 0.45, 0.34, 0.04],
      ],
      'ranjau-shield': [
        ['sine', 523, 1047, 0.16, 0.26, 0],
        ['triangle', 1047, 784, 0.18, 0.22, 0.1],
        ['noise', 4200, 2200, 0.08, 0.18, 0.02],
      ],
    });
  }

  // 3 tingkat kesulitan
  const DIFFS = {
    easy: {
      id: 'easy',
      label: 'Santai',
      mineMul: 0.8,
      radars: 2,
      shields: 1,
      scoreMul: 1.0,
      starTimeMul: 1.3,
    },
    normal: {
      id: 'normal',
      label: 'Normal',
      mineMul: 1.0,
      radars: 1,
      shields: 0,
      scoreMul: 1.0,
      starTimeMul: 1.0,
    },
    hard: {
      id: 'hard',
      label: 'Samudra Dalam',
      mineMul: 1.2,
      radars: 1,
      shields: 0,
      scoreMul: 1.35,
      starTimeMul: 0.88,
    },
  };

  // 20 Sektor Samudra unik (semua name & goal unik)
  const LEVELS = [
    // Lv 1–5: Papan 6×6 sampai 8×8 klasik
    {
      name: 'Teluk Perintis',
      goal: 'Buka sektor 6×6 perdana dengan jaminan klik pertama bebas ranjau 3×3.',
      cols: 6, rows: 6, mines: 6, chests: 0, parTime: 48, coral: [],
    },
    {
      name: 'Selat Karang',
      goal: 'Latih deduksi angka di perairan selat 7×7 yang mulai menyempit.',
      cols: 7, rows: 7, mines: 7, chests: 0, parTime: 62, coral: [],
    },
    {
      name: 'Tanjung Kompas',
      goal: 'Tandai ranjau dan picu Chord Reveal untuk membuka beberapa ubin sekaligus.',
      cols: 7, rows: 8, mines: 8, chests: 0, parTime: 74, coral: [],
    },
    {
      name: 'Laguna Tenang',
      goal: 'Bangun streak buka cepat di laguna 8×8 untuk melipatgandakan skor.',
      cols: 8, rows: 8, mines: 10, chests: 0, parTime: 86, coral: [],
    },
    {
      name: 'Ambang Samudra',
      goal: 'Bersihkan perairan batas samudra dan temukan peti harta pertama.',
      cols: 8, rows: 8, mines: 11, chests: 1, parTime: 92, coral: [],
    },
    // Lv 6–10: Peta Kepulauan (Karang Penghalang)
    {
      name: 'Atol Kembar',
      goal: 'Navigasi dua pilar karang kembar di tengah sektor kepulauan.',
      cols: 8, rows: 8, mines: 10, chests: 1, parTime: 95,
      coral: [[2, 2], [2, 5], [5, 2], [5, 5]],
    },
    {
      name: 'Lorong Terumbu',
      goal: 'Susuri dua barisan terumbu yang membentuk lorong sonar sempit.',
      cols: 8, rows: 9, mines: 11, chests: 1, parTime: 105,
      coral: [[2, 1], [2, 2], [2, 3], [2, 4], [6, 3], [6, 4], [6, 5], [6, 6]],
    },
    {
      name: 'Cincin Koral',
      goal: 'Tembus cincin pulau koral dan amankan perairan di dalam laguna.',
      cols: 9, rows: 9, mines: 12, chests: 2, parTime: 118,
      coral: [[2, 2], [2, 6], [6, 2], [6, 6], [4, 1], [4, 7], [1, 4], [7, 4]],
    },
    {
      name: 'Jembatan Batu',
      goal: 'Seberangi jembatan perairan di antara semenanjung batu karang.',
      cols: 9, rows: 9, mines: 13, chests: 2, parTime: 122,
      coral: [[0, 4], [1, 4], [2, 4], [6, 4], [7, 4], [8, 4], [4, 0], [4, 1], [4, 7], [4, 8]],
    },
    {
      name: 'Teluk Melingkar',
      goal: 'Petakan teluk sabit yang menjaga kantong ranjau di sudut karang.',
      cols: 9, rows: 9, mines: 13, chests: 2, parTime: 128,
      coral: [[1, 2], [1, 3], [2, 1], [6, 1], [7, 2], [7, 3], [2, 7], [6, 7], [4, 7]],
    },
    // Lv 11–15: Peti Harta Tersembunyi & Papan 9×10
    {
      name: 'Bangkai Galeon',
      goal: 'Gali tiga peti harta karun di sekitar kerangka kapal galeon kuno.',
      cols: 9, rows: 9, mines: 13, chests: 3, parTime: 132,
      coral: [[3, 2], [3, 6], [4, 2], [4, 6], [5, 2], [5, 6], [6, 3], [6, 5]],
    },
    {
      name: 'Gugus Permata',
      goal: 'Eksplorasi gugus pulau berlian 9×10 dengan tiga peti berkilau.',
      cols: 9, rows: 10, mines: 14, chests: 3, parTime: 142,
      coral: [[1, 4], [3, 2], [3, 6], [4, 1], [4, 7], [5, 1], [5, 7], [6, 2], [6, 6], [8, 4]],
    },
    {
      name: 'Palung Mutiara',
      goal: 'Kumpulkan empat peti mutiara di tepian dua palung batu kembar.',
      cols: 9, rows: 10, mines: 15, chests: 4, parTime: 150,
      coral: [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [3, 6], [4, 6], [5, 6], [6, 6], [7, 6]],
    },
    {
      name: 'Karang Labirin',
      goal: 'Kuasai jalur karang berliku 9×10 sambil mengamankan empat harta laut.',
      cols: 9, rows: 10, mines: 15, chests: 4, parTime: 158,
      coral: [[2, 1], [2, 2], [2, 3], [4, 5], [4, 6], [4, 7], [6, 1], [6, 2], [6, 3], [8, 5]],
    },
    {
      name: 'Benteng Mercusuar',
      goal: 'Runtuhkan kepungan ranjau di empat bastion sudut benteng mercusuar.',
      cols: 9, rows: 10, mines: 16, chests: 4, parTime: 164,
      coral: [[1, 1], [1, 7], [2, 1], [2, 7], [7, 1], [7, 7], [8, 1], [8, 7], [4, 4]],
    },
    // Lv 16–20: Sektor Laut Dalam 10×10 – 10×11
    {
      name: 'Arus Gelap',
      goal: 'Hadapi sektor laut dalam 10×10 dengan formasi karang arus diagonal.',
      cols: 10, rows: 10, mines: 17, chests: 4, parTime: 175,
      coral: [[1, 1], [2, 2], [3, 3], [6, 6], [7, 7], [8, 8], [1, 8], [2, 7], [7, 2], [8, 1]],
    },
    {
      name: 'Ngarai Vulkanik',
      goal: 'Pindai ngarai bawah laut berkepadatan tinggi dan amankan lima peti.',
      cols: 10, rows: 10, mines: 18, chests: 5, parTime: 184,
      coral: [[1, 3], [2, 3], [3, 3], [6, 3], [7, 3], [8, 3], [1, 6], [2, 6], [3, 6], [6, 6], [7, 6], [8, 6]],
    },
    {
      name: 'Kepulauan Kabut',
      goal: 'Petakan kepulauan luas 10×11 berkabut dengan lima peti ekspedisi.',
      cols: 10, rows: 11, mines: 19, chests: 5, parTime: 198,
      coral: [[1, 2], [1, 7], [3, 4], [3, 5], [5, 1], [5, 8], [7, 4], [7, 5], [9, 2], [9, 7], [5, 4], [5, 5]],
    },
    {
      name: 'Gardu Abisal',
      goal: 'Tembus bilik pertahanan ranjau berlapis di jantung gardu abisal.',
      cols: 10, rows: 11, mines: 20, chests: 5, parTime: 210,
      coral: [[2, 2], [2, 3], [2, 6], [2, 7], [5, 0], [5, 1], [5, 8], [5, 9], [8, 2], [8, 3], [8, 6], [8, 7], [4, 4], [6, 5]],
    },
    {
      name: 'Palung Sonar Terakhir',
      goal: 'Taklukkan sektor puncak 10×11 dan bersihkan Palung Sonar Terakhir!',
      cols: 10, rows: 11, mines: 21, chests: 6, parTime: 225,
      coral: [[1, 4], [1, 5], [3, 1], [3, 2], [3, 7], [3, 8], [5, 3], [5, 6], [7, 1], [7, 2], [7, 7], [7, 8], [9, 4], [9, 5]],
    },
  ];

  // Zona tombol alat bawah kanvas
  const TOOL_BTNS = {
    dig: { x: 16, y: 588, w: 146, h: 74 },
    flag: { x: 170, y: 588, w: 146, h: 74 },
    radar: { x: 324, y: 588, w: 140, h: 74 },
  };

  // Area papan utama di dalam kanvas 480×680
  const BOARD_BOX = { x: 22, y: 84, w: 436, h: 486 };

  // State ronde
  let shell = null;
  let view = null;
  let levelIndex = 0;
  let diff = DIFFS.normal;
  let rows = 6;
  let cols = 6;
  let grid = [];
  let layout = { cell: 48, ox: 40, oy: 100, bw: 288, bh: 288 };
  let generated = false;
  let totalPlayable = 0;
  let totalMines = 6;
  let totalSafe = 30;
  let revealedSafe = 0;
  let flaggedCount = 0;
  let wrongFlagCount = 0;
  let chestsFound = 0;
  let totalChests = 0;
  let radars = 1;
  let radarsUsed = 0;
  let shields = 0;
  let shieldTriggered = false;
  let score = 0;
  let elapsed = 0;
  let toolMode = 'dig'; // 'dig' | 'flag'
  let cursorR = 0;
  let cursorC = 0;
  let hoverR = -1;
  let hoverC = -1;
  let streak = 0;
  let streakTimer = 0;
  let shake = 0;
  let flashAlpha = 0;
  let flashColor = '#3ef0d0';
  let particles = [];
  let waves = [];
  let popups = [];
  let animTime = 0;
  let pressedBtn = '';

  function getSkin() {
    return (Supis.skins && Supis.skins.data && Supis.skins.data('taktik-ranjau')) || null;
  }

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

  function inBounds(r, c) {
    return r >= 0 && r < rows && c >= 0 && c < cols;
  }

  function forNeighbors(r, c, fn) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc)) fn(grid[nr][nc], nr, nc);
      }
    }
  }

  function cellCenter(r, c) {
    return {
      x: layout.ox + (c + 0.5) * layout.cell,
      y: layout.oy + (r + 0.5) * layout.cell,
    };
  }

  function streakMultiplier() {
    if (streak >= 10) return 2.5;
    if (streak >= 6) return 2.0;
    if (streak >= 3) return 1.5;
    if (streak >= 2) return 1.25;
    return 1.0;
  }

  function spawnParticles(cx, cy, count, colors, speedMul) {
    if (Supis.reducedMotion) return;
    const colsArr = colors && colors.length ? colors : ['#3ef0d0', '#f6d57a', '#ffffff'];
    const mul = speedMul || 1;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const spd = (35 + Math.random() * 110) * mul;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 15,
        size: 2.2 + Math.random() * 3.2,
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 6,
        alpha: 1,
        life: 0.42 + Math.random() * 0.35,
        maxLife: 0.77,
        color: colsArr[i % colsArr.length],
      });
    }
  }

  function spawnWave(cx, cy, maxR, duration) {
    waves.push({
      x: cx,
      y: cy,
      r: 8,
      maxR: maxR || 110,
      t: 0,
      duration: duration || 0.65,
    });
  }

  function spawnPopup(x, y, text, color) {
    popups.push({
      x: Math.max(54, Math.min(W - 54, x)),
      y: Math.max(90, Math.min(560, y)),
      text: String(text),
      color: color || '#3ef0d0',
      t: 0,
      duration: 1.05,
    });
  }

  function updateHud() {
    if (!shell) return;
    shell.setHud('level', (levelIndex + 1) + '/' + LEVELS.length);
    shell.setHud('score', Math.max(0, Math.round(score)));
    shell.setHud('mines', Math.max(0, totalMines - flaggedCount));
  }

  function setupLevel(lvNum, diffKey) {
    levelIndex = Math.max(0, Math.min(LEVELS.length - 1, (lvNum || 1) - 1));
    diff = DIFFS[diffKey] || DIFFS.normal;
    const lv = LEVELS[levelIndex];
    rows = lv.rows;
    cols = lv.cols;

    const coralSet = new Set();
    for (const pair of lv.coral || []) {
      if (pair[0] >= 0 && pair[0] < rows && pair[1] >= 0 && pair[1] < cols) {
        coralSet.add(pair[0] + ',' + pair[1]);
      }
    }

    grid = [];
    totalPlayable = 0;
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const isCoral = coralSet.has(r + ',' + c);
        if (!isCoral) totalPlayable++;
        row.push({
          r,
          c,
          coral: isCoral,
          mine: false,
          chest: false,
          chestOpened: false,
          revealed: false,
          flagged: false,
          disarmed: false,
          exploded: false,
          adj: 0,
          pop: 0,
          sonarGlow: 0,
          chordFlash: 0,
          seed: r * 17 + c * 31 + levelIndex * 7 + 1,
        });
      }
      grid.push(row);
    }

    // Hitung ukuran sel agar pas dan tajam di papan
    const marginTop = 22; // ruang label kolom A..J
    const marginLeft = 20; // ruang label baris 1..11
    const availW = BOARD_BOX.w - marginLeft - 8;
    const availH = BOARD_BOX.h - marginTop - 8;
    const cell = Math.floor(Math.min(availW / cols, availH / rows));
    const bw = cell * cols;
    const bh = cell * rows;
    const ox = Math.round(BOARD_BOX.x + marginLeft + (availW - bw) / 2);
    const oy = Math.round(BOARD_BOX.y + marginTop + (availH - bh) / 2);
    layout = { cell, ox, oy, bw, bh };

    // Hitung jumlah ranjau sesuai kesulitan (pasti sisakan >= 10 sel aman agar 3x3 klik pertama selalu aman)
    const rawMines = Math.round(lv.mines * diff.mineMul);
    totalMines = Math.max(3, Math.min(totalPlayable - 10, rawMines));
    totalSafe = totalPlayable - totalMines;
    totalChests = Math.min(lv.chests || 0, Math.max(0, totalSafe - 1));

    generated = false;
    revealedSafe = 0;
    flaggedCount = 0;
    wrongFlagCount = 0;
    chestsFound = 0;
    radars = diff.radars;
    radarsUsed = 0;
    shields = diff.shields;
    shieldTriggered = false;
    score = 0;
    elapsed = 0;
    toolMode = 'dig';
    streak = 0;
    streakTimer = 0;
    shake = 0;
    flashAlpha = 0;
    particles = [];
    waves = [];
    popups = [];
    hoverR = -1;
    hoverC = -1;
    pressedBtn = '';

    // Letakkan kursor awal pada sel non-karang terdekat dari pusat
    const cr = Math.floor(rows / 2);
    const cc = Math.floor(cols / 2);
    cursorR = cr;
    cursorC = cc;
    if (grid[cr][cc].coral) {
      let bestDist = 1e9;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c].coral) continue;
          const d = (r - cr) * (r - cr) + (c - cc) * (c - cc);
          if (d < bestDist) {
            bestDist = d;
            cursorR = r;
            cursorC = c;
          }
        }
      }
    }

    updateHud();
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  // Sebar ranjau setelah klik pertama, menjamin zona 3×3 di sekitar (safeR, safeC) 100% bebas ranjau
  function generateBoard(safeR, safeC) {
    const allowed = [];
    const fallback = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.coral) continue;
        const inSafeZone = Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1;
        if (!inSafeZone) {
          allowed.push(cell);
        } else if (r !== safeR || c !== safeC) {
          fallback.push(cell);
        }
      }
    }

    shuffle(allowed);
    let pool = allowed;
    if (pool.length < totalMines) {
      shuffle(fallback);
      pool = allowed.concat(fallback);
    }

    for (let i = 0; i < totalMines && i < pool.length; i++) {
      pool[i].mine = true;
    }

    // Hitung angka tetangga (adj) untuk setiap sel aman
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.coral || cell.mine) continue;
        let count = 0;
        forNeighbors(r, c, (nb) => {
          if (nb.mine) count++;
        });
        cell.adj = count;
      }
    }

    // Sebar Peti Harta tersembunyi di sel aman (utamakan di luar titik klik pertama agar ditemukan saat eksplorasi)
    const chestPool = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.coral || cell.mine) continue;
        if (r === safeR && c === safeC) continue;
        chestPool.push(cell);
      }
    }
    shuffle(chestPool);
    for (let i = 0; i < totalChests && i < chestPool.length; i++) {
      chestPool[i].chest = true;
    }

    generated = true;
  }

  function revealSingleSafe(cell) {
    if (cell.revealed || cell.coral || cell.mine || cell.flagged) return 0;
    cell.revealed = true;
    cell.pop = 1;
    revealedSafe++;

    const center = cellCenter(cell.r, cell.c);
    const skin = getSkin();
    const sparkCols = skin ? skin.palette.sparkColors : ['#3ef0d0', '#f6d57a'];

    if (cell.chest && !cell.chestOpened) {
      cell.chestOpened = true;
      chestsFound++;
      const bonus = Math.round(150 * diff.scoreMul);
      score += bonus;
      if (Supis.sound) Supis.sound.play('ranjau-chest');
      spawnParticles(center.x, center.y, 14, ['#ffd452', '#fff7b2', '#3ef0d0'], 1.2);
      spawnPopup(center.x, center.y - 8, 'PETI +' + bonus, '#ffd452');
    } else if (Math.random() < 0.45) {
      spawnParticles(center.x, center.y, 3, sparkCols, 0.7);
    }

    return 1;
  }

  function floodReveal(startR, startC) {
    const queue = [grid[startR][startC]];
    let opened = 0;
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      if (cur.revealed || cur.coral || cur.mine || cur.flagged) continue;
      opened += revealSingleSafe(cur);
      if (cur.adj === 0) {
        forNeighbors(cur.r, cur.c, (nb) => {
          if (!nb.revealed && !nb.coral && !nb.mine && !nb.flagged) {
            queue.push(nb);
          }
        });
      }
    }
    return opened;
  }

  function checkVictory() {
    if (revealedSafe < totalSafe) return false;
    const lv = LEVELS[levelIndex];
    const skin = getSkin();
    const sparkCols = skin ? skin.palette.sparkColors : ['#3ef0d0', '#ffd452', '#ffffff'];

    // Otomatis tandai semua ranjau tersisa dengan perayaan
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.mine && !cell.flagged) {
          cell.flagged = true;
          flaggedCount++;
          const pt = cellCenter(r, c);
          spawnParticles(pt.x, pt.y, 6, sparkCols, 1.0);
        }
      }
    }

    // Bonus tuntas & kecepatan
    const parLimit = lv.parTime * diff.starTimeMul;
    const timeBonus = Math.max(0, Math.round((parLimit - elapsed) * 4 * diff.scoreMul));
    const clearBonus = Math.round((120 + levelIndex * 20) * diff.scoreMul);
    score = Math.max(0, Math.round(score + clearBonus + timeBonus));
    updateHud();

    // Hitung bintang (1..3)
    const isFast = elapsed <= parLimit;
    const isDecentSpeed = elapsed <= parLimit * 1.45;
    const radarKept = radars > 0 || radarsUsed === 0;
    const cleanFlags = wrongFlagCount === 0 && !shieldTriggered;

    let stars = 1;
    if (isFast && !shieldTriggered && radarKept && wrongFlagCount === 0) {
      stars = 3;
    } else if (isDecentSpeed || cleanFlags) {
      stars = 2;
    }

    const chestNote = totalChests > 0 ? ' · Peti ' + chestsFound + '/' + totalChests : '';
    const msg =
      'Sektor ' + lv.name + ' bersih dalam ' + Supis.formatTime(elapsed) +
      chestNote + '. Skor ' + Supis.formatNumber(score) + '.';

    shell.finish({
      result: 'win',
      stars,
      score,
      title: 'Sektor Aman!',
      message: msg,
    });
    return true;
  }

  function triggerMineHit(cell) {
    const pt = cellCenter(cell.r, cell.c);

    // Pelindung Hati (mode Santai) menyelamatkan 1 kali salah gali
    if (shields > 0) {
      shields--;
      shieldTriggered = true;
      cell.flagged = true;
      cell.disarmed = true;
      cell.sonarGlow = 1.6;
      flaggedCount++;
      shake = 0.25;
      flashColor = '#3ef0d0';
      flashAlpha = 0.32;
      if (Supis.sound) Supis.sound.play('ranjau-shield');
      spawnWave(pt.x, pt.y, 95, 0.55);
      spawnParticles(pt.x, pt.y, 16, ['#3ef0d0', '#ffffff', '#7df9ff'], 1.15);
      spawnPopup(pt.x, pt.y - 10, 'PELINDUNG HATI!', '#3ef0d0');
      streak = 0;
      streakTimer = 0;
      updateHud();
      return;
    }

    // Ledakan ranjau — kalah
    cell.exploded = true;
    cell.revealed = true;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].mine) grid[r][c].revealed = true;
      }
    }
    shake = 0.5;
    flashColor = '#ff4757';
    flashAlpha = 0.42;
    if (Supis.sound) Supis.sound.play('ranjau-boom');
    spawnWave(pt.x, pt.y, 140, 0.7);
    spawnParticles(pt.x, pt.y, 26, ['#ff4757', '#ff9f43', '#fff2a6', '#ffffff'], 1.45);
    score = Math.max(0, Math.round(score));
    updateHud();

    const lv = LEVELS[levelIndex];
    shell.finish({
      result: 'lose',
      stars: 0,
      score,
      title: 'Ranjau Meledak!',
      message: 'Lambung kapal terkena ranjau di ' + lv.name + '. Gunakan bendera dan Radar Sonar untuk deduksi aman.',
    });
  }

  function awardDigScore(openedCount, originR, originC, isChord) {
    if (openedCount <= 0) return;
    streak = streakTimer > 0 ? streak + 1 : 1;
    streakTimer = 3.2;
    const mul = streakMultiplier();
    const base = openedCount * 14 + (isChord ? 25 : 0);
    const pts = Math.round(base * mul * diff.scoreMul);
    score += pts;
    const pt = cellCenter(originR, originC);
    const label = mul > 1 ? '+' + pts + ' ×' + mul : '+' + pts;
    spawnPopup(pt.x, pt.y - 6, label, isChord ? '#7cf7e4' : '#f6d57a');
    updateHud();
  }

  function chordCell(r, c) {
    if (!shell || shell.state !== 'playing') return false;
    if (!inBounds(r, c)) return false;
    const cell = grid[r][c];
    if (!cell.revealed || cell.coral || cell.mine || cell.adj <= 0) return false;

    let adjFlags = 0;
    const targets = [];
    forNeighbors(r, c, (nb) => {
      if (nb.coral) return;
      if (nb.flagged) adjFlags++;
      else if (!nb.revealed) targets.push(nb);
    });

    if (adjFlags !== cell.adj || targets.length === 0) {
      cell.chordFlash = 0.35;
      return false;
    }

    let openedTotal = 0;
    for (const nb of targets) {
      if (nb.revealed || nb.flagged) continue;
      if (nb.mine) {
        triggerMineHit(nb);
        if (shell.state !== 'playing') return true;
      } else {
        openedTotal += floodReveal(nb.r, nb.c);
      }
    }

    if (openedTotal > 0) {
      cell.chordFlash = 0.55;
      const pt = cellCenter(r, c);
      spawnWave(pt.x, pt.y, layout.cell * 2.2, 0.42);
      if (Supis.sound) Supis.sound.play('ranjau-chord', Math.min(1.35, 1 + streak * 0.04));
      awardDigScore(openedTotal, r, c, true);
      checkVictory();
      return true;
    }
    return false;
  }

  function digCell(r, c) {
    if (!shell || shell.state !== 'playing') return false;
    if (!inBounds(r, c)) return false;
    const cell = grid[r][c];
    if (cell.coral || cell.flagged) return false;

    // Jika mengetuk angka yang sudah terbuka, langsung jalankan Chord Reveal!
    if (cell.revealed) {
      return chordCell(r, c);
    }

    if (!generated) {
      generateBoard(r, c);
    }

    if (cell.mine) {
      triggerMineHit(cell);
      return true;
    }

    const opened = floodReveal(r, c);
    if (opened > 0) {
      if (Supis.sound) Supis.sound.play('ranjau-dig', Math.min(1.4, 1 + streak * 0.035));
      awardDigScore(opened, r, c, false);
      checkVictory();
      return true;
    }
    return false;
  }

  function toggleFlag(r, c) {
    if (!shell || shell.state !== 'playing') return false;
    if (!inBounds(r, c)) return false;
    const cell = grid[r][c];
    if (cell.coral || cell.revealed || cell.disarmed) return false;

    cell.flagged = !cell.flagged;
    if (cell.flagged) {
      flaggedCount++;
      if (generated && !cell.mine) wrongFlagCount++;
    } else {
      flaggedCount = Math.max(0, flaggedCount - 1);
    }

    const pt = cellCenter(r, c);
    const skin = getSkin();
    const colsArr = skin ? skin.palette.sparkColors : ['#ff4757', '#f6d57a'];
    spawnParticles(pt.x, pt.y, 5, colsArr, 0.65);
    if (Supis.sound) Supis.sound.play('ranjau-flag', cell.flagged ? 1.05 : 0.85);
    updateHud();
    return true;
  }

  function activateRadar() {
    if (!shell || shell.state !== 'playing') return false;
    if (radars <= 0) {
      if (Supis.sound) Supis.sound.play('error');
      return false;
    }

    // Bila papan belum dibuka sama sekali, buka dulu sel aman di kursor agar sonar punya medan nyata
    if (!generated) {
      let sr = cursorR;
      let sc = cursorC;
      if (!inBounds(sr, sc) || grid[sr][sc].coral) {
        outer: for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (!grid[r][c].coral) {
              sr = r;
              sc = c;
              break outer;
            }
          }
        }
      }
      generateBoard(sr, sc);
    }

    // Cari ranjau belum ditandai yang paling membantu (utamakan yang berbatasan dengan sel terbuka)
    const frontierMines = [];
    const hiddenMines = [];
    const hiddenSafe = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.coral || cell.revealed) continue;
        if (cell.mine && !cell.flagged) {
          hiddenMines.push(cell);
          let touchesRev = false;
          forNeighbors(r, c, (nb) => {
            if (nb.revealed) touchesRev = true;
          });
          if (touchesRev) frontierMines.push(cell);
        } else if (!cell.mine && !cell.flagged) {
          hiddenSafe.push(cell);
        }
      }
    }

    let target = null;
    const pickClosest = (list) => {
      let best = list[0];
      let bestD = 1e9;
      for (const item of list) {
        const d = (item.r - cursorR) * (item.r - cursorR) + (item.c - cursorC) * (item.c - cursorC);
        if (d < bestD) {
          bestD = d;
          best = item;
        }
      }
      return best;
    };

    if (frontierMines.length > 0) {
      target = pickClosest(frontierMines);
    } else if (hiddenMines.length > 0) {
      target = pickClosest(hiddenMines);
    } else if (hiddenSafe.length > 0) {
      target = pickClosest(hiddenSafe);
    }

    if (!target) return false;

    radars--;
    radarsUsed++;

    // Sorot zona pindai 3×3 di sekitar sel target
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = target.r + dr;
        const nc = target.c + dc;
        if (inBounds(nr, nc) && !grid[nr][nc].coral) {
          grid[nr][nc].sonarGlow = 2.2;
        }
      }
    }

    const pt = cellCenter(target.r, target.c);
    spawnWave(pt.x, pt.y, layout.cell * 3.1, 0.78);
    const skin = getSkin();
    spawnParticles(pt.x, pt.y, 14, skin ? skin.palette.sparkColors : ['#3ef0d0', '#ffffff'], 1.0);
    if (Supis.sound) Supis.sound.play('ranjau-sonar');

    if (target.mine) {
      target.flagged = true;
      target.disarmed = true;
      flaggedCount++;
      cursorR = target.r;
      cursorC = target.c;
      spawnPopup(pt.x, pt.y - 10, 'SONAR: RANJAU!', '#3ef0d0');
      updateHud();
    } else {
      // Semua ranjau sudah ditandai: buka 1 sel aman agar sonar tetap bermanfaat
      const opened = floodReveal(target.r, target.c);
      cursorR = target.r;
      cursorC = target.c;
      spawnPopup(pt.x, pt.y - 10, 'SONAR: AMAN!', '#3ef0d0');
      if (opened > 0) {
        awardDigScore(opened, target.r, target.c, false);
        checkVictory();
      }
    }
    return true;
  }

  function pointInRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function pointToCell(x, y) {
    const c = Math.floor((x - layout.ox) / layout.cell);
    const r = Math.floor((y - layout.oy) / layout.cell);
    if (inBounds(r, c)) return { r, c };
    return null;
  }

  function handlePointerDown(e) {
    if (!shell || shell.state !== 'playing') return;
    const pt = view.toLogical(e);

    // Cek tombol alat bawah kanvas
    if (pointInRect(pt.x, pt.y, TOOL_BTNS.dig)) {
      pressedBtn = 'dig';
      toolMode = 'dig';
      if (Supis.sound) Supis.sound.play('click');
      return;
    }
    if (pointInRect(pt.x, pt.y, TOOL_BTNS.flag)) {
      pressedBtn = 'flag';
      toolMode = 'flag';
      if (Supis.sound) Supis.sound.play('click');
      return;
    }
    if (pointInRect(pt.x, pt.y, TOOL_BTNS.radar)) {
      pressedBtn = 'radar';
      activateRadar();
      return;
    }

    const hit = pointToCell(pt.x, pt.y);
    if (!hit) return;
    cursorR = hit.r;
    cursorC = hit.c;

    // Klik kanan langsung pasang/lepas bendera
    if (e.button === 2) {
      toggleFlag(hit.r, hit.c);
      return;
    }

    const cell = grid[hit.r][hit.c];
    if (cell.revealed && cell.adj > 0) {
      chordCell(hit.r, hit.c);
    } else if (toolMode === 'flag') {
      toggleFlag(hit.r, hit.c);
    } else {
      digCell(hit.r, hit.c);
    }
  }

  function handlePointerMove(e) {
    const pt = view.toLogical(e);
    const hit = pointToCell(pt.x, pt.y);
    if (hit) {
      hoverR = hit.r;
      hoverC = hit.c;
    } else {
      hoverR = -1;
      hoverC = -1;
    }
  }

  function handlePointerUp() {
    pressedBtn = '';
  }

  function handleKey(code, info) {
    if (!shell || shell.state !== 'playing') return false;
    if (code === 'ArrowUp' || code === 'KeyW') {
      cursorR = (cursorR - 1 + rows) % rows;
      return true;
    }
    if (code === 'ArrowDown' || code === 'KeyS') {
      cursorR = (cursorR + 1) % rows;
      return true;
    }
    if (code === 'ArrowLeft' || code === 'KeyA') {
      cursorC = (cursorC - 1 + cols) % cols;
      return true;
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      cursorC = (cursorC + 1) % cols;
      return true;
    }
    if (info && info.repeat) return false;

    if (code === 'Enter' || code === 'Space') {
      digCell(cursorR, cursorC);
      return true;
    }
    if (code === 'KeyF') {
      toggleFlag(cursorR, cursorC);
      return true;
    }
    if (code === 'KeyR') {
      activateRadar();
      return true;
    }
    return false;
  }

  function update(dt) {
    animTime += dt;
    if (shell && shell.state === 'playing') {
      elapsed += dt;
    }

    if (streakTimer > 0) {
      streakTimer = Math.max(0, streakTimer - dt);
      if (streakTimer === 0) streak = 0;
    }
    if (shake > 0) shake = Math.max(0, shake - dt);
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.6);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        if (cell.pop > 0) cell.pop = Math.max(0, cell.pop - dt * 3.2);
        if (cell.sonarGlow > 0) cell.sonarGlow = Math.max(0, cell.sonarGlow - dt);
        if (cell.chordFlash > 0) cell.chordFlash = Math.max(0, cell.chordFlash - dt * 2.2);
      }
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
      p.vy += 120 * dt;
      p.rot += p.vrot * dt;
      p.alpha = Math.min(1, p.life / (p.maxLife * 0.6));
    }

    for (let i = waves.length - 1; i >= 0; i--) {
      const wv = waves[i];
      wv.t += dt;
      if (wv.t >= wv.duration) {
        waves.splice(i, 1);
        continue;
      }
      const f = wv.t / wv.duration;
      wv.r = 8 + (wv.maxR - 8) * (1 - (1 - f) * (1 - f));
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.t += dt;
      pop.y -= 28 * dt;
      if (pop.t >= pop.duration) popups.splice(i, 1);
    }
  }

  function drawTopBar(ctx, skin, th) {
    const lv = LEVELS[levelIndex];
    // Panel status atas
    roundedRect(ctx, 16, 12, W - 32, 62, 12);
    ctx.fillStyle = 'rgba(6, 20, 34, 0.84)';
    ctx.fill();
    ctx.strokeStyle = th.brass;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Nama Sektor & Timer
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = th.brassBright;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('SEKTOR ' + (levelIndex + 1) + ' · ' + lv.name.toUpperCase(), 28, 30);

    // Indikator waktu di kanan atas
    ctx.textAlign = 'right';
    ctx.fillStyle = th.accent;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(Supis.formatTime(elapsed), W - 28, 30);

    // Lencana Pelindung Hati / Streak / Peti
    ctx.textAlign = 'left';
    ctx.font = '600 11.5px system-ui, sans-serif';
    let infoX = 28;
    const infoY = 53;
    const progressPct = totalSafe > 0 ? Math.round((revealedSafe / totalSafe) * 100) : 0;

    // Progress bar kecil
    const barW = 132;
    const barH = 9;
    roundedRect(ctx, infoX, infoY - 4.5, barW, barH, 4.5);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    if (progressPct > 0) {
      roundedRect(ctx, infoX, infoY - 4.5, Math.max(8, (barW * progressPct) / 100), barH, 4.5);
      ctx.fillStyle = th.accent;
      ctx.fill();
    }
    ctx.fillStyle = th.textMain;
    ctx.fillText(progressPct + '%', infoX + barW + 8, infoY);
    infoX += barW + 46;

    if (totalChests > 0) {
      ctx.fillStyle = '#ffd452';
      ctx.fillText('Peti ' + chestsFound + '/' + totalChests, infoX, infoY);
      infoX += 68;
    }

    if (shields > 0) {
      ctx.fillStyle = '#5cf2d6';
      ctx.fillText('♥ Pelindung', infoX, infoY);
    }

    // Pengali Streak di kanan bawah panel atas
    if (streak >= 2 && streakTimer > 0) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd452';
      ctx.font = '700 12.5px system-ui, sans-serif';
      ctx.fillText('STREAK ×' + streakMultiplier(), W - 28, infoY);
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = th.textDim;
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText(diff.label, W - 28, infoY);
    }
  }

  function drawToolPanel(ctx, th, time) {
    const drawBtn = (rect, opts) => {
      const active = opts.active;
      const disabled = opts.disabled;
      const down = opts.down;
      const y = rect.y + (down ? 2 : 0);

      ctx.save();
      roundedRect(ctx, rect.x, y, rect.w, rect.h, 12);
      if (disabled) {
        ctx.fillStyle = 'rgba(10, 26, 42, 0.58)';
      } else if (active) {
        const g = ctx.createLinearGradient(rect.x, y, rect.x, y + rect.h);
        g.addColorStop(0, opts.hiColor || th.accent);
        g.addColorStop(1, opts.loColor || '#0d6b73');
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = 'rgba(9, 30, 48, 0.9)';
      }
      ctx.fill();

      ctx.lineWidth = active ? 2.4 : 1.5;
      ctx.strokeStyle = disabled ? 'rgba(140, 175, 195, 0.28)' : active ? '#ffffff' : th.brass;
      ctx.stroke();

      // Ikon mini + label + tombol pintas
      const cx = rect.x + rect.w / 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = disabled ? 'rgba(180, 205, 220, 0.45)' : active ? '#041a24' : th.textMain;
      ctx.font = '800 14px system-ui, sans-serif';
      ctx.fillText(opts.title, cx, y + 29);

      ctx.font = '600 11.5px system-ui, sans-serif';
      ctx.fillStyle = disabled ? 'rgba(160, 190, 205, 0.4)' : active ? '#062634' : th.brassBright;
      ctx.fillText(opts.sub, cx, y + 51);

      // Denyut radar siap pakai
      if (opts.pulse && !disabled) {
        const p = 0.35 + 0.35 * Math.sin(time * 5);
        ctx.strokeStyle = th.accent;
        ctx.globalAlpha = p;
        ctx.lineWidth = 2;
        roundedRect(ctx, rect.x - 2, y - 2, rect.w + 4, rect.h + 4, 14);
        ctx.stroke();
      }
      ctx.restore();
    };

    drawBtn(TOOL_BTNS.dig, {
      title: 'GALI',
      sub: 'Spasi · Klik',
      active: toolMode === 'dig',
      down: pressedBtn === 'dig',
      hiColor: th.accent,
      loColor: '#13858a',
    });

    drawBtn(TOOL_BTNS.flag, {
      title: 'BENDERA',
      sub: 'F · ' + flaggedCount + '/' + totalMines,
      active: toolMode === 'flag',
      down: pressedBtn === 'flag',
      hiColor: '#ff7a7a',
      loColor: '#c42b3b',
    });

    drawBtn(TOOL_BTNS.radar, {
      title: 'SONAR',
      sub: radars > 0 ? 'R · Sisa ×' + radars : 'Habis',
      active: false,
      disabled: radars <= 0,
      down: pressedBtn === 'radar',
      pulse: radars > 0 && generated,
    });
  }

  function render(time) {
    if (!view) return;
    const ctx = view.ctx;
    const skin = getSkin();
    const th = skin ? skin.palette : {
      accent: '#3ef0d0',
      brass: '#d8b25c',
      brassBright: '#f6d57a',
      boardBg: '#061524',
      boardBorder: '#d8b25c',
      textMain: '#eef9fc',
      textDim: '#8ab8ce',
      numColors: ['', '#53d8ff', '#4ce69e', '#ff6e7a', '#b68cff', '#ffb85c', '#3ef0d0', '#f598d8', '#dcebf5'],
    };
    const t = typeof time === 'number' ? time : animTime;

    ctx.save();
    if (shake > 0 && !Supis.reducedMotion) {
      const mag = shake * 12;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Latar sonar / peta kuno / siber / emas
    if (skin) {
      skin.drawBackground(ctx, W, H, t, Supis.reducedMotion);
    } else {
      ctx.fillStyle = '#081b2e';
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Panel informasi sektor atas
    drawTopBar(ctx, skin, th);

    // 3. Bingkai papan ekspedisi + koordinat maritim
    const framePad = 8;
    roundedRect(
      ctx,
      layout.ox - 22,
      layout.oy - 22,
      layout.bw + 22 + framePad,
      layout.bh + 22 + framePad,
      12
    );
    ctx.fillStyle = th.boardBg;
    ctx.fill();
    ctx.strokeStyle = th.boardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Label koordinat kolom (A..J) dan baris (1..11)
    ctx.fillStyle = th.textDim;
    ctx.font = '700 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let c = 0; c < cols; c++) {
      const ch = String.fromCharCode(65 + c);
      ctx.fillText(ch, layout.ox + (c + 0.5) * layout.cell, layout.oy - 11);
    }
    for (let r = 0; r < rows; r++) {
      ctx.fillText(String(r + 1), layout.ox - 11, layout.oy + (r + 0.5) * layout.cell);
    }

    // 4. Gambar seluruh ubin grid
    const numFont = '800 ' + Math.max(13, Math.round(layout.cell * 0.54)) + 'px system-ui, sans-serif';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = grid[r][c];
        const x = layout.ox + c * layout.cell;
        const y = layout.oy + r * layout.cell;
        const cx = x + layout.cell / 2;
        const cy = y + layout.cell / 2;

        if (cell.coral) {
          if (skin) skin.drawCoral(ctx, x, y, layout.cell, t, cell.seed);
          continue;
        }

        if (!cell.revealed) {
          if (skin) {
            skin.drawTileHidden(ctx, x, y, layout.cell, t, {
              hover: (r === hoverR && c === hoverC) || (r === cursorR && c === cursorC),
              sonarGlow: cell.sonarGlow,
            });
          }
          if (cell.flagged && skin) {
            skin.drawFlag(ctx, cx, cy, layout.cell, t);
          }
        } else {
          if (skin) {
            skin.drawTileRevealed(ctx, x, y, layout.cell, t, {
              exploded: cell.exploded,
              pop: cell.pop,
              chordFlash: cell.chordFlash,
            });
          }
          if (cell.mine) {
            if (skin) skin.drawMine(ctx, cx, cy, layout.cell, t, cell.exploded);
          } else if (cell.chest) {
            if (skin) skin.drawChest(ctx, cx, cy, layout.cell, t, cell.chestOpened);
            if (cell.adj > 0) {
              // Tampilkan angka kecil kontras di pojok atas peti agar deduksi tetap 100% terbaca
              ctx.fillStyle = 'rgba(6, 18, 30, 0.85)';
              ctx.beginPath();
              ctx.arc(x + layout.cell - 9, y + 9, 7.5, 0, TAU);
              ctx.fill();
              ctx.fillStyle = th.numColors[cell.adj] || '#ffffff';
              ctx.font = '800 10.5px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(String(cell.adj), x + layout.cell - 9, y + 9.5);
            }
          } else if (cell.adj > 0) {
            ctx.fillStyle = th.numColors[cell.adj] || '#ffffff';
            ctx.font = numFont;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(cell.adj), cx, cy + 1);
          }
        }
      }
    }

    // 5. Kursor bidik sonar (keyboard & sentuh aktif)
    if (shell && shell.state === 'playing' && inBounds(cursorR, cursorC)) {
      const cx = layout.ox + cursorC * layout.cell;
      const cy = layout.oy + cursorR * layout.cell;
      const pulse = 0.65 + 0.35 * Math.sin(t * 7);
      ctx.save();
      ctx.strokeStyle = toolMode === 'flag' ? '#ff7a7a' : th.accent;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 2.4;
      roundedRect(ctx, cx + 1.5, cy + 1.5, layout.cell - 3, layout.cell - 3, 5);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Gelombang Radar Sonar & Chord
    if (skin) {
      for (const wv of waves) {
        const alpha = Math.max(0, 1 - wv.t / wv.duration);
        skin.drawRadarWave(ctx, wv.x, wv.y, wv.r, alpha, t);
      }
      for (const p of particles) {
        skin.drawParticle(ctx, p);
      }
    }

    // 7. Teks melayang skor / bonus / radar
    for (const pop of popups) {
      const alpha = Math.max(0, 1 - pop.t / pop.duration);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 13.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(4, 14, 24, 0.8)';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // 8. Kilatan dampak (ledakan / pelindung)
    if (flashAlpha > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    // 9. Panel Alat Bawah Kanvas (Gali / Bendera / Radar Sonar)
    drawToolPanel(ctx, th, t);

    ctx.restore();
  }

  // Mount game ke shell Supis
  shell = Supis.mount({
    id: 'taktik-ranjau',
    hud: [
      { id: 'level', label: 'Level', value: '1/20' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'mines', label: 'Ranjau', value: 6 },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Taktik Ranjau',
      text: 'Pindai peta sonar, tandai ranjau laut, dan bersihkan 20 sektor samudra. Klik pertama selalu 100% aman!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Samudra Dalam' },
        ],
      },
    ],
    campaign: LEVELS,
    onStart({ options, level }) {
      setupLevel(level || shell.level || 1, (options && options.diff) || shell.options.diff || 'normal');
    },
    onReady() {
      setupLevel(shell.level || 1, shell.options.diff || 'normal');
    },
    onPause() {
      pressedBtn = '';
    },
    onResume() {
      pressedBtn = '';
    },
  });

  view = Supis.canvas(shell.stage, W, H, 'Arena Taktik Ranjau');
  view.canvas.style.touchAction = 'none';
  view.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  view.canvas.addEventListener('pointerdown', handlePointerDown);
  view.canvas.addEventListener('pointermove', handlePointerMove);
  view.canvas.addEventListener('pointerup', handlePointerUp);
  view.canvas.addEventListener('pointercancel', handlePointerUp);

  shell.onKey(handleKey);
  shell.loop(update, render);
  /* ---------- AI ---------- */

  // Hanya memakai yang terlihat: angka yang sudah terbuka, bendera, dan jumlah ranjau.
  const brain = { grid: null, wait: 0, goal: null };

  /** { safe, mines, risk }: kotak yang pasti aman, pasti ranjau, dan perkiraan bahaya kotak lain di tepi. */
  function deduce(useSubsets) {
    const safe = new Set();
    const mines = new Set();
    const risk = new Map();
    const clues = [];
    for (const cell of grid.flat()) {
      if (!cell.revealed || cell.coral || !cell.adj) continue;
      const hidden = [];
      let need = cell.adj;
      forNeighbors(cell.r, cell.c, (nb) => {
        if (nb.flagged) need--;
        else if (!nb.coral && !nb.revealed) hidden.push(nb);
      });
      if (hidden.length) clues.push({ hidden, need });
    }
    for (let changed = true; changed;) {
      const before = safe.size + mines.size;
      for (const clue of clues) {
        clue.need -= clue.hidden.filter((cell) => mines.has(cell)).length;
        clue.hidden = clue.hidden.filter((cell) => !mines.has(cell) && !safe.has(cell));
        if (clue.need <= 0) for (const cell of clue.hidden) safe.add(cell);
        else if (clue.need === clue.hidden.length) for (const cell of clue.hidden) mines.add(cell);
      }
      changed = safe.size + mines.size > before;
      if (changed || !useSubsets) continue;
      for (const a of clues) {
        for (const b of clues) {
          if (!a.hidden.length || b.hidden.length <= a.hidden.length || !a.hidden.every((cell) => b.hidden.includes(cell))) continue;
          const rest = b.hidden.filter((cell) => !a.hidden.includes(cell));
          if (b.need === a.need) for (const cell of rest) safe.add(cell);
          else if (b.need - a.need === rest.length) for (const cell of rest) mines.add(cell);
        }
      }
      changed = safe.size + mines.size > before;
    }
    for (const { hidden, need } of clues) for (const cell of hidden) risk.set(cell, Math.max(risk.get(cell) || 0, need / hidden.length));
    return { safe, mines, risk };
  }

  function pickAction(ai) {
    const hidden = grid.flat().filter((cell) => !cell.coral && !cell.revealed && !cell.flagged);
    const any = (list) => list[Math.floor(ai.rand() * list.length)];
    if (!revealedSafe) return { cell: grid[cursorR][cursorC], act: digCell };
    if (ai.rand() < (1 - ai.skill) ** 2 * 0.16) return { cell: any(hidden), act: digCell }; // salah hitung
    const { safe, mines, risk } = deduce(ai.level !== 'easy');
    const near = (list) => [...list].sort((a, b) => Math.hypot(a.r - cursorR, a.c - cursorC) - Math.hypot(b.r - cursorR, b.c - cursorC))[0];
    if (mines.size && ai.rand() < 0.3) return { cell: near(mines), act: toggleFlag };
    if (safe.size) return { cell: near(safe), act: digCell };
    if (radars > 0 && ai.level !== 'easy') return { act: activateRadar };
    const elsewhere = (totalMines - flaggedCount - mines.size) / Math.max(1, hidden.length - mines.size);
    let best = null;
    for (const cell of hidden) {
      if (mines.has(cell)) continue;
      const value = (risk.has(cell) ? risk.get(cell) : elsewhere) + ai.rand() * (1 - ai.skill) * 0.4;
      if (!best || value < best.value) best = { cell, value, act: digCell };
    }
    return best;
  }

  shell.bot((dt, ai) => {
    if (brain.grid !== grid) Object.assign(brain, { grid, wait: 0.8, goal: null });
    brain.wait -= dt;
    if (brain.wait > 0) return;
    if (!brain.goal) {
      brain.goal = pickAction(ai);
      brain.wait = (4.2 - 3.8 * ai.skill) * (0.6 + 0.8 * ai.rand());
      return;
    }
    const { cell, act } = brain.goal;
    if (cell && (cell.r !== cursorR || cell.c !== cursorC)) {
      cursorR += Math.sign(cell.r - cursorR);
      cursorC += Math.sign(cell.c - cursorC);
      brain.wait = 0.07;
      return;
    }
    brain.goal = null;
    act(cursorR, cursorC);
  });

  shell.ready();
})();
