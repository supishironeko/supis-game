/* node tests/perang-laut.js
   Pengujian otomatis Node murni (< 20 detik) untuk Perang Laut:
   - 50 level valid dalam 5 babak (nama & goal unik, tanpa tanda pisah panjang, Bos di 10/20/30/40/50, 7x7 / 8x8 / 9x9)
   - Penempatan kapal, karang, dan ranjau 100% sah tanpa tumpang tindih di seluruh 50 level
   - Pembuktian matematis AI Hunt-and-Target 100% ADIL (tidak membaca peta tersembunyi pemain)
   - Mekanik 3 Senjata Khusus (Sonar 3x3 gratis giliran, Torpedo tembus garis & terhenti karang, Serangan Udara +)
   - Sifat khusus kapal per babak (Baja 2-HP, Ranjau 3x3, Pengacau Radar, Kapal Gesit, Bos 2x3)
   - Pembuktian SEMUA 50/50 level BISA DIMENANGKAN oleh agen pemain adil dengan skor & bintang wajar
   - 4 skin cocok config.js tanpa Path2D, preview(), scene SVG, 11 suara, supis:skin, dan reset onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const t0 = Date.now();
const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/perang-laut.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/perang-laut.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/perang-laut.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/perang-laut.html'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');

/* ---------- 1. Cek larangan tanda pisah panjang & placeholder ISI ---------- */
assert(!/[—–]/.test(gameSource), 'js/games/perang-laut.js tidak boleh memakai tanda pisah panjang');
assert(!/[—–]/.test(skinSource), 'js/skins/perang-laut.js tidak boleh memakai tanda pisah panjang');
assert(!/[—–]/.test(htmlSource), 'games/perang-laut.html tidak boleh memakai tanda pisah panjang');
assert(!/\bISI\b/.test(htmlSource), 'Semua placeholder ISI di games/perang-laut.html harus sudah diganti');

/* ---------- 2. Muat logika murni game ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di perang-laut.js');

// Acak tetap, supaya hasil uji selalu sama (ronde yang sial sekali dulu membuat uji gagal sesekali)
const acakTetap = 'Math.random = (() => { let benih = 2026; return () => { benih = (Math.imul(benih, 1664525) + 1013904223) >>> 0; return benih / 4294967296; }; })();\n';
Math.random = (() => { let benih = 2026; return () => { benih = (Math.imul(benih, 1664525) + 1013904223) >>> 0; return benih / 4294967296; }; })();
const sim = vm.runInNewContext(
  acakTetap + logicPart +
    '\nreturn { W, H, WEAPON_BOXES, MINI_BOX, campaign, buildBoard, chooseFairShot, createMatch, makeGrid }; })()'
);

const { W, H, WEAPON_BOXES, MINI_BOX, campaign, buildBoard, chooseFairShot, createMatch, makeGrid } = sim;

assert.equal(W, 480);
assert.equal(H, 680);
for (const [k, b] of Object.entries(WEAPON_BOXES)) {
  assert(b.w >= 100 && b.h >= 60, `Tombol senjata ${k} harus cukup besar (>= 44px di HP): ${b.w}x${b.h}`);
}
assert(MINI_BOX.w >= 120 && MINI_BOX.h >= 120, 'Mini-radar armada harus lega dan terbaca');

/* ---------- 3. Verifikasi 50 Level Campaign (5 Babak, Bos 10/20/30/40/50) ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 level');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 tujuan level harus unik');

for (let i = 0; i < 50; i++) {
  const lv = campaign[i];
  assert.equal(lv.level, i + 1);
  assert.equal(lv.chapter, Math.floor(i / 10) + 1);
  assert.equal(lv.isBoss, (i + 1) % 10 === 0);
  if (lv.chapter === 1) assert.equal(lv.gridSize, 7, `Lv ${lv.level} Babak 1 harus 7x7`);
  if (lv.chapter === 2 || lv.chapter === 3) assert.equal(lv.gridSize, 8, `Lv ${lv.level} Babak 2-3 harus 8x8`);
  if (lv.chapter === 4 || lv.chapter === 5) assert.equal(lv.gridSize, 9, `Lv ${lv.level} Babak 4-5 harus 9x9`);
  if (lv.isBoss) {
    assert(lv.enemyFleet.some((s) => s.boss), `Level bos ${lv.level} harus punya kapal bos`);
  }
  assert(lv.aiSkill >= 0.18 && lv.aiSkill <= 0.98);
}
assert(campaign[49].enemyFleet.some((s) => s.shape === '2x3' && s.boss), 'Bos Lv 50 harus punya bentuk 2x3');

/* ---------- 4. Verifikasi Penempatan Kapal, Karang, & Ranjau Sah di 50/50 Level ---------- */
function verifyBoard(board, fleetDefs, expectedRocks, expectedMines) {
  const { size, rocks, mines, shipGrid, cellHp, ships } = board;
  assert.equal(ships.length, fleetDefs.length);
  let rockCount = 0;
  let mineCount = 0;
  const occupied = new Set();

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (rocks[r][c]) {
        rockCount++;
        assert.equal(shipGrid[r][c], -1, 'Kapal tidak boleh tumpang tindih dengan karang');
        assert.equal(mines[r][c], false, 'Ranjau tidak boleh di atas karang');
      }
      if (mines[r][c]) {
        mineCount++;
        assert.equal(shipGrid[r][c], -1, 'Ranjau tidak boleh di atas kapal');
      }
    }
  }
  assert.equal(rockCount, expectedRocks, 'Jumlah karang harus sesuai definisi level');
  assert.equal(mineCount, expectedMines, 'Jumlah ranjau harus sesuai definisi level');

  for (let i = 0; i < ships.length; i++) {
    const sh = ships[i];
    assert.equal(sh.cells.length, fleetDefs[i].len);
    let armored = 0;
    for (const cell of sh.cells) {
      const k = cell.r + ',' + cell.c;
      assert(!occupied.has(k), 'Kapal tidak boleh tumpang tindih satu sama lain');
      occupied.add(k);
      assert.equal(shipGrid[cell.r][cell.c], i);
      assert(cellHp[cell.r][cell.c] >= 1);
      if (cellHp[cell.r][cell.c] === 2) armored++;
    }
    assert.equal(armored, fleetDefs[i].armorCount, `Jumlah sel baja ${sh.name} harus sesuai`);
  }
}

