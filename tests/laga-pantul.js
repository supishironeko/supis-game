/* node tests/laga-pantul.js
   Pengujian otomatis tanpa dependensi eksternal untuk Laga Pantul:
   - 50 level valid dalam 5 Babak (nama & tujuan unik, Bos Totem Lv 10/20/30/40/50, tanpa sel bertumpuk, semua bisa dimenangkan)
   - Demam Pantul (Ricochet Fever 2x skor, bonus bola, ledakan kuil)
   - 3 tingkat kesulitan (easy, normal, hard)
   - Mekanik fisika: bidik & garis pantulan, tembak, pantul, pickup +1 Bola, guci ledak, laser, prisma, bumper, relik emas, percepat 3x, tarik bola
   - Kondisi menang (result === 'win', stars 1..3, score integer > 0) dan kalah (result === 'lose', stars === 0)
   - 4 skin (giok, tembaga, pasir, fajar) cocok dengan config.js, tanpa Path2D, suara & preview berjalan tanpa error. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/laga-pantul.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/laga-pantul.js'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');

/* ---------- 1. Muat logika murni game ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di laga-pantul.js');

const sim = vm.runInNewContext(
  logicPart +
    '\nreturn { W, H, LEFT, RIGHT, TOP, COLS, CELL_W, CELL_H, GRID_X, GRID_Y, DANGER_Y, LAUNCH_Y, FLOOR_Y, RELIC_MAX, FEVER_THRESHOLD, DIFFICULTY, campaign, createRound, traceAim, isTargetType }; })()'
);

const { campaign, createRound, DIFFICULTY, COLS, RELIC_MAX, FEVER_THRESHOLD, LAUNCH_Y, isTargetType } = sim;

/* ---------- 2. Verifikasi 50 Level (5 Babak) & Integritas Peta ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 level');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 tujuan (goal) level harus unik');

for (const bossLv of [10, 20, 30, 40, 50]) {
  assert(
    campaign[bossLv - 1].items.some((it) => it.type === 'boss'),
    `Level ${bossLv} harus memiliki Bos Totem 2x2`
  );
}
const lateItems = campaign.slice(20).flatMap((lv) => lv.items);
assert(lateItems.some((it) => it.type === 'prism'), 'Babak 3-5 harus memakai Prisma Pembelah');
assert(lateItems.some((it) => it.type === 'urn'), 'Babak 3-5 harus memakai Guci Ledak');
assert(lateItems.some((it) => it.type.startsWith('tri_')), 'Babak 3-5 harus memakai Monolit Segitiga');

for (let idx = 0; idx < campaign.length; idx++) {
  const lv = campaign[idx];
  assert.equal(lv.level, idx + 1, 'Nomor level harus berurutan 1..50');
  assert(lv.name.trim().length > 0 && lv.goal.trim().length > 0);
  assert(lv.balls >= 3 && lv.turns >= 8);
  assert(lv.goldTarget > 0);

  // Cek tidak ada sel bertumpuk dan semua dalam batas kolom 0..COLS-1
  const occupied = new Set();
  let targetCount = 0;
  for (const it of lv.items) {
    const cs = it.type === 'boss' ? 2 : 1;
    const rs = it.type === 'boss' ? 2 : 1;
    assert(it.c >= 0 && it.c + cs <= COLS, `Level ${lv.level}: kolom keluar batas (${it.c})`);
    assert(it.r >= 0 && it.r + rs <= 7, `Level ${lv.level}: baris awal terlalu rendah (${it.r})`);
    for (let dc = 0; dc < cs; dc++) {
      for (let dr = 0; dr < rs; dr++) {
        const key = `${it.c + dc},${it.r + dr}`;
        assert(!occupied.has(key), `Level ${lv.level}: sel bertumpuk di ${key}`);
        occupied.add(key);
      }
    }
    if (isTargetType(it.type)) targetCount++;
  }
  assert(targetCount > 0, `Level ${lv.level} harus punya minimal 1 target monolit`);

  // Verifikasi inisialisasi di semua 3 kesulitan
  for (const diffId of ['easy', 'normal', 'hard']) {
    const r = createRound(lv, diffId);
    assert.equal(r.level, lv.level);
    assert.equal(r.phase, 'aim');
    assert.equal(r.targetsRemaining(), targetCount);
    assert(r.items.every((item) => Number.isFinite(item.x) && Number.isFinite(item.y)));
  }
}

/* ---------- 3. Verifikasi 3 Tingkat Kesulitan ---------- */
{
  const lv1 = campaign[0];
  const rEasy = createRound(lv1, 'easy');
  const rNorm = createRound(lv1, 'normal');
  const rHard = createRound(lv1, 'hard');

  assert.equal(rEasy.turnsLeft, rNorm.turnsLeft + 3, 'Easy harus +3 giliran');
  assert.equal(rEasy.ballCount, rNorm.ballCount + 2, 'Easy harus +2 bola awal');
  assert.equal(rHard.turnsLeft, Math.max(6, rNorm.turnsLeft - 2), 'Hard harus -2 giliran (min 6)');
  assert.equal(rHard.ballCount, rNorm.ballCount, 'Hard bola awal sama dengan normal');

  const boxEasy = rEasy.items.find((i) => i.type === 'box');
  const boxNorm = rNorm.items.find((i) => i.type === 'box');
  const boxHard = rHard.items.find((i) => i.type === 'box');
  assert.equal(boxEasy.hp, Math.max(1, Math.round(boxNorm.hp * 0.8)), 'HP easy 0.8x');
  assert.equal(boxHard.hp, Math.max(1, Math.round(boxNorm.hp * 1.2)), 'HP hard 1.2x');
  assert.equal(DIFFICULTY.hard.scoreMult, 1.35, 'Hard score bonus 1.35x');
}

