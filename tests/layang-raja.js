/* node tests/layang-raja.js
   Pengujian otomatis Node murni untuk Layang Raja (< 20 detik):
   - 50/50 level valid unik dalam 5 babak, Bos di Lv 10/20/30/40/50 (2-3 lapis)
   - Fisika Tarik (tegang), Ulur (kendor + angin), angin dinamis, updraft & badai
   - Interseksi benang kurva Bezier, adu gesek gelasan, putus & Rebut layangan putus, Betot Kilat
   - Kondisi kalah (benang putus 3x & waktu habis)
   - Pembuktian 50/50 level BISA DIMENANGKAN oleh simulasi agen dengan kontrol standar
   - 4 skin cocok config.js tanpa Path2D + preview (termasuk reducedMotion)
   - Scene SVG, suara, supis:skin, dan reset penuh pada onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/layang-raja.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/layang-raja.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/layang-raja.js'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/layang-raja.html'), 'utf8');


/* ---------- 1. Muat logika murni game ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di layang-raja.js');

// Acak tetap, supaya hasil uji selalu sama
const acakTetap = 'Math.random = (() => { let benih = 2026; return () => { benih = (Math.imul(benih, 1664525) + 1013904223) >>> 0; return benih / 4294967296; }; })();\n';
const sim = vm.runInNewContext(
  acakTetap + logicPart +
    '\nreturn { W, H, SKY_LEFT, SKY_RIGHT, SKY_TOP, SKY_BOTTOM, PLAYER_ANCHOR_X, PLAYER_ANCHOR_Y, MAX_LIVES, REBUT_RADIUS, campaign, createRound, computeStringControl, sampleBezierPoints, findStringCrossing }; })()'
);

const {
  W, SKY_LEFT, SKY_RIGHT, SKY_TOP, SKY_BOTTOM,
  MAX_LIVES, campaign, createRound, computeStringControl, sampleBezierPoints, findStringCrossing,
} = sim;

/* ---------- 2. Verifikasi 50 Level, 5 Babak, Bos, & Teks Bersih ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 level');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
assert(!/\bISI\b/.test(htmlSource), 'games/layang-raja.html tidak boleh menyisakan placeholder ISI');

for (let i = 0; i < campaign.length; i++) {
  const lv = campaign[i];
  assert.equal(lv.level, i + 1, 'Nomor level harus urut 1..50');
  assert.equal(lv.chapter, Math.floor(i / 10) + 1, 'Babak harus 1..5');
  assert(lv.waves.length >= 2, `Level ${lv.level} minimal punya 2 lawan`);
  assert(lv.timeLimit >= 70, `Level ${lv.level} waktu harus cukup`);
  assert(!/[—–]/.test(lv.name) && !/[—–]/.test(lv.goal), `Level ${lv.level} tidak boleh memakai tanda pisah panjang`);
}

for (const bossLv of [10, 20, 30, 40, 50]) {
  const lv = campaign[bossLv - 1];
  assert.equal(lv.isBoss, true, `Level ${bossLv} harus ditandai isBoss`);
  const bossWave = lv.waves.find((w) => w.kind === 'bos');
  assert(bossWave, `Level ${bossLv} harus punya lawan Bos`);
  assert(bossWave.layers >= 2 && bossWave.layers <= 3, `Bos Lv ${bossLv} harus punya 2-3 lapis benang`);
}
assert(campaign.slice(20, 30).every((lv) => lv.updrafts.length >= 1), 'Babak 3 harus memiliki pusaran udara (updraft)');
assert(campaign.slice(30, 40).every((lv) => lv.storms.length >= 1), 'Babak 4 harus memiliki awan petir ringan');

/* ---------- 3. Uji Fisika Tarik, Ulur, Benang Catenary & Angin Dinamis ---------- */
{
  const r = createRound(campaign[0]);
  const startY = r.player.y;
  // Ulur 0.8 detik: tautness turun (melengkung dalam) dan layangan terangkat/terbawa angin
  r.setControl({ hasTarget: false, dirX: 0, dirY: 0, pull: false });
  for (let i = 0; i < 48; i++) r.update(1 / 60);
  const ulurTaut = r.player.tautness;
  const ulurCtrl = computeStringControl(r.player.anchorX, r.player.anchorY, r.player.x, r.player.y, ulurTaut, r.wind.x);
  assert(ulurTaut < 0.25, 'Saat Ulur, tautness benang harus kendor (< 0.25)');
  assert(r.player.y < startY, 'Saat Ulur, layangan harus terangkat naik');

  // Tarik 0.8 detik ke arah kanan-atas: tautness tinggi & ketegangan naik
  r.setControl({ hasTarget: true, targetX: 380, targetY: 220, pull: true });
  for (let i = 0; i < 48; i++) r.update(1 / 60);
  const tarikTaut = r.player.tautness;
  const tarikCtrl = computeStringControl(r.player.anchorX, r.player.anchorY, r.player.x, r.player.y, tarikTaut, r.wind.x);
  assert(tarikTaut > 0.85, 'Saat Tarik, tautness benang harus tegang (> 0.85)');
  assert(ulurCtrl.cy - (r.player.anchorY + r.player.y) * 0.5 > tarikCtrl.cy - (r.player.anchorY + r.player.y) * 0.5,
    'Lengkungan (sag) benang saat Ulur harus lebih dalam daripada saat Tarik');
  assert(r.player.tension > 2, 'Tarik terus-menerus harus menaikkan tegangan benang');

  // Ulur lagi -> tegangan cepat turun
  const peakTension = r.player.tension;
  r.setControl({ pull: false });
  for (let i = 0; i < 30; i++) r.update(1 / 60);
  assert(r.player.tension < peakTension, 'Ulur harus mendinginkan tegangan benang');

  // Angin berubah setelah timer habis
  let windChanged = false;
  const rw = createRound(campaign[10], (ev) => { if (ev === 'wind') windChanged = true; });
  for (let i = 0; i < 60 * 8 && !windChanged; i++) rw.update(1 / 60);
  assert.equal(windChanged, true, 'Angin harus berubah secara dinamis');
}

