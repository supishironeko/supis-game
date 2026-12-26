/* Tower Stack: jatuhkan lantai tepat di atas menara dengan satu ketukan. Semua gambar dibuat dengan kode di canvas.
   Bentuk dan efek tiap lantai digambar oleh skin di js/skins/tower-stack.js.

   Satuan: ukuran lantai dalam satuan dunia (sumbu x ke kanan bawah, z ke kiri bawah), tinggi dalam piksel.
   Lantai 0 adalah alas, jadi tidak dihitung dalam skor. */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;

  const Supis = window.Supis;
  const { sound, reducedMotion } = Supis;

  /* ---------- Pengaturan ---------- */

  const ID = 'tower-stack';
  const W = 480;
  const H = 680;

  // Aturan
  const BASE = 150; // sisi lantai awal, juga ukuran terbesar
  const RANGE = 168; // sejauh ini lantai bergeser dari tengah menara, jadi ujungnya selalu di luar menara
  const TOLERANCE = 6; // selisih yang masih dihitung pas
  const TOLERANCE_SHARE = 1 / 3; // untuk lantai kecil, paling banyak sepertiga sisinya
  const BONUS_MAX = 5; // pas ke-n beruntun memberi bonus n, sampai segini
  const GROW_FROM = 3; // mulai pas beruntun ke-3, sisi yang lebih pendek tumbuh lagi
  const GROW = 9;
  const LOCK = 0.3; // detik setelah lantai muncul, supaya ketukan ganda tidak menjatuhkannya
  const START_LOCK = 0.6; // lebih lama untuk lantai pertama, karena jari baru saja menekan Start

  // Kecepatan dan pola gerak
  const SPEED_START = 136;
  const SPEED_STEP = 2.6;
  const SPEED_MAX = 300;
  const SIDE_FROM = 8; // sejak lantai ini, arah datangnya acak
  const SWING_FROM = 14; // sejak lantai ini sebagian berayun: pelan di ujung, cepat di tengah
  const PULSE_FROM = 30; // sejak lantai ini sebagian berdenyut: cepat dan pelan bergantian
  const PULSE_RATE = 5.5;
  const PULSE_FORCE = 0.42;

  // Kamera dan akhir ronde
  const TOP_Y = 384; // posisi puncak menara di layar
  const CAMERA_EASE = 7;
  const FALL_TIME = 0.75; // lantai yang meleset jatuh dulu
  const REVEAL_TIME = 1.2; // lalu kamera mundur
  const HOLD_TIME = 1.1;
  const SKIP_AFTER = 1.2; // ketukan setelah ini langsung ke Game Over
  const REVEAL_TOP = 212;
  const REVEAL_GROUND = 596;

  const ZONES = [
    { at: 10, text: 'Setinggi burung' },
    { at: 25, text: 'Menembus awan' },
    { at: 45, text: 'Lebih tinggi dari pesawat' },
    { at: 70, text: 'Sampai stratosfer' },
    { at: 105, text: 'Sampai luar angkasa' },
    { at: 160, text: 'Menyapa planet lain' },
  ];

  const HELP_KEYBOARD = 'Klik atau tekan Spasi saat sejajar';
  const HELP_TOUCH = 'Ketuk layar saat sejajar';
  const keyboard = window.matchMedia('(hover: hover) and (pointer: fine)');
  const MIN_TEXT = 13; // huruf terkecil di layar, piksel CSS

  sound.define({
    'tower:drop': [['triangle', 170, 70, 0.13, 0.5, 0], ['noise', 700, 260, 0.08, 0.34, 0]],
    'tower:cut': [['noise', 3400, 1100, 0.09, 0.3, 0], ['triangle', 230, 90, 0.13, 0.42, 0.02]],
    'tower:perfect': [['triangle', 659, 659, 0.24, 0.3, 0], ['triangle', 1319, 1319, 0.2, 0.14, 0.02], ['noise', 900, 400, 0.05, 0.22, 0]],
    'tower:grow': [['triangle', 440, 880, 0.16, 0.18, 0.06]],
    'tower:miss': [['triangle', 720, 130, 0.62, 0.3, 0], ['noise', 500, 180, 0.24, 0.4, 0.62]],
    'tower:zone': [['square', 784, 784, 0.08, 0.09, 0], ['square', 1047, 1047, 0.08, 0.09, 0.08], ['square', 1319, 1319, 0.2, 0.09, 0.16]],
    'tower:crown': [['square', 523, 523, 0.08, 0.1, 0], ['square', 784, 784, 0.18, 0.1, 0.09]],
  });
  const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // tangga nada pas beruntun, dalam semitone

  /* ---------- Aturan murni, tanpa gambar ---------- */

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const speedAt = (level) => Math.min(SPEED_MAX, SPEED_START + SPEED_STEP * level);

  const toleranceFor = (size) => Math.min(TOLERANCE, size * TOLERANCE_SHARE);

  /** Poin satu lantai. combo 0 berarti tidak pas. */
  const pointsFor = (combo) => 1 + Math.min(BONUS_MAX, combo);

  function patternFor(level, roll) {
    if (level >= PULSE_FROM && roll < 0.3) return 'pulse';
    if (level >= SWING_FROM && roll < 0.65) return 'swing';
    return 'straight';
  }

  /** Jarak dari tengah menara setelah menempuh `travel`, mulai dari ujung -RANGE. */
  function offsetAt(pattern, travel) {
    if (pattern === 'swing') return -RANGE * Math.cos((travel * 1.2) / RANGE);
    const lap = travel % (RANGE * 4);
    return lap < RANGE * 2 ? lap - RANGE : RANGE * 3 - lap;
  }

  /** Potong rentang [low, high] terhadap lantai di bawahnya. Hasilnya di `out`:
      type 'perfect', 'cut', atau 'miss', sisa [low, high], dan potongan yang jatuh [cutLow, cutHigh]. */
  function cutSpan(belowLow, belowHigh, low, high, out) {
    const offset = low - belowLow;
    out.low = belowLow;
    out.high = belowHigh;
    out.cutLow = 0;
    out.cutHigh = 0;
    if (Math.abs(offset) <= toleranceFor(high - low)) {
      out.type = 'perfect';
      return out;
    }
    out.low = Math.max(low, belowLow);
    out.high = Math.min(high, belowHigh);
    if (out.high <= out.low) {
      out.type = 'miss';
      return out;
    }
    out.type = 'cut';
    out.cutLow = offset > 0 ? belowHigh : low;
    out.cutHigh = offset > 0 ? high : belowLow;
    return out;
  }

  /** Perbesar sisi yang lebih pendek dari tengahnya, tidak melebihi ukuran awal. true bila benar-benar tumbuh. */
  function growBack(floor) {
    const wide = floor.x1 - floor.x0;
    const deep = floor.z1 - floor.z0;
    if (Math.min(wide, deep) >= BASE) return false;
    if (wide <= deep) {
      const add = Math.min(GROW, BASE - wide) / 2;
      floor.x0 -= add;
      floor.x1 += add;
    } else {
      const add = Math.min(GROW, BASE - deep) / 2;
      floor.z0 -= add;
      floor.z1 += add;
    }
    return true;
  }

  /* ---------- Objek yang dipakai ulang ---------- */

  const makeBlock = () => ({ id: 0, x0: 0, x1: 0, z0: 0, z1: 0, ox: 0, oz: 0, level: 0, age: 0, landed: false });

  function makePool(size, create) {
    return Array.from({ length: size }, () => Object.assign({ on: false }, create()));
  }

  function take(pool) {
    let oldest = pool[0];
    for (const item of pool) {
      if (!item.on) {
        oldest = item;
        break;
      }
      if (item.age > oldest.age) oldest = item;
    }
    oldest.on = true;
    oldest.age = 0;
    return oldest;
  }

  const floors = []; // bertambah seperlunya, lalu dipakai lagi di ronde berikutnya
  const pieces = makePool(8, () => Object.assign(makeBlock(), { y: 0, vy: 0, sx: 0, vx: 0, turn: 0, spin: 0, behind: false }));
  const pops = makePool(4, () => ({ age: 0, index: 0, power: 0, seed: 0 }));
  const notes = makePool(4, () => ({ age: 0, text: '', small: '', span: 1 }));
  const cut = { type: '', low: 0, high: 0, cutLow: 0, cutHigh: 0 };

  /* ---------- Keadaan permainan ---------- */

  const moving = Object.assign(makeBlock(), { axis: 'x', side: -1, pattern: 'straight', travel: 0, offset: 0, lastOffset: 0, shown: 0 });
  let skin = Supis.skins.data(ID); // hanya mengubah gambar
  let serial = 0; // nomor unik tiap lantai yang dipasang, dikenali oleh simpanan gambarnya
  let count; // lantai yang sudah terpasang, termasuk alas
  let score, combo, bestCombo, perfects;
  let clock, camera, lastCamera, thud, ending, endClock, crowned;

  const shell = Supis.mount({
    id: ID,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'best', label: 'Rekor', value: Supis.scores.text(ID) },
      { id: 'combo', label: 'Kombo', value: 0 },
    ],
    pausable: true,
    onStart: reset,
    onReady: reset,
  });
  const view = Supis.canvas(shell.stage, W, H, 'Menara Tower Stack');
  const { canvas } = view;
  let { ctx } = view; // dialihkan sebentar saat melukis ke simpanan, lihat paintInto

  function wearSkin() {
    skin = Supis.skins.data(ID);
  }
  document.addEventListener('supis:skin', wearSkin);

  const { C: ISO_X, S: ISO_Y, H: FLOOR, box, topPath } = skin.iso;

  function reset() {
    wearSkin();
    for (const pool of [pieces, pops, notes]) for (const item of pool) item.on = false;
    count = 0;
    score = 0;
    combo = 0;
    bestCombo = 0;
    perfects = 0;
    clock = 0;
    thud = 0;
    ending = false;
    endClock = 0;
    crowned = false;
    const ground = addFloor();
    ground.x0 = -BASE / 2;
    ground.x1 = BASE / 2;
    ground.z0 = -BASE / 2;
    ground.z1 = BASE / 2;
    ground.ox = 0;
    ground.oz = 0;
    camera = FLOOR;
    lastCamera = camera;
    nextSlab();
    shell.setHud('best', Supis.scores.text(ID));
    showHud();
  }

  function showHud() {
    shell.setHud('score', score);
    shell.setHud('combo', combo);
  }

  const topFloor = () => floors[count - 1];

  function addFloor() {
    if (count === floors.length) floors.push(makeBlock());
    const floor = floors[count];
    floor.id = ++serial;
    floor.level = count;
    floor.age = 0;
    floor.landed = true;
    count++;
    return floor;
  }

  /* ---------- Lantai yang bergerak ---------- */

  function nextSlab() {
    moving.level = count;
    moving.axis = count % 2 ? 'x' : 'z';
    moving.side = count >= SIDE_FROM && Math.random() < 0.5 ? 1 : -1;
    moving.pattern = patternFor(count, Math.random());
    moving.travel = 0;
    moving.age = 0;
    moving.landed = false;
    moving.offset = offsetAt(moving.pattern, 0) * -moving.side;
    moving.lastOffset = moving.offset;
    placeSlab(moving.offset);
  }

  /** Pindahkan lantai ke `offset` dari tengah menara. Selalu posisi yang terakhir terlihat pemain. */
  function placeSlab(offset) {
    const below = topFloor();
    const alongX = moving.axis === 'x';
    moving.shown = offset;
    moving.x0 = below.x0 + (alongX ? offset : 0);
    moving.x1 = below.x1 + (alongX ? offset : 0);
    moving.z0 = below.z0 + (alongX ? 0 : offset);
    moving.z1 = below.z1 + (alongX ? 0 : offset);
    moving.ox = (moving.x0 + moving.x1) / 2;
    moving.oz = (moving.z0 + moving.z1) / 2;
  }

  function moveSlab(dt) {
    moving.age += dt;
    const pulse = moving.pattern === 'pulse' ? 1 + PULSE_FORCE * Math.sin(moving.age * PULSE_RATE) : 1;
    moving.travel += speedAt(count) * pulse * dt;
    moving.lastOffset = moving.offset;
    moving.offset = offsetAt(moving.pattern, moving.travel) * -moving.side;
    placeSlab(moving.offset);
  }

  /* ---------- Menjatuhkan ---------- */

  function drop() {
    if (moving.age < (count > 1 ? LOCK : START_LOCK)) return;
    const below = topFloor();
    const alongX = moving.axis === 'x';
    if (alongX) cutSpan(below.x0, below.x1, moving.x0, moving.x1, cut);
    else cutSpan(below.z0, below.z1, moving.z0, moving.z1, cut);
    const toward = moving.shown > 0 ? 1 : -1;
    if (cut.type === 'miss') {
      addPiece(moving, toward);
      miss();
      return;
    }

    const floor = addFloor();
    floor.x0 = alongX ? cut.low : below.x0;
    floor.x1 = alongX ? cut.high : below.x1;
    floor.z0 = alongX ? below.z0 : cut.low;
    floor.z1 = alongX ? below.z1 : cut.high;
    const perfect = cut.type === 'perfect';
    floor.ox = perfect ? (floor.x0 + floor.x1) / 2 : moving.ox;
    floor.oz = perfect ? (floor.z0 + floor.z1) / 2 : moving.oz;
    thud = 1;
    if (perfect) landPerfect(floor);
    else landCut(alongX, toward);
    score += pointsFor(combo);
    showHud();
    checkZone();
    nextSlab();
  }

  function landPerfect(floor) {
    combo++;
    perfects++;
    bestCombo = Math.max(bestCombo, combo);
    const grew = combo >= GROW_FROM && growBack(floor);
    addPop(combo);
    addNote(combo > 1 ? 'Pas x' + combo : 'Pas!', '+' + pointsFor(combo), 0.9);
    const pitch = 2 ** (LADDER[Math.min(combo, LADDER.length) - 1] / 12);
    sound.play('tower:perfect', pitch);
    if (skin.chime) sound.play(skin.chime, pitch);
    if (grew) sound.play('tower:grow', pitch);
    sound.buzz(15);
  }

  function landCut(alongX, toward) {
    combo = 0;
    const piece = addPiece(moving, toward);
    if (alongX) {
      piece.x0 = cut.cutLow;
      piece.x1 = cut.cutHigh;
    } else {
      piece.z0 = cut.cutLow;
      piece.z1 = cut.cutHigh;
    }
    addPop(0);
    sound.play('tower:cut');
    sound.play('tower:drop');
  }

  function miss() {
    ending = true;
    endClock = 0;
    combo = 0;
    showHud();
    sound.play('tower:miss');
    sound.buzz(120);
  }

  function checkZone() {
    const floor = count - 1;
    for (const zone of ZONES) {
      if (zone.at !== floor) continue;
      addNote(floor + ' lantai', zone.text, 1.8);
      sound.play('tower:zone');
    }
  }

  /** Potongan yang jatuh sambil berguling. toward: ke arah mana ia menjorok di sumbunya. */
  function addPiece(block, toward) {
    const piece = take(pieces);
    for (const key of ['x0', 'x1', 'z0', 'z1', 'ox', 'oz', 'level']) piece[key] = block[key];
    const right = block.axis === 'x' ? toward : -toward; // sisi layar
    piece.age = 0;
    piece.landed = false;
    piece.y = (count - (block === moving && cut.type !== 'miss' ? 1 : 0)) * FLOOR;
    piece.vy = 40;
    piece.sx = 0;
    piece.vx = right * (45 + flair() * 35);
    piece.turn = 0;
    piece.spin = reducedMotion ? 0 : right * (1.1 + flair() * 1.4);
    piece.behind = toward < 0;
    return piece;
  }

  function addPop(power) {
    const pop = take(pops);
    pop.index = count - 1;
    pop.power = power;
    pop.seed = flair() * 100;
  }

  function addNote(text, small, span) {
    for (const old of notes) if (old.span === span) old.on = false; // yang sejenis diganti, bukan ditumpuk
    const note = take(notes);
    note.text = text;
    note.small = small;
    note.span = span;
  }

  /* ---------- Satu langkah permainan ---------- */

  function update(dt) {
    clock += dt;
    lastCamera = camera;
    camera += (count * FLOOR - camera) * (1 - Math.exp(-CAMERA_EASE * dt));
    thud = Math.max(0, thud - dt * 4.5);
    for (let i = Math.max(0, count - 24); i < count; i++) floors[i].age += dt; // hanya yang mungkin masih beranimasi
    updateEffects(dt);
    if (ending) updateEnd(dt);
    else moveSlab(dt);
  }

  function updateEffects(dt) {
    for (const piece of pieces) {
      if (!piece.on) continue;
      piece.age += dt;
      piece.vy -= 900 * dt;
      piece.y += piece.vy * dt;
      piece.sx += piece.vx * dt;
      piece.turn += piece.spin * dt;
      if (piece.y < -FLOOR || piece.y < camera - 700) piece.on = false;
    }
    for (const pop of pops) {
      pop.age += dt;
      if (pop.age >= POP_TIME) pop.on = false;
    }
    for (const note of notes) {
      note.age += dt;
      if (note.age >= note.span) note.on = false;
    }
  }

  function updateEnd(dt) {
    endClock += dt;
    if (!crowned && endClock > FALL_TIME) {
      crowned = true;
      sound.play('tower:crown');
    }
    if (endClock > FALL_TIME + REVEAL_TIME + HOLD_TIME) endRound();
  }

  function endRound() {
    const floor = count - 1;
    const message = floor
      ? 'Menaramu ' + Supis.formatNumber(floor) + ' lantai, ' + perfects + ' kali pas. Kombo terbaik ' + bestCombo + '.'
      : 'Lantai pertama langsung meleset. Tunggu sampai sejajar, baru jatuhkan.';
    shell.finish({ result: 'over', title: 'Game Over', message, score });
    shell.setHud('best', Supis.scores.text(ID));
  }

  /* ---------- Gambar: kamera dan bantuan ----------
     zoom 1 saat bermain. Setelah kalah, kamera mundur sampai seluruh menara terlihat. */

  const POP_TIME = 0.75;
  const TAU = Math.PI * 2;
  const INK = '#1d1440';
  const eye = { zoom: 1, top: TOP_Y, height: 0, reveal: 0 };

  const css = getComputedStyle(document.body);
  const token = (name) => css.getPropertyValue(name).trim();
  const GAME = token('--game');
  const DEEP = token('--game-deep');
  const CORAL = token('--coral');
  const COIN = token('--coin');
  const AQUA = token('--aqua');
  const DISPLAY = '"Bungee", "Arial Black", sans-serif';
  const BODY = '"Lexend", system-ui, sans-serif';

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

  function hash(n) {
    const value = Math.sin(n * 127.1 + 1.3) * 43758.5453;
    return value - Math.floor(value);
  }

  const smooth = (t) => t * t * (3 - 2 * t);
  const svg = (d) => new Path2D(d);

  function fill(path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function aimCamera(behind) {
    eye.height = camera + (lastCamera - camera) * behind;
    eye.zoom = 1;
    eye.top = TOP_Y;
    eye.reveal = 0;
    if (ending) {
      const t = reducedMotion ? (endClock > FALL_TIME ? 1 : 0) : clamp((endClock - FALL_TIME) / REVEAL_TIME, 0, 1);
      eye.reveal = smooth(t);
      const far = Math.min(1, (REVEAL_GROUND - REVEAL_TOP) / eye.height);
      eye.zoom = far ** eye.reveal;
      eye.top = TOP_Y + (REVEAL_GROUND - eye.height * far - TOP_Y) * eye.reveal;
    }
  }

  /** Posisi layar sebuah ketinggian. pace: seberapa cepat lapisan ini ikut kamera, 1 = sama dengan menara. */
  const screenY = (height, pace) => eye.top + (eye.height - height) * pace * eye.zoom;
  const paceOf = (pace) => pace + (1 - pace) * eye.reveal;

  /* ---------- Gambar: langit ---------- */

  const SKY_PACE = 0.55;
  const BAND = 7; // lantai per lapis warna
  const SKY = [
    [0, '#a9e1f2'], [14, '#86cfee'], [28, '#6bb7e8'], [45, '#5b97dd'], [63, '#5a76cc'], [80, '#5257b0'], [98, '#3e3a8c'], [119, '#292563'], [147, '#1a1746'], [189, '#110f33'],
  ];
  const SKY_BANDS = Array.from({ length: Math.ceil(196 / BAND) }, (_, i) => {
    const at = i * BAND;
    let k = 0;
    while (k < SKY.length - 2 && SKY[k + 1][0] <= at) k++;
    return mix(SKY[k][1], SKY[k + 1][1], clamp((at - SKY[k][0]) / (SKY[k + 1][0] - SKY[k][0]), 0, 1));
  });
  const STARS = Array.from({ length: 80 }, (_, i) => ({ x: hash(i) * W, y: hash(i + 100) * H, size: i % 9 === 0 ? 3 : i % 3 === 0 ? 2.2 : 1.6, near: 0.03 + (i % 3) * 0.02 }));

  /** Ketinggian langit (dalam lantai) di posisi layar y. */
  const altitudeAt = (y) => (eye.height + (eye.top - y) / (paceOf(SKY_PACE) * eye.zoom)) / FLOOR;

  function drawSky() {
    const last = SKY_BANDS.length - 1;
    const from = clamp(Math.floor(altitudeAt(H) / BAND), 0, last);
    const to = clamp(Math.floor(altitudeAt(0) / BAND), 0, last);
    const pace = paceOf(SKY_PACE);
    rect(0, 0, W, H, SKY_BANDS[to]);
    for (let i = to - 1; i >= from; i--) {
      const y = screenY((i + 1) * BAND * FLOOR, pace);
      rect(0, y, W, H - y, SKY_BANDS[i]);
    }
  }

  function drawStars() {
    if (altitudeAt(0) < 62) return;
    ctx.fillStyle = '#ffffff';
    for (const star of STARS) {
      const y = (star.y + eye.height * star.near) % H;
      const share = clamp((altitudeAt(y) - 62) / 45, 0, 1);
      if (!share) continue;
      ctx.globalAlpha = share * (reducedMotion ? 0.9 : 0.75 + 0.25 * Math.sin(clock * 2 + star.x));
      ctx.fillRect(star.x, y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Gambar: benda langit ----------
     Tiap benda digambar di titik nolnya sendiri. seed membuat ukuran dan warnanya beragam. */

  const BIRD = svg('M-9 -4 Q-4 -7 0 0 Q4 -7 9 -4 Q4 -4 0 3 Q-4 -4 -9 -4Z');
  const KITE = svg('M0 -24 L17 -4 L0 22 L-17 -4Z');
  const KITE_HALF = svg('M0 -24 L17 -4 L0 22Z');
  const AIR_BALLOON = svg('M0 -42 Q30 -42 30 -13 Q30 6 9 24 L-9 24 Q-30 6 -30 -13 Q-30 -42 0 -42Z');
  const AIR_STRIPES = svg('M0 -42 Q12 -36 12 -12 Q12 8 4 24 L-4 24 Q-12 8 -12 -12 Q-12 -36 0 -42Z M-20 -37 Q-26 -18 -20 0 Q-16 12 -9 24 Q-30 6 -30 -13 Q-30 -30 -20 -37Z M20 -37 Q26 -18 20 0 Q16 12 9 24 Q30 6 30 -13 Q30 -30 20 -37Z');
  const PLANE = svg('M-44 -4 L-50 -18 L-42 -18 L-32 -6 L22 -7 Q38 -6 42 2 Q36 7 22 7 L-36 6 Q-44 4 -44 -4Z');
  const PLANE_WING = svg('M-6 1 L8 1 L-12 20 L-20 20Z');
  const ROCKET = svg('M0 -36 Q13 -20 11 6 L-11 6 Q-13 -20 0 -36Z');
  const ROCKET_FINS = svg('M-11 -4 L-20 12 L-9 8Z M11 -4 L20 12 L9 8Z');
  const ROCKET_FIRE = svg('M-7 8 L7 8 L0 30Z');
  const UFO = svg('M-34 0 Q-20 -10 0 -10 Q20 -10 34 0 Q20 10 0 10 Q-20 10 -34 0Z');
  const UFO_DOME = svg('M-14 -7 Q-13 -24 0 -24 Q13 -24 14 -7Z');
  const ASTRO_BODY = svg('M-11 -2 Q-11 -8 0 -8 Q11 -8 11 -2 L19 8 L15 12 L9 6 L9 14 L11 26 L4 26 L0 16 L-4 26 L-11 26 L-9 14 L-9 6 L-16 2 L-20 -8 L-15 -10Z');

  function drawCloud(seed, tint) {
    const wide = 0.8 + hash(seed) * 0.7;
    ctx.scale(wide, wide);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.roundRect(-52, -6, 104, 18, 9);
    ctx.roundRect(-32, -20, 44, 26, 13);
    ctx.roundRect(-4, -14, 38, 22, 11);
    ctx.roundRect(-20, 6, 78, 13, 6.5);
    ctx.fill();
  }

  function drawBirds(seed) {
    for (let i = 0; i < 5; i++) {
      const flap = reducedMotion ? 1 : 0.55 + 0.5 * Math.sin(clock * 9 + i * 1.3 + seed);
      ctx.save();
      ctx.translate(Math.abs(i - 2) * -17, (i - 2) * 11);
      ctx.scale(1, flap);
      fill(BIRD, INK);
      ctx.restore();
    }
  }

  function drawKite(seed) {
    ctx.rotate(0.35 + (reducedMotion ? 0 : Math.sin(clock * 1.6 + seed) * 0.16));
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-20, 120, -120, 260);
    ctx.stroke();
    fill(KITE, CORAL);
    fill(KITE_HALF, COIN);
    ctx.strokeStyle = GAME;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) ctx.lineTo((reducedMotion ? 0 : Math.sin(clock * 5 - i * 0.9)) * i * 0.8, 22 + i * 6);
    ctx.stroke();
  }

  function drawAirBalloon(seed) {
    ctx.translate(0, reducedMotion ? 0 : Math.sin(clock * 0.9 + seed) * 6);
    fill(AIR_BALLOON, seed % 2 ? GAME : '#fff3dc');
    fill(AIR_STRIPES, seed % 2 ? '#fff3dc' : CORAL);
    rect(-8, 25, 1.6, 12, INK);
    rect(6.4, 25, 1.6, 12, INK);
    rect(-9, 36, 18, 12, '#a8703a');
    rect(-9, 36, 18, 3, '#8d5a22');
  }

  function drawPlane() {
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.6;
    ctx.fillRect(-420, 0, 366, 4);
    ctx.globalAlpha = 1;
    fill(PLANE, '#ffffff');
    rect(-34, 1, 60, 3, GAME);
    ctx.fillStyle = '#5b97dd';
    for (let i = 0; i < 6; i++) ctx.fillRect(-22 + i * 8, -4, 4, 3.5);
    fill(PLANE_WING, '#d6def0');
  }

  function drawWeatherBalloon() {
    ctx.beginPath();
    circle(0, -26, 26, '#ffffff');
    ctx.fillStyle = '#d5d9f2';
    ctx.beginPath();
    ctx.arc(0, -26, 26, -0.9, 1.9);
    ctx.fill();
    rect(-0.8, 0, 1.6, 34, '#ffffff');
    rect(-8, 34, 16, 13, CORAL);
    rect(-8, 39, 16, 3, '#ffffff');
  }

  /** Aurora: pita datar bergelombang. */
  function drawAurora() {
    for (let k = 0; k < 3; k++) {
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = k === 1 ? GAME : k ? '#5fd6c2' : '#8ef0c0';
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) ctx.lineTo(-300 + i * 25, k * 38 - 40 + Math.sin(i * 0.45 + k * 1.4 + (reducedMotion ? 0 : clock * 0.5)) * 20);
      for (let i = 24; i >= 0; i--) ctx.lineTo(-300 + i * 25, k * 38 + 4 + Math.sin(i * 0.45 + k * 1.4 + 0.5 + (reducedMotion ? 0 : clock * 0.5)) * 26);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSatellite(seed) {
    ctx.rotate(-0.4 + (reducedMotion ? 0 : Math.sin(clock * 0.3 + seed) * 0.2));
    for (let side = -1; side <= 1; side += 2) {
      rect(side < 0 ? -48 : 14, -11, 34, 22, '#4f86e0');
      ctx.fillStyle = '#bcd6ff';
      for (let i = 1; i < 3; i++) ctx.fillRect((side < 0 ? -48 : 14) + i * 11.3, -11, 1.4, 22);
      ctx.fillRect(side < 0 ? -48 : 14, -0.7, 34, 1.4);
    }
    rect(-14, -2, 28, 4, '#d6def0');
    rect(-9, -13, 18, 26, '#ffe2a0');
    rect(-9, -13, 18, 6, COIN);
    circle(0, 18, 7, '#ffffff');
  }

  function drawMoon() {
    circle(0, 0, 58, '#f4efd9');
    ctx.fillStyle = '#ddd5b8';
    ctx.beginPath();
    for (const [x, y, r] of [[-22, -18, 12], [14, 8, 16], [-14, 28, 8], [26, -26, 7], [-38, 10, 6]]) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, TAU);
    }
    ctx.fill();
  }

  function drawRocket(seed) {
    ctx.rotate(0.5);
    ctx.save();
    ctx.scale(1, reducedMotion ? 1 : 0.8 + 0.3 * Math.sin(clock * 30));
    fill(ROCKET_FIRE, COIN);
    ctx.restore();
    fill(ROCKET_FINS, seed % 2 ? CORAL : AQUA);
    fill(ROCKET, '#ffffff');
    circle(0, -13, 5, '#4f86e0');
  }

  const PLANETS = [['#ff9a6b', '#e8784e'], ['#7fdcd2', '#4fb9b4'], ['#f2a0d0', '#d678b0'], ['#ffd37a', '#e6ad48'], ['#8fb4ff', '#6b8fe6']];
  function drawPlanet(seed) {
    const [main, band] = PLANETS[Math.floor(hash(seed) * PLANETS.length)];
    const r = 32 + hash(seed + 1) * 26;
    const ringed = hash(seed + 2) < 0.6;
    ctx.rotate(-0.35);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#f6e6c0';
    if (ringed) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, Math.PI, TAU);
      ctx.stroke();
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = main;
    ctx.fill();
    ctx.clip();
    rect(-r, -r * 0.45, r * 2, r * 0.26, band);
    rect(-r, r * 0.2, r * 2, r * 0.4, band);
    ctx.restore();
    if (ringed) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, 0, Math.PI);
      ctx.stroke();
    }
  }

  function drawUfo(seed) {
    ctx.translate(reducedMotion ? 0 : Math.sin(clock * 1.2 + seed) * 16, 0);
    fill(UFO_DOME, AQUA);
    fill(UFO, GAME);
    ctx.fillStyle = COIN;
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 12 - 2, -1, 4, 4);
  }

  function drawAstronaut(seed) {
    ctx.rotate((reducedMotion ? 0.3 : clock * 0.25) + seed);
    rect(-13, -3, 26, 20, '#c9cfe6');
    fill(ASTRO_BODY, '#ffffff');
    circle(0, -18, 12, '#ffffff');
    circle(2, -18, 8, '#33407a');
    circle(5, -21, 2.4, '#ffffff');
    rect(-4, 1, 8, 5, CORAL);
  }

  function drawComet() {
    ctx.rotate(-0.5);
    ctx.fillStyle = '#6fb8ff';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(120, 0);
    ctx.lineTo(0, 9);
    ctx.fill();
    ctx.fillStyle = '#d8f1ff';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(76, 0);
    ctx.lineTo(0, 5);
    ctx.fill();
    circle(0, 0, 10, '#ffffff');
  }

  // [ketinggian dalam lantai, posisi x, gambar, laju geser piksel/detik]
  const SIGHTS = [
    [9, 395, drawKite, 0], [12, 90, drawBirds, 16], [17, 400, drawAirBalloon, 3], [22, 330, drawBirds, 20], [30, 72, drawAirBalloon, 4],
    [39, 380, drawPlane, 26], [53, 100, drawPlane, 30], [64, 400, drawWeatherBalloon, 2], [76, 80, drawWeatherBalloon, 2], [90, 240, drawAurora, 0],
    [107, 396, drawSatellite, 4], [121, 98, drawMoon, 0], [134, 400, drawRocket, 0], [148, 84, drawAstronaut, 0], [161, 394, drawPlanet, 0],
  ];
  const BEYOND = [drawPlanet, drawComet, drawSatellite, drawPlanet, drawUfo, drawAstronaut, drawPlanet, drawRocket];
  const BEYOND_FROM = 174;
  const BEYOND_GAP = 13;

  /** Gambar satu benda bila masih di layar. Saat kamera mundur, benda ikut mengecil tapi tetap dikenali. */
  function drawSight(level, x, draw, seed, drift, pace, size) {
    const y = screenY(level * FLOOR, paceOf(pace));
    if (y < -180 || y > H + 180) return;
    const shrink = eye.zoom ** 0.55;
    let at = x;
    if (drift && !reducedMotion) at = ((x + clock * drift + 260) % (W + 520)) - 260;
    ctx.save();
    ctx.translate(W / 2 + (at - W / 2) * eye.zoom ** 0.12, y);
    ctx.scale(shrink * size, shrink * size);
    draw(seed);
    ctx.restore();
  }

  function drawSights() {
    const skip = Math.max(1, Math.round(0.3 / eye.zoom)); // dari jauh cukup sebagian
    for (let i = 0; i < SIGHTS.length; i += skip) drawSight(SIGHTS[i][0], SIGHTS[i][1], SIGHTS[i][2], i, SIGHTS[i][3], 0.6, 0.85);
    const low = Math.max(0, Math.floor((altitudeAt(H) - BEYOND_FROM) / BEYOND_GAP) - 2);
    const high = Math.ceil((altitudeAt(0) - BEYOND_FROM) / BEYOND_GAP) + 2;
    for (let i = low - (low % skip); i <= high; i += skip) {
      drawSight(BEYOND_FROM + i * BEYOND_GAP, i % 2 ? 70 + hash(i) * 50 : 410 - hash(i) * 50, BEYOND[i % BEYOND.length], i + 20, 0, 0.6, 0.85);
    }
  }

  const CLOUDS = 34;
  let cloudTint = '#ffffff';
  const paintCloud = (seed) => drawCloud(seed, cloudTint);

  function drawClouds() {
    const skip = Math.max(1, Math.round(0.35 / eye.zoom));
    for (let i = 0; i < CLOUDS; i += skip) {
      const level = 8 + i * 1.9;
      cloudTint = level < 36 ? '#ffffff' : level < 54 ? '#dfeaff' : '#aab6ec';
      drawSight(level, hash(i + 7) * (W + 300) - 150, paintCloud, i, 5 + hash(i) * 8, 0.5 + (i % 3) * 0.12, 0.9);
    }
  }

  /* ---------- Gambar: kampung ----------
     Digambar dalam satuan dunia yang sama dengan menara, titik nol di kaki menara. */

  const LAND = {
    grass: '#8fcf63', grassDark: '#79bb52', road: '#f0dfb6', roadEdge: '#d9c493', field: '#b9dd6a', fieldLine: '#7fb548', water: '#7fcfe0',
    far: '#8fbfc4', farTop: '#b5d9da', hill: '#7dbb7a', trees: '#5fa857', trunk: '#8d6239', leaf: '#3f9150', leafLight: '#63b45c', leafDark: '#357f48',
  };
  const ROOFS = [['#e0634c', '#b9482f'], ['#a98bf0', '#7f60cf'], ['#e88f3a', '#bf6c1f'], ['#5a9bd8', '#3c78b3']];
  const WALLS = [['#fff4dd', '#e2cfae'], ['#ffe0cf', '#dcb39d'], ['#e8f4ef', '#c0d8d0']];
  const HORIZON = -168;
  const ROAD = 148; // jarak tengah jalan dari menara
  const ROAD_HALF = 17;

  let rough = false; // dari jauh, rumah dan pohon cukup bentuk kasarnya

  function flat(x0, x1, z0, z1, color) {
    ctx.fillStyle = color;
    topPath(ctx, x0, x1, z0, z1, 0);
    ctx.fill();
  }

  /** Segi empat dari empat titik dunia [x, z, tinggi]. */
  function quad(color, ax, az, ah, bx, bz, bh, cx, cz, ch, dx, dz, dh) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo((ax - az) * ISO_X, (ax + az) * ISO_Y - ah);
    ctx.lineTo((bx - bz) * ISO_X, (bx + bz) * ISO_Y - bh);
    ctx.lineTo((cx - cz) * ISO_X, (cx + cz) * ISO_Y - ch);
    ctx.lineTo((dx - dz) * ISO_X, (dx + dz) * ISO_Y - dh);
    ctx.fill();
  }

  /** Rumah kampung beratap pelana, titik nol di tengah lantainya. */
  function drawHouse(seed) {
    const [roof, roofDark] = ROOFS[Math.floor(hash(seed) * ROOFS.length)];
    const [wall, wallDark] = WALLS[Math.floor(hash(seed + 3) * WALLS.length)];
    const w = 24 + hash(seed + 1) * 8;
    const d = 20;
    const h = 24;
    const peak = 18;
    box(ctx, -w, w, -d, d, 0, h, wall, wallDark, wall);
    quad(wallDark, w, d, h, w, -d, h, w, 0, h + peak, w, 0, h + peak);
    if (!rough) drawOpenings(w, d);
    quad(roofDark, w + 4, 0, h + peak, w + 4, -d - 5, h - 4, w + 1, -d - 5, h - 4, w + 1, 0, h + peak);
    quad(roof, -w - 4, d + 5, h - 4, w + 4, d + 5, h - 4, w + 4, 0, h + peak, -w - 4, 0, h + peak);
    quad(roofDark, -w - 4, d + 5, h - 6.5, w + 4, d + 5, h - 6.5, w + 4, d + 5, h - 4, -w - 4, d + 5, h - 4);
  }

  function drawOpenings(w, d) {
    quad(INK, w * 0.05 - 5, d, 0, w * 0.05 + 5, d, 0, w * 0.05 + 5, d, 15, w * 0.05 - 5, d, 15);
    quad('#8ecdf0', -w * 0.72, d, 9, -w * 0.32, d, 9, -w * 0.32, d, 18, -w * 0.72, d, 18);
    quad('#8ecdf0', w * 0.42, d, 9, w * 0.8, d, 9, w * 0.8, d, 18, w * 0.42, d, 18);
    quad('#6aa6cf', w, 7, 9, w, -7, 9, w, -7, 18, w, 7, 18);
  }

  function drawTree(seed) {
    const size = 0.8 + hash(seed) * 0.5;
    ctx.scale(size, size);
    if (rough) {
      rect(-2.5, -20, 5, 21, LAND.trunk);
      circle(0, -32, 18, LAND.leaf);
      return;
    }
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, 1, 17, 7, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    rect(-2.5, -20, 5, 21, LAND.trunk);
    circle(0, -34, 17, LAND.leaf);
    circle(-9, -26, 11, LAND.leafDark);
    circle(5, -39, 10.5, LAND.leafLight);
  }

  const PALM_TRUNK = svg('M-3 1 Q-1 -32 7 -58 L11 -57 Q5 -30 4 1Z');
  const PALM_LEAVES = svg('M9 -58 Q-8 -72 -22 -60 Q-6 -62 9 -58Z M9 -58 Q26 -74 40 -60 Q24 -64 9 -58Z M9 -58 Q-10 -60 -16 -42 Q-4 -54 9 -58Z M9 -58 Q30 -58 34 -40 Q22 -54 9 -58Z M9 -58 Q8 -76 20 -80 Q16 -68 9 -58Z');
  function drawPalm(seed) {
    if (hash(seed) < 0.5) ctx.scale(-1, 1);
    fill(PALM_TRUNK, LAND.trunk);
    fill(PALM_LEAVES, LAND.leaf);
    circle(7, -55, 3, '#a8703a');
    circle(12, -54, 3, '#a8703a');
  }

  /** Warung kecil bertenda garis-garis. */
  function drawStall() {
    box(ctx, -20, 20, -14, 14, 0, 12, '#d99a4e', '#b0742f', '#f0c98a');
    for (let i = 0; i < 3; i++) box(ctx, -14 + i * 12, -7 + i * 12, -3, 4, 12, 7, i === 1 ? COIN : CORAL, '#c9402f', '#ffd9a0');
    quad('#5b4a78', 19, 13, 0, 21, 13, 0, 21, 13, 36, 19, 13, 36);
    quad('#5b4a78', -21, 13, 0, -19, 13, 0, -19, 13, 36, -21, 13, 36);
    for (let i = 0; i < 6; i++) {
      const x = -25 + i * 8.4;
      quad(i % 2 ? '#ffffff' : CORAL, x, 21, 30, x + 8.4, 21, 30, x + 8.4, -12, 44, x, -12, 44);
    }
  }

  function drawRice(seed) {
    flat(-40, 40, -30, 30, seed % 2 ? LAND.field : '#a8d45f');
    ctx.fillStyle = LAND.fieldLine;
    for (let i = 0; i < 6; i++) {
      topPath(ctx, -37, 37, -26 + i * 9.6, -23 + i * 9.6, 0);
      ctx.fill();
    }
  }

  // [gambar, posisi layar x dan y terhadap kaki menara]. Diurutkan dari belakang ke depan.
  const VILLAGE = [
    [drawRice, -205, -112], [drawRice, 214, -118], [drawRice, -190, 214], [drawPalm, -148, -118], [drawTree, -60, -146], [drawTree, 52, -150], [drawPalm, 122, -140],
    [drawHouse, -112, -108], [drawTree, -170, -74], [drawHouse, 128, -96], [drawTree, 76, -112], [drawPalm, 196, -72], [drawHouse, -206, -40], [drawTree, -226, -4],
    [drawHouse, 214, -30], [drawTree, 176, -58], [drawTree, 238, 14], [drawStall, -178, 34], [drawPalm, -232, 60], [drawStall, 186, 40], [drawTree, 150, 66],
    [drawHouse, -92, 206], [drawTree, -146, 176], [drawPalm, -30, 232], [drawHouse, 104, 200], [drawTree, 162, 172], [drawPalm, 206, 206], [drawTree, 44, 244], [drawHouse, 226, 250], [drawTree, -216, 258], [drawHouse, -10, 292],
  ];

  /** Kampung di luar layar permainan, baru terlihat saat kamera mundur. */
  function scatterVillage() {
    for (let i = 0; i < 170; i++) {
      const x = (hash(i + 300) - 0.5) * 3000;
      const y = -140 + hash(i + 500) * 560;
      const worldX = (y / ISO_Y + x / ISO_X) / 2;
      const worldZ = (y / ISO_Y - x / ISO_X) / 2;
      const nearRoad = Math.min(Math.abs(worldX - ROAD), Math.abs(worldZ - ROAD)) < ROAD_HALF + 26;
      if (nearRoad || (Math.abs(x) < 280 && y < 310)) continue;
      const roll = hash(i + 700);
      VILLAGE.push([roll < 0.3 ? drawHouse : roll < 0.78 ? drawTree : drawPalm, x, y]);
    }
    const depth = (item) => item[2] - (item[0] === drawRice ? 1000 : 0); // sawah rebah, jadi paling belakang
    VILLAGE.sort((a, b) => depth(a) - depth(b));
  }
  scatterVillage();

  const HILL_TILE = 900;
  const MOUNTAIN = svg('M0 400 L0 -34 Q90 -46 170 -40 Q250 -60 312 -138 Q322 -150 334 -150 L352 -150 Q364 -148 372 -138 Q440 -58 540 -44 Q640 -72 720 -52 Q810 -30 900 -34 L900 400Z');
  const MOUNTAIN_TOP = svg('M312 -138 Q322 -150 334 -150 L352 -150 Q364 -148 372 -138 L394 -112 L378 -118 L362 -104 L344 -118 L326 -104 L310 -118 L292 -113Z');
  const HILLS = svg('M0 400 L0 -20 Q110 -66 230 -30 Q340 -74 470 -28 Q590 -58 700 -24 Q800 -50 900 -20 L900 400Z');
  const TREELINE = new Path2D();
  TREELINE.rect(0, -8, HILL_TILE + 1, 12);
  for (let i = 0; i <= 45; i++) {
    TREELINE.moveTo(i * 20 + 15, -8);
    TREELINE.arc(i * 20, -8, 10 + hash(i % 45) * 7, 0, TAU);
  }

  const inWorld = (pace) => {
    ctx.save();
    ctx.translate(W / 2, screenY(0, pace));
    ctx.scale(eye.zoom, eye.zoom);
  };

  function drawHillRow(paths, pace, shift, y) {
    inWorld(paceOf(pace));
    const half = W / 2 / eye.zoom;
    for (let x = Math.floor((-half - shift) / HILL_TILE) * HILL_TILE + shift; x < half; x += HILL_TILE) {
      ctx.save();
      ctx.translate(x, y);
      for (const [path, color] of paths) fill(path, color);
      ctx.restore();
    }
    ctx.restore();
  }
  const FAR_ROW = [[MOUNTAIN, LAND.far], [MOUNTAIN_TOP, LAND.farTop]];
  const HILL_ROW = [[HILLS, LAND.hill]];
  const TREE_ROW = [[TREELINE, LAND.trees]];

  const groundVisible = () => screenY(-HORIZON + 170, 0.8) < H + 40;

  function drawLand() {
    drawHillRow(FAR_ROW, 0.86, -330, HORIZON + 6);
    drawHillRow(HILL_ROW, 0.92, -120, HORIZON + 4);
    drawHillRow(TREE_ROW, 1, 0, HORIZON + 2);
    if (eye.zoom === 1) {
      drawLayer(backLayer, paintGround);
      return;
    }
    inWorld(1);
    paintGround();
    ctx.restore();
  }

  function drawFront() {
    if (eye.zoom === 1) {
      drawLayer(frontLayer, paintFront);
      return;
    }
    inWorld(1);
    paintFront();
    ctx.restore();
  }

  /** Rumput, jalan, halaman menara, dan kampung di belakang menara. */
  function paintGround() {
    const half = W / 2 / eye.zoom + 20;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-half, HORIZON, half * 2, 3000 / eye.zoom);
    ctx.clip(); // jalan berhenti di cakrawala
    rect(-half, HORIZON, half * 2, 3000 / eye.zoom, LAND.grass);
    const long = half * 2.4;
    for (let i = 0; i < 2; i++) {
      const edge = i ? 0 : 3;
      const color = i ? LAND.road : LAND.roadEdge;
      const near = ROAD - ROAD_HALF - edge;
      const far = ROAD + ROAD_HALF + edge;
      flat(-long, long, near, far, color);
      flat(near, far, -long, long, color);
    }
    ctx.restore();
    box(ctx, -BASE / 2 - 22, BASE / 2 + 22, -BASE / 2 - 22, BASE / 2 + 22, -5, 5, '#d9cbb6', '#b9a892', '#f3e8d6');
    drawVillage(false);
  }

  const paintFront = () => drawVillage(true);

  function drawVillage(front) {
    const half = W / 2 / eye.zoom + 60;
    rough = eye.zoom < 0.35;
    for (let i = 0; i < VILLAGE.length; i++) {
      const item = VILLAGE[i];
      if (item[2] > 20 !== front || Math.abs(item[1]) > half) continue;
      ctx.save();
      ctx.translate(item[1], item[2]);
      item[0](i);
      ctx.restore();
    }
  }

  /* ---------- Simpanan gambar ----------
     Kampung dan lantai yang sudah terpasang jarang berubah, jadi digambar sekali ke canvas kecil lalu ditempel. */

  const makeLayer = () => ({ canvas: null, ctx: null, scale: 0 });
  const backLayer = makeLayer();
  const frontLayer = makeLayer();
  const LAYER_TOP = HORIZON - 62;
  const LAYER_HEIGHT = 520;

  /** Siapkan canvas simpanan. Semua fungsi gambar memakai ctx, jadi ctx dialihkan sebentar selama melukis. */
  function paintInto(store, w, h, left, top, scale, paint) {
    if (!store.canvas) {
      store.canvas = document.createElement('canvas');
      store.ctx = store.canvas.getContext('2d');
    }
    const width = Math.ceil(w * scale);
    const height = Math.ceil(h * scale);
    const target = store.ctx;
    if (store.canvas.width !== width || store.canvas.height !== height) {
      store.canvas.width = width;
      store.canvas.height = height;
    } else {
      target.setTransform(1, 0, 0, 1, 0, 0);
      target.clearRect(0, 0, width, height);
    }
    target.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
    const main = ctx;
    ctx = target;
    paint();
    ctx = main;
    store.scale = scale;
  }

  /** Tempel simpanan di posisi dunia (left, top), dibulatkan ke piksel layar supaya tetap tajam. */
  function paste(store, left, top, width = store.canvas.width, height = store.canvas.height) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, Math.round((W / 2 + left) * store.scale), Math.round((screenY(0, 1) + top) * store.scale));
    ctx.drawImage(store.canvas, 0, 0, width, height, 0, 0, width, height);
    ctx.restore();
  }

  function drawLayer(layer, paint) {
    const scale = canvas.width / W;
    if (layer.scale !== scale) paintInto(layer, W, LAYER_HEIGHT, -W / 2, LAYER_TOP, scale, paint);
    paste(layer, -W / 2, LAYER_TOP);
  }

  const SPRITES = 48;
  const SPRITE_W = 2 * BASE * ISO_X + 34;
  const SPRITE_H = 2 * BASE * ISO_Y + FLOOR + 36;
  const sprites = Array.from({ length: SPRITES }, () => Object.assign(makeLayer(), { id: 0, phase: 0, detail: 0, skin: null, left: 0, top: 0, width: 0, height: 0 }));
  const job = { floor: null, time: 0, detail: 0 };
  const paintFloor = () => skin.block(ctx, job.floor, 0, job.time, job.detail);

  /** Gambar satu lantai yang sudah terpasang, dari simpanan bila gambarnya belum berubah. */
  function drawFloor(floor, y, time, detail) {
    const sprite = sprites[floor.level % SPRITES];
    const scale = canvas.width / W;
    const phase = skin.phase(floor, time);
    if (sprite.id !== floor.id || sprite.phase !== phase || sprite.detail !== detail || sprite.skin !== skin || sprite.scale !== scale) {
      sprite.id = floor.id;
      sprite.phase = phase;
      sprite.detail = detail;
      sprite.skin = skin;
      sprite.left = (floor.x0 - floor.z1) * ISO_X - 16;
      sprite.top = (floor.x0 + floor.z0) * ISO_Y - FLOOR - 18;
      // Hanya bagian yang terisi yang ditempel. Lantai sempit jadi jauh lebih ringan.
      const reach = floor.x1 - floor.x0 + floor.z1 - floor.z0;
      sprite.width = Math.min(Math.ceil(SPRITE_W * scale), Math.ceil((reach * ISO_X + 34) * scale));
      sprite.height = Math.min(Math.ceil(SPRITE_H * scale), Math.ceil((reach * ISO_Y + FLOOR + 36) * scale));
      job.floor = floor;
      job.time = time;
      job.detail = detail;
      paintInto(sprite, SPRITE_W, SPRITE_H, sprite.left, sprite.top, scale, paintFloor);
      // Satu piksel tambahan di bawah menutup celah pembulatan antar lantai.
      sprite.ctx.setTransform(1, 0, 0, 1, 0, 0);
      sprite.ctx.globalCompositeOperation = 'destination-over';
      sprite.ctx.drawImage(sprite.canvas, 0, 1);
      sprite.ctx.globalCompositeOperation = 'source-over';
    }
    if (eye.zoom === 1) paste(sprite, sprite.left, sprite.top - y, sprite.width, sprite.height);
    else ctx.drawImage(sprite.canvas, 0, 0, sprite.width, sprite.height, sprite.left, sprite.top - y, sprite.width / scale, sprite.height / scale);
  }

  /* ---------- Gambar: menara ---------- */

  function drawTower(time) {
    const detail = eye.zoom > 0.5 ? 1 : 0;
    // Dari sangat jauh, beberapa lantai digambar sebagai satu balok.
    const step = Math.max(1, Math.floor(2.4 / (FLOOR * eye.zoom)));
    const bottom = Math.max(0, Math.floor((eye.height - (H - eye.top) / eye.zoom) / FLOOR) - 4);
    const dip = thud > 0 && !reducedMotion ? Math.sin(thud * Math.PI) * 4 : 0;
    for (let i = bottom - (bottom % step); i < count; i += step) {
      const y = i * FLOOR - (count - i < 5 ? (dip * (5 - count + i)) / 4 : 0);
      if (step > 1) {
        ctx.save();
        ctx.translate(0, -y);
        ctx.scale(1, step);
        ctx.translate(0, y);
        skin.block(ctx, floors[i], y, time, 0);
        ctx.restore();
      } else {
        const wanted = i === count - 1 ? detail * 2 : detail;
        if (wanted) drawFloor(floors[i], y, time, wanted);
        else skin.block(ctx, floors[i], y, time, 0);
      }
    }
  }

  function drawPieces(behind, time, lag) {
    for (const piece of pieces) {
      if (!piece.on || piece.behind !== behind) continue;
      const midX = ((piece.x0 + piece.x1 - piece.z0 - piece.z1) / 2) * ISO_X;
      const midY = ((piece.x0 + piece.x1 + piece.z0 + piece.z1) / 2) * ISO_Y - FLOOR / 2;
      ctx.save();
      ctx.translate(midX + piece.sx - piece.vx * lag, midY - piece.y + piece.vy * lag);
      ctx.rotate(piece.turn - piece.spin * lag);
      ctx.translate(-midX, -midY);
      skin.block(ctx, piece, 0, time, 2);
      ctx.restore();
    }
  }

  function drawPops() {
    for (const pop of pops) {
      if (!pop.on || pop.index >= count) continue;
      const floor = floors[pop.index];
      const t = clamp(pop.age / POP_TIME, 0, 1);
      const y = pop.index * FLOOR;
      if (pop.power) drawRings(floor, y, t, pop.power);
      skin.pop(ctx, floor, y, t, pop.seed, pop.power);
    }
  }

  /** Bingkai yang melebar dari lantai yang pas. Kombo tinggi memberi dua bingkai. */
  function drawRings(floor, y, t, power) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineJoin = 'round';
    for (let i = 0; i < (power >= GROW_FROM ? 2 : 1); i++) {
      const age = clamp(t * 1.5 - i * 0.22, 0, 1);
      if (age <= 0 || age >= 1) continue;
      const out = (reducedMotion ? 10 : 4 + 34 * (1 - (1 - age) ** 2)) + i * 3;
      ctx.lineWidth = 5.5 * (1 - age);
      topPath(ctx, floor.x0 - out, floor.x1 + out, floor.z0 - out, floor.z1 + out, y);
      ctx.stroke();
    }
    if (t > 0.2) return;
    ctx.globalAlpha = (reducedMotion ? 0.3 : 0.75) * (1 - t / 0.2);
    box(ctx, floor.x0, floor.x1, floor.z0, floor.z1, y, FLOOR, '#ffffff', '#ffffff', '#ffffff');
    ctx.globalAlpha = 1;
  }

  /** Bayangan lantai yang bergerak di permukaan menara, membantu membaca posisinya. */
  function drawShade() {
    const below = topFloor();
    const x0 = Math.max(below.x0, moving.x0);
    const x1 = Math.min(below.x1, moving.x1);
    const z0 = Math.max(below.z0, moving.z0);
    const z1 = Math.min(below.z1, moving.z1);
    if (x1 <= x0 || z1 <= z0) return;
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = INK;
    topPath(ctx, x0, x1, z0, z1, count * FLOOR);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawCrown(time) {
    const drop = reducedMotion ? 1 : clamp((endClock - FALL_TIME) / 0.35, 0, 1);
    ctx.save();
    ctx.globalAlpha = drop;
    ctx.translate(0, -60 * (1 - drop) * (1 - drop));
    skin.crown(ctx, topFloor(), count * FLOOR, time);
    ctx.restore();
  }

  /* ---------- Gambar: tulisan ---------- */

  /** Pasang font berukuran size, dibesarkan bila canvas sedang kecil. Mengembalikan ukurannya. */
  function setFont(weight, size, family) {
    const cssScale = canvas.width / Math.min(window.devicePixelRatio || 1, 2) / W;
    const fitted = Math.max(size, MIN_TEXT / cssScale);
    ctx.font = weight + fitted + 'px ' + family;
    return fitted;
  }

  function writeText(text, x, y, color) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = DEEP;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function drawTexts() {
    ctx.save();
    ctx.textAlign = 'center';
    setFont('', 64, DISPLAY);
    writeText(String(count - 1), W / 2, 86, '#ffffff');
    setFont('700 ', 17, BODY);
    if (count <= 2 && !ending) writeText(keyboard.matches ? HELP_KEYBOARD : HELP_TOUCH, W / 2, 116, '#ffffff');
    else writeText('lantai', W / 2, 114, '#ffffff');
    for (const note of notes) {
      if (!note.on) continue;
      const t = note.age / note.span;
      ctx.globalAlpha = Math.min(1, (1 - t) * 4);
      const long = note.span > 1;
      const y = long ? 166 : 258 - (reducedMotion ? 12 : 24 * (1 - (1 - t) ** 3));
      const size = setFont('', long ? 26 : 30, DISPLAY);
      writeText(note.text, W / 2, y, long ? '#ffffff' : COIN);
      setFont('700 ', 17, BODY);
      writeText(note.small, W / 2, y + size * 0.85, '#ffffff');
    }
    ctx.restore();
  }

  /* ---------- Gambar: satu frame ---------- */

  /** blend: posisi di antara langkah sebelumnya (0) dan langkah terakhir (1). */
  function render(time, blend = 1) {
    const behind = 1 - blend;
    const idle = shell.state === 'ready';
    const now = idle && !reducedMotion ? time : clock;
    aimCamera(behind);
    if (!ending && !idle) placeSlab(moving.offset + (moving.lastOffset - moving.offset) * behind);
    if (idle) placeSlab(0);

    drawSky();
    drawStars();
    drawSights();
    drawClouds();
    if (groundVisible()) drawLand();
    if (skin.ambient) skin.ambient(ctx, W, H, now, eye.height);

    inWorld(1);
    drawPieces(true, now, behind / 60);
    drawTower(now);
    if (!ending) drawShade();
    ctx.restore();
    if (screenY(0, 1) < H + 60) drawFront();

    inWorld(1);
    if (!ending) {
      if (moving.age < 0.25 || !idle) skin.carry(ctx, moving, count * FLOOR, now);
      skin.block(ctx, moving, count * FLOOR, now, 2);
    } else if (crowned) {
      drawCrown(now);
    }
    drawPops();
    drawPieces(false, now, behind / 60);
    ctx.restore();
    if (!idle) drawTexts();
  }

  /* ---------- Input ---------- */

  /** Satu tekanan, satu tindakan. */
  function press() {
    if (shell.state !== 'playing') return;
    if (!ending) drop();
    else if (endClock > SKIP_AFTER) endRound();
  }

  shell.onKey((code, info) => {
    if (code !== 'Space' && code !== 'Enter' && code !== 'NumpadEnter') return false;
    if (!info.repeat) press();
    return true;
  });

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    press();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  shell.loop(update, render);
  /* ---------- AI ---------- */

  // Menekan saat lantai hampir sejajar. Bedanya dengan mesin: waktu tekannya selalu meleset sedikit.
  const brain = { clock: 0, level: 0, error: 0, pass: 0 };

  shell.bot((dt, ai) => {
    if (clock < brain.clock) brain.level = 0;
    brain.clock = clock;
    if (ending) return;
    if (brain.level !== moving.level) {
      brain.level = moving.level;
      const spread = 0.182 - 0.165 * ai.skill; // detik
      brain.error = (ai.rand() + ai.rand() + ai.rand() - 1.5) * 2 * spread;
      brain.pass = ai.rand() < (1 - ai.skill) * 0.5 ? 1 : 0; // ragu, tunggu lewat sekali lagi
    }
    const speed = (moving.offset - moving.lastOffset) / dt;
    if (!speed) return;
    const left = -moving.offset / speed; // detik sampai sejajar, negatif bila sudah lewat
    if (left > brain.error || left < brain.error - 0.05) return;
    if (brain.pass-- > 0) brain.error = brain.error < 0 ? -brain.error : brain.error;
    else press();
  });

  shell.ready();
})();
