/* Jalankan dengan node tests/taktik-ranjau.js.
   Menguji kontrak Supis.mount, 20 sektor unik, 3 kesulitan, jaminan klik pertama
   aman 3×3, pasang bendera, Chord Reveal, Radar Sonar, Pelindung Hati, menang 1..3★,
   kalah 0★, 7 suara Web Audio, dan 4 skin animatif tanpa Path2D. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeMockCtx(log, onText) {
  const grad = { addColorStop() {} };
  const record = (op, args) => {
    if (log) log.push([op, ...args]);
  };
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    clip() {},
    beginPath() {},
    closePath() {},
    moveTo(x, y) { record('M', [Math.round(x), Math.round(y)]); },
    lineTo(x, y) { record('L', [Math.round(x), Math.round(y)]); },
    quadraticCurveTo(cx, cy, x, y) { record('Q', [Math.round(x), Math.round(y)]); },
    arc(x, y, r) { record('A', [Math.round(x), Math.round(y), Math.round(r)]); },
    ellipse(x, y, rx, ry) { record('E', [Math.round(x), Math.round(y), Math.round(rx), Math.round(ry)]); },
    rect(x, y, w, h) { record('R', [Math.round(x), Math.round(y), Math.round(w), Math.round(h)]); },
    fillRect(x, y, w, h) { record('FR', [Math.round(x), Math.round(y), Math.round(w), Math.round(h)]); },
    strokeRect(x, y, w, h) { record('SR', [Math.round(x), Math.round(y), Math.round(w), Math.round(h)]); },
    fill() { record('F', [typeof this.fillStyle === 'string' ? this.fillStyle : 'grad']); },
    stroke() { record('S', [typeof this.strokeStyle === 'string' ? this.strokeStyle : 'grad']); },
    fillText(text, x, y) {
      record('T', [String(text)]);
      if (onText) onText(String(text), x, y);
    },
    measureText(text) { return { width: String(text).length * 7 }; },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    setLineDash() {},
  };
}

// 1. Verifikasi kesesuaian config.js
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'taktik-ranjau');
assert(gameCfg, 'Entri taktik-ranjau harus ada di config.js');
assert.equal(gameCfg.levels, 20, 'config.js harus mencatat 20 level');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['sonar', 'kertas', 'cyber', 'emas']);

// 2. PRNG deterministik agar seluruh simulasi 100% stabil
let rngState = 123456789;
function setSeed(seed) {
  rngState = seed >>> 0 || 1;
}
function nextRand() {
  rngState = (1664525 * rngState + 1013904223) >>> 0;
  return rngState / 4294967296;
}

// 3. Harness Supis (sengaja tanpa Path2D)
let config = null;
let keyHandler = null;
let updateFn = null;
let renderFn = null;
let lastFinish = null;
const definedSounds = {};
const playedCues = new Set();
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();

// Pengamat visual papan murni dari panggilan render
let observed = null;
function resetObserved() {
  observed = { tiles: [], flags: [], numbers: [], mines: [], chests: [], waves: 0 };
}
resetObserved();

const shell = {
  state: 'ready',
  level: 1,
  options: { diff: 'normal' },
  keys,
  stage: {},
  onKey(fn) { keyHandler = fn; },
  setHud(id, value) { hud[id] = value; },
  bot() {},
  loop(u, r) { updateFn = u; renderFn = r; },
  ready() {
    shell.state = 'ready';
    if (config.onReady) config.onReady();
  },
  finish(result) {
    shell.state = 'over';
    lastFinish = result;
  },
};

const canvas = {
  style: {},
  addEventListener(name, fn) { handlers[name] = fn; },
};

const renderCtx = makeMockCtx(null, (text, x, y) => {
  if (/^[1-8]$/.test(text)) {
    observed.numbers.push({ n: Number(text), x, y });
  }
});

const Supis = {
  reducedMotion: false,
  formatTime(s) {
    const t = Math.max(0, Math.floor(s));
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  },
  formatNumber(v) { return String(v); },
  sound: {
    define(map) { Object.assign(definedSounds, map); },
    play(cue) { playedCues.add(cue); },
  },
  skins: {
    define(gameId, data, preview) {
      skinRegistry[gameId] = { data, preview };
    },
    data(gameId) {
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.sonar;
      if (!base) return null;
      return {
        ...base,
        drawTileHidden(ctx, x, y, size, time, opts) {
          observed.tiles.push({ kind: 'hidden', x, y, size, sonarGlow: opts && opts.sonarGlow });
          base.drawTileHidden(ctx, x, y, size, time, opts);
        },
        drawTileRevealed(ctx, x, y, size, time, opts) {
          observed.tiles.push({ kind: 'revealed', x, y, size, exploded: Boolean(opts && opts.exploded) });
          base.drawTileRevealed(ctx, x, y, size, time, opts);
        },
        drawCoral(ctx, x, y, size, time, seed) {
          observed.tiles.push({ kind: 'coral', x, y, size });
          base.drawCoral(ctx, x, y, size, time, seed);
        },
        drawFlag(ctx, cx, cy, size, time) {
          observed.flags.push({ cx, cy });
          base.drawFlag(ctx, cx, cy, size, time);
        },
        drawMine(ctx, cx, cy, size, time, exploded) {
          observed.mines.push({ cx, cy, exploded: Boolean(exploded) });
          base.drawMine(ctx, cx, cy, size, time, exploded);
        },
        drawChest(ctx, cx, cy, size, time, opened) {
          observed.chests.push({ cx, cy, opened: Boolean(opened) });
          base.drawChest(ctx, cx, cy, size, time, opened);
        },
        drawRadarWave(ctx, cx, cy, radius, alpha, time) {
          observed.waves++;
          base.drawRadarWave(ctx, cx, cy, radius, alpha, time);
        },
      };
    },
  },
  mount(def) {
    config = def;
    return shell;
  },
  canvas(parent, w, h) {
    assert.equal(w, 480);
    assert.equal(h, 680);
    return { canvas, ctx: renderCtx, w, h, toLogical: (e) => e };
  },
};

const seededMath = Object.create(Math);
seededMath.random = nextRand;
const sandbox = { window: { Supis }, document: { addEventListener() {} }, Math: seededMath };

vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/taktik-ranjau.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/taktik-ranjau.js'), 'utf8'), sandbox);

// 4. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['taktik-ranjau'];
assert(skinPack, 'Skin taktik-ranjau harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);

const previewSigs = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.4);
  assert(ops.length > 25, 'Preview skin ' + id + ' harus menggambar elemen lengkap');
  previewSigs.add(JSON.stringify(ops));

  // Uji semua metode render skin
  const s = skinPack.data[id];
  const mctx = makeMockCtx();
  s.drawBackground(mctx, 480, 680, 1.2, false);
  s.drawTileHidden(mctx, 50, 100, 40, 1.2, { hover: true, sonarGlow: 0.8 });
  s.drawTileRevealed(mctx, 90, 100, 40, 1.2, { pop: 0.5, chordFlash: 0.4 });
  s.drawCoral(mctx, 130, 100, 40, 1.2, 5);
  s.drawFlag(mctx, 70, 120, 40, 1.2);
  s.drawMine(mctx, 110, 120, 40, 1.2, true);
  s.drawChest(mctx, 150, 120, 40, 1.2, true);
  s.drawParticle(mctx, { x: 100, y: 100, size: 3, rot: 0.4, alpha: 0.8, color: '#ffffff' });
  s.drawRadarWave(mctx, 100, 100, 45, 0.7, 1.2);
}
assert.equal(previewSigs.size, 4, 'Keempat preview skin harus berbeda');

// 5. Verifikasi 7 efek suara Web Audio
const expectedCues = [
  'ranjau-dig', 'ranjau-chord', 'ranjau-flag',
  'ranjau-sonar', 'ranjau-chest', 'ranjau-boom', 'ranjau-shield',
];
for (const cue of expectedCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Suara ' + cue + ' harus terdefinisi');
}

// 6. Verifikasi 20 level, keunikan nama/goal, 3 kesulitan, & properti canvas
assert.equal(config.campaign.length, 20, 'Harus ada 20 level');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 20, 'Semua nama level harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 20, 'Semua goal level harus unik');
assert.equal(config.campaign[19].name, 'Palung Sonar Terakhir', 'Level 20 harus Palung Sonar Terakhir');
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

let ctxMenuPrevented = false;
handlers.contextmenu({ preventDefault() { ctxMenuPrevented = true; } });
assert(ctxMenuPrevented, 'contextmenu harus dipreventDefault');

const diffOption = config.options.find((o) => o.id === 'diff');
assert(diffOption, 'Opsi kesulitan diff harus ada');
assert.deepEqual(Array.from(diffOption.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

function startRound(level, diffKey, seed) {
  if (seed !== undefined) setSeed(seed);
  shell.level = level;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  keys.clear();
  config.onStart({ reason: 'start', options: { diff: diffKey }, level });
}

// Bangun struktur grid dari hasil render visual
function inspectBoard(time) {
  resetObserved();
  renderFn(time || 0.5);
  assert(observed.tiles.length > 0, 'Render harus menggambar ubin');
  const cellSize = observed.tiles[0].size;
  const xs = Array.from(new Set(observed.tiles.map((t) => t.x))).sort((a, b) => a - b);
  const ys = Array.from(new Set(observed.tiles.map((t) => t.y))).sort((a, b) => a - b);
  const cols = xs.length;
  const rows = ys.length;
  const ox = xs[0];
  const oy = ys[0];
  const board = Array.from({ length: rows }, () => Array(cols).fill(null));

  for (const t of observed.tiles) {
    const c = Math.round((t.x - ox) / cellSize);
    const r = Math.round((t.y - oy) / cellSize);
    board[r][c] = {
      r, c,
      kind: t.kind,
      x: t.x, y: t.y,
      cx: t.x + cellSize / 2,
      cy: t.y + cellSize / 2,
      flagged: false,
      num: 0,
      sonarGlow: t.sonarGlow || 0,
      exploded: Boolean(t.exploded),
    };
  }
  for (const f of observed.flags) {
    const c = Math.floor((f.cx - ox) / cellSize);
    const r = Math.floor((f.cy - oy) / cellSize);
    if (board[r] && board[r][c]) board[r][c].flagged = true;
  }
  for (const nm of observed.numbers) {
    const c = Math.floor((nm.x - ox) / cellSize);
    const r = Math.floor((nm.y - oy) / cellSize);
    if (board[r] && board[r][c] && board[r][c].kind === 'revealed') {
      board[r][c].num = nm.n;
    }
  }
  return { rows, cols, cellSize, ox, oy, board };
}

function clickCell(b, r, c, button) {
  const cell = b.board[r][c];
  handlers.pointerdown({ x: cell.cx, y: cell.cy, button: button || 0 });
  handlers.pointerup({});
}

function neighborsOf(b, r, c) {
  const list = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < b.rows && nc >= 0 && nc < b.cols) {
        const nb = b.board[nr][nc];
        if (nb && nb.kind !== 'coral') list.push(nb);
      }
    }
  }
  return list;
}

// 7. Cek skala ranjau 3 kesulitan & klik pertama 100% aman 3×3 di SEMUA 20 level
for (let lv = 1; lv <= 20; lv++) {
  startRound(lv, 'easy', 1000 + lv);
  const easyMines = hud.mines;
  startRound(lv, 'normal', 2000 + lv);
  const normMines = hud.mines;
  startRound(lv, 'hard', 3000 + lv);
  const hardMines = hud.mines;
  assert(easyMines < normMines && normMines < hardMines,
    'Level ' + lv + ' jumlah ranjau harus naik dari easy (' + easyMines + ') < normal (' + normMines + ') < hard (' + hardMines + ')');
  assert.equal(hud.level, lv + '/20');

  // Uji klik pertama aman 3×3 di level ini
  const before = inspectBoard(0.1);
  // Pilih sel non-karang dekat tengah
  let pick = null;
  for (let r = 1; r < before.rows - 1 && !pick; r++) {
    for (let c = 1; c < before.cols - 1 && !pick; c++) {
      if (before.board[r][c].kind === 'hidden') pick = before.board[r][c];
    }
  }
  assert(pick, 'Level ' + lv + ' harus punya sel aman untuk klik pertama');
  clickCell(before, pick.r, pick.c, 0);
  assert.equal(shell.state, 'playing', 'Klik pertama level ' + lv + ' tidak boleh meledak');

  const after = inspectBoard(0.2);
  // Pastikan titik klik & semua tetangga playable dalam zona 3×3 terbuka (adj === 0!)
  assert.equal(after.board[pick.r][pick.c].kind, 'revealed', 'Sel klik pertama level ' + lv + ' harus terbuka');
  assert.equal(after.board[pick.r][pick.c].num, 0, 'Sel klik pertama level ' + lv + ' harus bernilai 0 (bebas ranjau 3×3)');
  for (const nb of neighborsOf(after, pick.r, pick.c)) {
    assert.equal(nb.kind, 'revealed', 'Semua tetangga playable 3×3 klik pertama level ' + lv + ' harus terbuka aman');
  }
}

// 8. Uji pasang/lepas bendera (klik kanan, KeyF, & tombol alat BENDERA) + Radar Sonar (KeyR)
startRound(1, 'normal', 4242);
const bFlag = inspectBoard(0.1);
const initialMines = hud.mines;
clickCell(bFlag, 0, 0, 2); // klik kanan pasang bendera
assert.equal(hud.mines, initialMines - 1, 'Klik kanan harus memasang bendera dan mengurangi sisa ranjau');
assert(playedCues.has('ranjau-flag'), 'Pasang bendera harus memicu ranjau-flag');
let bCheck = inspectBoard(0.2);
assert.equal(bCheck.board[0][0].flagged, true, 'Bendera harus tergambar di (0,0)');

clickCell(bCheck, 0, 0, 2); // klik kanan lepas bendera
assert.equal(hud.mines, initialMines, 'Klik kanan ulang harus melepas bendera');

// Uji keyboard gerak kursor + KeyF + Space + KeyR
keyHandler('ArrowRight', { repeat: false });
keyHandler('KeyS', { repeat: false });
keyHandler('KeyF', { repeat: false });
assert.equal(hud.mines, initialMines - 1, 'KeyF harus memasang bendera pada posisi kursor');
keyHandler('KeyF', { repeat: false });
assert.equal(hud.mines, initialMines, 'KeyF kedua harus melepas bendera');

// Gali pertama lewat Space, lalu aktifkan Radar Sonar lewat KeyR
keyHandler('Space', { repeat: false });
assert.equal(shell.state, 'playing');
const minesBeforeSonar = hud.mines;
keyHandler('KeyR', { repeat: false });
assert.equal(hud.mines, minesBeforeSonar - 1, 'Radar Sonar (KeyR) harus menandai 1 ranjau aman');
assert(playedCues.has('ranjau-sonar'), 'Radar Sonar harus memicu ranjau-sonar');
const bSonar = inspectBoard(0.4);
assert(observed.waves > 0, 'Radar Sonar harus memunculkan gelombang sonar');

// Di mode normal hanya ada 1 Radar Sonar — KeyR kedua tidak boleh mengurangi ranjau lagi
keyHandler('KeyR', { repeat: false });
assert.equal(hud.mines, minesBeforeSonar - 1, 'Normal hanya memiliki 1 muatan Radar Sonar');

// 9. Solver deduksi logis (menguji Chord Reveal & simulasi MENANG sampai 1..3★)
function solveBoard(level, diffKey, seed, opts) {
  const allowRadar = Boolean(opts && opts.allowRadar);
  startRound(level, diffKey, seed);
  let b = inspectBoard(0.1);

  // Klik pertama pada sel playable tengah
  let startCell = null;
  let bestD = 1e9;
  for (let r = 0; r < b.rows; r++) {
    for (let c = 0; c < b.cols; c++) {
      if (b.board[r][c].kind === 'hidden') {
        const d = (r - b.rows / 2) ** 2 + (c - b.cols / 2) ** 2;
        if (d < bestD) { bestD = d; startCell = b.board[r][c]; }
      }
    }
  }
  clickCell(b, startCell.r, startCell.c, 0);

  let chordTriggered = false;
  let step = 0;
  while (shell.state === 'playing' && step < 400) {
    step++;
    updateFn(1 / 60);
    b = inspectBoard(step / 60);
    let progress = false;

    // A. Aturan 1: angka === jumlah tetangga tertutup (belum dibuka) -> tandai semua yang belum dibendera
    for (let r = 0; r < b.rows && !progress; r++) {
      for (let c = 0; c < b.cols && !progress; c++) {
        const cell = b.board[r][c];
        if (cell.kind !== 'revealed' || cell.num <= 0) continue;
        const nbs = neighborsOf(b, r, c);
        const hidden = nbs.filter((n) => n.kind === 'hidden');
        const unflagged = hidden.filter((n) => !n.flagged);
        if (hidden.length === cell.num && unflagged.length > 0) {
          clickCell(b, unflagged[0].r, unflagged[0].c, 2);
          progress = true;
        }
      }
    }
    if (progress) continue;

    // B. Aturan 2 (Chord Reveal!): angka === jumlah bendera tetangga & masih ada tetangga belum dibuka -> klik angka!
    for (let r = 0; r < b.rows && !progress; r++) {
      for (let c = 0; c < b.cols && !progress; c++) {
        const cell = b.board[r][c];
        if (cell.kind !== 'revealed' || cell.num <= 0) continue;
        const nbs = neighborsOf(b, r, c);
        const flagged = nbs.filter((n) => n.kind === 'hidden' && n.flagged);
        const unflagged = nbs.filter((n) => n.kind === 'hidden' && !n.flagged);
        if (flagged.length === cell.num && unflagged.length > 0) {
          clickCell(b, r, c, 0);
          chordTriggered = true;
          progress = true;
        }
      }
    }
    if (progress) continue;

    // C. Deduksi subset (perbandingan dua angka berdekatan)
    const constraints = [];
    for (let r = 0; r < b.rows; r++) {
      for (let c = 0; c < b.cols; c++) {
        const cell = b.board[r][c];
        if (cell.kind !== 'revealed' || cell.num <= 0) continue;
        const nbs = neighborsOf(b, r, c);
        const flagged = nbs.filter((n) => n.kind === 'hidden' && n.flagged);
        const unflagged = nbs.filter((n) => n.kind === 'hidden' && !n.flagged);
        if (unflagged.length > 0) {
          constraints.push({
            rem: cell.num - flagged.length,
            cells: unflagged,
            keys: new Set(unflagged.map((u) => u.r + ',' + u.c)),
          });
        }
      }
    }
    outerSub: for (let i = 0; i < constraints.length; i++) {
      for (let j = 0; j < constraints.length; j++) {
        if (i === j) continue;
        const A = constraints[i];
        const B = constraints[j];
        if (A.cells.length >= B.cells.length) continue;
        let isSubset = true;
        for (const k of A.keys) {
          if (!B.keys.has(k)) { isSubset = false; break; }
        }
        if (!isSubset) continue;
        const diffCells = B.cells.filter((u) => !A.keys.has(u.r + ',' + u.c));
        const diffRem = B.rem - A.rem;
        if (diffRem === 0 && diffCells.length > 0) {
          clickCell(b, diffCells[0].r, diffCells[0].c, 0);
          progress = true;
          break outerSub;
        }
        if (diffRem === diffCells.length && diffCells.length > 0) {
          clickCell(b, diffCells[0].r, diffCells[0].c, 2);
          progress = true;
          break outerSub;
        }
      }
    }
    if (progress) continue;

    // D. Jika sisa ranjau = 0, buka semua sel tertutup tak berbendera
    if (hud.mines === 0) {
      for (let r = 0; r < b.rows && !progress; r++) {
        for (let c = 0; c < b.cols && !progress; c++) {
          const cell = b.board[r][c];
          if (cell.kind === 'hidden' && !cell.flagged) {
            clickCell(b, r, c, 0);
            progress = true;
          }
        }
      }
      if (progress) continue;
    }

    // E. Jika diizinkan pakai Radar Sonar saat buntu
    if (allowRadar && keyHandler('KeyR', { repeat: false })) {
      const prevMines = hud.mines;
      updateFn(1 / 60);
      if (hud.mines !== prevMines || shell.state !== 'playing') continue;
    }

    // F. Tebakan probabilitas teraman sebagai cadangan
    let bestSafe = null;
    let bestRisk = 2;
    for (const ct of constraints) {
      const risk = ct.rem / ct.cells.length;
      if (risk < bestRisk) {
        bestRisk = risk;
        bestSafe = ct.cells[0];
      }
    }
    if (!bestSafe) {
      for (let r = 0; r < b.rows && !bestSafe; r++) {
        for (let c = 0; c < b.cols && !bestSafe; c++) {
          if (b.board[r][c].kind === 'hidden' && !b.board[r][c].flagged) {
            bestSafe = b.board[r][c];
          }
        }
      }
    }
    if (!bestSafe) break;
    clickCell(b, bestSafe.r, bestSafe.c, 0);
  }

  return { finish: lastFinish, chordTriggered };
}

// Cari seed deterministik yang tuntas bersih dengan logika untuk Lv 1 (3★), Lv 11 (peti + karang), dan Lv 20 (hard)
function findAndAssertWin(level, diffKey, allowRadar) {
  let won = null;
  for (let s = 1; s <= 40; s++) {
    const res = solveBoard(level, diffKey, level * 1000 + s * 37, { allowRadar });
    if (res.finish && res.finish.result === 'win' && res.chordTriggered) {
      won = res;
      break;
    }
  }
  assert(won, 'Level ' + level + ' (' + diffKey + ') harus berhasil dimenangkan dengan Chord Reveal');
  assert(won.finish.stars >= 1 && won.finish.stars <= 3, 'Bintang menang harus 1..3');
  assert(Number.isInteger(won.finish.score) && won.finish.score > 0, 'Skor menang harus integer > 0');
  return won;
}

const winLv1 = findAndAssertWin(1, 'normal', false);
assert.equal(winLv1.finish.stars, 3, 'Tuntas cepat & bersih tanpa habiskan Radar harus mendapat 3 bintang');
assert(playedCues.has('ranjau-chord'), 'Chord Reveal harus memicu suara ranjau-chord');

findAndAssertWin(11, 'easy', true); // Level dengan karang + 3 peti harta
assert(playedCues.has('ranjau-chest'), 'Membuka peti harta harus memicu suara ranjau-chest');

findAndAssertWin(20, 'hard', true); // Level puncak 10×11 "Palung Sonar Terakhir"

// 10. Uji Pelindung Hati (mode Santai) & Kondisi Kalah (menggali ranjau)
function findConfirmedMines(level, diffKey, seed) {
  startRound(level, diffKey, seed);
  let b = inspectBoard(0.1);
  clickCell(b, Math.floor(b.rows / 2), Math.floor(b.cols / 2), 0);
  b = inspectBoard(0.2);

  // Gunakan deduksi pasti atau Radar Sonar (lalu temukan posisi bendera) — lebih baik pakai deduksi pasti 100%
  const mines = [];
  for (let r = 0; r < b.rows; r++) {
    for (let c = 0; c < b.cols; c++) {
      const cell = b.board[r][c];
      if (cell.kind !== 'revealed' || cell.num <= 0) continue;
      const hidden = neighborsOf(b, r, c).filter((n) => n.kind === 'hidden');
      if (hidden.length === cell.num) {
        for (const h of hidden) {
          if (!mines.some((m) => m.r === h.r && m.c === h.c)) mines.push(h);
        }
      }
    }
  }
  return { b, mines };
}

// Cari papan dengan >= 2 ranjau terdeduksi pasti untuk menguji Pelindung Hati (easy) lalu kalah
let easySetup = null;
for (let s = 1; s <= 50; s++) {
  const probe = findConfirmedMines(4, 'easy', 9000 + s * 19);
  if (probe.mines.length >= 2) {
    easySetup = probe;
    break;
  }
}
assert(easySetup, 'Harus dapat menemukan >= 2 ranjau terdeduksi untuk uji Pelindung Hati');

// Gali ranjau ke-1 di mode Santai -> Pelindung Hati menyelamatkan!
clickCell(easySetup.b, easySetup.mines[0].r, easySetup.mines[0].c, 0);
assert.equal(shell.state, 'playing', 'Pelindung Hati di mode Santai harus menyelamatkan 1 kali salah gali');
assert(playedCues.has('ranjau-shield'), 'Pelindung Hati harus memicu suara ranjau-shield');

// Gali ranjau ke-2 di mode Santai -> sekarang kalah!
const bAfterShield = inspectBoard(0.4);
clickCell(bAfterShield, easySetup.mines[1].r, easySetup.mines[1].c, 0);
assert.equal(lastFinish?.result, 'lose', 'Menggali ranjau tanpa Pelindung Hati harus kalah');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0, 'Skor kalah harus integer >= 0');
assert(playedCues.has('ranjau-boom'), 'Ledakan ranjau harus memicu suara ranjau-boom');

// Uji tombol alat bawah kanvas (BENDERA -> ketuk ubin memasang bendera, lalu GALI kembali)
startRound(1, 'normal', 7777);
const bTools = inspectBoard(0.1);
const minesStart = hud.mines;
// Ketuk tombol BENDERA (x: 170..316, y: 588..662)
handlers.pointerdown({ x: 240, y: 620, button: 0 });
handlers.pointerup({});
clickCell(bTools, 0, 1, 0); // ketuk kiri dalam mode BENDERA memasang bendera
assert.equal(hud.mines, minesStart - 1, 'Ketuk kiri dalam mode BENDERA harus memasang bendera');
// Ketuk tombol GALI (x: 16..162, y: 588..662)
handlers.pointerdown({ x: 80, y: 620, button: 0 });
handlers.pointerup({});
clickCell(bTools, 2, 2, 0); // ketuk kiri dalam mode GALI menggali aman
assert.equal(shell.state, 'playing');

// Uji pause / resume
config.onPause();
config.onResume();

// Verifikasi seluruh 7 suara kustom terpicu selama tes
for (const cue of expectedCues) {
  assert(playedCues.has(cue), 'Suara ' + cue + ' seharusnya terpicu selama tes');
}

console.log('Taktik Ranjau: 20 sektor unik, 3 kesulitan, klik pertama aman 3x3, Chord Reveal, Bendera, Radar Sonar, Pelindung Hati, menang 1..3★, kalah 0★, 4 skin, & 7 suara lulus!');
