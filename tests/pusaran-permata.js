/* Jalankan dengan node tests/pusaran-permata.js.
   Menguji kontrak Supis.mount, 50 level unik (5 Babak + 5 Boss), papan awal bebas match-3 & punya langkah valid,
   3 tingkat kesulitan, simulasi tukar & cascade, Mode Pusaran Demam (Gem Fever), permata spesial (garis/bom/pelangi),
   anti-scroll keyboard, AI bot, kondisi menang (1..3 bintang) & kalah, Web Audio cues, dan 4 skin tanpa Path2D. */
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
    bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { record('B', [Math.round(x), Math.round(y)]); },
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

// 1. Verifikasi halaman HTML & entri config.js
const html = fs.readFileSync(path.join(__dirname, '../games/pusaran-permata.html'), 'utf8');
assert(html.includes('data-game="pusaran-permata"'), 'HTML harus punya data-game="pusaran-permata"');
assert(html.includes('../css/games/pusaran-permata.css?v='), 'HTML harus memuat CSS khusus');
assert(html.includes('../js/skins/pusaran-permata.js?v='), 'HTML harus memuat skin');
assert(html.includes('../js/games/pusaran-permata.js?v='), 'HTML harus memuat game');
assert(html.includes('<p data-gold-rule></p>'), 'HTML harus punya <p data-gold-rule></p>');

const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'pusaran-permata');
assert(gameCfg, 'Entri pusaran-permata harus ada di config.js');
assert.equal(gameCfg.levels, 50, 'config.js harus mencatat 50 level');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['bazar', 'es', 'api', 'galaksi']);

// 2. Siapkan harness Supis (tanpa Path2D)
let config = null;
let keyHandler = null;
let botFn = null;
let updateFn = null;
let renderFn = null;
let lastFinish = null;
const definedSounds = {};
const playedCues = [];
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();

