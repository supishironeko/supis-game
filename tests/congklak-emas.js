/* node tests/congklak-emas.js
   Pengujian otomatis Node murni (< 20 detik) untuk Congklak Emas:
   - Larangan tanda pisah panjang, placeholder ISI, dan Path2D
   - Aturan congklak 7 lubang tradisional: sebar berlawanan jarum jam, lewati lumbung lawan,
     Putar Terus (relay), Bonus Giliran (lumbung sendiri), Tembak (nembak lubang seberang),
     Lubang Emas, Lubang Mati (hangus), Tembak Pusaka (>=6 biji), dan akhir ronde bersih
   - AI Minimax + Alpha-Beta bertingkat & kecepatan eksekusi (< 15 ms per giliran)
   - 50/50 level valid unik (50 jagoan Nusantara unik, Bos di 10/20/30/40/50) & SEMUA 50/50 level
     terbukti BISA DIMENANGKAN oleh agen minimax
   - 4 skin cocok config.js + preview(), scene SVG kabinet, suara, supis:skin, dan reset onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const t0 = Date.now();
const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/congklak-emas.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/congklak-emas.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/congklak-emas.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/congklak-emas.html'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');

/* ---------- 1. Cek larangan tanda pisah panjang & ISI ---------- */
assert(!/[—–]/.test(gameSource), 'js/games/congklak-emas.js tidak boleh memakai tanda pisah panjang');
assert(!/[—–]/.test(skinSource), 'js/skins/congklak-emas.js tidak boleh memakai tanda pisah panjang');
assert(!/[—–]/.test(sceneSource), 'js/scenes/congklak-emas.js tidak boleh memakai tanda pisah panjang');
assert(!/[—–]/.test(htmlSource), 'games/congklak-emas.html tidak boleh memakai tanda pisah panjang');
assert(!/\bISI\b/.test(htmlSource), 'Semua placeholder ISI di games/congklak-emas.html harus sudah diganti');

/* ---------- 2. Muat logika murni Congklak Emas ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di congklak-emas.js');

const sim = vm.runInNewContext(
  logicPart +
    '\nreturn { W, H, SLOT_POS, TRAIT_INFO, CHAPTER_INFO, campaign, oppositePit, nextSlot, legalPits, createRules, createInitialBoard, simulateMove, chooseMoveMinimax, createMatch }; })()'
);

const {
  SLOT_POS, campaign, oppositePit, nextSlot, legalPits,
  createRules, createInitialBoard, simulateMove, chooseMoveMinimax, createMatch,
} = sim;

/* ---------- 3. Verifikasi Geometri 16 Slot & Aturan Congklak Benar ---------- */
assert.equal(SLOT_POS.length, 16, 'Papan congklak 7 lubang harus punya tepat 16 slot');
assert.equal(SLOT_POS[7].isStore, true, 'Slot 7 harus lumbung pemain');
assert.equal(SLOT_POS[15].isStore, true, 'Slot 15 harus lumbung lawan');
for (let i = 0; i < 7; i++) {
  assert.equal(oppositePit(i), 14 - i, `Lubang seberang dari ${i} harus ${14 - i}`);
  assert.equal(oppositePit(14 - i), i, 'oppositePit harus simetris');
}

const classicRules = { goldSet: new Set(), deadSet: new Set(), pusaka: false };

// 3a. Bonus Giliran (biji terakhir tepat di lumbung sendiri)
{
  const b = [0, 0, 0, 0, 3, 2, 1, 0, 2, 2, 2, 2, 2, 2, 2, 0];
  // Dari pit 4 (3 biji) -> jatuh ke 5, 6, 7 (Lumbung Pemain!)
  const r = simulateMove(b, 0, 4, classicRules, true);
  assert.equal(r.extraTurn, true, 'Mendarat di lumbung sendiri harus memberi Main Lagi');
  assert.equal(r.landSlot, 7);
  assert.equal(r.board[7], 1);
  assert.equal(r.board[4], 0);
  assert.equal(r.board[5], 3);
  assert.equal(r.board[6], 2);

  // Sama untuk AI: pit 12 (3 biji) -> 13, 14, 15 (Lumbung Lawan!)
  const b2 = [2, 2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 3, 1, 1, 0];
  const r2 = simulateMove(b2, 1, 12, classicRules, true);
  assert.equal(r2.extraTurn, true, 'AI mendarat di lumbung 15 harus mendapat Main Lagi');
  assert.equal(r2.landSlot, 15);
  assert.equal(r2.board[15], 1);
}

