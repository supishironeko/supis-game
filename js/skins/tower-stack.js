/* Skin Tower Stack: bahan, bentuk, dan efek tiap lantai. Dipakai game dan toko.
   Semua hanya hiasan: ukuran lantai dan potongannya dihitung di js/games/tower-stack.js.

   Pandangan isometrik palsu. Sumbu x ke kanan bawah, z ke kiri bawah, y ke atas (piksel).
   Titik nol gambar: tengah menara di permukaan tanah.
   Lantai b = { x0, x1, z0, z1, ox, oz, level, age }. ox dan oz: titik tengah sebelum dipotong, tempat motif berpangkal.

   Satu skin berisi:
   - rope                          warna tali derek
   - chime                         suara saat jatuhnya pas (opsional)
   - block(ctx, b, y, time, detail) satu lantai dengan dasar di ketinggian y.
                                   detail 0: bentuk kasarnya saja, 1: dengan dinding, 2: dengan atap yang terlihat
   - phase(b, time)                angka yang sama berarti gambarnya masih sama, jadi game boleh memakai simpanannya
   - pop(ctx, b, y, t, seed, power) percikan saat mendarat, t 0 sampai 1. power 0 mendarat biasa, 1 atau lebih = pas
   - crown(ctx, b, y, time)        hiasan puncak setelah permainan selesai
   - carry(ctx, b, y, time)        pengangkat lantai yang sedang bergerak (opsional, pengganti tali derek)
   - ambient(ctx, w, h, time, rise) hiasan di sekitar menara (opsional). rise: ketinggian kamera dalam piksel */
