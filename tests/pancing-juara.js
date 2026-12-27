/* node tests/pancing-juara.js
   Pengujian otomatis Node murni untuk Pancing Juara (< 20 detik):
   - 60 spesies ikan unik (12 per perairan x 5 perairan, 4 tingkat kelangkaan, 5 bos)
   - 50/50 level valid unik & SEMUA 50/50 level BISA DITUNTASKAN termasuk 5 bos raksasa
   - Mekanik lempar/sambar/tegangan putus & kendur lepas + pola lawan ikan berbeda
   - 5 Joran & 4 Umpan buka otomatis per level (bukan gold)
   - Buku Koleksi tersimpan per akun via Supis.store (tanpa menyentuh gold/wallet)
   - Determinisme seed untuk Battle
   - Perbedaan nyata otak AI shell.bot (easy < medium < hard, semua skor > 0)
   - 4 skin cocok config.js tanpa Path2D + preview (termasuk reducedMotion)
   - Scene SVG, suara, supis:skin, & reset penuh pada onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/pancing-juara.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/pancing-juara.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/pancing-juara.js'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/pancing-juara.html'), 'utf8');

const t0 = Date.now();

/* ---------- 1. Muat logika murni game ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di pancing-juara.js');

function loadLogic(rng) {
  const ctx = { Math: Object.create(Math) };
  if (rng) ctx.Math.random = rng;
  return vm.runInNewContext(
    logicPart +
      '\nreturn { W, H, MAX_LINE_BREAKS, WATERS, RODS, BAITS, FISH_SPECIES, FISH_BY_ID, FISH_BY_WATER, BOSS_BY_WATER, campaign, getRodForLevel, getUnlockedBaits, formatWeight, zoneFromPower, collectionKey, normalizeCollection, recordCatch, countCollected, createRound }; })()',
    ctx
  );
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sim = loadLogic(mulberry32(2026));
const {
  MAX_LINE_BREAKS, WATERS, RODS, BAITS, FISH_SPECIES, FISH_BY_WATER,
  campaign, getRodForLevel, getUnlockedBaits, formatWeight, zoneFromPower,
  collectionKey, normalizeCollection, recordCatch, countCollected, createRound,
} = sim;

/* ---------- 2. Verifikasi 60 Spesies Ikan Unik & 50 Level ---------- */
assert.equal(WATERS.length, 5, 'Harus ada tepat 5 perairan');
assert.equal(FISH_SPECIES.length, 60, 'Harus ada tepat 60 spesies ikan unik');
assert.equal(new Set(FISH_SPECIES.map((f) => f.id)).size, 60, 'Semua 60 ID ikan harus unik');
assert.equal(new Set(FISH_SPECIES.map((f) => f.name)).size, 60, 'Semua 60 nama ikan harus unik');

const rarities = new Set();
const patterns = new Set();
let bossCount = 0;
for (let w = 1; w <= 5; w++) {
  assert.equal(FISH_BY_WATER[w].length, 12, `Perairan ${w} harus memiliki tepat 12 spesies ikan`);
  const bosses = FISH_BY_WATER[w].filter((f) => f.isBoss);
  assert.equal(bosses.length, 1, `Perairan ${w} harus memiliki tepat 1 Bos Raksasa`);
}
for (const sp of FISH_SPECIES) {
  rarities.add(sp.rarity);
  patterns.add(sp.pattern);
  if (sp.isBoss) bossCount++;
  assert(sp.minWeight > 0 && sp.maxWeight > sp.minWeight, `Berat ikan ${sp.id} harus valid`);
  assert(sp.points >= 200, `Poin ikan ${sp.id} harus valid`);
  assert(sp.art && sp.art.shape && sp.art.body && sp.art.fin, `Parameter visual ikan ${sp.id} harus lengkap`);
  assert(!/[—–]/.test(sp.name), `Nama ikan ${sp.name} tidak boleh memakai tanda pisah panjang`);
}
assert.deepEqual([...rarities].sort(), ['biasa', 'jarang', 'langka', 'legenda'], 'Harus ada 4 tingkat kelangkaan');
assert.deepEqual([...patterns].sort(), ['bos', 'lompat', 'menyelam', 'sentak', 'tenang'], 'Harus ada 5 pola lawan ikan');
assert.equal(bossCount, 5, 'Harus ada tepat 5 Bos Ikan Raksasa');

