/* node tests/juragan-warung.js
   Uji Node murni (< 20 detik) untuk Juragan Warung:
   - 50 hari/level valid dalam 5 babak, nama & goal unik, Acara Besar di 10/20/30/40/50
   - SEMUA 50/50 level terbukti bisa dituntaskan oleh simulasi agen bisnis
   - Dampak strategi harga (Murah/Pas/Mahal), stok habis & kalah reputasi, pelayan otomatis,
     upgrade warung, promo & Jam Laris, 4 skin & preview tanpa Path2D, scene SVG, suara, dan reset onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/juragan-warung.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/juragan-warung.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/juragan-warung.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/juragan-warung.html'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');

/* ---------- 1. Muat logika murni game ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di juragan-warung.js');

const sim = vm.runInNewContext(
  logicPart +
    '\nreturn { W, H, SLOTS, FEVER_COMBO, MAX_STAFF, MAX_KITCHEN, CHAPTERS, PRICE_MODES, MARKETS, campaign, createRound }; })()'
);

const { campaign, createRound, SLOTS, FEVER_COMBO, MAX_STAFF, MAX_KITCHEN } = sim;

/* ---------- 2. Verifikasi 50 Level, 5 Babak, Acara Besar, & Aturan Teks ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 hari/level');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama hari harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal hari harus unik');

// Pastikan tidak ada tanda pisah panjang (em-dash / en-dash) atau teks ISI tersisa
assert(!/[—–]/.test(gameSource), 'js/games/juragan-warung.js tidak boleh memakai tanda pisah panjang');
assert(!/[—–]/.test(skinSource), 'js/skins/juragan-warung.js tidak boleh memakai tanda pisah panjang');
assert(!/[—–]/.test(htmlSource), 'games/juragan-warung.html tidak boleh memakai tanda pisah panjang');
assert(!/\bISI\b/.test(htmlSource), 'games/juragan-warung.html tidak boleh menyisakan placeholder ISI');

for (let i = 0; i < 50; i++) {
  const lv = campaign[i];
  assert.equal(lv.level, i + 1, 'Nomor level harus berurutan 1..50');
  assert.equal(lv.chapter, Math.floor(i / 10) + 1, 'Babak harus 1..5 per 10 hari');
  assert(lv.duration >= 60 && lv.duration <= 110, `Durasi hari ${lv.level} harus 60-110d`);
  assert(lv.target > 0 && lv.startCash > 0);
  if ((i + 1) % 10 === 0) {
    assert.equal(lv.boss, true, `Hari ${lv.level} harus Acara Besar (boss)`);
    assert.equal(lv.market, 'festival', `Hari ${lv.level} harus memakai pasar festival`);
  } else {
    assert.equal(lv.boss, false);
  }
}
assert.equal(campaign[0].menusUnlocked, 1, 'Hari 1 mulai 1 menu');
assert.equal(campaign[1].menusUnlocked, 2, 'Hari 2 membuka menu ke-2');
assert.equal(campaign[4].menusUnlocked, 3, 'Hari 5 membuka menu ke-3');

/* ---------- 3. Uji Pengaruh Harga (Murah / Pas / Mahal) ---------- */
{
  const r = createRound(campaign[3]); // Hari 4 (Hari Gajian)
  r.setPrice('murah');
  const pMurah = r.salePriceOf(0);
  r.setPrice('pas');
  const pPas = r.salePriceOf(0);
  r.setPrice('mahal');
  const pMahal = r.salePriceOf(0);
  assert(pMurah < pPas && pPas < pMahal, 'Harga jual harus Murah < Pas < Mahal');
  assert.equal(r.cyclePrice(-1), true);
  assert.equal(r.priceMode, 'pas');
}

/* ---------- 4. Uji Stok Habis, Pelanggan Batal, & Kalah Reputasi ---------- */
{
  const events = [];
  const r = createRound(campaign[0], (name, data) => events.push({ name, data }));
  r.stock[0] = 0;
  // Jalankan sampai pelanggan datang
  for (let i = 0; i < 120 && !r.slots.some(Boolean); i++) r.update(1 / 30);
  const sIdx = r.slots.findIndex(Boolean);
  assert(sIdx !== -1, 'Pelanggan harus muncul di slot');
  const res = r.serveSlot(sIdx, false);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'stock');
  assert(events.some((e) => e.name === 'outofstock'), 'Event outofstock harus terpicu saat stok habis');

  // Biarkan pelanggan batal berulang sampai reputasi habis
  r.reputation = 6;
  for (let i = 0; i < 900 && !r.done; i++) r.update(1 / 30);
  assert.equal(r.done, true, 'Ronde harus berakhir jika reputasi habis');
  assert.equal(r.result, 'lose');
  assert.equal(r.stars, 0);
}