/* ---------- 4. Uji Garis Ramalan Pantulan (termasuk pantulan dinding) ---------- */
{
  const r = createRound(campaign[0], 'normal');
  r.setAim(-0.45); // mengarah tajam ke dinding kanan
  const pts = r.traceAim();
  assert(pts.length >= 3, 'Garis bidik harus memantul dinding dan menghasilkan >= 3 titik');
  assert.equal(pts[1].bounce, true, 'Titik kedua harus menandai titik pantulan');
}

/* ---------- 5. Uji Pickup +1 Bola, Tembak, Hit, Percepat 3x, Tarik Bola ---------- */
{
  const events = [];
  const customLevel = {
    level: 99,
    name: 'Uji Mekanik',
    goal: 'Uji pickup, guci, laser, prisma, bumper',
    balls: 4,
    turns: 8,
    descend: false,
    goldTarget: 800,
    items: [
      { c: 3, r: 4, type: 'plus' },
      { c: 3, r: 2, type: 'box', hp: 8 },
    ],
  };
  const r = createRound(customLevel, 'normal', (name, data) => events.push({ name, data }));
  const beforeBalls = r.ballCount;
  assert.equal(r.fire(-Math.PI / 2), true);
  assert.equal(r.toggleSpeed(), 3, 'Toggle percepat harus menjadi 3x');

  for (let step = 0; step < 60 * 10 && r.phase === 'shoot'; step++) {
    r.update(1 / 60);
  }
  assert.equal(r.ballCount, beforeBalls + 1, 'Pickup +1 Bola harus menambah jumlah bola permanen');
  assert(events.some((e) => e.name === 'plus'), 'Event plus harus terpanggil');
  assert(events.some((e) => e.name === 'hit'), 'Event hit monolit harus terpanggil');
  assert(r.score > 0 && Number.isSafeInteger(r.score), 'Skor harus integer positif');

  // Uji recall (Tarik Bola)
  assert.equal(r.phase, 'aim');
  r.fire(-Math.PI / 2 + 0.25);
  for (let i = 0; i < 15; i++) r.update(1 / 60);
  assert.equal(r.recall(), true, 'Tarik bola harus aktif saat shoot');
  for (let i = 0; i < 60 * 3 && r.phase === 'shoot'; i++) r.update(1 / 60);
  assert.equal(r.phase, 'aim', 'Setelah recall, giliran harus segera kembali ke aim');
}

