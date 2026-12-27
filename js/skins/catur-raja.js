/* Catur Raja • Empat set bidak yang digambar dengan kode: klasik, es, candi, dan naga.
   Tiap bidak digambar di kotak 100 x 100 dengan kaki di (0, 0) dan kepala ke arah y negatif. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;
  const PION = 1, KUDA = 2, GAJAH = 3, BENTENG = 4, MENTERI = 5, RAJA = 6;

  /* Warna tiap set: [terang, gelap] untuk dua pihak, lalu papan. */
  const SET = {
    dasar: {
      sisi: [
        { sorot: '#fffdf3', muda: '#f7e8c8', utama: '#e3c48f', tua: '#a87b43', garis: '#4a2d11', emas: '#c98f3a' },
        { sorot: '#c08a5c', muda: '#7d4a2a', utama: '#4c2815', tua: '#241008', garis: '#120703', emas: '#e0a94f' },
      ],
      petak: ['#f0d9ae', '#a8703f'], bingkai: ['#6b3d1b', '#3a1d0a', '#d9a55a'], tulisan: '#f3d9a6',
      pecah: ['#f7e8c8', '#c98f3a', '#7d4a2a'], cahaya: '#ffd98a',
    },
    perak: {
      sisi: [
        { sorot: '#ffffff', muda: '#eafcff', utama: '#a9e2f5', tua: '#4f9fc7', garis: '#1b5478', emas: '#ffffff' },
        { sorot: '#9fe9ff', muda: '#3f86bd', utama: '#1b4a86', tua: '#0a1f49', garis: '#040f28', emas: '#7fe6ff' },
      ],
      petak: ['#dff3fa', '#6fa9c9'], bingkai: ['#2a5f86', '#0f2f50', '#bff2ff'], tulisan: '#d6f6ff',
      pecah: ['#ffffff', '#b9f1ff', '#6fd0f5'], cahaya: '#c9f7ff',
    },
    safir: {
      sisi: [
        { sorot: '#fff6cf', muda: '#f6dc92', utama: '#d9a83f', tua: '#8a5c14', garis: '#3d2404', emas: '#fff1b8' },
        { sorot: '#c99a86', muda: '#8b4a3a', utama: '#5c271f', tua: '#2c0f0d', garis: '#160504', emas: '#e7b64a' },
      ],
      petak: ['#dcc7a0', '#8c6a4c'], bingkai: ['#5a3a26', '#2c1810', '#e7b64a'], tulisan: '#f5d88c',
      pecah: ['#f6dc92', '#e7b64a', '#8b4a3a'], cahaya: '#ffd76a',
    },
    mahkota: {
      sisi: [
        { sorot: '#ffffff', muda: '#d9ffe9', utama: '#7fd9b0', tua: '#267a60', garis: '#073628', emas: '#ffd257' },
        { sorot: '#ff9c7a', muda: '#b3242c', utama: '#64101c', tua: '#22040b', garis: '#0a0104', emas: '#ffb83d' },
      ],
      petak: ['#6c6780', '#2a2636'], bingkai: ['#1c1822', '#08060c', '#ffb83d'], tulisan: '#ffcf70',
      pecah: ['#ffd257', '#ff6a2b', '#ffefad'], cahaya: '#ff9a3d',
    },
  };

  /* ---------- Bentuk dasar ---------- */

  /** Badan yang diputar seperti di mesin bubut: titik [y, setengah lebar] dari bawah ke atas. */
  function badan(ctx, titik, patah) {
    ctx.beginPath();
    ctx.moveTo(-titik[0][1], titik[0][0]);
    const sisi = (daftar, s) => {
      for (let i = 1; i < daftar.length; i++) {
        const [y, w] = daftar[i], [y0, w0] = daftar[i - 1];
        if (patah) ctx.lineTo(s * w, y);
        else {
          const ym = (y + y0) / 2, wm = (w + w0) / 2;
          ctx.quadraticCurveTo(s * w0, y0, s * wm, ym);
          if (i === daftar.length - 1) ctx.lineTo(s * w, y);
        }
      }
    };
    sisi(titik, -1);
    const turun = titik.slice().reverse();
    ctx.lineTo(turun[0][1], turun[0][0]);
    sisi(turun, 1);
    ctx.closePath();
  }

  function isiBadan(ctx, w, p, lebar) {
    const g = ctx.createLinearGradient(-w, 0, w, 0);
    g.addColorStop(0, p.tua);
    g.addColorStop(0.2, p.muda);
    g.addColorStop(0.34, p.sorot);
    g.addColorStop(0.52, p.utama);
    g.addColorStop(0.86, p.tua);
    g.addColorStop(1, p.utama);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = lebar || 2.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = p.garis;
    ctx.stroke();
  }

  function cincin(ctx, y, w, t, p, warna) {
    ctx.beginPath();
    ctx.ellipse(0, y, w, t, 0, 0, TAU);
    const g = ctx.createLinearGradient(-w, 0, w, 0);
    const c = warna || p.muda;
    g.addColorStop(0, p.tua);
    g.addColorStop(0.3, warna ? '#fffbe0' : p.sorot);
    g.addColorStop(0.55, c);
    g.addColorStop(1, p.tua);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = p.garis;
    ctx.stroke();
  }

  function bola(ctx, x, y, r, p, warna) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
    g.addColorStop(0, warna ? '#fffbe0' : p.sorot);
    g.addColorStop(0.4, warna || p.muda);
    g.addColorStop(0.75, warna || p.utama);
    g.addColorStop(1, p.tua);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.min(2.4, r * 0.3);
    ctx.strokeStyle = p.garis;
    ctx.stroke();
  }

  function poligon(ctx, titik) {
    ctx.beginPath();
    titik.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  }

  function kilap(ctx, x, y, w, h) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0.06, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }

  /* ---------- Kepala kuda, dipakai semua set dengan hiasan berbeda ---------- */

  function kepalaKuda(ctx, p, patah) {
    ctx.beginPath();
    if (patah) {
      [[-20, -16], [-15, -34], [-6, -44], [-20, -42], [-29, -46], [-33, -55], [-22, -68], [-10, -84], [-6, -95], [3, -86], [18, -76], [27, -56], [28, -34], [24, -16]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    } else {
      ctx.moveTo(-20, -16);
      ctx.bezierCurveTo(-20, -30, -8, -36, -5, -46);
      ctx.bezierCurveTo(-12, -40, -17, -42, -21, -39);
      ctx.bezierCurveTo(-27, -37, -34, -44, -33, -52);
      ctx.bezierCurveTo(-31, -58, -24, -62, -20, -70);
      ctx.bezierCurveTo(-17, -78, -12, -82, -9, -84);
      ctx.lineTo(-7, -96);
      ctx.lineTo(1, -87);
      ctx.bezierCurveTo(20, -84, 29, -62, 28, -42);
      ctx.bezierCurveTo(28, -30, 25, -24, 24, -16);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(-32, -60, 30, -40);
    g.addColorStop(0, p.muda);
    g.addColorStop(0.3, p.sorot);
    g.addColorStop(0.6, p.utama);
    g.addColorStop(1, p.tua);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = p.garis;
    ctx.stroke();
    // Surai
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const y = -78 + i * 14, x = 9 + i * 4.2;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 5, y + 8, x - 2, y + 13);
    }
    ctx.globalAlpha = 0.7;
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Mata dan hidung
    ctx.fillStyle = p.garis;
    ctx.beginPath();
    ctx.ellipse(-12, -66, 3.4, 2.8, -0.5, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-28, -51, 1.8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-13, -67, 1.1, 0, TAU);
    ctx.fill();
  }

  /* ---------- Set klasik ---------- */

  const KAKI = [[0, 25], [-6, 27], [-10, 24], [-13, 19]];
  function klasik(ctx, j, p) {
    if (j === PION) {
      badan(ctx, [...KAKI, [-20, 12], [-34, 8], [-42, 9]]);
      isiBadan(ctx, 26, p);
      cincin(ctx, -43, 14, 4, p);
      bola(ctx, 0, -57, 13, p);
      cincin(ctx, -10, 23, 3.6, p);
      return;
    }
    if (j === KUDA) {
      badan(ctx, [[0, 28], [-7, 30], [-12, 26], [-17, 23]]);
      isiBadan(ctx, 29, p);
      kepalaKuda(ctx, p);
      cincin(ctx, -13, 26, 4, p);
      return;
    }
    if (j === BENTENG) {
      badan(ctx, [[0, 28], [-7, 30], [-12, 26], [-18, 19], [-30, 15.5], [-52, 15], [-58, 20], [-62, 22]]);
      isiBadan(ctx, 29, p);
      cincin(ctx, -12, 26, 4, p);
      cincin(ctx, -57, 19, 4, p);
      poligon(ctx, [[-22, -60], [-23, -80], [-13, -80], [-13, -73], [-5, -73], [-5, -80], [5, -80], [5, -73], [13, -73], [13, -80], [23, -80], [22, -60]]);
      isiBadan(ctx, 23, p);
      return;
    }
    if (j === GAJAH) {
      badan(ctx, [[0, 27], [-7, 29], [-12, 25], [-18, 15], [-34, 9], [-48, 9]]);
      isiBadan(ctx, 28, p);
      cincin(ctx, -12, 25, 4, p);
      cincin(ctx, -48, 16, 4.5, p);
      ctx.beginPath();
      ctx.moveTo(0, -86);
      ctx.bezierCurveTo(19, -72, 17, -54, 8, -51);
      ctx.lineTo(-8, -51);
      ctx.bezierCurveTo(-17, -54, -19, -72, 0, -86);
      ctx.closePath();
      isiBadan(ctx, 16, p);
      ctx.beginPath();
      ctx.moveTo(4, -80);
      ctx.lineTo(-4, -64);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = p.garis;
      ctx.stroke();
      bola(ctx, 0, -89, 4.5, p);
      return;
    }
    if (j === MENTERI) {
      badan(ctx, [[0, 30], [-7, 32], [-13, 27], [-19, 17], [-38, 10], [-54, 10]]);
      isiBadan(ctx, 31, p);
      cincin(ctx, -13, 27, 4.4, p);
      cincin(ctx, -54, 17, 4.5, p);
      poligon(ctx, [[-12, -57], [-25, -86], [-13, -75], [-9, -91], [0, -77], [9, -91], [13, -75], [25, -86], [12, -57]]);
      isiBadan(ctx, 24, p);
      for (const [x, y] of [[-25, -87], [-9, -92], [9, -92], [25, -87]]) bola(ctx, x, y, 3.6, p, p.emas);
      cincin(ctx, -60, 14, 3.4, p, p.emas);
      return;
    }
    badan(ctx, [[0, 30], [-7, 32], [-13, 27], [-19, 18], [-40, 11], [-56, 11]]);
    isiBadan(ctx, 31, p);
    cincin(ctx, -13, 27, 4.4, p);
    cincin(ctx, -56, 18, 4.5, p);
    badan(ctx, [[-58, 12], [-68, 17], [-78, 20], [-82, 14], [-85, 6]]);
    isiBadan(ctx, 20, p);
    cincin(ctx, -62, 13.5, 3.2, p, p.emas);
    ctx.lineCap = 'round';
    for (const [w, c] of [[8.5, p.garis], [4.6, p.emas]]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, -85); ctx.lineTo(0, -101);
      ctx.moveTo(-6.5, -94); ctx.lineTo(6.5, -94);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  /* ---------- Set es: bersudut seperti kristal, tembus cahaya ---------- */

  function segi(ctx, titik, p) {
    poligon(ctx, titik);
    const atas = Math.min(...titik.map((t) => t[1])), bawah = Math.max(...titik.map((t) => t[1]));
    const g = ctx.createLinearGradient(-26, atas, 26, bawah);
    g.addColorStop(0, p.sorot);
    g.addColorStop(0.35, p.muda);
    g.addColorStop(0.62, p.utama);
    g.addColorStop(1, p.tua);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Bidang potongan kristal
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-40, bawah); ctx.lineTo(-7, atas); ctx.lineTo(-1, atas); ctx.lineTo(-17, bawah);
    ctx.fill();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = p.tua;
    ctx.beginPath();
    ctx.moveTo(8, atas); ctx.lineTo(40, atas); ctx.lineTo(40, bawah); ctx.lineTo(13, bawah);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = p.garis;
    poligon(ctx, titik);
    ctx.stroke();
  }
  const cermin = (kiri) => kiri.concat(kiri.slice().reverse().map(([x, y]) => [-x, y]));

  function es(ctx, j, p) {
    const besar = j === PION ? 24 : 29;
    segi(ctx, cermin([[-besar + 3, 0], [-besar, -7], [-besar + 9, -15]]), p);
    if (j === PION) {
      segi(ctx, cermin([[-13, -14], [-7, -42]]), p);
      segi(ctx, [[0, -76], [13, -62], [11, -48], [0, -40], [-11, -48], [-13, -62]], p);
      return;
    }
    if (j === KUDA) {
      kepalaKuda(ctx, p, true);
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, -92); ctx.lineTo(0, -60); ctx.lineTo(-6, -44);
      ctx.moveTo(0, -60); ctx.lineTo(26, -50);
      ctx.moveTo(0, -60); ctx.lineTo(8, -17);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (j === BENTENG) {
      segi(ctx, cermin([[-18, -14], [-14, -56]]), p);
      segi(ctx, [[-20, -55], [-25, -66], [-22, -86], [-14, -72], [-7, -84], [0, -71], [7, -84], [14, -72], [22, -86], [25, -66], [20, -55]], p);
      return;
    }
    if (j === GAJAH) {
      segi(ctx, cermin([[-15, -14], [-8, -48]]), p);
      segi(ctx, [[0, -98], [15, -66], [10, -46], [-10, -46], [-15, -66]], p);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = p.garis;
      ctx.beginPath();
      ctx.moveTo(7, -80); ctx.lineTo(-3, -62);
      ctx.stroke();
      return;
    }
    if (j === MENTERI) {
      segi(ctx, cermin([[-17, -14], [-9, -54]]), p);
      segi(ctx, [[-12, -53], [-28, -84], [-15, -74], [-11, -97], [0, -76], [11, -97], [15, -74], [28, -84], [12, -53]], p);
      return;
    }
    segi(ctx, cermin([[-18, -14], [-11, -56]]), p);
    segi(ctx, [[-13, -55], [-22, -76], [-10, -85], [10, -85], [22, -76], [13, -55]], p);
    // Bintang salju sebagai mahkota
    for (const [w, c] of [[6.5, p.garis], [3, p.emas]]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 3;
        ctx.moveTo(Math.cos(a) * 9.5, -94 + Math.sin(a) * 9.5);
        ctx.lineTo(-Math.cos(a) * 9.5, -94 - Math.sin(a) * 9.5);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  /* ---------- Set candi: undakan batu berlapis emas ---------- */

  function undak(ctx, lapis, p) {
    for (const [y, w, t, emas] of lapis) {
      ctx.beginPath();
      ctx.rect(-w, y - t, w * 2, t);
      if (emas) {
        const g = ctx.createLinearGradient(-w, 0, w, 0);
        g.addColorStop(0, '#8a5c14');
        g.addColorStop(0.3, '#fff3bd');
        g.addColorStop(0.6, p.emas);
        g.addColorStop(1, '#8a5c14');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = p.garis;
        ctx.stroke();
      } else isiBadan(ctx, w, p, 2.2);
      if (!emas && t > 11) { // relief kecil di dinding
        ctx.save();
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = p.garis;
        ctx.lineWidth = 1.5;
        const n = Math.max(1, Math.floor(w / 7));
        for (let i = 0; i < n; i++) {
          const x = -w + ((i + 0.5) * 2 * w) / n;
          ctx.beginPath();
          ctx.moveTo(x - 3, y - 2); ctx.lineTo(x - 3, y - t + 6);
          ctx.arc(x, y - t + 6, 3, Math.PI, 0);
          ctx.lineTo(x + 3, y - 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  function candi(ctx, j, p) {
    if (j === PION) {
      undak(ctx, [[0, 24, 7], [-7, 19, 6], [-13, 15, 3, 1]], p);
      badan(ctx, [[-16, 15], [-28, 16], [-40, 13], [-48, 5]]);
      isiBadan(ctx, 16, p);
      undak(ctx, [[-47, 6, 4, 1]], p);
      poligon(ctx, [[-4, -51], [0, -68], [4, -51]]);
      isiBadan(ctx, 5, p, 2);
      return;
    }
    if (j === KUDA) {
      undak(ctx, [[0, 30, 7], [-7, 25, 5], [-12, 22, 4, 1]], p);
      kepalaKuda(ctx, p);
      ctx.strokeStyle = p.garis;
      ctx.lineWidth = 5.5;
      const kekang = () => { ctx.beginPath(); ctx.moveTo(-23, -61); ctx.lineTo(-15, -44); ctx.moveTo(-18, -57); ctx.quadraticCurveTo(-4, -62, 8, -84); ctx.stroke(); };
      kekang();
      ctx.strokeStyle = p.emas;
      ctx.lineWidth = 3;
      kekang();
      bola(ctx, -3, -88, 3.6, p, p.emas);
      bola(ctx, 2, -36, 4.5, p, p.emas);
      return;
    }
    if (j === BENTENG) {
      undak(ctx, [[0, 30, 7], [-7, 25, 5], [-12, 19, 26], [-38, 24, 4, 1], [-42, 20, 14], [-56, 24, 4, 1], [-60, 16, 9], [-69, 19, 3, 1]], p);
      for (const x of [-20, 20]) { poligon(ctx, [[x - 4, -60], [x, -71], [x + 4, -60]]); isiBadan(ctx, 24, p, 1.8); }
      badan(ctx, [[-72, 12], [-80, 10], [-86, 3]]);
      isiBadan(ctx, 12, p, 2.2);
      bola(ctx, 0, -89, 3.4, p, p.emas);
      return;
    }
    if (j === GAJAH) {
      undak(ctx, [[0, 28, 7], [-7, 23, 5], [-12, 19, 4, 1]], p);
      badan(ctx, [[-16, 20], [-24, 20], [-40, 17], [-54, 14], [-60, 6]]);
      isiBadan(ctx, 20, p);
      ctx.fillStyle = p.garis;
      ctx.globalAlpha = 0.6;
      for (const [x, y] of [[-10, -26], [0, -26], [10, -26], [-5, -36], [5, -36], [0, -46]]) { poligon(ctx, [[x, y - 4.5], [x + 3.2, y], [x, y + 4.5], [x - 3.2, y]]); ctx.fill(); }
      ctx.globalAlpha = 1;
      undak(ctx, [[-59, 9, 5, 1], [-64, 6, 5], [-69, 7.5, 3, 1]], p);
      poligon(ctx, [[-4.5, -72], [0, -97], [4.5, -72]]);
      isiBadan(ctx, 5, p, 2);
      return;
    }
    undak(ctx, [[0, 31, 7], [-7, 26, 5], [-12, 21, 4, 1]], p);
    badan(ctx, j === MENTERI ? [[-16, 18], [-30, 12], [-48, 11], [-56, 16]] : [[-16, 19], [-32, 13], [-50, 12.5], [-57, 18]]);
    isiBadan(ctx, 18, p);
    undak(ctx, [[-38, 12.5, 4, 1]], p);
    if (j === MENTERI) {
      // Mahkota teratai
      for (const [x, w, h] of [[-19, 8, 21], [19, 8, 21], [-10, 9, 28], [10, 9, 28], [0, 10, 35]]) {
        ctx.beginPath();
        ctx.moveTo(x * 0.45, -55);
        ctx.quadraticCurveTo(x - w, -62 - h * 0.35, x * 1.15, -58 - h);
        ctx.quadraticCurveTo(x + w, -62 - h * 0.35, x * 0.45, -55);
        ctx.closePath();
        isiBadan(ctx, 22, p, 2);
      }
      undak(ctx, [[-54, 17, 4.5, 1]], p);
      bola(ctx, 0, -95, 3.8, p, p.emas);
      return;
    }
    undak(ctx, [[-56, 21, 4.5, 1], [-60, 16, 7], [-67, 18, 3, 1], [-70, 12, 7], [-77, 14, 3, 1], [-80, 8, 6]], p);
    // Surya di puncak
    ctx.fillStyle = p.emas;
    ctx.strokeStyle = p.garis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU) / 16 - Math.PI / 2, d = i % 2 ? 6.5 : 12;
      ctx.lineTo(Math.cos(a) * d, -93 + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    bola(ctx, 0, -93, 4.4, p, '#ffe9a0');
  }

  /* ---------- Set naga ---------- */

  function atap(ctx, y, w, t, p) { // atap pagoda melengkung
    ctx.beginPath();
    ctx.moveTo(-w - 5, y - 3);
    ctx.quadraticCurveTo(-w * 0.7, y + 2, 0, y);
    ctx.quadraticCurveTo(w * 0.7, y + 2, w + 5, y - 3);
    ctx.quadraticCurveTo(w * 0.7, y - 4, w * 0.5, y - t);
    ctx.lineTo(-w * 0.5, y - t);
    ctx.quadraticCurveTo(-w * 0.7, y - 4, -w - 5, y - 3);
    ctx.closePath();
    const g = ctx.createLinearGradient(-w, 0, w, 0);
    g.addColorStop(0, '#9a5a08');
    g.addColorStop(0.32, '#fff2b0');
    g.addColorStop(0.55, p.emas);
    g.addColorStop(1, '#8a4a06');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.garis;
    ctx.stroke();
  }

  function nyala(ctx, x, y, w, h, p) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - w * 1.3, y - h * 0.15, x - w * 0.7, y - h * 0.55, x - w * 0.15, y - h);
    ctx.bezierCurveTo(x + w * 0.1, y - h * 0.7, x + w * 0.5, y - h * 0.72, x + w * 0.45, y - h * 0.86);
    ctx.bezierCurveTo(x + w * 1.25, y - h * 0.5, x + w * 1.2, y - h * 0.12, x, y);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, y, 0, y - h);
    g.addColorStop(0, '#ff5a1f');
    g.addColorStop(0.5, '#ffb52e');
    g.addColorStop(1, '#fff3b0');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = p.garis;
    ctx.stroke();
  }

  function kepalaNaga(ctx, p) {
    // Surai api di belakang
    ctx.fillStyle = p.emas;
    ctx.strokeStyle = p.garis;
    ctx.lineWidth = 2;
    poligon(ctx, [[4, -84], [22, -96], [17, -80], [33, -80], [24, -68], [36, -60], [25, -54], [34, -42], [22, -40], [26, -20], [2, -22]]);
    ctx.fill();
    ctx.stroke();
    // Leher dan kepala
    ctx.beginPath();
    ctx.moveTo(-15, -14);
    ctx.bezierCurveTo(-16, -30, -3, -34, -4, -46);
    ctx.lineTo(-24, -42);
    ctx.bezierCurveTo(-31, -41, -36, -46, -34, -50);
    ctx.lineTo(-20, -53);
    ctx.lineTo(-37, -55);
    ctx.bezierCurveTo(-41, -60, -37, -67, -30, -66);
    ctx.bezierCurveTo(-24, -66, -21, -73, -13, -78);
    ctx.bezierCurveTo(6, -88, 24, -72, 24, -50);
    ctx.bezierCurveTo(24, -36, 19, -26, 20, -14);
    ctx.closePath();
    const g = ctx.createLinearGradient(-34, -70, 26, -30);
    g.addColorStop(0, p.muda);
    g.addColorStop(0.28, p.sorot);
    g.addColorStop(0.55, p.utama);
    g.addColorStop(1, p.tua);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Tanduk
    ctx.beginPath();
    ctx.moveTo(-5, -80);
    ctx.quadraticCurveTo(-3, -95, 13, -104);
    ctx.quadraticCurveTo(7, -90, 8, -79);
    ctx.closePath();
    ctx.fillStyle = p.emas;
    ctx.fill();
    ctx.stroke();
    // Sisik leher
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.65;
    for (const [x, y] of [[8, -52], [14, -44], [4, -42], [10, -34], [2, -30], [12, -23]]) { ctx.beginPath(); ctx.arc(x, y, 5, 0.2, Math.PI - 0.2); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // Mata menyala, taring, kumis
    ctx.fillStyle = '#fff6b8';
    ctx.beginPath();
    ctx.ellipse(-13, -67, 5, 3.2, -0.45, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d3180c';
    ctx.beginPath();
    ctx.ellipse(-13.5, -67, 1.6, 2.7, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (const x of [-31, -25, -19]) { poligon(ctx, [[x - 2, -54.5], [x, -48.5], [x + 2, -54]]); ctx.fill(); }
    ctx.strokeStyle = p.emas;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-35, -60);
    ctx.bezierCurveTo(-47, -58, -44, -40, -36, -34);
    ctx.stroke();
  }

  function naga(ctx, j, p) {
    const besar = j === PION ? 24 : 29;
    badan(ctx, [[0, besar], [-7, besar + 2], [-12, besar - 4], [-16, besar - 9]]);
    isiBadan(ctx, besar, p);
    cincin(ctx, -11, besar - 3, 3.8, p, p.emas);
    if (j === PION) { // mutiara dalam cakar
      badan(ctx, [[-14, 13], [-26, 7], [-38, 9]]);
      isiBadan(ctx, 13, p);
      bola(ctx, 0, -55, 14, p);
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      for (const [w, c] of [[5.6, p.garis], [3, p.emas]]) {
        ctx.lineWidth = w;
        ctx.strokeStyle = c;
        ctx.beginPath();
        for (const s of [-1, 1]) { ctx.moveTo(s * 4, -38); ctx.quadraticCurveTo(s * 17, -44, s * 13, -58); }
        ctx.moveTo(0, -38); ctx.lineTo(0, -48);
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      return;
    }
    if (j === KUDA) {
      kepalaKuda(ctx, p);
      ctx.fillStyle = p.emas;
      ctx.strokeStyle = p.garis;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); // tanduk dan jambul api
      ctx.moveTo(-12, -80); ctx.quadraticCurveTo(-26, -88, -24, -101); ctx.quadraticCurveTo(-14, -94, -6, -88); ctx.closePath();
      ctx.fill(); ctx.stroke();
      poligon(ctx, [[2, -88], [19, -92], [15, -80], [30, -74], [24, -64], [36, -52], [26, -48], [32, -32], [22, -34], [20, -60]]);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe05a';
      ctx.beginPath(); ctx.ellipse(-12, -66, 3.6, 2.6, -0.5, 0, TAU); ctx.fill(); ctx.stroke();
      return;
    }
    if (j === BENTENG) {
      badan(ctx, [[-14, 18], [-34, 16]], true);
      isiBadan(ctx, 18, p);
      atap(ctx, -33, 21, 9, p);
      badan(ctx, [[-42, 14], [-56, 13]], true);
      isiBadan(ctx, 14, p);
      atap(ctx, -55, 18, 9, p);
      badan(ctx, [[-64, 10], [-74, 9]], true);
      isiBadan(ctx, 10, p);
      atap(ctx, -73, 14, 11, p);
      bola(ctx, 0, -87, 4, p, p.emas);
      ctx.fillStyle = '#ffd34d';
      for (const y of [-20, -46]) { ctx.beginPath(); ctx.arc(0, y - 2, 4, Math.PI, 0); ctx.lineTo(4, y + 5); ctx.lineTo(-4, y + 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      return;
    }
    if (j === GAJAH) {
      badan(ctx, [[-14, 15], [-32, 9], [-46, 10]]);
      isiBadan(ctx, 15, p);
      cincin(ctx, -47, 17, 4.6, p, p.emas);
      nyala(ctx, 0, -48, 15, 49, p);
      bola(ctx, 0, -61, 7, p);
      return;
    }
    if (j === MENTERI) {
      badan(ctx, [[-14, 17], [-36, 10], [-54, 11]]);
      isiBadan(ctx, 17, p);
      cincin(ctx, -36, 11.5, 3.4, p, p.emas);
      ctx.beginPath();
      ctx.moveTo(-13, -55);
      ctx.quadraticCurveTo(-34, -66, -28, -90);
      ctx.quadraticCurveTo(-20, -78, -13, -76);
      ctx.quadraticCurveTo(-12, -92, 0, -101);
      ctx.quadraticCurveTo(12, -92, 13, -76);
      ctx.quadraticCurveTo(20, -78, 28, -90);
      ctx.quadraticCurveTo(34, -66, 13, -55);
      ctx.closePath();
      isiBadan(ctx, 28, p);
      cincin(ctx, -55, 17, 4.6, p, p.emas);
      bola(ctx, 0, -76, 8, p, '#ff7a2b');
      bola(ctx, -28, -91, 3.2, p, p.emas);
      bola(ctx, 28, -91, 3.2, p, p.emas);
      return;
    }
    kepalaNaga(ctx, p);
  }

  const GAMBAR = { dasar: klasik, perak: es, safir: candi, mahkota: naga };

  /** Satu bidak. (x, y) titik tengah kakinya, u ukuran petak. */
  function bidak(ctx, id, jenis, hitam, x, y, u) {
    const s = (u / 100) * 0.86;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    GAMBAR[id](ctx, jenis, SET[id].sisi[hitam ? 1 : 0]);
    if (id === 'dasar' && jenis !== KUDA) kilap(ctx, -9, -8, 5, 2);
    ctx.restore();
  }

  /* ---------- Papan ---------- */

  function acak(benih) {
    let s = benih;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }

  /** Satu petak dengan urat kayu, retak es, ukiran batu, atau kaca obsidian. */
  function petak(ctx, id, x, y, u, gelap, n) {
    const { petak: warna } = SET[id];
    const r = acak(n * 7919 + 13);
    ctx.fillStyle = warna[gelap ? 1 : 0];
    ctx.fillRect(x, y, u + 0.5, u + 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, u, u);
    ctx.clip();
    if (id === 'dasar') {
      ctx.strokeStyle = gelap ? 'rgba(66,30,8,0.32)' : 'rgba(150,100,45,0.26)';
      for (let i = 0; i < 6; i++) {
        const yy = y + u * r();
        ctx.lineWidth = 0.6 + r() * 1.4;
        ctx.beginPath();
        ctx.moveTo(x, yy);
        ctx.bezierCurveTo(x + u * 0.3, yy + (r() - 0.5) * u * 0.24, x + u * 0.7, yy + (r() - 0.5) * u * 0.24, x + u, yy + (r() - 0.5) * u * 0.1);
        ctx.stroke();
      }
    } else if (id === 'perak') {
      ctx.strokeStyle = gelap ? 'rgba(214,246,255,0.34)' : 'rgba(110,175,205,0.38)';
      ctx.lineWidth = Math.max(0.7, u * 0.014);
      for (let i = 0; i < 3; i++) {
        let px = x + u * r(), py = y + u * r();
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let k = 0; k < 3; k++) { px += (r() - 0.5) * u * 0.7; py += (r() - 0.5) * u * 0.7; ctx.lineTo(px, py); }
        ctx.stroke();
      }
      const g = ctx.createLinearGradient(x, y, x + u, y + u);
      g.addColorStop(0, 'rgba(255,255,255,0.36)');
      g.addColorStop(0.5, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, u, u);
    } else if (id === 'safir') {
      ctx.fillStyle = 'rgba(40,20,8,0.14)';
      for (let i = 0; i < 9; i++) ctx.fillRect(x + u * r(), y + u * r(), u * 0.05, u * 0.04);
      if (gelap) { // bunga surya terukir
        ctx.translate(x + u / 2, y + u / 2);
        ctx.strokeStyle = 'rgba(244,205,120,0.38)';
        ctx.lineWidth = Math.max(0.8, u * 0.02);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8;
          ctx.moveTo(Math.cos(a) * u * 0.1, Math.sin(a) * u * 0.1);
          ctx.quadraticCurveTo(Math.cos(a + 0.3) * u * 0.28, Math.sin(a + 0.3) * u * 0.28, Math.cos(a) * u * 0.36, Math.sin(a) * u * 0.36);
          ctx.quadraticCurveTo(Math.cos(a - 0.3) * u * 0.28, Math.sin(a - 0.3) * u * 0.28, Math.cos(a) * u * 0.1, Math.sin(a) * u * 0.1);
        }
        ctx.stroke();
      }
    } else {
      const g = ctx.createLinearGradient(x, y, x + u, y + u);
      g.addColorStop(0, 'rgba(255,255,255,0.17)');
      g.addColorStop(0.42, 'rgba(255,255,255,0.03)');
      g.addColorStop(1, 'rgba(0,0,0,0.26)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, u, u);
      if (r() < 0.3) { // retakan bara
        let px = x + u * r(), py = y;
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let k = 0; k < 4; k++) { px += (r() - 0.5) * u * 0.5; py += u * 0.27; ctx.lineTo(px, py); }
        ctx.strokeStyle = 'rgba(255,90,20,0.26)';
        ctx.lineWidth = u * 0.07;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,180,80,0.6)';
        ctx.lineWidth = u * 0.018;
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = Math.max(0.6, u * 0.014);
    ctx.strokeRect(x + u * 0.02, y + u * 0.02, u * 0.96, u * 0.96);
  }

  /** Papan penuh dengan bingkai setebal b. (x, y) sudut petak pertama. */
  function papan(ctx, id, x, y, u, b, balik) {
    const { bingkai, tulisan } = SET[id];
    const s = u * 8;
    const g = ctx.createLinearGradient(x - b, y - b, x + s + b, y + s + b);
    g.addColorStop(0, bingkai[0]);
    g.addColorStop(0.5, bingkai[1]);
    g.addColorStop(1, bingkai[0]);
    ctx.fillStyle = g;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - b, y - b, s + b * 2, s + b * 2, b * 0.55);
    else ctx.rect(x - b, y - b, s + b * 2, s + b * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1, b * 0.12);
    ctx.strokeStyle = bingkai[2];
    ctx.stroke();
    ctx.strokeRect(x - b * 0.14, y - b * 0.14, s + b * 0.28, s + b * 0.28);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) petak(ctx, id, x + c * u, y + r * u, u, (r + c) % 2 === 1, r * 8 + c);
    if (b >= 15) {
      ctx.fillStyle = tulisan;
      ctx.font = '600 ' + Math.max(11, Math.round(b * 0.62)) + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 8; i++) {
        ctx.fillText('abcdefgh'[balik ? 7 - i : i], x + (i + 0.5) * u, y + s + b * 0.54);
        ctx.fillText(String(balik ? i + 1 : 8 - i), x - b * 0.52, y + (i + 0.5) * u);
      }
    }
  }

  /* ---------- Efek hidup di sekitar bidak: napas dingin, debu emas, api naga ---------- */

  /** Digambar tiap frame di atas raja, ringan: paling banyak lima titik. */
  function aura(ctx, id, x, y, u, time, hitam) {
    if (id === 'dasar') return;
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const f = (time * (id === 'mahkota' ? 0.75 : 0.42) + i * 0.27 + (hitam ? 0.13 : 0)) % 1;
      const a = Math.sin(f * Math.PI);
      if (id === 'perak') {
        ctx.globalAlpha = a * 0.34;
        ctx.fillStyle = '#e9fbff';
        ctx.beginPath();
        ctx.arc(x - u * 0.16 - f * u * 0.34, y - u * 0.56 - Math.sin(f * 5 + i) * u * 0.05, u * (0.05 + f * 0.11), 0, TAU);
        ctx.fill();
      } else if (id === 'safir') {
        const s = u * 0.045 * a;
        const px = x + Math.sin(i * 2.4 + time * 0.8) * u * 0.32, py = y - u * (0.15 + f * 0.75);
        ctx.globalAlpha = a * 0.9;
        ctx.fillStyle = '#ffe28a';
        poligon(ctx, [[px, py - s * 1.6], [px + s, py], [px, py + s * 1.6], [px - s, py]]);
        ctx.fill();
      } else {
        ctx.globalAlpha = a * 0.75;
        ctx.fillStyle = f < 0.4 ? '#fff0a0' : f < 0.7 ? '#ffa62e' : '#ff4f1a';
        ctx.beginPath();
        ctx.arc(x - u * 0.33 - f * u * 0.26, y - u * 0.46 - f * u * 0.08 + Math.sin(time * 9 + i * 2) * u * 0.02, u * (0.065 - f * 0.035), 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const s = SET[id] || SET.dasar;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, s.bingkai[0]);
    g.addColorStop(1, s.bingkai[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const u = Math.min(w / 4.1, h / 3.05);
    const x0 = w / 2 - u * 2, y0 = h - u * 2.72;
    for (let r = 0; r < 3; r++) for (let c = -2; c < 6; c++) petak(ctx, id, x0 + c * u, y0 + r * u, u, (r + c + 8) % 2 === 1, r * 8 + c + 8);
    const loncat = Math.max(0, Math.sin(time * 2.2)) * u * 0.22;
    const daftar = [[KUDA, 1, 2.5, 0.88, 0], [MENTERI, 1, 3.5, 0.88, 0], [PION, 0, 0.5, 0.88, 0], [RAJA, 0, 1.5, 1.88, 0], [GAJAH, 0, 0.5, 1.88, 0], [KUDA, 0, 2.5, 1.88, loncat], [BENTENG, 1, 3.5, 1.88, 0]];
    for (const [j, hitam, cx, cy, naik] of daftar) {
      const px = x0 + cx * u, py = y0 + cy * u;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(px, py, u * 0.31, u * 0.09, 0, 0, TAU);
      ctx.fill();
      bidak(ctx, id, j, hitam, px, py - naik, u);
      if (j === RAJA) aura(ctx, id, px, py, u, time, false);
    }
  }

  const data = {};
  for (const id of Object.keys(SET)) {
    data[id] = {
      id,
      warna: SET[id],
      bidak: (ctx, jenis, hitam, x, y, u) => bidak(ctx, id, jenis, hitam, x, y, u),
      papan: (ctx, x, y, u, b, balik) => papan(ctx, id, x, y, u, b, balik),
      aura: (ctx, x, y, u, time, hitam) => aura(ctx, id, x, y, u, time, hitam),
    };
  }
  skins.define('catur-raja', data, preview);
})();
