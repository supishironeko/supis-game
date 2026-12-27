/* Solitaire Istana - Klondike Solitaire 52 kartu resmi, 50 babak pra-terpecahkan, pemugaran Istana Nusantara. */
(function () {
  'use strict';

  /* ---------- Konstanta Kanvas & Tata Letak ---------- */
  const W = 480;
  const H = 680;
  const CARD_W = 63;
  const CARD_H = 90;
  const COL_GAP = 4;
  const MARGIN_X = 7;

  const PALACE_H = 108;
  const TOP_ROW_Y = 114;
  const TABLEAU_Y = 214;
  const TABLEAU_MAX_BOTTOM = 608;
  const BAR_Y = 614;
  const BAR_H = 62;

  const SUIT_NAMES = ['Sekop', 'Hati', 'Keriting', 'Wajik'];
  const RANK_LABELS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

  // 50 seed 100% terbukti bisa diselesaikan oleh solver Klondike deterministik:
  // Indeks 0..29 = Babak 1-3 (Ambil 1), Indeks 30..49 = Babak 4-5 (Ambil 3).
  const LEVEL_SEEDS = [
    1047, 1140, 1045, 1172, 1106, 1023, 1108, 1173, 1013, 1066,
    1051, 1061, 1028, 1002, 1103, 1082, 1107, 1121, 1026, 1178,
    1012, 1016, 1053, 1089, 1056, 1177, 1110, 1104, 1076, 1149,
    51129, 51141, 51117, 51206, 51274, 51245, 51277, 51006, 51080, 51061,
    51317, 51162, 51272, 51330, 51327, 51319, 51273, 51163, 51211, 51269,
  ];

  const LEVEL_PAR_STEPS = [
    113, 117, 121, 121, 122, 123, 123, 123, 124, 125,
    126, 126, 127, 128, 129, 130, 131, 131, 132, 132,
    133, 134, 135, 135, 137, 137, 138, 144, 148, 156,
    96, 101, 104, 105, 106, 107, 108, 109, 109, 111,
    111, 112, 113, 115, 118, 122, 124, 125, 126, 138,
  ];

  const PALACE_STAGES = [
    { stage: 1, minCleared: 0,  title: 'Reruntuhan Gerbang', skyTop: '#243140', skyMid: '#6b4f45', skyBot: '#c78a58', accent: '#ffd891' },
    { stage: 2, minCleared: 10, title: 'Tembok & Gerbang',   skyTop: '#193b52', skyMid: '#3f768a', skyBot: '#b89a67', accent: '#ffe18c' },
    { stage: 3, minCleared: 20, title: 'Menara & Taman',     skyTop: '#123952', skyMid: '#226975', skyBot: '#5ba392', accent: '#98f5e1' },
    { stage: 4, minCleared: 30, title: 'Balairung Agung',    skyTop: '#1a234a', skyMid: '#45356e', skyBot: '#9e5757', accent: '#ffd384' },
    { stage: 5, minCleared: 40, title: 'Istana Emas',        skyTop: '#131638', skyMid: '#311f59', skyBot: '#7d3e42', accent: '#ffe66d' },
  ];

  const LEVEL_NAMES = [
    // Babak 1: Reruntuhan Gerbang (Lv 1-10, Ambil 1)
    'Batu Pertama', 'Semak Pagi', 'Tangga Lumut', 'Gapura Lama', 'Pelataran Awal',
    'Tiang Penyangga', 'Jejak Keraton', 'Bata Kuno', 'Lentera Fajar', 'Ujian Gerbang Awal',
    // Babak 2: Tembok & Gerbang (Lv 11-20, Ambil 1)
    'Benteng Timur', 'Obor Penjaga', 'Gerbang Batu', 'Dinding Utara', 'Pintu Jati',
    'Alun Kecil', 'Menara Jaga', 'Serambi Depan', 'Ukir Candi', 'Ujian Tembok Agung',
    // Babak 3: Menara & Taman (Lv 21-30, Ambil 1)
    'Kolam Teratai', 'Taman Melati', 'Menara Barat', 'Menara Timur', 'Air Mancur',
    'Jembatan Batu', 'Pendopo Taman', 'Pohon Beringin', 'Lampu Taman', 'Ujian Menara Kembar',
    // Babak 4: Balairung Agung (Lv 31-40, Ambil 3)
    'Pilar Jati', 'Atap Joglo', 'Kaca Patri', 'Karpet Merah', 'Singgasana Awal',
    'Ruang Dewan', 'Lampion Emas', 'Serambi Raja', 'Pintu Balairung', 'Ujian Balairung Agung',
    // Babak 5: Istana Emas (Lv 41-50, Ambil 3)
    'Kubah Fajar', 'Panji Kerajaan', 'Halaman Emas', 'Teras Mahkota', 'Ruang Pusaka',
    'Lonceng Istana', 'Pilar Permata', 'Gerbang Maharaja', 'Puncak Menara', 'Takhta Istana Emas',
  ];

  /* ---------- Utilitas Dasar Kartu & PRNG ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function colX(col) {
    return MARGIN_X + col * (CARD_W + COL_GAP);
  }

  function cardSuit(id) {
    return Math.floor(id / 13);
  }

  function cardRank(id) {
    return (id % 13) + 1;
  }

  function cardIsRed(id) {
    return (cardSuit(id) & 1) === 1;
  }

  function seededRand(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getPalaceStage(clearedCount) {
    const c = clamp(Math.floor(clearedCount || 0), 0, 50);
    for (let i = PALACE_STAGES.length - 1; i >= 0; i--) {
      if (c >= PALACE_STAGES[i].minCleared) return PALACE_STAGES[i];
    }
    return PALACE_STAGES[0];
  }

  /* ---------- Definisi 50 Babak Campaign ---------- */
  const campaign = LEVEL_SEEDS.map((seed, idx) => {
    const level = idx + 1;
    const chapter = Math.ceil(level / 10);
    const isBoss = level % 10 === 0;
    const drawCount = level <= 30 ? 1 : 3;
    const stageInfo = PALACE_STAGES[chapter - 1];
    const baseSteps = LEVEL_PAR_STEPS[idx];
    const movePar = isBoss ? baseSteps + 12 : baseSteps + 24;
    const timePar = isBoss ? 150 + chapter * 15 : 195 + chapter * 20;
    const name = LEVEL_NAMES[idx];

    let goal;
    if (isBoss) {
      goal = 'UJIAN BABAK ' + chapter + ': ' + stageInfo.title + '! Mode Ambil ' + drawCount + ', target 3 bintang maksimal ' + movePar + ' langkah.';
    } else if (level === 31) {
      goal = 'Babak 4 dimulai dengan Mode Ambil 3! Susun ke-52 kartu ke fondasi untuk memugar ' + stageInfo.title + '.';
    } else {
      goal = 'Susun semua kartu dari As sampai Raja (Ambil ' + drawCount + ') untuk memugar ' + stageInfo.title + '.';
    }

    return {
      level,
      chapter,
      isBoss,
      drawCount,
      seed,
      name,
      stageTitle: stageInfo.title,
      movePar,
      timePar,
      goal,
    };
  });

  /* ---------- Pembagian Kartu Deterministik & Permutasi Simetris Battle ---------- */
  function mapCardSuit(id, suitMap) {
    if (!suitMap) return id;
    const s = cardSuit(id);
    const r = id % 13;
    return suitMap[s] * 13 + r;
  }

  function buildSymmetricSuitMap(rand) {
    const r = rand || Math.random;
    let map = [0, 1, 2, 3]; // 0:♠(H), 1:♥(M), 2:♣(H), 3:♦(M)
    if (r() < 0.5) { const t = map[0]; map[0] = map[2]; map[2] = t; } // tukar hitam-hitam
    if (r() < 0.5) { const t = map[1]; map[1] = map[3]; map[3] = t; } // tukar merah-merah
    if (r() < 0.5) { map = [map[1], map[0], map[3], map[2]]; }         // tukar warna merah <-> hitam
    return map;
  }

  function dealFromSeed(seed, suitMap) {
    const rand = seededRand(seed);
    const deck = [];
    for (let id = 0; id < 52; id++) deck.push(id);
    for (let i = 51; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }

    const tableau = [[], [], [], [], [], [], []];
    let idx = 0;
    for (let c = 0; c < 7; c++) {
      for (let r = 0; r <= c; r++) {
        tableau[c].push({ id: mapCardSuit(deck[idx++], suitMap), faceUp: r === c });
      }
    }
    const stock = [];
    while (idx < 52) {
      stock.push({ id: mapCardSuit(deck[idx++], suitMap), faceUp: false });
    }
    return { tableau, foundations: [[], [], [], []], stock, waste: [] };
  }

  function createBattleDeal(drawCount, rand) {
    const r = rand || Math.random;
    const pool = drawCount === 3 ? LEVEL_SEEDS.slice(30, 50) : LEVEL_SEEDS.slice(0, 30);
    const seed = pool[Math.floor(r() * pool.length)];
    const suitMap = buildSymmetricSuitMap(r);
    return { seed, suitMap, deal: dealFromSeed(seed, suitMap) };
  }

  /* ---------- Aturan Klondike Murni ---------- */
  function canPlaceOnFoundation(cardId, foundPile) {
    const r = cardRank(cardId);
    if (foundPile.length === 0) return r === 1;
    const top = foundPile[foundPile.length - 1];
    return cardSuit(top) === cardSuit(cardId) && cardRank(top) + 1 === r;
  }

  function canPlaceOnTableau(cardId, tabCol) {
    const r = cardRank(cardId);
    if (tabCol.length === 0) return r === 13;
    const top = tabCol[tabCol.length - 1];
    if (!top.faceUp) return false;
    return cardIsRed(top.id) !== cardIsRed(cardId) && cardRank(top.id) === r + 1;
  }

  function findFoundationSlot(cardId, foundations) {
    const r = cardRank(cardId);
    if (r === 1) {
      const pref = cardSuit(cardId);
      if (foundations[pref].length === 0) return pref;
      for (let f = 0; f < 4; f++) if (foundations[f].length === 0) return f;
      return -1;
    }
    for (let f = 0; f < 4; f++) {
      if (canPlaceOnFoundation(cardId, foundations[f])) return f;
    }
    return -1;
  }

  function minOppFoundRank(cardId, foundations) {
    const isRed = cardIsRed(cardId);
    let minR = 13;
    let count = 0;
    for (let f = 0; f < 4; f++) {
      const pile = foundations[f];
      if (pile.length > 0) {
        const top = pile[pile.length - 1];
        if (cardIsRed(top) !== isRed) {
          count++;
          const r = cardRank(top);
          if (r < minR) minR = r;
        }
      }
    }
    return count < 2 ? 0 : minR;
  }

  function isSafeToFoundation(cardId, foundations) {
    const r = cardRank(cardId);
    if (r <= 2) return true;
    return r <= minOppFoundRank(cardId, foundations) + 1;
  }

  function countFoundationCards(foundations) {
    return foundations[0].length + foundations[1].length + foundations[2].length + foundations[3].length;
  }

  function areAllTableauFaceUp(tableau) {
    for (let c = 0; c < 7; c++) {
      for (let i = 0; i < tableau[c].length; i++) {
        if (!tableau[c][i].faceUp) return false;
      }
    }
    return true;
  }

  /* ---------- Heuristik Langkah Terbaik (Dipakai Hint, Solver, & AI Bot) ---------- */
  function chooseStrategicMove(state, drawCount) {
    const { tableau, foundations, stock, waste } = state;

    // 1. Naik ke fondasi yang aman (As, 2, atau lawan warna sudah sejajar)
    for (let c = 0; c < 7; c++) {
      const col = tableau[c];
      if (!col.length) continue;
      const id = col[col.length - 1].id;
      const f = findFoundationSlot(id, foundations);
      if (f >= 0 && isSafeToFoundation(id, foundations)) {
        return { type: 't2f', from: c, index: col.length - 1, to: f, cardId: id };
      }
    }
    if (waste.length) {
      const id = waste[waste.length - 1].id;
      const f = findFoundationSlot(id, foundations);
      if (f >= 0 && isSafeToFoundation(id, foundations)) {
        return { type: 'w2f', to: f, cardId: id };
      }
    }

    // 2. Pindah antar tableau untuk membuka kartu tertutup, membebaskan kolom untuk Raja, atau memecah demi fondasi
    const hasWaitingKing = (() => {
      if (waste.length && cardRank(waste[waste.length - 1].id) === 13) return true;
      for (let c = 0; c < 7; c++) {
        const col = tableau[c];
        for (let i = 1; i < col.length; i++) {
          if (col[i].faceUp && !col[i - 1].faceUp && cardRank(col[i].id) === 13) return true;
        }
      }
      return false;
    })();

    let bestT2T = null;
    let bestScore = -1e9;
    for (let c = 0; c < 7; c++) {
      const col = tableau[c];
      if (!col.length) continue;
      let firstUp = 0;
      while (firstUp < col.length && !col[firstUp].faceUp) firstUp++;
      if (firstUp >= col.length) continue;

      const candidates = [firstUp];
      for (let i = firstUp + 1; i < col.length; i++) {
        const aboveId = col[i - 1].id;
        if (findFoundationSlot(aboveId, foundations) >= 0) candidates.push(i);
      }

      for (let k = 0; k < candidates.length; k++) {
        const idx = candidates[k];
        const movingId = col[idx].id;
        const revealsDown = idx > 0 && !col[idx - 1].faceUp;
        const emptiesCol = idx === 0;
        const isSplitForFound = idx > firstUp;

        for (let dst = 0; dst < 7; dst++) {
          if (dst === c) continue;
          if (!canPlaceOnTableau(movingId, tableau[dst])) continue;
          if (emptiesCol && tableau[dst].length === 0) continue;
          if (!revealsDown && !isSplitForFound && !(emptiesCol && hasWaitingKing)) continue;

          let sc = 0;
          if (revealsDown) sc += 500 + idx * 35;
          if (isSplitForFound) sc += 320;
          if (emptiesCol && hasWaitingKing) sc += 260;
          if (tableau[dst].length > 0) sc += 20;
          if (sc > bestScore) {
            bestScore = sc;
            bestT2T = { type: 't2t', from: c, index: idx, to: dst, cardId: movingId };
          }
        }
      }
    }
    if (bestT2T) return bestT2T;

    // 3. Naik ke fondasi yang membuka kartu tertutup (atau semua sudah terbuka)
    const allOpen = areAllTableauFaceUp(tableau);
    for (let c = 0; c < 7; c++) {
      const col = tableau[c];
      if (!col.length) continue;
      const id = col[col.length - 1].id;
      const f = findFoundationSlot(id, foundations);
      if (f >= 0 && (allOpen || (col.length >= 2 && !col[col.length - 2].faceUp))) {
        return { type: 't2f', from: c, index: col.length - 1, to: f, cardId: id };
      }
    }

    // 4. Buangan -> Tableau
    if (waste.length) {
      const id = waste[waste.length - 1].id;
      for (let dst = 0; dst < 7; dst++) {
        if (canPlaceOnTableau(id, tableau[dst])) {
          return { type: 'w2t', to: dst, cardId: id };
        }
      }
    }

    // 5. Sisa langkah naik fondasi
    for (let c = 0; c < 7; c++) {
      const col = tableau[c];
      if (!col.length) continue;
      const id = col[col.length - 1].id;
      const f = findFoundationSlot(id, foundations);
      if (f >= 0) return { type: 't2f', from: c, index: col.length - 1, to: f, cardId: id };
    }
    if (waste.length) {
      const id = waste[waste.length - 1].id;
      const f = findFoundationSlot(id, foundations);
      if (f >= 0) return { type: 'w2f', to: f, cardId: id };
    }

    // 6. Ambil stok / ulang stok
    if (stock.length > 0) return { type: 'draw' };
    if (waste.length > 0) return { type: 'recycle' };
    return null;
  }

  /* ---------- Deteksi Buntu Cerdas (Memeriksa Seluruh Siklus Stok/Buangan!) ---------- */
  function detectDeadlock(state, drawCount) {
    const { tableau, foundations, stock, waste } = state;
    if (countFoundationCards(foundations) === 52) return false;

    // 1. Apakah ada kartu tableau yang bisa ke fondasi?
    for (let c = 0; c < 7; c++) {
      const col = tableau[c];
      if (!col.length) continue;
      if (findFoundationSlot(col[col.length - 1].id, foundations) >= 0) return false;
    }

    // 2. Apakah ada langkah produktif antar tableau?
    for (let c = 0; c < 7; c++) {
      const col = tableau[c];
      if (!col.length) continue;
      let firstUp = 0;
      while (firstUp < col.length && !col[firstUp].faceUp) firstUp++;
      for (let i = firstUp; i < col.length; i++) {
        const id = col[i].id;
        const reveals = i > 0 && !col[i - 1].faceUp;
        const uncoversFound = i > firstUp && findFoundationSlot(col[i - 1].id, foundations) >= 0;
        const freesForKing = i === 0 && cardRank(id) !== 13;
        if (!reveals && !uncoversFound && !freesForKing) continue;
        for (let dst = 0; dst < 7; dst++) {
          if (dst === c) continue;
          if (i === 0 && tableau[dst].length === 0) continue;
          if (canPlaceOnTableau(id, tableau[dst])) return false;
        }
      }
    }

    // 3. Simulasikan seluruh putaran stok + buangan untuk melihat kartu yang dapat dijangkau
    const simStock = stock.map((x) => x.id);
    const simWaste = waste.map((x) => x.id);
    const maxCycles = simStock.length + simWaste.length + 4;
    const seenTop = new Set();

    for (let step = 0; step < maxCycles; step++) {
      if (simWaste.length > 0) {
        const topId = simWaste[simWaste.length - 1];
        if (findFoundationSlot(topId, foundations) >= 0) return false;
        for (let dst = 0; dst < 7; dst++) {
          if (canPlaceOnTableau(topId, tableau[dst])) return false;
        }
      }
      const key = simStock.length + ':' + simWaste.length + ':' + (simWaste.length ? simWaste[simWaste.length - 1] : -1);
      if (seenTop.has(key)) break;
      seenTop.add(key);

      if (simStock.length > 0) {
        for (let k = 0; k < drawCount && simStock.length > 0; k++) {
          simWaste.push(simStock.pop());
        }
      } else if (simWaste.length > 0) {
        while (simWaste.length > 0) simStock.push(simWaste.pop());
      } else {
        break;
      }
    }

    return true;
  }

  /* ---------- Pengendali Sesi Permainan (Anti-Pompa Skor + Undo Penuh) ---------- */
  function createGame(levelDef, opts) {
    const o = opts || {};
    const drawCount = levelDef.drawCount || 1;
    let activeSeed = levelDef.seed;
    let initialDeal;

    if (o.battle) {
      const b = createBattleDeal(drawCount, o.rand);
      activeSeed = b.seed;
      initialDeal = b.deal;
    } else if (o.customDeal) {
      initialDeal = o.customDeal;
    } else {
      initialDeal = dealFromSeed(activeSeed, o.suitMap);
    }

    const game = {
      levelDef,
      level: levelDef.level,
      drawCount,
      seed: activeSeed,
      tableau: initialDeal.tableau,
      foundations: initialDeal.foundations,
      stock: initialDeal.stock,
      waste: initialDeal.waste,
      score: 0,
      moves: 0,
      elapsed: 0,
      recycles: 0,
      foundStreak: 0,
      scoredReveal: new Uint8Array(52),
      scoredWaste: new Uint8Array(52),
      scoredFound: new Uint8Array(52),
      history: [],
      done: false,
      won: false,
      deadlocked: false,
      stars: 0,
      winBonus: 0,
      onEvent: o.onEvent || null,
    };

    function emit(name, payload) {
      if (game.onEvent) game.onEvent(name, payload);
    }

    function snapshot() {
      return {
        tableau: game.tableau.map((col) => col.map((c) => ({ id: c.id, faceUp: c.faceUp }))),
        foundations: game.foundations.map((f) => f.slice()),
        stock: game.stock.map((c) => ({ id: c.id, faceUp: c.faceUp })),
        waste: game.waste.map((c) => ({ id: c.id, faceUp: c.faceUp })),
        score: game.score,
        moves: game.moves,
        recycles: game.recycles,
        foundStreak: game.foundStreak,
        scoredReveal: new Uint8Array(game.scoredReveal),
        scoredWaste: new Uint8Array(game.scoredWaste),
        scoredFound: new Uint8Array(game.scoredFound),
      };
    }

    function pushHistory() {
      if (o.noHistory) return;
      game.history.push(snapshot());
    }

    function revealTopIfNeeded(colIdx) {
      const col = game.tableau[colIdx];
      if (col.length > 0 && !col[col.length - 1].faceUp) {
        const card = col[col.length - 1];
        card.faceUp = true;
        let pts = 0;
        if (!game.scoredReveal[card.id]) {
          game.scoredReveal[card.id] = 1;
          pts = 15;
          game.score += pts;
        }
        emit('reveal', { col: colIdx, index: col.length - 1, cardId: card.id, points: pts });
        return true;
      }
      return false;
    }

    function scoreWastePlay(cardId) {
      if (!game.scoredWaste[cardId]) {
        game.scoredWaste[cardId] = 1;
        game.score += 10;
        return 10;
      }
      return 0;
    }

    function scoreFoundationPlay(cardId) {
      if (!game.scoredFound[cardId]) {
        game.scoredFound[cardId] = 1;
        game.foundStreak += 1;
        const pts = 30 + Math.min(game.foundStreak - 1, 4) * 2;
        game.score += pts;
        return pts;
      }
      return 0;
    }

    function checkEndOrDeadlock() {
      if (countFoundationCards(game.foundations) === 52) {
        if (!game.done) {
          game.done = true;
          game.won = true;
          game.deadlocked = false;

          // Hitung bintang (1..3) dan bonus kemenangan akhir ronde
          const par = game.levelDef.movePar;
          game.stars = game.moves <= par ? 3 : game.moves <= Math.round(par * 1.45) ? 2 : 1;
          const baseWin = game.levelDef.isBoss ? 300 : 200;
          const moveBonus = clamp(Math.round((par + 32 - game.moves) * 4), 0, 280);
          const timeBonus = clamp(Math.round((game.levelDef.timePar + 60 - game.elapsed) * 1.2), 0, 200);
          game.winBonus = baseWin + moveBonus + timeBonus;
          game.score += game.winBonus;

          emit('win', {
            score: game.score,
            stars: game.stars,
            moves: game.moves,
            elapsed: game.elapsed,
            winBonus: game.winBonus,
          });
        }
        return;
      }
      if (o.skipDeadlock) return;
      const wasDead = game.deadlocked;
      game.deadlocked = detectDeadlock(game, game.drawCount);
      if (game.deadlocked && !wasDead) emit('deadlock', {});
    }

    game.canMoveToFoundation = function (cardId, fIdx) {
      if (fIdx < 0 || fIdx > 3) return false;
      return canPlaceOnFoundation(cardId, game.foundations[fIdx]);
    };

    game.canMoveToTableau = function (cardId, colIdx) {
      if (colIdx < 0 || colIdx > 6) return false;
      return canPlaceOnTableau(cardId, game.tableau[colIdx]);
    };

    game.moveTableauToFoundation = function (colIdx, fIdx) {
      if (game.done || colIdx < 0 || colIdx > 6) return false;
      const col = game.tableau[colIdx];
      if (!col.length) return false;
      const top = col[col.length - 1];
      const targetF = fIdx !== undefined && fIdx >= 0 ? fIdx : findFoundationSlot(top.id, game.foundations);
      if (targetF < 0 || !canPlaceOnFoundation(top.id, game.foundations[targetF])) return false;

      pushHistory();
      const fromIndex = col.length - 1;
      col.pop();
      game.foundations[targetF].push(top.id);
      game.moves += 1;
      const pts = scoreFoundationPlay(top.id);
      const pileComplete = game.foundations[targetF].length === 13;
      emit('move', {
        type: 't2f',
        from: colIdx,
        fromIndex,
        to: targetF,
        cardId: top.id,
        points: pts,
        streak: game.foundStreak,
        pileComplete,
      });
      revealTopIfNeeded(colIdx);
      checkEndOrDeadlock();
      return true;
    };

    game.moveWasteToFoundation = function (fIdx) {
      if (game.done || !game.waste.length) return false;
      const top = game.waste[game.waste.length - 1];
      const targetF = fIdx !== undefined && fIdx >= 0 ? fIdx : findFoundationSlot(top.id, game.foundations);
      if (targetF < 0 || !canPlaceOnFoundation(top.id, game.foundations[targetF])) return false;

      pushHistory();
      game.waste.pop();
      game.foundations[targetF].push(top.id);
      game.moves += 1;
      const wPts = scoreWastePlay(top.id);
      const fPts = scoreFoundationPlay(top.id);
      const pileComplete = game.foundations[targetF].length === 13;
      emit('move', {
        type: 'w2f',
        to: targetF,
        cardId: top.id,
        points: wPts + fPts,
        streak: game.foundStreak,
        pileComplete,
      });
      checkEndOrDeadlock();
      return true;
    };

    game.moveTableauToTableau = function (fromCol, cardIndex, toCol) {
      if (game.done || fromCol === toCol || fromCol < 0 || fromCol > 6 || toCol < 0 || toCol > 6) return false;
      const src = game.tableau[fromCol];
      if (cardIndex < 0 || cardIndex >= src.length || !src[cardIndex].faceUp) return false;
      const movingCard = src[cardIndex];
      if (!canPlaceOnTableau(movingCard.id, game.tableau[toCol])) return false;

      pushHistory();
      const moving = src.splice(cardIndex);
      const toIndex = game.tableau[toCol].length;
      for (let i = 0; i < moving.length; i++) game.tableau[toCol].push(moving[i]);
      game.moves += 1;
      game.foundStreak = 0;
      emit('move', {
        type: 't2t',
        from: fromCol,
        fromIndex: cardIndex,
        to: toCol,
        toIndex,
        cardIds: moving.map((c) => c.id),
        points: 0,
      });
      revealTopIfNeeded(fromCol);
      checkEndOrDeadlock();
      return true;
    };

    game.moveWasteToTableau = function (toCol) {
      if (game.done || !game.waste.length || toCol < 0 || toCol > 6) return false;
      const top = game.waste[game.waste.length - 1];
      if (!canPlaceOnTableau(top.id, game.tableau[toCol])) return false;

      pushHistory();
      game.waste.pop();
      top.faceUp = true;
      const toIndex = game.tableau[toCol].length;
      game.tableau[toCol].push(top);
      game.moves += 1;
      game.foundStreak = 0;
      const pts = scoreWastePlay(top.id);
      emit('move', {
        type: 'w2t',
        to: toCol,
        toIndex,
        cardId: top.id,
        points: pts,
      });
      checkEndOrDeadlock();
      return true;
    };

    game.moveFoundationToTableau = function (fIdx, toCol) {
      if (game.done || fIdx < 0 || fIdx > 3 || toCol < 0 || toCol > 6) return false;
      const pile = game.foundations[fIdx];
      if (!pile.length) return false;
      const cardId = pile[pile.length - 1];
      if (!canPlaceOnTableau(cardId, game.tableau[toCol])) return false;

      pushHistory();
      pile.pop();
      const toIndex = game.tableau[toCol].length;
      game.tableau[toCol].push({ id: cardId, faceUp: true });
      game.moves += 1;
      game.foundStreak = 0;
      // Anti-pompa skor: menarik balik dari fondasi tidak menambah skor, dan scoredFound[cardId] tetap 1!
      emit('move', {
        type: 'f2t',
        from: fIdx,
        to: toCol,
        toIndex,
        cardId,
        points: 0,
      });
      checkEndOrDeadlock();
      return true;
    };

    game.drawStock = function () {
      if (game.done) return false;
      if (game.stock.length > 0) {
        pushHistory();
        const drawn = [];
        for (let i = 0; i < game.drawCount && game.stock.length > 0; i++) {
          const card = game.stock.pop();
          card.faceUp = true;
          game.waste.push(card);
          drawn.push(card.id);
        }
        game.moves += 1;
        game.foundStreak = 0;
        emit('draw', { drawn });
        checkEndOrDeadlock();
        return true;
      }
      if (game.waste.length > 0) {
        pushHistory();
        while (game.waste.length > 0) {
          const card = game.waste.pop();
          card.faceUp = false;
          game.stock.push(card);
        }
        game.moves += 1;
        game.recycles += 1;
        game.foundStreak = 0;
        // Anti-pompa skor: recycle memberi 0 poin!
        emit('recycle', { count: game.stock.length });
        checkEndOrDeadlock();
        return true;
      }
      return false;
    };

    game.undo = function () {
      if (game.done || !game.history.length) return false;
      const prev = game.history.pop();
      game.tableau = prev.tableau;
      game.foundations = prev.foundations;
      game.stock = prev.stock;
      game.waste = prev.waste;
      game.score = prev.score;
      game.moves = prev.moves;
      game.recycles = prev.recycles;
      game.foundStreak = prev.foundStreak;
      game.scoredReveal = prev.scoredReveal;
      game.scoredWaste = prev.scoredWaste;
      game.scoredFound = prev.scoredFound;
      game.deadlocked = detectDeadlock(game, game.drawCount);
      emit('undo', {});
      return true;
    };

    game.applyMoveObj = function (mv) {
      if (!mv) return false;
      if (mv.type === 't2f') return game.moveTableauToFoundation(mv.from, mv.to);
      if (mv.type === 'w2f') return game.moveWasteToFoundation(mv.to);
      if (mv.type === 't2t') return game.moveTableauToTableau(mv.from, mv.index, mv.to);
      if (mv.type === 'w2t') return game.moveWasteToTableau(mv.to);
      if (mv.type === 'f2t') return game.moveFoundationToTableau(mv.from, mv.to);
      if (mv.type === 'draw' || mv.type === 'recycle') return game.drawStock();
      return false;
    };

    game.smartTap = function (zone, index, cardIndex) {
      if (game.done) return false;
      if (zone === 'stock') return game.drawStock();
      if (zone === 'waste') {
        if (!game.waste.length) return false;
        const id = game.waste[game.waste.length - 1].id;
        const f = findFoundationSlot(id, game.foundations);
        if (f >= 0) return game.moveWasteToFoundation(f);
        for (let dst = 0; dst < 7; dst++) {
          if (canPlaceOnTableau(id, game.tableau[dst])) return game.moveWasteToTableau(dst);
        }
        return false;
      }
      if (zone === 'tableau') {
        const col = game.tableau[index];
        if (!col || !col.length) return false;
        const ci = cardIndex !== undefined ? cardIndex : col.length - 1;
        if (ci < 0 || ci >= col.length || !col[ci].faceUp) return false;
        const id = col[ci].id;

        // Jika kartu paling atas, coba Fondasi dulu
        if (ci === col.length - 1) {
          const f = findFoundationSlot(id, game.foundations);
          if (f >= 0) return game.moveTableauToFoundation(index, f);
        }
        // Pilih kolom tujuan tableau terbaik (utamakan kolom non-kosong agar tidak buang kolom kosong)
        let bestDst = -1;
        for (let dst = 0; dst < 7; dst++) {
          if (dst === index) continue;
          if (!canPlaceOnTableau(id, game.tableau[dst])) continue;
          if (ci === 0 && game.tableau[dst].length === 0) continue; // Raja di dasar kolom tidak perlu pindah ke kosong lain
          if (bestDst === -1 || game.tableau[dst].length > 0) {
            bestDst = dst;
            if (game.tableau[dst].length > 0) break;
          }
        }
        if (bestDst >= 0) return game.moveTableauToTableau(index, ci, bestDst);
        return false;
      }
      if (zone === 'foundation') {
        const pile = game.foundations[index];
        if (!pile || !pile.length) return false;
        const id = pile[pile.length - 1];
        for (let dst = 0; dst < 7; dst++) {
          if (canPlaceOnTableau(id, game.tableau[dst])) return game.moveFoundationToTableau(index, dst);
        }
        return false;
      }
      return false;
    };

    game.autoOneFoundation = function () {
      if (game.done) return false;
      // Cari kartu bernilai terkecil yang bisa naik fondasi
      let best = null;
      let bestRank = 99;
      for (let c = 0; c < 7; c++) {
        const col = game.tableau[c];
        if (!col.length) continue;
        const id = col[col.length - 1].id;
        const f = findFoundationSlot(id, game.foundations);
        if (f >= 0 && cardRank(id) < bestRank) {
          bestRank = cardRank(id);
          best = { type: 't2f', from: c, to: f };
        }
      }
      if (game.waste.length) {
        const id = game.waste[game.waste.length - 1].id;
        const f = findFoundationSlot(id, game.foundations);
        if (f >= 0 && cardRank(id) < bestRank) {
          bestRank = cardRank(id);
          best = { type: 'w2f', to: f };
        }
      }
      return best ? game.applyMoveObj(best) : false;
    };

    game.canAutoComplete = function () {
      if (game.done) return false;
      if (!areAllTableauFaceUp(game.tableau)) return false;
      if (game.stock.length === 0 && game.waste.length <= 1) return true;
      // Pada mode Ambil 1, jika semua kartu tableau sudah terbuka maka stok+buangan selalu bisa dihabiskan otomatis!
      return game.drawCount === 1;
    };

    game.stepAutoComplete = function () {
      if (!game.canAutoComplete()) return false;
      if (game.autoOneFoundation()) return true;
      if (game.drawCount === 1 && (game.stock.length > 0 || game.waste.length > 0)) {
        return game.drawStock();
      }
      return false;
    };

    game.getHint = function () {
      if (game.done || game.deadlocked) return null;
      return chooseStrategicMove(game, game.drawCount);
    };

    game.foundationCount = function () {
      return countFoundationCards(game.foundations);
    };

    return game;
  }

  /* ---------- Pemecah Deterministik Penuh (Untuk Bukti 50/50 di Node & Referensi) ---------- */
  function stateKey(g) {
    let s = '';
    for (let f = 0; f < 4; f++) {
      const p = g.foundations[f];
      s += (p.length ? p[p.length - 1] : -1) + ',';
    }
    s += '|';
    for (let c = 0; c < 7; c++) {
      const col = g.tableau[c];
      for (let i = 0; i < col.length; i++) s += (col[i].faceUp ? col[i].id : 'x') + '.';
      s += '/';
    }
    s += '|' + g.stock.length + ':' + g.waste.length + ':' + (g.waste.length ? g.waste[g.waste.length - 1].id : -1);
    return s;
  }

  function solveLevel(levelDef, maxSteps) {
    const g = createGame(levelDef, { noHistory: true, skipDeadlock: true });
    const seen = new Set();
    const limit = maxSteps || 500;
    let steps = 0;
    while (!g.done && steps < limit) {
      const k = stateKey(g);
      if (seen.has(k)) break;
      seen.add(k);
      const mv = chooseStrategicMove(g, g.drawCount);
      if (!mv) break;
      if (!g.applyMoveObj(mv)) break;
      steps++;
    }
    return { solved: g.won, steps, score: g.score, stars: g.stars, foundationCount: g.foundationCount() };
  }

  /* ---------- Otak AI Battle (easy / medium / hard, memakai ai.rand()) ---------- */
  function listLegalBotMoves(g) {
    const moves = [];
    for (let c = 0; c < 7; c++) {
      const col = g.tableau[c];
      if (!col.length) continue;
      const topId = col[col.length - 1].id;
      const f = findFoundationSlot(topId, g.foundations);
      if (f >= 0) moves.push({ type: 't2f', from: c, index: col.length - 1, to: f });

      let firstUp = 0;
      while (firstUp < col.length && !col[firstUp].faceUp) firstUp++;
      if (firstUp < col.length) {
        const id = col[firstUp].id;
        for (let dst = 0; dst < 7; dst++) {
          if (dst === c) continue;
          if (firstUp === 0 && g.tableau[dst].length === 0) continue;
          if (canPlaceOnTableau(id, g.tableau[dst])) {
            moves.push({ type: 't2t', from: c, index: firstUp, to: dst });
          }
        }
      }
    }
    if (g.waste.length) {
      const id = g.waste[g.waste.length - 1].id;
      const f = findFoundationSlot(id, g.foundations);
      if (f >= 0) moves.push({ type: 'w2f', to: f });
      for (let dst = 0; dst < 7; dst++) {
        if (canPlaceOnTableau(id, g.tableau[dst])) moves.push({ type: 'w2t', to: dst });
      }
    }
    if (g.stock.length > 0) moves.push({ type: 'draw' });
    else if (g.waste.length > 0) moves.push({ type: 'recycle' });
    return moves;
  }

  function chooseBotMove(g, aiLevel, rand) {
    const r = rand || (() => 0.5);
    if (g.done) return null;
    if (aiLevel === 'hard' && g.canAutoComplete()) {
      return { type: 'auto' };
    }
    const best = chooseStrategicMove(g, g.drawCount);
    if (!best) return null;

    if (aiLevel === 'easy') {
      // Pemula: kadang mengambil stok dulu atau memilih langkah legal acak
      if (r() < 0.32 && (g.stock.length > 0 || g.waste.length > 0) && best.type !== 't2f' && best.type !== 'w2f') {
        return g.stock.length > 0 ? { type: 'draw' } : { type: 'recycle' };
      }
      if (r() < 0.22) {
        const all = listLegalBotMoves(g);
        if (all.length) return all[Math.floor(r() * all.length)];
      }
    } else if (aiLevel === 'medium') {
      if (r() < 0.1 && best.type !== 't2f' && best.type !== 'w2f') {
        const all = listLegalBotMoves(g);
        if (all.length) return all[Math.floor(r() * all.length)];
      }
    }
    return best;
  }

  /* ---------- Antarmuka ---------- */
  const { sound } = window.Supis;

  // Suara khas kartu Solitaire Istana
  sound.define({
    'sol-move': [['noise', 2200, 900, 0.045, 0.22, 0], ['triangle', 420, 320, 0.05, 0.18, 0]],
    'sol-flip': [['noise', 3800, 1800, 0.04, 0.24, 0], ['triangle', 520, 740, 0.06, 0.18, 0.01]],
    'sol-found': [['triangle', 660, 660, 0.06, 0.24, 0], ['sine', 988, 1319, 0.14, 0.22, 0.04]],
    'sol-complete': [
      ['triangle', 523, 523, 0.08, 0.24, 0],
      ['triangle', 659, 659, 0.08, 0.24, 0.07],
      ['triangle', 784, 784, 0.09, 0.25, 0.14],
      ['sine', 1047, 1568, 0.26, 0.24, 0.21],
    ],
    'sol-undo': [['triangle', 520, 310, 0.09, 0.24, 0]],
    'sol-hint': [['sine', 880, 1175, 0.1, 0.2, 0], ['sine', 1319, 1319, 0.14, 0.18, 0.08]],
    'sol-dead': [['triangle', 310, 250, 0.12, 0.25, 0], ['triangle', 240, 185, 0.22, 0.26, 0.14]],
  });

  // PRNG visual terpisah agar efek partikel TIDAK pernah mengganggu Math.random() gameplay!
  const fxRand = Supis.randomFrom(20260719);

  // Tombol bar bawah (4 tombol sentuh besar >= 44px CSS di HP 375px)
  const BTN_GAP = 6;
  const BTN_W = 111;
  const BTN_START_X = 9;
  const BTN_UNDO = { x: BTN_START_X, y: BAR_Y, w: BTN_W, h: BAR_H, label: 'Urungkan', sub: '[Z]' };
  const BTN_HINT = { x: BTN_START_X + (BTN_W + BTN_GAP), y: BAR_Y, w: BTN_W, h: BAR_H, label: 'Petunjuk', sub: '[H]' };
  const BTN_AUTO = { x: BTN_START_X + (BTN_W + BTN_GAP) * 2, y: BAR_Y, w: BTN_W, h: BAR_H, label: 'Otomatis', sub: '[A]' };
  const BTN_STOCK = { x: BTN_START_X + (BTN_W + BTN_GAP) * 3, y: BAR_Y, w: BTN_W, h: BAR_H, label: 'Stok', sub: '' };
  const BTN_AUTO_BANNER = { x: 76, y: 552, w: 328, h: 52 };

  let game = null;
  let particles = [];
  let rings = [];
  let floaters = [];
  let flights = [];
  let hintState = null; // { move, timer }
  let autoCompleting = false;
  let autoTimer = 0;
  let drag = null;
  let cursor = { row: 1, col: 0, cardOffset: 0 }; // row 0: stok/buangan/fondasi, row 1: tableau
  let cursorActive = false;
  let shake = 0;

  let bgCache = null;
  let bgCacheKey = '';

  function currentSkin() {
    return Supis.skins.data('solitaire-istana');
  }

  function getPalaceCleared() {
    let savedCleared = 0;
    try {
      if (Supis.account && Supis.account.progress) {
        savedCleared = Supis.account.progress('solitaire-istana').cleared || 0;
      }
    } catch (err) {
      savedCleared = 0;
    }
    const minFromLevel = game ? Math.max(0, game.level - 1) : 0;
    return clamp(Math.max(savedCleared, minFromLevel), 0, 50);
  }

  function resetFx() {
    particles = [];
    rings = [];
    floaters = [];
    flights = [];
    hintState = null;
    autoCompleting = false;
    autoTimer = 0;
    drag = null;
    shake = 0;
  }

  function trimFx() {
    if (particles.length > 90) particles.splice(0, particles.length - 90);
    if (rings.length > 16) rings.splice(0, rings.length - 16);
    if (floaters.length > 12) floaters.splice(0, floaters.length - 12);
    if (flights.length > 16) flights.splice(0, flights.length - 16);
  }

  function addFloater(x, y, text, color, size) {
    floaters.push({ x, y, text, color: color || '#ffe678', size: size || 17, life: 0.95, maxLife: 0.95 });
    trimFx();
  }

  function roundRect(c, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function drawStar(c, x, y, outerR, innerR, points, rot, color) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const rad = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
  }

  /* ---------- Hitung Posisi Kartu di Tableau & Buangan ---------- */
  function computeColPositions(col) {
    const n = col.length;
    if (n === 0) return [];
    let downCount = 0;
    let upExposed = 0;
    for (let i = 0; i < n - 1; i++) {
      if (col[i].faceUp) upExposed++;
      else downCount++;
    }
    let downStep = 11;
    let upStep = 26;
    const maxSpan = TABLEAU_MAX_BOTTOM - TABLEAU_Y - CARD_H;
    const rawSpan = downCount * downStep + upExposed * upStep;
    if (rawSpan > maxSpan && rawSpan > 0) {
      const scale = maxSpan / rawSpan;
      upStep = Math.max(18, Math.floor(upStep * scale));
      downStep = Math.max(7, Math.floor(downStep * scale));
      // Jika masih sedikit melebihi batas bawah, kompres lagi proporsional
      const adj = downCount * downStep + upExposed * upStep;
      if (adj > maxSpan && upExposed > 0) {
        upStep = Math.max(15, (maxSpan - downCount * downStep) / upExposed);
      }
    }

    const ys = [];
    let y = TABLEAU_Y;
    for (let i = 0; i < n; i++) {
      ys.push(y);
      y += col[i].faceUp ? upStep : downStep;
    }
    return ys;
  }

  function getWastePositions() {
    if (!game || !game.waste.length) return [];
    const baseX = colX(1);
    const n = game.waste.length;
    if (game.drawCount === 1) {
      return [{ index: n - 1, card: game.waste[n - 1], x: baseX, y: TOP_ROW_Y, playable: true }];
    }
    const vis = Math.min(3, n);
    const start = n - vis;
    const out = [];
    for (let i = 0; i < vis; i++) {
      const idx = start + i;
      out.push({
        index: idx,
        card: game.waste[idx],
        x: baseX + i * 20,
        y: TOP_ROW_Y,
        playable: idx === n - 1,
      });
    }
    return out;
  }

  function getCardScreenPos(zone, colOrIdx, cardIdx) {
    if (zone === 'stock') return { x: colX(0), y: TOP_ROW_Y };
    if (zone === 'waste') {
      const wp = getWastePositions();
      if (wp.length) return { x: wp[wp.length - 1].x, y: TOP_ROW_Y };
      return { x: colX(1), y: TOP_ROW_Y };
    }
    if (zone === 'foundation') return { x: colX(3 + colOrIdx), y: TOP_ROW_Y };
    if (zone === 'tableau') {
      const col = game.tableau[colOrIdx];
      const ys = computeColPositions(col);
      const y = ys.length ? ys[clamp(cardIdx !== undefined ? cardIdx : ys.length - 1, 0, ys.length - 1)] : TABLEAU_Y;
      return { x: colX(colOrIdx), y };
    }
    return { x: W * 0.5, y: H * 0.5 };
  }

  function launchFlight(cardIds, sx, sy, tx, ty) {
    if (Supis.reducedMotion || Supis.bot) return;
    flights.push({
      cardIds: cardIds.slice(),
      sx,
      sy,
      tx,
      ty,
      t: 0,
      dur: 0.14,
    });
    trimFx();
  }

  /* ---------- Event Handler dari Logika Game ---------- */
  function handleGameEvent(name, data) {
    const sk = currentSkin();
    if (name === 'move') {
      hintState = null;
      if (data.type === 't2f' || data.type === 'w2f') {
        const dest = getCardScreenPos('foundation', data.to);
        const src = data.type === 't2f'
          ? { x: colX(data.from), y: TABLEAU_Y + Math.min(data.fromIndex * 22, 220) }
          : { x: colX(1), y: TOP_ROW_Y };
        if (!drag || !drag.dragging) launchFlight([data.cardId], src.x, src.y, dest.x, dest.y);

        const pitch = 1 + Math.min(data.streak || 1, 8) * 0.055;
        if (data.pileComplete) {
          sound.play('sol-complete');
          if (!Supis.reducedMotion) {
            shake = 6;
            sk.spawnFx(particles, rings, dest.x + CARD_W * 0.5, dest.y + CARD_H * 0.5, 'complete', fxRand);
            trimFx();
          }
          addFloater(dest.x + CARD_W * 0.5, dest.y + 10, 'SUIT LENGKAP!', '#ffe46b', 18);
        } else {
          sound.play('sol-found', pitch);
          if (!Supis.reducedMotion) {
            sk.spawnFx(particles, rings, dest.x + CARD_W * 0.5, dest.y + CARD_H * 0.5, 'foundation', fxRand);
            trimFx();
          }
          if (data.points > 0) {
            addFloater(dest.x + CARD_W * 0.5, dest.y + 14, '+' + data.points, '#ffe87c', 16);
          }
        }
      } else {
        sound.play('sol-move');
        const dest = getCardScreenPos('tableau', data.to, data.toIndex);
        if (!drag || !drag.dragging) {
          const ids = data.cardIds || [data.cardId];
          const src = data.type === 'w2t'
            ? { x: colX(1), y: TOP_ROW_Y }
            : data.type === 'f2t'
              ? getCardScreenPos('foundation', data.from)
              : { x: colX(data.from), y: TABLEAU_Y + Math.min(data.fromIndex * 20, 220) };
          launchFlight(ids, src.x, src.y, dest.x, dest.y);
        }
        if (data.points > 0) {
          addFloater(dest.x + CARD_W * 0.5, dest.y + 10, '+' + data.points, '#a8ffdf', 15);
        }
      }
    } else if (name === 'reveal') {
      const pos = getCardScreenPos('tableau', data.col, data.index);
      sound.play('sol-flip');
      if (!Supis.reducedMotion) {
        sk.spawnFx(particles, rings, pos.x + CARD_W * 0.5, pos.y + CARD_H * 0.4, 'flip', fxRand);
        trimFx();
      }
      if (data.points > 0) {
        addFloater(pos.x + CARD_W * 0.5, pos.y - 4, '+' + data.points, '#9bf7ff', 15);
      }
    } else if (name === 'draw' || name === 'recycle') {
      hintState = null;
      sound.play('sol-flip', name === 'recycle' ? 0.82 : 1.05);
    } else if (name === 'undo') {
      hintState = null;
      autoCompleting = false;
      sound.play('sol-undo');
    } else if (name === 'deadlock') {
      autoCompleting = false;
      sound.play('sol-dead');
    } else if (name === 'win') {
      autoCompleting = false;
      bgCacheKey = '';
      if (!Supis.reducedMotion) {
        shake = 7;
        for (let f = 0; f < 4; f++) {
          const p = getCardScreenPos('foundation', f);
          sk.spawnFx(particles, rings, p.x + CARD_W * 0.5, p.y + CARD_H * 0.5, 'win', fxRand);
        }
        trimFx();
      }
      syncHud();
      const lv = game.levelDef;
      shell.finish({
        result: 'win',
        stars: data.stars,
        score: data.score,
        title: lv.isBoss ? 'Istana Babak ' + lv.chapter + ' Rampung!' : 'Babak ' + lv.level + ' Tuntas!',
        message: 'Selesai dalam ' + data.moves + ' langkah (' + Supis.formatTime(data.elapsed) + '). Bonus +' + Supis.formatNumber(data.winBonus) + '.',
      });
    }
  }

  /* ---------- Mount Shell ---------- */
  const shell = Supis.mount({
    id: 'solitaire-istana',
    hud: [
      { id: 'level', label: 'Babak', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'found', label: 'Fondasi', value: '0/52' },
    ],
    pausable: true,
    intro: {
      title: 'Solitaire Istana',
      text: 'Susun 52 kartu Klondike dan pugar Istana Nusantara di 50 babak.',
    },
    campaign,
    onStart({ level, reason }) {
      startLevel(level, reason === 'battle');
    },
    onReady() {
      previewLevel(shell.level);
    },
    onPause() {},
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Meja Solitaire Istana');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  document.addEventListener('supis:skin', () => {
    bgCacheKey = '';
  });

  function syncHud() {
    if (!game) return;
    shell.setHud('level', game.level + '/' + campaign.length);
    shell.setHud('score', game.score);
    shell.setHud('found', game.foundationCount() + '/52');
  }

  function startLevel(levelNum, isBattle) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    game = createGame(def, { battle: isBattle, onEvent: handleGameEvent });
    bgCacheKey = '';
    cursor = { row: 1, col: 0, cardOffset: 0 };
    cursorActive = false;
    syncHud();
  }

  function previewLevel(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    game = createGame(def);
    bgCacheKey = '';
    syncHud();
  }

  /* ---------- Lukisan Latar Meja & Pemugaran Istana Nusantara (5 Tahap) ---------- */
  function drawPalaceStatic(g, stageObj) {
    const st = stageObj.stage;

    // 1. Gradien langit sesuai tahap istana
    const sky = g.createLinearGradient(0, 0, 0, PALACE_H);
    sky.addColorStop(0, stageObj.skyTop);
    sky.addColorStop(0.58, stageObj.skyMid);
    sky.addColorStop(1, stageObj.skyBot);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, PALACE_H);

    // Cahaya lembut di belakang istana
    const glow = g.createRadialGradient(W * 0.5, PALACE_H - 12, 8, W * 0.5, PALACE_H - 12, 165);
    glow.addColorStop(0, st >= 5 ? 'rgba(255, 232, 125, 0.42)' : st >= 4 ? 'rgba(255, 198, 118, 0.3)' : 'rgba(255, 224, 156, 0.22)');
    glow.addColorStop(1, 'rgba(255, 224, 156, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, PALACE_H);

    // Bukit jauh lembut
    g.fillStyle = 'rgba(12, 22, 32, 0.34)';
    g.beginPath();
    g.moveTo(0, PALACE_H);
    g.quadraticCurveTo(95, PALACE_H - 36, 190, PALACE_H - 18);
    g.quadraticCurveTo(300, PALACE_H - 42, 410, PALACE_H - 22);
    g.lineTo(W, PALACE_H - 14);
    g.lineTo(W, PALACE_H);
    g.closePath();
    g.fill();

    const baseY = PALACE_H;

    // 2. Arsitektur Istana Nusantara bertahap (1 -> 5)
    if (st === 1) {
      // Tahap 1: Reruntuhan Gerbang (dinding batu tua patah, semak, puing dibersihkan)
      g.fillStyle = '#4f4640';
      g.fillRect(58, baseY - 26, 62, 26);
      g.fillRect(360, baseY - 22, 66, 22);
      // Gerbang batu setengah runtuh
      g.fillStyle = '#685b52';
      g.beginPath();
      g.moveTo(174, baseY);
      g.lineTo(174, baseY - 46);
      g.lineTo(196, baseY - 56);
      g.lineTo(212, baseY - 42);
      g.lineTo(212, baseY);
      g.closePath();
      g.fill();

      g.beginPath();
      g.moveTo(268, baseY);
      g.lineTo(268, baseY - 38);
      g.lineTo(286, baseY - 50);
      g.lineTo(306, baseY - 36);
      g.lineTo(306, baseY);
      g.closePath();
      g.fill();

      // Semak & sulur hijau tua
      g.fillStyle = '#2e593d';
      for (const [bx, by, br] of [[92, baseY - 4, 16], [164, baseY - 2, 14], [316, baseY - 2, 15], [398, baseY - 4, 17]]) {
        g.beginPath();
        g.arc(bx, by, br, Math.PI, Math.PI * 2);
        g.fill();
      }
    } else {
      // Tembok batu utuh (Tahap 2+)
      g.fillStyle = st >= 5 ? '#594228' : '#4a4347';
      g.fillRect(42, baseY - 30, W - 84, 30);
      g.fillStyle = st >= 5 ? '#d4a33d' : '#857870';
      g.fillRect(42, baseY - 32, W - 84, 3);

      // Gerbang Candi Bentar megah di tengah (Tahap 2+)
      const gateCol = st >= 5 ? '#c79332' : st >= 4 ? '#755c54' : '#6c625b';
      const trimCol = st >= 5 ? '#ffe37a' : '#d6b06b';
      g.fillStyle = gateCol;
      // Pilar kiri & kanan gerbang
      g.beginPath();
      g.moveTo(192, baseY);
      g.lineTo(192, baseY - 54);
      g.lineTo(212, baseY - 68);
      g.lineTo(222, baseY - 54);
      g.lineTo(222, baseY);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(258, baseY);
      g.lineTo(258, baseY - 54);
      g.lineTo(268, baseY - 68);
      g.lineTo(288, baseY - 54);
      g.lineTo(288, baseY);
      g.closePath();
      g.fill();

      // Lengkungan pintu gerbang bercahaya
      g.fillStyle = st >= 4 ? '#ffdf85' : '#ffbe5c';
      g.beginPath();
      g.arc(W * 0.5, baseY - 14, 14, Math.PI, 0);
      g.lineTo(W * 0.5 + 14, baseY);
      g.lineTo(W * 0.5 - 14, baseY);
      g.closePath();
      g.fill();

      if (st >= 3) {
        // Tahap 3+: Menara Kembar & Taman (proporsi pas di bawah bilah judul 26px)
        const towerCol = st >= 5 ? '#9c6e22' : '#4e596e';
        const roofCol = st >= 5 ? '#ffd659' : st >= 4 ? '#b8423b' : '#2a7d6c';
        for (const tx of [104, 376]) {
          g.fillStyle = towerCol;
          g.fillRect(tx - 21, baseY - 52, 42, 52);
          // Atap bertingkat Nusantara
          g.fillStyle = roofCol;
          g.beginPath();
          g.moveTo(tx - 29, baseY - 50);
          g.lineTo(tx, baseY - 70);
          g.lineTo(tx + 29, baseY - 50);
          g.closePath();
          g.fill();
          g.strokeStyle = trimCol;
          g.lineWidth = 1.4;
          g.stroke();
          // Jendela menara menyala
          g.fillStyle = '#ffe585';
          roundRect(g, tx - 6, baseY - 40, 12, 15, 5);
          g.fill();
        }
        // Pohon taman rindang & bunga
        g.fillStyle = '#247551';
        for (const [tx, ty] of [[54, baseY - 6], [154, baseY - 5], [326, baseY - 5], [426, baseY - 6]]) {
          g.beginPath();
          g.arc(tx, ty, 14, Math.PI, Math.PI * 2);
          g.fill();
          g.fillStyle = '#ff8fab';
          g.beginPath();
          g.arc(tx - 5, ty - 6, 2.2, 0, Math.PI * 2);
          g.arc(tx + 5, ty - 7, 2.2, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#247551';
        }
      }

      if (st >= 4) {
        // Tahap 4+: Balairung Agung megah di tengah
        const hallCol = st >= 5 ? '#a87622' : '#5e465c';
        const hallRoof = st >= 5 ? '#f5c23b' : '#9c2c38';
        g.fillStyle = hallCol;
        g.fillRect(166, baseY - 46, 148, 46);

        // Atap Joglo Agung melengkung
        g.fillStyle = hallRoof;
        g.beginPath();
        g.moveTo(152, baseY - 44);
        g.quadraticCurveTo(200, baseY - 54, W * 0.5, baseY - 74);
        g.quadraticCurveTo(280, baseY - 54, 328, baseY - 44);
        g.closePath();
        g.fill();
        g.strokeStyle = '#ffe078';
        g.lineWidth = 1.8;
        g.stroke();

        // Jendela kaca berwarna bercahaya di Balairung
        const winCols = ['#ffdf6b', '#7ceeff', '#ff8fab', '#7ceeff', '#ffdf6b'];
        for (let i = 0; i < 5; i++) {
          const wx = 186 + i * 27;
          g.fillStyle = winCols[i];
          roundRect(g, wx - 5.5, baseY - 37, 11, 15, 5);
          g.fill();
        }
        // Pintu gerbang agung di tengah
        g.fillStyle = '#ffe994';
        roundRect(g, W * 0.5 - 13, baseY - 22, 26, 22, 10);
        g.fill();
      }

      if (st >= 5) {
        // Tahap 5: Kubah Emas Sempurna + Puncak Mahkota (100% bebas di bawah bilah judul!)
        const domeGrad = g.createLinearGradient(W * 0.5 - 26, baseY - 76, W * 0.5 + 26, baseY - 48);
        domeGrad.addColorStop(0, '#fff4ad');
        domeGrad.addColorStop(0.5, '#f5c036');
        domeGrad.addColorStop(1, '#b57b10');
        g.fillStyle = domeGrad;
        g.beginPath();
        g.arc(W * 0.5, baseY - 54, 22, Math.PI, 0);
        g.closePath();
        g.fill();
        g.strokeStyle = '#fff5c4';
        g.lineWidth = 1.6;
        g.stroke();

        // Puncak menara emas
        g.strokeStyle = '#ffe87c';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(W * 0.5, baseY - 76);
        g.lineTo(W * 0.5, baseY - 82);
        g.stroke();
      }
    }

    // Garis pemisah emas megah antara Istana dan Meja Kartu
    g.fillStyle = '#2b1a0c';
    g.fillRect(0, PALACE_H - 2, W, 6);
    g.fillStyle = '#e8b648';
    g.fillRect(0, PALACE_H - 1, W, 3);
  }

  function ensureBgCache() {
    const sk = currentSkin();
    const cleared = getPalaceCleared();
    const stageObj = getPalaceStage(cleared);
    const key = sk.id + ':' + stageObj.stage;
    if (bgCache && bgCacheKey === key) return bgCache;

    if (!bgCache) {
      bgCache = document.createElement('canvas');
      bgCache.width = W;
      bgCache.height = H;
    }
    bgCacheKey = key;
    const g = bgCache.getContext('2d');

    // 1. Pemandangan Istana di bagian atas
    drawPalaceStatic(g, stageObj);

    // 2. Permukaan meja beludru kartu di bawah istana
    const felt = g.createRadialGradient(W * 0.5, 340, 20, W * 0.5, 370, 380);
    felt.addColorStop(0, sk.theme.feltA);
    felt.addColorStop(1, sk.theme.feltB);
    g.fillStyle = felt;
    g.fillRect(0, PALACE_H + 3, W, BAR_Y - (PALACE_H + 3));

    // Garis hias halus di meja
    g.strokeStyle = 'rgba(255, 228, 148, 0.14)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(10, TABLEAU_Y - 5);
    g.lineTo(W - 10, TABLEAU_Y - 5);
    g.stroke();

    // 3. Bilah tombol bawah
    g.fillStyle = sk.theme.barBg;
    g.fillRect(0, BAR_Y - 4, W, H - (BAR_Y - 4));
    g.fillStyle = sk.theme.barBorder;
    g.fillRect(0, BAR_Y - 4, W, 2.5);

    return bgCache;
  }

  function drawPalaceDynamic(time) {
    const cleared = getPalaceCleared();
    const stageObj = getPalaceStage(cleared);
    const st = stageObj.stage;
    const t = Supis.reducedMotion ? 0 : time;
    const baseY = PALACE_H;

    // Efek hidup ringan per tahap Istana
    if (st >= 2) {
      // Obor menyala di gerbang
      for (const ox of [186, 294]) {
        const flick = 1 + Math.sin(t * 11 + ox) * 0.18;
        ctx.fillStyle = 'rgba(255, 190, 72, 0.32)';
        ctx.beginPath();
        ctx.arc(ox, baseY - 38, 9 * flick, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe57f';
        ctx.beginPath();
        ctx.arc(ox, baseY - 38, 3.6 * flick, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (st === 3) {
      // Air mancur memancar di tengah taman
      const drop = (t * 2.2) % 1;
      ctx.strokeStyle = 'rgba(152, 245, 255, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(W * 0.5, baseY - 10);
      ctx.quadraticCurveTo(W * 0.5 - 12, baseY - 32 - drop * 6, W * 0.5 - 20, baseY - 12);
      ctx.moveTo(W * 0.5, baseY - 10);
      ctx.quadraticCurveTo(W * 0.5 + 12, baseY - 32 - drop * 6, W * 0.5 + 20, baseY - 12);
      ctx.stroke();
    }
    if (st >= 5) {
      // Panji berkibar & kilau bintang emas
      const wave = Math.sin(t * 4.5) * 3;
      for (const bx of [104, 376]) {
        ctx.fillStyle = '#e0314b';
        ctx.beginPath();
        ctx.moveTo(bx, baseY - 70);
        ctx.lineTo(bx + 18, baseY - 67 + wave);
        ctx.lineTo(bx, baseY - 62);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 6; i++) {
        const sx = 42 + i * 78;
        const sy = 36 + (i % 2) * 14;
        const alpha = 0.45 + 0.45 * Math.sin(t * 3 + i * 1.3);
        ctx.save();
        ctx.globalAlpha = alpha;
        drawStar(ctx, sx, sy, 4, 1.5, 4, t * 0.6 + i, '#fff4b0');
        ctx.restore();
      }
    }

    // Bilah Status Pemugaran Istana ramping di puncak kanvas (0..26px, tanpa menutupi kubah!)
    ctx.fillStyle = 'rgba(8, 16, 24, 0.78)';
    ctx.fillRect(0, 0, W, 26);
    ctx.fillStyle = 'rgba(255, 224, 125, 0.42)';
    ctx.fillRect(0, 25, W, 1.2);

    ctx.fillStyle = '#fff5d1';
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Istana ' + cleared + '/50 · ' + stageObj.title, 10, 13.5, 290);

    const lv = game ? game.levelDef : campaign[0];
    ctx.fillStyle = lv.isBoss ? '#ffe46b' : '#b8f7dc';
    ctx.textAlign = 'right';
    const movesNow = game ? game.moves : 0;
    const modeTag = (lv.isBoss ? 'BOS · ' : '') + 'Ambil ' + lv.drawCount + ' · Lgk ' + movesNow;
    ctx.fillText(modeTag, W - 10, 13.5, 175);
  }

  /* ---------- Gambar Slot Kosong, Stok, Buangan, Fondasi, Tableau ---------- */
  function drawEmptySlot(x, y, label, suitIdx, highlight) {
    const sk = currentSkin();
    roundRect(ctx, x, y, CARD_W, CARD_H, 7);
    ctx.fillStyle = sk.theme.slotFill;
    ctx.fill();
    ctx.strokeStyle = highlight ? '#ffe052' : sk.theme.slotBorder;
    ctx.lineWidth = highlight ? 2.8 : 1.5;
    ctx.stroke();

    if (suitIdx !== undefined && suitIdx >= 0) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      sk.drawSuitIcon(ctx, suitIdx, x + CARD_W * 0.5, y + CARD_H * 0.54, 28, (suitIdx & 1) ? '#ff8b94' : '#d8e6f0');
      ctx.restore();
    }
    if (label) {
      ctx.fillStyle = 'rgba(255, 240, 195, 0.58)';
      ctx.font = '700 18px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + CARD_W * 0.5, suitIdx >= 0 ? y + 18 : y + CARD_H * 0.5);
    }
  }

  function isCardBeingDragged(cardId) {
    if (!drag || !drag.dragging) return false;
    return drag.cardIds.indexOf(cardId) >= 0;
  }

  function isCardInFlight(cardId) {
    for (let i = 0; i < flights.length; i++) {
      if (flights[i].cardIds.indexOf(cardId) >= 0) return true;
    }
    return false;
  }

  function drawTopRow(time) {
    const sk = currentSkin();
    const hm = hintState ? hintState.move : null;

    // 1. Stok (kolom 0)
    const sx = colX(0);
    const stockHint = hm && (hm.type === 'draw' || hm.type === 'recycle');
    if (game.stock.length > 0) {
      // Efek tumpukan tipis
      if (game.stock.length > 8) {
        roundRect(ctx, sx + 2, TOP_ROW_Y + 3, CARD_W, CARD_H, 7);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fill();
      }
      sk.drawCardBack(ctx, sx, TOP_ROW_Y, CARD_W, CARD_H, time, { hint: stockHint });
      // Lencana sisa kartu stok
      roundRect(ctx, sx + 14, TOP_ROW_Y + CARD_H - 24, CARD_W - 28, 20, 6);
      ctx.fillStyle = 'rgba(10, 18, 20, 0.85)';
      ctx.fill();
      ctx.fillStyle = '#ffe896';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(game.stock.length), sx + CARD_W * 0.5, TOP_ROW_Y + CARD_H - 13.5);
    } else {
      drawEmptySlot(sx, TOP_ROW_Y, '', -1, stockHint);
      // Ikon panah ulang bila buangan masih ada
      ctx.strokeStyle = game.waste.length > 0 ? '#ffe066' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx + CARD_W * 0.5, TOP_ROW_Y + CARD_H * 0.5, 14, 0.4, Math.PI * 1.85);
      ctx.stroke();
      if (game.waste.length > 0) {
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.moveTo(sx + CARD_W * 0.5 + 14, TOP_ROW_Y + CARD_H * 0.5 - 9);
        ctx.lineTo(sx + CARD_W * 0.5 + 18, TOP_ROW_Y + CARD_H * 0.5 + 2);
        ctx.lineTo(sx + CARD_W * 0.5 + 7, TOP_ROW_Y + CARD_H * 0.5 - 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 2. Buangan / Waste (kolom 1, kipas 3 kartu pada Ambil 3)
    const wx = colX(1);
    drawEmptySlot(wx, TOP_ROW_Y, '', -1, false);
    const wPos = getWastePositions();
    for (let i = 0; i < wPos.length; i++) {
      const wp = wPos[i];
      if (isCardBeingDragged(wp.card.id) || isCardInFlight(wp.card.id)) continue;
      const isHint = wp.playable && hm && (hm.type === 'w2f' || hm.type === 'w2t');
      sk.drawCardFace(ctx, wp.x, wp.y, CARD_W, CARD_H, cardSuit(wp.card.id), cardRank(wp.card.id), time, {
        hint: isHint,
      });
    }

    // 3. 4 Fondasi (kolom 3..6)
    for (let f = 0; f < 4; f++) {
      const fx = colX(3 + f);
      const pile = game.foundations[f];
      const fHint = hm && (hm.type === 't2f' || hm.type === 'w2f') && hm.to === f;
      drawEmptySlot(fx, TOP_ROW_Y, 'A', f, fHint);
      if (pile.length > 0) {
        let topIdx = pile.length - 1;
        // Jika kartu teratas sedang diseret atau terbang, tampilkan kartu di bawahnya
        if (isCardBeingDragged(pile[topIdx]) || isCardInFlight(pile[topIdx])) {
          topIdx -= 1;
        }
        if (topIdx >= 0) {
          const cid = pile[topIdx];
          sk.drawCardFace(ctx, fx, TOP_ROW_Y, CARD_W, CARD_H, cardSuit(cid), cardRank(cid), time, {
            hint: fHint,
            selected: pile.length === 13,
          });
        }
      }
    }

    // Kursor keyboard di baris atas
    if (cursorActive && cursor.row === 0) {
      const cx = colX(cursor.col === 2 ? 1 : cursor.col);
      roundRect(ctx, cx - 2, TOP_ROW_Y - 2, CARD_W + 4, CARD_H + 4, 8);
      ctx.strokeStyle = '#7ceeff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function drawTableau(time) {
    const sk = currentSkin();
    const hm = hintState ? hintState.move : null;

    for (let c = 0; c < 7; c++) {
      const x = colX(c);
      const col = game.tableau[c];
      const dstHint = hm && (hm.type === 't2t' || hm.type === 'w2t') && hm.to === c;
      drawEmptySlot(x, TABLEAU_Y, 'K', -1, dstHint && col.length === 0);

      const ys = computeColPositions(col);
      for (let i = 0; i < col.length; i++) {
        const card = col[i];
        if (isCardBeingDragged(card.id) || isCardInFlight(card.id)) continue;

        const y = ys[i];
        if (!card.faceUp) {
          sk.drawCardBack(ctx, x, y, CARD_W, CARD_H, time);
        } else {
          const isSrcHint = hm && ((hm.type === 't2f' && hm.from === c && i === col.length - 1) ||
            (hm.type === 't2t' && hm.from === c && i >= hm.index));
          const isDstTop = dstHint && i === col.length - 1;
          // Cek apakah kartu di bawahnya terlihat penuh atau tertutup kartu berikutnya
          const covered = i < col.length - 1 && !isCardBeingDragged(col[i + 1].id);
          sk.drawCardFace(ctx, x, y, CARD_W, CARD_H, cardSuit(card.id), cardRank(card.id), time, {
            hint: isSrcHint || isDstTop,
            compactOnly: covered,
          });
        }
      }

      // Kursor keyboard di tableau
      if (cursorActive && cursor.row === 1 && cursor.col === c) {
        const cy = ys.length ? ys[clamp(ys.length - 1 - cursor.cardOffset, 0, ys.length - 1)] : TABLEAU_Y;
        roundRect(ctx, x - 2, cy - 2, CARD_W + 4, CARD_H + 4, 8);
        ctx.strokeStyle = '#7ceeff';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }

  function drawHintArrow(time) {
    if (!hintState || !hintState.move) return;
    const mv = hintState.move;
    let src = null;
    let dst = null;

    if (mv.type === 't2f') {
      src = getCardScreenPos('tableau', mv.from, mv.index);
      dst = getCardScreenPos('foundation', mv.to);
    } else if (mv.type === 'w2f') {
      src = getCardScreenPos('waste');
      dst = getCardScreenPos('foundation', mv.to);
    } else if (mv.type === 't2t') {
      src = getCardScreenPos('tableau', mv.from, mv.index);
      dst = getCardScreenPos('tableau', mv.to);
    } else if (mv.type === 'w2t') {
      src = getCardScreenPos('waste');
      dst = getCardScreenPos('tableau', mv.to);
    } else if (mv.type === 'draw' || mv.type === 'recycle') {
      const sx = colX(0);
      const bounce = Supis.reducedMotion ? 0 : Math.sin(time * 8) * 3;
      const pillY = TOP_ROW_Y + 30 + bounce;
      ctx.save();
      roundRect(ctx, sx + 1, pillY, CARD_W - 2, 26, 7);
      ctx.fillStyle = 'rgba(18, 12, 4, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#ffe052';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffe46b';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mv.type === 'draw' ? 'STOK' : 'ULANG', sx + CARD_W * 0.5, pillY + 13.5, CARD_W - 6);
      ctx.restore();
      return;
    }

    if (!src || !dst) return;
    const x1 = src.x + CARD_W * 0.5;
    const y1 = src.y + 22;
    const x2 = dst.x + CARD_W * 0.5;
    const y2 = dst.y + 26;
    const mx = (x1 + x2) * 0.5;
    const my = Math.min(y1, y2) - 28;
    const pulse = Supis.reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(time * 8);

    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#ffe052';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();

    // Ujung panah emas
    const ang = Math.atan2(y2 - my, x2 - mx);
    ctx.fillStyle = '#ffe052';
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(ang - 0.5) * 14, y2 - Math.sin(ang - 0.5) * 14);
    ctx.lineTo(x2 - Math.cos(ang + 0.5) * 14, y2 - Math.sin(ang + 0.5) * 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBanners(time) {
    if (!game || game.done) return;

    // 1. Tombol menyala SELESAIKAN OTOMATIS
    if (game.canAutoComplete() && !autoCompleting) {
      const pulse = Supis.reducedMotion ? 1 : 0.82 + 0.18 * Math.sin(time * 7);
      const b = BTN_AUTO_BANNER;
      roundRect(ctx, b.x, b.y, b.w, b.h, 14);
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, '#ffe46b');
      g.addColorStop(1, '#d99316');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 250, 210, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#241200';
      ctx.font = '800 18px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ SELESAIKAN OTOMATIS ★', b.x + b.w * 0.5, b.y + b.h * 0.5 + 0.5);
      return;
    }

    // 2. Spanduk Buntu (No More Moves) yang jelas & tidak menggantung diam
    if (game.deadlocked) {
      roundRect(ctx, 12, 548, W - 24, 54, 12);
      ctx.fillStyle = 'rgba(128, 22, 32, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#ffd666';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.fillStyle = '#fff8e6';
      ctx.font = '700 16px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Tidak ada langkah lagi! Urungkan atau Restart.', W * 0.5, 575, W - 44);
    }
  }

  function drawBottomBar(time) {
    const canUndo = game && game.history.length > 0 && !game.done;
    const autoReady = game && game.canAutoComplete() && !game.done;
    const stockHas = game && (game.stock.length > 0 || game.waste.length > 0) && !game.done;
    const pulse = Supis.reducedMotion ? 1 : 0.78 + 0.22 * Math.sin(time * 7);

    const btns = [
      {
        box: BTN_UNDO,
        title: 'Urungkan',
        sub: game && game.history.length ? 'Z (' + game.history.length + ')' : 'Tombol Z',
        enabled: canUndo,
        accent: false,
      },
      {
        box: BTN_HINT,
        title: 'Petunjuk',
        sub: 'Tombol H',
        enabled: Boolean(game && !game.done && !game.deadlocked),
        accent: false,
      },
      {
        box: BTN_AUTO,
        title: autoReady ? 'Tuntaskan' : 'Otomatis',
        sub: autoReady ? 'Siap! [A]' : 'Fondasi [A]',
        enabled: Boolean(game && !game.done),
        accent: autoReady,
      },
      {
        box: BTN_STOCK,
        title: game && game.stock.length > 0 ? 'Ambil ' + game.drawCount : 'Ulang Stok',
        sub: game ? 'Sisa ' + game.stock.length : '',
        enabled: stockHas,
        accent: false,
      },
    ];

    for (let i = 0; i < btns.length; i++) {
      const it = btns[i];
      const b = it.box;
      roundRect(ctx, b.x, b.y + 4, b.w, b.h - 8, 10);
      if (it.accent) {
        ctx.fillStyle = '#c98512';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 240, 148, ' + pulse.toFixed(2) + ')';
        ctx.lineWidth = 2.6;
      } else {
        ctx.fillStyle = it.enabled ? '#1f3630' : '#14201d';
        ctx.fill();
        ctx.strokeStyle = it.enabled ? 'rgba(240, 198, 104, 0.62)' : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1.6;
      }
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = it.accent ? '#1f1000' : it.enabled ? '#fff8e2' : 'rgba(220, 226, 224, 0.42)';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.fillText(it.title, b.x + b.w * 0.5, b.y + 24, b.w - 8);

      ctx.fillStyle = it.accent ? '#3b1e00' : it.enabled ? '#cde6dc' : 'rgba(200, 210, 206, 0.34)';
      ctx.font = '600 15px Lexend, sans-serif';
      ctx.fillText(it.sub, b.x + b.w * 0.5, b.y + 44, b.w - 8);
    }
  }

  function drawFlightsAndDrag(time) {
    const sk = currentSkin();

    // Kartu melayang mulus
    for (let i = 0; i < flights.length; i++) {
      const fl = flights[i];
      const p = clamp(fl.t / fl.dur, 0, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      const x = fl.sx + (fl.tx - fl.sx) * ease;
      const y = fl.sy + (fl.ty - fl.sy) * ease - Math.sin(p * Math.PI) * 14;
      for (let k = 0; k < fl.cardIds.length; k++) {
        const cid = fl.cardIds[k];
        sk.drawCardFace(ctx, x, y + k * 24, CARD_W, CARD_H, cardSuit(cid), cardRank(cid), time, { lifted: true });
      }
    }

    // Kartu yang sedang diseret pemain
    if (drag && drag.dragging) {
      const dx = drag.curX - drag.offsetX;
      const dy = drag.curY - drag.offsetY - 6;
      for (let i = 0; i < drag.cardIds.length; i++) {
        const cid = drag.cardIds[i];
        sk.drawCardFace(ctx, dx, dy + i * 25, CARD_W, CARD_H, cardSuit(cid), cardRank(cid), time, {
          lifted: true,
          compactOnly: i < drag.cardIds.length - 1,
        });
      }
    }
  }

  function render(time) {
    if (!game) return;
    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    const bg = ensureBgCache();
    if (bg) ctx.drawImage(bg, 0, 0);

    drawPalaceDynamic(time);
    drawTopRow(time);
    drawTableau(time);
    drawHintArrow(time);
    drawBanners(time);
    drawBottomBar(time);
    drawFlightsAndDrag(time);

    // Cincin riak / gelombang skin
    for (let i = 0; i < rings.length; i++) {
      const rg = rings[i];
      const p = 1 - rg.life / rg.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 2.6 * (1 - p) + 0.8;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Partikel kilau
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      if (pt.shape === 'star') {
        drawStar(ctx, pt.x, pt.y, pt.r * 1.4, pt.r * 0.55, 4, a * 2.5, pt.color);
      } else if (pt.shape === 'diamond') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - pt.r);
        ctx.lineTo(pt.x + pt.r, pt.y);
        ctx.lineTo(pt.x, pt.y + pt.r);
        ctx.lineTo(pt.x - pt.r, pt.y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * (0.5 + 0.5 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Teks skor melayang
    for (let i = 0; i < floaters.length; i++) {
      const fl = floaters[i];
      const a = clamp(fl.life / fl.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '700 ' + fl.size + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(8, 12, 16, 0.92)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function update(dt) {
    if (!game) return;
    if (shell.state === 'playing' && !game.done) {
      game.elapsed += dt;
    }

    if (hintState) {
      hintState.timer -= dt;
      if (hintState.timer <= 0) hintState = null;
    }

    // Selesaikan Otomatis beruntun dengan irama cepat memuaskan
    if (autoCompleting && !game.done) {
      autoTimer -= dt;
      if (autoTimer <= 0) {
        autoTimer = Supis.reducedMotion ? 0.04 : 0.085;
        if (!game.stepAutoComplete()) autoCompleting = false;
        syncHud();
      }
    }

    if (shake > 0) shake = Math.max(0, shake - dt * 24);

    for (let i = flights.length - 1; i >= 0; i--) {
      flights[i].t += dt;
      if (flights[i].t >= flights[i].dur) flights.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
      else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 170 * dt;
      }
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].life -= dt;
      floaters[i].y -= 24 * dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }
  }

  /* ---------- Interaksi Pointer (Ketuk Cepat + Seret Mulus) ---------- */
  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function triggerHint() {
    if (!game || game.done) return;
    const mv = game.getHint();
    if (!mv) {
      sound.play('sol-dead');
      addFloater(W * 0.5, 490, 'Tidak ada langkah tersisa!', '#ff9b85', 17);
      return;
    }
    hintState = { move: mv, timer: 4.0 };
    sound.play('sol-hint');
  }

  function triggerAutoAction() {
    if (!game || game.done) return;
    if (game.canAutoComplete()) {
      autoCompleting = true;
      autoTimer = 0;
      sound.play('click', 1.2);
      return;
    }
    if (game.autoOneFoundation()) {
      syncHud();
    } else {
      sound.play('error');
      addFloater(W * 0.5, 520, 'Belum ada kartu siap naik fondasi', '#ffd099', 15);
    }
  }

  function dropDraggedCard(pt) {
    if (!drag || !game || game.done) return false;
    const cardId = drag.cardIds[0];
    const single = drag.cardIds.length === 1;
    const dropCx = drag.curX - drag.offsetX + CARD_W * 0.5;
    const dropCy = drag.curY - drag.offsetY + CARD_H * 0.5;

    // 1. Cek fondasi jika 1 kartu dan dekat baris atas
    if (single && dropCy < TABLEAU_Y + 12) {
      let bestF = -1;
      let bestDist = 72;
      for (let f = 0; f < 4; f++) {
        if (!game.canMoveToFoundation(cardId, f)) continue;
        const fx = colX(3 + f) + CARD_W * 0.5;
        const fy = TOP_ROW_Y + CARD_H * 0.5;
        const d = Math.hypot(dropCx - fx, dropCy - fy);
        if (d < bestDist) {
          bestDist = d;
          bestF = f;
        }
      }
      if (bestF >= 0) {
        if (drag.zone === 'waste') return game.moveWasteToFoundation(bestF);
        if (drag.zone === 'tableau') return game.moveTableauToFoundation(drag.from, bestF);
      }
    }

    // 2. Cek 7 kolom tableau
    let bestCol = -1;
    let bestDist = 82;
    for (let c = 0; c < 7; c++) {
      if (drag.zone === 'tableau' && drag.from === c) continue;
      if (!game.canMoveToTableau(cardId, c)) continue;
      const cx = colX(c) + CARD_W * 0.5;
      const ys = computeColPositions(game.tableau[c]);
      const cy = ys.length ? ys[ys.length - 1] + CARD_H * 0.5 : TABLEAU_Y + CARD_H * 0.5;
      const dx = Math.abs(dropCx - cx);
      const dy = Math.abs(dropCy - cy);
      if (dx <= CARD_W * 0.95 && dy <= CARD_H * 1.4) {
        const d = Math.hypot(dx, dy * 0.45);
        if (d < bestDist) {
          bestDist = d;
          bestCol = c;
        }
      }
    }

    if (bestCol >= 0) {
      if (drag.zone === 'waste') return game.moveWasteToTableau(bestCol);
      if (drag.zone === 'tableau') return game.moveTableauToTableau(drag.from, drag.index, bestCol);
      if (drag.zone === 'foundation') return game.moveFoundationToTableau(drag.from, bestCol);
    }
    return false;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !game || game.done) return;
    event.preventDefault();
    cursorActive = false;
    const pt = view.toLogical(event);

    // 1. Spanduk Selesaikan Otomatis
    if (game.canAutoComplete() && !autoCompleting && hitRect(pt, BTN_AUTO_BANNER)) {
      triggerAutoAction();
      return;
    }

    // 2. 4 Tombol Bar Bawah
    if (pt.y >= BAR_Y - 4) {
      if (hitRect(pt, BTN_UNDO)) {
        if (game.undo()) syncHud();
        else sound.play('error');
      } else if (hitRect(pt, BTN_HINT)) {
        triggerHint();
      } else if (hitRect(pt, BTN_AUTO)) {
        triggerAutoAction();
      } else if (hitRect(pt, BTN_STOCK)) {
        if (game.drawStock()) syncHud();
        else sound.play('error');
      }
      return;
    }

    if (autoCompleting) return;

    // 3. Stok (kolom 0 baris atas)
    if (pt.x >= colX(0) - 4 && pt.x <= colX(0) + CARD_W + 4 && pt.y >= TOP_ROW_Y - 4 && pt.y <= TOP_ROW_Y + CARD_H + 4) {
      if (game.drawStock()) syncHud();
      else sound.play('error');
      return;
    }

    // 4. Kartu teratas Buangan / Waste
    const wPos = getWastePositions();
    if (wPos.length) {
      const top = wPos[wPos.length - 1];
      if (pt.x >= top.x && pt.x <= top.x + CARD_W && pt.y >= top.y && pt.y <= top.y + CARD_H) {
        drag = {
          pointerId: event.pointerId,
          zone: 'waste',
          from: 0,
          index: top.index,
          cardIds: [top.card.id],
          startX: pt.x,
          startY: pt.y,
          curX: pt.x,
          curY: pt.y,
          offsetX: pt.x - top.x,
          offsetY: pt.y - top.y,
          dragging: false,
        };
        if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
        return;
      }
    }

    // 5. 4 Fondasi (bisa tarik balik ke tableau bila perlu taktik!)
    if (pt.y >= TOP_ROW_Y && pt.y <= TOP_ROW_Y + CARD_H) {
      for (let f = 0; f < 4; f++) {
        const fx = colX(3 + f);
        if (pt.x >= fx && pt.x <= fx + CARD_W && game.foundations[f].length > 0) {
          const cid = game.foundations[f][game.foundations[f].length - 1];
          drag = {
            pointerId: event.pointerId,
            zone: 'foundation',
            from: f,
            index: game.foundations[f].length - 1,
            cardIds: [cid],
            startX: pt.x,
            startY: pt.y,
            curX: pt.x,
            curY: pt.y,
            offsetX: pt.x - fx,
            offsetY: pt.y - TOP_ROW_Y,
            dragging: false,
          };
          if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
          return;
        }
      }
    }

    // 6. 7 Kolom Tableau (cek dari kartu paling bawah ke atas!)
    if (pt.y >= TABLEAU_Y - 4) {
      for (let c = 0; c < 7; c++) {
        const cx = colX(c);
        if (pt.x < cx - 2 || pt.x > cx + CARD_W + 2) continue;
        const col = game.tableau[c];
        const ys = computeColPositions(col);
        for (let i = col.length - 1; i >= 0; i--) {
          const y = ys[i];
          const bottomY = i === col.length - 1 ? y + CARD_H : ys[i + 1];
          if (pt.y >= y && pt.y <= bottomY) {
            if (!col[i].faceUp) return;
            drag = {
              pointerId: event.pointerId,
              zone: 'tableau',
              from: c,
              index: i,
              cardIds: col.slice(i).map((card) => card.id),
              startX: pt.x,
              startY: pt.y,
              curX: pt.x,
              curY: pt.y,
              offsetX: pt.x - cx,
              offsetY: pt.y - y,
              dragging: false,
            };
            if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
            return;
          }
        }
      }
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const pt = view.toLogical(event);
    drag.curX = pt.x;
    drag.curY = pt.y;
    if (!drag.dragging && Math.hypot(pt.x - drag.startX, pt.y - drag.startY) > 8) {
      drag.dragging = true;
    }
  });

  function finishPointer(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const pt = view.toLogical(event);
    drag.curX = pt.x;
    drag.curY = pt.y;
    const activeDrag = drag;
    let moved = false;

    if (activeDrag.dragging) {
      moved = dropDraggedCard(pt);
    } else {
      // Ketuk cepat: langsung kirim ke tujuan paling cerdas!
      moved = game.smartTap(activeDrag.zone, activeDrag.from, activeDrag.index);
    }
    drag = null;

    if (moved) {
      syncHud();
    } else {
      sound.play('error');
      addFloater(clamp(pt.x, 76, W - 76), clamp(pt.y - 16, 130, 560), 'Belum bisa dipindah', '#ffad99', 15);
    }
  }

  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', () => { drag = null; });

  /* ---------- Kontrol Keyboard ---------- */
  shell.onKey((code, info) => {
    if (!game || game.done) return false;
    const block = code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight';
    if (info && info.repeat) return block;

    if (code === 'KeyZ') {
      if (game.undo()) syncHud();
      else sound.play('error');
      return true;
    }
    if (code === 'KeyH') {
      triggerHint();
      return true;
    }
    if (code === 'KeyA') {
      triggerAutoAction();
      return true;
    }

    if (code === 'ArrowLeft') {
      cursorActive = true;
      cursor.col = (cursor.col + 6) % 7;
      cursor.cardOffset = 0;
      return true;
    }
    if (code === 'ArrowRight') {
      cursorActive = true;
      cursor.col = (cursor.col + 1) % 7;
      cursor.cardOffset = 0;
      return true;
    }
    if (code === 'ArrowUp') {
      cursorActive = true;
      if (cursor.row === 1) {
        const col = game.tableau[cursor.col];
        let upCount = 0;
        for (let i = 0; i < col.length; i++) if (col[i].faceUp) upCount++;
        if (cursor.cardOffset + 1 < upCount) {
          cursor.cardOffset += 1;
        } else {
          cursor.row = 0;
          cursor.cardOffset = 0;
        }
      }
      return true;
    }
    if (code === 'ArrowDown') {
      cursorActive = true;
      if (cursor.row === 0) {
        cursor.row = 1;
        cursor.cardOffset = 0;
      } else if (cursor.cardOffset > 0) {
        cursor.cardOffset -= 1;
      }
      return true;
    }
    if (code === 'Space' || code === 'Enter') {
      cursorActive = true;
      if (game.canAutoComplete() && !autoCompleting) {
        triggerAutoAction();
        return true;
      }
      let ok = false;
      if (cursor.row === 0) {
        if (cursor.col === 0) ok = game.drawStock();
        else if (cursor.col <= 2) ok = game.smartTap('waste', 0);
        else ok = game.smartTap('foundation', cursor.col - 3);
      } else {
        const col = game.tableau[cursor.col];
        const idx = col.length - 1 - cursor.cardOffset;
        ok = game.smartTap('tableau', cursor.col, idx);
      }
      if (ok) syncHud();
      else sound.play('error');
      return true;
    }
    return false;
  });

  shell.loop(update, render);

  /* ---------- Otak AI Battle (shell.bot, memakai ai.rand(), tanpa Math.random()) ---------- */
  let botBrain = { game: null, wait: 0 };
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!game || game.done) return;
      if (botBrain.game !== game) {
        botBrain = {
          game,
          wait: ai.level === 'easy' ? 1.3 : ai.level === 'medium' ? 0.55 : 0.2,
        };
      }
      if (autoCompleting) return;

      botBrain.wait -= dt;
      if (botBrain.wait > 0) return;

      botBrain.wait = ai.level === 'easy'
        ? 1.3 + ai.rand() * 0.6
        : ai.level === 'medium'
          ? 0.55 + ai.rand() * 0.3
          : 0.2 + ai.rand() * 0.14;

      const mv = chooseBotMove(game, ai.level, ai.rand);
      if (!mv) return;
      if (mv.type === 'auto') {
        autoCompleting = true;
        autoTimer = 0;
        return;
      }
      game.applyMoveObj(mv);
      syncHud();
    });
  }

  shell.ready();
})();
