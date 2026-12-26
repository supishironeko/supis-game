/* node tests/kilat-kartu.js
   Tes otomatis tanpa dependensi eksternal untuk Kilat Kartu:
   - 50 level (5 babak + 5 Ujian Babak) dengan name & goal unik
   - 3 tingkat kesulitan (easy, normal, hard)
   - Invarian papan semua 50 level (jumlah genap, berpasangan, kunci/bom/liar tidak terkunci)
   - Simulasi menang (1..3 bintang, skor integer > 0), kalah saat waktu habis, gembok, geser, bom, Kartu Liar, Mode Kilat Demam, Intip Kilat
   - Kontrak Supis.mount, input mouse/keyboard, suara, render kanvas, dan 4 skin + preview() */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/kilat-kartu.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/kilat-kartu.js'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');

// Pastikan tidak ada penggunaan Path2D
assert.equal(skinSource.includes('Path2D'), false, 'Skin tidak boleh bergantung pada Path2D');
assert.equal(gameSource.includes('Path2D'), false, 'Game tidak boleh bergantung pada Path2D');

/* ---------- Mock Canvas 2D Context ---------- */
function makeMockCtx() {
  const grad = { addColorStop() {} };
  return {
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    ellipse() {},
    fill() {},
    stroke() {},
    clip() {},
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    fillText() {},
    strokeText() {},
    setLineDash() {},
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineJoin: 'miter',
    lineCap: 'butt',
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  };
}

/* ---------- 1. Uji Skin & Kecocokan config.js ---------- */
const cfgWindow = { Supis: {} };
vm.runInNewContext(configSource, { window: cfgWindow });
const gameMeta = cfgWindow.Supis.games.find((g) => g.id === 'kilat-kartu');
assert(gameMeta, 'kilat-kartu harus terdaftar di config.js');
assert.equal(gameMeta.levels, 50);
const expectedSkinIds = Array.from(gameMeta.skins, (s) => s.id);
assert.deepEqual(expectedSkinIds, ['kertas', 'stempel', 'lentera', 'sutera']);

let registeredSkins = null;
const skinSupis = {
  skins: {
    define(gameId, data, preview) {
      assert.equal(gameId, 'kilat-kartu');
      registeredSkins = { data, preview };
    },
  },
};
vm.runInNewContext(skinSource, { window: { Supis: skinSupis }, Math });
assert(registeredSkins, 'js/skins/kilat-kartu.js harus memanggil Supis.skins.define');
assert.deepEqual(Object.keys(registeredSkins.data), expectedSkinIds);

const mockCtx = makeMockCtx();
for (const id of expectedSkinIds) {
  const skin = registeredSkins.data[id];
  assert.equal(typeof skin.drawBack, 'function');
  assert.equal(typeof skin.drawFaceAccent, 'function');
  assert.equal(typeof skin.drawMatchEffect, 'function');
  assert.equal(typeof skin.drawAmbient, 'function');
  // Jalankan preview & semua fungsi gambar tanpa error
  registeredSkins.preview(mockCtx, 220, 140, id, 0.75);
  skin.drawBack(mockCtx, 90, 110, 1.25);
  skin.drawFaceAccent(mockCtx, 90, 110, 1.25, true);
  skin.drawMatchEffect(mockCtx, 100, 100, 0.5, 0.3);
  skin.drawAmbient(mockCtx, 480, 680, 2.0);
}