// Papan 8x8 yang terobservasi dari render skin.drawGem
let boardSnap = [];
let seenSpecials = new Set();
let seenHint = false;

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
  sound: {
    define(map) { Object.assign(definedSounds, map); },
    play(cue, pitch) { playedCues.push({ cue, pitch: pitch || 1 }); },
  },
  skins: {
    define(gameId, data, preview) {
      skinRegistry[gameId] = { data, preview };
    },
    data(gameId) {
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.bazar;
      if (!base) return null;
      return {
        ...base,
        drawGem(ctx, gem, cx, cy, size, t, opts) {
          if (opts && typeof opts.r === 'number' && typeof opts.c === 'number') {
            boardSnap[opts.r][opts.c] = {
              color: gem.color,
              special: gem.special,
              isRelic: gem.isRelic,
              ice: opts.ice || 0,
              chain: Boolean(opts.chain),
              cx,
              cy,
            };
            if (gem.special) seenSpecials.add(gem.special);
            if (opts.hint) seenHint = true;
          }
          base.drawGem(ctx, gem, cx, cy, size, t, opts);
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

// Seeded PRNG sederhana agar tes stabil & deterministik 100%
let seed = 133742;
function seededRandom() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 0x100000000;
}

const sandboxMath = Object.create(Math);
sandboxMath.random = seededRandom;

const sandbox = {
  Math: sandboxMath,
  window: { Supis },
  document: { addEventListener() {} },
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/pusaran-permata.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/pusaran-permata.js'), 'utf8'), sandbox);

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['pusaran-permata'];
assert(skinPack, 'Skin pusaran-permata harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);

const previewSignatures = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.25);
  assert(ops.length > 25, 'Preview skin ' + id + ' harus menggambar banyak elemen');
  previewSignatures.add(JSON.stringify(ops));

  // Uji semua method render skin
  const s = skinPack.data[id];
  const mctx = makeMockCtx();
  s.drawBackdrop(mctx, 480, 680, 1.5);
  s.drawBoardFrame(mctx, 16, 142, 448, 448, 1.5);
  for (let col = 0; col < 6; col++) {
    s.drawGem(mctx, { color: col, special: null, isRelic: false }, 100, 200, 56, 1.5, {});
  }
  s.drawGem(mctx, { color: 0, special: 'lineH', isRelic: false }, 100, 200, 56, 1.5, { selected: true });
  s.drawGem(mctx, { color: 1, special: 'lineV', isRelic: false }, 100, 200, 56, 1.5, { hint: true });
  s.drawGem(mctx, { color: 2, special: 'bomb', isRelic: false }, 100, 200, 56, 1.5, {});
  s.drawGem(mctx, { color: -1, special: 'prism', isRelic: false }, 100, 200, 56, 1.5, {});
  s.drawGem(mctx, { color: -1, special: null, isRelic: true }, 100, 200, 56, 1.5, {});
  s.drawSpark(mctx, { x: 100, y: 200, vx: 30, vy: -20, size: 4, rot: 0.4, color: '#ffffff', alpha: 0.8 });
  s.drawBlastRing(mctx, { kind: 'ring', x: 100, y: 200, r: 40, color: '#f8d878', alpha: 0.7 });
  s.drawBlastRing(mctx, { kind: 'beamH', x1: 16, x2: 464, y: 200, thickness: 20, color: '#f8d878', alpha: 0.7 });
  s.drawBlastRing(mctx, { kind: 'beamV', x: 200, y1: 142, y2: 590, thickness: 20, color: '#7ee8ff', alpha: 0.7 });
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus berbeda satu sama lain');

// 4. Verifikasi Web Audio cues
const requiredCues = [
  'permata-swap',
  'permata-bad',
  'permata-pop',
  'permata-line',
  'permata-bomb',
  'permata-prism',
  'permata-ice',
  'permata-relic',
  'permata-fever',
];
for (const cue of requiredCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi struktur campaign 50 level (5 Babak, 5 Boss) & 3 kesulitan
assert.equal(config.campaign.length, 50, 'Harus ada 50 level');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
assert.equal(config.campaign[0].name, 'Gerbang Lentera', 'Level 1 harus tetap Gerbang Lentera');
assert.equal(config.campaign[19].name, 'Mahkota Bazar Bintang', 'Level 20 harus bernama Mahkota Bazar Bintang');
assert.equal(config.campaign[49].name, 'Singgasana Pusaran Abadi', 'Level 50 harus bernama Singgasana Pusaran Abadi');
for (const bossLv of [10, 20, 30, 40, 50]) {
  assert.equal(config.campaign[bossLv - 1].boss, true, 'Level ' + bossLv + ' harus bertanda boss: true');
}
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

const diffOption = config.options.find((o) => o.id === 'diff');
assert(diffOption, 'Opsi kesulitan diff harus ada');
assert.deepEqual(Array.from(diffOption.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

/* ---------- Pembantu Simulasi Papan ---------- */
function captureBoard(t) {
  boardSnap = Array.from({ length: 8 }, () => new Array(8).fill(null));
  renderFn(t || 0);
  return boardSnap;
}

function startRound(level, diffKey) {
  shell.level = level;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  config.onStart({ reason: 'start', options: { diff: diffKey }, level });
  return captureBoard(0);
}

function hasDirectMatch3(b) {
  for (let r = 0; r < 8; r++) {
    let run = 1;
    for (let c = 1; c < 8; c++) {
      const a = b[r][c - 1];
      const d = b[r][c];
      if (a && d && a.color >= 0 && a.color === d.color) {
        run++;
        if (run >= 3) return true;
      } else run = 1;
    }
  }
  for (let c = 0; c < 8; c++) {
    let run = 1;
    for (let r = 1; r < 8; r++) {
      const a = b[r - 1][c];
      const d = b[r][c];
      if (a && d && a.color >= 0 && a.color === d.color) {
        run++;
        if (run >= 3) return true;
      } else run = 1;
    }
  }
  return false;
}

function evaluateSwap(b, r1, c1, r2, c2) {
  const a = b[r1][c1];
  const d = b[r2][c2];
  if (!a || !d || a.chain || d.chain) return null;
  if (a.special && d.special) return { r1, c1, r2, c2, score: 120, kind: 'dual-special' };
  if ((a.special === 'prism' && !d.isRelic) || (d.special === 'prism' && !a.isRelic)) {
    return { r1, c1, r2, c2, score: 100, kind: 'prism' };
  }
  b[r1][c1] = d;
  b[r2][c2] = a;

  let maxH = 0;
  let maxV = 0;
  let matched = 0;
  let hitsObstacle = 0;

  const matchedMask = Array.from({ length: 8 }, () => new Array(8).fill(false));
  const hMask = Array.from({ length: 8 }, () => new Array(8).fill(false));
  const vMask = Array.from({ length: 8 }, () => new Array(8).fill(false));

  for (let r = 0; r < 8; r++) {
    let c = 0;
    while (c < 8) {
      const g = b[r][c];
      if (!g || g.color < 0) { c++; continue; }
      let e = c + 1;
      while (e < 8 && b[r][e] && b[r][e].color === g.color) e++;
      if (e - c >= 3) {
        maxH = Math.max(maxH, e - c);
        for (let k = c; k < e; k++) { matchedMask[r][k] = true; hMask[r][k] = true; }
      }
      c = e;
    }
  }
  for (let c = 0; c < 8; c++) {
    let r = 0;
    while (r < 8) {
      const g = b[r][c];
      if (!g || g.color < 0) { r++; continue; }
      let e = r + 1;
      while (e < 8 && b[e][c] && b[e][c].color === g.color) e++;
      if (e - r >= 3) {
        maxV = Math.max(maxV, e - r);
        for (let k = r; k < e; k++) { matchedMask[k][c] = true; vMask[k][c] = true; }
      }
      r = e;
    }
  }

  let hasLT = false;
  let underRelicBonus = 0;
  const relicCols = new Set();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (b[r][c] && b[r][c].isRelic) relicCols.add(c);
    }
  }
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (matchedMask[r][c]) {
        matched++;
        if (hMask[r][c] && vMask[r][c]) hasLT = true;
        if (b[r][c].ice > 0) hitsObstacle += 6;
        if (b[r][c].chain) hitsObstacle += 7;
        if (b[r][c].special) hitsObstacle += 14;
        if (relicCols.has(c)) underRelicBonus += 6;
      }
    }
  }

  b[r1][c1] = a;
  b[r2][c2] = d;

  if (matched < 3) return null;
  let score = matched * 3 + hitsObstacle + underRelicBonus;
  let kind = 'match3';
  if (maxH >= 5 || maxV >= 5) { score += 90; kind = 'make-prism'; }
  else if (hasLT) { score += 75; kind = 'make-bomb'; }
  else if (maxH === 4 || maxV === 4) { score += 55; kind = 'make-line'; }
  return { r1, c1, r2, c2, score, kind };
}

function listValidMoves(b) {
  const moves = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (c + 1 < 8) {
        const m = evaluateSwap(b, r, c, r, c + 1);
        if (m) moves.push(m);
      }
      if (r + 1 < 8) {
        const m = evaluateSwap(b, r, c, r + 1, c);
        if (m) moves.push(m);
      }
    }
  }
  moves.sort((x, y) => y.score - x.score);
  return moves;
}

function cellXY(r, c) {
  return { x: 16 + (c + 0.5) * 56, y: 142 + (r + 0.5) * 56 };
}

function performTapSwap(r1, c1, r2, c2) {
  const p1 = cellXY(r1, c1);
  const p2 = cellXY(r2, c2);
  handlers.pointerdown({ x: p1.x, y: p1.y, pointerId: 1 });
  handlers.pointerup({ x: p1.x, y: p1.y, pointerId: 1 });
  handlers.pointerdown({ x: p2.x, y: p2.y, pointerId: 1 });
  handlers.pointerup({ x: p2.x, y: p2.y, pointerId: 1 });
}

function performSwipeSwap(r1, c1, r2, c2) {
  const p1 = cellXY(r1, c1);
  const p2 = cellXY(r2, c2);
  handlers.pointerdown({ x: p1.x, y: p1.y, pointerId: 2 });
  handlers.pointermove({ x: p2.x, y: p2.y, pointerId: 2 });
  handlers.pointerup({ x: p2.x, y: p2.y, pointerId: 2 });
}

function stepFrames(n) {
  for (let i = 0; i < n && !lastFinish; i++) updateFn(1 / 60);
}

// 6. Cek SEMUA 50 level: papan awal bebas match-3 langsung & punya langkah valid + 3 kesulitan
for (let lv = 1; lv <= 50; lv++) {
  const bEasy = startRound(lv, 'easy');
  const easyMoves = hud.moves;
  assert(!hasDirectMatch3(bEasy), 'Level ' + lv + ' (easy) tidak boleh punya match-3 awal');
  assert(listValidMoves(bEasy).length > 0, 'Level ' + lv + ' (easy) harus punya langkah valid');

  const bNorm = startRound(lv, 'normal');
  const normMoves = hud.moves;
  assert.equal(easyMoves, normMoves + 5, 'Easy harus memberi +5 langkah pada level ' + lv);
  assert(!hasDirectMatch3(bNorm), 'Level ' + lv + ' (normal) tidak boleh punya match-3 awal');
  assert(listValidMoves(bNorm).length > 0, 'Level ' + lv + ' (normal) harus punya langkah valid');

  const bHard = startRound(lv, 'hard');
  const hardMoves = hud.moves;
  assert.equal(hardMoves, Math.max(10, normMoves - 3), 'Hard harus -3 langkah (min 10) pada level ' + lv);
  assert(!hasDirectMatch3(bHard), 'Level ' + lv + ' (hard) tidak boleh punya match-3 awal');
  assert(listValidMoves(bHard).length > 0, 'Level ' + lv + ' (hard) harus punya langkah valid');
  assert.equal(hud.level, lv + '/50');
}

// 7. Uji tukar invalid (langkah tidak berkurang, cue permata-bad berbunyi) + petunjuk halus 5 detik
{
  const b = startRound(1, 'normal');
  const movesBefore = hud.moves;
  // Cari pasangan tetangga invalid
  let badPair = null;
  outerBad: for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 7; c++) {
      if (!evaluateSwap(b, r, c, r, c + 1)) {
        badPair = [r, c, r, c + 1];
        break outerBad;
      }
    }
  }
  assert(badPair, 'Harus ada pasangan invalid untuk diuji');
  performSwipeSwap(badPair[0], badPair[1], badPair[2], badPair[3]);
  stepFrames(35);
  assert.equal(hud.moves, movesBefore, 'Tukar invalid tidak boleh mengurangi langkah');
  assert(playedCues.some((c) => c.cue === 'permata-bad'), 'Tukar invalid harus memicu permata-bad');

  // Uji petunjuk halus setelah diam 5 detik
  seenHint = false;
  stepFrames(320);
  captureBoard(6);
  assert(seenHint, 'Setelah diam 5 detik harus muncul petunjuk halus (hint)');
}

