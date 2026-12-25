/* Panah Angin • 4 skin busur & panah animatif (bambu, daun, petir, phoenix).
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    bambu: {
      bgTop: '#fbead2',
      bgMid: '#f3cfa4',
      bgBot: '#d99e6b',
      bowMain: '#7da852',
      bowLight: '#c8db84',
      bowDark: '#3f5f2c',
      grip: '#a84227',
      string: '#f8ebd2',
      shaft: '#d4b46a',
      shaftDark: '#8b6830',
      fletchA: '#c93c2b',
      fletchB: '#f7ead4',
      tip: '#46525c',
      tipShine: '#dce6ee',
      glow: '#d8b468',
      spark: ['#f6d482', '#9ec76d', '#fff6e0'],
    },
    daun: {
      bgTop: '#fce1c4',
      bgMid: '#eeab7e',
      bgBot: '#b85a3a',
      bowMain: '#b84326',
      bowLight: '#f29452',
      bowDark: '#5e1d11',
      grip: '#3d2219',
      string: '#ffdfc2',
      shaft: '#8c3b23',
      shaftDark: '#4d1b0e',
      fletchA: '#e04224',
      fletchB: '#f5a638',
      tip: '#e08b3e',
      tipShine: '#ffe5b8',
      glow: '#eb6c34',
      spark: ['#e64527', '#f59f35', '#ffd880'],
    },
    petir: {
      bgTop: '#f2e4cf',
      bgMid: '#b5c8d8',
      bgBot: '#465f7a',
      bowMain: '#2874c7',
      bowLight: '#7ae8ff',
      bowDark: '#122c54',
      grip: '#f0c43c',
      string: '#9bf2ff',
      shaft: '#264b7d',
      shaftDark: '#102445',
      fletchA: '#ffe44d',
      fletchB: '#52e0ff',
      tip: '#70f2ff',
      tipShine: '#ffffff',
      glow: '#ffe44d',
      spark: ['#ffe95c', '#5ce2ff', '#ffffff'],
    },
    phoenix: {
      bgTop: '#fde3c0',
      bgMid: '#f2a460',
      bgBot: '#94311e',
      bowMain: '#e8a229',
      bowLight: '#fff099',
      bowDark: '#8c2b12',
      grip: '#b81d2c',
      string: '#ffe794',
      shaft: '#e69b27',
      shaftDark: '#993414',
      fletchA: '#ff4b26',
      fletchB: '#ffe266',
      tip: '#ffdf66',
      tipShine: '#fffbe0',
      glow: '#ff8a24',
      spark: ['#fff08a', '#ff7b26', '#ff3326'],
    },
  };

  function drawMapleLeaf(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.15);
    ctx.lineTo(size * 0.34, -size * 0.38);
    ctx.lineTo(size * 0.98, -size * 0.45);
    ctx.lineTo(size * 0.52, size * 0.12);
    ctx.lineTo(size * 0.72, size * 0.72);
    ctx.lineTo(0, size * 0.45);
    ctx.lineTo(-size * 0.72, size * 0.72);
    ctx.lineTo(-size * 0.52, size * 0.12);
    ctx.lineTo(-size * 0.98, -size * 0.45);
    ctx.lineTo(-size * 0.34, -size * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFlame(ctx, x, y, size, rot, outerCol, innerCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = outerCol;
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.25);
    ctx.quadraticCurveTo(size * 0.8, -size * 0.2, 0, size * 0.9);
    ctx.quadraticCurveTo(-size * 0.8, -size * 0.2, 0, -size * 1.25);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = innerCol;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.65);
    ctx.quadraticCurveTo(size * 0.38, -size * 0.05, 0, size * 0.5);
    ctx.quadraticCurveTo(-size * 0.38, -size * 0.05, 0, -size * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawLightning(ctx, x1, y1, x2, y2, seed, amp, color, width) {
    const segs = 5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const mx = x1 + (x2 - x1) * f;
      const my = y1 + (y2 - y1) * f;
      const nx = -(y2 - y1);
      const ny = x2 - x1;
      const len = Math.hypot(nx, ny) || 1;
      const jitter = (Math.sin(seed * 19.3 + i * 7.7) + Math.cos(seed * 11.1 - i * 5.3) * 0.5) * amp;
      ctx.lineTo(mx + (nx / len) * jitter, my + (ny / len) * jitter);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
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

  /* Gambar panah: (x, y) adalah ujung mata panah, mengarah ke `angle`. */
  function drawArrow(ctx, id, x, y, angle, time, opts) {
    const th = THEMES[id] || THEMES.bambu;
    const o = opts || {};
    const len = o.len || 38;
    const t = time || 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Aura halus untuk Panah Belah atau skin khusus
    if (o.split || id === 'petir' || id === 'phoenix') {
      const auraR = o.split ? 14 : 11;
      const aura = ctx.createRadialGradient(-4, 0, 1, -4, 0, auraR);
      const glowHex = o.split ? '#ffd954' : th.glow;
      aura.addColorStop(0, glowHex + 'cc');
      aura.addColorStop(1, glowHex + '00');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(-4, 0, auraR, 0, TAU);
      ctx.fill();
    }

    // Bulu ekor (fletching) di bagian belakang (-len .. -len+12)
    const tailX = -len;
    if (id === 'phoenix') {
      drawFlame(ctx, tailX + 5, -4, 6.2, -Math.PI * 0.62 + Math.sin(t * 22) * 0.14, '#ff4520', '#ffe86e');
      drawFlame(ctx, tailX + 5, 4, 6.2, -Math.PI * 0.38 - Math.sin(t * 22) * 0.14, '#ff4520', '#ffe86e');
      drawFlame(ctx, tailX + 1, 0, 5.5, -Math.PI * 0.5, '#ff9d24', '#fff6b0');
    } else if (id === 'daun') {
      drawMapleLeaf(ctx, tailX + 5, -4.5, 4.6, -0.45, th.fletchA);
      drawMapleLeaf(ctx, tailX + 5, 4.5, 4.6, 0.45, th.fletchB);
    } else if (id === 'petir') {
      ctx.fillStyle = th.fletchA;
      ctx.beginPath();
      ctx.moveTo(tailX + 11, -1.5);
      ctx.lineTo(tailX + 3, -7);
      ctx.lineTo(tailX + 6, -3.5);
      ctx.lineTo(tailX - 2, -6.5);
      ctx.lineTo(tailX + 2, -1.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = th.fletchB;
      ctx.beginPath();
      ctx.moveTo(tailX + 11, 1.5);
      ctx.lineTo(tailX + 3, 7);
      ctx.lineTo(tailX + 6, 3.5);
      ctx.lineTo(tailX - 2, 6.5);
      ctx.lineTo(tailX + 2, 1.5);
      ctx.closePath();
      ctx.fill();
    } else {
      // Bambu klasik — bulu miring merah & krem
      ctx.fillStyle = th.fletchA;
      ctx.beginPath();
      ctx.moveTo(tailX + 11, -1.5);
      ctx.lineTo(tailX + 3, -6.5);
      ctx.lineTo(tailX - 1, -6.5);
      ctx.lineTo(tailX + 3, -1.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = th.fletchB;
      ctx.beginPath();
      ctx.moveTo(tailX + 11, 1.5);
      ctx.lineTo(tailX + 3, 6.5);
      ctx.lineTo(tailX - 1, 6.5);
      ctx.lineTo(tailX + 3, 1.5);
      ctx.closePath();
      ctx.fill();
    }

    // Batang panah
    ctx.strokeStyle = th.shaftDark;
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX + 1, 0);
    ctx.lineTo(-6, 0);
    ctx.stroke();

    ctx.strokeStyle = th.shaft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tailX + 2, -0.4);
    ctx.lineTo(-6, -0.4);
    ctx.stroke();

    // Ruas bambu atau cincin emas pada batang
    if (id === 'bambu') {
      ctx.strokeStyle = '#6e4e22';
      ctx.lineWidth = 1.4;
      for (const rx of [-26, -15]) {
        ctx.beginPath();
        ctx.moveTo(rx, -2);
        ctx.lineTo(rx, 2);
        ctx.stroke();
      }
    } else if (id === 'phoenix') {
      ctx.strokeStyle = '#fff29c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-12, -2);
      ctx.lineTo(-12, 2);
      ctx.stroke();
    }

    // Mata panah tajam di ujung (0, 0)
    ctx.fillStyle = o.split ? '#ffe066' : th.tip;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(-9, -4.6);
    ctx.lineTo(-6.5, 0);
    ctx.lineTo(-9, 4.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = th.tipShine;
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(-7.5, -2.5);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();

    // Kilatan listrik khusus skin petir di ujung panah
    if (id === 'petir') {
      const tick = Math.floor(t * 20);
      drawLightning(ctx, -16, -2.5, 1, 0, tick, 2.8, '#ffe95c', 1.4);
      drawLightning(ctx, -12, 2.5, 1, 0, tick + 5, 2.4, '#7af0ff', 1.1);
    }

    // Pijar bara di ujung panah phoenix
    if (id === 'phoenix') {
      drawStar(ctx, -2, 0, 5.2 + Math.sin(t * 18) * 1.1, 2.1, 4, t * 5, '#fff6b0');
    }

    ctx.restore();
  }

  /* Gambar busur melengkung sesuai `pull` (0..1) di (x, y) menghadap `angle`. */
  function drawBow(ctx, id, x, y, angle, pull, time, opts) {
    const th = THEMES[id] || THEMES.bambu;
    const o = opts || {};
    const t = time || 0;
    const p = Math.max(0, Math.min(1, pull || 0));

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const tipX = 12 - p * 8;
    const tipY = 34 - p * 3.5;
    const midX = 24 - p * 2.5;
    const nockX = -2 - p * 22;

    // Aura halus saat menarik penuh atau Panah Belah aktif
    if (p > 0.1 || o.splitArmed) {
      const glowR = 26 + p * 18;
      const aura = ctx.createRadialGradient(8, 0, 4, 8, 0, glowR);
      const col = o.splitArmed ? '#ffcf48' : th.glow;
      aura.addColorStop(0, col + (o.splitArmed ? '66' : '40'));
      aura.addColorStop(1, col + '00');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(8, 0, glowR, 0, TAU);
      ctx.fill();
    }

    // Tali busur
    ctx.strokeStyle = th.string;
    ctx.lineWidth = id === 'petir' ? 2.1 : 1.8;
    ctx.beginPath();
    ctx.moveTo(tipX, -tipY);
    ctx.lineTo(nockX, 0);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Efek petir pada tali busur halilintar
    if (id === 'petir') {
      const tick = Math.floor(t * 18);
      drawLightning(ctx, tipX, -tipY, nockX, 0, tick, 3.2, '#ffe866', 1.3);
      drawLightning(ctx, nockX, 0, tipX, tipY, tick + 4, 3.2, '#70eeff', 1.3);
    }

    // Batang busur luar (bayangan/tepi)
    ctx.strokeStyle = th.bowDark;
    ctx.lineWidth = 7.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tipX, -tipY);
    ctx.quadraticCurveTo(midX + 6, -tipY * 0.45, midX, 0);
    ctx.quadraticCurveTo(midX + 6, tipY * 0.45, tipX, tipY);
    ctx.stroke();

    // Batang busur utama
    ctx.strokeStyle = th.bowMain;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(tipX, -tipY);
    ctx.quadraticCurveTo(midX + 6, -tipY * 0.45, midX, 0);
    ctx.quadraticCurveTo(midX + 6, tipY * 0.45, tipX, tipY);
    ctx.stroke();

    // Kilau sisi depan batang busur
    ctx.strokeStyle = th.bowLight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tipX + 1, -tipY + 3);
    ctx.quadraticCurveTo(midX + 6.5, -tipY * 0.45, midX + 1, 0);
    ctx.quadraticCurveTo(midX + 6.5, tipY * 0.45, tipX + 1, tipY - 3);
    ctx.stroke();

    // Detail khas masing-masing skin di busur
    if (id === 'bambu') {
      // Ruas bambu pada kedua lengan busur
      ctx.strokeStyle = '#2d471d';
      ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(midX - 1, s * 14);
        ctx.lineTo(midX + 4, s * 15);
        ctx.moveTo(tipX + 3, s * 25);
        ctx.lineTo(tipX + 8, s * 26);
        ctx.stroke();
      }
      // Daun bambu mungil di ujung atas
      ctx.fillStyle = '#5c9646';
      ctx.beginPath();
      ctx.ellipse(tipX - 3, -tipY - 3, 6, 2.2, -0.5, 0, TAU);
      ctx.fill();
    } else if (id === 'daun') {
      // Hiasan daun maple di kedua ujung busur
      drawMapleLeaf(ctx, tipX + 1, -tipY - 1, 6.2, -0.5 + Math.sin(t * 3) * 0.12, '#e64222');
      drawMapleLeaf(ctx, tipX + 1, tipY + 1, 6.2, 0.5 - Math.sin(t * 3) * 0.12, '#f59c34');
      drawMapleLeaf(ctx, midX + 2, 0, 4.8, 0.2, '#ffd670');
    } else if (id === 'petir') {
      // Kumparan tesla emas di ujung busur
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#ffe04d';
        ctx.strokeStyle = '#153263';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(tipX, s * tipY, 4.8, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    } else if (id === 'phoenix') {
      // Lidah api emas menari di ujung busur + permata delima
      drawFlame(ctx, tipX + 2, -tipY - 2, 7.2, -0.35 + Math.sin(t * 10) * 0.18, '#ff4d24', '#fff08a');
      drawFlame(ctx, tipX + 2, tipY + 2, 7.2, Math.PI + 0.35 - Math.sin(t * 10) * 0.18, '#ff4d24', '#fff08a');
      // Permata delima di tengah pegangan
      ctx.fillStyle = '#ff2644';
      ctx.strokeStyle = '#fff5b8';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(midX + 5, 0);
      ctx.lineTo(midX + 1, -4.5);
      ctx.lineTo(midX - 3, 0);
      ctx.lineTo(midX + 1, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Pegangan busur (grip)
    ctx.strokeStyle = th.grip;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(midX, -7);
    ctx.lineTo(midX, 7);
    ctx.stroke();

    // Panah terpasang di busur saat siap tembak
    if (o.readyArrow) {
      const arrowTipX = nockX + 38;
      if (o.splitArmed) {
        drawArrow(ctx, id, arrowTipX - 2, -5, -0.085, t, { len: 36, split: true });
        drawArrow(ctx, id, arrowTipX - 2, 5, 0.085, t, { len: 36, split: true });
        drawArrow(ctx, id, arrowTipX, 0, 0, t, { len: 38, split: true });
      } else {
        drawArrow(ctx, id, arrowTipX, 0, 0, t, { len: 38 });
      }
    }

    ctx.restore();
  }

  /* Gambar jejak panah di udara */
  function drawTrail(ctx, id, trail, time, opts) {
    if (!trail || trail.length < 2) return;
    const t = time || 0;
    const isSplit = opts && opts.split;
    ctx.save();

    if (id === 'bambu') {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const f = i / trail.length;
        ctx.strokeStyle = isSplit ? 'rgba(255, 214, 92, ' + (f * 0.72) + ')' : 'rgba(255, 248, 230, ' + (f * 0.56) + ')';
        ctx.lineWidth = 1.2 + f * 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    } else if (id === 'daun') {
      // Pita jingga halus + daun maple gugur
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const f = i / trail.length;
        ctx.strokeStyle = 'rgba(235, 108, 48, ' + (f * 0.42) + ')';
        ctx.lineWidth = 1 + f * 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (i % 2 === 0) {
          ctx.globalAlpha = f * 0.85;
          drawMapleLeaf(ctx, b.x, b.y + Math.sin(t * 6 + i) * 2.5, 3.2 + f * 2.4, t * 4 + i * 0.9, i % 4 === 0 ? '#e64224' : '#f5a136');
        }
      }
    } else if (id === 'petir') {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const f = i / trail.length;
        const jitter = Math.sin(t * 28 + i * 5.2) * 3.5 * f;
        ctx.strokeStyle = i % 2 ? 'rgba(255, 233, 92, ' + (f * 0.85) + ')' : 'rgba(84, 224, 255, ' + (f * 0.8) + ')';
        ctx.lineWidth = 1.4 + f * 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + jitter);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    } else {
      // Phoenix: ekor bara & bulu api emas
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1];
        const b = trail[i];
        const f = i / trail.length;
        ctx.strokeStyle = 'rgba(255, 148, 38, ' + (f * 0.65) + ')';
        ctx.lineWidth = 1.8 + f * 3.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (i % 2 === 0) {
          ctx.globalAlpha = f * 0.9;
          drawFlame(ctx, b.x, b.y, 3 + f * 3.5, t * 5 + i, '#ff4d24', '#fff08a');
        }
      }
    }

    ctx.restore();
  }

  /* Gambar partikel percikan khas tiap skin */
  function drawSpark(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'daun') {
      drawMapleLeaf(ctx, p.x, p.y, p.size * 1.15, p.rot || 0, p.color);
    } else if (id === 'petir') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(p.x - p.size, p.y - p.size * 0.5);
      ctx.lineTo(p.x, p.y + p.size * 0.4);
      ctx.lineTo(p.x + p.size, p.y - p.size * 0.6);
      ctx.stroke();
    } else if (id === 'phoenix') {
      drawStar(ctx, p.x, p.y, p.size * 1.4, p.size * 0.5, 4, p.rot || 0, p.color);
    } else {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.8, -p.size * 0.35, p.size * 1.6, p.size * 0.7);
    }
    ctx.restore();
  }

  /* Preview kartu toko untuk masing-masing skin */
  function preview(ctx, w, h, id, time) {
    const th = THEMES[id] || THEMES.bambu;
    const t = time || 0;
    ctx.save();

    // Langit musim gugur sesuai nuansa skin
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, th.bgTop);
    sky.addColorStop(0.6, th.bgMid);
    sky.addColorStop(1, th.bgBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Matahari sore lembut
    ctx.fillStyle = 'rgba(255, 245, 214, 0.58)';
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.28, Math.min(w, h) * 0.16, 0, TAU);
    ctx.fill();

    // Siluet bambu latar
    ctx.fillStyle = 'rgba(64, 58, 36, 0.24)';
    for (let i = 0; i < 4; i++) {
      const bx = w * (0.1 + i * 0.28);
      ctx.fillRect(bx, 0, 5, h);
    }

    // Sasaran jerami mini di kanan
    const tx = w * 0.82;
    const ty = h * 0.52;
    const tr = Math.min(w, h) * 0.17;
    const rings = [
      [tr, '#f7ebd2'],
      [tr * 0.74, '#c93c2b'],
      [tr * 0.48, '#f7ebd2'],
      [tr * 0.26, '#f2b830'],
    ];
    for (const [rr, col] of rings) {
      ctx.beginPath();
      ctx.arc(tx, ty, rr, 0, TAU);
      ctx.fillStyle = col;
      ctx.fill();
    }
    ctx.strokeStyle = '#6b4226';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(tx, ty, tr, 0, TAU);
    ctx.stroke();

    // Busur di kiri yang menarik & melepas secara periodik
    const cycle = (t * 0.85) % 1;
    const pull = cycle < 0.45 ? cycle / 0.45 : Math.max(0, 1 - (cycle - 0.45) * 6);
    drawBow(ctx, id, w * 0.22, h * 0.6, -0.18, pull, t, { readyArrow: cycle < 0.45 });

    // Panah meluncur dari busur menuju sasaran + jejak khas skin
    const fly = (t * 0.85 + 0.55) % 1;
    const ax = w * (0.28 + fly * 0.5);
    const ay = h * (0.58 - Math.sin(fly * Math.PI) * 0.22);
    const trail = [];
    for (let i = 6; i >= 0; i--) {
      const ff = Math.max(0, fly - i * 0.045);
      trail.push({
        x: w * (0.28 + ff * 0.5),
        y: h * (0.58 - Math.sin(ff * Math.PI) * 0.22),
      });
    }
    const ang = Math.atan2(
      h * (0.58 - Math.sin(Math.min(1, fly + 0.02) * Math.PI) * 0.22) - ay,
      w * 0.01
    );
    drawTrail(ctx, id, trail, t, {});
    drawArrow(ctx, id, ax, ay, ang, t, { len: 30 });

    // Dekorasi unik per skin di preview
    if (id === 'daun') {
      for (let i = 0; i < 4; i++) {
        const lx = ((i * 0.27 + t * 0.14) % 1) * w;
        const ly = ((i * 0.31 + t * 0.08) % 0.85) * h;
        drawMapleLeaf(ctx, lx, ly, 4.5, t * 2 + i, i % 2 ? '#e64222' : '#f5a236');
      }
    } else if (id === 'petir') {
      drawLightning(ctx, w * 0.34, h * 0.24, w * 0.68, h * 0.2, Math.floor(t * 14), 5, '#ffe86688', 1.4);
    } else if (id === 'phoenix') {
      for (let i = 0; i < 5; i++) {
        const sx = w * (0.35 + ((i * 0.14 + t * 0.12) % 0.5));
        const sy = h * (0.24 + Math.sin(t * 3 + i * 1.4) * 0.16);
        drawStar(ctx, sx, sy, 3.6, 1.4, 4, t * 3 + i, i % 2 ? '#fff28c' : '#ff6c24');
      }
    } else {
      // Daun bambu melayang lembut
      ctx.fillStyle = '#5c964688';
      for (let i = 0; i < 3; i++) {
        const lx = ((i * 0.35 + t * 0.1) % 1) * w;
        const ly = h * (0.2 + i * 0.18 + Math.sin(t * 2 + i) * 0.05);
        ctx.beginPath();
        ctx.ellipse(lx, ly, 5.5, 2, 0.3 + Math.sin(t + i) * 0.3, 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const th = THEMES[id];
    data[id] = {
      id,
      color: th.bowMain,
      secondary: th.bowLight,
      sparkColors: th.spark,
      drawBow: (ctx, x, y, angle, pull, time, opts) => drawBow(ctx, id, x, y, angle, pull, time, opts),
      drawArrow: (ctx, x, y, angle, time, opts) => drawArrow(ctx, id, x, y, angle, time, opts),
      drawTrail: (ctx, trail, time, opts) => drawTrail(ctx, id, trail, time, opts),
      drawSpark: (ctx, p) => drawSpark(ctx, id, p),
    };
  }

  skins.define('panah-angin', data, preview);
})();
