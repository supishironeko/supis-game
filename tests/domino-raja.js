/* node tests/domino-raja.js
   Pengujian otomatis Node murni (< 20 detik) untuk Domino Raja:
   - Larangan tanda pisah panjang, placeholder ISI, dan Path2D
   - 28 kartu domino lengkap tanpa duplikat, dibagi 7 kartu x 4 pemain
   - Aturan jalan, lewat HANYA jika tidak ada langkah sah, Buka Balak 6
   - Gaple / Buntu (4 lewat beruntun -> hitung sisa titik), solo & berpasangan 2v2
   - Bonus Tutup Balak 2x, Tutup Dua Sisi 2x, dan Balak Dua Sisi 3x
   - Pembuktian AI 100% ADIL tidak mengintip tangan lawan (sensor tangan lain = null)
     serta membaca kartu lewat lawan & kerja sama rekan
   - Tata letak ular berbelok 1..28 kartu selalu muat 100% di kotak meja tanpa tumpang tindih
   - Benih deterministik untuk battle & perbedaan nyata bot easy / medium / hard
   - 50/50 meja valid unik & SEMUA 50/50 meja terbukti BISA DIMENANGKAN
   - 4 skin cocok config.js + preview(), scene SVG, suara, supis:skin, & reset onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const t0 = Date.now();
const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/domino-raja.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/domino-raja.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/domino-raja.js'), 'utf8');
const cssSource = fs.readFileSync(path.join(rootDir, 'css/games/domino-raja.css'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/domino-raja.html'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');

/* ---------- 1. Cek larangan tanda pisah panjang, ISI, dan Path2D ---------- */
for (const [label, src] of [
  ['js/games/domino-raja.js', gameSource],
  ['js/skins/domino-raja.js', skinSource],
  ['js/scenes/domino-raja.js', sceneSource],
  ['css/games/domino-raja.css', cssSource],
  ['games/domino-raja.html', htmlSource],
]) {
  assert(!/[—–]/.test(src), `${label} tidak boleh memakai tanda pisah panjang`);
}
assert(!/\bISI\b/.test(htmlSource), 'Semua placeholder ISI di games/domino-raja.html harus diganti');
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/domino-raja.js tidak boleh memakai Path2D');

/* ---------- 2. Muat logika murni Domino Raja ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di domino-raja.js');

const sim = vm.runInNewContext(
  logicPart +
    '\nreturn { W, H, TABLE_BOX, CHAPTERS, campaign, createDeck, isDouble, pipSum, handPipSum, nextSeat, partnerSeat, teamOf, getCardSides, getLegalMoves, computeChainLayout, chooseAiMove, createMatch }; })()',
  { Math }
);

const {
  W, H, TABLE_BOX, CHAPTERS, campaign,
  createDeck, isDouble, pipSum, handPipSum, nextSeat, partnerSeat, teamOf,
  getCardSides, getLegalMoves, computeChainLayout, chooseAiMove, createMatch,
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

/* ---------- 3. Verifikasi 28 Kartu Lengkap Tanpa Duplikat & Putaran Kursi ---------- */
{
  const deck = createDeck();
  assert.equal(deck.length, 28, 'Set domino standar harus tepat 28 kartu');
  const keys = new Set();
  let doubleCount = 0;
  for (const c of deck) {
    assert(c.a >= 0 && c.a <= 6 && c.b >= 0 && c.b <= 6 && c.a <= c.b, 'Nilai kartu tidak sah');
    const k = `${c.a}|${c.b}`;
    assert(!keys.has(k), `Kartu duplikat ditemukan: ${k}`);
    keys.add(k);
    if (isDouble(c)) doubleCount++;
  }
  assert.equal(keys.size, 28);
  assert.equal(doubleCount, 7, 'Harus ada tepat 7 kartu balak [0|0]..[6|6]');

  // Putaran Gaple Indonesia: 0 (Bawah) -> 3 (Kanan) -> 2 (Atas) -> 1 (Kiri) -> 0
  assert.equal(nextSeat(0), 3);
  assert.equal(nextSeat(3), 2);
  assert.equal(nextSeat(2), 1);
  assert.equal(nextSeat(1), 0);
  assert.equal(partnerSeat(0), 2);
  assert.equal(partnerSeat(1), 3);
  assert.equal(teamOf(0), 0);
  assert.equal(teamOf(2), 0);
  assert.equal(teamOf(1), 1);
  assert.equal(teamOf(3), 1);

  // Pembagian 7 kartu x 4 pemain mencakup seluruh 28 kartu tanpa duplikat
  const m = createMatch(campaign[0], null, { fast: true });
  const seenIds = new Set();
  for (let s = 0; s < 4; s++) {
    assert.equal(m.hands[s].length, 7, `Kursi ${s} harus mendapat 7 kartu`);
    for (const c of m.hands[s]) seenIds.add(c.id);
  }
  assert.equal(seenIds.size, 28, 'Ke-28 kartu harus terbagi habis ke 4 pemain');
  assert(m.hands[m.turn].some((c) => c.a === 6 && c.b === 6), 'Ronde 1 harus dibuka pemegang [6|6]');
}

