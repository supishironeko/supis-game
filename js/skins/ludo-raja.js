/* Ludo Raja - 4 skin bidak & dadu kerajaan (dasar, perak, safir, mahkota) untuk arena dan toko. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const BOARD_THEMES = {
    dasar: {
      frameOuter: '#4a2912',
      frameInner: '#784621',
      frameRim: '#d9a441',
      boardBg: '#fbf3e0',
      tileBorder: '#cbb58c',
      tileLight: '#fffaf0',
      trayBg: '#2b180b',
      trayBorder: '#c99333',
      spark: ['#ffd86b', '#fff5d1', '#e09a38'],
    },
    perak: {
      frameOuter: '#1c2b47',
      frameInner: '#2d4570',
      frameRim: '#b8dcff',
      boardBg: '#f1f6ff',
      tileBorder: '#b2c4e0',
      tileLight: '#ffffff',
      trayBg: '#132038',
      trayBorder: '#8ac2ff',
      spark: ['#d6f3ff', '#80d0ff', '#ffffff', '#c7b8ff'],
    },
    safir: {
      frameOuter: '#2d1c0c',
      frameInner: '#523415',
      frameRim: '#f0c050',
      boardBg: '#f9efdc',
      tileBorder: '#bfa16c',
      tileLight: '#fff8ea',
      trayBg: '#1d1208',
      trayBorder: '#e5b241',
      spark: ['#ffe07a', '#f2a832', '#fff7d6', '#72d9cc'],
    },
    mahkota: {
      frameOuter: '#181e45',
      frameInner: '#2a3473',
      frameRim: '#ffd454',
      boardBg: '#fbf5e6',
      tileBorder: '#c9b27a',
      tileLight: '#fffcf2',
      trayBg: '#111636',
      trayBorder: '#ffd454',
      spark: ['#ffe46b', '#fff8d4', '#ff9b42', '#7deeff'],
    },
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function starPath(ctx, x, y, outerR, innerR, points, rot) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const rad = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawShieldAura(ctx, x, y, r, time) {
    const pulse = 1 + 0.08 * Math.sin(time * 5.5);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 214, 74, 0.92)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y - r * 0.15, r * 1.48 * pulse, 0, TAU);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 224, 110, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y - r * 0.15, r * 1.38 * pulse, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPawn(ctx, id, x, y, r, pal, time, opts) {
    const o = opts || {};
    const jump = o.jump || 0;
    const scale = o.scale || 1;
    const drawR = r * scale;
    const py = y - jump;

    ctx.save();

    // Bayangan di permukaan papan (mengecil dan melemah saat melompat)
    const shScale = Math.max(0.52, 1 - jump / 46);
    ctx.fillStyle = 'rgba(18, 12, 6, ' + (0.3 * shScale).toFixed(2) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y + drawR * 0.56, drawR * 0.95 * shScale, drawR * 0.44 * shScale, 0, 0, TAU);
    ctx.fill();

    // Sorotan bidak yang dapat dipilih
    if (o.selectable) {
      const pulse = 1 + 0.14 * Math.sin(time * 7);
      ctx.strokeStyle = o.selected ? '#fff7c2' : '#ffd24a';
      ctx.lineWidth = o.selected ? 3.2 : 2.5;
      ctx.beginPath();
      ctx.arc(x, y + drawR * 0.2, drawR * 1.42 * pulse, 0, TAU);
      ctx.stroke();
    }

    if (o.shield) {
      drawShieldAura(ctx, x, py, drawR, time);
    }

    if (id === 'perak') {
      // Bidak Permata: kristal berfaset yang memantulkan kilau cahaya
      ctx.beginPath();
      ctx.ellipse(x, py + drawR * 0.45, drawR * 0.88, drawR * 0.36, 0, 0, TAU);
      ctx.fillStyle = pal.dark;
      ctx.fill();
      ctx.strokeStyle = '#dff4ff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Badan kristal oktagonal/berfaset
      ctx.beginPath();
      ctx.moveTo(x, py - drawR * 1.25);
      ctx.lineTo(x + drawR * 0.78, py - drawR * 0.32);
      ctx.lineTo(x + drawR * 0.62, py + drawR * 0.42);
      ctx.lineTo(x - drawR * 0.62, py + drawR * 0.42);
      ctx.lineTo(x - drawR * 0.78, py - drawR * 0.32);
      ctx.closePath();
      const g = ctx.createLinearGradient(x - drawR, py - drawR * 1.2, x + drawR, py + drawR * 0.5);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.28, pal.light);
      g.addColorStop(0.62, pal.main);
      g.addColorStop(1, pal.dark);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#e8f7ff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Faset dalam kristal
      ctx.beginPath();
      ctx.moveTo(x, py - drawR * 1.25);
      ctx.lineTo(x + drawR * 0.28, py - drawR * 0.25);
      ctx.lineTo(x, py + drawR * 0.35);
      ctx.lineTo(x - drawR * 0.28, py - drawR * 0.25);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.fill();

      // Kilau bintang bergerak
      const gl = 0.55 + 0.45 * Math.sin(time * 5 + x * 0.1);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + gl.toFixed(2) + ')';
      starPath(ctx, x - drawR * 0.28, py - drawR * 0.62, drawR * 0.34, drawR * 0.1, 4, time * 1.4);
      ctx.fill();
    } else if (id === 'safir') {
      // Bidak Wayang: siluet gunungan & ukiran emas halus
      ctx.beginPath();
      ctx.ellipse(x, py + drawR * 0.46, drawR * 0.92, drawR * 0.38, 0, 0, TAU);
      ctx.fillStyle = '#3b240c';
      ctx.fill();
      ctx.strokeStyle = '#f2c452';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Siluet gunungan wayang
      ctx.beginPath();
      ctx.moveTo(x, py - drawR * 1.38);
      ctx.quadraticCurveTo(x + drawR * 0.95, py - drawR * 0.5, x + drawR * 0.72, py + drawR * 0.42);
      ctx.lineTo(x - drawR * 0.72, py + drawR * 0.42);
      ctx.quadraticCurveTo(x - drawR * 0.95, py - drawR * 0.5, x, py - drawR * 1.38);
      ctx.closePath();
      const g = ctx.createLinearGradient(x, py - drawR * 1.3, x, py + drawR * 0.45);
      g.addColorStop(0, pal.light);
      g.addColorStop(0.55, pal.main);
      g.addColorStop(1, pal.dark);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#f5cb5c';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Ukiran garis emas simetris di tengah gunungan
      ctx.strokeStyle = 'rgba(255, 224, 128, 0.88)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x, py - drawR * 1.02);
      ctx.lineTo(x, py + drawR * 0.24);
      ctx.moveTo(x - drawR * 0.34, py - drawR * 0.35);
      ctx.quadraticCurveTo(x, py - drawR * 0.6, x + drawR * 0.34, py - drawR * 0.35);
      ctx.moveTo(x - drawR * 0.42, py + drawR * 0.02);
      ctx.quadraticCurveTo(x, py - drawR * 0.22, x + drawR * 0.42, py + drawR * 0.02);
      ctx.stroke();

      ctx.fillStyle = '#ffe585';
      ctx.beginPath();
      ctx.arc(x, py - drawR * 0.62, drawR * 0.16, 0, TAU);
      ctx.fill();
    } else if (id === 'mahkota') {
      // Bidak Kerajaan: jubah kerajaan, tubuh emas, dan mahkota tiga puncak
      ctx.beginPath();
      ctx.ellipse(x, py + drawR * 0.46, drawR * 0.95, drawR * 0.4, 0, 0, TAU);
      ctx.fillStyle = '#5c3c06';
      ctx.fill();
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Jubah lebar di belakang
      ctx.beginPath();
      ctx.moveTo(x - drawR * 0.48, py - drawR * 0.55);
      ctx.lineTo(x + drawR * 0.48, py - drawR * 0.55);
      ctx.lineTo(x + drawR * 0.84, py + drawR * 0.42);
      ctx.lineTo(x - drawR * 0.84, py + drawR * 0.42);
      ctx.closePath();
      const cloak = ctx.createLinearGradient(x - drawR * 0.8, py - drawR * 0.5, x + drawR * 0.8, py + drawR * 0.45);
      cloak.addColorStop(0, pal.light);
      cloak.addColorStop(0.5, pal.main);
      cloak.addColorStop(1, pal.dark);
      ctx.fillStyle = cloak;
      ctx.fill();
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Selempang emas diagonal
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - drawR * 0.34, py - drawR * 0.45);
      ctx.lineTo(x + drawR * 0.42, py + drawR * 0.32);
      ctx.stroke();

      // Kepala bundar
      const headG = ctx.createRadialGradient(x - drawR * 0.18, py - drawR * 0.8, 1, x, py - drawR * 0.68, drawR * 0.52);
      headG.addColorStop(0, '#fff7dc');
      headG.addColorStop(0.55, pal.light);
      headG.addColorStop(1, pal.main);
      ctx.beginPath();
      ctx.arc(x, py - drawR * 0.68, drawR * 0.46, 0, TAU);
      ctx.fillStyle = headG;
      ctx.fill();
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Mahkota emas tiga puncak
      ctx.beginPath();
      ctx.moveTo(x - drawR * 0.44, py - drawR * 0.98);
      ctx.lineTo(x - drawR * 0.5, py - drawR * 1.42);
      ctx.lineTo(x - drawR * 0.18, py - drawR * 1.18);
      ctx.lineTo(x, py - drawR * 1.54);
      ctx.lineTo(x + drawR * 0.18, py - drawR * 1.18);
      ctx.lineTo(x + drawR * 0.5, py - drawR * 1.42);
      ctx.lineTo(x + drawR * 0.44, py - drawR * 0.98);
      ctx.closePath();
      ctx.fillStyle = '#ffd447';
      ctx.fill();
      ctx.strokeStyle = '#784a00';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      // dasar: Bidak Kayu bubut klasik hangat dengan kilau pernis
      ctx.beginPath();
      ctx.ellipse(x, py + drawR * 0.46, drawR * 0.9, drawR * 0.38, 0, 0, TAU);
      ctx.fillStyle = pal.dark;
      ctx.fill();
      ctx.strokeStyle = '#261408';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tubuh kerucut lembut bidak bubut
      ctx.beginPath();
      ctx.moveTo(x - drawR * 0.72, py + drawR * 0.42);
      ctx.quadraticCurveTo(x - drawR * 0.58, py - drawR * 0.2, x - drawR * 0.28, py - drawR * 0.52);
      ctx.lineTo(x + drawR * 0.28, py - drawR * 0.52);
      ctx.quadraticCurveTo(x + drawR * 0.58, py - drawR * 0.2, x + drawR * 0.72, py + drawR * 0.42);
      ctx.closePath();
      const bodyG = ctx.createLinearGradient(x - drawR * 0.7, py, x + drawR * 0.7, py);
      bodyG.addColorStop(0, pal.light);
      bodyG.addColorStop(0.45, pal.main);
      bodyG.addColorStop(1, pal.dark);
      ctx.fillStyle = bodyG;
      ctx.fill();
      ctx.strokeStyle = '#261408';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Kerah kayu bubut
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.ellipse(x, py - drawR * 0.46, drawR * 0.44, drawR * 0.16, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#261408';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Kepala bidak kayu mengkilap
      const headG = ctx.createRadialGradient(x - drawR * 0.2, py - drawR * 0.98, 1, x, py - drawR * 0.84, drawR * 0.55);
      headG.addColorStop(0, '#ffffff');
      headG.addColorStop(0.32, pal.light);
      headG.addColorStop(0.75, pal.main);
      headG.addColorStop(1, pal.dark);
      ctx.beginPath();
      ctx.arc(x, py - drawR * 0.84, drawR * 0.48, 0, TAU);
      ctx.fillStyle = headG;
      ctx.fill();
      ctx.strokeStyle = '#261408';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Label nomor bidak kecil bila sedang jadi pilihan
    if (o.badge) {
      ctx.fillStyle = '#121826';
      ctx.beginPath();
      ctx.arc(x + drawR * 0.72, py - drawR * 0.95, 7.5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffd452';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#fff9e0';
      ctx.font = '700 10px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(o.badge), x + drawR * 0.72, py - drawR * 0.94);
    }

    ctx.restore();
  }

  const PIPS = {
    1: [[0, 0]],
    2: [[-0.52, -0.52], [0.52, 0.52]],
    3: [[-0.52, -0.52], [0, 0], [0.52, 0.52]],
    4: [[-0.52, -0.52], [0.52, -0.52], [-0.52, 0.52], [0.52, 0.52]],
    5: [[-0.52, -0.52], [0.52, -0.52], [0, 0], [-0.52, 0.52], [0.52, 0.52]],
    6: [[-0.52, -0.52], [0.52, -0.52], [-0.52, 0], [0.52, 0], [-0.52, 0.52], [0.52, 0.52]],
  };

  function drawDie(ctx, id, x, y, size, face, time, opts) {
    const o = opts || {};
    const rollT = o.rollT || 0; // 0 saat diam, 0..1 saat berguling
    const rot = o.rot || 0;
    const bounce = rollT > 0 ? Math.abs(Math.sin(rollT * Math.PI * 2.5)) * (1 - rollT * 0.55) * 18 : 0;
    const sqX = rollT > 0 ? 1 + Math.sin(rollT * Math.PI * 5) * 0.1 : 1;
    const sqY = rollT > 0 ? 1 - Math.sin(rollT * Math.PI * 5) * 0.1 : 1;
    const half = size * 0.5;
    const depth = size * 0.18;
    const isGold = id === 'mahkota';
    const isGem = id === 'perak';
    const isWayang = id === 'safir';

    ctx.save();

    // Bayangan dadu
    const shScale = Math.max(0.55, 1 - bounce / 42);
    ctx.fillStyle = 'rgba(8, 6, 4, ' + (0.38 * shScale).toFixed(2) + ')';
    ctx.beginPath();
    ctx.ellipse(x + 3, y + half + 7, half * 1.08 * shScale, half * 0.38 * shScale, 0, 0, TAU);
    ctx.fill();

    // Cincin ajakan klik bila aktif menunggu lemparan
    if (o.ready) {
      const pulse = 1 + 0.08 * Math.sin(time * 6);
      ctx.strokeStyle = isGold ? '#ffe36e' : '#ffd24a';
      ctx.lineWidth = 2.6;
      roundRectPath(ctx, x - half * 1.24 * pulse, y - half * 1.24 * pulse, size * 1.24 * pulse, size * 1.24 * pulse, 14);
      ctx.stroke();
    }

    ctx.translate(x, y - bounce);
    ctx.rotate(rot);
    ctx.scale(sqX, sqY);

    // Sisi 3D palsu (kanan dan bawah)
    ctx.fillStyle = isGold ? '#9e6808' : isGem ? '#8eb0d9' : isWayang ? '#b59259' : '#c9b896';
    roundRectPath(ctx, -half + depth * 0.55, -half + depth * 0.72, size, size, size * 0.22);
    ctx.fill();

    // Wajah utama dadu
    roundRectPath(ctx, -half, -half, size, size, size * 0.22);
    const fg = ctx.createLinearGradient(-half, -half, half, half);
    if (isGold) {
      fg.addColorStop(0, '#fff7c2');
      fg.addColorStop(0.42, '#ffd046');
      fg.addColorStop(1, '#c77f0c');
    } else if (isGem) {
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.5, '#e8f5ff');
      fg.addColorStop(1, '#bfd9f7');
    } else if (isWayang) {
      fg.addColorStop(0, '#fff9eb');
      fg.addColorStop(0.55, '#f2dfb8');
      fg.addColorStop(1, '#d1b077');
    } else {
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.6, '#f9f1de');
      fg.addColorStop(1, '#e3d0ad');
    }
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = isGold ? '#6b3e00' : isGem ? '#3c6ca8' : '#3a2410';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bevel dalam halus
    roundRectPath(ctx, -half + 3.5, -half + 3.5, size - 7, size - 7, size * 0.16);
    ctx.strokeStyle = isGold ? 'rgba(255, 250, 210, 0.75)' : 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Titik mata dadu
    const f = Math.min(6, Math.max(1, Math.round(face || 1)));
    const pts = PIPS[f];
    const pipR = size * (f === 1 ? 0.135 : 0.095);
    const spread = half * 0.92;
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0] * spread;
      const py = pts[i][1] * spread;
      ctx.beginPath();
      ctx.arc(px, py, pipR, 0, TAU);
      if (isGold) {
        ctx.fillStyle = f === 6 || f === 1 ? '#b01e36' : '#3d1c00';
      } else if (isGem) {
        ctx.fillStyle = f === 6 || f === 1 ? '#d92b5a' : '#1b3e78';
      } else {
        ctx.fillStyle = f === 6 || f === 1 ? '#c82d32' : '#211812';
      }
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(px - pipR * 0.3, py - pipR * 0.3, pipR * 0.32, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function spawnFx(particles, id, x, y, color, kind, rng) {
    const rand = rng || (() => 0.5);
    const theme = BOARD_THEMES[id] || BOARD_THEMES.dasar;
    const count = kind === 'capture' ? 16 : kind === 'home' ? 20 : kind === 'card' ? 12 : 7;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (rand() - 0.5) * 0.5;
      const spd = (kind === 'home' ? 155 : kind === 'capture' ? 135 : 85) * (0.45 + rand() * 0.85);
      const col = i % 3 === 0 ? color : theme.spark[i % theme.spark.length];
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 26,
        r: (kind === 'home' ? 3.8 : 2.8) + rand() * 2.2,
        life: 0.34 + rand() * 0.28,
        maxLife: 0.62,
        color: col,
        shape: id === 'perak' ? 'diamond' : id === 'mahkota' ? 'star' : 'circle',
      });
    }
  }

  function preview(ctx, w, h, id, time) {
    const t = window.Supis && window.Supis.reducedMotion ? 0 : time;
    const theme = BOARD_THEMES[id] || BOARD_THEMES.dasar;
    ctx.save();

    // Latar papan mini
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, theme.frameInner);
    bg.addColorStop(1, theme.frameOuter);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Papan dalam & jalur salib sederhana
    const pad = 10;
    roundRectPath(ctx, pad, pad, w - pad * 2, h - pad * 2, 10);
    ctx.fillStyle = theme.boardBg;
    ctx.fill();
    ctx.strokeStyle = theme.frameRim;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Petak kotak dekoratif di latar
    const cx = w * 0.5;
    const cy = h * 0.55;
    const cell = Math.min(w, h) * 0.19;
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i === 0 ? '#ffe599' : i % 2 === 0 ? '#eaf1ff' : theme.tileLight;
      ctx.fillRect(cx + i * cell - cell / 2, cy - cell / 2, cell, cell);
      ctx.strokeStyle = theme.tileBorder;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + i * cell - cell / 2, cy - cell / 2, cell, cell);
    }

    // Kilau latar khas skin
    if (id === 'perak' || id === 'mahkota') {
      for (let i = 0; i < 6; i++) {
        const a = t * 0.9 + (i * TAU) / 6;
        const sx = cx + Math.cos(a) * w * 0.33;
        const sy = h * 0.36 + Math.sin(a) * h * 0.16;
        ctx.fillStyle = id === 'mahkota' ? 'rgba(255, 214, 74, 0.7)' : 'rgba(130, 212, 255, 0.7)';
        starPath(ctx, sx, sy, 5, 1.8, 4, a);
        ctx.fill();
      }
    }

    const scale = Math.min(w, h) / 136;
    const hop = Math.abs(Math.sin(t * 3.6)) * 14 * scale;
    const bluePal = { light: '#7db0ff', main: '#2e6ee6', dark: '#143885' };
    const redPal = { light: '#ff8a95', main: '#d93848', dark: '#7a1220' };

    drawPawn(ctx, id, w * 0.31, cy + 4, 15 * scale, bluePal, t, { jump: hop, shield: id === 'mahkota' });
    drawPawn(ctx, id, w * 0.73, cy + 4, 13 * scale, redPal, t + 1.2, { jump: Math.abs(Math.sin(t * 3.6 + 1.6)) * 8 * scale });

    const rollFace = (Math.floor(t * 1.4) % 6) + 1;
    const dieRot = Math.sin(t * 2.8) * 0.22;
    drawDie(ctx, id, cx, h * 0.37, 34 * scale, rollFace, t, { rot: dieRot, rollT: 0 });

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(BOARD_THEMES)) {
    data[id] = {
      id,
      theme: BOARD_THEMES[id],
      drawPawn: (ctx, x, y, r, pal, time, opts) => drawPawn(ctx, id, x, y, r, pal, time, opts),
      drawDie: (ctx, x, y, size, face, time, opts) => drawDie(ctx, id, x, y, size, face, time, opts),
      spawnFx: (particles, x, y, color, kind, rng) => spawnFx(particles, id, x, y, color, kind, rng),
    };
  }

  skins.define('ludo-raja', data, preview);
})();
