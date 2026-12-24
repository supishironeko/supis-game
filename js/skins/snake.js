/* Skin Snake: gambar ular, jejak di belakang ekornya, dan semburan saat makan. Dipakai game dan toko.
   Semua hanya hiasan: tabrakan dihitung per kotak di js/games/snake.js.

   Satu skin berisi:
   - draw(ctx, body, pose)   ular utuh. body = { x, y, size }: titik tengah badan dari kepala ke ekor (piksel papan)
   - under(ctx, body, pose)  efek di bawah makanan dan ular (opsional), jadi tidak menutupi apa pun yang penting
   - eatPitch, eatSound      nada dan suara tambahan saat makan (opsional)

   pose = { angle, crashed, time, eaten, tick, tailX, tailY }
   - eaten        detik sejak makan terakhir
   - tick         langkah 1/60 detik, dasar umur partikel
   - tailX, tailY letak ujung ekor, indeks = berapa langkah yang lalu */
(function () {
  'use strict';

  const Supis = window.Supis;
  const still = Supis.reducedMotion;
  const ID = 'snake';
  const CELL = 24;
  const TAU = Math.PI * 2;
  const MAX = 402; // papan penuh ditambah dua titik ujung
  const HISTORY = 80;

  const GRASS = '#4cc06a';
  const TINT = '#e4f6e8';
  const LEAF = '#1c6b36';
  const DARK = '#06230f';
  const CORAL = '#ff6552';
  const WHITE = '#ffffff';

  if (Supis.sound) {
    Supis.sound.define({
      'snake:bara': [['noise', 900, 300, 0.12, 0.22, 0.03]],
      'snake:bintang': [['triangle', 1760, 1760, 0.06, 0.12, 0.05], ['triangle', 2637, 2637, 0.12, 0.1, 0.1]],
      'snake:api': [['noise', 500, 1900, 0.16, 0.34, 0.02], ['noise', 1900, 260, 0.34, 0.3, 0.17], ['sawtooth', 120, 70, 0.3, 0.08, 0.04]],
    });
  }

  /* ---------- Bantuan ---------- */

  function shape(points) {
    const path = new Path2D();
    path.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
    path.closePath();
    return path;
  }

  function fill(ctx, path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  function circle(ctx, x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  /** Bintang berujung n, jari-jari luar 1. */
  function starPath(n, inner) {
    const points = [];
    for (let i = 0; i < n * 2; i++) {
      const angle = (i / n) * Math.PI - Math.PI / 2;
      const radius = i % 2 ? inner : 1;
      points.push(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    return shape(points);
  }

  const STAR = starPath(5, 0.48);
  const TWINKLE = starPath(4, 0.26);

  function stamp(ctx, path, x, y, size, turn, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(size, size);
    fill(ctx, path, color);
    ctx.restore();
  }

  function hash(n) {
    const value = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return value - Math.floor(value);
  }

  const wave = (time) => (still ? 0 : Math.sin(time));

  /* ---------- Tulang punggung ----------
     Titik setiap STEP piksel dari kepala, dengan belokan yang dihaluskan. Jaraknya dihitung dari kepala,
     jadi sisik dan bintang di badan ikut melata bersama ularnya. */

  const STEP = 4;
  const POINTS = (MAX * CELL) / STEP + 4;
  const spine = { x: new Float32Array(POINTS), y: new Float32Array(POINTS), nx: new Float32Array(POINTS), ny: new Float32Array(POINTS), w: new Float32Array(POINTS), size: 0 };
  const pen = { x: 0, y: 0, left: 0 };

  function addPoint(x, y) {
    if (spine.size >= POINTS) return;
    spine.x[spine.size] = x;
    spine.y[spine.size] = y;
    spine.size += 1;
  }

  function walkTo(x, y) {
    let length = Math.hypot(x - pen.x, y - pen.y);
    while (length >= pen.left && length > 0) {
      const t = pen.left / length;
      pen.x += (x - pen.x) * t;
      pen.y += (y - pen.y) * t;
      length -= pen.left;
      pen.left = STEP;
      addPoint(pen.x, pen.y);
    }
    pen.left -= length;
    pen.x = x;
    pen.y = y;
  }

  /** Isi spine dari titik badan. half: setengah lebar badan, thin: panjang bagian ekor yang mengecil. */
  function trace(body, half, thin) {
    const { x, y, size } = body;
    spine.size = 0;
    pen.x = x[0];
    pen.y = y[0];
    pen.left = STEP;
    addPoint(x[0], y[0]);
    for (let i = 1; i < size - 1; i++) {
      const ax = (x[i - 1] + x[i]) / 2;
      const ay = (y[i - 1] + y[i]) / 2;
      const bx = (x[i] + x[i + 1]) / 2;
      const by = (y[i] + y[i + 1]) / 2;
      walkTo(ax, ay);
      for (let t = 0.2; t < 0.9; t += 0.2) {
        const u = 1 - t;
        walkTo(u * u * ax + 2 * u * t * x[i] + t * t * bx, u * u * ay + 2 * u * t * y[i] + t * t * by);
      }
      walkTo(bx, by);
    }
    walkTo(x[size - 1], y[size - 1]);
    if (pen.left < STEP - 1 || spine.size < 2) addPoint(pen.x, pen.y);
    measure(half, thin);
  }

  function measure(half, thin) {
    const last = spine.size - 1;
    for (let i = 0; i <= last; i++) {
      const a = Math.max(0, i - 1);
      const b = Math.min(last, i + 1);
      const dx = spine.x[b] - spine.x[a];
      const dy = spine.y[b] - spine.y[a];
      const length = Math.hypot(dx, dy) || 1;
      spine.nx[i] = -dy / length;
      spine.ny[i] = dx / length;
      spine.w[i] = half * Math.min(1, 0.22 + (0.78 * (last - i) * STEP) / thin);
    }
  }

  const sideX = (i, k) => spine.x[i] + spine.nx[i] * k;
  const sideY = (i, k) => spine.y[i] + spine.ny[i] * k;

  /** Badan dari titik from sampai to. scale dan extra mengubah lebarnya. */
  function ribbon(ctx, from, to, scale, extra, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = from; i <= to; i++) ctx.lineTo(sideX(i, spine.w[i] * scale + extra), sideY(i, spine.w[i] * scale + extra));
    for (let i = to; i >= from; i--) ctx.lineTo(sideX(i, -spine.w[i] * scale - extra), sideY(i, -spine.w[i] * scale - extra));
    ctx.fill();
  }

  /** Pindah ke ujung ekor, menghadap ke belakang. */
  function atTail(ctx) {
    const last = spine.size - 1;
    ctx.translate(spine.x[last], spine.y[last]);
    ctx.rotate(Math.atan2(-spine.nx[last], spine.ny[last]));
  }

  function atHead(ctx, body, pose) {
    ctx.translate(body.x[0], body.y[0]);
    ctx.rotate(pose.angle);
  }

  function deadEye(ctx, x, y, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 2.2, y - 2.2);
    ctx.lineTo(x + 2.2, y + 2.2);
    ctx.moveTo(x + 2.2, y - 2.2);
    ctx.lineTo(x - 2.2, y + 2.2);
    ctx.stroke();
  }

  /** Partikel yang lahir di ujung ekor setiap `every` langkah. draw(ctx, x, y, t, seed), t = umur 0 sampai 1. */
  function shed(ctx, pose, every, life, draw) {
    if (still) return;
    const newest = Math.floor(pose.tick / every) * every;
    for (let born = newest; pose.tick - born < life && born >= 0; born -= every) {
      const age = pose.tick - born;
      const at = Math.min(pose.tailX.length - 1, Math.round(age));
      draw(ctx, pose.tailX[at], pose.tailY[at], age / life, born / every);
    }
  }

  /* ---------- Ular Kebun (gratis) ---------- */

  function drawGarden(ctx, body, pose) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < body.size; i++) ctx.lineTo(body.x[i], body.y[i]);
    ctx.strokeStyle = LEAF;
    ctx.lineWidth = 18;
    ctx.stroke();
    // Bintik di punggung, ikut bergerak bersama badan.
    ctx.strokeStyle = GRASS;
    ctx.lineWidth = 7;
    ctx.setLineDash([0, CELL]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.save();
    atHead(ctx, body, pose);
    drawGardenHead(ctx, pose.crashed);
    ctx.restore();
  }

  function drawGardenHead(ctx, crashed) {
    if (!crashed) {
      ctx.strokeStyle = CORAL;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(17, 0);
      ctx.stroke();
    }
    ctx.fillStyle = LEAF;
    ctx.beginPath();
    ctx.ellipse(1, 0, 13, 11.5, 0, 0, TAU);
    ctx.fill();
    for (const side of [-1, 1]) {
      circle(ctx, 3, side * 6, 4.5, WHITE);
      if (crashed) deadGardenEye(ctx, side);
      else circle(ctx, 4.5, side * 6, 2.3, DARK);
    }
  }

  function deadGardenEye(ctx, side) {
    ctx.strokeStyle = DARK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, side * 6 - 2);
    ctx.lineTo(5, side * 6 + 2);
    ctx.moveTo(5, side * 6 - 2);
    ctx.lineTo(1, side * 6 + 2);
    ctx.stroke();
  }

  /* ---------- Ular Lava: lempeng batu dengan lava menyala di sela-selanya ---------- */

  const LAVA_HEAD = shape([18, -4, 18, 4, 11, 10, 2, 12.5, -4, 17, -7, 11, -13, 9, -13, -9, -7, -11, -4, -17, 2, -12.5, 11, -10]);
  const LAVA_CHEEK = shape([16, -3, 10, -8, 1, -10, -9, -7, -4, -1, 8, -1]);
  const LAVA_BROW = shape([13, 3, 11, 9, 1, 10.5, 4, 5]);

  function traceSlabs(ctx, grow, shift) {
    ctx.beginPath();
    for (let i = 3; i + 2 < spine.size - 3; i += 3) {
      const rough = 0.94 + hash(i) * 0.3;
      const a = spine.w[i] * rough * grow;
      const b = spine.w[i + 2] * (2.1 - rough) * grow;
      const middle = Math.max(a, b) + 1.5 * grow;
      ctx.moveTo(sideX(i, -a) + shift, sideY(i, -a) + shift);
      ctx.lineTo(sideX(i, a) + shift, sideY(i, a) + shift);
      ctx.lineTo(sideX(i + 1, middle) + shift, sideY(i + 1, middle) + shift);
      ctx.lineTo(sideX(i + 2, b) + shift, sideY(i + 2, b) + shift);
      ctx.lineTo(sideX(i + 2, -b) + shift, sideY(i + 2, -b) + shift);
      ctx.lineTo(sideX(i + 1, -middle) + shift, sideY(i + 1, -middle) + shift);
      ctx.closePath();
    }
  }

  function traceCrack(ctx) {
    ctx.beginPath();
    for (let i = 1; i < spine.size - 3; i++) {
      const off = (hash(i * 3.1) - 0.5) * 6;
      ctx.lineTo(sideX(i, off), sideY(i, off));
    }
  }

  function drawLava(ctx, body, pose) {
    trace(body, 9, 60);
    const last = spine.size - 1;
    const glow = 0.3 + wave(pose.time * 3) * 0.08;
    ctx.globalAlpha = glow;
    ribbon(ctx, 0, last, 1, 6, '#ff5a1f');
    ctx.globalAlpha = 1;
    ribbon(ctx, 0, last, 1, 0.5, '#ff6a12');
    ribbon(ctx, 0, last, 0.72, 0, '#ffc02e');
    traceSlabs(ctx, 1, 0);
    ctx.fillStyle = '#2b1210';
    ctx.fill();
    traceSlabs(ctx, 0.68, -0.8);
    ctx.fillStyle = '#573028';
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    traceCrack(ctx);
    ctx.strokeStyle = '#ff7a18';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Lava yang mengalir di retakan
    ctx.strokeStyle = '#fff0a0';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([9, 24]);
    ctx.lineDashOffset = still ? 0 : -pose.time * 46;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    drawLavaTail(ctx, pose.time);
    drawLavaHead(ctx, body, pose);
  }

  function flame(ctx, length, width, sway, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -width);
    ctx.quadraticCurveTo(length * 0.5, -width * 1.3 + sway * 0.4, length, sway);
    ctx.quadraticCurveTo(length * 0.45, width * 1.3 + sway * 0.3, 0, width);
    ctx.quadraticCurveTo(-width, 0, 0, -width);
    ctx.fill();
  }

  function drawLavaTail(ctx, time) {
    ctx.save();
    atTail(ctx);
    ctx.translate(-5, 0);
    flame(ctx, 21 + wave(time * 13) * 3, 5.5, wave(time * 9) * 4, '#ff5a1f');
    flame(ctx, 13 + wave(time * 17) * 2, 3.5, wave(time * 11) * 2.5, '#ffd84a');
    ctx.restore();
  }

  function drawLavaHead(ctx, body, pose) {
    ctx.save();
    atHead(ctx, body, pose);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ff7a18';
    ctx.lineWidth = 3;
    ctx.stroke(LAVA_HEAD);
    fill(ctx, LAVA_HEAD, '#2b1210');
    fill(ctx, LAVA_CHEEK, '#573028');
    fill(ctx, LAVA_BROW, '#45221d');
    ctx.strokeStyle = '#ffb02e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-12, 1);
    ctx.lineTo(-6, -2);
    ctx.lineTo(-1, 1.5);
    ctx.lineTo(6, -0.5);
    ctx.lineTo(17, 0.5);
    ctx.stroke();
    for (const side of [-1, 1]) {
      if (pose.crashed) {
        deadEye(ctx, 5, side * 6.4, '#ffd84a');
        continue;
      }
      ctx.fillStyle = '#fff3a8';
      ctx.beginPath();
      ctx.ellipse(5, side * 6.4, 4.4, 2.9, side * 0.45, 0, TAU);
      ctx.fill();
      circle(ctx, 6.2, side * 6.4, 1.5, '#c21d00');
    }
    ctx.restore();
  }

  const EMBER = ['#fff0a0', '#ffc02e', '#ff7a18', '#d8380c', '#7a2416'];

  function drawEmber(ctx, x, y, t, seed) {
    const side = hash(seed) - 0.5;
    const size = (3 + hash(seed + 7) * 3.6) * (1 - t * 0.75);
    const px = x + side * (14 + 34 * t);
    const py = y + (hash(seed + 3) - 0.5) * 12 - 20 * t + 40 * t * t;
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
    ctx.fillStyle = EMBER[Math.min(4, Math.floor(t * 5))];
    ctx.beginPath();
    ctx.moveTo(px, py - size);
    ctx.lineTo(px + size, py);
    ctx.lineTo(px, py + size);
    ctx.lineTo(px - size, py);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  /* ---------- Ular Bintang: langit malam yang melata ---------- */

  const NEBULA = nebula(['#26186f', '#5a2bc0', '#c13fbf', '#f06aa8', '#7a34c8', '#2c4bd0'], 60);

  /** Warna yang berubah halus sepanjang badan, disiapkan sekali. */
  function nebula(stops, count) {
    return Array.from({ length: count }, (_, i) => {
      const at = (i / count) * stops.length;
      const from = stops[Math.floor(at)];
      const to = stops[(Math.floor(at) + 1) % stops.length];
      const t = at % 1;
      const channel = (k) => {
        const a = parseInt(from.slice(k, k + 2), 16);
        return Math.round(a + (parseInt(to.slice(k, k + 2), 16) - a) * t);
      };
      return 'rgb(' + channel(1) + ',' + channel(3) + ',' + channel(5) + ')';
    });
  }

  function drawStarry(ctx, body, pose) {
    trace(body, 9.5, 96);
    const last = spine.size - 1;
    ctx.globalAlpha = 0.28;
    ribbon(ctx, 0, last, 1, 5, '#8a6bff');
    ctx.globalAlpha = 1;
    ribbon(ctx, 0, last, 1, 1.8, '#140a45');
    const flow = still ? 0 : Math.floor(pose.time * 9);
    for (let i = 0; i < last; i += 2) {
      ribbon(ctx, i, Math.min(last, i + 3), 0.98, 0, NEBULA[(((i >> 1) - flow) % 60 + 60) % 60]);
    }
    drawConstellation(ctx, last);
    drawTwinkles(ctx, last, pose.time);
    ctx.save();
    atTail(ctx);
    stamp(ctx, STAR, 5, 0, 11, wave(pose.time * 2.4) * 0.6, '#140a45');
    stamp(ctx, STAR, 5, 0, 8.4, wave(pose.time * 2.4) * 0.6, '#ffd84a');
    ctx.restore();
    drawStarryHead(ctx, body, pose);
  }

  const starSide = (i) => (hash(i) - 0.5) * 9 * Math.min(1, spine.w[i] / 9);

  function drawConstellation(ctx, last) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 6; i < last - 4; i += 6) ctx.lineTo(sideX(i, starSide(i)), sideY(i, starSide(i)));
    ctx.stroke();
  }

  function drawTwinkles(ctx, last, time) {
    for (let i = 6; i < last - 4; i += 6) {
      const shine = still ? 0.7 : 0.5 + 0.5 * Math.sin(time * 5 + i * 2.3);
      stamp(ctx, TWINKLE, sideX(i, starSide(i)), sideY(i, starSide(i)), 2.6 + shine * 4.2, 0, i % 18 === 0 ? '#ffe27a' : WHITE);
    }
  }

  const MOON = (() => {
    const path = new Path2D();
    path.arc(0, 0, 5.4, 0.7, TAU - 0.7);
    path.quadraticCurveTo(-1.6, 0, 5.4 * Math.cos(0.7), 5.4 * Math.sin(0.7));
    path.closePath();
    return path;
  })();

  function drawStarryHead(ctx, body, pose) {
    ctx.save();
    atHead(ctx, body, pose);
    const sway = wave(pose.time * 4) * 2;
    ctx.strokeStyle = '#140a45';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(-3, side * 8);
      ctx.quadraticCurveTo(-10, side * 14, -15, side * 15 + sway);
    }
    ctx.stroke();
    for (const side of [-1, 1]) stamp(ctx, STAR, -16, side * 15.5 + sway, 5, sway * 0.2, side < 0 ? '#ffe27a' : '#ff9ad0');
    ctx.fillStyle = '#140a45';
    ctx.beginPath();
    ctx.ellipse(2, 0, 14.6, 12.6, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#4a2bb0';
    ctx.beginPath();
    ctx.ellipse(2, 0, 12.8, 10.8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8a4ddb';
    ctx.beginPath();
    ctx.ellipse(9, 0, 5.6, 6.6, 0, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.translate(-4.5, 0);
    fill(ctx, MOON, '#ffe27a');
    ctx.restore();
    for (const side of [-1, 1]) {
      circle(ctx, 5.4, side * 6.6, 4.6, WHITE);
      if (pose.crashed) {
        deadEye(ctx, 5.4, side * 6.6, '#140a45');
        continue;
      }
      circle(ctx, 6.6, side * 6.6, 3, '#140a45');
      circle(ctx, 7.6, side * 6.6 - 1.1, 1.1, WHITE);
    }
    ctx.restore();
  }

  const DUST = ['#fff6c8', '#ffd84a', '#ffffff', '#ff9ad0', '#b9a4ff'];

  function drawStarDust(ctx, x, y, t, seed) {
    const size = (5 + hash(seed) * 4) * (1 - t);
    const angle = hash(seed + 2) * TAU;
    const far = 4 + t * 20 * hash(seed + 5);
    const px = x + Math.cos(angle) * far;
    const py = y + Math.sin(angle) * far;
    const path = seed % 2 ? STAR : TWINKLE;
    ctx.globalAlpha = Math.min(1, (1 - t) * 1.6);
    stamp(ctx, path, px, py, size * 1.45, t * 3 + seed, '#3a1f8f');
    stamp(ctx, path, px, py, size, t * 3 + seed, DUST[seed % 5]);
    ctx.globalAlpha = 1;
  }

  /* ---------- Naga Emas ---------- */

  const NAGA_JAW = shape([19, -5, 20, 5, 12, 10, 0, 13, -10, 10, -10, -10, 0, -13, 12, -10]);
  const NAGA_SNOUT = shape([20.5, -4.5, 20.5, 4.5, 14, 6.5, 4, 4.5, 4, -4.5, 14, -6.5]);
  const NAGA_CROWN = shape([4, 0, -2, -5.5, -5, -2.4, -10, -4.5, -8.5, 0, -10, 4.5, -5, 2.4, -2, 5.5]);
  const MANE = shape([2, -11, -6, -18, -7, -12, -16, -15, -13, -8, -22, -7, -16, -2, -24, 2, -15, 4, -21, 9, -12, 9, -14, 16, -6, 12, -5, 18, 2, 11]);
  const BREATH = 0.75; // detik

  function drawNaga(ctx, body, pose) {
    trace(body, 10, 84);
    const last = spine.size - 1;
    drawLegs(ctx, last, pose);
    drawNagaTail(ctx, pose.time);
    ribbon(ctx, 0, last, 1, 1.6, '#7a3500');
    ribbon(ctx, 0, last, 1, -0.4, '#f0a916');
    ribbon(ctx, 0, last, 0.62, 0, '#ffd04a');
    drawScales(ctx, last);
    drawSheen(ctx, last, pose.time);
    drawCrest(ctx, last);
    drawNagaHead(ctx, body, pose);
  }

  function addScale(ctx, i, from, to) {
    const middle = (from + to) / 2;
    ctx.moveTo(sideX(i, from), sideY(i, from));
    ctx.quadraticCurveTo(sideX(i + 2, middle), sideY(i + 2, middle), sideX(i, to), sideY(i, to));
  }

  function drawScales(ctx, last) {
    ctx.strokeStyle = '#b26400';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 4; i < last - 2; i += 2) {
      const w = spine.w[i];
      const odd = (i >> 1) % 2;
      // Dua sisik per sisi, bergantian seperti genteng. Bagian tengahnya tertutup jumbai.
      for (const side of [-1, 1]) {
        addScale(ctx, i, side * w * (odd ? 0.98 : 0.8), side * w * (odd ? 0.62 : 0.44));
        if (odd) addScale(ctx, i, side * w * 0.62, side * w * 0.26);
      }
    }
    ctx.stroke();
  }

  /** Kilau yang berjalan dari kepala ke ekor. */
  function drawSheen(ctx, last, time) {
    const span = 40;
    const start = still ? 8 : Math.floor((time * 50) % span);
    ctx.globalAlpha = 0.6;
    for (let i = start; i < last - 2; i += span) ribbon(ctx, i, Math.min(last, i + 4), 0.96, 0, '#fff6c4');
    ctx.globalAlpha = 1;
  }

  /** Jumbai merah di punggung, tiap helai mengarah ke ekor. */
  function drawCrest(ctx, last) {
    for (let layer = 0; layer < 2; layer++) {
      const size = layer ? 0.24 : 0.42;
      ctx.fillStyle = layer ? '#ff8a2a' : '#c4201a';
      ctx.beginPath();
      for (let i = 3; i < last - 3; i += 3) {
        const w = spine.w[i] * size;
        ctx.moveTo(sideX(i, w), sideY(i, w));
        ctx.lineTo(spine.x[i + 3], spine.y[i + 3]);
        ctx.lineTo(sideX(i, -w), sideY(i, -w));
        ctx.lineTo(spine.x[i - 1], spine.y[i - 1]);
        ctx.closePath();
      }
      ctx.fill();
    }
  }

  function drawLegs(ctx, last, pose) {
    if (last < 14) return;
    drawLegPair(ctx, 10, pose.time * 10);
    if (last > 36) drawLegPair(ctx, last - 21, pose.time * 10 + 2);
  }

  function drawLegPair(ctx, i, phase) {
    for (const side of [-1, 1]) {
      const swing = wave(phase + side) * 0.35;
      ctx.save();
      ctx.translate(sideX(i, 7 * side), sideY(i, 7 * side));
      ctx.rotate(Math.atan2(spine.ny[i] * side, spine.nx[i] * side) + side * 0.5 * -1 + swing);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#7a3500';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();
      ctx.strokeStyle = '#f0a916';
      ctx.lineWidth = 4.4;
      ctx.stroke();
      ctx.strokeStyle = '#fff3d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let claw = -1; claw <= 1; claw++) {
        ctx.moveTo(9, claw * 2);
        ctx.lineTo(13.5, claw * 4.2);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawNagaTail(ctx, time) {
    ctx.save();
    atTail(ctx);
    ctx.translate(-7, 0);
    const sway = wave(time * 6) * 4;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * 0.5);
      flame(ctx, 19, 4.5, side * 3 + sway, '#c4201a');
      ctx.restore();
    }
    flame(ctx, 27, 6, sway, '#c4201a');
    flame(ctx, 18, 3.6, sway * 0.7, '#ff8a2a');
    ctx.restore();
  }

  function drawAntlers(ctx) {
    for (let layer = 0; layer < 2; layer++) {
      ctx.strokeStyle = layer ? '#fff3d0' : '#7a3500';
      ctx.lineWidth = layer ? 2.6 : 5;
      ctx.beginPath();
      for (const side of [-1, 1]) {
        ctx.moveTo(-1, side * 6);
        ctx.quadraticCurveTo(-6, side * 13, -17, side * 14);
        ctx.moveTo(-7, side * 11.5);
        ctx.lineTo(-10, side * 18.5);
      }
      ctx.stroke();
    }
  }

  function drawWhiskers(ctx, time) {
    ctx.strokeStyle = '#c4201a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      const sway = wave(time * 5 + side) * 3;
      ctx.moveTo(17, side * 5);
      ctx.bezierCurveTo(23, side * 11, 14, side * 17 + sway, 4, side * 18 + sway);
    }
    ctx.stroke();
  }

  function drawNagaHead(ctx, body, pose) {
    ctx.save();
    atHead(ctx, body, pose);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    fill(ctx, MANE, '#c4201a');
    ctx.save();
    ctx.scale(0.72, 0.72);
    fill(ctx, MANE, '#ff8a2a');
    ctx.restore();
    drawAntlers(ctx);
    drawWhiskers(ctx, pose.time);
    ctx.strokeStyle = '#7a3500';
    ctx.lineWidth = 3.2;
    ctx.stroke(NAGA_JAW);
    fill(ctx, NAGA_JAW, '#f0a916');
    fill(ctx, NAGA_SNOUT, '#ffd96a');
    fill(ctx, NAGA_CROWN, '#c4201a');
    circle(ctx, -3, 0, 2.2, '#35d6a4');
    circle(ctx, 18, -2.4, 1.1, '#7a3500');
    circle(ctx, 18, 2.4, 1.1, '#7a3500');
    for (const side of [-1, 1]) {
      if (pose.crashed) {
        deadEye(ctx, 6, side * 7.6, '#7a3500');
        continue;
      }
      circle(ctx, 6, side * 7.6, 4, '#7a3500');
      circle(ctx, 6, side * 7.6, 3, '#e9fff4');
      circle(ctx, 7, side * 7.6, 1.8, '#0b7a58');
    }
    ctx.restore();
  }

  /** Semburan api di depan mulut. Digambar di bawah makanan dan badan. */
  function drawBreath(ctx, body, pose) {
    const t = pose.eaten / BREATH;
    if (t >= 1 || pose.crashed) return;
    const reach = Math.min(1, t * 5) * (1 - Math.max(0, t - 0.65) * 1.6);
    const flicker = wave(pose.time * 40) * 3;
    ctx.save();
    atHead(ctx, body, pose);
    ctx.translate(17, 0);
    ctx.globalAlpha = Math.min(1, (1 - t) * 3);
    for (const side of [-1, 0, 1]) {
      ctx.save();
      ctx.rotate(side * 0.34);
      flame(ctx, (side ? 38 : 54) * reach + flicker, 7 * reach + 2, side * 5 + flicker, '#f03a12');
      ctx.restore();
    }
    flame(ctx, 42 * reach - flicker, 6.5 * reach + 1, -flicker, '#ff9a1f');
    flame(ctx, 26 * reach + flicker, 4.4 * reach + 1, flicker, '#fff0a0');
    if (!still) {
      for (let i = 0; i < 12; i++) {
        const far = (24 + hash(i) * 62) * Math.min(1, t * 2.4 * (0.6 + hash(i + 4)));
        const size = (2 + hash(i + 8) * 2.6) * (1 - t);
        ctx.fillStyle = EMBER[i % 3];
        ctx.fillRect(far - size, (hash(i + 2) - 0.5) * far * 1.1 - size, size * 2, size * 2);
      }
    }
    ctx.restore();
  }

  function drawGoldDust(ctx, x, y, t, seed) {
    const px = x + (hash(seed) - 0.5) * 22;
    const py = y + (hash(seed + 5) - 0.5) * 22 - t * 10;
    const size = 5 * Math.sin(t * Math.PI);
    stamp(ctx, TWINKLE, px, py, size * 1.35, 0, '#b26400');
    stamp(ctx, TWINKLE, px, py, size, 0, '#fff3b0');
  }

  /* ---------- Contoh untuk toko ---------- */

  // Lintasan tertutup di papan 8 x 6 kotak. Ular contoh berputar terus dan makan satu apel tiap putaran.
  const LOOP = [];
  for (const [x, y] of [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [6, 2], [6, 3], [6, 4], [5, 4], [4, 4], [4, 3], [3, 3], [3, 4], [2, 4], [1, 4], [1, 3], [1, 2]]) {
    LOOP.push((x + 0.5) * CELL, (y + 0.5) * CELL);
  }
  const LAP = LOOP.length / 2;
  const PACE = 3; // kotak per detik
  const LENGTH = 9;
  const APPLE = 4;
  const START = LAP * 2 + APPLE + 0.7; // waktu 0 langsung memperlihatkan pose yang bagus

  const loopX = (d) => along(d, 0);
  const loopY = (d) => along(d, 1);

  function along(d, axis) {
    const at = ((d % LAP) + LAP) % LAP;
    const i = Math.floor(at);
    const from = LOOP[i * 2 + axis];
    return from + (LOOP[((i + 1) % LAP) * 2 + axis] - from) * (at - i);
  }

  const sample = { x: new Float32Array(LENGTH + 2), y: new Float32Array(LENGTH + 2), size: 0 };
  const samplePose = { angle: 0, crashed: false, time: 0, eaten: 99, tick: 0, tailX: new Float32Array(HISTORY), tailY: new Float32Array(HISTORY) };

  function placeSample(time) {
    const d = START + time * PACE;
    const cell = Math.floor(d);
    sample.size = LENGTH + 2;
    sample.x[0] = loopX(d);
    sample.y[0] = loopY(d);
    for (let i = 0; i < LENGTH; i++) {
      sample.x[i + 1] = loopX(cell - i);
      sample.y[i + 1] = loopY(cell - i);
    }
    sample.x[LENGTH + 1] = loopX(d - LENGTH);
    sample.y[LENGTH + 1] = loopY(d - LENGTH);
    samplePose.angle = Math.atan2(loopY(cell + 1) - loopY(cell), loopX(cell + 1) - loopX(cell));
    samplePose.time = time;
    samplePose.tick = 600 + time * 60;
    samplePose.eaten = ((((d - APPLE) % LAP) + LAP) % LAP) / PACE;
    for (let i = 0; i < HISTORY; i++) {
      samplePose.tailX[i] = loopX(d - LENGTH - (i / 60) * PACE);
      samplePose.tailY[i] = loopY(d - LENGTH - (i / 60) * PACE);
    }
  }

  function drawSampleBoard(ctx) {
    ctx.fillStyle = TINT;
    ctx.fillRect(-96, -96, 384, 336);
    ctx.fillStyle = GRASS;
    ctx.globalAlpha = 0.38;
    ctx.fillRect(-96, -96, 384, 336);
    ctx.globalAlpha = 0.16;
    for (let y = -4; y < 10; y++) for (let x = -4; x < 12; x++) if ((x + y) % 2) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    ctx.globalAlpha = 1;
  }

  function drawApple(ctx) {
    if (samplePose.eaten < 3.4) return;
    ctx.save();
    ctx.translate(loopX(APPLE), loopY(APPLE));
    const grow = Math.min(1, (samplePose.eaten - 3.4) * 5) * 1.12;
    ctx.scale(grow, grow);
    circle(ctx, -3, 1.5, 7.5, CORAL);
    circle(ctx, 3, 1.5, 7.5, CORAL);
    circle(ctx, -5, -1, 2, WHITE);
    ctx.fillStyle = LEAF;
    ctx.beginPath();
    ctx.ellipse(3.5, -8, 4.5, 2.5, -0.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const skin = SKINS[id];
    const scale = Math.max(w / (CELL * 8), h / (CELL * 6));
    placeSample(still ? 0 : time);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-CELL * 4, -CELL * 3);
    drawSampleBoard(ctx);
    if (skin.under) skin.under(ctx, sample, samplePose);
    drawApple(ctx);
    skin.draw(ctx, sample, samplePose);
    ctx.restore();
  }

  /* ---------- Daftar skin ---------- */

  const SKINS = {
    kebun: { draw: drawGarden },
    lava: {
      draw: drawLava,
      under: (ctx, body, pose) => shed(ctx, pose, 3, 66, drawEmber),
      eatPitch: 0.8,
      eatSound: 'snake:bara',
    },
    bintang: {
      draw: drawStarry,
      under: (ctx, body, pose) => shed(ctx, pose, 7, 80, drawStarDust),
      eatPitch: 1.25,
      eatSound: 'snake:bintang',
    },
    naga: {
      draw: drawNaga,
      under(ctx, body, pose) {
        shed(ctx, pose, 8, 48, drawGoldDust);
        drawBreath(ctx, body, pose);
      },
      eatPitch: 0.9,
      eatSound: 'snake:api',
    },
  };

  Supis.skins.define(ID, SKINS, preview);
})();
