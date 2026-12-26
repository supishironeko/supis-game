/* Jalankan dengan node tests/golf-mini.js.
   Menguji kontrak Supis.mount, 50 lubang unik dalam 5 Babak (+5 Boss), 3 kesulitan,
   simulasi fisika & solvabilitas 50/50 lubang, Trik Pantul (Bank-Shot / Bumper),
   Bola Menyala (3/3 Koin / Hot-Streak Birdie), Hole-in-One / Birdie callouts,
   pantulan dinding 45°, bunker pasir, rintangan air, boost pad, pipa warp, lereng,
   koin, menang (1..3 bintang), kalah, AI bot, 9 suara, & 4 skin tanpa Path2D. */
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
    strokeRect() {},
    fill() { record('F', [typeof this.fillStyle === 'string' ? this.fillStyle : 'grad']); },
    stroke() { record('S', [typeof this.strokeStyle === 'string' ? this.strokeStyle : 'grad']); },
    fillText(text) {
      const str = String(text);
      record('T', [str]);
      if (onText) onText(str);
    },
    measureText(text) { return { width: String(text).length * 7 }; },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    setLineDash() {},
  };
}

// 1. Verifikasi kecocokan dengan js/config.js
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'golf-mini');
assert(gameCfg, 'Entri golf-mini harus ada di config.js');
assert.equal(gameCfg.levels, 50, 'config.js harus mendaftarkan 50 lubang');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['putih', 'api', 'pantai', 'emas']);

// 2. Siapkan harness Supis tanpa Path2D
let config = null;
let keyHandler = null;
let updateFn = null;
let renderFn = null;
let botFn = null;
let lastFinish = null;
const definedSounds = {};
const playedCues = new Set();
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();
const seenTexts = new Set();

let observedBall = { x: 0, y: 0, speed: 0, blazing: false };
let sawBlazingBall = false;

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

const renderCtx = makeMockCtx(null, (t) => seenTexts.add(t));

