/* Koki Kilat • 4 skin dapur & piring Nusantara (warung, neon, keraton, bintang).
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    warung: {
      bgTop: '#24120c',
      bgMid: '#3a1f14',
      bgBot: '#21100a',
      wood: '#2d1911',
      woodGrain: '#402418',
      accent: '#ffbe4f',
      secondary: '#e85d2a',
      bulbColors: ['#ffe28a', '#ffcf61', '#ffd978'],
      plateOuter: '#f7eedc',
      plateInner: '#fff9ef',
      plateRim: '#c9432b',
      plateAccent: '#2c8a56',
      glow: '#ffb84d',
      spark: ['#ffe07d', '#ff9d42', '#fff7dc'],
    },
    neon: {
      bgTop: '#130b24',
      bgMid: '#24143e',
      bgBot: '#100a21',
      wood: '#1e1330',
      woodGrain: '#2c1c45',
      accent: '#35f2ff',
      secondary: '#ff4fd8',
      bulbColors: ['#35f2ff', '#ff4fd8', '#ffe359'],
      plateOuter: '#1a1638',
      plateInner: '#24204c',
      plateRim: '#35f2ff',
      plateAccent: '#ff4fd8',
      glow: '#35f2ff',
      spark: ['#35f2ff', '#ff5ce1', '#ffffff'],
    },
    keraton: {
      bgTop: '#1d100a',
      bgMid: '#3d2211',
      bgBot: '#190d07',
      wood: '#331c10',
      woodGrain: '#4c2a17',
      accent: '#f5c542',
      secondary: '#b8681f',
      bulbColors: ['#ffd86b', '#f5b53d', '#ffea99'],
      plateOuter: '#4a2414',
      plateInner: '#613019',
      plateRim: '#f7cc54',
      plateAccent: '#d99829',
      glow: '#f7cc54',
      spark: ['#ffe58a', '#f2a830', '#ffcf6b'],
    },
    bintang: {
      bgTop: '#1d1410',
      bgMid: '#3b2817',
      bgBot: '#18100c',
      wood: '#2e1d13',
      woodGrain: '#442c1c',
      accent: '#ffe073',
      secondary: '#fff5cf',
      bulbColors: ['#fff4bd', '#ffe066', '#ffd24d'],
      plateOuter: '#ffffff',
      plateInner: '#fffdf5',
      plateRim: '#f5c23b',
      plateAccent: '#ffe894',
      glow: '#ffe066',
      spark: ['#fff7bf', '#ffd447', '#ffffff'],
    },
  };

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

  function drawDiamond(ctx, x, y, rx, ry, rot, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.lineTo(rx, 0);
    ctx.lineTo(0, ry);
    ctx.lineTo(-rx, 0);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }

  function drawBatikRing(ctx, cx, cy, rx, ry, count, color, rot) {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const a = rot + (i * TAU) / count;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      drawDiamond(ctx, px, py, 3.2, 2.2, a, color);
    }
    ctx.restore();
  }

  function drawBackdropTint(ctx, id, w, h, time) {
    const th = THEMES[id] || THEMES.warung;
    ctx.save();
    if (id === 'neon') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'rgba(53, 242, 255, 0.08)');
      g.addColorStop(0.5, 'rgba(255, 79, 216, 0.06)');
      g.addColorStop(1, 'rgba(53, 242, 255, 0.07)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // Garis neon halus di tepi meja
      ctx.strokeStyle = 'rgba(53, 242, 255, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, 265);
      ctx.lineTo(w - 8, 265);
      ctx.stroke();
    } else if (id === 'keraton') {
      // Kilau rempah emas hangat dan ukiran tepi meja
      ctx.strokeStyle = 'rgba(247, 204, 84, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(12, 265);
      ctx.lineTo(w - 12, 265);
      ctx.stroke();
      for (let i = 0; i < 11; i++) {
        const bx = 28 + i * ((w - 56) / 10);
        drawDiamond(ctx, bx, 265, 4.5, 2.6, 0, 'rgba(247, 204, 84, 0.65)');
      }
    } else if (id === 'bintang') {
      // Kilau bintang halus di latar atas
      for (let i = 0; i < 7; i++) {
        const sx = 34 + i * 68;
        const sy = 44 + Math.sin(time * 2 + i * 1.4) * 5;
        const pulse = 0.45 + 0.55 * Math.sin(time * 3.2 + i * 1.7);
        ctx.globalAlpha = pulse * 0.55;
        drawStar(ctx, sx, sy, 4.2, 1.7, 4, time * 0.8 + i, '#ffe680');
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(10, 265);
      ctx.lineTo(w - 10, 265);
      ctx.stroke();
    } else {
      // Warung klasik: sinar lampu hangat lembut di area counter
      const warm = ctx.createRadialGradient(w * 0.5, 90, 10, w * 0.5, 90, w * 0.62);
      warm.addColorStop(0, 'rgba(255, 200, 96, 0.08)');
      warm.addColorStop(1, 'rgba(255, 160, 48, 0)');
      ctx.fillStyle = warm;
      ctx.fillRect(0, 0, w, 260);
    }
    ctx.restore();
  }

  function drawPlate(ctx, id, cx, cy, rx, ry, time, opts) {
    const th = THEMES[id] || THEMES.warung;
    const o = opts || {};
    const active = !!o.active;
    const matched = !!o.matched;

    ctx.save();

    // Bayangan piring di atas meja kayu
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, rx + 2, ry + 1, 0, 0, TAU);
    ctx.fill();

    // Aura piring sesuai skin & status aktif/cocok
    if (active || matched || id === 'neon' || id === 'bintang') {
      const auraColor = matched ? '#45ff9a' : active ? th.glow : th.accent;
      const auraR = rx * (matched ? 1.45 : active ? 1.32 : 1.18);
      const aura = ctx.createRadialGradient(cx, cy, rx * 0.35, cx, cy, auraR);
      aura.addColorStop(0, auraColor + (matched ? '66' : active ? '48' : '2a'));
      aura.addColorStop(1, auraColor + '00');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(cx, cy, auraR, ry * 1.42, 0, 0, TAU);
      ctx.fill();
    }

    // Badan piring luar
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    if (id === 'neon') {
      const g = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
      g.addColorStop(0, '#1c1842');
      g.addColorStop(0.5, '#2b1e5c');
      g.addColorStop(1, '#191538');
      ctx.fillStyle = g;
    } else if (id === 'keraton') {
      const g = ctx.createRadialGradient(cx, cy - ry * 0.2, rx * 0.1, cx, cy, rx);
      g.addColorStop(0, '#784020');
      g.addColorStop(0.75, '#4c2413');
      g.addColorStop(1, '#36170b');
      ctx.fillStyle = g;
    } else if (id === 'bintang') {
      const g = ctx.createRadialGradient(cx - rx * 0.2, cy - ry * 0.2, rx * 0.1, cx, cy, rx);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.72, '#fff9e6');
      g.addColorStop(1, '#edd89e');
      ctx.fillStyle = g;
    } else {
      const g = ctx.createRadialGradient(cx - rx * 0.18, cy - ry * 0.18, rx * 0.1, cx, cy, rx);
      g.addColorStop(0, '#fffdf7');
      g.addColorStop(0.78, '#f5ead6');
      g.addColorStop(1, '#dcc8a8');
      ctx.fillStyle = g;
    }
    ctx.fill();

    // Tepi piring khas tiap skin
    ctx.lineWidth = active ? 2.6 : 1.9;
    ctx.strokeStyle = matched ? '#52ff9c' : th.plateRim;
    ctx.stroke();

    // Cekungan dalam piring
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.76, ry * 0.72, 0, 0, TAU);
    ctx.fillStyle = th.plateInner;
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = th.plateAccent + (id === 'warung' ? 'bb' : 'cc');
    ctx.stroke();

    // Ornamen spesifik tiap skin
    if (id === 'warung') {
      // Lis merah-hijau klasik piring warung ayam jago
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#c9432b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.88, ry * 0.86, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (id === 'neon') {
      // Dua cincin cahaya neon berdenyut
      const pulse = 0.65 + 0.35 * Math.sin(time * 5.2);
      ctx.strokeStyle = 'rgba(255, 79, 216, ' + (0.45 + pulse * 0.45).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.89, ry * 0.87, 0, time * 1.4, time * 1.4 + Math.PI * 1.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(53, 242, 255, ' + (0.55 + pulse * 0.4).toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.89, ry * 0.87, 0, time * 1.4 + Math.PI, time * 1.4 + Math.PI * 2.15);
      ctx.stroke();
    } else if (id === 'keraton') {
      // Motif batik kawung emas melingkar di pinggiran piring
      drawBatikRing(ctx, cx, cy, rx * 0.88, ry * 0.86, 12, '#f7cc54', time * 0.25);
    } else if (id === 'bintang') {
      // Bingkai emas berkilau + bintang-bintang kecil di pinggir piring
      ctx.strokeStyle = '#f5c23b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.9, ry * 0.88, 0, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = time * 0.9 + (i * TAU) / 4;
        drawStar(ctx, cx + Math.cos(a) * rx * 0.89, cy + Math.sin(a) * ry * 0.87, 3.6, 1.4, 4, time * 2, '#ffe066');
      }
    }

    ctx.restore();
  }

  function drawCloche(ctx, cx, cy, r, time) {
    ctx.save();
    // Kubah tudung saji emas (Koki Bintang Lima)
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy);
    g.addColorStop(0, '#c78c18');
    g.addColorStop(0.35, '#fff0a6');
    g.addColorStop(0.65, '#f5c036');
    g.addColorStop(1, '#9e680c');
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.92, Math.PI, TAU);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#fff5cc';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pegangan mahkota di puncak tudung
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.96, r * 0.16, 0, TAU);
    ctx.fillStyle = '#ffe98c';
    ctx.fill();
    ctx.strokeStyle = '#9e680c';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Kilau specular
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, Math.PI * 1.15, Math.PI * 1.42);
    ctx.stroke();

    // Bintang rasa berkilau di sekitar tudung
    drawStar(ctx, cx + r * 0.65, cy - r * 0.72, 4.5, 1.8, 4, time * 3, '#fff6b8');
    ctx.restore();
  }

  function drawServeDish(ctx, id, x, y, r, time, opts) {
    const th = THEMES[id] || THEMES.warung;
    const isTea = opts && opts.isTea;
    ctx.save();

    // Jejak kilau melesat
    const aura = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.75);
    aura.addColorStop(0, th.glow + '99');
    aura.addColorStop(1, th.glow + '00');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.75, 0, TAU);
    ctx.fill();

    if (isTea) {
      // Gelas Es Teh melesat
      ctx.fillStyle = '#c46a1c';
      ctx.strokeStyle = '#fff3d6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(x - 10, y - 14, 20, 26);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0f7ff';
      ctx.fillRect(x - 7, y - 11, 6, 6);
      ctx.fillRect(x + 1, y - 8, 5, 5);
    } else {
      drawPlate(ctx, id, x, y + 3, r, r * 0.62, time, { active: true, matched: true });
      if (id === 'bintang') {
        drawCloche(ctx, x, y + 2, r * 0.88, time);
      } else if (id === 'neon') {
        ctx.strokeStyle = '#35f2ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.12, time * 5, time * 5 + Math.PI * 1.3);
        ctx.stroke();
      } else if (id === 'keraton') {
        drawBatikRing(ctx, x, y + 2, r * 1.12, r * 0.78, 6, '#ffe073', time * 3);
      }
    }
    ctx.restore();
  }

  function drawBellAura(ctx, id, cx, cy, r, time, active, ready) {
    const th = THEMES[id] || THEMES.warung;
    if (!active && !ready) return;
    ctx.save();
    const pulse = (Math.sin(time * (active ? 10 : 5)) + 1) * 0.5;
    const col = active ? '#70f7ff' : th.accent;
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.35 + pulse * 0.5;
    ctx.lineWidth = active ? 3 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4 + pulse * 5, 0, TAU);
    ctx.stroke();
    if (active) {
      drawStar(ctx, cx + r * 0.78, cy - r * 0.68, 5, 2, 4, time * 4, '#ffffff');
      drawStar(ctx, cx - r * 0.78, cy - r * 0.68, 4.2, 1.6, 4, -time * 4, '#ffe46b');
    }
    ctx.restore();
  }

  function drawSpark(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'neon') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(p.x - p.size, p.y);
      ctx.lineTo(p.x + p.size, p.y);
      ctx.moveTo(p.x, p.y - p.size);
      ctx.lineTo(p.x, p.y + p.size);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.45, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else if (id === 'keraton') {
      drawDiamond(ctx, p.x, p.y, p.size * 1.15, p.size * 0.72, p.rot || 0, p.color);
    } else if (id === 'bintang') {
      drawStar(ctx, p.x, p.y, p.size * 1.45, p.size * 0.52, 5, p.rot || 0, p.color);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.85, 0, TAU);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPreviewFood(ctx, cx, cy, scale) {
    // Nasi putih pulen
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath();
    ctx.arc(cx - 12 * scale, cy - 2 * scale, 12 * scale, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#dfd0b8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 2 Tusuk Sate Ayam kecap mengkilap
    ctx.strokeStyle = '#d9b073';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 2 * scale, cy + 5 * scale);
    ctx.lineTo(cx + 22 * scale, cy - 10 * scale);
    ctx.moveTo(cx + 2 * scale, cy + 10 * scale);
    ctx.lineTo(cx + 24 * scale, cy - 3 * scale);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 ? '#8f3f19' : '#b85623';
      ctx.beginPath();
      ctx.ellipse(cx + (4 + i * 6) * scale, cy + (1 - i * 3.5) * scale, 4.2 * scale, 2.8 * scale, -0.5, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + (8 + i * 5.5) * scale, cy + (6 - i * 3.2) * scale, 4 * scale, 2.6 * scale, -0.5, 0, TAU);
      ctx.fill();
    }

    // Telur mata sapi mini
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - 10 * scale, cy + 8 * scale, 8 * scale, 5.5 * scale, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffae19';
    ctx.beginPath();
    ctx.arc(cx - 10 * scale, cy + 8 * scale, 3.6 * scale, 0, TAU);
    ctx.fill();

    // Sambal merah menyala
    ctx.fillStyle = '#e52b20';
    ctx.beginPath();
    ctx.arc(cx + 10 * scale, cy + 11 * scale, 4.6 * scale, 0, TAU);
    ctx.fill();
  }

  function preview(ctx, w, h, id, time) {
    const th = THEMES[id] || THEMES.warung;
    const t = time || 0;
    ctx.save();

    // Latar warung pasar malam sesuai skin
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Deretan lampu bohlam pasar malam di atas
    ctx.strokeStyle = '#190d08';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(w * 0.5, 28, w, 14);
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const f = (i + 0.5) / 5;
      const bx = f * w;
      const by = 14 + Math.sin(f * Math.PI) * 10;
      const col = th.bulbColors[i % th.bulbColors.length];
      const glow = ctx.createRadialGradient(bx, by + 3, 1, bx, by + 3, 18);
      glow.addColorStop(0, col + 'bb');
      glow.addColorStop(1, col + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by + 3, 18, 0, TAU);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by + 3, 4.2, 0, TAU);
      ctx.fill();
    }

    // Permukaan meja kayu
    const tableY = h * 0.52;
    ctx.fillStyle = th.wood;
    ctx.fillRect(0, tableY, w, h - tableY);
    ctx.strokeStyle = th.woodGrain;
    ctx.lineWidth = 1.5;
    for (let y = tableY + 12; y < h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Garis aksen tepi meja khas skin
    ctx.strokeStyle = th.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, tableY);
    ctx.lineTo(w, tableY);
    ctx.stroke();

    // Piring utama di tengah dengan hidangan Nusantara
    const cx = w * 0.5;
    const cy = h * 0.67;
    const rx = Math.min(w * 0.28, 54);
    const ry = rx * 0.58;
    drawPlate(ctx, id, cx, cy, rx, ry, t, { active: true, matched: false });
    drawPreviewFood(ctx, cx, cy - 2, rx / 50);

    // Efek khas tiap skin pada pratinjau
    if (id === 'bintang') {
      // Tudung cloche emas terangkat lembut memperlihatkan hidangan
      const lift = 18 + Math.sin(t * 2.5) * 6;
      drawCloche(ctx, cx, cy - lift, rx * 0.86, t);
      for (let i = 0; i < 6; i++) {
        const sx = cx + Math.cos(t * 1.6 + i * 1.1) * (rx * 1.15);
        const sy = cy - 12 + Math.sin(t * 2.1 + i * 1.3) * 24;
        drawStar(ctx, sx, sy, 4.2, 1.6, 5, t * 2 + i, th.spark[i % th.spark.length]);
      }
    } else if (id === 'neon') {
      // Percikan neon dan cincin holografis
      ctx.strokeStyle = '#ff4fd899';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 1.2, ry * 1.32, 0, t * 2, t * 2 + Math.PI * 1.25);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const sx = ((i * 0.21 + t * 0.08) % 1) * w;
        const sy = h * 0.34 + Math.sin(t * 3 + i * 1.5) * 18;
        drawSpark(ctx, id, { x: sx, y: sy, size: 4.5, alpha: 0.9, color: th.spark[i % th.spark.length], rot: t + i });
      }
    } else if (id === 'keraton') {
      // Ornamen batik emas & kilau rempah melayang
      drawBatikRing(ctx, cx, cy, rx * 1.22, ry * 1.28, 10, '#f7cc54', -t * 0.45);
      for (let i = 0; i < 6; i++) {
        const sx = cx + Math.sin(t * 1.8 + i * 1.2) * (w * 0.34);
        const sy = h * 0.4 + Math.cos(t * 2.1 + i * 1.7) * 14;
        drawDiamond(ctx, sx, sy, 4.5, 2.8, t + i, th.spark[i % th.spark.length]);
      }
    } else {
      // Asap wangi sate hangat naik ke atas
      for (let i = 0; i < 4; i++) {
        const phase = (t * 0.55 + i * 0.25) % 1;
        const sx = cx - 14 + i * 10 + Math.sin(t * 3 + i) * 5;
        const sy = cy - 14 - phase * 34;
        ctx.globalAlpha = (1 - phase) * 0.45;
        ctx.fillStyle = '#fff3d6';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5 + phase * 4.5, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const th = THEMES[id];
    data[id] = {
      id,
      accent: th.accent,
      secondary: th.secondary,
      bulbColors: th.bulbColors,
      sparkColors: th.spark,
      wood: th.wood,
      woodGrain: th.woodGrain,
      drawBackdropTint: (ctx, w, h, time) => drawBackdropTint(ctx, id, w, h, time),
      drawPlate: (ctx, cx, cy, rx, ry, time, opts) => drawPlate(ctx, id, cx, cy, rx, ry, time, opts),
      drawServeDish: (ctx, x, y, r, time, opts) => drawServeDish(ctx, id, x, y, r, time, opts),
      drawBellAura: (ctx, cx, cy, r, time, active, ready) => drawBellAura(ctx, id, cx, cy, r, time, active, ready),
      drawSpark: (ctx, p) => drawSpark(ctx, id, p),
    };
  }

  skins.define('koki-kilat', data, preview);
})();