/* ---------- 4. Uji Interseksi Benang, Gesekan, Putus, Rebut & Betot Kilat ---------- */
{
  const ptsA = sampleBezierPoints(240, 600, 170, 420, 110, 220, 6);
  const ptsB = sampleBezierPoints(110, 600, 180, 420, 260, 220, 6);
  const cross = findStringCrossing(ptsA, ptsB);
  assert(cross && cross.x > 120 && cross.x < 250 && cross.y > 220 && cross.y < 590, 'Dua benang melengkung bersilangan harus terdeteksi akurat');

  const events = [];
  const r = createRound(campaign[0], (name, data) => events.push({ name, data }));
  const foe0 = r.enemies[0];
  // Posisikan pemain menyilang benang foe0 dan tarik kencang
  const side = foe0.anchorX < r.player.anchorX ? -1 : 1;
  r.player.x = Math.max(SKY_LEFT + 10, Math.min(SKY_RIGHT - 10, foe0.x + side * 70));
  r.player.y = foe0.y - 16;
  r.charge = 100;
  assert.equal(r.triggerBurst(), true, 'Betot Kilat harus bisa diaktifkan saat charge 100%');
  assert(r.burstTimer > 2, 'burstTimer harus aktif setelah Betot Kilat');

  for (let s = 0; s < 60 * 5 && r.cutCount === 0; s++) {
    const e = r.enemies[0];
    if (!e) break;
    const dir = e.anchorX < r.player.anchorX ? -1 : 1;
    r.setControl({
      hasTarget: true,
      targetX: Math.max(SKY_LEFT + 10, Math.min(SKY_RIGHT - 10, e.x + dir * 75)),
      targetY: Math.max(SKY_TOP + 10, e.y - 20),
      pull: true,
    });
    r.update(1 / 60);
  }
  assert(events.some((e) => e.name === 'clash'), 'Event clash (gesekan benang) harus terpanggil');
  assert(r.cutCount >= 1, 'Lawan pertama harus berhasil diputus');
  assert(r.drifting.length >= 1, 'Lawan yang putus harus berubah menjadi Layangan Putus yang melayang');

  // Kejar dan REBUT layangan putus!
  const beforeRebutScore = r.score;
  for (let s = 0; s < 60 * 5 && r.rebutCount === 0 && r.drifting.length > 0; s++) {
    const d = r.drifting[0];
    r.setControl({ hasTarget: true, targetX: d.x, targetY: d.y, pull: true });
    r.update(1 / 60);
  }
  assert.equal(r.rebutCount, 1, 'Pemain harus bisa merebut layangan putus');
  assert(r.score >= beforeRebutScore + 165, 'Rebut layangan putus harus memberi bonus skor besar');
}

