/* Gabung Mahkota: Bengkel Penempa Mahkota.
   Geser papan 4x4, gabungkan permata sampai Mahkota Raja, tuntaskan Pesanan Ratu,
   pecahkan Permata Terkutuk lewat gabungan di sebelahnya, dan gunakan Palu Raja.
   Bagian atas berisi logika murni tanpa DOM/Canvas; bagian bawah antarmuka, simpanan, dan AI. */
(function () {
  'use strict';

  /* ---------- Pengaturan & Logika Murni (tanpa DOM/Canvas) ---------- */

  const ID = 'gabung-mahkota';
  const W = 480;
  const H = 680;
  const GRID = 4;
  const CELLS = GRID * GRID;
  const CURSE = -1;
  const MAX_ENERGY = 100;

  const GEM_NAMES = [
    '',
    'Kuarsa',
    'Topas',
    'Zamrud',
    'Safir',
    'Kecubung',
    'Rubi',
    'Berlian',
    'Surya',
    'Cincin',
    'Mahkota Raja',
    'Mahkota Kaisar',
  ];

  function gemName(lv) {
    if (lv < 1) return 'Kuarsa';
    if (lv < GEM_NAMES.length) return GEM_NAMES[lv];
    return 'Mahkota ' + lv;
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  /** Poin dasar saat 2 permata bergabung menghasilkan permata tingkat `lv`. */
  function mergePoints(lv) {
    const table = [0, 0, 6, 12, 22, 40, 70, 115, 185, 280, 420];
    if (lv < table.length) return table[lv];
    return 420 + (lv - 10) * 240;
  }

  /** Indeks baris/kolom dalam arah geser. */
  function buildLines(dir) {
    const lines = [];
    for (let i = 0; i < GRID; i++) {
      const line = [];
      for (let j = 0; j < GRID; j++) {
        if (dir === 'left') line.push(i * GRID + j);
        else if (dir === 'right') line.push(i * GRID + (GRID - 1 - j));
        else if (dir === 'up') line.push(j * GRID + i);
        else line.push((GRID - 1 - j) * GRID + i);
      }
      lines.push(line);
    }
    return lines;
  }

  const DIR_LINES = {
    left: buildLines('left'),
    right: buildLines('right'),
    up: buildLines('up'),
    down: buildLines('down'),
  };

  function neighborsOf(idx) {
    const r = Math.floor(idx / GRID);
    const c = idx % GRID;
    const out = [];
    if (r > 0) out.push((r - 1) * GRID + c);
    if (r < GRID - 1) out.push((r + 1) * GRID + c);
    if (c > 0) out.push(r * GRID + (c - 1));
    if (c < GRID - 1) out.push(r * GRID + (c + 1));
    return out;
  }

  /** Simulasikan satu geseran tanpa mengubah papan lama.
      Permata Terkutuk (-1) terpaku di tempatnya dan memecah baris/kolom menjadi segmen.
      Penggabungan di petak tetangga langsung menghancurkan Permata Terkutuk! */
  function simulateSlide(board, dir) {
    const lines = DIR_LINES[dir];
    if (!lines) return { moved: false, board: board.slice(), moves: [], merges: [], cursesBroken: [] };

    const next = board.slice();
    const moves = [];
    const merges = [];
    let moved = false;

    for (const line of lines) {
      let segStart = 0;
      while (segStart < GRID) {
        if (board[line[segStart]] === CURSE) {
          segStart++;
          continue;
        }
        let segEnd = segStart;
        while (segEnd < GRID && board[line[segEnd]] !== CURSE) segEnd++;

        // Kumpulkan semua permata > 0 di segmen [segStart, segEnd)
        const tiles = [];
        for (let k = segStart; k < segEnd; k++) {
          const idx = line[k];
          if (board[idx] > 0) tiles.push({ idx, lv: board[idx] });
          next[idx] = 0;
        }

        let write = segStart;
        let t = 0;
        while (t < tiles.length) {
          const destIdx = line[write];
          if (t + 1 < tiles.length && tiles[t].lv === tiles[t + 1].lv) {
            const newLv = tiles[t].lv + 1;
            next[destIdx] = newLv;
            moves.push({ from: tiles[t].idx, to: destIdx, lv: tiles[t].lv, merged: true });
            moves.push({ from: tiles[t + 1].idx, to: destIdx, lv: tiles[t + 1].lv, merged: true });
            merges.push({ at: destIdx, lv: newLv });
            moved = true;
            t += 2;
          } else {
            next[destIdx] = tiles[t].lv;
            moves.push({ from: tiles[t].idx, to: destIdx, lv: tiles[t].lv, merged: false });
            if (tiles[t].idx !== destIdx) moved = true;
            t += 1;
          }
          write++;
        }

        segStart = segEnd;
      }
    }

    // Gelombang cahaya gabungan menghancurkan Permata Terkutuk di petak sebelahnya
    const brokenSet = new Set();
    if (merges.length > 0) {
      for (const m of merges) {
        for (const nb of neighborsOf(m.at)) {
          if (next[nb] === CURSE) {
            next[nb] = 0;
            brokenSet.add(nb);
          }
        }
      }
    }

    return {
      moved,
      board: next,
      moves,
      merges,
      cursesBroken: Array.from(brokenSet),
    };
  }

  function canSlideAny(board) {
    for (const dir of ['left', 'right', 'up', 'down']) {
      if (simulateSlide(board, dir).moved) return true;
    }
    return false;
  }

  function countEmpty(board) {
    let n = 0;
    for (let i = 0; i < CELLS; i++) if (board[i] === 0) n++;
    return n;
  }

  function countCurses(board) {
    let n = 0;
    for (let i = 0; i < CELLS; i++) if (board[i] === CURSE) n++;
    return n;
  }

  function maxBoardLevel(board) {
    let best = 0;
    for (let i = 0; i < CELLS; i++) if (board[i] > best) best = board[i];
    return best;
  }

  /** Buat Pesanan Ratu baru yang masuk akal dengan kondisi papan saat ini. */
  function createOrder(board, orderNum, score) {
    const num = orderNum;
    const curses = countCurses(board);
    const maxLv = maxBoardLevel(board);

    // Pesanan #1 selalu jelas dan cepat dicapai: Tempa Zamrud (Lv 3)
    if (num === 1) {
      const target = Math.max(3, Math.min(4, maxLv + 1));
      return {
        num,
        type: 'forge',
        target,
        progress: 0,
        movesLeft: 16,
        maxMoves: 16,
        reward: 75,
        energy: 38,
      };
    }

    // Jika ada Permata Terkutuk di papan, peluang tinggi Ratu meminta memecahkannya
    if (curses > 0 && Math.random() < 0.45) {
      return {
        num,
        type: 'curse',
        target: 1,
        progress: 0,
        movesLeft: 14,
        maxMoves: 14,
        reward: 115,
        energy: 42,
      };
    }

    const roll = Math.random();
    if (roll < 0.56) {
      // Pesanan tempa permata 1 tingkat di atas rekor papan saat ini (hingga Mahkota Raja Lv 10)
      const target = clamp(Math.max(3, maxLv + 1), 3, 10);
      const reward = clamp(65 + target * 26, 95, 320);
      const moves = clamp(14 + Math.floor(target * 1.6), 17, 30);
      return {
        num,
        type: 'forge',
        target,
        progress: 0,
        movesLeft: moves,
        maxMoves: moves,
        reward,
        energy: target >= 6 ? 48 : 40,
      };
    }

    if (roll < 0.8) {
      // Pesanan gabungan beruntun (streak)
      const target = score >= 1400 ? 3 : 2;
      return {
        num,
        type: 'streak',
        target,
        progress: 0,
        movesLeft: 12 + target * 3,
        maxMoves: 12 + target * 3,
        reward: target >= 3 ? 135 : 90,
        energy: 36,
      };
    }

    // Pesanan 2 gabungan dalam 1 kali geser
    return {
      num,
      type: 'multi',
      target: 2,
      progress: 0,
      movesLeft: 15,
      maxMoves: 15,
      reward: 105,
      energy: 38,
    };
  }

  function describeOrder(order) {
    if (!order) return { title: 'Tempa Permata', sub: 'Gabungkan permata setingkat' };
    if (order.type === 'forge') {
      return {
        title: 'Tempa ' + gemName(order.target) + ' [Lv ' + order.target + ']',
        sub: '+' + order.reward + ' skor, +' + order.energy + '% Palu',
      };
    }
    if (order.type === 'streak') {
      return {
        title: order.target + ' Gabung Beruntun',
        sub: '+' + order.reward + ' skor, +' + order.energy + '% Palu',
      };
    }
    if (order.type === 'multi') {
      return {
        title: '2 Gabung Sekali Geser',
        sub: '+' + order.reward + ' skor, +' + order.energy + '% Palu',
      };
    }
    return {
      title: 'Pecah ' + order.target + ' Kutukan',
      sub: 'Gabung di petak sebelahnya',
    };
  }

  /** Mesin logika utama untuk Gabung Mahkota (dipakai UI, AI, dan uji Node). */
  function createEngine(onEvent) {
    const emit = typeof onEvent === 'function' ? onEvent : function () {};

    const state = {
      board: new Array(CELLS).fill(0),
      score: 0,
      combo: 0,
      bestCombo: 0,
      moves: 0,
      energy: 0,
      order: null,
      ordersDone: 0,
      crownsForged: 0,
      cursesBroken: 0,
      curseCooldown: 10,
      maxLevel: 1,
      over: false,
    };

    function spawnGem() {
      const empties = [];
      for (let i = 0; i < CELLS; i++) if (state.board[i] === 0) empties.push(i);
      if (!empties.length) return null;
      const at = empties[Math.floor(Math.random() * empties.length)];
      const r = Math.random();
      let lv = 1;
      if (state.score >= 2400 || state.maxLevel >= 7) {
        lv = r < 0.72 ? 1 : r < 0.96 ? 2 : 3;
      } else {
        lv = r < 0.8 ? 1 : 2;
      }
      state.board[at] = lv;
      if (lv > state.maxLevel) state.maxLevel = lv;
      return { at, lv };
    }

    function maxCurseCap() {
      return state.score >= 1800 || state.ordersDone >= 4 ? 2 : 1;
    }

    function trySpawnCurse() {
      if (countCurses(state.board) >= maxCurseCap()) return -1;
      const empties = [];
      for (let i = 0; i < CELLS; i++) if (state.board[i] === 0) empties.push(i);
      if (empties.length < 5) return -1;

      // Pilih petak kosong yang tidak langsung mengunci papan
      const start = Math.floor(Math.random() * empties.length);
      for (let k = 0; k < empties.length; k++) {
        const idx = empties[(start + k) % empties.length];
        const test = state.board.slice();
        test[idx] = CURSE;
        if (canSlideAny(test)) {
          state.board[idx] = CURSE;
          return idx;
        }
      }
      return -1;
    }

    function addEnergy(amount) {
      const before = state.energy;
      state.energy = clamp(Math.round(state.energy + amount), 0, MAX_ENERGY);
      if (before < MAX_ENERGY && state.energy >= MAX_ENERGY) {
        emit('energyFull', {});
      }
    }

    function checkOver() {
      if (canSlideAny(state.board)) {
        state.over = false;
        return false;
      }
      if (state.energy >= MAX_ENERGY) {
        // Masih bisa diselamatkan Palu Raja!
        state.over = false;
        emit('needAnvil', {});
        return false;
      }
      state.over = true;
      emit('over', { score: state.score });
      return true;
    }

    function reset() {
      state.board.fill(0);
      state.score = 0;
      state.combo = 0;
      state.bestCombo = 0;
      state.moves = 0;
      state.energy = 0;
      state.ordersDone = 0;
      state.crownsForged = 0;
      state.cursesBroken = 0;
      state.curseCooldown = 10;
      state.maxLevel = 1;
      state.over = false;

      // Mulai dengan 2 permata di papan
      spawnGem();
      spawnGem();
      state.maxLevel = Math.max(1, maxBoardLevel(state.board));
      state.order = createOrder(state.board, 1, 0);
    }

    function load(snapshot) {
      state.board = snapshot.board.slice();
      state.score = snapshot.score;
      state.combo = snapshot.combo;
      state.bestCombo = snapshot.bestCombo;
      state.moves = snapshot.moves;
      state.energy = clamp(snapshot.energy, 0, MAX_ENERGY);
      state.order = Object.assign({}, snapshot.order);
      state.ordersDone = snapshot.ordersDone;
      state.crownsForged = snapshot.crownsForged;
      state.cursesBroken = snapshot.cursesBroken;
      state.curseCooldown = snapshot.curseCooldown;
      state.maxLevel = Math.max(1, snapshot.maxLevel || maxBoardLevel(state.board));
      state.over = false;
      checkOver();
    }

    function checkOrderCompletion(merges, cursesBrokenCount, forgedLevel) {
      const ord = state.order;
      if (!ord) return false;
      let done = false;

      if (ord.type === 'forge') {
        const reached =
          forgedLevel >= ord.target ||
          merges.some((m) => m.lv >= ord.target);
        if (reached) {
          ord.progress = 1;
          done = true;
        }
      } else if (ord.type === 'streak') {
        ord.progress = Math.min(ord.target, state.combo);
        if (ord.progress >= ord.target) done = true;
      } else if (ord.type === 'multi') {
        if (merges.length >= ord.target) {
          ord.progress = ord.target;
          done = true;
        }
      } else if (ord.type === 'curse') {
        if (cursesBrokenCount > 0) {
          ord.progress = Math.min(ord.target, ord.progress + cursesBrokenCount);
          if (ord.progress >= ord.target) done = true;
        }
      }

      if (done) {
        const finishedOrder = Object.assign({}, ord);
        state.score += ord.reward;
        state.ordersDone++;
        addEnergy(ord.energy);
        emit('orderDone', { order: finishedOrder, reward: ord.reward, energy: ord.energy });

        // Setelah pesanan ke-2, kutukan siap muncul lebih awal untuk menjaga ketegangan
        if (state.ordersDone === 2 && state.curseCooldown > 2) {
          state.curseCooldown = 2;
        }
        state.order = createOrder(state.board, ord.num + 1, state.score);
        return true;
      }
      return false;
    }

    /** Lakukan 1 geseran 4 arah. Mengembalikan hasil rinci untuk animasi & skor. */
    function slide(dir) {
      if (state.over) return { moved: false };
      const sim = simulateSlide(state.board, dir);
      if (!sim.moved) {
        emit('blocked', { dir });
        return { moved: false };
      }

      state.board = sim.board;
      state.moves++;

      const mergeCount = sim.merges.length;
      if (mergeCount > 0) {
        state.combo++;
        if (state.combo > state.bestCombo) state.bestCombo = state.combo;
      } else {
        state.combo = 0;
      }

      // Hitung skor gabungan + pengali multi-gabung + pengali kombo beruntun
      let gained = 0;
      let maxMergedLv = 0;
      let newCrowns = 0;
      for (const m of sim.merges) {
        gained += mergePoints(m.lv);
        if (m.lv > maxMergedLv) maxMergedLv = m.lv;
        if (m.lv > state.maxLevel) state.maxLevel = m.lv;
        if (m.lv >= 10) {
          state.crownsForged++;
          newCrowns++;
        }
      }
      if (mergeCount > 0) {
        const multiMult = mergeCount >= 4 ? 1.7 : mergeCount === 3 ? 1.45 : mergeCount === 2 ? 1.2 : 1;
        const streakMult = 1 + Math.min(0.5, Math.max(0, state.combo - 1) * 0.08);
        gained = Math.round(gained * multiMult * streakMult);
        state.score += gained;
        const energyGain = mergeCount * 3 + (mergeCount >= 2 ? 2 : 0) + (state.combo >= 2 ? 1 : 0);
        addEnergy(energyGain);
      }

      // Bonus pecah Permata Terkutuk
      let cursePoints = 0;
      if (sim.cursesBroken.length > 0) {
        cursePoints = sim.cursesBroken.length * 55;
        state.score += cursePoints;
        state.cursesBroken += sim.cursesBroken.length;
        addEnergy(sim.cursesBroken.length * 14);
      }

      // Munculkan 1 permata baru
      const spawned = spawnGem();

      // Cek Pesanan Ratu & hitung mundur langkahnya
      const orderDone = checkOrderCompletion(sim.merges, sim.cursesBroken.length, 0);
      let orderExpired = false;
      let curseSpawned = -1;

      if (!orderDone && state.order) {
        state.order.movesLeft--;
        if (state.order.movesLeft <= 0) {
          orderExpired = true;
          const oldNum = state.order.num;
          emit('orderExpired', { order: Object.assign({}, state.order) });
          // Konsekuensi ringan: peluang muncul 1 kutukan bila papan masih lega
          if (state.ordersDone >= 1) {
            curseSpawned = trySpawnCurse();
          }
          state.order = createOrder(state.board, oldNum + 1, state.score);
        }
      }

      // Penghitung kemunculan Permata Terkutuk berkala
      state.curseCooldown--;
      if (curseSpawned < 0 && state.curseCooldown <= 0) {
        curseSpawned = trySpawnCurse();
        state.curseCooldown = Math.max(10, 16 - Math.floor(state.score / 1200));
      }

      const result = {
        moved: true,
        dir,
        moves: sim.moves,
        merges: sim.merges,
        cursesBroken: sim.cursesBroken,
        spawned,
        curseSpawned,
        gained: gained + cursePoints,
        maxMergedLv,
        newCrowns,
        orderDone,
        orderExpired,
      };
      emit('slide', result);
      checkOver();
      return result;
    }

    /** Jurus Palu Raja 1: Tempa Naik (+1) pada petak permata `idx`. */
    function useUpgrade(idx) {
      if (state.over || state.energy < MAX_ENERGY) return { ok: false, reason: 'energy' };
      if (idx < 0 || idx >= CELLS || state.board[idx] <= 0) return { ok: false, reason: 'target' };

      const newLv = state.board[idx] + 1;
      state.board[idx] = newLv;
      state.energy = 0;
      if (newLv > state.maxLevel) state.maxLevel = newLv;
      let newCrown = false;
      if (newLv >= 10) {
        state.crownsForged++;
        newCrown = true;
      }

      const pts = Math.round(mergePoints(newLv) * 0.6);
      state.score += pts;

      // Tempa naik permata Lv >= 4 memancarkan cahaya yang ikut memecah Kutukan di tetangganya!
      const cursesBroken = [];
      if (newLv >= 4) {
        for (const nb of neighborsOf(idx)) {
          if (state.board[nb] === CURSE) {
            state.board[nb] = 0;
            cursesBroken.push(nb);
          }
        }
      }
      let cursePts = 0;
      if (cursesBroken.length > 0) {
        cursePts = cursesBroken.length * 55;
        state.score += cursePts;
        state.cursesBroken += cursesBroken.length;
      }

      const orderDone = checkOrderCompletion([{ at: idx, lv: newLv }], cursesBroken.length, newLv);
      const res = {
        ok: true,
        kind: 'upgrade',
        idx,
        newLv,
        gained: pts + cursePts,
        cursesBroken,
        newCrown,
        orderDone,
      };
      emit('anvil', res);
      checkOver();
      return res;
    }

    /** Jurus Palu Raja 2: Lebur Emas / Pecah Kutukan pada petak `idx`. */
    function useMelt(idx) {
      if (state.over || state.energy < MAX_ENERGY) return { ok: false, reason: 'energy' };
      if (idx < 0 || idx >= CELLS || state.board[idx] === 0) return { ok: false, reason: 'target' };

      const prev = state.board[idx];
      state.board[idx] = 0;
      state.energy = 0;

      let gained = 0;
      let brokeCurse = false;
      if (prev === CURSE) {
        gained = 70;
        brokeCurse = true;
        state.cursesBroken++;
      } else {
        gained = prev >= 6 ? Math.round(mergePoints(prev) * 0.85) : prev * 10;
      }
      state.score += gained;

      const orderDone = brokeCurse ? checkOrderCompletion([], 1, 0) : false;
      const res = {
        ok: true,
        kind: 'melt',
        idx,
        prev,
        gained,
        brokeCurse,
        orderDone,
      };
      emit('anvil', res);
      checkOver();
      return res;
    }

    reset();

    return {
      state,
      reset,
      load,
      slide,
      useUpgrade,
      useMelt,
      checkOver,
      canSlideAny: () => canSlideAny(state.board),
    };
  }

  /** Evaluasi heuristik papan untuk otak AI battle (tanpa acak). */
  function evaluateBoard(board, order) {
    let empty = 0;
    let curses = 0;
    let maxLv = 0;
    let maxIdx = 0;
    let smooth = 0;
    let mono = 0;

    for (let i = 0; i < CELLS; i++) {
      const v = board[i];
      if (v === 0) {
        empty++;
        continue;
      }
      if (v === CURSE) {
        curses++;
        continue;
      }
      if (v > maxLv) {
        maxLv = v;
        maxIdx = i;
      }
      const r = Math.floor(i / GRID);
      const c = i % GRID;
      if (c < GRID - 1 && board[i + 1] > 0) {
        const diff = Math.abs(v - board[i + 1]);
        smooth += diff === 0 ? 14 : diff === 1 ? 5 : -diff * 2.5;
        if (v >= board[i + 1]) mono += v * 1.4;
      }
      if (r < GRID - 1 && board[i + GRID] > 0) {
        const diff = Math.abs(v - board[i + GRID]);
        smooth += diff === 0 ? 14 : diff === 1 ? 5 : -diff * 2.5;
        if (v >= board[i + GRID]) mono += v * 1.4;
      }
    }

    const cornerBonus = maxIdx === 0 || maxIdx === 3 || maxIdx === 12 || maxIdx === 15 ? maxLv * 9 : 0;
    let orderBonus = 0;
    if (order && order.type === 'forge' && maxLv >= order.target) orderBonus = 60;

    return empty * 26 - curses * 42 + smooth + mono + cornerBonus + orderBonus;
  }

  /* ---------- Antarmuka ---------- */

  const Supis = window.Supis;
  const { sound, reducedMotion } = Supis;
  const TAU = Math.PI * 2;
  const DISPLAY = '"Bungee", "Arial Black", sans-serif';
  const BODY = '"Lexend", system-ui, sans-serif';

  /* PRNG khusus visual agar partikel/efek tidak mengganggu urutan Math.random() gameplay. */
  let fxSeed = 0x3b7d91c5;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  sound.define({
    'mahkota:slide': [['noise', 1600, 520, 0.05, 0.2, 0], ['triangle', 260, 210, 0.05, 0.16, 0]],
    'mahkota:merge': [['triangle', 523, 659, 0.11, 0.28, 0], ['sine', 1047, 1319, 0.14, 0.16, 0.02]],
    'mahkota:order': [
      ['triangle', 587, 587, 0.08, 0.25, 0],
      ['triangle', 880, 880, 0.09, 0.26, 0.07],
      ['sine', 1175, 1175, 0.22, 0.24, 0.15],
    ],
    'mahkota:curse': [['sawtooth', 220, 110, 0.18, 0.18, 0], ['noise', 900, 220, 0.16, 0.24, 0]],
    'mahkota:break': [
      ['noise', 4200, 1100, 0.12, 0.34, 0],
      ['triangle', 659, 988, 0.12, 0.26, 0.02],
      ['sine', 1319, 1568, 0.18, 0.2, 0.08],
    ],
    'mahkota:anvil': [
      ['noise', 3200, 900, 0.09, 0.36, 0],
      ['triangle', 392, 784, 0.16, 0.3, 0],
      ['sine', 1568, 1976, 0.2, 0.18, 0.05],
    ],
    'mahkota:crown': [
      ['square', 523, 523, 0.08, 0.11, 0],
      ['square', 659, 659, 0.08, 0.11, 0.08],
      ['square', 784, 784, 0.09, 0.12, 0.16],
      ['triangle', 1047, 1568, 0.32, 0.26, 0.25],
    ],
    'mahkota:bad': [['triangle', 190, 140, 0.11, 0.26, 0]],
    'mahkota:over': [['triangle', 310, 260, 0.18, 0.28, 0], ['triangle', 220, 165, 0.34, 0.28, 0.18]],
  });

  /* ---------- Tata Letak Canvas 480x680 ---------- */

  const ORDER_RECT = { x: 16, y: 12, w: 448, h: 94 };
  const BOARD_RECT = { x: 23, y: 118, size: 434 };
  const BOARD_PAD = 12;
  const CELL_GAP = 10;
  const CELL = 95; // 12*2 + 10*3 + 95*4 = 434
  const ENERGY_RECT = { x: 23, y: 562, w: 434, h: 26 };
  const BTN_UPGRADE = { x: 23, y: 596, w: 211, h: 66 };
  const BTN_MELT = { x: 246, y: 596, w: 211, h: 66 };

  function cellPos(idx) {
    const r = Math.floor(idx / GRID);
    const c = idx % GRID;
    return {
      x: BOARD_RECT.x + BOARD_PAD + c * (CELL + CELL_GAP),
      y: BOARD_RECT.y + BOARD_PAD + r * (CELL + CELL_GAP),
    };
  }

  function cellCenter(idx) {
    const p = cellPos(idx);
    return { x: p.x + CELL / 2, y: p.y + CELL / 2 };
  }

  function hitRect(pt, rect) {
    return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
  }

  function hitCell(pt) {
    const bx = pt.x - (BOARD_RECT.x + BOARD_PAD);
    const by = pt.y - (BOARD_RECT.y + BOARD_PAD);
    if (bx < 0 || by < 0) return -1;
    const step = CELL + CELL_GAP;
    const c = Math.floor(bx / step);
    const r = Math.floor(by / step);
    if (c < 0 || c >= GRID || r < 0 || r >= GRID) return -1;
    if (bx - c * step > CELL || by - r * step > CELL) return -1;
    return r * GRID + c;
  }

  /* ---------- Animasi & Efek Visual ---------- */

  const SLIDE_TIME = 0.115;
  const POP_TIME = 0.2;
  const SPAWN_TIME = 0.18;
  const FLOAT_TIME = 1.05;
  const STUCK_TIME = 1.25;

  const anim = {
    sliding: false,
    slideT: 0,
    moves: [],
    popTime: new Float32Array(CELLS),
    spawnTime: new Float32Array(CELLS),
    orderFlash: 0,
    shake: 0,
  };
  const particles = [];
  const floats = [];

  function addFloat(x, y, text, sub, color, big) {
    const fx = clamp(x, 88, W - 88);
    const fy = clamp(y, BOARD_RECT.y + 38, H - 140);
    // Hindari teks melayang saling bertumpuk
    for (let i = floats.length - 1; i >= 0; i--) {
      if (Math.abs(floats[i].x - fx) < 130 && Math.abs(floats[i].y - fy) < 46) {
        floats.splice(i, 1);
      }
    }
    if (floats.length >= 4) floats.shift();
    floats.push({
      x: fx,
      y: fy,
      text,
      sub: sub || '',
      color: color || '#fff7d6',
      big: Boolean(big),
      age: 0,
    });
  }

  function clearAnims() {
    anim.sliding = false;
    anim.slideT = 0;
    anim.moves = [];
    anim.popTime.fill(0);
    anim.spawnTime.fill(0);
    anim.orderFlash = 0;
    anim.shake = 0;
    particles.length = 0;
    floats.length = 0;
  }

  function finishSlideAnim() {
    anim.sliding = false;
    anim.slideT = 0;
    anim.moves = [];
  }

  /* ---------- Keadaan Ronde, Skin, & Shell ---------- */

  let skin = Supis.skins.data(ID);
  let backdropCache = null;
  let backdropSkinId = '';

  function useSkin() {
    skin = Supis.skins.data(ID);
    if (backdropSkinId !== skin.id) {
      backdropCache = null;
      backdropSkinId = skin.id;
    }
  }
  document.addEventListener('supis:skin', useSkin);

  function ensureBackdrop() {
    if (backdropCache && backdropSkinId === skin.id) return backdropCache;
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const octx = off.getContext('2d');
    skin.drawBackdrop(octx, W, H, BOARD_RECT, CELL, CELL_GAP, BOARD_PAD);
    backdropCache = off;
    backdropSkinId = skin.id;
    return off;
  }

  let clock = 0;
  let seconds = 0;
  let stuckFor = -1;
  let toolMode = null; // null | 'upgrade' | 'melt'
  let cursor = 0; // petak sorot untuk keyboard saat memilih target Palu Raja
  let usingKeyboard = false;
  let inBattle = false;

  const INTRO = 'Geser permata 4x4 sampai jadi Mahkota Raja. Tuntaskan Pesanan Ratu, pecahkan kutukan, dan pakai Palu Raja!';
  const intro = { title: 'Gabung Mahkota', text: INTRO };
  const resumeOption = {
    id: 'resume',
    label: 'Ronde tersimpan',
    value: 'continue',
    choices: [
      { value: 'continue', label: 'Lanjutkan' },
      { value: 'new', label: 'Ronde baru' },
    ],
  };
  const startOptions = [];

  const engine = createEngine(onEngineEvent);

  const shell = Supis.mount({
    id: ID,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'combo', label: 'Kombo', value: '-' },
      { id: 'best', label: 'Rekor', value: Supis.scores.text(ID) },
    ],
    pausable: true,
    confirmRestart: true,
    intro,
    options: startOptions,
    onStart,
    onReady,
    onOption: showChoice,
    onPause() {
      toolMode = null;
      save();
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Papan 4 x 4 Gabung Mahkota, Pesanan Ratu, dan Palu Raja');
  const { canvas, ctx } = view;

  /* ---------- Simpanan Ronde (:save / :save@<id>) ---------- */

  const SAVE_VERSION = 1;
  const tab = Supis.uid();
  let round = '';
  let saveKey = '';
  let saving = false;
  let isTaken = false;
  let offer = null;
  let offeredKey = '';

  function profileKey() {
    const session = Supis.store.get('session', null);
    const id = session && session.user && session.user.id;
    return id ? ID + ':save@' + id : ID + ':save';
  }

  const isInt = (v) => Number.isSafeInteger(v);
  const isCount = (v) => Number.isSafeInteger(v) && v >= 0;

  function isValidOrder(ord) {
    if (!ord || typeof ord !== 'object') return false;
    if (!['forge', 'streak', 'multi', 'curse'].includes(ord.type)) return false;
    return (
      isCount(ord.num) &&
      ord.num >= 1 &&
      isCount(ord.target) &&
      ord.target >= 1 &&
      isCount(ord.progress) &&
      isCount(ord.movesLeft) &&
      ord.movesLeft >= 1 &&
      isCount(ord.maxMoves) &&
      ord.maxMoves >= 1 &&
      isCount(ord.reward) &&
      isCount(ord.energy)
    );
  }

  function isValidSave(data) {
    if (!data || data.version !== SAVE_VERSION || typeof data.round !== 'string') return false;
    if (![data.score, data.combo, data.bestCombo, data.moves, data.energy, data.ordersDone, data.crownsForged, data.cursesBroken, data.maxLevel].every(isCount)) {
      return false;
    }
    if (!isInt(data.curseCooldown)) return false;
    if (typeof data.seconds !== 'number' || !isFinite(data.seconds) || data.seconds < 0) return false;
    if (!Array.isArray(data.board) || data.board.length !== CELLS) return false;
    if (!data.board.every((v) => isInt(v) && v >= CURSE && v <= 40)) return false;
    if (!isValidOrder(data.order)) return false;
    if (data.moves <= 0) return false;
    if (!canSlideAny(data.board) && data.energy < MAX_ENERGY) return false;
    return true;
  }

  function readSave() {
    if (Supis.bot) return null;
    const data = Supis.store.get(profileKey(), null);
    return isValidSave(data) ? data : null;
  }

  function writeSave() {
    const st = engine.state;
    Supis.store.set(saveKey, {
      version: SAVE_VERSION,
      tab,
      round,
      board: st.board.slice(),
      score: st.score,
      combo: st.combo,
      bestCombo: st.bestCombo,
      moves: st.moves,
      seconds: Math.round(seconds),
      energy: st.energy,
      order: Object.assign({}, st.order),
      ordersDone: st.ordersDone,
      crownsForged: st.crownsForged,
      cursesBroken: st.cursesBroken,
      curseCooldown: st.curseCooldown,
      maxLevel: st.maxLevel,
    });
  }

  function checkOwner() {
    if (!saving) return;
    const data = Supis.store.get(saveKey, null);
    if (data && data.tab === tab) return;
    saving = false;
    isTaken = Boolean(data) && data.round === round;
  }

  function save() {
    if (inBattle || Supis.bot) return;
    checkOwner();
    if (saving && !engine.state.over) writeSave();
  }

  function startSaving() {
    if (inBattle || Supis.bot) {
      saving = false;
      return;
    }
    saveKey = profileKey();
    isTaken = false;
    writeSave();
    const data = Supis.store.get(saveKey, null);
    saving = Boolean(data) && data.tab === tab;
  }

  function clearSave() {
    if (inBattle || Supis.bot) return;
    checkOwner();
    if (saving) Supis.store.set(saveKey, null);
    saving = false;
  }

  /* ---------- Layar Start & Pilihan Lanjutkan ---------- */

  const SHOWCASE_BOARD = [
    1, 2, 4, 6,
    2, 3, 5, 7,
    0, 4, 8, 9,
    CURSE, 3, 6, 10,
  ];
  const SHOWCASE_ORDER = {
    num: 4,
    type: 'forge',
    target: 10,
    progress: 0,
    movesLeft: 14,
    maxMoves: 20,
    reward: 650,
    energy: 65,
  };

  function setOffer(data) {
    offer = data;
    startOptions.splice(0, startOptions.length, ...(offer ? [resumeOption] : []));
    intro.text = offer ? 'Ronde terakhirmu belum selesai. Skor: ' + Supis.formatNumber(offer.score) + '.' : INTRO;
  }

  function showChoice() {
    if (shell.state !== 'ready') return;
    clearAnims();
    toolMode = null;
    stuckFor = -1;
    if (offer && shell.options.resume === 'continue') {
      engine.load(offer);
      seconds = offer.seconds;
      round = offer.round;
      showHud();
      return;
    }
    // Papan hiasan mewah di balik layar Start
    engine.load({
      board: SHOWCASE_BOARD,
      score: 0,
      combo: 0,
      bestCombo: 0,
      moves: 0,
      energy: 100,
      order: SHOWCASE_ORDER,
      ordersDone: 0,
      crownsForged: 0,
      cursesBroken: 0,
      curseCooldown: 10,
      maxLevel: 10,
    });
    seconds = 0;
    showHud();
  }

  function onReady() {
    saving = false;
    inBattle = false;
    useSkin();
    offeredKey = profileKey();
    setOffer(readSave());
    if (shell.options) shell.options.resume = offer ? 'continue' : 'new';
    showChoice();
  }

  function refreshOffer() {
    if (shell.state !== 'ready') return;
    const data = readSave();
    const same = data && offer ? data.round === offer.round && data.moves === offer.moves : !data && !offer;
    if (same && profileKey() === offeredKey) return;
    shell.ready();
  }

  window.addEventListener('storage', () => {
    checkOwner();
    refreshOffer();
  });
  document.addEventListener('supis:account', refreshOffer);
  window.addEventListener('pagehide', save);

  /* ---------- Alur Ronde ---------- */

  function onStart({ reason, options }) {
    inBattle = reason === 'battle' || Boolean(Supis.bot);
    const wantResume = !inBattle && reason === 'start' && (!options || options.resume !== 'new');
    const saved = wantResume ? readSave() : null;
    setOffer(null);
    useSkin();
    clearAnims();
    toolMode = null;
    stuckFor = -1;

    if (saved) {
      engine.load(saved);
      seconds = saved.seconds;
      round = saved.round;
    } else {
      engine.reset();
      seconds = 0;
      round = Supis.uid();
      if (!inBattle) Supis.store.set(profileKey(), null);
    }

    showHud();
    startSaving();
    if (engine.state.over) stuckFor = 0;
  }

  function showHud() {
    const st = engine.state;
    shell.setHud('score', st.score);
    shell.setHud('combo', st.combo > 0 ? 'x' + st.combo : '-');
    shell.setHud('best', Supis.scores.text(ID));
  }

  function onEngineEvent(type, data) {
    if (shell.state !== 'playing') return;

    if (type === 'slide') {
      if (!reducedMotion) {
        anim.sliding = true;
        anim.slideT = 0;
        anim.moves = data.moves;
      }
      for (const m of data.merges) {
        anim.popTime[m.at] = reducedMotion ? 0 : POP_TIME;
        const c = cellCenter(m.at);
        if (!reducedMotion) skin.spawnMergeFx(particles, c.x, c.y, m.lv, m.lv >= 10 ? 'order' : 'merge');
      }
      if (data.spawned) {
        anim.spawnTime[data.spawned.at] = reducedMotion ? 0 : SPAWN_TIME;
      }
      for (const idx of data.cursesBroken) {
        const c = cellCenter(idx);
        if (!reducedMotion) skin.spawnMergeFx(particles, c.x, c.y, 0, 'curse');
        addFloat(c.x, c.y - 8, '+55', 'Kutukan pecah!', '#e9b8ff', false);
      }
      if (data.curseSpawned >= 0) {
        anim.spawnTime[data.curseSpawned] = reducedMotion ? 0 : SPAWN_TIME;
        sound.play('mahkota:curse');
      }

      if (data.merges.length > 0) {
        const pitch = 2 ** (Math.min(14, (data.maxMergedLv - 2) * 1.3 + (data.merges.length - 1)) / 12);
        sound.play('mahkota:merge', pitch);
        if (data.newCrowns > 0) {
          sound.play('mahkota:crown');
          if (!reducedMotion) anim.shake = 0.24;
        }
        sound.buzz(14 + Math.min(20, data.merges.length * 6));
        const topMerge = data.merges[data.merges.length - 1];
        const c = cellCenter(topMerge.at);
        const notes = [];
        if (data.merges.length >= 2) notes.push(data.merges.length + ' gabung!');
        if (engine.state.combo >= 2) notes.push('Kombo x' + engine.state.combo);
        if (data.newCrowns > 0) notes.push('Mahkota Raja!');
        addFloat(c.x, c.y - 12, '+' + data.gained, notes.join(' - '), data.newCrowns > 0 ? '#ffe66b' : '#fff8dc', data.merges.length >= 2 || data.newCrowns > 0);
      } else {
        sound.play('mahkota:slide');
      }
      if (data.cursesBroken.length > 0) {
        sound.play('mahkota:break');
        if (!reducedMotion) anim.shake = Math.max(anim.shake, 0.16);
      }
    } else if (type === 'orderDone') {
      anim.orderFlash = 0.85;
      sound.play('mahkota:order');
      if (!reducedMotion) {
        skin.spawnMergeFx(particles, W / 2, ORDER_RECT.y + ORDER_RECT.h / 2, 10, 'order');
      }
      addFloat(W / 2, ORDER_RECT.y + ORDER_RECT.h + 26, 'Titah Tuntas! +' + data.reward, '+' + data.energy + '% Palu Raja', '#ffd952', true);
    } else if (type === 'orderExpired') {
      addFloat(W / 2, ORDER_RECT.y + ORDER_RECT.h + 24, 'Titah Terlewat', 'Pesanan baru datang', '#ff9b8f', false);
    } else if (type === 'anvil') {
      sound.play('mahkota:anvil');
      if (data.newCrown) sound.play('mahkota:crown');
      const c = cellCenter(data.idx);
      anim.popTime[data.idx] = reducedMotion ? 0 : POP_TIME;
      if (!reducedMotion) {
        anim.shake = 0.16;
        skin.spawnMergeFx(particles, c.x, c.y, data.kind === 'upgrade' ? data.newLv : data.prev, data.brokeCurse ? 'curse' : 'order');
      }
      if (data.kind === 'upgrade') {
        addFloat(c.x, c.y - 10, 'Tempa Lv ' + data.newLv + '!', '+' + data.gained, '#ffe470', true);
      } else if (data.brokeCurse) {
        addFloat(c.x, c.y - 10, 'Kutukan Lebur!', '+' + data.gained, '#e5b8ff', true);
      } else {
        const label = data.prev >= 6 ? 'Tempa Mahkota!' : 'Lebur Emas!';
        addFloat(c.x, c.y - 10, label, '+' + data.gained, '#ffd447', data.prev >= 6);
      }
      if (data.cursesBroken && data.cursesBroken.length > 0) {
        sound.play('mahkota:break');
        for (const nb of data.cursesBroken) {
          const nc = cellCenter(nb);
          if (!reducedMotion) skin.spawnMergeFx(particles, nc.x, nc.y, 0, 'curse');
        }
      }
    } else if (type === 'needAnvil') {
      addFloat(W / 2, BOARD_RECT.y + BOARD_RECT.size / 2, 'Papan Buntu!', 'Pakai Palu Raja di bawah', '#ffd447', true);
    } else if (type === 'blocked') {
      sound.play('mahkota:bad');
    } else if (type === 'over') {
      stuckFor = 0;
      toolMode = null;
      sound.play('mahkota:over');
    }
  }

  function canPlay() {
    return shell.state === 'playing' && stuckFor < 0;
  }

  function doSlide(dir) {
    if (!canPlay()) return false;
    toolMode = null;
    finishSlideAnim();
    const res = engine.slide(dir);
    if (!res.moved) return false;
    showHud();
    save();
    return true;
  }

  function pickDefaultCursor(mode) {
    const b = engine.state.board;
    if (mode === 'melt') {
      const curseIdx = b.findIndex((v) => v === CURSE);
      if (curseIdx >= 0) return curseIdx;
      let best = -1;
      let minLv = 99;
      for (let i = 0; i < CELLS; i++) {
        if (b[i] > 0 && b[i] < minLv) {
          minLv = b[i];
          best = i;
        }
      }
      return best >= 0 ? best : 0;
    }
    // mode === 'upgrade': pilih permata tertinggi yang bisa dinaikkan (atau yang paling dekat target pesanan)
    const ord = engine.state.order;
    if (ord && ord.type === 'forge') {
      const exact = b.findIndex((v) => v === ord.target - 1);
      if (exact >= 0) return exact;
    }
    let best = -1;
    let maxLv = 0;
    for (let i = 0; i < CELLS; i++) {
      if (b[i] > maxLv) {
        maxLv = b[i];
        best = i;
      }
    }
    return best >= 0 ? best : 0;
  }

  function toggleTool(mode) {
    if (!canPlay()) return false;
    if (engine.state.energy < MAX_ENERGY) {
      sound.play('mahkota:bad');
      addFloat(W / 2, ENERGY_RECT.y - 14, 'Energi Palu belum penuh', engine.state.energy + '% / 100%', '#ffd7a8', false);
      return false;
    }
    if (toolMode === mode) {
      toolMode = null;
      sound.play('click');
      return true;
    }
    toolMode = mode;
    cursor = pickDefaultCursor(mode);
    sound.play('click');
    return true;
  }

  function applyTool(mode, idx) {
    if (!canPlay()) return false;
    finishSlideAnim();
    const res = mode === 'upgrade' ? engine.useUpgrade(idx) : engine.useMelt(idx);
    if (!res.ok) {
      sound.play('mahkota:bad');
      return false;
    }
    toolMode = null;
    showHud();
    save();
    return true;
  }

  function endRound() {
    const st = engine.state;
    const finalScore = st.score;
    clearSave();
    if (isTaken) {
      shell.finish({
        result: 'over',
        title: 'Game Over',
        message: 'Ronde ini sudah dilanjutkan di tab lain, jadi yang di sini tidak dicatat.',
        track: false,
      });
      return;
    }
    const parts = [
      'Permata tertinggi: ' + gemName(st.maxLevel) + ' (Lv ' + st.maxLevel + ').',
      'Titah tuntas: ' + st.ordersDone + '.',
    ];
    if (st.crownsForged > 0) parts.push('Mahkota tertempa: ' + st.crownsForged + '.');
    shell.finish({
      result: 'over',
      title: 'Game Over',
      message: parts.join(' '),
      score: finalScore,
      seconds: Math.round(seconds),
    });
    shell.setHud('best', Supis.scores.text(ID));
  }

  /* ---------- Kontrol Sentuh, Mouse, & Keyboard ---------- */

  let drag = null;
  const SWIPE_MIN = 22;

  canvas.addEventListener('pointerdown', (event) => {
    if (!canPlay()) return;
    usingKeyboard = false;
    const pt = view.toLogical(event);
    drag = {
      id: event.pointerId,
      startX: pt.x,
      startY: pt.y,
      swiped: false,
    };
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(event.pointerId); } catch (e) { /* abaikan */ }
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id || drag.swiped || !canPlay()) return;
    if (toolMode) return; // saat pilih target Palu Raja, jangan sengaja menggeser papan
    const pt = view.toLogical(event);
    const dx = pt.x - drag.startX;
    const dy = pt.y - drag.startY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return;
    drag.swiped = true;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    doSlide(dir);
  });

  function onPointerRelease(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const wasSwiped = drag.swiped;
    const pt = view.toLogical(event);
    drag = null;
    if (wasSwiped || !canPlay()) return;

    // Cek ketukan tombol Palu Raja
    if (hitRect(pt, BTN_UPGRADE)) {
      toggleTool('upgrade');
      return;
    }
    if (hitRect(pt, BTN_MELT)) {
      toggleTool('melt');
      return;
    }

    // Jika sedang memilih petak untuk Palu Raja
    if (toolMode) {
      const idx = hitCell(pt);
      if (idx >= 0) {
        applyTool(toolMode, idx);
      } else {
        toolMode = null;
        sound.play('click');
      }
    }
  }

  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', () => { drag = null; });

  shell.onKey((code) => {
    if (!canPlay()) return false;
    usingKeyboard = true;

    const dirMap = {
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
    };

    if (code === 'Digit1' || code === 'KeyQ') {
      if (toolMode === 'upgrade') applyTool('upgrade', cursor);
      else toggleTool('upgrade');
      return true;
    }
    if (code === 'Digit2' || code === 'KeyE') {
      if (toolMode === 'melt') applyTool('melt', cursor);
      else toggleTool('melt');
      return true;
    }

    if (toolMode) {
      if (code === 'Space' || code === 'Enter') {
        applyTool(toolMode, cursor);
        return true;
      }
      if (code === 'Backspace' || code === 'KeyC') {
        toolMode = null;
        sound.play('click');
        return true;
      }
      const dir = dirMap[code];
      if (dir) {
        let r = Math.floor(cursor / GRID);
        let c = cursor % GRID;
        if (dir === 'left') c = (c + GRID - 1) % GRID;
        else if (dir === 'right') c = (c + 1) % GRID;
        else if (dir === 'up') r = (r + GRID - 1) % GRID;
        else r = (r + 1) % GRID;
        cursor = r * GRID + c;
        return true;
      }
      return false;
    }

    const dir = dirMap[code];
    if (dir) {
      doSlide(dir);
      return true;
    }
    return false;
  });

  /* ---------- Update Loop ---------- */

  function update(dt) {
    clock += dt;
    if (shell.state === 'playing') seconds += dt;

    if (anim.sliding) {
      anim.slideT += dt;
      if (anim.slideT >= SLIDE_TIME) finishSlideAnim();
    }
    if (anim.orderFlash > 0) anim.orderFlash = Math.max(0, anim.orderFlash - dt);
    if (anim.shake > 0) anim.shake = Math.max(0, anim.shake - dt);

    for (let i = 0; i < CELLS; i++) {
      if (anim.popTime[i] > 0) anim.popTime[i] = Math.max(0, anim.popTime[i] - dt);
      if (anim.spawnTime[i] > 0) anim.spawnTime[i] = Math.max(0, anim.spawnTime[i] - dt);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rot += dt * 3;
    }

    for (let i = floats.length - 1; i >= 0; i--) {
      floats[i].age += dt;
      if (floats[i].age >= FLOAT_TIME) floats.splice(i, 1);
    }

    if (stuckFor >= 0) {
      stuckFor += dt;
      if (stuckFor >= STUCK_TIME) endRound();
    }
  }

  /* ---------- Render 60fps ---------- */

  function easeOutCubic(t) {
    const k = 1 - clamp(t, 0, 1);
    return 1 - k * k * k;
  }

  function drawOrderCard(time) {
    const t = skin.theme;
    const ord = engine.state.order;
    const { x, y, w, h } = ORDER_RECT;
    const desc = describeOrder(ord);

    skin.roundRectPath(ctx, x, y, w, h, 16);
    ctx.fillStyle = t.cardBg;
    ctx.fill();
    ctx.strokeStyle = anim.orderFlash > 0 ? '#fff2a6' : t.cardRim;
    ctx.lineWidth = anim.orderFlash > 0 ? 3.5 : 2.2;
    ctx.stroke();

    // Kilau kilat lembut saat pesanan baru saja tuntas
    if (anim.orderFlash > 0 && !reducedMotion) {
      ctx.save();
      ctx.globalAlpha = anim.orderFlash * 0.3;
      skin.roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, 14);
      ctx.fillStyle = '#ffe97d';
      ctx.fill();
      ctx.restore();
    }

    // Medali ikon target di kiri
    const mx = x + 46;
    const my = y + h / 2;
    ctx.fillStyle = t.boardInner;
    ctx.beginPath();
    ctx.arc(mx, my, 32, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = t.cardRim;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (ord && ord.type === 'forge') {
      skin.drawGemIcon(ctx, ord.target, mx, my, 21, time, reducedMotion);
    } else if (ord && ord.type === 'curse') {
      // Ikon segel kutukan pecah
      ctx.fillStyle = '#3a1d54';
      ctx.beginPath();
      ctx.arc(mx, my, 20, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#d49bff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(mx - 10, my - 10);
      ctx.lineTo(mx + 10, my + 10);
      ctx.moveTo(mx + 10, my - 10);
      ctx.lineTo(mx - 10, my + 10);
      ctx.stroke();
    } else {
      // Ikon kilat kombo
      ctx.fillStyle = '#ffd447';
      ctx.beginPath();
      ctx.moveTo(mx + 3, my - 20);
      ctx.lineTo(mx - 13, my + 3);
      ctx.lineTo(mx - 1, my + 3);
      ctx.lineTo(mx - 4, my + 20);
      ctx.lineTo(mx + 14, my - 4);
      ctx.lineTo(mx + 1, my - 4);
      ctx.closePath();
      ctx.fill();
    }

    // Teks Pesanan Ratu di tengah
    const tx = x + 90;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = t.accent;
    ctx.font = '700 12px ' + BODY;
    ctx.fillText('TITAH RATU #' + (ord ? ord.num : 1), tx, y + 25);

    ctx.fillStyle = t.textMain;
    ctx.font = '700 17px ' + BODY;
    ctx.fillText(desc.title, tx, y + 48);

    ctx.fillStyle = t.textMuted;
    ctx.font = '500 12px ' + BODY;
    ctx.fillText(desc.sub, tx, y + 66);

    // Bilah progres kecil di bawah teks
    const barW = 248;
    const barH = 9;
    const barY = y + 75;
    skin.roundRectPath(ctx, tx, barY, barW, barH, 4.5);
    ctx.fillStyle = t.boardInner;
    ctx.fill();
    const prog = ord
      ? ord.type === 'forge'
        ? clamp((engine.state.maxLevel - 1) / Math.max(1, ord.target - 1), 0.08, 0.92)
        : clamp(ord.progress / Math.max(1, ord.target), 0, 1)
      : 0;
    if (prog > 0) {
      skin.roundRectPath(ctx, tx, barY, Math.max(10, barW * prog), barH, 4.5);
      ctx.fillStyle = t.accent;
      ctx.fill();
    }

    // Lencana Sisa Langkah di kanan
    const badgeX = x + w - 92;
    const badgeY = y + 12;
    const badgeW = 80;
    const badgeH = h - 24;
    const urgent = ord && ord.movesLeft <= 4;
    skin.roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 12);
    ctx.fillStyle = urgent ? '#6b1620' : t.boardInner;
    ctx.fill();
    ctx.strokeStyle = urgent ? '#ff6b6b' : t.cardRim;
    ctx.lineWidth = urgent ? 2.4 : 1.6;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = urgent ? '#ff9e9e' : t.textMuted;
    ctx.font = '600 11px ' + BODY;
    ctx.fillText('LANGKAH', badgeX + badgeW / 2, badgeY + 21);

    ctx.fillStyle = urgent ? '#fff0f0' : t.accentSoft;
    ctx.font = '400 28px ' + DISPLAY;
    ctx.fillText(String(ord ? ord.movesLeft : 0), badgeX + badgeW / 2, badgeY + 55);
  }

  function drawTiles(time) {
    const st = engine.state;
    const ord = st.order;
    const targetLv = ord && ord.type === 'forge' ? ord.target : -99;

    // 1. Jika sedang meluncur: gambar kutukan diam + ubin meluncur
    if (anim.sliding && !reducedMotion) {
      const p = easeOutCubic(anim.slideT / SLIDE_TIME);
      for (let i = 0; i < CELLS; i++) {
        if (st.board[i] === CURSE) {
          const pos = cellPos(i);
          skin.drawTile(ctx, CURSE, pos.x, pos.y, CELL, time, { reduced: reducedMotion });
        }
      }
      for (const mv of anim.moves) {
        const a = cellPos(mv.from);
        const b = cellPos(mv.to);
        const x = a.x + (b.x - a.x) * p;
        const y = a.y + (b.y - a.y) * p;
        skin.drawTile(ctx, mv.lv, x, y, CELL, time, { reduced: reducedMotion });
      }
      return;
    }

    // 2. Keadaan normal: gambar semua isi papan + animasi pop/spawn + sorotan Palu Raja
    for (let i = 0; i < CELLS; i++) {
      const lv = st.board[i];
      if (lv === 0) continue;
      const pos = cellPos(i);
      let scale = 1;
      if (!reducedMotion) {
        if (anim.popTime[i] > 0) {
          const k = 1 - anim.popTime[i] / POP_TIME;
          scale = 1 + Math.sin(k * Math.PI) * 0.16;
        } else if (anim.spawnTime[i] > 0) {
          const k = 1 - anim.spawnTime[i] / SPAWN_TIME;
          scale = 0.35 + 0.65 * easeOutCubic(k);
        }
      }
      const isTarget = lv > 0 && lv === targetLv - 1;
      skin.drawTile(ctx, lv, pos.x, pos.y, CELL, time, {
        reduced: reducedMotion,
        scale,
        isTarget,
      });

      // Sorotan petak sah saat mode Tempa Naik atau Lebur aktif
      if (toolMode) {
        const selectable = toolMode === 'upgrade' ? lv > 0 : lv !== 0;
        if (selectable) {
          const pulse = reducedMotion ? 0.85 : 0.55 + 0.45 * Math.sin(time * 7);
          skin.roundRectPath(ctx, pos.x + 1, pos.y + 1, CELL - 2, CELL - 2, 13);
          ctx.strokeStyle = toolMode === 'upgrade'
            ? 'rgba(255, 224, 90, ' + pulse.toFixed(2) + ')'
            : 'rgba(255, 118, 102, ' + pulse.toFixed(2) + ')';
          ctx.lineWidth = 3.5;
          ctx.stroke();
        }
      }
    }

    // Kursor keyboard saat memilih petak target Palu Raja
    if (toolMode && usingKeyboard) {
      const pos = cellPos(cursor);
      skin.roundRectPath(ctx, pos.x - 3, pos.y - 3, CELL + 6, CELL + 6, 15);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
  }

  function drawAnvilSection(time) {
    const t = skin.theme;
    const energy = engine.state.energy;
    const ready = energy >= MAX_ENERGY;

    // 1. Bilah Energi Palu Raja (atau panduan mode aktif)
    const { x, y, w, h } = ENERGY_RECT;
    skin.roundRectPath(ctx, x, y, w, h, 13);
    ctx.fillStyle = toolMode ? '#4a1f16' : t.boardInner;
    ctx.fill();
    ctx.strokeStyle = toolMode ? '#ffd447' : ready ? t.accent : t.boardTrim;
    ctx.lineWidth = ready || toolMode ? 2.2 : 1.5;
    ctx.stroke();

    if (!toolMode && energy > 0) {
      const fillW = Math.max(18, (w - 4) * (energy / MAX_ENERGY));
      skin.roundRectPath(ctx, x + 2, y + 2, fillW, h - 4, 11);
      const eg = ctx.createLinearGradient(x, y, x + w, y);
      if (ready) {
        eg.addColorStop(0, '#ffb703');
        eg.addColorStop(0.5, '#ffe66b');
        eg.addColorStop(1, '#ff9f1c');
      } else {
        eg.addColorStop(0, t.boardRim);
        eg.addColorStop(1, t.accent);
      }
      ctx.fillStyle = eg;
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px ' + BODY;
    if (toolMode === 'upgrade') {
      ctx.fillStyle = '#fff5c2';
      ctx.fillText('Ketuk 1 permata di papan untuk dinaikkan +1', x + w / 2, y + h / 2 + 0.5);
    } else if (toolMode === 'melt') {
      ctx.fillStyle = '#ffd4cc';
      ctx.fillText('Ketuk 1 kutukan atau permata untuk dilebur', x + w / 2, y + h / 2 + 0.5);
    } else if (ready) {
      ctx.fillStyle = '#241300';
      ctx.fillText('Palu Raja Siap! Pilih jurus di bawah', x + w / 2, y + h / 2 + 0.5);
    } else {
      const label = 'Energi Palu Raja: ' + energy + '%';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(20, 10, 4, 0.92)';
      ctx.lineWidth = 3.6;
      ctx.strokeText(label, x + w / 2, y + h / 2 + 0.5);
      ctx.fillStyle = t.textMain;
      ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
    }

    // 2. Dua tombol aksi besar (>= 44px CSS di HP)
    drawToolButton(BTN_UPGRADE, 'upgrade', 'Tempa Naik +1', toolMode === 'upgrade' ? 'Pilih petak (Batal)' : 'Naikkan 1 permata', ready, time);
    drawToolButton(BTN_MELT, 'melt', 'Lebur Emas', toolMode === 'melt' ? 'Pilih petak (Batal)' : 'Pecah kutukan / ubin', ready, time);
  }

  function drawToolButton(rect, mode, title, sub, ready, time) {
    const t = skin.theme;
    const active = toolMode === mode;
    const isUp = mode === 'upgrade';

    ctx.save();
    skin.roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 14);
    if (active) {
      ctx.fillStyle = isUp ? '#ffcf33' : '#ff6b57';
    } else if (ready) {
      const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
      if (isUp) {
        grad.addColorStop(0, '#5e3c14');
        grad.addColorStop(1, '#3a220a');
      } else {
        grad.addColorStop(0, '#5c2320');
        grad.addColorStop(1, '#381312');
      }
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = t.boardInner;
      ctx.globalAlpha = 0.65;
    }
    ctx.fill();

    const pulse = ready && !reducedMotion ? 0.65 + 0.35 * Math.sin(time * 5 + (isUp ? 0 : 1.5)) : 1;
    ctx.strokeStyle = active
      ? '#ffffff'
      : ready
        ? (isUp ? 'rgba(255, 212, 71, ' + pulse.toFixed(2) + ')' : 'rgba(255, 130, 112, ' + pulse.toFixed(2) + ')')
        : t.slotStroke;
    ctx.lineWidth = active || ready ? 2.6 : 1.5;
    ctx.stroke();

    // Ikon sederhana di kiri tombol
    const ix = rect.x + 28;
    const iy = rect.y + rect.h / 2;
    ctx.fillStyle = active ? '#261400' : ready ? (isUp ? '#ffd447' : '#ff8a75') : t.textMuted;
    if (isUp) {
      // Panah naik + bintang kecil
      ctx.beginPath();
      ctx.moveTo(ix, iy - 13);
      ctx.lineTo(ix + 11, iy - 1);
      ctx.lineTo(ix + 4, iy - 1);
      ctx.lineTo(ix + 4, iy + 12);
      ctx.lineTo(ix - 4, iy + 12);
      ctx.lineTo(ix - 4, iy - 1);
      ctx.lineTo(ix - 11, iy - 1);
      ctx.closePath();
      ctx.fill();
    } else {
      // Palu / pecahan berlian
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ix - 9, iy - 9);
      ctx.lineTo(ix + 9, iy + 9);
      ctx.moveTo(ix + 9, iy - 9);
      ctx.lineTo(ix - 9, iy + 9);
      ctx.stroke();
    }

    // Label teks tombol
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = active ? '#211000' : ready ? '#ffffff' : t.textMuted;
    ctx.font = '700 15px ' + BODY;
    ctx.fillText(title, rect.x + 50, rect.y + 30);

    ctx.fillStyle = active ? '#3b1e00' : ready ? t.accentSoft : t.textMuted;
    ctx.font = '500 12px ' + BODY;
    ctx.fillText(sub, rect.x + 50, rect.y + 50);

    ctx.restore();
  }

  function drawParticles() {
    for (let i = 0; i < particles.length; i++) {
      skin.drawParticle(ctx, particles[i]);
    }
  }

  function drawFloats() {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const f of floats) {
      const k = f.age / FLOAT_TIME;
      const y = f.y - (reducedMotion ? 0 : easeOutCubic(k) * 34);
      ctx.globalAlpha = clamp((1 - k) * 2.6, 0, 1);

      ctx.font = (f.big ? '700 22px ' : '700 18px ') + BODY;
      ctx.strokeStyle = '#140a05';
      ctx.lineWidth = 5;
      ctx.strokeText(f.text, f.x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, y);

      if (f.sub) {
        ctx.font = '600 13px ' + BODY;
        ctx.lineWidth = 4;
        ctx.strokeText(f.sub, f.x, y + 20);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(f.sub, f.x, y + 20);
      }
    }
    ctx.restore();
  }

  function drawStuckBanner() {
    if (stuckFor < 0) return;
    const y = BOARD_RECT.y + BOARD_RECT.size / 2;
    ctx.save();
    ctx.globalAlpha = clamp(stuckFor / 0.2, 0, 1);
    ctx.fillStyle = 'rgba(20, 10, 6, 0.9)';
    ctx.fillRect(BOARD_RECT.x, y - 36, BOARD_RECT.size, 72);
    ctx.strokeStyle = '#ffd447';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(BOARD_RECT.x + 2, y - 34, BOARD_RECT.size - 4, 68);
    ctx.fillStyle = '#fff7e0';
    ctx.font = '400 24px ' + DISPLAY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAPAN PENUH!', W / 2, y + 1);
    ctx.restore();
  }

  function render(time) {
    const t = time || clock;
    ctx.save();
    if (anim.shake > 0 && !reducedMotion) {
      const mag = anim.shake * 14;
      ctx.translate((fxRand() - 0.5) * mag, (fxRand() - 0.5) * mag);
    }

    ctx.drawImage(ensureBackdrop(), 0, 0, W, H);
    skin.drawAmbient(ctx, BOARD_RECT, t, reducedMotion);
    drawOrderCard(t);
    drawTiles(t);
    drawAnvilSection(t);
    drawParticles();
    drawFloats();
    drawStuckBanner();

    ctx.restore();
  }

  shell.loop(update, render);

  /* ---------- AI Battle (shell.bot) ----------
     Bermain dengan aturan persis sama dengan pemain, memakai ai.rand() (tanpa Math.random()). */

  const brain = { round: '', wait: 0.6 };
  const DIRS = ['left', 'down', 'right', 'up'];

  function chooseAiMove(ai) {
    const st = engine.state;
    const b = st.board;
    const ord = st.order;

    // 1. Jika Palu Raja penuh, gunakan secara taktis (medium & hard; easy sesekali)
    if (st.energy >= MAX_ENERGY && (ai.level !== 'easy' || ai.rand() < 0.35 || !canSlideAny(b))) {
      // Prioritas: pecah kutukan jika ada
      const curseIdx = b.findIndex((v) => v === CURSE);
      if (curseIdx >= 0 && (ai.level !== 'easy' || !canSlideAny(b))) {
        return { kind: 'melt', idx: curseIdx };
      }
      // Jika papan hampir penuh (<= 2 kosong), lebur permata terendah
      if (countEmpty(b) <= 2) {
        let minIdx = -1;
        let minLv = 99;
        for (let i = 0; i < CELLS; i++) {
          if (b[i] > 0 && b[i] < minLv) {
            minLv = b[i];
            minIdx = i;
          }
        }
        if (minIdx >= 0) return { kind: 'melt', idx: minIdx };
      }
      // Jika ada permata tepat 1 tingkat di bawah target Pesanan Ratu, langsung Tempa Naik!
      if (ord && ord.type === 'forge') {
        const hit = b.findIndex((v) => v === ord.target - 1);
        if (hit >= 0) return { kind: 'upgrade', idx: hit };
      }
      // Naikkan permata tertinggi
      let bestIdx = -1;
      let bestLv = 0;
      for (let i = 0; i < CELLS; i++) {
        if (b[i] > bestLv) {
          bestLv = b[i];
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) return { kind: 'upgrade', idx: bestIdx };
    }

    // 2. Evaluasi 4 arah geser (depth 1 untuk easy/medium, depth 2 untuk hard)
    const candidates = [];
    for (const dir of DIRS) {
      const sim = simulateSlide(b, dir);
      if (!sim.moved) continue;

      let value = evaluateBoard(sim.board, ord);
      value += sim.merges.length * 32;
      value += sim.cursesBroken.length * 140;
      for (const m of sim.merges) {
        value += m.lv * 10;
        if (ord && ord.type === 'forge' && m.lv >= ord.target) value += 160;
      }

      if (ai.level === 'hard') {
        let bestNext = -9999;
        for (const dir2 of DIRS) {
          const sim2 = simulateSlide(sim.board, dir2);
          if (!sim2.moved) continue;
          const v2 = evaluateBoard(sim2.board, ord) + sim2.merges.length * 22 + sim2.cursesBroken.length * 90;
          if (v2 > bestNext) bestNext = v2;
        }
        if (bestNext > -9999) value += bestNext * 0.55;
      }

      const noiseSpan = ai.level === 'easy' ? 220 : ai.level === 'medium' ? 35 : 6;
      value += (ai.rand() - 0.5) * noiseSpan;
      candidates.push({ kind: 'slide', dir, value });
    }

    if (!candidates.length) return null;
    candidates.sort((a, b2) => b2.value - a.value);
    return candidates[0];
  }

  shell.bot((dt, ai) => {
    if (brain.round !== round) {
      brain.round = round;
      brain.wait = 0.55;
    }
    brain.wait -= dt;
    if (brain.wait > 0 || !canPlay()) return;

    const move = chooseAiMove(ai);
    if (!move) return;

    if (move.kind === 'slide') {
      doSlide(move.dir);
    } else {
      applyTool(move.kind, move.idx);
    }

    const baseDelay = ai.level === 'easy' ? 1.15 : ai.level === 'medium' ? 0.52 : 0.30;
    brain.wait = baseDelay * (0.78 + ai.rand() * 0.44);
  });

  shell.ready();
})();
