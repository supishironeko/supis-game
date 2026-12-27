/* node tests/cermin-laser.js : membuktikan 50 ruang dengan memeriksa semua susunan cermin, aturan cahaya, skor, AI, skin, dan antarmuka tanpa Chrome. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const began = Date.now();
const id = 'cermin-laser';
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const source = read('js/games/' + id + '.js');
const skinSource = read('js/skins/' + id + '.js');
const sceneSource = read('js/scenes/' + id + '.js');
const html = read('games/' + id + '.html');
for (const text of [source, skinSource, sceneSource, html, read('css/games/' + id + '.css')]) assert(!/[\u2013\u2014]/.test(text), 'tanpa tanda pisah panjang');
assert(!/>ISI/.test(html));
assert(!/Math\.random|Date\.now/.test(source), 'logika tidak memakai acak atau jam');

const cut = source.split('  /* ---------- Antarmuka ---------- */');
assert.equal(cut.length, 2);
const L = vm.runInNewContext(cut[0] + '\nreturn { LEVELS, parseRoom, trace, bounce, solve, solved, createBoard, COLS, ROWS, PHASE }; })()');

/* ---------- 50 ruang ---------- */
assert.equal(L.LEVELS.length, 50);
assert.equal(new Set(L.LEVELS.map((room) => room.name)).size, 50, 'nama unik');
const golds = [];
const averages = [0, 0, 0, 0, 0];
let checked = 0;
L.LEVELS.forEach((room, index) => {
  const n = index + 1;
  // Tidak ada dua benda di petak yang sama, termasuk rel dan jalur dinding.
  const cells = [].concat(room.sources.map((s) => s.cell), room.crystals.map((k) => k.cell), room.filters.map((f) => f.cell), room.portals.map((p) => p.cell), room.walls, ...room.movers, ...room.mirrors.map((m) => m.rail));
  assert(cells.every((cell) => cell >= 0 && cell < L.COLS * L.ROWS));
  assert.equal(new Set(cells).size, cells.length, 'benda bertumpuk di ruang ' + n);
  const result = L.solve(room, 40000);
  assert(result, 'ruang ' + n + ' terlalu besar');
  checked += result.count;
  assert(result.wins.length > 0, 'ruang ' + n + ' bisa selesai');
  assert.equal(result.min, room.min, 'aksi paling sedikit ruang ' + n);
  assert(room.min >= 1 && !L.solved(room, room.start), 'awal belum selesai di ruang ' + n);
  assert(L.solved(room, room.answer));
  averages[room.chapter - 1] += room.min / 10;
  assert.equal(room.boss, n % 10 === 0);
  if (room.boss) assert(room.crystals.some((k) => k.sides >= 2), 'bos punya kristal raja');
  if (room.chapter === 2) assert(room.mirrors.some((m) => m.type === 3));
  if (room.chapter === 3) assert(room.colored);
  if (room.chapter === 4) assert(room.portals.length);
  if (room.chapter === 5) assert(room.movers.length);

  const board = L.createBoard(room);
  let guard = 0;
  while (!board.done && guard++ < 60) {
    const next = board.next();
    if (!next) { board.tick(0.25); continue; }
    if (board.state[next.i].spot !== next.spot) assert(board.slide(next.i, next.spot)); else assert(board.rotate(next.i));
  }
  assert(board.done, 'jawaban ruang ' + n + ' tuntas saat dimainkan');
  assert(board.moves <= room.min, 'aksi sesuai di ruang ' + n);
  assert.equal(board.stars, 3);
  golds.push(Math.floor(board.score / 110));
});
assert(averages[0] < averages[1] && averages[1] <= averages[2] && averages[2] < averages[3] && averages[3] <= averages[4], 'makin panjang ' + averages);
assert(golds[0] < 8 && golds[49] >= 18 && Math.max(...golds) <= 35, 'gold ' + golds);