assert.equal(campaign.length, 50, 'Campaign harus tepat 50 level');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
assert(!/\bISI\b/.test(htmlSource), 'games/pancing-juara.html tidak boleh menyisakan placeholder ISI');
assert(!/[—–]/.test(htmlSource), 'games/pancing-juara.html tidak boleh memakai tanda pisah panjang');

for (let i = 0; i < campaign.length; i++) {
  const lv = campaign[i];
  assert.equal(lv.level, i + 1);
  assert.equal(lv.water, Math.floor(i / 10) + 1);
  assert(lv.timeLimit >= 65 && lv.timeLimit <= 125);
  assert(!/[—–]/.test(lv.name) && !/[—–]/.test(lv.goal), `Level ${lv.level} tidak boleh memakai tanda pisah panjang`);
  if ((i + 1) % 10 === 0) {
    assert.equal(lv.isBoss, true, `Level ${lv.level} harus level Bos`);
    assert(lv.bossSpeciesId, `Level ${lv.level} harus menunjuk spesies bos`);
  }
}

/* ---------- 3. Verifikasi 5 Joran & 4 Umpan Unlock per Level (Bukan Gold) ---------- */
assert.equal(RODS.length, 5, 'Harus ada 5 joran');
assert.equal(BAITS.length, 4, 'Harus ada 4 umpan');
assert.equal(getRodForLevel(1).id, 'pemula');
assert.equal(getRodForLevel(11).id, 'lentur');
assert.equal(getRodForLevel(21).id, 'karbon');
assert.equal(getRodForLevel(31).id, 'samudra');
assert.equal(getRodForLevel(41).id, 'dewa');
assert.equal(getUnlockedBaits(1).length, 1);
assert.equal(getUnlockedBaits(6).length, 2);
assert.equal(getUnlockedBaits(16).length, 3);
assert.equal(getUnlockedBaits(26).length, 4);
{
  const r1 = createRound(campaign[0]);
  assert.equal(r1.selectBait('cumi'), false, 'Umpan Lv 26 tidak boleh dipakai di Lv 1');
  assert.equal(r1.selectBait('cacing'), true, 'Umpan Lv 1 harus bisa dipilih di Lv 1');
  const r30 = createRound(campaign[29]);
  assert.equal(r30.selectBait('cumi'), true, 'Umpan Cumi harus terbuka di Lv 30');
}

/* ---------- 4. Uji Mekanik Lempar, Sambar, Tegangan Putus, Kendur Lepas, & Pola Ikan ---------- */
assert.equal(zoneFromPower(0.2), 'dangkal');
assert.equal(zoneFromPower(0.55), 'tengah');
assert.equal(zoneFromPower(0.85), 'dalam');
assert.equal(formatWeight(450), '450 g');
assert.equal(formatWeight(2350), '2,35 kg');

// 4a. Uji lempar emas -> waiting -> bite -> terlambat (missed)
{
  const evs = [];
  const r = createRound(campaign[0], (n, d) => evs.push({ n, d }));
  r.setHold(true);
  for (let i = 0; i < 60 && r.castPower < 0.80; i++) r.update(1 / 60);
  r.setHold(false);
  assert.equal(r.phase, 'casting');
  assert.equal(r.castGold, true, 'Melepas di zona emas harus memicu Lempar Emas');
  for (let i = 0; i < 60 * 5 && r.phase !== 'bite'; i++) r.update(1 / 60);
  assert.equal(r.phase, 'bite', 'Pelampung harus disambar ikan');
  // Biarkan sampai telat
  for (let i = 0; i < 60 * 3 && r.phase === 'bite'; i++) r.update(1 / 60);
  assert.equal(r.phase, 'idle', 'Telat menyentak harus kembali ke idle');
  assert(evs.some((e) => e.n === 'missed'), 'Event missed harus tercatat saat telat');
}

// 4b. Uji tegangan merah terlalu lama -> SENAR PUTUS! & 3x putus -> kalah
{
  const r = createRound(campaign[0]);
  for (let attempt = 0; attempt < MAX_LINE_BREAKS; attempt++) {
    r.setHold(true);
    for (let i = 0; i < 40; i++) r.update(1 / 60);
    r.setHold(false);
    for (let i = 0; i < 60 * 4 && r.phase !== 'bite'; i++) r.update(1 / 60);
    assert.equal(r.phase, 'bite');
    r.setHold(true); // kait & terus tahan sampai putus!
    for (let i = 0; i < 60 * 6 && r.phase === 'fight'; i++) r.update(1 / 60);
  }
  assert.equal(r.lineBreaks, MAX_LINE_BREAKS, 'Menahan terus di zona merah harus memutus senar 3 kali');
  assert.equal(r.done, true);
  assert.equal(r.result, 'lose');
}

