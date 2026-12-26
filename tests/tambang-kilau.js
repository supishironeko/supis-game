/* Jalankan dengan node tests/tambang-kilau.js.
   Menguji kontrak Supis.mount, 50 level unik (5 Babak), Demam Emas (Fever), item baru Babak 3–5,
   3 kesulitan, simulasi menang 50/50 (1..3★) & kalah, Dinamit Saku, Tong TNT, Web Audio cues, dan 4 skin tanpa Path2D. */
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
    strokeText(text) { record('ST', [String(text)]); },
    measureText(text) { return { width: String(text).length * 7 }; },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    setLineDash() {},
  };
}

// 1. Verifikasi kesesuaian dengan js/config.js
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'tambang-kilau');
assert(gameCfg, 'Entri tambang-kilau harus ada di config.js');
assert.equal(gameCfg.levels, 50, 'Jumlah level di config.js harus 50');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['perunggu', 'magma', 'berlian', 'naga']);

// 2. Harness Supis tanpa Path2D
let config = null;
let keyHandler = null;
let updateFn = null;
let renderFn = null;
let lastFinish = null;
let definedSounds = {};
const playedCues = new Set();
const recentCues = [];
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();

// Observasi posisi & sudut capit dari render skin untuk bot tes
let obsClaw = { x: 240, y: 138, angle: 0, grabbing: false };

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
  addEventListener(name, fn) { handlers[name] = fn; },
};

const renderCtx = makeMockCtx();

