/* Gelembung Sihir • 4 skin kuali meriam & efek letupan alkimia.
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    alkimia: {
      bgTop: '#0d2030',
      bgMid: '#18374d',
      bgBot: '#0c1c2a',
      primary: '#e8b95a',
      secondary: '#4de8d6',
      glow: '#4de8d6',
      barrelTop: '#f5d483',
      barrelBot: '#946722',
      bowlTop: '#c48f38',
      bowlBot: '#5e3f14',
      rim: '#ffe7a6',
      trail: ['#6df2e2', '#f3c669', '#a5f3fc'],
      spark: ['#6df2e2', '#ffd978', '#ffffff'],
      previewColors: ['#ff4d6d', '#2de38b', '#38bdf8', '#fbbf24'],
    },
    kupu: {
      bgTop: '#161734',
      bgMid: '#29295c',
      bgBot: '#141630',
      primary: '#e08cff',
      secondary: '#7ef2df',
      glow: '#e08cff',
      barrelTop: '#f4c6ff',
      barrelBot: '#7c3fa6',
      bowlTop: '#9c59cc',
      bowlBot: '#46216b',
      rim: '#ffe0ff',
      trail: ['#f7b8ff', '#9bf6e8', '#ffd994'],
      spark: ['#f7b8ff', '#8df5e5', '#fff2b2'],
      previewColors: ['#f472b6', '#c084fc', '#5eead4', '#fde047'],
    },
    es: {
      bgTop: '#091d32',
      bgMid: '#153b5e',
      bgBot: '#091a2e',
      primary: '#8ee7ff',
      secondary: '#e0f7ff',
      glow: '#6cd9ff',
      barrelTop: '#dff7ff',
      barrelBot: '#3988b8',
      bowlTop: '#5cb7e0',
      bowlBot: '#1b4f78',
      rim: '#f0fbff',
      trail: ['#c4f4ff', '#7bdcff', '#ffffff'],
      spark: ['#ffffff', '#9ce8ff', '#5cc5ff'],
      previewColors: ['#38bdf8', '#7dd3fc', '#a5f3fc', '#c084fc'],
    },
    surya: {
      bgTop: '#241418',
      bgMid: '#482422',
      bgBot: '#1d1016',
      primary: '#ffd152',
      secondary: '#ff5d6c',
      glow: '#ffb830',
      barrelTop: '#fff0a8',
      barrelBot: '#b86812',
      bowlTop: '#f5b833',
      bowlBot: '#8c440a',
      rim: '#fff5c2',
      trail: ['#fff1a1', '#ffbd38', '#ff5d6c'],
      spark: ['#fff5bd', '#ffd152', '#ff6473'],
      previewColors: ['#fbbf24', '#ff5d6c', '#fb923c', '#fde047'],
    },
  };

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawStar(ctx, x, y, outerR, innerR, points, rot, fill) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawSnowflake(ctx, x, y, r, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.1, r * 0.22);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      const cx = Math.cos(a) * r;
      const cy = Math.sin(a) * r;
      ctx.beginPath();
      ctx.moveTo(-cx, -cy);
      ctx.lineTo(cx, cy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawButterfly(ctx, x, y, size, rot, colorA, colorB, flap) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const wingScale = 0.55 + Math.abs(Math.sin(flap)) * 0.55;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * wingScale, 1);
      // Sayap atas
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(size * 1.15, -size * 1.15, size * 1.25, -size * 0.15);
      ctx.quadraticCurveTo(size * 0.7, size * 0.2, 0, 0);
      ctx.closePath();
      ctx.fillStyle = colorA;
      ctx.fill();
      // Sayap bawah
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(size * 0.95, size * 0.18, size * 0.75, size * 0.85);
      ctx.quadraticCurveTo(size * 0.25, size * 0.65, 0, 0);
      ctx.closePath();
      ctx.fillStyle = colorB;
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.2, size * 0.2), 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }

  function drawPetal(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.78, -size * 0.2, 0, size);
    ctx.quadraticCurveTo(-size * 0.78, -size * 0.2, 0, -size);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawCannon(ctx, id, cx, cy, angle, time, opts) {
    const th = THEMES[id] || THEMES.alkimia;
    const o = opts || {};
    const recoil = o.recoil || 0;
    const scale = o.scale || 1;
    const isRainbow = !!o.rainbow;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Aura dasar kuali
    const auraR = isRainbow ? 54 : 46;
    const aura = ctx.createRadialGradient(0, 4, 8, 0, 4, auraR);
    if (isRainbow) {
      aura.addColorStop(0, 'rgba(255, 240, 170, 0.58)');
      aura.addColorStop(0.55, 'rgba(130, 238, 255, 0.28)');
      aura.addColorStop(1, 'rgba(130, 238, 255, 0)');
    } else {
      aura.addColorStop(0, th.glow + '55');
      aura.addColorStop(1, th.glow + '00');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 4, auraR, 0, TAU);
    ctx.fill();

    // Ornamen belakang khusus per skin
    if (id === 'kupu') {
      const flap = Math.sin(time * 5.2) * 0.14;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 22, 6);
        ctx.rotate(side * (-0.22 + flap));
        ctx.scale(side, 1);
        const wg = ctx.createLinearGradient(0, -24, 34, 18);
        wg.addColorStop(0, 'rgba(244, 172, 255, 0.85)');
        wg.addColorStop(0.55, 'rgba(134, 245, 229, 0.65)');
        wg.addColorStop(1, 'rgba(180, 120, 255, 0.35)');
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(22, -30, 36, -6);
        ctx.quadraticCurveTo(26, 8, 0, 6);
        ctx.closePath();
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 235, 255, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(2, 6);
        ctx.quadraticCurveTo(24, 10, 22, 24);
        ctx.quadraticCurveTo(8, 22, 0, 10);
        ctx.closePath();
        ctx.fillStyle = 'rgba(126, 242, 223, 0.55)';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (id === 'es') {
      // Cincin beku berputar di sekitar kuali
      ctx.save();
      ctx.rotate(time * 0.9);
      ctx.strokeStyle = 'rgba(164, 238, 255, 0.68)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 2, 39, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        drawSnowflake(ctx, Math.cos(a) * 39, 2 + Math.sin(a) * 39, 4.4, time + i, '#dff8ff');
      }
      ctx.restore();
    } else if (id === 'surya') {
      // Sinar surya berputar di belakang kuali
      ctx.save();
      ctx.rotate(time * 0.55);
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12;
        const len = i % 2 === 0 ? 45 : 37;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.12) * 26, Math.sin(a - 0.12) * 26);
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.lineTo(Math.cos(a + 0.12) * 26, Math.sin(a + 0.12) * 26);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 214, 92, 0.72)' : 'rgba(255, 114, 92, 0.52)';
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Alkimia: cincin kuningan berukir + gelembung uap tipis
      ctx.strokeStyle = 'rgba(243, 198, 105, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 2, 36, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = time * 0.5 + (i * TAU) / 4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 36, 2 + Math.sin(a) * 36, 2.2, 0, TAU);
        ctx.fillStyle = '#6df2e2';
        ctx.fill();
      }
    }

    // Laras meriam yang berputar mengikuti sudut bidikan (angle = -PI/2 berarti ke atas)
    ctx.save();
    ctx.rotate(angle + Math.PI / 2);
    const kick = recoil * 7;

    // Silinder laras
    const bGrad = ctx.createLinearGradient(-15, -42, 15, -42);
    bGrad.addColorStop(0, th.barrelBot);
    bGrad.addColorStop(0.35, th.barrelTop);
    bGrad.addColorStop(0.65, th.rim);
    bGrad.addColorStop(1, th.barrelBot);
    drawRoundedRect(ctx, -14, -44 + kick, 28, 38, 7);
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.strokeStyle = th.rim;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Moncong lebar (cincin kuningan/kristal)
    drawRoundedRect(ctx, -18, -48 + kick, 36, 10, 5);
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.strokeStyle = '#ffffffaa';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Garis kilau laras
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-6, -37 + kick, 5, 24);

    // Panah petunjuk kecil di moncong
    ctx.beginPath();
    ctx.moveTo(0, -54 + kick);
    ctx.lineTo(5, -48 + kick);
    ctx.lineTo(-5, -48 + kick);
    ctx.closePath();
    ctx.fillStyle = th.secondary;
    ctx.fill();
    ctx.restore();

    // Badan kuali bagian depan
    const bowlGrad = ctx.createRadialGradient(-9, -6, 4, 0, 6, 32);
    bowlGrad.addColorStop(0, th.rim);
    bowlGrad.addColorStop(0.38, th.bowlTop);
    bowlGrad.addColorStop(1, th.bowlBot);
    ctx.beginPath();
    ctx.arc(0, 6, 29, 0, TAU);
    ctx.fillStyle = bowlGrad;
    ctx.fill();
    ctx.strokeStyle = th.rim;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Bibir kuali bawah & kaki kuningan
    ctx.beginPath();
    ctx.ellipse(0, 29, 24, 7, 0, 0, TAU);
    ctx.fillStyle = th.bowlBot;
    ctx.fill();
    ctx.strokeStyle = th.primary;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Emblem di dada kuali sesuai skin
    if (id === 'kupu') {
      drawButterfly(ctx, 0, 12, 9.5, 0, '#ffe4ff', '#7ef2df', time * 6);
    } else if (id === 'es') {
      drawSnowflake(ctx, 0, 12, 9, time * 0.8, '#e8fbff');
    } else if (id === 'surya') {
      drawStar(ctx, 0, 12, 10.5, 4.8, 5, time * 0.9, '#fff2a6');
      ctx.beginPath();
      ctx.arc(0, 12, 3.8, 0, TAU);
      ctx.fillStyle = '#ff3659';
      ctx.fill();
    } else {
      // Emblem alkimia: belah ketupat zamrud + cincin emas
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(8, 12);
      ctx.lineTo(0, 21);
      ctx.lineTo(-8, 12);
      ctx.closePath();
      ctx.fillStyle = '#4de8d6';
      ctx.fill();
      ctx.strokeStyle = '#fff1be';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawTrail(ctx, id, trail, r, color, time, opts) {
    if (!trail || trail.length < 2) return;
    const th = THEMES[id] || THEMES.alkimia;
    const isRainbow = opts && opts.rainbow;
    ctx.save();
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      const f = (i + 1) / trail.length;
      const rad = Math.max(1.5, r * (0.18 + f * 0.42));
      ctx.globalAlpha = f * 0.62;

      if (isRainbow) {
        const rbColors = ['#ff5c7a', '#fbbf24', '#34d399', '#38bdf8', '#c084fc'];
        drawStar(ctx, p.x, p.y, rad * 1.15, rad * 0.48, 4, time * 5 + i, rbColors[i % rbColors.length]);
      } else if (id === 'kupu') {
        if (i % 3 === 0) {
          drawButterfly(ctx, p.x, p.y, rad * 0.95, time + i, th.trail[0], th.trail[1], time * 12 + i);
        } else {
          drawPetal(ctx, p.x, p.y, rad * 0.85, time * 3 + i, th.trail[i % th.trail.length]);
        }
      } else if (id === 'es') {
        if (i % 2 === 0) {
          drawSnowflake(ctx, p.x, p.y, rad * 0.85, time * 2 + i, th.trail[i % th.trail.length]);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad * 0.68, 0, TAU);
          ctx.fillStyle = '#c4f4ff';
          ctx.fill();
        }
      } else if (id === 'surya') {
        drawStar(ctx, p.x, p.y, rad * 1.15, rad * 0.45, 5, time * 4 + i, th.trail[i % th.trail.length]);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 0.78, 0, TAU);
        ctx.fillStyle = i % 2 === 0 ? (color || th.trail[0]) : th.trail[i % th.trail.length];
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBubbleGlow(ctx, id, x, y, r, color, time, opts) {
    const th = THEMES[id] || THEMES.alkimia;
    const isRainbow = opts && opts.rainbow;
    ctx.save();
    ctx.translate(x, y);

    if (isRainbow) {
      ctx.strokeStyle = 'rgba(255, 245, 196, 0.88)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3.5 + Math.sin(time * 8) * 1.2, time * 2, time * 2 + Math.PI * 1.5);
      ctx.stroke();
    } else if (id === 'kupu') {
      ctx.strokeStyle = 'rgba(244, 178, 255, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, 0, TAU);
      ctx.stroke();
    } else if (id === 'es') {
      ctx.strokeStyle = 'rgba(176, 240, 255, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3.2, time * 2, time * 2 + Math.PI * 1.3);
      ctx.stroke();
    } else if (id === 'surya') {
      ctx.strokeStyle = 'rgba(255, 214, 92, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3.5, -time * 2.2, -time * 2.2 + Math.PI * 1.4);
      ctx.stroke();
    } else {
      ctx.strokeStyle = (color || th.glow) + '66';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.5, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPopEffect(ctx, id, p) {
    const th = THEMES[id] || THEMES.alkimia;
    const col = p.color || th.spark[0];
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'kupu') {
      if (p.kind === 'special') {
        drawButterfly(ctx, p.x, p.y, p.size * 1.45, p.rot || 0, '#f7b8ff', '#8df5e5', (p.age || 0) * 18);
      } else {
        drawPetal(ctx, p.x, p.y, p.size * 1.25, p.rot || 0, col);
      }
    } else if (id === 'es') {
      drawSnowflake(ctx, p.x, p.y, p.size * 1.3, p.rot || 0, p.kind === 'special' ? '#ffffff' : col);
    } else if (id === 'surya') {
      drawStar(ctx, p.x, p.y, p.size * 1.45, p.size * 0.56, 5, p.rot || 0, p.kind === 'special' ? '#ffd152' : col);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.32, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMiniPotion(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.12, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.32, color);
    g.addColorStop(1, '#0c1f2e');
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.24, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();
  }

  function preview(ctx, w, h, id, time) {
    const th = THEMES[id] || THEMES.alkimia;
    const t = time || 0;
    ctx.save();

    // Latar rumah kaca alkimia mini
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Lengkung jendela rumah kaca di latar
    ctx.strokeStyle = th.primary + '44';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.54, Math.min(w, h) * 0.44, Math.PI, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.1);
    ctx.lineTo(w * 0.5, h * 0.55);
    ctx.stroke();

    // Deretan gelembung hex di atas
    const br = Math.max(8, Math.min(w, h) * 0.072);
    const cols = 5;
    const startX = w / 2 - ((cols - 1) * br * 2.02) / 2;
    for (let row = 0; row < 2; row++) {
      const count = row === 0 ? cols : cols - 1;
      for (let col = 0; col < count; col++) {
        const bx = startX + col * br * 2.02 + (row === 1 ? br * 1.01 : 0);
        const by = h * 0.18 + row * br * 1.72;
        const c = th.previewColors[(row * 3 + col) % th.previewColors.length];
        drawMiniPotion(ctx, bx, by, br * 0.92, c);
      }
    }

    // Sudut bidikan berayun lembut + peluru melesat dengan jejak
    const aim = -Math.PI / 2 + Math.sin(t * 1.9) * 0.42;
    const cx = w * 0.5;
    const cy = h * 0.84;

    // Garis bidik putus-putus mini
    ctx.save();
    ctx.strokeStyle = th.secondary + '88';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx + Math.cos(aim) * h * 0.45, cy - 12 + Math.sin(aim) * h * 0.45);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Peluru meluncur di sepanjang arah bidik
    const prog = (t * 0.75) % 1;
    const dist = 20 + prog * (h * 0.42);
    const px = cx + Math.cos(aim) * dist;
    const py = cy - 8 + Math.sin(aim) * dist;
    const trail = [];
    for (let i = 6; i >= 1; i--) {
      const d = Math.max(10, dist - i * 6.5);
      trail.push({ x: cx + Math.cos(aim) * d, y: cy - 8 + Math.sin(aim) * d });
    }
    drawTrail(ctx, id, trail, br * 0.88, th.secondary, t, {});
    drawBubbleGlow(ctx, id, px, py, br * 0.85, th.primary, t, {});
    drawMiniPotion(ctx, px, py, br * 0.82, th.previewColors[1]);

    // Partikel khas tiap skin di pratinjau
    if (id === 'kupu') {
      drawButterfly(ctx, w * 0.18, h * 0.46 + Math.sin(t * 3) * 6, 8, -0.2, '#f7b8ff', '#8df5e5', t * 10);
      drawButterfly(ctx, w * 0.82, h * 0.42 + Math.cos(t * 2.6) * 6, 7.5, 0.25, '#ffd994', '#f7b8ff', t * 11 + 1);
    } else if (id === 'es') {
      for (let i = 0; i < 6; i++) {
        const sx = ((i * 0.23 + 0.1) % 1) * w;
        const sy = ((i * 0.31 + t * 0.12) % 1) * h;
        drawSnowflake(ctx, sx, sy, 4.5, t + i, '#d8f6ff');
      }
    } else if (id === 'surya') {
      for (let i = 0; i < 6; i++) {
        const sx = ((i * 0.19 + 0.12) % 1) * w;
        const sy = h * 0.35 + Math.sin(t * 2.5 + i * 1.4) * (h * 0.18);
        drawStar(ctx, sx, sy, 4.5, 1.9, 5, t * 2 + i, i % 2 ? '#ffd152' : '#ff6473');
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const sx = w * (0.14 + i * 0.18);
        const sy = h * 0.62 - ((t * 18 + i * 13) % (h * 0.34));
        ctx.beginPath();
        ctx.arc(sx, sy, 2.4, 0, TAU);
        ctx.fillStyle = i % 2 ? '#6df2e2aa' : '#ffd978aa';
        ctx.fill();
      }
    }

    // Kuali meriam khas skin
    drawCannon(ctx, id, cx, cy, aim, t, { scale: Math.min(w, h) / 215, recoil: 0 });

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const th = THEMES[id];
    data[id] = {
      id,
      color: th.primary,
      secondary: th.secondary,
      sparkColors: th.spark,
      drawCannon: (ctx, cx, cy, angle, time, opts) => drawCannon(ctx, id, cx, cy, angle, time, opts),
      drawTrail: (ctx, trail, r, color, time, opts) => drawTrail(ctx, id, trail, r, color, time, opts),
      drawBubbleGlow: (ctx, x, y, r, color, time, opts) => drawBubbleGlow(ctx, id, x, y, r, color, time, opts),
      drawPopEffect: (ctx, p) => drawPopEffect(ctx, id, p),
    };
  }

  skins.define('gelembung-sihir', data, preview);
})();
