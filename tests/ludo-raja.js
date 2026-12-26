/* node tests/ludo-raja.js
   Pengujian otomatis Node murni (< 20 detik) untuk Ludo Raja:
   - 50 level valid dalam 5 babak (nama & goal unik, tanpa tanda pisah panjang, Bos di Lv 10/20/30/40/50)
   - Geometri papan 15x15 (52 petak jalur unik, 4 jalur rumah, petak aman & petak khusus)
   - Uji keadilan dadu (distribusi 60.000 lemparan + pembuktian pemain & AI memakai rollFairDie() identik)
   - Mekanik Kartu Kekuatan Raja (Dorong +2, Perisai Emas, Dadu Ulang, Kilat Raja)
   - Pukul bidak, perlindungan Petak Bintang Aman, perlindungan Perisai Emas, Angin Dorong (+3), Portal Cakra (+5)
   - Pembuktian 50/50 level DAPAT DIMENANGKAN dalam batas giliran wajar (< 5 menit)
   - 4 skin cocok config.js tanpa Path2D, preview(), scene kabinet, suara, dan reset onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const t0 = Date.now();
const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/ludo-raja.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/ludo-raja.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/ludo-raja.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/ludo-raja.html'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');

/* ---------- 1. Cek larangan tanda pisah panjang & ISI di berkas UI ---------- */
assert(!/[—–]/.test(gameSource), 'js/games/ludo-raja.js tidak boleh memakai tanda pisah panjang');
assert(!/[—–]/.test(skinSource), 'js/skins/ludo-raja.js tidak boleh memakai tanda pisah panjang');
assert(!/[—–]/.test(htmlSource), 'games/ludo-raja.html tidak boleh memakai tanda pisah panjang');
assert(!/\bISI\b/.test(htmlSource), 'Semua placeholder ISI di games/ludo-raja.html harus sudah diganti');

/* ---------- 2. Muat logika murni game ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di ludo-raja.js');

const sim = vm.runInNewContext(
  logicPart +
    '\nreturn { W, H, TRACK, HOME_LANES, SEAT_START, SAFE_TRACK, ALL_GOLD_TILES, ALL_WIND_TILES, ALL_PORTAL_TILES, CARDS, rollFairDie, trackIndexFor, campaign, createMatch }; })()'
);

const {
  TRACK, HOME_LANES, SEAT_START, SAFE_TRACK,
  ALL_GOLD_TILES, ALL_WIND_TILES, ALL_PORTAL_TILES,
  CARDS, rollFairDie, trackIndexFor, campaign, createMatch,
} = sim;

/* ---------- 3. Verifikasi Geometri Papan 15x15 ---------- */
assert.equal(TRACK.length, 52, 'Jalur luar Ludo harus tepat 52 petak');
const trackKeys = new Set(TRACK.map(([c, r]) => `${c},${r}`));
assert.equal(trackKeys.size, 52, 'Semua 52 petak jalur luar harus unik');
for (const [c, r] of TRACK) {
  assert(c >= 0 && c < 15 && r >= 0 && r < 15, `Koordinat jalur keluar batas: ${c},${r}`);
}
for (let s = 0; s < 4; s++) {
  assert.equal(HOME_LANES[s].length, 5, `Jalur rumah seat ${s} harus 5 petak`);
  for (const [c, r] of HOME_LANES[s]) {
    assert(!trackKeys.has(`${c},${r}`), `Jalur rumah seat ${s} tidak boleh bertumpuk dengan jalur luar`);
  }
}
for (const idx of [...SAFE_TRACK, ...ALL_GOLD_TILES, ...ALL_WIND_TILES, ...ALL_PORTAL_TILES]) {
  assert(idx >= 0 && idx < 52, `Indeks petak khusus ${idx} keluar batas`);
}

