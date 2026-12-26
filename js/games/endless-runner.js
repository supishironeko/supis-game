/* Endless Runner: kurir kampung mengantar paket lewat pasar sore. Tiga jalur, lompat, meluncur, koin.
   Semua gambar dibuat dengan kode di canvas. Gambar kurirnya ada di js/skins/endless-runner.js.

   Ukuran dunia: x (kiri-kanan) dan h (tinggi) dalam piksel canvas di posisi kurir, z (ke depan) dalam meter.
   Benda sejauh z digambar dengan skala s = DEPTH / (DEPTH + z). */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;
  const flairIn = (min, max) => min + flair() * (max - min);

  const Supis = window.Supis;
  const { sound, reducedMotion } = Supis;

  /* ---------- Pengaturan ---------- */

  const ID = 'endless-runner';
  const W = 480;
  const H = 640;
  const CX = W / 2;

  const HORIZON = 190;
  const EYE = 358; // tinggi kamera, jadi tanah di posisi kurir ada di y = 548
  const DEPTH = 7;
  const LANE = 118;
  const VIEW = 92; // meter yang disiapkan di depan
  const CAMERA_FOLLOW = 0.3;

  const SPEED_START = 9; // meter per detik
  const SPEED_MAX = 21;
  const SPEED_GAIN = 0.085; // per detik
  const CALM_TIME = 12; // detik pertama tanpa tambahan kecepatan
  const COIN_VALUE = 5;
  const MILESTONE = 500;

  // Gerakan
  const LANE_TIME = 0.17;
  const QUEUE_FROM = 0.5; // bagian perpindahan yang sudah lewat sebelum geseran berikutnya boleh mulai
  const JUMP_HEIGHT = 107;
  const JUMP_TIME = 0.66;
  const GRAVITY = (8 * JUMP_HEIGHT) / (JUMP_TIME * JUMP_TIME);
  const JUMP_SPEED = (4 * JUMP_HEIGHT) / JUMP_TIME;
  const DIVE_SPEED = 1050;
  const SLIDE_TIME = 0.62;
  const BUFFER = 0.18; // lompat yang ditekan sesaat sebelum mendarat tetap jalan

  // Kotak tabrakan, sengaja lebih kecil dari gambarnya
  const HIT_X = 0.42; // bagian jalur
  const HIT_Z = 0.22;
  const STEP_OVER = 24; // cukup setinggi ini untuk melewati rintangan rendah
  const LINE_BOTTOM = 84;
  const BODY_TALL = 118;
  const BODY_LOW = 62;

  // Jarak antar rintangan, dalam detik lari
  const GAP_SLOW = 1.6;
  const GAP_FAST = 0.86;
  const REACT = 0.22;
  const RECOVER = { L: 0.36, H: 0.16 };
  const PREPARE = { L: 0.12, H: 0.08 };

  const MAGNET_TIME = 8;
  const MAGNET_REACH = 15;
  const SAFE_TIME = 1.3;
  const POWER_EVERY = [22, 32]; // detik
  const END_TIME = 1.25;
  const STREAK_TIME = 0.7;

  /* Satu huruf per jalur: '.' kosong, L lompat, H meluncur di bawahnya, T harus dihindari.
     Pola boleh dibalik kiri-kanan. Sambungannya diperiksa oleh neededGap. */
  const PATTERNS = [
    [['.T.'], ['T..'], ['T.T'], ['TT.'], ['LLL'], ['HHH'], ['L.T'], ['.L.'], ['H.H'], ['T.H'], ['T..', '..T'], ['LL.']],
    [['TT.', '.TT'], ['T.T', 'LLL'], ['THT'], ['TLT'], ['HHH', 'LLL'], ['LTL'], ['HTH'], ['T.T', '.T.'], ['TTL'], ['HTT'], ['LHL'], ['LLL', '.TT']],
    [['TT.', '.TT', 'TT.'], ['TLT', 'THT'], ['LLL', 'HHH', 'LLL'], ['LTH', 'HTL'], ['T.T', '.T.', 'T.T'], ['TTL', 'LTT'], ['THT', 'LLL'], ['HTT', 'TTH'], ['HHH', 'TLT', 'HHH']],
  ];
  const TIER_FROM = [0, 40, 85]; // detik

  // Awal ronde: tiap gerakan dikenalkan satu kali. wait dalam detik.
  const OPENING = [
    { row: '.T.', wait: 3.6, hint: 'lane' },
    { row: 'LLL', wait: 2.9, hint: 'jump' },
    { row: 'HHH', wait: 2.9, hint: 'slide' },
    { row: 'T..', wait: 2.3 },
    { row: '.LT', wait: 2 },
    { row: 'H.T', wait: 1.9 },
  ];
  const HINT_LEAD = 2.6; // detik sebelum rintangannya sampai

  const HINTS = {
    lane: ['Usap ke kiri atau kanan untuk pindah jalur', 'Panah kiri atau kanan untuk pindah jalur'],
    jump: ['Usap ke atas untuk lompat', 'Panah atas atau Spasi untuk lompat'],
    slide: ['Usap ke bawah untuk meluncur', 'Panah bawah untuk meluncur'],
  };

  // depth: panjang benda (meter). wide: satu benda membentang di semua jalur yang bersebelahan.
  const KINDS = {
    peti: { type: 'L', depth: 0.8, name: 'peti sayur' },
    genangan: { type: 'L', depth: 1.5, name: 'genangan air' },
    bambu: { type: 'L', depth: 0.3, name: 'pagar bambu', wide: true },
    jemuran: { type: 'H', depth: 0.3, name: 'jemuran', wide: true },
    spanduk: { type: 'H', depth: 0.3, name: 'spanduk', wide: true },
    gerobak: { type: 'T', depth: 1.5, name: 'gerobak' },
    becak: { type: 'T', depth: 2, name: 'becak' },
    papan: { type: 'T', depth: 0.6, name: 'papan jalan' },
  };
  const BY_TYPE = { L: ['peti', 'genangan', 'bambu'], H: ['jemuran', 'spanduk'], T: ['gerobak', 'gerobak', 'becak', 'papan'] };
  const POWER_NOTE = { magnet: 'Magnet: koin datang sendiri', helm: 'Helm: tahan satu tabrakan' };

  const MOVES = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', Space: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  const SWIPE = 18; // piksel layar
  const SWIPE_REST = 90; // jari diam selama ini (ms) berarti usapan baru
  const SWIPE_STILL = 5; // lompatan lebih jauh dari ini setelah hening berarti perangkatnya tersendat, bukan jari yang diam

  sound.define({
    'run:lane': [['noise', 1500, 2600, 0.07, 0.2, 0]],
    'run:jump': [['noise', 700, 1700, 0.12, 0.26, 0], ['triangle', 300, 620, 0.13, 0.22, 0]],
    'run:slide': [['noise', 2600, 700, 0.3, 0.34, 0]],
    'run:land': [['noise', 420, 160, 0.07, 0.36, 0], ['triangle', 130, 80, 0.07, 0.24, 0]],
    'run:bump': [['triangle', 210, 120, 0.1, 0.34, 0], ['noise', 700, 260, 0.08, 0.32, 0]],
    'run:crash': [['noise', 1500, 140, 0.34, 0.6, 0], ['triangle', 190, 55, 0.3, 0.4, 0], ['noise', 2600, 1200, 0.08, 0.26, 0.24], ['noise', 2200, 900, 0.08, 0.2, 0.38]],
    'run:slip': [['triangle', 760, 190, 0.3, 0.28, 0], ['noise', 900, 2600, 0.28, 0.4, 0.2]],
    'run:coin': [['square', 784, 784, 0.045, 0.09, 0], ['square', 1175, 1175, 0.11, 0.09, 0.045]],
    'run:magnet': [['square', 330, 660, 0.12, 0.11, 0], ['square', 495, 990, 0.18, 0.11, 0.11]],
    'run:helm': [['triangle', 523, 523, 0.08, 0.3, 0], ['triangle', 784, 784, 0.08, 0.3, 0.08], ['triangle', 1047, 1047, 0.18, 0.3, 0.16]],
    'run:helmBreak': [['noise', 3800, 900, 0.18, 0.44, 0], ['triangle', 880, 260, 0.22, 0.32, 0]],
    'run:far': [['square', 659, 659, 0.07, 0.1, 0], ['square', 988, 988, 0.16, 0.1, 0.08]],
  });

  /* ---------- Warna ---------- */

  const css = getComputedStyle(document.body);
  const token = (name) => css.getPropertyValue(name).trim();
  const TEAL = token('--game');
  const TEAL_DEEP = token('--game-deep');
  const CORAL = token('--coral');
  const COIN = token('--coin');
  const COIN_DEEP = token('--coin-deep');
  const BLUE = '#3f7fb5';
  const DARK = '#17323a';
  const CREAM = '#fbeccb';

  const C = {
    sky: ['#14505b', '#2b7774', '#7fb39a', '#f3c57c', '#fbdc9b'],
    sun: '#fff0c2',
    hills: '#3c7d74',
    town: '#245c60',
    ground: '#5f7d58',
    walk: '#d8b98a',
    walkLine: '#c4a273',
    road: '#5a6a70',
    roadBand: '#536369',
    dash: '#a9b5b2',
    curb: CREAM,
    curbDark: '#2f6d6b',
    shade: 'rgba(13, 34, 41, 0.3)',
    wood: '#c98b4a',
    woodSide: '#8f5c2c',
    woodTop: '#e3ad6b',
    bamboo: '#dfc06a',
    bambooDark: '#a9853a',
    water: '#a5e6e2',
    waterEdge: '#3f7a86',
    glass: '#ffe49a',
    window: '#ffd98a',
    door: '#6d4327',
    leaf: '#2f8a55',
    leafDark: '#1f6a43',
    bulb: '#ffe08a',
  };
  const WALLS = ['#f0d8ac', '#a9d0bf', '#e9ab86', '#d9dcb8', '#8fc0c4'];
  const WALL_ENDS = ['#cdb388', '#86b09f', '#c68a67', '#b5b995', '#6f9fa4'];
  const ROOFS = ['#b0523a', '#93432f', '#c4683f'];
  const AWNINGS = [CORAL, TEAL, COIN, BLUE];
  const CLOTHES = [CORAL, '#fff7e6', TEAL, COIN, BLUE, '#e7859c'];
  const CARTS = [
    { front: '#e2553f', side: '#a93526', name: 'SATE' },
    { front: TEAL, side: TEAL_DEEP, name: 'BAKSO' },
    { front: BLUE, side: '#275680', name: 'ES TEH' },
  ];
  const HOODS = [TEAL, CORAL, BLUE];

  const DISPLAY = '"Bungee", "Arial Black", sans-serif';
  const BODY = '"Lexend", system-ui, sans-serif';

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

  const obstaclePool = makePool(48, () => ({ kind: '', def: null, lane: 0, span: 1, x: 0, width: 0, z: 0, look: 0, hit: 0 }));
  const pickupPool = makePool(110, () => ({ kind: '', x: 0, h: 0, z: 0, lastX: 0, lastH: 0, lastZ: 0, pulled: false }));
  const chips = makePool(reducedMotion ? 14 : 70, () => ({ x: 0, y: 0, vx: 0, vy: 0, fall: 0, size: 1, life: 0, span: 1, color: '' }));
  const obstacles = []; // urut dari yang terdekat
  const pickups = [];

  /* ---------- Keadaan permainan ---------- */

  const runner = {
    lane: 0, x: 0, lastX: 0, fromX: 0, fromLane: 0, move: 1, queued: 0,
    h: 0, lastH: 0, vh: 0, diving: false, slide: 0, buffer: 0,
    stride: 0, lean: 0, squash: 0,
  };
  const course = { z: 0, row: '...', lane: 1, step: 0, breather: false, powerAt: 0, power: '' };
  const waitingRows = [];
  const hint = { key: '', from: 0, to: 0 };
  const hintSpots = { lane: 0, jump: 0, slide: 0 };
  let clock, dist, speed, coins, streak, streakTime;
  let magnet, helm, safe;
  let ending; // null, atau { left, kind, name, z }
  const crash = { left: 0, obstacle: null, side: 1, slip: false };
  let note, noteTime, nextMilestone, dustTime, shake;
  let camX = 0;
  let camZ = 0;
  let byTouch = window.matchMedia('(pointer: coarse)').matches;

  // Bahan gambar untuk skin, dipakai ulang tiap frame. Keterangannya ada di js/skins/endless-runner.js.
  const TRAIL_STEPS = 60;
  const past = { x: new Float32Array(TRAIL_STEPS), h: new Float32Array(TRAIL_STEPS) };
  const pose = {
    mode: 'run', phase: 0, lean: 0, squash: 0, h: 0, time: 0, tick: 0, helm: false,
    backX: new Float32Array(TRAIL_STEPS), backH: new Float32Array(TRAIL_STEPS), jumpAge: 9, landAge: 9, laneAge: 9,
    fall: { t: 0, side: 1, slip: false, clock: 0 },
  };
  let skin;

  const wearSkin = () => (skin = Supis.skins.data(ID));

  const between = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const speedAt = (time) => Math.min(SPEED_MAX, SPEED_START + Math.max(0, time - CALM_TIME) * SPEED_GAIN);
  const total = () => Math.floor(dist) + coins * COIN_VALUE;

  const shell = Supis.mount({
    id: ID,
    pausable: true,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'best', label: 'Rekor', value: Supis.scores.text(ID) },
      { id: 'coins', label: 'Koin', value: 0 },
      { id: 'distance', label: 'Jarak', value: '0 m' },
    ],
    intro: {
      title: 'Endless Runner',
      text: 'Bantu Raka si kurir kampung menembus pasar sore. Pindah jalur, lompati yang rendah, meluncur di bawah yang tinggi, dan kumpulkan koin.',
    },
    onStart: reset,
    onReady: showIdle,
  });
  const view = Supis.canvas(shell.stage, W, H, 'Jalan kampung tiga jalur, dilihat dari belakang kurir yang berlari');
  const { canvas, ctx } = view;

  function reset() {
    wearSkin();
    // Restart ditekan saat animasi jatuh: rondenya sudah selesai, jadi rekornya tetap dihitung.
    if (ending) Supis.scores.submit(ID, total());
    for (const pool of [obstaclePool, pickupPool, chips]) for (const item of pool) item.on = false;
    obstacles.length = 0;
    pickups.length = 0;
    waitingRows.length = 0;
    Object.assign(runner, { lane: 0, x: 0, lastX: 0, fromX: 0, fromLane: 0, move: 1, queued: 0, h: 0, lastH: 0, vh: 0, diving: false, slide: 0, buffer: 0, stride: 0, lean: 0, squash: 0 });
    Object.assign(course, { z: 0, row: '...', lane: 1, step: 0, breather: false, powerAt: between(17, 20), power: Math.random() < 0.5 ? 'magnet' : 'helm' });
    Object.assign(hintSpots, { lane: 0, jump: 0, slide: 0 });
    Object.assign(crash, { left: 0, obstacle: null, side: 1, slip: false });
    restRunner();
    clock = 0;
    dist = 0;
    speed = SPEED_START;
    coins = 0;
    streak = 0;
    streakTime = 0;
    magnet = 0;
    helm = false;
    safe = 0;
    ending = null;
    note = '';
    noteTime = 0;
    nextMilestone = MILESTONE;
    dustTime = 0;
    shake = 0;
    extendCourse();
    shell.setHud('best', Supis.scores.text(ID));
    showHud();
  }

  /** Pemandangan di balik layar Start. */
  function showIdle() {
    reset();
    for (const item of obstacles.concat(pickups)) item.on = false;
    obstacles.length = 0;
    pickups.length = 0;
    addObstacle('gerobak', 0, 1, 9);
    addObstacle('spanduk', 1, 2, 21);
    addObstacle('peti', 2, 1, 33);
    for (let i = 0; i < 5; i++) addPickup('coin', 1, 34, 3 + i * 1.7);
  }

  let shownScore = -1;
  let shownDistance = -1;
  function showHud() {
    const metres = Math.floor(dist);
    if (total() !== shownScore) {
      shownScore = total();
      shell.setHud('score', shownScore);
      shell.setHud('coins', coins);
    }
    if (metres !== shownDistance) {
      shownDistance = metres;
      shell.setHud('distance', Supis.formatNumber(metres) + ' m');
    }
  }

  function say(text) {
    note = text;
    noteTime = 1.7;
  }

  /* ---------- Menyusun jalan ---------- */

  /** Detik yang dibutuhkan dari jalur a di baris pertama ke jalur b di baris berikutnya. */
  function needed(first, a, next, b) {
    return REACT + Math.abs(a - b) * LANE_TIME + (RECOVER[first[a]] || 0) + (PREPARE[next[b]] || 0);
  }

  /** Jarak waktu supaya pemain yang lolos di jalur mana pun selalu punya jalan di baris berikutnya. */
  function neededGap(first, next) {
    let gap = 0;
    for (let a = 0; a < 3; a++) {
      if (first[a] === 'T') continue;
      let best = Infinity;
      for (let b = 0; b < 3; b++) if (next[b] !== 'T') best = Math.min(best, needed(first, a, next, b));
      gap = Math.max(gap, best);
    }
    return gap;
  }

  function currentTier(time) {
    let tier = 0;
    while (tier < TIER_FROM.length - 1 && time >= TIER_FROM[tier + 1]) tier++;
    return tier;
  }

  function nextRow(time) {
    if (course.step < OPENING.length) return OPENING[course.step++];
    if (!waitingRows.length) {
      const tier = currentTier(time);
      const pattern = pick(PATTERNS[Math.random() < 0.55 ? tier : Math.floor(Math.random() * (tier + 1))]);
      const mirrored = Math.random() < 0.5;
      for (const row of pattern) waitingRows.push(mirrored ? row[2] + row[1] + row[0] : row);
      course.breather = true;
    }
    const row = waitingRows.shift();
    const factor = course.breather ? between(1.1, 1.4) : 1;
    course.breather = false;
    const calm = (SPEED_MAX - speedAt(time)) / (SPEED_MAX - SPEED_START);
    return { row, wait: (GAP_FAST + (GAP_SLOW - GAP_FAST) * calm) * factor };
  }

  function extendCourse() {
    while (course.z < dist + VIEW) addRow();
  }

  function addRow() {
    const time = clock + (course.z - dist) / speed; // kira-kira kapan pemain sampai di sini
    const pace = speedAt(time);
    const { row, wait, hint: hintKey } = nextRow(time);
    const gap = Math.max(wait, neededGap(course.row, row));
    const start = course.z;
    const z = start + gap * pace;
    let depth = 0;

    for (let i = 0; i < 3; i++) {
      const type = row[i];
      if (type === '.') continue;
      let kind = pick(BY_TYPE[type]);
      let span = 1;
      if (KINDS[kind].wide) while (row[i + span] === type) span++;
      if (row === 'LLL' && kind !== 'bambu' && hintKey) {
        kind = 'bambu';
        span = 3;
      }
      addObstacle(kind, i, span, z);
      depth = Math.max(depth, KINDS[kind].depth);
      i += span - 1;
    }

    const lane = choosePath(row, gap);
    layCoins(row, lane, start, z, z + depth, pace);
    if (time > course.powerAt) placePower(row, lane, start, z, time);
    if (hintKey) hintSpots[hintKey] = z;
    course.row = row;
    course.lane = lane;
    course.z = z + depth;
  }

  /** Jalur yang disarankan lewat koin: selalu bisa dicapai dari jalur saran sebelumnya. */
  function choosePath(row, gap) {
    let best = -1;
    let bestScore = -1;
    for (let lane = 0; lane < 3; lane++) {
      if (row[lane] === 'T' || needed(course.row, course.lane, row, lane) > gap) continue;
      const score = Math.random() + (row[lane] === '.' ? 0.15 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = lane;
      }
    }
    return best < 0 ? course.lane : best;
  }

  function layCoins(row, lane, start, z, end, pace) {
    if (Math.random() > 0.68) return;
    const step = Math.max(1.5, pace * 0.105);
    const type = row[lane];
    if (type === 'L') {
      // Lengkungan mengikuti lompatan yang pas
      const middle = (z + end) / 2;
      for (let i = -2; i <= 2; i++) {
        const t = i * 0.115;
        addPickup('coin', lane, 40 + JUMP_HEIGHT - (GRAVITY * t * t) / 2, middle + t * pace);
      }
      return;
    }
    const low = type === 'H';
    const last = low ? end + 1 : z + 0.5;
    const room = last - start - pace * 0.5; // beri waktu pindah jalur dulu
    const count = Math.min(7, Math.floor(room / step) + 1);
    for (let i = count - 1; i >= 0; i--) addPickup('coin', lane, 34, last - i * step);
  }

  function placePower(row, lane, start, z, time) {
    const at = start + (z - start) * 0.55;
    for (const item of pickups) if (Math.abs(item.z - at) < 1.2 && item.x === (lane - 1) * LANE) item.kind = 'gone';
    if (!addPickup(course.power, lane, 52, at)) return;
    course.power = course.power === 'magnet' ? 'helm' : 'magnet';
    course.powerAt = time + between(POWER_EVERY[0], POWER_EVERY[1]);
  }

  function addObstacle(kind, lane, span, z) {
    const item = take(obstaclePool);
    if (!item) return;
    item.kind = kind;
    item.def = KINDS[kind];
    item.lane = lane - 1;
    item.span = span;
    item.x = (lane - 1 + (span - 1) / 2) * LANE;
    item.width = span * LANE;
    item.z = z;
    item.look = Math.floor(flair() * 12);
    item.hit = 0;
    obstacles.push(item);
  }

  function addPickup(kind, lane, h, z) {
    const item = take(pickupPool);
    if (!item) return null;
    item.kind = kind;
    item.x = (lane - 1) * LANE;
    item.h = h;
    item.z = z;
    item.lastX = item.x;
    item.lastH = h;
    item.lastZ = z;
    item.pulled = false;
    let at = pickups.push(item) - 1;
    for (; at > 0 && pickups[at - 1].z > z; at--) pickups[at] = pickups[at - 1]; // tetap urut
    pickups[at] = item;
    return item;
  }

  /* ---------- Gerakan kurir ---------- */

  const grounded = () => runner.h <= 0 && runner.vh <= 0;

  function startMove(lane) {
    runner.fromX = runner.x;
    runner.fromLane = runner.lane;
    runner.lane = lane;
    runner.move = 0;
    runner.queued = 0;
    pose.laneAge = 0;
    sound.play('run:lane', lane > runner.fromLane ? 1.12 : 0.92);
  }

  function steer(dir) {
    const lane = runner.lane + dir;
    if (runner.move < 1) {
      const heading = Math.sign(runner.lane - runner.fromLane);
      // Berubah pikiran: langsung balik. Arah sama: satu geseran lagi menunggu giliran.
      if (dir === heading && runner.move < QUEUE_FROM) {
        if (Math.abs(lane) <= 1) runner.queued = dir;
        return;
      }
    }
    if (Math.abs(lane) <= 1) startMove(lane);
    else runner.lean = dir * 0.5; // sudah di pinggir
  }

  function jump() {
    if (!grounded()) {
      runner.buffer = BUFFER;
      return;
    }
    runner.slide = 0;
    runner.buffer = 0;
    runner.diving = false;
    runner.vh = JUMP_SPEED;
    runner.squash = -0.5;
    pose.jumpAge = 0;
    puff(4);
    sound.play('run:jump', skin.jumpPitch || 1);
    if (skin.jumpSound) sound.play(skin.jumpSound);
  }

  function slide() {
    runner.buffer = 0;
    if (!grounded()) {
      runner.diving = true;
      runner.vh = Math.min(runner.vh, -DIVE_SPEED);
      return;
    }
    runner.slide = SLIDE_TIME;
    runner.diving = false;
    puff(5);
    sound.play('run:slide');
  }

  function act(move) {
    if (ending) return;
    if (move === 'left') steer(-1);
    else if (move === 'right') steer(1);
    else if (move === 'up') jump();
    else slide();
  }

  function moveRunner(dt) {
    runner.lastX = runner.x;
    runner.lastH = runner.h;
    runner.stride += dt * (7 + speed * 0.45);
    runner.squash *= 1 - 9 * dt;

    if (runner.move < 1) {
      runner.move = Math.min(1, runner.move + dt / LANE_TIME);
      const rest = 1 - runner.move;
      runner.x = runner.fromX + (runner.lane * LANE - runner.fromX) * (1 - rest * rest);
      if (runner.queued && runner.move >= QUEUE_FROM) startMove(runner.lane + runner.queued);
    }
    const lean = clamp((runner.x - runner.lastX) / (LANE * 0.12), -1, 1);
    runner.lean += (lean - runner.lean) * 0.3;

    runner.buffer = Math.max(0, runner.buffer - dt);
    if (!grounded()) {
      runner.vh -= GRAVITY * dt;
      runner.h += runner.vh * dt;
      if (runner.h <= 0) land();
    } else if (runner.slide > 0) {
      runner.slide = Math.max(0, runner.slide - dt);
    }
  }

  function land() {
    runner.h = 0;
    runner.vh = 0;
    runner.squash = 1;
    pose.landAge = 0;
    if (runner.diving) {
      slide();
    } else {
      puff(6);
      sound.play('run:land');
      if (runner.buffer > 0) jump();
    }
  }

  /* ---------- Tabrakan dan koin ---------- */

  const isLow = () => runner.slide > 0 || runner.diving;

  function touches(item) {
    const z = item.z - dist;
    if (z > HIT_Z || z + item.def.depth < -HIT_Z) return false;
    if (Math.abs(runner.x - item.x) > item.width / 2 - LANE / 2 + LANE * HIT_X) return false;
    if (item.def.type === 'L') return runner.h < STEP_OVER;
    if (item.def.type === 'H') return runner.h + (isLow() ? BODY_LOW : BODY_TALL) > LINE_BOTTOM + 8;
    return true;
  }

  function checkObstacles() {
    for (const item of obstacles) {
      if (item.z - dist > 1) break;
      if (item.hit || !touches(item)) continue;
      if (item.def.type === 'T' && runner.move < 1 && item.z - dist < -0.35 && runner.fromLane !== item.lane) {
        if (runner.lane === item.lane) bounce();
        continue;
      }
      if (safe > 0) continue;
      if (helm) loseHelm(item);
      else fall(item);
      return;
    }
  }

  /** Menyenggol sisi benda yang sedang dilewati: terpental ke jalur semula. */
  function bounce() {
    const back = runner.fromLane;
    startMove(back);
    runner.fromLane = back;
    sound.play('run:bump');
    sound.buzz(15);
  }

  function loseHelm(item) {
    helm = false;
    safe = SAFE_TIME;
    item.hit = 1;
    shake = 0.25;
    burst(runnerX(), 440, CREAM, 8);
    burst(runnerX(), 440, C.wood, 10);
    say('Helm lepas, lanjut lari!');
    sound.play('run:helmBreak');
    sound.buzz(40);
  }

  function fall(item) {
    ending = { left: END_TIME, kind: item.kind, name: item.def.name, z: item.z };
    crash.obstacle = item;
    crash.slip = item.kind === 'genangan';
    crash.side = runner.x > 0 || (runner.x === 0 && flair() < 0.5) ? -1 : 1;
    runner.slide = 0;
    runner.queued = 0;
    noteTime = 0;
    shake = 0.35;
    if (crash.slip) burst(runnerX(), 540, C.water, 16);
    else burst(runnerX(), 450, COIN, 14);
    sound.play(crash.slip ? 'run:slip' : 'run:crash');
    sound.buzz(110);
  }

  function updatePickups(dt) {
    const chest = runner.h + (isLow() ? 32 : 55);
    for (const item of pickups) {
      item.lastX = item.x;
      item.lastH = item.h;
      item.lastZ = item.z;
      const z = item.z - dist;
      if (z > MAGNET_REACH) break;
      if (magnet > 0 && item.kind === 'coin' && z > -1) item.pulled = true;
      if (item.pulled) {
        const pull = Math.min(1, dt * 9);
        item.x += (runner.x - item.x) * pull;
        item.h += (chest - item.h) * pull;
        item.z -= Math.max(0, z) * pull;
      }
      if (Math.abs(item.z - dist) < 0.75 && Math.abs(item.x - runner.x) < LANE * 0.55 && Math.abs(item.h - chest) < 74) collect(item);
    }
  }

  function collect(item) {
    const { kind } = item;
    if (kind === 'gone') return;
    item.kind = 'gone';
    if (kind === 'coin') {
      streak = streakTime > 0 ? Math.min(12, streak + 1) : 0;
      streakTime = STREAK_TIME;
      coins++;
      sound.play('run:coin', Math.pow(2, streak / 12));
      if (!reducedMotion) burst(runnerX(), groundY(0) - item.h, COIN, 2);
      return;
    }
    if (kind === 'magnet') magnet = MAGNET_TIME;
    else helm = true;
    say(POWER_NOTE[kind]);
    burst(runnerX(), 450, kind === 'magnet' ? CORAL : COIN, 8);
    sound.play('run:' + kind);
  }

  /** Lepaskan benda yang sudah lewat di belakang kamera. */
  function dropPassed(list) {
    let gone = 0;
    while (gone < list.length && list[gone].z - dist < -5) list[gone++].on = false;
    if (!gone) return;
    list.copyWithin(0, gone);
    list.length -= gone;
  }

  /* ---------- Satu langkah permainan ---------- */

  function update(dt) {
    clock += dt;
    updateEffects(dt);
    if (ending) {
      updateFall(dt);
      trackRunner(dt);
      return;
    }
    speed = speedAt(clock);
    dist += speed * dt;
    safe = Math.max(0, safe - dt);
    magnet = Math.max(0, magnet - dt);
    streakTime = Math.max(0, streakTime - dt);
    moveRunner(dt);
    trackRunner(dt);
    updatePickups(dt);
    checkObstacles();
    dropPassed(obstacles);
    dropPassed(pickups);
    extendCourse();
    updateHint();
    footDust(dt);
    if (dist >= nextMilestone) {
      say(Supis.formatNumber(nextMilestone) + ' m, mantap!');
      nextMilestone += MILESTONE;
      sound.play('run:far');
    }
    showHud();
  }

  function updateFall(dt) {
    runner.lastX = runner.x;
    runner.lastH = runner.h;
    ending.left -= dt;
    crash.left = ending.left;
    runner.h = Math.max(0, runner.h - 260 * dt);
    if (ending.left > 0) return;
    endRound();
  }

  function endRound() {
    const metres = Math.floor(dist);
    const how = ending.kind === 'genangan' ? 'Terpeleset di genangan air' : 'Menabrak ' + ending.name;
    const score = total();
    ending = null;
    shell.finish({
      result: 'over',
      title: 'Game Over',
      message: how + ' di ' + Supis.formatNumber(metres) + ' m. Koin terkumpul: ' + Supis.formatNumber(coins) + '.',
      score,
    });
    shell.setHud('best', Supis.scores.text(ID));
  }

  function updateHint() {
    hint.key = '';
    for (const key in hintSpots) {
      const at = hintSpots[key];
      if (at && dist < at + 0.5 && dist > at - speed * HINT_LEAD) hint.key = key;
    }
  }

  /* ---------- Efek ---------- */

  function chip(x, y, vx, vy, fall, size, span, color) {
    const item = take(chips);
    if (!item) return;
    item.x = x;
    item.y = y;
    item.vx = vx;
    item.vy = vy;
    item.fall = fall;
    item.size = size;
    item.span = span;
    item.life = span;
    item.color = color;
  }

  function burst(x, y, color, count) {
    if (reducedMotion) count = Math.min(count, 3);
    for (let i = 0; i < count; i++) {
      const angle = flair() * Math.PI * 2;
      const power = flairIn(60, 240);
      chip(x, y, Math.cos(angle) * power, Math.sin(angle) * power - 80, 620, flairIn(4, 8), flairIn(0.35, 0.7), color);
    }
  }

  /** Debu di kaki: menyebar ke samping dan ke arah kamera. */
  function puff(count) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      chip(runnerX() + side * flairIn(4, 16), groundY(0) - 3, side * flairIn(20, 90), flairIn(10, 60), -60, flairIn(6, 11), flairIn(0.25, 0.45), C.walk);
    }
  }

  function footDust(dt) {
    dustTime -= dt;
    if (dustTime > 0 || !grounded()) return;
    dustTime = runner.slide > 0 ? 0.035 : 0.17;
    puff(runner.slide > 0 ? 2 : 1);
  }

  function updateEffects(dt) {
    for (const item of chips) {
      if (!item.on) continue;
      item.life -= dt;
      if (item.life <= 0) item.on = false;
      item.vy += item.fall * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
    }
    noteTime = Math.max(0, noteTime - dt);
    shake = Math.max(0, shake - dt);
  }

  /* ---------- Proyeksi dan bentuk dasar ---------- */

  const scaleAt = (z) => DEPTH / (DEPTH + z);
  const screenX = (x, s) => CX + (x - camX) * s;
  const screenY = (h, s) => HORIZON + (EYE - h) * s;
  const groundY = (h) => HORIZON + EYE - h;
  const runnerX = () => CX + runner.x * (1 - CAMERA_FOLLOW);

  function quad(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.fill();
  }

  /** Tambahkan satu bidang tanah ke path yang sedang dibuat, dari skala jauh a ke skala dekat b.
      Banyak bidang sewarna digambar sekali isi, jauh lebih ringan daripada satu per satu. */
  function traceFloor(x1, x2, a, b) {
    const far = screenY(0, a);
    const near = screenY(0, b);
    ctx.moveTo(screenX(x1, a), far);
    ctx.lineTo(screenX(x2, a), far);
    ctx.lineTo(screenX(x2, b), near);
    ctx.lineTo(screenX(x1, b), near);
  }

  function floor(x1, x2, a, b, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    traceFloor(x1, x2, a, b);
    ctx.fill();
  }

  /** Bidang tegak di sisi jalan. x1 dan h1..h2 di sepanjang jalan, dari skala jauh a ke dekat b. */
  function wall(x, h1, h2, a, b, color) {
    quad(screenX(x, a), screenY(h2, a), screenX(x, b), screenY(h2, b), screenX(x, b), screenY(h1, b), screenX(x, a), screenY(h1, a), color);
  }

  /** Bidang miring di sepanjang jalan, misalnya atap: tepi (x1, h1) sampai tepi (x2, h2). */
  function slope(x1, h1, x2, h2, a, b, color) {
    quad(screenX(x1, a), screenY(h1, a), screenX(x2, a), screenY(h2, a), screenX(x2, b), screenY(h2, b), screenX(x1, b), screenY(h1, b), color);
  }

  /** Bidang yang menghadap kamera. */
  function face(x1, x2, h1, h2, s, color) {
    ctx.fillStyle = color;
    const left = screenX(x1, s);
    const top = screenY(h2, s);
    ctx.fillRect(left, top, screenX(x2, s) - left, screenY(h1, s) - top);
  }

  /** Balok: sisi yang terlihat, atas, lalu depan. */
  function box(x, width, z, depth, h1, h2, front, side, top) {
    const b = scaleAt(z);
    const a = scaleAt(z + depth);
    const left = x - width / 2;
    const right = x + width / 2;
    if (left > camX) wall(left, h1, h2, a, b, side);
    else if (right < camX) wall(right, h1, h2, a, b, side);
    slope(left, h2, right, h2, a, b, top);
    face(left, right, h1, h2, b, front);
  }

  /** Pindah ke koordinat lokal: (0, 0) di tanah pada titik itu, y negatif ke atas. */
  function enter(x, z) {
    const s = scaleAt(z);
    ctx.save();
    ctx.translate(screenX(x, s), screenY(0, s));
    ctx.scale(s, s);
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function round(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.fill();
  }

  function disc(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function oval(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function line(x1, y1, x2, y2, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function joint(x1, y1, x2, y2, x3, y3, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  }

  function shape(points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.fill();
  }

  /** Angka acak yang selalu sama untuk nomor yang sama, jadi rumah tidak perlu disimpan. */
  function fixed(n, salt) {
    let v = Math.imul(n + 7919 * salt + 101, 0x2c1b3c6d);
    v = Math.imul(v ^ (v >>> 15), 0x297a2d39);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  }

  /* ---------- Latar ---------- */

  const SKY_FROM = [-20, 70, 116, 146, 170, HORIZON];
  const HILLS = [0, 190, 0, 172, 60, 156, 118, 170, 170, 160, 215, 174, 262, 166, 330, 150, 398, 168, 440, 160, 480, 172, 480, 190];
  const TOWN = [0, 190, 0, 176, 26, 168, 52, 176, 52, 180, 74, 180, 92, 171, 112, 180, 150, 180, 150, 174, 164, 168, 178, 174, 178, 182, 300, 182, 300, 175, 318, 167, 336, 175, 336, 180, 372, 180, 392, 170, 414, 180, 446, 180, 446, 174, 464, 166, 480, 174, 480, 190];
  const PALM = [0, 0, -22, -6, -30, 4, -16, 0, -20, 12, -4, 3, 6, 12, 8, 2, 24, 4, 16, -5, 2, -8, -8, -14];

  /** Layangan sore, talinya turun ke arah kampung. */
  function drawKite(x, y, size, color, time) {
    const sway = reducedMotion ? 0 : Math.sin(time * 0.8 + x);
    ctx.strokeStyle = C.sky[2];
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + sway * 5, y);
    ctx.quadraticCurveTo(x + 14, y + 50, x + 40, 176);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + sway * 5, y + sway * 3);
    ctx.rotate(0.35 + sway * 0.12);
    ctx.scale(size, size);
    quad(0, -16, 12, -2, 0, 16, -12, -2, color);
    quad(0, -16, 12, -2, 0, -2, 0, -2, CREAM);
    quad(0, 16, 5, 25, 0, 22, -5, 25, CREAM);
    ctx.restore();
  }

  function drawSky(time) {
    // Pita saling menimpa 2 piksel dan sedikit keluar canvas, supaya tidak ada celah saat layar bergetar.
    for (let i = 0; i < 5; i++) rect(-20, SKY_FROM[i], W + 40, SKY_FROM[i + 1] - SKY_FROM[i] + 2, C.sky[i]);
    const drift = -camX * 0.05;
    disc(286 + drift, 164, 30, C.sun);
    drawKite(92 + drift, 118, 1, CORAL, time);
    drawKite(404 + drift, 132, 0.7, COIN, time);
    ctx.save();
    ctx.translate(drift * 1.4, 0);
    shape(HILLS, C.hills);
    ctx.restore();
    ctx.save();
    ctx.translate(drift * 2, 0);
    shape(TOWN, C.town);
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.translate(i ? 352 : 128, i ? 138 : 146);
      rect(-1.5, 0, 3, 46, C.town);
      shape(PALM, C.town);
      ctx.restore();
    }
    ctx.restore();
  }

  const PLANT = [0, -26, -26, -50, -10, -48, -14, -74, 2, -56, 14, -76, 12, -50, 28, -52];
  const CAT_EARS = [-9, -34, -8, -46, -2, -39, 2, -39, 8, -46, 9, -34];
  const BECAK_TRIM = [-38, -56, 0, -30, 38, -56, 38, -48, 0, -22, -38, -48];

  const ROAD_EDGE = 178;
  const CURB_EDGE = 194;
  const WALK_EDGE = 262;
  const BAND = 3;

  function drawGround() {
    const far = scaleAt(VIEW);
    const near = 1.36; // sedikit melewati tepi bawah canvas
    rect(-20, HORIZON, W + 40, GREEN_UNTIL, C.ground);
    floor(-WALK_EDGE - 60, WALK_EDGE + 60, far, near, C.walk);
    floor(-CURB_EDGE, CURB_EDGE, far, near, C.curb);
    floor(-ROAD_EDGE, ROAD_EDGE, far, near, C.road);
    const first = Math.floor((camZ - 1.7) / BAND);
    for (let layer = 0; layer < 4; layer++) {
      ctx.fillStyle = GROUND_LAYERS[layer];
      ctx.beginPath();
      for (let i = first; i * BAND < camZ + 46; i++) {
        if ((i % 2 !== 0) === layer < 2) traceBand(layer, i * BAND - camZ);
      }
      ctx.fill();
    }
  }

  const GREEN_UNTIL = 300; // di bawah ini trotoar sudah selebar layar
  const GROUND_LAYERS = [C.roadBand, C.curbDark, C.dash, C.walkLine];

  function traceBand(layer, z) {
    const start = Math.max(-1.75, z);
    const b = scaleAt(start);
    if (layer === 0) {
      traceFloor(-ROAD_EDGE, ROAD_EDGE, scaleAt(z + BAND), b);
    } else if (layer === 1) {
      traceFloor(-CURB_EDGE, -ROAD_EDGE, scaleAt(z + BAND), b);
      traceFloor(ROAD_EDGE, CURB_EDGE, scaleAt(z + BAND), b);
    } else if (layer === 2) {
      if (z + BAND * 0.75 < start) return;
      traceFloor(-61, -57, scaleAt(z + BAND * 0.75), b);
      traceFloor(57, 61, scaleAt(z + BAND * 0.75), b);
    } else if (z > start - 0.01 && z < 20) {
      traceFloor(-WALK_EDGE, -CURB_EDGE, scaleAt(z + 0.12), b);
      traceFloor(CURB_EDGE, WALK_EDGE, scaleAt(z + 0.12), b);
    }
  }

  /* ---------- Rumah, warung, dan kebun ---------- */

  const PLOT = 7;
  const HOUSE_X = 262;
  const PLOTS_UNTIL = 56; // lebih jauh dari ini cukup deretan polos
  const NEAR = 0.25; // skala mulai menggambar detail

  function drawPlots() {
    const first = Math.floor((camZ - 1) / PLOT);
    const last = Math.floor((camZ + PLOTS_UNTIL) / PLOT);
    const a = scaleAt(VIEW);
    const b = scaleAt((last + 1) * PLOT - camZ);
    for (let side = -1; side <= 1; side += 2) {
      wall(HOUSE_X * side, 0, 190, a, b, WALL_ENDS[0]);
      slope((HOUSE_X - 26) * side, 190, (HOUSE_X + 120) * side, 290, a, b, ROOFS[1]);
    }
    for (let i = last; i >= first; i--) {
      drawPlot(i, -1);
      drawPlot(i, 1);
      if (i % 2 === 0) drawStreetLine(i);
    }
  }

  function drawPlot(i, side) {
    const start = i * PLOT - camZ;
    const end = start + PLOT - 0.7;
    if (end < -0.9) return;
    const n = i * 2 + (side > 0 ? 1 : 0);
    const a = scaleAt(end);
    const b = scaleAt(Math.max(-1.2, start));
    const kind = fixed(n, 1);
    if (kind < 0.42) drawStall(n, side, start, a, b);
    else if (kind < 0.8) drawHouse(n, side, start, a, b);
    else drawGarden(n, side, start, a, b);
    if (b > NEAR) drawProps(n, side, start);
  }

  const along = (start, meters) => scaleAt(Math.max(-1.2, start + meters));

  function drawHouse(n, side, start, a, b) {
    const color = Math.floor(fixed(n, 2) * WALLS.length);
    const roof = ROOFS[Math.floor(fixed(n, 3) * ROOFS.length)];
    const x = HOUSE_X * side;
    const back = x + 240 * side;
    const near = b > NEAR;
    face(Math.min(x, back), Math.max(x, back), 0, 205, b, WALL_ENDS[color]);
    wall(x, 0, 205, a, b, WALLS[color]);
    if (near) {
      const door = fixed(n, 4) < 0.5 ? 0.9 : 3.9;
      wall(x, 0, 26, a, b, WALL_ENDS[color]);
      wall(x, 0, 138, along(start, door + 1.2), along(start, door), C.door);
      wall(x, 66, 142, along(start, 4.4 - door + 1.7), along(start, 4.4 - door + 0.2), CREAM);
      wall(x, 72, 136, along(start, 4.4 - door + 1.55), along(start, 4.4 - door + 0.35), C.window);
    }
    slope(x - 26 * side, 192, x + 120 * side, 300, a, b, roof);
    if (near) wall(x - 26 * side, 184, 194, a, b, '#7a3626');
    const eave = screenX(x - 26 * side, b);
    quad(eave, screenY(192, b), screenX(x + 120 * side, b), screenY(300, b), screenX(back + 26 * side, b), screenY(192, b), eave, screenY(192, b), WALL_ENDS[color]);
  }

  function drawStall(n, side, start, a, b) {
    const x = HOUSE_X * side;
    const cloth = AWNINGS[Math.floor(fixed(n, 5) * AWNINGS.length)];
    const back = x + 200 * side;
    const near = b > NEAR;
    face(Math.min(x, back), Math.max(x, back), 0, 215, b, C.woodSide);
    if (near) wall(x, 0, 215, a, b, '#7b4a2a');
    wall(x, 96, 182, a, b, C.window);
    if (near) {
      // Dagangan di rak
      for (let i = 0; i < 6; i++) {
        const at = 0.35 + i;
        const tall = 116 + fixed(n + i, 6) * 34;
        if (start + at + 0.6 > -1) wall(x, 96, tall, along(start, at + 0.6), along(start, at), CLOTHES[Math.floor(fixed(n + i, 7) * CLOTHES.length)]);
      }
    }
    wall(x - 14 * side, 0, 92, a, b, C.wood);
    if (near) {
      slope(x - 14 * side, 92, x, 98, a, b, C.woodTop);
      wall(x - 14 * side, 40, 46, a, b, C.woodSide);
    }
    // Tenda bergaris
    slope(x - 62 * side, 168, x + 10 * side, 226, a, b, cloth);
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const c = along(start, i * 2 + 2.05);
      const d = along(start, i * 2 + 1.05);
      ctx.moveTo(screenX(x - 62 * side, c), screenY(168, c));
      ctx.lineTo(screenX(x + 10 * side, c), screenY(226, c));
      ctx.lineTo(screenX(x + 10 * side, d), screenY(226, d));
      ctx.lineTo(screenX(x - 62 * side, d), screenY(168, d));
    }
    ctx.fill();
    if (near) wall(x - 62 * side, 154, 169, a, b, cloth);
  }

  function drawGarden(n, side, start, a, b) {
    const x = HOUSE_X * side;
    const near = b > NEAR;
    for (let i = near ? 1 : 0; i >= 0; i--) {
      const z = start + 1.6 + i * 3;
      if (z < -1) continue;
      enter(x + (70 + 26 * i) * side, z);
      const tall = 180 + fixed(n + i, 8) * 110;
      rect(-7, -tall, 14, tall, '#8a6a3f');
      ctx.translate(0, -tall);
      ctx.scale(3.4, 3.4);
      shape(PALM, i ? C.leaf : C.leafDark);
      ctx.restore();
    }
    wall(x + 10 * side, 0, 84, a, b, C.leafDark);
    wall(x, 54, 64, a, b, C.bamboo);
    if (!near) return;
    wall(x, 18, 28, a, b, C.bamboo);
    for (let i = 0; i < 6; i++) if (start + i + 0.62 > -1) wall(x, 0, 76, along(start, i + 0.62), along(start, i + 0.4), i % 2 ? CREAM : C.bamboo);
  }

  function drawProps(n, side, start) {
    const kind = Math.floor(fixed(n, 9) * 5);
    const z = start + 1.5 + fixed(n, 10) * 3;
    if (z < -1) return;
    enter(230 * side, z);
    if (kind === 0) {
      // Pot tanaman
      quad(-16, -26, 16, -26, 12, 0, -12, 0, CORAL);
      shape(PLANT, C.leaf);
    } else if (kind === 1) {
      // Galon air
      round(-13, -34, 26, 34, 5, '#5aa9c9');
      rect(-13, -20, 26, 4, '#3f86a5');
      rect(-6, -42, 12, 9, BLUE);
    } else if (kind === 2) {
      // Bangku plastik
      rect(-15, -30, 30, 7, CORAL);
      quad(-13, -23, -7, -23, -10, 0, -16, 0, '#c94a3a');
      quad(13, -23, 7, -23, 10, 0, 16, 0, '#c94a3a');
    } else if (kind === 3) {
      drawCat();
    }
    ctx.restore();
  }

  /** Kucing kampung duduk membelakangi rumah. */
  function drawCat() {
    joint(9, -4, 20, -8, 22, -24, 5, '#c9762f');
    oval(0, -13, 12, 15, '#e0913f');
    disc(0, -32, 9, '#e0913f');
    shape(CAT_EARS, '#e0913f');
    rect(-7, -20, 14, 3, '#c9762f');
    rect(-6, -12, 12, 3, '#c9762f');
  }

  /** Dua tiang dengan lampu kecil atau bendera yang melintang di atas jalan. */
  function drawStreetLine(i) {
    const z = i * PLOT - camZ + PLOT - 0.35;
    if (z < -1) return;
    const s = scaleAt(z);
    face(-214, -207, 0, 432, s, DARK);
    face(207, 214, 0, 432, s, DARK);
    ctx.strokeStyle = DARK;
    ctx.lineWidth = Math.max(0.6, 3 * s);
    ctx.beginPath();
    ctx.moveTo(screenX(-210, s), screenY(428, s));
    ctx.quadraticCurveTo(screenX(0, s), screenY(372, s), screenX(210, s), screenY(428, s));
    ctx.stroke();
    if (i % 4 === 0) {
      for (let color = 0; color < 4; color++) traceLine(color, s, true);
    } else {
      traceLine(0, s, false);
    }
  }

  /** Semua lampu, atau semua bendera sewarna, dalam satu kali isi. */
  function traceLine(color, s, flags) {
    ctx.fillStyle = flags ? AWNINGS[color] : C.bulb;
    ctx.beginPath();
    for (let k = 1 + color; k < 12; k += flags ? 4 : 1) {
      const t = k / 6 - 1;
      const x = screenX(t * 210, s);
      const y = screenY(428 - 28 * (1 - t * t), s);
      if (flags) {
        ctx.moveTo(x - 13 * s, y);
        ctx.lineTo(x + 13 * s, y);
        ctx.lineTo(x, y + 30 * s);
      } else {
        const r = Math.max(1, 7 * s);
        ctx.moveTo(x + r, y + r);
        ctx.arc(x, y + r, r, 0, Math.PI * 2);
      }
    }
    ctx.fill();
  }

  /* ---------- Rintangan ---------- */

  function drawObstacle(item) {
    const z = item.z - camZ;
    if (z < -3.2) return;
    const fading = z < -0.3; // yang sudah lewat jangan menutupi pandangan
    if (fading) ctx.globalAlpha = clamp(1 + (z + 0.3) / (item.def.type === 'H' ? 0.9 : 2.4), 0, 1);
    if (item.hit) ctx.globalAlpha = 0.35;
    const jolt = crash.obstacle === item && !crash.slip && !reducedMotion ? Math.sin(crash.left * 60) * 5 * Math.max(0, crash.left - 0.8) : 0;
    const s = scaleAt(z);
    if (s < FAR) drawFar(item, s);
    else DRAW[item.kind](item, item.x + jolt, z, s > DETAIL);
    ctx.globalAlpha = 1;
  }

  function shadow(x, width, z, depth) {
    floor(x - width / 2 - 5, x + width / 2 + 5, scaleAt(z + depth), scaleAt(Math.max(-3, z - 0.12)), C.shade);
  }

  const FAR = 0.15; // lebih kecil dari ini cukup siluet berwarna
  const DETAIL = 0.24;

  function drawFar(item, s) {
    const { kind, x, look } = item;
    const half = item.width / 2 - 8;
    if (kind === 'gerobak') {
      const { front, side } = CARTS[look % CARTS.length];
      face(x - 46, x + 46, 10, 88, s, front);
      face(x - 42, x + 42, 88, 150, s, C.glass);
      face(x - 56, x + 56, 150, 172, s, side);
    } else if (kind === 'becak') {
      face(x - 60, x + 60, 4, 56, s, DARK);
      face(x - 42, x + 42, 26, 158, s, HOODS[look % 3]);
      face(x - 32, x + 32, 62, 138, s, DARK);
    } else if (kind === 'papan') {
      face(x - 50, x + 50, 12, 128, s, CORAL);
      face(x - 40, x + 40, 56, 96, s, DARK);
    } else if (kind === 'peti') {
      face(x - 48, x + 48, 0, 40, s, C.wood);
      face(x - 40, x + 40, 40, 52, s, look % 2 ? '#7ccb74' : '#e2553f');
    } else if (kind === 'bambu') {
      face(x - half, x + half, 14, 50, s, C.bamboo);
    } else if (kind === 'genangan') {
      oval(screenX(x, s), screenY(0, s), 52 * s, 62 * s * s, C.water);
    } else {
      face(x - half - 8, x + half + 8, 84, 184, s, kind === 'spanduk' ? (look % 2 ? COIN : CORAL) : CREAM);
      face(x - half - 8, x - half, 0, 186, s, C.bamboo);
      face(x + half, x + half + 8, 0, 186, s, C.bamboo);
    }
  }

  const DRAW = {
    peti(item, x, z, detail) {
      shadow(x, 98, z, 0.8);
      box(x, 96, z, 0.8, 0, 40, C.wood, C.woodSide, C.door);
      // Isinya mengintip dari atas
      enter(x, z + 0.25);
      const green = item.look % 2;
      for (let i = 0; i < 5; i++) disc(-34 + i * 17, -42 - (i % 2) * 4, 11, green ? (i % 2 ? '#58b368' : '#7ccb74') : (i % 2 ? '#e2553f' : '#f27a4d'));
      ctx.restore();
      enter(x, z);
      rect(-48, -40, 96, 40, C.wood);
      if (detail) {
        rect(-48, -28, 96, 3, C.woodSide);
        rect(-48, -14, 96, 3, C.woodSide);
        rect(-48, -40, 7, 40, C.woodTop);
        rect(41, -40, 7, 40, C.woodTop);
        rect(-3, -40, 6, 40, C.woodTop);
      }
      ctx.restore();
    },

    genangan(item, x, z, detail) {
      const s = scaleAt(z + 0.75);
      const cx = screenX(x, s);
      const cy = screenY(0, s);
      const deep = (screenY(0, scaleAt(z)) - screenY(0, scaleAt(z + 1.5))) / 2;
      oval(cx, cy, 55 * s, deep * 1.05, C.waterEdge);
      oval(cx, cy, 49 * s, deep * 0.86, C.water);
      if (!detail) return;
      oval(cx - 14 * s, cy - deep * 0.25, 16 * s, deep * 0.16, '#ffffff');
      oval(cx + 18 * s, cy + deep * 0.3, 10 * s, deep * 0.12, '#d6f7f4');
    },

    bambu(item, x, z, detail) {
      const half = item.width / 2 - 8;
      shadow(x, half * 2, z, 0.15);
      enter(x, z);
      for (let i = 0; i <= item.span; i++) {
        const at = -half + (i * half * 2) / item.span;
        rect(at - 5, -50, 10, 50, C.bambooDark);
      }
      rect(-half - 6, -45, half * 2 + 12, 11, C.bamboo);
      rect(-half - 6, -24, half * 2 + 12, 9, C.bamboo);
      if (detail) {
        for (let i = 0; i < item.span * 3; i++) {
          const at = -half + 22 + i * 38;
          rect(at, -45, 3, 11, C.bambooDark);
          rect(at + 14, -24, 3, 9, C.bambooDark);
        }
        for (let i = 0; i < item.span; i++) rect(-half + 48 + i * 118, -47, 14, 34, CORAL);
      }
      ctx.restore();
    },

    jemuran(item, x, z, detail) {
      const half = item.width / 2 - 4;
      shadow(x, half * 2 - 14, z, 0.2);
      enter(x, z);
      poles(half, 186);
      const count = item.span * 3;
      const step = (half * 2 - 16) / count;
      for (let i = 0; i < count; i++) {
        const color = CLOTHES[(i * 5 + item.look) % CLOTHES.length];
        const swing = reducedMotion ? 0 : Math.sin(clock * 3 + i) * 2;
        drawCloth(-half + 8 + step * (i + 0.5) + swing, (i + item.look) % 3, step, color, detail);
      }
      line(-half, -178, half, -178, 4, DARK);
      ctx.restore();
    },

    spanduk(item, x, z, detail) {
      const half = item.width / 2 - 4;
      shadow(x, half * 2 - 14, z, 0.2);
      enter(x, z);
      poles(half, 192);
      const yellow = item.look % 2 === 1;
      const color = yellow ? COIN : CORAL;
      const dark = yellow ? DARK : CREAM;
      rect(-half + 5, -184, half * 2 - 10, 100, color);
      rect(-half + 5, -97, half * 2 - 10, 13, dark);
      if (detail) {
        ctx.fillStyle = dark;
        ctx.textAlign = 'center';
        ctx.font = (item.span > 1 ? 40 : 21) + 'px ' + DISPLAY;
        ctx.fillText(item.span > 1 ? 'PASAR SORE' : 'PASAR', 0, item.span > 1 ? -126 : -134, half * 2 - 26);
      }
      ctx.restore();
    },

    gerobak(item, x, z, detail) {
      const { front, side, name } = CARTS[item.look % CARTS.length];
      shadow(x, 102, z, 1.5);
      box(x, 92, z + 0.1, 1.3, 26, 88, front, side, C.woodTop);
      box(x, 84, z + 0.3, 1, 88, 132, C.glass, '#e7bf62', C.glass);
      enter(x, z + 0.1);
      disc(-38, -20, 20, DARK);
      disc(38, -20, 20, DARK);
      disc(-38, -20, 8, C.dash);
      disc(38, -20, 8, C.dash);
      if (detail) {
        rect(-40, -82, 80, 34, CREAM);
        ctx.fillStyle = side;
        ctx.textAlign = 'center';
        ctx.font = '21px ' + DISPLAY;
        ctx.fillText(name, 0, -57, 74);
        rect(-30, -118, 12, 26, CORAL);
        rect(-12, -110, 12, 18, C.leaf);
        rect(6, -120, 11, 28, BLUE);
        rect(23, -108, 10, 16, C.woodSide);
      }
      rect(-46, -160, 5, 78, DARK);
      rect(41, -160, 5, 78, DARK);
      ctx.restore();
      box(x, 112, z - 0.05, 1.6, 150, 164, CREAM, side, front);
      if (!detail) return;
      const s = scaleAt(z - 0.05);
      const back = scaleAt(z + 1.55);
      for (let i = 0; i < 4; i++) {
        slope(x - 56 + i * 28, 164, x - 42 + i * 28, 164, back, s, CREAM);
        face(x - 56 + i * 28, x - 42 + i * 28, 150, 164, s, front);
      }
    },

    becak(item, x, z, detail) {
      const color = HOODS[item.look % 3];
      shadow(x, 104, z, 2);
      // Sadel dan setang di belakang
      box(x, 14, z + 1.1, 0.8, 30, 96, DARK, DARK, DARK);
      enter(x, z + 1.4);
      line(-28, -112, 28, -112, 7, DARK);
      ctx.restore();
      box(x, 76, z + 0.2, 0.9, 26, 66, color, C.curbDark, C.door);
      enter(x, z + 0.2);
      // Kap lipat
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-44, -62);
      ctx.lineTo(-44, -118);
      ctx.quadraticCurveTo(-40, -158, 0, -160);
      ctx.quadraticCurveTo(40, -158, 44, -118);
      ctx.lineTo(44, -62);
      ctx.fill();
      round(-34, -142, 68, 86, 14, DARK);
      rect(-32, -74, 64, 18, CREAM);
      rect(-38, -56, 76, 30, color);
      if (detail) {
        shape(BECAK_TRIM, COIN);
        rect(-44, -122, 88, 6, CREAM);
        disc(0, -110, 5, CORAL);
      }
      for (let side = -1; side <= 1; side += 2) {
        disc(side * 46, -29, 29, DARK);
        disc(side * 46, -29, 22, C.road);
        line(side * 46 - 21, -29, side * 46 + 21, -29, 3, C.dash);
        line(side * 46, -50, side * 46, -8, 3, C.dash);
        disc(side * 46, -29, 6, COIN);
      }
      ctx.restore();
    },

    papan(item, x, z, detail) {
      shadow(x, 98, z, 0.6);
      box(x, 100, z + 0.1, 0.3, 12, 128, CREAM, C.walkLine, CREAM);
      enter(x, z + 0.1);
      rect(-46, -12, 14, 12, DARK);
      rect(32, -12, 14, 12, DARK);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-50, -128, 100, 116);
      ctx.clip();
      for (let i = -1; i < 4; i++) quad(-50 + i * 44, -12, -28 + i * 44, -12, 30 + i * 44, -128, 8 + i * 44, -128, CORAL);
      ctx.restore();
      round(-40, -96, 80, 40, 5, DARK);
      if (detail) {
        ctx.fillStyle = CREAM;
        ctx.textAlign = 'center';
        ctx.font = '19px ' + DISPLAY;
        ctx.fillText('TUTUP', 0, -69, 70);
      }
      rect(-4, -138, 8, 12, DARK);
      disc(0, -146, 11, COIN);
      ctx.restore();
    },
  };

  function poles(half, tall) {
    rect(-half - 4, -tall, 8, tall, C.bamboo);
    rect(half - 4, -tall, 8, tall, C.bamboo);
    rect(-half - 4, -tall * 0.62, 8, 4, C.bambooDark);
    rect(half - 4, -tall * 0.62, 8, 4, C.bambooDark);
  }

  /** Baju, sarung, atau handuk. Semuanya berakhir di ketinggian yang sama supaya celahnya jelas. */
  function drawCloth(x, kind, step, color, detail) {
    const half = Math.min(17, step / 2 - 1);
    ctx.fillStyle = color;
    if (kind === 0) {
      ctx.beginPath();
      ctx.moveTo(x - half, -178);
      ctx.lineTo(x + half, -178);
      ctx.lineTo(x + half + 4, -150);
      ctx.lineTo(x + half - 5, -148);
      ctx.lineTo(x + half - 4, -86);
      ctx.lineTo(x - half + 4, -86);
      ctx.lineTo(x - half + 5, -148);
      ctx.lineTo(x - half - 4, -150);
      ctx.fill();
      return;
    }
    ctx.fillRect(x - half, -178, half * 2, 92);
    if (!detail) return;
    if (kind === 1) for (let i = 0; i < 4; i++) rect(x - half, -166 + i * 20, half * 2, 5, DARK);
    else rect(x - half, -100, half * 2, 6, CREAM);
  }

  /* ---------- Koin dan bonus ---------- */

  function drawPickup(item, time, behind) {
    if (item.kind === 'gone') return;
    const z = item.z + (item.lastZ - item.z) * behind - camZ;
    if (z < -1.5) return;
    const s = scaleAt(z);
    const x = screenX(item.x + (item.lastX - item.x) * behind, s);
    const h = item.h + (item.lastH - item.h) * behind;
    if (item.h < 80 && s > 0.3) oval(x, screenY(0, s), 13 * s, 5 * s, C.shade);
    if (item.kind === 'coin') {
      const y = screenY(h, s);
      const wide = reducedMotion ? 1 : Math.max(0.2, Math.abs(Math.cos(time * 4 + item.z * 0.35)));
      if (s > FAR) oval(x, y, 15 * s * wide + 1.5 * s, 16.5 * s, COIN_DEEP);
      oval(x, y, 15 * s * wide, 15 * s, COIN);
      if (s > DETAIL) oval(x, y, 8.5 * s * wide, 9 * s, '#ffe08f');
      return;
    }
    ctx.save();
    ctx.translate(x, screenY(h + (reducedMotion ? 0 : Math.sin(time * 4) * 5), s));
    ctx.scale(s, s);
    round(-29, -29, 58, 58, 14, DARK);
    round(-25, -25, 50, 50, 11, CREAM);
    if (item.kind === 'magnet') drawMagnet();
    else drawHelm(0, 8, 0.72);
    ctx.restore();
  }

  function drawMagnet() {
    ctx.lineWidth = 11;
    ctx.strokeStyle = CORAL;
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.lineTo(-12, 2);
    ctx.arc(0, 2, 12, Math.PI, 0, true);
    ctx.lineTo(12, -14);
    ctx.stroke();
    rect(-17.5, -18, 11, 9, DARK);
    rect(6.5, -18, 11, 9, DARK);
  }

  function drawHelm(x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = COIN;
    ctx.beginPath();
    ctx.arc(0, 0, 25, Math.PI, 0);
    ctx.fill();
    round(-30, -3, 60, 9, 4, COIN_DEEP);
    rect(-4, -27, 8, 24, CREAM);
    ctx.restore();
  }

  /* ---------- Kurir ---------- */

  /** Isi pose untuk skin. */
  function placeRunner(h, time, behind) {
    const idle = shell.state === 'ready';
    const sliding = runner.slide > 0 || (runner.diving && h < 40);
    pose.mode = crash.obstacle ? 'fall' : sliding ? 'slide' : h > 0 ? 'air' : 'run';
    pose.phase = idle ? time * 9 : runner.stride + (1 - behind) * 0.1;
    pose.lean = runner.lean;
    pose.squash = runner.squash;
    pose.h = h;
    pose.time = time;
    pose.helm = helm;
    if (idle) pose.tick = time * 60;
    pose.fall.t = clamp((END_TIME - crash.left) / 0.45, 0, 1);
    pose.fall.side = crash.side;
    pose.fall.slip = crash.slip;
    pose.fall.clock = clock;
    for (let i = 0; i < TRAIL_STEPS; i++) {
      pose.backX[i] = (past.x[i] - past.x[0]) * (1 - CAMERA_FOLLOW);
      pose.backH[i] = past.h[i] - past.h[0];
    }
  }

  /** Catat gerakan untuk efek skin, yang terbaru di indeks 0. */
  function trackRunner(dt) {
    pose.tick += 1;
    pose.jumpAge += dt;
    pose.landAge += dt;
    pose.laneAge += dt;
    past.x.copyWithin(1, 0);
    past.h.copyWithin(1, 0);
    past.x[0] = runner.x;
    past.h[0] = runner.h;
  }

  function restRunner() {
    pose.tick = 0;
    pose.jumpAge = pose.landAge = pose.laneAge = 9;
    past.x.fill(0);
    past.h.fill(0);
  }

  function drawRunner(time, behind) {
    const x = screenX(runner.x + (runner.lastX - runner.x) * behind, 1);
    const h = runner.h + (runner.lastH - runner.h) * behind;
    const size = 1 - Math.min(0.45, h / 260);
    placeRunner(h, time, behind);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (skin.under) {
      ctx.save();
      ctx.translate(x, groundY(0));
      skin.under(ctx, pose);
      ctx.restore();
    }
    oval(x, groundY(0), (isLow() ? 40 : 30) * size, 9 * size, C.shade);
    if (safe > 0 && (reducedMotion || Math.floor(clock * 10) % 2 === 0)) ctx.globalAlpha = 0.45;
    ctx.translate(x, groundY(h));
    skin.draw(ctx, pose);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (magnet > 0 && !crash.obstacle) drawMagnetRing(x, groundY(h) - 62, time);
  }

  function drawMagnetRing(x, y, time) {
    if (magnet < 2 && Math.floor(clock * 6) % 2) return; // hampir habis
    ctx.strokeStyle = COIN;
    ctx.lineWidth = 3;
    const spin = reducedMotion ? 0 : time * 2.4;
    for (let i = 0; i < 3; i++) {
      const from = spin + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(x, y, 76, from, from + 0.9);
      ctx.stroke();
    }
  }

  /** Percikan di titik tabrakan, sesaat setelah kena. */
  const SPARK = Array.from({ length: 32 }, (_, i) => {
    const angle = (Math.floor(i / 2) / 16) * Math.PI * 2;
    const radius = Math.floor(i / 2) % 2 ? 26 : 62;
    return i % 2 ? Math.sin(angle) * radius : Math.cos(angle) * radius;
  });

  function drawImpact() {
    const age = END_TIME - crash.left;
    if (!crash.obstacle || crash.slip || age > 0.24) return;
    ctx.save();
    ctx.translate(runnerX(), groundY(crash.obstacle.def.type === 'L' ? 34 : 92));
    ctx.scale(0.7 + age * 2.4, 0.7 + age * 2.4);
    shape(SPARK, COIN);
    ctx.scale(0.55, 0.55);
    shape(SPARK, '#ffffff');
    ctx.restore();
  }

  /* ---------- Tulisan ---------- */

  /** Pasang font berukuran size, dibesarkan bila canvas sedang kecil di layar. */
  function setFont(weight, size, family, minCss) {
    const cssScale = canvas.width / Math.min(window.devicePixelRatio || 1, 2) / W;
    const fitted = Math.max(size, minCss / cssScale);
    ctx.font = weight + fitted + 'px ' + family;
    return fitted;
  }

  function drawPanel(text, y, color, ink) {
    const size = setFont('600 ', 18, BODY, 13);
    const width = Math.min(W - 24, ctx.measureText(text).width + 32);
    round(CX - width / 2, y, width, size + 20, 10, color);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, CX, y + size / 2 + 11, width - 20);
    ctx.textBaseline = 'alphabetic';
  }

  function drawTexts() {
    if (ending) drawPanel(ending.kind === 'genangan' ? 'Aduh, terpeleset!' : 'Aduh, kena ' + ending.name + '!', 56, CORAL, '#2b0701');
    else if (shell.state !== 'over') {
      if (noteTime > 0) {
        ctx.globalAlpha = Math.min(1, noteTime * 4);
        drawPanel(note, 56, CREAM, DARK);
        ctx.globalAlpha = 1;
      } else if (hint.key) {
        drawPanel(HINTS[hint.key][byTouch ? 0 : 1], 56, DARK, '#ffffff');
      }
    }
    if (magnet > 0) {
      rect(14, 14, 104, 28, DARK);
      ctx.save();
      ctx.translate(30, 28);
      ctx.scale(0.55, 0.55);
      drawMagnet();
      ctx.restore();
      rect(48, 24, 60, 8, C.road);
      rect(48, 24, (60 * magnet) / MAGNET_TIME, 8, CORAL);
    }
  }

  /* ---------- Gambar satu frame ---------- */

  function drawChips() {
    for (const item of chips) {
      if (!item.on) continue;
      const size = item.size * (item.life / item.span);
      ctx.fillStyle = item.color;
      ctx.fillRect(item.x - size / 2, item.y - size / 2, size, size);
    }
  }

  /** Jauh ke dekat: rintangan dan koin digabung, kurir di urutan z = 0. */
  function drawTrack(time, behind) {
    let o = obstacles.length - 1;
    let p = pickups.length - 1;
    let drawn = false;
    while (o >= 0 || p >= 0) {
      const zo = o >= 0 ? obstacles[o].z + obstacles[o].def.depth / 2 : -Infinity;
      const zp = p >= 0 ? pickups[p].z : -Infinity;
      if (!drawn && Math.max(zo, zp) < runnerZ()) {
        drawRunner(time, behind);
        drawn = true;
      }
      if (zo >= zp) drawObstacle(obstacles[o--]);
      else drawPickup(pickups[p--], time, behind);
    }
    if (!drawn) drawRunner(time, behind);
  }

  // Saat jatuh, kurir duduk di depan benda yang ditabraknya.
  const runnerZ = () => (crash.obstacle ? crash.obstacle.z - 1 : dist + 0.1);

  /** blend: posisi di antara langkah sebelumnya (0) dan langkah terakhir (1). */
  function render(time, blend = 1) {
    lockTouch();
    const behind = 1 - blend;
    camX = (runner.x + (runner.lastX - runner.x) * behind) * CAMERA_FOLLOW;
    camZ = dist - (ending || shell.state !== 'playing' ? 0 : (speed * behind) / 60);
    if (crash.obstacle) {
      // Kamera mundur sampai benda yang ditabrak berdiri utuh di depan kurir. Jarak yang tercatat tidak berubah.
      const t = clamp((END_TIME - crash.left) / 0.3, 0, 1);
      const target = Math.min(dist, crash.obstacle.z - (crash.slip ? -0.2 : 0.9));
      camZ = dist + (target - dist) * t * (2 - t);
    }
    ctx.save();
    if (shake > 0 && !reducedMotion) ctx.translate(Math.sin(clock * 90) * shake * 16, Math.cos(clock * 77) * shake * 12);
    drawSky(time);
    drawGround();
    drawPlots();
    drawTrack(time, behind);
    drawImpact();
    drawChips();
    ctx.restore();
    drawTexts();
  }

  /* ---------- Input ---------- */

  shell.onKey((code, info) => {
    const move = MOVES[code];
    if (!move) return false;
    byTouch = false;
    if (!info.repeat) act(move);
    return true; // tombol yang ditahan juga jangan menggulir halaman
  });

  /* Usapan dibaca selama jari bergerak. Satu usapan panjang tetap satu gerakan: selama jari terus ke arah
     yang sama, titik awalnya ikut bergeser. Gerakan baru dihitung bila jari berbelok, berbalik, atau berhenti sebentar. */
  let swipe = null; // { id, x, y, dir, at }

  function readSwipe(event) {
    if (!swipe || event.pointerId !== swipe.id) return;
    if (shell.state !== 'playing') {
      swipe = null;
      return;
    }
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    const across = Math.abs(dx) > Math.abs(dy);
    const dir = across ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    const long = Math.max(Math.abs(dx), Math.abs(dy));
    if (event.timeStamp - swipe.at > SWIPE_REST && long < SWIPE_STILL) swipe.dir = '';
    if (long > 2) swipe.at = event.timeStamp;
    if (dir === swipe.dir) {
      if (long <= 2) return;
      swipe.x = event.clientX;
      swipe.y = event.clientY;
      return;
    }
    const short = Math.min(Math.abs(dx), Math.abs(dy));
    if (long < SWIPE || (short > long * 0.8 && long < SWIPE * 2)) return; // terlalu pendek atau masih terlalu miring
    swipe.x = event.clientX;
    swipe.y = event.clientY;
    swipe.dir = dir;
    act(dir);
  }

  shell.root.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') byTouch = true;
    if (shell.state !== 'playing' || event.button > 0 || event.target.closest('.toolbar')) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, dir: '', at: event.timeStamp };
  });
  window.addEventListener('pointermove', readSwipe);
  window.addEventListener('pointerup', (event) => {
    readSwipe(event); // usapan kilat kadang baru terbaca saat jari diangkat
    if (swipe && event.pointerId === swipe.id) swipe = null;
  });
  window.addEventListener('pointercancel', () => (swipe = null));

  /** Gulir dan seleksi teks dimatikan hanya selama bermain, jadi halaman tetap bisa digulir di layar Start. */
  let touchLocked = false;
  function lockTouch() {
    const locked = shell.state === 'playing';
    if (locked === touchLocked) return;
    touchLocked = locked;
    shell.root.style.touchAction = locked ? 'none' : '';
    shell.root.style.userSelect = shell.root.style.webkitUserSelect = locked ? 'none' : '';
  }

  document.addEventListener('supis:skin', wearSkin);
  // Rekor dari server bisa datang di tengah permainan.
  document.addEventListener('supis:account', () => shell.setHud('best', Supis.scores.text(ID)));

  /* ---------- AI ----------
     Baca beberapa baris rintangan di depan, pilih jalur yang paling mudah, lalu lompat atau meluncur tepat waktu.
     see: jumlah baris yang dibaca. react: jeda sebelum bertindak di baris baru (detik). early: lompat terlalu cepat atau telat (detik).
     slip: peluang lengah di satu baris. coins: seberapa tertarik mengejar koin. */
  const BRAIN = {
    easy: { see: 1, react: 0.42, early: 0.2, slip: 0.12, coins: 0 },
    medium: { see: 2, react: 0.24, early: 0.13, slip: 0.06, coins: 0.12 },
    hard: { see: 4, react: 0.1, early: 0.05, slip: 0.012, coins: 0.3 },
  };
  const LOOK = 45; // meter, sejauh rintangan masih terbaca di layar
  const EFFORT = { '.': 0, L: 0.5, H: 0.4 };
  const brain = { row: null, wait: 0, offset: 0, asleep: false, done: false, lane: 1 };

  /** Baris rintangan yang belum lewat: [{ first, z, end, row: '.T.' }] */
  function rowsAhead(count) {
    const rows = [];
    for (const item of obstacles) {
      if (item.z + item.def.depth + HIT_Z < dist) continue;
      if (item.z - dist > LOOK) break;
      let row = rows[rows.length - 1];
      if (!row || row.z !== item.z) {
        if (rows.length === count) break;
        rows.push((row = { first: item, z: item.z, end: item.z, row: ['.', '.', '.'] }));
      }
      for (let i = 0; i < item.span; i++) row.row[item.lane + 1 + i] = item.def.type;
      row.end = Math.max(row.end, item.z + item.def.depth);
    }
    return rows;
  }

  const coinsNear = (lane, from, to) => pickups.reduce((sum, item) => sum + (item.kind !== 'gone' && item.x === (lane - 1) * LANE && item.z > from && item.z < to ? (item.kind === 'coin' ? 1 : 6) : 0), 0);

  /** Biaya termurah mulai dari jalur `lane` di baris ke-i, beserta jalur yang dipilih. */
  function cheapest(rows, i, lane, before, from, greed) {
    if (i === rows.length) return { cost: 0, lane };
    const { row, z, end } = rows[i];
    let best = { cost: Infinity, lane };
    for (let to = 0; to < 3; to++) {
      if (row[to] === 'T') continue;
      let cost = Math.abs(to - lane) * 0.3 + EFFORT[row[to]] - greed * coinsNear(to, from + 2, end);
      if (needed(before, lane, row, to) > (z - from) / speed) cost += 30; // tidak akan sempat
      cost += cheapest(rows, i + 1, to, row, end, greed).cost;
      if (cost < best.cost) best = { cost, lane: to };
    }
    return best;
  }

  shell.bot((dt, ai) => {
    const mind = BRAIN[ai.level];
    if (!clock) brain.row = null; // ronde baru
    const rows = rowsAhead(mind.see);
    if (ending || !rows.length) return;
    const next = rows[0];
    if (next.first !== brain.row) {
      Object.assign(brain, { row: next.first, wait: mind.react * (0.6 + ai.rand() * 0.8), offset: (ai.rand() * 2 - 1) * mind.early, asleep: ai.rand() < mind.slip, done: false });
      brain.lane = cheapest(rows, 0, runner.lane + 1, '...', dist, mind.coins).lane;
    }
    if ((brain.wait -= dt) > 0 || brain.asleep) return;
    const lane = runner.lane + 1;
    if (brain.lane !== lane) {
      if (runner.move >= 1) steer(Math.sign(brain.lane - lane));
      return;
    }
    const type = next.row[lane];
    const time = ((next.z + next.end) / 2 - dist) / speed + brain.offset;
    if (brain.done || (type !== 'L' && type !== 'H')) return;
    if (time > (type === 'L' ? JUMP_TIME / 2 : 0.26)) return;
    brain.done = true;
    if (type === 'L') jump();
    else slide();
  });

  shell.loop(update, render);
  shell.ready();
})();