/* ---------- 5. Uji Kondisi Kalah (3x Putus Benang & Waktu Habis) ---------- */
{
  let endSnap = null;
  const r1 = createRound(campaign[0], (n, d) => { if (n === 'end') endSnap = d; });
  r1.setControl({ pull: true });
  for (let k = 0; k < MAX_LIVES; k++) {
    r1.player.invuln = 0;
    r1.player.tension = 100;
    r1.update(1 / 60);
  }
  assert.equal(r1.done, true);
  assert.equal(r1.result, 'lose');
  assert.equal(r1.stars, 0);
  assert(endSnap && endSnap.result === 'lose', 'Kalah akibat 3x benang putus harus memicu event end');

  let endTime = null;
  const r2 = createRound(campaign[0], (n, d) => { if (n === 'end') endTime = d; });
  r2.timeLeft = 0.05;
  r2.update(0.1);
  assert.equal(r2.done, true);
  assert.equal(r2.result, 'lose');
  assert.equal(r2.stars, 0);
  assert(endTime && endTime.result === 'lose', 'Kalah akibat waktu habis harus memicu event end');

  // Waktu habis saat menunggu layangan putus jatuh tetap menang, karena semua lawan sudah putus
  const r3 = createRound(campaign[0]);
  r3.nextWaveIdx = campaign[0].waves.length;
  r3.enemies.length = 0;
  r3.drifting.push({ x: 60, y: 90, vx: 0, vy: 0, angle: 0, spin: 0, scale: 1, life: 9, bonus: 0, palette: {} });
  r3.timeLeft = 0.05;
  r3.update(0.1);
  assert.equal(r3.result, 'win', 'Semua lawan sudah putus, waktu habis tidak boleh jadi kalah');
}

/* ---------- 5b. Level tidak boleh menang sendiri tanpa kendali ---------- */
for (const lv of [10, 21, 50]) {
  for (const pull of [false, true]) {
    let menang = 0;
    for (let n = 0; n < (pull ? 3 : 1); n++) {
      const r = createRound(campaign[lv - 1]);
      while (!r.done) {
        r.setControl({ hasTarget: false, dirX: 0, dirY: 0, pull });
        r.update(1 / 60);
      }
      if (r.result === 'win') menang++;
      if (!pull) assert.equal(r.score, 0, 'Diam saja tidak boleh menghasilkan skor');
    }
    assert(menang <= (pull ? 1 : 0), 'Level ' + lv + ' menang sendiri ' + menang + ' kali ' + (pull ? 'dengan menahan Tarik' : 'saat ditinggal'));
  }
}

/* ---------- 6. Buktikan 50/50 Level Bisa Dimenangkan Agen Simulasi ---------- */
function simulateWin(lv) {
  let endData = null;
  const r = createRound(lv, (n, d) => {
    if (n === 'end') {
      assert(!endData, 'Event end hanya boleh terpanggil sekali');
      endData = d;
    }
  });
  let cool = false;
  let steps = 0;
  const maxSteps = Math.ceil((lv.timeLimit + 4) * 60);

  while (!r.done && steps < maxSteps) {
    steps++;
    const p = r.player;
    if (p.tension >= 64) cool = true;
    if (p.tension <= 22) cool = false;

    let tx = W / 2;
    let ty = 220;
    let pull = !cool;

    if (r.drifting.length > 0) {
      const d = r.drifting[0];
      tx = d.x;
      ty = d.y;
      pull = !cool;
    } else if (r.enemies.length > 0) {
      let target = r.enemies[0];
      for (let i = 1; i < r.enemies.length; i++) {
        if (r.enemies[i].hp < target.hp) target = r.enemies[i];
      }
      const crossDir = target.anchorX < p.anchorX ? -1 : 1;
      tx = Math.max(SKY_LEFT + 12, Math.min(SKY_RIGHT - 12, target.x + crossDir * 86));
      ty = Math.max(SKY_TOP + 12, Math.min(SKY_BOTTOM - 32, target.y - 26));
      if (cool) {
        pull = false;
        ty = 140;
      }
    }

    r.setControl({
      hasTarget: true,
      targetX: tx,
      targetY: ty,
      pull,
      triggerBurst: r.charge >= 100 && r.enemies.length > 0,
    });
    r.update(1 / 60);
  }
  return { r, endData };
}

