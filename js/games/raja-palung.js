/* Raja Palung. Simulasi berjalan dengan langkah tetap, tanpa bergantung pada warna atau bentuk skin. */
(function () {
  'use strict';

  const ID = 'raja-palung';
  const W = 480, H = 680, TOP = 76, BOTTOM = 598;
  const TAU = Math.PI * 2;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const zones = [
    { name: 'Teluk Karang', r: 24, count: 6, goal: 'Lahap ikan', tip: 'Hindari tanda seru', colors: ['#48d8ce', '#128ebe', '#0a416e'] },
    { name: 'Hutan Arus', r: 30, count: 4, target: 'gold', goal: 'Buru ikan emas', tip: 'Lawan arus, kejar mahkota', colors: ['#aeed8b', '#13a696', '#073e5d'] },
    { name: 'Bangkai Kapal', r: 36, count: 12, goal: 'Lahap ikan', tip: 'Keluar dari lingkaran ranjau', colors: ['#6fbeea', '#4b65b9', '#182354'] },
    { name: 'Lembah Lava', r: 44, count: 5, target: 'shark', goal: 'Buru hiu kecil', tip: 'Hindari semburan lava', colors: ['#a76baf', '#572c72', '#c23940'] },
    { name: 'Kota Palung', r: 56, count: 12, goal: 'Lahap ikan', tip: 'Aum untuk menyedot mangsa!', colors: ['#4088a7', '#233571', '#0a1031'] },
  ];
  const monster = zones.length - 1;
  const hunts = [zones[monster], { ...zones[1], count: 5 }, { ...zones[3], count: 6 }];

  class Sea {
    constructor(random = Math.random, effect = () => {}) {
      this.random = random;
      this.effect = effect;
      this.hero = { x: 220, y: 340, dir: 1, tilt: 0, vx: 0, vy: 0, hearts: 3, shield: 0, boost: 0, wait: 0, bite: 0 };
      this.fish = [];
      this.hazards = [];
      this.score = this.eaten = this.combo = this.comboTime = this.time = this.wave = 0;
      this.enter(0);
      // Mangsa langsung bisa dikejar tanpa menunggu mereka berenang dari tepi.
      for (const [x, y, dir] of [[122, 184, 1], [337, 304, -1], [332, 484, -1], [86, 449, 1], [270, 142, -1]]) {
        this.spawn('prey', x, y, dir);
      }
    }

    get zone() { return zones[this.level]; }
    get hunt() { return this.level === monster ? hunts[this.wave % hunts.length] : this.zone; }
    get cooldown() { return this.level === monster ? 3.4 : 2.2; }
    get current() {
      if (this.hunt.target !== 'gold') return 0;
      return Math.sin(this.zoneTime * 0.85) * 98;
    }

    enter(level) {
      this.level = level;
      this.progress = this.zoneTime = 0;
      this.nextPrey = 0.55;
      this.nextShark = 1.7;
      this.nextTarget = 0.1;
      this.nextDanger = 1.8;
      this.hazards.length = 0;
      this.fish = this.fish.filter(f => f.kind !== 'hunter');
      const h = this.hero;
      h.r = this.zone.r;
      if (level > 0) {
        h.hearts = Math.min(3, h.hearts + 1);
        h.shield = 2;
        h.wait = h.boost = 0;
        const bonus = 150 * level;
        this.score += bonus;
        this.effect('grow', h, bonus);
      }
    }

    spawn(kind, x, y, dir) {
      const hunter = kind === 'hunter';
      const shark = kind === 'shark';
      const golden = kind === 'gold';
      const r = hunter ? this.hero.r + 13 : shark ? 32 : golden ? 17 : 11 + this.random() * 3;
      const speed = hunter ? 102 + this.level * 22 : (shark ? 92 : golden ? 112 : 58) + this.random() * 27 + this.level * 6;
      dir = dir || (this.random() < 0.5 ? 1 : -1);
      if (hunter) {
        // Jalur masuk pemangsa terlihat sebelum mereka muncul di tepi layar.
        y = clamp(this.hero.y + this.random() * 80 - 40, TOP + 25, BOTTOM - 25);
      }
      this.fish.push({
        kind, r, speed, dir, seed: this.random() * TAU, warning: hunter ? 0.95 : 0,
        x: x ?? (dir === 1 ? -r : W + r),
        y: y ?? TOP + 35 + this.random() * (BOTTOM - TOP - 70),
      });
    }

    populate(dt) {
      if ((this.nextPrey -= dt) <= 0) {
        if (this.fish.length < 15) this.spawn('prey');
        this.nextPrey = 0.63 - this.level * 0.042;
      }
      if (this.level < monster && (this.nextShark -= dt) <= 0) {
        this.spawn('hunter');
        this.nextShark = 3.7 - this.level * 0.51 + this.random() * 0.7;
      }
      if (this.level !== 0 && (this.nextTarget -= dt) <= 0) {
        this.spawn(this.hunt.target || (this.level === monster ? 'shark' : 'gold'));
        this.nextTarget = this.level === 2 ? 4.8 : 1.35 + this.random() * 0.33;
      }
      if (this.level >= 2 && (this.nextDanger -= dt) <= 0) {
        const h = this.hero;
        // Peringatan tetap di tempat. Ranjau meledak sekali, lava menetap sesaat.
        const endgame = this.level === monster;
        const vent = this.hunt.target === 'shark' || (endgame && this.random() > 0.5);
        const delay = endgame ? 1.45 - Math.min(this.wave, 6) * 0.07 : 1.6;
        const x = clamp(h.x + this.random() * 34 - 17, 36, W - 36);
        this.hazards.push({ x, y: h.y, vent, r: vent ? 39 : 78, timer: delay, delay });
        this.nextDanger = endgame ? Math.max(0.8, 1.92 - 0.19 * this.wave) : 2.6 + this.random();
      }
    }

    drive(dx, dy, dt) {
      const h = this.hero;
      const d = Math.hypot(dx, dy);
      const speed = 238 + 9 * this.level;
      if (h.boost <= 0) {
        const scale = speed / Math.max(d, 1);
        const smooth = 1 - Math.exp(-19 * dt);
        h.vx += (dx * scale - h.vx) * smooth;
        h.vy += (dy * scale - h.vy) * smooth;
      }
      if (Math.abs(h.vx) > 10) h.dir = Math.sign(h.vx);
      h.tilt += (clamp(h.vy / speed, -1, 1) * 0.53 - h.tilt) * 8 * dt;
      const edge = h.r * 0.8;
      h.x = clamp(h.x + (h.vx + this.current) * dt, edge, W - edge);
      h.y = clamp(h.y + h.vy * dt, TOP + edge, BOTTOM - edge);
    }

    dash(dx, dy) {
      const h = this.hero;
      if (h.wait > 0 || h.hearts <= 0) return;
      h.wait = this.cooldown;
      if (this.level === monster) {
        // Mangsa dalam jangkauan aum tersedot ke mulut, bahaya di sekitar langsung padam.
        const nearby = item => Math.hypot(item.x - h.x, item.vent ? 0 : item.y - h.y) <= 158;
        for (const f of this.fish) if (nearby(f)) f.sucked = true;
        this.hazards = this.hazards.filter(item => !nearby(item));
        h.shield = Math.max(0.6, h.shield);
        this.effect('roar', h);
      } else {
        const d = Math.hypot(dx, dy);
        h.boost = 0.2;
        h.shield = Math.max(0.48, h.shield);
        h.vx = (d > 0.15 ? dx / d : h.dir) * 590;
        h.vy = (d > 0.15 ? dy / d : 0) * 590;
        this.effect('dash', h);
      }
    }

    bite(f) {
      const h = this.hero;
      h.bite = 0.18;
      this.combo = this.comboTime > 0 ? Math.min(5, this.combo + 1) : 1;
      this.comboTime = 2;
      this.eaten++;
      const points = (f.kind === 'prey' ? 40 : f.kind === 'gold' ? 85 : 110) + 10 * (this.combo - 1);
      this.score += points;
      this.effect('bite', f, points);
      if (this.hunt.target && f.kind !== this.hunt.target) return;
      this.progress++;
    }

    hurt(source) {
      const h = this.hero;
      if (h.shield > 0 || h.hearts <= 0) return;
      this.combo = this.comboTime = 0;
      h.shield = 1.85;
      h.hearts--;
      this.effect('hurt', source);
    }

    swim(dt) {
      const h = this.hero;
      for (let i = this.fish.length - 1; i >= 0; i--) {
        const f = this.fish[i];
        if (f.warning > 0) {
          f.warning -= dt;
          continue;
        }
        const hunter = f.kind === 'hunter';
        if (f.sucked) {
          f.x += (h.x - f.x) * 12 * dt;
          f.y += (h.y - f.y) * 12 * dt;
        } else {
          f.x += (f.speed * f.dir + this.current * 0.32) * dt;
          const drift = hunter ? clamp(h.y - f.y, -36, 36) : 35 * Math.sin(this.time * 2.6 + f.seed);
          f.y = clamp(f.y + drift * dt, TOP + f.r * 0.6, BOTTOM - f.r * 0.6);
        }
        if (f.x < -2 * f.r || f.x > W + 2 * f.r) {
          this.fish.splice(i, 1);
          continue;
        }
        // Tubuh efektif berupa elips. Ekor, tanduk, dan efek bukan sasaran.
        const reach = (h.r + f.r) * (hunter ? 0.78 : 1.03);
        if ((f.x - h.x) ** 2 + ((f.y - h.y) * 1.32) ** 2 > reach * reach) continue;
        if (hunter) {
          this.hurt(f);
          if (!h.hearts) return;
        } else {
          this.fish.splice(i, 1);
          this.bite(f);
        }
      }
    }

    step(dt, dx, dy) {
      const h = this.hero;
      if (h.hearts <= 0) return;
      this.time += dt;
      this.zoneTime += dt;
      h.wait = Math.max(0, h.wait - dt);
      h.boost = Math.max(0, h.boost - dt);
      h.bite = Math.max(0, h.bite - dt);
      h.shield = Math.max(0, h.shield - dt);
      this.comboTime = Math.max(0, this.comboTime - dt);
      if (!this.comboTime) this.combo = 0;
      this.drive(dx, dy, dt);
      this.populate(dt);
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const danger = this.hazards[i];
        danger.timer -= dt;
        if (danger.timer > 0) continue;
        if (danger.timer <= -(danger.vent ? 0.55 : 0.22)) this.hazards.splice(i, 1);
        else if (Math.hypot(h.x - danger.x, danger.vent ? 0 : h.y - danger.y) < danger.r + h.r * 0.55) {
          this.hurt(danger);
        }
      }
      if (!h.hearts) return;
      this.swim(dt);
      if (!h.hearts || this.progress < this.hunt.count) return;
      if (this.level < monster) this.enter(this.level + 1);
      else {
        this.wave++;
        this.progress = 0;
        this.score += 350;
        if (this.wave % 3 === 0) h.hearts = Math.min(3, h.hearts + 1);
        this.effect('wave', h, 350);
      }
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Sea, zones };
    return;
  }

  const { mount, sound, skins, reducedMotion, scores } = window.Supis;
  const shell = mount({
    id: ID,
    pausable: true,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'fish', label: 'Mangsa', value: 0 },
      { id: 'best', label: 'Rekor', value: scores.text(ID) },
    ],
    intro: { text: 'Kejar ikan kecil. Hindari tanda seru! Capai zona kelima untuk berubah jadi monster laut.' },
    onReady: reset,
    onStart: reset,
    onPause: clearPointer,
  });
  const view = window.Supis.canvas(shell.stage, W, H, 'Raja Palung. Arahkan ikan dan gunakan Spasi untuk melesat.');
  const { canvas, ctx } = view;
  const finePointer = window.matchMedia('(pointer: fine)');
  const effects = [];
  let sea, skin, touch, target, moved;
  let background, backdropLevel, backdropWidth;

  function reset() {
    clearPointer();
    skin = skins.data(ID);
    sea = new Sea(Math.random, effect);
    effects.length = 0;
    moved = false;
    shell.setHud('score', 0);
    shell.setHud('fish', 0);
    shell.setHud('best', scores.text(ID));
  }
  document.addEventListener('supis:skin', () => { skin = skins.data(ID); });

  function effect(kind, source, points) {
    const { x, y } = kind === 'hurt' ? sea.hero : source;
    const big = kind === 'grow' || kind === 'wave';
    effects.push({ kind, x, y, points, age: 0, life: big ? 1.6 : 0.63 });
    if (kind === 'bite') sound.play('fishBite', 1 + sea.combo * 0.1);
    else if (kind === 'hurt') {
      sound.play('fishHit');
      sound.buzz(45);
    } else if (big) sound.play('fishGrow');
    else sound.play('fishDash', kind === 'roar' ? 0.48 : 1);
  }

  function controls() {
    const keys = shell.keys;
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const down = keys.has('ArrowDown') || keys.has('KeyS');
    const up = keys.has('ArrowUp') || keys.has('KeyW');
    if (right || left || up || down) {
      target = null;
      return [right - left, down - up];
    }
    if (target) return [(target.x - sea.hero.x) / 21, (target.y - sea.hero.y) / 21];
    return [0, 0];
  }

  function clearPointer() {
    touch = target = null;
  }

  shell.onKey((code, info) => {
    if (code === 'Space') {
      if (!info.repeat) sea.dash(...controls());
      return true;
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(code)) {
      moved = true;
      return true;
    }
    return false;
  });
  canvas.style.touchAction = 'none';
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('pointerdown', event => {
    if (shell.state !== 'playing' || event.button !== 0) return;
    event.preventDefault();
    const pos = view.toLogical(event);
    const button = pos.y >= BOTTOM && pos.x >= W - 156;
    if (button || touch !== null) {
      sea.dash(...controls());
      return;
    }
    moved = true;
    target = pos;
    if (event.pointerType === 'mouse') sea.dash(...controls());
    else {
      touch = event.pointerId;
      canvas.setPointerCapture(touch);
    }
  });
  canvas.addEventListener('pointermove', event => {
    if (shell.state !== 'playing') return;
    if (event.pointerId !== touch && event.pointerType !== 'mouse') return;
    const pos = view.toLogical(event);
    if (event.pointerType === 'mouse' && pos.y >= BOTTOM) return;
    target = pos;
    moved = true;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (touch === event.pointerId) touch = null;
    });
  }

  function update(dt) {
    for (let i = effects.length - 1; i >= 0; i--) {
      effects[i].age += dt;
      if (effects[i].age > effects[i].life) effects.splice(i, 1);
    }
    const lastScore = sea.score;
    sea.step(dt, ...controls());
    if (sea.score !== lastScore) {
      shell.setHud('score', sea.score);
      shell.setHud('fish', sea.eaten);
    }
    if (!sea.hero.hearts) {
      const where = sea.level === monster ? 'Monster · Ombak ' + (sea.wave + 1) : sea.zone.name;
      shell.finish({
        result: 'over',
        title: sea.level === monster ? 'Raja Palung!' : 'Nyawa habis',
        score: sea.score,
        message: where + ' · ' + sea.eaten + ' mangsa · ' + window.Supis.formatNumber(sea.score) + ' poin.',
      });
      shell.setHud('best', scores.text(ID));
    }
  }

  /* Gambar. Semua lokasi di dalam bidang 480 × 680. Latar dibuat ulang hanya saat pindah zona atau ukuran. */
  const ink = '#07213e';
  const gold = '#ffdc55';
  const white = '#f3ffff';
  const aqua = '#6bffde';
  const red = '#ff475e';
  const paths = new Map();
  function shape(c, d, fill, stroke, width = 2) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (stroke) {
      c.lineJoin = c.lineCap = 'round';
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke(path);
    }
  }

  function circle(c, x, y, r, fill, stroke, width = 2) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }

  function rect(c, x, y, w, h, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }

  function label(text, x, y, size, color = white, align = 'left', display = false, outline = false) {
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.font = display ? size + 'px Bungee, sans-serif' : '700 ' + size + 'px Lexend, sans-serif';
    if (outline) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  const coral = 'M0 4 Q-6 -26 -25 -30 L-34 -49 M-5 -10 Q-6 -29 6 -55 L1 -72 M3 -48 L19 -59 L21 -74 M-23 -32 L-21 -52 M0 -14 Q26 -17 35 -40 M22 -25 L21 -40';
  const seaweed = 'M0 0 Q-2 -36 -15 -53 Q-35 -84 -12 -121 Q-23 -88 -3 -63 Q11 -37 0 0 M0 0 Q13 -41 8 -79 Q3 -123 28 -142 Q10 -97 19 -70 Q25 -44 0 0Z';
  const pillar = 'M-36 0 H36 V-16 H27 V-157 H34 V-171 H26 V-183 H-26 V-171 H-34 V-157 H-27 V-16 H-36Z';
  const ship = 'M34 464 L322 516 L277 559 L68 552Z M97 482 L112 408 L117 410 L105 482Z M90 418 L202 442 L201 446 L87 422Z M186 504 L212 332 L219 329 L195 504Z M150 378 L274 399 L273 404 L149 383Z M174 395 Q160 443 235 464 L248 413Z';

  function seabed(c, level) {
    const palette = zones[level].colors;
    const water = c.createLinearGradient(0, 0, 0, H);
    palette.forEach((color, i) => water.addColorStop(i * 0.5, color));
    c.fillStyle = water;
    c.fillRect(0, 0, W, H);
    const light = c.createRadialGradient(160, 26, 12, 168, 0, 520);
    light.addColorStop(0, '#d6fff955');
    light.addColorStop(1, '#b3ffff00');
    shape(c, 'M27 0 H117 L-142 636 H-316Z M119 0 H163 L-25 640 H-116Z M220 0 H246 L183 563 H97Z M274 0 H367 L503 582 H304Z M382 0 H404 L624 676 H543Z', light);
    // Siluet dasar laut dan penanda berbeda untuk setiap zona.
    shape(c, 'M0 480 L42 352 L68 373 L88 443 L107 408 L145 473 L207 513 L266 495 L287 451 L306 473 L373 357 L391 390 L480 323 V680 H0Z', '#10295134');
    if (level === 2) {
      shape(c, ship, '#08173755');
      for (let i = 0; i < 7; i++) circle(c, 74 + i * 33, 487 + i * 6.1, 5, '#f8ac7044');
    }
    if (level === 3) {
      shape(c, 'M0 591 L35 530 L72 419 L100 415 L138 521 L186 568 L219 473 L247 466 L271 538 L355 568 L380 495 L400 395 L432 393 L480 542 V680 H0Z', '#311d48aa');
      shape(c, 'M69 422 L103 417 L116 478 L88 438 L76 471Z M215 475 L246 469 L251 521 L232 488 L222 510Z M399 397 L435 394 L417 427 L411 412 L397 461Z', '#ff885c9e');
    }
    if (level === 4) {
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate([55, 143, 337, 425][i], 546);
        c.scale(1, i === 1 || i === 2 ? 0.88 : 1.31);
        shape(c, pillar, '#06173e88');
        shape(c, 'M-12 -142 V-24 M0 -142 V-24 M12 -142 V-24 M-26 -163 H26', null, '#47e8e363', 3.5);
        c.restore();
      }
      shape(c, 'M136 405 Q240 207 344 405 H313 Q240 250 161 405Z', '#08193898');
      shape(c, 'M223 305 L240 283 L257 305 L240 334Z', '#57efcd77', '#8fffff88', 3);
    }
    const reef = ['#14567a', '#0b625e', '#283469', '#431843', '#161649'][level];
    const tips = ['#ff8076', '#9be7a3', '#a08de5', '#ff804f', '#64efdc'][level];
    shape(c, 'M0 423 Q25 450 31 510 Q85 495 103 573 Q154 573 169 626 L278 676 H0Z M480 386 Q437 446 447 493 L409 526 L390 599 L360 597 L311 666 H480Z', reef);
    for (let i = 0; i < 18; i++) {
      const side = i % 2 ? 1 : -1;
      const step = Math.floor(i / 2);
      c.save();
      c.translate(W / 2 + (228 - step * 21) * side, 546 + step * 17);
      const s = 0.57 + 0.35 * Math.sin(i * 1.87);
      c.scale(side * s, level === 1 ? 1.5 + s : s);
      c.globalAlpha = step > 2 ? 0.85 : 0.55;
      if (level === 1 || step % 2) shape(c, seaweed, step % 3 ? reef : tips);
      else {
        shape(c, coral, null, reef, 12);
        shape(c, coral, null, tips, 8);
      }
      c.restore();
    }
    shape(c, 'M0 528 Q73 551 110 615 Q205 676 366 626 Q448 541 480 537 V680 H0Z', '#06192f9c');
    for (let i = 0; i < 36; i++) {
      const x = (i * 83 + 37) % W;
      const y = 636 - 42 * Math.cos(x * TAU / W) + 9 * Math.sin(i * 2.4);
      circle(c, x, y, 4 + i % 7, '#152e5277');
      circle(c, x, y - 2, 2 + i % 3, tips + '66');
    }
    for (let i = 0; i < 260; i++) {
      circle(c, (i * 51.63) % W, ((i * 13) ** 2 * 0.67) % H, 0.55 + i % 4 * 0.21, '#dcfff733');
    }
  }

  function drawSea(t) {
    if (sea.level !== backdropLevel || canvas.width !== backdropWidth) {
      background = background || document.createElement('canvas');
      background.width = backdropWidth = canvas.width;
      background.height = canvas.height;
      const c = background.getContext('2d');
      c.scale(canvas.width / W, canvas.height / H);
      backdropLevel = sea.level;
      seabed(c, sea.level);
    }
    ctx.drawImage(background, 0, 0, W, H);
    for (let i = 0; i < 32; i++) {
      const x = (i * 87.27) % W + Math.sin(i * 3.3 + t * 1.3) * 9;
      const y = H - ((i * 97.72 + t * (16 + (i % 5) * 4)) % (H + 20));
      const r = 1 + (i % 5) * 0.73;
      circle(ctx, x, y, r, null, '#c1fffb55', 1.2);
      circle(ctx, x - r * 0.42, y - r * 0.45, r * 0.27, '#e8fffcaa');
    }
    for (let i = 0; i < 13; i++) {
      ctx.save();
      ctx.translate(((i * 53 % 164 + t * 17) % 760) - 145, 256 + 24 * Math.sin(i * 2.7) + 36 * Math.sin(t * 0.39));
      ctx.scale(0.41, 0.41);
      shape(ctx, 'M-18 -8 L-10 -3 Q7 -14 18 0 Q7 11 -10 3 L-18 9 L-16 0Z', '#09325940');
      ctx.restore();
    }
    if (Math.abs(sea.current) > 8) {
      for (let i = 0; i < 10; i++) {
        ctx.save();
        const shift = reducedMotion ? 0 : -Math.cos(sea.zoneTime * 0.85) * 182;
        ctx.translate((i * 167 + shift + 530) % 530 - 25, 118 + i * 48);
        ctx.scale(Math.sign(sea.current), 1);
        ctx.globalAlpha = Math.abs(sea.current) / 275;
        shape(ctx, 'M-50 0 H14 M5 -7 L14 0 L5 7', null, white, 2.5);
        ctx.restore();
      }
    }
  }

  function alertMark(x, y) {
    circle(ctx, x, y, 11.5, red, white, 2);
    label('!', x, y + 1, 18, white, 'center', true);
  }

  function drawFish(f, t) {
    if (f.warning > 0) {
      const x = f.dir === 1 ? 20 : W - 20;
      ctx.save();
      ctx.translate(x, f.y);
      ctx.scale(f.dir, 1);
      ctx.globalAlpha = 1 - f.warning * 0.5;
      shape(ctx, 'M17 -8 L26 0 L17 8 M30 -8 L39 0 L30 8', null, '#ffaaa3', 4);
      ctx.restore();
      alertMark(x, f.y);
      return;
    }
    const hunter = f.kind === 'hunter';
    const shark = f.kind === 'shark';
    const golden = f.kind === 'gold';
    const targetFish = f.kind === sea.hunt.target;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.dir * f.r / 30, f.r / 30);
    const fin = hunter ? '#e83b5d' : shark ? aqua : golden ? '#ff9027' : '#c1fc67';
    const body = hunter ? '#604894' : shark ? '#4888ba' : golden ? gold : '#7bf5d4';
    const edge = hunter ? '#251c4b' : '#0c4764';
    ctx.save();
    ctx.translate(-21, 0);
    ctx.rotate(0.19 * Math.sin(t * 9 + f.seed));
    shape(ctx, 'M5 0 Q-11 -5 -22 -17 L-18 0 L-22 17 Q-7 6 5 0Z', fin, edge, 2.6);
    ctx.restore();
    if (hunter || shark) {
      shape(ctx, 'M-13 -10 L-16 -29 Q-6 -27 1 -16 Q21 -18 31 -1 Q28 15 11 17 Q-2 18 -10 14 L-22 17 L-17 9 L-27 4 L-27 -4Z', body, edge, 2);
      shape(ctx, 'M-14 -12 L-14 -26 Q-7 -24 0 -15Z M-3 3 L-16 14 L-3 11Z', fin);
      shape(ctx, 'M-1 10 Q9 5 29 2 Q19 23 -1 10Z', '#c8f8ff');
      if (hunter) {
        shape(ctx, 'M8 2 L31 -1 Q23 15 8 2Z', '#411644', edge, 1);
        shape(ctx, 'M12 2 L16 5 L18 2 L21 6 L23 1 L26 3 L28 0Z', white);
        shape(ctx, 'M6 -11 L19 -6 L7 -5Z', '#ff8697', ink, 1.5);
      } else circle(ctx, 16, -6, 4, white);
      circle(ctx, 17, -5.5, 2.2, ink);
      shape(ctx, 'M1 -7 L-2 0 M5 -6 L2 2', null, edge, 1.8);
    } else {
      shape(ctx, 'M-26 -1 C-8 -31 25 -24 30 0 Q12 35 -26 1Z', body, edge, 3);
      shape(ctx, 'M-8 -14 L1 -24 L7 -18 M-8 0 L-14 9 L0 4Z', fin, edge, 1.7);
      shape(ctx, 'M-7 9 Q9 7 25 4 Q12 21 -7 9Z', white);
      circle(ctx, 14, -4, 7.5, white);
      circle(ctx, 16, -4, 5.3, ink);
    }
    ctx.restore();
    const offset = f.r * 0.84 + 12;
    const markerY = f.y - offset < TOP + 11 ? f.y + offset : f.y - offset;
    if (hunter) alertMark(f.x + f.dir * f.r * 0.24, markerY);
    else if (targetFish) {
      ctx.save();
      ctx.translate(f.x, markerY + Math.sin(t * 5) * 2);
      shape(ctx, 'M-10 6 L-13 -8 L-5 -2 L0 -11 L6 -2 L13 -8 L10 6Z', gold, ink, 2);
      ctx.restore();
    }
  }

  function drawDanger(d, t) {
    const { x, y, r, timer, vent } = d;
    const hot = timer <= 0;
    const charge = clamp(1 - timer / d.delay, 0, 1);
    const flashing = hot ? '#ffc648dc' : '#ff3c5755';
    if (vent) {
      rect(ctx, x - r, TOP, 2 * r, BOTTOM - TOP, 8, flashing);
      rect(ctx, x - r + 2, BOTTOM - charge * (BOTTOM - TOP), 2 * r - 4, charge * (BOTTOM - TOP), 6, hot ? '#ff7a25f5' : '#ff365559');
      for (const dir of [-1, 1]) rect(ctx, x + dir * r - 1, TOP, 3, BOTTOM - TOP, 1, hot ? white : '#ffae93');
      if (!hot) alertMark(x, BOTTOM - 23);
      else {
        for (let i = 0; i < 15; i++) {
          const dx = Math.sin(i * 85) * r * 0.6;
          const py = BOTTOM - (t * 820 + i * 106.3) % (BOTTOM - TOP);
          rect(ctx, x + dx, py, 6, 14 + i % 4 * 5, 3, '#fffb84');
        }
      }
    } else {
      circle(ctx, x, y, r, flashing, hot ? white : '#ffa1a8');
      circle(ctx, x, y, r * charge, hot ? '#ff783b' : '#ff334655', '#ffe68e', 3);
      if (!hot) {
        alertMark(x, y);
        alertMark(x, y + r - 16);
      }
    }
  }

  function drawHero(h, t, radius) {
    ctx.save();
    ctx.translate(h.x, h.y);
    if (h.shield > 0 || h.boost) {
      circle(ctx, 0, 0, radius + 8, '#c6ffff38', aqua, 2.5);
      circle(ctx, 0, 0, radius + 12, null, '#dcffff85', 1);
    }
    ctx.scale(h.dir, 1);
    ctx.rotate(h.tilt);
    ctx.scale(radius / 40, radius / 40);
    skin.draw(ctx, sea.level, t, h.bite / 0.18, h.boost > 0);
    ctx.restore();
  }

  function drawEffects() {
    for (const e of effects) {
      const a = e.age / e.life;
      const hurt = e.kind === 'hurt';
      const big = e.kind === 'grow' || e.kind === 'wave';
      const color = hurt ? '#ff9987' : big ? gold : aqua;
      ctx.save();
      ctx.globalAlpha = Math.min(1, 3 * (1 - a));
      if (!reducedMotion) {
        const scatter = 1 - (1 - a) ** 3;
        const size = (e.kind === 'roar' ? 158 : big ? 118 : 34) * scatter;
        circle(ctx, e.x, e.y, size, null, color, 4 * (1 - a));
        for (let i = 0; i < 8; i++) {
          const distance = size * (0.5 + 0.52 * Math.sin(7 * i));
          circle(ctx, e.x + distance * Math.cos(i * 2.4), e.y + distance * Math.sin(i * 2.4) - a * 16, 3 - 2 * a, color);
        }
      }
      if (big) {
        const word = e.kind === 'wave' ? 'Ombak ' + (sea.wave + 1) : sea.level === monster ? 'Wujud monster!' : 'Evolusi!';
        label(word + ' +' + e.points, W / 2, 125, 26, gold, 'center', true, true);
      } else if (hurt || e.points) {
        label(hurt ? '−1 ♥' : '+' + e.points, clamp(e.x, 32, W - 32), Math.max(101, e.y - 27 - (reducedMotion ? 0 : 32 * a)), 21, color, 'center', true, true);
      }
      ctx.restore();
    }
  }

  function drawHUD() {
    const { hero, zone, hunt, level, wave, progress, combo, comboTime } = sea;
    const last = level === monster;
    const title = last ? zone.name + ' · Ombak ' + (wave + 1) : (level + 1) + '/5   ' + zone.name;
    rect(ctx, 9, 8, W - 18, 65, 18, '#07213eef');
    label(title, 24, 30, 19, white, 'left', true);
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(375 + 31 * i, 29);
      shape(ctx, 'M0 11 C-4 8 -17 -1 -10 -8 Q-4 -13 0 -7 Q6 -13 11 -7 C16 0 4 9 0 11Z', hero.hearts > i ? '#ff6379' : '#335173', hero.hearts > i ? '#fffbfd' : '#6b899f', 1.8);
      ctx.restore();
    }
    label(hunt.goal + '  ' + progress + '/' + hunt.count, 24, 55, 17, gold);
    rect(ctx, 250, 49, 202, 11, 6, '#375577');
    if (progress) rect(ctx, 250, 49, 202 * progress / hunt.count, 11, 6, aqua);
    const ability = last ? 'AUM' : 'LESAT';
    const ready = !hero.wait;
    rect(ctx, 329, 608, 139, 60, 22, ink);
    rect(ctx, 332, 611, 133, 52, 19, ready ? gold : '#1f4d6e');
    if (!ready) {
      rect(ctx, 350, 653, 97 * (1 - hero.wait / sea.cooldown), 4, 2, aqua);
      label(hero.wait.toFixed(1) + ' dtk', 398, 635, 18, white, 'center');
    } else {
      shape(ctx, 'M357 621 L344 640 H354 L350 652 L370 632 H359 L366 621Z', ink);
      label(ability, 411, 638, 22, ink, 'center', true);
    }
    rect(ctx, 11, 607, 310, 59, 18, '#07213edc');
    if (combo > 1 && sea.zoneTime > 3.5) {
      label('Kombo ×' + combo, 26, 628, 18, aqua, 'left', true);
      rect(ctx, 165, 623, 134 * comboTime / 2, 7, 4, aqua);
    } else {
      label(!moved && !level ? (finePointer.matches ? 'Gunakan panah atau mouse' : 'Geser untuk berenang') : hunt.tip, 26, 627, 17, white);
    }
    const action = last ? 'Aum' : 'Lesat';
    label(finePointer.matches ? action + ' dengan Spasi atau klik' : action + ' dengan jari kedua', 26, 648, 16, '#a2dff3');
  }

  function render(time) {
    const ready = shell.state === 'ready';
    const t = reducedMotion ? 0 : ready ? time : sea.time;
    drawSea(t);
    if (ready) {
      drawHero({ ...sea.hero, x: 232, y: 118 + Math.sin(t * 2) * 7, tilt: -0.12 }, t, 65);
      return;
    }
    for (const d of sea.hazards) drawDanger(d, t);
    for (const f of sea.fish) if (f.kind !== 'hunter') drawFish(f, t);
    for (const f of sea.fish) if (f.kind === 'hunter') drawFish(f, t);
    if (target && Math.hypot(target.x - sea.hero.x, target.y - sea.hero.y) > 45) {
      circle(ctx, target.x, target.y, 8, '#ffffff33', '#ffffffbb', 1.5);
    }
    const h = sea.hero;
    const grow = sea.level && !reducedMotion ? Math.max(0, 1 - sea.zoneTime * 2) : 0;
    drawHero(h, t, h.r * (1 - grow * 0.23));
    drawEffects();
    drawHUD();
  }

  /* ---------- AI ----------
     Beberapa kali per detik membandingkan sembilan arah: menjauhi pemangsa, ranjau, dan lava, sambil mendekati mangsa.
     every: jeda berpikir (detik). look: sejauh apa bahaya diperkirakan (detik). blind: peluang lengah.
     rest: peluang diam sejenak. dash: seberapa rajin melesat atau mengaum. */
  const BRAIN = {
    easy: { every: 0.5, look: 0.25, blind: 0.6, rest: 0.56, dash: 0.04 },
    medium: { every: 0.24, look: 0.55, blind: 0.36, rest: 0.36, dash: 0.2 },
    hard: { every: 0.09, look: 0.95, blind: 0.01, rest: 0, dash: 0.8 },
  };
  const brain = { sea: null, wait: 0, prey: null };

  const drift = (f, t) => f.x + (f.speed * f.dir + sea.current * 0.32) * Math.max(0, t - f.warning);

  /** Seberapa berbahaya berenang ke arah (dx, dy) selama `look` detik. */
  function peril(dx, dy, look) {
    const h = sea.hero;
    const pace = (238 + 9 * sea.level) / (dx && dy ? Math.SQRT2 : 1);
    let sum = 0;
    for (let t = Math.max(0.08, h.shield - 0.2); t <= look; t += 0.09) {
      const x = clamp(h.x + (dx * pace + sea.current) * t, h.r, W - h.r);
      const y = clamp(h.y + dy * pace * t, TOP + h.r, BOTTOM - h.r);
      for (const f of sea.fish) {
        if (f.kind !== 'hunter' || (f.x - x) * f.dir > 60) continue;
        const room = Math.hypot(drift(f, t) - x, (f.y - y) * 1.32) - (h.r + f.r) * 0.78;
        if (room < 34) sum += (room < 0 ? 70 : 34 - room) * (1.3 - t);
      }
      for (const d of sea.hazards) {
        const left = d.timer - t;
        if (left > 0.3 || left < -(d.vent ? 0.6 : 0.27)) continue;
        const room = Math.hypot(x - d.x, d.vent ? 0 : y - d.y) - d.r - h.r * 0.55;
        if (room < 14) sum += (14 - room) * 1.2;
      }
    }
    return sum;
  }

  /** Mangsa yang paling cepat sampai ke mulut. Sasaran misi zona ini didahulukan. */
  function choosePrey() {
    const h = sea.hero;
    let best = null;
    for (const f of sea.fish) {
      if (f.kind === 'hunter') continue;
      let time = 0;
      for (let i = 0; i < 2; i++) time = Math.hypot(drift(f, time) - h.x, f.y - h.y) / 240;
      const x = drift(f, time);
      if (x < 0 || x > W) continue;
      const cost = time * (f.kind === sea.hunt.target ? 0.45 : f.kind === 'prey' ? 1 : 0.7) - (brain.prey === f ? 0.15 : 0);
      if (!best || cost < best.cost) best = { f, x, y: f.y, cost };
    }
    brain.prey = best && best.f;
    return best || { x: W / 2, y: (TOP + BOTTOM) / 2, cost: 9 };
  }

  shell.bot((dt, ai) => {
    const mind = BRAIN[ai.level];
    if (brain.sea !== sea) Object.assign(brain, { sea, wait: 0, prey: null }); // ronde baru
    if ((brain.wait -= dt) > 0) return;
    brain.wait = mind.every;
    const h = sea.hero;
    const goal = choosePrey();
    const look = ai.rand() < mind.blind ? 0 : mind.look;
    let best = null;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const reach = 240 * Math.min(0.12, mind.every) / (dx && dy ? Math.SQRT2 : 1);
        const risk = peril(dx, dy, look);
        const cost = risk * 3 + Math.hypot(h.x + dx * reach - goal.x, h.y + dy * reach - goal.y);
        if (!best || cost < best.cost) best = { dx, dy, risk, cost };
      }
    }
    if (ai.rand() < mind.rest) best = { dx: 0, dy: 0, risk: 0 };
    ai.hold('ArrowLeft', best.dx < 0);
    ai.hold('ArrowRight', best.dx > 0);
    ai.hold('ArrowUp', best.dy < 0);
    ai.hold('ArrowDown', best.dy > 0);

    if (h.wait > 0 || ai.rand() > mind.dash) return;
    const near = (item, range) => Math.hypot(item.x - h.x, item.y - h.y) < range;
    const cornered = look > 0 && best.risk > 60;
    const worthIt = sea.level === monster
      ? sea.fish.filter((f) => f.kind !== 'hunter' && near(f, 150)).length > 1
      : best.risk === 0 && brain.prey && near(goal, 150) && !near(goal, 70);
    if (cornered || worthIt) ai.press('Space');
  });

  shell.loop(update, render);
  shell.ready();
})();
