/* node tests/solitaire-istana.js
   Pengujian Node murni (< 20 detik) untuk Solitaire Istana:
   - Larangan tanda pisah panjang, placeholder ISI, dan Path2D
   - Pembagian 52 kartu standar tanpa duplikat (7 kolom 1..7 + 24 stok)
   - Aturan Klondike resmi: Tableau berselang warna menurun, Raja di kolom kosong,
     Fondasi A->K sejenis, Ambil 1 (Lv 1-30) & Ambil 3 (Lv 31-50) + Recycle
   - BUKTI 50/50 BABAK memakai 50 seed tersimpan unik & SEMUA 50/50 BISA DITAMATKAN solver!
   - Undo penuh, Hint strategis, Auto-Complete sampai menang, & deteksi Buntu (No More Moves)
   - ANTI-POMPA SKOR: recycle, pindah bolak-balik tableau, keluar-masuk fondasi, & undo = 0 poin tambahan
   - Evolusi pemugaran Istana Nusantara 5 tahap (0..50)
   - Determinisme Battle Seed + solvabilitas permutasi simetris
   - Perbedaan nyata AI Bot easy / medium / hard
   - 4 skin cocok config.js + preview() tanpa Path2D, scene SVG, suara, supis:skin, & reset onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const t0 = Date.now();
const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/solitaire-istana.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/solitaire-istana.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/solitaire-istana.js'), 'utf8');
const cssSource = fs.readFileSync(path.join(rootDir, 'css/games/solitaire-istana.css'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/solitaire-istana.html'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');

/* ---------- 1. Cek aturan keras & sintaks dasar ---------- */
for (const [label, src] of [
  ['js/games/solitaire-istana.js', gameSource],
  ['js/skins/solitaire-istana.js', skinSource],
  ['js/scenes/solitaire-istana.js', sceneSource],
  ['css/games/solitaire-istana.css', cssSource],
  ['games/solitaire-istana.html', htmlSource],
]) {
  assert(!/[—–]/.test(src), `${label} tidak boleh memakai tanda pisah panjang`);
}
assert(!/\bISI\b/.test(htmlSource), 'Semua placeholder ISI di games/solitaire-istana.html harus diganti');
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/solitaire-istana.js tidak boleh memakai Path2D');
assert(!/\bPath2D\b/.test(gameSource), 'js/games/solitaire-istana.js tidak boleh memakai Path2D');

/* ---------- 2. Muat logika murni Solitaire Istana ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di solitaire-istana.js');

const sim = vm.runInNewContext(
  logicPart +
    '\nreturn { W, H, CARD_W, CARD_H, LEVEL_SEEDS, PALACE_STAGES, campaign, cardSuit, cardRank, cardIsRed, getPalaceStage, dealFromSeed, createBattleDeal, canPlaceOnFoundation, canPlaceOnTableau, detectDeadlock, createGame, solveLevel, chooseBotMove }; })()',
  { Math, Uint8Array }
);

const {
  W, H, CARD_W, CARD_H, LEVEL_SEEDS, PALACE_STAGES, campaign,
  cardSuit, cardRank, cardIsRed, getPalaceStage,
  dealFromSeed, createBattleDeal, canPlaceOnFoundation, canPlaceOnTableau,
  detectDeadlock, createGame, solveLevel, chooseBotMove,
} = sim;

function seededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- 3. Verifikasi 52 Kartu, 50 Babak, dan 50 Seed Unik ---------- */
{
  assert.equal(W, 480);
  assert.equal(H, 680);
  assert.equal(CARD_W, 63);
  assert.equal(CARD_H, 90);
  assert.equal(LEVEL_SEEDS.length, 50, 'Harus ada tepat 50 seed tersimpan');
  assert.equal(new Set(LEVEL_SEEDS).size, 50, 'Ke-50 seed harus unik semua');
  assert.equal(campaign.length, 50, 'Campaign harus tepat 50 babak');

  for (let i = 0; i < 50; i++) {
    const lv = campaign[i];
    assert.equal(lv.level, i + 1);
    assert.equal(lv.drawCount, i < 30 ? 1 : 3, `Lv ${lv.level} harus Ambil ${i < 30 ? 1 : 3}`);
    assert.equal(lv.isBoss, (i + 1) % 10 === 0, `Bos harus di 10/20/30/40/50`);
  }

  // Cek distribusi 52 kartu lengkap tanpa duplikat
  const g = createGame(campaign[0]);
  const ids = new Set();
  for (let c = 0; c < 7; c++) {
    assert.equal(g.tableau[c].length, c + 1, `Kolom ${c} harus berisi ${c + 1} kartu`);
    for (let r = 0; r <= c; r++) {
      const card = g.tableau[c][r];
      assert.equal(card.faceUp, r === c, 'Hanya kartu teratas tiap kolom yang terbuka di awal');
      ids.add(card.id);
    }
  }
  assert.equal(g.stock.length, 24, 'Stok awal harus tepat 24 kartu');
  assert.equal(g.waste.length, 0);
  for (const c of g.stock) {
    assert.equal(c.faceUp, false);
    ids.add(c.id);
  }
  assert.equal(ids.size, 52, 'Total harus tepat 52 kartu unik (0..51)');
}

