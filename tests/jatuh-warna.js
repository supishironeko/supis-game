/* Jalankan dengan node tests/jatuh-warna.js.
   Menguji kontrak Supis.mount, 50 level unik (5 Babak + 5 Boss), 3 kesulitan,
   7-Bag Randomizer, SRS Wall-Kick, Hold, Hard Drop, kontrol sentuh, anti-scroll keyboard,
   Mode Hiper-Kombo Fever & gelombang sampah terpola, AI bot,
   hapus baris, gali permata & bom emas hingga menang (1..3★), kondisi kalah (lose),
   9 Web Audio cues, dan 4 skin tanpa Path2D & tanpa dependensi eksternal. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeMockCtx(log) {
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
    strokeRect() {},
    fill() { record('F', [typeof this.fillStyle === 'string' ? this.fillStyle : 'grad']); },
    stroke() { record('S', [typeof this.strokeStyle === 'string' ? this.strokeStyle : 'grad']); },
    fillText(text) { record('T', [String(text)]); },
    measureText(text) { return { width: String(text).length * 7 }; },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    setLineDash() {},
  };
}

// 1. Verifikasi kesesuaian dengan js/config.js
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'jatuh-warna');
assert(gameCfg, 'Entri jatuh-warna harus ada di config.js');
assert.equal(gameCfg.levels, 50, 'config.js harus mencatat 50 level');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['akrilik', 'neon', 'kayu', 'berlian']);

// 2. Siapkan harness Supis (tanpa Path2D)
let config = null;
let keyHandler = null;
let botFn = null;
let updateFn = null;
let renderFn = null;
let lastFinish = null;
const definedSounds = {};
const playedCues = new Set();
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();

// Observasi state visual dari panggilan drawCell pada mock skin
let obsBoard = [];
let obsActive = [];
let obsGhost = [];
let obsActiveType = null;

function resetObserved() {
  obsBoard = Array.from({ length: 20 }, () => new Array(10).fill(null));
  obsActive = [];
  obsGhost = [];
  obsActiveType = null;
}

const shell = {
  state: 'ready',
  level: 1,
  options: { diff: 'normal' },
  keys,
  stage: {},
  onKey(fn) { keyHandler = fn; },
  setHud(id, value) { hud[id] = value; },
  bot(fn) { botFn = fn; },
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
  setPointerCapture() {},
  addEventListener(name, fn) { handlers[name] = fn; },
};

const renderCtx = makeMockCtx();

const Supis = {
  reducedMotion: false,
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
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.akrilik;
      if (!base) return null;
      return {
        ...base,
        drawCell(ctx, x, y, size, type, time, opts) {
          if (opts && opts.locked && Number.isInteger(opts.row) && Number.isInteger(opts.col)) {
            obsBoard[opts.row][opts.col] = type;
          } else if (opts && opts.active && Number.isInteger(opts.row) && Number.isInteger(opts.col)) {
            obsActive.push([opts.col, opts.row]);
            obsActiveType = type;
          } else if (opts && opts.ghost && Number.isInteger(opts.row) && Number.isInteger(opts.col)) {
            obsGhost.push([opts.col, opts.row]);
          }
          base.drawCell(ctx, x, y, size, type, time, opts);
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
    return {
      canvas,
      ctx: renderCtx,
      w,
      h,
      toLogical: (e) => ({ x: e.x ?? e.clientX ?? 0, y: e.y ?? e.clientY ?? 0 }),
    };
  },
};

// Seed PRNG deterministik agar pengujian stabil 100% di setiap run
let rngState = 2463534242;
function seededRandom() {
  rngState ^= rngState << 13;
  rngState ^= rngState >>> 17;
  rngState ^= rngState << 5;
  return ((rngState >>> 0) % 1000000) / 1000000;
}

const sandbox = {
  window: { Supis },
  document: { addEventListener() {} },
  Math: Object.assign(Object.create(Math), { random: seededRandom }),
};

vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/jatuh-warna.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/jatuh-warna.js'), 'utf8'), sandbox);

function observe(t) {
  resetObserved();
  renderFn(t || 0);
  return {
    board: obsBoard.map((r) => r.slice()),
    active: obsActive.slice(),
    ghost: obsGhost.slice(),
    type: obsActiveType,
  };
}

function startRound(level, diffKey) {
  shell.level = level;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  keys.clear();
  config.onStart({ reason: 'start', options: { diff: diffKey }, level });
}

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['jatuh-warna'];
assert(skinPack, 'Skin jatuh-warna harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);
const previewSignatures = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 0.35);
  assert(ops.length > 25, 'Preview skin ' + id + ' harus menggambar banyak elemen');
  previewSignatures.add(JSON.stringify(ops));

  const s = skinPack.data[id];
  const mctx = makeMockCtx();
  for (const cellType of ['I', 'O', 'T', 'S', 'Z', 'J', 'L', 'G', 'M', 'B']) {
    s.drawCell(mctx, 22, 28, 27, cellType, 1.2, {});
    s.drawCell(mctx, 22, 28, 27, cellType, 1.2, { ghost: true });
  }
  s.drawClearSweep(mctx, 22, 500, 270, 27, 0.5, 1.2);
  s.drawSpark(mctx, { x: 100, y: 100, size: 4, rot: 0.7, color: '#ffffff', alpha: 0.9 });
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus berbeda satu sama lain');

// 4. Verifikasi 9 cue Web Audio
for (const cue of ['jatuh-move', 'jatuh-rot', 'jatuh-drop', 'jatuh-lock', 'jatuh-clear', 'jatuh-quad', 'jatuh-hold', 'jatuh-gem', 'jatuh-fever']) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi 50 level (name & goal unik, 5 Boss), 3 kesulitan, preset valid, touchAction
assert.equal(config.campaign.length, 50, 'Harus ada 50 level');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
assert.equal(config.campaign[0].name, 'Langkah Pertama', 'Level 1 harus tetap Langkah Pertama');
assert.equal(config.campaign[49].name, 'Mahkota Gravitasi Abadi', 'Level 50 harus bernama Mahkota Gravitasi Abadi');
for (const bossLv of [10, 20, 30, 40, 50]) {
  assert.equal(config.campaign[bossLv - 1].boss, true, 'Level ' + bossLv + ' harus bertanda boss: true');
}
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

const diffOption = config.options.find((o) => o.id === 'diff');
assert(diffOption, 'Opsi kesulitan diff harus ada');
assert.deepEqual(Array.from(diffOption.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

for (let i = 0; i < config.campaign.length; i++) {
  const lv = config.campaign[i];
  const preset = lv.preset || [];
  assert(preset.length <= 10, 'Preset level ' + (i + 1) + ' maksimal 10 baris agar ruang muncul aman');
  let gems = 0;
  let bombs = 0;
  for (const row of preset) {
    assert.equal(row.length, 10, 'Baris preset level ' + (i + 1) + ' harus panjang 10');
    assert(row.includes('.'), 'Baris preset level ' + (i + 1) + ' harus punya celah kosong');
    for (const ch of row) {
      if (ch === 'M') gems++;
      if (ch === 'B') bombs++;
    }
  }
  if (lv.mode === 'gems') assert.equal(gems, lv.target, 'Jumlah permata level ' + (i + 1) + ' harus cocok target');
  if (lv.mode === 'bombs') assert.equal(bombs, lv.target, 'Jumlah bom emas level ' + (i + 1) + ' harus cocok target');
}

// 6. Verifikasi 3 Kesulitan: kecepatan jatuh easy < normal < hard
function measureFallRows(diffKey) {
  startRound(1, diffKey);
  const s0 = observe(0);
  const y0 = Math.min(...s0.active.map((p) => p[1]));
  for (let i = 0; i < 180; i++) updateFn(1 / 60); // 3 detik
  const s1 = observe(3);
  const y1 = Math.min(...s1.active.map((p) => p[1]));
  return y1 - y0;
}
const fallEasy = measureFallRows('easy');
const fallNormal = measureFallRows('normal');
const fallHard = measureFallRows('hard');
assert(fallEasy < fallNormal && fallNormal < fallHard,
  'Kecepatan jatuh harus easy (' + fallEasy + ') < normal (' + fallNormal + ') < hard (' + fallHard + ')');

// 7. Verifikasi 7-Bag Randomizer (21 balok = 3 kantong × 7 jenis unik)
startRound(1, 'normal');
const seenSequence = [];
for (let k = 0; k < 21; k++) {
  const snap = observe(k * 0.1);
  assert(snap.type, 'Balok aktif harus ada pada langkah ' + k);
  seenSequence.push(snap.type);
  // Geser ke kiri/kanan bergantian lalu hard drop agar tidak cepat penuh
  for (let m = 0; m < (k % 3 === 0 ? 4 : 0); m++) keyHandler('ArrowLeft', { repeat: false });
  for (let m = 0; m < (k % 3 === 2 ? 4 : 0); m++) keyHandler('ArrowRight', { repeat: false });
  keyHandler('Space', { repeat: false });
  // Selesaikan potensi animasi line clear
  for (let f = 0; f < 20; f++) updateFn(1 / 60);
  if (lastFinish) break;
}
assert(seenSequence.length >= 14, 'Minimal 2 kantong 7-bag harus teramati');
for (let b = 0; b + 7 <= seenSequence.length; b += 7) {
  const chunk = seenSequence.slice(b, b + 7);
  assert.equal(new Set(chunk).size, 7, 'Setiap kantong 7-Bag harus berisi 7 jenis tetromino unik: ' + chunk.join(','));
}

// 8. Verifikasi Hold (Simpan) & anti-scroll keyboard — menukar & mengunci 1x per giliran
startRound(1, 'normal');
assert.equal(keyHandler('ArrowLeft', { repeat: false }), true, 'ArrowLeft harus mengembalikan true (anti-scroll)');
assert.equal(keyHandler('ArrowRight', { repeat: false }), true, 'ArrowRight harus mengembalikan true (anti-scroll)');
assert.equal(keyHandler('ArrowUp', { repeat: false }), true, 'ArrowUp harus mengembalikan true (anti-scroll)');
assert.equal(keyHandler('ArrowDown', { repeat: false }), true, 'ArrowDown harus mengembalikan true (anti-scroll)');
assert.equal(keyHandler('KeyQ', { repeat: false }), false, 'Tombol tak terpakai harus mengembalikan false');
const firstType = observe(0).type;
assert.equal(keyHandler('KeyC', { repeat: false }), true, 'KeyC harus mengembalikan true');
const afterHoldType = observe(0.05).type;
assert.notEqual(afterHoldType, firstType, 'Hold pertama harus mengganti balok aktif dengan balok berikutnya');
// Hold kedua sebelum lock harus ditolak
keyHandler('KeyC', { repeat: false });
assert.equal(observe(0.1).type, afterHoldType, 'Hold kedua sebelum lock tidak boleh menukar lagi');
// Setelah Hard Drop (lock), Hold boleh dipakai lagi dan mengembalikan firstType
assert.equal(keyHandler('Space', { repeat: false }), true, 'Space harus mengembalikan true (anti-scroll)');
for (let f = 0; f < 20; f++) updateFn(1 / 60);
keyHandler('KeyC', { repeat: false });
assert.equal(observe(0.2).type, firstType, 'Hold setelah lock harus mengembalikan balok yang disimpan');

// 8b. Uji AI bot (shell.bot) menjatuhkan balok dengan rapi tanpa error
assert.equal(typeof botFn, 'function', 'shell.bot harus didaftarkan');
startRound(22, 'normal');
const scoreBeforeBot = hud.score;
const aiBotMock = {
  skill: 0.9,
  level: 'hard',
  rand: seededRandom,
  press(code) { keyHandler(code, { repeat: false }); },
  hold(code, on) { if (on) keys.add(code); else keys.delete(code); },
};
for (let f = 0; f < 240 && !lastFinish; f++) {
  botFn(1 / 60, aiBotMock);
  updateFn(1 / 60);
}
assert(hud.score > scoreBeforeBot || lastFinish, 'AI bot harus aktif memindahkan & menjatuhkan balok');

// 9. Verifikasi Rotasi & SRS Wall-Kick di dinding kiri dan kanan
startRound(1, 'normal');
// Cari balok non-O agar rotasi mengubah orientasi
for (let tries = 0; tries < 7; tries++) {
  if (observe(0).type !== 'O') break;
  keyHandler('Space', { repeat: false });
  for (let f = 0; f < 20; f++) updateFn(1 / 60);
}
// Putar sekali jadi vertikal, dorong mentok ke dinding kiri, lalu putar lagi (harus wall-kick masuk!)
keyHandler('ArrowUp', { repeat: false });
for (let i = 0; i < 8; i++) keyHandler('ArrowLeft', { repeat: false });
const beforeWallKick = observe(0).active;
const minXBefore = Math.min(...beforeWallKick.map((p) => p[0]));
assert.equal(minXBefore, 0, 'Balok harus menempel di dinding kiri (kolom 0)');
keyHandler('ArrowUp', { repeat: false });
const afterWallKick = observe(0.05).active;
assert.equal(afterWallKick.length, 4, 'Balok harus tetap terdiri dari 4 sel setelah wall-kick');
assert(afterWallKick.every(([c, r]) => c >= 0 && c < 10 && r < 20), 'Semua sel harus dalam batas sumur setelah wall-kick');
assert.notDeepEqual(afterWallKick, beforeWallKick, 'SRS Wall-Kick di dinding kiri harus berhasil memutar balok');

// Uji juga putar berlawanan arah jarum jam (KeyZ) di dinding kanan
for (let i = 0; i < 10; i++) keyHandler('ArrowRight', { repeat: false });
const beforeRightKick = observe(0.1).active;
keyHandler('KeyZ', { repeat: false });
const afterRightKick = observe(0.15).active;
assert(afterRightKick.every(([c, r]) => c >= 0 && c < 10 && r < 20), 'Semua sel harus valid setelah wall-kick kanan');
assert.notDeepEqual(afterRightKick, beforeRightKick, 'SRS Wall-Kick (KeyZ) di dinding kanan harus berhasil');

// 10. Verifikasi Kontrol Sentuh (5 tombol bawah & gestur sumur)
startRound(1, 'normal');
const beforeTouchLeft = Math.min(...observe(0).active.map((p) => p[0]));
// Ketuk tombol ◀ (x ~ 58, y ~ 625)
handlers.pointerdown({ x: 58, y: 625, pointerId: 1 });
handlers.pointerup({ x: 58, y: 625, pointerId: 1 });
assert(Math.min(...observe(0.05).active.map((p) => p[0])) < beforeTouchLeft, 'Tombol sentuh ◀ harus menggeser ke kiri');
// Ketuk tombol ▶ (x ~ 149, y ~ 625)
handlers.pointerdown({ x: 149, y: 625, pointerId: 2 });
handlers.pointerup({ x: 149, y: 625, pointerId: 2 });
assert.equal(Math.min(...observe(0.1).active.map((p) => p[0])), beforeTouchLeft, 'Tombol sentuh ▶ harus menggeser kembali ke kanan');
// Ketuk tombol ⇄ Simpan (x ~ 422, y ~ 625)
const beforeTouchHold = observe(0.1).type;
handlers.pointerdown({ x: 422, y: 625, pointerId: 3 });
handlers.pointerup({ x: 422, y: 625, pointerId: 3 });
assert.notEqual(observe(0.15).type, beforeTouchHold, 'Tombol sentuh ⇄ harus memicu Simpan');
// Usap bawah di area sumur → Hard Drop
const scoreBeforeSwipeDrop = hud.score;
handlers.pointerdown({ x: 150, y: 200, pointerId: 4 });
handlers.pointermove({ x: 150, y: 270, pointerId: 4 });
handlers.pointerup({ x: 150, y: 270, pointerId: 4 });
assert(hud.score > scoreBeforeSwipeDrop, 'Usap bawah di sumur harus memicu Hard Drop dan menambah skor');

// 11. Verifikasi Kondisi Kalah (Sumur Penuh)
startRound(1, 'hard');
for (let step = 0; step < 60 && !lastFinish; step++) {
  keyHandler('Space', { repeat: false });
  for (let f = 0; f < 4; f++) updateFn(1 / 60);
}
assert.equal(lastFinish?.result, 'lose', 'Menumpuk balok sampai puncak harus memicu kondisi kalah');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0, 'Skor kalah harus integer >= 0');

// 12. Simulasi AI Bot untuk Menang (Baris Lv 1, Gali Permata Lv 6, Bom Emas Lv 11)
const BOT_SHAPES = {
  I: [[[0, 1], [1, 1], [2, 1], [3, 1]], [[2, 0], [2, 1], [2, 2], [2, 3]], [[0, 2], [1, 2], [2, 2], [3, 2]], [[1, 0], [1, 1], [1, 2], [1, 3]]],
  O: [[[1, 0], [2, 0], [1, 1], [2, 1]]],
  T: [[[1, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [2, 1], [1, 2]], [[0, 1], [1, 1], [2, 1], [1, 2]], [[1, 0], [0, 1], [1, 1], [1, 2]]],
  S: [[[1, 0], [2, 0], [0, 1], [1, 1]], [[1, 0], [1, 1], [2, 1], [2, 2]]],
  Z: [[[0, 0], [1, 0], [1, 1], [2, 1]], [[2, 0], [1, 1], [2, 1], [1, 2]]],
  J: [[[0, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [1, 2]], [[0, 1], [1, 1], [2, 1], [2, 2]], [[1, 0], [1, 1], [0, 2], [1, 2]]],
  L: [[[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [1, 2], [2, 2]], [[0, 1], [1, 1], [2, 1], [0, 2]], [[0, 0], [1, 0], [1, 1], [1, 2]]],
};

function evaluatePlacement(grid, type, rotIdx, targetLeftCol) {
  const shape = BOT_SHAPES[type][rotIdx];
  const minSx = Math.min(...shape.map((s) => s[0]));
  const maxSx = Math.max(...shape.map((s) => s[0]));
  const width = maxSx - minSx + 1;
  if (targetLeftCol < 0 || targetLeftCol + width > 10) return null;

  const ox = targetLeftCol - minSx;
  let oy = -2;
  const fits = (yy) => shape.every(([sx, sy]) => {
    const cx = ox + sx;
    const cy = yy + sy;
    if (cx < 0 || cx >= 10 || cy >= 20) return false;
    if (cy >= 0 && grid[cy][cx] !== null) return false;
    return true;
  });
  if (!fits(0)) return null;
  while (fits(oy + 1)) oy++;

  const sim = grid.map((r) => r.slice());
  for (const [sx, sy] of shape) {
    const cx = ox + sx;
    const cy = oy + sy;
    if (cy < 0) return null;
    sim[cy][cx] = type;
  }

  // Hitung garis penuh & target permata/bom yang tersapu
  let cleared = 0;
  let specialHits = 0;
  const remaining = [];
  const fullSet = new Set();
  for (let r = 0; r < 20; r++) {
    if (sim[r].every((c) => c !== null)) fullSet.add(r);
  }
  const clearSet = new Set(fullSet);
  for (const r of fullSet) {
    if (sim[r].includes('B') && r + 1 < 20) clearSet.add(r + 1);
  }
  for (let r = 0; r < 20; r++) {
    if (clearSet.has(r)) {
      cleared++;
      for (const ch of sim[r]) if (ch === 'M' || ch === 'B') specialHits++;
    } else {
      remaining.push(sim[r]);
    }
  }
  while (remaining.length < 20) remaining.unshift(new Array(10).fill(null));

  // Heuristik klasik + prioritas menggali baris target ('M' / 'B') teratas
  const heights = new Array(10).fill(0);
  let holes = 0;
  let blockades = 0;
  for (let c = 0; c < 10; c++) {
    let seenBlock = false;
    let blocksAbove = 0;
    for (let r = 0; r < 20; r++) {
      if (remaining[r][c] !== null) {
        if (!seenBlock) heights[c] = 20 - r;
        seenBlock = true;
        blocksAbove++;
      } else if (seenBlock) {
        holes++;
        blockades += blocksAbove;
      }
    }
  }
  let aggHeight = 0;
  let bumpiness = 0;
  for (let c = 0; c < 10; c++) {
    aggHeight += heights[c];
    if (c > 0) bumpiness += Math.abs(heights[c] - heights[c - 1]);
  }
  const maxH = Math.max(...heights);

  // Cari baris target ('M' atau 'B') paling atas dan ukur berapa banyak sel yang sudah terisi
  let targetRowBonus = 0;
  let topTargetRow = -1;
  for (let r = 0; r < 20; r++) {
    if (remaining[r].includes('M') || remaining[r].includes('B')) {
      topTargetRow = r;
      break;
    }
  }
  if (topTargetRow !== -1) {
    let filledInTarget = 0;
    let blockedTargetHoles = 0;
    for (let c = 0; c < 10; c++) {
      if (remaining[topTargetRow][c] !== null) {
        filledInTarget++;
      } else {
        for (let rr = 0; rr < topTargetRow; rr++) {
          if (remaining[rr][c] !== null) blockedTargetHoles++;
        }
      }
    }
    targetRowBonus = filledInTarget * 2.2 - blockedTargetHoles * 9.5;
  }

  return (
    cleared * 9.0 +
    specialHits * 28.0 +
    targetRowBonus -
    aggHeight * 0.45 -
    holes * 8.5 -
    blockades * 1.1 -
    bumpiness * 0.25 -
    maxH * 0.5
  );
}

function playLevelWithBot(level, diffKey, maxPieces) {
  startRound(level, diffKey);
  for (let p = 0; p < maxPieces && !lastFinish; p++) {
    // Tunggu animasi line clear selesai jika masih berjalan
    for (let w = 0; w < 22 && !lastFinish; w++) {
      const s = observe(p * 0.3 + w * 0.016);
      if (s.type && s.active.length === 4) break;
      updateFn(1 / 60);
    }
    if (lastFinish) break;

    const snap = observe(p * 0.3);
    if (!snap.type) break;

    const rots = BOT_SHAPES[snap.type];
    let bestScore = -Infinity;
    let bestRot = 0;
    let bestCol = 0;

    for (let r = 0; r < rots.length; r++) {
      for (let col = 0; col < 10; col++) {
        const val = evaluatePlacement(snap.board, snap.type, r, col);
        if (val !== null && val > bestScore) {
          bestScore = val;
          bestRot = r;
          bestCol = col;
        }
      }
    }

    // Lakukan rotasi yang dipilih
    for (let r = 0; r < bestRot; r++) {
      keyHandler('ArrowUp', { repeat: false });
    }
    // Baca posisi kiri balok saat ini lalu geser ke bestCol
    const afterRot = observe(p * 0.3 + 0.05);
    const curLeft = Math.min(...afterRot.active.map((c) => c[0]));
    const delta = bestCol - curLeft;
    const key = delta < 0 ? 'ArrowLeft' : 'ArrowRight';
    for (let s = 0; s < Math.abs(delta); s++) {
      keyHandler(key, { repeat: false });
    }
    // Jatuh keras
    keyHandler('Space', { repeat: false });
    for (let f = 0; f < 18 && !lastFinish; f++) updateFn(1 / 60);
  }
  return lastFinish;
}

// Menang di Lv 1 (Bersihkan Garis), Lv 6 (Gali Permata), Lv 11 (Bom Emas), dan Lv 21 (Babak 3 Gali Tangga)
const winLines = playLevelWithBot(1, 'normal', 160);
assert.equal(winLines?.result, 'win', 'Level 1 (Bersihkan Garis) harus bisa dituntaskan sampai menang');
assert(winLines.stars >= 1 && winLines.stars <= 3, 'Bintang Lv 1 harus 1..3, dapat ' + winLines.stars);
assert(Number.isInteger(winLines.score) && winLines.score > 0, 'Skor menang Lv 1 harus integer > 0');

const winGems = playLevelWithBot(6, 'easy', 200);
assert.equal(winGems?.result, 'win', 'Level 6 (Gali Permata) harus bisa dituntaskan sampai menang');
assert(winGems.stars >= 1 && winGems.stars <= 3, 'Bintang Lv 6 harus 1..3, dapat ' + winGems.stars);
assert(Number.isInteger(winGems.score) && winGems.score > 0, 'Skor menang Lv 6 harus integer > 0');

const winBombs = playLevelWithBot(11, 'hard', 200);
assert.equal(winBombs?.result, 'win', 'Level 11 (Balok Bom Emas) harus bisa dituntaskan sampai menang');
assert(winBombs.stars >= 1 && winBombs.stars <= 3, 'Bintang Lv 11 harus 1..3, dapat ' + winBombs.stars);
assert(Number.isInteger(winBombs.score) && winBombs.score > 0, 'Skor menang Lv 11 harus integer > 0');

const winBabak3 = playLevelWithBot(25, 'easy', 240);
assert.equal(winBabak3?.result, 'win', 'Level 25 (Babak 3 Sprint Hiper-Kombo) harus bisa dituntaskan sampai menang');

// Bom tidak meledak berantai tanpa batas: misi bom tidak boleh tuntas hanya dengan satu balok
for (const lv of [15, 26, 29, 34, 46]) {
  for (let round = 0; round < 6; round++) {
    playLevelWithBot(lv, 'normal', 1);
    for (let f = 0; f < 60 && !lastFinish; f++) updateFn(1 / 60);
    assert.equal(lastFinish, null, 'Level ' + lv + ' tidak boleh tuntas dengan balok pertama');
  }
}

// 12b. Verifikasi gelombang sampah terpola (stairs/zigzag/center/edges) berjalan lancar saat riseTimer habis
for (const patLv of [22, 24, 26, 28]) {
  startRound(patLv, 'hard');
  const b0 = observe(0).board;
  for (let f = 0; f < 900 && !lastFinish; f++) updateFn(1 / 60);
  const b1 = observe(15).board;
  assert(b1.some((row) => row.includes('G')), 'Gelombang sampah terpola pada Lv ' + patLv + ' harus mendorong baris sampah');
  void b0;
}

// 13. Uji seluruh 50 level dapat dimuat dan dirender bersih tanpa error
for (let lv = 1; lv <= 50; lv++) {
  startRound(lv, ['easy', 'normal', 'hard'][(lv - 1) % 3]);
  const s = observe(lv * 0.2);
  assert.equal(hud.level, lv + '/50');
  assert(s.active.length === 4, 'Level ' + lv + ' harus memunculkan balok aktif 4 sel');
  assert(s.ghost.length === 4, 'Level ' + lv + ' harus menggambar bayangan jatuh 4 sel');
}

// Uji pause / resume
config.onPause();
config.onResume();

// Verifikasi cue suara inti termasuk Hiper-Kombo Fever benar-benar terpicu selama permainan
for (const cue of ['jatuh-move', 'jatuh-rot', 'jatuh-drop', 'jatuh-lock', 'jatuh-clear', 'jatuh-hold', 'jatuh-gem', 'jatuh-fever']) {
  assert(playedCues.has(cue), 'Cue suara ' + cue + ' harus terpicu dalam simulasi');
}

console.log(
  'Jatuh Warna: 50 level unik (5 Babak + 5 Boss), 3 kesulitan, 7-Bag, SRS Wall-Kick, Hold, Hard Drop, kontrol sentuh, ' +
  'Hiper-Kombo Fever, gelombang terpola, AI bot, menang (Lv 1: ' + winLines.stars + '★, Lv 6: ' + winGems.stars + '★, Lv 11: ' + winBombs.stars + '★, Lv 25: ' + winBabak3.stars + '★), ' +
  'kalah (lose), 4 skin & semua suara LULUS!'
);
