/* Jalankan dengan node tests/benteng-prisma.js.
   Menguji kontrak Supis.mount, 50 level (5 Babak + Bos Lv 10/20/30/40/50),
   Prisma Overdrive & Prisma Pemantul, 3 tingkat kesulitan, menang/kalah,
   fisika pantulan, Web Audio cues, dan 4 skin tanpa dependensi eksternal. */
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

// 1. Muat config.js untuk memverifikasi kesesuaian skin & jumlah level
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'benteng-prisma');
assert(gameCfg, 'Entri benteng-prisma harus ada di config.js');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['neon', 'sakura', 'petir', 'surya']);

// 2. Siapkan harness Supis (tanpa Path2D agar memverifikasi kode tidak bergantung pada Path2D)
let config = null;
let keyHandler = null;
let updateFn = null;
let renderFn = null;
let lastFinish = null;
let definedSounds = {};
const playedCues = new Set();
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();

// Melacak posisi bola & pelontar dari panggilan render skin untuk bot simulasi
let observedBalls = [];
let observedPaddleX = 240;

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
  },
  skins: {
    define(gameId, data, preview) {
      skinRegistry[gameId] = { data, preview };
    },
    data(gameId) {
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.neon;
      if (!base) return null;
      return {
        ...base,
        drawPaddle(ctx, cx, cy, w, h, t, opts) {
          observedPaddleX = cx;
          base.drawPaddle(ctx, cx, cy, w, h, t, opts);
        },
        drawBall(ctx, x, y, r, t, opts) {
          observedBalls.push({ x, y });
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
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/benteng-prisma.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/benteng-prisma.js'), 'utf8'), sandbox);

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['benteng-prisma'];
assert(skinPack, 'Skin benteng-prisma harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);
const previewSignatures = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.25);
  assert(ops.length > 20, 'Preview skin ' + id + ' harus menggambar banyak elemen');
  previewSignatures.add(JSON.stringify(ops));
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus berbeda satu sama lain');

// 4. Verifikasi Web Audio cues (termasuk Prisma Overdrive & Prisma Pemantul)
for (const cue of ['prisma-hit', 'prisma-break', 'prisma-tnt', 'prisma-power', 'prisma-laser', 'prisma-paddle', 'prisma-portal', 'prisma-fever', 'prisma-prism']) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi struktur campaign 50 level (5 Babak) & 3 kesulitan
assert.equal(config.campaign.length, 50, 'Harus ada 50 level');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

// Verifikasi level Boss di kelipatan 10 (Lv 10, 20, 30, 40, 50) & Prisma Pemantul di Babak 3-5
for (const bossLv of [10, 20, 30, 40, 50]) {
  assert(config.campaign[bossLv - 1].boss, 'Level ' + bossLv + ' harus memiliki Benteng Bos');
}
const hasPrismInLateActs = config.campaign.slice(20).some((lv) => lv.map.join('').includes('R'));
assert(hasPrismInLateActs, 'Babak 3-5 harus menggunakan formasi Prisma Pemantul (R)');

const diffOption = config.options.find((o) => o.id === 'diff');
assert(diffOption, 'Opsi kesulitan diff harus ada');
assert.deepEqual(Array.from(diffOption.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

function startRound(level, diffKey) {
  shell.level = level;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  keys.clear();
  config.onStart({ reason: 'start', options: { diff: diffKey }, level });
}

// Cek jumlah nyawa awal ketiga tingkat kesulitan
startRound(1, 'easy');
assert.equal(hud.lives, 4, 'Kesulitan easy harus mulai dengan 4 nyawa');
assert.equal(hud.level, '1/50');

startRound(1, 'normal');
assert.equal(hud.lives, 3, 'Kesulitan normal harus mulai dengan 3 nyawa');

startRound(1, 'hard');
assert.equal(hud.lives, 2, 'Kesulitan hard harus mulai dengan 2 nyawa');

// Cek setiap level punya bata yang bisa dihancurkan (non-steel)
for (let i = 0; i < config.campaign.length; i++) {
  const lv = config.campaign[i];
  const destructible = lv.map.join('').replace(/[.\sS]/g, '').length;
  assert(destructible > 0, 'Level ' + (i + 1) + ' harus punya bata yang bisa dihancurkan');
}

// 6. Simulasi Kalah (biarkan bola jatuh hingga nyawa habis)
startRound(1, 'hard');
keyHandler('Space', { repeat: false });
// Geser pelontar ke pojok kiri agar bola yang jatuh meleset
handlers.pointermove({ x: 40, y: 620, pointerType: 'mouse' });
for (let f = 0; f < 3000 && !lastFinish; f++) {
  if (f % 45 === 0) keyHandler('Space', { repeat: false });
  handlers.pointermove({ x: 38, y: 620, pointerType: 'mouse' });
  updateFn(1 / 60);
}
assert.equal(lastFinish?.result, 'lose', 'Harus bisa mencapai kondisi kalah');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0, 'Skor kalah harus integer >= 0');

// 7. Simulasi Menang untuk SEMUA 20 level (menguji kontrol pointer + keyboard + fisika)
function simulateWin(level, diffKey) {
  startRound(level, diffKey);
  // Luncurkan bola dengan Space
  keyHandler('Space', { repeat: false });

  for (let frame = 0; frame < 48000 && !lastFinish; frame++) {
    // Tiap 2 frame, render untuk membaca posisi bola terendah dan arahkan pelontar
    if (frame % 2 === 0) {
      observedBalls = [];
      renderFn(frame / 60);
      if (observedBalls.length > 0) {
        let target = observedBalls[0];
        for (const b of observedBalls) {
          if (b.y > target.y) target = b;
        }
        // Variasi offset kecil berkala agar sudut pantul menyapu seluruh arena
        const sweep = Math.sin(frame * 0.037 + level) * 18;
        const aimX = Math.max(45, Math.min(435, target.x + sweep));
        handlers.pointermove({ x: aimX, y: 620, pointerType: 'mouse' });
      }
      // Jika bola menempel (awal ronde / setelah jatuh / magnet), luncurkan lagi
      if (frame % 24 === 0) {
        keyHandler('Space', { repeat: false });
      }
    }
    updateFn(1 / 60);
  }
  return lastFinish;
}

const diffsToRotate = ['easy', 'normal', 'hard'];
for (let lv = 1; lv <= 50; lv++) {
  const diffKey = diffsToRotate[(lv - 1) % 3];
  const res = simulateWin(lv, diffKey);
  assert.equal(res?.result, 'win', 'Level ' + lv + ' (' + diffKey + ') harus bisa disimulasikan sampai menang');
  assert(res.stars >= 1 && res.stars <= 3, 'Level ' + lv + ' bintang harus 1..3, dapat ' + res.stars);
  assert(Number.isInteger(res.score) && res.score > 0, 'Level ' + lv + ' skor harus integer > 0, dapat ' + res.score);
  assert.equal(hud.level, lv + '/50');
}

// Dua portal sekolom: bola yang keluar di atas jatuh lagi ke portal bawah. Rondenya harus tetap bisa berakhir.
{
  const first = config.campaign[0];
  const { map, portals } = first;
  first.map = ['1.........'];
  first.portals = [{ a: { x: 240, y: 60 }, b: { x: 240, y: 240 }, color: '#32f5ff' }];
  startRound(1, 'normal');
  for (let frame = 0; frame < 24000 && !lastFinish; frame++) {
    observedBalls = [];
    renderFn(frame / 60);
    if (observedBalls.length) handlers.pointermove({ x: Math.max(45, Math.min(435, observedBalls[0].x)), y: 620, pointerType: 'mouse' });
    if (frame % 24 === 0) keyHandler('Space', { repeat: false });
    updateFn(1 / 60);
  }
  assert.equal(lastFinish?.result, 'win', 'Bola tidak boleh terjebak selamanya di antara dua portal');
  Object.assign(first, { map, portals });
}

// Uji reducedMotion tidak memicu error render / shake
Supis.reducedMotion = true;
startRound(21, 'normal');
keyHandler('Space', { repeat: false });
for (let f = 0; f < 120; f++) {
  updateFn(1 / 60);
  if (f % 10 === 0) renderFn(f / 60);
}
Supis.reducedMotion = false;

// Uji pause / resume callbacks & kontrol keyboard gerak kiri/kanan
config.onPause();
config.onResume();

startRound(1, 'normal');
observedBalls = [];
renderFn(0);
const beforeLeft = observedPaddleX;
keys.add('ArrowLeft');
keyHandler('ArrowLeft', { repeat: false });
for (let i = 0; i < 15; i++) updateFn(1 / 60);
keys.delete('ArrowLeft');
renderFn(0.25);
assert(observedPaddleX < beforeLeft, 'ArrowLeft harus menggeser pelontar ke kiri');

const beforeRight = observedPaddleX;
keys.add('KeyD');
keyHandler('KeyD', { repeat: false });
for (let i = 0; i < 25; i++) updateFn(1 / 60);
keys.delete('KeyD');
renderFn(0.7);
assert(observedPaddleX > beforeRight, 'KeyD harus menggeser pelontar ke kanan');

// Uji seluruh method gambar pada 4 skin tanpa Path2D
for (const id of expectedSkinIds) {
  const s = skinPack.data[id];
  const ctx = makeMockCtx();
  s.drawPaddle(ctx, 240, 626, 96, 16, 1.5, { laser: true, magnet: true, wide: true, recoil: 0.4 });
  s.drawTrail(ctx, [{ x: 200, y: 300 }, { x: 206, y: 292 }, { x: 212, y: 284 }], 8.5, 1.5, { fire: false });
  s.drawBall(ctx, 212, 284, 8.5, 1.5, { fire: false });
  s.drawBall(ctx, 212, 284, 8.5, 1.5, { fire: true });
  s.drawSpark(ctx, { x: 212, y: 284, size: 4, rot: 0.5, color: '#ffffff', alpha: 0.8 });
}

// Verifikasi cue suara inti + mekanik baru benar-benar terpicu selama permainan
for (const cue of ['prisma-hit', 'prisma-break', 'prisma-paddle', 'prisma-tnt', 'prisma-portal', 'prisma-fever', 'prisma-prism']) {
  assert(playedCues.has(cue), 'Cue suara ' + cue + ' seharusnya terpicu dalam simulasi 50 level');
}

console.log('Benteng Prisma: 50/50 level (5 Babak + 5 Bos) tuntas di 3 tingkat kesulitan, Prisma Overdrive & Prisma Pemantul OK, 4 skin & semua suara lulus!');