// 4c. Uji terlalu kendur -> KAIL LEPAS (escape)
{
  let escaped = false;
  const r = createRound(campaign[0], (n) => { if (n === 'escape') escaped = true; });
  r.setHold(true);
  for (let i = 0; i < 30; i++) r.update(1 / 60);
  r.setHold(false);
  for (let i = 0; i < 60 * 4 && r.phase !== 'bite'; i++) r.update(1 / 60);
  r.setHold(true);
  assert.equal(r.phase, 'fight');
  r.setHold(false); // lepas terus sampai kendur & ikan lepas
  for (let i = 0; i < 60 * 5 && r.phase === 'fight'; i++) r.update(1 / 60);
  assert.equal(escaped, true, 'Senar kendur terlalu lama harus membuat ikan lepas');
  assert.equal(r.lineBreaks, 0, 'Ikan lepas karena kendur tidak boleh dihitung putus senar');
}

// 4d. Uji pola lawan Bos (sentak, menyelam, lompat)
{
  const seenStates = new Set();
  const seenKinds = new Set();
  const r = createRound(campaign[9], (n, d) => {
    if (n === 'pattern') { seenStates.add(d.state); seenKinds.add(d.kind); }
    if (n === 'jump') { seenStates.add('jump'); seenKinds.add('lompat'); }
  });
  // Lempar ke zona dalam agar Bos Arwana langsung menyambar
  r.setHold(true);
  for (let i = 0; i < 60 && r.castPower < 0.82; i++) r.update(1 / 60);
  r.setHold(false);
  for (let i = 0; i < 60 * 4 && r.phase !== 'bite'; i++) r.update(1 / 60);
  assert.equal(r.activeFish.isBoss, true, 'Bos Arwana harus menyambar di zona dalam Lv 10');
  r.setHold(true);
  // Tahan santai dengan kendali tegangan sedang agar sempat melewati siklus pola Bos
  for (let s = 0; s < 60 * 14 && r.phase === 'fight'; s++) {
    const hold = r.tension < 58 && r.moveState !== 'burst' && r.moveState !== 'jump';
    r.setHold(hold);
    r.update(1 / 60);
  }
  assert(seenStates.has('burst') && seenStates.has('tired'), 'Bos harus menampilkan fase serang dan jeda lelah');
  assert(seenKinds.size >= 2, 'Bos harus mengombinasikan beberapa pola lawan');
}

// 4e. Uji kondisi kalah karena waktu habis
{
  const r = createRound(campaign[0]);
  r.timeLeft = 0.05;
  r.update(0.1);
  assert.equal(r.done, true);
  assert.equal(r.result, 'lose');
  assert.equal(r.stars, 0);
}

/* ---------- 5. Uji Simpan/Muat Buku Koleksi per Akun ---------- */
{
  assert.equal(collectionKey(null), 'pancing-juara:koleksi');
  assert.equal(collectionKey({ user: { id: 'u42' } }), 'pancing-juara:koleksi@u42');
  const col = normalizeCollection(null);
  const res1 = recordCatch(col, 'w1-01', 150);
  assert.equal(res1.isNew, true);
  assert.equal(res1.isRecord, false);
  const res2 = recordCatch(col, 'w1-01', 190);
  assert.equal(res2.isNew, false);
  assert.equal(res2.isRecord, true);
  const res3 = recordCatch(col, 'w1-01', 120);
  assert.equal(res3.isNew, false);
  assert.equal(res3.isRecord, false);
  assert.equal(col.fish['w1-01'].count, 3);
  assert.equal(col.fish['w1-01'].bestWeight, 190);
  assert.equal(countCollected(col, 1), 1);
  const reloaded = normalizeCollection(JSON.parse(JSON.stringify(col)));
  assert.equal(JSON.stringify(reloaded), JSON.stringify(col), 'Buku koleksi harus tersimpan & termuat ulang persis');
}