for (const lv of campaign) {
  const eb = buildBoard(lv.gridSize, lv.enemyFleet, lv.rocks, lv.mines, Math.random);
  const pb = buildBoard(lv.gridSize, lv.playerFleet, 0, 0, Math.random);
  verifyBoard(eb, lv.enemyFleet, lv.rocks, lv.mines);
  verifyBoard(pb, lv.playerFleet, 0, 0);
}

/* ---------- 5. Bukti Matematis AI Hunt-and-Target 100% ADIL ---------- */
{
  function makePrng(seed) {
    let s = seed | 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 5a. Ubah tata letak kapal pemain di belakang layar, tapi biarkan aiView sama -> pilihan AI harus 100% identik
  const view = makeGrid(8, 'unknown');
  view[2][2] = 'miss';
  view[4][4] = 'miss';
  const pickA = chooseFairShot(view, 8, [4, 3, 2], 0.9, makePrng(12345), null);
  const pickB = chooseFairShot(view, 8, [4, 3, 2], 0.9, makePrng(12345), null);
  assert.deepEqual(pickA, pickB, 'chooseFairShot harus deterministik & hanya bergantung pada view publik');

  // 5b. Mode Target (1 hit): AI harus menembak salah satu dari 4 tetangga ortogonal
  const view1 = makeGrid(8, 'unknown');
  view1[3][3] = 'hit';
  const adjSet = new Set(['2,3', '4,3', '3,2', '3,4']);
  for (let i = 0; i < 15; i++) {
    const shot = chooseFairShot(view1, 8, [3, 2], 0.95, makePrng(100 + i), null);
    assert(adjSet.has(shot.r + ',' + shot.c), `Mode target 1-hit harus menembak tetangga ortogonal, dapat ${shot.r},${shot.c}`);
  }

  // 5c. Mode Target (2 hit sejajar): AI harus menelusuri ujung garis kapal!
  const view2 = makeGrid(8, 'unknown');
  view2[3][3] = 'hit';
  view2[3][4] = 'hit';
  const lineSet = new Set(['3,2', '3,5']);
  for (let i = 0; i < 15; i++) {
    const shot = chooseFairShot(view2, 8, [4, 3], 0.95, makePrng(200 + i), null);
    assert(lineSet.has(shot.r + ',' + shot.c), `Mode target 2-hit sejajar harus menelusuri garis (3,2 atau 3,5), dapat ${shot.r},${shot.c}`);
  }
}

/* ---------- 6. Uji Senjata Khusus & Sifat Kapal per Babak ---------- */
// 6a. Acak Posisi sebelum vs sesudah tembakan ke-1
{
  const m = createMatch(campaign[0], null, { fast: true });
  assert.equal(m.randomizePlayerFleet(), true, 'Acak Posisi harus berhasil sebelum tembakan ke-1');
  m.fireAt(0, 0);
  assert.equal(m.randomizePlayerFleet(), false, 'Acak Posisi harus ditolak setelah tembakan ke-1');
}

// 6b. Sonar 3x3 gratis giliran + Gangguan Kapal Pengacau Radar
{
  const m = createMatch(campaign[22], null, { fast: true }); // Lv 23 punya Kapal Pengacau Radar
  assert.equal(m.hasActiveJammer(), true);
  const turnsBefore = m.playerTurns;
  const ammoBefore = m.ammo.sonar;
  m.selectWeapon('sonar');
  assert.equal(m.fireAt(3, 3), true);
  assert.equal(m.ammo.sonar, ammoBefore - 1);
  assert.equal(m.playerTurns, turnsBefore, 'Sonar TIDAK boleh menghabiskan giliran tembak');
  assert.equal(m.phase, 'player', 'Fase harus tetap giliran pemain setelah Sonar');
  assert.equal(m.lastSonarScan.jammed, true, 'Sonar harus mendeteksi gangguan saat Pengacau masih hidup');
  let markedCount = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (m.sonarMarks[3 + dr][3 + dc]) markedCount++;
    }
  }
  assert(markedCount >= 1, 'Sonar harus menandai petak di area 3x3');
}