const Supis = {
  reducedMotion: false,
  bot: true,
  sound: {
    define(map) { Object.assign(definedSounds, map); },
    play(cue) { playedCues.add(cue); },
    buzz() {},
  },
  skins: {
    define(gameId, data, preview) {
      skinRegistry[gameId] = { data, preview };
    },
    data(gameId) {
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.putih;
      if (!base) return null;
      return {
        ...base,
        drawBall(ctx, x, y, r, t, opts) {
          const blazing = Boolean(opts && opts.blazing);
          if (blazing) sawBlazingBall = true;
          observedBall = { x, y, speed: (opts && opts.speed) || 0, blazing };
          base.drawBall(ctx, x, y, r, t, opts);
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

const sandbox = { window: { Supis }, document: { addEventListener() {} }, performance: { now: () => Date.now() } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/golf-mini.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/golf-mini.js'), 'utf8'), sandbox);

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['golf-mini'];
assert(skinPack, 'Skin golf-mini harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);
const previewSignatures = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.35);
  assert(ops.length > 25, 'Preview skin ' + id + ' harus menggambar adegan lengkap');
  previewSignatures.add(JSON.stringify(ops));
  const s = skinPack.data[id];
  const mctx = makeMockCtx();
  s.drawTrail(mctx, [{ x: 200, y: 400 }, { x: 200, y: 380 }, { x: 200, y: 360 }], 9.5, 1.2, 360);
  s.drawBall(mctx, 200, 360, 9.5, 1.2, { spin: 2.4, speed: 360, scale: 1 });
  s.drawParticle(mctx, { x: 200, y: 360, size: 4, rot: 0.4, color: '#ffe57a', alpha: 0.85, kind: 'skin' });
  s.drawParticle(mctx, { x: 200, y: 360, size: 4, rot: 0.4, color: '#7ef4ff', alpha: 0.85, kind: 'water' });
  s.drawParticle(mctx, { x: 200, y: 360, size: 4, rot: 0.4, color: '#ffe57a', alpha: 0.85, kind: 'confetti' });
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus berbeda satu sama lain');

// 4. Verifikasi 9 suara Web Audio kustom
const requiredCues = [
  'golf-putt', 'golf-wall', 'golf-sand', 'golf-water',
  'golf-boost', 'golf-warp', 'golf-coin', 'golf-cup', 'golf-trick',
];
for (const cue of requiredCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi 50 lubang (5 Babak, 5 Boss, nama & goal unik, 3 koin per lubang) & 3 kesulitan
assert.equal(config.campaign.length, 50, 'Harus ada tepat 50 lubang');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama lubang harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal lubang harus unik');
assert.equal(config.campaign[0].name, 'Pantai Perdana', 'Lubang 1 harus tetap Pantai Perdana');
assert.equal(config.campaign[49].name, 'Tahta Mahkota Samudra', 'Lubang 50 harus Tahta Mahkota Samudra');
for (let i = 0; i < 50; i++) {
  const lv = config.campaign[i];
  const expectedAct = Math.floor(i / 10) + 1;
  assert.equal(lv.act, expectedAct, 'Lubang ' + (i + 1) + ' harus berada di Babak ' + expectedAct);
  assert.equal(Boolean(lv.boss), (i + 1) % 10 === 0, 'Lubang ' + (i + 1) + ' status boss tidak sesuai');
  assert.equal(lv.coins.length, 3, 'Lubang ' + (i + 1) + ' harus punya tepat 3 koin');
}
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

const diffOption = config.options.find((o) => o.id === 'diff');
assert(diffOption, 'Opsi kesulitan diff harus ada');
assert.deepEqual(Array.from(diffOption.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

function startRound(levelNum, diffKey) {
  shell.level = levelNum;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  keys.clear();
  config.onStart({ reason: 'start', options: { diff: diffKey }, level: levelNum });
  renderFn(0);
}

function stepFrames(n) {
  for (let i = 0; i < n && !lastFinish; i++) {
    updateFn(1 / 60);
  }
  renderFn(0.1);
}

function putt(angle, power, waitBeforeFrames) {
  if (waitBeforeFrames) stepFrames(waitBeforeFrames);
  if (lastFinish) return;
  const dragDist = 14 + Math.max(0.06, Math.min(1, power)) * 145;
  const sx = 240;
  const sy = 360;
  const ex = sx - Math.cos(angle) * dragDist;
  const ey = sy - Math.sin(angle) * dragDist;
  handlers.pointerdown({ x: sx, y: sy, pointerId: 1 });
  handlers.pointermove({ x: ex, y: ey, pointerId: 1 });
  renderFn(0.2);
  handlers.pointerup({ x: ex, y: ey, pointerId: 1 });

  let stoppedFrames = 0;
  let prevX = observedBall.x;
  let prevY = observedBall.y;
  for (let f = 0; f < 900 && !lastFinish; f++) {
    updateFn(1 / 60);
    if (f % 3 === 0) {
      renderFn(f / 60);
      const moved = Math.hypot(observedBall.x - prevX, observedBall.y - prevY);
      prevX = observedBall.x;
      prevY = observedBall.y;
      if (f > 18 && moved < 0.05 && observedBall.speed === 0) {
        stoppedFrames += 1;
        if (stoppedFrames >= 3) break;
      } else {
        stoppedFrames = 0;
      }
    }
  }
  renderFn(1);
}

function puttToward(tx, ty, power, waitBeforeFrames) {
  const ang = Math.atan2(ty - observedBall.y, tx - observedBall.x);
  putt(ang, power, waitBeforeFrames);
}

// 6. Cek perbedaan batas pukulan di 3 kesulitan (Lubang 1, Par 2)
startRound(1, 'easy');
assert.equal(hud.strokes, '0/8', 'Kesulitan easy harus Par+6');
assert.equal(hud.level, '1/50');

startRound(1, 'normal');
assert.equal(hud.strokes, '0/5', 'Kesulitan normal harus Par+3');

startRound(1, 'hard');
assert.equal(hud.strokes, '0/4', 'Kesulitan hard harus Par+2');

// 7. Uji pembatalan pukulan slingshot
startRound(1, 'normal');
handlers.pointerdown({ x: 240, y: 400, pointerId: 2 });
handlers.pointermove({ x: 245, y: 405, pointerId: 2 });
handlers.pointerup({ x: 245, y: 405, pointerId: 2 });
assert.equal(hud.strokes, '0/5', 'Tarik kembali dekat titik awal harus membatalkan pukulan');

// 8. Uji kontrol keyboard + Hole-in-One + 3/3 Koin Bola Menyala!
startRound(1, 'normal');
keys.add('ArrowUp');
keyHandler('ArrowUp', { repeat: false });
stepFrames(20);
keys.delete('ArrowUp');
keyHandler('Space', { repeat: false });
stepFrames(180);
assert.equal(lastFinish?.result, 'win', 'Pukulan lurus keyboard di Lubang 1 harus bisa Hole-in-One!');
assert.equal(lastFinish.title, 'HOLE IN ONE!', 'Judul menang 1 pukulan harus HOLE IN ONE!');
assert.equal(lastFinish.stars, 3, 'Hole-in-One harus mendapat 3 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score > 1500, 'Skor menang harus integer positif tinggi');
assert(sawBlazingBall, 'Mengambil 3/3 koin harus menyalakan Bola Api (blazing: true)');

// 9. Uji Rentetan Birdie (Hot-Streak) pada kemenangan beruntun di bawah Par + skor lebih tinggi!
const scoreStreak1 = lastFinish.score;
startRound(1, 'normal');
putt(-Math.PI / 2, 0.72); // Hole-in-One kedua berturut-turut -> birdieStreak === 2 (+400 streak bonus!)
assert.equal(lastFinish?.result, 'win');
assert(lastFinish.score > scoreStreak1, 'Rentetan Birdie beruntun harus menambah bonus streak skor');

// 10. Uji kondisi KALAH (habis pukulan -> mereset streak)
startRound(1, 'hard');
for (let s = 0; s < 5 && !lastFinish; s++) {
  putt(0, 0.12);
}
assert.equal(lastFinish?.result, 'lose', 'Habis pukulan di luar lubang harus kalah');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0, 'Skor kalah harus integer >= 0');

// 11. Uji fitur khusus: Trik Pantul (Bank-Shot), pasir, air (+1 penalti), boost, warp, koin
// 11a. Trik Pantul (Lubang 2: pantul 45° langsung masuk lubang -> TRIK PANTUL!)
startRound(2, 'normal');
putt(-Math.PI / 2, 0.92);
assert(playedCues.has('golf-wall'), 'Pantulan dinding harus memicu golf-wall');
if (lastFinish?.result === 'win') {
  assert(playedCues.has('golf-trick'), 'Bank-shot masuk lubang harus memicu golf-trick');
  assert(lastFinish.message.includes('Trik Pantul'), 'Pesan menang bank-shot harus mencatat Trik Pantul');
}
assert(observedBall.x > 210, 'Pantulan dinding miring 45° harus membelokkan bola ke kanan');

// 11b. Bunker Pasir (Lubang 5)
startRound(5, 'normal');
puttToward(148, 400, 0.45);
assert(playedCues.has('golf-sand'), 'Bunker pasir harus memicu golf-sand');

// 11c. Rintangan Air +1 penalti & kembali ke posisi terakhir (Lubang 6)
startRound(6, 'normal');
const beforeWaterX = observedBall.x;
const beforeWaterY = observedBall.y;
puttToward(240, 380, 0.25);
const safeX = observedBall.x;
const safeY = observedBall.y;
puttToward(140, 330, 0.55);
stepFrames(40);
assert(playedCues.has('golf-water'), 'Jatuh ke air harus memicu golf-water');
assert.equal(hud.strokes, '3/6', 'Jatuh ke air harus menambah +1 penalti pukulan');
assert(Math.hypot(observedBall.x - safeX, observedBall.y - safeY) < 2, 'Bola harus kembali ke posisi pukulan terakhir');
assert(Math.hypot(safeX - beforeWaterX, safeY - beforeWaterY) > 20, 'Posisi terakhir harus posisi sebelum jatuh ke air');

// 11d. Boost Pad (Lubang 10) & Koin Lapangan
startRound(10, 'normal');
assert.equal(hud.score, 0);
putt(-Math.PI / 2, 0.34);
assert(playedCues.has('golf-boost'), 'Boost pad harus memicu golf-boost');
assert(playedCues.has('golf-coin'), 'Koin lapangan harus memicu golf-coin');
assert(hud.score >= 250, 'Mengambil koin harus langsung menambah skor HUD');

// 11e. Pipa Warp (Lubang 13)
startRound(13, 'normal');
assert(observedBall.y > 400);
putt(-Math.PI / 2, 0.34);
assert(playedCues.has('golf-warp'), 'Pipa warp harus memicu golf-warp');
assert(observedBall.y < 300 || lastFinish?.result === 'win', 'Pipa warp harus memindahkan bola ke pulau utara');

// 11f. Verifikasi rating 1★, 2★, dan 3★ di Lubang 1
startRound(1, 'easy');
putt(0.18, 0.14);
putt(-Math.PI / 2 - 0.08, 0.56);
puttToward(240, 145, 0.28);
assert.equal(lastFinish?.result, 'win');
assert(lastFinish.stars === 2 || lastFinish.stars === 3);

startRound(1, 'easy');
putt(0, 0.1);
putt(Math.PI, 0.1);
putt(0, 0.1);
putt(-Math.PI / 2, 0.72);
if (!lastFinish) puttToward(240, 145, 0.32);
assert.equal(lastFinish?.result, 'win');
assert.equal(lastFinish.stars, 1);

// 12. Uji SEMUA 50/50 lubang bisa disimulasikan sampai MENANG (1..3★) di 3 kesulitan!
const HOLE_PLANS = {
  1: () => { putt(-Math.PI / 2, 0.72); },
  2: () => { putt(-Math.PI / 2, 0.92); if (!lastFinish) puttToward(340, 185, 0.5); },
  3: () => { puttToward(338, 450, 0.45); putt(-Math.PI / 2, 0.88); if (!lastFinish) puttToward(155, 175, 0.45); },
  4: () => { puttToward(315, 413, 0.44); puttToward(165, 268, 0.46); puttToward(240, 150, 0.42); },
  5: () => { puttToward(318, 425, 0.42); puttToward(165, 255, 0.5); puttToward(240, 145, 0.4); },
  6: () => { putt(-Math.PI / 2, 0.72); },
  7: () => { puttToward(362, 355, 0.46); puttToward(240, 210, 0.46); puttToward(240, 162, 0.25); },
  8: () => { puttToward(350, 375, 0.45); puttToward(368, 168, 0.5); puttToward(240, 145, 0.38); },
  9: () => { putt(-Math.PI / 2, 0.73, 47); },
  10: () => { putt(-Math.PI / 2, 0.46); },
  11: () => { puttToward(142, 330, 0.54, 45); puttToward(240, 145, 0.55, 18); },
  12: () => { puttToward(332, 515, 0.45); putt(-Math.PI / 2, 0.58); },
  13: () => { putt(-Math.PI / 2, 0.48); },
  14: () => { puttToward(315, 345, 0.55); puttToward(240, 142, 0.58); },
  15: () => { puttToward(155, 445, 0.42); if (!lastFinish) puttToward(240, 150, 0.35); },
  16: () => { puttToward(145, 435, 0.44); puttToward(240, 305, 0.48); if (!lastFinish) puttToward(240, 140, 0.34); if (!lastFinish) puttToward(240, 140, 0.22); },
  17: () => { puttToward(260, 505, 0.34); puttToward(346, 465, 0.32); puttToward(346, 412, 0.34); if (!lastFinish) puttToward(235, 118, 0.44); },
  18: () => { puttToward(335, 535, 0.32); puttToward(342, 434, 0.42); if (!lastFinish) puttToward(225, 250, 0.52); if (!lastFinish) puttToward(148, 132, 0.45, 30); },
  19: () => { putt(-Math.PI / 2, 0.76); },
  20: () => { puttToward(240, 340, 0.42, 20); puttToward(240, 135, 0.52, 25); },
  21: () => { putt(-Math.PI / 2, 0.78); putt(0, 0.45); putt(Math.PI / 2, 0.72); },
  22: () => { puttToward(142, 460, 0.36); putt(-Math.PI / 2, 0.62); puttToward(240, 145, 0.42); },
  23: () => { puttToward(115, 350, 0.52); puttToward(125, 145, 0.48); puttToward(240, 145, 0.36); },
  24: () => { puttToward(300, 380, 0.46); puttToward(160, 145, 0.62); },
  25: () => { putt(-Math.PI / 2, 0.45); if (!lastFinish) putt(0, 0.45); },
  26: () => { puttToward(155, 480, 0.14); puttToward(158, 195, 0.52); puttToward(240, 138, 0.3); },
  27: () => { putt(-Math.PI / 2, 0.52, 40); putt(-Math.PI / 2, 0.52, 35); },
  28: () => { puttToward(285, 550, 0.36); puttToward(335, 455, 0.38); if (!lastFinish) puttToward(325, 145, 0.45); },
  29: () => { puttToward(335, 465, 0.48); puttToward(145, 338, 0.56); puttToward(335, 218, 0.56); puttToward(335, 138, 0.28); },
  30: () => { puttToward(340, 550, 0.44); putt(-Math.PI / 2, 0.62); if (!lastFinish) puttToward(145, 145, 0.44); },
  31: () => { putt(-Math.PI / 2, 0.34); if (!lastFinish) puttToward(325, 315, 0.44); if (!lastFinish) puttToward(240, 132, 0.28); },
  32: () => { puttToward(185, 430, 0.38); puttToward(185, 225, 0.52, 30); puttToward(240, 138, 0.34); },
  33: () => { puttToward(325, 430, 0.42); puttToward(325, 215, 0.52); puttToward(240, 142, 0.35); },
  34: () => { putt(-Math.PI / 2, 0.54); putt(-Math.PI / 2, 0.48, 35); },
  35: () => { puttToward(123, 445, 0.42); putt(-Math.PI / 2, 0.44); puttToward(240, 140, 0.38); },
  36: () => { puttToward(235, 460, 0.35); puttToward(240, 325, 0.42); puttToward(330, 145, 0.56); },
  37: () => { puttToward(260, 560, 0.36); puttToward(325, 465, 0.38); if (!lastFinish) putt(0, 0.46); },
  38: () => { puttToward(165, 445, 0.36); puttToward(165, 320, 0.45, 25); puttToward(165, 185, 0.48, 25); puttToward(240, 136, 0.32); },
  39: () => { puttToward(142, 480, 0.52); putt(-Math.PI / 2, 0.55); if (!lastFinish) puttToward(330, 150, 0.46); },
  40: () => { puttToward(270, 558, 0.38); puttToward(336, 472, 0.36); if (!lastFinish) puttToward(238, 118, 0.46); if (!lastFinish) puttToward(332, 138, 0.35); },
  41: () => { puttToward(322, 455, 0.5); putt(-Math.PI / 2, 0.44); puttToward(152, 265, 0.48); putt(-Math.PI / 2, 0.42); puttToward(330, 140, 0.48); },
  42: () => { putt(-Math.PI / 2, 0.65); puttToward(325, 142, 0.42); },
  43: () => { puttToward(115, 435, 0.45); puttToward(115, 200, 0.58); puttToward(240, 138, 0.42); },
  44: () => { putt(-Math.PI / 2, 0.42, 35); putt(-Math.PI / 2, 0.45, 35); },
  45: () => { puttToward(145, 455, 0.42); if (!lastFinish) puttToward(135, 135, 0.45); if (!lastFinish) puttToward(240, 136, 0.34); },
  46: () => { putt(-Math.PI / 2, 0.34); puttToward(188, 345, 0.32); puttToward(240, 138, 0.56); },
  47: () => { putt(-Math.PI / 2, 0.55); putt(0, 0.52); putt(Math.PI / 2, 0.72); },
  48: () => { puttToward(138, 455, 0.38); putt(-Math.PI / 2, 0.46); puttToward(240, 136, 0.42); },
  49: () => { puttToward(262, 506, 0.36); puttToward(344, 470, 0.32); puttToward(344, 420, 0.32); if (!lastFinish) puttToward(145, 138, 0.42, 30); },
  50: () => { puttToward(335, 535, 0.32); puttToward(342, 436, 0.42); if (!lastFinish) puttToward(225, 252, 0.52); if (!lastFinish) puttToward(148, 132, 0.45, 30); },
};

const diffs = ['easy', 'normal', 'hard'];
for (let lv = 1; lv <= 50; lv++) {
  const diffKey = diffs[(lv - 1) % 3];
  startRound(lv, diffKey);
  HOLE_PLANS[lv]();
  for (let extra = 0; extra < 3 && !lastFinish; extra++) {
    const cup = config.campaign[lv - 1].cup;
    const d = Math.hypot(cup.x - observedBall.x, cup.y - observedBall.y);
    const p = Math.max(0.14, Math.min(0.62, d / 440));
    puttToward(cup.x, cup.y, p, 12);
  }
  assert.equal(
    lastFinish?.result,
    'win',
    'Lubang ' + lv + ' (' + config.campaign[lv - 1].name + ', ' + diffKey + ') harus menang! Posisi akhir: ' + Math.round(observedBall.x) + ',' + Math.round(observedBall.y)
  );
  assert(lastFinish.stars >= 1 && lastFinish.stars <= 3, 'Lubang ' + lv + ' bintang harus 1..3, dapat ' + lastFinish.stars);
  assert(Number.isInteger(lastFinish.score) && lastFinish.score > 0, 'Lubang ' + lv + ' skor harus integer > 0');
  assert.equal(hud.level, lv + '/50');
}

// 13. Verifikasi bonus skor 1.35x mode Pro (hard) vs Normal pada lubang & pukulan identik
startRound(1, 'hard');
for (let s = 0; s < 5 && !lastFinish; s++) putt(0, 0.12); // reset streak dulu agar adil
startRound(1, 'normal');
putt(-Math.PI / 2, 0.72);
assert.equal(lastFinish?.result, 'win');
const normalHole1Score = lastFinish.score;

startRound(1, 'hard');
for (let s = 0; s < 5 && !lastFinish; s++) putt(0, 0.12); // reset streak lagi
startRound(1, 'hard');
putt(-Math.PI / 2, 0.72);
assert.equal(lastFinish?.result, 'win');
const hardHole1Score = lastFinish.score;
assert(hardHole1Score > normalHole1Score, 'Skor mode Pro (1.35x) harus lebih tinggi dari Normal untuk Hole-in-One identik');

// 13b. Rentetan Birdie: bonusnya berhenti di 5, putus bila lubangnya diulang setelah memukul, dan battle mulai dari nol
{
  const ace = (reason) => {
    startRound(1, 'normal');
    if (reason) config.onStart({ reason, options: { diff: 'normal' }, level: 1 });
    putt(-Math.PI / 2, 0.72);
    assert.equal(lastFinish?.result, 'win');
    return lastFinish.score;
  };
  const alone = ace('battle');
  const scores = Array.from({ length: 7 }, () => ace());
  assert(scores[3] > alone, 'Rentetan harus memberi bonus');
  assert.equal(scores[6], scores[4], 'Bonus rentetan tidak boleh naik tanpa akhir');
  assert.equal(ace('battle'), alone, 'Rentetan dari main sendiri tidak boleh terbawa ke battle');
  ace();
  startRound(1, 'normal');
  putt(0, 0.12);
  assert.equal(ace(), alone, 'Restart setelah memukul harus memutus rentetan');
}

// 14. Uji AI shell.bot() berfungsi tanpa error
assert.equal(typeof botFn, 'function', 'shell.bot harus terdaftar');
startRound(1, 'normal');
let rSeed = 12345;
const aiStub = {
  level: 'medium',
  skill: 0.75,
  rand() { rSeed = (1664525 * rSeed + 1013904223) >>> 0; return rSeed / 4294967296; },
};
for (let f = 0; f < 220 && shell.state === 'playing'; f++) {
  botFn(1 / 60, aiStub);
  updateFn(1 / 60);
}

// 15. Uji pause / resume callbacks
config.onPause();
config.onResume();

// 16. Verifikasi SEMUA 9 cue suara Web Audio benar-benar terpicu selama simulasi!
for (const cue of requiredCues) {
  assert(playedCues.has(cue), 'Cue suara ' + cue + ' harus benar-benar terpicu dalam simulasi');
}

console.log('Golf Mini: 50/50 lubang tuntas di 3 kesulitan (5 Babak + 5 Boss), Trik Pantul, Bola Menyala & Rentetan Birdie, penalti air, AI bot, 4 skin & 9 suara lulus!');