/* ---------- 4. Aturan Resmi Klondike: Tableau, Fondasi, Draw 1, Draw 3 & Recycle ---------- */
{
  // Card ID helper: suit 0=♠(H), 1=♥(M), 2=♣(H), 3=♦(M), rank 1..13
  const cid = (suit, rank) => suit * 13 + (rank - 1);

  const customDeal = {
    tableau: [
      [{ id: cid(0, 1), faceUp: true }],                           // A♠
      [{ id: cid(1, 7), faceUp: false }, { id: cid(0, 6), faceUp: true }], // 7♥(tutup), 6♠
      [{ id: cid(1, 7), faceUp: true }],                           // dummy -> ganti ke 7♦
      [],                                                          // kosong
      [{ id: cid(0, 13), faceUp: true }],                          // K♠
      [{ id: cid(1, 5), faceUp: true }],                           // 5♥
      [{ id: cid(2, 5), faceUp: true }],                           // 5♣
    ],
    foundations: [[], [], [], []],
    stock: [
      { id: cid(3, 1), faceUp: false }, // bawah
      { id: cid(3, 2), faceUp: false },
      { id: cid(3, 3), faceUp: false },
      { id: cid(3, 4), faceUp: false }, // atas (diambil duluan)
    ],
    waste: [],
  };
  customDeal.tableau[2] = [{ id: cid(3, 7), faceUp: true }]; // 7♦ merah

  const g1 = createGame(campaign[0], { customDeal: JSON.parse(JSON.stringify(customDeal)) });

  // Kolom kosong hanya boleh Raja (K)
  assert.equal(g1.moveTableauToTableau(1, 1, 3), false, 'Kartu 6♠ tidak boleh masuk kolom kosong');
  assert.equal(g1.moveTableauToTableau(4, 0, 3), true, 'Raja K♠ boleh masuk kolom kosong');

  // Tableau: berselang warna menurun (5♥ merah di atas 6♠ hitam sah, 5♣ hitam di atas 6♠ hitam ditolak)
  assert.equal(g1.moveTableauToTableau(6, 0, 1), false, '5♣ (hitam) tidak boleh di atas 6♠ (hitam)');
  assert.equal(g1.moveTableauToTableau(5, 0, 1), true, '5♥ (merah) boleh di atas 6♠ (hitam)');

  // Pindah tumpukan urutan [6♠, 5♥] ke atas 7♦ (merah) sah & membuka kartu tertutup 7♥ di kolom 1!
  assert.equal(g1.moveTableauToTableau(1, 1, 2), true, 'Urutan [6♠, 5♥] sah pindah ke atas 7♦');
  assert.equal(g1.tableau[1][0].faceUp, true, 'Kartu tertutup di bawahnya harus terbuka otomatis');
  assert.equal(g1.tableau[2].length, 3);

  // Fondasi: As masuk fondasi kosong -> sah; kartu selain As ke fondasi kosong -> ditolak
  assert.equal(g1.moveTableauToFoundation(6, 0), false, '5♣ tidak boleh masuk fondasi kosong');
  assert.equal(g1.moveTableauToFoundation(0, 0), true, 'A♠ sah masuk fondasi');

  // Draw 1 & Recycle urutan terjaga
  assert.equal(g1.drawStock(), true);
  assert.equal(g1.waste.length, 1);
  assert.equal(g1.waste[0].id, cid(3, 4), 'Draw 1 mengambil kartu teratas stok (4♦)');
  g1.drawStock(); g1.drawStock(); g1.drawStock();
  assert.equal(g1.stock.length, 0);
  assert.equal(g1.waste.length, 4);
  assert.equal(g1.drawStock(), true, 'Recycle harus mengembalikan buangan ke stok');
  assert.equal(g1.stock.length, 4);
  assert.equal(g1.waste.length, 0);
  g1.drawStock();
  assert.equal(g1.waste[0].id, cid(3, 4), 'Urutan kartu setelah recycle harus tetap persis sama');

  // Draw 3 (Lv 31)
  const g3 = createGame(campaign[30], { customDeal: JSON.parse(JSON.stringify(customDeal)) });
  assert.equal(g3.drawCount, 3);
  assert.equal(g3.drawStock(), true);
  assert.equal(g3.waste.length, 3, 'Draw 3 harus mengambil tepat 3 kartu sekaligus');
  assert.equal(g3.stock.length, 1);
  assert.equal(g3.waste[2].id, cid(3, 2), 'Kartu ke-3 yang diambil berada di puncak buangan');
  assert.equal(g3.drawStock(), true);
  assert.equal(g3.waste.length, 4, 'Sisa 1 kartu tetap terambil bersih');
}