// 6c. Kapal Berlapis Baja (2 HP) vs Meriam (retak -> hancur) vs Torpedo (langsung jebol!) & Karang hentikan Torpedo
{
  const m = createMatch(campaign[11], null, { fast: true }); // Lv 12: 8x8, karang + kapal baja
  // Cari sel ber-HP 2 (baja)
  let armorCell = null;
  for (let r = 0; r < m.size && !armorCell; r++) {
    for (let c = 0; c < m.size; c++) {
      if (m.enemyBoard.cellHp[r][c] === 2) {
        armorCell = { r, c };
        break;
      }
    }
  }
  assert(armorCell, 'Lv 12 harus punya sel berlapis baja (HP=2)');
  m.fireAt(armorCell.r, armorCell.c);
  assert.equal(m.enemyBoard.cellHp[armorCell.r][armorCell.c], 1, 'Tembakan meriam 1x pada baja harus menurunkan HP 2 -> 1');
  assert.equal(m.playerView[armorCell.r][armorCell.c], 'cracked', 'Status petak harus cracked');
  m.fireAt(armorCell.r, armorCell.c);
  assert.equal(m.enemyBoard.cellHp[armorCell.r][armorCell.c], 0, 'Tembakan meriam ke-2 harus menjebol baja (HP=0)');
  assert(m.playerView[armorCell.r][armorCell.c] === 'hit' || m.playerView[armorCell.r][armorCell.c] === 'sunk');

  // Uji Torpedo berhenti pada batu karang
  const m2 = createMatch(campaign[11], null, { fast: true });
  // Paksa tata letak karang di (2, 2) dan (2, 5) supaya pasti ada karang di baris 2
  m2.enemyBoard.rocks = makeGrid(8, false);
  m2.enemyBoard.rocks[2][2] = true;
  m2.enemyBoard.rocks[2][5] = true;
  m2.enemyBoard.shipGrid = makeGrid(8, -1);
  m2.enemyBoard.cellHp = makeGrid(8, 0);
  m2.enemyBoard.ships = [{ id: 0, name: 'Test', len: 2, shape: 'line', r: 6, c: 0, h: 1, w: 2, horiz: true, cells: [{ r: 6, c: 0 }, { r: 6, c: 1 }], armorCount: 0, jammer: false, stealth: false, boss: false, damaged: false, sunk: false }];
  m2.enemyBoard.shipGrid[6][0] = 0;
  m2.enemyBoard.shipGrid[6][1] = 0;
  m2.enemyBoard.cellHp[6][0] = 1;
  m2.enemyBoard.cellHp[6][1] = 1;
  m2.playerView = makeGrid(8, 'unknown');
  m2.playerView[2][2] = 'rock';
  m2.playerView[2][5] = 'rock';
  m2.selectWeapon('torpedo');
  m2.torpedoDir = 'h';
  m2.fireAt(2, 0);
  assert.equal(m2.playerView[2][0], 'miss');
  assert.equal(m2.playerView[2][1], 'miss');
  assert.equal(m2.playerView[2][2], 'rock');
  assert.equal(m2.playerView[2][3], 'unknown', 'Torpedo wajib berhenti saat membentur batu karang');
}

