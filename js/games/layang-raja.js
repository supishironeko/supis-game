/* Layang Raja: adu layangan gelasan Nusantara, 50 level dalam 5 babak langit, fisika benang melengkung, angin dinamis, dan rebut layangan putus. */
(function () {
  'use strict';

  /* ---------- Konstanta Arena ---------- */
  const W = 480;
  const H = 680;
  const SKY_LEFT = 24;
  const SKY_RIGHT = 456;
  const SKY_TOP = 60;
  const SKY_BOTTOM = 542;
  const GROUND_Y = 584;
  const PLAYER_ANCHOR_X = 240;
  const PLAYER_ANCHOR_Y = 606;
  const MAX_LIVES = 3;
  const CUT_RATE = 0.3;
  const REBUT_RADIUS = 54;
  const STRING_SEGS = 6;

  const CHAPTERS = [
    { id: 1, title: 'Lapangan Sore', bossName: 'Si Jago Lapangan' },
    { id: 2, title: 'Sawah Angin Kencang', bossName: 'Pendekar Sawah' },
    { id: 3, title: 'Pantai Karang', bossName: 'Laksamana Angin' },
    { id: 4, title: 'Atap Kota Tua', bossName: 'Raja Atap' },
    { id: 5, title: 'Puncak Langit Emas', bossName: 'Maharaja Langit' },
  ];

  const ENEMY_PALETTES = [
    { body: '#2563eb', band: '#60a5fa', trim: '#dbeafe', deep: '#172554', string: '#e2e8f0' },
    { body: '#16a34a', band: '#86efac', trim: '#f0fdf4', deep: '#14532d', string: '#dcfce7' },
    { body: '#9333ea', band: '#e879f9', trim: '#fae8ff', deep: '#3b0764', string: '#f3e8ff' },
    { body: '#0891b2', band: '#67e8f9', trim: '#ecfeff', deep: '#164e63', string: '#cffafe' },
    { body: '#dc2626', band: '#fca5a5', trim: '#fef2f2', deep: '#7f1d1d', string: '#fee2e2' },
    { body: '#ca8a04', band: '#fde047', trim: '#fefce8', deep: '#713f12', string: '#fef9c3' },
  ];

  const ARCHETYPES = {
    pemula:   { hp: 58,  speed: 135, pullPow: 30, ulurPow: 13, pullRate: 0.34, score: 120, scale: 0.94 },
    lincah:   { hp: 74,  speed: 178, pullPow: 42, ulurPow: 17, pullRate: 0.44, score: 145, scale: 0.98 },
    tajam:    { hp: 90,  speed: 192, pullPow: 56, ulurPow: 20, pullRate: 0.56, score: 170, scale: 1.04 },
    pengawal: { hp: 96,  speed: 170, pullPow: 52, ulurPow: 22, pullRate: 0.50, score: 180, scale: 1.08 },
    bos:      { hp: 118, speed: 185, pullPow: 64, ulurPow: 26, pullRate: 0.58, score: 340, scale: 1.42 },
  };

  /* ---------- Definisi 50 Level dalam 5 Babak Nusantara ---------- */
  function foe(kind, anchorX, extra) {
    return Object.assign({ kind, anchorX: anchorX || 120 }, extra || {});
  }

  function makeCampaign() {
    const defs = [
      // BABAK 1: LAPANGAN SORE (Lv 1-10)
      {
        name: 'Angin Pertama Sore',
        goal: 'Silangkan benangmu dengan lawan lalu tahan Tarik untuk memutusnya.',
        time: 85, windBase: 42, windRange: 18, windSec: 8, maxAtOnce: 1,
        waves: [foe('pemula', 130, { hp: 50 }), foe('pemula', 350, { hp: 55 })],
      },
      {
        name: 'Rebut di Atas Genteng',
        goal: 'Setelah benang lawan putus, kejar layangan berkilau sebelum jatuh.',
        time: 85, windBase: 48, windRange: 22, windSec: 7.5, maxAtOnce: 2,
        waves: [foe('pemula', 110), foe('pemula', 360), foe('pemula', 150)],
      },
      {
        name: 'Jepretan Gelasan',
        goal: 'Lepas jari untuk Ulur dan naik tinggi, lalu Tarik cepat saat bersilangan.',
        time: 90, windBase: 52, windRange: 24, windSec: 7, maxAtOnce: 2,
        waves: [foe('pemula', 100), foe('lincah', 370), foe('pemula', 140)],
      },
      {
        name: 'Duel Pohon Kelapa',
        goal: 'Dua layangan kampung mengapit langit sore, putuskan satu per satu.',
        time: 90, windBase: 56, windRange: 26, windSec: 6.5, maxAtOnce: 2,
        waves: [foe('lincah', 105), foe('pemula', 375), foe('lincah', 340)],
      },
      {
        name: 'Hembusan Menara Air',
        goal: 'Baca panah angin di atas layar untuk bermanuver saat Ulur.',
        time: 92, windBase: 62, windRange: 30, windSec: 6, maxAtOnce: 2,
        waves: [foe('pemula', 95), foe('lincah', 385), foe('lincah', 145), foe('pemula', 330)],
      },
      {
        name: 'Langit Jingga Ramai',
        goal: 'Jaga tegangan benang jangan sampai merah saat adu gesek beruntun.',
        time: 95, windBase: 64, windRange: 30, windSec: 6, maxAtOnce: 2,
        waves: [foe('lincah', 115), foe('lincah', 365), foe('pemula', 140), foe('lincah', 345)],
      },
      {
        name: 'Gelasan Kubah Masjid',
        goal: 'Kumpulkan tenaga Betot Kilat dari gesekan dan rebut layangan putus.',
        time: 95, windBase: 66, windRange: 32, windSec: 5.8, maxAtOnce: 2,
        waves: [foe('lincah', 100), foe('tajam', 375), foe('pemula', 150), foe('lincah', 335)],
      },
      {
        name: 'Tarian Tiga Benang',
        goal: 'Tiga layangan bersliweran bersamaan, pilih sudut silang paling unggul.',
        time: 98, windBase: 70, windRange: 34, windSec: 5.5, maxAtOnce: 3,
        waves: [foe('pemula', 90), foe('lincah', 390), foe('lincah', 155), foe('tajam', 330)],
      },
      {
        name: 'Tantangan Senja Kampung',
        goal: 'Pemanasan terakhir sebelum menantang jagoan utama lapangan sore.',
        time: 100, windBase: 72, windRange: 36, windSec: 5.2, maxAtOnce: 3,
        waves: [foe('lincah', 95), foe('tajam', 385), foe('lincah', 150), foe('tajam', 340)],
      },
      {
        name: 'Si Jago Lapangan',
        goal: 'BOS BABAK 1: Putuskan 2 lapis benang tebal Si Jago Lapangan!',
        time: 112, windBase: 74, windRange: 36, windSec: 5.2, maxAtOnce: 2,
        waves: [
          foe('lincah', 105),
          foe('bos', 365, { name: 'Si Jago Lapangan', layers: 2, hp: 108, bossStyle: 'hawk' }),
        ],
      },

      // BABAK 2: SAWAH ANGIN KENCANG (Lv 11-20)
      {
        name: 'Pematang Angin Barat',
        goal: 'Masuki area sawah terbuka dengan hembusan angin yang bergeser cepat.',
        time: 92, windBase: 86, windRange: 42, windSec: 4.8, maxAtOnce: 2,
        waves: [foe('lincah', 100), foe('lincah', 380), foe('tajam', 150)],
      },
      {
        name: 'Bambu Bergoyang',
        goal: 'Manfaatkan dorongan angin saat Ulur untuk menyalip dari atas.',
        time: 95, windBase: 90, windRange: 44, windSec: 4.6, maxAtOnce: 2,
        waves: [foe('tajam', 110), foe('lincah', 370), foe('lincah', 145), foe('pemula', 340)],
      },
      {
        name: 'Gelasan Padi Kuning',
        goal: 'Lawan berbenang tajam gemar menukik, balas dengan Jepretan Gelasan.',
        time: 95, windBase: 92, windRange: 46, windSec: 4.5, maxAtOnce: 2,
        waves: [foe('tajam', 95), foe('tajam', 385), foe('lincah', 155), foe('lincah', 330)],
      },
      {
        name: 'Saung Tengah Sawah',
        goal: 'Rebut layangan putus yang terbawa angin kencang sebelum meluncur jauh.',
        time: 98, windBase: 96, windRange: 48, windSec: 4.4, maxAtOnce: 3,
        waves: [foe('lincah', 90), foe('tajam', 390), foe('pemula', 160), foe('tajam', 325)],
      },
      {
        name: 'Pusaran Lembayung',
        goal: 'Angin berbalik mendadak, kendalikan arah agar benang tetap aman.',
        time: 100, windBase: 100, windRange: 50, windSec: 4.2, maxAtOnce: 3,
        waves: [foe('tajam', 105), foe('lincah', 375), foe('pengawal', 150), foe('lincah', 335)],
      },
      {
        name: 'Bukit Kembar Senja',
        goal: 'Pengawal tinggi menjaga area atas, pancing turun lalu potong benangnya.',
        time: 102, windBase: 102, windRange: 52, windSec: 4.2, maxAtOnce: 3,
        waves: [foe('pengawal', 100), foe('lincah', 380), foe('tajam', 150), foe('tajam', 340)],
      },
      {
        name: 'Hujan Kertas Sawah',
        goal: 'Rangkai kombo putus beruntun melawan empat jagoan sawah.',
        time: 102, windBase: 104, windRange: 52, windSec: 4.0, maxAtOnce: 3,
        waves: [foe('lincah', 95), foe('tajam', 385), foe('tajam', 145), foe('pengawal', 345), foe('lincah', 120)],
      },
      {
        name: 'Deru Angin Bukit',
        goal: 'Simpan Betot Kilat untuk menembus pertahanan lawan tajam di tengah angin.',
        time: 104, windBase: 108, windRange: 54, windSec: 3.9, maxAtOnce: 3,
        waves: [foe('tajam', 100), foe('pengawal', 380), foe('lincah', 155), foe('tajam', 335), foe('lincah', 360)],
      },
      {
        name: 'Gelar Juara Pematang',
        goal: 'Tundukkan barisan pengawal sebelum berduel melawan Pendekar Sawah.',
        time: 105, windBase: 110, windRange: 56, windSec: 3.8, maxAtOnce: 3,
        waves: [foe('pengawal', 95), foe('tajam', 385), foe('pengawal', 150), foe('tajam', 340), foe('lincah', 120)],
      },
      {
        name: 'Pendekar Sawah',
        goal: 'BOS BABAK 2: Patahkan 2 lapis benang Pendekar Sawah di tengah angin kencang!',
        time: 118, windBase: 112, windRange: 56, windSec: 4.0, maxAtOnce: 3,
        waves: [
          foe('lincah', 95),
          foe('tajam', 385),
          foe('bos', 345, { name: 'Pendekar Sawah', layers: 2, hp: 120, bossStyle: 'reaper' }),
        ],
      },

      // BABAK 3: PANTAI KARANG (Lv 21-30)
      {
        name: 'Ombak Senja Pertama',
        goal: 'Gunakan pusaran udara naik (updraft) untuk melesat tinggi dan mengisi jurus.',
        time: 98, windBase: 98, windRange: 48, windSec: 4.4, maxAtOnce: 2,
        updrafts: [{ x: 240, y: 310, rx: 46, ry: 120 }],
        waves: [foe('lincah', 100), foe('tajam', 380), foe('lincah', 150), foe('tajam', 340)],
      },
      {
        name: 'Tebing Mercusuar',
        goal: 'Pusaran udara di sisi kanan mengangkat layanganmu dengan cepat.',
        time: 100, windBase: 102, windRange: 52, windSec: 4.2, maxAtOnce: 2,
        updrafts: [{ x: 350, y: 295, rx: 44, ry: 125 }],
        waves: [foe('tajam', 105), foe('pengawal', 375), foe('lincah', 145), foe('tajam', 335)],
      },
      {
        name: 'Angin Laut Merah Jambu',
        goal: 'Dua kolom pusaran udara memberi jalur serang cepat dari kiri dan kanan.',
        time: 102, windBase: 106, windRange: 54, windSec: 4.1, maxAtOnce: 3,
        updrafts: [{ x: 135, y: 300, rx: 40, ry: 115 }, { x: 345, y: 300, rx: 40, ry: 115 }],
        waves: [foe('lincah', 95), foe('tajam', 385), foe('pengawal', 150), foe('tajam', 340)],
      },
      {
        name: 'Karang Berbisik',
        goal: 'Rebut layangan putus sebelum jatuh ke deburan ombak karang.',
        time: 104, windBase: 110, windRange: 56, windSec: 4.0, maxAtOnce: 3,
        updrafts: [{ x: 240, y: 270, rx: 48, ry: 120 }],
        waves: [foe('tajam', 100), foe('lincah', 380), foe('pengawal', 155), foe('tajam', 330), foe('lincah', 120)],
      },
      {
        name: 'Layar Nelayan Sore',
        goal: 'Angin pantai menderu kencang, pilih waktu Ulur untuk mendinginkan benang.',
        time: 105, windBase: 114, windRange: 58, windSec: 3.9, maxAtOnce: 3,
        updrafts: [{ x: 155, y: 280, rx: 42, ry: 120 }],
        waves: [foe('pengawal', 95), foe('tajam', 385), foe('tajam', 145), foe('lincah', 345), foe('tajam', 370)],
      },
      {
        name: 'Cahaya Mercusuar',
        goal: 'Manfaatkan pusaran tengah untuk melancarkan Betot Kilat berulang.',
        time: 106, windBase: 116, windRange: 60, windSec: 3.8, maxAtOnce: 3,
        updrafts: [{ x: 240, y: 320, rx: 50, ry: 130 }],
        waves: [foe('tajam', 90), foe('pengawal', 390), foe('tajam', 150), foe('pengawal', 330), foe('lincah', 110)],
      },
      {
        name: 'Teluk Angin Pasat',
        goal: 'Lima lawan pantai datang bergelombang, pertahankan kombo gesekan.',
        time: 108, windBase: 118, windRange: 60, windSec: 3.7, maxAtOnce: 3,
        updrafts: [{ x: 125, y: 310, rx: 40, ry: 118 }, { x: 355, y: 275, rx: 40, ry: 118 }],
        waves: [foe('lincah', 95), foe('tajam', 385), foe('pengawal', 150), foe('tajam', 340), foe('pengawal', 115)],
      },
      {
        name: 'Badai Kecil Karang',
        goal: 'Lawan agresif menyerang serempak, naik lewat pusaran lalu tukik tajam.',
        time: 110, windBase: 122, windRange: 62, windSec: 3.6, maxAtOnce: 3,
        updrafts: [{ x: 240, y: 285, rx: 46, ry: 125 }],
        waves: [foe('tajam', 95), foe('tajam', 385), foe('pengawal', 145), foe('pengawal', 345), foe('tajam', 120)],
      },
      {
        name: 'Armada Langit Laut',
        goal: 'Kalahkan armada pengawal sebelum berhadapan dengan Laksamana Angin.',
        time: 112, windBase: 124, windRange: 64, windSec: 3.5, maxAtOnce: 3,
        updrafts: [{ x: 145, y: 295, rx: 42, ry: 120 }, { x: 335, y: 295, rx: 42, ry: 120 }],
        waves: [foe('pengawal', 90), foe('tajam', 390), foe('pengawal', 150), foe('tajam', 330), foe('pengawal', 365)],
      },
      {
        name: 'Laksamana Angin',
        goal: 'BOS BABAK 3: Tumbangkan 3 lapis benang Laksamana Angin di langit pantai!',
        time: 124, windBase: 120, windRange: 62, windSec: 3.8, maxAtOnce: 3,
        updrafts: [{ x: 240, y: 300, rx: 48, ry: 125 }],
        waves: [
          foe('pengawal', 95),
          foe('tajam', 385),
          foe('bos', 340, { name: 'Laksamana Angin', layers: 3, hp: 116, bossStyle: 'admiral' }),
        ],
      },

      // BABAK 4: ATAP KOTA TUA (Lv 31-40)
      {
        name: 'Lampu Jendela Senja',
        goal: 'Waspadai awan petir ringan, hindari Tarik di dalam zona listriknya.',
        time: 104, windBase: 104, windRange: 54, windSec: 4.0, maxAtOnce: 3,
        storms: [{ x: 240, y: 230, r: 50 }],
        waves: [foe('lincah', 95), foe('tajam', 385), foe('pengawal', 150), foe('tajam', 340)],
      },
      {
        name: 'Menara Jam Tua',
        goal: 'Awan petir melayang di atas menara, manfaatkan jalur samping untuk memotong.',
        time: 106, windBase: 108, windRange: 56, windSec: 3.9, maxAtOnce: 3,
        storms: [{ x: 155, y: 220, r: 48 }],
        updrafts: [{ x: 345, y: 315, rx: 42, ry: 115 }],
        waves: [foe('pengawal', 100), foe('tajam', 380), foe('lincah', 155), foe('tajam', 330), foe('pengawal', 115)],
      },
      {
        name: 'Lorong Genteng Kolonial',
        goal: 'Ulur untuk melintas aman saat awan petir berkilat, lalu serang dari belakang.',
        time: 108, windBase: 112, windRange: 58, windSec: 3.8, maxAtOnce: 3,
        storms: [{ x: 325, y: 225, r: 48 }],
        updrafts: [{ x: 140, y: 310, rx: 42, ry: 115 }],
        waves: [foe('tajam', 95), foe('pengawal', 385), foe('tajam', 150), foe('pengawal', 340), foe('lincah', 365)],
      },
      {
        name: 'Balkon Cahaya Hangat',
        goal: 'Dua awan petir mengapit langit kota, kuasai celah tengahnya.',
        time: 108, windBase: 114, windRange: 60, windSec: 3.8, maxAtOnce: 3,
        storms: [{ x: 120, y: 215, r: 44 }, { x: 360, y: 215, r: 44 }],
        updrafts: [{ x: 240, y: 320, rx: 44, ry: 120 }],
        waves: [foe('pengawal', 90), foe('tajam', 390), foe('lincah', 150), foe('tajam', 330), foe('pengawal', 120)],
      },
      {
        name: 'Kilat di Atas Pasar',
        goal: 'Putuskan pengawal kembar dan rebut layangan mereka untuk mengisi Betot Kilat.',
        time: 110, windBase: 118, windRange: 62, windSec: 3.7, maxAtOnce: 3,
        storms: [{ x: 240, y: 210, r: 52 }],
        updrafts: [{ x: 130, y: 325, rx: 40, ry: 112 }, { x: 350, y: 325, rx: 40, ry: 112 }],
        waves: [foe('pengawal', 95), foe('pengawal', 385), foe('tajam', 150), foe('tajam', 340), foe('lincah', 110)],
      },
      {
        name: 'Jaringan Kabel Senja',
        goal: 'Serangan silang cepat dari lima layangan elit kota tua.',
        time: 112, windBase: 120, windRange: 64, windSec: 3.6, maxAtOnce: 3,
        storms: [{ x: 175, y: 245, r: 46 }],
        updrafts: [{ x: 335, y: 290, rx: 44, ry: 118 }],
        waves: [foe('tajam', 95), foe('tajam', 385), foe('pengawal', 145), foe('tajam', 345), foe('pengawal', 120)],
      },
      {
        name: 'Gema Lonceng Malam',
        goal: 'Tiga pengawal dan dua penyerang tajam menjaga langit kota tua.',
        time: 114, windBase: 122, windRange: 64, windSec: 3.5, maxAtOnce: 3,
        storms: [{ x: 310, y: 235, r: 48 }],
        updrafts: [{ x: 145, y: 295, rx: 44, ry: 118 }],
        waves: [foe('pengawal', 90), foe('tajam', 390), foe('pengawal', 150), foe('tajam', 335), foe('pengawal', 360)],
      },
      {
        name: 'Badai Atap Selatan',
        goal: 'Awan petir kembar berdenyut, atur ritme Tarik dan Ulur dengan cermat.',
        time: 115, windBase: 125, windRange: 66, windSec: 3.4, maxAtOnce: 3,
        storms: [{ x: 140, y: 225, r: 46 }, { x: 340, y: 250, r: 46 }],
        updrafts: [{ x: 240, y: 310, rx: 46, ry: 122 }],
        waves: [foe('tajam', 95), foe('pengawal', 385), foe('tajam', 150), foe('pengawal', 340), foe('tajam', 120), foe('lincah', 360)],
      },
      {
        name: 'Pengawal Istana Kota',
        goal: 'Runtuhkan barisan pengawal terakhir sebelum duel puncak Raja Atap.',
        time: 116, windBase: 126, windRange: 66, windSec: 3.4, maxAtOnce: 3,
        storms: [{ x: 240, y: 220, r: 50 }],
        updrafts: [{ x: 135, y: 300, rx: 42, ry: 116 }, { x: 345, y: 300, rx: 42, ry: 116 }],
        waves: [foe('pengawal', 90), foe('tajam', 390), foe('pengawal', 150), foe('tajam', 330), foe('pengawal', 120), foe('tajam', 365)],
      },
      {
        name: 'Raja Atap',
        goal: 'BOS BABAK 4: Putuskan 3 lapis gelasan baja Raja Atap di tengah awan petir!',
        time: 126, windBase: 122, windRange: 64, windSec: 3.6, maxAtOnce: 3,
        storms: [{ x: 135, y: 215, r: 44 }, { x: 345, y: 215, r: 44 }],
        updrafts: [{ x: 240, y: 315, rx: 48, ry: 125 }],
        waves: [
          foe('pengawal', 95),
          foe('tajam', 385),
          foe('bos', 345, { name: 'Raja Atap', layers: 3, hp: 128, bossStyle: 'king' }),
        ],
      },

      // BABAK 5: PUNCAK LANGIT EMAS (Lv 41-50)
      {
        name: 'Gerbang Awan Emas',
        goal: 'Terbang di atas lautan awan fajar, taklukkan penantang puncak pertama.',
        time: 110, windBase: 116, windRange: 60, windSec: 3.8, maxAtOnce: 3,
        updrafts: [{ x: 240, y: 300, rx: 48, ry: 125 }],
        waves: [foe('tajam', 95), foe('pengawal', 385), foe('tajam', 150), foe('pengawal', 340), foe('tajam', 120)],
      },
      {
        name: 'Cahaya Candi Puncak',
        goal: 'Kombinasi pusaran udara dan awan petir menuntut manuver presisi.',
        time: 112, windBase: 120, windRange: 62, windSec: 3.7, maxAtOnce: 3,
        updrafts: [{ x: 145, y: 310, rx: 44, ry: 120 }, { x: 335, y: 310, rx: 44, ry: 120 }],
        storms: [{ x: 240, y: 215, r: 48 }],
        waves: [foe('pengawal', 95), foe('tajam', 385), foe('tajam', 150), foe('pengawal', 340), foe('tajam', 365)],
      },
      {
        name: 'Sayap Fajar Merah',
        goal: 'Enam lawan puncak bergantian naik, rebut layangan putus untuk jaga nyawa.',
        time: 115, windBase: 122, windRange: 64, windSec: 3.6, maxAtOnce: 3,
        updrafts: [{ x: 240, y: 295, rx: 50, ry: 126 }],
        waves: [foe('lincah', 90), foe('tajam', 390), foe('pengawal', 150), foe('tajam', 330), foe('pengawal', 120), foe('tajam', 360)],
      },
      {
        name: 'Gelasan Surya Kencana',
        goal: 'Gunakan Betot Kilat saat dua benang lawan bersilangan berdekatan.',
        time: 116, windBase: 126, windRange: 66, windSec: 3.5, maxAtOnce: 3,
        updrafts: [{ x: 135, y: 290, rx: 44, ry: 120 }],
        storms: [{ x: 335, y: 225, r: 48 }],
        waves: [foe('tajam', 95), foe('pengawal', 385), foe('tajam', 145), foe('pengawal', 345), foe('tajam', 115), foe('pengawal', 370)],
      },
      {
        name: 'Duel Puncak Kembar',
        goal: 'Angin puncak bertiup deras, kuasai posisi atas sebelum menukik.',
        time: 118, windBase: 128, windRange: 68, windSec: 3.4, maxAtOnce: 3,
        updrafts: [{ x: 145, y: 315, rx: 42, ry: 118 }, { x: 335, y: 280, rx: 42, ry: 118 }],
        storms: [{ x: 240, y: 225, r: 46 }],
        waves: [foe('pengawal', 95), foe('tajam', 385), foe('pengawal', 150), foe('tajam', 340), foe('tajam', 120), foe('pengawal', 365)],
      },
      {
        name: 'Serbuan Awan Keemasan',
        goal: 'Gelombang cepat layangan elit, tahan ritme Jepretan Gelasan.',
        time: 118, windBase: 130, windRange: 68, windSec: 3.4, maxAtOnce: 3,
        updrafts: [{ x: 240, y: 305, rx: 50, ry: 128 }],
        storms: [{ x: 125, y: 215, r: 44 }, { x: 355, y: 215, r: 44 }],
        waves: [foe('tajam', 90), foe('tajam', 390), foe('pengawal', 145), foe('pengawal', 345), foe('tajam', 115), foe('tajam', 370)],
      },
      {
        name: 'Tarian Naga Fajar',
        goal: 'Lawan berkecepatan tinggi melintas di langit emas, rebut setiap layangan putus.',
        time: 120, windBase: 132, windRange: 70, windSec: 3.3, maxAtOnce: 3,
        updrafts: [{ x: 140, y: 300, rx: 44, ry: 122 }, { x: 340, y: 300, rx: 44, ry: 122 }],
        storms: [{ x: 240, y: 205, r: 48 }],
        waves: [foe('lincah', 95), foe('tajam', 385), foe('pengawal', 150), foe('tajam', 340), foe('pengawal', 115), foe('tajam', 370)],
      },
      {
        name: 'Benteng Langit Nusantara',
        goal: 'Enam penjaga langit terakhir berjaga rapat di atas awan emas.',
        time: 122, windBase: 134, windRange: 70, windSec: 3.2, maxAtOnce: 3,
        updrafts: [{ x: 240, y: 310, rx: 50, ry: 128 }],
        storms: [{ x: 130, y: 220, r: 45 }, { x: 350, y: 220, r: 45 }],
        waves: [foe('pengawal', 90), foe('tajam', 390), foe('pengawal', 145), foe('tajam', 345), foe('pengawal', 120), foe('tajam', 365)],
      },
      {
        name: 'Ambang Singgasana Langit',
        goal: 'Ujian pamungkas sebelum menghadapi Maharaja Langit di puncak tertinggi!',
        time: 124, windBase: 136, windRange: 72, windSec: 3.2, maxAtOnce: 3,
        updrafts: [{ x: 145, y: 295, rx: 44, ry: 120 }, { x: 335, y: 295, rx: 44, ry: 120 }],
        storms: [{ x: 240, y: 210, r: 48 }],
        waves: [foe('pengawal', 95), foe('tajam', 385), foe('pengawal', 150), foe('tajam', 340), foe('pengawal', 115), foe('tajam', 370)],
      },
      {
        name: 'Maharaja Langit',
        goal: 'BOS AKHIR BABAK 5: Taklukkan 3 lapis benang naga raksasa Maharaja Langit!',
        time: 135, windBase: 128, windRange: 68, windSec: 3.5, maxAtOnce: 3,
        updrafts: [{ x: 140, y: 310, rx: 46, ry: 124 }, { x: 340, y: 310, rx: 46, ry: 124 }],
        storms: [{ x: 240, y: 205, r: 46 }],
        waves: [
          foe('pengawal', 95),
          foe('tajam', 385),
          foe('bos', 340, { name: 'Maharaja Langit', layers: 3, hp: 144, bossStyle: 'dragon' }),
        ],
      },
    ];

    return defs.map((d, idx) => ({
      level: idx + 1,
      chapter: Math.floor(idx / 10) + 1,
      chapterTitle: CHAPTERS[Math.floor(idx / 10)].title,
      name: d.name,
      goal: d.goal,
      timeLimit: d.time,
      windBase: d.windBase,
      windRange: d.windRange,
      windChangeSec: d.windSec,
      maxAtOnce: d.maxAtOnce,
      updrafts: d.updrafts || [],
      storms: d.storms || [],
      waves: d.waves,
      isBoss: (idx + 1) % 10 === 0,
    }));
  }

  const campaign = makeCampaign();

  /* ---------- Geometri Benang & Pembantu Fisika ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpAngle(a, b, t) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  function computeStringControl(ax, ay, kx, ky, tautness, windX) {
    const mx = (ax + kx) * 0.5;
    const my = (ay + ky) * 0.5;
    const slack = 1 - clamp(tautness, 0, 1);
    const sag = 10 + slack * 62;
    const windBow = windX * 0.24 * (0.28 + slack * 0.85);
    return { cx: mx + windBow, cy: my + sag };
  }

  function sampleBezierPoints(ax, ay, cx, cy, kx, ky, segs) {
    const n = segs || STRING_SEGS;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      pts.push({
        x: u * u * ax + 2 * u * t * cx + t * t * kx,
        y: u * u * ay + 2 * u * t * cy + t * t * ky,
        t,
      });
    }
    return pts;
  }

  function segmentIntersect(p1, p2, p3, p4) {
    const rX = p2.x - p1.x;
    const rY = p2.y - p1.y;
    const sX = p4.x - p3.x;
    const sY = p4.y - p3.y;
    const denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 1e-6) return null;
    const qpX = p3.x - p1.x;
    const qpY = p3.y - p1.y;
    const u = (qpX * sY - qpY * sX) / denom;
    const v = (qpX * rY - qpY * rX) / denom;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
      return { x: p1.x + u * rX, y: p1.y + u * rY, u, v };
    }
    return null;
  }

  function findStringCrossing(ptsA, ptsB) {
    // Abaikan segmen paling bawah dekat gulungan agar tidak tabrakan semu di tanah
    for (let i = 1; i < ptsA.length - 1; i++) {
      for (let j = 1; j < ptsB.length - 1; j++) {
        const hit = segmentIntersect(ptsA[i], ptsA[i + 1], ptsB[j], ptsB[j + 1]);
        if (hit) {
          return {
            x: hit.x,
            y: hit.y,
            tA: lerp(ptsA[i].t, ptsA[i + 1].t, hit.u),
            tB: lerp(ptsB[j].t, ptsB[j + 1].t, hit.v),
          };
        }
      }
    }
    return null;
  }

  function makeRandom(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Satu layangan, dengan kendali dan fisika yang sama di semua mode ---------- */
  function createPilot(wind, emit, anchorX = PLAYER_ANCHOR_X, x = 240, y = 390) {
    const round = {
      wind,
      left: SKY_LEFT,
      right: SKY_RIGHT,
      top: SKY_TOP,
      updrafts: [],
      storms: [],
      charge: 20,
      burstTimer: 0,
      player: {
        x,
        y,
        vx: 0,
        vy: -30,
        angle: -Math.PI / 2,
        anchorX,
        anchorY: PLAYER_ANCHOR_Y,
        tautness: 0.45,
        pulling: false,
        wasPulling: false,
        snapTimer: 0,
        tension: 0,
        invuln: 1.0,
        clashing: false,
        clashPoint: null,
        clashEnemyId: null,
        ctrl: { cx: 240, cy: 500 },
        pts: [],
      },
      control: {
        hasTarget: false,
        targetX: 240,
        targetY: 260,
        dirX: 0,
        dirY: 0,
        pull: false,
        triggerBurst: false,
      },
      setControl,
      triggerBurst,
      updatePlayer,
      updateString,
    };

    function triggerBurst() {
      if (round.done || round.charge < 100 || round.burstTimer > 0) return false;
      round.charge = 0;
      round.burstTimer = 2.4;
      round.player.tension = Math.max(0, round.player.tension - 35);
      emit('burst', { x: round.player.x, y: round.player.y });
      return true;
    }

    function setControl(ctrl) {
      if ('hasTarget' in ctrl) round.control.hasTarget = Boolean(ctrl.hasTarget);
      if ('targetX' in ctrl) round.control.targetX = ctrl.targetX;
      if ('targetY' in ctrl) round.control.targetY = ctrl.targetY;
      if ('dirX' in ctrl) round.control.dirX = ctrl.dirX;
      if ('dirY' in ctrl) round.control.dirY = ctrl.dirY;
      if ('pull' in ctrl) round.control.pull = Boolean(ctrl.pull);
      if (ctrl.triggerBurst) triggerBurst();
    }

    function updatePlayer(dt) {
      if (round.burstTimer > 0) round.burstTimer = Math.max(0, round.burstTimer - dt);
      const p = round.player;
      const c = round.control;
      const burst = round.burstTimer > 0;
      const pulling = Boolean(c.pull || burst);

      if (pulling && !p.wasPulling) {
        p.snapTimer = 0.72; // Jepretan Gelasan: bonus daya potong saat baru tarik!
        emit('pull', { x: p.x, y: p.y });
      }
      p.wasPulling = pulling;
      p.pulling = pulling;
      if (p.snapTimer > 0) p.snapTimer = Math.max(0, p.snapTimer - dt);
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

      // Tegangan benang & ketegangan geometris (tautness)
      const targetTaut = burst ? 0.98 : pulling ? 0.94 : 0.16;
      p.tautness = lerp(p.tautness, targetTaut, clamp(dt * 8.5, 0, 1));

      // Tentukan vektor arah gerak
      let wantX = 0;
      let wantY = 0;
      let hasSteer = false;

      if (c.dirX !== 0 || c.dirY !== 0) {
        const len = Math.hypot(c.dirX, c.dirY) || 1;
        wantX = c.dirX / len;
        wantY = c.dirY / len;
        hasSteer = true;
      } else if (c.hasTarget) {
        const dx = c.targetX - p.x;
        const dy = c.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          const factor = clamp(dist / 58, 0.25, 1);
          wantX = (dx / dist) * factor;
          wantY = (dy / dist) * factor;
          hasSteer = true;
        }
      }

      const maxSpd = burst ? 365 : pulling ? 305 : 215;
      let ax = 0;
      let ay = 0;

      if (pulling) {
        // TARIK: melesat tajam ke arah bidikan dengan kendali rapat
        if (hasSteer) {
          ax += wantX * maxSpd * 4.4;
          ay += wantY * maxSpd * 4.4;
        } else {
          // Tarik tanpa arah: menukik tipis ke arah hidung
          ax += Math.cos(p.angle) * 240;
          ay += Math.sin(p.angle) * 240 + 45;
        }
        // Pengaruh angin kecil saat benang tegang
        ax += round.wind.x * 0.55;
      } else {
        // ULUR: naik ringan terbawa arah angin & berputar lincah
        ax += round.wind.x * 1.95;
        ay += round.wind.y * 1.4 - 64;
        if (hasSteer) {
          ax += wantX * maxSpd * 3.1;
          ay += wantY * maxSpd * 3.1;
        }
      }

      // Efek pusaran udara naik (Updraft)
      for (let i = 0; i < round.updrafts.length; i++) {
        const u = round.updrafts[i];
        const nx = (p.x - u.x) / u.rx;
        const ny = (p.y - u.y) / u.ry;
        if (nx * nx + ny * ny <= 1) {
          ay -= 320;
          round.charge = Math.min(100, round.charge + 14 * dt);
          p.tension = Math.max(0, p.tension - 22 * dt);
        }
      }

      // Efek awan petir ringan (Babak 4+)
      for (let i = 0; i < round.storms.length; i++) {
        const s = round.storms[i];
        if (s.active && Math.hypot(p.x - s.x, p.y - s.y) < s.r) {
          if (pulling && !burst && p.invuln <= 0) {
            p.tension = Math.min(100, p.tension + 26 * dt);
          }
        }
      }

      // Integrasi kecepatan dengan redaman halus
      const damp = pulling ? 0.88 : 0.91;
      p.vx = (p.vx + ax * dt) * Math.pow(damp, dt * 60);
      p.vy = (p.vy + ay * dt) * Math.pow(damp, dt * 60);

      const spd = Math.hypot(p.vx, p.vy);
      if (spd > maxSpd) {
        p.vx = (p.vx / spd) * maxSpd;
        p.vy = (p.vy / spd) * maxSpd;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Batas langit
      if (p.x < round.left) { p.x = round.left; p.vx = Math.abs(p.vx) * 0.4; }
      if (p.x > round.right) { p.x = round.right; p.vx = -Math.abs(p.vx) * 0.4; }
      if (p.y < round.top) { p.y = round.top; p.vy = Math.abs(p.vy) * 0.35; }
      if (p.y > SKY_BOTTOM) { p.y = SKY_BOTTOM; p.vy = -Math.abs(p.vy) * 0.4; }

      // Orientasi hidung layangan
      if (spd > 24) {
        const targetAng = Math.atan2(p.vy, p.vx);
        p.angle = lerpAngle(p.angle, targetAng, clamp(dt * 11, 0, 1));
      } else {
        p.angle = lerpAngle(p.angle, -Math.PI / 2 + round.wind.x * 0.004, clamp(dt * 5, 0, 1));
      }

      // Perubahan tegangan dasar di luar adu gesek
      if (burst) {
        p.tension = Math.max(0, p.tension - 30 * dt);
      } else if (pulling) {
        if (p.tension < 92) p.tension = Math.min(92, p.tension + 7 * dt);
      } else {
        p.tension = Math.max(0, p.tension - 54 * dt);
      }

      updateString();
    }

    function updateString() {
      const p = round.player;
      p.ctrl = computeStringControl(p.anchorX, p.anchorY, p.x, p.y, p.tautness, round.wind.x);
      p.pts = sampleBezierPoints(p.anchorX, p.anchorY, p.ctrl.cx, p.ctrl.cy, p.x, p.y, STRING_SEGS);
    }

    updateString();
    return round;
  }

  /* ---------- Simulasi Ronde Murni (Bisa Diuji di Node) ---------- */
  function createRound(levelDef, onEvent) {
    const emit = onEvent || (() => {});
    const windDir0 = Math.random() < 0.5 ? 1 : -1;
    const windInitMag = levelDef.windBase;

    const round = createPilot({
      x: windDir0 * windInitMag,
      y: -14,
      targetX: windDir0 * windInitMag,
      targetY: -14,
      timer: levelDef.windChangeSec,
    }, emit);
    Object.assign(round, {
      level: levelDef.level,
      chapter: levelDef.chapter,
      levelDef,
      elapsed: 0,
      timeLeft: levelDef.timeLimit,
      score: 0,
      lives: MAX_LIVES,
      combo: 0,
      comboTimer: 0,
      maxCombo: 0,
      cutCount: 0,
      totalEnemies: levelDef.waves.length,
      rebutCount: 0,
      done: false,
      result: null,
      stars: 0,
      clearGrace: 0,
      nextWaveIdx: 0,
      nextEnemyId: 1,
      clashTickAccum: 0,
      updrafts: levelDef.updrafts.map((u) => ({ x: u.x, y: u.y, rx: u.rx, ry: u.ry })),
      storms: levelDef.storms.map((s, idx) => ({
        x: s.x,
        y: s.y,
        r: s.r,
        phase: idx * 1.9,
        active: false,
      })),
      enemies: [],
      drifting: [],
      crossings: [],
    });

    function spawnEnemy(spec) {
      const arch = ARCHETYPES[spec.kind] || ARCHETYPES.pemula;
      const chapScale = 1 + (levelDef.chapter - 1) * 0.08;
      const maxHp = Math.round((spec.hp || arch.hp) * (spec.kind === 'bos' ? 1 : chapScale));
      const pal = ENEMY_PALETTES[(round.nextEnemyId - 1 + levelDef.level) % ENEMY_PALETTES.length];
      const anchorX = clamp(spec.anchorX + (Math.random() - 0.5) * 26, 62, W - 62);
      const startX = clamp(anchorX + (anchorX < W / 2 ? 36 : -36), 60, W - 60);
      const startY = 120 + Math.random() * 140;
      const layers = spec.layers || 1;
      const enemy = {
        id: round.nextEnemyId++,
        kind: spec.kind,
        name: spec.name || (spec.kind === 'bos' ? 'Bos Layangan' : ''),
        isBoss: spec.kind === 'bos',
        bossStyle: spec.bossStyle || 'hawk',
        palette: pal,
        x: startX,
        y: startY,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        anchorX,
        anchorY: GROUND_Y + 14,
        tautness: 0.55,
        pulling: false,
        hp: maxHp,
        maxHp,
        layers,
        maxLayers: layers,
        speed: arch.speed * (0.94 + Math.random() * 0.12),
        pullPow: arch.pullPow * (1 + (levelDef.chapter - 1) * 0.05),
        ulurPow: arch.ulurPow,
        pullRate: arch.pullRate,
        scoreVal: arch.score,
        scale: arch.scale,
        aiTimer: 0.4 + Math.random() * 0.9,
        goalX: clamp(120 + Math.random() * 240, 64, W - 64),
        goalY: clamp(110 + Math.random() * 230, 86, 390),
        flash: 0,
        ctrl: { cx: anchorX, cy: 360 },
        pts: [],
      };
      round.enemies.push(enemy);
      emit('spawn', { enemy });
    }

    function fillWave() {
      while (round.enemies.length < levelDef.maxAtOnce && round.nextWaveIdx < levelDef.waves.length) {
        spawnEnemy(levelDef.waves[round.nextWaveIdx++]);
      }
    }

    function shiftWind() {
      const dir = Math.random() < 0.5 ? -1 : 1;
      const mag = levelDef.windBase + (Math.random() - 0.35) * levelDef.windRange;
      round.wind.targetX = clamp(dir * Math.max(26, mag), -155, 155);
      round.wind.targetY = -28 + Math.random() * 30;
      round.wind.timer = levelDef.windChangeSec * (0.8 + Math.random() * 0.4);
      emit('wind', { x: round.wind.targetX, y: round.wind.targetY });
    }

    function addDriftingKite(fromEnemy, isBossBonus) {
      const drift = {
        id: round.nextEnemyId++,
        x: fromEnemy.x,
        y: fromEnemy.y,
        vx: round.wind.x * 0.55 + (Math.random() - 0.5) * 45,
        vy: -32,
        angle: fromEnemy.angle,
        spin: (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * 1.4),
        palette: fromEnemy.palette,
        scale: isBossBonus ? 1.05 : fromEnemy.scale * 0.95,
        isBoss: Boolean(fromEnemy.isBoss && !isBossBonus),
        bossStyle: fromEnemy.bossStyle,
        life: 9.0,
        bonus: isBossBonus ? 180 : fromEnemy.isBoss ? 280 : 165,
      };
      round.drifting.push(drift);
    }

    function computeStars() {
      if (round.lives >= MAX_LIVES && (round.rebutCount >= 1 || round.timeLeft >= levelDef.timeLimit * 0.42)) {
        return 3;
      }
      if (round.lives >= 2 || round.rebutCount >= 1) return 2;
      return 1;
    }

    function finishRound(result, reason) {
      if (round.done) return;
      round.done = true;
      round.result = result;
      if (result === 'win') {
        const clearBonus = 340 + round.lives * 130 + Math.min(300, Math.round(round.timeLeft * 3.2));
        round.score = Math.round(round.score + clearBonus);
        round.stars = computeStars();
      } else {
        round.score = Math.round(round.score);
        round.stars = 0;
      }
      emit('end', {
        result: round.result,
        stars: round.stars,
        score: round.score,
        reason,
        rebutCount: round.rebutCount,
        lives: round.lives,
        timeLeft: round.timeLeft,
      });
    }

    function updateEnemies(dt) {
      const p = round.player;
      for (let i = 0; i < round.enemies.length; i++) {
        const e = round.enemies[i];
        if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 4);
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiTimer = e.isBoss ? 0.85 + Math.random() * 0.9 : 1.0 + Math.random() * 1.4;
          e.pulling = Math.random() < e.pullRate;
          if (e.isBoss) {
            // Pola khas Bos: bergantian naik tinggi lalu menukik menyilang ke sisi pemain
            if (e.pulling) {
              e.goalX = clamp(p.x + (p.x < W / 2 ? 92 : -92) + (Math.random() - 0.5) * 60, 52, W - 52);
              e.goalY = clamp(p.y - 24 + (Math.random() - 0.5) * 80, 92, 410);
            } else {
              e.goalX = clamp(90 + Math.random() * 300, 56, W - 56);
              e.goalY = clamp(82 + Math.random() * 110, 78, 220);
            }
          } else if (e.kind === 'tajam') {
            // Tajam: aktif mencari silang benang
            const crossSide = p.x < e.anchorX ? -68 : 68;
            e.goalX = clamp(p.x + crossSide + (Math.random() - 0.5) * 70, 48, W - 48);
            e.goalY = clamp(120 + Math.random() * 260, 82, 420);
          } else if (e.kind === 'pengawal') {
            // Pengawal: menjaga koridor atas
            e.goalX = clamp(80 + Math.random() * 320, 56, W - 56);
            e.goalY = clamp(88 + Math.random() * 165, 80, 290);
          } else {
            // Pemula & Lincah: berpatroli di sekitar sisi jangkarnya
            const base = e.anchorX < W / 2 ? 175 : 305;
            e.goalX = clamp(base + (Math.random() - 0.5) * 210, 52, W - 52);
            e.goalY = clamp(105 + Math.random() * 255, 84, 410);
          }
        }

        const dx = e.goalX - e.x;
        const dy = e.goalY - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const spd = e.pulling ? e.speed * 1.15 : e.speed * 0.85;
        const ax = (dx / dist) * spd * 2.8 + (e.pulling ? round.wind.x * 0.4 : round.wind.x * 1.2);
        const ay = (dy / dist) * spd * 2.8 + (e.pulling ? 18 : -28);

        e.vx = (e.vx + ax * dt) * Math.pow(0.9, dt * 60);
        e.vy = (e.vy + ay * dt) * Math.pow(0.9, dt * 60);
        const curSpd = Math.hypot(e.vx, e.vy);
        if (curSpd > spd) {
          e.vx = (e.vx / curSpd) * spd;
          e.vy = (e.vy / curSpd) * spd;
        }
        e.x = clamp(e.x + e.vx * dt, SKY_LEFT + 8, SKY_RIGHT - 8);
        e.y = clamp(e.y + e.vy * dt, SKY_TOP + 8, SKY_BOTTOM - 36);

        if (curSpd > 16) {
          e.angle = lerpAngle(e.angle, Math.atan2(e.vy, e.vx), clamp(dt * 8, 0, 1));
        }
        e.tautness = lerp(e.tautness, e.pulling ? 0.9 : 0.24, clamp(dt * 6, 0, 1));
        e.ctrl = computeStringControl(e.anchorX, e.anchorY, e.x, e.y, e.tautness, round.wind.x);
        e.pts = sampleBezierPoints(e.anchorX, e.anchorY, e.ctrl.cx, e.ctrl.cy, e.x, e.y, STRING_SEGS);
      }
    }

    function resolveStringClashes(dt) {
      const p = round.player;
      const burst = round.burstTimer > 0;
      const pSpeed = Math.hypot(p.vx, p.vy);
      round.crossings = [];
      p.clashing = false;
      p.clashPoint = null;
      p.clashEnemyId = null;

      let winningClash = false;

      for (let i = round.enemies.length - 1; i >= 0; i--) {
        const e = round.enemies[i];
        const hit = findStringCrossing(p.pts, e.pts);
        if (!hit) continue;

        p.clashing = true;
        p.clashPoint = { x: hit.x, y: hit.y };
        p.clashEnemyId = e.id;

        // Hitung daya gesek gelasan pemain vs lawan
        let playerPower;
        if (burst) {
          playerPower = 175;
        } else if (p.pulling) {
          const snapBonus = p.snapTimer > 0 ? 44 : 0;
          const heightBonus = p.y < e.y + 22 ? 22 : 0;
          const momBonus = pSpeed > 155 ? 16 : 0;
          playerPower = 68 + snapBonus + heightBonus + momBonus;
        } else {
          playerPower = 20;
        }

        const enemyPower = e.pulling ? e.pullPow : e.ulurPow;
        const playerWins = p.pulling && playerPower >= enemyPower;
        if (playerWins) winningClash = true;

        // Hanya Tarik yang memotong, dan gesekan ikut laju layangan. Diam atau sekadar menahan tombol tidak cukup.
        const dmg = p.pulling
          ? playerPower * (playerWins ? 1.18 : 0.52) * CUT_RATE * clamp(pSpeed / 130, 0.3, 1) * dt
          : 0;
        e.hp -= dmg;
        e.flash = 1;

        // Isi meteran Betot Kilat dari percikan gesekan
        round.charge = Math.min(100, round.charge + (playerWins ? 18 : 9) * dt);

        // Tegangan benang pemain saat adu gesek
        if (p.invuln <= 0 && !burst) {
          if (p.pulling) {
            p.tension += (playerWins ? 13 : 36) * dt;
          } else {
            p.tension += 10 * dt;
          }
        }

        round.crossings.push({ x: hit.x, y: hit.y, winning: playerWins, enemyId: e.id });

        // Cek apakah benang lawan putus!
        if (e.hp <= 0) {
          if (e.layers > 1) {
            e.layers -= 1;
            e.hp = e.maxHp;
            e.flash = 1;
            e.y = Math.max(SKY_TOP + 24, e.y - 44);
            e.vy = -120;
            round.score += 160;
            round.charge = Math.min(100, round.charge + 30);
            addDriftingKite(e, true); // Bos menjatuhkan layangan bonus untuk direbut!
            shiftWind();
            emit('boss-layer', { x: hit.x, y: hit.y, enemy: e, layersLeft: e.layers });
          } else {
            round.enemies.splice(i, 1);
            round.cutCount += 1;
            round.combo += 1;
            round.comboTimer = 6.8;
            if (round.combo > round.maxCombo) round.maxCombo = round.combo;
            const comboPts = Math.min(round.combo - 1, 5) * 30;
            const pts = e.scoreVal + comboPts;
            round.score += pts;
            round.charge = Math.min(100, round.charge + 28);
            p.tension = Math.max(0, p.tension - 22);
            addDriftingKite(e, false);
            emit('cut', { x: hit.x, y: hit.y, kiteX: e.x, kiteY: e.y, pts, combo: round.combo, enemy: e });
            fillWave();
          }
        }
      }

      if (p.clashing) {
        round.clashTickAccum += dt;
        if (round.clashTickAccum >= 0.22) {
          round.clashTickAccum = 0;
          if (winningClash) round.score += 10;
          emit('clash', {
            x: p.clashPoint.x,
            y: p.clashPoint.y,
            winning: winningClash,
            burst,
          });
        }
      } else {
        round.clashTickAccum = 0.14;
      }

      // Cek apakah benang pemain putus karena terlalu tegang
      if (p.tension >= 100 && p.invuln <= 0) {
        round.lives -= 1;
        p.tension = 0;
        round.combo = 0;
        round.comboTimer = 0;
        emit('snap', { x: p.x, y: p.y, lives: round.lives });
        if (round.lives <= 0) {
          finishRound('lose', 'Ketiga benangmu putus saat adu gelasan.');
        } else {
          p.x = 240;
          p.y = 480;
          p.vx = 0;
          p.vy = -120;
          p.invuln = 2.0;
        }
      }
    }

    function updateDrifting(dt) {
      const p = round.player;
      for (let i = round.drifting.length - 1; i >= 0; i--) {
        const d = round.drifting[i];
        d.life -= dt;
        d.vx = lerp(d.vx, round.wind.x * 0.72, clamp(dt * 1.8, 0, 1));
        d.vy = Math.min(72, d.vy + 46 * dt);
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.angle += d.spin * dt;

        if (d.x < SKY_LEFT) { d.x = SKY_LEFT; d.vx = Math.abs(d.vx) * 0.6; }
        if (d.x > SKY_RIGHT) { d.x = SKY_RIGHT; d.vx = -Math.abs(d.vx) * 0.6; }

        // Cek REBUT oleh layangan pemain!
        const dist = Math.hypot(p.x - d.x, p.y - d.y);
        if (dist <= REBUT_RADIUS) {
          round.drifting.splice(i, 1);
          round.rebutCount += 1;
          let bonus = d.bonus;
          let healed = false;
          if (round.lives < MAX_LIVES) {
            round.lives += 1;
            healed = true;
          } else {
            bonus += 55;
          }
          round.score += bonus;
          p.tension = Math.max(0, p.tension - 48);
          round.charge = Math.min(100, round.charge + 46);
          emit('rebut', { x: d.x, y: d.y, bonus, healed, isBoss: d.isBoss });
          continue;
        }

        if (d.y > GROUND_Y - 6 || d.life <= 0) {
          round.drifting.splice(i, 1);
        }
      }
    }

    function update(dt) {
      if (round.done) return;
      round.elapsed += dt;
      round.timeLeft = Math.max(0, round.timeLeft - dt);

      if (round.comboTimer > 0) {
        round.comboTimer -= dt;
        if (round.comboTimer <= 0) round.combo = 0;
      }

      // Angin berubah dinamis
      round.wind.timer -= dt;
      if (round.wind.timer <= 0) shiftWind();
      round.wind.x = lerp(round.wind.x, round.wind.targetX, clamp(dt * 1.4, 0, 1));
      round.wind.y = lerp(round.wind.y, round.wind.targetY, clamp(dt * 1.4, 0, 1));

      // Denyut awan petir ringan (Babak 4+)
      for (let i = 0; i < round.storms.length; i++) {
        const s = round.storms[i];
        s.phase += dt * 1.5;
        s.active = Math.sin(s.phase) > 0.42;
      }

      round.updatePlayer(dt);
      updateEnemies(dt);
      resolveStringClashes(dt);
      if (round.done) return;
      updateDrifting(dt);

      // Cek kondisi menang (semua gelombang musuh sudah terputus)
      const allCut = round.nextWaveIdx >= levelDef.waves.length && round.enemies.length === 0;
      if (allCut) {
        if (round.drifting.length === 0) {
          finishRound('win', 'Semua layangan lawan berhasil diputus!');
          return;
        }
        round.clearGrace += dt;
        if (round.clearGrace >= 1.55) {
          finishRound('win', 'Semua layangan lawan berhasil diputus!');
          return;
        }
      }

      if (round.timeLeft <= 0) {
        if (allCut) finishRound('win', 'Semua layangan lawan berhasil diputus!');
        else finishRound('lose', 'Waktu sore telah habis sebelum semua lawan putus.');
      }
    }

    // Isi gelombang awal
    fillWave();
    round.update = update;
    return round;
  }

  /* ---------- Duel gelasan. Kedua pihak memakai satu angin dan satu titik silang. ---------- */
  function createDuelAi(skill, seed) {
    const random = makeRandom(seed ^ 0x91e10da5);
    const hard = skill === 'hard';
    const easy = skill === 'easy';
    let think = 0;
    let cool = false;
    let sweep = 1;
    return (dt, pilot, opponent, crossing) => {
      think -= dt;
      if (think > 0) return;
      think = (easy ? 0.68 : hard ? 0.1 : 0.29) * (0.8 + random() * 0.4);
      const p = pilot.player;
      if (p.tension > (easy ? 91 : hard ? 66 : 77)) cool = true;
      if (p.tension < 32) cool = false;
      if (crossing && Math.abs(p.y - opponent.y) > 58) sweep = p.y < opponent.y ? 1 : -1;
      const lead = hard ? 0.3 : easy ? 0 : 0.13;
      const error = (random() - 0.5) * (easy ? 180 : hard ? 16 : 70);
      // Jangkar AI ada di kanan. Terbang ke kiri lawan, lalu sapu naik-turun saat bersilang.
      const x = opponent.x + opponent.vx * lead - (easy ? 52 : 108) + error;
      const y = opponent.y + opponent.vy * lead + (crossing ? sweep * 86 : -16) + error;
      pilot.setControl({
        hasTarget: true,
        targetX: clamp(x, SKY_LEFT, SKY_RIGHT),
        targetY: clamp(y, SKY_TOP, SKY_BOTTOM),
        pull: !cool && (hard || random() < (easy ? 0.5 : 0.84)),
        triggerBurst: crossing && pilot.charge >= 100 && (!easy || random() < 0.25),
      });
    };
  }

  function cuttingPower(pilot, opponent) {
    const p = pilot.player;
    if (!p.pulling) return 0;
    const speed = Math.min(1, Math.hypot(p.vx, p.vy) / 145);
    return 10 + 12 * speed + (p.snapTimer > 0 ? 6 : 0) +
      (p.y + 20 < opponent.y ? 4 : 0) + (pilot.burstTimer > 0 ? 20 : 0);
  }

  function createDuel({ seed, skill }, net, emit, finish) {
    const online = Boolean(net && net.active);
    const guest = online && !net.first;
    const local = guest ? 1 : 0;
    const ai = online ? null : createDuelAi(skill, seed);
    const random = makeRandom(seed);
    const wind = { x: random() < 0.5 ? -54 : 54, y: -14 };
    let windTarget = wind.x;
    let windTimer = 4;
    const pilots = [0, 1].map((i) => {
      const pilot = createPilot(wind, i === local ? emit : () => {}, i ? 360 : 120, i ? 312 : 168, 275);
      // Sisakan jalur silang di luar sisi bertahan agar sudut tidak kebal serangan.
      if (i === 0) pilot.left += 56;
      else pilot.right -= 56;
      pilot.top = 82;
      Object.assign(pilot.player, {
        id: i + 1, hp: 100, maxHp: 100, invuln: 0, palette: ENEMY_PALETTES[4],
      });
      return pilot;
    });
    const me = pilots[local];
    const foe = pilots[1 - local];
    let tick = 0;
    let inputTick = 0;
    let waiting = online && !guest;
    let sendTimer = 0;
    let burstRequested = false;
    let clashTimer = 0;
    let finalFrame = null;
    const duel = {
      duel: true, done: false, wind, player: me.player, enemies: [foe.player],
      updrafts: [], storms: [], drifting: [], crossings: [],
      get charge() { return me.charge; },
      get burstTimer() { return me.burstTimer; },
      get foeBurst() { return foe.burstTimer > 0; },
      setControl: me.setControl, update, receive,
      triggerBurst() { if (!duel.done && me.charge >= 100) burstRequested = true; },
      pause() {
        burstRequested = false;
        waiting = online && !guest;
      },
    };

    function clash(dt, edge) {
      const hit = findStringCrossing(pilots[0].player.pts, pilots[1].player.pts);
      duel.crossings.length = 0;
      if (!hit) {
        clashTimer = 0;
        return 0;
      }
      // Hitung kedua serangan lebih dulu. Dua benang bisa putus pada langkah yang sama.
      if (!guest) {
        const power = pilots.map((pilot, i) => cuttingPower(pilot, pilots[1 - i].player));
        edge = Math.sign(power[0] - power[1]);
        pilots.forEach((pilot, i) => {
          const p = pilot.player;
          const incoming = power[1 - i];
          p.hp = Math.max(0, p.hp - incoming * dt);
          if (p.pulling && pilot.burstTimer <= 0) {
            p.tension = Math.min(100, p.tension + (incoming > power[i] ? 13 : 7) * dt);
            if (p.tension >= 100) p.hp = 0;
          }
          if (pilot.burstTimer <= 0 && (power[i] || incoming)) {
            pilot.charge = Math.min(100, pilot.charge + 18 * dt);
          }
        });
      }
      hit.winning = guest ? edge < 0 : edge > 0;
      duel.crossings.push(hit);
      clashTimer -= dt;
      if (clashTimer <= 0 && (me.player.pulling || foe.player.pulling)) {
        emit('clash', { ...hit, burst: me.burstTimer > 0 });
        clashTimer = 0.18;
      }
      return edge;
    }

    function advance(dt) {
      if (ai) ai(dt, foe, me.player, duel.crossings.length > 0);
      if (burstRequested) me.triggerBurst();
      burstRequested = false;
      windTimer -= dt;
      if (windTimer <= 0) {
        windTarget = -Math.sign(windTarget) * (34 + random() * 54);
        windTimer = 3 + random() * 3;
      }
      wind.x = lerp(wind.x, windTarget, Math.min(1, dt * 1.4));
      for (const pilot of pilots) pilot.updatePlayer(dt);
      return clash(dt);
    }

    function snapshot(edge) {
      const kites = pilots.map(({ player: p, charge, burstTimer }) => ({
        x: p.x, y: p.y, angle: p.angle, pulling: p.pulling, tautness: p.tautness,
        tension: p.tension, hp: p.hp, charge, burstTimer,
      }));
      return { seed, tick, wind: wind.x, edge, kites };
    }

    const within = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
    function validKite(k) {
      return k && within(k.x, SKY_LEFT, SKY_RIGHT) && within(k.y, SKY_TOP, SKY_BOTTOM) &&
        Number.isFinite(k.angle) && typeof k.pulling === 'boolean' && within(k.tautness, 0, 1) &&
        within(k.tension, 0, 100) && within(k.hp, 0, 100) && within(k.charge, 0, 100) &&
        within(k.burstTimer, 0, 2.4);
    }

    function display(frame) {
      const dt = (frame.tick - tick) / 60;
      tick = frame.tick;
      wind.x = frame.wind;
      frame.kites.forEach((k, i) => {
        const pilot = pilots[i];
        if (i === local) {
          if (k.pulling && !pilot.player.pulling) emit('pull', k);
          if (k.burstTimer && !pilot.burstTimer) emit('burst', k);
        }
        const { x, y, angle, pulling, tautness, tension, hp } = k;
        Object.assign(pilot.player, { x, y, angle, pulling, tautness, tension, hp });
        pilot.burstTimer = k.burstTimer;
        pilot.charge = k.charge;
        pilot.updateString();
      });
      clash(dt, frame.edge);
    }

    // Sisi pertama hanya menerima kendali. Sisi kedua hanya menampilkan keadaan dari sisi pertama.
    function receive(data, final) {
      if (!online || duel.done || finalFrame || !data || data.seed !== seed ||
          !Number.isSafeInteger(data.tick) || data.tick <= (guest ? tick : inputTick)) return;
      if (!guest) {
        const c = data.input;
        if (final || !c || !within(c.dirX, -1, 1) || !within(c.dirY, -1, 1) ||
            !within(c.targetX, SKY_LEFT, SKY_RIGHT) || !within(c.targetY, SKY_TOP, SKY_BOTTOM) ||
            typeof c.hasTarget !== 'boolean' || typeof c.pull !== 'boolean' || typeof c.triggerBurst !== 'boolean') return;
        inputTick = data.tick;
        waiting = false;
        foe.setControl(c);
        return;
      }
      if (!Array.isArray(data.kites) || data.kites.length !== 2 || !data.kites.every(validKite) ||
          !within(data.wind, -100, 100) || ![-1, 0, 1].includes(data.edge) ||
          final !== data.kites.some(k => k.hp === 0)) return;
      // shell.finish hanya berlaku saat bermain. Simpan hasil jika paket tiba sewaktu jeda.
      if (final) finalFrame = data;
      else display(data);
    }

    function end() {
      duel.done = true;
      const draw = !me.player.hp && !foe.player.hp;
      const won = me.player.hp > 0;
      const broken = won ? foe.player : me.player;
      finish({
        result: draw ? 'draw' : won ? 'win' : 'lose',
        title: draw ? 'Seri!' : won ? 'Kamu menang!' : 'Kamu kalah',
        message: draw ? 'Kedua benang putus bersamaan.' :
          (won ? 'Benang lawan' : 'Benangmu') + (broken.tension >= 100 ? ' putus karena terlalu tegang.' : ' terpotong.'),
      });
    }

    function update(dt) {
      if (duel.done) return;
      if (finalFrame) {
        display(finalFrame);
        end();
        return;
      }
      sendTimer += dt;
      const send = sendTimer >= 1 / 30;
      if (send) sendTimer = 0;
      if (guest) {
        if (send) {
          const sent = net.send({ seed, tick: ++inputTick, input: { ...me.control, triggerBurst: burstRequested } });
          if (sent !== false) burstRequested = false;
        }
        return;
      }
      if (waiting) return;
      tick++;
      const edge = advance(dt);
      if (!me.player.hp || !foe.player.hp) {
        if (online) net.publish(snapshot(edge));
        end();
      } else if (online && send) {
        net.send(snapshot(edge));
      }
    }

    return duel;
  }

  /* ---------- Antarmuka ---------- */
  if (typeof window === 'undefined' && typeof module === 'object') {
    module.exports = { createDuel, SKY_LEFT, SKY_RIGHT, SKY_TOP, SKY_BOTTOM };
    return;
  }
  if (typeof window === 'undefined' || !window.Supis || !window.Supis.mount) return;

  const Supis = window.Supis;
  const { sound, skins } = Supis;

  if (sound && sound.define) {
    sound.define({
      'layang-pull': [['triangle', 320, 480, 0.06, 0.14, 0]],
      'layang-gesek': [['noise', 3800, 5600, 0.08, 0.22, 0], ['sawtooth', 720, 940, 0.06, 0.08, 0]],
      'layang-putus': [['noise', 4600, 1400, 0.11, 0.34, 0], ['triangle', 880, 1320, 0.14, 0.24, 0.02]],
      'layang-rebut': [['triangle', 659, 659, 0.07, 0.24, 0], ['sine', 988, 1319, 0.12, 0.24, 0.06], ['sine', 1568, 1760, 0.18, 0.22, 0.13]],
      'layang-burst': [['noise', 1800, 5200, 0.18, 0.28, 0], ['triangle', 440, 880, 0.16, 0.28, 0], ['sine', 1319, 1760, 0.22, 0.22, 0.08]],
      'layang-snap': [['noise', 2200, 320, 0.22, 0.42, 0], ['sawtooth', 320, 110, 0.22, 0.22, 0]],
      'layang-boss': [['noise', 3200, 600, 0.24, 0.4, 0], ['triangle', 523, 784, 0.14, 0.26, 0.04], ['sine', 1047, 1568, 0.22, 0.24, 0.12]],
    });
  }

  // PRNG terpisah khusus partikel & hiasan visual agar tidak mengganggu urutan Math.random() milik gameplay/battle
  const fxRand = makeRandom(0x9a37b1d5);

  // Tombol kontrol bawah kanvas (sasaran sentuh >= 52px logis)
  const BTN_ULUR  = { x: 12,  y: 614, w: 132, h: 52 };
  const BTN_BURST = { x: 152, y: 614, w: 176, h: 52 };
  const BTN_TARIK = { x: 336, y: 614, w: 132, h: 52 };

  let round = null;
  let activeSkin = skins.data('layang-raja');
  let particles = [];
  let floaters = [];
  let rings = [];
  let clouds = [];
  let birds = [];
  let windStreaks = [];
  let shake = 0;
  let lastClashSoundAt = 0;

  // Cache latar berlapis per babak (offscreen canvas)
  let bgCache = null;
  let bgCacheChapter = 0;

  // Input pointer
  let skyPointerId = null;
  const skyPointers = new Map(); // semua jari yang sedang menahan langit
  let skyPointerX = 240;
  let skyPointerY = 280;
  let btnPullPointerId = null;
  let btnUlurPointerId = null;

  document.addEventListener('supis:skin', (ev) => {
    if (!ev.detail || ev.detail.game === 'layang-raja') {
      activeSkin = skins.data('layang-raja');
    }
  });

  function currentSkin() {
    if (!activeSkin) activeSkin = skins.data('layang-raja');
    return activeSkin;
  }

  function initAmbient() {
    clouds = [];
    for (let i = 0; i < 6; i++) {
      clouds.push({
        x: fxRand() * (W + 120) - 60,
        y: 82 + fxRand() * 210,
        scale: 0.65 + fxRand() * 0.85,
        speed: 0.16 + fxRand() * 0.24,
        alpha: 0.18 + fxRand() * 0.18,
      });
    }
    birds = [];
    for (let i = 0; i < 5; i++) {
      birds.push({
        x: fxRand() * W,
        y: 110 + fxRand() * 140,
        vx: (fxRand() < 0.5 ? -1 : 1) * (18 + fxRand() * 16),
        flap: fxRand() * Math.PI * 2,
        size: 3.5 + fxRand() * 2.5,
      });
    }
    windStreaks = [];
    for (let i = 0; i < 14; i++) {
      windStreaks.push({
        x: fxRand() * W,
        y: 72 + fxRand() * 440,
        len: 22 + fxRand() * 34,
        leaf: i % 4 === 0,
        phase: fxRand() * Math.PI * 2,
      });
    }
  }
  initAmbient();

  function addFloater(x, y, text, color, size) {
    if (floaters.length > 14) floaters.shift();
    let fy = y;
    for (let i = 0; i < floaters.length; i++) {
      if (Math.abs(floaters[i].y - fy) < 24 && Math.abs(floaters[i].x - x) < 120) {
        fy -= 26;
      }
    }
    fy = clamp(fy, 78, 520);
    floaters.push({ x, y: fy, text, color: color || '#fff7d6', size: size || 16, life: 0.85, maxLife: 0.85 });
  }

  function spawnSparks(x, y, winning, count) {
    const cap = Supis.reducedMotion ? 22 : 90;
    if (particles.length >= cap) return;
    const n = Supis.reducedMotion ? Math.min(3, count) : count;
    for (let i = 0; i < n; i++) {
      const a = fxRand() * Math.PI * 2;
      const spd = 65 + fxRand() * 150;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 24,
        r: 1.8 + fxRand() * 2.4,
        life: 0.22 + fxRand() * 0.24,
        maxLife: 0.46,
        color: winning ? (i % 2 === 0 ? '#fff9c4' : '#ffb703') : '#ff595e',
        shape: 'spark',
        rot: a,
      });
    }
  }

  function spawnConfetti(x, y, palette) {
    const cap = Supis.reducedMotion ? 24 : 96;
    const cols = [palette.body, palette.band, '#ffd166', '#fff6e0'];
    const n = Supis.reducedMotion ? 6 : 18;
    for (let i = 0; i < n && particles.length < cap; i++) {
      const a = fxRand() * Math.PI * 2;
      const spd = 55 + fxRand() * 145;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        r: 3 + fxRand() * 2.5,
        life: 0.55 + fxRand() * 0.45,
        maxLife: 1.0,
        color: cols[i % cols.length],
        shape: 'confetti',
        rot: fxRand() * Math.PI * 2,
      });
    }
  }

  function handleEvent(name, data) {
    const now = performance.now();
    const sk = currentSkin();

    if (name === 'pull') {
      sound.play('layang-pull');
    } else if (name === 'clash') {
      if (now - lastClashSoundAt > 120) {
        lastClashSoundAt = now;
        sound.play('layang-gesek', data.winning ? 1.1 : 0.86);
      }
      spawnSparks(data.x, data.y, data.winning || data.burst, data.burst ? 9 : 6);
    } else if (name === 'cut') {
      sound.play('layang-putus', 1 + Math.min(data.combo - 1, 5) * 0.08);
      if (!Supis.reducedMotion) shake = Math.max(shake, data.enemy.isBoss ? 10 : 5);
      sk.spawnCutFx(particles, data.x, data.y, fxRand);
      spawnConfetti(data.kiteX, data.kiteY, data.enemy.palette);
      rings.push({ x: data.x, y: data.y, r: 8, maxR: 56, color: '#ffd166', life: 0.36, maxLife: 0.36 });
      const tag = data.combo >= 2 ? 'PUTUS! ' + data.combo + 'x +' + data.pts : 'PUTUS! +' + data.pts;
      addFloater(clamp(data.kiteX, 76, W - 76), clamp(data.kiteY - 14, 92, 460), tag, '#ffe066', data.combo >= 2 ? 18 : 16);
    } else if (name === 'boss-layer') {
      sound.play('layang-boss');
      if (!Supis.reducedMotion) shake = Math.max(shake, 9);
      spawnConfetti(data.x, data.y, data.enemy.palette);
      rings.push({ x: data.x, y: data.y, r: 12, maxR: 92, color: '#fde047', life: 0.44, maxLife: 0.44 });
      addFloater(W / 2, 148, 'LAPISAN PUTUS! SISA ' + data.layersLeft, '#fff099', 18);
    } else if (name === 'rebut') {
      sound.play('layang-rebut');
      rings.push({ x: data.x, y: data.y, r: 10, maxR: 68, color: '#67e8f9', life: 0.4, maxLife: 0.4 });
      spawnSparks(data.x, data.y, true, 12);
      const txt = data.healed ? 'REBUT! +' + data.bonus + ' & +1 BENANG' : 'REBUT! +' + data.bonus;
      addFloater(clamp(data.x, 96, W - 96), clamp(data.y - 10, 96, 480), txt, '#7efce8', 17);
    } else if (name === 'burst') {
      sound.play('layang-burst');
      if (!Supis.reducedMotion) shake = Math.max(shake, 6);
      rings.push({ x: data.x, y: data.y, r: 12, maxR: 110, color: '#fde047', life: 0.42, maxLife: 0.42 });
      addFloater(W / 2, 134, 'BETOT KILAT!', '#fef08a', 20);
    } else if (name === 'snap') {
      sound.play('layang-snap');
      if (!Supis.reducedMotion) shake = Math.max(shake, 9);
      spawnSparks(data.x, data.y, false, 12);
      addFloater(clamp(data.x, 90, W - 90), clamp(data.y - 16, 110, 480), 'BENANG PUTUS!', '#ff7b7b', 18);
    } else if (name === 'end') {
      syncHud();
      const won = data.result === 'win';
      const title = won ? (round.levelDef.isBoss ? 'Bos Langit Takluk!' : 'Langit Dikuasai!') : 'Benang Terputus';
      const msg = won
        ? round.levelDef.name + ' tuntas! Skor ' + Supis.formatNumber(data.score) + ', rebut ' + data.rebutCount + ' layangan.'
        : data.reason + ' Skor ' + Supis.formatNumber(data.score) + '.';
      shell.finish({
        result: data.result,
        stars: data.stars,
        score: data.score,
        title,
        message: msg,
      });
    }
  }

  const shell = Supis.mount({
    id: 'layang-raja',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'target', label: 'Lawan', value: '0/2' },
    ],
    pausable: true,
    intro: {
      title: 'Layang Raja',
      text: 'Tarik untuk memotong, Ulur ikuti angin, rebut layangan putus!',
    },
    campaign,
    onStart({ level } = {}) {
      if (shell.duel && shell.duel.active) {
        activeSkin = skins.data('layang-raja');
        resetFx();
        round = createDuel(shell.duel, shell.net, handleEvent, (end) => {
          sound.play(end.result === 'win' ? 'layang-putus' : 'layang-snap');
          shell.finish(end);
        });
        ensureBackdropCache(1);
      } else {
        startLevel(level);
      }
    },
    onReady() {
      if (!shell.duel || !shell.duel.active) previewLevel(shell.level);
    },
    onPause() {
      clearPointers();
      if (round && round.duel) round.pause();
    },
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Layang Raja');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  if (shell.net && shell.net.onData) {
    shell.net.onData((data) => { if (round && round.duel) round.receive(data, false); });
    shell.net.listen((data) => { if (round && round.duel) round.receive(data, true); });
  }

  function clearPointers() {
    skyPointers.clear();
    skyPointerId = null;
    btnPullPointerId = null;
    btnUlurPointerId = null;
  }

  function resetFx() {
    particles = [];
    floaters = [];
    rings = [];
    shake = 0;
    clearPointers();
  }

  function syncHud() {
    if (!round || round.duel) return;
    shell.setHud('level', round.level + '/' + campaign.length);
    shell.setHud('score', Math.round(round.score));
    shell.setHud('target', round.cutCount + '/' + round.totalEnemies);
  }

  function startLevel(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    activeSkin = skins.data('layang-raja');
    resetFx();
    round = createRound(def, handleEvent);
    ensureBackdropCache(def.chapter);
    syncHud();
  }

  function previewLevel(levelNum) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    activeSkin = skins.data('layang-raja');
    resetFx();
    round = createRound(def, () => {});
    ensureBackdropCache(def.chapter);
    syncHud();
  }

  /* ---------- Latar Berlapis Nusantara (Cache Offscreen per Babak) ---------- */
  function createOffscreen(w, h) {
    if (typeof document !== 'undefined' && document.createElement) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    return null;
  }

  function drawPalm(bctx, x, y, h, lean, col) {
    bctx.save();
    bctx.strokeStyle = col;
    bctx.fillStyle = col;
    bctx.lineWidth = 4.5;
    bctx.lineCap = 'round';
    const tx = x + lean;
    const ty = y - h;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.quadraticCurveTo(x + lean * 0.35, y - h * 0.55, tx, ty);
    bctx.stroke();

    const fronds = [-2.5, -1.9, -1.2, -0.5, 0.2, 0.8];
    for (let i = 0; i < fronds.length; i++) {
      const a = fronds[i];
      const fx = tx + Math.cos(a) * 26;
      const fy = ty + Math.sin(a) * 16 + 7;
      bctx.lineWidth = 2.6;
      bctx.beginPath();
      bctx.moveTo(tx, ty);
      bctx.quadraticCurveTo(tx + Math.cos(a) * 14, ty + Math.sin(a) * 12 - 5, fx, fy);
      bctx.stroke();
    }
    bctx.restore();
  }

  function ensureBackdropCache(chapter) {
    if (bgCache && bgCacheChapter === chapter) return;
    const off = createOffscreen(W, H);
    if (!off) {
      bgCache = null;
      bgCacheChapter = chapter;
      return;
    }
    const bctx = off.getContext('2d');
    bgCache = off;
    bgCacheChapter = chapter;

    // 1. Gradien langit bertema 5 babak
    const sky = bctx.createLinearGradient(0, 0, 0, GROUND_Y + 30);
    if (chapter === 1) {
      // Lapangan Sore: nila lembut -> jingga hangat -> emas terang
      sky.addColorStop(0, '#273469');
      sky.addColorStop(0.36, '#7a4468');
      sky.addColorStop(0.7, '#e26d38');
      sky.addColorStop(1, '#ffd275');
    } else if (chapter === 2) {
      // Sawah Angin Kencang: ungu lembayung -> koral -> kuning senja
      sky.addColorStop(0, '#241b4b');
      sky.addColorStop(0.4, '#6b2f6c');
      sky.addColorStop(0.74, '#d95b52');
      sky.addColorStop(1, '#f8be6b');
    } else if (chapter === 3) {
      // Pantai Karang: ungu laut -> merah jambu -> oranye laut
      sky.addColorStop(0, '#1e2152');
      sky.addColorStop(0.38, '#7c346e');
      sky.addColorStop(0.7, '#ec6479');
      sky.addColorStop(1, '#ffbe76');
    } else if (chapter === 4) {
      // Atap Kota Tua: biru malam -> nila ungu -> cakrawala amber redup
      sky.addColorStop(0, '#101638');
      sky.addColorStop(0.46, '#262961');
      sky.addColorStop(0.8, '#5e3b6e');
      sky.addColorStop(1, '#c77a58');
    } else {
      // Puncak Langit Emas: merah marun agung -> jingga emas -> cahaya fajar
      sky.addColorStop(0, '#2f1030');
      sky.addColorStop(0.35, '#8c2842');
      sky.addColorStop(0.68, '#e87830');
      sky.addColorStop(1, '#ffe48a');
    }
    bctx.fillStyle = sky;
    bctx.fillRect(0, 0, W, H);

    // 2. Matahari / cahaya senja & pendar atmosfer
    const sunPos = [
      { x: 356, y: 472, r: 58 },
      { x: 132, y: 470, r: 54 },
      { x: 240, y: 468, r: 62 },
      { x: 368, y: 492, r: 42 },
      { x: 240, y: 432, r: 78 },
    ][chapter - 1];

    const sunGlow = bctx.createRadialGradient(sunPos.x, sunPos.y, sunPos.r * 0.25, sunPos.x, sunPos.y, sunPos.r * 3.1);
    sunGlow.addColorStop(0, 'rgba(255, 248, 212, 0.92)');
    sunGlow.addColorStop(0.38, 'rgba(255, 206, 118, 0.42)');
    sunGlow.addColorStop(1, 'rgba(255, 160, 80, 0)');
    bctx.fillStyle = sunGlow;
    bctx.beginPath();
    bctx.arc(sunPos.x, sunPos.y, sunPos.r * 3.1, 0, Math.PI * 2);
    bctx.fill();

    bctx.fillStyle = chapter === 4 ? 'rgba(255, 224, 166, 0.72)' : 'rgba(255, 248, 218, 0.92)';
    bctx.beginPath();
    bctx.arc(sunPos.x, sunPos.y, sunPos.r * 0.65, 0, Math.PI * 2);
    bctx.fill();

    // Bintang tipis di langit atas untuk Babak 4 & 5
    if (chapter === 4 || chapter === 5) {
      bctx.fillStyle = 'rgba(255, 246, 214, 0.62)';
      const starSeeds = [[44, 72], [116, 94], [202, 66], [312, 82], [412, 74], [84, 140], [388, 128], [268, 108]];
      for (let i = 0; i < starSeeds.length; i++) {
        bctx.beginPath();
        bctx.arc(starSeeds[i][0], starSeeds[i][1], 1.5 + (i % 2) * 0.7, 0, Math.PI * 2);
        bctx.fill();
      }
    }

    // 3. Lapisan jauh (gunung / laut / awan emas)
    if (chapter === 1) {
      // Perbukitan jauh lembut
      bctx.fillStyle = 'rgba(92, 46, 68, 0.42)';
      bctx.beginPath();
      bctx.moveTo(0, 560);
      bctx.quadraticCurveTo(100, 488, 215, 532);
      bctx.quadraticCurveTo(335, 476, 480, 538);
      bctx.lineTo(480, H);
      bctx.lineTo(0, H);
      bctx.closePath();
      bctx.fill();

      // Menara air & kubah masjid di kejauhan
      bctx.fillStyle = '#3b2038';
      // Kubah masjid kiri
      bctx.beginPath();
      bctx.arc(108, 534, 24, Math.PI, 0);
      bctx.fill();
      bctx.fillRect(84, 534, 48, 36);
      bctx.fillRect(106, 500, 4, 14);
      // Menara air kanan
      bctx.fillRect(392, 494, 30, 22);
      bctx.strokeStyle = '#3b2038';
      bctx.lineWidth = 3;
      bctx.beginPath();
      bctx.moveTo(397, 516); bctx.lineTo(391, 568);
      bctx.moveTo(417, 516); bctx.lineTo(423, 568);
      bctx.moveTo(395, 536); bctx.lineTo(419, 536);
      bctx.stroke();

      // Pohon kelapa khas kampung
      drawPalm(bctx, 42, 568, 72, 16, '#27152b');
      drawPalm(bctx, 444, 572, 66, -18, '#27152b');

      // Siluet atap genteng kampung berlapis
      bctx.fillStyle = '#231328';
      const roofs = [
        [0, 564, 78, 538, 150, 564],
        [135, 568, 198, 540, 260, 568],
        [244, 566, 312, 534, 378, 566],
        [362, 568, 422, 544, 480, 568],
      ];
      for (let i = 0; i < roofs.length; i++) {
        const r = roofs[i];
        bctx.beginPath();
        bctx.moveTo(r[0], H);
        bctx.lineTo(r[0], r[1]);
        bctx.lineTo(r[2], r[3]);
        bctx.lineTo(r[4], r[5]);
        bctx.lineTo(r[4], H);
        bctx.closePath();
        bctx.fill();
      }
      // Jendela hangat beberapa rumah
      bctx.fillStyle = '#ffcb69';
      const wins = [[62, 568], [76, 568], [192, 572], [308, 564], [322, 564], [418, 572]];
      for (let i = 0; i < wins.length; i++) bctx.fillRect(wins[i][0], wins[i][1], 8, 10);
    } else if (chapter === 2) {
      // Sawah Angin Kencang: bukit jauh + terasering sawah + saung & bambu
      bctx.fillStyle = 'rgba(72, 32, 68, 0.5)';
      bctx.beginPath();
      bctx.moveTo(0, 536);
      bctx.quadraticCurveTo(120, 448, 250, 502);
      bctx.quadraticCurveTo(370, 440, 480, 514);
      bctx.lineTo(480, H);
      bctx.lineTo(0, H);
      bctx.closePath();
      bctx.fill();

      // Terasering sawah berlapis memantulkan cahaya senja
      const bands = [
        { y: 530, col: '#4a2645' },
        { y: 548, col: '#3a1f3d' },
        { y: 568, col: '#2a1830' },
        { y: 590, col: '#1f1226' },
      ];
      for (let i = 0; i < bands.length; i++) {
        const b = bands[i];
        bctx.fillStyle = b.col;
        bctx.beginPath();
        bctx.moveTo(0, b.y);
        bctx.quadraticCurveTo(160, b.y - 12, 320, b.y + 4);
        bctx.quadraticCurveTo(400, b.y + 10, 480, b.y - 4);
        bctx.lineTo(480, H);
        bctx.lineTo(0, H);
        bctx.closePath();
        bctx.fill();
      }
      // Garis kilau air sawah
      bctx.strokeStyle = 'rgba(255, 206, 128, 0.32)';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(42, 554); bctx.lineTo(188, 550);
      bctx.moveTo(260, 566); bctx.lineTo(430, 562);
      bctx.stroke();

      // Saung sawah di kanan & rumpun bambu di kiri
      bctx.fillStyle = '#1d1024';
      bctx.beginPath();
      bctx.moveTo(356, 540);
      bctx.lineTo(394, 514);
      bctx.lineTo(432, 540);
      bctx.closePath();
      bctx.fill();
      bctx.fillRect(368, 540, 6, 30);
      bctx.fillRect(414, 540, 6, 30);
      drawPalm(bctx, 56, 566, 78, 22, '#221229');
    } else if (chapter === 3) {
      // Pantai Karang: lautan senja + pantulan matahari + tebing karang + mercusuar
      const sea = bctx.createLinearGradient(0, 502, 0, H);
      sea.addColorStop(0, '#8f3968');
      sea.addColorStop(0.45, '#3b2454');
      sea.addColorStop(1, '#1a1333');
      bctx.fillStyle = sea;
      bctx.fillRect(0, 502, W, H - 502);

      // Riak pantulan matahari di laut
      bctx.fillStyle = 'rgba(255, 214, 138, 0.55)';
      for (let i = 0; i < 6; i++) {
        const w = 74 - i * 9;
        bctx.fillRect(240 - w / 2, 510 + i * 9, w, 3.2);
      }

      // Tebing karang kiri & kanan
      bctx.fillStyle = '#1e1432';
      bctx.beginPath();
      bctx.moveTo(0, 518);
      bctx.lineTo(66, 506);
      bctx.lineTo(126, 548);
      bctx.lineTo(176, 578);
      bctx.lineTo(0, 578);
      bctx.closePath();
      bctx.fill();

      bctx.beginPath();
      bctx.moveTo(480, 510);
      bctx.lineTo(404, 498);
      bctx.lineTo(356, 546);
      bctx.lineTo(318, 578);
      bctx.lineTo(480, 578);
      bctx.closePath();
      bctx.fill();

      // Mercusuar di tebing kanan
      bctx.fillStyle = '#261a3d';
      bctx.beginPath();
      bctx.moveTo(414, 504);
      bctx.lineTo(422, 434);
      bctx.lineTo(436, 434);
      bctx.lineTo(444, 504);
      bctx.closePath();
      bctx.fill();
      bctx.fillStyle = '#fff3b0';
      bctx.fillRect(423, 424, 12, 10);
      bctx.fillStyle = '#d9483b';
      bctx.beginPath();
      bctx.moveTo(419, 424);
      bctx.lineTo(429, 412);
      bctx.lineTo(439, 424);
      bctx.closePath();
      bctx.fill();
      drawPalm(bctx, 48, 512, 56, 18, '#1b112b');
    } else if (chapter === 4) {
      // Atap Kota Tua: gedung kota tua + menara jam + jendela lampu kuning hangat
      bctx.fillStyle = 'rgba(26, 24, 62, 0.72)';
      const backBldgs = [[10, 492, 64], [88, 474, 58], [164, 488, 72], [254, 466, 62], [336, 482, 66], [412, 472, 62]];
      for (let i = 0; i < backBldgs.length; i++) {
        bctx.fillRect(backBldgs[i][0], backBldgs[i][1], backBldgs[i][2], H - backBldgs[i][1]);
      }

      // Menara jam kota tua di tengah-kiri
      bctx.fillStyle = '#18183b';
      bctx.fillRect(198, 432, 38, 150);
      bctx.beginPath();
      bctx.moveTo(192, 432);
      bctx.lineTo(217, 404);
      bctx.lineTo(242, 432);
      bctx.closePath();
      bctx.fill();
      bctx.fillStyle = '#ffe599';
      bctx.beginPath();
      bctx.arc(217, 456, 10, 0, Math.PI * 2);
      bctx.fill();
      bctx.strokeStyle = '#18183b';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(217, 456); bctx.lineTo(217, 449);
      bctx.moveTo(217, 456); bctx.lineTo(222, 458);
      bctx.stroke();

      // Atap pelana depan
      bctx.fillStyle = '#14132e';
      const frontRoofs = [[0, 548, 74, 516, 148, 548], [140, 554, 224, 524, 308, 554], [298, 546, 390, 512, 480, 546]];
      for (let i = 0; i < frontRoofs.length; i++) {
        const r = frontRoofs[i];
        bctx.beginPath();
        bctx.moveTo(r[0], H);
        bctx.lineTo(r[0], r[1]);
        bctx.lineTo(r[2], r[3]);
        bctx.lineTo(r[4], r[5]);
        bctx.lineTo(r[4], H);
        bctx.closePath();
        bctx.fill();
      }
      // Deretan lampu jendela hangat
      bctx.fillStyle = '#ffd166';
      for (let x = 26; x < W - 24; x += 28) {
        if (x % 56 === 0) continue;
        bctx.fillRect(x, 556 + (x % 3) * 5, 9, 12);
      }
    } else {
      // Puncak Langit Emas: gunung megah + gapura candi puncak + lautan awan emas
      bctx.fillStyle = 'rgba(116, 36, 56, 0.52)';
      bctx.beginPath();
      bctx.moveTo(0, 566);
      bctx.lineTo(94, 464);
      bctx.lineTo(182, 534);
      bctx.lineTo(298, 444);
      bctx.lineTo(408, 526);
      bctx.lineTo(480, 482);
      bctx.lineTo(480, H);
      bctx.lineTo(0, H);
      bctx.closePath();
      bctx.fill();

      // Siluet gapura candi Nusantara di punggung gunung
      bctx.fillStyle = '#2d1229';
      bctx.fillRect(216, 496, 14, 48);
      bctx.fillRect(250, 496, 14, 48);
      bctx.beginPath();
      bctx.moveTo(212, 496); bctx.lineTo(223, 474); bctx.lineTo(234, 496);
      bctx.moveTo(246, 496); bctx.lineTo(257, 474); bctx.lineTo(268, 496);
      bctx.fill();

      // Lautan awan emas di bagian bawah
      bctx.fillStyle = 'rgba(255, 224, 145, 0.42)';
      for (let i = 0; i < 9; i++) {
        bctx.beginPath();
        bctx.arc(i * 64 - 10, 564 + (i % 2) * 10, 42, 0, Math.PI * 2);
        bctx.fill();
      }
      bctx.fillStyle = '#261028';
      bctx.fillRect(0, 588, W, H - 588);
    }

    // Dasar gelap lembut untuk zona tombol kontrol bawah
    const dockGrad = bctx.createLinearGradient(0, 578, 0, H);
    dockGrad.addColorStop(0, 'rgba(16, 12, 30, 0)');
    dockGrad.addColorStop(0.28, 'rgba(16, 12, 30, 0.78)');
    dockGrad.addColorStop(1, 'rgba(14, 10, 26, 0.96)');
    bctx.fillStyle = dockGrad;
    bctx.fillRect(0, 578, W, H - 578);
  }

  /* ---------- Gambar Entitas & UI Kanvas ---------- */
  function roundRect(c, x, y, w, h, r) {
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

  function drawEnemyKite(e, time, isDrifting) {
    const pal = e.palette;
    const sc = e.scale || 1;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle + Math.PI / 2);
    ctx.scale(sc, sc);

    // Ekor pita melambai
    const wave = Supis.reducedMotion ? 0 : Math.sin(time * 8 + e.id) * 8;
    ctx.strokeStyle = pal.band;
    ctx.lineWidth = e.isBoss ? 3.2 : 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(wave, 36, -wave * 0.7, e.isBoss ? 68 : 48);
    ctx.stroke();

    if (e.isBoss && e.bossStyle === 'dragon') {
      // Bos Lv 50: Layangan Naga Raksasa Emas
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(27, -4);
      ctx.lineTo(18, 9);
      ctx.lineTo(0, 26);
      ctx.lineTo(-18, 9);
      ctx.lineTo(-27, -4);
      ctx.closePath();
      ctx.fillStyle = e.flash > 0.35 ? '#fff7d6' : '#991b1b';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(16, -2);
      ctx.lineTo(0, 14);
      ctx.lineTo(-16, -2);
      ctx.closePath();
      ctx.fill();

      // Mata naga menyala
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-6, -8, 2.8, 0, Math.PI * 2);
      ctx.arc(6, -8, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Layangan wajik lawan + mahkota jika bos
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(20, -3);
      ctx.lineTo(0, 20);
      ctx.lineTo(-20, -3);
      ctx.closePath();
      ctx.fillStyle = e.flash > 0.35 ? '#ffffff' : pal.body;
      ctx.fill();

      // Strip warna tengah
      ctx.beginPath();
      ctx.moveTo(-20, -3);
      ctx.lineTo(0, -10);
      ctx.lineTo(20, -3);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fillStyle = e.flash > 0.35 ? '#fef08a' : pal.band;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(20, -3);
      ctx.lineTo(0, 20);
      ctx.lineTo(-20, -3);
      ctx.closePath();
      ctx.strokeStyle = e.isBoss ? '#fde047' : pal.deep;
      ctx.lineWidth = e.isBoss ? 2.6 : 1.8;
      ctx.stroke();

      // Rangka bambu halus
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -20); ctx.lineTo(0, 18);
      ctx.moveTo(-18, -3); ctx.quadraticCurveTo(0, -7, 18, -3);
      ctx.stroke();

      if (e.isBoss) {
        // Mahkota kecil di puncak layangan bos
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(-9, -20);
        ctx.lineTo(-6, -30);
        ctx.lineTo(0, -24);
        ctx.lineTo(6, -30);
        ctx.lineTo(9, -20);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();

    // Bilah ketahanan benang lawan (langsung terbaca di layar!)
    if (!isDrifting && !round.duel) {
      const bw = e.isBoss ? 68 : 42;
      const bh = e.isBoss ? 7 : 5;
      const bx = e.x - bw / 2;
      const by = e.y - (e.isBoss ? 48 : 34);
      roundRect(ctx, bx - 1, by - 1, bw + 2, bh + 2, 3);
      ctx.fillStyle = 'rgba(15, 12, 28, 0.72)';
      ctx.fill();

      const ratio = clamp(e.hp / (e.maxHp || 1), 0, 1);
      roundRect(ctx, bx, by, Math.max(3, bw * ratio), bh, 2.5);
      ctx.fillStyle = e.isBoss ? '#fbbf24' : ratio > 0.45 ? '#fb7185' : '#fef08a';
      ctx.fill();

      // Indikator jumlah lapis benang Bos
      if (e.isBoss) {
        for (let l = 0; l < e.maxLayers; l++) {
          ctx.fillStyle = l < e.layers ? '#fde047' : 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.arc(e.x - (e.maxLayers - 1) * 7 + l * 14, by - 9, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fff7d6';
        ctx.font = '700 13px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(e.name, e.x, by - 16);
      }
    }
  }

  function drawDriftingAura(d, time) {
    const pulse = Supis.reducedMotion ? 1 : 1 + Math.sin(time * 9 + d.id) * 0.14;
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(d.x, d.y, 28 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Label REBUT! jelas terbaca di HP
    roundRect(ctx, d.x - 32, d.y - 46, 64, 20, 8);
    ctx.fillStyle = 'rgba(20, 16, 40, 0.84)';
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('REBUT!', d.x, d.y - 35.5);
    ctx.restore();
  }

  function drawDuelStatus() {
    const p = round.player;
    const e = round.enemies[0];
    const mine = '#7efce8';
    const theirs = '#fda4af';
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.font = '700 14px Lexend, sans-serif';
    function panel(x, y, w, h) {
      roundRect(ctx, x, y, w, h, 9);
      ctx.fillStyle = 'rgba(18, 15, 38, 0.9)';
      ctx.fill();
    }
    function meter(x, y, width, percent, color) {
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(x, y, width, 7);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width * percent / 100, 7);
    }
    function side(kite, x, label, color) {
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.fillText(label, x, 21);
      ctx.textAlign = 'right';
      ctx.fillText(Math.ceil(kite.hp) + '%', x + 152, 21);
      meter(x, 33, 152, kite.hp, color);
      // Pertahankan penanda di dalam kanvas saat layangan mencapai tepi.
      const tx = clamp(kite.x, 36, W - 36);
      const ty = kite.y < 98 ? kite.y + 36 : kite.y - 36;
      panel(tx - 32, ty - 10, 64, 20);
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.fillText(label, tx, ty);
    }
    panel(8, 6, W - 16, 44);
    side(e, 308, 'LAWAN', theirs);
    side(p, 20, 'KAMU', mine);
    ctx.fillStyle = '#ffebc2';
    ctx.fillText('ANGIN', W / 2, 20);
    ctx.fillText(round.wind.x >= 0 ? '→ ' + Math.round(round.wind.x) : Math.round(-round.wind.x) + ' ←', W / 2, 37);

    panel(12, 568, W - 24, 38);
    const danger = p.tension >= 75;
    ctx.fillStyle = danger ? '#ff8585' : '#fff7e6';
    ctx.fillText('TEGANG ' + Math.floor(p.tension) + '%', 88, 581);
    meter(24, 592, 128, p.tension, danger ? '#ff7070' : '#ffd166');
    const cue = danger ? 'Ulur agar benang tidak putus!' :
      round.foeBurst ? 'Lawan pakai Betot Kilat!' :
      !round.crossings.length ? 'Silangkan benang, lalu tarik!' :
      round.charge >= 100 ? 'Betot Kilat siap!' :
      p.pulling ? 'Geser untuk memotong lebih cepat!' : 'Tarik sekarang!';
    ctx.fillText(cue, 310, 588, 294);
    ctx.restore();
  }

  function drawTopBar(time) {
    if (!round) return;
    if (round.duel) return drawDuelStatus();
    ctx.save();
    roundRect(ctx, 8, 6, W - 16, 44, 12);
    ctx.fillStyle = 'rgba(18, 15, 38, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Kiri: Kompas Arah Angin
    const wx = round.wind.x;
    const wy = round.wind.y;
    const wAng = Math.atan2(wy, wx);
    const wSpd = Math.round(Math.hypot(wx, wy));

    ctx.save();
    ctx.translate(32, 28);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(wAng);
    ctx.strokeStyle = '#7efce8';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.moveTo(3, -5);
    ctx.lineTo(8, 0);
    ctx.lineTo(3, 5);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#d9fff8';
    ctx.font = '700 14px Lexend, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ANGIN ' + (wx >= 0 ? 'KANAN' : 'KIRI'), 52, 21);
    ctx.fillStyle = '#ffd166';
    ctx.font = '600 13px Lexend, sans-serif';
    ctx.fillText('Babak ' + round.chapter + ' (' + wSpd + ')', 52, 37);

    // Tengah: Sisa Waktu + 3 Ikon Nyawa Benang
    const sec = Math.ceil(round.timeLeft);
    const mm = Math.floor(sec / 60);
    const ss = String(sec % 60).padStart(2, '0');
    ctx.fillStyle = sec <= 15 ? '#ff7b7b' : '#fff7e6';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mm + ':' + ss, W / 2 + 10, 20);

    // 3 ikon layangan kecil untuk sisa benang (nyawa)
    for (let i = 0; i < MAX_LIVES; i++) {
      const lx = W / 2 - 8 + i * 18;
      const ly = 38;
      const alive = i < round.lives;
      ctx.fillStyle = alive ? '#ff8a3d' : 'rgba(255, 255, 255, 0.2)';
      ctx.strokeStyle = alive ? '#fde047' : 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 6);
      ctx.lineTo(lx + 5.5, ly);
      ctx.lineTo(lx, ly + 6);
      ctx.lineTo(lx - 5.5, ly);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Kanan: Meteran Tegangan Benang (TEGANG)
    const barW = 114;
    const barX = W - barW - 22;
    const barY = 26;
    const ten = clamp(round.player.tension, 0, 100);
    const warn = ten > 74 && (!Supis.reducedMotion ? Math.sin(time * 18) > 0 : true);

    ctx.fillStyle = warn ? '#ff7b7b' : '#ffebc2';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ten > 74 ? 'AWAS PUTUS!' : 'TEGANG', W - 22, 16);

    roundRect(ctx, barX, barY, barW, 13, 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fill();

    const fillW = Math.max(0, (barW - 2) * (ten / 100));
    if (fillW > 2) {
      roundRect(ctx, barX + 1, barY + 1, fillW, 11, 5);
      ctx.fillStyle = ten > 74 ? '#ef4444' : ten > 45 ? '#f59e0b' : '#34d399';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBottomDock(time) {
    if (!round) return;
    const p = round.player;
    const ready = round.charge >= 100;
    const burst = round.burstTimer > 0;
    ctx.save();

    // Tombol ULUR
    roundRect(ctx, BTN_ULUR.x, BTN_ULUR.y, BTN_ULUR.w, BTN_ULUR.h, 12);
    ctx.fillStyle = !p.pulling ? '#0f766e' : 'rgba(28, 32, 62, 0.88)';
    ctx.fill();
    ctx.strokeStyle = !p.pulling ? '#5eead4' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = !p.pulling ? 2.4 : 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ULUR', BTN_ULUR.x + BTN_ULUR.w / 2, BTN_ULUR.y + 20);
    ctx.fillStyle = '#ccfbf1';
    ctx.font = '600 12px Lexend, sans-serif';
    ctx.fillText('Naik & Dingin', BTN_ULUR.x + BTN_ULUR.w / 2, BTN_ULUR.y + 38);

    // Tombol BETOT KILAT (Tengah)
    const pulse = ready && !Supis.reducedMotion ? 0.5 + 0.5 * Math.sin(time * 9) : 0;
    roundRect(ctx, BTN_BURST.x, BTN_BURST.y, BTN_BURST.w, BTN_BURST.h, 12);
    ctx.fillStyle = burst ? '#d97706' : ready ? '#b45309' : 'rgba(28, 24, 54, 0.9)';
    ctx.fill();

    // Bilah pengisian di dalam tombol Betot Kilat
    const pct = burst ? round.burstTimer / 2.4 : clamp(round.charge / 100, 0, 1);
    if (pct > 0.02) {
      ctx.save();
      roundRect(ctx, BTN_BURST.x + 2, BTN_BURST.y + 2, BTN_BURST.w - 4, BTN_BURST.h - 4, 10);
      ctx.clip();
      ctx.fillStyle = burst ? '#fbbf24' : ready ? 'rgba(253, 224, 71, ' + (0.45 + pulse * 0.25) + ')' : 'rgba(56, 189, 248, 0.36)';
      ctx.fillRect(BTN_BURST.x + 2, BTN_BURST.y + 2, (BTN_BURST.w - 4) * pct, BTN_BURST.h - 4);
      ctx.restore();
    }

    roundRect(ctx, BTN_BURST.x, BTN_BURST.y, BTN_BURST.w, BTN_BURST.h, 12);
    ctx.strokeStyle = burst || ready ? '#fef08a' : 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = ready || burst ? 2.6 : 1.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.fillText(burst ? 'KILAT AKTIF!' : ready ? 'BETOT KILAT!' : 'BETOT KILAT', BTN_BURST.x + BTN_BURST.w / 2, BTN_BURST.y + 20);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '600 12px Lexend, sans-serif';
    ctx.fillText(ready ? 'Ketuk / Shift' : Math.floor(round.charge) + '%', BTN_BURST.x + BTN_BURST.w / 2, BTN_BURST.y + 38);

    // Tombol TARIK (Betot)
    roundRect(ctx, BTN_TARIK.x, BTN_TARIK.y, BTN_TARIK.w, BTN_TARIK.h, 12);
    ctx.fillStyle = p.pulling ? '#ea580c' : 'rgba(28, 32, 62, 0.88)';
    ctx.fill();
    ctx.strokeStyle = p.pulling ? '#fde047' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = p.pulling ? 2.4 : 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.fillText('TARIK', BTN_TARIK.x + BTN_TARIK.w / 2, BTN_TARIK.y + 20);
    ctx.fillStyle = '#ffedd5';
    ctx.font = '600 12px Lexend, sans-serif';
    ctx.fillText('Potong Benang', BTN_TARIK.x + BTN_TARIK.w / 2, BTN_TARIK.y + 38);

    ctx.restore();
  }

  function render(time) {
    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    // 1. Latar berlapis Nusantara yang di-cache
    if (bgCache) {
      ctx.drawImage(bgCache, 0, 0);
    } else {
      ctx.fillStyle = '#332859';
      ctx.fillRect(0, 0, W, H);
    }

    // Sinar mercusuar berputar lembut khusus Babak 3
    if (round && round.chapter === 3) {
      const beamAng = -Math.PI * 0.72 + Math.sin(Supis.reducedMotion ? 0 : time * 0.85) * 0.42;
      ctx.save();
      ctx.translate(429, 428);
      ctx.rotate(beamAng);
      const beamG = ctx.createLinearGradient(0, 0, 260, 0);
      beamG.addColorStop(0, 'rgba(255, 246, 194, 0.32)');
      beamG.addColorStop(1, 'rgba(255, 246, 194, 0)');
      ctx.fillStyle = beamG;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(260, -34);
      ctx.lineTo(260, 34);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 2. Awan bergerak lembut
    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.scale(cl.scale, cl.scale);
      ctx.fillStyle = 'rgba(255, 242, 224, ' + cl.alpha + ')';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.arc(18, -6, 22, 0, Math.PI * 2);
      ctx.arc(38, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Kawanan burung kecil di kejauhan
    ctx.strokeStyle = 'rgba(34, 18, 42, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const wing = Math.sin(b.flap) * b.size * 0.55;
      ctx.beginPath();
      ctx.moveTo(b.x - b.size, b.y + wing);
      ctx.quadraticCurveTo(b.x - b.size * 0.4, b.y - b.size * 0.4, b.x, b.y);
      ctx.quadraticCurveTo(b.x + b.size * 0.4, b.y - b.size * 0.4, b.x + b.size, b.y + wing);
      ctx.stroke();
    }

    if (round) {
      // 4. Pita angin & daun terbang (membuat arah angin langsung terasa!)
      const wDir = round.wind.x >= 0 ? 1 : -1;
      for (let i = 0; i < windStreaks.length; i++) {
        const ws = windStreaks[i];
        if (ws.leaf) {
          ctx.save();
          ctx.translate(ws.x, ws.y);
          ctx.rotate(ws.phase);
          ctx.fillStyle = 'rgba(255, 220, 140, 0.72)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5, 2.3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.strokeStyle = 'rgba(255, 248, 232, 0.22)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(ws.x, ws.y);
          ctx.lineTo(ws.x + ws.len * wDir, ws.y + round.wind.y * 0.12);
          ctx.stroke();
        }
      }

      // 5. Pusaran udara naik (Updrafts Babak 3+)
      for (let i = 0; i < round.updrafts.length; i++) {
        const u = round.updrafts[i];
        ctx.save();
        const ug = ctx.createRadialGradient(u.x, u.y, 6, u.x, u.y, u.ry);
        ug.addColorStop(0, 'rgba(126, 252, 232, 0.26)');
        ug.addColorStop(1, 'rgba(126, 252, 232, 0)');
        ctx.fillStyle = ug;
        ctx.beginPath();
        ctx.ellipse(u.x, u.y, u.rx, u.ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(186, 255, 246, 0.55)';
        ctx.lineWidth = 1.8;
        for (let k = 0; k < 3; k++) {
          const offset = ((time * 75 + k * 55) % (u.ry * 1.4)) - u.ry * 0.7;
          const py = u.y - offset;
          ctx.beginPath();
          ctx.moveTo(u.x - u.rx * 0.4, py + 12);
          ctx.quadraticCurveTo(u.x, py - 10, u.x + u.rx * 0.4, py + 12);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6. Awan petir ringan (Babak 4+)
      for (let i = 0; i < round.storms.length; i++) {
        const s = round.storms[i];
        ctx.save();
        ctx.fillStyle = s.active ? 'rgba(99, 60, 168, 0.68)' : 'rgba(54, 42, 96, 0.44)';
        ctx.beginPath();
        ctx.arc(s.x - s.r * 0.35, s.y + 4, s.r * 0.6, 0, Math.PI * 2);
        ctx.arc(s.x + s.r * 0.35, s.y + 4, s.r * 0.58, 0, Math.PI * 2);
        ctx.arc(s.x, s.y - 8, s.r * 0.68, 0, Math.PI * 2);
        ctx.fill();
        if (s.active) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.stroke();
          // Kilat kecil di tengah awan
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(s.x + 4, s.y - 14);
          ctx.lineTo(s.x - 6, s.y + 2);
          ctx.lineTo(s.x + 1, s.y + 2);
          ctx.lineTo(s.x - 4, s.y + 16);
          ctx.lineTo(s.x + 8, s.y - 2);
          ctx.lineTo(s.x + 1, s.y - 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 7. Benang lawan (melengkung catenary/bezier)
      for (let i = 0; i < round.enemies.length; i++) {
        const e = round.enemies[i];
        ctx.save();
        ctx.strokeStyle = round.duel ? (round.foeBurst ? '#fde047' : '#fda4af') :
          e.pulling ? '#ffe4e6' : 'rgba(255, 240, 240, 0.65)';
        ctx.lineWidth = e.isBoss ? 2.4 : e.pulling ? 2.0 : 1.5;
        ctx.beginPath();
        ctx.moveTo(e.anchorX, e.anchorY);
        ctx.quadraticCurveTo(e.ctrl.cx, e.ctrl.cy, e.x, e.y);
        ctx.stroke();
        ctx.restore();
      }

      // 8. Benang pemain (dengan efek skin & getaran halus saat tarik kencang)
      const p = round.player;
      const sk = currentSkin();
      const vib = p.pulling && !Supis.reducedMotion ? Math.sin(time * 52) * 2.2 : 0;
      sk.drawStringFx(ctx, p.anchorX, p.anchorY, p.ctrl.cx + vib, p.ctrl.cy, p.x, p.y, time, {
        pulling: p.pulling,
        tension: p.tension,
        burst: round.burstTimer > 0,
      });

      // 9. Titik silang benang + kilau adu gesek
      for (let i = 0; i < round.crossings.length; i++) {
        const cr = round.crossings[i];
        const r = 10 + (Supis.reducedMotion ? 0 : Math.sin(time * 36) * 3.5);
        ctx.save();
        ctx.fillStyle = cr.winning ? 'rgba(254, 240, 138, 0.92)' : 'rgba(255, 92, 92, 0.92)';
        ctx.beginPath();
        ctx.arc(cr.x, cr.y, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = cr.winning ? '#ffffff' : '#ff4d4d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cr.x, cr.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 10. Layangan lawan
      for (let i = 0; i < round.enemies.length; i++) {
        drawEnemyKite(round.enemies[i], time, false);
      }

      // 11. Layangan putus melayang (REBUT!)
      for (let i = 0; i < round.drifting.length; i++) {
        const d = round.drifting[i];
        drawDriftingAura(d, time);
        drawEnemyKite(d, time, true);
      }

      // 12. Layangan pemain (berkedip lembut saat kebal respawn)
      const blink = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
      ctx.save();
      if (blink) ctx.globalAlpha = 0.55;
      sk.drawKite(ctx, p.x, p.y, p.angle, 1.05, time, {
        pulling: p.pulling,
        burst: round.burstTimer > 0,
      });
      ctx.restore();

      // 13. Cincin gelombang
      for (let i = 0; i < rings.length; i++) {
        const rg = rings[i];
        const prog = 1 - rg.life / rg.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - prog;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 3 * (1 - prog) + 1;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * prog, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 14. Partikel percikan & konfeti kertas
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const a = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.translate(pt.x, pt.y);
        if (pt.shape === 'confetti') {
          ctx.rotate(pt.rot);
          ctx.fillRect(-pt.r, -pt.r * 0.55, pt.r * 2, pt.r * 1.1);
        } else if (pt.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -pt.r);
          ctx.lineTo(pt.r, 0);
          ctx.lineTo(0, pt.r);
          ctx.lineTo(-pt.r, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, pt.r * (0.45 + 0.55 * a), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 15. Teks melayang (PUTUS!, REBUT!, BETOT KILAT!)
      for (let i = 0; i < floaters.length; i++) {
        const fl = floaters[i];
        const a = clamp(fl.life / fl.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '700 ' + fl.size + 'px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(18, 12, 34, 0.9)';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      // 16. Bar atas & dok tombol bawah
      drawTopBar(time);
      drawBottomDock(time);
    }

    ctx.restore();
  }

  /* ---------- Kontrol Sentuh, Mouse & Keyboard ---------- */
  function hitRect(pt, rect) {
    return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (shell.state !== 'playing' || !round || round.done) return;
    ev.preventDefault();
    const pt = view.toLogical(ev);
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(ev.pointerId); } catch (err) { /* abaikan */ }
    }

    if (hitRect(pt, BTN_BURST)) {
      round.triggerBurst();
      return;
    }
    if (hitRect(pt, BTN_TARIK)) {
      btnPullPointerId = ev.pointerId;
      return;
    }
    if (hitRect(pt, BTN_ULUR)) {
      btnUlurPointerId = ev.pointerId;
      return;
    }

    skyPointers.set(ev.pointerId, pt);
    aimSky(ev, pt);
  });

  function aimSky(ev, pt) {
    skyPointerId = ev.pointerId;
    skyPointerX = clamp(pt.x, SKY_LEFT, SKY_RIGHT);
    skyPointerY = clamp(pt.y - (ev.pointerType === 'touch' ? 24 : 0), SKY_TOP, SKY_BOTTOM);
  }

  canvas.addEventListener('pointermove', (ev) => {
    if (!skyPointers.has(ev.pointerId)) return;
    const pt = view.toLogical(ev);
    skyPointers.set(ev.pointerId, pt);
    if (ev.pointerId === skyPointerId) aimSky(ev, pt);
  });

  function releasePointer(ev) {
    skyPointers.delete(ev.pointerId);
    if (ev.pointerId === skyPointerId) {
      // Kendali kembali ke jari yang masih menahan langit
      const last = [...skyPointers].pop();
      if (last) aimSky({ pointerId: last[0], pointerType: ev.pointerType }, last[1]);
      else skyPointerId = null;
    }
    if (ev.pointerId === btnPullPointerId) btnPullPointerId = null;
    if (ev.pointerId === btnUlurPointerId) btnUlurPointerId = null;
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  shell.onKey((code) => {
    if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX' || code === 'KeyE') {
      if (round) round.triggerBurst();
      return true;
    }
    if (
      code === 'Space' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'KeyA' ||
      code === 'KeyD' ||
      code === 'KeyW' ||
      code === 'KeyS'
    ) {
      return true;
    }
    return false;
  });

  function applyHumanInput() {
    if (!round || (Supis.bot && !round.duel)) return;
    let dx = 0;
    let dy = 0;
    if (shell.keys.has('ArrowLeft') || shell.keys.has('KeyA')) dx -= 1;
    if (shell.keys.has('ArrowRight') || shell.keys.has('KeyD')) dx += 1;
    if (shell.keys.has('ArrowUp') || shell.keys.has('KeyW')) dy -= 1;
    if (shell.keys.has('ArrowDown') || shell.keys.has('KeyS')) dy += 1;

    const keyPull = shell.keys.has('Space');
    const forceUlur = btnUlurPointerId !== null;
    const pull = forceUlur ? false : Boolean(keyPull || btnPullPointerId !== null || skyPointerId !== null);

    round.setControl({
      dirX: dx,
      dirY: dy,
      hasTarget: skyPointerId !== null && dx === 0 && dy === 0,
      targetX: skyPointerX,
      targetY: skyPointerY,
      pull,
    });
  }

  function updateAmbient(dt) {
    const wx = round ? round.wind.x : 50;
    const wy = round ? round.wind.y : -12;
    const calm = Boolean(Supis.reducedMotion);

    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      cl.x += wx * cl.speed * dt * (calm ? 0.2 : 1);
      if (cl.x > W + 70) cl.x = -70;
      if (cl.x < -70) cl.x = W + 70;
    }
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      b.x += b.vx * dt * (calm ? 0.3 : 1);
      b.flap += dt * (calm ? 2 : 7);
      if (b.x > W + 24) b.x = -24;
      if (b.x < -24) b.x = W + 24;
    }
    for (let i = 0; i < windStreaks.length; i++) {
      const ws = windStreaks[i];
      ws.x += wx * 1.45 * dt * (calm ? 0.25 : 1);
      ws.y += wy * 0.45 * dt * (calm ? 0.25 : 1);
      ws.phase += dt * 3.5;
      if (ws.x > W + 40) { ws.x = -40; ws.y = 74 + fxRand() * 430; }
      if (ws.x < -40) { ws.x = W + 40; ws.y = 74 + fxRand() * 430; }
      if (ws.y < 64) ws.y = 500;
      if (ws.y > 515) ws.y = 74;
    }
  }

  function update(dt) {
    if (!round) return;
    applyHumanInput();
    round.update(dt);
    syncHud();
    updateAmbient(dt);

    if (shake > 0) shake = Math.max(0, shake - dt * 26);

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.shape === 'confetti' ? 95 : 160) * dt;
        pt.rot += dt * 6;
      }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const fl = floaters[i];
      fl.life -= dt;
      fl.y -= 32 * dt;
      if (fl.life <= 0) floaters.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
  }

  shell.loop(update, render);

  /* ---------- AI Battle (shell.bot) ---------- */
  let brain = {};
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!round || round.done || round.duel) return;
      if (brain.round !== round) {
        brain = {
          round,
          thinkTimer: 0,
          targetX: 240,
          targetY: 260,
          pull: false,
          coolMode: false,
          sweepSign: ai.rand() < 0.5 ? 1 : -1,
        };
      }

      const p = round.player;
      const skill = ai.skill; // easy ~0.35, medium ~0.65, hard ~0.92
      brain.thinkTimer -= dt;

      // Jaga tegangan agar benang tidak putus sendiri
      const highTen = ai.level === 'hard' ? 62 : ai.level === 'medium' ? 72 : 84;
      const lowTen = ai.level === 'hard' ? 24 : 34;
      if (p.tension >= highTen) brain.coolMode = true;
      if (p.tension <= lowTen) brain.coolMode = false;

      if (brain.thinkTimer <= 0) {
        brain.thinkTimer = ai.level === 'easy' ? 0.56 + ai.rand() * 0.42 : ai.level === 'medium' ? 0.16 + ai.rand() * 0.12 : 0.08 + ai.rand() * 0.06;

        // 1. Prioritas Rebut layangan putus (jarang di easy, konsisten di medium/hard)
        const chaseChance = ai.level === 'easy' ? 0.15 : ai.level === 'medium' ? 0.65 : 0.96;
        if (round.drifting.length > 0 && ai.rand() < chaseChance) {
          let bestD = round.drifting[0];
          let bestDist = Infinity;
          for (let i = 0; i < round.drifting.length; i++) {
            const d = round.drifting[i];
            const dist = Math.hypot(d.x - p.x, d.y - p.y);
            if (dist < bestDist) { bestDist = dist; bestD = d; }
          }
          brain.targetX = clamp(bestD.x + bestD.vx * 0.22, SKY_LEFT + 12, SKY_RIGHT - 12);
          brain.targetY = clamp(bestD.y + bestD.vy * 0.22, SKY_TOP + 12, SKY_BOTTOM - 12);
          brain.pull = !brain.coolMode && bestDist > 42;
        } else if (round.enemies.length > 0) {
          // 2. Pilih lawan terdekat atau yang HP-nya rendah
          let target = round.enemies[0];
          let bestVal = Infinity;
          for (let i = 0; i < round.enemies.length; i++) {
            const e = round.enemies[i];
            const v = Math.hypot(e.x - p.x, e.y - p.y) + e.hp * 1.4;
            if (v < bestVal) { bestVal = v; target = e; }
          }

          // Tentukan sisi silang agar benang pemain (dari x=240) menyilang benang lawan (dari target.anchorX)
          const crossDir = target.anchorX < p.anchorX ? -1 : 1;
          const jitter = (1 - skill) * (ai.level === 'easy' ? 115 : 74) * (ai.rand() - 0.5);

          if (p.clashing) {
            // Sedang bersilangan: TARIK sambil menyapu untuk memotong!
            brain.targetX = clamp(target.x + crossDir * (74 + 34 * skill) + jitter, SKY_LEFT + 14, SKY_RIGHT - 14);
            brain.targetY = clamp(target.y - 24 + jitter * 0.5, SKY_TOP + 14, SKY_BOTTOM - 30);
            brain.pull = !brain.coolMode && (ai.level !== 'easy' || ai.rand() < 0.55);
          } else {
            // Menuju titik silang unggul (sedikit lebih tinggi dari lawan)
            brain.targetX = clamp(target.x + crossDir * (56 + 38 * skill) + jitter, SKY_LEFT + 14, SKY_RIGHT - 14);
            brain.targetY = clamp(target.y - (18 + 26 * skill) + jitter * 0.4, SKY_TOP + 14, SKY_BOTTOM - 40);
            const distToCross = Math.hypot(brain.targetX - p.x, brain.targetY - p.y);
            brain.pull = !brain.coolMode && distToCross > 36 && (ai.level !== 'easy' || ai.rand() < 0.52);
          }
        }
      }

      if (brain.coolMode) {
        brain.pull = false;
        brain.targetY = Math.min(brain.targetY, 180);
      }

      const wantBurst =
        round.charge >= 100 &&
        (p.clashing || round.enemies.length > 0) &&
        ((ai.level === 'hard') || (ai.level === 'medium' && p.clashing) || (ai.level === 'easy' && p.clashing && ai.rand() < 0.08));

      round.setControl({
        dirX: 0,
        dirY: 0,
        hasTarget: true,
        targetX: brain.targetX,
        targetY: brain.targetY,
        pull: brain.pull,
        triggerBurst: wantBurst,
      });
    });
  }

  shell.ready();
})();
