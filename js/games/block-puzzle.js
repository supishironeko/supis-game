/* Block Puzzle: susun balok bermotif ubin tegel di papan 8x8, baris dan kolom yang penuh hilang.
   Bagian atas berisi logika murni, bagian bawah keadaan ronde, simpanan, input, dan gambar. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { sound, reducedMotion } = Supis;

  /* ---------- Aturan dan angka ---------- */

  const ID = 'block-puzzle';
  const SIZE = 8;
  const CELLS = SIZE * SIZE;
  const TRAY = 3;

  const POINT_PER_CELL = 1;
  const POINT_PER_LINE = 10; // garis ke-n dalam satu langkah bernilai n kali lipat: 10, 30, 60, 100, ...
  const CLEAN_BONUS = 100; // papan benar-benar kosong

  // Makin lama ronde berjalan, balok besar makin sering dan jaminan "muat semua" makin jarang.
  const PRESSURE_MOVES = 200; // langkah sampai tekanan penuh
  const LEAST_MERCY = 0.4; // peluang jaminan itu masih berlaku saat tekanan penuh
  const HEAVINESS = { 1: -0.8, 2: -0.7, 3: -0.5, 4: 0, 5: 0.6, 6: 0.8, 9: 1.4 }; // perubahan peluang per ukuran balok

  const DEAL_TRIES = 40; // jumlah undian balok sebelum menyerah mencari yang muat semua
  const DEAL_BUDGET_MS = 8;
  const NODE_LIMIT = 3000; // batas langkah pencarian untuk satu undian

  /* ---------- Logika murni: papan = array 64 angka, 0 kosong, lainnya nomor warna ubin ---------- */

  // glaze: nomor warna di GLAZES. weight: peluang muncul satu keluarga, dibagi rata ke semua arahnya.
  const FAMILIES = [
    { glaze: 1, weight: 3, art: ['X'] },
    { glaze: 1, weight: 6, art: ['XX'] },
    { glaze: 1, weight: 8, art: ['XXX'] },
    { glaze: 1, weight: 7, art: ['XXXX'] },
    { glaze: 1, weight: 6, art: ['XXXXX'] },
    { glaze: 2, weight: 8, art: ['XX', 'XX'] },
    { glaze: 2, weight: 7, art: ['XXX', 'XXX', 'XXX'] },
    { glaze: 3, weight: 9, art: ['XXX', 'XXX'] },
    { glaze: 4, weight: 7, art: ['XX', 'X.'] },
    { glaze: 5, weight: 8, art: ['XXX', 'X..', 'X..'] },
    { glaze: 6, weight: 12, art: ['XXX', 'X..'] },
    { glaze: 7, weight: 9, art: ['XXX', '.X.'] },
    { glaze: 8, weight: 8, art: ['XX.', '.XX'] },
  ];

  const turn = (art) => Array.from(art[0], (_, col) => art.map((row) => row[col]).reverse().join(''));
  const mirror = (art) => art.map((row) => Array.from(row).reverse().join(''));

  /** Semua arah yang berbeda dari satu bentuk, termasuk cerminannya. */
  function orientations(art) {
    const seen = new Map();
    for (let side of [art, mirror(art)]) {
      for (let i = 0; i < 4; i++) {
        seen.set(side.join('/'), side);
        side = turn(side);
      }
    }
    return [...seen.values()];
  }

  /** Kumpulan petak sebagai dua angka 32 bit (baris 0-3 dan 4-7), supaya cek muat cukup satu operasi. */
  function maskOf(indexes) {
    const mask = { lo: 0, hi: 0 };
    for (const i of indexes) {
      if (i < 32) mask.lo |= 1 << i;
      else mask.hi |= 1 << (i - 32);
    }
    return mask;
  }

  function makeShape(art, family, weight) {
    const parts = [];
    art.forEach((line, row) => {
      for (let col = 0; col < line.length; col++) if (line[col] === 'X') parts.push({ row, col });
    });
    const shape = { rows: art.length, cols: art[0].length, parts, size: parts.length, glaze: family.glaze, weight, spots: [] };
    for (let row = 0; row + shape.rows <= SIZE; row++) {
      for (let col = 0; col + shape.cols <= SIZE; col++) {
        const mask = maskOf(parts.map((part) => (row + part.row) * SIZE + col + part.col));
        shape.spots.push({ row, col, lo: mask.lo, hi: mask.hi });
      }
    }
    return shape;
  }

  // Urutan daftar ini dipakai di simpanan. Bila berubah, naikkan SAVE_VERSION.
  const SHAPES = FAMILIES.flatMap((family) => {
    const all = orientations(family.art);
    return all.map((art) => makeShape(art, family, family.weight / all.length));
  });

  // 8 baris lalu 8 kolom
  const LINES = Array.from({ length: SIZE * 2 }, (_, n) => {
    const isRow = n < SIZE;
    const cells = Array.from({ length: SIZE }, (_, i) => (isRow ? n * SIZE + i : i * SIZE + n - SIZE));
    const { lo, hi } = maskOf(cells);
    return { isRow, at: n % SIZE, cells, lo, hi };
  });

  const maskOfBoard = (board) => maskOf(board.flatMap((glaze, i) => (glaze ? i : [])));
  const isFree = (mask, spot) => (mask.lo & spot.lo) === 0 && (mask.hi & spot.hi) === 0;
  const fitsAnywhere = (mask, shape) => shape.spots.some((spot) => isFree(mask, spot));
  const spotAt = (shape, row, col) => shape.spots[row * (SIZE - shape.cols + 1) + col];

  function fullLines(mask) {
    return LINES.filter((line) => (mask.lo & line.lo) === line.lo && (mask.hi & line.hi) === line.hi);
  }

  /** Papan setelah balok ditaruh dan semua garis penuh dihapus bersamaan. Papan lama tidak diubah. */
  function applyMove(board, shape, spot) {
    const next = board.slice();
    for (const part of shape.parts) next[(spot.row + part.row) * SIZE + spot.col + part.col] = shape.glaze;
    const lines = fullLines(maskOfBoard(next));
    const cleared = new Set(lines.flatMap((line) => line.cells));
    const filled = next.slice();
    for (const i of cleared) next[i] = 0;
    return { board: next, filled, lines, cleared, isClean: next.every((glaze) => glaze === 0) };
  }

  /** combo: jumlah langkah beruntun yang menghapus garis, termasuk langkah ini. */
  function pointsFor(size, lines, combo, isClean) {
    const linePoints = (POINT_PER_LINE * lines * (lines + 1)) / 2;
    return size * POINT_PER_CELL + linePoints * combo + (isClean ? CLEAN_BONUS : 0);
  }

  /** Undi satu bentuk sesuai bobotnya. pressure: 0 di awal ronde sampai 1. */
  function pickShape(shapes, pressure) {
    const weightOf = (shape) => shape.weight * (1 + HEAVINESS[shape.size] * pressure);
    let at = Math.random() * shapes.reduce((sum, shape) => sum + weightOf(shape), 0);
    for (const shape of shapes) {
      at -= weightOf(shape);
      if (at < 0) return shape;
    }
    return shapes[shapes.length - 1];
  }

  /** Apakah semua balok bisa ditaruh dalam suatu urutan? budget.nodes membatasi lamanya pencarian. */
  function canPlaceAll(mask, shapes, budget) {
    return shapes.some((shape, index) => {
      if (shapes.indexOf(shape) !== index) return false; // bentuk kembar cukup dicoba sekali
      if (shapes.length === 1) return fitsAnywhere(mask, shape);
      const rest = shapes.filter((_, i) => i !== index);
      return shape.spots.some((spot) => {
        if (!isFree(mask, spot) || budget.nodes-- <= 0) return false;
        const next = { lo: mask.lo | spot.lo, hi: mask.hi | spot.hi };
        const lines = fullLines(next);
        for (const line of lines) {
          next.lo &= ~line.lo;
          next.hi &= ~line.hi;
        }
        return canPlaceAll(next, rest, budget);
      });
    });
  }

  /** Tiga balok baru yang sebisa mungkin muat semua dalam suatu urutan. Paling tidak satu pasti muat. */
  function dealTrio(board, moves) {
    const mask = maskOfBoard(board);
    const pressure = Math.min(1, moves / PRESSURE_MOVES);
    const draw = () => Array.from({ length: TRAY }, () => pickShape(SHAPES, pressure));
    const isMerciful = Math.random() < 1 - pressure * (1 - LEAST_MERCY);
    const deadline = performance.now() + DEAL_BUDGET_MS;
    let trio = draw();
    for (let i = 1; isMerciful && i < DEAL_TRIES && performance.now() < deadline; i++) {
      if (canPlaceAll(mask, trio, { nodes: NODE_LIMIT })) return trio;
      trio = draw();
    }
    if (!trio.some((shape) => fitsAnywhere(mask, shape))) {
      const fitting = SHAPES.filter((shape) => fitsAnywhere(mask, shape));
      trio[Math.floor(Math.random() * TRAY)] = pickShape(fitting, pressure);
    }
    return trio;
  }

  /** Posisi muat yang paling dekat dengan (row, col) pecahan, atau null bila lebih jauh dari limit petak. */
  function nearestSpot(mask, spots, row, col, limit) {
    let best = null;
    let bestDistance = limit;
    for (const spot of spots) {
      const distance = Math.hypot(spot.row - row, spot.col - col);
      if (distance < bestDistance && isFree(mask, spot)) {
        best = spot;
        bestDistance = distance;
      }
    }
    return best;
  }

  /* ---------- Tampilan: ukuran dan waktu ---------- */

  const LAYOUTS = {
    portrait: {
      w: 480,
      h: 680,
      cell: 54,
      board: { x: 24, y: 24 },
      trayCell: 27,
      slots: [0, 1, 2].map((i) => ({ x: 14 + i * 155, y: 484, w: 142, h: 178 })),
    },
    landscape: {
      w: 760,
      h: 520,
      cell: 58,
      board: { x: 28, y: 28 },
      trayCell: 29,
      slots: [0, 1, 2].map((i) => ({ x: 522, y: 18 + i * 166, w: 220, h: 152 })),
    },
  };
  const PANEL_PAD = 10; // tepi bingkai papan

  const LIFT_CSS = 58; // jarak balok di atas jari, dalam piksel layar
  const DRAG_START_CSS = 7; // gerakan yang lebih kecil dari ini dianggap ketukan
  const SNAP = 0.95; // jarak tempel terjauh saat menyeret, dalam petak
  const SNAP_STICKY = 0.12; // bayangan baru harus sedekat ini lebih dekat, supaya tidak bergetar di perbatasan
  const EDGE_ROOM = 12;

  const GROW_TIME = 0.09;
  const GLIDE_TIME = 0.2;
  const LAND_TIME = 0.14;
  const DEAL_TIME = 0.24;
  const DEAL_GAP = 0.06;
  const POP_TIME = 0.3;
  const POP_WAVE = 0.028; // jeda tambahan per petak dari tempat balok ditaruh
  const FLOAT_TIME = 1.1;
  const STUCK_TIME = 1.6;
  const STUCK_ROW = 0.06; // papan berubah abu-abu baris demi baris

  sound.define({
    'block:pick': [['triangle', 420, 560, 0.05, 0.22, 0]],
    'block:place': [['noise', 1500, 420, 0.04, 0.34, 0], ['triangle', 247, 185, 0.09, 0.4, 0]],
    'block:clear': [
      ['noise', 3600, 1400, 0.12, 0.26, 0],
      ['triangle', 523, 523, 0.09, 0.34, 0],
      ['triangle', 659, 659, 0.09, 0.34, 0.07],
      ['triangle', 784, 784, 0.2, 0.34, 0.14],
    ],
    'block:clean': [
      ['square', 784, 784, 0.08, 0.11, 0.24],
      ['square', 1047, 1047, 0.08, 0.11, 0.32],
      ['square', 1319, 1319, 0.08, 0.11, 0.4],
      ['square', 1568, 1568, 0.26, 0.11, 0.48],
    ],
    'block:bad': [['triangle', 196, 147, 0.13, 0.36, 0]],
    'block:full': [['triangle', 294, 277, 0.2, 0.3, 0], ['triangle', 220, 196, 0.36, 0.3, 0.2]],
  });

  /* ---------- Warna, diturunkan dari tokens.css ---------- */

  const css = getComputedStyle(document.body);
  const token = (name) => css.getPropertyValue(name).trim();

  /** Campur dua warna #rrggbb. t = 0 memberi a, t = 1 memberi b. */
  function mix(a, b, t) {
    let out = '#';
    for (let i = 1; i < 7; i += 2) {
      const from = parseInt(a.slice(i, i + 2), 16);
      const to = parseInt(b.slice(i, i + 2), 16);
      out += Math.round(from + (to - from) * t).toString(16).padStart(2, '0');
    }
    return out;
  }

  const GAME = token('--game');
  const DARK = token('--game-on');
  const CREAM = token('--game-tint');
  const COLOR = {
    wall: GAME,
    wallMark: mix(GAME, DARK, 0.07),
    dark: DARK,
    deep: token('--game-deep'),
    panel: CREAM,
    well: mix(CREAM, GAME, 0.2),
    wellEdge: mix(CREAM, token('--game-deep'), 0.32),
    slot: mix(CREAM, GAME, 0.1),
    bad: token('--bad'),
    paper: '#fffaf2',
  };

  // Tiap warna punya motif tegel sendiri, jadi tetap terbedakan tanpa melihat warnanya.
  const GREY = 9;
  const GLAZES = [
    null,
    { base: '#3f66a8', art: 'rings' }, // nila
    { base: '#cf4530', art: 'diamond' }, // bata
    { base: '#f2bb32', art: 'flower' }, // kunyit
    { base: '#2ba398', art: 'halves' }, // toska
    { base: '#96407a', art: 'cross' }, // manggis
    { base: '#f0802a', art: 'star' }, // jeruk
    { base: '#64993f', art: 'leaf' }, // daun
    { base: '#80503a', art: 'dots' }, // kopi
    { base: '#a99d92', art: 'none' }, // ubin mati, dipakai saat Game Over
  ].map((glaze) => glaze && {
    ...glaze,
    edge: mix(glaze.base, DARK, 0.42),
    tone: mix(glaze.base, DARK, 0.17),
    shine: mix(glaze.base, '#ffffff', 0.42),
  });

  const DISPLAY = '"Bungee", "Arial Black", sans-serif';
  const BODY = '"Lexend", system-ui, sans-serif';

  /* ---------- Gambar satu ubin, disiapkan sekali per ukuran ---------- */

  const UNIT = 64; // satu ubin digambar di kotak 64 x 64

  function roundedBox(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function polygon(g, points) {
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.closePath();
    g.fill();
  }

  function dot(g, x, y, r) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // Motif nada senada, titik tengahnya (0, 0) dan tepinya sekitar 28.
  const ARTS = {
    none() {},
    rings(g) {
      g.lineWidth = 6;
      for (const [x, y] of [[-30, -30], [30, -30], [30, 30], [-30, 30]]) {
        g.beginPath();
        g.arc(x, y, 20, 0, Math.PI * 2);
        g.stroke();
      }
    },
    diamond(g, tone, base) {
      polygon(g, [0, -24, 24, 0, 0, 24, -24, 0]);
      g.fillStyle = base;
      polygon(g, [0, -12, 12, 0, 0, 12, -12, 0]);
    },
    flower(g) {
      for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2);
        g.beginPath();
        g.moveTo(2, 2);
        g.quadraticCurveTo(24, 2, 23, 23);
        g.quadraticCurveTo(2, 24, 2, 2);
        g.fill();
      }
    },
    halves(g) {
      polygon(g, [-32, 32, 32, 32, 32, -32]);
    },
    cross(g) {
      g.fillRect(-5, -32, 10, 64);
      g.fillRect(-32, -5, 64, 10);
    },
    star(g) {
      polygon(g, [0, -26, 6, -6, 26, 0, 6, 6, 0, 26, -6, 6, -26, 0, -6, -6]);
    },
    leaf(g) {
      g.beginPath();
      g.moveTo(-22, 22);
      g.quadraticCurveTo(-24, -20, 22, -22);
      g.quadraticCurveTo(24, 20, -22, 22);
      g.fill();
    },
    dots(g) {
      for (const [x, y] of [[-15, -15], [15, -15], [15, 15], [-15, 15], [0, 0]]) dot(g, x, y, 5.5);
    },
  };

  /** Ubin keramik: badan gelap di bawah, permukaan berwarna, garis kilap tegas di tepi atas. */
  function paintTile(g, { base, edge, tone, shine, art }) {
    g.fillStyle = edge;
    roundedBox(g, 1, 1, 62, 62, 8);
    g.fill();
    g.save();
    roundedBox(g, 1, 1, 62, 56, 8);
    g.clip();
    g.fillStyle = base;
    g.fillRect(0, 0, UNIT, UNIT);
    g.save();
    g.translate(32, 30);
    g.fillStyle = tone;
    g.strokeStyle = tone;
    ARTS[art](g, tone, base);
    g.restore();
    g.fillStyle = shine;
    g.fillRect(0, 0, UNIT, 5);
    g.fillRect(0, 0, 4, UNIT);
    g.restore();
  }

  function offscreen(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    return canvas;
  }

  /** Satu set ubin untuk ukuran layar yang pas, supaya tepinya tetap tajam. */
  function makeTiles(pixels) {
    return GLAZES.map((glaze) => {
      if (!glaze) return null;
      const canvas = offscreen(pixels, pixels);
      const g = canvas.getContext('2d');
      g.scale(pixels / UNIT, pixels / UNIT);
      paintTile(g, glaze);
      return canvas;
    });
  }

  /* ---------- Keadaan ronde ---------- */

  let board = new Array(CELLS).fill(0);
  let mask = maskOfBoard(board);
  // Isi baki: null, atau { shape, fits, wait }. wait: detik tersisa animasi muncul.
  let tray = [null, null, null];
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let lineCount = 0;
  let moves = 0;
  let seconds = 0;
  let stuckFor = -1; // -1 selama masih ada balok yang muat

  // Input
  let selected = -1; // balok yang dipilih lewat ketukan atau keyboard
  let pointer = null; // { id, kind: 'press' | 'drag' | 'aim', slot, ... } jari atau mouse yang sedang dipakai
  const ghost = { shape: null, row: 0, col: 0, valid: false, lines: [] };

  // Balok yang sedang diseret, dan balok yang meluncur kembali ke baki. x, y: titik tengahnya.
  const held = { slot: -1, x: 0, y: 0, grow: 0 };
  const glide = { slot: -1, x: 0, y: 0, time: 0 };

  // Animasi per petak
  const landing = new Float32Array(CELLS); // detik tersisa sejak ubin ditaruh
  const popGlaze = new Uint8Array(CELLS);
  const popTime = new Float32Array(CELLS); // negatif berarti masih menunggu giliran
  const chips = Array.from({ length: 80 }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, spin: 0, angle: 0, glaze: 0 }));
  const floats = Array.from({ length: 4 }, () => ({ time: FLOAT_TIME, x: 0, y: 0, text: '', note: '', big: false }));

  /* ---------- Shell dan canvas ---------- */

  const INTRO = 'Seret balok ke papan. Baris atau kolom yang penuh akan hilang dan memberi ruang lagi.';
  const intro = { title: 'Block Puzzle', text: INTRO };
  const resumeOption = {
    id: 'resume',
    label: 'Ronde tersimpan',
    value: 'continue',
    choices: [
      { value: 'continue', label: 'Lanjutkan' },
      { value: 'new', label: 'Ronde baru' },
    ],
  };
  // Shell membaca daftar ini tiap kali layar Start dibuat, jadi isinya boleh berubah.
  const startOptions = [];

  const shell = Supis.mount({
    id: ID,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'combo', label: 'Kombo', value: '-' },
      { id: 'best', label: 'Rekor', value: Supis.scores.text(ID) },
    ],
    pausable: true,
    confirmRestart: true,
    intro,
    options: startOptions,
    onStart,
    onReady,
    onOption: showChoice,
    onPause() {
      dropPointer();
      save();
    },
  });

  const portrait = window.matchMedia('(orientation: portrait)');
  const hasKeyboard = window.matchMedia('(hover: hover) and (pointer: fine)');
  let layout = portrait.matches ? LAYOUTS.portrait : LAYOUTS.landscape;
  const view = Supis.canvas(shell.stage, layout.w, layout.h, 'Papan Block Puzzle 8 x 8 dan tiga balok');
  const { canvas, ctx } = view;

  portrait.addEventListener('change', () => {
    layout = portrait.matches ? LAYOUTS.portrait : LAYOUTS.landscape;
    dropPointer();
    glide.slot = -1;
    for (const item of floats) item.time = FLOAT_TIME;
    for (const chip of chips) chip.life = 0;
    view.setSize(layout.w, layout.h);
  });

  /* ---------- Simpanan ronde yang belum selesai ----------
     Satu simpanan per profil. round mengenali rondenya, tab mengenali siapa yang sedang memainkannya,
     jadi ronde yang sama tidak bisa tercatat dua kali dari dua tab. */

  const SAVE_VERSION = 1;
  const tab = Supis.uid();
  let round = '';
  let saveKey = '';
  let saving = false;
  let isTaken = false; // ronde ini sudah dilanjutkan di tab lain
  let offer = null; // simpanan yang ditawarkan di layar Start
  let offeredKey = '';

  function profileKey() {
    const session = Supis.store.get('session', null);
    const id = session && session.user && session.user.id;
    return id ? 'block-puzzle:save@' + id : 'block-puzzle:save';
  }

  const isCount = (value) => Number.isSafeInteger(value) && value >= 0;

  function isValidSave(data) {
    if (!data || data.version !== SAVE_VERSION || typeof data.round !== 'string') return false;
    if (![data.score, data.combo, data.bestCombo, data.lineCount, data.moves].every(isCount)) return false;
    if (typeof data.seconds !== 'number' || !isFinite(data.seconds) || data.seconds < 0) return false;
    if (!Array.isArray(data.board) || data.board.length !== CELLS) return false;
    if (!data.board.every((glaze) => isCount(glaze) && glaze < GREY)) return false;
    if (fullLines(maskOfBoard(data.board)).length) return false;
    if (!Array.isArray(data.tray) || data.tray.length !== TRAY || data.tray.every((index) => index === null)) return false;
    return data.moves > 0 && data.tray.every((index) => index === null || (isCount(index) && index < SHAPES.length));
  }

  function readSave() {
    const data = Supis.store.get(profileKey(), null);
    return isValidSave(data) ? data : null;
  }

  function writeSave() {
    Supis.store.set(saveKey, {
      version: SAVE_VERSION,
      tab,
      round,
      board,
      tray: tray.map((piece) => piece && SHAPES.indexOf(piece.shape)),
      score,
      combo,
      bestCombo,
      lineCount,
      moves,
      seconds: Math.round(seconds),
    });
  }

  /** Berhenti menyimpan bila simpanannya sudah dipakai tab lain. */
  function checkOwner() {
    if (!saving) return;
    const data = Supis.store.get(saveKey, null);
    if (data && data.tab === tab) return;
    saving = false;
    isTaken = Boolean(data) && data.round === round;
  }

  function save() {
    checkOwner();
    if (saving) writeSave();
  }

  function startSaving() {
    saveKey = profileKey();
    isTaken = false;
    writeSave();
    const data = Supis.store.get(saveKey, null);
    saving = Boolean(data) && data.tab === tab; // false bila penyimpanan browser menolak
  }

  function clearSave() {
    checkOwner();
    if (saving) Supis.store.set(saveKey, null);
    saving = false;
  }

  /* ---------- Layar Start ---------- */

  // Hiasan di balik layar Start, angka = nomor warna ubin.
  const SHOWCASE = '6660000060044000333470003337755500071115000222050082220508822200'.split('').map(Number);

  function onReady() {
    saving = false;
    offeredKey = profileKey();
    setOffer(readSave());
    shell.options.resume = offer ? 'continue' : 'new';
    showChoice();
  }

  function setOffer(data) {
    offer = data;
    startOptions.splice(0, startOptions.length, ...(offer ? [resumeOption] : []));
    intro.text = offer ? 'Ronde terakhirmu belum selesai. Skor: ' + Supis.formatNumber(offer.score) + '.' : INTRO;
  }

  /** Papan dan HUD di layar Start mengikuti pilihan: ronde tersimpan, atau ronde baru. */
  function showChoice() {
    if (shell.state !== 'ready') return;
    if (offer && shell.options.resume === 'continue') {
      loadRound(offer);
      return;
    }
    clearRound();
    setBoard(SHOWCASE);
    dealTray(0);
    showHud();
  }

  // Tawaran disusun ulang bila simpanannya muncul, hilang, atau milik profil lain.
  function refreshOffer() {
    if (shell.state !== 'ready') return;
    const data = readSave();
    const same = data && offer ? data.round === offer.round && data.moves === offer.moves : !data && !offer;
    if (same && profileKey() === offeredKey) return;
    shell.ready();
  }

  window.addEventListener('storage', () => {
    checkOwner();
    refreshOffer();
  });
  document.addEventListener('supis:account', refreshOffer);
  window.addEventListener('pagehide', save);
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    checkOwner();
    if (isTaken) location.reload(); // halaman lama, rondenya sudah dilanjutkan di halaman lain
    else refreshOffer();
  });

  /* ---------- Alur ronde ---------- */

  function onStart({ reason, options }) {
    const saved = reason === 'start' && options.resume === 'continue' ? readSave() : null;
    setOffer(null);
    if (saved) {
      loadRound(saved);
    } else {
      clearRound();
      round = Supis.uid();
      dealTray();
      showHud();
    }
    startSaving();
    checkStuck();
  }

  function setBoard(next) {
    board = next.slice();
    mask = maskOfBoard(board);
  }

  function clearRound() {
    setBoard(new Array(CELLS).fill(0));
    tray = [null, null, null];
    score = 0;
    combo = 0;
    bestCombo = 0;
    lineCount = 0;
    moves = 0;
    seconds = 0;
    stuckFor = -1;
    dropPointer();
    glide.slot = -1;
    landing.fill(0);
    popGlaze.fill(0);
    for (const chip of chips) chip.life = 0;
    for (const item of floats) item.time = FLOAT_TIME;
  }

  function loadRound(data) {
    clearRound();
    setBoard(data.board);
    tray = data.tray.map((index) => (index === null ? null : { shape: SHAPES[index], fits: true, wait: 0 }));
    ({ score, combo, bestCombo, lineCount, moves, seconds, round } = data);
    refreshFits();
    showHud();
  }

  function showHud() {
    shell.setHud('score', score);
    shell.setHud('combo', combo ? 'x' + combo : '-');
    shell.setHud('best', Supis.scores.text(ID));
  }

  function dealTray(dealTime = reducedMotion ? 0 : DEAL_TIME) {
    tray = dealTrio(board, moves).map((shape, i) => ({ shape, fits: true, wait: dealTime && dealTime + i * DEAL_GAP }));
    refreshFits();
  }

  function refreshFits() {
    for (const piece of tray) if (piece) piece.fits = fitsAnywhere(mask, piece.shape);
  }

  function checkStuck() {
    if (tray.some((piece) => piece && piece.fits)) return;
    stuckFor = 0;
    dropPointer();
    sound.play('block:full');
  }

  const canPlay = () => shell.state === 'playing' && stuckFor < 0;

  function place(slot, spot) {
    const { shape } = tray[slot];
    const result = applyMove(board, shape, spot);
    const lines = result.lines.length;
    combo = lines ? combo + 1 : 0;
    bestCombo = Math.max(bestCombo, combo);
    lineCount += lines;
    moves++;
    const gained = pointsFor(shape.size, lines, combo, result.isClean);
    score += gained;

    setBoard(result.board);
    tray[slot] = null;
    if (glide.slot === slot) glide.slot = -1;
    clearSelection();
    if (tray.every((piece) => piece === null)) dealTray();
    else refreshFits();

    animateMove(shape, spot, result);
    announce(shape, spot, gained, lines, result.isClean);
    showHud();
    save();
    checkStuck();
  }

  function endRound() {
    const finalScore = score;
    clearSave();
    if (isTaken) {
      shell.finish({ result: 'over', title: 'Game Over', message: 'Ronde ini sudah dilanjutkan di tab lain, jadi yang di sini tidak dicatat.', track: false });
      return;
    }
    shell.finish({
      result: 'over',
      title: 'Game Over',
      message: lineCount
        ? 'Baris dan kolom yang hilang: ' + lineCount + '. Kombo terbaik: x' + bestCombo + '.'
        : 'Belum ada baris atau kolom yang penuh. Coba lagi!',
      score: finalScore,
      seconds: Math.round(seconds),
    });
    shell.setHud('best', Supis.scores.text(ID));
  }

  /* ---------- Efek setelah menaruh balok ---------- */

  function animateMove(shape, spot, { filled, cleared }) {
    const midRow = spot.row + (shape.rows - 1) / 2;
    const midCol = spot.col + (shape.cols - 1) / 2;
    for (const part of shape.parts) {
      const i = (spot.row + part.row) * SIZE + spot.col + part.col;
      popGlaze[i] = 0;
      landing[i] = reducedMotion ? 0 : LAND_TIME;
    }
    for (const i of cleared) {
      const row = Math.floor(i / SIZE);
      const distance = Math.abs(row - midRow) + Math.abs((i % SIZE) - midCol);
      popGlaze[i] = filled[i];
      popTime[i] = reducedMotion ? 0 : -distance * POP_WAVE;
      landing[i] = 0;
    }
  }

  function announce(shape, spot, gained, lines, isClean) {
    const notes = [];
    if (lines > 1) notes.push(lines + ' sekaligus');
    if (combo > 1) notes.push('Kombo x' + combo);
    if (isClean) notes.push('Papan bersih!');
    const item = floats.reduce((oldest, other) => (other.time > oldest.time ? other : oldest));
    const { x, y } = layout.board;
    const span = layout.cell * SIZE;
    item.time = 0;
    item.big = lines > 0;
    item.text = '+' + gained;
    item.note = notes.join(', ');
    item.x = Math.min(x + span - 90, Math.max(x + 90, x + (spot.col + shape.cols / 2) * layout.cell));
    item.y = Math.min(y + span - 40, Math.max(y + 80, y + (spot.row + shape.rows / 2) * layout.cell));
    for (const other of floats) {
      if (other !== item && Math.abs(other.x - item.x) < 170 && Math.abs(other.y - item.y) < 90) other.time = FLOAT_TIME; // jangan bertumpuk
    }

    if (!lines) {
      sound.play('block:place');
      sound.buzz(8);
      return;
    }
    // Naik satu nada tiap kombo dan tiap garis tambahan
    sound.play('block:clear', 2 ** (Math.min(12, (combo - 1) * 2 + (lines - 1) * 2) / 12));
    if (isClean) sound.play('block:clean');
    sound.buzz(20 + lines * 10);
  }

  /** Pecahan kecil keramik saat satu ubin hilang. */
  function throwChips(i) {
    let left = 2;
    for (const chip of chips) {
      if (chip.life > 0) continue;
      chip.life = 0.5;
      chip.glaze = popGlaze[i];
      chip.x = layout.board.x + ((i % SIZE) + 0.5) * layout.cell;
      chip.y = layout.board.y + (Math.floor(i / SIZE) + 0.5) * layout.cell;
      chip.vx = (Math.random() - 0.5) * 260;
      chip.vy = -60 - Math.random() * 160;
      chip.angle = Math.random() * 6;
      chip.spin = (Math.random() - 0.5) * 14;
      if (--left === 0) return;
    }
  }

  /* ---------- Satu langkah waktu ---------- */

  function update(dt) {
    seconds += dt;
    if (held.slot >= 0) held.grow = Math.min(1, held.grow + dt / GROW_TIME);
    if (glide.slot >= 0) {
      glide.time += dt;
      if (glide.time >= GLIDE_TIME) glide.slot = -1;
    }
    for (const piece of tray) if (piece && piece.wait > 0) piece.wait -= dt;
    for (const item of floats) if (item.time < FLOAT_TIME) item.time += dt;
    updateCells(dt);
    updateChips(dt);
    if (stuckFor < 0) return;
    stuckFor += dt;
    if (stuckFor >= STUCK_TIME) endRound();
  }

  function updateCells(dt) {
    for (let i = 0; i < CELLS; i++) {
      if (landing[i] > 0) landing[i] -= dt;
      if (!popGlaze[i]) continue;
      const before = popTime[i];
      popTime[i] += dt;
      if (before <= 0 && popTime[i] > 0 && !reducedMotion) throwChips(i);
      if (popTime[i] >= POP_TIME) popGlaze[i] = 0;
    }
  }

  function updateChips(dt) {
    for (const chip of chips) {
      if (chip.life <= 0) continue;
      chip.life -= dt;
      chip.vy += 900 * dt;
      chip.x += chip.vx * dt;
      chip.y += chip.vy * dt;
      chip.angle += chip.spin * dt;
    }
  }

  /* ---------- Bayangan (pratinjau) ---------- */

  function hideGhost() {
    ghost.shape = null;
  }

  function showGhost(shape, row, col) {
    if (ghost.shape === shape && ghost.row === row && ghost.col === col) return;
    const spot = spotAt(shape, row, col);
    ghost.shape = shape;
    ghost.row = row;
    ghost.col = col;
    ghost.valid = isFree(mask, spot);
    ghost.lines = ghost.valid ? applyMove(board, shape, spot).lines : [];
  }

  const ghostSpot = () => (ghost.shape && ghost.valid ? spotAt(ghost.shape, ghost.row, ghost.col) : null);

  /** Ketukan di papan: baloknya selalu menutupi petak yang diketuk, sedekat mungkin ke tengahnya. */
  function aimGhost(shape, point) {
    const col = (point.x - layout.board.x) / layout.cell;
    const row = (point.y - layout.board.y) / layout.cell;
    if (row < 0 || col < 0 || row >= SIZE || col >= SIZE) {
      hideGhost();
      return;
    }
    const idealRow = row - shape.rows / 2;
    const idealCol = col - shape.cols / 2;
    const tapped = maskOf([Math.floor(row) * SIZE + Math.floor(col)]);
    const covering = shape.spots.filter((spot) => !isFree(tapped, spot));
    const spot = nearestSpot(mask, covering, idealRow, idealCol, SIZE);
    if (spot) showGhost(shape, spot.row, spot.col);
    else showGhost(shape, clampRow(shape, Math.round(idealRow)), clampCol(shape, Math.round(idealCol)));
  }

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const clampRow = (shape, row) => clamp(row, 0, SIZE - shape.rows);
  const clampCol = (shape, col) => clamp(col, 0, SIZE - shape.cols);

  /* ---------- Memilih dan menyeret ---------- */

  function clearSelection() {
    selected = -1;
    hideGhost();
  }

  function select(slot) {
    selected = slot;
    hideGhost();
    sound.play('block:pick');
  }

  /** Lepaskan semua input tanpa menaruh apa pun: jeda, layar diputar, atau ronde diulang. */
  function dropPointer() {
    pointer = null;
    held.slot = -1;
    clearSelection();
    canvas.style.cursor = '';
  }

  const slotCenterX = (slot) => layout.slots[slot].x + layout.slots[slot].w / 2;
  const slotCenterY = (slot) => layout.slots[slot].y + layout.slots[slot].h / 2;

  /** Nomor tempat di baki pada titik ini. Seluruh area di luar papan ikut dihitung supaya mudah diambil. */
  function slotAt({ x, y }) {
    const isTall = layout === LAYOUTS.portrait;
    const edge = (isTall ? layout.board.y : layout.board.x) + SIZE * layout.cell + PANEL_PAD;
    if ((isTall ? y : x) < edge || x < 0 || y < 0 || x > view.w || y > view.h) return -1;
    return Math.min(TRAY - 1, Math.floor(isTall ? (x / view.w) * TRAY : (y / view.h) * TRAY));
  }

  function grab(slot) {
    clearSelection();
    glide.slot = glide.slot === slot ? -1 : glide.slot;
    pointer.kind = 'drag';
    held.slot = slot;
    held.grow = reducedMotion ? 1 : 0;
    canvas.style.cursor = 'grabbing';
    sound.play('block:pick');
  }

  /** Jarak balok di atas jari. Mengecil di dekat tepi bawah layar supaya baris terbawah tetap terjangkau. */
  function liftAt(y) {
    const lift = pointer.lift;
    const bottom = layout.board.y + SIZE * layout.cell;
    const least = view.h - EDGE_ROOM - bottom;
    if (least >= lift) return lift;
    return lift - (lift - least) * clamp((y - (view.h - 160)) / (160 - EDGE_ROOM), 0, 1);
  }

  function moveHeld(point) {
    const { shape } = tray[held.slot];
    const { cell } = layout;
    if (pointer.lift) {
      held.x = point.x;
      held.y = point.y - liftAt(point.y) - (shape.rows * cell) / 2;
    } else {
      held.x = point.x - pointer.grabX;
      held.y = point.y - pointer.grabY;
    }
    const row = (held.y - layout.board.y) / cell - shape.rows / 2;
    const col = (held.x - layout.board.x) / cell - shape.cols / 2;
    const spot = nearestSpot(mask, shape.spots, row, col, SNAP);
    if (!spot) {
      hideGhost();
      return;
    }
    if (ghost.shape === shape) {
      const now = Math.hypot(ghost.row - row, ghost.col - col);
      if (now < SNAP && now - Math.hypot(spot.row - row, spot.col - col) < SNAP_STICKY) return;
    }
    showGhost(shape, spot.row, spot.col);
  }

  function isOverBoard(x, y) {
    const { board: at, cell } = layout;
    return x > at.x && y > at.y && x < at.x + SIZE * cell && y < at.y + SIZE * cell;
  }

  function release() {
    const slot = held.slot;
    const spot = ghostSpot();
    held.slot = -1;
    canvas.style.cursor = '';
    if (spot) {
      place(slot, spot);
      return;
    }
    if (isOverBoard(held.x, held.y)) sound.play('block:bad');
    sendBack(slot);
  }

  function sendBack(slot) {
    held.slot = -1;
    hideGhost();
    if (reducedMotion) return;
    glide.slot = slot;
    glide.x = held.x;
    glide.y = held.y;
    glide.time = 0;
  }

  /* ---------- Pointer: jari, pena, dan mouse ---------- */

  canvas.style.touchAction = 'none';

  canvas.addEventListener('pointerdown', (event) => {
    if (pointer || !canPlay() || event.button !== 0) return;
    const point = view.toLogical(event);
    const slot = slotAt(point);
    if (slot >= 0) {
      if (!tray[slot]) return;
      pointer = pressOn(slot, point, event);
    } else if (selected >= 0) {
      pointer = { id: event.pointerId, kind: 'aim' };
      aimGhost(tray[selected].shape, point);
    } else {
      return;
    }
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (err) {
      /* pointer sudah dilepas */
    }
  });

  function pressOn(slot, point, event) {
    const { shape } = tray[slot];
    const perCss = view.w / (canvas.clientWidth || view.w);
    const scale = layout.cell / layout.trayCell;
    const reach = (count) => ((count - 0.5) * layout.trayCell) / 2;
    return {
      id: event.pointerId,
      kind: 'press',
      slot,
      startX: point.x,
      startY: point.y,
      threshold: DRAG_START_CSS * perCss,
      lift: event.pointerType === 'mouse' ? 0 : LIFT_CSS * perCss,
      // Mouse memegang balok tepat di titik yang diklik.
      grabX: clamp(point.x - slotCenterX(slot), -reach(shape.cols), reach(shape.cols)) * scale,
      grabY: clamp(point.y - slotCenterY(slot), -reach(shape.rows), reach(shape.rows)) * scale,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    if (!canPlay()) return;
    if (!pointer) {
      if (event.pointerType === 'mouse') hover(view.toLogical(event));
      return;
    }
    if (event.pointerId !== pointer.id) return;
    if (event.pointerType === 'mouse' && !(event.buttons & 1)) {
      cancelPointer(); // tombol dilepas di luar jendela
      return;
    }
    const point = view.toLogical(event);
    if (pointer.kind === 'press' && Math.hypot(point.x - pointer.startX, point.y - pointer.startY) > pointer.threshold) grab(pointer.slot);
    if (pointer.kind === 'drag') moveHeld(point);
    else if (pointer.kind === 'aim') aimGhost(tray[selected].shape, point);
  });

  function hover(point) {
    const slot = slotAt(point);
    canvas.style.cursor = slot >= 0 && tray[slot] ? 'grab' : selected >= 0 && isOverBoard(point.x, point.y) ? 'pointer' : '';
    if (selected >= 0 && slot < 0) aimGhost(tray[selected].shape, point);
  }

  canvas.addEventListener('pointerup', (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const { kind, slot } = pointer;
    if (kind === 'drag') moveHeld(view.toLogical(event));
    pointer = null;
    if (kind === 'drag') release();
    else if (kind === 'press') toggle(slot);
    else tryGhost();
  });

  function toggle(slot) {
    if (selected === slot) clearSelection();
    else select(slot);
  }

  /** Taruh balok terpilih di bayangannya. Mengembalikan true bila berhasil. */
  function tryGhost() {
    const spot = ghostSpot();
    if (spot) {
      place(selected, spot);
      return true;
    }
    if (ghost.shape) sound.play('block:bad');
    if (!hasKeyboard.matches) hideGhost();
    return false;
  }

  function cancelPointer() {
    if (!pointer) return;
    const { kind } = pointer;
    pointer = null;
    canvas.style.cursor = '';
    if (kind === 'drag') sendBack(held.slot);
    else hideGhost();
  }

  for (const type of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (event) => {
      if (pointer && event.pointerId === pointer.id) cancelPointer();
    });
  }
  canvas.addEventListener('pointerleave', (event) => {
    if (!pointer && event.pointerType === 'mouse') hideGhost();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /* ---------- Keyboard ---------- */

  const ARROWS = {
    ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
    KeyW: [-1, 0], KeyS: [1, 0], KeyA: [0, -1], KeyD: [0, 1],
  };
  const cursor = { row: 3, col: 3 }; // titik tengah bayangan terakhir, dipakai lagi oleh balok berikutnya

  function nextSlot() {
    const fitting = tray.findIndex((piece) => piece && piece.fits);
    return fitting >= 0 ? fitting : tray.findIndex(Boolean);
  }

  /** Pilih balok dan tampilkan bayangannya di tempat muat terdekat dari posisi terakhir. */
  function pickByKey(slot) {
    const { shape } = tray[slot];
    select(slot);
    const row = cursor.row + (1 - shape.rows) / 2;
    const col = cursor.col + (1 - shape.cols) / 2;
    const spot = nearestSpot(mask, shape.spots, row, col, SIZE * 2);
    if (spot) showGhost(shape, spot.row, spot.col);
    else showGhost(shape, clampRow(shape, Math.round(row)), clampCol(shape, Math.round(col)));
  }

  function moveGhost(rowStep, colStep) {
    const { shape } = tray[selected];
    showGhost(shape, clampRow(shape, ghost.row + rowStep), clampCol(shape, ghost.col + colStep));
    cursor.row = ghost.row + (shape.rows - 1) / 2;
    cursor.col = ghost.col + (shape.cols - 1) / 2;
  }

  shell.onKey((code, { repeat }) => {
    const digit = /^(?:Digit|Numpad)([1-3])$/.exec(code);
    const isPlace = code === 'Enter' || code === 'NumpadEnter' || code === 'Space';
    if (!digit && !isPlace && !ARROWS[code]) return false;
    if (pointer || !canPlay()) return true;
    if (digit) {
      if (!repeat && tray[digit[1] - 1]) pickByKey(digit[1] - 1);
    } else if (selected < 0 || !ghost.shape) {
      if (!repeat) pickByKey(selected < 0 ? nextSlot() : selected);
    } else if (ARROWS[code]) {
      moveGhost(...ARROWS[code]);
    } else if (!repeat && tryGhost() && canPlay()) {
      pickByKey(nextSlot());
    }
    return true;
  });

  /* ---------- Gambar ---------- */

  const cache = { width: 0, layout: null, backdrop: null, tiles: null, trayTiles: null };
  let scale = 1; // piksel canvas per satuan logis
  let fontBig = '';
  let fontSmall = '';
  let fontNote = '';
  let fontBanner = '';

  /** Siapkan ulang gambar yang ukurannya mengikuti layar. */
  function refreshArt() {
    if (cache.width === canvas.width && cache.layout === layout) return;
    cache.width = canvas.width;
    cache.layout = layout;
    scale = canvas.width / view.w;
    cache.tiles = makeTiles(Math.round(layout.cell * scale));
    cache.trayTiles = makeTiles(Math.round(layout.trayCell * scale));
    cache.backdrop = offscreen(canvas.width, canvas.height);
    const g = cache.backdrop.getContext('2d');
    g.scale(scale, canvas.height / view.h);
    paintBackdrop(g);

    // Huruf dibesarkan di layar kecil supaya tetap terbaca.
    const cssScale = (canvas.clientWidth || view.w) / view.w;
    const size = (logical, minCss) => Math.max(logical, minCss / cssScale).toFixed(1) + 'px ';
    fontBig = size(38, 26) + DISPLAY;
    fontSmall = size(24, 17) + DISPLAY;
    fontNote = '700 ' + size(17, 14) + BODY;
    fontBanner = size(24, 17) + DISPLAY;
  }

  function paintBackdrop(g) {
    g.fillStyle = COLOR.wall;
    g.fillRect(0, 0, view.w, view.h);
    paintWall(g);

    const { board: at, cell, slots } = layout;
    const span = SIZE * cell + PANEL_PAD * 2;
    paintPanel(g, at.x - PANEL_PAD, at.y - PANEL_PAD, span, span, 14, COLOR.panel);
    for (let row = 0; row < SIZE; row++) {
      for (let col = 0; col < SIZE; col++) {
        const x = at.x + col * cell + 1.5;
        const y = at.y + row * cell + 1.5;
        g.fillStyle = COLOR.wellEdge;
        roundedBox(g, x, y, cell - 3, cell - 3, 7);
        g.fill();
        g.fillStyle = COLOR.well;
        roundedBox(g, x, y + 2.5, cell - 3, cell - 5.5, 6.5);
        g.fill();
      }
    }
    for (const slot of slots) paintPanel(g, slot.x, slot.y, slot.w, slot.h, 12, COLOR.slot);
  }

  /** Dinding di belakang papan: anyaman belah ketupat tipis, senada dengan warna game. */
  function paintWall(g) {
    const step = 40;
    g.fillStyle = COLOR.wallMark;
    for (let row = 0; row * step <= view.h; row++) {
      for (let col = 0; col * step <= view.w; col++) {
        const x = col * step;
        const y = row * step;
        polygon(g, [x, y - 9, x + 9, y, x, y + 9, x - 9, y]);
      }
    }
  }

  function paintPanel(g, x, y, w, h, r, color) {
    g.fillStyle = COLOR.dark;
    roundedBox(g, x - 3, y - 3, w + 6, h + 9, r + 3);
    g.fill();
    g.fillStyle = color;
    roundedBox(g, x, y, w, h, r);
    g.fill();
  }

  const easeOut = (t) => 1 - (1 - t) ** 3;
  const between = (a, b, t) => a + (b - a) * t;
  const crisp = (value) => Math.round(value * scale) / scale;

  /** Gambar balok dengan titik tengah (x, y) dan ukuran petak size. */
  function drawPiece(shape, x, y, size, tiles, glaze) {
    const left = x - (shape.cols * size) / 2;
    const top = y - (shape.rows * size) / 2;
    for (const part of shape.parts) {
      ctx.drawImage(tiles[glaze], crisp(left + part.col * size), crisp(top + part.row * size), size, size);
    }
  }

  function drawPieceShadow(shape, x, y, size, drop) {
    const left = x - (shape.cols * size) / 2;
    const top = y - (shape.rows * size) / 2 + drop;
    ctx.fillStyle = COLOR.dark;
    ctx.globalAlpha = 0.24;
    for (const part of shape.parts) ctx.fillRect(left + part.col * size + 1, top + part.row * size + 2, size - 2, size);
    ctx.globalAlpha = 1;
  }

  function drawTiles() {
    const { board: at, cell } = layout;
    for (let i = 0; i < CELLS; i++) {
      if (!board[i]) continue;
      const row = Math.floor(i / SIZE);
      const isGrey = stuckFor > (SIZE - row) * STUCK_ROW;
      // Baru ditaruh: turun sedikit lalu pas di tempatnya.
      const grow = landing[i] > 0 ? (landing[i] / LAND_TIME) * 6 : 0;
      const tile = cache.tiles[isGrey ? GREY : board[i]];
      ctx.drawImage(tile, crisp(at.x + (i % SIZE) * cell) - grow / 2, crisp(at.y + row * cell) - grow / 2, cell + grow, cell + grow);
    }
  }

  function drawPops() {
    const { board: at, cell } = layout;
    for (let i = 0; i < CELLS; i++) {
      if (!popGlaze[i]) continue;
      const t = clamp(popTime[i] / POP_TIME, 0, 1);
      const x = at.x + ((i % SIZE) + 0.5) * cell;
      const y = at.y + (Math.floor(i / SIZE) + 0.5) * cell;
      const size = reducedMotion ? cell : cell * (t < 0.25 ? 1 + t * 0.5 : 1.125 * (1 - easeIn((t - 0.25) / 0.75)));
      if (reducedMotion) ctx.globalAlpha = 1 - t;
      ctx.drawImage(cache.tiles[popGlaze[i]], x - size / 2, y - size / 2, size, size);
      ctx.globalAlpha = 1;
    }
  }

  const easeIn = (t) => t * t;

  function drawChips() {
    for (const chip of chips) {
      if (chip.life <= 0) continue;
      const size = 9 * Math.min(1, chip.life * 4);
      ctx.save();
      ctx.translate(chip.x, chip.y);
      ctx.rotate(chip.angle);
      ctx.fillStyle = GLAZES[chip.glaze].base;
      ctx.beginPath();
      ctx.moveTo(-size, size * 0.7);
      ctx.lineTo(size, size * 0.5);
      ctx.lineTo(0, -size);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawGhost() {
    const { shape, valid } = ghost;
    if (!shape) return;
    const { board: at, cell } = layout;
    const left = at.x + ghost.col * cell;
    const top = at.y + ghost.row * cell;
    if (valid) {
      ctx.globalAlpha = 0.6;
      drawPiece(shape, left + (shape.cols * cell) / 2, top + (shape.rows * cell) / 2, cell, cache.tiles, shape.glaze);
      ctx.globalAlpha = 1;
    }
    if (!valid) strokeGhost(left, top, COLOR.paper, 8);
    strokeGhost(left, top, valid ? COLOR.dark : COLOR.bad, valid ? 3 : 4);
  }

  /** Bingkai tiap petak bayangan, ditambah tanda silang bila tempatnya tidak muat. */
  function strokeGhost(left, top, color, width) {
    const { cell } = layout;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (const part of ghost.shape.parts) {
      const x = left + part.col * cell;
      const y = top + part.row * cell;
      roundedBox(ctx, x + 4, y + 4, cell - 8, cell - 8, 6);
      ctx.stroke();
      if (ghost.valid) continue;
      ctx.beginPath();
      ctx.moveTo(x + cell * 0.32, y + cell * 0.32);
      ctx.lineTo(x + cell * 0.68, y + cell * 0.68);
      ctx.moveTo(x + cell * 0.68, y + cell * 0.32);
      ctx.lineTo(x + cell * 0.32, y + cell * 0.68);
      ctx.stroke();
    }
  }

  /** Garis yang akan hilang: ubinnya memucat dan diberi bingkai. */
  function drawLineHints() {
    if (!ghost.shape || !ghost.lines.length) return;
    const { board: at, cell } = layout;
    for (const line of ghost.lines) {
      const x = at.x + (line.isRow ? 0 : line.at * cell);
      const y = at.y + (line.isRow ? line.at * cell : 0);
      const w = line.isRow ? SIZE * cell : cell;
      const h = line.isRow ? cell : SIZE * cell;
      roundedBox(ctx, x, y, w, h, 9);
      ctx.fillStyle = COLOR.paper;
      ctx.globalAlpha = 0.42;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = COLOR.dark;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = COLOR.paper;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function drawTray() {
    for (let slot = 0; slot < TRAY; slot++) {
      const piece = tray[slot];
      const box = layout.slots[slot];
      if (slot === selected) drawSelected(box);
      if (hasKeyboard.matches && piece) drawSlotNumber(slot, box);
      if (!piece || slot === held.slot || slot === glide.slot) continue;
      const rise = piece.wait > 0 ? 1 - easeOut(1 - Math.min(1, piece.wait / DEAL_TIME)) : 0;
      const dead = stuckFor >= 0;
      ctx.globalAlpha = (1 - rise) * (piece.fits || dead ? 1 : 0.32);
      drawPiece(piece.shape, slotCenterX(slot), slotCenterY(slot) + rise * 34, layout.trayCell, cache.trayTiles, dead ? GREY : piece.shape.glaze);
      ctx.globalAlpha = 1;
    }
  }

  function drawSelected(box) {
    ctx.fillStyle = COLOR.paper;
    ctx.strokeStyle = COLOR.deep;
    ctx.lineWidth = 5;
    roundedBox(ctx, box.x + 2.5, box.y + 2.5, box.w - 5, box.h - 5, 10);
    ctx.fill();
    ctx.stroke();
  }

  const SLOT_NAMES = ['1', '2', '3'];

  function drawSlotNumber(slot, box) {
    ctx.fillStyle = COLOR.deep;
    ctx.font = fontNote;
    ctx.textAlign = 'left';
    ctx.fillText(SLOT_NAMES[slot], box.x + 11, box.y + 24);
  }

  function drawMoving() {
    if (glide.slot >= 0) {
      const t = easeOut(glide.time / GLIDE_TIME);
      const { shape } = tray[glide.slot];
      drawPiece(shape, between(glide.x, slotCenterX(glide.slot), t), between(glide.y, slotCenterY(glide.slot), t), between(layout.cell, layout.trayCell, t), cache.tiles, shape.glaze);
    }
    if (held.slot >= 0) {
      const t = easeOut(held.grow);
      const { shape } = tray[held.slot];
      const x = between(slotCenterX(held.slot), held.x, t);
      const y = between(slotCenterY(held.slot), held.y, t);
      const size = between(layout.trayCell, layout.cell, t);
      drawPieceShadow(shape, x, y, size, 7 * t);
      drawPiece(shape, x, y, size, cache.tiles, shape.glaze);
    }
  }

  function drawOutlined(text, x, y, width) {
    ctx.strokeStyle = COLOR.dark;
    ctx.lineWidth = width;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = COLOR.paper;
    ctx.fillText(text, x, y);
  }

  function drawFloats() {
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const item of floats) {
      if (item.time >= FLOAT_TIME) continue;
      const t = item.time / FLOAT_TIME;
      const y = item.y - (reducedMotion ? 0 : easeOut(t) * 34);
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      ctx.font = item.big ? fontBig : fontSmall;
      drawOutlined(item.text, item.x, y, item.big ? 9 : 7);
      if (item.note) {
        ctx.font = fontNote;
        drawOutlined(item.note, item.x, y + 25, 6);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawBanner() {
    if (stuckFor < 0) return;
    const { board: at, cell } = layout;
    const span = SIZE * cell;
    const y = at.y + span / 2;
    const half = 36;
    ctx.globalAlpha = Math.min(1, stuckFor / 0.18);
    ctx.fillStyle = COLOR.dark;
    ctx.fillRect(at.x - PANEL_PAD, y - half, span + PANEL_PAD * 2, half * 2);
    ctx.fillStyle = COLOR.paper;
    ctx.font = fontBanner;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Tidak ada ruang lagi', at.x + span / 2, y + 1);
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 1;
  }

  function render() {
    refreshArt();
    ctx.drawImage(cache.backdrop, 0, 0, view.w, view.h);
    drawTiles();
    drawLineHints();
    drawGhost();
    drawPops();
    drawTray();
    drawChips();
    drawFloats();
    drawMoving();
    drawBanner();
  }

  shell.loop(update, render);
  shell.ready();
})();
