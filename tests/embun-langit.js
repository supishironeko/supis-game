/* Jalankan dengan node tests/embun-langit.js. Uji masukan lewat kontrak Supis.mount.
   Solusi hanya memakai angka pada keyboard (1..4) atau ketukan simpul, tanpa mengubah fisika. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Tiap pasangan [frame pada 60 Hz, nomor simpul]. Urutan sesuai 50 level.
const solutions = [
  // Lv 1–24 (taman asli, solusi persis dipertahankan!)
  [[0, 1]], [[0, 1], [115, 2]], [[0, 2], [82, 1]],
  [[66, 1]], [[0, 1], [118, 2]], [[0, 1], [143, 2]],
  [[0, 1]], [[75, 1]], [[15, 1]], [[0, 1], [116, 2]],
  [[0, 2], [124, 1]], [[0, 1], [74, 2]],
  [[0, 1]], [[87, 1]], [[0, 1], [143, 2]], [[25, 1]],
  [[0, 2], [118, 1]], [[0, 1], [143, 2]],
  [[0, 1]], [[0, 1], [136, 2]], [[29, 1]],
  [[0, 1], [104, 2], [192, 3]], [[0, 1], [114, 2]],
  [[132, 1], [269, 2]],

  // Lv 25–50 (26 taman baru melengkapi 5 babak + Ujian Babak 30, 40, 50)
  [[100, 1]], [[0, 1], [230, 2]], [[34, 1]],
  [[0, 1], [102, 2], [176, 3]], [[156, 1]], [[20, 1], [102, 2]],
  [[0, 1]], [[0, 1], [86, 2], [166, 3], [242, 4]], [[24, 1]],
  [[0, 1], [94, 2]], [[0, 1], [170, 2]], [[0, 1], [86, 2]],
  [[0, 2], [68, 1]], [[0, 1], [84, 2], [176, 3], [262, 4]], [[74, 1]],
  [[0, 1], [104, 2], [194, 3]], [[0, 1], [218, 2]], [[0, 1], [72, 2], [156, 3], [244, 4]],
  [[42, 1]], [[12, 1], [116, 2]], [[0, 2], [92, 1]],
  [[0, 1], [96, 2], [186, 3]], [[32, 1]], [[0, 1], [92, 2], [196, 3], [296, 4]],
  [[0, 1], [96, 2], [188, 3]], [[0, 1], [90, 2], [188, 3], [298, 4]],
];

class MockPath2D {
  moveTo() {}
  lineTo() {}
  quadraticCurveTo() {}
  ellipse() {}
}

function makeMockCtx() {
  const grad = { addColorStop() {} };
  return {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    arc() {}, ellipse() {}, fill() {}, stroke() {}, fillRect() {}, strokeRect() {},
    drawImage() {}, setLineDash() {}, fillText() {}, strokeText() {},
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineJoin: 'round', lineCap: 'round',
    globalAlpha: 1, font: '', textAlign: 'center', textBaseline: 'middle',
  };
}

// 1. Cek config.js & 4 skin Embun Langit
const cfgWin = { Supis: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), { window: cfgWin });
const meta = cfgWin.Supis.games.find(g => g.id === 'embun-langit');
assert(meta && meta.levels === 50, 'config.js harus mendaftarkan 50 level untuk embun-langit');

let skinReg = null;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/embun-langit.js'), 'utf8'), {
  window: {
    Supis: {
      reducedMotion: false,
      skins: { define(id, data, preview) { skinReg = { id, data, preview }; } },
    },
  },
  Path2D: MockPath2D,
});
assert(skinReg && skinReg.id === 'embun-langit');
for (const id of ['pagi', 'senja', 'bulan', 'pelangi']) {
  assert(skinReg.data[id], 'Skin ' + id + ' harus ada');
  skinReg.preview(makeMockCtx(), 220, 140, id, 0.7);
}

// 2. Uji penuh permainan melalui kontrak Supis.mount
let config, key, update, render, end;
const handlers = {};
const cues = new Set();
const hud = {};
const mockCtx = makeMockCtx();
const shell = {
  state: 'playing',
  level: 1,
  onKey(handler) { key = handler; },
  setHud(id, value) { hud[id] = value; },
  loop(upd, rnd) { update = upd; render = rnd; },
  ready() { config.onReady(); },
  finish(result) { end = result; },
};
const canvas = {
  width: 480,
  height: 680,
  style: {},
  setPointerCapture() {},
  addEventListener(name, handler) { handlers[name] = handler; },
};
const Supis = {
  reducedMotion: false,
  sound: { play(cue) { cues.add(cue); } },
  skins: { data() { return skinReg.data.pagi; } },
  mount(def) { config = def; return shell; },
  canvas() { return { canvas, ctx: mockCtx, toLogical: e => e }; },
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/embun-langit.js'), 'utf8'), {
  window: { Supis },
  document: {
    addEventListener() {},
    createElement() { return { width: 960, height: 1360, getContext: makeMockCtx }; },
  },
  Path2D: MockPath2D,
});

function swipe(x, y, toX, toY) {
  const e = { pointerId: 3, button: 0, preventDefault() {} };
  handlers.pointerdown({ ...e, x, y });
  handlers.pointerup({ ...e, x: toX, y: toY });
}

function play(level, tap, actions) {
  shell.level = level;
  end = null;
  config.onStart({ level });
  assert.equal(hud.level, level + '/50');
  assert.equal(hud.seeds, '0/2');
  for (let frame = 0; frame < 680 && !end; frame++) {
    for (const [at, n] of actions) {
      if (at !== frame) continue;
      if (typeof n === 'function') n();
      else if (tap) {
        const [x, y] = config.campaign[level - 1].knots[n - 1];
        swipe(x, y, x, y);
      } else assert.equal(key('Digit' + n, { repeat: false }), true);
    }
    update(1 / 60);
  }
  return end;
}

assert.equal(config.campaign.length, 50);
assert.equal(solutions.length, 50);
assert.equal(new Set(config.campaign.map(g => g.name)).size, 50);
assert.equal(new Set(config.campaign.map(g => g.goal)).size, 50);
assert.deepEqual(
  Array.from(config.campaign.map((g, idx) => (g.boss ? idx + 1 : 0)).filter(Boolean)),
  [10, 20, 30, 40, 50],
  'Ujian Babak / Boss harus ada di Lv 10, 20, 30, 40, dan 50'
);

for (const tap of [false, true]) {
  solutions.forEach((moves, i) => {
    const result = play(i + 1, tap, moves);
    const label = 'Level ' + (i + 1) + ' ' + (tap ? 'tap' : 'keyboard');
    assert.equal(result?.result, 'win', label);
    assert.equal(result.stars, 3, label);
    assert.equal(result.score, 900, label);
    assert.equal(hud.seeds, '2/2', label);
  });
}

// Uji render pada kelima babak (termasuk Ujian Babak & efek riak/bintang ganda/kelopak mekar)
for (const sampleLv of [1, 15, 25, 35, 50]) {
  shell.level = sampleLv;
  config.onStart({ level: sampleLv });
  render();
  key('Digit1', { repeat: false });
  for (let f = 0; f < 30; f++) update(1 / 60);
  render();
}

assert.equal(play(1, true, [[0, () => swipe(110, 134, 384, 134)]]).stars, 3);
assert.equal(play(2, false, [[0, 1], [37, 2]]).score, 600);
assert.equal(play(11, false, [[0, 1], [105, 2]]).score, 300);
assert.equal(play(4, false, [[0, 1]]).score, 0);
assert.equal(play(5, true, [[0, () => swipe(14, 131, 438, 131)]]).result, 'lose');
assert.equal(play(1, false, []), null);
assert.equal(play(1, false, [[0, 1]]).result, 'win');
for (const cue of ['dew-cut', 'dew-star', 'dew-bloom', 'dew-spring']) assert(cues.has(cue));
console.log('Embun Langit: 50/50 taman meraih tiga bintang (900 poin) lewat keyboard dan ketukan. 5 babak + 5 Ujian Babak, 4 skin, render, usap, kalah, ulang, dan suara lulus.');