/* ---------- 4. Aturan Jalan, Lewat HANYA Jika Buntu, dan Buka Balak 6 ---------- */
{
  const m = createMatch(campaign[0], null, { fast: true });
  m.chain = [{ card: { id: 1, a: 2, b: 5 }, leftVal: 2, rightVal: 5, isDouble: false, seat: 1 }];
  m.leftEnd = 2;
  m.rightEnd = 5;
  m.turn = 0;
  m.phase = 'player_turn';
  m.hands[0] = [{ id: 10, a: 2, b: 6 }, { id: 11, a: 0, b: 1 }];

  // Masih punya langkah sah ([2|6]) -> TIDAK boleh lewat!
  assert.equal(m.canSeatPass(0), false);
  assert.equal(m.passTurn(0), false, 'Pemain DILARANG lewat saat masih punya kartu cocok');

  // Memasang kartu tidak cocok ([0|1]) -> ditolak!
  assert.equal(m.playCard(0, 1, 'left'), false);
  assert.equal(m.playCard(0, 0, 'right'), false, '[2|6] tidak cocok di ujung kanan 5');

  // Memasang kartu cocok ([2|6]) di sisi kiri -> sah, ujung kiri jadi 6!
  assert.equal(m.playCard(0, 0, 'left'), true);
  assert.equal(m.leftEnd, 6);
  assert.equal(m.rightEnd, 5);

  // Sekarang uji saat benar-benar tidak punya langkah sah -> lewat diterima & mencatat passedMask
  m.turn = 0;
  m.phase = 'player_turn';
  m.hands[0] = [{ id: 11, a: 0, b: 1 }]; // ujung 6 dan 5, tidak cocok!
  assert.equal(m.canSeatPass(0), true);
  assert.equal(m.passTurn(0), true, 'Lewat harus diterima saat tidak ada langkah sah');
  assert((m.passedMask[0] & (1 << 6)) !== 0 && (m.passedMask[0] & (1 << 5)) !== 0, 'Ujung yang dilewati harus tercatat publik');

  // Uji Buka Balak 6 (Lv 11)
  const lvOpen6 = campaign[10];
  assert.equal(lvOpen6.openSix, true);
  const m6 = createMatch(lvOpen6, null, { fast: true });
  const starter = m6.turn;
  const nonSixIdx = m6.hands[starter].findIndex((c) => !(c.a === 6 && c.b === 6));
  const sixIdx = m6.hands[starter].findIndex((c) => c.a === 6 && c.b === 6);
  assert(sixIdx >= 0, 'Pemain pembuka Buka 6-6 harus memegang [6|6]');
  m6.phase = starter === 0 ? 'player_turn' : 'ai_think';
  assert.equal(m6.playCard(starter, nonSixIdx, 'center'), false, 'Aturan Buka 6-6 wajib menolak kartu selain [6|6]');
  assert.equal(m6.playCard(starter, sixIdx, 'center'), true, 'Aturan Buka 6-6 menerima [6|6]');
}