/* ---------- 5. Uji Pelayan Otomatis, Upgrade Warung, & Promo Jam Laris ---------- */
{
  const events = [];
  const r = createRound(campaign[4], (name, data) => events.push({ name, data }));
  r.cash = 2000;

  // Upgrade Warung menaikkan kapasitas stok, harga jual, dan ukuran borongan (di Lv 2)
  const cap0 = r.maxStock();
  const price0 = r.salePriceOf(0);
  const batch0 = r.batchSize(0);
  assert.equal(r.upgradeKitchen(), true);
  assert.equal(r.upgradeKitchen(), true);
  assert.equal(r.maxStock(), cap0 + 8, 'Upgrade Warung Lv 2 harus menambah kapasitas stok +8');
  assert(r.salePriceOf(0) > price0, 'Upgrade Warung harus menaikkan harga jual');
  assert.equal(r.batchSize(0), batch0 + 1, 'Upgrade Warung Lv 2 harus menambah ukuran borongan +1');

  // Promo memicu Jam Laris & cooldown
  assert.equal(r.triggerPromo(), true);
  assert(r.feverTimer > 0 && r.promoCooldown > 0);
  assert.equal(r.triggerPromo(), false, 'Promo tidak boleh dipicu ulang saat aktif/cooldown');
  assert(events.some((e) => e.name === 'promo' && !e.data.free));

  // Pelayan otomatis melayani tanpa input pemain
  assert.equal(r.upgradeStaff(), true);
  assert.equal(r.upgradeStaff(), true);
  const servedBefore = r.servedCount;
  for (let i = 0; i < 30 * 12; i++) {
    if (r.stock[0] < 3) r.buyStock(0);
    if (r.stock[1] < 3) r.buyStock(1);
    if (r.stock[2] < 3) r.buyStock(2);
    r.update(1 / 30);
  }
  assert(r.servedCount > servedBefore, 'Pelayan harus melayani pelanggan secara otomatis');
  assert(events.some((e) => e.name === 'serve' && e.data.byStaff === true), 'Harus ada layanan oleh staf');
}

/* ---------- 6. Buktikan SEMUA 50/50 Level Bisa Dituntaskan ---------- */
function simulateDay(lv) {
  let endData = null;
  const r = createRound(lv, (name, data) => {
    if (name === 'end') {
      assert(!endData, 'Event end hanya boleh dipanggil sekali');
      endData = data;
    }
  });

  const dt = 1 / 20;
  let step = 0;
  while (!r.done && step < 20 * 140) {
    step++;

    // 1. Layani pelanggan siap
    while (r.bestReadySlot() !== -1) {
      r.serveBest(false);
    }

    // 2. Beli stok jika ada pelanggan butuh atau menipis
    for (let i = 0; i < SLOTS; i++) {
      const c = r.slots[i];
      if (c && r.stock[c.menu] < c.qty) r.buyStock(c.menu);
    }
    if (r.timeLeft > 9) {
      for (let m = 0; m < 3; m++) {
        if (r.menus[m].unlocked && r.stock[m] <= 3) r.buyStock(m);
      }
    }

    // 3. Strategi harga dinamis mengikuti pasar + Jam Laris
    const mk = r.market.id;
    let desired = 'pas';
    if (r.feverTimer > 0) desired = 'mahal';
    else if (mk === 'gajian' || mk === 'turis') desired = 'mahal';
    else if (mk === 'hemat') desired = 'murah';
    else if (mk === 'festival') desired = r.feverTimer > 0 ? 'mahal' : 'pas';
    if (r.priceMode !== desired) r.setPrice(desired);

    // 4. Beli peningkatan strategis saat kas longgar
    const reserve = r.menus[0].unitCost * 4;
    if (r.timeLeft > 16 && r.cash > reserve) {
      if (r.staffLv < 2 && r.cash >= r.staffCost() + reserve) r.upgradeStaff();
      else if (r.kitchenLv < 2 && r.cash >= r.kitchenCost() + reserve) r.upgradeKitchen();
      else if (r.feverTimer <= 0 && r.promoCooldown <= 0 && r.cash >= r.promoCost() + reserve) r.triggerPromo();
      else if (r.kitchenLv < MAX_KITCHEN && r.cash >= r.kitchenCost() + reserve) r.upgradeKitchen();
      else if (r.staffLv < MAX_STAFF && r.cash >= r.staffCost() + reserve) r.upgradeStaff();
    }

    r.update(dt);
  }
  return { r, endData };
}

let wins = 0;
let totalStars = 0;
let minScore = Infinity;
let maxScore = 0;
let feverTriggered = 0;