const Supis = {
  reducedMotion: false,
  formatNumber: (v) => String(v),
  sound: {
    define(map) { Object.assign(definedSounds, map); },
    play(cue) {
      playedCues.add(cue);
      recentCues.push(cue);
    },
  },
  skins: {
    define(gameId, data, preview) {
      skinRegistry[gameId] = { data, preview };
    },
    data(gameId) {
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.perunggu;
      if (!base) return null;
      return {
        ...base,
        drawClaw(ctx, x, y, angle, openAmt, t, opts) {
          obsClaw = { x, y, angle, grabbing: Boolean(opts && opts.grabbing) };
          base.drawClaw(ctx, x, y, angle, openAmt, t, opts);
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
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/tambang-kilau.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/tambang-kilau.js'), 'utf8'), sandbox);

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['tambang-kilau'];
assert(skinPack, 'Skin tambang-kilau harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);

const previewSignatures = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.35);
  assert(ops.length > 25, 'Preview skin ' + id + ' harus menggambar elemen yang kaya');
  previewSignatures.add(JSON.stringify(ops));

  // Uji semua fungsi gambar tiap skin
  const s = skinPack.data[id];
  const mctx = makeMockCtx();
  s.drawWinch(mctx, 240, 104, 1.2, 1.35, { strong: true });
  s.drawChain(mctx, 240, 104, 280, 320, 1.35, { strong: true });
  s.drawClaw(mctx, 280, 320, 0.25, 0.7, 1.35, { strong: true });
  s.drawSpark(mctx, { x: 260, y: 240, size: 4, rot: 0.7, color: '#ffd147', alpha: 0.9, coin: true });
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus berbeda satu sama lain');

// 4. Verifikasi Web Audio cues terdefinisi (termasuk Demam Emas & Magnet Relik)
const expectedCues = [
  'kilau-cast',
  'kilau-grab',
  'kilau-gold',
  'kilau-gem',
  'kilau-rock',
  'kilau-tnt',
  'kilau-combo',
  'kilau-fever',
  'kilau-magnet',
];
for (const cue of expectedCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi 50 level (5 Babak, Boss di 10/20/30/40/50), keunikan name & goal, serta 3 kesulitan
assert.equal(config.campaign.length, 50, 'Harus ada 50 level');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
for (const bossLv of [10, 20, 30, 40, 50]) {
  assert.equal(config.campaign[bossLv - 1].boss, true, 'Level ' + bossLv + ' harus bertanda boss');
}
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

// Pastikan item baru Babak 3–5 hadir di campaign
const allTypes = new Set(config.campaign.flatMap((lv) => lv.items.map((it) => it.t)));
for (const newType of ['chest', 'relic-mag', 'rainbow', 'cmouse']) {
  assert(allTypes.has(newType), 'Item baru ' + newType + ' harus hadir di Babak 3–5');
}

const diffOpt = config.options.find((o) => o.id === 'diff');
assert(diffOpt, 'Opsi kesulitan diff harus ada');
assert.deepEqual(Array.from(diffOpt.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

function startRound(level, diffKey) {
  shell.level = level;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  recentCues.length = 0;
  config.onStart({ reason: 'start', options: { diff: diffKey }, level });
}

// Cek perbedaan waktu pada kesulitan Santai (+25%) vs Normal
startRound(1, 'easy');
assert.equal(hud.level, '1/50');
const easyTime = hud.time;
startRound(1, 'normal');
const normalTime = hud.time;
assert.notEqual(easyTime, normalTime, 'Kesulitan easy harus memberi waktu +25% lebih lama dari normal');

// 6. Simulasi Kalah (waktu habis tanpa menarik harta / skor < target)
startRound(1, 'normal');
for (let f = 0; f < 4500 && !lastFinish; f++) {
  updateFn(1 / 60);
}
assert.equal(lastFinish?.result, 'lose', 'Waktu habis tanpa capai target harus kalah');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score === 0, 'Skor kalah tanpa tangkapan harus 0');

// 7. Uji Dinamit Saku (menarik batu di Level 1 lalu meledakkannya dengan KeyD)
startRound(1, 'normal');
const lv1Rock = config.campaign[0].items.find((it) => it.t === 'rock-s');
const rockAngle = Math.atan2(lv1Rock.x - 240, lv1Rock.y - 104);
let grabbedRock = false;
for (let f = 0; f < 400; f++) {
  renderFn(f / 60);
  if (!grabbedRock && Math.abs(obsClaw.angle - rockAngle) < 0.045) {
    keyHandler('Space', { repeat: false });
    grabbedRock = true;
  }
  updateFn(1 / 60);
  renderFn(f / 60);
  if (grabbedRock && obsClaw.grabbing) break;
}
assert(obsClaw.grabbing, 'Capit harus berhasil menjepit batu granit di Level 1');
const scoreBeforeDyn = hud.score;
recentCues.length = 0;
const dynHandled = keyHandler('KeyD', { repeat: false });
assert.equal(dynHandled, true, 'KeyD harus ditangani');
renderFn(10);
assert.equal(obsClaw.grabbing, false, 'Dinamit Saku harus langsung membebaskan capit dari batu');
assert(recentCues.includes('kilau-tnt'), 'Dinamit Saku harus memutar suara kilau-tnt');
assert.equal(hud.score, scoreBeforeDyn, 'Batu yang diledakkan Dinamit Saku tidak memberi poin batu');

// Uji juga tombol Dinamit Saku di pojok kanan atas kanvas via sentuhan/pointerdown
startRound(2, 'normal');
const lv2RockDyn = config.campaign[1].items.find((it) => it.t === 'rock-s');
const rock2DynAngle = Math.atan2(lv2RockDyn.x - 240, lv2RockDyn.y - 104);
let grabbedRock2 = false;
for (let f = 0; f < 400; f++) {
  renderFn(f / 60);
  if (!grabbedRock2 && Math.abs(obsClaw.angle - rock2DynAngle) < 0.045) {
    handlers.pointerdown({ x: 240, y: 400, preventDefault() {} });
    grabbedRock2 = true;
  }
  updateFn(1 / 60);
  renderFn(f / 60);
  if (grabbedRock2 && obsClaw.grabbing) break;
}
assert(obsClaw.grabbing, 'Capit harus menjepit batu di Level 2 sebelum ketuk tombol Dinamit');
recentCues.length = 0;
handlers.pointerdown({ x: 418, y: 74, preventDefault() {} });
renderFn(11);
assert.equal(obsClaw.grabbing, false, 'Mengetuk tombol Dinamit di kanan atas kanvas harus membebaskan capit');
assert(recentCues.includes('kilau-tnt'), 'Ketukan tombol Dinamit kanvas harus memutar suara kilau-tnt');

// Uji juga menarik batu sampai puncak agar suara kilau-rock terpicu
startRound(2, 'normal');
const lv2Rock = config.campaign[1].items.find((it) => it.t === 'rock-s');
const rock2Angle = Math.atan2(lv2Rock.x - 240, lv2Rock.y - 104);
let castRock2 = false;
for (let f = 0; f < 900 && !recentCues.includes('kilau-rock'); f++) {
  if (f % 2 === 0) renderFn(f / 60);
  if (!castRock2 && Math.abs(obsClaw.angle - rock2Angle) < 0.04) {
    handlers.pointerdown({ x: 240, y: 400, preventDefault() {} });
    castRock2 = true;
  }
  updateFn(1 / 60);
}
assert(recentCues.includes('kilau-rock'), 'Menarik batu sampai atas harus memutar suara kilau-rock');

// 8. Uji Tong TNT (Level 9: bidik Tong TNT kiri dan pastikan memanen permata sekitar seketika!)
startRound(9, 'normal');
const lv9Tnt = config.campaign[8].items.find((it) => it.t === 'tnt');
const tntAngle = Math.atan2(lv9Tnt.x - 240, lv9Tnt.y - 104);
let castTnt = false;
for (let f = 0; f < 400 && !recentCues.includes('kilau-tnt'); f++) {
  if (f % 2 === 0) renderFn(f / 60);
  if (!castTnt && Math.abs(obsClaw.angle - tntAngle) < 0.035) {
    keyHandler('ArrowDown', { repeat: false });
    castTnt = true;
  }
  updateFn(1 / 60);
}
assert(recentCues.includes('kilau-tnt'), 'Menyentuh Tong TNT harus memicu ledakan kilau-tnt');
assert(hud.score > 0, 'Ledakan Tong TNT harus langsung memanen permata di sekitarnya dan menambah skor');

// 9. Simulasi Menang untuk SEMUA 50 level di 3 tingkat kesulitan
function simulateWin(level, diffKey) {
  startRound(level, diffKey);
  const lv = config.campaign[level - 1];
  // Daftar sudut bidikan: prioritaskan TNT, Magnet Relik, Kristal Pelangi, Berlian, Peti Harta, Kristal, Kantong, Emas!
  const priority = {
    tnt: 7,
    'relic-mag': 6,
    rainbow: 6,
    diamond: 5,
    chest: 5,
    crystal: 4,
    bag: 4,
    'gold-l': 3,
    'gold-m': 2,
    'gold-s': 2,
    cmouse: 3,
    mouse: 2,
  };
  const targets = lv.items
    .filter((it) => priority[it.t] > 0)
    .sort((a, b) => (priority[b.t] - priority[a.t]) || (a.y - b.y))
    .map((it) => ({
      t: it.t,
      angle: Math.atan2(it.x - 240, it.y - 104),
      used: false,
    }));

  let lastCastFrame = -100;
  for (let frame = 0; frame < 6500 && !lastFinish; frame++) {
    if (frame % 3 === 0) {
      renderFn(frame / 60);
      const isIdle = Math.hypot(obsClaw.x - 240, obsClaw.y - 104) < 36 && !obsClaw.grabbing;
      if (isIdle && frame - lastCastFrame > 8) {
        let chosen = null;
        for (const t of targets) {
          if (t.used) continue;
          if (Math.abs(obsClaw.angle - t.angle) < 0.068) {
            chosen = t;
            break;
          }
        }
        if (chosen) {
          chosen.used = true;
          keyHandler('Space', { repeat: false });
          lastCastFrame = frame;
        } else if (targets.every((t) => t.used) && frame % 18 === 0) {
          keyHandler('Space', { repeat: false });
          lastCastFrame = frame;
        }
      }
    }
    updateFn(1 / 60);
  }
  return lastFinish;
}

const diffs = ['easy', 'normal', 'hard'];
let sawStarLevels = new Set();
for (let lv = 1; lv <= 50; lv++) {
  const diffKey = diffs[(lv - 1) % 3];
  const res = simulateWin(lv, diffKey);
  assert.equal(res?.result, 'win', 'Level ' + lv + ' (' + diffKey + ') harus menang dalam simulasi, dapat: ' + JSON.stringify(res));
  assert(res.stars >= 1 && res.stars <= 3, 'Level ' + lv + ' bintang harus 1..3, dapat ' + res.stars);
  assert(Number.isInteger(res.score) && res.score > 0, 'Level ' + lv + ' skor harus integer > 0');
  assert.equal(hud.level, lv + '/50');
  sawStarLevels.add(res.stars);
}

// Pastikan pause & resume callbacks berjalan mulus
config.onPause();
config.onResume();

// Pastikan seluruh 9 cue suara Web Audio (termasuk Demam Emas & Magnet Relik) benar-benar terpicu selama tes
for (const cue of expectedCues) {
  assert(playedCues.has(cue), 'Cue suara ' + cue + ' seharusnya terpicu selama tes');
}

console.log('Tambang Kilau: 50/50 level tuntas di 3 kesulitan, Demam Emas + Relik, kalah terverifikasi, Dinamit & TNT lulus, 4 skin & 9 suara OK!');