/* ---------- 5. Gaple / Buntu (4 Lewat Beruntun -> Hitung Pip) Solo & Berpasangan ---------- */
{
  // Solo Buntu
  let roundEvt = null;
  const m = createMatch(campaign[0], (ev, d) => { if (ev === 'round_end') roundEvt = d; }, { fast: true });
  m.chain = [{ card: { id: 99, a: 6, b: 6 }, leftVal: 6, rightVal: 6, isDouble: true, seat: 1 }];
  m.leftEnd = 6;
  m.rightEnd = 6;
  m.hands = [
    [{ id: 1, a: 0, b: 1 }], // 1 pip (Kamu - terkecil!)
    [{ id: 2, a: 2, b: 3 }], // 5 pip
    [{ id: 3, a: 4, b: 5 }], // 9 pip
    [{ id: 4, a: 3, b: 4 }], // 7 pip
  ];
  m.turn = 0;
  m.phase = 'player_turn';
  m.consecutivePasses = 0;

  assert.equal(m.passTurn(0), true);
  assert.equal(m.passTurn(3), true);
  assert.equal(m.passTurn(2), true);
  assert.equal(m.passTurn(1), true);
  assert(roundEvt && roundEvt.reason === 'buntu', '4 lewat beruntun harus memicu Gaple Buntu');
  assert.equal(roundEvt.winnerSeat, 0, 'Pemilik sisa titik terkecil (1 pip) harus menang buntu');
  assert(roundEvt.roundPoints > 0);

  // Berpasangan 2v2 Buntu (Tim Kamu: 0+2 = 3+2 = 5 pip vs Tim Lawan: 1+3 = 4+5 = 9 pip)
  let pairEvt = null;
  const lvPair = campaign[4]; // Lv 5 mode pair
  assert.equal(lvPair.mode, 'pair');
  const mp = createMatch(lvPair, (ev, d) => { if (ev === 'round_end') pairEvt = d; }, { fast: true });
  mp.chain = [{ card: { id: 99, a: 6, b: 6 }, leftVal: 6, rightVal: 6, isDouble: true, seat: 1 }];
  mp.leftEnd = 6;
  mp.rightEnd = 6;
  mp.hands = [
    [{ id: 1, a: 1, b: 2 }], // 3
    [{ id: 2, a: 2, b: 2 }], // 4
    [{ id: 3, a: 0, b: 2 }], // 2 -> Tim 0 total 5
    [{ id: 4, a: 2, b: 3 }], // 5 -> Tim 1 total 9
  ];
  mp.turn = 0;
  mp.phase = 'player_turn';
  mp.consecutivePasses = 0;
  mp.passTurn(0); mp.passTurn(3); mp.passTurn(2); mp.passTurn(1);
  assert(pairEvt && pairEvt.reason === 'buntu');
  assert.equal(pairEvt.winnerTeam, 0, 'Tim Kamu (5 pip vs 9 pip) harus menang buntu 2v2');
  assert.equal(pairEvt.playerWonRound, true);
}

/* ---------- 6. Bonus Tutup Balak (2x), Tutup Dua Sisi (2x), & Balak Dua Sisi (3x) ---------- */
{
  const testClose = (lastCard, leftEnd, rightEnd, expectedType, expectedMinMult) => {
    let evt = null;
    const m = createMatch(campaign[0], (ev, d) => { if (ev === 'round_end') evt = d; }, { fast: true });
    m.targetPoints = 999;
    m.chain = [{ card: { id: 90, a: leftEnd, b: rightEnd }, leftVal: leftEnd, rightVal: rightEnd, isDouble: leftEnd === rightEnd, seat: 1 }];
    m.leftEnd = leftEnd;
    m.rightEnd = rightEnd;
    m.hands = [
      [lastCard],
      [{ id: 2, a: 2, b: 3 }], // 5
      [{ id: 3, a: 1, b: 4 }], // 5
      [{ id: 4, a: 0, b: 5 }], // 5 -> total lawan = 15
    ];
    m.turn = 0;
    m.phase = 'player_turn';
    assert.equal(m.playCard(0, 0, 'left'), true);
    assert(evt && evt.reason === 'domino');
    assert.equal(evt.closeType, expectedType, `Harus terdeteksi sebagai ${expectedType}`);
    assert(evt.mult >= expectedMinMult, `Pengali ${expectedType} harus >= ${expectedMinMult}`);
    assert.equal(evt.basePoints, 15);
    assert(evt.roundPoints >= 15 * expectedMinMult, 'Poin ronde harus mencerminkan pengali');
    return evt;
  };

  testClose({ id: 50, a: 4, b: 4 }, 4, 2, 'balak', 2);          // Tutup Balak 2x
  testClose({ id: 51, a: 3, b: 5 }, 3, 5, 'duasisi', 2);        // Tutup Dua Sisi 2x
  testClose({ id: 52, a: 4, b: 4 }, 4, 4, 'balak_duasisi', 3);  // Balak Dua Sisi 3x!
}

