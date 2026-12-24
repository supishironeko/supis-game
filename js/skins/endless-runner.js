/* Skin Endless Runner: gambar Raka dari belakang dan efeknya. Dipakai game dan toko.
   Semua hanya hiasan: kotak tabrakan dan gerakan diatur di js/games/endless-runner.js.

   Satu skin berisi:
   - draw(ctx, pose)   Raka utuh, titik (0, 0) di telapak kakinya, y negatif ke atas
   - under(ctx, pose)  efek di bawah kakinya, titik (0, 0) di tanah (opsional)
   - jumpPitch, jumpSound  nada dan suara tambahan saat melompat (opsional)

   pose = { mode, phase, lean, squash, h, time, tick, helm, backX, backH, jumpAge, landAge, laneAge, fall }
   - mode          'run', 'air', 'slide', atau 'fall'
   - phase         ayunan langkah    helm: sedang memakai helm bonus, selalu harus terlihat
   - tick          langkah 1/60 detik, dasar umur partikel
   - backX, backH  letak dan tinggi i langkah yang lalu terhadap sekarang
   - jumpAge, landAge, laneAge  detik sejak melompat, mendarat, dan pindah jalur
   - fall          { t, side, slip, clock }, t 0 sampai 1 */
(function () {
  'use strict';

  const Supis = window.Supis;
  const still = Supis.reducedMotion;
  const ID = 'endless-runner';
  const TAU = Math.PI * 2;
  const HISTORY = 60;

  const TEAL = '#1fb8a6';
  const TEAL_DEEP = '#0b655c';
  const CORAL = '#ff6552';
  const COIN = '#ffc531';
  const COIN_DEEP = '#d99a00';
  const CREAM = '#fbeccb';
  const HAIR = '#2a1d1a';

  if (Supis.sound) {
    Supis.sound.define({
      'run:roket': [['noise', 380, 1500, 0.3, 0.26, 0]],
      'run:asap': [['noise', 2600, 500, 0.16, 0.24, 0]],
      'run:petir': [['noise', 5200, 700, 0.14, 0.34, 0], ['sawtooth', 900, 90, 0.16, 0.1, 0], ['noise', 400, 120, 0.36, 0.3, 0.08]],
    });
  }

  /* ---------- Bentuk dasar ---------- */

  const svg = (d) => new Path2D(d);

  function fill(ctx, path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  function solid(ctx, path, color, edge, width) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = width;
    ctx.stroke(path);
    fill(ctx, path, color);
  }

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function round(ctx, x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.fill();
  }

  function disc(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function oval(ctx, x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  }

  function line(ctx, x1, y1, x2, y2, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function joint(ctx, x1, y1, x2, y2, x3, y3, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  }

  const TWINKLE = svg('M0 -1L0.26 -0.26L1 0L0.26 0.26L0 1L-0.26 0.26L-1 0L-0.26 -0.26Z');
  const STAR = svg('M0 -1L0.28 -0.39L0.95 -0.31L0.46 0.15L0.59 0.81L0 0.48L-0.59 0.81L-0.46 0.15L-0.95 -0.31L-0.28 -0.39Z');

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

  /** Letak i langkah yang lalu, dihitung dari sekarang. */
  const ago = (list, steps) => list[Math.min(list.length - 1, Math.max(0, Math.round(steps)))];

  /** Partikel yang lahir setiap `every` langkah. draw(ctx, x, h, t, seed), t = umur 0 sampai 1. */
  function shed(ctx, pose, every, life, draw) {
    if (still) return;
    for (let born = Math.floor(pose.tick / every) * every; pose.tick - born < life && born >= 0; born -= every) {
      const age = pose.tick - born;
      draw(ctx, ago(pose.backX, age), pose.h + ago(pose.backH, age), age / life, born / every);
    }
  }

  /* ---------- Rangka gerak ----------
     Satu rangka untuk semua skin. Penampilannya (look) mengisi:
       leg, arm                    warna atau fungsi gambar kaki dan tangan
       torso(ctx, pose)            badan
       pack(ctx, lift, pose)       yang ada di punggung
       head(ctx, y, pose)          kepala dan penutupnya
       hair, neck                  kepala saat penutupnya terlepas
       hat(ctx, x, y)              penutup kepala yang terlempar saat jatuh */

  function drawLeg(ctx, look, side, lift, out) {
    const knee = -30 - lift * 0.45;
    const foot = -6 - lift;
    const x = side * (11 + out * 0.6);
    joint(ctx, side * 10, -56, side * (12 + out), knee, x, foot, look.legWidth, side < 0 ? look.pants : look.pantsShade);
    if (look.shin) look.shin(ctx, side * (12 + out), knee, x, foot);
    // Kaki yang terangkat memperlihatkan sol sepatunya
    round(ctx, x - 9, foot - 3, 18, lift > 8 ? 17 : 10, 5, look.shoe);
    if (lift > 8) round(ctx, x - 5, foot + 1, 10, 9, 3, look.sole);
  }

  function drawArm(ctx, look, side, swing, spread) {
    const x = side * (28 + spread * 1.6);
    const y = -64 - swing;
    const elbowX = side * (31 + spread);
    const elbowY = -82 - swing * 0.4;
    joint(ctx, side * 19, -97, elbowX, elbowY, x, y, look.armWidth, side < 0 ? look.sleeve : look.sleeveShade);
    if (look.bands) look.bands(ctx, side * 19, -97, elbowX, elbowY, x, y);
    disc(ctx, x, y, look.handSize, look.hand);
  }

  function drawBody(ctx, look, pose) {
    const swing = Math.sin(pose.phase);
    const air = pose.mode === 'air';
    const bob = air || still ? 0 : -Math.abs(Math.cos(pose.phase)) * 5;
    drawLeg(ctx, look, -1, air ? 24 : Math.max(0, swing) * 30, air ? 5 : 0);
    drawLeg(ctx, look, 1, air ? 9 : Math.max(0, -swing) * 30, air ? 7 : 0);
    ctx.translate(0, bob);
    drawArm(ctx, look, -1, air ? 34 : -swing * 18, air ? 9 : 0);
    drawArm(ctx, look, 1, air ? 24 : swing * 18, air ? 9 : 0);
    if (!air) ctx.rotate(swing * 0.035);
    look.torso(ctx, pose);
    look.pack(ctx, air ? -4 : Math.abs(swing) * 2, pose);
    look.head(ctx, -118 + (air ? -3 : 0), pose);
  }

  function drawSliding(ctx, look, pose) {
    // Badan rebah ke belakang, satu kaki lurus ke samping depan, satu tangan menyentuh tanah
    joint(ctx, 8, -20, 28, -18, 45, -9, look.legWidth - 2, look.pantsShade);
    round(ctx, 38, -18, 18, 14, 5, look.shoe);
    joint(ctx, -8, -18, -21, -26, -24, -9, look.legWidth - 2, look.pants);
    round(ctx, -33, -13, 18, 11, 5, look.shoe);
    joint(ctx, -17, -40, -34, -28, -39, -6, look.armWidth, look.sleeve);
    disc(ctx, -39, -6, look.handSize, look.hand);
    joint(ctx, 17, -42, 32, -50, 38, -62, look.armWidth, look.sleeveShade);
    disc(ctx, 38, -62, look.handSize, look.hand);
    ctx.save();
    ctx.translate(0, 58);
    ctx.scale(1, 0.94);
    ctx.rotate(-0.06);
    look.vest(ctx, 40);
    look.pack(ctx, -6, pose);
    ctx.restore();
    ctx.save();
    ctx.translate(-3, 0);
    ctx.scale(0.94, 0.86);
    look.head(ctx, -58, pose);
    ctx.restore();
  }

  /** Jatuh terduduk (menabrak) atau terjengkang (terpeleset), penutup kepalanya melayang. */
  function drawFall(ctx, look, pose) {
    const { t, side, slip, clock } = pose.fall;
    const hop = still ? 0 : Math.sin(Math.PI * t) * 30;
    const back = t * (2 - t);
    ctx.translate(side * 14 * back, 26 * back);
    // Kaki terjulur ke depan, lalu badan duduk di belakangnya
    const seat = 34 * back;
    joint(ctx, -9, -56 + seat, -26 * back - 9, -38 + seat * 0.6, -36 * back - 9, -8 - hop * 0.8, look.legWidth - 2, look.pants);
    joint(ctx, 9, -56 + seat, 26 * back + 9, -38 + seat * 0.6, 34 * back + 9, -8 - hop, look.legWidth - 2, look.pantsShade);
    round(ctx, -36 * back - 20, -14 - hop * 0.8, 20, 14, 5, look.shoe);
    round(ctx, 34 * back, -14 - hop, 20, 14, 5, look.shoe);
    ctx.save();
    ctx.translate(0, seat - hop);
    ctx.rotate(side * 0.16 * back + (still ? 0 : Math.sin(t * Math.PI) * 0.3 * side));
    joint(ctx, -19, -97, -36, -84, -40, -62 + 12 * back, look.armWidth, look.sleeve);
    joint(ctx, 19, -97, 36, -84, 40, -62 + 12 * back, look.armWidth, look.sleeveShade);
    look.vest(ctx, 56);
    look.pack(ctx, 0, pose);
    rect(ctx, -6, -120, 12, 14, look.neck);
    disc(ctx, 0, -129, 14, look.hair);
    ctx.restore();
    // Penutup kepala mendarat di samping
    ctx.save();
    ctx.translate(side * 74 * back, -130 + 122 * back * back - hop * 1.6);
    ctx.rotate(side * (still ? 0.2 : back * 6.5));
    look.hat(ctx, 0, 0, pose);
    ctx.restore();
    if (slip || t < 0.35 || still) return;
    // Bintang pusing berputar di atas kepala
    for (let i = 0; i < 3; i++) {
      const angle = clock * 5 + (i * TAU) / 3;
      disc(ctx, Math.cos(angle) * 30, -116 + Math.sin(angle) * 9, 5, COIN);
    }
  }

  function drawRaka(ctx, look, pose) {
    if (pose.mode === 'fall') {
      drawFall(ctx, look, pose);
      return;
    }
    const squash = still ? 0 : pose.squash;
    ctx.scale(1 + squash * 0.12, 1 - squash * 0.15);
    ctx.rotate(pose.lean * 0.16);
    if (pose.mode === 'slide') drawSliding(ctx, look, pose);
    else drawBody(ctx, look, pose);
  }

  /** Helm bonus dari jalan. */
  function drawHelm(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = COIN;
    ctx.beginPath();
    ctx.arc(0, 0, 25, Math.PI, 0);
    ctx.fill();
    round(ctx, -30, -3, 60, 9, 4, COIN_DEEP);
    rect(ctx, -4, -27, 8, 24, CREAM);
    ctx.restore();
  }

  /* ---------- Raka si Kurir (gratis) ---------- */

  const COURIER = {
    legWidth: 16, armWidth: 10, handSize: 6,
    pants: '#24434f', pantsShade: '#1b343e', shoe: CORAL, sole: CREAM,
    sleeve: '#fff7e6', sleeveShade: '#e3d2b0', hand: '#b9784f', neck: '#b9784f', hair: HAIR,
    vest(ctx, h) {
      round(ctx, -21, h === 40 ? -100 : -108, 42, h, 11, '#fff7e6');
    },
    torso(ctx) {
      COURIER.vest(ctx, 56);
      rect(ctx, -20, -60, 40, 7, '#1b343e');
    },
    /** Kotak paket di punggung, dengan pita dan label. */
    pack(ctx, lift) {
      round(ctx, -26, -112 - lift, 52, 50, 6, TEAL_DEEP);
      round(ctx, -26, -114 - lift, 52, 43, 6, TEAL);
      rect(ctx, -5, -114 - lift, 10, 43, CREAM);
      rect(ctx, -26, -98 - lift, 52, 8, CREAM);
      round(ctx, 8, -86 - lift, 14, 10, 2, CORAL);
    },
    head(ctx, y, pose) {
      rect(ctx, -6, y - 2, 12, 14, '#b9784f');
      disc(ctx, 0, y - 11, 14, HAIR);
      disc(ctx, -14, y - 9, 4, '#b9784f');
      disc(ctx, 14, y - 9, 4, '#b9784f');
      if (pose.helm) drawHelm(ctx, 0, y - 12, 0.82);
      else COURIER.hat(ctx, 0, y - 11);
    },
    /** Caping kurir. */
    hat(ctx, x, y) {
      oval(ctx, x, y, 35, 9, '#c99a45');
      ctx.fillStyle = '#ecc677';
      ctx.beginPath();
      ctx.moveTo(x - 35, y - 1);
      ctx.quadraticCurveTo(x - 9, y - 12, x, y - 27);
      ctx.quadraticCurveTo(x + 9, y - 12, x + 35, y - 1);
      ctx.quadraticCurveTo(x, y + 8, x - 35, y - 1);
      ctx.fill();
      line(ctx, x - 17, y - 9, x + 17, y - 9, 3.5, CORAL);
    },
  };

  /* ---------- Raka Astronot ---------- */

  const SUIT = '#f5f8fc';
  const SUIT_SHADE = '#c9d5e6';
  const SUIT_EDGE = '#27406b';
  const ORANGE = '#ff8a2a';

  const ASTRONAUT = {
    legWidth: 20, armWidth: 15, handSize: 8,
    pants: SUIT, pantsShade: SUIT_SHADE, shoe: SUIT_EDGE, sole: ORANGE,
    sleeve: SUIT, sleeveShade: SUIT_SHADE, hand: ORANGE, neck: SUIT_SHADE, hair: HAIR,
    shin(ctx, x1, y1, x2, y2) {
      line(ctx, x1 - 10, y1 + 1, x1 + 10, y1 + 1, 4, ORANGE);
      line(ctx, x2 - 8, y2 - 8, x2 + 8, y2 - 8, 3, SUIT_EDGE);
    },
    bands(ctx, x1, y1, x2, y2, x3, y3) {
      disc(ctx, (x2 + x3 * 2) / 3, (y2 + y3 * 2) / 3, 7, ORANGE);
      disc(ctx, x2, y2, 6.2, SUIT);
    },
    vest(ctx, h) {
      round(ctx, -26, h === 40 ? -102 : -110, 52, h + 4, 16, SUIT);
    },
    torso(ctx) {
      ASTRONAUT.vest(ctx, 58);
      rect(ctx, -24, -60, 48, 7, ORANGE);
      rect(ctx, -6, -61, 12, 9, SUIT_EDGE);
    },
    /** Dua tabung roket. Apinya makin panjang saat melompat. */
    pack(ctx, lift, pose) {
      if (pose.mode !== 'fall') drawJets(ctx, lift, pose);
      round(ctx, -14, -112 - lift, 28, 44, 6, SUIT_EDGE);
      round(ctx, -11, -109 - lift, 22, 38, 5, '#4f74c4');
      stamp(ctx, STAR, 0, -91 - lift, 9, 0, COIN);
      for (const side of [-1, 1]) {
        const x = side * 19;
        round(ctx, x - 11, -118 - lift, 22, 54, 10, SUIT_EDGE);
        round(ctx, x - 8.5, -115 - lift, 17, 48, 8, '#dfe8f5');
        round(ctx, x - 8.5, -115 - lift, 17, 15, 8, CORAL);
        rect(ctx, x - 5.5, -98 - lift, 4, 26, '#ffffff');
        rect(ctx, x - 8.5, -80 - lift, 17, 5, ORANGE);
        ctx.fillStyle = SUIT_EDGE;
        ctx.beginPath();
        ctx.moveTo(x - 6, -66 - lift);
        ctx.lineTo(x + 6, -66 - lift);
        ctx.lineTo(x + 9, -58 - lift);
        ctx.lineTo(x - 9, -58 - lift);
        ctx.fill();
      }
    },
    head(ctx, y, pose) {
      ASTRONAUT.hat(ctx, 0, y - 12, pose);
      if (pose.helm) drawHelm(ctx, 0, y - 20, 0.98);
    },
    /** Helm kaca bulat, terlihat dari belakang. */
    hat(ctx, x, y, pose) {
      line(ctx, x + 13, y - 18, x + 19, y - 34, 3, SUIT_EDGE);
      disc(ctx, x + 19.5, y - 36, 5, SUIT_EDGE);
      disc(ctx, x + 19.5, y - 36, 3.4, wave(pose.time * 8) > 0.2 ? '#ffe27a' : CORAL);
      disc(ctx, x, y, 25.5, SUIT_EDGE);
      disc(ctx, x, y, 23, SUIT);
      ctx.fillStyle = SUIT_SHADE;
      ctx.beginPath();
      ctx.arc(x, y, 23, 0.1, 1.5);
      ctx.quadraticCurveTo(x + 9, y + 13, x + 22.9, y + 2.3);
      ctx.fill();
      round(ctx, x - 5, y - 23, 10, 34, 4, ORANGE);
      line(ctx, x - 9, y + 13, x + 9, y + 13, 3, SUIT_EDGE);
      line(ctx, x - 7, y + 18, x + 7, y + 18, 3, SUIT_EDGE);
      disc(ctx, x - 12, y - 10, 4, '#ffffff');
    },
  };

  function jet(ctx, x, y, length, width, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - width, y);
    ctx.quadraticCurveTo(x - width * 1.25, y + length * 0.45, x, y + length);
    ctx.quadraticCurveTo(x + width * 1.25, y + length * 0.45, x + width, y);
    ctx.fill();
  }

  function drawJets(ctx, lift, pose) {
    const power = pose.mode === 'air' ? 1.75 : pose.mode === 'slide' ? 0.5 : 1;
    for (const side of [-1, 1]) {
      const length = (27 + wave(pose.time * 38 + side) * 5) * power;
      const y = -60 - lift;
      jet(ctx, side * 19, y, length, 8, '#ff5a2a');
      jet(ctx, side * 19, y, length * 0.74, 5.8, '#ffb52e');
      jet(ctx, side * 19, y, length * 0.42, 3.6, '#fffbe0');
    }
  }

  const STARDUST = ['#fff3b0', '#ffffff', '#7fe3ff', '#ffc531'];

  /** Bintang dari knalpot, tertinggal ke arah kamera. */
  function drawStarTrail(ctx, x, h, t, seed) {
    const side = seed % 2 ? 1 : -1;
    const drop = Math.min(1, t * 2.4);
    const px = x + side * (19 + (6 + hash(seed) * 40) * t);
    const py = (-h - 40) * (1 - drop * drop) + 4 + 92 * t * t;
    const size = (6 + hash(seed + 3) * 5) * (0.7 + t * 0.9);
    const path = seed % 3 ? STAR : TWINKLE;
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.4, t * 9);
    stamp(ctx, path, px, py, size * 1.35, t * 4 + seed, SUIT_EDGE);
    stamp(ctx, path, px, py, size, t * 4 + seed, STARDUST[seed % 4]);
    ctx.globalAlpha = 1;
  }

  /* ---------- Raka Ninja ---------- */

  const CLOTH = '#262a4d';
  const CLOTH_SHADE = '#1a1d38';
  const CLOTH_LIGHT = '#414783';
  const SCARLET = '#ef3b4f';

  /** Pita yang berkibar ke samping belakang, ikut tertinggal saat pindah jalur. */
  function streamer(ctx, pose, x, y, length, side, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 1; i <= 6; i++) {
      const far = i / 6;
      const lag = ago(pose.backX, far * 14) * 0.5;
      const rise = ago(pose.backH, far * 12) * -0.35;
      const flap = wave(pose.time * 13 - i * 0.95 + side) * 6 * far;
      ctx.lineTo(x + side * length * far * 0.85 + lag, y + length * far * 0.42 + flap + rise);
    }
    ctx.stroke();
  }

  const NINJA = {
    legWidth: 15, armWidth: 11, handSize: 5.6,
    pants: CLOTH, pantsShade: CLOTH_SHADE, shoe: '#12142a', sole: CLOTH_LIGHT,
    sleeve: CLOTH, sleeveShade: CLOTH_SHADE, hand: '#b9784f', neck: CLOTH_SHADE, hair: CLOTH,
    shin(ctx, x1, y1, x2, y2) {
      for (let i = 1; i < 4; i++) {
        const t = i / 3.6;
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t;
        line(ctx, x - 5.5, y + 1.5, x + 5.5, y - 1.5, 2.6, '#8f97d6');
      }
    },
    bands(ctx, x1, y1, x2, y2, x3, y3) {
      line(ctx, x2 + (x3 - x2) * 0.35, y2 + (y3 - y2) * 0.35, x3, y3, 8.5, '#8f97d6');
    },
    vest(ctx, h) {
      const y = h === 40 ? -100 : -108;
      round(ctx, -21, y, 42, h, 11, CLOTH);
      ctx.strokeStyle = CLOTH_LIGHT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-15, y + 4);
      ctx.lineTo(12, y + h - 8);
      ctx.stroke();
    },
    torso(ctx, pose) {
      NINJA.vest(ctx, 56);
      streamer(ctx, pose, -6, -58, 26, -1, 6, '#b8243a');
      streamer(ctx, pose, -4, -58, 24, 0.35, 6, SCARLET);
      round(ctx, -22, -65, 44, 11, 4, SCARLET);
      round(ctx, -7, -67, 13, 14, 4, '#b8243a');
    },
    /** Pedang bersarung menyilang di punggung. */
    pack(ctx, lift, pose) {
      ctx.save();
      ctx.translate(0, -lift);
      line(ctx, -23, -57, 20, -115, 9, '#0c0e20');
      line(ctx, -21, -60, 18, -112, 4.6, '#6a2f8f');
      line(ctx, -15, -68, -10, -75, 6, COIN);
      if (pose.mode !== 'fall') { // saat jatuh pedangnya sudah terlepas
        line(ctx, 13, -120, 27, -110, 5.5, COIN);
        line(ctx, 21, -117, 32, -132, 8.5, '#0c0e20');
        line(ctx, 23, -120, 31, -130.5, 4.6, SCARLET);
      }
      ctx.restore();
    },
    head(ctx, y, pose) {
      streamer(ctx, pose, -4, y - 13, 46, -1, 7, '#b8243a');
      streamer(ctx, pose, -2, y - 12, 38, -0.7, 6.5, SCARLET);
      rect(ctx, -7, y - 2, 14, 14, CLOTH_SHADE);
      disc(ctx, 0, y - 11, 17, '#0c0e20');
      disc(ctx, 0, y - 11, 15.2, CLOTH);
      ctx.fillStyle = CLOTH_LIGHT;
      ctx.beginPath();
      ctx.arc(-1, y - 13, 12, Math.PI * 1.05, Math.PI * 1.6);
      ctx.quadraticCurveTo(-5, y - 20, -13, y - 15);
      ctx.fill();
      round(ctx, -16.5, y - 17, 33, 8.5, 3, SCARLET);
      round(ctx, -6, y - 18.5, 11, 11.5, 3.5, '#b8243a');
      if (pose.helm) drawHelm(ctx, 0, y - 14, 0.86);
    },
    /** Saat jatuh, pedangnya yang terlempar. */
    hat(ctx, x, y) {
      line(ctx, x - 30, y + 2, x + 10, y + 2, 7, '#0c0e20');
      line(ctx, x - 29, y + 2, x + 10, y + 2, 4, '#e8f1ff');
      line(ctx, x + 11, y - 6, x + 11, y + 10, 5, COIN);
      line(ctx, x + 14, y + 2, x + 29, y + 2, 7, SCARLET);
    },
  };

  const GHOST_W = 220;
  const GHOST_H = 240;
  const GHOST_EVERY = 3; // langkah
  let ghost = null; // canvas kecil untuk siluet, dibuat saat pertama dipakai
  let ghostTick = 0;
  let ghostMode = '';

  /** Gambar Raka sekali lagi di canvas lain sebagai siluet satu warna.
      Cukup tiap beberapa langkah: bayangannya memang tertinggal, dan HP lambat jadi ringan. */
  function prepareGhost(pose) {
    if (!ghost) {
      const canvas = document.createElement('canvas');
      canvas.width = GHOST_W;
      canvas.height = GHOST_H;
      ghost = canvas.getContext('2d');
    } else if (ghostMode === pose.mode && Math.abs(pose.tick - ghostTick) < GHOST_EVERY) {
      return;
    }
    ghostTick = pose.tick;
    ghostMode = pose.mode;
    ghost.setTransform(1, 0, 0, 1, 0, 0);
    ghost.globalCompositeOperation = 'source-over';
    ghost.clearRect(0, 0, ghost.canvas.width, ghost.canvas.height);
    ghost.setTransform(1, 0, 0, 1, GHOST_W / 2, GHOST_H - 36);
    ghost.lineCap = 'round';
    ghost.lineJoin = 'round';
    ghost.save();
    drawRaka(ghost, NINJA, pose);
    ghost.restore();
    ghost.globalCompositeOperation = 'source-in';
    rect(ghost, -GHOST_W, -GHOST_H, GHOST_W * 2, GHOST_H * 2, '#7a6bff');
  }

  /** Dua bayangan yang tertinggal dan bergoyang di kiri dan kanan. */
  function drawGhosts(ctx, pose) {
    if (pose.mode === 'fall') return;
    prepareGhost(pose);
    for (let i = 2; i >= 1; i--) {
      const side = i === 1 ? -1 : 1;
      const x = ago(pose.backX, i * 6) + side * (17 + i * 5 + wave(pose.time * 3.4 + i) * 7);
      const y = -ago(pose.backH, i * 5);
      ctx.save();
      ctx.globalAlpha *= i === 1 ? 0.5 : 0.34;
      ctx.drawImage(ghost.canvas, x - GHOST_W / 2, y - GHOST_H + 36, GHOST_W, GHOST_H);
      ctx.restore();
    }
  }

  function drawNinja(ctx, pose) {
    drawGhosts(ctx, pose);
    drawRaka(ctx, NINJA, pose);
  }

  /** Kepulan di tempat Raka tadi melompat, mendarat, atau berbelok. */
  function smokeCloud(ctx, pose, age, count, seed) {
    const t = age / 0.55;
    if (t >= 1 || still) return;
    const x = ago(pose.backX, age * 60);
    const spread = 1 - (1 - t) * (1 - t);
    ctx.globalAlpha = Math.min(1, (1 - t) * 1.5);
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU + seed;
        const far = 12 + spread * (34 + hash(i + seed) * 22);
        const size = (9 + hash(i + seed + 5) * 8) * (0.6 + spread * 0.7) * (layer ? 0.72 : 1);
        disc(ctx, x + Math.cos(angle) * far, -9 + Math.sin(angle) * far * 0.42 - spread * 16 + t * t * 26, size, layer ? '#d9d4ff' : '#7f78c4');
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawWisp(ctx, x, h, t, seed) {
    if (h > 6) return;
    const side = seed % 2 ? 1 : -1;
    ctx.globalAlpha = (1 - t) * 0.7;
    disc(ctx, x + side * (12 + 22 * t), -3 + 30 * t * t, 4 + 9 * t, '#aaa3ea');
    ctx.globalAlpha = 1;
  }

  /* ---------- Raka Gatotkaca, dari wayang: praba emas, gelung supit urang, dan jubah ---------- */

  const GOLD = '#f6bd35';
  const GOLD_LIGHT = '#ffe89a';
  const GOLD_EDGE = '#7a4308';
  const MAROON = '#a81c2b';
  const MAROON_DEEP = '#6f0f1f';
  const JET = '#1c1418';
  const JADE = '#25c08a';

  const PRABA = svg('M0 -140C5 -131 12 -130 17 -137C19 -128 25 -126 33 -134C33 -125 38 -121 49 -127C46 -118 48 -113 57 -112C49 -107 47 -101 52 -94C43 -95 38 -91 38 -83C30 -86 24 -82 20 -74C12 -80 6 -78 0 -68C-6 -78 -12 -80 -20 -74C-24 -82 -30 -86 -38 -83C-38 -91 -43 -95 -52 -94C-47 -101 -49 -107 -57 -112C-48 -113 -46 -118 -49 -127C-38 -121 -33 -125 -33 -134C-25 -126 -19 -128 -17 -137C-12 -130 -5 -131 0 -140Z');
  const PRABA_RED = svg('M0 -126C8 -119 18 -120 26 -121C30 -114 36 -110 41 -108C37 -103 34 -98 32 -94C24 -95 17 -91 13 -87C8 -89 4 -87 0 -82C-4 -87 -8 -89 -13 -87C-17 -91 -24 -95 -32 -94C-34 -98 -37 -103 -41 -108C-36 -110 -30 -114 -26 -121C-18 -120 -8 -119 0 -126Z');
  const PRABA_VEIN = svg('M0 -122L0 -88M7 -112C15 -116 23 -115 30 -109M9 -103C15 -105 22 -104 26 -100M-7 -112C-15 -116 -23 -115 -30 -109M-9 -103C-15 -105 -22 -104 -26 -100');
  // Gelung supit urang: dua lengkung seperti capit udang yang bertemu di puncak kepala
  const CLAW = svg('M3 4C19 2 27 -9 24 -23C21 -36 9 -43 -2 -39C7 -36 13 -29 12 -21C11 -12 3 -9 -3 -6Z');
  const CLAW_TRIM = svg('M7 0C18 -3 23 -11 21 -22C19 -31 12 -36 6 -37');
  const DIADEM = svg('M-19 -1C-21 -8 -19 -13 -15 -17L-11 -11L-6 -19L0 -12L6 -19L11 -11L15 -17C19 -13 21 -8 19 -1C15 3 12 4 10 9L4 8L0 15L-4 8L-10 9C-12 4 -15 3 -19 -1Z');
  const EAR_WING = svg('M15 2C22 0 27 -5 29 -13C31 -6 31 3 25 8C21 11 17 9 15 2Z');

  const HERO = {
    legWidth: 17, armWidth: 11.5, handSize: 6.4,
    pants: '#5a2b17', pantsShade: '#45200f', shoe: '#b9784f', sole: '#8f5836',
    sleeve: '#b9784f', sleeveShade: '#a4673f', hand: '#b9784f', neck: '#b9784f', hair: JET,
    shin(ctx, x1, y1, x2, y2) {
      line(ctx, x1 + (x2 - x1) * 0.3, y1 + (y2 - y1) * 0.3, x2, y2, 11, '#b9784f');
      line(ctx, x1 - 8, y1 + 5, x1 + 8, y1 + 5, 4.5, GOLD);
      line(ctx, x2 - 6, y2 - 5, x2 + 6, y2 - 5, 4.5, GOLD);
    },
    bands(ctx, x1, y1, x2, y2, x3, y3) {
      const x = (x1 + x2 * 1.4) / 2.4;
      const y = (y1 + y2 * 1.4) / 2.4;
      disc(ctx, x, y, 7.6, GOLD_EDGE);
      disc(ctx, x, y, 6.2, GOLD);
      disc(ctx, x, y, 2.4, JADE);
      disc(ctx, x2 + (x3 - x2) * 0.72, y2 + (y3 - y2) * 0.72, 6.6, GOLD);
    },
    vest(ctx, h) {
      round(ctx, -21, h === 40 ? -100 : -108, 42, h, 11, JET);
    },
    torso(ctx) {
      HERO.vest(ctx, 56);
      rect(ctx, -21, -61, 42, 9, GOLD);
    },
    pack(ctx, lift, pose) {
      if (pose.mode === 'slide') drawCape(ctx, pose, -62, 26);
      else drawCape(ctx, pose, pose.mode === 'air' ? -36 : -22, pose.mode === 'air' ? 46 : 27);
      ctx.save();
      ctx.translate(0, -21 - lift * 0.5);
      ctx.scale(0.8, 0.8);
      solid(ctx, PRABA, GOLD, GOLD_EDGE, 3.6);
      fill(ctx, PRABA_RED, MAROON);
      ctx.strokeStyle = GOLD_LIGHT;
      ctx.lineWidth = 2;
      ctx.stroke(PRABA_VEIN);
      disc(ctx, 0, -105, 7.4, GOLD_EDGE);
      disc(ctx, 0, -105, 5.8, JADE);
      disc(ctx, -1.6, -107, 1.8, '#d8ffef');
      ctx.restore();
    },
    head(ctx, y, pose) {
      rect(ctx, -6, y - 2, 12, 9, '#b9784f');
      disc(ctx, 0, y - 11, 15, JET);
      if (pose.helm) {
        drawHelm(ctx, 0, y - 12, 0.86);
        return;
      }
      HERO.hat(ctx, 0, y - 11, pose);
    },
    hat(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);
      for (let side = 1; side >= -1; side -= 2) {
        ctx.save();
        ctx.scale(side, 1);
        solid(ctx, CLAW, JET, GOLD_EDGE, 4.6);
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 2.6;
        ctx.stroke(CLAW_TRIM);
        solid(ctx, EAR_WING, GOLD, GOLD_EDGE, 2.4);
        ctx.restore();
      }
      solid(ctx, DIADEM, GOLD, GOLD_EDGE, 2.8);
      disc(ctx, 0, -4, 5.4, GOLD_EDGE);
      disc(ctx, 0, -4, 4.2, MAROON);
      disc(ctx, 0, 6, 1.9, JADE);
      disc(ctx, -10, -5, 2.2, JADE);
      disc(ctx, 10, -5, 2.2, JADE);
      ctx.restore();
    },
  };

  const HEM = 10;
  const hemX = new Float32Array(HEM + 1);
  const hemY = new Float32Array(HEM + 1);

  /** Jubah dari bahu sampai hem, melebar dan berombak. Saat melompat terangkat, saat berbelok tertinggal. */
  function drawCape(ctx, pose, hem, half) {
    const lag = ago(pose.backX, 9) * 0.55;
    const rise = Math.max(-14, Math.min(20, ago(pose.backH, 7) * 0.4));
    for (let i = 0; i <= HEM; i++) {
      const u = (i / HEM) * 2 - 1;
      hemX[i] = u * (half + wave(pose.time * 7) * 3) + lag;
      // Tengahnya terbelah ke atas, jadi terbaca sebagai jubah dan kakinya tetap terlihat
      hemY[i] = hem + rise + wave(pose.time * 11 + i * 1.25) * 4 - (1 - Math.abs(u)) ** 2 * 20 - (Math.abs(u) > 0.9 ? 5 : 0);
    }
    ctx.lineJoin = 'round';
    traceCape(ctx);
    ctx.strokeStyle = MAROON_DEEP;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = MAROON;
    ctx.fill();
    drawFolds(ctx);
    // Pinggiran emas dan motif kawung
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    for (let i = 0; i <= HEM; i++) ctx.lineTo(hemX[i], hemY[i] - 3);
    ctx.stroke();
    for (let i = 1; i < HEM; i += i === 3 ? 4 : 2) {
      const x = hemX[i] * 0.93;
      const y = hemY[i] - 15;
      stamp(ctx, KAWUNG, x, y, 6, 0, GOLD_LIGHT);
    }
  }

  const KAWUNG = svg('M0 0C-0.9 -0.35 -0.9 -0.9 -0.75 -0.75C-0.35 -0.9 -0.1 -0.6 0 0C0.1 -0.6 0.35 -0.9 0.75 -0.75C0.9 -0.35 0.6 -0.1 0 0C0.6 0.1 0.9 0.35 0.75 0.75C0.35 0.9 0.1 0.6 0 0C-0.1 0.6 -0.35 0.9 -0.75 0.75C-0.9 0.35 -0.6 0.1 0 0Z');

  function traceCape(ctx) {
    ctx.beginPath();
    ctx.moveTo(-19, -108);
    ctx.quadraticCurveTo((hemX[0] - 26) / 2 - 2, (hemY[0] - 100) / 2, hemX[0], hemY[0]);
    for (let i = 1; i <= HEM; i++) ctx.lineTo(hemX[i], hemY[i]);
    ctx.quadraticCurveTo((hemX[HEM] + 26) / 2 + 2, (hemY[HEM] - 100) / 2, 19, -108);
    ctx.closePath();
  }

  function drawFolds(ctx) {
    ctx.fillStyle = MAROON_DEEP;
    ctx.beginPath();
    for (let i = 1; i < HEM; i += 2) {
      const top = (i / HEM) * 2 - 1;
      ctx.moveTo(top * 12, -96);
      ctx.lineTo(hemX[i], hemY[i]);
      ctx.lineTo((hemX[i] + hemX[i + 1]) / 2, hemY[i + 1]);
    }
    ctx.fill();
  }

  /** Satu kilat bergerigi dari (x1, y1) ke (x2, y2). */
  function traceBolt(ctx, x1, y1, x2, y2, seed, rough) {
    const steps = 5;
    ctx.moveTo(x1, y1);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const off = i === steps ? 0 : (hash(seed + i * 3.7) - 0.5) * rough;
      ctx.lineTo(x1 + (x2 - x1) * t + off, y1 + (y2 - y1) * t + off * 0.4);
    }
  }

  function strokeBolts(ctx, width) {
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = '#2f7de0';
    ctx.lineWidth = width * 2.6;
    ctx.stroke();
    ctx.strokeStyle = '#8fe6ff';
    ctx.lineWidth = width * 1.6;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = width * 0.8;
    ctx.stroke();
    ctx.lineJoin = 'round';
  }

  /** Kilat menyambar tanah saat melompat, menyebar lagi saat mendarat, dan memercik kecil saat berlari. */
  function drawLightning(ctx, pose) {
    if (pose.mode === 'fall') return;
    const beat = still ? 3 : Math.floor(pose.time * 18);
    if (pose.mode === 'air') {
      const strong = Math.max(0.35, 1 - pose.jumpAge * 1.6);
      ctx.globalAlpha = Math.min(1, strong + 0.25);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? 1 : -1;
        traceBolt(ctx, side * (12 + i * 7), -pose.h - 16, side * (22 + i * 16) + (hash(beat + i) - 0.5) * 24, 2 + (i % 3) * 5, beat * 5 + i, 24);
      }
      strokeBolts(ctx, 1.4 + strong * 1.8);
    } else if (beat % 4 < 2) {
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      const side = hash(Math.floor(beat / 4)) > 0.5 ? 1 : -1;
      traceBolt(ctx, side * 14, -12, side * (36 + hash(beat) * 14), 5, beat, 14);
      traceBolt(ctx, -side * 12, -4, -side * (26 + hash(beat + 2) * 12), 9, beat + 7, 10);
      strokeBolts(ctx, 1.3);
    }
    drawShock(ctx, pose, beat);
    ctx.globalAlpha = 1;
  }

  function drawShock(ctx, pose, beat) {
    const age = Math.min(pose.landAge, pose.jumpAge);
    const t = age / 0.4;
    if (t >= 1 || still) return;
    const x = ago(pose.backX, age * 60);
    const reach = 26 + 74 * (1 - (1 - t) * (1 - t));
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = '#8fe6ff';
    ctx.lineWidth = 5 * (1 - t) + 1;
    ctx.beginPath();
    ctx.ellipse(x, 2, reach, reach * 0.24, 0, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * TAU + 0.4;
      traceBolt(ctx, x + Math.cos(angle) * 16, 2 + Math.sin(angle) * 5, x + Math.cos(angle) * reach, 2 + Math.sin(angle) * reach * 0.3, beat + i * 11, 13);
    }
    strokeBolts(ctx, 1.6);
  }

  /** Lampu di sekitar kepala dan bahu, berdenyut pelan. */
  function drawAura(ctx, pose) {
    if (!drawAura.glow) {
      const glow = document.createElement('canvas').getContext('2d').createRadialGradient(0, 0, 0.2, 0, 0, 1);
      glow.addColorStop(0, 'rgba(255, 222, 120, 0.75)');
      glow.addColorStop(1, 'rgba(255, 222, 120, 0)');
      drawAura.glow = glow;
    }
    if (pose.mode === 'fall') return;
    const size = 82 + wave(pose.time * 4) * 5;
    ctx.save();
    ctx.translate(0, pose.mode === 'slide' ? -46 : -106);
    ctx.scale(size, size);
    ctx.fillStyle = drawAura.glow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  /* ---------- Contoh untuk toko ---------- */

  const CYCLE = 2.6; // detik, satu lompatan tiap putaran
  const JUMP_AT = 1.5;
  const JUMP_TIME = 0.66;
  const JUMP_HEIGHT = 26;
  const samplePose = {
    mode: 'run', phase: 0, lean: 0, squash: 0, h: 0, time: 0, tick: 0, helm: false,
    backX: new Float32Array(HISTORY), backH: new Float32Array(HISTORY), jumpAge: 9, landAge: 9, laneAge: 9,
    fall: { t: 0, side: 1, slip: false, clock: 0 },
  };

  const swayAt = (time) => Math.sin(time * 1.9) * 15;
  const cycleAt = (time) => ((time % CYCLE) + CYCLE) % CYCLE;

  function heightAt(time) {
    const t = (cycleAt(time) - JUMP_AT) / JUMP_TIME;
    return t > 0 && t < 1 ? 4 * JUMP_HEIGHT * t * (1 - t) : 0;
  }

  function placeSample(time) {
    const at = cycleAt(time);
    const h = heightAt(time);
    const landed = at - JUMP_AT - JUMP_TIME;
    samplePose.mode = h > 0 ? 'air' : 'run';
    samplePose.phase = time * 11;
    samplePose.lean = Math.cos(time * 1.9) * 0.45;
    samplePose.h = h;
    samplePose.time = time;
    samplePose.tick = 600 + time * 60;
    samplePose.jumpAge = at >= JUMP_AT ? at - JUMP_AT : 9;
    samplePose.landAge = landed >= 0 ? landed : 9;
    samplePose.squash = landed >= 0 ? Math.max(0, 1 - landed * 8) : 0;
    for (let i = 0; i < HISTORY; i++) {
      samplePose.backX[i] = swayAt(time - i / 60) - swayAt(time);
      samplePose.backH[i] = heightAt(time - i / 60) - h;
    }
  }

  function drawSampleStreet(ctx, w, time) {
    const horizon = 74;
    const flow = still ? 0.3 : time * 1.7;
    [['#2b7774', 0], ['#7fb39a', 26], ['#f3c57c', 46], ['#fbdc9b', 62]].forEach(([color, y]) => rect(ctx, 0, y, w, 80, color));
    disc(ctx, w * 0.76, 52, 17, '#fff0c2');
    ctx.fillStyle = '#245c60';
    ctx.beginPath();
    ctx.moveTo(0, horizon + 1);
    for (let i = 0; i <= 12; i++) ctx.lineTo((i / 12) * w, horizon - 5 - hash(i + 2) * 15 * (i % 2 ? 1 : 0.4));
    ctx.lineTo(w, horizon + 1);
    ctx.fill();
    rect(ctx, 0, horizon, w, 140, '#5f7d58');
    const road = (half, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(w / 2 - half * 0.1, horizon);
      ctx.lineTo(w / 2 + half * 0.1, horizon);
      ctx.lineTo(w / 2 + half, 210);
      ctx.lineTo(w / 2 - half, 210);
      ctx.fill();
    };
    road(172, '#d8b98a');
    road(138, CREAM);
    road(128, '#5a6a70');
    ctx.fillStyle = '#a9b5b2';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const near = (i + (flow % 1)) / 6;
      const a = near ** 2.6;
      const b = (near + 0.07) ** 2.6;
      for (const side of [-1, 1]) {
        const x = (k) => w / 2 + side * (4.6 + 41 * k);
        const y = (k) => horizon + 136 * k;
        ctx.moveTo(x(a) - 0.4 - 2 * a, y(a));
        ctx.lineTo(x(a) + 0.4 + 2 * a, y(a));
        ctx.lineTo(x(b) + 0.4 + 2 * b, y(b));
        ctx.lineTo(x(b) - 0.4 - 2 * b, y(b));
      }
    }
    ctx.fill();
  }

  function preview(ctx, w, h, id, time) {
    const skin = SKINS[id];
    const at = still ? 1.72 : time;
    const scale = h / 204;
    const wide = w / scale;
    placeSample(at);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.scale(scale, scale);
    drawSampleStreet(ctx, wide, at);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.translate(wide / 2 + swayAt(at), 188);
    ctx.scale(0.86, 0.86);
    if (skin.under) skin.under(ctx, samplePose);
    oval(ctx, 0, 0, 30 * (1 - samplePose.h / 260), 9, 'rgba(13, 34, 41, 0.3)');
    ctx.translate(0, -samplePose.h);
    skin.draw(ctx, samplePose);
    ctx.restore();
  }

  /* ---------- Daftar skin ---------- */

  const SKINS = {
    kurir: { draw: (ctx, pose) => drawRaka(ctx, COURIER, pose) },
    astronot: {
      draw: (ctx, pose) => drawRaka(ctx, ASTRONAUT, pose),
      under: (ctx, pose) => shed(ctx, pose, 4, 46, drawStarTrail),
      jumpPitch: 0.85,
      jumpSound: 'run:roket',
    },
    ninja: {
      draw: drawNinja,
      under(ctx, pose) {
        shed(ctx, pose, 6, 26, drawWisp);
        smokeCloud(ctx, pose, pose.jumpAge, 9, 1);
        smokeCloud(ctx, pose, pose.landAge, 9, 4);
        smokeCloud(ctx, pose, pose.laneAge, 7, 8);
      },
      jumpPitch: 1.2,
      jumpSound: 'run:asap',
    },
    gatotkaca: {
      draw(ctx, pose) {
        drawAura(ctx, pose);
        drawRaka(ctx, HERO, pose);
      },
      under: drawLightning,
      jumpPitch: 0.75,
      jumpSound: 'run:petir',
    },
  };

  Supis.skins.define(ID, SKINS, preview);
})();
