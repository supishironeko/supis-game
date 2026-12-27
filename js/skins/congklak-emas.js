/* Congklak Emas - 4 skin papan dan biji congklak Nusantara (dasar, perak, safir, mahkota). */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    dasar: {
      name: 'Papan Jati',
      bgTop: '#24140b',
      bgBot: '#140a05',
      bannerBg: '#3a1e0e',
      bannerBorder: '#d9a441',
      trayBg: '#1c0f08',
      trayBorder: '#b8832c',
      boardTop: '#8f5023',
      boardMid: '#6b3815',
      boardBot: '#462109',
      boardRim: '#e0ad48',
      boardInnerRim: '#2e1305',
      carving: 'rgba(245, 200, 112, 0.24)',
      pitTop: '#2e1406',
      pitBot: '#4f2710',
      pitRim: '#b37a36',
      pitRimLit: '#ffd866',
      storeTop: '#261004',
      storeBot: '#4a240e',
      seedPalette: [
        { hi: '#f2cfa0', mid: '#9e5624', lo: '#472109', rim: '#2e1304' },
        { hi: '#e8bc84', mid: '#87451b', lo: '#3c1b07', rim: '#240f03' },
        { hi: '#f7dec0', mid: '#b56c35', lo: '#572a0e', rim: '#331605' },
      ],
      spark: ['#ffd86b', '#fff4cc', '#e59a38'],
      dropRipple: 'rgba(255, 214, 102, 0.72)',
      hasWaterRipple: false,
      hasSongketThread: false,
      hasDragonGem: false,
    },
    perak: {
      name: 'Papan Laut',
      bgTop: '#082538',
      bgBot: '#041421',
      bannerBg: '#0c3652',
      bannerBorder: '#7cd9f5',
      trayBg: '#061d2e',
      trayBorder: '#57b8de',
      boardTop: '#1d698f',
      boardMid: '#124a6b',
      boardBot: '#092d45',
      boardRim: '#9be8ff',
      boardInnerRim: '#051a29',
      carving: 'rgba(155, 232, 255, 0.26)',
      pitTop: '#062033',
      pitBot: '#0f3f5c',
      pitRim: '#6dc4e8',
      pitRimLit: '#c9f5ff',
      storeTop: '#051a2b',
      storeBot: '#0d3954',
      seedPalette: [
        { hi: '#ffffff', mid: '#d6f2ff', lo: '#70b3d4', rim: '#2c6482' },
        { hi: '#f7fcff', mid: '#bfe8ff', lo: '#5c9ec2', rim: '#24526e' },
        { hi: '#fff9eb', mid: '#e8eef5', lo: '#8db8d1', rim: '#3b6d8a' },
      ],
      spark: ['#b8f2ff', '#ffffff', '#63d2ff', '#d8f7ff'],
      dropRipple: 'rgba(138, 235, 255, 0.85)',
      hasWaterRipple: true,
      hasSongketThread: false,
      hasDragonGem: false,
    },
    safir: {
      name: 'Papan Songket',
      bgTop: '#2b0812',
      bgBot: '#160308',
      bannerBg: '#4d0d1e',
      bannerBorder: '#f2c14e',
      trayBg: '#22060e',
      trayBorder: '#d99e2e',
      boardTop: '#8c1b33',
      boardMid: '#631023',
      boardBot: '#3d0714',
      boardRim: '#f7cb59',
      boardInnerRim: '#26040b',
      carving: 'rgba(247, 203, 89, 0.34)',
      pitTop: '#2e050f',
      pitBot: '#540d1e',
      pitRim: '#e0a938',
      pitRimLit: '#ffe787',
      storeTop: '#24040c',
      storeBot: '#470a19',
      seedPalette: [
        { hi: '#fff4c2', mid: '#e5a72c', lo: '#824f05', rim: '#472800' },
        { hi: '#ffd4c2', mid: '#c9384a', lo: '#6b101e', rim: '#3b060e' },
        { hi: '#ffe9a8', mid: '#d48c20', lo: '#6e3d05', rim: '#3d1f00' },
      ],
      spark: ['#ffe478', '#ffad42', '#fff7d4', '#ff6e7f'],
      dropRipple: 'rgba(255, 212, 79, 0.82)',
      hasWaterRipple: false,
      hasSongketThread: true,
      hasDragonGem: false,
    },
    mahkota: {
      name: 'Papan Naga',
      bgTop: '#161221',
      bgBot: '#090710',
      bannerBg: '#241c36',
      bannerBorder: '#ffd447',
      trayBg: '#120e1c',
      trayBorder: '#e8b52c',
      boardTop: '#332b42',
      boardMid: '#211b2e',
      boardBot: '#120e1c',
      boardRim: '#ffd954',
      boardInnerRim: '#090710',
      carving: 'rgba(255, 217, 84, 0.32)',
      pitTop: '#0c0914',
      pitBot: '#241d33',
      pitRim: '#d9a42e',
      pitRimLit: '#ffea80',
      storeTop: '#090710',
      storeBot: '#1f182e',
      seedPalette: [
        { hi: '#ffb8cb', mid: '#e62e56', lo: '#700820', rim: '#38020d' }, // rubi
        { hi: '#b8ffe0', mid: '#1ec77d', lo: '#095937', rim: '#032e1c' }, // zamrud
        { hi: '#fff6b8', mid: '#f2b824', lo: '#825104', rim: '#422600' }, // emas
        { hi: '#bce6ff', mid: '#3282f6', lo: '#0f3378', rim: '#071a42' }, // safir
      ],
      spark: ['#ffe46b', '#ff597b', '#3df2a4', '#75d4ff'],
      dropRipple: 'rgba(255, 224, 96, 0.88)',
      hasWaterRipple: false,
      hasSongketThread: false,
      hasDragonGem: true,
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

  /** Gambar siluet badan papan congklak perahu Nusantara + ukiran khas tiap skin. */
  function drawBoardBody(ctx, id, bx, by, bw, bh) {
    const th = THEMES[id] || THEMES.dasar;
    const cx = bx + bw * 0.5;
    const cy = by + bh * 0.5;
    const endCurve = Math.min(bw * 0.08, 38);

    function traceHull(inset) {
      const x0 = bx + inset;
      const y0 = by + inset;
      const w = bw - inset * 2;
      const h = bh - inset * 2;
      const rEnd = Math.max(14, endCurve - inset * 0.4);
      const midSag = Math.min(12, h * 0.045);
      ctx.beginPath();
      ctx.moveTo(x0 + rEnd, y0 + midSag);
      ctx.quadraticCurveTo(cx, y0 - midSag * 0.55, x0 + w - rEnd, y0 + midSag);
      ctx.quadraticCurveTo(x0 + w + 4, cy, x0 + w - rEnd, y0 + h - midSag);
      ctx.quadraticCurveTo(cx, y0 + h + midSag * 0.55, x0 + rEnd, y0 + h - midSag);
      ctx.quadraticCurveTo(x0 - 4, cy, x0 + rEnd, y0 + midSag);
      ctx.closePath();
    }

    ctx.save();

    // Bayangan jatuh papan
    ctx.save();
    ctx.translate(0, 8);
    traceHull(0);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fill();
    ctx.restore();

    // Bibir samping kayu 3D (tebal papan bawah)
    ctx.save();
    ctx.translate(0, 5);
    traceHull(0);
    ctx.fillStyle = th.boardInnerRim;
    ctx.fill();
    ctx.restore();

    // Badan papan utama
    traceHull(0);
    const bg = ctx.createLinearGradient(0, by, 0, by + bh);
    bg.addColorStop(0, th.boardTop);
    bg.addColorStop(0.52, th.boardMid);
    bg.addColorStop(1, th.boardBot);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = th.boardRim;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Ukiran permukaan papan (di-clip ke dalam hull)
    ctx.save();
    traceHull(5);
    ctx.clip();

    if (id === 'perak') {
      // Motif gelombang ombak laut di sepanjang papan
      ctx.strokeStyle = th.carving;
      ctx.lineWidth = 2;
      for (let row = 0; row < 4; row++) {
        const wy = by + 26 + row * ((bh - 52) / 3);
        ctx.beginPath();
        for (let wx = bx - 10; wx <= bx + bw + 20; wx += 28) {
          ctx.moveTo(wx, wy);
          ctx.quadraticCurveTo(wx + 7, wy - 7, wx + 14, wy);
          ctx.quadraticCurveTo(wx + 21, wy + 7, wx + 28, wy);
        }
        ctx.stroke();
      }
    } else if (id === 'safir') {
      // Motif tenun songket ketupat emas di tepi atas, tengah, dan bawah
      ctx.strokeStyle = th.carving;
      ctx.lineWidth = 1.6;
      const step = 22;
      const rows = [by + 20, cy, by + bh - 20];
      for (let r = 0; r < rows.length; r++) {
        const ry = rows[r];
        for (let dx = bx + 20; dx < bx + bw - 20; dx += step) {
          ctx.beginPath();
          ctx.moveTo(dx, ry - 7);
          ctx.lineTo(dx + 8, ry);
          ctx.lineTo(dx, ry + 7);
          ctx.lineTo(dx - 8, ry);
          ctx.closePath();
          ctx.stroke();
        }
      }
    } else if (id === 'mahkota') {
      // Sisik naga emas halus di seluruh papan obsidian
      ctx.strokeStyle = th.carving;
      ctx.lineWidth = 1.4;
      for (let row = 0; row < 8; row++) {
        const sy = by + 16 + row * (bh / 8);
        const shift = (row % 2) * 14;
        for (let sx = bx + shift; sx < bx + bw + 14; sx += 28) {
          ctx.beginPath();
          ctx.arc(sx, sy, 12, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    } else {
      // Serat kayu jati hangat alami
      ctx.strokeStyle = 'rgba(255, 224, 168, 0.08)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 10; k++) {
        const gy = by + 14 + k * ((bh - 28) / 9);
        ctx.beginPath();
        ctx.moveTo(bx, gy);
        ctx.bezierCurveTo(bx + bw * 0.3, gy - 6, bx + bw * 0.7, gy + 6, bx + bw, gy);
        ctx.stroke();
      }
    }

    // Garis kilau kayu di sisi atas papan
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + endCurve, by + 12);
    ctx.quadraticCurveTo(cx, by + 2, bx + bw - endCurve, by + 12);
    ctx.stroke();

    ctx.restore();

    // Bingkai ukiran dalam emas tipis
    traceHull(8);
    ctx.strokeStyle = th.carving;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Ornamen ukiran sudut dalam papan
    const ornamentCols = [bx + bw * 0.14, bx + bw * 0.86];
    for (let i = 0; i < 2; i++) {
      const ox = ornamentCols[i];
      ctx.fillStyle = th.boardRim;
      if (id === 'mahkota') {
        starPath(ctx, ox, cy, 5.5, 2.2, 4, 0);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(ox, cy, 3, 0, TAU);
        ctx.fill();
      }
    }

    // Garis punggung tengah papan dengan medali ukiran Nusantara
    ctx.strokeStyle = th.carving;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.17, cy);
    ctx.lineTo(bx + bw * 0.83, cy);
    ctx.stroke();

    ctx.restore();
  }

  /** Gambar satu lubang (kecil atau lumbung besar) dengan efek kedalaman 3D palsu. */
  function drawPitWell(ctx, id, x, y, rx, ry, opts) {
    const th = THEMES[id] || THEMES.dasar;
    const o = opts || {};
    ctx.save();

    // Bibir luar lubang (bevel terang bawah + gelap atas)
    ctx.beginPath();
    ctx.ellipse(x, y, rx + 3, ry + 3, 0, 0, TAU);
    ctx.fillStyle = o.dead ? '#171110' : o.gold ? '#d49a1a' : th.boardInnerRim;
    ctx.fill();

    // Cekungan dalam lubang (radial gradient bergeser ke atas untuk kesan cekung dalam)
    const g = ctx.createRadialGradient(x, y + ry * 0.25, rx * 0.15, x, y, Math.max(rx, ry) * 1.08);
    if (o.dead) {
      g.addColorStop(0, '#292220');
      g.addColorStop(0.7, '#181312');
      g.addColorStop(1, '#0d0908');
    } else if (o.gold) {
      g.addColorStop(0, '#784c0c');
      g.addColorStop(0.65, '#4a2b04');
      g.addColorStop(1, '#261401');
    } else {
      g.addColorStop(0, o.isStore ? th.storeBot : th.pitBot);
      g.addColorStop(0.75, o.isStore ? th.storeTop : th.pitTop);
      g.addColorStop(1, '#090402');
    }
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();

    // Bayangan bibir atas di dalam lubang
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, rx, ry, 0, Math.PI, TAU);
    ctx.stroke();
    ctx.restore();

    // Garis bibir lubang
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.strokeStyle = o.dead ? '#5e4c44' : o.gold ? '#ffe16b' : (o.isStore ? th.boardRim : th.pitRim);
    ctx.lineWidth = o.gold || o.isStore ? 2.4 : 1.7;
    ctx.stroke();

    // Tanda khusus Lubang Emas (bintang di dasar) atau Lubang Mati (tanda silang hangus)
    if (o.gold) {
      ctx.fillStyle = 'rgba(255, 224, 102, 0.34)';
      starPath(ctx, x, y, rx * 0.56, rx * 0.25, 4, 0);
      ctx.fill();
    } else if (o.dead) {
      ctx.strokeStyle = 'rgba(220, 120, 90, 0.62)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const d = rx * 0.42;
      ctx.beginPath();
      ctx.moveTo(x - d, y - d);
      ctx.lineTo(x + d, y + d);
      ctx.moveTo(x + d, y - d);
      ctx.lineTo(x - d, y + d);
      ctx.stroke();
    }

    ctx.restore();
  }

  /** Gambar satu biji congklak (kuwuk, kerang mutiara, songket emas, atau permata naga). */
  function drawSeed(ctx, id, x, y, r, variant, angle) {
    const th = THEMES[id] || THEMES.dasar;
    const pal = th.seedPalette[variant % th.seedPalette.length];
    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);

    // Bayangan halus di bawah biji
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0.8, 1.5, r * 1.04, r * 0.78, 0, 0, TAU);
    ctx.fill();

    if (id === 'mahkota') {
      // Biji permata berfaset (belah ketupat membulat berkilau)
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(r * 0.95, 0);
      ctx.lineTo(0, r * 1.15);
      ctx.lineTo(-r * 0.95, 0);
      ctx.closePath();
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, pal.hi);
      g.addColorStop(0.45, pal.mid);
      g.addColorStop(1, pal.lo);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Faset tengah berkilau
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.6);
      ctx.lineTo(r * 0.42, -r * 0.08);
      ctx.lineTo(0, r * 0.25);
      ctx.lineTo(-r * 0.42, -r * 0.08);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'perak') {
      // Biji kerang kuwuk putih mutiara dengan celah khas kerang
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.12, r * 0.82, 0, 0, TAU);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0.5, 0, 0, r * 1.15);
      g.addColorStop(0, pal.hi);
      g.addColorStop(0.55, pal.mid);
      g.addColorStop(1, pal.lo);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Celah tengah kerang kuwuk
      ctx.strokeStyle = 'rgba(28, 78, 108, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, 0);
      ctx.lineTo(r * 0.55, 0);
      ctx.stroke();
    } else if (id === 'safir') {
      // Biji songket bundar berlapis benang emas
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.05, r * 0.86, 0, 0, TAU);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0.5, 0, 0, r * 1.1);
      g.addColorStop(0, pal.hi);
      g.addColorStop(0.5, pal.mid);
      g.addColorStop(1, pal.lo);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#ffd966';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 250, 214, 0.65)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, -r * 0.25, r * 0.32, r * 0.18, -0.4, 0, TAU);
      ctx.fill();
    } else {
      // dasar: biji asam / kuwuk cokelat mengkilap hangat
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.08, r * 0.84, 0, 0, TAU);
      const g = ctx.createRadialGradient(-r * 0.32, -r * 0.28, 0.5, 0, 0, r * 1.12);
      g.addColorStop(0, pal.hi);
      g.addColorStop(0.45, pal.mid);
      g.addColorStop(1, pal.lo);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 0.95;
      ctx.stroke();

      // Kilau pernis biji
      ctx.fillStyle = 'rgba(255, 245, 224, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, -r * 0.26, r * 0.32, r * 0.16, -0.45, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  /** Buat efek partikel dan riak sesuai skin saat biji jatuh, tembak, atau masuk lumbung. */
  function spawnFx(particles, rings, id, x, y, kind, rng) {
    const rand = rng || (() => 0.5);
    const th = THEMES[id] || THEMES.dasar;

    if (rings) {
      if (id === 'perak') {
        // Papan Laut: riak air konsentris ganda saat biji jatuh
        rings.push({ x, y, r: 5, maxR: kind === 'capture' ? 54 : 30, life: 0.42, maxLife: 0.42, color: th.dropRipple });
        if (kind !== 'drop') {
          rings.push({ x, y, r: 2, maxR: 40, life: 0.52, maxLife: 0.52, color: 'rgba(255, 255, 255, 0.65)' });
        }
      } else if (kind === 'capture' || kind === 'store' || kind === 'gold') {
        rings.push({
          x, y, r: 8,
          maxR: kind === 'capture' ? 60 : 44,
          life: 0.4, maxLife: 0.4,
          color: kind === 'capture' ? '#ff9b54' : th.dropRipple,
        });
      }
    }

    if (!particles) return;
    const count = kind === 'capture' ? 18 : kind === 'store' ? 12 : kind === 'gold' ? 10 : (id === 'dasar' ? 3 : 5);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (rand() - 0.5) * 0.6;
      const spd = (kind === 'capture' ? 145 : kind === 'store' ? 105 : 58) * (0.45 + rand() * 0.8);
      const col = th.spark[i % th.spark.length];
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (kind === 'drop' ? 12 : 24),
        r: (kind === 'capture' ? 3.8 : 2.5) + rand() * 1.8,
        life: 0.28 + rand() * 0.24,
        maxLife: 0.52,
        color: col,
        shape: id === 'mahkota' ? 'star' : id === 'safir' ? 'diamond' : 'circle',
      });
    }
  }

  /** Pratinjau toko skin (min 160x120), tanpa state luar, aman saat reducedMotion. */
  function preview(ctx, w, h, id, time) {
    const t = window.Supis && window.Supis.reducedMotion ? 0 : time;
    const th = THEMES[id] || THEMES.dasar;
    ctx.save();

    // Latar hangat/gelap sesuai tema
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Potongan papan congklak Nusantara di tengah
    const padX = Math.max(8, w * 0.06);
    const padY = Math.max(14, h * 0.18);
    const bw = w - padX * 2;
    const bh = h - padY * 2;
    drawBoardBody(ctx, id, padX, padY, bw, bh);

    // 1 lumbung kanan mini + 3 pasang lubang kecil
    const storeX = padX + bw * 0.84;
    const cy = padY + bh * 0.5;
    const srX = Math.max(10, bw * 0.085);
    const srY = Math.max(18, bh * 0.34);
    drawPitWell(ctx, id, storeX, cy, srX, srY, { isStore: true });

    const pitR = Math.max(9, Math.min(bw * 0.075, bh * 0.18));
    const cols = [0.22, 0.43, 0.64];
    for (let c = 0; c < cols.length; c++) {
      const px = padX + bw * cols[c];
      const pyTop = cy - bh * 0.22;
      const pyBot = cy + bh * 0.22;
      drawPitWell(ctx, id, px, pyTop, pitR, pitR, { gold: c === 1 });
      drawPitWell(ctx, id, px, pyBot, pitR, pitR, {});

      // Biji-biji kecil di tiap lubang
      const seedR = Math.max(2.6, pitR * 0.28);
      for (let s = 0; s < 4; s++) {
        const ang = s * 1.55 + c * 0.7;
        const dist = pitR * 0.36;
        drawSeed(ctx, id, px + Math.cos(ang) * dist, pyTop + Math.sin(ang) * dist, seedR, s + c, ang);
        drawSeed(ctx, id, px + Math.cos(ang + 0.5) * dist, pyBot + Math.sin(ang + 0.5) * dist, seedR, s + c + 1, ang);
      }
    }

    // Biji di lumbung kanan
    const storeSeedR = Math.max(2.8, pitR * 0.28);
    for (let s = 0; s < 6; s++) {
      const sy = cy - srY * 0.42 + s * (srY * 0.17);
      const sx = storeX + (s % 2 === 0 ? -srX * 0.24 : srX * 0.24);
      drawSeed(ctx, id, sx, sy, storeSeedR, s, s * 0.6);
    }

    // Animasi biji melompat dari lubang ke lumbung + efek khas skin
    const prog = (t * 0.9) % 1;
    const fromX = padX + bw * 0.64;
    const fromY = cy + bh * 0.22;
    const mx = fromX + (storeX - fromX) * prog;
    const my = fromY + (cy - fromY) * prog - Math.sin(prog * Math.PI) * (bh * 0.34);

    if (id === 'perak') {
      // Riak air di lumbung
      const rip = (t * 1.4) % 1;
      ctx.strokeStyle = 'rgba(155, 235, 255, ' + (1 - rip).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(storeX, cy, srX * (0.4 + rip * 0.9), srY * (0.25 + rip * 0.55), 0, 0, TAU);
      ctx.stroke();
    } else if (id === 'safir') {
      // Benang emas berkilau mengikuti lengkungan biji
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.quadraticCurveTo((fromX + storeX) * 0.5, cy - bh * 0.3, storeX, cy);
      ctx.stroke();
    } else if (id === 'mahkota') {
      // Kilau bintang permata
      for (let i = 0; i < 4; i++) {
        const a = t * 1.8 + i * 1.57;
        const sx = storeX + Math.cos(a) * srX * 0.95;
        const sy = cy + Math.sin(a) * srY * 0.75;
        ctx.fillStyle = th.spark[i % th.spark.length];
        starPath(ctx, sx, sy, 4.5, 1.5, 4, a);
        ctx.fill();
      }
    }

    drawSeed(ctx, id, mx, my, Math.max(3.6, pitR * 0.38), Math.floor(t * 2) % 4, t * 2);

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    data[id] = {
      id,
      theme: THEMES[id],
      drawBoardBody: (ctx, bx, by, bw, bh) => drawBoardBody(ctx, id, bx, by, bw, bh),
      drawPitWell: (ctx, x, y, rx, ry, opts) => drawPitWell(ctx, id, x, y, rx, ry, opts),
      drawSeed: (ctx, x, y, r, variant, angle) => drawSeed(ctx, id, x, y, r, variant, angle),
      spawnFx: (particles, rings, x, y, kind, rng) => spawnFx(particles, rings, id, x, y, kind, rng),
    };
  }

  skins.define('congklak-emas', data, preview);
})();