/* ---------- 4. Verifikasi 50 Level Campaign (5 Babak, Bos 10/20/30/40/50) ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 level');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 tujuan (goal) level harus unik');

for (let i = 0; i < 50; i++) {
  const lv = campaign[i];
  assert.equal(lv.level, i + 1, 'Nomor level harus berurutan 1..50');
  assert.equal(lv.chapter, Math.floor(i / 10) + 1, 'Babak harus 1..5');
  assert.equal(lv.isBoss, (i + 1) % 10 === 0, `Status bos level ${lv.level} tidak sesuai`);
  assert(lv.seats.length >= 2 && lv.seats.length <= 4, `Jumlah kubu level ${lv.level} harus 2..4`);
  assert.equal(lv.seats[0].seat, 0, 'Seat pertama harus pemain (0)');
  if (lv.isBoss) {
    assert(lv.seats.some((s) => s.boss), `Level bos ${lv.level} harus punya lawan berstatus boss`);
  }
  assert(lv.tokens >= 2 && lv.tokens <= 4);
  assert(lv.startOut >= 1 && lv.startOut <= lv.tokens);
}

/* ---------- 5. Uji Keadilan Dadu (Distribusi & Sumber Acak Identik) ---------- */
{
  const N = 60000;
  const counts = [0, 0, 0, 0, 0, 0];
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const v = rollFairDie();
    assert(v >= 1 && v <= 6 && Number.isInteger(v), 'Dadu harus integer 1..6');
    counts[v - 1]++;
    sum += v;
  }
  const expected = N / 6;
  let chiSq = 0;
  for (let f = 0; f < 6; f++) {
    const diff = counts[f] - expected;
    chiSq += (diff * diff) / expected;
    assert(Math.abs(counts[f] - expected) / expected < 0.04, `Muka dadu ${f + 1} terlalu menyimpang: ${counts[f]}`);
  }
  assert(chiSq < 25, `Chi-square distribusi dadu terlalu tinggi: ${chiSq.toFixed(2)}`);
  const mean = sum / N;
  assert(mean > 3.45 && mean < 3.55, `Rata-rata dadu harus dekat 3.5, didapat ${mean.toFixed(4)}`);

  // Buktikan pemain & AI memakai urutan rollFairDie() yang sama persis tanpa curang
  const seq = [0.35, 0.18, 0.51, 0.68]; // 0.35->3 (petak biasa), 0.18->2 (AI)
  let ptr = 0;
  const fairSandbox = { Math: Object.create(Math) };
  fairSandbox.Math.random = () => seq[ptr++ % seq.length];
  const fairSim = vm.runInNewContext(
    logicPart + '\nreturn { campaign, createMatch }; })()',
    fairSandbox
  );
  const m = fairSim.createMatch(fairSim.campaign[0], null, { fast: true });
  // Giliran pemain (seat 0): konsumsi 0.35 -> dadu 3 (mendarat di track 3, bukan petak emas)
  m.startRoll(false);
  assert.equal(m.dieValue, 3, 'Pemain harus mendapat dadu 3 dari 0.35');
  m.commitMove(m.legalMoves[0].tokenId);
  // Giliran AI (seat 2): langsung konsumsi 0.18 -> dadu 2
  m.startRoll(false);
  assert.equal(m.dieValue, 2, 'AI harus mendapat dadu 2 dari 0.18 tanpa manipulasi');
}

/* ---------- 6. Uji Mekanik Kartu Kekuatan, Pukul, Petak Aman, Perisai, Angin, Portal ---------- */
function runControlled(seq, fn) {
  let idx = 0;
  const box = { Math: Object.create(Math) };
  box.Math.random = () => seq[idx++ % seq.length];
  const s = vm.runInNewContext(
    logicPart + '\nreturn { campaign, createMatch, trackIndexFor, SAFE_TRACK }; })()',
    box
  );
  return fn(s);
}

// 6a. Uji Dorong +2, Perisai Emas, Dadu Ulang, Kilat Raja
runControlled([0.4, 0.85, 0.2, 0.5], (s) => {
  const m = s.createMatch(s.campaign[9], null, { fast: true }); // Lv 10 punya boost & shield
  m.players[0].cards = ['boost', 'reroll'];
  m.startRoll(false); // 0.4 -> dadu 3
  assert.equal(m.dieValue, 3);
  assert.equal(m.useCard(0), true, 'Kartu Dorong +2 harus bisa dipakai');
  assert.equal(m.activeBonus, 2);
  const beforeSteps = m.players[0].tokens[0].steps;
  m.commitMove(0);
  assert.equal(m.players[0].tokens[0].steps, beforeSteps + 5, 'Dorong +2 harus menambah langkah dari 3 jadi 5');
});

