/* Skin Flappy Bird Clone: gambar burung dan jejaknya. Dipakai game dan toko.
   Semua hanya hiasan: ukuran tabrakan dan gerakan diatur di js/games/flappy-bird.js.

   Satu skin berisi:
   - draw(ctx, pose)   burung menghadap kanan, titik (0, 0) di tengah badannya, belum dimiringkan
   - trail(ctx, pose)  jejak di belakang burung, digambar lebih dulu (opsional)
   - long              ekornya panjang, contoh di toko digambar lebih kecil (opsional)
   - flapPitch, flapSound  nada dan suara tambahan tiap kepakan (opsional)

   pose = { tilt, beat, time, tick, backX, backY, flaps }
   - beat          0 sampai 1, sayap sedang turun
   - tick          langkah 1/60 detik, dasar umur partikel
   - backX, backY  letak burung i langkah yang lalu terhadap letaknya sekarang
   - flaps         kepakan terakhir: { age (detik), x, y } terhadap letak sekarang */
(function () {
  'use strict';

  const Supis = window.Supis;
  const still = Supis.reducedMotion;
  const ID = 'flappy-bird';
  const TAU = Math.PI * 2;
  const HISTORY = 120;

  const INK = '#0b2a33';
  const PAPER = '#fff6e6';
  const CORAL = '#ff6552';
  const COIN = '#ffc531';

  if (Supis.sound) {
    Supis.sound.define({
      'flappy:api': [['noise', 500, 1500, 0.16, 0.26, 0.02]],
      'flappy:hantu': [['triangle', 392, 330, 0.12, 0.14, 0.02]],
      'flappy:bunga': [['triangle', 1568, 1760, 0.06, 0.09, 0.03], ['triangle', 2093, 2093, 0.1, 0.08, 0.08]],
    });
  }

  /* ---------- Bantuan ---------- */

  const svg = (d) => new Path2D(d);

  function fill(ctx, path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  /** Isi dengan garis tepi, supaya burungnya tetap jelas di depan langit dan pipa. */
  function solid(ctx, path, color, edge, width) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = width;
    ctx.stroke(path);
    fill(ctx, path, color);
  }

  function circle(ctx, x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  /** Cahaya lembut berjari-jari 1, disiapkan sekali. color: 'r, g, b'. */
  function makeGlow(color) {
    const glow = document.createElement('canvas').getContext('2d').createRadialGradient(0, 0, 0.15, 0, 0, 1);
    glow.addColorStop(0, 'rgba(' + color + ', 1)');
    glow.addColorStop(0.55, 'rgba(' + color + ', 0.45)');
    glow.addColorStop(1, 'rgba(' + color + ', 0)');
    return glow;
  }

  function shine(ctx, glow, x, y, radius, alpha) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.fillStyle = glow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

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

  /** Partikel yang lahir di letak burung setiap `every` langkah. draw(ctx, x, y, t, seed), t = umur 0 sampai 1. */
  function shed(ctx, pose, every, life, draw) {
    if (still) return;
    for (let born = Math.floor(pose.tick / every) * every; pose.tick - born < life && born >= 0; born -= every) {
      const age = pose.tick - born;
      const at = Math.min(pose.backX.length - 1, Math.round(age));
      draw(ctx, pose.backX[at], pose.backY[at], age / life, born / every);
    }
  }

  /** Sayap berayun di bahu (x, y): beat 0 terangkat, 1 terbalik ke bawah. */
  function wingAt(ctx, x, y, beat, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 1 - beat * 1.8);
    draw(ctx);
    ctx.restore();
  }

  /* ---------- Burung Layang (gratis) ---------- */

  const SWALLOW = {
    body: svg('M20 -2C16 -17 -4 -17 -15 -3L-20 1C-8 17 14 15 20 -2Z'),
    belly: svg('M19 1C8 5 -8 5 -19 1C-8 16 13 14 19 1Z'),
    throat: svg('M20 -3C14 -1 10 1 8 5C13 9 19 5 20 -3Z'),
    tail: svg('M-12 -4L-35 -11L-23 0L-35 8L-12 5Z'),
    beak: svg('M17 -7L29 -1L18 2Z'),
    wing: svg('M8 0C4 -10 -10 -22 -24 -24C-20 -12 -14 -2 -5 3Z'),
  };

  function drawSwallow(ctx, pose) {
    ctx.rotate(pose.tilt);
    fill(ctx, SWALLOW.tail, INK);
    fill(ctx, SWALLOW.beak, COIN);
    fill(ctx, SWALLOW.body, INK);
    fill(ctx, SWALLOW.belly, PAPER);
    fill(ctx, SWALLOW.throat, CORAL);
    circle(ctx, 11, -5, 3.6, PAPER);
    circle(ctx, 12, -5, 1.8, INK);
    ctx.translate(1, -1);
    ctx.scale(1, 1 - pose.beat * 1.8);
    fill(ctx, SWALLOW.wing, '#1e6079');
  }

  /* ---------- Burung Api ---------- */

  const FIRE_EDGE = '#6b1200';
  const FIRE_GLOW = makeGlow('255, 214, 120');
  const PHOENIX = {
    body: svg('M20 -3C17 -17 1 -19 -9 -11C-16 -6 -19 0 -17 5C-10 17 14 16 20 -3Z'),
    belly: svg('M18 2C10 5 -4 6 -15 5C-8 15 12 14 18 2Z'),
    cheek: svg('M20 -4C13 -5 8 -1 8 5C14 8 19 3 20 -4Z'),
    beak: svg('M18 -7C24 -8 29 -4 30 1C26 1 21 2 18 3Z'),
    wing: svg('M9 3C10 -10 -2 -24 -22 -31C-20 -26 -20 -23 -21 -20C-25 -20 -28 -21 -31 -23C-29 -17 -26 -13 -23 -11C-26 -10 -28 -10 -31 -10C-26 -1 -9 8 9 3Z'),
    wingIn: svg('M6 2C6 -7 -3 -17 -15 -22C-14 -17 -14 -15 -15 -13C-18 -13 -20 -13 -22 -14C-20 -9 -17 -7 -15 -5C-17 -4 -19 -4 -21 -4C-15 1 -5 5 6 2Z'),
    wingTip: svg('M4 1C3 -5 -3 -11 -9 -14C-9 -9 -9 -8 -10 -6C-11 -6 -13 -6 -14 -6C-10 0 -4 3 4 1Z'),
    feather: svg('M0 -1C-0.55 -0.5 -0.6 0.35 0 1C0.6 0.35 0.55 -0.5 0 -1Z'),
  };

  /** Lidah api yang memanjang ke kiri. */
  function flame(ctx, length, width, sway, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(4, -width);
    ctx.bezierCurveTo(-length * 0.35, -width * 1.5, -length * 0.55, -width * 0.2 + sway, -length, sway);
    ctx.bezierCurveTo(-length * 0.6, width * 0.9 + sway, -length * 0.35, width * 1.5, 4, width);
    ctx.fill();
  }

  function drawFlames(ctx, time) {
    for (let layer = 0; layer < 3; layer++) {
      const size = 1 - layer * 0.27;
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.translate(-12, 1 + i * 3);
        ctx.rotate(-i * 0.36);
        const flicker = wave(time * 21 + i * 2 + layer) * 3;
        flame(ctx, ((i ? 23 : 32) + flicker) * size, (i ? 4.4 : 5.6) * size, wave(time * 13 + i * 1.7) * 4 * size, ['#e02a08', '#ff7a14', '#ffe07a'][layer]);
        ctx.restore();
      }
    }
  }

  function drawCrest(ctx, time) {
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(9 - i * 5, -12 + i * 0.6);
        ctx.rotate(1.05 - i * 0.32 + wave(time * 15 + i) * 0.08);
        flame(ctx, (15 - i * 2) * (layer ? 0.58 : 1), layer ? 2 : 3.4, wave(time * 19 + i) * 1.5, layer ? '#ffd23f' : '#f0400e');
        ctx.restore();
      }
    }
  }

  function drawPhoenix(ctx, pose) {
    ctx.rotate(pose.tilt);
    ctx.lineJoin = 'round';
    shine(ctx, FIRE_GLOW, -2, 0, 36 + wave(pose.time * 9) * 3, 0.55);
    drawFlames(ctx, pose.time);
    drawCrest(ctx, pose.time);
    solid(ctx, PHOENIX.beak, '#ffd23f', FIRE_EDGE, 2.6);
    solid(ctx, PHOENIX.body, '#ff5a14', FIRE_EDGE, 2.6);
    fill(ctx, PHOENIX.belly, '#ffc02e');
    fill(ctx, PHOENIX.cheek, '#ffe9a0');
    circle(ctx, 11, -6, 4, '#fffbe8');
    circle(ctx, 12.4, -5.8, 2.1, FIRE_EDGE);
    ctx.strokeStyle = FIRE_EDGE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6.5, -11.5);
    ctx.lineTo(15, -8.6);
    ctx.stroke();
    wingAt(ctx, -2, 1, pose.beat, () => {
      ctx.scale(0.92, 0.92);
      solid(ctx, PHOENIX.wing, '#d9230a', FIRE_EDGE, 2.2);
      fill(ctx, PHOENIX.wingIn, '#ff8a1a');
      fill(ctx, PHOENIX.wingTip, '#ffe07a');
    });
  }

  const BURN = ['#fff0a0', '#ffc02e', '#ff7a18', '#e02a08', '#8a1f0c'];
  const BURN_TIME = 1.15;

  /** Tiap kepakan melepas empat bulu yang turun sambil terbakar habis. */
  function trailFeathers(ctx, pose) {
    if (still) return;
    shed(ctx, pose, 3, 30, drawSpark);
    for (const flap of pose.flaps) {
      const t = flap.age / BURN_TIME;
      if (t >= 1) continue;
      for (let i = 0; i < 4; i++) {
        const seed = flap.id * 4 + i;
        const x = flap.x - 14 - hash(seed) * 16 - t * 20;
        const y = flap.y + (hash(seed + 9) - 0.35) * 24 + t * (16 + 46 * hash(seed + 5)) + Math.sin(t * 8 + seed) * 5;
        const size = (9 + hash(seed + 2) * 5) * (1 - t * 0.6);
        const turn = Math.sin(t * 7 + seed) * 0.9 + 0.7;
        const heat = Math.min(4, Math.floor(t * 5));
        ctx.globalAlpha = Math.min(1, (1 - t) * 2.5);
        stamp(ctx, PHOENIX.feather, x, y, size, turn, BURN[Math.min(4, heat + 2)]);
        stamp(ctx, PHOENIX.feather, x, y + 1, size * 0.62, turn, BURN[heat]);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawSpark(ctx, x, y, t, seed) {
    const size = (1.6 + hash(seed) * 2) * (1 - t);
    ctx.fillStyle = BURN[Math.min(4, Math.floor(t * 4) + 1)];
    ctx.fillRect(x - 34 - size, y + (hash(seed + 3) - 0.5) * 18 - t * 10 - size, size * 2, size * 2);
  }

  /* ---------- Burung Hantu Malam ---------- */

  const NIGHT = '#1a1245';
  const MOON_GLOW = makeGlow('240, 236, 255');
  const EYE_GLOW = makeGlow('255, 236, 110');
  const OWL = {
    body: svg('M17 -2C18 13 6 19 -4 17C-15 15 -21 7 -19 -3C-17 -13 -8 -18 2 -18C11 -18 17 -12 17 -2Z'),
    breast: svg('M15 3C15 13 6 17 -2 15C-7 10 -6 3 0 0C5 -2 11 -1 15 3Z'),
    tail: svg('M-15 1L-33 -3L-30 3L-35 6L-29 9L-31 14L-12 11Z'),
    tuftBack: svg('M-9 -14L-13 -27L-1 -18Z'),
    tuftFront: svg('M7 -17L14 -27L16 -11Z'),
    face: svg('M19 -6C20 3 13 7 7 3C1 7 -8 3 -7 -6C-6 -14 2 -15 7 -11C12 -15 18 -13 19 -6Z'),
    beak: svg('M7 -4L12 -2L9 5Z'),
    wing: svg('M10 2C8 -12 -4 -25 -24 -27C-23 -23 -24 -21 -27 -19C-26 -16 -26 -14 -29 -11C-26 -8 -25 -6 -27 -2C-16 7 0 9 10 2Z'),
    wingIn: svg('M6 1C4 -9 -5 -18 -18 -20C-18 -17 -19 -15 -21 -14C-20 -11 -20 -9 -22 -7C-19 -5 -18 -4 -19 -1C-11 4 -1 5 6 1Z'),
    moon: svg('M-3 -10A6 6 0 1 0 1 -1A5 5 0 0 1 -3 -10Z'),
    twinkle: svg('M0 -1L0.24 -0.24L1 0L0.24 0.24L0 1L-0.24 0.24L-1 0L-0.24 -0.24Z'),
    crescent: svg('M0 -1A1 1 0 1 0 0.9 0.45A0.85 0.85 0 0 1 0 -1Z'),
  };

  function drawOwlEyes(ctx, time) {
    const blink = !still && time % 3.4 > 3.25;
    const glow = 0.8 + wave(time * 4) * 0.2;
    for (const x of [0.5, 13]) {
      shine(ctx, EYE_GLOW, x, -5, 15, glow);
      circle(ctx, x, -5, 5.6, NIGHT);
      if (blink) {
        ctx.strokeStyle = '#cfc6ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, -6.5, 3.6, 0.3, Math.PI - 0.3);
        ctx.stroke();
        continue;
      }
      circle(ctx, x, -5, 4.7, '#ffd21f');
      circle(ctx, x, -5, 3.5, '#fff28a');
      circle(ctx, x + 0.8, -5, 2, NIGHT);
      circle(ctx, x + 1.7, -6.2, 0.9, '#ffffff');
    }
  }

  function drawOwl(ctx, pose) {
    ctx.rotate(pose.tilt * 0.75);
    ctx.lineJoin = 'round';
    shine(ctx, MOON_GLOW, 0, 0, 35, 0.5);
    solid(ctx, OWL.tail, '#3a2f86', NIGHT, 2.6);
    solid(ctx, OWL.tuftBack, '#4b3fa3', NIGHT, 2.6);
    solid(ctx, OWL.tuftFront, '#4b3fa3', NIGHT, 2.6);
    solid(ctx, OWL.body, '#4b3fa3', NIGHT, 2.6);
    fill(ctx, OWL.breast, '#cfc6ff');
    ctx.strokeStyle = '#6f62c9';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (const [x, y] of [[-1, 7], [5, 8], [10, 7], [2, 12], [7, 12]]) {
      ctx.moveTo(x - 2.2, y - 1.5);
      ctx.lineTo(x, y + 1);
      ctx.lineTo(x + 2.2, y - 1.5);
    }
    ctx.stroke();
    fill(ctx, OWL.face, '#ece8ff');
    drawOwlEyes(ctx, pose.time);
    solid(ctx, OWL.beak, '#ff9f2e', NIGHT, 1.4);
    wingAt(ctx, -8, 4, pose.beat, () => {
      ctx.scale(0.86, 0.86);
      solid(ctx, OWL.wing, '#33287a', NIGHT, 2.4);
      fill(ctx, OWL.wingIn, '#6557c4');
      fill(ctx, OWL.moon, '#ffe88a');
    });
  }

  const MOONLIGHT = ['#ffffff', '#ffe88a', '#ffffff', '#e2dcff'];

  /** Debu bulan: bintang kecil, dan sesekali bulan sabit. */
  function drawMoonDust(ctx, x, y, t, seed) {
    const px = x - 16 - hash(seed + 1) * 12;
    const py = y + (hash(seed) - 0.5) * 34 + Math.sin(t * 5 + seed) * 7 + t * 9;
    const moon = seed % 5 === 0;
    const path = moon ? OWL.crescent : OWL.twinkle;
    const pulse = moon ? 1 : 0.7 + 0.3 * Math.sin(t * 24 + seed * 2);
    const size = (moon ? 5.6 : 3.4 + hash(seed + 4) * 3.4) * (1 - t * 0.55) * pulse;
    const turn = moon ? t * 2 + seed : 0;
    ctx.globalAlpha = Math.min(1, (1 - t) * 2);
    stamp(ctx, path, px, py, size * 1.42, turn, '#4b3fa3');
    stamp(ctx, path, px, py, size, turn, moon ? '#ffe88a' : MOONLIGHT[seed % 4]);
    ctx.globalAlpha = 1;
  }

  /* ---------- Cendrawasih ---------- */

  const BARK = '#4a1710';
  const PARADISE = {
    body: svg('M17 -3C16 -14 2 -16 -8 -9C-14 -5 -18 0 -19 4C-9 15 13 13 17 -3Z'),
    breast: svg('M16 1C10 5 -4 7 -16 5C-6 13 11 12 16 1Z'),
    head: svg('M20 -8C20 -17 7 -20 1 -13C-3 -8 0 -2 6 -1C13 0 20 -2 20 -8Z'),
    throat: svg('M20 -7C15 -6 8 -6 4 -3C5 4 12 7 16 3C19 0 20 -3 20 -7Z'),
    mask: svg('M20 -10C16 -13 13 -11 13 -7C16 -5 19 -6 20 -7Z'),
    beak: svg('M18 -11C25 -12 31 -8 33 -4C28 -5 23 -4 18 -4Z'),
    wing: svg('M9 2C6 -11 -7 -22 -27 -24C-25 -20 -25 -18 -28 -15C-25 -13 -24 -11 -26 -8C-21 -6 -20 -5 -21 -2C-12 6 1 8 9 2Z'),
    wingIn: svg('M6 1C3 -8 -6 -15 -20 -18C-19 -15 -19 -13 -21 -11C-18 -9 -17 -8 -18 -5C-11 1 -2 4 6 1Z'),
    petal: svg('M0 0C-0.62 -0.3 -0.6 -0.95 0.05 -1.05C0.62 -0.9 0.5 -0.3 0 0Z'),
  };

  // Helai ekor: panjang, lebar, sudut awal, warna. Yang paling belakang digambar lebih dulu.
  const PLUMES = [
    [88, 3.8, 0.42, '#ff7a5c'], [96, 4, -0.34, '#ff9f2e'], [94, 4, 0.2, '#ffa92e'], [104, 4.2, -0.12, '#ffd23f'],
    [76, 3.6, 0.32, '#ffe27a'], [84, 3.6, -0.24, '#fff0b0'], [72, 3.6, 0.04, '#fffbe8'],
  ];
  const JOINTS = 14;
  const plumeX = new Float32Array(JOINTS + 1);
  const plumeY = new Float32Array(JOINTS + 1);

  /** Lintasan yang dihaluskan, supaya helainya melengkung dan tidak menekuk di titik kepakan. */
  function softY(backY, at) {
    let sum = 0;
    for (let i = -2; i <= 2; i++) sum += backY[Math.min(backY.length - 1, Math.max(0, at + i * 4))];
    return sum / 5;
  }

  /** Susun satu helai yang mengikuti lintasan terbang, jadi ekornya melecut saat burung mengepak. */
  function bendPlume(pose, length, angle, seed) {
    let at = 0;
    for (let i = 0; i <= JOINTS; i++) {
      const far = (i / JOINTS) * length;
      while (at < pose.backX.length - 1 && -pose.backX[at] < far) at++;
      const follow = softY(pose.backY, at) * Math.min(1, far / 45) * 0.8;
      const ripple = wave(pose.time * 6 - far * 0.055 + seed) * far * 0.06;
      plumeX[i] = -9 - far;
      plumeY[i] = 3 + follow + ripple + far * angle * 0.6 + (far * far) / 1100;
    }
  }

  function drawPlume(ctx, width, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i <= JOINTS; i++) ctx.lineTo(plumeX[i], plumeY[i] - plumeWidth(i, width));
    for (let i = JOINTS; i >= 0; i--) ctx.lineTo(plumeX[i], plumeY[i] + plumeWidth(i, width));
    ctx.fill();
  }

  const plumeWidth = (i, width) => width * Math.sin(Math.PI * (0.22 + 0.76 * (i / JOINTS)));

  function drawTail(ctx, pose) {
    for (let i = 0; i < PLUMES.length; i++) {
      const [length, width, angle, color] = PLUMES[i];
      bendPlume(pose, length, angle, i * 0.5);
      drawPlume(ctx, width + 1.1, '#b5521a');
      drawPlume(ctx, width, color);
    }
    for (let i = 0; i < 2; i++) drawWire(ctx, pose, i);
  }

  /** Dua helai kawat dengan cakram zamrud di ujungnya. */
  function drawWire(ctx, pose, i) {
    bendPlume(pose, 100 - i * 12, i ? 0.62 : -0.55, 1 + i);
    ctx.strokeStyle = BARK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = 0; k <= JOINTS; k++) ctx.lineTo(plumeX[k], plumeY[k]);
    ctx.stroke();
    circle(ctx, plumeX[JOINTS], plumeY[JOINTS], 5.2, BARK);
    circle(ctx, plumeX[JOINTS], plumeY[JOINTS], 3.9, '#12b57c');
    circle(ctx, plumeX[JOINTS] + 1, plumeY[JOINTS] - 1, 1.5, '#a6ffd9');
  }

  function drawParadise(ctx, pose) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    drawTail(ctx, pose);
    ctx.rotate(pose.tilt * 0.85);
    solid(ctx, PARADISE.body, '#9c3a20', BARK, 2.4);
    fill(ctx, PARADISE.breast, '#c9602c');
    solid(ctx, PARADISE.beak, '#cfeaff', BARK, 2);
    solid(ctx, PARADISE.head, '#ffd23f', BARK, 2.4);
    fill(ctx, PARADISE.throat, '#0fa56e');
    fill(ctx, PARADISE.mask, BARK);
    ctx.strokeStyle = '#7dffc8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8, -1);
    ctx.quadraticCurveTo(12, 3, 16, 0);
    ctx.stroke();
    circle(ctx, 11, -10, 3.4, '#ffffff');
    circle(ctx, 12, -10, 1.9, BARK);
    circle(ctx, 12.6, -10.8, 0.7, '#ffffff');
    wingAt(ctx, -2, 0, pose.beat, () => {
      solid(ctx, PARADISE.wing, '#7a2a18', BARK, 2.2);
      fill(ctx, PARADISE.wingIn, '#e08a2e');
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.quadraticCurveTo(-7, -8, -17, -14);
      ctx.moveTo(-1, 2);
      ctx.quadraticCurveTo(-8, -3, -17, -6);
      ctx.stroke();
    });
  }

  /** Bunga kamboja: lima kelopak dengan tengah kuning. */
  function drawFlower(ctx, x, y, size, turn, pink) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(size, size);
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = layer ? (pink ? '#ffc4dc' : '#ffffff') : pink ? '#c2386e' : '#c77a1c';
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i / 5) * TAU);
        if (layer) ctx.scale(0.84, 0.88);
        else ctx.scale(1.12, 1.08);
        ctx.fill(PARADISE.petal);
        ctx.restore();
      }
    }
    circle(ctx, 0, 0, 0.3, '#ffc531');
    ctx.restore();
  }

  function drawBlossom(ctx, x, y, t, seed) {
    const px = x - 34 - hash(seed) * 40;
    const py = y + (hash(seed + 6) - 0.5) * 34 + t * t * 60 + Math.sin(t * 6 + seed) * 8;
    ctx.globalAlpha = Math.min(1, t * 14, (1 - t) * 3);
    drawFlower(ctx, px, py, 5.4 + hash(seed + 3) * 3, seed + t * 5, seed % 3 === 0);
    ctx.globalAlpha = 1;
  }

  /* ---------- Contoh untuk toko ---------- */

  const PERIOD = 0.72; // detik antar kepakan
  const LIFT = 21;
  const WIND = 2.4; // piksel per langkah
  const samplePose = {
    tilt: 0, beat: 0, time: 0, tick: 0, backX: new Float32Array(HISTORY), backY: new Float32Array(HISTORY),
    flaps: Array.from({ length: 3 }, () => ({ id: 0, age: 0, x: 0, y: 0 })),
  };

  const phaseAt = (time) => (((time % PERIOD) + PERIOD) % PERIOD) / PERIOD;
  const bobAt = (time) => LIFT * (0.5 - 4 * phaseAt(time) * (1 - phaseAt(time)));

  function placeSample(time) {
    const phase = phaseAt(time);
    const now = bobAt(time);
    samplePose.time = time;
    samplePose.tick = 600 + time * 60;
    samplePose.beat = phase * PERIOD < 0.24 ? Math.sin(((phase * PERIOD) / 0.24) * Math.PI) : 0;
    samplePose.tilt = -0.32 + phase * 0.62;
    for (let i = 0; i < HISTORY; i++) {
      samplePose.backX[i] = -i * WIND;
      samplePose.backY[i] = bobAt(time - i / 60) - now;
    }
    samplePose.flaps.forEach((flap, i) => {
      flap.id = Math.floor(time / PERIOD) - i + 9;
      flap.age = (phase + i) * PERIOD;
      flap.x = -flap.age * 60 * WIND;
      flap.y = LIFT / 2 - now;
    });
    return now;
  }

  function drawSampleSky(ctx, w, h, time) {
    const flow = still ? 0 : time * 26;
    ctx.fillStyle = '#3db8ea';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#64c6ee';
    ctx.fillRect(0, h * 0.42, w, h);
    ctx.fillStyle = '#8fd6f3';
    ctx.fillRect(0, h * 0.7, w, h);
    ctx.fillStyle = '#e0f4fc';
    for (let i = 0; i < 3; i++) {
      const span = w + 90;
      const x = ((((i * span) / 3 + 30 - flow * (1 + i * 0.2)) % span) + span) % span - 45;
      const y = h * [0.2, 0.62, 0.36][i];
      ctx.beginPath();
      ctx.arc(x - 15, y + 1, 8, 0, TAU);
      ctx.arc(x - 3, y - 5, 12, 0, TAU);
      ctx.arc(x + 12, y, 9, 0, TAU);
      ctx.rect(x - 15, y, 27, 9);
      ctx.fill();
    }
    ctx.fillStyle = '#2f93bd';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, h * 0.93 - 9 * Math.sin((x + flow * 0.8) * 0.032) - 4 * Math.sin((x + flow * 0.8) * 0.071));
    ctx.lineTo(w + 6, h);
    ctx.fill();
  }

  function preview(ctx, w, h, id, time) {
    const skin = SKINS[id];
    const at = still ? 0.16 : time;
    const scale = h / 132;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.scale(scale, scale);
    drawSampleSky(ctx, w / scale, 132, at);
    ctx.translate((w / scale) * (skin.long ? 0.78 : 0.64), 62 + placeSample(at));
    if (!skin.long) ctx.scale(1.3, 1.3);
    if (skin.trail) skin.trail(ctx, samplePose);
    skin.draw(ctx, samplePose);
    ctx.restore();
  }

  /* ---------- Daftar skin ---------- */

  const SKINS = {
    layang: { draw: drawSwallow },
    api: { draw: drawPhoenix, trail: trailFeathers, flapPitch: 0.85, flapSound: 'flappy:api' },
    hantu: { draw: drawOwl, trail: (ctx, pose) => shed(ctx, pose, 3, 90, drawMoonDust), flapPitch: 0.7, flapSound: 'flappy:hantu' },
    cendrawasih: { long: true, draw: drawParadise, trail: (ctx, pose) => shed(ctx, pose, 9, 110, drawBlossom), flapPitch: 1.15, flapSound: 'flappy:bunga' },
  };

  Supis.skins.define(ID, SKINS, preview);
})();