/* ---------- 6. Uji Kondisi Kalah Saat Giliran Habis ---------- */
{
  let endEvent = null;
  const hardTankLevel = {
    level: 98,
    name: 'Uji Kalah',
    goal: 'Uji habis giliran',
    balls: 2,
    turns: 6,
    descend: false,
    goldTarget: 9999,
    items: [{ c: 3, r: 0, type: 'box', hp: 500 }],
  };
  const r = createRound(hardTankLevel, 'normal', (name, data) => {
    if (name === 'end') endEvent = data;
  });
  for (let t = 0; t < 6 && !r.done; t++) {
    assert.equal(r.phase, 'aim');
    // Tembak ke sudut meleset supaya tidak menghancurkan monolit HP 500
    r.fire(-0.2);
    r.toggleSpeed();
    for (let s = 0; s < 60 * 20 && r.phase === 'shoot'; s++) r.update(1 / 60);
  }
  assert.equal(r.done, true);
  assert.equal(r.result, 'lose');
  assert.equal(r.stars, 0);
  assert(endEvent && endEvent.result === 'lose' && endEvent.stars === 0);
}

/* ---------- 7. Uji Kondisi Menang + Relik Emas + Bintang 1..3 pada Semua 20 Level ---------- */
function pickSmartAngle(round) {
  // Coba arah langsung ke target prioritas + sapuan sudut termasuk pantulan dinding via traceAim
  const candidates = round.items.filter(
    (it) => it.alive && (isTargetType(it.type) || it.type === 'urn' || it.type === 'plus')
  );
  if (!candidates.length) return -Math.PI / 2;

  const angles = [];
  for (const t of candidates) {
    angles.push(Math.atan2(t.cy - LAUNCH_Y, t.cx - round.launcherX));
  }
  for (let i = 0; i < 19; i++) {
    angles.push(-Math.PI + 0.22 + (i / 18) * (Math.PI - 0.44));
  }

  let bestAng = angles[0];
  let bestScore = -1e9;
  for (const ang of angles) {
    if (ang < -Math.PI + 0.16 || ang > -0.16) continue;
    const pts = sim.traceAim(round.launcherX, LAUNCH_Y, ang, round.items, 7.5);
    if (pts.length < 2) continue;
    // Evaluasi titik tumbukan pertama & ujung segmen pantulan
    const probe = pts[pts.length - 1];
    const bouncePt = pts.length >= 3 ? pts[1] : probe;
    let sc = 0;
    // Cek apakah mendekati target / guci / laser / prisma
    for (const it of round.items) {
      if (!it.alive) continue;
      const d1 = Math.hypot(bouncePt.x - it.cx, bouncePt.y - it.cy);
      const d2 = Math.hypot(probe.x - it.cx, probe.y - it.cy);
      const d = Math.min(d1, d2);
      if (it.type === 'stone' && d1 < 36) sc -= 80;
      if (it.type === 'urn' && d < 46) sc += 160 - d;
      else if (it.type === 'plus' && d < 46) sc += 110 - d;
      else if ((it.type === 'laser_h' || it.type === 'laser_v' || it.type === 'laser_x') && d < 48) sc += 130 - d;
      else if (it.type === 'prism' && d < 48) sc += 100 - d;
      else if (isTargetType(it.type) && d < 62) sc += 95 - d + (it.cy / 8);
    }
    if (sc > bestScore) {
      bestScore = sc;
      bestAng = ang;
    }
  }
  return bestAng;
}

function playLevel(lv, diffId) {
  let endEvent = null;
  const r = createRound(lv, diffId, (name, data) => {
    if (name === 'end') {
      assert(!endEvent, 'Event end hanya boleh dipanggil sekali');
      endEvent = data;
    }
  });
  let guard = 0;
  while (!r.done && guard < 30) {
    guard++;
    if (r.phase === 'aim') {
      const baseAng = pickSmartAngle(r);
      const jitter = ((guard % 3) - 1) * 0.06;
      r.fire(baseAng + jitter);
      r.toggleSpeed();
    }
    for (let step = 0; step < 60 * 25 && !r.done && r.phase !== 'aim'; step++) {
      r.update(1 / 60);
      if (step > 60 * 14 && r.phase === 'shoot') r.recall();
    }
  }
  return { r, endEvent };
}