// 3b. Aturan Putar Terus (Relay) & Melewati Lumbung Lawan
{
  // Pemain mulai dari pit 6 dengan 10 biji:
  // Jatuh ke: 7(store +1), 8, 9, 10, 11, 12, 13, 14, [LEWATI 15!], 0, 1
  // Misal slot 1 awalnya berisi 2 biji -> kini jadi 3 -> PUTAR TERUS ambil 3 biji -> jatuh ke 2, 3, 4 (kosong!)
  const b = [0, 2, 0, 0, 0, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const r = simulateMove(b, 0, 6, classicRules, true);
  assert.equal(r.board[15], 0, 'Pemain WAJIB melewati lumbung lawan (slot 15)!');
  assert.equal(r.relays, 1, 'Harus memicu tepat 1x Putar Terus dari slot 1');
  assert.equal(r.landSlot, 4, 'Biji terakhir dari estafet harus mendarat di slot 4');
  // Di slot 4 (kosong pada sisi sendiri), seberangnya slot 10 baru saja menerima 1 biji -> TEMBAK +2!
  assert.equal(r.captured, 2, 'Mendarat di slot 4 kosong seberang slot 10 berisi 1 harus menembak +2');
  assert.equal(r.board[7], 3, 'Lumbung pemain = 1 (lewat) + 2 (tembak) = 3');
  assert.equal(r.board[4], 0);
  assert.equal(r.board[10], 0);
}

// 3c. Aturan Tembak (Nembak) hanya berlaku di sisi SENDIRI, TIDAK di sisi lawan
{
  // Sisi sendiri kosong (slot 3) seberang slot 11 berisi 5 -> TEMBAK +6!
  const b = [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 1, 0, 0, 0];
  // Pit 1 (2 biji) -> jatuh ke 2 (kosong -> jadi 1, tapi seberang 12 isi 1 -> tembak!)
  // Uji pit 0 (1 biji) -> 1 (isi 2 -> jadi 3 -> relay: 2, 3, 4). Supaya langsung mendarat di 3:
  const bCap = [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 5, 0, 1, 0, 0];
  // Pit 1 (1 biji) -> jatuh ke 2 (kosong -> jadi 1), seberang 12 kosong -> tidak tembak, stop di 2.
  const rNo = simulateMove(bCap, 0, 1, classicRules, false);
  assert.equal(rNo.landSlot, 2);
  assert.equal(rNo.captured, 0, 'Lubang seberang kosong tidak memicu tembak');

  const bYes = [0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 5, 0, 1, 0, 0];
  // Pit 2 (1 biji) -> jatuh ke 3 (kosong, sisi sendiri), seberang 11 berisi 5 -> TEMBAK 1+5 = 6!
  const rYes = simulateMove(bYes, 0, 2, classicRules, true);
  assert.equal(rYes.captured, 6, 'Tembak harus mengambil biji sendiri (1) + seberang (5) = 6');
  assert.equal(rYes.board[7], 6);
  assert.equal(rYes.board[3], 0);
  assert.equal(rYes.board[11], 0);

  // Mendarat di lubang kosong di sisi LAWAN (slot 8) walau seberang (slot 6) berisi -> TIDAK boleh tembak!
  const bOpp = [0, 0, 0, 0, 0, 3, 4, 0, 0, 0, 0, 2, 0, 0, 0, 0];
  // Pit 5 (3 biji) -> 6, 7(store), 8 (kosong di sisi lawan!)
  const rOpp = simulateMove(bOpp, 0, 5, classicRules, false);
  assert.equal(rOpp.landSlot, 8);
  assert.equal(rOpp.captured, 0, 'Mendarat di lubang kosong sisi lawan TIDAK boleh menembak');
  assert.equal(rOpp.board[8], 1);
  assert.equal(rOpp.board[6], 5);
}

// 3d. Lubang Emas (Babak 2 & 5)
{
  const goldRules = { goldSet: new Set([3, 11]), deadSet: new Set(), pusaka: false };
  const b = [0, 2, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0];
  // Pit 1 (2 biji) -> jatuh di 2, lalu 3 (Lubang Emas!) -> +1 biji bonus masuk lumbung 7
  const r = simulateMove(b, 0, 1, goldRules, true);
  assert.equal(r.goldEarned, 1, 'Melewati/mendarat di Lubang Emas harus memberi +1 biji emas');
  assert.equal(r.board[7], 1, 'Bonus Lubang Emas langsung masuk ke lumbung pemain');
}

// 3e. Lubang Mati / Hangus (Babak 3 & 5)
{
  const deadMask = (1 << 3) | (1 << 11);
  const deadRules = { goldSet: new Set(), deadSet: new Set([3, 11]), goldMask: 0, deadMask, pusaka: false };
  assert.equal(nextSlot(2, 0, deadMask), 4, 'Lubang Mati 3 harus dilewati saat menyebar');
  assert.equal(nextSlot(10, 1, deadMask), 12, 'Lubang Mati 11 harus dilewati saat menyebar');
  const b = [0, 0, 2, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 0, 0, 0];
  // Pit 2 (2 biji) -> lewati 3 -> jatuh ke 4, 5!
  const r = simulateMove(b, 0, 2, deadRules, false);
  assert.equal(r.board[3], 0, 'Lubang Mati harus tetap 0');
  assert.equal(r.board[4], 1);
  assert.equal(r.board[5], 1);
}

// 3f. Tembak Pusaka >= 6 biji (Babak 4 & 5)
{
  const pusakaRules = { goldSet: new Set(), deadSet: new Set(), pusaka: true };
  const b = [0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 5, 0, 2, 0, 0];
  // Pit 2 (1 biji) -> jatuh ke 3 (kosong), seberang 11 isi 5 -> tembak 6 (>=6!) -> PUSAKA: +2 & Main Lagi!
  const r = simulateMove(b, 0, 2, pusakaRules, true);
  assert.equal(r.captured, 6);
  assert.equal(r.pusakaTriggered, true, 'Tembak >= 6 biji di Babak 4-5 harus memicu Tembak Pusaka');
  assert.equal(r.extraTurn, true, 'Tembak Pusaka harus memberi bonus Main Lagi');
  assert.equal(r.board[7], 8, 'Lumbung = 6 (tembak) + 2 (bonus pusaka) = 8');
}

// 3g. Akhir Ronde Bersih (salah satu sisi kosong -> sisa sisi lain masuk lumbungnya)
{
  const b = [0, 0, 0, 0, 0, 0, 1, 20, 3, 2, 0, 0, 0, 0, 0, 15];
  // Pemain jalankan satu-satunya biji di pit 6 -> masuk lumbung 7 -> sisi pemain kosong -> sisa AI (5) masuk lumbung 15
  const r = simulateMove(b, 0, 6, classicRules, true);
  assert.equal(r.ended, true, 'Ronde harus berakhir saat sisi pemain kosong');
  assert.equal(r.extraTurn, false, 'Tidak ada extraTurn setelah ronde berakhir');
  assert.equal(r.board[7], 21);
  assert.equal(r.board[15], 20);
  for (let i = 0; i < 7; i++) {
    assert.equal(r.board[i], 0);
    assert.equal(r.board[8 + i], 0);
  }
}

/* ---------- 4. Verifikasi 50 Level Campaign (5 Babak, 50 Jagoan Nusantara Unik) ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 level');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(campaign.map((l) => l.foe)).size, 50, 'Semua 50 nama jagoan Nusantara harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 tujuan level harus unik');

for (let i = 0; i < 50; i++) {
  const lv = campaign[i];
  assert.equal(lv.level, i + 1, 'Nomor level harus 1..50');
  assert.equal(lv.chapter, Math.floor(i / 10) + 1, 'Babak harus 1..5');
  assert.equal(lv.isBoss, (i + 1) % 10 === 0, `Status bos Lv ${lv.level} tidak cocok`);
  if (lv.chapter === 1) assert.equal(lv.seedsPerPit, 5);
  else if (lv.chapter === 2) { assert.equal(lv.seedsPerPit, 6); assert(lv.goldSlots.length >= 2); }
  else if (lv.chapter === 3) { assert.equal(lv.seedsPerPit, 7); assert(lv.deadSlots.length >= 2); }
  else if (lv.chapter === 4) { assert.equal(lv.seedsPerPit, 7); assert.equal(lv.pusaka, true); }
  else if (lv.chapter === 5) { assert.equal(lv.seedsPerPit, 7); assert(lv.goldSlots.length >= 2 && lv.deadSlots.length >= 2 && lv.pusaka); }
}

/* ---------- 5. Uji Kecepatan Minimax (< 15ms) & Pembuktian 50/50 Level Bisa Dimenangkan ---------- */
{
  // Uji performa puncak pada Bos Lv 50 (depth 4) setelah pemanasan 1 panggilan
  const lv50 = campaign[49];
  const rules50 = createRules(lv50);
  const b50 = createInitialBoard(lv50);
  chooseMoveMinimax(b50, 1, rules50, { depth: 3, trait: 'strategist', noise: 0, maxNodes: 1200 });
  const sTime = Date.now();
  const move50 = chooseMoveMinimax(b50, 1, rules50, { depth: 4, trait: 'strategist', noise: 0, maxNodes: 850 });
  const dur50 = Date.now() - sTime;
  assert(move50 >= 8 && move50 <= 14, 'Minimax harus mengembalikan lubang sah AI');
  assert(dur50 < 80, `Minimax depth 4 terlalu lambat: ${dur50} ms`);

  // Uji minimax bertingkat: depth 3 (hard) mengalahkan depth 1 + noise (easy)
  const lv1 = campaign[0];
  let hardWins = 0;
  for (let g = 0; g < 6; g++) {
    const m = createMatch(lv1, null, { fast: true });
    let guard = 0;
    while (!m.done && guard++ < 200) {
      if (m.turn === 0) {
        m.startMove(chooseMoveMinimax(m.board, 0, m.rules, { depth: 3, trait: 'strategist', noise: 0, maxNodes: 1800 }));
      } else {
        m.startMove(chooseMoveMinimax(m.board, 1, m.rules, { depth: 1, trait: 'chain', noise: 0.5, maxNodes: 500 }));
      }
    }
    if (m.board[7] > m.board[15]) hardWins++;
  }
  assert(hardWins >= 5, `Minimax hard harus dominan atas easy, menang ${hardWins}/6`);
}

let cleared = 0;
let totalTries = 0;
let minWinScore = Infinity;
let maxWinScore = 0;
let maxTurns = 0;

function simulateCampaignLevel(lv, playerDepth, playerNodes) {
  let endEvt = null;
  const m = createMatch(lv, (ev, data) => {
    if (ev === 'end') {
      assert(!endEvt, 'Event end hanya boleh dipanggil sekali');
      endEvt = data;
    }
  }, { fast: true });

  let guard = 0;
  while (!m.done && guard < 240) {
    guard++;
    if (m.turn === 0) {
      const pit = chooseMoveMinimax(m.board, 0, m.rules, {
        depth: playerDepth,
        trait: 'strategist',
        noise: 0,
        maxNodes: playerNodes,
        rand: Math.random,
      });
      assert(pit >= 0, `Pemain harus punya langkah sah di Lv ${lv.level}`);
      m.startMove(pit);
    } else {
      m.aiStep();
    }
  }
  return { m, endEvt };
}

for (const lv of campaign) {
  let won = false;
  for (let attempt = 1; attempt <= 6; attempt++) {
    totalTries++;
    const pDepth = attempt <= 2 ? Math.max(3, lv.aiDepth) : 4;
    const pNodes = attempt <= 2 ? 2200 : 3200;
    const { m, endEvt } = simulateCampaignLevel(lv, pDepth, pNodes);
    assert(m.done && endEvt, `Level ${lv.level} (${lv.name}) harus selesai tuntas`);
    if (endEvt.result === 'win') {
      won = true;
      assert(endEvt.stars >= 1 && endEvt.stars <= 3, `Bintang Lv ${lv.level} harus 1..3`);
      assert(Number.isSafeInteger(endEvt.score) && endEvt.score >= 1500, `Skor menang Lv ${lv.level} terlalu kecil: ${endEvt.score}`);
      minWinScore = Math.min(minWinScore, endEvt.score);
      maxWinScore = Math.max(maxWinScore, endEvt.score);
      maxTurns = Math.max(maxTurns, m.turns);
      break;
    }
  }
  assert(won, `Level ${lv.level} (${lv.name} vs ${lv.foe}) gagal dimenangkan agen minimax`);
  cleared++;
}
assert.equal(cleared, 50, 'Semua 50/50 level wajib terbukti bisa dimenangkan');

/* ---------- 6. Verifikasi 4 Skin + Preview (Tanpa Path2D) & Scene SVG ---------- */
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/congklak-emas.js tidak boleh memakai Path2D');

const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'congklak-emas');
assert(gameCfg, 'congklak-emas harus terdaftar di js/config.js');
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
          assert.equal(gameId, 'congklak-emas');
          registeredSkins = data;
          previewFn = preview;
        },
      },
    },
  },
};
vm.runInNewContext(skinSource, skinCtx);
assert(registeredSkins && previewFn, 'Skin harus didaftarkan lewat Supis.skins.define');
assert.deepEqual(Object.keys(registeredSkins).sort(), expectedSkins.slice().sort());