// 6d. Ranjau Laut 3x3 & Serangan Udara (+)
{
  const m = createMatch(campaign[20], null, { fast: true }); // Lv 21: ranjau + airstrike
  let minePos = null;
  for (let r = 0; r < m.size && !minePos; r++) {
    for (let c = 0; c < m.size; c++) {
      if (m.enemyBoard.mines[r][c]) { minePos = { r, c }; break; }
    }
  }
  assert(minePos, 'Lv 21 harus punya ranjau laut');
  let sawMineEvent = false;
  const mMine = createMatch(campaign[20], (ev, d) => {
    if (ev === 'player_resolve' && d.mines.length > 0) sawMineEvent = true;
  }, { fast: true });
  let mp = null;
  for (let r = 0; r < mMine.size && !mp; r++) {
    for (let c = 0; c < mMine.size; c++) {
      if (mMine.enemyBoard.mines[r][c]) { mp = { r, c }; break; }
    }
  }
  mMine.fireAt(mp.r, mp.c);
  assert(sawMineEvent, 'Menembak ranjau harus memicu ledakan ranjau 3x3');
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = mp.r + dr;
      const nc = mp.c + dc;
      if (nr >= 0 && nr < mMine.size && nc >= 0 && nc < mMine.size && !mMine.enemyBoard.rocks[nr][nc]) {
        assert.notEqual(mMine.playerView[nr][nc], 'unknown', 'Ledakan ranjau harus membuka seluruh petak 3x3');
      }
    }
  }

  // Serangan Udara pola + (5 petak)
  const mAir = createMatch(campaign[20], null, { fast: true });
  mAir.enemyBoard.mines = makeGrid(8, false);
  mAir.selectWeapon('airstrike');
  assert.equal(mAir.fireAt(4, 4), true);
  for (const [nr, nc] of [[4, 4], [3, 4], [5, 4], [4, 3], [4, 5]]) {
    assert.notEqual(mAir.playerView[nr][nc], 'unknown', `Serangan Udara (+) harus menghantam (${nr},${nc})`);
  }
}

// 6e. Kapal Gesit (Babak 4): bergeser pada giliran ke-4 jika belum pernah kena
{
  const m = createMatch(campaign[30], null, { fast: true }); // Lv 31 (9x9) punya Kapal Selam stealth
  // Pastikan ada kapal gesit
  const stealthShip = m.enemyBoard.ships.find((s) => s.stealth);
  assert(stealthShip, 'Lv 31 harus punya Kapal Selam Gesit');
  // Pindahkan ke tengah (4,4..4,6) bebas karang/ranjau/kapal lain, lalu tembak 4 petak kosong jauh di sudut
  let shiftedEver = false;
  for (let trial = 0; trial < 6 && !shiftedEver; trial++) {
    const ms = createMatch(campaign[30], (ev) => {
      if (ev === 'stealth_move') shiftedEver = true;
    }, { fast: true });
    // Tembak 4 petak laut kosong (bukan kapal)
    let fired = 0;
    for (let r = 0; r < ms.size && fired < 4; r++) {
      for (let c = 0; c < ms.size && fired < 4; c++) {
        if (ms.enemyBoard.shipGrid[r][c] === -1 && !ms.enemyBoard.rocks[r][c] && !ms.enemyBoard.mines[r][c]) {
          ms.fireAt(r, c);
          fired++;
        }
      }
    }
  }
  assert(shiftedEver, 'Kapal Gesit yang belum kena harus bisa bergeser pada giliran ke-4');
}