// Pastikan bot dapat menyelesaikan seluruh 50 level pada 'easy' dan mayoritas besar pada 'normal'
let winsEasy = 0;
let winsNormal = 0;
let feverSeen = 0;
for (const lv of campaign) {
  const resEasy = playLevel(lv, 'easy');
  assert(resEasy.endEvent, `Level ${lv.level} (${lv.name}) harus selesai`);
  if (resEasy.r.feverCount > 0) feverSeen += resEasy.r.feverCount;
  if (resEasy.endEvent.result === 'win') {
    winsEasy++;
    assert(resEasy.endEvent.stars >= 1 && resEasy.endEvent.stars <= 3, `Stars harus 1..3 pada level ${lv.level}`);
    assert(Number.isSafeInteger(resEasy.endEvent.score) && resEasy.endEvent.score > 0, `Score harus integer > 0`);
  }
  const resNorm = playLevel(lv, 'normal');
  assert(resNorm.endEvent, `Level ${lv.level} normal harus selesai`);
  if (resNorm.r.feverCount > 0) feverSeen += resNorm.r.feverCount;
  if (resNorm.endEvent.result === 'win') {
    winsNormal++;
    assert(resNorm.endEvent.stars >= 1 && resNorm.endEvent.stars <= 3);
    assert(Number.isSafeInteger(resNorm.endEvent.score) && resNorm.endEvent.score > 0);
  }
}
assert.equal(winsEasy, 50, `Semua 50 level harus bisa dimenangkan (easy menang ${winsEasy}/50)`);
assert(winsNormal >= 45, `Bot sederhana harus menang mayoritas besar level normal (menang ${winsNormal}/50)`);
assert(feverSeen > 0, 'Demam Pantul (Ricochet Fever) harus terpicu dalam simulasi 50 level');

// Bos tidak boleh habis oleh satu tembakan asal: bola dan ledakan Demam Pantul hanya sekali tiap tembakan
let luckyShots = 0;
for (const bossLv of [10, 20, 30, 40, 50]) {
  for (let i = 0; i < 12; i++) {
    const r = createRound(campaign[bossLv - 1], 'normal');
    r.fire(-Math.PI * (0.12 + (0.76 * i) / 11));
    for (let step = 0; step < 60 * 40 && !r.done && r.phase === 'shoot'; step++) r.update(1 / 60);
    if (r.result === 'win') luckyShots++;
  }
}
assert(luckyShots <= 4, `Bos terlalu mudah: ${luckyShots} dari 60 tembakan asal langsung menang`);

// Uji khusus Demam Pantul (Ricochet Fever): ambang kombo dalam satu tembakan -> 2x skor + bonus bola + event fever
{
  const feverEvents = [];
  const feverChamber = {
    level: 97,
    name: 'Uji Demam Pantul',
    goal: 'Uji kombo pantulan tinggi dalam satu tembakan',
    balls: 14,
    turns: 8,
    descend: false,
    goldTarget: 5000,
    items: [
      { c: 1, r: 0, hp: 30, type: 'box' },
      { c: 2, r: 0, hp: 30, type: 'box' },
      { c: 3, r: 0, hp: 30, type: 'box' },
      { c: 4, r: 0, hp: 30, type: 'box' },
      { c: 5, r: 0, hp: 30, type: 'box' },
      { c: 2, r: 1, type: 'bumper' },
      { c: 3, r: 2, type: 'prism' },
      { c: 4, r: 1, type: 'bumper' },
    ],
  };
  const r = createRound(feverChamber, 'normal', (name, data) => {
    if (name === 'fever') feverEvents.push(data);
  });
  const startBalls = r.ballCount;
  r.fire(-Math.PI / 2);
  r.toggleSpeed();
  for (let s = 0; s < 60 * 12 && r.phase === 'shoot'; s++) r.update(1 / 60);
  assert(r.bestCombo >= FEVER_THRESHOLD, 'Kombo tembakan uji harus menembus ambang Demam Pantul');
  assert(feverEvents.length >= 1, 'Event fever harus terpanggil saat Demam Pantul aktif');
  assert.equal(r.ballCount, startBalls + 1, 'Demam Pantul pertama harus memberi +1 bola permanen');
}

// Uji khusus Relik Emas terpicu penuh
{
  const r = createRound(campaign[6], 'normal'); // Panggung Kuningan (banyak bumper & monolit)
  r.relicCharge = RELIC_MAX - 1;
  let goldFired = false;
  const r2 = createRound(campaign[0], 'normal', (name, data) => {
    if (name === 'fire' && data.gold) goldFired = true;
  });
  r2.relicReady = true;
  r2.fire(-Math.PI / 2);
  r2.update(1 / 60);
  assert.equal(goldFired, true, 'Relik Emas penuh harus menembakkan Bola Emas');
  assert(r2.balls.some((b) => b.gold), 'Bola Emas harus muncul di arena');
}