/* ---------- 5. ANTI-POMPA SKOR & UNDO PENUH ---------- */
{
  const cid = (suit, rank) => suit * 13 + (rank - 1);
  const g = createGame(campaign[0], {
    customDeal: {
      tableau: [
        [{ id: cid(0, 1), faceUp: true }], // A♠
        [{ id: cid(0, 2), faceUp: true }], // 2♠
        [{ id: cid(1, 3), faceUp: true }], // 3♥
        [{ id: cid(3, 3), faceUp: true }], // 3♦
        [{ id: cid(2, 4), faceUp: true }], // 4♣
        [],
        [],
      ],
      foundations: [[], [], [], []],
      stock: [{ id: cid(1, 9), faceUp: false }, { id: cid(2, 9), faceUp: false }],
      waste: [],
    },
  });

  // Naik A♠ ke fondasi (+30), lalu 2♠ ke fondasi (+32)
  assert.equal(g.moveTableauToFoundation(0, 0), true);
  const scoreAfterA = g.score;
  assert.equal(scoreAfterA, 30);
  assert.equal(g.moveTableauToFoundation(1, 0), true);
  const scoreAfter2 = g.score;
  assert(scoreAfter2 > scoreAfterA);

  // Tarik 2♠ dari fondasi ke atas 3♥, lalu naikkan lagi ke fondasi berkali-kali -> HARUS 0 poin tambahan!
  for (let rep = 0; rep < 5; rep++) {
    assert.equal(g.moveFoundationToTableau(0, 2), true);
    assert.equal(g.moveTableauToFoundation(2, 0), true);
  }
  assert.equal(g.score, scoreAfter2, 'Keluar-masuk fondasi DILARANG memompa skor!');

  // Pindah 2♠ bolak-balik antara 3♥ dan 3♦ -> HARUS 0 poin tambahan!
  assert.equal(g.moveFoundationToTableau(0, 2), true);
  for (let rep = 0; rep < 6; rep++) {
    assert.equal(g.moveTableauToTableau(2, 1, 3), true);
    assert.equal(g.moveTableauToTableau(3, 1, 2), true);
  }
  assert.equal(g.score, scoreAfter2, 'Pindah bolak-balik tableau DILARANG memompa skor!');

  // Recycle stok berkali-kali -> HARUS 0 poin tambahan!
  for (let rep = 0; rep < 9; rep++) g.drawStock();
  assert.equal(g.score, scoreAfter2, 'Ambil & recycle stok DILARANG memompa skor!');

  // Undo & ulangi aksi -> tidak boleh memompa skor!
  const beforeUndoMoves = g.moves;
  while (g.history.length > 0) assert.equal(g.undo(), true);
  assert.equal(g.score, 0, 'Undo penuh harus mengembalikan skor ke 0');
  assert.equal(g.moves, 0);
  assert.equal(g.foundations[0].length, 0);
  assert(beforeUndoMoves > 10);
  assert.equal(g.moveTableauToFoundation(0, 0), true);
  assert.equal(g.score, 30, 'Ulangi setelah Undo tetap hanya memberi poin normal (30)');
}

