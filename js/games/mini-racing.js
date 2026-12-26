/* Mini Racing: balapan tiga jalur di jalan pesisir melawan waktu. Semua gambar dibuat dengan kode di canvas.
   Data kendaraan dan upgrade ada di mini-racing-garage.js. Mobil dan motor pemain digambar oleh skin di js/skins/mini-racing.js.

   Satuan: jarak dalam meter (m), kecepatan m/detik, jalur 0 (atas, jauh) sampai 2 (bawah, dekat). */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;
  const flairIn = (min, max) => min + flair() * (max - min);
  const flairOdds = (odds) => flair() < odds;

  const Supis = window.Supis;
  const { sound, garage, reducedMotion } = Supis;

  /* ---------- Pengaturan ---------- */

  const ID = 'mini-racing';
  const KMH = 3.6;

  // ppm: piksel per meter di jalur skala 1. anchor: posisi kendaraan, idle: posisinya di samping kartu Start. road: garis tengah jalur atas. art: skala gambar.
  const LANDSCAPE = { w: 800, h: 450, anchor: 172, idle: 106, ppm: 8, road: 280, art: 1 };
  const PORTRAIT = { w: 480, h: 480, anchor: 92, idle: 60, ppm: 6, road: 308, art: 0.86 };

  // Waktu
  const START_TIME = 25;
  const GATE_GAP = 800;
  const GATE_CLEAR = 30; // tanpa rintangan sejauh ini sebelum dan sesudah gerbang
  /** Tambahan waktu di checkpoint ke-n (mulai 1). Menyusut pelan sampai batasnya. */
  const gateBonus = (n) => Math.round(12 + 8 * 0.9 ** n);
  const LOW_TIME = 6;
  const START_WAIT = 4; // hitungan waktu mulai saat gas pertama, paling lambat setelah ini

  // Skor
  const GATE_POINTS = 100;
  const NEAR_POINTS = 25;
  const NEAR_COMBO_MAX = 4;
  const NEAR_COMBO_TIME = 5;
  const RAMP_POINTS = 50;
  const CLEAR_POINTS = 50; // tiap benda yang dilompati
  const SCORE_EVERY = 0.12;

  // Nitro
  const NITRO_START = 0.5; // bagian tangki saat mulai
  const NITRO_BURN = 32; // per detik
  const NITRO_MIN = 6; // supaya tidak menyala sekejap-sekejap saat tangki hampir kosong
  const NITRO_NEAR = 14;
  const NITRO_PICKUP = 40;

  // Gerak
  const COAST = 3; // perlambatan saat gas dilepas, ditambah hambatan angin
  const COAST_DRAG = 0.05;
  const OVER_DRAG = 9; // turun ke kecepatan normal setelah nitro habis
  const STEER_EASE = 15;
  const CRASH_SAFE = 1.8;
  const CRASH_KEEP = 0.32; // sisa kecepatan setelah tabrakan
  const BUMP_SPEED = 6; // di bawah selisih ini cuma senggolan
  const LAND_GUARD = 0.45; // aman sebentar setelah mendarat
  const SLIP_STEER = 0.22;
  const NEAR_MIN_CLOSING = 11; // selisih kecepatan paling kecil untuk dihitung nyaris
  const WRECK_TIME = 1.7;
  const ROLL_TIME = 4.2;

  // Rintangan. len: panjang (m). reach: setengah lebar dalam jalur. solid: dihindari kendaraan lain.
  const KINDS = {
    cone: { len: 2, reach: 0.12, solid: true, warn: 'soft' },
    hole: { len: 5, reach: 0.1, solid: false, warn: 'soft' },
    oil: { len: 8, reach: 0.1, solid: false, warn: 'soft' },
    barrier: { len: 2.6, reach: 0.12, solid: true, warn: 'hard', danger: true, cause: 'menabrak pembatas jalan' },
    ramp: { len: 9, reach: 0.02, solid: true, warn: 'ramp' },
    nos: { len: 5, reach: 0.25, solid: false },
    kit: { len: 5, reach: 0.25, solid: false },
  };
  const TRAFFIC = {
    angkot: { len: 9.5, speed: [16, 21], cause: 'menabrak angkot' },
    truck: { len: 15, speed: [14, 17], cause: 'menabrak truk' },
    taxi: { len: 9.5, speed: [19, 25], cause: 'menabrak taksi' },
  };
  const TRAFFIC_TYPES = Object.keys(TRAFFIC);
  const TRAFFIC_REACH = 0.14;
  const TRAFFIC_LOOK = 64; // jarak pandang kendaraan lain

  // Penempatan
  const AHEAD = 190; // rintangan dibuat sejauh ini di depan, selalu di luar layar
  const FIRST_ROW = 130;
  const HARD_AT = 7000; // kesulitan penuh di jarak ini
  const difficulty = (at) => Math.min(1, at / HARD_AT);
  const rowGap = (at) => 84 - 26 * difficulty(at);
  const WARN_TIME = 2; // penanda muncul bila benda di luar layar akan sampai dalam waktu ini

  const STEER_KEYS = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 };
  const DRIVE_KEYS = ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Space'];
  const SWIPE_GAP = 180; // ms, satu usapan panjang tetap satu jalur

  const HELP_KEYBOARD = ['Tahan → untuk gas', '↑ ↓ pindah jalur, Spasi nitro'];
  const HELP_TOUCH = ['Tahan tombol gas', 'Tombol panah atau usap: pindah jalur'];
  const keyboard = window.matchMedia('(hover: hover) and (pointer: fine)');
  const portrait = window.matchMedia('(orientation: portrait)');

  /* ---------- Suara ---------- */

  sound.define({
    'race:crash': [['noise', 1500, 140, 0.34, 0.6, 0], ['triangle', 170, 45, 0.28, 0.4, 0], ['noise', 3800, 1800, 0.16, 0.22, 0.05]],
    'race:cone': [['square', 330, 190, 0.07, 0.12, 0], ['noise', 1900, 900, 0.07, 0.26, 0]],
    'race:bump': [['triangle', 150, 60, 0.14, 0.42, 0], ['noise', 500, 220, 0.12, 0.34, 0]],
    'race:skid': [['noise', 2500, 1700, 0.24, 0.2, 0], ['sawtooth', 760, 590, 0.2, 0.035, 0]],
    'race:near': [['noise', 900, 3200, 0.14, 0.26, 0], ['square', 988, 1319, 0.09, 0.09, 0.03]],
    'race:nitro': [['noise', 500, 3400, 0.4, 0.46, 0], ['sawtooth', 110, 330, 0.32, 0.13, 0]],
    'race:checkpoint': [['square', 659, 659, 0.08, 0.12, 0], ['square', 880, 880, 0.08, 0.12, 0.09], ['square', 1319, 1319, 0.22, 0.12, 0.18]],
    'race:pickup': [['triangle', 523, 1047, 0.1, 0.3, 0], ['triangle', 784, 1568, 0.14, 0.26, 0.07]],
    'race:jump': [['triangle', 260, 620, 0.26, 0.3, 0], ['noise', 700, 1800, 0.24, 0.2, 0]],
    'race:tick': [['square', 1175, 1175, 0.045, 0.1, 0]],
    'race:sputter': [['sawtooth', 120, 60, 0.12, 0.14, 0], ['sawtooth', 95, 48, 0.14, 0.13, 0.18], ['sawtooth', 70, 38, 0.22, 0.12, 0.4]],
  });
  sound.defineLoops({
    'race:car': { layers: [['sawtooth', 62, 0.6], ['square', 31, 0.28], ['triangle', 124, 0.5]], cutoff: 420 },
    'race:bike': { layers: [['sawtooth', 98, 0.42], ['square', 49, 0.26], ['triangle', 197, 0.4]], cutoff: 620 },
    'race:boost': { layers: [['noise', 0, 0.5]], cutoff: 1500 },
  });
  const ENGINE_VOLUME = 0.05;
  const BOOST_VOLUME = 0.06;
  const GEARS = 5;

  /* ---------- Warna, diturunkan dari tokens.css ---------- */

  const css = getComputedStyle(document.body);
  const token = (name) => css.getPropertyValue(name).trim();

  /** Campur dua warna #rrggbb. t = 0 memberi a, t = 1 memberi b. */
  function mix(a, b, t) {
    let out = '#';
    for (let i = 1; i < 7; i += 2) {
      const from = parseInt(a.slice(i, i + 2), 16);
      const to = parseInt(b.slice(i, i + 2), 16);
      out += Math.round(from + (to - from) * t).toString(16).padStart(2, '0');
    }
    return out;
  }

  const LIME = token('--game');
  const INK = token('--ink');
  const CORAL = token('--coral');
  const COIN = token('--coin');
  const AQUA = token('--aqua');
  const COLOR = {
    lime: LIME,
    ink: INK,
    dark: '#10201f',
    tyre: '#1a2226',
    rim: '#d5dee0',
    steel: '#8c9ba0',
    white: '#ffffff',
    coral: CORAL,
    coralDeep: mix(CORAL, '#5a0f12', 0.42),
    coin: COIN,
    coinDeep: token('--coin-deep'),
    aqua: AQUA,
    aquaDeep: mix(AQUA, token('--carpet'), 0.45),
    glass: mix(AQUA, INK, 0.25),
    wood: '#c98a3f',
    woodDeep: '#8d5a22',
    oil: '#1b1a2c',
    oilShine: '#5f6fa8',
    dust: '#d9cfae',
    smoke: '#c9d2d4',
    soot: '#4a5254',
    panel: 'rgba(6, 28, 34, 0.82)',
    panelLine: '#2b525a',
  };

  /* Tiga waktu dalam sehari. Di antaranya warna berganti bertahap (lihat paletteAt). */
  const DAY = {
    sky0: '#7cc9e4', sky1: '#a3dcea', sky2: '#d3f0ee', sun: '#fff3c2', cloud: '#ffffff',
    far: '#86b7bd', farTop: '#a4cbcc', sea: '#2b9fb0', seaLine: '#6cc8cd',
    hill0: '#86a83a', hill1: '#9dbf45', verge: mix(LIME, '#5f8a1f', 0.3), vergeDark: '#7f9c2c',
    road: '#59666c', roadPatch: '#616f75', line: '#f4f6ea', kerbLight: '#f7f7ee', kerbDark: '#2b3539',
    leaf: '#3f7d35', leafLight: '#5f9c3b', trunk: '#8a6a45', wall: '#fff6e0', roof: '#c8573c', window: '#4f7f8c', pole: '#54656b', boat: '#ffffff',
  };
  const DUSK = {
    sky0: '#8d5a8f', sky1: '#e98265', sky2: '#ffc27a', sun: '#ffe9a8', cloud: '#f7a98a',
    far: '#a2647f', farTop: '#b9768a', sea: '#b5637a', seaLine: '#ffc08a',
    hill0: '#6b6340', hill1: '#80753f', verge: '#8f8a35', vergeDark: '#6f6a2f',
    road: '#544f60', roadPatch: '#5d5769', line: '#ffe9cf', kerbLight: '#ffe6cf', kerbDark: '#2f2a3a',
    leaf: '#4b4f35', leafLight: '#646238', trunk: '#5f4438', wall: '#f3c9a0', roof: '#93403c', window: '#ffd46b', pole: '#4a4152', boat: '#ffe3c4',
  };
  const NIGHT = {
    sky0: '#0f1a3d', sky1: '#18285a', sky2: '#2a4076', sun: '#f3f0d8', cloud: '#2b3f73',
    far: '#1d2f5c', farTop: '#27396b', sea: '#142a52', seaLine: '#3f5f94',
    hill0: '#1b3a3c', hill1: '#214644', verge: '#2c5140', vergeDark: '#234236',
    road: '#2d3449', roadPatch: '#333b52', line: '#cfd6e6', kerbLight: '#c5cde0', kerbDark: '#1a2032',
    leaf: '#17342f', leafLight: '#1f4238', trunk: '#332c33', wall: '#4b5575', roof: '#532f43', window: '#ffd46b', pole: '#141c33', boat: '#aebad6',
  };
  const TIMES = [DAY, DUSK, NIGHT];
  const TIME_LENGTH = 1300; // meter tiap waktu
  const TIME_FADE = 320; // meter terakhir untuk berganti
  const FADE_STEPS = 24;

  const DISPLAY = '"Bungee", "Arial Black", sans-serif';
  const BODY = '"Lexend", system-ui, sans-serif';

  // Warna campuran dihitung sekali per langkah lalu disimpan, jadi tidak ada string baru tiap frame.
  const paletteCache = new Map();
  function paletteAt(at) {
    const whole = Math.floor(at / TIME_LENGTH);
    const into = at - whole * TIME_LENGTH - (TIME_LENGTH - TIME_FADE);
    const from = whole % TIMES.length;
    const step = into > 0 ? Math.floor((into / TIME_FADE) * FADE_STEPS) : 0;
    if (!step) return TIMES[from];
    const key = from * FADE_STEPS + step;
    let palette = paletteCache.get(key);
    if (!palette) {
      palette = {};
      const to = TIMES[(from + 1) % TIMES.length];
      for (const name in DAY) palette[name] = mix(TIMES[from][name], to[name], step / FADE_STEPS);
      paletteCache.set(key, palette);
    }
    return palette;
  }

  /** Seberapa kuat sebuah waktu (0 siang, 1 senja, 2 malam) di jarak ini, 0 sampai 1. */
  function timeShare(at, which) {
    const whole = Math.floor(at / TIME_LENGTH);
    const fade = Math.max(0, (at - whole * TIME_LENGTH - (TIME_LENGTH - TIME_FADE)) / TIME_FADE);
    const from = whole % TIMES.length;
    if (from === which) return 1 - fade;
    return (from + 1) % TIMES.length === which ? fade : 0;
  }

  /* ---------- Bentuk siap pakai ----------
     Titik nol kendaraan dan benda: tengah bawah, tepat di aspal. */

  const svg = (d) => new Path2D(d);

  const OTHER = {
    angkot: {
      body: svg('M-44 -10 L-45 -43 Q-45 -50 -38 -50 L20 -50 Q27 -50 30 -45 L39 -29 L44 -26 Q46 -24 46 -20 L45 -11 Q45 -9 42 -9 L-42 -9 Q-44 -9 -44 -10Z'),
      band: svg('M-44.800 -27 L41 -27 L45 -24 L45.500 -20 L-44.500 -20Z'),
      windows: svg('M-39 -44 L-25 -44 L-25 -31 L-39 -31Z M-2 -44 L10 -44 L10 -31 L-2 -31Z M14 -44 L23 -44 L33 -31 L14 -31Z'),
      dark: svg('M-21 -45 L-6 -45 L-6 -12 L-21 -12Z'), // pintu samping selalu terbuka
      extra: svg('M-34 -50 L-30 -59 L-12 -59 L-10 -50Z M-8 -50 L-6 -56 L8 -56 L10 -50Z'),
      tail: -45, wheels: [-29, 29], wheelR: 10, half: 45,
    },
    truck: {
      body: svg('M28 -12 L28 -54 Q28 -58 32 -58 L51 -58 Q55 -58 57 -54 L64 -34 L67 -31 L67 -14 Q67 -11 64 -11 L30 -11Z'),
      band: svg('M-68 -45 L24 -45 L24 -19 L-68 -19Z'),
      windows: svg('M41 -52 L52 -52 L59 -35 L41 -35Z'),
      dark: svg('M-66 -19 L30 -19 L30 -10 L-62 -10Z M-68 -36.500 L24 -36.500 L24 -34.500 L-68 -34.500Z M-68 -28 L24 -28 L24 -26 L-68 -26Z'),
      extra: svg('M-66 -45 Q-58 -66 -40 -62 Q-24 -74 -6 -64 Q14 -66 20 -45Z'),
      tail: -68, wheels: [-48, -26, 47], wheelR: 11, half: 68,
    },
    taxi: {
      body: svg('M-46 -11 L-47 -27 L-44 -31 L-27 -33 L-18 -45 Q-16 -47 -13 -47 L8 -47 Q11 -47 13 -45 L24 -33 L42 -30 Q47 -28 47 -23 L46 -11 Q46 -9 43 -9 L-44 -9Z'),
      band: svg('M-46.800 -24 L47 -24 L46.700 -19 L-46.500 -19Z'),
      windows: svg('M-21 -33 L-14 -43 L-4 -43 L-4 -33Z M0 -33 L0 -43 L7 -43 L17 -33Z'),
      dark: svg('M-46 -13 L46 -13 L46 -9 L-46 -9Z'),
      extra: svg('M-10 -47 L-8 -54 L4 -54 L6 -47Z'),
      tail: -47, wheels: [-28, 28], wheelR: 10, half: 47,
    },
  };
  const OTHER_COLORS = {
    angkot: [['#3f9fd8', '#ffffff'], ['#2f9c86', COIN], ['#e8604f', '#ffffff']],
    truck: [['#e8604f', '#c98a3f'], ['#3b7fc4', '#a8703a'], ['#f0a030', '#b57b3c']],
    taxi: [['#f6f4ea', '#3f9fd8'], ['#ffc531', INK]],
  };
  const EXTRA_COLOR = { angkot: '#b98d5c', truck: '#6f8f86', taxi: '#ffffff' };

  const HOLE = svg('M-21 2 L-14 -7 L-3 -10 L12 -8 L21 -1 L15 8 L2 11 L-13 9Z');
  const HOLE_DEEP = svg('M-15 3 L-9 -4 L2 -6 L13 -3 L15 3 L6 8 L-8 7Z');
  const HOLE_CRACK = svg('M-21 2 L-31 -2 L-22 -1Z M20 -2 L31 -8 L21 1Z M2 11 L6 18 L6 10Z');
  const OIL = svg('M-33 2 Q-36 -9 -19 -10 Q-9 -18 6 -11 Q24 -15 32 -4 Q38 6 20 9 Q10 16 -4 11 Q-26 15 -33 2Z');
  const OIL_SHINE = svg('M-22 0 Q-18 -7 -7 -6 Q-15 -2 -16 4Z M8 -5 Q19 -7 23 0 Q15 -2 9 0Z');
  const CONE = svg('M-4 -26 L4 -26 L10 -4 L-10 -4Z');
  const CONE_BAND = svg('M-6.200 -18 L6.200 -18 L8 -11 L-8 -11Z');
  const CONE_BASE = svg('M-14 -5 L14 -5 L14 0 L-14 0Z');
  const BOTTLE = svg('M-9 -30 Q-9 -37 -4 -38 L4 -38 Q9 -37 9 -30 L9 -4 Q9 -1 6 -1 L-6 -1 Q-9 -1 -9 -4Z');
  const BOTTLE_CAP = svg('M-4 -44 L4 -44 L4 -38 L-4 -38Z M4 -43 L10 -43 L10 -40 L4 -40Z');
  const BOLT = svg('M2 -10 L-6 2 L-1 2 L-2 10 L6 -2 L1 -2Z');
  const KIT = svg('M-13 -26 L13 -26 L13 -2 L-13 -2Z M-6 -31 L6 -31 L6 -26 L3 -26 L3 -28 L-3 -28 L-3 -26 L-6 -26Z');
  const KIT_PLUS = svg('M-2.500 -21 L2.500 -21 L2.500 -16.500 L7 -16.500 L7 -11.500 L2.500 -11.500 L2.500 -7 L-2.500 -7 L-2.500 -11.500 L-7 -11.500 L-7 -16.500 L-2.500 -16.500Z');
  const WARN = svg('M-20 0 L-8 -15 L18 -15 L18 15 L-8 15Z');
  const CHIP = svg('M0 -5 L4 4 L-4 3Z');

  const MOON = svg('M6 -21 A21 21 0 1 0 21 6 A17 17 0 1 1 6 -21Z');

  const PALM = {
    trunk: svg('M-4 0 Q-1 -40 8 -78 L13 -77 Q6 -38 5 0Z'),
    back: svg('M10 -78 Q-6 -100 -26 -92 Q-8 -92 10 -78Z M10 -78 Q30 -100 46 -84 Q28 -90 10 -78Z M10 -78 Q8 -104 22 -110 Q16 -96 10 -78Z'),
    front: svg('M10 -78 Q-16 -84 -26 -62 Q-10 -76 10 -78Z M10 -78 Q36 -80 42 -56 Q30 -74 10 -78Z M10 -78 Q0 -68 -4 -50 Q4 -62 12 -76Z'),
  };
  const HOUSE = {
    wall: svg('M-34 0 L-34 -30 L34 -30 L34 0Z'),
    roof: svg('M-44 -28 L-20 -44 L-13 -60 L13 -60 L20 -44 L44 -28Z'),
    ridge: svg('M-20 -44 L20 -44 L22 -41 L-22 -41Z'),
    window: svg('M-25 -22 L-11 -22 L-11 -9 L-25 -9Z M11 -22 L25 -22 L25 -9 L11 -9Z'),
    door: svg('M-6 0 L-6 -22 L6 -22 L6 0Z'),
  };
  const STALL = {
    posts: svg('M-28 0 L-28 -38 L-25 -38 L-25 0Z M25 0 L25 -38 L28 -38 L28 0Z'),
    table: svg('M-30 -16 L30 -16 L30 -2 L-30 -2Z'),
    roof: svg('M-36 -34 L-30 -48 L30 -48 L36 -34Z'),
    stripes: svg('M-24 -48 L-14 -48 L-16 -34 L-28 -34Z M-3 -48 L8 -48 L9 -34 L-4 -34Z M19 -48 L30 -48 L36 -34 L22 -34Z'),
    jars: svg('M-20 -16 L-20 -24 L-13 -24 L-13 -16Z M-8 -16 L-8 -22 L-2 -22 L-2 -16Z M8 -16 L10 -26 L15 -26 L17 -16Z'),
  };
  const POLE = {
    post: svg('M-2 0 L-2 -96 L30 -96 L30 -92 L2 -92 L2 0Z'),
    lamp: svg('M18 -92 L34 -92 L31 -86 L21 -86Z'),
    beam: svg('M21 -86 L31 -86 L50 0 L2 0Z'),
  };
  const PENJOR = {
    pole: svg('M-2 0 Q-4 -70 22 -98 Q34 -106 40 -88 L38 -87 Q32 -101 23 -94 Q0 -68 2 0Z'),
    drops: svg('M38 -88 L43 -72 L39 -58 L35 -72Z M8 -78 L14 -70 L8 -62 L2 -70Z M-1 -56 L6 -48 L0 -40 L-6 -48Z'),
  };
  const STONE = { base: svg('M-9 0 L-9 -20 Q-9 -28 0 -28 Q9 -28 9 -20 L9 0Z'), cap: svg('M-9 -17 L-9 -20 Q-9 -28 0 -28 Q9 -28 9 -20 L9 -17Z') };
  const BUSH = { low: svg('M-24 0 Q-28 -14 -14 -15 Q-8 -26 4 -19 Q18 -24 20 -11 Q28 -8 25 0Z'), high: svg('M-14 -4 Q-14 -11 -6 -11 Q0 -17 7 -11 Q0 -10 -4 -4Z') };
  const BOAT = { hull: svg('M-24 -4 L22 -4 L28 -9 Q24 2 16 3 L-16 3 Q-25 1 -28 -9Z'), sail: svg('M-4 -5 L-2 -42 L20 -8Z') };

  // Pegunungan jauh: gunung berapi dengan lereng melengkung, diulang tiap FAR_TILE piksel.
  const FAR_TILE = 1200;
  const FAR = svg('M0 0 L0 -20 Q70 -34 130 -22 Q200 -40 250 -96 Q262 -112 274 -114 L296 -114 Q308 -110 320 -92 Q370 -38 470 -26 Q560 -44 640 -30 Q720 -40 762 -72 Q776 -82 794 -70 Q850 -30 940 -24 Q1060 -40 1200 -20 L1200 0Z');
  const FAR_TOP = svg('M250 -96 Q262 -112 274 -114 L296 -114 Q308 -110 320 -92 L306 -84 L298 -92 L288 -80 L276 -92 L264 -84Z');
  const PLUME = svg('M282 -114 Q276 -126 286 -134 Q282 -148 300 -150 Q318 -156 330 -148 Q316 -146 312 -138 Q302 -132 300 -124 Q292 -122 292 -114Z');

  // Bukit bersusun sawah di depan laut. Di sela-selanya laut terlihat.
  const HILL_TILE = 1700;
  const HILLS = [1, 0.8, 0.6, 0.4, 0.2].map((size) => {
    const path = new Path2D();
    path.moveTo(0, 2);
    for (let x = 0; x <= 1160; x += 10) {
      const edge = Math.sin((Math.PI * x) / 1160);
      const height = 78 * edge * (0.62 + 0.26 * Math.sin(x / 88) + 0.12 * Math.sin(x / 37 + 1));
      path.lineTo(x, 2 - Math.max(0, height * size - (1 - size) * 5));
    }
    path.lineTo(1160, 2);
    path.closePath();
    return path;
  });

  /* ---------- Kumpulan objek yang dipakai ulang ---------- */

  function makePool(size, create) {
    return Array.from({ length: size }, () => Object.assign({ on: false }, create()));
  }

  function take(pool) {
    for (const item of pool) {
      if (!item.on) {
        item.on = true;
        return item;
      }
    }
    return null;
  }

  function clearPool(pool) {
    for (const item of pool) item.on = false;
  }

  // risk: pernah hampir kena. done: sudah tidak bisa berpengaruh lagi.
  const things = makePool(48, () => ({ kind: '', def: null, x: 0, lane: 0, risk: false, done: false }));
  const others = makePool(8, () => ({ type: '', def: null, colors: null, x: 0, y: 0, lastY: 0, lane: 0, speed: 0, cruise: 0, push: 0, risk: false, done: false }));
  const bits = makePool(reducedMotion ? 24 : 110, () => ({ round: false, x: 0, y: 0, vx: 0, vy: 0, fall: 0, size: 1, grow: 0, angle: 0, spin: 0, life: 0, span: 1, color: '' }));
  const notes = makePool(5, () => ({ text: '', x: 0, y: 0, life: 0, big: false }));

  /* ---------- Keadaan permainan ---------- */

  const between = (min, max) => min + Math.random() * (max - min);
  const chance = (odds) => Math.random() < odds;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  let vehicleId, stats, topSpeed, nitroTop;
  let layout = LANDSCAPE;

  let dist, speed, lane, laneY, lastLaneY; // lane: jalur tujuan, laneY: posisi sebenarnya
  let nitro, boosting, body, safe, guard, slip, braking;
  let air, airSpan, airCleared; // sedang melompat bila airSpan > 0
  let timeLeft, running, waited, gates, nextGate, ending, endClock, cause;
  let bonus, combo, comboTime, nearCount;
  let nextRow, openLane, sinceNos, sinceKit;
  let skin = Supis.skins.data(ID); // hanya mengubah gambar
  let clock, wheel, tilt, hop, camShift, lastCamShift, shake, shakeX, shakeY, shakeZoom, lastTick, dustTime, scoreTime;

  // Tempat yang baru saja dilewati, untuk jejak skin. path: jarak dan jalur per langkah, trace: titik gambarnya.
  const TRACE = skin.traceSize;
  const path = { head: 0, dist: new Float64Array(TRACE), lane: new Float64Array(TRACE) };
  const trace = { size: TRACE, x: new Float32Array(TRACE), y: new Float32Array(TRACE) };
  const pose = { time: 0, power: 0, boosting: false, braking: false };

  const vehicles = garage.VEHICLES;
  const shell = Supis.mount({
    id: ID,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'best', label: 'Rekor', value: Supis.scores.text(ID) },
      { id: 'body', label: 'Bodi', value: '' },
    ],
    pausable: true,
    options: [{
      id: 'vehicle',
      label: 'Kendaraan',
      value: 'car',
      choices: Object.keys(vehicles).filter((id) => vehicles[id].price === 0).map((id) => ({ value: id, label: vehicles[id].name })),
    }],
    onStart({ options }) {
      reset(options.vehicle);
    },
    onReady: () => reset(shell.options.vehicle),
    onOption: (id, value) => reset(value),
    onPause: stopEngine,
  });
  const view = Supis.canvas(shell.stage, layout.w, layout.h, 'Jalan tiga jalur Mini Racing');
  const { canvas, ctx } = view;

  function wearSkin() {
    skin = Supis.skins.data(ID);
  }
  document.addEventListener('supis:skin', wearSkin);

  function applyLayout() {
    layout = portrait.matches ? PORTRAIT : LANDSCAPE;
    view.setSize(layout.w, layout.h);
  }
  portrait.addEventListener('change', applyLayout);
  applyLayout();

  function reset(id) {
    wearSkin();
    vehicleId = id;
    stats = garage.statsFor(id, garage.load().levels[id]);
    topSpeed = stats.topSpeed / KMH;
    nitroTop = topSpeed + stats.nitroSpeed / KMH;
    for (const pool of [things, others, bits, notes]) clearPool(pool);
    path.dist.fill(0);
    path.lane.fill(1);
    dist = 0;
    speed = 0;
    lane = 1;
    laneY = 1;
    lastLaneY = 1;
    nitro = stats.nitroTank * NITRO_START;
    boosting = false;
    braking = false;
    body = stats.body;
    safe = 0;
    guard = 0;
    slip = 0;
    air = 0;
    airSpan = 0;
    airCleared = 0;
    timeLeft = START_TIME;
    running = false;
    waited = 0;
    gates = 0;
    nextGate = GATE_GAP;
    ending = '';
    endClock = 0;
    cause = '';
    bonus = 0;
    combo = 0;
    comboTime = 0;
    nearCount = 0;
    nextRow = FIRST_ROW;
    openLane = 1;
    sinceNos = 0;
    sinceKit = 0;
    clock = 0;
    wheel = 0;
    tilt = 0;
    hop = 0;
    camShift = 0;
    lastCamShift = 0;
    shake = 0;
    shakeX = 0;
    shakeY = 0;
    shakeZoom = 1;
    lastTick = 0;
    dustTime = 0;
    scoreTime = 0;
    stopEngine();
    shell.setHud('best', Supis.scores.text(ID));
    shell.setHud('score', 0);
    showBody();
  }

  const totalScore = () => Math.floor(dist) + bonus;

  function showBody() {
    shell.setHud('body', body + '/' + stats.body);
  }

  /* ---------- Suara mesin ---------- */

  let engineLoop = null;
  let boostLoop = null;
  let engineTick = 0;
  const engineTone = { pitch: 1, volume: 0 };

  function stopEngine() {
    if (engineLoop) engineLoop.stop();
    if (boostLoop) boostLoop.stop();
    engineLoop = null;
    boostLoop = null;
    engineTick = 0;
  }

  /** Putaran mesin naik di tiap gigi lalu turun sedikit saat pindah gigi. */
  function tuneEngine(throttle) {
    if (ending) {
      stopEngine();
      return;
    }
    if (engineTick-- > 0) return;
    engineTick = 3; // 15 kali per detik sudah halus karena perubahan nadanya dihaluskan
    if (!engineLoop) engineLoop = sound.loop('race:' + vehicleId);
    const ratio = speed / topSpeed;
    const gear = Math.min(GEARS - 1, Math.floor(ratio * GEARS));
    const rev = ratio * GEARS - gear;
    engineTone.pitch = 0.75 + gear * 0.17 + rev * 0.42 + (airSpan > 0 ? 0.25 : 0);
    engineTone.volume = ENGINE_VOLUME * (throttle ? 1 : 0.6);
    engineLoop.set(engineTone);
    if (boosting && !boostLoop) boostLoop = sound.loop('race:boost');
    if (boosting) {
      engineTone.pitch = 1;
      engineTone.volume = BOOST_VOLUME;
      boostLoop.set(engineTone);
    } else if (boostLoop) {
      boostLoop.stop();
      boostLoop = null;
    }
  }

  /* ---------- Rintangan ----------
     openLane adalah jalur yang pasti kosong di tiap baris. Ia hanya bergeser satu jalur per baris,
     dan jarak antar baris cukup untuk satu kali pindah jalur bahkan saat nitro menyala. */

  function put(kind, x, atLane) {
    const thing = take(things);
    if (!thing) return;
    thing.kind = kind;
    thing.def = KINDS[kind];
    thing.x = x;
    thing.lane = atLane;
    thing.risk = false;
    thing.done = false;
  }

  /** Jalur selain `skip`. */
  function otherLane(skip) {
    return (skip + 1 + Math.floor(Math.random() * 2)) % 3;
  }

  function besideLane(from) {
    return from === 1 ? (chance(0.5) ? 0 : 2) : 1;
  }

  function putBlock(x, atLane, d) {
    const roll = Math.random();
    if (roll < 0.42 + 0.16 * d) put('barrier', x, atLane);
    else if (roll < 0.62) put('hole', x, atLane);
    else if (roll < 0.78) put('oil', x, atLane);
    else for (let i = 0; i < 3; i++) put('cone', x + i * 5, atLane);
  }

  /** Satu jalur tertutup, sering kali jalur yang sedang dipakai pemain. */
  function singleRow(x, d) {
    const blocked = chance(0.6) ? lane : Math.floor(Math.random() * 3);
    if (blocked === openLane) openLane = besideLane(openLane);
    putBlock(x, blocked, d);
  }

  function doubleRow(x, d) {
    if (chance(0.6)) openLane = besideLane(openLane);
    for (let i = 0; i < 3; i++) if (i !== openLane) putBlock(x, i, d);
  }

  /** Tanjakan dengan rintangan tepat di belakangnya. Jalur openLane tetap bebas untuk yang tidak mau melompat. */
  function rampRow(x, d) {
    const rampLane = otherLane(openLane);
    put('ramp', x, rampLane);
    put(chance(0.5) ? 'barrier' : 'hole', x + 13, rampLane);
    if (chance(0.5)) put('barrier', x + 19, rampLane);
    if (chance(d)) put('barrier', x + 13, 3 - openLane - rampLane);
  }

  function laneClear(x, atLane, before, after) {
    for (const thing of things) {
      if (thing.on && thing.def.solid && thing.lane === atLane && thing.x > x - before && thing.x < x + after) return false;
    }
    for (const other of others) {
      if (other.on && Math.abs(other.lane - atLane) < 0.5 && other.x > x - before && other.x < x + after) return false;
    }
    return true;
  }

  /** Kendaraan lain ditaruh supaya bertemu pemain di sekitar x pada kecepatannya sekarang. */
  function putOther(x, wantedLane) {
    const type = pick(TRAFFIC_TYPES);
    const def = TRAFFIC[type];
    const cruise = between(def.speed[0], def.speed[1]);
    const at = Math.max(dist + 105, x - (cruise * (x - dist)) / Math.max(speed, 34));
    if (!laneClear(at, wantedLane, 22, 22)) return;
    const other = take(others);
    if (!other) return;
    other.type = type;
    other.def = def;
    other.colors = OTHER_COLORS[type][Math.floor(flair() * OTHER_COLORS[type].length)];
    other.x = at;
    other.lane = wantedLane;
    other.y = wantedLane;
    other.lastY = wantedLane;
    other.speed = cruise;
    other.cruise = cruise;
    other.push = 0;
    other.risk = false;
    other.done = false;
  }

  function trafficRow(x, d) {
    const first = chance(0.6) ? lane : Math.floor(Math.random() * 3);
    putOther(x, first);
    if (chance(0.25 + 0.5 * d)) putOther(x + 34, otherLane(first));
  }

  /** Isi satu baris di x. Mengembalikan posisi baris berikutnya. */
  function addRow(x) {
    const d = difficulty(x);
    const gate = Math.round(x / GATE_GAP) * GATE_GAP;
    if (gate > 0 && Math.abs(x - gate) < GATE_CLEAR) return gate + GATE_CLEAR;

    let gap = rowGap(x) + between(0, 14);
    const roll = Math.random();
    const traffic = 0.26 + 0.12 * d;
    const double = 0.12 + 0.36 * d;
    if (x > 350 && roll < traffic) {
      trafficRow(x, d);
      gap *= 1.1;
    } else if (x > 600 && roll < traffic + 0.1) {
      rampRow(x, d);
      gap = Math.max(gap, 84); // tempat mendarat selalu kosong
    } else if (x > 500 && roll < traffic + 0.1 + double) {
      doubleRow(x, d);
    } else {
      singleRow(x, d);
    }
    addPickup(x + gap / 2);
    return x + gap;
  }

  function addPickup(x) {
    sinceNos++;
    sinceKit++;
    if (body < stats.body && sinceKit > 5 && chance(0.3)) {
      sinceKit = 0;
      put('kit', x, Math.floor(Math.random() * 3));
    } else if (sinceNos > 2 && chance(0.34)) {
      sinceNos = 0;
      put('nos', x, Math.floor(Math.random() * 3));
    }
  }

  /* ---------- Kendaraan lain ---------- */

  /** Jarak ke penghalang terdekat di depan pada jalur ini, atau Infinity. */
  function blockAhead(other, atLane) {
    let nearest = Infinity;
    for (const thing of things) {
      if (thing.on && thing.def.solid && thing.lane === atLane && thing.x > other.x) nearest = Math.min(nearest, thing.x - other.x - other.def.len / 2);
    }
    for (const item of others) {
      if (item.on && item !== other && item.x > other.x && Math.abs(item.y - atLane) < 0.7) {
        nearest = Math.min(nearest, item.x - other.x - (item.def.len + other.def.len) / 2);
      }
    }
    if (dist > other.x && Math.abs(laneY - atLane) < 0.7) nearest = Math.min(nearest, dist - other.x - (stats.length + other.def.len) / 2);
    return nearest;
  }

  /** Pindah jalur hanya jika pemain masih punya waktu lebih dari cukup untuk melihatnya,
      atau pemain sedang tertahan pelan dan jalur tujuannya jauh dari pemain. */
  function tryMerge(other) {
    const away = other.x - dist;
    const roomy = away > 36 + Math.max(0, speed - other.speed) * 1.5;
    if (!roomy && speed > 10) return;
    for (let step = -1; step <= 1; step += 2) {
      const target = other.lane + step;
      if (!roomy && Math.abs(target - laneY) < 1.5) continue;
      if (target < 0 || target > 2 || !laneClear(other.x, target, 24, TRAFFIC_LOOK)) continue;
      other.lane = target;
      return;
    }
  }

  function updateOthers(dt) {
    for (const other of others) {
      if (!other.on) continue;
      const ahead = blockAhead(other, other.lane);
      if (ahead < TRAFFIC_LOOK && Math.abs(other.y - other.lane) < 0.05) tryMerge(other);
      const room = Math.max(0, ahead - 6);
      const wanted = Math.min(other.cruise + other.push, room * 0.9);
      other.push = Math.max(0, other.push - 6 * dt);
      other.speed += clamp(wanted - other.speed, -18 * dt, 9 * dt);
      other.x += other.speed * dt;
      other.lastY = other.y;
      other.y += clamp(other.lane - other.y, -1.6 * dt, 1.6 * dt);
      if (other.x < dist - 45 || other.x > dist + 330) other.on = false;
    }
  }

  /* ---------- Tabrakan dan poin ---------- */

  const touches = (x, y, len, reach) => Math.abs(x - dist) < (len + stats.length) / 2 && Math.abs(y - laneY) < reach + stats.reach;

  /** Tandai benda berbahaya yang hampir tertabrak, lalu beri poin bila akhirnya terlewati. */
  function watchNear(item, y, itemSpeed, len, reach) {
    const half = (len + stats.length) / 2;
    const room = item.x - dist - half;
    if (room > 0) {
      const closing = speed - itemSpeed;
      if (!airSpan && closing > NEAR_MIN_CLOSING && room / closing < stats.nearWindow && Math.abs(y - laneY) < reach + stats.reach) item.risk = true;
    } else if (item.x < dist - half) {
      item.done = true;
      if (item.risk && safe <= 0 && !ending) nearMiss();
    }
  }

  function nearMiss() {
    combo = comboTime > 0 ? Math.min(NEAR_COMBO_MAX, combo + 1) : 1;
    comboTime = NEAR_COMBO_TIME;
    nearCount++;
    const points = NEAR_POINTS * combo;
    bonus += points;
    nitro = Math.min(stats.nitroTank, nitro + NITRO_NEAR);
    addNote('Nyaris! +' + points, false);
    sound.play('race:near', 1 + (combo - 1) * 0.12);
  }

  function addNote(text, big) {
    let note = take(notes);
    if (!note) note = notes[0];
    note.text = text;
    note.big = big;
    note.life = big ? 1.8 : 1.1;
    note.x = big ? layout.w / 2 : layout.anchor + 26;
    note.y = big ? layout.road - 112 : groundY(laneY) - 74 * layout.art;
    if (!big) for (const item of notes) if (item.on && item !== note && !item.big) item.y -= 20;
  }

  function crash(reason) {
    if (safe > 0) return;
    body--;
    showBody();
    cause = reason;
    speed *= CRASH_KEEP;
    boosting = false;
    safe = CRASH_SAFE;
    combo = 0;
    comboTime = 0;
    shake = 0.4;
    slip = 0;
    scatter(skin.sparks[0], 5, 0);
    scatter(skin.sparks[1], 7, 0);
    smoke(3);
    sound.play('race:crash');
    sound.buzz(body > 0 ? 60 : 160);
    if (body > 0) return;
    ending = 'wreck';
    endClock = 0;
  }

  function hitThing(thing) {
    const { kind } = thing;
    if (kind === 'nos' || kind === 'kit') {
      thing.on = false;
      if (kind === 'nos') nitro = Math.min(stats.nitroTank, nitro + NITRO_PICKUP);
      else body = Math.min(stats.body, body + 1);
      showBody();
      addNote(kind === 'nos' ? 'Nitro +' + NITRO_PICKUP : 'Bodi diperbaiki', false);
      scatter(kind === 'nos' ? COLOR.aqua : COLOR.white, 6, 30);
      sound.play('race:pickup');
    } else if (kind === 'ramp') {
      thing.done = true;
      if (speed < 7) return;
      airSpan = clamp(0.72 + speed * 0.0065, 0.78, 1.15);
      air = 0;
      airCleared = 0;
      boosting = false;
      sound.play('race:jump');
    } else if (safe > 0) {
      thing.done = true; // baru saja menabrak: tidak dihukum dua kali
    } else if (kind === 'barrier') {
      thing.on = false;
      scatter(COLOR.coral, 10, 40);
      if (speed > BUMP_SPEED) crash(thing.def.cause);
      else sound.play('race:cone');
    } else if (kind === 'cone') {
      thing.on = false;
      speed *= 0.84;
      scatter(COLOR.coral, 4, 60);
      shake = Math.max(shake, 0.1);
      sound.play('race:cone');
    } else {
      thing.done = true;
      thing.risk = false;
      slip = kind === 'oil' ? 0.95 : 0.35;
      speed *= kind === 'oil' ? 0.94 : 0.74;
      boosting = false;
      if (kind === 'hole') {
        hop = 1;
        shake = Math.max(shake, 0.18);
      }
      sound.play(kind === 'oil' ? 'race:skid' : 'race:bump');
      sound.buzz(25);
    }
  }

  function checkHits() {
    for (const thing of things) {
      if (!thing.on) continue;
      if (thing.x < dist - 40) {
        thing.on = false;
        continue;
      }
      if (thing.done || ending === 'wreck') continue;
      const { len, reach, danger } = thing.def;
      if (touches(thing.x, thing.lane, len, reach)) {
        if (airSpan > 0) {
          if (thing.kind !== 'nos' && thing.kind !== 'kit' && thing.kind !== 'ramp') airCleared++;
          thing.done = true;
        } else if (guard <= 0) {
          hitThing(thing);
        }
        if (ending === 'wreck') return;
      }
      if (danger && !thing.done && thing.on) watchNear(thing, thing.lane, 0, len, reach);
    }
    for (const other of others) {
      if (!other.on || other.done || ending === 'wreck') continue;
      if (touches(other.x, other.y, other.def.len, TRAFFIC_REACH)) {
        if (airSpan > 0) {
          airCleared++;
          other.done = true;
        } else if (guard <= 0) {
          other.done = true; // tidak bisa ditabrak dua kali
          if (safe > 0) continue;
          if (speed - other.speed < BUMP_SPEED && other.x - dist > stats.length / 2) {
            other.done = false; // cuma menyentuh bemper: ikut melambat, tidak rusak
            speed = Math.max(0, other.speed - 1);
            continue;
          }
          other.push = 12;
          speed = Math.min(speed, other.speed * 2);
          crash(other.def.cause);
        }
      } else {
        watchNear(other, other.y, other.speed, other.def.len, TRAFFIC_REACH);
      }
    }
  }

  function updateGate() {
    if (dist < nextGate || ending === 'wreck') return;
    gates++;
    nextGate += GATE_GAP;
    const seconds = gateBonus(gates);
    timeLeft += seconds;
    bonus += GATE_POINTS;
    if (ending === 'time') ending = ''; // sempat menggelinding melewati gerbang: balapan lanjut
    addNote('Checkpoint! +' + seconds + ' dtk', true);
    sound.play('race:checkpoint');
  }

  /* ---------- Partikel ---------- */

  function addBit(color, x, y, vx, vy, size, span, fall) {
    const bit = take(bits);
    if (!bit) return null;
    bit.color = color;
    bit.x = x;
    bit.y = y;
    bit.vx = vx;
    bit.vy = vy;
    bit.fall = fall;
    bit.size = size;
    bit.grow = 0;
    bit.angle = flair() * 6;
    bit.spin = flairIn(-9, 9);
    bit.span = span;
    bit.life = span;
    bit.round = false;
    return bit;
  }

  function scatter(color, count, forward) {
    const y = groundY(laneY) - 20 * layout.art;
    for (let i = 0; i < count; i++) addBit(color, layout.anchor + flairIn(0, 44), y + flairIn(-14, 10), flairIn(-120, 190) + forward, flairIn(-250, -60), flairIn(0.7, 1.6), flairIn(0.5, 0.9), 760);
  }

  /** Debu atau asap: bulatan yang membesar lalu hilang. */
  function puff(color, x, y, vx, vy, size, span) {
    const bit = addBit(color, x, y, vx, vy, size, span, 0);
    if (!bit) return;
    bit.round = true;
    bit.grow = size * 1.6;
  }

  function smoke(count) {
    for (let i = 0; i < count; i++) puff(COLOR.soot, layout.anchor + flairIn(10, 46), groundY(laneY) - 34 * layout.art, flairIn(-90, -20), flairIn(-70, -30), flairIn(3, 6), flairIn(0.5, 0.9));
  }

  function tyreDust(color, size) {
    const rear = layout.anchor + skin[vehicleId].wheels[0][0] * layout.art;
    puff(color, rear, groundY(laneY) - 3, -speed * flairIn(2.5, 5), flairIn(-38, -8), size, flairIn(0.25, 0.5));
  }

  function updateEffects(dt) {
    for (const bit of bits) {
      if (!bit.on) continue;
      bit.vy += bit.fall * dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.angle += bit.spin * dt;
      bit.size += bit.grow * dt;
      bit.life -= dt;
      if (bit.life <= 0) bit.on = false;
    }
    for (const note of notes) {
      if (!note.on) continue;
      note.life -= dt;
      if (!reducedMotion && !note.big) note.y -= 26 * dt;
      if (note.life <= 0) note.on = false;
    }
    shake = Math.max(0, shake - dt);
    const strength = reducedMotion ? 0 : Math.min(1, shake * 3) * 8;
    shakeX = flairIn(-strength, strength);
    shakeY = flairIn(-strength, strength) * 0.6;
    shakeZoom = 1 + (strength * 2.2) / layout.w;

    dustTime -= dt;
    if (dustTime > 0 || reducedMotion || airSpan > 0) return;
    dustTime = 0.05;
    if ((braking && speed > 14) || (slip > 0 && speed > 8)) tyreDust(COLOR.smoke, flairIn(3, 5));
    else if (Math.abs(lane - laneY) > 0.25 && speed > 20) tyreDust(COLOR.dust, flairIn(2, 4));
    if (body === 1 && stats.body > 1 && !ending && flairOdds(0.35)) smoke(1);
    if (ending === 'wreck') smoke(1);
  }

  /* ---------- Satu langkah permainan ---------- */

  const held = (a, b) => shell.keys.has(a) || shell.keys.has(b);

  function steer(step) {
    if (ending === 'wreck') return;
    lane = clamp(lane + step, 0, 2);
  }

  function updateSpeed(dt) {
    const gas = !ending && held('ArrowRight', 'KeyD');
    const wasBraking = braking;
    braking = ending !== 'wreck' && held('ArrowLeft', 'KeyA') && speed > 0;
    if (airSpan > 0) return gas; // di udara kecepatan tetap

    const wantsNitro = !ending && !braking && slip <= 0 && shell.keys.has('Space');
    if (!wantsNitro || nitro <= 0) boosting = false;
    else if (!boosting && nitro > NITRO_MIN) {
      boosting = true;
      sound.play('race:nitro');
      if (skin.boom) sound.play(skin.boom);
      sound.buzz(20);
    }
    if (boosting) nitro = Math.max(0, nitro - NITRO_BURN * dt);

    const top = boosting ? nitroTop : topSpeed;
    if (braking) {
      speed = Math.max(0, speed - stats.brake * dt);
      if (!wasBraking && speed > 22) sound.play('race:skid');
    } else if (ending) {
      speed = Math.max(0, speed - Math.max(ending === 'wreck' ? 14 : 9, speed / 3) * dt);
    } else if (speed > top) {
      speed = Math.max(top, speed - OVER_DRAG * dt);
    } else if ((gas || boosting) && slip <= 0) {
      const force = stats.accel + (boosting ? stats.nitroAccel : 0);
      speed = Math.min(top, speed + force * (1 - 0.94 * (speed / top) ** 2) * dt);
    } else {
      speed = Math.max(0, speed - (COAST + speed * COAST_DRAG) * dt);
    }
    return gas;
  }

  function updateAir(dt) {
    if (!airSpan) return;
    air += dt;
    if (air < airSpan) return;
    airSpan = 0;
    air = 0;
    guard = LAND_GUARD;
    hop = 0.8;
    const points = RAMP_POINTS + CLEAR_POINTS * airCleared;
    bonus += points;
    addNote('Lompat! +' + points, false);
    sound.play('race:bump');
    if (!reducedMotion) for (let i = 0; i < 5; i++) tyreDust(COLOR.dust, flairIn(3, 6));
  }

  function updateClock(dt, gas) {
    if (ending) {
      endClock += dt;
      return;
    }
    waited += dt;
    if (!running && (gas || speed > 0 || waited > START_WAIT)) running = true;
    if (!running) return;
    timeLeft -= dt;
    const tick = Math.ceil(timeLeft);
    if (timeLeft < LOW_TIME && tick !== lastTick && tick > 0) sound.play('race:tick', tick <= 3 ? 1.25 : 1);
    lastTick = tick;
    if (timeLeft > 0) return;
    timeLeft = 0;
    ending = 'time';
    endClock = 0;
    boosting = false;
    sound.play('race:sputter');
  }

  function update(dt) {
    clock += dt;
    lastLaneY = laneY;
    lastCamShift = camShift;
    safe = Math.max(0, safe - dt);
    guard = Math.max(0, guard - dt);
    slip = Math.max(0, slip - dt);
    comboTime = Math.max(0, comboTime - dt);

    const gas = updateSpeed(dt);
    const grip = stats.handling * (slip > 0 ? SLIP_STEER : 1) * (airSpan > 0 ? 0.55 : 1) * Math.min(1, 0.25 + speed / 12);
    laneY += clamp((lane - laneY) * STEER_EASE, -grip, grip) * dt;
    dist += speed * dt;
    path.head = (path.head + 1) % TRACE;
    path.dist[path.head] = dist;
    path.lane[path.head] = laneY;
    wheel = (wheel + speed * dt * 0.75) % (Math.PI * 2);

    updateAir(dt);
    while (nextRow < dist + AHEAD) nextRow = addRow(nextRow);
    updateOthers(dt);
    checkHits();
    updateGate();
    updateClock(dt, gas);
    updateEffects(dt);
    updatePose(dt, gas);
    tuneEngine(gas || boosting);
    // Skor di luar canvas cukup diperbarui beberapa kali per detik, supaya halaman tidak ditata ulang tiap frame.
    scoreTime -= dt;
    if (scoreTime <= 0) {
      scoreTime = SCORE_EVERY;
      shell.setHud('score', totalScore());
    }
    if (ending && (speed < 0.5 || endClock > ROLL_TIME || (ending === 'wreck' && endClock > WRECK_TIME))) endRound();
  }

  /** Badan kendaraan mendongak saat gas, menunduk saat rem. Kamera ikut mundur atau maju sedikit. */
  function updatePose(dt, gas) {
    const push = boosting ? 1 : braking ? -1 : gas && speed < topSpeed * 0.7 ? 0.45 : 0;
    tilt += (push * 0.05 - tilt) * Math.min(1, dt * 9);
    hop = Math.max(0, hop - dt * 5);
    camShift += (push * 16 - camShift) * Math.min(1, dt * 3.5);
  }

  function endRound() {
    stopEngine();
    shell.setHud('score', totalScore());
    const far = Supis.formatNumber(Math.floor(dist)) + ' m';
    const message = ending === 'wreck'
      ? vehicles[vehicleId].name + ' ringsek setelah ' + far + ', ' + cause + '.'
      : 'Waktu habis setelah ' + far + '. Kejar checkpoint untuk menambah waktu.';
    shell.finish({ result: 'over', title: 'Game Over', message, score: totalScore() });
    shell.setHud('best', Supis.scores.text(ID));
  }

  /* ---------- Gambar: bantuan ----------
     Titik hilang ada di atas kendaraan pemain: jalur yang lebih jauh lebih kecil dan bergeser lebih pelan. */

  let cam = 0; // jarak pemain di frame ini
  let originX = 0; // posisi layar pemain di frame ini
  let color = DAY;

  const groundY = (y) => layout.road + 48 * y + 4 * y * y;
  const scaleAt = (y) => 0.8 + 0.11 * y;
  const screenX = (x, scale) => originX + (x - cam) * layout.ppm * scale;

  function fill(path, style) {
    ctx.fillStyle = style;
    ctx.fill(path);
  }

  function quad(ax, ay, bx, by, cx, cy, dx, dy) {
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo(cx, cy);
    ctx.lineTo(dx, dy);
    ctx.closePath();
  }

  /** Bidang di permukaan jalan dari x0 sampai x1 meter, jalur y0 sampai y1. Panggil di antara beginPath dan fill. */
  function roadQuad(x0, x1, y0, y1) {
    const s0 = scaleAt(y0);
    const s1 = scaleAt(y1);
    quad(screenX(x0, s0), groundY(y0), screenX(x1, s0), groundY(y0), screenX(x1, s1), groundY(y1), screenX(x0, s1), groundY(y1));
  }

  /** Potongan berulang sepanjang jalan, misalnya garis putus-putus. */
  function roadDashes(every, length, y0, y1, style) {
    ctx.fillStyle = style;
    ctx.beginPath();
    const back = originX / (layout.ppm * scaleAt(y0)) + length;
    const front = (layout.w - originX) / (layout.ppm * scaleAt(y0));
    for (let x = Math.floor((cam - back) / every) * every; x < cam + front; x += every) roadQuad(x, x + length, y0, y1);
    ctx.fill();
  }

  /** Pindah ke posisi benda di jalan. flat: gambar rebah di aspal, jadi ikut miring mengikuti perspektif. */
  function place(x, y, flat) {
    const scale = scaleAt(y);
    const size = scale * layout.art;
    const lean = flat ? ((x - cam) * layout.ppm * 0.11) / (48 + 8 * y) : 0;
    ctx.save();
    ctx.transform(size, 0, lean * size, size, screenX(x, scale), groundY(y));
  }

  /* ---------- Gambar: pemandangan ---------- */

  function hash(n) {
    const value = Math.sin(n * 127.1) * 43758.5453;
    return value - Math.floor(value);
  }

  const STARS = Array.from({ length: 46 }, (_, i) => ({ x: hash(i + 1), y: hash(i + 60), size: i % 6 === 0 ? 3 : 2 }));

  /** Gambar path berulang yang bergeser sebanding jarak. */
  function drawTiles(paths, styles, tile, rate, y) {
    const shift = (cam * layout.ppm * rate) % tile;
    for (let x = -shift; x < layout.w; x += tile) {
      ctx.save();
      ctx.translate(x, y);
      for (let i = 0; i < paths.length; i++) fill(paths[i], styles[i % styles.length]);
      ctx.restore();
    }
  }

  function circle(x, y, r, style) {
    ctx.fillStyle = style;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const FAR_PATHS = [FAR, FAR_TOP];
  const farStyles = ['', ''];
  const hillStyles = ['', ''];
  const plumePaths = [PLUME];
  const plumeStyles = [''];

  function drawSky(horizon) {
    const { w } = layout;
    ctx.fillStyle = color.sky0;
    ctx.fillRect(0, 0, w, horizon * 0.42 + 1);
    ctx.fillStyle = color.sky1;
    ctx.fillRect(0, horizon * 0.42, w, horizon * 0.32 + 1);
    ctx.fillStyle = color.sky2;
    ctx.fillRect(0, horizon * 0.74, w, horizon * 0.26);

    const day = timeShare(cam, 0);
    const dusk = timeShare(cam, 1);
    const night = timeShare(cam, 2);
    if (night > 0.5) {
      ctx.globalAlpha = (night - 0.5) * 1.8;
      ctx.fillStyle = COLOR.white;
      for (const star of STARS) ctx.fillRect(star.x * w, star.y * horizon * 0.72, star.size, star.size);
      ctx.translate(w * 0.64, 84);
      fill(MOON, NIGHT.sun);
      ctx.translate(-w * 0.64, -84);
      ctx.globalAlpha = 1;
    }
    // Matahari turun dari siang ke senja, lalu tenggelam di balik laut.
    const sunshine = day + dusk;
    if (sunshine > 0.02) circle(w * 0.64, horizon - 18 - 92 * day + 70 * night, 24 + 14 * dusk, color.sun);

    const drift = cam * layout.ppm * 0.03 + clock * (reducedMotion ? 0 : 3);
    for (let i = 0; i < 4; i++) {
      const x = (((i * 263 + 60 - drift) % (w + 200)) + w + 200) % (w + 200) - 100;
      const y = 34 + hash(i + 7) * horizon * 0.36;
      ctx.fillStyle = color.cloud;
      ctx.beginPath();
      ctx.roundRect(x, y, 74, 12, 6);
      ctx.roundRect(x + 16, y - 9, 36, 14, 7);
      ctx.roundRect(x + 34, y + 7, 58, 10, 5);
      ctx.fill();
    }
  }

  function drawBoats(horizon) {
    const spacing = 420;
    const shift = cam * layout.ppm * 0.17;
    for (let i = Math.floor(shift / spacing); i * spacing - shift < layout.w + 40; i++) {
      const x = i * spacing - shift + hash(i) * 260;
      ctx.save();
      ctx.translate(x, horizon + 12 + hash(i + 5) * 10);
      ctx.scale(0.62, 0.62);
      fill(BOAT.sail, hash(i + 9) < 0.5 ? color.boat : COLOR.coral);
      fill(BOAT.hull, color.kerbDark);
      ctx.restore();
    }
  }

  function drawBackdrop() {
    const horizon = layout.road - 84;
    const vergeTop = layout.road - 48;
    drawSky(horizon);
    plumeStyles[0] = color.cloud;
    farStyles[0] = color.far;
    farStyles[1] = color.farTop;
    hillStyles[0] = color.hill0;
    hillStyles[1] = color.hill1;
    drawTiles(plumePaths, plumeStyles, FAR_TILE, 0.045, horizon + 1);
    drawTiles(FAR_PATHS, farStyles, FAR_TILE, 0.045, horizon + 1);
    ctx.fillStyle = color.sea;
    ctx.fillRect(0, horizon, layout.w, vergeTop - horizon + 2);
    ctx.fillStyle = color.seaLine;
    for (let i = 0; i < 9; i++) {
      const width = layout.w + 120;
      const x = (((hash(i + 30) * width - cam * layout.ppm * (0.1 + i * 0.012)) % width) + width) % width - 60;
      ctx.fillRect(x, horizon + 5 + i * 3.4, 26 + hash(i + 80) * 40, 2);
    }
    drawBoats(horizon);
    drawTiles(HILLS, hillStyles, HILL_TILE, 0.24, vergeTop);
    ctx.fillStyle = color.verge;
    ctx.fillRect(0, vergeTop, layout.w, layout.road - vergeTop);
    ctx.fillStyle = color.vergeDark;
    ctx.fillRect(0, vergeTop, layout.w, 4);
  }

  const SIDE_SLOT = 24; // meter antar benda di pinggir jalan
  const SIDE_Y = -0.95;

  function drawPalm(sway) {
    fill(PALM.trunk, color.trunk);
    ctx.save();
    ctx.translate(10, -78);
    ctx.rotate(sway);
    ctx.translate(-10, 78);
    fill(PALM.back, color.leaf);
    fill(PALM.front, color.leafLight);
    ctx.restore();
  }

  function drawSideItem(slot, lit) {
    const roll = hash(slot + 0.37);
    if (slot % 6 === 0) {
      if (lit > 0.4) {
        ctx.globalAlpha = 0.16;
        fill(POLE.beam, COLOR.coin);
        ctx.globalAlpha = 1;
      }
      fill(POLE.post, color.pole);
      fill(POLE.lamp, lit > 0.4 ? COLOR.coin : color.kerbLight);
    } else if (slot % 6 === 3) {
      fill(STONE.base, color.kerbLight);
      fill(STONE.cap, COLOR.coin);
    } else if (roll < 0.36) {
      drawPalm(reducedMotion ? 0 : Math.sin(clock * 1.3 + slot) * 0.05);
    } else if (roll < 0.52) {
      fill(HOUSE.wall, color.wall);
      fill(HOUSE.door, color.trunk);
      fill(HOUSE.window, color.window);
      fill(HOUSE.roof, color.roof);
      fill(HOUSE.ridge, color.wall);
    } else if (roll < 0.66) {
      fill(STALL.posts, color.trunk);
      fill(STALL.jars, COLOR.coin);
      fill(STALL.table, color.wall);
      fill(STALL.roof, color.kerbLight);
      fill(STALL.stripes, roll < 0.59 ? COLOR.coral : COLOR.aquaDeep);
    } else if (roll < 0.78) {
      fill(PENJOR.pole, color.trunk);
      fill(PENJOR.drops, COLOR.coin);
    } else {
      fill(BUSH.low, color.leaf);
      fill(BUSH.high, color.leafLight);
    }
  }

  function drawRoadside() {
    const lit = timeShare(cam, 2) + timeShare(cam, 1) * 0.3;
    const perSlot = SIDE_SLOT * layout.ppm * scaleAt(SIDE_Y);
    const first = Math.floor(cam / SIDE_SLOT - (originX + 70) / perSlot);
    const last = Math.ceil(cam / SIDE_SLOT + (layout.w - originX + 70) / perSlot);
    for (let slot = first; slot <= last; slot++) {
      if (slot < 0) continue;
      place(slot * SIDE_SLOT + hash(slot) * 7, SIDE_Y);
      drawSideItem(slot, lit);
      ctx.restore();
    }
  }

  function drawRoad() {
    const top = groundY(-0.62);
    const bottom = groundY(2.58);
    ctx.fillStyle = color.road;
    ctx.fillRect(0, top, layout.w, bottom - top);
    roadDashes(38, 13, 0.06, 0.4, color.roadPatch); // tambalan aspal
    roadDashes(53, 17, 1.62, 2.02, color.roadPatch);
    roadDashes(13, 5.5, 0.47, 0.53, color.line);
    roadDashes(13, 5.5, 1.47, 1.53, color.line);
    ctx.fillStyle = color.verge;
    ctx.fillRect(0, bottom, layout.w, layout.h - bottom);
    ctx.fillStyle = color.kerbLight;
    ctx.fillRect(0, top - 6, layout.w, 7);
    ctx.fillRect(0, bottom - 1, layout.w, 11);
    ctx.fillStyle = color.kerbDark;
    ctx.beginPath();
    drawKerb(top - 6, 7, scaleAt(-0.62));
    drawKerb(bottom - 1, 11, scaleAt(2.58));
    ctx.fill();
  }

  /** Trotoar hitam putih, 5 m per kotak. */
  function drawKerb(y, height, scale) {
    const block = 5 * layout.ppm * scale;
    for (let x = originX - ((cam * layout.ppm * scale) % (block * 2)) - Math.ceil(originX / (block * 2)) * block * 2; x < layout.w; x += block * 2) ctx.rect(x, y, block, height);
  }

  /* ---------- Gambar: gerbang checkpoint ---------- */

  const POST_HEIGHT = 178;

  function drawGateLine(x) {
    ctx.fillStyle = COLOR.white;
    ctx.beginPath();
    roadQuad(x - 1.6, x + 1.6, -0.6, 2.56);
    ctx.fill();
    ctx.fillStyle = COLOR.ink;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) roadQuad(x + (i % 2 ? 0 : -1.6), x + (i % 2 ? 1.6 : 0), -0.6 + i * 0.395, -0.6 + (i + 1) * 0.395);
    ctx.fill();
  }

  function drawPost(x, y) {
    place(x, y);
    ctx.fillStyle = COLOR.white;
    ctx.fillRect(-7, -POST_HEIGHT, 14, POST_HEIGHT);
    ctx.fillStyle = COLOR.coral;
    for (let i = 0; i < 4; i++) ctx.fillRect(-7, -POST_HEIGHT + 22 + i * 44, 14, 22);
    ctx.restore();
  }

  function drawGateFront(x) {
    const farScale = scaleAt(-0.8);
    const nearScale = scaleAt(2.72);
    const farX = screenX(x, farScale);
    const nearX = screenX(x, nearScale);
    const farTop = groundY(-0.8) - POST_HEIGHT * farScale * layout.art;
    const nearTop = groundY(2.72) - POST_HEIGHT * nearScale * layout.art;
    const thick = 34 * layout.art;
    ctx.fillStyle = COLOR.lime;
    ctx.beginPath();
    quad(farX - 7, farTop, nearX + 7, nearTop, nearX + 7, nearTop + thick, farX - 7, farTop + thick * 0.72);
    ctx.fill();
    ctx.fillStyle = COLOR.ink;
    ctx.beginPath();
    for (let i = 1; i < 8; i += 2) {
      const a = i / 9;
      const b = (i + 1) / 9;
      const ya = farTop + (nearTop - farTop) * a;
      const yb = farTop + (nearTop - farTop) * b;
      quad(farX + (nearX - farX) * a, ya + thick * 0.24, farX + (nearX - farX) * b, yb + thick * 0.24, farX + (nearX - farX) * b, yb + thick * 0.62, farX + (nearX - farX) * a, ya + thick * 0.62);
    }
    ctx.fill();
    drawPost(x, 2.72);
  }

  const inView = (x, margin) => {
    const at = screenX(x, scaleAt(1));
    return at > -margin && at < layout.w + margin;
  };

  /* ---------- Gambar: rintangan ---------- */

  /** Pembatas jalan: balok melintang di jalur. Sisi yang menghadap pemain ikut terlihat. */
  const BARRIER_HALF = 1.6;
  function drawBarrier(x, y) {
    const near = y + 0.33;
    const far = y - 0.33;
    const height = 29 * scaleAt(y) * layout.art;
    const nearY = groundY(near);
    const farY = groundY(far);
    const side = x > cam ? -BARRIER_HALF : BARRIER_HALF;
    const nx = screenX(x + side, scaleAt(near));
    const fx = screenX(x + side, scaleAt(far));
    const nx0 = screenX(x - BARRIER_HALF, scaleAt(near));
    const nx1 = screenX(x + BARRIER_HALF, scaleAt(near));
    const fx0 = screenX(x - BARRIER_HALF, scaleAt(far));
    const fx1 = screenX(x + BARRIER_HALF, scaleAt(far));

    ctx.fillStyle = COLOR.coralDeep; // sisi melintang
    ctx.beginPath();
    quad(fx, farY - height, nx, nearY - height, nx, nearY, fx, farY);
    ctx.fill();
    ctx.fillStyle = COLOR.white;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = 0.06 + i * 0.32;
      const b = a + 0.16;
      quad(fx + (nx - fx) * a, farY + (nearY - farY) * a - height, fx + (nx - fx) * b, farY + (nearY - farY) * b - height, fx + (nx - fx) * (b + 0.1), farY + (nearY - farY) * (b + 0.1), fx + (nx - fx) * (a + 0.1), farY + (nearY - farY) * (a + 0.1));
    }
    ctx.fill();
    ctx.fillStyle = COLOR.coral; // atas dan depan
    ctx.beginPath();
    quad(fx0, farY - height, fx1, farY - height, nx1, nearY - height, nx0, nearY - height);
    ctx.rect(nx0, nearY - height, nx1 - nx0, height);
    ctx.fill();
    ctx.fillStyle = COLOR.white;
    ctx.fillRect(nx0, nearY - height * 0.72, nx1 - nx0, height * 0.38);
    // Lampu peringatan berkedip
    const blink = reducedMotion || Math.floor(clock * 4) % 2 === 0;
    circle((fx0 + fx1) / 2, farY - height - 4, 4.5 * layout.art, blink ? COLOR.coin : COLOR.coinDeep);
    circle((nx0 + nx1) / 2, nearY - height - 4, 5 * layout.art, blink ? COLOR.coin : COLOR.coinDeep);
  }

  function drawRamp(x, y) {
    const near = y + 0.36;
    const far = y - 0.36;
    const nearY = groundY(near);
    const farY = groundY(far);
    const rise = 27 * scaleAt(y) * layout.art;
    const n0 = screenX(x - 4.5, scaleAt(near));
    const n1 = screenX(x + 4.5, scaleAt(near));
    const f0 = screenX(x - 4.5, scaleAt(far));
    const f1 = screenX(x + 4.5, scaleAt(far));
    ctx.fillStyle = COLOR.wood;
    ctx.beginPath();
    quad(f0, farY, f1, farY - rise, n1, nearY - rise, n0, nearY);
    ctx.fill();
    ctx.fillStyle = COLOR.coin; // panah ke arah lompatan
    ctx.beginPath();
    for (let i = 0; i < 2; i++) {
      const a = 0.18 + i * 0.36;
      const b = a + 0.16;
      const tip = a + 0.2;
      const mid = (nearY + farY) / 2;
      const midX = (t) => (f0 + n0) / 2 + ((f1 + n1 - f0 - n0) / 2) * t;
      ctx.moveTo(f0 + (f1 - f0) * a, farY - rise * a);
      ctx.lineTo(f0 + (f1 - f0) * b, farY - rise * b);
      ctx.lineTo(midX(tip + 0.16), mid - rise * (tip + 0.16));
      ctx.lineTo(n0 + (n1 - n0) * b, nearY - rise * b);
      ctx.lineTo(n0 + (n1 - n0) * a, nearY - rise * a);
      ctx.lineTo(midX(tip), mid - rise * tip);
      ctx.closePath();
    }
    ctx.fill();
    ctx.fillStyle = COLOR.woodDeep;
    ctx.beginPath();
    ctx.moveTo(n0, nearY);
    ctx.lineTo(n1, nearY - rise);
    ctx.lineTo(n1, nearY);
    ctx.closePath();
    ctx.fill();
  }

  function drawDecal(thing) {
    place(thing.x, thing.lane, true);
    if (thing.kind === 'hole') {
      fill(HOLE_CRACK, color.kerbDark);
      fill(HOLE, color.kerbDark);
      fill(HOLE_DEEP, COLOR.dark);
    } else {
      fill(OIL, COLOR.oil);
      fill(OIL_SHINE, COLOR.oilShine);
    }
    ctx.restore();
  }

  function drawPickup(thing) {
    place(thing.x, thing.lane);
    ctx.fillStyle = COLOR.dark;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(-13, -3, 26, 5);
    ctx.globalAlpha = 1;
    ctx.translate(0, -8 + (reducedMotion ? 0 : Math.sin(clock * 5 + thing.x) * 3));
    if (thing.kind === 'nos') {
      ctx.rotate(0.22);
      fill(BOTTLE_CAP, COLOR.rim);
      fill(BOTTLE, COLOR.aqua);
      ctx.translate(0, -19);
      fill(BOLT, COLOR.ink);
    } else {
      fill(KIT, COLOR.white);
      fill(KIT_PLUS, COLOR.coral);
    }
    ctx.restore();
  }

  function drawThing(thing) {
    if (thing.kind === 'barrier') drawBarrier(thing.x, thing.lane);
    else if (thing.kind === 'ramp') drawRamp(thing.x, thing.lane);
    else if (thing.kind === 'cone') {
      place(thing.x, thing.lane);
      fill(CONE_BASE, COLOR.coralDeep);
      fill(CONE, COLOR.coral);
      fill(CONE_BAND, COLOR.white);
      ctx.restore();
    } else if (thing.kind === 'nos' || thing.kind === 'kit') drawPickup(thing);
  }

  /* ---------- Gambar: kendaraan ---------- */

  function drawWheel(x, r, turn) {
    ctx.save();
    ctx.translate(x, -r);
    ctx.rotate(turn);
    circle(0, 0, r, COLOR.tyre);
    circle(0, 0, r * 0.6, COLOR.rim);
    ctx.fillStyle = COLOR.steel;
    ctx.fillRect(-r * 0.55, -1.2, r * 1.1, 2.4);
    ctx.fillRect(-1.2, -r * 0.55, 2.4, r * 1.1);
    ctx.restore();
  }

  function drawShadow(half) {
    ctx.fillStyle = COLOR.dark;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.ellipse(0, 1, half, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const airHeight = () => {
    if (!airSpan) return 0;
    const t = clamp(air / airSpan, 0, 1);
    return 4 * t * (1 - t) * (34 + airSpan * 46);
  };

  const IDLE_TRACE = 0.8; // meter per langkah di belakang layar Start

  /** Siapkan jejak dan sikap kendaraan untuk skin. Satuan jejak: piksel gambar kendaraan, titik nol di posisi sekarang. */
  function readPose(y, size, idle) {
    for (let i = 0; i < TRACE; i++) {
      const at = (path.head - i + TRACE) % TRACE;
      const gone = idle ? i * IDLE_TRACE : cam - path.dist[at];
      trace.x[i] = (-Math.max(0, gone) * layout.ppm * scaleAt(y)) / size;
      trace.y[i] = idle ? 0 : (groundY(path.lane[at]) - groundY(y)) / size;
    }
    pose.time = idle ? cam / IDLE_SPEED : clock;
    pose.power = airSpan > 0 ? 0 : idle ? 0.8 : clamp(speed / topSpeed, 0, 1.25);
    pose.boosting = boosting;
    pose.braking = braking;
  }

  /** Digambar sebelum rintangan, supaya saat melompat bayangannya jatuh di aspal. */
  function drawPlayerGround(y, zoom, idle) {
    const size = scaleAt(y) * layout.art * zoom;
    readPose(y, size, idle);
    ctx.save();
    ctx.translate(originX, groundY(y));
    ctx.scale(size, size);
    skin.ground(ctx, skin[vehicleId], trace, pose);
    drawShadow(skin[vehicleId].half * (1 - airHeight() / 260));
    ctx.restore();
  }

  /** Pantulan dan miringnya badan saat pindah jalur. Roda mobil tidak ikut, roda motor ikut. */
  function leanBody() {
    const bounce = reducedMotion ? 0 : Math.sin(hop * Math.PI) * 5;
    const turn = clamp(lane - laneY, -1, 1);
    ctx.translate(0, -bounce);
    ctx.transform(1, turn * 0.05, vehicleId === 'bike' ? -turn * 0.16 : -turn * 0.05, 1 - (hop > 0.4 ? 0.05 : 0), 0, 0);
  }

  function drawPlayer(y, angle, zoom) {
    const art = skin[vehicleId];
    const size = scaleAt(y) * layout.art * zoom;
    const height = airHeight();
    ctx.save();
    ctx.translate(originX, groundY(y));
    ctx.scale(size, size);

    const night = timeShare(cam, 2);
    if (night > 0.3 && ending !== 'wreck' && !height) {
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = COLOR.coin;
      ctx.beginPath();
      quad(art.lamp, -24, art.lamp + 150, -34, art.lamp + 150, 12, art.lamp, -18);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Kebal: berkedip, atau cukup transparan bila gerakan dikurangi.
    if (safe > 0 && ending !== 'wreck' && (reducedMotion || Math.floor(clock * 10) % 2 === 0)) ctx.globalAlpha = 0.4;
    ctx.translate(0, -height);
    let lean = -tilt;
    if (airSpan > 0) lean = 0.2 * (air / airSpan) * 2 - 0.2;
    if (slip > 0 && !reducedMotion) lean += Math.sin(clock * 22) * 0.07;
    if (ending === 'wreck') lean += Math.min(1, endClock * 3) * (vehicleId === 'bike' ? 0.5 : 0.09);
    ctx.rotate(lean);
    skin.draw(ctx, art, vehicleId, angle, trace, pose, leanBody);
    ctx.restore();
  }

  function drawOther(other, x, y) {
    const art = OTHER[other.type];
    place(x, y);
    drawShadow(art.half);
    if (other.type === 'truck') fill(art.extra, EXTRA_COLOR.truck);
    if (other.type === 'truck') {
      fill(art.band, other.colors[1]);
      fill(art.dark, COLOR.dark);
      fill(art.body, other.colors[0]);
    } else {
      fill(art.extra, EXTRA_COLOR[other.type]);
      fill(art.body, other.colors[0]);
      fill(art.band, other.colors[1]);
      fill(art.dark, COLOR.dark);
    }
    fill(art.windows, COLOR.glass);
    ctx.fillStyle = other.speed < other.cruise - 2 ? COLOR.coral : COLOR.coralDeep; // lampu rem
    ctx.fillRect(art.tail, -28, 5, 8);
    const merging = Math.abs(other.lane - other.y) > 0.05;
    if (merging && Math.floor(clock * 6) % 2 === 0) {
      ctx.fillStyle = COLOR.coin;
      ctx.fillRect(art.tail - 2, -38, 7, 7);
      ctx.fillRect(art.half - 6, -26, 7, 7);
    }
    for (const at of art.wheels) drawWheel(at, art.wheelR, (x * 0.75) % (Math.PI * 2));
    ctx.restore();
  }

  /* ---------- Gambar: penanda, partikel, panel ---------- */

  const warnTime = [0, 0, 0];
  const warnKind = ['', '', ''];

  /** Penanda di tepi kanan untuk benda terdekat tiap jalur yang belum masuk layar tapi akan segera sampai. */
  function drawWarnings() {
    for (let i = 0; i < 3; i++) warnTime[i] = WARN_TIME;
    for (const thing of things) {
      if (!thing.on || !thing.def.warn || speed < 12) continue;
      if (screenX(thing.x - thing.def.len / 2, scaleAt(thing.lane)) < layout.w) continue;
      noteWarning(thing.lane, (thing.x - dist) / speed, thing.def.warn);
    }
    for (const other of others) {
      if (!other.on || speed - other.speed < 6) continue;
      if (screenX(other.x - other.def.len / 2, scaleAt(other.y)) < layout.w) continue;
      noteWarning(other.lane, (other.x - dist) / (speed - other.speed), 'hard');
    }
    for (let i = 0; i < 3; i++) {
      if (warnTime[i] >= WARN_TIME) continue;
      const size = (reducedMotion ? 1 : 1 + 0.08 * Math.sin(clock * 16)) * scaleAt(i) * layout.art;
      ctx.save();
      ctx.translate(layout.w - 24, groundY(i) - 14);
      ctx.scale(size, size);
      const hard = warnKind[i] === 'hard';
      fill(WARN, hard ? COLOR.coral : warnKind[i] === 'ramp' ? COLOR.lime : COLOR.coin);
      ctx.fillStyle = COLOR.ink;
      if (warnKind[i] === 'ramp') {
        ctx.beginPath();
        quad(-6, 8, 12, -8, 12, 8, -6, 8);
        ctx.fill();
      } else {
        ctx.fillRect(2, -10, 5, 12);
        ctx.fillRect(2, 5, 5, 5);
      }
      ctx.restore();
    }
  }

  function noteWarning(atLane, seconds, kind) {
    if (seconds >= warnTime[atLane]) return;
    warnTime[atLane] = seconds;
    warnKind[atLane] = kind;
  }

  function drawBits(lag) {
    for (const bit of bits) {
      if (!bit.on) continue;
      const x = bit.x - bit.vx * lag;
      const y = bit.y - bit.vy * lag;
      if (bit.round) {
        ctx.globalAlpha = 0.6 * (bit.life / bit.span);
        circle(x, y, bit.size, bit.color);
        ctx.globalAlpha = 1;
        continue;
      }
      const size = bit.size * (0.4 + 0.6 * (bit.life / bit.span));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(bit.angle);
      ctx.scale(size, size);
      fill(CHIP, bit.color);
      ctx.restore();
    }
  }

  /** Garis angin saat sangat cepat. */
  function drawWind() {
    const force = clamp((speed - topSpeed * 0.92) / (nitroTop - topSpeed * 0.92), 0, 1);
    if (reducedMotion || force <= 0) return;
    ctx.globalAlpha = 0.2 + 0.3 * force;
    ctx.fillStyle = COLOR.white;
    for (let i = 0; i < 9; i++) {
      const span = layout.w + 260;
      const x = (((hash(i + 3) * span - cam * layout.ppm * (1.5 + hash(i) * 0.7)) % span) + span) % span - 200;
      ctx.fillRect(x, layout.road - 60 + hash(i + 40) * 200, (60 + 90 * hash(i + 11)) * force, 2);
    }
    ctx.globalAlpha = 1;
  }

  /* Huruf dibesarkan saat canvas tampil kecil. Nama font disusun ulang hanya bila ukurannya berubah. */
  const font = { width: 0, scale: 1, big: '', small: '', note: '', banner: '', help: '' };
  function fitFonts() {
    if (font.width === canvas.width) return;
    font.width = canvas.width;
    const shown = canvas.width / Math.min(window.devicePixelRatio || 1, 2) / layout.w;
    font.scale = clamp(0.95 / shown, 1, 1.45);
    const px = (size) => Math.round(size * font.scale * 10) / 10 + 'px ';
    font.big = px(27) + DISPLAY;
    font.small = '600 ' + px(12.5) + BODY;
    font.note = '700 ' + px(17) + BODY;
    font.banner = px(25) + DISPLAY;
    font.help = '600 ' + px(16) + BODY;
  }

  // Teks angka hanya dibuat ulang saat nilainya berubah.
  const speedText = { value: -1, text: '' };
  const timeText = { value: -1, text: '' };
  function cached(slot, value) {
    if (slot.value !== value) {
      slot.value = value;
      slot.text = String(value);
    }
    return slot.text;
  }

  function panel(x, y, w, h, style) {
    ctx.fillStyle = style;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
  }

  function bar(x, y, w, h, share, style) {
    ctx.fillStyle = COLOR.panelLine;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = style;
    ctx.fillRect(x, y, w * clamp(share, 0, 1), h);
  }

  /** Kiri: kecepatan dan nitro. Kanan: sisa waktu dan jarak ke checkpoint. */
  function drawPanels() {
    ctx.save();
    ctx.scale(font.scale, font.scale);
    ctx.textBaseline = 'alphabetic';
    const right = layout.w / font.scale;

    panel(10, 10, 132, 60, COLOR.panel);
    ctx.fillStyle = COLOR.white;
    ctx.textAlign = 'right';
    drawText(font.big, cached(speedText, Math.round(speed * KMH)), 86, 40);
    ctx.textAlign = 'left';
    drawText(font.small, 'km/j', 92, 40);
    ctx.save();
    ctx.translate(24, 56);
    ctx.scale(0.8, 0.8);
    fill(BOLT, COLOR.aqua);
    ctx.restore();
    bar(36, 51, 96, 10, nitro / stats.nitroTank, boosting ? COLOR.white : COLOR.aqua);

    const low = running && timeLeft < LOW_TIME;
    const flash = low && (reducedMotion || Math.floor(clock * 4) % 2 === 0);
    panel(right - 116, 10, 106, 60, flash ? COLOR.coralDeep : COLOR.panel);
    ctx.fillStyle = low && !flash ? COLOR.coral : COLOR.white;
    ctx.textAlign = 'right';
    drawText(font.big, cached(timeText, Math.ceil(timeLeft)), right - 50, 40);
    ctx.fillStyle = COLOR.white;
    ctx.textAlign = 'left';
    drawText(font.small, 'dtk', right - 45, 40);
    bar(right - 106, 51, 86, 10, (dist - (nextGate - GATE_GAP)) / GATE_GAP, COLOR.lime);
    ctx.restore();
  }

  /** Font sudah dihitung untuk skala layar, jadi skala panel dibatalkan di sini. */
  function drawText(fontName, text, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 / font.scale, 1 / font.scale);
    ctx.font = fontName;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function outlined(text, x, y, style) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = COLOR.ink;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = style;
    ctx.fillText(text, x, y);
  }

  function drawNotes(lag) {
    for (const note of notes) {
      if (!note.on) continue;
      ctx.globalAlpha = Math.min(1, note.life * 3);
      ctx.font = note.big ? font.banner : font.note;
      ctx.textAlign = note.big ? 'center' : 'left';
      outlined(note.text, note.x, note.y + (reducedMotion || note.big ? 0 : 26 * lag), note.big ? COLOR.lime : COLOR.white);
    }
    ctx.globalAlpha = 1;
    if (shell.state !== 'playing' || ending) return;
    if (gates === 0 && dist < 70) {
      const help = keyboard.matches ? HELP_KEYBOARD : HELP_TOUCH;
      ctx.globalAlpha = clamp((70 - dist) / 20, 0, 1);
      ctx.textAlign = 'center';
      ctx.font = font.banner;
      outlined(help[0], layout.w / 2, layout.road - 112, COLOR.lime);
      ctx.font = font.help;
      outlined(help[1], layout.w / 2, layout.road - 86, COLOR.white);
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- Gambar: satu frame ---------- */

  const IDLE_ZOOM = 1.35;
  const IDLE_SPEED = 16; // pemandangan berjalan pelan di belakang layar Start

  function drawTraffic(row, lag, behind) {
    for (const other of others) {
      if (!other.on) continue;
      const y = other.y + (other.lastY - other.y) * behind;
      if (Math.round(y) !== row) continue;
      const x = other.x - other.speed * lag;
      if (inView(x, 140)) drawOther(other, x, y);
    }
  }

  /** blend: posisi di antara langkah sebelumnya (0) dan langkah terakhir (1). */
  function render(time, blend = 1) {
    const behind = 1 - blend;
    const lag = behind / 60;
    const idle = shell.state === 'ready';
    const idleDist = idle && !reducedMotion ? time * IDLE_SPEED : 0;
    fitFonts();
    cam = idle ? idleDist % (TIME_LENGTH - TIME_FADE) : Math.max(0, dist - speed * lag);
    color = paletteAt(cam);
    originX = layout.anchor + camShift + (lastCamShift - camShift) * behind;
    const y = idle ? 1.5 : laneY + (lastLaneY - laneY) * behind;
    if (idle) originX = layout.idle;

    ctx.save();
    if (shakeZoom > 1) {
      // Sedikit diperbesar supaya tepi gambar tidak terlihat saat layar bergetar.
      ctx.translate(layout.w / 2 + shakeX, layout.h / 2 + shakeY);
      ctx.scale(shakeZoom, shakeZoom);
      ctx.translate(-layout.w / 2, -layout.h / 2);
    }
    drawBackdrop();
    drawRoadside();
    drawRoad();
    const lastGate = nextGate - GATE_GAP;
    const gate = lastGate > 0 && inView(lastGate, 160) ? lastGate : inView(nextGate, 160) && !idle ? nextGate : 0;
    if (gate) {
      drawGateLine(gate);
      drawPost(gate, -0.8);
    }
    for (const thing of things) {
      if (thing.on && !KINDS[thing.kind].solid && thing.kind !== 'nos' && thing.kind !== 'kit' && inView(thing.x, 90)) drawDecal(thing);
    }
    const zoom = idle ? IDLE_ZOOM : 1;
    const row = Math.round(y);
    drawPlayerGround(y, zoom, idle);
    for (let i = 0; i < 3; i++) {
      for (const thing of things) if (thing.on && thing.lane === i && inView(thing.x, 90)) drawThing(thing);
      drawTraffic(i, lag, behind);
      if (row === i) drawPlayer(y, idle ? idleDist * 0.75 : wheel - speed * lag * 0.75, zoom);
    }
    drawBits(lag);
    if (gate) drawGateFront(gate);
    drawWind();
    ctx.restore();
    if (idle) return;
    if (!ending) drawWarnings();
    drawPanels();
    drawNotes(lag);
  }

  /* ---------- Input ---------- */

  shell.onKey((code, info) => {
    if (code in STEER_KEYS) {
      if (!info.repeat) steer(STEER_KEYS[code]);
      return true;
    }
    return DRIVE_KEYS.includes(code);
  });

  shell.touchControls([
    { code: 'ArrowUp', label: 'Jalur atas', icon: 'up' },
    { code: 'ArrowDown', label: 'Jalur bawah', icon: 'down' },
    { code: 'ArrowLeft', label: 'Rem', icon: 'brake' },
    { code: 'ArrowRight', label: 'Gas', icon: 'gas' },
    { code: 'Space', label: 'Nitro', icon: 'nitro' },
  ], 'race');

  let lastSwipe = 0;
  Supis.onSwipe(canvas, (direction) => {
    if (shell.state !== 'playing' || (direction !== 'up' && direction !== 'down')) return;
    const now = performance.now();
    if (now - lastSwipe < SWIPE_GAP) return;
    lastSwipe = now;
    steer(direction === 'up' ? -1 : 1);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /* ---------- AI ----------
     Gas terus, lalu pilih jalur yang paling lama bebas menurut benda di layar dan tanda peringatan di tepi kanan.
     every: jeda berpikir (detik). look: sejauh apa bahaya diperhatikan (detik). blind: peluang lengah tiap berpikir.
     nitro: jarak bebas minimal (detik) sebelum nitro dinyalakan, 0 berarti jarang dipakai. cruise: kecepatan yang masih berani dipakai.
     ramp: sengaja mengincar tanjakan. */
  const BRAIN = {
    easy: { every: 0.45, look: 1.05, blind: 0.3, nitro: 0, cruise: 0.7, ramp: false },
    medium: { every: 0.24, look: 1.5, blind: 0.1, nitro: 1.7, cruise: 0.92, ramp: false },
    hard: { every: 0.1, look: 2, blind: 0.01, nitro: 1.4, cruise: 2, ramp: true },
  };
  const HURT = { cone: 0.35, hole: 0.5, oil: 0.45, barrier: 1, ramp: 0 };
  let brainWait = 0;

  /** Nilai satu jalur: berapa detik sampai bahaya pertamanya, makin parah makin rendah. */
  function laneWorth(atLane, mind) {
    let free = mind.look;
    let gift = 0;
    const jumpAt = things.find((thing) => thing.on && thing.kind === 'ramp' && thing.lane === atLane && thing.x > dist - 4);
    for (const thing of things) {
      if (!thing.on || thing.done || thing.lane !== atLane || thing.x < dist - (thing.def.len + stats.length) / 2) continue;
      const time = (thing.x - dist - (thing.def.len + stats.length) / 2) / Math.max(speed, 12);
      if (time > mind.look) continue;
      if (thing.kind === 'nos' || thing.kind === 'kit' || (thing.kind === 'ramp' && mind.ramp && speed > 30)) gift = thing.x - dist < 75 ? 0.35 : gift; // sudah terlihat di layar
      else if (jumpAt && mind.ramp && speed > 30 && thing.x > jumpAt.x) continue; // dilompati
      else if (thing.kind !== 'ramp') free = Math.min(free, time + (1 - HURT[thing.kind]) * 0.9);
    }
    for (const other of others) {
      if (!other.on || other.done || (Math.abs(other.y - atLane) > 0.7 && other.lane !== atLane) || other.x < dist - 4) continue;
      const room = other.x - dist - (other.def.len + stats.length) / 2;
      if (room < 0) free = Math.min(free, 0);
      else if (speed > other.speed) free = Math.min(free, room / (speed - other.speed));
    }
    return free + gift;
  }

  /** Jalur ini sedang ditempati kendaraan lain tepat di samping. */
  const beside = (atLane) => others.some((other) => other.on && Math.abs(other.y - atLane) < 0.75 && Math.abs(other.x - dist) < (other.def.len + stats.length) / 2 + 2);

  shell.bot((dt, ai) => {
    const mind = BRAIN[ai.level];
    if (!clock) brainWait = 0.3; // ronde baru
    if ((brainWait -= dt) > 0) return;
    brainWait = mind.every;
    if (ai.rand() < mind.blind) return;

    const worth = [0, 1, 2].map((i) => laneWorth(i, mind));
    let best = lane;
    for (let i = 0; i < 3; i++) {
      const step = Math.sign(i - lane);
      if (i === lane || beside(lane + step) || (Math.abs(i - lane) === 2 && worth[1] < 0.5)) continue;
      if (worth[i] - Math.abs(i - lane) * 0.12 > worth[best] - Math.abs(best - lane) * 0.12) best = i;
    }
    if (best !== lane) steer(Math.sign(best - lane));
    const stuck = worth[lane] < 0.45 && Math.abs(laneY - lane) < 0.4 && best === lane;
    ai.hold('ArrowLeft', stuck);
    ai.hold('ArrowRight', !stuck && speed < topSpeed * mind.cruise);
    ai.hold('Space', !stuck && (mind.nitro ? worth[lane] >= mind.nitro : ai.rand() < 0.1));
  });

  shell.loop(update, render);
  shell.ready();
})();
