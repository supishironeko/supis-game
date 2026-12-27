/* Perang Laut - Campaign 50 level (5 babak samudra) + AI Hunt-and-Target 100% adil + 3 Senjata Khusus. */
(function () {
  'use strict';

  /* ---------- Konstanta Tata Letak Kanvas (480x680) ---------- */
  const W = 480;
  const H = 680;
  const BOARD_X = 30;
  const BOARD_Y = 60;
  const BOARD_SIZE = 420;

  const STATUS_BOX = { x: 14, y: 486, w: 452, h: 32 };
  const MINI_BOX = { x: 14, y: 524, w: 146, h: 148 };
  const MINI_GRID = { x: 25, y: 544, size: 124 };

  const WEAPON_KEYS = ['cannon', 'sonar', 'torpedo', 'airstrike'];
  const WEAPON_BOXES = {
    cannon:    { x: 168, y: 524, w: 145, h: 70 },
    sonar:     { x: 321, y: 524, w: 145, h: 70 },
    torpedo:   { x: 168, y: 602, w: 145, h: 70 },
    airstrike: { x: 321, y: 602, w: 145, h: 70 },
  };

  const WEAPON_META = {
    cannon:    { id: 'cannon',    key: '1', name: 'Meriam',  desc: '1 petak',      bg: '#1c538f', rim: '#7bc6ff' },
    sonar:     { id: 'sonar',     key: '2', name: 'Sonar',   desc: 'Pindai 3x3',   bg: '#136b57', rim: '#5cf2be' },
    torpedo:   { id: 'torpedo',   key: '3', name: 'Torpedo', desc: 'Tembus garis', bg: '#8a4c14', rim: '#ffbe6b' },
    airstrike: { id: 'airstrike', key: '4', name: 'Udara',   desc: 'Bom silang +', bg: '#8c2238', rim: '#ff8da1' },
  };

  const CHAPTER_INFO = [
    null,
    { title: 'Selat Kabut',     rule: '7x7: Sonar & Torpedo',        accent: '#6fd3ff', banner: '#0c335e' },
    { title: 'Laut Karang',     rule: '8x8: Karang & Kapal Baja',    accent: '#5ce6c6', banner: '#0b3d4a' },
    { title: 'Perairan Badai',  rule: '8x8: Ranjau 3x3 & Pengacau',  accent: '#ffd25a', banner: '#1b2c59' },
    { title: 'Teluk Hantu',     rule: '9x9: Kapal Gesit & Udara',    accent: '#6ef2ec', banner: '#11214a' },
    { title: 'Samudra Kaisar',  rule: '9x9: Armada Lengkap Kaisar',  accent: '#ffe066', banner: '#171d4d' },
  ];

  const COL_LABELS = 'ABCDEFGHI';
  const ENERGY_MAX = 4;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* ---------- Definisi 50 Level Campaign (5 Babak, Bos di 10/20/30/40/50) ---------- */
  function shipDef(name, len, opts) {
    const o = opts || {};
    return {
      name,
      len,
      shape: o.shape || 'line', // 'line' atau '2x3' (Bos Lv 50)
      armorCount: o.armorCount || 0,
      jammer: Boolean(o.jammer),
      stealth: Boolean(o.stealth),
      boss: Boolean(o.boss),
    };
  }

  function makeLevel(def) {
    const ch = Math.ceil(def.level / 10);
    const isBoss = def.level % 10 === 0;
    return {
      level: def.level,
      chapter: ch,
      isBoss,
      name: def.name,
      goal: def.goal,
      gridSize: def.gridSize,
      rocks: def.rocks || 0,
      mines: def.mines || 0,
      aiSkill: def.aiSkill,
      ammo: {
        sonar: def.ammo.sonar || 0,
        torpedo: def.ammo.torpedo || 0,
        airstrike: def.ammo.airstrike || 0,
      },
      enemyFleet: def.enemyFleet,
      playerFleet: def.playerFleet,
    };
  }

  const campaign = [
    /* ===== BABAK 1: SELAT KABUT (Lv 1-10, 7x7) ===== */
    makeLevel({
      level: 1, name: 'Patroli Fajar', gridSize: 7, aiSkill: 0.2,
      goal: 'Tenggelamkan 3 kapal lawan di Selat Kabut. Pakai Sonar untuk memindai 3x3 tanpa buang giliran.',
      ammo: { sonar: 2, torpedo: 0, airstrike: 0 },
      enemyFleet: [shipDef('Penjelajah', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
      playerFleet: [shipDef('Penjelajah', 3), shipDef('Perusak', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 2, name: 'Kabut Pagi', gridSize: 7, aiSkill: 0.24,
      goal: 'Lacak 3 kapal patroli kabut dengan sapuan Sonar lalu kejar arah lambungnya.',
      ammo: { sonar: 2, torpedo: 0, airstrike: 0 },
      enemyFleet: [shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 3, name: 'Luncur Torpedo', gridSize: 7, aiSkill: 0.28,
      goal: 'Torpedo hadir! Luncurkan lurus menyapu satu baris atau kolom untuk menembus kabut.',
      ammo: { sonar: 2, torpedo: 1, airstrike: 0 },
      enemyFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Sekoci', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 4, name: 'Celah Mercusuar', gridSize: 7, aiSkill: 0.32,
      goal: 'Karamkan gugus pengintai di sekitar mercusuar dengan kombinasi Sonar dan Torpedo.',
      ammo: { sonar: 2, torpedo: 1, airstrike: 0 },
      enemyFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Sekoci', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 5, name: 'Empat Haluan', gridSize: 7, aiSkill: 0.35,
      goal: 'Empat kapal lawan bersembunyi rapat. Rangkai tembakan kena untuk mengisi Energi Kombo.',
      ammo: { sonar: 2, torpedo: 1, airstrike: 0 },
      enemyFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 6, name: 'Selat Bergema', gridSize: 7, aiSkill: 0.38,
      goal: 'Dua torpedo siap meluncur! Putar arah torpedo dengan mengetuk tombolnya lagi.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 0 },
      enemyFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 7, name: 'Armada Pelabuhan', gridSize: 7, aiSkill: 0.41,
      goal: 'Hancurkan dua perusak dan penjelajah pelabuhan sebelum lawan melacak armadamu.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 0 },
      enemyFleet: [shipDef('Penjelajah', 4), shipDef('Perusak I', 3), shipDef('Perusak II', 3), shipDef('Sekoci', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak I', 3), shipDef('Perusak II', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 8, name: 'Gelombang Barat', gridSize: 7, aiSkill: 0.44,
      goal: 'Gunakan pola tembak papan catur agar cepat menemukan kapal besar di perairan barat.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 0 },
      enemyFleet: [shipDef('Penjelajah', 4), shipDef('Perusak I', 3), shipDef('Perusak II', 3), shipDef('Sekoci', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak I', 3), shipDef('Perusak II', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 9, name: 'Gerbang Selat', gridSize: 7, aiSkill: 0.47,
      goal: 'Pengawal selat berjaga sebelum bos babak 1. Sapu bersih empat kapal mereka.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 0 },
      enemyFleet: [shipDef('Penjelajah', 4), shipDef('Perusak I', 3), shipDef('Perusak II', 3), shipDef('Sekoci', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak I', 3), shipDef('Perusak II', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 10, name: 'Kapal Induk Selat', gridSize: 7, aiSkill: 0.52,
      goal: 'BOS BABAK 1: Tenggelamkan Kapal Induk Selat berlapis baja dan tiga pengawalnya!',
      ammo: { sonar: 3, torpedo: 2, airstrike: 0 },
      enemyFleet: [
        shipDef('Kapal Induk Selat', 4, { armorCount: 1, boss: true }),
        shipDef('Perusak', 3),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak I', 3), shipDef('Perusak II', 3), shipDef('Sekoci', 2)],
    }),

    /* ===== BABAK 2: LAUT KARANG (Lv 11-20, 8x8) ===== */
    makeLevel({
      level: 11, name: 'Terumbu Pertama', gridSize: 8, rocks: 3, aiSkill: 0.48,
      goal: 'Selamat datang di 8x8 Laut Karang! Batu karang menghentikan torpedo dan bebas kapal.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 0 },
      enemyFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 12, name: 'Pelat Baja', gridSize: 8, rocks: 3, aiSkill: 0.5,
      goal: 'Kapal Berlapis Baja hadir! Inti bajanya butuh 2 tembakan meriam atau 1 hantaman torpedo.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 0 },
      enemyFleet: [
        shipDef('Kapal Baja', 4, { armorCount: 1 }),
        shipDef('Perusak', 3),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 13, name: 'Gugus Atol', gridSize: 8, rocks: 4, aiSkill: 0.52,
      goal: 'Amati celah antar empat batu karang: kapal panjang hanya muat di lorong terbuka.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 0 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak', 3),
        shipDef('Korvet', 3),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 14, name: 'Tebing Koral', gridSize: 8, rocks: 4, aiSkill: 0.54,
      goal: 'Dua kapal berlapis baja bersembunyi di balik karang. Jebol bajanya dengan Torpedo.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 0 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 15, name: 'Laguna Dalam', gridSize: 8, rocks: 5, aiSkill: 0.56,
      goal: 'Lima karang mempersempit jalur laut. Pakai Sonar untuk memastikan posisi musuh.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 0 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak', 3),
        shipDef('Korvet', 3),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 16, name: 'Karang Tajam', gridSize: 8, rocks: 5, aiSkill: 0.58,
      goal: 'Hindari membuang torpedo ke arah karang; arahkan ke lorong terbuka yang panjang.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 0 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Korvet', 3),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 17, name: 'Armada Koral', gridSize: 8, rocks: 5, aiSkill: 0.6,
      goal: 'Lima kapal koral menantang di 8x8. Jaga akurasi agar skor dan bintang maksimal.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 0 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Korvet', 3),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 18, name: 'Selat Besi', gridSize: 8, rocks: 6, aiSkill: 0.62,
      goal: 'Enam karang membentuk labirin laut. Tuntaskan tiga kapal berlapis baja di dalamnya.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 0 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak Baja I', 3, { armorCount: 1 }),
        shipDef('Perusak Baja II', 3, { armorCount: 1 }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 19, name: 'Palung Karang', gridSize: 8, rocks: 6, aiSkill: 0.64,
      goal: 'Ujian pra-bos Laut Karang: hancurkan pengawal baja sebelum Benteng Terapung.',
      ammo: { sonar: 3, torpedo: 3, airstrike: 0 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Korvet', 3),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 20, name: 'Benteng Terapung', gridSize: 8, rocks: 5, aiSkill: 0.68,
      goal: 'BOS BABAK 2: Jebol Benteng Terapung berinti baja ganda dan tiga pengawal karangnya!',
      ammo: { sonar: 3, torpedo: 3, airstrike: 0 },
      enemyFleet: [
        shipDef('Benteng Terapung', 4, { armorCount: 2, boss: true }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Korvet', 3),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),

    /* ===== BABAK 3: PERAIRAN BADAI (Lv 21-30, 8x8) ===== */
    makeLevel({
      level: 21, name: 'Serangan Udara', gridSize: 8, mines: 2, aiSkill: 0.6,
      goal: 'Serangan Udara (+) dan Ranjau Laut hadir! Menembak ranjau meledakkan area 3x3.',
      ammo: { sonar: 2, torpedo: 1, airstrike: 1 },
      enemyFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)],
    }),
    makeLevel({
      level: 22, name: 'Ladang Ranjau', gridSize: 8, mines: 3, aiSkill: 0.62,
      goal: 'Tiga ranjau tersebar di perairan lawan. Picu ledakan 3x3 untuk menyapu kabut cepat.',
      ammo: { sonar: 2, torpedo: 1, airstrike: 1 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak', 3),
        shipDef('Korvet', 3),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 23, name: 'Sinyal Pengacau', gridSize: 8, mines: 2, aiSkill: 0.64,
      goal: 'Kapal Pengacau Radar hadir! Ia mengaburkan 1 hasil Sonar hingga berhasil ditenggelamkan.',
      ammo: { sonar: 3, torpedo: 1, airstrike: 1 },
      enemyFleet: [
        shipDef('Penjelajah', 4),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Korvet', 3),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 24, name: 'Kilat Guntur', gridSize: 8, mines: 3, rocks: 2, aiSkill: 0.66,
      goal: 'Jatuhkan Serangan Udara di tengah kumpulan sinyal untuk menghantam lima petak sekaligus.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 1 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 25, name: 'Topan Nusantara', gridSize: 8, mines: 4, rocks: 2, aiSkill: 0.68,
      goal: 'Empat ranjau laut aktif! Reaksi ranjau berantai bisa merobek kapal baja dalam sekejap.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Perusak', 3),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 26, name: 'Awan Gelap', gridSize: 8, mines: 3, rocks: 3, aiSkill: 0.7,
      goal: 'Lumpuhkan Pengacau lebih dulu supaya Sonar kembali tajam menembus badai.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 1 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 27, name: 'Ombak Petir', gridSize: 8, mines: 4, rocks: 2, aiSkill: 0.72,
      goal: 'Lima kapal badai menyebar di balik empat ranjau. Rangkai kombo untuk isi ulang senjata.',
      ammo: { sonar: 2, torpedo: 2, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Korvet', 3),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 28, name: 'Pusaran Angin', gridSize: 8, mines: 4, rocks: 3, aiSkill: 0.74,
      goal: 'Manfaatkan Torpedo untuk menyapu baris panjang sekaligus meledakkan ranjau di jalurnya.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 29, name: 'Mata Badai', gridSize: 8, mines: 4, rocks: 3, aiSkill: 0.76,
      goal: 'Ujian akhir sebelum Galeon Badai: bersihkan armada lapis baja dan pengacau.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 30, name: 'Galeon Badai', gridSize: 8, mines: 4, rocks: 2, aiSkill: 0.78,
      goal: 'BOS BABAK 3: Kalahkan Galeon Badai yang berlapis baja sekaligus pengacau radar!',
      ammo: { sonar: 3, torpedo: 2, airstrike: 2 },
      enemyFleet: [
        shipDef('Galeon Badai', 4, { armorCount: 2, jammer: true, boss: true }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Korvet', 3),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),

    /* ===== BABAK 4: TELUK HANTU (Lv 31-40, 9x9) ===== */
    makeLevel({
      level: 31, name: 'Bayangan Selam', gridSize: 9, rocks: 2, mines: 2, aiSkill: 0.72,
      goal: 'Peta 9x9 Teluk Hantu! Kapal Selam Gesit dapat bergeser 1 petak bila belum pernah kena.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah', 4),
        shipDef('Perusak', 3),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 32, name: 'Kabut Biru', gridSize: 9, rocks: 3, mines: 2, aiSkill: 0.74,
      goal: 'Begitu Kapal Selam kena satu tembakan, mesinnya rusak dan tidak bisa bergeser lagi!',
      ammo: { sonar: 3, torpedo: 2, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Selam I', 3, { stealth: true }),
        shipDef('Korvet', 3),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 33, name: 'Teluk Sunyi', gridSize: 9, rocks: 3, mines: 3, aiSkill: 0.76,
      goal: 'Gunakan Sonar lalu langsung kunci Kapal Selam sebelum ia sempat menyelam pindah.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 34, name: 'Hujan Bom', gridSize: 9, rocks: 3, mines: 3, aiSkill: 0.78,
      goal: 'Tiga Serangan Udara siap meluncur di atas Teluk Hantu. Sapu perairan 9x9 dengan presisi.',
      ammo: { sonar: 3, torpedo: 2, airstrike: 3 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 35, name: 'Duet Siluman', gridSize: 9, rocks: 4, mines: 3, aiSkill: 0.8,
      goal: 'Dua kapal selam gesit berpatroli di sekitar karang dan ranjau. Bidik cermat!',
      ammo: { sonar: 3, torpedo: 2, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Selam I', 3, { stealth: true }),
        shipDef('Kapal Selam II', 3, { stealth: true }),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 36, name: 'Gema Palung', gridSize: 9, rocks: 4, mines: 3, aiSkill: 0.81,
      goal: 'Hancurkan Pengacau dan kapal gesit di palung gelap sebelum tembakan AI mengunci armadamu.',
      ammo: { sonar: 3, torpedo: 3, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 37, name: 'Perairan Hantu', gridSize: 9, rocks: 4, mines: 4, aiSkill: 0.83,
      goal: 'Empat ranjau dan dua kapal gesit menanti. Manfaatkan ledakan ranjau 3x3!',
      ammo: { sonar: 3, torpedo: 2, airstrike: 3 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 38, name: 'Cahaya Spektral', gridSize: 9, rocks: 5, mines: 3, aiSkill: 0.84,
      goal: 'Karang rapat memperkecil ruang gerak kapal gesit. Kurung mereka dengan tembakan beruntun.',
      ammo: { sonar: 3, torpedo: 3, airstrike: 2 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 39, name: 'Gerbang Teluk', gridSize: 9, rocks: 4, mines: 4, aiSkill: 0.86,
      goal: 'Barisan depan Armada Hantu berjaga. Habisi seluruh kapal baja dan selamnya.',
      ammo: { sonar: 3, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Penjelajah Baja', 4, { armorCount: 1 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Kapal Pengacau', 2, { jammer: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 40, name: 'Armada Hantu', gridSize: 9, rocks: 4, mines: 4, aiSkill: 0.88,
      goal: 'BOS BABAK 4: Karamkan Kapal Induk Hantu dan dua kapal selam gesit pengawalnya!',
      ammo: { sonar: 3, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Induk Hantu', 4, { armorCount: 2, stealth: true, boss: true }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),

    /* ===== BABAK 5: SAMUDRA KAISAR (Lv 41-50, 9x9) ===== */
    makeLevel({
      level: 41, name: 'Batas Samudra', gridSize: 9, rocks: 4, mines: 4, aiSkill: 0.86,
      goal: 'Babak puncak 9x9! Semua rintangan dan sifat kapal aktif bersamaan di Samudra Kaisar.',
      ammo: { sonar: 3, torpedo: 3, airstrike: 2 },
      enemyFleet: [
        shipDef('Kapal Tempur', 4, { armorCount: 1 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Kapal Tempur', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 42, name: 'Panji Kaisar', gridSize: 9, rocks: 5, mines: 4, aiSkill: 0.87,
      goal: 'Tembus formasi karang dan pengacau radar dengan kombinasi Sonar, Torpedo, dan Udara.',
      ammo: { sonar: 3, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Tempur', 4, { armorCount: 1 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Kapal Tempur', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 43, name: 'Gelora Utara', gridSize: 9, rocks: 5, mines: 4, aiSkill: 0.88,
      goal: 'Dua kapal tempur berlapis baja menjaga arus utara. Gunakan Torpedo untuk jebol instan.',
      ammo: { sonar: 3, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Tempur I', 4, { armorCount: 1 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Korvet Baja', 3, { armorCount: 1 }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Kapal Tempur', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 44, name: 'Benteng Laut', gridSize: 9, rocks: 6, mines: 4, aiSkill: 0.89,
      goal: 'Enam batu karang dan empat ranjau menjaga armada elit. Bidik celah aman secara cermat.',
      ammo: { sonar: 3, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Tempur', 4, { armorCount: 2 }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
      playerFleet: [shipDef('Kapal Tempur', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 45, name: 'Formasi Laksamana', gridSize: 9, rocks: 5, mines: 5, aiSkill: 0.9,
      goal: 'Lima ranjau laut siap meledak berantai! Manfaatkan ledakan 3x3 untuk membuka peta.',
      ammo: { sonar: 3, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Tempur', 4, { armorCount: 1 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Kapal Pengacau', 2, { jammer: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
      ],
      playerFleet: [shipDef('Kapal Tempur', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 46, name: 'Samudra Merah', gridSize: 9, rocks: 5, mines: 5, aiSkill: 0.91,
      goal: 'AI memakai peta probabilitas tinggi. Jangan biarkan kombo tembakanmu putus!',
      ammo: { sonar: 3, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Tempur', 4, { armorCount: 2 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Kapal Tempur', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 47, name: 'Cincin Pengawal', gridSize: 9, rocks: 6, mines: 4, aiSkill: 0.92,
      goal: 'Pengawal inti Maharaja menyebar di empat sudut. Selesaikan dengan tembakan efisien.',
      ammo: { sonar: 4, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Tempur', 4, { armorCount: 2 }),
        shipDef('Kapal Pengacau', 3, { jammer: true, armorCount: 1 }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Kapal Tempur', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 48, name: 'Gelombang Baja', gridSize: 9, rocks: 5, mines: 5, aiSkill: 0.93,
      goal: 'Tiga kapal berlapis baja menghadang. Kumpulkan Energi Kombo untuk mengisi amunisi.',
      ammo: { sonar: 4, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Tempur', 4, { armorCount: 2 }),
        shipDef('Perusak Baja', 3, { armorCount: 1 }),
        shipDef('Korvet Baja', 3, { armorCount: 1 }),
        shipDef('Kapal Selam', 2, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [shipDef('Kapal Tempur', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 49, name: 'Gerbang Maharaja', gridSize: 9, rocks: 5, mines: 5, aiSkill: 0.94,
      goal: 'Pertahanan terakhir sebelum Maharaja! Tenggelamkan lima kapal elit di Samudra Kaisar.',
      ammo: { sonar: 4, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Tempur', 4, { armorCount: 2 }),
        shipDef('Kapal Pengacau', 3, { jammer: true, armorCount: 1 }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci Gesit', 2, { stealth: true }),
        shipDef('Sekoci Baja', 2, { armorCount: 1 }),
      ],
      playerFleet: [shipDef('Kapal Tempur', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci I', 2), shipDef('Sekoci II', 2)],
    }),
    makeLevel({
      level: 50, name: 'Kapal Induk Maharaja', gridSize: 9, rocks: 4, mines: 5, aiSkill: 0.95,
      goal: 'BOS AKHIR BABAK 5: Tenggelamkan Kapal Induk Maharaja 2x3 berlapis baja dan pengawalnya!',
      ammo: { sonar: 4, torpedo: 3, airstrike: 3 },
      enemyFleet: [
        shipDef('Kapal Induk Maharaja', 6, { shape: '2x3', armorCount: 2, boss: true }),
        shipDef('Kapal Pengacau', 3, { jammer: true }),
        shipDef('Kapal Selam', 3, { stealth: true }),
        shipDef('Sekoci', 2),
      ],
      playerFleet: [
        shipDef('Kapal Induk', 5),
        shipDef('Penjelajah', 4),
        shipDef('Perusak', 3),
        shipDef('Sekoci I', 2),
        shipDef('Sekoci II', 2),
      ],
    }),
  ];

  /* ---------- Penempatan Papan, Karang, Ranjau, & Kapal ---------- */
  function makeGrid(size, val) {
    const g = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) row.push(val);
      g.push(row);
    }
    return g;
  }

  function inBounds(size, r, c) {
    return r >= 0 && r < size && c >= 0 && c < size;
  }

  function buildBoard(size, fleetDefs, rockCount, mineCount, rng) {
    const rand = rng || Math.random;

    for (let attempt = 0; attempt < 60; attempt++) {
      const rocks = makeGrid(size, false);
      const mines = makeGrid(size, false);
      const shipGrid = makeGrid(size, -1); // id kapal atau -1
      const cellHp = makeGrid(size, 0);
      const ships = [];

      // 1. Letakkan batu karang (jauhi sudut penuh dan jangan sampai memutus papan)
      let placedRocks = 0;
      let rockGuard = 0;
      while (placedRocks < rockCount && rockGuard < 200) {
        rockGuard++;
        const r = Math.floor(rand() * size);
        const c = Math.floor(rand() * size);
        if (rocks[r][c]) continue;
        // Hindari 2 karang bersebelahan langsung agar lorong kapal tetap lega
        let adjRock = false;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (inBounds(size, r + dr, c + dc) && rocks[r + dr][c + dc]) adjRock = true;
          }
        }
        if (adjRock && rockGuard < 120) continue;
        rocks[r][c] = true;
        placedRocks++;
      }

      // 2. Letakkan semua kapal (urut dari terbesar agar selalu muat sah tanpa tumpang tindih)
      const order = fleetDefs.map((d, idx) => ({ d, idx })).sort((a, b) => b.d.len - a.d.len);
      let okAll = true;
      for (let k = 0; k < order.length; k++) {
        const { d, idx } = order[k];
        const candidates = [];
        if (d.shape === '2x3') {
          const shapes = [[2, 3], [3, 2]];
          for (let s = 0; s < shapes.length; s++) {
            const [h, w] = shapes[s];
            for (let r = 0; r <= size - h; r++) {
              for (let c = 0; c <= size - w; c++) {
                let clear = true;
                for (let dr = 0; dr < h && clear; dr++) {
                  for (let dc = 0; dc < w; dc++) {
                    if (rocks[r + dr][c + dc] || shipGrid[r + dr][c + dc] !== -1) {
                      clear = false;
                      break;
                    }
                  }
                }
                if (clear) candidates.push({ r, c, h, w, horiz: w >= h });
              }
            }
          }
        } else {
          for (let dir = 0; dir < 2; dir++) {
            const horiz = dir === 0;
            const h = horiz ? 1 : d.len;
            const w = horiz ? d.len : 1;
            for (let r = 0; r <= size - h; r++) {
              for (let c = 0; c <= size - w; c++) {
                let clear = true;
                for (let i = 0; i < d.len; i++) {
                  const rr = r + (horiz ? 0 : i);
                  const cc = c + (horiz ? i : 0);
                  if (rocks[rr][cc] || shipGrid[rr][cc] !== -1) {
                    clear = false;
                    break;
                  }
                }
                if (clear) candidates.push({ r, c, h, w, horiz });
              }
            }
          }
        }

        if (!candidates.length) {
          okAll = false;
          break;
        }
        const pick = candidates[Math.floor(rand() * candidates.length)];
        const cells = [];
        for (let dr = 0; dr < pick.h; dr++) {
          for (let dc = 0; dc < pick.w; dc++) {
            const rr = pick.r + dr;
            const cc = pick.c + dc;
            shipGrid[rr][cc] = idx;
            cellHp[rr][cc] = 1;
            cells.push({ r: rr, c: cc });
          }
        }

        // Pasang inti baja pada sel tengah kapal bila armorCount > 0
        const armorCells = [];
        if (d.armorCount > 0) {
          const mid = Math.floor(cells.length / 2);
          for (let a = 0; a < Math.min(d.armorCount, cells.length); a++) {
            const ci = (mid + a) % cells.length;
            const ac = cells[ci];
            cellHp[ac.r][ac.c] = 2;
            armorCells.push(ac.r + ',' + ac.c);
          }
        }

        ships[idx] = {
          id: idx,
          name: d.name,
          len: cells.length,
          shape: d.shape,
          r: pick.r,
          c: pick.c,
          h: pick.h,
          w: pick.w,
          horiz: pick.horiz,
          cells,
          armorCount: d.armorCount,
          jammer: d.jammer,
          stealth: d.stealth,
          boss: d.boss,
          damaged: false,
          sunk: false,
        };
      }

      if (!okAll) continue;

      // 3. Letakkan ranjau laut (hanya pada petak laut kosong, bukan kapal/karang)
      let placedMines = 0;
      let mineGuard = 0;
      while (placedMines < mineCount && mineGuard < 200) {
        mineGuard++;
        const r = Math.floor(rand() * size);
        const c = Math.floor(rand() * size);
        if (rocks[r][c] || shipGrid[r][c] !== -1 || mines[r][c]) continue;
        mines[r][c] = true;
        placedMines++;
      }

      return { size, rocks, mines, shipGrid, cellHp, ships };
    }
    throw new Error('Gagal menempatkan armada di papan ' + size + 'x' + size);
  }

  /* ---------- AI 100% ADIL: Hunt-and-Target + Peta Probabilitas Paritas ----------
     PENTING: Fungsi ini TIDAK PERNAH menerima atau membaca lokasi kapal tersembunyi!
     Hanya menerima `view` (unknown/miss/hit/cracked/sunk/rock) & daftar panjang kapal hidup + opsional sonarMarks. */
  function chooseFairShot(view, size, aliveLengths, skill, randFn, sonarMarks) {
    const rand = randFn || Math.random;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const shootable = (r, c) =>
      inBounds(size, r, c) && (view[r][c] === 'unknown' || view[r][c] === 'cracked');

    // 0. Prioritas tertinggi: sel 'cracked' (baja retak yang sudah pasti kapal!)
    const cracked = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (view[r][c] === 'cracked') cracked.push({ r, c });
      }
    }
    if (cracked.length > 0 && rand() < Math.max(0.55, skill)) {
      return cracked[Math.floor(rand() * cracked.length)];
    }

    // 1. Jika pemanggil (mis. shell.bot) punya hasil Sonar hijau 'ship', langsung kejar!
    if (sonarMarks && rand() < Math.max(0.5, skill)) {
      const pinged = [];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (sonarMarks[r][c] === 'ship' && shootable(r, c)) pinged.push({ r, c });
        }
      }
      if (pinged.length > 0) {
        return pinged[Math.floor(rand() * pinged.length)];
      }
    }

    // 2. MODE TARGET (Lacak): cari semua sel 'hit' aktif (belum tenggelam)
    const hits = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (view[r][c] === 'hit') hits.push({ r, c });
      }
    }

    if (hits.length > 0 && (skill >= 0.7 || rand() < 0.35 + skill * 0.9)) {
      // 2a. Cek apakah ada 2+ hit sejajar -> telusuri garis ujungnya!
      const lineTargets = [];
      const seenLine = new Set();
      for (let i = 0; i < hits.length; i++) {
        const a = hits[i];
        // Horizontal sejajar
        if (inBounds(size, a.r, a.c + 1) && view[a.r][a.c + 1] === 'hit') {
          let left = a.c - 1;
          while (inBounds(size, a.r, left) && view[a.r][left] === 'hit') left--;
          if (shootable(a.r, left)) {
            const k = a.r + ',' + left;
            if (!seenLine.has(k)) { seenLine.add(k); lineTargets.push({ r: a.r, c: left }); }
          }
          let right = a.c + 2;
          while (inBounds(size, a.r, right) && view[a.r][right] === 'hit') right++;
          if (shootable(a.r, right)) {
            const k = a.r + ',' + right;
            if (!seenLine.has(k)) { seenLine.add(k); lineTargets.push({ r: a.r, c: right }); }
          }
        }
        // Vertikal sejajar
        if (inBounds(size, a.r + 1, a.c) && view[a.r + 1][a.c] === 'hit') {
          let up = a.r - 1;
          while (inBounds(size, up, a.c) && view[up][a.c] === 'hit') up--;
          if (shootable(up, a.c)) {
            const k = up + ',' + a.c;
            if (!seenLine.has(k)) { seenLine.add(k); lineTargets.push({ r: up, c: a.c }); }
          }
          let down = a.r + 2;
          while (inBounds(size, down, a.c) && view[down][a.c] === 'hit') down++;
          if (shootable(down, a.c)) {
            const k = down + ',' + a.c;
            if (!seenLine.has(k)) { seenLine.add(k); lineTargets.push({ r: down, c: a.c }); }
          }
        }
      }
      if (lineTargets.length > 0) {
        return lineTargets[Math.floor(rand() * lineTargets.length)];
      }

      // 2b. Hit tunggal: beri bobot 4 tetangga ortogonal berdasarkan ruang terbuka di arah itu
      const adj = [];
      let bestAdjScore = -1;
      for (let i = 0; i < hits.length; i++) {
        const h = hits[i];
        for (let d = 0; d < 4; d++) {
          const nr = h.r + dirs[d][0];
          const nc = h.c + dirs[d][1];
          if (!shootable(nr, nc)) continue;
          if (sonarMarks && sonarMarks[nr][nc] === 'clear') continue;
          let space = 1;
          for (let step = 1; step <= 3; step++) {
            const sr = nr + dirs[d][0] * step;
            const sc = nc + dirs[d][1] * step;
            if (shootable(sr, sc) && !(sonarMarks && sonarMarks[sr][sc] === 'clear')) space++;
            else break;
          }
          adj.push({ r: nr, c: nc, w: space });
          if (space > bestAdjScore) bestAdjScore = space;
        }
      }
      if (adj.length > 0) {
        const top = skill >= 0.55 ? adj.filter((x) => x.w >= bestAdjScore) : adj;
        return top[Math.floor(rand() * top.length)];
      }
    }

    // 3. MODE HUNT (Berburu): Peta Probabilitas + Paritas Papan Catur
    const allUnknown = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (shootable(r, c)) allUnknown.push({ r, c });
      }
    }
    if (!allUnknown.length) return null;

    // Pada skill rendah, sebagian tembakan hunt bersifat acak murni agar ramah pemula
    if (rand() > skill) {
      const filtered = sonarMarks
        ? allUnknown.filter((p) => sonarMarks[p.r][p.c] !== 'clear')
        : allUnknown;
      const pool = filtered.length ? filtered : allUnknown;
      return pool[Math.floor(rand() * pool.length)];
    }

    const heat = makeGrid(size, 0);
    const lens = aliveLengths && aliveLengths.length ? aliveLengths : [2];
    const minLen = Math.max(2, Math.min.apply(null, lens));
    const canPlace = (r, c) => {
      if (!inBounds(size, r, c)) return false;
      const v = view[r][c];
      if (v === 'miss' || v === 'sunk' || v === 'rock') return false;
      if (sonarMarks && sonarMarks[r][c] === 'clear') return false;
      return true;
    };

    for (let li = 0; li < lens.length; li++) {
      const L = Math.min(lens[li], size);
      // Horizontal
      for (let r = 0; r < size; r++) {
        for (let c = 0; c <= size - L; c++) {
          let ok = true;
          for (let k = 0; k < L; k++) {
            if (!canPlace(r, c + k)) { ok = false; break; }
          }
          if (ok) {
            for (let k = 0; k < L; k++) {
              if (shootable(r, c + k)) heat[r][c + k] += 1;
            }
          }
        }
      }
      // Vertikal
      for (let c = 0; c < size; c++) {
        for (let r = 0; r <= size - L; r++) {
          let ok = true;
          for (let k = 0; k < L; k++) {
            if (!canPlace(r + k, c)) { ok = false; break; }
          }
          if (ok) {
            for (let k = 0; k < L; k++) {
              if (shootable(r + k, c)) heat[r + k][c] += 1;
            }
          }
        }
      }
    }

    let bestScore = -1;
    let bestList = [];
    for (let i = 0; i < allUnknown.length; i++) {
      const p = allUnknown[i];
      if (sonarMarks && sonarMarks[p.r][p.c] === 'clear' && allUnknown.some((q) => sonarMarks[q.r][q.c] !== 'clear')) {
        continue;
      }
      let sc = heat[p.r][p.c];
      // Bonus paritas papan catur agar tidak menembak sel berdekatan secara boros
      if ((p.r + p.c) % minLen === 0) sc += 1.5;
      if (sc > bestScore) {
        bestScore = sc;
        bestList = [p];
      } else if (sc === bestScore) {
        bestList.push(p);
      }
    }
    return bestList[Math.floor(rand() * bestList.length)] || allUnknown[0];
  }

  /* ---------- Mesin Permainan Murni (Diuji di Node Tanpa DOM/Canvas) ---------- */
  function createMatch(levelDef, onEvent, opts) {
    const o = opts || {};
    const fast = Boolean(o.fast);
    const emit = onEvent || function () {};
    const size = levelDef.gridSize;

    // Dalam duel kedua sisi memakai dua papan yang sama, dilihat dari arah berlawanan.
    const enemyBoard = o.other ? o.other.playerBoard : buildBoard(size, levelDef.enemyFleet, levelDef.rocks, levelDef.mines, o.rand);
    const playerBoard = o.other ? o.other.enemyBoard : buildBoard(size, levelDef.playerFleet, 0, 0, o.rand);

    function initView(board) {
      const v = makeGrid(size, 'unknown');
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (board.rocks[r][c]) v[r][c] = 'rock';
        }
      }
      return v;
    }

    const match = {
      duel: Boolean(o.duel),
      level: levelDef.level,
      chapter: levelDef.chapter,
      levelDef,
      size,
      enemyBoard,
      playerBoard,
      // Peta pandangan publik pemain atas laut lawan: unknown | miss | hit | cracked | sunk | rock
      playerView: o.other ? o.other.aiView : initView(enemyBoard),
      // Tanda sonar di peta lawan: null | 'ship' | 'clear' | 'jammed'
      sonarMarks: makeGrid(size, null),
      // Peta pandangan AI atas laut pemain (100% adil, hanya hasil tembakannya sendiri!)
      aiView: o.other ? o.other.playerView : initView(playerBoard),
      ammo: {
        sonar: levelDef.ammo.sonar,
        torpedo: levelDef.ammo.torpedo,
        airstrike: levelDef.ammo.airstrike,
      },
      weapon: 'cannon',
      torpedoDir: 'h', // 'h' atau 'v'
      cursor: { r: Math.floor(size / 2), c: Math.floor(size / 2) },
      phase: 'player', // 'player' | 'player_anim' | 'ai_wait' | 'ai_anim' | 'done'
      animTimer: 0,
      pendingAction: null,
      aiTimer: 0,
      startedShots: Boolean(o.duel), // Posisi kedua armada terkunci sejak awal duel.
      playerTurns: 0,
      shotsFired: 0,
      shotsHit: 0,
      combo: 0,
      maxCombo: 0,
      energy: 0,
      score: 0,
      stars: 0,
      done: false,
      result: '',
      statusText: 'Ketuk peta untuk menembak!',
      lastSonarScan: null,
    };

    function aliveEnemyShips() {
      return match.enemyBoard.ships.filter((s) => !s.sunk);
    }

    function alivePlayerShips() {
      return match.playerBoard.ships.filter((s) => !s.sunk);
    }

    function hasActiveJammer() {
      return match.enemyBoard.ships.some((s) => !s.sunk && s.jammer);
    }

    function playerHpStats() {
      let total = 0;
      let left = 0;
      for (let i = 0; i < match.playerBoard.ships.length; i++) {
        const s = match.playerBoard.ships[i];
        total += s.cells.length;
        for (let k = 0; k < s.cells.length; k++) {
          const cell = s.cells[k];
          if (match.playerBoard.cellHp[cell.r][cell.c] > 0) left++;
        }
      }
      return { total, left, ratio: total > 0 ? left / total : 0 };
    }

    function randomizePlayerFleet() {
      if (match.startedShots || match.done) return false;
      match.playerBoard = buildBoard(size, levelDef.playerFleet, 0, 0, Math.random);
      match.aiView = initView(match.playerBoard);
      match.statusText = 'Posisi armada diacak ulang!';
      emit('randomize', {});
      return true;
    }

    function selectWeapon(w) {
      if (match.done || (o.duel && match.phase !== 'player')) return false;
      if (w === 'torpedo' && match.weapon === 'torpedo') {
        match.torpedoDir = match.torpedoDir === 'h' ? 'v' : 'h';
        match.statusText = match.torpedoDir === 'h' ? 'Torpedo: arah mendatar (-)' : 'Torpedo: arah tegak (|)';
        emit('weapon', { weapon: 'torpedo', dir: match.torpedoDir });
        return true;
      }
      if (w !== 'cannon' && (match.ammo[w] || 0) <= 0) {
        emit('empty_weapon', { weapon: w });
        return false;
      }
      match.weapon = w;
      const meta = WEAPON_META[w];
      match.statusText = w === 'torpedo'
        ? 'Torpedo siap (' + (match.torpedoDir === 'h' ? 'Mendatar' : 'Tegak') + ')'
        : meta.name + ' aktif: ' + meta.desc;
      emit('weapon', { weapon: w, dir: match.torpedoDir });
      return true;
    }

    function toggleTorpedoDir() {
      if (o.duel && match.phase !== 'player') return;
      match.torpedoDir = match.torpedoDir === 'h' ? 'v' : 'h';
      if (match.weapon === 'torpedo') {
        match.statusText = match.torpedoDir === 'h' ? 'Torpedo: arah mendatar (-)' : 'Torpedo: arah tegak (|)';
      }
      emit('weapon', { weapon: match.weapon, dir: match.torpedoDir });
    }

    function grantComboAmmo() {
      // Isi ulang amunisi senjata khusus yang relevan dengan babak ini
      const pool = ['sonar'];
      if (match.level >= 3 || levelDef.ammo.torpedo > 0) pool.push('torpedo');
      if (match.level >= 21 || levelDef.ammo.airstrike > 0) pool.push('airstrike');
      pool.sort((a, b) => match.ammo[a] - match.ammo[b]);
      const chosen = pool[0];
      match.ammo[chosen] += 1;
      emit('ammo_gain', { weapon: chosen });
      return chosen;
    }

    function addEnergy(amount) {
      match.energy += amount;
      while (match.energy >= ENERGY_MAX) {
        match.energy -= ENERGY_MAX;
        grantComboAmmo();
      }
    }

    /* Terapkan 1 hantaman ke papan (bisa dipanggil untuk pemain -> lawan atau AI -> pemain). */
    function resolveCellImpact(board, view, r, c, damage, isPlayerAttack, out) {
      if (!inBounds(size, r, c)) return;
      if (board.rocks[r][c]) return;
      const cur = view[r][c];
      if (cur === 'miss' || cur === 'hit' || cur === 'sunk') return;

      // Cek ranjau laut (hanya ada di papan lawan)
      if (isPlayerAttack && board.mines[r][c]) {
        board.mines[r][c] = false;
        view[r][c] = 'miss';
        out.mines.push({ r, c });
        // Meledak 3x3!
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if ((dr !== 0 || dc !== 0) && inBounds(size, nr, nc)) {
              resolveCellImpact(board, view, nr, nc, 2, isPlayerAttack, out);
            }
          }
        }
        return;
      }

      const sid = board.shipGrid[r][c];
      if (sid === -1) {
        view[r][c] = 'miss';
        out.misses.push({ r, c });
        return;
      }

      const ship = board.ships[sid];
      ship.damaged = true;
      const beforeHp = board.cellHp[r][c];
      const afterHp = Math.max(0, beforeHp - damage);
      board.cellHp[r][c] = afterHp;

      if (afterHp > 0) {
        view[r][c] = 'cracked';
        out.cracks.push({ r, c, shipId: sid });
        return;
      }

      view[r][c] = 'hit';
      out.hits.push({ r, c, shipId: sid });

      // Cek apakah seluruh sel kapal ini sudah 0 HP -> TENGGELAM!
      let allDead = true;
      for (let i = 0; i < ship.cells.length; i++) {
        const sc = ship.cells[i];
        if (board.cellHp[sc.r][sc.c] > 0) {
          allDead = false;
          break;
        }
      }
      if (allDead && !ship.sunk) {
        ship.sunk = true;
        for (let i = 0; i < ship.cells.length; i++) {
          const sc = ship.cells[i];
          view[sc.r][sc.c] = 'sunk';
        }
        out.sunk.push(ship);
      }
    }

    /* Hitung jalur Torpedo yang pintar: pilih ujung (kiri/kanan atau atas/bawah) agar mencapai (r, c) bila bebas karang. */
    function computeTorpedoPath(r, c, dir) {
      const rocks = match.enemyBoard.rocks;
      const line = [];
      if (dir === 'h') {
        let leftBlocked = false;
        for (let x = 0; x <= c; x++) if (rocks[r][x]) leftBlocked = true;
        let rightBlocked = false;
        for (let x = size - 1; x >= c; x--) if (rocks[r][x]) rightBlocked = true;
        const fromRight = leftBlocked && !rightBlocked;
        if (!fromRight) {
          for (let x = 0; x < size; x++) line.push({ r, c: x });
        } else {
          for (let x = size - 1; x >= 0; x--) line.push({ r, c: x });
        }
        return { line, fromEnd: fromRight ? 'right' : 'left' };
      } else {
        let topBlocked = false;
        for (let y = 0; y <= r; y++) if (rocks[y][c]) topBlocked = true;
        let botBlocked = false;
        for (let y = size - 1; y >= r; y--) if (rocks[y][c]) botBlocked = true;
        const fromBottom = topBlocked && !botBlocked;
        if (!fromBottom) {
          for (let y = 0; y < size; y++) line.push({ r: y, c });
        } else {
          for (let y = size - 1; y >= 0; y--) line.push({ r: y, c });
        }
        return { line, fromEnd: fromBottom ? 'bottom' : 'top' };
      }
    }

    /* Gerakkan kapal selam/gesit (Babak 4 & 5) yang belum pernah kena setelah kelipatan 4 giliran. */
    function tryStealthShift() {
      if (match.playerTurns <= 0 || match.playerTurns % 4 !== 0) return [];
      const shifted = [];
      const b = match.enemyBoard;
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

      for (let i = 0; i < b.ships.length; i++) {
        const s = b.ships[i];
        if (!s.stealth || s.sunk || s.damaged) continue;

        const validDirs = [];
        for (let d = 0; d < dirs.length; d++) {
          const [dr, dc] = dirs[d];
          let ok = true;
          for (let k = 0; k < s.cells.length; k++) {
            const nr = s.cells[k].r + dr;
            const nc = s.cells[k].c + dc;
            if (!inBounds(size, nr, nc)) { ok = false; break; }
            if (b.rocks[nr][nc] || b.mines[nr][nc]) { ok = false; break; }
            if (match.playerView[nr][nc] !== 'unknown') { ok = false; break; }
            // Petak yang sudah dinyatakan kosong oleh Sonar tetap kosong, supaya tandanya tidak menyesatkan
            if (match.sonarMarks[nr][nc] === 'clear') { ok = false; break; }
            const occ = b.shipGrid[nr][nc];
            if (occ !== -1 && occ !== s.id) { ok = false; break; }
          }
          if (ok) validDirs.push([dr, dc]);
        }
        if (!validDirs.length) continue;

        const [dr, dc] = validDirs[Math.floor(Math.random() * validDirs.length)];
        // Hapus posisi lama di shipGrid & simpan HP lama
        const oldHps = s.cells.map((cell) => b.cellHp[cell.r][cell.c]);
        for (let k = 0; k < s.cells.length; k++) {
          const cell = s.cells[k];
          b.shipGrid[cell.r][cell.c] = -1;
          b.cellHp[cell.r][cell.c] = 0;
          if (match.sonarMarks[cell.r][cell.c] === 'ship') match.sonarMarks[cell.r][cell.c] = null;
        }
        s.r += dr;
        s.c += dc;
        s.cells = s.cells.map((cell) => ({ r: cell.r + dr, c: cell.c + dc }));
        for (let k = 0; k < s.cells.length; k++) {
          const cell = s.cells[k];
          b.shipGrid[cell.r][cell.c] = s.id;
          b.cellHp[cell.r][cell.c] = oldHps[k];
        }
        shifted.push(s.id);
      }
      return shifted;
    }

    function executeSonar(r, c) {
      if (match.ammo.sonar <= 0) return false;
      // Area yang sudah terbuka semua tidak menghabiskan stok Sonar
      let hidden = false;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!inBounds(size, r + dr, c + dc)) continue;
          const v = match.playerView[r + dr][c + dc];
          if (v === 'unknown' || v === 'cracked') hidden = true;
        }
      }
      if (!hidden) {
        match.statusText = 'Area ini sudah terbuka. Pilih petak lain.';
        return false;
      }
      match.ammo.sonar -= 1;
      match.startedShots = true;

      let detected = 0;
      const unknownCells = [];
      const scanned = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(size, nr, nc)) continue;
          scanned.push({ r: nr, c: nc });
          if (match.enemyBoard.rocks[nr][nc]) continue;
          const v = match.playerView[nr][nc];
          if (v === 'unknown' || v === 'cracked') {
            unknownCells.push({ r: nr, c: nc });
            const hasShip = match.enemyBoard.shipGrid[nr][nc] !== -1 && match.enemyBoard.cellHp[nr][nc] > 0;
            if (hasShip) {
              detected++;
              match.sonarMarks[nr][nc] = 'ship';
            } else {
              match.sonarMarks[nr][nc] = 'clear';
            }
          }
        }
      }

      let jammed = false;
      if (hasActiveJammer() && unknownCells.length > 0) {
        const pick = unknownCells[Math.floor(Math.random() * unknownCells.length)];
        match.sonarMarks[pick.r][pick.c] = 'jammed';
        jammed = true;
      }

      match.lastSonarScan = { r, c, count: detected, jammed, cells: scanned };
      match.statusText = jammed
        ? 'Sonar: ' + detected + ' sinyal (1 petak diganggu Pengacau!)'
        : detected > 0
          ? 'Sonar: ' + detected + ' sinyal kapal terdeteksi! Tembak!'
          : 'Sonar: area 3x3 kosong! Bidik sektor lain.';

      // Otomatis kembali ke Meriam agar pemain langsung siap menembak sinyal
      match.weapon = 'cannon';
      emit('sonar', { r, c, detected, jammed, cells: scanned });
      return true;
    }

    function applyPlayerAttack(action) {
      const { weapon, r, c, dir } = action;
      const out = { weapon, r, c, dir, hits: [], cracks: [], misses: [], mines: [], sunk: [], path: [], hitRock: null };

      if (weapon === 'cannon') {
        match.shotsFired += 1;
        resolveCellImpact(match.enemyBoard, match.playerView, r, c, 1, true, out);
      } else if (weapon === 'torpedo') {
        match.shotsFired += 1;
        const { line } = computeTorpedoPath(r, c, dir);
        for (let i = 0; i < line.length; i++) {
          const pt = line[i];
          out.path.push(pt);
          if (match.enemyBoard.rocks[pt.r][pt.c]) {
            out.hitRock = pt;
            break;
          }
          const v = match.playerView[pt.r][pt.c];
          if (v === 'miss' || v === 'sunk' || v === 'hit') continue;

          if (match.enemyBoard.mines[pt.r][pt.c]) {
            resolveCellImpact(match.enemyBoard, match.playerView, pt.r, pt.c, 2, true, out);
            break;
          }
          const sid = match.enemyBoard.shipGrid[pt.r][pt.c];
          if (sid !== -1 && match.enemyBoard.cellHp[pt.r][pt.c] > 0) {
            // Hantaman keras menembus baja!
            resolveCellImpact(match.enemyBoard, match.playerView, pt.r, pt.c, 2, true, out);
            // Terjang 1 petak berikutnya jika kapal sama sejajar lintasan
            if (i + 1 < line.length) {
              const nxt = line[i + 1];
              if (!match.enemyBoard.rocks[nxt.r][nxt.c] && match.enemyBoard.shipGrid[nxt.r][nxt.c] === sid && match.enemyBoard.cellHp[nxt.r][nxt.c] > 0) {
                out.path.push(nxt);
                resolveCellImpact(match.enemyBoard, match.playerView, nxt.r, nxt.c, 2, true, out);
              }
            }
            break;
          }
          // Petak laut kosong tersapu terbuka
          resolveCellImpact(match.enemyBoard, match.playerView, pt.r, pt.c, 1, true, out);
        }
      } else if (weapon === 'airstrike') {
        match.shotsFired += 1;
        const offsets = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let i = 0; i < offsets.length; i++) {
          const nr = r + offsets[i][0];
          const nc = c + offsets[i][1];
          if (!inBounds(size, nr, nc) || match.enemyBoard.rocks[nr][nc]) continue;
          const dmg = i === 0 ? 2 : 1;
          resolveCellImpact(match.enemyBoard, match.playerView, nr, nc, dmg, true, out);
        }
      }

      // Hapus tanda sonar pada sel yang sudah terbuka
      for (let rr = 0; rr < size; rr++) {
        for (let cc = 0; cc < size; cc++) {
          if (match.playerView[rr][cc] !== 'unknown' && match.playerView[rr][cc] !== 'cracked') {
            match.sonarMarks[rr][cc] = null;
          }
        }
      }

      // Hitung skor, kombo, dan energi
      const landed = out.hits.length + out.cracks.length;
      if (landed > 0) {
        match.shotsHit += 1;
        match.combo += 1;
        if (match.combo > match.maxCombo) match.maxCombo = match.combo;
        const comboBonus = Math.min(match.combo - 1, 5) * 20;
        const hitPts = out.hits.length * 65 + out.cracks.length * 45 + comboBonus;
        match.score += hitPts;
        addEnergy(out.hits.length + out.cracks.length);
      } else {
        match.combo = 0;
      }

      if (out.mines.length > 0) {
        match.score += out.mines.length * 40 + (out.hits.length > 0 ? 80 : 0);
      }

      for (let i = 0; i < out.sunk.length; i++) {
        const sh = out.sunk[i];
        match.score += sh.boss ? 280 : 150;
        addEnergy(2);
      }

      match.playerTurns += 1;

      // Status teks informatif
      if (out.sunk.length > 0) {
        match.statusText = 'TENGGELAM! ' + out.sunk[0].name + ' lawan karam!';
      } else if (out.mines.length > 0) {
        match.statusText = 'DUAR! Ranjau 3x3 meledak' + (out.hits.length ? ' menghantam kapal!' : '!');
      } else if (out.cracks.length > 0) {
        match.statusText = 'BAJA RETAK! Tembak sekali lagi untuk jebol!';
      } else if (out.hits.length > 0) {
        match.statusText = match.combo >= 2 ? 'KENA! Kombo x' + match.combo + '!' : 'KENA! Lanjutkan pelacakan!';
      } else {
        match.statusText = weapon === 'torpedo' && out.hitRock
          ? 'Torpedo terhenti di batu karang!'
          : 'Meleset! Giliran armada lawan membalas.';
      }

      // Kembalikan senjata ke Meriam bila stok senjata khusus habis
      if (match.weapon !== 'cannon' && (match.ammo[match.weapon] || 0) <= 0) {
        match.weapon = 'cannon';
      }

      if (o.duel) {
        match.phase = 'wait';
        emit('player_resolve', out);
        return out;
      }
      emit('player_resolve', out);

      // Cek kemenangan pemain
      if (aliveEnemyShips().length === 0) {
        finishMatch('win');
        return out;
      }

      // Cek pergerakan Kapal Gesit (Babak 4 & 5)
      const shifted = tryStealthShift();
      if (shifted.length > 0) {
        match.statusText = 'Awas! Kapal Gesit menyelam bergeser 1 petak!';
        emit('stealth_move', { count: shifted.length });
      }

      // Pindah ke giliran balas AI
      if (fast) {
        runAiTurn();
      } else {
        match.phase = 'ai_wait';
        match.aiTimer = 0.28;
      }
      return out;
    }

    function fireAt(r, c) {
      if (match.done || match.phase !== 'player') return false;
      if (!Number.isInteger(r) || !Number.isInteger(c) || !inBounds(size, r, c)) return false;

      match.cursor = { r, c };
      const w = match.weapon;

      if (w === 'sonar') {
        return executeSonar(r, c);
      }

      if (w === 'cannon') {
        const v = match.playerView[r][c];
        if (v !== 'unknown' && v !== 'cracked') return false;
      } else if (w === 'torpedo') {
        if (match.ammo.torpedo <= 0) return false;
        const { line } = computeTorpedoPath(r, c, match.torpedoDir);
        let hasTarget = false;
        for (let i = 0; i < line.length; i++) {
          const pt = line[i];
          if (match.enemyBoard.rocks[pt.r][pt.c]) break;
          const v = match.playerView[pt.r][pt.c];
          if (v === 'unknown' || v === 'cracked') { hasTarget = true; break; }
        }
        if (!hasTarget) return false;
        match.ammo.torpedo -= 1;
      } else if (w === 'airstrike') {
        if (match.ammo.airstrike <= 0) return false;
        const offsets = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
        let hasValid = false;
        for (let i = 0; i < offsets.length; i++) {
          const nr = r + offsets[i][0];
          const nc = c + offsets[i][1];
          if (inBounds(size, nr, nc) && !match.enemyBoard.rocks[nr][nc]) {
            const v = match.playerView[nr][nc];
            if (v === 'unknown' || v === 'cracked') { hasValid = true; break; }
          }
        }
        if (!hasValid) return false;
        match.ammo.airstrike -= 1;
      }

      match.startedShots = true;
      const action = { weapon: w, r, c, dir: match.torpedoDir };
      if (fast) {
        applyPlayerAttack(action);
      } else {
        match.pendingAction = action;
        match.phase = 'player_anim';
        match.animTimer = w === 'airstrike' ? 0.5 : w === 'torpedo' ? 0.36 : 0.24;
        emit('player_launch', action);
      }
      return true;
    }

    function runAiTurn() {
      if (match.done) return null;
      const aliveLens = alivePlayerShips().map((s) => s.len);
      // 100% ADIL: hanya memberi aiView, size, aliveLens, aiSkill, Math.random!
      const target = chooseFairShot(match.aiView, size, aliveLens, levelDef.aiSkill, Math.random, null);
      if (!target) {
        match.phase = 'player';
        return null;
      }

      if (fast) {
        return resolveAiAttack(target);
      }
      match.pendingAction = { weapon: 'ai_cannon', r: target.r, c: target.c };
      match.phase = 'ai_anim';
      match.animTimer = 0.24;
      emit('ai_launch', target);
      return target;
    }

    function resolveAiAttack(target) {
      const out = { r: target.r, c: target.c, hits: [], cracks: [], misses: [], mines: [], sunk: [] };
      resolveCellImpact(match.playerBoard, match.aiView, target.r, target.c, 1, false, out);

      if (out.sunk.length > 0) {
        match.statusText = 'Lawan menenggelamkan ' + out.sunk[0].name + ' milikmu!';
      } else if (out.hits.length > 0) {
        match.statusText = 'Awas! Armada kita terkena tembakan lawan!';
      } else {
        match.statusText = 'Tembakan lawan meleset! Giliranmu menyerang!';
      }

      emit('ai_resolve', out);

      if (alivePlayerShips().length === 0) {
        finishMatch('lose');
        return out;
      }

      match.phase = 'player';
      return out;
    }

    function finishMatch(result) {
      if (match.done) return;
      match.done = true;
      match.phase = 'done';
      match.result = result;

      const hp = playerHpStats();
      const acc = match.shotsFired > 0 ? match.shotsHit / match.shotsFired : 0;

      if (result === 'win') {
        const winBonus = 300 + match.chapter * 50;
        const hpBonus = Math.round(hp.ratio * 450);
        const accBonus = Math.round(acc * 300);
        match.score += winBonus + hpBonus + accBonus;

        const sunkOwn = match.playerBoard.ships.filter((s) => s.sunk).length;
        if (hp.ratio >= 0.65 && (acc >= 0.4 || sunkOwn <= 1)) {
          match.stars = 3;
        } else if (hp.ratio >= 0.45 || acc >= 0.42) {
          match.stars = 2;
        } else {
          match.stars = 1;
        }
        match.statusText = 'MENANG! Semua armada lawan berhasil ditenggelamkan!';
      } else {
        match.stars = 0;
        match.statusText = 'Armada kita karam. Susun taktik baru dan balas!';
      }

      emit('end', {
        result,
        score: match.score,
        stars: match.stars,
        turns: match.playerTurns,
        accuracy: acc,
        hpRatio: hp.ratio,
      });
    }

    /* Bot pintar yang 100% ADIL untuk pemain (dipakai shell.bot & uji simulasi 50 level). */
    function choosePlayerBotAction(skill, randFn, useSpecials) {
      const rand = randFn || Math.random;
      const aliveLens = aliveEnemyShips().map((s) => s.len);

      // 1. Cek apakah ada sinyal sonar hijau yang belum ditembak
      const pinged = [];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (match.sonarMarks[r][c] === 'ship' && (match.playerView[r][c] === 'unknown' || match.playerView[r][c] === 'cracked')) {
            pinged.push({ r, c });
          }
        }
      }

      // 2. Pakai Sonar gratis giliran di area paling banyak kabut (bila stok ada & belum ada target pasti)
      const hasActiveHit = (() => {
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (match.playerView[r][c] === 'hit' || match.playerView[r][c] === 'cracked') return true;
          }
        }
        return false;
      })();

      if (useSpecials && match.ammo.sonar > 0 && !hasActiveHit && pinged.length === 0 && rand() < Math.max(0.7, skill)) {
        let bestS = null;
        let bestUnk = -1;
        for (let r = 1; r < size - 1; r++) {
          for (let c = 1; c < size - 1; c++) {
            let unk = 0;
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                if (match.playerView[r + dr][c + dc] === 'unknown' && !match.sonarMarks[r + dr][c + dc]) unk++;
              }
            }
            if (unk > bestUnk) {
              bestUnk = unk;
              bestS = { r, c };
            }
          }
        }
        if (bestS && bestUnk >= 5) {
          return { weapon: 'sonar', r: bestS.r, c: bestS.c, dir: 'h' };
        }
      }

      // 3. Pakai Serangan Udara (+) saat ada cluster kabut padat atau di sekitar hit/sonar
      if (useSpecials && match.ammo.airstrike > 0 && rand() < skill * 0.7) {
        let bestA = null;
        let bestVal = -1;
        const offs = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (match.enemyBoard.rocks[r][c]) continue;
            let val = 0;
            let unk = 0;
            for (let i = 0; i < offs.length; i++) {
              const nr = r + offs[i][0];
              const nc = c + offs[i][1];
              if (!inBounds(size, nr, nc) || match.enemyBoard.rocks[nr][nc]) continue;
              const v = match.playerView[nr][nc];
              if (v === 'unknown') {
                unk++;
                val += match.sonarMarks[nr][nc] === 'ship' ? 6 : match.sonarMarks[nr][nc] === 'clear' ? 0 : 1.5;
              } else if (v === 'cracked') {
                unk++;
                val += 5;
              } else if (v === 'hit') {
                val += 2;
              }
            }
            if (unk >= 3 && val > bestVal) {
              bestVal = val;
              bestA = { r, c };
            }
          }
        }
        if (bestA && bestVal >= 6.5) {
          return { weapon: 'airstrike', r: bestA.r, c: bestA.c, dir: 'h' };
        }
      }

      // 4. Pakai Torpedo di baris/kolom terbuka yang panjang atau mengandung sinyal sonar/cracked
      if (useSpecials && match.ammo.torpedo > 0 && rand() < skill * 0.7) {
        let bestT = null;
        let bestVal = -1;
        const dirs = ['h', 'v'];
        for (let di = 0; di < 2; di++) {
          const dir = dirs[di];
          for (let idx = 0; idx < size; idx++) {
            const rr = dir === 'h' ? idx : Math.floor(size / 2);
            const cc = dir === 'h' ? Math.floor(size / 2) : idx;
            const { line } = computeTorpedoPath(rr, cc, dir);
            let val = 0;
            let hasT = false;
            for (let k = 0; k < line.length; k++) {
              const pt = line[k];
              if (match.enemyBoard.rocks[pt.r][pt.c]) break;
              const v = match.playerView[pt.r][pt.c];
              if (v === 'unknown' || v === 'cracked') {
                hasT = true;
                val += v === 'cracked' ? 6 : match.sonarMarks[pt.r][pt.c] === 'ship' ? 5 : 1;
              }
            }
            if (hasT && val > bestVal) {
              bestVal = val;
              bestT = { r: rr, c: cc, dir };
            }
          }
        }
        if (bestT && bestVal >= 5) {
          return { weapon: 'torpedo', r: bestT.r, c: bestT.c, dir: bestT.dir };
        }
      }

      // 5. Tembakan Meriam adil memakai chooseFairShot
      const shot = chooseFairShot(match.playerView, size, aliveLens, skill, rand, match.sonarMarks);
      if (!shot) return null;
      return { weapon: 'cannon', r: shot.r, c: shot.c, dir: 'h' };
    }

    function update(dt) {
      if (match.done) return;

      if (match.phase === 'player_anim') {
        match.animTimer -= dt;
        if (match.animTimer <= 0 && match.pendingAction) {
          const act = match.pendingAction;
          match.pendingAction = null;
          applyPlayerAttack(act);
        }
        return;
      }

      if (match.phase === 'ai_wait') {
        match.aiTimer -= dt;
        if (match.aiTimer <= 0) {
          runAiTurn();
        }
        return;
      }

      if (match.phase === 'ai_anim') {
        match.animTimer -= dt;
        if (match.animTimer <= 0 && match.pendingAction) {
          const act = match.pendingAction;
          match.pendingAction = null;
          resolveAiAttack(act);
        }
      }
    }

    match.aliveEnemyShips = aliveEnemyShips;
    match.alivePlayerShips = alivePlayerShips;
    match.hasActiveJammer = hasActiveJammer;
    match.playerHpStats = playerHpStats;
    match.randomizePlayerFleet = randomizePlayerFleet;
    match.selectWeapon = selectWeapon;
    match.toggleTorpedoDir = toggleTorpedoDir;
    match.computeTorpedoPath = computeTorpedoPath;
    match.fireAt = fireAt;
    match.choosePlayerBotAction = choosePlayerBotAction;
    match.update = update;
    return match;
  }

  /* Duel satu lawan satu. Satu paket per giliran, sesudah tembakan mengenai sasaran.
     Sonar tidak mengakhiri giliran. Hanya jumlah pemakaian yang diperlukan untuk
     menghitung sisa amunisi, titik pemindaian dan hasilnya tetap milik penembak. */
  function createSeaDuel({ seed, first, rand, skill, publish }, emit) {
    const fleet = [shipDef('Penjelajah', 4), shipDef('Perusak', 3), shipDef('Korvet', 3), shipDef('Sekoci', 2)];
    const def = {
      gridSize: 8, playerFleet: fleet, enemyFleet: fleet, rocks: 0, mines: 0,
      ammo: { sonar: 2, torpedo: 2, airstrike: 1 },
    };
    const a = createMatch(def, (name, data) => event(first, name, data), { duel: true, rand });
    const b = createMatch(def, (name, data) => event(!first, name, data), { duel: true, other: a });
    const me = first ? a : b;
    const foe = first ? b : a;
    b.phase = 'wait';
    me.statusText = first ? 'Giliranmu! Bidik armada lawan.' : 'Menunggu tembakan lawan.';
    let turn = 1;
    let scans = 0;
    let delay = 0;

    function event(local, name, data) {
      if (name !== 'player_resolve') {
        if (local) {
          if (name === 'sonar') scans++;
          emit(name, data);
        } else if (name === 'player_launch') {
          me.statusText = 'Lawan menembakkan ' + WEAPON_META[data.weapon].name + '!';
          emit('ai_launch', data);
        }
        return;
      }

      const target = local ? foe : me;
      const last = target.alivePlayerShips().length === 0;
      const number = turn++;
      if (last) {
        me.done = foe.done = true;
        me.phase = foe.phase = 'done';
        me.result = local ? 'win' : 'lose';
      } else {
        target.phase = 'player';
        delay = 0.6;
      }
      if (local) {
        emit(name, data);
        if (publish) {
          const { weapon, dir, r, c } = data;
          publish({ seed, turn: number, weapon, dir, r, c, scans });
        }
        scans = 0;
      } else {
        const hit = data.hits[0] || data.misses[0];
        const effect = data.sunk.length ? data.sunk[0].name + ' kamu karam!'
          : data.hits.length ? data.hits.length + ' petak terkena!' : 'Meleset!';
        me.statusText = WEAPON_META[data.weapon].name + ' lawan di ' + COL_LABELS[data.c] + (data.r + 1) + '. ' + effect;
        emit('ai_resolve', { ...data, r: hit.r, c: hit.c });
      }
      if (last) emit('end', { result: me.result });
    }

    // Musuh baru bisa mengirim giliran berikutnya sesudah menerima balasan kita.
    me.receive = (packet) => {
      if (!publish || foe.phase !== 'player' || !packet || packet.seed !== seed || packet.turn !== turn) return;
      const { weapon, dir, r, c, scans: used } = packet;
      if (!['cannon', 'torpedo', 'airstrike'].includes(weapon) || (dir !== 'h' && dir !== 'v')) return;
      if (!Number.isInteger(used) || used < 0 || used > foe.ammo.sonar) return;
      foe.weapon = weapon;
      foe.torpedoDir = dir;
      if (foe.fireAt(r, c)) foe.ammo.sonar -= used;
    };

    const updateMe = me.update;
    me.update = (dt) => {
      if (me.done) return;
      if (me.phase !== 'wait') return updateMe(dt);
      if (foe.phase === 'player_anim') return foe.update(dt);
      if (publish) return;
      delay -= dt;
      if (delay > 0) return;
      delay = 0.45;
      const ability = skill === 'easy' ? 0.3 : skill === 'hard' ? 0.97 : 0.7;
      const shot = foe.choosePlayerBotAction(ability, rand, skill !== 'easy' || rand() < 0.35);
      if (shot) {
        foe.weapon = shot.weapon;
        foe.torpedoDir = shot.dir;
        foe.fireAt(shot.r, shot.c);
      }
    };
    return me;
  }

  /* ---------- Antarmuka ---------- */
  if (typeof window === 'undefined' || !window.Supis || !window.Supis.mount) return;

  const Supis = window.Supis;
  const { sound, skins } = Supis;

  if (sound && sound.define) {
    sound.define({
      'pl-cannon':  [['noise', 900, 180, 0.14, 0.42, 0], ['triangle', 220, 75, 0.15, 0.3, 0]],
      'pl-splash':  [['noise', 1800, 520, 0.18, 0.3, 0], ['sine', 340, 180, 0.12, 0.16, 0.03]],
      'pl-hit':     [['noise', 1500, 160, 0.24, 0.5, 0], ['sawtooth', 260, 72, 0.22, 0.26, 0]],
      'pl-armor':   [['triangle', 880, 520, 0.09, 0.28, 0], ['noise', 3400, 1400, 0.1, 0.28, 0]],
      'pl-sunk':    [['noise', 1900, 90, 0.46, 0.58, 0], ['triangle', 200, 45, 0.42, 0.36, 0], ['square', 523, 784, 0.16, 0.14, 0.16]],
      'pl-sonar':   [['sine', 1240, 1240, 0.28, 0.22, 0], ['sine', 1860, 1860, 0.18, 0.12, 0.14]],
      'pl-torpedo': [['noise', 650, 1400, 0.24, 0.32, 0], ['triangle', 160, 320, 0.22, 0.24, 0]],
      'pl-air':     [['noise', 420, 1900, 0.38, 0.34, 0], ['sawtooth', 140, 260, 0.3, 0.16, 0]],
      'pl-mine':    [['noise', 2200, 75, 0.55, 0.62, 0], ['triangle', 180, 36, 0.5, 0.38, 0]],
      'pl-stealth': [['sine', 420, 210, 0.22, 0.2, 0], ['noise', 800, 320, 0.18, 0.18, 0]],
      'pl-ammo':    [['triangle', 659, 880, 0.08, 0.22, 0], ['sine', 1047, 1319, 0.16, 0.2, 0.07]],
    });
  }

  // PRNG visual terpisah agar efek/partikel TIDAK pernah mengganggu Math.random() gameplay!
  let fxSeed = 0x2f81b4c7;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  let match = null;
  let particles = [];
  let floaters = [];
  let rings = [];
  let projectiles = [];
  let planes = [];
  let sonarWaves = [];
  let shake = 0;
  let hoverCell = null;
  let seaCache = null;
  let seaCacheKey = '';

  function currentSkin() {
    return skins.data('perang-laut');
  }

  function cellRect(r, c) {
    const cs = BOARD_SIZE / (match ? match.size : 7);
    return {
      x: BOARD_X + c * cs,
      y: BOARD_Y + r * cs,
      s: cs,
      cx: BOARD_X + (c + 0.5) * cs,
      cy: BOARD_Y + (r + 0.5) * cs,
    };
  }

  function miniCellRect(r, c) {
    const cs = MINI_GRID.size / (match ? match.size : 7);
    return {
      x: MINI_GRID.x + c * cs,
      y: MINI_GRID.y + r * cs,
      s: cs,
      cx: MINI_GRID.x + (c + 0.5) * cs,
      cy: MINI_GRID.y + (r + 0.5) * cs,
    };
  }

  function addFloater(x, y, text, color, size) {
    floaters.push({ x, y, text, color: color || '#fff7d6', size: size || 16, life: 0.9, maxLife: 0.9 });
  }

  function addRing(x, y, maxR, color, dur) {
    if (Supis.reducedMotion) return;
    rings.push({ x, y, r: 6, maxR: maxR || 46, color: color || '#ffffff', life: dur || 0.42, maxLife: dur || 0.42 });
  }

  function trimParticles() {
    if (particles.length > 96) particles.splice(0, particles.length - 96);
  }

  function handleMatchEvent(name, data) {
    const sk = currentSkin();
    const th = sk.theme;

    if (name === 'randomize') {
      sound.play('click');
      addRing(MINI_BOX.x + MINI_BOX.w * 0.5, MINI_BOX.y + MINI_BOX.h * 0.5, 68, th.radar, 0.35);
      addFloater(MINI_BOX.x + MINI_BOX.w * 0.5, MINI_BOX.y + 18, 'ARMADA DIACAK!', '#ffe07d', 13);
    } else if (name === 'weapon') {
      sound.play('click', data.weapon === 'cannon' ? 0.95 : 1.15);
    } else if (name === 'empty_weapon') {
      sound.play('error');
    } else if (name === 'ammo_gain') {
      sound.play('pl-ammo');
      const m = WEAPON_META[data.weapon];
      addFloater(W * 0.5, STATUS_BOX.y - 6, '+1 ' + m.name.toUpperCase() + '!', '#5cf2be', 16);
    } else if (name === 'sonar') {
      sound.play('pl-sonar');
      const p = cellRect(data.r, data.c);
      sonarWaves.push({ x: p.cx, y: p.cy, maxR: p.s * 2.15, life: 0.72, maxLife: 0.72, color: th.radar });
      if (!Supis.reducedMotion) {
        sk.spawnFx(particles, p.cx, p.cy, 'sonar', fxRand);
        trimParticles();
      }
      addFloater(p.cx, p.cy - 10, 'SONAR: ' + data.detected + (data.jammed ? '?' : ''), th.radar, 17);
    } else if (name === 'player_launch') {
      const p = cellRect(data.r, data.c);
      if (data.weapon === 'cannon') {
        sound.play('pl-cannon');
        projectiles.push({
          kind: 'cannon',
          sx: MINI_BOX.x + MINI_BOX.w * 0.5,
          sy: MINI_BOX.y + 10,
          tx: p.cx,
          ty: p.cy,
          t: 0,
          dur: 0.24,
        });
      } else if (data.weapon === 'torpedo') {
        sound.play('pl-torpedo');
        const info = match.computeTorpedoPath(data.r, data.c, data.dir);
        const first = cellRect(info.line[0].r, info.line[0].c);
        const last = cellRect(info.line[info.line.length - 1].r, info.line[info.line.length - 1].c);
        projectiles.push({
          kind: 'torpedo',
          sx: first.cx,
          sy: first.cy,
          tx: last.cx,
          ty: last.cy,
          t: 0,
          dur: 0.36,
        });
      } else if (data.weapon === 'airstrike') {
        sound.play('pl-air');
        planes.push({
          sx: BOARD_X - 40,
          sy: p.cy + 80,
          tx: BOARD_X + BOARD_SIZE + 50,
          ty: p.cy - 80,
          t: 0,
          dur: 0.65,
        });
      }
    } else if (name === 'player_resolve') {
      if (data.mines.length > 0) {
        sound.play('pl-mine');
        if (!Supis.reducedMotion) shake = 10;
        for (let i = 0; i < data.mines.length; i++) {
          const mp = cellRect(data.mines[i].r, data.mines[i].c);
          addRing(mp.cx, mp.cy, mp.s * 1.9, '#ff6b4a', 0.5);
          if (!Supis.reducedMotion) sk.spawnFx(particles, mp.cx, mp.cy, 'mine', fxRand);
          addFloater(mp.cx, mp.cy - 10, 'RANJAU 3x3!', '#ff9642', 17);
        }
      }
      for (let i = 0; i < data.misses.length; i++) {
        const mp = cellRect(data.misses[i].r, data.misses[i].c);
        if (i === 0 && data.hits.length === 0 && data.cracks.length === 0 && data.mines.length === 0) {
          sound.play('pl-splash');
        }
        if (i < 4) {
          addRing(mp.cx, mp.cy, mp.s * 0.58, '#b3eeff', 0.38);
          if (!Supis.reducedMotion) sk.spawnFx(particles, mp.cx, mp.cy, 'miss', fxRand);
        }
      }
      for (let i = 0; i < data.cracks.length; i++) {
        const cp = cellRect(data.cracks[i].r, data.cracks[i].c);
        sound.play('pl-armor');
        addRing(cp.cx, cp.cy, cp.s * 0.65, '#ffba52', 0.35);
        if (!Supis.reducedMotion) sk.spawnFx(particles, cp.cx, cp.cy, 'armor', fxRand);
        addFloater(cp.cx, cp.cy - 12, 'BAJA RETAK!', '#ffd27a', 15);
      }
      for (let i = 0; i < data.hits.length; i++) {
        const hp = cellRect(data.hits[i].r, data.hits[i].c);
        if (i === 0 && data.sunk.length === 0) sound.play('pl-hit', 0.96 + Math.min(match.combo, 5) * 0.05);
        if (!Supis.reducedMotion) {
          shake = Math.max(shake, 5);
          sk.spawnFx(particles, hp.cx, hp.cy, 'hit', fxRand);
        }
        addRing(hp.cx, hp.cy, hp.s * 0.72, '#ff8042', 0.38);
      }
      if (data.hits.length > 0 && data.sunk.length === 0) {
        const fp = cellRect(data.hits[0].r, data.hits[0].c);
        addFloater(fp.cx, fp.cy - 14, match.combo >= 2 ? 'KOMBO x' + match.combo + '!' : 'KENA!', '#ffe066', 16);
      }
      for (let i = 0; i < data.sunk.length; i++) {
        const sh = data.sunk[i];
        sound.play('pl-sunk');
        if (!Supis.reducedMotion) shake = Math.max(shake, 9);
        const mid = sh.cells[Math.floor(sh.cells.length / 2)];
        const sp = cellRect(mid.r, mid.c);
        addRing(sp.cx, sp.cy, sp.s * 1.6, '#ff4d4d', 0.55);
        if (!Supis.reducedMotion) sk.spawnFx(particles, sp.cx, sp.cy, 'sunk', fxRand);
        addFloater(sp.cx, sp.cy - 16, 'TENGGELAM!', '#ffdf59', 18);
      }
      trimParticles();
      syncHud();
    } else if (name === 'stealth_move') {
      sound.play('pl-stealth');
      addFloater(W * 0.5, BOARD_Y + 26, 'KAPAL GESIT BERPINDAH!', '#6ef2ec', 15);
    } else if (name === 'ai_launch') {
      const mp = miniCellRect(data.r, data.c);
      projectiles.push({
        kind: 'ai_cannon',
        sx: BOARD_X + BOARD_SIZE * 0.5,
        sy: BOARD_Y + BOARD_SIZE - 8,
        tx: mp.cx,
        ty: mp.cy,
        t: 0,
        dur: 0.24,
      });
    } else if (name === 'ai_resolve') {
      const mp = miniCellRect(data.r, data.c);
      if (data.sunk.length > 0) {
        sound.play('hurt');
        if (!Supis.reducedMotion) {
          shake = Math.max(shake, 7);
          sk.spawnFx(particles, mp.cx, mp.cy, 'sunk', fxRand);
        }
        addRing(mp.cx, mp.cy, 34, '#ff4d4d', 0.45);
      } else if (data.hits.length > 0) {
        sound.play('pl-hit', 0.78);
        if (!Supis.reducedMotion) {
          shake = Math.max(shake, 4);
          sk.spawnFx(particles, mp.cx, mp.cy, 'hit', fxRand);
        }
        addRing(mp.cx, mp.cy, 22, '#ff7847', 0.35);
      } else {
        sound.play('pl-splash', 0.85);
        addRing(mp.cx, mp.cy, 16, '#9fe6ff', 0.3);
      }
      trimParticles();
      syncHud();
    } else if (name === 'end') {
      syncHud();
      const won = data.result === 'win';
      if (match.duel) {
        shell.finish({
          result: data.result,
          title: won ? 'Kamu menang!' : 'Armada karam',
          message: won ? 'Seluruh kapal lawan tenggelam.' : 'Lawan menenggelamkan kapal terakhirmu.',
        });
        return;
      }
      const lv = match.levelDef;
      const pctAcc = Math.round(data.accuracy * 100);
      const pctHp = Math.round(data.hpRatio * 100);
      shell.finish({
        result: data.result,
        stars: data.stars,
        score: data.score,
        title: won ? (lv.isBoss ? 'Bos Armada Karam!' : 'Perairan Dikuasai!') : 'Armada Karam',
        message: won
          ? lv.name + ' tuntas! Akurasi ' + pctAcc + '%, sisa armada ' + pctHp + '%. Skor ' + Supis.formatNumber(data.score) + '.'
          : 'Lawan menenggelamkan armadamu di ' + lv.name + '. Skor ' + Supis.formatNumber(data.score) + '.',
      });
    }
  }

  const shell = Supis.mount({
    id: 'perang-laut',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'ships', label: 'Lawan', value: '3/3' },
    ],
    pausable: true,
    intro: {
      title: 'Perang Laut',
      text: 'Cari armada berkabut dengan Sonar, Torpedo, dan Serangan Udara di 50 perairan.',
    },
    campaign,
    onStart({ level }) {
      if (!shell.duel || !shell.duel.active) return startLevel(level);
      resetFx();
      const { seed, skill } = shell.duel;
      const online = shell.net.active;
      match = createSeaDuel({
        seed, skill, rand: Supis.randomFrom(seed),
        first: !online || shell.net.first,
        publish: online ? (data) => shell.net.publish(data) : null,
      }, handleMatchEvent);
      seaCacheKey = '';
      syncHud();
    },
    onReady() {
      previewLevel(shell.level);
    },
    onPause() {},
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Perang Laut');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';
  if (shell.net) shell.net.listen((data) => {
    if (match && match.duel && shell.net.active) match.receive(data);
  });

  document.addEventListener('supis:skin', () => {
    seaCacheKey = '';
  });

  function syncHud() {
    if (!match) return;
    if (match.duel) {
      if (canvas.dataset.phase === match.phase && canvas.dataset.status === match.statusText) return;
      canvas.dataset.phase = match.phase;
      canvas.dataset.status = match.statusText;
      const turn = match.done ? 'Selesai' : match.phase === 'player' ? 'Giliranmu' : match.phase === 'player_anim' ? 'Menembak' : 'Giliran lawan';
      canvas.setAttribute('aria-label', 'Perang Laut. ' + turn + '. Kapal tersisa ' + match.alivePlayerShips().length + ', lawan ' + match.aliveEnemyShips().length + '. ' + match.statusText);
      return;
    }
    const alive = match.aliveEnemyShips().length;
    const total = match.enemyBoard.ships.length;
    shell.setHud('score', match.score);
    shell.setHud('level', match.level + '/' + campaign.length);
    shell.setHud('ships', alive + '/' + total);
  }

  function resetFx() {
    particles = [];
    floaters = [];
    rings = [];
    projectiles = [];
    planes = [];
    sonarWaves = [];
    shake = 0;
    hoverCell = null;
  }

  function startLevel(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    match = createMatch(def, handleMatchEvent);
    seaCacheKey = '';
    syncHud();
  }

  function previewLevel(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    match = createMatch(def);
    seaCacheKey = '';
    syncHud();
  }

  /* ---------- Kontrol Mouse, Sentuh, dan Keyboard ---------- */
  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function pointToBoardCell(pt) {
    if (!match) return null;
    if (pt.x < BOARD_X || pt.x >= BOARD_X + BOARD_SIZE || pt.y < BOARD_Y || pt.y >= BOARD_Y + BOARD_SIZE) {
      return null;
    }
    const cs = BOARD_SIZE / match.size;
    const c = clamp(Math.floor((pt.x - BOARD_X) / cs), 0, match.size - 1);
    const r = clamp(Math.floor((pt.y - BOARD_Y) / cs), 0, match.size - 1);
    return { r, c };
  }

  canvas.addEventListener('pointermove', (event) => {
    if (shell.state !== 'playing' || !match || match.done) return;
    const pt = view.toLogical(event);
    const cell = pointToBoardCell(pt);
    hoverCell = cell;
    if (cell) match.cursor = cell;
  });

  canvas.addEventListener('pointerleave', () => {
    hoverCell = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || event.button > 0 || !match || match.done) return;
    event.preventDefault();
    const pt = view.toLogical(event);

    // 1. Klik salah satu dari 4 tombol senjata (145x70 px!)
    for (let i = 0; i < WEAPON_KEYS.length; i++) {
      const wk = WEAPON_KEYS[i];
      if (hitRect(pt, WEAPON_BOXES[wk])) {
        match.selectWeapon(wk);
        return;
      }
    }

    // 2. Klik Radar Armada Sendiri sebelum tembakan pertama -> Acak Posisi!
    if (hitRect(pt, MINI_BOX)) {
      if (!match.startedShots && match.phase === 'player') {
        match.randomizePlayerFleet();
      }
      return;
    }

    // 3. Klik petak di Peta Perairan Lawan -> tembak/pakai senjata aktif!
    const cell = pointToBoardCell(pt);
    if (cell && match.phase === 'player') {
      match.fireAt(cell.r, cell.c);
    }
  });

  shell.onKey((code, info) => {
    if (!match || match.done) return false;
    if (info && info.repeat && code !== 'ArrowUp' && code !== 'ArrowDown' && code !== 'ArrowLeft' && code !== 'ArrowRight') {
      return true;
    }

    if (code === 'ArrowUp' || code === 'KeyW') {
      match.cursor.r = (match.cursor.r - 1 + match.size) % match.size;
      hoverCell = { r: match.cursor.r, c: match.cursor.c };
      return true;
    }
    if (code === 'ArrowDown' || code === 'KeyS') {
      match.cursor.r = (match.cursor.r + 1) % match.size;
      hoverCell = { r: match.cursor.r, c: match.cursor.c };
      return true;
    }
    if (code === 'ArrowLeft' || code === 'KeyA') {
      match.cursor.c = (match.cursor.c - 1 + match.size) % match.size;
      hoverCell = { r: match.cursor.r, c: match.cursor.c };
      return true;
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      match.cursor.c = (match.cursor.c + 1) % match.size;
      hoverCell = { r: match.cursor.r, c: match.cursor.c };
      return true;
    }
    if (code === 'Space' || code === 'Enter') {
      if (match.phase === 'player') match.fireAt(match.cursor.r, match.cursor.c);
      return true;
    }
    if (code === 'Digit1') { match.selectWeapon('cannon'); return true; }
    if (code === 'Digit2') { match.selectWeapon('sonar'); return true; }
    if (code === 'Digit3') { match.selectWeapon('torpedo'); return true; }
    if (code === 'Digit4') { match.selectWeapon('airstrike'); return true; }
    if (code === 'KeyQ' || code === 'KeyT') { match.toggleTorpedoDir(); return true; }
    if (code === 'KeyR') {
      if (!match.startedShots && match.phase === 'player') match.randomizePlayerFleet();
      return true;
    }
    return false;
  });

  /* ---------- Cache Laut & Bingkai Statis (Ringan 60fps!) ---------- */
  function roundRect(c, x, y, w, h, rad) {
    const r = Math.min(rad, w * 0.5, h * 0.5);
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

  function ensureSeaCache() {
    if (!match) return null;
    const sk = currentSkin();
    const key = sk.id + ':' + match.size;
    if (seaCache && seaCacheKey === key) return seaCache;

    if (!seaCache && typeof document !== 'undefined') {
      seaCache = document.createElement('canvas');
      seaCache.width = W;
      seaCache.height = H;
    }
    if (!seaCache) return null;
    const c = seaCache.getContext('2d');
    const th = sk.theme;

    // Latar luar panel
    c.fillStyle = th.frameOuter;
    c.fillRect(0, 0, W, H);

    // Laut gradasi dalam untuk papan utama
    const sea = c.createLinearGradient(BOARD_X, BOARD_Y, BOARD_X, BOARD_Y + BOARD_SIZE);
    sea.addColorStop(0, th.seaTop);
    sea.addColorStop(0.55, th.seaMid);
    sea.addColorStop(1, th.seaBot);
    c.fillStyle = sea;
    c.fillRect(BOARD_X, BOARD_Y, BOARD_SIZE, BOARD_SIZE);

    // Label koordinat kolom (A..I) & baris (1..9)
    const cs = BOARD_SIZE / match.size;
    c.fillStyle = 'rgba(214, 236, 255, 0.85)';
    c.font = '700 11px Lexend, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < match.size; i++) {
      c.fillText(COL_LABELS[i], BOARD_X + (i + 0.5) * cs, BOARD_Y - 8);
      c.fillText(String(i + 1), BOARD_X - 14, BOARD_Y + (i + 0.5) * cs);
    }

    // Garis grid tipis
    c.strokeStyle = th.fogLine;
    c.lineWidth = 1;
    for (let i = 0; i <= match.size; i++) {
      const px = BOARD_X + i * cs;
      const py = BOARD_Y + i * cs;
      c.beginPath();
      c.moveTo(px, BOARD_Y);
      c.lineTo(px, BOARD_Y + BOARD_SIZE);
      c.stroke();
      c.beginPath();
      c.moveTo(BOARD_X, py);
      c.lineTo(BOARD_X + BOARD_SIZE, py);
      c.stroke();
    }

    // Bingkai papan utama
    c.strokeStyle = th.frameRim;
    c.lineWidth = 2.5;
    c.strokeRect(BOARD_X - 1, BOARD_Y - 1, BOARD_SIZE + 2, BOARD_SIZE + 2);

    seaCacheKey = key;
    return seaCache;
  }

  /* ---------- Renderer Utama 60fps ---------- */
  function drawTopBanner() {
    const ch = CHAPTER_INFO[match.duel ? 1 : match.chapter];
    const sk = currentSkin();

    ctx.fillStyle = ch.banner;
    ctx.fillRect(0, 0, W, 44);
    ctx.fillStyle = sk.theme.frameRim;
    ctx.fillRect(0, 42, W, 2);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ch.accent;
    ctx.font = '700 11px Lexend, sans-serif';
    ctx.fillText(match.duel ? 'KAPAL TERSISA' : 'BABAK ' + match.chapter + ': ' + ch.title.toUpperCase(), 14, 14);

    ctx.fillStyle = '#f2f9ff';
    ctx.font = '700 14px Lexend, sans-serif';
    ctx.fillText(match.duel ? 'Kamu ' + match.alivePlayerShips().length + '   /   Lawan ' + match.aliveEnemyShips().length : match.levelDef.name, 14, 31);

    // Kanan: Pil status giliran / kombo
    const pillW = 152;
    const pillX = W - pillW - 12;
    const isPlayerTurn = match.phase === 'player' || match.phase === 'player_anim';
    roundRect(ctx, pillX, 8, pillW, 28, 14);
    const showCombo = !match.duel && match.combo >= 2;
    ctx.fillStyle = showCombo ? '#c46210' : isPlayerTurn ? '#1766a6' : '#8f2536';
    ctx.fill();
    ctx.strokeStyle = showCombo ? '#ffe066' : '#a8dcff';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px Lexend, sans-serif';
    ctx.textAlign = 'center';
    const pillText = showCombo
      ? 'KOMBO x' + match.combo
      : isPlayerTurn
        ? 'GILIRAN KAMU'
        : 'LAWAN MEMBALAS';
    ctx.fillText(pillText, pillX + pillW * 0.5, 22.5);
  }

  function drawRock(x, y, s) {
    const cx = x + s * 0.5;
    const cy = y + s * 0.5;
    const r = s * 0.36;
    ctx.save();
    // Buih air di sekitar karang
    ctx.fillStyle = 'rgba(145, 224, 240, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.18, r * 1.16, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    // Batu karang utama
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.85, cy + r * 0.35);
    ctx.lineTo(cx - r * 0.52, cy - r * 0.68);
    ctx.lineTo(cx + r * 0.14, cy - r * 0.86);
    ctx.lineTo(cx + r * 0.84, cy - r * 0.24);
    ctx.lineTo(cx + r * 0.72, cy + r * 0.62);
    ctx.lineTo(cx - r * 0.32, cy + r * 0.74);
    ctx.closePath();
    ctx.fillStyle = '#5c554d';
    ctx.fill();
    ctx.strokeStyle = '#29241f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Puncak karang lebih terang + lumut teal
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy - r * 0.18);
    ctx.lineTo(cx + r * 0.1, cy - r * 0.62);
    ctx.lineTo(cx + r * 0.48, cy - r * 0.12);
    ctx.closePath();
    ctx.fillStyle = '#8f8476';
    ctx.fill();

    ctx.fillStyle = '#3ca895';
    ctx.beginPath();
    ctx.arc(cx - r * 0.25, cy + r * 0.24, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEnemyBoard(time) {
    const sk = currentSkin();
    const th = sk.theme;
    const cs = BOARD_SIZE / match.size;
    const t = Supis.reducedMotion ? 0 : time;

    // 1. Ombak lembut + sapuan radar halus di bawah grid
    ctx.save();
    ctx.beginPath();
    ctx.rect(BOARD_X, BOARD_Y, BOARD_SIZE, BOARD_SIZE);
    ctx.clip();

    ctx.strokeStyle = th.wave;
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 7; row++) {
      const wy = BOARD_Y + 26 + row * 60;
      ctx.beginPath();
      for (let x = BOARD_X; x <= BOARD_X + BOARD_SIZE; x += 28) {
        const dy = Math.sin(x * 0.04 + t * 2.1 + row * 1.1) * 3;
        if (x === BOARD_X) ctx.moveTo(x, wy + dy);
        else ctx.lineTo(x, wy + dy);
      }
      ctx.stroke();
    }

    // Sapuan radar melingkar tipis di tengah peta
    if (!Supis.reducedMotion) {
      const rcx = BOARD_X + BOARD_SIZE * 0.5;
      const rcy = BOARD_Y + BOARD_SIZE * 0.5;
      const sweepA = t * 0.75;
      ctx.strokeStyle = th.radarDim;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(rcx, rcy, BOARD_SIZE * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rcx, rcy);
      ctx.lineTo(rcx + Math.cos(sweepA) * BOARD_SIZE * 0.55, rcy + Math.sin(sweepA) * BOARD_SIZE * 0.55);
      ctx.stroke();
    }

    // 2. Gambar lambung kapal lawan yang SUDAH TENGGELAM (terungkap!)
    for (let i = 0; i < match.enemyBoard.ships.length; i++) {
      const sh = match.enemyBoard.ships[i];
      if (!sh.sunk) continue;
      sk.drawShip(ctx, BOARD_X + sh.c * cs, BOARD_Y + sh.r * cs, sh.w * cs, sh.h * cs, {
        enemy: true,
        sunk: true,
        boss: sh.boss,
        isBlock2x3: sh.shape === '2x3',
        time: t,
      });
    }

    // 3. Gambar tiap petak: kabut, karang, sonar, miss, cracked, hit, sunk
    for (let r = 0; r < match.size; r++) {
      for (let c = 0; c < match.size; c++) {
        const x = BOARD_X + c * cs;
        const y = BOARD_Y + r * cs;
        const cx = x + cs * 0.5;
        const cy = y + cs * 0.5;
        const v = match.playerView[r][c];
        const sm = match.sonarMarks[r][c];

        if (v === 'rock') {
          drawRock(x, y, cs);
          continue;
        }

        if (v === 'unknown') {
          // Kabut laut misterius
          ctx.fillStyle = sm === 'clear' ? 'rgba(9, 32, 56, 0.32)' : th.fog;
          ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);

          if (sm === 'ship') {
            // Kilatan radar hijau sinyal kapal!
            const pulse = 0.72 + 0.28 * Math.sin(t * 7 + r + c);
            ctx.fillStyle = 'rgba(66, 245, 155, ' + (0.24 * pulse).toFixed(2) + ')';
            ctx.fillRect(x + 2, y + 2, cs - 4, cs - 4);
            ctx.strokeStyle = th.radar;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, cs * 0.26 * pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = th.radar;
            ctx.beginPath();
            ctx.arc(cx, cy, cs * 0.1, 0, Math.PI * 2);
            ctx.fill();
          } else if (sm === 'jammed') {
            ctx.fillStyle = 'rgba(255, 168, 56, 0.22)';
            ctx.fillRect(x + 2, y + 2, cs - 4, cs - 4);
            ctx.fillStyle = '#ffbe55';
            ctx.font = '700 ' + Math.round(cs * 0.42) + 'px Lexend, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', cx, cy + 1);
          } else if (sm === 'clear') {
            ctx.fillStyle = 'rgba(130, 214, 245, 0.35)';
            ctx.beginPath();
            ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
          continue;
        }

        if (v === 'miss') {
          // Riak air & titik buih putih
          ctx.strokeStyle = 'rgba(176, 232, 255, 0.6)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, cs * 0.24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(220, 248, 255, 0.78)';
          ctx.beginPath();
          ctx.arc(cx, cy, cs * 0.08, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        if (v === 'cracked') {
          // Pelat baja retak (butuh 1 tembakan lagi!)
          ctx.fillStyle = 'rgba(108, 128, 148, 0.78)';
          roundRect(ctx, x + 4, y + 4, cs - 8, cs - 8, 5);
          ctx.fill();
          ctx.strokeStyle = '#ffba52';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.strokeStyle = '#241a14';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + cs * 0.25, y + cs * 0.25);
          ctx.lineTo(cx, cy - 2);
          ctx.lineTo(x + cs * 0.74, y + cs * 0.72);
          ctx.moveTo(cx, cy - 2);
          ctx.lineTo(x + cs * 0.7, y + cs * 0.28);
          ctx.stroke();
          continue;
        }

        if (v === 'hit' || v === 'sunk') {
          // Api & asap mengepul pada petak kapal yang kena
          const flick = Supis.reducedMotion ? 1 : 0.88 + 0.18 * Math.sin(t * 11 + r * 3 + c * 5);
          const rad = cs * (v === 'sunk' ? 0.24 : 0.3) * flick;
          ctx.fillStyle = v === 'sunk' ? 'rgba(180, 42, 42, 0.65)' : 'rgba(255, 86, 48, 0.88)';
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = v === 'sunk' ? '#ff9f43' : '#ffe066';
          ctx.beginPath();
          ctx.arc(cx, cy - rad * 0.14, rad * 0.52, 0, Math.PI * 2);
          ctx.fill();

          // Tanda silang kecil di petak tenggelam
          if (v === 'sunk') {
            ctx.strokeStyle = 'rgba(255, 224, 180, 0.72)';
            ctx.lineWidth = 1.6;
            const d = cs * 0.18;
            ctx.beginPath();
            ctx.moveTo(cx - d, cy - d);
            ctx.lineTo(cx + d, cy + d);
            ctx.moveTo(cx + d, cy - d);
            ctx.lineTo(cx - d, cy + d);
            ctx.stroke();
          }
        }
      }
    }

    // 4. Pratinjau kursor / pola tembakan senjata aktif
    if (match.phase === 'player' && !match.done) {
      const cur = hoverCell || match.cursor;
      if (cur && inBounds(match.size, cur.r, cur.c)) {
        const w = match.weapon;
        const previewCells = [];
        let hlColor = '#ffd447';

        if (w === 'cannon') {
          previewCells.push(cur);
          hlColor = '#ffd447';
        } else if (w === 'sonar') {
          hlColor = th.radar;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (inBounds(match.size, cur.r + dr, cur.c + dc)) {
                previewCells.push({ r: cur.r + dr, c: cur.c + dc });
              }
            }
          }
        } else if (w === 'torpedo') {
          hlColor = '#ffab40';
          const { line } = match.computeTorpedoPath(cur.r, cur.c, match.torpedoDir);
          for (let i = 0; i < line.length; i++) {
            previewCells.push(line[i]);
            if (match.enemyBoard.rocks[line[i].r][line[i].c]) break;
          }
        } else if (w === 'airstrike') {
          hlColor = '#ff637d';
          const offs = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]];
          for (let i = 0; i < offs.length; i++) {
            const nr = cur.r + offs[i][0];
            const nc = cur.c + offs[i][1];
            if (inBounds(match.size, nr, nc) && !match.enemyBoard.rocks[nr][nc]) {
              previewCells.push({ r: nr, c: nc });
            }
          }
        }

        for (let i = 0; i < previewCells.length; i++) {
          const pc = previewCells[i];
          const px = BOARD_X + pc.c * cs;
          const py = BOARD_Y + pc.r * cs;
          ctx.fillStyle = hlColor;
          ctx.globalAlpha = 0.22;
          ctx.fillRect(px + 1, py + 1, cs - 2, cs - 2);
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = hlColor;
          ctx.lineWidth = pc.r === cur.r && pc.c === cur.c ? 2.4 : 1.3;
          ctx.strokeRect(px + 2, py + 2, cs - 4, cs - 4);
        }
        ctx.globalAlpha = 1;
      }
    }

    // 5. Gelombang cincin Sonar aktif
    for (let i = 0; i < sonarWaves.length; i++) {
      const sw = sonarWaves[i];
      const p = 1 - sw.life / sw.maxLife;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, 10 + (sw.maxR - 10) * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Bayangan pesawat saat Serangan Udara
    for (let i = 0; i < planes.length; i++) {
      const pl = planes[i];
      const frac = clamp(pl.t / pl.dur, 0, 1);
      const px = pl.sx + (pl.tx - pl.sx) * frac;
      const py = pl.sy + (pl.ty - pl.sy) * frac;
      const ang = Math.atan2(pl.ty - pl.sy, pl.tx - pl.sx);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(6, 12, 24, 0.55)';
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(-14, -22);
      ctx.lineTo(-8, -4);
      ctx.lineTo(-22, -10);
      ctx.lineTo(-22, 10);
      ctx.lineTo(-8, 4);
      ctx.lineTo(-14, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d9f0ff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawStatusStrip() {
    const sk = currentSkin();
    const th = sk.theme;

    roundRect(ctx, STATUS_BOX.x, STATUS_BOX.y, STATUS_BOX.w, STATUS_BOX.h, 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = th.trayBorder;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Status teks kiri
    ctx.fillStyle = '#eef7ff';
    ctx.font = '600 12px Lexend, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(match.statusText, STATUS_BOX.x + 10, STATUS_BOX.y + STATUS_BOX.h * 0.5 + 0.5, 292);

    // Kanan: Bar Energi Kombo (isi ulang senjata!)
    const ex = STATUS_BOX.x + STATUS_BOX.w - 116;
    const ey = STATUS_BOX.y + 8;
    ctx.fillStyle = '#a8d6f5';
    ctx.font = '700 11px Lexend, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('ISI', ex - 6, STATUS_BOX.y + STATUS_BOX.h * 0.5 + 0.5);

    for (let i = 0; i < ENERGY_MAX; i++) {
      const bx = ex + i * 27;
      roundRect(ctx, bx, ey, 23, 16, 4);
      ctx.fillStyle = i < match.energy ? '#3ef0a8' : 'rgba(255, 255, 255, 0.12)';
      ctx.fill();
      ctx.strokeStyle = i < match.energy ? '#c7ffe8' : 'rgba(168, 214, 245, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  function drawMiniRadar(time) {
    const sk = currentSkin();
    const th = sk.theme;
    const t = Supis.reducedMotion ? 0 : time;

    // Bingkai panel radar kiri bawah
    roundRect(ctx, MINI_BOX.x, MINI_BOX.y, MINI_BOX.w, MINI_BOX.h, 12);
    ctx.fillStyle = th.trayBg;
    ctx.fill();
    ctx.strokeStyle = !match.startedShots ? '#ffd447' : th.trayBorder;
    ctx.lineWidth = !match.startedShots ? 2.2 : 1.6;
    ctx.stroke();

    // Judul atas radar
    ctx.fillStyle = !match.startedShots ? '#ffe07d' : '#a8dcff';
    ctx.font = '700 11px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(!match.startedShots ? 'KETUK: ACAK [R]' : 'ARMADA KAMU', MINI_BOX.x + MINI_BOX.w * 0.5, MINI_BOX.y + 11);

    // Laut mini-radar
    const gx = MINI_GRID.x;
    const gy = MINI_GRID.y;
    const gs = MINI_GRID.size;
    const cs = gs / match.size;

    ctx.fillStyle = th.seaBot;
    ctx.fillRect(gx, gy, gs, gs);

    ctx.strokeStyle = 'rgba(104, 186, 232, 0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= match.size; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + i * cs, gy);
      ctx.lineTo(gx + i * cs, gy + gs);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx, gy + i * cs);
      ctx.lineTo(gx + gs, gy + i * cs);
      ctx.stroke();
    }

    // Kapal-kapal milik pemain
    for (let i = 0; i < match.playerBoard.ships.length; i++) {
      const sh = match.playerBoard.ships[i];
      sk.drawShip(ctx, gx + sh.c * cs, gy + sh.r * cs, sh.w * cs, sh.h * cs, {
        enemy: false,
        sunk: sh.sunk,
        time: t,
      });
    }

    // Tembakan lawan yang masuk ke armada kita
    for (let r = 0; r < match.size; r++) {
      for (let c = 0; c < match.size; c++) {
        const v = match.aiView[r][c];
        if (v === 'unknown') continue;
        const cx = gx + (c + 0.5) * cs;
        const cy = gy + (r + 0.5) * cs;
        if (v === 'miss') {
          ctx.fillStyle = 'rgba(182, 232, 255, 0.65)';
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(2, cs * 0.18), 0, Math.PI * 2);
          ctx.fill();
        } else if (v === 'hit' || v === 'sunk') {
          ctx.fillStyle = v === 'sunk' ? '#c92a2a' : '#ff6b3d';
          ctx.beginPath();
          ctx.arc(cx, cy, cs * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(cx, cy, cs * 0.16, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.strokeStyle = th.frameRim;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(gx, gy, gs, gs);
  }

  function drawWeaponPanel() {
    for (let i = 0; i < WEAPON_KEYS.length; i++) {
      const wk = WEAPON_KEYS[i];
      const box = WEAPON_BOXES[wk];
      const meta = WEAPON_META[wk];
      const active = match.weapon === wk;
      const count = wk === 'cannon' ? -1 : (match.ammo[wk] || 0);
      const disabled = (match.duel && match.phase !== 'player') || (wk !== 'cannon' && count <= 0);

      roundRect(ctx, box.x, box.y, box.w, box.h, 12);
      ctx.fillStyle = disabled ? '#152233' : active ? meta.bg : '#122842';
      ctx.fill();
      ctx.strokeStyle = disabled ? 'rgba(160, 190, 215, 0.22)' : active ? '#ffe066' : meta.rim;
      ctx.lineWidth = active ? 2.8 : 1.5;
      ctx.stroke();

      // Lencana shortcut [1]-[4] di kanan atas
      roundRect(ctx, box.x + box.w - 26, box.y + 7, 19, 18, 5);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.fill();
      ctx.fillStyle = disabled ? '#6f859c' : '#fff3c4';
      ctx.font = '700 11px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.key, box.x + box.w - 16.5, box.y + 16.5);

      // Nama senjata
      ctx.textAlign = 'left';
      ctx.fillStyle = disabled ? '#6f859c' : '#ffffff';
      ctx.font = '700 14px Lexend, sans-serif';
      ctx.fillText(meta.name, box.x + 11, box.y + 22);

      // Deskripsi / arah torpedo
      const sub = wk === 'torpedo'
        ? (match.torpedoDir === 'h' ? 'Mendatar (-)' : 'Tegak (|)')
        : meta.desc;
      ctx.fillStyle = disabled ? '#5a6f85' : meta.rim;
      ctx.font = '600 11px Lexend, sans-serif';
      ctx.fillText(sub, box.x + 11, box.y + 42);

      // Stok amunisi di kanan bawah
      const ammoText = wk === 'cannon' ? 'BEBAS' : 'x' + count;
      ctx.textAlign = 'right';
      ctx.fillStyle = disabled ? '#617488' : active ? '#ffe066' : '#e6f3ff';
      ctx.font = '700 13px Lexend, sans-serif';
      ctx.fillText(ammoText, box.x + box.w - 10, box.y + 56);
    }
  }

  function drawProjectilesAndFx() {
    const th = currentSkin().theme;

    // Peluru melengkung / torpedo meluncur
    for (let i = 0; i < projectiles.length; i++) {
      const pr = projectiles[i];
      const frac = clamp(pr.t / pr.dur, 0, 1);
      const x = pr.sx + (pr.tx - pr.sx) * frac;
      const arc = pr.kind === 'torpedo' ? 0 : Math.sin(frac * Math.PI) * 34;
      const y = pr.sy + (pr.ty - pr.sy) * frac - arc;

      // Jejak
      const prevF = Math.max(0, frac - 0.16);
      const px = pr.sx + (pr.tx - pr.sx) * prevF;
      const pArc = pr.kind === 'torpedo' ? 0 : Math.sin(prevF * Math.PI) * 34;
      const py = pr.sy + (pr.ty - pr.sy) * prevF - pArc;

      ctx.strokeStyle = pr.kind === 'ai_cannon' ? 'rgba(255, 128, 102, 0.8)' : th.shotTrail;
      ctx.lineWidth = pr.kind === 'torpedo' ? 4 : 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.fillStyle = pr.kind === 'ai_cannon' ? '#ff6347' : th.shotColor;
      ctx.beginPath();
      ctx.arc(x, y, pr.kind === 'torpedo' ? 5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cincin ledakan & cipratan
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

    // Partikel api, asap, dan buih
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = pt.smoke ? a * 0.55 : a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (pt.smoke ? 1.5 - 0.5 * a : 0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fill();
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
      ctx.strokeStyle = 'rgba(5, 16, 30, 0.88)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  function render(time) {
    if (!match) return;
    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    const cache = ensureSeaCache();
    if (cache) ctx.drawImage(cache, 0, 0);

    drawTopBanner();
    drawEnemyBoard(time);
    drawStatusStrip();
    drawMiniRadar(time);
    drawWeaponPanel();
    drawProjectilesAndFx();

    ctx.restore();
  }

  function update(dt) {
    if (!match) return;
    match.update(dt);
    syncHud();

    if (shake > 0) shake = Math.max(0, shake - dt * 26);

    for (let i = projectiles.length - 1; i >= 0; i--) {
      projectiles[i].t += dt;
      if (projectiles[i].t >= projectiles[i].dur) projectiles.splice(i, 1);
    }
    for (let i = planes.length - 1; i >= 0; i--) {
      planes[i].t += dt;
      if (planes[i].t >= planes[i].dur) planes.splice(i, 1);
    }
    for (let i = sonarWaves.length - 1; i >= 0; i--) {
      sonarWaves[i].life -= dt;
      if (sonarWaves[i].life <= 0) sonarWaves.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.smoke ? -28 : 130) * dt;
      }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const fl = floaters[i];
      fl.life -= dt;
      fl.y -= 28 * dt;
      if (fl.life <= 0) floaters.splice(i, 1);
    }
  }

  shell.loop(update, render);

  /* ---------- Otak AI Battle (shell.bot) ---------- */
  // 100% ADIL: tidak pernah mengintip kapal lawan dan memakai ai.rand() (BUKAN Math.random()).
  let brain = { match: null, wait: 0 };
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!match || match.duel || match.done || match.phase !== 'player') return;
      if (brain.match !== match) {
        brain = { match, wait: 0.22 };
      }
      brain.wait -= dt;
      if (brain.wait > 0) return;

      const pace = ai.level === 'easy'
        ? 0.58 + ai.rand() * 0.32
        : ai.level === 'medium'
          ? 0.38 + ai.rand() * 0.2
          : 0.18 + ai.rand() * 0.12;
      brain.wait = pace;

      const skill = ai.level === 'easy' ? 0.38 : ai.level === 'medium' ? 0.76 : 0.96;
      const useSpecials = ai.level === 'easy' ? (match.score === 0 && match.ammo.sonar > 0 ? true : ai.rand() < 0.35) : true;
      const act = match.choosePlayerBotAction(skill, ai.rand, useSpecials);
      if (!act) return;

      if (act.weapon === 'torpedo') {
        match.torpedoDir = act.dir;
      }
      match.weapon = act.weapon;
      match.fireAt(act.r, act.c);
    });
  }

  shell.ready();
})();
