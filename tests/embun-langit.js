/* Jalankan dengan node tests/embun-langit.js. Uji masukan lewat kontrak Supis.mount.
   Solusi hanya memakai angka pada keyboard atau ketukan simpul, tanpa mengubah fisika. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Tiap pasangan [frame pada 60 Hz, nomor simpul]. Urutan sesuai level.
const solutions = [
  [[0, 1]], [[0, 1], [115, 2]], [[0, 2], [82, 1]],
  [[66, 1]], [[0, 1], [118, 2]], [[0, 1], [143, 2]],
  [[0, 1]], [[75, 1]], [[15, 1]], [[0, 1], [116, 2]],
  [[0, 2], [124, 1]], [[0, 1], [74, 2]],
  [[0, 1]], [[87, 1]], [[0, 1], [143, 2]], [[25, 1]],
  [[0, 2], [118, 1]], [[0, 1], [143, 2]],
  [[0, 1]], [[0, 1], [136, 2]], [[29, 1]],
  [[0, 1], [104, 2], [192, 3]], [[0, 1], [114, 2]],
  [[132, 1], [269, 2]],
];

let config, key, update, end;
const handlers = {};
const cues = new Set();
const hud = {};
const shell = {
  state: 'playing',
  level: 1,
  onKey(handler) { key = handler; },
  setHud(id, value) { hud[id] = value; },
  loop(handler) { update = handler; },
  ready() { config.onReady(); },
  finish(result) { end = result; },
};
const canvas = {
  style: {},
  setPointerCapture() {},
  addEventListener(name, handler) { handlers[name] = handler; },
};
const Supis = {
  sound: { play(cue) { cues.add(cue); } },
  skins: { data() { return {}; } },
  mount(def) { config = def; return shell; },
  canvas() { return { canvas, toLogical: e => e }; },
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/embun-langit.js'), 'utf8'), {
  window: { Supis }, document: { addEventListener() {} }, Path2D: class {},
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
  assert.equal(hud.seeds, '0/2');
  for (let frame = 0; frame < 650 && !end; frame++) {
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

assert.equal(config.campaign.length, 24);
assert.equal(new Set(config.campaign.map(g => g.name)).size, 24);
assert.equal(new Set(config.campaign.map(g => g.goal)).size, 24);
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

assert.equal(play(1, true, [[0, () => swipe(110, 134, 384, 134)]]).stars, 3);
assert.equal(play(2, false, [[0, 1], [37, 2]]).score, 600);
assert.equal(play(11, false, [[0, 1], [105, 2]]).score, 300);
assert.equal(play(4, false, [[0, 1]]).score, 0);
assert.equal(play(5, true, [[0, () => swipe(14, 131, 438, 131)]]).result, 'lose');
assert.equal(play(1, false, []), null);
assert.equal(play(1, false, [[0, 1]]).result, 'win');
for (const cue of ['dew-cut', 'dew-star', 'dew-bloom', 'dew-spring']) assert(cues.has(cue));
console.log('Embun Langit: 24/24 taman meraih tiga bintang lewat keyboard dan ketukan. Usap, kalah, ulang, dan suara lulus.');
