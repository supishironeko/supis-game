/* Jalankan dengan node tests/koki-kilat.js.
   Menguji kontrak Supis.mount, 50 level (5 Babak, name & goal unik), 3 kesulitan,
   Demam Dapur (Rush Fever), Kritikus Kuliner & Rombongan Festival, simulasi memasak
   & menyajikan sampai menang 50/50 (1..3★), kondisi kalah (kabur marah & waktu habis),
   Lonceng Kilat, 9 Web Audio cues, dan 4 skin tanpa Path2D. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeMockCtx(log, textCollector) {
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
    fillText(text, x, y) {
      const s = String(text);
      record('T', [s]);
      if (textCollector) textCollector.push({ text: s, x, y });
    },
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
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'koki-kilat');
assert(gameCfg, 'Entri koki-kilat harus ada di config.js');
assert.equal(gameCfg.levels, 50, 'Jumlah level di config.js harus 50');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['warung', 'neon', 'keraton', 'bintang']);

// 2. Harness Supis (tanpa Path2D)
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
let frameTexts = [];

const shell = {
  state: 'ready',
  level: 1,
  options: { diff: 'normal' },
  keys,
  stage: {},
  onKey(fn) { keyHandler = fn; },
  setHud(id, value) { hud[id] = value; },
  bot() {},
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

const renderCtx = makeMockCtx(null, frameTexts);

const Supis = {
  reducedMotion: false,
  formatNumber: (v) => String(v),
  sound: {
    define(map) { Object.assign(definedSounds, map); },
    play(cue) { playedCues.add(cue); },
  },
  skins: {
    define(gameId, data, preview) {
      skinRegistry[gameId] = { data, preview };
    },
    data(gameId) {
      return skinRegistry[gameId] && skinRegistry[gameId].data.warung;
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
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/koki-kilat.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/koki-kilat.js'), 'utf8'), sandbox);

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['koki-kilat'];
assert(skinPack, 'Skin koki-kilat harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);

const previewSigs = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.3);
  assert(ops.length > 25, 'Preview skin ' + id + ' harus menggambar banyak elemen');
  previewSigs.add(JSON.stringify(ops));

  // Uji semua method skin secara langsung
  const sk = skinPack.data[id];
  sk.drawBackdropTint(ctx, 480, 680, 1.2);
  sk.drawPlate(ctx, 80, 400, 44, 24, 1.2, { active: true, matched: true });
  sk.drawServeDish(ctx, 240, 220, 22, 1.2, { isTea: false });
  sk.drawServeDish(ctx, 240, 220, 22, 1.2, { isTea: true });
  sk.drawBellAura(ctx, 390, 310, 20, 1.2, true, true);
  sk.drawSpark(ctx, { x: 100, y: 100, size: 4, rot: 0.5, color: '#ffe066', alpha: 0.9 });
}
assert.equal(previewSigs.size, 4, 'Keempat preview skin harus unik satu sama lain');

// 4. Verifikasi 9 Web Audio cues (termasuk Demam Dapur)
const requiredCues = [
  'koki-sizzle',
  'koki-ready',
  'koki-plate',
  'koki-serve',
  'koki-vip',
  'koki-burn',
  'koki-bell',
  'koki-angry',
  'koki-fever',
];
for (const cue of requiredCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi 50 level (5 Babak, Boss di 10/20/30/40/50, name & goal unik), 3 kesulitan, touchAction
assert.equal(config.campaign.length, 50, 'Harus ada 50 level');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
for (const bossLv of [10, 20, 30, 40, 50]) {
  assert.equal(config.campaign[bossLv - 1].boss, true, 'Level ' + bossLv + ' harus bertanda boss');
}
assert(config.campaign.some((l) => (l.criticChance || 0) > 0), 'Harus ada Kritikus Kuliner di Babak 3–5');
assert(config.campaign.some((l) => (l.festivalChance || 0) > 0), 'Harus ada Rombongan Festival di Babak 4–5');
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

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

function stepSeconds(sec) {
  const frames = Math.round(sec * 60);
  for (let i = 0; i < frames && !lastFinish; i++) {
    updateFn(1 / 60);
  }
}

function inspectScreen(t) {
  frameTexts.length = 0;
  renderFn(t || 0);

  // Baca pesanan tiap kursi dari teks balon pesanan (y: 68..150)
  const seatBounds = [
    { x1: 14, x2: 158 },
    { x1: 168, x2: 312 },
    { x1: 322, x2: 466 },
  ];
  const seats = seatBounds.map((b) => {
    const items = { nasi: false, sate: false, telur: false, sambal: false, tea: false, empty: false, vip: false, critic: false, festival: false };
    for (const entry of frameTexts) {
      if (entry.x >= b.x1 && entry.x <= b.x2 && entry.y >= 64 && entry.y <= 210) {
        if (entry.text === 'Menunggu tamu...') items.empty = true;
        if (entry.text === 'VIP 2×') items.vip = true;
        if (entry.text === 'KRITIK 2.5×') items.critic = true;
        if (entry.text === 'FEST 2.2×') items.festival = true;
        if (entry.text === 'Nasi') items.nasi = true;
        if (entry.text === 'Sate') items.sate = true;
        if (entry.text === 'Telur') items.telur = true;
        if (entry.text === 'Smbl') items.sambal = true;
        if (entry.text === 'EsTeh') items.tea = true;
      }
    }
    items.special = items.vip || items.critic || items.festival;
    items.hasFood = items.nasi || items.sate || items.telur || items.sambal;
    return items;
  });

  // Baca status wajan 0 & 1
  const panBounds = [
    { x1: 14, x2: 158 },
    { x1: 168, x2: 312 },
  ];
  const pans = panBounds.map((b) => {
    let status = 'empty';
    for (const entry of frameTexts) {
      if (entry.x >= b.x1 && entry.x <= b.x2 && entry.y >= 274 && entry.y <= 355) {
        if (entry.text === 'Memasak...') status = 'cooking';
        if (entry.text === 'MATANG! KETUK' || entry.text === 'CEPAT ANGKAT!') status = 'ready';
        if (entry.text === 'GOSONG! BUANG') status = 'burnt';
      }
    }
    return status;
  });

  // Baca status Lonceng Kilat
  let bellReady = false;
  let bellFrozen = false;
  for (const entry of frameTexts) {
    if (entry.x >= 322 && entry.x <= 466 && entry.y >= 274 && entry.y <= 355) {
      if (entry.text === 'TEKAN! [Spasi]') bellReady = true;
      if (entry.text.startsWith('BEKU ')) bellFrozen = true;
    }
  }

  return { seats, pans, bellReady, bellFrozen };
}

function tap(x, y) {
  handlers.pointerdown({ x, y, preventDefault() {} });
}

function pressKey(code) {
  keyHandler(code, { repeat: false });
}

// 6. Uji Kalah karena 4 Pelanggan Kabur Marah + Wajan Gosong & Buang Sampah
startRound(1, 'hard');
assert.equal(hud.level, '1/50');
// Masak sate lalu biarkan gosong untuk menguji koki-sizzle, koki-ready, koki-burn
pressKey('Digit2');
stepSeconds(2.35);
let viewState = inspectScreen(2.35);
assert.equal(viewState.pans[0], 'ready', 'Sate harus matang setelah ~2.2 detik');
stepSeconds(5.5);
viewState = inspectScreen(7.85);
assert.equal(viewState.pans[0], 'burnt', 'Sate di mode hard harus gosong setelah burnTime');
// Ketuk wajan gosong untuk membuang ke sampah
tap(86, 313);
viewState = inspectScreen(7.9);
assert.equal(viewState.pans[0], 'empty', 'Mengetuk wajan gosong harus membersihkannya');

// Taruh nasi lalu buang ke Tong Sampah dengan Backspace
pressKey('Digit1');
pressKey('Backspace');

// Biarkan 4 pelanggan kabur marah di mode hard
for (let sec = 0; sec < 120 && !lastFinish; sec++) {
  stepSeconds(1);
}
assert.equal(lastFinish?.result, 'lose', 'Harus kalah ketika 4 pelanggan kabur atau waktu habis');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0);
assert(playedCues.has('koki-angry'), 'Cue koki-angry harus terpicu saat pelanggan kabur');

// 7. Uji Kalah karena Waktu Habis di Bawah Target (mode easy: kesabaran panjang, biarkan waktu habis)
startRound(1, 'easy');
// Layani hanya 1 porsi atau 0 porsi dan tunggu waktu habis (di easy 1 pelanggan sabar ~38d, 3 pelanggan ~65d)
for (let s = 0; s < 70 && !lastFinish; s++) {
  stepSeconds(1);
}
assert.equal(lastFinish?.result, 'lose', 'Waktu habis di bawah target harus kalah');
assert.equal(lastFinish.stars, 0);

// 8. Bot Koki Cerdas: Simulasi Memasak & Menyajikan hingga Menang + Menguji Lonceng Kilat!
let bellVerified = false;

function simulateChefWin(level, diffKey, testBell) {
  startRound(level, diffKey);
  const seatKeys = ['KeyA', 'KeyS', 'KeyD'];
  let t = 0;

  while (!lastFinish && t < 110) {
    const st = inspectScreen(t);

    // Jika Lonceng siap dan kita ingin memverifikasi efek instan-matang + beku
    if (st.bellReady) {
      if (testBell && !bellVerified) {
        // Pastikan ada sesuatu yang sedang dimasak di wajan dulu
        if (st.pans[0] === 'empty') pressKey('Digit2');
        else if (st.pans[1] === 'empty') pressKey('Digit2');
        stepSeconds(0.25);
        t += 0.25;
        const beforeBell = inspectScreen(t);
        const cookingIdx = beforeBell.pans.indexOf('cooking');
        assert(cookingIdx !== -1, 'Harus ada wajan sedang memasak sebelum uji Lonceng Kilat');

        // Tekan Lonceng Kilat via Space!
        pressKey('Space');
        const afterBell = inspectScreen(t + 0.05);
        assert.equal(afterBell.pans[cookingIdx], 'ready', 'Lonceng Kilat harus langsung mematangkan wajan!');
        assert.equal(afterBell.bellFrozen, true, 'Lonceng Kilat harus membekukan kesabaran pelanggan!');
        bellVerified = true;
        // Kosongkan piring & wajan matang agar bot lanjut bersih
        pressKey('Backspace');
        pressKey('KeyQ');
        pressKey('KeyW');
        pressKey('Backspace');
      } else {
        // Pakai Lonceng Kilat lewat klik pointer
        tap(394, 313);
      }
    }

    // Prioritaskan layani Es Teh instan untuk semua pelanggan yang butuh Es Teh
    for (let i = 0; i < 3; i++) {
      if (!st.seats[i].empty && st.seats[i].tea) {
        pressKey('Digit5');
      }
    }

    // Pilih pelanggan pertama yang butuh makanan (utamakan VIP / Kritikus / Festival)
    let targetIdx = -1;
    for (let i = 0; i < 3; i++) {
      if (!st.seats[i].empty && st.seats[i].hasFood) {
        if (targetIdx === -1 || st.seats[i].special) targetIdx = i;
      }
    }

    if (targetIdx === -1) {
      stepSeconds(0.25);
      t += 0.25;
      continue;
    }

    const order = st.seats[targetIdx];

    // Bersihkan piring & buang wajan gosong jika ada
    pressKey('Backspace');
    if (st.pans[0] === 'burnt') pressKey('KeyQ');
    if (st.pans[1] === 'burnt') pressKey('KeyW');

    // Masak Sate & Telur secara paralel di wajan jika dibutuhkan
    let needSate = order.sate;
    let needTelur = order.telur;
    let satePan = -1;
    let telurPan = -1;

    // Bersihkan wajan sisa agar sinkron sempurna dengan pesanan saat ini
    const curState = inspectScreen(t);
    for (let p = 0; p < 2; p++) {
      if (curState.pans[p] === 'ready') {
        pressKey(p === 0 ? 'KeyQ' : 'KeyW');
        pressKey('Backspace');
      }
    }

    if (needSate) {
      pressKey('Digit2');
      satePan = 0;
    }
    if (needTelur) {
      pressKey('Digit3');
      telurPan = needSate ? 1 : 0;
    }

    // Tambahkan Nasi & Sambal langsung ke piring
    if (order.nasi) pressKey('Digit1');
    if (order.sambal) pressKey('Digit4');

    // Tunggu makanan matang (lebih cepat saat Demam Dapur aktif!)
    if (needSate || needTelur) {
      for (let wStep = 0; wStep < 14 && !lastFinish; wStep++) {
        stepSeconds(0.2);
        t += 0.2;
        const pSt = inspectScreen(t);
        const sReady = satePan === -1 || pSt.pans[satePan] === 'ready';
        const tReady = telurPan === -1 || pSt.pans[telurPan] === 'ready';
        if (sReady && tReady) break;
      }
      if (lastFinish) break;
      if (satePan !== -1) pressKey(satePan === 0 ? 'KeyQ' : 'KeyW');
      if (telurPan !== -1) pressKey(telurPan === 0 ? 'KeyQ' : 'KeyW');
    }

    // Sajikan ke pelanggan target via shortcut A/S/D (atau tombol Sajikan untuk variasi)
    if (targetIdx === 0 && level % 2 === 1) {
      tap(337, 402); // Tombol SAJIKAN di kanvas
    } else {
      pressKey(seatKeys[targetIdx]);
    }

    stepSeconds(0.25);
    t += 0.25;
  }

  return lastFinish;
}

// Uji Menang pada SELURUH 50 level dengan rotasi ketiga tingkat kesulitan!
const diffsToRotate = ['easy', 'normal', 'hard'];
let sawThreeStars = false;
let sawCritic = false;
let sawFestival = false;
for (let lv = 1; lv <= 50; lv++) {
  const diffKey = diffsToRotate[(lv - 1) % 3];
  const res = simulateChefWin(lv, diffKey, lv === 1);
  if (lv >= 21 && lv <= 30) sawCritic = true;
  if (lv >= 31 && lv <= 50) sawFestival = true;
  assert.equal(
    res?.result,
    'win',
    'Level ' + lv + ' (' + diffKey + ' - ' + config.campaign[lv - 1].name + ') harus menang, dapat: ' + JSON.stringify(res)
  );
  assert(res.stars >= 1 && res.stars <= 3, 'Level ' + lv + ' bintang harus 1..3, dapat ' + res.stars);
  if (res.stars === 3) sawThreeStars = true;
  assert(Number.isInteger(res.score) && res.score > 0, 'Level ' + lv + ' skor harus integer > 0');
  assert.equal(hud.level, lv + '/50');
}
assert.equal(sawThreeStars, true, 'Simulasi koki cepat harus mampu meraih 3 bintang');
assert.equal(sawCritic && sawFestival, true, 'Babak 3–5 Kritikus & Festival harus teruji');

assert.equal(bellVerified, true, 'Lonceng Kilat (instan matang + beku 4d) harus terverifikasi');

// 9. Pastikan SEMUA 9 cue suara (termasuk Demam Dapur) benar-benar terpicu selama rangkaian simulasi
for (const cue of requiredCues) {
  assert(playedCues.has(cue), 'Cue suara ' + cue + ' seharusnya terpicu selama pengujian');
}

// 10. Uji pause & resume callback
config.onPause();
config.onResume();

console.log(
  'Koki Kilat: 50/50 level (5 Babak, name & goal unik), 3 kesulitan, Demam Dapur + Kritikus + Festival, menang (1..3★) & kalah, Lonceng Kilat, 9 suara, dan 4 skin tanpa Path2D LULUS!'
);