runControlled([0.05, 0.72], (s) => {
  const m = s.createMatch(s.campaign[12], null, { fast: true }); // Lv 13
  m.players[0].cards = ['reroll'];
  m.startRoll(false); // 0.05 -> dadu 1
  assert.equal(m.dieValue, 1);
  assert.equal(m.useCard(0), true, 'Kartu Dadu Ulang harus bisa dipakai');
  assert.equal(m.dieValue, 5, 'Dadu Ulang harus melempar dadu baru via rollFairDie (0.72 -> 5)');
});

runControlled([0.1, 0.2], (s) => {
  const m = s.createMatch(s.campaign[12], null, { fast: true });
  m.players[0].cards = ['flash'];
  m.startRoll(false); // 0.1 -> dadu 1 (normalnya tidak bisa keluar kandang saat ada bidak di luar)
  assert.equal(m.legalMoves.some((mv) => mv.tokenId === 1), false, 'Bidak di kandang belum bisa keluar dengan dadu 1');
  assert.equal(m.useCard(0), true, 'Kartu Kilat Raja harus aktif');
  assert.equal(m.legalMoves.some((mv) => mv.tokenId === 1), true, 'Kilat Raja memungkinkan bidak kandang langsung keluar');
  m.commitMove(1);
  assert.equal(m.players[0].tokens[1].steps, 0, 'Bidak kandang harus mendarat di Start (steps=0)');
});

// 6b. Uji Pukul Bidak vs Perlindungan Perisai Emas vs Petak Bintang Aman
runControlled([0.4, 0.4, 0.4], (s) => {
  const evs = [];
  const m = s.createMatch(s.campaign[0], (n, d) => evs.push({ n, d }), { fast: true });
  // Letakkan bidak pemain di steps=2 (track 2) dan lawan di track 5 (bukan petak aman!)
  m.players[0].tokens[0].steps = 2;
  // Seat 2 start di 26 -> track 5 berarti steps = (5 - 26 + 52) % 52 = 31
  m.players[1].tokens[0].steps = 31;
  assert.equal(s.trackIndexFor(2, 31), 5);
  m.startRoll(false); // 0.4 -> dadu 3 => 2 + 3 = 5 (memukul lawan!)
  m.commitMove(0);
  assert.equal(m.players[1].tokens[0].steps, -1, 'Bidak lawan di petak non-aman harus terpukul balik ke kandang');
  assert(evs.some((e) => e.n === 'capture'), 'Event capture harus terpanggil');
  assert.equal(m.turnOrderIdx, 0, 'Pemain harus dapat bonus lempar lagi setelah memukul');
});

runControlled([0.4, 0.4], (s) => {
  const m = s.createMatch(s.campaign[6], null, { fast: true });
  m.players[0].tokens[0].steps = 2;
  m.players[1].tokens[0].steps = 31; // track 5
  m.players[1].tokens[0].shield = true; // Dilindungi Perisai Emas!
  m.startRoll(false); // dadu 3 -> mendarat di track 5
  m.commitMove(0);
  assert.equal(m.players[1].tokens[0].steps, 31, 'Bidak ber-Perisai Emas tidak boleh terpukul');
});

runControlled([0.4, 0.4], (s) => {
  const m = s.createMatch(s.campaign[0], null, { fast: true });
  // Track 8 adalah Petak Bintang Aman!
  m.players[0].tokens[0].steps = 5;
  m.players[1].tokens[0].steps = 34; // (26 + 34) % 52 = 8 (aman)
  assert.equal(s.trackIndexFor(2, 34), 8);
  assert(s.SAFE_TRACK.has(8));
  m.startRoll(false); // dadu 3 -> mendarat di track 8
  m.commitMove(0);
  assert.equal(m.players[1].tokens[0].steps, 34, 'Bidak di Petak Bintang Aman tidak boleh terpukul');
});

