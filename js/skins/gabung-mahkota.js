/* Gabung Mahkota: 4 skin papan bengkel dan efek permata untuk permainan dan toko.
   Menggambar langsung dengan metode jalur canvas dan tanpa Math.random(). */
(function () {
  'use strict';

  const Supis = window.Supis;
  const TAU = Math.PI * 2;

  /* PRNG khusus efek partikel skin agar tidak mengganggu Math.random() gameplay. */
  let fxState = 0x51a7c3e9;
  function fxRand() {
    fxState = (fxState + 0x6d2b79f5) | 0;
    let t = Math.imul(fxState ^ (fxState >>> 15), 1 | fxState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /* 11 tingkat permata: bentuk faset unik, warna kontras, nama singkat. */
  const GEMS = [
    null,
    { lv: 1, name: 'Kuarsa', short: 'Kuarsa', fill: '#f4ead6', hi: '#fffdf7', lo: '#bfa67e', rim: '#8a6f47', text: '#3d2a12', shape: 'cushion' },
    { lv: 2, name: 'Topas', short: 'Topas', fill: '#ffc837', hi: '#fff2a6', lo: '#cf7d00', rim: '#804800', text: '#3b1f00', shape: 'lozenge' },
    { lv: 3, name: 'Zamrud', short: 'Zamrud', fill: '#22c57b', hi: '#a7ffcf', lo: '#0b7a48', rim: '#064729', text: '#042917', shape: 'emerald' },
    { lv: 4, name: 'Safir', short: 'Safir', fill: '#3682f6', hi: '#b5dcff', lo: '#1744a6', rim: '#0a2261', text: '#ffffff', shape: 'hex' },
    { lv: 5, name: 'Kecubung', short: 'Kecubung', fill: '#a855f7', hi: '#eccbff', lo: '#621da8', rim: '#370d63', text: '#ffffff', shape: 'shield' },
    { lv: 6, name: 'Rubi', short: 'Rubi', fill: '#ef3850', hi: '#ffb8c4', lo: '#960e23', rim: '#570614', text: '#ffffff', shape: 'ruby' },
    { lv: 7, name: 'Berlian', short: 'Berlian', fill: '#4de4f2', hi: '#ffffff', lo: '#0c88a8', rim: '#054c61', text: '#052c3b', shape: 'diamond' },
    { lv: 8, name: 'Permata Surya', short: 'Surya', fill: '#ff8a1e', hi: '#fff29c', lo: '#b53f00', rim: '#6b2000', text: '#2e0d00', shape: 'sun' },
    { lv: 9, name: 'Cincin Agung', short: 'Cincin', fill: '#ec4899', hi: '#ffe0f2', lo: '#9c1458', rim: '#5e0834', text: '#ffffff', shape: 'ring' },
    { lv: 10, name: 'Mahkota Raja', short: 'Mahkota', fill: '#ffcb2b', hi: '#fff9cc', lo: '#b86e00', rim: '#693a00', text: '#331a00', shape: 'crown' },
    { lv: 11, name: 'Mahkota Kaisar', short: 'Kaisar', fill: '#ffe875', hi: '#ffffff', lo: '#c768ff', rim: '#5c178f', text: '#2b0947', shape: 'emperor' },
  ];

  function gemSpec(lv) {
    if (lv <= 0) return GEMS[1];
    if (lv < GEMS.length) return GEMS[lv];
    return {
      lv,
      name: 'Mahkota ' + lv,
      short: 'Kaisar ' + lv,
      fill: '#ffe875',
      hi: '#ffffff',
      lo: '#d946ef',
      rim: '#581c87',
      text: '#2b0947',
      shape: 'emperor',
    };
  }

  const THEMES = {
    dasar: {
      id: 'dasar',
      bgTop: '#2c1b12',
      bgBot: '#1b0f0a',
      boardOuter: '#4a2b19',
      boardInner: '#2e1a10',
      boardRim: '#c99742',
      boardTrim: '#784c24',
      slotBg: '#3e2416',
      slotStroke: '#5c3924',
      cardBg: '#362014',
      cardRim: '#d9a441',
      accent: '#f2c230',
      accentSoft: '#ffe799',
      textMain: '#fff7e6',
      textMuted: '#d6be9c',
      fxColors: ['#ffe484', '#f2b830', '#fff7d6'],
      fxKind: 'spark',
    },
    perak: {
      id: 'perak',
      bgTop: '#0a2b3f',
      bgBot: '#061a28',
      boardOuter: '#124663',
      boardInner: '#0b2f45',
      boardRim: '#9be4f7',
      boardTrim: '#2e7c9e',
      slotBg: '#123e57',
      slotStroke: '#256687',
      cardBg: '#0e354d',
      cardRim: '#7cd8f0',
      accent: '#63e3ff',
      accentSoft: '#d4f8ff',
      textMain: '#eefbff',
      textMuted: '#9ec8db',
      fxColors: ['#e0fbff', '#7ce8ff', '#b8f2ff', '#ffffff'],
      fxKind: 'bubble',
    },
    safir: {
      id: 'safir',
      bgTop: '#160f33',
      bgBot: '#0b071d',
      boardOuter: '#271b54',
      boardInner: '#181038',
      boardRim: '#b39cff',
      boardTrim: '#543c9c',
      slotBg: '#23174d',
      slotStroke: '#412f80',
      cardBg: '#1e1442',
      cardRim: '#a78bfa',
      accent: '#c084fc',
      accentSoft: '#ede0ff',
      textMain: '#f5f0ff',
      textMuted: '#bba8e6',
      fxColors: ['#e9d5ff', '#c084fc', '#93c5fd', '#fff5b8'],
      fxKind: 'star',
    },
    mahkota: {
      id: 'mahkota',
      bgTop: '#1f1518',
      bgBot: '#0f090b',
      boardOuter: '#332024',
      boardInner: '#1c1215',
      boardRim: '#ffd447',
      boardTrim: '#9e6a14',
      slotBg: '#2b1b1e',
      slotStroke: '#573928',
      cardBg: '#26171a',
      cardRim: '#ffd447',
      accent: '#ffd447',
      accentSoft: '#fff3b8',
      textMain: '#fff9eb',
      textMuted: '#dec499',
      fxColors: ['#fff6bf', '#ffd447', '#ffaa1d', '#ffffff'],
      fxKind: 'gold',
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

  function polyPath(ctx, pts) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
  }

  function starPath(ctx, cx, cy, outerR, innerR, points, rot) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  /** Gambar latar belakang canvas + bingkai papan statis (di-cache ke offscreen canvas). */
  function drawBackdrop(ctx, id, w, h, boardRect, cellSize, gap, pad) {
    const t = THEMES[id] || THEMES.dasar;
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, t.bgTop);
    bg.addColorStop(1, t.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Motif halus sesuai tema skin
    ctx.save();
    if (id === 'perak') {
      ctx.strokeStyle = 'rgba(130, 230, 255, 0.08)';
      ctx.lineWidth = 2;
      for (let y = 30; y < h; y += 54) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const wy = y + Math.sin(x * 0.045 + y) * 6;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      // Gelembung hias lembut di tepi
      ctx.strokeStyle = 'rgba(190, 245, 255, 0.14)';
      ctx.lineWidth = 1.5;
      for (const [bx, by, br] of [[34, 48, 12], [446, 72, 16], [28, 610, 10], [452, 578, 14]]) {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, TAU);
        ctx.stroke();
      }
    } else if (id === 'safir') {
      // Langit bintang & bulan sabit lembut di pojok kanan atas
      ctx.fillStyle = 'rgba(225, 210, 255, 0.22)';
      for (let i = 0; i < 28; i++) {
        const sx = ((i * 73 + 19) % (w - 20)) + 10;
        const sy = ((i * 97 + 13) % (h - 20)) + 10;
        const sr = i % 4 === 0 ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, TAU);
        ctx.fill();
      }
      // Bulan sabit di kanan atas belakang kartu
      ctx.fillStyle = 'rgba(235, 224, 255, 0.13)';
      ctx.beginPath();
      ctx.arc(w - 44, 52, 28, 0, TAU);
      ctx.fill();
      ctx.fillStyle = t.bgTop;
      ctx.beginPath();
      ctx.arc(w - 32, 46, 24, 0, TAU);
      ctx.fill();
    } else if (id === 'mahkota') {
      // Pola wajik obsidian-emas kerajaan
      ctx.strokeStyle = 'rgba(255, 212, 71, 0.075)';
      ctx.lineWidth = 1.2;
      for (let y = -20; y < h + 40; y += 44) {
        for (let x = -20; x < w + 40; x += 44) {
          ctx.beginPath();
          ctx.moveTo(x, y - 14);
          ctx.lineTo(x + 14, y);
          ctx.lineTo(x, y + 14);
          ctx.lineTo(x - 14, y);
          ctx.closePath();
          ctx.stroke();
        }
      }
    } else {
      // Permata Desa: serat kayu hangat diagonal lembut
      ctx.strokeStyle = 'rgba(255, 216, 150, 0.055)';
      ctx.lineWidth = 2;
      for (let y = 16; y < h; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + 14);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Bingkai papan utama
    const { x: bx, y: by, size: bs } = boardRect;
    roundRectPath(ctx, bx - 4, by - 4, bs + 8, bs + 8, 22);
    ctx.fillStyle = t.boardOuter;
    ctx.fill();
    ctx.strokeStyle = t.boardRim;
    ctx.lineWidth = id === 'mahkota' ? 3.2 : 2.5;
    ctx.stroke();

    roundRectPath(ctx, bx + 2, by + 2, bs - 4, bs - 4, 17);
    ctx.fillStyle = t.boardInner;
    ctx.fill();
    ctx.strokeStyle = t.boardTrim;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Ornamen sudut papan
    const cornerOff = 10;
    const corners = [
      [bx + cornerOff, by + cornerOff],
      [bx + bs - cornerOff, by + cornerOff],
      [bx + cornerOff, by + bs - cornerOff],
      [bx + bs - cornerOff, by + bs - cornerOff],
    ];
    ctx.fillStyle = t.boardRim;
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, id === 'mahkota' ? 4 : 3, 0, TAU);
      ctx.fill();
    }

    // 16 petak kosong di papan 4x4
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const sx = bx + pad + c * (cellSize + gap);
        const sy = by + pad + r * (cellSize + gap);
        roundRectPath(ctx, sx, sy, cellSize, cellSize, 13);
        ctx.fillStyle = t.slotBg;
        ctx.fill();
        ctx.strokeStyle = t.slotStroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Titik ukiran tengah petak
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.beginPath();
        ctx.arc(sx + cellSize / 2, sy + cellSize / 2, 3, 0, TAU);
        ctx.fill();
      }
    }
  }

  /** Gambar hiasan hidup ringan di atas papan (bintang kelip / riak air / kilau emas). */
  function drawAmbient(ctx, id, boardRect, time, reduced) {
    if (reduced) return;
    const { x: bx, y: by, size: bs } = boardRect;
    ctx.save();
    if (id === 'perak') {
      // Gelembung mutiara naik halus di tepi papan
      for (let i = 0; i < 4; i++) {
        const p = (time * 0.22 + i * 0.27) % 1;
        const gx = i % 2 === 0 ? bx - 9 : bx + bs + 9;
        const gy = by + bs - p * bs;
        const alpha = Math.sin(p * Math.PI) * 0.45;
        ctx.strokeStyle = 'rgba(180, 245, 255, ' + alpha.toFixed(2) + ')';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(gx + Math.sin(time * 2 + i) * 3, gy, 3 + (i % 2) * 1.5, 0, TAU);
        ctx.stroke();
      }
    } else if (id === 'safir') {
      // Bintang kecil berkelip di pinggir papan
      const pts = [
        [bx - 8, by + 40],
        [bx + bs + 8, by + 90],
        [bx - 8, by + bs - 70],
        [bx + bs + 8, by + bs - 30],
      ];
      for (let i = 0; i < pts.length; i++) {
        const pulse = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.8 + i * 1.7));
        ctx.fillStyle = 'rgba(235, 224, 255, ' + pulse.toFixed(2) + ')';
        starPath(ctx, pts[i][0], pts[i][1], 5, 1.8, 4, time * 0.5 + i);
        ctx.fill();
      }
    } else if (id === 'mahkota') {
      // Kilau emas meluncur di bingkai papan
      const pos = (time * 0.35) % 1;
      const sx = bx + 20 + pos * (bs - 40);
      ctx.fillStyle = 'rgba(255, 242, 175, 0.72)';
      starPath(ctx, sx, by - 4, 6.5, 2.2, 4, time * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Gambar ikon permata murni di pusat (cx, cy) radius r. Dipakai ubin, kartu pesanan, dan preview. */
  function drawGemIcon(ctx, lv, cx, cy, r, time, reduced) {
    const g = gemSpec(lv);
    ctx.save();
    ctx.translate(cx, cy);

    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, g.hi);
    grad.addColorStop(0.45, g.fill);
    grad.addColorStop(1, g.lo);

    if (g.shape === 'cushion') {
      // Lv 1 Kuarsa: segi delapan lembut
      const k = r * 0.88;
      const c = r * 0.44;
      polyPath(ctx, [
        [-c, -k], [c, -k], [k, -c], [k, c],
        [c, k], [-c, k], [-k, c], [-k, -c],
      ]);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.4, r * 0.09);
      ctx.stroke();
      polyPath(ctx, [[-c * 0.65, -k * 0.55], [c * 0.65, -k * 0.55], [k * 0.55, 0], [0, k * 0.55], [-k * 0.55, 0]]);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fill();
    } else if (g.shape === 'lozenge') {
      // Lv 2 Topas: wajik berlian tegak
      polyPath(ctx, [[0, -r * 0.98], [r * 0.8, 0], [0, r * 0.98], [-r * 0.8, 0]]);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      ctx.stroke();
      polyPath(ctx, [[0, -r * 0.54], [r * 0.42, 0], [0, r * 0.54], [-r * 0.42, 0]]);
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.fill();
    } else if (g.shape === 'emerald') {
      // Lv 3 Zamrud: emerald cut
      const w = r * 0.86;
      const h = r * 0.92;
      const ch = r * 0.28;
      polyPath(ctx, [
        [-w + ch, -h], [w - ch, -h], [w, -h + ch], [w, h - ch],
        [w - ch, h], [-w + ch, h], [-w, h - ch], [-w, -h + ch],
      ]);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.52)';
      ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.strokeRect(-w * 0.52, -h * 0.52, w * 1.04, h * 1.04);
    } else if (g.shape === 'hex') {
      // Lv 4 Safir: segi enam megah
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i * TAU) / 6;
        pts.push([Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94]);
      }
      polyPath(ctx, pts);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.6, r * 0.09);
      ctx.stroke();
      const inner = pts.map(([px, py]) => [px * 0.55, py * 0.55]);
      polyPath(ctx, inner);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fill();
    } else if (g.shape === 'shield') {
      // Lv 5 Kecubung: perisai kristal runcing bawah
      polyPath(ctx, [
        [0, -r * 0.95], [r * 0.82, -r * 0.35], [r * 0.62, r * 0.45],
        [0, r * 0.98], [-r * 0.62, r * 0.45], [-r * 0.82, -r * 0.35],
      ]);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.6, r * 0.09);
      ctx.stroke();
      polyPath(ctx, [[0, -r * 0.56], [r * 0.44, -r * 0.16], [0, r * 0.48], [-r * 0.44, -r * 0.16]]);
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fill();
    } else if (g.shape === 'ruby') {
      // Lv 6 Rubi: oktagon tajam dengan faset dalam
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * TAU) / 8;
        const rad = i % 2 === 0 ? r * 0.96 : r * 0.86;
        pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
      }
      polyPath(ctx, pts);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.6, r * 0.09);
      ctx.stroke();
      polyPath(ctx, [[-r * 0.42, -r * 0.42], [r * 0.42, -r * 0.42], [r * 0.42, r * 0.42], [-r * 0.42, r * 0.42]]);
      ctx.fillStyle = 'rgba(255,235,240,0.36)';
      ctx.fill();
    } else if (g.shape === 'diamond') {
      // Lv 7 Berlian: potongan berlian klasik
      polyPath(ctx, [
        [-r * 0.56, -r * 0.78], [r * 0.56, -r * 0.78], [r * 0.96, -r * 0.2],
        [0, r * 0.94], [-r * 0.96, -r * 0.2],
      ]);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.6, r * 0.09);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = Math.max(1.1, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, -r * 0.2);
      ctx.lineTo(r * 0.92, -r * 0.2);
      ctx.moveTo(-r * 0.42, -r * 0.2);
      ctx.lineTo(0, r * 0.9);
      ctx.moveTo(r * 0.42, -r * 0.2);
      ctx.lineTo(0, r * 0.9);
      ctx.stroke();
    } else if (g.shape === 'sun') {
      // Lv 8 Permata Surya: bintang surya 8-sudut + inti bercahaya
      starPath(ctx, 0, 0, r * 1.0, r * 0.66, 8, reduced ? 0 : time * 0.4);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.6, r * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, TAU);
      ctx.fillStyle = '#fff3a6';
      ctx.fill();
    } else if (g.shape === 'ring') {
      // Lv 9 Cincin Agung: lingkaran emas + permata merah muda di atas
      ctx.strokeStyle = '#ffd24c';
      ctx.lineWidth = Math.max(3.5, r * 0.26);
      ctx.beginPath();
      ctx.arc(0, r * 0.14, r * 0.62, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#8c5500';
      ctx.lineWidth = Math.max(1.2, r * 0.07);
      ctx.beginPath();
      ctx.arc(0, r * 0.14, r * 0.74, 0, TAU);
      ctx.stroke();
      polyPath(ctx, [[0, -r * 0.96], [r * 0.46, -r * 0.52], [0, -r * 0.12], [-r * 0.46, -r * 0.52]]);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.3, r * 0.08);
      ctx.stroke();
    } else if (g.shape === 'crown') {
      // Lv 10 Mahkota Raja: mahkota emas 3-puncak bertatahkan rubi & safir
      polyPath(ctx, [
        [-r * 0.88, r * 0.66],
        [-r * 0.94, -r * 0.36],
        [-r * 0.42, r * 0.08],
        [0, -r * 0.74],
        [r * 0.42, r * 0.08],
        [r * 0.94, -r * 0.36],
        [r * 0.88, r * 0.66],
      ]);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.8, r * 0.09);
      ctx.stroke();
      // Pita bawah mahkota
      ctx.fillStyle = '#d98a00';
      ctx.fillRect(-r * 0.8, r * 0.36, r * 1.6, r * 0.26);
      // Permata hias di puncak dan badan mahkota
      ctx.fillStyle = '#ef3850';
      ctx.beginPath();
      ctx.arc(0, r * 0.18, r * 0.16, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#3682f6';
      ctx.beginPath();
      ctx.arc(-r * 0.46, r * 0.22, r * 0.12, 0, TAU);
      ctx.arc(r * 0.46, r * 0.22, r * 0.12, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fffce0';
      ctx.beginPath();
      ctx.arc(0, -r * 0.78, r * 0.13, 0, TAU);
      ctx.fill();
    } else {
      // Lv 11+ Mahkota Kaisar: mahkota 5-puncak + aura kilau
      if (!reduced) {
        ctx.fillStyle = 'rgba(255, 232, 130, 0.32)';
        starPath(ctx, 0, 0, r * 1.12, r * 0.78, 8, time * 0.8);
        ctx.fill();
      }
      polyPath(ctx, [
        [-r * 0.9, r * 0.68],
        [-r * 0.96, -r * 0.26],
        [-r * 0.56, r * 0.06],
        [-r * 0.36, -r * 0.6],
        [-r * 0.14, r * 0.02],
        [0, -r * 0.82],
        [r * 0.14, r * 0.02],
        [r * 0.36, -r * 0.6],
        [r * 0.56, r * 0.06],
        [r * 0.96, -r * 0.26],
        [r * 0.9, r * 0.68],
      ]);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.rim;
      ctx.lineWidth = Math.max(1.8, r * 0.09);
      ctx.stroke();
      ctx.fillStyle = '#3cf2ff';
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.18, 0, TAU);
      ctx.fill();
    }

    // Kilau putih kecil di kanan atas permata
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.28, Math.max(1.8, r * 0.13), 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  /** Gambar 1 ubin permata lengkap di dalam petak (x, y, size) beserta lencana tingkat. */
  function drawTile(ctx, id, lv, x, y, size, time, opts) {
    const o = opts || {};
    const t = THEMES[id] || THEMES.dasar;
    const reduced = Boolean(o.reduced);
    const scale = o.scale !== undefined ? o.scale : 1;

    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    if (scale !== 1) ctx.scale(scale, scale);

    const half = size / 2;

    // Permata Terkutuk (-1)
    if (lv === -1) {
      roundRectPath(ctx, -half + 2, -half + 2, size - 4, size - 4, 12);
      const cg = ctx.createLinearGradient(-half, -half, half, half);
      cg.addColorStop(0, '#3a2052');
      cg.addColorStop(1, '#180c24');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = '#9f52e8';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Retakan bercahaya ungu
      ctx.strokeStyle = 'rgba(204, 132, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-half * 0.65, -half * 0.55);
      ctx.lineTo(-half * 0.1, -half * 0.1);
      ctx.lineTo(half * 0.58, -half * 0.45);
      ctx.moveTo(-half * 0.1, -half * 0.1);
      ctx.lineTo(half * 0.2, half * 0.52);
      ctx.stroke();

      // Rantai silang pengunci
      ctx.strokeStyle = '#6d5d7a';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-half + 10, -half + 10);
      ctx.lineTo(half - 10, half - 10);
      ctx.moveTo(half - 10, -half + 10);
      ctx.lineTo(-half + 10, half - 10);
      ctx.stroke();

      // Segel kunci di tengah
      ctx.fillStyle = '#241136';
      ctx.strokeStyle = '#d49bff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.22, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Ikon gembok kecil
      ctx.fillStyle = '#e5b8ff';
      ctx.fillRect(-6, -1, 12, 9);
      ctx.strokeStyle = '#e5b8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -2, 4.5, Math.PI, TAU);
      ctx.stroke();

      ctx.restore();
      return;
    }

    const g = gemSpec(lv);

    // Alas ubin mewah dengan gradasi sesuai tingkat + sentuhan tema skin
    roundRectPath(ctx, -half + 2, -half + 2, size - 4, size - 4, 13);
    const tileGrad = ctx.createLinearGradient(0, -half, 0, half);
    if (id === 'mahkota') {
      tileGrad.addColorStop(0, '#40282e');
      tileGrad.addColorStop(1, '#241418');
    } else if (id === 'perak') {
      tileGrad.addColorStop(0, '#1c5c7d');
      tileGrad.addColorStop(1, '#0e364d');
    } else if (id === 'safir') {
      tileGrad.addColorStop(0, '#36266e');
      tileGrad.addColorStop(1, '#1d1342');
    } else {
      tileGrad.addColorStop(0, '#593722');
      tileGrad.addColorStop(1, '#361f12');
    }
    ctx.fillStyle = tileGrad;
    ctx.fill();

    // Tepi ubin berwarna sesuai permata supaya langsung terbaca kontras!
    ctx.strokeStyle = g.fill;
    ctx.lineWidth = lv >= 7 ? 3 : 2.2;
    ctx.stroke();

    // Pendar halus di balik permata tingkat tinggi (Lv 6+)
    if (lv >= 6) {
      const aura = ctx.createRadialGradient(0, -4, 4, 0, -4, size * 0.46);
      aura.addColorStop(0, g.hi);
      aura.addColorStop(0.5, g.fill);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = lv >= 10 ? 0.36 : 0.22;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -4, size * 0.46, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Permata di bagian tengah-atas ubin
    drawGemIcon(ctx, lv, 0, -size * 0.08, size * 0.29, time, reduced);

    // Lencana angka tingkat di pojok kiri atas (kontras tinggi, langsung terbaca!)
    const badgeR = Math.max(11, size * 0.145);
    const bx = -half + badgeR + 6;
    const by = -half + badgeR + 6;
    ctx.fillStyle = g.rim;
    ctx.beginPath();
    ctx.arc(bx, by, badgeR, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = g.hi;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 ' + Math.round(size * 0.175) + 'px "Lexend", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(lv), bx, by + 0.5);

    // Nama singkat permata di bawah ubin (>= 13px logis -> terbaca di HP!)
    ctx.fillStyle = t.textMain;
    ctx.font = '600 ' + Math.max(12, Math.round(size * 0.145)) + 'px "Lexend", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(g.short, 0, half - 7);

    // Sorotan target Pesanan Ratu (cincin tipis emas berdenyut jika permata ini target)
    if (o.isTarget) {
      const pulse = reduced ? 0.85 : 0.55 + 0.45 * Math.sin(time * 5.5);
      roundRectPath(ctx, -half + 1, -half + 1, size - 2, size - 2, 13);
      ctx.strokeStyle = 'rgba(255, 224, 90, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.restore();
  }

  /** Hasilkan partikel efek gabungan / pecah kutukan sesuai tema skin. */
  function spawnMergeFx(particles, id, x, y, lv, kind) {
    const t = THEMES[id] || THEMES.dasar;
    const g = lv > 0 ? gemSpec(lv) : null;
    const isCurse = kind === 'curse';
    const isCrown = lv >= 10 || kind === 'order';
    const count = isCrown ? 16 : isCurse ? 12 : id === 'mahkota' ? 12 : 9;
    const maxCap = 72;

    for (let i = 0; i < count; i++) {
      if (particles.length >= maxCap) particles.shift();
      const a = (i / count) * TAU + fxRand() * 0.5;
      const spd = (isCrown ? 110 : 65) + fxRand() * (isCrown ? 140 : 100);
      const color = isCurse
        ? (i % 2 === 0 ? '#d896ff' : '#ffd24c')
        : (i % 3 === 0 && g ? g.fill : t.fxColors[i % t.fxColors.length]);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (t.fxKind === 'bubble' ? 35 : 10),
        r: (isCrown ? 4.5 : 3.2) + fxRand() * 3,
        life: 0.36 + fxRand() * 0.28,
        maxLife: 0.64,
        color,
        shape: isCurse ? 'shard' : t.fxKind,
        rot: fxRand() * TAU,
      });
    }
  }

  function drawParticle(ctx, p) {
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);

    if (p.shape === 'bubble') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 1.15, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-p.r * 0.35, -p.r * 0.35, p.r * 0.28, 0, TAU);
      ctx.fill();
    } else if (p.shape === 'star' || p.shape === 'gold') {
      ctx.fillStyle = p.color;
      starPath(ctx, 0, 0, p.r * 1.4, p.r * 0.5, 4, 0);
      ctx.fill();
    } else if (p.shape === 'shard') {
      ctx.fillStyle = p.color;
      polyPath(ctx, [[0, -p.r * 1.3], [p.r * 0.9, 0], [0, p.r * 1.1], [-p.r * 0.8, 0]]);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Preview toko: mini papan 3x3 animatif (tanpa state luar, tanpa Math.random). */
  function preview(ctx, w, h, id, time) {
    const t = THEMES[id] || THEMES.dasar;
    const reduced = Boolean(Supis && Supis.reducedMotion);
    const tm = reduced ? 0.8 : time || 0;

    ctx.save();
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, t.bgTop);
    bg.addColorStop(1, t.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Hiasan latar mini skin
    if (id === 'perak') {
      for (let i = 0; i < 6; i++) {
        const bx = (w * (0.14 + i * 0.16) + Math.sin(tm * 1.5 + i) * 5) % w;
        const by = h - (((tm * 24 + i * 28) % (h + 16)) - 8);
        ctx.strokeStyle = 'rgba(170, 240, 255, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, 3 + (i % 3), 0, TAU);
        ctx.stroke();
      }
    } else if (id === 'safir') {
      ctx.fillStyle = 'rgba(235, 224, 255, 0.32)';
      ctx.beginPath();
      ctx.arc(w - 22, 22, 13, 0, TAU);
      ctx.fill();
      ctx.fillStyle = t.bgTop;
      ctx.beginPath();
      ctx.arc(w - 17, 19, 11, 0, TAU);
      ctx.fill();
      for (let i = 0; i < 5; i++) {
        const sx = 18 + i * (w * 0.19);
        const sy = 18 + ((i * 23) % Math.max(24, h - 36));
        ctx.fillStyle = 'rgba(220, 196, 255, ' + (0.35 + 0.45 * Math.sin(tm * 3 + i)).toFixed(2) + ')';
        starPath(ctx, sx, sy, 4.5, 1.5, 4, tm + i);
        ctx.fill();
      }
    } else if (id === 'mahkota') {
      for (let i = 0; i < 6; i++) {
        const ang = tm * 0.8 + (i * TAU) / 6;
        const gx = w * 0.5 + Math.cos(ang) * (w * 0.4);
        const gy = h * 0.5 + Math.sin(ang) * (h * 0.36);
        ctx.fillStyle = 'rgba(255, 214, 71, 0.45)';
        starPath(ctx, gx, gy, 5, 1.8, 4, ang);
        ctx.fill();
      }
    }

    // Mini papan 3x3 di tengah
    const boardSize = Math.min(w * 0.72, h * 0.84);
    const bx = (w - boardSize) / 2;
    const by = (h - boardSize) / 2;
    const pad = 6;
    const gap = 4;
    const cell = (boardSize - pad * 2 - gap * 2) / 3;

    roundRectPath(ctx, bx, by, boardSize, boardSize, 10);
    ctx.fillStyle = t.boardInner;
    ctx.fill();
    ctx.strokeStyle = t.boardRim;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const sx = bx + pad + c * (cell + gap);
        const sy = by + pad + r * (cell + gap);
        roundRectPath(ctx, sx, sy, cell, cell, 6);
        ctx.fillStyle = t.slotBg;
        ctx.fill();
      }
    }

    // Siklus geser & gabung 2.4 detik: dua Rubi (Lv 6) meluncur & bergabung jadi Mahkota Raja!
    const cycle = (tm % 2.4) / 2.4;
    const slotPos = (r, c) => ({ x: bx + pad + c * (cell + gap), y: by + pad + r * (cell + gap) });

    // Permata diam pelengkap
    const p00 = slotPos(0, 0);
    const p02 = slotPos(0, 2);
    const p20 = slotPos(2, 0);
    const p22 = slotPos(2, 2);
    drawTile(ctx, id, 3, p00.x, p00.y, cell, tm, { reduced });
    drawTile(ctx, id, 4, p02.x, p02.y, cell, tm, { reduced });
    drawTile(ctx, id, 2, p20.x, p20.y, cell, tm, { reduced });
    drawTile(ctx, id, 7, p22.x, p22.y, cell, tm, { reduced });

    const left = slotPos(1, 0);
    const mid = slotPos(1, 1);
    const right = slotPos(1, 2);

    if (cycle < 0.45) {
      const k = Math.max(0, Math.min(1, cycle / 0.38));
      const ease = 1 - (1 - k) * (1 - k);
      drawTile(ctx, id, 6, left.x + (mid.x - left.x) * ease, mid.y, cell, tm, { reduced });
      drawTile(ctx, id, 6, right.x + (mid.x - right.x) * ease, mid.y, cell, tm, { reduced });
    } else {
      const popT = Math.min(1, (cycle - 0.45) / 0.25);
      const scale = reduced ? 1 : 1 + Math.sin(popT * Math.PI) * 0.16;
      drawTile(ctx, id, 10, mid.x, mid.y, cell, tm, { reduced, scale, isTarget: true });

      // Percikan efek skin saat bergabung
      if (!reduced && popT < 0.95) {
        const cx = mid.x + cell / 2;
        const cy = mid.y + cell / 2;
        for (let i = 0; i < 6; i++) {
          const a = (i * TAU) / 6 + 0.3;
          const dist = cell * 0.3 + popT * cell * 0.72;
          const px = cx + Math.cos(a) * dist;
          const py = cy + Math.sin(a) * dist;
          drawParticle(ctx, {
            x: px,
            y: py,
            r: 3.4 * (1 - popT * 0.6),
            life: 1 - popT,
            maxLife: 1,
            color: t.fxColors[i % t.fxColors.length],
            shape: t.fxKind,
            rot: a,
          });
        }
      }
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const theme = THEMES[id];
    data[id] = {
      id,
      theme,
      GEMS,
      gemSpec,
      roundRectPath,
      drawBackdrop: (ctx, w, h, boardRect, cellSize, gap, pad) =>
        drawBackdrop(ctx, id, w, h, boardRect, cellSize, gap, pad),
      drawAmbient: (ctx, boardRect, time, reduced) =>
        drawAmbient(ctx, id, boardRect, time, reduced),
      drawGemIcon: (ctx, lv, cx, cy, r, time, reduced) =>
        drawGemIcon(ctx, lv, cx, cy, r, time, reduced),
      drawTile: (ctx, lv, x, y, size, time, opts) =>
        drawTile(ctx, id, lv, x, y, size, time, opts),
      spawnMergeFx: (particles, x, y, lv, kind) =>
        spawnMergeFx(particles, id, x, y, lv, kind),
      drawParticle,
    };
  }

  Supis.skins.define('gabung-mahkota', data, preview);
})();
