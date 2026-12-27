/* Irama Kilat: game ritme 50 lagu orisinal dalam 5 genre musik sintetis Web Audio (Dangdut Koplo, Gamelan Elektronik, City Pop, Chiptune, Synthwave). */
(function () {
  'use strict';

  /* ---------- Konstanta Panggung & Penilaian ---------- */
  const W = 480;
  const H = 680;
  const TRACK_TOP_Y = 136;
  const HIT_LINE_Y = 542;
  const TRACK_BOT_Y = 556;
  const PAD_TOP_Y = 558;
  const PAD_HEIGHT = 108;
  const TOP_LEFT_X = 160;
  const TOP_RIGHT_X = 320;
  const BOT_LEFT_X = 20;
  const BOT_RIGHT_X = 460;

  const PERFECT_WIN = 0.065;
  const GOOD_WIN = 0.135;
  const MISS_WIN = 0.155;
  const SLIDE_WINDOW = 0.26;
  const HOLD_RELEASE_TOL = 0.15;
  const OVERDRIVE_DURATION = 8.0;
  const MIN_WIN_ACC = 55;
  const STAR2_ACC = 78;
  const STAR3_ACC = 90;

  const CHAPTERS = [
    { id: 1, genre: 'koplo', title: 'Dangdut Koplo', shortTitle: 'Koplo', accent: '#ff9d3b', badge: '#ff5277' },
    { id: 2, genre: 'gamelan', title: 'Gamelan Elektronik', shortTitle: 'Gamelan', accent: '#38f0c8', badge: '#26b8ff' },
    { id: 3, genre: 'citypop', title: 'City Pop', shortTitle: 'City Pop', accent: '#ff66c4', badge: '#ffd24c' },
    { id: 4, genre: 'chiptune', title: 'Chiptune', shortTitle: '8-Bit', accent: '#7cff52', badge: '#38d9ff' },
    { id: 5, genre: 'synthwave', title: 'Synthwave', shortTitle: 'Synthwave', accent: '#ff3d9a', badge: '#c06bff' },
  ];

  const SCALES = {
    koploA: [0, 1, 4, 5, 7, 8, 10],       // Phrygian dominan khas dangdut
    koploB: [0, 2, 3, 5, 7, 8, 11],       // Minor harmonik Melayu
    koploC: [0, 2, 3, 5, 7, 8, 10],       // Minor natural ceria
    pelog:  [0, 1, 3, 7, 8],              // Pelog 5 nada
    pelog7: [0, 1, 3, 6, 7, 8, 10],       // Pelog barang/bem
    slendro:[0, 2, 5, 7, 9],              // Slendro 5 nada
    cityA:  [0, 2, 4, 5, 7, 9, 11],       // Mayor cerah 7th/9th
    cityB:  [0, 2, 3, 5, 7, 9, 10],       // Dorian groovy
    chipA:  [0, 2, 4, 5, 7, 9, 11],       // Mayor arcade
    chipB:  [0, 2, 3, 5, 7, 8, 10],       // Minor arcade
    chipC:  [0, 2, 4, 6, 7, 9, 11],       // Lydian petualang
    synthA: [0, 2, 3, 5, 7, 8, 10],       // Aeolian epik
    synthB: [0, 2, 3, 5, 7, 9, 10],       // Dorian malam
    synthC: [0, 2, 3, 5, 7, 8, 11],       // Minor harmonik megah
  };

  /* ---------- PRNG Deterministik untuk Komposisi Lagu ---------- */
  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function scaleNote(root, scale, degree) {
    const len = scale.length;
    const oct = Math.floor(degree / len);
    const idx = ((degree % len) + len) % len;
    return root + oct * 12 + scale[idx];
  }

  /* ---------- Definisi 50 Lagu Orisinal dalam 5 Babak Genre ---------- */
  function makeCampaign() {
    const raw = [
      // BABAK 1: DANGDUT KOPLO (Lv 1-10, 112-132 BPM; Lv 1-6 = 3 jalur, Lv 7-10 = 4 jalur)
      { name: 'Goyang Senja Pertama', goal: 'Ketuk 3 jalur tepat di garis pukul mengikuti ketukan kendang koplo.', bpm: 112, bars: 22, root: 62, scale: 'koploC', variant: 0 },
      { name: 'Ketipung Pasar Malam', goal: 'Jaga rentetan PAS untuk menyalakan Gelombang Kilat 2x.', bpm: 115, bars: 23, root: 64, scale: 'koploA', variant: 1 },
      { name: 'Suling Angin Kampung', goal: 'Perkenalkan nada Tahan: tekan dan tahan jalur sampai ujung ekornya.', bpm: 116, bars: 24, root: 60, scale: 'koploB', variant: 2 },
      { name: 'Joget Lampu Tenda', goal: 'Rasakan ayunan bas goyang dan rangkai kombo tanpa putus.', bpm: 118, bars: 24, root: 65, scale: 'koploC', variant: 3 },
      { name: 'Kendang Berbalas', goal: 'Ikuti sahutan melodi suling dan tabuhan dut-tak yang lincah.', bpm: 120, bars: 25, root: 67, scale: 'koploA', variant: 4 },
      { name: 'Tari Panggung Desa', goal: 'Kuasai 3 jalur cepat sebelum panggung melebar ke 4 jalur.', bpm: 122, bars: 26, root: 62, scale: 'koploB', variant: 5 },
      { name: 'Empat Lampu Koplo', goal: 'Panggung kini 4 jalur: gunakan D F J K atau ketuk keempat pad besar.', bpm: 120, bars: 26, root: 64, scale: 'koploC', variant: 6 },
      { name: 'Gema Orkes Malam', goal: 'Paduan nada ketuk dan tahan di 4 jalur dengan tempo meningkat.', bpm: 124, bars: 27, root: 69, scale: 'koploA', variant: 7 },
      { name: 'Sorak Alun Alun', goal: 'Pemanasan koplo bersemangat menjelang panggung bos pertama.', bpm: 128, bars: 28, root: 62, scale: 'koploB', variant: 8 },
      { name: 'Panggung Koplo Raya', goal: 'BOS BABAK 1: Tuntaskan konser koplo raya dengan fase puncak membara!', bpm: 132, bars: 36, root: 64, scale: 'koploA', variant: 9 },

      // BABAK 2: GAMELAN ELEKTRONIK (Lv 11-20, 110-130 BPM, 4 jalur; slide mulai Lv 13)
      { name: 'Pelog Cahaya Pagi', goal: 'Masuki dunia Gamelan Elektronik dengan kilau saron dan beat modern.', bpm: 110, bars: 22, root: 62, scale: 'pelog', variant: 0 },
      { name: 'Slendro Gerbang Emas', goal: 'Dengarkan gema gong dalam setiap dua birama sebagai penanda irama.', bpm: 112, bars: 23, root: 60, scale: 'slendro', variant: 1 },
      { name: 'Geser Bonang Kilat', goal: 'Perkenalkan nada Geser: usap jari atau tekan jalur arah panah.', bpm: 114, bars: 24, root: 64, scale: 'pelog', variant: 2 },
      { name: 'Kotekan Saron Neon', goal: 'Pola saron bersahutan cepat antar jalur kiri dan kanan.', bpm: 116, bars: 25, root: 67, scale: 'slendro', variant: 3 },
      { name: 'Pendopo Bas Dalam', goal: 'Tahan nada panjang selagi denyut elektronik menghentak di belakang.', bpm: 118, bars: 26, root: 62, scale: 'pelog7', variant: 4 },
      { name: 'Tarian Wayang Siber', goal: 'Kombinasi nada ketuk dan geser lincah di tangga nada pelog.', bpm: 120, bars: 27, root: 65, scale: 'pelog', variant: 5 },
      { name: 'Lentera Candi Listrik', goal: 'Ikuti alunan slendro yang mengalir dengan loncatan jalur rapat.', bpm: 122, bars: 27, root: 60, scale: 'slendro', variant: 6 },
      { name: 'Tabuh Kenong Futura', goal: 'Jaga akurasi di atas 78% saat tempo gamelan mulai memacu.', bpm: 125, bars: 28, root: 67, scale: 'pelog7', variant: 7 },
      { name: 'Keraton Gelombang Baru', goal: 'Rangkai kombo tinggi melalui rentetan kotekan sebelum bos babak 2.', bpm: 128, bars: 29, root: 64, scale: 'slendro', variant: 8 },
      { name: 'Gema Gong Elektronik', goal: 'BOS BABAK 2: Kuasai simfoni gong dalam dan saron kilat sampai tuntas!', bpm: 130, bars: 36, root: 62, scale: 'pelog7', variant: 9 },

      // BABAK 3: CITY POP (Lv 21-30, 108-124 BPM, 4 jalur, banyak hold & slide groovy)
      { name: 'Senja Jalan Sudirman', goal: 'Nikmati akor 7th hangat dan nada tahan halus bernuansa kota retro.', bpm: 108, bars: 22, root: 65, scale: 'cityA', variant: 0 },
      { name: 'Kafe Kaca Pukul Delapan', goal: 'Ikuti bas slap yang memantul dengan nada geser bergaya groovy.', bpm: 110, bars: 23, root: 62, scale: 'cityB', variant: 1 },
      { name: 'Hujan Tipis di Trotoar', goal: 'Lepaskan nada tahan tepat di ujung untuk menjaga aliran kombo.', bpm: 112, bars: 24, root: 67, scale: 'cityA', variant: 2 },
      { name: 'Taksi Neon Kuning', goal: 'Lonceng synth retro menari di keempat jalur, ikuti arah gesernya.', bpm: 114, bars: 25, root: 60, scale: 'cityB', variant: 3 },
      { name: 'Kaset Pita Musim Panas', goal: 'Pola melodi manis dengan perubahan jalur cepat dan ritme santai.', bpm: 116, bars: 26, root: 69, scale: 'cityA', variant: 4 },
      { name: 'Balkon Angin Malam', goal: 'Simpan fokus saat nada tahan dan ketuk datang silih berganti.', bpm: 118, bars: 26, root: 64, scale: 'cityB', variant: 5 },
      { name: 'Disko Lantai Dua Belas', goal: 'Bas funky berpacu dengan ketukan rapat dan sapuan nada geser.', bpm: 120, bars: 27, root: 65, scale: 'cityA', variant: 6 },
      { name: 'Cermin Etalase Bintang', goal: 'Aktifkan Gelombang Kilat dua kali untuk skor tinggi di kota malam.', bpm: 121, bars: 28, root: 67, scale: 'cityB', variant: 7 },
      { name: 'Kereta Terakhir Kota', goal: 'Tantangan city pop berenergi tinggi menuju puncak tengah malam.', bpm: 123, bars: 29, root: 62, scale: 'cityA', variant: 8 },
      { name: 'Lampu Kota Tengah Malam', goal: 'BOS BABAK 3: Taklukkan puncak disko tengah malam penuh tahan dan geser!', bpm: 124, bars: 35, root: 65, scale: 'cityB', variant: 9 },

      // BABAK 4: CHIPTUNE (Lv 31-40, 128-150 BPM, 4 jalur, arpeggio & pola rapat arcade)
      { name: 'Koin Pertama 8-Bit', goal: 'Tempo naik ke arena chiptune! Ikuti gelombang square yang lincah.', bpm: 128, bars: 26, root: 60, scale: 'chipA', variant: 0 },
      { name: 'Lompatan Piksel Cerah', goal: 'Tangga nada arpeggio cepat meluncur berurutan dari kiri ke kanan.', bpm: 131, bars: 27, root: 62, scale: 'chipB', variant: 1 },
      { name: 'Lorong Kaset Retro', goal: 'Waspadai ketukan rapat dengan sisipan nada geser mendadak.', bpm: 134, bars: 28, root: 67, scale: 'chipC', variant: 2 },
      { name: 'Roket Saku Arcade', goal: 'Bas triangle berlari kencang mengiringi ketukan ganda yang seru.', bpm: 136, bars: 29, root: 64, scale: 'chipA', variant: 3 },
      { name: 'Istana Awan Piksel', goal: 'Jaga konsistensi PAS di tengah arpeggio cepat dan nada tahan singkat.', bpm: 138, bars: 30, root: 65, scale: 'chipB', variant: 4 },
      { name: 'Sirkuit Turbo Mini', goal: 'Gerakan jari cepat di 4 jalur pada kecepatan 140 BPM.', bpm: 140, bars: 31, root: 69, scale: 'chipC', variant: 5 },
      { name: 'Benteng Chip Berkilau', goal: 'Pola zig-zag arcade menuntut ketepatan waktu dan mata yang tajam.', bpm: 142, bars: 32, root: 60, scale: 'chipB', variant: 6 },
      { name: 'Hujan Bintang Konsol', goal: 'Rangkai kombo panjang saat snare noise klasik memacu adrenalin.', bpm: 145, bars: 33, root: 62, scale: 'chipA', variant: 7 },
      { name: 'Gerbang Menara 8-Bit', goal: 'Ujian kecepatan terakhir sebelum menantang sang Raja Piksel.', bpm: 148, bars: 34, root: 67, scale: 'chipB', variant: 8 },
      { name: 'Raja Piksel 8-Bit', goal: 'BOS BABAK 4: Hadapi badai arpeggio 150 BPM Raja Piksel sampai tuntas!', bpm: 150, bars: 43, root: 64, scale: 'chipB', variant: 9 },

      // BABAK 5: SYNTHWAVE (Lv 41-50, 124-146 BPM, 4 jalur, sawtooth bass & lead epik)
      { name: 'Cakrawala Ungu Senja', goal: 'Masuki babak akhir Synthwave dengan bas sawtooth berdenyut megah.', bpm: 124, bars: 26, root: 62, scale: 'synthA', variant: 0 },
      { name: 'Tol Cahaya Tanpa Ujung', goal: 'Kombinasikan ketuk, tahan, dan geser mengikuti pad retro yang luas.', bpm: 127, bars: 27, root: 64, scale: 'synthB', variant: 1 },
      { name: 'Bayangan Kaca Siber', goal: 'Lead synth tajam melesat di 4 jalur, jaga meteran Semangat tetap tinggi.', bpm: 130, bars: 28, root: 60, scale: 'synthC', variant: 2 },
      { name: 'Kilat di Atas Awan', goal: 'Rangkaian nada geser cepat berpadu dengan nada tahan yang mengalir.', bpm: 132, bars: 29, root: 67, scale: 'synthA', variant: 3 },
      { name: 'Menara Pemancar Malam', goal: 'Denyut drum 80an bertenaga menguji ritme di setiap perpindahan bagian.', bpm: 135, bars: 30, root: 65, scale: 'synthB', variant: 4 },
      { name: 'Orbit Surya Neon', goal: 'Pola melodi epik dengan nada ganda dan sapuan geser beruntun.', bpm: 138, bars: 31, root: 62, scale: 'synthC', variant: 5 },
      { name: 'Badai Sinyal Emas', goal: 'Kuasai kecepatan tinggi sambil memicu Gelombang Kilat berulang kali.', bpm: 140, bars: 32, root: 69, scale: 'synthA', variant: 6 },
      { name: 'Katedral Cahaya Masa Depan', goal: 'Harmoni gelap dan megah menuntut akurasi tinggi sepanjang lagu.', bpm: 142, bars: 33, root: 64, scale: 'synthC', variant: 7 },
      { name: 'Ambang Panggung Agung', goal: 'Lagu pembuka terakhir sebelum simfoni penutup level 50.', bpm: 144, bars: 34, root: 60, scale: 'synthA', variant: 8 },
      { name: 'Simfoni Kilat Agung', goal: 'BOS AKHIR LV 50: Tuntaskan simfoni synthwave paling megah di Irama Kilat!', bpm: 146, bars: 43, root: 62, scale: 'synthC', variant: 9 },
    ];

    return raw.map((item, idx) => {
      const level = idx + 1;
      const chapter = Math.floor(idx / 10) + 1;
      const chInfo = CHAPTERS[chapter - 1];
      const isBoss = level % 10 === 0;
      const lanes = level <= 6 ? 3 : 4;
      return Object.assign({}, item, {
        level,
        chapter,
        genre: chInfo.genre,
        chapterTitle: chInfo.title,
        isBoss,
        lanes,
      });
    });
  }

  const campaign = makeCampaign();

  /* ---------- Komposisi Musik Orisinal & Jalur Nada Sinkron ---------- */

  const PROGRESSIONS = {
    koplo: [
      [0, 6, 5, 4], [0, 3, 6, 4], [0, 5, 2, 4], [0, 4, 5, 4], [0, 6, 3, 4],
    ],
    gamelan: [
      [0, 2, 3, 4], [0, 3, 1, 4], [0, 4, 2, 3], [0, 1, 3, 2], [0, 2, 4, 1],
    ],
    citypop: [
      [3, 4, 2, 5], [1, 4, 0, 5], [3, 2, 1, 4], [0, 5, 3, 4], [1, 2, 3, 4],
    ],
    chiptune: [
      [0, 4, 5, 3], [0, 5, 3, 4], [0, 2, 3, 4], [0, 6, 5, 4], [0, 3, 4, 0],
    ],
    synthwave: [
      [0, 5, 2, 6], [0, 5, 3, 4], [0, 2, 5, 6], [0, 6, 5, 3], [0, 3, 5, 4],
    ],
  };

  // Pola ritme melodi (daftar [langkah 0..15, durasiLangkah]) yang musikal per genre
  const MELODY_RHYTHMS = {
    koplo: [
      [[0, 2], [2, 2], [4, 2], [6, 2], [8, 4], [12, 2], [14, 2]],
      [[0, 3], [3, 1], [4, 2], [6, 2], [8, 2], [10, 2], [12, 4]],
      [[0, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]],
      [[0, 4], [4, 2], [6, 2], [8, 3], [11, 1], [12, 4]],
    ],
    gamelan: [
      [[0, 2], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]],
      [[0, 4], [4, 2], [6, 2], [8, 4], [12, 2], [14, 2]],
      [[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 4]],
      [[0, 2], [3, 2], [6, 2], [8, 2], [11, 2], [14, 2]],
    ],
    citypop: [
      [[0, 4], [4, 2], [6, 4], [10, 2], [12, 4]],
      [[0, 3], [3, 3], [6, 2], [8, 4], [12, 2], [14, 2]],
      [[2, 4], [6, 2], [8, 2], [10, 4], [14, 2]],
      [[0, 2], [2, 4], [6, 2], [8, 4], [12, 4]],
    ],
    chiptune: [
      [[0, 2], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]],
      [[0, 2], [2, 1], [3, 1], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]],
      [[0, 2], [2, 2], [4, 2], [8, 2], [10, 2], [12, 2], [14, 2]],
      [[0, 1], [2, 1], [4, 2], [6, 2], [8, 1], [10, 1], [12, 2], [14, 2]],
    ],
    synthwave: [
      [[0, 4], [4, 2], [6, 2], [8, 4], [12, 2], [14, 2]],
      [[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 2], [14, 2]],
      [[0, 2], [3, 2], [6, 2], [8, 4], [12, 2], [14, 2]],
      [[0, 2], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 4]],
    ],
  };

  function makeMotifDegrees(rng, scaleLen, count, span, bias) {
    const out = [];
    let cur = Math.floor(bias + rng() * 3);
    for (let i = 0; i < count; i++) {
      out.push(cur);
      const step = rng() < 0.62 ? (rng() < 0.5 ? 1 : -1) : (rng() < 0.5 ? 2 : -2);
      cur = clamp(cur + step, 0, Math.min(scaleLen + 3, span));
    }
    return out;
  }

  /** Satu sumber komposisi lagu -> menghasilkan event audio Web Audio & jalur notasi yang 100% sinkron. */
  function composeSong(def) {
    const rng = makeRng(def.level * 7919 + def.bpm * 131 + def.root * 17 + def.variant * 43);
    const scale = SCALES[def.scale] || SCALES.koploC;
    const scaleLen = scale.length;
    const beatSec = 60 / def.bpm;
    const stepSec = beatSec / 4;
    const barSec = beatSec * 4;
    const leadIn = barSec; // 1 birama penuh agar pemain selalu melihat nada datang dari atas
    const outroTail = Math.max(1.6, beatSec * 3.5);
    const duration = Number((leadIn + def.bars * barSec + outroTail).toFixed(3));

    const progs = PROGRESSIONS[def.genre];
    const progA = progs[def.variant % progs.length];
    const progB = progs[(def.variant + 2) % progs.length];
    const rhythms = MELODY_RHYTHMS[def.genre];

    const motifA = makeMotifDegrees(rng, scaleLen, 16, scaleLen + 2, 1);
    const motifB = makeMotifDegrees(rng, scaleLen, 16, scaleLen + 3, 2);
    const motifC = makeMotifDegrees(rng, scaleLen, 16, scaleLen + 3, 3);

    const audioEvents = [];
    const rawCandidates = [];
    const beats = [];

    for (let b = 0; b < def.bars; b++) {
      const barTime = leadIn + b * barSec;
      for (let bt = 0; bt < 4; bt++) {
        beats.push({ time: barTime + bt * beatSec, isBar: bt === 0, bar: b, beat: bt });
      }

      // Struktur lagu musikal: Intro (2 birama) -> Bait A -> Reff B -> Variasi C -> Puncak/Overdrive -> Penutup
      const ratio = b / def.bars;
      let section = 'A';
      if (b < 2) section = 'intro';
      else if (def.isBoss && ratio >= 0.72) section = 'climax';
      else if (ratio >= 0.34 && ratio < 0.62) section = 'B';
      else if (ratio >= 0.62 && ratio < 0.78) section = 'C';
      else if (ratio >= 0.78) section = 'B';

      const prog = (section === 'B' || section === 'climax') ? progB : progA;
      const chordDeg = prog[b % prog.length];
      const bassRoot = scaleNote(def.root - 24, scale, chordDeg);
      const chordRoot = scaleNote(def.root - 12, scale, chordDeg);

      // Akor / harmoni pengiring
      const chordMidis = def.genre === 'citypop'
        ? [chordRoot, scaleNote(def.root - 12, scale, chordDeg + 2), scaleNote(def.root - 12, scale, chordDeg + 4), scaleNote(def.root - 12, scale, chordDeg + 6)]
        : def.genre === 'gamelan'
          ? [chordRoot, scaleNote(def.root - 12, scale, chordDeg + 2), scaleNote(def.root - 12, scale, chordDeg + 4)]
          : [chordRoot, scaleNote(def.root - 12, scale, chordDeg + 2), scaleNote(def.root - 12, scale, chordDeg + 4)];

      if (def.genre === 'citypop') {
        audioEvents.push({ time: barTime, duration: stepSec * 6, part: 'chord', midis: chordMidis, velocity: 0.72, genre: def.genre });
        audioEvents.push({ time: barTime + stepSec * 8, duration: stepSec * 6, part: 'chord', midis: chordMidis, velocity: 0.64, genre: def.genre });
      } else if (def.genre === 'synthwave') {
        audioEvents.push({ time: barTime, duration: barSec * 0.96, part: 'chord', midis: chordMidis, velocity: 0.62, genre: def.genre });
      } else if (def.genre === 'koplo') {
        for (const st of [2, 6, 10, 14]) {
          audioEvents.push({ time: barTime + st * stepSec, duration: stepSec * 1.6, part: 'chord', midis: chordMidis, velocity: 0.55, genre: def.genre });
        }
      } else if (def.genre === 'gamelan') {
        // Gong ageng dalam tiap 2 birama + bonang penerus
        if (b % 2 === 0) {
          audioEvents.push({ time: barTime, duration: barSec * 1.7, part: 'gong', midi: bassRoot, velocity: 0.88, genre: def.genre });
        }
        for (let st = 0; st < 16; st += 4) {
          const bm = scaleNote(def.root, scale, chordDeg + (st % 8 === 0 ? 0 : 2));
          audioEvents.push({ time: barTime + st * stepSec, duration: stepSec * 2.5, part: 'bonang', midi: bm, velocity: 0.48, genre: def.genre });
        }
      } else if (def.genre === 'chiptune') {
        // Arpeggio 8-bit cepat mengiringi harmoni
        const arpStep = (section === 'B' || section === 'climax') ? 2 : 4;
        for (let st = 0; st < 16; st += arpStep) {
          const pick = chordMidis[(st / arpStep) % chordMidis.length] + 12;
          audioEvents.push({ time: barTime + st * stepSec, duration: stepSec * (arpStep * 0.85), part: 'arp', midi: pick, velocity: 0.42, genre: def.genre });
        }
      }

      // Garis Bas khas tiap genre
      if (def.genre === 'koplo') {
        const bassPat = [[0, 0], [3, 4], [6, 0], [8, 0], [10, 4], [14, 2]];
        for (const [st, off] of bassPat) {
          audioEvents.push({ time: barTime + st * stepSec, duration: stepSec * 2.2, part: 'bass', midi: scaleNote(def.root - 24, scale, chordDeg + off), velocity: 0.85, genre: def.genre });
        }
      } else if (def.genre === 'gamelan') {
        for (const st of [0, 4, 8, 12]) {
          audioEvents.push({ time: barTime + st * stepSec, duration: stepSec * 3.2, part: 'bass', midi: scaleNote(def.root - 24, scale, chordDeg + (st === 8 ? 2 : 0)), velocity: 0.78, genre: def.genre });
        }
      } else if (def.genre === 'citypop') {
        const slap = [[0, 0, 2], [3, 0, 1], [6, 7, 2], [8, 0, 2], [11, 5, 1], [14, 7, 2]];
        for (const [st, semi, len] of slap) {
          audioEvents.push({ time: barTime + st * stepSec, duration: stepSec * len, part: 'bass', midi: bassRoot + semi, velocity: 0.86, genre: def.genre });
        }
      } else if (def.genre === 'chiptune') {
        for (let st = 0; st < 16; st += 2) {
          const oct = st % 4 === 2 ? 12 : 0;
          audioEvents.push({ time: barTime + st * stepSec, duration: stepSec * 1.7, part: 'bass', midi: bassRoot + oct, velocity: 0.78, genre: def.genre });
        }
      } else {
        // Synthwave sawtooth 8th berdenyut
        for (let st = 0; st < 16; st += 2) {
          const vel = st % 4 === 0 ? 0.86 : 0.62;
          audioEvents.push({ time: barTime + st * stepSec, duration: stepSec * 1.6, part: 'bass', midi: bassRoot + (st === 14 ? 12 : 0), velocity: vel, genre: def.genre });
        }
      }

      // Perkusi / Kendang / Drum khas tiap genre
      const isFill = (b % 4 === 3);
      if (def.genre === 'koplo') {
        for (const st of [0, 6, 10, 14]) {
          audioEvents.push({ time: barTime + st * stepSec, duration: 0.16, part: 'kendangDut', midi: 42, velocity: st === 0 ? 0.95 : 0.82, genre: def.genre });
        }
        const takSteps = isFill ? [2, 4, 8, 11, 12, 13, 15] : [3, 4, 8, 12, 15];
        for (const st of takSteps) {
          audioEvents.push({ time: barTime + st * stepSec, duration: 0.09, part: 'kendangTak', midi: 60, velocity: 0.8, genre: def.genre });
        }
        for (let st = 0; st < 16; st += 2) {
          audioEvents.push({ time: barTime + st * stepSec, duration: 0.05, part: 'hat', midi: 80, velocity: st % 4 === 2 ? 0.55 : 0.35, genre: def.genre });
        }
      } else if (def.genre === 'gamelan') {
        for (const st of [0, 8, 10]) {
          audioEvents.push({ time: barTime + st * stepSec, duration: 0.14, part: 'kick', midi: 38, velocity: st === 0 ? 0.9 : 0.74, genre: def.genre });
        }
        for (const st of [4, 12]) {
          audioEvents.push({ time: barTime + st * stepSec, duration: 0.1, part: 'kendangTak', midi: 58, velocity: 0.68, genre: def.genre });
        }
        for (let st = 0; st < 16; st += 2) {
          audioEvents.push({ time: barTime + st * stepSec, duration: 0.05, part: 'hat', midi: 82, velocity: 0.38, genre: def.genre });
        }
      } else {
        const kickSteps = def.genre === 'citypop' ? [0, 6, 8, 14] : [0, 4, 8, 12];
        for (const st of kickSteps) {
          audioEvents.push({ time: barTime + st * stepSec, duration: 0.15, part: 'kick', midi: 36, velocity: 0.9, genre: def.genre });
        }
        const snareSteps = isFill ? [4, 10, 12, 14] : [4, 12];
        for (const st of snareSteps) {
          audioEvents.push({ time: barTime + st * stepSec, duration: 0.12, part: 'snare', midi: 50, velocity: 0.82, genre: def.genre });
        }
        const hatStep = (def.genre === 'chiptune' || section === 'B' || section === 'climax') ? 2 : 4;
        for (let st = 0; st < 16; st += hatStep) {
          audioEvents.push({ time: barTime + st * stepSec, duration: 0.045, part: 'hat', midi: 84, velocity: st % 4 === 2 ? 0.5 : 0.34, genre: def.genre });
        }
      }

      // Melodi Utama (Lead) - SUMBER LANGSUNG bagi notasi jalur!
      const rhythmIdx = (def.variant + b + (section === 'B' ? 1 : section === 'C' ? 2 : 0)) % rhythms.length;
      const pattern = rhythms[rhythmIdx];
      const motif = section === 'B' ? motifB : section === 'C' ? motifC : motifA;

      for (let pIdx = 0; pIdx < pattern.length; pIdx++) {
        const [st, durSteps] = pattern[pIdx];
        // Di birama intro, mainkan nada kunci yang lebih lapang supaya pemanasan terasa enak
        if (section === 'intro' && pIdx % 2 === 1) continue;

        const degOffset = motif[(b * 3 + pIdx) % motif.length];
        const octaveLift = (section === 'climax' || (section === 'B' && pIdx % 4 === 0)) ? 12 : 0;
        const midi = scaleNote(def.root, scale, chordDeg + degOffset) + octaveLift;
        const evTime = Number((barTime + st * stepSec).toFixed(4));
        const evDur = Number((durSteps * stepSec * 0.88).toFixed(4));

        audioEvents.push({
          time: evTime,
          duration: evDur,
          part: 'lead',
          midi,
          velocity: section === 'climax' ? 0.95 : 0.84,
          genre: def.genre,
        });

        rawCandidates.push({
          time: evTime,
          durSteps,
          durSec: durSteps * stepSec,
          midi,
          bar: b,
          step: st,
          section,
        });
      }
    }

    audioEvents.sort((a, b) => a.time - b.time);

    // Turunkan daftar notasi jalur (notes) LANGSUNG dari event lead di atas,
    // dengan kurva kesulitan halus dari Lv 1 (santai 3 jalur) sampai Lv 50 (intens 4 jalur).
    const lanes = def.lanes;
    const levelNorm = (def.level - 1) / 49; // 0..1
    // Jarak minimum antar notasi (detik): Lv 1 lapang ~0.46s, Lv 50 cepat namun tetap nyaman ~0.22s
    const minGap = def.isBoss
      ? Math.max(0.21, 0.36 - def.chapter * 0.03)
      : Math.max(0.23, 0.46 - levelNorm * 0.22);

    const allowHold = def.level >= 3;
    const allowSlide = def.level >= 13;
    const holdProb = !allowHold ? 0
      : def.genre === 'citypop' ? 0.28
      : def.genre === 'synthwave' ? 0.22
      : def.genre === 'koplo' ? 0.14
      : 0.16;
    const slideProb = !allowSlide ? 0
      : def.genre === 'citypop' ? 0.2
      : def.genre === 'synthwave' ? 0.22
      : def.genre === 'gamelan' ? 0.14
      : 0.15;

    // Cari rentang pitch melodi lagu ini agar pemetaan jalur mengikuti tinggi-rendah nada secara musikal
    let minMidi = 999;
    let maxMidi = -999;
    for (let i = 0; i < rawCandidates.length; i++) {
      if (rawCandidates[i].midi < minMidi) minMidi = rawCandidates[i].midi;
      if (rawCandidates[i].midi > maxMidi) maxMidi = rawCandidates[i].midi;
    }
    const midiSpan = Math.max(4, maxMidi - minMidi);

    const notes = [];
    let lastNoteTime = -10;
    let laneBusyUntil = new Array(lanes).fill(-10);
    let prevLane = Math.floor(lanes / 2);
    let sameLaneRun = 0;

    for (let i = 0; i < rawCandidates.length; i++) {
      const c = rawCandidates[i];
      if (c.time > duration - outroTail + 0.05) continue;
      if (c.time - lastNoteTime < minGap - 0.005) continue;

      // Kontur pitch -> jalur (nada rendah ke kiri, tinggi ke kanan)
      const normPitch = (c.midi - minMidi) / midiSpan;
      let lane = clamp(Math.floor(normPitch * lanes), 0, lanes - 1);

      // Jaga dinamika jalur: hindari deret panjang di satu jalur yang sama agar panggung menari penuh warna
      if (lane === prevLane) {
        if (sameLaneRun >= 1 || (i > 0 && rawCandidates[i - 1].midi !== c.midi && rng() < 0.72)) {
          const dir = lane === 0 ? 1 : lane === lanes - 1 ? -1 : (c.midi >= (i > 0 ? rawCandidates[i - 1].midi : c.midi) ? 1 : -1);
          lane = clamp(lane + dir, 0, lanes - 1);
        }
      }
      if (laneBusyUntil[lane] > c.time - 0.08) {
        let alt = -1;
        for (let l = 0; l < lanes; l++) {
          if (laneBusyUntil[l] <= c.time - 0.08) { alt = l; break; }
        }
        if (alt === -1) continue;
        lane = alt;
      }

      const nextCand = rawCandidates[i + 1];
      const gapToNext = nextCand ? nextCand.time - c.time : 2.0;

      let kind = 'tap';
      let noteDur = 0;
      let targetLane = lane;

      const roll = rng();
      if (allowSlide && gapToNext >= Math.max(0.42, minGap * 1.4) && roll < slideProb && c.section !== 'intro') {
        kind = 'slide';
        const dir = lane === 0 ? 1 : lane === lanes - 1 ? -1 : (rng() < 0.5 ? 1 : -1);
        targetLane = lane + dir;
        noteDur = Math.min(0.24, gapToNext * 0.45);
        laneBusyUntil[targetLane] = c.time + noteDur + 0.12;
      } else if (allowHold && c.durSteps >= 3 && gapToNext >= 0.45 && roll < slideProb + holdProb) {
        kind = 'hold';
        noteDur = Number(Math.min(c.durSec * 0.9, gapToNext - 0.14, beatSec * 2.2).toFixed(3));
        if (noteDur < 0.24) {
          kind = 'tap';
          noteDur = 0;
        }
      }

      const note = {
        id: notes.length,
        time: c.time,
        lane,
        kind,
        duration: noteDur,
        targetLane,
        pitch: c.midi,
        bar: c.bar,
        section: c.section,
      };
      notes.push(note);
      lastNoteTime = c.time;
      laneBusyUntil[lane] = c.time + noteDur + 0.08;
      const endLane = kind === 'slide' ? targetLane : lane;
      sameLaneRun = endLane === prevLane ? sameLaneRun + 1 : 0;
      prevLane = endLane;
    }

    // Pastikan tidak pernah ada lagu kosong
    if (notes.length < 24) {
      for (let b = 0; b < def.bars; b++) {
        const t = Number((leadIn + b * barSec).toFixed(4));
        if (!notes.some((n) => Math.abs(n.time - t) < 0.15)) {
          notes.push({ id: notes.length, time: t, lane: b % lanes, kind: 'tap', duration: 0, targetLane: b % lanes, pitch: def.root, bar: b, section: 'A' });
          audioEvents.push({ time: t, duration: beatSec * 0.5, part: 'lead', midi: def.root, velocity: 0.8, genre: def.genre });
        }
      }
      notes.sort((a, b) => a.time - b.time);
      audioEvents.sort((a, b) => a.time - b.time);
    }

    return {
      def,
      bpm: def.bpm,
      beatSec,
      stepSec,
      barSec,
      leadIn,
      outroTail,
      duration,
      lanes,
      beats,
      audioEvents,
      notes,
    };
  }

  /* ---------- Logika Permainan Murni (Diuji di Node) ---------- */
  function createRound(levelDef, onEvent) {
    const emit = onEvent || function () {};
    const song = composeSong(levelDef);
    const notes = song.notes.map((n) => Object.assign({}, n, {
      judged: false,
      result: null,      // 'perfect' | 'good' | 'miss'
      holding: false,
      holdDone: false,
      holdEnd: n.time + n.duration,
      slideActive: false,
      slideDone: false,
      hitAt: -1,
    }));

    const totalNotes = notes.length;
    // Normalisasi poin supaya kemenangan bagus selalu berada di 1.800 - 3.600 poin (15-30 gold pada per:120, max:35)
    const baseNoteScore = 1600 / Math.max(36, totalNotes);
    const missEnergyPenalty = levelDef.chapter === 1 ? 6.0 : levelDef.chapter === 2 ? 6.8 : levelDef.chapter <= 4 ? 7.5 : 8.2;

    const round = {
      levelDef,
      song,
      notes,
      totalNotes,
      lanes: song.lanes,
      songTime: 0,
      score: 0,
      rawScore: 0,
      combo: 0,
      maxCombo: 0,
      perfect: 0,
      good: 0,
      miss: 0,
      energy: 100,
      overdriveCharge: 0,
      overdriveTimer: 0,
      overdriveCount: 0,
      laneDown: new Array(song.lanes).fill(false),
      lastBeatIndex: -1,
      beatPulse: 0,
      done: false,
      result: null,
      stars: 0,
      accuracy: 100,
    };

    function computeAccuracy() {
      const judged = round.perfect + round.good + round.miss;
      if (judged === 0) return 100;
      return Math.round(((round.perfect + round.good * 0.65) / judged) * 100);
    }

    function addScore(mult) {
      const comboBonus = 1 + Math.min(0.32, round.combo * 0.008);
      const ovMult = round.overdriveTimer > 0 ? 2 : 1;
      round.rawScore += baseNoteScore * mult * comboBonus * ovMult;
      round.score = Math.round(round.rawScore);
    }

    function chargeOverdrive(amount) {
      if (round.overdriveTimer > 0) return;
      round.overdriveCharge = Math.min(100, round.overdriveCharge + amount);
      if (round.overdriveCharge >= 100) {
        round.overdriveCharge = 0;
        round.overdriveTimer = OVERDRIVE_DURATION;
        round.overdriveCount += 1;
        emit('overdrive', { count: round.overdriveCount });
      }
    }

    function registerHit(note, grade, extraMult) {
      note.judged = true;
      note.result = grade;
      note.hitAt = round.songTime;
      const isPerfect = grade === 'perfect';
      if (isPerfect) {
        round.perfect += 1;
        round.combo += 1;
        round.energy = Math.min(100, round.energy + (round.overdriveTimer > 0 ? 3.8 : 2.4));
        chargeOverdrive(8.5);
        addScore(1.0 * (extraMult || 1));
      } else {
        round.good += 1;
        round.combo += 1;
        round.energy = Math.min(100, round.energy + 1.1);
        chargeOverdrive(4.2);
        addScore(0.65 * (extraMult || 1));
      }
      if (round.combo > round.maxCombo) round.maxCombo = round.combo;
      round.accuracy = computeAccuracy();
      emit('judge', {
        grade,
        note,
        lane: note.kind === 'slide' && note.slideDone ? note.targetLane : note.lane,
        combo: round.combo,
        overdrive: round.overdriveTimer > 0,
      });
    }

    function registerMiss(note, reason) {
      if (note.judged && note.result === 'miss') return;
      if (!note.judged) {
        note.judged = true;
        note.result = 'miss';
        round.miss += 1;
      }
      note.holding = false;
      note.slideActive = false;
      round.combo = 0;
      round.energy = Math.max(0, round.energy - missEnergyPenalty);
      round.accuracy = computeAccuracy();
      emit('judge', { grade: 'miss', note, lane: note.lane, combo: 0, reason: reason || 'late' });
      if (round.energy <= 0 && !round.done) {
        finishRound('lose', 'Semangat Panggung Padam');
      }
    }

    function finishRound(result, reason) {
      if (round.done) return;
      round.done = true;
      round.result = result;
      const totalJudged = Math.max(1, round.perfect + round.good + round.miss);
      const finalAcc = Math.round(((round.perfect + round.good * 0.65) / totalJudged) * 100);
      round.accuracy = finalAcc;

      if (result === 'win') {
        // Bonus ketuntasan kecil berdasarkan sisa energi
        round.rawScore += Math.round(round.energy * 1.4);
        round.score = Math.round(round.rawScore);
        round.stars = finalAcc >= STAR3_ACC ? 3 : finalAcc >= STAR2_ACC ? 2 : 1;
      } else {
        round.stars = 0;
      }
      emit('end', {
        result: round.result,
        stars: round.stars,
        score: round.score,
        accuracy: round.accuracy,
        maxCombo: round.maxCombo,
        perfect: round.perfect,
        good: round.good,
        miss: round.miss,
        reason: reason || '',
      });
    }

    function findCandidateNote(lane, now) {
      let best = null;
      let bestAbs = Infinity;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.judged) continue;
        if (n.lane !== lane) continue;
        const diff = n.time - now;
        if (diff > 0.22) break; // karena terurut waktu
        const abs = Math.abs(diff);
        if (abs <= MISS_WIN + 0.025 && abs < bestAbs) {
          bestAbs = abs;
          best = n;
        }
      }
      return best;
    }

    /** Dipanggil saat pemain menekan/menyentuh jalur (0..lanes-1). */
    round.pressLane = function (lane) {
      if (round.done || lane < 0 || lane >= round.lanes) return null;
      round.laneDown[lane] = true;
      const now = round.songTime;

      // 1. Cek apakah ini menyelesaikan nada SLIDE yang sedang menunggu ke targetLane ini!
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.kind !== 'slide' || n.slideDone) continue;
        if (n.targetLane === lane && n.slideActive && now <= n.time + SLIDE_WINDOW + 0.08) {
          n.slideActive = false;
          n.slideDone = true;
          addScore(0.35);
          emit('slideComplete', { note: n, lane });
          return 'slide-complete';
        }
        // Ramah keyboard/1-jari: bila pemain langsung menekan targetLane saat slide tepat di garis pukul
        if (!n.judged && n.targetLane === lane && Math.abs(n.time - now) <= GOOD_WIN) {
          n.slideDone = true;
          const grade = Math.abs(n.time - now) <= PERFECT_WIN ? 'perfect' : 'good';
          registerHit(n, grade, 1.2);
          emit('slideComplete', { note: n, lane });
          return grade;
        }
      }

      // 2. Cek nada normal / hold / awal slide pada jalur ini
      const cand = findCandidateNote(lane, now);
      if (!cand) return null;

      const abs = Math.abs(cand.time - now);
      if (abs <= PERFECT_WIN) {
        if (cand.kind === 'hold') {
          cand.holding = true;
          registerHit(cand, 'perfect', 0.85);
        } else if (cand.kind === 'slide') {
          cand.slideActive = true;
          registerHit(cand, 'perfect', 0.9);
        } else {
          registerHit(cand, 'perfect', 1.0);
        }
        return 'perfect';
      }
      if (abs <= GOOD_WIN) {
        if (cand.kind === 'hold') {
          cand.holding = true;
          registerHit(cand, 'good', 0.85);
        } else if (cand.kind === 'slide') {
          cand.slideActive = true;
          registerHit(cand, 'good', 0.9);
        } else {
          registerHit(cand, 'good', 1.0);
        }
        return 'good';
      }
      // Terlalu cepat/terlalu lambat di dekat nada -> LEWAT
      registerMiss(cand, 'early');
      return 'miss';
    };

    /** Dipanggil saat jari mengusap dari fromLane ke toLane (nada geser sentuh). */
    round.swipeLane = function (fromLane, toLane) {
      if (round.done || fromLane === toLane) return false;
      const now = round.songTime;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.kind !== 'slide' || n.slideDone) continue;
        const dirMatch = Math.sign(toLane - fromLane) === Math.sign(n.targetLane - n.lane);
        if (!dirMatch) continue;
        if (n.slideActive && now <= n.time + SLIDE_WINDOW + 0.08) {
          n.slideActive = false;
          n.slideDone = true;
          addScore(0.35);
          emit('slideComplete', { note: n, lane: n.targetLane });
          return true;
        }
        if (!n.judged && (n.lane === fromLane || n.targetLane === toLane) && Math.abs(n.time - now) <= GOOD_WIN + 0.04) {
          n.slideDone = true;
          const grade = Math.abs(n.time - now) <= PERFECT_WIN + 0.015 ? 'perfect' : 'good';
          registerHit(n, grade, 1.25);
          emit('slideComplete', { note: n, lane: n.targetLane });
          return true;
        }
      }
      return false;
    };

    /** Dipanggil saat pemain melepas jalur. */
    round.releaseLane = function (lane) {
      if (lane < 0 || lane >= round.lanes) return;
      round.laneDown[lane] = false;
      if (round.done) return;
      const now = round.songTime;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (!n.holding || n.lane !== lane) continue;
        n.holding = false;
        const remaining = n.holdEnd - now;
        if (remaining <= HOLD_RELEASE_TOL) {
          n.holdDone = true;
          addScore(0.4);
          emit('holdEnd', { note: n, lane, perfect: Math.abs(remaining) <= 0.08 });
        } else {
          const frac = (now - n.time) / Math.max(0.1, n.duration);
          if (frac < 0.35) {
            // Dilepas terlalu cepat sebelum sempat ditahan
            round.combo = 0;
            emit('holdDrop', { note: n, lane });
          } else {
            n.holdDone = true;
            addScore(0.18);
          }
        }
      }
    };

    function advance(dt) {
      if (round.done || dt <= 0) return;
      round.songTime += dt;

      if (round.overdriveTimer > 0) {
        round.overdriveTimer = Math.max(0, round.overdriveTimer - dt);
        round.energy = Math.min(100, round.energy + dt * 1.4);
      }

      // Denyut panggung mengikuti ketukan BPM lagu
      round.beatPulse = Math.max(0, round.beatPulse - dt * 3.8);
      while (round.lastBeatIndex + 1 < song.beats.length && song.beats[round.lastBeatIndex + 1].time <= round.songTime) {
        round.lastBeatIndex += 1;
        const b = song.beats[round.lastBeatIndex];
        round.beatPulse = b.isBar ? 1.0 : 0.62;
      }

      const now = round.songTime;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        // Nada hold selesai otomatis bila masih ditahan sampai ujung
        if (n.holding && !n.holdDone) {
          if (now >= n.holdEnd) {
            n.holding = false;
            n.holdDone = true;
            addScore(0.4);
            emit('holdEnd', { note: n, lane: n.lane, perfect: true });
          }
        }
        // Nada slide yang sudah ditekan awalnya: jika jendela geser lewat, tutup rapi
        if (n.slideActive && now > n.time + SLIDE_WINDOW + 0.08) {
          n.slideActive = false;
        }
        // Nada terlewat garis pukul melebihi batas MISS_WIN
        if (!n.judged && now > n.time + MISS_WIN) {
          registerMiss(n, 'miss');
          if (round.done) return;
        }
      }

      // Cek akhir lagu
      if (now >= song.duration) {
        // Pastikan semua nada belum dinilai dianggap lewat
        for (let i = 0; i < notes.length; i++) {
          if (!notes[i].judged) {
            notes[i].judged = true;
            notes[i].result = 'miss';
            round.miss += 1;
          }
        }
        const totalJudged = Math.max(1, round.perfect + round.good + round.miss);
        const finalAcc = Math.round(((round.perfect + round.good * 0.65) / totalJudged) * 100);
        if (round.energy > 0 && finalAcc >= MIN_WIN_ACC) {
          finishRound('win', 'Lagu Tuntas!');
        } else {
          finishRound('lose', 'Akurasi di bawah 55%');
        }
      }
    }

    round.update = function (dt) {
      advance(dt);
    };

    /** Sinkronkan waktu permainan langsung ke jam AudioContext yang berjalan. */
    round.syncTime = function (targetSongTime) {
      if (round.done) return;
      const diff = targetSongTime - round.songTime;
      if (diff <= 0) return;
      // Langkah halus agar penilaian hold/miss tetap stabil walau terjadi stutter tab
      let rem = Math.min(diff, 0.25);
      while (rem > 0 && !round.done) {
        const step = Math.min(rem, 1 / 60);
        advance(step);
        rem -= step;
      }
    };

    return round;
  }

  /* ---------- Antarmuka ---------- */
  const Supis = window.Supis;
  const { sound, skins } = Supis;

  // Efek suara antarmuka & umpan balik ketukan (lewat bus sfx)
  sound.define({
    'kilat-pas': [['triangle', 1046, 1318, 0.055, 0.22, 0], ['sine', 2093, 2093, 0.04, 0.09, 0]],
    'kilat-bagus': [['triangle', 784, 880, 0.05, 0.17, 0]],
    'kilat-slide': [['sine', 660, 1480, 0.09, 0.2, 0], ['triangle', 1320, 1760, 0.07, 0.14, 0.03]],
    'kilat-hold': [['sine', 1175, 1568, 0.08, 0.16, 0]],
    'kilat-lewat': [['sawtooth', 190, 115, 0.09, 0.16, 0]],
    'kilat-overdrive': [
      ['triangle', 523, 784, 0.09, 0.2, 0],
      ['triangle', 784, 1047, 0.11, 0.22, 0.07],
      ['sine', 1568, 2093, 0.2, 0.18, 0.14],
    ],
  });

  /* ---------- Mesin Audio Sintesis Web Audio (5 Genre Orisinal) ---------- */
  function createAudioEngine() {
    const AHEAD = 0.26;
    const TICK_MS = 40;
    const PULSE_HARMONICS = [0, 1, 0.65, 0.35, 0.15, 0.22, 0.1, 0.08];

    let stage = null;
    let currentSong = null;
    let nextIdx = 0;
    let audioOrigin = 0;
    let ticker = 0;
    let running = false;

    function buildStage(ctx, bus) {
      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(bus);

      const noiseBuf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * 0.4)), ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      const pulseWave = ctx.createPeriodicWave
        ? ctx.createPeriodicWave(new Float32Array(PULSE_HARMONICS.length), Float32Array.from(PULSE_HARMONICS))
        : null;

      return { ctx, master, voices: new Set(), noiseBuf, pulseWave };
    }

    function trackVoice(st, sources, endNode, startAt, stopAt) {
      let left = sources.length;
      for (let i = 0; i < sources.length; i++) {
        const src = sources[i];
        st.voices.add(src);
        src.onended = () => {
          try { src.disconnect(); } catch (e) { /* abaikan */ }
          st.voices.delete(src);
          left -= 1;
          if (left <= 0) {
            try { endNode.disconnect(); } catch (e) { /* abaikan */ }
          }
        };
        try {
          src.start(startAt);
          src.stop(stopAt);
        } catch (e) {
          st.voices.delete(src);
        }
      }
    }

    function playEvent(st, ev, at) {
      const ctx = st.ctx;
      const vel = ev.velocity || 0.7;
      const dur = Math.max(0.04, ev.duration || 0.15);

      if (ev.part === 'kick') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, at);
        osc.frequency.exponentialRampToValueAtTime(42, at + 0.11);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(0.32 * vel, at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
        osc.connect(g).connect(st.master);
        trackVoice(st, [osc], g, at, at + 0.18);
        return;
      }

      if (ev.part === 'kendangDut') {
        // Suara kendang koplo khas "dut-blang" dengan ayunan nada naik-turun
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(175, at);
        osc.frequency.exponentialRampToValueAtTime(72, at + 0.055);
        osc.frequency.exponentialRampToValueAtTime(108, at + 0.1);
        osc.frequency.exponentialRampToValueAtTime(58, at + 0.18);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(0.3 * vel, at + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
        osc.connect(g).connect(st.master);
        trackVoice(st, [osc], g, at, at + 0.22);
        return;
      }

      if (ev.part === 'kendangTak') {
        const src = ctx.createBufferSource();
        src.buffer = st.noiseBuf;
        const flt = ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.value = 1850;
        flt.Q.value = 1.6;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(460, at);
        osc.frequency.exponentialRampToValueAtTime(220, at + 0.055);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(0.22 * vel, at + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.085);
        src.connect(flt).connect(g);
        osc.connect(g);
        g.connect(st.master);
        trackVoice(st, [src, osc], g, at, at + 0.1);
        return;
      }

      if (ev.part === 'snare' || ev.part === 'hat') {
        const isHat = ev.part === 'hat';
        const src = ctx.createBufferSource();
        src.buffer = st.noiseBuf;
        const flt = ctx.createBiquadFilter();
        flt.type = isHat ? 'highpass' : 'bandpass';
        flt.frequency.value = isHat ? 6400 : (ev.genre === 'synthwave' ? 1400 : 1900);
        flt.Q.value = isHat ? 0.7 : 0.9;
        const g = ctx.createGain();
        const ring = isHat ? 0.045 : (ev.genre === 'synthwave' ? 0.16 : 0.1);
        const amp = (isHat ? 0.09 : 0.22) * vel;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(amp, at + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, at + ring);
        src.connect(flt).connect(g).connect(st.master);
        trackVoice(st, [src], g, at, at + ring + 0.02);
        return;
      }

      if (ev.part === 'gong') {
        // Gong ageng dalam dengan resonansi logam lembut
        const hz = midiToHz(ev.midi || 40);
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = 'sine';
        o2.type = 'triangle';
        o1.frequency.value = hz;
        o2.frequency.value = hz * 1.49;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(0.22 * vel, at + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, at + Math.min(2.2, dur));
        o1.connect(g);
        o2.connect(g);
        g.connect(st.master);
        trackVoice(st, [o1, o2], g, at, at + Math.min(2.3, dur + 0.06));
        return;
      }

      if (ev.part === 'chord' && ev.midis && ev.midis.length) {
        const g = ctx.createGain();
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = ev.genre === 'citypop' ? 1600 : ev.genre === 'synthwave' ? 1200 : 1400;
        const amp = (0.14 * vel) / Math.sqrt(ev.midis.length);
        const atk = ev.genre === 'synthwave' ? 0.08 : 0.015;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(amp, at + atk);
        g.gain.setTargetAtTime(amp * 0.55, at + atk, Math.max(0.05, dur * 0.35));
        g.gain.linearRampToValueAtTime(0.0001, at + dur + 0.05);
        flt.connect(g).connect(st.master);

        const srcs = [];
        for (let i = 0; i < ev.midis.length; i++) {
          const osc = ctx.createOscillator();
          osc.type = ev.genre === 'synthwave' ? 'sawtooth' : 'triangle';
          osc.frequency.value = midiToHz(ev.midis[i]);
          osc.detune.value = (i % 2 ? 4 : -4);
          osc.connect(flt);
          srcs.push(osc);
        }
        trackVoice(st, srcs, g, at, at + dur + 0.08);
        return;
      }

      // Bas, Lead, Bonang, Arp
      const hz = midiToHz(ev.midi || 60);
      const g = ctx.createGain();

      if (ev.part === 'bonang' || (ev.part === 'lead' && ev.genre === 'gamelan')) {
        // Saron / Bonang logam berkilau dengan harmonik ganjil
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = 'sine';
        o2.type = 'triangle';
        o1.frequency.value = hz;
        o2.frequency.value = hz * 2.74;
        const g2 = ctx.createGain();
        g2.gain.value = 0.28;
        const amp = (ev.part === 'lead' ? 0.2 : 0.11) * vel;
        const ring = Math.min(0.45, dur + 0.14);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(amp, at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, at + ring);
        o1.connect(g);
        o2.connect(g2).connect(g);
        g.connect(st.master);
        trackVoice(st, [o1, o2], g, at, at + ring + 0.02);
        return;
      }

      if (ev.part === 'bass') {
        const osc = ctx.createOscillator();
        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        osc.type = ev.genre === 'synthwave' ? 'sawtooth' : ev.genre === 'citypop' ? 'sawtooth' : 'triangle';
        osc.frequency.value = hz;
        flt.frequency.setValueAtTime(ev.genre === 'citypop' ? 1200 : ev.genre === 'synthwave' ? 680 : 520, at);
        if (ev.genre === 'citypop') flt.frequency.exponentialRampToValueAtTime(320, at + Math.min(0.14, dur));
        const amp = (ev.genre === 'synthwave' ? 0.16 : 0.22) * vel;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(amp, at + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.03);
        osc.connect(flt).connect(g).connect(st.master);
        trackVoice(st, [osc], g, at, at + dur + 0.05);
        return;
      }

      if (ev.part === 'arp') {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(0.075 * vel, at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.02);
        osc.connect(g).connect(st.master);
        trackVoice(st, [osc], g, at, at + dur + 0.03);
        return;
      }

      // Lead untuk Koplo, City Pop, Chiptune, Synthwave
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      if (ev.genre === 'chiptune') {
        if (st.pulseWave) osc.setPeriodicWave(st.pulseWave);
        else osc.type = 'square';
        flt.frequency.value = 3400;
      } else if (ev.genre === 'synthwave') {
        osc.type = 'sawtooth';
        flt.frequency.value = 2100;
      } else if (ev.genre === 'citypop') {
        osc.type = 'triangle';
        flt.frequency.value = 2600;
      } else {
        // Suling / lead dangdut koplo cerah
        osc.type = 'triangle';
        flt.frequency.value = 2800;
      }
      osc.frequency.value = hz;
      const amp = (ev.genre === 'chiptune' ? 0.14 : ev.genre === 'synthwave' ? 0.15 : 0.21) * vel;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(amp, at + 0.008);
      g.gain.setTargetAtTime(amp * 0.65, at + 0.02, 0.08);
      g.gain.linearRampToValueAtTime(0.0001, at + dur + 0.04);
      osc.connect(flt).connect(g).connect(st.master);
      trackVoice(st, [osc], g, at, at + dur + 0.07);
    }

    function pump() {
      if (!stage || !currentSong || !running) return;
      const ctx = stage.ctx;
      if (ctx.state !== 'running') return;
      const horizon = ctx.currentTime - audioOrigin + AHEAD;
      const list = currentSong.audioEvents;
      while (nextIdx < list.length && list[nextIdx].time <= horizon) {
        const ev = list[nextIdx++];
        const at = audioOrigin + ev.time;
        if (at >= ctx.currentTime - 0.04) {
          playEvent(stage, ev, Math.max(ctx.currentTime + 0.005, at));
        }
      }
    }

    function stop() {
      running = false;
      if (ticker) {
        clearInterval(ticker);
        ticker = 0;
      }
      if (!stage) return;
      const old = stage;
      stage = null;
      try {
        const now = old.ctx.currentTime;
        old.master.gain.cancelScheduledValues(now);
        old.master.gain.setTargetAtTime(0, now, 0.012);
        for (const v of old.voices) {
          try { v.stop(now + 0.04); } catch (e) { /* sudah berhenti */ }
        }
        setTimeout(() => {
          try { old.master.disconnect(); } catch (e) { /* abaikan */ }
        }, 120);
      } catch (e) {
        /* abaikan galat cleanup audio */
      }
    }

    function start(song, fromSongTime) {
      stop();
      currentSong = song;
      if (Supis.bot || sound.muted || sound.volume('music') <= 0) return false;
      let ctx = null;
      let bus = null;
      try {
        ctx = sound.context && sound.context();
        bus = sound.bus && sound.bus('music');
      } catch (e) {
        return false;
      }
      if (!ctx || !bus) return false;

      if (ctx.state !== 'running' && ctx.resume) {
        try {
          const p = ctx.resume();
          if (p && p.catch) p.catch(() => {});
        } catch (e) { /* abaikan */ }
      }

      stage = buildStage(ctx, bus);
      audioOrigin = ctx.currentTime - fromSongTime;
      const list = song.audioEvents;
      nextIdx = 0;
      while (nextIdx < list.length && list[nextIdx].time < fromSongTime - 0.01) nextIdx++;

      stage.master.gain.setValueAtTime(0.0001, ctx.currentTime);
      stage.master.gain.linearRampToValueAtTime(0.92, ctx.currentTime + 0.04);
      running = true;
      ticker = setInterval(pump, TICK_MS);
      pump();
      return true;
    }

    return {
      start,
      stop,
      isClockActive() {
        return Boolean(running && stage && stage.ctx && stage.ctx.state === 'running' && !Supis.bot && !sound.muted && sound.volume('music') > 0);
      },
      getSongTime() {
        return stage && stage.ctx ? stage.ctx.currentTime - audioOrigin : 0;
      },
      get active() {
        return running && stage !== null;
      },
    };
  }

  const audioEngine = createAudioEngine();

  /* ---------- Pengaturan Mount Shell ---------- */
  const hudList = [
    { id: 'level', label: 'Lagu', value: '1/50' },
    { id: 'score', label: 'Skor', value: 0 },
    { id: 'acc', label: 'Akurasi', value: '100%' },
  ];

  // PRNG visual terpisah agar efek hiasan tidak mengganggu urutan Math.random() gameplay
  const fxRand = makeRng(20261227);
  let activeSkin = skins.data('irama-kilat');
  let round = null;
  let lastLevel = 1;
  let particles = [];
  let floaters = [];
  let laneFlash = [0, 0, 0, 0];
  let hitRings = [];
  let eqLevels = new Array(16).fill(0.15);
  let shake = 0;
  let judgeBanner = { text: '', color: '#ffd24c', life: 0, scale: 1 };
  let overdriveBanner = 0;
  const activePointers = new Map(); // pointerId -> { lane, startX, startY, swiped }

  function readSkin() {
    activeSkin = skins.data('irama-kilat');
  }

  document.addEventListener('supis:skin', (ev) => {
    if (!ev.detail || ev.detail.game === 'irama-kilat') readSkin();
  });

  document.addEventListener('supis:audio', () => {
    if (!round || round.done || shell.state !== 'playing') return;
    if (sound.muted || sound.volume('music') <= 0) {
      audioEngine.stop();
    } else if (!audioEngine.active) {
      audioEngine.start(round.song, round.songTime);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audioEngine.stop();
  });
  window.addEventListener('pagehide', () => audioEngine.stop());

  function syncHud() {
    if (!round) return;
    shell.setHud('level', round.levelDef.level + '/50');
    shell.setHud('score', round.score);
    shell.setHud('acc', round.accuracy + '%');
  }

  function laneCenterAtHit(lane, lanes) {
    const w = BOT_RIGHT_X - BOT_LEFT_X;
    return BOT_LEFT_X + (w / lanes) * (lane + 0.5);
  }

  function handleRoundEvent(name, data) {
    const pal = activeSkin.palette;
    if (name === 'judge') {
      const lanes = round.lanes;
      const lx = laneCenterAtHit(data.lane, lanes);
      const laneCol = pal.lanes[data.lane % pal.lanes.length];

      if (data.grade === 'perfect') {
        judgeBanner = { text: 'PAS!', color: '#ffe066', life: 0.62, scale: 1.25 };
        laneFlash[data.lane] = 1.0;
        hitRings.push({ x: lx, y: HIT_LINE_Y, r: 14, maxR: 58, life: 0.28, maxLife: 0.28, color: '#ffe066' });
        activeSkin.spawnHitFx(particles, lx, HIT_LINE_Y, laneCol, data.combo, true, fxRand);
        sound.play('kilat-pas', 1 + Math.min(0.18, data.combo * 0.005));
        sound.buzz(10);
      } else if (data.grade === 'good') {
        judgeBanner = { text: 'BAGUS', color: '#5cf4ff', life: 0.55, scale: 1.08 };
        laneFlash[data.lane] = 0.72;
        hitRings.push({ x: lx, y: HIT_LINE_Y, r: 12, maxR: 44, life: 0.24, maxLife: 0.24, color: laneCol });
        activeSkin.spawnHitFx(particles, lx, HIT_LINE_Y, laneCol, data.combo, false, fxRand);
        sound.play('kilat-bagus', 1);
      } else {
        judgeBanner = { text: 'LEWAT', color: '#ff5c7c', life: 0.62, scale: 1.0 };
        if (!Supis.reducedMotion) shake = 5.5;
        sound.play('kilat-lewat', 1);
      }

      if (particles.length > 110) particles.splice(0, particles.length - 110);
    } else if (name === 'slideComplete') {
      const lx = laneCenterAtHit(data.lane, round.lanes);
      const laneCol = pal.lanes[data.lane % pal.lanes.length];
      laneFlash[data.lane] = 1.0;
      floaters.push({ text: 'GESER!', x: lx, y: HIT_LINE_Y - 36, color: '#ffe875', life: 0.65, maxLife: 0.65, size: 18 });
      activeSkin.spawnHitFx(particles, lx, HIT_LINE_Y, laneCol, round.combo, true, fxRand);
      sound.play('kilat-slide', 1);
    } else if (name === 'holdEnd') {
      const lx = laneCenterAtHit(data.lane, round.lanes);
      laneFlash[data.lane] = 0.9;
      floaters.push({ text: 'TAHAN PAS!', x: lx, y: HIT_LINE_Y - 32, color: '#8ef5ff', life: 0.6, maxLife: 0.6, size: 16 });
      sound.play('kilat-hold', 1);
    } else if (name === 'overdrive') {
      overdriveBanner = 1.35;
      if (!Supis.reducedMotion) shake = 6;
      sound.play('kilat-overdrive', 1);
    } else if (name === 'end') {
      audioEngine.stop();
      syncHud();
      const lv = round.levelDef;
      if (data.result === 'win') {
        shell.finish({
          result: 'win',
          title: lv.isBoss ? 'Bos Tuntas!' : 'Lagu Tuntas!',
          message: lv.name + ' selesai. Akurasi ' + data.accuracy + '%, Kombo maks ' + data.maxCombo + 'x.',
          score: data.score,
          stars: data.stars,
        });
      } else {
        shell.finish({
          result: 'lose',
          title: data.reason === 'Semangat Panggung Padam' ? 'Panggung Padam' : 'Irama Kurang Pas',
          message: lv.name + ': akurasi ' + data.accuracy + '%, PAS ' + data.perfect + ', Lewat ' + data.miss + '.',
          score: data.score,
        });
      }
    }
  }

  function resetEffects() {
    particles = [];
    floaters = [];
    hitRings = [];
    laneFlash = [0, 0, 0, 0];
    eqLevels.fill(0.18);
    shake = 0;
    judgeBanner = { text: '', color: '#ffd24c', life: 0, scale: 1 };
    overdriveBanner = 0;
    activePointers.clear();
  }

  const shell = Supis.mount({
    id: 'irama-kilat',
    hud: hudList,
    pausable: true,
    campaign: campaign.map((lv) => ({ name: lv.name, goal: lv.goal })),
    intro: {
      title: 'Irama Kilat',
      text: 'Ketuk, tahan, dan geser nada mengikuti 50 lagu orisinal dari Dangdut Koplo sampai Synthwave.',
    },
    onReady() {
      audioEngine.stop();
      resetEffects();
      readSkin();
      const lv = campaign[Math.max(0, (shell.level || 1) - 1)];
      round = createRound(lv);
      shell.setHud('level', lv.level + '/50');
      shell.setHud('score', 0);
      shell.setHud('acc', '100%');
    },
    onStart({ level }) {
      audioEngine.stop();
      resetEffects();
      readSkin();
      lastLevel = clamp(level || 1, 1, campaign.length);
      const lv = campaign[lastLevel - 1];
      round = createRound(lv, handleRoundEvent);
      syncHud();
      audioEngine.start(round.song, 0);
    },
    onPause() {
      audioEngine.stop();
      if (round) {
        for (let i = 0; i < round.lanes; i++) round.laneDown[i] = false;
      }
      activePointers.clear();
    },
    onResume() {
      if (round && !round.done) {
        audioEngine.start(round.song, round.songTime);
      }
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Panggung permainan ritme Irama Kilat');
  const { canvas, ctx } = view;

  /* ---------- Proyeksi Perspektif Jalur Nada ---------- */
  function projectY(progress) {
    // progress 0 = horizon atas, 1 = garis pukul, >1 = lewat sedikit di bawah garis pukul
    const clamped = Math.max(0, progress);
    const eased = clamped <= 1 ? Math.pow(clamped, 1.38) : 1 + (clamped - 1) * 1.38;
    return TRACK_TOP_Y + (HIT_LINE_Y - TRACK_TOP_Y) * eased;
  }

  function trackBoundsAtY(y) {
    const f = clamp((y - TRACK_TOP_Y) / (HIT_LINE_Y - TRACK_TOP_Y), 0, 1.25);
    const left = TOP_LEFT_X + (BOT_LEFT_X - TOP_LEFT_X) * f;
    const right = TOP_RIGHT_X + (BOT_RIGHT_X - TOP_RIGHT_X) * f;
    return { left, right, width: right - left, scale: 0.36 + 0.64 * clamp(f, 0, 1.15) };
  }

  function laneBoxAtProgress(lane, lanes, progress) {
    const y = projectY(progress);
    const b = trackBoundsAtY(y);
    const lw = b.width / lanes;
    return {
      x: b.left + lw * lane,
      cx: b.left + lw * (lane + 0.5),
      y,
      w: lw,
      scale: b.scale,
    };
  }

  function roundedRect(x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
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

  /* ---------- Gambar Panggung, Equalizer, Jalur & Tombol Pukul ---------- */
  function drawHeader(r) {
    const ch = CHAPTERS[r.levelDef.chapter - 1];
    // Panel atas transparan gelap agar teks kontras tinggi di HP 375px
    ctx.fillStyle = 'rgba(10, 6, 22, 0.84)';
    ctx.fillRect(0, 0, W, 68);
    ctx.fillStyle = r.overdriveTimer > 0 ? '#ffe066' : ch.accent;
    ctx.fillRect(0, 66, W, 2.5);

    // Progres waktu lagu di baris teratas
    const pct = clamp(r.songTime / Math.max(1, r.song.duration), 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, 0, W, 4);
    ctx.fillStyle = r.overdriveTimer > 0 ? '#ffe066' : ch.accent;
    ctx.fillRect(0, 0, W * pct, 4);

    // Judul lagu & label genre / BPM (font logis 16px & 14px -> jelas di HP)
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.fillStyle = '#ffffff';
    const titleText = (r.levelDef.isBoss ? 'BOS: ' : '') + r.levelDef.name;
    ctx.fillText(titleText.length > 26 ? titleText.slice(0, 25) + '..' : titleText, 14, 24);

    ctx.font = '600 13px Lexend, sans-serif';
    ctx.fillStyle = ch.accent;
    ctx.fillText(ch.shortTitle + ' - ' + r.song.bpm + ' BPM', 14, 48);

    // Meteran Semangat (kiri kanan atas)
    const barX = 278;
    const barW = 188;
    ctx.textAlign = 'left';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.fillStyle = '#ffeef8';
    ctx.fillText('SEMANGAT', barX, 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = r.energy < 30 ? '#ff6b81' : '#8ef7c0';
    ctx.fillText(Math.round(r.energy) + '%', barX + barW, 20);

    roundedRect(barX, 28, barW, 11, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    const engW = Math.max(0, (barW - 2) * (r.energy / 100));
    if (engW > 1) {
      roundedRect(barX + 1, 29, engW, 9, 4);
      ctx.fillStyle = r.energy < 30 ? '#ff4d6d' : r.energy < 60 ? '#ffc947' : '#3ee89e';
      ctx.fill();
    }

    // Bilah Gelombang Kilat (Overdrive 2x)
    const ovOn = r.overdriveTimer > 0;
    const ovFill = ovOn ? r.overdriveTimer / OVERDRIVE_DURATION : r.overdriveCharge / 100;
    ctx.textAlign = 'left';
    ctx.font = '700 12px Lexend, sans-serif';
    ctx.fillStyle = ovOn ? '#ffe066' : '#c9d4ff';
    ctx.fillText(ovOn ? 'KILAT 2x AKTIF!' : 'KILAT 2x', barX, 53);

    const ovBarX = barX + (ovOn ? 106 : 64);
    const ovBarW = barX + barW - ovBarX;
    roundedRect(ovBarX, 47, ovBarW, 10, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();
    if (ovFill > 0.01) {
      roundedRect(ovBarX + 1, 48, Math.max(4, (ovBarW - 2) * ovFill), 8, 4);
      ctx.fillStyle = ovOn ? '#ffe066' : '#ff4fd8';
      ctx.fill();
    }
  }

  function drawEqualizer(r, pal, time) {
    const calm = Boolean(Supis.reducedMotion);
    const count = eqLevels.length;
    const totalW = 300;
    const startX = (W - totalW) * 0.5;
    const baseY = TRACK_TOP_Y - 2;
    const bw = totalW / count - 4;

    for (let i = 0; i < count; i++) {
      const target = calm
        ? 0.25 + (i % 3) * 0.1
        : 0.16 + Math.abs(Math.sin(time * 6.5 + i * 0.65)) * (0.28 + r.beatPulse * 0.52) + (r.overdriveTimer > 0 ? 0.2 : 0);
      eqLevels[i] += (target - eqLevels[i]) * 0.22;
      const bh = 10 + eqLevels[i] * 48;
      ctx.fillStyle = r.overdriveTimer > 0
        ? (i % 2 === 0 ? '#ffe066' : '#ff4fd8')
        : (i % 2 === 0 ? pal.eqA : pal.eqB);
      ctx.globalAlpha = 0.78;
      roundedRect(startX + i * (bw + 4), baseY - bh, bw, bh, 3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTrackAndNotes(r, pal, time) {
    const lanes = r.lanes;
    const calm = Boolean(Supis.reducedMotion);
    const lookAhead = clamp(1.75 - (r.song.bpm - 108) * 0.012, 1.12, 1.75);

    // Alas jalur perspektif trapesium
    const trackGrad = ctx.createLinearGradient(0, TRACK_TOP_Y, 0, TRACK_BOT_Y);
    trackGrad.addColorStop(0, pal.trackTop);
    trackGrad.addColorStop(1, pal.trackBot);
    ctx.fillStyle = trackGrad;
    ctx.beginPath();
    ctx.moveTo(TOP_LEFT_X, TRACK_TOP_Y);
    ctx.lineTo(TOP_RIGHT_X, TRACK_TOP_Y);
    ctx.lineTo(BOT_RIGHT_X, TRACK_BOT_Y);
    ctx.lineTo(BOT_LEFT_X, TRACK_BOT_Y);
    ctx.closePath();
    ctx.fill();

    // Sorotan jalur saat ditekan atau flash kena nada
    for (let l = 0; l < lanes; l++) {
      const f0 = l / lanes;
      const f1 = (l + 1) / lanes;
      const strength = Math.max(r.laneDown[l] ? 0.26 : 0, laneFlash[l] * 0.36);
      if (strength > 0.01) {
        const col = pal.lanes[l % pal.lanes.length];
        ctx.save();
        ctx.globalAlpha = strength;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(TOP_LEFT_X + (TOP_RIGHT_X - TOP_LEFT_X) * f0, TRACK_TOP_Y);
        ctx.lineTo(TOP_LEFT_X + (TOP_RIGHT_X - TOP_LEFT_X) * f1, TRACK_TOP_Y);
        ctx.lineTo(BOT_LEFT_X + (BOT_RIGHT_X - BOT_LEFT_X) * f1, TRACK_BOT_Y);
        ctx.lineTo(BOT_LEFT_X + (BOT_RIGHT_X - BOT_LEFT_X) * f0, TRACK_BOT_Y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Garis birama & ketukan meluncur sesuai BPM
    for (let i = 0; i < r.song.beats.length; i++) {
      const bt = r.song.beats[i];
      const dt = bt.time - r.songTime;
      if (dt < -0.15 || dt > lookAhead) continue;
      const prog = 1 - dt / lookAhead;
      const y = projectY(prog);
      const b = trackBoundsAtY(y);
      ctx.strokeStyle = bt.isBar ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.11)';
      ctx.lineWidth = bt.isBar ? 2.2 : 1;
      ctx.beginPath();
      ctx.moveTo(b.left, y);
      ctx.lineTo(b.right, y);
      ctx.stroke();
    }

    // Garis pembatas jalur
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.5;
    for (let l = 1; l < lanes; l++) {
      const f = l / lanes;
      ctx.beginPath();
      ctx.moveTo(TOP_LEFT_X + (TOP_RIGHT_X - TOP_LEFT_X) * f, TRACK_TOP_Y);
      ctx.lineTo(BOT_LEFT_X + (BOT_RIGHT_X - BOT_LEFT_X) * f, TRACK_BOT_Y);
      ctx.stroke();
    }

    // Tepi jalur berpendar sesuai skin & denyut beat
    const borderCol = r.overdriveTimer > 0 ? '#ffe066' : pal.border;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 3.5 + (calm ? 0 : r.beatPulse * 1.6);
    ctx.beginPath();
    ctx.moveTo(TOP_LEFT_X, TRACK_TOP_Y);
    ctx.lineTo(BOT_LEFT_X, TRACK_BOT_Y);
    ctx.moveTo(TOP_RIGHT_X, TRACK_TOP_Y);
    ctx.lineTo(BOT_RIGHT_X, TRACK_BOT_Y);
    ctx.stroke();

    // Garis Pukul (Hit Line) dan reseptor tiap jalur
    const hb = trackBoundsAtY(HIT_LINE_Y);
    ctx.strokeStyle = r.overdriveTimer > 0 ? '#ffe875' : pal.hitLine;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hb.left, HIT_LINE_Y);
    ctx.lineTo(hb.right, HIT_LINE_Y);
    ctx.stroke();

    for (let l = 0; l < lanes; l++) {
      const lw = hb.width / lanes;
      const cx = hb.left + lw * (l + 0.5);
      const col = pal.lanes[l % pal.lanes.length];
      const down = r.laneDown[l] || laneFlash[l] > 0.25;
      roundedRect(cx - lw * 0.4, HIT_LINE_Y - 9, lw * 0.8, 18, 9);
      ctx.fillStyle = down ? col : 'rgba(18, 12, 34, 0.78)';
      ctx.fill();
      ctx.strokeStyle = down ? '#ffffff' : col;
      ctx.lineWidth = down ? 2.6 : 2;
      ctx.stroke();
    }

    // Gambar nada (dari jauh ke dekat agar tumpang tindih rapi)
    for (let i = r.notes.length - 1; i >= 0; i--) {
      const n = r.notes[i];
      if (n.judged && n.kind === 'tap') continue;
      if (n.judged && n.kind === 'hold' && !n.holding) continue;
      if (n.judged && n.kind === 'slide' && !n.slideActive) continue;

      const dtHead = n.time - r.songTime;
      const dtTail = (n.time + n.duration) - r.songTime;
      if (dtHead > lookAhead || dtTail < -MISS_WIN - 0.05) continue;

      const col = pal.lanes[n.lane % pal.lanes.length];

      // 1. Ekor nada TAHAN (hold)
      if (n.kind === 'hold' && n.duration > 0) {
        const headProg = clamp(n.holding ? 1.0 : 1 - dtHead / lookAhead, 0, 1.08);
        const tailProg = clamp(1 - dtTail / lookAhead, 0, 1.0);
        if (headProg > tailProg) {
          const headBox = laneBoxAtProgress(n.lane, lanes, headProg);
          const tailBox = laneBoxAtProgress(n.lane, lanes, tailProg);
          const hw = headBox.w * 0.3;
          const tw = tailBox.w * 0.3;

          ctx.fillStyle = n.holding ? '#ffffff' : col;
          ctx.globalAlpha = n.holding ? 0.78 : 0.56;
          ctx.beginPath();
          ctx.moveTo(tailBox.cx - tw, tailBox.y);
          ctx.lineTo(tailBox.cx + tw, tailBox.y);
          ctx.lineTo(headBox.cx + hw, headBox.y);
          ctx.lineTo(headBox.cx - hw, headBox.y);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;

          // Tutup ujung ekor
          roundedRect(tailBox.cx - tw * 1.1, tailBox.y - 4, tw * 2.2, 8, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
        }
      }

      // 2. Pita arah nada GESER (slide)
      if (n.kind === 'slide') {
        const pHead = clamp(n.slideActive ? 1.0 : 1 - dtHead / lookAhead, 0, 1.06);
        const pEnd = clamp(1 - (n.time + Math.max(0.18, n.duration) - r.songTime) / lookAhead, 0, 1.0);
        const fromBox = laneBoxAtProgress(n.lane, lanes, pHead);
        const toBox = laneBoxAtProgress(n.targetLane, lanes, pEnd);
        ctx.strokeStyle = '#ffe875';
        ctx.lineWidth = Math.max(4, 10 * fromBox.scale);
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(fromBox.cx, fromBox.y);
        ctx.lineTo(toBox.cx, toBox.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // 3. Kepala nada (tap / hold / slide)
      const headProg = (n.holding || n.slideActive) ? 1.0 : 1 - dtHead / lookAhead;
      if (headProg < 0 || headProg > 1.12) continue;
      const box = laneBoxAtProgress(n.lane, lanes, headProg);
      const nw = box.w * 0.8;
      const nh = Math.max(10, 22 * box.scale);

      roundedRect(box.cx - nw * 0.5, box.y - nh * 0.5, nw, nh, nh * 0.45);
      ctx.fillStyle = n.kind === 'slide' ? '#ffe066' : col;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, 2.4 * box.scale);
      ctx.stroke();

      // Kilau inti nada supaya jelas saat mendekati garis pukul
      if (n.kind === 'slide') {
        const dir = n.targetLane > n.lane ? 1 : -1;
        const aw = nw * 0.24;
        const ah = nh * 0.34;
        ctx.fillStyle = '#1b0b2e';
        ctx.beginPath();
        ctx.moveTo(box.cx + dir * aw, box.y);
        ctx.lineTo(box.cx - dir * aw * 0.6, box.y - ah);
        ctx.lineTo(box.cx - dir * aw * 0.6, box.y + ah);
        ctx.closePath();
        ctx.fill();
      } else {
        roundedRect(box.cx - nw * 0.34, box.y - nh * 0.16, nw * 0.68, nh * 0.32, 3);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.fill();
      }
    }

    // Petunjuk hitung mundur lembut saat intro 1 birama awal
    if (r.songTime < r.song.leadIn) {
      const remBeat = Math.ceil((r.song.leadIn - r.songTime) / r.song.beatSec);
      const label = remBeat > 0 ? String(remBeat) : 'MULAI!';
      ctx.save();
      ctx.font = '700 44px Bungee, Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(10, 4, 24, 0.88)';
      ctx.strokeText(label, W * 0.5, 315);
      ctx.fillStyle = '#ffe066';
      ctx.fillText(label, W * 0.5, 315);
      ctx.font = '700 16px Lexend, sans-serif';
      ctx.strokeText('SIAPKAN KETUKAN', W * 0.5, 355);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('SIAPKAN KETUKAN', W * 0.5, 355);
      ctx.restore();
    }

    // Teks umpan balik penilaian & kombo di tengah atas panggung
    if (judgeBanner.life > 0) {
      const a = clamp(judgeBanner.life / 0.42, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '700 ' + Math.round(28 * judgeBanner.scale) + 'px Bungee, Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(10, 4, 24, 0.95)';
      ctx.strokeText(judgeBanner.text, W * 0.5, 224);
      ctx.fillStyle = judgeBanner.color;
      ctx.fillText(judgeBanner.text, W * 0.5, 224);
      ctx.restore();
    }

    if (r.combo >= 3) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 22px Bungee, Lexend, sans-serif';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(10, 4, 24, 0.94)';
      const txt = r.combo + ' KOMBO';
      ctx.strokeText(txt, W * 0.5, 184);
      ctx.fillStyle = r.overdriveTimer > 0 ? '#ffe066' : '#ffffff';
      ctx.fillText(txt, W * 0.5, 184);
      ctx.restore();
    }

    if (overdriveBanner > 0) {
      const a = clamp(overdriveBanner / 0.8, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 24px Bungee, Lexend, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(18, 6, 36, 0.95)';
      ctx.strokeText('GELOMBANG KILAT 2x!', W * 0.5, 168);
      ctx.fillStyle = '#ffe066';
      ctx.fillText('GELOMBANG KILAT 2x!', W * 0.5, 168);
      ctx.restore();
    }

    // Hindari peringatan lint variabel tak terpakai
    void time;
  }

  function drawPads(r, pal) {
    const lanes = r.lanes;
    const keysLabel = lanes === 3 ? ['A', 'S', 'D'] : ['D', 'F', 'J', 'K'];
    const totalW = BOT_RIGHT_X - BOT_LEFT_X;
    const gap = 8;
    const padW = (totalW - gap * (lanes - 1)) / lanes;

    ctx.fillStyle = 'rgba(8, 4, 18, 0.92)';
    ctx.fillRect(0, TRACK_BOT_Y, W, H - TRACK_BOT_Y);

    for (let l = 0; l < lanes; l++) {
      const px = BOT_LEFT_X + l * (padW + gap);
      const py = PAD_TOP_Y + (r.laneDown[l] ? 3 : 0);
      const ph = PAD_HEIGHT - (r.laneDown[l] ? 3 : 0);
      const col = pal.lanes[l % pal.lanes.length];
      const lit = r.laneDown[l] || laneFlash[l] > 0.2;

      // Bayangan bawah tombol
      roundedRect(px, PAD_TOP_Y + 5, padW, PAD_HEIGHT - 2, 14);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fill();

      // Badan pad pukul besar (>= 102x108 px logis, super nyaman disentuh di HP)
      roundedRect(px, py, padW, ph - 4, 14);
      const grad = ctx.createLinearGradient(0, py, 0, py + ph);
      grad.addColorStop(0, lit ? '#ffffff' : col);
      grad.addColorStop(0.24, col);
      grad.addColorStop(1, '#1a0e2b');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = lit ? '#ffffff' : pal.borderGlow;
      ctx.lineWidth = lit ? 3 : 2;
      ctx.stroke();

      // Lampu indikator atas pad
      roundedRect(px + 14, py + 10, padW - 28, 7, 3.5);
      ctx.fillStyle = lit ? '#ffffff' : 'rgba(255, 255, 255, 0.42)';
      ctx.fill();

      // Label tombol keyboard besar & jelas
      ctx.font = '700 26px Bungee, Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(keysLabel[l], px + padW * 0.5, py + ph * 0.56);

      ctx.font = '600 12px Lexend, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillText('KETUK', px + padW * 0.5, py + ph * 0.82);
    }
  }

  function drawEffects() {
    for (let i = 0; i < hitRings.length; i++) {
      const rg = hitRings[i];
      const prog = 1 - rg.life / rg.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - prog;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 3.2 * (1 - prog) + 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r + (rg.maxR - rg.r) * prog, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.translate(pt.x, pt.y);
      if (pt.shape === 'drop') {
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.r * 0.55, pt.r * 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.shape === 'beam') {
        ctx.fillRect(-pt.r * 0.4, -pt.r * 1.8, pt.r * 0.8, pt.r * 3.6);
      } else if (pt.shape === 'star') {
        ctx.beginPath();
        ctx.moveTo(0, -pt.r * 1.4);
        ctx.lineTo(pt.r * 0.5, -pt.r * 0.5);
        ctx.lineTo(pt.r * 1.4, 0);
        ctx.lineTo(pt.r * 0.5, pt.r * 0.5);
        ctx.lineTo(0, pt.r * 1.4);
        ctx.lineTo(-pt.r * 0.5, pt.r * 0.5);
        ctx.lineTo(-pt.r * 1.4, 0);
        ctx.lineTo(-pt.r * 0.5, -pt.r * 0.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (let i = 0; i < floaters.length; i++) {
      const fl = floaters[i];
      const a = clamp(fl.life / fl.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '700 ' + fl.size + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(10, 4, 24, 0.9)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  function render(time) {
    const r = round || createRound(campaign[0]);
    const pal = activeSkin.palette;
    const calm = Boolean(Supis.reducedMotion);

    ctx.save();
    if (!calm && shake > 0.2) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake * 0.6);
    }

    activeSkin.drawStage(ctx, W, H, time, {
      beatPulse: r.beatPulse,
      combo: r.combo,
      overdrive: r.overdriveTimer > 0,
    });
    drawEqualizer(r, pal, time);
    drawTrackAndNotes(r, pal, time);
    drawEffects();
    drawPads(r, pal);
    drawHeader(r);

    ctx.restore();
  }

  /* ---------- Kontrol Sentuh Multi-Pointer, Mouse & Keyboard ---------- */
  function pointToLane(pt, lanes) {
    const clampedX = clamp(pt.x, BOT_LEFT_X, BOT_RIGHT_X - 0.1);
    const frac = (clampedX - BOT_LEFT_X) / (BOT_RIGHT_X - BOT_LEFT_X);
    return clamp(Math.floor(frac * lanes), 0, lanes - 1);
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (shell.state !== 'playing' || !round || round.done) return;
    ev.preventDefault();
    const pt = view.toLogical(ev);
    if (pt.y < TRACK_TOP_Y) return;
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* abaikan */ }
    }
    const lane = pointToLane(pt, round.lanes);
    activePointers.set(ev.pointerId, { lane, from: lane, startX: pt.x, startY: pt.y, swiped: false });
    round.pressLane(lane);
  });

  canvas.addEventListener('pointermove', (ev) => {
    if (shell.state !== 'playing' || !round || round.done) return;
    const info = activePointers.get(ev.pointerId);
    if (!info) return;
    const pt = view.toLogical(ev);
    const nextLane = pointToLane(pt, round.lanes);
    const dx = pt.x - info.startX;
    if (!info.swiped && (nextLane !== info.lane || Math.abs(dx) >= 34)) {
      const target = nextLane !== info.lane ? nextLane : clamp(info.lane + (dx > 0 ? 1 : -1), 0, round.lanes - 1);
      if (target !== info.lane) {
        round.swipeLane(info.lane, target);
        info.swiped = true;
        info.lane = target;
      }
    }
  });

  function endPointer(ev) {
    const info = activePointers.get(ev.pointerId);
    if (!info) return;
    activePointers.delete(ev.pointerId);
    if (!round) return;
    round.releaseLane(info.lane);
    // Setelah geser, jalur asal juga harus dilepas supaya tidak menyala terus
    if (info.from !== info.lane && ![...activePointers.values()].some((p) => p.lane === info.from)) round.releaseLane(info.from);
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  let layout3 = 'asd';  // 'asd' (A/S/D) atau 'dfj' (D/F/J)
  let layout4 = 'dfjk'; // 'dfjk' (D/F/J/K) atau 'askl' (A/S/K/L)

  function codeToLane(code, lanes) {
    if (lanes === 3) {
      if (code === 'KeyA' || code === 'KeyS') layout3 = 'asd';
      if (code === 'KeyF' || code === 'KeyJ') layout3 = 'dfj';
      if (code === 'ArrowLeft') return 0;
      if (code === 'ArrowDown') return 1;
      if (code === 'ArrowRight') return 2;
      if (layout3 === 'dfj') {
        if (code === 'KeyD') return 0;
        if (code === 'KeyF') return 1;
        if (code === 'KeyJ') return 2;
      } else {
        if (code === 'KeyA') return 0;
        if (code === 'KeyS') return 1;
        if (code === 'KeyD') return 2;
      }
      return -1;
    }
    if (code === 'KeyD' || code === 'KeyF' || code === 'KeyJ') layout4 = 'dfjk';
    if (code === 'KeyA' || code === 'KeyS' || code === 'KeyL') layout4 = 'askl';
    if (code === 'ArrowLeft') return 0;
    if (code === 'ArrowDown') return 1;
    if (code === 'ArrowUp') return 2;
    if (code === 'ArrowRight') return 3;
    if (layout4 === 'askl') {
      if (code === 'KeyA') return 0;
      if (code === 'KeyS') return 1;
      if (code === 'KeyK') return 2;
      if (code === 'KeyL') return 3;
    } else {
      if (code === 'KeyD') return 0;
      if (code === 'KeyF') return 1;
      if (code === 'KeyJ') return 2;
      if (code === 'KeyK') return 3;
    }
    return -1;
  }

  const keyLaneMap = new Map();
  shell.onKey((code, info) => {
    if (!round || round.done) return false;
    const lane = codeToLane(code, round.lanes);
    if (lane === -1) return false;
    if (!info || !info.repeat) {
      keyLaneMap.set(code, lane);
      round.pressLane(lane);
    }
    return true;
  });

  window.addEventListener('keyup', (ev) => {
    const lane = keyLaneMap.get(ev.code);
    if (lane === undefined) return;
    keyLaneMap.delete(ev.code);
    if (round) round.releaseLane(lane);
  });

  /* ---------- Loop Utama 60fps ---------- */
  function update(dt) {
    if (!round || round.done) return;

    if (audioEngine.isClockActive()) {
      round.syncTime(audioEngine.getSongTime());
    } else {
      round.update(dt);
    }
    syncHud();

    if (shake > 0) shake = Math.max(0, shake - dt * 24);
    if (judgeBanner.life > 0) judgeBanner.life = Math.max(0, judgeBanner.life - dt);
    if (overdriveBanner > 0) overdriveBanner = Math.max(0, overdriveBanner - dt);
    for (let i = 0; i < laneFlash.length; i++) {
      if (laneFlash[i] > 0) laneFlash[i] = Math.max(0, laneFlash[i] - dt * 4.5);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
      }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const fl = floaters[i];
      fl.life -= dt;
      fl.y -= 36 * dt;
      if (fl.life <= 0) floaters.splice(i, 1);
    }
    for (let i = hitRings.length - 1; i >= 0; i--) {
      hitRings[i].life -= dt;
      if (hitRings[i].life <= 0) hitRings.splice(i, 1);
    }
  }

  shell.loop(update, render);

  /* ---------- AI Battle (shell.bot, tanpa Web Audio) ---------- */
  let botState = {};
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!round || round.done) return;
      if (botState.round !== round) {
        botState = { round, plans: new Map(), releases: [] };
      }

      const now = round.songTime;
      const lvl = ai.level; // 'easy' | 'medium' | 'hard'
      const hitChance = lvl === 'hard' ? 0.96 : lvl === 'medium' ? 0.86 : 0.68;
      const jitterRange = lvl === 'hard' ? 0.032 : lvl === 'medium' ? 0.072 : 0.115;

      // Lepas tombol yang dijadwalkan
      for (let i = botState.releases.length - 1; i >= 0; i--) {
        const rel = botState.releases[i];
        if (now >= rel.at) {
          round.releaseLane(rel.lane);
          botState.releases.splice(i, 1);
        }
      }

      for (let i = 0; i < round.notes.length; i++) {
        const n = round.notes[i];
        if (n.judged) {
          if (n.slideActive && now >= n.time + 0.08) {
            round.swipeLane(n.lane, n.targetLane);
          }
          continue;
        }
        if (n.time - now > 0.3) break;

        let plan = botState.plans.get(n.id);
        if (!plan) {
          const willHit = ai.rand() < hitChance;
          const offset = (ai.rand() * 2 - 1) * jitterRange;
          plan = { willHit, triggerAt: n.time + offset, fired: false };
          botState.plans.set(n.id, plan);
        }
        if (!plan.willHit || plan.fired) continue;

        if (now >= plan.triggerAt) {
          plan.fired = true;
          round.pressLane(n.lane);
          if (n.kind === 'hold') {
            botState.releases.push({ lane: n.lane, at: n.holdEnd - 0.01 });
          } else {
            botState.releases.push({ lane: n.lane, at: now + 0.06 });
          }
        }
      }
      void dt;
    });
  }

  shell.ready();
})();
