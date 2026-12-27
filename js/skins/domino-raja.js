/* Domino Raja - 4 skin batu domino yang mengubah bentuk (dasar, perak, safir, mahkota). */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    dasar: {
      name: 'Batu Putih',
      tableOuter: '#3d220f',
      tableRim: '#d9a441',
      feltA: '#13573d',
      feltB: '#0c3b29',
      trayBg: '#1c120a',
      trayBorder: '#c9973b',
      spark: ['#fff2b8', '#f5cb5c', '#ffffff'],
    },
    perak: {
      name: 'Batu Marmer',
      tableOuter: '#242c3b',
      tableRim: '#cbd7eb',
      feltA: '#1d4359',
      feltB: '#112a3b',
      trayBg: '#161c26',
      trayBorder: '#b8cae6',
      spark: ['#ffffff', '#d4e8ff', '#a9c7eb'],
    },
    safir: {
      name: 'Batu Malam',
      tableOuter: '#121833',
      tableRim: '#5cc8ff',
      feltA: '#10264a',
      feltB: '#09152b',
      trayBg: '#0b1024',
      trayBorder: '#4db8ff',
      spark: ['#7ce3ff', '#ffffff', '#6d8cff', '#ffe885'],
    },
    mahkota: {
      name: 'Batu Emas',
      tableOuter: '#33121d',
      tableRim: '#ffd454',
      feltA: '#4d1425',
      feltB: '#2b0914',
      trayBg: '#1f0b12',
      trayBorder: '#ffd454',
      spark: ['#ffe46b', '#fff8d4', '#ff9b42', '#ff5978'],
    },
  };

  // Warna titik klasik Gaple Indonesia per angka 1..6 agar langsung terbaca sekilas
  const PIP_COLORS = {
    dasar: ['', '#d42c34', '#1d63b8', '#1c8c4c', '#b86214', '#7e32a8', '#b81d3d'],
    perak: ['', '#c42b47', '#1f548c', '#187556', '#8a5218', '#5c388c', '#1c2b47'],
    safir: ['', '#ff7a96', '#6be0ff', '#6df5b8', '#ffd66b', '#c494ff', '#ffffff'],
    mahkota: ['', '#d91e41', '#1b5fd4', '#158f58', '#d97706', '#8f24b5', '#b8142c'],
  };

  // Posisi pip dalam ruang satuan [-1, 1] x [-1, 1] untuk setengah kartu persegi
  const PIP_MAP = {
    0: [],
    1: [[0, 0]],
    2: [[-0.54, -0.54], [0.54, 0.54]],
    3: [[-0.56, -0.56], [0, 0], [0.56, 0.56]],
    4: [[-0.54, -0.54], [0.54, -0.54], [-0.54, 0.54], [0.54, 0.54]],
    5: [[-0.56, -0.56], [0.56, -0.56], [0, 0], [-0.56, 0.56], [0.56, 0.56]],
    6: [
      [-0.56, -0.58], [0.56, -0.58],
      [-0.56, 0], [0.56, 0],
      [-0.56, 0.58], [0.56, 0.58],
    ],
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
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

  function chamferRectPath(ctx, x, y, w, h, cut) {
    const c = Math.min(cut, w * 0.35, h * 0.35);
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.closePath();
  }

  function starNotchRectPath(ctx, x, y, w, h, cut) {
    const c = Math.min(cut, w * 0.32, h * 0.32);
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.quadraticCurveTo(x + w - c, y + c, x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.quadraticCurveTo(x + w - c, y + h - c, x + w - c, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.quadraticCurveTo(x + c, y + h - c, x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.quadraticCurveTo(x + c, y + c, x + c, y);
    ctx.closePath();
  }

  function royalCrownRectPath(ctx, x, y, w, h, cut) {
    const c = Math.min(cut, w * 0.28, h * 0.28);
    const midX = x + w * 0.5;
    const midY = y + h * 0.5;
    const peak = Math.min(3.5, c * 0.55);
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(midX - c * 0.9, y);
    ctx.lineTo(midX, y - peak);
    ctx.lineTo(midX + c * 0.9, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w, midY - c * 0.7);
    ctx.lineTo(x + w + peak * 0.65, midY);
    ctx.lineTo(x + w, midY + c * 0.7);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(midX + c * 0.9, y + h);
    ctx.lineTo(midX, y + h + peak);
    ctx.lineTo(midX - c * 0.9, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x, midY + c * 0.7);
    ctx.lineTo(x - peak * 0.65, midY);
    ctx.lineTo(x, midY - c * 0.7);
    ctx.lineTo(x, y + c);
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

  function tileOutlinePath(ctx, id, x, y, w, h) {
    const unit = Math.min(w, h);
    if (id === 'perak') {
      chamferRectPath(ctx, x, y, w, h, Math.max(4, unit * 0.22));
    } else if (id === 'safir') {
      starNotchRectPath(ctx, x, y, w, h, Math.max(4, unit * 0.22));
    } else if (id === 'mahkota') {
      royalCrownRectPath(ctx, x, y, w, h, Math.max(4, unit * 0.19));
    } else {
      roundRectPath(ctx, x, y, w, h, Math.max(4, unit * 0.19));
    }
  }

  function drawPip(ctx, id, x, y, r, val, time) {
    const pal = PIP_COLORS[id] || PIP_COLORS.dasar;
    const col = pal[val] || '#222222';

    if (id === 'safir') {
      // Titik berbentuk bintang 4-sudut menyala
      const glow = 0.26 + 0.14 * Math.sin(time * 4.5 + x * 0.08 + y * 0.08);
      ctx.fillStyle = col;
      ctx.globalAlpha = glow;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.65, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;

      starPath(ctx, x, y, r * 1.38, r * 0.46, 4, Math.PI * 0.25);
      ctx.fillStyle = col;
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.42, 0, TAU);
      ctx.fill();
    } else if (id === 'mahkota') {
      // Titik permata berfaset berlian/rubi/safir berbingkai emas
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.24);
      ctx.lineTo(x + r * 1.12, y);
      ctx.lineTo(x, y + r * 1.24);
      ctx.lineTo(x - r * 1.12, y);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = '#ffd95e';
      ctx.lineWidth = Math.max(0.9, r * 0.34);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.72);
      ctx.lineTo(x + r * 0.48, y - r * 0.1);
      ctx.lineTo(x, y + r * 0.15);
      ctx.lineTo(x - r * 0.48, y - r * 0.1);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'perak') {
      // Titik berbingkai cincin perak
      ctx.beginPath();
      ctx.arc(x, y, r * 1.18, 0, TAU);
      ctx.fillStyle = '#d7e4f5';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, r * 0.94, 0, TAU);
      ctx.fillStyle = col;
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.3, 0, TAU);
      ctx.fill();
    } else {
      // Batu Putih klasik: titik cekung tegas dengan sorot lembut
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = col;
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.beginPath();
      ctx.arc(x - r * 0.26, y - r * 0.28, r * 0.28, 0, TAU);
      ctx.fill();
    }
  }

  function drawHalfPips(ctx, id, cx, cy, halfW, halfH, val, time) {
    const pts = PIP_MAP[val];
    if (!pts || !pts.length) return;
    const minSide = Math.min(halfW, halfH);
    const spreadX = halfW * 0.42;
    const spreadY = halfH * 0.42;
    const pipR = Math.max(2.1, minSide * (val === 1 ? 0.165 : val === 6 ? 0.118 : 0.132));
    for (let i = 0; i < pts.length; i++) {
      const px = cx + pts[i][0] * spreadX;
      const py = cy + pts[i][1] * spreadY;
      drawPip(ctx, id, px, py, pipR, val, time);
    }
  }

  /** Gambar 1 kartu domino lengkap di (cx, cy) ukuran (w, h).
      orientation: 'H' (kiri=valA, kanan=valB) atau 'V' (atas=valA, bawah=valB). */
  function drawTile(ctx, id, cx, cy, w, h, valA, valB, orientation, time, opts) {
    const o = opts || {};
    const t = window.Supis && window.Supis.reducedMotion ? 0 : (time || 0);
    const x = cx - w * 0.5;
    const y = cy - h * 0.5;
    const depth = Math.max(2.5, Math.min(5.5, Math.min(w, h) * 0.1));
    const isH = orientation === 'H';

    ctx.save();
    if (o.alpha !== undefined && o.alpha < 1) ctx.globalAlpha = o.alpha;

    // 1. Bayangan dasar
    tileOutlinePath(ctx, id, x + 2, y + depth + 2.5, w, h);
    ctx.fillStyle = 'rgba(5, 8, 12, 0.36)';
    ctx.fill();

    // 2. Sisi ketebalan 3D batu
    tileOutlinePath(ctx, id, x, y + depth, w, h);
    if (id === 'perak') ctx.fillStyle = '#7e90a8';
    else if (id === 'safir') ctx.fillStyle = '#09112b';
    else if (id === 'mahkota') ctx.fillStyle = '#8c5a08';
    else ctx.fillStyle = '#c4b08e';
    ctx.fill();

    // 3. Permukaan utama kartu
    tileOutlinePath(ctx, id, x, y, w, h);
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    if (id === 'perak') {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#e8eef7');
      g.addColorStop(1, '#c3d0e3');
    } else if (id === 'safir') {
      g.addColorStop(0, '#1e356e');
      g.addColorStop(0.5, '#111e47');
      g.addColorStop(1, '#090f26');
    } else if (id === 'mahkota') {
      g.addColorStop(0, '#fff4b8');
      g.addColorStop(0.38, '#f5c747');
      g.addColorStop(0.78, '#d49317');
      g.addColorStop(1, '#a86b08');
    } else {
      g.addColorStop(0, '#fffdf7');
      g.addColorStop(0.6, '#f8f0dc');
      g.addColorStop(1, '#e8dac0');
    }
    ctx.fillStyle = g;
    ctx.fill();

    // 4. Tekstur permukaan khas skin (marmer, malam berbintang, ukiran emas)
    ctx.save();
    tileOutlinePath(ctx, id, x, y, w, h);
    ctx.clip();

    if (id === 'perak') {
      // Urat marmer diagonal berkilau
      ctx.strokeStyle = 'rgba(128, 152, 186, 0.36)';
      ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.045);
      ctx.beginPath();
      ctx.moveTo(x - 4, y + h * 0.25);
      ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.14, x + w + 4, y + h * 0.44);
      ctx.moveTo(x - 4, y + h * 0.72);
      ctx.quadraticCurveTo(x + w * 0.55, y + h * 0.58, x + w + 4, y + h * 0.88);
      ctx.stroke();

      // Kilau marmer bergerak halus
      const sweep = ((t * 0.35 + (cx + cy) * 0.002) % 1.8) - 0.4;
      const sx = x + w * sweep;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx + w * 0.22, y);
      ctx.lineTo(sx - w * 0.08, y + h);
      ctx.lineTo(sx - w * 0.3, y + h);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'safir') {
      // Kilau bintang halus di latar batu malam
      const pulse = 0.22 + 0.12 * Math.sin(t * 2.8 + cx * 0.05);
      ctx.fillStyle = 'rgba(110, 214, 255, ' + pulse.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(x + w * 0.22, y + h * 0.2, 1.3, 0, TAU);
      ctx.arc(x + w * 0.78, y + h * 0.82, 1.4, 0, TAU);
      ctx.fill();
    } else if (id === 'mahkota') {
      // Bingkai ukir dalam ganda & kilau mahkota
      const inset = Math.max(2.5, Math.min(w, h) * 0.08);
      chamferRectPath(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(2, inset * 1.1));
      ctx.strokeStyle = 'rgba(122, 68, 0, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const shine = ((t * 0.4 + cx * 0.003) % 2.1) - 0.5;
      const gx = x + w * shine;
      ctx.fillStyle = 'rgba(255, 252, 224, 0.3)';
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + w * 0.18, y);
      ctx.lineTo(gx - w * 0.1, y + h);
      ctx.lineTo(gx - w * 0.28, y + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 5. Bingkai tepi kartu
    tileOutlinePath(ctx, id, x, y, w, h);
    if (o.selected) {
      ctx.strokeStyle = '#fff59d';
      ctx.lineWidth = 3.2;
    } else if (o.playable) {
      ctx.strokeStyle = id === 'safir' ? '#6be8ff' : '#ffd54f';
      ctx.lineWidth = 2.6;
    } else if (o.highlight) {
      ctx.strokeStyle = o.highlight;
      ctx.lineWidth = 2.5;
    } else {
      ctx.strokeStyle =
        id === 'perak' ? '#566d8c' :
        id === 'safir' ? '#5cc8ff' :
        id === 'mahkota' ? '#704100' :
        '#59442c';
      ctx.lineWidth = Math.max(1.2, Math.min(w, h) * 0.04);
    }
    ctx.stroke();

    // 6. Garis pemisah tengah + pin klasik / mahkota mini
    const insetDiv = Math.max(4, Math.min(w, h) * 0.14);
    ctx.strokeStyle =
      id === 'perak' ? '#7b92b0' :
      id === 'safir' ? '#52beff' :
      id === 'mahkota' ? '#754600' :
      '#8f7450';
    ctx.lineWidth = Math.max(1.4, Math.min(w, h) * 0.048);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (isH) {
      ctx.moveTo(cx, y + insetDiv);
      ctx.lineTo(cx, y + h - insetDiv);
    } else {
      ctx.moveTo(x + insetDiv, cy);
      ctx.lineTo(x + w - insetDiv, cy);
    }
    ctx.stroke();

    // Pin tengah batu
    const pinR = Math.max(1.8, Math.min(w, h) * 0.068);
    ctx.beginPath();
    if (id === 'mahkota') {
      starPath(ctx, cx, cy, pinR * 1.5, pinR * 0.65, 4, 0);
      ctx.fillStyle = '#fff3ad';
      ctx.fill();
      ctx.strokeStyle = '#754600';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else {
      ctx.arc(cx, cy, pinR, 0, TAU);
      ctx.fillStyle = id === 'perak' ? '#b8cae3' : id === 'safir' ? '#7ce3ff' : '#d6a247';
      ctx.fill();
    }

    // 7. Gambar titik kedua belahan
    if (isH) {
      drawHalfPips(ctx, id, cx - w * 0.25, cy, w * 0.46, h * 0.86, valA, t);
      drawHalfPips(ctx, id, cx + w * 0.25, cy, w * 0.46, h * 0.86, valB, t);
    } else {
      drawHalfPips(ctx, id, cx, cy - h * 0.25, w * 0.86, h * 0.46, valA, t);
      drawHalfPips(ctx, id, cx, cy + h * 0.25, w * 0.86, h * 0.46, valB, t);
    }

    // 8. Lapisan redup bila kartu tidak bisa dimainkan di tangan pemain
    if (o.dim) {
      tileOutlinePath(ctx, id, x, y, w, h);
      ctx.fillStyle = 'rgba(10, 14, 20, 0.42)';
      ctx.fill();
    }

    ctx.restore();
  }

  /** Punggung kartu untuk tangan lawan di pinggir meja. */
  function drawBack(ctx, id, cx, cy, w, h) {
    const x = cx - w * 0.5;
    const y = cy - h * 0.5;
    ctx.save();
    tileOutlinePath(ctx, id, x, y, w, h);
    ctx.fillStyle =
      id === 'perak' ? '#3b4b63' :
      id === 'safir' ? '#0f204d' :
      id === 'mahkota' ? '#5e1429' :
      '#7a3c19';
    ctx.fill();
    ctx.strokeStyle =
      id === 'perak' ? '#c9daf2' :
      id === 'safir' ? '#59c7ff' :
      id === 'mahkota' ? '#ffd454' :
      '#e3b25d';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Ornamen kecil di tengah punggung
    ctx.fillStyle =
      id === 'perak' ? '#d8e6fa' :
      id === 'safir' ? '#7ce3ff' :
      id === 'mahkota' ? '#ffe070' :
      '#f0c678';
    starPath(ctx, cx, cy, Math.min(w, h) * 0.24, Math.min(w, h) * 0.1, 4, 0);
    ctx.fill();
    ctx.restore();
  }

  function spawnFx(particles, rings, id, x, y, kind, rng) {
    const rand = rng || (() => 0.5);
    const theme = THEMES[id] || THEMES.dasar;
    const isBig = kind === 'special' || kind === 'win';
    const isMahkota = id === 'mahkota';
    const count = isBig ? 22 : isMahkota ? 14 : id === 'safir' ? 11 : 8;

    rings.push({
      x,
      y,
      r: isBig ? 14 : 10,
      maxR: isBig ? 64 : isMahkota ? 42 : 34,
      life: isBig ? 0.52 : 0.36,
      maxLife: isBig ? 0.52 : 0.36,
      color: isBig ? '#ffe46b' : theme.tableRim,
    });

    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (rand() - 0.5) * 0.55;
      const spd = (isBig ? 150 : 95) * (0.45 + rand() * 0.85);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 22,
        r: (isBig ? 4.2 : 2.8) + rand() * 2.2,
        life: 0.34 + rand() * 0.26,
        maxLife: 0.6,
        color: theme.spark[i % theme.spark.length],
        shape: id === 'safir' || isMahkota || isBig ? 'star' : id === 'perak' ? 'diamond' : 'circle',
      });
    }
  }

  function preview(ctx, w, h, id, time) {
    const t = window.Supis && window.Supis.reducedMotion ? 0 : (time || 0);
    const theme = THEMES[id] || THEMES.dasar;
    ctx.save();

    // Bingkai kayu / marmer meja mini
    ctx.fillStyle = theme.tableOuter;
    ctx.fillRect(0, 0, w, h);

    const pad = 8;
    roundRectPath(ctx, pad, pad, w - pad * 2, h - pad * 2, 10);
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 6, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    bg.addColorStop(0, theme.feltA);
    bg.addColorStop(1, theme.feltB);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = theme.tableRim;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    const s = Math.min(w / 190, h / 128);
    const tw = 56 * s;
    const th = 30 * s;
    const cy = h * 0.54;

    // 3 batu domino menyambung di meja: [3|6] -> Balak [6|6] tegak -> [6|2] mendarat halus
    drawTile(ctx, id, w * 0.26, cy, tw, th, 3, 6, 'H', t);
    drawTile(ctx, id, w * 0.5, cy, th, tw, 6, 6, 'V', t, { highlight: id === 'mahkota' ? '#ffe066' : null });

    const dropBounce = Math.abs(Math.sin(t * 2.6)) * 6 * s;
    drawTile(ctx, id, w * 0.74, cy - dropBounce, tw, th, 6, 2, 'H', t, { playable: true });

    // Percikan khas Batu Emas & Batu Malam di pratinjau toko
    if (id === 'mahkota' || id === 'safir') {
      for (let i = 0; i < 6; i++) {
        const a = t * 1.1 + (i * TAU) / 6;
        const px = w * 0.5 + Math.cos(a) * w * 0.34;
        const py = h * 0.24 + Math.sin(a * 1.4) * h * 0.08;
        ctx.fillStyle = id === 'mahkota' ? 'rgba(255, 224, 102, 0.85)' : 'rgba(115, 226, 255, 0.85)';
        starPath(ctx, px, py, 5 * s, 1.8 * s, 4, a);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    data[id] = {
      id,
      theme: THEMES[id],
      drawTile: (ctx, cx, cy, w, h, a, b, ori, time, opts) => drawTile(ctx, id, cx, cy, w, h, a, b, ori, time, opts),
      drawBack: (ctx, cx, cy, w, h) => drawBack(ctx, id, cx, cy, w, h),
      spawnFx: (particles, rings, x, y, kind, rng) => spawnFx(particles, rings, id, x, y, kind, rng),
    };
  }

  skins.define('domino-raja', data, preview);
})();
