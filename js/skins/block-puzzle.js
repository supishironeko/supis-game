/* Skin Block Puzzle: ubin, papan, baki, dan efeknya. Dipakai game dan toko.
   Ubin digambar di kotak 64 x 64, lalu disimpan sebagai gambar siap pakai per ukuran.
   Semua efek adalah fungsi dari waktu dan benih acak, jadi tidak ada keadaan yang perlu disimpan. */
(function () {
  'use strict';

  const { skins, reducedMotion } = window.Supis;
  const TAU = Math.PI * 2;
  const UNIT = 64;
  const SIZE = 8;
  const GREY = 9; // ubin mati, dipakai saat Game Over
  const PANEL_PAD = 10; // tepi bingkai papan

  /* ---------- Alat gambar ---------- */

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

  function roundedBox(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function plate(g, x, y, w, h, r, color) {
    g.fillStyle = color;
    roundedBox(g, x, y, w, h, r);
    g.fill();
  }

  function polygon(g, points, color) {
    if (color) g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.closePath();
    g.fill();
  }

  function dot(g, x, y, r, color) {
    if (color) g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }

  function oval(g, x, y, rx, ry, angle, color) {
    if (color) g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, TAU);
    g.fill();
  }

  function ring(g, x, y, r, width, color) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.stroke();
  }

  function line(g, points, width, color) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.stroke();
  }

  /** Bintang bersudut n, inner: jari-jari lekukannya. */
  function star(g, x, y, r, n, inner, color, angle = -Math.PI / 2) {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const reach = i % 2 ? r * inner : r;
      const at = angle + (i * Math.PI) / n;
      g.lineTo(x + Math.cos(at) * reach, y + Math.sin(at) * reach);
    }
    g.closePath();
    g.fill();
  }

  /** Kilau empat sudut yang lancip. */
  function glint(g, x, y, r, color) {
    if (r > 0.4) star(g, x, y, r, 4, 0.2, color);
  }

  /** Angka acak 0 sampai 1 yang selalu sama untuk benih dan nomor yang sama. */
  function chance(seed, n) {
    const value = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  const easeIn = (t) => t * t;
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function offscreen(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    return canvas;
  }

  /** Warna turunan untuk satu ubin: tepi gelap, motif, dan kilap. */
  const shades = (dark) => (glaze) => ({
    ...glaze,
    edge: mix(glaze.base, dark, 0.42),
    tone: mix(glaze.base, dark, 0.17),
    shine: mix(glaze.base, '#ffffff', 0.42),
  });

  /* ---------- Papan dan baki: kerangkanya sama, hiasannya beda tiap skin ---------- */

  function eachCell({ board, cell }, draw) {
    for (let row = 0; row < (board.rows || SIZE); row++) {
      for (let col = 0; col < (board.cols || SIZE); col++) draw(board.x + col * cell, board.y + row * cell, row, col);
    }
  }

  const boardWidth = ({ board, cell }) => (board.cols || SIZE) * cell + PANEL_PAD * 2;
  const boardHeight = ({ board, cell }) => (board.rows || SIZE) * cell + PANEL_PAD * 2;

  /** Pecahan yang terlempar dari tengah ubin: posisi, putaran, dan sisa ukurannya. Dipakai ulang supaya tanpa objek baru. */
  const bit = { x: 0, y: 0, angle: 0, size: 0 };
  function fling(seed, i, seconds, span, speed, lift, gravity) {
    const way = chance(seed, i) * 2 - 1;
    bit.x = way * speed * seconds;
    bit.y = -(lift * (0.4 + chance(seed, i + 20) * 0.9)) * seconds + (gravity * seconds * seconds) / 2;
    bit.angle = chance(seed, i + 40) * 6 + (chance(seed, i + 60) - 0.5) * 16 * seconds;
    bit.size = clamp((1 - seconds / span) * 3, 0, 1);
    return bit;
  }

  /* ---------- Ubin Tegel (gratis) ---------- */

  const TEGEL = { wall: '#f5952f', dark: '#2b1400', deep: '#8f4a06', cream: '#fef0de' };

  // Tiap warna punya motif tegel sendiri, jadi tetap terbedakan tanpa melihat warnanya.
  const TEGEL_GLAZES = [
    null,
    { base: '#3f66a8', art: 'rings' }, // nila
    { base: '#cf4530', art: 'diamond' }, // bata
    { base: '#f2bb32', art: 'flower' }, // kunyit
    { base: '#2ba398', art: 'halves' }, // toska
    { base: '#96407a', art: 'cross' }, // manggis
    { base: '#f0802a', art: 'star' }, // jeruk
    { base: '#64993f', art: 'leaf' }, // daun
    { base: '#80503a', art: 'dots' }, // kopi
    { base: '#a99d92', art: 'none' },
  ].map((glaze) => glaze && shades(TEGEL.dark)(glaze));

  // Motif nada senada, titik tengahnya (0, 0) dan tepinya sekitar 28.
  const TEGEL_ARTS = {
    none() {},
    rings(g) {
      g.lineWidth = 6;
      for (const [x, y] of [[-30, -30], [30, -30], [30, 30], [-30, 30]]) {
        g.beginPath();
        g.arc(x, y, 20, 0, TAU);
        g.stroke();
      }
    },
    diamond(g, base) {
      polygon(g, [0, -24, 24, 0, 0, 24, -24, 0]);
      polygon(g, [0, -12, 12, 0, 0, 12, -12, 0], base);
    },
    flower(g) {
      for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2);
        g.beginPath();
        g.moveTo(2, 2);
        g.quadraticCurveTo(24, 2, 23, 23);
        g.quadraticCurveTo(2, 24, 2, 2);
        g.fill();
      }
    },
    halves(g) {
      polygon(g, [-32, 32, 32, 32, 32, -32]);
    },
    cross(g) {
      g.fillRect(-5, -32, 10, 64);
      g.fillRect(-32, -5, 64, 10);
    },
    star(g) {
      polygon(g, [0, -26, 6, -6, 26, 0, 6, 6, 0, 26, -6, 6, -26, 0, -6, -6]);
    },
    leaf(g) {
      g.beginPath();
      g.moveTo(-22, 22);
      g.quadraticCurveTo(-24, -20, 22, -22);
      g.quadraticCurveTo(24, 20, -22, 22);
      g.fill();
    },
    dots(g) {
      for (const [x, y] of [[-15, -15], [15, -15], [15, 15], [-15, 15], [0, 0]]) dot(g, x, y, 5.5);
    },
  };

  const tegel = {
    color: { dark: TEGEL.dark, deep: TEGEL.deep, paper: '#fffaf2', bad: '#c9302c', ghost: TEGEL.dark, number: TEGEL.deep },

    /** Ubin keramik: badan gelap di bawah, permukaan berwarna, garis kilap tegas di tepi atas. */
    tile(g, index) {
      const { base, edge, tone, shine, art } = TEGEL_GLAZES[index];
      plate(g, 1, 1, 62, 62, 8, edge);
      g.save();
      roundedBox(g, 1, 1, 62, 56, 8);
      g.clip();
      g.fillStyle = base;
      g.fillRect(0, 0, UNIT, UNIT);
      g.save();
      g.translate(32, 30);
      g.fillStyle = tone;
      g.strokeStyle = tone;
      TEGEL_ARTS[art](g, base);
      g.restore();
      g.fillStyle = shine;
      g.fillRect(0, 0, UNIT, 5);
      g.fillRect(0, 0, 4, UNIT);
      g.restore();
    },

    /** Dinding anyaman belah ketupat tipis, papan krem, dan tiga baki. */
    backdrop(g, w, h, layout) {
      g.fillStyle = TEGEL.wall;
      g.fillRect(0, 0, w, h);
      g.fillStyle = mix(TEGEL.wall, TEGEL.dark, 0.07);
      const step = 40;
      for (let row = 0; row * step <= h; row++) {
        for (let col = 0; col * step <= w; col++) {
          const x = col * step;
          const y = row * step;
          polygon(g, [x, y - 9, x + 9, y, x, y + 9, x - 9, y]);
        }
      }
      const panel = (x, y, width, height, r, color) => {
        plate(g, x - 3, y - 3, width + 6, height + 9, r + 3, TEGEL.dark);
        plate(g, x, y, width, height, r, color);
      };
      const { board, cell, slots } = layout;
      panel(board.x - PANEL_PAD, board.y - PANEL_PAD, boardWidth(layout), boardHeight(layout), 14, TEGEL.cream);
      eachCell(layout, (x, y) => {
        plate(g, x + 1.5, y + 1.5, cell - 3, cell - 3, 7, mix(TEGEL.cream, TEGEL.deep, 0.32));
        plate(g, x + 1.5, y + 4, cell - 3, cell - 5.5, 6.5, mix(TEGEL.cream, TEGEL.wall, 0.2));
      });
      for (const slot of slots) panel(slot.x, slot.y, slot.w, slot.h, 12, mix(TEGEL.cream, TEGEL.wall, 0.1));
    },

    /** Ubin membesar sedikit lalu mengecil habis. */
    pop(ctx, image, x, y, cell, glaze, t) {
      const size = cell * (t < 0.25 ? 1 + t * 0.5 : 1.125 * (1 - easeIn((t - 0.25) / 0.75)));
      ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
    },

    /** Pecahan kecil keramik. */
    burstTime: 0.5,
    burst(ctx, cell, glaze, seconds, seed) {
      ctx.fillStyle = TEGEL_GLAZES[glaze].base;
      for (let i = 0; i < 2; i++) {
        const size = 9 * Math.min(1, (0.5 - seconds) * 4);
        ctx.save();
        ctx.translate((chance(seed, i) - 0.5) * 260 * seconds, (-60 - chance(seed, i + 9) * 160) * seconds + 450 * seconds * seconds);
        ctx.rotate(chance(seed, i + 19) * 6 + (chance(seed, i + 29) - 0.5) * 14 * seconds);
        ctx.beginPath();
        ctx.moveTo(-size, size * 0.7);
        ctx.lineTo(size, size * 0.5);
        ctx.lineTo(0, -size);
        ctx.fill();
        ctx.restore();
      }
    },
  };

  /* ---------- Permen ---------- */

  const CANDY = { dark: '#5a1236', deep: '#b02a6b', wall: '#ffb3d1', stripe: '#ffc7de', cream: '#fffafc' };

  const CANDY_GLAZES = [
    null,
    { base: '#4db4f7', art: 'swirl' }, // permen mint
    { base: '#f2384e', art: 'gum' }, // yupi stroberi bertabur gula
    { base: '#ffd02e', art: 'citrus' }, // jeli lemon
    { base: '#1fc7a8', art: 'layers' }, // lapis
    { base: '#a45cf0', art: 'jewel' }, // permen anggur
    { base: '#ff8b24', art: 'wrapped' }, // permen bungkus
    { base: '#7ccc34', art: 'star' }, // jeli apel
    { base: '#8a4f33', art: 'choco' }, // cokelat
    { base: '#c9b3bd', art: 'none' },
  ].map((glaze) => glaze && shades(CANDY.dark)(glaze));

  const CANDY_ARTS = {
    none() {},
    swirl(g) {
      dot(g, 32, 30, 25, '#ffffff');
      for (let i = 0; i < 6; i++) {
        g.save();
        g.translate(32, 30);
        g.rotate((i / 6) * TAU);
        g.fillStyle = '#4db4f7';
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(12, -6, 17.5, -17.5);
        g.arc(0, 0, 24.75, -Math.PI / 4, -Math.PI / 4 + 0.56);
        g.quadraticCurveTo(14, 0, 0, 0);
        g.fill();
        g.restore();
      }
      ring(g, 32, 30, 25, 3, '#1c78b8');
    },
    gum(g) {
      plate(g, 12, 10, 40, 40, 13, '#ff6b7a');
      for (let i = 0; i < 24; i++) {
        const x = 9 + chance(2, i) * 46;
        const y = 8 + chance(3, i) * 44;
        g.fillStyle = i % 3 ? '#ffffff' : '#ffc4cb';
        g.fillRect(x, y, 3.4, 3.4);
      }
    },
    citrus(g) {
      dot(g, 32, 30, 25, '#fff6c4');
      for (let i = 0; i < 8; i++) {
        g.save();
        g.translate(32, 30);
        g.rotate((i / 8) * TAU);
        polygon(g, [4, 0, 19, -6.4, 21.5, 0, 19, 6.4], i % 2 ? '#ffb800' : '#ffc81a');
        g.restore();
      }
      ring(g, 32, 30, 25, 2.6, '#f0a400');
    },
    layers(g) {
      const colors = ['#ffffff', '#ff7fb0', '#ffffff', '#5b3040', '#ffffff'];
      colors.forEach((color, i) => {
        g.fillStyle = color;
        g.fillRect(0, 9 + i * 8.6, UNIT, 7);
      });
    },
    jewel(g) {
      polygon(g, [20, 9, 44, 9, 54, 19, 54, 41, 44, 51, 20, 51, 10, 41, 10, 19], '#c793ff');
      polygon(g, [20, 9, 44, 9, 54, 19, 42, 22, 22, 22, 10, 19], '#ead6ff');
      polygon(g, [10, 41, 22, 39, 42, 39, 54, 41, 44, 51, 20, 51], '#7d33cc');
      plate(g, 21, 21, 22, 18, 3, '#b476f7');
    },
    wrapped(g) {
      for (const side of [-1, 1]) {
        polygon(g, [32 + side * 14, 30, 32 + side * 29, 15, 32 + side * 25, 23, 32 + side * 30, 30, 32 + side * 25, 37, 32 + side * 29, 45], '#fff1dc');
        line(g, [32 + side * 17, 30, 32 + side * 25, 23], 1.8, '#d85f00');
        line(g, [32 + side * 17, 30, 32 + side * 25, 37], 1.8, '#d85f00');
      }
      dot(g, 32, 30, 17, '#fff1dc');
      g.save();
      g.beginPath();
      g.arc(32, 30, 14.5, 0, TAU);
      g.clip();
      for (let i = -3; i < 4; i++) line(g, [32 + i * 10 - 8, 46, 32 + i * 10 + 8, 14], 4.6, '#f04e23');
      g.restore();
    },
    star(g) {
      g.lineJoin = 'round';
      g.lineWidth = 8;
      g.strokeStyle = '#3f8f10';
      star(g, 32, 31, 19, 5, 0.58, '#3f8f10');
      g.stroke();
      g.lineWidth = 4;
      g.strokeStyle = '#b4ee6e';
      star(g, 32, 31, 18, 5, 0.58, '#b4ee6e');
      g.stroke();
      star(g, 32, 31, 10, 5, 0.58, '#7ccc34');
    },
    choco(g) {
      for (const [x, y] of [[8, 7], [34, 7], [8, 30], [34, 30]]) {
        plate(g, x, y, 22, 20, 3, '#56291a');
        plate(g, x, y, 21, 18.5, 3, '#a9694a');
        plate(g, x + 3.5, y + 3.5, 14.5, 12, 2, '#93573b');
      }
    },
  };

  const SPRINKLES = ['#4db4f7', '#ffd02e', '#ff5d9a', '#7ccc34', '#a45cf0', '#ffffff'];

  function sprinkle(g, x, y, length, angle, color) {
    const dx = (Math.cos(angle) * length) / 2;
    const dy = (Math.sin(angle) * length) / 2;
    line(g, [x - dx, y - dy, x + dx, y + dy], length * 0.42, color);
  }

  /** Tepi krim bergelombang di sekeliling kotak. */
  function creamEdge(g, x, y, w, h, r, color) {
    g.fillStyle = color;
    const across = Math.round(w / (r * 1.7));
    const down = Math.round(h / (r * 1.7));
    for (let i = 0; i <= across; i++) {
      dot(g, x + (w / across) * i, y, r);
      dot(g, x + (w / across) * i, y + h, r);
    }
    for (let i = 1; i < down; i++) {
      dot(g, x, y + (h / down) * i, r);
      dot(g, x + w, y + (h / down) * i, r);
    }
    g.fillRect(x, y, w, h);
  }

  const permen = {
    color: { dark: CANDY.dark, deep: CANDY.deep, paper: '#ffffff', bad: '#d0103c', ghost: CANDY.dark, number: CANDY.deep },

    /** Permen mengilap: tepi pekat, badan warna, isi, lalu pantulan cahaya yang basah. */
    tile(g, index) {
      const { base, edge, tone, art } = CANDY_GLAZES[index];
      plate(g, 1, 1, 62, 62, 15, edge);
      g.save();
      roundedBox(g, 2.5, 1, 59, 57, 14);
      g.clip();
      g.fillStyle = tone;
      g.fillRect(0, 0, UNIT, UNIT);
      plate(g, 2.5, 1, 59, 52, 14, base);
      CANDY_ARTS[art](g);
      g.restore();
      if (index === GREY) return;
      line(g, [13, 9.5, 27, 7], 5, 'rgba(255,255,255,0.85)');
      dot(g, 36, 7.4, 2.3, 'rgba(255,255,255,0.85)');
      line(g, [7.5, 24, 7.5, 16], 3.4, 'rgba(255,255,255,0.6)');
    },

    backdrop(g, w, h, layout) {
      g.fillStyle = CANDY.wall;
      g.fillRect(0, 0, w, h);
      g.fillStyle = CANDY.stripe;
      for (let x = -h; x < w; x += 44) {
        g.beginPath();
        g.moveTo(x, h);
        g.lineTo(x + h, 0);
        g.lineTo(x + h + 22, 0);
        g.lineTo(x + 22, h);
        g.fill();
      }
      for (let i = 0; i < 70; i++) sprinkle(g, chance(4, i) * w, chance(5, i) * h, 9, chance(6, i) * 6, SPRINKLES[i % 6]);
      const { board, cell, slots } = layout;
      const x = board.x - PANEL_PAD;
      const y = board.y - PANEL_PAD;
      creamEdge(g, x + 2, y + 6, boardWidth(layout) - 4, boardHeight(layout) - 4, 7, CANDY.deep);
      creamEdge(g, x + 2, y + 2, boardWidth(layout) - 4, boardHeight(layout) - 4, 7, CANDY.cream);
      // Cekungan seperti cetakan permen
      eachCell(layout, (cx, cy) => {
        plate(g, cx + 1.5, cy + 1.5, cell - 3, cell - 3, 13, '#f3a6c6');
        plate(g, cx + 1.5, cy + 4.5, cell - 3, cell - 6, 12, '#ffdcea');
        dot(g, cx + cell / 2, cy + cell / 2 + 1, cell * 0.1, '#ffcbdf');
      });
      for (const slot of slots) {
        creamEdge(g, slot.x + 5, slot.y + 9, slot.w - 10, slot.h - 10, 6, CANDY.deep);
        creamEdge(g, slot.x + 5, slot.y + 5, slot.w - 10, slot.h - 10, 6, CANDY.cream);
        plate(g, slot.x + 8, slot.y + 8, slot.w - 16, slot.h - 16, 10, '#ffeaf3');
      }
    },

    /** Menggembung, lalu meletup. */
    pop(ctx, image, x, y, cell, glaze, t) {
      if (t > 0.45) return;
      const grow = 1 + easeOut(t / 0.45) * 0.3;
      const squash = 1 + Math.sin((t / 0.45) * Math.PI * 2) * 0.09;
      const w = cell * grow * squash;
      const h = (cell * grow) / squash;
      ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
    },

    burstTime: 0.8,
    burst(ctx, cell, glaze, seconds, seed) {
      const { base, shine } = CANDY_GLAZES[glaze];
      const after = seconds - 0.12;
      if (after < 0) return;
      const open = after / 0.22;
      if (open < 1) ring(ctx, 0, 0, cell * (0.42 + easeOut(open) * 0.5), cell * 0.17 * (1 - open), shine);
      for (let i = 0; i < 6; i++) {
        const { x, y, angle, size } = fling(seed, i, after, 0.68, cell * 4.4, cell * 6, cell * 26);
        if (i < 2) {
          dot(ctx, x, y, cell * 0.13 * size, base);
          dot(ctx, x - cell * 0.035, y - cell * 0.045, cell * 0.045 * size, '#ffffff');
        } else if (i < 4) {
          sprinkle(ctx, x, y, cell * 0.24 * size, angle, SPRINKLES[(i + Math.floor(seed * 7)) % 6]);
        } else {
          ctx.fillStyle = '#ffffff';
          const s = cell * 0.09 * size;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
    },

    /** Mendarat: memantul kenyal dan gula halusnya beterbangan. */
    landTime: 0.34,
    landShape(t) {
      return Math.sin(t * Math.PI * 2.5) * (1 - t) * 0.16;
    },
    land(ctx, cell, seconds, seed) {
      const t = seconds / 0.34;
      for (let i = 0; i < 4; i++) {
        const angle = chance(seed, i) * TAU;
        const reach = cell * (0.4 + easeOut(t) * 0.42);
        dot(ctx, Math.cos(angle) * reach, Math.sin(angle) * reach, cell * 0.055 * (1 - t), '#ffffff');
      }
    },
  };

  /* ---------- Batik Emas ---------- */

  const BATIK = { dark: '#1b0d08', deep: '#6b3d02', gold: '#e3a72c', light: '#ffdc78', shine: '#fff6d2', wall: '#3a1a12', panel: '#24100b' };

  const BATIK_GLAZES = [
    null,
    { base: '#1f3f8f', art: 'mendung' }, // nila
    { base: '#b3202c', art: 'kawung' }, // merah saga
    { base: '#d9921a', art: 'parang' }, // kuning sogan
    { base: '#0f7d78', art: 'truntum' }, // hijau laut
    { base: '#7a2a8c', art: 'ceplok' }, // ungu
    { base: '#e0602a', art: 'tumpal' }, // jingga
    { base: '#3f7a2c', art: 'sisik' }, // hijau daun
    { base: '#efe0bd', art: 'nitik' }, // mori
    { base: '#7d736b', art: 'none' },
  ].map((glaze) => glaze && shades(BATIK.dark)(glaze));

  /** Satu kelopak kawung dari tengah ke arah angle. */
  function petal(g, x, y, length, width, angle, color, seed) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    oval(g, length / 2, 0, length / 2, width, 0, color);
    if (seed) line(g, [length * 0.3, 0, length * 0.72, 0], width * 0.28, seed);
    g.restore();
  }

  // Digambar di bidang 52 x 52 dengan titik tengah (0, 0), garisnya emas.
  const BATIK_ARTS = {
    none() {},
    mendung(g) {
      for (const [y, shift] of [[-13, 0], [3, 13], [19, 0]]) {
        for (let i = -1; i <= 1; i++) {
          const x = i * 26 + shift;
          for (const [r, color] of [[14, BATIK.light], [11.6, '#1f3f8f'], [9, BATIK.gold], [7.4, '#3f68c9'], [4, BATIK.shine]]) {
            g.fillStyle = color;
            g.beginPath();
            g.arc(x, y, r, Math.PI, 0);
            g.fill();
          }
        }
      }
    },
    kawung(g, base) {
      for (const [x, y] of [[0, 0], [-26, -26], [26, -26], [-26, 26], [26, 26]]) {
        for (let i = 0; i < 4; i++) petal(g, x, y, 19, 7.6, Math.PI / 4 + (i * Math.PI) / 2, BATIK.light, base);
        dot(g, x, y, 3, BATIK.gold);
      }
      for (const [x, y] of [[0, -21], [0, 21], [-21, 0], [21, 0]]) dot(g, x, y, 2.6, BATIK.shine);
    },
    parang(g) {
      g.save();
      g.rotate(-Math.PI / 4);
      for (let row = -2; row <= 2; row++) {
        const y = row * 17;
        g.fillStyle = BATIK.deep;
        g.fillRect(-45, y - 8.4, 90, 2.2);
        for (let i = -4; i <= 4; i++) {
          const x = i * 13 + row * 5;
          g.fillStyle = BATIK.shine;
          g.beginPath();
          g.moveTo(x - 6, y + 7);
          g.bezierCurveTo(x - 7, y - 4, x + 5, y + 3, x + 5, y - 5);
          g.bezierCurveTo(x + 9, y + 5, x - 1, y + 2, x + 1, y + 7);
          g.fill();
          dot(g, x + 8, y - 2, 1.6, BATIK.deep);
        }
      }
      g.restore();
    },
    truntum(g) {
      for (const [x, y, r] of [[0, 0, 15], [-22, -22, 9], [22, -22, 9], [-22, 22, 9], [22, 22, 9]]) {
        for (let i = 0; i < 8; i++) line(g, [x, y, x + Math.cos((i / 8) * TAU) * r, y + Math.sin((i / 8) * TAU) * r], 2.6, i % 2 ? BATIK.gold : BATIK.light);
        for (let i = 0; i < 8; i++) dot(g, x + Math.cos((i / 8) * TAU) * r, y + Math.sin((i / 8) * TAU) * r, r * 0.15, BATIK.shine);
        dot(g, x, y, r * 0.28, BATIK.shine);
      }
    },
    ceplok(g, base) {
      polygon(g, [0, -27, 27, 0, 0, 27, -27, 0], BATIK.gold);
      polygon(g, [0, -23, 23, 0, 0, 23, -23, 0], base);
      for (let i = 0; i < 8; i++) petal(g, 0, 0, i % 2 ? 12 : 17, 4, (i / 8) * TAU, i % 2 ? BATIK.gold : BATIK.light);
      dot(g, 0, 0, 4.4, BATIK.shine);
      for (const [x, y] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) {
        ring(g, x, y, 6, 2.4, BATIK.light);
        dot(g, x, y, 2, BATIK.shine);
      }
    },
    tumpal(g, base) {
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          const x = i * 19;
          polygon(g, [x - 9.5, side * 27, x + 9.5, side * 27, x, side * 3], BATIK.light);
          polygon(g, [x - 5.4, side * 24.6, x + 5.4, side * 24.6, x, side * 10], base);
          dot(g, x, side * 21, 2, BATIK.shine);
        }
      }
      for (let i = -2; i <= 2; i++) polygon(g, [i * 12 - 4, 0, i * 12, -4, i * 12 + 4, 0, i * 12, 4], BATIK.shine);
    },
    sisik(g) {
      for (let row = -2; row <= 3; row++) {
        for (let col = -2; col <= 2; col++) {
          const x = col * 17 + (Math.abs(row) % 2) * 8.5;
          const y = 26 - row * 11;
          dot(g, x, y, 9.4, BATIK.light);
          dot(g, x, y, 7.4, '#3f7a2c');
          dot(g, x, y, 4.8, BATIK.gold);
          dot(g, x, y, 3, '#2a5a1c');
        }
      }
    },
    nitik(g) {
      const ink = '#8a3b1c';
      for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if ((i + k) % 2) dot(g, i * 11, k * 11, 1.7, ink);
      polygon(g, [0, -20, 20, 0, 0, 20, -20, 0], BATIK.gold);
      polygon(g, [0, -16, 16, 0, 0, 16, -16, 0], '#efe0bd');
      for (let i = 0; i < 4; i++) petal(g, 0, 0, 13, 4, (i / 4) * TAU, ink);
      dot(g, 0, 0, 3.4, BATIK.gold);
      for (const [x, y] of [[-23, -23], [23, -23], [-23, 23], [23, 23]]) polygon(g, [x, y - 6, x + 6, y, x, y + 6, x - 6, y], ink);
    },
  };

  /** Bunga kawung samar sebagai kain di dinding. */
  function kawungCloth(g, x, y, w, h, step, color, mark) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    for (let row = 0; row * step <= h + step; row++) {
      for (let col = 0; col * step <= w + step; col++) {
        const cx = x + col * step;
        const cy = y + row * step;
        for (let i = 0; i < 4; i++) petal(g, cx, cy, step * 0.66, step * 0.2, Math.PI / 4 + (i * Math.PI) / 2, color, mark);
        dot(g, cx + step / 2, cy, step * 0.05, mark);
      }
    }
    g.restore();
  }

  /** Bingkai ukir: emas tebal dengan garis gelap di tengah. */
  function goldFrame(g, x, y, w, h, r, fill) {
    plate(g, x - 5, y - 5, w + 10, h + 13, r + 5, BATIK.dark);
    plate(g, x - 3, y - 3, w + 6, h + 6, r + 3, BATIK.gold);
    plate(g, x - 3, y - 3, w + 6, 4, 2, BATIK.shine);
    plate(g, x, y, w, h, r, BATIK.deep);
    plate(g, x + 1.6, y + 1.6, w - 3.2, h - 3.2, r - 1, fill);
  }

  function cornerFlower(g, x, y, r) {
    dot(g, x, y, r, BATIK.dark);
    dot(g, x, y, r * 0.82, BATIK.gold);
    for (let i = 0; i < 6; i++) petal(g, x, y, r * 0.74, r * 0.2, (i / 6) * TAU, BATIK.shine);
    dot(g, x, y, r * 0.2, '#b3202c');
  }

  const batik = {
    color: { dark: BATIK.dark, deep: BATIK.gold, paper: '#fff8e6', bad: '#ff4a38', ghost: BATIK.shine, number: BATIK.light, pick: '#4d2417' },

    /** Kain batik dalam bingkai emas tipis. */
    tile(g, index) {
      const { base, edge, art } = BATIK_GLAZES[index];
      const isGrey = index === GREY;
      plate(g, 1, 1, 62, 62, 7, isGrey ? edge : BATIK.dark);
      plate(g, 2, 1.5, 60, 58, 6.5, isGrey ? '#9a9088' : BATIK.gold);
      if (!isGrey) line(g, [6, 3, 58, 3], 2.2, BATIK.shine);
      g.save();
      roundedBox(g, 5.5, 5.5, 53, 50, 4);
      g.clip();
      g.fillStyle = base;
      g.fillRect(0, 0, UNIT, UNIT);
      g.translate(32, 30.5);
      BATIK_ARTS[art](g, base);
      g.restore();
      if (isGrey) return;
      g.strokeStyle = BATIK.deep;
      g.lineWidth = 1.8;
      roundedBox(g, 5.5, 5.5, 53, 50, 4);
      g.stroke();
    },

    backdrop(g, w, h, layout) {
      g.fillStyle = BATIK.wall;
      g.fillRect(0, 0, w, h);
      kawungCloth(g, 0, 0, w, h, 48, '#4f2618', '#6d3a1e');
      const { board, cell, slots } = layout;
      const x = board.x - PANEL_PAD;
      const y = board.y - PANEL_PAD;
      goldFrame(g, x, y, boardWidth(layout), boardHeight(layout), 10, BATIK.panel);
      eachCell(layout, (cx, cy, row, col) => {
        plate(g, cx + 1.5, cy + 1.5, cell - 3, cell - 3, 6, '#130704');
        plate(g, cx + 1.5, cy + 3.5, cell - 3, cell - 5, 5.5, (row + col) % 2 ? '#43210f' : '#4b2613');
        const mid = cell / 2;
        const s = cell * 0.13;
        polygon(g, [cx + mid, cy + mid + 1 - s, cx + mid + s, cy + mid + 1, cx + mid, cy + mid + 1 + s, cx + mid - s, cy + mid + 1], '#6b3a1a');
        polygon(g, [cx + mid, cy + mid + 1 - s * 0.5, cx + mid + s * 0.5, cy + mid + 1, cx + mid, cy + mid + 1 + s * 0.5, cx + mid - s * 0.5, cy + mid + 1], '#43210f');
      });
      for (const [cx, cy] of [[x, y], [x + boardWidth(layout), y], [x, y + boardHeight(layout)], [x + boardWidth(layout), y + boardHeight(layout)]]) cornerFlower(g, cx, cy, 11);
      for (const slot of slots) goldFrame(g, slot.x + 3, slot.y + 3, slot.w - 6, slot.h - 8, 9, '#371a10');
    },

    /** Berubah jadi lembaran emas, lalu terlipat habis. */
    pop(ctx, image, x, y, cell, glaze, t) {
      const w = cell * (t < 0.45 ? 1 : 1 - easeIn((t - 0.45) / 0.55));
      ctx.drawImage(image, x - w / 2, y - cell / 2, w, cell);
      if (t < 0.18) return;
      ctx.globalAlpha = clamp((t - 0.18) / 0.2, 0, 1);
      ctx.fillStyle = BATIK.gold;
      ctx.fillRect(x - w / 2, y - cell / 2 + 1, w, cell - 2);
      ctx.fillStyle = BATIK.shine;
      ctx.fillRect(x - w / 2, y - cell / 2 + 1, w * 0.3, cell - 2);
      ctx.globalAlpha = 1;
    },

    burstTime: 0.85,
    burst(ctx, cell, glaze, seconds, seed) {
      const after = seconds - 0.1;
      if (after < 0) return;
      for (let i = 0; i < 4; i++) {
        const { x, y, angle, size } = fling(seed, i, after, 0.75, cell * 2.4, cell * 2.8, cell * 7);
        // Serpih emas yang berputar sambil melayang
        const turn = Math.abs(Math.cos(angle * 2));
        const s = cell * 0.11 * size;
        polygon(ctx, [x, y - s * 1.3, x + s * turn, y, x, y + s * 1.3, x - s * turn, y], turn > 0.6 ? BATIK.shine : i % 2 ? BATIK.light : BATIK.gold);
      }
    },

    /** Garis emas menyapu sepanjang baris atau kolom, meninggalkan sulur. */
    sweepTime: 0.62,
    sweep(ctx, length, cell, seconds) {
      const t = seconds / 0.62;
      const head = easeOut(t) * (length + cell * 2) - cell;
      const tail = easeIn(t) * (length + cell);
      const from = clamp(tail, 0, length);
      const to = clamp(head, 0, length);
      if (to > from) {
        const thick = cell * 0.2 * (1 - t * 0.7);
        ctx.fillStyle = BATIK.gold;
        ctx.fillRect(from, -thick, to - from, thick * 2);
        ctx.fillStyle = BATIK.shine;
        ctx.fillRect(from, -thick * 0.45, to - from, thick * 0.9);
        ctx.lineWidth = cell * 0.07;
        ctx.strokeStyle = BATIK.light;
        for (let x = Math.ceil(from / cell) * cell; x < to; x += cell) {
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(x, side * cell * 0.3, cell * 0.17, side * 0.4, side * 4.4, side < 0);
            ctx.stroke();
          }
        }
      }
      if (head > -cell * 0.5 && head < length + cell * 0.7) {
        glint(ctx, head, 0, cell * 0.75, BATIK.light);
        glint(ctx, head, 0, cell * 0.48, '#ffffff');
      }
    },

    /** Mendarat: bingkai emas melebar lalu hilang. */
    landTime: 0.3,
    land(ctx, cell, seconds) {
      const t = seconds / 0.3;
      const size = cell * (0.92 + easeOut(t) * 0.3);
      ctx.strokeStyle = t < 0.4 ? BATIK.shine : BATIK.light;
      ctx.lineWidth = cell * 0.13 * (1 - t);
      roundedBox(ctx, -size / 2, -size / 2, size, size, cell * 0.12);
      ctx.stroke();
    },
  };

  /* ---------- Kristal ---------- */

  const GEM = { dark: '#0a0820', deep: '#8ea2ff', wall: '#171240', panel: '#0f0c2c', well: '#1d1950', wellEdge: '#080618' };

  // tones: gelap ke terang. Tiap warna punya bentuk asahan sendiri.
  const GEM_GLAZES = [
    null,
    { art: 'step', tones: ['#0d2f9e', '#1f57e0', '#4f8bff', '#9cc4ff', '#e6f1ff'] }, // safir
    { art: 'hex', tones: ['#7a0626', '#c2123f', '#f2375f', '#ff8a9c', '#ffe0e4'] }, // rubi
    { art: 'diamond', tones: ['#a35f00', '#e59a00', '#ffc628', '#ffe27d', '#fffbe0'] }, // topas
    { art: 'halves', tones: ['#00594f', '#009e8c', '#1cd6bf', '#8af5e6', '#e8fffb'] }, // akuamarin
    { art: 'star', tones: ['#4a0f8f', '#7d2ed1', '#ab5cf5', '#d8adff', '#f8ecff'] }, // kecubung
    { art: 'round', tones: ['#a33100', '#e85a0c', '#ff8a3a', '#ffbf8a', '#fff0e2'] }, // sitrin
    { art: 'octagon', tones: ['#0a5a1f', '#159a3a', '#3fd062', '#a2f2b0', '#ecffee'] }, // zamrud
    { art: 'princess', tones: ['#3f4966', '#6d7a9e', '#a3b0cf', '#dbe3f5', '#ffffff'] }, // berlian
    { art: 'none', tones: ['#2b2a3d', '#3d3b52', '#4e4c66', '#5f5d78', '#6d6b86'] },
  ];

  /** Asahan bersudut: sisi miring terang di kiri atas dan gelap di kanan bawah, dengan meja di tengah. */
  function cut(g, points, table, tones, cx = 32, cy = 31) {
    const count = points.length / 2;
    for (let i = 0; i < count; i++) {
      const ax = points[i * 2];
      const ay = points[i * 2 + 1];
      const bx = points[((i + 1) % count) * 2];
      const by = points[((i + 1) % count) * 2 + 1];
      const inner = (x, c) => c + (x - c) * table;
      const angle = Math.atan2((ay + by) / 2 - cy, (ax + bx) / 2 - cx);
      const light = (1 + Math.cos(angle + Math.PI * 0.72)) / 2;
      const tone = Math.round(light * 3);
      polygon(g, [ax, ay, bx, by, inner(bx, cx), inner(by, cy), inner(ax, cx), inner(ay, cy)], tones[tone]);
      polygon(g, [ax, ay, bx, by, cx + ((ax + bx) / 2 - cx) * table, cy + ((ay + by) / 2 - cy) * table], tones[Math.min(4, tone + (i % 2 ? 1 : 0))]);
    }
    const flat = points.map((value, i) => (i % 2 ? cy : cx) + (value - (i % 2 ? cy : cx)) * table);
    polygon(g, flat, tones[2]);
    return flat;
  }

  const around = (n, r, turn, cx = 32, cy = 31) => Array.from({ length: n * 2 }, (_, i) => {
    const at = turn + (Math.floor(i / 2) / n) * TAU;
    return i % 2 ? cy + Math.sin(at) * r : cx + Math.cos(at) * r;
  });

  const FULL = [10, 3, 54, 3, 61, 10, 61, 52, 54, 59, 10, 59, 3, 52, 3, 10]; // badan batu yang memenuhi petak

  const GEM_ARTS = {
    none() {},
    step(g, tones) {
      cut(g, [16, 10, 48, 10, 53, 15, 53, 47, 48, 52, 16, 52, 11, 47, 11, 15], 0.62, tones);
      polygon(g, [20, 20, 40, 20, 24, 42, 20, 42], tones[3]);
    },
    hex(g, tones) {
      cut(g, around(6, 25, Math.PI / 6), 0.55, tones);
      polygon(g, [32, 18, 43, 25, 21, 38, 21, 25], tones[3]);
    },
    diamond(g, tones) {
      cut(g, [32, 5, 58, 31, 32, 57, 6, 31], 0.5, tones);
      polygon(g, [32, 18, 45, 31, 19, 31], tones[3]);
    },
    halves(g, tones) {
      polygon(g, [9, 9, 55, 9, 9, 55], tones[3]);
      polygon(g, [55, 9, 55, 55, 9, 55], tones[1]);
      polygon(g, [18, 18, 40, 18, 18, 40], tones[4]);
      polygon(g, [46, 24, 46, 46, 24, 46], tones[0]);
    },
    star(g, tones) {
      for (let i = 0; i < 8; i++) {
        const at = (i / 8) * TAU - Math.PI / 2;
        const reach = i % 2 ? 17 : 27;
        const tip = [32 + Math.cos(at) * reach, 31 + Math.sin(at) * reach];
        const side = (turn) => [32 + Math.cos(at + turn) * 9, 31 + Math.sin(at + turn) * 9];
        polygon(g, [32, 31, ...side(-Math.PI / 8), ...tip], tones[4]);
        polygon(g, [32, 31, ...side(Math.PI / 8), ...tip], tones[i > 1 && i < 6 ? 0 : 1]);
      }
      dot(g, 32, 31, 5, tones[4]);
    },
    round(g, tones) {
      cut(g, around(12, 26, 0), 0.52, tones);
      polygon(g, around(6, 13, 0.26), tones[2]);
      polygon(g, [32, 18, 43, 26, 32, 31, 21, 26], tones[4]);
    },
    octagon(g, tones) {
      cut(g, around(8, 27, Math.PI / 8), 0.72, tones);
      cut(g, around(8, 16, Math.PI / 8), 0.55, tones);
    },
    princess(g, tones) {
      for (const [x, y, tone] of [[-1, -1, 4], [1, -1, 3], [1, 1, 0], [-1, 1, 2]]) {
        polygon(g, [32, 31, 32 + x * 24, 31, 32 + x * 24, 31 + y * 24], tones[tone]);
        polygon(g, [32, 31, 32, 31 + y * 24, 32 + x * 24, 31 + y * 24], tones[Math.min(4, tone + 1)]);
      }
      polygon(g, [32, 21, 42, 31, 32, 41, 22, 31], tones[3]);
      polygon(g, [32, 21, 42, 31, 22, 31], tones[4]);
    },
  };

  /** Bongkah kristal yang tumbuh dari tepi. */
  function crystal(g, x, y, height, width, lean, [dark, mid, light]) {
    g.save();
    g.translate(x, y);
    g.rotate(lean);
    polygon(g, [-width, 0, -width, -height * 0.72, 0, -height, width, -height * 0.72, width, 0], mid);
    polygon(g, [0, 0, 0, -height, width, -height * 0.72, width, 0], dark);
    polygon(g, [-width, 0, -width, -height * 0.72, -width * 0.35, -height * 0.62, -width * 0.35, 0], light);
    g.restore();
  }

  const PRISM = ['#ffffff', '#ff8fc0', '#ffd65c', '#5ff0c0', '#6aa8ff'];
  const CAVE = [['#2c1f78', '#4531ad', '#6a52dc'], ['#1b3a7d', '#2a5cb8', '#5b93ea'], ['#56217f', '#8135b5', '#b768e6']];

  const kristal = {
    color: { dark: GEM.dark, deep: GEM.deep, paper: '#ffffff', bad: '#ff3d5e', ghost: '#ffffff', number: '#b9c6ff', pick: '#2b2570' },

    /** Batu mulia yang memenuhi petak: badan bersegi, lalu asahan khas warnanya. */
    tile(g, index) {
      const { art, tones } = GEM_GLAZES[index];
      polygon(g, [9, 1, 55, 1, 63, 9, 63, 55, 55, 63, 9, 63, 1, 55, 1, 9], GEM.dark);
      cut(g, FULL, 0.84, tones);
      GEM_ARTS[art](g, tones);
      if (index === GREY) {
        line(g, [18, 12, 30, 28, 24, 36, 40, 52], 2, '#25243a');
        return;
      }
      line(g, [11, 6, 30, 6], 2.6, '#ffffff');
      glint(g, 48, 13, 7, '#ffffff');
    },

    backdrop(g, w, h, layout) {
      g.fillStyle = GEM.wall;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        const x = chance(21, i) * w;
        const y = chance(22, i) * h;
        const s = 30 + chance(23, i) * 70;
        polygon(g, [x, y - s, x + s * 0.8, y, x + s * 0.2, y + s, x - s * 0.7, y + s * 0.3], i % 2 ? '#1c164d' : '#130f36');
      }
      // Gugusan kristal mengintip dari semua sisi
      for (let i = 0; i < 30; i++) {
        const along = chance(24, i);
        const height = 34 + chance(25, i) * 44;
        const width = 6 + chance(26, i) * 7;
        const lean = (chance(27, i) - 0.5) * 0.9;
        const colors = CAVE[i % 3];
        if (i % 4 === 0) crystal(g, along * w, h + 6, height, width, lean, colors);
        else if (i % 4 === 1) crystal(g, along * w, -6, height * 0.7, width, Math.PI + lean, colors);
        else if (i % 4 === 2) crystal(g, -6, along * h, height * 0.8, width, Math.PI / 2 + lean, colors);
        else crystal(g, w + 6, along * h, height * 0.8, width, -Math.PI / 2 + lean, colors);
      }
      const { board, cell, slots } = layout;
      const slab = (x, y, width, height, fill) => {
        const c = 12;
        const body = (o) => [x + c - o, y - o, x + width - c + o, y - o, x + width + o, y + c - o, x + width + o, y + height - c + o, x + width - c + o, y + height + o, x + c - o, y + height + o, x - o, y + height - c + o, x - o, y + c - o];
        polygon(g, body(5), GEM.dark);
        polygon(g, body(3), '#5f6fd6');
        polygon(g, [x + c - 3, y - 3, x + width - c + 3, y - 3, x + width - c, y, x + c, y], '#dfe6ff');
        polygon(g, [x - 3, y + c - 3, x + c - 3, y - 3, x + c, y, x, y + c, x, y + height - c, x - 3, y + height - c + 3], '#a9b8ff');
        polygon(g, body(0), fill);
      };
      slab(board.x - PANEL_PAD, board.y - PANEL_PAD, boardWidth(layout), boardHeight(layout), GEM.panel);
      eachCell(layout, (x, y) => {
        const c = cell - 3;
        const at = [x + 1.5, y + 1.5];
        const well = (o) => [at[0] + 7 - o, at[1] + o, at[0] + c - 7 + o, at[1] + o, at[0] + c - o, at[1] + 7, at[0] + c - o, at[1] + c - 7, at[0] + c - 7, at[1] + c - o, at[0] + 7, at[1] + c - o, at[0] + o, at[1] + c - 7, at[0] + o, at[1] + 7];
        polygon(g, well(0), GEM.wellEdge);
        g.save();
        g.translate(0, 1.5);
        polygon(g, well(1.5), GEM.well);
        g.restore();
        polygon(g, [x + cell * 0.2, y + cell * 0.82, x + cell * 0.82, y + cell * 0.2, x + cell * 0.82, y + cell * 0.82], '#231e5e');
      });
      for (const slot of slots) slab(slot.x + 3, slot.y + 3, slot.w - 6, slot.h - 8, '#1b1750');
    },

    /** Retak menjalar dulu, setelah itu ubinnya hilang dan diganti keping-keping di burst. */
    pop(ctx, image, x, y, cell, glaze, t) {
      if (t > 0.42) return;
      ctx.drawImage(image, x - cell / 2, y - cell / 2, cell, cell);
      const reach = (t / 0.42) * cell * 0.62;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = cell * 0.05;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * TAU + glaze;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(angle) * reach * 0.5, y + Math.sin(angle) * reach * 0.5);
        ctx.lineTo(x + Math.cos(angle + 0.3) * reach, y + Math.sin(angle + 0.3) * reach);
      }
      ctx.stroke();
    },

    burstTime: 1.1,
    burst(ctx, cell, glaze, seconds, seed) {
      const after = seconds - 0.126;
      if (after < 0) return;
      const { tones } = GEM_GLAZES[glaze];
      if (after < 0.16) {
        const flash = after / 0.16;
        glint(ctx, 0, 0, cell * (0.9 + flash * 0.35) * (1 - flash * 0.6), '#ffffff');
      }
      // Enam keping segitiga yang tadinya satu ubin utuh, makin jauh makin kecil
      const spin = (chance(seed, 1) - 0.5) * 9;
      const shrink = clamp((0.95 - after) * 2.6, 0, 1);
      for (let i = 0; i < 6; i++) {
        const angle = ((i + 0.5) / 6) * TAU;
        const far = cell * (0.27 + after * (2.2 + chance(seed, i + 5) * 2));
        const x = Math.cos(angle) * far;
        const y = Math.sin(angle) * far + after * after * cell * 11 - after * cell * 1.3;
        const turn = angle + spin * after * (0.6 + chance(seed, i + 12));
        const s = cell * 0.41 * shrink;
        const cos = Math.cos(turn) * s;
        const sin = Math.sin(turn) * s;
        const flip = Math.sin(after * 22 + i * 2) > 0;
        polygon(ctx, [x + cos, y + sin, x - cos * 0.7 - sin * 0.8, y - sin * 0.7 + cos * 0.8, x - cos * 0.7 + sin * 0.8, y - sin * 0.7 - cos * 0.8], tones[flip ? 4 : 1 + (i % 3)]);
        polygon(ctx, [x + cos, y + sin, x - cos * 0.7 - sin * 0.8, y - sin * 0.7 + cos * 0.8, x - cos * 0.25, y - sin * 0.25], tones[flip ? 3 : 4]);
      }
      for (let i = 0; i < 2; i++) {
        const angle = chance(seed, i + 30) * TAU;
        const far = cell * (0.3 + easeOut(clamp(after / 0.7, 0, 1)) * 1.1);
        glint(ctx, Math.cos(angle) * far, Math.sin(angle) * far, cell * 0.32 * Math.abs(Math.sin(after * 13 + i)) * shrink, '#ffffff');
      }
    },

    /** Cahaya pecah jadi pelangi: lima berkas melesat dari tengah ke kedua ujung garis, putihnya paling depan. */
    sweepTime: 0.75,
    sweep(ctx, length, cell, seconds) {
      const middle = length / 2;
      for (let i = PRISM.length - 1; i >= 0; i--) {
        const t = (seconds - i * 0.045) / 0.5;
        if (t <= 0 || t >= 1) continue;
        const half = easeOut(t) * (middle + cell * 1.2);
        const thick = cell * (0.16 + i * 0.12) * (1 - easeIn(t));
        const hole = middle * easeIn(t);
        for (const side of [-1, 1]) {
          polygon(ctx, [middle + side * hole, 0, middle + side * (hole + half) * 0.5, -thick, middle + side * half, 0, middle + side * (hole + half) * 0.5, thick], PRISM[i]);
        }
      }
      const head = easeOut(clamp(seconds / 0.45, 0, 1)) * (middle + cell * 0.3);
      const size = cell * 0.9 * (1 - clamp(seconds / 0.6, 0, 1));
      glint(ctx, middle - head, 0, size, '#ffffff');
      glint(ctx, middle + head, 0, size, '#ffffff');
    },

    /** Mendarat: kilat menyapu permukaannya. */
    landTime: 0.42,
    land(ctx, cell, seconds, seed) {
      const t = seconds / 0.42;
      const half = cell / 2 - 1;
      const at = -half * 2 + t * half * 4;
      const cutAt = (value) => clamp(value, -half, half);
      ctx.globalAlpha = 0.75 * (1 - t);
      polygon(ctx, [cutAt(at + half * 0.7), -half, cutAt(at + half * 1.5), -half, cutAt(at + half * 0.1), half, cutAt(at - half * 0.7), half], '#ffffff');
      ctx.globalAlpha = 1;
      glint(ctx, (chance(seed, 1) - 0.5) * cell * 0.7, (chance(seed, 2) - 0.5) * cell * 0.7, cell * 0.34 * Math.sin(t * Math.PI), '#ffffff');
    },

    /** Kilau kecil berpindah-pindah di ubin yang sudah terpasang. index: nomor petak. */
    idle(ctx, cell, index, time) {
      const beat = time * 0.32 + chance(7, index);
      const t = (beat % 1) / 0.14;
      if (t > 1 || chance(Math.floor(beat) + 3, index) > 0.42) return;
      const x = (chance(Math.floor(beat), index) - 0.5) * cell * 0.6;
      const y = (chance(Math.floor(beat), index + 90) - 0.5) * cell * 0.6;
      glint(ctx, x, y, cell * 0.3 * Math.sin(t * Math.PI), '#ffffff');
    },
  };

  /* ---------- Gambar siap pakai ---------- */

  const LOOKS = { tegel, permen, batik, kristal };
  const tileSets = new Map(); // satu set ubin per skin dan ukuran
  const SET_LIMIT = 60;

  /** Ubin nomor 1 sampai 9 berukuran pixels piksel layar, supaya tepinya tetap tajam. */
  function tiles(id, pixels) {
    const size = Math.max(4, Math.round(pixels));
    const key = id + size;
    let set = tileSets.get(key);
    if (set) return set;
    if (tileSets.size >= SET_LIMIT) tileSets.clear();
    set = [null];
    for (let index = 1; index <= GREY; index++) {
      const canvas = offscreen(size, size);
      const g = canvas.getContext('2d');
      g.scale(size / UNIT, size / UNIT);
      LOOKS[id].tile(g, index);
      set.push(canvas);
    }
    tileSets.set(key, set);
    return set;
  }

  for (const id in LOOKS) LOOKS[id].tiles = (pixels) => tiles(id, pixels);

  /* ---------- Contoh untuk toko ---------- */

  const SHOW = { w: 400, h: 300, cell: 58, board: { x: 26, y: 26, cols: 6, rows: 4 }, slots: [] };
  const SHOW_LOOP = 3.4;
  const DROP_END = 0.95; // detik balok menyentuh papan
  const CLEAR_AT = 1.2;
  const REFILL_AT = 2.5;
  const STILL_TIME = CLEAR_AT + 0.28;
  // Papan kecil dengan dua baris yang tinggal menunggu balok 2 x 2.
  const SHOW_TILES = [[0, 0, 0, 0, 0, 7], [5, 5, 0, 0, 8, 7], [3, 1, 0, 0, 6, 6], [1, 1, 0, 0, 4, 3]];
  const SHOW_PIECE = [[2, 2], [2, 3], [3, 2], [3, 3]];

  /** Adegan berulang: balok turun, dua baris penuh, lalu hilang dengan efek skinnya. */
  function preview(ctx, w, h, id, time) {
    const skin = LOOKS[id];
    const scale = Math.max(w / SHOW.w, h / SHOW.h);
    const density = scale * (ctx.getTransform().a || 1);
    const now = reducedMotion ? STILL_TIME : time;
    const t = now % SHOW_LOOP;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.translate((w - SHOW.w * scale) / 2, (h - SHOW.h * scale) / 2);
    ctx.scale(scale, scale);
    ctx.drawImage(showBoard(id, density), 0, 0, SHOW.w, SHOW.h);
    const set = tiles(id, SHOW.cell * density);
    drawShowTiles(ctx, skin, set, t, now);
    if (t < CLEAR_AT) drawShowPiece(ctx, skin, set, t);
    else drawShowClear(ctx, skin, set, t - CLEAR_AT);
    ctx.restore();
  }

  const showX = (col) => SHOW.board.x + (col + 0.5) * SHOW.cell;
  const showY = (row) => SHOW.board.y + (row + 0.5) * SHOW.cell;

  /** Jalankan draw dengan titik (0, 0) di tengah petak. */
  function atCell(ctx, row, col, draw) {
    ctx.save();
    ctx.translate(showX(col), showY(row));
    draw();
    ctx.restore();
  }

  function drawShowTiles(ctx, skin, set, t, now) {
    const { cell } = SHOW;
    const isCleared = t >= CLEAR_AT;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        const glaze = SHOW_TILES[row][col];
        if (!glaze || (isCleared && row > 1 && t < REFILL_AT)) continue;
        const grown = row > 1 && isCleared ? easeOut(clamp((t - REFILL_AT - col * 0.05) / 0.3, 0, 1)) : 1;
        const size = cell * grown;
        if (size > 1) ctx.drawImage(set[glaze], showX(col) - size / 2, showY(row) - size / 2, size, size);
        if (skin.idle && grown === 1) atCell(ctx, row, col, () => skin.idle(ctx, cell, row * SIZE + col, now * 1.6));
      }
    }
  }

  function drawShowPiece(ctx, skin, set, t) {
    const { cell } = SHOW;
    const fall = clamp((t - 0.35) / (DROP_END - 0.35), 0, 1);
    const lift = (1 - easeOut(fall)) * cell * 1.75;
    const landed = t - DROP_END;
    const landTime = skin.landTime || 0;
    const wobble = skin.landShape && landed > 0 && landed < landTime ? skin.landShape(landed / landTime) : 0;
    if (lift > 1) {
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = skin.color.dark;
      for (const [row, col] of SHOW_PIECE) ctx.fillRect(showX(col) - cell / 2 + 1, showY(row) - cell / 2 - lift + 9, cell - 2, cell);
      ctx.globalAlpha = 1;
    }
    for (const [row, col] of SHOW_PIECE) {
      const wide = cell * (1 + wobble);
      const tall = cell * (1 - wobble);
      ctx.drawImage(set[2], showX(col) - wide / 2, showY(row) - tall / 2 - lift, wide, tall);
    }
    if (!skin.land || landed < 0 || landed >= landTime) return;
    for (const [row, col] of SHOW_PIECE) atCell(ctx, row, col, () => skin.land(ctx, cell, landed, row * 9 + col));
  }

  function drawShowClear(ctx, skin, set, seconds) {
    const { cell } = SHOW;
    const glazeAt = (row, col) => SHOW_TILES[row][col] || 2;
    const delay = (col) => Math.abs(col - 2.5) * 0.045;
    for (const row of [2, 3]) {
      for (let col = 0; col < 6; col++) {
        const at = seconds - delay(col);
        if (at < 0.3) skin.pop(ctx, set[glazeAt(row, col)], showX(col), showY(row), cell, glazeAt(row, col), clamp(at / 0.3, 0, 1));
      }
    }
    if (skin.sweep && seconds < skin.sweepTime) {
      for (const row of [2, 3]) atCell(ctx, row, -0.5, () => skin.sweep(ctx, cell * 6, cell, seconds));
    }
    for (const row of [2, 3]) {
      for (let col = 0; col < 6; col++) {
        const at = seconds - delay(col);
        if (at > 0 && at < skin.burstTime) atCell(ctx, row, col, () => skin.burst(ctx, cell, glazeAt(row, col), at, row * 7 + col + 1));
      }
    }
  }

  /** Papan kosong untuk contoh, disimpan karena tidak bergerak. */
  function showBoard(id, density) {
    const key = id + 'board' + Math.round(density * 100);
    let made = tileSets.get(key);
    if (made) return made;
    made = offscreen(SHOW.w * density, SHOW.h * density);
    const g = made.getContext('2d');
    g.scale(density, density);
    LOOKS[id].backdrop(g, SHOW.w, SHOW.h, SHOW);
    tileSets.set(key, made);
    return made;
  }

  skins.define('block-puzzle', LOOKS, preview);
})();
