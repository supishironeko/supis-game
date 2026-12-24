/* Skin Fruit Merge: gambar buah, peti, pembawa buah, dan efek gabungan. Dipakai game dan toko.
   Buah digambar pada lingkaran berjari-jari 1, lalu disimpan sebagai gambar siap pakai per ukuran.
   Semua efek adalah fungsi dari waktu dan benih acak, jadi tidak ada keadaan yang perlu disimpan. */
(function () {
  'use strict';

  const { skins, reducedMotion } = window.Supis;
  const TAU = Math.PI * 2;
  const COUNT = 11;
  const MARGIN = 1.22; // ruang di luar lingkaran untuk duri, rambut, dan daun
  const PLAIN = 'rgba(0,0,0,0)';

  /* ---------- Alat gambar ---------- */

  function disc(g, x, y, r, color) {
    if (color) g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }

  function oval(g, x, y, rx, ry, color, angle = 0) {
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

  function shape(g, points, color) {
    if (color) g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.closePath();
    g.fill();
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

  function plate(g, x, y, w, h, r, color) {
    if (color) g.fillStyle = color;
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
    g.fill();
  }

  /** Daun lancip dari (x, y) ke arah angle. */
  function leaf(g, x, y, length, width, angle, color, vein) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(length * 0.45, -width, length, 0);
    g.quadraticCurveTo(length * 0.45, width, 0, 0);
    g.fill();
    if (vein) line(g, [length * 0.12, 0, length * 0.8, 0], width * 0.16, vein);
    g.restore();
  }

  /** Bintang atau bunga bersudut n, inner: jari-jari lekukannya. */
  function star(g, x, y, r, n, inner, color, angle = -Math.PI / 2) {
    if (color) g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const reach = i % 2 ? r * inner : r;
      const at = angle + (i * Math.PI) / n;
      g.lineTo(x + Math.cos(at) * reach, y + Math.sin(at) * reach);
    }
    g.closePath();
    g.fill();
  }

  /** Tepi bergelombang: n lekuk sedalam depth. */
  function wavy(g, r, n, depth, color, angle = 0) {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const at = (i / 120) * TAU;
      const reach = r * (1 - depth * (0.5 - 0.5 * Math.cos(n * (at - angle))));
      g.lineTo(Math.cos(at) * reach, Math.sin(at) * reach);
    }
    g.closePath();
    g.fill();
  }

  /** Jalankan draw di dalam lingkaran berjari-jari r saja. */
  function inside(g, r, draw) {
    g.save();
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.clip();
    draw();
    g.restore();
  }

  /** Badan bulat dengan tepi gelap yang tegas. */
  function ball(g, base, edge) {
    disc(g, 0, 0, 1, edge);
    disc(g, 0, 0, 0.925, base);
  }

  function heart(g, x, y, r, color) {
    if (color) g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y + r * 0.98);
    g.bezierCurveTo(x - r * 0.75, y + r * 0.62, x - r * 1.12, y + r * 0.05, x - r * 0.96, y - r * 0.42);
    g.bezierCurveTo(x - r * 0.8, y - r * 0.98, x - r * 0.2, y - r * 0.98, x, y - r * 0.55);
    g.bezierCurveTo(x + r * 0.2, y - r * 0.98, x + r * 0.8, y - r * 0.98, x + r * 0.96, y - r * 0.42);
    g.bezierCurveTo(x + r * 1.12, y + r * 0.05, x + r * 0.75, y + r * 0.62, x, y + r * 0.98);
    g.fill();
  }

  /** Angka acak 0 sampai 1 yang selalu sama untuk benih dan nomor yang sama. */
  function chance(seed, n) {
    const value = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  const easeOut = (t) => 1 - (1 - t) ** 3;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /* ---------- Buah Pasar ---------- */

  const FRUITS = [
    function jamblang(g) {
      ball(g, '#4a2a7a', '#22103f');
      oval(g, 0.12, 0.2, 0.62, 0.6, '#5b3891');
      disc(g, 0, -0.62, 0.3, '#22103f');
      star(g, 0, -0.62, 0.26, 5, 0.5, '#9a78c9');
    },
    function duku(g) {
      ball(g, '#eccb7e', '#8f6a2b');
      for (const [x, y, r] of [[-0.5, 0.1, 0.07], [0.42, 0.3, 0.09], [-0.1, 0.56, 0.07], [0.5, -0.24, 0.06], [0.05, 0.1, 0.05], [-0.42, 0.52, 0.05]]) disc(g, x, y, r, '#b98f45');
      star(g, 0, -0.62, 0.34, 5, 0.55, '#7a5423');
      disc(g, 0, -0.62, 0.11, '#4e3312');
    },
    function rambutan(g) {
      for (let i = 0; i < 26; i++) {
        const at = (i / 26) * TAU;
        const bend = i % 2 ? 0.16 : -0.1;
        const far = i % 2 ? 1.12 : 1.02;
        line(g, [Math.cos(at) * 0.7, Math.sin(at) * 0.7, Math.cos(at + bend / 2) * 0.92, Math.sin(at + bend / 2) * 0.92, Math.cos(at + bend) * far, Math.sin(at + bend) * far], 0.075, i % 2 ? '#a8b83a' : '#8f1720');
      }
      disc(g, 0, 0, 0.86, '#8f1720');
      disc(g, 0, 0, 0.79, '#e03a35');
      for (let i = 0; i < 16; i++) {
        const at = i * 2.4;
        const reach = 0.17 * Math.sqrt(i);
        const x = Math.cos(at) * reach;
        const y = Math.sin(at) * reach;
        line(g, [x, y, x + Math.cos(at + 0.5) * 0.15, y + Math.sin(at + 0.5) * 0.15], 0.06, i % 3 ? '#a31d24' : '#d5cf52');
      }
    },
    function salak(g) {
      g.fillStyle = '#3d1c0b';
      g.beginPath();
      g.moveTo(0, -1.16);
      g.quadraticCurveTo(0.2, -0.98, 0.5, -0.86);
      g.arc(0, 0, 1, -1.05, Math.PI + 1.05);
      g.quadraticCurveTo(-0.2, -0.98, 0, -1.16);
      g.fill();
      inside(g, 0.93, () => {
        g.fillStyle = '#8a4a20';
        g.fillRect(-1, -1, 2, 2);
        for (let row = 0; row < 8; row++) {
          for (let col = -4; col <= 4; col++) {
            const x = col * 0.36 + (row % 2) * 0.18;
            const y = 1.02 - row * 0.27;
            shape(g, [x - 0.2, y, x, y - 0.36, x + 0.2, y, x, y + 0.1], '#3d1c0b');
            shape(g, [x - 0.15, y - 0.01, x, y - 0.3, x + 0.15, y - 0.01, x, y + 0.06], (row + col) % 3 ? '#a75c28' : '#c77a3a');
          }
        }
      });
      shape(g, [-0.13, -0.86, 0, -1.14, 0.13, -0.86], '#d9b071');
    },
    function manggis(g) {
      ball(g, '#6d2350', '#33091f');
      oval(g, 0.1, 0.28, 0.7, 0.52, '#7f2f60');
      for (const [x, y, angle] of [[-0.36, -0.42, 0.5], [0.36, -0.42, -0.5], [-0.2, -0.72, -0.4], [0.2, -0.72, 0.4]]) {
        oval(g, x, y, 0.36, 0.25, '#3c5a1c', angle);
        oval(g, x, y - 0.015, 0.3, 0.19, '#8fb350', angle);
      }
      plate(g, -0.09, -1.08, 0.18, 0.4, 0.05, '#5c3b1a');
      star(g, 0.02, 0.62, 0.17, 6, 0.55, '#e8c79a', 0);
    },
    function jeruk(g) {
      ball(g, '#f78f1e', '#a44c05');
      for (let i = 0; i < 26; i++) {
        const at = i * 2.4 + 0.4;
        const reach = 0.165 * Math.sqrt(i + 1);
        disc(g, Math.cos(at) * reach, Math.sin(at) * reach + 0.06, 0.028, '#d56f0b');
      }
      star(g, 0, -0.66, 0.2, 5, 0.5, '#4f7a26');
      leaf(g, 0.03, -0.72, 0.74, 0.24, -0.18, '#2f7a35', '#79b84d');
      line(g, [0, -0.66, -0.05, -0.98], 0.1, '#5c3b1a');
    },
    function mangga(g) {
      g.fillStyle = '#7a4a08';
      const outline = () => {
        g.beginPath();
        g.moveTo(-0.1, -1);
        g.bezierCurveTo(0.72, -1.06, 1.06, -0.42, 1, 0.12);
        g.bezierCurveTo(0.93, 0.66, 0.42, 1.02, -0.06, 1);
        g.bezierCurveTo(-0.44, 0.98, -0.66, 0.88, -0.98, 0.62);
        g.bezierCurveTo(-0.9, 0.32, -1.02, 0.16, -1, -0.14);
        g.bezierCurveTo(-0.96, -0.62, -0.66, -0.96, -0.1, -1);
        g.closePath();
      };
      outline();
      g.fill();
      g.save();
      g.scale(0.925, 0.925);
      outline();
      g.clip();
      g.fillStyle = '#f7bd33';
      g.fillRect(-1.2, -1.2, 2.4, 2.4);
      disc(g, 0.55, -0.5, 0.95, '#f29a35');
      disc(g, 0.82, -0.62, 0.8, '#e2603a');
      disc(g, -0.95, 0.75, 0.62, '#a9bf45');
      for (const [x, y] of [[-0.3, -0.3], [-0.05, 0.2], [0.25, 0.5], [-0.5, 0.1], [0.05, -0.1], [-0.2, 0.62]]) disc(g, x, y, 0.032, '#c98312');
      g.restore();
      line(g, [-0.1, -0.92, -0.14, -1.1], 0.1, '#5c3b1a');
      leaf(g, -0.12, -0.98, 0.7, 0.2, 0.22, '#3f8a3a', '#8cc45a');
    },
    function naga(g) {
      // Sisik seperti nyala api, semuanya melengkung ke arah tangkai
      const flame = (x, y, size, lean) => {
        g.save();
        g.translate(x, y);
        g.rotate(lean);
        const tongue = (w, h, color) => {
          g.fillStyle = color;
          g.beginPath();
          g.moveTo(-w, 0);
          g.quadraticCurveTo(-w * 0.9, -h * 0.55, 0, -h);
          g.quadraticCurveTo(w * 0.9, -h * 0.55, w, 0);
          g.quadraticCurveTo(0, h * 0.32, -w, 0);
          g.fill();
        };
        tongue(size * 0.62, size * 1.25, '#4e7f22');
        tongue(size * 0.47, size * 1.02, '#b9d860');
        tongue(size * 0.56, size * 0.62, '#f04f98');
        g.restore();
      };
      for (let i = 0; i < 11; i++) {
        const at = -Math.PI / 2 + ((i - 5) / 11) * TAU * 0.98;
        flame(Math.cos(at) * 0.78, Math.sin(at) * 0.78, 0.3, at + Math.PI / 2);
      }
      disc(g, 0, 0, 0.96, '#8c0f4a');
      disc(g, 0, 0, 0.885, '#e23a86');
      inside(g, 0.93, () => {
        for (const [y, xs] of [[0.86, [-0.4, 0.4]], [0.56, [-0.68, 0, 0.68]], [0.2, [-0.38, 0.38]], [-0.16, [-0.72, 0, 0.72]], [-0.46, [-0.36, 0.36]]]) {
          for (const x of xs) flame(x, y, 0.36, x * 0.55);
        }
      });
      flame(0, -0.72, 0.3, 0);
    },
    function pepaya(g) {
      ball(g, '#6d9c37', '#35561a');
      disc(g, 0, 0, 0.85, '#f7b04a');
      disc(g, 0, 0, 0.79, '#f5803a');
      star(g, 0, 0, 0.56, 5, 0.66, '#c94f1f');
      star(g, 0, 0, 0.49, 5, 0.66, '#ffb25e');
      for (let i = 0; i < 19; i++) {
        const at = i * 2.4;
        const reach = 0.088 * Math.sqrt(i) + 0.02;
        const x = Math.cos(at) * reach;
        const y = Math.sin(at) * reach;
        disc(g, x, y, 0.057, '#2a2320');
        disc(g, x - 0.018, y - 0.018, 0.016, '#8a8078');
      }
      for (let i = 0; i < 10; i++) {
        const at = (i / 10) * TAU + 0.3;
        line(g, [Math.cos(at) * 0.62, Math.sin(at) * 0.62, Math.cos(at) * 0.71, Math.sin(at) * 0.71], 0.03, '#fba564');
      }
    },
    function semangka(g) {
      ball(g, '#58ad4e', '#173d22');
      inside(g, 0.925, () => {
        g.lineJoin = 'round';
        for (const bow of [-0.95, -0.5, 0, 0.5, 0.95]) {
          const points = [];
          for (let i = 0; i <= 14; i++) {
            const y = -1 + i / 7;
            const curve = Math.sqrt(Math.max(0, 1 - y * y));
            points.push(bow * curve + (i % 2 ? 0.055 : -0.055), y);
          }
          line(g, points, 0.2, '#1f6b36');
          line(g, points, 0.05, '#2f8a45');
        }
      });
      disc(g, 0, -0.86, 0.12, '#b8cf72');
      line(g, [0, -0.86, 0.04, -1, 0.16, -1.08, 0.25, -1.01], 0.075, '#4c7a2a');
    },
    function durian(g) {
      star(g, 0, 0, 1.09, 30, 0.87, '#565017');
      star(g, 0, 0, 1.0, 30, 0.88, '#a89d34');
      for (let ringAt = 0; ringAt < 5; ringAt++) {
        const reach = 0.82 - ringAt * 0.185;
        const count = Math.round(24 * reach) + 1;
        for (let i = 0; i < count; i++) {
          const at = ((i + (ringAt % 2) / 2) / count) * TAU;
          const x = Math.cos(at) * reach;
          const y = Math.sin(at) * reach;
          shape(g, [x - 0.115, y + 0.085, x, y - 0.14, x + 0.115, y + 0.085], '#6d651f');
          shape(g, [x - 0.085, y + 0.06, x, y - 0.13, x + 0.01, y + 0.07], '#dbcf5e');
          shape(g, [x + 0.01, y + 0.07, x, y - 0.13, x + 0.085, y + 0.06], '#b3a83c');
        }
      }
      // Kulitnya merekah, dagingnya kelihatan
      g.save();
      g.translate(0.02, 0.16);
      oval(g, 0, 0, 0.6, 0.34, '#565017', -0.16);
      oval(g, 0, 0, 0.53, 0.275, '#fff1c9', -0.16);
      oval(g, -0.24, 0.05, 0.22, 0.17, '#e8b83a', -0.2);
      oval(g, 0.2, -0.03, 0.26, 0.19, '#e8b83a', -0.1);
      oval(g, -0.25, 0.03, 0.18, 0.13, '#ffd95e', -0.2);
      oval(g, 0.18, -0.05, 0.215, 0.145, '#ffd95e', -0.1);
      g.restore();
      line(g, [0, -0.9, 0.02, -1.14], 0.2, '#4a3312');
      line(g, [0, -0.92, 0.02, -1.12], 0.1, '#80602b');
    },
  ];

  /* ---------- Jeli ---------- */

  const JELLY = [
    ['#ffd21f', '#d99100', '#ffee8f'], ['#f03c4a', '#a8102a', '#ff9a9d'], ['#ff9126', '#c85400', '#ffc98a'],
    ['#ff6fae', '#c42c70', '#ffc0dc'], ['#9b5de8', '#5d25a8', '#d2b2ff'], ['#c9742c', '#7c3c0c', '#f0b67c'],
    ['#7ed43a', '#3e8a10', '#cdf59a'], ['#3aa8f5', '#0f62ab', '#a9dcff'], ['#ffe3ea', '#e58aa5', '#ffffff'],
    ['#17c3b2', '#06786f', '#92f0e4'], ['#ff5d8f', '#9c1f58', '#ffd0df'],
  ];

  /** Muka kecil yang ramah. */
  function face(g, y, size, ink, cheek) {
    for (const side of [-1, 1]) {
      oval(g, side * size * 0.62, y, size * 0.15, size * 0.2, ink);
      disc(g, side * size * 0.62 - size * 0.05, y - size * 0.07, size * 0.06, '#ffffff');
      if (cheek) oval(g, side * size * 0.98, y + size * 0.3, size * 0.2, size * 0.12, cheek);
    }
    g.strokeStyle = ink;
    g.lineWidth = size * 0.11;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, y + size * 0.12, size * 0.24, 0.35, Math.PI - 0.35);
    g.stroke();
  }

  /** Badan jeli: tepi gelap, badan bening, lapisan terang di dalam, dan alas yang lebih pekat. */
  function jelly(g, level, silhouette) {
    const [base, edge, light] = JELLY[level];
    silhouette(1, edge);
    silhouette(0.92, base);
    g.save();
    g.globalAlpha = 0.5;
    silhouette(0.72, light);
    g.globalAlpha = 1;
    silhouette(0.6, base);
    g.restore();
  }

  const JELLIES = [
    (g) => {
      jelly(g, 0, (r, color) => disc(g, 0, 0, r, color));
    },
    (g) => {
      const [base, edge, light] = JELLY[1];
      ring(g, 0, 0, 0.7, 0.6, edge);
      ring(g, 0, 0, 0.7, 0.46, base);
      g.globalAlpha = 0.65;
      ring(g, 0, 0, 0.7, 0.13, light);
      g.globalAlpha = 1;
    },
    (g) => {
      const round = (r, color) => {
        g.strokeStyle = color;
        g.lineJoin = 'round';
        g.lineWidth = r * 0.42;
        star(g, 0, 0, r * 0.86, 5, 0.66, color);
        g.stroke();
      };
      jelly(g, 2, round);
      face(g, 0, 0.3, '#5c2600');
    },
    (g) => {
      jelly(g, 3, (r, color) => heart(g, 0, 0.03 * r, r * 1.02, color));
      face(g, -0.12, 0.34, '#6d0d38', '#ff4f96');
    },
    (g) => {
      jelly(g, 4, (r, color) => wavy(g, r, 5, 0.24, color, -Math.PI / 2));
      disc(g, 0, 0, 0.36, '#5d25a8');
      disc(g, 0, 0, 0.3, '#ffd84a');
      face(g, -0.03, 0.17, '#5d3300');
    },
    (g) => {
      const [base, edge, light] = JELLY[5];
      for (const side of [-1, 1]) {
        disc(g, side * 0.66, -0.64, 0.38, edge);
        disc(g, side * 0.66, -0.64, 0.3, base);
        disc(g, side * 0.66, -0.64, 0.17, light);
      }
      ball(g, base, edge);
      g.globalAlpha = 0.4;
      disc(g, 0, 0.02, 0.76, light);
      g.globalAlpha = 1;
      disc(g, 0, 0.02, 0.68, base);
      oval(g, 0, 0.26, 0.4, 0.3, light);
      oval(g, 0, 0.12, 0.14, 0.095, '#4a2005');
      for (const side of [-1, 1]) {
        oval(g, side * 0.36, -0.1, 0.09, 0.12, '#4a2005');
        disc(g, side * 0.36 - 0.03, -0.14, 0.035, '#ffffff');
      }
      line(g, [0, 0.2, 0, 0.32], 0.05, '#4a2005');
      g.beginPath();
      g.arc(0, 0.3, 0.12, 0.2, Math.PI - 0.2);
      g.stroke();
    },
    (g) => {
      const [, edge, light] = JELLY[6];
      jelly(g, 6, (r, color) => wavy(g, r, 12, 0.13, color));
      for (let i = 0; i < 12; i++) {
        const at = ((i + 0.5) / 12) * TAU;
        line(g, [Math.cos(at) * 0.64, Math.sin(at) * 0.64, Math.cos(at) * 0.8, Math.sin(at) * 0.8], 0.045, edge);
      }
      g.globalAlpha = 0.6;
      ring(g, 0, 0, 0.55, 0.05, light);
      g.globalAlpha = 1;
      face(g, -0.06, 0.32, '#1f4a05', '#4faf1c');
    },
    (g) => {
      const [base, edge, light] = JELLY[7];
      for (const side of [-1, 1]) {
        shape(g, [side * 0.12, -0.8, side * 0.86, -1.14, side * 0.97, -0.2], edge);
        shape(g, [side * 0.26, -0.8, side * 0.8, -1.02, side * 0.88, -0.32], base);
        shape(g, [side * 0.42, -0.78, side * 0.74, -0.92, side * 0.78, -0.5], '#ffb0cf');
      }
      ball(g, base, edge);
      g.globalAlpha = 0.45;
      disc(g, 0, 0.02, 0.78, light);
      g.globalAlpha = 1;
      disc(g, 0, 0.02, 0.7, base);
      face(g, -0.04, 0.52, '#062e52', '#ff9ac4');
      for (const side of [-1, 1]) for (const tilt of [-0.06, 0.07]) line(g, [side * 0.56, 0.2 + tilt * 0.6, side * 0.86, 0.17 + tilt * 2], 0.028, '#eaf7ff');
    },
    (g) => {
      const [base, edge] = JELLY[8];
      wavy(g, 1, 8, 0.15, edge);
      wavy(g, 0.93, 8, 0.15, base);
      wavy(g, 0.78, 8, 0.15, '#ff8fae');
      wavy(g, 0.66, 8, 0.15, '#fff4f6');
      wavy(g, 0.5, 8, 0.13, '#ff5d86');
      face(g, -0.05, 0.27, '#5c0a22', '#ffa7bd');
      for (let i = 0; i < 8; i++) {
        const at = ((i + 0.5) / 8) * TAU;
        disc(g, Math.cos(at) * 0.61, Math.sin(at) * 0.61, 0.04, '#ff5d86');
      }
    },
    (g) => {
      const [base, edge, light] = JELLY[9];
      ball(g, base, edge);
      inside(g, 0.925, () => {
        const layers = ['#92f0e4', '#17c3b2', '#fff7d6', '#ffcf4a', '#ff8d5c', '#ffffff', '#17c3b2'];
        layers.forEach((color, i) => {
          g.fillStyle = color;
          g.beginPath();
          const top = -0.62 + i * 0.24;
          g.moveTo(-1, 1);
          for (let k = 0; k <= 24; k++) g.lineTo(-1 + k / 12, top + Math.sin(k * 0.9 + i) * 0.03);
          g.lineTo(1, 1);
          g.fill();
        });
      });
      disc(g, 0, -0.02, 0.44, edge);
      disc(g, 0, -0.02, 0.385, light);
      face(g, -0.08, 0.28, '#04433e', '#ff9d7a');
    },
    (g) => {
      const bands = ['#7a1048', '#f03c5c', '#ff9126', '#ffd21f', '#6fce3c', '#2fa6f2', '#8d58e0'];
      bands.forEach((color, i) => wavy(g, 1 - i * 0.075, 14, 0.075, color, i * 0.12));
      disc(g, 0, 0, 0.5, '#fff6fa');
      face(g, -0.08, 0.38, '#4a0d2c', '#ff9cc0');
      for (let i = 0; i < 30; i++) {
        const at = i * 2.4;
        const reach = 0.56 + chance(3, i) * 0.34;
        const x = Math.cos(at) * reach;
        const y = Math.sin(at) * reach;
        line(g, [x, y, x + Math.cos(i) * 0.05, y + Math.sin(i) * 0.05], 0.032, '#ffffff');
      }
    },
  ];

  /* ---------- Tata Surya ---------- */

  function craters(g, list, dark, light) {
    for (const [x, y, r] of list) {
      disc(g, x, y, r, light);
      disc(g, x - r * 0.14, y - r * 0.14, r * 0.84, dark);
    }
  }

  /** Pita awan mendatar yang bergelombang. */
  function bands(g, list) {
    inside(g, 0.925, () => {
      for (const [y, height, color, wave] of list) {
        g.fillStyle = color;
        g.beginPath();
        for (let i = 0; i <= 20; i++) g.lineTo(-1 + i / 10, y + Math.sin(i * 0.8 + y * 9) * wave);
        for (let i = 20; i >= 0; i--) g.lineTo(-1 + i / 10, y + height + Math.sin(i * 0.7 + y * 5) * wave);
        g.fill();
      }
    });
  }

  const PLANETS = [
    function meteor(g) {
      const rock = (r, color) => {
        const points = [];
        for (let i = 0; i < 11; i++) {
          const at = (i / 11) * TAU;
          const reach = r * (0.86 + chance(4, i) * 0.16);
          points.push(Math.cos(at) * reach, Math.sin(at) * reach);
        }
        shape(g, points, color);
      };
      rock(1.04, '#3b2a3d');
      rock(0.9, '#a07a8c');
      craters(g, [[-0.25, -0.2, 0.26], [0.36, 0.22, 0.2], [-0.2, 0.46, 0.13]], '#6d4d63', '#cdaab6');
    },
    function merkurius(g) {
      ball(g, '#c98f5a', '#5c3519');
      inside(g, 0.925, () => disc(g, 0.55, 0.6, 0.8, '#b07743'));
      craters(g, [[-0.35, -0.3, 0.24], [0.35, -0.42, 0.14], [0.3, 0.32, 0.27], [-0.4, 0.42, 0.16]], '#8d5a30', '#ecbf8e');
    },
    function bulan(g) {
      ball(g, '#dfe3ee', '#6a7288');
      inside(g, 0.925, () => {
        oval(g, -0.4, -0.3, 0.46, 0.36, '#c3c9da', 0.5);
        oval(g, 0.45, 0.45, 0.5, 0.34, '#c3c9da', -0.4);
      });
      craters(g, [[-0.42, -0.3, 0.2], [0.18, -0.52, 0.13], [0.42, 0.1, 0.17], [-0.08, 0.3, 0.25], [0.35, 0.6, 0.11], [-0.6, 0.3, 0.1]], '#9aa3ba', '#f7f9ff');
    },
    function mars(g) {
      ball(g, '#d9512c', '#6d1a0a');
      bands(g, [[-0.35, 0.3, '#c0401f', 0.07], [0.3, 0.34, '#e8713f', 0.06]]);
      line(g, [-0.62, 0.12, -0.3, 0.02, 0, 0.12, 0.32, 0.03, 0.66, 0.14], 0.09, '#8c260e');
      inside(g, 0.925, () => oval(g, 0, -0.96, 0.52, 0.28, '#fff4ea'));
      craters(g, [[0.4, -0.3, 0.13], [-0.36, 0.5, 0.15]], '#a83315', '#f59166');
    },
    function venus(g) {
      ball(g, '#ffc64d', '#94560a');
      bands(g, [[-0.72, 0.2, '#ffe49a', 0.07], [-0.38, 0.22, '#f29b2b', 0.09], [0, 0.18, '#ffe49a', 0.09], [0.32, 0.22, '#f29b2b', 0.08], [0.68, 0.14, '#ffe49a', 0.06]]);
      line(g, [-0.35, -0.08, 0.05, -0.18, 0.4, -0.05, 0.1, 0.08], 0.07, '#cf7412');
    },
    function bumi(g) {
      ball(g, '#2d8df0', '#0b3576');
      inside(g, 0.925, () => {
        g.fillStyle = '#46b354';
        g.beginPath();
        g.moveTo(-0.82, -0.62);
        g.bezierCurveTo(-0.3, -0.95, 0.02, -0.6, -0.18, -0.34);
        g.bezierCurveTo(-0.3, -0.18, -0.52, -0.2, -0.44, 0.02);
        g.bezierCurveTo(-0.12, 0.08, -0.08, 0.4, -0.32, 0.72);
        g.bezierCurveTo(-0.62, 0.6, -0.55, 0.2, -0.78, 0.02);
        g.closePath();
        g.fill();
        g.beginPath();
        g.moveTo(0.3, -0.7);
        g.bezierCurveTo(0.66, -0.76, 1, -0.4, 0.94, 0);
        g.bezierCurveTo(0.8, 0.12, 0.78, 0.5, 0.52, 0.52);
        g.bezierCurveTo(0.34, 0.3, 0.46, 0.06, 0.2, -0.06);
        g.bezierCurveTo(0.06, -0.3, 0.34, -0.4, 0.3, -0.7);
        g.fill();
        oval(g, 0.6, -0.3, 0.16, 0.1, '#d8c06a', 0.4);
        oval(g, 0, -0.95, 0.5, 0.16, '#ffffff');
        oval(g, 0, 0.96, 0.44, 0.15, '#ffffff');
      });
      for (const [x, y, w] of [[-0.2, -0.42, 0.62], [0.3, 0.26, 0.66], [-0.46, 0.42, 0.4]]) line(g, [x - w / 2, y, x - w / 6, y - 0.05, x + w / 2, y], 0.085, '#ffffff');
    },
    function uranus(g) {
      ball(g, '#8fe6e6', '#1f7b86');
      bands(g, [[-0.7, 0.22, '#b8f5f1', 0.02], [-0.16, 0.26, '#6fd3d8', 0.03], [0.4, 0.2, '#b8f5f1', 0.02]]);
    },
    function neptunus(g) {
      ball(g, '#3b57e0', '#121f73');
      bands(g, [[-0.72, 0.24, '#5876f5', 0.04], [-0.12, 0.2, '#2a41bd', 0.05], [0.42, 0.26, '#5876f5', 0.05]]);
      oval(g, 0.3, 0.12, 0.27, 0.16, '#1a2a8c', -0.1);
      for (const [x, y, w] of [[-0.35, -0.34, 0.5], [0.3, -0.12, 0.36], [-0.3, 0.32, 0.46], [0.2, 0.66, 0.34]]) line(g, [x - w / 2, y, x + w / 2, y - 0.03], 0.055, '#dfe8ff');
    },
    function saturnus(g) {
      ball(g, '#f2c879', '#855013');
      bands(g, [[-0.78, 0.2, '#ffe3a6', 0.02], [-0.42, 0.16, '#dba353', 0.02], [-0.1, 0.22, '#ffe3a6', 0.02], [0.3, 0.16, '#dba353', 0.02], [0.6, 0.18, '#ffe3a6', 0.02]]);
    },
    function jupiter(g) {
      ball(g, '#f3dcb8', '#7a4422');
      bands(g, [[-0.8, 0.16, '#d79a68', 0.03], [-0.52, 0.24, '#b9683c', 0.05], [-0.16, 0.13, '#e8b988', 0.05], [0.12, 0.3, '#c97a48', 0.05], [0.52, 0.13, '#e8b988', 0.04], [0.76, 0.14, '#a85c36', 0.03]]);
      oval(g, 0.34, 0.3, 0.33, 0.2, '#f9ead0', -0.05);
      oval(g, 0.34, 0.3, 0.27, 0.15, '#d13f2a', -0.05);
      oval(g, 0.34, 0.3, 0.15, 0.075, '#f07850', -0.05);
      for (const [x, y, w] of [[-0.45, -0.4, 0.5], [0.3, -0.4, 0.4], [-0.4, 0.27, 0.42]]) line(g, [x - w / 2, y, x, y + 0.035, x + w / 2, y], 0.03, '#ffe8cc');
    },
    function matahari(g) {
      star(g, 0, 0, 1.16, 18, 0.8, '#e2560f');
      star(g, 0, 0, 1.06, 18, 0.85, '#ff8a1c', -Math.PI / 2 + Math.PI / 18);
      disc(g, 0, 0, 0.93, '#ffb326');
      disc(g, 0, 0, 0.85, '#ffcf3d');
      for (let i = 0; i < 9; i++) {
        const at = i * 2.4;
        const reach = 0.24 * Math.sqrt(i);
        g.strokeStyle = i % 2 ? '#ffb326' : '#fff0a0';
        g.lineWidth = 0.07;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(Math.cos(at) * reach, Math.sin(at) * reach, 0.13, at, at + 3.6);
        g.stroke();
      }
    },
  ];

  /* ---------- Buah Kerajaan ---------- */

  const GOLD = { dark: '#6b3d02', deep: '#b8740c', base: '#e9ae2b', light: '#ffdc6b', shine: '#fff6cf' };

  /** Bingkai emas dengan butiran kecil. Batu mulianya digambar di dalam jari-jari 0.8. */
  function bezel(g, beads = 0) {
    disc(g, 0, 0, 1, GOLD.dark);
    disc(g, 0, 0, 0.945, GOLD.base);
    ring(g, 0, 0, 0.9, 0.05, GOLD.light);
    disc(g, 0, 0, 0.815, GOLD.dark);
    for (let i = 0; i < beads; i++) {
      const at = (i / beads) * TAU;
      disc(g, Math.cos(at) * 0.885, Math.sin(at) * 0.885, 0.05, GOLD.dark);
      disc(g, Math.cos(at) * 0.885 - 0.008, Math.sin(at) * 0.885 - 0.008, 0.034, GOLD.shine);
    }
  }

  /** Batu bersegi n: tiap sisi punya terang sendiri, dengan meja datar di tengahnya. tones: gelap ke terang. */
  function facets(g, n, r, table, tones, turn = 0) {
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * TAU;
      const b = turn + ((i + 1) / n) * TAU;
      const mid = (a + b) / 2;
      const light = (1 - Math.cos(mid + Math.PI * 0.75 + Math.PI)) / 2;
      const outer = [Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r];
      const inner = [Math.cos(mid) * table * r, Math.sin(mid) * table * r];
      shape(g, [...outer, Math.cos(b) * table * r, Math.sin(b) * table * r, Math.cos(a) * table * r, Math.sin(a) * table * r], tones[Math.round(light * (tones.length - 1))]);
      shape(g, [...outer, ...inner], tones[Math.min(tones.length - 1, Math.round(light * (tones.length - 1)) + 1)]);
    }
    const points = [];
    for (let i = 0; i < n; i++) points.push(Math.cos(turn + (i / n) * TAU) * r * table, Math.sin(turn + (i / n) * TAU) * r * table);
    shape(g, points, tones[2]);
    shape(g, points.map((value, i) => (i % 2 ? Math.min(value, value * 0.35 + 0.02) : value * 0.9)), tones[3]);
  }

  function goldLeaves(g, y, size) {
    leaf(g, 0, y, size, size * 0.34, -0.5, GOLD.dark);
    leaf(g, 0, y, size, size * 0.34, Math.PI + 0.5, GOLD.dark);
    leaf(g, 0, y - 0.01, size * 0.86, size * 0.22, -0.5, GOLD.light, GOLD.deep);
    leaf(g, 0, y - 0.01, size * 0.86, size * 0.22, Math.PI + 0.5, GOLD.light, GOLD.deep);
    disc(g, 0, y, size * 0.16, GOLD.dark);
    disc(g, 0, y, size * 0.1, GOLD.shine);
  }

  /** Mahkota kecil dengan alas di y dan lebar w. */
  function crown(g, y, w, gem) {
    const h = w * 0.62;
    const points = (inset) => [-w / 2 + inset, y - inset, -w / 2 - w * 0.06 + inset, y - h * 0.86 + inset, -w * 0.24, y - h * 0.42, 0, y - h + inset * 1.6, w * 0.24, y - h * 0.42, w / 2 + w * 0.06 - inset, y - h * 0.86 + inset, w / 2 - inset, y - inset];
    shape(g, points(0), GOLD.dark);
    shape(g, points(w * 0.055), GOLD.light);
    g.fillStyle = GOLD.deep;
    g.fillRect(-w / 2 + w * 0.05, y - h * 0.26, w * 0.9, h * 0.1);
    for (const x of [-w * 0.52, 0, w * 0.52]) disc(g, x, y - (x ? h * 0.9 : h * 1.02), w * 0.075, x ? GOLD.shine : gem);
  }

  const REGALIA = [
    function mutiara(g) {
      disc(g, 0, 0, 1, GOLD.dark);
      disc(g, 0, 0, 0.92, '#e3c9d6');
      inside(g, 0.92, () => {
        disc(g, -0.12, -0.14, 0.86, '#f8ecee');
        disc(g, -0.22, -0.26, 0.58, '#ffffff');
        for (let i = 0; i < 5; i++) shape(g, [-0.56 + i * 0.28, -0.52, -0.42 + i * 0.28, -0.3, -0.28 + i * 0.28, -0.52], GOLD.base);
        g.fillStyle = GOLD.base;
        g.fillRect(-1, -1, 2, 0.5);
      });
      disc(g, 0, -0.82, 0.17, GOLD.dark);
      disc(g, 0, -0.82, 0.1, GOLD.shine);
    },
    function rubi(g) {
      bezel(g);
      facets(g, 8, 0.82, 0.55, ['#7d0719', '#b30d28', '#e0213f', '#ff6d7e', '#ffc2c4'], Math.PI / 8);
      goldLeaves(g, -0.8, 0.52);
    },
    function ambar(g) {
      bezel(g);
      disc(g, 0, 0, 0.8, GOLD.light);
      for (let i = 0; i < 8; i++) {
        g.save();
        g.rotate((i / 8) * TAU);
        shape(g, [0.12, 0, 0.62, -0.235, 0.74, -0.14, 0.77, 0, 0.74, 0.14, 0.62, 0.235], '#c25202');
        shape(g, [0.18, 0, 0.6, -0.185, 0.7, -0.1, 0.72, 0], '#ff9d2e');
        shape(g, [0.18, 0, 0.72, 0, 0.7, 0.1, 0.6, 0.185], '#f07c10');
        shape(g, [0.42, -0.02, 0.6, -0.12, 0.64, -0.03], '#ffd694');
        g.restore();
      }
      disc(g, 0, 0, 0.11, GOLD.dark);
      disc(g, 0, 0, 0.075, GOLD.shine);
    },
    function anggur(g) {
      bezel(g, 18);
      disc(g, 0, 0, 0.8, '#2f0f57');
      const spots = [[-0.42, -0.26], [0, -0.32], [0.42, -0.26], [-0.22, 0.08], [0.22, 0.08], [0, 0.44]];
      for (const [x, y] of spots) {
        g.save();
        g.translate(x, y);
        g.scale(0.27, 0.27);
        facets(g, 6, 1, 0.55, ['#4a1a86', '#6a2bb8', '#8f4be0', '#bd8bff', '#ead9ff'], 0.5);
        g.restore();
      }
      goldLeaves(g, -0.66, 0.46);
    },
    function zamrud(g) {
      bezel(g);
      facets(g, 8, 0.86, 0.78, ['#04402b', '#08693f', '#0f9457', '#3fc986', '#b2f5cf'], Math.PI / 8);
      facets(g, 8, 0.6, 0.62, ['#08693f', '#0f9457', '#27b06d', '#6fe0a6', '#d8ffe8'], Math.PI / 8);
      line(g, [0, -0.72, 0.03, -1.08], 0.13, GOLD.dark);
      line(g, [0, -0.74, 0.03, -1.05], 0.06, GOLD.light);
      leaf(g, 0.04, -0.86, 0.6, 0.2, -0.22, GOLD.dark);
      leaf(g, 0.06, -0.865, 0.5, 0.13, -0.22, GOLD.light, GOLD.deep);
    },
    function delima(g) {
      disc(g, 0, 0, 1, GOLD.dark);
      disc(g, 0, 0, 0.94, GOLD.base);
      inside(g, 0.94, () => {
        disc(g, -0.2, -0.24, 0.84, GOLD.light);
        for (let i = -3; i <= 3; i++) line(g, [i * 0.3, -1, i * 0.38, 1], 0.03, GOLD.deep);
      });
      const cave = (r, color) => {
        g.save();
        g.scale(1, 0.8);
        wavy(g, r, 6, 0.14, color, 0.5);
        g.restore();
      };
      cave(0.78, GOLD.dark);
      cave(0.7, '#4d0418');
      for (let row = -2; row <= 2; row++) {
        for (let col = -2; col <= 2; col++) {
          const x = col * 0.25 + (row % 2) * 0.125;
          const y = row * 0.2;
          if ((x / 0.62) ** 2 + (y / 0.5) ** 2 > 0.9) continue;
          star(g, x, y, 0.125, 6, 0.9, '#c4103a');
          star(g, x - 0.015, y - 0.02, 0.085, 6, 0.9, '#f2385f');
          shape(g, [x - 0.06, y - 0.03, x - 0.01, y - 0.085, x + 0.02, y - 0.03], '#ffc0cc');
        }
      }
      crown(g, -0.76, 0.52, '#f2385f');
    },
    function persik(g) {
      bezel(g, 24);
      disc(g, 0, 0, 0.8, '#a83268');
      g.save();
      heart(g, 0, 0.04, 0.72, '#ff8fb8');
      g.clip();
      shape(g, [-0.8, -0.7, 0, -0.3, -0.3, 0.1], '#ffc4da');
      shape(g, [0.8, -0.7, 0, -0.3, 0.3, 0.1], '#ff79a9');
      shape(g, [-0.3, 0.1, 0, -0.3, 0.3, 0.1, 0, 0.42], '#ffdce9');
      shape(g, [-0.3, 0.1, 0, 0.42, 0, 0.9, -0.9, 0.2], '#ff9fc3');
      shape(g, [0.3, 0.1, 0, 0.42, 0, 0.9, 0.9, 0.2], '#ea5c92');
      shape(g, [-0.62, -0.42, -0.34, -0.6, -0.3, -0.34], '#ffffff');
      g.restore();
      goldLeaves(g, -0.74, 0.44);
    },
    function safir(g) {
      bezel(g, 5);
      disc(g, 0, 0, 0.8, '#0a1f63');
      for (let i = 0; i < 5; i++) {
        const at = -Math.PI / 2 + (i / 5) * TAU;
        const tip = [Math.cos(at) * 0.8, Math.sin(at) * 0.8];
        const left = [Math.cos(at - Math.PI / 5) * 0.4, Math.sin(at - Math.PI / 5) * 0.4];
        const right = [Math.cos(at + Math.PI / 5) * 0.4, Math.sin(at + Math.PI / 5) * 0.4];
        shape(g, [0, 0, ...left, ...tip], i < 1 || i > 3 ? '#79b4ff' : '#2d6df0');
        shape(g, [0, 0, ...right, ...tip], i < 2 ? '#3f82f7' : '#1746b8');
        disc(g, Math.cos(at + Math.PI / 5) * 0.64, Math.sin(at + Math.PI / 5) * 0.64, 0.09, GOLD.dark);
        disc(g, Math.cos(at + Math.PI / 5) * 0.64, Math.sin(at + Math.PI / 5) * 0.64, 0.06, GOLD.light);
      }
      star(g, 0, 0, 0.26, 5, 0.62, '#b9dbff');
      star(g, -0.02, -0.03, 0.15, 5, 0.62, '#ffffff');
    },
    function nanas(g) {
      disc(g, 0, 0, 1, GOLD.dark);
      disc(g, 0, 0, 0.94, '#f0a818');
      inside(g, 0.94, () => {
        for (let row = -5; row <= 5; row++) {
          for (let col = -4; col <= 4; col++) {
            const x = col * 0.32 + (row % 2) * 0.16;
            const y = row * 0.19 + 0.1;
            shape(g, [x - 0.14, y, x, y - 0.17, x + 0.14, y, x, y + 0.17], '#a35d02');
            shape(g, [x - 0.11, y, x, y - 0.14, x + 0.11, y], '#ffe27a');
            shape(g, [x - 0.11, y, x + 0.11, y, x, y + 0.14], '#ffc22e');
            disc(g, x, y, 0.035, '#fffbe0');
          }
        }
      });
      for (const [x, angle, size] of [[0, -Math.PI / 2, 0.62], [-0.1, -2.2, 0.6], [0.1, -0.94, 0.6], [-0.16, -2.75, 0.52], [0.16, -0.39, 0.52]]) {
        leaf(g, x, -0.5, size, 0.17, angle, '#0b4f35');
        leaf(g, x, -0.5, size * 0.86, 0.1, angle, '#35b877', '#b2f5cf');
      }
      plate(g, -0.32, -0.56, 0.64, 0.15, 0.06, GOLD.dark);
      plate(g, -0.28, -0.53, 0.56, 0.08, 0.03, GOLD.shine);
    },
    function giok(g) {
      disc(g, 0, 0, 1, GOLD.dark);
      disc(g, 0, 0, 0.95, '#5cc79a');
      inside(g, 0.95, () => {
        for (const [bow, width, color] of [[-0.8, 0.2, '#1b7d5a'], [-0.4, 0.2, '#1b7d5a'], [0, 0.2, '#1b7d5a'], [0.4, 0.2, '#1b7d5a'], [0.8, 0.2, '#1b7d5a']]) {
          g.strokeStyle = GOLD.light;
          g.lineWidth = width + 0.07;
          g.beginPath();
          g.ellipse(0, 0, Math.abs(bow) || 0.001, 1, 0, bow < 0 ? Math.PI / 2 : -Math.PI / 2, bow < 0 ? (Math.PI * 3) / 2 : Math.PI / 2);
          g.stroke();
          g.strokeStyle = color;
          g.lineWidth = width;
          g.stroke();
        }
        g.fillStyle = GOLD.dark;
        g.fillRect(-1, -0.17, 2, 0.36);
        g.fillStyle = GOLD.base;
        g.fillRect(-1, -0.13, 2, 0.28);
        g.fillStyle = GOLD.light;
        g.fillRect(-1, -0.13, 2, 0.05);
      });
      [-0.66, -0.33, 0, 0.33, 0.66].forEach((x, i) => {
        g.save();
        g.translate(x, 0.01);
        g.scale(0.12, 0.12);
        facets(g, 4 + (i % 2) * 2, 1, 0.5, i % 2 ? ['#7d0719', '#b30d28', '#e0213f', '#ff6d7e', '#ffc2c4'] : ['#8a94b8', '#b9c3e0', '#dfe7fb', '#ffffff', '#ffffff'], 0);
        g.restore();
      });
      crown(g, -0.72, 0.6, '#e0213f');
    },
    function durianEmas(g) {
      star(g, 0, 0, 1.1, 24, 0.86, GOLD.dark);
      star(g, 0, 0, 1.02, 24, 0.87, GOLD.base);
      for (let ringAt = 0; ringAt < 3; ringAt++) {
        const reach = 0.84 - ringAt * 0.17;
        const count = [22, 18, 14][ringAt];
        for (let i = 0; i < count; i++) {
          g.save();
          g.rotate(((i + (ringAt % 2) / 2) / count) * TAU);
          shape(g, [reach - 0.13, -0.12, reach + 0.14, 0, reach - 0.13, 0.12], GOLD.dark);
          shape(g, [reach - 0.12, -0.09, reach + 0.11, 0, reach - 0.12, 0], GOLD.shine);
          shape(g, [reach - 0.12, 0, reach + 0.11, 0, reach - 0.12, 0.09], GOLD.deep);
          g.restore();
        }
      }
      disc(g, 0, 0, 0.47, GOLD.dark);
      ring(g, 0, 0, 0.42, 0.06, GOLD.light);
      facets(g, 10, 0.37, 0.55, ['#7d0719', '#b30d28', '#e0213f', '#ff6d7e', '#ffd3d3'], 0.3);
      for (let i = 0; i < 8; i++) {
        const at = (i / 8) * TAU;
        disc(g, Math.cos(at) * 0.42, Math.sin(at) * 0.42, 0.045, '#ffffff');
      }
      crown(g, -0.6, 0.72, '#3fc986');
    },
  ];

  /* ---------- Kilap: selalu tegak, jadi cahayanya tidak ikut menggelinding ---------- */

  /** Bayangan sabit di kanan bawah lingkaran. */
  function shade(g, color, shift = 0.16) {
    g.save();
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, 0.93, 0, TAU);
    g.arc(-shift, -shift * 1.15, 0.93, 0, TAU);
    g.clip('evenodd');
    disc(g, 0, 0, 0.93);
    g.restore();
  }

  function gloss(g, r, width, color) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, 0, r, Math.PI * 1.08, Math.PI * 1.36);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, r, Math.PI * 1.46, Math.PI * 1.47);
    g.stroke();
  }

  const SHINES = {
    pasar(g, level) {
      if (level === 2 || level === 10) return;
      shade(g, 'rgba(40,10,30,0.15)');
      if (level !== 8 && level !== 7) gloss(g, 0.7, 0.11, 'rgba(255,255,255,0.6)');
    },
    jeli(g, level) {
      if (level === 2 || level === 3 || level === 4) {
        oval(g, -0.38, -0.42, 0.17, 0.1, 'rgba(255,255,255,0.8)', -0.7);
        return;
      }
      shade(g, 'rgba(255,255,255,0.3)', -0.1);
      oval(g, -0.44, -0.52, 0.25, 0.13, 'rgba(255,255,255,0.88)', -0.75);
      disc(g, -0.7, -0.18, 0.07, 'rgba(255,255,255,0.88)');
    },
    planet(g, level) {
      if (level === 0) return;
      if (level === 10) {
        gloss(g, 0.72, 0.08, '#fff6c9');
        return;
      }
      shade(g, 'rgba(8,6,40,0.34)', 0.24);
      gloss(g, 0.8, 0.05, 'rgba(255,255,255,0.55)');
    },
    mahkota(g, level) {
      if (level === 10) return;
      shade(g, 'rgba(50,10,0,0.24)', 0.1);
      gloss(g, 0.9, 0.05, '#ffffff');
    },
  };

  /* ---------- Hiasan bergerak di atas buah ---------- */

  /** Cincin planet: separuh depan menutupi planetnya, belakangnya hanya terlihat di kedua ujung. */
  function planetRing(ctx, r, time, { reach, flat, tilt, colors, width }) {
    ctx.rotate(tilt);
    const hidden = Math.acos(0.96 / reach);
    colors.forEach((color, i) => {
      const outer = r * (reach - i * width);
      const inner = outer - r * width * 1.05;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, outer, outer * flat, 0, -hidden, Math.PI + hidden);
      ctx.ellipse(0, 0, inner, inner * flat, 0, Math.PI + hidden, -hidden, true);
      ctx.fill();
    });
    // Bongkah es yang mengorbit di dalam cincin
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 9; i++) {
      const at = (i / 9) * TAU + time * 0.9;
      if (Math.sin(at) < -Math.sin(hidden)) continue;
      const rx = r * (reach - width * (colors.length / 2 - 0.6 + (i % 3) * 0.6));
      ctx.beginPath();
      ctx.arc(Math.cos(at) * rx, Math.sin(at) * rx * flat, r * (0.025 + (i % 2) * 0.014), 0, TAU);
      ctx.fill();
    }
  }

  const SATURN = { reach: 1.2, flat: 0.36, tilt: -0.3, width: 0.07, colors: ['#7a4a10', '#fff0c8', '#d9a458', '#fff0c8', '#7a4a10'] };
  const URANUS = { reach: 1.13, flat: 0.34, tilt: 1.15, width: 0.06, colors: ['#1f7b86', '#e6fdff', '#1f7b86'] };

  /** Kilau bintang empat sudut, size 0 sampai 1. */
  function glint(ctx, x, y, r, color) {
    if (r <= 0.3) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const reach = i % 2 ? r * 0.22 : r;
      ctx.lineTo(x + Math.sin((i * Math.PI) / 4) * reach, y - Math.cos((i * Math.PI) / 4) * reach);
    }
    ctx.fill();
  }

  const OVERS = {
    planet(ctx, level, x, y, r, time) {
      if (level !== 6 && level !== 8) return;
      ctx.save();
      ctx.translate(x, y);
      planetRing(ctx, r, time, level === 8 ? SATURN : URANUS);
      ctx.restore();
    },
    mahkota(ctx, level, x, y, r, time) {
      const beat = (time * 0.45 + level * 0.37) % 1;
      if (level < 1 || beat > 0.22) return;
      const at = -2.3 + level * 0.9;
      glint(ctx, x + Math.cos(at) * r * 0.6, y + Math.sin(at) * r * 0.6, Math.sin((beat / 0.22) * Math.PI) * Math.min(15, r * 0.4), '#ffffff');
    },
  };

  /* ---------- Pembawa buah: menggantung buah di titik (0, 0), badannya di atas titik itu ---------- */

  function wings(ctx, time, color, tip, size) {
    const lift = Math.sin(time * 15) * 0.6;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 7, -23);
      ctx.rotate(side * (-0.35 + lift));
      ctx.scale(side, 1);
      oval(ctx, size * 0.5, 0, size * 0.62, size * 0.25, tip);
      oval(ctx, size * 0.4, -1.5, size * 0.48, size * 0.19, color);
      ctx.restore();
    }
  }

  function bird(ctx, time, turn, palette) {
    const { body, dark, belly, wing, tail } = palette;
    line(ctx, [-3.5, -8, -2.5, 1], 2.4, dark);
    line(ctx, [3.5, -8, 2.5, 1], 2.4, dark);
    ctx.save();
    ctx.scale(turn, 1);
    for (let i = 0; i < tail.length; i++) leaf(ctx, -9, -16, 17 + (tail.length > 1 ? 13 : 0), 6, Math.PI - 0.35 + i * 0.34 + Math.sin(time * 5 + i) * 0.08, tail[i]);
    ctx.restore();
    wings(ctx, time, wing, dark, 26);
    ctx.save();
    ctx.scale(turn, 1);
    oval(ctx, 0, -17, 13.5, 12.5, dark);
    oval(ctx, 0, -17, 12, 11, body);
    oval(ctx, 3, -12.5, 8, 6.5, belly);
    disc(ctx, 6, -28, 9.6, dark);
    disc(ctx, 6, -28, 8.2, body);
    shape(ctx, [12.5, -31, 23, -26.5, 12.5, -24], '#5a3108');
    shape(ctx, [13, -29.5, 20.5, -26.7, 13, -25.5], '#ffc531');
    disc(ctx, 8.4, -30, 3, '#ffffff');
    disc(ctx, 9.2, -30, 1.8, '#1d1420');
    oval(ctx, 4.5, -25, 2.4, 1.6, palette.cheek);
    if (palette.crown) {
      ctx.translate(4.5, -35);
      ctx.rotate(-0.12);
      crown(ctx, 0, 14, '#e0213f');
    }
    ctx.restore();
  }

  const HOLDERS = {
    pasar(ctx, time, turn) {
      bird(ctx, time, turn, { body: '#2f86d0', dark: '#123b66', belly: '#ff9a3d', wing: '#56b0ee', cheek: '#ff8fb8', tail: ['#1b5c9a'] });
    },
    jeli(ctx, time) {
      const pulse = Math.sin(time * 5);
      for (const x of [-9, -3, 3, 9]) {
        ctx.strokeStyle = x % 2 ? '#9b5de8' : '#c49bff';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, -16);
        ctx.quadraticCurveTo(x + Math.sin(time * 6 + x) * 5, -8, x * 0.5, 1);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(0, -16);
      ctx.scale(1 + pulse * 0.06, 1 - pulse * 0.07);
      const dome = (r, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, r, Math.PI, 0);
        for (let i = 0; i < 4; i++) ctx.arc(r - (r / 4) * (i * 2 + 1), 0, r / 4, 0, Math.PI);
        ctx.fill();
      };
      dome(20, '#5d25a8');
      ctx.translate(0, -0.6);
      dome(17.6, '#a873f0');
      oval(ctx, -8, -10.5, 4.4, 2.5, '#efe2ff', -0.7);
      face(ctx, -5.5, 8, '#34106b', '#ff9ccb');
      ctx.restore();
    },
    planet(ctx, time) {
      ctx.globalAlpha = 0.3 + Math.sin(time * 9) * 0.06;
      shape(ctx, [-7, -12, 7, -12, 19, 6, -19, 6], '#7dfbe2');
      ctx.globalAlpha = 1;
      const y = -20 + Math.sin(time * 3) * 1.4;
      disc(ctx, 0, y - 5, 12, '#0c1236');
      disc(ctx, 0, y - 5, 10.4, '#a7f0ff');
      oval(ctx, 0, y - 5, 5.6, 6.6, '#59cf5f');
      for (const side of [-1, 1]) oval(ctx, side * 2.3, y - 6.4, 1.5, 2.4, '#10261a', side * 0.3);
      oval(ctx, 0, y + 3, 27, 8.6, '#0c1236');
      oval(ctx, 0, y + 2.2, 25, 6.8, '#c9d2f2');
      oval(ctx, 0, y + 0.6, 21, 4.2, '#eef2ff');
      for (let i = 0; i < 5; i++) disc(ctx, -18 + i * 9, y + 4.6 + (i % 4 ? 1 : 0), 2, (Math.floor(time * 6) + i) % 5 < 2 ? '#ffd54a' : '#ff5d7a');
    },
    mahkota(ctx, time, turn) {
      bird(ctx, time, turn, { body: '#f4bb35', dark: '#6b3d02', belly: '#fff0b8', wing: '#ffdc6b', cheek: '#ff7f6b', tail: ['#0f9457', '#e0213f', '#2d6df0'], crown: true });
    },
  };

  /* ---------- Latar dan peti ---------- */

  const ORDER_GAP = 34.4;

  /** Urutan buah dari terkecil sampai terbesar di papan bawah. */
  function paintOrder(g, skin, w, y) {
    for (let level = 0; level < COUNT; level++) {
      g.save();
      g.translate(w / 2 + (level - (COUNT - 1) / 2) * ORDER_GAP, y);
      g.scale(11.5 + level * 0.18, 11.5 + level * 0.18);
      paintFruit(g, skin, level);
      g.restore();
    }
  }

  function paintFruit(g, skin, level) {
    g.save();
    skin.paint[level](g);
    g.restore();
    g.save();
    skin.shine(g, level);
    g.restore();
  }

  function stars(g, w, h, count, seed, color) {
    for (let i = 0; i < count; i++) {
      const size = 0.7 + chance(seed, i * 3 + 2) * 1.5;
      disc(g, chance(seed, i * 3) * w, chance(seed, i * 3 + 1) * h, size, color);
    }
  }

  const post = (box) => box.left - 26;

  const SCENES = {
    pasar(g, w, h, box) {
      const top = box.line - 44;
      g.fillStyle = '#f9bdd6';
      g.fillRect(0, 0, w, h);
      for (let row = 0; row < h / 34; row++) for (let col = 0; col < w / 34 + 1; col++) star(g, col * 34 + (row % 2) * 17, row * 34 + 10, 5, 4, 0.4, '#f5aac9');
      // Tumpukan bakul di belakang peti
      for (const [x, size, color] of [[70, 44, '#ec93b8'], [150, 34, '#f09fc1'], [232, 50, '#ec93b8'], [322, 38, '#f09fc1'], [404, 48, '#ec93b8']]) {
        for (let i = 0; i < 5; i++) disc(g, x + (i - 2) * size * 0.36, top - 8 - size * (0.62 - Math.abs(i - 2) * 0.14), size * 0.25, color);
        shape(g, [x - size, top - 24, x + size, top - 24, x + size * 0.78, top + 20, x - size * 0.78, top + 20], color);
      }
      // Tenda bergaris
      for (let i = 0; i * 40 < w; i++) {
        g.fillStyle = '#9c1f58';
        g.beginPath();
        g.arc(i * 40 + 20, 24, 21.5, 0, Math.PI);
        g.fill();
      }
      for (let i = 0; i * 40 < w; i++) {
        g.fillStyle = i % 2 ? '#fff6fa' : '#e85d9e';
        g.fillRect(i * 40, 0, 40, 23);
        g.beginPath();
        g.arc(i * 40 + 20, 22, 20, 0, Math.PI);
        g.fill();
      }
      // Bilah kayu di dalam peti
      const span = box.floor - top;
      const slats = 6;
      for (let i = 0; i < slats; i++) {
        const y = top + (span / slats) * i;
        g.fillStyle = '#d8b07a';
        g.fillRect(box.left, y, box.right - box.left, span / slats);
        g.fillStyle = i % 2 ? '#f8e4c3' : '#f4dbb3';
        g.fillRect(box.left, y + 3, box.right - box.left, span / slats - 3);
        for (let k = 0; k < 3; k++) line(g, [box.left + 30 + k * 130 + (i % 2) * 44, y + 24 + k * 14, box.left + 92 + k * 130 + (i % 2) * 44, y + 24 + k * 14], 2, '#e9cb9b');
      }
      const wood = (x, y, width, height) => framed(g, x, y, width, height, 7, '#5c3012', '#bf7a40');
      wood(post(box), box.floor, w - post(box) * 2, h - box.floor + 8);
      for (const x of [post(box), box.right]) {
        wood(x, top - 14, 26, h - top + 24);
        g.fillStyle = '#d99a5c';
        g.fillRect(x + 6, top - 7, 4, h);
        for (const y of [top + 8, box.floor - 16, box.floor + 22]) {
          disc(g, x + 15, y, 4, '#5c3012');
          disc(g, x + 14.4, y - 0.8, 2.4, '#e8d7c4');
        }
      }
      tray(g, box, h, '#7a4520', '#fbead0');
    },

    jeli(g, w, h, box) {
      const top = box.line - 44;
      for (let i = 0; i * 30 < w; i++) {
        g.fillStyle = i % 2 ? '#ffd3e6' : '#ffe6f1';
        g.fillRect(i * 30, 0, 30, h);
      }
      // Rak dengan tirai krim
      for (let i = 0; i * 32 < w + 32; i++) {
        g.fillStyle = '#e58ab4';
        g.beginPath();
        g.arc(i * 32, 16, 18, 0, Math.PI);
        g.fill();
      }
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, 14);
      for (let i = 0; i * 32 < w + 32; i++) {
        g.beginPath();
        g.arc(i * 32, 13, 16, 0, Math.PI);
        g.fill();
      }
      const candy = ['#ff6fae', '#ffd21f', '#3aa8f5', '#7ed43a', '#9b5de8', '#ff9126'];
      for (let i = 0; i < 34; i++) {
        g.save();
        g.translate(chance(8, i) * w, chance(9, i) * 13);
        g.rotate(chance(10, i) * 6);
        framed(g, -4, -1.4, 8, 2.8, 1.4, PLAIN, candy[i % 6]);
        g.restore();
      }
      // Toples kaca
      plate(g, box.left - 8, top - 8, box.right - box.left + 16, box.floor - top + 20, 16, '#eefaff');
      for (let i = 0; i < 16; i++) ring(g, box.left + 20 + chance(5, i) * 360, top + 30 + chance(6, i) * 430, 4 + chance(7, i) * 9, 2.5, '#d6f0fb');
      for (const x of [post(box), box.right]) {
        framed(g, x, top - 4, 26, h - top + 24, 10, '#3f93bb', '#9fdcf4');
        plate(g, x + 6, top + 14, 5, 150, 2.5, '#ffffff');
        plate(g, x + 6, top + 176, 5, 34, 2.5, '#ffffff');
      }
      for (const x of [post(box) - 5, box.right - 5]) framed(g, x, top - 16, 36, 20, 9, '#3f93bb', '#d8f4ff');
      framed(g, post(box), box.floor, w - post(box) * 2, h - box.floor + 12, 10, '#3f93bb', '#9fdcf4');
      tray(g, box, h, '#3f93bb', '#ffffff');
    },

    planet(g, w, h, box) {
      const top = box.line - 44;
      g.fillStyle = '#0c1033';
      g.fillRect(0, 0, w, h);
      for (const [x, y, rx, ry, color] of [[90, 60, 150, 46, '#1b1c54'], [380, 100, 170, 50, '#231c5c'], [250, 20, 140, 26, '#2f2370']]) oval(g, x, y, rx, ry, color, -0.12);
      stars(g, w, top + 20, 70, 2, '#cfd8ff');
      for (const [x, y, r] of [[48, 40, 6], [212, 24, 5], [300, 112, 6]]) glint(g, x, y, r, '#fff3b8');
      disc(g, 118, 104, 15, '#4a2f8f');
      oval(g, 118, 104, 26, 5, '#b48cff', -0.3);
      disc(g, 118, 101, 13.5, '#7b55cc');
      g.fillStyle = '#161c4c';
      g.fillRect(box.left, top, box.right - box.left, box.floor - top);
      for (let i = 0; i < 46; i++) disc(g, box.left + 8 + chance(12, i) * 384, top + 10 + chance(13, i) * 470, 0.8 + chance(14, i) * 1.3, '#56639f');
      // Rasi bintang
      for (const points of [[80, 250, 130, 220, 176, 262, 230, 240, 250, 300], [300, 420, 348, 380, 400, 410, 382, 470, 320, 480, 300, 420], [90, 470, 140, 520, 120, 580, 190, 560]]) {
        line(g, points, 1.6, '#2c3777');
        for (let i = 0; i < points.length; i += 2) disc(g, points[i], points[i + 1], 3, '#5f6fbf');
      }
      for (const x of [post(box), box.right]) {
        framed(g, x, top - 14, 26, h - top + 24, 6, '#050820', '#8b98c9');
        g.fillStyle = '#b9c4ea';
        g.fillRect(x + 5, top - 8, 5, h);
        for (let i = 0; i < 9; i++) {
          g.fillStyle = '#5a679d';
          g.fillRect(x + 3, top + 30 + i * 58, 20, 3);
          disc(g, x + 16, top + 16 + i * 58, 4.2, '#1a2150');
          disc(g, x + 16, top + 16 + i * 58, 2.8, ['#4ff0d8', '#ffd54a', '#ff6b8a'][i % 3]);
        }
      }
      framed(g, post(box), box.floor, w - post(box) * 2, h - box.floor + 10, 6, '#050820', '#8b98c9');
      tray(g, box, h, '#1a2150', '#232c6b');
    },

    mahkota(g, w, h, box) {
      const top = box.line - 44;
      g.fillStyle = '#5e0f33';
      g.fillRect(0, 0, w, h);
      damask(g, 0, 0, w, h, '#70173f', 40);
      // Tirai beludru
      for (let i = 0; i < 4; i++) {
        oval(g, 60 + i * 120, 2, 70, 46, '#3b061d');
        oval(g, 60 + i * 120, 0, 66, 43, GOLD.base);
        oval(g, 60 + i * 120, -2, 64, 38, '#a31f4e');
        oval(g, 60 + i * 120, -6, 50, 28, '#bd2a5e');
        oval(g, 60 + i * 120, -10, 34, 18, '#a31f4e');
      }
      for (let i = 0; i < 5; i++) {
        line(g, [i * 120, 0, i * 120, 34], 9, GOLD.dark);
        line(g, [i * 120, 0, i * 120, 34], 5, GOLD.light);
        disc(g, i * 120, 40, 8, GOLD.dark);
        disc(g, i * 120, 40, 5.6, GOLD.light);
      }
      g.fillStyle = '#2a1442';
      g.fillRect(box.left, top, box.right - box.left, box.floor - top);
      damask(g, box.left, top, box.right - box.left, box.floor - top, '#371c54', 50);
      for (const x of [post(box), box.right]) {
        framed(g, x, top - 6, 26, h - top + 24, 3, GOLD.dark, GOLD.base);
        for (const [dx, width, color] of [[5, 3, GOLD.shine], [11, 3, GOLD.deep], [18, 3, GOLD.deep]]) {
          g.fillStyle = color;
          g.fillRect(x + dx, top + 8, width, h);
        }
        framed(g, x - 5, top - 18, 36, 15, 4, GOLD.dark, GOLD.light);
        framed(g, x - 3, top - 4, 32, 9, 3, GOLD.dark, GOLD.base);
        for (let i = 0; i < 3; i++) {
          const y = top + 90 + i * 160;
          framed(g, x - 1, y, 28, 34, 5, GOLD.dark, GOLD.light);
          shape(g, [x + 13, y + 5, x + 21, y + 17, x + 13, y + 29, x + 5, y + 17], ['#e0213f', '#27b06d', '#2d6df0'][i]);
          shape(g, [x + 13, y + 5, x + 13, y + 17, x + 5, y + 17], '#ffffff');
        }
      }
      framed(g, post(box) - 5, box.floor, w - post(box) * 2 + 10, h - box.floor + 10, 5, GOLD.dark, GOLD.base);
      tray(g, box, h, GOLD.dark, '#3b1c5c');
    },
  };

  /** Kotak dengan tepi gelap. */
  function framed(g, x, y, w, h, r, edge, fill) {
    plate(g, x, y, w, h, r, edge);
    const inset = edge === PLAIN ? 0 : 2.5;
    plate(g, x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(1, r - inset), fill);
  }

  function tray(g, box, h, edge, fill) {
    framed(g, box.left + 6, box.floor + 6, box.right - box.left - 12, h - box.floor - 11, 14, edge, fill);
  }

  function damask(g, x, y, w, h, color, step) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    for (let row = 0; row * step * 0.5 <= h + step; row++) {
      for (let col = 0; col * step <= w + step; col++) {
        const cx = x + col * step + (row % 2) * step * 0.5;
        const cy = y + row * step * 0.5;
        const s = step * 0.2;
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) oval(g, cx + dx * s * 0.62, cy + dy * s * 0.62, s * (dx ? 0.62 : 0.36), s * (dx ? 0.36 : 0.62), color);
        disc(g, cx + step * 0.5, cy, 1.8, color);
      }
    }
    g.restore();
  }

  /* ---------- Efek gabungan: t berjalan 0 sampai 1 ---------- */

  /** Lintasan butiran yang terlempar lalu jatuh. Hasilnya ditulis ke at supaya tidak membuat objek baru. */
  const at = { x: 0, y: 0, angle: 0, size: 0 };
  function fling(seed, i, count, t, reach, fall) {
    const angle = ((i + chance(seed, i)) / count) * TAU;
    const far = reach * (0.55 + chance(seed, i + 40) * 0.6) * easeOut(t);
    at.angle = angle + chance(seed, i + 60) * 6 + t * 7 * (chance(seed, i + 80) - 0.5);
    at.x = Math.cos(angle) * far;
    at.y = Math.sin(angle) * far + fall * t * t;
    at.size = Math.min(1, (1 - t) * 2.4) * (0.7 + chance(seed, i + 20) * 0.6);
    return at;
  }

  function popRing(ctx, r, t, width, color) {
    const size = 1 - t * 1.6;
    if (size > 0) ring(ctx, 0, 0, r * (0.85 + easeOut(t) * 0.75), width * size, color);
  }

  const JUICE = ['#7a4bc0', '#f2cf72', '#ff4b45', '#c77a3a', '#a33a7c', '#ffa12b', '#ffc83d', '#ff4f9c', '#ff8a3c', '#ff4f55', '#ffe067'];

  const BURSTS = {
    pasar(ctx, r, level, t, seed) {
      const color = JUICE[level];
      popRing(ctx, r, t, r * 0.22, '#ffffff');
      popRing(ctx, r * 0.86, t, r * 0.2, color);
      for (let i = 0; i < 14; i++) {
        const drop = fling(seed, i, 14, t, r * 1.5 + 26, 70);
        if (i % 4 === 3) leaf(ctx, drop.x, drop.y, (9 + r * 0.12) * drop.size, (4 + r * 0.05) * drop.size, drop.angle, '#4f9a3c');
        else disc(ctx, drop.x, drop.y, (2.6 + r * 0.055) * drop.size, i % 3 ? color : '#ffffff');
      }
    },
    jeli(ctx, r, level, t, seed) {
      const [base, edge, light] = JELLY[level];
      // Gelang kenyal yang bergoyang sambil melebar
      const size = 1 - t * 1.35;
      if (size > 0) {
        ctx.strokeStyle = base;
        ctx.lineWidth = r * 0.3 * size;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const angle = (i / 40) * TAU;
          const reach = r * (0.9 + easeOut(t) * 0.8) * (1 + Math.sin(angle * 6 + seed) * 0.09 * Math.cos(t * 16));
          ctx.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 18; i++) {
        const drop = fling(seed, i, 18, t, r * 1.7 + 30, 110);
        const blob = (3.4 + r * 0.075) * drop.size;
        const stretch = 1 + (1 - t) * 0.7;
        const way = Math.atan2(drop.y, drop.x);
        oval(ctx, drop.x, drop.y, blob * stretch, blob / stretch, i % 3 ? edge : light, way);
        if (i % 3) oval(ctx, drop.x, drop.y, blob * stretch * 0.76, (blob / stretch) * 0.76, base, way);
        disc(ctx, drop.x - blob * 0.25, drop.y - blob * 0.3, blob * 0.24, '#ffffff');
      }
    },
    planet(ctx, r, level, t, seed) {
      ctx.save();
      ctx.rotate(-0.35);
      const size = 1 - t * 1.25;
      if (size > 0) {
        // Gelombang kejut miring seperti supernova
        ctx.lineWidth = r * 0.2 * size;
        ctx.strokeStyle = '#7dfbe2';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * (0.9 + easeOut(t) * 1.5), r * (0.24 + easeOut(t) * 0.4), 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
      popRing(ctx, r, t, r * 0.2, '#fff3b8');
      if (t < 0.2) star(ctx, 0, 0, r * (0.7 + t * 2.4), 12, 0.5, '#ffffff', seed);
      if (t < 0.26) star(ctx, 0, 0, r * (0.5 + t * 1.9), 12, 0.5, '#ffd54a', seed + 0.2);
      for (let i = 0; i < 16; i++) {
        const bit = fling(seed, i, 16, t, r * 2 + 40, 0);
        const reach = (4 + r * 0.08) * bit.size;
        if (i % 2) star(ctx, bit.x, bit.y, reach * 1.5, 5, 0.45, i % 4 === 1 ? '#ffd54a' : '#ffffff', bit.angle);
        else {
          line(ctx, [bit.x * 0.78, bit.y * 0.78, bit.x, bit.y], reach * 0.5, i % 4 ? '#ff7db0' : '#7dfbe2');
          disc(ctx, bit.x, bit.y, reach * 0.55, '#ffffff');
        }
      }
    },
    mahkota(ctx, r, level, t, seed) {
      // Sinar emas berputar
      if (t < 0.6) {
        const open = easeOut(t / 0.6);
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * TAU + t * 1.4;
          const far = r * (0.9 + open * 1.25);
          const near = r * (0.7 + open * 1.1);
          const width = 0.1 * (1 - open);
          shape(ctx, [Math.cos(angle - width) * near, Math.sin(angle - width) * near, Math.cos(angle) * far, Math.sin(angle) * far, Math.cos(angle + width) * near, Math.sin(angle + width) * near], i % 2 ? GOLD.light : GOLD.shine);
        }
      }
      popRing(ctx, r, t, r * 0.26, GOLD.base);
      popRing(ctx, r * 0.9, t, r * 0.12, GOLD.shine);
      // Hujan permata: naik lebih dulu, lalu turun
      for (let i = 0; i < 22; i++) {
        const side = chance(seed, i) * 2 - 1;
        const up = (60 + r * 1.3) * (0.5 + chance(seed, i + 30) * 0.8);
        const x = side * (r * 1.3 + 34) * easeOut(t);
        const y = -up * 2.6 * t + (up * 2.6 + 70) * t * t;
        const size = (4.2 + r * 0.07) * (0.7 + chance(seed, i + 9) * 0.6) * Math.min(1, (1 - t) * 3);
        gem(ctx, x, y, size, i % 5, t * 9 + i);
      }
    },
  };

  const GEMS = [['#ff8a96', '#e0213f', '#8a0a20'], ['#a9f5c9', '#27b06d', '#08593a'], ['#b9dbff', '#3f82f7', '#0f3690'], ['#ffffff', '#dfe7fb', '#8a94b8'], [GOLD.shine, GOLD.light, GOLD.deep]];

  /** Permata kecil yang berputar pada sumbunya. */
  function gem(ctx, x, y, size, kind, turn) {
    const [light, base, dark] = GEMS[kind];
    const w = size * (0.35 + Math.abs(Math.cos(turn)) * 0.65);
    if (kind === 4) {
      oval(ctx, x, y, w, size, dark);
      oval(ctx, x, y, w * 0.72, size * 0.72, base);
      return;
    }
    shape(ctx, [x - w, y - size * 0.3, x - w * 0.55, y - size, x + w * 0.55, y - size, x + w, y - size * 0.3, x, y + size * 1.1], base);
    shape(ctx, [x + w, y - size * 0.3, x, y + size * 1.1, x + w * 0.2, y - size * 0.3], dark);
    shape(ctx, [x - w, y - size * 0.3, x - w * 0.55, y - size, x, y - size, x - w * 0.3, y - size * 0.3], light);
  }

  /* ---------- Gambar siap pakai ---------- */

  const sprites = new Map(); // satu gambar per skin, tingkat, dan ukuran
  const SPRITE_LIMIT = 240;

  function offscreen(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(width));
    canvas.height = Math.max(1, Math.ceil(height));
    return canvas;
  }

  /** { body, shine } untuk buah berjari-jari pixels piksel layar. */
  function sprite(id, level, pixels) {
    const size = Math.max(4, Math.round(pixels));
    const key = id + level + ':' + size;
    let made = sprites.get(key);
    if (made) return made;
    if (sprites.size >= SPRITE_LIMIT) sprites.clear();
    made = { body: null, shine: null };
    for (const part of ['body', 'shine']) {
      const canvas = offscreen(size * 2 * MARGIN, size * 2 * MARGIN);
      const g = canvas.getContext('2d');
      g.translate(canvas.width / 2, canvas.height / 2);
      g.scale(size, size);
      if (part === 'body') LOOKS[id].paint[level](g);
      else LOOKS[id].shine(g, level);
      made[part] = canvas;
    }
    sprites.set(key, made);
    return made;
  }

  /** Gambar satu buah dari sprite. wide dan tall: perubahan bentuk sesaat, 1 = normal. */
  function drawFruit(ctx, image, x, y, r, angle, wide = 1, tall = 1) {
    const size = r * MARGIN;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(wide, tall);
    ctx.rotate(angle);
    ctx.drawImage(image.body, -size, -size, size * 2, size * 2);
    ctx.rotate(-angle);
    ctx.drawImage(image.shine, -size, -size, size * 2, size * 2);
    ctx.restore();
  }

  const none = () => {};

  /** Bentuk akhir satu skin. bounce: seberapa kenyal buahnya saat terbentur. */
  function makeSkin(id, paint, names, look) {
    return {
      ...look,
      names,
      paint,
      shine: SHINES[id],
      backdrop(g, w, h, box) {
        SCENES[id](g, w, h, box);
        paintOrder(g, LOOKS[id], w, (box.floor + h) / 2 + 0.5);
      },
      sprite: (level, pixels) => sprite(id, level, pixels),
      drawFruit,
      over: OVERS[id] || none,
      holder: HOLDERS[id],
      burst: BURSTS[id],
    };
  }

  // ink dan paper: tulisan. line: garis batas. sign: papan "Berikutnya". inner: warna dalam peti, untuk toko.
  const LOOKS = {
    pasar: makeSkin('pasar', FRUITS, ['Jamblang', 'Duku', 'Rambutan', 'Salak', 'Manggis', 'Jeruk', 'Mangga', 'Buah naga', 'Pepaya', 'Semangka', 'Durian'], {
      ink: '#2e0318', paper: '#fffafc', line: '#9c1f58', guide: '#9c1f58', sign: ['#5c3012', '#fff3dc', '#5c3012'], bounce: 0.06,
    }),
    jeli: makeSkin('jeli', JELLIES, ['Butir lemon', 'Cincin ceri', 'Bintang jeruk', 'Hati stroberi', 'Bunga anggur', 'Beruang cola', 'Puding apel', 'Kucing beri', 'Puding susu', 'Lapis lagun', 'Jeli pelangi'], {
      ink: '#4a0d2c', paper: '#ffffff', line: '#c42c70', guide: '#c42c70', sign: ['#3f93bb', '#ffffff', '#1d5f82'], bounce: 0.24,
    }),
    planet: makeSkin('planet', PLANETS, ['Meteor', 'Merkurius', 'Bulan', 'Mars', 'Venus', 'Bumi', 'Uranus', 'Neptunus', 'Saturnus', 'Jupiter', 'Matahari'], {
      ink: '#050820', paper: '#ffffff', line: '#4ff0d8', guide: '#4ff0d8', sign: ['#050820', '#2a3478', '#ffffff'], bounce: 0.04,
    }),
    mahkota: makeSkin('mahkota', REGALIA, ['Mutiara', 'Ceri rubi', 'Jeruk ambar', 'Anggur kecubung', 'Apel zamrud', 'Delima garnet', 'Persik kuarsa', 'Belimbing safir', 'Nanas topas', 'Semangka giok', 'Durian emas'], {
      ink: '#2a0818', paper: '#fffdf2', line: '#ffdc6b', guide: '#ffdc6b', sign: [GOLD.dark, '#fff0c4', GOLD.dark], bounce: 0.04,
    }),
  };

  /* ---------- Contoh untuk toko ---------- */

  const SHOW_BOX = { w: 300, h: 225, floor: 202 };
  const SHOW_LEVELS = [4, 5, 6, 7]; // buah di tengah pada tiap babak
  const SHOW_SIZES = [15, 18, 22, 26, 30, 36, 43, 51, 60, 70, 80];
  const SHOW_STEP = 1.5; // detik per babak
  const SHOW_HIT = 0.62; // bagian babak saat kedua buah bertemu
  const STILL_TIME = 0.75 * SHOW_STEP;

  /** Satu adegan berulang: buah di tengah terus naik tingkat, lalu meletup dan mulai lagi. */
  function preview(ctx, w, h, id, time) {
    const skin = LOOKS[id];
    const scale = Math.max(w / SHOW_BOX.w, h / SHOW_BOX.h);
    const density = scale * (ctx.getTransform().a || 1);
    const now = reducedMotion ? STILL_TIME : time;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.translate(w / 2, h);
    ctx.scale(scale, scale);
    ctx.translate(-SHOW_BOX.w / 2, -SHOW_BOX.h);
    drawShowScene(ctx, id, density);
    const fruit = (level, x, y, r, angle = 0, wide = 1, tall = 1) => {
      drawFruit(ctx, sprite(id, level, SHOW_SIZES[level] * density), x, y, r, angle, wide, tall);
      skin.over(ctx, level, x, y, r, now);
    };
    const { floor } = SHOW_BOX;
    fruit(8, 40, floor - 60, 60, -0.15);
    fruit(3, 88, floor - 24, 24, 0.3);
    fruit(9, 268, floor - 70, 70, 0.2);
    fruit(2, 190, floor - 19, 19, 0.4);
    drawShowMerge(ctx, skin, fruit, now);
    ctx.restore();
  }

  function drawShowMerge(ctx, skin, fruit, now) {
    const x = 138;
    const { floor } = SHOW_BOX;
    const step = Math.floor(now / SHOW_STEP);
    const turn = step % SHOW_LEVELS.length;
    const level = SHOW_LEVELS[turn];
    const t = (now / SHOW_STEP) % 1;
    const r = SHOW_SIZES[level];
    const next = SHOW_SIZES[level + 1];
    const hang = 46;
    if (t < SHOW_HIT) {
      const fall = clamp((t - 0.3) / (SHOW_HIT - 0.3), 0, 1);
      const grown = easeOut(clamp(t / 0.2, 0, 1));
      const from = hang + r;
      const y = from + (floor - r * 2.95 - from) * fall * fall;
      fruit(level, x, floor - r, r);
      fruit(level, x, Math.max(y, Math.min(from, y)), r * grown, fall * 0.5);
    } else {
      const age = (t - SHOW_HIT) * SHOW_STEP;
      const size = r + (next - r) * easeOut(clamp(age / 0.16, 0, 1));
      const sway = Math.sin(age * 26) * Math.exp(-age * 6) * (skin.bounce + 0.06);
      if (turn < SHOW_LEVELS.length - 1 || age < 0.3) fruit(level + 1, x, floor - size, size, 0, 1 + sway, 1 - sway);
      const last = turn === SHOW_LEVELS.length - 1;
      ctx.save();
      ctx.translate(x, floor - r * 1.4);
      skin.burst(ctx, last ? next : r * 1.15, level, clamp(age / 0.57, 0, 1), step + 1);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(x + Math.sin(now * 2) * 2, hang);
    skin.holder(ctx, now, Math.sin(now * 0.9) < 0 ? -1 : 1);
    ctx.restore();
  }

  /** Potongan peti sebagai latar, disimpan karena tidak bergerak. */
  function drawShowScene(ctx, id, density) {
    const key = id + 'scene:' + Math.round(density * 100);
    let made = sprites.get(key);
    if (!made) {
      made = offscreen(SHOW_BOX.w * density, SHOW_BOX.h * density);
      const g = made.getContext('2d');
      g.scale(density, density);
      g.translate(-90, 0);
      // Peti yang sama seperti di game, hanya lebih pendek dan sisi kirinya di luar bidang.
      SCENES[id](g, 480, 260, { left: 40, right: 440, floor: SHOW_BOX.floor, line: 86 });
      sprites.set(key, made);
    }
    ctx.drawImage(made, 0, 0, SHOW_BOX.w, SHOW_BOX.h);
  }

  skins.define('fruit-merge', LOOKS, preview);
})();
