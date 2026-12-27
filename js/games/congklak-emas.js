/* Congklak Emas - Congklak tradisional Nusantara 7 lubang, 50 jagoan (5 babak), AI minimax bertingkat. */
(function () {
  'use strict';

  /* ---------- Konstanta Kanvas & Tata Letak ---------- */
  const W = 540;
  const H = 580;

  // Badan papan congklak perahu Nusantara
  const BOARD = { x: 8, y: 132, w: 524, h: 332 };
  const BOARD_CY = BOARD.y + BOARD.h * 0.5; // 298

  // Posisi 16 slot berlawanan arah jarum jam:
  // 0..6 = Lubang pemain (bawah, kiri ke kanan)
  // 7    = Lumbung pemain (kanan)
  // 8..14 = Lubang lawan (atas, kanan ke kiri)
  // 15   = Lumbung lawan (kiri)
  const PIT_X_START = 96;
  const PIT_X_STEP = 58; // 96, 154, 212, 270, 328, 386, 444
  const TOP_PIT_Y = 232;
  const BOT_PIT_Y = 364;
  const PIT_R = 24;
  const STORE_RX = 25;
  const STORE_RY = 76;

  const SLOT_POS = [];
  for (let i = 0; i < 7; i++) {
    SLOT_POS[i] = { x: PIT_X_START + i * PIT_X_STEP, y: BOT_PIT_Y, r: PIT_R, isStore: false, side: 0, label: String(i + 1) };
  }
  SLOT_POS[7] = { x: 498, y: BOARD_CY, rx: STORE_RX, ry: STORE_RY, isStore: true, side: 0, label: 'KAMU' };
  for (let i = 0; i < 7; i++) {
    // 8 di kanan (seberang 6), 14 di kiri (seberang 0)
    SLOT_POS[8 + i] = { x: PIT_X_START + (6 - i) * PIT_X_STEP, y: TOP_PIT_Y, r: PIT_R, isStore: false, side: 1, label: '' };
  }
  SLOT_POS[15] = { x: 42, y: BOARD_CY, rx: STORE_RX, ry: STORE_RY, isStore: true, side: 1, label: 'LAWAN' };

  // Tombol kontrol bawah (tinggi 74px -> >= 46px CSS di HP 375x812!)
  const BTN_HINT = { x: 14, y: 484, w: 168, h: 76 };
  const METER_BOX = { x: 192, y: 484, w: 156, h: 76 };
  const BTN_SPEED = { x: 358, y: 484, w: 168, h: 76 };

  const TRAIT_INFO = {
    hunter:     { label: 'PEMBURU TEMBAK',    short: 'TEMBAK',    color: '#d9483b', desc: 'Mengincar tembakan lubang seberang' },
    chain:      { label: 'PERANGKAI PUTARAN', short: 'PUTARAN',   color: '#1e88a8', desc: 'Mengejar lumbung & main lagi' },
    guardian:   { label: 'PENJAGA LUMBUNG',   short: 'PENJAGA',   color: '#2b8c57', desc: 'Menjaga lubang besar agar aman' },
    strategist: { label: 'AHLI STRATEGI',     short: 'STRATEGI',  color: '#8e44ad', desc: 'Menghitung langkah jauh & seimbang' },
  };

  const CHAPTER_INFO = [
    null,
    { title: 'Serambi Desa',         rule: '5 Biji, Klasik & Petunjuk Gratis', accent: '#f5c75d', banner: '#4a2511' },
    { title: 'Dermaga Kerang',       rule: '6 Biji & Lubang Emas (+1 Lumbung)', accent: '#7cd9f5', banner: '#103c59' },
    { title: 'Pendopo Songket',      rule: '7 Biji & Lubang Mati (Dilewati)',   accent: '#f7b948', banner: '#591224' },
    { title: 'Balai Pusaka',         rule: '7 Biji & Tembak Pusaka (>=6 Biji)', accent: '#ff9b54', banner: '#4d200e' },
    { title: 'Istana Congklak Emas', rule: '7 Biji, Emas + Mati + Pusaka',      accent: '#ffe066', banner: '#251a3b' },
  ];

  /* ---------- Pembantu Utilitas ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function oppositePit(slot) {
    return 14 - slot;
  }

  function isOwnPit(slot, side) {
    return side === 0 ? (slot >= 0 && slot <= 6) : (slot >= 8 && slot <= 14);
  }

  function ownStoreOf(side) {
    return side === 0 ? 7 : 15;
  }

  function oppStoreOf(side) {
    return side === 0 ? 15 : 7;
  }

  function nextSlot(pos, side, deadMask) {
    const skip = oppStoreOf(side);
    const mask = typeof deadMask === 'number' ? deadMask : 0;
    let cur = pos;
    for (let guard = 0; guard < 16; guard++) {
      cur = (cur + 1) % 16;
      if (cur !== skip && !(mask & (1 << cur))) return cur;
    }
    return (pos + 1) % 16;
  }

  function legalPits(board, side, deadMask) {
    const start = side === 0 ? 0 : 8;
    const mask = typeof deadMask === 'number' ? deadMask : 0;
    const list = [];
    for (let i = start; i < start + 7; i++) {
      if (board[i] > 0 && !(mask & (1 << i))) list.push(i);
    }
    return list;
  }

  function sumSide(board, side) {
    const start = side === 0 ? 0 : 8;
    let s = 0;
    for (let i = start; i < start + 7; i++) s += board[i];
    return s;
  }

  /* ---------- Definisi 50 Level Campaign (5 Babak, 50 Jagoan Nusantara Rekaan) ---------- */
  function makeLevel(def) {
    const chapter = Math.ceil(def.level / 10);
    const isBoss = def.level % 10 === 0;
    const goldSlots = [];
    if (def.goldPits && def.goldPits.length) {
      for (let i = 0; i < def.goldPits.length; i++) {
        const p = def.goldPits[i];
        goldSlots.push(p, oppositePit(p));
      }
    }
    const deadSlots = [];
    if (def.deadPits && def.deadPits.length) {
      for (let i = 0; i < def.deadPits.length; i++) {
        const p = def.deadPits[i];
        deadSlots.push(p, oppositePit(p));
      }
    }
    return {
      level: def.level,
      chapter,
      isBoss,
      name: def.name,
      foe: def.foe,
      trait: def.trait,
      goal: def.goal,
      seedsPerPit: def.seeds,
      goldSlots,
      deadSlots,
      pusaka: Boolean(def.pusaka),
      aiDepth: def.depth,
      aiNoise: def.noise,
      aiNodes: def.nodes || 900,
    };
  }

  const campaign = [
    /* ===== BABAK 1: SERAMBI DESA (Lv 1-10, 5 biji/lubang, klasik lengkap) ===== */
    makeLevel({
      level: 1, name: 'Serambi Pagi', foe: 'Rara Melati', trait: 'chain', seeds: 5, depth: 1, noise: 0.42,
      goal: 'Kalahkan Rara Melati di Serambi Desa. Pilih lubang 1-7 dan kumpulkan biji terbanyak di lumbung kanan.',
    }),
    makeLevel({
      level: 2, name: 'Papan Pertama', foe: 'Bagus Jati', trait: 'guardian', seeds: 5, depth: 1, noise: 0.36,
      goal: 'Kenali giliran ganda: jatuhkan biji terakhir tepat di lumbung kanan agar langsung Main Lagi.',
    }),
    makeLevel({
      level: 3, name: 'Bidikan Tembak', foe: 'Sari Kemuning', trait: 'hunter', seeds: 5, depth: 1, noise: 0.32,
      goal: 'Mendarat di lubang kosong sisimu akan Menembak seluruh biji di lubang seberang milik Sari Kemuning.',
    }),
    makeLevel({
      level: 4, name: 'Putar Terus', foe: 'Joko Bambu', trait: 'chain', seeds: 5, depth: 1, noise: 0.28,
      goal: 'Manfaatkan aturan Putar Terus saat biji terakhir jatuh di lubang berisi untuk menyapu papan.',
    }),
    makeLevel({
      level: 5, name: 'Lumbung Penuh', foe: 'Nimas Cempaka', trait: 'guardian', seeds: 5, depth: 1, noise: 0.24,
      goal: 'Tembus pertahanan rapi Nimas Cempaka yang gemar menjaga lubang besarnya tetap aman.',
    }),
    makeLevel({
      level: 6, name: 'Lubang Seberang', foe: 'Wira Padi', trait: 'hunter', seeds: 5, depth: 2, noise: 0.26,
      goal: 'Waspadai Wira Padi si Pemburu Tembak. Jangan biarkan lubang besarmu terbuka di depan lubang kosongnya.',
    }),
    makeLevel({
      level: 7, name: 'Hitung Langkah', foe: 'Laras Pandan', trait: 'strategist', seeds: 5, depth: 2, noise: 0.22,
      goal: 'Adu perhitungan lawan Laras Pandan yang membaca dua langkah ke depan secara cermat.',
    }),
    makeLevel({
      level: 8, name: 'Giliran Ganda', foe: 'Danu Kelapa', trait: 'chain', seeds: 5, depth: 2, noise: 0.18,
      goal: 'Rangkai Main Lagi beruntun sebelum Danu Kelapa menguasai irama lumbung di serambi.',
    }),
    makeLevel({
      level: 9, name: 'Jaga Barisan', foe: 'Sekar Kenanga', trait: 'guardian', seeds: 5, depth: 2, noise: 0.15,
      goal: 'Buka celah tembakan dari barisan rapat Sekar Kenanga menjelang ujian tetua desa.',
    }),
    makeLevel({
      level: 10, name: 'Ujian Tetua Serambi', foe: 'Tetua Serambi', trait: 'strategist', seeds: 5, depth: 2, noise: 0.10,
      goal: 'BOS BABAK 1: Kalahkan Tetua Serambi dalam adu congklak klasik untuk menuntaskan Serambi Desa.',
    }),

    /* ===== BABAK 2: DERMAGA KERANG (Lv 11-20, 6 biji/lubang, Lubang Emas +1) ===== */
    makeLevel({
      level: 11, name: 'Lubang Emas', foe: 'Nyi Ombak', trait: 'chain', seeds: 6, depth: 2, noise: 0.20, goldPits: [3],
      goal: 'Lubang Emas hadir! Setiap biji yang jatuh di lubang berkilau emas memberi +1 biji bonus ke lumbungmu.',
    }),
    makeLevel({
      level: 12, name: 'Dermaga Pagi', foe: 'Bima Karang', trait: 'hunter', seeds: 6, depth: 2, noise: 0.18, goldPits: [2],
      goal: 'Lawan Bima Karang di Dermaga Kerang dengan 6 biji per lubang dan Lubang Emas di sisi kiri.',
    }),
    makeLevel({
      level: 13, name: 'Biji Kerang', foe: 'Tira Mutiara', trait: 'guardian', seeds: 6, depth: 2, noise: 0.16, goldPits: [4],
      goal: 'Atur putaran panjang melewati Lubang Emas sambil mewaspadai penjagaan Tira Mutiara.',
    }),
    makeLevel({
      level: 14, name: 'Arus Balik', foe: 'Ganda Layar', trait: 'chain', seeds: 6, depth: 2, noise: 0.14, goldPits: [1],
      goal: 'Ganda Layar gemar memutar biji berkali-kali. Potong arusnya dengan tembakan cepat.',
    }),
    makeLevel({
      level: 15, name: 'Tembak Pesisir', foe: 'Ranti Pesisir', trait: 'hunter', seeds: 6, depth: 2, noise: 0.12, goldPits: [5],
      goal: 'Lubang Emas dekat lumbung memicu banyak putaran cepat. Kunci kemenangan atas Ranti Pesisir.',
    }),
    makeLevel({
      level: 16, name: 'Pasang Surut', foe: 'Sura Jala', trait: 'strategist', seeds: 6, depth: 2, noise: 0.10, goldPits: [3],
      goal: 'Tandingi kecermatan Sura Jala dalam memanen bonus Lubang Emas di tengah papan.',
    }),
    makeLevel({
      level: 17, name: 'Perahu Kayu', foe: 'Kanti Kuwuk', trait: 'guardian', seeds: 6, depth: 2, noise: 0.09, goldPits: [0],
      goal: 'Lubang Emas di ujung perahu memberi bonus tiap kali putaran kembali ke sisi sendiri.',
    }),
    makeLevel({
      level: 18, name: 'Dua Lubang Emas', foe: 'Pendekar Kerang', trait: 'hunter', seeds: 6, depth: 2, noise: 0.08, goldPits: [2, 5],
      goal: 'Kini dua pasang Lubang Emas aktif sekaligus! Hadapi agresi Pendekar Kerang.',
    }),
    makeLevel({
      level: 19, name: 'Rantai Dermaga', foe: 'Lintang Samudra', trait: 'chain', seeds: 6, depth: 3, noise: 0.10, goldPits: [1, 4],
      goal: 'Rangkai giliran ganda dan panen emas sebelum Lintang Samudra menyapu dermaga.',
    }),
    makeLevel({
      level: 20, name: 'Duel Nakhoda Kerang', foe: 'Nakhoda Kerang', trait: 'strategist', seeds: 6, depth: 3, noise: 0.07, goldPits: [3],
      goal: 'BOS BABAK 2: Tumbangkan Nakhoda Kerang untuk merebut panji Dermaga Kerang.',
    }),

    /* ===== BABAK 3: PENDOPO SONGKET (Lv 21-30, 7 biji tradisional, Lubang Mati) ===== */
    makeLevel({
      level: 21, name: 'Lubang Mati', foe: 'Datuk Songket', trait: 'guardian', seeds: 7, depth: 2, noise: 0.16, deadPits: [3],
      goal: '7 biji tradisional penuh! Lubang Mati bertanda silang selalu dilewati sehingga hitungan langkah berubah.',
    }),
    makeLevel({
      level: 22, name: 'Tujuh Biji Penuh', foe: 'Puan Benang', trait: 'chain', seeds: 7, depth: 2, noise: 0.14, deadPits: [2],
      goal: 'Sesuaikan hitungan lumbungmu melewati Lubang Mati saat melawan Puan Benang.',
    }),
    makeLevel({
      level: 23, name: 'Lompat Hangus', foe: 'Raka Tenun', trait: 'hunter', seeds: 7, depth: 2, noise: 0.12, deadPits: [4],
      goal: 'Lubang Mati di sisi kanan membuat jalur ke lumbung lebih pendek. Waspadai bidikan Raka Tenun.',
    }),
    makeLevel({
      level: 24, name: 'Pola Songket', foe: 'Citra Sulam', trait: 'strategist', seeds: 7, depth: 2, noise: 0.10, deadPits: [1],
      goal: 'Baca pola lompatan tujuh biji dan unggul atas perhitungan rapi Citra Sulam.',
    }),
    makeLevel({
      level: 25, name: 'Irama Pendopo', foe: 'Ki Gamelan', trait: 'chain', seeds: 7, depth: 2, noise: 0.08, deadPits: [5],
      goal: 'Ki Gamelan suka merangkai nada lumbung beruntun. Rebut tempo permainan sejak langkah awal.',
    }),
    makeLevel({
      level: 26, name: 'Celah Tengah', foe: 'Dara Pelangi', trait: 'guardian', seeds: 7, depth: 3, noise: 0.12, deadPits: [3],
      goal: 'Tembus pertahanan ketat Dara Pelangi di papan tujuh biji dengan pusat papan terkunci.',
    }),
    makeLevel({
      level: 27, name: 'Serangan Tepian', foe: 'Yudha Lontar', trait: 'hunter', seeds: 7, depth: 3, noise: 0.10, deadPits: [0],
      goal: 'Ujung kiri terkunci menjadi Lubang Mati. Siapkan tembakan balasan atas Yudha Lontar.',
    }),
    makeLevel({
      level: 28, name: 'Hitungan Rapat', foe: 'Mawar Sutra', trait: 'strategist', seeds: 7, depth: 3, noise: 0.08, deadPits: [6],
      goal: 'Lubang terdekat lumbung terkunci! Hitung ulang setiap langkah untuk mengungguli Mawar Sutra.',
    }),
    makeLevel({
      level: 29, name: 'Putaran Panjang', foe: 'Panji Ukiran', trait: 'chain', seeds: 7, depth: 3, noise: 0.07, deadPits: [2],
      goal: 'Kuasai putaran panjang tujuh biji dan hentikan rentetan giliran Panji Ukiran.',
    }),
    makeLevel({
      level: 30, name: 'Ujian Empu Songket', foe: 'Empu Songket', trait: 'strategist', seeds: 7, depth: 3, noise: 0.05, deadPits: [3],
      goal: 'BOS BABAK 3: Kalahkan Empu Songket di Pendopo Songket untuk membuka gerbang Balai Pusaka.',
    }),

    /* ===== BABAK 4: BALAI PUSAKA (Lv 31-40, 7 biji, Tembak Pusaka >= 6 biji) ===== */
    makeLevel({
      level: 31, name: 'Tembak Pusaka', foe: 'Raden Kencana', trait: 'hunter', seeds: 7, depth: 2, noise: 0.12, pusaka: true,
      goal: 'Aturan Biji Pusaka aktif! Tembak >= 6 biji memberi +2 biji pusaka ke lumbung sekaligus Main Lagi.',
    }),
    makeLevel({
      level: 32, name: 'Balai Utama', foe: 'Ayu Candra', trait: 'chain', seeds: 7, depth: 2, noise: 0.10, pusaka: true,
      goal: 'Gabungkan bonus Lumbung dan Tembak Pusaka untuk mengungguli Ayu Candra di Balai Utama.',
    }),
    makeLevel({
      level: 33, name: 'Panen Enam Biji', foe: 'Surya Keris', trait: 'hunter', seeds: 7, depth: 3, noise: 0.11, pusaka: true,
      goal: 'Surya Keris selalu mengincar tembakan besar. Jangan sisakan lubang >= 5 biji di depan celah kosongnya.',
    }),
    makeLevel({
      level: 34, name: 'Benteng Pusaka', foe: 'Ratna Gading', trait: 'guardian', seeds: 7, depth: 3, noise: 0.10, pusaka: true,
      goal: 'Pecahkan barisan kokoh Ratna Gading dan ciptakan peluang Tembak Pusaka di tengah laga.',
    }),
    makeLevel({
      level: 35, name: 'Serbuan Ganda', foe: 'Satria Mandau', trait: 'hunter', seeds: 7, depth: 3, noise: 0.09, pusaka: true,
      goal: 'Balas serangan agresif Satria Mandau dengan kombo Tembak Pusaka beruntun.',
    }),
    makeLevel({
      level: 36, name: 'Kunci Seberang', foe: 'Kirana Emas', trait: 'strategist', seeds: 7, depth: 3, noise: 0.08, pusaka: true,
      goal: 'Kelola ritme 98 biji penuh melawan ketelitian Kirana Emas.',
    }),
    makeLevel({
      level: 37, name: 'Deret Lumbung', foe: 'Bayu Rencong', trait: 'chain', seeds: 7, depth: 3, noise: 0.07, pusaka: true,
      goal: 'Ambil alih kendali tempo dari Bayu Rencong sebelum rantai lumbungnya melesat jauh.',
    }),
    makeLevel({
      level: 38, name: 'Tahan Tembakan', foe: 'Galuh Permata', trait: 'guardian', seeds: 7, depth: 3, noise: 0.06, pusaka: true,
      goal: 'Jaga lubang terbesarmu dari ancaman pusaka sambil mendesak Galuh Permata.',
    }),
    makeLevel({
      level: 39, name: 'Duel Balai', foe: 'Arya Tombak', trait: 'strategist', seeds: 7, depth: 3, noise: 0.05, pusaka: true,
      goal: 'Ujian terakhir sebelum sang pangeran: taklukkan strategi tajam Arya Tombak.',
    }),
    makeLevel({
      level: 40, name: 'Tantangan Pangeran Pusaka', foe: 'Pangeran Pusaka', trait: 'strategist', seeds: 7, depth: 3, noise: 0.04, pusaka: true,
      goal: 'BOS BABAK 4: Kalahkan Pangeran Pusaka dalam adu Tembak Pusaka menuju Istana Congklak Emas.',
    }),

    /* ===== BABAK 5: ISTANA CONGKLAK EMAS (Lv 41-50, 7 biji, Emas + Mati + Pusaka) ===== */
    makeLevel({
      level: 41, name: 'Gerbang Istana', foe: 'Patih Mahkota', trait: 'strategist', seeds: 7, depth: 3, noise: 0.08, goldPits: [4], deadPits: [2], pusaka: true,
      goal: 'Semua aturan bergabung di Babak 5: Lubang Emas, Lubang Mati, dan Tembak Pusaka aktif bersama.',
    }),
    makeLevel({
      level: 42, name: 'Emas dan Hangus', foe: 'Dewi Kilau', trait: 'chain', seeds: 7, depth: 3, noise: 0.07, goldPits: [2], deadPits: [4], pusaka: true,
      goal: 'Manfaatkan Lubang Emas di sisi kiri sambil melompati Lubang Mati melawan Dewi Kilau.',
    }),
    makeLevel({
      level: 43, name: 'Ruang Singgasana', foe: 'Prabu Kayu', trait: 'guardian', seeds: 7, depth: 3, noise: 0.06, goldPits: [5], deadPits: [1], pusaka: true,
      goal: 'Tembus pertahanan Prabu Kayu di papan penuh jebakan emas dan lubang hangus.',
    }),
    makeLevel({
      level: 44, name: 'Pusaka Istana', foe: 'Ratu Kuwuk', trait: 'hunter', seeds: 7, depth: 3, noise: 0.06, goldPits: [1], deadPits: [5], pusaka: true,
      goal: 'Ratu Kuwuk mengincar Tembak Pusaka di setiap celah. Kendalikan papan dengan disiplin.',
    }),
    makeLevel({
      level: 45, name: 'Formasi Agung', foe: 'Adipati Jati', trait: 'strategist', seeds: 7, depth: 3, noise: 0.05, goldPits: [3], deadPits: [0], pusaka: true,
      goal: 'Lubang Emas tepat di tengah sementara ujung terkunci. Tunjukkan keunggulan atas Adipati Jati.',
    }),
    makeLevel({
      level: 46, name: 'Rantai Emas', foe: 'Putri Zamrud', trait: 'chain', seeds: 7, depth: 3, noise: 0.05, goldPits: [2, 5], deadPits: [3], pusaka: true,
      goal: 'Dua Lubang Emas mengapit Lubang Mati di tengah. Rangkai putaran terbaikmu lawan Putri Zamrud.',
    }),
    makeLevel({
      level: 47, name: 'Tembak Bertubi', foe: 'Panglima Rubi', trait: 'hunter', seeds: 7, depth: 3, noise: 0.04, goldPits: [4], deadPits: [6], pusaka: true,
      goal: 'Tahan serangan Panglima Rubi saat lubang dekat lumbung hangus dan rebut momentum pusaka.',
    }),
    makeLevel({
      level: 48, name: 'Tembok Agung', foe: 'Ki Mahir', trait: 'guardian', seeds: 7, depth: 3, noise: 0.03, goldPits: [1, 4], deadPits: [2], pusaka: true,
      goal: 'Bongkar pertahanan rapat Ki Mahir lewat perhitungan cermat di setiap putaran.',
    }),
    makeLevel({
      level: 49, name: 'Semifinal Istana', foe: 'Juara Nusantara', trait: 'strategist', seeds: 7, depth: 3, noise: 0.02, goldPits: [3], deadPits: [4], pusaka: true,
      goal: 'Hadapi Juara Nusantara di gerbang final sebelum berjumpa sang Maharaja.',
    }),
    makeLevel({
      level: 50, name: 'Takhta Maharaja Congklak', foe: 'Maharaja Congklak', trait: 'strategist', seeds: 7, depth: 4, noise: 0.00, nodes: 850, goldPits: [2, 5], deadPits: [3], pusaka: true,
      goal: 'BOS AKHIR BABAK 5: Kalahkan Maharaja Congklak di duel puncak untuk meraih gelar Congklak Emas.',
    }),
  ];

  /* ---------- Mesin Simulasi Congklak Murni (Tanpa DOM/UI, Dipakai Game & Minimax) ---------- */
  function slotsToMask(slots) {
    let m = 0;
    if (!slots) return 0;
    for (let i = 0; i < slots.length; i++) m |= (1 << slots[i]);
    return m;
  }

  function createRules(levelDef) {
    const goldSlots = levelDef.goldSlots || [];
    const deadSlots = levelDef.deadSlots || [];
    return {
      goldSet: new Set(goldSlots),
      deadSet: new Set(deadSlots),
      goldMask: slotsToMask(goldSlots),
      deadMask: slotsToMask(deadSlots),
      pusaka: Boolean(levelDef.pusaka),
    };
  }

  function createInitialBoard(levelDef) {
    const deadMask = slotsToMask(levelDef.deadSlots);
    const board = new Array(16).fill(0);
    for (let i = 0; i < 7; i++) {
      board[i] = (deadMask & (1 << i)) ? 0 : levelDef.seedsPerPit;
      board[8 + i] = (deadMask & (1 << (8 + i))) ? 0 : levelDef.seedsPerPit;
    }
    return board;
  }

  function simulateMove(board, side, pitIndex, rules, buildTrace) {
    const b = board.slice();
    const ownStore = ownStoreOf(side);
    const deadMask = rules.deadMask !== undefined ? rules.deadMask : slotsToMask(Array.from(rules.deadSet || []));
    const goldMask = rules.goldMask !== undefined ? rules.goldMask : slotsToMask(Array.from(rules.goldSet || []));
    const steps = buildTrace ? [] : null;

    let hand = b[pitIndex];
    if (hand <= 0 || !isOwnPit(pitIndex, side) || (deadMask & (1 << pitIndex))) {
      return null;
    }

    b[pitIndex] = 0;
    if (steps) steps.push({ type: 'pick', slot: pitIndex, hand });

    let pos = pitIndex;
    let extraTurn = false;
    let captured = 0;
    let capturePit = -1;
    let captureOpp = -1;
    let goldEarned = 0;
    let relays = 0;
    let pusakaTriggered = false;
    let safety = 0;
    const MAX_DROPS = 420;
    let goldUsedMask = 0;

    while (hand > 0 && safety < MAX_DROPS) {
      safety++;
      const prev = pos;
      pos = nextSlot(pos, side, deadMask);
      b[pos] += 1;
      hand -= 1;

      const bit = 1 << pos;
      const hitGold = Boolean((goldMask & bit) && !(goldUsedMask & bit));
      if (hitGold) {
        goldUsedMask |= bit;
        b[ownStore] += 1;
        goldEarned += 1;
      }

      if (steps) {
        steps.push({
          type: 'drop',
          from: prev,
          slot: pos,
          handLeft: hand,
          inStore: pos === ownStore,
          hitGold,
          storeCount: b[ownStore],
          pitCount: b[pos],
        });
      }

      if (hand === 0) {
        if (pos === ownStore) {
          // Biji terakhir tepat di lumbung sendiri -> Main Lagi!
          extraTurn = true;
          if (steps) steps.push({ type: 'extra', slot: ownStore });
          break;
        }
        if (b[pos] > 1) {
          // Aturan Putar Terus: lubang kecil masih berisi sebelum biji terakhir jatuh -> ambil semua & lanjut!
          hand = b[pos];
          b[pos] = 0;
          relays += 1;
          if (steps) steps.push({ type: 'relay', slot: pos, hand, relays });
          continue;
        }
        // Biji terakhir jatuh di lubang kecil KOSONG (kini berisi 1): cek Aturan Tembak!
        if (isOwnPit(pos, side)) {
          const opp = oppositePit(pos);
          if (!(deadMask & (1 << opp)) && b[opp] > 0) {
            captured = b[pos] + b[opp];
            capturePit = pos;
            captureOpp = opp;
            b[pos] = 0;
            b[opp] = 0;
            b[ownStore] += captured;
            if (rules.pusaka && captured >= 6) {
              pusakaTriggered = true;
              b[ownStore] += 2;
              extraTurn = true;
            }
            if (steps) {
              steps.push({
                type: 'capture',
                slot: pos,
                oppSlot: opp,
                store: ownStore,
                captured,
                pusaka: pusakaTriggered,
              });
            }
          }
        }
        break;
      }
    }

    // Cek akhir ronde: jika salah satu sisi kosong di lubang kecilnya, sisa biji sisi lain masuk ke lumbungnya
    const s0 = sumSide(b, 0);
    const s1 = sumSide(b, 1);
    let ended = false;
    if (s0 === 0 || s1 === 0) {
      if (s0 > 0) {
        for (let i = 0; i < 7; i++) { b[7] += b[i]; b[i] = 0; }
      }
      if (s1 > 0) {
        for (let i = 8; i < 15; i++) { b[15] += b[i]; b[i] = 0; }
      }
      ended = true;
      extraTurn = false;
      if (steps) steps.push({ type: 'sweep', swept0: s0, swept1: s1 });
    }

    return {
      board: b,
      extraTurn,
      captured,
      capturePit,
      captureOpp,
      goldEarned,
      relays,
      pusakaTriggered,
      ended,
      landSlot: pos,
      steps,
    };
  }

  /* ---------- AI Minimax + Alpha-Beta Pruning (4 Gaya Main) ---------- */
  const TRAIT_WEIGHTS = {
    hunter:     { store: 12.0, side: 1.4, threat: 4.2, defense: 1.5, gold: 2.0, extra: 7.5, capBonus: 3.4 },
    chain:      { store: 12.5, side: 1.6, threat: 2.0, defense: 1.8, gold: 2.5, extra: 11.5, capBonus: 1.8 },
    guardian:   { store: 12.2, side: 2.0, threat: 1.8, defense: 4.2, gold: 2.2, extra: 7.0, capBonus: 2.0 },
    strategist: { store: 14.0, side: 2.2, threat: 2.8, defense: 2.8, gold: 2.6, extra: 9.0, capBonus: 2.6 },
  };

  function evaluateBoard(board, rootSide, trait, rules) {
    const w = TRAIT_WEIGHTS[trait] || TRAIT_WEIGHTS.strategist;
    const oppSide = 1 - rootSide;
    const myStore = board[ownStoreOf(rootSide)];
    const oppStore = board[ownStoreOf(oppSide)];

    const mySideSum = sumSide(board, rootSide);
    const oppSideSum = sumSide(board, oppSide);

    // Kondisi akhir ronde: keunggulan lumbung adalah penentu mutlak!
    if (mySideSum === 0 && oppSideSum === 0) {
      const diff = myStore - oppStore;
      if (diff > 0) return 5000 + diff * 40;
      if (diff < 0) return -5000 + diff * 40;
      return 0;
    }

    let score = (myStore - oppStore) * w.store + (mySideSum - oppSideSum) * w.side;

    const myStart = rootSide === 0 ? 0 : 8;
    const oppStart = oppSide === 0 ? 0 : 8;
    const deadMask = rules.deadMask || 0;
    const goldMask = rules.goldMask || 0;

    // Evaluasi ancaman tembak, kerentanan pertahanan, dan kendali lubang emas
    for (let i = 0; i < 7; i++) {
      const myPit = myStart + i;
      const bit = 1 << myPit;
      if (deadMask & bit) continue;
      const oppPit = oppositePit(myPit);
      const myCount = board[myPit];
      const oppCount = board[oppPit];

      if (myCount === 0 && oppCount > 0) {
        score += Math.min(oppCount, 12) * 0.45 * w.threat;
      }
      if (oppCount === 0 && myCount > 2) {
        score -= Math.min(myCount, 12) * 0.48 * w.defense;
      }
      if ((goldMask & bit) && myCount > 0) {
        score += w.gold;
      }
      // Bonus kecil jika tepat bisa mendarat di lumbung sendiri dari lubang ini
      const distToStore = ownStoreOf(rootSide) - myPit;
      if (myCount === distToStore && deadMask === 0) {
        score += w.extra * 0.25;
      }
    }

    // Mobilitas lawan
    let oppMoves = 0;
    for (let i = oppStart; i < oppStart + 7; i++) {
      if (board[i] > 0 && !(deadMask & (1 << i))) oppMoves++;
    }
    if (oppMoves === 1) score += 3.5;

    return score;
  }

  function chooseMoveMinimax(board, side, rules, opts) {
    const o = opts || {};
    const depth = Math.max(1, o.depth || 2);
    const trait = o.trait || 'strategist';
    const noise = o.noise || 0;
    const rand = o.rand || Math.random;
    const maxNodes = o.maxNodes || 900;
    const w = TRAIT_WEIGHTS[trait] || TRAIT_WEIGHTS.strategist;
    const deadMask = rules.deadMask !== undefined ? rules.deadMask : slotsToMask(Array.from(rules.deadSet || []));

    const moves = legalPits(board, side, deadMask);
    if (moves.length === 0) return -1;
    if (moves.length === 1) return moves[0];

    let nodes = 0;

    function orderMoves(curBoard, curSide, pits) {
      const scored = [];
      for (let i = 0; i < pits.length; i++) {
        const pit = pits[i];
        const res = simulateMove(curBoard, curSide, pit, rules, false);
        nodes++;
        if (!res) continue;
        const quick =
          (res.extraTurn ? w.extra : 0) +
          res.captured * w.capBonus +
          (res.pusakaTriggered ? 18 : 0) +
          res.goldEarned * w.gold +
          (res.board[ownStoreOf(curSide)] - curBoard[ownStoreOf(curSide)]) * 4;
        scored.push({ pit, res, quick });
      }
      scored.sort((a, b) => b.quick - a.quick);
      return scored;
    }

    function alphabeta(curBoard, curSide, d, alpha, beta, chainCount) {
      if (d <= 0 || nodes >= maxNodes) {
        return evaluateBoard(curBoard, side, trait, rules);
      }
      const pits = legalPits(curBoard, curSide, deadMask);
      if (pits.length === 0) {
        return evaluateBoard(curBoard, side, trait, rules);
      }

      const maximizing = curSide === side;
      // Urutan alami congklak: mulai dari lubang terdekat lumbung sendiri (paling sering Main Lagi)
      if (maximizing) {
        let best = -Infinity;
        for (let i = pits.length - 1; i >= 0; i--) {
          nodes++;
          const r = simulateMove(curBoard, curSide, pits[i], rules, false);
          if (!r) continue;
          let val;
          if (r.ended) {
            val = evaluateBoard(r.board, side, trait, rules);
          } else if (r.extraTurn && chainCount < 2) {
            val = alphabeta(r.board, curSide, d - 1, alpha, beta, chainCount + 1) + w.extra * 0.25;
          } else {
            val = alphabeta(r.board, 1 - curSide, d - 1, alpha, beta, 0);
          }
          if (val > best) best = val;
          if (best > alpha) alpha = best;
          if (beta <= alpha || nodes >= maxNodes) break;
        }
        return best;
      } else {
        let best = Infinity;
        for (let i = pits.length - 1; i >= 0; i--) {
          nodes++;
          const r = simulateMove(curBoard, curSide, pits[i], rules, false);
          if (!r) continue;
          let val;
          if (r.ended) {
            val = evaluateBoard(r.board, side, trait, rules);
          } else if (r.extraTurn && chainCount < 2) {
            val = alphabeta(r.board, curSide, d - 1, alpha, beta, chainCount + 1) - w.extra * 0.25;
          } else {
            val = alphabeta(r.board, 1 - curSide, d - 1, alpha, beta, 0);
          }
          if (val < best) best = val;
          if (best < beta) beta = best;
          if (beta <= alpha || nodes >= maxNodes) break;
        }
        return best;
      }
    }

    const rootMoves = orderMoves(board, side, moves);
    const ranked = [];
    let alpha = -Infinity;
    const beta = Infinity;

    for (let i = 0; i < rootMoves.length; i++) {
      const item = rootMoves[i];
      const r = item.res;
      let val;
      if (r.ended) {
        val = evaluateBoard(r.board, side, trait, rules);
      } else if (r.extraTurn) {
        val = alphabeta(r.board, side, depth - 1, alpha, beta, 1) + w.extra * 0.35;
      } else {
        val = alphabeta(r.board, 1 - side, depth - 1, alpha, beta, 0);
      }
      // Sentuhan gaya main langsung di tingkat akar agar karakter jagoan terasa hidup
      if (r.captured > 0) val += r.captured * (w.capBonus - 1.5);
      if (r.pusakaTriggered) val += 14;
      if (r.extraTurn) val += (w.extra - 7.0) * 0.7;
      // Tie-breaker sangat kecil agar permainan variatif
      val += (rand() - 0.5) * 0.2;
      ranked.push({ pit: item.pit, val, res: r });
      if (val > alpha) alpha = val;
    }

    ranked.sort((a, b) => b.val - a.val);

    // Kesalahan wajar untuk level awal / mode Easy agar pemula dapat mengalahkan
    if (noise > 0 && ranked.length > 1 && rand() < noise) {
      const poolSize = noise >= 0.35 ? ranked.length : Math.min(3, ranked.length);
      const pickIdx = Math.min(poolSize - 1, 1 + Math.floor(rand() * (poolSize - 1)));
      return ranked[pickIdx].pit;
    }

    return ranked[0].pit;
  }

  /* ---------- Mesin Pertandingan (Dipakai UI & Uji Node) ---------- */
  function classicTable(skill, friend) {
    const easy = skill === 'easy';
    const hard = skill === 'hard';
    return makeLevel({
      level: 1, seeds: 7, name: 'Congklak Klasik',
      foe: friend ? 'Teman' : easy ? 'AI Santai' : hard ? 'AI Jago' : 'AI Tangguh',
      trait: 'strategist', depth: easy ? 1 : hard ? 4 : 2,
      noise: easy ? 0.55 : hard ? 0 : 0.12, nodes: hard ? 2400 : 900,
    });
  }

  function createMatch(levelDef, onEvent, opts) {
    const o = opts || {};
    const fast = Boolean(o.fast);
    const emit = onEvent || function () {};
    const rules = createRules(levelDef);
    const board = createInitialBoard(levelDef);
    const net = o.net;
    // Kedua pemain melihat lubangnya sendiri di bawah. Nomor 0..6 selalu
    // relatif ke pemilik giliran. Simpan seluruh urutan untuk giliran bonus
    // yang mungkin tiba sekaligus ketika animasi perangkat lain masih berjalan.
    let moves = '';
    let pending = '';

    const match = {
      levelDef,
      level: levelDef.level,
      chapter: levelDef.chapter,
      rules,
      board,
      displayBoard: board.slice(),
      duel: Boolean(o.duel),
      online: Boolean(net),
      turn: 0, // 0 = kamu, 1 = teman atau AI
      phase: 'player_choose',
      done: false,
      score: 0,
      turns: 0,
      playerTurns: 0,
      chainStreak: 0,
      captures: 0,
      pusakaCount: 0,
      extraTurns: 0,
      hintsLeft: levelDef.chapter === 1 ? 99 : 2,
      hintPit: -1,
      hoverPit: -1,
      selectedPit: 0,
      speedMult: o.duel ? 2 : 1,
      statusText: 'Pilih lubang 1-7 untuk menyebar biji.',
      aiWait: 0,

      // State animasi sebar langkah demi langkah
      sow: null,
      pitPulse: new Float32Array(16),

      legalFor(side) {
        return legalPits(this.board, side, this.rules.deadMask);
      },

      ensureValidSelection() {
        const legal = this.legalFor(0);
        if (legal.length === 0) {
          this.selectedPit = -1;
          return;
        }
        if (!legal.includes(this.selectedPit)) {
          this.selectedPit = legal[0];
        }
      },

      previewPit(pitIdx) {
        if (this.phase !== 'player_choose' || this.turn !== 0) return null;
        if (!isOwnPit(pitIdx, 0) || this.board[pitIdx] <= 0 || this.rules.deadSet.has(pitIdx)) return null;
        return simulateMove(this.board, 0, pitIdx, this.rules, false);
      },

      cycleSelection(dir) {
        if (this.phase !== 'player_choose' || this.turn !== 0) return false;
        const legal = this.legalFor(0);
        if (!legal.length) return false;
        const curIdx = legal.indexOf(this.selectedPit);
        const nextIdx = curIdx < 0 ? 0 : (curIdx + dir + legal.length) % legal.length;
        this.selectedPit = legal[nextIdx];
        this.hoverPit = this.selectedPit;
        return true;
      },

      requestHint() {
        if (net) return -1;
        if (this.phase !== 'player_choose' || this.turn !== 0 || this.done) return -1;
        if (this.hintPit >= 0) return this.hintPit;
        if (this.hintsLeft <= 0) {
          this.statusText = 'Petunjuk habis di level ini.';
          emit('hint_empty', {});
          return -1;
        }
        const best = chooseMoveMinimax(this.board, 0, this.rules, {
          depth: 3,
          trait: 'strategist',
          noise: 0,
          rand: () => 0.5, // deterministik agar tidak mengganggu urutan Math.random battle!
          maxNodes: 2000,
        });
        if (best < 0) return -1;
        if (this.levelDef.chapter > 1) this.hintsLeft -= 1;
        this.hintPit = best;
        this.selectedPit = best;
        this.hoverPit = best;
        const prev = this.previewPit(best);
        this.statusText = formatPreviewLabel(best, prev, true);
        emit('hint', { pit: best, preview: prev });
        return best;
      },

      toggleSpeed() {
        this.speedMult = this.speedMult === 1 ? 2 : 1;
        emit('speed', { speedMult: this.speedMult });
        return this.speedMult;
      },

      addLiveScore(pts) {
        if (this.duel || pts <= 0) return;
        this.score += Math.round(pts);
      },

      receive(data) {
        if (!net || this.done || !data || typeof data.moves !== 'string') return;
        const log = data.moves;
        if (log.length > 1024 || !/^[0-6]+$/.test(log) || !log.startsWith(moves) || log.length <= moves.length) return;
        if (pending.startsWith(log)) return; // paket lama yang menyusul saat animasi belum selesai
        const next = this.sow && !this.sow.result.extraTurn ? 1 - this.turn : this.turn;
        if (next !== 1) return;
        pending = log;
      },

      startMove(pitIdx) {
        if (this.done || !Number.isInteger(pitIdx)) return false;
        if (this.phase !== 'player_choose' && this.phase !== 'ai_think' && this.phase !== 'wait_friend') return false;
        const side = this.turn;
        const res = simulateMove(this.board, side, pitIdx, this.rules, !fast);
        if (!res) return false;

        if (net) {
          moves += String(pitIdx % 8);
          if (side === 0) net.publish({ moves });
          if (!res.extraTurn || moves === pending) pending = '';
        }
        this.hintPit = -1;
        this.turns += 1;
        if (side === 0) this.playerTurns += 1;

        if (fast) {
          this.applyResultImmediate(side, pitIdx, res);
          return true;
        }

        // Jalankan animasi sebar satu per satu memakai trace hasil simulasi!
        this.phase = 'sowing';
        this.sow = {
          side,
          startPit: pitIdx,
          result: res,
          steps: res.steps,
          idx: 0,
          timer: 0,
          dropStreak: 0,
          relayBonusEarned: 0,
          fromSlot: pitIdx,
          toSlot: pitIdx,
          handVisual: this.displayBoard[pitIdx],
          segDur: 0.08,
        };
        this.statusText = side === 0
          ? 'Menyebar dari Lubang ' + (pitIdx + 1) + '...'
          : this.levelDef.foe + ' menyebar biji...';
        this.advanceSowStep();
        return true;
      },

      applyResultImmediate(side, pitIdx, res) {
        const beforeStore = this.board[7];
        this.board = res.board;
        this.displayBoard = res.board.slice();

        if (side === 0) {
          const gained = res.board[7] - beforeStore;
          this.addLiveScore(gained * 14);
          if (res.goldEarned > 0) this.addLiveScore(res.goldEarned * 18);
          if (res.relays > 0) this.addLiveScore(Math.min(40, res.relays * 10));
          if (res.captured > 0) {
            this.captures += 1;
            this.addLiveScore(45 + res.captured * 8);
          }
          if (res.pusakaTriggered) {
            this.pusakaCount += 1;
            this.addLiveScore(70);
          }
          if (res.extraTurn) {
            this.extraTurns += 1;
            this.chainStreak += 1;
            this.addLiveScore(25 + Math.min(3, this.chainStreak - 1) * 10);
          } else {
            this.chainStreak = 0;
          }
        } else {
          this.chainStreak = 0;
        }

        if (res.ended) {
          this.finishRound();
          return;
        }

        this.enterTurn(res.extraTurn ? side : 1 - side, res.extraTurn);
      },

      advanceSowStep() {
        const s = this.sow;
        if (!s) return;
        if (s.idx >= s.steps.length) {
          this.completeSow();
          return;
        }
        const st = s.steps[s.idx];
        const speed = this.speedMult;

        if (st.type === 'pick') {
          this.displayBoard[st.slot] = 0;
          s.handVisual = st.hand;
          s.fromSlot = st.slot;
          s.toSlot = st.slot;
          this.pitPulse[st.slot] = 1;
          s.segDur = 0.14 / speed;
          s.timer = 0;
          emit('pick', { side: s.side, slot: st.slot, count: st.hand });
        } else if (st.type === 'drop') {
          s.fromSlot = st.from;
          s.toSlot = st.slot;
          // Sedikit lebih cepat pada putaran panjang supaya selalu nikmat dan tidak membosankan
          const baseDur = s.dropStreak > 12 ? 0.082 : 0.105;
          s.segDur = baseDur / speed;
          s.timer = 0;
        } else if (st.type === 'relay') {
          this.displayBoard[st.slot] = 0;
          s.handVisual = st.hand;
          s.fromSlot = st.slot;
          s.toSlot = st.slot;
          this.pitPulse[st.slot] = 1;
          if (s.side === 0 && s.relayBonusEarned < 40) {
            s.relayBonusEarned += 10;
            this.addLiveScore(10);
          }
          s.segDur = 0.22 / speed;
          s.timer = 0;
          this.statusText = 'Putar Terus! Ambil ' + st.hand + ' biji lagi.';
          emit('relay', { side: s.side, slot: st.slot, count: st.hand, relays: st.relays });
        } else if (st.type === 'extra') {
          s.fromSlot = st.slot;
          s.toSlot = st.slot;
          s.handVisual = 0;
          this.pitPulse[st.slot] = 1;
          if (s.side === 0) {
            this.extraTurns += 1;
            this.chainStreak += 1;
            this.addLiveScore(25 + Math.min(3, this.chainStreak - 1) * 10);
          }
          s.segDur = 0.34 / speed;
          s.timer = 0;
          this.statusText = s.side === 0 ? 'Lumbung Sendiri! Main Lagi!' : this.levelDef.foe + ' dapat Main Lagi!';
          emit('extra', { side: s.side, slot: st.slot, streak: this.chainStreak });
        } else if (st.type === 'capture') {
          this.displayBoard[st.slot] = 0;
          this.displayBoard[st.oppSlot] = 0;
          this.displayBoard[st.store] += st.captured + (st.pusaka ? 2 : 0);
          this.pitPulse[st.slot] = 1;
          this.pitPulse[st.oppSlot] = 1;
          this.pitPulse[st.store] = 1;
          s.handVisual = 0;
          if (s.side === 0) {
            this.captures += 1;
            this.addLiveScore(45 + st.captured * 22); // 14/biji masuk lumbung + 8/biji bonus tembak
            if (st.pusaka) {
              this.pusakaCount += 1;
              this.extraTurns += 1;
              this.chainStreak += 1;
              this.addLiveScore(70 + 28 + 25 + Math.min(3, this.chainStreak - 1) * 10);
            }
          }
          s.segDur = (st.pusaka ? 0.62 : 0.48) / speed;
          s.timer = 0;
          this.statusText = st.pusaka
            ? 'TEMBAK PUSAKA +' + (st.captured + 2) + '! Main Lagi!'
            : 'TEMBAK +' + st.captured + ' biji masuk lumbung!';
          emit('capture', {
            side: s.side,
            slot: st.slot,
            oppSlot: st.oppSlot,
            store: st.store,
            captured: st.captured,
            pusaka: st.pusaka,
          });
        } else if (st.type === 'sweep') {
          for (let i = 0; i < 7; i++) {
            this.displayBoard[7] += this.displayBoard[i];
            this.displayBoard[i] = 0;
            this.displayBoard[15] += this.displayBoard[8 + i];
            this.displayBoard[8 + i] = 0;
          }
          if (st.swept0 > 0) this.addLiveScore(st.swept0 * 14);
          s.handVisual = 0;
          s.segDur = 0.36 / speed;
          s.timer = 0;
          this.statusText = 'Satu sisi kosong! Sisa biji masuk ke lumbung.';
          emit('sweep', { swept0: st.swept0, swept1: st.swept1 });
        }
      },

      completeSow() {
        const s = this.sow;
        if (!s) return;
        const res = s.result;
        const side = s.side;
        this.board = res.board;
        this.displayBoard = res.board.slice();
        this.sow = null;

        if (side === 0 && !res.extraTurn) {
          this.chainStreak = 0;
        } else if (side === 1) {
          this.chainStreak = 0;
        }

        if (res.ended) {
          this.finishRound();
          return;
        }

        this.enterTurn(res.extraTurn ? side : 1 - side, res.extraTurn);
      },

      enterTurn(side, extraTurn) {
        this.turn = side;
        if (this.turn === 0) {
          this.phase = 'player_choose';
          this.ensureValidSelection();
          this.statusText = extraTurn
            ? 'Main Lagi! Pilih lubang berikutnya.'
            : 'Giliranmu! Pilih lubang 1-7.';
        } else if (net) {
          this.phase = 'wait_friend';
          this.statusText = extraTurn ? 'Teman mendapat giliran lagi.' : 'Menunggu teman memilih lubang...';
        } else {
          this.phase = 'ai_think';
          this.aiWait = (extraTurn ? 0.32 : 0.4) / this.speedMult;
          this.statusText = this.levelDef.foe + ' sedang menimbang langkah...';
        }
      },

      finishRound() {
        if (this.done) return;
        this.done = true;
        this.phase = 'done';
        const mySeeds = this.board[7];
        const aiSeeds = this.board[15];
        const diff = mySeeds - aiSeeds;
        if (this.duel) {
          emit('end', { result: diff > 0 ? 'win' : diff < 0 ? 'lose' : 'draw', mySeeds, aiSeeds });
          return;
        }

        let result = 'lose';
        let stars = 0;
        if (diff > 0) {
          result = 'win';
          stars = diff >= 16 || mySeeds >= aiSeeds * 1.55 ? 3 : diff >= 8 ? 2 : 1;
          const winBonus = 350 + Math.min(60, diff) * 12 + (this.levelDef.isBoss ? 250 : 0);
          this.addLiveScore(winBonus);
        } else if (diff === 0) {
          result = 'draw';
          this.addLiveScore(180);
        }

        emit('end', {
          result,
          stars,
          score: this.score,
          mySeeds,
          aiSeeds,
          diff,
          turns: this.playerTurns,
          captures: this.captures,
        });
      },

      aiStep() {
        if (this.done || this.turn !== 1 || this.phase !== 'ai_think') return false;
        const pit = chooseMoveMinimax(this.board, 1, this.rules, {
          depth: this.levelDef.aiDepth,
          trait: this.levelDef.trait,
          noise: this.levelDef.aiNoise,
          maxNodes: this.levelDef.aiNodes,
          rand: Math.random,
        });
        if (pit < 0) {
          this.finishRound();
          return false;
        }
        return this.startMove(pit);
      },

      update(dt) {
        // Redupkan denyut lubang
        for (let i = 0; i < 16; i++) {
          if (this.pitPulse[i] > 0) {
            this.pitPulse[i] = Math.max(0, this.pitPulse[i] - dt * 3.8);
          }
        }
        if (this.done) return;

        if (this.phase === 'sowing' && this.sow) {
          const s = this.sow;
          s.timer += dt;
          if (s.timer >= s.segDur) {
            const st = s.steps[s.idx];
            if (st && st.type === 'drop') {
              this.displayBoard[st.slot] += 1;
              s.handVisual = st.handLeft;
              s.dropStreak += 1;
              this.pitPulse[st.slot] = 1;
              if (st.inStore && s.side === 0) {
                this.addLiveScore(14);
              }
              if (st.hitGold) {
                const ownSt = ownStoreOf(s.side);
                this.displayBoard[ownSt] += 1;
                this.pitPulse[ownSt] = 1;
                if (s.side === 0) this.addLiveScore(14 + 18);
              }
              emit('drop', {
                side: s.side,
                slot: st.slot,
                inStore: st.inStore,
                hitGold: st.hitGold,
                streak: s.dropStreak,
                store: ownStoreOf(s.side),
              });
            }
            s.idx += 1;
            this.advanceSowStep();
          }
        } else if (this.phase === 'wait_friend' && pending) {
          if (!this.startMove(8 + Number(pending[moves.length]))) pending = '';
        } else if (this.phase === 'ai_think') {
          this.aiWait -= dt;
          if (this.aiWait <= 0) {
            this.aiStep();
          }
        }
      },
    };

    if (net && !net.first) match.enterTurn(1, false);
    else match.ensureValidSelection();
    return match;
  }

  function formatPreviewLabel(pitIdx, prev, isHint) {
    if (!prev) return 'Pilih lubang 1-7 untuk menyebar biji.';
    const prefix = (isHint ? 'Saran Lubang ' : 'Lubang ') + (pitIdx + 1) + ': ';
    if (prev.pusakaTriggered) {
      return prefix + 'TEMBAK PUSAKA +' + (prev.captured + 2) + ' & Main Lagi!';
    }
    if (prev.captured > 0) {
      return prefix + 'TEMBAK +' + prev.captured + ' biji ke lumbung!';
    }
    if (prev.extraTurn) {
      return prefix + 'Masuk Lumbung! MAIN LAGI!';
    }
    if (prev.goldEarned > 0 && prev.relays > 0) {
      return prefix + 'Putar ' + prev.relays + 'x & +' + prev.goldEarned + ' Emas';
    }
    if (prev.goldEarned > 0) {
      return prefix + 'Lewati Lubang Emas (+' + prev.goldEarned + ')';
    }
    if (prev.relays > 0) {
      return prefix + 'Putar Terus (' + prev.relays + 'x estafet)';
    }
    return prefix + 'Berhenti di ' + (prev.landSlot < 7 ? 'Lubang ' + (prev.landSlot + 1) : 'sisi lawan');
  }

  /* ---------- Antarmuka ---------- */
  const Supis = window.Supis;
  const { sound } = Supis;

  // Definisi suara tradisional kayu, kerang, gamelan, dan tembakan emas
  sound.define({
    'congklak-pick':    [['triangle', 320, 480, 0.055, 0.24, 0], ['noise', 2200, 1400, 0.03, 0.16, 0]],
    'congklak-drop':    [['triangle', 460, 310, 0.048, 0.28, 0], ['noise', 3200, 1900, 0.022, 0.14, 0]],
    'congklak-relay':   [['triangle', 520, 740, 0.07, 0.24, 0], ['sine', 880, 1175, 0.08, 0.18, 0.04]],
    'congklak-store':   [['sine', 659, 659, 0.08, 0.24, 0], ['triangle', 988, 1319, 0.11, 0.2, 0.03]],
    'congklak-extra':   [['triangle', 587, 587, 0.07, 0.25, 0], ['triangle', 784, 784, 0.08, 0.25, 0.06], ['sine', 1175, 1175, 0.18, 0.24, 0.12]],
    'congklak-gold':    [['sine', 1047, 1319, 0.09, 0.22, 0], ['sine', 1568, 2093, 0.14, 0.18, 0.05]],
    'congklak-capture': [['noise', 2600, 700, 0.09, 0.28, 0], ['triangle', 440, 660, 0.09, 0.26, 0], ['sine', 880, 1319, 0.15, 0.24, 0.07], ['sine', 1760, 1760, 0.18, 0.18, 0.14]],
    'congklak-pusaka':  [['triangle', 330, 330, 0.18, 0.3, 0], ['square', 659, 659, 0.09, 0.13, 0.04], ['square', 880, 880, 0.1, 0.13, 0.12], ['sine', 1319, 1760, 0.28, 0.24, 0.2]],
    'congklak-hint':    [['sine', 784, 1047, 0.09, 0.18, 0], ['sine', 1319, 1568, 0.12, 0.16, 0.06]],
  });

  // PRNG visual terpisah agar efek/partikel TIDAK PERNAH mengganggu Math.random gameplay/battle!
  let fxSeed = 0x5c3a91d7;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Tabel posisi biji deterministik di tiap lubang agar biji tidak berkedip setiap frame
  const SEED_LAYOUT_PIT = [];
  const SEED_LAYOUT_STORE = [];
  (function buildSeedLayouts() {
    let s = 133791;
    const next = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    // Pola spiral alami untuk lubang kecil (hingga 26 biji terlihat)
    for (let i = 0; i < 26; i++) {
      if (i === 0) {
        SEED_LAYOUT_PIT.push({ dx: 0, dy: 1, ang: 0.2, v: 0 });
      } else {
        const ring = i <= 6 ? 1 : i <= 15 ? 2 : 3;
        const idxInRing = ring === 1 ? i - 1 : ring === 2 ? i - 7 : i - 16;
        const perRing = ring === 1 ? 6 : ring === 2 ? 9 : 10;
        const ang = (idxInRing / perRing) * Math.PI * 2 + ring * 0.55 + (next() - 0.5) * 0.35;
        const rad = (ring === 1 ? 8.5 : ring === 2 ? 14.2 : 10.5) + (next() - 0.5) * 2.2;
        SEED_LAYOUT_PIT.push({
          dx: Math.cos(ang) * rad,
          dy: Math.sin(ang) * rad + (ring === 3 ? -2 : 1),
          ang: next() * Math.PI,
          v: i % 4,
        });
      }
    }
    // Pola tumpukan vertikal alami untuk lumbung (berpusat di tengah lalu melebar rapi)
    for (let i = 0; i < 48; i++) {
      const col = (i % 3) - 1;
      const row = Math.floor(i / 3);
      const t = ((row % 11) / 10) * 2 - 1; // -1 .. 1
      const dx = col * 7.8 + (next() - 0.5) * 4.2;
      const dy = t * 50 + (next() - 0.5) * 5;
      SEED_LAYOUT_STORE.push({ dx, dy, ang: next() * Math.PI, v: i % 4 });
    }
    SEED_LAYOUT_STORE.sort((a, b) => (a.dx * a.dx + a.dy * a.dy * 0.35) - (b.dx * b.dx + b.dy * b.dy * 0.35));
  })();

  let match = null;
  let boardCache = null;
  let boardCacheKey = '';
  let particles = [];
  let rings = [];
  let floaters = [];
  let flyers = []; // biji terbang emas saat Tembak atau Lubang Emas
  let shake = 0;
  let hoverSlot = -1;

  function currentSkin() {
    return Supis.skins.data('congklak-emas');
  }

  function trimParticles() {
    if (particles.length > 96) particles.splice(0, particles.length - 96);
    if (rings.length > 24) rings.splice(0, rings.length - 24);
    if (flyers.length > 36) flyers.splice(0, flyers.length - 36);
  }

  function addFloater(x, y, text, color, size) {
    floaters.push({ x, y, text, color: color || '#ffe885', size: size || 17, life: 1.05, maxLife: 1.05 });
    if (floaters.length > 10) floaters.shift();
  }

  function spawnFlyers(fromSlot, toSlot, count, golden) {
    const p0 = SLOT_POS[fromSlot];
    const p1 = SLOT_POS[toSlot];
    const n = Math.min(count, 10);
    for (let i = 0; i < n; i++) {
      flyers.push({
        x0: p0.x + (fxRand() - 0.5) * 16,
        y0: p0.y + (fxRand() - 0.5) * 14,
        x1: p1.x + (fxRand() - 0.5) * 12,
        y1: p1.y + (fxRand() - 0.5) * 22,
        arc: 46 + fxRand() * 34,
        t: -i * 0.035,
        dur: 0.42 + fxRand() * 0.14,
        golden: Boolean(golden),
        v: i % 4,
      });
    }
    trimParticles();
  }

  function handleMatchEvent(name, data) {
    const sk = currentSkin();
    if (name === 'pick') {
      sound.play('congklak-pick');
    } else if (name === 'drop') {
      const p = SLOT_POS[data.slot];
      // Nada ketukan kayu naik tipis berirama seiring biji jatuh beruntun!
      const pitch = 0.94 + Math.min(data.streak, 18) * 0.032;
      sound.play(data.inStore ? 'congklak-store' : 'congklak-drop', data.inStore ? 1 : pitch);
      if (!Supis.reducedMotion) {
        sk.spawnFx(particles, rings, p.x, p.y, data.inStore ? 'store' : 'drop', fxRand);
        trimParticles();
      }
      if (data.hitGold) {
        sound.play('congklak-gold');
        const stPos = SLOT_POS[data.store];
        if (!Supis.reducedMotion) {
          sk.spawnFx(particles, rings, p.x, p.y, 'gold', fxRand);
          spawnFlyers(data.slot, data.store, 2, true);
        }
        addFloater(stPos.x + (data.store === 7 ? -18 : 18), stPos.y - 44, '+1 EMAS!', '#ffe46b', 16);
      }
    } else if (name === 'relay') {
      sound.play('congklak-relay', 1 + Math.min(data.relays, 6) * 0.05);
      const p = SLOT_POS[data.slot];
      addFloater(clamp(p.x, 125, W - 125), BOARD_CY, 'PUTAR TERUS!', '#8bf0ff', 16);
    } else if (name === 'extra') {
      sound.play('congklak-extra');
      const p = SLOT_POS[data.slot];
      if (!Supis.reducedMotion) {
        sk.spawnFx(particles, rings, p.x, p.y, 'store', fxRand);
        trimParticles();
      }
      addFloater(W * 0.5, BOARD_CY - 8, data.side === 0 ? 'LUMBUNG! MAIN LAGI!' : 'LAWAN MAIN LAGI!', '#ffe46b', 19);
    } else if (name === 'capture') {
      sound.play(data.pusaka ? 'congklak-pusaka' : 'congklak-capture');
      if (!Supis.reducedMotion) {
        shake = data.pusaka ? 9 : 6;
        const pFrom = SLOT_POS[data.slot];
        const pOpp = SLOT_POS[data.oppSlot];
        sk.spawnFx(particles, rings, pOpp.x, pOpp.y, 'capture', fxRand);
        sk.spawnFx(particles, rings, pFrom.x, pFrom.y, 'gold', fxRand);
        spawnFlyers(data.oppSlot, data.store, data.captured, true);
        spawnFlyers(data.slot, data.store, 1, true);
        trimParticles();
      }
      const pMid = SLOT_POS[data.oppSlot];
      const msg = data.pusaka
        ? 'TEMBAK PUSAKA +' + (data.captured + 2) + '!'
        : 'TEMBAK +' + data.captured + '!';
      addFloater(clamp(pMid.x, 120, W - 120), BOARD_CY - 10, msg, data.pusaka ? '#ffdf5e' : '#ff9f54', data.pusaka ? 21 : 19);
    } else if (name === 'hint') {
      sound.play('congklak-hint');
      addFloater(W * 0.5, BOARD_CY, 'SARAN LUBANG ' + (data.pit + 1), '#ffe878', 17);
    } else if (name === 'hint_empty') {
      sound.play('error');
    } else if (name === 'speed') {
      sound.play('click', data.speedMult === 2 ? 1.2 : 0.9);
    } else if (name === 'end') {
      syncHud();
      const won = data.result === 'win';
      const draw = data.result === 'draw';
      const lv = match.levelDef;
      if (match.duel) {
        shell.finish({
          result: data.result,
          title: won ? 'Lumbung Juara!' : draw ? 'Lumbung Seri' : 'Lawan Lebih Unggul',
          message: 'Biji di lumbungmu ' + data.mySeeds + ', di lumbung lawan ' + data.aiSeeds + '.',
        });
        return;
      }
      shell.finish({
        result: data.result,
        stars: data.stars,
        score: data.score,
        title: won
          ? (lv.isBoss ? 'Bos Tumbang!' : 'Lumbung Juara!')
          : draw ? 'Skor Seri!' : 'Lawan Lebih Unggul',
        message: won
          ? 'Kamu unggul ' + data.mySeeds + ' - ' + data.aiSeeds + ' atas ' + lv.foe + '. Skor ' + Supis.formatNumber(data.score) + '.'
          : draw
            ? 'Hasil seri ' + data.mySeeds + ' - ' + data.aiSeeds + ' lawan ' + lv.foe + '. Tambah 1 biji lagi untuk menang.'
            : lv.foe + ' unggul ' + data.aiSeeds + ' - ' + data.mySeeds + '. Skor ' + Supis.formatNumber(data.score) + '.',
      });
    }
  }

  const shell = Supis.mount({
    id: 'congklak-emas',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'lumbung', label: 'Lumbung', value: '0 - 0' },
    ],
    pausable: true,
    intro: {
      title: 'Congklak Emas',
      text: 'Sebar biji dari baris bawah. Kumpulkan biji terbanyak di lumbung kanan.',
    },
    campaign,
    onStart({ level }) {
      startLevel(level);
    },
    onReady() {
      previewLevel(shell.level);
    },
    onPause() {},
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Papan Congklak Emas');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  document.addEventListener('supis:skin', () => {
    boardCacheKey = '';
  });

  function syncHud() {
    if (!match) return;
    if (!match.duel) {
      shell.setHud('level', match.level + '/' + campaign.length);
      shell.setHud('score', match.score);
    }
    shell.setHud('lumbung', match.displayBoard[7] + ' - ' + match.displayBoard[15]);
  }

  function resetFx() {
    particles = [];
    rings = [];
    floaters = [];
    flyers = [];
    shake = 0;
    hoverSlot = -1;
  }

  function startLevel(levelNum) {
    const duel = shell.duel && shell.duel.active;
    const net = duel && shell.net.active ? shell.net : null;
    const def = duel ? classicTable(shell.duel.skill, net) : campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    match = createMatch(def, handleMatchEvent, { duel, net });
    boardCacheKey = '';
    syncHud();
  }

  if (shell.net) shell.net.listen((data) => {
    if (match && match.online) match.receive(data);
  });

  function previewLevel(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    match = createMatch(def);
    boardCacheKey = '';
    syncHud();
  }

  /* ---------- Kontrol Mouse, Sentuh, dan Keyboard ---------- */
  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function findPlayerPitAt(pt) {
    // Area sentuh lebar & nyaman untuk 7 lubang bawah (y = 304..456)
    if (pt.y < 302 || pt.y > 460 || pt.x < 64 || pt.x > 476) return -1;
    let best = -1;
    let bestDx = 34;
    for (let i = 0; i < 7; i++) {
      const dx = Math.abs(pt.x - SLOT_POS[i].x);
      if (dx < bestDx) {
        bestDx = dx;
        best = i;
      }
    }
    return best;
  }

  canvas.addEventListener('pointermove', (event) => {
    if (shell.state !== 'playing' || !match || match.done) return;
    const pt = view.toLogical(event);
    const pit = findPlayerPitAt(pt);
    hoverSlot = pit;
    if (pit >= 0 && match.phase === 'player_choose' && match.turn === 0) {
      if (match.board[pit] > 0 && !match.rules.deadSet.has(pit)) {
        match.selectedPit = pit;
      }
    }
  });

  canvas.addEventListener('pointerleave', () => {
    hoverSlot = -1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !match || match.done) return;
    event.preventDefault();
    const pt = view.toLogical(event);

    // Tombol kecepatan 1x / 2x selalu bisa ditekan kapan saja saat bermain
    if (hitRect(pt, BTN_SPEED)) {
      match.toggleSpeed();
      return;
    }

    // Tombol Petunjuk (Hint)
    if (hitRect(pt, BTN_HINT)) {
      if (match.phase === 'player_choose' && match.turn === 0) {
        match.requestHint();
      }
      return;
    }

    if (match.phase !== 'player_choose' || match.turn !== 0) return;

    // Ketuk meter tengah saat lubang terpilih untuk langsung sebar (alternatif 1 tangan)
    if (hitRect(pt, METER_BOX) && match.selectedPit >= 0) {
      if (match.startMove(match.selectedPit)) syncHud();
      return;
    }

    // Ketuk salah satu dari 7 lubang pemain
    const pit = findPlayerPitAt(pt);
    if (pit >= 0) {
      if (match.rules.deadSet.has(pit)) {
        sound.play('error');
        addFloater(SLOT_POS[pit].x, SLOT_POS[pit].y - 28, 'Lubang Mati!', '#ff8577', 14);
      } else if (match.board[pit] <= 0) {
        sound.play('error');
        addFloater(SLOT_POS[pit].x, SLOT_POS[pit].y - 28, 'Lubang Kosong', '#ffd98a', 14);
      } else {
        match.selectedPit = pit;
        if (match.startMove(pit)) syncHud();
      }
    }
  });

  shell.onKey((code, info) => {
    if (!match || match.done) return false;
    if (info && info.repeat) return true;

    if (code === 'KeyF') {
      match.toggleSpeed();
      return true;
    }
    if (code === 'KeyH') {
      if (match.phase === 'player_choose' && match.turn === 0) {
        match.requestHint();
      }
      return true;
    }

    if (match.phase !== 'player_choose' || match.turn !== 0) return false;

    if (code === 'ArrowLeft' || code === 'KeyA') {
      if (match.cycleSelection(-1)) sound.play('click', 0.95);
      return true;
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      if (match.cycleSelection(1)) sound.play('click', 1.05);
      return true;
    }
    if (code === 'Space' || code === 'Enter') {
      if (match.selectedPit >= 0 && match.startMove(match.selectedPit)) syncHud();
      return true;
    }
    if (code.startsWith('Digit')) {
      const n = Number(code.slice(5));
      if (n >= 1 && n <= 7) {
        const idx = n - 1;
        if (!match.rules.deadSet.has(idx) && match.board[idx] > 0) {
          match.selectedPit = idx;
          if (match.startMove(idx)) syncHud();
        } else {
          sound.play('error');
        }
        return true;
      }
    }
    return false;
  });

  /* ---------- Pembantu Gambar Kanvas ---------- */
  function roundRect(c, x, y, w, h, rad) {
    const r = Math.min(rad, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function drawStar(c, x, y, outerR, innerR, pts, rot, fill) {
    c.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const a = rot + (i * Math.PI) / pts;
      const rad = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }

  /** Cache seluruh papan congklak statis ke offscreen canvas (ringan 60fps!). */
  function ensureBoardCache() {
    if (!match || typeof document === 'undefined') return null;
    const sk = currentSkin();
    const key = sk.id + ':' + match.level;
    if (boardCache && boardCacheKey === key) return boardCache;

    if (!boardCache) {
      boardCache = document.createElement('canvas');
      boardCache.width = W;
      boardCache.height = H;
    }
    const bc = boardCache.getContext('2d');
    const th = sk.theme;

    bc.clearRect(0, 0, W, H);

    // 1. Latar meja berpola halus
    const bg = bc.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(1, th.bgBot);
    bc.fillStyle = bg;
    bc.fillRect(0, 0, W, H);

    // Motif latar kawung Nusantara sangat tipis
    bc.strokeStyle = 'rgba(255, 224, 148, 0.045)';
    bc.lineWidth = 1.2;
    for (let gy = 96; gy < 480; gy += 44) {
      for (let gx = 24; gx < W; gx += 44) {
        bc.beginPath();
        bc.arc(gx, gy, 15, 0, Math.PI * 2);
        bc.stroke();
      }
    }

    // 2. Badan Papan Congklak Perahu Nusantara (lewat skin!)
    sk.drawBoardBody(bc, BOARD.x, BOARD.y, BOARD.w, BOARD.h);

    // 3. Gambar 2 Lumbung Besar (kiri lawan, kanan pemain)
    sk.drawPitWell(bc, SLOT_POS[15].x, SLOT_POS[15].y, STORE_RX, STORE_RY, { isStore: true });
    sk.drawPitWell(bc, SLOT_POS[7].x, SLOT_POS[7].y, STORE_RX, STORE_RY, { isStore: true });

    // Label kecil "LAWAN" di atas lumbung kiri & "KAMU" di atas lumbung kanan dalam kapsul rapi
    const storeLabels = [
      { x: SLOT_POS[15].x, txt: 'LAWAN', fg: '#f0dfc4', rim: 'rgba(235, 192, 118, 0.5)' },
      { x: SLOT_POS[7].x, txt: 'KAMU', fg: '#ffe37a', rim: '#ffe066' },
    ];
    bc.font = '700 11px Lexend, sans-serif';
    bc.textAlign = 'center';
    bc.textBaseline = 'middle';
    for (let i = 0; i < storeLabels.length; i++) {
      const lb = storeLabels[i];
      const ly = BOARD_CY - STORE_RY - 15;
      roundRect(bc, lb.x - 25, ly - 9, 50, 18, 6);
      bc.fillStyle = '#1b0e07';
      bc.fill();
      bc.strokeStyle = lb.rim;
      bc.lineWidth = 1.2;
      bc.stroke();
      bc.fillStyle = lb.fg;
      bc.fillText(lb.txt, lb.x, ly + 0.5);
    }

    // 4. Gambar 14 Lubang Kecil
    for (let i = 0; i < 15; i++) {
      if (i === 7) continue;
      const p = SLOT_POS[i];
      const isGold = match.rules.goldSet.has(i);
      const isDead = match.rules.deadSet.has(i);
      sk.drawPitWell(bc, p.x, p.y, PIT_R, PIT_R, { gold: isGold, dead: isDead });

      // Nomor lubang 1-7 di tepi bawah papan (jelas & terbaca)
      if (i < 7) {
        bc.fillStyle = isDead ? 'rgba(220, 180, 150, 0.35)' : isGold ? '#ffe37a' : 'rgba(255, 240, 205, 0.78)';
        bc.font = '700 13px Lexend, sans-serif';
        bc.textAlign = 'center';
        bc.textBaseline = 'middle';
        bc.fillText(String(i + 1), p.x, p.y + PIT_R + 46);
      }
    }

    // Panah arah sebar berlawanan jarum jam di tengah papan
    bc.strokeStyle = 'rgba(255, 224, 145, 0.36)';
    bc.lineWidth = 2;
    bc.lineCap = 'round';
    // Panah kanan (sisi bawah -> ke lumbung kanan)
    bc.beginPath();
    bc.moveTo(222, BOARD_CY + 14);
    bc.lineTo(318, BOARD_CY + 14);
    bc.lineTo(311, BOARD_CY + 9);
    bc.moveTo(318, BOARD_CY + 14);
    bc.lineTo(311, BOARD_CY + 19);
    bc.stroke();
    // Panah kiri (sisi atas -> ke lumbung kiri)
    bc.beginPath();
    bc.moveTo(318, BOARD_CY - 14);
    bc.lineTo(222, BOARD_CY - 14);
    bc.lineTo(229, BOARD_CY - 19);
    bc.moveTo(222, BOARD_CY - 14);
    bc.lineTo(229, BOARD_CY - 9);
    bc.stroke();

    boardCacheKey = key;
    return boardCache;
  }

  /* ---------- Renderer Dinamis 60fps ---------- */
  function drawTopBanner() {
    if (!match) return;
    const ch = CHAPTER_INFO[match.chapter];
    const sk = currentSkin();
    const lv = match.levelDef;
    const tr = match.duel ? { label: '7 LUBANG · 7 BIJI', color: '#276243' } : TRAIT_INFO[lv.trait];

    // Bilah atas
    ctx.fillStyle = ch.banner;
    ctx.fillRect(0, 0, W, 72);
    ctx.fillStyle = sk.theme.bannerBorder;
    ctx.fillRect(0, 70, W, 2.5);

    // Kiri: Babak + Nama Jagoan Lawan
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ch.accent;
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.fillText(match.duel ? 'CONGKLAK KLASIK' : 'BABAK ' + match.chapter + ': ' + ch.title.toUpperCase(), 14, 19);

    ctx.fillStyle = '#fff9ec';
    ctx.font = '700 19px Lexend, sans-serif';
    const foeLabel = (lv.isBoss ? 'BOS: ' : 'VS ') + lv.foe;
    ctx.fillText(foeLabel, 14, 46, 250);

    // Kanan atas: Lencana gaya main jagoan lawan
    ctx.font = '700 12px Lexend, sans-serif';
    const badgeW = Math.max(122, ctx.measureText(tr.label).width + 18);
    const badgeX = W - badgeW - 12;
    roundRect(ctx, badgeX, 8, badgeW, 24, 12);
    ctx.fillStyle = tr.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 245, 214, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(tr.label, badgeX + badgeW * 0.5, 20.5);

    // Kanan bawah: Pil Giliran Aktif
    const isMine = match.turn === 0;
    const pillW = 152;
    const pillX = W - pillW - 12;
    roundRect(ctx, pillX, 37, pillW, 27, 13);
    ctx.fillStyle = isMine ? '#d99616' : '#523426';
    ctx.fill();
    ctx.strokeStyle = isMine ? '#fff2a8' : 'rgba(255, 224, 150, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = isMine ? '#1f1000' : '#fff2dc';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.fillText(isMine ? 'GILIRAN KAMU' : 'GILIRAN LAWAN', pillX + pillW * 0.5, 51);
  }

  function drawStatusStrip(activePreviewPit, activePreview) {
    if (!match) return;
    const sk = currentSkin();
    const lv = match.levelDef;

    roundRect(ctx, 12, 80, W - 24, 42, 10);
    ctx.fillStyle = 'rgba(255, 245, 224, 0.09)';
    ctx.fill();
    ctx.strokeStyle = activePreview && (activePreview.captured > 0 || activePreview.extraTurn)
      ? '#ffd859'
      : 'rgba(255, 214, 112, 0.36)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    let text = match.statusText;
    let color = '#fff5dc';
    if (match.phase === 'player_choose' && match.turn === 0 && activePreviewPit >= 0 && activePreview) {
      text = formatPreviewLabel(activePreviewPit, activePreview, activePreviewPit === match.hintPit);
      if (activePreview.pusakaTriggered) color = '#ffe066';
      else if (activePreview.captured > 0) color = '#ffb067';
      else if (activePreview.extraTurn) color = '#8ff7c8';
    }

    // Jika sedang idle tanpa hover, tampilkan aturan khusus babak di sudut kanan bila muat
    ctx.fillStyle = color;
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W * 0.5, 101, W - 44);

    // Chip pengingat aturan khusus (Emas / Mati / Pusaka) kecil di atas papan kanan bila Babak >= 2
    if (lv.chapter >= 2 && match.phase === 'player_choose') {
      const tag = lv.chapter === 2 ? 'EMAS +1' : lv.chapter === 3 ? 'LUBANG MATI' : lv.chapter === 4 ? 'PUSAKA >=6' : 'EMAS+MATI+PUSAKA';
      ctx.font = '700 11px Lexend, sans-serif';
      const tw = ctx.measureText(tag).width + 14;
      roundRect(ctx, W * 0.5 - tw * 0.5, 126, tw, 18, 9);
      ctx.fillStyle = sk.theme.bannerBg;
      ctx.fill();
      ctx.strokeStyle = sk.theme.bannerBorder;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffe585';
      ctx.fillText(tag, W * 0.5, 135.5);
    }
  }

  function drawSeedsAndCounts(time, activePreviewPit) {
    if (!match) return;
    const sk = currentSkin();

    // 1. Gambar tumpukan biji di 14 lubang kecil + 2 lumbung
    for (let slot = 0; slot < 16; slot++) {
      const count = match.displayBoard[slot];
      const p = SLOT_POS[slot];
      const pulse = match.pitPulse[slot];

      // Denyut hangat saat biji baru jatuh ke lubang ini
      if (pulse > 0.02) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 224, 102, ' + (pulse * 0.85).toFixed(2) + ')';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        if (p.isStore) ctx.ellipse(p.x, p.y, STORE_RX + 4, STORE_RY + 4, 0, 0, Math.PI * 2);
        else ctx.ellipse(p.x, p.y, PIT_R + 3.5, PIT_R + 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sorotan lubang pemain yang bisa dipilih / disorot / disarankan Petunjuk
      if (!p.isStore && slot < 7 && match.phase === 'player_choose' && match.turn === 0) {
        const isLegal = count > 0 && !match.rules.deadSet.has(slot);
        const isHint = slot === match.hintPit;
        const isSel = slot === activePreviewPit;
        if (isHint) {
          const glow = 1 + (Supis.reducedMotion ? 0 : 0.08 * Math.sin(time * 7));
          ctx.save();
          ctx.strokeStyle = '#fff185';
          ctx.lineWidth = 3.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, (PIT_R + 5) * glow, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (isSel && isLegal) {
          ctx.save();
          ctx.strokeStyle = '#ffd652';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, PIT_R + 4.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (isLegal) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 224, 130, 0.34)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, PIT_R + 2.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Gambar biji individual secara realistis
      if (count > 0) {
        if (p.isStore) {
          const vis = Math.min(count, SEED_LAYOUT_STORE.length);
          for (let k = 0; k < vis; k++) {
            const off = SEED_LAYOUT_STORE[k];
            sk.drawSeed(ctx, p.x + off.dx, p.y + off.dy, 4.7, off.v + slot, off.ang);
          }
        } else {
          const vis = Math.min(count, SEED_LAYOUT_PIT.length);
          const seedR = count > 12 ? 4.3 : 4.9;
          for (let k = 0; k < vis; k++) {
            const off = SEED_LAYOUT_PIT[k];
            const bounce = k === vis - 1 && pulse > 0 && !Supis.reducedMotion ? pulse * 5 : 0;
            sk.drawSeed(ctx, p.x + off.dx, p.y + off.dy - bounce, seedR, off.v + slot, off.ang);
          }
        }
      }

      // Lencana angka jumlah biji (sangat kontras & terbaca di HP >= 13px CSS!)
      if (p.isStore) {
        const py = BOARD_CY + STORE_RY + 22;
        roundRect(ctx, p.x - 24, py - 15, 48, 30, 10);
        ctx.fillStyle = slot === 7 ? '#2b1605' : '#1b1210';
        ctx.fill();
        ctx.strokeStyle = slot === 7 ? '#ffe066' : 'rgba(255, 224, 160, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = slot === 7 ? '#fff3a8' : '#f5e8d0';
        ctx.font = '700 22px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(count), p.x, py + 1);
      } else {
        const isDead = match.rules.deadSet.has(slot);
        const isGold = match.rules.goldSet.has(slot);
        const isTop = slot >= 8;
        const badgeY = isTop ? p.y - PIT_R - 20 : p.y + PIT_R + 20;

        roundRect(ctx, p.x - 20, badgeY - 14, 40, 28, 9);
        ctx.fillStyle = isDead ? '#241a18' : isGold ? '#593704' : '#1b0e07';
        ctx.fill();
        ctx.strokeStyle = isDead
          ? '#6e584f'
          : isGold
            ? '#ffe066'
            : (slot === activePreviewPit || slot === match.hintPit ? '#ffe066' : 'rgba(235, 192, 118, 0.55)');
        ctx.lineWidth = slot === activePreviewPit || isGold ? 2 : 1.4;
        ctx.stroke();

        ctx.fillStyle = isDead ? '#a68c82' : count === 0 ? 'rgba(255, 240, 210, 0.45)' : '#fff9ea';
        ctx.font = '700 20px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isDead ? 'X' : String(count), p.x, badgeY + 1);
      }
    }
  }

  /** Gambarkan pratinjau jalur & lubang mendarat saat pemain mengarahkan/memilih lubang. */
  function drawPreviewOverlay(time, pitIdx, prev) {
    if (pitIdx < 0 || !prev || !match || match.phase !== 'player_choose' || match.turn !== 0) return;

    const pStart = SLOT_POS[pitIdx];
    const pLand = SLOT_POS[prev.landSlot];
    const accent = prev.pusakaTriggered
      ? '#ffe066'
      : prev.captured > 0
        ? '#ff934f'
        : prev.extraTurn
          ? '#69f5b8'
          : '#ffd966';

    ctx.save();
    // Garis lengkung putus-putus dari lubang asal ke lubang mendarat
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.8;
    ctx.setLineDash([6, 6]);
    const mx = (pStart.x + pLand.x) * 0.5;
    const my = Math.min(pStart.y, pLand.y) - 34;
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.quadraticCurveTo(mx, my, pLand.x, pLand.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cincin sasaran di lubang mendarat
    const pulse = Supis.reducedMotion ? 1 : 1 + 0.09 * Math.sin(time * 7);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (pLand.isStore) {
      ctx.ellipse(pLand.x, pLand.y, (STORE_RX + 6) * pulse, (STORE_RY + 5) * pulse, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(pLand.x, pLand.y, (PIT_R + 6) * pulse, 0, Math.PI * 2);
    }
    ctx.stroke();

    // Jika menghasilkan Tembak, sorot juga lubang seberang milik lawan!
    if (prev.captured > 0 && prev.captureOpp >= 0) {
      const pOpp = SLOT_POS[prev.captureOpp];
      ctx.strokeStyle = '#ff6b57';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(pOpp.x, pOpp.y, (PIT_R + 5) * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Garis panah tembak ke lubang seberang
      ctx.strokeStyle = 'rgba(255, 130, 80, 0.88)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pLand.x, pLand.y - PIT_R);
      ctx.lineTo(pOpp.x, pOpp.y + PIT_R);
      ctx.stroke();
    }

    ctx.restore();
  }

  /** Animasi tangan/biji meluncur dari lubang ke lubang saat sedang menyebar! */
  function drawSowingHand() {
    if (!match || !match.sow) return;
    const s = match.sow;
    const sk = currentSkin();
    const p0 = SLOT_POS[s.fromSlot];
    const p1 = SLOT_POS[s.toSlot];
    const frac = s.segDur > 0 ? clamp(s.timer / s.segDur, 0, 1) : 1;

    const x = p0.x + (p1.x - p0.x) * frac;
    const arc = Supis.reducedMotion ? 0 : Math.sin(frac * Math.PI) * 24;
    const y = p0.y + (p1.y - p0.y) * frac - arc;

    ctx.save();
    // Aura hangat di sekitar genggaman biji
    ctx.fillStyle = s.side === 0 ? 'rgba(255, 218, 92, 0.34)' : 'rgba(255, 136, 92, 0.32)';
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();

    // Biji jatuh yang sedang meluncur
    sk.drawSeed(ctx, x, y, 7.2, s.dropStreak, frac * 2.4);

    // Lencana jumlah biji tersisa di genggaman
    if (s.handVisual > 0) {
      ctx.fillStyle = '#1f1006';
      ctx.beginPath();
      ctx.arc(x + 14, y - 14, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#fff8dc';
      ctx.font = '700 13px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(s.handVisual), x + 14, y - 13.5);
    }
    ctx.restore();
  }

  function drawBottomControls() {
    if (!match) return;
    const sk = currentSkin();
    const th = sk.theme;

    // Latar bilah bawah
    ctx.fillStyle = th.trayBg;
    ctx.fillRect(0, 472, W, H - 472);
    ctx.fillStyle = th.trayBorder;
    ctx.fillRect(0, 472, W, 2.4);

    // 1. Tombol Petunjuk (Hint) [H]
    const canHint = !match.online && match.phase === 'player_choose' && match.turn === 0 && (match.hintsLeft > 0 || match.hintPit >= 0);
    roundRect(ctx, BTN_HINT.x, BTN_HINT.y, BTN_HINT.w, BTN_HINT.h, 13);
    ctx.fillStyle = canHint ? '#26593f' : '#241c18';
    ctx.fill();
    ctx.strokeStyle = canHint ? '#8bf2bc' : 'rgba(255, 224, 150, 0.28)';
    ctx.lineWidth = canHint ? 2.4 : 1.5;
    ctx.stroke();

    ctx.fillStyle = canHint || match.online ? '#fffbe6' : '#a89a8c';
    ctx.font = '700 17px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(match.online ? 'LANGKAH' : 'PETUNJUK', BTN_HINT.x + BTN_HINT.w * 0.5, BTN_HINT.y + 28);

    ctx.fillStyle = canHint || match.online ? '#a8f7cb' : '#85776a';
    ctx.font = '600 13px Lexend, sans-serif';
    const hintSub = match.levelDef.chapter === 1 ? 'Gratis [H]' : 'Sisa ' + match.hintsLeft + ' [H]';
    ctx.fillText(match.online ? String(match.turns) : hintSub, BTN_HINT.x + BTN_HINT.w * 0.5, BTN_HINT.y + 53);

    // 2. Meter Perbandingan Lumbung (Tengah)
    const myS = match.displayBoard[7];
    const aiS = match.displayBoard[15];
    const total = Math.max(1, myS + aiS);
    const myRatio = myS / total;

    roundRect(ctx, METER_BOX.x, METER_BOX.y, METER_BOX.w, METER_BOX.h, 13);
    ctx.fillStyle = 'rgba(255, 245, 224, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 112, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#ffe594';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.fillText('LUMBUNG', METER_BOX.x + METER_BOX.w * 0.5, METER_BOX.y + 18);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px Lexend, sans-serif';
    ctx.fillText(myS + '  :  ' + aiS, METER_BOX.x + METER_BOX.w * 0.5, METER_BOX.y + 41);

    // Bar tarik tambang lumbung
    const barX = METER_BOX.x + 14;
    const barY = METER_BOX.y + 56;
    const barW = METER_BOX.w - 28;
    roundRect(ctx, barX, barY, barW, 10, 5);
    ctx.fillStyle = '#8f3a30';
    ctx.fill();
    if (myRatio > 0.02) {
      roundRect(ctx, barX, barY, Math.max(10, barW * myRatio), 10, 5);
      ctx.fillStyle = '#f2be38';
      ctx.fill();
    }

    // 3. Tombol Kecepatan 1x / 2x [F]
    const fastOn = match.speedMult === 2;
    roundRect(ctx, BTN_SPEED.x, BTN_SPEED.y, BTN_SPEED.w, BTN_SPEED.h, 13);
    ctx.fillStyle = fastOn ? '#8f4c10' : '#2d1e14';
    ctx.fill();
    ctx.strokeStyle = fastOn ? '#ffd859' : 'rgba(255, 214, 112, 0.48)';
    ctx.lineWidth = fastOn ? 2.4 : 1.6;
    ctx.stroke();

    ctx.fillStyle = fastOn ? '#fff8d4' : '#f2e2c4';
    ctx.font = '700 17px Lexend, sans-serif';
    ctx.fillText(fastOn ? 'CEPAT 2x' : 'NORMAL 1x', BTN_SPEED.x + BTN_SPEED.w * 0.5, BTN_SPEED.y + 28);

    ctx.fillStyle = fastOn ? '#ffe07a' : '#ccb899';
    ctx.font = '600 13px Lexend, sans-serif';
    ctx.fillText('Ketuk / [F]', BTN_SPEED.x + BTN_SPEED.w * 0.5, BTN_SPEED.y + 53);
  }

  function render(time) {
    if (!match) return;
    const sk = currentSkin();

    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    const cache = ensureBoardCache();
    if (cache) ctx.drawImage(cache, 0, 0);

    // Tentukan lubang pratinjau aktif (hover mouse, saran Hint, atau pilihan keyboard)
    let activePit = -1;
    if (match.phase === 'player_choose' && match.turn === 0) {
      if (hoverSlot >= 0 && match.board[hoverSlot] > 0 && !match.rules.deadSet.has(hoverSlot)) {
        activePit = hoverSlot;
      } else if (match.hintPit >= 0) {
        activePit = match.hintPit;
      } else if (match.selectedPit >= 0 && match.board[match.selectedPit] > 0 && !match.rules.deadSet.has(match.selectedPit)) {
        activePit = match.selectedPit;
      }
    }
    const activePreview = activePit >= 0 ? match.previewPit(activePit) : null;

    drawTopBanner();
    drawStatusStrip(activePit, activePreview);
    drawSeedsAndCounts(time, activePit);
    drawPreviewOverlay(time, activePit, activePreview);
    drawSowingHand();

    // Biji terbang emas saat Tembak / Lubang Emas
    for (let i = 0; i < flyers.length; i++) {
      const f = flyers[i];
      if (f.t < 0) continue;
      const p = clamp(f.t / f.dur, 0, 1);
      const x = f.x0 + (f.x1 - f.x0) * p;
      const y = f.y0 + (f.y1 - f.y0) * p - Math.sin(p * Math.PI) * f.arc;
      if (f.golden) {
        ctx.fillStyle = 'rgba(255, 224, 96, 0.45)';
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      sk.drawSeed(ctx, x, y, 5.5, f.v, p * 4);
    }

    // Riak & cincin efek (termasuk riak air Papan Laut)
    for (let i = 0; i < rings.length; i++) {
      const rg = rings[i];
      const p = 1 - rg.life / rg.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 2.8 * (1 - p) + 0.8;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Partikel kilau skin
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'star') {
        drawStar(ctx, pt.x, pt.y, pt.r * 1.4, pt.r * 0.55, 4, a * 2, pt.color);
      } else if (pt.shape === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - pt.r);
        ctx.lineTo(pt.x + pt.r, pt.y);
        ctx.lineTo(pt.x, pt.y + pt.r);
        ctx.lineTo(pt.x - pt.r, pt.y);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * (0.45 + 0.55 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawBottomControls();

    // Teks melayang ("TEMBAK +8!", "LUMBUNG! MAIN LAGI!", "+1 EMAS!")
    for (let i = 0; i < floaters.length; i++) {
      const fl = floaters[i];
      const a = clamp(fl.life / fl.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '700 ' + fl.size + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(18, 10, 4, 0.9)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function update(dt) {
    if (!match) return;
    match.update(dt);
    syncHud();

    if (shake > 0) shake = Math.max(0, shake - dt * 26);

    for (let i = flyers.length - 1; i >= 0; i--) {
      flyers[i].t += dt;
      if (flyers[i].t >= flyers[i].dur) flyers.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
      } else {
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
  // Menggunakan ai.rand() untuk seluruh keputusan bot, tidak pernah memanggil Math.random()!
  let brain = { match: null, wait: 0 };
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!match || match.done) return;
      if (brain.match !== match) {
        brain = { match, wait: 0.2 };
        // Di mode battle, bot boleh mengaktifkan kecepatan 2x pada medium/hard agar tempo tetap cepat
        if (ai.level !== 'easy') match.speedMult = 2;
      }
      if (match.phase !== 'player_choose' || match.turn !== 0) return;

      brain.wait -= dt;
      if (brain.wait > 0) return;

      const pace = ai.level === 'easy'
        ? 0.55 + ai.rand() * 0.35
        : ai.level === 'medium'
          ? 0.28 + ai.rand() * 0.16
          : 0.14 + ai.rand() * 0.08;
      brain.wait = pace;

      const depth = ai.level === 'easy' ? 1 : ai.level === 'medium' ? 2 : 3;
      const noise = ai.level === 'easy' ? 0.52 : ai.level === 'medium' ? 0.10 : 0.0;
      const pit = chooseMoveMinimax(match.board, 0, match.rules, {
        depth,
        trait: 'strategist',
        noise,
        rand: ai.rand,
        maxNodes: ai.level === 'hard' ? 1000 : 600,
      });
      if (pit >= 0) {
        match.selectedPit = pit;
        match.startMove(pit);
        syncHud();
      }
    });
  }

  shell.ready();
})();
