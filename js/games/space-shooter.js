/* Space Shooter: tahan gelombang musuh dengan tiga nyawa. Semua gambar dibuat dengan kode di canvas.
   Pesawat, tembakan, dan ledakannya digambar oleh skin di js/skins/space-shooter.js. */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;
  const flairIn = (min, max) => min + flair() * (max - min);

  const Supis = window.Supis;
  const { sound, reducedMotion } = Supis;

  /* ---------- Pengaturan ---------- */

  const ID = 'space-shooter';
  const W = 480;
  const H = 640;

  const MAX_LIVES = 3;
  const SAFE_TIME = 2; // detik kebal setelah kena
  const DEATH_TIME = 1.1;
  const BANNER_TIME = 1.7;

  const SHIP = { speed: 330, r: 10, minX: 24, maxX: W - 24, minY: 380, maxY: H - 38, startY: H - 80 };
  const EASE_FROM = 0.5; // tombol arah mulai dari separuh kecepatan, jadi ketukan singkat bisa menggeser sedikit
  const EASE_TIME = 0.1;
  const FIRE_EVERY = 0.17;
  const SHOTS_PER_SOUND = 3;
  const SHOT_SPEED = 620;
  const SPREAD_TIME = 8;
  const SPREAD_ANGLE = 0.2;

  // r: radius kena peluru (longgar), body: radius tabrakan dengan pesawat (lebih kecil dari gambarnya)
  const ENEMIES = {
    drifter: { r: 19, body: 13, hp: 1, speed: 62, sway: 16, swayRate: 1.6, points: 10, drop: 1 },
    zigzag: { r: 17, body: 11, hp: 1, speed: 112, sway: 78, swayRate: 3.1, points: 20, drop: 1 },
    gunner: { r: 28, body: 21, hp: 5, speed: 46, sway: 46, swayRate: 0.8, points: 50, drop: 3 },
  };
  const GUNNER_SLOW_Y = 130; // setelah titik ini penembak melambat
  const GUNNER_LAST_SHOT_Y = 360; // jangan menembak dari jarak terlalu dekat
  const CLEAN_BONUS = 50;
  const FULL_LIFE_BONUS = 50;
  const POWER_SPEED = 88;

  const POWER_LABEL = { spread: 'Tembakan tiga', shield: 'Perisai', life: 'Nyawa +1' };
  const WAVE_TIPS = {
    2: 'Ada yang terbang zigzag',
    3: 'Awas, yang besar bisa menembak',
  };

  const HELP_KEYBOARD = 'Panah untuk terbang, tahan Spasi';
  const HELP_TOUCH = 'Seret pesawat, tembak otomatis';
  const keyboard = window.matchMedia('(hover: hover) and (pointer: fine)');

  // Ukuran huruf terkecil di layar (piksel CSS), supaya tetap terbaca saat canvas kecil.
  const MIN_TEXT = 12;
  const MIN_TITLE = 18;

  const MOVE_KEYS = {
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0],
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
  };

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

  const GAME = token('--game');
  const DEEP = token('--game-deep');
  const CORAL = token('--coral');
  const NIGHT = mix(DEEP, '#08072a', 0.68);
  const COLOR = {
    night: NIGHT,
    planet: mix(NIGHT, GAME, 0.16),
    planetBand: mix(NIGHT, GAME, 0.26),
    stars: [mix(NIGHT, GAME, 0.85), mix(NIGHT, '#ffffff', 0.5), '#ffffff'],
    hull: '#ffffff',
    hullShade: '#c9c9f7',
    wing: GAME,
    glass: token('--aqua'),
    coin: token('--coin'),
    coral: CORAL,
    coralDeep: mix(CORAL, '#3a0a24', 0.45),
    coralSoft: mix(CORAL, '#ffffff', 0.72),
    dark: mix(NIGHT, '#000000', 0.25),
  };
  const DISPLAY = '"Bungee", "Arial Black", sans-serif';
  const BODY = '"Lexend", system-ui, sans-serif';

  /* ---------- Bentuk siap pakai ---------- */

  /** Poligon dari daftar koordinat datar [x, y, x, y, ...]. */
  function poly(points) {
    const path = new Path2D();
    path.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
    path.closePath();
    return path;
  }

  const SHAPE = {
    shield: poly([0, -32, 28, -16, 28, 16, 0, 32, -28, 16, -28, -16]),
    drifter: poly([-20, -8, -10, -16, 10, -16, 20, -8, 12, 6, 0, 18, -12, 6]),
    drifterVisor: poly([-11, -8, 11, -8, 6, 0, -6, 0]),
    zigzag: poly([0, 20, 6, 0, 19, -14, 5, -9, 0, -17, -5, -9, -19, -14, -6, 0]),
    zigzagCore: poly([0, 8, 4, -2, 0, -9, -4, -2]),
    gunner: poly([-12, -26, 12, -26, 28, -12, 28, 10, 16, 24, -16, 24, -28, 10, -28, -12]),
    gunnerPlate: poly([-9, -19, 9, -19, 20, -9, 20, 6, 12, 16, -12, 16, -20, 6, -20, -9]),
    gunnerBarrel: poly([-6, 14, 6, 14, 5, 32, -5, 32]),
    spread: poly([0, -10, 3.5, -4, 3, 8, -3, 8, -3.5, -4]),
    bolt: poly([0, -8, 6, 0, 0, 8, -6, 0]),
    capsule: poly([-10, -16, 10, -16, 16, -10, 16, 10, 10, 16, -10, 16, -16, 10, -16, -10]),
    iconShield: poly([0, -9, 8, -6, 7, 3, 0, 9, -7, 3, -8, -6]),
    iconLife: poly([-3, -8, 3, -8, 3, -3, 8, -3, 8, 3, 3, 3, 3, 8, -3, 8, -3, 3, -8, 3, -8, -3, -3, -3]),
    chip: poly([0, -5, 4, 4, -4, 3]),
  };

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

  function anyActive(pool) {
    for (const item of pool) if (item.on) return true;
    return false;
  }

  const shots = makePool(60, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  const bolts = makePool(40, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  const enemies = makePool(40, () => ({ type: '', def: null, x: 0, y: 0, lastX: 0, lastY: 0, baseX: 0, sway: 0, phase: 0, speed: 0, hp: 0, flash: 0, reload: 0 }));
  const powers = makePool(4, () => ({ kind: '', x: 0, y: 0 }));
  const blasts = makePool(10, () => ({ x: 0, y: 0, age: 0, seed: 0, big: false })); // ledakan milik skin
  const chips = makePool(reducedMotion ? 24 : 130, () => ({ x: 0, y: 0, vx: 0, vy: 0, size: 1, spin: 0, angle: 0, life: 0, span: 1, color: '' }));
  const notes = makePool(6, () => ({ x: 0, y: 0, text: '', life: 0 }));

  const stars = Array.from({ length: 54 }, (_, i) => {
    const layer = i % 9 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
    return { x: Math.random() * W, y: Math.random() * H, layer, size: 1.8 + layer, speed: 12 + layer * 20 };
  });

  /* ---------- Keadaan permainan ---------- */

  const ship = { x: 0, y: 0, lastX: 0, lastY: 0, tilt: 0, pushX: 0, pushY: 0, push: 0 };
  const drag = { id: null, lastX: 0, lastY: 0, dx: 0, dy: 0 };
  let score, lives, wave, clock;
  let safe, dying, spread, shielded;
  let cooldown, shotCount, fireQueued;
  let queue, waveTime, banner, clean, dropIn;
  let shake, shakeX, shakeY, lastBoom, planetY;

  // Skin hanya mengubah gambar. trail menyimpan posisi pesawat beberapa langkah terakhir untuk jejaknya.
  let skin = Supis.skins.data(ID);
  const trail = { size: skin.trace.size, x: new Float32Array(skin.trace.size), y: new Float32Array(skin.trace.size), atX: new Float32Array(skin.trace.size), atY: new Float32Array(skin.trace.size), head: 0 };

  const between = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const near = (a, b, distance) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y) < distance * distance;

  const shell = Supis.mount({
    id: ID,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'best', label: 'Rekor', value: Supis.scores.text(ID) },
      { id: 'lives', label: 'Nyawa', value: MAX_LIVES },
      { id: 'wave', label: 'Gelombang', value: 1 },
    ],
    pausable: true,
    onStart() {
      wearSkin();
      reset();
      startWave(1);
    },
    onReady() {
      wearSkin();
      reset();
    },
    onPause: endDrag,
  });
  const view = Supis.canvas(shell.stage, W, H, 'Arena Space Shooter');
  const { canvas, ctx } = view;

  function wearSkin() {
    skin = Supis.skins.data(ID);
  }
  document.addEventListener('supis:skin', wearSkin);

  function reset() {
    for (const pool of [shots, bolts, enemies, powers, chips, notes, blasts]) clearPool(pool);
    ship.x = W / 2;
    ship.y = SHIP.startY;
    ship.lastX = ship.x;
    ship.lastY = ship.y;
    ship.tilt = 0;
    trail.atX.fill(ship.x);
    trail.atY.fill(ship.y);
    score = 0;
    lives = MAX_LIVES;
    wave = 1;
    clock = 0;
    safe = 0;
    dying = 0;
    spread = 0;
    shielded = false;
    cooldown = 0;
    shotCount = 0;
    fireQueued = false;
    queue = [];
    waveTime = 0;
    banner = 0;
    clean = true;
    dropIn = 5;
    shake = 0;
    shakeX = 0;
    shakeY = 0;
    lastBoom = -1;
    planetY = 150;
    endDrag();
    shell.setHud('best', Supis.scores.text(ID));
    showHud();
  }

  function showHud() {
    shell.setHud('score', score);
    shell.setHud('lives', lives);
    shell.setHud('wave', wave);
  }

  function addScore(points) {
    score += points;
    shell.setHud('score', score);
  }

  /* ---------- Gelombang ---------- */

  /** Berapa musuh tiap jenis dan secepat apa. Naik pelan dan ada batasnya. */
  function waveSetup(n) {
    return {
      drifters: Math.min(14, 5 + n),
      zigzags: n < 2 ? 0 : Math.min(12, n + 1),
      gunners: n < 3 ? 0 : Math.min(6, Math.floor((n - 1) / 2)),
      gap: Math.max(0.6, 1.45 - n * 0.09),
      speed: Math.min(1.7, 0.94 + n * 0.06),
    };
  }

  /** Pecah jumlah musuh menjadi rombongan kecil. */
  function groupUp(type, total, maxSize) {
    const groups = [];
    while (total > 0) {
      const size = Math.min(total, 1 + Math.floor(Math.random() * maxSize));
      groups.push({ type, size });
      total -= size;
    }
    return groups;
  }

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  /** Jadwal muncul: [{ at, type, x, phase }] urut waktu. */
  function buildQueue(n) {
    const setup = waveSetup(n);
    const groups = shuffle([
      ...groupUp('drifter', setup.drifters, n < 2 ? 1 : 3),
      ...groupUp('zigzag', setup.zigzags, n < 4 ? 2 : 3),
      ...groupUp('gunner', setup.gunners, 1),
    ]);
    const list = [];
    let at = 0;
    let lastX = W / 2;
    for (const { type, size } of groups) {
      let x = between(90, W - 90);
      if (Math.abs(x - lastX) < 70) x = x < W / 2 ? x + 130 : x - 130;
      lastX = x;
      const phase = Math.random() * Math.PI * 2;
      for (let i = 0; i < size; i++) {
        // Drifter terbang berjajar miring, zigzag beriringan satu jalur.
        const column = type === 'drifter' ? clamp(x + (i - (size - 1) / 2) * 62, 40, W - 40) : x;
        list.push({ at: at + i * (type === 'zigzag' ? 0.32 : 0.16), type, x: column, phase });
      }
      at += setup.gap + (size - 1) * 0.35;
    }
    return list.sort((a, b) => b.at - a.at); // diambil dari belakang
  }

  function startWave(n) {
    wave = n;
    waveTime = 0;
    banner = BANNER_TIME;
    clean = true;
    queue = buildQueue(n);
    shell.setHud('wave', wave);
    if (n > 1) sound.play('levelup');
  }

  function spawn(entry) {
    const enemy = take(enemies);
    if (!enemy) return;
    const def = ENEMIES[entry.type];
    enemy.type = entry.type;
    enemy.def = def;
    enemy.sway = def.sway;
    enemy.baseX = clamp(entry.x, def.r + def.sway, W - def.r - def.sway);
    enemy.phase = entry.phase;
    enemy.x = enemy.baseX + Math.sin(enemy.phase) * enemy.sway;
    enemy.y = -34;
    enemy.lastX = enemy.x;
    enemy.lastY = enemy.y;
    enemy.speed = def.speed * waveSetup(wave).speed;
    enemy.hp = entry.type === 'gunner' ? Math.min(8, def.hp + Math.floor(wave / 5)) : def.hp;
    enemy.flash = 0;
    enemy.reload = between(1.2, 2);
  }

  function updateWave(dt) {
    if (banner > 0) {
      banner -= dt;
      return;
    }
    waveTime += dt;
    while (queue.length && queue[queue.length - 1].at <= waveTime) spawn(queue.pop());
    if (queue.length || anyActive(enemies) || dying) return;
    if (clean) {
      addScore(CLEAN_BONUS);
      addNote(W / 2, 250, 'Bersih! +' + CLEAN_BONUS);
    }
    startWave(wave + 1);
  }

  /* ---------- Pesawat ---------- */

  function endDrag() {
    drag.id = null;
    drag.dx = 0;
    drag.dy = 0;
  }

  function moveShip(dt) {
    let mx = 0;
    let my = 0;
    for (const code in MOVE_KEYS) {
      if (!shell.keys.has(code)) continue;
      mx += MOVE_KEYS[code][0];
      my += MOVE_KEYS[code][1];
    }
    mx = Math.sign(mx);
    my = Math.sign(my);
    if (mx !== ship.pushX || my !== ship.pushY) ship.push = EASE_FROM; // arah baru: mulai pelan lagi
    ship.pushX = mx;
    ship.pushY = my;
    const step = (SHIP.speed * ship.push * dt) / (mx && my ? Math.SQRT2 : 1);
    ship.push = Math.min(1, ship.push + ((1 - EASE_FROM) * dt) / EASE_TIME);
    ship.x = clamp(ship.x + mx * step + drag.dx, SHIP.minX, SHIP.maxX);
    ship.y = clamp(ship.y + my * step + drag.dy, SHIP.minY, SHIP.maxY);
    drag.dx = 0;
    drag.dy = 0;
    const lean = clamp((ship.x - ship.lastX) / (SHIP.speed * dt), -1, 1);
    ship.tilt += (lean - ship.tilt) * 0.18;
  }

  function shoot(angle) {
    const shot = take(shots);
    if (!shot) return;
    shot.x = ship.x + Math.sin(angle) * 14;
    shot.y = ship.y - 22;
    shot.vx = Math.sin(angle) * SHOT_SPEED;
    shot.vy = -Math.cos(angle) * SHOT_SPEED;
  }

  function fireGuns(dt) {
    cooldown -= dt;
    const wants = fireQueued || drag.id !== null || shell.keys.has('Space');
    if (!wants || cooldown > 0) return;
    fireQueued = false;
    cooldown = FIRE_EVERY;
    shoot(0);
    if (spread > 0) {
      shoot(-SPREAD_ANGLE);
      shoot(SPREAD_ANGLE);
    }
    if (shotCount++ % SHOTS_PER_SOUND === 0) sound.play('shoot');
  }

  function hurtShip() {
    if (safe > 0 || dying) return;
    clearPool(bolts); // beri ruang bernapas
    safe = SAFE_TIME;
    if (shielded) {
      shielded = false;
      safe = 1;
      burst(ship.x, ship.y, COLOR.glass, 10);
      sound.play('shieldBreak');
      return;
    }
    lives--;
    shell.setHud('lives', lives);
    shake = 0.35;
    sound.buzz(lives > 0 ? 40 : 120);
    if (lives > 0) {
      burst(ship.x, ship.y, skin.sparks[0], 10);
      sound.play('hurt');
      return;
    }
    dying = DEATH_TIME;
    endDrag();
    burst(ship.x, ship.y, skin.sparks[0], 22);
    burst(ship.x, ship.y, skin.sparks[1], 16);
    sound.play('bigExplode');
  }

  function endRound() {
    shell.finish({
      result: 'over',
      title: 'Game Over',
      message: 'Skor ' + score + ', bertahan sampai gelombang ' + wave + '.',
      score,
    });
    shell.setHud('best', Supis.scores.text(ID));
  }

  /* ---------- Musuh ---------- */

  function gunnerFire(enemy) {
    const aim = clamp(Math.atan2(ship.x - enemy.x, ship.y - enemy.y), -0.7, 0.7);
    const speed = Math.min(240, 150 + wave * 7);
    const fan = wave >= 8 ? 1 : 0; // gelombang tinggi: tiga peluru
    for (let i = -fan; i <= fan; i++) {
      const bolt = take(bolts);
      if (!bolt) return;
      bolt.x = enemy.x;
      bolt.y = enemy.y + 30;
      bolt.vx = Math.sin(aim + i * 0.26) * speed;
      bolt.vy = Math.cos(aim + i * 0.26) * speed;
    }
  }

  function updateEnemies(dt) {
    for (const enemy of enemies) {
      if (!enemy.on) continue;
      const { def } = enemy;
      enemy.lastX = enemy.x;
      enemy.lastY = enemy.y;
      const slow = enemy.type === 'gunner' && enemy.y > GUNNER_SLOW_Y ? 0.6 : 1;
      enemy.y += enemy.speed * slow * dt;
      enemy.phase += def.swayRate * dt;
      enemy.x = enemy.baseX + Math.sin(enemy.phase) * enemy.sway;
      enemy.flash = Math.max(0, enemy.flash - dt);

      if (enemy.type === 'gunner' && enemy.y > 20 && enemy.y < GUNNER_LAST_SHOT_Y && !dying) {
        enemy.reload -= dt;
        if (enemy.reload <= 0) {
          gunnerFire(enemy);
          sound.play('enemyShoot');
          enemy.reload = Math.max(1.3, 2.4 - wave * 0.08);
        }
      }

      if (enemy.y > H + 34) {
        // Lolos ke bawah: nyawa tidak berkurang, tapi tidak dapat poin dan bonus bersih hangus.
        enemy.on = false;
        clean = false;
      } else if (!dying && safe <= 0 && near(enemy, ship, def.body + SHIP.r)) {
        hurtShip();
        destroy(enemy, false);
      }
    }
  }

  function destroy(enemy, scored) {
    enemy.on = false;
    const big = enemy.type === 'gunner';
    burst(enemy.x, enemy.y, COLOR.coral, big ? 18 : 9);
    if (big) {
      burst(enemy.x, enemy.y, COLOR.coin, 8);
      shake = Math.max(shake, 0.16);
    }
    if (!scored) return;
    addBlast(enemy.x, enemy.y, big);
    addScore(enemy.def.points);
    if (clock - lastBoom > 0.12) {
      sound.play('explode', big ? 0.7 : flairIn(0.9, 1.15));
      if (skin.boom) sound.play(skin.boom, flairIn(0.92, 1.1));
      lastBoom = clock;
    }
    dropIn -= enemy.def.drop;
    if (dropIn <= 0) dropPower(enemy);
  }

  function updateShots(dt) {
    for (const shot of shots) {
      if (!shot.on) continue;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (shot.y < -12 || shot.x < -12 || shot.x > W + 12) {
        shot.on = false;
        continue;
      }
      for (const enemy of enemies) {
        if (!enemy.on || enemy.y < -14 || !near(shot, enemy, enemy.def.r + 3)) continue;
        shot.on = false;
        enemy.hp--;
        if (enemy.hp <= 0) {
          destroy(enemy, true);
        } else {
          enemy.flash = 0.08;
          sound.play('tap');
        }
        break;
      }
    }
  }

  function updateBolts(dt) {
    for (const bolt of bolts) {
      if (!bolt.on) continue;
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      if (bolt.y > H + 12 || bolt.x < -12 || bolt.x > W + 12) bolt.on = false;
      else if (!dying && safe <= 0 && near(bolt, ship, SHIP.r + 4)) hurtShip();
    }
  }

  /* ---------- Bonus ---------- */

  function dropPower(enemy) {
    const power = take(powers);
    if (!power) return;
    dropIn = 11 + Math.floor(Math.random() * 5);
    power.x = clamp(enemy.x, 30, W - 30);
    power.y = enemy.y;
    if (lives < MAX_LIVES && Math.random() < 0.45) power.kind = 'life';
    else if (wave === 1 || shielded) power.kind = 'spread';
    else power.kind = Math.random() < 0.5 ? 'spread' : 'shield';
  }

  function collect(power) {
    power.on = false;
    let label = POWER_LABEL[power.kind];
    if (power.kind === 'spread') spread = SPREAD_TIME;
    if (power.kind === 'shield') shielded = true;
    if (power.kind === 'life') {
      if (lives < MAX_LIVES) {
        lives++;
        shell.setHud('lives', lives);
      } else {
        addScore(FULL_LIFE_BONUS);
        label = 'Nyawa penuh +' + FULL_LIFE_BONUS;
      }
    }
    addNote(power.x, power.y - 30, label);
    sound.play('powerup');
  }

  function updatePowers(dt) {
    for (const power of powers) {
      if (!power.on) continue;
      power.y += POWER_SPEED * dt;
      if (power.y > H + 20) power.on = false;
      else if (!dying && near(power, ship, 38)) collect(power);
    }
  }

  /* ---------- Efek ---------- */

  function burst(x, y, color, count) {
    if (reducedMotion) count = 3;
    for (let i = 0; i < count; i++) {
      const chip = take(chips);
      if (!chip) return;
      const angle = flair() * Math.PI * 2;
      const speed = flairIn(30, 190) * (reducedMotion ? 0.3 : 1);
      chip.x = x;
      chip.y = y;
      chip.vx = Math.cos(angle) * speed;
      chip.vy = Math.sin(angle) * speed;
      chip.angle = angle;
      chip.spin = flairIn(-7, 7);
      chip.size = flairIn(1.1, 2.4);
      chip.span = flairIn(0.4, 0.8);
      chip.life = chip.span;
      chip.color = color;
    }
  }

  function addBlast(x, y, big) {
    const blast = skin.blast && take(blasts);
    if (!blast) return;
    blast.x = x;
    blast.y = y;
    blast.age = 0;
    blast.seed = Math.floor(flair() * 1000);
    blast.big = big;
  }

  function followShip() {
    trail.head = (trail.head + 1) % trail.size;
    trail.atX[trail.head] = ship.x;
    trail.atY[trail.head] = ship.y;
  }

  function addNote(x, y, text) {
    const note = take(notes);
    if (!note) return;
    note.x = clamp(x, 80, W - 80);
    note.y = y;
    note.text = text;
    note.life = 1.3;
  }

  function updateEffects(dt) {
    for (const chip of chips) {
      if (!chip.on) continue;
      chip.life -= dt;
      if (chip.life <= 0) chip.on = false;
      chip.x += chip.vx * dt;
      chip.y += chip.vy * dt;
      chip.angle += chip.spin * dt;
    }
    for (const blast of blasts) {
      if (!blast.on) continue;
      blast.age += dt;
      if (!skin.blast || blast.age >= skin.blastTime) blast.on = false;
    }
    for (const note of notes) {
      if (!note.on) continue;
      note.life -= dt;
      if (note.life <= 0) note.on = false;
      if (!reducedMotion) note.y -= 24 * dt;
    }
    shake = Math.max(0, shake - dt);
    const power = reducedMotion ? 0 : shake * 14;
    shakeX = flairIn(-power, power);
    shakeY = flairIn(-power, power);
  }

  const pace = reducedMotion ? 0.35 : 1;

  function updateSky(dt) {
    for (const star of stars) {
      star.y += star.speed * pace * dt;
      if (star.y > H + 3) {
        star.y = -3;
        star.x = flair() * W;
      }
    }
    planetY += 5 * pace * dt;
    if (planetY > H + 170) planetY = -170;
  }

  /* ---------- Satu langkah permainan ---------- */

  function update(dt) {
    clock += dt;
    ship.lastX = ship.x;
    ship.lastY = ship.y;
    updateSky(dt);
    updateEffects(dt);
    if (dying) {
      dying -= dt;
      if (dying <= 0) {
        endRound();
        return;
      }
    } else {
      safe = Math.max(0, safe - dt);
      spread = Math.max(0, spread - dt);
      moveShip(dt);
      fireGuns(dt);
    }
    followShip();
    updateWave(dt);
    updateEnemies(dt);
    updateShots(dt);
    updateBolts(dt);
    updatePowers(dt);
  }

  /* ---------- Gambar ----------
     lag: berapa detik gambar tertinggal dari langkah terakhir (0 sampai 1/60). Benda digambar di posisinya saat itu,
     supaya gerakan tetap mulus di layar 90 atau 120 Hz. */

  const blended = (now, last, behind) => now + (last - now) * behind;

  function fill(path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  function drawSky(lag) {
    ctx.fillStyle = COLOR.night;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(392, planetY);
    ctx.fillStyle = COLOR.planet;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.clip();
    ctx.rotate(-0.35);
    ctx.fillStyle = COLOR.planetBand;
    ctx.fillRect(-130, -34, 260, 20);
    ctx.fillRect(-130, 4, 260, 42);
    ctx.restore();
    for (const star of stars) {
      ctx.fillStyle = COLOR.stars[star.layer];
      ctx.fillRect(star.x, star.y - star.speed * pace * lag, star.size, star.size);
    }
  }

  /** Titik nol sudah di pesawat. Jejaknya tertinggal di tempat lama pesawat dan hanyut ke bawah. */
  function drawTrail(time) {
    if (!skin.trail) return;
    for (let i = 0; i < trail.size; i++) {
      const at = (trail.head - i + trail.size) % trail.size;
      trail.x[i] = trail.atX[at] - ship.x;
      trail.y[i] = Math.max(0, trail.atY[at] - ship.y + (skin.trace.flow * i) / 60);
    }
    skin.trail(ctx, trail, time);
  }

  function drawBlasts(lag) {
    for (const blast of blasts) {
      if (!blast.on || !skin.blast) continue;
      ctx.save();
      ctx.translate(blast.x, blast.y);
      skin.blast(ctx, clamp((blast.age - lag) / skin.blastTime, 0, 1), blast.seed, blast.big);
      ctx.restore();
    }
  }

  function drawShip(time, behind) {
    if (dying || (shell.state === 'over' && lives <= 0)) return;
    // Kebal: berkedip, atau cukup transparan bila gerakan dikurangi.
    const faded = safe > 0 && (reducedMotion || Math.floor(clock * 9) % 2 === 0);
    ctx.save();
    ctx.translate(blended(ship.x, ship.lastX, behind), blended(ship.y, ship.lastY, behind));
    if (faded) ctx.globalAlpha = 0.35;
    drawTrail(time);
    ctx.save();
    ctx.transform(1 - Math.abs(ship.tilt) * 0.18, ship.tilt * 0.12, 0, 1, 0, 0);
    skin.ship(ctx, time);
    ctx.restore();
    if (shielded) {
      ctx.strokeStyle = COLOR.glass;
      ctx.lineWidth = 3;
      ctx.stroke(SHAPE.shield);
    }
    if (spread > 0) {
      ctx.fillStyle = COLOR.dark;
      ctx.fillRect(-20, 36, 40, 5);
      ctx.fillStyle = COLOR.coin;
      ctx.fillRect(-20, 36, (40 * spread) / SPREAD_TIME, 5);
    }
    ctx.restore();
  }

  function drawEnemy(type, x, y, hp, flash) {
    const main = flash > 0 ? COLOR.hull : COLOR.coral;
    ctx.save();
    ctx.translate(x, y);
    if (type === 'drifter') {
      fill(SHAPE.drifter, main);
      fill(SHAPE.drifterVisor, COLOR.dark);
    } else if (type === 'zigzag') {
      fill(SHAPE.zigzag, main);
      fill(SHAPE.zigzagCore, COLOR.coralSoft);
    } else {
      fill(SHAPE.gunnerBarrel, COLOR.coralSoft);
      fill(SHAPE.gunner, main);
      fill(SHAPE.gunnerPlate, COLOR.coralDeep);
      // Sisa daya tahan sebagai lampu kecil
      const width = hp * 6 - 2;
      ctx.fillStyle = COLOR.coralSoft;
      for (let i = 0; i < hp; i++) ctx.fillRect(-width / 2 + i * 6, -5, 4, 9);
    }
    ctx.restore();
  }

  function drawPower(power, lag) {
    ctx.save();
    ctx.translate(power.x, power.y - POWER_SPEED * lag);
    fill(SHAPE.capsule, COLOR.hull);
    if (power.kind === 'shield') fill(SHAPE.iconShield, COLOR.wing);
    if (power.kind === 'life') fill(SHAPE.iconLife, COLOR.coral);
    if (power.kind === 'spread') {
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.translate(i * 6, Math.abs(i) * 2);
        ctx.rotate(i * 0.35);
        ctx.scale(0.85, 0.85);
        fill(SHAPE.spread, COLOR.dark);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawShots(time, lag) {
    for (let i = 0; i < shots.length; i++) {
      const shot = shots[i];
      if (!shot.on) continue;
      ctx.save();
      ctx.translate(shot.x - shot.vx * lag, shot.y - shot.vy * lag);
      ctx.rotate(Math.atan2(shot.vx, -shot.vy));
      skin.shot(ctx, time, i);
      ctx.restore();
    }
  }

  function drawBolts(lag) {
    ctx.fillStyle = COLOR.coralSoft;
    for (const bolt of bolts) {
      if (!bolt.on) continue;
      ctx.save();
      ctx.translate(bolt.x - bolt.vx * lag, bolt.y - bolt.vy * lag);
      ctx.fill(SHAPE.bolt);
      ctx.restore();
    }
  }

  function drawChips(lag) {
    for (const chip of chips) {
      if (!chip.on) continue;
      const size = chip.size * (chip.life / chip.span);
      ctx.save();
      ctx.translate(chip.x - chip.vx * lag, chip.y - chip.vy * lag);
      ctx.rotate(chip.angle);
      ctx.scale(size, size);
      fill(SHAPE.chip, chip.color);
      ctx.restore();
    }
  }

  /** Pasang font berukuran size, dibesarkan bila canvas sedang kecil. Mengembalikan ukurannya. */
  function setFont(weight, size, family, minCss) {
    const cssScale = canvas.width / Math.min(window.devicePixelRatio || 1, 2) / W;
    const fitted = Math.max(size, minCss / cssScale);
    ctx.font = weight + fitted + 'px ' + family;
    return fitted;
  }

  /** Tulis teks di tengah x, dipecah menjadi beberapa baris bila terlalu lebar, dan tidak keluar dari canvas. */
  function writeLines(text, x, y, lineHeight) {
    let line = '';
    for (const word of text.split(' ')) {
      const longer = line ? line + ' ' + word : word;
      if (line && ctx.measureText(longer).width > W - 24) {
        writeLine(line, x, y);
        y += lineHeight;
        line = word;
      } else {
        line = longer;
      }
    }
    writeLine(line, x, y);
  }

  function writeLine(line, x, y) {
    const half = Math.min(W / 2, ctx.measureText(line).width / 2 + 8);
    ctx.fillText(line, clamp(x, half, W - half), y, W - 16);
  }

  function drawBanner() {
    ctx.globalAlpha = Math.min(1, banner * 4, (BANNER_TIME - banner) * 6);
    setFont('', 36, DISPLAY, MIN_TITLE);
    writeLine('Gelombang ' + wave, W / 2, 200);
    const tip = wave === 1 ? (keyboard.matches ? HELP_KEYBOARD : HELP_TOUCH) : WAVE_TIPS[wave];
    if (!tip) return;
    const size = setFont('500 ', 17, BODY, MIN_TEXT);
    ctx.fillStyle = COLOR.hullShade;
    writeLines(tip, W / 2, 208 + size * 1.2, size * 1.3);
  }

  function drawTexts(lag) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOR.hull;
    setFont('600 ', 16, BODY, MIN_TEXT);
    for (const note of notes) {
      if (!note.on) continue;
      ctx.globalAlpha = Math.min(1, note.life * 2.5);
      writeLine(note.text, note.x, note.y + (reducedMotion ? 0 : 24 * lag));
    }
    if (banner > 0) drawBanner();
    ctx.restore();
  }

  /** Barisan contoh musuh di belakang layar Start. */
  function drawIdleFormation() {
    drawEnemy('drifter', 90, 92, 1, 0);
    drawEnemy('zigzag', 165, 60, 1, 0);
    drawEnemy('gunner', 240, 84, 5, 0);
    drawEnemy('zigzag', 315, 60, 1, 0);
    drawEnemy('drifter', 390, 92, 1, 0);
  }

  /** blend: posisi di antara langkah sebelumnya (0) dan langkah terakhir (1). */
  function render(time, blend = 1) {
    const behind = 1 - blend;
    const lag = behind / 60;
    drawSky(lag);
    ctx.save();
    ctx.translate(shakeX, shakeY);
    if (shell.state === 'ready') drawIdleFormation();
    for (const power of powers) if (power.on) drawPower(power, lag);
    drawBlasts(lag); // di bawah musuh dan pelurunya, supaya keduanya tetap terbaca
    drawShots(clock, lag);
    for (const enemy of enemies) {
      if (enemy.on) drawEnemy(enemy.type, blended(enemy.x, enemy.lastX, behind), blended(enemy.y, enemy.lastY, behind), enemy.hp, enemy.flash);
    }
    drawShip(shell.state === 'ready' ? time : clock, behind);
    drawBolts(lag);
    drawChips(lag);
    ctx.restore();
    drawTexts(lag);
  }

  /* ---------- Input ---------- */

  shell.onKey((code, info) => {
    if (code === 'Space') {
      if (!info.repeat) fireQueued = true; // ketukan singkat tetap menembak sekali
      return true;
    }
    return code in MOVE_KEYS;
  });

  shell.touchControls([
    { code: 'ArrowLeft', label: 'Kiri', icon: 'left' },
    { code: 'Space', label: 'Tembak', icon: 'fire' },
    { code: 'ArrowRight', label: 'Kanan', icon: 'right' },
  ], 'row');

  // Seret: pesawat mengikuti pergeseran jari, bukan posisinya, jadi tidak melompat dan tidak tertutup.
  function startDrag(event) {
    if (shell.state !== 'playing' || dying || drag.id !== null) return;
    const at = view.toLogical(event);
    drag.id = event.pointerId;
    drag.lastX = at.x;
    drag.lastY = at.y;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (err) {
      /* pointer sudah dilepas */
    }
  }

  /** Satu banding satu di HP. Di tablet pesawat bergerak lebih jauh dari jari, supaya tidak perlu sapuan panjang. */
  function dragGain() {
    return clamp(canvas.clientWidth / 400, 1, 1.5);
  }

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 0) startDrag(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    // Jari yang masih menempel sejak sebelum jeda, atau jari kedua saat jari pertama diangkat, langsung mengambil alih.
    if (drag.id === null && event.buttons === 1) startDrag(event);
    if (event.pointerId !== drag.id) return;
    const at = view.toLogical(event);
    const gain = event.pointerType === 'mouse' ? 1 : dragGain();
    drag.dx += (at.x - drag.lastX) * gain;
    drag.dy += (at.y - drag.lastY) * gain;
    drag.lastX = at.x;
    drag.lastY = at.y;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (event) => {
      if (event.pointerId === drag.id) drag.id = null;
    });
  }
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /* ---------- AI ----------
     Beberapa kali per detik pilot membandingkan sembilan arah: seberapa dekat ke bahaya sebentar lagi, dan seberapa pas ke sasaran.
     every: jeda berpikir (detik). look: sejauh apa bahaya diperkirakan (detik). miss: bidikan meleset (piksel).
     blind: peluang lengah. trigger: baru menembak bila sasaran sedekat ini (piksel). */
  const BRAIN = {
    easy: { every: 0.4, look: 0.3, miss: 64, blind: 0.4, trigger: 46 },
    medium: { every: 0.28, look: 0.55, miss: 56, blind: 0.22, trigger: 60 },
    hard: { every: 0.08, look: 1, miss: 6, blind: 0, trigger: W },
  };
  const brain = { wait: 0, prey: null, miss: 0 };

  /** Letak musuh t detik lagi, mengikuti ayunannya. */
  const swayTo = (enemy, t) => enemy.baseX + Math.sin(enemy.phase + enemy.def.swayRate * t) * enemy.sway;

  function threat(mx, my, look) {
    let sum = 0;
    const pace = SHIP.speed / (mx && my ? Math.SQRT2 : 1);
    for (let t = 0.06; t <= look; t += 0.08) {
      const x = clamp(ship.x + mx * pace * t, SHIP.minX, SHIP.maxX);
      const y = clamp(ship.y + my * pace * t, SHIP.minY, SHIP.maxY);
      const close = (ax, ay, reach) => {
        const room = Math.hypot(ax - x, ay - y) - reach;
        if (room < 24) sum += (room < 0 ? 60 : 24 - room) * (1.3 - t);
      };
      for (const enemy of enemies) if (enemy.on) close(swayTo(enemy, t), enemy.y + enemy.speed * t, enemy.def.body + SHIP.r);
      for (const bolt of bolts) if (bolt.on) close(bolt.x + bolt.vx * t, bolt.y + bolt.vy * t, SHIP.r + 4);
    }
    return sum;
  }

  /** Musuh yang paling mendesak dan masih sempat ditembak. */
  function choosePrey() {
    let best = null;
    let bestWorth = -Infinity;
    for (const enemy of enemies) {
      if (!enemy.on || enemy.y > ship.y - 30) continue;
      const worth = enemy.y - Math.abs(enemy.x - ship.x) * 0.9 + (enemy === brain.prey ? 40 : 0);
      if (worth > bestWorth) [best, bestWorth] = [enemy, worth];
    }
    return best;
  }

  shell.bot((dt, ai) => {
    const mind = BRAIN[ai.level];
    if (!clock) Object.assign(brain, { wait: 0, prey: null, miss: 0 }); // ronde baru
    if ((brain.wait -= dt) > 0) return;
    brain.wait = mind.every;

    const prey = choosePrey();
    if (prey !== brain.prey) {
      brain.prey = prey;
      brain.miss = (ai.rand() + ai.rand() - 1) * mind.miss;
    }
    ai.hold('Space', Boolean(prey) && Math.abs(prey.x - ship.x) < mind.trigger);
    const goal = { x: W / 2, y: SHIP.startY };
    if (prey) goal.x = swayTo(prey, (ship.y - prey.y) / (SHOT_SPEED + prey.speed) + mind.every / 2) + brain.miss;
    for (const power of powers) if (power.on && power.y > 120) Object.assign(goal, { x: power.x, y: Math.max(SHIP.minY + 40, power.y) });

    const look = ai.rand() < mind.blind ? 0 : mind.look;
    let best = [0, 0];
    let bestCost = Infinity;
    for (let mx = -1; mx <= 1; mx++) {
      for (let my = -1; my <= 1; my++) {
        const reach = SHIP.speed * Math.min(0.12, mind.every);
        const cost = threat(mx, my, look) * 4 + Math.abs(ship.x + mx * reach - goal.x) + Math.abs(ship.y + my * reach - goal.y) * 0.5;
        if (cost < bestCost) [best, bestCost] = [[mx, my], cost];
      }
    }
    ai.hold('ArrowLeft', best[0] < 0);
    ai.hold('ArrowRight', best[0] > 0);
    ai.hold('ArrowUp', best[1] < 0);
    ai.hold('ArrowDown', best[1] > 0);
  });

  shell.loop(update, render);
  shell.ready();
})();
