/* Kilat Kartu • Puzzle memori taktis bergaya kolase kertas & stempel retro.
   50 level (5 babak mekanik berevolusi + 5 Ujian Babak), 3 tingkat kesulitan,
   Mode Kilat Demam (Memory Fever), Kartu Liar, skill Intip Kilat, dan 18 ilustrasi vektor kustom tajam. */
(function () {
  'use strict';

  const W = 480;
  const H = 680;
  const TAU = Math.PI * 2;

  const BOARD_RECT = { x: 16, y: 86, w: 448, h: 498 };
  const PEEK_BTN = { x: 24, y: 598, w: 432, h: 64 };

  const DIFFICULTIES = {
    easy:   { id: 'easy',   label: 'Santai', timeMult: 1.30, peekDur: 2.8, bombExtra: 2, scoreMult: 1.00 },
    normal: { id: 'normal', label: 'Normal', timeMult: 1.00, peekDur: 2.0, bombExtra: 0, scoreMult: 1.00 },
    hard:   { id: 'hard',   label: 'Kilat',  timeMult: 0.80, peekDur: 1.2, bombExtra: 0, scoreMult: 1.35 },
  };

  /* 18 simbol ilustrasi vektor kustom */
  const SYMBOLS = [
    { id: 'koi',         label: 'Ikan Koi',        tint: '#fbe5df' },
    { id: 'lampion',     label: 'Lampion',         tint: '#fde6e0' },
    { id: 'bangau',      label: 'Bangau Origami',  tint: '#e4effb' },
    { id: 'teh',         label: 'Cangkir Teh',     tint: '#e5f4e6' },
    { id: 'gunung',      label: 'Gunung Api',      tint: '#e7edf6' },
    { id: 'bulan',       label: 'Bulan Sabit',     tint: '#fdf4da' },
    { id: 'bonsai',      label: 'Pohon Bonsai',    tint: '#e5f3e7' },
    { id: 'gendang',     label: 'Gendang',         tint: '#f8e9dc' },
    { id: 'kompas',      label: 'Kompas',          tint: '#e3f3f4' },
    { id: 'kerang',      label: 'Kerang',          tint: '#fcebe4' },
    { id: 'kipas',       label: 'Kipas Lipat',     tint: '#fbe4e7' },
    { id: 'sakura',      label: 'Bunga Sakura',    tint: '#fde8f0' },
    { id: 'bintanglaut', label: 'Bintang Laut',    tint: '#fdf0df' },
    { id: 'kumbang',     label: 'Kumbang Emas',    tint: '#f9f1d8' },
    { id: 'topeng',      label: 'Topeng',          tint: '#fae6e5' },
    { id: 'awan',        label: 'Awan Gulung',     tint: '#e4f1fb' },
    { id: 'kunci',       label: 'Kunci Kuningan',  tint: '#fcf1d2' },
    { id: 'permata',     label: 'Permata',         tint: '#f0e6fb' },
  ];

  const CHAPTERS = [
    'Bab 1 · Kilat Klasik & Gembok',
    'Bab 2 · Tarian Geser & Bom',
    'Bab 3 · Kartu Liar & Kilat',
    'Bab 4 · Brankas Badai',
    'Bab 5 · Singgasana Maestro',
  ];

  /* 50 level unik dalam 5 babak dengan Boss / Ujian Babak di Lv 10, 20, 30, 40, 50 */
  const LEVELS = [
    // Bab 1 — Kilat Klasik & Gembok (1–10)
    {
      level: 1, chapter: 0, cols: 3, rows: 4, time: 48, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Laci Pertama',
      goal: 'Cocokkan 6 pasang simbol klasik untuk memanaskan ingatanmu.',
    },
    {
      level: 2, chapter: 0, cols: 3, rows: 4, time: 44, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Lipatan Cepat',
      goal: 'Rangkai kombo beruntun pada 6 pasang kartu kertas lipat.',
    },
    {
      level: 3, chapter: 0, cols: 4, rows: 3, time: 42, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Meja Teh Pagi',
      goal: 'Susun ritme cepat pada papan mendatar berisi 6 pasang simbol.',
    },
    {
      level: 4, chapter: 0, cols: 4, rows: 4, time: 58, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Delapan Pusaka',
      goal: 'Taklukkan papan 4×4 perdana dengan 8 pasang kartu pusaka.',
    },
    {
      level: 5, chapter: 0, cols: 4, rows: 4, time: 52, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Irama Demam',
      goal: 'Kejar Mode Demam dan tuntaskan 8 pasang sebelum waktu menipis.',
    },
    {
      level: 6, chapter: 0, cols: 3, rows: 4, time: 52, locks: 2, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Kunci Kuningan',
      goal: 'Temukan pasangan Kunci Kuningan dulu untuk melepas 2 pasang gembok.',
    },
    {
      level: 7, chapter: 0, cols: 4, rows: 4, time: 60, locks: 2, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Rantai Emas',
      goal: 'Lepaskan gembok rantai emas di papan 4×4 sebelum kehabisan detik.',
    },
    {
      level: 8, chapter: 0, cols: 4, rows: 4, time: 60, locks: 3, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Brankas Lampion',
      goal: 'Bebaskan 3 pasang kartu tersegel dengan memburu Kunci Kuningan secepatnya.',
    },
    {
      level: 9, chapter: 0, cols: 4, rows: 4, time: 58, locks: 4, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Segel Kembar',
      goal: 'Separuh papan terkunci rapat — cocokkan kunci untuk membuka seluruh segel.',
    },
    {
      level: 10, chapter: 0, boss: true, cols: 4, rows: 5, time: 74, locks: 4, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Penjaga Gerbang',
      goal: 'Hadapi papan 4×5 perdana dengan 4 pasang kartu bergembok.',
    },

    // Bab 2 — Tarian Geser & Bom (11–20)
    {
      level: 11, chapter: 1, cols: 4, rows: 4, time: 60, locks: 0, swapOnMiss: 2, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Langkah Licin',
      goal: 'Salah 2 kali beruntun membuat 2 kartu tertutup saling bertukar tempat!',
    },
    {
      level: 12, chapter: 1, cols: 4, rows: 4, time: 58, locks: 0, swapOnMiss: 2, swapEvery: 6, bombs: [], wilds: 0,
      name: 'Tarian Kertas',
      goal: 'Kartu ikut bergeser tiap 6 giliran — ikuti jalur luncurnya dengan teliti.',
    },
    {
      level: 13, chapter: 1, cols: 4, rows: 4, time: 62, locks: 2, swapOnMiss: 2, swapEvery: 0, bombs: [], wilds: 0,
      name: 'Bayang Berganti',
      goal: 'Padukan taktik membuka gembok rantai emas sambil menahan kartu geser.',
    },
    {
      level: 14, chapter: 1, cols: 4, rows: 5, time: 76, locks: 0, swapOnMiss: 2, swapEvery: 5, bombs: [], wilds: 0,
      name: 'Angin Pusaran',
      goal: 'Papan 4×5 bergeser tiap 5 giliran — simpan Intip Kilat untuk momen genting!',
    },
    {
      level: 15, chapter: 1, cols: 4, rows: 5, time: 78, locks: 3, swapOnMiss: 2, swapEvery: 5, bombs: [], wilds: 0,
      name: 'Labirin Stempel',
      goal: 'Buka 3 pasang gembok sambil melacak 10 pasang kartu yang lincah bertukar.',
    },
    {
      level: 16, chapter: 1, cols: 4, rows: 4, time: 62, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [6], wilds: 0,
      name: 'Sumbu Membara',
      goal: 'Jinakkan pasangan Kartu Bom sebelum hitungan mundurnya mencapai nol!',
    },
    {
      level: 17, chapter: 1, cols: 4, rows: 5, time: 76, locks: 2, swapOnMiss: 0, swapEvery: 0, bombs: [6], wilds: 0,
      name: 'Detak Ganda',
      goal: 'Jinakkan bom waktu sekaligus lepaskan 2 pasang gembok di papan 4×5.',
    },
    {
      level: 18, chapter: 1, cols: 4, rows: 5, time: 76, locks: 0, swapOnMiss: 2, swapEvery: 6, bombs: [5], wilds: 0,
      name: 'Bara dan Geser',
      goal: 'Bom berdetak lebih cepat sementara kartu tertutup ikut bergeser tiap 6 giliran.',
    },
    {
      level: 19, chapter: 1, cols: 4, rows: 5, time: 82, locks: 2, swapOnMiss: 2, swapEvery: 0, bombs: [6, 8], wilds: 0,
      name: 'Mahkota Kertas',
      goal: 'Dua pasang bom waktu dan rantai emas menguji ketenangan di gerbang akhir.',
    },
    {
      level: 20, chapter: 1, boss: true, cols: 4, rows: 6, time: 98, locks: 3, swapOnMiss: 2, swapEvery: 6, bombs: [6, 9], wilds: 0,
      name: 'Ujian Sang Maestro',
      goal: 'Tantangan puncak 4×6 berisi 12 pasang lengkap: bom, gembok, dan kartu geser!',
    },

    // Bab 3 — Kartu Liar & Kilat (21–30)
    {
      level: 21, chapter: 2, cols: 4, rows: 4, time: 58, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 1,
      name: 'Bintang Liar',
      goal: 'Kenali Kartu Liar emas yang bisa berpasangan dengan kartu mana pun di papan!',
    },
    {
      level: 22, chapter: 2, cols: 4, rows: 5, time: 72, locks: 2, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 1,
      name: 'Kunci dan Kilau',
      goal: 'Manfaatkan Kartu Liar untuk mempercepat buka gembok dan memicu Kilat Demam.',
    },
    {
      level: 23, chapter: 2, cols: 4, rows: 5, time: 72, locks: 0, swapOnMiss: 2, swapEvery: 6, bombs: [], wilds: 1,
      name: 'Kelopak Meluncur',
      goal: 'Lacak kartu geser sambil menjaga kombo panjang dengan bantuan Kartu Liar.',
    },
    {
      level: 24, chapter: 2, cols: 4, rows: 5, time: 74, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [5], wilds: 1,
      name: 'Penjinak Ajaib',
      goal: 'Pasangkan Kartu Liar dengan Kartu Bom untuk langsung menjinakkan sumbu singkat.',
    },
    {
      level: 25, chapter: 2, cols: 4, rows: 5, time: 76, locks: 3, swapOnMiss: 2, swapEvery: 0, bombs: [6], wilds: 1,
      name: 'Peti Lentera',
      goal: 'Buka 3 pasang gembok, padamkan bom, dan tahan pergeseran akibat salah langkah.',
    },
    {
      level: 26, chapter: 2, cols: 4, rows: 6, time: 92, locks: 2, swapOnMiss: 0, swapEvery: 6, bombs: [6], wilds: 1,
      name: 'Meja Panjang Senja',
      goal: 'Kuasai papan 4×6 dengan geser berkala dan satu pasang Kartu Liar penolong.',
    },
    {
      level: 27, chapter: 2, cols: 4, rows: 6, time: 92, locks: 3, swapOnMiss: 2, swapEvery: 0, bombs: [6, 8], wilds: 1,
      name: 'Sumbu Berlapis',
      goal: 'Dua bom waktu menyala bersamaan di tengah 3 pasang kartu tersegel rantai.',
    },
    {
      level: 28, chapter: 2, cols: 4, rows: 6, time: 94, locks: 2, swapOnMiss: 2, swapEvery: 5, bombs: [6], wilds: 2,
      name: 'Dua Bintang Liar',
      goal: 'Dua pasang Kartu Liar membuka peluang kombo dahsyat di papan cepat bergeser.',
    },
    {
      level: 29, chapter: 2, cols: 4, rows: 6, time: 96, locks: 4, swapOnMiss: 2, swapEvery: 5, bombs: [5, 8], wilds: 1,
      name: 'Lorong Stempel Api',
      goal: 'Empat gembok dan dua bom cepat — jaga Kilat Demam agar waktu terus melambat!',
    },
    {
      level: 30, chapter: 2, boss: true, cols: 4, rows: 6, time: 98, locks: 4, swapOnMiss: 2, swapEvery: 5, bombs: [5, 7], wilds: 2,
      name: 'Ujian Kaisar Liar',
      goal: 'Ujian Babak 3: taklukkan 12 pasang penuh bom, gembok, geser, dan dua Kartu Liar!',
    },

    // Bab 4 — Brankas Badai (31–40)
    {
      level: 31, chapter: 3, cols: 5, rows: 6, time: 112, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 1,
      name: 'Aula Tiga Puluh',
      goal: 'Masuki papan 5×6 perdana dengan 15 pasang simbol dan satu pasang Kartu Liar.',
    },
    {
      level: 32, chapter: 3, cols: 5, rows: 6, time: 114, locks: 3, swapOnMiss: 0, swapEvery: 0, bombs: [7], wilds: 1,
      name: 'Brankas Ningrat',
      goal: 'Buru Kunci Kuningan dan jinakkan bom di hamparan 30 kartu lipat elegan.',
    },
    {
      level: 33, chapter: 3, cols: 5, rows: 6, time: 114, locks: 2, swapOnMiss: 2, swapEvery: 6, bombs: [7], wilds: 1,
      name: 'Pusaran Sutera',
      goal: 'Papan 5×6 bergeser tiap 6 giliran — gunakan Intip Kilat di puncak kombo.',
    },
    {
      level: 34, chapter: 3, cols: 5, rows: 6, time: 116, locks: 4, swapOnMiss: 2, swapEvery: 0, bombs: [6, 9], wilds: 1,
      name: 'Rantai Bara',
      goal: 'Empat pasang gembok dan dua bom waktu di brankas pusaka berukuran 5×6.',
    },
    {
      level: 35, chapter: 3, cols: 5, rows: 6, time: 116, locks: 3, swapOnMiss: 2, swapEvery: 5, bombs: [6, 8], wilds: 2,
      name: 'Badai Lampion',
      goal: 'Dua Kartu Liar membantu memotong kepungan bom dan kartu geser cepat.',
    },
    {
      level: 36, chapter: 3, cols: 5, rows: 6, time: 118, locks: 5, swapOnMiss: 2, swapEvery: 6, bombs: [7], wilds: 1,
      name: 'Lima Segel Emas',
      goal: 'Lima pasang kartu terkunci — temukan kunci atau Kartu Liar secepat kilat!',
    },
    {
      level: 37, chapter: 3, cols: 5, rows: 6, time: 118, locks: 2, swapOnMiss: 2, swapEvery: 5, bombs: [5, 7, 10], wilds: 2,
      name: 'Tiga Sumbu Kilat',
      goal: 'Tiga bom berdetak bergantian — rancang urutan buka kartu dengan dingin.',
    },
    {
      level: 38, chapter: 3, cols: 5, rows: 6, time: 116, locks: 4, swapOnMiss: 2, swapEvery: 5, bombs: [6, 8], wilds: 1,
      name: 'Tarian Topeng',
      goal: 'Ingat setiap posisi yang bertukar dan tahan kombo untuk memperlambat jam.',
    },
    {
      level: 39, chapter: 3, cols: 5, rows: 6, time: 118, locks: 5, swapOnMiss: 2, swapEvery: 5, bombs: [5, 8], wilds: 2,
      name: 'Gerbang Badai',
      goal: 'Pemanasan terakhir sebelum ujian babak: 5 gembok, 2 bom, dan geser tiap 5 giliran.',
    },
    {
      level: 40, chapter: 3, boss: true, cols: 5, rows: 6, time: 122, locks: 4, swapOnMiss: 2, swapEvery: 5, bombs: [6, 8, 10], wilds: 2,
      name: 'Ujian Benteng Waktu',
      goal: 'Ujian Babak 4: kuasai 30 kartu dengan 3 bom waktu, 4 gembok, dan badai geser!',
    },

    // Bab 5 — Singgasana Maestro (41–50)
    {
      level: 41, chapter: 4, cols: 6, rows: 6, time: 136, locks: 0, swapOnMiss: 0, swapEvery: 0, bombs: [], wilds: 1,
      name: 'Galeri Delapan Belas',
      goal: 'Seluruh 18 simbol pusaka hadir di papan 6×6! Rangkai kombo sepanjang papan.',
    },
    {
      level: 42, chapter: 4, cols: 6, rows: 6, time: 138, locks: 3, swapOnMiss: 0, swapEvery: 0, bombs: [8], wilds: 1,
      name: 'Singgasana Kunci',
      goal: 'Lepaskan 3 pasang gembok dan jinakkan bom di arena kolosal 6×6.',
    },
    {
      level: 43, chapter: 4, cols: 6, rows: 6, time: 138, locks: 2, swapOnMiss: 2, swapEvery: 6, bombs: [7, 10], wilds: 1,
      name: 'Gelombang Kertas',
      goal: 'Dua bom dan kartu bergeser di 36 petak — andalkan Kilat Demam untuk napas panjang.',
    },
    {
      level: 44, chapter: 4, cols: 6, rows: 6, time: 138, locks: 4, swapOnMiss: 2, swapEvery: 6, bombs: [7, 9], wilds: 2,
      name: 'Mahkota Bintang',
      goal: 'Dua pasang Kartu Liar bersinar di tengah 4 gembok dan dua bom waktu.',
    },
    {
      level: 45, chapter: 4, cols: 6, rows: 6, time: 140, locks: 5, swapOnMiss: 2, swapEvery: 5, bombs: [6, 9], wilds: 2,
      name: 'Pustaka Agung',
      goal: 'Lima segel emas menjaga 18 pasang pusaka yang terus bertukar tiap 5 giliran.',
    },
    {
      level: 46, chapter: 4, cols: 6, rows: 6, time: 140, locks: 3, swapOnMiss: 2, swapEvery: 5, bombs: [6, 8, 11], wilds: 2,
      name: 'Api Tiga Penjuru',
      goal: 'Tiga bom menyala di tiga sudut papan 6×6 — prioritaskan sumbu terpendek!',
    },
    {
      level: 47, chapter: 4, cols: 6, rows: 6, time: 138, locks: 5, swapOnMiss: 2, swapEvery: 5, bombs: [6, 8, 10], wilds: 2,
      name: 'Segel Halilintar',
      goal: 'Buka 5 gembok dan padamkan 3 bom dengan ketepatan Kilat Demam tanpa putus.',
    },
    {
      level: 48, chapter: 4, cols: 6, rows: 6, time: 136, locks: 4, swapOnMiss: 2, swapEvery: 4, bombs: [6, 9], wilds: 2,
      name: 'Pusaran Empat Detak',
      goal: 'Kartu bergeser setiap 4 giliran di papan 6×6 — fokus tajam jadi senjata utama!',
    },
    {
      level: 49, chapter: 4, cols: 6, rows: 6, time: 140, locks: 5, swapOnMiss: 2, swapEvery: 5, bombs: [6, 8, 10], wilds: 2,
      name: 'Pintu Singgasana',
      goal: 'Langkah terakhir sebelum mahkota tertinggi: taklukkan seluruh tantangan 6×6.',
    },
    {
      level: 50, chapter: 4, boss: true, cols: 6, rows: 6, time: 145, locks: 5, swapOnMiss: 2, swapEvery: 5, bombs: [7, 9, 11], wilds: 2,
      name: 'Ujian Agung Kilat Kartu',
      goal: 'Ujian Babak 5: 36 kartu, 5 gembok, 3 bom waktu, kartu geser, dan 2 Kartu Liar!',
    },
  ];

  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function computeLayout(cols, rows) {
    const gap = cols >= 6 ? 6 : rows >= 6 ? 8 : cols >= 4 ? 10 : 12;
    const padX = cols >= 6 ? 9 : 12;
    const padY = rows >= 6 ? 10 : 12;
    const availW = BOARD_RECT.w - padX * 2 - gap * (cols - 1);
    const availH = BOARD_RECT.h - padY * 2 - gap * (rows - 1);
    let cardW = availW / cols;
    let cardH = availH / rows;
    // Jaga proporsi kartu pos elegan (rasio 0.72..1.05)
    if (cardH > cardW * 1.24) cardH = cardW * 1.24;
    if (cardW > cardH * 1.05) cardW = cardH * 1.05;
    const totalW = cardW * cols + gap * (cols - 1);
    const totalH = cardH * rows + gap * (rows - 1);
    const startX = BOARD_RECT.x + (BOARD_RECT.w - totalW) * 0.5;
    const startY = BOARD_RECT.y + (BOARD_RECT.h - totalH) * 0.5;
    return { cols, rows, gap, cardW, cardH, startX, startY };
  }

  function slotCenter(layout, col, row) {
    return {
      x: layout.startX + col * (layout.cardW + layout.gap) + layout.cardW * 0.5,
      y: layout.startY + row * (layout.cardH + layout.gap) + layout.cardH * 0.5,
    };
  }

  function createRound(levelNum, diffId, seed) {
    const idx = Math.min(LEVELS.length - 1, Math.max(0, (levelNum || 1) - 1));
    const def = LEVELS[idx];
    const diff = DIFFICULTIES[diffId] || DIFFICULTIES.normal;
    const rng = seed !== undefined ? makeRng(seed) : Math.random;
    const totalCards = def.cols * def.rows;
    const totalPairs = totalCards / 2;
    const layout = computeLayout(def.cols, def.rows);

    // Pilih simbol unik untuk setiap pasangan
    const pool = def.locks > 0 ? SYMBOLS.filter((s) => s.id !== 'kunci') : SYMBOLS.slice();
    shuffle(pool, rng);
    const pairDefs = [];

    if (def.locks > 0) {
      const keySym = SYMBOLS.find((s) => s.id === 'kunci');
      pairDefs.push({ sym: keySym, isKey: true, isWild: false, locked: false, bomb: 0 });
    }
    const need = totalPairs - pairDefs.length;
    for (let i = 0; i < need; i++) {
      pairDefs.push({ sym: pool[i], isKey: false, isWild: false, locked: false, bomb: 0 });
    }

    // Tetapkan kartu bom (bukan kunci)
    let cursor = def.locks > 0 ? 1 : 0;
    for (let b = 0; b < def.bombs.length; b++) {
      const turns = def.bombs[b] + diff.bombExtra;
      pairDefs[cursor].bomb = turns;
      pairDefs[cursor].bombMax = turns;
      cursor++;
    }

    // Tetapkan Kartu Liar (bukan kunci & bukan bom)
    const wildCount = def.wilds || 0;
    for (let w = 0; w < wildCount; w++) {
      pairDefs[cursor].isWild = true;
      cursor++;
    }

    // Tetapkan kartu gembok (bukan kunci, bukan bom, bukan liar)
    for (let l = 0; l < def.locks; l++) {
      pairDefs[cursor].locked = true;
      cursor++;
    }

    // Buat 2 kartu untuk setiap pasangan lalu acak posisinya
    const cards = [];
    let cid = 0;
    for (let p = 0; p < pairDefs.length; p++) {
      const pd = pairDefs[p];
      for (let copy = 0; copy < 2; copy++) {
        cards.push({
          id: cid++,
          pairId: p,
          symbol: pd.sym.id,
          label: pd.sym.label,
          tint: pd.sym.tint,
          isKey: pd.isKey,
          isWild: pd.isWild,
          locked: pd.locked,
          bomb: pd.bomb,
          bombMax: pd.bombMax || 0,
          exploded: false,
          matched: false,
          open: false,
          flip: 1, // Mulai terbuka untuk Intip Awal
          col: 0,
          row: 0,
          x: 0,
          y: 0,
          shake: 0,
          pop: 0,
          unlockGlow: 0,
          swapAnim: null,
        });
      }
    }
    shuffle(cards, rng);

    for (let i = 0; i < cards.length; i++) {
      const col = i % def.cols;
      const row = Math.floor(i / def.cols);
      const pos = slotCenter(layout, col, row);
      cards[i].col = col;
      cards[i].row = row;
      cards[i].x = pos.x;
      cards[i].y = pos.y;
    }

    const timeLimit = Math.round(def.time * diff.timeMult);

    const round = {
      level: def.level,
      def,
      diff,
      rng,
      layout,
      cards,
      totalPairs,
      matchedPairs: 0,
      timeLimit,
      timeLeft: timeLimit,
      revealTimer: diff.peekDur,
      revealMax: diff.peekDur,
      flashPeekTimer: 0,
      flashPeekMax: 1.1,
      peekCharge: 0,
      peekMax: 3,
      score: 0,
      combo: 0,
      maxCombo: 0,
      misses: 0,
      missStreak: 0,
      turns: 0,
      first: null,
      second: null,
      mismatchTimer: 0,
      swapTimer: 0,
      swapTrail: null,
      cursorCol: 0,
      cursorRow: 0,
      screenShake: 0,
      feverTimer: 0,
      feverMax: 3.8,
      feverFlash: 0,
      peekFlash: 0,
      timeFlash: 0,
      timeFlashGood: true,
      bannerMsg: '',
      bannerTimer: 0,
      bannerColor: '#7a2632',
      done: false,
      result: null,
      particles: [],
      matchEffects: [],
      floats: [],
    };

    return round;
  }

  function cardAtSlot(round, col, row) {
    for (let i = 0; i < round.cards.length; i++) {
      const c = round.cards[i];
      if (c.col === col && c.row === row) return c;
    }
    return null;
  }

  function addFloat(round, x, y, text, color, scale) {
    round.floats.push({
      x,
      y,
      text,
      color: color || '#7a2632',
      scale: scale || 1,
      life: 0,
      maxLife: 0.95,
    });
  }

  function addParticles(round, x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const a = round.rng() * TAU;
      const spd = 45 + round.rng() * 130;
      round.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        size: 3 + round.rng() * 4,
        color: colors[i % colors.length],
        rot: round.rng() * TAU,
        vrot: (round.rng() - 0.5) * 9,
        life: 0,
        maxLife: 0.48 + round.rng() * 0.35,
      });
    }
  }

  function showBanner(round, msg, color) {
    round.bannerMsg = msg;
    round.bannerColor = color || '#7a2632';
    round.bannerTimer = 1.35;
  }

  function triggerSwap(round, emit) {
    const candidates = round.cards.filter(
      (c) => !c.matched && !c.open && !c.locked && !c.swapAnim
    );
    if (candidates.length < 2) return false;
    const i1 = Math.floor(round.rng() * candidates.length);
    const c1 = candidates[i1];
    candidates.splice(i1, 1);
    const i2 = Math.floor(round.rng() * candidates.length);
    const c2 = candidates[i2];

    const col1 = c1.col, row1 = c1.row;
    const col2 = c2.col, row2 = c2.row;
    const p1 = slotCenter(round.layout, col1, row1);
    const p2 = slotCenter(round.layout, col2, row2);

    c1.col = col2; c1.row = row2;
    c2.col = col1; c2.row = row1;

    const dur = 0.44;
    c1.swapAnim = { fromX: p1.x, fromY: p1.y, toX: p2.x, toY: p2.y, arc: 1, t: 0, dur };
    c2.swapAnim = { fromX: p2.x, fromY: p2.y, toX: p1.x, toY: p1.y, arc: -1, t: 0, dur };
    round.swapTimer = dur;
    round.swapTrail = { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, t: 0, dur: dur + 0.2 };
    showBanner(round, 'KARTU BERGESER!', '#9e3819');
    if (emit) emit('sound', 'kartu-swap');
    return true;
  }

  function tickBombs(round, emit) {
    const explodedPairs = new Set();
    for (let i = 0; i < round.cards.length; i++) {
      const c = round.cards[i];
      if (!c.matched && !c.locked && c.bomb > 0) {
        c.bomb -= 1;
        if (c.bomb <= 0) {
          c.bomb = 0;
          c.exploded = true;
          explodedPairs.add(c.pairId);
        }
      }
    }
    if (explodedPairs.size > 0) {
      const penalty = 10 * explodedPairs.size;
      round.timeLeft = Math.max(0, round.timeLeft - penalty);
      round.combo = 0;
      round.feverTimer = 0;
      round.peekCharge = round.peekCharge >= round.peekMax ? round.peekMax : 0;
      round.screenShake = 0.45;
      round.timeFlash = 0.7;
      round.timeFlashGood = false;
      showBanner(round, 'BOM MELEDAK! -' + penalty + 'd', '#c92a2a');
      if (emit) emit('sound', 'kartu-bomb');
      for (let i = 0; i < round.cards.length; i++) {
        const c = round.cards[i];
        if (explodedPairs.has(c.pairId)) {
          c.shake = 0.45;
          addParticles(round, c.x, c.y, 16, ['#e03131', '#f76707', '#ffd43b', '#343a40']);
          addFloat(round, c.x, c.y - 10, '-' + penalty + 'd', '#c92a2a', 1.15);
        }
      }
      if (round.timeLeft <= 0) {
        finishRound(round, false, emit);
      }
    }
  }

  function finishRound(round, won, emit) {
    if (round.done) return;
    round.done = true;
    let stars = 0;
    if (won) {
      const timeBonus = Math.round(round.timeLeft * 15 * round.diff.scoreMult);
      const accBonus = Math.round(Math.max(0, 250 - round.misses * 35) * round.diff.scoreMult);
      round.score = Math.max(0, Math.round(round.score + timeBonus + accBonus));
      const ratio = round.timeLimit > 0 ? round.timeLeft / round.timeLimit : 0;
      if (ratio >= 0.40 && round.maxCombo >= 3) stars = 3;
      else if (ratio >= 0.25 || round.misses <= 4) stars = 2;
      else stars = 1;
    } else {
      round.score = Math.max(0, Math.round(round.score));
      stars = 0;
    }
    const timeText = formatTime(Math.ceil(round.timeLeft));
    round.result = {
      result: won ? 'win' : 'lose',
      stars,
      score: round.score,
      title: won ? (round.level === LEVELS.length ? 'Maestro Kartu!' : 'Papan Tuntas!') : 'Waktu Habis',
      message: won
        ? 'Skor ' + round.score.toLocaleString('id-ID') + ' · Kombo maks ×' + Math.max(1, round.maxCombo) + ' · Sisa ' + timeText + '.'
        : 'Tercocok ' + round.matchedPairs + '/' + round.totalPairs + ' pasang · Skor ' + round.score.toLocaleString('id-ID') + '.',
    };
    if (emit) emit('end', round.result);
  }

  function resolvePendingMismatch(round, emit) {
    if (!round.first || !round.second) return false;
    round.first.open = false;
    round.second.open = false;
    round.first = null;
    round.second = null;
    round.mismatchTimer = 0;

    let swapped = false;
    if (round.def.swapOnMiss > 0 && round.missStreak >= round.def.swapOnMiss) {
      round.missStreak = 0;
      swapped = triggerSwap(round, emit);
    } else if (round.def.swapEvery > 0 && round.turns > 0 && round.turns % round.def.swapEvery === 0) {
      swapped = triggerSwap(round, emit);
    }
    return swapped;
  }

  function activatePeek(round, emit) {
    if (round.done || round.revealTimer > 0 || round.flashPeekTimer > 0 || round.swapTimer > 0) return false;
    if (round.peekCharge < round.peekMax) return false;
    const hasClosed = round.cards.some((c) => !c.matched && !c.open);
    if (!hasClosed) return false;
    round.peekCharge = 0;
    round.flashPeekTimer = round.flashPeekMax;
    round.peekFlash = 0.55;
    showBanner(round, 'INTIP KILAT!', '#b57414');
    if (emit) emit('sound', 'kartu-peek');
    return true;
  }

  function flipCard(round, card, emit) {
    if (round.done || !card) return false;
    if (round.revealTimer > 0 || round.swapTimer > 0) return false;

    // Jika masih menahan kartu salah cocok, tutup segera agar permainan terasa sigap
    if (round.mismatchTimer > 0) {
      const swapped = resolvePendingMismatch(round, emit);
      if (swapped) return false;
    }

    if (card.matched || card.open) return false;

    if (card.locked) {
      card.shake = 0.28;
      addFloat(round, card.x, card.y - 12, 'Cari Kunci!', '#a66510', 0.9);
      if (emit) emit('sound', 'kartu-miss');
      return false;
    }

    card.open = true;
    round.cursorCol = card.col;
    round.cursorRow = card.row;
    if (emit) emit('sound', 'kartu-flip');

    if (!round.first) {
      round.first = card;
      return true;
    }

    // Kartu kedua dibuka -> evaluasi giliran
    round.second = card;
    round.turns += 1;

    const a = round.first;
    const b = round.second;
    const isWildPair = a.isWild && b.isWild;
    const isWildAssist = !isWildPair && (a.isWild || b.isWild);

    if (a.symbol === b.symbol || a.isWild || b.isWild) {
      // COCOK!
      a.matched = true;
      b.matched = true;
      a.pop = 0.35;
      b.pop = 0.35;
      round.first = null;
      round.second = null;
      round.matchedPairs += 1;
      round.combo += 1;
      if (round.combo > round.maxCombo) round.maxCombo = round.combo;
      round.missStreak = 0;
      if (round.peekCharge < round.peekMax) round.peekCharge += 1;

      const mult = Math.min(5, round.combo);
      const feverActive = round.combo >= 3;
      let gained = Math.round(100 * mult * round.diff.scoreMult);

      // Mode Kilat Demam (Memory Fever): kombo >= 3 memperlambat waktu sesaat, +waktu, kilau emas & skor besar
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      if (feverActive) {
        const wasFever = round.feverTimer > 0;
        round.feverTimer = round.feverMax;
        const extraSec = round.combo >= 5 ? 3 : 2;
        round.timeLeft = Math.min(round.timeLimit + 25, round.timeLeft + extraSec);
        round.feverFlash = 0.72;
        round.timeFlash = 0.65;
        round.timeFlashGood = true;
        gained += Math.round(45 * round.diff.scoreMult);
        const callout = round.combo >= 5 ? 'KILAT! ×' + mult : round.combo === 4 ? 'KILAT! ×4' : 'JENIUS! ×3';
        addFloat(round, midX, Math.min(a.y, b.y) - 26, callout + ' · +' + extraSec + 'd!', '#c97e12', 1.15);
        addParticles(round, a.x, a.y, 10, ['#ffd43b', '#fff3bf', '#f08c00', '#c92a2a']);
        addParticles(round, b.x, b.y, 10, ['#ffd43b', '#fff3bf', '#f08c00', '#c92a2a']);
        if (!wasFever) {
          showBanner(round, 'MODE KILAT DEMAM! WAKTU MELAMBAT!', '#b8720c');
          if (emit) emit('sound', 'kartu-fever');
        }
      } else if (round.combo === 2) {
        addFloat(round, midX, midY - 14, 'TAJAM! +' + gained + ' ×2', '#1f7a4c', 1.08);
        addParticles(round, a.x, a.y, 6, ['#ffe066', '#2d8a57', '#fff5d6']);
        addParticles(round, b.x, b.y, 6, ['#ffe066', '#2d8a57', '#fff5d6']);
      } else {
        addFloat(round, midX, midY - 12, '+' + gained, '#1f7a4c', 1.0);
      }

      // Bonus Kartu Liar (menjaga invarian pasangan papan 100% bebas buntu)
      if (isWildPair) {
        const wildBonus = Math.round(180 * round.diff.scoreMult);
        gained += wildBonus;
        round.timeLeft = Math.min(round.timeLimit + 25, round.timeLeft + 3);
        if (round.peekCharge < round.peekMax) round.peekCharge += 1;
        round.timeFlash = 0.65;
        round.timeFlashGood = true;
        showBanner(round, 'KILAT LIAR GANDA! +' + wildBonus + ' · +3d', '#7b2cbf');
        addParticles(round, a.x, a.y, 14, ['#ffd43b', '#e599f7', '#7b2cbf', '#ffffff']);
        addParticles(round, b.x, b.y, 14, ['#ffd43b', '#e599f7', '#7b2cbf', '#ffffff']);
        if (emit) emit('sound', 'kartu-wild');
      } else if (isWildAssist) {
        const wildCard = a.isWild ? a : b;
        const normCard = a.isWild ? b : a;
        const wildTwin = round.cards.find((c) => !c.matched && c.id !== wildCard.id && c.pairId === wildCard.pairId);
        const normTwin = round.cards.find((c) => !c.matched && c.id !== normCard.id && c.pairId === normCard.pairId);
        if (wildTwin) {
          wildTwin.symbol = normCard.symbol;
          wildTwin.label = normCard.label;
          wildTwin.tint = normCard.tint;
          wildTwin.pairId = normCard.pairId;
          wildTwin.isWild = false;
          wildTwin.isKey = false;
          wildTwin.bomb = 0;
          wildTwin.unlockGlow = 0.85;
          addParticles(round, wildTwin.x, wildTwin.y, 10, ['#e599f7', '#ffd43b', '#ffffff']);
        }
        if (normTwin) {
          if (normCard.isKey) normTwin.isKey = false;
          if (normCard.bomb > 0) normTwin.bomb = 0;
        }
        const wildBonus = Math.round(90 * round.diff.scoreMult);
        gained += wildBonus;
        showBanner(round, 'KARTU LIAR COCOK! +' + wildBonus, '#7b2cbf');
        addParticles(round, wildCard.x, wildCard.y, 12, ['#ffd43b', '#e599f7', '#ffffff']);
        if (emit) emit('sound', 'kartu-wild');
      }

      // Bonus & aksi Kunci Kuningan (buka semua gembok)
      if (a.isKey || b.isKey) {
        let unlocked = 0;
        for (let i = 0; i < round.cards.length; i++) {
          const c = round.cards[i];
          if (c.locked) {
            c.locked = false;
            c.unlockGlow = 0.7;
            unlocked++;
            addParticles(round, c.x, c.y, 10, ['#f5c249', '#ffe89c', '#b87614']);
          }
        }
        if (unlocked > 0) {
          const keyBonus = Math.round(80 * round.diff.scoreMult);
          gained += keyBonus;
          showBanner(round, 'GEMBOK TERBUKA!', '#b57414');
          if (emit) emit('sound', 'kartu-unlock');
        }
      }

      // Bonus Jinakkan Bom
      if (a.bomb > 0 || b.bomb > 0) {
        const bombPairId = a.bomb > 0 ? a.pairId : b.pairId;
        for (let i = 0; i < round.cards.length; i++) {
          if (round.cards[i].pairId === bombPairId) round.cards[i].bomb = 0;
        }
        const bombBonus = Math.round(120 * round.diff.scoreMult);
        gained += bombBonus;
        showBanner(round, 'BOM DIJINAKKAN! +' + bombBonus, '#1b7a58');
        if (emit) emit('sound', 'kartu-unlock');
      }

      round.score += gained;
      const pitch = 1 + Math.min(0.6, (round.combo - 1) * 0.13);
      if (emit) emit('sound', 'kartu-match', pitch);

      // Efek partikel skin
      round.matchEffects.push({ x: a.x, y: a.y, life: 0, maxLife: 0.62, seed: round.rng() * TAU });
      round.matchEffects.push({ x: b.x, y: b.y, life: 0, maxLife: 0.62, seed: round.rng() * TAU });

      // Cek menang terlebih dahulu
      if (round.matchedPairs >= round.totalPairs) {
        finishRound(round, true, emit);
        return true;
      }

      // Hitung mundur bom & geser berkala jika permainan berlanjut
      tickBombs(round, emit);
      if (!round.done && round.def.swapEvery > 0 && round.turns % round.def.swapEvery === 0) {
        triggerSwap(round, emit);
      }
      return true;
    }

    // SALAH COCOK
    round.combo = 0;
    round.feverTimer = 0;
    round.misses += 1;
    round.missStreak += 1;
    if (round.peekCharge < round.peekMax) round.peekCharge = 0;
    a.shake = 0.34;
    b.shake = 0.34;
    round.mismatchTimer = 0.62;
    if (emit) emit('sound', 'kartu-miss');

    tickBombs(round, emit);
    return true;
  }

  function updateRound(round, dt, emit) {
    if (round.done) {
      updateVisualTimers(round, dt);
      return;
    }

    // Fase Intip Awal
    if (round.revealTimer > 0) {
      round.revealTimer = Math.max(0, round.revealTimer - dt);
      if (round.revealTimer === 0 && emit) emit('sound', 'kartu-flip');
    } else {
      // Waktu utama berjalan setelah Intip Awal selesai (melambat 0.55x saat Mode Kilat Demam aktif!)
      const timeRate = round.feverTimer > 0 ? 0.55 : 1.0;
      if (round.feverTimer > 0) {
        round.feverTimer = Math.max(0, round.feverTimer - dt);
      }
      round.timeLeft = Math.max(0, round.timeLeft - dt * timeRate);
      if (round.timeLeft <= 0) {
        finishRound(round, false, emit);
        return;
      }
    }

    // Fase Intip Kilat aktif
    if (round.flashPeekTimer > 0) {
      round.flashPeekTimer = Math.max(0, round.flashPeekTimer - dt);
    }

    // Timer salah cocok
    if (round.mismatchTimer > 0) {
      round.mismatchTimer = Math.max(0, round.mismatchTimer - dt);
      if (round.mismatchTimer === 0) {
        resolvePendingMismatch(round, emit);
      }
    }

    // Animasi geser kartu
    if (round.swapTimer > 0) {
      round.swapTimer = Math.max(0, round.swapTimer - dt);
    }
    if (round.swapTrail) {
      round.swapTrail.t += dt;
      if (round.swapTrail.t >= round.swapTrail.dur) round.swapTrail = null;
    }

    updateVisualTimers(round, dt);
  }

  function updateVisualTimers(round, dt) {
    if (round.screenShake > 0) round.screenShake = Math.max(0, round.screenShake - dt);
    if (round.feverFlash > 0) round.feverFlash = Math.max(0, round.feverFlash - dt);
    if (round.peekFlash > 0) round.peekFlash = Math.max(0, round.peekFlash - dt);
    if (round.timeFlash > 0) round.timeFlash = Math.max(0, round.timeFlash - dt);
    if (round.bannerTimer > 0) round.bannerTimer = Math.max(0, round.bannerTimer - dt);

    const revealing = round.revealTimer > 0 || round.flashPeekTimer > 0;
    for (let i = 0; i < round.cards.length; i++) {
      const c = round.cards[i];
      const target = (c.matched || c.open || revealing) ? 1 : 0;
      const diff = target - c.flip;
      if (Math.abs(diff) <= dt * 8.2) c.flip = target;
      else c.flip += Math.sign(diff) * dt * 8.2;

      if (c.shake > 0) c.shake = Math.max(0, c.shake - dt);
      if (c.pop > 0) c.pop = Math.max(0, c.pop - dt);
      if (c.unlockGlow > 0) c.unlockGlow = Math.max(0, c.unlockGlow - dt);

      if (c.swapAnim) {
        c.swapAnim.t += dt;
        const p = Math.min(1, c.swapAnim.t / c.swapAnim.dur);
        // Smoothstep ease
        const e = p * p * (3 - 2 * p);
        const mx = c.swapAnim.fromX + (c.swapAnim.toX - c.swapAnim.fromX) * e;
        const my = c.swapAnim.fromY + (c.swapAnim.toY - c.swapAnim.fromY) * e;
        const dx = c.swapAnim.toX - c.swapAnim.fromX;
        const dy = c.swapAnim.toY - c.swapAnim.fromY;
        const len = Math.hypot(dx, dy) || 1;
        const lift = Math.sin(p * Math.PI) * 28 * c.swapAnim.arc;
        c.x = mx - (dy / len) * lift;
        c.y = my + (dx / len) * lift;
        if (p >= 1) {
          c.x = c.swapAnim.toX;
          c.y = c.swapAnim.toY;
          c.swapAnim = null;
        }
      }
    }

    for (let i = round.particles.length - 1; i >= 0; i--) {
      const p = round.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        round.particles.splice(i, 1);
      } else {
        p.vy += 240 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
      }
    }

    for (let i = round.matchEffects.length - 1; i >= 0; i--) {
      const e = round.matchEffects[i];
      e.life += dt;
      if (e.life >= e.maxLife) round.matchEffects.splice(i, 1);
    }

    for (let i = round.floats.length - 1; i >= 0; i--) {
      const f = round.floats[i];
      f.life += dt;
      f.y -= 28 * dt;
      if (f.life >= f.maxLife) round.floats.splice(i, 1);
    }
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }

  function lowestBombTurns(round) {
    let min = Infinity;
    for (let i = 0; i < round.cards.length; i++) {
      const c = round.cards[i];
      if (!c.matched && c.bomb > 0 && c.bomb < min) min = c.bomb;
    }
    return min === Infinity ? 0 : min;
  }

  function lockedPairCount(round) {
    let count = 0;
    for (let i = 0; i < round.cards.length; i++) {
      if (!round.cards[i].matched && round.cards[i].locked) count++;
    }
    return Math.ceil(count / 2);
  }

  /* ---------- Antarmuka & Rendering Kanvas ---------- */

  const Supis = window.Supis;
  if (!Supis) return;

  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'kartu-flip':   [['noise', 3800, 1700, 0.04, 0.2, 0], ['triangle', 500, 740, 0.06, 0.16, 0]],
      'kartu-match':  [['triangle', 587, 659, 0.09, 0.24, 0], ['sine', 880, 1175, 0.16, 0.22, 0.05]],
      'kartu-miss':   [['triangle', 260, 180, 0.1, 0.24, 0], ['triangle', 200, 145, 0.12, 0.2, 0.08]],
      'kartu-unlock': [['square', 659, 659, 0.06, 0.11, 0], ['square', 880, 880, 0.07, 0.11, 0.06], ['triangle', 1319, 1568, 0.18, 0.24, 0.12]],
      'kartu-swap':   [['noise', 1800, 3400, 0.12, 0.22, 0], ['sine', 340, 620, 0.14, 0.18, 0], ['sine', 620, 420, 0.12, 0.14, 0.12]],
      'kartu-bomb':   [['noise', 1500, 110, 0.36, 0.55, 0], ['sawtooth', 180, 48, 0.34, 0.3, 0]],
      'kartu-peek':   [['sine', 784, 1568, 0.15, 0.22, 0], ['triangle', 1047, 2093, 0.22, 0.18, 0.07]],
      'kartu-fever':  [['triangle', 659, 988, 0.12, 0.24, 0], ['sine', 988, 1319, 0.16, 0.22, 0.06], ['triangle', 1319, 1760, 0.22, 0.24, 0.12]],
      'kartu-wild':   [['sine', 880, 1319, 0.11, 0.22, 0], ['triangle', 1175, 1760, 0.18, 0.22, 0.05]],
    });
  }

  /* Bantuan gambar vektor */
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

  /* ---------- 18 Ilustrasi Vektor Kustom Tajam ---------- */
  const INK = '#2f161b';

  function drawSymbol(c, id, r) {
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';

    switch (id) {
      case 'koi': {
        // Ekor
        c.fillStyle = '#e34832';
        c.beginPath();
        c.moveTo(-r * 0.32, r * 0.1);
        c.quadraticCurveTo(-r * 0.78, -r * 0.12, -r * 0.85, -r * 0.45);
        c.quadraticCurveTo(-r * 0.52, r * 0.08, -r * 0.82, r * 0.48);
        c.quadraticCurveTo(-r * 0.44, r * 0.34, -r * 0.22, r * 0.18);
        c.closePath();
        c.fill();
        c.lineWidth = 1.8;
        c.strokeStyle = INK;
        c.stroke();

        // Sirip samping
        c.fillStyle = '#f9c576';
        c.beginPath();
        c.ellipse(r * 0.05, r * 0.34, r * 0.24, r * 0.12, 0.5, 0, TAU);
        c.fill();
        c.stroke();

        // Badan ikan melengkung krem & bercak merah
        c.fillStyle = '#fff5e6';
        c.beginPath();
        c.moveTo(-r * 0.42, r * 0.12);
        c.quadraticCurveTo(0, -r * 0.56, r * 0.72, -r * 0.06);
        c.quadraticCurveTo(r * 0.82, r * 0.06, r * 0.68, r * 0.18);
        c.quadraticCurveTo(0, r * 0.5, -r * 0.42, r * 0.12);
        c.closePath();
        c.fill();

        // Bercak merah vermilion khas koi
        c.fillStyle = '#e0422e';
        c.beginPath();
        c.arc(r * 0.12, -r * 0.1, r * 0.24, 0, TAU);
        c.arc(r * 0.48, 0.02 * r, r * 0.15, 0, TAU);
        c.fill();

        // Outline badan
        c.beginPath();
        c.moveTo(-r * 0.42, r * 0.12);
        c.quadraticCurveTo(0, -r * 0.56, r * 0.72, -r * 0.06);
        c.quadraticCurveTo(r * 0.82, r * 0.06, r * 0.68, r * 0.18);
        c.quadraticCurveTo(0, r * 0.5, -r * 0.42, r * 0.12);
        c.closePath();
        c.stroke();

        // Mata & kumis halus
        c.fillStyle = INK;
        c.beginPath();
        c.arc(r * 0.5, -r * 0.04, r * 0.07, 0, TAU);
        c.fill();
        break;
      }

      case 'lampion': {
        // Tali gantung
        c.strokeStyle = INK;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(0, -r * 0.88);
        c.lineTo(0, -r * 0.58);
        c.stroke();

        // Badan lampion merah hangat
        c.fillStyle = '#d93732';
        c.beginPath();
        c.ellipse(0, -r * 0.02, r * 0.56, r * 0.54, 0, 0, TAU);
        c.fill();

        // Inti pendar emas
        c.fillStyle = '#ffbe4d';
        c.beginPath();
        c.ellipse(0, -r * 0.02, r * 0.28, r * 0.48, 0, 0, TAU);
        c.fill();

        // Rusuk lampion
        c.strokeStyle = INK;
        c.lineWidth = 1.6;
        c.beginPath();
        c.ellipse(0, -r * 0.02, r * 0.56, r * 0.54, 0, 0, TAU);
        c.stroke();
        c.beginPath();
        c.ellipse(0, -r * 0.02, r * 0.28, r * 0.53, 0, 0, TAU);
        c.stroke();
        c.beginPath();
        c.moveTo(0, -r * 0.55);
        c.lineTo(0, r * 0.52);
        c.stroke();

        // Tutup emas atas-bawah
        c.fillStyle = '#e5a932';
        roundRect(c, -r * 0.28, -r * 0.64, r * 0.56, r * 0.15, 3);
        c.fill();
        c.stroke();
        roundRect(c, -r * 0.24, r * 0.46, r * 0.48, r * 0.14, 3);
        c.fill();
        c.stroke();

        // Rumbai bawah
        c.strokeStyle = '#c92e2e';
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(0, r * 0.6);
        c.lineTo(0, r * 0.88);
        c.moveTo(-r * 0.08, r * 0.62);
        c.lineTo(-r * 0.12, r * 0.84);
        c.moveTo(r * 0.08, r * 0.62);
        c.lineTo(r * 0.12, r * 0.84);
        c.stroke();
        break;
      }

      case 'bangau': {
        // Sayap belakang
        c.fillStyle = '#1f4f8c';
        c.beginPath();
        c.moveTo(-r * 0.08, r * 0.1);
        c.lineTo(r * 0.22, -r * 0.72);
        c.lineTo(r * 0.44, r * 0.02);
        c.closePath();
        c.fill();
        c.lineWidth = 1.8;
        c.strokeStyle = INK;
        c.stroke();

        // Ekor
        c.fillStyle = '#3876c4';
        c.beginPath();
        c.moveTo(-r * 0.15, r * 0.26);
        c.lineTo(-r * 0.82, -r * 0.28);
        c.lineTo(-r * 0.32, r * 0.44);
        c.closePath();
        c.fill();
        c.stroke();

        // Leher & kepala bangau
        c.fillStyle = '#4f91de';
        c.beginPath();
        c.moveTo(r * 0.22, r * 0.24);
        c.lineTo(r * 0.56, -r * 0.44);
        c.lineTo(r * 0.86, -r * 0.34);
        c.lineTo(r * 0.58, -r * 0.22);
        c.lineTo(r * 0.42, r * 0.32);
        c.closePath();
        c.fill();
        c.stroke();

        // Badan lipat
        c.fillStyle = '#6db1f2';
        c.beginPath();
        c.moveTo(-r * 0.34, r * 0.44);
        c.lineTo(0, -r * 0.04);
        c.lineTo(r * 0.44, r * 0.32);
        c.lineTo(0, r * 0.56);
        c.closePath();
        c.fill();
        c.stroke();

        // Sayap depan cerah
        c.fillStyle = '#a4d3ff';
        c.beginPath();
        c.moveTo(-r * 0.26, r * 0.18);
        c.lineTo(-r * 0.52, -r * 0.64);
        c.lineTo(r * 0.18, r * 0.18);
        c.closePath();
        c.fill();
        c.stroke();
        break;
      }

      case 'teh': {
        // Uap hangat
        c.strokeStyle = '#6aa678';
        c.lineWidth = 2;
        for (const ox of [-r * 0.18, r * 0.16]) {
          c.beginPath();
          c.moveTo(ox, -r * 0.28);
          c.quadraticCurveTo(ox - r * 0.12, -r * 0.48, ox + r * 0.04, -r * 0.68);
          c.stroke();
        }

        // Tatakan kayu
        c.fillStyle = '#9c5a32';
        c.beginPath();
        c.ellipse(0, r * 0.56, r * 0.72, r * 0.18, 0, 0, TAU);
        c.fill();
        c.lineWidth = 1.8;
        c.strokeStyle = INK;
        c.stroke();

        // Cangkir keramik hijau matcha
        c.fillStyle = '#3b8c57';
        c.beginPath();
        c.moveTo(-r * 0.52, -r * 0.1);
        c.quadraticCurveTo(-r * 0.5, r * 0.56, 0, r * 0.56);
        c.quadraticCurveTo(r * 0.5, r * 0.56, r * 0.52, -r * 0.1);
        c.closePath();
        c.fill();
        c.stroke();

        // Permukaan teh hijau cerah
        c.fillStyle = '#a3d977';
        c.beginPath();
        c.ellipse(0, -r * 0.1, r * 0.52, r * 0.15, 0, 0, TAU);
        c.fill();
        c.stroke();

        // Garis hias cangkir
        c.strokeStyle = '#e9f7d9';
        c.lineWidth = 1.8;
        c.beginPath();
        c.arc(0, r * 0.12, r * 0.34, 0.25, Math.PI - 0.25);
        c.stroke();
        break;
      }

      case 'gunung': {
        // Kepulan asap puncak
        c.fillStyle = '#e3b278';
        c.beginPath();
        c.arc(r * 0.14, -r * 0.68, r * 0.16, 0, TAU);
        c.arc(-r * 0.04, -r * 0.62, r * 0.12, 0, TAU);
        c.fill();
        c.lineWidth = 1.5;
        c.strokeStyle = INK;
        c.stroke();

        // Badan gunung megah
        c.fillStyle = '#3b587d';
        c.beginPath();
        c.moveTo(-r * 0.84, r * 0.62);
        c.quadraticCurveTo(-r * 0.36, r * 0.08, -r * 0.18, -r * 0.42);
        c.lineTo(r * 0.18, -r * 0.42);
        c.quadraticCurveTo(r * 0.36, r * 0.08, r * 0.84, r * 0.62);
        c.closePath();
        c.fill();

        // Puncak salju & bara kawah
        c.fillStyle = '#fff5e4';
        c.beginPath();
        c.moveTo(-r * 0.34, -r * 0.02);
        c.lineTo(-r * 0.18, -r * 0.42);
        c.lineTo(r * 0.18, -r * 0.42);
        c.lineTo(r * 0.34, -r * 0.02);
        c.lineTo(r * 0.14, -r * 0.14);
        c.lineTo(0, r * 0.02);
        c.lineTo(-r * 0.14, -r * 0.14);
        c.closePath();
        c.fill();

        c.fillStyle = '#e8592b';
        c.beginPath();
        c.ellipse(0, -r * 0.42, r * 0.18, r * 0.07, 0, 0, TAU);
        c.fill();

        // Outline gunung
        c.lineWidth = 1.9;
        c.strokeStyle = INK;
        c.beginPath();
        c.moveTo(-r * 0.84, r * 0.62);
        c.quadraticCurveTo(-r * 0.36, r * 0.08, -r * 0.18, -r * 0.42);
        c.lineTo(r * 0.18, -r * 0.42);
        c.quadraticCurveTo(r * 0.36, r * 0.08, r * 0.84, r * 0.62);
        c.closePath();
        c.stroke();
        break;
      }

      case 'bulan': {
        // Bulan sabit emas hangat
        c.fillStyle = '#f2b82e';
        c.beginPath();
        c.arc(0, 0, r * 0.68, 0.42, TAU - 0.42);
        c.arc(r * 0.28, -r * 0.04, r * 0.54, Math.PI * 1.62, Math.PI * 0.38, true);
        c.closePath();
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = INK;
        c.stroke();

        // Bintang 4-ujung kecil di lekukan bulan
        c.fillStyle = '#ffe57f';
        c.beginPath();
        const bx = r * 0.34, by = -r * 0.08, br = r * 0.24;
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? br : br * 0.38;
          const px = bx + Math.cos(a) * rad;
          const py = by + Math.sin(a) * rad;
          if (i === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
        c.lineWidth = 1.5;
        c.stroke();
        break;
      }

      case 'bonsai': {
        // Pot keramik
        c.fillStyle = '#b54a32';
        c.beginPath();
        c.moveTo(-r * 0.56, r * 0.36);
        c.lineTo(r * 0.56, r * 0.36);
        c.lineTo(r * 0.42, r * 0.72);
        c.lineTo(-r * 0.42, r * 0.72);
        c.closePath();
        c.fill();
        c.lineWidth = 1.8;
        c.strokeStyle = INK;
        c.stroke();

        // Batang berliku
        c.strokeStyle = '#6e3d24';
        c.lineWidth = Math.max(4.5, r * 0.22);
        c.beginPath();
        c.moveTo(0, r * 0.36);
        c.quadraticCurveTo(-r * 0.26, r * 0.05, r * 0.14, -r * 0.22);
        c.stroke();

        // Daun awan bonsai 3 tingkat
        c.fillStyle = '#2d824b';
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        const pads = [
          [-r * 0.36, -r * 0.08, r * 0.34, r * 0.2],
          [r * 0.34, -r * 0.22, r * 0.34, r * 0.2],
          [0, -r * 0.48, r * 0.44, r * 0.24],
        ];
        for (const [px, py, rx, ry] of pads) {
          c.beginPath();
          c.ellipse(px, py, rx, ry, 0, 0, TAU);
          c.fill();
          c.stroke();
        }
        // Sorotan daun hijau cerah
        c.fillStyle = '#5eb86c';
        c.beginPath();
        c.ellipse(-r * 0.06, -r * 0.52, r * 0.24, r * 0.11, 0, 0, TAU);
        c.fill();
        break;
      }

      case 'gendang': {
        c.rotate(-0.28);
        // Badan kayu gendang
        c.fillStyle = '#ba4a27';
        c.beginPath();
        c.moveTo(-r * 0.56, -r * 0.36);
        c.quadraticCurveTo(0, -r * 0.52, r * 0.56, -r * 0.32);
        c.lineTo(r * 0.56, r * 0.32);
        c.quadraticCurveTo(0, r * 0.52, -r * 0.56, r * 0.36);
        c.closePath();
        c.fill();
        c.lineWidth = 1.8;
        c.strokeStyle = INK;
        c.stroke();

        // Tali silang kulit
        c.strokeStyle = '#f6dfb0';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-r * 0.4, -r * 0.36);
        c.lineTo(-r * 0.1, r * 0.42);
        c.lineTo(r * 0.22, -r * 0.38);
        c.lineTo(r * 0.44, r * 0.32);
        c.stroke();

        // Muka kulit gendang kiri
        c.fillStyle = '#f8e7c4';
        c.beginPath();
        c.ellipse(-r * 0.56, 0, r * 0.18, r * 0.36, 0, 0, TAU);
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.stroke();

        // Lingkaran tengah kulit
        c.fillStyle = '#d4b483';
        c.beginPath();
        c.ellipse(-r * 0.56, 0, r * 0.08, r * 0.16, 0, 0, TAU);
        c.fill();
        break;
      }

      case 'kompas': {
        // Cincin gantung atas
        c.strokeStyle = '#c88c24';
        c.lineWidth = 2.6;
        c.beginPath();
        c.arc(0, -r * 0.76, r * 0.14, 0, TAU);
        c.stroke();

        // Bingkai kuningan
        c.fillStyle = '#e0a434';
        c.beginPath();
        c.arc(0, r * 0.04, r * 0.68, 0, TAU);
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = INK;
        c.stroke();

        // Bidang dial biru-teal
        c.fillStyle = '#1f6c78';
        c.beginPath();
        c.arc(0, r * 0.04, r * 0.53, 0, TAU);
        c.fill();
        c.stroke();

        // Jarum utara (merah) & selatan (krem)
        c.fillStyle = '#e34234';
        c.beginPath();
        c.moveTo(0, r * 0.04 - r * 0.44);
        c.lineTo(r * 0.15, r * 0.04);
        c.lineTo(-r * 0.15, r * 0.04);
        c.closePath();
        c.fill();
        c.stroke();

        c.fillStyle = '#fff3d6';
        c.beginPath();
        c.moveTo(0, r * 0.04 + r * 0.44);
        c.lineTo(r * 0.15, r * 0.04);
        c.lineTo(-r * 0.15, r * 0.04);
        c.closePath();
        c.fill();
        c.stroke();

        // Poros tengah
        c.fillStyle = '#f5ca5c';
        c.beginPath();
        c.arc(0, r * 0.04, r * 0.1, 0, TAU);
        c.fill();
        c.stroke();
        break;
      }

      case 'kerang': {
        // Kelopak kerang kipas
        c.fillStyle = '#eb7c63';
        c.beginPath();
        c.moveTo(-r * 0.24, r * 0.56);
        c.lineTo(-r * 0.72, -r * 0.04);
        c.quadraticCurveTo(-r * 0.62, -r * 0.56, -r * 0.22, -r * 0.64);
        c.quadraticCurveTo(0, -r * 0.76, r * 0.22, -r * 0.64);
        c.quadraticCurveTo(r * 0.62, -r * 0.56, r * 0.72, -r * 0.04);
        c.lineTo(r * 0.24, r * 0.56);
        c.closePath();
        c.fill();
        c.lineWidth = 1.9;
        c.strokeStyle = INK;
        c.stroke();

        // Garis rusuk kerang
        c.strokeStyle = '#9e382a';
        c.lineWidth = 1.5;
        for (const a of [-0.65, -0.32, 0, 0.32, 0.65]) {
          c.beginPath();
          c.moveTo(0, r * 0.45);
          c.lineTo(Math.sin(a) * r * 0.62, -Math.cos(a) * r * 0.55);
          c.stroke();
        }

        // Mutiara berkilau di pangkal
        c.fillStyle = '#fffbf2';
        c.beginPath();
        c.arc(0, r * 0.42, r * 0.2, 0, TAU);
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.6;
        c.stroke();
        break;
      }

      case 'kipas': {
        // Badan kipas setengah lingkaran merah-emas
        c.fillStyle = '#cc3143';
        c.beginPath();
        c.moveTo(0, r * 0.54);
        c.arc(0, r * 0.54, r * 0.88, Math.PI * 1.12, Math.PI * 1.88);
        c.closePath();
        c.fill();

        // Pita emas melengkung
        c.strokeStyle = '#f2c154';
        c.lineWidth = r * 0.14;
        c.beginPath();
        c.arc(0, r * 0.54, r * 0.62, Math.PI * 1.18, Math.PI * 1.82);
        c.stroke();

        // Jari-jari lipatan kayu
        c.strokeStyle = INK;
        c.lineWidth = 1.4;
        for (let i = 0; i <= 6; i++) {
          const a = Math.PI * (1.12 + (i / 6) * 0.76);
          c.beginPath();
          c.moveTo(0, r * 0.54);
          c.lineTo(Math.cos(a) * r * 0.88, r * 0.54 + Math.sin(a) * r * 0.88);
          c.stroke();
        }
        // Tepi luar & poros
        c.lineWidth = 1.9;
        c.beginPath();
        c.moveTo(0, r * 0.54);
        c.arc(0, r * 0.54, r * 0.88, Math.PI * 1.12, Math.PI * 1.88);
        c.closePath();
        c.stroke();

        c.fillStyle = '#f5ca5c';
        c.beginPath();
        c.arc(0, r * 0.54, r * 0.12, 0, TAU);
        c.fill();
        c.stroke();
        break;
      }

      case 'sakura': {
        // 5 kelopak merah muda bertakik
        c.fillStyle = '#f282a4';
        c.strokeStyle = INK;
        c.lineWidth = 1.7;
        for (let i = 0; i < 5; i++) {
          c.save();
          c.rotate((i * TAU) / 5 - Math.PI / 2);
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(r * 0.36, -r * 0.28, r * 0.24, -r * 0.74);
          c.lineTo(0, -r * 0.6);
          c.lineTo(-r * 0.24, -r * 0.74);
          c.quadraticCurveTo(-r * 0.36, -r * 0.28, 0, 0);
          c.closePath();
          c.fill();
          c.stroke();
          c.restore();
        }
        // Benang sari emas
        c.fillStyle = '#f5c23b';
        c.beginPath();
        c.arc(0, 0, r * 0.2, 0, TAU);
        c.fill();
        c.stroke();
        break;
      }

      case 'bintanglaut': {
        c.fillStyle = '#ec7a26';
        c.strokeStyle = INK;
        c.lineWidth = 1.9;
        c.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const rad = i % 2 === 0 ? r * 0.78 : r * 0.34;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
        c.stroke();

        // Bintik-bintik krem di lengan
        c.fillStyle = '#fff0cc';
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i * TAU) / 5;
          c.beginPath();
          c.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.07, 0, TAU);
          c.fill();
        }
        c.beginPath();
        c.arc(0, 0, r * 0.11, 0, TAU);
        c.fill();
        break;
      }

      case 'kumbang': {
        // Kaki & antena
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        for (const sy of [-r * 0.14, r * 0.14, r * 0.4]) {
          c.beginPath();
          c.moveTo(-r * 0.42, sy);
          c.lineTo(-r * 0.68, sy + r * 0.08);
          c.moveTo(r * 0.42, sy);
          c.lineTo(r * 0.68, sy + r * 0.08);
          c.stroke();
        }
        c.beginPath();
        c.moveTo(-r * 0.12, -r * 0.52);
        c.quadraticCurveTo(-r * 0.34, -r * 0.82, -r * 0.46, -r * 0.72);
        c.moveTo(r * 0.12, -r * 0.52);
        c.quadraticCurveTo(r * 0.34, -r * 0.82, r * 0.46, -r * 0.72);
        c.stroke();

        // Kepala gelap
        c.fillStyle = '#5c4014';
        c.beginPath();
        c.arc(0, -r * 0.42, r * 0.24, 0, TAU);
        c.fill();
        c.stroke();

        // Cangkang emas metalik
        c.fillStyle = '#d49e26';
        c.beginPath();
        c.ellipse(0, r * 0.1, r * 0.48, r * 0.58, 0, 0, TAU);
        c.fill();
        c.stroke();

        // Kilau cangkang & garis sayap
        c.fillStyle = '#fae084';
        c.beginPath();
        c.ellipse(-r * 0.16, -r * 0.02, r * 0.12, r * 0.28, -0.15, 0, TAU);
        c.fill();
        c.beginPath();
        c.moveTo(0, -r * 0.46);
        c.lineTo(0, r * 0.68);
        c.stroke();
        break;
      }

      case 'topeng': {
        // Mahkota hias atas
        c.fillStyle = '#e5a932';
        c.strokeStyle = INK;
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(-r * 0.46, -r * 0.34);
        c.lineTo(-r * 0.28, -r * 0.74);
        c.lineTo(0, -r * 0.56);
        c.lineTo(r * 0.28, -r * 0.74);
        c.lineTo(r * 0.46, -r * 0.34);
        c.closePath();
        c.fill();
        c.stroke();

        // Wajah topeng krem & pipi merah
        c.fillStyle = '#fff5e0';
        c.beginPath();
        c.moveTo(-r * 0.54, -r * 0.32);
        c.quadraticCurveTo(-r * 0.58, r * 0.56, 0, r * 0.74);
        c.quadraticCurveTo(r * 0.58, r * 0.56, r * 0.54, -r * 0.32);
        c.closePath();
        c.fill();
        c.stroke();

        // Aksen merah dahi & pipi
        c.fillStyle = '#cf3438';
        c.beginPath();
        c.moveTo(0, -r * 0.32);
        c.lineTo(r * 0.14, -r * 0.08);
        c.lineTo(0, r * 0.04);
        c.lineTo(-r * 0.14, -r * 0.08);
        c.closePath();
        c.fill();

        // Mata melengkung & senyum ekspresif
        c.strokeStyle = INK;
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(-r * 0.24, r * 0.04, r * 0.14, Math.PI * 1.1, Math.PI * 1.9);
        c.stroke();
        c.beginPath();
        c.arc(r * 0.24, r * 0.04, r * 0.14, Math.PI * 1.1, Math.PI * 1.9);
        c.stroke();
        c.strokeStyle = '#c42e34';
        c.beginPath();
        c.arc(0, r * 0.28, r * 0.22, 0.2, Math.PI - 0.2);
        c.stroke();
        break;
      }

      case 'awan': {
        // Awan gulung gaya Mega Mendung
        c.fillStyle = '#3d8bc2';
        c.strokeStyle = INK;
        c.lineWidth = 1.9;
        c.beginPath();
        c.arc(-r * 0.42, r * 0.16, r * 0.3, 0, TAU);
        c.arc(r * 0.42, r * 0.16, r * 0.3, 0, TAU);
        c.arc(-r * 0.12, -r * 0.16, r * 0.38, 0, TAU);
        c.arc(r * 0.2, -r * 0.06, r * 0.32, 0, TAU);
        c.fill();

        // Bentuk siluet rapi
        c.beginPath();
        c.moveTo(-r * 0.52, r * 0.44);
        c.lineTo(r * 0.52, r * 0.44);
        c.quadraticCurveTo(r * 0.82, r * 0.44, r * 0.74, r * 0.04);
        c.quadraticCurveTo(r * 0.64, -r * 0.34, r * 0.28, -r * 0.34);
        c.quadraticCurveTo(0, -r * 0.66, -r * 0.34, -r * 0.36);
        c.quadraticCurveTo(-r * 0.74, -r * 0.24, -r * 0.74, r * 0.14);
        c.quadraticCurveTo(-r * 0.74, r * 0.44, -r * 0.52, r * 0.44);
        c.closePath();
        c.fill();
        c.stroke();

        // Lapisan pusaran biru muda
        c.strokeStyle = '#d4eeff';
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(-r * 0.32, r * 0.14, r * 0.16, 0.6, Math.PI * 1.8);
        c.stroke();
        c.beginPath();
        c.arc(r * 0.3, r * 0.14, r * 0.15, Math.PI * 1.2, Math.PI * 2.5);
        c.stroke();
        break;
      }

      case 'kunci': {
        c.rotate(-0.55);
        // Batang & gerigi kunci kuningan
        c.fillStyle = '#e5a825';
        c.strokeStyle = INK;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-r * 0.12, -r * 0.12);
        c.lineTo(r * 0.76, -r * 0.12);
        c.lineTo(r * 0.76, r * 0.1);
        c.lineTo(r * 0.62, r * 0.1);
        c.lineTo(r * 0.62, r * 0.34);
        c.lineTo(r * 0.44, r * 0.34);
        c.lineTo(r * 0.44, r * 0.12);
        c.lineTo(r * 0.32, r * 0.12);
        c.lineTo(r * 0.32, r * 0.28);
        c.lineTo(r * 0.16, r * 0.28);
        c.lineTo(r * 0.16, r * 0.1);
        c.lineTo(-r * 0.12, r * 0.1);
        c.closePath();
        c.fill();
        c.stroke();

        // Kepala kunci bundar berlubang
        c.beginPath();
        c.arc(-r * 0.38, 0, r * 0.36, 0, TAU);
        c.fill();
        c.stroke();

        c.fillStyle = '#fcf1d2';
        c.beginPath();
        c.arc(-r * 0.38, 0, r * 0.15, 0, TAU);
        c.fill();
        c.stroke();
        break;
      }

      case 'permata':
      default: {
        // Berlian segi ungu ametis
        c.fillStyle = '#8b42c4';
        c.strokeStyle = INK;
        c.lineWidth = 1.9;
        c.beginPath();
        c.moveTo(-r * 0.44, -r * 0.56);
        c.lineTo(r * 0.44, -r * 0.56);
        c.lineTo(r * 0.76, -r * 0.12);
        c.lineTo(0, r * 0.72);
        c.lineTo(-r * 0.76, -r * 0.12);
        c.closePath();
        c.fill();

        // Faset terang atas
        c.fillStyle = '#cca2f7';
        c.beginPath();
        c.moveTo(-r * 0.44, -r * 0.56);
        c.lineTo(r * 0.44, -r * 0.56);
        c.lineTo(r * 0.26, -r * 0.12);
        c.lineTo(-r * 0.26, -r * 0.12);
        c.closePath();
        c.fill();

        c.fillStyle = '#a864e0';
        c.beginPath();
        c.moveTo(-r * 0.26, -r * 0.12);
        c.lineTo(r * 0.26, -r * 0.12);
        c.lineTo(0, r * 0.72);
        c.closePath();
        c.fill();

        // Garis tepi faset
        c.beginPath();
        c.moveTo(-r * 0.44, -r * 0.56);
        c.lineTo(r * 0.44, -r * 0.56);
        c.lineTo(r * 0.76, -r * 0.12);
        c.lineTo(0, r * 0.72);
        c.lineTo(-r * 0.76, -r * 0.12);
        c.closePath();
        c.stroke();

        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(-r * 0.76, -r * 0.12);
        c.lineTo(r * 0.76, -r * 0.12);
        c.moveTo(-r * 0.44, -r * 0.56);
        c.lineTo(-r * 0.26, -r * 0.12);
        c.lineTo(0, r * 0.72);
        c.moveTo(r * 0.44, -r * 0.56);
        c.lineTo(r * 0.26, -r * 0.12);
        c.lineTo(0, r * 0.72);
        c.stroke();
        break;
      }
    }

    c.restore();
  }

  /* Gambar gembok rantai emas pada punggung kartu terkunci */
  function drawLockOverlay(c, w, h, t) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    c.save();

    // Rantai silang emas
    c.strokeStyle = '#5c3b0a';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-hw + 8, -hh + 10);
    c.lineTo(hw - 8, hh - 10);
    c.moveTo(hw - 8, -hh + 10);
    c.lineTo(-hw + 8, hh - 10);
    c.stroke();

    c.strokeStyle = '#f2bf49';
    c.lineWidth = 3.2;
    c.setLineDash([7, 4]);
    c.beginPath();
    c.moveTo(-hw + 8, -hh + 10);
    c.lineTo(hw - 8, hh - 10);
    c.moveTo(hw - 8, -hh + 10);
    c.lineTo(-hw + 8, hh - 10);
    c.stroke();
    c.setLineDash([]);

    // Gembok kuningan di tengah
    const s = Math.min(w, h) * 0.22;
    c.translate(0, Math.sin(t * 2.5) * 1);
    c.strokeStyle = '#f7d16c';
    c.lineWidth = 3.4;
    c.beginPath();
    c.arc(0, -s * 0.35, s * 0.48, Math.PI, TAU);
    c.stroke();

    roundRect(c, -s * 0.76, -s * 0.28, s * 1.52, s * 1.18, 4);
    c.fillStyle = '#e5a828';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = '#4f2c07';
    c.stroke();

    // Lubang kunci
    c.fillStyle = '#4f2c07';
    c.beginPath();
    c.arc(0, s * 0.16, s * 0.18, 0, TAU);
    c.fill();
    c.fillRect(-s * 0.08, s * 0.22, s * 0.16, s * 0.34);
    c.restore();
  }

  /* Lencana bom waktu pada kartu bom terbuka */
  function drawBombBadge(c, w, h, turns, t) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const pulse = turns <= 2 ? 1 + 0.12 * Math.sin(t * 14) : 1;
    const bx = hw - 16;
    const by = -hh + 16;
    c.save();
    c.translate(bx, by);
    c.scale(pulse, pulse);

    // Percikan sumbu
    c.strokeStyle = '#f76707';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(3, -10);
    c.quadraticCurveTo(9, -15, 11, -11);
    c.stroke();
    c.fillStyle = '#ffe066';
    c.beginPath();
    c.arc(11, -11, 2.8 + Math.sin(t * 18), 0, TAU);
    c.fill();

    // Badan bom bulat
    c.fillStyle = turns <= 2 ? '#c92a2a' : '#2b2429';
    c.beginPath();
    c.arc(0, 0, 12.5, 0, TAU);
    c.fill();
    c.lineWidth = 1.8;
    c.strokeStyle = '#ffd43b';
    c.stroke();

    // Angka hitung mundur
    c.fillStyle = '#ffffff';
    c.font = '700 13px Lexend, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(turns), 0, 0.5);
    c.restore();
  }

  /* ---------- Pemasangan Shell SUPIS ---------- */

  let round = createRound(1, 'normal');
  let elapsed = 0;

  function currentSkin() {
    if (Supis.skins && Supis.skins.data) {
      try {
        return Supis.skins.data('kilat-kartu');
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  function syncHud(shell, r) {
    shell.setHud('level', r.level + '/' + LEVELS.length);
    shell.setHud('score', r.score);
    const fmt = Supis.formatTime || formatTime;
    shell.setHud('time', fmt(Math.ceil(r.timeLeft)));
  }

  function handleEvent(shell, type, data, pitch) {
    if (type === 'sound') {
      if (Supis.sound && Supis.sound.play) Supis.sound.play(data, pitch);
    } else if (type === 'end') {
      syncHud(shell, round);
      shell.finish(data);
    }
  }

  const shell = Supis.mount({
    id: 'kilat-kartu',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'time', label: 'Waktu', value: '0:48' },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Kilat Kartu',
      text: 'Hafalkan simbol di awal ronde, picu Mode Kilat Demam, manfaatkan Kartu Liar, dan taklukkan 50 tantangan!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Kilat' },
        ],
      },
    ],
    campaign: LEVELS,
    onReady() {
      const diff = (shell.options && shell.options.diff) || 'normal';
      round = createRound(shell.level || 1, diff);
      syncHud(shell, round);
    },
    onStart({ options, level }) {
      const diff = (options && options.diff) || (shell.options && shell.options.diff) || 'normal';
      round = createRound(level || shell.level || 1, diff);
      syncHud(shell, round);
    },
    onPause() {},
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Kilat Kartu');
  view.canvas.style.touchAction = 'none';

  /* ---------- Input Mouse / Sentuh ---------- */
  view.canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing') return;
    if (event.button && event.button !== 0) return;
    if (event.preventDefault) event.preventDefault();

    const pt = view.toLogical(event);
    const emit = (type, data, pitch) => handleEvent(shell, type, data, pitch);

    // Cek tombol Intip Kilat di bawah papan
    if (
      pt.x >= PEEK_BTN.x && pt.x <= PEEK_BTN.x + PEEK_BTN.w &&
      pt.y >= PEEK_BTN.y && pt.y <= PEEK_BTN.y + PEEK_BTN.h
    ) {
      activatePeek(round, emit);
      syncHud(shell, round);
      return;
    }

    // Cek kartu yang diketuk
    const hw = round.layout.cardW * 0.5;
    const hh = round.layout.cardH * 0.5;
    for (let i = round.cards.length - 1; i >= 0; i--) {
      const c = round.cards[i];
      if (Math.abs(pt.x - c.x) <= hw && Math.abs(pt.y - c.y) <= hh) {
        flipCard(round, c, emit);
        syncHud(shell, round);
        return;
      }
    }
  });

  /* ---------- Input Keyboard ---------- */
  shell.onKey((code, info) => {
    if (shell.state !== 'playing') return false;
    const emit = (type, data, pitch) => handleEvent(shell, type, data, pitch);

    if (code === 'ArrowUp' || code === 'KeyW') {
      round.cursorRow = (round.cursorRow - 1 + round.def.rows) % round.def.rows;
      return true;
    }
    if (code === 'ArrowDown' || code === 'KeyS') {
      round.cursorRow = (round.cursorRow + 1) % round.def.rows;
      return true;
    }
    if (code === 'ArrowLeft' || code === 'KeyA') {
      round.cursorCol = (round.cursorCol - 1 + round.def.cols) % round.def.cols;
      return true;
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      round.cursorCol = (round.cursorCol + 1) % round.def.cols;
      return true;
    }
    if (code === 'Enter') {
      if (info && info.repeat) return true;
      const target = cardAtSlot(round, round.cursorCol, round.cursorRow);
      flipCard(round, target, emit);
      syncHud(shell, round);
      return true;
    }
    if (code === 'Space') {
      if (info && info.repeat) return true;
      activatePeek(round, emit);
      syncHud(shell, round);
      return true;
    }
    return false;
  });

  /* ---------- Render Kanvas 480 x 680 ---------- */

  function drawTabletop(c, r, t, skin) {
    // Latar meja kertas hangat krem
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fcf4e3');
    bg.addColorStop(1, '#f3e5c8');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Pola titik halus bergaya buku sketsa / kertas retro
    c.fillStyle = 'rgba(122, 38, 50, 0.08)';
    for (let y = 12; y < H; y += 18) {
      for (let x = 12; x < W; x += 18) {
        c.beginPath();
        c.arc(x, y, 1.1, 0, TAU);
        c.fill();
      }
    }

    // Efek latar halus sesuai skin
    if (skin && skin.drawAmbient) {
      skin.drawAmbient(c, W, H, t);
    }

    // Bingkai papan meja tengah
    roundRect(c, BOARD_RECT.x, BOARD_RECT.y, BOARD_RECT.w, BOARD_RECT.h, 16);
    c.fillStyle = '#faf1de';
    c.fill();

    // Pendar emas tepi saat Mode Demam aktif (kombo >= 3)
    const fever = r.combo >= 3;
    if (fever || r.feverFlash > 0) {
      const intensity = fever ? 0.55 + 0.3 * Math.sin(t * 7) : r.feverFlash;
      c.save();
      roundRect(c, BOARD_RECT.x - 2, BOARD_RECT.y - 2, BOARD_RECT.w + 4, BOARD_RECT.h + 4, 18);
      c.strokeStyle = 'rgba(235, 168, 34, ' + intensity.toFixed(2) + ')';
      c.lineWidth = 6;
      c.stroke();
      c.restore();
    }

    roundRect(c, BOARD_RECT.x, BOARD_RECT.y, BOARD_RECT.w, BOARD_RECT.h, 16);
    c.strokeStyle = fever ? '#d98e1a' : '#8b323d';
    c.lineWidth = 2.6;
    c.stroke();

    // Siku kuningan retro di empat sudut meja
    c.strokeStyle = '#c98e2b';
    c.lineWidth = 2.2;
    const corners = [
      [BOARD_RECT.x + 10, BOARD_RECT.y + 10, 1, 1],
      [BOARD_RECT.x + BOARD_RECT.w - 10, BOARD_RECT.y + 10, -1, 1],
      [BOARD_RECT.x + 10, BOARD_RECT.y + BOARD_RECT.h - 10, 1, -1],
      [BOARD_RECT.x + BOARD_RECT.w - 10, BOARD_RECT.y + BOARD_RECT.h - 10, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      c.beginPath();
      c.moveTo(cx, cy + sy * 12);
      c.lineTo(cx, cy);
      c.lineTo(cx + sx * 12, cy);
      c.stroke();
    }
  }

  function drawTopBar(c, r, t) {
    // Strip atas elegan merah bata
    roundRect(c, 16, 12, 448, 64, 12);
    c.fillStyle = '#7a2632';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = '#4e151d';
    c.stroke();

    // Info bab & nama level (kiri)
    c.fillStyle = r.def.boss ? '#ffe066' : '#f5d287';
    c.font = '700 10px Lexend, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'top';
    const chapText = (r.def.boss ? '★ UJIAN BABAK · ' : '') + CHAPTERS[r.def.chapter].toUpperCase();
    c.fillText(chapText, 28, 19);

    c.fillStyle = '#fff9ec';
    c.font = '700 14.5px Lexend, sans-serif';
    c.fillText(r.level + '. ' + r.def.name, 28, 34);

    // Indikator pasangan selesai
    c.fillStyle = 'rgba(255, 245, 224, 0.85)';
    c.font = '600 11px Lexend, sans-serif';
    c.fillText('Pasangan ' + r.matchedPairs + '/' + r.totalPairs, 28, 56);

    // Lencana taktik aktif (tengah-kanan): Bom / Gembok / Geser
    const bombMin = lowestBombTurns(r);
    const locks = lockedPairCount(r);
    let badgeX = 278;
    if (bombMin > 0) {
      const urgent = bombMin <= 2;
      roundRect(c, badgeX, 19, 86, 24, 12);
      c.fillStyle = urgent ? (Math.sin(t * 14) > 0 ? '#e03131' : '#9c1b1b') : '#3b1c22';
      c.fill();
      c.strokeStyle = '#ffd43b';
      c.lineWidth = 1.5;
      c.stroke();
      c.fillStyle = '#fff5d6';
      c.font = '700 11.5px Lexend, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BOM · ' + bombMin, badgeX + 43, 31.5);
    } else if (locks > 0) {
      roundRect(c, badgeX, 19, 86, 24, 12);
      c.fillStyle = '#532510';
      c.fill();
      c.strokeStyle = '#f2bf49';
      c.lineWidth = 1.4;
      c.stroke();
      c.fillStyle = '#ffe599';
      c.font = '700 11px Lexend, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('GEMBOK ' + locks, badgeX + 43, 31.5);
    } else if (r.def.swapEvery > 0) {
      const rem = r.def.swapEvery - (r.turns % r.def.swapEvery);
      roundRect(c, badgeX, 19, 86, 24, 12);
      c.fillStyle = '#5a281d';
      c.fill();
      c.strokeStyle = '#f2a45a';
      c.lineWidth = 1.4;
      c.stroke();
      c.fillStyle = '#ffe4c4';
      c.font = '700 11px Lexend, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('GESER · ' + rem, badgeX + 43, 31.5);
    }

    // Lencana Kombo & Pengali (kanan atas)
    const mult = Math.min(5, Math.max(1, r.combo));
    const isFever = r.combo >= 3 || r.feverTimer > 0;
    roundRect(c, 372, 18, 82, 26, 8);
    c.fillStyle = isFever ? '#e8a224' : '#581a24';
    c.fill();
    c.strokeStyle = isFever ? '#fff3bf' : '#b85a64';
    c.lineWidth = 1.6;
    c.stroke();
    c.fillStyle = isFever ? '#381506' : '#f8e6d4';
    c.font = '700 12px Lexend, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(isFever ? 'DEMAM ×' + mult : 'KOMBO ×' + mult, 413, 31.5);

    // Bilah waktu visual di bagian bawah header
    const barX = 160;
    const barY = 53;
    const barW = 294;
    const barH = 12;
    roundRect(c, barX, barY, barW, barH, 6);
    c.fillStyle = '#4a141c';
    c.fill();

    const ratio = Math.max(0, Math.min(1, r.timeLeft / r.timeLimit));
    if (ratio > 0) {
      roundRect(c, barX + 1.5, barY + 1.5, Math.max(8, (barW - 3) * ratio), barH - 3, 4.5);
      let fill = '#f2c14e';
      if (r.timeFlash > 0) fill = r.timeFlashGood ? '#51cf66' : '#ff4d4f';
      else if (r.timeLeft <= 10) fill = Math.sin(t * 14) > 0 ? '#ff595e' : '#d62828';
      else if (isFever) fill = '#ffd43b';
      c.fillStyle = fill;
      c.fill();
    }
  }

  function drawCard(c, card, layout, t, skin, isCursor) {
    const w = layout.cardW;
    const h = layout.cardH;
    const hw = w * 0.5;
    const hh = h * 0.5;
    const radius = Math.min(w, h) * 0.12;

    const flipAngle = card.flip * Math.PI;
    const scaleX = Math.max(0.03, Math.abs(Math.cos(flipAngle)));
    const showFace = card.flip >= 0.5;
    const flipLift = Math.sin(flipAngle) * 7;
    const popScale = card.pop > 0 ? 1 + Math.sin((card.pop / 0.35) * Math.PI) * 0.1 : 1;
    const shakeX = card.shake > 0 ? Math.sin(card.shake * 56) * 5 * (card.shake / 0.34) : 0;

    c.save();
    c.translate(card.x + shakeX, card.y - flipLift);
    c.scale(scaleX * popScale, popScale);

    // Bayangan jatuh kartu pos
    roundRect(c, -hw + 2, -hh + 4 + flipLift * 0.6, w, h, radius);
    c.fillStyle = card.matched ? 'rgba(56, 24, 28, 0.10)' : 'rgba(56, 24, 28, 0.22)';
    c.fill();

    if (!showFace) {
      // Punggung kartu dari skin aktif
      if (skin && skin.drawBack) {
        skin.drawBack(c, w, h, t);
      } else {
        roundRect(c, -hw, -hh, w, h, radius);
        c.fillStyle = '#243d6b';
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = '#18294a';
        c.stroke();
      }
      if (card.locked) {
        drawLockOverlay(c, w, h, t);
      }
    } else {
      // Muka kartu terbuka
      c.save();
      if (card.matched) c.globalAlpha = 0.86;
      roundRect(c, -hw, -hh, w, h, radius);
      c.fillStyle = card.matched ? '#f5f1e1' : '#fffbf2';
      c.fill();

      // Bingkai muka kartu
      c.lineWidth = card.bomb > 0 ? 2.6 : card.isWild ? 2.6 : card.isKey ? 2.4 : 2;
      c.strokeStyle = card.bomb > 0
        ? '#cf2b2b'
        : card.isWild
          ? '#8b2fc9'
          : card.isKey
            ? '#d6961e'
            : card.matched
              ? '#8ab596'
              : '#6b2832';
      c.stroke();

      // Bidang warna lembut di belakang simbol
      const pad = Math.max(5, Math.min(w, h) * 0.08);
      roundRect(c, -hw + pad, -hh + pad, w - pad * 2, h - pad * 2, Math.max(4, radius - 3));
      c.fillStyle = card.isWild ? '#f6e8ff' : (card.tint || '#faf1de');
      c.fill();

      // Aksen skin pada muka kartu
      if (skin && skin.drawFaceAccent) {
        skin.drawFaceAccent(c, w, h, t, card.matched);
      }

      // Simbol vektor kustom
      const symR = Math.min(w, h) * 0.34;
      drawSymbol(c, card.symbol, symR);

      // Tag "LIAR ★" pada Kartu Liar
      if (card.isWild && !card.matched) {
        roundRect(c, -24, hh - 17, 48, 13, 6);
        c.fillStyle = '#7b2cbf';
        c.fill();
        c.fillStyle = '#fff5cc';
        c.font = '700 8px Lexend, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('LIAR ★', 0, hh - 10);
      } else if (card.isKey && !card.matched) {
        roundRect(c, -22, hh - 17, 44, 13, 6);
        c.fillStyle = '#c98818';
        c.fill();
        c.fillStyle = '#fff9e6';
        c.font = '700 8.5px Lexend, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('KUNCI', 0, hh - 10);
      }

      // Centang kecil bila sudah cocok
      if (card.matched) {
        c.fillStyle = '#2d8a57';
        c.beginPath();
        c.arc(hw - 12, -hh + 12, 8.5, 0, TAU);
        c.fill();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(hw - 15.5, -hh + 12);
        c.lineTo(hw - 12.8, -hh + 15);
        c.lineTo(hw - 8.2, -hh + 9);
        c.stroke();
      }

      // Lencana bom bila aktif
      if (card.bomb > 0 && !card.matched) {
        drawBombBadge(c, w, h, card.bomb, t);
      }
      c.restore();
    }

    // Kilau emas singkat saat gembok baru terbuka atau Mode Kilat Demam aktif
    if (card.unlockGlow > 0) {
      roundRect(c, -hw - 2, -hh - 2, w + 4, h + 4, radius + 2);
      c.strokeStyle = 'rgba(245, 194, 73, ' + Math.min(1, card.unlockGlow * 1.5).toFixed(2) + ')';
      c.lineWidth = 4;
      c.stroke();
    } else if (!card.matched && round.feverTimer > 0) {
      const shimmer = 0.35 + 0.35 * Math.sin(t * 9 + card.col * 0.8 + card.row * 0.6);
      roundRect(c, -hw - 1.5, -hh - 1.5, w + 3, h + 3, radius + 1.5);
      c.strokeStyle = 'rgba(245, 194, 73, ' + shimmer.toFixed(2) + ')';
      c.lineWidth = 2.6;
      c.stroke();
    }

    c.restore();

    // Kursor keyboard (tidak ikut gepeng oleh flip scaleX)
    if (isCursor && !card.swapAnim) {
      c.save();
      roundRect(c, card.x - hw - 3.5, card.y - hh - 3.5, w + 7, h + 7, radius + 3);
      c.strokeStyle = '#d98a16';
      c.lineWidth = 3;
      c.setLineDash([7, 5]);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
  }

  function drawPeekButton(c, r, t) {
    const { x, y, w, h } = PEEK_BTN;
    const ready = r.peekCharge >= r.peekMax && r.revealTimer <= 0 && r.flashPeekTimer <= 0 && !r.done;
    const active = r.flashPeekTimer > 0;

    c.save();
    // Bayangan tombol
    roundRect(c, x, y + 3, w, h, 14);
    c.fillStyle = 'rgba(66, 21, 28, 0.2)';
    c.fill();

    // Badan tombol
    roundRect(c, x, y, w, h, 14);
    if (active) {
      c.fillStyle = '#e59f24';
    } else if (ready) {
      const glow = c.createLinearGradient(x, y, x + w, y);
      glow.addColorStop(0, '#d68f1c');
      glow.addColorStop(0.5, '#f4c44e');
      glow.addColorStop(1, '#d68f1c');
      c.fillStyle = glow;
    } else {
      c.fillStyle = '#efe0c2';
    }
    c.fill();

    c.lineWidth = ready ? 2.8 : 2;
    c.strokeStyle = ready ? '#7a2632' : '#9c7863';
    c.stroke();

    // Pendar denyut saat siap ditekan
    if (ready) {
      const pulse = 0.25 + 0.25 * Math.sin(t * 6);
      roundRect(c, x - 3, y - 3, w + 6, h + 6, 17);
      c.strokeStyle = 'rgba(235, 168, 34, ' + pulse.toFixed(2) + ')';
      c.lineWidth = 3.5;
      c.stroke();
    }

    // Ikon mata / kilat di sisi kiri
    const ix = x + 36;
    const iy = y + h * 0.5;
    c.fillStyle = ready || active ? '#4a171f' : '#855f52';
    c.beginPath();
    c.moveTo(ix - 16, iy);
    c.quadraticCurveTo(ix, iy - 13, ix + 16, iy);
    c.quadraticCurveTo(ix, iy + 13, ix - 16, iy);
    c.closePath();
    c.fill();
    c.fillStyle = ready || active ? '#fff4d1' : '#efe0c2';
    c.beginPath();
    c.arc(ix, iy, 5.5, 0, TAU);
    c.fill();
    c.fillStyle = ready || active ? '#7a2632' : '#855f52';
    c.beginPath();
    c.arc(ix, iy, 2.6, 0, TAU);
    c.fill();

    // Teks utama tombol
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = ready || active ? '#3c1319' : '#5e3b35';
    c.font = '700 15px Lexend, sans-serif';
    const title = active
      ? 'MENGINTIP PAPAN...'
      : ready
        ? 'INTIP KILAT SIAP!  [Spasi]'
        : 'INTIP KILAT (' + r.peekCharge + '/' + r.peekMax + ')';
    c.fillText(title, x + 64, y + 23);

    // 3 bilah pengisian meter di bawah teks
    const segY = y + 40;
    const segW = 92;
    const segH = 11;
    const segGap = 10;
    for (let i = 0; i < r.peekMax; i++) {
      const sx = x + 64 + i * (segW + segGap);
      roundRect(c, sx, segY, segW, segH, 5.5);
      c.fillStyle = 'rgba(74, 23, 31, 0.16)';
      c.fill();
      const filled = active
        ? (r.flashPeekTimer / r.flashPeekMax) > (i / r.peekMax)
        : i < r.peekCharge;
      if (filled) {
        roundRect(c, sx + 1, segY + 1, segW - 2, segH - 2, 4.5);
        c.fillStyle = active ? '#fff3bf' : ready ? '#7a2632' : '#c9434e';
        c.fill();
      }
    }

    c.restore();
  }

  function render(time) {
    elapsed = time || 0;
    const c = view.ctx;
    const skin = currentSkin();

    c.save();
    if (round.screenShake > 0) {
      const mag = (round.screenShake / 0.45) * 7;
      c.translate((Math.sin(elapsed * 70) * mag), (Math.cos(elapsed * 85) * mag));
    }

    drawTabletop(c, round, elapsed, skin);
    drawTopBar(c, round, elapsed);

    // Garis jejak kartu bergeser
    if (round.swapTrail) {
      const p = 1 - round.swapTrail.t / round.swapTrail.dur;
      c.save();
      c.strokeStyle = 'rgba(204, 65, 42, ' + (p * 0.7).toFixed(2) + ')';
      c.lineWidth = 3;
      c.setLineDash([6, 6]);
      c.beginPath();
      c.moveTo(round.swapTrail.x1, round.swapTrail.y1);
      c.lineTo(round.swapTrail.x2, round.swapTrail.y2);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }

    // Gambar kartu (yang sedang bergeser digambar paling atas agar meluncur rapi)
    const normalCards = [];
    const movingCards = [];
    for (let i = 0; i < round.cards.length; i++) {
      const card = round.cards[i];
      if (card.swapAnim) movingCards.push(card);
      else normalCards.push(card);
    }

    const showCursor = shell.state === 'playing' && round.revealTimer <= 0;
    for (let i = 0; i < normalCards.length; i++) {
      const card = normalCards[i];
      const isCur = showCursor && card.col === round.cursorCol && card.row === round.cursorRow;
      drawCard(c, card, round.layout, elapsed, skin, isCur);
    }
    for (let i = 0; i < movingCards.length; i++) {
      drawCard(c, movingCards[i], round.layout, elapsed, skin, false);
    }

    // Efek cocok dari skin
    for (let i = 0; i < round.matchEffects.length; i++) {
      const ef = round.matchEffects[i];
      const p = ef.life / ef.maxLife;
      if (skin && skin.drawMatchEffect) {
        skin.drawMatchEffect(c, ef.x, ef.y, p, ef.seed);
      }
    }

    // Partikel umum (gembok terbuka, ledakan bom)
    for (let i = 0; i < round.particles.length; i++) {
      const p = round.particles[i];
      const a = Math.max(0, 1 - p.life / p.maxLife);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.globalAlpha = a;
      c.fillStyle = p.color;
      c.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
      c.restore();
    }

    // Sapuan cahaya emas saat Intip Kilat aktif
    if (round.peekFlash > 0) {
      const a = (round.peekFlash / 0.55) * 0.24;
      roundRect(c, BOARD_RECT.x, BOARD_RECT.y, BOARD_RECT.w, BOARD_RECT.h, 16);
      c.fillStyle = 'rgba(255, 224, 128, ' + a.toFixed(3) + ')';
      c.fill();
    }

    // Spanduk Intip Awal (tidak menutup seluruh kartu)
    if (shell.state === 'playing' && round.revealTimer > 0) {
      const pillW = 246;
      const pillH = 32;
      const px = (W - pillW) * 0.5;
      const py = BOARD_RECT.y + 8;
      roundRect(c, px, py, pillW, pillH, 16);
      c.fillStyle = 'rgba(122, 38, 50, 0.93)';
      c.fill();
      c.strokeStyle = '#f5ca5c';
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = '#fff9ec';
      c.font = '700 13px Lexend, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('HAFALKAN KARTU! · ' + round.revealTimer.toFixed(1) + 'd', W * 0.5, py + 16.5);
    } else if (round.bannerTimer > 0 && round.bannerMsg) {
      const a = Math.min(1, round.bannerTimer * 2.2);
      c.save();
      c.globalAlpha = a;
      const pillW = 250;
      const pillH = 30;
      const px = (W - pillW) * 0.5;
      const py = BOARD_RECT.y + 8;
      roundRect(c, px, py, pillW, pillH, 15);
      c.fillStyle = round.bannerColor;
      c.fill();
      c.strokeStyle = '#ffe599';
      c.lineWidth = 1.8;
      c.stroke();
      c.fillStyle = '#fffaf0';
      c.font = '700 12.5px Lexend, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(round.bannerMsg, W * 0.5, py + 15.5);
      c.restore();
    }

    // Teks melayang (skor, +2d, Cari Kunci!)
    for (let i = 0; i < round.floats.length; i++) {
      const f = round.floats[i];
      const a = Math.max(0, 1 - f.life / f.maxLife);
      c.save();
      c.globalAlpha = a;
      c.font = '700 ' + Math.round(15 * f.scale) + 'px Lexend, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 3.5;
      c.strokeStyle = '#fffaf0';
      c.strokeText(f.text, f.x, f.y);
      c.fillStyle = f.color;
      c.fillText(f.text, f.x, f.y);
      c.restore();
    }

    drawPeekButton(c, round, elapsed);
    c.restore();
  }

  let lastHudSec = -1;
  let lastHudScore = -1;
  shell.loop(
    (dt) => {
      const emit = (type, data, pitch) => handleEvent(shell, type, data, pitch);
      updateRound(round, dt, emit);
      const sec = Math.ceil(round.timeLeft);
      if (sec !== lastHudSec || round.score !== lastHudScore) {
        lastHudSec = sec;
        lastHudScore = round.score;
        syncHud(shell, round);
      }
    },
    render
  );

  /* ---------- AI ---------- */

  // seen: simbol yang benar-benar pernah terlihat di tiap tempat. AI tidak membaca kartu yang tertutup,
  // bisa lupa, dan bisa salah tempat setelah kartu bergeser.
  const brain = { round: null, wait: 0, seen: new Map(), trail: null, peeked: false };
  const slotOf = (card) => card.col + ',' + card.row;

  /** Semua kartu sedang terlihat: hanya sebagian yang sempat diingat. */
  function memorize(ai, amount) {
    const hidden = round.cards.filter((card) => !card.matched);
    for (const card of hidden) if (ai.rand() < amount / hidden.length) brain.seen.set(slotOf(card), card.symbol);
  }

  function followSwap(ai) {
    if (!round.swapTrail || round.swapTrail === brain.trail) return;
    brain.trail = round.swapTrail;
    const [a, b] = round.cards.filter((card) => card.swapAnim).map(slotOf);
    if (!b || ai.rand() > ai.skill) return; // tidak sempat memperhatikan
    const [first, second] = [brain.seen.get(a), brain.seen.get(b)];
    brain.seen.set(a, second);
    brain.seen.set(b, first);
  }

  /** Kartu yang akan dibuka: pasangan yang diingat, atau yang belum pernah dilihat. */
  function pickCard(ai) {
    const closed = round.cards.filter((card) => !card.matched && !card.open && !card.locked);
    const known = (card) => brain.seen.get(slotOf(card));
    const isSecond = round.first && !round.second;
    const mates = isSecond
      ? closed.filter((card) => known(card) === round.first.symbol || card.isWild || round.first.isWild)
      : closed.filter((card) => known(card) && closed.some((other) => other !== card && known(other) === known(card)));
    if (mates.length) return mates.find((card) => card.bomb > 0) || mates[0];
    const fresh = closed.filter((card) => !known(card));
    const list = fresh.length ? fresh : closed;
    return list[Math.floor(ai.rand() * list.length)];
  }

  shell.bot((dt, ai) => {
    if (brain.round !== round) {
      Object.assign(brain, { round, wait: 0.5, trail: null, peeked: false });
      brain.seen.clear();
      memorize(ai, 0.4 + 5.5 * ai.skill);
    }
    followSwap(ai);
    if ((round.flashPeekTimer > 0) !== brain.peeked) {
      brain.peeked = !brain.peeked;
      if (brain.peeked) memorize(ai, 5 * ai.skill);
    }
    if (round.revealTimer > 0 || round.swapTimer > 0 || round.flashPeekTimer > 0) return;
    if (round.mismatchTimer > 0 && ai.level !== 'hard') return;
    brain.wait -= dt;
    if (brain.wait > 0) return;
    const emit = (type, data, pitch) => handleEvent(shell, type, data, pitch);
    if (!round.first && round.peekCharge >= round.peekMax && activatePeek(round, emit)) return;
    const card = pickCard(ai);
    if (!card || !flipCard(round, card, emit)) return;
    if (ai.rand() < 0.35 + 0.65 * ai.skill) brain.seen.set(slotOf(card), card.symbol);
    const isTurnOver = !(round.first && !round.second);
    if (isTurnOver) for (const slot of [...brain.seen.keys()]) if (ai.rand() < (1 - ai.skill) * 0.14) brain.seen.delete(slot);
    brain.wait = (isTurnOver ? 2.6 - 1.6 * ai.skill : 1.8 - 1.5 * ai.skill) * (0.7 + 0.6 * ai.rand());
    if (!round.done) syncHud(shell, round);
  });

  shell.ready();
})();
