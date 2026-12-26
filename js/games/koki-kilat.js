/* Koki Kilat — Fast-Paced Nusantara Street-Food Cooking & Order Rush (50 Level / 5 Babak, 3 Kesulitan).
   Vanilla JS murni, IIFE, 'use strict', tanpa dependensi eksternal dan tanpa Path2D. */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;

  const Supis = window.Supis;
  const TAU = Math.PI * 2;
  const W = 480;
  const H = 680;

  const COOK_TIME = 2.2;
  const BELL_MAX = 4;
  const FREEZE_DURATION = 4.0;
  const MAX_ANGRY = 4;

  /* ---------- Suara Web Audio Kustom ---------- */
  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'koki-sizzle': [
        ['noise', 4600, 2200, 0.22, 0.24, 0],
        ['triangle', 320, 460, 0.08, 0.14, 0.02],
      ],
      'koki-ready': [
        ['sine', 1047, 1319, 0.09, 0.22, 0],
        ['triangle', 1568, 1568, 0.18, 0.2, 0.07],
      ],
      'koki-plate': [
        ['triangle', 620, 860, 0.06, 0.22, 0],
        ['noise', 3800, 1800, 0.035, 0.12, 0],
      ],
      'koki-serve': [
        ['square', 659, 659, 0.06, 0.11, 0],
        ['square', 880, 880, 0.07, 0.11, 0.06],
        ['triangle', 1319, 1568, 0.16, 0.22, 0.12],
      ],
      'koki-vip': [
        ['triangle', 784, 784, 0.08, 0.22, 0],
        ['triangle', 988, 988, 0.08, 0.22, 0.07],
        ['sine', 1175, 1175, 0.09, 0.2, 0.14],
        ['sine', 1568, 1568, 0.24, 0.24, 0.21],
      ],
      'koki-burn': [
        ['noise', 1400, 320, 0.28, 0.38, 0],
        ['sawtooth', 240, 110, 0.24, 0.18, 0.02],
      ],
      'koki-bell': [
        ['sine', 1760, 1760, 0.36, 0.28, 0],
        ['triangle', 2637, 2637, 0.28, 0.18, 0.02],
        ['sine', 2093, 2093, 0.34, 0.2, 0.12],
      ],
      'koki-angry': [
        ['sawtooth', 260, 140, 0.16, 0.2, 0],
        ['triangle', 180, 95, 0.24, 0.26, 0.12],
      ],
      'koki-fever': [
        ['triangle', 587, 880, 0.09, 0.24, 0],
        ['triangle', 880, 1175, 0.11, 0.24, 0.07],
        ['sine', 1175, 1760, 0.22, 0.24, 0.14],
        ['sine', 1760, 2349, 0.24, 0.18, 0.22],
      ],
    });
  }

  /* ---------- Pengaturan 3 Kesulitan ---------- */
  const DIFFS = {
    easy: {
      label: 'Santai',
      patienceMult: 1.3,
      burnTime: 14.0,
      targetMult: 0.85,
      spawnMult: 1.15,
      scoreMult: 1.0,
    },
    normal: {
      label: 'Normal',
      patienceMult: 1.0,
      burnTime: 7.5,
      targetMult: 1.0,
      spawnMult: 1.0,
      scoreMult: 1.0,
    },
    hard: {
      label: 'Jam Sibuk',
      patienceMult: 0.78,
      burnTime: 5.2,
      targetMult: 1.0,
      spawnMult: 0.82,
      scoreMult: 1.35,
    },
  };

  /* ---------- 50 Giliran Pasar Malam Unik (5 Babak, Boss di Lv 10, 20, 30, 40, 50) ---------- */
  const LEVELS = [
    // === BABAK 1: WARUNG SENJA (Lv 1–10) ===
    { name: 'Buka Lapak Senja', goal: 'Raih 650 poin dari pesanan Nasi, Sate, dan Es Teh hangat.', act: 1, duration: 65, target: 650, spawnEvery: 4.8, patience: 29, telur: false, sambal: false, maxComp: 2, vipChance: 0, criticChance: 0, festivalChance: 0, rushAt: null },
    { name: 'Aroma Arang Pertama', goal: 'Layani pelanggan malam perdana hingga menembus 850 poin.', act: 1, duration: 68, target: 850, spawnEvery: 4.3, patience: 27, telur: false, sambal: false, maxComp: 2, vipChance: 0, criticChance: 0, festivalChance: 0, rushAt: null },
    { name: 'Laris Manis Sate Ayam', goal: 'Jaga ritme panggangan sate dan kumpulkan 1.050 poin.', act: 1, duration: 70, target: 1050, spawnEvery: 3.9, patience: 25.5, telur: false, sambal: false, maxComp: 3, vipChance: 0, criticChance: 0, festivalChance: 0, rushAt: null },
    { name: 'Wajan Telur & Cobek Sambal', goal: 'Kenali Telur Dadar dan Sambal Pedas sambil meraih 1.200 poin.', act: 1, duration: 72, target: 1200, spawnEvery: 4.1, patience: 26.5, telur: true, sambal: true, maxComp: 3, vipChance: 0, criticChance: 0, festivalChance: 0, rushAt: null },
    { name: 'Pedas Mantap Kaki Lima', goal: 'Racik kombinasi Nasi, Telur, dan Sambal hingga 1.400 poin.', act: 1, duration: 72, target: 1400, spawnEvery: 3.8, patience: 25, telur: true, sambal: true, maxComp: 3, vipChance: 0, criticChance: 0, festivalChance: 0, rushAt: null },
    { name: 'Dua Wajan Berdesis', goal: 'Kuasai panggangan dan wajan sekaligus untuk mencapai 1.600 poin.', act: 1, duration: 75, target: 1600, spawnEvery: 3.55, patience: 24, telur: true, sambal: true, maxComp: 3, vipChance: 0, criticChance: 0, festivalChance: 0, rushAt: null },
    { name: 'Antrean Malam Minggu', goal: 'Tuntaskan pesanan tiga komponen beruntun sampai 1.850 poin.', act: 1, duration: 75, target: 1850, spawnEvery: 3.35, patience: 23.5, telur: true, sambal: true, maxComp: 3, vipChance: 0, criticChance: 0, festivalChance: 0, rushAt: null },
    { name: 'Tamu VIP Bermahkota', goal: 'Prioritaskan pelanggan VIP poin ganda dan raih 2.050 poin.', act: 1, duration: 75, target: 2050, spawnEvery: 3.35, patience: 23, telur: true, sambal: true, maxComp: 3, vipChance: 0.26, criticChance: 0, festivalChance: 0, rushAt: null },
    { name: 'Gelombang Jam Ramai', goal: 'Tahan gelombang Jam Ramai di tengah giliran dan tembus 2.250 poin.', act: 1, duration: 78, target: 2250, spawnEvery: 3.15, patience: 22.5, telur: true, sambal: true, maxComp: 3, vipChance: 0.25, criticChance: 0, festivalChance: 0, rushAt: 42 },
    { name: 'Simfoni Lonceng Kilat', goal: 'UJIAN BABAK 1: Manfaatkan Lonceng Kilat & Demam Dapur di puncak keramaian hingga 2.500 poin!', act: 1, boss: true, duration: 78, target: 2500, spawnEvery: 2.95, patience: 22, telur: true, sambal: true, maxComp: 4, vipChance: 0.32, criticChance: 0, festivalChance: 0, rushAt: 44 },

    // === BABAK 2: PASAR MALAM RAMAI (Lv 11–20) ===
    { name: 'Rombongan Bangsawan Malam', goal: 'Layani rombongan VIP yang tidak sabar dan kumpulkan 2.650 poin.', act: 2, duration: 80, target: 2650, spawnEvery: 2.85, patience: 22, telur: true, sambal: true, maxComp: 4, vipChance: 0.36, criticChance: 0, festivalChance: 0, rushAt: 46 },
    { name: 'Paket Komplit Nusantara', goal: 'Sajikan porsi komplit 4 komponen plus Es Teh hingga 2.850 poin.', act: 2, duration: 80, target: 2850, spawnEvery: 2.75, patience: 22, telur: true, sambal: true, maxComp: 5, vipChance: 0.32, criticChance: 0, festivalChance: 0, rushAt: 46 },
    { name: 'Tiga Kursi Tanpa Henti', goal: 'Pertahankan Demam Dapur di tiga kursi penuh terus-menerus hingga 3.050 poin.', act: 2, duration: 80, target: 3050, spawnEvery: 2.55, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.35, criticChance: 0, festivalChance: 0, rushAt: 48 },
    { name: 'Bara Arang Membara', goal: 'Nyalakan api Demam Dapur untuk memasak sate lebih cepat dan tembus 3.200 poin.', act: 2, duration: 80, target: 3200, spawnEvery: 2.5, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.36, criticChance: 0, festivalChance: 0, rushAt: 50 },
    { name: 'Lorong Lampion Kuliner', goal: 'Hadapi antrean panjang malam minggu dengan dua wajan penuh hingga 3.350 poin.', act: 2, duration: 82, target: 3350, spawnEvery: 2.45, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.38, criticChance: 0, festivalChance: 0, rushAt: 52 },
    { name: 'Lapak Sambal Legendaris', goal: 'Racik puluhan paket sambal pedas & telur dadar tanpa gosong sampai 3.500 poin.', act: 2, duration: 82, target: 3500, spawnEvery: 2.4, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.38, criticChance: 0, festivalChance: 0, rushAt: 52 },
    { name: 'Panggung Teh Tarik Malam', goal: 'Kombinasikan Es Teh instan dengan porsi komplit untuk mengejar 3.650 poin.', act: 2, duration: 82, target: 3650, spawnEvery: 2.35, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.4, criticChance: 0, festivalChance: 0, rushAt: 54 },
    { name: 'Malam Gema Gamelan', goal: 'Jaga irama saji beruntun melewati dua gelombang ramai hingga 3.800 poin.', act: 2, duration: 84, target: 3800, spawnEvery: 2.3, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.42, criticChance: 0, festivalChance: 0, rushAt: 56, rushAt2: 26 },
    { name: 'Alun-Alun Penuh Bintang', goal: 'Layani tamu VIP beruntun tanpa satu pun kabur demi menembus 3.950 poin.', act: 2, duration: 84, target: 3950, spawnEvery: 2.25, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.44, criticChance: 0, festivalChance: 0, rushAt: 56, rushAt2: 26 },
    { name: 'Pesta Pasar Rakyat', goal: 'UJIAN BABAK 2: Kuasai puncak keramaian pasar rakyat dengan dua gelombang sibuk (4.200 poin)!', act: 2, boss: true, duration: 85, target: 4200, spawnEvery: 2.2, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.48, criticChance: 0, festivalChance: 0, rushAt: 58, rushAt2: 28 },

    // === BABAK 3: KUNJUNGAN KRITIKUS KULINER (Lv 21–30) ===
    { name: 'Kedatangan Kritikus Kuliner', goal: 'Sambut Kritikus Kuliner berbarek yang memberi 2,5× poin untuk sajian cepat!', act: 3, duration: 80, target: 3800, spawnEvery: 2.55, patience: 22, telur: true, sambal: true, maxComp: 4, vipChance: 0.22, criticChance: 0.24, festivalChance: 0, rushAt: 48 },
    { name: 'Catatan Rasa Pedas', goal: 'Puaskan selera tajam para Kritikus Kuliner dengan paket komplit hingga 4.000 poin.', act: 3, duration: 80, target: 4000, spawnEvery: 2.5, patience: 21.8, telur: true, sambal: true, maxComp: 5, vipChance: 0.22, criticChance: 0.28, festivalChance: 0, rushAt: 48 },
    { name: 'Meja Ulasan Emas', goal: 'Gunakan Lonceng Kilat saat Kritikus Kuliner dan VIP hadir bersamaan (4.200 poin).', act: 3, duration: 82, target: 4200, spawnEvery: 2.45, patience: 21.8, telur: true, sambal: true, maxComp: 5, vipChance: 0.24, criticChance: 0.3, festivalChance: 0, rushAt: 50 },
    { name: 'Dapur Tanpa Celah', goal: 'Raih kombo Demam Dapur 2× dan ubah setiap ulasan kritikus jadi 4.400 poin.', act: 3, duration: 82, target: 4400, spawnEvery: 2.4, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.24, criticChance: 0.32, festivalChance: 0, rushAt: 52 },
    { name: 'Sate Bintang Lima', goal: 'Panggang dua tusuk sate serentak untuk mengejar target 4.600 poin di jam sibuk.', act: 3, duration: 82, target: 4600, spawnEvery: 2.35, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.25, criticChance: 0.34, festivalChance: 0, rushAt: 52, rushAt2: 24 },
    { name: 'Tantangan Sendok Perak', goal: 'Layani pesanan berlapis Kritikus tanpa salah piring hingga menembus 4.800 poin.', act: 3, duration: 84, target: 4800, spawnEvery: 2.3, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.25, criticChance: 0.36, festivalChance: 0, rushAt: 54, rushAt2: 26 },
    { name: 'Malam Penilaian Rasa', goal: 'Jaga kesabaran Kritikus Kuliner tetap hijau demi tips raksasa sampai 5.000 poin.', act: 3, duration: 84, target: 5000, spawnEvery: 2.25, patience: 21.2, telur: true, sambal: true, maxComp: 5, vipChance: 0.26, criticChance: 0.38, festivalChance: 0, rushAt: 54, rushAt2: 26 },
    { name: 'Gerobak Emas Kota', goal: 'Padukan dua piring rakit sekaligus agar tiga kursi mengalir mulus (5.200 poin).', act: 3, duration: 84, target: 5200, spawnEvery: 2.2, patience: 21.2, telur: true, sambal: true, maxComp: 5, vipChance: 0.26, criticChance: 0.4, festivalChance: 0, rushAt: 56, rushAt2: 26 },
    { name: 'Sorotan Kamera Kuliner', goal: 'Tampilkan kecepatan memasak terbaik di hadapan rombongan kritikus (5.400 poin).', act: 3, duration: 85, target: 5400, spawnEvery: 2.15, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.26, criticChance: 0.42, festivalChance: 0, rushAt: 56, rushAt2: 28 },
    { name: 'Ujian Kritikus Agung', goal: 'UJIAN BABAK 3: Buktikan kelas kokimu di hadapan Dewan Kritikus & VIP hingga 5.700 poin!', act: 3, boss: true, duration: 86, target: 5700, spawnEvery: 2.1, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.28, criticChance: 0.46, festivalChance: 0, rushAt: 58, rushAt2: 28 },

    // === BABAK 4: KARNAVAL RASA NUSANTARA (Lv 31–40) ===
    { name: 'Rombongan Festival Pertama', goal: 'Sambut Rombongan Festival yang memberi 2,2× poin & +2 isi Lonceng Kilat!', act: 4, duration: 82, target: 5200, spawnEvery: 2.4, patience: 22, telur: true, sambal: true, maxComp: 5, vipChance: 0.18, criticChance: 0.18, festivalChance: 0.28, rushAt: 52 },
    { name: 'Pawai Obor Pasar Malam', goal: 'Manfaatkan lonceng ekstra dari Rombongan Festival untuk menembus 5.450 poin.', act: 4, duration: 82, target: 5450, spawnEvery: 2.35, patience: 21.8, telur: true, sambal: true, maxComp: 5, vipChance: 0.18, criticChance: 0.2, festivalChance: 0.3, rushAt: 52, rushAt2: 24 },
    { name: 'Tenda Rempah Wangi', goal: 'Jaga Demam Dapur terus menyala sepanjang pawai kuliner hingga 5.700 poin.', act: 4, duration: 84, target: 5700, spawnEvery: 2.3, patience: 21.8, telur: true, sambal: true, maxComp: 5, vipChance: 0.2, criticChance: 0.22, festivalChance: 0.3, rushAt: 54, rushAt2: 26 },
    { name: 'Gendang Jam Sibuk', goal: 'Tahan dua gelombang padat penuh pesanan 5 komponen dan raih 5.950 poin.', act: 4, duration: 84, target: 5950, spawnEvery: 2.25, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.2, criticChance: 0.24, festivalChance: 0.32, rushAt: 54, rushAt2: 26 },
    { name: 'Pesta Sate Madura', goal: 'Putar panggangan tanpa henti untuk melayani tamu Festival & Kritikus (6.200 poin).', act: 4, duration: 84, target: 6200, spawnEvery: 2.2, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.2, criticChance: 0.25, festivalChance: 0.34, rushAt: 56, rushAt2: 26 },
    { name: 'Kembang Api Lapak Malam', goal: 'Picu Lonceng Kilat berulang kali sambil membekukan kesabaran sampai 6.450 poin.', act: 4, duration: 85, target: 6450, spawnEvery: 2.15, patience: 21.5, telur: true, sambal: true, maxComp: 5, vipChance: 0.22, criticChance: 0.26, festivalChance: 0.34, rushAt: 56, rushAt2: 28 },
    { name: 'Simpang Kuliner Raya', goal: 'Seimbangkan piring 1 dan 2 saat tiga tamu spesial memesan bersamaan (6.700 poin).', act: 4, duration: 85, target: 6700, spawnEvery: 2.12, patience: 21.2, telur: true, sambal: true, maxComp: 5, vipChance: 0.22, criticChance: 0.28, festivalChance: 0.34, rushAt: 58, rushAt2: 28 },
    { name: 'Bazar Seribu Lentera', goal: 'Ubah keramaian bazar menjadi hujan tips 2× Demam Dapur hingga 6.950 poin.', act: 4, duration: 86, target: 6950, spawnEvery: 2.08, patience: 21.2, telur: true, sambal: true, maxComp: 5, vipChance: 0.22, criticChance: 0.3, festivalChance: 0.35, rushAt: 58, rushAt2: 28 },
    { name: 'Panggung Koki Kilat', goal: 'Tuntaskan puluhan paket komplit Nusantara tanpa ada yang gosong (7.200 poin).', act: 4, duration: 86, target: 7200, spawnEvery: 2.05, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.24, criticChance: 0.3, festivalChance: 0.35, rushAt: 58, rushAt2: 30 },
    { name: 'Malam Karnaval Nusantara', goal: 'UJIAN BABAK 4: Pimpin dapur karnaval menghadapi VIP, Kritikus & Festival (7.600 poin)!', act: 4, boss: true, duration: 88, target: 7600, spawnEvery: 2.0, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.24, criticChance: 0.32, festivalChance: 0.36, rushAt: 60, rushAt2: 30 },

    // === BABAK 5: PUNCAK KULINER NUSANTARA (Lv 41–50) ===
    { name: 'Gerbang Istana Rasa', goal: 'Masuki Babak Akhir: layani parade tamu bangsawan & kritikus hingga 7.400 poin.', act: 5, duration: 86, target: 7400, spawnEvery: 2.08, patience: 21.2, telur: true, sambal: true, maxComp: 5, vipChance: 0.24, criticChance: 0.32, festivalChance: 0.32, rushAt: 58, rushAt2: 28 },
    { name: 'Wajan Api Naga', goal: 'Nyalakan kombo Demam Dapur beruntun agar dua wajan memasak secepat kilat (7.650 poin).', act: 5, duration: 86, target: 7650, spawnEvery: 2.04, patience: 21.2, telur: true, sambal: true, maxComp: 5, vipChance: 0.24, criticChance: 0.34, festivalChance: 0.32, rushAt: 58, rushAt2: 28 },
    { name: 'Jamuan Agung Keraton', goal: 'Sajikan paket komplit istimewa di hadapan Kritikus & VIP sampai 7.900 poin.', act: 5, duration: 86, target: 7900, spawnEvery: 2.0, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.25, criticChance: 0.35, festivalChance: 0.32, rushAt: 60, rushAt2: 30 },
    { name: 'Badai Pesanan Emas', goal: 'Kuasai ritme 1-tap piring & Es Teh menembus dua badai antrean hingga 8.150 poin.', act: 5, duration: 88, target: 8150, spawnEvery: 1.98, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.25, criticChance: 0.35, festivalChance: 0.34, rushAt: 60, rushAt2: 30 },
    { name: 'Lonceng Seribu Bintang', goal: 'Rangkai Lonceng Kilat dari Rombongan Festival untuk menjaga kesabaran beku (8.400 poin).', act: 5, duration: 88, target: 8400, spawnEvery: 1.95, patience: 21, telur: true, sambal: true, maxComp: 5, vipChance: 0.24, criticChance: 0.36, festivalChance: 0.36, rushAt: 60, rushAt2: 30 },
    { name: 'Dapur Maestro Malam', goal: 'Tunjukkan ketangkasan tingkat maestro tanpa kehilangan satu tamu pun (8.650 poin).', act: 5, duration: 88, target: 8650, spawnEvery: 1.92, patience: 20.8, telur: true, sambal: true, maxComp: 5, vipChance: 0.24, criticChance: 0.38, festivalChance: 0.34, rushAt: 62, rushAt2: 32 },
    { name: 'Festival Kuliner Nusantara', goal: 'Kuasai festival terakbar penuh VIP, Kritikus & Rombongan Festival (8.900 poin)!', act: 5, duration: 88, target: 8900, spawnEvery: 1.9, patience: 20.8, telur: true, sambal: true, maxComp: 5, vipChance: 0.25, criticChance: 0.38, festivalChance: 0.35, rushAt: 62, rushAt2: 32 },
    { name: 'Puncak Aroma Rempah', goal: 'Pertahankan Demam Dapur 2× sepanjang giliran puncak untuk meraih 9.200 poin.', act: 5, duration: 90, target: 9200, spawnEvery: 1.88, patience: 20.8, telur: true, sambal: true, maxComp: 5, vipChance: 0.25, criticChance: 0.4, festivalChance: 0.35, rushAt: 64, rushAt2: 32 },
    { name: 'Malam Grand Final Koki', goal: 'Ujian pra-mahkota: taklukkan parade tamu spesial beruntun sampai 9.500 poin!', act: 5, duration: 90, target: 9500, spawnEvery: 1.85, patience: 20.6, telur: true, sambal: true, maxComp: 5, vipChance: 0.25, criticChance: 0.4, festivalChance: 0.35, rushAt: 64, rushAt2: 32 },
    { name: 'Mahkota Koki Nusantara', goal: 'UJIAN BABAK 5 (FINAL): Raih gelar Koki Legendaris dengan 10.000 poin di puncak festival!', act: 5, boss: true, duration: 92, target: 10000, spawnEvery: 1.82, patience: 20.8, telur: true, sambal: true, maxComp: 5, vipChance: 0.26, criticChance: 0.42, festivalChance: 0.32, rushAt: 66, rushAt2: 34 },
  ];

  /* ---------- Hitbox Semua Elemen Interaktif (>= 56px) ---------- */
  const RECTS = {
    seats: [
      { x: 14, y: 68, w: 144, h: 186 },
      { x: 168, y: 68, w: 144, h: 186 },
      { x: 322, y: 68, w: 144, h: 186 },
    ],
    pans: [
      { x: 14, y: 274, w: 144, h: 78 },
      { x: 168, y: 274, w: 144, h: 78 },
    ],
    bell: { x: 322, y: 274, w: 144, h: 78 },
    plates: [
      { x: 14, y: 362, w: 128, h: 80 },
      { x: 150, y: 362, w: 128, h: 80 },
    ],
    serveBtn: { x: 286, y: 362, w: 102, h: 80 },
    trash: { x: 396, y: 362, w: 70, h: 80 },
    ing: {
      nasi:   { x: 14, y: 458, w: 144, h: 98 },
      sate:   { x: 168, y: 458, w: 144, h: 98 },
      telur:  { x: 322, y: 458, w: 144, h: 98 },
      sambal: { x: 14, y: 566, w: 220, h: 98 },
      tea:    { x: 246, y: 566, w: 220, h: 98 },
    },
  };

  /* ---------- Profil Karakter Pelanggan ---------- */
  const AVATARS = [
    { shirt: '#d9534f', skin: '#e8b48a', hair: '#231612', hat: 'peci', accent: '#f5c542' },
    { shirt: '#2e9e6d', skin: '#f0c29c', hair: '#2c1b14', hat: 'pita', accent: '#ff70a6' },
    { shirt: '#3a7bd5', skin: '#dca377', hair: '#1d1410', hat: 'kacamata', accent: '#6be0ff' },
    { shirt: '#e08e26', skin: '#f2c7a2', hair: '#2a1811', hat: 'topi', accent: '#fff2cc' },
    { shirt: '#8f4ec9', skin: '#e4ad82', hair: '#1e130e', hat: 'blangkon', accent: '#f5b942' },
  ];

  /* ---------- State Ronde ---------- */
  let levelIdx = 0;
  let levelCfg = LEVELS[0];
  let diffKey = 'normal';
  let diff = DIFFS.normal;

  let score = 0;
  let targetScore = 650;
  let timeLeft = 65;
  let elapsed = 0;
  let ended = false;
  let targetReachedAnnounced = false;

  let streak = 0;
  let angryCount = 0;
  let servedCount = 0;
  let bellCharge = 0;
  let freezeTimer = 0;
  let feverTimer = 0;
  let feverFlash = 0;
  let bellFlash = 0;
  let rushTimer = 0;
  let rushTriggered = false;
  let rushTriggered2 = false;
  let spawnTimer = 0;
  let customerSeq = 0;

  let seats = [null, null, null];
  let pans = [];
  let plates = [];
  let activePlate = 0;
  let teaTray = 0; // 0 atau 1 gelas siap di nampan
  let trashOpen = 0;
  let screenShake = 0;

  let flyingDishes = [];
  let particles = [];
  let floatTexts = [];
  let hitFlashes = {};
  let hoveredKey = null;

  /* ---------- Utilitas ---------- */
  function emptyPlate() {
    return { nasi: false, sate: false, telur: false, sambal: false, pulse: 0 };
  }

  function emptyPan() {
    return { item: null, state: 'empty', cookTimer: 0, burnTimer: 0, smokeAcc: 0, pulse: 0 };
  }

  function isPlateEmpty(p) {
    return !p.nasi && !p.sate && !p.telur && !p.sambal;
  }

  function plateMatchesSeat(p, seat) {
    if (!seat || !seat.hasFood || seat.foodDone) return false;
    return (
      p.nasi === seat.food.nasi &&
      p.sate === seat.food.sate &&
      p.telur === seat.food.telur &&
      p.sambal === seat.food.sambal
    );
  }

  function comboMultiplier() {
    if (streak >= 7) return 4;
    if (streak >= 4) return 3;
    if (streak >= 2) return 2;
    return 1;
  }

  function inRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function activeSkin() {
    return (Supis.skins && Supis.skins.data && Supis.skins.data('koki-kilat')) || null;
  }

  function playSound(cue) {
    if (Supis.sound && Supis.sound.play) Supis.sound.play(cue);
  }

  function addFloatText(x, y, text, color, size) {
    floatTexts.push({
      x,
      y,
      vy: -36,
      text,
      color: color || '#ffe28a',
      size: size || 15,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function spawnSparks(x, y, count, colors) {
    if (Supis.reducedMotion) count = Math.min(count, 4);
    const sk = activeSkin();
    const palette = colors || (sk && sk.sparkColors) || ['#ffe07d', '#ff9d42', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const a = flair() * TAU;
      const spd = 45 + flair() * 115;
      particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 24,
        size: 3 + flair() * 3.5,
        rot: flair() * TAU,
        vrot: (flair() - 0.5) * 6,
        color: palette[i % palette.length],
        life: 0.45 + flair() * 0.35,
        maxLife: 0.8,
        alpha: 1,
      });
    }
  }

  function spawnSmoke(x, y, dark) {
    particles.push({
      kind: 'smoke',
      x: x + (flair() - 0.5) * 26,
      y: y + (flair() - 0.5) * 8,
      vx: (flair() - 0.5) * 14,
      vy: -(24 + flair() * 24),
      size: 5 + flair() * 5,
      color: dark ? '#2a2220' : '#fff4e0',
      life: 0.65 + flair() * 0.35,
      maxLife: 1.0,
      alpha: dark ? 0.72 : 0.42,
    });
  }

  function flashButton(key) {
    hitFlashes[key] = 0.22;
  }

  function syncHud() {
    shell.setHud('level', (levelIdx + 1) + '/' + LEVELS.length);
    shell.setHud('score', Math.max(0, Math.round(score)));
    const sec = Math.max(0, Math.ceil(timeLeft));
    const m = Math.floor(sec / 60);
    const s = String(sec % 60).padStart(2, '0');
    shell.setHud('time', m + ':' + s);
  }

  /* ---------- Generator Pesanan Pelanggan ---------- */
  function buildOrder(lv, seq) {
    const food = { nasi: false, sate: false, telur: false, sambal: false };
    let tea = false;

    if (!lv.telur) {
      // Lv 1-3: Nasi, Sate, Es Teh
      const patterns = [
        { nasi: true, sate: true, tea: false },
        { nasi: true, sate: true, tea: true },
        { nasi: false, sate: true, tea: true },
        { nasi: true, sate: false, tea: true },
        { nasi: true, sate: true, tea: lv.maxComp >= 3 },
      ];
      const pick = patterns[(seq + Math.floor(Math.random() * patterns.length)) % patterns.length];
      food.nasi = pick.nasi;
      food.sate = pick.sate;
      tea = pick.tea;
    } else if (lv.maxComp >= 5) {
      // Lv 12-15: Paket komplit 4 komponen + Es Teh mendominasi
      const roll = Math.random();
      if (roll < 0.48 || seq % 3 === 1) {
        food.nasi = true;
        food.sate = true;
        food.telur = true;
        food.sambal = true;
        tea = Math.random() < 0.72;
      } else if (roll < 0.76) {
        food.nasi = true;
        food.sate = true;
        food.telur = Math.random() < 0.65;
        food.sambal = true;
        tea = true;
      } else {
        food.nasi = true;
        food.sate = Math.random() < 0.55;
        food.telur = true;
        food.sambal = Math.random() < 0.8;
        tea = Math.random() < 0.6;
      }
    } else if (lv.maxComp >= 4) {
      // Lv 10-11: 3-4 komponen
      const templates = [
        { nasi: true, sate: true, telur: true, sambal: false, tea: true },
        { nasi: true, sate: true, telur: false, sambal: true, tea: true },
        { nasi: true, sate: false, telur: true, sambal: true, tea: true },
        { nasi: true, sate: true, telur: true, sambal: true, tea: false },
        { nasi: false, sate: true, telur: true, sambal: true, tea: false },
      ];
      const t = templates[Math.floor(Math.random() * templates.length)];
      Object.assign(food, { nasi: t.nasi, sate: t.sate, telur: t.telur, sambal: t.sambal });
      tea = t.tea;
    } else {
      // Lv 4-9: 2-3 komponen dengan Telur & Sambal
      const templates = [
        { nasi: true, sate: false, telur: true, sambal: true, tea: false },
        { nasi: true, sate: true, telur: false, sambal: true, tea: false },
        { nasi: true, sate: false, telur: true, sambal: false, tea: true },
        { nasi: true, sate: true, telur: true, sambal: false, tea: false },
        { nasi: false, sate: true, telur: false, sambal: true, tea: true },
        { nasi: true, sate: true, telur: false, sambal: true, tea: true },
      ];
      const t = templates[(seq + Math.floor(Math.random() * templates.length)) % templates.length];
      Object.assign(food, { nasi: t.nasi, sate: t.sate, telur: t.telur, sambal: t.sambal });
      tea = t.tea;
    }

    const hasFood = food.nasi || food.sate || food.telur || food.sambal;
    if (!hasFood && !tea) {
      food.nasi = true;
      food.sate = true;
    }
    return { food, hasFood: food.nasi || food.sate || food.telur || food.sambal, tea };
  }

  function spawnCustomer(forcedSeat) {
    const emptyIndices = [];
    for (let i = 0; i < 3; i++) {
      if (!seats[i]) emptyIndices.push(i);
    }
    if (emptyIndices.length === 0) return false;

    const idx =
      forcedSeat !== undefined && !seats[forcedSeat]
        ? forcedSeat
        : emptyIndices[Math.floor(Math.random() * emptyIndices.length)];

    customerSeq++;
    const order = buildOrder(levelCfg, customerSeq);
    const rollRole = Math.random();
    let role = 'normal';
    const cCh = levelCfg.criticChance || 0;
    const fCh = levelCfg.festivalChance || 0;
    const vCh = levelCfg.vipChance || 0;
    if (cCh > 0 && rollRole < cCh) role = 'critic';
    else if (fCh > 0 && rollRole < cCh + fCh) role = 'festival';
    else if (vCh > 0 && rollRole < cCh + fCh + vCh) role = 'vip';
    const vip = role === 'vip';
    const specialMult = role === 'critic' ? 2.5 : role === 'festival' ? 2.2 : vip ? 2.0 : 1.0;

    // Rombongan Festival selalu memesan lengkap makanan + Es Teh
    if (role === 'festival') {
      order.tea = true;
      order.food.nasi = true;
      order.food.sate = true;
      order.hasFood = true;
    }

    const compCount =
      (order.food.nasi ? 1 : 0) +
      (order.food.sate ? 1 : 0) +
      (order.food.telur ? 1 : 0) +
      (order.food.sambal ? 1 : 0) +
      (order.tea ? 1 : 0);

    // Tambah sedikit kesabaran untuk pesanan banyak komponen agar adil & memuaskan
    const extraTime = Math.max(0, compCount - 2) * 2.4;
    const rolePatience = role === 'critic' ? 0.85 : role === 'festival' ? 1.12 : vip ? 0.8 : 1.0;
    const basePatience = (levelCfg.patience + extraTime) * diff.patienceMult * rolePatience;
    const avatar = AVATARS[(customerSeq + idx) % AVATARS.length];

    seats[idx] = {
      id: customerSeq,
      seatIdx: idx,
      vip,
      role,
      specialMult,
      avatar,
      food: order.food,
      hasFood: order.hasFood,
      tea: order.tea,
      foodDone: !order.hasFood,
      teaDone: !order.tea,
      patienceMax: basePatience,
      patience: basePatience,
      enterAnim: 1.0,
      happyAnim: 0,
      shakeAnim: 0,
      leaving: false,
    };

    if (role !== 'normal') {
      playSound('koki-vip');
      const r = RECTS.seats[idx];
      const tag = role === 'critic' ? 'KRITIKUS 2.5×!' : role === 'festival' ? 'FESTIVAL 2.2×!' : 'TAMU VIP 2×!';
      const col = role === 'critic' ? '#ff9cf5' : role === 'festival' ? '#7effb8' : '#ffd95e';
      addFloatText(r.x + r.w / 2, r.y + 34, tag, col, 14);
    }
    return true;
  }

  /* ---------- Penghitungan Poin & Penyelesaian Pesanan ---------- */
  function grantScore(rawPoints, x, y, labelColor, prefix) {
    const mult = comboMultiplier();
    const gained = Math.round(rawPoints * mult * diff.scoreMult);
    score += gained;
    addFloatText(x, y, (prefix || '+') + gained, labelColor || '#7bf5a2', 16);

    if (!targetReachedAnnounced && score >= targetScore) {
      targetReachedAnnounced = true;
      playSound('koki-vip');
      addFloatText(W / 2, 120, 'TARGET TERCAPAI! KEJAR 3★!', '#ffe066', 17);
      spawnSparks(W / 2, 120, 16, ['#ffe066', '#7bf5a2', '#ffffff']);
    }

    syncHud();
  }

  function completeCustomerIfDone(seatIdx) {
    const seat = seats[seatIdx];
    if (!seat || !seat.foodDone || !seat.teaDone) return;

    const r = RECTS.seats[seatIdx];
    const cx = r.x + r.w / 2;
    const cy = r.y + 112;

    streak++;
    servedCount++;

    // Picu Demam Dapur (Rush Fever) saat Kombo Saji >= 4!
    if (streak >= 4) {
      const wasFever = feverTimer > 0;
      feverTimer = Math.min(12.0, Math.max(feverTimer + 3.0, 10.0));
      if (!wasFever) {
        feverFlash = 1.0;
        playSound('koki-fever');
        addFloatText(W / 2, 165, 'DEMAM DAPUR! MASAK KILAT & TIPS 2×!', '#ffe45c', 16);
        spawnSparks(W / 2, 175, 22, ['#ffe45c', '#ff7b36', '#ffffff']);
        // Wajan yang sudah setengah matang langsung matang instan saat Demam Dapur menyala!
        for (let i = 0; i < pans.length; i++) {
          if (pans[i].state === 'cooking' && pans[i].cookTimer >= COOK_TIME * 0.45) {
            pans[i].state = 'ready';
            pans[i].cookTimer = COOK_TIME;
            pans[i].burnTimer = 0;
            pans[i].pulse = 0.35;
          }
        }
      }
    }

    const ratio = seat.patience / seat.patienceMax;
    const speedTip = ratio >= 0.6 ? 50 : ratio >= 0.3 ? 25 : 0;
    const compCount =
      (seat.food.nasi ? 1 : 0) +
      (seat.food.sate ? 1 : 0) +
      (seat.food.telur ? 1 : 0) +
      (seat.food.sambal ? 1 : 0) +
      (seat.tea ? 1 : 0);
    const fullBonus = compCount >= 4 ? 95 : compCount >= 2 ? 45 : 15;
    const roleMult = seat.specialMult || (seat.vip ? 2 : 1);
    const feverTipMult = feverTimer > 0 ? 2 : 1;

    const totalBonus = Math.round((speedTip + fullBonus) * roleMult * feverTipMult);
    if (totalBonus > 0) {
      grantScore(totalBonus, cx, cy - 22, feverTimer > 0 ? '#ffe85c' : (roleMult > 1 ? '#ffe066' : '#a8ffcb'), '+');
    }
    if (seat.role === 'festival') {
      chargeBell();
      chargeBell();
      addFloatText(cx, cy - 60, 'FESTIVAL +2 LONCENG!', '#7effb8', 13);
    }
    if (streak >= 2) {
      addFloatText(
        cx,
        cy - 42,
        feverTimer > 0 ? 'DEMAM ×' + comboMultiplier() + ' (TIPS 2×)!' : 'KOMBO ×' + comboMultiplier() + '!',
        feverTimer > 0 ? '#ffe85c' : '#ffd059',
        14
      );
    }

    spawnSparks(cx, cy, roleMult > 1 || feverTimer > 0 ? 22 : 14);
    seats[seatIdx] = null;

    // Jika pemain sudah menembus skor 3★ penuh dengan sempurna (0 kabur) dan cukup porsi, langsung menang gemilang
    const perfectThreshold = Math.ceil(targetScore * 1.65);
    if (score >= perfectThreshold && angryCount === 0 && servedCount >= 5) {
      finishRound(true);
      return;
    }

    // Jika semua kursi kosong, segera datangkan pelanggan berikutnya
    if (!seats[0] && !seats[1] && !seats[2]) {
      spawnTimer = Math.min(spawnTimer, 0.35);
    }
  }

  function chargeBell() {
    if (bellCharge < BELL_MAX) {
      bellCharge++;
      if (bellCharge === BELL_MAX) {
        const b = RECTS.bell;
        addFloatText(b.x + b.w / 2, b.y + 12, 'LONCENG SIAP!', '#ffe46b', 13);
      }
    }
  }

  function launchServeVisual(fromX, fromY, seatIdx, isTea) {
    const r = RECTS.seats[seatIdx];
    flyingDishes.push({
      fromX,
      fromY,
      toX: r.x + r.w / 2,
      toY: r.y + 122,
      t: 0,
      dur: 0.24,
      isTea: !!isTea,
    });
  }

  function servePlateToSeat(plateIdx, seatIdx) {
    const seat = seats[seatIdx];
    const plate = plates[plateIdx];
    if (!plateMatchesSeat(plate, seat)) return false;

    const pRect = RECTS.plates[plateIdx];
    launchServeVisual(pRect.x + pRect.w / 2, pRect.y + pRect.h / 2, seatIdx, false);

    // Hitung poin komponen piring
    let base = 0;
    if (plate.nasi) base += 50;
    if (plate.sate) base += 75;
    if (plate.telur) base += 70;
    if (plate.sambal) base += 45;
    base = Math.round(base * (seat.specialMult || (seat.vip ? 2 : 1)));

    plates[plateIdx] = emptyPlate();
    seat.foodDone = true;
    seat.happyAnim = 0.55;
    seat.patience = Math.min(seat.patienceMax, seat.patience + seat.patienceMax * 0.28);

    const r = RECTS.seats[seatIdx];
    grantScore(base, r.x + r.w / 2, r.y + 92, '#7bf5a2', '+');
    chargeBell();
    playSound(seat.role !== 'normal' ? 'koki-vip' : 'koki-serve');
    spawnSparks(r.x + r.w / 2, r.y + 118, 12);

    completeCustomerIfDone(seatIdx);
    return true;
  }

  function serveTeaToSeat(seatIdx, fromX, fromY) {
    const seat = seats[seatIdx];
    if (!seat || !seat.tea || seat.teaDone) return false;

    launchServeVisual(fromX, fromY, seatIdx, true);
    seat.teaDone = true;
    seat.happyAnim = 0.5;
    seat.patience = Math.min(seat.patienceMax, seat.patience + seat.patienceMax * 0.22);

    const base = Math.round(60 * (seat.specialMult || (seat.vip ? 2 : 1)));
    const r = RECTS.seats[seatIdx];
    grantScore(base, r.x + r.w / 2, r.y + 96, '#8ce8ff', '+');
    chargeBell();
    playSound(seat.role !== 'normal' ? 'koki-vip' : 'koki-serve');
    spawnSparks(r.x + r.w / 2, r.y + 115, 10, ['#8ce8ff', '#ffe28a', '#ffffff']);

    completeCustomerIfDone(seatIdx);
    return true;
  }

  /* ---------- Aksi Pemain (1-Tap Cerdas & Keyboard) ---------- */
  function actionAddPlateItem(item) {
    if (item === 'sambal' && !levelCfg.sambal) {
      const r = RECTS.ing.sambal;
      addFloatText(r.x + r.w / 2, r.y + 26, 'Buka di Level 4!', '#ffbe73', 13);
      playSound('error');
      return false;
    }

    flashButton('ing_' + item);
    let targetIdx = activePlate;
    if (plates[targetIdx][item]) {
      const other = 1 - targetIdx;
      if (!plates[other][item]) {
        targetIdx = other;
        activePlate = other;
      } else {
        const pRect = RECTS.plates[activePlate];
        addFloatText(pRect.x + pRect.w / 2, pRect.y + 16, 'Sudah ada di piring!', '#ffd37a', 12);
        playSound('error');
        return false;
      }
    }

    plates[targetIdx][item] = true;
    plates[targetIdx].pulse = 0.25;
    playSound('koki-plate');
    const pRect = RECTS.plates[targetIdx];
    spawnSparks(pRect.x + pRect.w / 2, pRect.y + pRect.h / 2, 6);
    return true;
  }

  function actionPutOnPan(item) {
    if (item === 'telur' && !levelCfg.telur) {
      const r = RECTS.ing.telur;
      addFloatText(r.x + r.w / 2, r.y + 26, 'Buka di Level 4!', '#ffbe73', 13);
      playSound('error');
      return false;
    }

    flashButton('ing_' + item);
    const idx = pans.findIndex((p) => p.state === 'empty');
    if (idx === -1) {
      addFloatText(162, 268, 'Kedua wajan penuh!', '#ff9b6a', 13);
      playSound('error');
      return false;
    }

    pans[idx] = {
      item,
      state: 'cooking',
      cookTimer: 0,
      burnTimer: 0,
      smokeAcc: 0,
      pulse: 0.25,
    };
    playSound('koki-sizzle');
    const r = RECTS.pans[idx];
    spawnSmoke(r.x + r.w / 2, r.y + 34, false);
    return true;
  }

  function actionTapPan(idx) {
    const pan = pans[idx];
    const r = RECTS.pans[idx];
    flashButton('pan_' + idx);

    if (pan.state === 'empty') return false;

    if (pan.state === 'burnt') {
      pans[idx] = emptyPan();
      trashOpen = 0.3;
      playSound('koki-plate');
      addFloatText(r.x + r.w / 2, r.y + 22, 'Gosong dibuang', '#d9b8a6', 12);
      spawnSmoke(r.x + r.w / 2, r.y + 32, true);
      return true;
    }

    if (pan.state === 'cooking') {
      addFloatText(r.x + r.w / 2, r.y + 22, 'Sedang dimasak...', '#ffd584', 12);
      return false;
    }

    // Matang → pindahkan ke piring aktif atau piring satunya yang belum ada item ini
    let targetIdx = activePlate;
    if (plates[targetIdx][pan.item]) {
      const other = 1 - targetIdx;
      if (!plates[other][pan.item]) {
        targetIdx = other;
        activePlate = other;
      } else {
        addFloatText(r.x + r.w / 2, r.y + 20, 'Semua piring sudah ada!', '#ffbe73', 12);
        playSound('error');
        return false;
      }
    }

    plates[targetIdx][pan.item] = true;
    plates[targetIdx].pulse = 0.28;
    pans[idx] = emptyPan();
    playSound('koki-plate');
    const pRect = RECTS.plates[targetIdx];
    spawnSparks(pRect.x + pRect.w / 2, pRect.y + pRect.h / 2, 8);
    return true;
  }

  function findBestSeatForTea() {
    let best = -1;
    let bestScore = Infinity;
    for (let i = 0; i < 3; i++) {
      const s = seats[i];
      if (s && s.tea && !s.teaDone) {
        const urgency = (s.patience / s.patienceMax) * (s.vip ? 0.85 : 1);
        if (urgency < bestScore) {
          bestScore = urgency;
          best = i;
        }
      }
    }
    return best;
  }

  function findBestSeatForPlate(plateIdx) {
    const p = plates[plateIdx];
    if (isPlateEmpty(p)) return -1;
    let best = -1;
    let bestUrgency = Infinity;
    for (let i = 0; i < 3; i++) {
      const s = seats[i];
      if (plateMatchesSeat(p, s)) {
        const urgency = (s.patience / s.patienceMax) * (s.vip ? 0.85 : 1);
        if (urgency < bestUrgency) {
          bestUrgency = urgency;
          best = i;
        }
      }
    }
    return best;
  }

  function actionTapTea() {
    flashButton('ing_tea');
    const tRect = RECTS.ing.tea;
    const seatIdx = findBestSeatForTea();
    if (seatIdx !== -1) {
      if (teaTray > 0) teaTray = 0;
      return serveTeaToSeat(seatIdx, tRect.x + tRect.w / 2, tRect.y + 30);
    }

    if (teaTray === 0) {
      teaTray = 1;
      playSound('koki-plate');
      addFloatText(tRect.x + tRect.w / 2, tRect.y + 18, 'Es Teh siap di nampan', '#9beeff', 12);
      return true;
    }
    addFloatText(tRect.x + tRect.w / 2, tRect.y + 18, 'Belum ada pesan Es Teh', '#ffd584', 12);
    return false;
  }

  function actionTapSeat(seatIdx) {
    const seat = seats[seatIdx];
    if (!seat) return false;
    flashButton('seat_' + seatIdx);

    if (plateMatchesSeat(plates[activePlate], seat)) {
      return servePlateToSeat(activePlate, seatIdx);
    }
    const other = 1 - activePlate;
    if (plateMatchesSeat(plates[other], seat)) {
      activePlate = other;
      return servePlateToSeat(other, seatIdx);
    }
    if (seat.tea && !seat.teaDone && teaTray > 0) {
      teaTray = 0;
      const tRect = RECTS.ing.tea;
      return serveTeaToSeat(seatIdx, tRect.x + tRect.w / 2, tRect.y + 30);
    }

    seat.shakeAnim = 0.3;
    const r = RECTS.seats[seatIdx];
    addFloatText(r.x + r.w / 2, r.y + 62, 'Pesanan belum cocok!', '#ff8c73', 12);
    playSound('error');
    return false;
  }

  function actionTapPlate(plateIdx) {
    flashButton('plate_' + plateIdx);
    if (activePlate !== plateIdx) {
      activePlate = plateIdx;
      plates[plateIdx].pulse = 0.2;
      playSound('click');
      return true;
    }
    // Jika sudah aktif dan cocok dengan salah satu pelanggan, 1-tap langsung sajikan!
    const match = findBestSeatForPlate(plateIdx);
    if (match !== -1) {
      return servePlateToSeat(plateIdx, match);
    }
    return false;
  }

  function actionSmartServe() {
    flashButton('serveBtn');
    const m1 = findBestSeatForPlate(activePlate);
    if (m1 !== -1) return servePlateToSeat(activePlate, m1);

    const other = 1 - activePlate;
    const m2 = findBestSeatForPlate(other);
    if (m2 !== -1) {
      activePlate = other;
      return servePlateToSeat(other, m2);
    }

    if (teaTray > 0) {
      const mTea = findBestSeatForTea();
      if (mTea !== -1) {
        teaTray = 0;
        const tRect = RECTS.ing.tea;
        return serveTeaToSeat(mTea, tRect.x + tRect.w / 2, tRect.y + 30);
      }
    }

    const r = RECTS.serveBtn;
    addFloatText(r.x + r.w / 2, r.y + 18, 'Belum ada yg cocok', '#ffbe73', 12);
    playSound('error');
    return false;
  }

  function actionTrash() {
    flashButton('trash');
    let cleared = false;
    if (!isPlateEmpty(plates[activePlate])) {
      plates[activePlate] = emptyPlate();
      cleared = true;
    } else if (!isPlateEmpty(plates[1 - activePlate])) {
      plates[1 - activePlate] = emptyPlate();
      cleared = true;
    }

    if (cleared) {
      trashOpen = 0.35;
      playSound('koki-plate');
      const r = RECTS.trash;
      addFloatText(r.x + r.w / 2, r.y + 16, 'Dibuang', '#d9c2b2', 12);
      spawnSmoke(r.x + r.w / 2, r.y + 24, true);
      return true;
    }
    return false;
  }

  function actionBell() {
    flashButton('bell');
    const b = RECTS.bell;
    if (bellCharge < BELL_MAX) {
      addFloatText(b.x + b.w / 2, b.y + 18, 'Isi ' + bellCharge + '/' + BELL_MAX + ' sajian', '#ffd584', 12);
      return false;
    }

    bellCharge = 0;
    freezeTimer = FREEZE_DURATION;
    bellFlash = 1.0;

    // Matangkan semua wajan yang sedang dimasak secara instan!
    for (let i = 0; i < pans.length; i++) {
      if (pans[i].state === 'cooking') {
        pans[i].state = 'ready';
        pans[i].cookTimer = COOK_TIME;
        pans[i].burnTimer = 0;
        pans[i].pulse = 0.35;
        const pr = RECTS.pans[i];
        spawnSparks(pr.x + pr.w / 2, pr.y + pr.h / 2, 12, ['#7bf5a2', '#ffe066', '#ffffff']);
      }
    }

    playSound('koki-bell');
    addFloatText(W / 2, 248, 'LONCENG KILAT! MATANG & BEKU 4d!', '#70f7ff', 16);
    spawnSparks(b.x + b.w / 2, b.y + b.h / 2, 18, ['#70f7ff', '#ffe066', '#ffffff']);
    return true;
  }

  /* ---------- Akhir Ronde ---------- */
  function finishRound(won, customReason) {
    if (ended) return;
    ended = true;
    const finalScore = Math.max(0, Math.round(score));
    syncHud();

    if (!won) {
      shell.finish({
        result: 'lose',
        score: finalScore,
        stars: 0,
        text:
          customReason ||
          (angryCount >= MAX_ANGRY
            ? '4 pelanggan pergi karena terlalu lama menunggu.'
            : 'Waktu giliran habis di ' + Supis.formatNumber(finalScore) + ' dari target ' + Supis.formatNumber(targetScore) + ' poin.'),
      });
      return;
    }

    let stars = 1;
    if (finalScore >= Math.round(targetScore * 1.25)) stars = 2;
    if (finalScore >= Math.round(targetScore * 1.55) && angryCount === 0) stars = 3;

    shell.finish({
      result: 'win',
      score: finalScore,
      stars,
      text:
        'Giliran ' +
        levelCfg.name +
        ' tuntas! ' +
        servedCount +
        ' pelanggan puas, ' +
        angryCount +
        ' kabur.',
    });
  }

  /* ---------- Reset & Start ---------- */
  function resetState(lvNumber, diffChoice) {
    levelIdx = Math.max(0, Math.min(LEVELS.length - 1, (lvNumber || 1) - 1));
    levelCfg = LEVELS[levelIdx];
    diffKey = DIFFS[diffChoice] ? diffChoice : 'normal';
    diff = DIFFS[diffKey];

    score = 0;
    targetScore = Math.round(levelCfg.target * diff.targetMult);
    timeLeft = levelCfg.duration;
    elapsed = 0;
    ended = false;
    targetReachedAnnounced = false;

    streak = 0;
    angryCount = 0;
    servedCount = 0;
    bellCharge = 0;
    freezeTimer = 0;
    feverTimer = 0;
    feverFlash = 0;
    bellFlash = 0;
    rushTimer = 0;
    rushTriggered = false;
    rushTriggered2 = false;
    spawnTimer = 1.6;
    customerSeq = 0;

    seats = [null, null, null];
    pans = [emptyPan(), emptyPan()];
    plates = [emptyPlate(), emptyPlate()];
    activePlate = 0;
    teaTray = 0;
    trashOpen = 0;
    screenShake = 0;

    flyingDishes = [];
    particles = [];
    floatTexts = [];
    hitFlashes = {};

    // Hadirkan pelanggan pertama langsung agar pemain langsung bisa beraksi!
    spawnCustomer(0);
    syncHud();
  }

  /* ---------- Update 60fps ---------- */
  function update(dt) {
    if (ended) return;

    elapsed += dt;
    timeLeft = Math.max(0, timeLeft - dt);

    if (freezeTimer > 0) freezeTimer = Math.max(0, freezeTimer - dt);
    if (feverTimer > 0) feverTimer = Math.max(0, feverTimer - dt);
    if (feverFlash > 0) feverFlash = Math.max(0, feverFlash - dt * 2.2);
    if (bellFlash > 0) bellFlash = Math.max(0, bellFlash - dt * 2.2);
    if (trashOpen > 0) trashOpen = Math.max(0, trashOpen - dt);
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 3.5);
    if (rushTimer > 0) rushTimer = Math.max(0, rushTimer - dt);

    // Bintang melayang saat Demam Dapur aktif
    if (feverTimer > 0 && !Supis.reducedMotion && flair() < dt * 7) {
      particles.push({
        kind: 'spark',
        x: 24 + flair() * (W - 48),
        y: 340 + flair() * 60,
        vx: (flair() - 0.5) * 32,
        vy: -(85 + flair() * 55),
        size: 3.5 + flair() * 3,
        rot: flair() * TAU,
        vrot: (flair() - 0.5) * 8,
        color: flair() < 0.5 ? '#ffe85c' : '#ff9a3c',
        life: 0.75,
        maxLife: 0.75,
        alpha: 1,
      });
    }

    for (const k in hitFlashes) {
      hitFlashes[k] -= dt;
      if (hitFlashes[k] <= 0) delete hitFlashes[k];
    }

    // Pemicu gelombang Jam Ramai (mulai Lv 9+)
    if (levelCfg.rushAt && !rushTriggered && timeLeft <= levelCfg.rushAt) {
      rushTriggered = true;
      rushTimer = 13;
      playSound('koki-vip');
      addFloatText(W / 2, 130, 'JAM RAMAI! ANTREAN PADAT!', '#ff9654', 17);
      spawnCustomer();
    }
    const rushAt2 = levelCfg.rushAt2 || (levelIdx >= 13 ? 24 : null);
    if (rushAt2 && !rushTriggered2 && timeLeft <= rushAt2) {
      rushTriggered2 = true;
      rushTimer = 12;
      playSound('koki-vip');
      addFloatText(W / 2, 130, 'GELOMBANG PUNCAK!', '#ff7648', 17);
      spawnCustomer();
    }

    // Spawn pelanggan ke kursi kosong
    const occupied = (seats[0] ? 1 : 0) + (seats[1] ? 1 : 0) + (seats[2] ? 1 : 0);
    if (occupied < 3) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnCustomer();
        const rushMult = rushTimer > 0 ? 0.6 : 1.0;
        spawnTimer = Math.max(1.1, levelCfg.spawnEvery * diff.spawnMult * rushMult);
      }
    }

    // Update kesabaran pelanggan
    for (let i = 0; i < 3; i++) {
      const s = seats[i];
      if (!s) continue;
      if (s.enterAnim > 0) s.enterAnim = Math.max(0, s.enterAnim - dt * 3.8);
      if (s.happyAnim > 0) s.happyAnim = Math.max(0, s.happyAnim - dt);
      if (s.shakeAnim > 0) s.shakeAnim = Math.max(0, s.shakeAnim - dt);

      if (freezeTimer <= 0) {
        s.patience -= dt;
      }

      if (s.patience <= 0) {
        const r = RECTS.seats[i];
        seats[i] = null;
        angryCount++;
        streak = 0;
        feverTimer = 0;
        screenShake = 0.25;
        playSound('koki-angry');
        addFloatText(r.x + r.w / 2, r.y + 92, 'KABUR MARAH!', '#ff5c5c', 15);
        spawnSmoke(r.x + r.w / 2, r.y + 120, true);

        if (angryCount >= MAX_ANGRY) {
          finishRound(false, '4 pelanggan pergi karena kehabisan kesabaran!');
          return;
        }
      }
    }

    // Update wajan / panggangan
    for (let i = 0; i < pans.length; i++) {
      const pan = pans[i];
      if (pan.pulse > 0) pan.pulse = Math.max(0, pan.pulse - dt);
      if (pan.state === 'empty') continue;

      const r = RECTS.pans[i];
      pan.smokeAcc += dt;

      if (pan.state === 'cooking') {
        const cookRate = feverTimer > 0 ? (streak >= 6 ? 2.4 : 1.85) : 1.0;
        pan.cookTimer += dt * cookRate;
        if (pan.smokeAcc >= 0.28) {
          pan.smokeAcc = 0;
          spawnSmoke(r.x + r.w / 2, r.y + 24, false);
        }
        if (pan.cookTimer >= COOK_TIME) {
          pan.state = 'ready';
          pan.cookTimer = COOK_TIME;
          pan.burnTimer = 0;
          pan.pulse = 0.35;
          playSound('koki-ready');
          spawnSparks(r.x + r.w / 2, r.y + 36, 8, ['#6bff9f', '#ffe27a', '#ffffff']);
        }
      } else if (pan.state === 'ready') {
        if (freezeTimer <= 0) {
          pan.burnTimer += dt * (feverTimer > 0 ? 0.5 : 1.0);
        }
        if (pan.smokeAcc >= 0.42) {
          pan.smokeAcc = 0;
          spawnSmoke(r.x + r.w / 2, r.y + 22, pan.burnTimer > diff.burnTime * 0.72);
        }
        if (pan.burnTimer >= diff.burnTime) {
          pan.state = 'burnt';
          pan.pulse = 0.3;
          playSound('koki-burn');
          addFloatText(r.x + r.w / 2, r.y + 18, 'GOSONG!', '#ff5c5c', 14);
          spawnSmoke(r.x + r.w / 2, r.y + 24, true);
          spawnSmoke(r.x + r.w / 2, r.y + 24, true);
        }
      } else if (pan.state === 'burnt') {
        if (pan.smokeAcc >= 0.32) {
          pan.smokeAcc = 0;
          spawnSmoke(r.x + r.w / 2, r.y + 22, true);
        }
      }
    }

    // Pulse piring
    for (let i = 0; i < plates.length; i++) {
      if (plates[i].pulse > 0) plates[i].pulse = Math.max(0, plates[i].pulse - dt);
    }

    // Animasi piring melesat
    for (let i = flyingDishes.length - 1; i >= 0; i--) {
      const f = flyingDishes[i];
      f.t += dt;
      if (f.t >= f.dur) flyingDishes.splice(i, 1);
    }

    // Partikel
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') {
        p.vy += 170 * dt;
        p.rot += p.vrot * dt;
        p.alpha = p.life / p.maxLife;
      } else {
        p.size += 8 * dt;
        p.alpha = (p.life / p.maxLife) * 0.55;
      }
    }

    // Teks mengambang
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
    }

    syncHud();

    // Cek waktu habis
    if (timeLeft <= 0) {
      if (score >= targetScore) {
        finishRound(true);
      } else {
        finishRound(false);
      }
    }
  }

  /* ---------- Helper Gambar Primitif (Tanpa Path2D) ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawFoodIcon(ctx, type, x, y, scale, opts) {
    const s = scale || 1;
    const o = opts || {};
    ctx.save();
    ctx.translate(x, y);

    if (type === 'nasi') {
      // Gundukan nasi putih hangat dengan butiran halus
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.arc(0, 2 * s, 12 * s, Math.PI, TAU);
      ctx.quadraticCurveTo(12 * s, 9 * s, 0, 9 * s);
      ctx.quadraticCurveTo(-12 * s, 9 * s, -12 * s, 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d7c5ab';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#e8dcc7';
      ctx.fillRect(-5 * s, -2 * s, 2.2 * s, 1.8 * s);
      ctx.fillRect(2 * s, -4 * s, 2.2 * s, 1.8 * s);
      ctx.fillRect(0, 1 * s, 2.2 * s, 1.8 * s);
    } else if (type === 'sate') {
      const burnt = !!o.burnt;
      const raw = !!o.raw;
      const meatA = burnt ? '#261f1e' : raw ? '#f0a695' : '#9c4319';
      const meatB = burnt ? '#1a1514' : raw ? '#d98472' : '#c45b25';
      for (let k = -1; k <= 1; k += 2) {
        const oy = k * 4.5 * s;
        ctx.strokeStyle = '#d9b171';
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(-14 * s, oy + 5 * s);
        ctx.lineTo(14 * s, oy - 5 * s);
        ctx.stroke();
        for (let i = -1; i <= 1; i++) {
          ctx.fillStyle = i % 2 === 0 ? meatA : meatB;
          ctx.beginPath();
          ctx.ellipse(i * 6.5 * s, oy - i * 2.2 * s, 4.3 * s, 2.9 * s, -0.35, 0, TAU);
          ctx.fill();
        }
      }
      if (!burnt && !raw) {
        // Kilau bumbu kacang/kecap
        ctx.strokeStyle = '#ffcf73';
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.moveTo(-7 * s, -3 * s);
        ctx.lineTo(6 * s, -6 * s);
        ctx.stroke();
      }
    } else if (type === 'telur') {
      const burnt = !!o.burnt;
      const raw = !!o.raw;
      if (raw) {
        ctx.fillStyle = '#f2cfa8';
        ctx.strokeStyle = '#c49668';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 9 * s, 11.5 * s, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-3 * s, -4 * s, 2.5 * s, 4 * s, -0.3, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = burnt ? '#2d2522' : '#fffdf9';
        ctx.strokeStyle = burnt ? '#161110' : '#e0c79c';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 1 * s, 13 * s, 9.5 * s, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = burnt ? '#4a351c' : '#ffad1f';
        ctx.beginPath();
        ctx.arc(0, 0.5 * s, 5.4 * s, 0, TAU);
        ctx.fill();
        if (!burnt) {
          ctx.fillStyle = '#fff5bf';
          ctx.beginPath();
          ctx.arc(-1.8 * s, -1.5 * s, 1.8 * s, 0, TAU);
          ctx.fill();
        }
      }
    } else if (type === 'sambal') {
      ctx.fillStyle = '#c9221a';
      ctx.beginPath();
      ctx.arc(0, 1 * s, 8.5 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ff4b36';
      ctx.beginPath();
      ctx.arc(-2 * s, -1 * s, 4.5 * s, 0, TAU);
      ctx.fill();
      // Biji cabai
      ctx.fillStyle = '#ffe680';
      ctx.fillRect(-3 * s, 1 * s, 1.8 * s, 1.8 * s);
      ctx.fillRect(2 * s, -2 * s, 1.8 * s, 1.8 * s);
      ctx.fillRect(1 * s, 3 * s, 1.8 * s, 1.8 * s);
    } else if (type === 'tea') {
      // Gelas Es Teh manis dengan es batu & sedotan
      ctx.strokeStyle = '#ff6b57';
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(4 * s, -14 * s);
      ctx.lineTo(1 * s, -4 * s);
      ctx.stroke();

      ctx.fillStyle = '#c46a18';
      ctx.strokeStyle = '#fff2d9';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-8 * s, -8 * s);
      ctx.lineTo(8 * s, -8 * s);
      ctx.lineTo(6.2 * s, 11 * s);
      ctx.lineTo(-6.2 * s, 11 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Es batu mengambang
      ctx.fillStyle = '#dff8ff';
      ctx.fillRect(-5 * s, -5 * s, 4.5 * s, 4.5 * s);
      ctx.fillRect(1 * s, -3 * s, 4 * s, 4 * s);
      // Irisan jeruk
      ctx.fillStyle = '#ffd54a';
      ctx.beginPath();
      ctx.arc(6 * s, -7 * s, 3.6 * s, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPlateContents(ctx, plate, cx, cy, scale) {
    const s = scale || 1;
    if (plate.nasi) drawFoodIcon(ctx, 'nasi', cx - 15 * s, cy - 2 * s, 0.9 * s);
    if (plate.sate) drawFoodIcon(ctx, 'sate', cx + 14 * s, cy - 3 * s, 0.85 * s);
    if (plate.telur) drawFoodIcon(ctx, 'telur', cx - 4 * s, cy + 7 * s, 0.78 * s);
    if (plate.sambal) drawFoodIcon(ctx, 'sambal', cx + 18 * s, cy + 9 * s, 0.72 * s);
  }

  /* ---------- Gambar Atap Warung, Lampu Bohlam & Status Bar ---------- */
  function drawTopCanopy(ctx, time, sk) {
    // Langit malam hangat di belakang pelanggan
    const bg = ctx.createLinearGradient(0, 0, 0, 266);
    bg.addColorStop(0, '#1a0c08');
    bg.addColorStop(0.55, '#2f1810');
    bg.addColorStop(1, '#3d2015');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, 266);

    // Kanopi garis merah-krem warung pasar malam
    const stripeW = 30;
    for (let x = 0; x < W; x += stripeW) {
      ctx.fillStyle = (x / stripeW) % 2 === 0 ? '#a82c1d' : '#f2d9b1';
      ctx.fillRect(x, 0, stripeW, 18);
      ctx.beginPath();
      ctx.arc(x + stripeW / 2, 18, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }

    // Kabel & 8 lampu bohlam kuning temaram
    ctx.strokeStyle = '#1b0d08';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(W / 2, 31, W, 18);
    ctx.stroke();

    const bulbs = (sk && sk.bulbColors) || ['#ffe28a', '#ffcf61', '#ffd978'];
    for (let i = 0; i < 8; i++) {
      const f = (i + 0.5) / 8;
      const bx = f * W;
      const sway = Math.sin(time * 2.1 + i * 0.9) * 1.6;
      const by = 18 + Math.sin(f * Math.PI) * 10;
      const col = bulbs[i % bulbs.length];

      const glow = ctx.createRadialGradient(bx + sway, by + 4, 1, bx + sway, by + 4, 22);
      glow.addColorStop(0, col + '99');
      glow.addColorStop(1, col + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx + sway, by + 4, 22, 0, TAU);
      ctx.fill();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx + sway, by + 4, 4.2, 0, TAU);
      ctx.fill();
    }

    // Bar Status Atas (Target Progress, Kombo, Batas Pelanggan Kabur)
    roundRect(ctx, 14, 30, W - 28, 30, 10);
    ctx.fillStyle = 'rgba(22, 10, 6, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(246, 179, 82, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Progress Target Skor (kiri)
    const barX = 24;
    const barY = 47;
    const barW = 196;
    const barH = 8;
    const maxRef = Math.max(1, Math.round(targetScore * 1.55));
    const fillRatio = Math.min(1, score / maxRef);
    const t1X = barX + (targetScore / maxRef) * barW;
    const t2X = barX + ((targetScore * 1.25) / maxRef) * barW;

    roundRect(ctx, barX, barY, barW, barH, 4);
    ctx.fillStyle = '#3d2216';
    ctx.fill();
    if (fillRatio > 0) {
      roundRect(ctx, barX, barY, Math.max(6, barW * fillRatio), barH, 4);
      ctx.fillStyle = score >= targetScore ? '#4ae88c' : '#ffba42';
      ctx.fill();
    }
    // Penanda bintang 1 & 2 pada bar
    ctx.fillStyle = '#fff5cc';
    ctx.fillRect(t1X - 1, barY - 2, 2, barH + 4);
    ctx.fillRect(t2X - 1, barY - 2, 2, barH + 4);

    ctx.fillStyle = '#ffe5b0';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Target: ' + Math.round(score) + ' / ' + targetScore, barX, 43);

    // Badge Kombo / Status Jam Ramai / Beku (tengah)
    const mult = comboMultiplier();
    const badgeX = 232;
    roundRect(ctx, badgeX, 34, 104, 22, 8);
    if (freezeTimer > 0) {
      ctx.fillStyle = '#185978';
      ctx.fill();
      ctx.strokeStyle = '#70f7ff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#e0fdff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BEKU ' + freezeTimer.toFixed(1) + 'd', badgeX + 52, 49);
    } else if (feverTimer > 0) {
      ctx.fillStyle = '#993908';
      ctx.fill();
      ctx.strokeStyle = '#ffe85c';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#fff9c4';
      ctx.font = 'bold 10.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DEMAM 2× ' + feverTimer.toFixed(0) + 'd', badgeX + 52, 49);
    } else if (rushTimer > 0) {
      ctx.fillStyle = '#8c2214';
      ctx.fill();
      ctx.strokeStyle = '#ff9852';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffe38a';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('JAM RAMAI!', badgeX + 52, 49);
    } else {
      ctx.fillStyle = mult >= 2 ? '#61340f' : '#2e1a12';
      ctx.fill();
      ctx.strokeStyle = mult >= 2 ? '#ffd254' : 'rgba(255,204,128,0.28)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = mult >= 2 ? '#ffe066' : '#d8bfa5';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KOMBO ×' + mult, badgeX + 52, 49);
    }

    // Indikator Batas Pelanggan Kabur (kanan, 4 ikon)
    ctx.fillStyle = '#e8cbb0';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Kabur', 382, 48);
    for (let i = 0; i < MAX_ANGRY; i++) {
      const ix = 394 + i * 18;
      const iy = 45;
      const lost = i < angryCount;
      ctx.beginPath();
      ctx.arc(ix, iy, 6.2, 0, TAU);
      ctx.fillStyle = lost ? '#e63c3c' : '#4a2b1d';
      ctx.fill();
      ctx.strokeStyle = lost ? '#ffb3b3' : '#9c7154';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (lost) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ix - 2.6, iy - 2.6);
        ctx.lineTo(ix + 2.6, iy + 2.6);
        ctx.moveTo(ix + 2.6, iy - 2.6);
        ctx.lineTo(ix - 2.6, iy + 2.6);
        ctx.stroke();
      }
    }
  }

  /* ---------- Gambar Pelanggan & Balon Pesanan ---------- */
  function drawCustomerAvatar(ctx, seat, cx, cy, time) {
    const av = seat.avatar;
    const ratio = seat.patience / seat.patienceMax;
    const bob = Math.sin(time * (ratio < 0.28 ? 14 : 3.2) + seat.id) * (ratio < 0.28 ? 2.4 : 1.5);
    const enterY = seat.enterAnim * 36;
    const shakeX = seat.shakeAnim > 0 ? Math.sin(seat.shakeAnim * 48) * 5 : 0;

    ctx.save();
    ctx.translate(cx + shakeX, cy + bob + enterY);

    // Aura beku saat Lonceng Kilat aktif
    if (freezeTimer > 0) {
      ctx.strokeStyle = 'rgba(112, 247, 255, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 4, 34, 0, TAU);
      ctx.stroke();
    }

    // Bahu & baju
    ctx.fillStyle = seat.vip ? '#7a1f3d' : av.shirt;
    ctx.beginPath();
    ctx.ellipse(0, 34, 30, 20, 0, Math.PI, TAU);
    ctx.fill();
    ctx.strokeStyle = seat.vip ? '#ffd452' : 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Kerah baju
    ctx.fillStyle = seat.vip ? '#ffe066' : av.accent;
    ctx.beginPath();
    ctx.moveTo(-10, 17);
    ctx.lineTo(0, 27);
    ctx.lineTo(10, 17);
    ctx.closePath();
    ctx.fill();

    // Kepala
    ctx.fillStyle = av.skin;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#6e452b';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Rambut
    ctx.fillStyle = av.hair;
    ctx.beginPath();
    ctx.arc(0, -4, 21.2, Math.PI * 1.05, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();

    // Topi / aksesoris Nusantara, Mahkota VIP, Baret Kritikus, atau Udeng Festival
    if (seat.role === 'critic') {
      ctx.fillStyle = '#2d1c3d';
      ctx.strokeStyle = '#f5a6ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(2, -18, 22, 9, -0.15, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd86b';
      ctx.beginPath();
      ctx.arc(0, -26, 3, 0, TAU);
      ctx.fill();
    } else if (seat.role === 'festival') {
      ctx.fillStyle = '#188a55';
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-19, -14);
      ctx.lineTo(0, -28);
      ctx.lineTo(19, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff5c5c';
      ctx.beginPath();
      ctx.arc(0, -18, 3.2, 0, TAU);
      ctx.fill();
    } else if (seat.vip) {
      ctx.fillStyle = '#ffd447';
      ctx.strokeStyle = '#995c0c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-14, -17);
      ctx.lineTo(-17, -30);
      ctx.lineTo(-7, -23);
      ctx.lineTo(0, -33);
      ctx.lineTo(7, -23);
      ctx.lineTo(17, -30);
      ctx.lineTo(14, -17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff385c';
      ctx.beginPath();
      ctx.arc(0, -22, 2.5, 0, TAU);
      ctx.fill();
    } else if (av.hat === 'peci') {
      roundRect(ctx, -15, -26, 30, 12, 4);
      ctx.fillStyle = '#1b1718';
      ctx.fill();
      ctx.strokeStyle = '#e5b84b';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (av.hat === 'pita') {
      ctx.fillStyle = av.accent;
      ctx.beginPath();
      ctx.arc(14, -15, 5.5, 0, TAU);
      ctx.arc(20, -11, 4.5, 0, TAU);
      ctx.fill();
    } else if (av.hat === 'blangkon') {
      ctx.fillStyle = '#854b20';
      ctx.beginPath();
      ctx.ellipse(0, -16, 19, 8, 0, Math.PI, TAU);
      ctx.fill();
      ctx.strokeStyle = '#f5c24b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (av.hat === 'topi') {
      ctx.fillStyle = '#3c6e91';
      ctx.beginPath();
      ctx.arc(0, -13, 18, Math.PI, TAU);
      ctx.fill();
      ctx.fillRect(-20, -15, 40, 4);
    }

    // Pipi merona saat marah atau senang
    if (ratio < 0.28 || seat.happyAnim > 0) {
      ctx.fillStyle = ratio < 0.28 ? 'rgba(255, 64, 64, 0.42)' : 'rgba(255, 130, 150, 0.45)';
      ctx.beginPath();
      ctx.arc(-11, 4, 4, 0, TAU);
      ctx.arc(11, 4, 4, 0, TAU);
      ctx.fill();
    }

    // Mata ekspresif
    ctx.strokeStyle = '#24140e';
    ctx.fillStyle = '#24140e';
    ctx.lineWidth = 2;
    if (seat.happyAnim > 0) {
      // Mata melengkung senang ^ ^
      ctx.beginPath();
      ctx.arc(-7, -1, 3.6, Math.PI, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(7, -1, 3.6, Math.PI, TAU);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-7, -2, 2.5, 0, TAU);
      ctx.arc(7, -2, 2.5, 0, TAU);
      ctx.fill();
      if (av.hat === 'kacamata' && !seat.vip) {
        ctx.strokeStyle = '#2a2220';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-12, -6, 10, 7);
        ctx.strokeRect(2, -6, 10, 7);
      }
      // Alis marah saat kesabaran < 28%
      if (ratio < 0.28) {
        ctx.strokeStyle = '#3b1510';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, -8);
        ctx.lineTo(-4, -5);
        ctx.moveTo(12, -8);
        ctx.lineTo(4, -5);
        ctx.stroke();
      }
    }

    // Mulut
    ctx.strokeStyle = '#471d12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (seat.happyAnim > 0 || ratio > 0.55) {
      ctx.arc(0, 5, 6.2, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (ratio > 0.28) {
      ctx.moveTo(-5, 8);
      ctx.lineTo(5, 8);
    } else {
      ctx.arc(0, 12, 5.8, Math.PI * 1.15, Math.PI * 1.85);
    }
    ctx.stroke();

    ctx.restore();
  }

  function drawCustomerSlot(ctx, idx, time) {
    const r = RECTS.seats[idx];
    const seat = seats[idx];
    const keys = ['A', 'S', 'D'];
    const cx = r.x + r.w / 2;

    // Cek apakah piring aktif (atau piring satunya) cocok dengan pelanggan ini
    const plateMatch =
      seat && (plateMatchesSeat(plates[activePlate], seat) || plateMatchesSeat(plates[1 - activePlate], seat));
    const teaMatch = seat && seat.tea && !seat.teaDone && teaTray > 0;
    const readyToServe = !!(plateMatch || teaMatch);

    // Latar kartu kursi pelanggan
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = seat ? 'rgba(54, 29, 18, 0.72)' : 'rgba(34, 18, 12, 0.45)';
    ctx.fill();
    ctx.lineWidth = readyToServe ? 2.6 : seat && seat.vip ? 2.2 : 1.2;
    ctx.strokeStyle = readyToServe
      ? '#52ff9c'
      : seat && seat.vip
      ? '#ffd452'
      : 'rgba(246, 179, 82, 0.24)';
    ctx.stroke();

    if (!seat) {
      // Kursi kosong
      ctx.fillStyle = 'rgba(232, 200, 170, 0.35)';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Kursi ' + (idx + 1), cx, r.y + 104);
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText('Menunggu tamu...', cx, r.y + 120);
      return;
    }

    // 1. Balon Pesanan di atas kepala pelanggan
    const bx = r.x + 6;
    const by = r.y + 6;
    const bw = r.w - 12;
    const bh = 74;
    roundRect(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = '#fff9ee';
    ctx.fill();
    ctx.lineWidth = seat.vip ? 2.4 : 1.6;
    ctx.strokeStyle = readyToServe ? '#27b864' : seat.vip ? '#e5a419' : '#d6b48a';
    ctx.stroke();

    // Badge VIP / Kritikus / Festival di pojok atas balon
    if (seat.role && seat.role !== 'normal') {
      const badgeW = seat.role === 'critic' ? 68 : seat.role === 'festival' ? 68 : 46;
      const badgeTxt = seat.role === 'critic' ? 'KRITIK 2.5×' : seat.role === 'festival' ? 'FEST 2.2×' : 'VIP 2×';
      const badgeBg = seat.role === 'critic' ? '#c95bff' : seat.role === 'festival' ? '#2ed47a' : '#f5b82e';
      roundRect(ctx, bx + bw - badgeW - 2, by - 4, badgeW, 16, 6);
      ctx.fillStyle = badgeBg;
      ctx.fill();
      ctx.fillStyle = '#1b0d06';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeTxt, bx + bw - badgeW / 2 - 2, by + 7);
    }

    // Daftar item pesanan yang tersisa di dalam balon
    const items = [];
    if (!seat.foodDone) {
      if (seat.food.nasi) items.push({ key: 'nasi', label: 'Nasi' });
      if (seat.food.sate) items.push({ key: 'sate', label: 'Sate' });
      if (seat.food.telur) items.push({ key: 'telur', label: 'Telur' });
      if (seat.food.sambal) items.push({ key: 'sambal', label: 'Smbl' });
    }
    if (seat.tea && !seat.teaDone) {
      items.push({ key: 'tea', label: 'EsTeh' });
    }

    const cols = items.length <= 3 ? items.length : 3;
    const rows = items.length <= 3 ? 1 : 2;
    for (let i = 0; i < items.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const countInRow = row === 0 ? Math.min(cols, items.length) : items.length - cols;
      const cellW = (bw - 10) / Math.max(1, countInRow);
      const ix = bx + 5 + cellW * (col + 0.5);
      const iy = rows === 1 ? by + 31 : by + (row === 0 ? 22 : 52);
      const sc = rows === 1 ? 0.84 : 0.66;
      drawFoodIcon(ctx, items[i].key, ix, iy, sc);
      ctx.fillStyle = '#4a2614';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(items[i].label, ix, iy + (rows === 1 ? 21 : 15));
    }

    // Jika makanan sudah selesai tapi masih tunggu Es Teh (atau sebaliknya), beri indikator kecil
    if (seat.hasFood && seat.foodDone && seat.tea && !seat.teaDone) {
      ctx.fillStyle = '#249952';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Piring ✓', bx + 7, by + 13);
    } else if (seat.tea && seat.teaDone && !seat.foodDone) {
      ctx.fillStyle = '#1b85a8';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('EsTeh ✓', bx + 7, by + 13);
    }

    // 2. Karakter Pelanggan
    drawCustomerAvatar(ctx, seat, cx, r.y + 124, time);

    // 3. Pita "SAJIKAN!" bila piring/nampan cocok
    if (readyToServe) {
      const pulse = 0.86 + 0.14 * Math.sin(time * 9);
      ctx.save();
      ctx.globalAlpha = pulse;
      roundRect(ctx, r.x + 12, r.y + 147, r.w - 24, 19, 7);
      ctx.fillStyle = '#22b562';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SAJIKAN! [' + keys[idx] + ']', cx, r.y + 160);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(255, 224, 178, 0.72)';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('[' + keys[idx] + ']', r.x + r.w - 8, r.y + 162);
    }

    // 4. Bilah Kesabaran di bawah pelanggan
    const px = r.x + 10;
    const py = r.y + r.h - 16;
    const pw = r.w - 20;
    const ph = 9;
    const ratio = Math.max(0, Math.min(1, seat.patience / seat.patienceMax));

    roundRect(ctx, px, py, pw, ph, 4);
    ctx.fillStyle = '#24110b';
    ctx.fill();

    let barCol = '#47e686';
    if (freezeTimer > 0) barCol = '#66ecff';
    else if (ratio < 0.28) barCol = Math.floor(time * 10) % 2 === 0 ? '#ff4242' : '#ff8a66';
    else if (ratio < 0.56) barCol = '#ffc53d';

    if (ratio > 0) {
      roundRect(ctx, px, py, Math.max(4, pw * ratio), ph, 4);
      ctx.fillStyle = barCol;
      ctx.fill();
    }
  }

  /* ---------- Gambar Meja Kayu, Wajan, Lonceng, Piring, Sampah ---------- */
  function drawWoodenCounter(ctx, sk) {
    const wood = (sk && sk.wood) || '#2d1911';
    const grain = (sk && sk.woodGrain) || '#3f2317';

    // Permukaan meja kayu jati hangat
    ctx.fillStyle = wood;
    ctx.fillRect(0, 264, W, H - 264);

    // Papan tepi meja atas
    const edgeGrad = ctx.createLinearGradient(0, 262, 0, 272);
    edgeGrad.addColorStop(0, '#6e3f27');
    edgeGrad.addColorStop(1, '#3a1e13');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 262, W, 9);

    // Serat kayu halus horizontal
    ctx.strokeStyle = grain;
    ctx.lineWidth = 1.4;
    for (let y = 286; y < H; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Garis pemisah area rak bahan bawah
    ctx.fillStyle = '#1c0e09';
    ctx.fillRect(0, 448, W, 5);
    ctx.fillStyle = 'rgba(255, 198, 112, 0.2)';
    ctx.fillRect(0, 453, W, 1.5);
  }

  function drawPanSlot(ctx, idx, time) {
    const r = RECTS.pans[idx];
    const pan = pans[idx];
    const key = idx === 0 ? 'Q' : 'W';
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const isFlash = !!hitFlashes['pan_' + idx];

    // Bingkai panggangan / kompor
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = isFlash ? '#4a2b1d' : '#211310';
    ctx.fill();

    let borderCol = 'rgba(246, 179, 82, 0.34)';
    if (pan.state === 'ready') {
      const burnRatio = pan.burnTimer / diff.burnTime;
      borderCol = burnRatio > 0.72 ? '#ff4747' : burnRatio > 0.45 ? '#ffc83d' : '#49eb85';
    } else if (pan.state === 'burnt') {
      borderCol = '#ff4d4d';
    } else if (pan.state === 'cooking') {
      borderCol = '#ff9838';
    }
    ctx.lineWidth = pan.state === 'ready' ? 2.6 : 1.6;
    ctx.strokeStyle = borderCol;
    ctx.stroke();

    // Bara api di bawah wajan saat menyala (lidah api membara saat Demam Dapur!)
    if (pan.state !== 'empty' || feverTimer > 0) {
      const ember = ctx.createRadialGradient(cx, cy + 4, 8, cx, cy + 4, feverTimer > 0 ? 60 : 52);
      ember.addColorStop(0, pan.state === 'burnt' ? 'rgba(90,25,20,0.55)' : (feverTimer > 0 ? 'rgba(255,180,36,0.72)' : 'rgba(255,112,32,0.55)'));
      ember.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = ember;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, feverTimer > 0 ? 58 : 52, 24, 0, 0, TAU);
      ctx.fill();
      if (feverTimer > 0 && !Supis.reducedMotion) {
        for (let f = -2; f <= 2; f++) {
          const fx = cx - 4 + f * 16;
          const fh = 9 + Math.sin(time * 22 + f * 1.9 + idx) * 4;
          ctx.fillStyle = f % 2 === 0 ? '#ffe04d' : '#ff6b26';
          ctx.beginPath();
          ctx.moveTo(fx - 5, r.y + r.h - 8);
          ctx.lineTo(fx, r.y + r.h - 8 - fh);
          ctx.lineTo(fx + 5, r.y + r.h - 8);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Wajan besi cor oval + pegangan
    ctx.fillStyle = '#302b2b';
    ctx.fillRect(r.x + r.w - 22, cy - 4, 16, 8);
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy + 2, 46, 23, 0, 0, TAU);
    ctx.fillStyle = '#242020';
    ctx.fill();
    ctx.strokeStyle = '#5c524f';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Garis panggangan halus
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    for (let gx = -24; gx <= 24; gx += 12) {
      ctx.beginPath();
      ctx.moveTo(cx - 4 + gx, cy - 14);
      ctx.lineTo(cx - 4 + gx, cy + 18);
      ctx.stroke();
    }

    // Label shortcut & nama wajan
    ctx.fillStyle = '#d9bea5';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Wajan ' + (idx + 1), r.x + 8, r.y + 14);
    ctx.textAlign = 'right';
    ctx.fillText('[' + key + ']', r.x + r.w - 8, r.y + 14);

    if (pan.state === 'empty') {
      ctx.fillStyle = 'rgba(232, 200, 170, 0.42)';
      ctx.font = '10.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Kosong', cx - 4, cy + 6);
      return;
    }

    // Makanan di atas wajan
    const sizzleY = pan.state === 'cooking' ? Math.sin(time * 24 + idx) * 1.2 : 0;
    drawFoodIcon(ctx, pan.item, cx - 4, cy + sizzleY, 1.12, {
      raw: pan.state === 'cooking' && pan.cookTimer < COOK_TIME * 0.55,
      burnt: pan.state === 'burnt',
    });

    // Bar indikator kematangan / peringatan gosong di bawah wajan
    const bx = r.x + 12;
    const by = r.y + r.h - 13;
    const bw = r.w - 24;
    const bh = 7;
    roundRect(ctx, bx, by, bw, bh, 3.5);
    ctx.fillStyle = '#140b09';
    ctx.fill();

    if (pan.state === 'cooking') {
      const f = Math.min(1, pan.cookTimer / COOK_TIME);
      roundRect(ctx, bx, by, Math.max(4, bw * f), bh, 3.5);
      ctx.fillStyle = '#ffae33';
      ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.font = 'bold 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Memasak...', cx, by - 3);
    } else if (pan.state === 'ready') {
      const burnRatio = Math.min(1, pan.burnTimer / diff.burnTime);
      const safeLeft = Math.max(0, 1 - burnRatio);
      const col = burnRatio > 0.72 ? '#ff4545' : burnRatio > 0.45 ? '#ffc53d' : '#42eb82';
      roundRect(ctx, bx, by, Math.max(4, bw * safeLeft), bh, 3.5);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = burnRatio > 0.72 ? '#ff9999' : '#96ffc0';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(burnRatio > 0.72 ? 'CEPAT ANGKAT!' : 'MATANG! KETUK', cx, by - 3);
    } else {
      roundRect(ctx, bx, by, bw, bh, 3.5);
      ctx.fillStyle = '#b52828';
      ctx.fill();
      ctx.fillStyle = '#ff9c9c';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GOSONG! BUANG', cx, by - 3);
    }
  }

  function drawBellButton(ctx, time, sk) {
    const r = RECTS.bell;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 - 4;
    const ready = bellCharge >= BELL_MAX;
    const active = freezeTimer > 0;

    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    const bg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (active) {
      bg.addColorStop(0, '#186382');
      bg.addColorStop(1, '#0e364a');
    } else if (ready) {
      bg.addColorStop(0, '#b56e12');
      bg.addColorStop(1, '#6b3808');
    } else {
      bg.addColorStop(0, '#361f15');
      bg.addColorStop(1, '#23130d');
    }
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = ready || active ? 2.5 : 1.5;
    ctx.strokeStyle = active ? '#70f7ff' : ready ? '#ffe066' : 'rgba(246, 179, 82, 0.34)';
    ctx.stroke();

    if (sk && sk.drawBellAura) {
      sk.drawBellAura(ctx, cx, cy, 20, time, active, ready);
    }

    // Ikon Lonceng Restoran Emas
    const ringShake = ready ? Math.sin(time * 12) * 1.8 : 0;
    ctx.save();
    ctx.translate(cx + ringShake, cy);
    // Kubah lonceng
    ctx.fillStyle = active ? '#7cf7ff' : ready ? '#ffe066' : '#a88358';
    ctx.beginPath();
    ctx.arc(0, 4, 15, Math.PI, TAU);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3b2109';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Tombol atas & alas lonceng
    ctx.fillStyle = '#fff2ba';
    ctx.fillRect(-4, -15, 8, 4);
    ctx.fillStyle = '#472a18';
    roundRect(ctx, -19, 4, 38, 6, 3);
    ctx.fill();
    ctx.restore();

    // Titik pengisian 4 sajian
    for (let i = 0; i < BELL_MAX; i++) {
      const dx = cx - 24 + i * 16;
      const dy = r.y + r.h - 23;
      ctx.beginPath();
      ctx.arc(dx, dy, 4.2, 0, TAU);
      ctx.fillStyle = i < bellCharge || active ? (active ? '#70f7ff' : '#ffe066') : '#4a2c1c';
      ctx.fill();
      ctx.strokeStyle = '#8c6142';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = active ? '#c7fbff' : ready ? '#fff3b8' : '#d6baa0';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      active ? 'BEKU ' + freezeTimer.toFixed(1) + 'd' : ready ? 'TEKAN! [Spasi]' : 'Lonceng Kilat',
      cx,
      r.y + r.h - 7
    );
  }

  function drawPlateSlot(ctx, idx, time, sk) {
    const r = RECTS.plates[idx];
    const plate = plates[idx];
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 + 2;
    const isActive = activePlate === idx;
    const matched = findBestSeatForPlate(idx) !== -1;
    const scalePop = 1 + (plate.pulse > 0 ? Math.sin(plate.pulse * Math.PI * 4) * 0.06 : 0);

    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = isActive ? 'rgba(84, 46, 26, 0.72)' : 'rgba(38, 21, 14, 0.65)';
    ctx.fill();
    ctx.lineWidth = matched ? 2.4 : isActive ? 2.2 : 1.3;
    ctx.strokeStyle = matched ? '#4ff293' : isActive ? '#ffd066' : 'rgba(246, 179, 82, 0.28)';
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scalePop, scalePop);
    if (sk && sk.drawPlate) {
      sk.drawPlate(ctx, 0, 0, 44, 24, time, { active: isActive, matched });
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 24, 0, 0, TAU);
      ctx.fillStyle = '#fff5e4';
      ctx.fill();
    }
    drawPlateContents(ctx, plate, 0, 0, 1);
    ctx.restore();

    // Label Piring
    ctx.fillStyle = matched ? '#7effb0' : isActive ? '#ffe082' : '#cfb399';
    ctx.font = 'bold 9.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Piring ' + (idx + 1), r.x + 8, r.y + 13);
    if (matched) {
      ctx.textAlign = 'right';
      ctx.fillText('COCOK!', r.x + r.w - 8, r.y + 13);
    } else if (isActive) {
      ctx.textAlign = 'right';
      ctx.fillText('AKTIF', r.x + r.w - 8, r.y + 13);
    }
  }

  function drawServeAndTrash(ctx, time) {
    // 1. Tombol SAJIKAN Cepat
    const s = RECTS.serveBtn;
    const canServe =
      findBestSeatForPlate(activePlate) !== -1 ||
      findBestSeatForPlate(1 - activePlate) !== -1 ||
      (teaTray > 0 && findBestSeatForTea() !== -1);

    roundRect(ctx, s.x, s.y, s.w, s.h, 12);
    const sg = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
    if (canServe) {
      sg.addColorStop(0, '#29b864');
      sg.addColorStop(1, '#17753e');
    } else {
      sg.addColorStop(0, '#45271a');
      sg.addColorStop(1, '#2c1810');
    }
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.lineWidth = canServe ? 2.4 : 1.4;
    ctx.strokeStyle = canServe ? '#8affb8' : 'rgba(246, 179, 82, 0.32)';
    ctx.stroke();

    const scx = s.x + s.w / 2;
    const scy = s.y + s.h / 2;
    const bounce = canServe ? Math.sin(time * 8) * 2.2 : 0;

    // Ikon panah meluncur ke atas
    ctx.fillStyle = canServe ? '#ffffff' : '#b89b84';
    ctx.beginPath();
    ctx.moveTo(scx, scy - 22 + bounce);
    ctx.lineTo(scx + 14, scy - 6 + bounce);
    ctx.lineTo(scx + 6, scy - 6 + bounce);
    ctx.lineTo(scx + 6, scy + 6 + bounce);
    ctx.lineTo(scx - 6, scy + 6 + bounce);
    ctx.lineTo(scx - 6, scy - 6 + bounce);
    ctx.lineTo(scx - 14, scy - 6 + bounce);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = canServe ? '#ffffff' : '#cfb29a';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAJIKAN', scx, s.y + s.h - 14);

    // 2. Tong Sampah
    const t = RECTS.trash;
    const tcx = t.x + t.w / 2;
    const tcy = t.y + t.h / 2 - 2;
    const hasTrash = !isPlateEmpty(plates[activePlate]) || !isPlateEmpty(plates[1 - activePlate]);

    roundRect(ctx, t.x, t.y, t.w, t.h, 12);
    ctx.fillStyle = hitFlashes.trash ? '#632722' : '#331c15';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = hasTrash ? '#eb7c68' : 'rgba(246, 179, 82, 0.28)';
    ctx.stroke();

    // Badan tong sampah metalik
    ctx.fillStyle = '#7c7673';
    ctx.strokeStyle = '#332d2b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tcx - 14, tcy - 8);
    ctx.lineTo(tcx + 14, tcy - 8);
    ctx.lineTo(tcx + 11, tcy + 16);
    ctx.lineTo(tcx - 11, tcy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tutup tong sampah (terbuka saat diketuk)
    ctx.save();
    ctx.translate(tcx - 15, tcy - 10);
    ctx.rotate(trashOpen > 0 ? -0.55 : 0);
    roundRect(ctx, -2, -5, 34, 6, 3);
    ctx.fillStyle = '#9c9490';
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#e0c0a8';
    ctx.font = 'bold 9.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUANG', tcx, t.y + t.h - 10);
  }

  /* ---------- Gambar 5 Stasiun Bahan Warna Kontras ---------- */
  function drawIngredientStation(ctx, key, title, sub, shortcut, colors, locked) {
    const r = RECTS.ing[key];
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const isFlash = !!hitFlashes['ing_' + key];

    roundRect(ctx, r.x, r.y, r.w, r.h, 14);
    const grad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    if (locked) {
      grad.addColorStop(0, '#30201a');
      grad.addColorStop(1, '#211511');
    } else if (isFlash) {
      grad.addColorStop(0, colors.hi);
      grad.addColorStop(1, colors.top);
    } else {
      grad.addColorStop(0, colors.top);
      grad.addColorStop(1, colors.bot);
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = locked ? 1.2 : 2;
    ctx.strokeStyle = locked ? 'rgba(200, 170, 145, 0.25)' : colors.border;
    ctx.stroke();

    // Badge shortcut keyboard
    roundRect(ctx, r.x + 7, r.y + 7, 22, 18, 6);
    ctx.fillStyle = 'rgba(20, 10, 6, 0.52)';
    ctx.fill();
    ctx.fillStyle = locked ? '#947c6d' : '#fff4d6';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(shortcut, r.x + 18, r.y + 20);

    // Ikon visual stasiun bahan
    ctx.save();
    if (locked) ctx.globalAlpha = 0.38;
    const iconX = r.w > 180 ? r.x + 56 : cx;
    const iconY = r.w > 180 ? cy : r.y + 40;
    drawFoodIcon(ctx, key, iconX, iconY, r.w > 180 ? 1.55 : 1.38, {
      raw: key === 'sate' || key === 'telur',
    });
    ctx.restore();

    // Label jelas & kontras
    if (r.w > 180) {
      ctx.textAlign = 'left';
      ctx.fillStyle = locked ? '#9c8373' : '#ffffff';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(title, r.x + 96, cy - 4);
      ctx.fillStyle = locked ? '#876f61' : '#ffecd2';
      ctx.font = '11.5px system-ui, sans-serif';
      ctx.fillText(locked ? 'Terbuka di Level 4' : sub, r.x + 96, cy + 16);

      // Indikator nampan Es Teh siap saji
      if (key === 'tea' && teaTray > 0) {
        roundRect(ctx, r.x + r.w - 78, r.y + 8, 70, 19, 7);
        ctx.fillStyle = '#1f8ea8';
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('1 DI NAMPAN', r.x + r.w - 43, r.y + 21);
      }
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = locked ? '#9c8373' : '#ffffff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(title, cx, r.y + r.h - 24);
      ctx.fillStyle = locked ? '#876f61' : '#ffecd2';
      ctx.font = '10.5px system-ui, sans-serif';
      ctx.fillText(locked ? 'Buka Lv 4' : sub, cx, r.y + r.h - 9);
    }
  }

  /* ---------- Render Utama ---------- */
  function render(time) {
    const ctx = view.ctx;
    const sk = activeSkin();

    ctx.save();
    if (screenShake > 0 && !Supis.reducedMotion) {
      ctx.translate((Math.random() - 0.5) * 8 * screenShake, (Math.random() - 0.5) * 6 * screenShake);
    }

    drawTopCanopy(ctx, time, sk);
    drawWoodenCounter(ctx, sk);
    if (sk && sk.drawBackdropTint) {
      sk.drawBackdropTint(ctx, W, H, time);
    }

    // 3 Kursi Pelanggan
    for (let i = 0; i < 3; i++) {
      drawCustomerSlot(ctx, i, time);
    }

    // 2 Wajan + Lonceng Kilat
    drawPanSlot(ctx, 0, time);
    drawPanSlot(ctx, 1, time);
    drawBellButton(ctx, time, sk);

    // 2 Piring Rakit + Tombol Sajikan + Tong Sampah
    drawPlateSlot(ctx, 0, time, sk);
    drawPlateSlot(ctx, 1, time, sk);
    drawServeAndTrash(ctx, time);

    // 5 Stasiun Bahan
    drawIngredientStation(
      ctx, 'nasi', 'Nasi', 'Langsung ke piring', '1',
      { top: '#5e7a41', bot: '#394f24', hi: '#789c54', border: '#c4e899' }, false
    );
    drawIngredientStation(
      ctx, 'sate', 'Sate Ayam', 'Panggang 2,2d', '2',
      { top: '#a84720', bot: '#6e2a10', hi: '#cf5b2b', border: '#ffb27a' }, false
    );
    drawIngredientStation(
      ctx, 'telur', 'Telur Dadar', 'Goreng 2,2d', '3',
      { top: '#b87d1a', bot: '#7a500d', hi: '#db9825', border: '#ffe07d' }, !levelCfg.telur
    );
    drawIngredientStation(
      ctx, 'sambal', 'Sambal Pedas', 'Tambah ke piring', '4',
      { top: '#b52620', bot: '#701410', hi: '#d9362e', border: '#ff8c7a' }, !levelCfg.sambal
    );
    drawIngredientStation(
      ctx, 'tea', 'Es Teh Manis', 'Saji instan / nampan', '5',
      { top: '#1c7894', bot: '#114a5e', hi: '#2799bd', border: '#8ce8ff' }, false
    );

    // Piring / Es Teh melesat ke pelanggan
    for (let i = 0; i < flyingDishes.length; i++) {
      const f = flyingDishes[i];
      const u = Math.min(1, f.t / f.dur);
      const ease = 1 - (1 - u) * (1 - u);
      const x = f.fromX + (f.toX - f.fromX) * ease;
      const y = f.fromY + (f.toY - f.fromY) * ease - Math.sin(u * Math.PI) * 34;
      if (sk && sk.drawServeDish) {
        sk.drawServeDish(ctx, x, y, 22, time, { isTea: f.isTea });
      } else {
        drawFoodIcon(ctx, f.isTea ? 'tea' : 'sate', x, y, 1.2);
      }
    }

    // Partikel (asap & percikan skin)
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.kind === 'smoke') {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else if (sk && sk.drawSpark) {
        sk.drawSpark(ctx, p);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    // Kilatan halus saat Lonceng Kilat atau Demam Dapur dipicu
    if (bellFlash > 0) {
      ctx.fillStyle = 'rgba(130, 245, 255, ' + (bellFlash * 0.24).toFixed(2) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (feverTimer > 0) {
      const pulse = 0.45 + 0.3 * Math.sin(time * 8);
      ctx.strokeStyle = 'rgba(255, 214, 64, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 5;
      ctx.strokeRect(2.5, 2.5, W - 5, H - 5);
      if (feverFlash > 0) {
        ctx.fillStyle = 'rgba(255, 215, 80, ' + (feverFlash * 0.22).toFixed(2) + ')';
        ctx.fillRect(0, 0, W, H);
      }
    }

    // Teks skor / feedback mengambang
    for (let i = 0; i < floatTexts.length; i++) {
      const ft = floatTexts[i];
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = 'bold ' + ft.size + 'px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(20, 8, 4, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  /* ---------- Penanganan Input Pointer & Keyboard ---------- */
  function handleTap(x, y) {
    if (shell.state !== 'playing' || ended) return;

    // 1. Stasiun bahan
    if (inRect(x, y, RECTS.ing.nasi)) return actionAddPlateItem('nasi');
    if (inRect(x, y, RECTS.ing.sate)) return actionPutOnPan('sate');
    if (inRect(x, y, RECTS.ing.telur)) return actionPutOnPan('telur');
    if (inRect(x, y, RECTS.ing.sambal)) return actionAddPlateItem('sambal');
    if (inRect(x, y, RECTS.ing.tea)) return actionTapTea();

    // 2. Wajan 1 & 2
    if (inRect(x, y, RECTS.pans[0])) return actionTapPan(0);
    if (inRect(x, y, RECTS.pans[1])) return actionTapPan(1);

    // 3. Lonceng Kilat
    if (inRect(x, y, RECTS.bell)) return actionBell();

    // 4. Piring 1 & 2
    if (inRect(x, y, RECTS.plates[0])) return actionTapPlate(0);
    if (inRect(x, y, RECTS.plates[1])) return actionTapPlate(1);

    // 5. Tombol Sajikan Cepat & Tong Sampah
    if (inRect(x, y, RECTS.serveBtn)) return actionSmartServe();
    if (inRect(x, y, RECTS.trash)) return actionTrash();

    // 6. Kursi Pelanggan 1, 2, 3
    for (let i = 0; i < 3; i++) {
      if (inRect(x, y, RECTS.seats[i])) return actionTapSeat(i);
    }
  }

  /* ---------- Mount Shell SUPIS GAME ---------- */
  const shell = Supis.mount({
    id: 'koki-kilat',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'time', label: 'Waktu', value: '1:05' },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Koki Kilat',
      text: 'Racik Nasi, Sate, Telur, Sambal, dan Es Teh di 50 giliran pasar malam Nusantara (5 Babak)! Nyalakan Demam Dapur 2×, layani VIP, Kritikus Kuliner & Rombongan Festival!',
      action: 'Mulai Masak',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Jam Sibuk' },
        ],
      },
    ],
    campaign: LEVELS,
    onReady() {
      resetState(shell.level, shell.options.diff);
    },
    onStart(info) {
      const lv = (info && info.level) || shell.level || 1;
      const optDiff = (info && info.options && info.options.diff) || shell.options.diff || 'normal';
      resetState(lv, optDiff);
    },
    onPause() {},
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Koki Kilat');
  view.canvas.style.touchAction = 'none';

  view.canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing') return;
    if (event.preventDefault) event.preventDefault();
    const pos = view.toLogical(event);
    handleTap(pos.x, pos.y);
  });

  view.canvas.addEventListener('pointermove', (event) => {
    const pos = view.toLogical(event);
    hoveredKey = pos;
  });

  shell.onKey((code, info) => {
    if (shell.state !== 'playing' || ended) return false;
    if (info && info.repeat) return false;

    if (code === 'Digit1') { actionAddPlateItem('nasi'); return true; }
    if (code === 'Digit2') { actionPutOnPan('sate'); return true; }
    if (code === 'Digit3') { actionPutOnPan('telur'); return true; }
    if (code === 'Digit4') { actionAddPlateItem('sambal'); return true; }
    if (code === 'Digit5') { actionTapTea(); return true; }
    if (code === 'KeyQ') { actionTapPan(0); return true; }
    if (code === 'KeyW') { actionTapPan(1); return true; }
    if (code === 'KeyA') { actionTapSeat(0); return true; }
    if (code === 'KeyS') { actionTapSeat(1); return true; }
    if (code === 'KeyD') { actionTapSeat(2); return true; }
    if (code === 'Backspace') { actionTrash(); return true; }
    if (code === 'Space') { actionBell(); return true; }
    return false;
  });

  resetState(1, 'normal');
  shell.loop(update, render);
  /* ---------- AI ---------- */

  // Tiap piring disiapkan untuk satu pelanggan (orders: id pelanggan per piring), satu ketukan tiap kali berpikir.
  const FOODS = ['nasi', 'sate', 'telur', 'sambal'];
  const brain = { plates: null, wait: 0, orders: [0, 0] };

  /** Pasangkan piring dengan pelanggan yang paling tidak sabar. Piring yang isinya tidak terpakai harus dibuang. */
  function takeOrders() {
    const waiting = seats
      .filter((seat) => seat && !seat.foodDone)
      .sort((a, b) => a.patience * (a.role !== 'normal' ? 0.58 : 1) - b.patience * (b.role !== 'normal' ? 0.58 : 1));
    const fits = (plate, seat) => FOODS.every((item) => !plate[item] || seat.food[item]);
    brain.orders = brain.orders.map((id, i) => (waiting.some((seat) => seat.id === id && fits(plates[i], seat)) ? id : 0));
    for (let i = 0; i < 2; i++) {
      if (brain.orders[i]) continue;
      const seat = waiting.find((item) => !brain.orders.includes(item.id) && fits(plates[i], item));
      if (seat) brain.orders[i] = seat.id;
    }
    return brain.orders.map((id) => seats.find((seat) => seat && seat.id === id) || null);
  }

  /** Lima pelanggan puas tanpa ada yang kabur langsung menutup giliran, padahal poinnya masih bisa bertambah.
      Jago menunda pesanan penutup itu, walau satu pelanggan jadi pergi, dan menyajikannya di detik terakhir. */
  function endsRound(seat, isFood) {
    const isLast = isFood ? seat.teaDone : seat.foodDone;
    return isLast && angryCount === 0 && servedCount >= 4 && score > targetScore * 1.2 && timeLeft > 3;
  }

  /** Ketukan berikutnya, dari yang paling mendesak. isPatient: menunda pesanan penutup. */
  function nextTap(isPatient) {
    const orders = takeOrders();
    const lacks = (i, item) => orders[i] && orders[i].food[item] && !plates[i][item];
    const onto = (i, tap) => (activePlate === i ? tap : () => actionTapPlate(i));
    for (let i = 0; i < 2; i++) {
      if (orders[i] && plateMatchesSeat(plates[i], orders[i]) && !(isPatient && endsRound(orders[i], true))) return () => actionTapSeat(orders[i].seatIdx);
    }
    const thirsty = seats[findBestSeatForTea()];
    if (thirsty && !(isPatient && endsRound(thirsty, false))) return actionTapTea;
    if (bellCharge >= BELL_MAX && (pans.some((pan) => pan.state === 'cooking') || seats.some((seat) => seat && seat.patience < 6))) return actionBell;
    for (let p = 0; p < pans.length; p++) {
      if (pans[p].state === 'burnt') return () => actionTapPan(p);
      const i = pans[p].state === 'ready' ? [0, 1].findIndex((n) => lacks(n, pans[p].item)) : -1;
      if (i >= 0) return onto(i, () => actionTapPan(p));
    }
    for (const item of ['sate', 'telur']) {
      const wanted = seats.filter((seat) => seat && !seat.foodDone && seat.food[item] && !plates.some((plate, i) => orders[i] === seat && plate[item])).length;
      const cooking = pans.filter((pan) => pan.item === item).length;
      if (wanted > cooking && pans.some((pan) => pan.state === 'empty')) return () => actionPutOnPan(item);
    }
    for (let i = 0; i < 2; i++) {
      for (const item of ['nasi', 'sambal']) if (lacks(i, item)) return onto(i, () => actionAddPlateItem(item));
      if (!orders[i] && !isPlateEmpty(plates[i])) return onto(i, actionTrash);
    }
    return null;
  }

  shell.bot((dt, ai) => {
    if (brain.plates !== plates) Object.assign(brain, { plates, wait: 1, orders: [0, 0] });
    brain.wait -= dt;
    if (brain.wait > 0 || ended) return;
    const tap = nextTap(ai.level === 'hard');
    if (!tap) return;
    brain.wait = (0.6 + 3.8 * (1 - ai.skill) ** 2) * (0.6 + 0.8 * ai.rand());
    if (ai.rand() < (1 - ai.skill) * 0.12) actionAddPlateItem(ai.rand() < 0.5 ? 'nasi' : 'sambal'); // salah ambil
    else tap();
  });

  shell.ready();
})();
