/* Pusaran Permata • 4 skin animatif Bazar Permata Malam Bintang & 6 permata berfaset ramah buta warna.
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const GEMS = [
    { name: 'Rubi', shape: 'diamond', light: '#ff9ebb', mid: '#f43f5e', dark: '#9f1239', rim: '#ffe4ec', glow: '#fb7185' },
    { name: 'Zamrud', shape: 'hex', light: '#86efac', mid: '#10b981', dark: '#065f46', rim: '#d1fae5', glow: '#34d399' },
    { name: 'Safir', shape: 'drop', light: '#93c5fd', mid: '#3b82f6', dark: '#1e3a8a', rim: '#dbeafe', glow: '#60a5fa' },
    { name: 'Topas', shape: 'star', light: '#fef08a', mid: '#f59e0b', dark: '#92400e', rim: '#fef9c3', glow: '#fbbf24' },
    { name: 'Kecubung', shape: 'tri', light: '#f0abfc', mid: '#a855f7', dark: '#581c87', rim: '#fae8ff', glow: '#c084fc' },
    { name: 'Mutiara', shape: 'pearl', light: '#ffffff', mid: '#cbd5e1', dark: '#64748b', rim: '#f8fafc', glow: '#e2e8f0' },
  ];

  const THEMES = {
    bazar: {
      bgTop: '#11152c',
      bgMid: '#1d163c',
      bgBot: '#231742',
      frameOuter: '#e8bc5c',
      frameInner: '#8a5a18',
      frameGlow: '#f8d878',
      tileA: '#1b193c',
      tileB: '#231e49',
      tileBorder: 'rgba(232, 188, 92, 0.22)',
      panelBg: 'rgba(18, 15, 42, 0.86)',
      panelBorder: 'rgba(232, 188, 92, 0.55)',
      accent: '#f8d878',
      sparkPalette: ['#ffe394', '#ff7597', '#7ee8ff', '#d8b4fe'],
      ringColor: '#f8d878',
    },
    es: {
      bgTop: '#0a1830',
      bgMid: '#122a4f',
      bgBot: '#183866',
      frameOuter: '#bae6fd',
      frameInner: '#38bdf8',
      frameGlow: '#7dd3fc',
      tileA: '#112545',
      tileB: '#18325a',
      tileBorder: 'rgba(186, 230, 253, 0.28)',
      panelBg: 'rgba(10, 26, 52, 0.86)',
      panelBorder: 'rgba(125, 211, 252, 0.6)',
      accent: '#bae6fd',
      sparkPalette: ['#ffffff', '#bae6fd', '#7dd3fc', '#e0f2fe'],
      ringColor: '#7dd3fc',
    },
    api: {
      bgTop: '#220b18',
      bgMid: '#3a1120',
      bgBot: '#2c0e18',
      frameOuter: '#fb923c',
      frameInner: '#9a3412',
      frameGlow: '#fdba74',
      tileA: '#2d1220',
      tileB: '#3a1826',
      tileBorder: 'rgba(251, 146, 60, 0.26)',
      panelBg: 'rgba(38, 13, 24, 0.88)',
      panelBorder: 'rgba(251, 146, 60, 0.6)',
      accent: '#fdba74',
      sparkPalette: ['#fef08a', '#fb923c', '#f43f5e', '#fde047'],
      ringColor: '#fb923c',
    },
    galaksi: {
      bgTop: '#08091f',
      bgMid: '#190e3c',
      bgBot: '#26114c',
      frameOuter: '#e9b8ff',
      frameInner: '#6d28d9',
      frameGlow: '#c084fc',
      tileA: '#141033',
      tileB: '#1e1647',
      tileBorder: 'rgba(216, 180, 254, 0.28)',
      panelBg: 'rgba(14, 10, 38, 0.88)',
      panelBorder: 'rgba(192, 132, 252, 0.62)',
      accent: '#f0abfc',
      sparkPalette: ['#fef08a', '#e879f9', '#7dd3fc', '#ffffff'],
      ringColor: '#e879f9',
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

  function starPath(ctx, cx, cy, outerR, innerR, points, rot) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, outerR, innerR, points, rot, fill) {
    starPath(ctx, cx, cy, outerR, innerR, points, rot);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawSnowflake(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.1, size * 0.22);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      const dx = Math.cos(a) * size;
      const dy = Math.sin(a) * size;
      ctx.beginPath();
      ctx.moveTo(-dx, -dy);
      ctx.lineTo(dx, dy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.22, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }

  function drawBackdrop(ctx, id, w, h, time) {
    const th = THEMES[id] || THEMES.bazar;
    const t = time || 0;
    ctx.save();

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (id === 'galaksi') {
      // Kabut nebula lembut berdenyut
      const n1 = ctx.createRadialGradient(w * 0.25, h * 0.22, 10, w * 0.25, h * 0.22, w * 0.55);
      n1.addColorStop(0, 'rgba(192, 132, 252, 0.26)');
      n1.addColorStop(1, 'rgba(192, 132, 252, 0)');
      ctx.fillStyle = n1;
      ctx.fillRect(0, 0, w, h);

      const n2 = ctx.createRadialGradient(w * 0.78, h * 0.74, 10, w * 0.78, h * 0.74, w * 0.52);
      n2.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      n2.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = n2;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 28; i++) {
        const sx = ((i * 73.1 + 19) % 100) * 0.01 * w;
        const sy = ((i * 41.7 + 11) % 100) * 0.01 * h;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.1 + i * 1.7));
        ctx.globalAlpha = tw * 0.85;
        drawStar(ctx, sx, sy, 2.8 + (i % 3), 1.1, 4, t * 0.5 + i, i % 3 === 0 ? '#f0abfc' : '#ffffff');
      }
    } else if (id === 'es') {
      // Aurora kutub halus & butiran salju melayang
      const au = ctx.createRadialGradient(w * 0.5, h * 0.14, 12, w * 0.5, h * 0.14, w * 0.65);
      au.addColorStop(0, 'rgba(125, 211, 252, 0.24)');
      au.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = au;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 22; i++) {
        const sx = ((i * 53 + Math.sin(t * 0.8 + i) * 16 + w) % w);
        const sy = ((i * 39 + t * (16 + (i % 4) * 5)) % h);
        ctx.globalAlpha = 0.28 + (i % 3) * 0.15;
        drawSnowflake(ctx, sx, sy, 3.2 + (i % 3) * 1.1, t * 0.6 + i, '#e0f2fe');
      }
    } else if (id === 'api') {
      // Pijar bara api hangat naik dari bawah
      const heat = ctx.createRadialGradient(w * 0.5, h * 0.92, 16, w * 0.5, h * 0.92, w * 0.72);
      heat.addColorStop(0, 'rgba(249, 115, 22, 0.3)');
      heat.addColorStop(0.55, 'rgba(225, 29, 72, 0.14)');
      heat.addColorStop(1, 'rgba(225, 29, 72, 0)');
      ctx.fillStyle = heat;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 22; i++) {
        const sx = ((i * 61 + Math.sin(t * 1.4 + i) * 14 + w) % w);
        const sy = h - ((i * 47 + t * (22 + (i % 4) * 7)) % h);
        const r = 1.6 + (i % 3) * 1.05;
        ctx.globalAlpha = 0.32 + 0.4 * Math.abs(Math.sin(t * 3 + i));
        ctx.fillStyle = i % 2 ? '#fde047' : '#fb923c';
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, TAU);
        ctx.fill();
      }
    } else {
      // Bazar Malam Bintang: lengkung kubah bazar tipis & taburan bintang emas
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.22, 16, w * 0.5, h * 0.22, w * 0.7);
      glow.addColorStop(0, 'rgba(248, 216, 120, 0.12)');
      glow.addColorStop(1, 'rgba(248, 216, 120, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(232, 188, 92, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.52, w * 0.48, Math.PI, TAU);
      ctx.stroke();

      for (let i = 0; i < 24; i++) {
        const sx = ((i * 67.3 + 13) % 100) * 0.01 * w;
        const sy = ((i * 37.9 + 7) % 100) * 0.01 * h;
        const tw = 0.25 + 0.65 * Math.abs(Math.sin(t * 1.6 + i * 1.3));
        ctx.globalAlpha = tw * 0.65;
        drawStar(ctx, sx, sy, 2.4 + (i % 2) * 1.1, 0.9, 4, t * 0.2 + i, i % 3 === 0 ? '#f8d878' : '#e2d9ff');
      }
    }

    ctx.restore();
  }

  function drawBoardFrame(ctx, id, bx, by, bw, bh, time) {
    const th = THEMES[id] || THEMES.bazar;
    const t = time || 0;
    ctx.save();

    // Bayangan beludru di bawah bingkai
    roundedRectPath(ctx, bx - 8, by - 8, bw + 16, bh + 16, 16);
    ctx.fillStyle = 'rgba(6, 5, 18, 0.72)';
    ctx.fill();

    // Bingkai luar bergradasi kuningan / perak / bara / galaksi
    const fg = ctx.createLinearGradient(bx - 6, by - 6, bx + bw + 6, by + bh + 6);
    fg.addColorStop(0, th.frameOuter);
    fg.addColorStop(0.5, th.frameInner);
    fg.addColorStop(1, th.frameOuter);
    roundedRectPath(ctx, bx - 6, by - 6, bw + 12, bh + 12, 14);
    ctx.fillStyle = fg;
    ctx.fill();

    // Latar dalam papan
    roundedRectPath(ctx, bx - 1, by - 1, bw + 2, bh + 2, 10);
    ctx.fillStyle = th.bgTop;
    ctx.fill();

    // Garis kilau bingkai tipis
    roundedRectPath(ctx, bx - 4, by - 4, bw + 8, bh + 8, 12);
    ctx.strokeStyle = th.frameGlow + '88';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Ornamen permata sudut kuningan
    const corners = [
      [bx - 2, by - 2],
      [bx + bw + 2, by - 2],
      [bx - 2, by + bh + 2],
      [bx + bw + 2, by + bh + 2],
    ];
    for (let i = 0; i < corners.length; i++) {
      const [cx, cy] = corners[i];
      drawStar(ctx, cx, cy, 5.2, 2.2, 4, t * 0.4 + i * 0.4, th.frameGlow);
    }

    ctx.restore();
  }

  function drawPrismGem(ctx, r, time) {
    const t = time || 0;
    // Aura pelangi berputar
    const aura = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.15);
    aura.addColorStop(0, 'rgba(255,255,255,0.95)');
    aura.addColorStop(0.55, 'rgba(244,114,182,0.45)');
    aura.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, TAU);
    ctx.fill();

    // Kelopak faset pelangi 6 warna
    const sliceColors = ['#f43f5e', '#f59e0b', '#10b981', '#38bdf8', '#a855f7', '#ec4899'];
    for (let i = 0; i < 6; i++) {
      const a1 = t * 1.8 + (i * TAU) / 6;
      const a2 = a1 + TAU / 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 0.92, a1, a2);
      ctx.closePath();
      ctx.fillStyle = sliceColors[i];
      ctx.fill();
    }

    // Lingkar bingkai kristal putih
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, TAU);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inti bintang cahaya putih
    drawStar(ctx, 0, 0, r * 0.56, r * 0.22, 4, -t * 2.4, '#ffffff');
  }

  function drawRelic(ctx, r, time) {
    const t = time || 0;
    // Sinar hangat keemasan di belakang mahkota relik
    const halo = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.2);
    halo.addColorStop(0, 'rgba(255, 240, 150, 0.85)');
    halo.addColorStop(0.6, 'rgba(245, 158, 11, 0.35)');
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.2, 0, TAU);
    ctx.fill();

    // Badan mahkota emas berukir
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, '#fff7b2');
    g.addColorStop(0.45, '#fbbf24');
    g.addColorStop(1, '#b45309');

    ctx.beginPath();
    ctx.moveTo(-r * 0.78, r * 0.58);
    ctx.lineTo(-r * 0.9, -r * 0.35);
    ctx.lineTo(-r * 0.35, r * 0.05);
    ctx.lineTo(0, -r * 0.76);
    ctx.lineTo(r * 0.35, r * 0.05);
    ctx.lineTo(r * 0.9, -r * 0.35);
    ctx.lineTo(r * 0.78, r * 0.58);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Alas mahkota
    roundedRectPath(ctx, -r * 0.82, r * 0.44, r * 1.64, r * 0.28, r * 0.12);
    ctx.fillStyle = '#d97706';
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Permata rubi di tengah mahkota
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.18);
    ctx.lineTo(r * 0.22, r * 0.1);
    ctx.lineTo(0, r * 0.34);
    ctx.lineTo(-r * 0.22, r * 0.1);
    ctx.closePath();
    ctx.fillStyle = '#f43f5e';
    ctx.fill();
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Kilau bintang di puncak mahkota
    const s = 0.75 + 0.25 * Math.sin(t * 5);
    drawStar(ctx, 0, -r * 0.78, r * 0.26 * s, r * 0.1 * s, 4, t * 1.5, '#ffffff');
  }

  function drawFacetGemShape(ctx, colorIdx, r, time) {
    const gm = GEMS[colorIdx % GEMS.length];
    const grad = ctx.createLinearGradient(-r * 0.7, -r * 0.9, r * 0.7, r * 0.9);
    grad.addColorStop(0, gm.light);
    grad.addColorStop(0.5, gm.mid);
    grad.addColorStop(1, gm.dark);

    if (gm.shape === 'diamond') {
      // 0: Rubi — Belah ketupat berfaset
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.86, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.86, 0);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = gm.rim;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Faset dalam
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.52);
      ctx.lineTo(r * 0.44, 0);
      ctx.lineTo(0, r * 0.52);
      ctx.lineTo(-r * 0.44, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(0, -r * 0.52);
      ctx.moveTo(r * 0.86, 0);
      ctx.lineTo(r * 0.44, 0);
      ctx.moveTo(-r * 0.86, 0);
      ctx.lineTo(-r * 0.44, 0);
      ctx.stroke();
    } else if (gm.shape === 'hex') {
      // 1: Zamrud — Segi enam berfaset
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * TAU) / 6;
        const px = Math.cos(a) * r * 0.94;
        const py = Math.sin(a) * r * 0.94;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = gm.rim;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Meja faset segi enam dalam
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * TAU) / 6;
        const px = Math.cos(a) * r * 0.5;
        const py = Math.sin(a) * r * 0.5;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.26)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (gm.shape === 'drop') {
      // 2: Safir — Tetes air berfaset
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.98);
      ctx.bezierCurveTo(r * 0.92, -r * 0.1, r * 0.92, r * 0.92, 0, r * 0.96);
      ctx.bezierCurveTo(-r * 0.92, r * 0.92, -r * 0.92, -r * 0.1, 0, -r * 0.98);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = gm.rim;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Kilau tetes dalam
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.56);
      ctx.bezierCurveTo(r * 0.42, -r * 0.02, r * 0.42, r * 0.5, 0, r * 0.54);
      ctx.bezierCurveTo(-r * 0.42, r * 0.5, -r * 0.42, -r * 0.02, 0, -r * 0.56);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fill();
    } else if (gm.shape === 'star') {
      // 3: Topas — Bintang 5 sudut berfaset
      starPath(ctx, 0, 0, r * 1.02, r * 0.48, 5, -Math.PI / 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = gm.rim;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      starPath(ctx, 0, 0, r * 0.56, r * 0.25, 5, -Math.PI / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fill();
    } else if (gm.shape === 'tri') {
      // 4: Kecubung — Segitiga trillion membulat
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.quadraticCurveTo(r * 0.65, -r * 0.15, r * 0.9, r * 0.78);
      ctx.quadraticCurveTo(0, r * 0.98, -r * 0.9, r * 0.78);
      ctx.quadraticCurveTo(-r * 0.65, -r * 0.15, 0, -r * 0.95);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = gm.rim;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -r * 0.46);
      ctx.lineTo(r * 0.42, r * 0.42);
      ctx.lineTo(-r * 0.42, r * 0.42);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fill();
    } else {
      // 5: Mutiara — Bulat mutiara berkilau pastel
      const pg = ctx.createRadialGradient(-r * 0.3, -r * 0.34, r * 0.08, 0, 0, r * 0.94);
      pg.addColorStop(0, '#ffffff');
      pg.addColorStop(0.45, '#f1f5f9');
      pg.addColorStop(0.8, '#cbd5e1');
      pg.addColorStop(1, '#7c8ba1');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, TAU);
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Pantulan pelangi halus & bulan sabit
      ctx.beginPath();
      ctx.arc(r * 0.18, r * 0.24, r * 0.44, 0.2, 2.2);
      ctx.strokeStyle = 'rgba(240, 171, 252, 0.45)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(-r * 0.28, -r * 0.32, r * 0.26, r * 0.14, -0.65, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fill();
    }

    // Kilau faset atas mungil
    if (gm.shape !== 'pearl') {
      const shimmer = 0.65 + 0.35 * Math.sin((time || 0) * 3.2 + colorIdx * 1.3);
      ctx.globalAlpha = shimmer * 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-r * 0.24, -r * 0.34, Math.max(1.8, r * 0.13), 0, TAU);
      ctx.fill();
    }
  }

  function drawSpecialOverlay(ctx, special, r, time) {
    const t = time || 0;
    const pulse = 0.78 + 0.22 * Math.sin(t * 7);

    if (special === 'lineH' || special === 'lineV') {
      ctx.save();
      if (special === 'lineV') ctx.rotate(Math.PI / 2);

      // Pita energi garis berkilau
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.68 * pulse) + ')';
      roundedRectPath(ctx, -r * 0.96, -r * 0.16, r * 1.92, r * 0.32, r * 0.16);
      ctx.fill();

      // Dua ujung panah arah ledakan
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 1.2;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * r * 1.08, 0);
        ctx.lineTo(dir * r * 0.62, -r * 0.36);
        ctx.lineTo(dir * r * 0.62, r * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    } else if (special === 'bomb') {
      ctx.save();
      // Cincin energi 3x3 berputar di luar permata
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.98 + 0.08 * pulse), t * 3, t * 3 + Math.PI * 1.5);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, -t * 4, -t * 4 + Math.PI * 1.3);
      ctx.stroke();

      // Bintang inti bom
      drawStar(ctx, 0, 0, r * 0.42 * pulse, r * 0.18 * pulse, 6, t * 2.5, '#fffbeb');
      ctx.restore();
    }
  }

  function drawGem(ctx, id, gem, cx, cy, size, time, opts) {
    if (!gem) return;
    const th = THEMES[id] || THEMES.bazar;
    const o = opts || {};
    const t = time || 0;
    const scale = (o.scale !== undefined ? o.scale : 1) * (gem.scale !== undefined ? gem.scale : 1);
    const alpha = (o.alpha !== undefined ? o.alpha : 1) * (gem.alpha !== undefined ? gem.alpha : 1);
    const r = size * 0.41;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Aura pilihan atau petunjuk halus
    if (o.selected) {
      const sp = 1 + Math.sin(t * 8) * 0.07;
      ctx.strokeStyle = '#fff8d6';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15 * sp, 0, TAU);
      ctx.stroke();
    } else if (o.hint) {
      const hp = 0.5 + 0.5 * Math.sin(t * 6.5);
      ctx.strokeStyle = th.accent;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha *= 0.45 + hp * 0.55;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.06 + hp * 0.16), 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    }

    // Aura skin halus untuk permata spesial
    if (gem.special) {
      const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.3);
      glow.addColorStop(0, th.frameGlow + '66');
      glow.addColorStop(1, th.frameGlow + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.3, 0, TAU);
      ctx.fill();
    }

    if (gem.isRelic) {
      drawRelic(ctx, r, t);
    } else if (gem.special === 'prism') {
      drawPrismGem(ctx, r, t);
    } else {
      drawFacetGemShape(ctx, gem.color, r, t);
      if (gem.special) {
        drawSpecialOverlay(ctx, gem.special, r, t);
      }
    }

    // Sentuhan kilau khas skin pada permata
    if (id === 'es' && !gem.isRelic) {
      ctx.globalAlpha *= 0.55;
      drawSnowflake(ctx, r * 0.45, -r * 0.45, r * 0.22, t, '#e0f2fe');
    } else if (id === 'api' && gem.special) {
      ctx.globalAlpha *= 0.65;
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.16, t * 4, t * 4 + Math.PI);
      ctx.stroke();
    } else if (id === 'galaksi' && !gem.isRelic) {
      ctx.globalAlpha *= 0.65;
      drawStar(ctx, -r * 0.46, -r * 0.42, r * 0.2, r * 0.08, 4, t * 2, '#ffffff');
    }

    ctx.restore();
  }

  function drawSpark(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'es') {
      drawSnowflake(ctx, p.x, p.y, p.size * 1.2, p.rot || 0, p.color);
    } else if (id === 'api') {
      // Bara hangat berpijar
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.95, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.45, 0, TAU);
      ctx.stroke();
    } else if (id === 'galaksi') {
      // Bintang berekor
      if (p.vx || p.vy) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.size * 0.42);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - (p.vx || 0) * 0.03, p.y - (p.vy || 0) * 0.03);
        ctx.stroke();
      }
      drawStar(ctx, p.x, p.y, p.size * 1.35, p.size * 0.48, 4, p.rot || 0, p.color);
    } else {
      // Bazar: serpihan faset berlian
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.68, 0);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.68, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBlastRing(ctx, id, ring) {
    const th = THEMES[id] || THEMES.bazar;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ring.alpha));
    if (ring.kind === 'beamH') {
      const h = ring.thickness * (0.6 + ring.alpha * 0.6);
      const g = ctx.createLinearGradient(0, ring.y - h, 0, ring.y + h);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, ring.color || th.ringColor);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(ring.x1, ring.y - h, ring.x2 - ring.x1, h * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ring.x1, ring.y - h * 0.22, ring.x2 - ring.x1, h * 0.44);
    } else if (ring.kind === 'beamV') {
      const w = ring.thickness * (0.6 + ring.alpha * 0.6);
      const g = ctx.createLinearGradient(ring.x - w, 0, ring.x + w, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, ring.color || th.ringColor);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(ring.x - w, ring.y1, w * 2, ring.y2 - ring.y1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ring.x - w * 0.22, ring.y1, w * 0.44, ring.y2 - ring.y1);
    } else {
      ctx.strokeStyle = ring.color || th.ringColor;
      ctx.lineWidth = id === 'api' ? 4.5 : 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, TAU);
      ctx.stroke();
      if (id === 'api' || id === 'galaksi') {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r * 0.78, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const t = time || 0;
    const th = THEMES[id] || THEMES.bazar;
    ctx.save();

    drawBackdrop(ctx, id, w, h, t);

    // Papan mini 4x2 di dalam bingkai khas skin
    const cell = Math.min(w * 0.175, h * 0.34);
    const cols = 4;
    const rows = 2;
    const bw = cols * cell;
    const bh = rows * cell;
    const bx = (w - bw) / 2;
    const by = (h - bh) / 2 + 4;

    drawBoardFrame(ctx, id, bx, by, bw, bh, t);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? th.tileA : th.tileB;
        ctx.fillRect(bx + c * cell + 1, by + r * cell + 1, cell - 2, cell - 2);
      }
    }

    // Susunan permata unik tiap skin di pratinjau
    const layouts = {
      bazar: [
        { color: 0, special: null },
        { color: 3, special: 'lineH' },
        { color: 1, special: null },
        { color: -1, special: 'prism' },
        { color: 2, special: null },
        { color: 4, special: null },
        { color: 5, special: 'bomb' },
        { color: -1, isRelic: true },
      ],
      es: [
        { color: 2, special: 'lineV' },
        { color: 5, special: null },
        { color: 2, special: null },
        { color: 1, special: 'bomb' },
        { color: 5, special: null },
        { color: -1, special: 'prism' },
        { color: 2, special: null },
        { color: 4, special: null },
      ],
      api: [
        { color: 0, special: 'bomb' },
        { color: 3, special: null },
        { color: 0, special: 'lineH' },
        { color: -1, isRelic: true },
        { color: 3, special: null },
        { color: 0, special: null },
        { color: -1, special: 'prism' },
        { color: 3, special: null },
      ],
      galaksi: [
        { color: 4, special: null },
        { color: -1, special: 'prism' },
        { color: 2, special: 'lineH' },
        { color: 5, special: null },
        { color: 3, special: 'bomb' },
        { color: 4, special: null },
        { color: 1, special: null },
        { color: -1, isRelic: true },
      ],
    };

    const items = layouts[id] || layouts.bazar;
    for (let i = 0; i < items.length; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const cx = bx + (c + 0.5) * cell;
      const cy = by + (r + 0.5) * cell + Math.sin(t * 2.6 + i * 0.9) * 1.8;
      drawGem(ctx, id, items[i], cx, cy, cell, t, { hint: i === 1 });
    }

    // Efek partikel melintas di atas papan pratinjau
    for (let i = 0; i < 6; i++) {
      const ang = t * 1.3 + (i * TAU) / 6;
      const px = w * 0.5 + Math.cos(ang) * (bw * 0.56);
      const py = h * 0.5 + Math.sin(ang * 1.4) * (bh * 0.56);
      drawSpark(ctx, id, {
        x: px,
        y: py,
        vx: -Math.sin(ang) * 40,
        vy: Math.cos(ang) * 40,
        size: 3.4 + (i % 2),
        rot: t * 2 + i,
        color: th.sparkPalette[i % th.sparkPalette.length],
        alpha: 0.85,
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
      gems: GEMS,
      sparkColors: th.sparkPalette,
      drawBackdrop: (ctx, w, h, time) => drawBackdrop(ctx, id, w, h, time),
      drawBoardFrame: (ctx, bx, by, bw, bh, time) => drawBoardFrame(ctx, id, bx, by, bw, bh, time),
      drawGem: (ctx, gem, cx, cy, size, time, opts) => drawGem(ctx, id, gem, cx, cy, size, time, opts),
      drawSpark: (ctx, p) => drawSpark(ctx, id, p),
      drawBlastRing: (ctx, ring) => drawBlastRing(ctx, id, ring),
    };
  }

  skins.define('pusaran-permata', data, preview);
})();