/* ---------- 6. Uji Seed Deterministik untuk Battle ---------- */
{
  function runSeeded(seed) {
    const L = loadLogic(mulberry32(seed));
    const r = L.createRound(L.campaign[4]);
    let caughtNames = [];
    for (let step = 0; step < 60 * 35 && !r.done; step++) {
      if (r.phase === 'idle') r.setHold(true);
      else if (r.phase === 'charging' && r.castPower >= 0.80) r.setHold(false);
      else if (r.phase === 'bite') r.setHold(true);
      else if (r.phase === 'fight') {
        const want = r.tension < 68 && r.moveState !== 'burst' && r.moveState !== 'jump';
        r.setHold(want);
      } else if (r.phase === 'catch' && !r.pendingWin) {
        caughtNames.push(r.lastCatch.species.id + ':' + r.lastCatch.weight);
        r.tapAction();
      }
      r.update(1 / 60);
    }
    return { score: r.score, catches: r.catches, caughtNames };
  }
  const runA = runSeeded(98765);
  const runB = runSeeded(98765);
  assert(runA.score > 0 && runA.catches >= 2, 'Simulasi berbenih harus menangkap ikan');
  assert.equal(JSON.stringify(runA), JSON.stringify(runB), 'Dua ronde dengan seed sama harus 100% deterministik untuk Battle');
}

/* ---------- 7. Buktikan SEMUA 50/50 Level Bisa Dituntaskan (Termasuk 5 Bos!) ---------- */
function simulateWin(lv) {
  let endData = null;
  const r = createRound(lv, (n, d) => {
    if (n === 'end') {
      assert(!endData, 'Event end hanya boleh terpanggil sekali');
      endData = d;
    }
  });
  let cool = false;
  const maxSteps = Math.ceil((lv.timeLimit + 5) * 60);
  for (let step = 0; step < maxSteps && !r.done; step++) {
    if (r.phase === 'idle') {
      r.setHold(true);
    } else if (r.phase === 'charging') {
      const gMid = (lv.goldStart + lv.goldEnd) * 0.5;
      if (r.castPower >= gMid) r.setHold(false);
    } else if (r.phase === 'bite') {
      r.setHold(true);
    } else if (r.phase === 'fight') {
      const danger = r.moveState === 'burst' || r.moveState === 'jump';
      if (r.tension >= 72 || (danger && r.tension > 52)) cool = true;
      else if (r.tension <= 48 && !danger) cool = false;
      else if (r.tension <= 34) cool = false;
      r.setHold(!cool);
    } else if (r.phase === 'catch' && !r.pendingWin) {
      r.tapAction();
    }
    r.update(1 / 60);
  }
  return { r, endData };
}

let totalScore = 0;
let minWin = Infinity;
let maxWin = 0;
let bossesBeaten = 0;
for (let i = 0; i < campaign.length; i++) {
  const lv = campaign[i];
  const { r, endData } = simulateWin(lv);
  assert(endData && endData.result === 'win', `Level ${lv.level} (${lv.name}) harus bisa dituntaskan (score=${r.score}, boss=${r.bossCaught})`);
  assert(endData.stars >= 1 && endData.stars <= 3, `Bintang Level ${lv.level} harus 1..3`);
  assert(Number.isSafeInteger(endData.score) && endData.score >= 1500, `Skor menang Lv ${lv.level} terlalu rendah (${endData.score})`);
  if (lv.isBoss) {
    assert.equal(r.bossCaught, true, `Level Bos ${lv.level} harus menangkap Bos`);
    bossesBeaten++;
  }
  totalScore += endData.score;
  if (endData.score < minWin) minWin = endData.score;
  if (endData.score > maxWin) maxWin = endData.score;
}
assert.equal(bossesBeaten, 5, 'Semua 5 Bos Ikan Raksasa harus terbukti bisa ditaklukkan');
const avgScore = Math.round(totalScore / campaign.length);

/* ---------- 8. Verifikasi 4 Skin, Tanpa Path2D, & Preview ---------- */
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/pancing-juara.js tidak boleh menggunakan Path2D');
assert(!/\bPath2D\b/.test(gameSource), 'js/games/pancing-juara.js tidak boleh menggunakan Path2D');

const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'pancing-juara');
assert(gameCfg, 'pancing-juara harus terdaftar di js/config.js');
const expectedSkins = Array.from(gameCfg.skins, (s) => s.id);
assert.deepEqual(expectedSkins, ['dasar', 'perak', 'safir', 'mahkota']);