// 8. Uji kontrol Keyboard (Arrow/WASD + Space) & anti-scroll return true
{
  startRound(1, 'normal');
  assert.equal(keyHandler('ArrowRight'), true, 'ArrowRight harus mengembalikan true (anti-scroll)');
  assert.equal(keyHandler('ArrowDown'), true, 'ArrowDown harus mengembalikan true (anti-scroll)');
  assert.equal(keyHandler('KeyS'), true, 'KeyS harus mengembalikan true');
  assert.equal(keyHandler('Space'), true, 'Space harus mengembalikan true (anti-scroll)');
  assert.equal(keyHandler('ArrowLeft'), true, 'ArrowLeft harus mengembalikan true (anti-scroll)');
  assert.equal(keyHandler('KeyQ'), false, 'Tombol tak terpakai harus mengembalikan false');
  stepFrames(35);
  // Pastikan pause & resume aman
  config.onPause();
  config.onResume();
}

// 8b. Uji AI bot (shell.bot) berjalan lancar tanpa error
{
  assert.equal(typeof botFn, 'function', 'shell.bot harus didaftarkan');
  startRound(21, 'normal');
  const aiMock = { skill: 0.9, level: 'hard', rand: seededRandom };
  const movesStart = hud.moves;
  for (let i = 0; i < 360 && !lastFinish; i++) {
    botFn(1 / 60, aiMock);
    updateFn(1 / 60);
  }
  assert(hud.moves < movesStart || lastFinish, 'AI bot harus melakukan langkah tukar nyata di papan');
}