/* ---------- 7. PEMBUKTIAN AI 100% ADIL (TANPA MENGINTIP TANGAN LAWAN!) ---------- */
{
  // Bangun tampilan publik dengan tangan pemain lain secara eksplisit disensor menjadi null!
  const censoredView = {
    seat: 0,
    myHand: [
      { id: 1, a: 3, b: 4 }, // kiri jadi 4 (lawan kanan 3 lewat 4!)
      { id: 2, a: 3, b: 1 }, // kiri jadi 1
    ],
    leftEnd: 3,
    rightEnd: 5,
    chainLength: 4,
    playedCards: [{ a: 3, b: 5 }, { a: 5, b: 5 }, { a: 2, b: 3 }, { a: 2, b: 5 }],
    passedEnds: [[], [], [], [4, 5]], // Lawan kanan (kursi 3) pernah lewat angka 4 & 5!
    handCounts: [2, 5, 5, 2],
    mode: 'solo',
    partnerSeat: null,
    mustPlaySixSix: false,
    // Sensor eksplisit: tidak ada tangan pemain lain!
    hands: null,
    otherHands: [null, null, null, null],
  };

  // Uji dengan Proxy anti-intip: kalau AI mencoba membaca properti `hands` atau `otherHands`, langsung GAGAL!
  const guardedView = new Proxy(censoredView, {
    get(target, prop) {
      if (prop === 'hands' || prop === 'otherHands') {
        throw new Error(`AI MELANGGAR ATURAN: mencoba membaca ${String(prop)}!`);
      }
      return target[prop];
    },
  });

  const pickLock = chooseAiMove(guardedView, { skill: 'hard', noise: 0, rand: () => 0.5 });
  assert(pickLock && pickLock.card.a === 3 && pickLock.card.b === 4, 'AI Hard harus memakai info publik passedEnds untuk mengunci lawan kanan di ujung 4 & 5!');

  // Cek juga buildPublicView tidak pernah menyertakan tangan kursi lain
  const mCheck = createMatch(campaign[20], null, { fast: true });
  const pub = mCheck.buildPublicView(2);
  assert.equal('hands' in pub, false, 'buildPublicView tidak boleh memuat properti hands');
  assert.equal(pub.myHand.length, mCheck.hands[2].length);

  // Uji kerja sama rekan di mode Berpasangan (kursi 2 adalah rekan kursi 0):
  // Rekan (kursi 0) pernah lewat angka 1 & 5 -> AI kursi 2 harus hindari membiarkan ujung 1 & 5, pilih buka angka 4!
  const pairCoopView = new Proxy({
    seat: 2,
    myHand: [
      { id: 10, a: 3, b: 1 }, // akan meninggalkan ujung 1 & 5 (rekan mati!)
      { id: 11, a: 3, b: 4 }, // akan meninggalkan ujung 4 & 5 (rekan bisa jalan!)
    ],
    leftEnd: 3,
    rightEnd: 5,
    chainLength: 6,
    playedCards: [{ a: 3, b: 5 }],
    passedEnds: [[1, 5], [], [], []], // Rekan (0) lewat 1 & 5
    handCounts: [2, 5, 2, 5],
    mode: 'pair',
    partnerSeat: 0,
    mustPlaySixSix: false,
  }, {
    get(target, prop) {
      if (prop === 'hands' || prop === 'otherHands') throw new Error('AI dilarang mengintip!');
      return target[prop];
    },
  });
  const pickPartner = chooseAiMove(pairCoopView, { skill: 'hard', noise: 0, rand: () => 0.5 });
  assert(pickPartner && pickPartner.card.b === 4, 'Rekan AI mode 2v2 harus menghindari angka yang dilewati pemain');
}

