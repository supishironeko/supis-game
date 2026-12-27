/* Mahjong Naga - Campaign 50 level (5 babak, 5 bos) dengan ubin 3D semu Nusantara, susun mundur selalu bisa diselesaikan, dan ubin khusus Emas/Gembok/Kabut/Naga Liar. */
(function () {
  'use strict';

  /* ---------- Konstanta Kanvas & Tata Letak ---------- */
  const W = 480;
  const H = 660;
  const TOP_H = 58;
  const BOARD_X = 12;
  const BOARD_Y = 62;
  const BOARD_W = 456;
  const BOARD_H = 496;
  const STATUS_Y = 564;
  const STATUS_H = 28;
  const BTN_Y = 598;
  const BTN_H = 52;

  const HINT_BTN = { x: 12, y: BTN_Y, w: 146, h: BTN_H };
  const SHUFFLE_BTN = { x: 167, y: BTN_Y, w: 146, h: BTN_H };
  const INFO_BTN = { x: 322, y: BTN_Y, w: 146, h: BTN_H };

  const COMBO_WINDOW = 6.0; // detik batas waktu kombo beruntun
  const WILD_KIND = 20;

  const CHAPTERS = [
    null,
    { title: 'Pelataran Candi',  rule: 'Klasik 2-3 lapis dan kombo',      accent: '#e0b14c', banner: '#0f4738' },
    { title: 'Teluk Perahu',     rule: 'Ubin Emas 2x poin dan kombo',     accent: '#f5b700', banner: '#11435c' },
    { title: 'Hutan Giok',       rule: 'Ubin Gembok terbuka usai cocok',  accent: '#4ade80', banner: '#134a31' },
    { title: 'Puncak Awan',      rule: 'Naga Liar dan Ubin Kabut',        accent: '#7dd3fc', banner: '#29356e' },
    { title: 'Istana Naga Emas', rule: 'Semua ubin khusus di 4 lapis',    accent: '#ffd454', banner: '#421d3b' },
  ];

  const SYMBOL_NAMES = [
    'Bambu 1', 'Bambu 2', 'Bambu 3', 'Bambu 4',
    'Koin 1', 'Koin 2', 'Koin 3', 'Koin 4',
    'Ombak', 'Kerang', 'Bintang Laut', 'Jangkar',
    'Keris', 'Gunungan', 'Gong', 'Candi',
    'Melati', 'Anggrek', 'Kamboja', 'Naga Emas',
    'Naga Liar',
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* ---------- Pembangun & Validator 50 Layout Unik ---------- */
  function rectSlots(x0, y0, cols, rows, z) {
    const out = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out.push([x0 + c * 2, y0 + r * 2, z]);
      }
    }
    return out;
  }

  function hasOverlap(list, hx, hy, z) {
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s[2] === z && Math.abs(s[0] - hx) < 2 && Math.abs(s[1] - hy) < 2) return true;
    }
    return false;
  }

  function hasSupport(list, hx, hy, z) {
    if (z === 0) return true;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s[2] === z - 1 && Math.abs(s[0] - hx) < 2 && Math.abs(s[1] - hy) < 2) return true;
    }
    return false;
  }

  function buildSlots(rawLayers) {
    const out = [];
    for (let i = 0; i < rawLayers.length; i++) {
      const item = rawLayers[i];
      const hx = item[0];
      const hy = item[1];
      const z = item[2];
      if (hasOverlap(out, hx, hy, z)) continue;
      if (!hasSupport(out, hx, hy, z)) continue;
      out.push([hx, hy, z]);
    }
    // Pastikan genap: bila ganjil (seharusnya tidak terjadi), potong 1 slot lapisan tertinggi
    if (out.length % 2 === 1) {
      let bestIdx = out.length - 1;
      for (let i = 0; i < out.length; i++) {
        if (out[i][2] > out[bestIdx][2]) bestIdx = i;
      }
      out.splice(bestIdx, 1);
    }
    // Normalisasi ke sudut (0, 0) supaya rapi dan tanda tangan layout kanonik
    let minX = Infinity;
    let minY = Infinity;
    for (let i = 0; i < out.length; i++) {
      if (out[i][0] < minX) minX = out[i][0];
      if (out[i][1] < minY) minY = out[i][1];
    }
    for (let i = 0; i < out.length; i++) {
      out[i][0] -= minX;
      out[i][1] -= minY;
    }
    return out;
  }

  function layoutSignature(slots) {
    return slots
      .map((s) => s[2] + ':' + s[0] + ',' + s[1])
      .sort()
      .join('|');
  }

  // Helper membuat bentuk arsitektur berbasis masker 2D per lapis (x dalam 0..14, y dalam 0..12)
  function fromGrid(z, xOff, yOff, rows) {
    const out = [];
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        if (line[c] === '#') out.push([xOff + c * 2, yOff + r * 2, z]);
      }
    }
    return out;
  }

  function makeLayout(parts) {
    const merged = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      for (let j = 0; j < p.length; j++) merged.push(p[j]);
    }
    return buildSlots(merged);
  }

  /* ---------- 50 Layout Bangunan Unik (Semua Genap, Berpenyangga, Maks 8x7 Ubin) ---------- */
  const LAYOUTS = [];

  function sym(z, pairs) {
    const out = [];
    for (let i = 0; i < pairs.length; i++) out.push([pairs[i][0], pairs[i][1], z]);
    return out;
  }

  // --- BABAK 1: Pelataran Candi (Lv 1-10) ---
  // Lv 1: Pelataran Awal (24 ubin, simetris 3 lapis dengan 6 ubin bebas sejak awal!)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['.####.', '######', '.####.']),
    rectSlots(3, 1, 3, 2, 1),
    rectSlots(4, 1, 2, 2, 2),
  ]));

  // Lv 2: Teras Kembar (26 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['##..##', '######', '##..##']),
    sym(1, [[0, 0], [2, 0], [8, 0], [10, 0], [0, 4], [2, 4], [8, 4], [10, 4]]),
    sym(2, [[1, 0], [9, 0], [1, 4], [9, 4]]),
  ]));

  // Lv 3: Tangga Batu (28 ubin)
  LAYOUTS.push(makeLayout([
    rectSlots(0, 0, 4, 4, 0),
    rectSlots(1, 1, 4, 2, 1),
    rectSlots(2, 2, 2, 2, 2),
  ]));

  // Lv 4: Panggung Sawah (30 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['.####.', '######', '######', '.####.']),
    rectSlots(3, 2, 3, 2, 1),
    rectSlots(4, 2, 2, 2, 2),
  ]));

  // Lv 5: Gapura Kecil (32 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['######', '##..##', '##..##', '##..##']),
    sym(1, [[1, 0], [3, 0], [7, 0], [9, 0], [1, 2], [9, 2], [1, 4], [9, 4], [1, 6], [9, 6]]),
    sym(2, [[2, 0], [8, 0], [1, 3], [9, 3]]),
  ]));

  // Lv 6: Lentera Senja (34 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..##..', '.####.', '######', '.####.', '..##..']),
    fromGrid(1, 2, 2, ['.##.', '####', '.##.']),
    sym(1, [[0, 4], [10, 4]]),
    fromGrid(2, 3, 2, ['##', '##', '##']),
  ]));

  // Lv 7: Jembatan Candi (36 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['##..##', '######', '######', '##..##']),
    fromGrid(1, 0, 2, ['######', '######']),
    rectSlots(3, 3, 4, 1, 2),
  ]));

  // Lv 8: Menara Teratai (38 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['.####.', '######', '##..##', '######', '.####.']),
    fromGrid(1, 2, 2, ['####', '#..#', '####']),
    sym(2, [[3, 2], [7, 2], [3, 6], [7, 6]]),
  ]));

  // Lv 9: Benteng Pelataran (40 ubin)
  LAYOUTS.push(makeLayout([
    rectSlots(0, 0, 6, 4, 0),
    fromGrid(1, 1, 1, ['#####', '#...#', '#####']),
    sym(2, [[2, 1], [8, 1], [2, 5], [8, 5]]),
  ]));

  // Lv 10 (BOS BABAK 1): Candi Agung (44 ubin)
  LAYOUTS.push(makeLayout([
    rectSlots(0, 0, 6, 4, 0),
    fromGrid(1, 1, 1, ['.###.', '#####', '####.']),
    rectSlots(3, 2, 3, 2, 2),
    sym(3, [[4, 3], [6, 3]]),
  ]));

  // --- BABAK 2: Teluk Perahu (Lv 11-20) ---
  // Lv 11: Sampan Pagi (36 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..###..', '.#####.', '#######', '.#####.']),
    fromGrid(1, 2, 2, ['#####', '.###.']),
    fromGrid(2, 3, 2, ['####', '.##.']),
    sym(3, [[5, 2], [7, 2]]),
  ]));

  // Lv 12: Dermaga Emas (38 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['#######', '..###..', '..###..', '.#####.', '.####..']),
    fromGrid(1, 1, 0, ['######', '..##..', '..##..', '.####.']),
    sym(2, [[5, 0], [7, 0]]),
  ]));

  // Lv 13: Layar Terkembang (40 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['...##..', '..###..', '.####..', '######.', '.#####.']),
    fromGrid(1, 2, 2, ['.##..', '####.', '#####', '.###.']),
    sym(2, [[5, 4], [7, 4], [5, 6], [7, 6], [9, 6], [7, 8]]),
  ]));

  // Lv 14: Teluk Karang (42 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['.#####.', '##...##', '##...##', '##...##', '.#####.']),
    fromGrid(1, 1, 0, ['.####.', '#....#', '#....#', '#....#', '.####.']),
    sym(2, [[4, 0], [8, 0], [1, 4], [11, 4], [4, 8], [8, 8]]),
  ]));

  // Lv 15: Mercusuar Pantai (42 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..##..', '.####.', '.####.', '.####.', '######']),
    fromGrid(1, 2, 1, ['.##.', '####', '####', '####']),
    fromGrid(2, 3, 2, ['##', '##', '##']),
    sym(3, [[4, 3], [4, 5]]),
  ]));

  // Lv 16: Pulau Kembar (44 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['###.###', '###.###', '###.###', '###.###']),
    fromGrid(1, 1, 1, ['##..##', '##..##', '##..##']),
    sym(2, [[1, 1], [3, 3], [1, 5], [9, 1], [11, 3], [9, 5]]),
    sym(3, [[2, 2], [10, 2]]),
  ]));

  // Lv 17: Ombak Bergulung (46 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['####...', '######.', '.######', '######.', '####...']),
    fromGrid(1, 1, 1, ['####..', '.#####', '####..', '.###..']),
    sym(2, [[4, 2], [8, 2], [6, 4], [4, 6]]),
  ]));

  // Lv 18: Pelabuhan Rempah (48 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['######', '##..##', '######', '##..##', '######']),
    sym(1, [
      [1, 0], [3, 0], [5, 0], [7, 0], [9, 0],
      [1, 4], [3, 4], [5, 4], [7, 4], [9, 4],
      [1, 8], [3, 8], [7, 8], [9, 8],
      [1, 2], [9, 2], [1, 6], [9, 6],
    ]),
    sym(2, [[2, 0], [8, 0], [4, 4], [6, 4]]),
  ]));

  // Lv 19: Kapal Niaga (50 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..####..', '.######.', '########', '########', '.######.']),
    rectSlots(3, 2, 5, 2, 1),
    sym(1, [[5, 6], [9, 6]]),
    rectSlots(4, 3, 3, 2, 2),
  ]));

  // Lv 20 (BOS BABAK 2): Armada Pinisi (52 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['...##...', '..####..', '.######.', '########', '.######.', '..####..']),
    fromGrid(1, 3, 2, ['.###.', '#####', '#####', '.###.']),
    rectSlots(5, 4, 2, 2, 2),
    sym(3, [[6, 4], [6, 6]]),
  ]));

  // --- BABAK 3: Hutan Giok (Lv 21-30) ---
  // Lv 21: Rumpun Bambu (42 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['##.##.##', '##.##.##', '##.##.##', '##.##.##']),
    fromGrid(1, 0, 1, ['##.##.##', '##.##.##']),
    sym(2, [[1, 1], [1, 3], [7, 1], [7, 3], [13, 1], [13, 3]]),
  ]));

  // Lv 22: Lembah Hijau (44 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['##....##', '###..###', '########', '.######.', '..####..']),
    fromGrid(1, 1, 2, ['##..##', '######', '.####.']),
    sym(2, [[5, 4], [9, 4]]),
  ]));

  // Lv 23: Pohon Beringin (46 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['.######.', '########', '########', '..####..', '..####..']),
    fromGrid(1, 2, 1, ['######', '######', '..##..']),
    sym(2, [[6, 2], [8, 2]]),
  ]));

  // Lv 24: Jembatan Akar (48 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['###..###', '########', '########', '###..###']),
    fromGrid(1, 1, 2, ['#######', '#######']),
    rectSlots(3, 3, 4, 1, 2),
    sym(3, [[5, 3], [7, 3]]),
  ]));

  // Lv 25: Kuil Rimba (48 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['######', '######', '######', '######']),
    fromGrid(1, 1, 1, ['#####', '##.##', '#####']),
    rectSlots(2, 2, 4, 2, 2),
    sym(3, [[4, 3], [6, 3]]),
  ]));

  // Lv 26: Daun Teratai (50 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..####..', '.######.', '########', '########', '.######.']),
    fromGrid(1, 2, 2, ['.####.', '######', '.####.']),
    rectSlots(5, 4, 2, 2, 2),
  ]));

  // Lv 27: Tebing Giok (52 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['######..', '#######.', '########', '.#######', '..######']),
    fromGrid(1, 2, 1, ['####..', '#####.', '.#####']),
    rectSlots(5, 3, 2, 2, 2),
  ]));

  // Lv 28: Pagar Hutan (54 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['########', '##....##', '##.##.##', '##....##', '########']),
    sym(1, [
      [1, 0], [3, 0], [5, 0], [7, 0], [9, 0], [11, 0], [13, 0],
      [1, 8], [3, 8], [5, 8], [7, 8], [9, 8], [11, 8], [13, 8],
      [1, 4], [13, 4], [6, 4], [8, 4],
    ]),
    sym(2, [[2, 0], [12, 0], [2, 8], [12, 8], [6, 4], [8, 4]]),
  ]));

  // Lv 29: Altar Zamrud (56 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..####..', '..####..', '########', '########', '..####..', '..####..']),
    fromGrid(1, 4, 1, ['####', '####', '####', '####']),
    sym(1, [[1, 5], [13, 5]]),
    rectSlots(5, 3, 2, 2, 2),
    sym(3, [[6, 4], [6, 6]]),
  ]));

  // Lv 30 (BOS BABAK 3): Gerbang Giok (58 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['########', '########', '###..###', '###..###', '###..###']),
    fromGrid(1, 1, 1, ['######.', '##...##', '##...##', '##...##']),
    sym(2, [[2, 1], [4, 1], [10, 1], [12, 1]]),
    sym(3, [[3, 1], [11, 1]]),
  ]));

  // --- BABAK 4: Puncak Awan (Lv 31-40) ---
  // Lv 31: Awan Pertama (48 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['.##..##.', '########', '########', '.######.']),
    fromGrid(1, 1, 2, ['#######', '#######']),
    rectSlots(3, 3, 3, 2, 2),
    sym(3, [[4, 3], [6, 3]]),
  ]));

  // Lv 32: Sayap Rajawali (50 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['##....##', '###..###', '########', '.##..##.', '..####..']),
    fromGrid(1, 1, 1, ['#....#', '##..##', '######', '..##..']),
    fromGrid(2, 2, 3, ['##..##', '.####.']),
    sym(3, [[5, 5], [7, 5]]),
  ]));

  // Lv 33: Menara Langit (52 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..####..', '.######.', '.######.', '.######.', '########']),
    fromGrid(1, 3, 1, ['####', '####', '####', '####']),
    rectSlots(4, 3, 2, 2, 2),
    sym(3, [[5, 4], [5, 6]]),
  ]));

  // Lv 34: Tangga Awan (54 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['#####...', '######..', '.######.', '..######', '...#####']),
    fromGrid(1, 1, 1, ['####..', '.#####', '..####', '...###']),
    fromGrid(2, 3, 2, ['###.', '.###', '..##']),
    sym(3, [[6, 3], [8, 5]]),
  ]));

  // Lv 35: Cakra Angin (56 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..####..', '.##..##.', '##.##.##', '##.##.##', '.##..##.', '..####..']),
    sym(1, [
      [5, 0], [9, 0], [5, 10], [9, 10],
      [1, 4], [1, 6], [13, 4], [13, 6],
      [6, 4], [8, 4], [6, 6], [8, 6],
      [3, 2], [11, 2], [3, 8], [11, 8],
    ]),
    sym(2, [[6, 4], [8, 4], [6, 6], [8, 6], [1, 5], [13, 5], [5, 0], [9, 0], [5, 10], [9, 10]]),
    sym(3, [[7, 4], [7, 6]]),
  ]));

  // Lv 36: Jembatan Pelangi (58 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['.######.', '########', '##....##', '########', '.######.']),
    fromGrid(1, 2, 1, ['######', '#....#', '######', '.####.']),
    sym(2, [[3, 1], [5, 1], [9, 1], [11, 1], [5, 5], [9, 5]]),
    sym(3, [[4, 1], [10, 1]]),
  ]));

  // Lv 37: Puncak Halimun (60 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['###..###', '########', '########', '########', '.######.']),
    fromGrid(1, 1, 1, ['##...##', '#######', '#######']),
    sym(2, [[2, 2], [4, 2], [10, 2], [12, 2]]),
    sym(3, [[3, 2], [11, 2]]),
  ]));

  // Lv 38: Sayap Garuda (62 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['###..###', '########', '########', '.######.', '..####..', '...##...']),
    fromGrid(1, 1, 1, ['##...##', '#######', '.#####.', '..##...']),
    fromGrid(2, 3, 2, ['#####', '.###.']),
    sym(3, [[6, 2], [8, 2]]),
  ]));

  // Lv 39: Kubah Langit (64 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..####..', '.######.', '########', '########', '########', '.######.']),
    fromGrid(1, 2, 2, ['.####.', '######', '.####.']),
    rectSlots(4, 3, 4, 2, 2),
    sym(3, [[6, 4], [8, 4]]),
  ]));

  // Lv 40 (BOS BABAK 4): Mahkota Awan (66 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['#..##..#', '##.##.##', '########', '########', '########', '.######.']),
    fromGrid(1, 2, 2, ['######', '######', '.####.']),
    rectSlots(4, 4, 4, 2, 2),
    sym(3, [[6, 5], [8, 5]]),
  ]));

  // --- BABAK 5: Istana Naga Emas (Lv 41-50) ---
  // Lv 41: Gerbang Istana (56 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['########', '###..###', '###..###', '########', '##....##']),
    sym(1, [
      [1, 0], [3, 0], [5, 0], [9, 0], [11, 0], [13, 0],
      [1, 2], [13, 2], [1, 4], [13, 4],
      [1, 6], [3, 6], [5, 6], [9, 6], [11, 6], [13, 6],
    ]),
    sym(2, [[2, 0], [12, 0], [2, 6], [12, 6], [1, 3], [13, 3]]),
    sym(3, [[2, 0], [12, 0]]),
  ]));

  // Lv 42: Balai Agung (58 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['#######', '#######', '###.###', '#######', '#######']),
    fromGrid(1, 2, 1, ['#####', '#...#', '#...#', '#####']),
    sym(2, [[3, 1], [5, 1], [7, 1], [9, 1], [3, 7], [5, 7], [7, 7], [9, 7]]),
    sym(3, [[6, 1], [6, 7]]),
  ]));

  // Lv 43: Taman Naga (60 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['.######.', '########', '##.##.##', '##.##.##', '########', '.######.']),
    fromGrid(1, 1, 1, ['.#####.', '#..#..#', '#..#..#', '.#####.']),
    sym(2, [[4, 1], [6, 1], [8, 1], [4, 7], [6, 7], [8, 7]]),
    sym(3, [[6, 1], [6, 7]]),
  ]));

  // Lv 44: Menara Pusaka (62 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['###..###', '###..###', '########', '########', '###..###', '###..###']),
    fromGrid(1, 1, 2, ['#######', '#######']),
    sym(2, [[2, 3], [4, 3], [6, 3], [8, 3], [10, 3], [12, 3]]),
    sym(3, [[5, 3], [9, 3]]),
  ]));

  // Lv 45: Benteng Kerajaan (64 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['########', '########', '##.##.##', '########', '########']),
    fromGrid(1, 1, 1, ['#######', '#.....#', '#######']),
    sym(2, [[2, 1], [4, 1], [10, 1], [12, 1], [2, 5], [4, 5], [10, 5], [12, 5]]),
    sym(3, [[3, 1], [11, 5]]),
  ]));

  // Lv 46: Jembatan Emas (64 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['##....##', '########', '########', '########', '########', '##....##']),
    fromGrid(1, 2, 2, ['######', '######', '.####.']),
    rectSlots(4, 3, 3, 2, 2),
    sym(3, [[5, 4], [7, 4]]),
  ]));

  // Lv 47: Singgasana Timur (66 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['########', '########', '########', '########', '.######.']),
    rectSlots(1, 1, 6, 3, 1),
    rectSlots(2, 2, 4, 2, 2),
    sym(3, [[4, 3], [6, 3]]),
  ]));

  // Lv 48: Candi Naga (68 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['.######.', '########', '########', '########', '########', '.######.']),
    rectSlots(2, 2, 6, 2, 1),
    sym(1, [[4, 6], [6, 6], [8, 6], [10, 6]]),
    rectSlots(4, 3, 3, 2, 2),
    sym(3, [[5, 4], [7, 4]]),
  ]));

  // Lv 49: Naga Meliuk (70 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['########', '########', '########', '########', '########']),
    rectSlots(1, 1, 6, 3, 1),
    rectSlots(2, 2, 4, 2, 2),
    sym(3, [[3, 2], [5, 2], [7, 2], [9, 2]]),
  ]));

  // Lv 50 (BOS AKHIR BABAK 5): Naga Emas Abadi (72 ubin)
  LAYOUTS.push(makeLayout([
    fromGrid(0, 0, 0, ['..####..', '########', '########', '########', '########', '.######.']),
    rectSlots(2, 2, 6, 3, 1),
    rectSlots(4, 3, 4, 2, 2),
    sym(3, [[5, 4], [7, 4], [9, 4], [7, 2]]),
  ]));

  /* ---------- Definisi 50 Level Campaign ---------- */
  const LEVEL_META = [
    // Babak 1 (1-10)
    { name: 'Pelataran Awal',    goal: 'Pasangkan dua ubin bebas bersimbol sama untuk membongkar candi kecil.' },
    { name: 'Teras Kembar',      goal: 'Bongkar dua menara kembar sambil menjaga rantai kombo beruntun.' },
    { name: 'Tangga Batu',       goal: 'Prioritaskan lapisan atas agar ubin di bawahnya segera terbuka.' },
    { name: 'Panggung Sawah',    goal: 'Bongkar undakan sawah dan raih pengali kombo hingga x5.' },
    { name: 'Gapura Kecil',      goal: 'Cari pasangan di dua tiang gapura sebelum menembus bagian tengah.' },
    { name: 'Lentera Senja',     goal: 'Susunan lentera berlian 3 lapis. Gunakan Petunjuk bila perlu.' },
    { name: 'Jembatan Candi',    goal: 'Buka jembatan tengah yang menopang ubin di sisi kiri dan kanan.' },
    { name: 'Menara Teratai',    goal: 'Kelopak teratai berongga menuntut urutan bongkar yang cermat.' },
    { name: 'Benteng Pelataran', goal: 'Runtuhkan dinding benteng 40 ubin tanpa memakai kocok.' },
    { name: 'Candi Agung',       goal: 'BOS BABAK 1: Bongkar puncak Candi Agung 4 lapis untuk menaklukkan babak pertama.' },
    // Babak 2 (11-20)
    { name: 'Sampan Pagi',       goal: 'Ubin Emas hadir! Pasangkannya untuk poin 2x dan isi penuh bar kombo.' },
    { name: 'Dermaga Emas',      goal: 'Kejar Ubin Emas di ujung dermaga untuk lonjakan skor cepat.' },
    { name: 'Layar Terkembang',  goal: 'Bongkar layar kapal 3 lapis sebelum menyapu bagian lambung.' },
    { name: 'Teluk Karang',      goal: 'Dua sisi karang melengkung menyimpan pasangan emas berharga.' },
    { name: 'Mercusuar Pantai',  goal: 'Menara 4 lapis menjulang. Runtuhkan puncak mercusuar lebih dulu.' },
    { name: 'Pulau Kembar',      goal: 'Kelola ritme antara dua pulau ubin agar kombo tidak putus.' },
    { name: 'Ombak Bergulung',   goal: 'Pola ombak diagonal membuka banyak jalur sekaligus bila dibongkar tepat.' },
    { name: 'Pelabuhan Rempah',  goal: 'Tiga koridor pelabuhan penuh tumpukan. Cari pasangan di tepi luar.' },
    { name: 'Kapal Niaga',       goal: '50 ubin megah dengan banyak pasangan emas menunggu di geladak.' },
    { name: 'Armada Pinisi',     goal: 'BOS BABAK 2: Taklukkan bangunan 4 lapis Armada Pinisi dan raih panji teluk.' },
    // Babak 3 (21-30)
    { name: 'Rumpun Bambu',      goal: 'Ubin Gembok hadir! Pasangkan ubin biasa untuk membuka rantai gembok.' },
    { name: 'Lembah Hijau',      goal: 'Buka dua gembok di dasar lembah dengan membongkar sisi atas dulu.' },
    { name: 'Pohon Beringin',    goal: 'Tajuk beringin rimbun menutupi ubin emas. Jaga kombo saat gembok terbuka.' },
    { name: 'Jembatan Akar',     goal: 'Susunan 4 lapis di atas jembatan akar. Rencanakan pembuka gembok.' },
    { name: 'Kuil Rimba',        goal: 'Bongkar puncak Kuil Rimba agar ubin bergembok di bawah segera bebas.' },
    { name: 'Daun Teratai',      goal: 'Susunan lebar berpasangan emas dan gembok di tengah kolam giok.' },
    { name: 'Tebing Giok',       goal: 'Undakan tebing miring menyimpan pasangan emas di balik gembok.' },
    { name: 'Pagar Hutan',       goal: 'Bingkai hutan giok 54 ubin dengan 3 pasang gembok pelindung.' },
    { name: 'Altar Zamrud',      goal: 'Altar salib 4 lapis menguji ketelitian sebelum gerbang bos.' },
    { name: 'Gerbang Giok',      goal: 'BOS BABAK 3: Buka seluruh gembok raksasa dan runtuhkan Gerbang Giok.' },
    // Babak 4 (31-40)
    { name: 'Awan Pertama',      goal: 'Naga Liar dan Ubin Kabut hadir! Naga Liar cocok dengan ubin lain.' },
    { name: 'Sayap Rajawali',    goal: 'Ubin Kabut terbuka jelas begitu bebas. Sapu lapisan sayap atas.' },
    { name: 'Menara Langit',     goal: 'Gunakan Naga Liar di saat genting untuk menyambung kombo panjang.' },
    { name: 'Tangga Awan',       goal: 'Tangga berliku 4 lapis diselimuti kabut tipis di lapisan bawah.' },
    { name: 'Cakra Angin',       goal: 'Roda cakra 56 ubin memadukan Naga Liar, kabut, dan gembok.' },
    { name: 'Jembatan Pelangi',  goal: 'Bongkar lengkung pelangi sambil menyingkap ubin kabut satu per satu.' },
    { name: 'Puncak Halimun',    goal: 'Dua puncak awan 60 ubin menanti strategi bongkar tercepatmu.' },
    { name: 'Sayap Garuda',      goal: 'Rentangan sayap 62 ubin dengan kombo emas dan Naga Liar ganda.' },
    { name: 'Kubah Langit',      goal: 'Kubah megah 4 lapis penuh ubin kabut di bagian inti.' },
    { name: 'Mahkota Awan',      goal: 'BOS BABAK 4: Rebut puncak Mahkota Awan 66 ubin untuk menuju istana.' },
    // Babak 5 (41-50)
    { name: 'Gerbang Istana',    goal: 'Selamat datang di Babak 5! Semua ubin khusus aktif di gerbang istana.' },
    { name: 'Balai Agung',       goal: 'Aula megah berkolom 58 ubin dengan gembok bertingkat.' },
    { name: 'Taman Naga',        goal: 'Pola taman 60 ubin penuh emas, kabut, dan Naga Liar.' },
    { name: 'Menara Pusaka',     goal: 'Bongkar menara kembar 62 ubin sambil menjaga kombo x5.' },
    { name: 'Benteng Kerajaan',  goal: 'Empat sudut benteng mengunci ubin pusaka di lapisan dasar.' },
    { name: 'Jembatan Emas',     goal: '64 ubin istana emas menuntut kecepatan dan ketepatan penuh.' },
    { name: 'Singgasana Timur',  goal: 'Tahta berundak 66 ubin dengan gembok dan kabut rapat.' },
    { name: 'Candi Naga',        goal: 'Candi raksasa 68 ubin di jantung Istana Naga Emas.' },
    { name: 'Naga Meliuk',       goal: '70 ubin megah di ambang puncak. Pertahankan ritme tanpa kocok.' },
    { name: 'Naga Emas Abadi',   goal: 'BOS AKHIR: Bongkar 72 ubin Naga Emas Abadi untuk menuntaskan Mahjong Naga!' },
  ];

  const campaign = LEVEL_META.map((meta, idx) => {
    const level = idx + 1;
    const chapter = Math.ceil(level / 10);
    const isBoss = level % 10 === 0;
    const slots = LAYOUTS[idx];
    const totalPairs = slots.length / 2;

    const kindCount = Math.min(20, 8 + Math.floor(idx / 3));
    const goldPairs = chapter >= 2 ? Math.min(5, 1 + Math.floor((level - 10) / 8) + (isBoss ? 1 : 0)) : 0;
    const lockPairs = chapter >= 3 ? Math.min(4, 1 + Math.floor((level - 20) / 10) + (isBoss ? 1 : 0)) : 0;
    const lockSteps = chapter >= 5 ? 3 : 2;
    const wildPairs = chapter >= 4 ? (level >= 37 ? 2 : 1) : 0;
    const mistTiles = chapter >= 4 ? Math.min(12, 4 + Math.floor((level - 30) / 2)) : 0;
    const parSec = Math.round(totalPairs * 3.4 + (isBoss ? 18 : 10));

    return {
      level,
      chapter,
      isBoss,
      name: meta.name,
      goal: meta.goal,
      slots,
      kindCount,
      goldPairs,
      lockPairs,
      lockSteps,
      wildPairs,
      mistTiles,
      hintsMax: 3,
      shufflesMax: 2,
      parSec,
    };
  });

  /* ---------- Aturan Geometri Bebas (Standar Mahjong Solitaire Setengah-Grid) ---------- */
  function isSlotFreeInList(slot, activeList) {
    let blockedLeft = false;
    let blockedRight = false;
    const hx = slot.hx;
    const hy = slot.hy;
    const z = slot.z;

    for (let i = 0; i < activeList.length; i++) {
      const o = activeList[i];
      if (o === slot || o.removed) continue;
      if (o.z > z) {
        if (Math.abs(o.hx - hx) < 2 && Math.abs(o.hy - hy) < 2) return false;
      } else if (o.z === z && Math.abs(o.hy - hy) < 2) {
        if (o.hx === hx - 2) blockedLeft = true;
        else if (o.hx === hx + 2) blockedRight = true;
        if (blockedLeft && blockedRight) return false;
      }
    }
    return true;
  }

  /* ---------- Susun Mundur Dijamin 100% Bisa Diselesaikan ---------- */
  function buildReverseOrder(slots) {
    // Kembalikan array pasangan [slotA, slotB] berurutan dari langkah solusi 0..M-1
    // Menggunakan Math.random() agar variasi acak gameplay identik saat Battle seed!
    const n = slots.length;
    let avgX = 0;
    let avgY = 0;
    for (let i = 0; i < n; i++) {
      avgX += slots[i].hx;
      avgY += slots[i].hy;
    }
    avgX /= Math.max(1, n);
    avgY /= Math.max(1, n);

    for (let attempt = 0; attempt < 36; attempt++) {
      const rem = slots.slice();
      const pairs = [];
      let stuck = false;

      while (rem.length > 0) {
        const free = [];
        for (let i = 0; i < rem.length; i++) {
          if (isSlotFreeInList(rem[i], rem)) free.push(rem[i]);
        }
        if (free.length < 2) {
          stuck = true;
          break;
        }
        // Pilih 2 slot bebas secara acak (dengan preferensi ringan pada lapisan atas agar jarang buntu)
        const pickOne = (pool) => {
          let totalW = 0;
          const weights = [];
          for (let i = 0; i < pool.length; i++) {
            const s = pool[i];
            const dist = Math.abs(s.hx - avgX) * 0.12 + Math.abs(s.hy - avgY) * 0.05;
            const w = 1 + s.z * 2.2 + dist;
            weights.push(w);
            totalW += w;
          }
          let r = Math.random() * totalW;
          for (let i = 0; i < pool.length; i++) {
            r -= weights[i];
            if (r <= 0) return i;
          }
          return pool.length - 1;
        };

        const idxA = pickOne(free);
        const a = free.splice(idxA, 1)[0];
        const idxB = pickOne(free);
        const b = free[idxB];

        pairs.push([a, b]);
        rem.splice(rem.indexOf(a), 1);
        rem.splice(rem.indexOf(b), 1);
      }

      if (!stuck && pairs.length * 2 === n) return pairs;
    }

    // Fallback deterministik: selalu ambil z tertinggi & sisi paling luar
    const rem = slots.slice();
    const pairs = [];
    let valid = true;
    while (rem.length > 0) {
      const free = [];
      for (let i = 0; i < rem.length; i++) {
        if (isSlotFreeInList(rem[i], rem)) free.push(rem[i]);
      }
      free.sort((a, b) => {
        if (b.z !== a.z) return b.z - a.z;
        const da = Math.abs(a.hx - avgX) * 2 + Math.abs(a.hy - avgY);
        const db = Math.abs(b.hx - avgX) * 2 + Math.abs(b.hy - avgY);
        if (db !== da) return db - da;
        return a.hx - b.hx;
      });
      if (free.length < 2) {
        valid = false;
        const a = rem.pop();
        const b = rem.pop();
        pairs.push([a, b]);
      } else {
        const a = free[0];
        const b = free[1];
        pairs.push([a, b]);
        rem.splice(rem.indexOf(a), 1);
        rem.splice(rem.indexOf(b), 1);
      }
    }
    pairs.valid = valid;
    return pairs;
  }

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /* ---------- Mesin Papan Murni (Bisa Diuji Penuh di Node Tanpa DOM/Canvas) ---------- */
  function createBoard(levelDef, onEvent) {
    const emit = onEvent || function () {};
    const slotObjs = levelDef.slots.map((s, id) => ({
      id,
      hx: s[0],
      hy: s[1],
      z: s[2],
      kind: 0,
      special: null,
      lockCount: 0,
      removed: false,
    }));

    const orderedPairs = buildReverseOrder(slotObjs);
    const totalPairs = orderedPairs.length;

    // Siapkan kolam simbol (20 simbol Nusantara kontras)
    const pool = [];
    for (let k = 0; k < 20; k++) pool.push(k);
    shuffleArray(pool);
    const activeKinds = pool.slice(0, Math.min(20, levelDef.kindCount));

    // Tentukan pasangan khusus: wild, gold, lock
    const pairKinds = [];
    const maxWild = totalPairs >= 2 ? Math.max(1, Math.floor(totalPairs / 4)) : 0;
    const wildCount = Math.min(levelDef.wildPairs || 0, maxWild);
    for (let i = 0; i < wildCount; i++) {
      pairKinds.push({ kind: WILD_KIND, special: 'wild' });
    }
    for (let i = wildCount; i < totalPairs; i++) {
      const k = activeKinds[(i - wildCount) % activeKinds.length];
      pairKinds.push({ kind: k, special: null });
    }
    shuffleArray(pairKinds);

    // Tetapkan Ubin Emas pada pasangan biasa
    let goldToPlace = Math.min(levelDef.goldPairs || 0, totalPairs - wildCount);
    for (let i = 0; i < pairKinds.length && goldToPlace > 0; i++) {
      if (pairKinds[i].special === null) {
        pairKinds[i].special = 'gold';
        goldToPlace--;
      }
    }

    // Tetapkan simbol ke orderedPairs (urutan solusi 0..M-1)
    for (let i = 0; i < totalPairs; i++) {
      const [a, b] = orderedPairs[i];
      const spec = pairKinds[i];
      a.kind = spec.kind;
      b.kind = spec.kind;
      a.special = spec.special;
      b.special = spec.special;
    }

    // Tetapkan Ubin Gembok HANYA pada pasangan indeks >= lockSteps + 1 (dijamin 100% terbuka sebelum giliran mereka!)
    const lockSteps = levelDef.lockSteps || 2;
    let locksToPlace = levelDef.lockPairs || 0;
    const lockCandidates = [];
    for (let i = lockSteps + 1; i < totalPairs; i++) {
      const [a, b] = orderedPairs[i];
      if (a.special === null && b.special === null) lockCandidates.push(i);
    }
    shuffleArray(lockCandidates);
    for (let i = 0; i < lockCandidates.length && locksToPlace > 0; i++) {
      const [a, b] = orderedPairs[lockCandidates[i]];
      a.lockCount = lockSteps;
      b.lockCount = lockSteps;
      a.special = 'lock';
      b.special = 'lock';
      locksToPlace--;
    }

    // Tetapkan Ubin Kabut pada ubin yang awalnya belum bebas (tidak memengaruhi solvability!)
    if (levelDef.mistTiles > 0) {
      const mistPool = [];
      for (let i = 0; i < slotObjs.length; i++) {
        const t = slotObjs[i];
        if (t.special === null && !isSlotFreeInList(t, slotObjs)) {
          mistPool.push(t);
        }
      }
      shuffleArray(mistPool);
      const count = Math.min(levelDef.mistTiles, mistPool.length);
      for (let i = 0; i < count; i++) {
        mistPool[i].special = 'mist';
      }
    }

    const board = {
      levelDef,
      tiles: slotObjs,
      solution: orderedPairs.map(([a, b]) => [a.id, b.id]),
      remaining: slotObjs.length,
      pairsCleared: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      comboTimer: 0,
      elapsed: 0,
      hintsLeft: levelDef.hintsMax,
      shufflesLeft: levelDef.shufflesMax,
      hintsUsed: 0,
      shufflesUsed: 0,
      selectedId: -1,
      hintPair: null,
      done: false,
      result: null,
      stars: 0,
      statusText: 'Ketuk 2 ubin bebas bersimbol sama',

      getTile(id) {
        return id >= 0 && id < this.tiles.length ? this.tiles[id] : null;
      },

      isFree(tile) {
        if (!tile || tile.removed || tile.lockCount > 0) return false;
        return isSlotFreeInList(tile, this.tiles);
      },

      getFreeTiles() {
        const out = [];
        for (let i = 0; i < this.tiles.length; i++) {
          if (this.isFree(this.tiles[i])) out.push(this.tiles[i]);
        }
        return out;
      },

      getParityInfo() {
        const counts = new Map();
        let wildCountNow = 0;
        for (let i = 0; i < this.tiles.length; i++) {
          const t = this.tiles[i];
          if (t.removed) continue;
          if (t.kind === WILD_KIND) {
            wildCountNow++;
          } else {
            counts.set(t.kind, (counts.get(t.kind) || 0) + 1);
          }
        }
        let oddCount = 0;
        counts.forEach((v) => {
          if (v % 2 === 1) oddCount++;
        });
        return { counts, wildCount: wildCountNow, oddCount };
      },

      canMatch(a, b, parityCache) {
        if (!a || !b || a.id === b.id) return false;
        if (!this.isFree(a) || !this.isFree(b)) return false;
        if (a.kind !== WILD_KIND && b.kind !== WILD_KIND) {
          return a.kind === b.kind;
        }
        const info = parityCache || this.getParityInfo();
        if (a.kind === WILD_KIND && b.kind === WILD_KIND) {
          return info.oddCount <= info.wildCount - 2;
        }
        const other = a.kind === WILD_KIND ? b : a;
        const c = info.counts.get(other.kind) || 0;
        if (c % 2 === 1) return true; // Menyelesaikan utang simbol ganjil!
        return info.oddCount <= info.wildCount - 2;
      },

      findFreePairs() {
        const free = this.getFreeTiles();
        const parity = this.getParityInfo();
        const pairs = [];
        for (let i = 0; i < free.length; i++) {
          for (let j = i + 1; j < free.length; j++) {
            if (this.canMatch(free[i], free[j], parity)) {
              pairs.push([free[i], free[j]]);
            }
          }
        }
        return pairs;
      },

      // Berapa banyak ubin lain yang terbuka setelah pasangan [a, b] dihapus (cek tetangga lokal saja -> super cepat!)
      countUnlocksIfRemoved(a, b) {
        const near = [];
        for (let i = 0; i < this.tiles.length; i++) {
          const t = this.tiles[i];
          if (t === a || t === b || t.removed || t.lockCount > 0) continue;
          const nearA = Math.abs(t.hx - a.hx) <= 2 && Math.abs(t.hy - a.hy) <= 2 && t.z <= a.z;
          const nearB = Math.abs(t.hx - b.hx) <= 2 && Math.abs(t.hy - b.hy) <= 2 && t.z <= b.z;
          if (nearA || nearB) near.push(t);
        }
        let before = 0;
        for (let i = 0; i < near.length; i++) {
          if (isSlotFreeInList(near[i], this.tiles)) before++;
        }
        a.removed = true;
        b.removed = true;
        let after = 0;
        for (let i = 0; i < near.length; i++) {
          if (isSlotFreeInList(near[i], this.tiles)) after++;
        }
        a.removed = false;
        b.removed = false;
        return after - before;
      },

      chooseBestPair(randFn, skill) {
        const pairs = this.findFreePairs();
        if (pairs.length === 0) return null;
        if (pairs.length === 1) return pairs[0];
        const sk = skill !== undefined ? skill : 1;
        const rnd = randFn || Math.random;

        if (sk < 0.99 && rnd() > sk) {
          return pairs[Math.floor(rnd() * pairs.length)];
        }

        let best = pairs[0];
        let bestScore = -1e9;
        for (let i = 0; i < pairs.length; i++) {
          const [a, b] = pairs[i];
          let sc = (a.z + b.z) * 14;
          sc += this.countUnlocksIfRemoved(a, b) * 12;
          if (a.special === 'gold' || b.special === 'gold') sc += 18;
          // Simpan Naga Liar kalau masih banyak ubin, kecuali membuka banyak ubin atau menyamakan ganjil
          if (a.kind === WILD_KIND || b.kind === WILD_KIND) {
            sc -= this.remaining > 14 ? 8 : -10;
          }
          sc += rnd() * 2;
          if (sc > bestScore) {
            bestScore = sc;
            best = pairs[i];
          }
        }
        return best;
      },

      selectTile(id) {
        if (this.done) return { ok: false, reason: 'done' };
        const t = this.getTile(id);
        if (!t || t.removed) return { ok: false, reason: 'missing' };
        if (t.lockCount > 0) {
          this.statusText = 'Tergembok! Cocokkan ' + t.lockCount + ' pasang lagi';
          emit('blocked', { tile: t, reason: 'locked' });
          return { ok: false, reason: 'locked' };
        }
        if (!this.isFree(t)) {
          this.statusText = 'Ubin terhimpit atau tertindih di atasnya';
          emit('blocked', { tile: t, reason: 'blocked' });
          return { ok: false, reason: 'blocked' };
        }

        if (this.selectedId === id) {
          this.selectedId = -1;
          this.statusText = 'Pilihan dibatalkan';
          emit('deselect', { tile: t });
          return { ok: true, action: 'deselect' };
        }

        if (this.selectedId < 0) {
          this.selectedId = id;
          const label = SYMBOL_NAMES[t.kind] || 'Ubin';
          this.statusText = t.kind === WILD_KIND
            ? 'Naga Liar dipilih: cocokkan dengan ubin bebas lain'
            : label + ' dipilih: ketuk pasangannya';
          emit('select', { tile: t });
          return { ok: true, action: 'select' };
        }

        const prev = this.getTile(this.selectedId);
        if (this.canMatch(prev, t)) {
          return this.matchPair(prev.id, t.id);
        }

        // Jika tidak cocok, pindahkan pilihan ke ubin baru secara mulus (hemat 1 klik di HP!)
        this.selectedId = id;
        const label = SYMBOL_NAMES[t.kind] || 'Ubin';
        this.statusText = 'Berbeda simbol. Kini memilih ' + label;
        emit('mismatch', { a: prev, b: t });
        return { ok: true, action: 'switch' };
      },

      matchPair(idA, idB) {
        const a = this.getTile(idA);
        const b = this.getTile(idB);
        if (!this.canMatch(a, b)) return { ok: false, reason: 'invalid' };

        a.removed = true;
        b.removed = true;
        this.selectedId = -1;
        this.hintPair = null;
        this.remaining -= 2;
        this.pairsCleared += 1;

        if (this.comboTimer > 0) {
          this.combo = Math.min(5, this.combo + 1);
        } else {
          this.combo = 1;
        }
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        this.comboTimer = COMBO_WINDOW;

        const isGold = a.special === 'gold' || b.special === 'gold';
        const isWild = a.kind === WILD_KIND || b.kind === WILD_KIND;
        const mult = 1 + 0.3 * (this.combo - 1);
        const base = isGold ? 70 : 35;
        const wildBonus = isWild ? 30 : 0;

        // Kurangi hitungan gembok di semua ubin terkunci
        const unlocked = [];
        for (let i = 0; i < this.tiles.length; i++) {
          const t = this.tiles[i];
          if (!t.removed && t.lockCount > 0) {
            t.lockCount -= 1;
            if (t.lockCount === 0) unlocked.push(t);
          }
        }
        const unlockBonus = unlocked.length * 25;
        const pts = Math.round(base * mult) + wildBonus + unlockBonus;
        this.score += pts;

        if (unlocked.length > 0) {
          this.statusText = 'Gembok terbuka! +' + pts + ' (Kombo x' + this.combo + ')';
        } else if (isGold) {
          this.statusText = 'Ubin Emas 2x! +' + pts + ' (Kombo x' + this.combo + ')';
        } else if (isWild) {
          this.statusText = 'Naga Liar! +' + pts + ' (Kombo x' + this.combo + ')';
        } else if (this.combo >= 2) {
          this.statusText = 'Kombo x' + this.combo + '! +' + pts + ' poin';
        } else {
          this.statusText = 'Cocok! +' + pts + ' poin';
        }

        emit('match', { a, b, pts, combo: this.combo, isGold, isWild, unlocked });

        if (this.remaining === 0) {
          this.finishWin();
          return { ok: true, action: 'win', pts };
        }

        const nextPairs = this.findFreePairs();
        if (nextPairs.length === 0) {
          this.statusText = 'Buntu! Tekan Kocok [K] untuk menyusun ulang';
          emit('stuck', {});
        }
        return { ok: true, action: 'match', pts, unlocked: unlocked.length };
      },

      finishWin() {
        if (this.done) return;
        this.done = true;
        this.result = 'win';

        // Bonus tuntas & kecepatan dirancang agar skor menang di kisaran 1.800 - 3.600 (15 - 30 gold)
        const clearBonus = 680 + this.levelDef.level * 10;
        const speedRatio = clamp(1 - this.elapsed / (this.levelDef.parSec * 1.6), 0, 1);
        const speedBonus = Math.round(speedRatio * 380);
        const cleanBonus = this.shufflesUsed === 0 ? 150 : 0;
        this.score += clearBonus + speedBonus + cleanBonus;

        let stars = 1;
        if (this.shufflesUsed <= 1 && this.elapsed <= this.levelDef.parSec * 1.45) stars = 2;
        if (this.shufflesUsed === 0 && this.hintsUsed <= 1 && this.elapsed <= this.levelDef.parSec * 1.1 && this.maxCombo >= 2) {
          stars = 3;
        }
        this.stars = stars;
        this.statusText = 'Bangunan tuntas! ' + stars + ' bintang';
        emit('win', { score: this.score, stars, clearBonus, speedBonus, cleanBonus });
      },

      useHint() {
        if (this.done) return false;
        if (this.hintsLeft <= 0) {
          this.statusText = 'Petunjuk sudah habis';
          emit('blocked', { reason: 'no_hint' });
          return false;
        }
        const pair = this.chooseBestPair(() => 0.5, 1);
        if (!pair) {
          this.statusText = 'Tidak ada pasangan bebas. Tekan Kocok [K]!';
          emit('stuck', {});
          return false;
        }
        this.hintsLeft -= 1;
        this.hintsUsed += 1;
        this.score = Math.max(0, this.score - 25);
        this.hintPair = [pair[0].id, pair[1].id];
        this.statusText = 'Petunjuk: pasangkan ' + SYMBOL_NAMES[pair[0].kind] + ' yang berkilau';
        emit('hint', { a: pair[0], b: pair[1] });
        return true;
      },

      shuffleBoard() {
        if (this.done) return false;
        const pairsNow = this.findFreePairs();
        const isEmergency = pairsNow.length === 0 && this.shufflesLeft <= 0;
        if (this.shufflesLeft <= 0 && !isEmergency) {
          this.statusText = 'Kocok habis (Kocok Darurat muncul bila buntu)';
          emit('blocked', { reason: 'no_shuffle' });
          return false;
        }

        const active = [];
        for (let i = 0; i < this.tiles.length; i++) {
          if (!this.tiles[i].removed) active.push(this.tiles[i]);
        }
        if (active.length < 2) return false;

        // Kelompokkan simbol & properti aktif ke pasangan valid yang menghormati paritas wild
        const byKind = new Map();
        const wilds = [];
        for (let i = 0; i < active.length; i++) {
          const t = active[i];
          const token = { kind: t.kind, special: t.special, lockCount: t.lockCount };
          if (t.kind === WILD_KIND) wilds.push(token);
          else {
            if (!byKind.has(t.kind)) byKind.set(t.kind, []);
            byKind.get(t.kind).push(token);
          }
        }

        const validPairs = [];
        const odds = [];
        byKind.forEach((list) => {
          while (list.length >= 2) {
            validPairs.push([list.pop(), list.pop()]);
          }
          if (list.length === 1) odds.push(list.pop());
        });
        while (odds.length > 0 && wilds.length > 0) {
          validPairs.push([odds.pop(), wilds.pop()]);
        }
        while (wilds.length >= 2) {
          validPairs.push([wilds.pop(), wilds.pop()]);
        }
        // Fallback paritas (tidak pernah terpanggil bila invariant terjaga)
        while (odds.length >= 2) {
          const x = odds.pop();
          const y = odds.pop();
          y.kind = x.kind;
          validPairs.push([x, y]);
        }

        // Urutkan pasangan: pasangan tak tergembok di awal, tergembok di belakang agar terjamin terbuka!
        const unlockedPairs = [];
        const lockedPairs = [];
        for (let i = 0; i < validPairs.length; i++) {
          const [p1, p2] = validPairs[i];
          if (p1.lockCount > 0 || p2.lockCount > 0) lockedPairs.push(validPairs[i]);
          else unlockedPairs.push(validPairs[i]);
        }
        shuffleArray(unlockedPairs);
        shuffleArray(lockedPairs);
        const arranged = unlockedPairs.concat(lockedPairs);

        // Bangkitkan urutan susun mundur baru untuk slot yang masih aktif!
        let revPairs = buildReverseOrder(active);
        // Bila sisa ubin membentuk menara vertikal tunggal (geometri tak mungkin dibongkar),
        // ratakan posisi sisa ubin ke slot dasar z=0 dari layout level agar 100% bisa diselesaikan!
        if (revPairs.valid === false) {
          const baseSlots = this.levelDef.slots.filter((s) => s[2] === 0);
          const extraSlots = this.levelDef.slots.filter((s) => s[2] > 0);
          const poolSlots = baseSlots.concat(extraSlots);
          for (let i = 0; i < active.length && i < poolSlots.length; i++) {
            active[i].hx = poolSlots[i][0];
            active[i].hy = poolSlots[i][1];
            active[i].z = poolSlots[i][2];
          }
          revPairs = buildReverseOrder(active);
        }
        for (let i = 0; i < revPairs.length; i++) {
          const [slotA, slotB] = revPairs[i];
          const [tokA, tokB] = arranged[i];
          slotA.kind = tokA.kind;
          slotA.special = tokA.special;
          slotA.lockCount = Math.min(tokA.lockCount, i); // jaminan terbuka!
          slotB.kind = tokB.kind;
          slotB.special = tokB.special;
          slotB.lockCount = Math.min(tokB.lockCount, i);
        }

        this.solution = revPairs.map(([a, b]) => [a.id, b.id]);
        if (this.shufflesLeft > 0) this.shufflesLeft -= 1;
        this.shufflesUsed += 1;
        this.score = Math.max(0, this.score - (isEmergency ? 80 : 50));
        this.selectedId = -1;
        this.hintPair = null;
        this.combo = 0;
        this.comboTimer = 0;
        this.statusText = isEmergency ? 'Kocok Darurat! Pasangan baru siap' : 'Ubin dikocok ulang! Pasangan baru siap';
        emit('shuffle', { isEmergency });
        return true;
      },

      update(dt) {
        if (this.done) return;
        this.elapsed += dt;
        if (this.comboTimer > 0) {
          this.comboTimer = Math.max(0, this.comboTimer - dt);
          if (this.comboTimer === 0) this.combo = 0;
        }
      },
    };

    return board;
  }

  /* ---------- Antarmuka ---------- */
  const Supis = window.Supis;

  // Efek suara khas Mahjong Naga (ketukan gading, pentatonik naik, koin emas, gembok, kocok)
  Supis.sound.define({
    'mn-select':   [['noise', 2800, 1400, 0.03, 0.24, 0], ['triangle', 740, 880, 0.06, 0.2, 0]],
    'mn-deselect': [['triangle', 580, 440, 0.05, 0.16, 0]],
    'mn-match':    [['noise', 3400, 1800, 0.035, 0.26, 0], ['triangle', 523, 659, 0.08, 0.24, 0], ['sine', 784, 1047, 0.14, 0.2, 0.05]],
    'mn-gold':     [['triangle', 880, 1319, 0.09, 0.24, 0], ['sine', 1568, 2093, 0.22, 0.2, 0.07]],
    'mn-unlock':   [['noise', 4200, 2200, 0.04, 0.26, 0], ['square', 659, 988, 0.09, 0.12, 0.03], ['sine', 1319, 1319, 0.16, 0.18, 0.09]],
    'mn-wild':     [['sine', 587, 880, 0.1, 0.22, 0], ['triangle', 880, 1480, 0.18, 0.2, 0.07], ['sine', 1760, 1760, 0.22, 0.16, 0.14]],
    'mn-hint':     [['sine', 988, 1319, 0.12, 0.18, 0], ['sine', 1480, 1480, 0.16, 0.14, 0.09]],
    'mn-shuffle':  [['noise', 2200, 900, 0.08, 0.3, 0], ['noise', 2800, 1200, 0.09, 0.26, 0.08], ['triangle', 440, 660, 0.12, 0.2, 0.12]],
    'mn-blocked':  [['triangle', 220, 150, 0.08, 0.24, 0]],
  });

  // PRNG visual terpisah (tidak boleh mengganggu Math.random gameplay!)
  let fxSeed = 0x9e3779b9;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  let board = null;
  let metrics = null;
  let cursorTileId = -1;
  let bgCache = null;
  let bgCacheKey = '';
  let shake = 0;

  const particles = [];
  const floaters = [];
  const rings = [];
  const vanishAnims = [];
  const dragonSweeps = [];

  function currentSkin() {
    return Supis.skins.data('mahjong-naga');
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function computeMetrics(levelDef) {
    let maxHx = 0;
    let maxHy = 0;
    let maxZ = 0;
    for (let i = 0; i < levelDef.slots.length; i++) {
      const s = levelDef.slots[i];
      if (s[0] + 2 > maxHx) maxHx = s[0] + 2;
      if (s[1] + 2 > maxHy) maxHy = s[1] + 2;
      if (s[2] > maxZ) maxZ = s[2];
    }
    const cols = maxHx / 2;
    const rows = maxHy / 2;
    const availW = BOARD_W - 26;
    const availH = BOARD_H - 28;
    const ratio = 1.24; // rasio tinggi/lebar ubin Mahjong ideal

    let tileW = Math.min(availW / (cols + 0.35), availH / ((rows + 0.35) * ratio));
    tileW = clamp(tileW, 42, 66);
    const tileH = tileW * ratio;
    const depthX = clamp(tileW * 0.115, 4.5, 7);
    const depthY = clamp(tileH * 0.1, 5, 7.5);
    const stepX = tileW * 0.5;
    const stepY = tileH * 0.5;

    const totalW = cols * tileW + (maxZ + 1) * depthX;
    const totalH = rows * tileH + (maxZ + 1) * depthY;
    const originX = BOARD_X + (BOARD_W - totalW) * 0.5 + maxZ * depthX;
    const originY = BOARD_Y + (BOARD_H - totalH) * 0.5 + maxZ * depthY;

    return { tileW, tileH, depthX, depthY, stepX, stepY, originX, originY };
  }

  function tileRect(t) {
    const x = metrics.originX + t.hx * metrics.stepX - t.z * metrics.depthX;
    const y = metrics.originY + t.hy * metrics.stepY - t.z * metrics.depthY;
    return { x, y, w: metrics.tileW, h: metrics.tileH, cx: x + metrics.tileW * 0.5, cy: y + metrics.tileH * 0.5 };
  }

  function sortedActiveTiles() {
    if (!board) return [];
    const list = [];
    for (let i = 0; i < board.tiles.length; i++) {
      if (!board.tiles[i].removed) list.push(board.tiles[i]);
    }
    list.sort((a, b) => {
      if (a.z !== b.z) return a.z - b.z;
      if (a.hy !== b.hy) return a.hy - b.hy;
      return a.hx - b.hx;
    });
    return list;
  }

  function addFloater(text, x, y, color, size) {
    floaters.push({ text, x: clamp(x, 60, W - 60), y, color: color || '#ffe566', size: size || 16, life: 0.95, maxLife: 0.95 });
  }

  function addRing(x, y, maxR, color) {
    rings.push({ x, y, r: 10, maxR: maxR || 44, color: color || '#ffd447', life: 0.36, maxLife: 0.36 });
  }

  function ensureBgCache() {
    const sk = currentSkin();
    const ch = board ? board.levelDef.chapter : 1;
    const key = sk.id + ':' + ch;
    if (bgCache && bgCacheKey === key) return bgCache;

    if (!bgCache) {
      bgCache = document.createElement('canvas');
      bgCache.width = W;
      bgCache.height = H;
    }
    bgCacheKey = key;
    const c = bgCache.getContext('2d');
    const th = sk.theme;

    // Bingkai luar
    c.fillStyle = th.frameOuter;
    c.fillRect(0, 0, W, H);

    // Alas meja papan
    roundRect(c, BOARD_X - 4, BOARD_Y - 4, BOARD_W + 8, BOARD_H + 8, 14);
    c.fillStyle = th.frameInner;
    c.fill();
    c.strokeStyle = th.frameRim;
    c.lineWidth = 2.4;
    c.stroke();

    roundRect(c, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, 10);
    const g = c.createLinearGradient(0, BOARD_Y, 0, BOARD_Y + BOARD_H);
    g.addColorStop(0, th.bgTop);
    g.addColorStop(0.55, th.bgMid);
    g.addColorStop(1, th.bgBot);
    c.fillStyle = g;
    c.fill();

    // Pola anyaman halus & ornamen sudut Nusantara pada alas meja
    c.strokeStyle = 'rgba(255, 226, 130, 0.06)';
    c.lineWidth = 1;
    for (let x = BOARD_X + 24; x < BOARD_X + BOARD_W; x += 32) {
      c.beginPath();
      c.moveTo(x, BOARD_Y + 8);
      c.lineTo(x, BOARD_Y + BOARD_H - 8);
      c.stroke();
    }
    for (let y = BOARD_Y + 24; y < BOARD_Y + BOARD_H; y += 32) {
      c.beginPath();
      c.moveTo(BOARD_X + 8, y);
      c.lineTo(BOARD_X + BOARD_W - 8, y);
      c.stroke();
    }

    // Bingkai sudut ukiran halus
    c.strokeStyle = 'rgba(255, 224, 128, 0.24)';
    c.lineWidth = 1.6;
    roundRect(c, BOARD_X + 8, BOARD_Y + 8, BOARD_W - 16, BOARD_H - 16, 7);
    c.stroke();

    // Nampan tombol bawah
    c.fillStyle = th.trayBg;
    c.fillRect(0, STATUS_Y - 4, W, H - (STATUS_Y - 4));
    c.fillStyle = th.trayBorder;
    c.fillRect(0, STATUS_Y - 4, W, 2);

    return bgCache;
  }

  function handleBoardEvent(name, data) {
    const sk = currentSkin();
    if (name === 'select') {
      Supis.sound.play('mn-select');
    } else if (name === 'deselect') {
      Supis.sound.play('mn-deselect');
    } else if (name === 'mismatch') {
      Supis.sound.play('mn-select', 0.86);
    } else if (name === 'blocked') {
      Supis.sound.play('mn-blocked');
      if (!Supis.reducedMotion) shake = Math.max(shake, 3.5);
    } else if (name === 'hint') {
      Supis.sound.play('mn-hint');
      const ra = tileRect(data.a);
      const rb = tileRect(data.b);
      addRing(ra.cx, ra.cy, 44, '#48f5b9');
      addRing(rb.cx, rb.cy, 44, '#48f5b9');
    } else if (name === 'shuffle') {
      Supis.sound.play('mn-shuffle');
      if (!Supis.reducedMotion) shake = 5;
      addFloater(data.isEmergency ? 'KOCOK DARURAT!' : 'UBIN DIKOCOK!', W * 0.5, BOARD_Y + BOARD_H * 0.5, '#ffe07d', 20);
    } else if (name === 'match') {
      const pitch = 1 + (data.combo - 1) * 0.1;
      Supis.sound.play('mn-match', pitch);
      if (data.isGold) Supis.sound.play('mn-gold');
      if (data.isWild) Supis.sound.play('mn-wild');
      if (data.unlocked && data.unlocked.length > 0) Supis.sound.play('mn-unlock');

      const ra = tileRect(data.a);
      const rb = tileRect(data.b);
      const mx = (ra.cx + rb.cx) * 0.5;
      const my = (ra.cy + rb.cy) * 0.5;

      vanishAnims.push({ tile: data.a, x: ra.x, y: ra.y, w: ra.w, h: ra.h, life: 0.24, maxLife: 0.24 });
      vanishAnims.push({ tile: data.b, x: rb.x, y: rb.y, w: rb.w, h: rb.h, life: 0.24, maxLife: 0.24 });

      if (!Supis.reducedMotion) {
        const fxKind = data.isGold ? 'gold' : data.isWild ? 'wild' : 'normal';
        sk.spawnFx(particles, ra.cx, ra.cy, fxKind, fxRand);
        sk.spawnFx(particles, rb.cx, rb.cy, fxKind, fxRand);
        addRing(ra.cx, ra.cy, 40, data.isGold ? '#ffd447' : '#7cf2c4');
        addRing(rb.cx, rb.cy, 40, data.isGold ? '#ffd447' : '#7cf2c4');
        if (sk.theme.dragonSweep) {
          dragonSweeps.push({ x1: ra.cx, y1: ra.cy, x2: rb.cx, y2: rb.cy, life: 0.48, maxLife: 0.48 });
        }
        if (data.combo >= 3 || data.isGold) shake = Math.max(shake, 4);
      }

      addFloater('+' + data.pts, mx, my - 6, data.isGold ? '#ffe566' : '#ffffff', data.combo >= 3 ? 19 : 16);
      if (data.combo >= 2) {
        addFloater('KOMBO x' + data.combo, mx, my - 28, '#6ee7b7', 14);
      }
      if (data.unlocked && data.unlocked.length > 0) {
        for (let i = 0; i < data.unlocked.length; i++) {
          const ru = tileRect(data.unlocked[i]);
          addRing(ru.cx, ru.cy, 42, '#ffd454');
          if (!Supis.reducedMotion) sk.spawnFx(particles, ru.cx, ru.cy, 'unlock', fxRand);
        }
        addFloater('GEMBOK TERBUKA!', W * 0.5, BOARD_Y + 34, '#ffe585', 16);
      }
    } else if (name === 'win') {
      const lv = board.levelDef;
      if (lv.isBoss) Supis.sound.play('boss');
      else Supis.sound.play('win');
      shell.finish({
        result: 'win',
        title: lv.isBoss ? 'Bos Tuntas!' : 'Bangunan Bersih!',
        message: 'Skor ' + Supis.formatNumber(data.score) + ' - Kombo maks x' + board.maxCombo + ' - ' + Math.round(board.elapsed) + ' detik.',
        score: data.score,
        stars: data.stars,
      });
    }
  }

  function syncHud() {
    if (!board) return;
    shell.setHud('level', board.levelDef.level + '/50');
    shell.setHud('tiles', board.remaining);
    shell.setHud('combo', board.combo > 0 ? 'x' + board.combo : 'x1');
    shell.setHud('score', board.score);
  }

  function startLevel(levelNum) {
    const idx = clamp((levelNum || 1) - 1, 0, campaign.length - 1);
    const lv = campaign[idx];
    particles.length = 0;
    floaters.length = 0;
    rings.length = 0;
    vanishAnims.length = 0;
    dragonSweeps.length = 0;
    shake = 0;
    cursorTileId = -1;
    bgCacheKey = '';

    metrics = computeMetrics(lv);
    board = createBoard(lv, handleBoardEvent);
    syncHud();
  }

  const shell = Supis.mount({
    id: 'mahjong-naga',
    pausable: true,
    campaign,
    intro: {
      title: 'Mahjong Naga',
      text: 'Rangkai kombo x5, buka ubin khusus, dan taklukkan 50 bangunan Nusantara!',
    },
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'tiles', label: 'Ubin', value: 24 },
      { id: 'combo', label: 'Kombo', value: 'x1' },
      { id: 'score', label: 'Skor', value: 0 },
    ],
    onReady() {
      startLevel(shell.level);
    },
    onStart({ level }) {
      startLevel(level);
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Papan permainan Mahjong Naga');
  const { canvas, ctx } = view;

  document.addEventListener('supis:skin', () => {
    bgCacheKey = '';
  });

  /* ---------- Kontrol Sentuh / Mouse & Keyboard ---------- */
  function hitBox(p, box) {
    return p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
  }

  function findTileAt(p) {
    if (!board) return null;
    const sorted = sortedActiveTiles();
    // Cek dari paling atas/depan (kebalikan urutan gambar)
    for (let i = sorted.length - 1; i >= 0; i--) {
      const t = sorted[i];
      const r = tileRect(t);
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        return t;
      }
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !board || board.done) return;
    event.preventDefault();
    const p = view.toLogical(event);

    if (hitBox(p, HINT_BTN)) {
      board.useHint();
      syncHud();
      return;
    }
    if (hitBox(p, SHUFFLE_BTN)) {
      board.shuffleBoard();
      syncHud();
      return;
    }
    if (hitBox(p, INFO_BTN)) {
      if (board.selectedId >= 0) {
        board.selectedId = -1;
        board.statusText = 'Pilihan dibatalkan';
        Supis.sound.play('mn-deselect');
      }
      return;
    }

    const hit = findTileAt(p);
    if (hit) {
      cursorTileId = -1;
      board.selectTile(hit.id);
      syncHud();
    }
  });

  function moveCursor(dir) {
    if (!board || board.done) return;
    const free = board.getFreeTiles();
    if (free.length === 0) return;

    let cur = board.getTile(cursorTileId);
    if (!cur || !board.isFree(cur)) {
      cursorTileId = free[0].id;
      Supis.sound.play('mn-select', 0.85);
      return;
    }

    const cr = tileRect(cur);
    let best = null;
    let bestScore = Infinity;

    for (let i = 0; i < free.length; i++) {
      const t = free[i];
      if (t.id === cur.id) continue;
      const tr = tileRect(t);
      const dx = tr.cx - cr.cx;
      const dy = tr.cy - cr.cy;

      let primary = 0;
      let ortho = 0;
      if (dir === 'right') { primary = dx; ortho = Math.abs(dy); }
      else if (dir === 'left') { primary = -dx; ortho = Math.abs(dy); }
      else if (dir === 'down') { primary = dy; ortho = Math.abs(dx); }
      else if (dir === 'up') { primary = -dy; ortho = Math.abs(dx); }

      if (primary <= 4) continue;
      const score = primary + ortho * 2.2;
      if (score < bestScore) {
        bestScore = score;
        best = t;
      }
    }

    if (best) {
      cursorTileId = best.id;
    } else {
      const idx = free.findIndex((t) => t.id === cur.id);
      const step = dir === 'right' || dir === 'down' ? 1 : -1;
      cursorTileId = free[(idx + step + free.length) % free.length].id;
    }
    Supis.sound.play('mn-select', 0.85);
  }

  shell.onKey((code) => {
    if (shell.state !== 'playing' || !board || board.done) return false;
    if (code === 'ArrowLeft') { moveCursor('left'); return true; }
    if (code === 'ArrowRight') { moveCursor('right'); return true; }
    if (code === 'ArrowUp') { moveCursor('up'); return true; }
    if (code === 'ArrowDown') { moveCursor('down'); return true; }
    if (code === 'Space' || code === 'Enter') {
      const free = board.getFreeTiles();
      if (free.length === 0) return true;
      let cur = board.getTile(cursorTileId);
      if (!cur || !board.isFree(cur)) {
        cursorTileId = free[0].id;
        cur = free[0];
      }
      board.selectTile(cur.id);
      syncHud();
      return true;
    }
    if (code === 'KeyH') {
      board.useHint();
      syncHud();
      return true;
    }
    if (code === 'KeyK') {
      board.shuffleBoard();
      syncHud();
      return true;
    }
    return false;
  });

  /* ---------- Gambar Banner Atas, Papan, & Bar Tombol Bawah ---------- */
  function drawTopBanner(freePairsCount) {
    if (!board) return;
    const lv = board.levelDef;
    const ch = CHAPTERS[lv.chapter];

    ctx.fillStyle = ch.banner;
    ctx.fillRect(0, 0, W, TOP_H);
    ctx.fillStyle = ch.accent;
    ctx.fillRect(0, TOP_H - 3, W, 3);

    // Kiri: Judul level & aturan babak
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lv.isBoss ? '#ffe566' : '#fff8e3';
    ctx.font = '700 15px Lexend, sans-serif';
    const title = (lv.isBoss ? 'BOS Lv ' : 'Lv ') + lv.level + ' - ' + lv.name;
    ctx.fillText(title, 14, 21, 290);

    ctx.fillStyle = 'rgba(255, 245, 220, 0.85)';
    ctx.font = '600 12px Lexend, sans-serif';
    ctx.fillText('Babak ' + lv.chapter + ': ' + ch.rule, 14, 41, 290);

    // Kanan: Meteran Kombo Beruntun + jumlah pasangan bebas
    const bx = 316;
    const by = 10;
    const bw = 152;
    const bh = 38;
    roundRect(ctx, bx, by, bw, bh, 9);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fill();
    ctx.strokeStyle = board.combo >= 2 ? '#ffe066' : 'rgba(255, 224, 128, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Teks Kombo & Bebas
    ctx.font = '700 12px Lexend, sans-serif';
    ctx.fillStyle = board.combo >= 2 ? '#ffe566' : '#f0e6cc';
    ctx.textAlign = 'left';
    ctx.fillText('KOMBO x' + Math.max(1, board.combo), bx + 9, by + 13);

    ctx.textAlign = 'right';
    ctx.fillStyle = freePairsCount === 0 ? '#ff8585' : '#9ef2d6';
    ctx.fillText('Cocok: ' + freePairsCount, bx + bw - 9, by + 13);

    // Bar waktu kombo
    const barX = bx + 9;
    const barY = by + 24;
    const barW = bw - 18;
    const barH = 7;
    roundRect(ctx, barX, barY, barW, barH, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    if (board.comboTimer > 0) {
      const frac = clamp(board.comboTimer / COMBO_WINDOW, 0, 1);
      roundRect(ctx, barX, barY, Math.max(6, barW * frac), barH, 4);
      ctx.fillStyle = board.combo >= 4 ? '#ff8a47' : board.combo >= 2 ? '#ffd447' : '#4ade80';
      ctx.fill();
    }
  }

  function drawBottomBar(time, freePairsCount) {
    if (!board) return;
    const sk = currentSkin();
    const th = sk.theme;

    // Baris status tipis
    roundRect(ctx, 12, STATUS_Y, W - 24, STATUS_H, 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = freePairsCount === 0 ? '#ff7b7b' : 'rgba(255, 212, 71, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = freePairsCount === 0 ? '#ffd0d0' : '#fff5dc';
    ctx.font = '600 13px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(board.statusText, W * 0.5, STATUS_Y + STATUS_H * 0.5 + 0.5, W - 40);

    // Tombol 1: Petunjuk [H]
    const canHint = board.hintsLeft > 0 && freePairsCount > 0;
    roundRect(ctx, HINT_BTN.x, HINT_BTN.y, HINT_BTN.w, HINT_BTN.h, 11);
    ctx.fillStyle = canHint ? '#185c48' : '#24292b';
    ctx.fill();
    ctx.strokeStyle = canHint ? '#7cf2c4' : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = canHint ? 2 : 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = canHint ? '#ffffff' : '#94a3b8';
    ctx.font = '700 14px Lexend, sans-serif';
    ctx.fillText('Petunjuk [H]', HINT_BTN.x + HINT_BTN.w * 0.5, HINT_BTN.y + 19);
    ctx.fillStyle = canHint ? '#a7f3d0' : '#64748b';
    ctx.font = '600 12px Lexend, sans-serif';
    ctx.fillText('Sisa: ' + board.hintsLeft, HINT_BTN.x + HINT_BTN.w * 0.5, HINT_BTN.y + 38);

    // Tombol 2: Kocok [K] (berdenyut saat buntu!)
    const isEmergency = freePairsCount === 0 && board.shufflesLeft <= 0;
    const canShuffle = board.shufflesLeft > 0 || isEmergency;
    const urgent = freePairsCount === 0;
    const pulse = urgent && !Supis.reducedMotion ? 0.5 + 0.5 * Math.sin(time * 9) : 0;

    roundRect(ctx, SHUFFLE_BTN.x, SHUFFLE_BTN.y, SHUFFLE_BTN.w, SHUFFLE_BTN.h, 11);
    ctx.fillStyle = urgent ? '#b54708' : canShuffle ? '#6e4519' : '#24292b';
    ctx.fill();
    ctx.strokeStyle = urgent ? 'rgba(255, 232, 110, ' + (0.65 + 0.35 * pulse).toFixed(2) + ')' : canShuffle ? '#ffd454' : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = urgent ? 3 : canShuffle ? 2 : 1.4;
    ctx.stroke();

    ctx.fillStyle = canShuffle ? '#ffffff' : '#94a3b8';
    ctx.font = '700 14px Lexend, sans-serif';
    ctx.fillText(isEmergency ? 'Darurat [K]' : 'Kocok [K]', SHUFFLE_BTN.x + SHUFFLE_BTN.w * 0.5, SHUFFLE_BTN.y + 19);
    ctx.fillStyle = urgent ? '#ffe585' : canShuffle ? '#fde68a' : '#64748b';
    ctx.font = '600 12px Lexend, sans-serif';
    ctx.fillText(isEmergency ? 'Susun Ulang' : 'Sisa: ' + board.shufflesLeft, SHUFFLE_BTN.x + SHUFFLE_BTN.w * 0.5, SHUFFLE_BTN.y + 38);

    // Tombol 3: Info Ubin Terpilih / Batal
    const sel = board.getTile(board.selectedId);
    roundRect(ctx, INFO_BTN.x, INFO_BTN.y, INFO_BTN.w, INFO_BTN.h, 11);
    ctx.fillStyle = sel ? '#29356e' : 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = sel ? '#ffe066' : th.trayBorder;
    ctx.lineWidth = sel ? 2.2 : 1.4;
    ctx.stroke();

    if (sel) {
      ctx.fillStyle = '#ffe585';
      ctx.font = '700 14px Lexend, sans-serif';
      ctx.fillText(SYMBOL_NAMES[sel.kind] || 'Ubin', INFO_BTN.x + INFO_BTN.w * 0.5, INFO_BTN.y + 19, INFO_BTN.w - 14);
      ctx.fillStyle = '#dbeafe';
      ctx.font = '600 12px Lexend, sans-serif';
      ctx.fillText('Ketuk untuk batal', INFO_BTN.x + INFO_BTN.w * 0.5, INFO_BTN.y + 38);
    } else {
      ctx.fillStyle = '#fff3d1';
      ctx.font = '700 14px Lexend, sans-serif';
      ctx.fillText('Sisa ' + board.remaining + ' Ubin', INFO_BTN.x + INFO_BTN.w * 0.5, INFO_BTN.y + 19);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px Lexend, sans-serif';
      ctx.fillText('Pasang: ' + board.pairsCleared + '/' + (board.tiles.length / 2), INFO_BTN.x + INFO_BTN.w * 0.5, INFO_BTN.y + 38);
    }
  }

  function render(time) {
    ctx.save();
    if (shake > 0.15 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    const cache = ensureBgCache();
    if (cache) ctx.drawImage(cache, 0, 0);

    const sk = currentSkin();
    const freePairsCount = board ? board.findFreePairs().length : 0;
    drawTopBanner(freePairsCount);

    if (board) {
      const sorted = sortedActiveTiles();
      const selTile = board.getTile(board.selectedId);
      const parity = selTile && selTile.kind === WILD_KIND ? board.getParityInfo() : null;
      const hintA = board.hintPair ? board.hintPair[0] : -1;
      const hintB = board.hintPair ? board.hintPair[1] : -1;

      for (let i = 0; i < sorted.length; i++) {
        const t = sorted[i];
        const r = tileRect(t);
        const free = board.isFree(t);
        const selected = t.id === board.selectedId;
        const hinted = t.id === hintA || t.id === hintB;
        const cursor = t.id === cursorTileId;
        const wildTarget = Boolean(
          selTile && selTile.kind === WILD_KIND && t.id !== selTile.id && free && board.canMatch(selTile, t, parity)
        );
        const lift = selected && !Supis.reducedMotion ? 3.5 : 0;

        sk.drawTile(ctx, r.x, r.y - lift, r.w, r.h, t, time, {
          free,
          selected,
          hinted,
          cursor,
          wildTarget,
          z: t.z,
          depthX: metrics.depthX,
          depthY: metrics.depthY,
        });
      }
    }

    // Animasi ubin hilang berkilau
    for (let i = 0; i < vanishAnims.length; i++) {
      const va = vanishAnims[i];
      const frac = clamp(va.life / va.maxLife, 0, 1);
      const sc = 0.55 + 0.55 * frac;
      ctx.save();
      ctx.globalAlpha = frac;
      ctx.translate(va.x + va.w * 0.5, va.y + va.h * 0.5 - (1 - frac) * 14);
      ctx.scale(sc, sc);
      sk.drawTile(ctx, -va.w * 0.5, -va.h * 0.5, va.w, va.h, va.tile, time, {
        free: true,
        selected: true,
        z: va.tile.z,
        depthX: metrics.depthX * 0.7,
        depthY: metrics.depthY * 0.7,
      });
      ctx.restore();
    }

    // Efek naga emas melintas (skin Mahkota)
    for (let i = 0; i < dragonSweeps.length; i++) {
      sk.drawDragonSweep(ctx, dragonSweeps[i], time);
    }

    // Cincin efek
    for (let i = 0; i < rings.length; i++) {
      const rg = rings[i];
      const p = 1 - rg.life / rg.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 3 * (1 - p) + 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Partikel
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - pt.r);
        ctx.lineTo(pt.x + pt.r, pt.y);
        ctx.lineTo(pt.x, pt.y + pt.r);
        ctx.lineTo(pt.x - pt.r, pt.y);
        ctx.closePath();
        ctx.fill();
      } else if (pt.shape === 'star') {
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rad = k % 2 === 0 ? pt.r * 1.35 : pt.r * 0.5;
          const px = pt.x + Math.cos(ang) * rad;
          const py = pt.y + Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * (0.45 + 0.55 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Teks melayang
    for (let i = 0; i < floaters.length; i++) {
      const fl = floaters[i];
      const a = clamp(fl.life / fl.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '700 ' + fl.size + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(7, 24, 18, 0.9)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    drawBottomBar(time, freePairsCount);
    ctx.restore();
  }

  function update(dt) {
    if (board && shell.state === 'playing') {
      board.update(dt);
      syncHud();
    }

    if (shake > 0) shake = Math.max(0, shake - dt * 24);

    for (let i = vanishAnims.length - 1; i >= 0; i--) {
      vanishAnims[i].life -= dt;
      if (vanishAnims[i].life <= 0) vanishAnims.splice(i, 1);
    }
    for (let i = dragonSweeps.length - 1; i >= 0; i--) {
      dragonSweeps[i].life -= dt;
      if (dragonSweeps[i].life <= 0) dragonSweeps.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
      else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 190 * dt;
      }
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].life -= dt;
      floaters[i].y -= 28 * dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }
  }

  shell.loop(update, render);

  /* ---------- Otak AI Battle (shell.bot) ---------- */
  // Menggunakan ai.rand() untuk seluruh keputusan bot, TIDAK pernah memanggil Math.random()!
  let brain = { board: null, wait: 0, planned: null };
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!board || board.done) return;
      if (brain.board !== board) {
        brain = { board, wait: 0.45, planned: null };
      }
      brain.wait -= dt;
      if (brain.wait > 0) return;

      const pace = ai.level === 'easy'
        ? 1.45 + ai.rand() * 0.75
        : ai.level === 'medium'
          ? 0.58 + ai.rand() * 0.34
          : 0.24 + ai.rand() * 0.18;
      brain.wait = pace;

      // Jika sudah memilih ubin pertama dari rencana, klik ubin keduanya
      if (brain.planned && board.selectedId === brain.planned[0]) {
        const second = board.getTile(brain.planned[1]);
        brain.planned = null;
        if (second && !second.removed && board.isFree(second)) {
          board.selectTile(second.id);
          syncHud();
          return;
        }
      }

      const skill = ai.level === 'easy' ? 0.45 : ai.level === 'medium' ? 0.86 : 0.98;
      const pair = board.chooseBestPair(ai.rand, skill);
      if (pair) {
        brain.planned = [pair[0].id, pair[1].id];
        board.selectTile(pair[0].id);
        syncHud();
      } else {
        brain.planned = null;
        board.shuffleBoard();
        syncHud();
      }
    });
  }

  shell.ready();
})();
