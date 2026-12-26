/* Snake: logika berbasis grid, gambar diinterpolasi antar kotak supaya gerakannya halus.
   Gambar ularnya ada di js/skins/snake.js. */
(function () {
  'use strict';

  const CELL = 24;
  const GRID = 20;
  const SIZE = CELL * GRID;
  const FULL = GRID * GRID;

  const FOOD_POINTS = 10;
  const BONUS_POINTS = 30;
  const BONUS_EVERY = 5; // makanan biasa
  const BONUS_LIFE = 7; // detik
  const BONUS_MIN_FREE = 30; // papan terlalu penuh: tidak ada bonus lagi

  const SLOWEST = 0.15; // detik per langkah
  const FASTEST = 0.075;
  const SPEEDUP = 0.002; // per makanan

  const END_DELAY = 0.55; // jeda singkat supaya pemain melihat tabrakannya

  const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  const KEYS = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };

  const shell = Supis.mount({
    id: 'snake',
    pausable: true,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'best', label: 'Rekor', value: Supis.scores.text('snake') },
      { id: 'length', label: 'Panjang', value: 3 },
    ],
    intro: {
      title: 'Snake',
      text: 'Arahkan ular dengan tombol panah, WASD, atau usapan. Makan apel, jangan menabrak dinding atau badan sendiri.',
    },
    onStart: reset,
    onReady: showIdle,
  });

  const { ctx } = Supis.canvas(shell.stage, SIZE, SIZE, 'Papan Snake berukuran 20 x 20 kotak');

  const styles = getComputedStyle(document.body);
  const token = (name) => styles.getPropertyValue(name).trim();
  const COLOR = {
    tint: token('--game-tint'),
    grass: token('--game'),
    snake: token('--game-deep'),
    dark: token('--game-on'),
    food: token('--coral'),
    coin: token('--coin'),
    coinDeep: token('--coin-deep'),
    white: token('--surface'),
  };

  let cells; // kepala ada di indeks 0
  let oldTail; // kotak yang baru ditinggalkan ekor, null bila ular baru saja memanjang
  let dir;
  let turns; // antrean belokan, maksimal dua
  let food;
  let bonus; // { x, y, left } atau null
  let score;
  let eaten;
  let clock; // waktu sejak langkah terakhir
  let ending; // { left, crashed, report } saat ronde hampir selesai
  let effects;

  // Bahan gambar untuk skin, dipakai ulang tiap frame. Keterangannya ada di js/skins/snake.js.
  const TAIL_STEPS = 80;
  const body = { x: new Float32Array(FULL + 2), y: new Float32Array(FULL + 2), size: 0 };
  const pose = { angle: 0, crashed: false, time: 0, eaten: 0, tick: 0, tailX: new Float32Array(TAIL_STEPS), tailY: new Float32Array(TAIL_STEPS) };
  let skin;

  const wearSkin = () => (skin = Supis.skins.data('snake'));

  function reset() {
    wearSkin();
    // Restart ditekan saat animasi akhir: ronde itu sudah selesai, jadi rekornya tetap dihitung.
    if (ending) Supis.scores.submit('snake', score);
    cells = [{ x: 6, y: 10 }, { x: 5, y: 10 }, { x: 4, y: 10 }];
    oldTail = null;
    dir = DIRS.right;
    turns = [];
    bonus = null;
    score = 0;
    eaten = 0;
    clock = 0;
    ending = null;
    effects = [];
    food = { x: 14, y: 10 };
    pose.eaten = 99;
    pose.tick = 0;
    restTail();
    updateHud();
  }

  /** Papan di balik layar Start: ular diam di atas, tidak tertutup kartu. */
  function showIdle() {
    reset();
    cells = [];
    for (let x = 9; x >= 3; x--) cells.push({ x, y: 2 });
    for (let y = 3; y <= 6; y++) cells.push({ x: 3, y });
    food = { x: 13, y: 2 };
    restTail();
  }

  function updateHud() {
    shell.setHud('score', score);
    shell.setHud('best', Supis.scores.text('snake'));
    shell.setHud('length', cells.length);
  }

  /* ---------- Logika ---------- */

  const same = (a, b) => Boolean(a && b) && a.x === b.x && a.y === b.y;
  const interval = () => Math.max(FASTEST, SLOWEST - eaten * SPEEDUP);

  function turn(name) {
    const next = DIRS[name];
    const last = turns.length ? turns[turns.length - 1] : dir;
    // Dibandingkan dengan belokan terakhir di antrean, jadi putar balik 180 derajat mustahil.
    const sameAxis = (next.x !== 0) === (last.x !== 0);
    if (ending || sameAxis || turns.length >= 2) return;
    turns.push(next);
    Supis.sound.play('turn');
  }

  function freeCell() {
    const taken = new Set(cells.concat(food || [], bonus || []).map((c) => c.y * GRID + c.x));
    const free = [];
    for (let i = 0; i < FULL; i++) if (!taken.has(i)) free.push(i);
    if (!free.length) return null;
    const pick = free[Math.floor(Math.random() * free.length)];
    return { x: pick % GRID, y: Math.floor(pick / GRID) };
  }

  function placeFood() {
    food = null;
    food = freeCell();
    if (!food && bonus) {
      // Satu-satunya kotak kosong sedang ditempati bonus.
      food = { x: bonus.x, y: bonus.y };
      bonus = null;
    }
  }

  function placeBonus() {
    if (bonus || eaten % BONUS_EVERY !== 0 || FULL - cells.length < BONUS_MIN_FREE) return;
    bonus = Object.assign(freeCell(), { left: BONUS_LIFE });
    Supis.sound.play('sparkle');
  }

  function step() {
    if (turns.length) dir = turns.shift();
    const head = { x: cells[0].x + dir.x, y: cells[0].y + dir.y };
    const grows = same(head, food);

    if (head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID) {
      crash('Ularnya menabrak dinding.');
      return;
    }
    // Ekor pergi pada langkah yang sama, jadi kotaknya boleh dimasuki kecuali ular memanjang.
    const solid = grows ? cells : cells.slice(0, -1);
    if (solid.some((cell) => same(cell, head))) {
      crash('Ularnya menabrak badannya sendiri.');
      return;
    }

    cells.unshift(head);
    oldTail = grows ? null : cells.pop();
    if (grows) eatFood(head);
    else if (same(head, bonus)) eatBonus(head);
  }

  function eatFood(at) {
    eaten += 1;
    score += FOOD_POINTS;
    pose.eaten = 0;
    Supis.sound.play('eat', (1 + Math.min(eaten, 40) * 0.015) * (skin.eatPitch || 1)); // nadanya naik seiring panjang ular
    if (skin.eatSound) Supis.sound.play(skin.eatSound);
    celebrate(at, FOOD_POINTS, COLOR.food);
    if (cells.length === FULL) {
      food = null;
      ending = {
        left: END_DELAY,
        crashed: false,
        report: { result: 'win', title: 'Papan penuh!', message: 'Skor kamu ' + score + '. Tidak ada kotak yang tersisa.' },
      };
    } else {
      placeFood();
      placeBonus();
    }
    updateHud();
  }

  function eatBonus(at) {
    score += BONUS_POINTS;
    bonus = null;
    Supis.sound.play('coin');
    celebrate(at, BONUS_POINTS, COLOR.coin);
    updateHud();
  }

  function crash(cause) {
    Supis.sound.play('hit');
    ending = {
      left: END_DELAY,
      crashed: true,
      report: { result: 'over', title: 'Game Over', message: 'Skor kamu ' + score + '. ' + cause },
    };
  }

  function update(dt) {
    updateEffects(dt);
    pose.tick += 1;
    pose.eaten += dt;
    move(dt);
    trackTail();
  }

  function move(dt) {
    if (ending) {
      ending.left -= dt;
      if (ending.left <= 0) {
        shell.finish(Object.assign({ score }, ending.report));
        updateHud();
      }
      return;
    }
    if (bonus) {
      bonus.left -= dt;
      if (bonus.left <= 0) bonus = null;
    }
    clock += dt;
    if (clock >= interval()) {
      clock -= interval();
      step();
    }
  }

  /* ---------- Efek kecil saat makan ---------- */

  function celebrate(at, points, color) {
    if (Supis.reducedMotion) return;
    const x = center(at.x);
    const y = center(at.y);
    effects.push({ text: '+' + points, x, y: y - 14, vx: 0, vy: -34, life: 0.7, left: 0.7 });
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      effects.push({ color, x, y, vx: Math.cos(angle) * 70, vy: Math.sin(angle) * 70, life: 0.35, left: 0.35 });
    }
  }

  function updateEffects(dt) {
    for (const fx of effects) {
      fx.x += fx.vx * dt;
      fx.y += fx.vy * dt;
      fx.left -= dt;
    }
    effects = effects.filter((fx) => fx.left > 0);
  }

  /* ---------- Gambar ---------- */

  const center = (cell) => (cell + 0.5) * CELL;

  const checker = new Path2D();
  for (let i = 0; i < FULL; i++) {
    const x = i % GRID;
    const y = Math.floor(i / GRID);
    if ((x + y) % 2) checker.rect(x * CELL, y * CELL, CELL, CELL);
  }

  // Rumpun rumput sebagai hiasan, letaknya tetap.
  const tufts = new Path2D();
  for (const [x, y] of [[2, 3], [15, 2], [9, 6], [17, 8], [3, 14], [12, 13], [7, 17], [16, 17]]) {
    const cx = center(x);
    const cy = center(y) + 5;
    tufts.moveTo(cx - 2, cy);
    tufts.lineTo(cx - 6, cy - 7);
    tufts.moveTo(cx, cy);
    tufts.lineTo(cx, cy - 10);
    tufts.moveTo(cx + 2, cy);
    tufts.lineTo(cx + 6, cy - 7);
  }

  function circle(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBoard() {
    ctx.fillStyle = COLOR.tint;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = COLOR.grass;
    ctx.globalAlpha = 0.38;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.globalAlpha = 0.16;
    ctx.fill(checker);
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = COLOR.grass;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke(tufts);
    ctx.globalAlpha = 1;
  }

  function pulse(time, speed) {
    return Supis.reducedMotion ? 1 : 1 + Math.sin(time * speed) * 0.06;
  }

  function drawFood(time) {
    if (!food) return;
    ctx.save();
    ctx.translate(center(food.x), center(food.y));
    const scale = 1.12 * pulse(time, 5);
    ctx.scale(scale, scale);
    circle(-3, 1.5, 7.5, COLOR.food);
    circle(3, 1.5, 7.5, COLOR.food);
    circle(-5, -1, 2, COLOR.white);
    ctx.fillStyle = COLOR.snake;
    ctx.beginPath();
    ctx.ellipse(3.5, -8, 4.5, 2.5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBonus(time) {
    if (!bonus) return;
    const x = center(bonus.x);
    const y = center(bonus.y);
    // Cincin yang habis menunjukkan sisa waktu.
    ctx.strokeStyle = COLOR.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + (bonus.left / BONUS_LIFE) * Math.PI * 2);
    ctx.stroke();
    const radius = 10 * pulse(time, 9);
    circle(x, y, radius, COLOR.coinDeep);
    circle(x, y, radius - 2.5, COLOR.coin);
    ctx.fillStyle = COLOR.coinDeep;
    ctx.fillRect(x - 1.5, y - 4, 3, 8);
  }

  const stepProgress = () => (ending || Supis.reducedMotion ? 1 : Math.min(1, clock / interval()));

  /** Letak ujung ekor di satu sumbu. progress 0..1 adalah kemajuan langkah saat ini. */
  function tailAt(axis, progress) {
    const tail = center(cells[cells.length - 1][axis]);
    return oldTail ? tail + (center(oldTail[axis]) - tail) * (1 - progress) : tail;
  }

  /** Catat jejak ekor untuk efek skin, yang terbaru di indeks 0. */
  function trackTail() {
    pose.tailX.copyWithin(1, 0);
    pose.tailY.copyWithin(1, 0);
    pose.tailX[0] = tailAt('x', stepProgress());
    pose.tailY[0] = tailAt('y', stepProgress());
  }

  function restTail() {
    pose.tailX.fill(tailAt('x', 1));
    pose.tailY.fill(tailAt('y', 1));
  }

  /** Titik tengah ular dari kepala ke ekor. */
  function placeBody(progress) {
    const count = cells.length;
    for (let i = 0; i < count; i++) {
      body.x[i] = center(cells[i].x);
      body.y[i] = center(cells[i].y);
    }
    body.size = count;
    if (oldTail) {
      body.x[count] = tailAt('x', progress);
      body.y[count] = tailAt('y', progress);
      body.size += 1;
    }
    body.x[0] = body.x[1] + (body.x[0] - body.x[1]) * progress;
    body.y[0] = body.y[1] + (body.y[0] - body.y[1]) * progress;
  }

  function placeSnake(time) {
    const idle = shell.state === 'ready';
    placeBody(idle ? 1 : stepProgress());
    pose.angle = Math.atan2(cells[0].y - cells[1].y, cells[0].x - cells[1].x);
    pose.crashed = Boolean(ending && ending.crashed);
    pose.time = time;
    if (idle) pose.tick = time * 60;
  }

  function drawSnake(time) {
    ctx.save();
    if (ending && ending.crashed && ending.left > 0 && !Supis.reducedMotion) {
      ctx.translate(Math.sin(time * 70) * 6 * ending.left, 0);
    }
    skin.draw(ctx, body, pose);
    ctx.restore();
  }

  function drawEffects() {
    ctx.font = '700 18px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const fx of effects) {
      ctx.globalAlpha = Math.min(1, (fx.left / fx.life) * 1.5);
      if (fx.text) {
        const y = Math.max(14, fx.y);
        const x = Math.min(SIZE - 20, Math.max(20, fx.x));
        ctx.strokeStyle = COLOR.white;
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.strokeText(fx.text, x, y);
        ctx.fillStyle = COLOR.dark;
        ctx.fillText(fx.text, x, y);
      } else {
        circle(fx.x, fx.y, 3, fx.color);
      }
    }
    ctx.globalAlpha = 1;
  }

  function render(time) {
    lockTouch();
    placeSnake(time);
    drawBoard();
    if (skin.under) skin.under(ctx, body, pose);
    drawFood(time);
    drawBonus(time);
    drawSnake(time);
    drawEffects();
  }

  /* ---------- Input ---------- */

  shell.onKey((code, info) => {
    const name = KEYS[code];
    if (!name) return false;
    if (!info.repeat) turn(name);
    return true;
  });

  /* Usapan: boleh dimulai di mana saja di area game (papan, bingkai, sela tombol, HUD), bahkan dari
     tombol arah, jadi jempol bisa digeser seperti joystick. Belokan pertama cukup 12px, belokan
     berikutnya tanpa mengangkat jari perlu 22px supaya lengkungan jempol tidak terbaca sebagai belokan. */
  const SWIPE_FIRST = 12;
  const SWIPE_NEXT = 22;
  let swipe = null; // { id, x, y, need }

  function readSwipe(event) {
    if (!swipe || event.pointerId !== swipe.id) return;
    if (shell.state !== 'playing') {
      swipe = null;
      return;
    }
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    const long = Math.max(Math.abs(dx), Math.abs(dy));
    const short = Math.min(Math.abs(dx), Math.abs(dy));
    if (long < swipe.need || (short > long * 0.8 && long < swipe.need * 2)) return; // masih terlalu miring, tunggu sebentar
    swipe = { id: swipe.id, x: event.clientX, y: event.clientY, need: SWIPE_NEXT };
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  }

  shell.root.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || event.target.closest('.toolbar')) return;
    const onButton = event.target.closest('.touch-btn');
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, need: onButton ? SWIPE_NEXT : SWIPE_FIRST };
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
  document.addEventListener('supis:account', () => shell.setHud('best', Supis.scores.text('snake')));

  shell.touchControls(
    [
      { code: 'ArrowUp', label: 'Atas', icon: 'up' },
      { code: 'ArrowLeft', label: 'Kiri', icon: 'left' },
      { code: 'ArrowDown', label: 'Bawah', icon: 'down' },
      { code: 'ArrowRight', label: 'Kanan', icon: 'right' },
    ],
    'dpad'
  );

  /* ---------- AI ----------
     Sekali tiap langkah ular: cari jalur terpendek ke makanan, lalu periksa apakah sesudahnya masih ada jalan ke ekor.
     drift: peluang melamun, yaitu lurus terus beberapa langkah. lapse: peluang telat belok satu langkah. look: 0 hanya mengejar, 1 mencari jalur, 2 juga memeriksa ruang. */
  const BRAIN = {
    easy: { drift: 0.42, lapse: 0.14, look: 0 },
    medium: { drift: 0.17, lapse: 0.03, look: 1 },
    hard: { drift: 0.05, lapse: 0.006, look: 2 },
  };
  const brain = { head: null, drift: 0 }; // head: kepala saat terakhir berpikir

  const at = (cell) => cell.y * GRID + cell.x;
  const beside = (cell, name) => ({ x: cell.x + DIRS[name].x, y: cell.y + DIRS[name].y });
  const inside = (cell) => cell.x >= 0 && cell.y >= 0 && cell.x < GRID && cell.y < GRID;

  /** Semua kotak yang bisa dicapai kepala. Kotak badan boleh dilewati bila ekornya sudah pergi saat ular sampai di sana. */
  function explore(snake) {
    const busy = new Int16Array(FULL);
    const steps = new Int16Array(FULL).fill(-1);
    const from = new Int16Array(FULL).fill(-1);
    snake.forEach((cell, i) => (busy[at(cell)] = snake.length - i));
    const line = [snake[0]];
    steps[at(snake[0])] = 0;
    for (const cell of line) {
      for (const name in DIRS) {
        const next = beside(cell, name);
        if (!inside(next) || steps[at(next)] >= 0 || busy[at(next)] > steps[at(cell)] + 1) continue;
        steps[at(next)] = steps[at(cell)] + 1;
        from[at(next)] = at(cell);
        line.push(next);
      }
    }
    return { steps, from, room: line.length };
  }

  /** Jalur dari kepala ke target, kotak pertama lebih dulu. */
  function route(map, target) {
    const way = [];
    for (let i = at(target); map.steps[i] > 0; i = map.from[i]) way.unshift({ x: i % GRID, y: Math.floor(i / GRID) });
    return way;
  }

  const hasExit = (snake) => explore(snake).steps[at(snake[snake.length - 1])] > 0;

  function bestTurn(mind) {
    const head = cells[0];
    const open = Object.keys(DIRS).filter((name) => {
      const next = beside(head, name);
      return inside(next) && !cells.slice(0, -1).some((cell) => same(cell, next));
    });
    if (!open.length) return null;
    if (brain.drift > 0 && open.some((name) => DIRS[name] === dir)) return null;
    const map = explore(cells);
    const worthIt = bonus && map.steps[at(bonus)] > 0 && map.steps[at(bonus)] * interval() < bonus.left - 0.3;
    const target = worthIt ? bonus : food;
    const far = (name) => Math.abs(head.x + DIRS[name].x - target.x) + Math.abs(head.y + DIRS[name].y - target.y);
    if (!mind.look) return open.sort((a, b) => far(a) - far(b))[0];
    const way = map.steps[at(target)] > 0 ? route(map, target) : [];
    const after = way.slice().reverse().concat(cells).slice(0, cells.length + 1);
    if (way.length && (mind.look < 2 || hasExit(after))) return open.find((name) => same(beside(head, name), way[0]));
    // Makanan belum aman: pilih arah yang paling lega, sebisanya masih menyambung ke ekor dan lewat jalan memutar.
    const worth = (name) => {
      const moved = [beside(head, name)].concat(cells.slice(0, -1));
      const next = explore(moved);
      return next.room + (mind.look < 2 ? 0 : (next.steps[at(moved[moved.length - 1])] > 0 ? 1000 : 0) + far(name) * 0.5);
    };
    return open.map((name) => ({ name, value: worth(name) })).sort((a, b) => b.value - a.value)[0].name;
  }

  shell.bot((dt, ai) => {
    if (ending || cells[0] === brain.head || !food) return;
    brain.head = cells[0];
    const mind = BRAIN[ai.level];
    if (cells.length === 3) brain.drift = 0; // ronde baru
    if (ai.rand() < mind.lapse) return;
    if (brain.drift-- <= 0) brain.drift = ai.rand() < mind.drift ? 2 + Math.floor(ai.rand() * 5) : 0;
    const name = bestTurn(mind);
    if (name && DIRS[name] !== dir) turn(name);
  });

  shell.ready();
  shell.loop(update, render);
})();