/* ---------- 2. Uji Logika Murni: 50 Level, 3 Kesulitan, Semua Mekanik ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka')[0];
const logic = vm.runInNewContext(
  logicPart +
  'return { LEVELS, CHAPTERS, DIFFICULTIES, SYMBOLS, createRound, flipCard, updateRound, activatePeek, cardAtSlot }; })()'
);

assert.equal(logic.SYMBOLS.length, 18, 'Harus ada tepat 18 simbol vektor kustom');
assert.equal(logic.CHAPTERS.length, 5, 'Harus ada 5 babak');
assert.equal(logic.LEVELS.length, 50, 'campaign harus memiliki tepat 50 level');
assert.equal(new Set(logic.LEVELS.map((l) => l.name)).size, 50, 'Semua nama level harus unik');
assert.equal(new Set(logic.LEVELS.map((l) => l.goal)).size, 50, 'Semua goal level harus unik');
assert.deepEqual(
  Array.from(logic.LEVELS.filter((l) => l.boss), (l) => l.level),
  [10, 20, 30, 40, 50],
  'Ujian Babak / Boss harus ada di Lv 10, 20, 30, 40, dan 50'
);

// Uji 3 kesulitan: santai, normal, kilat
const rEasy = logic.createRound(16, 'easy', 42);
const rNorm = logic.createRound(16, 'normal', 42);
const rHard = logic.createRound(16, 'hard', 42);
assert.equal(rEasy.revealTimer, 2.8);
assert.equal(rNorm.revealTimer, 2.0);
assert.equal(rHard.revealTimer, 1.2);
assert(rEasy.timeLimit > rNorm.timeLimit, 'Santai harus memberi waktu lebih lama');
assert(rHard.timeLimit < rNorm.timeLimit, 'Kilat harus memberi waktu lebih singkat');
assert.equal(rEasy.diff.bombExtra, 2, 'Santai melonggarkan bom +2 langkah');
assert.equal(rHard.diff.scoreMult, 1.35, 'Kilat memberi bonus skor 1.35x');

const easyBomb = rEasy.cards.find((c) => c.bomb > 0);
const normBomb = rNorm.cards.find((c) => c.bomb > 0);
assert.equal(easyBomb.bomb, normBomb.bomb + 2);

// Validasi invarian papan & simulasi menang untuk SEMUA 50 level × 3 kesulitan
const playedSounds = new Set();
const collectEmit = (type, data) => {
  if (type === 'sound') playedSounds.add(data);
};

for (const diffId of ['easy', 'normal', 'hard']) {
  for (let lv = 1; lv <= 50; lv++) {
    const r = logic.createRound(lv, diffId, 1000 + lv * 31);
    assert.equal(r.cards.length % 2, 0, 'Jumlah kartu harus genap pada level ' + lv);
    assert.equal(r.cards.length, r.def.cols * r.def.rows);
    assert.equal(r.def.chapter, Math.floor((lv - 1) / 10), 'Babak level ' + lv + ' harus tepat');

    // Cek setiap simbol tepat 2 kartu
    const counts = new Map();
    for (const c of r.cards) counts.set(c.symbol, (counts.get(c.symbol) || 0) + 1);
    for (const [sym, cnt] of counts.entries()) {
      assert.equal(cnt, 2, `Simbol ${sym} di level ${lv} harus muncul 2 kali`);
    }

    // Cek invarian kunci, liar & gembok
    const lockedCards = r.cards.filter((c) => c.locked);
    if (r.def.locks > 0) {
      assert.equal(lockedCards.length, r.def.locks * 2);
      const keyCards = r.cards.filter((c) => c.isKey);
      assert.equal(keyCards.length, 2, 'Level bergembok harus punya 2 kartu kunci');
      assert(keyCards.every((c) => !c.locked && c.bomb === 0), 'Kartu kunci tidak boleh terkunci atau bom');
    } else {
      assert.equal(lockedCards.length, 0);
    }

    const wildCards = r.cards.filter((c) => c.isWild);
    assert.equal(wildCards.length, (r.def.wilds || 0) * 2);
    assert(wildCards.every((c) => !c.locked && c.bomb === 0 && !c.isKey), 'Kartu liar tidak boleh terkunci, bom, atau kunci');

    // Cek bom tidak pernah terkunci
    const bombCards = r.cards.filter((c) => c.bomb > 0);
    assert.equal(bombCards.length, r.def.bombs.length * 2);
    assert(bombCards.every((c) => !c.locked), 'Kartu bom tidak boleh terkunci');

    // Lewati fase Intip Awal
    for (let s = 0; s < 200 && r.revealTimer > 0; s++) {
      logic.updateRound(r, 1 / 60, collectEmit);
    }
    assert.equal(r.revealTimer, 0);

    // Simulasi penyelesaian: bom dulu, lalu kunci, lalu sisanya
    let guard = 0;
    while (!r.done && guard < 260) {
      guard++;
      // Pastikan animasi geser selesai bila ada
      while (r.swapTimer > 0) logic.updateRound(r, 1 / 60, collectEmit);

      const remaining = r.cards.filter((c) => !c.matched && !c.locked);
      assert(remaining.length >= 2, `Level ${lv} (${diffId}) harus selalu punya pasangan terbuka yang bisa dimainkan`);

      // Prioritaskan pasangan bom, lalu kunci, lalu biasa
      const pick =
        remaining.find((c) => c.bomb > 0) ||
        remaining.find((c) => c.isKey) ||
        remaining[0];
      const mate = remaining.find((c) => c.id !== pick.id && c.symbol === pick.symbol);
      assert(mate, `Pasangan untuk ${pick.symbol} harus tersedia`);

      assert.equal(logic.flipCard(r, pick, collectEmit), true);
      assert.equal(logic.flipCard(r, mate, collectEmit), true);
      logic.updateRound(r, 0.15, collectEmit);
    }

    assert.equal(r.done, true, `Level ${lv} (${diffId}) harus selesai`);
    assert(r.result, 'Hasil ronde harus terisi');
    assert.equal(r.result.result, 'win', `Level ${lv} (${diffId}) harus menang`);
    assert(r.result.stars >= 1 && r.result.stars <= 3, `Bintang harus 1..3 (dapat ${r.result.stars})`);
    assert(Number.isSafeInteger(r.result.score) && r.result.score > 0, 'Skor menang harus integer > 0');
    assert.notEqual(r.result.result, 'over', 'Tidak boleh memakai result over');
  }
}

// Cek mekanik Gembok: klik kartu terkunci ditolak, lalu cocokkan kunci membuka gembok
{
  const r = logic.createRound(6, 'normal', 77);
  while (r.revealTimer > 0) logic.updateRound(r, 0.1, collectEmit);
  const lockedCard = r.cards.find((c) => c.locked);
  assert.equal(logic.flipCard(r, lockedCard, collectEmit), false, 'Kartu terkunci tidak boleh bisa dibuka');
  const keys = r.cards.filter((c) => c.isKey);
  logic.flipCard(r, keys[0], collectEmit);
  logic.flipCard(r, keys[1], collectEmit);
  assert.equal(r.cards.filter((c) => c.locked).length, 0, 'Semua gembok harus terbuka setelah Kunci cocok');
}

// Cek mekanik Geser: 2 kali salah cocok memicu pertukaran posisi 2 kartu tertutup
{
  const r = logic.createRound(11, 'normal', 88);
  while (r.revealTimer > 0) logic.updateRound(r, 0.1, collectEmit);
  const posBefore = new Map(r.cards.map((c) => [c.id, `${c.col},${c.row}`]));
  const c1 = r.cards[0];
  const c2 = r.cards.find((c) => c.symbol !== c1.symbol);
  // Salah ke-1
  logic.flipCard(r, c1, collectEmit);
  logic.flipCard(r, c2, collectEmit);
  for (let i = 0; i < 45; i++) logic.updateRound(r, 1 / 60, collectEmit);
  // Salah ke-2 -> memicu geser
  logic.flipCard(r, c1, collectEmit);
  logic.flipCard(r, c2, collectEmit);
  for (let i = 0; i < 45; i++) logic.updateRound(r, 1 / 60, collectEmit);
  assert(r.swapTimer > 0 || [...r.cards].some((c) => posBefore.get(c.id) !== `${c.col},${c.row}`), 'Salah 2x beruntun harus menukar 2 kartu');
}

// Cek mekanik Bom meledak: hitung mundur habis -> waktu berkurang 10 detik & kombo putus
{
  const r = logic.createRound(16, 'normal', 99);
  while (r.revealTimer > 0) logic.updateRound(r, 0.1, collectEmit);
  const nonBombs = r.cards.filter((c) => c.bomb === 0);
  const a = nonBombs[0];
  const b = nonBombs.find((c) => c.symbol !== a.symbol);
  let exploded = false;
  let timeBeforeExplode = r.timeLeft;
  for (let turn = 0; turn < 7; turn++) {
    timeBeforeExplode = r.timeLeft;
    logic.flipCard(r, a, collectEmit);
    logic.flipCard(r, b, collectEmit);
    if (r.cards.some((c) => c.exploded)) {
      exploded = true;
      break;
    }
    for (let i = 0; i < 45; i++) logic.updateRound(r, 1 / 60, collectEmit);
  }
  assert.equal(exploded, true, 'Bom harus meledak setelah hitungan mundur habis');
  assert(timeBeforeExplode - r.timeLeft >= 9.9, 'Ledakan bom harus mengurangi waktu 10 detik');
  assert.equal(r.combo, 0, 'Ledakan bom harus memutus kombo');
}

// Cek mekanik Intip Kilat & Mode Demam (+2 detik pada kombo >= 3)
{
  const r = logic.createRound(4, 'normal', 55);
  while (r.revealTimer > 0) logic.updateRound(r, 0.1, collectEmit);
  const pairs = [];
  const seen = new Set();
  for (const c of r.cards) {
    if (seen.has(c.symbol)) continue;
    seen.add(c.symbol);
    pairs.push(r.cards.filter((x) => x.symbol === c.symbol));
  }
  // 3 kecocokan beruntun -> isi penuh Intip Kilat (3/3) & beri bonus +2 detik
  const timeBeforeThird = r.timeLeft;
  logic.flipCard(r, pairs[0][0], collectEmit);
  logic.flipCard(r, pairs[0][1], collectEmit);
  logic.flipCard(r, pairs[1][0], collectEmit);
  logic.flipCard(r, pairs[1][1], collectEmit);
  logic.flipCard(r, pairs[2][0], collectEmit);
  logic.flipCard(r, pairs[2][1], collectEmit);

  assert.equal(r.combo, 3);
  assert.equal(r.peekCharge, 3, '3 kecocokan beruntun harus mengisi penuh meter Intip Kilat');
  assert(r.timeLeft >= timeBeforeThird + 1.9, 'Kombo >= 3 harus menambah +2 detik');
  assert(r.feverTimer > 3.0, 'Mode Kilat Demam harus aktif saat kombo >= 3');

  // Saat Kilat Demam aktif, waktu berjalan melambat (0.55x)
  const tBeforeSlow = r.timeLeft;
  logic.updateRound(r, 1.0, collectEmit);
  assert(tBeforeSlow - r.timeLeft < 0.65, 'Waktu harus melambat selama Mode Kilat Demam aktif');

  // Aktifkan Intip Kilat -> 1.1 detik tanpa memutus kombo
  assert.equal(logic.activatePeek(r, collectEmit), true);
  assert.equal(r.peekCharge, 0);
  assert.equal(r.flashPeekTimer, 1.1);
  assert.equal(r.combo, 3, 'Intip Kilat tidak boleh memutus kombo');
}

// Cek mekanik Kartu Liar (wild + kartu biasa harus tetap bebas buntu & menyelesaikan papan!)
{
  const r = logic.createRound(24, 'normal', 2026);
  while (r.revealTimer > 0) logic.updateRound(r, 0.1, collectEmit);
  const wild = r.cards.find((c) => c.isWild);
  const bomb = r.cards.find((c) => c.bomb > 0);
  assert(wild && bomb, 'Level 24 harus punya Kartu Liar dan Kartu Bom');
  assert.equal(logic.flipCard(r, wild, collectEmit), true);
  assert.equal(logic.flipCard(r, bomb, collectEmit), true);
  assert.equal(wild.matched, true);
  assert.equal(bomb.matched, true);
  assert.equal(r.cards.some((c) => c.bomb > 0), false, 'Kartu Liar + Bom harus menjinakkan pasangan bom');
  // Sisa papan tetap 100% berpasangan dan bisa diselesaikan sampai menang
  let guard = 0;
  while (!r.done && guard < 100) {
    guard++;
    const rem = r.cards.filter((c) => !c.matched);
    const a = rem[0];
    const b = rem.find((c) => c.id !== a.id && c.symbol === a.symbol);
    assert(b, 'Sisa kartu setelah Kartu Liar harus selalu punya pasangan sah');
    logic.flipCard(r, a, collectEmit);
    logic.flipCard(r, b, collectEmit);
  }
  assert.equal(r.result?.result, 'win');
}

// Cek kondisi kalah saat waktu habis
{
  const r = logic.createRound(1, 'normal', 123);
  for (let i = 0; i < 60 * 65 && !r.done; i++) {
    logic.updateRound(r, 1 / 60, collectEmit);
  }
  assert.equal(r.done, true);
  assert.equal(r.result.result, 'lose');
  assert.equal(r.result.stars, 0);
  assert(Number.isSafeInteger(r.result.score) && r.result.score >= 0);
}

/* ---------- 3. Uji Kontrak Penuh Supis.mount, Input, Suara & Render ---------- */
let mountConfig = null;
let keyHandler = null;
let loopUpdate = null;
let loopRender = null;
let finishedEnd = null;
const definedSounds = {};
const hudState = {};
const canvasHandlers = {};