let totalScore = 0;
let totalRebut = 0;
let minWinScore = Infinity;
let maxWinScore = 0;
for (let i = 0; i < campaign.length; i++) {
  const lv = campaign[i];
  const { r, endData } = simulateWin(lv);
  assert(endData && endData.result === 'win', `Level ${lv.level} (${lv.name}) harus bisa dimenangkan agen`);
  assert(endData.stars >= 1 && endData.stars <= 3, `Bintang Level ${lv.level} harus 1..3`);
  assert(Number.isSafeInteger(endData.score) && endData.score >= 1200, `Skor menang Level ${lv.level} terlalu rendah (${endData.score})`);
  totalScore += endData.score;
  totalRebut += r.rebutCount;
  if (endData.score < minWinScore) minWinScore = endData.score;
  if (endData.score > maxWinScore) maxWinScore = endData.score;
}
const avgScore = Math.round(totalScore / campaign.length);
assert(totalRebut >= 25, `Agen harus aktif merebut layangan putus di 50 level (tercatat ${totalRebut})`);

/* ---------- 7. Verifikasi 4 Skin, Tanpa Path2D, & Preview ---------- */
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/layang-raja.js tidak boleh menggunakan Path2D');

const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'layang-raja');
assert(gameCfg, 'layang-raja harus terdaftar di js/config.js');
const expectedSkins = Array.from(gameCfg.skins, (s) => s.id);
assert.deepEqual(expectedSkins, ['dasar', 'perak', 'safir', 'mahkota']);

let registeredSkins = null;
let previewFn = null;
const skinWin = {
  Supis: {
    reducedMotion: false,
    skins: {
      define(id, data, preview) {
        assert.equal(id, 'layang-raja');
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
    arc: noop, ellipse: noop, quadraticCurveTo: noop, rect: noop,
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
    previewFn(mock, 200, 140, id, 1.4);
    assert(mock.ops > 25, `preview() skin ${id} (reduced=${reduced}) harus menggambar secara nyata`);
  }
  const sk = registeredSkins[id];
  const m2 = createMockCtx();
  sk.drawKite(m2, 240, 260, -1.2, 1.0, 2.0, { pulling: true, burst: true });
  sk.drawStringFx(m2, 240, 606, 250, 440, 240, 260, 2.0, { pulling: true, tension: 35, burst: false });
  assert(m2.ops > 20, `drawKite & drawStringFx skin ${id} harus berjalan normal`);
  const parts = [];
  sk.spawnCutFx(parts, 200, 200, () => 0.5);
  assert(parts.length >= 6, `spawnCutFx skin ${id} harus menghasilkan partikel`);
}

/* ---------- 8. Verifikasi Scene SVG ---------- */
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
        assert.equal(id, 'layang-raja');
        definedScene = def;
      },
    },
  },
};
vm.runInNewContext(sceneSource, sceneSandbox);
assert(definedScene && typeof definedScene.screen === 'function', 'Scene layang-raja harus mendefinisikan fungsi screen()');
const svgScreen = definedScene.screen();
assert(svgScreen.includes('<polygon') && svgScreen.includes('class="mv"'), 'Scene SVG harus berisi layangan dan grup .mv');
assert(typeof definedScene.panel === 'string' && definedScene.panel.length > 10, 'Panel SVG kabinet harus terisi');