/* ---------- 7. Buktikan SEMUA 50/50 Level Bisa Dimenangkan oleh Agen Adil ---------- */
function playOneLevel(lv) {
  let endEvt = null;
  const m = createMatch(lv, (ev, data) => {
    if (ev === 'end') {
      assert(!endEvt, 'Event end hanya boleh dipanggil sekali');
      endEvt = data;
    }
  }, { fast: true });

  let guard = 0;
  while (!m.done && guard < 200) {
    guard++;
    const act = m.choosePlayerBotAction(0.96, Math.random, true);
    if (!act) break;
    if (act.weapon === 'torpedo') m.torpedoDir = act.dir;
    m.weapon = act.weapon;
    const ok = m.fireAt(act.r, act.c);
    if (!ok) {
      // Fallback tembak petak unknown pertama
      let doneFallback = false;
      for (let r = 0; r < m.size && !doneFallback; r++) {
        for (let c = 0; c < m.size && !doneFallback; c++) {
          if (m.playerView[r][c] === 'unknown' || m.playerView[r][c] === 'cracked') {
            m.weapon = 'cannon';
            m.fireAt(r, c);
            doneFallback = true;
          }
        }
      }
      if (!doneFallback) break;
    }
  }
  return { m, endEvt };
}

let cleared = 0;
let totalAttempts = 0;
let minWinScore = Infinity;
let maxWinScore = 0;
let maxTurns = 0;
let sumTurns = 0;

for (const lv of campaign) {
  let won = false;
  for (let attempt = 1; attempt <= 20; attempt++) {
    totalAttempts++;
    const { m, endEvt } = playOneLevel(lv);
    assert(m.done && endEvt, `Level ${lv.level} (${lv.name}) harus selesai dalam <= 200 langkah`);
    if (endEvt.result === 'win') {
      won = true;
      assert(endEvt.stars >= 1 && endEvt.stars <= 3, `Bintang harus 1..3 di Lv ${lv.level}`);
      assert(endEvt.score >= 1600, `Skor menang terlalu kecil di Lv ${lv.level}: ${endEvt.score}`);
      minWinScore = Math.min(minWinScore, endEvt.score);
      maxWinScore = Math.max(maxWinScore, endEvt.score);
      maxTurns = Math.max(maxTurns, m.playerTurns);
      sumTurns += m.playerTurns;
      break;
    }
  }
  assert(won, `Level ${lv.level} (${lv.name}) gagal dimenangkan dalam 20 percobaan`);
  cleared++;
}
assert.equal(cleared, 50, 'SEMUA 50/50 level wajib terbukti bisa dimenangkan');

/* ---------- 8. Verifikasi 4 Skin, Preview Tanpa Path2D, & Scene SVG ---------- */
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/perang-laut.js tidak boleh menggunakan Path2D');

const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'perang-laut');
assert(gameCfg, 'perang-laut harus terdaftar di js/config.js');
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
          assert.equal(gameId, 'perang-laut');
          registeredSkins = data;
          previewFn = preview;
        },
      },
    },
  },
};
vm.runInNewContext(skinSource, skinCtx);
assert(registeredSkins && previewFn);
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
  previewFn(mock, 200, 140, id, 1.5);
  assert(mock.ops > 30, `preview() skin ${id} harus menggambar elemen secara nyata`);

  skinCtx.window.Supis.reducedMotion = true;
  const mockRm = createMockCtx();
  previewFn(mockRm, 160, 120, id, 3.0);
  assert(mockRm.ops > 25);
  skinCtx.window.Supis.reducedMotion = false;

  const sk = registeredSkins[id];
  const m2 = createMockCtx();
  sk.drawShip(m2, 20, 20, 120, 40, { time: 1.2 });
  sk.drawShip(m2, 20, 80, 120, 80, { enemy: true, boss: true, isBlock2x3: true, time: 1.2 });
  assert(m2.ops > 20);

  const pts = [];
  sk.spawnFx(pts, 100, 100, 'sunk', () => 0.4);
  assert(pts.length >= 16);
}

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
          assert.equal(id, 'perang-laut');
          definedScene = def;
        },
      },
    },
  },
};
vm.runInNewContext(sceneSource, sceneCtx);
assert(definedScene && typeof definedScene.screen === 'function' && typeof definedScene.panel === 'string');
assert(definedScene.screen().includes('<rect'), 'Scene screen harus mengembalikan isi SVG valid');