/* ---------- 6. BUKTI 50/50 BABAK BISA DITAMATKAN SOLVER TANPA CURANG! ---------- */
{
  let solvedCount = 0;
  let minScore = Infinity;
  let maxScore = 0;
  for (let i = 0; i < 50; i++) {
    const lv = campaign[i];
    const res = solveLevel(lv, 450);
    assert.equal(res.solved, true, `Level ${lv.level} (seed ${lv.seed}, Draw ${lv.drawCount}) WAJIB bisa ditamatkan solver!`);
    assert.equal(res.foundationCount, 52, `Level ${lv.level} harus berakhir dengan 52/52 kartu di fondasi`);
    assert(res.stars >= 1 && res.stars <= 3, `Bintang Level ${lv.level} harus 1..3`);
    assert(res.score >= 1800 && res.score <= 3600, `Skor kemenangan Level ${lv.level} (${res.score}) harus wajar untuk gold (1.800-3.600)`);
    solvedCount++;
    minScore = Math.min(minScore, res.score);
    maxScore = Math.max(maxScore, res.score);
  }
  assert.equal(solvedCount, 50);
  console.log(`  [ok] 50/50 babak (30 Ambil-1 + 20 Ambil-3) 100% ditamatkan solver (skor ${minScore}..${maxScore})`);
}

/* ---------- 7. Hint, Auto-Complete, dan Deteksi Buntu (No More Moves) ---------- */
{
  // Hint pada posisi awal Lv 1 selalu memberikan langkah sah
  const gHint = createGame(campaign[0]);
  const hint = gHint.getHint();
  assert(hint !== null, 'Hint harus tersedia di awal permainan');
  assert.equal(gHint.applyMoveObj(hint), true, 'Langkah yang disarankan Hint harus 100% legal');

  // Auto-Complete saat semua kartu terbuka di tableau dan stok kosong
  const cid = (suit, rank) => suit * 13 + (rank - 1);
  const f0 = [], f1 = [], f2 = [], f3 = [];
  for (let r = 1; r <= 12; r++) {
    f0.push(cid(0, r));
    f1.push(cid(1, r));
    f2.push(cid(2, r));
    f3.push(cid(3, r));
  }
  const gAuto = createGame(campaign[0], {
    customDeal: {
      tableau: [
        [{ id: cid(0, 13), faceUp: true }],
        [{ id: cid(1, 13), faceUp: true }],
        [{ id: cid(2, 13), faceUp: true }],
        [{ id: cid(3, 13), faceUp: true }],
        [], [], [],
      ],
      foundations: [f0, f1, f2, f3],
      stock: [],
      waste: [],
    },
  });
  assert.equal(gAuto.canAutoComplete(), true, 'Auto-Complete harus siap saat semua kartu terbuka');
  let guard = 0;
  while (!gAuto.done && guard++ < 10) gAuto.stepAutoComplete();
  assert.equal(gAuto.won, true, 'Auto-Complete harus menuntaskan papan sampai menang');
  assert.equal(gAuto.foundationCount(), 52);

  // Deteksi Buntu (No More Moves): semua kartu hitam tanpa As dan tanpa kolom kosong -> benar-benar buntu!
  const gDead = createGame(campaign[0], {
    customDeal: {
      tableau: [
        [{ id: cid(0, 3), faceUp: true }],  // 3♠ hitam
        [{ id: cid(0, 5), faceUp: true }],  // 5♠ hitam
        [{ id: cid(0, 7), faceUp: true }],  // 7♠ hitam
        [{ id: cid(0, 9), faceUp: true }],  // 9♠ hitam
        [{ id: cid(2, 4), faceUp: true }],  // 4♣ hitam
        [{ id: cid(2, 6), faceUp: true }],  // 6♣ hitam
        [{ id: cid(2, 8), faceUp: true }],  // 8♣ hitam
      ],
      foundations: [[], [], [], []],
      stock: [{ id: cid(2, 10), faceUp: false }, { id: cid(0, 11), faceUp: false }],
      waste: [],
    },
  });
  assert.equal(detectDeadlock(gDead, 1), true, 'Posisi buntu total harus terdeteksi');
  gDead.drawStock();
  assert.equal(gDead.deadlocked, true, 'Status deadlocked harus aktif setelah langkah buntu');

  // Bukan buntu bila ada kartu di stok yang nanti bisa turun (mis. As di bawah stok)
  const gAlive = createGame(campaign[0], {
    customDeal: {
      tableau: [
        [{ id: cid(0, 5), faceUp: true }],
        [{ id: cid(0, 7), faceUp: true }],
        [], [], [], [], [],
      ],
      foundations: [[], [], [], []],
      stock: [{ id: cid(0, 1), faceUp: false }, { id: cid(3, 10), faceUp: false }],
      waste: [],
    },
  });
  assert.equal(detectDeadlock(gAlive, 1), false, 'Papan dengan As tersembunyi di stok TIDAK boleh dianggap buntu');
}

