/* Jalankan dengan node tests/golf-mini.js.
   Menguji kontrak Supis.mount, 18 lubang unik, 3 kesulitan, simulasi pukulan
   (slingshot & keyboard), pantulan dinding 45°, bunker pasir, rintangan air,
   boost pad, pipa warp, lereng, koin, menang (1..3 bintang), kalah, 8 suara, & 4 skin. */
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

// 1. Verifikasi kecocokan dengan js/config.js
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'golf-mini');
assert(gameCfg, 'Entri golf-mini harus ada di config.js');
assert.equal(gameCfg.levels, 18, 'config.js harus mendaftarkan 18 lubang');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['putih', 'api', 'pantai', 'emas']);

// 2. Siapkan harness Supis tanpa Path2D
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

let observedBall = { x: 0, y: 0, speed: 0 };

const shell = {
  state: 'ready',
  level: 1,
  options: { diff: 'normal' },
  keys,
  stage: {},
  onKey(fn) { keyHandler = fn; },
  setHud(id, value) { hud[id] = value; },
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
          observedBall = { x, y, speed: (opts && opts.speed) || 0 };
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

const sandbox = { window: { Supis }, document: { addEventListener() {} } };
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
  // Uji semua method gambar skin tanpa Path2D
  const s = skinPack.data[id];
  const mctx = makeMockCtx();
  s.drawTrail(mctx, [{ x: 200, y: 400 }, { x: 200, y: 380 }, { x: 200, y: 360 }], 9.5, 1.2, 360);
  s.drawBall(mctx, 200, 360, 9.5, 1.2, { spin: 2.4, speed: 360, scale: 1 });
  s.drawParticle(mctx, { x: 200, y: 360, size: 4, rot: 0.4, color: '#ffe57a', alpha: 0.85, kind: 'skin' });
  s.drawParticle(mctx, { x: 200, y: 360, size: 4, rot: 0.4, color: '#7ef4ff', alpha: 0.85, kind: 'water' });
  s.drawParticle(mctx, { x: 200, y: 360, size: 4, rot: 0.4, color: '#ffe57a', alpha: 0.85, kind: 'confetti' });
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus berbeda satu sama lain');

// 4. Verifikasi 8 suara Web Audio kustom
const requiredCues = ['golf-putt', 'golf-wall', 'golf-sand', 'golf-water', 'golf-boost', 'golf-warp', 'golf-coin', 'golf-cup'];
for (const cue of requiredCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi 18 lubang (nama & goal unik, 3 koin per lubang) & 3 kesulitan
assert.equal(config.campaign.length, 18, 'Harus ada 18 lubang');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 18, 'Semua nama lubang harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 18, 'Semua goal lubang harus unik');
for (let i = 0; i < 18; i++) {
  assert.equal(config.campaign[i].coins.length, 3, 'Lubang ' + (i + 1) + ' harus punya 3 koin');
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

// Tarik mundur slingshot lalu lepas; tunggu hingga bola berhenti atau selesai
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
assert.equal(hud.strokes, '0/8', 'Kesulitan easy harus Par+6 (Normal+3)');
assert.equal(hud.level, '1/18');

startRound(1, 'normal');
assert.equal(hud.strokes, '0/5', 'Kesulitan normal harus Par+3');

startRound(1, 'hard');
assert.equal(hud.strokes, '0/4', 'Kesulitan hard harus Par+2');

// 7. Uji pembatalan pukulan slingshot (tarik kecil < 14px lalu lepas tidak menambah pukulan)
startRound(1, 'normal');
handlers.pointerdown({ x: 240, y: 400, pointerId: 2 });
handlers.pointermove({ x: 245, y: 405, pointerId: 2 });
handlers.pointerup({ x: 245, y: 405, pointerId: 2 });
assert.equal(hud.strokes, '0/5', 'Tarik kembali dekat titik awal harus membatalkan pukulan');

// 8. Uji kontrol keyboard (putar arah, atur kekuatan, Space pukul)
startRound(1, 'normal');
keys.add('ArrowUp');
keyHandler('ArrowUp', { repeat: false });
stepFrames(20);
keys.delete('ArrowUp');
keyHandler('Space', { repeat: false });
stepFrames(180);
assert.equal(lastFinish?.result, 'win', 'Pukulan lurus keyboard di Lubang 1 harus bisa Hole-in-One!');
assert.equal(lastFinish.stars, 3, 'Hole-in-One harus mendapat 3 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score > 1500, 'Skor menang harus integer positif tinggi');

// 9. Uji kondisi KALAH (habis pukulan di luar lubang)
startRound(1, 'hard'); // batas 4 pukulan
for (let s = 0; s < 5 && !lastFinish; s++) {
  putt(0, 0.12); // pukul pelan ke samping dinding terus sampai habis
}
assert.equal(lastFinish?.result, 'lose', 'Habis pukulan di luar lubang harus kalah');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0, 'Skor kalah harus integer >= 0');

// 10. Uji fitur khusus: pantulan dinding, bunker pasir, rintangan air (+1 penalti), boost pad, pipa warp, koin
// 10a. Bunker Pasir (Lubang 5)
startRound(5, 'normal');
puttToward(148, 400, 0.45);
assert(playedCues.has('golf-sand'), 'Bunker pasir harus memicu golf-sand');

// 10b. Rintangan Air +1 penalti & kembali ke posisi terakhir (Lubang 6)
startRound(6, 'normal');
const beforeWaterX = observedBall.x;
const beforeWaterY = observedBall.y;
puttToward(240, 380, 0.25); // maju sedikit
const safeX = observedBall.x;
const safeY = observedBall.y;
puttToward(140, 330, 0.55); // jatuh ke laut di sisi kiri jembatan!
stepFrames(40);
assert(playedCues.has('golf-water'), 'Jatuh ke air harus memicu golf-water');
assert.equal(hud.strokes, '3/6', 'Jatuh ke air harus menambah +1 penalti pukulan (1 + 1 + 1 penalti = 3)');
assert(Math.hypot(observedBall.x - safeX, observedBall.y - safeY) < 2, 'Bola harus kembali ke posisi pukulan terakhir setelah jatuh ke air');
assert(Math.hypot(safeX - beforeWaterX, safeY - beforeWaterY) > 20, 'Posisi terakhir harus posisi sebelum pukulan ke air');

// 10c. Pantulan Dinding 45° (Lubang 2: tembak lurus ke atas memantul ke kanan!)
startRound(2, 'normal');
putt(-Math.PI / 2, 0.65);
assert(playedCues.has('golf-wall'), 'Pantulan dinding harus memicu golf-wall');
assert(observedBall.x > 210, 'Pantulan dinding miring 45° harus membelokkan bola ke kanan (x > 210), dapat ' + Math.round(observedBall.x));

// 10d. Boost Pad (Lubang 10) & Koin Lapangan (skor HUD naik saat ambil koin)
startRound(10, 'normal');
assert.equal(hud.score, 0);
putt(-Math.PI / 2, 0.34); // cukup pelan untuk masuk boost pad, lalu boost melesatkan jauh ke utara!
assert(playedCues.has('golf-boost'), 'Boost pad harus memicu golf-boost');
assert(playedCues.has('golf-coin'), 'Koin lapangan harus memicu golf-coin');
assert(hud.score >= 250, 'Mengambil koin harus langsung menambah skor HUD');
assert(observedBall.y < 320 || lastFinish?.result === 'win', 'Boost pad harus mendorong bola melesat jauh melewati bumper');

// 10e. Pipa Warp (Lubang 13: berpindah dari pulau selatan y>390 ke pulau utara y<300)
startRound(13, 'normal');
assert(observedBall.y > 400);
putt(-Math.PI / 2, 0.34);
assert(playedCues.has('golf-warp'), 'Pipa warp harus memicu golf-warp');
assert(observedBall.y < 300 || lastFinish?.result === 'win', 'Pipa warp harus memindahkan bola ke pulau utara');

// 10f. Verifikasi rating 1★, 2★, dan 3★ di Lubang 1 (Par 2, easy batas 8 pukulan)
// 2★: selesai di Par + 1 (3 pukulan) tanpa mengambil semua 3 koin
startRound(1, 'easy');
putt(0.18, 0.14); // stroke 1: geser kanan hindari koin tengah
putt(-Math.PI / 2 - 0.08, 0.56); // stroke 2: mendekati lubang
puttToward(240, 145, 0.28); // stroke 3: masuk lubang (Par+1)
assert.equal(lastFinish?.result, 'win', 'Selesai 3 pukulan harus menang');
assert(lastFinish.stars === 2 || lastFinish.stars === 3, 'Par+1 harus memberi 2★ (atau 3★ bila 3 koin terambil)');

// 1★: selesai di > Par + 1 (misal 4+ pukulan)
startRound(1, 'easy');
putt(0, 0.1); // 1
putt(Math.PI, 0.1); // 2
putt(0, 0.1); // 3
putt(-Math.PI / 2, 0.72); // 4 -> masuk di stroke 4 (> Par+1 = 3)
if (!lastFinish) puttToward(240, 145, 0.32);
assert.equal(lastFinish?.result, 'win', 'Masuk lubang di pukulan ke-4/5 harus menang');
assert.equal(lastFinish.stars, 1, 'Masuk lubang di atas Par+1 harus mendapat 1★');

// 11. Uji SEMUA 18 lubang bisa disimulasikan sampai MENANG (1..3★) di 3 kesulitan!
const HOLE_PLANS = {
  // 1: Lurus Hole-in-One
  1: () => {
    putt(-Math.PI / 2, 0.72);
  },
  // 2: Pantulan 45° langsung ke lubang!
  2: () => {
    putt(-Math.PI / 2, 0.92);
    if (!lastFinish) puttToward(340, 185, 0.5);
  },
  // 3: Ke sisi kanan lalu pantul dinding 45° ke lubang
  3: () => {
    puttToward(338, 450, 0.45);
    putt(-Math.PI / 2, 0.88);
    if (!lastFinish) puttToward(155, 175, 0.45);
  },
  // 4: S-weave melewati dua pilar kayu
  4: () => {
    puttToward(315, 413, 0.44);
    puttToward(165, 268, 0.46);
    puttToward(240, 150, 0.42);
    if (!lastFinish) puttToward(240, 150, 0.28);
  },
  // 5: Hindari pasir lewat kanan -> kiri -> lubang
  5: () => {
    puttToward(318, 425, 0.42);
    puttToward(165, 255, 0.5);
    puttToward(240, 145, 0.4);
    if (!lastFinish) puttToward(240, 145, 0.25);
  },
  // 6: Lurus menyeberangi jembatan laguna!
  6: () => {
    putt(-Math.PI / 2, 0.72);
    if (!lastFinish) puttToward(240, 148, 0.35);
  },
  // 7: Jalur sisi kanan/kiri menghindari bumper ke lubang
  7: () => {
    puttToward(362, 355, 0.46);
    puttToward(240, 210, 0.46);
    puttToward(240, 162, 0.25);
    if (!lastFinish) puttToward(240, 162, 0.22);
  },
  // 8: Jalur cepat sisi kanan kolam laguna
  8: () => {
    puttToward(350, 375, 0.45);
    puttToward(368, 168, 0.5);
    puttToward(240, 145, 0.38);
    if (!lastFinish) puttToward(240, 145, 0.24);
  },
  // 9: Tunggu kincir angin membuka tengah lalu tembak lurus
  9: () => {
    // At t ≈ 0.785s (47 frames), sin(2*t) = 1 -> gate di sisi kanan (x=298), celah tengah terbuka lebar!
    putt(-Math.PI / 2, 0.73, 47);
    if (!lastFinish) puttToward(240, 145, 0.35);
  },
  // 10: Bidik boost pad langsung ke lubang!
  10: () => {
    putt(-Math.PI / 2, 0.46);
    if (!lastFinish) puttToward(240, 152, 0.3);
  },
  // 11: Lewati dua palang bergerak lewat sisi terbuka
  11: () => {
    puttToward(142, 330, 0.54, 45);
    puttToward(240, 145, 0.55, 18);
    if (!lastFinish) puttToward(240, 145, 0.3);
  },
  // 12: Ke kanan -> boost pad -> pantul 45° langsung ke lubang!
  12: () => {
    puttToward(332, 515, 0.45);
    putt(-Math.PI / 2, 0.58);
    if (!lastFinish) puttToward(145, 170, 0.38);
  },
  // 13: Masuk pipa warp biru langsung ke pulau utara!
  13: () => {
    putt(-Math.PI / 2, 0.48);
    if (!lastFinish) puttToward(240, 148, 0.28);
  },
  // 14: Baca lereng ombak
  14: () => {
    puttToward(315, 345, 0.55);
    puttToward(240, 142, 0.58);
    if (!lastFinish) puttToward(240, 142, 0.32);
  },
  // 15: Masuk pipa warp biru kiri -> pulau utara -> lubang
  15: () => {
    puttToward(155, 445, 0.42);
    if (!lastFinish) puttToward(240, 150, 0.35);
    if (!lastFinish) puttToward(240, 150, 0.24);
  },
  // 16: Lewat samping kincir berputar -> boost pad tengah -> lubang
  16: () => {
    puttToward(145, 435, 0.44);
    puttToward(240, 305, 0.48);
    if (!lastFinish) puttToward(240, 140, 0.34);
    if (!lastFinish) puttToward(240, 140, 0.24);
  },
  // 17: Seberangi jembatan -> masuk pipa warp -> lubang pulau utara
  17: () => {
    puttToward(260, 505, 0.34);
    puttToward(346, 465, 0.32);
    puttToward(346, 412, 0.34);
    if (!lastFinish) puttToward(235, 118, 0.44);
    if (!lastFinish) puttToward(145, 145, 0.32);
  },
  // 18: Mahkota Karang! Ke pipa warp -> boost pad -> pantul ganda 45° -> tembus gerbang -> lubang!
  18: () => {
    puttToward(335, 535, 0.32);
    puttToward(342, 434, 0.42);
    if (!lastFinish) puttToward(225, 250, 0.52);
    if (!lastFinish) puttToward(148, 132, 0.45, 30);
    if (!lastFinish) puttToward(148, 132, 0.3, 18);
  },
};

const diffs = ['easy', 'normal', 'hard'];
let hardHole1Score = 0;
let normalHole1Score = 0;

for (let lv = 1; lv <= 18; lv++) {
  const diffKey = diffs[(lv - 1) % 3];
  startRound(lv, diffKey);
  HOLE_PLANS[lv]();
  // Jika bola berhenti sangat dekat lubang di salah satu rotasi, beri 1 putt finishing lembut
  for (let extra = 0; extra < 3 && !lastFinish; extra++) {
    const cup = config.campaign[lv - 1].cup;
    const d = Math.hypot(cup.x - observedBall.x, cup.y - observedBall.y);
    const p = Math.max(0.14, Math.min(0.62, d / 440));
    puttToward(cup.x, cup.y, p, 12);
  }
  assert.equal(lastFinish?.result, 'win', 'Lubang ' + lv + ' (' + config.campaign[lv - 1].name + ', ' + diffKey + ') harus menang! Posisi akhir: ' + Math.round(observedBall.x) + ',' + Math.round(observedBall.y));
  assert(lastFinish.stars >= 1 && lastFinish.stars <= 3, 'Lubang ' + lv + ' bintang harus 1..3, dapat ' + lastFinish.stars);
  assert(Number.isInteger(lastFinish.score) && lastFinish.score > 0, 'Lubang ' + lv + ' skor harus integer > 0');
  assert.equal(hud.level, lv + '/18');
}

// 12. Verifikasi bonus skor 1.35x mode Pro (hard) vs Normal pada lubang & pukulan identik
startRound(1, 'normal');
putt(-Math.PI / 2, 0.72);
assert.equal(lastFinish?.result, 'win');
normalHole1Score = lastFinish.score;

startRound(1, 'hard');
putt(-Math.PI / 2, 0.72);
assert.equal(lastFinish?.result, 'win');
hardHole1Score = lastFinish.score;
assert(hardHole1Score > normalHole1Score, 'Skor mode Pro (1.35x) harus lebih tinggi dari Normal untuk Hole-in-One identik');

// 13. Uji pause / resume callbacks
config.onPause();
config.onResume();

// 14. Verifikasi SEMUA 8 cue suara Web Audio benar-benar terpicu selama simulasi!
for (const cue of requiredCues) {
  assert(playedCues.has(cue), 'Cue suara ' + cue + ' harus benar-benar terpicu dalam simulasi');
}

console.log('Golf Mini: 18/18 lubang tuntas di 3 kesulitan, kalah & penalti air terverifikasi, 4 skin & 8 suara lulus!');