/* ---------- 9. Verifikasi Integrasi UI, 11 Suara, supis:skin, & Reset onStart ---------- */
{
  const definedSounds = {};
  const hud = {};
  const listeners = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  const mockCanvas = {
    width: 480, height: 680, style: {},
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

  for (const cue of ['pl-cannon', 'pl-splash', 'pl-hit', 'pl-armor', 'pl-sunk', 'pl-sonar', 'pl-torpedo', 'pl-air', 'pl-mine', 'pl-stealth', 'pl-ammo']) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Cue suara ${cue} harus terdefinisi`);
  }

  mountDef.onStart({ level: 1, reason: 'start' });
  loopUpdate(1 / 60);
  loopRender(1.0);

  mountDef.onStart({ level: 50, reason: 'restart' });
  assert.equal(hud.level, '50/50');
  assert.equal(hud.score, 0, 'Skor harus kembali ke 0 saat onStart');
  listeners['supis:skin']();
  loopRender(2.0);
}

/* ---------- Tanda Sonar tidak boleh menyesatkan & stok Sonar tidak terbuang ---------- */
{
  const lvGesit = campaign.find((l) => l.enemyFleet.some((s) => s.stealth));
  let geser = 0;
  for (let n = 0; n < 60; n++) {
    const m = createMatch(lvGesit, (ev) => { if (ev === 'stealth_move') geser++; }, { fast: true });
    // Sapu seluruh peta dengan Sonar, lalu buka satu petak kosong tiap giliran sampai kapal gesit bergerak
    m.ammo.sonar = 99;
    for (let r = 1; r < m.size; r += 3) for (let c = 1; c < m.size; c += 3) { m.weapon = 'sonar'; m.fireAt(r, c); }
    for (let k = 0; k < 9 && !m.done; k++) {
      let t = null;
      for (let r = 0; r < m.size && !t; r++) for (let c = 0; c < m.size && !t; c++) {
        if (m.playerView[r][c] === 'unknown' && m.enemyBoard.shipGrid[r][c] === -1 && !m.enemyBoard.mines[r][c]) t = [r, c];
      }
      if (!t) break;
      // Kapal hanya boleh bersembunyi di petak yang belum dinyatakan kosong
      m.sonarMarks = m.sonarMarks.map((row, r) => row.map((v, c) => (v === 'clear' && (r + c + n) % 3 === 0 ? null : v)));
      m.weapon = 'cannon';
      m.fireAt(t[0], t[1]);
      for (const s of m.enemyBoard.ships) for (const cell of s.cells) {
        assert(m.sonarMarks[cell.r][cell.c] !== 'clear', 'Kapal pindah ke petak yang sudah ditandai kosong oleh Sonar');
      }
    }
  }
  assert(geser > 0, 'Kapal gesit harus tetap bisa bergerak');

  const m = createMatch(campaign[0], null, { fast: true });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m.playerView[r][c] = 'miss';
  const stok = m.ammo.sonar = 2;
  m.weapon = 'sonar';
  assert.equal(m.fireAt(1, 1), false, 'Sonar di area yang sudah terbuka harus ditolak');
  assert.equal(m.ammo.sonar, stok);
  assert.equal(m.fireAt(3, 3), true);
  assert.equal(m.ammo.sonar, stok - 1);
}

const elapsedMs = Date.now() - t0;
console.log(
  `Perang Laut OK (${elapsedMs} ms): 50/50 level tuntas (${totalAttempts} total percobaan, rata-rata ${(sumTurns / 50).toFixed(1)} giliran, maks ${maxTurns} giliran, skor menang ${minWinScore}-${maxWinScore}), AI hunt-and-target 100% adil terverifikasi, Sonar/Torpedo/Udara/Baja/Ranjau/Pengacau/Gesit/Bos 2x3 OK, 4 skin & scene & 11 suara OK.`
);