/* ---------- 8. Verifikasi 4 Skin & Preview Tanpa Path2D ---------- */
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/laga-pantul.js tidak boleh menggunakan Path2D');

const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'laga-pantul');
assert(gameCfg, 'laga-pantul harus terdaftar di js/config.js');
const expectedSkins = Array.from(gameCfg.skins, (s) => s.id);
assert.deepEqual(expectedSkins, ['giok', 'tembaga', 'pasir', 'fajar']);

let registeredSkins = null;
let previewFn = null;
const skinCtx = {
  window: {
    Supis: {
      skins: {
        define(gameId, data, preview) {
          assert.equal(gameId, 'laga-pantul');
          registeredSkins = data;
          previewFn = preview;
        },
      },
    },
  },
};
vm.runInNewContext(skinSource, skinCtx);
assert(registeredSkins && previewFn, 'Skin harus terdaftar lewat Supis.skins.define');
assert.deepEqual(Object.keys(registeredSkins).sort(), expectedSkins.slice().sort());

// Mock CanvasRenderingContext2D lengkap untuk uji preview() dan renderer skin
function createMockCtx() {
  let ops = 0;
  const grad = { addColorStop() { ops++; } };
  const noop = () => { ops++; };
  return {
    get ops() { return ops; },
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, ellipse: noop, quadraticCurveTo: noop, rect: noop,
    fill: noop, stroke: noop, fillRect: noop, strokeRect: noop,
    setLineDash: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
  };
}

for (const id of expectedSkins) {
  const mock = createMockCtx();
  previewFn(mock, 200, 140, id, 1.25);
  assert(mock.ops > 20, `preview() skin ${id} harus menggambar elemen secara nyata`);

  const sk = registeredSkins[id];
  const mock2 = createMockCtx();
  sk.drawLauncher(mock2, 240, 594, -1.5, 2.0, 0.2, true);
  sk.drawBall(mock2, 240, 300, 7.5, 2.0, { gold: false, ghost: false });
  sk.drawBall(mock2, 240, 260, 10.5, 2.0, { gold: true, ghost: false });
  sk.drawBall(mock2, 240, 220, 7.5, 2.0, { gold: false, ghost: true });
  assert(mock2.ops > 30, `drawLauncher & drawBall skin ${id} harus berjalan normal`);

  const parts = [];
  sk.spawnHitFx(parts, 100, 100, false);
  assert(parts.length >= 6, `spawnHitFx skin ${id} harus menghasilkan partikel`);
}

/* ---------- 9. Verifikasi Integrasi UI, Suara (termasuk pantul-fever) & HUD 1/50 ---------- */
{
  const definedSounds = {};
  const hud = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  const mockCanvas = { style: {}, addEventListener() {} };
  const uiCtx = createMockCtx();
  uiCtx.fillText = () => {};
  uiCtx.strokeText = () => {};

  const uiSandbox = {
    performance: { now: () => 1000 },
    window: {
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
        sound: {
          define(map) { Object.assign(definedSounds, map); },
          play() {},
        },
        skins: { data: () => registeredSkins.giok },
        canvas() { return { canvas: mockCanvas, ctx: uiCtx, toLogical: (e) => e }; },
        mount(def) {
          mountDef = def;
          return {
            level: 1,
            state: 'playing',
            options: { diff: 'normal' },
            keys: new Set(),
            stage: {},
            setHud(id, v) { hud[id] = v; },
            onKey() {},
            loop(u, r) { loopUpdate = u; loopRender = r; },
            ready() { if (def.onReady) def.onReady(); },
            finish() {},
          };
        },
      },
    },
  };
  vm.runInNewContext(gameSource, uiSandbox);
  assert.equal(mountDef.campaign.length, 50);
  assert.equal(hud.level, '1/50');
  for (const cue of ['pantul-fire', 'pantul-hit', 'pantul-break', 'pantul-urn', 'pantul-laser', 'pantul-plus', 'pantul-bumper', 'pantul-gold', 'pantul-prism', 'pantul-fever']) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Cue suara ${cue} harus terdefinisi`);
  }
  loopUpdate(1 / 60);
  loopRender(1.0);
}

console.log(
  `Laga Pantul OK: 50/50 level valid (easy ${winsEasy}/50 menang, normal ${winsNormal}/50 menang), Demam Pantul (${feverSeen}× terpicu), 3 kesulitan, 10 suara, & 4 skin terverifikasi.`
);