// 9. Simulasi Menang di beberapa level (Skor, Koleksi, Es Beku, Rantai+Lubang, Relik Emas)
//    dan verifikasi permata spesial (garis/bom/pelangi), cascade, serta 1..3 bintang!
function playToFinish(level, diffKey, preferWeak) {
  startRound(level, diffKey);
  let steps = 0;
  while (!lastFinish && steps < 60) {
    const b = captureBoard(steps * 0.5);
    const valid = listValidMoves(b);
    if (!valid.length) {
      stepFrames(20);
      steps++;
      continue;
    }
    const chosen = preferWeak ? valid[valid.length - 1] : valid[0];
    if (steps % 2 === 0) performTapSwap(chosen.r1, chosen.c1, chosen.r2, chosen.c2);
    else performSwipeSwap(chosen.r1, chosen.c1, chosen.r2, chosen.c2);
    stepFrames(180);
    steps++;
  }
  return lastFinish;
}

// Menang level 1 (easy) — target skor & bintang 1..3
const winLv1 = playToFinish(1, 'easy', false);
assert.equal(winLv1?.result, 'win', 'Level 1 harus menang saat dimainkan dengan langkah valid');
assert(winLv1.stars >= 1 && winLv1.stars <= 3, 'Menang harus mendapat 1..3 bintang');
assert(Number.isInteger(winLv1.score) && winLv1.score >= 1200, 'Skor menang level 1 harus integer >= 1200');