const mockCanvas = {
  style: {},
  addEventListener(type, fn) { canvasHandlers[type] = fn; },
};

const mockShell = {
  state: 'ready',
  level: 1,
  stage: {},
  options: { diff: 'normal' },
  setHud(id, val) { hudState[id] = val; },
  onKey(fn) { keyHandler = fn; },
  bot() {},
  loop(up, ren) { loopUpdate = up; loopRender = ren; },
  ready() { mountConfig.onReady(); },
  finish(res) { finishedEnd = res; mockShell.state = 'over'; },
};

const mountSupis = {
  formatTime(sec) {
    const t = Math.max(0, Math.floor(sec));
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  },
  sound: {
    define(map) { Object.assign(definedSounds, map); },
    play(cue) { playedSounds.add(cue); },
  },
  skins: {
    data() { return registeredSkins.data.stempel; },
  },
  mount(cfg) { mountConfig = cfg; return mockShell; },
  canvas(parent, w, h, label) {
    assert.equal(w, 480);
    assert.equal(h, 680);
    assert(label);
    return { canvas: mockCanvas, ctx: mockCtx, w, h, toLogical: (e) => ({ x: e.x, y: e.y }) };
  },
};

vm.runInNewContext(gameSource, { window: { Supis: mountSupis }, Math });