/* ---------- 8. Tata Letak Rantai Ular 1..28 Kartu: Selalu Muat di TABLE_BOX & Tanpa Tumpang Tindih ---------- */
{
  // Bangun rantai sah penuh 28 kartu (jalur Euler pada graf K7 dengan semua 7 balak tersisip!)
  // Jalur Euler siklis pada K7 lengkap (21 sisi non-balak) + sisipkan balak [v|v] saat pertama bertemu v
  const edges = [];
  const adj = Array.from({ length: 7 }, () => []);
  for (let a = 0; a <= 6; a++) {
    for (let b = a + 1; b <= 6; b++) {
      const idx = edges.length;
      edges.push([a, b]);
      adj[a].push({ to: b, idx });
      adj[b].push({ to: a, idx });
    }
  }
  const usedEdge = new Array(edges.length).fill(false);
  const stack = [0];
  const circuit = [];
  while (stack.length) {
    const v = stack[stack.length - 1];
    let found = false;
    while (adj[v].length) {
      const e = adj[v].pop();
      if (!usedEdge[e.idx]) {
        usedEdge[e.idx] = true;
        stack.push(e.to);
        found = true;
        break;
      }
    }
    if (!found) circuit.push(stack.pop());
  }
  const insertedDouble = new Set();
  const fullChain = [];
  for (let i = 0; i < circuit.length - 1; i++) {
    const u = circuit[i];
    const v = circuit[i + 1];
    if (!insertedDouble.has(u)) {
      insertedDouble.add(u);
      fullChain.push({ card: { id: 100 + u, a: u, b: u }, leftVal: u, rightVal: u, isDouble: true, seat: 0 });
    }
    fullChain.push({
      card: { id: i, a: Math.min(u, v), b: Math.max(u, v) },
      leftVal: u,
      rightVal: v,
      isDouble: false,
      seat: i % 4,
    });
  }
  assert.equal(fullChain.length, 28, 'Rantai uji harus memiliki tepat 28 kartu');

  for (let len = 1; len <= 28; len++) {
    const sub = fullChain.slice(0, len);
    const layout = computeChainLayout(sub, TABLE_BOX);
    assert.equal(layout.items.length, len);

    // Pastikan setiap kartu 100% di dalam TABLE_BOX
    for (const it of layout.items) {
      assert(it.x - it.w * 0.5 >= TABLE_BOX.x - 0.5, `Len ${len}: kartu keluar batas kiri`);
      assert(it.x + it.w * 0.5 <= TABLE_BOX.x + TABLE_BOX.w + 0.5, `Len ${len}: kartu keluar batas kanan`);
      assert(it.y - it.h * 0.5 >= TABLE_BOX.y - 0.5, `Len ${len}: kartu keluar batas atas`);
      assert(it.y + it.h * 0.5 <= TABLE_BOX.y + TABLE_BOX.h + 0.5, `Len ${len}: kartu keluar batas bawah`);
    }

    // Pastikan kedua lencana ujung juga di dalam TABLE_BOX
    for (const bd of [layout.leftBadge, layout.rightBadge]) {
      assert(bd.x - bd.r >= TABLE_BOX.x - 1, `Len ${len}: lencana keluar batas kiri`);
      assert(bd.x + bd.r <= TABLE_BOX.x + TABLE_BOX.w + 1, `Len ${len}: lencana keluar batas kanan`);
      assert(bd.y - bd.r >= TABLE_BOX.y - 1, `Len ${len}: lencana keluar batas atas`);
      assert(bd.y + bd.r <= TABLE_BOX.y + TABLE_BOX.h + 1, `Len ${len}: lencana keluar batas bawah`);
    }

    // Pastikan TIDAK ada dua kartu yang tumpang tindih!
    for (let i = 0; i < layout.items.length; i++) {
      for (let j = i + 1; j < layout.items.length; j++) {
        const a = layout.items[i];
        const b = layout.items[j];
        const overlapX = Math.abs(a.x - b.x) < (a.w + b.w) * 0.5 - 0.5;
        const overlapY = Math.abs(a.y - b.y) < (a.h + b.h) * 0.5 - 0.5;
        assert(!(overlapX && overlapY), `Len ${len}: kartu ${i} dan ${j} tumpang tindih!`);
      }
    }
  }
}