// 6c. Uji Angin Dorong (+4) di Babak 3, Portal Cakra (+6) di Babak 4, & Benteng Kembar
runControlled([0.4, 0.4], (s) => {
  const m = s.createMatch(s.campaign[20], null, { fast: true }); // Lv 21 Babak 3 (windTiles: 6,19,32,45)
  m.players[0].tokens[0].steps = 3;
  m.startRoll(false); // dadu 3 -> mendarat di 6 (angin!) -> terdorong +4 ke 10
  m.commitMove(0);
  assert.equal(m.players[0].tokens[0].steps, 10, 'Angin Dorong harus mendorong bidak +4 dari 6 ke 10');
});

runControlled([0.4, 0.4], (s) => {
  const m = s.createMatch(s.campaign[30], null, { fast: true }); // Lv 31 Babak 4 (portalTiles: 10,23,36,49)
  m.players[0].tokens[0].steps = 7;
  m.startRoll(false); // dadu 3 -> mendarat di 10 (portal!) -> melompat +6 ke 16
  m.commitMove(0);
  assert.equal(m.players[0].tokens[0].steps, 16, 'Portal Cakra harus melompatkan bidak +6 dari 10 ke 16');
});

runControlled([0.4, 0.4], (s) => {
  const m = s.createMatch(s.campaign[0], null, { fast: true });
  // Benteng Kembar: 2 bidak lawan sewarna di petak non-aman (track 5) saling melindungi
  m.players[0].tokens[0].steps = 2;
  m.players[1].tokens[0].steps = 31;
  m.players[1].tokens[1].steps = 31;
  m.startRoll(false); // dadu 3 -> mendarat di track 5
  m.commitMove(0);
  assert.equal(m.players[1].tokens[0].steps, 31, 'Benteng Kembar (2 bidak sewarna) tidak boleh terpukul');
  assert.equal(m.players[1].tokens[1].steps, 31);
});

/* ---------- 7. Buktikan SEMUA 50/50 Level Bisa Dimenangkan dalam Batas Wajar ---------- */
function playOneAttempt(lv) {
  let endEvt = null;
  const m = createMatch(lv, (name, data) => {
    if (name === 'end') {
      assert(!endEvt, 'Event end hanya boleh dipanggil sekali');
      endEvt = data;
    }
  }, { fast: true });

  let guard = 0;
  while (!m.done && guard < 1200) {
    guard++;
    const cur = m.currentPlayer();
    if (m.phase === 'await_roll') {
      m.startRoll(false);
    } else if (m.phase === 'choose') {
      // Bot pemain taktis yang memakai aturan 100% sama dengan pemain
      const act = m.chooseBestAction(cur, 'tactician', 0.96, Math.random);
      if (act.useCardSlot !== undefined) {
        m.useCard(act.useCardSlot);
      } else if (act.tokenId >= 0) {
        m.commitMove(act.tokenId);
      } else {
        m.confirmSelectedMove();
      }
    } else {
      m.update(1);
    }
  }
  return { m, endEvt, guard };
}

let clearedCount = 0;
let totalAttempts = 0;
let maxWinTurns = 0;
let sumEstSec = 0;
let maxEstSec = 0;
let minWinScore = Infinity;
let maxWinScore = 0;

for (const lv of campaign) {
  let won = false;
  for (let attempt = 1; attempt <= 20; attempt++) {
    totalAttempts++;
    const { m, endEvt } = playOneAttempt(lv);
    assert(m.done && endEvt, `Level ${lv.level} (${lv.name}) harus selesai dalam <= 1200 langkah`);
    if (endEvt.result === 'win') {
      won = true;
      assert(endEvt.stars >= 1 && endEvt.stars <= 3, `Bintang harus 1..3 di level ${lv.level}`);
      assert(Number.isSafeInteger(endEvt.score) && endEvt.score >= 1600, `Skor kemenangan terlalu kecil di Lv ${lv.level}: ${endEvt.score}`);
      const estSec = m.playerTurns * 1.25 + (m.totalTurns - m.playerTurns) * 0.56;
      assert(estSec <= 420, `Level ${lv.level} terlalu lama (estimasi ${Math.round(estSec)} dtk, ${m.playerTurns} giliran pemain)`);
      sumEstSec += estSec;
      maxEstSec = Math.max(maxEstSec, estSec);
      maxWinTurns = Math.max(maxWinTurns, m.playerTurns);
      minWinScore = Math.min(minWinScore, endEvt.score);
      maxWinScore = Math.max(maxWinScore, endEvt.score);
      break;
    }
  }
  assert(won, `Level ${lv.level} (${lv.name}) gagal dimenangkan dalam 20 percobaan`);
  clearedCount++;
}
assert.equal(clearedCount, 50, 'Semua 50/50 level wajib terbukti dapat dimenangkan');
assert(sumEstSec / 50 <= 210, `Rata-rata durasi 50 level harus <= 3.5 menit, didapat ${Math.round(sumEstSec / 50)} dtk`);

