/* Menara Gema - 4 skin menara (rimba, lampion, kristal, kerajaan).
   Semua digambar dengan primitif Canvas 2D murni. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    rimba: {
      base: '#5a3b24',
      baseLight: '#8a5d3b',
      trim: '#2ec27e',
      trimBright: '#9dffcb',
      stone: '#385c4b',
      stoneLight: '#608c76',
      glow: '#4ff5a4',
      ink: '#081d14',
      bgTop: '#0d231a',
      bgBot: '#183d2e',
      particle: '#a5ffbe',
      trail: '#5df5a8',
    },
    lampion: {
      base: '#6e1c1a',
      baseLight: '#b83227',
      trim: '#ffbe3d',
      trimBright: '#fff1a8',
      stone: '#471819',
      stoneLight: '#8c2d25',
      glow: '#ff9436',
      ink: '#240908',
      bgTop: '#241016',
      bgBot: '#421d1a',
      particle: '#ffcf6b',
      trail: '#ff9e42',
    },
    kristal: {
      base: '#28367a',
      baseLight: '#5c7df0',
      trim: '#7cf2ff',
      trimBright: '#e8fcff',
      stone: '#1e2658',
      stoneLight: '#4963c2',
      glow: '#88d8ff',
      ink: '#0b1030',
      bgTop: '#0e1438',
      bgBot: '#211c54',
      particle: '#b7f5ff',
      trail: '#9be9ff',
    },
    kerajaan: {
      base: '#d8d0be',
      baseLight: '#fff8ea',
      trim: '#f4bc38',
      trimBright: '#fff4ba',
      stone: '#7b7468',
      stoneLight: '#b9b09e',
      glow: '#ffd65c',
      ink: '#231b0e',
      bgTop: '#161c2e',
      bgBot: '#2d2838',
      particle: '#ffe27a',
      trail: '#ffcf4d',
    },
  };

  const TYPE_ACCENT = {
    seed: { main: '#7ae861', bright: '#dcffb8', deep: '#246624' },
    ice: { main: '#5ce1ff', bright: '#e3fbff', deep: '#175a80' },
    thunder: { main: '#ff9d3b', bright: '#fff0ad', deep: '#8a3210' },
    beam: { main: '#d878ff', bright: '#fbe3ff', deep: '#5c1f8a' },
  };

  function circle(c, x, y, r, fill, stroke, lw) {
    c.beginPath();
    c.arc(x, y, Math.max(0.5, r), 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw || 1.5;
      c.stroke();
    }
  }

  function poly(c, pts, fill, stroke, lw) {
    c.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) c.moveTo(pts[i][0], pts[i][1]);
      else c.lineTo(pts[i][0], pts[i][1]);
    }
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw || 1.5;
      c.stroke();
    }
  }

  function star(c, x, y, rOuter, rInner, points, rot, fill, stroke, lw) {
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = rot + (i * Math.PI) / points;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw || 1;
      c.stroke();
    }
  }

  function diamond(c, x, y, rx, ry, fill, stroke, lw) {
    poly(c, [[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]], fill, stroke, lw);
  }

  function crown(c, x, y, s, fill, stroke) {
    poly(c, [
      [x - 7 * s, y + 3 * s],
      [x - 8 * s, y - 4 * s],
      [x - 3.5 * s, y - 0.5 * s],
      [x, y - 6 * s],
      [x + 3.5 * s, y - 0.5 * s],
      [x + 8 * s, y - 4 * s],
      [x + 7 * s, y + 3 * s],
    ], fill, stroke, 1.1);
  }

  function drawSkinAura(c, id, level, t) {
    const th = THEMES[id];
    const auraR = 25 + level * 3;
    const grad = c.createRadialGradient(0, 0, 5, 0, 0, auraR);
    grad.addColorStop(0, th.glow + '55');
    grad.addColorStop(1, th.glow + '00');
    circle(c, 0, 0, auraR, grad);

    if (id === 'lampion') {
      for (let i = 0; i < 4 + level; i++) {
        const f = (t * 0.65 + i * 0.23) % 1;
        const a = i * 1.9 + Math.sin(t * 2 + i) * 0.4;
        const px = Math.cos(a) * (13 + f * 10);
        const py = 6 - f * 26;
        circle(c, px, py, (1 - f) * 2.4 + 0.6, i % 2 ? th.trimBright : th.glow);
      }
    } else if (id === 'kristal') {
      c.save();
      c.rotate(t * 0.9);
      for (let i = 0; i < 3 + level; i++) {
        const a = (i * TAU) / (3 + level);
        const r = 20 + Math.sin(t * 3 + i) * 2.2;
        diamond(c, Math.cos(a) * r, Math.sin(a) * r, 2.5, 4.2, th.trimBright, th.trim, 0.8);
      }
      c.restore();
    } else if (id === 'kerajaan') {
      c.save();
      c.rotate(-t * 0.7);
      c.strokeStyle = th.trim + '88';
      c.lineWidth = 1.2;
      c.setLineDash([4, 5]);
      c.beginPath();
      c.arc(0, 0, 22 + level * 1.5, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      for (let i = 0; i < 2 + level; i++) {
        const a = (i * TAU) / (2 + level);
        star(c, Math.cos(a) * 22, Math.sin(a) * 22, 3.6, 1.5, 4, t * 2, th.trimBright);
      }
      c.restore();
    } else {
      // rimba: kunang lembut di sekitar tapak
      for (let i = 0; i < 2 + level; i++) {
        const a = t * 0.9 + i * 2.1;
        const r = 19 + Math.sin(t * 2.4 + i) * 2.5;
        circle(c, Math.cos(a) * r, Math.sin(a) * r, 1.8, th.trimBright);
      }
    }
  }

  function drawBaseBody(c, id, level, t) {
    const th = THEMES[id];
    // Bayangan jatuh
    circle(c, 0, 5, 19.5, 'rgba(0,0,0,0.34)');

    if (id === 'rimba') {
      // Oktagon batu berlumut + cincin kayu
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + Math.PI / 8;
        pts.push([Math.cos(a) * 19, Math.sin(a) * 19]);
      }
      poly(c, pts, th.stone, th.ink, 2);
      circle(c, 0, 0, 15, th.base, th.ink, 1.6);
      circle(c, 0, -1, 12.2, th.baseLight);
      // Rambat daun zamrud
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + 0.4;
        c.save();
        c.rotate(a);
        c.fillStyle = th.trim;
        c.beginPath();
        c.ellipse(15.5, 0, 4.5, 2.4, 0.3, 0, TAU);
        c.fill();
        c.restore();
      }
    } else if (id === 'lampion') {
      // Alas kayu merah-emas berkaki lampion
      poly(c, [
        [-17, -9], [-9, -17], [9, -17], [17, -9],
        [17, 9], [9, 17], [-9, 17], [-17, 9],
      ], th.stone, th.ink, 2);
      circle(c, 0, 0, 15.5, th.base, th.trim, 2);
      // Kisi lampion bercahaya hangat
      const pulse = 0.78 + 0.22 * Math.sin(t * 4.5);
      circle(c, 0, 0, 11.5, 'rgba(255, 190, 72, ' + (0.35 + pulse * 0.35) + ')');
      c.strokeStyle = th.trim;
      c.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4;
        c.beginPath();
        c.moveTo(Math.cos(a) * 11, Math.sin(a) * 11);
        c.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
        c.stroke();
      }
    } else if (id === 'kristal') {
      // Segi enam kristal prismatik
      const outer = [];
      const inner = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 - Math.PI / 6;
        outer.push([Math.cos(a) * 20, Math.sin(a) * 20]);
        inner.push([Math.cos(a) * 13.5, Math.sin(a) * 13.5]);
      }
      poly(c, outer, th.stone, th.trim, 1.8);
      poly(c, inner, th.baseLight, th.trimBright, 1.2);
      // Faset transparan
      c.strokeStyle = 'rgba(232,252,255,0.45)';
      c.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(outer[i][0], outer[i][1]);
        c.lineTo(inner[i][0], inner[i][1]);
        c.stroke();
      }
    } else {
      // Benteng Kerajaan: menara pualam bergerigi & cincin emas
      circle(c, 0, 0, 19.5, th.stone, th.ink, 2);
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8;
        c.save();
        c.rotate(a);
        c.fillStyle = th.baseLight;
        c.strokeStyle = th.ink;
        c.lineWidth = 1.2;
        c.fillRect(14, -3.2, 5.5, 6.4);
        c.strokeRect(14, -3.2, 5.5, 6.4);
        c.restore();
      }
      circle(c, 0, 0, 15, th.base, th.trim, 2.2);
      circle(c, 0, 0, 11.5, th.baseLight, th.trim, 1);
    }

    // Penanda level (1..3 permata di tepi bawah menara)
    for (let i = 0; i < level; i++) {
      const offset = (i - (level - 1) / 2) * 7.5;
      circle(c, offset, 15.5, 2.7, th.trimBright, th.ink, 1.1);
    }
  }

  function drawTurretHead(c, id, type, level, angle, recoil, t) {
    const th = THEMES[id];
    const ac = TYPE_ACCENT[type] || TYPE_ACCENT.seed;
    const kick = recoil * 4.5;

    c.save();
    c.rotate(angle);
    c.translate(-kick, 0);

    if (type === 'seed') {
      // Ketapel Biji: busur kembar cepat + inti biji bercahaya
      c.strokeStyle = th.ink;
      c.lineWidth = 5.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-5, -9);
      c.quadraticCurveTo(6, -11, 13, -6);
      c.moveTo(-5, 9);
      c.quadraticCurveTo(6, 11, 13, 6);
      c.stroke();

      c.strokeStyle = id === 'kerajaan' ? th.trim : th.baseLight;
      c.lineWidth = 3;
      c.stroke();

      // Tali ketapel
      c.strokeStyle = ac.bright;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(12, -6);
      c.lineTo(-2, 0);
      c.lineTo(12, 6);
      c.stroke();

      // Biji peluru siap lontar
      circle(c, 4, 0, 4.6 + level * 0.5, ac.main, th.ink, 1.3);
      circle(c, 5.4, -1.2, 1.6, ac.bright);
    } else if (type === 'ice') {
      // Lentera Es: kristal salju berputar + cincin embun beku
      c.rotate(t * 0.7);
      const r = 10 + level * 1.1;
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        c.strokeStyle = ac.bright;
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        c.stroke();
      }
      diamond(c, 0, 0, 7.5 + level * 0.7, 7.5 + level * 0.7, ac.main, th.ink, 1.5);
      circle(c, 0, 0, 3.6, ac.bright);
    } else if (type === 'thunder') {
      // Meriam Guntur: laras lebar + kumparan petir
      poly(c, [
        [-9, -6.5], [14 + level * 1.4, -8.2],
        [16 + level * 1.4, 0],
        [14 + level * 1.4, 8.2], [-9, 6.5],
      ], th.stoneLight, th.ink, 1.8);
      // Pita emas / energi di laras
      c.fillStyle = ac.main;
      c.fillRect(0, -6, 4.5, 12);
      c.fillStyle = ac.bright;
      c.fillRect(7, -6.5, 3.5, 13);
      // Inti belakang
      circle(c, -4, 0, 6.2, ac.deep, th.trim, 1.5);
      circle(c, -4, 0, 3.2, ac.bright);
    } else {
      // Menara Sinar: prisma fokus jarak jauh + cincin laser
      poly(c, [
        [-10, -5], [4, -7.5], [18 + level * 1.6, 0], [4, 7.5], [-10, 5],
      ], th.base, th.ink, 1.7);
      poly(c, [
        [-4, -3.5], [5, -5], [16 + level * 1.4, 0], [5, 5], [-4, 3.5],
      ], ac.main, ac.bright, 1.1);
      // Cincin prisma berdenyut
      const p = 1 + 0.15 * Math.sin(t * 6);
      circle(c, 0, 0, 5.2 * p, ac.bright, ac.deep, 1.5);
    }

    // Ornamen puncak khusus skin (selalu terlihat jelas!)
    if (id === 'lampion') {
      circle(c, -1, 0, 3.4, th.trim, th.ink, 1);
      circle(c, -1, 0, 1.6, '#fff8cf');
    } else if (id === 'kristal') {
      diamond(c, -1, 0, 3.2, 4.6, th.trimBright, th.trim, 0.9);
    } else if (id === 'kerajaan') {
      c.save();
      c.rotate(-angle);
      crown(c, 0, -14 - level * 0.6, 0.72 + level * 0.08, th.trim, th.ink);
      c.restore();
    }

    c.restore();
  }

  function drawTower(c, id, x, y, type, level, angle, recoil, t, selected) {
    const th = THEMES[id] || THEMES.rimba;
    c.save();
    c.translate(x, y);
    if (selected) {
      const pulse = 24 + Math.sin(t * 6) * 2;
      circle(c, 0, 0, pulse, null, th.trimBright, 2.2);
    }
    drawSkinAura(c, id, level, t);
    drawBaseBody(c, id, level, t);
    drawTurretHead(c, id, type, level, angle, recoil, t);
    c.restore();
  }

  function drawShotParticle(c, id, p) {
    const th = THEMES[id] || THEMES.rimba;
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    if (id === 'kerajaan') {
      if (p.kind === 'crown') {
        crown(c, p.x, p.y, p.size * 0.18, th.trimBright, th.ink);
      } else {
        star(c, p.x, p.y, p.size * 1.3, p.size * 0.55, 5, p.rot || 0, p.color || th.particle);
      }
    } else if (id === 'kristal') {
      diamond(c, p.x, p.y, p.size * 0.9, p.size * 1.45, p.color || th.particle, '#ffffff', 0.7);
    } else if (id === 'lampion') {
      circle(c, p.x, p.y, p.size * 1.15, p.color || th.particle);
      circle(c, p.x, p.y, p.size * 0.5, '#fff9db');
    } else {
      circle(c, p.x, p.y, p.size, p.color || th.particle);
    }
    c.restore();
  }

  function preview(c, w, h, id, t) {
    const th = THEMES[id] || THEMES.rimba;
    c.save();

    // Latar diorama khas skin
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(1, th.bgBot);
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Jalur batu melengkung di latar
    c.strokeStyle = 'rgba(255,255,255,0.08)';
    c.lineWidth = Math.max(12, h * 0.16);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-10, h * 0.78);
    c.quadraticCurveTo(w * 0.5, h * 0.95, w + 10, h * 0.25);
    c.stroke();

    // Efek latar animatif khas skin
    for (let i = 0; i < 14; i++) {
      const fx = ((i * 0.371 + t * 0.04) % 1) * w;
      const fy = ((i * 0.619 - t * (id === 'lampion' ? 0.12 : 0.03) + 10) % 1) * h;
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.5 + i));
      c.globalAlpha = pulse * 0.75;
      if (id === 'kristal') {
        diamond(c, fx, fy, 2.5, 4.5, th.trimBright);
      } else if (id === 'kerajaan') {
        star(c, fx, fy, 4.2, 1.8, 5, t + i, th.trimBright);
      } else if (id === 'lampion') {
        circle(c, fx, fy, 2.6, th.glow);
        circle(c, fx, fy, 1.1, '#fff6c7');
      } else {
        circle(c, fx, fy, 2.2, th.trimBright);
      }
    }
    c.globalAlpha = 1;

    // Skala menara utama & dua menara pendamping
    const s = Math.min(w, h) / 76;
    c.save();
    c.translate(w * 0.22, h * 0.58);
    c.scale(s * 0.68, s * 0.68);
    drawTower(c, id, 0, 0, 'ice', 2, -0.4 + Math.sin(t * 1.4) * 0.3, 0, t, false);
    c.restore();

    c.save();
    c.translate(w * 0.79, h * 0.58);
    c.scale(s * 0.68, s * 0.68);
    drawTower(c, id, 0, 0, 'beam', 2, -2.5 + Math.cos(t * 1.2) * 0.3, 0, t, false);
    c.restore();

    c.save();
    c.translate(w * 0.5, h * 0.49);
    c.scale(s * 1.15, s * 1.15);
    const mainAngle = -Math.PI / 2 + Math.sin(t * 1.6) * 0.55;
    const kick = Math.max(0, Math.sin(t * 5) - 0.7) * 2.4;
    drawTower(c, id, 0, 0, 'thunder', 3, mainAngle, kick, t, true);
    c.restore();

    c.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    data[id] = {
      id,
      theme: THEMES[id],
      drawTower: (c, x, y, type, level, angle, recoil, t, selected) =>
        drawTower(c, id, x, y, type, level, angle, recoil, t, selected),
      drawShotParticle: (c, p) => drawShotParticle(c, id, p),
    };
  }

  Supis.skins.define('menara-gema', data, preview);
})();
