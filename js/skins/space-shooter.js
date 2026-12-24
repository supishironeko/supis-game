/* Skin Space Shooter: gambar pesawat, tembakan, jejak, dan ledakannya. Dipakai game dan toko.
   Semua hanya hiasan: ukuran tabrakan dan kecepatan diatur di js/games/space-shooter.js.

   Satu skin berisi:
   - sparks               warna serpihan saat pesawat kena
   - ship(ctx, time)      pesawat, titik nol di tengah badan, hidung ke atas
   - trail(ctx, trace, time)  jejak di belakang pesawat (opsional). trace = { x, y, size }: posisi lama terhadap pesawat
   - shot(ctx, time, seed)    satu tembakan, menghadap ke atas
   - blast(ctx, t, seed, big) ledakan musuh, t 0 sampai 1 (opsional), selama blastTime detik
   - boom                 suara tambahan untuk ledakan (opsional) */
(function () {
  'use strict';

  const Supis = window.Supis;
  const still = Supis.reducedMotion;
  const ID = 'space-shooter';
  const TAU = Math.PI * 2;
  const TRACE_SIZE = 34; // langkah 1/60 detik
  const TRACE_FLOW = 240; // piksel per detik, jejak tertinggal ke bawah

  const HULL = '#ffffff';
  const COIN = '#ffc531';
  const NIGHT = '#181857';
  const DARK = '#121241';

  if (Supis.sound) {
    Supis.sound.define({
      'space-shooter:es': [['triangle', 2637, 1760, 0.14, 0.12, 0], ['triangle', 3520, 2637, 0.1, 0.08, 0.05]],
      'space-shooter:petir': [['noise', 5200, 700, 0.12, 0.3, 0], ['sawtooth', 1400, 180, 0.1, 0.07, 0]],
      'space-shooter:kembang': [['noise', 3400, 1500, 0.1, 0.24, 0.05], ['square', 1568, 1976, 0.05, 0.05, 0.1], ['noise', 6200, 4200, 0.22, 0.14, 0.18]],
    });
  }

  /* ---------- Bantuan ---------- */

  function poly(points) {
    const path = new Path2D();
    path.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
    path.closePath();
    return path;
  }
  const svg = (d) => new Path2D(d);

  function fill(ctx, path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  /** Gambar sisi kanan, lalu cerminannya. */
  function both(ctx, draw) {
    for (let side = 1; side >= -1; side -= 2) {
      ctx.save();
      ctx.scale(side, 1);
      draw(side);
      ctx.restore();
    }
  }

  function hash(n) {
    const value = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return value - Math.floor(value);
  }

  const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);

  /** Pita yang mengikuti jejak dan menipis di ujungnya. from sampai to: bagian jejak yang dipakai (0 sampai 1). */
  function ribbon(ctx, trace, offsetX, startY, width, to, wave, color) {
    const last = Math.max(2, Math.floor((trace.size - 1) * to));
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i <= last; i++) {
      const w = width * (1 - i / last) ** 0.75;
      ctx.lineTo(trace.x[i] + offsetX + Math.sin(i * 0.42 - wave) * i * 0.09 - w, trace.y[i] + startY);
    }
    for (let i = last; i >= 0; i--) {
      const w = width * (1 - i / last) ** 0.75;
      ctx.lineTo(trace.x[i] + offsetX + Math.sin(i * 0.42 - wave) * i * 0.09 + w, trace.y[i] + startY);
    }
    ctx.fill();
  }

  const STAR = poly([0, -5, 1.2, -1.2, 5, 0, 1.2, 1.2, 0, 5, -1.2, 1.2, -5, 0, -1.2, -1.2]);
  const EMBER = poly([0, -5, 3, 0, 0, 5, -3, 0]);

  /** Butiran yang hanyut di sepanjang jejak, makin jauh makin kecil. */
  function motes(ctx, trace, count, spread, startY, time, path, colors) {
    for (let i = 0; i < count; i++) {
      const life = (hash(i) + (still ? 0 : time * (0.9 + hash(i + 20) * 0.6))) % 1;
      const at = Math.floor(life * (trace.size - 1));
      const size = (1 - life) * (0.5 + hash(i + 40) * 0.6);
      ctx.save();
      ctx.translate(trace.x[at] + (hash(i + 60) - 0.5) * spread * (0.5 + life), trace.y[at] + startY);
      ctx.rotate(still ? 0 : time * 3 + i);
      ctx.scale(size, size);
      fill(ctx, path, colors[i % colors.length]);
      ctx.restore();
    }
  }

  /* ---------- Perintis (gratis) ---------- */

  const PERINTIS = {
    wings: poly([0, -6, 22, 12, 22, 19, 8, 15, -8, 15, -22, 19, -22, 12]),
    hull: poly([0, -24, 8, -4, 9, 16, -9, 16, -8, -4]),
    shade: poly([0, -24, 8, -4, 9, 16, 0, 16]),
    glass: poly([0, -11, 4, -1, 0, 5, -4, -1]),
    flame: poly([-5, 17, 5, 17, 0, 31]),
    shot: poly([0, -10, 3.5, -4, 3, 8, -3, 8, -3.5, -4]),
  };

  const perintis = {
    sparks: [HULL, COIN],
    ship(ctx, time) {
      if (!still) {
        ctx.save();
        ctx.translate(0, 17);
        ctx.scale(1, 0.75 + 0.25 * Math.sin(time * 34));
        ctx.translate(0, -17);
        fill(ctx, PERINTIS.flame, COIN);
        ctx.restore();
      }
      fill(ctx, PERINTIS.wings, '#5b5be6');
      fill(ctx, PERINTIS.hull, HULL);
      fill(ctx, PERINTIS.shade, '#c9c9f7');
      fill(ctx, PERINTIS.glass, DARK);
    },
    shot(ctx) {
      fill(ctx, PERINTIS.shot, COIN);
    },
  };

  /* ---------- Komet: kristal es dengan sirip sabit ---------- */

  const KOMET = {
    fin: svg('M6 -4 Q17 -2 20 -9 Q23 -15 20 -23 Q31 -10 27 5 Q23 17 9 18 Q13 8 6 -4Z'),
    finEdge: svg('M20 -23 Q31 -10 27 5 Q23 17 9 18 Q20 13 22.5 2 Q24.5 -10 20 -23Z'),
    body: poly([0, -28, 7, -14, 10, 2, 6, 17, 0, 22, -6, 17, -10, 2, -7, -14]),
    shade: poly([0, -28, 7, -14, 10, 2, 6, 17, 0, 22, 0, 4, 3, -8]),
    facet: poly([0, 4, 10, 2, 6, 17, 0, 22]),
    facetLight: poly([0, -28, -7, -14, -3, -8]),
    glass: poly([0, -9, 4, 0, 0, 8, -4, 0]),
    glint: poly([-1, -6, -3, 0, -1, 2]),
    orbit: poly([0, -5, 2.6, 0, 0, 5, -2.6, 0]),
    shot: poly([0, -14, 4.5, -5, 3, 7, 0, 11, -3, 7, -4.5, -5]),
    shotShade: poly([0, -14, 4.5, -5, 3, 7, 0, 11, 0, -3]),
    arm: svg('M-1.5 0 L-1.5 -26 L0 -30 L1.5 -26 L1.5 0Z M0 -14 L8 -21 L9.5 -19 L0 -10 L-9.5 -19 L-8 -21Z'),
  };
  const ICE = { white: '#f2fdff', light: '#a9e8ff', mid: '#5cc0f5', blue: '#2d86ea', deep: '#2a55cf' };
  const ICE_SPARKS = [ICE.white, ICE.light, '#ffe98a'];

  const komet = {
    sparks: [ICE.white, ICE.mid],
    boom: 'space-shooter:es',
    blastTime: 0.55,
    trail(ctx, trace, time) {
      const wave = still ? 0 : time * 13;
      ribbon(ctx, trace, 0, 6, 14, 1, wave, ICE.deep);
      ribbon(ctx, trace, 0, 8, 9.5, 0.86, wave + 0.5, ICE.mid);
      ribbon(ctx, trace, 0, 10, 4.5, 0.68, wave + 1, ICE.white);
      ribbon(ctx, trace, -22, 6, 2.6, 0.5, wave, ICE.light);
      ribbon(ctx, trace, 22, 6, 2.6, 0.5, wave, ICE.light);
      motes(ctx, trace, 9, 44, 12, time, STAR, ICE_SPARKS);
    },
    ship(ctx, time) {
      both(ctx, () => {
        fill(ctx, KOMET.fin, ICE.blue);
        fill(ctx, KOMET.finEdge, ICE.light);
      });
      fill(ctx, KOMET.body, ICE.white);
      fill(ctx, KOMET.shade, ICE.light);
      fill(ctx, KOMET.facet, ICE.mid);
      fill(ctx, KOMET.facetLight, '#ffffff');
      fill(ctx, KOMET.glass, '#173a8c');
      fill(ctx, KOMET.glint, ICE.light);
      // Dua serpih es mengitari badan.
      const turn = still ? 0.6 : time * 2.6;
      for (let i = 0; i < 2; i++) {
        const angle = turn + i * Math.PI;
        const size = 0.75 + 0.3 * Math.sin(angle);
        ctx.save();
        ctx.translate(Math.cos(angle) * 17, 6 + Math.sin(angle) * 6);
        ctx.rotate(0.4);
        ctx.scale(size, size);
        fill(ctx, KOMET.orbit, i ? '#ffe98a' : ICE.white);
        ctx.restore();
      }
    },
    shot(ctx, time, seed) {
      fill(ctx, KOMET.shot, ICE.light);
      fill(ctx, KOMET.shotShade, ICE.white);
      ctx.fillStyle = ICE.mid;
      const drop = still ? 4 : ((time * 5 + seed * 0.37) % 1) * 9;
      ctx.fillRect(-1.5, 13 + drop, 3, 4);
    },
    blast(ctx, t, seed, big) {
      const size = (big ? 1.35 : 0.85) * (0.35 + 0.75 * easeOut(t));
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
      ctx.save();
      ctx.rotate(hash(seed) + (still ? 0 : t * 0.7));
      ctx.scale(size, size);
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 6);
        fill(ctx, KOMET.arm, i % 2 ? ICE.light : ICE.mid);
        ctx.restore();
      }
      ctx.restore();
      for (let i = 0; i < 7; i++) {
        const angle = (i / 7) * TAU + hash(seed + i);
        const far = (big ? 54 : 34) * easeOut(t) * (0.6 + 0.5 * hash(seed + i + 9));
        ctx.save();
        ctx.translate(Math.cos(angle) * far, Math.sin(angle) * far);
        ctx.rotate(angle + 1.57);
        ctx.scale(1 - t * 0.6, 1 - t * 0.6);
        fill(ctx, KOMET.orbit, i % 3 ? ICE.mid : ICE.white);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  };

  /* ---------- Kumbang Baja: kumbang badak dengan sayap mengepak ---------- */

  const KUMBANG = {
    membrane: svg('M0 0 Q12 -13 27 -10 Q35 -7 30 2 Q22 12 4 7Z'),
    membraneLow: svg('M0 2 Q14 3 23 13 Q26 21 18 21 Q8 19 0 8Z'),
    veins: svg('M2 1 L27 -5 L27 -3.8 L2 2.2Z M3 2 L25 3 L25 4.2 L3 3.2Z'),
    shell: svg('M1 -7 Q12 -9 15 1 Q17 14 8 24 Q2 20 1 12Z'),
    shellShade: svg('M12.5 -4 Q17 14 8 24 Q6 22.6 4.5 21 Q12 12 12.5 -4Z'),
    shellMark: svg('M4 -3 L10 -2 L11 3 L4.5 2Z M4.5 6 L11 7 L10 12 L4 11Z'),
    belly: svg('M-6 -6 L6 -6 L7 10 Q5 22 0 25 Q-5 22 -7 10Z'),
    thorax: svg('M-11 -7 Q-12 -15 -6 -18 L6 -18 Q12 -15 11 -7 Q0 -2 -11 -7Z'),
    thoraxLight: svg('M-8 -9 Q-9 -14 -5 -16 L1 -16 Q-4 -13 -4 -8Z'),
    head: svg('M-6 -17 Q-5 -23 0 -23 Q5 -23 6 -17Z'),
    horn: svg('M-2.5 -21 Q-3 -28 -9 -33 Q-1 -33 0 -28 Q1 -33 9 -33 Q3 -28 2.5 -21Z'),
    eye: svg('M4 -20 L8 -21 L7.5 -17 L4.5 -17Z'),
    leg: svg('M8 -12 L18 -18 L21 -25 L23 -24 L20.5 -16 L9 -8Z M9 8 L16 13 L15 22 L13 22 L13.5 14.5 L8 12Z'),
    shot: poly([3, -15, -5, 1, -0.5, 1, -3.5, 14, 6, -3, 1.5, -3, 6, -15]),
    shotCore: poly([2, -10, -1.5, -1, 2, -1, -0.5, 7, 3, -1.5, 0.5, -1.5, 3.5, -10]),
    ray: poly([-1.5, -8, 3, -17, -1, -16, 1, -27, 5, -18, 1.5, -19, 2, -8]),
    hex: poly([0, -13, 11, -6.5, 11, 6.5, 0, 13, -11, 6.5, -11, -6.5]),
  };
  const STEEL = { light: '#c3d3e2', mid: '#8299b0', shade: '#5a7089', dark: '#2c3b52', volt: '#ffe14d', cyan: '#5ff0e0' };

  /** Garis petir dari satu titik ke titik lain, bentuknya berganti beberapa kali per detik. */
  function arc(ctx, x0, y0, x1, y1, seed, wide) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      ctx.lineTo(x0 + (x1 - x0) * t + (hash(seed + i) - 0.5) * wide, y0 + (y1 - y0) * t + (hash(seed + i + 5) - 0.5) * wide);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  const kumbang = {
    sparks: [STEEL.light, STEEL.volt],
    boom: 'space-shooter:petir',
    blastTime: 0.5,
    trail(ctx, trace, time) {
      const frame = still ? 0 : Math.floor(time * 16);
      ctx.lineJoin = 'miter';
      for (let side = -1; side <= 1; side++) {
        const long = side ? 14 : 21;
        ctx.lineWidth = side ? 2.2 : 3;
        ctx.strokeStyle = side ? STEEL.cyan : STEEL.volt;
        ctx.beginPath();
        for (let i = 0; i <= long; i += 3) {
          const zig = i ? (hash(frame + i * 3 + side * 7) - 0.5) * 11 : 0;
          ctx.lineTo(trace.x[i] + side * 9 + zig, trace.y[i] + 20);
        }
        ctx.stroke();
      }
    },
    ship(ctx, time) {
      const flap = still ? 0.2 : Math.sin(time * 30);
      both(ctx, () => {
        fill(ctx, KUMBANG.leg, STEEL.dark);
        ctx.save();
        ctx.translate(7, -4);
        ctx.rotate(-0.12 + flap * 0.42);
        ctx.scale(1, 0.8 + 0.2 * flap);
        ctx.globalAlpha *= 0.85;
        fill(ctx, KUMBANG.membraneLow, '#8fe9e2');
        fill(ctx, KUMBANG.membrane, '#c9fbf3');
        fill(ctx, KUMBANG.veins, '#4fb9bb');
        ctx.restore();
      });
      fill(ctx, KUMBANG.belly, STEEL.dark);
      // Lampu di perut menyala bergantian.
      const lit = still ? 1 : Math.floor(time * 9) % 4;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i === lit ? '#ffffff' : STEEL.volt;
        ctx.fillRect(-4 + i * 0.4, 1 + i * 5, 8 - i * 0.8, 3);
      }
      both(ctx, () => {
        ctx.translate(2, -6);
        ctx.rotate(-0.36 - (still ? 0 : flap * 0.05));
        ctx.translate(-1, 6);
        fill(ctx, KUMBANG.shell, STEEL.mid);
        fill(ctx, KUMBANG.shellShade, STEEL.shade);
        fill(ctx, KUMBANG.shellMark, STEEL.volt);
      });
      fill(ctx, KUMBANG.head, STEEL.dark);
      fill(ctx, KUMBANG.horn, STEEL.light);
      fill(ctx, KUMBANG.thorax, STEEL.mid);
      fill(ctx, KUMBANG.thoraxLight, STEEL.light);
      both(ctx, () => fill(ctx, KUMBANG.eye, STEEL.cyan));
      const spark = still ? 3 : Math.floor(time * 14);
      if (spark % 4 !== 3 || still) {
        ctx.strokeStyle = STEEL.volt;
        ctx.lineWidth = 2;
        arc(ctx, -9, -33, 9, -33, spark, 7);
      }
    },
    shot(ctx, time, seed) {
      if (!still && Math.floor(time * 18 + seed) % 2) ctx.scale(-1, 1);
      fill(ctx, KUMBANG.shot, STEEL.volt);
      fill(ctx, KUMBANG.shotCore, '#ffffff');
    },
    blast(ctx, t, seed, big) {
      const size = big ? 1.75 : 1.15;
      const frame = still ? 0 : Math.floor(t * 6);
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.5);
      ctx.save();
      ctx.scale(size, size);
      ctx.save();
      const ring = 0.4 + 1.5 * easeOut(t);
      ctx.scale(ring, ring);
      ctx.lineWidth = 3 * (1 - t);
      ctx.strokeStyle = STEEL.cyan;
      ctx.stroke(KUMBANG.hex);
      ctx.restore();
      const far = 0.55 + 0.6 * easeOut(t);
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 6 + hash(seed + frame) * 0.7);
        ctx.scale((i + frame) % 2 ? far : -far, far);
        fill(ctx, KUMBANG.ray, i % 3 ? STEEL.volt : '#ffffff');
        ctx.restore();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    },
  };

  /* ---------- Garuda: sayap emas berlapis dengan bulu berapi ---------- */

  const GARUDA = {
    feather: svg('M0 -2.2 Q12 -4.6 23 -1.6 L27 0.6 L22 2.2 Q11 3.6 0 2.2Z'),
    quill: svg('M2 -0.5 L21 -0.2 L21 0.6 L2 0.5Z'),
    covert: svg('M0 -3 Q8 -4.5 14 -1 L15.5 1 Q8 4.5 0 3Z'),
    tail: svg('M-2.2 0 Q-5 11 -2.5 18 L0 24 L2.5 18 Q5 11 2.2 0Z'),
    tailEye: svg('M0 11 L2.2 15 L0 20 L-2.2 15Z'),
    body: svg('M0 -17 Q8 -13 8 -2 Q7 10 0 15 Q-7 10 -8 -2 Q-8 -13 0 -17Z'),
    chest: svg('M0 -9 Q5 -6 5 0 Q4 7 0 10 Q-4 7 -5 0 Q-5 -6 0 -9Z'),
    scale: svg('M-3.5 -2 Q0 2 3.5 -2 L3.5 0 Q0 4 -3.5 0Z M-3 3 Q0 7 3 3 L3 5 Q0 9 -3 5Z'),
    head: svg('M-4.6 -13 Q-5.6 -20 -2.6 -23.5 L2.6 -23.5 Q5.6 -20 4.6 -13 Q0 -10 -4.6 -13Z'),
    beak: svg('M-2.8 -22.5 Q-2 -28 0 -31.5 Q2 -28 2.8 -22.5 Q0 -21 -2.8 -22.5Z'),
    brow: svg('M-1 -19 L-5.4 -22 L-4.6 -17.6Z M1 -19 L5.4 -22 L4.6 -17.6Z'),
    crest: svg('M-3 -15 L-12 -24 L-9.5 -16.5 L-14.5 -16 L-8 -11 L-3 -10Z M3 -15 L12 -24 L9.5 -16.5 L14.5 -16 L8 -11 L3 -10Z'),
    gem: poly([0, -17.5, 2, -15, 0, -12, -2, -15]),
    tongue: svg('M-3.2 0 Q-4.5 6 0 14 Q4.5 6 3.2 0Z'),
    shot: svg('M0 -15 Q5 -7 3 2 L6 9 L2 7 L0 16 L-2 7 L-6 9 L-3 2 Q-5 -7 0 -15Z'),
    shotCore: svg('M0 -11 Q2.5 -5 1.5 3 L0 8 L-1.5 3 Q-2.5 -5 0 -11Z'),
  };
  const GOLD = { pale: '#fff0b8', light: '#ffd95a', main: '#ffb21f', deep: '#e07b12', fire: '#ff6a1a', red: '#d3321c', bronze: '#8d3d14' };
  const FIRE_MOTES = [GOLD.light, GOLD.fire, GOLD.pale];
  const FIREWORKS = ['#ff5fa8', '#5ff0e0', '#b9f05a', '#b48cff', '#6fb8ff'];
  const ARM = { x: 14, y: -8 }; // dari bahu ke pergelangan sayap
  const PRIMARIES = 8;
  const COVERTS = 6;

  /** Satu lapis bulu yang berakar di sepanjang lengan sayap, dari ujung ke pangkal. */
  function featherRow(ctx, path, count, from, spread, lengths, flap, paint) {
    for (let i = count - 1; i >= 0; i--) {
      const t = i / (count - 1);
      ctx.save();
      ctx.translate(ARM.x * (1 - t), ARM.y * (1 - t));
      ctx.rotate(from + spread * t + flap * (1 - t) * 0.22);
      ctx.scale(lengths[0] + (lengths[1] - lengths[0]) * t, 1);
      paint(path, i);
      ctx.restore();
    }
  }

  const PRIMARY_LENGTH = [0.86, 0.66];
  const COVERT_LENGTH = [1.05, 0.8];

  function garudaWing(ctx, time) {
    const flap = still ? 0 : Math.sin(time * 6.5);
    ctx.translate(4, -2);
    ctx.rotate(flap * 0.13);
    // Lidah api menjilat dari tepi belakang sayap.
    for (let i = 0; i < 4; i++) {
      const lick = still ? 1 : 0.8 + 0.4 * Math.sin(time * 19 + i * 2.1);
      ctx.save();
      ctx.translate(10 + i * 5.2, 8 - i * 3.4);
      ctx.rotate(-0.16 * i);
      ctx.scale(1, lick);
      fill(ctx, GARUDA.tongue, i % 2 ? GOLD.fire : GOLD.main);
      ctx.restore();
    }
    featherRow(ctx, GARUDA.feather, PRIMARIES, -0.42, 1.62, PRIMARY_LENGTH, flap, (path, i) => {
      fill(ctx, path, i % 2 ? GOLD.red : GOLD.fire);
      ctx.scale(0.84, 0.74);
      fill(ctx, path, GOLD.main);
      fill(ctx, GARUDA.quill, GOLD.deep);
    });
    featherRow(ctx, GARUDA.covert, COVERTS, -0.5, 1.5, COVERT_LENGTH, flap, (path, i) => fill(ctx, path, i % 2 ? GOLD.light : GOLD.pale));
  }

  const garuda = {
    sparks: [GOLD.light, GOLD.fire],
    boom: 'space-shooter:kembang',
    blastTime: 0.95,
    trail(ctx, trace, time) {
      const wave = still ? 0 : time * 15;
      for (let side = -1; side <= 1; side += 2) {
        ribbon(ctx, trace, side * 27, 0, 4.2, 0.62, wave * side, GOLD.red);
        ribbon(ctx, trace, side * 27, 0, 2.8, 0.44, wave * side + 0.5, GOLD.main);
        ribbon(ctx, trace, side * 27, 0, 1.4, 0.28, wave * side + 1, GOLD.pale);
      }
      ribbon(ctx, trace, 0, 24, 3.4, 0.5, wave, GOLD.fire);
      ribbon(ctx, trace, 0, 24, 1.8, 0.34, wave + 0.5, GOLD.light);
      motes(ctx, trace, 14, 66, 8, time, EMBER, FIRE_MOTES);
    },
    ship(ctx, time) {
      for (let i = -2; i <= 2; i++) {
        const sway = still ? 0 : Math.sin(time * 5 + i) * 0.06;
        ctx.save();
        ctx.translate(i * 1.5, 9);
        ctx.rotate(-i * 0.34 + sway);
        ctx.scale(1, 1 - Math.abs(i) * 0.09);
        fill(ctx, GARUDA.tail, i % 2 ? GOLD.fire : GOLD.main);
        fill(ctx, GARUDA.tailEye, i % 2 ? GOLD.light : GOLD.red);
        ctx.restore();
      }
      both(ctx, () => garudaWing(ctx, time));
      fill(ctx, GARUDA.body, GOLD.deep);
      fill(ctx, GARUDA.chest, GOLD.light);
      fill(ctx, GARUDA.scale, GOLD.deep);
      fill(ctx, GARUDA.crest, GOLD.red);
      fill(ctx, GARUDA.beak, GOLD.main);
      fill(ctx, GARUDA.head, GOLD.pale);
      fill(ctx, GARUDA.brow, GOLD.bronze);
      fill(ctx, GARUDA.gem, '#1fa896');
    },
    shot(ctx, time, seed) {
      ctx.save();
      ctx.scale(1, still ? 1 : 0.9 + 0.18 * Math.sin(time * 40 + seed));
      fill(ctx, GARUDA.shot, GOLD.fire);
      ctx.restore();
      fill(ctx, GARUDA.shotCore, GOLD.pale);
    },
    blast(ctx, t, seed, big) {
      const bursts = big ? 3 : 1;
      for (let k = 0; k < bursts; k++) {
        const age = still ? t : (t - k * 0.13) / (1 - (bursts - 1) * 0.13);
        if (age <= 0 || age >= 1) continue;
        ctx.save();
        if (k) ctx.translate(k === 1 ? -26 : 24, k === 1 ? -20 : -8);
        firework(ctx, age, seed + k * 3, big ? 46 : 36);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  };

  /** Satu kembang api: dua lingkaran garis yang mekar, jatuh sedikit, lalu berkelip habis. */
  function firework(ctx, t, seed, radius) {
    const accent = FIREWORKS[Math.floor(hash(seed) * FIREWORKS.length)];
    const open = easeOut(Math.min(1, t * 1.25));
    const fade = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1;
    ctx.globalAlpha = fade;
    ctx.lineCap = 'round';
    for (let ring = 0; ring < 2; ring++) {
      const count = ring ? 8 : 14;
      const far = radius * (ring ? 0.55 : 1) * open;
      const from = far * (0.45 + 0.5 * t);
      const drop = 12 * t * t;
      ctx.strokeStyle = ring ? GOLD.light : accent;
      ctx.lineWidth = (ring ? 2.4 : 2.8) * (1 - t * 0.5);
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU + hash(seed + ring) * 0.5;
        ctx.moveTo(Math.cos(angle) * from, Math.sin(angle) * from + drop * 0.6);
        ctx.lineTo(Math.cos(angle) * far, Math.sin(angle) * far + drop);
      }
      ctx.stroke();
      ctx.fillStyle = ring ? accent : GOLD.pale;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        if (!still && t > 0.5 && hash(seed + i + Math.floor(t * 22)) < 0.45) continue; // berkelip menjelang habis
        const angle = (i / count) * TAU + hash(seed + ring) * 0.5;
        const x = Math.cos(angle) * far;
        const y = Math.sin(angle) * far + drop;
        ctx.moveTo(x + 2.4, y);
        ctx.arc(x, y, 2.4 * (1 - t * 0.4), 0, TAU);
      }
      ctx.fill();
    }
  }

  const DATA = { perintis, komet, kumbang, garuda };
  for (const id in DATA) DATA[id].trace = { size: TRACE_SIZE, flow: TRACE_FLOW };

  /* ---------- Contoh di toko: bidang 160 x 120 yang dibesarkan ---------- */

  const ENEMY = poly([-20, -8, -10, -16, 10, -16, 20, -8, 12, 6, 0, 18, -12, 6]);
  const ENEMY_VISOR = poly([-11, -8, 11, -8, 6, 0, -6, 0]);
  const SHIP_SCALE = 1;
  const SHIP_Y = 72;
  const SHOT_EVERY = 0.36;
  const SHOT_SPEED = 190;
  const ENEMY_EVERY = 1.8;
  const ENEMY_Y = 20;
  const trace = { size: TRACE_SIZE, x: new Float32Array(TRACE_SIZE), y: new Float32Array(TRACE_SIZE) };

  const shipX = (t) => 80 + Math.sin(t * 1.1) * 30;
  const shipY = (t) => SHIP_Y + Math.sin(t * 1.9) * 3;

  function previewSky(ctx, time) {
    ctx.fillStyle = NIGHT;
    ctx.fillRect(-40, -40, 240, 200);
    ctx.fillStyle = '#232374';
    ctx.beginPath();
    ctx.arc(136, 30, 38, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2b2b86';
    ctx.beginPath();
    ctx.ellipse(136, 30, 52, 9, -0.3, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 26; i++) {
      const layer = i % 3;
      const y = (hash(i + 90) * 140 + time * (8 + layer * 14)) % 140 - 10;
      ctx.fillStyle = layer === 2 ? '#ffffff' : '#7f7fd8';
      ctx.fillRect(hash(i + 50) * 200 - 20, y, 1 + layer * 0.5, 1 + layer * 0.5);
    }
  }

  /** Tembakan ke-n selalu sama untuk waktu yang sama, jadi tidak ada keadaan yang perlu disimpan. */
  function previewFight(ctx, skin, time) {
    const travel = (SHIP_Y - 28 - ENEMY_Y) / SHOT_SPEED;
    const wave = Math.floor(time / ENEMY_EVERY);
    const fired = Math.floor((wave * ENEMY_EVERY + 0.8) / SHOT_EVERY) * SHOT_EVERY;
    const hit = fired + travel;
    const last = Math.floor(time / SHOT_EVERY);
    for (let n = last; n > last - 4; n--) {
      const at = n * SHOT_EVERY;
      const y = shipY(at) - 28 - (time - at) * SHOT_SPEED;
      if (y < -14 || (Math.abs(at - fired) < 0.01 && time > hit)) continue;
      ctx.save();
      ctx.translate(shipX(at), y);
      skin.shot(ctx, time, n);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(shipX(fired), ENEMY_Y);
    if (time < hit) {
      ctx.translate(0, -44 * Math.max(0, (hit - time) / 0.7));
      ctx.scale(0.6, 0.6);
      fill(ctx, ENEMY, '#ff6552');
      fill(ctx, ENEMY_VISOR, DARK);
    } else if (skin.blast && time < hit + skin.blastTime) {
      ctx.scale(0.8, 0.8);
      skin.blast(ctx, (time - hit) / skin.blastTime, wave * 7 + 3, false);
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const skin = DATA[id];
    const t = still ? 1.35 : time + 20;
    const zoom = Math.max(w / 160, h / 120);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.translate(w / 2, h / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-80, -60);
    previewSky(ctx, t);
    previewFight(ctx, skin, t);
    ctx.translate(shipX(t), shipY(t));
    ctx.scale(SHIP_SCALE, SHIP_SCALE);
    if (skin.trail) {
      for (let i = 0; i < TRACE_SIZE; i++) {
        trace.x[i] = shipX(t - i / 60) - shipX(t);
        trace.y[i] = (TRACE_FLOW * i) / 60;
      }
      skin.trail(ctx, trace, t);
    }
    const tilt = Math.cos(t * 1.1) * 0.4;
    ctx.transform(1 - Math.abs(tilt) * 0.18, tilt * 0.12, 0, 1, 0, 0);
    skin.ship(ctx, t);
    ctx.restore();
  }

  Supis.skins.define(ID, DATA, preview);
})();