/* ---------- 9. Benih Deterministik Battle & Perbedaan Nyata Easy / Medium / Hard ---------- */
{
  const origRand = Math.random;
  try {
    Math.random = seededRng(202614);
    const mA = createMatch(campaign[0], null, { fast: true });
    const handsA = mA.hands.map((h) => h.map((c) => c.id));

    Math.random = seededRng(202614);
    const mB = createMatch(campaign[0], null, { fast: true });
    const handsB = mB.hands.map((h) => h.map((c) => c.id));

    assert.deepEqual(handsA, handsB, 'Benih battle yang sama harus membagi 4 tangan identik');
  } finally {
    Math.random = origRand;
  }

  // Bandingkan performa bot easy vs medium vs hard melawan lawan medium/hard yang sama
  function benchSkill(skill, noise, trials) {
    let wins = 0;
    let totalScore = 0;
    const orig = Math.random;
    try {
      for (let t = 0; t < trials; t++) {
        Math.random = seededRng(88001 + t * 97);
        const botRand = seededRng(44001 + t * 131);
        const lv = campaign[25]; // Solo lawan AI hard (noise 0.17)
        const m = createMatch(lv, null, { fast: true });
        let guard = 0;
        while (!m.done && guard++ < 500) {
          if (m.turn === 0) {
            const mv = chooseAiMove(m.buildPublicView(0), { skill, noise, rand: botRand });
            if (!mv) m.passTurn(0);
            else m.playCard(0, mv.cardIndex, mv.side);
          } else {
            m.aiStep();
          }
        }
        if (m.playerPoints() > m.bestOpponentPoints()) wins++;
        totalScore += m.score;
      }
    } finally {
      Math.random = orig;
    }
    return { wins, avgScore: Math.round(totalScore / trials) };
  }

  const resEasy = benchSkill('easy', 0.8, 40);
  const resMed = benchSkill('medium', 0.18, 40);
  const resHard = benchSkill('hard', 0.0, 40);
  assert(resHard.avgScore > resEasy.avgScore + 200, `Bot hard (${resHard.avgScore}) harus jelas unggul di atas easy (${resEasy.avgScore})`);
  assert(resHard.wins >= resEasy.wins + 4, `Kemenangan hard (${resHard.wins}/40) harus lebih tinggi dari easy (${resEasy.wins}/40)`);
  assert(resMed.avgScore > resEasy.avgScore, `Bot medium (${resMed.avgScore}) harus unggul di atas easy (${resEasy.avgScore})`);
}

/* ---------- 10. Verifikasi 50 Meja Campaign & Pembuktian SEMUA 50/50 Meja Bisa Dimenangkan ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 meja');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama meja harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 tujuan meja harus unik');
assert(campaign.some((l) => l.mode === 'solo') && campaign.some((l) => l.mode === 'pair'), 'Harus ada meja solo dan berpasangan');

for (let i = 0; i < 50; i++) {
  const lv = campaign[i];
  assert.equal(lv.level, i + 1);
  assert.equal(lv.chapter, Math.floor(i / 10) + 1);
  assert.equal(lv.isBoss, (i + 1) % 10 === 0);
  assert(lv.targetPoints >= 35 && lv.targetPoints <= 115);
  assert(typeof lv.ruleTag === 'string' && lv.ruleTag.length > 0);
}

let cleared = 0;
let totalAttempts = 0;
let minWinScore = Infinity;
let maxWinScore = 0;

for (const lv of campaign) {
  let won = false;
  for (let attempt = 1; attempt <= 25; attempt++) {
    totalAttempts++;
    let endEvt = null;
    const orig = Math.random;
    Math.random = seededRng(lv.level * 1009 + attempt * 37);
    const playerRand = seededRng(lv.level * 2027 + attempt * 53);
    try {
      const m = createMatch(lv, (ev, d) => {
        if (ev === 'end') {
          assert(!endEvt, 'Event end hanya boleh dipanggil sekali');
          endEvt = d;
        }
      }, { fast: true });

      let guard = 0;
      while (!m.done && guard++ < 600) {
        if (m.turn === 0) {
          const mv = chooseAiMove(m.buildPublicView(0), { skill: 'hard', noise: 0, rand: playerRand });
          if (!mv) m.passTurn(0);
          else m.playCard(0, mv.cardIndex, mv.side);
        } else {
          m.aiStep();
        }
      }
      assert(m.done && endEvt, `Meja ${lv.level} (${lv.name}) harus selesai tuntas`);
      if (endEvt.result === 'win') {
        won = true;
        assert(endEvt.stars >= 1 && endEvt.stars <= 3, `Bintang meja ${lv.level} harus 1..3`);
        assert(Number.isSafeInteger(endEvt.score) && endEvt.score >= 1400, `Skor menang meja ${lv.level} terlalu kecil: ${endEvt.score}`);
        minWinScore = Math.min(minWinScore, endEvt.score);
        maxWinScore = Math.max(maxWinScore, endEvt.score);
        break;
      }
    } finally {
      Math.random = orig;
    }
  }
  assert(won, `Meja ${lv.level} (${lv.name}) gagal dimenangkan agen fair`);
  cleared++;
}
assert.equal(cleared, 50, 'Semua 50/50 meja wajib terbukti bisa dimenangkan');

/* ---------- 11. Verifikasi 4 Skin + Preview (Tanpa Path2D) & Scene SVG ---------- */
const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'domino-raja');
assert(gameCfg, 'domino-raja harus terdaftar di js/config.js');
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
          assert.equal(gameId, 'domino-raja');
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
    measureText: (t) => ({ width: String(t).length * 8 }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    font: '', textAlign: '', textBaseline: '', lineCap: '', lineJoin: '',
  };
}

