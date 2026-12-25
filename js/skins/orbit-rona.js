/* Orbit Rona • empu pelontar. Toko dan arena memakai gambar yang sama.
   Sumbu moncong lokal ke atas. Semua ukuran tumbukan ditentukan oleh arena. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = 2 * Math.PI;
  const ink = '#100e32';
  const designs = {
    prisma: ['#90fff9', '#2fbfdd', '#334594', '#ffdb76'],
    surya:  ['#fff8ba', '#ffbd35', '#ce421b', '#ffe799'],
    aurora: ['#cbfff7', '#1febbf', '#4b41bc', '#a9dfff'],
    kosmos: ['#fff4fc', '#c285ff', '#5b28a3', '#ffcc66'],
  };

  function disk(c, x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = color;
    c.fill();
  }

  function ring(c, r, color, width) {
    c.lineWidth = width;
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.strokeStyle = color;
    c.stroke();
  }

  function facet(c, path, fill, edge = ink, width = 2) {
    c.fillStyle = fill;
    c.fill(path);
    c.lineWidth = width;
    c.strokeStyle = edge;
    c.stroke(path);
  }

  function glint(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      const size = i % 2 ? r * 0.29 : r;
      c.lineTo(x + size * Math.cos(a), y + size * Math.sin(a));
    }
    c.fill();
  }

  // Ujung, pangkal, pantulan. Digambar terbalik untuk sayap sebelahnya.
  const wing = new Path2D('M21 -20 L48 -29 L44 -6 L25 16 L16 10 Z');
  const feather = new Path2D('M19 -17 Q42 -9 55 -40 Q65 -2 21 8 Z');
  const ice = new Path2D('M20 -9 L38 -37 L49 -29 L42 -3 L21 19 Z');
  const moon = new Path2D('M18 -23 Q44 -19 52 -34 Q56 -8 21 13 L16 9 Z');
  const sight = new Path2D('M-12 -17 L-10 -34 L0 -40 L10 -34 L12 -17 Z');
  const fin = new Path2D('M-10 20 L0 45 L10 20 Z');

  function wake(c, id, t, light, main, edge) {
    if (id === 'surya') {
      for (let i = 0; i < 16; i++) {
        const f = (t * 0.8 + i / 16) % 1;
        const a = i * 9.3;
        const r = 31 + f * 39;
        disk(c, r * Math.cos(a), r * Math.sin(a) - 11 * f, 3 * (1 - f), i % 2 ? light : main);
      }
    } else if (id === 'aurora') {
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        for (let j = 0; j < 32; j++) {
          const a = t * 1.6 + j * 0.064 + i * Math.PI;
          const r = 52 + Math.sin(a * 3 + t) * 7;
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.strokeStyle = i ? main + '88' : edge + '88';
        c.lineWidth = 5;
        c.stroke();
        c.strokeStyle = light;
        c.lineWidth = 1;
        c.stroke();
        for (let j = 0; j < 4; j++) {
          const a = t * 1.6 + j * 0.72 + i * Math.PI;
          glint(c, Math.cos(a) * 61, Math.sin(a) * 61, 3 + 2 * Math.cos(j + t * 4), light);
        }
      }
    } else if (id === 'kosmos') {
      c.save();
      c.rotate(-0.6 + Math.sin(t * 0.68) * 0.25);
      for (let i = 0; i < 2; i++) {
        c.rotate(i * 1.3);
        c.strokeStyle = i ? main : edge;
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(0, 0, 64, 29, 0, 0, TAU);
        c.stroke();
        for (let j = 0; j < 3; j++) {
          const a = (i ? -1 : 1) * t * 1.8 + j * TAU / 3;
          glint(c, Math.cos(a) * 64, Math.sin(a) * 29, j ? 5 : 9, j ? light : edge);
        }
      }
      c.restore();
    }
  }

  function draw(c, id, x, y, angle, time, kick, drawAmmo) {
    const [light, main, shade, edge] = designs[id];
    c.save();
    c.translate(x, y);
    c.lineJoin = 'round';
    const glow = c.createRadialGradient(0, 0, 12, 0, 0, 75);
    glow.addColorStop(0, main + '99');
    glow.addColorStop(1, main + '00');
    disk(c, 0, 0, 75, glow);
    wake(c, id, time, light, main, edge);
    disk(c, 0, 3, 34, ink);
    disk(c, 0, 0, 32, shade);
    ring(c, 31, edge, 2);
    c.rotate(angle + Math.PI / 2);
    c.translate(0, kick * 3);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.rotate(-0.06 * Math.sin(time * 3) + kick * 0.22);
      if (id === 'surya') {
        for (let i = 2; i >= 0; --i) {
          c.save();
          c.rotate(i * 0.34);
          c.scale(1 - i * 0.08, 1 - i * 0.08);
          facet(c, feather, i === 2 ? shade : i ? main : light);
          c.restore();
        }
      } else if (id === 'aurora') {
        facet(c, ice, shade);
        facet(c, new Path2D('M38 -37 L49 -29 L42 -3 L24 10 Z'), main, light, 1);
        facet(c, new Path2D('M22 7 L52 -8 L37 16 L16 19 Z'), shade, edge, 2);
        glint(c, 42, -22, 6, light);
      } else if (id === 'kosmos') {
        facet(c, moon, shade, edge, 1.6);
        facet(c, new Path2D('M25 2 L48 -5 Q48 10 22 19 Z'), main, light, 1);
        glint(c, 40, -15, 7, edge);
      } else {
        facet(c, wing, shade);
        facet(c, new Path2D('M25 -16 L45 -25 L40 -8 L27 3 Z'), main, light, 1);
        facet(c, new Path2D('M22 7 L42 1 L22 21 Z'), edge);
      }
      c.restore();
    }
    facet(c, fin, main);
    facet(c, sight, shade);
    glint(c, 0, -34, 5, light);
    disk(c, 0, 0, 27, ink);
    ring(c, 25, main, 3);
    c.save();
    c.rotate(time * 0.6);
    c.setLineDash([4, 8.04]);
    ring(c, 23, light, 2);
    c.restore();
    disk(c, 0, 37, 15, ink);
    c.save();
    c.translate(0, 37);
    ring(c, 13, edge, 2);
    c.restore();
    c.restore();

    // Jangan putar simbol warnanya saat meriam berputar.
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    drawAmmo(x - dx * (37 + kick * 3), y - dy * (37 + kick * 3), 10, true);
    drawAmmo(x - dx * kick * 3, y - dy * kick * 3, 18, false);
  }

  function preview(c, w, h, id, t) {
    c.save();
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#090d33');
    g.addColorStop(0.5, designs[id][2]);
    g.addColorStop(1, '#0b1233');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 48; i++) {
      glint(c, w * ((i * 0.4217) % 1), h * ((i * 0.731) % 1), 1.6 + Math.sin(t + i), '#ffffff99');
    }
    c.translate(w / 2, h * 0.48);
    c.scale(h / 146, h / 146);
    ring(c, 56, '#ffffff40', 1);
    ring(c, 79, '#ffffff40', 1);
    draw(c, id, 0, 0, -1.57 + 0.4 * Math.sin(t), t, 0, (x, y, r, next) => {
      disk(c, x, y, r, next ? '#238edf' : '#cf185e');
      disk(c, x, y - r * 0.13, r * 0.86, next ? '#5ddddc' : '#ff5979');
      glint(c, x, y, r * 0.72, '#fff4cb');
      disk(c, x - r * 0.5, y - r * 0.5, r * 0.16, '#fff');
    });
    c.restore();
  }

  const data = {};
  for (const id of Object.keys(designs)) {
    data[id] = {
      color: designs[id][0],
      draw: (c, ...args) => draw(c, id, ...args),
    };
  }
  skins.define('orbit-rona', data, preview);
})();
