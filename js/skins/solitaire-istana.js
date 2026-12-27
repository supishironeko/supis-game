/* Solitaire Istana - 4 skin kartu yang mengubah bentuk (dasar, perak, safir, mahkota). */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const RANK_LABELS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

  const THEMES = {
    dasar: {
      name: 'Kartu Batik',
      feltA: '#155c42',
      feltB: '#0b3827',
      trim: '#e2b046',
      slotFill: 'rgba(6, 28, 20, 0.42)',
      slotBorder: 'rgba(236, 198, 108, 0.52)',
      barBg: '#13241d',
      barBorder: '#d9a441',
      faceTop: '#fffefb',
      faceBot: '#f5efe0',
      faceBorder: '#4f3a22',
      backA: '#7a2229',
      backB: '#4a1218',
      backAccent: '#ebb854',
      spark: ['#ffe484', '#fff5cc', '#e8a738'],
    },
    perak: {
      name: 'Kartu Perunggu',
      feltA: '#21454d',
      feltB: '#11262c',
      trim: '#d4a36a',
      slotFill: 'rgba(10, 22, 26, 0.45)',
      slotBorder: 'rgba(218, 173, 114, 0.56)',
      barBg: '#162024',
      barBorder: '#c99357',
      faceTop: '#ffffff',
      faceBot: '#ede8de',
      faceBorder: '#6e4c26',
      backA: '#5c3c20',
      backB: '#2e1c0e',
      backAccent: '#e8bc7d',
      spark: ['#f4cfa0', '#ffffff', '#d49a55'],
    },
    safir: {
      name: 'Kartu Samudra',
      feltA: '#0f3d66',
      feltB: '#08203a',
      trim: '#5cd8ff',
      slotFill: 'rgba(6, 18, 36, 0.46)',
      slotBorder: 'rgba(92, 216, 255, 0.56)',
      barBg: '#0a192e',
      barBorder: '#4cc3f0',
      faceTop: '#fcfeff',
      faceBot: '#e8f4fc',
      faceBorder: '#164d7a',
      backA: '#0d4e82',
      backB: '#072447',
      backAccent: '#70e8ff',
      spark: ['#7ceeff', '#ffffff', '#3cc6ff', '#9bf7e4'],
    },
    mahkota: {
      name: 'Kartu Kerajaan',
      feltA: '#4f1629',
      feltB: '#2a0915',
      trim: '#ffd659',
      slotFill: 'rgba(26, 6, 14, 0.48)',
      slotBorder: 'rgba(255, 214, 89, 0.62)',
      barBg: '#240b14',
      barBorder: '#ffd454',
      faceTop: '#fffdf7',
      faceBot: '#faefd4',
      faceBorder: '#8c5a08',
      backA: '#8c142e',
      backB: '#470817',
      backAccent: '#ffe06b',
      spark: ['#ffe46b', '#fff8d4', '#ffb338', '#ff6b8b'],
    },
  };

  /* ---------- Bentuk Garis Tepi Kartu (4 Bentuk Berbeda) ---------- */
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
    const c = Math.min(cut, w * 0.25, h * 0.25);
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

  function waveNotchRectPath(ctx, x, y, w, h, cut) {
    const c = Math.min(cut, w * 0.24, h * 0.24);
    const midX = x + w * 0.5;
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.quadraticCurveTo(midX, y - 2, x + w - c, y);
    ctx.quadraticCurveTo(x + w - c * 0.65, y + c * 0.65, x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.quadraticCurveTo(x + w - c * 0.65, y + h - c * 0.65, x + w - c, y + h);
    ctx.quadraticCurveTo(midX, y + h + 2, x + c, y + h);
    ctx.quadraticCurveTo(x + c * 0.65, y + h - c * 0.65, x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.quadraticCurveTo(x + c * 0.65, y + c * 0.65, x + c, y);
    ctx.closePath();
  }

  function crownRectPath(ctx, x, y, w, h, cut) {
    const c = Math.min(cut, w * 0.22, h * 0.22);
    const midX = x + w * 0.5;
    const peak = Math.min(3.5, c * 0.6);
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(midX - c * 1.1, y);
    ctx.lineTo(midX, y - peak);
    ctx.lineTo(midX + c * 1.1, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(midX + c * 1.1, y + h);
    ctx.lineTo(midX, y + h + peak);
    ctx.lineTo(midX - c * 1.1, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.closePath();
  }

  function cardOutlinePath(ctx, id, x, y, w, h) {
    if (id === 'perak') chamferRectPath(ctx, x, y, w, h, 7);
    else if (id === 'safir') waveNotchRectPath(ctx, x, y, w, h, 7);
    else if (id === 'mahkota') crownRectPath(ctx, x, y, w, h, 6.5);
    else roundRectPath(ctx, x, y, w, h, 7);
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

  /* ---------- Simbol Jenis Kartu Vektor Super Tajam (0:♠, 1:♥, 2:♣, 3:♦) ---------- */
  function drawSuitIcon(ctx, suit, cx, cy, size, color) {
    const r = size * 0.5;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();

    if (suit === 1) {
      // Hati ♥
      ctx.moveTo(cx, cy + r * 0.92);
      ctx.bezierCurveTo(cx - r * 1.15, cy + r * 0.15, cx - r * 1.05, cy - r * 0.95, cx, cy - r * 0.25);
      ctx.bezierCurveTo(cx + r * 1.05, cy - r * 0.95, cx + r * 1.15, cy + r * 0.15, cx, cy + r * 0.92);
      ctx.closePath();
      ctx.fill();
    } else if (suit === 3) {
      // Wajik ♦
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.84, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r * 0.84, cy);
      ctx.closePath();
      ctx.fill();
    } else if (suit === 0) {
      // Sekop ♠
      ctx.moveTo(cx, cy - r * 0.98);
      ctx.bezierCurveTo(cx + r * 1.12, cy - r * 0.08, cx + r * 1.02, cy + r * 0.72, cx + r * 0.16, cy + r * 0.36);
      ctx.lineTo(cx + r * 0.42, cy + r * 0.95);
      ctx.lineTo(cx - r * 0.42, cy + r * 0.95);
      ctx.lineTo(cx - r * 0.16, cy + r * 0.36);
      ctx.bezierCurveTo(cx - r * 1.02, cy + r * 0.72, cx - r * 1.12, cy - r * 0.08, cx, cy - r * 0.98);
      ctx.closePath();
      ctx.fill();
    } else {
      // Keriting ♣
      const cr = r * 0.44;
      ctx.arc(cx, cy - r * 0.38, cr, 0, TAU);
      ctx.moveTo(cx - r * 0.42 + cr, cy + r * 0.14);
      ctx.arc(cx - r * 0.42, cy + r * 0.14, cr, 0, TAU);
      ctx.moveTo(cx + r * 0.42 + cr, cy + r * 0.14);
      ctx.arc(cx + r * 0.42, cy + r * 0.14, cr, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.05);
      ctx.lineTo(cx + r * 0.36, cy + r * 0.95);
      ctx.lineTo(cx - r * 0.36, cy + r * 0.95);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMiniCrown(ctx, cx, cy, w, h, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.5, cy + h * 0.45);
    ctx.lineTo(cx - w * 0.5, cy - h * 0.18);
    ctx.lineTo(cx - w * 0.22, cy + h * 0.06);
    ctx.lineTo(cx, cy - h * 0.5);
    ctx.lineTo(cx + w * 0.22, cy + h * 0.06);
    ctx.lineTo(cx + w * 0.5, cy - h * 0.18);
    ctx.lineTo(cx + w * 0.5, cy + h * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ---------- Gambar Muka Kartu ---------- */
  function drawCardFace(ctx, id, x, y, w, h, suit, rank, time, opts) {
    const o = opts || {};
    const theme = THEMES[id] || THEMES.dasar;
    const t = window.Supis && window.Supis.reducedMotion ? 0 : (time || 0);
    const isRed = (suit & 1) === 1;
    const ink = isRed ? '#d61f2c' : '#141923';
    const label = RANK_LABELS[rank] || String(rank);

    ctx.save();
    if (o.alpha !== undefined && o.alpha < 1) ctx.globalAlpha = o.alpha;

    // 1. Bayangan ringan tanpa shadowBlur
    const shOff = o.lifted ? 5 : 2;
    cardOutlinePath(ctx, id, x + shOff * 0.7, y + shOff, w, h);
    ctx.fillStyle = o.lifted ? 'rgba(4, 8, 12, 0.46)' : 'rgba(4, 8, 12, 0.28)';
    ctx.fill();

    // 2. Permukaan kartu terang berdaya baca tinggi
    cardOutlinePath(ctx, id, x, y, w, h);
    const bg = ctx.createLinearGradient(x, y, x, y + h);
    bg.addColorStop(0, theme.faceTop);
    bg.addColorStop(1, theme.faceBot);
    ctx.fillStyle = bg;
    ctx.fill();

    // 3. Aksen bingkai dalam per skin
    if (id === 'perak') {
      chamferRectPath(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 5);
      ctx.strokeStyle = 'rgba(150, 102, 46, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (id === 'safir') {
      roundRectPath(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 5);
      ctx.strokeStyle = 'rgba(38, 146, 212, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (id === 'mahkota') {
      chamferRectPath(ctx, x + 3, y + 3, w - 6, h - 6, 4.5);
      ctx.strokeStyle = 'rgba(214, 154, 24, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 4. Bingkai tepi & sorotan pilih/petunjuk
    cardOutlinePath(ctx, id, x, y, w, h);
    if (o.hint) {
      const pulse = 0.7 + 0.3 * Math.sin(t * 9);
      ctx.strokeStyle = 'rgba(255, 224, 72, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 3.4;
    } else if (o.selected) {
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 3;
    } else if (o.lifted) {
      ctx.strokeStyle = theme.trim;
      ctx.lineWidth = 2.2;
    } else {
      ctx.strokeStyle = theme.faceBorder;
      ctx.lineWidth = 1.4;
    }
    ctx.stroke();

    // 5. Strip Indeks Atas (Jelas di HP 375px: Angka 19px bold + Ikon Jenis 16px)
    const scaleX = w / 63;
    const rankFont = rank === 10
      ? '800 ' + Math.round(17 * scaleX) + 'px Lexend, sans-serif'
      : '800 ' + Math.round(19 * scaleX) + 'px Lexend, sans-serif';
    ctx.fillStyle = ink;
    ctx.font = rankFont;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 5 * scaleX, y + 14.5 * scaleX);

    drawSuitIcon(ctx, suit, x + w - 13 * scaleX, y + 14 * scaleX, 15.5 * scaleX, ink);

    // 6. Hiasan Tengah (jika kartu tidak tertutup di bawahnya)
    if (!o.compactOnly) {
      const cx = x + w * 0.5;
      const cy = y + h * 0.61;
      if (rank >= 11) {
        // Kartu Kerajaan J, Q, K: lencana mahkota & simbol besar
        roundRectPath(ctx, x + 8 * scaleX, y + 29 * scaleX, w - 16 * scaleX, h - 38 * scaleX, 5);
        ctx.fillStyle = isRed ? 'rgba(214, 31, 44, 0.08)' : 'rgba(20, 25, 35, 0.07)';
        ctx.fill();
        ctx.strokeStyle = id === 'mahkota' ? 'rgba(214, 154, 24, 0.55)' : 'rgba(130, 110, 80, 0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();

        drawMiniCrown(ctx, cx, y + 40 * scaleX, 20 * scaleX, 11 * scaleX, rank === 13 ? '#d99a1e' : rank === 12 ? '#c96a2b' : '#4a6b8c');
        drawSuitIcon(ctx, suit, cx, cy + 7 * scaleX, 25 * scaleX, ink);
      } else if (rank === 1) {
        // As: medali megah
        ctx.beginPath();
        ctx.arc(cx, cy, 18 * scaleX, 0, TAU);
        ctx.fillStyle = isRed ? 'rgba(214, 31, 44, 0.08)' : 'rgba(20, 25, 35, 0.07)';
        ctx.fill();
        drawSuitIcon(ctx, suit, cx, cy, 30 * scaleX, ink);
      } else {
        // 2..10: ikon jenis besar & angka lembut di pojok kanan bawah
        drawSuitIcon(ctx, suit, cx, cy, 28 * scaleX, ink);
      }

      // Indeks mini kanan bawah
      ctx.font = '700 ' + Math.round(11.5 * scaleX) + 'px Lexend, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = isRed ? 'rgba(214, 31, 44, 0.72)' : 'rgba(20, 25, 35, 0.68)';
      ctx.fillText(label, x + w - 5 * scaleX, y + h - 4 * scaleX);
    }

    ctx.restore();
  }

  /* ---------- Gambar Punggung Kartu (Motif Khas per Skin) ---------- */
  function drawCardBack(ctx, id, x, y, w, h, time, opts) {
    const o = opts || {};
    const theme = THEMES[id] || THEMES.dasar;
    const t = window.Supis && window.Supis.reducedMotion ? 0 : (time || 0);

    ctx.save();
    // Bayangan
    cardOutlinePath(ctx, id, x + 1.5, y + 2, w, h);
    ctx.fillStyle = 'rgba(4, 8, 12, 0.28)';
    ctx.fill();

    // Latar punggung
    cardOutlinePath(ctx, id, x, y, w, h);
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, theme.backA);
    g.addColorStop(1, theme.backB);
    ctx.fillStyle = g;
    ctx.fill();

    // Klip motif dalam punggung
    ctx.save();
    cardOutlinePath(ctx, id, x + 3, y + 3, w - 6, h - 6);
    ctx.clip();

    const cx = x + w * 0.5;
    const cy = y + h * 0.5;

    if (id === 'perak') {
      // Ukiran Perunggu: garis geometris belah ketupat ganda & medali tembaga
      ctx.strokeStyle = 'rgba(235, 188, 122, 0.45)';
      ctx.lineWidth = 1.2;
      for (let d = -h; d <= w + h; d += 12) {
        ctx.beginPath();
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d - h * 0.6, y + h);
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d + h * 0.6, y + h);
        ctx.stroke();
      }
      ctx.fillStyle = '#472c16';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 17);
      ctx.lineTo(cx + 13, cy);
      ctx.lineTo(cx, cy + 17);
      ctx.lineTo(cx - 13, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f2c786';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (id === 'safir') {
      // Ombak Samudra Nusantara: busur gelombang berlapis
      ctx.strokeStyle = 'rgba(115, 232, 255, 0.44)';
      ctx.lineWidth = 1.4;
      const shift = (t * 6) % 16;
      for (let row = -12; row <= h + 16; row += 12) {
        for (let col = -16; col <= w + 16; col += 16) {
          ctx.beginPath();
          ctx.arc(x + col + ((row / 12) % 2 ? 8 : 0), y + row + shift * 0.2, 8, Math.PI, TAU);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#08274a';
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#7ceeff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      starPath(ctx, cx, cy, 7.5, 3, 4, 0);
      ctx.fillStyle = '#9cf4ff';
      ctx.fill();
    } else if (id === 'mahkota') {
      // Kartu Kerajaan: motif belah ketupat merah-emas + mahkota kerajaan di tengah
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.32)';
      ctx.lineWidth = 1;
      for (let row = 0; row < h + 14; row += 14) {
        for (let col = 0; col < w + 14; col += 14) {
          ctx.beginPath();
          ctx.moveTo(x + col, y + row - 5);
          ctx.lineTo(x + col + 5, y + row);
          ctx.lineTo(x + col, y + row + 5);
          ctx.lineTo(x + col - 5, y + row);
          ctx.closePath();
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#5c0c1f';
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      drawMiniCrown(ctx, cx, cy, 18, 12, '#ffe066');
    } else {
      // Kartu Batik (dasar): motif kawung Nusantara hangat
      ctx.strokeStyle = 'rgba(235, 184, 84, 0.44)';
      ctx.lineWidth = 1.2;
      const step = 14;
      for (let gy = 7; gy < h; gy += step) {
        for (let gx = 7; gx < w; gx += step) {
          ctx.beginPath();
          ctx.ellipse(x + gx, y + gy, 5.5, 3.2, Math.PI * 0.25, 0, TAU);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(x + gx, y + gy, 5.5, 3.2, -Math.PI * 0.25, 0, TAU);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#59161d';
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#f2c464';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      starPath(ctx, cx, cy, 7, 3, 4, Math.PI * 0.25);
      ctx.fillStyle = '#f7d27a';
      ctx.fill();
    }
    ctx.restore();

    // Bingkai dalam & tepi luar punggung
    cardOutlinePath(ctx, id, x + 3, y + 3, w - 6, h - 6);
    ctx.strokeStyle = theme.backAccent;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    cardOutlinePath(ctx, id, x, y, w, h);
    ctx.strokeStyle = o.hint ? '#ffe052' : '#fff4d4';
    ctx.lineWidth = o.hint ? 2.8 : 1.3;
    ctx.stroke();

    ctx.restore();
  }

  /* ---------- Efek Partikel per Skin ---------- */
  function spawnFx(particles, rings, id, x, y, kind, rng) {
    const rand = rng || (() => 0.5);
    const theme = THEMES[id] || THEMES.dasar;
    const isFlip = kind === 'flip';
    const isComplete = kind === 'complete' || kind === 'win';
    const isFound = kind === 'foundation';

    if (isFlip && id === 'safir') {
      // Gelombang safir saat kartu dibuka!
      rings.push({
        x,
        y,
        r: 10,
        maxR: 48,
        life: 0.44,
        maxLife: 0.44,
        color: '#6ce8ff',
      });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + rand() * 0.4;
        const spd = 55 + rand() * 55;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 12,
          r: 2.5 + rand() * 1.8,
          life: 0.36 + rand() * 0.18,
          maxLife: 0.54,
          color: theme.spark[i % theme.spark.length],
          shape: 'circle',
        });
      }
      return;
    }

    if (isComplete || (isFound && id === 'mahkota')) {
      const count = isComplete ? 24 : 12;
      rings.push({
        x,
        y,
        r: 12,
        maxR: isComplete ? 68 : 44,
        life: 0.48,
        maxLife: 0.48,
        color: id === 'mahkota' ? '#ffe066' : theme.trim,
      });
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + (rand() - 0.5) * 0.4;
        const spd = (isComplete ? 145 : 95) * (0.45 + rand() * 0.8);
        particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 28,
          r: (isComplete ? 4.2 : 3.2) + rand() * 2,
          life: 0.42 + rand() * 0.3,
          maxLife: 0.72,
          color: theme.spark[i % theme.spark.length],
          shape: id === 'mahkota' || isComplete ? 'star' : 'diamond',
        });
      }
      return;
    }

    // Percikan halus umum saat kartu naik fondasi / buka kartu
    const count = isFound ? 9 : 5;
    if (isFound) {
      rings.push({
        x,
        y,
        r: 10,
        maxR: 36,
        life: 0.34,
        maxLife: 0.34,
        color: theme.trim,
      });
    }
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + rand() * 0.5;
      const spd = 65 + rand() * 55;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 16,
        r: 2.3 + rand() * 1.5,
        life: 0.28 + rand() * 0.2,
        maxLife: 0.48,
        color: theme.spark[i % theme.spark.length],
        shape: id === 'perak' ? 'diamond' : 'circle',
      });
    }
  }

  /* ---------- Pratinjau Toko Skin (tanpa state luar, aman saat reducedMotion) ---------- */
  function preview(ctx, w, h, id, time) {
    const t = window.Supis && window.Supis.reducedMotion ? 0 : (time || 0);
    const theme = THEMES[id] || THEMES.dasar;
    ctx.save();

    // Latar meja beludru mini
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 8, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    bg.addColorStop(0, theme.feltA);
    bg.addColorStop(1, theme.feltB);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    roundRectPath(ctx, 6, 6, w - 12, h - 12, 8);
    ctx.strokeStyle = theme.trim;
    ctx.lineWidth = 2;
    ctx.stroke();

    const s = Math.min(w / 180, h / 128);
    const cw = 52 * s;
    const ch = 74 * s;
    const cx = w * 0.5;
    const cy = h * 0.56;
    const bob = Math.sin(t * 2.4) * 3 * s;

    // Riak gelombang safir di belakang kartu untuk Kartu Samudra
    if (id === 'safir') {
      const wave = (t * 0.9) % 1;
      ctx.strokeStyle = 'rgba(112, 232, 255, ' + (0.65 * (1 - wave)).toFixed(2) + ')';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.arc(cx, cy, (22 + wave * 38) * s, 0, TAU);
      ctx.stroke();
    }

    // Kartu 1 (kiri, punggung)
    ctx.save();
    ctx.translate(cx - 32 * s, cy + 4 * s);
    ctx.rotate(-0.22);
    drawCardBack(ctx, id, -cw * 0.5, -ch * 0.5, cw, ch, t);
    ctx.restore();

    // Kartu 2 (tengah, As Hati ♥)
    ctx.save();
    ctx.translate(cx, cy - 3 * s - bob * 0.5);
    drawCardFace(ctx, id, -cw * 0.5, -ch * 0.5, cw, ch, 1, 1, t);
    ctx.restore();

    // Kartu 3 (kanan, Raja Sekop ♠)
    ctx.save();
    ctx.translate(cx + 32 * s, cy + 3 * s + bob * 0.4);
    ctx.rotate(0.2);
    drawCardFace(ctx, id, -cw * 0.5, -ch * 0.5, cw, ch, 0, 13, t);
    ctx.restore();

    // Serbuk emas mengambang untuk Kartu Kerajaan
    if (id === 'mahkota') {
      for (let i = 0; i < 7; i++) {
        const a = t * 1.15 + (i * TAU) / 7;
        const px = cx + Math.cos(a) * w * 0.34;
        const py = h * 0.22 + Math.sin(a * 1.6) * h * 0.1;
        ctx.fillStyle = 'rgba(255, 224, 102, 0.9)';
        starPath(ctx, px, py, 4.8 * s, 1.8 * s, 4, a);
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
      drawSuitIcon,
      drawCardFace: (ctx, x, y, w, h, suit, rank, time, opts) =>
        drawCardFace(ctx, id, x, y, w, h, suit, rank, time, opts),
      drawCardBack: (ctx, x, y, w, h, time, opts) =>
        drawCardBack(ctx, id, x, y, w, h, time, opts),
      spawnFx: (particles, rings, x, y, kind, rng) =>
        spawnFx(particles, rings, id, x, y, kind, rng),
    };
  }

  skins.define('solitaire-istana', data, preview);
})();
