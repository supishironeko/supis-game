/* Flappy Bird Clone: burung layang-layang terbang di antara tiang kertas bergaris.
   Di antarmuka tiangnya disebut "pipa". Semua gambar dibuat dengan kode di canvas.
   Gambar burungnya ada di js/skins/flappy-bird.js. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { sound, reducedMotion } = Supis;

  /* ---------- Pengaturan ---------- */

  const ID = 'flappy-bird';
  const W = 400;
  const H = 600;
  const GROUND_Y = 524;

  const GRAVITY = 1350;
  const FLAP_SPEED = -400;
  const MAX_FALL = 520;

  const BIRD_X = 112;
  const BIRD_R = 11; // lebih kecil dari gambarnya supaya senggolan tipis masih selamat
  const START_Y = 250;

  const PIPE_W = 62;
  const PIPE_SPACING = 220;
  const FIRST_PIPE_X = W + 120;
  const EDGE_MARGIN = 54; // jarak celah dari langit-langit dan tanah
  const MAX_SHIFT = 165; // beda tinggi terbesar antara dua celah berurutan, selalu terkejar

  const FLASH_TIME = 0.14;
  const LAND_TIME = 0.45;

  /** Kesulitan naik pelan mengikuti skor, lalu berhenti di batasnya. */
  const gapFor = (points) => Math.max(138, 178 - points * 1.2);
  const speedFor = (points) => Math.min(184, 128 + points * 1.6);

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

  const SKY = token('--game');
  const DEEP = token('--game-deep');
  const INK = token('--ink');
  const CORAL = token('--coral');
  const COLOR = {
    sky: SKY,
    skyMid: mix(SKY, '#ffffff', 0.2),
    skyLow: mix(SKY, '#ffffff', 0.42),
    cloud: mix(SKY, '#ffffff', 0.84),
    hillFar: mix(SKY, DEEP, 0.32),
    hillNear: mix(SKY, DEEP, 0.7),
    ground: token('--carpet'),
    groundTop: token('--aqua'),
    groundMark: mix(token('--carpet'), token('--aqua'), 0.1),
    ink: INK,
    paper: '#fff6e6',
    coral: CORAL,
    coin: token('--coin'),
  };
  const DISPLAY = '"Bungee", "Arial Black", sans-serif';
  const BODY = '"Lexend", system-ui, sans-serif';

  // Ukuran huruf terkecil di layar (piksel CSS), supaya tetap terbaca saat canvas kecil.
  const MIN_HINT = 13;
  const MIN_SCORE = 24;

  const keyboard = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Bentuk siap pakai ---------- */

  function cloudPath(scale) {
    const path = new Path2D();
    const puff = (x, y, r) => {
      path.moveTo((x + r) * scale, y * scale);
      path.arc(x * scale, y * scale, r * scale, 0, Math.PI * 2);
    };
    puff(-26, 2, 14);
    puff(-6, -8, 21);
    puff(20, 0, 16);
    path.rect(-26 * scale, 2 * scale, 46 * scale, 14 * scale);
    return path;
  }

  /** Satu petak bukit selebar W yang ujungnya menyambung. */
  function hillPath(base, height, waves, shift) {
    const path = new Path2D();
    path.moveTo(0, GROUND_Y);
    for (let x = 0; x <= W; x += 8) {
      const turn = (x / W) * Math.PI * 2;
      path.lineTo(x, base - height * (0.5 + 0.35 * Math.sin(turn * waves + shift) + 0.15 * Math.sin(turn * (waves + 1))));
    }
    path.lineTo(W + 1, GROUND_Y);
    path.closePath();
    return path;
  }

  function shape(draw) {
    const path = new Path2D();
    draw(path);
    return path;
  }

  const CLOUDS = [cloudPath(1), cloudPath(1.5)];
  const HILL_FAR = hillPath(GROUND_Y - 20, 110, 1, 1);
  const HILL_NEAR = hillPath(GROUND_Y, 72, 2, 3.4);

  const KITE = shape((p) => {
    p.moveTo(0, -17);
    p.lineTo(12, -3);
    p.lineTo(0, 17);
    p.lineTo(-12, -3);
    p.closePath();
  });

  // Alur miring di tanah, diulang tiap 40 piksel
  const FURROW = shape((p) => {
    p.moveTo(16, 9);
    p.lineTo(34, 9);
    p.lineTo(-34, H - GROUND_Y);
    p.lineTo(-52, H - GROUND_Y);
    p.closePath();
  });

  /* ---------- Keadaan permainan ---------- */

  // phase: 'wait' (melayang menunggu kepakan pertama), 'fly', 'fall' (sudah menabrak)
  let phase, hint;
  let birdY, birdV, tilt, wingTime;
  let score, travelled, clock, flash, landed;
  let lastStep, lastRise; // perpindahan pada langkah terakhir, untuk memperhalus gambar di antara dua langkah

  const pipes = Array.from({ length: 4 }, () => ({ x: 0, center: 0, gap: 0, passed: false }));
  const clouds = [
    { x: 40, y: 92, size: 0, speed: 0.1 },
    { x: 210, y: 170, size: 1, speed: 0.16 },
    { x: 380, y: 64, size: 1, speed: 0.16 },
    { x: 470, y: 232, size: 0, speed: 0.1 },
  ];
  const CLOUD_LOOP = W + 160;

  /* Bahan gambar untuk skin, dipakai ulang tiap frame. Keterangannya ada di js/skins/flappy-bird.js.
     blown: jarak tempuh burung terhadap udara. Saat menunggu angin tetap berembus, jadi jejaknya tidak menumpuk. */
  const TRAIL_STEPS = 120;
  const WIND = 2; // piksel per langkah
  const past = { x: new Float32Array(TRAIL_STEPS), y: new Float32Array(TRAIL_STEPS) };
  const pose = {
    tilt: 0, beat: 0, time: 0, tick: 0, backX: new Float32Array(TRAIL_STEPS), backY: new Float32Array(TRAIL_STEPS),
    flaps: Array.from({ length: 6 }, () => ({ id: 0, age: 99, x: 0, y: 0, fromX: 0, fromY: 0 })),
  };
  let blown, flapCount;
  let skin;

  const wearSkin = () => (skin = Supis.skins.data(ID));

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const shell = Supis.mount({
    id: ID,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'best', label: 'Rekor', value: Supis.scores.text(ID) },
    ],
    pausable: true,
    onStart: reset,
    onReady: reset,
    onResume() {
      // Setelah jeda, tunggu kepakan dulu supaya tidak langsung jatuh.
      if (phase !== 'fly') return;
      phase = 'wait';
      hint = hintText('melanjutkan');
    },
  });
  const { canvas, ctx } = Supis.canvas(shell.stage, W, H, 'Arena Flappy Bird Clone');

  function hintText(purpose) {
    return (keyboard.matches ? 'Tekan Spasi atau klik' : 'Ketuk') + ' untuk ' + purpose;
  }

  function reset() {
    wearSkin();
    phase = 'wait';
    hint = hintText('terbang');
    birdY = START_Y;
    birdV = 0;
    tilt = 0;
    wingTime = 1;
    score = 0;
    travelled = 0;
    clock = 0;
    flash = 0;
    landed = 0;
    lastStep = 0;
    lastRise = 0;
    blown = 0;
    flapCount = 0;
    pose.tick = 0;
    for (const flap of pose.flaps) flap.age = 99;
    for (let i = 0; i < TRAIL_STEPS; i++) {
      past.x[i] = -i * WIND;
      past.y[i] = birdY;
    }
    let center = START_Y;
    pipes.forEach((pipe, index) => {
      placePipe(pipe, FIRST_PIPE_X + index * PIPE_SPACING, center, index);
      center = pipe.center;
    });
    shell.setHud('score', 0);
    shell.setHud('best', Supis.scores.text(ID));
  }

  /* ---------- Pipa ---------- */

  /** order: urutan pipa sejak mulai, dipakai untuk menentukan lebar celah. */
  function placePipe(pipe, x, previousCenter, order) {
    pipe.x = x;
    pipe.gap = gapFor(order);
    pipe.passed = false;
    const reach = order < 3 ? 80 : MAX_SHIFT; // pembukaan yang santai
    const top = EDGE_MARGIN + pipe.gap / 2;
    const bottom = GROUND_Y - EDGE_MARGIN - pipe.gap / 2;
    const low = Math.max(top, previousCenter - reach);
    const high = Math.min(bottom, previousCenter + reach);
    pipe.center = low + Math.random() * (high - low);
  }

  function lastPipe() {
    let last = pipes[0];
    for (const pipe of pipes) if (pipe.x > last.x) last = pipe;
    return last;
  }

  function hitsPipe(pipe) {
    const nearX = clamp(BIRD_X, pipe.x, pipe.x + PIPE_W);
    const dx = BIRD_X - nearX;
    if (dx * dx >= BIRD_R * BIRD_R) return false;
    const room = Math.sqrt(BIRD_R * BIRD_R - dx * dx);
    return birdY - room < pipe.center - pipe.gap / 2 || birdY + room > pipe.center + pipe.gap / 2;
  }

  function updatePipes(step) {
    for (const pipe of pipes) {
      pipe.x -= step;
      if (!pipe.passed && pipe.x + PIPE_W < BIRD_X - BIRD_R) {
        pipe.passed = true;
        addPoint();
      }
      if (pipe.x < -PIPE_W - 8) {
        const last = lastPipe();
        // Tiga pipa lain sudah ada di depan, jadi urutannya skor + 3.
        placePipe(pipe, last.x + PIPE_SPACING, last.center, score + 3);
      }
    }
  }

  function addPoint() {
    score++;
    shell.setHud('score', score);
    sound.play(score % 10 === 0 ? 'levelup' : 'score');
  }

  /* ---------- Burung ---------- */

  function flap() {
    if (phase === 'fall') return;
    phase = 'fly';
    birdV = FLAP_SPEED;
    wingTime = 0;
    markFlap();
    sound.play('flap', skin.flapPitch || 1);
    if (skin.flapSound) sound.play(skin.flapSound);
  }

  function markFlap() {
    const flap = pose.flaps[flapCount % pose.flaps.length];
    flap.id = flapCount++;
    flap.age = 0;
    flap.fromX = blown;
    flap.fromY = birdY;
  }

  function moveBird(dt) {
    birdV = Math.min(MAX_FALL, birdV + GRAVITY * dt);
    birdY += birdV * dt;
    if (birdY < BIRD_R + 4) {
      birdY = BIRD_R + 4; // langit-langit hanya menahan
      birdV = Math.max(0, birdV);
    }
    const target = birdV < 0 ? -0.42 : clamp((birdV - 120) / 330, 0, 1) * 1.25;
    tilt += (target - tilt) * (birdV < 0 ? 0.3 : 0.12);
  }

  function crash() {
    phase = 'fall';
    flash = FLASH_TIME;
    if (birdV < 0) birdV = 0;
    sound.play('hit');
    sound.buzz(60);
    if (birdY < GROUND_Y - 90) sound.play('fall');
  }

  /* ---------- Satu langkah permainan ---------- */

  function update(dt) {
    clock += dt;
    wingTime += dt;
    flash = Math.max(0, flash - dt);
    lastStep = 0;
    const fromY = birdY;
    move(dt);
    lastRise = birdY - fromY;
    trackFlight(dt);
  }

  /** Catat lintasan untuk efek skin, yang terbaru di indeks 0. */
  function trackFlight(dt) {
    pose.tick += 1;
    if (phase !== 'fall') blown += lastStep || WIND;
    past.x.copyWithin(1, 0);
    past.y.copyWithin(1, 0);
    past.x[0] = blown;
    past.y[0] = birdY;
    for (const flap of pose.flaps) flap.age += dt;
  }

  function move(dt) {
    if (phase === 'wait') {
      waitForFlap();
    } else if (phase === 'fly') {
      fly(dt);
    } else {
      fall(dt);
    }
  }

  function waitForFlap() {
    tilt *= 0.85;
    if (score || travelled) return; // jeda di tengah jalan: diam di tempat
    if (!reducedMotion) birdY = START_Y + Math.sin(clock * 4) * 6;
    if (wingTime > 0.5) wingTime = 0;
  }

  function fly(dt) {
    const step = speedFor(score) * dt;
    travelled += step;
    lastStep = step;
    moveBird(dt);
    updatePipes(step);
    if (birdY + BIRD_R >= GROUND_Y) {
      crash();
      return;
    }
    for (const pipe of pipes) {
      if (hitsPipe(pipe)) {
        crash();
        return;
      }
    }
  }

  function fall(dt) {
    if (birdY + BIRD_R < GROUND_Y) {
      moveBird(dt);
      return;
    }
    birdY = GROUND_Y - BIRD_R;
    landed += dt;
    if (landed < LAND_TIME) return;
    shell.finish({
      result: 'over',
      title: 'Game Over',
      message: score ? 'Kamu melewati ' + score + ' pipa.' : 'Belum ada pipa yang terlewati. Coba lagi!',
      score,
    });
    shell.setHud('best', Supis.scores.text(ID));
  }

  /* ---------- Gambar ---------- */

  function fill(path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  /** Gambar petak selebar W berulang sesuai jarak tempuh. */
  function drawLoop(path, color, offset) {
    ctx.fillStyle = color;
    ctx.save();
    ctx.translate(-(offset % W), 0);
    ctx.fill(path);
    ctx.translate(W, 0);
    ctx.fill(path);
    ctx.restore();
  }

  function drawSky(travelled) {
    ctx.fillStyle = COLOR.sky;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = COLOR.skyMid;
    ctx.fillRect(0, 210, W, H);
    ctx.fillStyle = COLOR.skyLow;
    ctx.fillRect(0, 340, W, H);
    for (const cloud of clouds) {
      const x = (((cloud.x - travelled * cloud.speed) % CLOUD_LOOP) + CLOUD_LOOP) % CLOUD_LOOP - 80;
      ctx.save();
      ctx.translate(x, cloud.y);
      fill(CLOUDS[cloud.size], COLOR.cloud);
      ctx.restore();
    }
    drawKite(300, 128, travelled * 0.22);
    drawLoop(HILL_FAR, COLOR.hillFar, travelled * 0.2);
    drawLoop(HILL_NEAR, COLOR.hillNear, travelled * 0.4);
  }

  /** Layangan kecil di kejauhan, sengaja pucat supaya tidak dikira rintangan. */
  function drawKite(startX, y, offset) {
    const loop = W * 2;
    const x = (((startX - offset) % loop) + loop) % loop - 60;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.35);
    ctx.strokeStyle = COLOR.cloud;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.quadraticCurveTo(12, 34, 0, 46);
    ctx.quadraticCurveTo(-8, 56, 2, 66);
    ctx.stroke();
    fill(KITE, COLOR.cloud);
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(0, 17);
    ctx.moveTo(-12, -3);
    ctx.lineTo(12, -3);
    ctx.strokeStyle = COLOR.skyMid;
    ctx.stroke();
    ctx.restore();
  }

  function drawGround(travelled) {
    ctx.fillStyle = COLOR.ground;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = COLOR.groundMark;
    ctx.save();
    ctx.translate(-(travelled % 40), GROUND_Y);
    for (let i = 0; i < 14; i++) {
      ctx.fill(FURROW);
      ctx.translate(40, 0);
    }
    ctx.restore();
    ctx.fillStyle = COLOR.groundTop;
    ctx.fillRect(0, GROUND_Y, W, 9);
    ctx.fillStyle = COLOR.ink;
    ctx.fillRect(0, GROUND_Y - 1, W, 3);
  }

  /** Tiang kertas bergaris dengan ujung membulat. dir: -1 menggantung dari atas, 1 berdiri dari tanah. */
  function drawPole(x, tip, dir) {
    const end = dir < 0 ? -12 : GROUND_Y;
    const length = Math.abs(end - tip);
    ctx.save();
    ctx.translate(x, tip);
    ctx.scale(1, dir); // sekarang tiang selalu memanjang ke arah y positif dari ujungnya
    ctx.beginPath();
    ctx.moveTo(1.5, length);
    ctx.lineTo(1.5, 13);
    ctx.quadraticCurveTo(1.5, 1.5, 13, 1.5);
    ctx.lineTo(PIPE_W - 13, 1.5);
    ctx.quadraticCurveTo(PIPE_W - 1.5, 1.5, PIPE_W - 1.5, 13);
    ctx.lineTo(PIPE_W - 1.5, length);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = COLOR.paper;
    ctx.fillRect(0, 0, PIPE_W, length);
    ctx.fillStyle = COLOR.coral;
    ctx.fillRect(0, 0, PIPE_W, 20);
    for (let y = 48; y < length; y += 56) ctx.fillRect(0, y, PIPE_W, 28);
    ctx.fillStyle = COLOR.ink; // sisi gelap, bikin tiang terasa bulat
    ctx.globalAlpha = 0.14;
    ctx.fillRect(PIPE_W - 17, 0, 17, length);
    ctx.restore();
    ctx.strokeStyle = COLOR.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = COLOR.ink; // tali pengikat
    ctx.fillRect(0, 20, PIPE_W, 3);
    ctx.restore();
  }

  function drawPipes(shift) {
    for (const pipe of pipes) {
      const x = pipe.x + shift;
      if (x > W || x < -PIPE_W) continue;
      drawPole(x, pipe.center - pipe.gap / 2, -1);
      drawPole(x, pipe.center + pipe.gap / 2, 1);
    }
  }

  function placeBird(time) {
    // Sayap turun cepat saat mengepak lalu kembali naik.
    pose.beat = wingTime < 0.24 ? Math.sin((wingTime / 0.24) * Math.PI) : 0;
    pose.tilt = tilt;
    pose.time = time;
    if (shell.state === 'ready') pose.tick = time * 60;
    for (let i = 0; i < TRAIL_STEPS; i++) {
      pose.backX[i] = past.x[i] - past.x[0];
      pose.backY[i] = past.y[i] - past.y[0];
    }
    for (const flap of pose.flaps) {
      flap.x = flap.fromX - blown;
      flap.y = flap.fromY - birdY;
    }
  }

  function drawBird(y, time) {
    placeBird(time);
    ctx.save();
    ctx.translate(BIRD_X, y);
    if (skin.trail) skin.trail(ctx, pose);
    skin.draw(ctx, pose);
    ctx.restore();
  }

  /** Pasang font berukuran size, dibesarkan bila perlu, tapi tidak lebih lebar dari canvas. Mengembalikan ukurannya. */
  function setFont(weight, size, family, minCss, text) {
    const cssScale = canvas.width / Math.min(window.devicePixelRatio || 1, 2) / W;
    let fitted = Math.max(size, minCss / cssScale);
    ctx.font = weight + fitted + 'px ' + family;
    const room = (W - 60) / ctx.measureText(text).width;
    if (room < 1) {
      fitted *= room;
      ctx.font = weight + fitted + 'px ' + family;
    }
    return fitted;
  }

  function drawTexts() {
    if (shell.state === 'ready') return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    if (phase === 'wait') {
      const size = setFont('600 ', 18, BODY, MIN_HINT, hint);
      const half = ctx.measureText(hint).width / 2;
      ctx.strokeStyle = COLOR.ink; // garis tebal berujung bulat sebagai latar teks
      ctx.lineWidth = size + 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(W / 2 - half, 350);
      ctx.lineTo(W / 2 + half, 350);
      ctx.stroke();
      ctx.fillStyle = COLOR.paper;
      ctx.fillText(hint, W / 2, 350 + size * 0.34);
    }
    if (phase !== 'wait' || score) {
      const size = setFont('', 46, DISPLAY, MIN_SCORE, score);
      const y = 40 + size * 0.7;
      ctx.strokeStyle = COLOR.ink;
      ctx.lineWidth = size * 0.17;
      ctx.strokeText(score, W / 2, y);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(score, W / 2, y);
    }
    ctx.restore();
  }

  /** blend: posisi di antara langkah sebelumnya (0) dan langkah terakhir (1), supaya mulus di layar 90 atau 120 Hz. */
  function render(time, blend = 1) {
    const idle = shell.state === 'ready';
    const behind = 1 - blend;
    const seen = travelled - lastStep * behind;
    drawSky(seen);
    drawPipes(lastStep * behind);
    drawGround(seen);
    drawBird(idle && !reducedMotion ? birdY + Math.sin(time * 4) * 6 : birdY - lastRise * behind, time);
    if (flash > 0) {
      ctx.save();
      ctx.globalAlpha = (flash / FLASH_TIME) * (reducedMotion ? 0.2 : 0.65);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    drawTexts();
  }

  /* ---------- Input ---------- */

  shell.onKey((code, info) => {
    if (code !== 'Space' && code !== 'ArrowUp' && code !== 'KeyW') return false;
    if (!info.repeat) flap();
    return true;
  });

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state === 'playing' && event.button === 0) flap();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  document.addEventListener('supis:skin', wearSkin);

  /* ---------- AI ----------
     Mengepak saat burung turun melewati garis bidik di celah berikutnya.
     miss: garis bidiknya bisa meleset sejauh ini (piksel) di tiap pipa. rest: jeda terpendek antar kepakan (detik). */
  const BRAIN = {
    easy: { miss: 128, rest: 0.24 },
    medium: { miss: 72, rest: 0.19 },
    hard: { miss: 45, rest: 0.15 },
  };
  const brain = { pipe: null, miss: 0, rest: 0 };

  shell.bot((dt, ai) => {
    const mind = BRAIN[ai.level];
    brain.rest -= dt;
    if (phase === 'wait') {
      brain.pipe = null;
      if (clock > 0.5) flap();
      return;
    }
    if (phase !== 'fly') return;
    let next = null;
    for (const pipe of pipes) {
      if (pipe.x + PIPE_W > BIRD_X - BIRD_R && (!next || pipe.x < next.x)) next = pipe;
    }
    if (next !== brain.pipe) {
      brain.pipe = next;
      brain.miss = (ai.rand() + ai.rand() - 1) * mind.miss;
    }
    if (brain.rest > 0 || birdY < next.center + 27 + brain.miss) return;
    flap();
    brain.rest = mind.rest;
  });

  shell.loop(update, render);
  shell.ready();
})();
