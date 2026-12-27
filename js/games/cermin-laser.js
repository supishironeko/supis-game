/* Cermin Laser - Putar dan geser cermin sampai semua kristal menyala. 50 ruang, 5 babak, 5 bos. */
(function () {
  'use strict';

  /* ---------- Aturan cahaya ----------
     Petak bernomor y * COLS + x. Arah: 0 kanan, 1 bawah, 2 kiri, 3 atas. Warna: bit 1 merah, 2 hijau, 4 biru, 7 putih.
     Tiap petak dan arah mengingat warna yang sudah lewat, jadi satu sinar tidak pernah dihitung dua kali
     dan sinar yang berputar pasti berhenti. */
  const COLS = 6;
  const ROWS = 7;
  const CELLS = COLS * ROWS;
  const DX = [1, 0, -1, 0];
  const DY = [0, 1, 0, -1];
  const PHASE = 3; // detik antara dua letak dinding bergerak

  const EMPTY = 0;
  const WALL = 1;
  const SOURCE = 2;
  const CRYSTAL = 3;
  const FILTER = 4;
  const PORTAL = 5;
  const MIRROR = 6;

  /* raw: L sumber [x, y, arah, warna], K kristal [x, y, warna, sisi], F saringan [x, y, warna], P portal [x1, y1, x2, y2],
     W dinding [x, y], G dinding bergerak [x1, y1, x2, y2],
     M cermin [jenis, putaran awal, putaran jawaban, boleh diputar, letak awal, letak jawaban, x, y, x, y, ...]
       jenis 1 satu sisi (4 putaran), 2 dua sisi (2 putaran), 3 pemecah sinar (2 putaran). Lebih dari satu petak berarti rel. */
  function parseRoom(raw, index) {
    const at = (x, y) => y * COLS + x;
    const kind = new Uint8Array(CELLS);
    const info = new Array(CELLS).fill(null);
    const put = (cell, type, data) => { kind[cell] = type; info[cell] = data; };
    const sources = raw.L.map((s) => ({ cell: at(s[0], s[1]), dir: s[2], color: s[3] }));
    sources.forEach((s) => put(s.cell, SOURCE, s));
    const crystals = raw.K.map((k) => ({ cell: at(k[0], k[1]), color: k[2], sides: k[3] || 1 }));
    crystals.forEach((k) => put(k.cell, CRYSTAL, k));
    const filters = (raw.F || []).map((f) => ({ cell: at(f[0], f[1]), color: f[2] }));
    filters.forEach((f) => put(f.cell, FILTER, f));
    const portals = [];
    (raw.P || []).forEach((p, pair) => {
      const a = { cell: at(p[0], p[1]), to: at(p[2], p[3]), pair };
      const b = { cell: a.to, to: a.cell, pair };
      put(a.cell, PORTAL, a);
      put(b.cell, PORTAL, b);
      portals.push(a, b);
    });
    const walls = (raw.W || []).map((w) => at(w[0], w[1]));
    walls.forEach((cell) => put(cell, WALL, null));
    const movers = (raw.G || []).map((g) => [at(g[0], g[1]), at(g[2], g[3])]);
    const mirrors = raw.M.map((m) => {
      const rail = [];
      for (let i = 6; i < m.length; i += 2) rail.push(at(m[i], m[i + 1]));
      return { type: m[0], turns: m[0] === 1 ? 4 : 2, spin: Boolean(m[3]), rail };
    });
    return {
      level: index + 1, kind, info, sources, crystals, filters, portals, walls, movers, mirrors, min: raw.m || 0,
      start: raw.M.map((m) => ({ turn: m[1], spot: m[4] })),
      answer: raw.M.map((m) => ({ turn: m[2], spot: m[5] })),
      colored: raw.K.some((k) => k[2] !== 7),
    };
  }

  /** Arah pantul, atau -1 bila sinar mengenai punggung cermin satu sisi. */
  function bounce(type, turn, dir) {
    if (type === 1) {
      const slash = turn === 1 || turn === 3; // 0 menghadap kanan atas, 1 kanan bawah, 2 kiri bawah, 3 kiri atas
      const front = turn === 0 ? dir === 2 || dir === 1 : turn === 1 ? dir === 2 || dir === 3 : turn === 2 ? dir === 0 || dir === 3 : dir === 0 || dir === 1;
      return front ? (slash ? 3 - dir : dir ^ 1) : -1;
    }
    return turn === 0 ? 3 - dir : dir ^ 1;
  }

  /** Hitung semua sinar. enter[petak * 4 + arah]: warna yang masuk, leave: warna yang keluar, order: jauhnya dari sumber. */
  function trace(room, state, phase) {
    const enter = new Uint8Array(CELLS * 4);
    const leave = new Uint8Array(CELLS * 4);
    const order = new Int16Array(CELLS * 4).fill(-1);
    const away = new Int16Array(CELLS * 4); // urutan sinar keluar, untuk animasi merambat
    const seat = new Int8Array(CELLS);
    for (let i = 0; i < state.length; i++) seat[room.mirrors[i].rail[state[i].spot]] = i + 1;
    const shut = new Uint8Array(CELLS);
    for (let i = 0; i < room.movers.length; i++) shut[room.movers[i][phase & 1]] = 1;
    const queue = [];
    const send = (cell, dir, color, far) => {
      const slot = cell * 4 + dir;
      const fresh = color & ~leave[slot];
      if (!fresh) return;
      if (!leave[slot]) away[slot] = far;
      leave[slot] |= fresh;
      const x = (cell % COLS) + DX[dir];
      const y = Math.floor(cell / COLS) + DY[dir];
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
      queue.push(y * COLS + x, dir, fresh, far + 1);
    };
    room.sources.forEach((s) => send(s.cell, s.dir, s.color, 0));
    for (let at = 0; at < queue.length; at += 4) {
      const cell = queue[at];
      const dir = queue[at + 1];
      const slot = cell * 4 + dir;
      const color = queue[at + 2] & ~enter[slot];
      const far = queue[at + 3];
      if (!color || shut[cell]) { if (shut[cell]) enter[slot] |= color; continue; }
      enter[slot] |= color;
      if (order[slot] < 0) order[slot] = far;
      const type = seat[cell] ? MIRROR : room.kind[cell];
      if (type === EMPTY || type === CRYSTAL) send(cell, dir, color, far);
      else if (type === FILTER) send(cell, dir, color & room.info[cell].color, far);
      else if (type === PORTAL) send(room.info[cell].to, dir, color, far);
      else if (type === MIRROR) {
        const i = seat[cell] - 1;
        const next = bounce(room.mirrors[i].type, state[i].turn, dir);
        if (next >= 0) send(cell, next, color, far);
        if (room.mirrors[i].type === 3) send(cell, dir, color, far);
      }
    }
    let lit = 0;
    const glow = room.crystals.map((k) => {
      let color = 0;
      let sides = 0;
      for (let d = 0; d < 4; d++) if (enter[k.cell * 4 + d]) { color |= enter[k.cell * 4 + d]; sides++; }
      const on = color === k.color && sides >= k.sides;
      if (on) lit++;
      return { color, sides, on };
    });
    return { enter, leave, order, away, glow, lit, seat };
  }

  const phasesOf = (room) => (room.movers.length ? 2 : 1);
  const solved = (room, state) => { for (let p = 0; p < phasesOf(room); p++) if (trace(room, state, p).lit === room.crystals.length) return true; return false; };

  /** Aksi paling sedikit dari satu susunan cermin ke susunan lain. */
  function cost(room, from, to) {
    let total = 0;
    for (let i = 0; i < room.mirrors.length; i++) {
      total += (to[i].turn - from[i].turn + 4) % room.mirrors[i].turns;
      if (to[i].spot !== from[i].spot) total++;
    }
    return total;
  }

  /** Periksa semua susunan cermin. Hasil: { min, count, wins } atau null bila lewat batas. */
  function solve(room, limit) {
    const sizes = room.mirrors.map((m) => (m.spin ? m.turns : 1) * m.rail.length);
    const total = sizes.reduce((a, b) => a * b, 1);
    if (total > limit) return null;
    const state = room.start.map((s) => ({ turn: s.turn, spot: s.spot }));
    let min = Infinity;
    const wins = [];
    for (let n = 0; n < total; n++) {
      let rest = n;
      for (let i = 0; i < sizes.length; i++) {
        const code = rest % sizes[i];
        rest = Math.floor(rest / sizes[i]);
        const m = room.mirrors[i];
        state[i].spot = code % m.rail.length;
        state[i].turn = m.spin ? Math.floor(code / m.rail.length) : room.start[i].turn;
      }
      if (solved(room, state)) {
        wins.push(state.map((s) => ({ turn: s.turn, spot: s.spot })));
        min = Math.min(min, cost(room, room.start, state));
      }
    }
    return { min, count: total, wins };
  }

  /* ---------- 50 ruang ----------
     Arti huruf ada di parseRoom. m = aksi paling sedikit. Semuanya dibuktikan tests/cermin-laser.js. */
  const RAW = [
    ['Pantulan Pertama', {L: [[5, 0, 2, 7]], K: [[0, 5, 7]], M: [[1, 0, 1, 1, 0, 0, 0, 0]], W: [[3, 2], [1, 2]], m: 1}],
    ['Dua Belokan', {L: [[0, 0, 1, 7]], K: [[5, 1, 7]], M: [[1, 2, 0, 1, 0, 0, 0, 6], [1, 3, 3, 1, 0, 0, 5, 6]], W: [[3, 5], [3, 3]], m: 2}],
    ['Kembar Kuarsa', {L: [[5, 6, 3, 7]], K: [[0, 6, 7], [0, 3, 7]], M: [[1, 0, 2, 1, 0, 0, 5, 0], [1, 0, 1, 1, 0, 0, 0, 0]], W: [[3, 5], [3, 3]], m: 3}],
    ['Sudut Buta', {L: [[5, 0, 2, 7]], K: [[5, 1, 7], [5, 3, 7]], M: [[1, 2, 1, 1, 0, 0, 0, 0], [1, 3, 0, 1, 0, 0, 0, 6], [1, 2, 3, 1, 0, 0, 5, 6]], W: [[4, 4], [3, 5]], m: 5}],
    ['Lorong Ungu', {L: [[5, 0, 2, 7]], K: [[5, 1, 7], [5, 3, 7]], M: [[1, 2, 1, 1, 0, 0, 0, 0], [1, 2, 0, 1, 0, 0, 0, 6], [2, 0, 0, 1, 0, 0, 5, 6]], W: [[3, 2], [4, 5]], m: 5}],
    ['Dua Muka', {L: [[5, 6, 3, 7]], K: [[3, 0, 7], [3, 2, 7]], M: [[1, 0, 2, 1, 0, 0, 5, 0], [1, 3, 1, 1, 0, 0, 0, 0], [2, 1, 1, 1, 0, 0, 0, 6], [2, 1, 0, 1, 0, 0, 3, 6]], W: [[4, 5]], m: 5}],
    ['Gema Cahaya', {L: [[5, 6, 2, 7]], K: [[1, 0, 7], [1, 3, 7]], M: [[2, 0, 1, 1, 0, 0, 0, 6], [2, 1, 0, 1, 0, 0, 0, 0], [1, 3, 2, 1, 0, 0, 5, 0], [1, 3, 3, 1, 0, 0, 5, 5], [2, 0, 1, 1, 0, 0, 1, 5]], W: [[3, 3], [2, 1], [2, 4]], m: 6}],
    ['Tiga Lentera', {L: [[5, 0, 1, 7]], K: [[0, 5, 7], [3, 5, 7], [4, 4, 7]], M: [[2, 0, 0, 1, 0, 0, 5, 6], [1, 2, 0, 1, 0, 0, 0, 6], [1, 2, 1, 1, 0, 0, 0, 1], [1, 1, 2, 1, 0, 0, 4, 1], [2, 1, 0, 1, 0, 0, 4, 5]], W: [[1, 2], [1, 0], [3, 3]], m: 7}],
    ['Anak Tangga', {L: [[0, 0, 1, 7]], K: [[5, 6, 7], [5, 4, 7], [5, 2, 7]], M: [[1, 1, 0, 1, 0, 0, 0, 6], [2, 0, 0, 1, 0, 0, 4, 6], [2, 0, 1, 1, 0, 0, 4, 2], [1, 3, 0, 1, 0, 0, 1, 2], [2, 1, 0, 1, 0, 0, 1, 0], [1, 0, 2, 1, 0, 0, 5, 0]], W: [[3, 4], [2, 3]], m: 8}],
    ['Raja Kuarsa', {L: [[1, 0, 1, 7]], K: [[1, 1, 7, 2], [5, 1, 7]], M: [[1, 3, 0, 1, 0, 0, 1, 6], [1, 0, 3, 1, 0, 0, 5, 6], [2, 0, 1, 1, 0, 0, 5, 0], [2, 1, 0, 1, 0, 0, 2, 0], [1, 0, 3, 1, 0, 0, 2, 4], [2, 1, 1, 1, 0, 0, 0, 4], [2, 0, 0, 1, 0, 0, 0, 1]], W: [[4, 5], [3, 5]], m: 9}],
    ['Sinar Terbelah', {L: [[0, 6, 3, 7]], K: [[5, 6, 7], [3, 6, 7]], M: [[1, 3, 1, 1, 0, 0, 0, 0], [3, 1, 1, 1, 0, 0, 3, 0], [2, 0, 1, 1, 0, 0, 5, 0]], W: [[2, 1], [1, 6]], m: 3}],
    ['Cabang Dua', {L: [[0, 6, 3, 7]], K: [[2, 1, 7], [2, 0, 7]], M: [[1, 2, 1, 1, 0, 0, 0, 0], [2, 1, 1, 1, 0, 0, 5, 0], [2, 1, 0, 1, 0, 0, 5, 6], [3, 1, 1, 1, 0, 0, 2, 6]], W: [[1, 3], [4, 5], [1, 2], [3, 5]], m: 4}],
    ['Meja Uji', {L: [[5, 0, 1, 7]], K: [[4, 5, 7], [4, 3, 7], [4, 0, 7]], M: [[3, 1, 0, 1, 0, 0, 5, 6], [2, 0, 1, 1, 0, 0, 0, 6], [3, 0, 0, 1, 0, 0, 0, 1], [1, 3, 2, 1, 0, 0, 4, 1], [2, 0, 0, 1, 0, 0, 0, 0]], W: [[1, 4], [2, 5], [3, 2], [2, 3]], m: 5}],
    ['Tabung Dingin', {L: [[5, 6, 3, 7]], K: [[4, 0, 7], [4, 6, 7]], M: [[2, 1, 1, 1, 0, 0, 5, 1], [1, 0, 1, 1, 0, 0, 0, 1], [3, 0, 1, 1, 0, 0, 0, 4], [2, 0, 1, 1, 0, 0, 0, 6], [1, 0, 3, 1, 0, 0, 4, 4]], W: [[2, 3], [4, 5], [1, 0], [3, 3]], m: 6}],
    ['Rel Pertama', {L: [[5, 6, 2, 7]], K: [[0, 3, 7], [1, 3, 7]], M: [[1, 3, 0, 1, 0, 0, 0, 6], [2, 1, 0, 1, 0, 0, 0, 0], [2, 0, 1, 1, 1, 0, 5, 0, 5, 1, 5, 2], [3, 1, 0, 1, 0, 0, 5, 3]], W: [[2, 4], [1, 2]], m: 5}],
    ['Geser Sedikit', {L: [[0, 6, 0, 7]], K: [[4, 0, 7], [4, 2, 7], [4, 4, 7]], M: [[1, 0, 3, 1, 0, 0, 5, 6], [2, 1, 1, 1, 0, 0, 5, 0], [3, 1, 0, 1, 1, 0, 0, 0, 1, 0, 2, 0], [3, 0, 1, 1, 0, 0, 0, 5], [2, 0, 0, 1, 0, 0, 4, 5]], W: [[3, 4], [1, 3], [3, 2]], m: 6}],
    ['Dua Arah', {L: [[0, 5, 0, 7]], K: [[4, 0, 7], [4, 2, 7], [3, 4, 7]], M: [[2, 1, 0, 1, 0, 0, 5, 5], [2, 0, 1, 1, 0, 0, 5, 0], [1, 2, 1, 1, 0, 0, 0, 0], [3, 1, 1, 1, 1, 2, 0, 2, 0, 3, 0, 4], [1, 2, 3, 1, 0, 0, 4, 4]], W: [[1, 1], [3, 3], [3, 1]], m: 7}],
    ['Dua Rel', {L: [[0, 0, 1, 7]], K: [[4, 0, 7], [4, 2, 7], [5, 5, 7]], M: [[1, 1, 0, 1, 0, 0, 0, 6], [2, 1, 0, 1, 0, 0, 5, 6], [2, 1, 1, 0, 1, 0, 5, 0, 5, 1, 5, 2], [2, 1, 0, 1, 0, 0, 2, 0], [3, 1, 1, 0, 1, 1, 2, 4, 2, 5, 2, 6], [3, 1, 0, 1, 0, 0, 4, 5]], W: [[1, 0], [3, 2], [1, 1], [3, 1]], m: 7}],
    ['Percobaan Larut', {L: [[0, 0, 0, 7]], K: [[1, 5, 7], [3, 5, 7], [4, 3, 7]], M: [[2, 1, 1, 1, 0, 0, 5, 0], [1, 0, 3, 1, 0, 0, 5, 6], [3, 1, 1, 0, 1, 0, 0, 6, 1, 6, 2, 6], [1, 2, 1, 1, 0, 0, 0, 1], [3, 1, 1, 1, 0, 0, 4, 1], [2, 0, 0, 0, 0, 1, 4, 4, 4, 5, 4, 6]], W: [[3, 4], [1, 3], [2, 4]], m: 8}],
    ['Raja Prisma', {L: [[5, 4, 2, 7]], K: [[3, 4, 7, 2], [4, 0, 7], [4, 1, 7]], M: [[2, 1, 1, 0, 0, 2, 0, 4, 1, 4, 2, 4], [2, 0, 1, 1, 0, 0, 2, 0], [1, 3, 1, 1, 0, 0, 0, 0], [3, 0, 1, 1, 0, 0, 0, 5], [3, 0, 0, 0, 2, 1, 2, 5, 3, 5, 4, 5], [2, 0, 1, 1, 0, 0, 0, 6], [1, 1, 3, 1, 0, 0, 4, 6]], W: [[5, 6], [5, 2]], m: 9}],
    ['Jendela Merah', {L: [[0, 0, 1, 7]], K: [[5, 0, 2], [4, 1, 2]], M: [[1, 1, 0, 1, 0, 0, 0, 6], [3, 1, 0, 1, 0, 0, 4, 6], [2, 0, 0, 1, 0, 0, 5, 6]], F: [[0, 4, 2]], W: [[3, 0], [2, 3]], m: 4}],
    ['Kaca Patri', {L: [[0, 6, 3, 7]], K: [[1, 0, 6], [1, 2, 2]], M: [[2, 1, 0, 1, 0, 0, 0, 0], [1, 3, 2, 1, 0, 0, 5, 0], [2, 1, 0, 1, 0, 0, 5, 6], [3, 1, 1, 1, 0, 0, 1, 6]], F: [[0, 4, 6], [3, 6, 2]], W: [[2, 3], [4, 1], [4, 2]], m: 5}],
    ['Tiga Kaca', {L: [[0, 6, 3, 7]], K: [[2, 0, 3], [2, 2, 1]], M: [[1, 2, 1, 1, 0, 0, 0, 0], [2, 0, 1, 1, 0, 0, 5, 0], [2, 0, 0, 1, 0, 0, 5, 6], [3, 0, 1, 1, 3, 1, 1, 6, 2, 6, 3, 6, 4, 6]], F: [[0, 1, 3], [5, 5, 1]], W: [[3, 3], [1, 1], [4, 3]], m: 6}],
    ['Mawar Biru', {L: [[0, 0, 1, 7]], K: [[1, 6, 4], [3, 6, 4], [1, 4, 4]], M: [[1, 1, 0, 1, 0, 0, 0, 5], [2, 1, 0, 1, 0, 0, 5, 5], [2, 0, 1, 1, 0, 0, 5, 0], [3, 1, 0, 1, 1, 1, 2, 0, 3, 0, 4, 0], [3, 0, 0, 1, 0, 0, 1, 0]], F: [[3, 4, 4], [1, 2, 4]], W: [[2, 4], [0, 6], [4, 2]], m: 6}],
    ['Altar Warna', {L: [[5, 6, 3, 7]], K: [[4, 0, 1], [4, 3, 1], [3, 2, 4]], M: [[1, 0, 2, 1, 0, 0, 5, 1], [1, 3, 1, 1, 1, 1, 0, 0, 0, 1, 0, 2, 0, 3], [2, 0, 1, 1, 0, 0, 0, 6], [3, 1, 0, 1, 0, 0, 3, 6], [2, 1, 0, 1, 0, 0, 4, 6]], F: [[3, 4, 4], [4, 4, 1]], W: [[2, 4], [1, 0]], m: 7}],
    ['Dua Laser', {L: [[5, 0, 1, 1], [4, 6, 3, 4]], K: [[4, 5, 5], [3, 6, 4]], M: [[3, 1, 1, 1, 0, 0, 4, 0], [1, 2, 1, 1, 0, 0, 0, 0], [2, 0, 1, 1, 0, 0, 0, 6], [2, 1, 0, 1, 0, 0, 5, 5]], W: [[2, 3], [3, 3]], m: 5}],
    ['Campur Cat', {L: [[4, 0, 1, 1], [0, 0, 1, 6]], K: [[3, 3, 6], [3, 0, 4], [5, 0, 1]], M: [[3, 0, 1, 1, 0, 2, 0, 4, 0, 5, 0, 6], [2, 0, 1, 1, 0, 0, 4, 6], [2, 0, 0, 1, 0, 0, 3, 6], [1, 0, 3, 1, 0, 0, 5, 6]], F: [[3, 2, 4]], W: [[1, 0], [1, 2], [2, 2]], m: 6}],
    ['Koor Cahaya', {L: [[4, 0, 1, 7], [0, 6, 0, 1]], K: [[3, 3, 5], [5, 3, 5], [1, 3, 4]], M: [[3, 1, 0, 1, 0, 0, 3, 6], [2, 1, 0, 1, 1, 2, 4, 3, 4, 4, 4, 5, 4, 6], [2, 1, 1, 1, 0, 0, 0, 5], [1, 2, 1, 1, 0, 0, 0, 3], [1, 2, 3, 1, 0, 0, 5, 6]], F: [[4, 2, 4]], W: [[1, 0], [0, 1], [1, 4]], m: 7}],
    ['Menara Lonceng', {L: [[3, 6, 3, 7], [0, 6, 0, 1]], K: [[1, 6, 5], [4, 6, 1], [0, 4, 7]], M: [[3, 1, 0, 1, 0, 0, 2, 6], [1, 0, 2, 1, 0, 0, 3, 0], [3, 1, 0, 1, 0, 0, 1, 0], [1, 2, 1, 1, 0, 0, 2, 1], [2, 1, 1, 1, 0, 0, 4, 1], [2, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2]], F: [[1, 5, 5], [0, 5, 4]], W: [[5, 3], [5, 2]], m: 8}],
    ['Raja Katedral', {L: [[5, 0, 1, 7], [1, 6, 3, 4]], K: [[1, 5, 4, 2], [0, 0, 6], [0, 1, 4]], M: [[2, 0, 0, 1, 0, 0, 1, 1], [1, 1, 3, 1, 0, 0, 5, 6], [2, 1, 1, 0, 1, 2, 2, 4, 2, 5, 2, 6], [1, 3, 2, 1, 0, 0, 4, 1], [2, 1, 0, 1, 0, 0, 4, 5], [3, 0, 1, 1, 0, 0, 2, 0], [3, 0, 1, 1, 0, 0, 0, 5]], F: [[5, 5, 2]], W: [[0, 6], [3, 3]], m: 9}],
    ['Lubang Cahaya', {L: [[5, 1, 2, 7]], K: [[0, 2, 7], [2, 2, 7]], M: [[1, 2, 1, 1, 0, 0, 0, 1], [2, 1, 0, 1, 0, 0, 5, 6]], P: [[0, 6, 5, 2]], W: [[2, 5], [3, 0], [4, 5]], m: 4}],
    ['Dok Barat', {L: [[0, 5, 0, 7]], K: [[0, 0, 7], [1, 6, 7]], M: [[3, 1, 1, 1, 0, 0, 4, 0], [2, 1, 0, 1, 0, 0, 4, 4], [2, 0, 1, 1, 0, 0, 0, 4], [1, 3, 2, 1, 0, 0, 5, 0]], P: [[5, 5, 1, 0]], W: [[3, 3], [0, 6], [3, 1]], m: 5}],
    ['Putar Orbit', {L: [[0, 0, 1, 7]], K: [[0, 6, 7], [3, 6, 7]], M: [[1, 2, 3, 1, 0, 0, 3, 4], [1, 1, 0, 1, 0, 0, 1, 4], [3, 0, 0, 1, 2, 0, 1, 0, 1, 1, 1, 2], [2, 0, 1, 1, 0, 0, 5, 0], [2, 0, 0, 1, 0, 0, 5, 6]], P: [[0, 5, 3, 1]], W: [[2, 3], [2, 5]], m: 6}],
    ['Kabin Merah', {L: [[5, 5, 2, 7]], K: [[1, 1, 2], [1, 3, 2]], M: [[1, 3, 1, 1, 0, 0, 0, 0], [1, 1, 0, 1, 0, 0, 0, 6], [2, 1, 0, 1, 0, 0, 4, 6], [3, 0, 0, 1, 0, 0, 4, 3], [2, 1, 0, 1, 0, 0, 5, 3]], F: [[1, 0, 2]], P: [[1, 5, 5, 0]], W: [[3, 4], [2, 3]], m: 7}],
    ['Empat Gerbang', {L: [[0, 0, 1, 7]], K: [[1, 6, 5], [5, 3, 5], [1, 0, 5]], M: [[1, 3, 0, 1, 1, 2, 2, 4, 2, 5, 2, 6], [3, 0, 0, 1, 0, 0, 4, 6], [1, 2, 1, 1, 0, 0, 4, 0], [2, 1, 0, 1, 0, 0, 5, 6], [2, 0, 1, 1, 0, 0, 5, 0]], F: [[0, 4, 5]], P: [[0, 6, 2, 1], [5, 4, 1, 5]], W: [[3, 0], [3, 2]], m: 7}],
    ['Dua Matahari', {L: [[2, 0, 1, 1], [5, 4, 2, 6]], K: [[4, 0, 5], [0, 6, 4], [0, 4, 4]], M: [[2, 0, 1, 1, 2, 1, 3, 3, 3, 4, 3, 5], [1, 1, 0, 1, 0, 0, 2, 6], [2, 1, 0, 1, 0, 0, 3, 0], [2, 0, 1, 1, 0, 0, 5, 0], [3, 1, 0, 1, 0, 0, 4, 6]], F: [[3, 2, 4]], P: [[5, 3, 0, 0]], W: [[1, 6], [1, 0]], m: 8}],
    ['Sabuk Bintang', {L: [[0, 6, 0, 7], [5, 4, 2, 2]], K: [[1, 3, 3], [5, 1, 1], [3, 1, 1]], M: [[2, 0, 1, 1, 0, 0, 1, 4, 1, 5, 1, 6], [3, 0, 1, 1, 0, 0, 5, 0], [1, 0, 3, 1, 0, 0, 5, 3], [1, 3, 1, 1, 0, 0, 0, 3], [2, 0, 1, 1, 0, 0, 0, 5]], F: [[3, 0, 1]], P: [[1, 1, 5, 5], [4, 6, 0, 0]], W: [[3, 2], [2, 2]], m: 8}],
    ['Modul Gelap', {L: [[5, 0, 2, 7]], K: [[1, 4, 1], [3, 3, 1], [4, 4, 1]], M: [[2, 0, 0, 0, 2, 0, 0, 0, 0, 1, 0, 2], [2, 0, 1, 1, 0, 0, 0, 6], [3, 1, 0, 1, 0, 0, 5, 6], [2, 1, 0, 1, 0, 0, 2, 1], [1, 0, 2, 1, 0, 0, 4, 1], [1, 0, 3, 1, 0, 0, 3, 4]], F: [[0, 4, 3], [5, 4, 1]], P: [[5, 1, 2, 5], [4, 5, 3, 2]], W: [[1, 2]], m: 9}],
    ['Sinyal Jauh', {L: [[0, 6, 3, 1], [2, 6, 3, 6]], K: [[1, 4, 3], [4, 0, 7], [4, 2, 1]], M: [[3, 1, 0, 1, 0, 0, 2, 0], [2, 0, 1, 1, 0, 0, 5, 0], [2, 0, 0, 1, 0, 0, 1, 2], [1, 0, 2, 1, 0, 0, 5, 5], [2, 1, 0, 1, 0, 0, 5, 6], [3, 0, 0, 0, 1, 2, 5, 2, 5, 3, 5, 4], [1, 1, 0, 1, 0, 0, 3, 6]], F: [[3, 4, 3]], P: [[0, 2, 1, 6], [3, 2, 4, 5]], W: [[1, 1]], m: 9}],
    ['Raja Orbit', {L: [[5, 0, 1, 1], [5, 4, 2, 6]], K: [[3, 3, 1, 2], [1, 2, 1], [1, 5, 1]], M: [[3, 1, 0, 1, 0, 0, 5, 3], [1, 1, 0, 1, 0, 0, 0, 3], [2, 1, 0, 1, 0, 0, 0, 0], [2, 1, 1, 0, 3, 2, 1, 0, 2, 0, 3, 0, 4, 0], [1, 1, 0, 1, 0, 0, 3, 5], [1, 1, 2, 1, 0, 0, 5, 5], [3, 0, 0, 1, 0, 0, 5, 6]], F: [[0, 4, 5]], P: [[0, 6, 2, 5], [0, 5, 2, 2]], m: 10}],
    ['Dinding Hidup', {L: [[5, 6, 3, 7]], K: [[4, 0, 7], [4, 2, 7]], M: [[1, 3, 2, 1, 0, 0, 5, 0], [2, 0, 0, 1, 0, 0, 0, 0], [2, 0, 1, 1, 0, 0, 0, 6], [3, 1, 0, 1, 0, 0, 4, 6]], W: [[1, 5], [2, 1]], G: [[3, 3, 5, 3]], m: 5}],
    ['Napas Api', {L: [[5, 0, 1, 7]], K: [[3, 6, 7], [3, 4, 7]], M: [[1, 2, 3, 1, 0, 0, 5, 6], [3, 1, 1, 1, 0, 2, 1, 4, 1, 5, 1, 6], [2, 0, 0, 1, 0, 0, 0, 6], [1, 2, 1, 1, 0, 0, 1, 0], [2, 0, 1, 1, 0, 0, 3, 0]], W: [[2, 4], [4, 2]], G: [[2, 2, 0, 2]], m: 6}],
    ['Denyut Inti', {L: [[5, 0, 2, 7]], K: [[5, 1, 7], [5, 6, 2], [4, 6, 2]], M: [[3, 1, 0, 1, 1, 1, 2, 0, 3, 0, 4, 0], [2, 1, 0, 1, 0, 0, 0, 0], [2, 1, 0, 1, 0, 0, 3, 5], [1, 3, 0, 1, 0, 0, 0, 6], [1, 1, 0, 1, 0, 0, 1, 5]], F: [[1, 0, 2]], P: [[1, 1, 5, 5]], W: [[2, 1], [4, 1]], G: [[2, 3, 0, 3]], m: 7}],
    ['Lidah Matahari', {L: [[0, 3, 0, 7]], K: [[0, 6, 4], [0, 0, 4], [1, 6, 4]], M: [[1, 1, 2, 1, 0, 0, 4, 3], [1, 1, 0, 1, 0, 0, 1, 4], [2, 1, 0, 1, 1, 2, 5, 2, 5, 3, 5, 4, 5, 5, 5, 6], [3, 0, 1, 1, 0, 0, 5, 1], [2, 0, 1, 1, 0, 0, 5, 0]], F: [[4, 5, 4]], P: [[4, 6, 1, 1]], W: [[1, 5], [0, 4], [0, 5], [2, 5]], G: [[2, 2, 2, 3]], m: 8}],
    ['Dua Gerendel', {L: [[2, 0, 1, 1], [3, 0, 1, 6]], K: [[3, 5, 6], [1, 6, 1], [1, 4, 1]], M: [[1, 0, 3, 1, 1, 2, 2, 4, 2, 5, 2, 6], [1, 1, 0, 1, 0, 0, 0, 6], [3, 0, 0, 1, 0, 0, 0, 2], [2, 0, 0, 1, 0, 0, 0, 0], [2, 0, 1, 1, 0, 0, 1, 0]], F: [[4, 6, 2]], P: [[3, 6, 4, 3]], W: [[5, 1], [4, 0]], G: [[5, 0, 5, 2], [4, 1, 3, 1]], m: 8}],
    ['Badai Surya', {L: [[5, 0, 2, 7], [0, 6, 0, 4]], K: [[5, 5, 6], [5, 3, 4], [2, 3, 4]], M: [[1, 0, 3, 1, 0, 0, 4, 6], [1, 3, 1, 1, 0, 0, 0, 0], [3, 1, 1, 0, 1, 2, 3, 1, 4, 1, 5, 1], [2, 0, 1, 1, 0, 0, 0, 5], [2, 1, 0, 1, 0, 0, 1, 1], [2, 0, 1, 1, 0, 0, 1, 3]], F: [[0, 3, 2]], P: [[4, 2, 5, 6]], G: [[2, 2, 2, 0], [3, 4, 4, 4]], m: 9}],
    ['Cincin Plasma', {L: [[5, 6, 2, 1], [2, 0, 1, 6]], K: [[2, 3, 7], [5, 0, 1], [4, 1, 6]], M: [[2, 1, 0, 1, 0, 0, 5, 5], [1, 2, 0, 1, 0, 0, 1, 5], [2, 1, 1, 1, 0, 0, 0, 6], [2, 1, 0, 1, 0, 0, 1, 2], [3, 0, 0, 0, 1, 0, 4, 2, 4, 3, 4, 4], [3, 1, 0, 1, 0, 0, 0, 3], [1, 0, 3, 1, 0, 0, 5, 3]], F: [[4, 0, 3]], P: [[2, 4, 5, 4]], G: [[3, 1, 3, 2], [1, 1, 1, 3]], m: 9}],
    ['Titik Didih', {L: [[0, 0, 1, 1], [2, 6, 3, 6]], K: [[5, 3, 3], [0, 2, 3], [5, 0, 1]], M: [[3, 1, 1, 1, 0, 0, 0, 5], [2, 0, 0, 0, 0, 1, 2, 1, 2, 2, 2, 3, 2, 4], [1, 3, 2, 1, 0, 0, 5, 2], [2, 1, 0, 1, 0, 0, 5, 4], [3, 0, 1, 1, 0, 0, 0, 6], [1, 0, 3, 1, 0, 0, 1, 6], [2, 1, 0, 1, 0, 0, 1, 0]], F: [[4, 2, 2]], P: [[5, 5, 4, 4]], W: [[4, 3], [4, 6]], G: [[3, 3, 3, 2], [4, 1, 4, 0]], m: 10}],
    ['Ambang Inti', {L: [[1, 6, 3, 1], [3, 0, 1, 6]], K: [[2, 5, 3], [5, 6, 2], [5, 3, 2]], M: [[2, 1, 0, 1, 0, 0, 1, 0], [1, 1, 0, 1, 0, 0, 0, 5], [1, 3, 3, 0, 0, 1, 4, 4, 4, 5, 4, 6], [2, 1, 0, 1, 0, 0, 4, 0], [1, 3, 2, 1, 0, 0, 2, 0], [3, 1, 1, 1, 0, 0, 2, 4], [3, 0, 1, 1, 0, 0, 5, 0]], F: [[3, 4, 3]], P: [[3, 6, 0, 1]], G: [[0, 6, 0, 4], [0, 0, 0, 2]], m: 10}],
    ['Raja Matahari', {L: [[5, 4, 2, 7], [0, 0, 0, 2]], K: [[0, 5, 3, 3], [1, 0, 3], [3, 0, 3]], M: [[1, 1, 2, 1, 0, 0, 5, 0], [1, 1, 0, 1, 0, 0, 0, 6], [2, 1, 0, 1, 0, 0, 4, 6], [3, 0, 1, 1, 0, 0, 4, 2], [3, 1, 1, 1, 0, 0, 2, 2], [2, 1, 0, 1, 0, 0, 0, 2], [2, 0, 0, 0, 0, 1, 2, 4, 2, 5, 2, 6], [1, 1, 0, 1, 0, 0, 0, 3]], F: [[1, 4, 1]], P: [[5, 3, 0, 4]], G: [[3, 5, 3, 3], [0, 1, 2, 1]], m: 11}],
  ];

  const GOALS = [
    'Putar cermin sampai sinar mengenai semua kristal.',
    'Pecah sinar dan geser cermin di relnya supaya semua kristal kebagian.',
    'Tiap kristal hanya mau sinar dengan warna yang sama. Dua warna bisa dicampur.',
    'Masukkan sinar ke portal, arahnya tetap sama saat keluar.',
    'Dinding berpindah tiap 3 detik. Semua kristal cukup menyala bersama sekejap.',
  ];
  const TIPS = {
    1: 'Ketuk cermin untuk memutarnya.',
    2: 'Sisi bergaris jingga tidak memantulkan sinar.',
    6: 'Cermin polos memantul di kedua sisi.',
    11: 'Kotak kaca membagi sinar jadi dua.',
    15: 'Cermin di rel bisa diseret atau diketuk.',
    21: 'Kaca warna hanya meloloskan warnanya.',
    26: 'Merah + hijau = kuning, merah + biru = ungu muda, hijau + biru = toska.',
    31: 'Sinar masuk portal, keluar di pasangannya.',
    41: 'Lingkaran di dinding menunjukkan kapan ia pindah.',
  };
  const ADVICE = [
    'Ikuti sinar dari sumbernya, belokan demi belokan.',
    'Pemecah sinar tetap meneruskan sinar lurus.',
    'Bentuk kristal menandai warnanya.',
    'Sinar keluar portal dengan arah yang sama.',
    'Tunggu dinding pindah bila susunanmu sudah benar.',
  ];

  const LEVELS = RAW.map(([name, raw], index) => {
    const chapter = Math.floor(index / 10);
    const room = parseRoom(raw, index);
    const king = room.crystals.find((k) => k.sides > 1);
    const goal = king ? 'Kristal raja butuh sinar dari ' + king.sides + ' sisi sekaligus, bersama kristal lainnya.' : GOALS[chapter];
    return Object.assign(room, { name, goal, tip: TIPS[index + 1] || ADVICE[chapter], chapter: chapter + 1, boss: index % 10 === 9 });
  });

  /* ---------- Papan: aksi, urungkan, petunjuk, skor ---------- */

  const HINTS = 3;

  function createBoard(room) {
    const base = 220 + room.level * 14 + room.min * 85;
    const par = 26 + room.min * 9;
    const copy = (state) => state.map((s) => ({ turn: s.turn, spot: s.spot }));
    const board = {
      room,
      state: copy(room.start),
      history: [], // { i, turn, spot } keadaan cermin i sebelum diubah
      phase: 0,
      elapsed: 0,
      light: null,
      best: 0,
      hintsLeft: HINTS,
      hintsUsed: 0,
      done: false,
      goals: [room.min + 2, room.min * 2 + 3],

      /** Memutar satu cermin beberapa kali berturut-turut dihitung dari letak semulanya, jadi satu putaran penuh = 0 aksi. */
      get moves() {
        let total = 0;
        const now = copy(board.state);
        for (let h = board.history.length - 1; h >= 0; h--) {
          const { i, turn, spot } = board.history[h];
          total += (now[i].turn - turn + 4) % room.mirrors[i].turns + (now[i].spot !== spot ? 1 : 0);
          now[i] = { turn, spot };
        }
        return total;
      },
      refresh() {
        board.light = trace(room, board.state, board.phase);
        if (board.light.lit > board.best) board.best = board.light.lit;
        if (board.light.lit === room.crystals.length) board.done = true;
        return board.light;
      },
      change(i, turn, spot) {
        const s = board.state[i];
        if (board.done || (s.turn === turn && s.spot === spot)) return false;
        const last = board.history[board.history.length - 1];
        if (!last || last.i !== i) board.history.push({ i, turn: s.turn, spot: s.spot });
        else if (last.turn === turn && last.spot === spot) board.history.pop();
        board.state[i] = { turn, spot };
        board.refresh();
        return true;
      },
      rotate(i) {
        const m = room.mirrors[i];
        return Boolean(m && m.spin) && board.change(i, (board.state[i].turn + 1) % m.turns, board.state[i].spot);
      },
      slide(i, spot) {
        const m = room.mirrors[i];
        return Boolean(m && spot >= 0 && spot < m.rail.length) && board.change(i, board.state[i].turn, spot);
      },
      undo() {
        if (board.done || !board.history.length) return null;
        const last = board.history.pop();
        board.state[last.i] = { turn: last.turn, spot: last.spot };
        board.refresh();
        return last;
      },
      reset() {
        if (board.done || !board.history.length) return false;
        board.history.length = 0;
        board.state = copy(room.start);
        board.refresh();
        return true;
      },
      /** Cermin berikutnya yang belum sesuai jawaban, yang sedang terkena sinar didahulukan. */
      next() {
        let found = null;
        for (let i = 0; i < room.mirrors.length; i++) {
          const now = board.state[i];
          const goal = room.answer[i];
          if (now.turn === goal.turn && now.spot === goal.spot) continue;
          const cell = room.mirrors[i].rail[now.spot];
          const hit = [0, 1, 2, 3].some((d) => board.light.enter[cell * 4 + d]);
          if (!found || (hit && !found.hit)) found = { i, turn: goal.turn, spot: goal.spot, hit };
        }
        return found;
      },
      hint() {
        if (board.done || board.hintsLeft <= 0) return null;
        const plan = board.next();
        if (!plan) return null;
        board.hintsLeft -= 1;
        board.hintsUsed += 1;
        return plan;
      },
      /** Waktu berjalan. Mengembalikan true saat dinding bergerak pindah. */
      tick(dt) {
        if (board.done) return false;
        board.elapsed += dt;
        const phase = room.movers.length ? Math.floor(board.elapsed / PHASE) % 2 : 0;
        if (phase === board.phase) return false;
        board.phase = phase;
        board.refresh();
        return true;
      },
      get stars() {
        const count = board.moves;
        const stars = count <= board.goals[0] ? 3 : count <= board.goals[1] ? 2 : 1;
        return board.hintsUsed ? Math.min(2, stars) : stars;
      },
      /** Skor berjalan mengikuti kristal terbanyak yang pernah menyala bersama, jadi memutar bolak-balik tidak menambah apa pun. */
      get score() {
        if (!board.done) return Math.round((base * 0.35 * board.best) / room.crystals.length);
        const neat = Math.min(1, room.min / Math.max(1, board.moves));
        const quick = Math.max(0, 1 - board.elapsed / (par * 2));
        return Math.round(base * (1 + 0.25 * neat * neat + 0.2 * quick) * (1 - 0.06 * board.hintsUsed));
      },
    };
    board.refresh();
    return board;
  }

  /* ---------- Antarmuka ---------- */
  const Supis = window.Supis;
  const TAU = Math.PI * 2;
  const W = 400;
  const H = 576;
  const CELL = 56;
  const BX = 32;
  const BY = 72;
  const BW = COLS * CELL;
  const BH = ROWS * CELL;
  const FONT = 'px Lexend, sans-serif';
  const BUTTONS = [
    { id: 'undo', x: 14, y: 506, w: 118, h: 58, label: 'Urungkan' },
    { id: 'hint', x: 141, y: 506, w: 118, h: 58, label: 'Petunjuk' },
    { id: 'reset', x: 268, y: 506, w: 118, h: 58, label: 'Ulangi' },
  ];
  const TONES = ['#ffffff', '#ff4058', '#2dff84', '#ffe243', '#3f97ff', '#ff62ee', '#4df0ff', '#ffffff'];
  const COLOR_NAMES = ['', 'merah', 'hijau', 'kuning', 'biru', 'ungu muda', 'toska', 'putih'];
  const THEMES = [
    { name: 'Kuil Kuarsa', rule: 'Ketuk cermin untuk memutar', out: ['#2a1440', '#10071f'], tile: ['#34204e', '#2a183f'], edge: '#a87ad8', accent: '#e3b1ff' },
    { name: 'Lab Prisma', rule: 'Pemecah sinar dan cermin rel', out: ['#073238', '#03151c'], tile: ['#10434a', '#0b343c'], edge: '#5fd6cf', accent: '#8ffff0' },
    { name: 'Katedral Kaca', rule: 'Warna sinar harus pas', out: ['#291447', '#0d0a26'], tile: ['#262655', '#1f1d47'], edge: '#e2a74b', accent: '#ffd98a' },
    { name: 'Stasiun Orbit', rule: 'Portal memindahkan sinar', out: ['#0a1640', '#04071c'], tile: ['#172656', '#111d47'], edge: '#7fa2ff', accent: '#b5caff' },
    { name: 'Inti Matahari', rule: 'Dinding bergeser tiap 3 detik', out: ['#4a1410', '#1a0509'], tile: ['#461c1f', '#381419'], edge: '#ff9a4a', accent: '#ffc988' },
  ];
  const still = () => Boolean(Supis.reducedMotion);
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const cx = (cell) => BX + (cell % COLS + 0.5) * CELL;
  const cy = (cell) => BY + (Math.floor(cell / COLS) + 0.5) * CELL;

  Supis.sound.define({
    'cl-putar': [['noise', 3000, 1600, 0.025, 0.16, 0], ['triangle', 520, 700, 0.06, 0.2, 0]],
    'cl-geser': [['noise', 1400, 2200, 0.05, 0.16, 0], ['triangle', 300, 380, 0.05, 0.16, 0]],
    'cl-nyala': [['sine', 880, 880, 0.3, 0.2, 0], ['sine', 1320, 1320, 0.34, 0.13, 0.05], ['triangle', 1760, 1760, 0.26, 0.09, 0.1]],
    'cl-padam': [['sine', 520, 300, 0.12, 0.13, 0]],
    'cl-dinding': [['noise', 420, 200, 0.16, 0.24, 0], ['triangle', 110, 82, 0.18, 0.24, 0]],
    'cl-petunjuk': [['sine', 784, 1047, 0.1, 0.18, 0], ['sine', 1568, 1568, 0.2, 0.13, 0.09]],
    'cl-mentok': [['triangle', 200, 150, 0.08, 0.22, 0]],
    'cl-banjir': [['sine', 523, 523, 0.7, 0.14, 0], ['sine', 659, 659, 0.7, 0.13, 0.08], ['sine', 784, 784, 0.7, 0.13, 0.16], ['sine', 1047, 1047, 0.9, 0.15, 0.24], ['noise', 900, 6500, 0.7, 0.13, 0.1]],
  });

  let board = null;
  let theme = THEMES[0];
  let selected = -1;
  let drag = null;
  let plan = null;
  let status = '';
  let tone = 0;
  let clock = 0;
  let ending = -1;
  let intro = 0;
  let wallAt = 0; // 0..1 letak dinding bergerak yang digambar
  let born = new Float32Array(CELLS * 4);
  let beamOn = new Uint8Array(CELLS * 4);
  let lamp = []; // terang tiap kristal 0..1
  let wasOn = [];
  let turnShown = [];
  let turnGoal = [];
  let spotShown = [];
  let floorCache = null;
  const sparks = [];
  const floats = [];
  const bolts = [];

  let seed = 5;
  function rnd() {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  }

  const skin = () => Supis.skins.data('cermin-laser');
  /** Warna sinar yang digambar. Di ruang tanpa warna, sinar mengikuti skin. */
  function toneOf(mask, shift) {
    if (mask !== 7 || board.room.colored) return TONES[mask];
    const s = skin();
    return s.rainbow ? s.rainbow[Math.floor((still() ? 0 : clock * 4) + (shift || 0)) % 7] : s.beam;
  }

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

  function poly(c, sides, r, turn) {
    c.beginPath();
    for (let i = 0; i < sides; i++) { const a = turn + (i * TAU) / sides; if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath();
  }

  function write(text, x, y, size, color, align, weight, limit) {
    ctx.font = (weight || 700) + ' ' + size + FONT;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    if (limit) ctx.fillText(text, x, y, limit);
    else ctx.fillText(text, x, y);
  }

  /** Cahaya bulat lembut per warna, dibuat sekali. */
  const halos = new Map();
  function halo(x, y, r, color, alpha) {
    if (alpha <= 0.01) return;
    let art = halos.get(color);
    if (!art) {
      art = document.createElement('canvas');
      art.width = 128;
      art.height = 128;
      const c = art.getContext('2d');
      const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, color);
      g.addColorStop(0.25, color + '88');
      g.addColorStop(0.6, color + '22');
      g.addColorStop(1, color + '00');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
      halos.set(color, art);
    }
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.drawImage(art, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  /* ---------- Latar tiap ruang ---------- */

  function paintFloor() {
    const room = board.room;
    const chapter = Math.ceil(room.level / 10);
    if (!floorCache) floorCache = document.createElement('canvas');
    floorCache.width = W * 2;
    floorCache.height = H * 2;
    const c = floorCache.getContext('2d');
    c.setTransform(2, 0, 0, 2, 0, 0);
    seed = room.level * 613 + 29;
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, theme.out[0]);
    g.addColorStop(1, theme.out[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = theme.edge;
    // Hiasan khas babak di luar dan di bawah ubin
    if (chapter === 4) for (let i = 0; i < 90; i++) dot(c, rnd() * W, rnd() * H, 0.5 + rnd() * 1.3, 'rgba(255,255,255,' + (0.25 + rnd() * 0.6).toFixed(2) + ')');
    if (chapter === 1) for (let i = 0; i < 16; i++) { const side = i % 2 ? 0 : W; const y = 66 + rnd() * 420; const s = 12 + rnd() * 20; c.fillStyle = 'rgba(190,130,255,' + (0.14 + rnd() * 0.22).toFixed(2) + ')'; c.beginPath(); c.moveTo(side, y - s * 0.4); c.lineTo(side + (side ? -s : s), y - s * 0.2); c.lineTo(side, y + s * 0.5); c.fill(); }
    if (chapter === 5) { c.globalAlpha = 0.3; for (let r = 60; r < 330; r += 26) { c.lineWidth = 1 + rnd() * 3; c.beginPath(); c.arc(W / 2, BY + BH / 2, r, rnd() * TAU, rnd() * TAU + 3); c.stroke(); } c.globalAlpha = 1; }
    if (chapter === 2) { c.globalAlpha = 0.22; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = 70 + i * 48 + rnd() * 20; c.beginPath(); c.moveTo(0, y); c.lineTo(14 + rnd() * 10, y); c.lineTo(26, y + 12); c.moveTo(W, y); c.lineTo(W - 14, y); c.lineTo(W - 26, y - 12); c.stroke(); } c.globalAlpha = 1; }
    // Bingkai
    box(c, BX - 13, BY - 10, BW + 26, BH + 24, 16);
    c.fillStyle = 'rgba(0,0,0,0.4)';
    c.fill();
    box(c, BX - 11, BY - 11, BW + 22, BH + 22, 14);
    g = c.createLinearGradient(0, BY - 11, 0, BY + BH);
    g.addColorStop(0, theme.edge);
    g.addColorStop(0.5, theme.out[0]);
    g.addColorStop(1, theme.edge);
    c.fillStyle = g;
    c.fill();
    box(c, BX - 7, BY - 7, BW + 14, BH + 14, 10);
    c.fillStyle = theme.out[1];
    c.fill();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const px = BX + x * CELL;
      const py = BY + y * CELL;
      box(c, px + 1.5, py + 1.5, CELL - 3, CELL - 3, 6);
      c.fillStyle = theme.tile[(x + y) % 2];
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.05)';
      c.lineWidth = 1;
      c.stroke();
      c.save();
      c.translate(px + CELL / 2, py + CELL / 2);
      c.strokeStyle = theme.accent;
      c.globalAlpha = 0.07;
      if (chapter === 1) { poly(c, 4, 13, 0); c.stroke(); }
      if (chapter === 2) { for (const s of [-1, 1]) for (const q of [-1, 1]) dot(c, s * 21, q * 21, 1.8, theme.accent); }
      if (chapter === 3) { c.globalAlpha = 0.13; c.fillStyle = ['#ff5a77', '#4b8dff', '#ffd24a', '#46d38a'][(x * 3 + y * 5 + room.level) % 4]; c.beginPath(); c.moveTo(-26, -26); c.lineTo(0, -26 + ((x + y) % 2) * 20); c.lineTo(-26, 0); c.fill(); c.beginPath(); c.moveTo(26, 26); c.lineTo(0, 26 - ((x + y) % 2) * 20); c.lineTo(26, 0); c.fill(); }
      if (chapter === 4) { c.strokeRect(-19, -19, 38, 38); }
      if (chapter === 5) { c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.stroke(); }
      c.restore();
    }
    // Rel cermin geser
    room.mirrors.forEach((m) => {
      if (m.rail.length < 2) return;
      const a = m.rail[0];
      const b = m.rail[m.rail.length - 1];
      c.lineCap = 'round';
      for (const [w, color] of [[17, 'rgba(0,0,0,0.5)'], [13, '#4c5670'], [7, '#151a28']]) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(cx(a), cy(a)); c.lineTo(cx(b), cy(b)); c.stroke(); }
      m.rail.forEach((cell) => dot(c, cx(cell), cy(cell), 3.4, theme.accent));
    });
    // Dinding tetap
    room.walls.forEach((cell) => {
      const x = cx(cell) - CELL / 2 + 4;
      const y = cy(cell) - CELL / 2 + 4;
      box(c, x + 1, y + 5, CELL - 8, CELL - 8, 8); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fill();
      box(c, x, y, CELL - 8, CELL - 8, 8);
      g = c.createLinearGradient(x, y, x + CELL, y + CELL);
      g.addColorStop(0, '#8d93a8'); g.addColorStop(0.5, '#565c73'); g.addColorStop(1, '#2f3447');
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1.4; c.stroke();
      box(c, x + 8, y + 8, CELL - 24, CELL - 24, 5); c.fillStyle = 'rgba(20,24,38,0.42)'; c.fill();
      for (const [dx, dy] of [[5, 5], [CELL - 13, 5], [5, CELL - 13], [CELL - 13, CELL - 13]]) dot(c, x + dx, y + dy, 1.8, '#d6dbe9');
    });
    c.fillStyle = 'rgba(4,3,12,0.82)';
    c.fillRect(0, 0, W, 56);
    c.fillRect(0, 480, W, H - 480);
    c.fillStyle = theme.edge;
    c.fillRect(0, 54, W, 2);
    c.fillRect(0, 480, W, 1.5);
  }

  /* ---------- Alur ronde ---------- */

  function say(text, kind) { status = text; tone = kind || 0; }

  function hud() {
    shell.setHud('level', board.room.level + '/50');
    shell.setHud('lit', board.light.lit + '/' + board.room.crystals.length);
    shell.setHud('score', board.score);
  }

  /** Sinar yang baru muncul merambat dari titik perubahannya. */
  function wave(instant) {
    const { leave, away } = board.light;
    let first = Infinity;
    for (let s = 0; s < leave.length; s++) if (leave[s] && !beamOn[s]) first = Math.min(first, away[s]);
    for (let s = 0; s < leave.length; s++) {
      if (leave[s] && !beamOn[s]) born[s] = instant || still() ? -9 : clock + (away[s] - first) * 0.035;
      beamOn[s] = leave[s] ? 1 : 0;
    }
  }

  const angleOf = (i, turn) => (board.room.mirrors[i].type === 1 ? -Math.PI / 4 : Math.PI / 4) + turn * Math.PI / 2;

  function setup(number) {
    const room = LEVELS[clamp((number || 1) - 1, 0, LEVELS.length - 1)];
    board = createBoard(room);
    theme = THEMES[Math.ceil(room.level / 10) - 1];
    selected = -1; drag = null; plan = null; clock = 0; ending = -1; wallAt = 0;
    intro = room.boss ? 2.2 : 0;
    born = new Float32Array(CELLS * 4);
    beamOn = new Uint8Array(CELLS * 4);
    lamp = room.crystals.map(() => 0);
    wasOn = board.light.glow.map((k) => k.on);
    turnGoal = board.state.map((s, i) => angleOf(i, s.turn));
    turnShown = turnGoal.slice();
    spotShown = board.state.map((s) => s.spot);
    sparks.length = 0; floats.length = 0; bolts.length = 0;
    wave(false);
    paintFloor();
    say(room.tip);
    hud();
  }

  function burst(x, y, colors, count, power) {
    if (still()) count = Math.min(3, count);
    for (let i = 0; i < count && sparks.length < 90; i++) {
      const a = rnd() * TAU;
      const v = (0.3 + rnd() * 0.7) * power;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.2 + rnd() * 2, life: 0.4 + rnd() * 0.5, color: colors[i % colors.length] });
    }
  }

  /** Setelah cahaya berubah: bunyi, percikan, dan cek ruang selesai. */
  function settle() {
    wave(false);
    let gained = 0;
    board.light.glow.forEach((k, i) => {
      if (k.on && !wasOn[i]) {
        gained++;
        const cell = board.room.crystals[i].cell;
        Supis.sound.play('cl-nyala', 0.8 + board.light.lit * 0.14);
        burst(cx(cell), cy(cell), [toneOf(board.room.crystals[i].color), '#ffffff'], 14, 150);
      }
      wasOn[i] = k.on;
    });
    const total = board.room.crystals.length;
    if (board.done) {
      ending = 0; plan = null; selected = -1; drag = null;
      Supis.sound.play('cl-banjir');
      say('Semua kristal menyala!', 1);
    } else if (gained) say(board.light.lit + ' dari ' + total + ' kristal menyala.', 1);
    else {
      const odd = board.light.glow.findIndex((k) => !k.on && k.sides);
      if (odd >= 0) {
        const k = board.room.crystals[odd];
        const g = board.light.glow[odd];
        say(g.color !== k.color ? 'Kristal ini butuh sinar ' + COLOR_NAMES[k.color] + ' saja.' : 'Kristal raja butuh sinar dari ' + k.sides + ' sisi.');
      } else say(board.light.lit + ' dari ' + total + ' kristal menyala.');
    }
    if (plan) { const s = board.state[plan.i]; if (s.turn === plan.turn && s.spot === plan.spot) plan = null; }
    hud();
  }

  function nearest(from, to, span) {
    while (to - from > span / 2) to -= span;
    while (from - to > span / 2) to += span;
    return to;
  }

  function rotate(i) {
    if (!board.rotate(i)) { Supis.sound.play('cl-mentok'); if (!board.done) say('Cermin rel ini hanya bisa digeser.', 2); return false; }
    selected = i;
    turnGoal[i] += Math.PI / 2;
    Supis.sound.play('cl-putar', 0.9 + board.state[i].turn * 0.08);
    settle();
    return true;
  }

  function slide(i, spot) {
    if (!board.slide(i, spot)) return false;
    selected = i;
    Supis.sound.play('cl-geser', 0.9 + spot * 0.08);
    settle();
    return true;
  }

  function act(id) {
    if (!board || board.done) return;
    if (id === 'hint') {
      plan = plan || board.hint();
      if (plan) { selected = plan.i; Supis.sound.play('cl-petunjuk'); say(board.state[plan.i].spot !== plan.spot ? 'Geser cermin ke lingkaran terang.' : 'Putar cermin sampai searah garis terang.', 1); } else { Supis.sound.play('error'); say('Petunjuk habis. Ikuti sinar dari sumbernya.', 2); }
      return;
    }
    const ok = id === 'undo' ? board.undo() : board.reset();
    if (!ok) { Supis.sound.play('error'); return; }
    plan = null;
    Supis.sound.play('undo', id === 'undo' ? 1 : 0.8);
    board.state.forEach((s, i) => { turnGoal[i] = nearest(turnShown[i], angleOf(i, s.turn), board.room.mirrors[i].type === 1 ? TAU : Math.PI); });
    settle();
  }

  const shell = Supis.mount({
    id: 'cermin-laser',
    pausable: true,
    campaign: LEVELS,
    intro: { title: 'Cermin Laser', text: 'Ketuk cermin untuk membelokkan sinar sampai semua kristal menyala.' },
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'lit', label: 'Kristal', value: '0/1' },
      { id: 'score', label: 'Skor', value: 0 },
    ],
    onReady() { setup(shell.level); },
    onStart({ level }) { setup(level); },
    onPause() { drag = null; },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Ruang cermin, sinar laser, dan kristal');
  const { canvas, ctx } = view;

  /* ---------- Kontrol ---------- */

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !board || board.done || drag) return;
    event.preventDefault();
    const p = view.toLogical(event);
    for (const b of BUTTONS) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y - 4 && p.y <= b.y + b.h + 6) { act(b.id); return; }
    let best = -1;
    let near = CELL * 0.62;
    board.state.forEach((s, i) => {
      const cell = board.room.mirrors[i].rail[s.spot];
      const d = Math.max(Math.abs(p.x - cx(cell)), Math.abs(p.y - cy(cell)));
      if (d < near) { near = d; best = i; }
    });
    if (best < 0) {
      // Ketuk titik rel yang kosong: cerminnya pindah ke sana.
      board.room.mirrors.forEach((m, i) => m.rail.forEach((cell, spot) => { if (m.rail.length > 1 && Math.abs(p.x - cx(cell)) < CELL / 2 && Math.abs(p.y - cy(cell)) < CELL / 2) slide(i, spot); }));
      return;
    }
    selected = best;
    drag = { i: best, id: event.pointerId, x: p.x, y: p.y, moved: false };
    try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* pointer sudah dilepas */ }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id || shell.state !== 'playing') return;
    const p = view.toLogical(event);
    const m = board.room.mirrors[drag.i];
    if (Math.hypot(p.x - drag.x, p.y - drag.y) > 12) drag.moved = true;
    if (!drag.moved || m.rail.length < 2) return;
    const a = m.rail[0];
    const b = m.rail[m.rail.length - 1];
    const flat = cy(a) === cy(b);
    const at = clamp(flat ? (p.x - cx(a)) / CELL : (p.y - cy(a)) / CELL, 0, m.rail.length - 1);
    spotShown[drag.i] = at;
    const i = drag.i;
    if (Math.round(at) !== board.state[i].spot) slide(i, Math.round(at));
  });

  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (type !== 'pointerup' || d.moved || shell.state !== 'playing') return;
      const m = board.room.mirrors[d.i];
      if (m.spin) rotate(d.i);
      else slide(d.i, (board.state[d.i].spot + 1) % m.rail.length);
    });
  }

  const ARROWS = { ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowUp: [0, -1] };

  shell.onKey((code, info) => {
    if (!board) return false;
    const arrow = ARROWS[code];
    if (!arrow && !['Space', 'Enter', 'KeyQ', 'KeyE', 'KeyZ', 'KeyH', 'KeyX'].includes(code)) return false;
    if (board.done || drag || (info && info.repeat && !arrow && code !== 'KeyZ')) return true;
    if (code === 'KeyZ') act('undo');
    else if (code === 'KeyH') act('hint');
    else if (code === 'KeyX') act('reset');
    else if (selected < 0) { selected = 0; Supis.sound.play('cl-geser'); } else if (arrow) {
      const from = board.room.mirrors[selected].rail[board.state[selected].spot];
      let best = -1;
      let score = Infinity;
      board.state.forEach((s, i) => {
        if (i === selected) return;
        const cell = board.room.mirrors[i].rail[s.spot];
        const dx = cx(cell) - cx(from);
        const dy = cy(cell) - cy(from);
        const ahead = dx * arrow[0] + dy * arrow[1];
        const side = Math.abs(dx * arrow[1]) + Math.abs(dy * arrow[0]);
        if (ahead > 4 && ahead + side * 1.7 < score) { score = ahead + side * 1.7; best = i; }
      });
      if (best >= 0) { selected = best; Supis.sound.play('cl-geser', 0.8); }
    } else if (code === 'KeyQ' || code === 'KeyE') {
      if (!slide(selected, board.state[selected].spot + (code === 'KeyE' ? 1 : -1))) Supis.sound.play('cl-mentok');
    } else rotate(selected);
    return true;
  });

  /* ---------- Gambar ---------- */

  function beamPath(offset) {
    // Satu jalur per warna, jadi hanya beberapa kali stroke walau sinarnya banyak.
    const groups = {};
    const { leave } = board.light;
    for (let s = 0; s < leave.length; s++) {
      if (!leave[s]) continue;
      const cell = s >> 2;
      const dir = s & 3;
      const grow = clamp((clock - born[s]) / 0.035, 0, 1);
      if (grow <= 0) continue;
      const x = cell % COLS + DX[dir];
      const y = Math.floor(cell / COLS) + DY[dir];
      let len = CELL;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) len = CELL * 0.5 + 6;
      else {
        const to = y * COLS + x;
        if (board.room.kind[to] === WALL) len = CELL * 0.5 + 5;
        else if (board.room.movers.some((m) => m[board.phase] === to)) len = CELL * 0.5 + 6;
        else if (board.room.kind[to] === SOURCE) len = CELL * 0.7;
      }
      const key = leave[s];
      (groups[key] || (groups[key] = [])).push(cx(cell) + DY[dir] * offset, cy(cell) + DX[dir] * offset, DX[dir] * len * grow, DY[dir] * len * grow);
    }
    return groups;
  }

  function strokeGroup(list) {
    ctx.beginPath();
    for (let i = 0; i < list.length; i += 4) { ctx.moveTo(list[i], list[i + 1]); ctx.lineTo(list[i] + list[i + 2], list[i + 1] + list[i + 3]); }
    ctx.stroke();
  }

  function drawBeams(time) {
    const s = skin();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const groups = beamPath(0);
    const hum = still() ? 1 : 1 + Math.sin(time * 21) * 0.05;
    for (const key of Object.keys(groups)) {
      const mask = Number(key);
      const color = toneOf(mask);
      const list = groups[key];
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.13; ctx.lineWidth = 20 * hum; strokeGroup(list);
      ctx.globalAlpha = 0.3; ctx.lineWidth = 10 * hum; strokeGroup(list);
      if (s.rainbow && mask === 7) {
        for (let k = 0; k < 3; k++) { ctx.strokeStyle = s.rainbow[(Math.floor(still() ? 0 : time * 5) + k * 2) % 7]; ctx.globalAlpha = 0.75; ctx.lineWidth = 2.6; const band = beamPath((k - 1) * 2.6)[key]; if (band) strokeGroup(band); }
      } else { ctx.globalAlpha = 0.85; ctx.lineWidth = 4.6; strokeGroup(list); }
      ctx.globalAlpha = 0.95; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.7; strokeGroup(list);
      if (!still()) {
        ctx.setLineDash([5, 51]);
        ctx.lineDashOffset = -time * 130;
        ctx.globalAlpha = 0.8; ctx.lineWidth = 4.4; strokeGroup(list);
        ctx.setLineDash([]);
        if (s.fx === 'serbuk') {
          for (let i = 0; i < list.length; i += 4) for (let k = 0; k < 2; k++) {
            const p = (time * 0.5 + k * 0.5 + i * 0.13) % 1;
            const w = Math.sin(time * 3 + i + k * 2) * 7;
            ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
            dot(ctx, list[i] + list[i + 2] * p + (list[i + 3] ? w : 0), list[i + 1] + list[i + 3] * p + (list[i + 2] ? w : 0), 1.5, k ? '#d6ff8a' : '#8dffc0');
          }
        }
      }
    }
    ctx.globalAlpha = 1;
    // Titik pantul
    board.state.forEach((st, i) => {
      const cell = board.room.mirrors[i].rail[st.spot];
      for (let d = 0; d < 4; d++) {
        const mask = board.light.enter[cell * 4 + d];
        if (!mask || board.light.order[cell * 4 + d] < 0) continue;
        halo(cx(cell), cy(cell), 22 * hum, toneOf(mask), 0.75);
        if (s.fx === 'kilat' && !still() && bolts.length < 10 && rnd() < 0.05) bolts.push({ x: cx(cell), y: cy(cell), a: rnd() * TAU, life: 0.16 });
        break;
      }
    });
    ctx.strokeStyle = '#cfe9ff';
    ctx.lineWidth = 1.7;
    for (const b of bolts) { ctx.globalAlpha = b.life * 6; ctx.beginPath(); ctx.moveTo(b.x, b.y); const ca = Math.cos(b.a); const sa = Math.sin(b.a); ctx.lineTo(b.x + ca * 13 - sa * 5, b.y + sa * 13 + ca * 5); ctx.lineTo(b.x + ca * 20 + sa * 4, b.y + sa * 20 - ca * 4); ctx.lineTo(b.x + ca * 33, b.y + sa * 33); ctx.stroke(); }
    ctx.restore();
  }

  function drawSource(s) {
    const color = toneOf(s.color);
    halo(cx(s.cell), cy(s.cell), 38, color, 0.5);
    ctx.save();
    ctx.translate(cx(s.cell), cy(s.cell) + 4);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.arc(0, 2, 20, 0, TAU); ctx.fill();
    ctx.translate(0, -4);
    ctx.rotate((s.dir * Math.PI) / 2);
    skin().gun(ctx, 23, color);
    ctx.restore();
  }

  const SHAPES = { 1: [3, -Math.PI / 2], 2: [4, Math.PI / 4], 4: [4, 0], 3: [5, -Math.PI / 2], 5: [6, 0], 6: [8, Math.PI / 8], 7: [6, Math.PI / 6] };

  function drawCrystal(k, i, time) {
    const color = toneOf(k.color, i);
    const on = lamp[i];
    const x = cx(k.cell);
    const y = cy(k.cell);
    const king = k.sides > 1;
    const size = king ? 23 : 18;
    const got = board.light.glow[i];
    if (on > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      halo(x, y, (king ? 66 : 50) * (0.8 + on * 0.25), color, on * 0.95);
      ctx.translate(x, y);
      if (!still()) ctx.rotate(time * 0.5);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.globalAlpha = on * 0.8;
      for (let r = 0; r < 8; r++) { const a = (r * TAU) / 8; const far = size + 9 + (r % 2 ? 4 : 0) + (still() ? 0 : Math.sin(time * 5 + r) * 2); ctx.beginPath(); ctx.moveTo(Math.cos(a) * (size + 4), Math.sin(a) * (size + 4)); ctx.lineTo(Math.cos(a) * far, Math.sin(a) * far); ctx.stroke(); }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(x, y);
    dot(ctx, 1, 5, size * 0.95, 'rgba(0,0,0,0.4)');
    const [sides, turn] = SHAPES[k.color];
    if (king) {
      ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2.6;
      for (let q = 0; q < k.sides; q++) { ctx.strokeStyle = q < got.sides ? '#fff3b0' : 'rgba(255,215,94,0.35)'; ctx.beginPath(); ctx.arc(0, 0, size + 2.5, -Math.PI / 2 + (q * TAU) / k.sides + 0.12, -Math.PI / 2 + ((q + 1) * TAU) / k.sides - 0.12); ctx.stroke(); }
    }
    const beat = still() ? 1 : 1 + on * Math.sin(time * 4 + i) * 0.05;
    ctx.scale(beat, beat);
    const r = king ? 19 : 18;
    poly(ctx, sides, r, turn);
    ctx.fillStyle = 'rgba(10,8,24,0.85)';
    ctx.fill();
    ctx.globalAlpha = 0.3 + on * 0.7;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = 1;
    // Faset
    for (let f = 0; f < sides; f++) {
      const a = turn + (f * TAU) / sides;
      const b = turn + ((f + 1) * TAU) / sides;
      ctx.fillStyle = f % 2 ? 'rgba(255,255,255,' + (0.1 + on * 0.24) + ')' : 'rgba(0,0,0,' + (0.2 - on * 0.1) + ')';
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(b) * r, Math.sin(b) * r); ctx.lineTo(Math.cos(b) * r * 0.48, Math.sin(b) * r * 0.48); ctx.lineTo(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48); ctx.fill();
    }
    poly(ctx, sides, r * 0.48, turn);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.18 + on * 0.75) + ')';
    ctx.fill();
    poly(ctx, sides, r, turn);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (king) { ctx.fillStyle = '#ffd75e'; ctx.beginPath(); ctx.moveTo(-8, -size + 1); ctx.lineTo(-10, -size - 9); ctx.lineTo(-4, -size - 4); ctx.lineTo(0, -size - 11); ctx.lineTo(4, -size - 4); ctx.lineTo(10, -size - 9); ctx.lineTo(8, -size + 1); ctx.fill(); }
    if (!got.on && got.color && got.color !== k.color) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(5, 5); ctx.moveTo(5, -5); ctx.lineTo(-5, 5); ctx.stroke(); }
    ctx.restore();
  }

  function mirrorAt(i) {
    const m = board.room.mirrors[i];
    const a = m.rail[0];
    const b = m.rail[m.rail.length - 1];
    const p = m.rail.length > 1 ? spotShown[i] / (m.rail.length - 1) : 0;
    return { x: cx(a) + (cx(b) - cx(a)) * p, y: cy(a) + (cy(b) - cy(a)) * p };
  }

  function drawMirror(i, time) {
    const m = board.room.mirrors[i];
    const { x, y } = mirrorAt(i);
    const pick = selected === i && !board.done;
    ctx.save();
    ctx.translate(x, y);
    dot(ctx, 1, 5, 21, 'rgba(0,0,0,0.42)');
    if (pick) { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 25.5, 0, TAU); ctx.stroke(); }
    if (plan && plan.i === i) { ctx.strokeStyle = 'rgba(141,255,207,' + (still() ? 0.9 : 0.6 + 0.4 * Math.sin(time * 6)).toFixed(2) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.stroke(); }
    skin().base(ctx, 21);
    if (!m.spin) { // hanya bisa digeser: panah dua arah di dudukannya
      const flat = cy(m.rail[0]) === cy(m.rail[m.rail.length - 1]);
      ctx.save(); if (!flat) ctx.rotate(Math.PI / 2);
      ctx.fillStyle = theme.accent;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 27, 0); ctx.lineTo(s * 20, -6); ctx.lineTo(s * 20, 6); ctx.fill(); }
      ctx.restore();
    }
    if (plan && plan.i === i && board.state[i].turn !== plan.turn) {
      ctx.save(); ctx.rotate(angleOf(i, plan.turn) + Math.PI / 2); ctx.strokeStyle = '#8dffcf'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.stroke(); ctx.setLineDash([]);
      if (m.type === 1) { ctx.fillStyle = '#8dffcf'; ctx.beginPath(); ctx.moveTo(-5, -6); ctx.lineTo(0, -13); ctx.lineTo(5, -6); ctx.fill(); }
      ctx.restore();
    }
    // Setelah diputar, sisi pantul menghadap ke atas (y negatif).
    ctx.rotate(turnShown[i] + Math.PI / 2);
    if (m.type === 3) {
      ctx.save(); ctx.rotate(Math.PI / 4); box(ctx, -13, -13, 26, 26, 4); ctx.fillStyle = 'rgba(150,235,255,0.35)'; ctx.fill(); ctx.strokeStyle = 'rgba(220,250,255,0.95)'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.stroke(); ctx.setLineDash([]);
    } else {
      const g = ctx.createLinearGradient(-21, 0, 21, 0);
      g.addColorStop(0, '#9fd8f2'); g.addColorStop(0.35, '#ffffff'); g.addColorStop(0.55, '#b7e4f7'); g.addColorStop(1, '#eafaff');
      if (m.type === 1) {
        box(ctx, -20, -1, 40, 8, 2); ctx.fillStyle = '#3a3146'; ctx.fill();
        ctx.fillStyle = '#ff9d4d'; for (let q = -2; q <= 2; q++) { ctx.beginPath(); ctx.moveTo(q * 8 - 3, 7); ctx.lineTo(q * 8 + 1, 7); ctx.lineTo(q * 8 + 4, 1); ctx.lineTo(q * 8, 1); ctx.fill(); }
        box(ctx, -21, -4, 42, 5, 2); ctx.fillStyle = g; ctx.fill();
      } else { box(ctx, -21, -3.6, 42, 7.2, 3); ctx.fillStyle = g; ctx.fill(); ctx.fillStyle = 'rgba(60,110,150,0.6)'; ctx.fillRect(-19, -0.7, 38, 1.4); }
    }
    ctx.restore();
  }

  function drawFixtures(time) {
    const room = board.room;
    for (const f of room.filters) {
      ctx.save();
      ctx.translate(cx(f.cell), cy(f.cell));
      box(ctx, -20, -17, 40, 40, 9); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
      box(ctx, -20, -20, 40, 40, 9); ctx.globalAlpha = 0.42; ctx.fillStyle = TONES[f.color]; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = TONES[f.color]; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(-3, -12); ctx.moveTo(-12, 7); ctx.lineTo(7, -12); ctx.stroke();
      ctx.restore();
    }
    for (const p of room.portals) {
      const color = p.pair ? '#ffb14d' : '#7f8dff';
      const spin = still() ? 0 : time * 1.6;
      halo(cx(p.cell), cy(p.cell), 34, color, 0.55);
      ctx.save();
      ctx.translate(cx(p.cell), cy(p.cell));
      dot(ctx, 0, 0, 21, '#090617');
      ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) { ctx.strokeStyle = k === 1 ? '#ffffff' : color; ctx.globalAlpha = 1 - k * 0.22; ctx.lineWidth = 3.6 - k; for (let q = 0; q < 3; q++) { const a = spin * (k % 2 ? -1 : 1) + (q * TAU) / 3 + k; ctx.beginPath(); ctx.arc(0, 0, 20 - k * 5.4, a, a + 1.5); ctx.stroke(); } }
      ctx.restore();
    }
    for (const m of room.movers) {
      const x = cx(m[0]) + (cx(m[1]) - cx(m[0])) * wallAt;
      const y = cy(m[0]) + (cy(m[1]) - cy(m[0])) * wallAt;
      const left = PHASE - (board.elapsed % PHASE);
      const warn = left < 0.7 && !board.done;
      ctx.strokeStyle = 'rgba(255,170,90,0.4)'; ctx.lineWidth = 3; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(cx(m[0]), cy(m[0])); ctx.lineTo(cx(m[1]), cy(m[1])); ctx.stroke(); ctx.setLineDash([]);
      for (const cell of m) { box(ctx, cx(cell) - 22, cy(cell) - 22, 44, 44, 9); ctx.stroke(); }
      const sx = warn && !still() ? Math.sin(time * 50) * 1.6 : 0;
      box(ctx, x - 22 + sx, y - 17, 44, 44, 9); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
      box(ctx, x - 22 + sx, y - 22, 44, 44, 9);
      const g = ctx.createLinearGradient(x - 22, y - 22, x + 22, y + 22); g.addColorStop(0, '#ffb268'); g.addColorStop(0.5, '#c2562a'); g.addColorStop(1, '#6d2214');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = warn ? '#fff0a0' : '#ffd0a0'; ctx.lineWidth = warn ? 3 : 1.6; ctx.stroke();
      dot(ctx, x + sx, y, 12, '#2c0d0d');
      ctx.fillStyle = warn ? '#fff0a0' : '#ff9a4a';
      ctx.beginPath(); ctx.moveTo(x + sx, y); ctx.arc(x + sx, y, 10, -Math.PI / 2, -Math.PI / 2 + (left / PHASE) * TAU); ctx.fill();
    }
  }

  function drawFinale() {
    if (ending < 0) return;
    const p = clamp(ending / 1.5, 0, 1);
    ctx.save();
    box(ctx, BX - 7, BY - 7, BW + 14, BH + 14, 10);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    board.room.crystals.forEach((k, i) => halo(cx(k.cell), cy(k.cell), 60 + p * 330, toneOf(k.color, i), Math.sin(p * Math.PI) * 0.6));
    if (!still()) {
      // Mandala cahaya: jalur sinar pemain sendiri diputar menjadi kaleidoskop.
      const groups = beamPath(0);
      const zoom = 0.35 + p * 0.75;
      for (let n = 0; n < 6; n++) {
        ctx.save();
        ctx.translate(BX + BW / 2, BY + BH / 2);
        ctx.rotate((n * TAU) / 6 + p * 0.7);
        ctx.scale(zoom * (n % 2 ? -1 : 1), zoom);
        ctx.translate(-BX - BW / 2, -BY - BH / 2);
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.6;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (const key of Object.keys(groups)) { ctx.strokeStyle = toneOf(Number(key), n); strokeGroup(groups[key]); }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function star(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath();
    ctx.fill();
  }

  function drawPanel(time) {
    const room = board.room;
    write((room.boss ? 'BOS ' : 'Lv ') + room.level + '  ' + room.name, 12, 19, 17, room.boss ? '#ffd75e' : '#ffffff', 'left', 700, 246);
    write(theme.name + ' · ' + theme.rule, 12, 41, 13, 'rgba(255,255,255,0.8)', 'left', 500, 250);
    const moves = board.moves;
    const stars = board.stars;
    for (let i = 0; i < 3; i++) star(298 + i * 24, 17, 10, i < stars ? '#ffd23f' : 'rgba(255,255,255,0.22)');
    const next = moves <= board.goals[0] ? board.goals[0] : moves <= board.goals[1] ? board.goals[1] : 0;
    write(next ? moves + ' / ' + next + ' aksi' : moves + ' aksi', 322, 41, 13.5, '#ffffff', 'center', 600, 120);
    write(status, W / 2, 494, 14, ['#ece6fa', '#93ffc6', '#ffb7a8'][tone], 'center', 600, W - 16);
    BUTTONS.forEach((b) => {
      const off = b.id === 'hint' ? !board.hintsLeft && !plan : !board.history.length;
      box(ctx, b.x, b.y + 4, b.w, b.h, 13); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
      const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      g.addColorStop(0, off ? '#3a3350' : b.id === 'hint' ? '#d34cab' : '#5a4a92');
      g.addColorStop(1, off ? '#272139' : b.id === 'hint' ? '#7c1a63' : '#33265f');
      box(ctx, b.x, b.y, b.w, b.h, 13); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = off ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      const ink = off ? '#aaa3bd' : '#ffffff';
      const mx = b.x + b.w / 2;
      ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      if (b.id === 'hint') {
        ctx.beginPath(); ctx.arc(mx - 11, b.y + 17, 6.5, Math.PI * 0.8, Math.PI * 2.2); ctx.stroke(); ctx.fillRect(mx - 14, b.y + 23, 6, 5);
        write(String(board.hintsLeft), mx + 11, b.y + 18, 16, ink, 'center');
      } else {
        const flip = b.id === 'undo' ? 1 : -1;
        ctx.beginPath(); ctx.arc(mx, b.y + 19, 8, flip > 0 ? Math.PI * 1.1 : Math.PI * 1.9, flip > 0 ? Math.PI * 0.55 : Math.PI * 0.45, flip < 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(mx - flip * 13, b.y + 11); ctx.lineTo(mx - flip * 8, b.y + 19); ctx.lineTo(mx - flip * 2, b.y + 12); ctx.fill();
      }
      write(b.label, mx, b.y + 43, 14, ink, 'center', 600);
    });
    if (intro > 0) {
      ctx.globalAlpha = clamp(Math.min(2.2 - intro, intro) * 3, 0, 1);
      ctx.fillStyle = 'rgba(8,4,18,0.88)'; ctx.fillRect(0, 222, W, 80);
      ctx.fillStyle = '#ffd75e'; ctx.fillRect(0, 222, W, 2.5); ctx.fillRect(0, 299.5, W, 2.5);
      write('KRISTAL RAJA', W / 2, 249, 23, '#ffd75e', 'center', 800);
      const king = room.crystals.find((k) => k.sides > 1);
      write('Sinari dari ' + (king ? king.sides : 2) + ' sisi sekaligus', W / 2, 277, 15.5, '#ffffff', 'center', 600);
      ctx.globalAlpha = 1;
    }
  }

  function render(time) {
    if (!board) return;
    ctx.drawImage(floorCache, 0, 0, W, H);
    if (Math.ceil(board.room.level / 10) === 5 && !still()) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; halo(W / 2, BY + BH / 2, 200 + Math.sin(time * 1.2) * 16, '#ff6a2a', 0.2); ctx.restore(); }
    // Cincin di titik rel tujuan petunjuk
    if (plan && board.state[plan.i].spot !== plan.spot) { const cell = board.room.mirrors[plan.i].rail[plan.spot]; ctx.strokeStyle = '#8dffcf'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx(cell), cy(cell), 18 + (still() ? 0 : Math.sin(time * 6) * 3), 0, TAU); ctx.stroke(); }
    for (let i = 0; i < board.state.length; i++) drawMirror(i, time);
    drawFixtures(time);
    drawBeams(time);
    board.room.crystals.forEach((k, i) => drawCrystal(k, i, time));
    board.room.sources.forEach(drawSource);
    drawFinale();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of sparks) { ctx.globalAlpha = clamp(s.life * 2.5, 0, 1); dot(ctx, s.x, s.y, s.r, s.color); }
    ctx.restore();
    drawPanel(time);
    for (const f of floats) {
      ctx.globalAlpha = clamp(f.life * 2, 0, 1);
      ctx.font = '800 ' + f.size + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,4,24,0.85)'; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      ctx.globalAlpha = 1;
    }
  }

  function update(dt) {
    if (!board) return;
    clock += dt;
    intro = Math.max(0, intro - dt);
    if (!board.done && board.tick(dt)) { Supis.sound.play('cl-dinding'); settle(); }
    wallAt += (board.phase - wallAt) * Math.min(1, dt * 14);
    for (let i = 0; i < turnShown.length; i++) {
      turnShown[i] += (turnGoal[i] - turnShown[i]) * Math.min(1, dt * 18);
      if (!(drag && drag.i === i && drag.moved)) spotShown[i] += (board.state[i].spot - spotShown[i]) * Math.min(1, dt * 16);
    }
    board.light.glow.forEach((k, i) => { lamp[i] += ((k.on ? 1 : 0) - lamp[i]) * Math.min(1, dt * (k.on ? 9 : 14)); });
    if (ending >= 0) {
      const old = ending;
      ending += dt;
      if (old < 0.35 && ending >= 0.35) {
        floats.push({ text: board.moves <= board.room.min ? 'SEMPURNA!' : 'TERANG!', x: W / 2, y: BY + BH / 2, size: 34, color: '#fff2b8', life: 1.2 });
        board.room.crystals.forEach((k) => burst(cx(k.cell), cy(k.cell), skin().spark, 12, 230));
      }
      if (ending >= 1.5) {
        const { stars, score, moves, room } = board;
        shell.finish({
          result: 'win', stars, score,
          title: room.boss ? 'Kristal Raja Menyala!' : 'Ruang Terang!',
          message: moves + ' aksi, paling sedikit ' + room.min + '. ' + (stars === 3 ? 'Sinarnya rapi sekali!' : 'Bintang tiga: ' + board.goals[0] + ' aksi tanpa petunjuk.'),
        });
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life -= dt; if (s.life <= 0) { sparks.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.96; s.vy *= 0.96; }
    for (let i = floats.length - 1; i >= 0; i--) { floats[i].life -= dt; floats[i].y -= 14 * dt; if (floats[i].life <= 0) floats.splice(i, 1); }
    for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].life -= dt; if (bolts[i].life <= 0) bolts.splice(i, 1); }
    if (ending < 0) hud();
  }

  shell.loop(update, render);

  /* ---------- AI ---------- */
  const BRAINS = { easy: { wait: 2.1, spread: 1.1, smart: 0.5 }, medium: { wait: 1.05, spread: 0.5, smart: 0.78 }, hard: { wait: 0.5, spread: 0.25, smart: 0.96 } };
  let brain = { board: null, wait: 0 };
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!board || board.done) return;
      const mind = BRAINS[ai.level] || BRAINS.medium;
      if (brain.board !== board) brain = { board, wait: mind.wait + 0.6 };
      brain.wait -= dt;
      if (brain.wait > 0) return;
      brain.wait = mind.wait + ai.rand() * mind.spread;
      const goal = ai.rand() < mind.smart ? board.next() : null;
      if (goal) { if (board.state[goal.i].spot !== goal.spot) slide(goal.i, goal.spot); else rotate(goal.i); return; }
      const i = Math.floor(ai.rand() * board.state.length);
      const m = board.room.mirrors[i];
      if (m.rail.length > 1 && (!m.spin || ai.rand() < 0.5)) slide(i, Math.floor(ai.rand() * m.rail.length));
      else rotate(i);
    });
  }

  shell.ready();
})();
