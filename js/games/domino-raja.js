/* Domino Raja - Gaple Indonesia 28 kartu, 4 pemain (Solo & Berpasangan 2v2), 50 meja 5 babak, AI adil tanpa mengintip. */
(function () {
  'use strict';

  /* ---------- Konstanta Kanvas & Tata Letak ---------- */
  const W = 480;
  const H = 680;

  // Area meja tengah tempat rantai kartu ular berada (selalu auto-fit 100% di dalam kotak ini)
  const TABLE_BOX = { x: 22, y: 122, w: 436, h: 302 };

  // Bilah tombol aksi di atas tangan pemain (cukup besar untuk 1 jempol di layar HP 375px)
  const BTN_LEFT_SIDE = { x: 12, y: 428, w: 222, h: 54 };
  const BTN_RIGHT_SIDE = { x: 246, y: 428, w: 222, h: 54 };
  const BTN_PASS = { x: 54, y: 428, w: 372, h: 54 };
  const BTN_SPEED = { x: 392, y: 432, w: 76, h: 44 };

  // Area kartu di tangan pemain (bawah)
  const HAND_Y_BASE = 536;
  const HAND_CARD_W = 60;
  const HAND_CARD_H = 104;

  const CHAPTERS = [
    null,
    { id: 1, title: 'Pos Ronda',    feltA: '#186344', feltB: '#0d3f2b', wood: '#4f2a12', trim: '#e0ab43', accent: '#ffe17d' },
    { id: 2, title: 'Warung Kopi',  feltA: '#1d5c4c', feltB: '#10382e', wood: '#572f16', trim: '#f0b64a', accent: '#ffd770' },
    { id: 3, title: 'Balai Desa',   feltA: '#15595c', feltB: '#0b3638', wood: '#4a2915', trim: '#e8b64d', accent: '#8cf5e6' },
    { id: 4, title: 'Kapal Pesiar', feltA: '#144173', feltB: '#0b2442', wood: '#182b47', trim: '#f2c85b', accent: '#8cd8ff' },
    { id: 5, title: 'Istana',       feltA: '#5c182c', feltB: '#330b17', wood: '#2e1019', trim: '#ffd659', accent: '#ffe787' },
  ];

  const SEAT_NAMES_SOLO = ['Kamu', 'Kiri', 'Atas', 'Kanan'];
  const SEAT_NAMES_PAIR = ['Kamu', 'Lawan Kiri', 'Rekan', 'Lawan Kanan'];

  /* ---------- Utilitas Dasar Gaple ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function createDeck() {
    const deck = [];
    let id = 0;
    for (let a = 0; a <= 6; a++) {
      for (let b = a; b <= 6; b++) {
        deck.push({ id: id++, a, b });
      }
    }
    return deck;
  }

  function isDouble(card) {
    return card.a === card.b;
  }

  function pipSum(card) {
    return card.a + card.b;
  }

  function handPipSum(hand) {
    let sum = 0;
    for (let i = 0; i < hand.length; i++) sum += hand[i].a + hand[i].b;
    return sum;
  }

  // Putaran Gaple Indonesia: berlawanan jarum jam (Bawah 0 -> Kanan 3 -> Atas 2 -> Kiri 1 -> Bawah 0)
  // Sehingga nextSeat(s) adalah tepat pemain di sebelah kanan s ("lawan kanan").
  function nextSeat(seat) {
    return (seat + 3) % 4;
  }

  function partnerSeat(seat) {
    return (seat + 2) % 4;
  }

  function teamOf(seat) {
    return seat % 2 === 0 ? 0 : 1; // Tim 0: Kamu (0) & Rekan (2); Tim 1: Kiri (1) & Kanan (3)
  }

  function shuffleDeck(deck, rand) {
    const r = rand || Math.random;
    const arr = deck.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function cardMatchesValue(card, val) {
    return card.a === val || card.b === val;
  }

  /** Mengembalikan sisi yang sah untuk satu kartu: [] | ['center'] | ['left'] | ['right'] | ['left', 'right']. */
  function getCardSides(card, leftEnd, rightEnd, opts) {
    const o = opts || {};
    if (leftEnd === null || rightEnd === null) {
      if (o.mustPlaySixSix && !(card.a === 6 && card.b === 6)) return [];
      return ['center'];
    }
    const sides = [];
    if (cardMatchesValue(card, leftEnd)) sides.push('left');
    if (cardMatchesValue(card, rightEnd)) sides.push('right');
    return sides;
  }

  /** Semua langkah sah untuk tangan tertentu: [{ cardIndex, card, side }]. */
  function getLegalMoves(hand, leftEnd, rightEnd, opts) {
    const moves = [];
    for (let i = 0; i < hand.length; i++) {
      const card = hand[i];
      const sides = getCardSides(card, leftEnd, rightEnd, opts);
      for (let j = 0; j < sides.length; j++) {
        moves.push({ cardIndex: i, card, side: sides[j] });
      }
    }
    return moves;
  }

  function findStartingSeatForRound1(hands) {
    // Cari pemegang balak tertinggi (normalnya selalu [6|6] saat 28 kartu dibagi penuh)
    for (let v = 6; v >= 0; v--) {
      for (let s = 0; s < 4; s++) {
        const h = hands[s];
        for (let i = 0; i < h.length; i++) {
          if (h[i].a === v && h[i].b === v) return s;
        }
      }
    }
    // Cadangan bila tangan uji tidak punya balak: kartu berjumlah titik tertinggi
    let bestSeat = 0;
    let bestPip = -1;
    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < hands[s].length; i++) {
        const p = pipSum(hands[s][i]);
        if (p > bestPip) {
          bestPip = p;
          bestSeat = s;
        }
      }
    }
    return bestSeat;
  }

  /* ---------- Definisi 50 Meja Campaign dalam 5 Babak (Bos di 10/20/30/40/50) ---------- */
  function makeTable(def) {
    const chapter = Math.ceil(def.level / 10);
    const isBoss = def.level % 10 === 0;
    const mode = def.mode || 'solo';
    const tags = [];
    if (mode === 'duel') tags.push('Blok 1v1');
    else if (mode === 'pair') tags.push('Tim 2v2');
    else tags.push('Solo 4P');
    if (def.openSix) tags.push('Buka 6-6');
    if (def.balakBonus) tags.push('Balak +' + def.balakBonus);
    if (def.buntuMult && def.buntuMult > 1) tags.push('Buntu ' + def.buntuMult + 'x');
    if (def.twoSideMult && def.twoSideMult > 2) tags.push('Dua Sisi ' + def.twoSideMult + 'x');
    if (def.quickDuel) tags.push('Duel Cepat');

    return {
      level: def.level,
      chapter,
      chapterTitle: CHAPTERS[chapter].title,
      isBoss,
      name: def.name,
      foe: def.foe,
      partner: def.partner || 'Rekan',
      mode,
      targetPoints: def.target,
      openSix: Boolean(def.openSix),
      balakBonus: def.balakBonus || 0,
      buntuMult: def.buntuMult || 1,
      twoSideMult: def.twoSideMult || 2,
      quickDuel: Boolean(def.quickDuel),
      ruleTag: tags.join(' | '),
      aiSkill: def.skill,
      aiNoise: def.noise,
      partnerSkill: def.partnerSkill || (chapter >= 3 ? 'hard' : 'medium'),
      goal: def.goal,
    };
  }

  const campaign = [
    /* ===== BABAK 1 (Lv 1-10): POS RONDA ===== */
    makeTable({ level: 1, name: 'Meja Pos Malam', foe: 'Pak RT', mode: 'solo', target: 35, skill: 'easy', noise: 0.55,
      goal: 'Kumpulkan 35 poin di Pos Ronda! Sambungkan titik yang sama dan habiskan kartumu lebih dulu.' }),
    makeTable({ level: 2, name: 'Lampu Teras', foe: 'Kang Ujang', mode: 'solo', target: 40, skill: 'easy', noise: 0.48,
      goal: 'Capai 40 poin. Buang titik besar lebih awal agar aman bila meja buntu.' }),
    makeTable({ level: 3, name: 'Kentongan Kayu', foe: 'Bang Mamat', mode: 'solo', target: 40, skill: 'easy', noise: 0.44,
      goal: 'Kejar 40 poin lawan tiga warga pos ronda. Waspadai kartu balak di tanganmu.' }),
    makeTable({ level: 4, name: 'Jaga Ronda', foe: 'Mas Eko', mode: 'solo', target: 45, skill: 'easy', noise: 0.40,
      goal: 'Raih 45 poin dan coba akhiri ronde dengan Balak untuk bonus 2x poin!' }),
    makeTable({ level: 5, name: 'Pasangan Pertama', foe: 'Geng Gang 2', partner: 'Kang Dedi', mode: 'pair', target: 45, skill: 'easy', noise: 0.42,
      goal: 'Kenali mode Berpasangan 2v2! Kamu dan Kang Dedi di seberang berbagi poin hingga 45.' }),
    makeTable({ level: 6, name: 'Kopi Sachet', foe: 'Mang Asep', mode: 'solo', target: 45, skill: 'medium', noise: 0.36,
      goal: 'Kalahkan Mang Asep hingga 45 poin. Amati angka yang dilewati lawan kananmu.' }),
    makeTable({ level: 7, name: 'Dua Lawan Dua', foe: 'Tim Ronda Barat', partner: 'Teh Sari', mode: 'pair', target: 50, skill: 'medium', noise: 0.34,
      goal: 'Bekerja sama dengan Teh Sari mencapai 50 poin. Jangan tutup angka andalan rekanmu.' }),
    makeTable({ level: 8, name: 'Balak Terakhir', foe: 'Pak Hansip', mode: 'solo', target: 50, balakBonus: 15, skill: 'medium', noise: 0.30,
      goal: 'Aturan Taruhan Balak +15 aktif! Simpan balak aman untuk menutup ronde dan capai 50 poin.' }),
    makeTable({ level: 9, name: 'Ronda Tengah Malam', foe: 'Tim Gardu Lama', partner: 'Bang Beni', mode: 'pair', target: 55, skill: 'medium', noise: 0.28,
      goal: 'Tembus 55 poin bersama Bang Beni sebelum menantang pemimpin Pos Ronda.' }),
    makeTable({ level: 10, name: 'Tantangan Ketua Ronda', foe: 'Ketua Ronda', mode: 'solo', target: 55, balakBonus: 20, skill: 'medium', noise: 0.24,
      goal: 'BOS BABAK 1: Kalahkan Ketua Ronda di meja Taruhan Balak (+20) hingga 55 poin!' }),

    /* ===== BABAK 2 (Lv 11-20): WARUNG KOPI ===== */
    makeTable({ level: 11, name: 'Meja Kopi Tubruk', foe: 'Cak Man', mode: 'solo', target: 55, openSix: true, skill: 'medium', noise: 0.26,
      goal: 'Syarat Buka Balak 6 aktif! Pemegang [6|6] wajib membuka meja. Raih 55 poin di Warung Kopi.' }),
    makeTable({ level: 12, name: 'Gorengan Hangat', foe: 'Tim Meja Sudut', partner: 'Mbak Yuni', mode: 'pair', target: 55, skill: 'medium', noise: 0.24,
      goal: 'Main berpasangan bersama Mbak Yuni dan kalahkan Tim Meja Sudut hingga 55 poin.' }),
    makeTable({ level: 13, name: 'Taruhan Balak', foe: 'Bang Jali', mode: 'solo', target: 60, balakBonus: 20, skill: 'medium', noise: 0.24,
      goal: 'Bonus Balak +20 aktif! Incar Tutup Balak 2x dan capai 60 poin atas Bang Jali.' }),
    makeTable({ level: 14, name: 'Teh Tarik Sore', foe: 'Pak Kumis', mode: 'solo', target: 60, openSix: true, skill: 'medium', noise: 0.22,
      goal: 'Buka Balak 6 melawan Pak Kumis. Jaga variasi angka di tanganmu menuju 60 poin.' }),
    makeTable({ level: 15, name: 'Duo Warkop', foe: 'Tim Kopi Hitam', partner: 'Mas Riko', mode: 'pair', target: 60, balakBonus: 20, skill: 'medium', noise: 0.22,
      goal: 'Berpasangan dengan Mas Riko dengan Bonus Balak +20. Capai 60 poin lebih dulu.' }),
    makeTable({ level: 16, name: 'Meja Pojok Ramai', foe: 'Om Hendra', mode: 'solo', target: 65, skill: 'medium', noise: 0.20,
      goal: 'Om Hendra gemar membuang titik besar cepat. Kunci langkah kanannya hingga 65 poin.' }),
    makeTable({ level: 17, name: 'Adu Ujung Enam', foe: 'Tim Susu Jahe', partner: 'Kang Heri', mode: 'pair', target: 65, openSix: true, skill: 'medium', noise: 0.19,
      goal: 'Buka Balak 6 dalam duel berpasangan bersama Kang Heri menuju 65 poin.' }),
    makeTable({ level: 18, name: 'Sapu Meja Kopi', foe: 'Koh Rudi', mode: 'solo', target: 65, balakBonus: 20, skill: 'medium', noise: 0.18,
      goal: 'Incar Tutup Dua Sisi atau Tutup Balak (+20) untuk menundukkan Koh Rudi di 65 poin.' }),
    makeTable({ level: 19, name: 'Semifinal Warkop', foe: 'Tim Juara Lama', partner: 'Neng Wulan', mode: 'pair', target: 70, openSix: true, skill: 'medium', noise: 0.17,
      goal: 'Satu langkah menuju Bos Warung Kopi! Ungguli Tim Juara Lama hingga 70 poin.' }),
    makeTable({ level: 20, name: 'Duel Juara Warung Kopi', foe: 'Juara Warung Kopi', mode: 'solo', target: 70, openSix: true, balakBonus: 25, skill: 'medium', noise: 0.14,
      goal: 'BOS BABAK 2: Taklukkan Juara Warung Kopi dengan Buka 6-6 dan Balak +25 hingga 70 poin!' }),

    /* ===== BABAK 3 (Lv 21-30): BALAI DESA ===== */
    makeTable({ level: 21, name: 'Serambi Balai', foe: 'Tim Dusun Utara', partner: 'Pak Lurah', mode: 'pair', target: 65, skill: 'medium', noise: 0.20,
      goal: 'Selamat datang di Balai Desa! Gandeng Pak Lurah dalam 2v2 yang kompak menuju 65 poin.' }),
    makeTable({ level: 22, name: 'Kerja Sama Erat', foe: 'Tim Dusun Selatan', partner: 'Bu RT', mode: 'pair', target: 70, skill: 'medium', noise: 0.18,
      goal: 'Perhatikan angka yang dilewati lawan dan buka jalan bagi Bu RT hingga 70 poin.' }),
    makeTable({ level: 23, name: 'Ujian Mandiri', foe: 'Carik Desa', mode: 'solo', target: 65, openSix: true, skill: 'medium', noise: 0.17,
      goal: 'Laga solo melawan Carik Desa dengan Buka Balak 6. Raih 65 poin untuk maju.' }),
    makeTable({ level: 24, name: 'Balak Balai', foe: 'Tim Karang Taruna', partner: 'Mas Bagas', mode: 'pair', target: 70, balakBonus: 20, skill: 'medium', noise: 0.16,
      goal: 'Bonus Balak +20 aktif di meja 2v2! Bantu Mas Bagas menutup ronde hingga 70 poin.' }),
    makeTable({ level: 25, name: 'Adu Sinyal', foe: 'Tim Sawah Wetan', partner: 'Mbak Dewi', mode: 'pair', target: 75, skill: 'hard', noise: 0.18,
      goal: 'Lawan mulai membaca kartu lewat! Koordinasi rapi bersama Mbak Dewi hingga 75 poin.' }),
    makeTable({ level: 26, name: 'Kunci Kanan', foe: 'Mandor Jaya', mode: 'solo', target: 70, balakBonus: 20, skill: 'hard', noise: 0.17,
      goal: 'Mandor Jaya pintar menekan ujung. Kunci lawan kananmu dan tembus 70 poin.' }),
    makeTable({ level: 27, name: 'Pasangan Tangguh', foe: 'Tim Gaple Kulon', partner: 'Kang Agus', mode: 'pair', target: 75, openSix: true, skill: 'hard', noise: 0.16,
      goal: 'Buka Balak 6 di duel 2v2 ketat bersama Kang Agus hingga 75 poin.' }),
    makeTable({ level: 28, name: 'Pesta Panen', foe: 'Tim Lumbung Desa', partner: 'Nyi Rini', mode: 'pair', target: 80, balakBonus: 20, skill: 'hard', noise: 0.15,
      goal: 'Kumpulkan 80 poin bersama Nyi Rini dengan Bonus Balak +20 di Balai Desa.' }),
    makeTable({ level: 29, name: 'Gerbang Tetua', foe: 'Penjaga Balai', mode: 'solo', target: 75, openSix: true, skill: 'hard', noise: 0.14,
      goal: 'Kalahkan Penjaga Balai dalam laga solo Buka 6-6 hingga 75 poin sebelum Bos Babak 3.' }),
    makeTable({ level: 30, name: 'Ujian Tetua Balai Desa', foe: 'Tetua Balai Desa', partner: 'Pendekar Desa', mode: 'pair', target: 85, balakBonus: 25, skill: 'hard', noise: 0.12,
      goal: 'BOS BABAK 3: Bersama Pendekar Desa, tumbangkan Tetua Balai Desa hingga 85 poin!' }),

    /* ===== BABAK 4 (Lv 31-40): KAPAL PESIAR ===== */
    makeTable({ level: 31, name: 'Dek Bintang', foe: 'Tuan Pelaut', mode: 'solo', target: 75, buntuMult: 1.5, skill: 'hard', noise: 0.15,
      goal: 'Aturan Poin Buntu 1.5x aktif di Kapal Pesiar! Simpan titik kecil bila meja mulai terkunci.' }),
    makeTable({ level: 32, name: 'Duel Cepat Kabin', foe: 'Nona Angin', mode: 'solo', target: 45, quickDuel: true, skill: 'hard', noise: 0.14,
      goal: 'DUEL CEPAT! Hanya 45 poin untuk menang, satu ronde besar bisa langsung menentukan!' }),
    makeTable({ level: 33, name: 'Ruang Biru Emas', foe: 'Tim Mualim', partner: 'Nakhoda Muda', mode: 'pair', target: 80, twoSideMult: 3, skill: 'hard', noise: 0.14,
      goal: 'Bonus Dua Sisi 3x aktif! Incar kartu terakhir yang cocok di kedua ujung hingga 80 poin.' }),
    makeTable({ level: 34, name: 'Angin Haluan', foe: 'Komandan Dek', mode: 'solo', target: 80, buntuMult: 1.5, openSix: true, skill: 'hard', noise: 0.13,
      goal: 'Buka 6-6 dan Poin Buntu 1.5x melawan Komandan Dek menuju 80 poin.' }),
    makeTable({ level: 35, name: 'Pasangan Samudra', foe: 'Tim VIP Pesiar', partner: 'Putri Ombak', mode: 'pair', target: 85, buntuMult: 1.5, skill: 'hard', noise: 0.12,
      goal: 'Bersama Putri Ombak, kendalikan sisa titik buntu (1.5x) untuk mencapai 85 poin.' }),
    makeTable({ level: 36, name: 'Kilat Geladak', foe: 'Baron Laut', mode: 'solo', target: 50, quickDuel: true, twoSideMult: 3, skill: 'hard', noise: 0.12,
      goal: 'Duel Cepat 50 poin dengan Dua Sisi 3x! Menangkan ronde pembuka lawan Baron Laut.' }),
    makeTable({ level: 37, name: 'Lampu Kristal', foe: 'Nyonya Safir', mode: 'solo', target: 85, balakBonus: 20, twoSideMult: 3, skill: 'hard', noise: 0.11,
      goal: 'Kombinasi Balak +20 dan Dua Sisi 3x. Tunjukkan ketajamanmu hingga 85 poin.' }),
    makeTable({ level: 38, name: 'Anjungan Malam', foe: 'Tim Perwira', partner: 'Kelasi Emas', mode: 'pair', target: 85, openSix: true, buntuMult: 1.5, skill: 'hard', noise: 0.10,
      goal: 'Kerja sama presisi bersama Kelasi Emas dengan Buka 6-6 dan Buntu 1.5x hingga 85 poin.' }),
    makeTable({ level: 39, name: 'Sebelum Dermaga', foe: 'Wakil Kapten', mode: 'solo', target: 90, twoSideMult: 3, skill: 'hard', noise: 0.09,
      goal: 'Hadapi Wakil Kapten yang lihai mengunci ujung di meja Dua Sisi 3x hingga 90 poin.' }),
    makeTable({ level: 40, name: 'Tantangan Kapten Pesiar', foe: 'Kapten Pesiar', mode: 'solo', target: 90, buntuMult: 1.5, twoSideMult: 3, skill: 'hard', noise: 0.08,
      goal: 'BOS BABAK 4: Kalahkan Kapten Pesiar dengan Buntu 1.5x dan Dua Sisi 3x hingga 90 poin!' }),

    /* ===== BABAK 5 (Lv 41-50): ISTANA ===== */
    makeTable({ level: 41, name: 'Gerbang Marmer', foe: 'Pengawal Istana', mode: 'solo', target: 80, openSix: true, skill: 'hard', noise: 0.10,
      goal: 'Babak Akhir di Istana! Lawan cerdik membaca kartu lewat. Capai 80 poin dari Buka 6-6.' }),
    makeTable({ level: 42, name: 'Aula Beludru', foe: 'Tim Bangsawan', partner: 'Ksatria Muda', mode: 'pair', target: 85, balakBonus: 20, skill: 'hard', noise: 0.09,
      goal: 'Gandeng Ksatria Muda melawan Tim Bangsawan dengan Balak +20 hingga 85 poin.' }),
    makeTable({ level: 43, name: 'Meja Kunci Emas', foe: 'Menteri Taktik', mode: 'solo', target: 85, buntuMult: 1.5, skill: 'hard', noise: 0.09,
      goal: 'Menteri Taktik ahli membuntu meja (1.5x). Kelola titik kecilmu menuju 85 poin.' }),
    makeTable({ level: 44, name: 'Dua Ujung Raja', foe: 'Pangeran Balak', mode: 'solo', target: 90, balakBonus: 25, twoSideMult: 3, skill: 'hard', noise: 0.08,
      goal: 'Balak +25 dan Dua Sisi 3x! Adu strategi akhir ronde lawan Pangeran Balak hingga 90 poin.' }),
    makeTable({ level: 45, name: 'Dewan Kerajaan', foe: 'Tim Penasihat', partner: 'Putri Mahkota', mode: 'pair', target: 95, openSix: true, buntuMult: 1.5, skill: 'hard', noise: 0.08,
      goal: 'Dampingi Putri Mahkota menghadapi Tim Penasihat di meja 95 poin Buka 6-6.' }),
    makeTable({ level: 46, name: 'Duel Singgasana', foe: 'Patih Agung', mode: 'solo', target: 95, balakBonus: 25, skill: 'hard', noise: 0.07,
      goal: 'Patih Agung selalu menghitung angka mati. Kunci langkah kanannya menuju 95 poin.' }),
    makeTable({ level: 47, name: 'Kilat Kerajaan', foe: 'Ratu Gaple', mode: 'solo', target: 60, quickDuel: true, twoSideMult: 3, skill: 'hard', noise: 0.06,
      goal: 'Duel Cepat Istana 60 poin lawan Ratu Gaple! Satu Tutup Dua Sisi 3x bisa membalikkan laga.' }),
    makeTable({ level: 48, name: 'Pasangan Agung', foe: 'Tim Panglima', partner: 'Adipati Emas', mode: 'pair', target: 100, balakBonus: 25, buntuMult: 1.5, skill: 'hard', noise: 0.05,
      goal: 'Laga 2v2 puncak 100 poin bersama Adipati Emas melawan Tim Panglima Istana.' }),
    makeTable({ level: 49, name: 'Pintu Maharaja', foe: 'Jawara Istana', mode: 'solo', target: 100, openSix: true, twoSideMult: 3, skill: 'hard', noise: 0.04,
      goal: 'Ujian terakhir sebelum takhta: tumbangkan Jawara Istana hingga 100 poin.' }),
    makeTable({ level: 50, name: 'Takhta Maharaja Gaple', foe: 'Maharaja Gaple', mode: 'solo', target: 105, balakBonus: 25, buntuMult: 1.5, twoSideMult: 3, skill: 'hard', noise: 0.02,
      goal: 'BOS AKHIR BABAK 5: Kalahkan Maharaja Gaple hingga 105 poin untuk meraih gelar Domino Raja!' }),
  ];

  /* ---------- Algoritma Tata Letak Rantai Ular Berbelok (Auto-Fit 1..28 Kartu) ---------- */
  function computeChainLayout(chain, box) {
    const b = box || TABLE_BOX;
    if (!chain || chain.length === 0) {
      return { items: [], scale: 1, leftBadge: null, rightBadge: null, bounds: null };
    }

    const N = chain.length;
    const L = 62;
    const T = 34;
    const GAP = 4;
    const ROW_PITCH = T + L + GAP * 2; // 104: jarak baris cukup besar agar balak tegak tidak pernah tabrakan

    // Jumlah kartu datar per baris disesuaikan panjang rantai agar proporsional & tidak pernah keluar kotak
    const runLen = N <= 6 ? 6 : N <= 20 ? 6 : 7;

    const raw = [];
    let idx = 0;
    let row = 0;
    let curX = 0;

    while (idx < N) {
      const dir = row % 2 === 0 ? 1 : -1;
      const rowY = row * ROW_PITCH;
      let lastInRow = null;

      for (let pos = 0; pos < runLen && idx < N; pos++, idx++) {
        const entry = chain[idx];
        // Balak tegak (melintang 90 derajat) hanya di tengah baris datar agar belokan sudut selalu mulus
        const perp = entry.isDouble && pos > 0 && pos < runLen - 1 && idx < N - 1;
        const tw = perp ? T : L;
        const th = perp ? L : T;
        const cx = dir > 0 ? curX + tw * 0.5 : curX - tw * 0.5;
        const cy = rowY;
        const ori = perp ? 'V' : 'H';
        const valA = perp ? entry.leftVal : (dir > 0 ? entry.leftVal : entry.rightVal);
        const valB = perp ? entry.rightVal : (dir > 0 ? entry.rightVal : entry.leftVal);

        lastInRow = {
          index: idx,
          card: entry.card,
          cx,
          cy,
          tw,
          th,
          orientation: ori,
          valA,
          valB,
          isDouble: entry.isDouble,
          dir: dir > 0 ? 'R' : 'L',
        };
        raw.push(lastInRow);
        curX = dir > 0 ? curX + tw + GAP : curX - tw - GAP;
      }

      // Kartu belokan 90 derajat ke bawah menuju baris berikutnya
      if (idx < N && lastInRow) {
        const entry = chain[idx++];
        const turnCx = dir > 0
          ? lastInRow.cx + lastInRow.tw * 0.5 - T * 0.5
          : lastInRow.cx - lastInRow.tw * 0.5 + T * 0.5;
        const turnCy = rowY + T * 0.5 + GAP + L * 0.5;

        raw.push({
          index: idx - 1,
          card: entry.card,
          cx: turnCx,
          cy: turnCy,
          tw: T,
          th: L,
          orientation: 'V',
          valA: entry.leftVal,
          valB: entry.rightVal,
          isDouble: entry.isDouble,
          dir: 'D',
        });

        // Baris berikut mulai tepat menyambung dari tepi luar kartu belokan
        const nextDir = -dir;
        curX = nextDir < 0 ? turnCx + T * 0.5 : turnCx - T * 0.5;
        row += 1;
      }
    }

    // Lencana penanda ujung KIRI (tile 0) dan KANAN (tile N-1)
    const BADGE_R = 16;
    const BADGE_OFF = 22;
    const first = raw[0];
    const last = raw[raw.length - 1];

    const rawLeftBadge = {
      x: first.cx - first.tw * 0.5 - BADGE_OFF,
      y: first.cy,
      val: chain[0].leftVal,
    };
    const rawRightBadge = last.dir === 'D'
      ? { x: last.cx, y: last.cy + last.th * 0.5 + BADGE_OFF, val: chain[N - 1].rightVal }
      : last.dir === 'L'
        ? { x: last.cx - last.tw * 0.5 - BADGE_OFF, y: last.cy, val: chain[N - 1].rightVal }
        : { x: last.cx + last.tw * 0.5 + BADGE_OFF, y: last.cy, val: chain[N - 1].rightVal };

    // Hitung bounding box total (kartu + kedua lencana ujung) lalu auto-fit ke TABLE_BOX
    let minX = Math.min(rawLeftBadge.x - BADGE_R, rawRightBadge.x - BADGE_R);
    let maxX = Math.max(rawLeftBadge.x + BADGE_R, rawRightBadge.x + BADGE_R);
    let minY = Math.min(rawLeftBadge.y - BADGE_R, rawRightBadge.y - BADGE_R);
    let maxY = Math.max(rawLeftBadge.y + BADGE_R, rawRightBadge.y + BADGE_R);

    for (let i = 0; i < raw.length; i++) {
      const t = raw[i];
      if (t.cx - t.tw * 0.5 < minX) minX = t.cx - t.tw * 0.5;
      if (t.cx + t.tw * 0.5 > maxX) maxX = t.cx + t.tw * 0.5;
      if (t.cy - t.th * 0.5 < minY) minY = t.cy - t.th * 0.5;
      if (t.cy + t.th * 0.5 > maxY) maxY = t.cy + t.th * 0.5;
    }

    const pad = 12;
    const availW = Math.max(40, b.w - pad * 2);
    const availH = Math.max(40, b.h - pad * 2);
    const contentW = Math.max(1, maxX - minX);
    const contentH = Math.max(1, maxY - minY);
    const scale = Math.min(1.06, availW / contentW, availH / contentH);

    const midX = (minX + maxX) * 0.5;
    const midY = (minY + maxY) * 0.5;
    const centerX = b.x + b.w * 0.5;
    const centerY = b.y + b.h * 0.5;

    const tx = (v) => centerX + (v - midX) * scale;
    const ty = (v) => centerY + (v - midY) * scale;

    const items = raw.map((t) => ({
      index: t.index,
      card: t.card,
      x: tx(t.cx),
      y: ty(t.cy),
      w: t.tw * scale,
      h: t.th * scale,
      orientation: t.orientation,
      valA: t.valA,
      valB: t.valB,
      isDouble: t.isDouble,
      dir: t.dir,
    }));

    const badgeRadius = Math.max(11, Math.min(18, BADGE_R * scale));
    const leftBadge = { x: tx(rawLeftBadge.x), y: ty(rawLeftBadge.y), r: badgeRadius, val: rawLeftBadge.val };
    const rightBadge = { x: tx(rawRightBadge.x), y: ty(rawRightBadge.y), r: badgeRadius, val: rawRightBadge.val };

    return {
      items,
      scale,
      leftBadge,
      rightBadge,
      bounds: {
        minX: tx(minX),
        maxX: tx(maxX),
        minY: ty(minY),
        maxY: ty(maxY),
      },
    };
  }

  /* ---------- AI 100% ADIL: DILARANG KERAS MENGINTIP TANGAN LAWAN ---------- */
  /**
   * Fungsi keputusan AI HANYA menerima informasi publik + tangan AI itu sendiri (`view.myHand`):
   *   view = {
   *     seat, myHand, leftEnd, rightEnd, chainLength,
   *     playedCards, passedEnds, handCounts, mode, partnerSeat, mustPlaySixSix
   *   }
   * Tidak menerima atau membaca tangan pemain lain sama sekali!
   */
  function chooseAiMove(view, opts) {
    const o = opts || {};
    const rand = o.rand || Math.random;
    const skill = o.skill || 'medium';
    const noise = o.noise !== undefined ? o.noise : (skill === 'easy' ? 0.65 : skill === 'medium' ? 0.16 : 0.0);

    const myHand = view.myHand;
    const moves = getLegalMoves(myHand, view.leftEnd, view.rightEnd, {
      mustPlaySixSix: Boolean(view.mustPlaySixSix),
    });

    if (moves.length === 0) return null; // Wajib lewat
    if (moves.length === 1) return moves[0];

    // Tingkat Easy: sering memilih kartu sah acak tanpa membaca kartu lewat lawan
    if (skill === 'easy') {
      if (rand() < Math.max(0.55, noise)) {
        return moves[Math.floor(rand() * moves.length)];
      }
      // Kadang hanya memilih kartu dengan titik lebih besar secara sederhana
      let best = moves[0];
      let bestVal = -Infinity;
      for (let i = 0; i < moves.length; i++) {
        const sc = pipSum(moves[i].card) + (rand() - 0.5) * 6;
        if (sc > bestVal) { bestVal = sc; best = moves[i]; }
      }
      return best;
    }

    // Hitung kemunculan tiap angka 0..6 HANYA dari kartu terbuka di meja + tangan sendiri
    const seen = [0, 0, 0, 0, 0, 0, 0];
    const played = view.playedCards || [];
    for (let i = 0; i < played.length; i++) {
      const c = played[i];
      seen[c.a] += 1;
      if (c.b !== c.a) seen[c.b] += 1;
    }
    const mySuitCount = [0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < myHand.length; i++) {
      const c = myHand[i];
      mySuitCount[c.a] += 1;
      seen[c.a] += 1;
      if (c.b !== c.a) {
        mySuitCount[c.b] += 1;
        seen[c.b] += 1;
      }
    }

    const unseen = seen.map((n) => Math.max(0, 7 - n));
    const rightOpp = view.mode === 'duel' ? partnerSeat(view.seat) : nextSeat(view.seat);
    const leftOpp = (view.seat + 1) % 4;
    const isPair = view.mode === 'pair' && view.partnerSeat !== null && view.partnerSeat !== undefined;
    const partner = isPair ? view.partnerSeat : -1;
    const passed = view.passedEnds || [[], [], [], []];
    const counts = view.handCounts || [7, 7, 7, 7];

    const seatPassed = (s, val) => {
      const p = passed[s];
      if (!p) return false;
      return Array.isArray(p) ? p.includes(val) : Boolean(p & (1 << val));
    };

    const myTotalPips = handPipSum(myHand);
    const isHard = skill === 'hard';

    const ranked = [];
    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      const card = mv.card;
      const side = mv.side;
      let score = 0;

      // Hitung ujung baru setelah memasang kartu ini
      let newLeft;
      let newRight;
      if (side === 'center') {
        newLeft = card.a;
        newRight = card.b;
      } else if (side === 'left') {
        newLeft = card.a === view.leftEnd ? card.b : card.a;
        newRight = view.rightEnd;
      } else {
        newLeft = view.leftEnd;
        newRight = card.a === view.rightEnd ? card.b : card.a;
      }

      // 1. Jika ini kartu terakhir -> langsung menang! Cek bonus balak / dua sisi
      if (myHand.length === 1) {
        const bothMatch = view.leftEnd !== null && cardMatchesValue(card, view.leftEnd) && cardMatchesValue(card, view.rightEnd);
        score += 500 + (isDouble(card) ? 80 : 0) + (bothMatch ? 90 : 0);
      }

      // 2. Buang titik besar lebih awal untuk antisipasi buntu
      score += pipSum(card) * (isHard ? 2.4 : 2.0);

      // 3. Keamanan balak: balak tanpa cadangan angka yang sama rawan mati, segera buang!
      if (isDouble(card)) {
        const support = mySuitCount[card.a] - 1;
        if (support === 0) score += 16 + card.a * 1.6;
        else if (myHand.length === 2 && isHard) {
          // Kalau sisa 2 kartu dan masih ada dukungan, pertimbangkan simpan balak untuk Tutup Balak 2x
          score -= 5;
        } else {
          score += 6 + card.a * 0.8;
        }
      }

      // 4. Hitung kelenturan tangan sendiri setelah kartu ini dibuang
      const remSuit = mySuitCount.slice();
      remSuit[card.a] -= 1;
      if (card.b !== card.a) remSuit[card.b] -= 1;

      let distinctLeft = 0;
      for (let v = 0; v <= 6; v++) if (remSuit[v] > 0) distinctLeft++;
      score += distinctLeft * (isHard ? 4.2 : 3.2);

      // Apakah kita sendiri masih bisa menyambung di ujung baru nanti?
      const coverL = remSuit[newLeft] > 0;
      const coverR = remSuit[newRight] > 0;
      if (coverL && coverR) score += 10;
      else if (coverL || coverR) score += 4;
      else if (myHand.length > 1) score -= 12;

      // Dominasi angka sendiri (strategi utama Gaple): dorong angka yang banyak kita pegang!
      if (isHard) {
        if (remSuit[newLeft] >= 2) score += remSuit[newLeft] * 3.5;
        if (newRight !== newLeft && remSuit[newRight] >= 2) score += remSuit[newRight] * 3.5;
        // Jika kedua ujung sama dan kita pegang angka itu -> kendali penuh meja!
        if (newLeft === newRight && remSuit[newLeft] >= 1) score += 8 + remSuit[newLeft] * 3;
      }

      // 5. Jika sisa 2 kartu, incar peluang Tutup Balak / Tutup Dua Sisi pada giliran berikutnya
      if (isHard && myHand.length === 2) {
        const remCard = myHand[0].id === card.id ? myHand[1] : myHand[0];
        const remMatchesL = cardMatchesValue(remCard, newLeft);
        const remMatchesR = cardMatchesValue(remCard, newRight);
        if (remMatchesL && remMatchesR) score += 18;
        if (isDouble(remCard) && (remMatchesL || remMatchesR)) score += 14;
      }

      // 6. Strategi membaca kartu lewat (informasi publik) & angka habis (khusus Hard + parsial di Medium)
      if (isHard) {
        // Kunci lawan kanan (giliran tepat setelah kita!)
        const rightMissL = seatPassed(rightOpp, newLeft);
        const rightMissR = seatPassed(rightOpp, newRight);
        if (rightMissL && rightMissR) score += 34;
        else if (rightMissL || rightMissR) score += 13;

        // Jika lawan kanan tinggal 1-2 kartu, sangat prioritaskan angka yang dia lewati!
        if (counts[rightOpp] <= 2) {
          if (rightMissL && rightMissR) score += 28;
          else if (rightMissL || rightMissR) score += 14;
        }

        // Di mode Berpasangan 2v2: bantu rekan di seberang!
        if (isPair) {
          const partMissL = seatPassed(partner, newLeft);
          const partMissR = seatPassed(partner, newRight);
          if (partMissL && partMissR) score -= 32;
          else if (partMissL || partMissR) score -= 9;
          else score += 8;

          // Jika rekan hampir habis kartu (<= 2), hindari angka yang pernah dilewati rekan
          if (counts[partner] <= 2) {
            if (!partMissL && !partMissR) score += 16;
            if (partMissL && partMissR) score -= 24;
          }

          // Tekan juga lawan kiri bila hampir habis
          if (counts[leftOpp] <= 2) {
            if (seatPassed(leftOpp, newLeft) && seatPassed(leftOpp, newRight)) score += 16;
          }
        } else {
          // Di mode Solo, tekan siapa pun yang kartunya paling sedikit (<= 2)
          for (let s = 0; s < 4; s++) {
            if (s === view.seat || counts[s] === 0) continue;
            if (counts[s] <= 2) {
              const mL = seatPassed(s, newLeft);
              const mR = seatPassed(s, newRight);
              if (mL && mR) score += 18;
              else if (mL || mR) score += 7;
            }
          }
        }

        // Evaluasi mengunci meja menjadi Buntu jika semua sisa angka tertentu sudah habis
        const deadL = unseen[newLeft] === 0;
        const deadR = unseen[newRight] === 0;
        const remPips = myTotalPips - pipSum(card);
        if (deadL && deadR) {
          // Meja akan buntu total kecuali kita sendiri pegang; menguntungkan bila sisa titik kita sangat kecil!
          score += remPips <= 8 ? 26 : remPips <= 14 ? 8 : -20;
        } else if (deadL || deadR) {
          score += (coverL || coverR) ? 9 : -4;
        }

        // Hindari mengubah angka yang sudah membuat lawan kanan lewat, kecuali menguntungkan
        if (view.leftEnd !== null && seatPassed(rightOpp, view.leftEnd) && side === 'left' && newLeft !== view.leftEnd) {
          score -= 7;
        }
        if (view.rightEnd !== null && seatPassed(rightOpp, view.rightEnd) && side === 'right' && newRight !== view.rightEnd) {
          score -= 7;
        }
      } else {
        // Medium: sedikit peka pada angka lewat lawan kanan
        if (seatPassed(rightOpp, newLeft) && seatPassed(rightOpp, newRight)) score += 12;
        if (isPair && seatPassed(partner, newLeft) && seatPassed(partner, newRight)) score -= 12;
      }

      score += (rand() - 0.5) * 0.6;
      ranked.push({ mv, score });
    }

    ranked.sort((a, b) => b.score - a.score);

    // Kesalahan terukur sesuai tingkat level
    if (noise > 0 && ranked.length > 1 && rand() < noise) {
      const pool = Math.min(ranked.length, noise >= 0.35 ? 4 : 2);
      return ranked[1 + Math.floor(rand() * (pool - 1))].mv;
    }

    return ranked[0].mv;
  }

  /* ---------- Mesin Pertandingan Gaple ---------- */
  function duelTable(skill, friend) {
    const easy = skill === 'easy';
    const hard = skill === 'hard';
    return makeTable({
      level: 1, mode: 'duel', name: 'Domino Blok', skill,
      foe: friend ? 'Teman' : easy ? 'AI Santai' : hard ? 'AI Jago' : 'AI Tangguh',
    });
  }

  function createMatch(levelDef, onEvent, opts) {
    const o = opts || {};
    const fast = Boolean(o.fast);
    const emit = onEvent || function () {};
    const isPair = levelDef.mode === 'pair';
    const duel = levelDef.mode === 'duel';
    const net = o.net;
    const after = duel ? partnerSeat : nextSeat;
    // Di meja blok selalu bergantian, termasuk ketika lewat. Lawan hanya bisa
    // merespons setelah membaca langkah kita, jadi cukup kirim langkah terakhir.
    let ply = 0;
    let pending = null;
    function record(seat, action) {
      if (!net) return;
      ply++;
      if (seat === 0) net.publish({ ply, ...action });
    }

    const match = {
      levelDef,
      level: levelDef.level,
      chapter: levelDef.chapter,
      mode: levelDef.mode,
      isPair,
      duel,
      online: Boolean(net),
      targetPoints: levelDef.targetPoints,
      round: 0,
      maxRounds: 8,

      // Poin meja: solo -> [p0, p1, p2, p3], pair -> [team0, team1]
      matchPoints: isPair ? [0, 0] : [0, 0, 0, 0],
      roundsWon: 0,
      roundsLost: 0,
      specialCloses: 0,
      blocksCaused: 0,
      score: 0,
      done: false,

      // Keadaan ronde aktif
      hands: [[], [], [], []],
      chain: [],
      leftEnd: null,
      rightEnd: null,
      passedMask: [0, 0, 0, 0], // bitmask publik angka 0..6 yang pernah dilewati tiap kursi
      consecutivePasses: 0,
      turn: 0,
      lastStarterSeat: 0,
      lastPlayerWhoExposed: -1,
      mustPlaySixSixNow: false,

      phase: 'player_turn', // 'player_turn' | 'ai_think' | 'card_anim' | 'round_over' | 'done'
      selectedCardIdx: -1,
      hoverCardIdx: -1,
      speedMult: 1,
      aiWait: 0,
      roundBannerWait: 0,
      lastRoundInfo: null,
      statusText: '',
      anim: null,

      addLiveScore(pts) {
        if (duel || pts <= 0) return;
        this.score += Math.round(pts);
      },

      seatName(seat) {
        if (seat === 0) return 'Kamu';
        if (duel) return this.levelDef.foe;
        if (this.isPair) {
          if (seat === 2) return this.levelDef.partner || 'Rekan';
          return SEAT_NAMES_PAIR[seat];
        }
        if (seat === 2 && this.levelDef.isBoss) return this.levelDef.foe;
        return SEAT_NAMES_SOLO[seat];
      },

      playerPoints() {
        return this.matchPoints[0];
      },

      bestOpponentPoints() {
        if (this.isPair) return this.matchPoints[1];
        return Math.max(this.matchPoints[1], this.matchPoints[2], this.matchPoints[3]);
      },

      /** Kembalikan tampilan publik yang 100% adil untuk AI kursi `seat` (TANPA tangan kursi lain!). */
      buildPublicView(seat) {
        const playedCards = [];
        for (let i = 0; i < this.chain.length; i++) {
          const c = this.chain[i].card;
          playedCards.push({ a: c.a, b: c.b });
        }
        const passedEnds = [0, 1, 2, 3].map((s) => {
          const arr = [];
          const m = this.passedMask[s];
          for (let v = 0; v <= 6; v++) if (m & (1 << v)) arr.push(v);
          return arr;
        });
        return {
          seat,
          myHand: this.hands[seat].map((c) => ({ id: c.id, a: c.a, b: c.b })),
          leftEnd: this.leftEnd,
          rightEnd: this.rightEnd,
          chainLength: this.chain.length,
          playedCards,
          passedEnds,
          handCounts: [
            this.hands[0].length,
            this.hands[1].length,
            this.hands[2].length,
            this.hands[3].length,
          ],
          mode: this.mode,
          partnerSeat: this.isPair ? partnerSeat(seat) : null,
          mustPlaySixSix: this.mustPlaySixSixNow && this.chain.length === 0,
        };
      },

      legalMovesFor(seat) {
        return getLegalMoves(this.hands[seat], this.leftEnd, this.rightEnd, {
          mustPlaySixSix: this.mustPlaySixSixNow && this.chain.length === 0,
        });
      },

      canSeatPass(seat) {
        return this.legalMovesFor(seat).length === 0;
      },

      startRound(forcedStarterSeat) {
        this.round += 1;
        const deck = shuffleDeck(createDeck(), o.rand || Math.random);
        // Blok dua pemain. Masing-masing mendapat tujuh kartu, sisanya
        // disisihkan tertutup. Pemain lokal selalu duduk di bawah (kursi 0).
        const second = net && !net.first;
        const firstHand = deck.slice(0, 7);
        const secondHand = deck.slice(7, 14);
        this.hands = duel ? [
          second ? secondHand : firstHand, [],
          second ? firstHand : secondHand, [],
        ] : [
          firstHand,
          secondHand,
          deck.slice(14, 21),
          deck.slice(21, 28),
        ];
        // Urutkan tangan pemain agar nyaman dibaca (dari titik rendah ke tinggi)
        this.hands[0].sort((x, y) => (x.a + x.b) - (y.a + y.b) || x.a - y.a);

        this.chain = [];
        this.leftEnd = null;
        this.rightEnd = null;
        this.passedMask = [0, 0, 0, 0];
        this.consecutivePasses = 0;
        this.selectedCardIdx = -1;
        this.lastPlayerWhoExposed = -1;
        this.lastRoundInfo = null;
        this.anim = null;

        if (duel) {
          this.turn = second ? 2 : 0;
        } else if (this.round === 1 || this.levelDef.openSix) {
          this.turn = findStartingSeatForRound1(this.hands);
          this.mustPlaySixSixNow = Boolean(this.levelDef.openSix) && this.hands[this.turn].some((c) => c.a === 6 && c.b === 6);
        } else {
          this.turn = forcedStarterSeat !== undefined ? forcedStarterSeat : this.lastStarterSeat;
          this.mustPlaySixSixNow = false;
        }
        this.lastStarterSeat = this.turn;

        this.enterTurn();
        emit('round_start', { round: this.round, starter: this.turn });
      },

      enterTurn() {
        if (this.done) return;
        this.selectedCardIdx = -1;
        if (this.turn === 0) {
          this.phase = 'player_turn';
          const legal = this.legalMovesFor(0);
          if (legal.length === 0) {
            this.statusText = 'Tidak ada kartu cocok! Ketuk LEWAT GILIRAN.';
          } else if (this.chain.length === 0) {
            this.statusText = this.mustPlaySixSixNow
              ? 'Buka meja wajib dengan Balak [6|6]!'
              : 'Giliranmu membuka meja! Ketuk kartu di tangan.';
          } else {
            this.statusText = 'Giliranmu! Ketuk kartu yang menyala.';
          }
        } else if (net) {
          this.phase = 'wait_friend';
          this.statusText = 'Menunggu teman bermain...';
        } else {
          this.phase = 'ai_think';
          this.aiWait = fast ? 0 : (0.38 / this.speedMult);
          this.statusText = this.seatName(this.turn) + ' sedang menimbang kartu...';
        }
      },

      receive(data) {
        if (!net || this.done || !data || data.ply !== ply + 1) return;
        const replying = this.phase === 'card_anim' && this.anim.seat === 0 && !this.anim.finishedHand;
        if (!replying && this.phase !== 'wait_friend') return;
        if (data.pass === true) pending = { pass: true };
        else if (Number.isInteger(data.id) && ['left', 'right', 'center'].includes(data.side)) {
          pending = { id: data.id, side: data.side };
        }
      },

      /** Pasang kartu dari kursi aktif. Mengembalikan true jika sah. */
      playCard(seat, cardIndex, side) {
        if (this.done || seat !== this.turn) return false;
        if (this.phase !== 'player_turn' && this.phase !== 'ai_think' && this.phase !== 'wait_friend') return false;

        const hand = this.hands[seat];
        if (!Number.isInteger(cardIndex) || cardIndex < 0 || cardIndex >= hand.length) return false;
        const card = hand[cardIndex];
        const validSides = getCardSides(card, this.leftEnd, this.rightEnd, {
          mustPlaySixSix: this.mustPlaySixSixNow && this.chain.length === 0,
        });
        if (!validSides.length) return false;

        const chosenSide = side || validSides[0];
        if (!validSides.includes(chosenSide)) return false;
        record(seat, { id: card.id, side: chosenSide });

        // Catat apakah kartu cocok di kedua sisi sebelum dipasang (untuk Tutup Dua Sisi)
        const matchedBothEnds =
          this.chain.length > 0 &&
          cardMatchesValue(card, this.leftEnd) &&
          cardMatchesValue(card, this.rightEnd);

        // Keluarkan dari tangan
        hand.splice(cardIndex, 1);
        this.consecutivePasses = 0;
        this.mustPlaySixSixNow = false;
        this.selectedCardIdx = -1;

        let entry;
        if (this.chain.length === 0 || chosenSide === 'center') {
          entry = { card, leftVal: card.a, rightVal: card.b, isDouble: isDouble(card), seat, sidePlaced: 'center' };
          this.chain.push(entry);
        } else if (chosenSide === 'left') {
          const newLeft = card.a === this.leftEnd ? card.b : card.a;
          entry = { card, leftVal: newLeft, rightVal: this.leftEnd, isDouble: isDouble(card), seat, sidePlaced: 'left' };
          this.chain.unshift(entry);
        } else {
          const newRight = card.a === this.rightEnd ? card.b : card.a;
          entry = { card, leftVal: this.rightEnd, rightVal: newRight, isDouble: isDouble(card), seat, sidePlaced: 'right' };
          this.chain.push(entry);
        }

        this.leftEnd = this.chain[0].leftVal;
        this.rightEnd = this.chain[this.chain.length - 1].rightVal;
        this.lastPlayerWhoExposed = seat;

        // Skor live saat Kamu memasang kartu atau rekan terbantu
        if (seat === 0) {
          this.addLiveScore(25 + (isDouble(card) ? 10 : 0));
        } else if (this.isPair && seat === 2) {
          this.addLiveScore(15);
        }

        this.statusText = this.seatName(seat) + ' pasang [' + card.a + '|' + card.b + ']';

        const finishedHand = hand.length === 0;
        const targetIndex = chosenSide === 'left' ? 0 : this.chain.length - 1;

        emit('play', {
          seat,
          card,
          side: chosenSide,
          targetIndex,
          leftEnd: this.leftEnd,
          rightEnd: this.rightEnd,
          isDouble: isDouble(card),
          finishedHand,
          matchedBothEnds,
        });

        if (fast) {
          if (finishedHand) {
            this.resolveDominoWin(seat, card, matchedBothEnds);
          } else {
            this.turn = after(seat);
            this.enterTurn();
          }
        } else {
          this.phase = 'card_anim';
          this.anim = {
            seat,
            card,
            targetIndex,
            t: 0,
            dur: 0.2 / this.speedMult,
            finishedHand,
            matchedBothEnds,
          };
        }
        return true;
      },

      /** Lewat giliran: HANYA sah jika pemain benar-benar tidak punya kartu yang cocok! */
      passTurn(seat) {
        if (this.done || seat !== this.turn) return false;
        if (this.phase !== 'player_turn' && this.phase !== 'ai_think' && this.phase !== 'wait_friend') return false;
        if (!this.canSeatPass(seat)) return false; // DILARANG lewat jika masih ada kartu cocok!
        record(seat, { pass: true });

        // Catat angka ujung yang dilewati (informasi publik)
        if (this.leftEnd !== null) this.passedMask[seat] |= (1 << this.leftEnd);
        if (this.rightEnd !== null) this.passedMask[seat] |= (1 << this.rightEnd);
        this.consecutivePasses += 1;
        this.selectedCardIdx = -1;

        // Bonus skor live jika Kamu mengunci lawan agar lewat!
        const isOpponent = this.isPair ? teamOf(seat) === 1 : seat !== 0;
        let causedByPlayer = false;
        if (isOpponent && this.lastPlayerWhoExposed === 0) {
          causedByPlayer = true;
          this.blocksCaused += 1;
          this.addLiveScore(30);
        }

        this.statusText = this.seatName(seat) + ' LEWAT (' + this.leftEnd + ' / ' + this.rightEnd + ')';
        emit('pass', {
          seat,
          leftEnd: this.leftEnd,
          rightEnd: this.rightEnd,
          consecutivePasses: this.consecutivePasses,
          causedByPlayer,
        });

        if (this.consecutivePasses >= (duel ? 2 : 4)) {
          this.resolveBuntu();
        } else {
          this.turn = after(seat);
          this.enterTurn();
        }
        return true;
      },

      finishDuel(winnerSeat) {
        if (this.done) return;
        this.done = true;
        this.phase = 'done';
        const mine = handPipSum(this.hands[0]);
        const theirs = handPipSum(this.hands[2]);
        const blocked = winnerSeat === undefined;
        const lead = blocked ? theirs - mine : winnerSeat === 0 ? 1 : -1;
        emit('end', { result: lead > 0 ? 'win' : lead < 0 ? 'lose' : 'draw', blocked, mine, theirs });
      },

      resolveDominoWin(winnerSeat, lastCard, matchedBothEnds) {
        if (duel) return this.finishDuel(winnerSeat);
        const isBalak = isDouble(lastCard);
        let closeType = 'normal';
        let mult = 1;
        let bonus = 0;

        if (isBalak && matchedBothEnds) {
          closeType = 'balak_duasisi';
          mult = Math.max(3, this.levelDef.twoSideMult);
          bonus = this.levelDef.balakBonus || 15;
        } else if (isBalak) {
          closeType = 'balak';
          mult = 2;
          bonus = this.levelDef.balakBonus || 10;
        } else if (matchedBothEnds) {
          closeType = 'duasisi';
          mult = this.levelDef.twoSideMult || 2;
          bonus = 10;
        }

        const pipTotals = [0, 1, 2, 3].map((s) => handPipSum(this.hands[s]));
        let basePoints = 0;
        let playerWonRound = false;
        let winnerTeam = -1;

        if (this.isPair) {
          winnerTeam = teamOf(winnerSeat);
          const oppTeam = 1 - winnerTeam;
          for (let s = 0; s < 4; s++) {
            if (teamOf(s) === oppTeam) basePoints += pipTotals[s];
          }
          basePoints = Math.max(6, basePoints);
          playerWonRound = winnerTeam === 0;
        } else {
          for (let s = 0; s < 4; s++) {
            if (s !== winnerSeat) basePoints += pipTotals[s];
          }
          basePoints = Math.max(6, basePoints);
          playerWonRound = winnerSeat === 0;
        }

        const roundPoints = Math.round(basePoints * mult) + bonus;
        if (this.isPair) this.matchPoints[winnerTeam] += roundPoints;
        else this.matchPoints[winnerSeat] += roundPoints;

        if (playerWonRound) {
          this.roundsWon += 1;
          this.addLiveScore(180 + Math.min(80, roundPoints) * 5);
          if (closeType === 'balak_duasisi') { this.specialCloses += 1; this.addLiveScore(300); }
          else if (closeType === 'duasisi') { this.specialCloses += 1; this.addLiveScore(200); }
          else if (closeType === 'balak') { this.specialCloses += 1; this.addLiveScore(160); }
        } else {
          this.roundsLost += 1;
        }

        const info = {
          reason: 'domino',
          winnerSeat,
          winnerTeam,
          winnerLabel: this.isPair ? (winnerTeam === 0 ? 'Tim Kamu' : 'Tim Lawan') : this.seatName(winnerSeat),
          playerWonRound,
          closeType,
          mult,
          bonus,
          basePoints,
          roundPoints,
          pipTotals,
        };
        this.concludeRound(info, winnerSeat);
      },

      resolveBuntu() {
        if (duel) return this.finishDuel();
        const pipTotals = [0, 1, 2, 3].map((s) => handPipSum(this.hands[s]));
        const buntuMult = this.levelDef.buntuMult || 1;
        let winnerSeat = 0;
        let winnerTeam = 0;
        let playerWonRound = false;
        let basePoints = 0;

        if (this.isPair) {
          const t0Pips = pipTotals[0] + pipTotals[2];
          const t1Pips = pipTotals[1] + pipTotals[3];
          const t0Cards = this.hands[0].length + this.hands[2].length;
          const t1Cards = this.hands[1].length + this.hands[3].length;
          const minCardOf = (seats) => {
            let best = 99;
            for (const s of seats) for (const c of this.hands[s]) best = Math.min(best, pipSum(c));
            return best;
          };

          if (t0Pips !== t1Pips) winnerTeam = t0Pips < t1Pips ? 0 : 1;
          else if (t0Cards !== t1Cards) winnerTeam = t0Cards < t1Cards ? 0 : 1;
          else if (minCardOf([0, 2]) !== minCardOf([1, 3])) winnerTeam = minCardOf([0, 2]) < minCardOf([1, 3]) ? 0 : 1;
          else winnerTeam = 0;

          const winPips = winnerTeam === 0 ? t0Pips : t1Pips;
          const oppPips = winnerTeam === 0 ? t1Pips : t0Pips;
          basePoints = Math.max(8, oppPips - winPips + 6);
          winnerSeat = winnerTeam === 0 ? (pipTotals[0] <= pipTotals[2] ? 0 : 2) : (pipTotals[1] <= pipTotals[3] ? 1 : 3);
          playerWonRound = winnerTeam === 0;
        } else {
          // Solo: pemilik sisa titik terkecil menang; seri -> kartu paling sedikit -> kartu terkecil -> indeks terkecil
          const order = [0, 1, 2, 3].sort((a, b) => {
            if (pipTotals[a] !== pipTotals[b]) return pipTotals[a] - pipTotals[b];
            if (this.hands[a].length !== this.hands[b].length) return this.hands[a].length - this.hands[b].length;
            const minA = this.hands[a].reduce((m, c) => Math.min(m, pipSum(c)), 99);
            const minB = this.hands[b].reduce((m, c) => Math.min(m, pipSum(c)), 99);
            if (minA !== minB) return minA - minB;
            return a - b;
          });
          winnerSeat = order[0];
          winnerTeam = -1;
          let oppPips = 0;
          for (let s = 0; s < 4; s++) if (s !== winnerSeat) oppPips += pipTotals[s];
          basePoints = Math.max(6, oppPips - pipTotals[winnerSeat] * 2);
          playerWonRound = winnerSeat === 0;
        }

        const roundPoints = Math.round(basePoints * buntuMult);
        if (this.isPair) this.matchPoints[winnerTeam] += roundPoints;
        else this.matchPoints[winnerSeat] += roundPoints;

        if (playerWonRound) {
          this.roundsWon += 1;
          this.addLiveScore(160 + Math.min(80, roundPoints) * 5);
        } else {
          this.roundsLost += 1;
        }

        const info = {
          reason: 'buntu',
          winnerSeat,
          winnerTeam,
          winnerLabel: this.isPair ? (winnerTeam === 0 ? 'Tim Kamu' : 'Tim Lawan') : this.seatName(winnerSeat),
          playerWonRound,
          closeType: 'buntu',
          mult: buntuMult,
          bonus: 0,
          basePoints,
          roundPoints,
          pipTotals,
        };
        this.concludeRound(info, winnerSeat);
      },

      concludeRound(info, nextStarter) {
        this.lastRoundInfo = info;
        this.lastStarterSeat = nextStarter;
        emit('round_end', info);

        const maxPts = Math.max.apply(null, this.matchPoints);
        const matchOver = maxPts >= this.targetPoints || this.round >= this.maxRounds;

        if (matchOver) {
          this.finishMatch();
          return;
        }

        if (fast) {
          this.startRound(nextStarter);
        } else {
          this.phase = 'round_over';
          this.roundBannerWait = (info.closeType !== 'normal' ? 1.85 : 1.45) / this.speedMult;
        }
      },

      finishMatch() {
        if (this.done) return;
        this.done = true;
        this.phase = 'done';

        const myPts = this.playerPoints();
        const bestOpp = this.bestOpponentPoints();
        const lead = myPts - bestOpp;
        let result = 'lose';
        let stars = 0;

        if (lead > 0 || (lead === 0 && this.roundsWon >= this.roundsLost && myPts > 0)) {
          result = 'win';
          const strongLead = lead >= Math.round(this.targetPoints * 0.25);
          const dominantLead = lead >= Math.round(this.targetPoints * 0.45);
          if ((dominantLead && this.roundsLost === 0) || this.specialCloses >= 1) {
            stars = 3;
          } else if (strongLead || this.roundsLost === 0) {
            stars = 2;
          } else {
            stars = 1;
          }
          const winBonus = 760 + Math.min(280, Math.max(0, lead) * 5) + (this.roundsLost === 0 ? 150 : 0) + (this.levelDef.isBoss ? 180 : 0);
          this.addLiveScore(winBonus);
        }

        emit('end', {
          result,
          stars,
          score: this.score,
          myPts,
          bestOpp,
          lead,
          rounds: this.round,
          roundsWon: this.roundsWon,
          specialCloses: this.specialCloses,
        });
      },

      aiStep(overrideOpts) {
        if (this.done || this.phase !== 'ai_think') return false;
        const seat = this.turn;
        if (seat === 0) return false;

        const isPartnerAi = this.isPair && seat === 2;
        const isBossSideSeat = !this.isPair && this.levelDef.isBoss && seat !== 2;
        const skill = (overrideOpts && overrideOpts.skill) || (isPartnerAi ? this.levelDef.partnerSkill : this.levelDef.aiSkill);
        const baseNoise = isPartnerAi
          ? Math.max(0.02, this.levelDef.aiNoise * 0.5)
          : isBossSideSeat
            ? Math.min(0.45, this.levelDef.aiNoise + 0.14)
            : this.levelDef.aiNoise;
        const noise = (overrideOpts && overrideOpts.noise !== undefined) ? overrideOpts.noise : baseNoise;

        const view = this.buildPublicView(seat);
        const mv = chooseAiMove(view, { skill, noise, rand: (overrideOpts && overrideOpts.rand) || Math.random });
        if (!mv) {
          return this.passTurn(seat);
        }
        return this.playCard(seat, mv.cardIndex, mv.side);
      },

      skipBanner() {
        if (this.phase === 'round_over' && !this.done) {
          this.roundBannerWait = 0;
          this.startRound(this.lastStarterSeat);
          return true;
        }
        return false;
      },

      toggleSpeed() {
        this.speedMult = this.speedMult === 1 ? 2 : 1;
        emit('speed', { speedMult: this.speedMult });
      },

      update(dt) {
        if (this.done) return;

        if (this.phase === 'card_anim' && this.anim) {
          this.anim.t += dt;
          if (this.anim.t >= this.anim.dur) {
            const a = this.anim;
            this.anim = null;
            if (a.finishedHand) {
              this.resolveDominoWin(a.seat, a.card, a.matchedBothEnds);
            } else {
              this.turn = after(a.seat);
              this.enterTurn();
            }
          }
        } else if (this.phase === 'wait_friend' && pending) {
          const action = pending;
          pending = null;
          if (action.pass) this.passTurn(2);
          else this.playCard(2, this.hands[2].findIndex((card) => card.id === action.id), action.side);
        } else if (this.phase === 'ai_think') {
          this.aiWait -= dt;
          if (this.aiWait <= 0) {
            this.aiStep();
          }
        } else if (this.phase === 'round_over') {
          this.roundBannerWait -= dt;
          if (this.roundBannerWait <= 0) {
            this.startRound(this.lastStarterSeat);
          }
        }
      },
    };

    match.startRound();
    return match;
  }

  /* ---------- Antarmuka ---------- */
  const Supis = window.Supis;
  const { sound } = Supis;

  sound.define({
    'domino-clack':   [['noise', 2600, 1100, 0.045, 0.34, 0], ['triangle', 420, 220, 0.06, 0.32, 0]],
    'domino-balak':   [['noise', 3000, 1200, 0.05, 0.34, 0], ['triangle', 520, 780, 0.08, 0.3, 0], ['sine', 1047, 1319, 0.14, 0.22, 0.04]],
    'domino-select':  [['triangle', 680, 820, 0.04, 0.2, 0]],
    'domino-pass':    [['triangle', 320, 210, 0.12, 0.26, 0], ['noise', 1200, 700, 0.06, 0.14, 0.02]],
    'domino-lock':    [['sine', 784, 1047, 0.08, 0.22, 0], ['sine', 1175, 1568, 0.12, 0.2, 0.06]],
    'domino-round':   [['triangle', 523, 523, 0.08, 0.24, 0], ['triangle', 659, 659, 0.08, 0.24, 0.07], ['sine', 1047, 1047, 0.22, 0.24, 0.14]],
    'domino-special': [['square', 587, 587, 0.07, 0.13, 0], ['square', 880, 880, 0.08, 0.13, 0.07], ['square', 1175, 1175, 0.1, 0.14, 0.14], ['sine', 1760, 1760, 0.28, 0.22, 0.22]],
    'domino-buntu':   [['triangle', 392, 330, 0.12, 0.28, 0], ['triangle', 330, 262, 0.18, 0.26, 0.12]],
  });

  // PRNG visual terpisah agar efek/partikel TIDAK PERNAH mengganggu urutan Math.random gameplay & battle!
  let fxSeed = 0x3b71a429;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  let match = null;
  let tableCache = null;
  let tableCacheKey = '';
  let cachedLayout = null;
  let particles = [];
  let rings = [];
  let floaters = [];
  let shake = 0;

  function currentSkin() {
    return Supis.skins.data('domino-raja');
  }

  function resetFx() {
    particles = [];
    rings = [];
    floaters = [];
    shake = 0;
  }

  function trimFx() {
    if (particles.length > 90) particles.splice(0, particles.length - 90);
    if (rings.length > 20) rings.splice(0, rings.length - 20);
  }

  function addFloater(x, y, text, color, size) {
    floaters.push({ x, y, text, color: color || '#ffe680', size: size || 18, life: 1.15, maxLife: 1.15 });
    if (floaters.length > 8) floaters.shift();
  }

  function seatOrigin(seat) {
    if (seat === 0) return { x: W * 0.5, y: 580 };
    if (seat === 1) return { x: 80, y: 92 };
    if (seat === 2) return { x: W * 0.5, y: 92 };
    return { x: W - 80, y: 92 };
  }

  function handleMatchEvent(name, data) {
    const sk = currentSkin();
    if (name === 'play') {
      cachedLayout = computeChainLayout(match.chain, TABLE_BOX);
      sound.play(data.isDouble ? 'domino-balak' : 'domino-clack', 0.96 + (data.card.a + data.card.b) * 0.014);
      const item = cachedLayout.items[data.targetIndex];
      if (item && !Supis.reducedMotion) {
        sk.spawnFx(particles, rings, item.x, item.y, data.isDouble ? 'special' : 'place', fxRand);
        trimFx();
        if (data.isDouble) shake = 4;
      }
      if (data.isDouble && item) {
        addFloater(clamp(item.x, 96, W - 96), clamp(item.y - 24, 150, 390), 'BALAK [' + data.card.a + '|' + data.card.b + ']!', '#ffe375', 17);
      }
    } else if (name === 'pass') {
      sound.play(data.causedByPlayer ? 'domino-lock' : 'domino-pass');
      const pt = seatOrigin(data.seat);
      const message = data.causedByPlayer && !match.duel ? 'KUNCI LAWAN! +30' : match.seatName(data.seat) + ' LEWAT';
      addFloater(clamp(pt.x, 110, W - 110), data.seat === 0 ? 410 : 146, message, data.causedByPlayer ? '#7cf7c6' : '#ffb87a', 17);
    } else if (name === 'round_start') {
      cachedLayout = null;
    } else if (name === 'round_end') {
      if (data.closeType === 'balak_duasisi') {
        sound.play('domino-special');
        if (!Supis.reducedMotion) { shake = 10; sk.spawnFx(particles, rings, W * 0.5, 270, 'win', fxRand); trimFx(); }
        addFloater(W * 0.5, 224, 'BALAK DUA SISI ' + data.mult + 'x!', '#ffe46b', 22);
      } else if (data.closeType === 'duasisi') {
        sound.play('domino-special');
        if (!Supis.reducedMotion) { shake = 8; sk.spawnFx(particles, rings, W * 0.5, 270, 'win', fxRand); trimFx(); }
        addFloater(W * 0.5, 224, 'TUTUP DUA SISI ' + data.mult + 'x!', '#7ceeff', 21);
      } else if (data.closeType === 'balak') {
        sound.play('domino-special');
        if (!Supis.reducedMotion) { shake = 7; sk.spawnFx(particles, rings, W * 0.5, 270, 'win', fxRand); trimFx(); }
        addFloater(W * 0.5, 224, 'TUTUP BALAK 2x!', '#ffe46b', 21);
      } else if (data.reason === 'buntu') {
        sound.play(data.playerWonRound ? 'domino-round' : 'domino-buntu');
        addFloater(W * 0.5, 224, 'GAPLE BUNTU!', '#ffd573', 20);
      } else {
        sound.play(data.playerWonRound ? 'domino-round' : 'domino-pass');
      }
    } else if (name === 'speed') {
      sound.play('click', data.speedMult === 2 ? 1.2 : 0.9);
    } else if (name === 'end') {
      syncHud();
      const won = data.result === 'win';
      const lv = match.levelDef;
      if (match.duel) {
        shell.finish({
          result: data.result,
          title: won ? 'Kamu Menang!' : data.result === 'draw' ? 'Seri!' : 'Lawan Menang',
          message: data.blocked
            ? 'Meja buntu. Sisa titikmu ' + data.mine + ', lawan ' + data.theirs + '.'
            : won ? 'Kartumu habis lebih dulu.' : 'Kartu lawan habis lebih dulu.',
        });
        return;
      }
      shell.finish({
        result: data.result,
        stars: data.stars,
        score: data.score,
        title: won ? (lv.isBoss ? 'Bos Meja Tumbang!' : 'Meja Dikuasai!') : 'Lawan Lebih Unggul',
        message: won
          ? (match.isPair ? 'Tim Kamu' : 'Kamu') + ' menang ' + data.myPts + ' - ' + data.bestOpp + ' (target ' + lv.targetPoints + '). Skor ' + Supis.formatNumber(data.score) + '.'
          : 'Poin akhir ' + data.myPts + ' - ' + data.bestOpp + ' (target ' + lv.targetPoints + '). Skor ' + Supis.formatNumber(data.score) + '.',
      });
    }
  }

  const shell = Supis.mount({
    id: 'domino-raja',
    hud: [
      { id: 'level', label: 'Meja', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'poin', label: 'Poin', value: '0/35' },
    ],
    pausable: true,
    intro: {
      title: 'Domino Raja',
      text: 'Habiskan kartumu dengan menyambung angka yang sama. Saat buntu, sisa titik paling sedikit menang.',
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

  const view = Supis.canvas(shell.stage, W, H, 'Meja Domino Raja');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  document.addEventListener('supis:skin', () => {
    tableCacheKey = '';
  });

  function syncHud() {
    if (!match || match.duel) return;
    shell.setHud('level', match.level + '/' + campaign.length);
    shell.setHud('score', match.score);
    shell.setHud('poin', match.playerPoints() + '/' + match.targetPoints);
  }

  function startLevel(levelNum) {
    const duel = shell.duel && shell.duel.active;
    const net = duel && shell.net.active ? shell.net : null;
    const def = duel ? duelTable(shell.duel.skill, net) : campaign[clamp(levelNum, 1, campaign.length) - 1];
    const rand = duel ? Supis.randomFrom(shell.duel.seed) : Math.random;
    resetFx();
    match = createMatch(def, handleMatchEvent, { net, rand });
    cachedLayout = computeChainLayout(match.chain, TABLE_BOX);
    tableCacheKey = '';
    syncHud();
  }

  if (shell.net) shell.net.listen((data) => {
    if (match && match.online) match.receive(data);
  });

  function previewLevel(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    match = createMatch(def);
    cachedLayout = computeChainLayout(match.chain, TABLE_BOX);
    tableCacheKey = '';
    syncHud();
  }

  /* ---------- Hit-Test & Interaksi Kartu Tangan (1 Jempol) ---------- */
  function getHandCardRects() {
    if (!match) return [];
    const hand = match.hands[0];
    const n = hand.length;
    if (n === 0) return [];

    const gap = n >= 7 ? 6 : n === 6 ? 10 : 12;
    const cardW = n >= 7 ? HAND_CARD_W : 62;
    const cardH = n >= 7 ? HAND_CARD_H : 106;
    const totalW = n * cardW + (n - 1) * gap;
    const startX = (W - totalW) * 0.5;
    const isMyTurn = match.phase === 'player_turn' && match.turn === 0;

    const rects = [];
    for (let i = 0; i < n; i++) {
      const card = hand[i];
      const sides = isMyTurn
        ? getCardSides(card, match.leftEnd, match.rightEnd, { mustPlaySixSix: match.mustPlaySixSixNow && match.chain.length === 0 })
        : [];
      const playable = sides.length > 0;
      const selected = i === match.selectedCardIdx;
      const lift = selected ? 22 : playable ? 12 : 0;
      const x = startX + i * (cardW + gap);
      const y = HAND_Y_BASE - lift;
      rects.push({ index: i, card, x, y, w: cardW, h: cardH, sides, playable, selected });
    }
    return rects;
  }

  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function triggerCardTap(idx) {
    if (!match || match.phase !== 'player_turn' || match.turn !== 0) return;
    const hand = match.hands[0];
    if (idx < 0 || idx >= hand.length) return;
    const card = hand[idx];
    const sides = getCardSides(card, match.leftEnd, match.rightEnd, {
      mustPlaySixSix: match.mustPlaySixSixNow && match.chain.length === 0,
    });
    if (sides.length === 0) {
      sound.play('error');
      addFloater(W * 0.5, 494, 'Titik tidak cocok ujung!', '#ff9b85', 16);
      return;
    }
    if (sides.length === 1) {
      // Cocok tepat 1 sisi (atau kartu pembuka) -> langsung pasang 1 ketukan!
      match.playCard(0, idx, sides[0]);
      syncHud();
      return;
    }
    // Cocok di 2 sisi (Kiri DAN Kanan): pilih kartu & tampilkan 2 tombol jempol besar!
    if (match.selectedCardIdx === idx) {
      match.selectedCardIdx = -1;
    } else {
      match.selectedCardIdx = idx;
      sound.play('domino-select');
      match.statusText = 'Cocok dua sisi! Pilih KIRI (' + match.leftEnd + ') atau KANAN (' + match.rightEnd + ').';
    }
  }

  canvas.addEventListener('pointermove', (event) => {
    if (shell.state !== 'playing' || !match || match.done) return;
    const pt = view.toLogical(event);
    const rects = getHandCardRects();
    let hit = -1;
    for (let i = 0; i < rects.length; i++) {
      if (hitRect(pt, rects[i])) { hit = i; break; }
    }
    match.hoverCardIdx = hit;
  });

  canvas.addEventListener('pointerleave', () => {
    if (match) match.hoverCardIdx = -1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !match || match.done) return;
    event.preventDefault();
    const pt = view.toLogical(event);

    // Ketuk saat ringkasan ronde untuk langsung lanjut ronde berikutnya
    if (match.phase === 'round_over') {
      match.skipBanner();
      syncHud();
      return;
    }

    const isMyTurn = match.phase === 'player_turn' && match.turn === 0;
    const canPass = isMyTurn && match.canSeatPass(0);
    const choosingSide = isMyTurn && match.selectedCardIdx >= 0;

    // Tombol kecepatan 1x / 2x (saat bilah aksi sedang menampilkan status normal)
    if (!choosingSide && !canPass && hitRect(pt, BTN_SPEED)) {
      match.toggleSpeed();
      return;
    }

    if (!isMyTurn) return;

    // Tombol Lewat Giliran (hanya aktif saat benar-benar tidak ada langkah sah)
    if (canPass && hitRect(pt, BTN_PASS)) {
      match.passTurn(0);
      syncHud();
      return;
    }

    // Jika sedang memilih sisi Kiri / Kanan untuk kartu yang cocok 2 sisi
    if (choosingSide) {
      if (hitRect(pt, BTN_LEFT_SIDE)) {
        match.playCard(0, match.selectedCardIdx, 'left');
        syncHud();
        return;
      }
      if (hitRect(pt, BTN_RIGHT_SIDE)) {
        match.playCard(0, match.selectedCardIdx, 'right');
        syncHud();
        return;
      }
      // Juga izinkan mengetuk langsung lencana ujung KIRI atau KANAN di meja!
      if (cachedLayout && cachedLayout.leftBadge && cachedLayout.rightBadge) {
        const lb = cachedLayout.leftBadge;
        const rb = cachedLayout.rightBadge;
        const dL = Math.hypot(pt.x - lb.x, pt.y - lb.y);
        const dR = Math.hypot(pt.x - rb.x, pt.y - rb.y);
        if (dL <= 34 && dL <= dR) {
          match.playCard(0, match.selectedCardIdx, 'left');
          syncHud();
          return;
        }
        if (dR <= 34) {
          match.playCard(0, match.selectedCardIdx, 'right');
          syncHud();
          return;
        }
      }
    }

    // Ketuk kartu di tangan pemain
    const rects = getHandCardRects();
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      // Perluas sedikit area sentuh vertikal supaya jempol sangat nyaman
      if (pt.x >= r.x - 2 && pt.x <= r.x + r.w + 2 && pt.y >= r.y - 10 && pt.y <= r.y + r.h + 12) {
        triggerCardTap(r.index);
        return;
      }
    }

    // Ketuk di luar saat memilih sisi akan membatalkan pilihan
    if (choosingSide) {
      match.selectedCardIdx = -1;
    }
  });

  shell.onKey((code, info) => {
    if (!match || match.done) return false;
    const blockScroll =
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight';
    if (info && info.repeat) return true;

    if (code === 'KeyF') {
      match.toggleSpeed();
      return true;
    }
    if (match.phase === 'round_over' && (code === 'Space' || code === 'Enter')) {
      match.skipBanner();
      syncHud();
      return true;
    }
    if (match.phase !== 'player_turn' || match.turn !== 0) return blockScroll;

    const hand = match.hands[0];
    const canPass = match.canSeatPass(0);

    if (canPass && (code === 'Space' || code === 'Enter')) {
      match.passTurn(0);
      syncHud();
      return true;
    }

    // Angka 1..7 langsung pilih/pasang kartu
    if (code >= 'Digit1' && code <= 'Digit7') {
      const idx = Number(code.slice(5)) - 1;
      if (idx < hand.length) triggerCardTap(idx);
      return true;
    }

    // Pilih sisi Kiri (Q / K) atau Kanan (E / R) saat kartu cocok 2 sisi
    if (match.selectedCardIdx >= 0) {
      if (code === 'KeyQ' || code === 'KeyK' || code === 'ArrowLeft') {
        match.playCard(0, match.selectedCardIdx, 'left');
        syncHud();
        return true;
      }
      if (code === 'KeyE' || code === 'KeyR' || code === 'ArrowRight') {
        match.playCard(0, match.selectedCardIdx, 'right');
        syncHud();
        return true;
      }
      if (code === 'Space' || code === 'Enter') {
        match.playCard(0, match.selectedCardIdx, 'left');
        syncHud();
        return true;
      }
      return blockScroll;
    }

    // Panah Kiri/Kanan memilih kartu playable secara bergantian
    const legal = match.legalMovesFor(0);
    if (!legal.length) return blockScroll;
    const playableIdxs = [];
    for (let i = 0; i < legal.length; i++) {
      if (!playableIdxs.includes(legal[i].cardIndex)) playableIdxs.push(legal[i].cardIndex);
    }

    if (code === 'ArrowLeft' || code === 'ArrowRight') {
      const cur = playableIdxs.indexOf(match.hoverCardIdx);
      const step = code === 'ArrowRight' ? 1 : -1;
      match.hoverCardIdx = cur < 0 ? playableIdxs[0] : playableIdxs[(cur + step + playableIdxs.length) % playableIdxs.length];
      sound.play('domino-select');
      return true;
    }

    if (code === 'Space' || code === 'Enter') {
      const pick = playableIdxs.includes(match.hoverCardIdx) ? match.hoverCardIdx : playableIdxs[0];
      triggerCardTap(pick);
      return true;
    }

    return blockScroll;
  });

  /* ---------- Penggambaran Kanvas (60fps Ringan, Teks >= 15px Logis) ---------- */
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

  function drawStar(c, x, y, outerR, innerR, pts, rot, col) {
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
    c.fillStyle = col;
    c.fill();
  }

  function ensureTableCache() {
    if (!match) return null;
    const sk = currentSkin();
    const ch = CHAPTERS[match.chapter] || CHAPTERS[1];
    const key = sk.id + ':' + ch.id;
    if (tableCache && tableCacheKey === key) return tableCache;

    if (!tableCache) {
      tableCache = document.createElement('canvas');
      tableCache.width = W;
      tableCache.height = H;
    }
    const g = tableCache.getContext('2d');
    tableCacheKey = key;

    // Latar kayu / marmer luar
    g.fillStyle = ch.wood;
    g.fillRect(0, 0, W, H);

    // Garis serat halus pada bilah atas & tepi
    g.fillStyle = 'rgba(0, 0, 0, 0.24)';
    g.fillRect(0, 0, W, 62);
    g.fillStyle = ch.trim;
    g.fillRect(0, 62, W, 2);

    // Bingkai meja tengah (x: 12..468, y: 118..426)
    roundRect(g, 12, 118, W - 24, 310, 16);
    g.fillStyle = sk.theme.tableOuter;
    g.fill();
    g.strokeStyle = ch.trim;
    g.lineWidth = 3;
    g.stroke();

    // Kain karpet / beludru meja sesuai Babak (Pos Ronda -> Istana)
    roundRect(g, 18, 124, W - 36, 298, 12);
    const felt = g.createRadialGradient(W * 0.5, 270, 20, W * 0.5, 270, 260);
    felt.addColorStop(0, ch.feltA);
    felt.addColorStop(1, ch.feltB);
    g.fillStyle = felt;
    g.fill();

    // Garis hias emas bagian dalam meja
    roundRect(g, 26, 132, W - 52, 282, 8);
    g.strokeStyle = 'rgba(255, 228, 148, 0.22)';
    g.lineWidth = 1.5;
    g.stroke();

    // Emblem halus di pusat meja
    g.strokeStyle = 'rgba(255, 228, 148, 0.1)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(W * 0.5, 273, 52, 0, Math.PI * 2);
    g.stroke();

    // Rak tangan pemain di bawah
    g.fillStyle = sk.theme.trayBg;
    g.fillRect(0, 488, W, H - 488);
    g.fillStyle = sk.theme.trayBorder;
    g.fillRect(0, 488, W, 2.5);

    return tableCache;
  }

  function drawHeaderBar() {
    const lv = match.levelDef;
    const ch = CHAPTERS[match.chapter] || CHAPTERS[1];

    // Baris 1: Nama Babak + Meja di kiri, Poin Target di kanan
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff8e2';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.fillText(match.duel ? 'Domino Blok · 1 lawan 1' : ch.title + ' · ' + lv.name, 14, 20, 292);

    ctx.textAlign = 'right';
    ctx.fillStyle = ch.accent;
    ctx.font = '700 16px Lexend, sans-serif';
    const scoreTxt = match.duel
      ? (match.turn === 0 ? 'Giliran kamu' : 'Giliran lawan')
      : match.isPair
      ? 'Tim ' + match.matchPoints[0] + ' - ' + match.matchPoints[1] + ' / ' + lv.targetPoints
      : 'Poin ' + match.matchPoints[0] + ' / ' + lv.targetPoints;
    ctx.fillText(scoreTxt, W - 14, 20, 164);

    // Baris 2: Tag aturan meja + ronde berjalan
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9ecd8';
    ctx.font = '600 15px Lexend, sans-serif';
    if (match.duel) {
      ctx.fillText('Jika keduanya lewat, sisa titik terendah menang.', 14, 46, W - 28);
      return;
    }
    ctx.fillText(lv.ruleTag, 14, 46, 330);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe596';
    ctx.font = '600 15px Lexend, sans-serif';
    ctx.fillText('Ronde ' + match.round, W - 14, 46, 120);
  }

  function drawOpponentSeats(time) {
    const sk = currentSkin();
    const seats = match.duel ? [{ s: 2, x: 12, y: 68, w: W - 24, h: 46, dir: '' }] : [
      { s: 1, x: 12,  y: 68, w: 146, h: 46, dir: '◄ ' },
      { s: 2, x: 166, y: 68, w: 148, h: 46, dir: match.isPair ? '★ ' : '▲ ' },
      { s: 3, x: 322, y: 68, w: 146, h: 46, dir: ' ►' },
    ];

    for (let i = 0; i < seats.length; i++) {
      const box = seats[i];
      const active = match.turn === box.s && !match.done && match.phase !== 'round_over';
      const isPartner = match.isPair && box.s === 2;
      const count = match.hands[box.s].length;
      const pulse = active && !Supis.reducedMotion ? 0.5 + 0.5 * Math.sin(time * 7) : 1;

      roundRect(ctx, box.x, box.y, box.w, box.h, 10);
      ctx.fillStyle = isPartner ? '#124a44' : active ? '#3b240c' : '#1b1612';
      ctx.fill();
      ctx.strokeStyle = active
        ? 'rgba(255, 224, 92, ' + (0.65 + 0.35 * pulse).toFixed(2) + ')'
        : isPartner
          ? '#6ee7d4'
          : 'rgba(255, 220, 150, 0.35)';
      ctx.lineWidth = active ? 2.6 : 1.5;
      ctx.stroke();

      // Nama kursi
      const rawName = match.seatName(box.s);
      const label = box.s === 3 ? rawName + box.dir : box.dir + rawName;
      ctx.fillStyle = isPartner ? '#a6fff0' : active ? '#fff4b8' : '#f2e8d5';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, box.x + 8, box.y + 15, box.w - 44);

      // Mini kartu + jumlah kartu di pojok kanan
      sk.drawBack(ctx, box.x + box.w - 30, box.y + 15, 11, 18);
      ctx.fillStyle = count <= 2 ? '#ff8a80' : '#ffffff';
      ctx.font = '700 16px Lexend, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(count), box.x + box.w - 8, box.y + 16);

      // Baris bawah: angka yang pernah dilewati (informasi publik penting!) atau poin solo
      const mask = match.passedMask[box.s];
      let passedStr = '';
      for (let v = 0; v <= 6; v++) if (mask & (1 << v)) passedStr += (passedStr ? ',' : '') + v;

      ctx.textAlign = 'left';
      ctx.font = '600 15px Lexend, sans-serif';
      if (passedStr) {
        ctx.fillStyle = '#ffbf78';
        ctx.fillText('Lwt: ' + passedStr, box.x + 8, box.y + 35, box.w - 16);
      } else if (match.duel) {
        ctx.fillStyle = '#c4baa8';
        ctx.fillText('7 kartu per pemain · Tanpa ambil kartu', box.x + 8, box.y + 35, box.w - 16);
      } else if (!match.isPair) {
        ctx.fillStyle = '#c4baa8';
        ctx.fillText('Poin: ' + match.matchPoints[box.s], box.x + 8, box.y + 35, box.w - 16);
      } else {
        ctx.fillStyle = isPartner ? '#9bf5e5' : '#c4baa8';
        ctx.fillText(isPartner ? 'Tim Kamu' : 'Tim Lawan', box.x + 8, box.y + 35, box.w - 16);
      }
    }
  }

  function drawEndBadge(badge, label, colorBg, colorRing, pulse) {
    if (!badge) return;
    const r = badge.r * pulse;
    ctx.save();
    ctx.beginPath();
    ctx.arc(badge.x, badge.y, r, 0, Math.PI * 2);
    ctx.fillStyle = colorBg;
    ctx.fill();
    ctx.strokeStyle = colorRing;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(badge.val), badge.x, badge.y + 0.5);

    // Tag kecil K / R atau KIRI / KANAN di atas lencana bila ruang cukup
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.fillStyle = colorRing;
    const tagY = badge.y - r - 10;
    if (tagY > TABLE_BOX.y + 10) {
      ctx.fillText(label, badge.x, tagY);
    }
    ctx.restore();
  }

  function drawTableChain(time) {
    const sk = currentSkin();
    if (!match.chain.length) {
      // Meja kosong menunggu kartu pembuka
      ctx.fillStyle = 'rgba(255, 248, 224, 0.88)';
      ctx.font = '700 18px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const opening = match.duel && match.turn !== 0 ? 'Menunggu lawan membuka meja' : 'Meja Siap! Pasang Kartu Pembuka';
      ctx.fillText(match.mustPlaySixSixNow ? 'Buka Meja dengan Balak [6|6]' : opening, W * 0.5, 273);
      return;
    }

    if (!cachedLayout || cachedLayout.items.length !== match.chain.length) {
      cachedLayout = computeChainLayout(match.chain, TABLE_BOX);
    }

    const items = cachedLayout.items;
    const animIdx = match.anim ? match.anim.targetIndex : -1;

    for (let i = 0; i < items.length; i++) {
      if (i === animIdx) continue;
      const it = items[i];
      sk.drawTile(ctx, it.x, it.y, it.w, it.h, it.valA, it.valB, it.orientation, time);
    }

    // Kartu yang sedang meluncur dari kursi pemain/AI ke posisinya di meja
    if (match.anim && items[animIdx]) {
      const a = match.anim;
      const it = items[animIdx];
      const frac = clamp(a.t / a.dur, 0, 1);
      const ease = 1 - Math.pow(1 - frac, 3);
      const orig = seatOrigin(a.seat);
      const x = orig.x + (it.x - orig.x) * ease;
      const y = orig.y + (it.y - orig.y) * ease - (Supis.reducedMotion ? 0 : Math.sin(frac * Math.PI) * 18);
      const sc = 1 + (1 - ease) * 0.22;
      sk.drawTile(ctx, x, y, it.w * sc, it.h * sc, it.valA, it.valB, it.orientation, time, { playable: true });
    }

    // Lencana penanda dua ujung aktif (KIRI biru cerah, KANAN emas hangat)
    const choosing = match.phase === 'player_turn' && match.turn === 0 && match.selectedCardIdx >= 0;
    const pulse = choosing && !Supis.reducedMotion ? 1 + 0.1 * Math.sin(time * 8) : 1;
    drawEndBadge(cachedLayout.leftBadge, 'KIRI', '#0e69a8', '#7cd9ff', pulse);
    drawEndBadge(cachedLayout.rightBadge, 'KANAN', '#a8650c', '#ffe066', pulse);
  }

  function drawActionStrip(time) {
    const isMyTurn = match.phase === 'player_turn' && match.turn === 0;
    const canPass = isMyTurn && match.canSeatPass(0);
    const choosingSide = isMyTurn && match.selectedCardIdx >= 0;

    if (choosingSide) {
      // Dua tombol jempol besar: PASANG KIRI & PASANG KANAN
      const glow = Supis.reducedMotion ? 1 : 0.82 + 0.18 * Math.sin(time * 7);
      roundRect(ctx, BTN_LEFT_SIDE.x, BTN_LEFT_SIDE.y, BTN_LEFT_SIDE.w, BTN_LEFT_SIDE.h, 12);
      ctx.fillStyle = '#0e669e';
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 224, 255, ' + glow.toFixed(2) + ')';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 17px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('◄ PASANG KIRI [' + match.leftEnd + ']', BTN_LEFT_SIDE.x + BTN_LEFT_SIDE.w * 0.5, BTN_LEFT_SIDE.y + BTN_LEFT_SIDE.h * 0.5);

      roundRect(ctx, BTN_RIGHT_SIDE.x, BTN_RIGHT_SIDE.y, BTN_RIGHT_SIDE.w, BTN_RIGHT_SIDE.h, 12);
      ctx.fillStyle = '#b56e0c';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 230, 115, ' + glow.toFixed(2) + ')';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.fillStyle = '#fffdf2';
      ctx.fillText('PASANG KANAN [' + match.rightEnd + '] ►', BTN_RIGHT_SIDE.x + BTN_RIGHT_SIDE.w * 0.5, BTN_RIGHT_SIDE.y + BTN_RIGHT_SIDE.h * 0.5);
      return;
    }

    if (canPass) {
      // Tombol besar LEWAT GILIRAN (hanya muncul saat benar-benar tidak ada kartu cocok!)
      const pulse = Supis.reducedMotion ? 1 : 0.8 + 0.2 * Math.sin(time * 7);
      roundRect(ctx, BTN_PASS.x, BTN_PASS.y, BTN_PASS.w, BTN_PASS.h, 12);
      ctx.fillStyle = '#a83324';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 220, 130, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.fillStyle = '#fff9ec';
      ctx.font = '700 18px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LEWAT GILIRAN  [Spasi]', BTN_PASS.x + BTN_PASS.w * 0.5, BTN_PASS.y + BTN_PASS.h * 0.5);
      return;
    }

    // Bilah status normal + tombol kecepatan 1x / 2x
    roundRect(ctx, 12, 432, 372, 44, 10);
    ctx.fillStyle = 'rgba(10, 16, 18, 0.78)';
    ctx.fill();
    ctx.strokeStyle = isMyTurn ? '#ffd859' : 'rgba(255, 224, 150, 0.35)';
    ctx.lineWidth = isMyTurn ? 2.2 : 1.4;
    ctx.stroke();

    ctx.fillStyle = isMyTurn ? '#fff6c4' : '#e8dfd0';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(match.statusText, 198, 454, 356);

    const fastOn = match.speedMult === 2;
    roundRect(ctx, BTN_SPEED.x, BTN_SPEED.y, BTN_SPEED.w, BTN_SPEED.h, 10);
    ctx.fillStyle = fastOn ? '#8f4d0e' : '#241c15';
    ctx.fill();
    ctx.strokeStyle = fastOn ? '#ffe066' : 'rgba(255, 224, 150, 0.45)';
    ctx.lineWidth = fastOn ? 2.2 : 1.5;
    ctx.stroke();

    ctx.fillStyle = fastOn ? '#fff8d4' : '#f0e2c8';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.fillText(fastOn ? '2x' : '1x', BTN_SPEED.x + BTN_SPEED.w * 0.5, BTN_SPEED.y + BTN_SPEED.h * 0.5);
  }

  function drawPlayerHand(time) {
    const sk = currentSkin();
    const isMyTurn = match.phase === 'player_turn' && match.turn === 0;
    const rects = getHandCardRects();
    const hand = match.hands[0];

    // Judul kecil di atas rak tangan
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.fillStyle = isMyTurn ? '#ffe57f' : '#c8bfb0';
    ctx.fillText(isMyTurn ? 'KARTU KAMU (KETUK YANG MENYALA)' : 'KARTU KAMU', 14, 507, 300);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8dec8';
    ctx.fillText('Sisa Titik: ' + handPipSum(hand), W - 14, 507, 150);

    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const hovered = isMyTurn && r.playable && i === match.hoverCardIdx;
      const drawY = r.y - (hovered && !r.selected ? 5 : 0);

      sk.drawTile(
        ctx,
        r.x + r.w * 0.5,
        drawY + r.h * 0.5,
        r.w,
        r.h,
        r.card.a,
        r.card.b,
        'V',
        time,
        {
          playable: isMyTurn && r.playable,
          selected: r.selected,
          dim: isMyTurn && !r.playable,
        }
      );

      // Lencana kecil "2 SISI" bila kartu cocok kiri & kanan sekaligus
      if (isMyTurn && r.sides.length === 2) {
        roundRect(ctx, r.x + 6, drawY - 14, r.w - 12, 18, 6);
        ctx.fillStyle = '#0e69a8';
        ctx.fill();
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 15px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2x', r.x + r.w * 0.5, drawY - 5);
      }
    }

    // Petunjuk bawah ringkas
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d4cab8';
    ctx.font = '600 15px Lexend, sans-serif';
    ctx.fillText('Kartu: ' + hand.length + '   |   Pilih: Ketuk atau Tombol 1-7', W * 0.5, 666, W - 24);
  }

  function drawRoundOverBanner() {
    if (match.phase !== 'round_over' || !match.lastRoundInfo) return;
    const info = match.lastRoundInfo;

    ctx.save();
    roundRect(ctx, 36, 166, W - 72, 212, 16);
    ctx.fillStyle = 'rgba(11, 20, 24, 0.93)';
    ctx.fill();
    ctx.strokeStyle = info.playerWonRound ? '#ffd859' : '#ff8a7a';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let headline = info.playerWonRound ? info.winnerLabel.toUpperCase() + ' MENANG RONDE!' : info.winnerLabel.toUpperCase() + ' UNGGUL RONDE';
    if (info.closeType === 'balak_duasisi') headline = 'BALAK DUA SISI ' + info.mult + 'x!';
    else if (info.closeType === 'duasisi') headline = 'TUTUP DUA SISI ' + info.mult + 'x!';
    else if (info.closeType === 'balak') headline = 'TUTUP BALAK 2x!';
    else if (info.reason === 'buntu') headline = 'GAPLE BUNTU! ' + info.winnerLabel.toUpperCase();

    ctx.fillStyle = info.playerWonRound ? '#ffe26a' : '#ffab9c';
    ctx.font = '700 20px Lexend, sans-serif';
    ctx.fillText(headline, W * 0.5, 202, W - 96);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px Lexend, sans-serif';
    ctx.fillText('+' + info.roundPoints + ' POIN RONDE', W * 0.5, 238);

    // Tampilkan sisa titik semua kursi
    const p = info.pipTotals;
    ctx.fillStyle = '#d7e8e3';
    ctx.font = '600 15px Lexend, sans-serif';
    ctx.fillText(
      'Sisa titik  Kamu:' + p[0] + '  Kiri:' + p[1] + '  Atas:' + p[2] + '  Kanan:' + p[3],
      W * 0.5,
      276,
      W - 92
    );

    ctx.fillStyle = '#ffe596';
    ctx.font = '700 16px Lexend, sans-serif';
    const stand = match.isPair
      ? 'Skor Tim: ' + match.matchPoints[0] + ' - ' + match.matchPoints[1] + ' (Target ' + match.targetPoints + ')'
      : 'Poin Kamu: ' + match.matchPoints[0] + ' / ' + match.targetPoints;
    ctx.fillText(stand, W * 0.5, 312, W - 92);

    ctx.fillStyle = '#9fe8d4';
    ctx.font = '600 15px Lexend, sans-serif';
    ctx.fillText('Ketuk meja atau tekan Spasi untuk lanjut', W * 0.5, 350);
    ctx.restore();
  }

  function render(time) {
    if (!match) return;
    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    const bg = ensureTableCache();
    if (bg) ctx.drawImage(bg, 0, 0);

    drawHeaderBar();
    drawOpponentSeats(time);
    drawTableChain(time);
    drawActionStrip(time);
    drawPlayerHand(time);

    // Cincin efek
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

    // Partikel kilau skin
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'star') {
        drawStar(ctx, pt.x, pt.y, pt.r * 1.4, pt.r * 0.55, 4, a * 2.5, pt.color);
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
        ctx.arc(pt.x, pt.y, pt.r * (0.5 + 0.5 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawRoundOverBanner();

    // Teks melayang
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
    if (!match) return;
    match.update(dt);
    syncHud();

    if (shake > 0) shake = Math.max(0, shake - dt * 24);

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
      else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 180 * dt;
      }
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].life -= dt;
      floaters[i].y -= 26 * dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }
  }

  shell.loop(update, render);

  /* ---------- Otak AI Battle (shell.bot) ---------- */
  // Menggunakan fungsi AI adil yang sama dan ai.rand() (TIDAK pernah memanggil Math.random()!).
  let brain = { match: null, wait: 0 };
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!match || match.done) return;
      if (brain.match !== match) {
        brain = {
          match,
          wait: ai.level === 'easy' ? 1.2 : ai.level === 'medium' ? 0.5 : 0.2,
        };
      }
      if (match.phase === 'round_over') {
        if (ai.level !== 'easy') match.skipBanner();
        return;
      }
      if (match.phase !== 'player_turn' || match.turn !== 0) return;

      brain.wait -= dt;
      if (brain.wait > 0) return;

      // Tempo berpikir sesuai tingkat: easy 1.2-1.8s, medium 0.5-0.8s, hard 0.2-0.35s
      brain.wait = ai.level === 'easy'
        ? 1.2 + ai.rand() * 0.6
        : ai.level === 'medium'
          ? 0.5 + ai.rand() * 0.3
          : 0.2 + ai.rand() * 0.15;

      const view = match.buildPublicView(0);
      const mv = chooseAiMove(view, {
        skill: ai.level,
        noise: ai.level === 'easy' ? 0.78 : ai.level === 'medium' ? 0.18 : 0.0,
        rand: ai.rand,
      });

      if (!mv) {
        match.passTurn(0);
      } else {
        match.playCard(0, mv.cardIndex, mv.side);
      }
      syncHud();
    });
  }

  shell.ready();
})();
