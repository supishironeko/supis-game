/* Juragan Warung - Simulasi manajemen & strategi warung Nusantara 50 hari (5 babak).
   Mekanik khas: Strategi Harga-Stok-Staf Dinamis + Kondisi Pasar Harian + Momen Jam Laris (Fever). */
(function () {
  'use strict';

  /* ---------- Konstanta Panggung & Aturan ---------- */
  const W = 480;
  const H = 680;
  const SLOTS = 4;
  const FEVER_COMBO = 10;
  const FEVER_FREE_DUR = 7;
  const PROMO_DURATION = 9;
  const PROMO_COOLDOWN = 18;
  const MAX_STAFF = 4;
  const MAX_KITCHEN = 4;

  const CHAPTERS = [
    { id: 1, name: 'Gerobak Pinggir Jalan', short: 'Gerobak', scale: 1.0, menus: ['Bakso', 'Es Teh', 'Nasi Uduk'] },
    { id: 2, name: 'Kedai Ruko Ramai', short: 'Kedai Ruko', scale: 1.35, menus: ['Soto Ayam', 'Es Jeruk', 'Ayam Bakar'] },
    { id: 3, name: 'Restoran Nusantara', short: 'Restoran', scale: 1.75, menus: ['Sate Madura', 'Es Cendol', 'Nasi Liwet'] },
    { id: 4, name: 'Waralaba Kota Besar', short: 'Waralaba', scale: 2.25, menus: ['Rendang', 'Kopi Susu', 'Iga Bakar'] },
    { id: 5, name: 'Kerajaan Kuliner', short: 'Kerajaan', scale: 2.85, menus: ['Rawon Raja', 'Es Sultan', 'Tumpeng'] },
  ];

  const MENU_BASE = [
    { id: 0, kind: 'hangat', unitCost: 10, basePrice: 30, batch: 4, color: '#e8682c', soft: '#ffe0cc' },
    { id: 1, kind: 'segar', unitCost: 8, basePrice: 26, batch: 5, color: '#1da89c', soft: '#d1f7f3' },
    { id: 2, kind: 'spesial', unitCost: 18, basePrice: 54, batch: 3, color: '#9c45c9', soft: '#f0dcff' },
  ];

  const PRICE_MODES = {
    murah: { id: 'murah', label: 'Murah', tag: 'Ramai', priceMult: 0.76, spawnMult: 1.48, patienceMult: 1.25, tipMult: 0.88, color: '#27a85d' },
    pas: { id: 'pas', label: 'Pas', tag: 'Stabil', priceMult: 1.0, spawnMult: 1.0, patienceMult: 1.0, tipMult: 1.0, color: '#e69819' },
    mahal: { id: 'mahal', label: 'Mahal', tag: 'Laba+', priceMult: 1.42, spawnMult: 0.68, patienceMult: 0.78, tipMult: 1.38, color: '#d64538' },
  };
  const PRICE_ORDER = ['murah', 'pas', 'mahal'];

  const MARKETS = {
    cerah: {
      id: 'cerah', label: 'Cerah Segar', hint: 'Menu 2 +25%',
      prefMenu: 1, prefPriceMult: 1.25, mahalSpawnBoost: 1.0, murahSpawnBoost: 1.0,
      tipMult: 1.0, vipBonus: 0, criticBonus: 0, groupBonus: 0, badge: '#1da89c',
    },
    gajian: {
      id: 'gajian', label: 'Hari Gajian', hint: 'Mahal laris!',
      prefMenu: -1, prefPriceMult: 1.0, mahalSpawnBoost: 1.54, murahSpawnBoost: 0.92,
      tipMult: 1.28, vipBonus: 0.14, criticBonus: 0, groupBonus: 0.05, badge: '#d98c14',
    },
    hujan: {
      id: 'hujan', label: 'Hujan Deras', hint: 'Menu 1 +30%',
      prefMenu: 0, prefPriceMult: 1.3, mahalSpawnBoost: 1.04, murahSpawnBoost: 1.04,
      tipMult: 1.08, vipBonus: 0, criticBonus: 0, groupBonus: 0, badge: '#2f7ab5',
    },
    hemat: {
      id: 'hemat', label: 'Tanggal Tua', hint: 'Murah ramai!',
      prefMenu: -1, prefPriceMult: 1.0, mahalSpawnBoost: 0.72, murahSpawnBoost: 1.34,
      tipMult: 1.16, vipBonus: -0.05, criticBonus: 0, groupBonus: 0.06, badge: '#2e9956',
    },
    turis: {
      id: 'turis', label: 'Wisata Ramai', hint: 'VIP & Grup!',
      prefMenu: 2, prefPriceMult: 1.2, mahalSpawnBoost: 1.32, murahSpawnBoost: 1.0,
      tipMult: 1.22, vipBonus: 0.16, criticBonus: 0, groupBonus: 0.24, badge: '#8c49bd',
    },
    kritikus: {
      id: 'kritikus', label: 'Hari Kritikus', hint: 'Saji kilat!',
      prefMenu: 2, prefPriceMult: 1.22, mahalSpawnBoost: 1.18, murahSpawnBoost: 1.0,
      tipMult: 1.24, vipBonus: 0.08, criticBonus: 0.24, groupBonus: 0.04, badge: '#b8325a',
    },
    festival: {
      id: 'festival', label: 'Acara Besar', hint: 'Tip +40%!',
      prefMenu: -1, prefPriceMult: 1.16, mahalSpawnBoost: 1.38, murahSpawnBoost: 1.24,
      tipMult: 1.4, vipBonus: 0.18, criticBonus: 0.14, groupBonus: 0.22, badge: '#cf382b',
    },
  };

  const CUSTOMER_TYPES = {
    reguler: { id: 'reguler', label: 'Warga', qty: 1, patience: 13.5, tipBase: 6, repWin: 1.5, repLose: 8, scoreBonus: 0, color: '#3b82c4', hat: '#265c8f' },
    hemat: { id: 'hemat', label: 'Pelajar', qty: 1, patience: 12.5, tipBase: 4, repWin: 1.5, repLose: 8, scoreBonus: 0, color: '#2ea366', hat: '#1d6e43' },
    rombongan: { id: 'rombongan', label: 'Grup x2', qty: 2, patience: 15.2, tipBase: 14, repWin: 3, repLose: 11, scoreBonus: 30, color: '#e67e22', hat: '#a8510c' },
    vip: { id: 'vip', label: 'VIP', qty: 1, patience: 13.2, tipBase: 22, repWin: 4, repLose: 12, scoreBonus: 60, color: '#d49a1a', hat: '#7d5400' },
    kritikus: { id: 'kritikus', label: 'Kritikus', qty: 1, patience: 10.6, tipBase: 28, repWin: 7, repLose: 16, scoreBonus: 95, color: '#8f34a6', hat: '#4f145e' },
  };

  /* ---------- 50 Hari = 50 Level dalam 5 Babak (Acara Besar di Hari 10, 20, 30, 40, 50) ---------- */
  const DAY_SPEC = [
    // Babak 1: Gerobak Pinggir Jalan (Hari 1-10)
    ['Buka Gerobak Perdana', 'cerah', 62, 620, 1, 2.45, 'Layani pelanggan pertama dan jaga stok Bakso tetap aman.'],
    ['Segarnya Es Teh', 'cerah', 64, 760, 2, 2.35, 'Menu Es Teh terbuka! Kelola dua stok agar tidak ada antrean batal.'],
    ['Rekrut Pelayan Pertama', 'hujan', 66, 900, 2, 2.25, 'Hujan membuat Bakso laris. Rekrut Pelayan untuk bantu layani otomatis!'],
    ['Hari Gajian RT', 'gajian', 68, 1180, 2, 2.20, 'Gunakan harga Mahal saat Hari Gajian untuk lipat gandakan untung.'],
    ['Resep Nasi Uduk Spesial', 'cerah', 70, 1120, 3, 2.15, 'Menu Spesial terbuka! Margin tinggi untuk dongkrak laba harian.'],
    ['Gerimis Sore Ramai', 'hujan', 70, 1280, 3, 2.10, 'Stok Bakso cepat habis saat hujan. Beli stok tepat waktu!'],
    ['Tamu Sultan Mampir', 'gajian', 72, 1650, 3, 2.05, 'Pelanggan Sultan VIP memberi tip besar jika dilayani cepat.'],
    ['Tanggal Tua Hemat', 'hemat', 72, 1320, 3, 2.05, 'Pasang harga Murah agar antrean membludak dan picu Jam Laris!'],
    ['Rombongan Kantor', 'turis', 74, 1950, 3, 2.00, 'Rombongan memesan 2 porsi sekaligus. Siapkan stok ekstra!'],
    ['ACARA BESAR: Festival Jalanan', 'festival', 92, 3400, 3, 1.78, 'Ujian Babak 1: Festival Jalanan! Padukan Pelayan, Upgrade Warung, dan Promo.'],

    // Babak 2: Kedai Ruko Ramai (Hari 11-20)
    ['Pindah ke Kedai Ruko', 'cerah', 70, 1950, 3, 1.98, 'Selamat datang di Kedai Ruko! Menu Soto dan Ayam Bakar bernilai lebih tinggi.'],
    ['Kunjungan Kritikus Pertama', 'kritikus', 72, 2250, 3, 1.95, 'Kritikus Kuliner hadir! Utamakan layani Kritikus demi reputasi dan bonus besar.'],
    ['Hujan Pagi Ruko', 'hujan', 72, 2200, 3, 1.92, 'Soto Ayam paling dicari saat hujan. Tingkatkan dapur untuk stok lebih besar.'],
    ['Gajian Karyawan Ruko', 'gajian', 74, 2850, 3, 1.90, 'Naikkan harga ke Mahal dan aktifkan Promo saat stok melimpah!'],
    ['Promo Pelajar Siang', 'hemat', 74, 2150, 3, 1.90, 'Harga Murah mempercepat kombo 10 untuk memicu Jam Laris gratis.'],
    ['Bus Pariwisata Singgah', 'turis', 76, 3250, 3, 1.85, 'Banyak Rombongan datang bersama. Jangan biarkan stok Ayam Bakar kosong!'],
    ['Cerah Panas Terik', 'cerah', 76, 2550, 3, 1.84, 'Es Jeruk mendominasi pesanan siang ini. Jaga stok Es tetap penuh.'],
    ['Ulasan Majalah Kuliner', 'kritikus', 78, 2900, 3, 1.80, 'Jaga reputasi tinggi di hadapan para Kritikus agar laba melejit.'],
    ['Malam Minggu Padat', 'gajian', 78, 3450, 3, 1.78, 'Rekrut minimal 2 Pelayan untuk menangani serbuan malam minggu.'],
    ['ACARA BESAR: Rombongan Wisata', 'festival', 96, 5600, 3, 1.66, 'Ujian Babak 2: Kunjungan Rombongan Wisata! Kejar target laba besar tanpa macet.'],

    // Babak 3: Restoran Nusantara (Hari 21-30)
    ['Pembukaan Restoran Nusantara', 'cerah', 74, 3200, 3, 1.82, 'Restoran Nusantara resmi buka! Kelola Sate Madura, Es Cendol, dan Nasi Liwet.'],
    ['Hujan Tropis di Taman', 'hujan', 76, 3450, 3, 1.80, 'Sate Madura hangat naik daun saat hujan deras mengguyur taman.'],
    ['Makan Siang Eksekutif', 'gajian', 76, 4400, 3, 1.78, 'Eksekutif dan VIP suka Nasi Liwet di harga Mahal saat Promo aktif!'],
    ['Hari Hemat Keluarga', 'hemat', 78, 3300, 3, 1.76, 'Putar volume cepat dengan harga Murah dan dua Pelayan aktif.'],
    ['Tamu Mancanegara', 'turis', 78, 4900, 3, 1.74, 'Rombongan turis borong 2 porsi sekaligus. Upgrade Dapur agar kapasitas luas!'],
    ['Inspeksi Rasa Nusantara', 'kritikus', 80, 4250, 3, 1.72, 'Kritikus menilai kecepatan saji. Jangan sampai satu pun meninggalkan meja!'],
    ['Siang Terik Cendol', 'cerah', 80, 3950, 3, 1.70, 'Es Cendol laris manis di cuaca terik. Pantau stok minuman secara berkala.'],
    ['Gajian Akhir Bulan', 'gajian', 82, 5200, 3, 1.68, 'Padukan Warung Lv 2, Harga Mahal, dan Promo untuk ledakan kas!'],
    ['Gladi Bersih Lomba', 'kritikus', 82, 4700, 3, 1.66, 'Latihan tempo cepat menjelang Lomba Kuliner besok hari.'],
    ['ACARA BESAR: Lomba Kuliner', 'festival', 98, 8200, 3, 1.56, 'Ujian Babak 3: Penilaian Kritikus & Lomba Kuliner! Raih puncak prestise restoran.'],

    // Babak 4: Waralaba Kota Besar (Hari 31-40)
    ['Gerai Pusat Kota', 'cerah', 78, 5100, 3, 1.68, 'Masuk kota besar dengan menu Rendang, Kopi Susu, dan Iga Bakar!'],
    ['Jam Sibuk Kantor', 'gajian', 80, 6600, 3, 1.65, 'Karyawan kota berburu makan siang cepat. Pelayan aktif sangat membantu.'],
    ['Badai Hujan Metropolis', 'hujan', 80, 5400, 3, 1.64, 'Rendang hangat jadi primadona saat kota diguyur hujan deras.'],
    ['Festival Diskon Mal', 'hemat', 82, 5100, 3, 1.62, 'Manfaatkan harga Murah untuk banjir pelanggan lalu beralih ke Mahal saat Jam Laris!'],
    ['Konvoi Turis Kota', 'turis', 82, 7400, 3, 1.60, 'Rombongan besar datang bergelombang. Upgrade Dapur untuk hemat belanja stok!'],
    ['Kunjungan Juri Waralaba', 'kritikus', 84, 6500, 3, 1.58, 'Juri ketat menguji layanan kilat. Utamakan kursi ungu dan emas!'],
    ['Kopi Susu Viral', 'cerah', 84, 6100, 3, 1.56, 'Kopi Susu mendadak viral. Jaga stok Menu 2 selalu di atas 4 porsi.'],
    ['Bonus Akhir Tahun', 'gajian', 86, 7900, 3, 1.54, 'Saat terbaik memasang harga Mahal bersama Promo beruntun!'],
    ['Malam Karnaval Kota', 'turis', 86, 8400, 3, 1.52, 'Arus rombongan dan Sultan memadati gerai menjelang Pesta Raya.'],
    ['ACARA BESAR: Pesta Raya Kota', 'festival', 100, 11800, 3, 1.46, 'Ujian Babak 4: Pesta Raya Kota! Buktikan ketangguhan waralabamu di jam puncak.'],

    // Babak 5: Kerajaan Kuliner (Hari 41-50)
    ['Gerbang Kerajaan Kuliner', 'cerah', 82, 7800, 3, 1.56, 'Babak puncak! Rawon Raja, Es Sultan, dan Tumpeng siap memikat semua tamu.'],
    ['Hujan Berkah Istana', 'hujan', 84, 8200, 3, 1.54, 'Rawon Raja hangat bernilai emas di hari hujan ini.'],
    ['Hari Gajian Bangsawan', 'gajian', 84, 9800, 3, 1.52, 'Pasang harga Mahal untuk meraup kas cepat dan tingkatkan semua fasilitas!'],
    ['Pekan Rakyat Kerajaan', 'hemat', 86, 7600, 3, 1.50, 'Buka harga Murah saat sepi untuk menumpuk kombo Jam Laris tanpa putus.'],
    ['Delegasi Tamu Agung', 'turis', 86, 10800, 3, 1.48, 'Delegasi datang berombongan mencari Tumpeng. Jaga stok Menu 3 tetap tebal!'],
    ['Ujian Dewan Kritikus', 'kritikus', 88, 9500, 3, 1.46, 'Dewan Kritikus hadir beruntun. Rekrut 3-4 Pelayan dan bantu layani manual!'],
    ['Panas Pesta Kebun', 'cerah', 88, 8800, 3, 1.45, 'Es Sultan menyegarkan pesta kebun istana. Pastikan stok minuman tidak pernah nol.'],
    ['Malam Gala Sultan', 'gajian', 90, 11200, 3, 1.43, 'Para Sultan membanjiri ruangan. Kombinasi Mahal + Promo + Warung Lv 3 sangat dahsyat!'],
    ['Malam Menjelang Jamuan', 'kritikus', 90, 10600, 3, 1.41, 'Ujian terakhir sebelum Jamuan Agung. Jaga reputasi dan tempo tanpa celah!'],
    ['ACARA BESAR: Jamuan Agung Kerajaan', 'festival', 105, 16200, 3, 1.36, 'Ujian Akhir Hari 50: Jamuan Agung Kerajaan Kuliner! Raih mahkota Juragan legendaris!'],
  ];

  const campaign = DAY_SPEC.map((spec, idx) => {
    const level = idx + 1;
    const chapter = Math.floor(idx / 10) + 1;
    const ch = CHAPTERS[chapter - 1];
    const boss = level % 10 === 0;
    return {
      level,
      chapter,
      chapterName: ch.name,
      chapterShort: ch.short,
      scale: ch.scale,
      name: 'Hari ' + level + ': ' + spec[0],
      shortName: spec[0],
      market: spec[1],
      duration: spec[2],
      target: spec[3],
      menusUnlocked: spec[4],
      baseSpawn: spec[5],
      goal: spec[6],
      boss,
      startCash: Math.round((boss ? 165 : 120) * ch.scale),
    };
  });

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* ---------- Simulasi Logika Murni (Diuji Node & Dipakai Browser) ---------- */
  function createRound(levelDef, onEvent) {
    const emit = onEvent || function () {};
    const ch = CHAPTERS[levelDef.chapter - 1];
    const market = MARKETS[levelDef.market] || MARKETS.cerah;
    const scale = levelDef.scale;

    const menus = MENU_BASE.map((m, idx) => ({
      id: idx,
      name: ch.menus[idx],
      kind: m.kind,
      unlocked: idx < levelDef.menusUnlocked,
      unitCost: Math.round(m.unitCost * scale),
      basePrice: Math.round(m.basePrice * scale),
      baseBatch: m.batch,
      color: m.color,
      soft: m.soft,
    }));

    const stock = menus.map((m) => (m.unlocked ? (m.id === 2 ? 4 : 6) : 0));
    const slots = [null, null, null, null];

    const round = {
      level: levelDef.level,
      levelDef,
      chapter: ch,
      market,
      menus,
      stock,
      slots,

      // Keuangan & progres
      cash: levelDef.startCash,
      laba: 0,
      revenueTotal: 0,
      wastePenalty: 0,
      target: levelDef.target,
      score: 0,
      reputation: 100,

      // Tempo & waktu
      duration: levelDef.duration,
      timeLeft: levelDef.duration,
      elapsed: 0,
      speedMult: 1,

      // Strategi & peningkatan
      priceMode: 'pas',
      staffLv: 0,
      kitchenLv: 0,
      staffTimer: 0,
      promoCooldown: 0,
      feverTimer: 0,
      feverCharge: 0,
      feverCount: 0,

      // Statistik
      combo: 0,
      bestCombo: 0,
      servedCount: 0,
      missedCount: 0,
      upgradesBought: 0,
      selectedSlot: 0,

      // Penjadwal kedatangan
      spawnTimer: 0.45,
      nextCustId: 1,
      done: false,
      result: null,
      stars: 0,

      // Animasi pegawai (logika posisi ringan)
      staffPos: [0.5, 0.25, 0.75, 0.4],
      staffTarget: [0.5, 0.25, 0.75, 0.4],
      staffFlash: [0, 0, 0, 0],
    };

    round.maxStock = function () {
      return 10 + round.kitchenLv * 4;
    };

    round.batchSize = function (menuIdx) {
      const bonus = round.kitchenLv >= 4 ? 2 : round.kitchenLv >= 2 ? 1 : 0;
      return round.menus[menuIdx].baseBatch + bonus;
    };

    round.stockQuote = function (menuIdx) {
      const m = round.menus[menuIdx];
      if (!m || !m.unlocked) return { canBuy: false, qty: 0, cost: 0, full: false, locked: true };
      const cap = round.maxStock();
      const space = cap - round.stock[menuIdx];
      if (space <= 0) return { canBuy: false, qty: 0, cost: 0, full: true, locked: false };
      const fullQty = round.batchSize(menuIdx);
      const qty = Math.min(fullQty, space);
      // Beli borongan hemat 10% saat dapur ditingkatkan
      const disc = round.kitchenLv >= 1 ? 0.92 : 1.0;
      const cost = Math.max(1, Math.round(qty * m.unitCost * disc));
      return { canBuy: round.cash >= cost, qty, cost, full: false, locked: false };
    };

    round.staffCost = function () {
      if (round.staffLv >= MAX_STAFF) return 0;
      const base = [80, 155, 260, 400][round.staffLv];
      return Math.round(base * scale);
    };

    round.kitchenCost = function () {
      if (round.kitchenLv >= MAX_KITCHEN) return 0;
      const base = [90, 175, 290, 440][round.kitchenLv];
      return Math.round(base * scale);
    };

    round.promoCost = function () {
      return Math.round(75 * scale);
    };

    round.salePriceOf = function (menuIdx) {
      const m = round.menus[menuIdx];
      const pm = PRICE_MODES[round.priceMode];
      const kitchenMult = 1 + round.kitchenLv * 0.12;
      const marketBoost = round.market.prefMenu === menuIdx ? round.market.prefPriceMult : 1.0;
      return Math.round(m.basePrice * pm.priceMult * kitchenMult * marketBoost);
    };

    round.recalcScore = function (finalBonus) {
      // Skor ternormalisasi ke target hari agar ronde bagus memberi 3.000-6.000 poin (15-30 gold)
      const ratio = Math.max(0, round.laba) / Math.max(300, round.target);
      const shaped = ratio <= 1.6 ? ratio * 1200 : 1920 + Math.sqrt(ratio - 1.6) * 380;
      const base =
        shaped +
        Math.min(round.servedCount, 90) * 9 +
        Math.min(round.bestCombo, 45) * 11 +
        Math.min(round.upgradesBought, 10) * 35 +
        Math.min(round.feverCount, 6) * 45;
      round.score = Math.max(0, Math.round(base + (finalBonus || 0)));
      return round.score;
    };

    round.setPrice = function (modeId) {
      if (round.done || !PRICE_MODES[modeId] || round.priceMode === modeId) return false;
      round.priceMode = modeId;
      emit('price', { mode: modeId });
      return true;
    };

    round.cyclePrice = function (dir) {
      const idx = PRICE_ORDER.indexOf(round.priceMode);
      const next = clamp(idx + dir, 0, PRICE_ORDER.length - 1);
      return round.setPrice(PRICE_ORDER[next]);
    };

    round.toggleSpeed = function () {
      round.speedMult = round.speedMult === 1 ? 2 : 1;
      emit('speed', { speed: round.speedMult });
      return round.speedMult;
    };

    round.buyStock = function (menuIdx) {
      if (round.done) return false;
      const q = round.stockQuote(menuIdx);
      if (!q.canBuy) {
        emit('nope', { reason: q.locked ? 'Menu belum terbuka' : q.full ? 'Stok penuh' : 'Kas kurang', menuIdx });
        return false;
      }
      round.cash -= q.cost;
      round.stock[menuIdx] += q.qty;
      emit('stock', { menuIdx, qty: q.qty, cost: q.cost, stock: round.stock[menuIdx] });
      return true;
    };

    round.upgradeStaff = function () {
      if (round.done || round.staffLv >= MAX_STAFF) return false;
      const cost = round.staffCost();
      if (round.cash < cost) {
        emit('nope', { reason: 'Kas kurang untuk Pelayan' });
        return false;
      }
      round.cash -= cost;
      round.staffLv += 1;
      round.upgradesBought += 1;
      round.recalcScore();
      emit('upgrade', { kind: 'staff', level: round.staffLv, cost });
      return true;
    };

    round.upgradeKitchen = function () {
      if (round.done || round.kitchenLv >= MAX_KITCHEN) return false;
      const cost = round.kitchenCost();
      if (round.cash < cost) {
        emit('nope', { reason: 'Kas kurang untuk Warung' });
        return false;
      }
      round.cash -= cost;
      round.kitchenLv += 1;
      round.upgradesBought += 1;
      round.recalcScore();
      emit('upgrade', { kind: 'kitchen', level: round.kitchenLv, cost });
      return true;
    };

    round.triggerPromo = function () {
      if (round.done || round.promoCooldown > 0 || round.feverTimer > 0) return false;
      const cost = round.promoCost();
      if (round.cash < cost) {
        emit('nope', { reason: 'Kas kurang untuk Promo' });
        return false;
      }
      round.cash -= cost;
      round.feverTimer = PROMO_DURATION;
      round.promoCooldown = PROMO_COOLDOWN;
      round.feverCount += 1;
      round.upgradesBought += 1;
      round.spawnTimer = Math.min(round.spawnTimer, 0.2);
      round.recalcScore();
      emit('promo', { duration: PROMO_DURATION, cost, free: false });
      return true;
    };

    function pickCustomerType() {
      const lv = round.level;
      const m = round.market;
      const r = Math.random();
      const criticW = lv >= 12 || levelDef.boss ? Math.max(0, (lv >= 12 ? 0.08 : 0.04) + m.criticBonus) : 0;
      const vipW = lv >= 7 || levelDef.boss ? Math.max(0, 0.1 + m.vipBonus) : 0;
      const groupW = lv >= 9 || levelDef.boss ? Math.max(0, 0.12 + m.groupBonus) : 0;
      const hematW = round.priceMode === 'murah' || m.id === 'hemat' ? 0.28 : 0.16;

      let acc = criticW;
      if (r < acc) return CUSTOMER_TYPES.kritikus;
      acc += vipW;
      if (r < acc) return CUSTOMER_TYPES.vip;
      acc += groupW;
      if (r < acc) return CUSTOMER_TYPES.rombongan;
      acc += hematW;
      if (r < acc) return CUSTOMER_TYPES.hemat;
      return CUSTOMER_TYPES.reguler;
    }

    function pickMenuFor(cType) {
      const unlocked = round.menus.filter((m) => m.unlocked);
      if (unlocked.length === 1) return 0;
      const weights = unlocked.map((m) => {
        let w = 1.0;
        if (round.market.prefMenu === m.id) w += 0.95;
        if ((cType.id === 'vip' || cType.id === 'kritikus') && m.id === 2) w += 0.85;
        if (cType.id === 'hemat' && m.id === 2) w *= 0.45;
        return w;
      });
      const sum = weights.reduce((a, b) => a + b, 0);
      let roll = Math.random() * sum;
      for (let i = 0; i < unlocked.length; i++) {
        roll -= weights[i];
        if (roll <= 0) return unlocked[i].id;
      }
      return unlocked[0].id;
    }

    function spawnCustomer() {
      const freeSlots = [];
      for (let i = 0; i < SLOTS; i++) if (!round.slots[i]) freeSlots.push(i);
      if (!freeSlots.length) return false;

      const slotIdx = freeSlots[Math.floor(Math.random() * freeSlots.length)];
      const cType = pickCustomerType();
      const menuIdx = pickMenuFor(cType);
      const pm = PRICE_MODES[round.priceMode];

      let pat = cType.patience * pm.patienceMult;
      if (cType.id === 'hemat' && round.priceMode === 'mahal') pat *= 0.8;
      if (cType.id === 'vip' && round.priceMode === 'mahal') pat *= 1.15;
      // Babak lebih tinggi sedikit lebih sigap
      pat *= 1 - (levelDef.chapter - 1) * 0.04;
      pat = Math.max(7.2, pat);

      const cust = {
        id: round.nextCustId++,
        slot: slotIdx,
        type: cType.id,
        label: cType.label,
        menu: menuIdx,
        qty: cType.qty,
        patience: pat,
        maxPatience: pat,
        enter: 0,
        variant: Math.floor(Math.random() * 4),
      };
      round.slots[slotIdx] = cust;
      emit('arrive', { slot: slotIdx, cust });
      return true;
    }

    function nextSpawnDelay() {
      const pm = PRICE_MODES[round.priceMode];
      let rate = pm.spawnMult;
      if (round.priceMode === 'mahal') rate *= round.market.mahalSpawnBoost;
      if (round.priceMode === 'murah') rate *= round.market.murahSpawnBoost;
      if (round.feverTimer > 0) rate *= 1.85;
      // Reputasi tinggi sedikit mengundang pelanggan, reputasi rendah memperlambat
      const repMult = 0.72 + (round.reputation / 100) * 0.36;
      rate *= repMult;
      const base = levelDef.baseSpawn / Math.max(0.4, rate);
      return clamp(base * (0.82 + Math.random() * 0.36), 0.55, 4.4);
    }

    round.serveSlot = function (slotIdx, byStaff) {
      if (round.done) return { ok: false, reason: 'done' };
      const cust = round.slots[slotIdx];
      if (!cust) return { ok: false, reason: 'empty' };
      if (round.stock[cust.menu] < cust.qty) {
        emit('outofstock', { slot: slotIdx, menuIdx: cust.menu, need: cust.qty });
        return { ok: false, reason: 'stock', needMenu: cust.menu };
      }

      const m = round.menus[cust.menu];
      const cType = CUSTOMER_TYPES[cust.type];
      const pm = PRICE_MODES[round.priceMode];
      const patRatio = clamp(cust.patience / cust.maxPatience, 0, 1);

      round.stock[cust.menu] -= cust.qty;
      round.slots[slotIdx] = null;

      const unitSale = round.salePriceOf(cust.menu);
      const revenue = unitSale * cust.qty;
      const feverMult = round.feverTimer > 0 ? 2.0 : 1.0;
      const kitchenTip = 1 + round.kitchenLv * 0.14;
      const tip = Math.round(
        cType.tipBase * scale * (0.35 + patRatio * 0.95) * pm.tipMult * round.market.tipMult * kitchenTip * feverMult
      );
      const costOfGoods = m.unitCost * cust.qty;
      const profitGain = Math.max(1, revenue - costOfGoods + tip);

      round.cash += revenue + tip;
      round.revenueTotal += revenue + tip;
      round.laba += profitGain;
      round.servedCount += 1;
      round.combo += 1;
      if (round.combo > round.bestCombo) round.bestCombo = round.combo;
      round.reputation = clamp(round.reputation + cType.repWin, 0, 100);

      // Isi meteran Jam Laris otomatis dari kombo
      if (round.feverTimer <= 0) {
        round.feverCharge += 1;
        if (round.feverCharge >= FEVER_COMBO) {
          round.feverCharge = 0;
          round.feverTimer = FEVER_FREE_DUR;
          round.feverCount += 1;
          emit('promo', { duration: FEVER_FREE_DUR, cost: 0, free: true });
        }
      }

      if (byStaff) {
        const sIdx = (round.servedCount % Math.max(1, round.staffLv));
        round.staffTarget[sIdx] = (slotIdx + 0.5) / SLOTS;
        round.staffFlash[sIdx] = 0.45;
      }

      round.recalcScore();
      emit('serve', {
        slot: slotIdx,
        cust,
        revenue,
        tip,
        profitGain,
        byStaff: Boolean(byStaff),
        combo: round.combo,
        fever: round.feverTimer > 0,
      });
      return { ok: true, revenue, tip, profitGain };
    };

    round.bestReadySlot = function () {
      let best = -1;
      let bestScore = -1e9;
      for (let i = 0; i < SLOTS; i++) {
        const c = round.slots[i];
        if (!c || round.stock[c.menu] < c.qty) continue;
        const urgency = 1 - c.patience / c.maxPatience;
        const prio =
          (c.type === 'kritikus' ? 40 : c.type === 'vip' ? 28 : c.type === 'rombongan' ? 16 : 0) +
          urgency * 55;
        if (prio > bestScore) {
          bestScore = prio;
          best = i;
        }
      }
      return best;
    };

    round.serveBest = function (preferSelected) {
      if (round.done) return { ok: false, reason: 'done' };
      if (preferSelected && round.slots[round.selectedSlot]) {
        const c = round.slots[round.selectedSlot];
        if (round.stock[c.menu] >= c.qty) return round.serveSlot(round.selectedSlot, false);
      }
      const idx = round.bestReadySlot();
      if (idx !== -1) return round.serveSlot(idx, false);
      // Cek apakah ada pelanggan yang tertahan stok habis
      for (let i = 0; i < SLOTS; i++) {
        const c = round.slots[i];
        if (c && round.stock[c.menu] < c.qty) {
          emit('outofstock', { slot: i, menuIdx: c.menu, need: c.qty });
          return { ok: false, reason: 'stock', needMenu: c.menu };
        }
      }
      return { ok: false, reason: 'none' };
    };

    function finishRound(reason) {
      if (round.done) return;
      round.done = true;

      // Penalti ringan sisa stok berlebih (di atas 3 porsi per menu, maks 12% laba)
      let waste = 0;
      for (let i = 0; i < round.menus.length; i++) {
        if (!round.menus[i].unlocked) continue;
        const excess = Math.max(0, round.stock[i] - 3);
        waste += Math.round(excess * round.menus[i].unitCost * 0.45);
      }
      round.wastePenalty = Math.min(waste, Math.round(Math.max(0, round.laba) * 0.12));
      round.laba = Math.max(0, round.laba - round.wastePenalty);

      const won = reason !== 'reputation' && round.laba >= round.target && round.reputation > 0;
      round.result = won ? 'win' : 'lose';
      if (won) {
        if (round.laba >= round.target * 1.55 && round.reputation >= 75) round.stars = 3;
        else if (round.laba >= round.target * 1.25) round.stars = 2;
        else round.stars = 1;
      } else {
        round.stars = 0;
      }

      const bonus = won ? 420 + round.stars * 260 + Math.round(round.reputation * 2.5) : 0;
      round.recalcScore(bonus);

      emit('end', {
        result: round.result,
        stars: round.stars,
        score: round.score,
        laba: round.laba,
        target: round.target,
        reputation: Math.round(round.reputation),
        wastePenalty: round.wastePenalty,
        servedCount: round.servedCount,
        reason,
      });
    }

    round.update = function (rawDt) {
      if (round.done) return;
      const dt = rawDt * round.speedMult;
      round.elapsed += dt;
      round.timeLeft = Math.max(0, round.timeLeft - dt);

      if (round.feverTimer > 0) round.feverTimer = Math.max(0, round.feverTimer - dt);
      if (round.promoCooldown > 0) round.promoCooldown = Math.max(0, round.promoCooldown - dt);

      // Pergerakan halus pegawai di belakang etalase
      for (let i = 0; i < MAX_STAFF; i++) {
        round.staffPos[i] += (round.staffTarget[i] - round.staffPos[i]) * Math.min(1, dt * 6);
        if (round.staffFlash[i] > 0) round.staffFlash[i] = Math.max(0, round.staffFlash[i] - dt);
      }

      // Kedatangan pelanggan
      round.spawnTimer -= dt;
      if (round.spawnTimer <= 0) {
        spawnCustomer();
        round.spawnTimer = nextSpawnDelay();
      }

      // Kesabaran pelanggan
      for (let i = 0; i < SLOTS; i++) {
        const c = round.slots[i];
        if (!c) continue;
        c.enter = Math.min(1, c.enter + dt * 3.8);
        c.patience -= dt;
        if (c.patience <= 0) {
          const cType = CUSTOMER_TYPES[c.type];
          round.slots[i] = null;
          round.missedCount += 1;
          round.combo = 0;
          round.feverCharge = Math.max(0, round.feverCharge - 2);
          round.reputation = clamp(round.reputation - cType.repLose, 0, 100);
          emit('leave', { slot: i, cust: c, repLoss: cType.repLose });
          if (round.reputation <= 0) {
            finishRound('reputation');
            return;
          }
        }
      }

      // Layanan otomatis Pelayan
      if (round.staffLv > 0) {
        const interval = [0, 3.5, 2.35, 1.6, 1.12][round.staffLv];
        round.staffTimer += dt;
        if (round.staffTimer >= interval) {
          const targetSlot = round.bestReadySlot();
          if (targetSlot !== -1) {
            round.staffTimer = 0;
            round.serveSlot(targetSlot, true);
          } else {
            round.staffTimer = interval * 0.7;
          }
        }
      }

      if (round.timeLeft <= 0) {
        finishRound('time');
      }
    };

    return round;
  }

  /* ---------- Antarmuka ---------- */
  if (typeof window === 'undefined' || !window.Supis || !window.Supis.mount) return;

  const Supis = window.Supis;
  const { sound, skins } = Supis;

  if (sound && sound.define) {
    sound.define({
      'jw-serve': [['triangle', 587, 784, 0.08, 0.24, 0], ['sine', 1175, 1568, 0.14, 0.2, 0.05]],
      'jw-coin': [['square', 1319, 1319, 0.05, 0.1, 0], ['triangle', 1976, 2093, 0.16, 0.22, 0.055]],
      'jw-stock': [['noise', 1500, 600, 0.06, 0.24, 0], ['triangle', 330, 440, 0.1, 0.24, 0.02]],
      'jw-upgrade': [['triangle', 523, 523, 0.07, 0.22, 0], ['triangle', 659, 659, 0.07, 0.22, 0.07], ['sine', 1047, 1319, 0.22, 0.24, 0.14]],
      'jw-promo': [['square', 659, 659, 0.07, 0.12, 0], ['square', 880, 880, 0.07, 0.12, 0.07], ['square', 1175, 1175, 0.09, 0.13, 0.14], ['sine', 1568, 1760, 0.28, 0.22, 0.22]],
      'jw-angry': [['sawtooth', 260, 140, 0.16, 0.16, 0], ['triangle', 180, 110, 0.2, 0.24, 0.08]],
      'jw-price': [['triangle', 740, 620, 0.05, 0.22, 0]],
    });
  }

  /* PRNG khusus visual agar efek hiasan tidak pernah mengganggu Math.random() gameplay */
  let fxSeed = 1357911;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /* Tata Letak Tombol Interaktif (Semua >= 60x62 logis => >= 44px CSS di layar HP 375px!) */
  const BTN_PRICE = [
    { id: 'murah', x: 10, y: 400, w: 86, h: 62, key: 'Q' },
    { id: 'pas', x: 102, y: 400, w: 86, h: 62, key: 'W' },
    { id: 'mahal', x: 194, y: 400, w: 86, h: 62, key: 'E' },
  ];
  const BTN_SERVE = { x: 288, y: 400, w: 116, h: 62, key: 'Spasi' };
  const BTN_SPEED = { x: 410, y: 400, w: 60, h: 62, key: 'F' };
  const BTN_STOCK = [
    { idx: 0, x: 10, y: 470, w: 148, h: 66, key: '1' },
    { idx: 1, x: 166, y: 470, w: 148, h: 66, key: '2' },
    { idx: 2, x: 322, y: 470, w: 148, h: 66, key: '3' },
  ];
  const BTN_UPGRADE = [
    { id: 'staff', x: 10, y: 544, w: 148, h: 66, key: 'A' },
    { id: 'kitchen', x: 166, y: 544, w: 148, h: 66, key: 'S' },
    { id: 'promo', x: 322, y: 544, w: 148, h: 66, key: 'D' },
  ];
  const SLOT_RECTS = [0, 1, 2, 3].map((i) => ({
    idx: i,
    x: 12 + i * 115,
    y: 252,
    w: 111,
    h: 138,
  }));

  const PENTATONIC = [1.0, 1.12, 1.26, 1.5, 1.68, 2.0];

  let round = null;
  let activeSkin = null;
  let particles = [];
  let coins = [];
  let floaters = [];
  let flashStock = [0, 0, 0];
  let shake = 0;
  let bannerText = '';
  let bannerTimer = 0;
  let bannerColor = '#ffb02e';

  function refreshSkin() {
    activeSkin = skins && skins.data ? skins.data('juragan-warung') : null;
  }
  refreshSkin();
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('supis:skin', (ev) => {
      if (!ev.detail || ev.detail.game === 'juragan-warung') refreshSkin();
    });
  }

  function currentSkin() {
    if (!activeSkin) refreshSkin();
    return activeSkin;
  }

  function addFloater(x, y, text, color, size) {
    if (floaters.length > 24) floaters.shift();
    floaters.push({ x, y, text, color: color || '#fff7d6', size: size || 16, life: 0.95, maxLife: 0.95 });
  }

  function showBanner(text, color, dur) {
    bannerText = text;
    bannerColor = color || '#ffb02e';
    bannerTimer = dur || 1.7;
  }

  function spawnParticles(x, y, colors, count, speed) {
    const maxP = Supis.reducedMotion ? 16 : 64;
    const n = Supis.reducedMotion ? Math.min(3, count) : count;
    for (let i = 0; i < n; i++) {
      if (particles.length >= maxP) particles.shift();
      const a = fxRand() * Math.PI * 2;
      const spd = (speed || 120) * (0.4 + fxRand() * 0.8);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        r: 2.5 + fxRand() * 3,
        life: 0.35 + fxRand() * 0.3,
        maxLife: 0.65,
        color: colors[i % colors.length],
      });
    }
  }

  function spawnCoins(fromX, fromY, count) {
    const n = Supis.reducedMotion ? 1 : Math.min(5, count);
    for (let i = 0; i < n; i++) {
      if (coins.length > 20) coins.shift();
      coins.push({
        sx: fromX + (fxRand() - 0.5) * 26,
        sy: fromY + (fxRand() - 0.5) * 16,
        tx: 62,
        ty: 24,
        t: -i * 0.06,
        dur: 0.55,
      });
    }
  }

  function handleRoundEvent(name, data) {
    const sk = currentSkin();
    const sparks = (sk && sk.palette && sk.palette.spark) || ['#ffd86b', '#ff9b42', '#fff4cc'];

    if (name === 'serve') {
      const slotR = SLOT_RECTS[data.slot];
      const cx = slotR.x + slotR.w / 2;
      const cy = slotR.y + 52;
      const pitch = PENTATONIC[Math.min(data.combo - 1, 15) % PENTATONIC.length];
      sound.play('jw-serve', pitch);
      sound.play('jw-coin', 0.96 + (data.fever ? 0.16 : 0));
      spawnCoins(cx, cy, data.fever || data.cust.type === 'vip' ? 5 : 3);
      spawnParticles(cx, cy, sparks, data.fever ? 12 : 7, 130);
      addFloater(cx, cy - 12, '+Rp ' + data.profitGain, data.fever ? '#ffe45e' : '#7bffa8', 17);
      if (data.tip >= 14) {
        addFloater(cx, cy + 12, 'TIP +' + data.tip + '!', '#ffd452', 14);
      }
    } else if (name === 'stock') {
      const b = BTN_STOCK[data.menuIdx];
      sound.play('jw-stock');
      spawnParticles(b.x + b.w / 2, b.y + 20, ['#fff5d6', round.menus[data.menuIdx].color], 6, 95);
      addFloater(b.x + b.w / 2, b.y + 6, '+' + data.qty + ' Stok', '#a6ffcb', 15);
    } else if (name === 'upgrade') {
      sound.play('jw-upgrade');
      const idx = data.kind === 'staff' ? 0 : 1;
      const b = BTN_UPGRADE[idx];
      spawnParticles(W / 2, 185, sparks, 14, 150);
      addFloater(b.x + b.w / 2, b.y, (data.kind === 'staff' ? 'Pelayan Lv.' : 'Warung Lv.') + data.level + '!', '#ffe47a', 17);
      showBanner(data.kind === 'staff' ? 'PELAYAN NAIK LV.' + data.level + '!' : 'WARUNG NAIK LV.' + data.level + '!', '#2eb85c', 1.6);
    } else if (name === 'promo') {
      sound.play('jw-promo');
      if (!Supis.reducedMotion) shake = 5;
      spawnParticles(W / 2, 170, ['#ffe45e', '#ff6552', '#38e4ae', '#ffffff'], 20, 190);
      showBanner(data.free ? 'KOMBO ' + FEVER_COMBO + '! JAM LARIS GRATIS 2x!' : 'PROMO AKTIF! JAM LARIS 2x!', '#ff6552', 2.2);
    } else if (name === 'price') {
      sound.play('jw-price');
    } else if (name === 'speed') {
      sound.play('click');
    } else if (name === 'outofstock') {
      sound.play('error');
      flashStock[data.menuIdx] = 0.85;
      const slotR = SLOT_RECTS[data.slot];
      addFloater(slotR.x + slotR.w / 2, slotR.y + 24, 'Stok habis!', '#ff786b', 15);
    } else if (name === 'nope') {
      sound.play('error');
      addFloater(W / 2, 392, data.reason, '#ff8e7a', 15);
    } else if (name === 'leave') {
      sound.play('jw-angry');
      if (!Supis.reducedMotion) shake = Math.max(shake, 5);
      const slotR = SLOT_RECTS[data.slot];
      addFloater(slotR.x + slotR.w / 2, slotR.y + 42, 'Batal! -' + data.repLoss + '%', '#ff6b6b', 16);
    } else if (name === 'end') {
      syncHud();
      const won = data.result === 'win';
      const wasteNote = data.wastePenalty > 0 ? ' Sisa stok -Rp ' + Supis.formatNumber(data.wastePenalty) + '.' : '';
      const msg = won
        ? 'Laba Rp ' + Supis.formatNumber(data.laba) + ' / target Rp ' + Supis.formatNumber(data.target) + '. Reputasi ' + data.reputation + '%.' + wasteNote
        : data.reason === 'reputation'
          ? 'Reputasi warung habis karena banyak pelanggan menunggu terlalu lama.'
          : 'Laba Rp ' + Supis.formatNumber(data.laba) + ' belum mencapai target Rp ' + Supis.formatNumber(data.target) + '.' + wasteNote;
      shell.finish({
        result: data.result,
        stars: data.stars,
        score: data.score,
        title: won ? (round.levelDef.boss ? 'Acara Besar Sukses!' : 'Hari Tuntas!') : 'Target Belum Tercapai',
        message: msg,
      });
    }
  }

  const shell = Supis.mount({
    id: 'juragan-warung',
    hud: [
      { id: 'level', label: 'Hari', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'target', label: 'Laba', value: '0/620' },
    ],
    pausable: true,
    intro: {
      title: 'Juragan Warung',
      text: 'Atur harga, stok, dan staf dari gerobak hingga Kerajaan Kuliner!',
    },
    campaign,
    onStart({ level }) {
      startDay(level);
    },
    onReady() {
      previewDay(shell.level);
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Juragan Warung');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  function syncHud() {
    if (!round) return;
    shell.setHud('level', round.level + '/' + campaign.length);
    shell.setHud('score', round.score);
    shell.setHud('target', Supis.formatNumber(round.laba) + '/' + Supis.formatNumber(round.target));
  }

  function resetFx() {
    particles = [];
    coins = [];
    floaters = [];
    flashStock = [0, 0, 0];
    shake = 0;
    bannerText = '';
    bannerTimer = 0;
  }

  function startDay(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    refreshSkin();
    round = createRound(def, handleRoundEvent);
    showBanner(def.boss ? def.shortName.toUpperCase() + '!' : round.market.label.toUpperCase() + ': ' + round.market.hint, round.market.badge, 2.4);
    syncHud();
  }

  function previewDay(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    refreshSkin();
    round = createRound(def);
    syncHud();
  }

  /* ---------- Input Mouse, Sentuh, dan Keyboard ---------- */
  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !round || round.done) return;
    event.preventDefault();
    const pt = view.toLogical(event);

    // 1. Ketuk langsung pelanggan di slot 0..3
    for (let i = 0; i < SLOT_RECTS.length; i++) {
      if (hitRect(pt, SLOT_RECTS[i])) {
        round.selectedSlot = i;
        if (round.slots[i]) round.serveSlot(i, false);
        syncHud();
        return;
      }
    }

    // 2. Tombol Harga
    for (let i = 0; i < BTN_PRICE.length; i++) {
      if (hitRect(pt, BTN_PRICE[i])) {
        round.setPrice(BTN_PRICE[i].id);
        return;
      }
    }

    // 3. Tombol Saji Kilat & Kecepatan 1x/2x
    if (hitRect(pt, BTN_SERVE)) {
      round.serveBest(false);
      syncHud();
      return;
    }
    if (hitRect(pt, BTN_SPEED)) {
      round.toggleSpeed();
      return;
    }

    // 4. Tombol Stok 1..3
    for (let i = 0; i < BTN_STOCK.length; i++) {
      if (hitRect(pt, BTN_STOCK[i])) {
        round.buyStock(i);
        syncHud();
        return;
      }
    }

    // 5. Tombol Upgrade Pelayan / Warung / Promo
    if (hitRect(pt, BTN_UPGRADE[0])) { round.upgradeStaff(); syncHud(); return; }
    if (hitRect(pt, BTN_UPGRADE[1])) { round.upgradeKitchen(); syncHud(); return; }
    if (hitRect(pt, BTN_UPGRADE[2])) { round.triggerPromo(); syncHud(); return; }
  });

  shell.onKey((code, info) => {
    if (!round || round.done) return false;
    if (info && info.repeat) return true;
    if (code === 'Space' || code === 'Enter') {
      round.serveBest(false);
      syncHud();
      return true;
    }
    if (code === 'Digit1' || code === 'Numpad1') { round.buyStock(0); syncHud(); return true; }
    if (code === 'Digit2' || code === 'Numpad2') { round.buyStock(1); syncHud(); return true; }
    if (code === 'Digit3' || code === 'Numpad3') { round.buyStock(2); syncHud(); return true; }
    if (code === 'KeyQ') { round.setPrice('murah'); return true; }
    if (code === 'KeyW') { round.setPrice('pas'); return true; }
    if (code === 'KeyE') { round.setPrice('mahal'); return true; }
    if (code === 'ArrowLeft') { round.cyclePrice(-1); return true; }
    if (code === 'ArrowRight') { round.cyclePrice(1); return true; }
    if (code === 'KeyA') { round.upgradeStaff(); syncHud(); return true; }
    if (code === 'KeyS') { round.upgradeKitchen(); syncHud(); return true; }
    if (code === 'KeyD') { round.triggerPromo(); syncHud(); return true; }
    if (code === 'KeyF') { round.toggleSpeed(); return true; }
    if (code === 'ArrowUp' || code === 'ArrowDown') {
      const dir = code === 'ArrowUp' ? 1 : -1;
      round.selectedSlot = (round.selectedSlot + dir + SLOTS) % SLOTS;
      return true;
    }
    return false;
  });

  /* ---------- Pembantu Gambar Canvas 2D ---------- */
  function rr(x, y, w, h, rad) {
    const r = Math.min(rad, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawDishIcon(x, y, menuIdx, scale) {
    const s = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (menuIdx === 0) {
      // Mangkuk hangat
      ctx.fillStyle = '#fff9eb';
      ctx.strokeStyle = '#5c2b12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 1, 10, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8682c';
      ctx.beginPath();
      ctx.ellipse(0, 1, 10, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b84214';
      ctx.beginPath();
      ctx.arc(-4, -1, 2.8, 0, Math.PI * 2);
      ctx.arc(3, -1, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (menuIdx === 1) {
      // Gelas es segar
      ctx.fillStyle = '#29c4b8';
      ctx.strokeStyle = '#0e474a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-7, -8);
      ctx.lineTo(7, -8);
      ctx.lineTo(5, 9);
      ctx.lineTo(-5, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d9fffc';
      ctx.fillRect(-4, -5, 4, 4);
      ctx.fillRect(1, -2, 3.5, 3.5);
      ctx.strokeStyle = '#ff6552';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2, -12);
      ctx.lineTo(4, 3);
      ctx.stroke();
    } else {
      // Sajian spesial / tumpeng / piring raja
      ctx.fillStyle = '#fff8e3';
      ctx.strokeStyle = '#5c2078';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 5, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5b82e';
      ctx.beginPath();
      ctx.moveTo(-8, 4);
      ctx.lineTo(0, -10);
      ctx.lineTo(8, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c945b0';
      ctx.beginPath();
      ctx.arc(-6, 4, 2.5, 0, Math.PI * 2);
      ctx.arc(6, 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTopBar(time) {
    const sk = currentSkin();
    const pal = sk.palette;
    ctx.save();
    ctx.fillStyle = '#26140a';
    ctx.fillRect(0, 0, W, 58);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(0, 56, W, 2);

    // Kiri: Kas & Laba bar (font >= 15px logis => >= 11px CSS di HP 375px)
    ctx.fillStyle = '#ffd452';
    ctx.font = '700 18px Lexend, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Rp ' + Supis.formatNumber(round.cash), 10, 17);

    // Progress bar Laba
    const bx = 10, by = 32, bw = 160, bh = 19;
    rr(bx, by, bw, bh, 8);
    ctx.fillStyle = '#472816';
    ctx.fill();
    const pct = clamp(round.laba / Math.max(1, round.target * 1.55), 0, 1);
    if (pct > 0) {
      rr(bx + 1, by + 1, Math.max(8, (bw - 2) * pct), bh - 2, 7);
      ctx.fillStyle = round.laba >= round.target ? '#38d97c' : '#ffb02e';
      ctx.fill();
    }
    // Penanda bintang 1 (100%) dan 2 (125%)
    for (const mark of [1 / 1.55, 1.25 / 1.55]) {
      const mx = bx + bw * mark;
      ctx.strokeStyle = 'rgba(255, 245, 214, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx, by);
      ctx.lineTo(mx, by + bh);
      ctx.stroke();
    }
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(28, 14, 6, 0.9)';
    const labaTxt = round.laba + '/' + round.target;
    ctx.strokeText(labaTxt, bx + bw / 2, by + bh / 2 + 0.5);
    ctx.fillStyle = '#fff9e6';
    ctx.fillText(labaTxt, bx + bw / 2, by + bh / 2 + 0.5);

    // Tengah: Kondisi Pasar Harian & Fever
    const mx = 178, mw = 196;
    rr(mx, 5, mw, 46, 9);
    ctx.fillStyle = round.feverTimer > 0 ? '#b8251e' : '#3a2011';
    ctx.fill();
    ctx.strokeStyle = round.feverTimer > 0 ? '#ffe45e' : round.market.badge;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    if (round.feverTimer > 0) {
      const pulse = Supis.reducedMotion ? 1 : 0.94 + 0.06 * Math.sin(time * 12);
      ctx.fillStyle = '#ffe97a';
      ctx.font = '700 ' + Math.round(15 * pulse) + 'px Bungee, sans-serif';
      ctx.fillText('JAM LARIS 2x!', mx + mw / 2, 19);
      ctx.fillStyle = '#fff4d1';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.fillText('Sisa ' + Math.ceil(round.feverTimer) + 'd · Tip 2x', mx + mw / 2, 39);
    } else {
      ctx.fillStyle = '#ffe29c';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.fillText(round.market.label, mx + mw / 2, 19);
      ctx.fillStyle = '#f2dec2';
      ctx.font = '600 15px Lexend, sans-serif';
      ctx.fillText(round.market.hint, mx + mw / 2, 39);
    }

    // Kanan: Waktu & Reputasi
    ctx.textAlign = 'right';
    const secs = Math.ceil(round.timeLeft);
    ctx.fillStyle = secs <= 10 ? '#ff6e63' : '#fff8e6';
    ctx.font = '700 18px Lexend, sans-serif';
    ctx.fillText(secs + 'd', W - 10, 18);

    const rep = Math.round(round.reputation);
    ctx.fillStyle = rep >= 75 ? '#75f5a6' : rep >= 40 ? '#ffd452' : '#ff6b6b';
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.fillText('★' + rep + '%', W - 10, 40);

    ctx.restore();
  }

  function drawWarungStage(time) {
    const sk = currentSkin();
    const pal = sk.palette;
    const reduced = Boolean(Supis.reducedMotion);
    const ch = round.levelDef.chapter;

    // 1. Langit & Latar Babak yang makin megah dari Babak 1 ke Babak 5
    const sky = ctx.createLinearGradient(0, 58, 0, 185);
    if (round.market.id === 'hujan') {
      sky.addColorStop(0, '#49637d');
      sky.addColorStop(1, '#7b94ab');
    } else if (ch === 5 && sk.id === 'dasar') {
      sky.addColorStop(0, '#4f205c');
      sky.addColorStop(1, '#e89b48');
    } else if (ch === 4 && sk.id === 'dasar') {
      sky.addColorStop(0, '#2a457a');
      sky.addColorStop(1, '#f0a66e');
    } else {
      sky.addColorStop(0, pal.skyTop);
      sky.addColorStop(1, pal.skyBot);
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 58, W, 145);

    // Siluet & lampu latar khas tiap babak
    ctx.save();
    const darkSky = sk.id === 'perak' || sk.id === 'mahkota' || ch >= 4;
    ctx.fillStyle = darkSky ? 'rgba(18, 14, 38, 0.36)' : 'rgba(110, 68, 28, 0.18)';
    if (ch === 1) {
      // Gerobak: pepohonan rindang & tiang lampu pinggir jalan
      for (const tx of [34, 118, 368, 446]) {
        ctx.beginPath();
        ctx.arc(tx, 108, 28, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 224, 140, 0.45)';
      for (const lx of [16, 464]) {
        ctx.beginPath();
        ctx.arc(lx, 76, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ch === 2) {
      // Kedai Ruko: deretan ruko & jendela menyala hangat
      for (let i = 0; i < 6; i++) {
        const rx = 8 + i * 80;
        const ry = 76 + (i % 2) * 10;
        ctx.fillRect(rx, ry, 70, 82);
        ctx.fillStyle = 'rgba(255, 228, 140, 0.45)';
        ctx.fillRect(rx + 12, ry + 14, 14, 16);
        ctx.fillRect(rx + 42, ry + 14, 14, 16);
        ctx.fillStyle = darkSky ? 'rgba(18, 14, 38, 0.36)' : 'rgba(110, 68, 28, 0.18)';
      }
    } else if (ch === 3) {
      // Restoran Nusantara: atap joglo bertingkat & lampion taman
      for (const jx of [62, 240, 418]) {
        ctx.beginPath();
        ctx.moveTo(jx - 62, 122);
        ctx.lineTo(jx, 70);
        ctx.lineTo(jx + 62, 122);
        ctx.closePath();
        ctx.fill();
      }
      for (const lx of [46, 152, 328, 434]) {
        ctx.fillStyle = 'rgba(255, 198, 72, 0.55)';
        ctx.beginPath();
        ctx.arc(lx, 74, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ch === 4) {
      // Waralaba Kota Besar: gedung pencakar langit dengan jendela lampu malam
      const heights = [66, 88, 56, 94, 72, 82, 62];
      for (let i = 0; i < heights.length; i++) {
        const gx = 10 + i * 68;
        const gy = 148 - heights[i];
        ctx.fillStyle = 'rgba(18, 24, 52, 0.48)';
        ctx.fillRect(gx, gy, 54, heights[i] + 20);
        ctx.fillStyle = 'rgba(255, 232, 138, 0.52)';
        for (let r = 0; r < 3; r++) {
          ctx.fillRect(gx + 10, gy + 10 + r * 14, 10, 7);
          ctx.fillRect(gx + 32, gy + 10 + r * 14, 10, 7);
        }
      }
    } else {
      // Kerajaan Kuliner: kubah emas megah & pancaran cahaya bintang
      for (const dx of [66, 240, 414]) {
        ctx.fillStyle = 'rgba(54, 18, 48, 0.45)';
        ctx.beginPath();
        ctx.arc(dx, 108, 40, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(dx - 40, 108, 80, 50);
        ctx.fillStyle = '#ffd859';
        ctx.beginPath();
        ctx.moveTo(dx - 5, 68);
        ctx.lineTo(dx, 56);
        ctx.lineTo(dx + 5, 68);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Lantai area pelanggan sesuai babak (Karpet merah-emas di Babak 5, ubin terang di Babak 4!)
    const floorG = ctx.createLinearGradient(0, 246, 0, 396);
    floorG.addColorStop(0, pal.floorA);
    floorG.addColorStop(1, pal.floorB);
    ctx.fillStyle = floorG;
    ctx.fillRect(0, 246, W, 150);

    if (ch === 5) {
      // Karpet merah kerajaan bergaris emas
      ctx.fillStyle = 'rgba(156, 22, 42, 0.22)';
      ctx.fillRect(14, 250, W - 28, 140);
      ctx.strokeStyle = 'rgba(232, 178, 48, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 254, W - 36, 132);
    } else {
      ctx.strokeStyle = ch >= 4 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(70, 40, 15, 0.12)';
      ctx.lineWidth = 1.5;
      for (let y = 276; y < 394; y += 34) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
    }

    // 2. Bangunan Warung & Dinding Dalam (makin megah tiap babak + upgrade)
    const wx = 18, wy = 78, ww = W - 36, awningH = 30, counterY = 216;
    const wallG = ctx.createLinearGradient(0, wy + awningH, 0, counterY);
    wallG.addColorStop(0, pal.wallTop);
    wallG.addColorStop(1, pal.wallBot);
    ctx.fillStyle = wallG;
    ctx.fillRect(wx + 8, wy + awningH - 2, ww - 16, counterY - (wy + awningH - 2));

    // Dekorasi interior khas babak & upgrade Warung (jendela/rak menu/lampu/pilar)
    ctx.save();
    if (ch === 1) {
      // Roda gerobak di kedua sisi + rak bumbu hangat
      for (const rx of [wx + 12, wx + ww - 12]) {
        ctx.fillStyle = '#5c2d12';
        ctx.beginPath();
        ctx.arc(rx, counterY + 34, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d99a4e';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(120, 68, 28, 0.22)';
      ctx.fillRect(wx + 24, wy + awningH + 44, ww - 48, 6);
    } else if (ch === 2) {
      // Jendela ruko bercahaya kiri-kanan + rak piring
      for (const jx of [wx + 26, wx + ww - 84]) {
        rr(jx, wy + awningH + 18, 58, 42, 5);
        ctx.fillStyle = 'rgba(255, 236, 178, 0.45)';
        ctx.fill();
        ctx.strokeStyle = pal.pillar;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else if (ch === 3) {
      // Pilar kayu jati & pot palem Nusantara di sudut
      for (const px of [wx + 18, wx + ww - 34]) {
        ctx.fillStyle = '#6e3616';
        ctx.fillRect(px, wy + awningH, 16, counterY - (wy + awningH));
        ctx.fillStyle = '#e0a832';
        ctx.fillRect(px - 2, wy + awningH + 8, 20, 5);
        ctx.fillRect(px - 2, counterY - 10, 20, 5);
      }
    } else if (ch === 4) {
      // Papan menu layar terang modern & lampu sorot atas
      for (const bx of [wx + 28, wx + ww - 106]) {
        rr(bx, wy + awningH + 14, 78, 34, 6);
        ctx.fillStyle = '#1e2c4a';
        ctx.fill();
        ctx.strokeStyle = '#38e8ff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#ffd86b';
        ctx.fillRect(bx + 10, wy + awningH + 24, 34, 4);
        ctx.fillStyle = '#9ef5ff';
        ctx.fillRect(bx + 10, wy + awningH + 34, 52, 4);
      }
    } else {
      // Babak 5: Lengkungan emas istana & tirai beludru
      ctx.strokeStyle = '#e6b235';
      ctx.lineWidth = 2.6;
      for (const ax of [wx + 66, wx + ww - 66]) {
        ctx.beginPath();
        ctx.arc(ax, wy + awningH + 46, 30, Math.PI, 0);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(168, 24, 52, 0.24)';
      ctx.fillRect(wx + 16, wy + awningH, 26, counterY - (wy + awningH));
      ctx.fillRect(wx + ww - 42, wy + awningH, 26, counterY - (wy + awningH));
    }

    // Bonus tanaman / lampion tambahan saat Warung di-upgrade (kitchenLv >= 1)
    if (round.kitchenLv >= 1) {
      for (const px of [wx + 34, wx + ww - 34]) {
        ctx.fillStyle = '#b8532a';
        ctx.fillRect(px - 8, counterY - 18, 16, 14);
        ctx.fillStyle = '#2da859';
        ctx.beginPath();
        ctx.arc(px, counterY - 22, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 3. Pegawai (Pelayan) bergerak di belakang etalase
    const staffCount = Math.max(1, round.staffLv);
    for (let i = 0; i < staffCount; i++) {
      const sx = wx + 48 + round.staffPos[i] * (ww - 96);
      const bob = reduced ? 0 : Math.sin(time * 5 + i * 1.7) * 2;
      const sy = counterY - 30 + bob;
      const isBossChar = i === 0 && round.staffLv === 0;
      const shirt = isBossChar ? '#d95d2b' : ['#27a85d', '#2e86de', '#9b59b6', '#e67e22'][i % 4];

      // Badan
      ctx.fillStyle = shirt;
      ctx.strokeStyle = '#2b160a';
      ctx.lineWidth = 1.6;
      rr(sx - 12, sy, 24, 24, 7);
      ctx.fill();
      ctx.stroke();

      // Kepala
      ctx.fillStyle = '#ffd7b0';
      ctx.beginPath();
      ctx.arc(sx, sy - 8, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Topi/mahkota koki sesuai babak
      ctx.fillStyle = ch === 5 && isBossChar ? '#ffd43b' : isBossChar ? '#ffb02e' : '#fffdf5';
      ctx.beginPath();
      ctx.arc(sx, sy - 12, 9.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mata
      ctx.fillStyle = '#2b160a';
      ctx.beginPath();
      ctx.arc(sx - 3.2, sy - 7, 1.4, 0, Math.PI * 2);
      ctx.arc(sx + 3.2, sy - 7, 1.4, 0, Math.PI * 2);
      ctx.fill();

      if (round.staffFlash[i] > 0) {
        ctx.fillStyle = 'rgba(255, 232, 110, ' + (round.staffFlash[i] * 1.8).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(sx, sy - 20, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Dekorasi Skin (Tenda, Neon, Gapura Bali, Pilar Marmer + Kristal)
    sk.drawFacadeDecor(
      ctx,
      { x: wx, y: wy, w: ww, h: 170, awningH, counterY },
      time,
      { reducedMotion: reduced }
    );

    // Papan Nama Warung (font 15px bold agar tegas di HP 375px!)
    const signW = 240, signH = 30;
    const signX = W / 2 - signW / 2;
    const signY = wy + awningH + 8;
    rr(signX, signY, signW, signH, 8);
    ctx.fillStyle = round.feverTimer > 0 ? '#9c1a16' : pal.signBg;
    ctx.fill();
    ctx.strokeStyle = round.feverTimer > 0 ? '#ffe45e' : pal.signBorder;
    ctx.lineWidth = round.kitchenLv >= 2 || round.feverTimer > 0 ? 2.6 : 1.8;
    ctx.stroke();

    ctx.fillStyle = round.feverTimer > 0 ? '#fff29c' : pal.signText;
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const starsStr = round.kitchenLv > 0 ? ' ' + '★'.repeat(round.kitchenLv) : '';
    ctx.fillText(round.chapter.short.toUpperCase() + starsStr, W / 2, signY + signH / 2 + 0.5);

    // 5. Meja Etalase & Nampan Stok Hidup (3 Menu) + Uap Hangat
    ctx.fillStyle = pal.counterTop;
    ctx.fillRect(wx - 4, counterY, ww + 8, 10);
    ctx.fillStyle = pal.counterFront;
    ctx.fillRect(wx, counterY + 10, ww, 28);
    ctx.strokeStyle = pal.counterEdge;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(wx - 4, counterY, ww + 8, 38);

    // 3 nampan menu di atas meja etalase
    for (let i = 0; i < 3; i++) {
      const m = round.menus[i];
      const tx = W / 2 + (i - 1) * 124;
      const ty = counterY - 2;
      rr(tx - 46, ty - 17, 92, 22, 6);
      ctx.fillStyle = m.unlocked ? 'rgba(255, 250, 238, 0.95)' : 'rgba(60, 42, 30, 0.65)';
      ctx.fill();
      ctx.strokeStyle = m.unlocked ? m.color : '#6e5847';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      if (m.unlocked) {
        drawDishIcon(tx - 24, ty - 6, i, 0.78);
        const st = round.stock[i];
        ctx.fillStyle = st === 0 ? '#c92a2a' : st <= 2 ? '#b86200' : '#26140a';
        ctx.font = '700 15px Lexend, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('x' + st, tx - 6, ty - 5.5);

        // Uap hangat lembut naik dari menu tersedia
        if (st > 0 && !reduced && i !== 1) {
          const sp = (time * 0.9 + i * 0.4) % 1;
          ctx.strokeStyle = 'rgba(255, 252, 240, ' + ((1 - sp) * 0.45).toFixed(2) + ')';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(tx - 24, ty - 18 - sp * 14);
          ctx.quadraticCurveTo(tx - 20, ty - 24 - sp * 14, tx - 25, ty - 30 - sp * 14);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = '#e8d7c0';
        ctx.font = '700 15px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Kunci', tx, ty - 5.5);
      }
    }

    // Meteran Kombo Jam Laris di bibir bawah etalase (lebih tinggi & font 15px!)
    const fx = wx + 12, fy = counterY + 14, fw = ww - 24, fh = 20;
    rr(fx, fy, fw, fh, 7);
    ctx.fillStyle = round.feverTimer > 0 ? '#a81c16' : 'rgba(20, 10, 4, 0.62)';
    ctx.fill();
    if (round.feverTimer <= 0) {
      const fp = clamp(round.feverCharge / FEVER_COMBO, 0, 1);
      if (fp > 0) {
        rr(fx + 1, fy + 1, Math.max(8, (fw - 2) * fp), fh - 2, 6);
        ctx.fillStyle = '#ffbe38';
        ctx.fill();
      }
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = 'rgba(20, 10, 4, 0.85)';
      const barTxt = 'LARIS ' + round.feverCharge + '/' + FEVER_COMBO + ' · ' + PRICE_MODES[round.priceMode].label.toUpperCase();
      ctx.strokeText(barTxt, W / 2, fy + fh / 2 + 0.5);
      ctx.fillStyle = '#fff9e6';
      ctx.fillText(barTxt, W / 2, fy + fh / 2 + 0.5);
    } else {
      ctx.fillStyle = '#ffe97a';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ JAM LARIS 2x! PELANGGAN RAMAI! ★', W / 2, fy + fh / 2 + 0.5);
    }

    // 6. Efek Cuaca (Hujan Deras / Bendera Festival)
    if (round.market.id === 'hujan' && !reduced) {
      ctx.strokeStyle = 'rgba(215, 240, 255, 0.45)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 18; i++) {
        const rx = ((i * 53 + time * 140) % (W + 40)) - 20;
        const ry = 60 + ((i * 37 + time * 260) % 160);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + 13);
        ctx.stroke();
      }
    } else if (round.market.id === 'festival' || round.levelDef.boss) {
      const fCols = ['#ff595e', '#ffca3a', '#38d6c4', '#a855f7'];
      for (let i = 0; i < 12; i++) {
        const bx = 22 + i * 38;
        const by = 64 + Math.sin(i * 0.6) * 4;
        ctx.fillStyle = fCols[i % fCols.length];
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + 18, by);
        ctx.lineTo(bx + 9, by + 13);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawCrowdBackdrop(time) {
    // Barisan pengunjung latar / pejalan kaki yang membuat warung terasa hidup & makin ramai!
    const reduced = Boolean(Supis.reducedMotion);
    const ch = round.levelDef.chapter;
    const busyBoost = (round.feverTimer > 0 ? 4 : 0) + (round.priceMode === 'murah' ? 2 : 0) + (round.market.id === 'festival' ? 2 : 0);
    const crowdCount = Math.min(8, 2 + Math.floor(ch * 0.8) + busyBoost);
    const shirts = ['#4d88c4', '#3aa86b', '#d97836', '#a852b8', '#c94c5b', '#d49d2a'];
    ctx.save();
    ctx.globalAlpha = 0.42;
    for (let i = 0; i < crowdCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const spd = reduced ? 0 : 18 + (i % 3) * 8 + (round.feverTimer > 0 ? 12 : 0);
      const rawX = (i * 89 + (dir > 0 ? time * spd : -time * spd)) % (W + 40);
      const px = rawX < -20 ? rawX + W + 40 : rawX - 20;
      const bob = reduced ? 0 : Math.abs(Math.sin(time * 5 + i * 1.4)) * 2.5;
      const py = 266 + (i % 2) * 8 - bob;
      ctx.fillStyle = shirts[i % shirts.length];
      rr(px - 8, py, 16, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#f5c799';
      ctx.beginPath();
      ctx.arc(px, py - 6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b2416';
      ctx.beginPath();
      ctx.arc(px, py - 8, 6.8, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCustomers(time) {
    drawCrowdBackdrop(time);
    const bestSlot = round.bestReadySlot();
    const reduced = Boolean(Supis.reducedMotion);
    const ch = round.levelDef.chapter;

    for (let i = 0; i < SLOTS; i++) {
      const r = SLOT_RECTS[i];
      const cust = round.slots[i];

      // Meja / kursi tunggu yang tampil lebih mewah sesuai babak
      rr(r.x + 4, r.y + 88, r.w - 8, 44, 10);
      ctx.fillStyle = cust
        ? 'rgba(56, 28, 12, 0.16)'
        : ch >= 4 ? 'rgba(255, 245, 224, 0.28)' : 'rgba(92, 52, 24, 0.12)';
      ctx.fill();

      if (!cust) {
        // Ikon meja saji rapi di kursi kosong
        ctx.fillStyle = ch === 5 ? '#b82545' : ch >= 3 ? '#8c5223' : '#a87648';
        rr(r.x + 22, r.y + 98, r.w - 44, 10, 4);
        ctx.fill();
        ctx.fillStyle = ch === 5 ? '#ffd452' : '#6e3f1c';
        ctx.fillRect(r.x + r.w / 2 - 4, r.y + 108, 8, 12);
        ctx.fillStyle = 'rgba(72, 38, 14, 0.65)';
        ctx.font = '700 15px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Meja ' + (i + 1), r.x + r.w / 2, r.y + 124);
        continue;
      }

      const cType = CUSTOMER_TYPES[cust.type];
      const m = round.menus[cust.menu];
      const ready = round.stock[cust.menu] >= cust.qty;
      const patRatio = clamp(cust.patience / cust.maxPatience, 0, 1);
      const cx = r.x + r.w / 2;
      const slideY = (1 - cust.enter) * 24;
      const bob = reduced ? 0 : Math.sin(time * (patRatio < 0.3 ? 11 : 4) + cust.id) * 2.2;
      const cy = r.y + 92 + slideY + bob;

      // Sorotan siap dilayani (atau prioritas)
      if (ready && i === bestSlot) {
        const glow = reduced ? 0.85 : 0.6 + 0.4 * Math.sin(time * 7);
        rr(r.x + 1, r.y + 2, r.w - 2, r.h - 4, 12);
        ctx.strokeStyle = 'rgba(46, 204, 113, ' + glow.toFixed(2) + ')';
        ctx.lineWidth = 3.2;
        ctx.stroke();
      } else if (!ready) {
        rr(r.x + 1, r.y + 2, r.w - 2, r.h - 4, 12);
        ctx.strokeStyle = 'rgba(220, 56, 46, 0.78)';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      // Karakter pelanggan (jika Rombongan, gambar 2 sosok bersebelahan!)
      const offsets = cust.type === 'rombongan' ? [-14, 14] : [0];
      for (let k = 0; k < offsets.length; k++) {
        const px = cx + offsets[k];
        // Badan
        ctx.fillStyle = cType.color;
        ctx.strokeStyle = '#26140a';
        ctx.lineWidth = 1.8;
        rr(px - 14, cy + 4, 28, 30, 9);
        ctx.fill();
        ctx.stroke();

        // Kepala
        ctx.fillStyle = ['#ffdbb5', '#f5c799', '#e8b07d', '#ffe2c2'][(cust.variant + k) % 4];
        ctx.beginPath();
        ctx.arc(px, cy - 6, 12.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Atribut khas tipe pelanggan
        if (cust.type === 'vip') {
          ctx.fillStyle = '#ffd43b';
          ctx.beginPath();
          ctx.moveTo(px - 9, cy - 16);
          ctx.lineTo(px - 6, cy - 24);
          ctx.lineTo(px, cy - 19);
          ctx.lineTo(px + 6, cy - 24);
          ctx.lineTo(px + 9, cy - 16);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (cust.type === 'kritikus') {
          ctx.fillStyle = '#6f2285';
          ctx.beginPath();
          ctx.ellipse(px, cy - 16, 13, 5.5, -0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = cType.hat;
          ctx.beginPath();
          ctx.arc(px, cy - 10, 12, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
        }

        // Ekspresi wajah sesuai kesabaran
        ctx.fillStyle = '#26140a';
        ctx.beginPath();
        ctx.arc(px - 4, cy - 6, 1.7, 0, Math.PI * 2);
        ctx.arc(px + 4, cy - 6, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#26140a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (patRatio >= 0.4) {
          ctx.arc(px, cy - 3, 3.8, 0.15, Math.PI - 0.15);
        } else {
          ctx.arc(px, cy + 1, 3.8, Math.PI + 0.2, -0.2);
        }
        ctx.stroke();
      }

      // Label tipe pelanggan di kaki (font 15px bold!)
      rr(cx - 46, r.y + 114, 92, 22, 7);
      ctx.fillStyle = cType.hat;
      ctx.fill();
      ctx.fillStyle = '#fff9e6';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cType.label, cx, r.y + 125.5);

      // Gelembung pesanan di atas kepala (font 15px bold!)
      const bx = r.x + 3, by = r.y + 4, bw = r.w - 6, bh = 58;
      rr(bx, by, bw, bh, 10);
      ctx.fillStyle = ready ? '#fffdf5' : '#ffe8e6';
      ctx.fill();
      ctx.strokeStyle = ready ? m.color : '#d93829';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      drawDishIcon(bx + 19, by + 22, cust.menu, 0.9);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#2b160a';
      ctx.font = '700 15px Lexend, sans-serif';
      const shortMenu = m.name.split(' ')[0];
      ctx.fillText(shortMenu.length > 7 ? shortMenu.slice(0, 6) + '.' : shortMenu, bx + 34, by + 16);

      ctx.fillStyle = ready ? '#147a3e' : '#c92a2a';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.fillText(ready ? (cust.qty > 1 ? 'x2 OK' : 'SIAP!') : 'HABIS', bx + 34, by + 35);

      // Bar kesabaran tebal di dasar gelembung
      const pbx = bx + 7, pby = by + 46, pbw = bw - 14, pbh = 7;
      rr(pbx, pby, pbw, pbh, 3.5);
      ctx.fillStyle = '#dfd3c3';
      ctx.fill();
      rr(pbx, pby, Math.max(4, pbw * patRatio), pbh, 3.5);
      ctx.fillStyle = patRatio > 0.5 ? '#2ecc71' : patRatio > 0.25 ? '#f5b02e' : '#e74c3c';
      ctx.fill();
    }
  }

  function drawControlPanel(time) {
    // Latar panel kontrol kayu tua elegan
    ctx.fillStyle = '#2c170c';
    ctx.fillRect(0, 394, W, H - 394);
    ctx.fillStyle = '#ffb02e';
    ctx.fillRect(0, 394, W, 2.5);

    ctx.textBaseline = 'middle';

    // --- BARIS 1: HARGA + SAJI KILAT + 1x/2x (font >= 15px!) ---
    for (let i = 0; i < BTN_PRICE.length; i++) {
      const b = BTN_PRICE[i];
      const pm = PRICE_MODES[b.id];
      const active = round.priceMode === b.id;

      rr(b.x, b.y + 3, b.w, b.h - 2, 10);
      ctx.fillStyle = '#170b05';
      ctx.fill();

      rr(b.x, b.y, b.w, b.h - 3, 10);
      ctx.fillStyle = active ? pm.color : '#472817';
      ctx.fill();
      ctx.strokeStyle = active ? '#fff4cc' : '#85583a';
      ctx.lineWidth = active ? 2.4 : 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#ffffff' : '#f2dfc8';
      ctx.font = '700 16px Lexend, sans-serif';
      ctx.fillText(pm.label, b.x + b.w / 2, b.y + 20);

      ctx.fillStyle = active ? '#fff8d6' : '#d6ba9a';
      ctx.font = '600 15px Lexend, sans-serif';
      ctx.fillText(pm.tag, b.x + b.w / 2, b.y + 42);
    }

    // Tombol SAJI KILAT
    const readySlot = round.bestReadySlot();
    const hasReady = readySlot !== -1;
    const pulseServe = hasReady && !Supis.reducedMotion ? 0.5 + 0.5 * Math.sin(time * 8) : 0;
    rr(BTN_SERVE.x, BTN_SERVE.y + 3, BTN_SERVE.w, BTN_SERVE.h - 2, 10);
    ctx.fillStyle = '#0e361d';
    ctx.fill();
    rr(BTN_SERVE.x, BTN_SERVE.y, BTN_SERVE.w, BTN_SERVE.h - 3, 10);
    ctx.fillStyle = hasReady ? (pulseServe > 0.5 ? '#2ecc71' : '#24b560') : '#4a372a';
    ctx.fill();
    ctx.strokeStyle = hasReady ? '#d9ffe8' : '#785a45';
    ctx.lineWidth = hasReady ? 2.4 : 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = hasReady ? '#092412' : '#c9b3a1';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.fillText('SAJI', BTN_SERVE.x + BTN_SERVE.w / 2, BTN_SERVE.y + 20);
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.fillText(hasReady ? 'Spasi' : 'Tunggu', BTN_SERVE.x + BTN_SERVE.w / 2, BTN_SERVE.y + 42);

    // Tombol 1x / 2x
    const fast = round.speedMult > 1;
    rr(BTN_SPEED.x, BTN_SPEED.y + 3, BTN_SPEED.w, BTN_SPEED.h - 2, 10);
    ctx.fillStyle = '#170b05';
    ctx.fill();
    rr(BTN_SPEED.x, BTN_SPEED.y, BTN_SPEED.w, BTN_SPEED.h - 3, 10);
    ctx.fillStyle = fast ? '#ffb02e' : '#472817';
    ctx.fill();
    ctx.strokeStyle = fast ? '#fff7d6' : '#85583a';
    ctx.lineWidth = fast ? 2.2 : 1.5;
    ctx.stroke();
    ctx.fillStyle = fast ? '#2b1400' : '#f2dfc8';
    ctx.font = '700 18px Lexend, sans-serif';
    ctx.fillText(fast ? '2x' : '1x', BTN_SPEED.x + BTN_SPEED.w / 2, BTN_SPEED.y + 22);
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.fillText('F', BTN_SPEED.x + BTN_SPEED.w / 2, BTN_SPEED.y + 44);

    // --- BARIS 2: STOK 3 MENU (font >= 15px!) ---
    const cap = round.maxStock();
    for (let i = 0; i < 3; i++) {
      const b = BTN_STOCK[i];
      const m = round.menus[i];
      const q = round.stockQuote(i);
      const st = round.stock[i];
      const low = m.unlocked && st <= 1;
      const alertFlash = flashStock[i] > 0;

      rr(b.x, b.y + 3, b.w, b.h - 2, 10);
      ctx.fillStyle = '#170b05';
      ctx.fill();

      rr(b.x, b.y, b.w, b.h - 3, 10);
      ctx.fillStyle = !m.unlocked ? '#362116' : alertFlash ? '#a82920' : q.canBuy ? '#52301c' : '#3d2416';
      ctx.fill();
      ctx.strokeStyle = !m.unlocked ? '#5e4332' : low || alertFlash ? '#ff6b57' : m.color;
      ctx.lineWidth = low || alertFlash ? 2.6 : 1.8;
      ctx.stroke();

      if (!m.unlocked) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#c4ab95';
        ctx.font = '700 15px Lexend, sans-serif';
        ctx.fillText(i === 1 ? 'Buka Hari 2' : 'Buka Hari 5', b.x + b.w / 2, b.y + 32);
        continue;
      }

      drawDishIcon(b.x + 20, b.y + 31, i, 0.88);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#fff6e0';
      ctx.font = '700 15px Lexend, sans-serif';
      const firstWord = m.name.split(' ')[0];
      const label = firstWord.length > 8 ? firstWord.slice(0, 7) + '.' : firstWord;
      ctx.fillText(label + ' ' + st + '/' + cap, b.x + 36, b.y + 21);

      ctx.fillStyle = q.full ? '#9be8b8' : q.canBuy ? '#7bffa8' : '#d4aa90';
      ctx.font = '700 15px Lexend, sans-serif';
      const sub = q.full ? 'Stok Penuh' : '+' + q.qty + ' Rp' + q.cost;
      ctx.fillText(sub, b.x + 36, b.y + 45);
    }

    // --- BARIS 3: PELAYAN, WARUNG, PROMO (2 baris padat, font >= 15px!) ---
    const staffCost = round.staffCost();
    const kitchenCost = round.kitchenCost();
    const promoCost = round.promoCost();

    const upInfo = [
      {
        title: 'Pelayan Lv' + round.staffLv,
        sub: round.staffLv >= MAX_STAFF ? 'MAKS' : 'Auto Rp' + staffCost,
        can: round.staffLv < MAX_STAFF && round.cash >= staffCost,
        max: round.staffLv >= MAX_STAFF,
        accent: '#2ecc71',
      },
      {
        title: 'Warung Lv' + round.kitchenLv,
        sub: round.kitchenLv >= MAX_KITCHEN ? 'MAKS' : 'Stok+ Rp' + kitchenCost,
        can: round.kitchenLv < MAX_KITCHEN && round.cash >= kitchenCost,
        max: round.kitchenLv >= MAX_KITCHEN,
        accent: '#ffb02e',
      },
      {
        title: round.feverTimer > 0 ? 'LARIS 2x!' : 'Promo 2x',
        sub:
          round.feverTimer > 0
            ? 'Sisa ' + Math.ceil(round.feverTimer) + 'd'
            : round.promoCooldown > 0
              ? 'Siap ' + Math.ceil(round.promoCooldown) + 'd'
              : 'Ramai Rp' + promoCost,
        can: round.feverTimer <= 0 && round.promoCooldown <= 0 && round.cash >= promoCost,
        max: false,
        accent: '#ff5e4d',
      },
    ];

    for (let i = 0; i < 3; i++) {
      const b = BTN_UPGRADE[i];
      const u = upInfo[i];

      rr(b.x, b.y + 3, b.w, b.h - 2, 10);
      ctx.fillStyle = '#170b05';
      ctx.fill();

      rr(b.x, b.y, b.w, b.h - 3, 10);
      ctx.fillStyle = u.max ? '#364d36' : u.can ? '#54321c' : '#3a2215';
      ctx.fill();
      ctx.strokeStyle = u.can ? u.accent : '#6e4e39';
      ctx.lineWidth = u.can ? 2.4 : 1.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = u.can || u.max ? '#fff8e6' : '#c9b3a0';
      ctx.font = '700 16px Lexend, sans-serif';
      ctx.fillText(u.title, b.x + b.w / 2, b.y + 21);

      ctx.fillStyle = u.max ? '#8cf5b4' : u.can ? '#ffd86b' : '#c9a087';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.fillText(u.sub, b.x + b.w / 2, b.y + 45);
    }

    // --- BARIS 4: PAPAN INFO TAKTIS SINGKAT (font 15px!) ---
    rr(10, 618, W - 20, 52, 9);
    ctx.fillStyle = '#1f1008';
    ctx.fill();
    ctx.strokeStyle = '#633c22';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe5a3';
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.fillText(
      'Hari ' + round.level + ' · ' + round.chapter.short + ' · Kombo ' + round.combo + 'x',
      W / 2,
      635
    );
    ctx.fillStyle = '#e0c5a6';
    ctx.font = '600 15px Lexend, sans-serif';
    ctx.fillText('Spasi Saji · 1-3 Stok · QWE Harga', W / 2, 656);
  }

  function render(time) {
    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    if (round) {
      drawWarungStage(time);
      drawCustomers(time);
      drawControlPanel(time);
      drawTopBar(time);

      // Koin emas melesat ke kasir
      for (let i = 0; i < coins.length; i++) {
        const c = coins[i];
        if (c.t < 0) continue;
        const p = clamp(c.t / c.dur, 0, 1);
        const ep = 1 - Math.pow(1 - p, 2);
        const cx = c.sx + (c.tx - c.sx) * ep;
        const cy = c.sy + (c.ty - c.sy) * ep - Math.sin(p * Math.PI) * 52;
        ctx.fillStyle = '#ffd43b';
        ctx.strokeStyle = '#8a5200';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Partikel
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const a = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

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
        ctx.strokeStyle = 'rgba(26, 12, 4, 0.88)';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      // Spanduk notifikasi singkat di atas warung (font 15px bold!)
      if (bannerTimer > 0 && bannerText) {
        const a = clamp(bannerTimer * 1.8, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        rr(20, 62, W - 40, 32, 9);
        ctx.fillStyle = bannerColor;
        ctx.fill();
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 15px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bannerText, W / 2, 78.5);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function update(dt) {
    if (!round) return;
    round.update(dt);
    syncHud();

    if (shake > 0) shake = Math.max(0, shake - dt * 24);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
    for (let i = 0; i < 3; i++) {
      if (flashStock[i] > 0) flashStock[i] = Math.max(0, flashStock[i] - dt);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
      else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 220 * dt;
      }
    }
    for (let i = coins.length - 1; i >= 0; i--) {
      coins[i].t += dt;
      if (coins[i].t >= coins[i].dur) coins.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].life -= dt;
      floaters[i].y -= 32 * dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }
  }

  shell.loop(update, render);

  /* ---------- AI (shell.bot) ---------- */
  let brain = {};
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!round || round.done) return;
      if (brain.round !== round) {
        brain = {
          round,
          serveCd: 0.4,
          manageCd: 0.8,
        };
      }

      const skill = ai.skill; // easy: 0.35, medium: 0.65, hard: 0.92
      brain.serveCd -= dt;
      brain.manageCd -= dt;

      // 1. Layani pelanggan yang menunggu sesuai kecepatan reaksi tingkat AI
      if (brain.serveCd <= 0) {
        const slot = round.bestReadySlot();
        if (slot !== -1) {
          round.serveSlot(slot, false);
          syncHud();
          // Easy lambat bereaksi, medium wajar, hard sigap
          brain.serveCd = ai.level === 'easy' ? 1.5 + ai.rand() * 1.0 : ai.level === 'medium' ? 0.72 + ai.rand() * 0.42 : 0.14 + ai.rand() * 0.1;
        } else {
          brain.serveCd = 0.18;
        }
      }

      // 2. Keputusan bisnis: Stok, Harga, Pelayan, Upgrade Warung, Promo
      if (brain.manageCd <= 0) {
        brain.manageCd = ai.level === 'easy' ? 2.6 + ai.rand() * 1.2 : ai.level === 'medium' ? 1.05 + ai.rand() * 0.5 : 0.32 + ai.rand() * 0.16;

        // Cek stok mendesak (utamakan menu yang sedang dipesan pelanggan)
        const lowThresh = ai.level === 'easy' ? 0 : ai.level === 'medium' ? 2 : 3;
        let bought = false;
        for (let i = 0; i < SLOTS; i++) {
          const c = round.slots[i];
          if (c && round.stock[c.menu] < c.qty) {
            if (round.buyStock(c.menu)) { bought = true; break; }
          }
        }
        if (!bought && round.timeLeft > 8) {
          for (let m = 0; m < 3; m++) {
            if (round.menus[m].unlocked && round.stock[m] <= lowThresh) {
              if (round.buyStock(m)) { bought = true; break; }
            }
          }
        }

        // Atur strategi harga sesuai pasar & Fever
        if (ai.level !== 'easy' || ai.rand() < 0.2) {
          const mk = round.market.id;
          let desired = 'pas';
          if (ai.level === 'hard') {
            if (round.feverTimer > 0) desired = 'mahal';
            else if (mk === 'gajian' || mk === 'turis') desired = 'mahal';
            else if (mk === 'hemat') desired = 'murah';
            else desired = round.feverCharge < FEVER_COMBO - 2 ? 'murah' : 'mahal';
          } else {
            if (round.feverTimer > 0 && skill > 0.55) desired = 'mahal';
            else if (mk === 'gajian' || mk === 'turis') desired = skill > 0.5 ? 'mahal' : 'pas';
            else if (mk === 'hemat') desired = 'murah';
          }
          if (desired !== round.priceMode) round.setPrice(desired);
        }

        // Beli Upgrade Pelayan, Warung, atau Promo bila kas longgar
        const reserve = round.menus[0].unitCost * 3;
        if (round.timeLeft > 12 && round.cash > reserve) {
          if (ai.level === 'hard') {
            if (round.feverTimer <= 0 && round.promoCooldown <= 0 && round.cash >= round.promoCost() + reserve) round.triggerPromo();
            else if (round.kitchenLv < 2 && round.cash >= round.kitchenCost() + reserve) round.upgradeKitchen();
            else if (round.staffLv < 2 && round.cash >= round.staffCost() + reserve) round.upgradeStaff();
            else if (round.kitchenLv < MAX_KITCHEN && round.cash >= round.kitchenCost() + reserve) round.upgradeKitchen();
            else if (round.staffLv < MAX_STAFF && round.cash >= round.staffCost() + reserve) round.upgradeStaff();
          } else if (ai.level === 'medium') {
            if (round.staffLv < 1 && round.cash >= round.staffCost() + reserve) round.upgradeStaff();
            else if (round.kitchenLv < 1 && round.cash >= round.kitchenCost() + reserve) round.upgradeKitchen();
            else if (round.feverTimer <= 0 && round.promoCooldown <= 0 && round.cash >= round.promoCost() + reserve && ai.rand() < 0.45) round.triggerPromo();
          } else if (ai.rand() < 0.18 && round.staffLv < 1 && round.cash >= round.staffCost() + reserve) {
            round.upgradeStaff();
          }
        }
        syncHud();
      }
    });
  }

  shell.ready();
})();
