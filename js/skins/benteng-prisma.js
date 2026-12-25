/* Benteng Prisma • 4 skin pelontar & bola kristal kaca patri.
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    neon: {
      bgTop: '#0d0824',
      bgMid: '#23104c',
      bgBot: '#091a36',
      primary: '#32f5ff',
      secondary: '#ff4fd8',
      core: '#ffffff',
      dark: '#140c34',
      glow: '#32f5ff',
      trail: ['#32f5ff', '#b56bff', '#ff4fd8'],
      spark: ['#70f7ff', '#ff70e4', '#ffffff'],
      brickColors: ['#ff4fd8', '#32f5ff', '#a855f7', '#ffd452'],
    },
    sakura: {
      bgTop: '#1f0d24',
      bgMid: '#4a1b3d',
      bgBot: '#210e2b',
      primary: '#ff96c5',
      secondary: '#fff0f7',
      core: '#fff7fb',
      dark: '#4d1438',
      glow: '#ff7db8',
      trail: ['#ffd1e6', '#ff8bc0', '#ff5da2'],
      spark: ['#fff0f7', '#ff9ec9', '#ffd480'],
      brickColors: ['#ff8bc0', '#ffc4df', '#e55c9c', '#ffd699'],
    },
    petir: {
      bgTop: '#071229',
      bgMid: '#132d5e',
      bgBot: '#081833',
      primary: '#38c8ff',
      secondary: '#ffe44d',
      core: '#f5fdff',
      dark: '#0c2047',
      glow: '#ffe44d',
      trail: ['#ffe44d', '#5cd6ff', '#2b7bff'],
      spark: ['#fff49c', '#ffe44d', '#6be0ff'],
      brickColors: ['#38c8ff', '#ffe44d', '#4f7cff', '#7ff5ff'],
    },
    surya: {
      bgTop: '#240b16',
      bgMid: '#521b18',
      bgBot: '#1c0a12',
      primary: '#ffd152',
      secondary: '#ff3b5c',
      core: '#fff6cc',
      dark: '#4f1812',
      glow: '#ffb830',
      trail: ['#fff099', '#ffb830', '#ff3b5c'],
      spark: ['#fff4b8', '#ffc43d', '#ff5270'],
      brickColors: ['#ffd152', '#ff526b', '#ff9838', '#ffe88a'],
    },
  };

  function roundedRectPath(ctx, x, y, w, h, r) {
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

  function drawPetal(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.85, -size * 0.25, 0, size);
    ctx.quadraticCurveTo(-size * 0.85, -size * 0.25, 0, -size);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawBlossom(ctx, x, y, size, rot, color, centerColor) {
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * TAU) / 5;
      drawPetal(ctx, x + Math.cos(a) * size * 0.55, y + Math.sin(a) * size * 0.55, size * 0.62, a + Math.PI / 2, color);
    }
    ctx.beginPath();
    ctx.arc(x, y, size * 0.34, 0, TAU);
    ctx.fillStyle = centerColor;
    ctx.fill();
  }

  function drawLightningArc(ctx, x1, y1, x2, y2, seed, amp, color, width) {
    const segs = 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const jitter = Math.sin(seed * 17.3 + i * 9.1) * amp + Math.cos(seed * 29.7 - i * 4.3) * amp * 0.5;
      ctx.lineTo(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f + jitter);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function drawPaddle(ctx, id, cx, cy, w, h, time, opts) {
    const th = THEMES[id] || THEMES.neon;
    const o = opts || {};
    const recoil = o.recoil || 0;
    const x = cx - w / 2;
    const y = cy - h / 2 + recoil * 3;
    const r = h * 0.48;

    ctx.save();

    // Aura di belakang pelontar
    const aura = ctx.createRadialGradient(cx, cy + recoil * 3, h * 0.4, cx, cy + recoil * 3, w * 0.68);
    aura.addColorStop(0, th.glow + '55');
    aura.addColorStop(1, th.glow + '00');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(cx, cy + recoil * 3, w * 0.64, h * 1.45, 0, 0, TAU);
    ctx.fill();

    // Efek magnet bila aktif
    if (o.magnet) {
      ctx.save();
      ctx.strokeStyle = '#d094ff';
      ctx.lineWidth = 2;
      const pulse = (Math.sin(time * 8) + 1) * 0.5;
      ctx.globalAlpha = 0.45 + pulse * 0.45;
      ctx.beginPath();
      ctx.ellipse(cx, y - 3, w * 0.44, 6 + pulse * 3, 0, Math.PI, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Meriam laser di ujung pelontar bila aktif
    if (o.laser) {
      for (const side of [-1, 1]) {
        const lx = cx + side * (w * 0.41);
        ctx.fillStyle = '#24144a';
        ctx.strokeStyle = '#ff6be0';
        ctx.lineWidth = 1.6;
        roundedRectPath(ctx, lx - 4, y - 10, 8, 12, 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(lx, y - 9, 2.5, 0, TAU);
        ctx.fillStyle = '#70f7ff';
        ctx.fill();
      }
    }

    // Badan utama sesuai skin
    if (id === 'neon') {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#32f5ff');
      grad.addColorStop(0.5, '#7c3aed');
      grad.addColorStop(1, '#ff4fd8');
      roundedRectPath(ctx, x, y, w, h, r);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#d9fcff';
      ctx.stroke();

      // Faset kaca patri diagonal
      ctx.save();
      roundedRectPath(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(2, r - 2));
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(x + 8, y);
      ctx.lineTo(x + w - 8, y);
      ctx.lineTo(x + w - 18, y + h * 0.48);
      ctx.lineTo(x + 18, y + h * 0.48);
      ctx.closePath();
      ctx.fill();

      // Garis faset prisma
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.2;
      for (let i = -2; i <= 2; i++) {
        const fx = cx + i * (w * 0.17);
        ctx.beginPath();
        ctx.moveTo(fx - 6, y);
        ctx.lineTo(fx + 6, y + h);
        ctx.stroke();
      }
      ctx.restore();

      // Inti berlian tengah
      drawStar(ctx, cx, y + h / 2, h * 0.45, h * 0.2, 4, time * 1.4, '#ffffff');
    } else if (id === 'sakura') {
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#fff4f9');
      grad.addColorStop(0.52, '#ff99c8');
      grad.addColorStop(1, '#c9387a');
      roundedRectPath(ctx, x, y, w, h, r);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffe5f2';
      ctx.stroke();

      // Garis emas tipis melengkung
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + 14, y + h * 0.55);
      ctx.quadraticCurveTo(cx, y + 2, x + w - 14, y + h * 0.55);
      ctx.stroke();

      // Bunga sakura di kiri, tengah, kanan
      drawBlossom(ctx, x + 13, y + h / 2, 5.2, time * 0.7, '#ffe8f3', '#ffd46b');
      drawBlossom(ctx, x + w - 13, y + h / 2, 5.2, -time * 0.7, '#ffe8f3', '#ffd46b');
      drawBlossom(ctx, cx, y + h / 2, 6.2, time * 0.5, '#ffffff', '#ff5da2');

      // Kelopak melayang di sekitar pelontar
      for (let i = 0; i < 4; i++) {
        const phase = (time * 0.65 + i * 0.25) % 1;
        const px = cx + Math.sin(time * 2.1 + i * 2.2) * (w * 0.48);
        const py = y - 3 - phase * 18;
        ctx.save();
        ctx.globalAlpha = (1 - phase) * 0.85;
        drawPetal(ctx, px, py, 3.6, time * 2.5 + i, i % 2 ? '#ffd1e6' : '#ff8bc0');
        ctx.restore();
      }
    } else if (id === 'petir') {
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#72e3ff');
      grad.addColorStop(0.45, '#1d5fd6');
      grad.addColorStop(1, '#0c235c');
      roundedRectPath(ctx, x + 6, y + 1, w - 12, h - 2, r * 0.65);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#8ef0ff';
      ctx.stroke();

      // Dua kumparan tesla di ujung pelontar
      for (const side of [-1, 1]) {
        const tx = side < 0 ? x + 7 : x + w - 7;
        ctx.fillStyle = '#ffe052';
        ctx.strokeStyle = '#1b2b59';
        ctx.lineWidth = 1.5;
        roundedRectPath(ctx, tx - 7, y - 2, 14, h + 4, 4);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#b86e00';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tx - 5, y + h * 0.33);
        ctx.lineTo(tx + 5, y + h * 0.33);
        ctx.moveTo(tx - 5, y + h * 0.67);
        ctx.lineTo(tx + 5, y + h * 0.67);
        ctx.stroke();
      }

      // Busur listrik berderak melompat di sepanjang palang
      const tick = Math.floor(time * 18);
      drawLightningArc(ctx, x + 11, y + h * 0.38, x + w - 11, y + h * 0.38, tick, 4.5, '#ffe866', 2.2);
      drawLightningArc(ctx, x + 11, y + h * 0.42, x + w - 11, y + h * 0.42, tick + 7, 3.2, '#ffffff', 1.1);
    } else {
      // Surya — Cakram Emas berukir dengan ruby di tengah
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#ffae2b');
      grad.addColorStop(0.3, '#fff099');
      grad.addColorStop(0.5, '#ffd152');
      grad.addColorStop(0.7, '#fff099');
      grad.addColorStop(1, '#d97706');
      roundedRectPath(ctx, x, y, w, h, r);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff5c2';
      ctx.stroke();

      // Ukiran sinar surya simetris
      ctx.strokeStyle = '#99340e';
      ctx.lineWidth = 1.4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 12, y + h * 0.5);
        ctx.lineTo(cx + side * (w * 0.43), y + h * 0.25);
        ctx.moveTo(cx + side * 12, y + h * 0.5);
        ctx.lineTo(cx + side * (w * 0.43), y + h * 0.75);
        ctx.stroke();
      }

      // Permata ruby pusat + cincin berputar
      ctx.save();
      ctx.translate(cx, y + h / 2);
      ctx.strokeStyle = 'rgba(255, 240, 153, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, h * 0.62, time * 2, time * 2 + Math.PI * 1.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.46);
      ctx.lineTo(h * 0.46, 0);
      ctx.lineTo(0, h * 0.46);
      ctx.lineTo(-h * 0.46, 0);
      ctx.closePath();
      ctx.fillStyle = '#ff2e55';
      ctx.fill();
      ctx.strokeStyle = '#fff6cc';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawTrail(ctx, id, trail, r, time, opts) {
    if (!trail || trail.length < 2) return;
    const th = THEMES[id] || THEMES.neon;
    const isFire = opts && opts.fire;
    ctx.save();
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      const f = (i + 1) / trail.length;
      const rad = Math.max(1.2, r * (0.25 + f * 0.68));
      ctx.globalAlpha = f * 0.55;
      if (isFire) {
        ctx.fillStyle = i % 2 ? '#ff6a2b' : '#ffd452';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 1.15, 0, TAU);
        ctx.fill();
      } else if (id === 'sakura') {
        drawPetal(ctx, p.x, p.y, rad * 0.95, time * 3 + i * 0.7, th.trail[i % th.trail.length]);
      } else if (id === 'petir') {
        ctx.fillStyle = i % 2 ? '#ffe44d' : '#42d4ff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 0.82, 0, TAU);
        ctx.fill();
        if (i > 0 && i % 2 === 0) {
          const prev = trail[i - 1];
          ctx.strokeStyle = '#ffe866';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(p.x + Math.sin(time * 24 + i) * 3, p.y);
          ctx.stroke();
        }
      } else if (id === 'surya') {
        ctx.fillStyle = i % 3 === 0 ? '#ff3b5c' : '#ffd152';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 1.05, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = th.trail[i % th.trail.length];
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 0.9, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBall(ctx, id, x, y, r, time, opts) {
    const th = THEMES[id] || THEMES.neon;
    const isFire = opts && opts.fire;
    ctx.save();
    ctx.translate(x, y);

    // Aura luar
    const auraR = r * (isFire ? 2.6 : 2.1);
    const aura = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, auraR);
    if (isFire) {
      aura.addColorStop(0, 'rgba(255, 224, 112, 0.95)');
      aura.addColorStop(0.5, 'rgba(255, 90, 36, 0.55)');
      aura.addColorStop(1, 'rgba(255, 60, 20, 0)');
    } else {
      aura.addColorStop(0, th.glow + 'aa');
      aura.addColorStop(1, th.glow + '00');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, TAU);
    ctx.fill();

    if (isFire) {
      drawStar(ctx, 0, 0, r * 1.45, r * 0.82, 7, time * 7, '#ff5e2b');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, TAU);
      ctx.fillStyle = '#ffe97d';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.22, r * 0.36, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
      return;
    }

    if (id === 'neon') {
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#32f5ff');
      grad.addColorStop(1, '#ff4fd8');
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawStar(ctx, 0, 0, r * 0.65, r * 0.28, 4, time * 3, '#ffffff');
    } else if (id === 'sakura') {
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#ffc2df');
      grad.addColorStop(1, '#e64994');
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#fff0f7';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawBlossom(ctx, 0, 0, r * 0.56, time * 2.2, '#ffffff', '#ffd46b');
    } else if (id === 'petir') {
      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#ffe44d');
      grad.addColorStop(1, '#1d8fff');
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#9ef2ff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Cincin petir kecil
      ctx.strokeStyle = '#ffe866';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = time * 8 + (i * TAU) / 6;
        const rr = i % 2 ? r * 1.32 : r * 0.9;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else {
      // Surya: cakram komet emas + cincin orbit
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.45, r * 0.65, time * 2.4, 0, TAU);
      ctx.stroke();

      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#fffce0');
      grad.addColorStop(0.5, '#ffd152');
      grad.addColorStop(1, '#ff3355');
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#fff5c2';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawSpark(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'sakura') {
      drawPetal(ctx, p.x, p.y, p.size * 1.25, p.rot || 0, p.color);
    } else if (id === 'petir') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(p.x - p.size, p.y - p.size * 0.5);
      ctx.lineTo(p.x, p.y + p.size * 0.3);
      ctx.lineTo(p.x + p.size, p.y - p.size * 0.6);
      ctx.stroke();
    } else if (id === 'surya') {
      drawStar(ctx, p.x, p.y, p.size * 1.35, p.size * 0.45, 4, p.rot || 0, p.color);
    } else {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.72, 0);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.72, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const th = THEMES[id] || THEMES.neon;
    const t = time || 0;
    ctx.save();

    // Latar katedral kaca patri mini
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Lengkung kaca patri dekoratif di latar
    ctx.strokeStyle = th.primary + '38';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.55, Math.min(w, h) * 0.46, Math.PI, TAU);
    ctx.stroke();

    // Grid perspektif synthwave halus di bagian bawah
    ctx.strokeStyle = th.secondary + '28';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      const gy = h * (0.64 + i * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Deretan bata kaca patri berwarna khas skin
    const cols = 4;
    const padX = w * 0.1;
    const gap = 5;
    const bw = (w - padX * 2 - gap * (cols - 1)) / cols;
    const bh = Math.max(10, h * 0.095);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < cols; col++) {
        if (row === 1 && (col === 0 || col === cols - 1)) continue;
        const bx = padX + col * (bw + gap);
        const by = h * 0.14 + row * (bh + gap);
        const colHex = th.brickColors[(row * 2 + col) % th.brickColors.length];
        roundedRectPath(ctx, bx, by, bw, bh, 3);
        ctx.fillStyle = colHex;
        ctx.fill();
        ctx.strokeStyle = '#ffffff88';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#ffffff44';
        ctx.fillRect(bx + 2, by + 2, bw - 4, bh * 0.34);
      }
    }

    // Animasi bola + jejak memantul elips
    const bx = w * 0.5 + Math.sin(t * 2.3) * (w * 0.24);
    const by = h * 0.52 - Math.abs(Math.sin(t * 3.1)) * (h * 0.19);
    const trail = [];
    for (let i = 6; i >= 1; i--) {
      const tt = t - i * 0.045;
      trail.push({
        x: w * 0.5 + Math.sin(tt * 2.3) * (w * 0.24),
        y: h * 0.52 - Math.abs(Math.sin(tt * 3.1)) * (h * 0.19),
      });
    }
    const ballR = Math.max(6, Math.min(w, h) * 0.058);
    drawTrail(ctx, id, trail, ballR, t, {});
    drawBall(ctx, id, bx, by, ballR, t, {});

    // Efek partikel khas tiap skin di preview
    if (id === 'sakura') {
      for (let i = 0; i < 6; i++) {
        const px = ((i * 0.21 + t * 0.08) % 1) * w;
        const py = ((i * 0.37 + t * 0.14) % 1) * h;
        drawPetal(ctx, px, py, 4.2, t * 2 + i, i % 2 ? '#ffd1e6' : '#ff8bc0');
      }
    } else if (id === 'petir') {
      drawLightningArc(ctx, w * 0.16, h * 0.42, w * 0.84, h * 0.42, Math.floor(t * 14), 5, '#ffe86655', 1.4);
    } else if (id === 'surya') {
      ctx.strokeStyle = '#ffd15266';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.36, t, t + Math.PI * 1.4);
      ctx.stroke();
    } else {
      for (let i = 0; i < 6; i++) {
        const sx = ((i * 0.31 + 0.12) % 1) * w;
        const sy = ((i * 0.43 + 0.2) % 1) * h;
        drawStar(ctx, sx, sy, 3.2 + Math.sin(t * 4 + i), 1.2, 4, t, i % 2 ? '#70f7ff' : '#ff70e4');
      }
    }

    // Pelontar bergerak mulus mengikuti bola
    const px = w * 0.5 + Math.sin(t * 2.3 - 0.18) * (w * 0.18);
    const pw = Math.min(w * 0.52, 92);
    const ph = Math.max(11, h * 0.092);
    drawPaddle(ctx, id, px, h * 0.83, pw, ph, t, { recoil: 0 });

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
      drawPaddle: (ctx, cx, cy, w, h, time, opts) => drawPaddle(ctx, id, cx, cy, w, h, time, opts),
      drawBall: (ctx, x, y, r, time, opts) => drawBall(ctx, id, x, y, r, time, opts),
      drawTrail: (ctx, trail, r, time, opts) => drawTrail(ctx, id, trail, r, time, opts),
      drawSpark: (ctx, p) => drawSpark(ctx, id, p),
    };
  }

  skins.define('benteng-prisma', data, preview);
})();