for (const lv of campaign) {
  const { r, endData } = simulateDay(lv);
  assert(endData, `Hari ${lv.level} (${lv.name}) harus selesai`);
  assert.equal(endData.result, 'win', `Hari ${lv.level} (${lv.name}) harus menang (laba ${endData.laba}/${endData.target}, rep ${endData.reputation}%)`);
  assert(endData.stars >= 1 && endData.stars <= 3, `Bintang hari ${lv.level} harus 1..3`);
  assert(Number.isSafeInteger(endData.score) && endData.score >= 2400, `Skor hari ${lv.level} harus wajar (${endData.score})`);
  wins++;
  totalStars += endData.stars;
  minScore = Math.min(minScore, endData.score);
  maxScore = Math.max(maxScore, endData.score);
  feverTriggered += r.feverCount;
}
assert.equal(wins, 50, `Semua 50/50 hari harus menang (menang ${wins}/50)`);
assert(feverTriggered >= 50, 'Jam Laris harus terpicu di simulasi 50 hari');

/* ---------- 7. Verifikasi 4 Skin, Preview Tanpa Path2D, & Scene SVG ---------- */
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/juragan-warung.js tidak boleh memakai Path2D');

const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'juragan-warung');
assert(gameCfg, 'juragan-warung harus terdaftar di js/config.js');
const expectedSkins = Array.from(gameCfg.skins, (s) => s.id);
assert.deepEqual(expectedSkins, ['dasar', 'perak', 'safir', 'mahkota']);

let registeredSkins = null;
let previewFn = null;
const skinCtx = {
  window: {
    Supis: {
      reducedMotion: false,
      skins: {
        define(gameId, data, preview) {
          assert.equal(gameId, 'juragan-warung');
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
    fillText: noop, strokeText: noop, setLineDash: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textAlign: '', textBaseline: '',
  };
}

for (const id of expectedSkins) {
  for (const rm of [false, true]) {
    skinCtx.window.Supis.reducedMotion = rm;
    const mock = createMockCtx();
    previewFn(mock, 160, 120, id, 1.4);
    assert(mock.ops > 25, `preview() skin ${id} (reducedMotion=${rm}) harus menggambar nyata`);
  }
}

// Uji js/scenes/juragan-warung.js
let sceneDef = null;
vm.runInNewContext(sceneSource, {
  window: {
    Supis: {
      scenes: {
        kit: {
          WIDE: 'x="-120" y="-75" width="440" height="300"',
          STICK: '<g/>',
          at: (pts, draw) => pts.map(([x, y]) => `<g transform="translate(${x} ${y})">${draw}</g>`).join(''),
          buttons: (list) => list.map(([x, c]) => `<circle cx="${x}" fill="${c}"/>`).join(''),
        },
        define(id, def) {
          assert.equal(id, 'juragan-warung');
          sceneDef = def;
        },
      },
    },
  },
});
assert(sceneDef && typeof sceneDef.screen === 'function' && typeof sceneDef.panel === 'string');
const svgBody = sceneDef.screen();
assert(svgBody.includes('<rect') && svgBody.includes('class="mv"'), 'Scene harus mengandung elemen SVG & .mv');

/* ---------- 8. Verifikasi Integrasi UI, Suara, supis:skin, & Reset onStart ---------- */
{
  const definedSounds = {};
  const hud = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  let skinListener = null;
  let currentSkinId = 'dasar';
  const uiCtx = createMockCtx();

  const uiSandbox = {
    document: {
      addEventListener(name, fn) {
        if (name === 'supis:skin') skinListener = fn;
      },
    },
    window: {
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
        sound: {
          define(map) { Object.assign(definedSounds, map); },
          play() {},
        },
        skins: { data: () => registeredSkins[currentSkinId] },
        canvas() { return { canvas: { style: {}, addEventListener() {} }, ctx: uiCtx, toLogical: (e) => e }; },
        mount(def) {
          mountDef = def;
          return {
            level: 1,
            state: 'playing',
            options: {},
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
  for (const cue of ['jw-serve', 'jw-coin', 'jw-stock', 'jw-upgrade', 'jw-promo', 'jw-angry', 'jw-price']) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Suara ${cue} harus terdefinisi`);
  }
  assert(typeof skinListener === 'function', 'Game harus mendengarkan event supis:skin');

  // Uji ganti skin via event supis:skin + render
  for (const sid of expectedSkins) {
    currentSkinId = sid;
    skinListener({ detail: { game: 'juragan-warung', id: sid } });
    loopUpdate(1 / 60);
    loopRender(1.2);
  }

  // Uji onStart reset bersih saat Restart 3x
  for (let k = 0; k < 3; k++) {
    mountDef.onStart({ level: 1, reason: 'restart', options: {} });
    assert.equal(hud.score, 0, 'Skor harus kembali 0 saat onStart');
    loopUpdate(1 / 60);
    loopRender(2.0 + k);
  }
}

console.log(
  `Juragan Warung OK: 50/50 hari tuntas (${totalStars}/150 bintang, skor ${minScore}-${maxScore}, Jam Laris ${feverTriggered}x), strategi harga/stok/staf/promo, 4 skin & preview, scene, & 7 suara terverifikasi.`
);