for (const id of expectedSkins) {
  const mock = createMockCtx();
  previewFn(mock, 200, 140, id, 1.5);
  assert(mock.ops > 40, `preview() skin ${id} harus menggambar elemen domino secara nyata`);

  skinCtx.window.Supis.reducedMotion = true;
  const mockRm = createMockCtx();
  previewFn(mockRm, 160, 120, id, 2.5);
  assert(mockRm.ops > 40);
  skinCtx.window.Supis.reducedMotion = false;

  const parts = [];
  const rings = [];
  registeredSkins[id].spawnFx(parts, rings, 240, 260, 'special', () => 0.4);
  assert(parts.length >= 12 && rings.length >= 1);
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
          assert.equal(id, 'domino-raja');
          definedScene = def;
        },
      },
    },
  },
};
vm.runInNewContext(sceneSource, sceneCtx);
assert(definedScene && typeof definedScene.screen === 'function' && typeof definedScene.panel === 'string');
assert(definedScene.screen().includes('<rect'), 'Scene screen harus mengembalikan SVG valid');

/* ---------- 12. Verifikasi UI, Suara, supis:skin, & Reset onStart ---------- */
{
  const definedSounds = {};
  const hud = {};
  const listeners = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  const mockCanvas = {
    width: W, height: H, style: {},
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
    'domino-clack', 'domino-balak', 'domino-select', 'domino-pass',
    'domino-lock', 'domino-round', 'domino-special', 'domino-buntu',
  ]) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Suara ${cue} harus terdefinisi`);
  }

  mountDef.onStart({ level: 1, reason: 'start' });
  loopUpdate(1 / 60);
  loopRender(1.0);

  // Uji reset bersih saat Restart
  mountDef.onStart({ level: 21, reason: 'restart' });
  assert.equal(hud.level, '21/50');
  assert.equal(hud.score, 0, 'Skor harus kembali ke 0 saat onStart');
  assert.equal(hud.poin, '0/65', 'Poin meja harus reset saat onStart');
  listeners['supis:skin']();
  loopRender(2.0);
}

const elapsedMs = Date.now() - t0;
assert(elapsedMs < 20000, `Uji Node harus selesai < 20 detik, didapat ${elapsedMs} ms`);
console.log(
  `Domino Raja OK (${elapsedMs} ms): 28 kartu lengkap, aturan gaple/lewat/buntu/balak/dua sisi, AI 100% adil tanpa mengintip, tata letak ular 1..28 muat di meja, 50/50 meja tuntas (${totalAttempts} percobaan, skor menang ${minWinScore}-${maxWinScore}), battle seed & diff easy/med/hard, 4 skin + preview, scene SVG, 8 suara OK.`
);
