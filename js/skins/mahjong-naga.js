/* Mahjong Naga - 4 skin ubin 3D semu (dasar, perak, safir, mahkota) + 21 simbol Nusantara kontras tinggi. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  /* ---------- Tema Meja & Ubin per Skin ---------- */
  const THEMES = {
    dasar: {
      id: 'dasar',
      bgTop: '#124739',
      bgMid: '#0b3328',
      bgBot: '#062019',
      frameOuter: '#452811',
      frameInner: '#6e421e',
      frameRim: '#e0b14c',
      trayBg: '#1c1209',
      trayBorder: '#cfa042',
      faceTop: '#fffbf0',
      faceBot: '#eddcb9',
      faceDimTop: '#cfc6b2',
      faceDimBot: '#b6ab94',
      sideRight: '#8c6131',
      sideBottom: '#5e3c18',
      sideDimRight: '#634625',
      sideDimBottom: '#422b12',
      rim: '#734b20',
      innerRim: 'rgba(181, 134, 62, 0.45)',
      glint: 'rgba(255, 255, 255, 0.65)',
      spark: ['#ffe07d', '#fff8d9', '#6ee7b7', '#f59e0b'],
      dragonSweep: false,
    },
    perak: {
      id: 'perak',
      bgTop: '#102930',
      bgMid: '#0a1e24',
      bgBot: '#051217',
      frameOuter: '#142e2a',
      frameInner: '#1f4d43',
      frameRim: '#7cf2c4',
      trayBg: '#09181c',
      trayBorder: '#57d6a8',
      faceTop: '#e6fff2',
      faceBot: '#99e6c3',
      faceDimTop: '#9ec4b3',
      faceDimBot: '#73a18d',
      sideRight: '#247d58',
      sideBottom: '#134d36',
      sideDimRight: '#1a593f',
      sideDimBottom: '#0d3625',
      rim: '#155c40',
      innerRim: 'rgba(255, 255, 255, 0.72)',
      glint: 'rgba(230, 255, 245, 0.85)',
      spark: ['#a7f3d0', '#34d399', '#ffffff', '#67e8f9'],
      dragonSweep: false,
    },
    safir: {
      id: 'safir',
      bgTop: '#112754',
      bgMid: '#0b1b3d',
      bgBot: '#061026',
      frameOuter: '#14244a',
      frameInner: '#1e3975',
      frameRim: '#99ccff',
      trayBg: '#09132b',
      trayBorder: '#6eb4ff',
      faceTop: '#ffffff',
      faceBot: '#d9ecff',
      faceDimTop: '#b7c8db',
      faceDimBot: '#97afc9',
      sideRight: '#2d5ca8',
      sideBottom: '#1a3870',
      sideDimRight: '#214278',
      sideDimBottom: '#12274f',
      rim: '#1d448a',
      innerRim: 'rgba(37, 99, 235, 0.55)',
      glint: 'rgba(255, 255, 255, 0.9)',
      spark: ['#93c5fd', '#ffffff', '#38bdf8', '#fde68a'],
      dragonSweep: false,
    },
    mahkota: {
      id: 'mahkota',
      bgTop: '#24182e',
      bgMid: '#170f21',
      bgBot: '#0c0812',
      frameOuter: '#21150a',
      frameInner: '#42290e',
      frameRim: '#ffd454',
      trayBg: '#120b17',
      trayBorder: '#f5be3d',
      faceTop: '#2d233b',
      faceBot: '#181224',
      faceDimTop: '#221c2c',
      faceDimBot: '#130f1a',
      medallionTop: '#fff8e3',
      medallionBot: '#f0dfb4',
      medallionDimTop: '#c4baa3',
      medallionDimBot: '#a89d86',
      sideRight: '#b87d14',
      sideBottom: '#784c06',
      sideDimRight: '#78520e',
      sideDimBottom: '#4f3305',
      rim: '#ffd454',
      innerRim: 'rgba(255, 212, 84, 0.85)',
      glint: 'rgba(255, 236, 153, 0.85)',
      spark: ['#ffe46b', '#ffb703', '#fff7d1', '#ff6b4a'],
      dragonSweep: true,
    },
  };

  /* ---------- Daftar 20 Simbol Nusantara + 1 Naga Liar (id 20) ---------- */
  const SYMBOLS = [
    // Seri Bambu (0-3): Hijau Zamrud
    { id: 0,  name: 'Bambu 1',      group: 'bambu',  badge: '1', color: '#0f7a46', accent: '#1fb36b' },
    { id: 1,  name: 'Bambu 2',      group: 'bambu',  badge: '2', color: '#0f7a46', accent: '#1fb36b' },
    { id: 2,  name: 'Bambu 3',      group: 'bambu',  badge: '3', color: '#0f7a46', accent: '#1fb36b' },
    { id: 3,  name: 'Bambu 4',      group: 'bambu',  badge: '4', color: '#0f7a46', accent: '#1fb36b' },
    // Seri Koin Kepeng (4-7): Emas & Perunggu
    { id: 4,  name: 'Koin 1',       group: 'koin',   badge: '1', color: '#b56304', accent: '#f5a623' },
    { id: 5,  name: 'Koin 2',       group: 'koin',   badge: '2', color: '#b56304', accent: '#f5a623' },
    { id: 6,  name: 'Koin 3',       group: 'koin',   badge: '3', color: '#b56304', accent: '#f5a623' },
    { id: 7,  name: 'Koin 4',       group: 'koin',   badge: '4', color: '#b56304', accent: '#f5a623' },
    // Seri Samudra (8-11): Biru Laut & Karang
    { id: 8,  name: 'Ombak',        group: 'laut',   badge: 'O', color: '#0d5cb6', accent: '#2fa4e7' },
    { id: 9,  name: 'Kerang',       group: 'laut',   badge: 'R', color: '#0b7285', accent: '#22b8cf' },
    { id: 10, name: 'Bintang Laut', group: 'laut',   badge: 'S', color: '#d9480f', accent: '#ff7b3b' },
    { id: 11, name: 'Jangkar',      group: 'laut',   badge: 'J', color: '#1b3b7a', accent: '#3b6fd4' },
    // Seri Pusaka Nusantara (12-15): Merah Marun & Ungu
    { id: 12, name: 'Keris',        group: 'pusaka', badge: 'K', color: '#8f1328', accent: '#d93848' },
    { id: 13, name: 'Gunungan',     group: 'pusaka', badge: 'W', color: '#5f1d8c', accent: '#9b4ddb' },
    { id: 14, name: 'Gong',         group: 'pusaka', badge: 'G', color: '#9c2c0e', accent: '#e87a1e' },
    { id: 15, name: 'Candi',        group: 'pusaka', badge: 'C', color: '#4c2670', accent: '#7c48ad' },
    // Seri Bunga & Naga (16-19): Mawar, Ungu, Oranye, Naga Emas
    { id: 16, name: 'Melati',       group: 'bunga',  badge: 'M', color: '#c2185b', accent: '#f06292' },
    { id: 17, name: 'Anggrek',      group: 'bunga',  badge: 'A', color: '#7b1fa2', accent: '#ba68c8' },
    { id: 18, name: 'Kamboja',      group: 'bunga',  badge: 'B', color: '#d95d16', accent: '#ffb74d' },
    { id: 19, name: 'Naga Emas',    group: 'naga',   badge: 'N', color: '#b81d13', accent: '#f5b700' },
    // Khusus (20): Naga Liar (Pelangi)
    { id: 20, name: 'Naga Liar',    group: 'wild',   badge: '*', color: '#7c2ae8', accent: '#00c4cc' },
  ];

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

  /* ---------- Gambar Masing-Masing Simbol (Skala Normalisasi r = min(w,h)*0.42) ---------- */
  function drawBambooStalk(ctx, x, y, w, h, main, hi) {
    ctx.fillStyle = main;
    roundRectPath(ctx, x - w * 0.5, y - h * 0.5, w, h, w * 0.45);
    ctx.fill();
    ctx.fillStyle = hi;
    ctx.fillRect(x - w * 0.18, y - h * 0.44, w * 0.28, h * 0.88);
    // Ruas bambu
    ctx.strokeStyle = '#073b21';
    ctx.lineWidth = Math.max(1.4, w * 0.24);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.68, y);
    ctx.lineTo(x + w * 0.68, y);
    ctx.stroke();
  }

  function drawKepengCoin(ctx, x, y, r, main, hi) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = hi;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, r * 0.22);
    ctx.strokeStyle = main;
    ctx.stroke();
    // Cincin dalam
    ctx.beginPath();
    ctx.arc(x, y, r * 0.68, 0, TAU);
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.stroke();
    // Lubang persegi tengah khas kepeng
    const sq = r * 0.52;
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(x - sq * 0.5, y - sq * 0.5, sq, sq);
    ctx.strokeStyle = main;
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.strokeRect(x - sq * 0.5, y - sq * 0.5, sq, sq);
  }

  function drawSymbolGlyph(ctx, kind, cx, cy, r) {
    const sym = SYMBOLS[kind] || SYMBOLS[0];
    ctx.save();
    ctx.translate(cx, cy);

    if (kind === 0) {
      // Bambu 1: 1 batang besar + 2 daun tajam
      drawBambooStalk(ctx, 0, 0, r * 0.54, r * 1.55, sym.color, sym.accent);
      ctx.fillStyle = '#1fb36b';
      ctx.beginPath();
      ctx.moveTo(r * 0.22, -r * 0.12);
      ctx.quadraticCurveTo(r * 0.95, -r * 0.58, r * 0.85, -r * 0.05);
      ctx.quadraticCurveTo(r * 0.58, r * 0.1, r * 0.22, -r * 0.12);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, r * 0.12);
      ctx.quadraticCurveTo(-r * 0.95, -r * 0.32, -r * 0.84, r * 0.2);
      ctx.quadraticCurveTo(-r * 0.54, r * 0.34, -r * 0.22, r * 0.12);
      ctx.fill();
    } else if (kind === 1) {
      // Bambu 2: 2 batang sejajar
      drawBambooStalk(ctx, -r * 0.42, 0, r * 0.42, r * 1.48, sym.color, sym.accent);
      drawBambooStalk(ctx, r * 0.42, 0, r * 0.42, r * 1.48, sym.color, sym.accent);
    } else if (kind === 2) {
      // Bambu 3: 1 atas, 2 bawah
      drawBambooStalk(ctx, 0, -r * 0.45, r * 0.36, r * 0.78, sym.color, sym.accent);
      drawBambooStalk(ctx, -r * 0.46, r * 0.42, r * 0.36, r * 0.82, sym.color, sym.accent);
      drawBambooStalk(ctx, r * 0.46, r * 0.42, r * 0.36, r * 0.82, sym.color, sym.accent);
    } else if (kind === 3) {
      // Bambu 4: 2x2
      drawBambooStalk(ctx, -r * 0.44, -r * 0.45, r * 0.34, r * 0.74, sym.color, sym.accent);
      drawBambooStalk(ctx, r * 0.44, -r * 0.45, r * 0.34, r * 0.74, sym.color, sym.accent);
      drawBambooStalk(ctx, -r * 0.44, r * 0.45, r * 0.34, r * 0.74, sym.color, sym.accent);
      drawBambooStalk(ctx, r * 0.44, r * 0.45, r * 0.34, r * 0.74, sym.color, sym.accent);
    } else if (kind === 4) {
      // Koin 1
      drawKepengCoin(ctx, 0, 0, r * 0.86, sym.color, sym.accent);
    } else if (kind === 5) {
      // Koin 2
      drawKepengCoin(ctx, 0, -r * 0.48, r * 0.46, sym.color, sym.accent);
      drawKepengCoin(ctx, 0, r * 0.48, r * 0.46, sym.color, sym.accent);
    } else if (kind === 6) {
      // Koin 3
      drawKepengCoin(ctx, 0, -r * 0.48, r * 0.42, sym.color, sym.accent);
      drawKepengCoin(ctx, -r * 0.48, r * 0.42, r * 0.42, sym.color, sym.accent);
      drawKepengCoin(ctx, r * 0.48, r * 0.42, r * 0.42, sym.color, sym.accent);
    } else if (kind === 7) {
      // Koin 4
      drawKepengCoin(ctx, -r * 0.46, -r * 0.46, r * 0.4, sym.color, sym.accent);
      drawKepengCoin(ctx, r * 0.46, -r * 0.46, r * 0.4, sym.color, sym.accent);
      drawKepengCoin(ctx, -r * 0.46, r * 0.46, r * 0.4, sym.color, sym.accent);
      drawKepengCoin(ctx, r * 0.46, r * 0.46, r * 0.4, sym.color, sym.accent);
    } else if (kind === 8) {
      // Ombak besar Nusantara
      ctx.fillStyle = sym.color;
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, r * 0.46);
      ctx.quadraticCurveTo(-r * 0.85, -r * 0.72, r * 0.08, -r * 0.72);
      ctx.quadraticCurveTo(r * 0.75, -r * 0.72, r * 0.68, -r * 0.14);
      ctx.quadraticCurveTo(r * 0.25, -r * 0.42, -r * 0.04, -r * 0.12);
      ctx.quadraticCurveTo(r * 0.4, r * 0.12, r * 0.92, r * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.8, r * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, r * 0.18);
      ctx.quadraticCurveTo(-r * 0.35, -r * 0.42, r * 0.25, -r * 0.44);
      ctx.stroke();
      ctx.fillStyle = sym.accent;
      ctx.fillRect(-r * 0.88, r * 0.46, r * 1.76, r * 0.24);
    } else if (kind === 9) {
      // Kerang kipas
      ctx.fillStyle = sym.accent;
      ctx.strokeStyle = sym.color;
      ctx.lineWidth = Math.max(1.6, r * 0.12);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.74);
      ctx.quadraticCurveTo(-r * 0.95, r * 0.2, -r * 0.84, -r * 0.34);
      ctx.quadraticCurveTo(0, -r * 0.95, r * 0.84, -r * 0.34);
      ctx.quadraticCurveTo(r * 0.95, r * 0.2, 0, r * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Garis radial kerang
      ctx.beginPath();
      for (let i = -2; i <= 2; i++) {
        ctx.moveTo(0, r * 0.58);
        ctx.lineTo(i * r * 0.34, -r * 0.44 + Math.abs(i) * r * 0.08);
      }
      ctx.stroke();
      ctx.fillStyle = sym.color;
      roundRectPath(ctx, -r * 0.32, r * 0.56, r * 0.64, r * 0.24, r * 0.1);
      ctx.fill();
    } else if (kind === 10) {
      // Bintang Laut karang
      starPath(ctx, 0, 0, r * 0.9, r * 0.38, 5, -Math.PI * 0.5);
      ctx.fillStyle = sym.accent;
      ctx.fill();
      ctx.strokeStyle = sym.color;
      ctx.lineWidth = Math.max(1.8, r * 0.13);
      ctx.stroke();
      ctx.fillStyle = '#fff0d6';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, TAU);
      ctx.fill();
    } else if (kind === 11) {
      // Jangkar pelaut tebal
      ctx.strokeStyle = sym.color;
      ctx.lineWidth = Math.max(2.6, r * 0.2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.48);
      ctx.lineTo(0, r * 0.7);
      ctx.moveTo(-r * 0.48, -r * 0.2);
      ctx.lineTo(r * 0.48, -r * 0.2);
      ctx.stroke();
      // Cincin atas
      ctx.beginPath();
      ctx.arc(0, -r * 0.64, r * 0.18, 0, TAU);
      ctx.stroke();
      // Lengkung jangkar bawah
      ctx.beginPath();
      ctx.arc(0, r * 0.16, r * 0.62, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
      // Mata panah jangkar kiri & kanan
      ctx.fillStyle = sym.accent;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, r * 0.26);
      ctx.lineTo(-r * 0.42, r * 0.36);
      ctx.lineTo(-r * 0.58, r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.72, r * 0.26);
      ctx.lineTo(r * 0.42, r * 0.36);
      ctx.lineTo(r * 0.58, r * 0.62);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 12) {
      // Keris Nusantara berkelok
      ctx.fillStyle = sym.color;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.lineTo(r * 0.26, -r * 0.52);
      ctx.lineTo(-r * 0.18, -r * 0.22);
      ctx.lineTo(r * 0.24, r * 0.08);
      ctx.lineTo(-r * 0.12, r * 0.36);
      ctx.lineTo(-r * 0.4, r * 0.36);
      ctx.lineTo(-r * 0.26, r * 0.08);
      ctx.lineTo(-r * 0.02, -r * 0.22);
      ctx.lineTo(-r * 0.16, -r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = Math.max(1.3, r * 0.09);
      ctx.stroke();
      // Ganja & hulu emas
      ctx.fillStyle = '#e09b1a';
      roundRectPath(ctx, -r * 0.5, r * 0.32, r * 0.92, r * 0.2, r * 0.08);
      ctx.fill();
      ctx.fillStyle = '#5c2d0c';
      roundRectPath(ctx, -r * 0.22, r * 0.5, r * 0.42, r * 0.36, r * 0.14);
      ctx.fill();
    } else if (kind === 13) {
      // Gunungan Wayang
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.88);
      ctx.quadraticCurveTo(r * 0.86, -r * 0.1, r * 0.68, r * 0.58);
      ctx.lineTo(-r * 0.68, r * 0.58);
      ctx.quadraticCurveTo(-r * 0.86, -r * 0.1, 0, -r * 0.88);
      ctx.closePath();
      ctx.fillStyle = sym.color;
      ctx.fill();
      ctx.strokeStyle = '#ffd454';
      ctx.lineWidth = Math.max(1.8, r * 0.12);
      ctx.stroke();
      // Ukiran pohon hayat emas
      ctx.strokeStyle = '#ffe585';
      ctx.lineWidth = Math.max(1.5, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.58);
      ctx.lineTo(0, r * 0.78);
      ctx.moveTo(-r * 0.36, 0);
      ctx.quadraticCurveTo(0, -r * 0.25, r * 0.36, 0);
      ctx.moveTo(-r * 0.42, r * 0.32);
      ctx.quadraticCurveTo(0, r * 0.08, r * 0.42, r * 0.32);
      ctx.stroke();
    } else if (kind === 14) {
      // Gong Nusantara
      ctx.strokeStyle = '#4a2408';
      ctx.lineWidth = Math.max(2.2, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, -r * 0.7);
      ctx.lineTo(r * 0.78, -r * 0.7);
      ctx.moveTo(-r * 0.7, -r * 0.7);
      ctx.lineTo(-r * 0.7, r * 0.74);
      ctx.moveTo(r * 0.7, -r * 0.7);
      ctx.lineTo(r * 0.7, r * 0.74);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.58, 0, TAU);
      ctx.fillStyle = sym.accent;
      ctx.fill();
      ctx.strokeStyle = sym.color;
      ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.24, 0, TAU);
      ctx.fillStyle = '#ffe066';
      ctx.fill();
      ctx.stroke();
    } else if (kind === 15) {
      // Candi Berundak
      ctx.fillStyle = sym.color;
      ctx.fillRect(-r * 0.84, r * 0.38, r * 1.68, r * 0.38);
      ctx.fillRect(-r * 0.62, -r * 0.02, r * 1.24, r * 0.4);
      ctx.fillRect(-r * 0.38, -r * 0.42, r * 0.76, r * 0.4);
      // Stupa puncak
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.lineTo(r * 0.26, -r * 0.42);
      ctx.lineTo(-r * 0.26, -r * 0.42);
      ctx.closePath();
      ctx.fill();
      // Pintu gerbang emas
      ctx.fillStyle = '#ffd454';
      ctx.fillRect(-r * 0.18, r * 0.16, r * 0.36, r * 0.6);
      ctx.fillStyle = sym.accent;
      ctx.fillRect(-r * 0.76, r * 0.42, r * 1.52, r * 0.08);
      ctx.fillRect(-r * 0.54, r * 0.02, r * 1.08, r * 0.08);
    } else if (kind === 16) {
      // Melati 6 kelopak
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.46, r * 0.24, r * 0.4, 0, 0, TAU);
        ctx.fillStyle = i % 2 === 0 ? '#ffccd8' : '#ffffff';
        ctx.fill();
        ctx.strokeStyle = sym.color;
        ctx.lineWidth = Math.max(1.4, r * 0.1);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, TAU);
      ctx.fillStyle = '#ffbf00';
      ctx.fill();
      ctx.strokeStyle = sym.color;
      ctx.lineWidth = Math.max(1.2, r * 0.09);
      ctx.stroke();
    } else if (kind === 17) {
      // Anggrek ungu 5 kelopak khas
      const angles = [-Math.PI / 2, -0.35, 0.95, 2.19, 3.49];
      for (let i = 0; i < angles.length; i++) {
        ctx.save();
        ctx.rotate(angles[i]);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.45, i === 0 ? r * 0.28 : r * 0.24, r * 0.42, 0, 0, TAU);
        ctx.fillStyle = i % 2 === 0 ? sym.accent : sym.color;
        ctx.fill();
        ctx.strokeStyle = '#3b0764';
        ctx.lineWidth = Math.max(1.2, r * 0.08);
        ctx.stroke();
        ctx.restore();
      }
      // Bibir anggrek
      ctx.fillStyle = '#ffd454';
      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.24, 0, TAU);
      ctx.fill();
    } else if (kind === 18) {
      // Kamboja 5 kelopak hangat
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 5);
        ctx.beginPath();
        ctx.ellipse(r * 0.1, -r * 0.44, r * 0.26, r * 0.42, 0.22, 0, TAU);
        ctx.fillStyle = '#fff5db';
        ctx.fill();
        ctx.strokeStyle = sym.color;
        ctx.lineWidth = Math.max(1.5, r * 0.1);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, TAU);
      ctx.fillStyle = sym.accent;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, TAU);
      ctx.fillStyle = sym.color;
      ctx.fill();
    } else if (kind === 19) {
      // Naga Emas megah (kepala naga merah-emas bermahkota)
      ctx.fillStyle = sym.color;
      ctx.strokeStyle = '#6e0d08';
      ctx.lineWidth = Math.max(1.6, r * 0.11);
      // Leher & kepala melengkung S
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, r * 0.68);
      ctx.quadraticCurveTo(-r * 0.78, -r * 0.08, -r * 0.12, -r * 0.48);
      ctx.lineTo(r * 0.68, -r * 0.42);
      ctx.lineTo(r * 0.78, -r * 0.06);
      ctx.lineTo(r * 0.16, r * 0.04);
      ctx.quadraticCurveTo(r * 0.56, r * 0.56, 0, r * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tanduk emas
      ctx.strokeStyle = sym.accent;
      ctx.lineWidth = Math.max(2.2, r * 0.16);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, -r * 0.48);
      ctx.lineTo(-r * 0.46, -r * 0.86);
      ctx.moveTo(r * 0.14, -r * 0.48);
      ctx.lineTo(-r * 0.06, -r * 0.88);
      ctx.stroke();
      // Mata emas menyala & kumis
      ctx.fillStyle = '#ffe566';
      ctx.beginPath();
      ctx.arc(r * 0.26, -r * 0.24, r * 0.13, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1f0704';
      ctx.beginPath();
      ctx.arc(r * 0.29, -r * 0.24, r * 0.06, 0, TAU);
      ctx.fill();
    } else {
      // id 20: Naga Liar (Pelangi bintang mahkota - cocok dengan simbol lain!)
      const bg = ctx.createLinearGradient(-r, -r, r, r);
      bg.addColorStop(0, '#ff4fd8');
      bg.addColorStop(0.35, '#ffd447');
      bg.addColorStop(0.7, '#22d3ee');
      bg.addColorStop(1, '#7c3aed');
      starPath(ctx, 0, 0, r * 0.92, r * 0.44, 6, -Math.PI / 6);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = Math.max(1.8, r * 0.12);
      ctx.stroke();
      starPath(ctx, 0, 0, r * 0.48, r * 0.22, 6, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    ctx.restore();
  }

  /* ---------- Gambar Satu Ubin Mahjong 3D Semu ---------- */
  function drawTile(ctx, id, x, y, w, h, tile, time, opts) {
    const th = THEMES[id] || THEMES.dasar;
    const o = opts || {};
    const dx = o.depthX !== undefined ? o.depthX : Math.max(4, w * 0.11);
    const dy = o.depthY !== undefined ? o.depthY : Math.max(5, h * 0.1);
    const rad = Math.max(5, Math.min(w, h) * 0.14);
    const free = o.free !== false;
    const selected = Boolean(o.selected);
    const hinted = Boolean(o.hinted);
    const cursor = Boolean(o.cursor);
    const wildTarget = Boolean(o.wildTarget);
    const isGold = tile.special === 'gold';
    const isWild = tile.kind === 20 || tile.special === 'wild';
    const isLocked = (tile.lockCount || 0) > 0;
    const isMistHidden = tile.special === 'mist' && !free;

    ctx.save();

    // 1. Bayangan jatuh lembut di bawah ubin (tanpa shadowBlur!)
    ctx.fillStyle = o.z > 0 ? 'rgba(4, 8, 12, 0.36)' : 'rgba(4, 8, 12, 0.28)';
    roundRectPath(ctx, x + dx + 2, y + dy + 3, w, h, rad);
    ctx.fill();

    // 2. Ketebalan 3D semu (sisi bawah & sisi kanan)
    // Sisi bawah
    ctx.fillStyle = free ? th.sideBottom : th.sideDimBottom;
    if (isGold && free) ctx.fillStyle = '#9e6200';
    ctx.beginPath();
    ctx.moveTo(x + rad, y + h);
    ctx.lineTo(x + w - rad * 0.4, y + h);
    ctx.lineTo(x + w + dx - rad * 0.4, y + h + dy);
    ctx.lineTo(x + dx + rad, y + h + dy);
    ctx.quadraticCurveTo(x + dx, y + h + dy, x + dx, y + h + dy - rad * 0.5);
    ctx.lineTo(x, y + h - rad * 0.5);
    ctx.closePath();
    ctx.fill();

    // Sisi kanan
    ctx.fillStyle = free ? th.sideRight : th.sideDimRight;
    if (isGold && free) ctx.fillStyle = '#d99311';
    ctx.beginPath();
    ctx.moveTo(x + w, y + rad * 0.5);
    ctx.lineTo(x + w + dx, y + dy + rad * 0.5);
    ctx.lineTo(x + w + dx, y + h + dy - rad * 0.5);
    ctx.quadraticCurveTo(x + w + dx, y + h + dy, x + w + dx - rad * 0.5, y + h + dy);
    ctx.lineTo(x + w - rad * 0.5, y + h);
    ctx.quadraticCurveTo(x + w, y + h, x + w, y + h - rad * 0.5);
    ctx.closePath();
    ctx.fill();

    // Garis luar tepi 3D
    ctx.strokeStyle = 'rgba(10, 10, 14, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w, y + h);
    ctx.lineTo(x + w + dx, y + h + dy);
    ctx.stroke();

    // 3. Permukaan atas ubin
    roundRectPath(ctx, x, y, w, h, rad);
    const faceG = ctx.createLinearGradient(x, y, x, y + h);
    if (isGold) {
      faceG.addColorStop(0, free ? '#fff6c7' : '#d6ca98');
      faceG.addColorStop(0.55, free ? '#ffe073' : '#b8aa79');
      faceG.addColorStop(1, free ? '#f0b637' : '#9c8c5b');
    } else {
      faceG.addColorStop(0, free ? th.faceTop : th.faceDimTop);
      faceG.addColorStop(1, free ? th.faceBot : th.faceDimBot);
    }
    ctx.fillStyle = faceG;
    ctx.fill();

    // Ornamen khusus tiap skin pada wajah ubin
    if (id === 'mahkota' && !isGold) {
      // Medali tengah krem keemasan di dalam bingkai obsidian-emas agar simbol 100% kontras!
      const pad = Math.max(3.2, w * 0.08);
      roundRectPath(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, Math.max(3, rad - 2));
      const mg = ctx.createLinearGradient(x, y + pad, x, y + h - pad);
      mg.addColorStop(0, free ? th.medallionTop : th.medallionDimTop);
      mg.addColorStop(1, free ? th.medallionBot : th.medallionDimBot);
      ctx.fillStyle = mg;
      ctx.fill();
      ctx.strokeStyle = free ? '#ffd454' : 'rgba(255, 212, 84, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (id === 'safir') {
      // Bingkai keramik porselen biru
      const pad = 3.2;
      roundRectPath(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, Math.max(3, rad - 2));
      ctx.strokeStyle = free ? 'rgba(37, 99, 235, 0.45)' : 'rgba(37, 99, 235, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (id === 'perak') {
      // Kilau tembus cahaya giok diagonal
      ctx.save();
      roundRectPath(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(3, rad - 1));
      ctx.clip();
      ctx.fillStyle = free ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.moveTo(x - 4, y + h * 0.32);
      ctx.lineTo(x + w * 0.56, y - 4);
      ctx.lineTo(x + w * 0.84, y - 4);
      ctx.lineTo(x - 4, y + h * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Garis kilau sisi atas
    ctx.strokeStyle = free ? th.glint : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + rad, y + 1.4);
    ctx.lineTo(x + w - rad, y + 1.4);
    ctx.stroke();

    // Tepi wajah ubin
    roundRectPath(ctx, x, y, w, h, rad);
    ctx.strokeStyle = isGold ? '#9e6200' : th.rim;
    ctx.lineWidth = id === 'mahkota' ? 1.8 : 1.35;
    ctx.stroke();

    // 4. Isi Wajah Ubin: Kabut tertutup ATAU Simbol Nusantara
    if (isMistHidden) {
      // Ubin Kabut belum bebas
      roundRectPath(ctx, x + 4, y + 4, w - 8, h - 8, Math.max(3, rad - 2));
      ctx.fillStyle = 'rgba(42, 74, 110, 0.42)';
      ctx.fill();
      // Awan kabut & tanda tanya
      ctx.fillStyle = 'rgba(230, 245, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(x + w * 0.38, y + h * 0.45, w * 0.16, 0, TAU);
      ctx.arc(x + w * 0.58, y + h * 0.42, w * 0.19, 0, TAU);
      ctx.arc(x + w * 0.5, y + h * 0.52, w * 0.16, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1e3a5f';
      ctx.font = '700 ' + Math.max(13, Math.round(w * 0.34)) + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', x + w * 0.5, y + h * 0.53);
    } else {
      const sym = SYMBOLS[tile.kind] || SYMBOLS[0];
      const glyphR = Math.min(w, h) * 0.36;
      ctx.save();
      if (!free) ctx.globalAlpha = 0.72;
      drawSymbolGlyph(ctx, tile.kind, x + w * 0.5, y + h * 0.54, glyphR);

      // Indeks sudut kiri atas (sangat membantu membedakan 1..4 atau keluarga simbol dalam 1 detik di HP!)
      const badgeFont = Math.max(10, Math.round(w * 0.22));
      ctx.fillStyle = sym.color;
      ctx.font = '700 ' + badgeFont + 'px Lexend, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const padL = id === 'mahkota' ? Math.max(5.5, w * 0.13) : Math.max(4.5, w * 0.1);
      const padT = id === 'mahkota' ? Math.max(4.5, h * 0.09) : Math.max(3.5, h * 0.07);
      ctx.fillText(sym.badge, x + padL, y + padT);
      ctx.restore();
    }

    // Lencana Ubin Emas (2x) di sudut kanan atas
    if (isGold) {
      const bw = Math.max(17, w * 0.34);
      const bh = Math.max(12, h * 0.21);
      roundRectPath(ctx, x + w - bw - 3, y + 3, bw, bh, 4);
      ctx.fillStyle = '#a85a00';
      ctx.fill();
      ctx.fillStyle = '#fff5bd';
      ctx.font = '700 ' + Math.max(9, Math.round(bh * 0.74)) + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2x', x + w - bw * 0.5 - 3, y + 3 + bh * 0.54);
    }

    // Lencana Naga Liar di sudut kanan atas
    if (isWild && !isMistHidden) {
      const br = Math.max(6, w * 0.13);
      ctx.fillStyle = '#6d28d9';
      ctx.beginPath();
      ctx.arc(x + w - br - 3, y + br + 3, br, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffe566';
      starPath(ctx, x + w - br - 3, y + br + 3, br * 0.72, br * 0.34, 5, -Math.PI / 2);
      ctx.fill();
    }

    // 5. Status Gembok (Rantai + ikon gembok angka)
    if (isLocked) {
      ctx.strokeStyle = 'rgba(72, 49, 26, 0.78)';
      ctx.lineWidth = Math.max(2.2, w * 0.055);
      ctx.beginPath();
      ctx.moveTo(x + 4, y + h - 5);
      ctx.lineTo(x + w - 4, y + 5);
      ctx.stroke();
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = Math.max(1.2, w * 0.028);
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x + 4, y + h - 5);
      ctx.lineTo(x + w - 4, y + 5);
      ctx.stroke();
      ctx.setLineDash([]);

      // Lencana gembok di kanan bawah
      const lw = Math.max(18, w * 0.34);
      const lh = Math.max(16, h * 0.26);
      const lx = x + w - lw - 3;
      const ly = y + h - lh - 3;
      roundRectPath(ctx, lx, ly, lw, lh, 4);
      ctx.fillStyle = '#3b2410';
      ctx.fill();
      ctx.strokeStyle = '#ffd454';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffe585';
      ctx.font = '700 ' + Math.max(10, Math.round(lh * 0.7)) + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(tile.lockCount), lx + lw * 0.5, ly + lh * 0.54);
    }

    // 6. Redup lembut bila tidak bebas (sangat jelas membedakan Bebas vs Terkunci!)
    if (!free && !isLocked) {
      roundRectPath(ctx, x, y, w, h, rad);
      ctx.fillStyle = 'rgba(8, 14, 22, 0.24)';
      ctx.fill();
    }

    // 7. Sorotan Terpilih / Petunjuk / Target Naga Liar / Kursor Keyboard
    if (selected) {
      const pulse = window.Supis && window.Supis.reducedMotion ? 1 : 0.75 + 0.25 * Math.sin(time * 8);
      roundRectPath(ctx, x - 2.5, y - 2.5, w + 5, h + 5, rad + 2);
      ctx.strokeStyle = 'rgba(255, 224, 71, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 3.6;
      ctx.stroke();
      roundRectPath(ctx, x, y, w, h, rad);
      ctx.fillStyle = 'rgba(255, 232, 110, 0.16)';
      ctx.fill();
    } else if (hinted) {
      const pulse = window.Supis && window.Supis.reducedMotion ? 0.9 : 0.55 + 0.45 * Math.sin(time * 9);
      roundRectPath(ctx, x - 3, y - 3, w + 6, h + 6, rad + 2);
      ctx.strokeStyle = 'rgba(72, 245, 185, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 3.6;
      ctx.stroke();
    } else if (wildTarget) {
      roundRectPath(ctx, x - 1.5, y - 1.5, w + 3, h + 3, rad + 1);
      ctx.strokeStyle = 'rgba(196, 130, 255, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    if (cursor) {
      roundRectPath(ctx, x - 4, y - 4, w + 8, h + 8, rad + 3);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  /* ---------- Efek Naga Emas Melintas (Khusus Skin Mahkota) ---------- */
  function drawDragonSweep(ctx, sweep, time) {
    const p = 1 - sweep.life / sweep.maxLife;
    const alpha = p < 0.2 ? p / 0.2 : (1 - p) / 0.8;
    const x1 = sweep.x1;
    const y1 = sweep.y1;
    const x2 = sweep.x2;
    const y2 = sweep.y2;
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5 - 38;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    // Pita tubuh naga emas melengkung
    ctx.strokeStyle = '#ffd447';
    ctx.lineWidth = 7 * (1 - p * 0.45);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#fff8cf';
    ctx.lineWidth = 2.6 * (1 - p * 0.4);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();

    // Kepala naga melesat di sepanjang kurva Bezier
    const t = Math.min(1, p * 1.15);
    const inv = 1 - t;
    const hx = inv * inv * x1 + 2 * inv * t * mx + t * t * x2;
    const hy = inv * inv * y1 + 2 * inv * t * my + t * t * y2;
    ctx.fillStyle = '#ffe566';
    starPath(ctx, hx, hy, 11, 4.5, 5, time * 8);
    ctx.fill();
    ctx.restore();
  }

  /* ---------- Partikel Efek Pasangan ---------- */
  function spawnFx(particles, id, x, y, kind, rng) {
    const rand = rng || (() => 0.5);
    const th = THEMES[id] || THEMES.dasar;
    const count = kind === 'gold' ? 16 : kind === 'wild' ? 16 : kind === 'unlock' ? 12 : 10;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (rand() - 0.5) * 0.5;
      const spd = (kind === 'gold' || kind === 'wild' ? 130 : 95) * (0.45 + rand() * 0.85);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 24,
        r: (kind === 'gold' ? 4 : 3.1) + rand() * 2,
        life: 0.34 + rand() * 0.24,
        maxLife: 0.58,
        color: th.spark[i % th.spark.length],
        shape: id === 'perak' ? 'diamond' : id === 'mahkota' ? 'star' : 'circle',
      });
    }
  }

  /* ---------- Preview Toko (w x h, tanpa state luar, aman saat reducedMotion) ---------- */
  function preview(ctx, w, h, id, time) {
    const t = window.Supis && window.Supis.reducedMotion ? 0 : time;
    const th = THEMES[id] || THEMES.dasar;
    ctx.save();

    // Latar meja sesuai skin
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Bingkai luar
    ctx.strokeStyle = th.frameRim;
    ctx.lineWidth = 3;
    roundRectPath(ctx, 5, 5, w - 10, h - 10, 8);
    ctx.stroke();

    const tw = Math.min(w * 0.23, h * 0.34);
    const tht = tw * 1.24;
    const cx = w * 0.5;
    const cy = h * 0.54;
    const dx = Math.max(4, tw * 0.13);
    const dy = Math.max(4, tht * 0.11);

    // Lapisan bawah (z = 0): 3 ubin berjejer
    const botY = cy - tht * 0.34;
    drawTile(ctx, id, cx - tw * 1.48, botY, tw, tht, { kind: 0 }, t, { free: true, z: 0, depthX: dx, depthY: dy });
    drawTile(ctx, id, cx - tw * 0.48, botY, tw, tht, { kind: 13 }, t, { free: false, z: 0, depthX: dx, depthY: dy });
    drawTile(ctx, id, cx + tw * 0.52, botY, tw, tht, { kind: 4 }, t, { free: true, z: 0, depthX: dx, depthY: dy });

    // Lapisan atas (z = 1): 2 ubin Naga Emas terpilih/cocok dengan gerak lembut
    const lift = Math.sin(t * 3.2) * 3.5;
    const topY = botY - tht * 0.28 - dy - lift;
    const leftX = cx - tw * 1.02 - dx * 0.7;
    const rightX = cx + tw * 0.06 - dx * 0.7;
    drawTile(ctx, id, leftX, topY, tw, tht, { kind: 19 }, t, { free: true, selected: true, z: 1, depthX: dx, depthY: dy });
    drawTile(ctx, id, rightX, topY, tw, tht, { kind: 19, special: id === 'mahkota' ? 'gold' : null }, t, { free: true, hinted: true, z: 1, depthX: dx, depthY: dy });

    // Efek khas skin Mahkota: naga emas melintas di antara pasangan
    if (id === 'mahkota') {
      const p = (t * 0.85) % 1;
      drawDragonSweep(ctx, {
        x1: leftX + tw * 0.5,
        y1: topY + tht * 0.5,
        x2: rightX + tw * 0.5,
        y2: topY + tht * 0.5,
        life: 1 - p,
        maxLife: 1,
      }, t);
    } else if (id === 'perak' || id === 'safir') {
      for (let i = 0; i < 4; i++) {
        const a = t * 1.2 + (i * TAU) / 4;
        const sx = cx + Math.cos(a) * w * 0.34;
        const sy = h * 0.24 + Math.sin(a) * h * 0.1;
        ctx.fillStyle = id === 'perak' ? 'rgba(167, 243, 208, 0.85)' : 'rgba(147, 197, 253, 0.85)';
        starPath(ctx, sx, sy, 4.5, 1.8, 4, a);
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
      symbols: SYMBOLS,
      drawTile: (ctx, x, y, w, h, tile, time, opts) => drawTile(ctx, id, x, y, w, h, tile, time, opts),
      drawSymbol: drawSymbolGlyph,
      drawDragonSweep,
      spawnFx: (particles, x, y, kind, rng) => spawnFx(particles, id, x, y, kind, rng),
    };
  }

  skins.define('mahjong-naga', data, preview);
})();
