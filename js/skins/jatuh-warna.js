/* Jatuh Warna • 4 skin balok studio: akrilik, neon, kayu, berlian.
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    akrilik: {
      bgTop: '#0d1221',
      bgMid: '#131b31',
      bgBot: '#0b0f1c',
      accent: '#38bdf8',
      accent2: '#67e8f9',
      wellBg: '#0a0e1a',
      wellBorder: '#38bdf8',
      gridLine: 'rgba(125, 211, 252, 0.085)',
      palette: {
        I: { base: '#22d3ee', hi: '#a5f3fc', lo: '#0e7490', edge: '#e0faff' },
        O: { base: '#facc15', hi: '#fef08a', lo: '#a16207', edge: '#fefce8' },
        T: { base: '#a855f7', hi: '#e9d5ff', lo: '#6b21a8', edge: '#f5ebff' },
        S: { base: '#34d399', hi: '#a7f3d0', lo: '#047857', edge: '#ecfdf5' },
        Z: { base: '#fb7185', hi: '#fecdd3', lo: '#be123c', edge: '#fff1f2' },
        J: { base: '#3b82f6', hi: '#bfdbfe', lo: '#1d4ed8', edge: '#eff6ff' },
        L: { base: '#fb923c', hi: '#fed7aa', lo: '#c2410c', edge: '#fff7ed' },
        G: { base: '#475569', hi: '#94a3b8', lo: '#1e293b', edge: '#cbd5e1' },
        M: { base: '#2dd4bf', hi: '#ccfbf1', lo: '#0f766e', edge: '#ffffff' },
        B: { base: '#f59e0b', hi: '#fef08a', lo: '#92400e', edge: '#fffbeb' },
      },
      spark: ['#7dd3fc', '#67e8f9', '#ffffff', '#facc15'],
    },
    neon: {
      bgTop: '#070917',
      bgMid: '#11102e',
      bgBot: '#060814',
      accent: '#00f5d4',
      accent2: '#ff4fd8',
      wellBg: '#060813',
      wellBorder: '#00f5d4',
      gridLine: 'rgba(0, 245, 212, 0.1)',
      palette: {
        I: { base: '#00f5ff', hi: '#b8fcff', lo: '#05445e', edge: '#e8feff' },
        O: { base: '#ffe600', hi: '#fff799', lo: '#5c4d00', edge: '#fffce0' },
        T: { base: '#d946ef', hi: '#f5b8ff', lo: '#581c87', edge: '#fdf0ff' },
        S: { base: '#00ff87', hi: '#adffd8', lo: '#065f46', edge: '#e8fff4' },
        Z: { base: '#ff2e63', hi: '#ff9eb6', lo: '#6b0f26', edge: '#ffe8ee' },
        J: { base: '#3b82ff', hi: '#a8c8ff', lo: '#172554', edge: '#e8f1ff' },
        L: { base: '#ff7b00', hi: '#ffc68c', lo: '#662d00', edge: '#fff0e0' },
        G: { base: '#334155', hi: '#64748b', lo: '#0f172a', edge: '#94a3b8' },
        M: { base: '#00f5d4', hi: '#ffffff', lo: '#0d9488', edge: '#ffffff' },
        B: { base: '#ffcf33', hi: '#fff7b2', lo: '#78350f', edge: '#ffffff' },
      },
      spark: ['#00f5ff', '#ff4fd8', '#ffe600', '#ffffff'],
    },
    kayu: {
      bgTop: '#16110e',
      bgMid: '#241a13',
      bgBot: '#120d0a',
      accent: '#f5b95b',
      accent2: '#facc15',
      wellBg: '#110c09',
      wellBorder: '#d49a4c',
      gridLine: 'rgba(245, 185, 91, 0.09)',
      palette: {
        I: { base: '#2b9c96', hi: '#7fd6d0', lo: '#175450', edge: '#d9f5f2' },
        O: { base: '#d9a441', hi: '#f7dc94', lo: '#7c5316', edge: '#fff4d1' },
        T: { base: '#9e537d', hi: '#d99bc0', lo: '#572742', edge: '#f5e1ed' },
        S: { base: '#5f9c4e', hi: '#a7d698', lo: '#315727', edge: '#e6f5e1' },
        Z: { base: '#c75240', hi: '#eda093', lo: '#6e261b', edge: '#fae3df' },
        J: { base: '#456ea8', hi: '#93b5e3', lo: '#213a5e', edge: '#e3edf9' },
        L: { base: '#cf7b34', hi: '#f5bd87', lo: '#733e13', edge: '#fcecd9' },
        G: { base: '#6e5c4f', hi: '#a38d7c', lo: '#382e26', edge: '#cfc0b4' },
        M: { base: '#38c7a8', hi: '#c9fff3', lo: '#156654', edge: '#ffffff' },
        B: { base: '#e8a825', hi: '#ffeb99', lo: '#7a4b07', edge: '#fff8d6' },
      },
      spark: ['#fcd34d', '#f5b95b', '#fff3c4', '#fb923c'],
    },
    berlian: {
      bgTop: '#0b1429',
      bgMid: '#152547',
      bgBot: '#091022',
      accent: '#93c5fd',
      accent2: '#f0abfc',
      wellBg: '#091020',
      wellBorder: '#93c5fd',
      gridLine: 'rgba(191, 219, 254, 0.1)',
      palette: {
        I: { base: '#38e8ff', hi: '#dcfbff', lo: '#0284c7', edge: '#ffffff' },
        O: { base: '#ffe066', hi: '#fff8d6', lo: '#ca8a04', edge: '#ffffff' },
        T: { base: '#c084fc', hi: '#f3e8ff', lo: '#7e22ce', edge: '#ffffff' },
        S: { base: '#4ade80', hi: '#dcfce7', lo: '#15803d', edge: '#ffffff' },
        Z: { base: '#fb7185', hi: '#ffe4e6', lo: '#be123c', edge: '#ffffff' },
        J: { base: '#60a5fa', hi: '#dbeafe', lo: '#1d4ed8', edge: '#ffffff' },
        L: { base: '#fdba74', hi: '#ffedd5', lo: '#c2410c', edge: '#ffffff' },
        G: { base: '#64748b', hi: '#cbd5e1', lo: '#334155', edge: '#e2e8f0' },
        M: { base: '#5eead4', hi: '#ffffff', lo: '#0f766e', edge: '#ffffff' },
        B: { base: '#fbbf24', hi: '#ffffff', lo: '#b45309', edge: '#ffffff' },
      },
      spark: ['#7dd3fc', '#f0abfc', '#fde047', '#6ee7b7', '#ffffff'],
    },
  };

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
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

  function drawSpecialOverlay(ctx, x, y, s, type, time) {
    const cx = x + s / 2;
    const cy = y + s / 2;
    if (type === 'M') {
      // Batu Permata berkilau di dalam sel
      const pulse = 0.88 + Math.sin(time * 5 + x * 0.1) * 0.12;
      const r = s * 0.34 * pulse;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.82, cy - r * 0.12);
      ctx.lineTo(cx + r * 0.52, cy + r);
      ctx.lineTo(cx - r * 0.52, cy + r);
      ctx.lineTo(cx - r * 0.82, cy - r * 0.12);
      ctx.closePath();
      const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.42, '#5eead4');
      g.addColorStop(1, '#0f766e');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Faset atas permata
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.35, cy - r * 0.08);
      ctx.lineTo(cx - r * 0.35, cy - r * 0.08);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fill();

      drawStar(ctx, cx + r * 0.52, cy - r * 0.52, s * 0.15, s * 0.05, 4, time * 2.4, '#ffffff');
      ctx.restore();
    } else if (type === 'B') {
      // Balok Bom Emas (menyapu 1 baris tambahan di bawahnya)
      const pulse = 0.5 + 0.5 * Math.sin(time * 7.5 + y * 0.08);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy + s * 0.05, s * 0.27, 0, TAU);
      const g = ctx.createRadialGradient(cx - s * 0.08, cy - s * 0.04, 1, cx, cy + s * 0.05, s * 0.28);
      g.addColorStop(0, '#fff7cc');
      g.addColorStop(0.45, '#f59e0b');
      g.addColorStop(1, '#78350f');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Sumbu bom menyala
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.2);
      ctx.quadraticCurveTo(cx + s * 0.12, cy - s * 0.34, cx + s * 0.22, cy - s * 0.28);
      ctx.stroke();
      drawStar(ctx, cx + s * 0.22, cy - s * 0.28, s * (0.14 + pulse * 0.06), s * 0.05, 4, time * 5, '#ffffff');

      // Panah kecil ke bawah penanda sapuan baris bawah
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.1, cy + s * 0.03);
      ctx.lineTo(cx + s * 0.1, cy + s * 0.03);
      ctx.lineTo(cx, cy + s * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCell(ctx, id, x, y, size, type, time, opts) {
    const th = THEMES[id] || THEMES.akrilik;
    const col = th.palette[type] || th.palette.I;
    const o = opts || {};
    const pad = Math.max(1, size * 0.055);
    const bx = x + pad;
    const by = y + pad;
    const bw = size - pad * 2;
    const bh = size - pad * 2;
    const rad = Math.max(2, size * 0.18);

    ctx.save();
    if (o.dim) ctx.globalAlpha *= 0.4;

    if (o.ghost) {
      roundedRectPath(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, rad);
      ctx.fillStyle = col.base;
      ctx.globalAlpha *= 0.16;
      ctx.fill();
      ctx.globalAlpha = o.dim ? 0.28 : 0.65;
      ctx.strokeStyle = col.hi;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }

    if (id === 'akrilik') {
      // Balok akrilik mengkilap dengan bevel tajam & refleksi kaca
      const grad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      grad.addColorStop(0, col.hi);
      grad.addColorStop(0.28, col.base);
      grad.addColorStop(1, col.lo);
      roundedRectPath(ctx, bx, by, bw, bh, rad);
      ctx.fillStyle = grad;
      ctx.fill();

      // Bingkai kaca tipis
      ctx.strokeStyle = col.edge;
      ctx.globalAlpha *= 0.72;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.globalAlpha = o.dim ? 0.4 : 1;

      // Kilau akrilik diagonal di bagian atas
      ctx.beginPath();
      ctx.moveTo(bx + rad, by + 1.5);
      ctx.lineTo(bx + bw - rad, by + 1.5);
      ctx.lineTo(bx + bw - 2, by + bh * 0.4);
      ctx.lineTo(bx + 2, by + bh * 0.24);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fill();

      // Inti dalam akrilik presisi
      roundedRectPath(ctx, bx + size * 0.16, by + size * 0.16, bw - size * 0.32, bh - size * 0.32, Math.max(1.5, rad * 0.5));
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
    } else if (id === 'neon') {
      // Kawat Neon: badan gelap kaca + tabung tepi menyala & inti berdenyut
      const pulse = 0.78 + 0.22 * Math.sin(time * 5.2 + x * 0.05 + y * 0.05);
      roundedRectPath(ctx, bx, by, bw, bh, rad);
      ctx.fillStyle = '#090e1f';
      ctx.fill();

      // Pendar dalam berwarna
      const inner = ctx.createRadialGradient(bx + bw / 2, by + bh / 2, 1, bx + bw / 2, by + bh / 2, bw * 0.72);
      inner.addColorStop(0, col.base + '66');
      inner.addColorStop(1, col.base + '14');
      ctx.fillStyle = inner;
      ctx.fill();

      // Tabung tepi luar bercahaya
      ctx.strokeStyle = col.base;
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // Filamen putih-cerah di dalam kawat neon
      roundedRectPath(ctx, bx + 2.2, by + 2.2, bw - 4.4, bh - 4.4, Math.max(1.2, rad - 1.5));
      ctx.strokeStyle = col.hi;
      ctx.globalAlpha *= 0.85 * pulse;
      ctx.lineWidth = 0.95;
      ctx.stroke();

      // Titik sudut listrik
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx + 2.5, by + 2.5, 2.4, 2.4);
      ctx.fillRect(bx + bw - 4.9, by + bh - 4.9, 2.4, 2.4);
    } else if (id === 'kayu') {
      // Balok Kayu: warna hangat + serat kayu melengkung + bingkai kuningan tipis
      const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
      grad.addColorStop(0, col.hi);
      grad.addColorStop(0.24, col.base);
      grad.addColorStop(1, col.lo);
      roundedRectPath(ctx, bx, by, bw, bh, rad * 0.75);
      ctx.fillStyle = grad;
      ctx.fill();

      // Serat kayu halus di dalam sel
      ctx.save();
      roundedRectPath(ctx, bx + 1, by + 1, bw - 2, bh - 2, Math.max(1, rad * 0.6));
      ctx.clip();
      ctx.strokeStyle = 'rgba(42, 22, 8, 0.26)';
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 3; i++) {
        const gy = by + bh * (0.24 + i * 0.26);
        const wave = Math.sin((x + y) * 0.08 + i * 1.9) * 2.6;
        ctx.beginPath();
        ctx.moveTo(bx, gy);
        ctx.quadraticCurveTo(bx + bw * 0.5, gy + wave, bx + bw, gy - wave * 0.5);
        ctx.stroke();
      }
      ctx.restore();

      // Bevel pahatan + lis kuningan tipis
      roundedRectPath(ctx, bx, by, bw, bh, rad * 0.75);
      ctx.strokeStyle = 'rgba(255, 232, 179, 0.58)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 245, 214, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + 3, by + 2.5);
      ctx.lineTo(bx + bw - 3, by + 2.5);
      ctx.stroke();
    } else {
      // Berlian Langit: potongan faset permata multi-segi + kilau bintang bergerak
      const cx = bx + bw / 2;
      const cy = by + bh / 2;
      const inM = Math.max(3, bw * 0.22);

      // Dasar faset
      roundedRectPath(ctx, bx, by, bw, bh, rad * 0.55);
      ctx.fillStyle = col.base;
      ctx.fill();

      // 4 faset samping (atas terang, bawah gelap, kiri-kanan kontras)
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + bw, by);
      ctx.lineTo(bx + bw - inM, by + inM);
      ctx.lineTo(bx + inM, by + inM);
      ctx.closePath();
      ctx.fillStyle = col.hi;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(bx, by + bh);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(bx + bw - inM, by + bh - inM);
      ctx.lineTo(bx + inM, by + bh - inM);
      ctx.closePath();
      ctx.fillStyle = col.lo;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + inM, by + inM);
      ctx.lineTo(bx + inM, by + bh - inM);
      ctx.lineTo(bx, by + bh);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(bx + bw, by);
      ctx.lineTo(bx + bw - inM, by + inM);
      ctx.lineTo(bx + bw - inM, by + bh - inM);
      ctx.lineTo(bx + bw, by + bh);
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fill();

      // Meja tengah berlian
      const tableGrad = ctx.createLinearGradient(bx + inM, by + inM, bx + bw - inM, by + bh - inM);
      tableGrad.addColorStop(0, '#ffffffcc');
      tableGrad.addColorStop(0.5, col.base);
      tableGrad.addColorStop(1, col.hi);
      ctx.fillStyle = tableGrad;
      ctx.fillRect(bx + inM, by + inM, bw - inM * 2, bh - inM * 2);

      // Bingkai kristal
      roundedRectPath(ctx, bx, by, bw, bh, rad * 0.55);
      ctx.strokeStyle = '#ffffffbb';
      ctx.lineWidth = 1.15;
      ctx.stroke();

      // Kilau bintang halus bergantian
      const glint = Math.sin(time * 3.8 + x * 0.11 + y * 0.17);
      if (glint > 0.45) {
        drawStar(ctx, bx + inM, by + inM, size * 0.16 * glint, size * 0.05, 4, time * 2, '#ffffff');
      }
      void cx;
      void cy;
    }

    if (type === 'M' || type === 'B') {
      drawSpecialOverlay(ctx, x, y, size, type, time);
    }

    if (o.flash && o.flash > 0) {
      roundedRectPath(ctx, bx, by, bw, bh, rad);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.min(0.85, o.flash) + ')';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawClearSweep(ctx, id, x, y, w, h, progress, time) {
    const th = THEMES[id] || THEMES.akrilik;
    const p = Math.max(0, Math.min(1, progress));
    ctx.save();

    // Latar denyut putih pada baris yang pecah
    ctx.globalAlpha = (1 - p) * 0.82;
    const beamX = x - w * 0.35 + p * (w * 1.7);
    const beamW = w * 0.48;

    if (id === 'neon') {
      // Kilatan kawat listrik menyambar seluruh baris
      ctx.fillStyle = 'rgba(0, 245, 255, 0.32)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x, y + h / 2);
      for (let i = 1; i < 10; i++) {
        const px = x + (w * i) / 10;
        const py = y + h / 2 + Math.sin(time * 40 + i * 3.1) * (h * 0.35);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(x + w, y + h / 2);
      ctx.stroke();
    } else if (id === 'kayu') {
      // Sapuan cahaya emas hangat
      const grad = ctx.createLinearGradient(beamX - beamW / 2, y, beamX + beamW / 2, y);
      grad.addColorStop(0, 'rgba(251, 191, 36, 0)');
      grad.addColorStop(0.5, 'rgba(254, 240, 138, 0.95)');
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
    } else if (id === 'berlian') {
      // Sapuan spektrum prisma pelangi
      const grad = ctx.createLinearGradient(x, y, x + w, y);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.25, '#a855f7');
      grad.addColorStop(0.5, '#ffffff');
      grad.addColorStop(0.75, '#fde047');
      grad.addColorStop(1, '#34d399');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y + h * (p * 0.35), w, h * (1 - p * 0.7));
    } else {
      // Sapuan sinar kaca akrilik tajam
      const grad = ctx.createLinearGradient(beamX - beamW / 2, y, beamX + beamW / 2, y);
      grad.addColorStop(0, 'rgba(125, 211, 252, 0)');
      grad.addColorStop(0.45, 'rgba(224, 247, 255, 0.95)');
      grad.addColorStop(0.55, '#ffffff');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
    }

    // Garis kilau tipis atas-bawah
    ctx.strokeStyle = th.accent2;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + 1);
    ctx.lineTo(x + w, y + 1);
    ctx.moveTo(x, y + h - 1);
    ctx.lineTo(x + w, y + h - 1);
    ctx.stroke();

    ctx.restore();
  }

  function drawSpark(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'neon') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(p.x - p.size, p.y - p.size * 0.4);
      ctx.lineTo(p.x, p.y + p.size * 0.35);
      ctx.lineTo(p.x + p.size, p.y - p.size * 0.5);
      ctx.stroke();
    } else if (id === 'kayu') {
      drawStar(ctx, p.x, p.y, p.size * 1.15, p.size * 0.45, 4, p.rot || 0, p.color);
    } else if (id === 'berlian') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 1.3);
      ctx.lineTo(p.size * 0.82, 0);
      ctx.lineTo(0, p.size * 1.3);
      ctx.lineTo(-p.size * 0.82, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    } else {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.65, -p.size * 0.65, p.size * 1.3, p.size * 1.3);
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const th = THEMES[id] || THEMES.akrilik;
    const t = time || 0;
    ctx.save();

    // Latar studio mini
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Sumur mini di tengah pratinjau
    const cols = 7;
    const rows = 5;
    const cell = Math.floor(Math.min((w * 0.78) / cols, (h * 0.84) / rows));
    const ww = cols * cell;
    const wh = rows * cell;
    const ox = Math.floor((w - ww) / 2);
    const oy = Math.floor((h - wh) / 2);

    roundedRectPath(ctx, ox - 3, oy - 3, ww + 6, wh + 6, 6);
    ctx.fillStyle = th.wellBg;
    ctx.fill();
    ctx.strokeStyle = th.wellBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Grid tipis
    ctx.strokeStyle = th.gridLine;
    ctx.lineWidth = 1;
    for (let c = 1; c < cols; c++) {
      ctx.beginPath();
      ctx.moveTo(ox + c * cell, oy);
      ctx.lineTo(ox + c * cell, oy + wh);
      ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      ctx.beginPath();
      ctx.moveTo(ox, oy + r * cell);
      ctx.lineTo(ox + ww, oy + r * cell);
      ctx.stroke();
    }

    // Dasar tumpukan + permata + bom emas
    const floor = [
      [0, 4, 'J'], [1, 4, 'J'], [2, 4, 'M'], [3, 4, 'O'], [4, 4, 'O'], [5, 4, 'L'], [6, 4, 'B'],
      [0, 3, 'J'], [1, 3, 'S'], [3, 3, 'O'], [4, 3, 'O'], [6, 3, 'L'],
    ];
    for (const [c, r, type] of floor) {
      drawCell(ctx, id, ox + c * cell, oy + r * cell, cell, type, t, {});
    }

    // Sapuan pecah baris berkala di baris paling bawah
    const sweepCycle = (t * 0.65) % 1;
    if (sweepCycle < 0.45) {
      drawClearSweep(ctx, id, ox, oy + 4 * cell, ww, cell, sweepCycle / 0.45, t);
    }

    // Balok T turun + ghost di atas tumpukan
    const bob = Math.sin(t * 2.4) * 3;
    const tCells = [[2, 1], [1, 2], [2, 2], [3, 2]];
    for (const [c, r] of tCells) {
      drawCell(ctx, id, ox + c * cell, oy + (r + 1) * cell, cell, 'T', t, { ghost: true });
    }
    for (const [c, r] of tCells) {
      drawCell(ctx, id, ox + c * cell, oy + r * cell - cell * 0.45 + bob, cell, 'T', t, {});
    }

    // Partikel dekoratif khas skin
    for (let i = 0; i < 6; i++) {
      const phase = (t * 0.55 + i * 0.17) % 1;
      const px = ox + ((i * 0.19 + 0.08) % 1) * ww;
      const py = oy + wh - phase * wh * 0.85;
      drawSpark(ctx, id, {
        x: px,
        y: py,
        size: 3.2 + (i % 2),
        rot: t * 3 + i,
        color: th.spark[i % th.spark.length],
        alpha: (1 - phase) * 0.85,
      });
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const th = THEMES[id];
    data[id] = {
      id,
      theme: th,
      sparkColors: th.spark,
      drawCell: (ctx, x, y, size, type, time, opts) => drawCell(ctx, id, x, y, size, type, time, opts),
      drawClearSweep: (ctx, x, y, w, h, progress, time) => drawClearSweep(ctx, id, x, y, w, h, progress, time),
      drawSpark: (ctx, p) => drawSpark(ctx, id, p),
    };
  }

  skins.define('jatuh-warna', data, preview);
})();
