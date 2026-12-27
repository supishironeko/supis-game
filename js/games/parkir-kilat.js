/* Parkir Kilat - Geser kendaraan di petak 6x6 dan 7x7 sampai mobil pemain keluar. 50 parkiran, 5 babak, 5 bos. */
(function () {
  'use strict';

  /* ---------- Aturan ----------
     Kendaraan: { dir: 'h' | 'v', x, y, len, wide }. Kendaraan 0 adalah mobil pemain, selalu mendatar, keluar lewat kanan.
     Keadaan  : { pos: [letak tiap kendaraan di sumbunya], flags }.
     flags    : bit 0 palang sudah terbuka, bit 1 dan seterusnya mobil listrik ke-n sudah terisi.
     Lantai licin: ujung depan tidak bisa berhenti di atasnya, kecuali tertahan. */

  function parseLevel(raw, index) {
    const pieces = raw.p.split(' ').map((code) => ({
      dir: code[0], x: Number(code[1]), y: Number(code[2]), len: Number(code[3]), wide: Number(code[4] || 1), electric: -1,
    }));
    (raw.e || []).forEach((item, i) => { pieces[item[0]].electric = i; });
    const ice = {};
    (raw.i || []).forEach((cell) => { ice[cell[1] * raw.n + cell[0]] = true; });
    return {
      level: index + 1,
      size: raw.n,
      pieces,
      gate: raw.g ? raw.g[1] * raw.n + raw.g[0] : -1,
      button: raw.g ? raw.g[3] * raw.n + raw.g[2] : -1,
      chargers: (raw.e || []).map((item) => item[2] * raw.n + item[1]),
      ice,
      hasIce: Boolean(raw.i && raw.i.length),
      min: raw.m || 0,
      need: ((1 << (raw.e || []).length) - 1) << 1,
    };
  }

  /** Petak yang ditempati kendaraan i di letak pos. */
  function cellsAt(lv, i, pos) {
    const piece = lv.pieces[i];
    const out = [];
    for (let a = 0; a < piece.len; a++) {
      for (let b = 0; b < piece.wide; b++) {
        out.push(piece.dir === 'h' ? (piece.y + b) * lv.size + pos + a : (pos + a) * lv.size + piece.x + b);
      }
    }
    return out;
  }

  function flagsFor(lv, i, pos, flags) {
    if (lv.button >= 0 && !(flags & 1) && cellsAt(lv, i, pos).indexOf(lv.button) >= 0) flags |= 1;
    const e = lv.pieces[i].electric;
    if (e >= 0 && !(flags & (2 << e)) && cellsAt(lv, i, pos).indexOf(lv.chargers[e]) >= 0) flags |= 2 << e;
    return flags;
  }

  function startState(lv) {
    const pos = lv.pieces.map((piece) => (piece.dir === 'h' ? piece.x : piece.y));
    return { pos, flags: 0 };
  }

  function gridOf(lv, pos, skip) {
    const grid = new Int8Array(lv.size * lv.size);
    for (let i = 0; i < pos.length; i++) {
      if (i === skip) continue;
      const piece = lv.pieces[i];
      for (let a = 0; a < piece.len; a++) {
        for (let b = 0; b < piece.wide; b++) {
          grid[piece.dir === 'h' ? (piece.y + b) * lv.size + pos[i] + a : (pos[i] + a) * lv.size + piece.x + b] = i + 1;
        }
      }
    }
    return grid;
  }

  /** Semua tempat berhenti kendaraan i ke arah step (-1 atau 1): [{ pos, flags }], terdekat dulu.
      Daftarnya punya .hit = nomor kendaraan yang menahan, -1 bila dinding, -2 bila palang. */
  function reach(lv, state, i, step, grid) {
    const piece = lv.pieces[i];
    const n = lv.size;
    const occ = grid || gridOf(lv, state.pos, i);
    const stops = [];
    let pos = state.pos[i];
    let flags = state.flags;
    let hit = -1;
    const free = () => {
      const front = step > 0 ? pos + piece.len : pos - 1;
      if (front < 0 || front >= n) { hit = -1; return false; }
      for (let b = 0; b < piece.wide; b++) {
        const cell = piece.dir === 'h' ? (piece.y + b) * n + front : front * n + piece.x + b;
        if (occ[cell] && occ[cell] !== i + 1) { hit = occ[cell] - 1; return false; }
        if (cell === lv.gate && !(flags & 1)) { hit = -2; return false; }
      }
      return true;
    };
    let open = free();
    while (open) {
      pos += step;
      flags = flagsFor(lv, i, pos, flags);
      open = free();
      let slip = false;
      if (open && lv.hasIce) {
        const front = step > 0 ? pos + piece.len - 1 : pos;
        for (let b = 0; b < piece.wide; b++) {
          if (lv.ice[piece.dir === 'h' ? (piece.y + b) * n + front : front * n + piece.x + b]) slip = true;
        }
      }
      if (!slip) stops.push({ pos, flags });
    }
    stops.hit = hit;
    return stops;
  }

  const isGoal = (lv, state) => state.pos[0] === lv.size - lv.pieces[0].len && (state.flags & lv.need) === lv.need;

  /** Jelajahi semua keadaan dari awal, lalu hitung jarak terpendek ke pintu keluar.
      Hasil: { find(keadaan) -> nomor atau -1, steps[nomor] = langkah tersisa, count, stuck, min, at(nomor) } atau null bila lewat batas.
      Keadaan disimpan sebagai deretan byte dan tabel hash sendiri, supaya puluhan ribu keadaan selesai dalam sekejap. */
  function explore(lv, limit) {
    const k = lv.pieces.length;
    const n = lv.size;
    const width = k + 1;
    const bytes = new Uint8Array((limit + 1) * width);
    const bits = 32 - Math.clz32(limit * 2);
    const mask = (1 << bits) - 1;
    const table = new Int32Array(mask + 1).fill(-1);
    const now = new Uint8Array(width);
    const grid = new Int8Array(n * n);
    const cells = lv.pieces.map((piece, i) => { const list = []; const last = n - piece.len; for (let pos = 0; pos <= last; pos++) list.push(cellsAt(lv, i, pos)); return list; });
    const latch = cells.map((list, i) => list.map((unused, pos) => flagsFor(lv, i, pos, 0)));
    const goalAt = n - lv.pieces[0].len;
    let count = 0;

    /** Nomor keadaan `now`; bila add, didaftarkan saat belum ada. */
    function seek(add) {
      let h = 17;
      for (let b = 0; b < width; b++) h = Math.imul(h ^ now[b], 0x01000193) + 0x9e37 | 0;
      h = (h ^ (h >>> 15)) & mask;
      for (;;) {
        const at = table[h];
        if (at < 0) {
          if (!add || count >= limit) return -1;
          table[h] = count;
          bytes.set(now, count * width);
          return count++;
        }
        const base = at * width;
        let b = 0;
        while (b < width && bytes[base + b] === now[b]) b++;
        if (b === width) return at;
        h = (h + 1) & mask;
      }
    }
    const load = (state) => { for (let i = 0; i < k; i++) now[i] = state.pos[i]; now[k] = state.flags; };

    load(startState(lv));
    seek(true);
    const heads = [];
    const edges = [];
    const goals = [];
    for (let at = 0; at < count; at++) {
      const base = at * width;
      for (let b = 0; b < width; b++) now[b] = bytes[base + b];
      const flags = now[k];
      heads.push(edges.length);
      if (now[0] === goalAt && (flags & lv.need) === lv.need) { goals.push(at); continue; }
      grid.fill(0);
      for (let i = 0; i < k; i++) { const list = cells[i][now[i]]; for (let c = 0; c < list.length; c++) grid[list[c]] = i + 1; }
      for (let i = 0; i < k; i++) {
        const piece = lv.pieces[i];
        const home = now[i];
        const flat = piece.dir === 'h';
        const last = n - piece.len;
        for (let step = -1; step <= 1; step += 2) {
          let pos = home;
          let mark = flags;
          const free = () => {
            if (step > 0 ? pos >= last : pos <= 0) return false;
            const front = step > 0 ? pos + piece.len : pos - 1;
            for (let b = 0; b < piece.wide; b++) {
              const cell = flat ? (piece.y + b) * n + front : front * n + piece.x + b;
              if ((grid[cell] && grid[cell] !== i + 1) || (cell === lv.gate && !(mark & 1))) return false;
            }
            return true;
          };
          let open = free();
          while (open) {
            pos += step;
            mark |= latch[i][pos];
            open = free();
            let slip = false;
            if (open && lv.hasIce) {
              const front = step > 0 ? pos + piece.len - 1 : pos;
              for (let b = 0; b < piece.wide; b++) if (lv.ice[flat ? (piece.y + b) * n + front : front * n + piece.x + b]) slip = true;
            }
            if (slip) continue;
            now[i] = pos;
            now[k] = mark;
            const to = seek(true);
            if (to < 0) return null;
            edges.push(to);
          }
          now[i] = home;
          now[k] = flags;
        }
      }
    }
    heads.push(edges.length);
    // Balik semua sisi, lalu telusuri dari pintu keluar.
    const fill = new Int32Array(count + 1);
    for (let e = 0; e < edges.length; e++) fill[edges[e] + 1]++;
    for (let i = 0; i < count; i++) fill[i + 1] += fill[i];
    const begin = fill.slice();
    const back = new Int32Array(edges.length);
    for (let at = 0; at < count; at++) for (let e = heads[at]; e < heads[at + 1]; e++) back[fill[edges[e]]++] = at;
    const steps = new Int16Array(count).fill(-1);
    const queue = goals.slice();
    goals.forEach((at) => { steps[at] = 0; });
    for (let q = 0; q < queue.length; q++) {
      const at = queue[q];
      for (let e = begin[at]; e < begin[at + 1]; e++) if (steps[back[e]] < 0) { steps[back[e]] = steps[at] + 1; queue.push(back[e]); }
    }
    return {
      steps, count, stuck: count - queue.length, min: steps[0],
      find(state) { load(state); return seek(false); },
      at(index) { const base = index * width; return { pos: Array.from(bytes.subarray(base, base + k)), flags: bytes[base + k] }; },
    };
  }

  /* ---------- 50 parkiran ----------
     n ukuran, p kendaraan (arah, x, y, panjang, lebar), g palang x y dan tombol x y, e mobil listrik [nomor, x, y pengisi],
     i petak licin, m langkah paling sedikit. Semuanya dibuktikan tests/parkir-kilat.js. */
  const RAW = [
    ['Lantai Dasar', {n: 6, p: 'h022 h012 h253 h212 h242 v222 h412 v522', m: 4}],
    ['Sudut Eskalator', {n: 6, p: 'h222 v412 v522 h203 v432', m: 4}],
    ['Jam Sibuk', {n: 6, p: 'h022 v213 h053 v512 v542', m: 5}],
    ['Antre Karcis', {n: 6, p: 'h022 v032 h412 h143 h442 h212 v102 v522', m: 6}],
    ['Diskon Besar', {n: 6, p: 'h022 h232 v212 h202 h342 v002 h313 v422 h032 h142 h153 h452', m: 6}],
    ['Lorong Bioskop', {n: 6, p: 'h122 h202 v433 h402 v102 v412 v322', m: 7}],
    ['Parkir Paralel', {n: 6, p: 'h222 v542 v112 h052 v302 v422 v522 h412 h253 h133', m: 8}],
    ['Malam Minggu', {n: 6, p: 'h022 h013 h402 h312 v422 h342 h142 h132 h202 v033', m: 8}],
    ['Basemen Dua', {n: 6, p: 'h222 v042 h412 h143 h442 h212 v112 v522 h032 v012 h002 h232', m: 9}],
    ['Derek Raksasa', {n: 6, p: 'h122 v4222 h303 v312 v002 v022 h133 h043 h342 h412', m: 11}],
    ['Gerbang Dermaga', {n: 6, p: 'h122 h402 h412 v422 h202 h242 h212 v102', g: [4, 4, 5, 3], m: 8}],
    ['Tombol Kuning', {n: 6, p: 'h122 h003 h343 v242 v302 h132 v422', g: [4, 1, 5, 1], m: 9}],
    ['Peti Kemas', {n: 6, p: 'h122 v133 v522 h442 h303 h242 h003 h112 v412 v023', g: [3, 2, 5, 1], m: 10}],
    ['Kabut Laut', {n: 6, p: 'h022 v442 h142 h203 h312 v522 h112 v422 v002 h033 v042', g: [3, 2, 3, 4], m: 10}],
    ['Kapal Terakhir', {n: 6, p: 'h122 v502 v202 v022 v322 v523 h353 h152 h012', g: [4, 2, 0, 0], m: 11}],
    ['Gudang Tujuh', {n: 6, p: 'h022 v133 v512 h442 h303 h242 h003 h112 v422 v033 h312', g: [3, 2, 0, 1], m: 12}],
    ['Lampu Suar', {n: 6, p: 'h122 v432 h232 v312 v412 v102 v523 v202 h303 v132', g: [0, 3, 0, 4], m: 13}],
    ['Bongkar Muat', {n: 6, p: 'h222 h452 v502 v413 h252 v142 h202 v532 v332 h033', g: [0, 5, 5, 2], m: 14}],
    ['Arus Malam', {n: 6, p: 'h122 h053 v132 v532 h113 h342 v002 v322 v512 v402 v032 h452', g: [0, 2, 2, 3], m: 15}],
    ['Kuda Besi Dermaga', {n: 6, p: 'h022 h1322 v032 h343 v502 v212 h003 v302', g: [3, 2, 0, 5], m: 16}],
    ['Kabel Hijau', {n: 6, p: 'h122 v042 v133 v413 h252 v523 h342 v502 h452 v022', e: [[7, 5, 2]], m: 12}],
    ['Isi Dulu', {n: 6, p: 'h122 h232 v132 v542 h012 h342 h432 v403 v312 v022 v042 h202 v512 h152', e: [[3, 5, 3]], m: 13}],
    ['Kebun Panel', {n: 6, p: 'h022 v2122 v503 h333 v132 v002 h202 v342 h152 h452 v232', e: [[5, 0, 2]], m: 14}],
    ['Dua Colokan', {n: 6, p: 'h022 v512 h213 v033 v242 v422 v222 v322 h402 v532 h102 h012', e: [[9, 5, 2]], m: 15}],
    ['Siang Terik', {n: 6, p: 'h322 v123 v512 h312 v533 v022 h402 v222 h112 h052 h352 h243', e: [[0, 0, 2]], m: 16}],
    ['Kincir Angin', {n: 6, p: 'h022 v332 h402 h153 v222 h412 v033 v432 v002 h142 h452 h102', e: [[2, 3, 0], [1, 3, 5]], m: 17}],
    ['Baterai Tipis', {n: 6, p: 'h322 v032 v113 v433 h052 v533 h142 v502 h252 v012', e: [[0, 0, 2], [7, 5, 2]], m: 18}],
    ['Arus Deras', {n: 6, p: 'h222 h343 h203 v422 v232 v503 h452 h032 h002 v112 h252', e: [[7, 2, 3], [8, 2, 0]], m: 19}],
    ['Antre Daya', {n: 6, p: 'h122 h243 v503 h002 h042 v202 v322 h452 h153 v022 h432 h312 h302', e: [[9, 0, 1]], m: 20}],
    ['Si Haus Listrik', {n: 6, p: 'h022 v4222 v142 v342 v502 h133 h312 v033 h442 v212', e: [[0, 5, 2], [9, 2, 3]], m: 22}],
    ['Salju Pertama', {n: 6, p: 'h022 v222 v523 v312 h253 h243 v202 h302 h412 v033 h002', i: [[3, 3], [4, 3]], m: 17}],
    ['Aspal Licin', {n: 6, p: 'h022 v212 v502 h102 h343 v232 v522 v302', g: [0, 0, 3, 5], i: [[5, 2], [4, 2]], m: 18}],
    ['Pondok Kayu', {n: 6, p: 'h022 v202 v223 v412 v542 h402 h432 h153 v332 v302 v002', i: [[3, 5], [4, 5], [5, 5]], m: 19}],
    ['Rem Percuma', {n: 6, p: 'h022 h402 v513 h202 v102 v212 h132 h442 v342 h332', i: [[1, 5], [2, 5], [3, 1], [3, 4], [4, 4]], m: 19}],
    ['Danau Beku', {n: 6, p: 'h022 v133 h412 v523 v222 h212 h252 h452 h243 v002 v322', i: [[4, 2], [5, 2], [5, 4]], m: 20}],
    ['Lereng Putih', {n: 6, p: 'h122 h042 v312 h333 v012 h203 h052 v233 h002', g: [5, 5, 5, 2], i: [[0, 5], [5, 3], [3, 5]], m: 21}],
    ['Badai Kecil', {n: 6, p: 'h022 v542 h402 h432 h313 v132 v202 v322 v222 h242', g: [2, 5, 0, 0], i: [[2, 1], [3, 1], [4, 1]], m: 22}],
    ['Jejak Ban', {n: 6, p: 'h022 v532 h402 h332 h313 v202 v342 v222 h142 v033', i: [[0, 1], [0, 5]], m: 23}],
    ['Puncak Sepi', {n: 6, p: 'h022 h142 v042 v213 v323 v432 h302 h012 h352 h003 v512 h152', i: [[3, 2], [4, 2], [5, 3]], m: 24}],
    ['Bajak Salju', {n: 6, p: 'h122 h3422 v313 h302 h412 v542 h102 h432 v132 v233 h052', i: [[5, 5], [3, 1], [5, 0], [1, 5], [2, 5]], m: 25}],
    ['Landasan Satu', {n: 7, p: 'h232 h353 v613 h152 h322 v033 h022 v203 v522 h302 h502 v102 v432 v132', g: [6, 4, 2, 4], i: [[2, 3], [6, 5], [6, 3], [4, 1], [5, 1]], m: 22}],
    ['Koper Hilang', {n: 7, p: 'h032 v042 v532 h253 v432 v552 v322 h423 h212 v012 v222 h062 h263 h303 h003 v602 v633 h242', e: [[4, 4, 1]], i: [[2, 4], [3, 2], [3, 3], [0, 2], [2, 2]], m: 23}],
    ['Sebelum Lepas Landas', {n: 7, p: 'h032 v412 h243 v533 h362 h212 h512 v142 h162 v322 v012 v042 h253 v652 v102 v623', g: [4, 3, 2, 3], i: [[5, 6], [0, 3], [0, 4]], m: 25}],
    ['Menara Pantau', {n: 7, p: 'h332 h362 v552 v403 h162 v142 h512 v302 h343 v652 v113 v623 h222 h352 h002', g: [2, 5, 0, 2], i: [[2, 4], [2, 3], [3, 3]], m: 26}],
    ['Lampu Landasan', {n: 7, p: 'h132 v5222 h252 v542 h262 v313 v442 h462 v652 h203 h512 v022 v152 v413 h502 v043 v002', e: [[12, 1, 0]], i: [[1, 3], [6, 4]], m: 27}],
    ['Penerbangan Malam', {n: 7, p: 'h332 h4522 v122 h013 v523 v142 h252 h502 h163 v302 h322 v633 v612 v222 h243 v042', g: [1, 0, 0, 3], e: [[15, 0, 1]], i: [[6, 0], [3, 2]], m: 29}],
    ['Bea Cukai', {n: 7, p: 'h132 h512 h342 v543 v203 h302 h502 h042 v623 v652 v313 v412 h012 v242 v052 h362 h162', g: [0, 3, 4, 5], m: 31}],
    ['Angin Silang', {n: 7, p: 'h232 h062 h122 h452 v532 v132 v352 h462 v512 v002 v312 h103 v042 h402 v613 v022 h342', g: [2, 4, 2, 5], m: 31}],
    ['Panggilan Terakhir', {n: 7, p: 'h332 v532 h243 v623 v352 h462 h112 h512 v222 h162 v412 v022 v132 v002 v043 v312', g: [5, 5, 4, 5], i: [[4, 3], [3, 6], [4, 6]], m: 33}],
    ['Raja Landasan', {n: 7, p: 'h532 v3322 v233 v122 v503 v152 v612 h312 h262 h462 h452 h112 h042 h003 h302 h223 v013', e: [[6, 6, 6]], i: [[2, 2], [6, 1], [2, 6]], m: 35}],
  ];

  const GOALS = [
    'Geser kendaraan lain supaya mobilmu bisa keluar lewat kanan.',
    'Injak tombol kuning dengan kendaraan mana saja, lalu lewati palang.',
    'Bawa mobil listrik ke pengisi daya, baru pintu keluar terbuka.',
    'Kendaraan meluncur di atas es sampai menemukan aspal atau tertahan.',
    'Gabungkan tombol, daya, dan es di parkiran 7x7.',
  ];
  const TIPS = [
    'Seret kendaraan, atau ketuk lalu ketuk tempat kosongnya.',
    'Tombol kuning cukup diinjak sekali.',
    'Kendaraan berlambang baterai harus isi daya.',
    'Di atas es, kendaraan meluncur terus.',
    'Baca dulu, lalu cari yang paling menahan.',
  ];

  const LEVELS = RAW.map(([name, raw], index) => {
    const chapter = Math.floor(index / 10);
    return Object.assign(parseLevel(raw, index), { name, goal: GOALS[chapter], tip: TIPS[chapter], chapter: chapter + 1, boss: index % 10 === 9 });
  });

  /* ---------- Papan: langkah, urungkan, petunjuk, skor ---------- */

  const HINTS = 3;
  const GRAPH_LIMIT = 30000;

  function createBoard(lv) {
    const graph = explore(lv, GRAPH_LIMIT);
    const base = 260 + lv.min * 62;
    const par = 24 + lv.min * 9;
    const board = {
      lv,
      state: startState(lv),
      history: [], // [{ state, car }], panjangnya sama dengan jumlah langkah
      elapsed: 0,
      hintsLeft: HINTS,
      hintsUsed: 0,
      done: false,
      best: lv.min,
      goals: [lv.min + Math.max(1, Math.floor(lv.min * 0.12)), Math.ceil(lv.min * 1.6) + 1],

      get moves() { return board.history.length; },
      distance(state) {
        const at = graph.find(state);
        return at < 0 ? -1 : graph.steps[at];
      },
      stops(i) {
        const back = reach(lv, board.state, i, -1);
        const ahead = reach(lv, board.state, i, 1);
        return { back, ahead };
      },
      /** Pindahkan kendaraan i ke letak pos. Menggeser kendaraan yang sama lagi dihitung satu langkah bila bisa dicapai sekali geser. */
      move(i, pos) {
        if (board.done || pos === board.state.pos[i]) return null;
        const stop = reach(lv, board.state, i, pos > board.state.pos[i] ? 1 : -1).find((item) => item.pos === pos);
        if (!stop) return null;
        const from = board.state;
        const next = { pos: from.pos.slice(), flags: stop.flags };
        next.pos[i] = pos;
        const last = board.history[board.history.length - 1];
        const merged = last && last.car === i;
        if (merged && last.state.pos[i] === pos && last.state.flags === next.flags) board.history.pop();
        else {
          const direct = merged && reach(lv, last.state, i, pos > last.state.pos[i] ? 1 : -1).some((item) => item.pos === pos && item.flags === next.flags);
          if (!direct) board.history.push({ state: from, car: i });
        }
        board.state = next;
        const left = board.distance(next);
        if (left >= 0 && left < board.best) board.best = left;
        if (isGoal(lv, next)) board.done = true;
        return { gained: next.flags & ~from.flags, done: board.done };
      },
      undo() {
        if (board.done || !board.history.length) return null;
        const last = board.history.pop();
        board.state = last.state;
        return last;
      },
      reset() {
        if (board.done || !board.history.length) return false;
        board.history.length = 0;
        board.state = startState(lv);
        return true;
      },
      /** Langkah terpendek berikutnya: { car, pos }. */
      next() {
        const now = board.distance(board.state);
        for (let i = 0; i < lv.pieces.length; i++) {
          for (let step = -1; step <= 1; step += 2) {
            for (const stop of reach(lv, board.state, i, step)) {
              const pos = board.state.pos.slice();
              pos[i] = stop.pos;
              if (board.distance({ pos, flags: stop.flags }) === now - 1) return { car: i, pos: stop.pos };
            }
          }
        }
        return null;
      },
      hint() {
        if (board.done || board.hintsLeft <= 0) return null;
        const plan = board.next();
        if (!plan) return null;
        board.hintsLeft -= 1;
        board.hintsUsed += 1;
        return plan;
      },
      get stars() {
        const count = board.moves;
        const stars = count <= board.goals[0] ? 3 : count <= board.goals[1] ? 2 : 1;
        return board.hintsUsed ? Math.min(2, stars) : stars;
      },
      /** Skor hanya naik saat jarak ke pintu keluar mengecil, jadi bolak-balik tidak menambah apa pun. */
      get score() {
        if (!board.done) return Math.round(base * 0.35 * (lv.min - board.best) / lv.min);
        const neat = Math.min(1, lv.min / Math.max(1, board.moves));
        const quick = Math.max(0, 1 - board.elapsed / (par * 2));
        return Math.round(base * (1 + 0.25 * neat * neat + 0.2 * quick) * (1 - 0.06 * board.hintsUsed));
      },
    };
    return board;
  }

  /* ---------- Antarmuka ---------- */
  const Supis = window.Supis;
  const TAU = Math.PI * 2;
  const W = 400;
  const H = 560;
  const BX = 22;
  const BY = 82;
  const SIDE = 336;
  const STATUS_Y = 438;
  const BUTTONS = [
    { id: 'undo', x: 14, y: 482, w: 118, h: 60, label: 'Urungkan' },
    { id: 'hint', x: 141, y: 482, w: 118, h: 60, label: 'Petunjuk' },
    { id: 'reset', x: 268, y: 482, w: 118, h: 60, label: 'Ulangi' },
  ];
  const FONT = 'px Lexend, sans-serif';
  const still = () => Boolean(Supis.reducedMotion);

  Supis.sound.define({
    'pk-pegang': [['triangle', 320, 420, 0.05, 0.18, 0]],
    'pk-petak': [['noise', 900, 500, 0.03, 0.16, 0]],
    'pk-parkir': [['noise', 1500, 500, 0.07, 0.24, 0], ['triangle', 210, 150, 0.09, 0.26, 0]],
    'pk-bentur': [['noise', 700, 160, 0.09, 0.4, 0], ['triangle', 130, 70, 0.12, 0.3, 0]],
    'pk-alarm': [['square', 880, 880, 0.09, 0.07, 0.05], ['square', 660, 660, 0.09, 0.07, 0.15], ['square', 880, 880, 0.09, 0.07, 0.25], ['square', 660, 660, 0.09, 0.07, 0.35]],
    'pk-palang': [['square', 330, 330, 0.06, 0.1, 0], ['triangle', 392, 784, 0.32, 0.24, 0.05], ['sine', 1175, 1175, 0.2, 0.16, 0.3]],
    'pk-isi': [['sawtooth', 180, 900, 0.3, 0.09, 0], ['sine', 988, 1480, 0.22, 0.2, 0.18], ['sine', 1976, 1976, 0.2, 0.12, 0.32]],
    'pk-licin': [['noise', 5200, 7600, 0.24, 0.16, 0], ['sine', 1400, 900, 0.2, 0.09, 0]],
    'pk-petunjuk': [['sine', 784, 1047, 0.1, 0.2, 0], ['sine', 1319, 1319, 0.18, 0.16, 0.09]],
    'pk-meong': [['triangle', 620, 940, 0.12, 0.14, 0], ['triangle', 940, 560, 0.2, 0.13, 0.11]],
    'pk-keluar': [['sawtooth', 90, 340, 0.55, 0.16, 0], ['noise', 400, 2600, 0.5, 0.24, 0], ['square', 523, 523, 0.08, 0.1, 0.1], ['square', 659, 659, 0.16, 0.1, 0.2]],
  });

  const THEMES = [
    { name: 'Mal Kota', rule: 'Geser penghalang', wet: true, night: 0.34, out: ['#1b2140', '#0d1124'], floor: ['#3a4260', '#272d47'], wall: '#8c9ac2', edge: '#e9efff', line: 'rgba(255,255,255,0.34)', lamp: '255, 226, 160', accent: '#ffcf4a' },
    { name: 'Pelabuhan Malam', rule: 'Injak tombol, palang terbuka', wet: true, night: 0.4, out: ['#0c3040', '#051722'], floor: ['#27505a', '#173642'], wall: '#d98742', edge: '#ffd9a8', line: 'rgba(190,245,255,0.32)', lamp: '150, 232, 255', accent: '#5fe3ff' },
    { name: 'Taman Surya', rule: 'Isi daya mobil listrik dulu', wet: false, night: 0, out: ['#5fae62', '#357c46'], floor: ['#8d99a6', '#6f7c8b'], wall: '#f2f6ee', edge: '#ffffff', line: 'rgba(255,255,255,0.62)', lamp: '255, 250, 205', accent: '#c9ff6b' },
    { name: 'Puncak Salju', rule: 'Lantai es tidak bisa jadi tempat berhenti', wet: false, night: 0.06, out: ['#d3e6f6', '#94b7d6'], floor: ['#7e93ad', '#617690'], wall: '#f7fbff', edge: '#ffffff', line: 'rgba(255,255,255,0.55)', lamp: '215, 238, 255', accent: '#a9e6ff' },
    { name: 'Bandara Senja', rule: 'Petak 7x7, semua rintangan', wet: true, night: 0.26, out: ['#5a2b5e', '#231338'], floor: ['#4b4564', '#332e4b'], wall: '#ff9d6c', edge: '#ffe0c2', line: 'rgba(255,214,150,0.4)', lamp: '255, 178, 128', accent: '#ff9f6b' },
  ];
  const PAINTS = [
    ['#8cc4ff', '#2f7fe6', '#12448f'], ['#ff9c90', '#e0392f', '#8a1411'], ['#93ecc0', '#23a86a', '#0c5c38'],
    ['#d3b4ff', '#8551dd', '#472290'], ['#ffffff', '#dfe5ee', '#939fb2'], ['#a4f1f3', '#16a5b1', '#085a66'],
    ['#ffb8dc', '#e0529c', '#8a2059'], ['#ffc091', '#e8702a', '#8f3a08'], ['#aab4c6', '#5b6780', '#2b3346'],
    ['#d5f09a', '#86b62c', '#47690d'],
  ];

  let board = null;
  let cell = 56;
  let theme = THEMES[0];
  let shown = []; // letak yang sedang digambar, dalam petak
  let kinds = [];
  let alarm = [];
  let drag = null;
  let selected = 0;
  let plan = null; // petunjuk yang sedang ditampilkan
  let status = '';
  let statusTone = 0;
  let leaving = -1; // detik sejak mobil keluar, -1 bila belum
  let gateLift = 0;
  let doorLift = 0;
  let intro = 0;
  let shake = 0;
  let clock = 0;
  let cat = { on: 1, from: null, hop: 1, blink: 0 };
  const sparks = [];
  const floats = [];
  const flakes = [];
  let floorCache = null;
  const sprites = new Map();

  // Acak hiasan sendiri, tidak menyentuh acak permainan.
  let seed = 7;
  function rnd() {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  }

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const skin = () => Supis.skins.data('parkir-kilat');

  function box(c, x, y, w, h, r) {
    const q = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + q, y);
    c.lineTo(x + w - q, y);
    c.quadraticCurveTo(x + w, y, x + w, y + q);
    c.lineTo(x + w, y + h - q);
    c.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
    c.lineTo(x + q, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - q);
    c.lineTo(x, y + q);
    c.quadraticCurveTo(x, y, x + q, y);
    c.closePath();
  }

  function dot(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }

  function write(c, text, x, y, size, color, align, weight, limit) {
    c.font = (weight || 700) + ' ' + size + FONT;
    c.textAlign = align || 'left';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    if (limit) c.fillText(text, x, y, limit);
    else c.fillText(text, x, y);
  }

  /* ---------- Bentuk kendaraan lain (dari atas, menghadap kanan) ---------- */

  function shade(c, w, tint) {
    const g = c.createLinearGradient(0, -w / 2, 0, w / 2);
    g.addColorStop(0, tint[0]);
    g.addColorStop(0.42, tint[1]);
    g.addColorStop(1, tint[2]);
    return g;
  }

  function wheels(c, L, w, spots) {
    c.fillStyle = '#11141b';
    for (const at of spots) for (const s of [-1, 1]) { box(c, at * L - 7, s * (w / 2 - 1.5) - 3, 14, 6, 2); c.fill(); }
  }

  function lamps(c, L, w) {
    for (const s of [-1, 1]) {
      box(c, L * 0.5 - 6, s * w * 0.33 - w * 0.08, 5, w * 0.16, 2);
      c.fillStyle = '#fffce0';
      c.fill();
      box(c, -L * 0.5 + 1.5, s * w * 0.35 - w * 0.07, 4, w * 0.14, 1.5);
      c.fillStyle = '#ff3a2e';
      c.fill();
    }
  }

  function pane(c, x1, w1, x2, w2, color) {
    c.fillStyle = color || '#14202f';
    c.beginPath();
    c.moveTo(x1, -w1 / 2);
    c.lineTo(x2, -w2 / 2);
    c.lineTo(x2, w2 / 2);
    c.lineTo(x1, w1 / 2);
    c.closePath();
    c.fill();
  }

  const BODIES = {
    sedan(c, L, w, tint) {
      wheels(c, L, w, [-0.3, 0.3]);
      box(c, -L / 2, -w / 2, L, w, w * 0.28); c.fillStyle = shade(c, w, tint); c.fill();
      pane(c, L * 0.08, w * 0.68, L * 0.2, w * 0.82);
      pane(c, -L * 0.24, w * 0.68, -L * 0.34, w * 0.8);
      box(c, -L * 0.22, -w * 0.35, L * 0.31, w * 0.7, 6); c.fillStyle = shade(c, w * 0.8, [tint[0], tint[1], tint[1]]); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 1;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(L * 0.24, s * w * 0.3); c.lineTo(L * 0.42, s * w * 0.24); c.stroke(); }
      lamps(c, L, w);
    },
    mungil(c, L, w, tint) {
      const l = L * 0.86;
      wheels(c, l, w, [-0.32, 0.32]);
      box(c, -l / 2, -w / 2, l, w, w * 0.42); c.fillStyle = shade(c, w, tint); c.fill();
      pane(c, l * 0.12, w * 0.66, l * 0.27, w * 0.76);
      box(c, -l * 0.38, -w * 0.36, l * 0.51, w * 0.72, 11); c.fillStyle = '#f7f3ea'; c.fill();
      c.fillStyle = tint[1];
      for (const s of [-0.16, 0, 0.16]) c.fillRect(-l * 0.35, s * w - 1.5, l * 0.45, 3);
      lamps(c, l, w * 0.9);
    },
    taksi(c, L, w) {
      BODIES.sedan(c, L, w, ['#ffffff', '#eef2f6', '#aab4c4']);
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#161a22' : '#23b26b'; c.fillRect(-L * 0.2 + i * L * 0.045, -w * 0.3, L * 0.045, 4); c.fillRect(-L * 0.2 + i * L * 0.045, w * 0.3 - 4, L * 0.045, 4); }
      box(c, -L * 0.11, -w * 0.15, L * 0.1, w * 0.3, 3); c.fillStyle = '#23b26b'; c.fill();
    },
    pikap(c, L, w, tint) {
      wheels(c, L, w, [-0.32, 0.3]);
      box(c, -L / 2, -w / 2, L, w, 7); c.fillStyle = shade(c, w, tint); c.fill();
      box(c, -L * 0.45, -w * 0.38, L * 0.43, w * 0.76, 3); c.fillStyle = '#2a2f3b'; c.fill();
      for (const [x, y, s] of [[-0.4, -0.3, 0.13], [-0.25, -0.28, 0.14], [-0.38, 0.02, 0.15]]) {
        box(c, x * L, y * w, s * L, s * L, 2); c.fillStyle = '#c98f4b'; c.fill();
        c.strokeStyle = '#8b5a24'; c.lineWidth = 1.2; c.strokeRect(x * L + 2, y * w + 2, s * L - 4, s * L - 4);
      }
      pane(c, L * 0.16, w * 0.68, L * 0.27, w * 0.8);
      box(c, L * 0.01, -w * 0.37, L * 0.16, w * 0.74, 5); c.fillStyle = tint[0]; c.fill();
      lamps(c, L, w);
    },
    jip(c, L, w, tint) {
      wheels(c, L, w * 1.06, [-0.28, 0.3]);
      box(c, -L * 0.46, -w * 0.47, L * 0.94, w * 0.94, 4); c.fillStyle = shade(c, w, tint); c.fill();
      pane(c, L * 0.1, w * 0.74, L * 0.17, w * 0.78);
      box(c, -L * 0.36, -w * 0.38, L * 0.46, w * 0.76, 3); c.fillStyle = '#313846'; c.fill();
      c.strokeStyle = tint[0]; c.lineWidth = 2.4;
      for (const x of [-0.27, -0.14, -0.01]) { c.beginPath(); c.moveTo(x * L, -w * 0.36); c.lineTo(x * L, w * 0.36); c.stroke(); }
      dot(c, -L * 0.47, 0, w * 0.17, '#12151c'); dot(c, -L * 0.47, 0, w * 0.08, '#8b94a6');
      lamps(c, L * 0.97, w);
    },
    listrik(c, L, w) {
      wheels(c, L, w, [-0.3, 0.3]);
      c.beginPath(); c.moveTo(L * 0.5, 0); c.quadraticCurveTo(L * 0.48, -w * 0.5, L * 0.2, -w * 0.5); c.lineTo(-L * 0.34, -w * 0.48); c.quadraticCurveTo(-L * 0.5, -w * 0.4, -L * 0.5, 0);
      c.quadraticCurveTo(-L * 0.5, w * 0.4, -L * 0.34, w * 0.48); c.lineTo(L * 0.2, w * 0.5); c.quadraticCurveTo(L * 0.48, w * 0.5, L * 0.5, 0); c.closePath();
      c.fillStyle = shade(c, w, ['#ffffff', '#c9fff0', '#4fb9a4']); c.fill();
      c.beginPath(); c.ellipse(-L * 0.03, 0, L * 0.31, w * 0.36, 0, 0, TAU); c.fillStyle = '#0f2b33'; c.fill();
      c.strokeStyle = '#38f0bd'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(L * 0.44, -w * 0.3); c.quadraticCurveTo(L * 0.5, 0, L * 0.44, w * 0.3); c.stroke();
      c.strokeStyle = '#ff5147'; c.beginPath(); c.moveTo(-L * 0.46, -w * 0.28); c.lineTo(-L * 0.46, w * 0.28); c.stroke();
    },
    truk(c, L, w, tint) {
      wheels(c, L, w, [-0.38, -0.24, 0.33]);
      box(c, L * 0.25, -w * 0.46, L * 0.25, w * 0.92, 8); c.fillStyle = shade(c, w, tint); c.fill();
      pane(c, L * 0.36, w * 0.68, L * 0.42, w * 0.78);
      box(c, -L * 0.5, -w / 2, L * 0.73, w, 4); c.fillStyle = shade(c, w, ['#ffffff', '#e4e9f1', '#a2adbf']); c.fill();
      c.strokeStyle = 'rgba(40,52,76,0.25)'; c.lineWidth = 1.2;
      for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(-L * 0.5 + i * L * 0.104, -w * 0.46); c.lineTo(-L * 0.5 + i * L * 0.104, w * 0.46); c.stroke(); }
      c.fillStyle = tint[1]; c.fillRect(-L * 0.46, -w * 0.13, L * 0.65, w * 0.26);
      lamps(c, L, w);
    },
    bus(c, L, w, tint) {
      wheels(c, L, w, [-0.34, 0.34]);
      box(c, -L / 2, -w / 2, L, w, 9); c.fillStyle = shade(c, w, tint); c.fill();
      box(c, -L * 0.46, -w * 0.4, L * 0.9, w * 0.8, 6); c.fillStyle = shade(c, w, ['#ffffff', '#f2f0ea', '#c4c0b6']); c.fill();
      pane(c, L * 0.42, w * 0.72, L * 0.475, w * 0.76);
      for (const x of [-0.33, -0.02]) { box(c, x * L, -w * 0.2, L * 0.2, w * 0.4, 4); c.fillStyle = '#9aa6b8'; c.fill(); box(c, x * L + 4, -w * 0.12, L * 0.2 - 8, w * 0.24, 3); c.fillStyle = '#5d6980'; c.fill(); }
      c.fillStyle = tint[1]; c.fillRect(-L * 0.46, -w * 0.34, L * 0.88, 3); c.fillRect(-L * 0.46, w * 0.34 - 3, L * 0.88, 3);
      lamps(c, L, w);
    },
    tangki(c, L, w, tint) {
      wheels(c, L, w, [-0.38, -0.24, 0.33]);
      box(c, L * 0.24, -w * 0.45, L * 0.26, w * 0.9, 8); c.fillStyle = shade(c, w, tint); c.fill();
      pane(c, L * 0.36, w * 0.66, L * 0.43, w * 0.76);
      box(c, -L * 0.5, -w * 0.46, L * 0.72, w * 0.92, w * 0.44); c.fillStyle = shade(c, w, ['#f6fbff', '#aebccd', '#5a677b']); c.fill();
      c.strokeStyle = tint[1]; c.lineWidth = 4;
      for (const x of [-0.32, 0.04]) { c.beginPath(); c.moveTo(x * L, -w * 0.44); c.lineTo(x * L, w * 0.44); c.stroke(); }
      for (const x of [-0.22, -0.08]) { dot(c, x * L, 0, w * 0.13, '#6d7a8e'); dot(c, x * L, 0, w * 0.08, '#dfe8f2'); }
      lamps(c, L, w);
    },
    raksasa(c, L, w, tint) {
      wheels(c, L, w, [-0.36, -0.18, 0.32]);
      box(c, -L / 2, -w / 2, L, w, 12); c.fillStyle = shade(c, w, ['#ffcf6a', '#f08a17', '#93470a']); c.fill();
      box(c, -L * 0.47, -w * 0.44, L * 0.94, w * 0.88, 9); c.fillStyle = shade(c, w, ['#4b5468', '#2f3748', '#1a202e']); c.fill();
      c.save(); box(c, -L * 0.47, -w * 0.44, L * 0.94, w * 0.88, 9); c.clip();
      c.fillStyle = '#ffc62e';
      for (let i = -2; i < 9; i++) for (const s of [-1, 1]) { c.beginPath(); const x = -L * 0.47 + i * 18; const y = s * w * 0.44; c.moveTo(x, y); c.lineTo(x + 9, y); c.lineTo(x + 9 - s * 8, y - s * 9); c.lineTo(x - s * 8, y - s * 9); c.fill(); }
      c.restore();
      box(c, L * 0.16, -w * 0.3, L * 0.27, w * 0.6, 8); c.fillStyle = shade(c, w * 0.6, ['#ffd77e', '#f49a22', '#b45c08']); c.fill();
      pane(c, L * 0.34, w * 0.5, L * 0.41, w * 0.54, '#8fdcff');
      box(c, -L * 0.4, -w * 0.26, L * 0.48, w * 0.52, 8); c.fillStyle = '#566179'; c.fill();
      c.strokeStyle = '#ffc62e'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-L * 0.34, 0); c.lineTo(L * 0.02, 0); c.stroke();
      dot(c, -L * 0.34, 0, w * 0.09, '#20283a'); dot(c, L * 0.04, 0, w * 0.07, '#e8eef8');
      lamps(c, L, w);
    },
  };

  const SHORT = ['sedan', 'mungil', 'pikap', 'taksi', 'jip'];
  const LONG = ['truk', 'bus', 'tangki'];

  function dressUp(lv) {
    kinds = lv.pieces.map((piece, i) => {
      if (i === 0) return { body: 'pemain', tint: 0, turn: 0 };
      const body = piece.wide > 1 ? 'raksasa' : piece.electric >= 0 ? 'listrik' : piece.len === 2 ? SHORT[(i * 2 + lv.level) % SHORT.length] : LONG[(i + lv.level) % LONG.length];
      return { body, tint: (i * 3 + lv.level) % PAINTS.length, turn: (i * 5 + lv.level) % 3 === 0 ? Math.PI : 0 };
    });
  }

  /** Gambar kendaraan sekali ke canvas kecil, lalu dipakai terus. */
  function sprite(i) {
    const piece = board.lv.pieces[i];
    const kind = kinds[i];
    const L = piece.len * cell - 9;
    const w = piece.wide * cell - 12;
    const key = [i === 0 ? skin().id : kind.body, kind.tint, L, w].join();
    let art = sprites.get(key);
    if (!art) {
      art = document.createElement('canvas');
      art.width = Math.ceil((L + 12) * 2);
      art.height = Math.ceil((w + 12) * 2);
      const c = art.getContext('2d');
      c.setTransform(2, 0, 0, 2, art.width / 2, art.height / 2);
      if (i === 0) skin().draw(c, L, w);
      else BODIES[kind.body](c, L, w, PAINTS[kind.tint]);
      if (sprites.size > 60) sprites.clear();
      sprites.set(key, art);
    }
    return art;
  }

  /* ---------- Latar tiap parkiran, digambar sekali per level ---------- */

  function paintFloor() {
    const lv = board.lv;
    if (!floorCache) floorCache = document.createElement('canvas');
    floorCache.width = W * 2;
    floorCache.height = H * 2;
    const c = floorCache.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    seed = lv.level * 977 + 13;
    const chapter = Math.ceil(lv.level / 10);
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, theme.out[0]);
    g.addColorStop(1, theme.out[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Lingkungan di luar tembok
    if (chapter === 1) {
      for (let i = 0; i < 26; i++) { c.fillStyle = ['#ffcf6b', '#ff7fb2', '#74d8ff'][i % 3]; c.globalAlpha = 0.12 + rnd() * 0.3; c.fillRect(rnd() * W, 62 + rnd() * 380, 3 + rnd() * 4, 7 + rnd() * 10); }
    } else if (chapter === 2) {
      c.strokeStyle = '#8fe6f5'; c.lineWidth = 1.4;
      for (let i = 0; i < 40; i++) { c.globalAlpha = 0.08 + rnd() * 0.16; const x = rnd() * W; const y = 60 + rnd() * 500; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 4, x + 16, y); c.stroke(); }
    } else if (chapter === 3) {
      for (let i = 0; i < 46; i++) { const x = rnd() * W; const y = 58 + rnd() * 400; dot(c, x + 2, y + 3, 8, 'rgba(10,50,20,0.25)'); dot(c, x, y, 5 + rnd() * 6, ['#4c9c50', '#7cc765', '#2f7b41'][i % 3]); }
    } else if (chapter === 4) {
      for (let i = 0; i < 30; i++) dot(c, rnd() * W, 58 + rnd() * 420, 6 + rnd() * 16, 'rgba(255,255,255,' + (0.14 + rnd() * 0.3).toFixed(2) + ')');
    } else {
      for (let i = 0; i < 14; i++) { const y = 74 + i * 27; dot(c, 7, y, 7, 'rgba(255,190,90,0.22)'); dot(c, 7, y, 2.4, '#ffd98a'); dot(c, 393, y, 7, 'rgba(120,200,255,0.22)'); dot(c, 393, y, 2.4, '#b9e8ff'); }
    }
    c.globalAlpha = 1;

    // Tembok, lantai, dan jalur keluar
    const row = BY + lv.pieces[0].y * cell;
    c.fillStyle = 'rgba(0,0,0,0.35)';
    box(c, BX - 10, BY - 6, SIDE + 22, SIDE + 22, 16); c.fill();
    box(c, BX - 12, BY - 12, SIDE + 24, SIDE + 24, 15);
    g = c.createLinearGradient(0, BY - 12, 0, BY + SIDE + 12);
    g.addColorStop(0, theme.edge); g.addColorStop(0.08, theme.wall); g.addColorStop(1, theme.wall);
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1.5; c.stroke();
    g = c.createLinearGradient(0, BY, SIDE, BY + SIDE);
    g.addColorStop(0, theme.floor[0]); g.addColorStop(1, theme.floor[1]);
    c.fillStyle = g;
    box(c, BX - 3, BY - 3, SIDE + 6, SIDE + 6, 6); c.fill();
    c.fillRect(BX + SIDE - 4, row + 1, W - BX - SIDE + 4, cell - 2);
    c.fillStyle = theme.edge;
    c.fillRect(BX + SIDE + 2, row - 3, 12, 4); c.fillRect(BX + SIDE + 2, row + cell - 1, 12, 4);

    // Butiran aspal
    for (let i = 0; i < 420; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; c.fillRect(BX + rnd() * SIDE, BY + rnd() * SIDE, 1.6, 1.6); }
    // Garis parkir
    c.strokeStyle = theme.line; c.lineWidth = 1.6;
    for (let x = 0; x <= lv.size; x++) for (let y = 0; y <= lv.size; y++) {
      const px = BX + x * cell; const py = BY + y * cell;
      c.beginPath(); c.moveTo(px - (x ? 7 : 0), py); c.lineTo(px + (x < lv.size ? 7 : 0), py); c.moveTo(px, py - (y ? 7 : 0)); c.lineTo(px, py + (y < lv.size ? 7 : 0)); c.stroke();
    }
    // Jalur pulang
    c.fillStyle = 'rgba(255,255,255,0.13)';
    for (let x = BX + 10; x < W; x += 34) { c.beginPath(); c.moveTo(x, row + cell / 2 - 7); c.lineTo(x + 12, row + cell / 2); c.lineTo(x, row + cell / 2 + 7); c.lineTo(x + 5, row + cell / 2); c.fill(); }

    // Lantai es
    for (const key of Object.keys(lv.ice)) {
      const x = BX + (key % lv.size) * cell; const y = BY + Math.floor(key / lv.size) * cell;
      g = c.createLinearGradient(x, y, x + cell, y + cell);
      g.addColorStop(0, '#f2fdff'); g.addColorStop(0.5, '#a5e2fa'); g.addColorStop(1, '#68bce8');
      box(c, x + 1.5, y + 1.5, cell - 3, cell - 3, 9); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x + cell * 0.2, y + cell * 0.45); c.lineTo(x + cell * 0.45, y + cell * 0.2); c.moveTo(x + cell * 0.3, y + cell * 0.62); c.lineTo(x + cell * 0.62, y + cell * 0.3); c.stroke();
      c.strokeStyle = 'rgba(30,110,170,0.45)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x + cell * 0.55, y + cell * 0.9); c.lineTo(x + cell * 0.66, y + cell * 0.68); c.lineTo(x + cell * 0.9, y + cell * 0.6); c.moveTo(x + cell * 0.66, y + cell * 0.68); c.lineTo(x + cell * 0.58, y + cell * 0.56); c.stroke();
    }

    // Kolam cahaya lampu
    if (theme.night > 0.1) { c.fillStyle = 'rgba(4,6,20,' + theme.night + ')'; c.fillRect(0, 58, W, 372); }
    c.globalCompositeOperation = 'lighter';
    for (const [x, y, r] of [[BX + 40 + rnd() * 60, BY + 40, 170], [BX + SIDE - 60, BY + 90 + rnd() * 60, 150], [BX + 130 + rnd() * 60, BY + SIDE - 50, 180]]) {
      g = c.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, 'rgba(' + theme.lamp + ',0.27)'); g.addColorStop(0.5, 'rgba(' + theme.lamp + ',0.1)'); g.addColorStop(1, 'rgba(' + theme.lamp + ',0)');
      c.fillStyle = g; c.fillRect(0, 58, W, 380);
    }
    c.globalCompositeOperation = 'source-over';
    // Genangan yang memantulkan cahaya
    if (theme.wet) for (let i = 0; i < 4; i++) {
      const x = BX + 40 + rnd() * (SIDE - 80); const y = BY + 40 + rnd() * (SIDE - 80);
      g = c.createLinearGradient(x, y - 12, x, y + 12);
      g.addColorStop(0, 'rgba(' + theme.lamp + ',0.3)'); g.addColorStop(1, 'rgba(120,160,255,0.06)');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 18 + rnd() * 20, 7 + rnd() * 6, rnd() - 0.5, 0, TAU); c.fill();
    }
    // Papan atas dan bawah
    g = c.createLinearGradient(0, 0, 0, 58);
    g.addColorStop(0, 'rgba(8,10,22,0.92)'); g.addColorStop(1, 'rgba(8,10,22,0.74)');
    c.fillStyle = g; c.fillRect(0, 0, W, 58);
    c.fillStyle = theme.accent; c.fillRect(0, 56, W, 2.5);
    c.fillStyle = 'rgba(8,10,22,0.8)'; c.fillRect(0, 430, W, H - 430);
    c.fillStyle = theme.accent; c.globalAlpha = 0.6; c.fillRect(0, 430, W, 2); c.globalAlpha = 1;
  }

  /* ---------- Alur ronde ---------- */

  function say(text, tone) {
    status = text;
    statusTone = tone || 0;
  }

  function hud() {
    shell.setHud('level', board.lv.level + '/50');
    shell.setHud('moves', board.moves);
    shell.setHud('score', board.score);
  }

  function setup(number) {
    const lv = LEVELS[clamp((number || 1) - 1, 0, LEVELS.length - 1)];
    board = createBoard(lv);
    cell = SIDE / lv.size;
    theme = THEMES[Math.ceil(lv.level / 10) - 1];
    shown = board.state.pos.slice();
    alarm = shown.map(() => 0);
    drag = null; plan = null; selected = 0; leaving = -1; gateLift = 0; doorLift = lv.need ? 0 : 1; shake = 0; clock = 0;
    intro = lv.boss ? 2.2 : 0;
    sparks.length = 0; floats.length = 0; flakes.length = 0;
    cat = { on: Math.min(lv.pieces.length - 1, 1 + (lv.level % 5)), from: null, hop: 1 };
    dressUp(lv);
    paintFloor();
    for (let i = 0; i < 18; i++) flakes.push({ x: rnd() * W, y: 60 + rnd() * 370, s: 0.5 + rnd() });
    say(lv.tip);
    hud();
  }

  function centre(i, at) {
    const piece = board.lv.pieces[i];
    const pos = at === undefined ? shown[i] : at;
    return piece.dir === 'h'
      ? { x: BX + (pos + piece.len / 2) * cell, y: BY + (piece.y + piece.wide / 2) * cell }
      : { x: BX + (piece.x + piece.wide / 2) * cell, y: BY + (pos + piece.len / 2) * cell };
  }

  function burst(x, y, colors, count, power) {
    if (still()) count = Math.min(4, count);
    for (let i = 0; i < count && sparks.length < 90; i++) {
      const a = rnd() * TAU;
      const v = (0.3 + rnd() * 0.7) * power;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.6 + rnd() * 2.6, life: 0.5 + rnd() * 0.5, max: 1, color: colors[i % colors.length], drag: 2.4 });
    }
  }

  function float(text, x, y, color, size) {
    floats.push({ text, x: clamp(x, 70, W - 70), y, color, size: size || 17, life: 1.2 });
  }

  /** Terapkan geseran yang sudah sah, dari pemain, keyboard, atau AI. */
  function apply(i, pos) {
    const before = board.state.pos[i];
    const lv = board.lv;
    const result = board.move(i, pos);
    if (!result) return false;
    plan = null;
    selected = i;
    const mid = centre(i, pos);
    const slid = lv.hasIce && cellsAt(lv, i, pos).concat(cellsAt(lv, i, before)).some((k) => lv.ice[k]);
    Supis.sound.play(slid ? 'pk-licin' : 'pk-parkir', 0.9 + (i % 5) * 0.06);
    if (cat.on === i) { cat.from = i; cat.on = 1 + ((i + board.moves) % (lv.pieces.length - 1)); cat.hop = 0; if (cat.on !== i) Supis.sound.play('pk-meong'); }
    if (result.gained & 1) {
      const at = { x: BX + (lv.gate % lv.size + 0.5) * cell, y: BY + (Math.floor(lv.gate / lv.size) + 0.5) * cell };
      Supis.sound.play('pk-palang');
      burst(at.x, at.y, ['#ffd23f', '#ffffff', '#ff7a4a'], 16, 150);
      float('PALANG TERBUKA', at.x, at.y - 20, '#ffe27a');
      say('Palang terbuka untuk seterusnya.', 1);
    }
    if (result.gained & ~1) {
      Supis.sound.play('pk-isi');
      burst(mid.x, mid.y, ['#5dffc2', '#ffffff', '#c9ff6b'], 18, 160);
      float('DAYA PENUH', mid.x, mid.y - 20, '#8dffcf');
      say((board.state.flags & lv.need) === lv.need ? 'Daya penuh, pintu keluar terbuka!' : 'Satu mobil penuh, masih ada yang lain.', 1);
    }
    if (!result.gained) say(board.best <= 2 && !result.done ? 'Hampir keluar!' : 'Langkah ' + board.moves + '. Bintang tiga sampai ' + board.goals[0] + ' langkah.');
    if (result.done) {
      leaving = 0;
      selected = -1;
      Supis.sound.play('pk-keluar');
      say('Keluar dengan mulus!', 1);
    }
    hud();
    return true;
  }

  function bump(i, step) {
    const stops = reach(board.lv, board.state, i, step);
    const hit = stops.hit;
    Supis.sound.play('pk-bentur');
    if (!still()) shake = 3;
    if (hit === -2) say('Palang tertutup. Cari tombol kuning di lantai.', 2);
    else if (hit > 0) { alarm[hit] = 1.1; Supis.sound.play('pk-alarm'); say('Tertahan. Geser yang lampunya berkedip dulu.', 2); }
    else if (i === 0 && step > 0 && board.lv.need && (board.state.flags & board.lv.need) !== board.lv.need) say('Isi daya semua mobil listrik dulu.', 2);
  }

  function act(id) {
    if (!board || board.done) return;
    if (id === 'undo') {
      const last = board.undo();
      if (last) { plan = null; selected = last.car; Supis.sound.play('undo'); say('Langkah dikembalikan.'); } else Supis.sound.play('error');
    } else if (id === 'reset') {
      if (board.reset()) { plan = null; Supis.sound.play('undo', 0.8); say('Semua mobil kembali ke tempat awal.'); } else Supis.sound.play('error');
    } else if (id === 'hint') {
      const next = plan || board.hint();
      if (next) { plan = next; selected = next.car; Supis.sound.play('pk-petunjuk'); say('Geser yang bersinar ke bayangannya.', 1); } else { Supis.sound.play('error'); say('Petunjuk habis. Coba Ulangi dari awal.', 2); }
    }
    hud();
  }

  const shell = Supis.mount({
    id: 'parkir-kilat',
    pausable: true,
    campaign: LEVELS,
    intro: { title: 'Parkir Kilat', text: 'Geser kendaraan lain dan bawa mobilmu ke pintu keluar di kanan.' },
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'moves', label: 'Langkah', value: 0 },
      { id: 'score', label: 'Skor', value: 0 },
    ],
    onReady() { setup(shell.level); },
    onStart({ level }) { setup(level); },
    onPause() { release(true); },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Tempat parkir dilihat dari atas');
  const { canvas, ctx } = view;
  document.addEventListener('supis:skin', () => sprites.clear());

  /* ---------- Kontrol ---------- */

  function pieceAt(p) {
    let best = -1;
    let near = 10; // jari boleh meleset sedikit
    for (let i = 0; i < shown.length; i++) {
      const piece = board.lv.pieces[i];
      const c = centre(i);
      const halfW = ((piece.dir === 'h' ? piece.len : piece.wide) * cell) / 2;
      const halfH = ((piece.dir === 'h' ? piece.wide : piece.len) * cell) / 2;
      const off = Math.max(Math.abs(p.x - c.x) - halfW, Math.abs(p.y - c.y) - halfH);
      if (off < near) { near = off; best = i; }
    }
    return near <= 0 || best >= 0 ? best : -1;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !board || board.done || drag) return;
    event.preventDefault();
    const p = view.toLogical(event);
    for (const button of BUTTONS) if (p.x >= button.x && p.x <= button.x + button.w && p.y >= button.y - 4 && p.y <= button.y + button.h + 6) { act(button.id); return; }
    if (p.y < BY - 14 || p.y > BY + SIDE + 14) return;
    // Mengetuk petak kosong di jalur kendaraan terpilih juga menggesernya.
    const inside = p.x > BX && p.x < BX + SIDE && p.y > BY && p.y < BY + SIDE;
    const cx = Math.floor((p.x - BX) / cell);
    const cy = Math.floor((p.y - BY) / cell);
    if (inside && selected >= 0 && !gridOf(board.lv, board.state.pos, -1)[cy * board.lv.size + cx]) {
      const piece = board.lv.pieces[selected];
      const across = piece.dir === 'h' ? cy - piece.y : cx - piece.x;
      if (across >= 0 && across < piece.wide) {
        const want = piece.dir === 'h' ? cx : cy;
        const at = board.state.pos[selected];
        const stops = reach(board.lv, board.state, selected, want > at ? 1 : -1);
        const goal = stops.find((s) => want >= s.pos && want < s.pos + piece.len);
        if (goal) { apply(selected, goal.pos); return; }
      }
    }
    const i = pieceAt(p);
    if (i < 0) return;
    selected = i;
    const { back, ahead } = board.stops(i);
    drag = {
      i, id: event.pointerId, from: board.state.pos[i], start: board.lv.pieces[i].dir === 'h' ? p.x : p.y,
      stops: back.concat([{ pos: board.state.pos[i] }], ahead), low: back.length ? back[back.length - 1].pos : board.state.pos[i], high: ahead.length ? ahead[ahead.length - 1].pos : board.state.pos[i],
      at: board.state.pos[i], tick: board.state.pos[i], speed: 0, last: 0, bumped: false, moved: false,
    };
    Supis.sound.play('pk-pegang');
    try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* pointer sudah dilepas */ }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id || shell.state !== 'playing') return;
    const p = view.toLogical(event);
    const raw = drag.from + ((board.lv.pieces[drag.i].dir === 'h' ? p.x : p.y) - drag.start) / cell;
    if (Math.abs(raw - drag.from) > 0.12) drag.moved = true;
    const at = clamp(raw, drag.low, drag.high);
    const over = raw - at;
    drag.speed = drag.speed * 0.6 + (at - drag.at) * 0.4;
    drag.at = at;
    shown[drag.i] = at + clamp(over * 0.08, -0.05, 0.05);
    if (Math.round(at) !== drag.tick) { drag.tick = Math.round(at); Supis.sound.play('pk-petak', 0.9 + drag.tick * 0.05); }
    if (Math.abs(over) > 0.42 && !drag.bumped) { drag.bumped = true; bump(drag.i, over > 0 ? 1 : -1); }
    if (Math.abs(over) < 0.15) drag.bumped = false;
  });

  function release(cancel) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (cancel || !d.moved) return;
    const aim = d.at + clamp(d.speed * 2.2, -0.45, 0.45);
    let goal = d.stops[0];
    for (const stop of d.stops) if (Math.abs(stop.pos - aim) < Math.abs(goal.pos - aim)) goal = stop;
    if (goal.pos !== board.state.pos[d.i]) apply(d.i, goal.pos);
  }
  for (const [type, cancel] of [['pointerup', false], ['pointercancel', true]]) {
    canvas.addEventListener(type, (event) => { if (drag && event.pointerId === drag.id) release(cancel || shell.state !== 'playing'); });
  }

  const ARROWS = { ArrowLeft: ['h', -1], ArrowRight: ['h', 1], ArrowUp: ['v', -1], ArrowDown: ['v', 1] };

  shell.onKey((code, info) => {
    if (!board) return false;
    const arrow = ARROWS[code];
    if (!arrow && !['Space', 'Enter', 'KeyZ', 'KeyH', 'KeyX'].includes(code)) return false;
    if (board.done || drag) return true;
    if (code === 'KeyZ') act('undo');
    else if (info && info.repeat && !arrow) return true;
    else if (code === 'KeyH') act('hint');
    else if (code === 'KeyX') act('reset');
    else if (!arrow) {
      // Spasi: pindah ke kendaraan berikutnya yang bisa bergerak.
      for (let k = 1; k <= shown.length; k++) {
        const i = (Math.max(0, selected) + k) % shown.length;
        const { back, ahead } = board.stops(i);
        if (back.length + ahead.length) { selected = i; break; }
      }
      Supis.sound.play('pk-pegang');
    } else {
      if (selected < 0) selected = 0;
      if (board.lv.pieces[selected].dir === arrow[0]) {
        const stops = reach(board.lv, board.state, selected, arrow[1]);
        if (stops.length) apply(selected, stops[0].pos);
        else if (!(info && info.repeat)) bump(selected, arrow[1]);
      } else {
        const from = centre(selected);
        let best = -1;
        let score = Infinity;
        for (let i = 0; i < shown.length; i++) {
          if (i === selected) continue;
          const to = centre(i);
          const ahead = (arrow[0] === 'h' ? to.x - from.x : to.y - from.y) * arrow[1];
          const side = Math.abs(arrow[0] === 'h' ? to.y - from.y : to.x - from.x);
          if (ahead > 6 && ahead + side * 1.8 < score) { score = ahead + side * 1.8; best = i; }
        }
        if (best >= 0) { selected = best; Supis.sound.play('pk-pegang'); }
      }
    }
    return true;
  });

  /* ---------- Gambar ---------- */

  function drawPads(time) {
    const lv = board.lv;
    const beat = still() ? 0.6 : 0.5 + 0.5 * Math.sin(time * 4);
    if (lv.button >= 0) {
      const x = BX + (lv.button % lv.size + 0.5) * cell;
      const y = BY + (Math.floor(lv.button / lv.size) + 0.5) * cell;
      const on = Boolean(board.state.flags & 1);
      dot(ctx, x, y, cell * 0.36, 'rgba(0,0,0,0.4)');
      dot(ctx, x, y - (on ? 0 : 2), cell * 0.31, on ? '#3c4a3c' : '#c17d00');
      dot(ctx, x, y - (on ? 0 : 4), cell * 0.28, on ? '#58d97f' : '#ffc928');
      if (!on) { ctx.strokeStyle = 'rgba(255,214,74,' + (0.25 + beat * 0.6).toFixed(2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, cell * (0.36 + beat * 0.07), 0, TAU); ctx.stroke(); }
      ctx.fillStyle = on ? '#0c3a1c' : '#5e3b00';
      ctx.fillRect(x - 8, y - 6, 16, 4); ctx.fillRect(x - 8, y + 1, 16, 4);
    }
    lv.chargers.forEach((key, e) => {
      const x = BX + (key % lv.size) * cell;
      const y = BY + Math.floor(key / lv.size) * cell;
      const on = Boolean(board.state.flags & (2 << e));
      box(ctx, x + 4, y + 4, cell - 8, cell - 8, 10);
      ctx.fillStyle = on ? 'rgba(60,240,160,0.32)' : 'rgba(20,120,110,0.75)';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = on ? '#8dffcf' : 'rgba(120,255,214,' + (0.5 + beat * 0.5).toFixed(2) + ')';
      ctx.stroke();
      bolt(x + cell / 2, y + cell / 2, cell * 0.3, on ? '#d7ffef' : '#eaff7a');
    });
  }

  function bolt(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + r * 0.25, y - r);
    ctx.lineTo(x - r * 0.6, y + r * 0.12);
    ctx.lineTo(x - r * 0.05, y + r * 0.12);
    ctx.lineTo(x - r * 0.25, y + r);
    ctx.lineTo(x + r * 0.6, y - r * 0.16);
    ctx.lineTo(x + r * 0.05, y - r * 0.16);
    ctx.closePath();
    ctx.fill();
  }

  function drawGate() {
    const lv = board.lv;
    if (lv.gate < 0) return;
    const x = BX + (lv.gate % lv.size) * cell;
    const y = BY + Math.floor(lv.gate / lv.size) * cell;
    const len = (cell - 8) * (1 - gateLift * 0.86);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x + 6, y + cell * 0.42 + 6, len, cell * 0.22);
    ctx.save();
    box(ctx, x + 4, y + cell * 0.38, len, cell * 0.24, 4);
    ctx.fillStyle = gateLift > 0.5 ? '#7ee89b' : '#ffffff';
    ctx.fill();
    ctx.clip();
    if (gateLift < 0.5) { ctx.fillStyle = '#e5342b'; for (let i = -1; i < 6; i++) { ctx.beginPath(); const a = x + 4 + i * 14; ctx.moveTo(a, y + cell * 0.62); ctx.lineTo(a + 7, y + cell * 0.62); ctx.lineTo(a + 14, y + cell * 0.38); ctx.lineTo(a + 7, y + cell * 0.38); ctx.fill(); } }
    ctx.restore();
    box(ctx, x + 1, y + cell * 0.26, 11, cell * 0.48, 3);
    ctx.fillStyle = '#39415a'; ctx.fill();
    dot(ctx, x + 6.5, y + cell * 0.36, 3, gateLift > 0.5 ? '#5dff9b' : '#ff5147');
  }

  function drawDoor(time) {
    const y = BY + board.lv.pieces[0].y * cell;
    const open = doorLift;
    const x = BX + SIDE;
    if (skin().carpet && open > 0) {
      const gap = board.lv.size - board.lv.pieces[0].len - shown[0];
      skin().carpet(ctx, x + 2, y + cell / 2, W - x, cell * 0.72, still() ? 1 : clamp(1.35 - gap * 0.4, 0.15, 1));
    } else if (open > 0.5) {
      for (let i = 0; i < 2; i++) {
        const p = still() ? 0.5 : (time * 1.1 + i * 0.5) % 1;
        ctx.globalAlpha = Math.sin(p * Math.PI);
        ctx.fillStyle = '#7dffa8';
        const ax = x + 6 + p * 22;
        ctx.beginPath(); ctx.moveTo(ax, y + cell / 2 - 9); ctx.lineTo(ax + 10, y + cell / 2); ctx.lineTo(ax, y + cell / 2 + 9); ctx.lineTo(ax + 4, y + cell / 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (open < 1) {
      const h = (cell + 2) * (1 - open);
      box(ctx, x + 2, y - 1, 10, h, 3);
      ctx.fillStyle = '#ff5147'; ctx.fill();
      if (open < 0.3) { dot(ctx, x + 24, y + cell / 2, 13, 'rgba(8,10,22,0.85)'); bolt(x + 24, y + cell / 2, 9, '#eaff7a'); }
    }
    for (const s of [0, 1]) {
      const ly = s ? y + cell + 3 : y - 5;
      dot(ctx, x + 8, ly, 8, open > 0.5 ? 'rgba(110,255,160,0.3)' : 'rgba(255,90,80,0.3)');
      dot(ctx, x + 8, ly, 3.4, open > 0.5 ? '#a4ffc4' : '#ff8c84');
    }
  }

  function beam(x, y, angle, len, w, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, 'rgba(' + color + ',0.42)');
    g.addColorStop(1, 'rgba(' + color + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -w * 0.3); ctx.lineTo(len, -w * 0.72); ctx.lineTo(len, w * 0.72); ctx.lineTo(0, w * 0.3);
    ctx.fill();
    ctx.restore();
  }

  function drawVehicle(i, time) {
    const piece = board.lv.pieces[i];
    const c = centre(i);
    if (i === 0 && leaving > 0) c.x += exitShift();
    const L = piece.len * cell - 9;
    const w = piece.wide * cell - 12;
    const angle = (piece.dir === 'h' ? 0 : -Math.PI / 2) + kinds[i].turn;
    const held = drag && drag.i === i && drag.moved;
    const lift = held && !still() ? 1.04 : 1;
    const flash = alarm[i] > 0 && Math.sin(alarm[i] * 26) > 0;
    const party = leaving > 0.15 && Math.sin(leaving * 18 + i) > 0.2;
    const wide = piece.dir === 'h' ? L : w;
    const high = piece.dir === 'h' ? w : L;

    // Bayangan menjauh dari lampu tengah, sedikit lebih panjang saat diangkat
    const sx = (c.x - W / 2) * 0.025 + (held ? 3 : 1);
    const sy = 4 + (c.y - BY) * 0.012 + (held ? 4 : 0);
    ctx.fillStyle = 'rgba(0,0,0,' + (theme.night > 0.1 ? 0.42 : 0.3) + ')';
    box(ctx, c.x - wide / 2 + sx - 1, c.y - high / 2 + sy, wide + 2, high + 1, 13);
    ctx.fill();
    if (theme.wet) {
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = i === 0 ? skin().glow : PAINTS[kinds[i].tint][0];
      box(ctx, c.x - wide / 2 + 3, c.y - high / 2 + high * 0.6, wide - 6, high * 0.4 + 9, 12);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if ((i === 0 && theme.night > 0.1) || flash || party || (selected === i && theme.night > 0.1) || (i === 0 && leaving >= 0)) {
      beam(c.x + Math.cos(angle) * L * 0.47, c.y + Math.sin(angle) * L * 0.47, angle, i === 0 ? 92 : 48, w, flash ? '255,170,60' : '255,246,200');
    }
    if (plan && plan.car === i || selected === i) {
      const beat = still() ? 0.7 : 0.6 + 0.4 * Math.sin(time * 6);
      ctx.strokeStyle = plan && plan.car === i ? 'rgba(125,255,190,' + beat.toFixed(2) + ')' : 'rgba(255,255,255,0.88)';
      ctx.lineWidth = plan && plan.car === i ? 4.5 : 2.6;
      box(ctx, c.x - wide / 2 - 2.5, c.y - high / 2 - 2.5, wide + 5, high + 5, 14);
      ctx.stroke();
    }
    const art = sprite(i);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(angle);
    ctx.scale(lift, lift);
    ctx.drawImage(art, -art.width / 4, -art.height / 4, art.width / 2, art.height / 2);
    // Pantulan lampu bergeser di atap mengikuti letak kendaraan
    const slide = ((c.x + c.y * 0.7) / 90) % 1;
    ctx.beginPath();
    box(ctx, -L * 0.46, -w * 0.42, L * 0.92, w * 0.84, 9);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.17)';
    const gx = -L * 0.7 + slide * L * 1.4;
    ctx.beginPath(); ctx.moveTo(gx, -w / 2); ctx.lineTo(gx + w * 0.34, -w / 2); ctx.lineTo(gx - w * 0.1, w / 2); ctx.lineTo(gx - w * 0.44, w / 2); ctx.fill();
    ctx.restore();

    if (kinds[i].body === 'raksasa') {
      const a = still() ? 0 : time * 5;
      for (const s of [-1, 1]) {
        const px = c.x + Math.cos(angle) * L * 0.12 - Math.sin(angle) * s * w * 0.34;
        const py = c.y + Math.sin(angle) * L * 0.12 + Math.cos(angle) * s * w * 0.34;
        beam(px, py, a * s, 40, 26, '255,150,40');
        dot(ctx, px, py, 4.5, '#ffb13d');
      }
    }
    if (flash) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dot(ctx, c.x + dx * wide * 0.42, c.y + dy * high * 0.42, 5, '#ffb52e');
    if (piece.electric >= 0) {
      const full = Boolean(board.state.flags & (2 << piece.electric));
      box(ctx, c.x - 13, c.y - 8, 26, 16, 4); ctx.fillStyle = 'rgba(6,20,26,0.9)'; ctx.fill();
      ctx.strokeStyle = full ? '#7dffc4' : '#ff8a5c'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = full ? '#4dffb0' : '#ff6a3c';
      const bars = full ? 4 : still() || Math.sin(time * 5) > 0 ? 1 : 0;
      for (let k = 0; k < bars; k++) ctx.fillRect(c.x - 10 + k * 5.2, c.y - 5, 4, 10);
    }
    if (selected === i && !drag && !board.done && i >= 0) {
      const { back, ahead } = board.stops(i);
      const nudge = still() ? 0 : Math.sin(time * 5) * 2;
      for (const [list, step] of [[back, -1], [ahead, 1]]) {
        if (!list.length) continue;
        const off = (piece.len * cell) / 2 + 9 + nudge;
        const px = c.x + (piece.dir === 'h' ? off * step : 0);
        const py = c.y + (piece.dir === 'v' ? off * step : 0);
        dot(ctx, px, py, 9, 'rgba(8,12,26,0.75)');
        ctx.fillStyle = '#ffe27a';
        ctx.save(); ctx.translate(px, py); ctx.rotate(piece.dir === 'h' ? (step > 0 ? 0 : Math.PI) : step * Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(-3, -5); ctx.lineTo(5, 0); ctx.lineTo(-3, 5); ctx.fill(); ctx.restore();
      }
    }
  }

  const exitShift = () => { const p = Math.max(0, leaving - 0.12); return p * p * 620; };

  function drawCat(time) {
    if (!cat.on || leaving > 0.3 && cat.on === 0) return;
    const to = centre(cat.on);
    let x = to.x;
    let y = to.y;
    let up = 0;
    if (cat.hop < 1 && cat.from !== null) { const from = centre(cat.from); x = from.x + (to.x - from.x) * cat.hop; y = from.y + (to.y - from.y) * cat.hop; up = Math.sin(cat.hop * Math.PI) * 26; }
    const piece = board.lv.pieces[cat.on];
    if (piece.electric >= 0) { if (piece.dir === 'h') x -= cell * 0.55; else y += cell * 0.55; }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x + 2, y + 5, 9, 6, 0, 0, TAU); ctx.fill();
    ctx.save();
    ctx.translate(x, y - up);
    const wag = still() ? 0 : Math.sin(time * 2.4) * 5;
    ctx.strokeStyle = '#f39a3d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-7, 3); ctx.quadraticCurveTo(-15, 4, -14, -4 + wag); ctx.stroke();
    ctx.fillStyle = '#ffb35c'; ctx.beginPath(); ctx.ellipse(-1, 2, 9, 6.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8842a'; ctx.fillRect(-5, -3.5, 2, 9); ctx.fillRect(-1, -4, 2, 10);
    dot(ctx, 7, -1, 5.6, '#ffc27a');
    ctx.fillStyle = '#e8842a';
    ctx.beginPath(); ctx.moveTo(3, -4); ctx.lineTo(3.5, -10); ctx.lineTo(7, -6); ctx.moveTo(8, -6); ctx.lineTo(11.5, -9.500); ctx.lineTo(11.5, -3.5); ctx.fill();
    ctx.restore();
  }

  function drawPanel(time) {
    const lv = board.lv;
    write(ctx, (lv.boss ? 'BOS ' : 'Lv ') + lv.level + '  ' + lv.name, 12, 20, 17, lv.boss ? '#ffd23f' : '#ffffff', 'left', 700, 246);
    write(ctx, theme.name + ' · ' + theme.rule, 12, 42, 13, 'rgba(255,255,255,0.8)', 'left', 500, 246);
    const stars = board.stars;
    for (let i = 0; i < 3; i++) star(292 + i * 24, 18, 10, i < stars ? '#ffd23f' : 'rgba(255,255,255,0.22)');
    const next = board.moves <= board.goals[0] ? board.goals[0] : board.moves <= board.goals[1] ? board.goals[1] : 0;
    write(ctx, next ? board.moves + ' / ' + next + ' langkah' : board.moves + ' langkah', 316, 42, 13.5, '#ffffff', 'center', 600, 130);

    const tones = ['#e8edf8', '#93ffc6', '#ffb7a8'];
    write(ctx, status, W / 2, STATUS_Y + 20, 14.5, tones[statusTone], 'center', 600, W - 20);
    BUTTONS.forEach((button) => {
      const off = button.id === 'hint' ? !board.hintsLeft && !plan : !board.moves;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; box(ctx, button.x, button.y + 4, button.w, button.h, 13); ctx.fill();
      const g = ctx.createLinearGradient(0, button.y, 0, button.y + button.h);
      g.addColorStop(0, off ? '#3b4258' : button.id === 'hint' ? '#2fb583' : '#4b5b8c');
      g.addColorStop(1, off ? '#282d3e' : button.id === 'hint' ? '#13704d' : '#2a3560');
      ctx.fillStyle = g; box(ctx, button.x, button.y, button.w, button.h, 13); ctx.fill();
      ctx.strokeStyle = off ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      const ink = off ? '#a4acbf' : '#ffffff';
      const cx = button.x + button.w / 2;
      ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      if (button.id === 'hint') {
        ctx.beginPath(); ctx.arc(cx - 11, button.y + 18, 6.5, Math.PI * 0.8, Math.PI * 2.2); ctx.stroke(); ctx.fillRect(cx - 14, button.y + 24, 6, 5);
        write(ctx, String(board.hintsLeft), cx + 11, button.y + 19, 16, ink, 'center');
      } else {
        const flip = button.id === 'undo' ? 1 : -1;
        ctx.beginPath(); ctx.arc(cx, button.y + 20, 8, flip > 0 ? Math.PI * 1.1 : Math.PI * 1.9, flip > 0 ? Math.PI * 0.55 : Math.PI * 0.45, flip < 0 ? true : false); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - flip * 13, button.y + 12); ctx.lineTo(cx - flip * 8, button.y + 20); ctx.lineTo(cx - flip * 2, button.y + 13); ctx.fill();
      }
      write(ctx, button.label, cx, button.y + 44, 14, ink, 'center', 600);
    });
    if (intro > 0) {
      const p = clamp(Math.min(2.2 - intro, intro) * 3, 0, 1);
      ctx.globalAlpha = p;
      ctx.fillStyle = 'rgba(12,8,20,0.86)'; ctx.fillRect(0, 212, W, 78);
      ctx.fillStyle = '#ffc62e';
      const run = still() ? 0 : (time * 30) % 28;
      for (let i = -1; i < 16; i++) for (const y of [212, 283]) { ctx.beginPath(); const x = i * 28 + run; ctx.moveTo(x, y + 7); ctx.lineTo(x + 7, y); ctx.lineTo(x + 21, y); ctx.lineTo(x + 14, y + 7); ctx.fill(); }
      write(ctx, 'BOS PARKIRAN', W / 2, 239, 23, '#ffd23f', 'center', 800);
      write(ctx, lv.name, W / 2, 265, 16, '#ffffff', 'center', 600);
      ctx.globalAlpha = 1;
    }
  }

  function star(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath();
    ctx.fill();
  }

  function drawAir(time) {
    if (still()) return;
    const chapter = Math.ceil(board.lv.level / 10);
    if (chapter === 4) for (const f of flakes) { const y = 60 + ((f.y - 60 + time * 24 * f.s) % 370); dot(ctx, (f.x + Math.sin(time * f.s + f.y) * 12 + W) % W, y, 1.2 + f.s * 1.3, 'rgba(255,255,255,0.8)'); }
    else if (chapter === 3) for (const f of flakes) if (f.s > 0.9) dot(ctx, (f.x + time * 7 * f.s) % W, f.y + Math.sin(time + f.x) * 8, 1.7, 'rgba(255,255,190,0.6)');
    if (chapter === 5) { const x = ((time * 60) % 620) - 110; ctx.fillStyle = 'rgba(10,4,24,0.16)'; ctx.beginPath(); ctx.ellipse(x, BY + 150, 44, 7, 0.2, 0, TAU); ctx.ellipse(x, BY + 150, 9, 52, 0.45, 0, TAU); ctx.fill(); }
  }

  function render(time) {
    if (!board) return;
    ctx.save();
    if (shake > 0.2 && !still()) ctx.translate((rnd() - 0.5) * shake, (rnd() - 0.5) * shake);
    ctx.drawImage(floorCache, 0, 0, W, H);
    drawPads(time);
    if (plan) {
      const piece = board.lv.pieces[plan.car];
      const c = centre(plan.car, plan.pos);
      const wide = (piece.dir === 'h' ? piece.len : piece.wide) * cell - 8;
      const high = (piece.dir === 'h' ? piece.wide : piece.len) * cell - 8;
      box(ctx, c.x - wide / 2, c.y - high / 2, wide, high, 13);
      ctx.fillStyle = 'rgba(125,255,190,0.24)'; ctx.fill();
      ctx.setLineDash([7, 5]); ctx.lineDashOffset = still() ? 0 : -time * 20; ctx.lineWidth = 3; ctx.strokeStyle = '#8dffcf'; ctx.stroke(); ctx.setLineDash([]);
    }
    drawDoor(time);
    if (skin().fx === 'garis' && !still()) {
      const v = leaving > 0 ? 9 : Math.abs(board.state.pos[0] - shown[0]) * 4 + (drag && drag.i === 0 ? Math.abs(drag.speed) * 14 : 0);
      if (v > 0.3) { const c = centre(0); if (leaving > 0) c.x += exitShift(); ctx.fillStyle = 'rgba(120,200,255,' + clamp(v * 0.12, 0.1, 0.75).toFixed(2) + ')'; for (const s of [-0.26, 0, 0.26]) ctx.fillRect(c.x - cell - Math.min(150, v * 22), c.y + s * cell - 1.5, Math.min(150, v * 22), 3); }
    }
    for (let i = shown.length - 1; i >= 0; i--) if (!(drag && drag.i === i)) drawVehicle(i, time);
    if (drag) drawVehicle(drag.i, time);
    drawGate();
    drawCat(time);
    drawAir(time);
    for (const s of sparks) { ctx.globalAlpha = clamp(s.life * 2, 0, 1) * (s.alpha || 1); dot(ctx, s.x, s.y, s.r, s.color); }
    ctx.globalAlpha = 1;
    drawPanel(time);
    for (const f of floats) {
      ctx.globalAlpha = clamp(f.life * 2, 0, 1);
      ctx.font = '800 ' + f.size + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,10,24,0.85)'; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function update(dt) {
    if (!board) return;
    clock += dt;
    if (!board.done) board.elapsed += dt;
    intro = Math.max(0, intro - dt);
    shake = Math.max(0, shake - dt * 18);
    const flags = board.state.flags;
    gateLift += ((flags & 1) - gateLift) * Math.min(1, dt * 7);
    doorLift += (((flags & board.lv.need) === board.lv.need ? 1 : 0) - doorLift) * Math.min(1, dt * 6);
    if (doorLift > 0.995) doorLift = 1;
    if (cat.hop < 1) cat.hop = Math.min(1, cat.hop + dt * 2.6);
    for (let i = 0; i < shown.length; i++) {
      alarm[i] = Math.max(0, alarm[i] - dt);
      if (drag && drag.i === i) continue;
      const gap = board.state.pos[i] - shown[i];
      if (Math.abs(gap) < 0.004) shown[i] = board.state.pos[i];
      else {
        shown[i] += gap * Math.min(1, dt * (board.lv.hasIce ? 10 : 15));
        if (i === 0 && skin().fx === 'asap' && !still() && Math.abs(gap) > 0.1 && sparks.length < 60) puff(centre(0).x - cell * 0.95, centre(0).y);
      }
    }
    if (leaving >= 0) {
      const c = centre(0);
      if (!still() && sparks.length < 80) {
        if (skin().fx === 'asap') puff(c.x + exitShift() - cell, c.y);
        if (leaving < 0.5) burst(W - 14, c.y + (rnd() - 0.5) * cell, skin().spark.concat(['#7dffa8']), 3, 260);
      }
      const old = leaving;
      leaving += dt;
      if (old < 0.3 && leaving >= 0.3) float(board.moves <= board.lv.min ? 'SEMPURNA!' : 'KILAT!', W / 2, BY + SIDE / 2, '#ffe27a', 34);
      if (leaving >= 1.15) {
        const { stars, score, moves, lv } = board;
        shell.finish({
          result: 'win', stars, score,
          title: lv.boss ? 'Bos Parkiran Kalah!' : 'Berhasil Keluar!',
          message: moves + ' langkah, paling sedikit ' + lv.min + '. ' + (stars === 3 ? 'Rapi sekali!' : 'Bintang tiga: ' + board.goals[0] + ' langkah tanpa petunjuk.'),
        });
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      const slow = Math.max(0, 1 - s.drag * dt);
      s.vx *= slow; s.vy *= slow;
      if (s.grow) s.r += s.grow * dt;
    }
    for (let i = floats.length - 1; i >= 0; i--) { floats[i].life -= dt; floats[i].y -= 24 * dt; if (floats[i].life <= 0) floats.splice(i, 1); }
    if (leaving < 0) hud();
  }

  function puff(x, y) {
    sparks.push({ x, y: y + (rnd() - 0.5) * 14, vx: -30 - rnd() * 30, vy: (rnd() - 0.5) * 22, r: 3 + rnd() * 2, grow: 10, life: 0.55, color: '#dfe5ee', alpha: 0.4, drag: 1 });
  }

  shell.loop(update, render);

  /* ---------- AI ---------- */
  const BRAINS = { easy: { wait: 2.5, spread: 1.2, smart: 0.5 }, medium: { wait: 1.15, spread: 0.5, smart: 0.82 }, hard: { wait: 0.55, spread: 0.25, smart: 0.97 } };
  let brain = { board: null, wait: 0 };
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!board || board.done) return;
      const mind = BRAINS[ai.level] || BRAINS.medium;
      if (brain.board !== board) brain = { board, wait: mind.wait + 0.6 };
      brain.wait -= dt;
      if (brain.wait > 0) return;
      brain.wait = mind.wait + ai.rand() * mind.spread;
      if (ai.rand() < mind.smart) {
        const best = board.next();
        if (best) { apply(best.car, best.pos); return; }
      }
      const picks = [];
      for (let i = 0; i < shown.length; i++) { const { back, ahead } = board.stops(i); for (const stop of back.concat(ahead)) picks.push([i, stop.pos]); }
      if (picks.length) { const pick = picks[Math.floor(ai.rand() * picks.length)]; apply(pick[0], pick[1]); }
    });
  }

  shell.ready();
})();
