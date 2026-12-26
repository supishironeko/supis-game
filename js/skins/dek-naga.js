/* Dek Naga: empat skin kartu dan naganya. Semua gambar kartu, naga, dan lambang jimat ada di sini,
   supaya game (js/games/dek-naga.js) dan etalase toko memakai gambar yang sama. */
(function () {
  'use strict';

  const TAU = Math.PI * 2;

  /** Warna kartu: 0 Api, 1 Air, 2 Rimba, 3 Surya. */
  const UNSUR = [
    { terang: '#ff9a6b', utama: '#e23b2e', gelap: '#7c0f1f', cahaya: '#ffb48a' },
    { terang: '#7fd8ff', utama: '#1f7fe0', gelap: '#0b2f7a', cahaya: '#9fe4ff' },
    { terang: '#9cf09a', utama: '#1fa055', gelap: '#07482f', cahaya: '#b6ffb0' },
    { terang: '#ffe68a', utama: '#eda11c', gelap: '#8a4a04', cahaya: '#fff0a8' },
  ];

  const SKIN = {
    dasar: {
      bingkai: ['#f3c389', '#a8622c', '#5a2c10'], garis: '#ffdfae', sudut: '#ffcf8a',
      naga: { badan: '#c2452d', gelap: '#4d1210', perut: '#f5c27a', sirip: '#f08a3c', surai: '#ffd08a', mata: '#fff2b0' },
      percik: ['#ffcf8a', '#ff8a4a', '#ffe9c2', '#e2603a'], jejak: '255, 150, 80',
    },
    perak: {
      bingkai: ['#c8ffe2', '#2f9c72', '#0b4a38'], garis: '#d9fff0', sudut: '#8dffcf',
      naga: { badan: '#2aa878', gelap: '#053a2c', perut: '#d6ffe4', sirip: '#7dffc4', surai: '#e6fff4', mata: '#ffffff' },
      percik: ['#9dffd6', '#4fe0a4', '#eafff5', '#c2f07a'], jejak: '110, 255, 190', kabut: true,
    },
    safir: {
      bingkai: ['#c3d8ff', '#3c5fd0', '#10194f'], garis: '#d6ecff', sudut: '#7fd4ff',
      naga: { badan: '#3558d8', gelap: '#0a1145', perut: '#bfe6ff', sirip: '#6fe3ff', surai: '#eaf6ff', mata: '#ffffff' },
      percik: ['#8fe9ff', '#5a8cff', '#ffffff', '#c9b2ff'], jejak: '120, 200, 255', kilat: true,
    },
    mahkota: {
      bingkai: ['#fff6c2', '#e2a21c', '#7a3f00'], garis: '#fffbe0', sudut: '#ff4d5e',
      naga: { badan: '#f0b429', gelap: '#6b3200', perut: '#fff7cf', sirip: '#ff5a4d', surai: '#fff1a0', mata: '#ff3b3b' },
      percik: ['#ffe26b', '#fff8d2', '#ff9d3c', '#ff5d5d'], jejak: '255, 214, 90', lingkar: true,
    },
  };

  /* Lambang 24x24: isi = bidang penuh, garis = goresan. */
  const LAMBANG = {
    api: { isi: 'M12.500 1.500c.500 4 6.500 6 6.500 12.500a7 7 0 0 1-14 0c0-3 1.800-4.600 2.300-7.500 2 1.300 2.700 2.600 2.900 4.500 1.900-2.300 2.700-5.500 2.300-9.500z' },
    air: { isi: 'M12 1.500c4 6 7 9 7 13.500a7 7 0 0 1-14 0c0-4.500 3-7.500 7-13.500z' },
    rimba: { isi: 'M3.500 21.500C1.500 10 8 3 21.500 2.500 22 14 16 20 7 18.500l6-7.500-7.500 7z' },
    surya: { isi: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2l.600 4h-3.200zM11 23h2l.600-4h-3.200zM1 11v2l4 .600v-3.200zM23 11v2l-4 .600v-3.200zM3.500 5 5 3.500 8.200 6 6 8.200zM20.500 5 19 3.500 15.800 6 18 8.200zM3.500 19 5 20.500 8.200 18 6 15.800zM20.500 19 19 20.500 15.800 18 18 15.800z' },
    kembar: { garis: 'M8.500 6.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11zM15.500 6.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11z' },
    tali: { garis: 'M2.500 7c3-4 6.500 4 9.500 0s6.500 4 9.500 0M2.500 12.500c3-4 6.500 4 9.500 0s6.500 4 9.500 0M2.500 18c3-4 6.500 4 9.500 0s6.500 4 9.500 0' },
    kain: { isi: 'M3 4h18v5l-5 3 5 3v5H3v-5l5-3-5-3z' },
    sisik: { garis: 'M3 5a4.500 5 0 0 0 9 0 4.500 5 0 0 0 9 0M7.500 11a4.500 5 0 0 0 9 0M3 16a4.500 5 0 0 0 9 0 4.500 5 0 0 0 9 0' },
    telur: { isi: 'M12 2c4.500 0 7.500 6.500 7.500 11.500a7.500 8.500 0 0 1-15 0C4.500 8.500 7.500 2 12 2zM5.500 12l3 2.500 3-3 3 3 4-3-.200 2-3.800 3-3-3-3 3-3.300-2.500z' },
    tambur: { isi: 'M12 3c5 0 9 1.600 9 4v9c0 2.600-4 4.500-9 4.500S3 18.600 3 16V7c0-2.400 4-4 9-4zm0 2C8 5 5.500 6.200 5.500 7S8 9 12 9s6.500-1.200 6.500-2S16 5 12 5z' },
    puncak: { isi: 'M2.500 7 7.500 11 12 3.500 16.500 11l5-4-2.500 12.500H5z' },
    haus: { isi: 'M5 3h14c0 8.500-3.500 14.500-7 18.500C8.500 17.500 5 11.500 5 3z' },
    payung: { isi: 'M12 2.500c6 0 10 4 10.500 10-2.500-2-5-2-7 0-2-2-5-2-7 0-2-2-4.500-2-7 0C2 6.500 6 2.500 12 2.500z', garis: 'M12 11v8a2.500 2.500 0 0 0 5 0' },
    gema: { garis: 'M6 9v6M10 6.500a8 8 0 0 1 0 11M14 4a11.500 11.500 0 0 1 0 16M18 2a15 15 0 0 1 0 20' },
    gerhana: { isi: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3 3.500a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13z' },
    empat: { garis: 'M5 4c1 6 0 11-2 16M10 3c1 7 0 12-2 18M15 3c1 7 0 12-2 18M20 4c1 6 0 11-2 16' },
    senja: { isi: 'M4 14a8 8 0 0 1 16 0zM1.500 16h21v2h-21zM5 20h14v2H5zM11 2h2v3h-2z' },
    laut: { isi: 'M12 3a5 5 0 0 1 5 5H7a5 5 0 0 1 5-5z', garis: 'M2 12c3-3.500 6.500 3.500 10 0s7 3.500 10 0M2 17.500c3-3.500 6.500 3.500 10 0s7 3.500 10 0' },
    ganjil: { isi: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 3v3h3V6zm3.500 4.500v3h3v-3zM14 15v3h3v-3z' },
    genap: { isi: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm1.500 3.500v3h3v-3zm8 0v3h3v-3zm-8 8v3h3v-3zm8 0v3h3v-3z' },
    kawah: { isi: 'M6 3h12l4.500 6L12 22 1.500 9zm1 2L4.500 8.500h4L10 5zm7 0 1.500 3.500h4L17 5zM9 10.500l3 7 3-7z' },
    kantong: { isi: 'M8 2h8l-1.500 4C19 9 21 13 21 16.500 21 20 18 22 12 22s-9-2-9-5.500C3 13 5 9 9.500 6z' },
    jantung: { isi: 'M12 21C4 15 2 11.500 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 3.500-2 7-10 13z' },
    badai: { isi: 'M14 1 4 13.500h6.500L8.500 23 20 9.500h-7z' },
    simpan: { isi: 'M4 9.500a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5V11h-6V9.500h-4V11H4zM3 12.500h7V15h4v-2.500h7V20H3z' },
    kitab: { isi: 'M2 4c4-1 7 0 9 1.500V21c-2-1.500-5-2-9-1.500zM22 4c-4-1-7 0-9 1.500V21c2-1.500 5-2 9-1.500z' },
    kaca: { isi: 'M12 1.500 16 9l-4 4-4-4zM20.500 8 22 16l-6 6-2.500-7.500zM3.500 8 2 16l6 6 2.500-7.500z' },
    dua: { isi: 'M2 5l8 3-3 4 3 4-8 3 3-7zM22 5l-8 3 3 4-3 4 8 3-3-7z' },
    batu: { isi: 'M7 3h9l6 7-3 10H5L2 11z' },
    wajah: { isi: 'M3 4c6-2 12-2 18 0 0 9-3 15-9 18C6 19 3 13 3 4zm3.500 4.500c1 2 3 2 4 .500zm11 0c-1 2-3 2-4 .500zM8 14c2.500 2.500 5.500 2.500 8 0-1 4-7 4-8 0z' },
    napas: { isi: 'M12.500 1.500c.500 4 6.500 6 6.500 12.500a7 7 0 0 1-14 0c0-3 1.800-4.600 2.300-7.500 2 1.300 2.700 2.600 2.900 4.500 1.900-2.300 2.700-5.500 2.300-9.500z' },
    // Ukiran kartu
    bara: { isi: 'M12.500 1.500c.500 4 6.500 6 6.500 12.500a7 7 0 0 1-14 0c0-3 1.800-4.600 2.300-7.500 2 1.300 2.700 2.600 2.900 4.500 1.900-2.300 2.700-5.500 2.300-9.500z' },
    kilat: { isi: 'M14 1 4 13.500h6.500L8.500 23 20 9.500h-7z' },
    pelangi: { garis: 'M3 19a9 9 0 0 1 18 0M7 19a5 5 0 0 1 10 0M11 19a1 1 0 0 1 2 0' },
    permata: { isi: 'M6 3h12l4.500 6L12 22 1.500 9z' },
    cermin: { isi: 'M12 2 14.500 9.500 22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z' },
    // Niat penjaga dan tombol
    serang: { isi: 'M21 2v5L10.500 17.500 13 20l-1.500 1.500L8 18l-4 4-2-2 4-4-3.500-3.500L4 11l2.500 2.500L17 3z' },
    hantam: { isi: 'M12 1l2.500 6L20 4l-1.500 6 5 2-5 2L20 20l-5.500-3L12 23l-2.500-6L4 20l1.500-6-5-2 5-2L4 4l5.500 3z' },
    siaga: { isi: 'M10 2h4l-.700 12h-2.600zM12 16.500a2.600 2.600 0 1 1 0 5.200 2.600 2.600 0 0 1 0-5.200z' },
    zirah: { isi: 'M12 1.500 21 5v7c0 5.500-4 9-9 11-5-2-9-5.500-9-11V5z' },
    bisa: { isi: 'M12 2a8.500 8.500 0 0 1 5.500 15v3.500h-3V18h-1.500v2.500h-2V18H9.500v2.500h-3V17A8.500 8.500 0 0 1 12 2zM8.500 9a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zm7 0a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400z' },
    kutuk: { garis: 'M9.500 14.500l5-5M8 10.500l-3 3a4 4 0 0 0 5.600 5.600l3-3M16 13.500l3-3a4 4 0 0 0-5.600-5.600l-3 3' },
    pulih: { isi: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z' },
    curi: { isi: 'M12 22 4 13h5V2h6v11h5z' },
    buang: { isi: 'M8 2h8l1 2.500h4V7H3V4.500h4zM4.500 8.500h15L18 22H6z' },
    urut: { isi: 'M6 2 1.500 8H5v13h2.500V8H11zM13 4h9v3h-9zM13 10h7v3h-7zM13 16h5v3h-5z' },
    tanya: { garis: 'M7.500 8.500a4.500 4.500 0 1 1 6.500 4c-1.500.800-2 1.500-2 3M12 19.500v.500' },
    bintang: { isi: 'M12 1.500l3.200 7 7.600.800-5.700 5 1.700 7.500L12 18l-6.800 3.800 1.700-7.500-5.700-5 7.600-.800z' },
  };
  for (const id of ['tahan']) LAMBANG[id] = LAMBANG.zirah;
  LAMBANG.rona = { isi: 'M12 2a10 10 0 1 0 1 20c2 0 2.500-1.500 1.700-3-.800-1.700.300-3 2-3H19a3 3 0 0 0 3-3C22 6.500 17.500 2 12 2zM6.500 10a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600zm3-5a1.800 1.800 0 1 1 0 3.600A1.800 1.800 0 0 1 9.500 5zm6 0a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600z' };

  const jalur = {};
  /** Gambar lambang di tengah (x, y) dengan ukuran s. */
  function lambang(ctx, id, x, y, s, warna) {
    const data = LAMBANG[id];
    if (!data) return;
    const siap = jalur[id] || (jalur[id] = { isi: data.isi && new Path2D(data.isi), garis: data.garis && new Path2D(data.garis) });
    ctx.save();
    ctx.translate(x - s / 2, y - s / 2);
    ctx.scale(s / 24, s / 24);
    if (siap.isi) {
      ctx.fillStyle = warna;
      ctx.fill(siap.isi, 'evenodd');
    }
    if (siap.garis) {
      ctx.strokeStyle = warna;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(siap.garis);
    }
    ctx.restore();
  }

  function kotak(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const UNSUR_LAMBANG = ['api', 'air', 'rimba', 'surya'];

  /** Muka kartu di (0, 0) sampai (w, h). kartu: { w, n, u }. angka: teks pengganti (Cermin). */
  function kartu(ctx, w, h, isi, skin, angka) {
    const { bingkai, garis, sudut } = skin;
    const unsur = UNSUR[isi.w];
    const r = Math.min(w, h) * 0.13;
    const tepi = Math.max(2.4, w * 0.055);

    let g = ctx.createLinearGradient(0, 0, w * 0.6, h);
    g.addColorStop(0, bingkai[0]);
    g.addColorStop(0.45, bingkai[1]);
    g.addColorStop(1, bingkai[2]);
    kotak(ctx, 0, 0, w, h, r);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.save();
    kotak(ctx, tepi, tepi, w - tepi * 2, h - tepi * 2, r * 0.75);
    ctx.clip();
    g = ctx.createRadialGradient(w * 0.42, h * 0.3, 0, w * 0.5, h * 0.5, h * 0.72);
    if (isi.u === 'cermin') {
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#c3d3ea');
      g.addColorStop(1, '#5d6f96');
    } else {
      g.addColorStop(0, unsur.terang);
      g.addColorStop(0.5, unsur.utama);
      g.addColorStop(1, unsur.gelap);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    if (isi.u === 'pelangi') {
      g = ctx.createLinearGradient(0, 0, w, h);
      ['#ff5a5a', '#ffb13d', '#ffe85a', '#4fd886', '#3fa8ff', '#a86bff'].forEach((warna, index) => g.addColorStop(index / 5, warna));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // Sisik naga di separuh bawah kartu.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.17)';
    ctx.lineWidth = Math.max(0.8, w * 0.016);
    const petak = w / 5;
    ctx.beginPath();
    for (let baris = 0; baris < 5; baris++) {
      const y = h * 0.6 + baris * petak * 0.62;
      for (let kolom = -1; kolom < 6; kolom++) {
        const x = kolom * petak + (baris % 2 ? petak / 2 : 0);
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + petak / 2, y + petak * 0.9, x + petak, y);
      }
    }
    ctx.stroke();

    // Kilap kaca di atas.
    g = ctx.createLinearGradient(0, 0, 0, h * 0.5);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.2);
    ctx.quadraticCurveTo(w * 0.5, h * 0.36, 0, h * 0.3);
    ctx.fill();
    if (isi.u === 'permata') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      for (const [a, b, c] of [[0, 0.5, 0.25], [0.5, 1, 0.8], [0.2, 0.75, 0.45]]) {
        ctx.beginPath();
        ctx.moveTo(w * a, h);
        ctx.lineTo(w * b, h);
        ctx.lineTo(w * c, h * 0.3);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.strokeStyle = garis;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = Math.max(0.8, w * 0.014);
    kotak(ctx, tepi, tepi, w - tepi * 2, h - tepi * 2, r * 0.75);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Paku hias di keempat sudut.
    for (const [x, y] of [[tepi, tepi], [w - tepi, tepi], [tepi, h - tepi], [w - tepi, h - tepi]]) {
      ctx.fillStyle = bingkai[2];
      ctx.beginPath();
      ctx.arc(x, y, w * 0.062, 0, TAU);
      ctx.fill();
      ctx.fillStyle = sudut;
      ctx.beginPath();
      ctx.arc(x, y, w * 0.038, 0, TAU);
      ctx.fill();
    }

    const besar = Math.min(w * 0.74, h * 0.52);
    ctx.font = '400 ' + besar + 'px Bungee, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const teks = angka !== undefined ? String(angka) : isi.u === 'cermin' ? '?' : String(isi.n);
    const dasar = h * 0.42 + besar * 0.36;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, w * 0.1);
    ctx.strokeStyle = isi.u === 'cermin' ? '#25345c' : unsur.gelap;
    ctx.strokeText(teks, w / 2, dasar);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillText(teks, w / 2, dasar + w * 0.035);
    ctx.fillStyle = '#fffaf0';
    ctx.fillText(teks, w / 2, dasar);

    const kecil = Math.min(w * 0.3, h * 0.22);
    lambang(ctx, UNSUR_LAMBANG[isi.w], w / 2 + 0.6, h * 0.82 + 1, kecil, unsur.gelap);
    if (isi.u !== 'pelangi') lambang(ctx, UNSUR_LAMBANG[isi.w], w / 2, h * 0.82, kecil, '#fff6dc');
    if (isi.u) {
      const x = w * 0.81;
      const y = h * 0.8;
      const s = w * 0.15;
      ctx.fillStyle = '#2a0d12';
      ctx.beginPath();
      ctx.arc(x, y, s, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffd766';
      ctx.lineWidth = Math.max(1, w * 0.022);
      ctx.stroke();
      lambang(ctx, isi.u, x, y, s * 1.35, { bara: '#ff9345', kilat: '#ffe75c', pelangi: '#ff9ae6', permata: '#7ff3ff', cermin: '#ffffff' }[isi.u]);
      if (isi.u === 'pelangi') lambang(ctx, 'bintang', w / 2, h * 0.82, kecil, '#fffdf0');
    }
  }

  /** Punggung kartu untuk tumpukan dek. */
  function punggung(ctx, w, h, skin) {
    const { bingkai, garis, sudut } = skin;
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bingkai[0]);
    g.addColorStop(0.5, bingkai[1]);
    g.addColorStop(1, bingkai[2]);
    kotak(ctx, 0, 0, w, h, w * 0.13);
    ctx.fillStyle = g;
    ctx.fill();
    kotak(ctx, w * 0.07, w * 0.07, w * 0.86, h - w * 0.14, w * 0.09);
    ctx.fillStyle = skin.naga.gelap;
    ctx.fill();
    ctx.strokeStyle = garis;
    ctx.lineWidth = Math.max(0.8, w * 0.02);
    ctx.stroke();
    lambang(ctx, 'api', w / 2, h / 2, w * 0.5, sudut);
  }

  /* ---------- Naga ---------- */

  const kiri = [];
  const kanan = [];

  /** Naga meliuk. titik: kepala lebih dulu, jarak antar titik kira-kira sama. besar: setengah lebar badan. */
  function naga(ctx, titik, besar, waktu, skin, buka) {
    const n = titik.length;
    if (n < 4) return;
    const warna = skin.naga;
    kiri.length = kanan.length = 0;
    for (let i = 0; i < n; i++) {
      const a = titik[Math.max(0, i - 1)];
      const b = titik[Math.min(n - 1, i + 1)];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const nx = -(a.y - b.y) / d;
      const ny = (a.x - b.x) / d;
      const u = i / (n - 1);
      const lebar = besar * (u < 0.08 ? 0.72 + u * 3.5 : Math.pow(1 - u, 0.75) * 1.06 + 0.05);
      kiri.push(titik[i].x + nx * lebar, titik[i].y + ny * lebar);
      kanan.push(titik[i].x - nx * lebar, titik[i].y - ny * lebar);
    }
    const badan = () => {
      ctx.beginPath();
      ctx.moveTo(kiri[0], kiri[1]);
      for (let i = 1; i < n; i++) ctx.lineTo(kiri[i * 2], kiri[i * 2 + 1]);
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(kanan[i * 2], kanan[i * 2 + 1]);
      ctx.closePath();
    };
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Punggung berada di sisi atas saat naga menghadap ke kanan maupun ke kiri.
    const arah = titik[0].x >= titik[3].x ? 1 : -1;
    const punggungnya = arah > 0 ? kanan : kiri;
    const perutnya = arah > 0 ? kiri : kanan;

    // Sirip punggung dan ekor api.
    ctx.fillStyle = warna.sirip;
    ctx.beginPath();
    for (let i = 3; i < n - 3; i += 2) {
      const tinggi = besar * (0.95 - (i / n) * 0.65) * (1 + 0.12 * Math.sin(waktu * 9 + i));
      const x = punggungnya[i * 2];
      const y = punggungnya[i * 2 + 1];
      const dx = (x - titik[i].x);
      const dy = (y - titik[i].y);
      const d = Math.hypot(dx, dy) || 1;
      ctx.moveTo(punggungnya[i * 2 - 2], punggungnya[i * 2 - 1]);
      ctx.lineTo(x + (dx / d) * tinggi + (titik[i].x - titik[i - 1].x) * 0.9, y + (dy / d) * tinggi + (titik[i].y - titik[i - 1].y) * 0.9);
      ctx.lineTo(punggungnya[i * 2 + 2], punggungnya[i * 2 + 3]);
    }
    const ujung = titik[n - 1];
    const sebelum = titik[n - 3];
    const ex = ujung.x - sebelum.x;
    const ey = ujung.y - sebelum.y;
    const ed = Math.hypot(ex, ey) || 1;
    for (const s of [-0.7, 0, 0.7]) {
      const sudut = Math.atan2(ey, ex) + s + Math.sin(waktu * 6 + s) * 0.15;
      ctx.moveTo(ujung.x - (ey / ed) * 2, ujung.y + (ex / ed) * 2);
      ctx.lineTo(ujung.x + Math.cos(sudut) * besar * (s ? 1.4 : 2.1), ujung.y + Math.sin(sudut) * besar * (s ? 1.4 : 2.1));
      ctx.lineTo(ujung.x + (ey / ed) * 2, ujung.y - (ex / ed) * 2);
    }
    ctx.fill();

    badan();
    ctx.strokeStyle = warna.gelap;
    ctx.lineWidth = besar * 0.3;
    ctx.stroke();
    ctx.fillStyle = warna.badan;
    ctx.fill();

    // Perut terang di sisi bawah.
    ctx.beginPath();
    ctx.moveTo(titik[1].x, titik[1].y);
    for (let i = 1; i < n; i++) ctx.lineTo(titik[i].x * 0.72 + perutnya[i * 2] * 0.28, titik[i].y * 0.72 + perutnya[i * 2 + 1] * 0.28);
    for (let i = n - 1; i >= 1; i--) ctx.lineTo(titik[i].x * 0.1 + perutnya[i * 2] * 0.9, titik[i].y * 0.1 + perutnya[i * 2 + 1] * 0.9);
    ctx.fillStyle = warna.perut;
    ctx.fill();
    // Ruas perut dan sisik.
    ctx.strokeStyle = warna.gelap;
    ctx.globalAlpha *= 0.45;
    ctx.lineWidth = Math.max(0.8, besar * 0.09);
    ctx.beginPath();
    for (let i = 2; i < n - 2; i++) {
      ctx.moveTo(titik[i].x * 0.7 + perutnya[i * 2] * 0.3, titik[i].y * 0.7 + perutnya[i * 2 + 1] * 0.3);
      ctx.lineTo(perutnya[i * 2], perutnya[i * 2 + 1]);
      const mx = titik[i].x * 0.45 + punggungnya[i * 2] * 0.55;
      const my = titik[i].y * 0.45 + punggungnya[i * 2 + 1] * 0.55;
      ctx.moveTo(punggungnya[i * 2 - 2], punggungnya[i * 2 - 1]);
      ctx.quadraticCurveTo(mx, my, titik[i - 1].x, titik[i - 1].y);
    }
    ctx.stroke();
    ctx.globalAlpha /= 0.45;

    // Cakar.
    ctx.strokeStyle = warna.gelap;
    for (const bagian of [0.24, 0.58]) {
      const i = Math.floor(n * bagian);
      const gerak = Math.sin(waktu * 7 + bagian * 9) * 0.35;
      const dx = perutnya[i * 2] - titik[i].x;
      const dy = perutnya[i * 2 + 1] - titik[i].y;
      const d = Math.hypot(dx, dy) || 1;
      const sx = perutnya[i * 2];
      const sy = perutnya[i * 2 + 1];
      const s = besar * (1.15 - bagian * 0.6);
      const px = sx + (dx / d) * s + (dy / d) * s * gerak;
      const py = sy + (dy / d) * s - (dx / d) * s * gerak;
      for (const [lebar, isi] of [[0.62, warna.gelap], [0.36, warna.badan]]) {
        ctx.strokeStyle = isi;
        ctx.lineWidth = besar * lebar;
        ctx.beginPath();
        ctx.moveTo(titik[i].x, titik[i].y);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      ctx.strokeStyle = warna.perut;
      ctx.lineWidth = besar * 0.16;
      ctx.beginPath();
      for (const s2 of [-0.7, 0, 0.7]) {
        const a = Math.atan2(dy, dx) + s2;
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a) * besar * 0.55, py + Math.sin(a) * besar * 0.55);
      }
      ctx.stroke();
    }

    kepala(ctx, titik, besar, waktu, warna, buka || 0);
  }

  function kepala(ctx, titik, besar, waktu, warna, buka) {
    const a = titik[0];
    const b = titik[2];
    const s = besar / 10;
    ctx.save();
    ctx.translate(a.x, a.y);
    const sudut = Math.atan2(a.y - b.y, a.x - b.x);
    if (Math.cos(sudut) < 0) {
      ctx.rotate(sudut + Math.PI);
      ctx.scale(-s, s);
    } else {
      ctx.rotate(sudut);
      ctx.scale(s, s);
    }
    ctx.lineJoin = 'round';
    // Surai berkibar.
    ctx.fillStyle = warna.surai;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const y = -13 + i * 5;
      const panjang = 25 - Math.abs(i - 1.5) * 3 + Math.sin(waktu * 8 + i) * 3;
      ctx.moveTo(4, y - 3);
      ctx.quadraticCurveTo(-8, y - 6, -panjang, y - 5 + Math.sin(waktu * 7 + i * 1.3) * 3);
      ctx.quadraticCurveTo(-8, y + 2, 4, y + 4);
    }
    ctx.fill();
    // Rahang bawah.
    ctx.fillStyle = warna.badan;
    ctx.strokeStyle = warna.gelap;
    ctx.lineWidth = 2.6;
    ctx.save();
    ctx.rotate(buka * 0.55);
    ctx.beginPath();
    ctx.moveTo(-3, 3);
    ctx.quadraticCurveTo(6, 14, 25, 7.5);
    ctx.quadraticCurveTo(27, 5, 24, 4);
    ctx.lineTo(4, 1);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = '#fffdf2';
    ctx.beginPath();
    ctx.moveTo(19, 4.5);
    ctx.lineTo(21, 0.5);
    ctx.lineTo(23, 5);
    ctx.fill();
    ctx.restore();
    // Kepala dan moncong.
    ctx.fillStyle = warna.badan;
    ctx.beginPath();
    ctx.moveTo(-8, 7);
    ctx.quadraticCurveTo(-13, -9, 1, -13);
    ctx.quadraticCurveTo(8, -13, 13, -7);
    ctx.quadraticCurveTo(20, -9.5, 27, -6);
    ctx.quadraticCurveTo(32, -2, 28, 2.5);
    ctx.quadraticCurveTo(16, 4.5, 5, 6);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = warna.perut;
    ctx.beginPath();
    ctx.moveTo(13, 1.5);
    ctx.quadraticCurveTo(21, -2, 28, 0.500);
    ctx.quadraticCurveTo(22, 4.5, 12, 4.500);
    ctx.fill();
    ctx.fillStyle = '#fffdf2';
    ctx.beginPath();
    for (const x of [14, 19, 24]) {
      ctx.moveTo(x, 3);
      ctx.lineTo(x + 1.6, 7.500);
      ctx.lineTo(x + 3.4, 2.500);
    }
    ctx.fill();
    // Tanduk bercabang.
    ctx.strokeStyle = warna.gelap;
    ctx.lineCap = 'round';
    for (const [lebar, isi] of [[6, warna.gelap], [3.2, warna.perut]]) {
      ctx.strokeStyle = isi;
      ctx.lineWidth = lebar;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.quadraticCurveTo(-7, -19, -18, -22);
      ctx.moveTo(-8, -18);
      ctx.lineTo(-10, -26);
      ctx.stroke();
    }
    // Mata menyala.
    ctx.fillStyle = warna.gelap;
    ctx.beginPath();
    ctx.ellipse(7, -5.500, 5, 3.600, -0.25, 0, TAU);
    ctx.fill();
    ctx.fillStyle = warna.mata;
    ctx.beginPath();
    ctx.ellipse(7.600, -5.300, 3.300, 2.300, -0.25, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1a0508';
    ctx.fillRect(7.800, -7.200, 1.500, 3.800);
    ctx.fillStyle = warna.gelap;
    ctx.beginPath();
    ctx.arc(26, -4, 1.3, 0, TAU);
    ctx.fill();
    // Kumis panjang.
    ctx.strokeStyle = warna.surai;
    ctx.lineWidth = 1.900;
    ctx.beginPath();
    for (const y of [-3, 2]) {
      const ayun = Math.sin(waktu * 6 + y) * 6;
      ctx.moveTo(26, y);
      ctx.bezierCurveTo(34, y - 8 + ayun * 0.4, 20, y - 20 + ayun, 4, y * 5 - 6 + ayun);
    }
    ctx.stroke();
    ctx.restore();
  }

  /* ---------- Efek khas skin di sekeliling kartu ---------- */

  function tepiKartu(w, h, p) {
    const keliling = 2 * (w + h);
    let d = (((p % 1) + 1) % 1) * keliling;
    if (d < w) return { x: d, y: 0 };
    d -= w;
    if (d < h) return { x: w, y: d };
    d -= h;
    if (d < w) return { x: w - d, y: h };
    return { x: 0, y: h - (d - w) };
  }

  const nagaKecil = Array.from({ length: 22 }, () => ({ x: 0, y: 0 }));

  /** Efek kartu terpilih, kartu menempati (0, 0) sampai (w, h). */
  function efek(ctx, w, h, waktu, skin, diam) {
    if (skin.kabut) {
      for (let i = 0; i < 7; i++) {
        const p = tepiKartu(w, h, i / 7 + waktu * 0.05);
        const r = w * (0.2 + 0.06 * Math.sin(waktu * 2 + i * 1.7));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, 'rgba(160, 255, 214, 0.5)');
        g.addColorStop(1, 'rgba(90, 240, 170, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      }
    } else if (skin.kilat) {
      const denyut = diam ? 0 : Math.floor(waktu * 9);
      ctx.strokeStyle = '#c9f2ff';
      ctx.lineJoin = 'round';
      for (let k = 0; k < 2; k++) {
        const mulai = ((denyut * 0.37 + k * 0.5) % 1);
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(denyut * 2.1 + k);
        if (ctx.globalAlpha < 0.25) continue;
        ctx.beginPath();
        for (let i = 0; i <= 9; i++) {
          const p = tepiKartu(w, h, mulai + i * 0.026);
          const goyang = Math.sin(denyut * 12.9 + i * 78.2 + k * 3) * w * 0.07;
          ctx.lineTo(p.x + goyang, p.y - goyang * 0.8);
        }
        ctx.lineWidth = w * 0.07;
        ctx.strokeStyle = 'rgba(80, 150, 255, 0.55)';
        ctx.stroke();
        ctx.lineWidth = w * 0.026;
        ctx.strokeStyle = '#eafaff';
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (skin.lingkar) {
      for (let i = 0; i < nagaKecil.length; i++) {
        const p = tepiKartu(w, h, waktu * 0.22 - i * 0.021);
        const luar = 1 + 0.05 * Math.sin(waktu * 5 + i * 0.7);
        nagaKecil[i].x = w / 2 + (p.x - w / 2) * luar;
        nagaKecil[i].y = h / 2 + (p.y - h / 2) * luar;
      }
      naga(ctx, nagaKecil, w * 0.062, waktu, skin);
    } else {
      const p = tepiKartu(w, h, waktu * 0.3);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, w * 0.32);
      g.addColorStop(0, 'rgba(255, 230, 170, 0.75)');
      g.addColorStop(1, 'rgba(255, 170, 80, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - w * 0.32, p.y - w * 0.32, w * 0.64, w * 0.64);
    }
  }

  const data = {};
  for (const [id, skin] of Object.entries(SKIN)) {
    data[id] = Object.assign({
      id,
      kartu: (ctx, w, h, isi, angka) => kartu(ctx, w, h, isi, skin, angka),
      punggung: (ctx, w, h) => punggung(ctx, w, h, skin),
      gambarNaga: (ctx, titik, besar, waktu, buka) => naga(ctx, titik, besar, waktu, skin, buka),
      efek: (ctx, w, h, waktu, diam) => efek(ctx, w, h, waktu, skin, diam),
      lambang, kotak, UNSUR, UNSUR_LAMBANG,
    }, skin);
  }

  /* ---------- Etalase ---------- */

  function preview(ctx, w, h, id, time) {
    const skin = data[id] || data.dasar;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    let g = ctx.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, w * 0.7);
    g.addColorStop(0, '#5b1a2a');
    g.addColorStop(1, '#16060f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    g = ctx.createRadialGradient(w / 2, h * 0.6, 0, w / 2, h * 0.6, h * 0.6);
    g.addColorStop(0, 'rgba(' + skin.jejak + ', 0.35)');
    g.addColorStop(1, 'rgba(' + skin.jejak + ', 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const kh = h * 0.52;
    const kw = kh * 0.72;
    const titik = Array.from({ length: 34 }, (_, i) => {
      const p = time * 1.1 - i * 0.075;
      return { x: w / 2 + Math.cos(p) * w * 0.4, y: h * 0.47 + Math.sin(p * 2) * h * 0.24 };
    });
    const depan = Math.sin(time * 1.1) > 0;
    if (!depan) skin.gambarNaga(ctx, titik, h * 0.05, time);
    const isi = [{ w: 1, n: 7, u: '' }, { w: 0, n: 8, u: 'bara' }, { w: 3, n: 9, u: '' }];
    [0, 2, 1].forEach((i) => {
      ctx.save();
      ctx.translate(w / 2 + (i - 1) * kw * 0.86, h * 0.56 + (i === 1 ? -h * 0.05 + Math.sin(time * 2) * h * 0.015 : h * 0.03));
      ctx.rotate((i - 1) * 0.16);
      ctx.translate(-kw / 2, -kh / 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      kotak(ctx, 2, 5, kw, kh, kw * 0.13);
      ctx.fill();
      skin.kartu(ctx, kw, kh, isi[i]);
      if (i === 1) skin.efek(ctx, kw, kh, time);
      ctx.restore();
    });
    if (depan) skin.gambarNaga(ctx, titik, h * 0.05, time);
    for (let i = 0; i < 14; i++) {
      const p = (time * 0.18 + i * 0.137) % 1;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.8;
      ctx.fillStyle = skin.percik[i % skin.percik.length];
      ctx.beginPath();
      ctx.arc(((i * 0.618) % 1) * w + Math.sin(time + i) * 6, h * (1 - p), h * 0.009 * (1 + (i % 3)), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  window.Supis.skins.define('dek-naga', data, preview);
})();