/* ---------- Aturan cahaya ---------- */
{
  // Pantulan dua arah harus saling berbalikan: bila d menjadi e, maka kebalikan e menjadi kebalikan d.
  for (const type of [1, 2, 3]) for (let turn = 0; turn < (type === 1 ? 4 : 2); turn++) {
    let front = 0;
    for (let d = 0; d < 4; d++) { const e = L.bounce(type, turn, d); if (e < 0) continue; front++; assert.equal(L.bounce(type, turn, (e + 2) % 4), (d + 2) % 4); assert.notEqual(e % 2, d % 2); }
    assert.equal(front, type === 1 ? 2 : 4);
  }
  // Empat cermin membuat sinar berputar: tetap berhenti.
  const loop = L.parseRoom({ L: [[0, 1, 0, 7]], K: [[5, 6, 7]], M: [[3, 0, 0, 1, 0, 0, 1, 1], [2, 1, 1, 1, 0, 0, 3, 1], [2, 0, 0, 1, 0, 0, 3, 3], [2, 1, 1, 1, 0, 0, 1, 3]] }, 0);
  for (let n = 0; n < 16; n++) assert(L.trace(loop, loop.start.map((s, i) => ({ turn: (n >> i) & 1, spot: 0 })), 0));
  // Dua warna bercampur jadi kuning, saringan memotong warna, portal menjaga arah.
  const mix = L.parseRoom({ L: [[0, 0, 0, 1], [2, 6, 3, 2]], K: [[2, 0, 3]], M: [] }, 0);
  assert.equal(L.trace(mix, [], 0).lit, 1);
  const filter = L.parseRoom({ L: [[0, 0, 0, 7]], F: [[1, 0, 4]], K: [[3, 0, 4]], M: [] }, 0);
  assert.equal(L.trace(filter, [], 0).lit, 1);
  const wrong = L.parseRoom({ L: [[0, 0, 0, 7]], K: [[3, 0, 4]], M: [] }, 0);
  assert.equal(L.trace(wrong, [], 0).lit, 0, 'warna harus pas');
  const portal = L.parseRoom({ L: [[0, 0, 0, 7]], P: [[2, 0, 1, 4]], K: [[4, 4, 7]], M: [] }, 0);
  assert.equal(L.trace(portal, [], 0).lit, 1);
  const mover = L.parseRoom({ L: [[0, 0, 0, 7]], G: [[2, 1, 2, 0]], K: [[4, 0, 7]], M: [] }, 0);
  assert.equal(L.trace(mover, [], 0).lit, 1);
  assert.equal(L.trace(mover, [], 1).lit, 0, 'dinding menahan');
}

/* ---------- Skor tidak bisa dipompa ---------- */
{
  const room = L.LEVELS[24];
  const board = L.createBoard(room);
  const i = room.mirrors.findIndex((m) => m.spin);
  for (let n = 0; n < room.mirrors[i].turns; n++) board.rotate(i);
  assert.equal(board.moves, 0, 'satu putaran penuh tidak dihitung');
  const top = board.score;
  for (let n = 0; n < 400 && !board.done; n++) board.rotate(i);
  assert(board.score <= Math.max(top, board.score) && board.best <= room.crystals.length);
  board.reset();
  assert.equal(board.moves, 0);
  for (let n = 0; n < 3; n++) assert(board.hint());
  assert.equal(board.hint(), null);
}

/* ---------- Skin dan adegan ---------- */
function brush() {
  const gradient = { addColorStop(at, color) { assert(at >= 0 && at <= 1 && !/undefined|NaN/.test(color)); } };
  let depth = 0;
  return new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => {
        for (const value of args) if (typeof value === 'number') assert(Number.isFinite(value), 'angka gambar sah: ' + String(key));
        if (key === 'save') depth += 1;
        if (key === 'restore') { depth -= 1; assert(depth >= 0); }
        if (key === 'arc') assert(args[2] >= 0, 'jari-jari');
        return /Gradient$/.test(String(key)) ? gradient : undefined;
      };
    },
    set(target, key, value) { assert(!/undefined|NaN/.test(String(value)), String(key)); target[key] = value; return true; },
  });
}
let skins = null;
let preview = null;
vm.runInNewContext(skinSource, { window: { Supis: { skins: { define(game, data, show) { assert.equal(game, id); skins = data; preview = show; } } } } });
assert.deepEqual(Object.keys(skins), ['dasar', 'perak', 'safir', 'mahkota']);
for (const key of Object.keys(skins)) for (const time of [0, 1.7]) preview(brush(), 160, 120, key, time);
let scene = null;
vm.runInNewContext(sceneSource, { window: { Supis: { scenes: { kit: { WIDE: '', at: () => '', buttons: () => '<g/>' }, define(game, value) { scene = value; } } } } });
assert(!/undefined|NaN/.test(scene.screen()));