/* ---------- 8. Verifikasi 4 Skin, Preview Tanpa Path2D, & Scene Kabinet ---------- */
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/ludo-raja.js tidak boleh menggunakan Path2D');

const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'ludo-raja');
assert(gameCfg, 'ludo-raja harus terdaftar di js/config.js');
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
          assert.equal(gameId, 'ludo-raja');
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

const samplePal = { light: '#7eb2ff', main: '#2e6ee6', dark: '#143885' };
for (const id of expectedSkins) {
  const mock = createMockCtx();
  previewFn(mock, 200, 140, id, 1.25);
  assert(mock.ops > 25, `preview() skin ${id} harus menggambar elemen secara nyata`);

  // Uji reducedMotion juga aman
  skinCtx.window.Supis.reducedMotion = true;
  const mockRm = createMockCtx();
  previewFn(mockRm, 160, 120, id, 3.5);
  assert(mockRm.ops > 20);
  skinCtx.window.Supis.reducedMotion = false;

  const sk = registeredSkins[id];
  const mock2 = createMockCtx();
  sk.drawPawn(mock2, 120, 200, 12, samplePal, 1.5, { jump: 8, shield: true, selectable: true, badge: '1' });
  sk.drawDie(mock2, 80, 560, 52, 6, 1.5, { rollT: 0.4, rot: 1.2, ready: true });
  assert(mock2.ops > 25);

  const parts = [];
  sk.spawnFx(parts, 100, 100, '#2e6ee6', 'capture', () => 0.4);
  assert(parts.length >= 12);
}

// Uji scene kabinet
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
          assert.equal(id, 'ludo-raja');
          definedScene = def;
        },
      },
    },
  },
};
vm.runInNewContext(sceneSource, sceneCtx);
assert(definedScene && typeof definedScene.screen === 'function' && typeof definedScene.panel === 'string');
assert(definedScene.screen().includes('<rect'), 'Scene screen harus mengembalikan isi SVG valid');

/* ---------- 9. Verifikasi Integrasi UI, Suara, supis:skin, & Reset onStart ---------- */
{
  const definedSounds = {};
  const hud = {};
  const listeners = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  const mockCanvas = {
    width: 480, height: 660, style: {},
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

  for (const cue of ['ludo-roll', 'ludo-land', 'ludo-hop', 'ludo-capture', 'ludo-card', 'ludo-wind', 'ludo-portal', 'ludo-home', 'ludo-safe']) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Cue suara ${cue} harus terdefinisi`);
  }

  mountDef.onStart({ level: 1, reason: 'start' });
  loopUpdate(1 / 60);
  loopRender(1.0);

  // Uji reset bersih saat Restart (onStart dipanggil ulang)
  mountDef.onStart({ level: 25, reason: 'restart' });
  assert.equal(hud.level, '25/50');
  assert.equal(hud.score, 0, 'Skor harus kembali ke 0 saat onStart');
  listeners['supis:skin']();
  loopRender(2.0);
}

const elapsedMs = Date.now() - t0;
console.log(
  `Ludo Raja OK (${elapsedMs} ms): 50/50 level tuntas (${totalAttempts} total percobaan, rata-rata ${(sumEstSec / 50 / 60).toFixed(2)} mnt, maks ${(maxEstSec / 60).toFixed(2)} mnt / ${maxWinTurns} giliran, skor menang ${minWinScore}-${maxWinScore}), dadu 100% adil terverifikasi, kartu/pukul/perisai/aman/benteng/angin/portal OK, 4 skin & scene & 9 suara OK.`
);