assert(mountConfig, 'Supis.mount harus dipanggil');
assert.equal(mountConfig.id, 'kilat-kartu');
assert.equal(mountConfig.pausable, true);
assert.equal(mountConfig.campaign.length, 50);
assert.equal(mockCanvas.style.touchAction, 'none', 'canvas.style.touchAction harus none');

// Cek seluruh 9 cue suara terdefinisi
for (const cue of ['kartu-flip', 'kartu-match', 'kartu-miss', 'kartu-unlock', 'kartu-swap', 'kartu-bomb', 'kartu-peek', 'kartu-fever', 'kartu-wild']) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Suara harus terdefinisi: ' + cue);
  assert(playedSounds.has(cue), 'Suara harus terpicu dalam simulasi: ' + cue);
}

// Mulai ronde via onStart, uji keyboard, sentuh, render, dan kalah waktu habis
mockShell.state = 'playing';
mountConfig.onStart({ reason: 'start', options: { diff: 'hard' }, level: 50 });
assert.equal(hudState.level, '50/50');
assert.equal(keyHandler('ArrowRight', { repeat: false }), true);
assert.equal(keyHandler('KeyS', { repeat: false }), true);
assert.equal(keyHandler('Space', { repeat: false }), true);
loopRender(0.5, 1);

// Lewati Intip Awal dan uji klik + Enter + render
for (let i = 0; i < 90; i++) loopUpdate(1 / 60);
assert.equal(keyHandler('Enter', { repeat: false }), true);
canvasHandlers.pointerdown({ button: 0, x: 240, y: 300, preventDefault() {} });
loopRender(2.0, 1);

// Biarkan waktu habis sampai shell.finish terpanggil dengan result: 'lose'
for (let i = 0; i < 60 * 180 && !finishedEnd; i++) loopUpdate(1 / 60);
assert(finishedEnd, 'shell.finish harus terpanggil saat waktu habis');
assert.equal(finishedEnd.result, 'lose');
assert.equal(finishedEnd.stars, 0);

console.log(
  'Kilat Kartu: SEMUA TES LOLOS! 50 level × 3 kesulitan menang (1..3★), 5 babak & 5 Ujian Babak, Mode Kilat Demam, Kartu Liar, kunci/gembok/geser/bom/Intip Kilat valid, kalah waktu habis valid, 9 suara & 4 skin preview lulus.'
);
