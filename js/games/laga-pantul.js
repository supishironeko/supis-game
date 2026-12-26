/* Laga Pantul • Simulasi fisika ricochet kuil kuno + 50 ruang (5 babak) + Demam Pantul + 3 kesulitan. */
(function () {
  'use strict';

  /* ---------- Konstanta Arena ---------- */
  const W = 480;
  const H = 680;
  const LEFT = 22;
  const RIGHT = 458;
  const TOP = 58;
  const COLS = 7;
  const CELL_W = 60;
  const CELL_H = 54;
  const DESCENT_STEP = 44;
  const GRID_X = 30;
  const GRID_Y = 66;
  const DANGER_Y = 556;
  const LAUNCH_Y = 594;
  const FLOOR_Y = 608;
  const BALL_R = 7.5;
  const GOLD_R = 10.5;
  const BALL_SPEED = 660;
  const MIN_ANGLE = -Math.PI + 0.16;
  const MAX_ANGLE = -0.16;
  const RELIC_MAX = 35;
  const FEVER_THRESHOLD = 18;
  const MAX_ACTIVE_BALLS = 90;
  const LAUNCH_INTERVAL = 0.068;

  const DIFFICULTY = {
    easy:   { label: 'Santai',  turnDelta: 3,  ballDelta: 2, hpMult: 0.8, scoreMult: 1.0 },
    normal: { label: 'Normal',  turnDelta: 0,  ballDelta: 0, hpMult: 1.0, scoreMult: 1.0 },
    hard:   { label: 'Ekstrem', turnDelta: -2, ballDelta: 0, hpMult: 1.2, scoreMult: 1.35 },
  };

  /* ---------- Definisi 50 Ruang/Level dalam 5 Babak (Bos Totem di Lv 10, 20, 30, 40, 50) ----------
     Tipe sel:
     - box, tri_tl, tri_tr, tri_bl, tri_br : monolit target (hp)
     - armor : monolit berzirah (hp, shield)
     - boss  : Bos Totem 2x2 (hp, label)
     - urn   : Guci Ledak (hp, blast)
     - plus  : Pickup +1 Bola
     - prism : Prisma Pembelah
     - laser_h, laser_v, laser_x : Suar Laser
     - bumper : Bumper Kuningan
     - stone  : Perisai Batu tak pecah */

  function b(c, r, hp, type) { return { c, r, hp, type: type || 'box' }; }
  function ar(c, r, hp, shield) { return { c, r, hp, shield: shield || 4, type: 'armor' }; }
  function urn(c, r, hp, blast) { return { c, r, hp: hp || 3, blast: blast || 9, type: 'urn' }; }
  function boss(c, r, hp, label) { return { c, r, hp, label: label || 'TOTEM', type: 'boss' }; }
  function sp(c, r, type) { return { c, r, type }; }

  const campaign = [
    /* ===== BABAK 1: GERBANG BATU PASIR (Lv 1–10) ===== */
    {
      level: 1,
      name: 'Gerbang Batu Pasir',
      goal: 'Runtuhkan barisan monolit pertama dengan pantulan dinding samping.',
      balls: 5, turns: 11, descend: true, goldTarget: 1600,
      items: [
        b(1, 0, 5), b(2, 0, 6), b(3, 0, 7), b(4, 0, 6), b(5, 0, 5),
        b(2, 1, 5), b(4, 1, 5),
        sp(3, 2, 'plus'),
        b(1, 2, 4), b(5, 2, 4),
      ],
    },
    {
      level: 2,
      name: 'Lorong Segitiga',
      goal: 'Manfaatkan sisi miring segitiga untuk menjebak bola di bagian atas.',
      balls: 5, turns: 11, descend: true, goldTarget: 1900,
      items: [
        b(0, 0, 7, 'tri_tl'), b(2, 0, 8), b(3, 0, 9), b(4, 0, 8), b(6, 0, 7, 'tri_tr'),
        b(1, 1, 6, 'tri_bl'), b(3, 1, 7), b(5, 1, 6, 'tri_br'),
        sp(2, 2, 'plus'), sp(4, 2, 'plus'),
        b(3, 2, 5),
      ],
    },
    {
      level: 3,
      name: 'Gudang Guci Api',
      goal: 'Pecahkan guci ledak di tengah formasi untuk memicu ledakan berantai.',
      balls: 6, turns: 11, descend: true, goldTarget: 2300,
      items: [
        b(1, 0, 8), b(2, 0, 9), b(3, 0, 10), b(4, 0, 9), b(5, 0, 8),
        b(1, 1, 8), urn(2, 1, 3, 10), b(3, 1, 10), urn(4, 1, 3, 10), b(5, 1, 8),
        b(2, 2, 7), sp(3, 2, 'plus'), b(4, 2, 7),
      ],
    },
    {
      level: 4,
      name: 'Tangga Pirus',
      goal: 'Naiki celah tangga miring dan kumpulkan dua tambahan bola di sisi kuil.',
      balls: 6, turns: 12, descend: true, goldTarget: 2600,
      items: [
        b(0, 0, 9), b(1, 0, 8, 'tri_tl'), b(5, 0, 8, 'tri_tr'), b(6, 0, 9),
        b(1, 1, 9), b(2, 1, 8, 'tri_tl'), b(4, 1, 8, 'tri_tr'), b(5, 1, 9),
        sp(0, 2, 'plus'), b(2, 2, 9), b(3, 2, 11), b(4, 2, 9), sp(6, 2, 'plus'),
        b(3, 3, 7, 'tri_bl'),
      ],
    },
    {
      level: 5,
      name: 'Altar Dua Kubah',
      goal: 'Hancurkan dua kubah monolit dengan meledakkan guci kembar di dalamnya.',
      balls: 7, turns: 12, descend: true, goldTarget: 3100,
      items: [
        b(0, 0, 9, 'tri_tl'), b(1, 0, 11), b(2, 0, 9, 'tri_tr'), b(4, 0, 9, 'tri_tl'), b(5, 0, 11), b(6, 0, 9, 'tri_tr'),
        b(0, 1, 10), urn(1, 1, 3, 11), b(2, 1, 10), sp(3, 1, 'plus'), b(4, 1, 10), urn(5, 1, 3, 11), b(6, 1, 10),
        b(1, 2, 9), b(3, 2, 8), b(5, 2, 9),
        sp(3, 3, 'plus'),
      ],
    },
    {
      level: 6,
      name: 'Cahaya Suar Pertama',
      goal: 'Lintasi suar laser horizontal dan vertikal untuk menyapu seluruh barisan.',
      balls: 7, turns: 12, descend: true, goldTarget: 3400,
      items: [
        b(0, 0, 11), b(1, 0, 11), b(2, 0, 12), b(4, 0, 12), b(5, 0, 11), b(6, 0, 11),
        sp(3, 0, 'laser_h'),
        b(1, 1, 10), b(3, 1, 12), b(5, 1, 10),
        sp(1, 2, 'laser_v'), sp(3, 2, 'plus'), sp(5, 2, 'laser_v'),
        b(2, 2, 9), b(4, 2, 9),
      ],
    },
    {
      level: 7,
      name: 'Panggung Kuningan',
      goal: 'Pantulkan bola lewat bumper kuningan untuk melontarkannya ke puncak ruang.',
      balls: 8, turns: 12, descend: false, goldTarget: 3600,
      items: [
        b(0, 0, 10), b(1, 0, 11), b(2, 0, 11), b(3, 0, 12), b(4, 0, 11), b(5, 0, 11), b(6, 0, 10),
        b(1, 1, 9, 'tri_bl'), b(3, 1, 10), b(5, 1, 9, 'tri_br'),
        sp(2, 2, 'bumper'), sp(4, 2, 'bumper'),
        b(0, 3, 8), sp(3, 3, 'plus'), b(6, 3, 8),
        sp(3, 4, 'bumper'),
      ],
    },
    {
      level: 8,
      name: 'Simetri Lapis Lazuli',
      goal: 'Aktifkan suar silang di jantung ruang dan ledakkan sayap kiri-kanan.',
      balls: 8, turns: 13, descend: true, goldTarget: 4200,
      items: [
        b(1, 0, 12), b(2, 0, 13), b(3, 0, 15), b(4, 0, 13), b(5, 0, 12),
        urn(1, 1, 4, 12), b(2, 1, 12), sp(3, 1, 'laser_x'), b(4, 1, 12), urn(5, 1, 4, 12),
        b(0, 2, 11, 'tri_tl'), b(2, 2, 11), b(3, 2, 13), b(4, 2, 11), b(6, 2, 11, 'tri_tr'),
        sp(1, 3, 'plus'), sp(5, 3, 'plus'),
      ],
    },
    {
      level: 9,
      name: 'Sumur Pantul',
      goal: 'Masukkan rentetan bola ke celah segitiga di atas bumper ganda.',
      balls: 8, turns: 13, descend: false, goldTarget: 4100,
      items: [
        b(0, 0, 11), b(1, 0, 11), b(2, 0, 10, 'tri_tl'), b(4, 0, 10, 'tri_tr'), b(5, 0, 11), b(6, 0, 11),
        b(0, 1, 10), b(1, 1, 10), sp(3, 1, 'plus'), b(5, 1, 10), b(6, 1, 10),
        b(0, 2, 9, 'tri_bl'), b(1, 2, 9), sp(2, 2, 'bumper'), sp(4, 2, 'bumper'), b(5, 2, 9), b(6, 2, 9, 'tri_br'),
        urn(3, 3, 3, 12), b(2, 3, 9), b(4, 3, 9),
      ],
    },
    {
      level: 10,
      name: 'Totem Penjaga Pasir',
      goal: 'BOS BABAK 1: Runtuhkan Totem Pasir 2×2 perdana dengan guci ledak dan suar horizontal!',
      balls: 9, turns: 14, descend: false, goldTarget: 5400,
      items: [
        b(0, 0, 11, 'tri_tl'), b(1, 0, 12), boss(2, 0, 56, 'TOTEM PASIR'), b(5, 0, 12), b(6, 0, 11, 'tri_tr'),
        b(0, 1, 11), urn(1, 1, 3, 12), urn(5, 1, 3, 12), b(6, 1, 11),
        b(1, 2, 10, 'tri_bl'), sp(3, 2, 'laser_h'), b(5, 2, 10, 'tri_br'),
        sp(2, 3, 'plus'), sp(4, 3, 'plus'),
        sp(3, 4, 'bumper'),
      ],
    },

    /* ===== BABAK 2: RUANG SUAR & PRISMA (Lv 11–20) ===== */
    {
      level: 11,
      name: 'Pilar Kembar Gurun',
      goal: 'Runtuhkan dua menara monolit tinggi dengan tembakan menyusur suar vertikal.',
      balls: 9, turns: 13, descend: true, goldTarget: 4600,
      items: [
        b(1, 0, 14), b(2, 0, 13), b(4, 0, 13), b(5, 0, 14),
        b(1, 1, 13), sp(2, 1, 'laser_v'), sp(3, 1, 'plus'), sp(4, 1, 'laser_v'), b(5, 1, 13),
        b(1, 2, 12), b(2, 2, 11), b(4, 2, 11), b(5, 2, 12),
        b(1, 3, 10, 'tri_bl'), sp(3, 3, 'bumper'), b(5, 3, 10, 'tri_br'),
      ],
    },
    {
      level: 12,
      name: 'Prisma Pembelah',
      goal: 'Arahkan rentetan bola ke prisma pirus untuk membanjiri ruang dengan bola bayangan.',
      balls: 9, turns: 13, descend: true, goldTarget: 5000,
      items: [
        b(0, 0, 14), b(1, 0, 15), b(2, 0, 15), b(3, 0, 16), b(4, 0, 15), b(5, 0, 15), b(6, 0, 14),
        b(1, 1, 13), sp(2, 1, 'prism'), b(3, 1, 14), sp(4, 1, 'prism'), b(5, 1, 13),
        b(0, 2, 11, 'tri_bl'), b(3, 2, 13), b(6, 2, 11, 'tri_br'),
        sp(3, 3, 'plus'),
      ],
    },
    {
      level: 13,
      name: 'Tembok Granit',
      goal: 'Cari celah miring melewati perisai batu tak pecah untuk menghantam inti belakang.',
      balls: 9, turns: 14, descend: false, goldTarget: 4800,
      items: [
        b(0, 0, 12), b(1, 0, 13), b(2, 0, 13), b(3, 0, 14), b(4, 0, 13), b(5, 0, 13), b(6, 0, 12),
        b(1, 1, 11), urn(3, 1, 3, 14), b(5, 1, 11),
        sp(1, 2, 'stone'), sp(2, 2, 'stone'), sp(4, 2, 'stone'), sp(5, 2, 'stone'),
        sp(0, 3, 'plus'), sp(3, 3, 'prism'), sp(6, 3, 'plus'),
        b(2, 3, 10, 'tri_bl'), b(4, 3, 10, 'tri_br'),
      ],
    },
    {
      level: 14,
      name: 'Benteng Berzirah',
      goal: 'Retakkan perisai kuningan pada monolit berzirah memakai guci dan Bola Emas.',
      balls: 10, turns: 14, descend: true, goldTarget: 5400,
      items: [
        b(0, 0, 13), ar(1, 0, 11, 5), b(2, 0, 14), ar(3, 0, 13, 6), b(4, 0, 14), ar(5, 0, 11, 5), b(6, 0, 13),
        b(1, 1, 12), urn(2, 1, 4, 13), b(3, 1, 13), urn(4, 1, 4, 13), b(5, 1, 12),
        sp(1, 2, 'plus'), sp(3, 2, 'laser_h'), sp(5, 2, 'plus'),
      ],
    },
    {
      level: 15,
      name: 'Labirin Cermin',
      goal: 'Gunakan batu granit dan prisma pembelah untuk menciptakan hujan pantulan tanpa henti.',
      balls: 10, turns: 14, descend: false, goldTarget: 5400,
      items: [
        b(0, 0, 13, 'tri_tl'), b(1, 0, 13), b(2, 0, 13), sp(3, 0, 'prism'), b(4, 0, 13), b(5, 0, 13), b(6, 0, 13, 'tri_tr'),
        b(0, 1, 12), ar(2, 1, 10, 4), b(3, 1, 13), ar(4, 1, 10, 4), b(6, 1, 12),
        sp(1, 2, 'stone'), sp(3, 2, 'bumper'), sp(5, 2, 'stone'),
        b(0, 3, 10), sp(2, 3, 'laser_h'), b(3, 3, 11), sp(4, 3, 'laser_h'), b(6, 3, 10),
        sp(3, 4, 'plus'),
      ],
    },
    {
      level: 16,
      name: 'Kamar Harta Kuningan',
      goal: 'Kuasai berlian bumper kuningan di pusat kamar untuk menggempur benteng berzirah.',
      balls: 10, turns: 14, descend: true, goldTarget: 6200,
      items: [
        ar(0, 0, 12, 5), b(1, 0, 15), ar(2, 0, 12, 5), b(3, 0, 17), ar(4, 0, 12, 5), b(5, 0, 15), ar(6, 0, 12, 5),
        b(1, 1, 14), urn(3, 1, 4, 14), b(5, 1, 14),
        sp(2, 2, 'bumper'), sp(3, 2, 'prism'), sp(4, 2, 'bumper'),
        sp(1, 3, 'plus'), sp(3, 3, 'bumper'), sp(5, 3, 'plus'),
      ],
    },
    {
      level: 17,
      name: 'Penjaga Totem Utara',
      goal: 'Tumbangkan penjaga utara bersama barisan pengawal segitiganya.',
      balls: 11, turns: 14, descend: false, goldTarget: 6800,
      items: [
        b(0, 0, 15, 'tri_tl'), b(1, 0, 15), boss(2, 0, 72, 'TOTEM UTARA'), b(5, 0, 15), b(6, 0, 15, 'tri_tr'),
        b(0, 1, 14), urn(1, 1, 4, 14), urn(5, 1, 4, 14), b(6, 1, 14),
        b(1, 2, 13, 'tri_bl'), sp(3, 2, 'laser_h'), b(5, 2, 13, 'tri_br'),
        sp(2, 3, 'plus'), sp(4, 3, 'plus'),
        sp(3, 4, 'bumper'),
      ],
    },
    {
      level: 18,
      name: 'Totem Api dan Laser',
      goal: 'Rangkai ledakan guci dan suar silang untuk meluluhkan Totem Api di balik barisan.',
      balls: 11, turns: 14, descend: false, goldTarget: 7400,
      items: [
        b(0, 0, 15), ar(1, 0, 12, 5), boss(2, 0, 82, 'TOTEM API'), ar(5, 0, 12, 5), b(6, 0, 15),
        urn(1, 1, 4, 15), urn(5, 1, 4, 15),
        b(0, 2, 13), sp(2, 2, 'laser_x'), urn(3, 2, 4, 15), sp(4, 2, 'laser_x'), b(6, 2, 13),
        sp(1, 3, 'plus'), sp(3, 3, 'prism'), sp(5, 3, 'plus'),
      ],
    },
    {
      level: 19,
      name: 'Serambi Suar Ganda',
      goal: 'Picu Demam Pantul lewat pantulan dinding dan suar silang sebelum bos babak 2.',
      balls: 11, turns: 14, descend: true, goldTarget: 7200,
      items: [
        b(0, 0, 14, 'tri_tl'), ar(1, 0, 12, 4), b(2, 0, 15), b(3, 0, 16), b(4, 0, 15), ar(5, 0, 12, 4), b(6, 0, 14, 'tri_tr'),
        urn(1, 1, 3, 14), sp(2, 1, 'laser_x'), b(3, 1, 14), sp(4, 1, 'laser_x'), urn(5, 1, 3, 14),
        b(0, 2, 12, 'tri_bl'), sp(3, 2, 'prism'), b(6, 2, 12, 'tri_br'),
        sp(2, 3, 'plus'), sp(4, 3, 'plus'),
      ],
    },
    {
      level: 20,
      name: 'Singgasana Totem Lazuli',
      goal: 'BOS BABAK 2: Belah rentetan bola lewat prisma kembar untuk meruntuhkan Totem Lazuli!',
      balls: 12, turns: 15, descend: false, goldTarget: 8200,
      items: [
        ar(0, 0, 13, 5), b(1, 0, 15), boss(2, 0, 90, 'TOTEM LAZULI'), b(5, 0, 15), ar(6, 0, 13, 5),
        urn(0, 1, 3, 15), sp(1, 1, 'prism'), sp(5, 1, 'prism'), urn(6, 1, 3, 15),
        b(1, 2, 13, 'tri_bl'), sp(3, 2, 'laser_x'), b(5, 2, 13, 'tri_br'),
        sp(2, 3, 'bumper'), urn(3, 3, 3, 15), sp(4, 3, 'bumper'),
        sp(1, 4, 'plus'), sp(5, 4, 'plus'),
      ],
    },

    /* ===== BABAK 3: LABIRIN SUDUT & PEMBAGI (Lv 21–30) ===== */
    {
      level: 21,
      name: 'Sudut Cermin Pirus',
      goal: 'Pantulkan bola menyusuri dinding segitiga miring menuju prisma pembagi di puncak.',
      balls: 11, turns: 14, descend: false, goldTarget: 6400,
      items: [
        b(0, 0, 15, 'tri_tl'), b(1, 0, 15), b(2, 0, 14, 'tri_tr'), sp(3, 0, 'prism'), b(4, 0, 14, 'tri_tl'), b(5, 0, 15), b(6, 0, 15, 'tri_tr'),
        b(0, 1, 13), urn(2, 1, 3, 14), b(3, 1, 14), urn(4, 1, 3, 14), b(6, 1, 13),
        b(1, 2, 12, 'tri_bl'), sp(2, 2, 'prism'), sp(4, 2, 'prism'), b(5, 2, 12, 'tri_br'),
        sp(1, 3, 'plus'), sp(3, 3, 'bumper'), sp(5, 3, 'plus'),
      ],
    },
    {
      level: 22,
      name: 'Rantai Guci Gurun',
      goal: 'Picu satu guci ledak di tepi untuk memicu ledakan berantai melintasi seluruh kuil!',
      balls: 11, turns: 13, descend: true, goldTarget: 6800,
      items: [
        b(0, 0, 16), b(1, 0, 15), urn(2, 0, 3, 15), b(3, 0, 17), urn(4, 0, 3, 15), b(5, 0, 15), b(6, 0, 16),
        b(0, 1, 14, 'tri_bl'), urn(1, 1, 3, 15), b(2, 1, 15), urn(3, 1, 3, 15), b(4, 1, 15), urn(5, 1, 3, 15), b(6, 1, 14, 'tri_br'),
        sp(2, 2, 'plus'), sp(3, 2, 'prism'), sp(4, 2, 'plus'),
      ],
    },
    {
      level: 23,
      name: 'Kamar Pembelah Ganda',
      goal: 'Gunakan tiga prisma pembagi untuk menyulut Demam Pantul di atap kamar!',
      balls: 11, turns: 14, descend: false, goldTarget: 7000,
      items: [
        b(0, 0, 16), b(1, 0, 16), b(2, 0, 17), b(3, 0, 18), b(4, 0, 17), b(5, 0, 16), b(6, 0, 16),
        b(0, 1, 14, 'tri_tl'), sp(1, 1, 'prism'), b(2, 1, 15), sp(3, 1, 'prism'), b(4, 1, 15), sp(5, 1, 'prism'), b(6, 1, 14, 'tri_tr'),
        b(1, 2, 13, 'tri_bl'), sp(3, 2, 'laser_h'), b(5, 2, 13, 'tri_br'),
        sp(2, 3, 'plus'), sp(4, 3, 'plus'),
      ],
    },
    {
      level: 24,
      name: 'Lorong Segitiga Emas',
      goal: 'Bola yang masuk lorong miring akan memantul liar di antara bumper dan segitiga.',
      balls: 12, turns: 14, descend: false, goldTarget: 7200,
      items: [
        b(0, 0, 15, 'tri_tl'), b(1, 0, 16), b(2, 0, 15, 'tri_tr'), b(3, 0, 17), b(4, 0, 15, 'tri_tl'), b(5, 0, 16), b(6, 0, 15, 'tri_tr'),
        b(0, 1, 14), sp(2, 1, 'bumper'), urn(3, 1, 3, 15), sp(4, 1, 'bumper'), b(6, 1, 14),
        b(1, 2, 13, 'tri_bl'), b(2, 2, 13), sp(3, 2, 'prism'), b(4, 2, 13), b(5, 2, 13, 'tri_br'),
        sp(0, 3, 'plus'), sp(3, 3, 'bumper'), sp(6, 3, 'plus'),
      ],
    },
    {
      level: 25,
      name: 'Menara Suar Silang',
      goal: 'Tembus formasi berlian laser silang yang dikelilingi monolit berzirah.',
      balls: 12, turns: 14, descend: true, goldTarget: 7400,
      items: [
        ar(1, 0, 12, 5), b(2, 0, 16), b(3, 0, 17), b(4, 0, 16), ar(5, 0, 12, 5),
        b(0, 1, 14, 'tri_tl'), sp(2, 1, 'laser_x'), urn(3, 1, 3, 15), sp(4, 1, 'laser_x'), b(6, 1, 14, 'tri_tr'),
        b(1, 2, 13), sp(3, 2, 'prism'), b(5, 2, 13),
        sp(1, 3, 'plus'), b(3, 3, 12, 'tri_bl'), sp(5, 3, 'plus'),
      ],
    },
    {
      level: 26,
      name: 'Benteng Granit Miring',
      goal: 'Manfaatkan pantulan sudut dinding untuk melampaui perisai batu granit!',
      balls: 12, turns: 15, descend: false, goldTarget: 7200,
      items: [
        b(0, 0, 14), b(1, 0, 15), b(2, 0, 15), urn(3, 0, 3, 16), b(4, 0, 15), b(5, 0, 15), b(6, 0, 14),
        b(0, 1, 13, 'tri_bl'), ar(2, 1, 11, 5), b(3, 1, 14), ar(4, 1, 11, 5), b(6, 1, 13, 'tri_br'),
        sp(1, 2, 'stone'), sp(3, 2, 'prism'), sp(5, 2, 'stone'),
        sp(2, 3, 'bumper'), sp(3, 3, 'laser_h'), sp(4, 3, 'bumper'),
        sp(0, 4, 'plus'), sp(6, 4, 'plus'),
      ],
    },
    {
      level: 27,
      name: 'Taman Guci Berantai',
      goal: 'Rangkai ledakan lima guci terakota untuk merobohkan taman monolit dalam sekejap!',
      balls: 12, turns: 14, descend: true, goldTarget: 7600,
      items: [
        ar(0, 0, 12, 5), b(1, 0, 16), urn(2, 0, 3, 16), ar(3, 0, 13, 5), urn(4, 0, 3, 16), b(5, 0, 16), ar(6, 0, 12, 5),
        urn(1, 1, 3, 16), b(2, 1, 15), urn(3, 1, 3, 16), b(4, 1, 15), urn(5, 1, 3, 16),
        b(0, 2, 13, 'tri_bl'), sp(2, 2, 'prism'), sp(4, 2, 'prism'), b(6, 2, 13, 'tri_br'),
        sp(3, 3, 'plus'),
      ],
    },
    {
      level: 28,
      name: 'Ruang Pantul Kembar',
      goal: 'Kunci bola di dua kantong bumper-prisma untuk menggandakan kombo Demam Pantul.',
      balls: 12, turns: 15, descend: false, goldTarget: 7800,
      items: [
        b(0, 0, 15, 'tri_tl'), b(1, 0, 16), b(2, 0, 16), sp(3, 0, 'laser_v'), b(4, 0, 16), b(5, 0, 16), b(6, 0, 15, 'tri_tr'),
        b(0, 1, 14), sp(1, 1, 'prism'), ar(2, 1, 11, 5), b(3, 1, 15), ar(4, 1, 11, 5), sp(5, 1, 'prism'), b(6, 1, 14),
        sp(1, 2, 'bumper'), urn(3, 2, 3, 15), sp(5, 2, 'bumper'),
        b(0, 3, 12, 'tri_bl'), sp(2, 3, 'plus'), sp(4, 3, 'plus'), b(6, 3, 12, 'tri_br'),
      ],
    },
    {
      level: 29,
      name: 'Gerbang Prisma Api',
      goal: 'Pecahkan barisan depan berzirah dan bakar ruang atas dengan prisma & guci api.',
      balls: 13, turns: 15, descend: false, goldTarget: 8100,
      items: [
        b(0, 0, 16), ar(1, 0, 13, 5), b(2, 0, 17), urn(3, 0, 3, 16), b(4, 0, 17), ar(5, 0, 13, 5), b(6, 0, 16),
        urn(0, 1, 3, 15), b(1, 1, 15), sp(2, 1, 'prism'), b(3, 1, 16), sp(4, 1, 'prism'), b(5, 1, 15), urn(6, 1, 3, 15),
        b(1, 2, 14, 'tri_bl'), sp(3, 2, 'laser_x'), b(5, 2, 14, 'tri_br'),
        sp(2, 3, 'plus'), sp(3, 3, 'bumper'), sp(4, 3, 'plus'),
      ],
    },
    {
      level: 30,
      name: 'Kembar Penjaga Prisma',
      goal: 'BOS BABAK 3: Tumbangkan dua Bos Totem berdampingan lewat koridor prisma tengah!',
      balls: 13, turns: 15, descend: false, goldTarget: 9200,
      items: [
        boss(0, 0, 68, 'PRISMA A'), sp(3, 0, 'prism'), boss(4, 0, 68, 'PRISMA B'),
        sp(3, 1, 'laser_v'),
        b(1, 2, 14), b(2, 2, 13, 'tri_tr'), sp(3, 2, 'bumper'), b(4, 2, 13, 'tri_tl'), b(5, 2, 14),
        urn(1, 3, 3, 16), sp(3, 3, 'plus'), urn(5, 3, 3, 16),
        sp(0, 4, 'plus'), sp(6, 4, 'plus'),
      ],
    },

    /* ===== BABAK 4: BENTENG ZIRAH & BOM KUIL (Lv 31–40) ===== */
    {
      level: 31,
      name: 'Dinding Zirah Kuningan',
      goal: 'Hancurkan benteng zirah penuh memakai Bola Emas dan ledakan guci beruntun.',
      balls: 13, turns: 15, descend: true, goldTarget: 8200,
      items: [
        ar(0, 0, 13, 5), ar(1, 0, 14, 5), b(2, 0, 17), ar(3, 0, 14, 6), b(4, 0, 17), ar(5, 0, 14, 5), ar(6, 0, 13, 5),
        b(0, 1, 14), urn(1, 1, 3, 16), sp(3, 1, 'laser_h'), urn(5, 1, 3, 16), b(6, 1, 14),
        b(1, 2, 13, 'tri_bl'), sp(2, 2, 'prism'), sp(4, 2, 'prism'), b(5, 2, 13, 'tri_br'),
        sp(3, 3, 'plus'),
      ],
    },
    {
      level: 32,
      name: 'Sumur Bom Terakota',
      goal: 'Jatuhkan bola ke pusat sumur guci untuk memicu ledakan kuil berantai.',
      balls: 13, turns: 15, descend: false, goldTarget: 8400,
      items: [
        b(0, 0, 16, 'tri_tl'), ar(1, 0, 13, 5), b(2, 0, 16), urn(3, 0, 3, 17), b(4, 0, 16), ar(5, 0, 13, 5), b(6, 0, 16, 'tri_tr'),
        b(0, 1, 15), urn(2, 1, 3, 17), sp(3, 1, 'prism'), urn(4, 1, 3, 17), b(6, 1, 15),
        sp(1, 2, 'bumper'), b(2, 2, 14), urn(3, 2, 3, 17), b(4, 2, 14), sp(5, 2, 'bumper'),
        sp(0, 3, 'plus'), sp(3, 3, 'laser_x'), sp(6, 3, 'plus'),
      ],
    },
    {
      level: 33,
      name: 'Katedral Laser Silang',
      goal: 'Aktifkan tiga suar silang sekaligus untuk menyapu seluruh barisan monolit!',
      balls: 13, turns: 15, descend: false, goldTarget: 8600,
      items: [
        ar(0, 0, 14, 5), b(1, 0, 17), b(2, 0, 17), ar(3, 0, 15, 6), b(4, 0, 17), b(5, 0, 17), ar(6, 0, 14, 5),
        b(0, 1, 15), sp(1, 1, 'laser_x'), b(2, 1, 15), sp(3, 1, 'laser_x'), b(4, 1, 15), sp(5, 1, 'laser_x'), b(6, 1, 15),
        b(1, 2, 14, 'tri_bl'), sp(2, 2, 'prism'), urn(3, 2, 3, 16), sp(4, 2, 'prism'), b(5, 2, 14, 'tri_br'),
        sp(1, 3, 'plus'), sp(5, 3, 'plus'),
      ],
    },
    {
      level: 34,
      name: 'Celah Granit Kembar',
      goal: 'Tembakkan bola menembus dua celah batu granit menuju prisma pembagi atas.',
      balls: 14, turns: 15, descend: false, goldTarget: 8500,
      items: [
        b(0, 0, 15), ar(1, 0, 13, 5), b(2, 0, 16), sp(3, 0, 'prism'), b(4, 0, 16), ar(5, 0, 13, 5), b(6, 0, 15),
        urn(0, 1, 3, 16), b(1, 1, 14), b(3, 1, 15), b(5, 1, 14), urn(6, 1, 3, 16),
        sp(1, 2, 'stone'), sp(2, 2, 'stone'), sp(4, 2, 'stone'), sp(5, 2, 'stone'),
        sp(0, 3, 'bumper'), sp(3, 3, 'laser_x'), sp(6, 3, 'bumper'),
        sp(2, 4, 'plus'), sp(4, 4, 'plus'),
      ],
    },
    {
      level: 35,
      name: 'Panggung Pinball Kuil',
      goal: 'Biarkan empat bumper kuningan memantulkan bola ratusan kali untuk Demam Pantul!',
      balls: 14, turns: 15, descend: false, goldTarget: 9000,
      items: [
        ar(0, 0, 14, 5), b(1, 0, 17), ar(2, 0, 14, 5), b(3, 0, 18), ar(4, 0, 14, 5), b(5, 0, 17), ar(6, 0, 14, 5),
        b(0, 1, 15, 'tri_tl'), sp(1, 1, 'bumper'), urn(3, 1, 3, 16), sp(5, 1, 'bumper'), b(6, 1, 15, 'tri_tr'),
        b(1, 2, 14), sp(2, 2, 'prism'), b(3, 2, 15), sp(4, 2, 'prism'), b(5, 2, 14),
        sp(2, 3, 'bumper'), sp(3, 3, 'plus'), sp(4, 3, 'bumper'),
      ],
    },
    {
      level: 36,
      name: 'Altar Prisma Berzirah',
      goal: 'Retakkan altar berzirah ganda memakai kombinasi prisma dan suar vertikal.',
      balls: 14, turns: 15, descend: true, goldTarget: 9100,
      items: [
        b(0, 0, 16, 'tri_tl'), ar(1, 0, 14, 5), ar(2, 0, 14, 5), b(3, 0, 18), ar(4, 0, 14, 5), ar(5, 0, 14, 5), b(6, 0, 16, 'tri_tr'),
        urn(1, 1, 3, 16), sp(2, 1, 'laser_v'), sp(3, 1, 'prism'), sp(4, 1, 'laser_v'), urn(5, 1, 3, 16),
        b(0, 2, 14), b(2, 2, 14), b(4, 2, 14), b(6, 2, 14),
        sp(1, 3, 'plus'), sp(5, 3, 'plus'),
      ],
    },
    {
      level: 37,
      name: 'Koridor Ledak Beruntun',
      goal: 'Susuri koridor segitiga untuk menyulut enam guci ledak bertingkat!',
      balls: 14, turns: 15, descend: false, goldTarget: 9200,
      items: [
        ar(0, 0, 14, 5), urn(1, 0, 3, 17), b(2, 0, 17), ar(3, 0, 15, 6), b(4, 0, 17), urn(5, 0, 3, 17), ar(6, 0, 14, 5),
        b(0, 1, 15), b(1, 1, 15), urn(2, 1, 3, 17), sp(3, 1, 'prism'), urn(4, 1, 3, 17), b(5, 1, 15), b(6, 1, 15),
        b(0, 2, 14, 'tri_bl'), urn(1, 2, 3, 17), sp(3, 2, 'laser_h'), urn(5, 2, 3, 17), b(6, 2, 14, 'tri_br'),
        sp(2, 3, 'plus'), sp(4, 3, 'plus'),
      ],
    },
    {
      level: 38,
      name: 'Benteng Batu Permata',
      goal: 'Bidik celah sempit di antara perisai batu dan perisai zirah untuk meledakkan inti.',
      balls: 14, turns: 16, descend: false, goldTarget: 9300,
      items: [
        b(0, 0, 16, 'tri_tl'), ar(1, 0, 14, 5), b(2, 0, 17), urn(3, 0, 3, 17), b(4, 0, 17), ar(5, 0, 14, 5), b(6, 0, 16, 'tri_tr'),
        b(0, 1, 15), sp(2, 1, 'prism'), ar(3, 1, 14, 5), sp(4, 1, 'prism'), b(6, 1, 15),
        sp(1, 2, 'stone'), urn(2, 2, 3, 16), sp(3, 2, 'bumper'), urn(4, 2, 3, 16), sp(5, 2, 'stone'),
        b(0, 3, 13, 'tri_bl'), sp(2, 3, 'laser_x'), sp(4, 3, 'laser_x'), b(6, 3, 13, 'tri_br'),
        sp(3, 4, 'plus'),
      ],
    },
    {
      level: 39,
      name: 'Menara Pengawal Raja',
      goal: 'Tumbangkan pengawal berzirah tinggi menjelang ruang Singgasana Zirah Agung.',
      balls: 15, turns: 15, descend: false, goldTarget: 9600,
      items: [
        ar(0, 0, 15, 6), b(1, 0, 17), ar(2, 0, 15, 6), b(3, 0, 19), ar(4, 0, 15, 6), b(5, 0, 17), ar(6, 0, 15, 6),
        urn(0, 1, 3, 17), sp(1, 1, 'prism'), b(2, 1, 16), sp(3, 1, 'laser_x'), b(4, 1, 16), sp(5, 1, 'prism'), urn(6, 1, 3, 17),
        b(1, 2, 14, 'tri_bl'), sp(2, 2, 'bumper'), urn(3, 2, 3, 17), sp(4, 2, 'bumper'), b(5, 2, 14, 'tri_br'),
        sp(1, 3, 'plus'), sp(5, 3, 'plus'),
      ],
    },
    {
      level: 40,
      name: 'Singgasana Zirah Agung',
      goal: 'BOS BABAK 4: Terobos pertahanan granit dan zirah untuk meruntuhkan Totem Zirah Agung!',
      balls: 15, turns: 16, descend: false, goldTarget: 10400,
      items: [
        ar(0, 0, 14, 6), b(1, 0, 16), boss(2, 0, 106, 'TOTEM ZIRAH'), b(5, 0, 16), ar(6, 0, 14, 6),
        b(0, 1, 15), sp(1, 1, 'prism'), sp(5, 1, 'prism'), b(6, 1, 15),
        sp(1, 2, 'stone'), urn(2, 2, 3, 17), ar(3, 2, 14, 6), urn(4, 2, 3, 17), sp(5, 2, 'stone'),
        sp(0, 3, 'bumper'), sp(2, 3, 'laser_h'), sp(4, 3, 'laser_h'), sp(6, 3, 'bumper'),
        sp(3, 4, 'plus'),
      ],
    },

    /* ===== BABAK 5: TAKHTA FIRAUN PIRUS (Lv 41–50) ===== */
    {
      level: 41,
      name: 'Gerbang Fajar Kuno',
      goal: 'Masuki babak puncak dengan ledakan prisma-guci di balik gerbang segitiga fajar.',
      balls: 15, turns: 15, descend: false, goldTarget: 9800,
      items: [
        b(0, 0, 17, 'tri_tl'), ar(1, 0, 15, 6), b(2, 0, 18), ar(3, 0, 16, 6), b(4, 0, 18), ar(5, 0, 15, 6), b(6, 0, 17, 'tri_tr'),
        urn(0, 1, 3, 18), b(1, 1, 16), sp(2, 1, 'prism'), urn(3, 1, 3, 18), sp(4, 1, 'prism'), b(5, 1, 16), urn(6, 1, 3, 18),
        b(1, 2, 15, 'tri_bl'), sp(3, 2, 'laser_x'), b(5, 2, 15, 'tri_br'),
        sp(0, 3, 'plus'), sp(2, 3, 'bumper'), sp(4, 3, 'bumper'), sp(6, 3, 'plus'),
      ],
    },
    {
      level: 42,
      name: 'Labirin Bom dan Prisma',
      goal: 'Gunakan pantulan sempit untuk meledakkan jantung bom di tengah tiga prisma.',
      balls: 15, turns: 16, descend: false, goldTarget: 10000,
      items: [
        ar(0, 0, 15, 6), b(1, 0, 18), urn(2, 0, 3, 18), b(3, 0, 19), urn(4, 0, 3, 18), b(5, 0, 18), ar(6, 0, 15, 6),
        b(0, 1, 16), sp(1, 1, 'prism'), ar(2, 1, 14, 6), sp(3, 1, 'prism'), ar(4, 1, 14, 6), sp(5, 1, 'prism'), b(6, 1, 16),
        sp(1, 2, 'stone'), urn(3, 2, 3, 18), sp(5, 2, 'stone'),
        b(0, 3, 14, 'tri_bl'), sp(2, 3, 'laser_x'), sp(4, 3, 'laser_x'), b(6, 3, 14, 'tri_br'),
        sp(3, 4, 'plus'),
      ],
    },
    {
      level: 43,
      name: 'Cermin Langit Gurun',
      goal: 'Pantulkan bola di antara empat segitiga cermin agar hujan tembakan tak berhenti.',
      balls: 15, turns: 16, descend: false, goldTarget: 10200,
      items: [
        b(0, 0, 17, 'tri_tl'), b(1, 0, 18), ar(2, 0, 15, 6), sp(3, 0, 'prism'), ar(4, 0, 15, 6), b(5, 0, 18), b(6, 0, 17, 'tri_tr'),
        ar(0, 1, 15, 6), urn(1, 1, 3, 18), b(2, 1, 17), b(3, 1, 18), b(4, 1, 17), urn(5, 1, 3, 18), ar(6, 1, 15, 6),
        b(0, 2, 15, 'tri_bl'), sp(2, 2, 'bumper'), sp(3, 2, 'laser_x'), sp(4, 2, 'bumper'), b(6, 2, 15, 'tri_br'),
        sp(1, 3, 'plus'), sp(3, 3, 'prism'), sp(5, 3, 'plus'),
      ],
    },
    {
      level: 44,
      name: 'Kamar Harta Firaun',
      goal: 'Bongkar peti zirah emas yang dijaga bumper berlian dan suar silang.',
      balls: 16, turns: 16, descend: false, goldTarget: 10400,
      items: [
        ar(0, 0, 16, 6), ar(1, 0, 16, 6), b(2, 0, 18), urn(3, 0, 3, 18), b(4, 0, 18), ar(5, 0, 16, 6), ar(6, 0, 16, 6),
        b(0, 1, 16), urn(1, 1, 3, 18), sp(2, 1, 'prism'), ar(3, 1, 15, 6), sp(4, 1, 'prism'), urn(5, 1, 3, 18), b(6, 1, 16),
        sp(1, 2, 'bumper'), b(2, 2, 15), sp(3, 2, 'laser_x'), b(4, 2, 15), sp(5, 2, 'bumper'),
        sp(2, 3, 'plus'), sp(3, 3, 'bumper'), sp(4, 3, 'plus'),
      ],
    },
    {
      level: 45,
      name: 'Bintang Pantul Agung',
      goal: 'Picu Demam Pantul bertingkat di dalam formasi bintang bumper dan prisma!',
      balls: 16, turns: 16, descend: false, goldTarget: 10600,
      items: [
        b(0, 0, 17, 'tri_tl'), ar(1, 0, 15, 6), b(2, 0, 18), sp(3, 0, 'laser_v'), b(4, 0, 18), ar(5, 0, 15, 6), b(6, 0, 17, 'tri_tr'),
        b(0, 1, 16), sp(1, 1, 'prism'), urn(2, 1, 3, 18), ar(3, 1, 16, 6), urn(4, 1, 3, 18), sp(5, 1, 'prism'), b(6, 1, 16),
        b(0, 2, 15, 'tri_bl'), sp(2, 2, 'bumper'), sp(3, 2, 'prism'), sp(4, 2, 'bumper'), b(6, 2, 15, 'tri_br'),
        urn(1, 3, 3, 18), sp(3, 3, 'laser_h'), urn(5, 3, 3, 18),
        sp(2, 4, 'plus'), sp(4, 4, 'plus'),
      ],
    },
    {
      level: 46,
      name: 'Benteng Dua Mahkota',
      goal: 'Hancurkan dua pengawal Totem di depan benteng puncak bersama seluruh zirah!',
      balls: 16, turns: 16, descend: false, goldTarget: 11000,
      items: [
        boss(0, 0, 74, 'MAHKOTA A'), sp(3, 0, 'prism'), boss(4, 0, 74, 'MAHKOTA B'),
        urn(3, 1, 3, 18),
        ar(0, 2, 14, 5), b(1, 2, 15, 'tri_bl'), sp(2, 2, 'laser_x'), sp(3, 2, 'bumper'), sp(4, 2, 'laser_x'), b(5, 2, 15, 'tri_br'), ar(6, 2, 14, 5),
        urn(1, 3, 3, 18), sp(3, 3, 'prism'), urn(5, 3, 3, 18),
        sp(2, 4, 'plus'), sp(4, 4, 'plus'),
      ],
    },
    {
      level: 47,
      name: 'Sumbu Suar Abadi',
      goal: 'Rangkai empat suar silang dan empat guci untuk ledakan katedral tak terlupakan!',
      balls: 16, turns: 16, descend: false, goldTarget: 10800,
      items: [
        ar(0, 0, 16, 6), b(1, 0, 18), ar(2, 0, 16, 6), urn(3, 0, 3, 18), ar(4, 0, 16, 6), b(5, 0, 18), ar(6, 0, 16, 6),
        sp(0, 1, 'laser_x'), urn(1, 1, 3, 18), sp(2, 1, 'prism'), b(3, 1, 18), sp(4, 1, 'prism'), urn(5, 1, 3, 18), sp(6, 1, 'laser_x'),
        b(0, 2, 15), sp(1, 2, 'bumper'), sp(2, 2, 'laser_x'), urn(3, 2, 3, 18), sp(4, 2, 'laser_x'), sp(5, 2, 'bumper'), b(6, 2, 15),
        sp(2, 3, 'plus'), sp(4, 3, 'plus'),
      ],
    },
    {
      level: 48,
      name: 'Pusaran Kuningan Emas',
      goal: 'Kendalikan pusaran bola di antara granit, bumper, dan prisma menuju Bola Emas.',
      balls: 16, turns: 16, descend: false, goldTarget: 11000,
      items: [
        b(0, 0, 18, 'tri_tl'), ar(1, 0, 16, 6), b(2, 0, 18), ar(3, 0, 17, 6), b(4, 0, 18), ar(5, 0, 16, 6), b(6, 0, 18, 'tri_tr'),
        urn(0, 1, 3, 18), sp(1, 1, 'prism'), b(2, 1, 17), urn(3, 1, 3, 18), b(4, 1, 17), sp(5, 1, 'prism'), urn(6, 1, 3, 18),
        sp(1, 2, 'stone'), sp(2, 2, 'bumper'), sp(3, 2, 'laser_x'), sp(4, 2, 'bumper'), sp(5, 2, 'stone'),
        b(0, 3, 15, 'tri_bl'), sp(3, 3, 'prism'), b(6, 3, 15, 'tri_br'),
        sp(1, 4, 'plus'), sp(5, 4, 'plus'),
      ],
    },
    {
      level: 49,
      name: 'Ambang Ruang Firaun',
      goal: 'Ujian terakhir sebelum Firaun Pirus: runtuhkan barisan zirah elit dan batu granit!',
      balls: 17, turns: 16, descend: false, goldTarget: 11400,
      items: [
        ar(0, 0, 16, 6), ar(1, 0, 16, 6), urn(2, 0, 3, 18), ar(3, 0, 18, 7), urn(4, 0, 3, 18), ar(5, 0, 16, 6), ar(6, 0, 16, 6),
        b(0, 1, 17), sp(1, 1, 'prism'), ar(2, 1, 15, 6), sp(3, 1, 'laser_x'), ar(4, 1, 15, 6), sp(5, 1, 'prism'), b(6, 1, 17),
        urn(0, 2, 3, 18), sp(1, 2, 'bumper'), b(2, 2, 16), urn(3, 2, 3, 18), b(4, 2, 16), sp(5, 2, 'bumper'), urn(6, 2, 3, 18),
        sp(2, 3, 'plus'), sp(3, 3, 'prism'), sp(4, 3, 'plus'),
      ],
    },
    {
      level: 50,
      name: 'Ruang Firaun Pirus',
      goal: 'BOS AKHIR BABAK 5: Runtuhkan Firaun Pirus raksasa bersama seluruh relik kuil abadi!',
      balls: 17, turns: 17, descend: false, goldTarget: 12800,
      items: [
        ar(0, 0, 16, 6), b(1, 0, 18), boss(2, 0, 134, 'FIRAUN PIRUS'), b(5, 0, 18), ar(6, 0, 16, 6),
        urn(0, 1, 3, 18), sp(1, 1, 'prism'), sp(5, 1, 'prism'), urn(6, 1, 3, 18),
        b(0, 2, 15, 'tri_bl'), ar(2, 2, 15, 6), sp(3, 2, 'laser_x'), ar(4, 2, 15, 6), b(6, 2, 15, 'tri_br'),
        sp(1, 3, 'bumper'), urn(3, 3, 3, 18), sp(5, 3, 'bumper'),
        sp(2, 4, 'plus'), sp(3, 4, 'prism'), sp(4, 4, 'plus'),
      ],
    },
  ];

  /* ---------- Pembantu Geometri & Fisika ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function isTargetType(type) {
    return (
      type === 'box' ||
      type === 'armor' ||
      type === 'boss' ||
      type === 'tri_tl' ||
      type === 'tri_tr' ||
      type === 'tri_bl' ||
      type === 'tri_br'
    );
  }

  function isSolidType(type) {
    return isTargetType(type) || type === 'urn' || type === 'stone' || type === 'bumper';
  }

  function isTriangleType(type) {
    return type === 'tri_tl' || type === 'tri_tr' || type === 'tri_bl' || type === 'tri_br';
  }

  function triVertices(it) {
    const x0 = it.x, y0 = it.y, x1 = it.x + it.w, y1 = it.y + it.h;
    if (it.type === 'tri_tl') return [[x0, y0], [x1, y0], [x0, y1]];
    if (it.type === 'tri_tr') return [[x0, y0], [x1, y0], [x1, y1]];
    if (it.type === 'tri_bl') return [[x0, y0], [x1, y1], [x0, y1]];
    return [[x1, y0], [x1, y1], [x0, y1]]; // tri_br
  }

  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    const t = lenSq > 1e-8 ? clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1) : 0;
    return [ax + abx * t, ay + aby * t];
  }

  function pointInTriangle(px, py, a, bPt, c) {
    const v0x = c[0] - a[0], v0y = c[1] - a[1];
    const v1x = bPt[0] - a[0], v1y = bPt[1] - a[1];
    const v2x = px - a[0], v2y = py - a[1];
    const d00 = v0x * v0x + v0y * v0y;
    const d01 = v0x * v1x + v0y * v1y;
    const d02 = v0x * v2x + v0y * v2y;
    const d11 = v1x * v1x + v1y * v1y;
    const d12 = v1x * v2x + v1y * v2y;
    const inv = 1 / (d00 * d11 - d01 * d01 || 1);
    const u = (d11 * d02 - d01 * d12) * inv;
    const v = (d00 * d12 - d01 * d02) * inv;
    return u >= 0 && v >= 0 && u + v <= 1;
  }

  function collideCircleRect(bx, by, r, rx, ry, rw, rh) {
    const cx = clamp(bx, rx, rx + rw);
    const cy = clamp(by, ry, ry + rh);
    const dx = bx - cx;
    const dy = by - cy;
    const dSq = dx * dx + dy * dy;
    if (dSq >= r * r) return null;
    if (dSq > 1e-8) {
      const dist = Math.sqrt(dSq);
      return { nx: dx / dist, ny: dy / dist, pen: r - dist, hx: cx, hy: cy };
    }
    // Pusat tepat di dalam kotak -> keluarkan ke sisi terdekat
    const dl = bx - rx;
    const dr = rx + rw - bx;
    const dt = by - ry;
    const db = ry + rh - by;
    const m = Math.min(dl, dr, dt, db);
    if (m === dl) return { nx: -1, ny: 0, pen: r + dl, hx: rx, hy: by };
    if (m === dr) return { nx: 1, ny: 0, pen: r + dr, hx: rx + rw, hy: by };
    if (m === dt) return { nx: 0, ny: -1, pen: r + dt, hx: bx, hy: ry };
    return { nx: 0, ny: 1, pen: r + db, hx: bx, hy: ry + rh };
  }

  function collideCircleTri(bx, by, r, it) {
    const verts = triVertices(it);
    let bestDistSq = Infinity;
    let bestCx = bx;
    let bestCy = by;
    let bestEdge = 0;
    for (let i = 0; i < 3; i++) {
      const a = verts[i];
      const bPt = verts[(i + 1) % 3];
      const [cx, cy] = closestPointOnSegment(bx, by, a[0], a[1], bPt[0], bPt[1]);
      const dSq = (bx - cx) * (bx - cx) + (by - cy) * (by - cy);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestCx = cx;
        bestCy = cy;
        bestEdge = i;
      }
    }
    const inside = pointInTriangle(bx, by, verts[0], verts[1], verts[2]);
    if (!inside && bestDistSq >= r * r) return null;

    if (!inside && bestDistSq > 1e-8) {
      const dist = Math.sqrt(bestDistSq);
      return { nx: (bx - bestCx) / dist, ny: (by - bestCy) / dist, pen: r - dist, hx: bestCx, hy: bestCy };
    }
    // Pusat di dalam segitiga -> normal keluar dari sisi terdekat
    const a = verts[bestEdge];
    const bPt = verts[(bestEdge + 1) % 3];
    const ex = bPt[0] - a[0];
    const ey = bPt[1] - a[1];
    const len = Math.hypot(ex, ey) || 1;
    // Centroid segitiga untuk memastikan normal mengarah keluar
    const gx = (verts[0][0] + verts[1][0] + verts[2][0]) / 3;
    const gy = (verts[0][1] + verts[1][1] + verts[2][1]) / 3;
    let nx = -ey / len;
    let ny = ex / len;
    if (nx * (bestCx - gx) + ny * (bestCy - gy) < 0) {
      nx = -nx;
      ny = -ny;
    }
    const dist = Math.sqrt(bestDistSq);
    return { nx, ny, pen: r + dist, hx: bestCx, hy: bestCy };
  }

  function collideCircleCircle(bx, by, br, cx, cy, cr) {
    const dx = bx - cx;
    const dy = by - cy;
    const sum = br + cr;
    const dSq = dx * dx + dy * dy;
    if (dSq >= sum * sum) return null;
    const dist = Math.sqrt(dSq) || 0.001;
    const nx = dx / dist;
    const ny = dy / dist;
    return { nx, ny, pen: sum - dist, hx: cx + nx * cr, hy: cy + ny * cr };
  }

  function collideItem(bx, by, r, it) {
    if (it.type === 'bumper' || it.type === 'plus' || it.type === 'prism' || it.type === 'laser_h' || it.type === 'laser_v' || it.type === 'laser_x') {
      return collideCircleCircle(bx, by, r, it.cx, it.cy, it.r);
    }
    if (isTriangleType(it.type)) {
      return collideCircleTri(bx, by, r, it);
    }
    return collideCircleRect(bx, by, r, it.x, it.y, it.w, it.h);
  }

  /* ---------- Garis Ramalan Pantulan (termasuk 1 pantulan!) ---------- */
  function traceAim(startX, startY, angle, items, radius) {
    const r = radius || BALL_R;
    let x = startX;
    let y = startY;
    let dx = Math.cos(angle);
    let dy = Math.sin(angle);
    const pts = [{ x, y }];
    let bounced = false;
    const step = 4;
    const maxSteps = 260;

    for (let s = 0; s < maxSteps; s++) {
      x += dx * step;
      y += dy * step;

      let hit = null;
      if (x - r <= LEFT) {
        x = LEFT + r;
        hit = { nx: 1, ny: 0 };
      } else if (x + r >= RIGHT) {
        x = RIGHT - r;
        hit = { nx: -1, ny: 0 };
      } else if (y - r <= TOP) {
        y = TOP + r;
        hit = { nx: 0, ny: 1 };
      } else if (y + r >= FLOOR_Y) {
        pts.push({ x, y: FLOOR_Y - r });
        break;
      }

      if (!hit) {
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          if (!it.alive || !isSolidType(it.type)) continue;
          const col = collideItem(x, y, r, it);
          if (col) {
            x += col.nx * col.pen;
            y += col.ny * col.pen;
            hit = { nx: col.nx, ny: col.ny };
            break;
          }
        }
      }

      if (hit) {
        pts.push({ x, y, bounce: true });
        if (bounced) break;
        bounced = true;
        const dot = dx * hit.nx + dy * hit.ny;
        dx -= 2 * dot * hit.nx;
        dy -= 2 * dot * hit.ny;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;
        // Batasi panjang pantulan kedua agar layar tetap bersih
        const afterStart = s;
        for (let k = 0; k < 55 && afterStart + k < maxSteps; k++) {
          x += dx * step;
          y += dy * step;
          let hit2 = false;
          if (x - r <= LEFT || x + r >= RIGHT || y - r <= TOP || y + r >= FLOOR_Y) {
            hit2 = true;
          } else {
            for (let i = 0; i < items.length; i++) {
              const it = items[i];
              if (!it.alive || !isSolidType(it.type)) continue;
              if (collideItem(x, y, r, it)) {
                hit2 = true;
                break;
              }
            }
          }
          if (hit2) {
            pts.push({ x, y });
            return pts;
          }
        }
        pts.push({ x, y });
        return pts;
      }
    }
    if (pts.length === 1) pts.push({ x, y });
    return pts;
  }

  /* ---------- Simulasi Ronde Murni ---------- */
  function createRound(levelDef, diffId, onEvent) {
    const diff = DIFFICULTY[diffId] || DIFFICULTY.normal;
    const emit = onEvent || function () {};
    let nextId = 1;
    let nextBallId = 1;

    const items = levelDef.items.map((raw) => {
      const colSpan = raw.type === 'boss' ? 2 : 1;
      const rowSpan = raw.type === 'boss' ? 2 : 1;
      const pad = raw.type === 'boss' ? 3 : 3;
      const x = GRID_X + raw.c * CELL_W + pad;
      const y = GRID_Y + raw.r * CELL_H + pad;
      const w = colSpan * CELL_W - pad * 2;
      const h = rowSpan * CELL_H - pad * 2;
      const isCircle =
        raw.type === 'bumper' ||
        raw.type === 'plus' ||
        raw.type === 'prism' ||
        raw.type === 'laser_h' ||
        raw.type === 'laser_v' ||
        raw.type === 'laser_x';
      const scaledHp = raw.hp
        ? raw.type === 'urn'
          ? Math.max(1, raw.hp)
          : Math.max(1, Math.round(raw.hp * diff.hpMult))
        : 0;
      const scaledShield = raw.shield
        ? Math.max(1, Math.round(raw.shield * diff.hpMult))
        : 0;
      return {
        id: nextId++,
        type: raw.type,
        col: raw.c,
        row: raw.r,
        colSpan,
        rowSpan,
        x,
        y,
        targetY: y,
        w,
        h,
        cx: x + w / 2,
        cy: y + h / 2,
        r: raw.type === 'bumper' ? 21 : isCircle ? 16 : 0,
        hp: scaledHp,
        maxHp: scaledHp,
        shield: scaledShield,
        maxShield: scaledShield,
        blast: raw.blast || 10,
        label: raw.label || '',
        alive: true,
        flash: 0,
        pulse: 0,
        triggered: false,
        clonesLeft: 14,
        hitBalls: new Set(),
      };
    });

    const round = {
      level: levelDef.level,
      levelDef,
      diffId: diffId in DIFFICULTY ? diffId : 'normal',
      diff,
      items,
      balls: [],
      launcherX: W / 2,
      nextLauncherX: null,
      aimAngle: -Math.PI / 2,
      ballCount: Math.max(2, levelDef.balls + diff.ballDelta),
      turnsMax: Math.max(6, levelDef.turns + diff.turnDelta),
      turnsLeft: Math.max(6, levelDef.turns + diff.turnDelta),
      score: 0,
      combo: 0,
      bestCombo: 0,
      feverActive: false,
      feverTier: 0,
      feverCount: 0,
      relicCharge: 0,
      relicReady: false,
      phase: 'aim', // 'aim' | 'shoot' | 'descend' | 'done'
      speedMult: 1,
      recalling: false,
      recoil: 0,
      descendTimer: 0,
      shotElapsed: 0,
      pendingLaunch: 0,
      launchTimer: 0,
      launchAngle: -Math.PI / 2,
      launchGoldFirst: false,
      done: false,
      result: null,
      stars: 0,
    };

    function syncItemCenter(it) {
      it.cx = it.x + it.w / 2;
      it.cy = it.y + it.h / 2;
    }

    function targetsRemaining() {
      let count = 0;
      for (let i = 0; i < round.items.length; i++) {
        const it = round.items[i];
        if (it.alive && isTargetType(it.type)) count++;
      }
      return count;
    }

    function addScore(base) {
      const feverMult = round.feverActive ? 2 : 1;
      const pts = Math.max(1, Math.round(base * round.diff.scoreMult * feverMult));
      round.score += pts;
      return pts;
    }

    function checkFever(hx, hy) {
      const nextGoal = FEVER_THRESHOLD * (round.feverTier + 1);
      if (round.combo < nextGoal) return;
      round.feverTier += 1;
      round.feverActive = true;
      // Bola dan ledakan bonus hanya sekali tiap tembakan. Bila berantai, satu tembakan asal bisa menghabisi Bos.
      if (round.feverTier > 1) return;
      round.feverCount += 1;

      const grantPermBall = round.feverCount === 1;
      if (grantPermBall) round.ballCount += 1;

      // Bonus Bola Demam langsung melesat dari titik benturan
      for (let k = 0; k < 2 && round.balls.length < MAX_ACTIVE_BALLS; k++) {
        const ang = -Math.PI * 0.72 + k * 1.38 + (round.feverTier % 3) * 0.14;
        spawnBall(clamp(hx, LEFT + 16, RIGHT - 16), clamp(hy, TOP + 16, FLOOR_Y - 24), ang, { ghost: true, gold: round.feverTier >= 2 });
      }

      // Ledakan Kuil: hantam hingga 5 target/guci terdekat sebesar 2 kerusakan menembus zirah
      const live = [];
      for (let i = 0; i < round.items.length; i++) {
        const other = round.items[i];
        if (!other.alive) continue;
        if (!isTargetType(other.type) && other.type !== 'urn') continue;
        const dSq = (other.cx - hx) * (other.cx - hx) + (other.cy - hy) * (other.cy - hy);
        live.push({ item: other, dSq });
      }
      live.sort((a, b) => a.dSq - b.dSq);
      const hits = Math.min(5, live.length);
      for (let i = 0; i < hits; i++) {
        damageItem(live[i].item, 2, true, true, 1);
      }

      addScore(150 * round.feverTier);
      emit('fever', { x: hx, y: hy, tier: round.feverTier, bonusBall: grantPermBall });
    }

    function chargeRelic(amount) {
      if (round.relicReady) return;
      round.relicCharge += amount;
      if (round.relicCharge >= RELIC_MAX) {
        round.relicReady = true;
        emit('relic', { x: round.launcherX, y: LAUNCH_Y });
      }
    }

    function finishRound(win, reason) {
      if (round.done) return;
      round.done = true;
      round.phase = 'done';
      round.balls.length = 0;
      round.pendingLaunch = 0;
      if (win) {
        const turnBonus = round.turnsLeft * 120;
        if (turnBonus > 0) addScore(turnBonus);
        round.result = 'win';
        if (round.turnsLeft >= 5 || round.score >= levelDef.goldTarget) round.stars = 3;
        else if (round.turnsLeft >= 3) round.stars = 2;
        else round.stars = 1;
      } else {
        round.result = 'lose';
        round.stars = 0;
      }
      emit('end', {
        result: round.result,
        stars: round.stars,
        score: round.score,
        turnsLeft: round.turnsLeft,
        reason,
      });
    }

    function explodeUrn(urnItem, depth) {
      if (!urnItem.alive) return;
      urnItem.alive = false;
      const pts = addScore(140 + Math.min(round.combo, 25) * 6);
      emit('urn', { x: urnItem.cx, y: urnItem.cy, radius: 108, pts });
      const radiusSq = 112 * 112;
      for (let i = 0; i < round.items.length; i++) {
        const other = round.items[i];
        if (!other.alive || other === urnItem) continue;
        if (!isTargetType(other.type) && other.type !== 'urn') continue;
        const dx = other.cx - urnItem.cx;
        const dy = other.cy - urnItem.cy;
        if (dx * dx + dy * dy <= radiusSq) {
          damageItem(other, urnItem.blast, true, true, (depth || 0) + 1);
        }
      }
    }

    function fireLaser(laserItem, isGold) {
      laserItem.triggered = true;
      laserItem.pulse = 1;
      const dmg = isGold ? 2 : 1;
      const horiz = laserItem.type === 'laser_h' || laserItem.type === 'laser_x';
      const vert = laserItem.type === 'laser_v' || laserItem.type === 'laser_x';
      emit('laser', { x: laserItem.cx, y: laserItem.cy, horiz, vert });

      for (let i = 0; i < round.items.length; i++) {
        const other = round.items[i];
        if (!other.alive || other === laserItem) continue;
        if (!isTargetType(other.type) && other.type !== 'urn') continue;
        const hitH = horiz && laserItem.cy >= other.y - 6 && laserItem.cy <= other.y + other.h + 6;
        const hitV = vert && laserItem.cx >= other.x - 6 && laserItem.cx <= other.x + other.w + 6;
        if (hitH || hitV) {
          damageItem(other, dmg, true, false, 0);
        }
      }
    }

    function damageItem(it, amount, bypassArmor, fromBlast, depth) {
      if (!it.alive) return false;
      it.flash = 1;
      if (!fromBlast) {
        round.combo += 1;
        if (round.combo > round.bestCombo) round.bestCombo = round.combo;
        checkFever(it.cx, it.cy);
      }

      if (it.type === 'urn') {
        it.hp -= amount;
        if (it.hp <= 0) {
          if ((depth || 0) < 5) explodeUrn(it, depth);
          else it.alive = false;
          return true;
        }
        addScore(15);
        emit('hit', { x: it.cx, y: it.cy, combo: round.combo, armor: false, gold: bypassArmor, fever: round.feverActive });
        return false;
      }

      if (it.type === 'armor' && it.shield > 0 && !bypassArmor) {
        it.shield = Math.max(0, it.shield - amount);
        addScore(18 + Math.min(round.combo, 24) * 2);
        chargeRelic(1);
        emit('hit', { x: it.cx, y: it.cy, combo: round.combo, armor: true, gold: false, fever: round.feverActive });
        return false;
      }

      if (it.type === 'armor' && it.shield > 0 && bypassArmor) {
        it.shield = Math.max(0, it.shield - amount);
      }

      it.hp -= amount;
      const comboBonus = Math.min(round.combo, 30) * 3;
      addScore((fromBlast ? 16 : 22) + comboBonus);
      if (!fromBlast) chargeRelic(1);

      if (it.hp <= 0) {
        it.alive = false;
        const breakBonus = it.type === 'boss' ? 650 : it.type === 'armor' ? 120 : 65;
        const pts = addScore(breakBonus + comboBonus * 2);
        emit('break', { x: it.cx, y: it.cy, type: it.type, pts, w: it.w, h: it.h, fever: round.feverActive });
        return true;
      }

      emit('hit', { x: it.cx, y: it.cy, combo: round.combo, armor: false, gold: bypassArmor, fever: round.feverActive });
      return false;
    }

    function spawnBall(x, y, angle, opts) {
      const o = opts || {};
      const speed = o.speed || BALL_SPEED;
      const bObj = {
        id: nextBallId++,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: o.gold ? GOLD_R : BALL_R,
        gold: Boolean(o.gold),
        ghost: Boolean(o.ghost),
        pierceLeft: o.gold ? 3 : 0,
        age: 0,
        trail: [],
      };
      round.balls.push(bObj);
      return bObj;
    }

    function setAim(angle) {
      round.aimAngle = clamp(angle, MIN_ANGLE, MAX_ANGLE);
    }

    function fire(angle) {
      if (round.phase !== 'aim' || round.done) return false;
      if (typeof angle === 'number' && Number.isFinite(angle)) setAim(angle);
      round.phase = 'shoot';
      round.turnsLeft = Math.max(0, round.turnsLeft - 1);
      round.combo = 0;
      round.feverActive = false;
      round.feverTier = 0;
      round.nextLauncherX = null;
      round.recalling = false;
      round.speedMult = 1;
      round.shotElapsed = 0;
      round.launchAngle = round.aimAngle;
      round.pendingLaunch = round.ballCount;
      round.launchTimer = 0;
      if (round.relicReady) {
        round.launchGoldFirst = true;
        round.relicReady = false;
        round.relicCharge = clamp(round.relicCharge - RELIC_MAX, 0, 10);
      } else {
        round.launchGoldFirst = false;
      }
      for (let i = 0; i < round.items.length; i++) {
        round.items[i].hitBalls.clear();
        round.items[i].clonesLeft = 14;
      }
      emit('fire', { angle: round.launchAngle, gold: round.launchGoldFirst });
      return true;
    }

    function toggleSpeed() {
      if (round.phase !== 'shoot') return round.speedMult;
      round.speedMult = round.speedMult === 1 ? 3 : 1;
      return round.speedMult;
    }

    function recall() {
      if (round.phase !== 'shoot' || round.recalling) return false;
      round.recalling = true;
      round.pendingLaunch = 0;
      round.speedMult = 1;
      if (round.nextLauncherX === null) round.nextLauncherX = round.launcherX;
      return true;
    }

    function endVolley() {
      if (round.nextLauncherX !== null) {
        round.launcherX = clamp(round.nextLauncherX, LEFT + 26, RIGHT - 26);
      }
      round.speedMult = 1;
      round.recalling = false;

      // Hapus suar laser yang sudah terpicu
      for (let i = 0; i < round.items.length; i++) {
        const it = round.items[i];
        if (it.alive && it.triggered && (it.type === 'laser_h' || it.type === 'laser_v' || it.type === 'laser_x')) {
          it.alive = false;
        }
      }

      if (targetsRemaining() === 0) {
        finishRound(true, 'Semua monolit runtuh!');
        return;
      }
      if (round.turnsLeft <= 0) {
        finishRound(false, 'Giliran habis sebelum seluruh monolit hancur.');
        return;
      }

      if (levelDef.descend) {
        round.phase = 'descend';
        round.descendTimer = 0.22;
        for (let i = 0; i < round.items.length; i++) {
          const it = round.items[i];
          if (!it.alive) continue;
          if (it.type === 'stone' || it.type === 'bumper') continue;
          it.row += 1;
          it.targetY = it.y + DESCENT_STEP;
        }
      } else {
        round.phase = 'aim';
      }
    }

    function stepBall(ball, dt) {
      ball.age += dt;

      if (round.recalling) {
        const tx = round.nextLauncherX !== null ? round.nextLauncherX : round.launcherX;
        const dx = tx - ball.x;
        const dy = FLOOR_Y - ball.y;
        const dist = Math.hypot(dx, dy);
        const pull = 1600 * dt;
        if (dist <= pull + 6) return false;
        ball.x += (dx / dist) * pull;
        ball.y += (dy / dist) * pull;
        return true;
      }

      // Pengaman anti-macet bila bola memantul terlalu lama
      if (ball.age > 22) {
        ball.vy += 120 * dt;
        const spd = Math.hypot(ball.vx, ball.vy) || BALL_SPEED;
        ball.vx = (ball.vx / spd) * BALL_SPEED;
        ball.vy = (ball.vy / spd) * BALL_SPEED;
      }

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      // Dinding arena
      if (ball.x - ball.r < LEFT) {
        ball.x = LEFT + ball.r;
        if (ball.vx < 0) ball.vx = -ball.vx;
      } else if (ball.x + ball.r > RIGHT) {
        ball.x = RIGHT - ball.r;
        if (ball.vx > 0) ball.vx = -ball.vx;
      }
      if (ball.y - ball.r < TOP) {
        ball.y = TOP + ball.r;
        if (ball.vy < 0) ball.vy = -ball.vy;
      }

      // Cek mendarat di lantai
      if (ball.y + ball.r >= FLOOR_Y && ball.vy > 0) {
        if (!ball.ghost && round.nextLauncherX === null) {
          round.nextLauncherX = clamp(ball.x, LEFT + 26, RIGHT - 26);
        }
        return false;
      }

      // Cek tumbukan & trigger benda di arena
      for (let i = 0; i < round.items.length; i++) {
        const it = round.items[i];
        if (!it.alive) continue;

        const col = collideItem(ball.x, ball.y, ball.r, it);
        if (!col) continue;

        if (it.type === 'plus') {
          it.alive = false;
          round.ballCount += 1;
          const pts = addScore(80);
          emit('plus', { x: it.cx, y: it.cy, pts, count: round.ballCount });
          continue;
        }

        if (it.type === 'laser_h' || it.type === 'laser_v' || it.type === 'laser_x') {
          if (!it.hitBalls.has(ball.id)) {
            it.hitBalls.add(ball.id);
            fireLaser(it, ball.gold);
          }
          continue;
        }

        if (it.type === 'prism') {
          if (!it.hitBalls.has(ball.id)) {
            it.hitBalls.add(ball.id);
            it.pulse = 1;
            if (!ball.ghost && it.clonesLeft > 0 && round.balls.length < MAX_ACTIVE_BALLS) {
              it.clonesLeft -= 1;
              const baseAng = Math.atan2(ball.vy, ball.vx);
              const offset = it.clonesLeft % 2 === 0 ? 0.34 : -0.34;
              spawnBall(it.cx, it.cy, baseAng + offset, { ghost: true });
              addScore(25);
              emit('prism', { x: it.cx, y: it.cy });
            }
          }
          continue;
        }

        if (it.type === 'bumper') {
          ball.x += col.nx * col.pen;
          ball.y += col.ny * col.pen;
          const dot = ball.vx * col.nx + ball.vy * col.ny;
          if (dot < 0) {
            ball.vx -= 2 * dot * col.nx;
            ball.vy -= 2 * dot * col.ny;
          }
          const spd = Math.hypot(ball.vx, ball.vy) || BALL_SPEED;
          const boost = BALL_SPEED * 1.12;
          ball.vx = (ball.vx / spd) * boost;
          ball.vy = (ball.vy / spd) * boost;
          it.pulse = 1;
          round.combo += 1;
          if (round.combo > round.bestCombo) round.bestCombo = round.combo;
          checkFever(it.cx, it.cy);
          chargeRelic(2);
          const pts = addScore(35 + Math.min(round.combo, 20) * 4);
          emit('bumper', { x: it.cx, y: it.cy, pts, combo: round.combo, fever: round.feverActive });
          break;
        }

        if (it.type === 'stone') {
          ball.x += col.nx * col.pen;
          ball.y += col.ny * col.pen;
          const dot = ball.vx * col.nx + ball.vy * col.ny;
          if (dot < 0) {
            ball.vx -= 2 * dot * col.nx;
            ball.vy -= 2 * dot * col.ny;
          }
          it.flash = 0.7;
          emit('stone', { x: col.hx, y: col.hy });
          break;
        }

        // Target monolit atau Guci Ledak
        const dmg = ball.gold ? 2 : 1;
        const destroyed = damageItem(it, dmg, ball.gold, false, 0);

        // Bola Emas menembus monolit rapuh yang langsung hancur
        if (ball.gold && destroyed && ball.pierceLeft > 0) {
          ball.pierceLeft -= 1;
          break;
        }

        ball.x += col.nx * col.pen;
        ball.y += col.ny * col.pen;
        const dot = ball.vx * col.nx + ball.vy * col.ny;
        if (dot < 0) {
          ball.vx -= 2 * dot * col.nx;
          ball.vy -= 2 * dot * col.ny;
        }
        break;
      }

      // Normalisasi kecepatan lembut & anti-pantul mendatar
      const curSpd = Math.hypot(ball.vx, ball.vy) || BALL_SPEED;
      const targetSpd = curSpd > BALL_SPEED ? curSpd - (curSpd - BALL_SPEED) * 0.12 : BALL_SPEED;
      let vx = (ball.vx / curSpd) * targetSpd;
      let vy = (ball.vy / curSpd) * targetSpd;
      if (Math.abs(vy) < targetSpd * 0.085) {
        vy = (vy >= 0 ? 1 : -1) * targetSpd * 0.1;
        const n = Math.hypot(vx, vy) || 1;
        vx = (vx / n) * targetSpd;
        vy = (vy / n) * targetSpd;
      }
      ball.vx = vx;
      ball.vy = vy;

      return true;
    }

    function update(dt) {
      if (round.done) return;

      if (round.recoil > 0) round.recoil = Math.max(0, round.recoil - dt * 6);
      for (let i = 0; i < round.items.length; i++) {
        const it = round.items[i];
        if (it.flash > 0) it.flash = Math.max(0, it.flash - dt * 5.5);
        if (it.pulse > 0) it.pulse = Math.max(0, it.pulse - dt * 4);
      }

      if (round.phase === 'descend') {
        round.descendTimer -= dt;
        const doneDescend = round.descendTimer <= 0;
        const t = doneDescend ? 1 : 1 - round.descendTimer / 0.22;
        for (let i = 0; i < round.items.length; i++) {
          const it = round.items[i];
          if (!it.alive) continue;
          if (it.type === 'stone' || it.type === 'bumper') continue;
          const startY = it.targetY - DESCENT_STEP;
          it.y = doneDescend ? it.targetY : startY + DESCENT_STEP * t;
          syncItemCenter(it);
        }
        if (doneDescend) {
          // Hapus pickup/special yang melewati garis bahaya; target monolit yang melewati garis bahaya -> kalah!
          for (let i = 0; i < round.items.length; i++) {
            const it = round.items[i];
            if (!it.alive) continue;
            if (it.y + it.h > DANGER_Y) {
              if (isTargetType(it.type)) {
                finishRound(false, 'Monolit menyentuh garis bahaya kuil!');
                return;
              }
              it.alive = false;
            }
          }
          round.phase = 'aim';
        }
        return;
      }

      if (round.phase !== 'shoot') return;

      const mult = round.recalling ? 1 : round.speedMult;
      const subSteps = mult * 2;
      const subDt = (dt * mult) / subSteps;

      for (let s = 0; s < subSteps; s++) {
        round.shotElapsed += subDt;
        if (round.pendingLaunch > 0) {
          round.launchTimer -= subDt;
          if (round.launchTimer <= 0) {
            const isGold = round.launchGoldFirst;
            round.launchGoldFirst = false;
            spawnBall(round.launcherX, LAUNCH_Y, round.launchAngle, { gold: isGold });
            round.pendingLaunch -= 1;
            round.launchTimer = LAUNCH_INTERVAL;
            round.recoil = 1;
          }
        }

        for (let i = round.balls.length - 1; i >= 0; i--) {
          const bObj = round.balls[i];
          const keep = stepBall(bObj, subDt);
          if (!keep) {
            round.balls.splice(i, 1);
          }
        }

        // Menang langsung jika semua target monolit sudah runtuh
        if (targetsRemaining() === 0) {
          finishRound(true, 'Semua monolit runtuh!');
          return;
        }
      }

      // Simpan jejak visual bola (1 titik per frame agar halus & ringan)
      for (let i = 0; i < round.balls.length; i++) {
        const bObj = round.balls[i];
        bObj.trail.push({ x: bObj.x, y: bObj.y });
        if (bObj.trail.length > 7) bObj.trail.shift();
      }

      if (round.pendingLaunch <= 0 && round.balls.length === 0) {
        endVolley();
      }
    }

    round.setAim = setAim;
    round.fire = fire;
    round.toggleSpeed = toggleSpeed;
    round.recall = recall;
    round.update = update;
    round.targetsRemaining = targetsRemaining;
    round.traceAim = () => traceAim(round.launcherX, LAUNCH_Y, round.aimAngle, round.items, round.relicReady ? GOLD_R : BALL_R);

    return round;
  }

  /* ---------- Antarmuka ---------- */
  if (typeof window === 'undefined' || !window.Supis || !window.Supis.mount) return;

  const Supis = window.Supis;
  const { sound, skins } = Supis;

  if (sound && sound.define) {
    sound.define({
      'pantul-fire':   [['triangle', 540, 260, 0.08, 0.24, 0], ['noise', 2200, 900, 0.04, 0.12, 0]],
      'pantul-hit':    [['triangle', 440, 460, 0.085, 0.22, 0], ['sine', 880, 900, 0.06, 0.1, 0]],
      'pantul-break':  [['noise', 1900, 420, 0.14, 0.34, 0], ['triangle', 587, 392, 0.11, 0.22, 0.01]],
      'pantul-urn':    [['noise', 1400, 140, 0.32, 0.5, 0], ['triangle', 220, 68, 0.28, 0.36, 0], ['sine', 440, 220, 0.18, 0.18, 0.05]],
      'pantul-laser':  [['sine', 1480, 680, 0.14, 0.2, 0], ['triangle', 988, 1760, 0.12, 0.16, 0.02]],
      'pantul-plus':   [['triangle', 659, 659, 0.07, 0.22, 0], ['sine', 988, 1319, 0.16, 0.22, 0.06]],
      'pantul-bumper': [['sine', 784, 1175, 0.11, 0.24, 0], ['triangle', 1568, 1319, 0.09, 0.14, 0.03]],
      'pantul-gold':   [['triangle', 587, 587, 0.08, 0.24, 0], ['triangle', 880, 880, 0.09, 0.24, 0.07], ['sine', 1175, 1760, 0.24, 0.24, 0.15]],
      'pantul-prism':  [['sine', 1047, 1568, 0.12, 0.18, 0], ['triangle', 1319, 1976, 0.12, 0.14, 0.04]],
      'pantul-fever':  [['triangle', 587, 880, 0.09, 0.26, 0], ['sine', 880, 1319, 0.11, 0.24, 0.06], ['sine', 1319, 1760, 0.24, 0.24, 0.13]],
    });
  }

  // Tangga nada pentatonik untuk kombo musikal
  const PENTATONIC = [1.0, 1.122, 1.26, 1.498, 1.682, 2.0, 2.245, 2.52];

  // Tombol interaktif di pojok kanan bawah kanvas saat bola terbang
  const BTN_SPEED  = { x: 376, y: 632, w: 86, h: 36 };
  const BTN_RECALL = { x: 280, y: 632, w: 88, h: 36 };

  let round = null;
  let particles = [];
  let floaters = [];
  let beams = [];
  let rings = [];
  let shake = 0;
  let dragging = false;
  let dragPointerId = null;
  let lastHitSoundAt = 0;

  function currentSkin() {
    return skins.data('laga-pantul');
  }

  function addFloater(x, y, text, color, size) {
    floaters.push({ x, y, text, color: color || '#133c55', size: size || 15, life: 0.72, maxLife: 0.72 });
  }

  function spawnDust(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (speed || 130) * (0.35 + Math.random() * 0.85);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.2 + Math.random() * 3.2,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        color,
        shape: 'circle',
      });
    }
  }

  function handleRoundEvent(name, data) {
    const sk = currentSkin();
    const now = performance.now();

    if (name === 'fire') {
      sound.play(data.gold ? 'pantul-gold' : 'pantul-fire');
      if (data.gold) {
        addFloater(round.launcherX, LAUNCH_Y - 34, 'BOLA EMAS!', '#b86e00', 17);
        rings.push({ x: round.launcherX, y: LAUNCH_Y, r: 10, maxR: 62, color: '#f5b82e', life: 0.38, maxLife: 0.38 });
      }
    } else if (name === 'hit') {
      if (now - lastHitSoundAt > 36) {
        lastHitSoundAt = now;
        const note = PENTATONIC[Math.min(data.combo - 1, 23) % PENTATONIC.length];
        const oct = data.combo > 16 ? 1.15 : 1;
        sound.play('pantul-hit', note * oct);
      }
      sk.spawnHitFx(particles, data.x, data.y, data.gold || data.fever);
      if (data.fever && !Supis.reducedMotion) {
        spawnDust(data.x, data.y, '#ffe26a', 4, 150);
      }
    } else if (name === 'fever') {
      sound.play('pantul-fever', 1 + Math.min(data.tier - 1, 3) * 0.12);
      if (!Supis.reducedMotion) shake = Math.max(shake, 8);
      rings.push({ x: data.x, y: data.y, r: 14, maxR: 135, color: '#ffe26a', life: 0.45, maxLife: 0.45 });
      rings.push({ x: W / 2, y: H * 0.42, r: 18, maxR: 170, color: '#3cf2de', life: 0.48, maxLife: 0.48 });
      spawnDust(data.x, data.y, '#ffe26a', Supis.reducedMotion ? 6 : 20, 220);
      spawnDust(data.x, data.y, '#3cf2de', Supis.reducedMotion ? 4 : 14, 190);
      addFloater(
        W / 2,
        136,
        data.bonusBall ? 'DEMAM PANTUL 2×! +1 BOLA!' : 'DEMAM PANTUL 2× LEDAKAN!',
        '#a85700',
        18
      );
    } else if (name === 'stone') {
      if (now - lastHitSoundAt > 50) {
        lastHitSoundAt = now;
        sound.play('pantul-hit', 0.68);
      }
      spawnDust(data.x, data.y, '#9aaab5', 5, 90);
    } else if (name === 'break') {
      sound.play('pantul-break', data.type === 'boss' ? 0.72 : 1.0);
      shake = Math.max(shake, data.type === 'boss' ? 11 : 4);
      const dustCol = data.type === 'boss' ? '#24c4b4' : data.type === 'armor' ? '#e8b647' : '#d66e3c';
      spawnDust(data.x, data.y, dustCol, data.type === 'boss' ? 28 : 14, data.type === 'boss' ? 230 : 160);
      spawnDust(data.x, data.y, '#f7d67e', data.type === 'boss' ? 16 : 6, 170);
      rings.push({ x: data.x, y: data.y, r: 8, maxR: data.type === 'boss' ? 110 : 46, color: '#f2ba49', life: 0.36, maxLife: 0.36 });
      addFloater(data.x, data.y - 6, '+' + data.pts, data.type === 'boss' ? '#0c6b63' : '#8c410b', data.type === 'boss' ? 20 : 14);
    } else if (name === 'urn') {
      sound.play('pantul-urn');
      shake = Math.max(shake, 9);
      rings.push({ x: data.x, y: data.y, r: 12, maxR: data.radius, color: '#eb652b', life: 0.42, maxLife: 0.42 });
      spawnDust(data.x, data.y, '#ff9c38', 22, 230);
      spawnDust(data.x, data.y, '#c94122', 12, 180);
      addFloater(data.x, data.y - 8, 'DUAR! +' + data.pts, '#b52b14', 16);
    } else if (name === 'laser') {
      sound.play('pantul-laser');
      beams.push({ x: data.x, y: data.y, horiz: data.horiz, vert: data.vert, life: 0.24, maxLife: 0.24 });
    } else if (name === 'plus') {
      sound.play('pantul-plus');
      rings.push({ x: data.x, y: data.y, r: 8, maxR: 38, color: '#1fb6a6', life: 0.32, maxLife: 0.32 });
      addFloater(data.x, data.y - 6, '+1 BOLA!', '#0c6b63', 15);
    } else if (name === 'prism') {
      sound.play('pantul-prism');
      rings.push({ x: data.x, y: data.y, r: 6, maxR: 34, color: '#5df5e4', life: 0.28, maxLife: 0.28 });
    } else if (name === 'bumper') {
      sound.play('pantul-bumper', 0.95 + Math.min(data.combo, 12) * 0.04);
      rings.push({ x: data.x, y: data.y, r: 16, maxR: 40, color: '#f5be41', life: 0.24, maxLife: 0.24 });
      addFloater(data.x, data.y - 12, '+' + data.pts, '#8c5308', 13);
    } else if (name === 'relic') {
      sound.play('pantul-gold');
      addFloater(W / 2, 110, 'RELIK EMAS PENUH!', '#a85f00', 18);
    } else if (name === 'end') {
      syncHud();
      const won = data.result === 'win';
      shell.finish({
        result: data.result,
        stars: data.stars,
        score: data.score,
        title: won ? 'Ruang Runtuh!' : 'Kuil Bertahan',
        message: won
          ? round.levelDef.name + ' tuntas! Skor ' + Supis.formatNumber(data.score) + ' · Sisa ' + data.turnsLeft + ' giliran.'
          : data.reason + ' Skor ' + Supis.formatNumber(data.score) + '.',
      });
    }
  }

  const shell = Supis.mount({
    id: 'laga-pantul',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'turns', label: 'Giliran', value: 11 },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Laga Pantul',
      text: 'Bidik sudut pantulan, nyalakan Demam Pantul 2×, dan runtuhkan 50 ruang kuil kuno!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Ekstrem' },
        ],
      },
    ],
    campaign,
    onStart({ level, options }) {
      startLevel(level, options.diff);
    },
    onReady() {
      previewLevel(shell.level, shell.options.diff);
    },
    onPause() {
      dragging = false;
      dragPointerId = null;
    },
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Laga Pantul');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  function syncHud() {
    if (!round) return;
    shell.setHud('level', round.level + '/' + campaign.length);
    shell.setHud('score', round.score);
    shell.setHud('turns', round.turnsLeft);
  }

  function resetFx() {
    particles = [];
    floaters = [];
    beams = [];
    rings = [];
    shake = 0;
    dragging = false;
    dragPointerId = null;
  }

  function startLevel(levelNum, diffId) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    round = createRound(def, diffId || 'normal', handleRoundEvent);
    syncHud();
  }

  function previewLevel(levelNum, diffId) {
    const def = campaign[clamp(levelNum, 1, campaign.length) - 1];
    resetFx();
    round = createRound(def, diffId || 'normal');
    syncHud();
  }

  /* ---------- Kontrol Mouse, Sentuh, dan Keyboard ---------- */
  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function updateAimFromPointer(pt) {
    if (!round) return;
    let dx = pt.x - round.launcherX;
    let dy = pt.y - LAUNCH_Y;
    // Bila pemain menarik ke bawah pelontar (gaya ketapel), balik arah bidikan secara alami!
    if (dy > 14) {
      dx = -dx;
      dy = -dy;
    }
    if (Math.hypot(dx, dy) < 6) return;
    round.setAim(Math.atan2(dy, dx));
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || !round) return;
    event.preventDefault();
    const pt = view.toLogical(event);

    if (round.phase === 'shoot') {
      if (hitRect(pt, BTN_SPEED)) {
        round.toggleSpeed();
        sound.play('click');
        return;
      }
      if (hitRect(pt, BTN_RECALL)) {
        if (round.recall()) sound.play('click');
        return;
      }
      return;
    }

    if (round.phase !== 'aim') return;
    dragging = true;
    dragPointerId = event.pointerId;
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(event.pointerId); } catch (e) { /* abaikan */ }
    }
    updateAimFromPointer(pt);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || event.pointerId !== dragPointerId || shell.state !== 'playing' || !round) return;
    if (round.phase !== 'aim') return;
    updateAimFromPointer(view.toLogical(event));
  });

  function endDrag(event, commit) {
    if (!dragging || event.pointerId !== dragPointerId) return;
    dragging = false;
    dragPointerId = null;
    if (commit && shell.state === 'playing' && round && round.phase === 'aim') {
      updateAimFromPointer(view.toLogical(event));
      round.fire();
      syncHud();
    }
  }

  canvas.addEventListener('pointerup', (e) => endDrag(e, true));
  canvas.addEventListener('pointercancel', (e) => endDrag(e, false));

  shell.onKey((code, info) => {
    if (!round) return false;
    if (code === 'Space' || code === 'Enter') {
      if (info && info.repeat) return true;
      if (round.phase === 'aim') {
        round.fire();
        syncHud();
      } else if (round.phase === 'shoot') {
        round.toggleSpeed();
        sound.play('click');
      }
      return true;
    }
    if ((code === 'ArrowDown' || code === 'KeyR') && round.phase === 'shoot') {
      if (round.recall()) sound.play('click');
      return true;
    }
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') {
      return true;
    }
    return false;
  });

  /* ---------- Renderer Kuil Gurun Kuno ---------- */
  function roundRect(x, y, w, h, rad) {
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

  function hpPalette(hp, isArmor, isBoss) {
    if (isBoss) return { top: '#22b8a8', mid: '#147a78', dark: '#0b444c', text: '#fff8db', rim: '#f2c75c' };
    if (isArmor) return { top: '#2b5d82', mid: '#173e5c', dark: '#0c2336', text: '#ffefc2', rim: '#e0ab43' };
    if (hp >= 18) return { top: '#b8422a', mid: '#8e2817', dark: '#541309', text: '#fff4df', rim: '#f2c15a' };
    if (hp >= 11) return { top: '#d96834', mid: '#b5451d', dark: '#70240b', text: '#fff7e6', rim: '#f7d58b' };
    if (hp >= 6)  return { top: '#22a699', mid: '#157c76', dark: '#0a4a4a', text: '#f6fffd', rim: '#99ede3' };
    return { top: '#e3a544', mid: '#c47f20', dark: '#7d4a08', text: '#2e1600', rim: '#ffebad' };
  }

  function drawTempleBackground(time) {
    // Batu pasir terang bergradasi hangat
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#f7e9cc');
    bg.addColorStop(0.55, '#edd2a1');
    bg.addColorStop(1, '#e1be85');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Sinar matahari kuil diagonal lembut
    ctx.save();
    ctx.fillStyle = 'rgba(255, 250, 232, 0.24)';
    ctx.beginPath();
    ctx.moveTo(60, TOP);
    ctx.lineTo(220, TOP);
    ctx.lineTo(360, FLOOR_Y);
    ctx.lineTo(180, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Pola bata batu pasir samar di dalam arena
    ctx.strokeStyle = 'rgba(138, 96, 44, 0.11)';
    ctx.lineWidth = 1;
    for (let row = 0; row < 10; row++) {
      const y = GRID_Y + row * CELL_H;
      ctx.beginPath();
      ctx.moveTo(LEFT, y);
      ctx.lineTo(RIGHT, y);
      ctx.stroke();
      const offset = (row % 2) * 30;
      for (let x = LEFT + offset; x < RIGHT; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + CELL_H);
        ctx.stroke();
      }
    }

    // Ukiran dinding lapis lazuli & pilar kuningan kiri-kanan
    ctx.fillStyle = '#133c55';
    ctx.fillRect(0, 0, LEFT, H);
    ctx.fillRect(RIGHT, 0, W - RIGHT, H);
    ctx.fillRect(0, 0, W, TOP);

    // Garis kuningan bingkai pilar (berpijar pirus-emas saat Demam Pantul)
    const feverGlow = round && round.feverActive && round.phase === 'shoot';
    ctx.fillStyle = feverGlow ? '#ffe26a' : '#c99333';
    ctx.fillRect(LEFT - 4, TOP - 4, 4, FLOOR_Y - TOP + 20);
    ctx.fillRect(RIGHT, TOP - 4, 4, FLOOR_Y - TOP + 20);
    ctx.fillRect(LEFT - 4, TOP - 4, RIGHT - LEFT + 8, 4);

    // Ornamen ketupat lapis-emas sepanjang pilar
    ctx.fillStyle = 'rgba(242, 201, 107, 0.45)';
    for (let y = TOP + 22; y < FLOOR_Y; y += 44) {
      for (const px of [9, RIGHT + 13]) {
        ctx.beginPath();
        ctx.moveTo(px, y - 6);
        ctx.lineTo(px + 5, y);
        ctx.lineTo(px, y + 6);
        ctx.lineTo(px - 5, y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Garis bahaya ukiran terakota di y = DANGER_Y
    ctx.save();
    const warn = round && round.items.some((it) => it.alive && isTargetType(it.type) && it.y + it.h > DANGER_Y - CELL_H * 1.2);
    ctx.strokeStyle = warn
      ? 'rgba(201, 52, 32, ' + (0.55 + 0.35 * Math.sin(time * 8)) + ')'
      : 'rgba(176, 68, 34, 0.32)';
    ctx.lineWidth = warn ? 2.5 : 1.8;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(LEFT + 4, DANGER_Y);
    ctx.lineTo(RIGHT - 4, DANGER_Y);
    ctx.stroke();
    ctx.restore();

    // Lantai altar & panel bawah
    ctx.fillStyle = '#133c55';
    ctx.fillRect(0, FLOOR_Y + 14, W, H - FLOOR_Y - 14);
    ctx.fillStyle = '#c99333';
    ctx.fillRect(LEFT - 4, FLOOR_Y + 12, RIGHT - LEFT + 8, 3);
    ctx.fillStyle = 'rgba(19, 60, 85, 0.14)';
    ctx.fillRect(LEFT, FLOOR_Y + 2, RIGHT - LEFT, 10);
  }

  function drawTopBar(time) {
    if (!round) return;
    // Judul ruang singkat di kiri atas & jumlah bola
    ctx.fillStyle = '#ffebc0';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Bola ×' + round.ballCount, 24, 28);

    // Meteran Relik Emas di tengah
    const mx = 120;
    const my = 15;
    const mw = 216;
    const mh = 24;
    roundRect(mx, my, mw, mh, 12);
    ctx.fillStyle = '#0a2232';
    ctx.fill();
    ctx.strokeStyle = round.relicReady ? '#ffe27a' : '#c99333';
    ctx.lineWidth = round.relicReady ? 2.2 : 1.5;
    ctx.stroke();

    const pct = round.relicReady ? 1 : clamp(round.relicCharge / RELIC_MAX, 0, 1);
    if (pct > 0) {
      ctx.save();
      roundRect(mx + 2, my + 2, Math.max(10, (mw - 4) * pct), mh - 4, 10);
      const rg = ctx.createLinearGradient(mx, my, mx + mw, my);
      if (round.relicReady) {
        const glow = 0.5 + 0.5 * Math.sin(time * 8);
        rg.addColorStop(0, '#ffd452');
        rg.addColorStop(0.5, glow > 0.5 ? '#fff6bd' : '#ffdf78');
        rg.addColorStop(1, '#e69419');
      } else {
        rg.addColorStop(0, '#d98a22');
        rg.addColorStop(1, '#f7cc5c');
      }
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = pct > 0.52 ? '#291400' : '#ffebc0';
    ctx.font = '700 11px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      round.relicReady ? '★ BOLA EMAS SIAP! ★' : 'RELIK EMAS ' + round.relicCharge + '/' + RELIC_MAX,
      mx + mw / 2,
      my + mh / 2 + 0.5
    );

    // Target Emas atau Kombo / Demam Pantul di kanan atas
    ctx.textAlign = 'right';
    if (round.feverActive && round.phase === 'shoot') {
      ctx.fillStyle = '#5df5e4';
      ctx.font = '700 13px Bungee, sans-serif';
      ctx.fillText('★ DEMAM 2× (' + round.combo + ')', W - 24, 29);
    } else if (round.combo >= 4 && round.phase === 'shoot') {
      ctx.fillStyle = '#ffd452';
      ctx.font = '700 14px Bungee, sans-serif';
      ctx.fillText(round.combo + '× KOMBO', W - 24, 29);
    } else {
      ctx.fillStyle = '#9be8df';
      ctx.font = '600 11px Lexend, sans-serif';
      ctx.fillText('3★ ' + Supis.formatNumber(round.levelDef.goldTarget), W - 24, 28);
    }
  }

  function drawCracks(x, y, w, h, ratio) {
    if (ratio >= 0.72) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 12, 6, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.25, y + 2);
    ctx.lineTo(x + w * 0.4, y + h * 0.35);
    ctx.lineTo(x + w * 0.3, y + h * 0.58);
    if (ratio < 0.4) {
      ctx.moveTo(x + w * 0.76, y + h - 2);
      ctx.lineTo(x + w * 0.58, y + h * 0.62);
      ctx.lineTo(x + w * 0.72, y + h * 0.34);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawItem(it, time) {
    ctx.save();

    if (it.type === 'plus') {
      const pulse = 1 + 0.1 * Math.sin(time * 5 + it.id);
      ctx.strokeStyle = '#148f84';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(it.cx, it.cy, it.r * pulse, 0, Math.PI * 2);
      ctx.fillStyle = '#e7fffb';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0c5c56';
      ctx.font = '700 13px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+1', it.cx, it.cy + 1);
      ctx.restore();
      return;
    }

    if (it.type === 'prism') {
      const s = it.r + it.pulse * 4;
      ctx.translate(it.cx, it.cy);
      ctx.rotate(time * 1.4 + it.id);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * s;
        const py = Math.sin(a) * s;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const pg = ctx.createRadialGradient(-3, -3, 2, 0, 0, s);
      pg.addColorStop(0, '#e3fffc');
      pg.addColorStop(0.55, '#29d4c6');
      pg.addColorStop(1, '#105c70');
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = '#fff5cf';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (it.type === 'laser_h' || it.type === 'laser_v' || it.type === 'laser_x') {
      const s = it.r + it.pulse * 3;
      ctx.beginPath();
      ctx.arc(it.cx, it.cy, s, 0, Math.PI * 2);
      ctx.fillStyle = it.triggered ? '#fff1b3' : '#164663';
      ctx.fill();
      ctx.strokeStyle = '#f2c14e';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.strokeStyle = it.triggered ? '#b86100' : '#7ef5e4';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      if (it.type === 'laser_h' || it.type === 'laser_x') {
        ctx.beginPath();
        ctx.moveTo(it.cx - 8, it.cy);
        ctx.lineTo(it.cx + 8, it.cy);
        ctx.stroke();
      }
      if (it.type === 'laser_v' || it.type === 'laser_x') {
        ctx.beginPath();
        ctx.moveTo(it.cx, it.cy - 8);
        ctx.lineTo(it.cx, it.cy + 8);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (it.type === 'bumper') {
      const rad = it.r + it.pulse * 4;
      const g = ctx.createRadialGradient(it.cx - 5, it.cy - 6, 3, it.cx, it.cy, rad);
      g.addColorStop(0, '#fff2ba');
      g.addColorStop(0.55, '#dfa030');
      g.addColorStop(1, '#7a440a');
      ctx.beginPath();
      ctx.arc(it.cx, it.cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#133c55';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(it.cx, it.cy, rad * 0.56, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff5d1';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (it.type === 'stone') {
      roundRect(it.x, it.y, it.w, it.h, 7);
      const sg = ctx.createLinearGradient(it.x, it.y, it.x, it.y + it.h);
      sg.addColorStop(0, '#6a7882');
      sg.addColorStop(1, '#394650');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = '#132633';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Simbol ukiran tak pecah
      ctx.strokeStyle = 'rgba(230, 212, 165, 0.6)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(it.cx, it.cy - 9);
      ctx.lineTo(it.cx + 9, it.cy);
      ctx.lineTo(it.cx, it.cy + 9);
      ctx.lineTo(it.cx - 9, it.cy);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (it.type === 'urn') {
      // Guci terakota ledak
      const cx = it.cx, cy = it.cy;
      ctx.fillStyle = '#c84b26';
      ctx.strokeStyle = '#4a1708';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 19, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Leher guci
      roundRect(cx - 10, cy - 18, 20, 8, 3);
      ctx.fillStyle = '#e67c35';
      ctx.fill();
      ctx.stroke();
      // Pita api emas
      ctx.strokeStyle = '#ffd559';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 2);
      ctx.lineTo(cx + 16, cy + 2);
      ctx.stroke();
      // Angka HP guci
      ctx.fillStyle = '#fff9e6';
      ctx.font = '700 14px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(it.hp), cx, cy + 5);
      ctx.restore();
      return;
    }

    // Monolit segitiga siku-siku
    if (isTriangleType(it.type)) {
      const pal = hpPalette(it.hp, false, false);
      const v = triVertices(it);
      ctx.beginPath();
      ctx.moveTo(v[0][0], v[0][1]);
      ctx.lineTo(v[1][0], v[1][1]);
      ctx.lineTo(v[2][0], v[2][1]);
      ctx.closePath();
      const g = ctx.createLinearGradient(it.x, it.y, it.x, it.y + it.h);
      g.addColorStop(0, it.flash > 0.2 ? '#fff4d4' : pal.top);
      g.addColorStop(1, pal.mid);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = pal.dark;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      const tx = (v[0][0] + v[1][0] + v[2][0]) / 3;
      const ty = (v[0][1] + v[1][1] + v[2][1]) / 3;
      ctx.fillStyle = it.flash > 0.2 ? '#291400' : pal.text;
      ctx.font = '700 14px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(it.hp), tx, ty + 1);
      ctx.restore();
      return;
    }

    // Kotak, Monolit Berzirah, atau Bos Totem 2x2
    const isBoss = it.type === 'boss';
    const isArmor = it.type === 'armor';
    const pal = hpPalette(it.hp, isArmor, isBoss);

    // Bayangan monolit
    roundRect(it.x + 2, it.y + 3, it.w, it.h, isBoss ? 12 : 7);
    ctx.fillStyle = 'rgba(40, 24, 8, 0.22)';
    ctx.fill();

    roundRect(it.x, it.y, it.w, it.h, isBoss ? 12 : 7);
    const g = ctx.createLinearGradient(it.x, it.y, it.x, it.y + it.h);
    g.addColorStop(0, it.flash > 0.25 ? '#fff7dc' : pal.top);
    g.addColorStop(1, pal.mid);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = isArmor && it.shield > 0 ? '#f2c14e' : pal.dark;
    ctx.lineWidth = isBoss ? 3.2 : isArmor && it.shield > 0 ? 3 : 2;
    ctx.stroke();

    // Bingkai dalam ukiran
    roundRect(it.x + 4, it.y + 4, it.w - 8, it.h - 8, isBoss ? 8 : 4);
    ctx.strokeStyle = 'rgba(255, 244, 212, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawCracks(it.x, it.y, it.w, it.h, it.hp / (it.maxHp || 1));

    if (isBoss) {
      // Mahkota emas & mata pirus Bos Totem
      ctx.fillStyle = '#f5c542';
      ctx.beginPath();
      ctx.moveTo(it.cx - 24, it.y + 16);
      ctx.lineTo(it.cx - 16, it.y + 6);
      ctx.lineTo(it.cx - 6, it.y + 13);
      ctx.lineTo(it.cx, it.y + 4);
      ctx.lineTo(it.cx + 6, it.y + 13);
      ctx.lineTo(it.cx + 16, it.y + 6);
      ctx.lineTo(it.cx + 24, it.y + 16);
      ctx.closePath();
      ctx.fill();

      // Mata menyala
      const eyeY = it.y + 34;
      for (const s of [-1, 1]) {
        ctx.fillStyle = it.flash > 0.2 ? '#ff6b4a' : '#b8fff5';
        ctx.beginPath();
        ctx.ellipse(it.cx + s * 22, eyeY, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#092e36';
        ctx.beginPath();
        ctx.arc(it.cx + s * 22, eyeY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Angka HP besar + bar HP
      ctx.fillStyle = '#fff9e6';
      ctx.font = '700 22px Bungee, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(it.hp), it.cx, it.cy + 11);

      const bw = it.w - 22;
      const bx = it.x + 11;
      const by = it.y + it.h - 17;
      roundRect(bx, by, bw, 7, 3.5);
      ctx.fillStyle = 'rgba(8, 28, 34, 0.55)';
      ctx.fill();
      roundRect(bx, by, Math.max(4, bw * clamp(it.hp / (it.maxHp || 1), 0, 1)), 7, 3.5);
      ctx.fillStyle = '#ffd452';
      ctx.fill();
    } else {
      ctx.fillStyle = it.flash > 0.25 ? '#261200' : pal.text;
      ctx.font = '700 17px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(it.hp), it.cx, it.cy + (isArmor && it.shield > 0 ? 6 : 1));

      if (isArmor && it.shield > 0) {
        // Lencana perisai kuningan di bagian atas blok
        roundRect(it.x + 7, it.y + 4, it.w - 14, 14, 4);
        ctx.fillStyle = '#f2c14e';
        ctx.fill();
        ctx.fillStyle = '#291400';
        ctx.font = '700 10px Lexend, sans-serif';
        ctx.fillText('ZIRAH ' + it.shield, it.cx, it.y + 11.5);
      }
    }

    ctx.restore();
  }

  function drawAimGuide(time) {
    if (!round || round.phase !== 'aim') return;
    const pts = round.traceAim();
    if (pts.length < 2) return;

    ctx.save();
    // Garis ramalan putus-putus (segmen 1 solid jelas, segmen pantulan sedikit lebih halus)
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const bPt = pts[i + 1];
      const dist = Math.hypot(bPt.x - a.x, bPt.y - a.y);
      const spacing = 14;
      const count = Math.floor(dist / spacing);
      const offset = ((time * 42) % spacing);
      for (let k = 0; k <= count; k++) {
        const d = k * spacing + offset;
        if (d > dist) break;
        const t = d / (dist || 1);
        const px = a.x + (bPt.x - a.x) * t;
        const py = a.y + (bPt.y - a.y) * t;
        const alpha = i === 0 ? 0.88 : 0.62 * (1 - t * 0.65);
        ctx.fillStyle = round.relicReady
          ? 'rgba(209, 132, 10, ' + alpha + ')'
          : 'rgba(19, 60, 85, ' + alpha + ')';
        ctx.beginPath();
        ctx.arc(px, py, i === 0 ? 3.2 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (bPt.bounce) {
        ctx.strokeStyle = round.relicReady ? '#e69a17' : '#1fa69a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bPt.x, bPt.y, 7.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBottomBar() {
    if (!round) return;
    ctx.save();
    if (round.phase === 'shoot') {
      // Kiri: jumlah bola masih meluncur
      ctx.fillStyle = '#ffebc0';
      ctx.font = '600 12px Lexend, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Bola aktif: ' + (round.balls.length + round.pendingLaunch), 24, 650);

      // Tombol Tarik Bola
      roundRect(BTN_RECALL.x, BTN_RECALL.y, BTN_RECALL.w, BTN_RECALL.h, 9);
      ctx.fillStyle = round.recalling ? '#8c3b20' : '#1e5473';
      ctx.fill();
      ctx.strokeStyle = '#f2c96b';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fff5db';
      ctx.font = '700 12px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('<< Tarik', BTN_RECALL.x + BTN_RECALL.w / 2, BTN_RECALL.y + BTN_RECALL.h / 2 + 0.5);

      // Tombol Percepat >> 3x
      roundRect(BTN_SPEED.x, BTN_SPEED.y, BTN_SPEED.w, BTN_SPEED.h, 9);
      ctx.fillStyle = round.speedMult > 1 ? '#f2b838' : '#1e5473';
      ctx.fill();
      ctx.strokeStyle = round.speedMult > 1 ? '#fff4c4' : '#f2c96b';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = round.speedMult > 1 ? '#291400' : '#fff5db';
      ctx.font = '700 13px Lexend, sans-serif';
      ctx.fillText(round.speedMult > 1 ? '>> 3× ON' : '>> 3×', BTN_SPEED.x + BTN_SPEED.w / 2, BTN_SPEED.y + BTN_SPEED.h / 2 + 0.5);
    } else {
      ctx.fillStyle = '#ffebc0';
      ctx.font = '600 12px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        round.levelDef.name + '  ·  Seret & lepas untuk tembak (Spasi/←→)',
        W / 2,
        650
      );
    }
    ctx.restore();
  }

  function render(time) {
    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    drawTempleBackground(time);

    if (round) {
      // Gambar benda kuil
      for (let i = 0; i < round.items.length; i++) {
        if (round.items[i].alive) drawItem(round.items[i], time);
      }

      // Sinar laser aktif
      for (let i = 0; i < beams.length; i++) {
        const bm = beams[i];
        const a = bm.life / bm.maxLife;
        ctx.save();
        ctx.strokeStyle = 'rgba(116, 252, 238, ' + (0.85 * a) + ')';
        ctx.lineWidth = 12 * a;
        if (bm.horiz) {
          ctx.beginPath();
          ctx.moveTo(LEFT, bm.y);
          ctx.lineTo(RIGHT, bm.y);
          ctx.stroke();
        }
        if (bm.vert) {
          ctx.beginPath();
          ctx.moveTo(bm.x, TOP);
          ctx.lineTo(bm.x, FLOOR_Y);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255, 250, 210, ' + a + ')';
        ctx.lineWidth = 4 * a;
        if (bm.horiz) {
          ctx.beginPath();
          ctx.moveTo(LEFT, bm.y);
          ctx.lineTo(RIGHT, bm.y);
          ctx.stroke();
        }
        if (bm.vert) {
          ctx.beginPath();
          ctx.moveTo(bm.x, TOP);
          ctx.lineTo(bm.x, FLOOR_Y);
          ctx.stroke();
        }
        ctx.restore();
      }

      drawAimGuide(time);

      // Titik mendarat bola pertama berikutnya
      if (round.phase === 'shoot' && round.nextLauncherX !== null) {
        ctx.save();
        ctx.strokeStyle = '#133c55';
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(round.nextLauncherX, LAUNCH_Y, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Pelontar
      const sk = currentSkin();
      sk.drawLauncher(ctx, round.launcherX, LAUNCH_Y, round.aimAngle, time, round.recoil, round.relicReady);

      // Bola terbang & jejak
      for (let i = 0; i < round.balls.length; i++) {
        const bObj = round.balls[i];
        for (let t = 0; t < bObj.trail.length; t++) {
          const tp = bObj.trail[t];
          const frac = (t + 1) / (bObj.trail.length + 1);
          ctx.fillStyle = bObj.gold ? 'rgba(245, 180, 42, ' + (frac * 0.45) + ')' : sk.trail;
          ctx.beginPath();
          ctx.arc(tp.x, tp.y, bObj.r * frac * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        sk.drawBall(ctx, bObj.x, bObj.y, bObj.r, time, { gold: bObj.gold, ghost: bObj.ghost });
      }

      // Cincin gelombang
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

      // Partikel debu emas & efek skin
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
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Teks skor / aksi melayang
      for (let i = 0; i < floaters.length; i++) {
        const fl = floaters[i];
        const a = clamp(fl.life / fl.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '700 ' + fl.size + 'px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255, 248, 228, 0.9)';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      drawTopBar(time);
      drawBottomBar();
    }

    ctx.restore();
  }

  function update(dt) {
    if (!round) return;

    // Putar bidikan dengan keyboard
    if (round.phase === 'aim') {
      const fine = shell.keys.has('ShiftLeft') || shell.keys.has('ShiftRight');
      const rate = (fine ? 0.45 : 1.55) * dt;
      if (shell.keys.has('ArrowLeft') || shell.keys.has('KeyA')) round.setAim(round.aimAngle - rate);
      if (shell.keys.has('ArrowRight') || shell.keys.has('KeyD')) round.setAim(round.aimAngle + rate);
    }

    round.update(dt);
    syncHud();

    if (shake > 0) shake = Math.max(0, shake - dt * 28);

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 180 * dt;
      }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const fl = floaters[i];
      fl.life -= dt;
      fl.y -= 34 * dt;
      if (fl.life <= 0) floaters.splice(i, 1);
    }
    for (let i = beams.length - 1; i >= 0; i--) {
      beams[i].life -= dt;
      if (beams[i].life <= 0) beams.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
  }

  shell.loop(update, render);
  /* ---------- AI ---------- */

  /** Ronde bayangan: benda yang masih hidup disalin, lalu beberapa bola saja yang ditembakkan supaya ringan. */
  function rehearse(angle, balls) {
    const ghost = createRound({ ...round.levelDef, items: [] }, round.diffId);
    ghost.items = round.items.filter((it) => it.alive).map((it) => ({ ...it, hitBalls: new Set() }));
    Object.assign(ghost, {
      launcherX: round.launcherX, turnsLeft: round.turnsLeft, relicReady: round.relicReady, relicCharge: round.relicCharge,
      ballCount: Math.min(balls, round.ballCount),
    });
    ghost.fire(angle);
    return ghost;
  }

  // Mencoba banyak sudut di ronde bayangan sambil berpikir, lalu memutar pelontar ke yang paling banyak meruntuhkan.
  let brain = {};
  if (Supis.bot) shell.bot((dt, ai) => {
    const slack = 1 - ai.skill;
    if (brain.round !== round || brain.turn !== round.turnsLeft) {
      brain = { round, turn: round.turnsLeft, wait: 0.7 + slack ** 2 * (6 + ai.rand() * 4), tries: Math.round(1 + 110 * ai.skill ** 3.5), best: { value: -1 }, ghost: null, goal: null, fast: false };
    }
    if (round.phase === 'shoot' && !brain.fast && round.pendingLaunch === 0 && ai.level !== 'easy') {
      brain.fast = true;
      round.toggleSpeed();
    }
    if (round.phase !== 'aim') return;
    brain.wait -= dt;
    if (brain.wait > 0) {
      const until = performance.now() + 3; // jangan sampai menahan layar pemain
      for (let n = 0; n < 40 + 160 * ai.skill && performance.now() < until; n++) {
        const { ghost } = brain;
        if (!ghost) {
          if (brain.tries-- <= 0) break;
          brain.angle = brain.best.value > 0 && ai.rand() < 0.35 ? brain.best.angle + (ai.rand() - 0.5) * 0.08 : MIN_ANGLE + (MAX_ANGLE - MIN_ANGLE) * ai.rand();
          brain.ghost = rehearse(clamp(brain.angle, MIN_ANGLE, MAX_ANGLE), 2 + Math.round(ai.skill * 3));
          break;
        }
        ghost.update(1 / 60);
        if (ghost.phase === 'shoot' && ghost.shotElapsed < 7) continue;
        const left = ghost.done && ghost.result === 'win' ? -20 : ghost.targetsRemaining();
        const value = 5000 + ghost.score - left * 160;
        if (value > brain.best.value) brain.best = { value, angle: brain.angle };
        brain.ghost = null;
      }
      return;
    }
    if (brain.goal === null) brain.goal = clamp((brain.best.angle || -1.2) + (ai.rand() + ai.rand() - 1) * slack ** 2 * 0.7, MIN_ANGLE, MAX_ANGLE);
    const turn = brain.goal - round.aimAngle;
    const most = (0.8 + 1.8 * ai.skill) * dt;
    round.setAim(round.aimAngle + clamp(turn, -most, most));
    if (Math.abs(turn) > most) return;
    round.fire();
    syncHud();
  });

  shell.ready();
})();