/* ---------- 9. Verifikasi Integrasi UI, Suara, supis:skin & Reset onStart ---------- */
{
  const definedSounds = {};
  const hud = {};
  const listeners = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  let activeSkinId = 'dasar';
  const uiCtx = createMockCtx();
  const mockCanvas = { style: {}, addEventListener() {} };

  const uiSandbox = {
    performance: { now: () => 1000 },
    document: {
      addEventListener(name, fn) { listeners[name] = fn; },
      createElement() { return { width: 480, height: 680, getContext: () => createMockCtx() }; },
    },
    window: {
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
        sound: {
          define(map) { Object.assign(definedSounds, map); },
          play() {},
        },
        skins: { data: () => registeredSkins[activeSkinId] },
        canvas() { return { canvas: mockCanvas, ctx: uiCtx, toLogical: (e) => e }; },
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
  for (const cue of ['layang-pull', 'layang-gesek', 'layang-putus', 'layang-rebut', 'layang-burst', 'layang-snap', 'layang-boss']) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Suara ${cue} harus terdefinisi`);
  }

  // Uji supis:skin event membaca ulang skin aktif
  assert(typeof listeners['supis:skin'] === 'function', 'Game harus mendengarkan event supis:skin');
  activeSkinId = 'mahkota';
  listeners['supis:skin']({ detail: { game: 'layang-raja', skin: 'mahkota' } });

  // Uji onStart mereset semua state (skor 0, target 0/N, level sesuai)
  mountDef.onStart({ level: 10, options: {} });
  assert.equal(hud.level, '10/50');
  assert.equal(hud.score, 0);
  assert.equal(hud.target, '0/2');
  loopUpdate(1 / 60);
  loopRender(1.2);
  mountDef.onStart({ level: 1, options: {} });
  assert.equal(hud.level, '1/50');
  assert.equal(hud.score, 0);
  assert.equal(hud.target, '0/2');
}

/* ---------- 9b. Dua jari di langit: kendali kembali ke jari yang masih menahan ---------- */
{
  const awal = gameSource.indexOf("  canvas.addEventListener('pointerdown'"), akhir = gameSource.indexOf("  canvas.addEventListener('pointerup'", awal);
  assert(awal > 0 && akhir > awal);
  const sentuh = {};
  const kanvas = { addEventListener(nama, fn) { sentuh[nama] = fn; } };
  const baca = new Function('canvas', 'shell', 'round', 'view', 'hitRect', 'clamp',
    'const BTN_BURST = 0, BTN_TARIK = 0, BTN_ULUR = 0, SKY_LEFT = 0, SKY_RIGHT = 480, SKY_TOP = 0, SKY_BOTTOM = 600, skyPointers = new Map();' +
    'let skyPointerId = null, skyPointerX = 0, skyPointerY = 0, btnPullPointerId = null, btnUlurPointerId = null;' +
    gameSource.slice(awal, akhir) + 'canvas.lepas = releasePointer; return () => [skyPointerId, skyPointerX];'
  )(kanvas, { state: 'playing' }, {}, { toLogical: (e) => ({ x: e.x, y: e.y }) }, () => false, (v, lo, hi) => Math.max(lo, Math.min(hi, v)));
  const jari = (id, x) => ({ pointerId: id, x, y: 200, pointerType: 'touch', preventDefault() {} });
  sentuh.pointerdown(jari(1, 90));
  sentuh.pointerdown(jari(2, 380));
  assert.deepEqual(baca(), [2, 380]);
  sentuh.pointermove(jari(1, 110));
  assert.deepEqual(baca(), [2, 380]);
  kanvas.lepas(jari(2, 380));
  assert.deepEqual(baca(), [1, 110], 'Jari pertama harus kembali mengendalikan');
  kanvas.lepas(jari(1, 110));
  assert.equal(baca()[0], null);
}

/* ---------- 10. Verifikasi Otak AI (shell.bot) pada easy / medium / hard ---------- */
for (const [lvl, skill] of [['easy', 0.35], ['medium', 0.65], ['hard', 0.92]]) {
  let botFn = null;
  let loopUpdate = null;
  let finished = null;
  const botHud = {};
  const botSandbox = {
    performance: { now: () => 1000 },
    document: {
      addEventListener() {},
      createElement() { return { width: 480, height: 680, getContext: () => createMockCtx() }; },
    },
    window: {
      Supis: {
        reducedMotion: false,
        bot: { level: lvl, skill },
        formatNumber: (n) => String(n),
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
            ready() { def.onStart({ level: 1, options: {} }); },
            finish(res) { finished = res; },
          };
        },
      },
    },
  };
  vm.runInNewContext(gameSource, botSandbox);
  assert(typeof botFn === 'function', `shell.bot harus terdaftar untuk tingkat ${lvl}`);
  let seed = lvl === 'easy' ? 11 : lvl === 'medium' ? 22 : 33;
  const ai = {
    level: lvl,
    skill,
    rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; },
  };
  for (let step = 0; step < 60 * 35 && !finished; step++) {
    botFn(1 / 60, ai);
    loopUpdate(1 / 60);
  }
  assert(botHud.score > 0 || (finished && finished.score > 0), `Bot ${lvl} harus mencetak skor > 0`);
}

const elapsedMs = Math.round(process.cpuUsage().user / 1000); // waktu prosesor, supaya komputer yang sedang sibuk tidak membuat uji gagal
assert(elapsedMs < 20000, `Uji Node harus selesai < 20 detik (tercatat ${elapsedMs}ms)`);
console.log(
  `Layang Raja OK (${elapsedMs}ms): 50/50 level valid & menang (skor rata-rata ${avgScore}, rentang ${minWinScore}-${maxWinScore}, rebut ${totalRebut}x), 4 skin, scene SVG, 7 suara, & reset onStart lulus.`
);