(function () {
  'use strict';

  const Supis = window.Supis;
  const still = Supis.reducedMotion;
  const ID = 'tower-stack';
  const TAU = Math.PI * 2;
  const C = 0.87;
  const S = 0.46;
  const H = 34; // tinggi satu lantai

  if (Supis.sound) {
    Supis.sound.define({
      'tower:krim': [['triangle', 523, 784, 0.09, 0.3, 0], ['triangle', 1047, 1319, 0.16, 0.2, 0.05], ['noise', 600, 1100, 0.07, 0.24, 0]],
      'tower:kristal': [['triangle', 1568, 1568, 0.3, 0.2, 0], ['triangle', 2349, 2349, 0.34, 0.12, 0.04], ['noise', 7200, 5200, 0.07, 0.12, 0]],
      'tower:gong': [['triangle', 392, 388, 0.5, 0.3, 0], ['triangle', 784, 780, 0.36, 0.16, 0], ['square', 1175, 1175, 0.16, 0.05, 0.03]],
    });
  }

  /* ---------- Bantuan ---------- */

  const svg = (d) => new Path2D(d);

  function mix(a, b, t) {
    let out = '#';
    for (let i = 1; i < 7; i += 2) {
      const from = parseInt(a.slice(i, i + 2), 16);
      const to = parseInt(b.slice(i, i + 2), 16);
      out += Math.round(from + (to - from) * t).toString(16).padStart(2, '0');
    }
    return out;
  }

  function fill(ctx, path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function hash(n) {
    const value = Math.sin(n * 127.1 + 5.9) * 43758.5453;
    return value - Math.floor(value);
  }

  const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);

  function face(ctx, ax, ay, bx, by, height, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by - height);
    ctx.lineTo(ax, ay - height);
    ctx.fill();
  }

  function topPath(ctx, x0, x1, z0, z1, y) {
    ctx.beginPath();
    ctx.moveTo((x0 - z0) * C, (x0 + z0) * S - y);
    ctx.lineTo((x1 - z0) * C, (x1 + z0) * S - y);
    ctx.lineTo((x1 - z1) * C, (x1 + z1) * S - y);
    ctx.lineTo((x0 - z1) * C, (x0 + z1) * S - y);
    ctx.closePath();
  }

  /** Balok dengan tiga sisi yang terlihat. y: ketinggian dasarnya. */
  function box(ctx, x0, x1, z0, z1, y, height, left, right, top) {
    const nearX = (x1 - z1) * C;
    const nearY = (x1 + z1) * S - y;
    face(ctx, (x0 - z1) * C, (x0 + z1) * S - y, nearX, nearY, height, left);
    face(ctx, nearX, nearY, (x1 - z0) * C, (x1 + z0) * S - y, height, right);
    ctx.fillStyle = top;
    topPath(ctx, x0, x1, z0, z1, y + height);
    ctx.fill();
  }

  /** Bidang atap yang menjorok ke dalam sejauh `inset`. */
  function inner(ctx, b, y, inset, color) {
    if (b.x1 - b.x0 <= inset * 2 || b.z1 - b.z0 <= inset * 2) return;
    ctx.fillStyle = color;
    topPath(ctx, b.x0 + inset, b.x1 - inset, b.z0 + inset, b.z1 - inset, y);
    ctx.fill();
  }

  /** Garis di atap sejajar kedua sisi, tiap `step`, berpangkal di tengah lantai. */
  function topGrid(ctx, b, y, inset, step, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let x = b.ox - Math.floor((b.ox - b.x0 - inset) / step) * step; x < b.x1 - inset; x += step) {
      ctx.moveTo((x - b.z0 - inset) * C, (x + b.z0 + inset) * S - y);
      ctx.lineTo((x - b.z1 + inset) * C, (x + b.z1 - inset) * S - y);
    }
    for (let z = b.oz - Math.floor((b.oz - b.z0 - inset) / step) * step; z < b.z1 - inset; z += step) {
      ctx.moveTo((b.x0 + inset - z) * C, (b.x0 + inset + z) * S - y);
      ctx.lineTo((b.x1 - inset - z) * C, (b.x1 - inset + z) * S - y);
    }
    ctx.stroke();
  }

  /** Masuk ke bidang dinding: sumbu x sepanjang dinding, y ke atas negatif. side 0 kiri, 1 kanan. Kembalikan panjangnya. */
  function onWall(ctx, side, b, y) {
    if (side) ctx.transform(C, -S, 0, 1, (b.x1 - b.z1) * C, (b.x1 + b.z1) * S - y);
    else ctx.transform(C, S, 0, 1, (b.x0 - b.z1) * C, (b.x0 + b.z1) * S - y);
    return side ? b.z1 - b.z0 : b.x1 - b.x0;
  }

  /** Jendela atau hiasan ditaruh tiap `step`, berpangkal di tengah lantai sebelum dipotong. Yang tidak muat dilewati.
      Mengembalikan posisi pertama yang muat. */
  function firstBay(side, b, step, half) {
    const anchor = side ? b.z1 - b.oz : b.ox - b.x0;
    return anchor + Math.ceil((half + 1.5 - anchor) / step) * step;
  }

  /** Partikel percikan ke-i dari tepi lantai: posisi layar dihitung dari waktu, jadi tidak perlu disimpan. */
  const speck = { x: 0, y: 0, angle: 0 };
  function throwSpeck(b, y, t, seed, i, reach, lift, fall) {
    const edge = hash(seed + i * 3.1);
    const onLeft = i % 2 === 0;
    const x = onLeft ? b.x0 + (b.x1 - b.x0) * edge : b.x1;
    const z = onLeft ? b.z1 : b.z0 + (b.z1 - b.z0) * edge;
    const out = easeOut(t) * reach * (0.5 + 0.7 * hash(seed + i * 1.7));
    const side = (onLeft ? -1 : 1) * (0.5 + 0.7 * hash(seed + i * 2.3));
    speck.x = (x - z) * C + side * out;
    speck.y = (x + z) * S - y + out * 0.25 - lift * (0.5 + 0.8 * hash(seed + i * 4.7)) * easeOut(t) + fall * t * t;
    speck.angle = hash(seed + i) * TAU + (still ? 0 : t * 7 * side);
    return speck;
  }

  function stamp(ctx, path, x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    fill(ctx, path, color);
    ctx.restore();
  }

  const centerX = (b) => ((b.x0 + b.x1 - b.z0 - b.z1) / 2) * C;
  const centerY = (b) => ((b.x0 + b.x1 + b.z0 + b.z1) / 2) * S;
  /** Hiasan puncak mengecil bila lantai terakhirnya kecil. */
  const crownSize = (b) => Math.min(1.35, Math.max(0.35, Math.min(b.x1 - b.x0, b.z1 - b.z0) / 90));

  /* ---------- Rumah Susun (gratis) ---------- */

  const PAPER = svg('M-3 -4 L3 -3 L3 4 L-3 3Z');
  const ROOF_TANK = svg('M-13 0 L-13 -20 Q-13 -26 -7 -27 L-7 -30 L7 -30 L7 -27 Q13 -26 13 -20 L13 0Z');
  const HOME = {
    walls: ['#a98bf0', '#ffe2b8', '#ff8f7a', '#93dcc0', '#ffd069', '#8fcdf0'].map((base) => ({
      left: base,
      right: mix(base, '#3a2a6b', 0.24),
      deepLeft: mix(base, '#2a1f55', 0.3),
      deepRight: mix(base, '#2a1f55', 0.5),
    })),
    top: '#f4ece2',
    ledgeLeft: '#f4ece2',
    ledgeRight: '#cfc2c6',
    frame: '#ffffff',
    glass: '#33566e',
    lit: '#ffe48f',
    cloth: ['#ff6552', '#ffffff', '#ffc531', '#5b8def', '#7fdcd2'],
  };

  function homeWindow(ctx, u, seed, side, time) {
    const roll = hash(seed);
    rect(ctx, u - 8, -27, 16, 16, side ? '#d9d3ea' : HOME.frame);
    rect(ctx, u - 6.5, -25.5, 13, 13, hash(seed + 0.5) < 0.34 ? HOME.lit : HOME.glass);
    rect(ctx, u - 0.8, -25.5, 1.6, 13, side ? '#d9d3ea' : HOME.frame);
    if (roll < 0.26) {
      // Pot tanaman
      rect(ctx, u - 8, -11, 16, 4, '#c8573c');
      ctx.fillStyle = '#3f9a55';
      ctx.beginPath();
      for (let i = -1; i <= 1; i++) ctx.arc(u + i * 5, -12, 3.4, 0, TAU);
      ctx.fill();
    } else if (roll < 0.52) {
      // Jemuran, bergoyang pelan
      rect(ctx, u - 10, -11.5, 20, 1.2, '#5b4a78');
      for (let i = 0; i < 3; i++) {
        const sway = still ? 0 : Math.sin(time * 2.2 + seed + i) * 0.9;
        ctx.fillStyle = HOME.cloth[Math.floor(hash(seed + i + 2) * 5)];
        ctx.beginPath();
        ctx.moveTo(u - 9 + i * 6.4, -11);
        ctx.lineTo(u - 4 + i * 6.4, -11);
        ctx.lineTo(u - 4 + i * 6.4 + sway, -3.5 - (i % 2) * 1.5);
        ctx.lineTo(u - 9 + i * 6.4 + sway, -3.5 - (i % 2) * 1.5);
        ctx.fill();
      }
    } else if (roll < 0.66) {
      rect(ctx, u - 5.5, -10.5, 11, 6.5, '#e9eef0');
      rect(ctx, u - 4, -9, 5, 3.5, '#9fb0b8');
    } else if (roll < 0.82) {
      rect(ctx, u - 6.5, -25.5, 4, 13, '#ff8f7a');
      rect(ctx, u + 2.5, -25.5, 4, 13, '#ff8f7a');
    }
  }

  function homeBalcony(ctx, len, u0, b, side, wall) {
    rect(ctx, 0, -31, len, 26, side ? wall.deepRight : wall.deepLeft);
    for (let u = u0; u < len - 9; u += 25) {
      rect(ctx, u - 6, -27, 12, 22, hash(b.level + u) < 0.5 ? HOME.lit : '#5d3f63');
      rect(ctx, u - 0.7, -27, 1.4, 22, side ? '#d9d3ea' : HOME.frame);
    }
    ctx.fillStyle = side ? '#d9d3ea' : HOME.frame;
    ctx.fillRect(0, -17, len, 2.4);
    for (let u = 2; u < len - 1; u += 5) ctx.fillRect(u, -15, 1.5, 10);
  }

  const rumah = {
    rope: '#3c2d63',
    phase: (b, time) => (still ? 0 : Math.floor(time * 7 + b.level * 0.37)),
    block(ctx, b, y, time, detail) {
      const wall = HOME.walls[b.level % HOME.walls.length];
      box(ctx, b.x0, b.x1, b.z0, b.z1, y, H, wall.left, wall.right, HOME.top);
      if (!detail) return;
      for (let side = 0; side < 2; side++) {
        ctx.save();
        const len = onWall(ctx, side, b, y);
        const u0 = firstBay(side, b, 25, 8);
        if (b.level % 5 === 3) homeBalcony(ctx, len, u0, b, side, wall);
        else for (let u = u0; u < len - 9; u += 25) homeWindow(ctx, u, b.level * 13.7 + Math.round(u - u0) + side * 5.3, side, time);
        rect(ctx, 0, -5, len, 5, side ? HOME.ledgeRight : HOME.ledgeLeft);
        rect(ctx, 0, -H, len, 3, side ? wall.deepRight : wall.deepLeft);
        ctx.restore();
      }
      if (detail < 2) return;
      inner(ctx, b, y + H, 7, '#d3c6cf');
      inner(ctx, b, y + H - 2, 9, '#e6dbe4');
      topGrid(ctx, b, y + H - 2, 9, 25, '#d8cad6', 1.6);
    },
    pop(ctx, b, y, t, seed, power) {
      const count = still ? 6 : power ? 14 + Math.min(10, power * 2) : 8;
      ctx.globalAlpha = Math.min(1, (1 - t) * 2);
      for (let i = 0; i < count; i++) {
        const at = throwSpeck(b, y, t, seed, i, power ? 46 : 24, power ? 34 : 6, power ? 46 : 6);
        if (power) stamp(ctx, PAPER, at.x, at.y, at.angle, 1, HOME.cloth[i % 5]);
        else {
          ctx.fillStyle = '#efe6dc';
          ctx.beginPath();
          ctx.arc(at.x, at.y, 2 + 5 * t * (1.2 - t), 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    },
    crown(ctx, b, y, time) {
      const size = crownSize(b);
      ctx.save();
      ctx.translate(centerX(b), centerY(b) - y);
      ctx.scale(size, size);
      rect(ctx, -31, -58, 2.5, 60, '#5b4a78');
      const wave = still ? 0 : Math.sin(time * 5) * 3;
      ctx.fillStyle = '#ff6552';
      ctx.beginPath();
      ctx.moveTo(-28.5, -58);
      ctx.lineTo(-4, -55 + wave);
      ctx.lineTo(-28.5, -40);
      ctx.fill();
      rect(ctx, 6, -10, 3, 12, '#5b4a78');
      rect(ctx, 25, -10, 3, 12, '#5b4a78');
      ctx.translate(17, -8);
      fill(ctx, ROOF_TANK, '#f28a2e'); // toren air
      rect(ctx, -13, -18, 26, 2.5, '#c96416');
      rect(ctx, -13, -10, 26, 2.5, '#c96416');
      ctx.restore();
    },
  };

  /* ---------- Kue Lapis ---------- */

  const SPRINKLE = svg('M-4 -1.3 Q-5.3 0 -4 1.3 L4 1.3 Q5.3 0 4 -1.3Z');
  const CAKE = {
    sponge: ['#ffd98a', '#ff9dbb', '#9ed36f', '#a9694a', '#c3a0f5'].map((base) => ({
      left: base,
      right: mix(base, '#7a2f4f', 0.22),
      crumbLeft: mix(base, '#7a3b2a', 0.24),
      crumbRight: mix(base, '#5a1f3f', 0.42),
    })),
    cream: [['#fffaf2', '#f0dfe6'], ['#ffd1e0', '#f0a9c4'], ['#7a452f', '#5c3022']],
    creamTop: ['#ffffff', '#ffe0ea', '#8f5539'],
    lapis: ['#ff7fa6', '#fff0f4', '#8ed49a', '#fff0f4', '#ff7fa6', '#fff0f4'],
    lapisRight: ['#d95f8b', '#e8cfda', '#6bb07d', '#e8cfda', '#d95f8b', '#e8cfda'],
    sugar: ['#ff5f8f', '#ffd23f', '#5fd0ff', '#8be06a', '#b48cff', '#ffffff'],
  };

  /** Krim di tepi atas yang meleleh. Lelehannya memanjang setelah lantai muncul, lalu bergerak sedikit terus. */
  function drips(ctx, len, b, side, time, color) {
    const melt = still ? 1 : Math.min(1, 0.35 + b.age * 0.35);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.rect(0, -H, len, 6);
    for (let i = 0, u = 1.5; u < len - 7; i++, u += 10.5) {
      const own = hash(b.level * 5.3 + i + side * 31);
      const ooze = still ? 0 : Math.sin(time * 1.3 + own * 20) * 1.2;
      ctx.roundRect(u, -H + 2, 7.5, 5 + (3 + own * 13 + ooze) * melt, 3.7);
    }
    ctx.fill();
  }

  const kue = {
    rope: '#d9487d',
    chime: 'tower:krim',
    phase: (b, time) => (still ? 0 : b.age < 2.4 ? time : Math.floor(time * 5 + b.level * 0.41)),
    block(ctx, b, y, time, detail) {
      const sponge = CAKE.sponge[b.level % 5];
      const cream = b.level % 3;
      const layered = b.level % 4 === 2; // kue lapis: garis-garis tipis
      box(ctx, b.x0, b.x1, b.z0, b.z1, y, H, layered ? '#ff9dbb' : sponge.left, layered ? '#d9779c' : sponge.right, CAKE.creamTop[cream]);
      if (!detail) return;
      for (let side = 0; side < 2; side++) {
        ctx.save();
        const len = onWall(ctx, side, b, y);
        if (layered) {
          for (let i = 0; i < 6; i++) rect(ctx, 0, -5.7 * (i + 1), len, 5.8, (side ? CAKE.lapisRight : CAKE.lapis)[i]);
        } else {
          ctx.fillStyle = side ? sponge.crumbRight : sponge.crumbLeft;
          for (let i = 0; i < len / 8; i++) {
            const u = 3 + hash(b.level * 9.1 + i + side * 17) * (len - 6);
            ctx.fillRect(u, -4 - hash(b.level * 3.7 + i + side) * 22, 2.6, 1.9);
          }
          rect(ctx, 0, -15, len, 4.5, side ? '#f0dfe6' : '#fffaf2');
          rect(ctx, 0, -12, len, 1.5, side ? '#dfa9bf' : '#ffc3d6'); // selai
        }
        drips(ctx, len, b, side, time, CAKE.cream[cream][side]);
        ctx.restore();
      }
      if (detail === 2) {
        inner(ctx, b, y + H, 9, ['#fff1f5', '#ffd0df', '#7f4830'][cream]);
        sprinkles(ctx, b, y + H);
      }
    },
    pop(ctx, b, y, t, seed, power) {
      const count = still ? 6 : power ? 22 + Math.min(16, power * 3) : 10;
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
      for (let i = 0; i < count; i++) {
        const at = throwSpeck(b, y, t, seed, i, power ? 58 : 26, power ? 42 : 10, power ? 60 : 16);
        stamp(ctx, SPRINKLE, at.x, at.y, at.angle, power ? 1.15 : 0.8, CAKE.sugar[i % 6]);
      }
      ctx.globalAlpha = 1;
    },
    crown(ctx, b, y, time) {
      const size = crownSize(b);
      ctx.save();
      ctx.translate(centerX(b), centerY(b) - y);
      ctx.scale(size, size);
      for (let i = -1; i <= 1; i++) {
        const lift = i ? 0 : 8;
        rect(ctx, i * 22 - 3.5, -34 + lift, 7, 34, '#ffffff');
        ctx.fillStyle = CAKE.sugar[i + 1];
        for (let k = 0; k < 3; k++) ctx.fillRect(i * 22 - 3.5, -30 + lift + k * 10, 7, 4.5);
        const lick = still ? 1 : 0.85 + 0.2 * Math.sin(time * 14 + i * 2);
        ctx.save();
        ctx.translate(i * 22, -36 + lift);
        ctx.scale(1, lick);
        fill(ctx, CANDLE, '#ff9a3c');
        ctx.scale(0.55, 0.55);
        fill(ctx, CANDLE, '#fff0a8');
        ctx.restore();
      }
      ctx.restore();
    },
    ambient(ctx, w, h, time, rise) {
      for (let i = 0; i < 20; i++) {
        const y = (((hash(i) * (h + 40) + (still ? 0 : time * (26 + 24 * hash(i + 9))) + rise * 0.8) % (h + 40)) + h + 40) % (h + 40) - 20;
        const x = hash(i + 50) * w + Math.sin(y * 0.02 + i) * 10;
        stamp(ctx, SPRINKLE, x, y, i + (still ? 0 : time * (0.8 + hash(i + 3))), 0.95, CAKE.sugar[i % 6]);
      }
    },
  };
  const CANDLE = svg('M0 -15 Q6 -6 4 -1 Q2 2 0 2 Q-2 2 -4 -1 Q-6 -6 0 -15Z');

  function sprinkles(ctx, b, y) {
    const w = b.x1 - b.x0;
    const d = b.z1 - b.z0;
    const count = Math.min(26, Math.floor((w * d) / 520));
    for (let i = 0; i < count; i++) {
      const x = b.x0 + 5 + hash(b.level * 2.9 + i) * (w - 10);
      const z = b.z0 + 5 + hash(b.level * 7.7 + i * 1.9) * (d - 10);
      stamp(ctx, SPRINKLE, (x - z) * C, (x + z) * S - y, hash(i + b.level) * 3, 0.85, CAKE.sugar[i % 6]);
    }
  }

  /* ---------- Istana Es ---------- */

  const SHARD = svg('M0 -6 L2.8 0 L0 6 L-2.8 0Z');
  const FLAKE = svg('M-0.9 -6 L0.9 -6 L0.9 6 L-0.9 6Z M-5.6 -2.2 L-4.7 -3.8 L5.6 2.2 L4.7 3.8Z M4.7 -3.8 L5.6 -2.2 L-4.7 3.8 L-5.6 2.2Z');
  const ARCH = svg('M-6 0 L-6 -13 Q-6 -20 0 -24 Q6 -20 6 -13 L6 0Z');
  const ARCH_IN = svg('M-4 0 L-4 -12 Q-4 -17 0 -20 Q4 -17 4 -12 L4 0Z');
  const CRYSTAL = svg('M-6 2 L-8 -14 L-3 -22 L1 -13 L2 2Z M0 3 L1 -22 L6 -33 L11 -20 L9 3Z M8 3 L11 -10 L16 -15 L17 -5 L13 3Z');
  const CRYSTAL_SHADE = svg('M-3 -22 L1 -13 L2 2 L-2 2Z M6 -33 L11 -20 L9 3 L5 3Z M16 -15 L17 -5 L13 3 L12.5 3Z');
  const ICE = {
    tones: [['#c9effc', '#8cc9ee'], ['#a9def8', '#6fb1e6'], ['#d5e2ff', '#9db4ee'], ['#b8f0ee', '#7accd6']],
    top: '#f1fcff',
    deep: '#2f6db8',
    window: '#1f4f94',
    pane: '#8fe3ff',
    warm: '#ffe9a0',
    white: '#ffffff',
  };

  function crack(ctx, u, v, seed, size, grow) {
    ctx.beginPath();
    for (let arm = 0; arm < 4; arm++) {
      let angle = hash(seed + arm) * 1.2 + (arm * TAU) / 4;
      let x = u;
      let y = v;
      ctx.moveTo(x, y);
      for (let i = 0; i < 3; i++) {
        angle += (hash(seed + arm * 7 + i) - 0.5) * 1.3;
        x += Math.cos(angle) * size * grow * (0.8 - i * 0.18);
        y += Math.sin(angle) * size * grow * 0.7 * (0.8 - i * 0.18);
        ctx.lineTo(x, Math.max(-H + 1, Math.min(-1, y)));
      }
    }
    ctx.stroke();
  }

  const es = {
    rope: '#dff4ff',
    chime: 'tower:kristal',
    phase: (b, time) => (!still && b.landed && b.age < 1.2 ? time : -1),
    block(ctx, b, y, time, detail) {
      const tone = ICE.tones[b.level % 4];
      box(ctx, b.x0, b.x1, b.z0, b.z1, y, H, tone[0], tone[1], ICE.top);
      if (!detail) return;
      const arches = b.level % 3 !== 1;
      for (let side = 0; side < 2; side++) {
        ctx.save();
        const len = onWall(ctx, side, b, y);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, -H, len, H);
        ctx.clip();
        // Kilau miring di dalam es
        ctx.fillStyle = side ? '#a5d8f5' : '#e6f9ff';
        ctx.beginPath();
        const anchor = side ? b.z1 - b.oz : b.ox - b.x0;
        for (let u = anchor - 130; u < len; u += 52) {
          ctx.moveTo(u, 0);
          ctx.lineTo(u + 13, 0);
          ctx.lineTo(u + 33, -H);
          ctx.lineTo(u + 20, -H);
          ctx.closePath();
        }
        ctx.fill();
        if (!arches) {
          // Balok kristal bersegi
          ctx.strokeStyle = side ? '#5d9ed8' : '#8fcff2';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let u = anchor - 120; u < len + 24; u += 24) {
            ctx.moveTo(u - 12, 0);
            ctx.lineTo(u, -H / 2);
            ctx.lineTo(u - 12, -H);
            ctx.moveTo(u + 12, 0);
            ctx.lineTo(u, -H / 2);
            ctx.lineTo(u + 12, -H);
          }
          ctx.stroke();
        }
        ctx.restore();
        if (arches) {
          for (let u = firstBay(side, b, 24, 7); u < len - 8; u += 24) {
            ctx.save();
            ctx.translate(u, -5);
            fill(ctx, ARCH, ICE.white);
            fill(ctx, ARCH_IN, ICE.window);
            const lit = hash(b.level * 3.3 + Math.round(u - anchor) + side) < 0.45;
            rect(ctx, -2.6, -11, 5.2, 11, lit ? ICE.warm : ICE.pane);
            ctx.restore();
          }
        }
        // Retakan: melebar saat baru mendarat, lalu tinggal garis tipis
        const fresh = still ? 0 : Math.max(0, 1 - b.age * 1.1);
        if (b.landed && (fresh > 0 || hash(b.level + side * 9) < 0.55)) {
          ctx.strokeStyle = ICE.white;
          ctx.lineWidth = 1.2 + fresh * 1.6;
          crack(ctx, len * (0.25 + 0.5 * hash(b.level * 1.9 + side)), -H * 0.55, b.level * 3 + side * 11, 15 + 14 * fresh, Math.min(1, 0.4 + b.age * 6));
        }
        rect(ctx, 0, -H, len, 3.5, side ? '#dff4ff' : ICE.white);
        icicles(ctx, len, b, side);
        ctx.restore();
      }
      if (b.level % 6 === 4) {
        ctx.save();
        ctx.translate((b.x1 - b.z1) * C - 3, (b.x1 + b.z1) * S - y - 1);
        fill(ctx, CRYSTAL, '#e9fbff');
        fill(ctx, CRYSTAL_SHADE, '#86cdf2');
        ctx.restore();
      }
      if (detail < 2) return;
      inner(ctx, b, y + H, 8, '#d8f3ff');
      iceShine(ctx, b, y + H);
    },
    pop(ctx, b, y, t, seed, power) {
      const count = still ? 6 : power ? 18 + Math.min(12, power * 2) : 9;
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
      for (let i = 0; i < count; i++) {
        const at = throwSpeck(b, y, t, seed, i, power ? 60 : 28, power ? 40 : 8, power ? 44 : 18);
        if (power && i % 3 === 0) stamp(ctx, FLAKE, at.x, at.y, at.angle, 1.5 - t * 0.6, ICE.white);
        else stamp(ctx, SHARD, at.x, at.y, at.angle, 1.25 - t * 0.6, i % 2 ? '#8fe3ff' : ICE.white);
      }
      ctx.globalAlpha = 1;
    },
    crown(ctx, b, y) {
      const size = crownSize(b) * 1.5;
      ctx.save();
      ctx.translate(centerX(b) - 7 * size, centerY(b) - y);
      ctx.scale(size, size * 1.25);
      fill(ctx, CRYSTAL, '#e9fbff');
      fill(ctx, CRYSTAL_SHADE, '#6fb9ea');
      ctx.restore();
    },
    ambient(ctx, w, h, time, rise) {
      ctx.fillStyle = ICE.white;
      for (let i = 0; i < 46; i++) {
        const layer = i % 3;
        const y = (((hash(i) * (h + 30) + (still ? 0 : time * (24 + layer * 20)) + rise * (0.5 + layer * 0.2)) % (h + 30)) + h + 30) % (h + 30) - 15;
        const x = (hash(i + 70) * w + (still ? 0 : Math.sin(time * 0.8 + i) * 12) + w) % w;
        if (i % 7 === 0) stamp(ctx, FLAKE, x, y, i + (still ? 0 : time * 0.7), 1.1, ICE.white);
        else {
          ctx.beginPath();
          ctx.arc(x, y, 1.3 + layer * 0.75, 0, TAU);
          ctx.fill();
        }
      }
    },
  };

  /** Kilau miring di permukaan es. */
  function iceShine(ctx, b, y) {
    if (b.x1 - b.x0 < 24 || b.z1 - b.z0 < 24) return;
    ctx.save();
    topPath(ctx, b.x0 + 8, b.x1 - 8, b.z0 + 8, b.z1 - 8, y);
    ctx.clip();
    ctx.fillStyle = '#f7feff';
    const x = (b.ox - b.oz) * C;
    const cy = (b.ox + b.oz) * S - y;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const at = x + i * 62;
      ctx.moveTo(at - 6, cy + 80);
      ctx.lineTo(at + 14, cy + 80);
      ctx.lineTo(at + 64, cy - 80);
      ctx.lineTo(at + 44, cy - 80);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }

  function icicles(ctx, len, b, side) {
    ctx.fillStyle = side ? '#cdeafb' : '#f4fdff';
    ctx.beginPath();
    for (let i = 0, u = 2; u < len - 5; i++, u += 7) {
      const long = 2 + hash(b.level * 4.1 + i + side * 13) * 11;
      ctx.moveTo(u, -1);
      ctx.lineTo(u + 4.6, -1);
      ctx.lineTo(u + 2.3, long);
      ctx.closePath();
    }
    ctx.fill();
  }

  /* ---------- Candi Emas ---------- */

  const NICHE = svg('M-9 0 L-9 -13 Q-9 -20 0 -23 Q9 -20 9 -13 L9 0Z');
  const NICHE_IN = svg('M-6.5 0 L-6.5 -12 Q-6.5 -17 0 -19.5 Q6.5 -17 6.5 -12 L6.5 0Z');
  const STUPA = svg('M-5 0 L-5 -2.5 L-4 -2.5 Q-5 -9 -1.5 -11 L-0.8 -16 L0.8 -16 L1.5 -11 Q5 -9 4 -2.5 L5 -2.5 L5 0Z');
  const LOTUS = svg('M0 -9 Q3 -4 0 0 Q-3 -4 0 -9Z M1.5 0 Q3 -6 8 -6 Q7 -1 1.5 0Z M-1.5 0 Q-3 -6 -8 -6 Q-7 -1 -1.5 0Z M0 9 Q3 4 0 0 Q-3 4 0 9Z M1.5 0 Q3 6 8 6 Q7 1 1.5 0Z M-1.5 0 Q-3 6 -8 6 Q-7 1 -1.5 0Z');
  const HORN = svg('M-5 1 L-5 -4 Q-3 -6 -3.5 -12 Q3 -8 5 1Z');
  const BIG_STUPA = svg('M-34 4 L-34 -4 L-28 -4 L-28 -9 L-24 -9 Q-30 -32 -11 -39 L-11 -44 L-6 -44 L-3 -60 L-1 -72 L1 -72 L3 -60 L6 -44 L11 -44 L11 -39 Q30 -32 24 -9 L28 -9 L28 -4 L34 -4 L34 4Z');
  const BIG_STUPA_SHADE = svg('M1 -72 L3 -60 L6 -44 L11 -44 L11 -39 Q30 -32 24 -9 L28 -9 L28 -4 L34 -4 L34 4 L8 4 Q16 -18 5 -39 L2 -44Z');
  const BIG_STUPA_HOLES = svg('M-17 -14 L-13 -19 L-9 -14 L-13 -9Z M-4 -14 L0 -19 L4 -14 L0 -9Z M9 -14 L13 -19 L17 -14 L13 -9Z M-10 -26 L-6.5 -30 L-3 -26 L-6.5 -22Z M3 -26 L6.5 -30 L10 -26 L6.5 -22Z');
  const LANTERN = svg('M-9 -12 Q-14 0 -8 11 L8 11 Q14 0 9 -12Z');
  const LANTERN_IN = svg('M-3.5 -12 Q-6 0 -3 11 L3 11 Q6 0 3.5 -12Z');
  const PETAL = svg('M0 -5 Q4 -1 0 5 Q-4 -1 0 -5Z');
  const TEMPLE = {
    stone: [['#ffcb45', '#d18a14'], ['#f0a92c', '#b56f10'], ['#ffd969', '#dba02a']],
    top: '#ffe89a',
    cornice: ['#ffe48a', '#e3a42c'],
    plinth: ['#d58d1b', '#96560c'],
    carve: ['#b06a10', '#7d450a'],
    lit: '#fffbe0',
    warm: '#fff0a0',
    dark: '#6b3608',
    ruby: '#e0393e',
    jade: '#2fc2a0',
  };

  /** Cahaya ukiran merambat naik dari lantai ke lantai. 0 padam, 1 paling terang, dalam CARVE_STEPS tingkat. */
  const CARVE_STEPS = 6;
  function carvingLight(level, time) {
    if (still) return level % 3 === 0 ? 1 : 0;
    const wave = (((time * 3.2 - level) % 7) + 7) % 7;
    return wave < 2 ? Math.round((1 - Math.abs(wave - 1)) * CARVE_STEPS) / CARVE_STEPS : 0;
  }
  const CARVE_COLORS = [0, 1].map((side) => Array.from({ length: CARVE_STEPS + 1 }, (_, i) => mix(TEMPLE.carve[side], TEMPLE.lit, i / CARVE_STEPS)));

  function lantern(ctx, x, y, size, time, seed) {
    const sway = still ? 0 : Math.sin(time * 1.4 + seed * 5) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.scale(size, size);
    fill(ctx, LANTERN, seed % 2 ? '#ff7a35' : '#f0483e');
    fill(ctx, LANTERN_IN, !still && Math.sin(time * 9 + seed * 3) > 0.7 ? '#fff6c9' : '#ffd45c');
    rect(ctx, -7, -15, 14, 4, TEMPLE.dark);
    rect(ctx, -6, 10, 12, 3.5, TEMPLE.dark);
    rect(ctx, -0.8, 13, 1.6, 8, '#ffd45c');
    rect(ctx, -2.2, 20, 4.4, 5, '#f0483e');
    ctx.restore();
  }

  const candi = {
    rope: '#8a4f10',
    chime: 'tower:gong',
    phase: (b, time) => carvingLight(b.level, time),
    block(ctx, b, y, time, detail) {
      const stone = TEMPLE.stone[b.level % 3];
      const out = Math.min(4, (b.x1 - b.x0) / 8, (b.z1 - b.z0) / 8);
      if (!detail) {
        box(ctx, b.x0, b.x1, b.z0, b.z1, y, H, stone[0], stone[1], TEMPLE.top);
        return;
      }
      // Kaki, badan, dan pelipit atas yang menonjol
      box(ctx, b.x0 - out * 0.6, b.x1 + out * 0.6, b.z0 - out * 0.6, b.z1 + out * 0.6, y, 5, TEMPLE.plinth[0], TEMPLE.plinth[1], TEMPLE.top);
      box(ctx, b.x0, b.x1, b.z0, b.z1, y + 5, H - 10, stone[0], stone[1], TEMPLE.top);
      const light = carvingLight(b.level, time);
      const niches = b.level % 2 === 0;
      for (let side = 0; side < 2; side++) {
        const carved = CARVE_COLORS[side][Math.round(light * CARVE_STEPS)];
        ctx.save();
        const len = onWall(ctx, side, b, y + 5);
        if (niches) {
          for (let u = firstBay(side, b, 30, 9); u < len - 10; u += 30) {
            ctx.save();
            ctx.translate(u, -0.5);
            fill(ctx, NICHE, TEMPLE.cornice[side]);
            fill(ctx, NICHE_IN, light > 0.3 ? '#a8330f' : TEMPLE.dark);
            ctx.translate(0, -0.5);
            fill(ctx, STUPA, light > 0.05 ? carved : TEMPLE.cornice[1]);
            ctx.restore();
          }
          ctx.fillStyle = carved;
          for (let u = firstBay(side, b, 30, 3) + (firstBay(side, b, 30, 3) > 17 ? -15 : 15); u < len - 3; u += 30) ctx.fillRect(u - 1.5, -21, 3, 18);
        } else {
          ctx.fillStyle = carved;
          for (let u = firstBay(side, b, 22, 9); u < len - 10; u += 22) {
            ctx.translate(u, -12);
            ctx.fill(LOTUS);
            ctx.translate(-u, 12);
          }
          ctx.fillRect(2, -22, len - 4, 1.6);
          ctx.fillRect(2, -3, len - 4, 1.6);
        }
        ctx.restore();
      }
      box(ctx, b.x0 - out, b.x1 + out, b.z0 - out, b.z1 + out, y + H - 5, 5, TEMPLE.cornice[0], TEMPLE.cornice[1], TEMPLE.top);
      for (let side = 0; side < 2; side++) {
        ctx.save();
        const len = onWall(ctx, side, b, y + H - 5);
        const gems = b.level % 4 < 2 ? TEMPLE.ruby : TEMPLE.jade;
        for (let u = firstBay(side, b, 15, 2); u < len - 3; u += 15) rect(ctx, u - 1.7, -4, 3.4, 3, light > 0.5 ? TEMPLE.lit : gems);
        ctx.restore();
      }
      // Tanduk di sudut
      horn(ctx, (b.x0 - b.z1 - out * 2) * C, (b.x0 + b.z1) * S - y - H + 2, -1, TEMPLE.cornice[0]);
      horn(ctx, (b.x1 - b.z0 + out * 2) * C, (b.x1 + b.z0) * S - y - H + 2, 1, TEMPLE.cornice[1]);
      if (detail < 2) return;
      // Lantai batu berundak dengan garis ukiran yang ikut menyala
      inner(ctx, b, y + H, 6, '#e3a42c');
      inner(ctx, b, y + H, 9, '#ffdc74');
      inner(ctx, b, y + H, 24, CARVE_COLORS[0][Math.round(light * CARVE_STEPS)]);
      inner(ctx, b, y + H, 27, '#ffe89a');
      topGrid(ctx, b, y + H, 27, 22, '#f0c04a', 1.8);
    },
    pop(ctx, b, y, t, seed, power) {
      const count = still ? 6 : power ? 20 + Math.min(14, power * 3) : 9;
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
      if (power) {
        // Garis cahaya memancar dari sisi lantai
        ctx.strokeStyle = TEMPLE.warm;
        ctx.lineWidth = 3.4 * (1 - t);
        ctx.beginPath();
        const cx = centerX(b);
        const cy = centerY(b) - y;
        const wide = ((b.x1 - b.x0 + b.z1 - b.z0) / 2) * C;
        for (let i = 0; i < 16; i++) {
          const angle = (i / 16) * TAU + 0.2;
          const near = wide * (0.75 + 0.5 * easeOut(t));
          const far = near + 26 * (1 - t) * (i % 2 ? 1 : 0.6);
          ctx.moveTo(cx + Math.cos(angle) * near, cy + Math.sin(angle) * near * 0.62);
          ctx.lineTo(cx + Math.cos(angle) * far, cy + Math.sin(angle) * far * 0.62);
        }
        ctx.stroke();
      }
      for (let i = 0; i < count; i++) {
        const at = throwSpeck(b, y, t, seed, i, power ? 62 : 26, power ? 46 : 8, power ? 52 : 18);
        stamp(ctx, PETAL, at.x, at.y, at.angle, power ? 1.3 : 0.8, i % 4 === 0 ? TEMPLE.ruby : i % 2 ? '#ffd45c' : TEMPLE.warm);
      }
      ctx.globalAlpha = 1;
    },
    crown(ctx, b, y) {
      const size = crownSize(b) * 1.15;
      ctx.save();
      ctx.translate(centerX(b), centerY(b) - y);
      ctx.scale(size, size);
      fill(ctx, BIG_STUPA, '#ffd257');
      fill(ctx, BIG_STUPA_SHADE, '#d9951f');
      fill(ctx, BIG_STUPA_HOLES, TEMPLE.dark);
      ctx.restore();
    },
    /** Dua lampion mengangkat lantai yang sedang bergerak. */
    carry(ctx, b, y, time) {
      ctx.strokeStyle = TEMPLE.carve[0];
      ctx.lineWidth = 2;
      const float = still ? 0 : Math.sin(time * 3) * 3;
      for (let side = 0; side < 2; side++) {
        const x = (side ? b.x1 - b.z0 : b.x0 - b.z1) * C;
        const top = (side ? b.x1 + b.z0 : b.x0 + b.z1) * S - y - H;
        const inX = x + (side ? -6 : 6);
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(inX, top - 34 + float);
        ctx.stroke();
        lantern(ctx, inX, top - 52 + float, 1.15, time, side + 2);
      }
    },
    ambient(ctx, w, h, time, rise) {
      for (let i = 0; i < 10; i++) {
        const deep = 0.55 + 0.45 * hash(i + 40);
        const span = h + 120;
        const y = (((hash(i) * span - (still ? 0 : time * (16 + 16 * deep)) + rise * deep * 0.5) % span) + span) % span - 50;
        // Menghindari tengah, supaya lantai yang bergerak tetap jelas
        const edge = hash(i + 20) * w * 0.27;
        const x = (i % 2 ? w - edge : edge) + (still ? 0 : Math.sin(time * 0.6 + i * 2) * 9);
        lantern(ctx, x, y, deep * 0.95, time, i);
      }
    },
  };

  function horn(ctx, x, y, side, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-side, 1);
    fill(ctx, HORN, color);
    ctx.restore();
  }

  const DATA = { rumah, kue, es, candi };
  // Alat gambar yang sama dipakai game untuk tanah, tali derek, dan lingkaran "pas".
  for (const id in DATA) DATA[id].iso = { C, S, H, box, topPath };

  /* ---------- Contoh di toko: bidang 240 x 180 yang dibesarkan ---------- */

  const SKY = {
    rumah: ['#8fd3ee', '#aee2f2', '#ffffff'],
    kue: ['#ffc4d6', '#ffd8e3', '#fff4f7'],
    es: ['#3f7cc8', '#5b98dc', '#8dbdec'],
    candi: ['#3a2a6b', '#553a86', '#7a559f'],
  };
  const CYCLE = 1.9;
  const LAND = 0.72; // bagian putaran saat lantai mendarat
  const POP_TIME = 0.8;
  const HALF = 42;
  const demo = { x0: 0, x1: 0, z0: 0, z1: 0, ox: 0, oz: 0, level: 0, age: 0, landed: true };

  function demoBlock(level, offset, age, landed) {
    const alongX = level % 2 === 0;
    demo.ox = alongX ? offset : 0;
    demo.oz = alongX ? 0 : offset;
    demo.x0 = demo.ox - HALF;
    demo.x1 = demo.ox + HALF;
    demo.z0 = demo.oz - HALF;
    demo.z1 = demo.oz + HALF;
    demo.level = level;
    demo.age = age;
    demo.landed = landed;
    return demo;
  }

  /** Tali derek: dua tali dari sudut lantai ke kait, lalu satu tali ke atas. */
  function drawRope(ctx, b, y, color) {
    const hookX = centerX(b);
    const hookY = (b.x0 + b.z0) * S - y - H - 26;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo((b.x0 - b.z1) * C + 1.5, (b.x0 + b.z1) * S - y - H);
    ctx.lineTo(hookX, hookY);
    ctx.lineTo((b.x1 - b.z0) * C - 1.5, (b.x1 + b.z0) * S - y - H);
    ctx.moveTo(hookX, hookY - 10);
    ctx.lineTo(hookX, hookY - 900);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(hookX - 6, hookY - 16, 12, 12, 3);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hookX, hookY, 4, -1.2, Math.PI);
    ctx.stroke();
  }
  for (const id in DATA) {
    const skin = DATA[id];
    if (!skin.carry) skin.carry = (ctx, b, y) => drawRope(ctx, b, y, skin.rope);
  }

  function preview(ctx, w, h, id, time) {
    const skin = DATA[id];
    const t = still ? CYCLE * 0.86 : time;
    const zoom = Math.max(w / 240, h / 180);
    const turn = Math.floor(t / CYCLE);
    const part = t / CYCLE - turn;
    const level = turn + 12;
    const [low, mid, high] = SKY[id];
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.translate(w / 2, h / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-120, -90);
    rect(ctx, -80, -60, 400, 170, low);
    rect(ctx, -80, 84, 400, 160, mid);
    const drift = still ? 0 : t * 5;
    for (let i = 0; i < 4; i++) {
      const x = ((hash(i + 2) * 320 + drift * (1 + i * 0.3)) % 330) - 60;
      const y = 28 + i * 38;
      ctx.fillStyle = high;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.roundRect(x, y, 52, 9, 5);
      ctx.roundRect(x + 12, y - 7, 25, 12, 6);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (skin.ambient) skin.ambient(ctx, 240, 180, t, turn * H);

    const rise = Math.min(1, part / 0.2);
    const settle = (1 - easeOut(rise)) * H;
    ctx.save();
    ctx.translate(120, 96 - settle * 0.76);
    ctx.scale(0.76, 0.76);
    // Lantai teratas adalah `level`, dasarnya di ketinggian -H.
    for (let i = 4; i >= 0; i--) skin.block(ctx, demoBlock(level - i, 0, (part + 1 - LAND + i) * CYCLE, true), -H * (i + 1), t, i ? 1 : 2);
    const landed = part >= LAND;
    const offset = landed ? 0 : (turn % 4 < 2 ? -1 : 1) * 168 * (1 - part / LAND);
    const moving = demoBlock(level + 1, offset, landed ? (part - LAND) * CYCLE : part, landed);
    if (!landed) skin.carry(ctx, moving, 0, t);
    skin.block(ctx, moving, 0, t, 2);
    const lastAge = (part + 1 - LAND) * CYCLE;
    if (landed) skin.pop(ctx, demoBlock(level + 1, 0, 0, true), 0, ((part - LAND) * CYCLE) / POP_TIME, level + 1, 2);
    else if (lastAge < POP_TIME) skin.pop(ctx, demoBlock(level, 0, 0, true), -H, lastAge / POP_TIME, level, 2);
    ctx.restore();
    ctx.restore();
  }

  Supis.skins.define(ID, DATA, preview);
})();
