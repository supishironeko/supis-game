/* node tests/parkir-kilat.js : membuktikan 50 parkiran dengan BFS, aturan, skor, AI, skin, dan antarmuka tanpa Chrome. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const began = Date.now();
const id = 'parkir-kilat';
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
const L = vm.runInNewContext(cut[0] + '\nreturn { LEVELS, explore, startState, reach, cellsAt, gridOf, isGoal, createBoard, parseLevel, GRAPH_LIMIT }; })()');

/* ---------- 50 parkiran ---------- */
assert.equal(L.LEVELS.length, 50);
assert.equal(new Set(L.LEVELS.map((lv) => lv.name)).size, 50, 'nama unik');
assert.equal(new Set(L.LEVELS.map((lv) => JSON.stringify(lv.pieces))).size, 50, 'susunan unik');
let biggest = 0;
const golds = [];
const averages = [];
L.LEVELS.forEach((lv, index) => {
  const n = index + 1;
  assert.equal(lv.size, n > 40 ? 7 : 6, 'ukuran level ' + n);
  const grid = new Set();
  lv.pieces.forEach((piece, i) => {
    L.cellsAt(lv, i, piece.dir === 'h' ? piece.x : piece.y).forEach((cell) => { assert(cell >= 0 && cell < lv.size * lv.size && !grid.has(cell), 'tidak bertumpuk di level ' + n); grid.add(cell); });
    const last = piece.dir === 'h' ? piece.x + piece.len : piece.y + piece.len;
    const side = piece.dir === 'h' ? piece.y + piece.wide : piece.x + piece.wide;
    assert(last <= lv.size && side <= lv.size);
  });
  assert.equal(lv.pieces[0].dir, 'h');
  assert(!lv.pieces.some((piece, i) => i && piece.dir === 'h' && piece.y <= lv.pieces[0].y && piece.y + piece.wide > lv.pieces[0].y), 'jalur keluar tidak tertutup selamanya');
  if (lv.gate >= 0) assert(!grid.has(lv.gate) && !grid.has(lv.button) && lv.gate !== lv.button);
  const chapter = lv.chapter;
  assert.equal(chapter, Math.floor(index / 10) + 1);
  if (chapter === 1) assert(lv.gate < 0 && !lv.need && !lv.hasIce);
  if (chapter === 2) assert(lv.gate >= 0);
  if (chapter === 3) assert(lv.need > 0);
  if (chapter === 4) assert(lv.hasIce);
  if (chapter === 5) assert(lv.gate >= 0 || lv.need || lv.hasIce);
  assert.equal(lv.boss, n % 10 === 0);
  if (lv.boss) assert(lv.pieces.some((piece) => piece.wide === 2), 'bos punya kendaraan raksasa');

  const map = L.explore(lv, L.GRAPH_LIMIT);
  assert(map, 'level ' + n + ' terlalu besar');
  assert.equal(map.min, lv.min, 'langkah minimum level ' + n);
  assert.equal(map.stuck, 0, 'tidak ada keadaan macet di level ' + n);
  biggest = Math.max(biggest, map.count);
  if (index % 10) assert(lv.min >= L.LEVELS[index - 1].min, 'langkah naik di level ' + n);

  // Main dengan langkah terbaik
  const board = L.createBoard(lv);
  board.elapsed = lv.min * 5;
  while (!board.done) {
    const next = board.next();
    assert(next, 'selalu ada langkah terbaik');
    const before = board.score;
    assert(board.move(next.car, next.pos));
    assert(board.score >= before, 'skor tidak turun');
  }
  assert(board.moves <= lv.min);
  assert.equal(board.stars, 3);
  golds.push(Math.floor(board.score / 110));
  averages[chapter - 1] = (averages[chapter - 1] || 0) + lv.min / 10;
});
assert(L.LEVELS[0].min <= 5 && L.LEVELS[49].min >= 28);
for (let c = 1; c < 5; c++) assert(averages[c] > averages[c - 1], 'babak makin panjang');
assert(golds[49] <= 35 && golds[49] >= 20 && golds[0] < 10, 'gold ' + golds);

/* ---------- Aturan khusus ---------- */
{
  const gate = L.parseLevel({ n: 6, p: 'h0221 v0021', g: [3, 2, 0, 3] }, 0);
  const start = L.startState(gate);
  assert.equal(L.reach(gate, start, 0, 1).length, 1, 'palang menahan');
  assert.equal(L.reach(gate, start, 0, 1).hit, -2);
  assert.equal(L.reach(gate, { pos: start.pos, flags: 1 }, 0, 1).length, 4);
  const electric = L.parseLevel({ n: 6, p: 'h2221', e: [[0, 0, 2]] }, 0);
  assert(!L.isGoal(electric, { pos: [4], flags: 0 }));
  const back = L.reach(electric, L.startState(electric), 0, -1);
  assert.equal(back[back.length - 1].flags, 2, 'mundur ke pengisi daya');
  assert(L.isGoal(electric, { pos: [4], flags: 2 }));
  const ice = L.parseLevel({ n: 6, p: 'h0221', i: [[2, 2], [3, 2]] }, 0);
  assert.equal(L.reach(ice, L.startState(ice), 0, 1).map((s) => s.pos).join(), '3,4', 'meluncur di atas es');
}