/* ---------- 8. Evolusi Istana 5 Tahap & Determinisme Battle Seed ---------- */
{
  assert.equal(PALACE_STAGES.length, 5);
  assert.equal(getPalaceStage(0).stage, 1);
  assert.equal(getPalaceStage(9).stage, 1);
  assert.equal(getPalaceStage(10).stage, 2);
  assert.equal(getPalaceStage(20).stage, 3);
  assert.equal(getPalaceStage(30).stage, 4);
  assert.equal(getPalaceStage(40).stage, 5);
  assert.equal(getPalaceStage(50).stage, 5);

  // Battle seed: dua pemain dengan PRNG sama mendapat pembagian IDENTIK & 100% bisa diselesaikan!
  for (const drawCount of [1, 3]) {
    const b1 = createBattleDeal(drawCount, seededRng(98765 + drawCount));
    const b2 = createBattleDeal(drawCount, seededRng(98765 + drawCount));
    assert.deepEqual(b1.deal, b2.deal, `Pembagian Battle Draw-${drawCount} harus 100% identik untuk seed sama`);

    // Buktikan deal hasil permutasi simetris Battle tetap 100% solvable!
    const testDef = Object.assign({}, campaign[drawCount === 3 ? 30 : 0], { seed: b1.seed });
    const gBattle = createGame(testDef, { customDeal: b1.deal });
    let steps = 0;
    while (!gBattle.done && steps < 450) {
      const mv = gBattle.getHint();
      if (!mv || !gBattle.applyMoveObj(mv)) break;
      steps++;
    }
    assert.equal(gBattle.won, true, `Deal Battle Draw-${drawCount} (seed ${b1.seed}) harus tetap 100% solvable!`);
  }
}

/* ---------- 9. Perbedaan Nyata AI Bot easy / medium / hard ---------- */
{
  function runBotTimed(aiLevel, totalSeconds) {
    const g = createGame(campaign[0]);
    const rand = seededRng(2026);
    let t = 0;
    while (!g.done && t < totalSeconds) {
      const dt = aiLevel === 'easy'
        ? 1.3 + rand() * 0.6
        : aiLevel === 'medium'
          ? 0.55 + rand() * 0.3
          : 0.2 + rand() * 0.14;
      t += dt;
      if (t > totalSeconds) break;
      const mv = chooseBotMove(g, aiLevel, rand);
      if (!mv) break;
      if (mv.type === 'auto') {
        while (!g.done && g.stepAutoComplete()) {}
        break;
      }
      g.applyMoveObj(mv);
    }
    return { score: g.score, won: g.won, found: g.foundationCount() };
  }

  const resEasy = runBotTimed('easy', 30);
  const resMed = runBotTimed('medium', 30);
  const resHard = runBotTimed('hard', 30);
  assert(resEasy.score > 0, `Bot easy harus mencetak skor > 0 (dapat ${resEasy.score})`);
  assert(resMed.score > resEasy.score, `Bot medium (${resMed.score}) harus unggul di atas easy (${resEasy.score})`);
  assert(resHard.score > resMed.score, `Bot hard (${resHard.score}) harus unggul di atas medium (${resMed.score})`);
  console.log(`  [ok] Bot 30 detik: easy=${resEasy.score} (${resEasy.found}/52), medium=${resMed.score} (${resMed.found}/52), hard=${resHard.score} (${resHard.found}/52)`);
}

