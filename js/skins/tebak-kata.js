/* Skin Tebak Kata: empat bahan ubin. Warna petunjuk selalu hijau, kuning, dan abu, dan selalu ditemani lambang:
   centang berarti tempatnya tepat, dua panah berarti ada di tempat lain, garis berarti tidak ada. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const SET = {
    dasar: {
      kosong: ['#fffaf0', '#f4e8cf'], tepiKosong: '#c9b48c', isi: ['#ffffff', '#fbf1da'], tepiIsi: '#7d6438', teksIsi: '#33260f',
      2: ['#57b26c', '#2f8a4a', '#1c5c30', '#ffffff'], 1: ['#ffd35c', '#eda81f', '#9b6508', '#3b2500'], 0: ['#8b939c', '#646d78', '#434a54', '#ffffff'],
      papan: 'rgba(255, 250, 236, 0.78)', tepiPapan: '#ffffff', tombol: ['#fffdf6', '#eadfc6'], tepiTombol: '#a08c62', teksTombol: '#33260f',
      percik: ['#57b26c', '#ffd35c', '#ffffff', '#ff8f6b'],
    },
    perak: {
      kosong: ['#f7ead0', '#ecd8b0'], tepiKosong: '#a5753f', isi: ['#fff6e2', '#f2dfba'], tepiIsi: '#5b3216', teksIsi: '#3b1e0b',
      2: ['#3f9a66', '#1f6b45', '#0f3f27', '#fff7df'], 1: ['#f0b84a', '#cf8a1c', '#74440a', '#351c00'], 0: ['#7d6a5c', '#57463b', '#33271f', '#fbeedd'],
      papan: 'rgba(74, 40, 18, 0.62)', tepiPapan: '#d9a55a', tombol: ['#fdf0d6', '#e2c594'], tepiTombol: '#7b4a20', teksTombol: '#3b1e0b',
      percik: ['#f0b84a', '#fff1cf', '#a5522a', '#3f9a66'],
    },
    safir: {
      kosong: ['#141433', '#0d0d26'], tepiKosong: '#4b4a9c', isi: ['#1d1c4a', '#14133a'], tepiIsi: '#8fe9ff', teksIsi: '#e9fbff',
      2: ['#0c4a3a', '#07302a', '#3dffa8', '#c9ffe6'], 1: ['#584108', '#3a2a06', '#ffd23d', '#fff1b8'], 0: ['#26263c', '#1b1b2c', '#6d6d92', '#c2c2dc'],
      papan: 'rgba(8, 8, 30, 0.72)', tepiPapan: '#7a5cff', tombol: ['#2b2a63', '#1d1c49'], tepiTombol: '#7a78d8', teksTombol: '#eef4ff',
      percik: ['#3dffa8', '#ff4fd8', '#4fd8ff', '#ffd23d'],
    },
    mahkota: {
      kosong: ['#2c1b3a', '#1f1230'], tepiKosong: '#a57c33', isi: ['#3d2750', '#2b1a3e'], tepiIsi: '#ffdf8a', teksIsi: '#fff3cd',
      2: ['#1fae74', '#0a6b48', '#ffe08a', '#ffffff'], 1: ['#ffe28a', '#dc9a22', '#fff3c4', '#4a2800'], 0: ['#575164', '#383342', '#8d8299', '#f1eaf7'],
      papan: 'rgba(28, 14, 42, 0.74)', tepiPapan: '#ffd36a', tombol: ['#fff0bd', '#dcab4c'], tepiTombol: '#7a4e10', teksTombol: '#3a2200',
      percik: ['#ffe08a', '#ffffff', '#1fae74', '#8fd8ff'],
    },
  };

  function bulat(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /** Lambang petunjuk di kotak selebar s yang berpusat di x, y. */
  function lambang(g, nilai, x, y, s, warna) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = g.fillStyle = warna;
    g.lineWidth = Math.max(1.3, s * 0.2);
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    if (nilai === 2) {
      g.moveTo(-s * 0.42, s * 0.02); g.lineTo(-s * 0.1, s * 0.34); g.lineTo(s * 0.44, -s * 0.34);
      g.stroke();
    } else if (nilai === 1) {
      g.lineWidth = Math.max(1.1, s * 0.14);
      g.moveTo(-s * 0.46, -s * 0.2); g.lineTo(s * 0.28, -s * 0.2);
      g.moveTo(s * 0.46, s * 0.22); g.lineTo(-s * 0.28, s * 0.22);
      g.stroke();
      g.beginPath();
      g.moveTo(s * 0.54, -s * 0.2); g.lineTo(s * 0.14, -s * 0.46); g.lineTo(s * 0.14, s * 0.06); g.closePath();
      g.moveTo(-s * 0.54, s * 0.22); g.lineTo(-s * 0.14, -s * 0.04); g.lineTo(-s * 0.14, s * 0.48); g.closePath();
      g.fill();
    } else {
      g.moveTo(-s * 0.32, 0); g.lineTo(s * 0.32, 0);
      g.stroke();
    }
    g.restore();
  }

  /** Motif batik kawung: empat kelopak menyilang di tiap simpul. */
  function kawung(g, s, warna, alfa) {
    g.save();
    bulat(g, 0, 0, s, s, s * 0.14);
    g.clip();
    g.globalAlpha = alfa;
    g.strokeStyle = g.fillStyle = warna;
    g.lineWidth = Math.max(0.7, s * 0.02);
    const u = s / 2;
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) {
      g.save();
      g.translate(i * u, j * u);
      for (let k = 0; k < 4; k++) {
        g.save();
        g.rotate(Math.PI / 4 + (k * Math.PI) / 2);
        g.beginPath(); g.ellipse(u * 0.36, 0, u * 0.3, u * 0.15, 0, 0, TAU); g.stroke();
        g.beginPath(); g.arc(u * 0.36, 0, u * 0.035, 0, TAU); g.fill();
        g.restore();
      }
      g.beginPath(); g.arc(0, 0, u * 0.06, 0, TAU); g.fill();
      g.restore();
    }
    g.restore();
  }

  function huruf(g, ch, x, y, u, warna, tebal) {
    g.font = (tebal || 800) + ' ' + u.toFixed(1) + 'px Lexend, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = warna;
    g.fillText(ch, x, y);
  }

  /** Satu ubin di 0,0 selebar s. keadaan: 'kosong', 'isi', 'petunjuk', 'kabut', atau nilai 0, 1, 2. */
  function ubin(g, id, s, keadaan, ch) {
    const w = SET[id], r = s * 0.14, m = s * 0.035;
    const petak = (warna1, warna2) => {
      const q = g.createLinearGradient(0, 0, 0, s);
      q.addColorStop(0, warna1); q.addColorStop(1, warna2);
      g.fillStyle = q;
    };
    if (typeof keadaan !== 'number') {
      const isi = keadaan === 'isi';
      if (keadaan === 'kabut') { petak('#dfe9ee', '#b9c9d2'); } else petak(...(isi ? w.isi : w.kosong));
      bulat(g, m, m, s - 2 * m, s - 2 * m, r);
      g.globalAlpha = keadaan === 'kabut' ? 0.55 : isi ? 1 : 0.82;
      g.fill();
      g.globalAlpha = 1;
      if (keadaan === 'kabut') {
        g.save();
        g.clip();
        g.strokeStyle = 'rgba(255,255,255,0.7)';
        g.lineWidth = s * 0.07;
        g.lineCap = 'round';
        for (const [x, y, p] of [[0.12, 0.34, 0.5], [0.34, 0.54, 0.6], [0.1, 0.74, 0.42]]) {
          g.beginPath(); g.moveTo(x * s, y * s); g.quadraticCurveTo((x + p / 2) * s, (y - 0.09) * s, (x + p) * s, y * s); g.stroke();
        }
        g.restore();
        return;
      }
      if (id === 'perak') kawung(g, s, '#8a5a2a', isi ? 0.13 : 0.1);
      g.lineWidth = Math.max(1.2, s * (isi ? 0.05 : 0.032));
      g.strokeStyle = isi ? w.tepiIsi : w.tepiKosong;
      if (keadaan === 'petunjuk') { g.strokeStyle = w[2][0]; g.setLineDash([s * 0.12, s * 0.08]); }
      if (id === 'safir') { g.shadowColor = g.strokeStyle; g.shadowBlur = isi ? s * 0.22 : s * 0.08; }
      bulat(g, m, m, s - 2 * m, s - 2 * m, r);
      g.stroke();
      g.setLineDash([]);
      g.shadowBlur = 0;
      if (ch) {
        if (id === 'safir') { g.shadowColor = '#4fd8ff'; g.shadowBlur = s * 0.2; }
        huruf(g, ch, s / 2, s * 0.545, s * 0.56, keadaan === 'petunjuk' ? w[2][id === 'safir' || id === 'mahkota' ? 0 : 1] : w.teksIsi);
        if (keadaan === 'petunjuk' && (id === 'safir' || id === 'mahkota')) huruf(g, ch, s / 2, s * 0.545, s * 0.56, 'rgba(160,255,205,0.85)');
        g.shadowBlur = 0;
      }
      return;
    }

    const [a, b, c, t] = w[keadaan];
    // badan ubin dengan tebal di bawah
    g.fillStyle = id === 'safir' ? b : c;
    bulat(g, m, m + s * 0.03, s - 2 * m, s - 2 * m, r);
    g.fill();
    petak(a, b);
    bulat(g, m, m, s - 2 * m, s - 2 * m - s * 0.03, r);
    g.fill();
    if (id === 'dasar') {
      g.save();
      g.clip();
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(s, 0); g.lineTo(0, s * 0.8); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.12)';
      g.lineWidth = 1;
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, s * (0.2 + i * 0.18)); g.lineTo(s, s * (0.16 + i * 0.18)); g.stroke(); }
      g.restore();
      // sudut kertas terlipat
      g.fillStyle = c;
      g.globalAlpha = 0.45;
      g.beginPath(); g.moveTo(s - m - s * 0.2, s - m - s * 0.03); g.lineTo(s - m, s - m - s * 0.23); g.lineTo(s - m, s - m - s * 0.1); g.quadraticCurveTo(s - m, s - m - s * 0.03, s - m - s * 0.1, s - m - s * 0.03); g.fill();
      g.globalAlpha = 1;
    } else if (id === 'perak') {
      kawung(g, s, t, 0.32);
      g.strokeStyle = t; g.globalAlpha = 0.7; g.lineWidth = Math.max(1, s * 0.022);
      bulat(g, m + s * 0.05, m + s * 0.05, s - 2 * m - s * 0.1, s - 2 * m - s * 0.13, r * 0.7);
      g.stroke();
      g.globalAlpha = 1;
    } else if (id === 'safir') {
      g.strokeStyle = c;
      g.lineWidth = Math.max(1.3, s * 0.05);
      g.shadowColor = c; g.shadowBlur = keadaan ? s * 0.3 : 0;
      bulat(g, m + s * 0.04, m + s * 0.04, s - 2 * m - s * 0.08, s - 2 * m - s * 0.08, r * 0.8);
      g.stroke();
      if (keadaan) { g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1; }
      g.shadowBlur = 0;
    } else {
      g.save();
      g.clip();
      g.fillStyle = 'rgba(255,255,255,' + (keadaan ? 0.22 : 0.09) + ')';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 0.62, 0); g.lineTo(s * 0.2, s); g.lineTo(0, s); g.fill();
      g.restore();
      const q = g.createLinearGradient(0, 0, s, s);
      if (keadaan) { q.addColorStop(0, '#fff6d0'); q.addColorStop(0.45, '#e2a93a'); q.addColorStop(0.6, '#fff0b4'); q.addColorStop(1, '#a86d14'); } else { q.addColorStop(0, '#a99cb8'); q.addColorStop(1, '#5a5068'); }
      g.strokeStyle = q;
      g.lineWidth = Math.max(1.3, s * 0.055);
      bulat(g, m + s * 0.03, m + s * 0.03, s - 2 * m - s * 0.06, s - 2 * m - s * 0.09, r * 0.85);
      g.stroke();
      if (keadaan === 2) berlian(g, s * 0.17, s * 0.19, s * 0.1);
    }
    if (id === 'safir' && keadaan) { g.shadowColor = c; g.shadowBlur = s * 0.28; }
    const mungil = s < 27; // ubin kecil: huruf bergeser supaya lambangnya tetap terbaca
    huruf(g, ch, s * (mungil ? 0.41 : 0.5), s * (mungil ? 0.59 : 0.555), s * (mungil ? 0.52 : 0.55), t);
    g.shadowBlur = 0;
    lambang(g, keadaan, s * (mungil ? 0.77 : 0.81), s * (mungil ? 0.24 : 0.2), s * (mungil ? 0.24 : 0.17), id === 'safir' ? c : t);
  }

  function berlian(g, x, y, d) {
    g.fillStyle = '#e9fbff';
    g.beginPath(); g.moveTo(x - d, y - d * 0.2); g.lineTo(x - d * 0.5, y - d * 0.8); g.lineTo(x + d * 0.5, y - d * 0.8); g.lineTo(x + d, y - d * 0.2); g.lineTo(x, y + d); g.closePath(); g.fill();
    g.fillStyle = '#8fd8ff';
    g.beginPath(); g.moveTo(x - d * 0.35, y - d * 0.2); g.lineTo(x + d * 0.35, y - d * 0.2); g.lineTo(x, y + d); g.closePath(); g.fill();
  }

  /** Tombol papan ketik di 0,0. nilai: -1 belum tahu, 0, 1, 2. */
  function tombol(g, id, w, h, nilai, ch) {
    const s = SET[id], r = Math.min(9, w * 0.2);
    const warna = nilai < 0 ? s.tombol : [s[nilai][0], s[nilai][1]];
    const neon = id === 'safir';
    g.fillStyle = nilai < 0 ? s.tepiTombol : neon ? s[nilai][1] : s[nilai][2];
    bulat(g, 1, 3, w - 2, h - 4, r);
    g.fill();
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, warna[0]); q.addColorStop(1, warna[1]);
    g.fillStyle = q;
    bulat(g, 1, 1, w - 2, h - 5, r);
    g.fill();
    if (nilai === 0) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fill(); }
    g.lineWidth = neon ? 1.6 : 1;
    g.strokeStyle = neon ? (nilai < 0 ? s.tepiTombol : s[nilai][2]) : 'rgba(255,255,255,0.45)';
    g.stroke();
    const t = nilai < 0 ? s.teksTombol : s[nilai][3];
    if (ch.length === 1) {
      g.globalAlpha = nilai === 0 ? 0.62 : 1;
      huruf(g, ch, w / 2, h * 0.49, Math.min(w * 0.56, h * 0.44), t, 700);
      g.globalAlpha = 1;
      if (nilai >= 0) lambang(g, nilai, w - Math.min(8, w * 0.2), Math.min(9, h * 0.18), Math.min(8, w * 0.2), neon ? s[nilai][2] : t);
    }
  }

  /** Kilau di atas ubin yang tepat: garis cahaya, dan bintang berlian untuk ubin emas. */
  function kilau(ctx, id, x, y, s, time, urut) {
    if (id === 'dasar') return;
    const f = ((time * 0.45 + urut * 0.13) % 2.4) / 0.5;
    if (f < 1 && id !== 'safir') {
      ctx.save();
      bulat(ctx, x + s * 0.05, y + s * 0.05, s * 0.9, s * 0.87, s * 0.12);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,' + (id === 'mahkota' ? 0.4 : 0.2) + ')';
      const p = x + (f * 1.7 - 0.5) * s;
      ctx.beginPath(); ctx.moveTo(p, y); ctx.lineTo(p + s * 0.2, y); ctx.lineTo(p - s * 0.1, y + s); ctx.lineTo(p - s * 0.3, y + s); ctx.fill();
      ctx.restore();
    }
    if (id === 'safir') {
      ctx.globalAlpha = 0.16 + 0.12 * Math.sin(time * 4 + urut * 1.7);
      ctx.fillStyle = SET.safir[2][2];
      bulat(ctx, x + s * 0.06, y + s * 0.06, s * 0.88, s * 0.88, s * 0.12);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (id === 'mahkota') {
      const k = Math.max(0, Math.sin(time * 2.6 + urut * 2.1)) ** 6 * s * 0.22, cx = x + s * 0.17, cy = y + s * 0.16;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, d = i % 2 ? k * 0.18 : k; ctx.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); }
      ctx.fill();
    }
  }

  /** Kota malam untuk ubin neon: gedung, jendela, dan pantulan lampu. */
  function kota(g, W, H) {
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, '#0a0722'); q.addColorStop(0.55, '#3a1560'); q.addColorStop(0.72, '#b02a7c'); q.addColorStop(1, '#120a2e');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    const acak = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) { g.globalAlpha = 0.2 + acak(i) * 0.6; g.fillRect(acak(i + 90) * W, acak(i + 200) * H * 0.45, 1.6, 1.6); }
    g.globalAlpha = 1;
    for (let lapis = 0; lapis < 2; lapis++) {
      let x = -10;
      for (let i = 0; x < W + 20; i++) {
        const n = i + lapis * 50, w = W * (0.07 + acak(n) * 0.07), h = H * (0.16 + acak(n + 7) * 0.26) * (lapis ? 0.8 : 1.15), y = H * 0.82 - h;
        g.fillStyle = lapis ? '#0b0826' : '#241052';
        g.fillRect(x, y, w + 1, H - y);
        for (let a = 0; a < 12; a++) for (let b = 0; b < 3; b++) {
          if (acak(n * 31 + a * 7 + b) < 0.55) continue;
          g.fillStyle = ['#ffd76a', '#4fd8ff', '#ff6fd0'][Math.floor(acak(n + a * 3 + b) * 3)];
          g.globalAlpha = lapis ? 0.75 : 0.35;
          g.fillRect(x + w * (0.18 + b * 0.27), y + 8 + a * 13, w * 0.12, 5);
        }
        g.globalAlpha = 1;
        x += w;
      }
    }
    const l = g.createLinearGradient(0, H * 0.82, 0, H);
    l.addColorStop(0, '#1b0d40'); l.addColorStop(1, '#08051c');
    g.fillStyle = l;
    g.fillRect(0, H * 0.82, W, H * 0.18);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = ['#ff4fd8', '#4fd8ff', '#ffd23d', '#3dffa8'][i % 4];
      g.globalAlpha = 0.16;
      g.fillRect(acak(i + 400) * W, H * 0.83, 3 + acak(i) * 6, H * (0.05 + acak(i + 5) * 0.12));
    }
    g.globalAlpha = 1;
  }

  const LATAR = { dasar: ['#a9dcb0', '#4f9a63'], perak: ['#d9a566', '#6d3f1c'], mahkota: ['#5b2f7d', '#1f0f33'] };

  function preview(ctx, w, h, id, time) {
    const s = SET[id] || SET.dasar;
    if (id === 'safir') kota(ctx, w, h);
    else {
      const q = ctx.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, (LATAR[id] || LATAR.dasar)[0]); q.addColorStop(1, (LATAR[id] || LATAR.dasar)[1]);
      ctx.fillStyle = q;
      ctx.fillRect(0, 0, w, h);
    }
    const u = Math.min(w / 5.9, h / 4.1), x0 = w / 2 - u * 2.6, y0 = h / 2 - u * 1.62;
    bulat(ctx, x0 - u * 0.18, y0 - u * 0.18, u * 5.5, u * 3.5, u * 0.22);
    ctx.fillStyle = s.papan; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = s.tepiPapan; ctx.stroke();
    const baris = [['SEKOP', [1, 0, 0, 0, 1]], ['PULAS', [2, 0, 0, 1, 1]], ['PISAU', [2, 2, 2, 2, 2]]];
    const putar = window.Supis.reducedMotion ? 9 : time % 5;
    baris.forEach(([kata, n], b) => {
      for (let i = 0; i < 5; i++) {
        const f = b < 2 ? 1 : Math.max(0, Math.min(1, (putar - 0.6 - i * 0.16) / 0.4));
        const sisi = f < 0.5 ? 'isi' : n[i], tinggi = Math.max(0.04, Math.abs(Math.cos(f * Math.PI)));
        const loncat = b === 2 && f === 1 ? Math.max(0, Math.sin((putar - 1.9 - i * 0.1) * 6)) * (putar < 2.9 + i * 0.1 ? u * 0.16 : 0) : 0;
        ctx.save();
        ctx.translate(x0 + i * u * 1.04, y0 + b * u * 1.06 + (u * (1 - tinggi)) / 2 - loncat);
        ctx.scale(1, tinggi);
        ubin(ctx, id in SET ? id : 'dasar', u, sisi, kata[i]);
        ctx.restore();
        if (sisi === 2 && f === 1) kilau(ctx, id, x0 + i * u * 1.04, y0 + b * u * 1.06 - loncat, u, time, i);
      }
    });
  }

  const data = {};
  for (const id of Object.keys(SET)) {
    data[id] = {
      id,
      warna: SET[id],
      ubin: (g, s, keadaan, ch) => ubin(g, id, s, keadaan, ch),
      tombol: (g, w, h, nilai, ch) => tombol(g, id, w, h, nilai, ch),
      kilau: (g, x, y, s, time, urut) => kilau(g, id, x, y, s, time, urut),
      latar: id === 'safir' ? kota : null,
      lambang,
    };
  }
  skins.define('tebak-kata', data, preview);
})();