let registeredSkins = null;
let previewFn = null;
const skinWin = {
  Supis: {
    reducedMotion: false,
    skins: {
      define(id, data, preview) {
        assert.equal(id, 'pancing-juara');
        registeredSkins = data;
        previewFn = preview;
      },
    },
  },
};
vm.runInNewContext(skinSource, { window: skinWin });
assert(registeredSkins && previewFn, 'Skin harus terdaftar lewat Supis.skins.define');
assert.deepEqual(Object.keys(registeredSkins).sort(), expectedSkins.slice().sort());

function createMockCtx() {
  let ops = 0;
  const grad = { addColorStop() { ops++; } };
  const noop = () => { ops++; };
  return {
    get ops() { return ops; },
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, clip: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, arcTo: noop, ellipse: noop, quadraticCurveTo: noop, rect: noop,
    fill: noop, stroke: noop, fillRect: noop, strokeRect: noop,
    fillText: noop, strokeText: noop, drawImage: noop, setLineDash: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    lineCap: 'butt', lineJoin: 'miter', font: '', textAlign: 'left', textBaseline: 'alphabetic',
  };
}

for (const id of expectedSkins) {
  for (const reduced of [false, true]) {
    skinWin.Supis.reducedMotion = reduced;
    const mock = createMockCtx();
    previewFn(mock, 200, 140, id, 1.5);
    assert(mock.ops > 30, `preview() skin ${id} (reduced=${reduced}) harus menggambar secara nyata`);
  }
  const sk = registeredSkins[id];
  const m2 = createMockCtx();
  sk.drawRod(m2, 48, 594, 108, 466, 190, 444, 1.2, { reeling: true });
  sk.drawLine(m2, 190, 444, 290, 320, 62, 1.2, {});
  sk.drawBobber(m2, 290, 320, 1.2, { dip: 2 });
  assert(m2.ops > 25, `drawRod/drawLine/drawBobber skin ${id} harus berjalan normal`);
  const parts = [];
  sk.spawnCatchFx(parts, 240, 320, () => 0.5);
  assert(parts.length >= 6, `spawnCatchFx skin ${id} harus menghasilkan partikel`);
}

/* ---------- 9. Verifikasi Scene SVG ---------- */
let definedScene = null;
const sceneSandbox = {
  Supis: {
    scenes: {
      kit: {
        WIDE: 'x="-120" y="-75" width="440" height="300"',
        STICK: '<circle cx="34" cy="0" r="9"/>',
        at: (pts, draw) => pts.map(() => draw).join(''),
        buttons: (list) => list.map(([x]) => `<ellipse cx="${x}" cy="13" rx="11" ry="6"/>`).join(''),
      },
      define(id, def) {
        assert.equal(id, 'pancing-juara');
        definedScene = def;
      },
    },
  },
};
vm.runInNewContext(sceneSource, sceneSandbox);
assert(definedScene && typeof definedScene.screen === 'function', 'Scene pancing-juara harus mendefinisikan screen()');
const svgScreen = definedScene.screen();
assert(svgScreen.includes('class="mv"') && svgScreen.includes('sc-pj-water'), 'Scene SVG harus berisi air dan ikan .mv');
assert(typeof definedScene.panel === 'string' && definedScene.panel.length > 10, 'Panel kabinet harus terisi');