/* ---------- 10. 4 Skin + preview(), Scene SVG, Suara, supis:skin, & Reset onStart ---------- */
{
  // Cocokkan daftar skin dengan js/config.js
  const cfgSandbox = { window: {} };
  vm.runInNewContext(configSource, cfgSandbox);
  const cfgGame = (cfgSandbox.window.Supis.allGames || cfgSandbox.window.Supis.games).find((g) => g.id === 'solitaire-istana');
  assert(cfgGame, 'solitaire-istana harus terdaftar di js/config.js');
  const expectedSkins = Array.from(cfgGame.skins, (s) => s.id);
  assert.deepEqual(expectedSkins, ['dasar', 'perak', 'safir', 'mahkota']);

  // Uji semua 4 skin + preview() dengan mock Canvas2D
  function makeMockCtx() {
    const calls = [];
    const grad = { addColorStop() {} };
    return new Proxy({ calls }, {
      get(target, prop) {
        if (prop === 'calls') return calls;
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad;
        return (...args) => { calls.push(prop); };
      },
      set() { return true; },
    });
  }

  let definedData = null;
  let definedPreview = null;
  const skinWin = {
    Supis: {
      reducedMotion: false,
      skins: {
        define(id, data, preview) {
          assert.equal(id, 'solitaire-istana');
          definedData = data;
          definedPreview = preview;
        },
      },
    },
  };
  vm.runInNewContext(skinSource, { window: skinWin, Math });
  assert(definedData && definedPreview, 'skins.define harus dipanggil');

  for (const sid of expectedSkins) {
    assert(definedData[sid], `Skin ${sid} harus terdefinisi`);
    const c1 = makeMockCtx();
    definedPreview(c1, 180, 130, sid, 1.2);
    assert(c1.calls.length > 30, `preview() skin ${sid} harus menggambar lengkap`);

    const c2 = makeMockCtx();
    definedData[sid].drawCardFace(c2, 10, 10, 63, 90, 1, 13, 0.5, {});
    definedData[sid].drawCardBack(c2, 10, 10, 63, 90, 0.5, {});
    assert(c2.calls.length > 20, `drawCardFace/Back skin ${sid} harus berjalan mulus`);

    const parts = [];
    const rgs = [];
    definedData[sid].spawnFx(parts, rgs, 100, 100, sid === 'safir' ? 'flip' : 'complete', seededRng(7));
    assert(parts.length > 0, `spawnFx skin ${sid} harus menghasilkan partikel`);
  }

  // Cek aman saat reducedMotion = true
  skinWin.Supis.reducedMotion = true;
  for (const sid of expectedSkins) {
    definedPreview(makeMockCtx(), 180, 130, sid, 2.5);
  }

  // Uji Scene SVG
  let sceneEntry = null;
  const sceneWin = {
    Supis: {
      scenes: {
        kit: {
          WIDE: 'x="-120" y="-75" width="440" height="300"',
          at: (pts, d) => pts.map(([x, y]) => `<g transform="translate(${x} ${y})">${d}</g>`).join(''),
          buttons: (list) => list.map(([x, c]) => `<ellipse cx="${x}" cy="13" fill="${c}"/>`).join(''),
        },
        define(id, obj) {
          assert.equal(id, 'solitaire-istana');
          sceneEntry = obj;
        },
      },
    },
  };
  vm.runInNewContext(sceneSource, { window: sceneWin });
  assert(sceneEntry && typeof sceneEntry.screen === 'function' && typeof sceneEntry.panel === 'string');
  const svgBody = sceneEntry.screen();
  assert(svgBody.includes('class="mv"'), 'Scene SVG harus memiliki elemen animasi .mv');
  assert(sceneEntry.panel.includes('ellipse'), 'Panel scene harus memiliki tombol');

  // Cek kontrak integrasi di sumber game
  assert(gameSource.includes("addEventListener('supis:skin'"), 'Game wajib mendengar event supis:skin');
  assert(gameSource.includes('Supis.reducedMotion'), 'Game wajib menghormati Supis.reducedMotion');
  assert(gameSource.includes('shell.bot('), 'Game wajib memasang shell.bot');
  assert(gameSource.includes('onStart('), 'Game wajib menyetel ulang state di onStart');
  assert(gameSource.includes("sound.define("), 'Game wajib mendaftarkan suara kartu');
}

const ms = Date.now() - t0;
assert(ms < 20000, `Pengujian Node terlalu lambat: ${ms}ms`);
console.log(`SEMUA UJI SOLITAIRE ISTANA LULUS 100% dalam ${ms}ms!`);