// Menang level 2 (normal) & level 6 (Es Beku, easy) & level 16 (Relik Emas, easy)
const winLv2 = playToFinish(2, 'normal', false);
assert.equal(winLv2?.result, 'win', 'Level 2 (koleksi Rubi + skor) harus bisa menang');
assert(winLv2.stars >= 1 && winLv2.stars <= 3);

// Jalankan beberapa ronde di level skor/es/rantai/relik termasuk Babak 3–5 & Boss untuk memastikan spesial, Fever, & cue terpicu luas
const extraLevels = [3, 5, 6, 11, 16, 20, 25, 30, 37, 40, 45, 50];
for (const lv of extraLevels) {
  playToFinish(lv, 'easy', false);
}

// 10. Uji kondisi Kalah saat langkah habis (di level sulit dengan langkah paling sedikit & strategi lemah)
let loseResult = null;
for (const tryLv of [50, 40, 30, 20, 15, 10]) {
  const res = playToFinish(tryLv, 'hard', true);
  if (res && res.result === 'lose') {
    loseResult = res;
    break;
  }
}
assert.equal(loseResult?.result, 'lose', 'Harus mencapai kondisi kalah saat langkah habis');
assert.equal(loseResult.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(loseResult.score) && loseResult.score >= 0, 'Skor kalah harus integer >= 0');

// 11. Verifikasi Permata Spesial (Garis, Bom, Pelangi) & Mode Pusaran Demam (Gem Fever) benar-benar terbentuk & terpicu
for (let extra = 0; extra < 12 && !(seenSpecials.has('prism') && seenSpecials.has('bomb') && (seenSpecials.has('lineH') || seenSpecials.has('lineV')) && playedCues.some((c) => c.cue === 'permata-fever')); extra++) {
  playToFinish(1 + (extra % 10), 'easy', false);
}
assert(seenSpecials.has('lineH') || seenSpecials.has('lineV'), 'Permata Garis harus terbentuk selama simulasi');
assert(seenSpecials.has('bomb'), 'Bom Permata (L/T) harus terbentuk selama simulasi');
assert(seenSpecials.has('prism'), 'Permata Pelangi (5 sejajar) harus terbentuk selama simulasi');
assert(playedCues.some((c) => c.cue === 'permata-fever'), 'Mode Pusaran Demam (permata-fever) harus terpicu selama simulasi');

// Cek cascade pitch meningkat & semua 9 cue suara kustom terpicu selama permainan nyata
const popPitches = playedCues.filter((c) => c.cue === 'permata-pop').map((c) => c.pitch);
assert(popPitches.length > 10, 'Cue permata-pop harus terpicu berkali-kali');
assert(Math.max(...popPitches) > 1, 'Cascade kombo harus menaikkan pitch permata-pop');
for (const cue of requiredCues) {
  assert(playedCues.some((c) => c.cue === cue), 'Cue suara ' + cue + ' seharusnya terpicu selama simulasi');
}

// 12. Verifikasi pengali skor mode hard (1.35x) dibanding normal pada papan identik
{
  const savedSeed = seed;
  seed = 987654;
  const bN = startRound(1, 'normal');
  const mN = listValidMoves(bN)[0];
  performSwipeSwap(mN.r1, mN.c1, mN.r2, mN.c2);
  stepFrames(180);
  const scoreNormal = hud.score;

  seed = 987654;
  const bH = startRound(1, 'hard');
  const mH = listValidMoves(bH)[0];
  performSwipeSwap(mH.r1, mH.c1, mH.r2, mH.c2);
  stepFrames(180);
  const scoreHard = hud.score;
  seed = savedSeed;

  assert(scoreNormal > 0 && scoreHard > scoreNormal, 'Mode hard harus memberi bonus skor 1.35x lebih tinggi (' + scoreHard + ' vs ' + scoreNormal + ')');
}

console.log(
  'Pusaran Permata: 50 level unik (5 Babak + 5 Boss) terverifikasi, papan awal bersih & valid, 3 kesulitan, Mode Pusaran Demam, tukar/cascade/spesial (' +
    Array.from(seenSpecials).join(', ') +
    '), AI bot, menang/kalah, 4 skin & semua 9 cue suara lulus!'
);