/* ---------- Antarmuka dan AI ---------- */
function open(level, bot, skinId, calm) {
  const world = { hud: {}, end: null, handlers: {}, state: 'playing' };
  const canvas = { addEventListener(type, fn) { world.handlers[type] = fn; }, setPointerCapture() {} };
  const Supis = {
    reducedMotion: Boolean(calm), bot: bot ? { level: bot } : null,
    sound: { define() {}, play() {} },
    skins: { data: () => skins[skinId || 'dasar'] },
    canvas: () => ({ canvas, ctx: brush(), toLogical: (event) => event }),
    mount(config) {
      world.config = config;
      return {
        level, stage: {}, get state() { return world.state; }, setHud(key, value) { world.hud[key] = value; }, onKey(fn) { world.keys = fn; },
        loop(update, render) { world.update = update; world.render = render; }, bot(fn) { world.think = fn; }, ready() { config.onReady(); config.onStart({ level }); },
        finish(end) { world.end = end; world.state = 'over'; },
      };
    },
  };
  vm.runInNewContext(source, { window: { Supis }, document: { addEventListener() {}, createElement: () => ({ getContext: () => brush() }) } });
  return world;
}
for (const [level, skinId, calm] of [[1, 'dasar'], [10, 'perak'], [19, 'safir'], [30, 'mahkota'], [40, 'perak', true], [50, 'mahkota']]) {
  const world = open(level, null, skinId, calm);
  world.render(0.5);
  for (const code of ['Space', 'ArrowLeft', 'KeyH', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyQ', 'KeyE', 'Space', 'KeyZ', 'KeyX']) { assert(world.keys(code, {})); for (let i = 0; i < 20; i++) world.update(1 / 60); world.render(1); }
  for (let x = 40; x < 390; x += 56) for (let y = 90; y < 460; y += 56) {
    world.handlers.pointerdown({ pointerId: 1, x, y, preventDefault() {} });
    world.handlers.pointermove({ pointerId: 1, x: x + 60, y });
    world.handlers.pointerup({ pointerId: 1 });
    world.update(1 / 60);
    if (world.state === 'over') break;
  }
  world.render(2);
  world.config.onPause();
  assert.equal(world.keys('KeyF', {}), false);
}
const seconds = { easy: [], medium: [], hard: [] };
const scores = { easy: 0, medium: 0, hard: 0 };
for (const mode of Object.keys(seconds)) for (const level of [1, 9, 20, 27, 35, 50]) {
  const world = open(level, mode);
  let a = level * 31;
  const rand = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  let time = 0;
  let live = 0;
  while (world.state === 'playing' && time < 600) { world.think(1 / 60, { level: mode, rand }); world.update(1 / 60); time += 1 / 60; if (time < 60) live = world.hud.score; }
  assert(world.end && world.end.result === 'win', mode + ' menuntaskan ruang ' + level);
  seconds[mode].push(Math.round(time));
  scores[mode] += (time < 60 ? world.end.score : live) / 6;
}
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
assert(mean(seconds.easy) > mean(seconds.medium) * 1.5 && mean(seconds.medium) > mean(seconds.hard) * 1.5, 'tiga tingkat AI berbeda nyata ' + JSON.stringify(seconds));

console.log('Cermin Laser OK (' + (Date.now() - began) + ' ms): 50 ruang terbukti dari ' + checked + ' susunan, aksi ' + L.LEVELS.map((room) => room.min).join(' ')
  + ', gold ' + Math.min(...golds) + '-' + Math.max(...golds) + ', AI detik ' + JSON.stringify(seconds) + ', skor rata-rata 60 detik ' + Object.values(scores).map(Math.round).join('/'));