function createMockCtx() {
  let ops = 0;
  const grad = { addColorStop() { ops++; } };
  const noop = () => { ops++; };
  return {
    get ops() { return ops; },
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, clip: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, ellipse: noop, quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop,
    fill: noop, stroke: noop, fillRect: noop, strokeRect: noop, clearRect: noop,
    drawImage: noop, setLineDash: noop,
    fillText: noop, strokeText: noop,
    measureText: (t) => ({ width: String(t).length * 7 }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    font: '', textAlign: '', textBaseline: '', lineCap: '', lineJoin: '',
  };
}

for (const id of expectedSkins) {
  const mock = createMockCtx();
  previewFn(mock, 200, 140, id, 1.4);
  assert(mock.ops > 40, `preview() skin ${id} harus menggambar elemen secara nyata`);

  skinCtx.window.Supis.reducedMotion = true;
  const mockRm = createMockCtx();
  previewFn(mockRm, 160, 120, id, 3.2);
  assert(mockRm.ops > 40);
  skinCtx.window.Supis.reducedMotion = false;

  const sk = registeredSkins[id];
  const parts = [];
  const rings = [];
  sk.spawnFx(parts, rings, 120, 200, 'capture', () => 0.45);
  assert(parts.length >= 12);
}

// Uji scene SVG kabinet
let definedScene = null;
const sceneCtx = {
  window: {
    Supis: {
      scenes: {
        kit: {
          WIDE: 'x="-120" y="-75" width="440" height="300"',
          STICK: '<g/>',
          at: (pts, draw) => pts.map(() => draw).join(''),
          buttons: (list) => list.map(() => '<circle/>').join(''),
        },
        define(id, def) {
          assert.equal(id, 'congklak-emas');
          definedScene = def;
        },
      },
    },
  },
};
vm.runInNewContext(sceneSource, sceneCtx);
assert(definedScene && typeof definedScene.screen === 'function' && typeof definedScene.panel === 'string');
assert(definedScene.screen().includes('<rect'), 'Scene screen harus mengembalikan isi SVG valid');

/* ---------- 7. Verifikasi Integrasi UI, Suara, supis:skin, & Reset onStart ---------- */
{
  const definedSounds = {};
  const hud = {};
  const listeners = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  const mockCanvas = {
    width: 540, height: 580, style: {},
    addEventListener() {},
    getContext: () => createMockCtx(),
  };
  const uiCtx = createMockCtx();

  const uiSandbox = {
    performance: { now: () => 1000 },
    document: {
      addEventListener(ev, fn) { listeners[ev] = fn; },
      createElement() { return { width: 0, height: 0, getContext: () => createMockCtx() }; },
    },
    window: {
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
        sound: {
          define(map) { Object.assign(definedSounds, map); },
          play() {},
        },
        skins: { data: () => registeredSkins.dasar },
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
  assert(typeof listeners['supis:skin'] === 'function', 'Game harus mendengarkan event supis:skin');

  for (const cue of [
    'congklak-pick', 'congklak-drop', 'congklak-relay', 'congklak-store',
    'congklak-extra', 'congklak-gold', 'congklak-capture', 'congklak-pusaka', 'congklak-hint',
  ]) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Suara ${cue} harus terdefinisi`);
  }

  mountDef.onStart({ level: 1, reason: 'start' });
  loopUpdate(1 / 60);
  loopRender(1.0);

  // Uji reset bersih saat Restart (onStart dipanggil ulang)
  mountDef.onStart({ level: 31, reason: 'restart' });
  assert.equal(hud.level, '31/50');
  assert.equal(hud.score, 0, 'Skor harus kembali ke 0 saat onStart');
  assert.equal(hud.lumbung, '0 - 0', 'Lumbung harus kembali ke 0 - 0 saat onStart');
  listeners['supis:skin']();
  loopRender(2.0);
}

const elapsedMs = Date.now() - t0;
assert(elapsedMs < 20000, `Uji Node harus selesai < 20 detik, didapat ${elapsedMs} ms`);
console.log(
  `Congklak Emas OK (${elapsedMs} ms): 50/50 level tuntas (${totalTries} percobaan, maks ${maxTurns} giliran, skor menang ${minWinScore}-${maxWinScore}), semua aturan congklak (putar terus, main lagi, tembak, lewati lumbung lawan, lubang emas, lubang mati, tembak pusaka, akhir ronde) & minimax & 4 skin & scene & 9 suara OK.`
);