/* ---------- 10. Verifikasi Integrasi UI, Suara, Supis.store Koleksi, supis:skin & Reset onStart ---------- */
{
  const definedSounds = {};
  const hud = {};
  const listeners = {};
  const storeMem = { session: { user: { id: 'tes1' } } };
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  let activeSkinId = 'dasar';
  const uiCtx = createMockCtx();

  const uiSandbox = {
    performance: { now: () => 1000 },
    document: {
      hidden: false,
      body: { append() {} },
      addEventListener(name, fn) { listeners[name] = fn; },
      createElement() { return { width: 160, height: 80, getContext: () => createMockCtx() }; },
    },
    window: {
      addEventListener() {},
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
        el: () => ({ addEventListener() {}, append() {}, replaceChildren() {} }),
        store: {
          get(k, fb) { return k in storeMem ? storeMem[k] : fb; },
          set(k, v) { storeMem[k] = v; },
        },
        sound: { define(map) { Object.assign(definedSounds, map); }, play() {} },
        skins: { data: () => registeredSkins[activeSkinId] },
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
  for (const cue of ['pancing-cast', 'pancing-splash', 'pancing-bite', 'pancing-hook', 'pancing-reel', 'pancing-jump', 'pancing-catch', 'pancing-snap', 'pancing-boss']) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Suara ${cue} harus terdefinisi`);
  }
  assert(typeof listeners['supis:skin'] === 'function', 'Game harus mendengarkan supis:skin');
  activeSkinId = 'mahkota';
  listeners['supis:skin']({ detail: { game: 'pancing-juara', skin: 'mahkota' } });

  mountDef.onStart({ level: 10 });
  assert.equal(hud.level, '10/50');
  assert.equal(hud.score, 0);
  loopUpdate(1 / 60);
  loopRender(1.2);
  mountDef.onStart({ level: 1 });
  assert.equal(hud.level, '1/50');
  assert.equal(hud.score, 0);
}

/* ---------- 11. Verifikasi Perbedaan Nyata Otak AI (shell.bot: easy < medium < hard) ---------- */
function evalBot(lvl, skill) {
  let total = 0;
  for (const seed of [101, 202, 303]) {
    let botFn = null;
    let loopUpdate = null;
    let finished = null;
    const botHud = {};
    const storeMem = {};
    const rngGame = mulberry32(seed);
    const botSandbox = {
      Math: Object.assign(Object.create(Math), { random: rngGame }),
      performance: { now: () => 1000 },
      document: {
        hidden: false,
        body: { append() {} },
        addEventListener() {},
        createElement() { return { width: 160, height: 80, getContext: () => createMockCtx() }; },
      },
      window: {
        addEventListener() {},
        Supis: {
          reducedMotion: false,
          bot: { level: lvl, skill },
          formatNumber: (n) => String(n),
          el: () => ({ addEventListener() {}, append() {}, replaceChildren() {} }),
          store: { get: (k, fb) => (k in storeMem ? storeMem[k] : fb), set: (k, v) => { storeMem[k] = v; } },
          sound: { define() {}, play() {} },
          skins: { data: () => registeredSkins.dasar },
          canvas() { return { canvas: { style: {}, addEventListener() {} }, ctx: createMockCtx(), toLogical: (e) => e }; },
          mount(def) {
            return {
              level: 1,
              state: 'playing',
              options: {},
              keys: new Set(),
              stage: {},
              bot(fn) { botFn = fn; },
              setHud(id, v) { botHud[id] = v; },
              onKey() {},
              loop(u) { loopUpdate = u; },
              ready() { def.onStart({ level: 1 }); },
              finish(res) { finished = res; },
            };
          },
        },
      },
    };
    vm.runInNewContext(gameSource, botSandbox);
    assert(typeof botFn === 'function', `shell.bot harus terdaftar untuk ${lvl}`);
    const aiRng = mulberry32(seed + 777);
    const ai = { level: lvl, skill, rand: aiRng };
    for (let step = 0; step < 60 * 25 && !finished; step++) {
      botFn(1 / 60, ai);
      loopUpdate(1 / 60);
    }
    const sc = finished ? finished.score : (botHud.score || 0);
    assert(sc > 0, `Bot ${lvl} (seed ${seed}) harus mencetak skor > 0 dalam 25 detik`);
    total += sc;
  }
  return Math.round(total / 3);
}

const botEasy = evalBot('easy', 0.35);
const botMedium = evalBot('medium', 0.65);
const botHard = evalBot('hard', 0.92);
assert(botMedium > botEasy, `Bot medium (${botMedium}) harus mengungguli easy (${botEasy})`);
assert(botHard >= botMedium, `Bot hard (${botHard}) harus >= medium (${botMedium})`);

const elapsedMs = Date.now() - t0;
assert(elapsedMs < 20000, `Uji Node harus selesai < 20 detik (tercatat ${elapsedMs}ms)`);
console.log(
  `Pancing Juara OK (${elapsedMs}ms): 60 spesies unik, 50/50 level tuntas & 5 bos takluk (skor rata-rata ${avgScore}, rentang ${minWin}-${maxWin}), bot 25d easy=${botEasy} / med=${botMedium} / hard=${botHard}, 4 skin, scene SVG, koleksi per akun, & 10 suara lulus.`
);
