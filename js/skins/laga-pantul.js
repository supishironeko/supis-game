/* Laga Pantul • 4 skin pelontar & bola kuil kuno untuk arena dan etalase toko. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const PALETTES = {
    giok: {
      name: 'Bola Giok',
      light: '#b8fff3',
      main: '#1fb6a6',
      deep: '#0c5259',
      accent: '#e8b954',
      base: '#133c55',
      trail: 'rgba(31, 182, 166, 0.34)',
      spark: ['#9ffaf0', '#23c2b0', '#f6d67a'],
    },
    tembaga: {
      name: 'Tembaga Kuno',
      light: '#fff0be',
      main: '#d97b28',
      deep: '#6e2d08',
      accent: '#ffd15c',
      base: '#5c2c0e',
      trail: 'rgba(235, 146, 52, 0.38)',
      spark: ['#ffe48f', '#f09332', '#fff7d6'],
    },
    pasir: {
      name: 'Badai Gurun',
      light: '#fff7d1',
      main: '#e8a22a',
      deep: '#7d4409',
      accent: '#2bc4b3',
      base: '#874c15',
      trail: 'rgba(232, 162, 42, 0.38)',
      spark: ['#fff2ba', '#f0b23c', '#d48228'],
    },
    fajar: {
      name: 'Permata Fajar',
      light: '#fff5f7',
      main: '#e83e63',
      deep: '#660e2e',
      accent: '#ffc947',
      base: '#3b153c',
      trail: 'rgba(242, 92, 134, 0.4)',
      spark: ['#ff6e8e', '#ffd452', '#74f0e8', '#b78aff'],
    },
  };

  function circle(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.5, r), 0, TAU);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.5;
      ctx.stroke();
    }
  }

  function star(ctx, x, y, r, points, rot, fill) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const rad = i % 2 === 0 ? r : r * 0.38;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function gear(ctx, x, y, outerR, innerR, teeth, rot, fill, stroke, lw) {
    ctx.beginPath();
    const step = TAU / (teeth * 2);
    for (let i = 0; i < teeth * 2; i++) {
      const a = rot + i * step;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.5;
      ctx.stroke();
    }
  }

  function diamond(ctx, x, y, rx, ry, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(x, y - ry);
    ctx.lineTo(x + rx, y);
    ctx.lineTo(x, y + ry);
    ctx.lineTo(x - rx, y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1.4;
      ctx.stroke();
    }
  }

  function drawBall(ctx, id, x, y, r, time, opts) {
    const o = opts || {};
    const p = PALETTES[id] || PALETTES.giok;
    ctx.save();
    if (o.ghost) ctx.globalAlpha = 0.72;

    if (o.gold) {
      const aura = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.9);
      aura.addColorStop(0, 'rgba(255, 240, 160, 0.85)');
      aura.addColorStop(0.55, 'rgba(245, 179, 38, 0.45)');
      aura.addColorStop(1, 'rgba(245, 179, 38, 0)');
      circle(ctx, x, y, r * 1.9, aura);

      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.32, r * 0.12, x, y, r);
      g.addColorStop(0, '#fffce0');
      g.addColorStop(0.45, '#ffd147');
      g.addColorStop(0.85, '#c9780c');
      g.addColorStop(1, '#6e3800');
      circle(ctx, x, y, r, g, '#fff6c2', 1.6);
      star(ctx, x, y, r * 0.65, 4, time * 4, '#fffce6');
      ctx.restore();
      return;
    }

    if (id === 'tembaga') {
      // Bola tembaga dengan cincin roda gigi kuningan halus & kilau emas
      const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, p.light);
      g.addColorStop(0.45, p.main);
      g.addColorStop(1, p.deep);
      circle(ctx, x, y, r, g, '#3e1804', 1.4);
      ctx.strokeStyle = 'rgba(255, 217, 117, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.62, time * 5, time * 5 + Math.PI * 1.35);
      ctx.stroke();
      circle(ctx, x - r * 0.3, y - r * 0.32, r * 0.25, '#fff5d1');
    } else if (id === 'pasir') {
      // Bola amber gurun dengan pusaran pasir berputar
      const g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.3, r * 0.1, x, y, r);
      g.addColorStop(0, p.light);
      g.addColorStop(0.55, p.main);
      g.addColorStop(1, p.deep);
      circle(ctx, x, y, r, g, '#542c06', 1.4);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 7);
      ctx.strokeStyle = 'rgba(255, 246, 200, 0.85)';
      ctx.lineWidth = 1.35;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.52, i * Math.PI, i * Math.PI + 1.55);
        ctx.stroke();
      }
      ctx.restore();
      circle(ctx, x - r * 0.26, y - r * 0.3, r * 0.2, '#ffffff');
    } else if (id === 'fajar') {
      // Cincin pelangi lembut + bola permata delima berfaset
      const hue = (time * 160) % 360;
      ctx.strokeStyle = 'hsla(' + Math.round(hue) + ', 92%, 66%, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.26, 0, TAU);
      ctx.stroke();

      const g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.3, r * 0.1, x, y, r);
      g.addColorStop(0, p.light);
      g.addColorStop(0.45, p.main);
      g.addColorStop(1, p.deep);
      circle(ctx, x, y, r, g, '#ffd46b', 1.4);
      diamond(ctx, x, y, r * 0.48, r * 0.58, 'rgba(255, 232, 168, 0.72)');
      circle(ctx, x - r * 0.32, y - r * 0.32, r * 0.22, '#ffffff');
    } else {
      // giok: bola giok pirus mengkilap
      const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.1, x, y, r);
      g.addColorStop(0, p.light);
      g.addColorStop(0.5, p.main);
      g.addColorStop(1, p.deep);
      circle(ctx, x, y, r, g, '#09343a', 1.4);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.62, -2.5, -1.0);
      ctx.stroke();
      circle(ctx, x - r * 0.3, y - r * 0.32, r * 0.24, '#e6fffb');
    }

    if (o.ghost) {
      ctx.strokeStyle = '#99fff4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, r + 2, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLauncher(ctx, id, x, y, angle, time, recoil, relicReady) {
    const p = PALETTES[id] || PALETTES.giok;
    ctx.save();
    ctx.translate(x, y);

    // Aura relik emas jika penuh
    if (relicReady) {
      const pulse = 1 + 0.12 * Math.sin(time * 7);
      const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 34 * pulse);
      aura.addColorStop(0, 'rgba(255, 224, 110, 0.85)');
      aura.addColorStop(0.6, 'rgba(242, 169, 34, 0.32)');
      aura.addColorStop(1, 'rgba(242, 169, 34, 0)');
      circle(ctx, 0, 0, 34 * pulse, aura);
    }

    // Efek latar khas tiap skin pada pelontar
    if (id === 'tembaga') {
      gear(ctx, 0, 2, 24, 19, 10, time * 1.1, '#c98229', '#4f2207', 1.6);
      circle(ctx, 0, 2, 14, '#7a3b10', '#ffd26b', 1.4);
    } else if (id === 'pasir') {
      // Pusaran pasir melingkar di sekitar alas pelontar
      ctx.save();
      ctx.rotate(time * 2.2);
      for (let i = 0; i < 3; i++) {
        const a = (i * TAU) / 3;
        ctx.strokeStyle = i % 2 ? 'rgba(242, 186, 72, 0.75)' : 'rgba(255, 240, 186, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 23, a, a + 1.15);
        ctx.stroke();
      }
      ctx.restore();
      circle(ctx, 0, 2, 19, '#9c5819', '#f7cf73', 1.8);
    } else if (id === 'fajar') {
      // Cincin pelangi & sayap kristal berputar lembut
      const hue = (time * 110) % 360;
      ctx.strokeStyle = 'hsla(' + Math.round(hue) + ', 90%, 62%, 0.8)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + Math.sin(time * 4) * 1.5, 0, TAU);
      ctx.stroke();
      circle(ctx, 0, 2, 19, '#4c1642', '#ffd468', 1.8);
      for (let s = -1; s <= 1; s += 2) {
        ctx.beginPath();
        ctx.moveTo(s * 14, 4);
        ctx.lineTo(s * 28, -5);
        ctx.lineTo(s * 23, 8);
        ctx.closePath();
        ctx.fillStyle = '#f2577c';
        ctx.fill();
        ctx.strokeStyle = '#ffd770';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    } else {
      // giok: alas batu lapis lazuli berukir bingkai kuningan
      circle(ctx, 0, 3, 21, '#0c2638');
      circle(ctx, 0, 1, 19, '#133c55', '#d9a441', 2);
      ctx.strokeStyle = 'rgba(130, 240, 224, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 1, 13, 0, TAU);
      ctx.stroke();
    }

    // Laras / penunjuk arah yang berputar sesuai sudut bidik
    ctx.save();
    ctx.rotate(angle + Math.PI / 2);
    ctx.translate(0, recoil * 4);

    // Sayap / penjepit moncong
    ctx.fillStyle = p.base;
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-6, -24);
    ctx.lineTo(0, -30);
    ctx.lineTo(6, -24);
    ctx.lineTo(10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inti permata/roda di tengah pelontar
    if (id === 'fajar') {
      diamond(ctx, 0, -10, 6, 9, '#ffdf78', '#7a1137', 1.2);
    } else if (id === 'tembaga') {
      gear(ctx, 0, -8, 7, 5, 6, -time * 3.5, '#ffd468', '#5e2708', 1);
    } else if (id === 'pasir') {
      star(ctx, 0, -9, 7, 4, time * 2, '#fff0b3');
    } else {
      diamond(ctx, 0, -9, 5.5, 8, '#66f2e2', '#0b3942', 1.2);
    }
    ctx.restore();

    // Bola siap tembak di tengah pelontar
    drawBall(ctx, id, 0, 0, relicReady ? 10 : 8, time, { gold: relicReady });
    ctx.restore();
  }

  function spawnHitFx(particles, id, x, y, isGold) {
    const p = PALETTES[id] || PALETTES.giok;
    const count = isGold ? 12 : id === 'fajar' ? 9 : id === 'pasir' ? 8 : 6;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + Math.random() * 0.5;
      const spd = 60 + Math.random() * (isGold ? 170 : 120);
      const col = isGold
        ? (i % 2 ? '#fff4b0' : '#f5a623')
        : p.spark[i % p.spark.length];
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: isGold ? 3.5 + Math.random() * 2.5 : 2.2 + Math.random() * 2.2,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        color: col,
        shape: id === 'fajar' ? 'diamond' : id === 'tembaga' ? 'spark' : 'circle',
      });
    }
  }

  function preview(ctx, w, h, id, time) {
    const p = PALETTES[id] || PALETTES.giok;
    ctx.save();

    // Latar kuil batu pasir hangat, berbeda warna aksen per skin
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    if (id === 'giok') {
      bg.addColorStop(0, '#f8ebd0');
      bg.addColorStop(1, '#dfc08b');
    } else if (id === 'tembaga') {
      bg.addColorStop(0, '#f5dec0');
      bg.addColorStop(1, '#c99357');
    } else if (id === 'pasir') {
      bg.addColorStop(0, '#fce9be');
      bg.addColorStop(1, '#d89b49');
    } else {
      bg.addColorStop(0, '#fae0d6');
      bg.addColorStop(0.55, '#efc49f');
      bg.addColorStop(1, '#9d4c68');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Garis ukiran kuil halus
    ctx.strokeStyle = 'rgba(19, 60, 85, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Efek latar animatif khas skin
    if (id === 'tembaga') {
      ctx.save();
      ctx.globalAlpha = 0.25;
      gear(ctx, w * 0.2, h * 0.26, 26, 20, 9, time * 0.9, '#8c4411');
      gear(ctx, w * 0.82, h * 0.3, 22, 16, 8, -time * 1.1, '#a85a16');
      ctx.restore();
    } else if (id === 'pasir') {
      for (let i = 0; i < 18; i++) {
        const px = ((i * 37 + time * 55) % (w + 20)) - 10;
        const py = h * 0.18 + Math.sin(time * 2.5 + i) * (h * 0.28) + h * 0.25;
        circle(ctx, px, py, 2 + (i % 3), 'rgba(255, 245, 198, 0.75)');
      }
    } else if (id === 'fajar') {
      const hue = (time * 90) % 360;
      ctx.strokeStyle = 'hsla(' + Math.round(hue) + ', 85%, 65%, 0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.45, Math.min(w, h) * 0.36, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = time * 1.1 + (i * TAU) / 8;
        const rx = w * 0.5 + Math.cos(a) * w * 0.32;
        const ry = h * 0.44 + Math.sin(a) * h * 0.24;
        star(ctx, rx, ry, 5 + Math.sin(time * 4 + i) * 2, 4, a, i % 2 ? '#fff4c2' : '#ff8da8');
      }
    } else {
      // giok: lengkung pirus kuno
      ctx.strokeStyle = 'rgba(31, 182, 166, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.72, Math.min(w, h) * 0.44, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }

    // Garis bidik titik-titik & bola memantul animatif
    const lx = w * 0.5;
    const ly = h * 0.78;
    const ang = -Math.PI / 2 + Math.sin(time * 1.8) * 0.48;
    const dist = Math.min(w, h) * 0.46;
    const bx = lx + Math.cos(ang) * dist;
    const by = ly + Math.sin(ang) * dist;

    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = p.base;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.restore();

    // Jejak 3 bayangan bola
    for (let i = 3; i >= 1; i--) {
      const f = 1 - i * 0.17;
      const tx = lx + Math.cos(ang) * (dist * f);
      const ty = ly + Math.sin(ang) * (dist * f);
      ctx.globalAlpha = 0.22 * (4 - i);
      circle(ctx, tx, ty, 6.5 - i * 0.9, p.main);
    }
    ctx.globalAlpha = 1;

    // Skala proporsional untuk preview kecil maupun besar
    const scale = Math.min(w, h) / 140;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.scale(scale, scale);
    drawLauncher(ctx, id, 0, 0, ang, time, 0, false);
    ctx.restore();

    drawBall(ctx, id, bx, by, 10 * scale, time, {});
    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(PALETTES)) {
    const p = PALETTES[id];
    data[id] = {
      id,
      color: p.main,
      trail: p.trail,
      palette: p,
      drawBall: (ctx, x, y, r, time, opts) => drawBall(ctx, id, x, y, r, time, opts),
      drawLauncher: (ctx, x, y, angle, time, recoil, relicReady) =>
        drawLauncher(ctx, id, x, y, angle, time, recoil, relicReady),
      spawnHitFx: (particles, x, y, isGold) => spawnHitFx(particles, id, x, y, isGold),
    };
  }

  skins.define('laga-pantul', data, preview);
})();