/* ---------- Skor tidak bisa dipompa, urungkan, ulangi ---------- */
{
  const lv = L.LEVELS[20];
  const board = L.createBoard(lv);
  const pick = () => { for (let i = 0; i < lv.pieces.length; i++) { const { back, ahead } = board.stops(i); if (back.length + ahead.length) return [i, (back[0] || ahead[0]).pos]; } return null; };
  const [car, pos] = pick();
  const home = board.state.pos[car];
  board.move(car, pos);
  const once = board.score;
  for (let i = 0; i < 200; i++) { board.move(car, home); board.move(car, pos); }
  assert.equal(board.score, once, 'bolak-balik tidak menambah skor');
  assert(board.moves <= 1);
  board.undo();
  assert.equal(board.moves, 0);
  assert.deepEqual([...board.state.pos], [...L.startState(lv).pos]);
  for (let i = 0; i < 3; i++) assert(board.hint());
  assert.equal(board.hint(), null, 'petunjuk terbatas');
  while (!board.done) { const next = board.next(); board.move(next.car, next.pos); }
  assert.equal(board.stars, 2, 'petunjuk membatasi bintang');
  assert.equal(board.move(0, 0), null, 'papan selesai terkunci');
}

/* ---------- Skin dan adegan ---------- */
function brush() {
  const gradient = { addColorStop() {} };
  let depth = 0;
  return new Proxy({}, {
    get(target, key) {
      if (key === 'depth') return depth;
      if (key in target) return target[key];
      return (...args) => {
        for (const value of args) if (typeof value === 'number') assert(Number.isFinite(value), 'angka gambar sah: ' + String(key));
        if (key === 'save') depth += 1;
        if (key === 'restore') { depth -= 1; assert(depth >= 0); }
        if (key === 'arc') assert(args[2] >= 0, 'jari-jari');
        return /Gradient$/.test(String(key)) ? gradient : undefined;
      };
    },
    set(target, key, value) { target[key] = value; return true; },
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
function open(level, bot, skinId) {
  const world = { hud: {}, end: null, handlers: {}, keys: null, think: null, state: 'playing' };
  const canvas = { addEventListener(type, fn) { world.handlers[type] = fn; }, setPointerCapture() {} };
  const Supis = {
    reducedMotion: false, bot: bot ? { level: bot } : null,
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
for (const [level, skinId] of [[1, 'dasar'], [15, 'perak'], [30, 'safir'], [36, 'mahkota'], [50, 'mahkota']]) {
  const world = open(level, null, skinId);
  world.render(0.5);
  for (const code of ['KeyH', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyZ', 'KeyX']) { assert(world.keys(code, {})); world.update(1 / 60); world.render(1); }
  world.handlers.pointerdown({ pointerId: 1, x: 60, y: 82 + 2.5 * 56, preventDefault() {} });
  world.handlers.pointermove({ pointerId: 1, x: 900, y: 82 + 2.5 * 56 });
  world.render(1.2);
  world.config.onPause();
  world.handlers.pointerup({ pointerId: 1 });
  assert.equal(world.keys('KeyQ', {}), false);
}
const seconds = { easy: [], medium: [], hard: [] };
const scores = { easy: 0, medium: 0, hard: 0 };
for (const mode of Object.keys(seconds)) {
  for (const level of [1, 8, 20, 33, 50]) {
    const world = open(level, mode);
    let a = level * 31;
    const rand = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
    let time = 0;
    let atOneMinute = 0;
    while (world.state === 'playing' && time < 400) { world.think(1 / 60, { level: mode, rand }); world.update(1 / 60); time += 1 / 60; if (time < 90) atOneMinute = world.hud.score; }
    if (world.end && world.end.result === 'win') assert(world.end.score > 0);
    seconds[mode].push(Math.round(time));
    scores[mode] += (world.end && time < 90 ? world.end.score : atOneMinute) / 5;
  }
}
const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
assert(mean(seconds.easy) > mean(seconds.medium) * 1.5 && mean(seconds.medium) > mean(seconds.hard) * 1.5, 'tiga tingkat AI berbeda nyata');

console.log('Parkir Kilat OK (' + (Date.now() - began) + ' ms): 50 parkiran terbukti, langkah ' + L.LEVELS.map((lv) => lv.min).join(' ') + ', keadaan terbanyak ' + biggest
  + ', gold ' + Math.min(...golds) + '-' + Math.max(...golds) + ', AI detik ' + JSON.stringify(seconds) + ', skor rata-rata 90 detik ' + Object.values(scores).map(Math.round).join('/'));
