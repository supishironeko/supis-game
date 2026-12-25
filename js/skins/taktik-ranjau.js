/* Taktik Ranjau • 4 skin peta sonar & ekspedisi samudra.
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    sonar: {
      bgTop: '#071829',
      bgMid: '#0b253d',
      bgBot: '#10324e',
      gridLine: 'rgba(62, 240, 208, 0.09)',
      accent: '#3ef0d0',
      accentSoft: 'rgba(62, 240, 208, 0.24)',
      brass: '#d8b25c',
      brassBright: '#f6d57a',
      boardBg: '#061524',
      boardBorder: '#d8b25c',
      tileTop: '#1c4f73',
      tileBot: '#123652',
      tileHi: '#3d7fa8',
      tileLo: '#091f32',
      tileRev: '#0c243a',
      tileRevBorder: '#1a4261',
      coralTop: '#2a4559',
      coralBot: '#162836',
      coralAccent: '#3d7080',
      flagColor: '#ff4757',
      flagHighlight: '#ff8a95',
      flagPole: '#f6d57a',
      mineBody: '#1e2c3a',
      mineRim: '#6e8ba3',
      mineCore: '#ff4757',
      textMain: '#eef9fc',
      textDim: '#8ab8ce',
      sparkColors: ['#3ef0d0', '#f6d57a', '#7cf7e4', '#ffffff'],
      numColors: ['', '#53d8ff', '#4ce69e', '#ff6e7a', '#b68cff', '#ffb85c', '#3ef0d0', '#f598d8', '#dcebf5'],
    },
    kertas: {
      bgTop: '#1b130c',
      bgMid: '#2b1e13',
      bgBot: '#3a291a',
      gridLine: 'rgba(230, 198, 138, 0.1)',
      accent: '#e5b963',
      accentSoft: 'rgba(229, 185, 99, 0.24)',
      brass: '#c9973e',
      brassBright: '#f5d487',
      boardBg: '#2a1d12',
      boardBorder: '#d6a953',
      tileTop: '#e3cf9f',
      tileBot: '#c9af77',
      tileHi: '#f7eccb',
      tileLo: '#8c6f3d',
      tileRev: '#efe2c0',
      tileRevBorder: '#bfa46f',
      coralTop: '#6b533b',
      coralBot: '#473524',
      coralAccent: '#8c6e4d',
      flagColor: '#b8252a',
      flagHighlight: '#e85d56',
      flagPole: '#734b1f',
      mineBody: '#332820',
      mineRim: '#8a6d49',
      mineCore: '#d63031',
      textMain: '#fbf1d8',
      textDim: '#ccb58b',
      sparkColors: ['#3d2918', '#e5b963', '#8c5d2a', '#b8252a'],
      numColors: ['', '#1b4f9c', '#1e7342', '#b8252a', '#5f2c8c', '#9c4c12', '#127378', '#70264c', '#332820'],
    },
    cyber: {
      bgTop: '#030d0b',
      bgMid: '#071c16',
      bgBot: '#0c2920',
      gridLine: 'rgba(57, 255, 156, 0.1)',
      accent: '#39ff9c',
      accentSoft: 'rgba(57, 255, 156, 0.25)',
      brass: '#29d9a4',
      brassBright: '#80ffcb',
      boardBg: '#030f0c',
      boardBorder: '#39ff9c',
      tileTop: '#103b2e',
      tileBot: '#08231b',
      tileHi: '#2ef598',
      tileLo: '#04120e',
      tileRev: '#071a14',
      tileRevBorder: '#154736',
      coralTop: '#1a2636',
      coralBot: '#0d141f',
      coralAccent: '#ff3ea5',
      flagColor: '#ff3ea5',
      flagHighlight: '#ff8fd0',
      flagPole: '#39ff9c',
      mineBody: '#161b26',
      mineRim: '#39ff9c',
      mineCore: '#ff3ea5',
      textMain: '#d9ffed',
      textDim: '#6ec49e',
      sparkColors: ['#39ff9c', '#ff3ea5', '#42e8ff', '#ffffff'],
      numColors: ['', '#42e8ff', '#39ff9c', '#ff4d94', '#c27dff', '#ffd24d', '#54ffe0', '#ff824d', '#d9ffed'],
    },
    emas: {
      bgTop: '#091024',
      bgMid: '#121d3d',
      bgBot: '#1b2952',
      gridLine: 'rgba(255, 212, 82, 0.1)',
      accent: '#ffd452',
      accentSoft: 'rgba(255, 212, 82, 0.24)',
      brass: '#f2be42',
      brassBright: '#fff0a8',
      boardBg: '#0a1229',
      boardBorder: '#ffd452',
      tileTop: '#263a70',
      tileBot: '#17254d',
      tileHi: '#f5cb5c',
      tileLo: '#0c142e',
      tileRev: '#111b3a',
      tileRevBorder: '#3a4a7a',
      coralTop: '#3e3352',
      coralBot: '#211a30',
      coralAccent: '#d4a644',
      flagColor: '#ffd452',
      flagHighlight: '#fff6c2',
      flagPole: '#ff4769',
      mineBody: '#242336',
      mineRim: '#f2be42',
      mineCore: '#ff4769',
      textMain: '#fff7de',
      textDim: '#b8c3e0',
      sparkColors: ['#ffd452', '#fff4b3', '#ff4d79', '#5ce6ff'],
      numColors: ['', '#6be0ff', '#5cf0a8', '#ff6b8b', '#cca3ff', '#ffd452', '#4ff0e0', '#ffa05c', '#fff7de'],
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

  function drawCompassRose(ctx, cx, cy, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      const len = i % 2 === 0 ? r * 1.15 : r * 0.78;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    drawStar(ctx, 0, 0, r * 0.45, r * 0.14, 4, 0, color);
    ctx.restore();
  }

  function drawBackground(ctx, id, w, h, time, reducedMotion) {
    const th = THEMES[id] || THEMES.sonar;
    const t = reducedMotion ? 0 : time;

    // Latar gradien dasar
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.5, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Garis koordinat peta laut halus
    ctx.save();
    ctx.strokeStyle = th.gridLine;
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = 20; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 20; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const cx = w * 0.5;
    const cy = h * 0.48;

    if (id === 'sonar') {
      // Lingkaran jangkauan sonar + sapuan radar mint-cyan
      for (let i = 1; i <= 4; i++) {
        ctx.strokeStyle = 'rgba(62, 240, 208, ' + (0.14 - i * 0.022) + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, i * 68, 0, TAU);
        ctx.stroke();
      }
      const sweep = t * 0.72;
      const sweepR = Math.max(w, h) * 0.52;
      ctx.fillStyle = 'rgba(62, 240, 208, 0.07)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, sweepR, sweep - 0.52, sweep);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(62, 240, 208, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweep) * sweepR, cy + Math.sin(sweep) * sweepR);
      ctx.stroke();
    } else if (id === 'kertas') {
      // Kompas emas berputar lambat & garis pelayaran
      drawCompassRose(ctx, cx, cy, 130, t * 0.09, '#e5b963', 0.16);
      drawCompassRose(ctx, w * 0.16, h * 0.16, 42, -t * 0.15, '#e5b963', 0.14);
      ctx.strokeStyle = 'rgba(229, 185, 99, 0.12)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(24, h * 0.12);
      ctx.quadraticCurveTo(w * 0.5, h * 0.3, w - 24, h * 0.16);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (id === 'cyber') {
      // Pemindai horizontal neon hijau + denyut node digital
      const scanY = ((t * 72) % (h + 80)) - 40;
      const scanGrad = ctx.createLinearGradient(0, scanY - 32, 0, scanY + 6);
      scanGrad.addColorStop(0, 'rgba(57, 255, 156, 0)');
      scanGrad.addColorStop(0.85, 'rgba(57, 255, 156, 0.12)');
      scanGrad.addColorStop(1, 'rgba(57, 255, 156, 0.35)');
      ctx.fillStyle = scanGrad;
      ctx.fillRect(0, scanY - 32, w, 38);

      ctx.fillStyle = 'rgba(57, 255, 156, 0.22)';
      for (let i = 0; i < 10; i++) {
        const nx = ((i * 67 + 20) % (w - 40)) + 20;
        const ny = ((i * 93 + 40) % (h - 80)) + 40;
        const pulse = 1.5 + Math.sin(t * 3 + i) * 1.1;
        ctx.fillRect(nx - pulse, ny - pulse, pulse * 2, pulse * 2);
      }
    } else {
      // Ekspedisi Emas: pancaran sinar mahkota emas & kilau bintang permata
      drawCompassRose(ctx, cx, cy, 145, t * 0.12, '#ffd452', 0.14);
      for (let i = 0; i < 8; i++) {
        const sx = ((i * 79 + 34) % (w - 48)) + 24;
        const sy = ((i * 113 + 52) % (h - 90)) + 45;
        const pulse = 0.45 + 0.55 * Math.sin(t * 2.6 + i * 1.4);
        ctx.globalAlpha = 0.18 + pulse * 0.28;
        drawStar(ctx, sx, sy, 4 + pulse * 2.2, 1.5, 4, t * 0.8 + i, i % 2 ? '#ffd452' : '#7ae8ff');
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function drawTileHidden(ctx, id, x, y, size, time, opts) {
    const th = THEMES[id] || THEMES.sonar;
    const o = opts || {};
    const pad = Math.max(1.2, size * 0.05);
    const tx = x + pad;
    const ty = y + pad;
    const tw = size - pad * 2;
    const thh = size - pad * 2;
    const r = Math.max(3, size * 0.14);

    ctx.save();
    // Bayangan bawah
    roundedRectPath(ctx, tx, ty + 1.5, tw, thh, r);
    ctx.fillStyle = th.tileLo;
    ctx.fill();

    // Badan ubin timbul
    const grad = ctx.createLinearGradient(tx, ty, tx, ty + thh);
    grad.addColorStop(0, th.tileTop);
    grad.addColorStop(1, th.tileBot);
    roundedRectPath(ctx, tx, ty, tw, thh - 1.5, r);
    ctx.fillStyle = grad;
    ctx.fill();

    // Kilau bevel atas
    ctx.strokeStyle = o.hover ? th.accent : th.tileHi;
    ctx.lineWidth = o.hover ? 1.8 : 1.1;
    roundedRectPath(ctx, tx + 0.6, ty + 0.6, tw - 1.2, thh - 2.6, Math.max(2, r - 0.8));
    ctx.stroke();

    // Aksen detail khas tiap skin di tengah ubin tertutup
    if (id === 'sonar') {
      ctx.fillStyle = 'rgba(62, 240, 208, 0.14)';
      ctx.beginPath();
      ctx.arc(tx + tw * 0.5, ty + thh * 0.48, Math.max(1.5, size * 0.08), 0, TAU);
      ctx.fill();
    } else if (id === 'kertas') {
      ctx.strokeStyle = 'rgba(115, 75, 31, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx + tw * 0.25, ty + thh * 0.25);
      ctx.lineTo(tx + tw * 0.75, ty + thh * 0.75);
      ctx.stroke();
    } else if (id === 'cyber') {
      ctx.strokeStyle = 'rgba(57, 255, 156, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx + 4, ty + thh * 0.5);
      ctx.lineTo(tx + tw * 0.35, ty + thh * 0.5);
      ctx.lineTo(tx + tw * 0.5, ty + thh * 0.35);
      ctx.stroke();
    } else {
      // Emas: sudut berlian kecil
      drawStar(ctx, tx + tw * 0.5, ty + thh * 0.48, Math.max(2.2, size * 0.12), Math.max(1, size * 0.05), 4, 0, 'rgba(255, 212, 82, 0.35)');
    }

    // Sorotan pindai Radar Sonar (3x3)
    if (o.sonarGlow > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 9);
      roundedRectPath(ctx, tx, ty, tw, thh - 1.5, r);
      ctx.fillStyle = th.accent;
      ctx.globalAlpha = Math.min(0.45, o.sonarGlow * (0.22 + pulse * 0.2));
      ctx.fill();
      ctx.globalAlpha = Math.min(1, o.sonarGlow);
      ctx.strokeStyle = th.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawTileRevealed(ctx, id, x, y, size, time, opts) {
    const th = THEMES[id] || THEMES.sonar;
    const o = opts || {};
    const pad = Math.max(1, size * 0.04);
    const tx = x + pad;
    const ty = y + pad;
    const tw = size - pad * 2;
    const thh = size - pad * 2;
    const r = Math.max(2.5, size * 0.11);

    ctx.save();
    roundedRectPath(ctx, tx, ty, tw, thh, r);
    ctx.fillStyle = o.exploded ? '#6e1620' : th.tileRev;
    ctx.fill();

    ctx.strokeStyle = o.chordFlash > 0 ? th.accent : th.tileRevBorder;
    ctx.lineWidth = o.chordFlash > 0 ? 1.8 : 1;
    ctx.stroke();

    if (o.pop > 0) {
      roundedRectPath(ctx, tx, ty, tw, thh, r);
      ctx.fillStyle = th.accent;
      ctx.globalAlpha = o.pop * 0.32;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCoral(ctx, id, x, y, size, time, seed) {
    const th = THEMES[id] || THEMES.sonar;
    const pad = Math.max(1.2, size * 0.05);
    const tx = x + pad;
    const ty = y + pad;
    const tw = size - pad * 2;
    const thh = size - pad * 2;
    const cx = x + size * 0.5;
    const cy = y + size * 0.5;
    const r = Math.max(3, size * 0.16);

    ctx.save();
    const grad = ctx.createLinearGradient(tx, ty, tx + tw, ty + thh);
    grad.addColorStop(0, th.coralTop);
    grad.addColorStop(1, th.coralBot);
    roundedRectPath(ctx, tx, ty, tw, thh, r);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = th.coralAccent;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Formasi karang / batu pulau / blok siber / terumbu emas
    if (id === 'cyber') {
      ctx.strokeStyle = 'rgba(255, 62, 165, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tx + 5, ty + 5);
      ctx.lineTo(tx + tw - 5, ty + thh - 5);
      ctx.moveTo(tx + tw - 5, ty + 5);
      ctx.lineTo(tx + 5, ty + thh - 5);
      ctx.stroke();
    } else {
      const s = seed || 1;
      const offX = ((s * 13) % 5) - 2;
      ctx.fillStyle = th.coralAccent;
      ctx.beginPath();
      ctx.arc(cx - size * 0.14 + offX * 0.5, cy + size * 0.06, size * 0.17, 0, TAU);
      ctx.arc(cx + size * 0.14, cy - size * 0.05, size * 0.14, 0, TAU);
      ctx.arc(cx, cy - size * 0.12, size * 0.13, 0, TAU);
      ctx.fill();
      if (id === 'emas') {
        drawStar(ctx, cx, cy, size * 0.14, size * 0.06, 4, time * 0.6 + s, '#ffd452');
      }
    }
    ctx.restore();
  }

  function drawFlag(ctx, id, cx, cy, size, time) {
    const th = THEMES[id] || THEMES.sonar;
    const s = size * 0.38;
    const wave = Math.sin(time * 5 + cx * 0.05) * (s * 0.12);

    ctx.save();
    ctx.translate(cx, cy);

    if (id === 'emas') {
      // Bendera mahkota emas + permata ruby
      ctx.strokeStyle = '#ffd452';
      ctx.lineWidth = Math.max(1.8, size * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, s * 0.85);
      ctx.lineTo(-s * 0.35, -s * 0.82);
      ctx.stroke();

      // Panji emas
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, -s * 0.78);
      ctx.quadraticCurveTo(s * 0.25, -s * 0.92 + wave, s * 0.78, -s * 0.45 + wave);
      ctx.quadraticCurveTo(s * 0.22, -s * 0.15 + wave, -s * 0.3, -s * 0.12);
      ctx.closePath();
      ctx.fillStyle = '#ffd452';
      ctx.fill();
      ctx.strokeStyle = '#fff6c2';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Mahkota kecil di ujung tiang + permata ruby
      ctx.beginPath();
      ctx.arc(-s * 0.35, -s * 0.86, s * 0.2, 0, TAU);
      ctx.fillStyle = '#ff4769';
      ctx.fill();

      // Tumpuan dasar
      ctx.fillStyle = '#f2be42';
      roundedRectPath(ctx, -s * 0.7, s * 0.68, s * 1.15, s * 0.28, 2);
      ctx.fill();
    } else if (id === 'cyber') {
      // Pemindai hologram bendera neon
      ctx.strokeStyle = '#39ff9c';
      ctx.lineWidth = Math.max(1.8, size * 0.06);
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, s * 0.82);
      ctx.lineTo(-s * 0.35, -s * 0.8);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-s * 0.28, -s * 0.78);
      ctx.lineTo(s * 0.78, -s * 0.42 + wave * 0.6);
      ctx.lineTo(-s * 0.28, -s * 0.06);
      ctx.closePath();
      ctx.fillStyle = '#ff3ea5';
      ctx.fill();
      ctx.strokeStyle = '#80ffcb';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Cincin hologram dasar
      ctx.strokeStyle = '#39ff9c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-s * 0.1, s * 0.78, s * 0.58, s * 0.2, 0, 0, TAU);
      ctx.stroke();
    } else if (id === 'kertas') {
      // Bendera peta kuno dengan segel lilin merah
      ctx.strokeStyle = th.flagPole;
      ctx.lineWidth = Math.max(2, size * 0.065);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.32, s * 0.82);
      ctx.lineTo(-s * 0.32, -s * 0.82);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-s * 0.28, -s * 0.78);
      ctx.lineTo(s * 0.78, -s * 0.54 + wave);
      ctx.lineTo(s * 0.44, -s * 0.36 + wave * 0.5);
      ctx.lineTo(s * 0.76, -s * 0.16 + wave);
      ctx.lineTo(-s * 0.28, -s * 0.08);
      ctx.closePath();
      ctx.fillStyle = th.flagColor;
      ctx.fill();
      ctx.strokeStyle = '#f5d487';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(-s * 0.32, s * 0.76, s * 0.28, 0, TAU);
      ctx.fillStyle = '#b8252a';
      ctx.fill();
    } else {
      // Sonar Laut: pin bendera merah menyala + ujung suar kuningan
      ctx.strokeStyle = th.flagPole;
      ctx.lineWidth = Math.max(1.8, size * 0.062);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s * 0.34, s * 0.84);
      ctx.lineTo(-s * 0.34, -s * 0.8);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-s * 0.28, -s * 0.78);
      ctx.quadraticCurveTo(s * 0.28, -s * 0.86 + wave, s * 0.78, -s * 0.44 + wave);
      ctx.quadraticCurveTo(s * 0.22, -s * 0.14 + wave, -s * 0.28, -s * 0.08);
      ctx.closePath();
      ctx.fillStyle = th.flagColor;
      ctx.fill();
      ctx.strokeStyle = th.flagHighlight;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Lampu suar berkedip di puncak pin
      const blink = 0.65 + 0.35 * Math.sin(time * 7);
      ctx.beginPath();
      ctx.arc(-s * 0.34, -s * 0.84, s * 0.19, 0, TAU);
      ctx.fillStyle = 'rgba(62, 240, 208, ' + blink + ')';
      ctx.fill();

      ctx.fillStyle = th.flagPole;
      roundedRectPath(ctx, -s * 0.68, s * 0.68, s * 1.1, s * 0.26, 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawMine(ctx, id, cx, cy, size, time, exploded) {
    const th = THEMES[id] || THEMES.sonar;
    const r = size * 0.26;
    const spikeLen = size * 0.38;

    ctx.save();
    ctx.translate(cx, cy);

    if (exploded) {
      const blast = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, size * 0.5);
      blast.addColorStop(0, '#fff2a6');
      blast.addColorStop(0.55, '#ff5252');
      blast.addColorStop(1, 'rgba(255, 60, 40, 0)');
      ctx.fillStyle = blast;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.5, 0, TAU);
      ctx.fill();
    }

    // 8 duri ranjau laut
    ctx.strokeStyle = th.mineRim;
    ctx.lineWidth = Math.max(2, size * 0.07);
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + (exploded ? 0.2 : 0);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
      ctx.lineTo(Math.cos(a) * spikeLen, Math.sin(a) * spikeLen);
      ctx.stroke();
    }

    // Bola ranjau utama
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = th.mineBody;
    ctx.fill();
    ctx.strokeStyle = th.mineRim;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Inti bahaya berdenyut
    const pulse = 0.65 + 0.35 * Math.sin(time * 8);
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.36 + pulse * 0.1), 0, TAU);
    ctx.fillStyle = exploded ? '#fff49c' : th.mineCore;
    ctx.fill();

    // Kilau logam
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.32, r * 0.2, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();

    ctx.restore();
  }

  function drawChest(ctx, id, cx, cy, size, time, opened) {
    const w = size * 0.62;
    const h = size * 0.48;
    const x = cx - w / 2;
    const y = cy - h / 2 + size * 0.04;

    ctx.save();

    // Cahaya peti harta berkilau
    const glow = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.48);
    glow.addColorStop(0, opened ? 'rgba(255, 232, 128, 0.55)' : 'rgba(255, 212, 82, 0.35)');
    glow.addColorStop(1, 'rgba(255, 212, 82, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.48, 0, TAU);
    ctx.fill();

    // Badan peti
    const bodyCol = id === 'cyber' ? '#0d3d32' : '#7a4419';
    const trimCol = id === 'cyber' ? '#39ff9c' : '#ffd452';
    roundedRectPath(ctx, x, y, w, h, Math.max(2, size * 0.08));
    ctx.fillStyle = bodyCol;
    ctx.fill();
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Tutup peti
    ctx.fillStyle = id === 'cyber' ? '#145c4b' : '#9c5a22';
    roundedRectPath(ctx, x - 1, y - h * 0.18, w + 2, h * 0.46, Math.max(2, size * 0.08));
    ctx.fill();
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Kunci emas tengah
    ctx.fillStyle = trimCol;
    ctx.fillRect(cx - w * 0.1, y + h * 0.14, w * 0.2, h * 0.3);

    // Kilau bintang berputar
    const twinkle = 0.6 + 0.4 * Math.sin(time * 6 + cx);
    drawStar(ctx, cx + w * 0.34, y - h * 0.12, size * 0.12 * twinkle, size * 0.045 * twinkle, 4, time * 2.2, '#fff9c4');

    ctx.restore();
  }

  function drawParticle(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'kertas') {
      // Percikan tinta peta berbentuk tetes
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.9, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x + p.size * 0.7, p.y - p.size * 0.5, p.size * 0.45, 0, TAU);
      ctx.fill();
    } else if (id === 'cyber') {
      // Riak kotak digital neon
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-p.size, -p.size, p.size * 2, p.size * 2);
    } else if (id === 'emas') {
      // Kilau bintang permata 4 sisi
      drawStar(ctx, p.x, p.y, p.size * 1.45, p.size * 0.52, 4, p.rot || 0, p.color);
    } else {
      // Sonar Laut: gelembung & percikan bercahaya
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRadarWave(ctx, id, cx, cy, radius, alpha, time) {
    const th = THEMES[id] || THEMES.sonar;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.strokeStyle = th.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2, radius), 0, TAU);
    ctx.stroke();

    ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.45));
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(1, radius * 0.74), 0, TAU);
    ctx.stroke();

    if (id === 'kertas') {
      drawCompassRose(ctx, cx, cy, Math.max(8, radius * 0.55), time * 1.6, th.accent, alpha * 0.65);
    } else if (id === 'cyber') {
      ctx.strokeStyle = '#ff3ea5';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(cx - radius * 0.72, cy - radius * 0.72, radius * 1.44, radius * 1.44);
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const th = THEMES[id] || THEMES.sonar;
    const t = time || 0;
    ctx.save();

    drawBackground(ctx, id, w, h, t, false);

    // Mini papan ekspedisi 4x2 di tengah preview
    const cols = 4;
    const rows = 2;
    const cell = Math.min((w * 0.76) / cols, (h * 0.64) / rows);
    const bw = cell * cols;
    const bh = cell * rows;
    const ox = (w - bw) / 2;
    const oy = (h - bh) / 2 + 4;

    // Bingkai papan mini
    roundedRectPath(ctx, ox - 6, oy - 6, bw + 12, bh + 12, 8);
    ctx.fillStyle = th.boardBg;
    ctx.fill();
    ctx.strokeStyle = th.boardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Isi sel: kombinasi terbuka (angka 1, 2, peti), tertutup + bendera, karang
    const layout = [
      ['rev1', 'rev2', 'flag', 'hid'],
      ['rev0', 'chest', 'hid', 'coral'],
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        const kind = layout[r][c];
        if (kind === 'coral') {
          drawCoral(ctx, id, x, y, cell, t, r * 3 + c + 1);
        } else if (kind === 'hid' || kind === 'flag') {
          const glow = kind === 'flag' ? 0.55 + 0.35 * Math.sin(t * 4) : 0;
          drawTileHidden(ctx, id, x, y, cell, t, { hover: c === 3 && r === 0, sonarGlow: glow });
          if (kind === 'flag') {
            drawFlag(ctx, id, x + cell / 2, y + cell / 2, cell, t);
          }
        } else {
          drawTileRevealed(ctx, id, x, y, cell, t, {});
          if (kind === 'rev1' || kind === 'rev2') {
            const num = kind === 'rev1' ? 1 : 2;
            ctx.fillStyle = th.numColors[num];
            ctx.font = '700 ' + Math.round(cell * 0.56) + 'px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(num), x + cell / 2, y + cell / 2 + 1);
          } else if (kind === 'chest') {
            drawChest(ctx, id, x + cell / 2, y + cell / 2, cell, t, true);
          }
        }
      }
    }

    // Gelombang sonar animatif dari sel bendera
    const waveR = ((t * 42) % 44) + 10;
    const waveAlpha = Math.max(0, 1 - waveR / 54);
    drawRadarWave(ctx, id, ox + cell * 2.5, oy + cell * 0.5, waveR, waveAlpha * 0.75, t);

    // Partikel khas tiap skin di sekeliling papan
    for (let i = 0; i < 6; i++) {
      const px = ((i * 0.19 + t * 0.06) % 1) * w;
      const py = ((i * 0.31 + Math.sin(t + i) * 0.08 + 0.14) % 1) * h;
      drawParticle(ctx, id, {
        x: px,
        y: py,
        size: 2.6 + (i % 2),
        rot: t * 2 + i,
        alpha: 0.75,
        color: th.sparkColors[i % th.sparkColors.length],
      });
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const th = THEMES[id];
    data[id] = {
      id,
      palette: th,
      drawBackground: (ctx, w, h, time, reducedMotion) => drawBackground(ctx, id, w, h, time, reducedMotion),
      drawTileHidden: (ctx, x, y, size, time, opts) => drawTileHidden(ctx, id, x, y, size, time, opts),
      drawTileRevealed: (ctx, x, y, size, time, opts) => drawTileRevealed(ctx, id, x, y, size, time, opts),
      drawCoral: (ctx, x, y, size, time, seed) => drawCoral(ctx, id, x, y, size, time, seed),
      drawFlag: (ctx, cx, cy, size, time) => drawFlag(ctx, id, cx, cy, size, time),
      drawMine: (ctx, cx, cy, size, time, exploded) => drawMine(ctx, id, cx, cy, size, time, exploded),
      drawChest: (ctx, cx, cy, size, time, opened) => drawChest(ctx, id, cx, cy, size, time, opened),
      drawParticle: (ctx, p) => drawParticle(ctx, id, p),
      drawRadarWave: (ctx, cx, cy, radius, alpha, time) => drawRadarWave(ctx, id, cx, cy, radius, alpha, time),
    };
  }

  skins.define('taktik-ranjau', data, preview);
})();
