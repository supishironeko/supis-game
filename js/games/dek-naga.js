/* Dek Naga: duel kartu 50 level. Lima kartu dirangkai jadi badan naga, tiap kartu yang bersebelahan
   dan cocok (warna atau angka) memberi Sambung, lalu Tenaga x Kali menjadi serangan.
   Bagian pertama aturan murni tanpa DOM (dipakai tests/dek-naga.js), bagian kedua antarmuka. */
(function () {
  'use strict';

  /* ---------- Aturan ---------- */

  const WARNA = ['Api', 'Air', 'Rimba', 'Surya'];
  const NYAWA = 80;
  const TANGAN = 8;
  const PILIH = 5;
  const ENERGI = 6;
  const BUANG = 4;
  const PERISAI = 60;
  const BIAYA_RONA = 2;
  const BIAYA_NAPAS = 4;
  const GILIRAN_MURKA = 15;

  /** Kombo dari yang terkecil. pola: contoh untuk panduan, [warna, angka]. */
  const KOMBO = [
    { id: 'cakar', nama: 'Cakar', tenaga: 5, kali: 1, syarat: 'Kartu apa saja' },
    { id: 'pasang', nama: 'Sepasang', tenaga: 10, kali: 2, syarat: '2 angka sama' },
    { id: 'sayap', nama: 'Dua Sayap', tenaga: 20, kali: 2, syarat: '2 pasang' },
    { id: 'riak', nama: 'Riak', tenaga: 25, kali: 3, syarat: '4 angka urut' },
    { id: 'taring', nama: 'Tiga Taring', tenaga: 30, kali: 3, syarat: '3 angka sama' },
    { id: 'arus', nama: 'Arus Naga', tenaga: 40, kali: 4, syarat: '5 angka urut' },
    { id: 'rona', nama: 'Satu Rona', tenaga: 45, kali: 4, syarat: '5 kartu sewarna' },
    { id: 'sarang', nama: 'Sarang Naga', tenaga: 50, kali: 5, syarat: '3 sama + 2 sama' },
    { id: 'empat', nama: 'Empat Taring', tenaga: 70, kali: 7, syarat: '4 angka sama' },
    { id: 'purba', nama: 'Naga Purba', tenaga: 100, kali: 8, syarat: '5 urut sewarna' },
    { id: 'mahkota', nama: 'Lima Mahkota', tenaga: 120, kali: 10, syarat: '5 angka sama' },
  ];
  const K = {};
  KOMBO.forEach((kombo, index) => { K[kombo.id] = index; });

  /** Kartu berukir, terbuka bertahap. */
  const UKIRAN = {
    bara: { nama: 'Ukiran Bara', teks: '+15 Tenaga', dari: 4 },
    kilat: { nama: 'Ukiran Kilat', teks: '+2 Kali', dari: 12 },
    pelangi: { nama: 'Ukiran Pelangi', teks: 'cocok dengan semua warna', dari: 17 },
    permata: { nama: 'Ukiran Permata', teks: 'Kali x1,5', dari: 23 },
    cermin: { nama: 'Ukiran Cermin', teks: 'jadi angka apa saja', dari: 33 },
  };

  /** Jimat naga. dari: level pertama jimat ini bisa muncul. gambar: lambang di js/skins/dek-naga.js. */
  const JIMAT = {
    api: { nama: 'Gong Bara', teks: 'Tiap kartu Api +7 Tenaga', dari: 1, warna: 0 },
    air: { nama: 'Kendi Ombak', teks: 'Tiap kartu Air +7 Tenaga', dari: 1, warna: 1 },
    rimba: { nama: 'Seruling Rimba', teks: 'Tiap kartu Rimba +7 Tenaga', dari: 1, warna: 2 },
    surya: { nama: 'Keris Surya', teks: 'Tiap kartu Surya +7 Tenaga', dari: 1, warna: 3 },
    kembar: { nama: 'Cincin Kembar', teks: 'Ada angka kembar: +3 Kali', dari: 1 },
    tali: { nama: 'Tali Arus', teks: 'Ada angka urut (Riak, Arus): +5 Kali', dari: 3 },
    kain: { nama: 'Kain Serona', teks: 'Semua sewarna: +5 Kali', dari: 3 },
    sisik: { nama: 'Sisik Sambung', teks: 'Tiap Sambung +1 Kali lagi', dari: 5 },
    telur: { nama: 'Telur Naga', teks: 'Kartu 1, 2, 3 dapat +12 Tenaga', dari: 6 },
    tambur: { nama: 'Tambur Perang', teks: 'Serang beruntun: +1 Kali, terus naik', dari: 7 },
    puncak: { nama: 'Mahkota Puncak', teks: 'Kartu 8 dan 9 dapat +1 Kali', dari: 8 },
    haus: { nama: 'Taring Haus', teks: 'Serang dengan 3 Sambung: +5 Nyawa', dari: 9 },
    payung: { nama: 'Payung Emas', teks: 'Tahan: perisai x1,5 lalu serangan berikut +4 Kali', dari: 11 },
    gema: { nama: 'Kendang Gema', teks: 'Kartu kepala dihitung dua kali', dari: 12 },
    gerhana: { nama: 'Mata Gerhana', teks: 'Angka urut boleh lompat satu', dari: 13 },
    empat: { nama: 'Cakar Empat', teks: 'Arus dan Satu Rona cukup 4 kartu', dari: 15 },
    senja: { nama: 'Cermin Senja', teks: 'Api dan Surya dianggap sewarna', dari: 16 },
    laut: { nama: 'Cermin Laut', teks: 'Air dan Rimba dianggap sewarna', dari: 16 },
    ganjil: { nama: 'Dadu Ganjil', teks: 'Kartu ganjil dapat +9 Tenaga', dari: 18 },
    genap: { nama: 'Dadu Genap', teks: 'Kartu genap dapat +1 Kali', dari: 19 },
    kawah: { nama: 'Permata Kawah', teks: 'Kali x1,5', dari: 21 },
    kantong: { nama: 'Kantong Angin', teks: 'Tiap Buang: serangan berikut +2 Kali', dari: 22 },
    jantung: { nama: 'Jantung Naga', teks: 'Napas Naga jadi x3', dari: 24 },
    badai: { nama: 'Mata Badai', teks: 'Naga tersambung penuh: Kali x2', dari: 26 },
    simpan: { nama: 'Peti Pusaka', teks: 'Tiap kartu yang disimpan +1 Kali', dari: 28 },
    kitab: { nama: 'Kitab Purba', teks: 'Kombo yang diulang makin kuat: +20 Tenaga, +2 Kali', dari: 31 },
    kaca: { nama: 'Sisik Kaca', teks: 'Kali x2, tapi tiap serang Nyawa -3', dari: 34 },
    dua: { nama: 'Naga Dua Kepala', teks: 'Kepala dan ekor dihitung dua kali', dari: 41 },
  };

  /* Urutan kartu yang mungkin untuk 1 sampai 5 kartu. */
  const SUSUNAN = [[[]]];
  for (let k = 1; k <= PILIH; k++) {
    const list = [];
    for (const lama of SUSUNAN[k - 1]) for (let at = 0; at < k; at++) list.push([...lama.slice(0, at), k - 1, ...lama.slice(at)]);
    SUSUNAN.push(list);
  }
  // Yang dipakai saat menghitung: urutan yang bukan kebalikan dari yang lain di depan, semuanya dalam satu larik datar.
  const DATAR = SUSUNAN.map((list) => {
    const maju = list.filter((susun) => susun.length < 2 || susun[0] < susun[susun.length - 1]);
    return { maju: maju.length, isi: Int8Array.from([...maju, ...list.filter((susun) => !maju.includes(susun))].flat()) };
  });

  const acak = (n) => Math.floor(Math.random() * n);
  function kocok(list, rand = Math.random) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  /** Keadaan yang memengaruhi hitungan: jimat, sifat penjaga, napas, dan bonus yang sudah terkumpul. */
  function warnaKartu(kartu, ctx) {
    if (kartu.u === 'pelangi') return 15;
    let topeng = 1 << kartu.w;
    if (ctx.jimat.senja && topeng & 9) topeng |= 9;
    if (ctx.jimat.laut && topeng & 6) topeng |= 6;
    return topeng;
  }

  function tenagaKartu(kartu, angka, topeng, ctx) {
    const { jimat } = ctx;
    if (ctx.kebal !== null && kartu.u !== 'pelangi' && kartu.w === ctx.kebal) return 0;
    let nilai = angka + (kartu.u === 'bara' ? 15 : 0);
    if (jimat.api && topeng & 1) nilai += 7;
    if (jimat.air && topeng & 2) nilai += 7;
    if (jimat.rimba && topeng & 4) nilai += 7;
    if (jimat.surya && topeng & 8) nilai += 7;
    if (jimat.telur && angka <= 3) nilai += 12;
    if (jimat.ganjil && angka % 2) nilai += 9;
    if (ctx.lemah !== null && topeng & (1 << ctx.lemah)) nilai += 6;
    return nilai;
  }

  function kaliKartu(kartu, angka, ctx) {
    let nilai = kartu.u === 'kilat' ? 2 : 0;
    if (ctx.jimat.puncak && angka >= 8) nilai += 1;
    if (ctx.jimat.genap && angka % 2 === 0) nilai += 1;
    return nilai;
  }

  const hitung = new Int8Array(12);

  /** Kombo terbaik dari angka dan warna. ciri: { kembar, urut, sewarna } untuk jimat. */
  function kenali(angka, topeng, ctx, ciri) {
    const jumlah = angka.length;
    const butuh = ctx.jimat.empat ? 4 : 5;
    const lompat = ctx.jimat.gerhana ? 2 : 1;
    hitung.fill(0);
    let terbanyak = 0;
    for (let i = 0; i < jumlah; i++) terbanyak = Math.max(terbanyak, ++hitung[angka[i]]);
    let pasang = 0;
    let tiga = 0;
    let deret = 0;
    let jalan = 0;
    let terakhir = -9;
    for (let n = 1; n <= 9; n++) {
      if (!hitung[n]) continue;
      if (hitung[n] >= 2) pasang += 1;
      if (hitung[n] >= 3) tiga += 1;
      jalan = n - terakhir <= lompat ? jalan + 1 : 1;
      terakhir = n;
      deret = Math.max(deret, jalan);
    }
    let sewarna = 0;
    for (let w = 0; w < 4; w++) {
      let sama = 0;
      for (let i = 0; i < jumlah; i++) if (topeng[i] & (1 << w)) sama += 1;
      sewarna = Math.max(sewarna, sama);
    }
    const rona = sewarna >= butuh;
    const arus = deret >= butuh;
    ciri.kembar = terbanyak >= 2;
    ciri.urut = deret >= 4;
    ciri.sewarna = rona;
    if (terbanyak >= 5) return K.mahkota;
    if (rona && arus) return K.purba;
    if (terbanyak === 4) return K.empat;
    if (tiga && pasang >= 2) return K.sarang;
    if (rona) return K.rona;
    if (arus) return K.arus;
    if (tiga) return K.taring;
    if (deret >= 4) return K.riak;
    if (pasang >= 2) return K.sayap;
    return pasang ? K.pasang : K.cakar;
  }

  /** Kekuatan sambungan dua kartu: 0, 1 (warna atau angka), 2 (keduanya). */
  function sambung(angkaA, topengA, angkaB, topengB, ctx) {
    const beda = Math.abs(angkaA - angkaB);
    return (beda <= (ctx.jimat.gerhana ? 2 : 1) ? 1 : 0) + (topengA & topengB ? 1 : 0);
  }

  const cocok = new Int8Array(25);
  const ciriSementara = {};

  /** Nilai satu isi angka: mencoba semua urutan, mengembalikan susunan terbaiknya.
      minimal: bila batas atasnya tidak melebihi ini, langsung null tanpa mencoba urutannya. */
  function nilaiAngka(kartu, angka, topeng, ctx, sisa, minimal) {
    const { jimat } = ctx;
    const jumlah = kartu.length;
    const kombo = kenali(angka, topeng, ctx, ciriSementara);
    const diulang = jimat.kitab ? ctx.kitab[kombo] || 0 : 0;
    let tenaga = KOMBO[kombo].tenaga + diulang * 20;
    let kali = KOMBO[kombo].kali + diulang * 2 + ctx.bonusKali;
    let ganda = 1;
    if (jimat.kembar && ciriSementara.kembar) kali += 3;
    if (jimat.tali && ciriSementara.urut) kali += 5;
    if (jimat.kain && ciriSementara.sewarna) kali += 5;
    if (jimat.simpan) kali += sisa;
    if (jimat.kawah) ganda *= 1.5;
    if (jimat.kaca) ganda *= 2;
    if (ctx.napas) ganda *= jimat.jantung ? 3 : 2;
    if (ctx.wajah && ctx.komboLalu === kombo) ganda *= 0.5;
    for (let i = 0; i < jumlah; i++) {
      tenaga += tenagaKartu(kartu[i], angka[i], topeng[i], ctx);
      kali += kaliKartu(kartu[i], angka[i], ctx);
      if (kartu[i].u === 'permata') ganda *= 1.5;
    }
    const ulangKepala = (jimat.gema ? 1 : 0) + (jimat.dua ? 1 : 0);
    const perSambung = jimat.sisik ? 2 : 1;
    const batas = 0.01 + (tenaga + ulangKepala * 60) * (kali + ulangKepala * 5 + (jumlah - 1) * 2 * perSambung) * ganda * (jimat.badai && jumlah === 5 ? 2 : 1);
    if (batas <= minimal) return null;
    for (let i = 0; i < jumlah; i++) {
      for (let j = 0; j < i; j++) cocok[i * 5 + j] = cocok[j * 5 + i] = sambung(angka[i], topeng[i], angka[j], topeng[j], ctx);
    }
    // Tanpa jimat kepala, urutan yang dibalik nilainya sama.
    const { maju, isi } = DATAR[jumlah];
    const banyak = ulangKepala ? isi.length : maju * jumlah;
    let terbaik = 0;
    let nilai = -1;
    let hubungan = 0;
    for (let at = 0; at < banyak; at += jumlah) {
      let kuat = 0;
      let penuh = 0;
      for (let i = at + 1; i < at + jumlah; i++) {
        const nyambung = cocok[isi[i - 1] * 5 + isi[i]];
        kuat += nyambung;
        if (nyambung) penuh += 1;
      }
      let t = tenaga;
      let k = kali + kuat * perSambung;
      let g = ganda;
      if (ulangKepala) {
        const a = isi[at];
        t += tenagaKartu(kartu[a], angka[a], topeng[a], ctx) * ulangKepala;
        k += kaliKartu(kartu[a], angka[a], ctx) * ulangKepala;
        if (jimat.dua && jumlah > 1) {
          const b = isi[at + jumlah - 1];
          t += tenagaKartu(kartu[b], angka[b], topeng[b], ctx);
          k += kaliKartu(kartu[b], angka[b], ctx);
        }
      }
      if (jimat.badai && penuh === 4) g *= 2;
      if (ctx.batu && penuh < 2) g *= 0.5;
      const total = t * k * g + kuat * 0.001;
      if (total > nilai) {
        nilai = total;
        terbaik = at;
        hubungan = penuh;
      }
    }
    return { nilai, kombo, susun: Array.from(isi.subarray(terbaik, terbaik + jumlah)), penuh: hubungan };
  }

  /** Serangan terbaik dari kartu-kartu ini: { nilai, kombo, susun, angka }. Kartu Cermin mencoba semua angka. */
  function nilaiKartu(kartu, ctx, sisa, minimal) {
    const angka = kartu.map((item) => item.n);
    const topeng = kartu.map((item) => warnaKartu(item, ctx));
    const cermin = [];
    kartu.forEach((item, index) => { if (item.u === 'cermin') cermin.push(index); });
    let terbaik = null;
    const coba = (ke) => {
      if (ke === cermin.length) {
        const hasil = nilaiAngka(kartu, angka, topeng, ctx, sisa, terbaik ? terbaik.nilai : minimal || 0);
        if (hasil && (!terbaik || hasil.nilai > terbaik.nilai)) terbaik = Object.assign(hasil, { angka: angka.slice() });
        return;
      }
      for (let n = 1; n <= 9; n++) {
        angka[cermin[ke]] = n;
        coba(ke + 1);
      }
    };
    coba(0);
    return terbaik;
  }

  /** Hitungan lengkap satu serangan beserta langkah-langkahnya, urut seperti yang ditampilkan.
      langkah: { jenis: 'kombo' | 'kartu' | 'sambung' | 'jimat' | 'ganda' | 'lemah', tenaga, kali, ... } */
  function rinci(kartu, ctx, sisa) {
    if (!kartu.length) return null;
    const { jimat } = ctx;
    const hasil = nilaiKartu(kartu, ctx, sisa);
    const urut = hasil.susun.map((index) => kartu[index]);
    const angka = hasil.susun.map((index) => hasil.angka[index]);
    const topeng = urut.map((item) => warnaKartu(item, ctx));
    const ciri = {};
    kenali(angka, topeng, ctx, ciri);
    const kombo = KOMBO[hasil.kombo];
    const langkah = [];
    let tenaga = kombo.tenaga;
    let kali = kombo.kali;
    const catat = (isi, t, k, g) => {
      tenaga += t || 0;
      kali = (kali + (k || 0)) * (g || 1);
      langkah.push(Object.assign({ tenaga, kali, plusTenaga: t || 0, plusKali: k || 0, ganda: g || 1 }, isi));
    };
    catat({ jenis: 'kombo' });
    const diulang = jimat.kitab ? ctx.kitab[hasil.kombo] || 0 : 0;
    if (diulang) catat({ jenis: 'jimat', id: 'kitab' }, diulang * 20, diulang * 2);
    const nyalakan = (index, id) => catat(
      { jenis: 'kartu', index, id },
      tenagaKartu(urut[index], angka[index], topeng[index], ctx),
      kaliKartu(urut[index], angka[index], ctx),
    );
    const sambungan = [];
    const akhir = urut.length - 1;
    for (let i = 0; i <= akhir; i++) {
      if (i) {
        const kuat = sambung(angka[i - 1], topeng[i - 1], angka[i], topeng[i], ctx);
        sambungan.push(kuat);
        if (kuat) catat({ jenis: 'sambung', index: i - 1, kuat }, 0, kuat * (jimat.sisik ? 2 : 1));
      }
      nyalakan(i);
      if (i === 0 && jimat.gema) nyalakan(0, 'gema');
      if (i === 0 && jimat.dua) nyalakan(0, 'dua');
      if (i === akhir && i > 0 && jimat.dua) nyalakan(i, 'dua');
    }
    if (jimat.kembar && ciri.kembar) catat({ jenis: 'jimat', id: 'kembar' }, 0, 3);
    if (jimat.tali && ciri.urut) catat({ jenis: 'jimat', id: 'tali' }, 0, 5);
    if (jimat.kain && ciri.sewarna) catat({ jenis: 'jimat', id: 'kain' }, 0, 5);
    if (jimat.simpan && sisa) catat({ jenis: 'jimat', id: 'simpan' }, 0, sisa);
    for (const [id, isi] of Object.entries(ctx.bonus)) if (isi) catat({ jenis: 'jimat', id }, 0, isi);
    const penuh = sambungan.filter(Boolean).length;
    urut.forEach((item, index) => { if (item.u === 'permata') catat({ jenis: 'ganda', index, id: 'permata' }, 0, 0, 1.5); });
    if (jimat.kawah) catat({ jenis: 'ganda', id: 'kawah' }, 0, 0, 1.5);
    if (jimat.kaca) catat({ jenis: 'ganda', id: 'kaca' }, 0, 0, 2);
    if (jimat.badai && penuh === 4) catat({ jenis: 'ganda', id: 'badai' }, 0, 0, 2);
    if (ctx.napas) catat({ jenis: 'ganda', id: 'napas' }, 0, 0, jimat.jantung ? 3 : 2);
    if (ctx.batu && penuh < 2) catat({ jenis: 'lemah', id: 'batu' }, 0, 0, 0.5);
    if (ctx.wajah && ctx.komboLalu === hasil.kombo) catat({ jenis: 'lemah', id: 'wajah' }, 0, 0, 0.5);
    return { kombo: hasil.kombo, nama: kombo.nama, urut, angka, sambungan, penuh, langkah, tenaga, kali, total: Math.max(1, Math.round(tenaga * kali)) };
  }

  /* ---------- 50 penjaga ----------
     jenis: gambar penjaga. pola: niat bergiliran. sifat: lihat SIFAT. */

  const SIFAT = {
    batu: { nama: 'Kulit batu', teks: 'Serangan di bawah 2 Sambung hanya setengah' },
    wajah: { nama: 'Hafal gerakan', teks: 'Kombo yang sama dua kali berturut hanya setengah' },
    belit: { nama: 'Belitan', teks: 'Tiap giliran mengikat kartumu' },
    amuk: { nama: 'Amuk rimba', teks: 'Di bawah separuh nyawa, mencakar dua kali' },
    lahar: { nama: 'Kulit lahar', teks: 'Kebal satu warna, berganti tiap giliran' },
    purnama: { nama: 'Tiga rupa', teks: 'Wujudnya berubah: kebal warna, belitan, lalu hafal gerakan' },
  };

  const BABAK = [
    { nama: 'Rimba Jati', tema: 'rimba' },
    { nama: 'Kawah Bara', tema: 'kawah' },
    { nama: 'Samudra Karang', tema: 'samudra' },
    { nama: 'Candi Kabut', tema: 'candi' },
    { nama: 'Langit Naga', tema: 'langit' },
  ];

  /* s serang, S siaga lalu hantam, z zirah, b bisa, k kutuk, p pulih, c curi energi */
  const PENJAGA = [
    // nama, jenis, rona gambar, pola, sifat, tujuan
    ['Kumbang Penjaga', 'kumbang', 95, 's', {}, 'Pilih sampai 5 kartu yang cocok, lalu tekan Serang.'],
    ['Kera Usil', 'kera', 28, 'ss', { lemah: 0 }, 'Dia lemah pada Api. Kartu merah memberi Tenaga lebih.'],
    ['Kumbang Bara', 'kumbang', 12, 'ssS', { lemah: 1 }, 'Saat dia siaga, pakai Tahan untuk menangkis hantaman.'],
    ['Kera Penabuh', 'kera', 200, 'sSs', { lemah: 3 }, 'Kartu Ukiran Bara masuk ke dekmu: +15 Tenaga.'],
    ['Kumbang Zamrud', 'kumbang', 150, 'zss', { lemah: 0 }, 'Zirahnya menyerap serangan. Hancurkan dengan kombo besar.'],
    ['Kera Bertopeng', 'kera', 330, 'szS', { lemah: 2 }, 'Kumpulkan Energi, lalu lepaskan Napas Naga.'],
    ['Kumbang Tanduk Tiga', 'kumbang', 265, 'sSz', { lemah: 1 }, 'Hantamannya keras. Atur kapan menyerang dan bertahan.'],
    ['Kera Berbisa', 'kera', 110, 'bss', { lemah: 3 }, 'Bisanya menembus perisai. Selesaikan dengan cepat.'],
    ['Kumbang Raja', 'kumbang', 45, 'zsSb', { batu: true }, 'Kulitnya batu. Buat minimal 2 Sambung.'],
    ['Raja Rimba', 'harimau', 30, 'ssS', { bos: 'amuk' }, 'Bos: di bawah separuh nyawa dia mencakar dua kali.'],

    ['Kadal Arang', 'kadal', 15, 'ssz', { lemah: 1 }, 'Babak baru: kamu memilih jimat sejak awal duel.'],
    ['Golem Kerak', 'golem', 18, 'zsS', { batu: true }, 'Kartu Ukiran Kilat masuk ke dekmu: +2 Kali.'],
    ['Kadal Lidah Api', 'kadal', 350, 'sbs', { kebal: 0 }, 'Kebal Api. Kartu merah tidak memberi Tenaga.'],
    ['Golem Rantai', 'golem', 40, 'ksS', { lemah: 1 }, 'Kutukannya mengikat 2 kartu selama satu giliran.'],
    ['Kadal Belerang', 'kadal', 55, 'bsk', { lemah: 2 }, 'Bisa dan kutukan bergantian. Jangan menunda.'],
    ['Golem Obsidian', 'golem', 280, 'zSs', { kebal: 3 }, 'Kebal Surya. Ubah warna kartumu dengan Rona.'],
    ['Kadal Berpilin', 'kadal', 130, 'sks', { lemah: 0 }, 'Kartu Ukiran Pelangi masuk ke dekmu: cocok semua warna.'],
    ['Golem Magma', 'golem', 8, 'spS', { batu: true }, 'Dia bisa memulihkan diri. Serang lebih keras.'],
    ['Kadal Mahkota', 'kadal', 45, 'skSb', { kebal: 1 }, 'Kebal Air dan licik. Simpan perisai untuk hantaman.'],
    ['Ratu Lahar', 'lahar', 14, 'sSzs', { bos: 'lahar' }, 'Bos: kebal satu warna yang berganti tiap giliran.'],

    ['Kepiting Karang', 'kepiting', 12, 'zss', { lemah: 3 }, 'Babak baru: lebih banyak jimat, ledakan lebih besar.'],
    ['Ubur Lentera', 'ubur', 190, 'sbc', { lemah: 0 }, 'Dia mencuri Energi. Pakai sebelum hilang.'],
    ['Kepiting Capit Baja', 'kepiting', 215, 'sSz', { batu: true }, 'Kartu Ukiran Permata masuk ke dekmu: Kali x1,5.'],
    ['Ubur Racun', 'ubur', 290, 'bsb', { kebal: 2 }, 'Kebal Rimba dan penuh bisa. Buru-buru lebih baik.'],
    ['Kepiting Harta', 'kepiting', 48, 'szp', { lemah: 1 }, 'Zirah dan pulih bergantian. Kumpulkan satu ledakan.'],
    ['Ubur Badai', 'ubur', 235, 'csS', { lemah: 2 }, 'Hantaman petir datang tiap tiga giliran.'],
    ['Kepiting Purba', 'kepiting', 340, 'kzS', { batu: true }, 'Kutukan, zirah, lalu hantaman. Baca niatnya.'],
    ['Ubur Kaca', 'ubur', 165, 'sbks', { belit: 1, lemah: 3 }, 'Tentakelnya mengikat 1 kartu tiap giliran.'],
    ['Kepiting Panglima', 'kepiting', 0, 'sSsz', { kebal: 0 }, 'Kebal Api. Penjaga terakhir sebelum palung.'],
    ['Gurita Palung', 'gurita', 285, 'sSbs', { bos: 'belit' }, 'Bos: mengikat 2 kartu tiap giliran.'],

    ['Topeng Tertawa', 'topeng', 40, 'sks', { lemah: 1 }, 'Babak baru: mulai duel dengan dua jimat.'],
    ['Arca Gerbang', 'arca', 210, 'zsS', { batu: true }, 'Batu tua yang sabar. Jaga Sambungmu.'],
    ['Topeng Menangis', 'topeng', 205, 'bsc', { kebal: 1 }, 'Kartu Ukiran Cermin masuk ke dekmu: jadi angka apa saja.'],
    ['Arca Lumut', 'arca', 120, 'spS', { lemah: 0 }, 'Lumut memulihkannya. Api adalah jawabannya.'],
    ['Topeng Dua Wajah', 'topeng', 320, 'skS', { wajah: true }, 'Dia hafal gerakanmu. Ganti kombo tiap giliran.'],
    ['Arca Berlengan', 'arca', 30, 'ssS', { batu: true }, 'Serangannya bertubi. Selingi dengan Tahan.'],
    ['Topeng Bayang', 'topeng', 265, 'kbs', { belit: 1, kebal: 3 }, 'Kebal Surya, dan bayangannya mengikat kartu.'],
    ['Arca Emas', 'arca', 46, 'zzS', { lemah: 2 }, 'Zirah berlapis. Simpan Napas Naga untuk saat tepat.'],
    ['Topeng Raja', 'topeng', 0, 'sSkb', { wajah: true }, 'Raja topeng hafal semuanya. Bervariasilah.'],
    ['Arca Seribu', 'seribu', 45, 'sSzk', { bos: 'wajah' }, 'Bos: kombo yang diulang hanya setengah kuat.'],

    ['Elang Petir', 'elang', 210, 'ssS', { lemah: 2 }, 'Babak akhir: lima jimat dalam satu duel.'],
    ['Ular Awan', 'ular', 200, 'sbz', { kebal: 1 }, 'Kebal Air. Awan melindunginya.'],
    ['Elang Fajar', 'elang', 20, 'sSc', { lemah: 1 }, 'Mencuri Energi sebelum menukik.'],
    ['Ular Pelangi', 'ular', 300, 'skp', { wajah: true }, 'Berganti warna dan hafal gerakanmu.'],
    ['Elang Badai', 'elang', 245, 'Sss', { batu: true }, 'Membuka duel dengan hantaman. Bersiaplah.'],
    ['Ular Kristal', 'ular', 170, 'zbS', { belit: 1, lemah: 0 }, 'Tubuh kristalnya mengikat satu kartu.'],
    ['Elang Mahkota', 'elang', 46, 'sSkc', { kebal: 3 }, 'Kebal Surya. Raja udara tidak kenal lelah.'],
    ['Ular Gerhana', 'ular', 275, 'bkS', { wajah: true, belit: 1 }, 'Hafal gerakan dan mengikat kartu.'],
    ['Pengawal Purnama', 'elang', 0, 'sSzb', { batu: true, kebal: 0 }, 'Kebal Api dan sekeras batu. Satu langkah lagi.'],
    ['Naga Purnama', 'naga', 50, 'sSsb', { bos: 'purnama' }, 'Bos terakhir: tiga rupa, tiga aturan.'],
  ];

  // Nyawa penjaga, kekuatan serang, dan patokan giliran per level. Disetel dari simulasi di tests/dek-naga.js.
  const DARAH = [
    4950, 5550, 4700, 4900, 6150, 5300, 5600, 8250, 5400, 8700,
    8750, 7000, 10400, 8450, 12250, 6400, 13300, 10300, 8550, 13400,
    16100, 15750, 11950, 16600, 16500, 23400, 12250, 18050, 15150, 11600,
    27950, 18200, 23850, 39350, 23800, 28000, 25350, 28900, 30450, 34800,
    40200, 32200, 42450, 31750, 35950, 40050, 30350, 30150, 33850, 38150,
  ];
  const SERANG = [
    6.5, 6.2, 11.8, 12.9, 11.3, 16.6, 16.3, 8.8, 18.9, 11.3,
    8.5, 17.6, 8.4, 13.7, 9.7, 20.5, 6.7, 13.7, 15.4, 13.1,
    9.6, 6.2, 15.8, 5.5, 10.2, 11.3, 19.3, 8, 13.1, 11.7,
    6.1, 16, 5.2, 6.6, 11.9, 9.1, 5, 19.2, 9.8, 11.4,
    8.3, 5.8, 10.2, 7.2, 12.4, 14.6, 11, 8.4, 11.4, 10.3,
  ];
  const PATOKAN = [
    8, 8, 8, 8, 8, 8, 8, 8, 8, 8,
    8, 8, 10, 8, 10, 8, 9, 8, 8, 12,
    9, 10, 9, 10, 10, 10, 9, 10, 10, 10,
    11, 9, 10, 10, 11, 11, 10, 12, 13, 15,
    11, 11, 15, 13, 12, 15, 13, 11, 12, 11,
  ];

  const campaign = PENJAGA.map(([name, jenis, rona, pola, sifat, goal], index) => {
    const level = index + 1;
    const babak = Math.floor(index / 10);
    const bos = level % 10 === 0;
    const jimat = babak === 0 ? (bos ? [0.75, 0.5, 0.25] : level < 3 ? [0.6] : [0.7, 0.35])
      : babak === 1 ? (bos ? [1, 0.75, 0.5, 0.25] : [1, 0.66, 0.33])
        : babak === 2 ? [1, 0.75, 0.5, 0.25]
          : babak === 3 ? (bos ? [1, 1, 0.75, 0.5, 0.25] : [1, 1, 0.66, 0.33])
            : bos ? [1, 1, 0.8, 0.6, 0.4, 0.2] : [1, 1, 0.75, 0.5, 0.25];
    const ukiran = {};
    if (level >= 4) ukiran.bara = 3 + Math.floor(level / 15);
    if (level >= 12) ukiran.kilat = 2 + Math.floor(level / 20);
    if (level >= 17) ukiran.pelangi = 2 + Math.floor(level / 30);
    if (level >= 23) ukiran.permata = 1 + Math.floor(level / 25);
    if (level >= 33) ukiran.cermin = level >= 45 ? 2 : 1;
    return { level, name, goal, babak, bos, jenis, rona, pola, sifat, jimat, ukiran, nyawa: DARAH[index], serang: SERANG[index], patokan: PATOKAN[index] };
  });

  /** Yang pertama kali terbuka di level ini, untuk pemberitahuan. */
  const baruDi = (level) => ({
    jimat: Object.keys(JIMAT).filter((id) => JIMAT[id].dari === level),
    ukiran: Object.keys(UKIRAN).filter((id) => UKIRAN[id].dari === level),
  });

  /* ---------- Duel ---------- */

  /** Satu duel. Semua aksi langsung mengubah keadaan dan mengembalikan kejadian untuk digambar antarmuka.
      fase: 'jimat' (memilih 1 dari 3), 'pilih' (giliran pemain), 'musuh' (menunggu musuh()), 'tamat' */
  function buatDuel(def, acakDek) {
    let nomor = 0;
    const dek = [];
    for (let w = 0; w < 4; w++) for (let n = 1; n <= 9; n++) dek.push({ id: nomor++, w, n, u: '', kunci: 0 });
    if (!acakDek) kocok(dek);
    let at = 0;
    for (const [id, banyak] of Object.entries(def.ukiran)) for (let i = 0; i < banyak; i++) dek[at++].u = id;
    kocok(dek, acakDek && acakDek(0));

    const duel = {
      def,
      fase: 'jimat',
      giliran: 0,
      nyawa: def.tanding ? def.nyawa : NYAWA,
      perisai: 0,
      energi: 1,
      buang: 3,
      racun: 0,
      napas: false,
      jimat: {}, // id: urutan didapat
      tangan: [],
      dek,
      kocokKe: 0,
      bekas: [],
      kitab: {},
      beruntun: 0,
      bonusPayung: 0,
      bonusKantong: 0,
      komboLalu: -1,
      musuh: { nyawa: def.nyawa, penuh: def.nyawa, zirah: 0, niat: null, berikut: null, langkah: 0, siaga: false, kebal: def.sifat.kebal === undefined ? null : def.sifat.kebal, rupa: 0 },
      tawaran: null,
      menang: null,
      bintang: 0,
      skorSambung: 0,
      seranganTerbesar: 0,
      komboTerbaik: -1,
    };
    const { musuh } = duel;
    const ambang = def.jimat.slice();
    const bos = def.sifat.bos;

    duel.ctx = () => {
      const { jimat } = duel;
      const bonus = {
        tambur: jimat.tambur ? duel.beruntun : 0,
        payung: jimat.payung ? duel.bonusPayung : 0,
        kantong: jimat.kantong ? duel.bonusKantong : 0,
      };
      return {
        jimat,
        kebal: musuh.kebal,
        lemah: def.sifat.lemah === undefined ? null : def.sifat.lemah,
        batu: Boolean(def.sifat.batu),
        wajah: Boolean(def.sifat.wajah) || bos === 'wajah' || (bos === 'purnama' && musuh.rupa === 2),
        komboLalu: duel.komboLalu,
        napas: duel.napas,
        kitab: duel.kitab,
        bonus,
        bonusKali: bonus.tambur + bonus.payung + bonus.kantong,
      };
    };

    /** Kartu terpilih menurut id. Yang terikat atau tidak ada di tangan diabaikan. */
    const ambil = (ids) => duel.tangan.filter((kartu) => ids.includes(kartu.id) && !kartu.kunci).slice(0, PILIH);

    duel.ramal = (ids) => rinci(ambil(ids), duel.ctx(), duel.tangan.length - Math.min(PILIH, ids.length));
    const skalaPerisai = def.tanding ? 20 : 1;
    duel.nilaiTahan = (ids) => {
      const nilai = ambil(ids).reduce((sum, kartu) => sum + (kartu.u === 'cermin' ? 9 : kartu.n), 0);
      return def.tanding ? Math.min(nilai * skalaPerisai, PERISAI * skalaPerisai - duel.perisai)
        : Math.round(nilai * (duel.jimat.payung ? 1.5 : 1));
    };

    function tarik() {
      const baru = [];
      while (duel.tangan.length < TANGAN) {
        if (!duel.dek.length) {
          if (!duel.bekas.length) break;
          duel.dek = kocok(duel.bekas, acakDek && acakDek(++duel.kocokKe));
          duel.bekas = [];
        }
        const kartu = duel.dek.pop();
        kartu.kunci = 0;
        duel.tangan.push(kartu);
        baru.push(kartu);
      }
      return baru;
    }

    function lepas(kartu) {
      duel.tangan = duel.tangan.filter((item) => !kartu.includes(item));
      duel.bekas.push(...kartu);
    }

    function ikat(banyak) {
      const bebas = kocok(duel.tangan.filter((kartu) => !kartu.kunci));
      const kena = bebas.slice(0, banyak);
      for (const kartu of kena) kartu.kunci = 1;
      return kena;
    }

    const murka = () => 1 + Math.max(0, duel.giliran - GILIRAN_MURKA) * 0.25;

    function buatNiat() {
      if (musuh.siaga) {
        musuh.siaga = false;
        return { jenis: 'hantam', nilai: Math.round(def.serang * 2.3 * murka()), kali: 1 };
      }
      const huruf = def.pola[musuh.langkah++ % def.pola.length];
      const pukul = () => {
        const dua = bos === 'amuk' && musuh.nyawa < musuh.penuh / 2;
        return { jenis: 'serang', nilai: Math.round(def.serang * (0.9 + Math.random() * 0.2) * (dua ? 0.62 : 1) * murka()), kali: dua ? 2 : 1 };
      };
      switch (huruf) {
        case 'S': musuh.siaga = true; return { jenis: 'siaga', nilai: 0, kali: 1 };
        case 'z': return { jenis: 'zirah', nilai: Math.round(musuh.penuh * 0.07), kali: 1 };
        case 'b': return { jenis: 'bisa', nilai: 2 + Math.floor(def.level / 16), kali: 1 };
        case 'k': return { jenis: 'kutuk', nilai: 2, kali: 1, serang: Math.round(def.serang * 0.5 * murka()) };
        case 'p': return { jenis: 'pulih', nilai: Math.round(musuh.penuh * 0.06), kali: 1, serang: Math.round(def.serang * 0.5 * murka()) };
        case 'c': return { jenis: 'curi', nilai: 2, kali: 1, serang: Math.round(def.serang * 0.7 * murka()) };
        default: return pukul();
      }
    }

    function tawarkan() {
      const boleh = kocok(Object.keys(JIMAT).filter((id) => !duel.jimat[id] && JIMAT[id].dari <= def.level));
      // Jimat yang baru terbuka di level ini selalu muncul lebih dulu.
      boleh.sort((a, b) => (JIMAT[b].dari === def.level ? 1 : 0) - (JIMAT[a].dari === def.level ? 1 : 0));
      const pilih = boleh.slice(0, 3);
      duel.tawaran = pilih;
      duel.fase = 'jimat';
      return pilih;
    }

    /** Jimat berikutnya bila nyawa penjaga sudah melewati ambangnya. */
    function cekJimat() {
      if (ambang.length && musuh.nyawa / musuh.penuh <= ambang[0] && musuh.nyawa > 0) {
        ambang.shift();
        // Ledakan besar bisa melewati beberapa ambang: jimatnya tetap didapat satu per satu.
        return Boolean(tawarkan().length);
      }
      return false;
    }

    function rupaBos() {
      if (bos === 'lahar' || (bos === 'purnama' && musuh.rupa === 0)) musuh.kebal = (musuh.kebal === null ? acak(4) : (musuh.kebal + 1 + acak(3)) % 4);
      else if (bos === 'purnama') musuh.kebal = null;
    }

    /** Awal giliran pemain: tarik kartu, belitan, niat baru. */
    function giliranBaru() {
      duel.giliran += 1;
      if (duel.giliran > 1) {
        duel.buang = Math.min(BUANG, duel.buang + 1);
        duel.energi = Math.min(ENERGI, duel.energi + 1);
      }
      for (const kartu of duel.tangan) kartu.kunci = 0;
      const baru = tarik();
      if (def.tanding) {
        duel.fase = 'pilih';
        return { jenis: 'giliran', baru, terikat: [] };
      }
      rupaBos();
      const banyak = (duel.kutukan || 0) + (def.sifat.belit || 0) + (bos === 'belit' || (bos === 'purnama' && musuh.rupa === 1) ? 2 : 0);
      duel.kutukan = 0;
      const terikat = banyak ? ikat(Math.min(3, banyak)) : [];
      musuh.niat = musuh.berikut || buatNiat();
      musuh.berikut = buatNiat();
      duel.fase = 'pilih';
      return { jenis: 'giliran', baru, terikat };
    }

    function tamat(menang) {
      duel.fase = 'tamat';
      duel.menang = menang;
      if (menang && !def.tanding) duel.bintang = 1 + (duel.nyawa >= NYAWA / 2 ? 1 : 0) + (duel.giliran <= def.patokan ? 1 : 0);
    }

    /** Skor sementara mengikuti nyawa penjaga yang terkikis, lalu bonus akhir. 200 skor = 1 gold. */
    duel.skor = () => {
      if (def.tanding) return 0;
      const kikis = 1800 * (1 - Math.max(0, musuh.nyawa) / musuh.penuh);
      let skor = kikis + Math.min(800, duel.skorSambung);
      if (duel.menang) skor += 500 + def.level * 24 + (duel.nyawa / NYAWA) * 700 + (duel.bintang - 1) * 500;
      return Math.round(skor);
    };

    /* Aksi pemain */

    duel.mulai = () => {
      const kejadian = giliranBaru();
      if (!cekJimat()) duel.fase = 'pilih';
      return kejadian;
    };

    duel.ambilJimat = (id) => {
      if (duel.fase !== 'jimat' || !duel.tawaran || !duel.tawaran.includes(id)) return null;
      duel.jimat[id] = Object.keys(duel.jimat).length + 1;
      duel.tawaran = null;
      if (cekJimat()) return { jenis: 'jimat', id };
      duel.fase = duel.sudahSerang ? 'musuh' : 'pilih';
      return { jenis: 'jimat', id };
    };

    duel.serang = (ids) => {
      if (duel.fase !== 'pilih') return null;
      const kartu = ambil(ids);
      if (!kartu.length) return null;
      const hasil = rinci(kartu, duel.ctx(), duel.tangan.length - kartu.length);
      lepas(kartu);
      const zirah = Math.min(musuh.zirah, hasil.total);
      musuh.zirah -= zirah;
      const kena = Math.min(musuh.nyawa, hasil.total - zirah);
      const sebelum = musuh.nyawa;
      musuh.nyawa -= kena;
      let pulih = 0;
      if (duel.jimat.haus && hasil.penuh >= 3) {
        pulih = Math.min(5, NYAWA - duel.nyawa);
        duel.nyawa += pulih;
      }
      if (duel.jimat.kaca) duel.nyawa = Math.max(1, duel.nyawa - 3);
      if (duel.napas) duel.energi -= BIAYA_NAPAS;
      if (hasil.penuh >= 3) duel.energi = Math.min(ENERGI, duel.energi + 1);
      duel.napas = false;
      duel.beruntun += 1;
      duel.bonusPayung = 0;
      duel.bonusKantong = 0;
      duel.kitab[hasil.kombo] = (duel.kitab[hasil.kombo] || 0) + 1;
      duel.komboLalu = hasil.kombo;
      duel.skorSambung += hasil.penuh * 18;
      duel.seranganTerbesar = Math.max(duel.seranganTerbesar, hasil.total);
      duel.komboTerbaik = Math.max(duel.komboTerbaik, hasil.kombo);
      duel.fase = 'musuh';
      duel.sudahSerang = true;
      let rupa = false;
      if (bos === 'purnama') {
        const baru = musuh.nyawa <= musuh.penuh / 3 ? 2 : musuh.nyawa <= (musuh.penuh * 2) / 3 ? 1 : 0;
        rupa = baru !== musuh.rupa;
        musuh.rupa = baru;
      } else if (bos === 'amuk' && sebelum >= musuh.penuh / 2 && musuh.nyawa < musuh.penuh / 2) rupa = true;
      if (musuh.nyawa <= 0) tamat(true);
      else cekJimat();
      return { jenis: 'serang', hasil, zirah, kena, pulih, rupa, mati: duel.fase === 'tamat' };
    };

    duel.tahan = (ids) => {
      if (duel.fase !== 'pilih') return null;
      const kartu = ambil(ids);
      if (!kartu.length) return null;
      const nilai = duel.nilaiTahan(ids);
      lepas(kartu);
      duel.perisai = Math.min(PERISAI * skalaPerisai, duel.perisai + nilai);
      duel.energi = Math.min(ENERGI, duel.energi + 2);
      duel.beruntun = 0;
      duel.napas = false;
      if (duel.jimat.payung) duel.bonusPayung = 4;
      duel.fase = 'musuh';
      duel.sudahSerang = true;
      return { jenis: 'tahan', kartu, nilai };
    };

    duel.buangKartu = (ids) => {
      const kartu = ambil(ids);
      if (duel.fase !== 'pilih' || duel.buang < 1 || !kartu.length) return null;
      duel.buang -= 1;
      if (duel.jimat.kantong) duel.bonusKantong += 2;
      lepas(kartu);
      return { jenis: 'buang', kartu, baru: tarik() };
    };

    /** Warna tujuan Rona: warna yang paling banyak di antara kartu terpilih, atau null bila tidak ada gunanya. */
    duel.tujuanRona = (ids) => {
      const kartu = ambil(ids);
      const banyak = [0, 0, 0, 0];
      for (const item of kartu) if (item.u !== 'pelangi') banyak[item.w] += 1;
      const w = banyak.indexOf(Math.max(...banyak));
      return kartu.length > 1 && kartu.some((item) => item.w !== w && item.u !== 'pelangi') ? w : null;
    };

    duel.rona = (ids) => {
      const w = duel.tujuanRona(ids);
      if (duel.fase !== 'pilih' || duel.energi < BIAYA_RONA + (duel.napas ? BIAYA_NAPAS : 0) || w === null) return null;
      duel.energi -= BIAYA_RONA;
      const kartu = ambil(ids).filter((item) => item.w !== w && item.u !== 'pelangi');
      for (const item of kartu) item.w = w;
      return { jenis: 'rona', w, kartu };
    };

    duel.napasNaga = () => {
      if (duel.fase !== 'pilih' || (!duel.napas && duel.energi < BIAYA_NAPAS)) return null;
      duel.napas = !duel.napas;
      return { jenis: 'napas', aktif: duel.napas };
    };

    /** Giliran penjaga. Mengembalikan daftar kejadian, yang terakhir giliran baru (bila duel belum selesai). */
    duel.giliranMusuh = () => {
      if (duel.fase !== 'musuh') return [];
      const { niat } = musuh;
      const kejadian = [];
      duel.sudahSerang = false;
      musuh.zirah = Math.round(musuh.zirah * 0.5);
      const pukul = (nilai) => {
        const tertahan = Math.min(duel.perisai, nilai);
        duel.perisai -= tertahan;
        const kena = Math.min(duel.nyawa, nilai - tertahan);
        duel.nyawa -= kena;
        kejadian.push({ jenis: 'pukul', nilai, tertahan, kena, berat: niat.jenis === 'hantam' });
      };
      if (duel.racun > 0) {
        const kena = Math.min(duel.nyawa, duel.racun);
        duel.nyawa -= kena;
        kejadian.push({ jenis: 'racun', kena });
        duel.racun = Math.max(0, duel.racun - 1);
      }
      if (duel.nyawa > 0) {
        if (niat.jenis === 'serang' || niat.jenis === 'hantam') for (let i = 0; i < niat.kali && duel.nyawa > 0; i++) pukul(niat.nilai);
        else if (niat.jenis === 'siaga') kejadian.push({ jenis: 'siaga' });
        else if (niat.jenis === 'zirah') {
          musuh.zirah += niat.nilai;
          kejadian.push({ jenis: 'zirah', nilai: niat.nilai });
        } else if (niat.jenis === 'bisa') {
          duel.racun = Math.min(9, duel.racun + niat.nilai);
          kejadian.push({ jenis: 'bisa', nilai: niat.nilai });
        } else {
          if (niat.jenis === 'kutuk') duel.kutukan = niat.nilai;
          else if (niat.jenis === 'pulih') {
            const nilai = Math.min(niat.nilai, musuh.penuh - musuh.nyawa);
            musuh.nyawa += nilai;
            kejadian.push({ jenis: 'pulih', nilai });
          } else {
            const nilai = Math.min(niat.nilai, duel.energi);
            duel.energi -= nilai;
            kejadian.push({ jenis: 'curi', nilai });
          }
          if (niat.jenis === 'kutuk') kejadian.push({ jenis: 'kutuk' });
          pukul(niat.serang);
        }
      }
      if (duel.nyawa <= 0) tamat(false);
      else kejadian.push(giliranBaru());
      return kejadian;
    };

    return duel;
  }

  /* ---------- Saran, dipakai petunjuk pemula, AI, dan uji ---------- */

  const HIMPUNAN = { 5: [] };
  for (let bit = 0; bit < 256; bit++) {
    const isi = [];
    for (let i = 0; i < 8; i++) if (bit & (1 << i)) isi.push(i);
    if (isi.length <= PILIH) (HIMPUNAN[isi.length] = HIMPUNAN[isi.length] || []).push(isi);
  }

  /** Serangan terkuat dari tangan: { ids, nilai, kombo }. coba: peluang satu himpunan ikut dinilai (1 = semua). */
  function saranSerang(duel, coba, rand) {
    const bebas = duel.tangan.filter((kartu) => !kartu.kunci);
    const banyak = Math.min(PILIH, bebas.length);
    const ctx = duel.ctx();
    let terbaik = null;
    for (const isi of HIMPUNAN[banyak] || []) {
      if (isi[isi.length - 1] >= bebas.length) continue;
      if (terbaik && coba < 1 && rand() > coba) continue;
      const kartu = isi.map((index) => bebas[index]);
      const hasil = nilaiKartu(kartu, ctx, duel.tangan.length - banyak, terbaik ? terbaik.nilai : 0);
      if (!hasil) continue;
      if (!terbaik || hasil.nilai > terbaik.nilai) terbaik = { ids: kartu.map((item) => item.id), nilai: hasil.nilai, kombo: hasil.kombo };
    }
    return terbaik;
  }

  /** Kartu yang sebaiknya dibuang: di luar kelompok warna atau angka yang paling menjanjikan. */
  function saranBuang(duel) {
    const bebas = duel.tangan.filter((kartu) => !kartu.kunci);
    const ctx = duel.ctx();
    let simpan = [];
    for (let w = 0; w < 4; w++) {
      const sewarna = bebas.filter((kartu) => warnaKartu(kartu, ctx) & (1 << w));
      if (sewarna.length > simpan.length) simpan = sewarna;
    }
    if (simpan.length < 4) {
      const banyak = {};
      for (const kartu of bebas) banyak[kartu.n] = (banyak[kartu.n] || 0) + 1;
      simpan = bebas.filter((kartu) => banyak[kartu.n] > 1 || kartu.u);
    }
    return bebas.filter((kartu) => !simpan.includes(kartu)).slice(0, PILIH).map((kartu) => kartu.id);
  }

  /** Kartu untuk Tahan: angka terbesar, secukupnya untuk menutup serangan yang datang. */
  function saranTahan(duel, butuh) {
    const bebas = duel.tangan.filter((kartu) => !kartu.kunci).sort((a, b) => b.n - a.n);
    const ids = [];
    for (const kartu of bebas) {
      if (ids.length === PILIH || (ids.length && duel.nilaiTahan(ids) >= butuh)) break;
      ids.push(kartu.id);
    }
    return ids;
  }

  const ancaman = (niat) => (niat.jenis === 'serang' || niat.jenis === 'hantam' ? niat.nilai * niat.kali : niat.serang || 0);

  /** Pilihan pemain yang wajar: { aksi: 'serang' | 'tahan' | 'buang' | 'napas', ids }. mahir 0..1. */
  function putuskan(duel, mahir, rand) {
    const { musuh } = duel;
    const serang = saranSerang(duel, mahir >= 0.9 ? 1 : 0.05 + mahir * mahir * 0.9, rand);
    const datang = musuh.niat ? ancaman(musuh.niat) + duel.racun - duel.perisai : 0;
    const mati = serang && Math.round(serang.nilai) >= musuh.nyawa + musuh.zirah;
    const bahaya = musuh.niat && (datang >= duel.nyawa || (musuh.niat.jenis === 'hantam' && datang > 18) || (duel.nyawa < NYAWA * 0.4 && datang > 9));
    if (!serang) return { aksi: 'lewat', ids: [] };
    if (!mati && bahaya && rand() < 0.25 + mahir) return { aksi: 'tahan', ids: saranTahan(duel, ancaman(musuh.niat) - duel.perisai) };
    if (!mati && duel.buang > 0 && serang.kombo < K.rona && rand() < mahir * 1.05) {
      const ids = saranBuang(duel);
      if (ids.length) return { aksi: 'buang', ids };
    }
    if (!mati && !duel.napas && duel.energi >= BIAYA_NAPAS && serang.kombo >= K.arus && rand() < mahir * 1.1) return { aksi: 'napas', ids: [] };
    return { aksi: 'serang', ids: serang.ids };
  }

  /** Jimat yang paling menambah nilai serangan pada beberapa tangan contoh. */
  function saranJimat(duel, mahir, rand) {
    if (rand() > mahir + 0.1) return duel.tawaran[Math.floor(rand() * duel.tawaran.length)];
    const semua = [...duel.tangan, ...duel.dek, ...duel.bekas];
    const contoh = [];
    for (let i = 0; i < 4; i++) contoh.push(Array.from({ length: 6 }, () => semua[Math.floor(rand() * semua.length)]));
    let terbaik = null;
    for (const id of duel.tawaran) {
      const ctx = duel.ctx();
      ctx.jimat = Object.assign({}, duel.jimat, { [id]: 1 });
      if (id === 'tambur') ctx.bonusKali += 3;
      if (id === 'payung' || id === 'kantong') ctx.bonusKali += 2;
      if (id === 'jantung') ctx.bonusKali += 3;
      let nilai = id === 'haus' ? 60 : 0;
      for (const tangan of contoh) {
        let besar = 0;
        for (const isi of HIMPUNAN[5]) {
          if (isi[4] >= 6) continue;
          const hasil = nilaiKartu(isi.map((index) => tangan[index]), ctx, 3, besar);
          if (hasil) besar = Math.max(besar, hasil.nilai);
        }
        nilai += besar;
      }
      if (!terbaik || nilai > terbaik.nilai) terbaik = { id, nilai };
    }
    return terbaik.id;
  }

  /* Dua pemain dengan aturan kartu yang sama. Masing-masing punya urutan kocok
     sendiri, sehingga waktu animasi, urutan layar, dan pilihan AI tidak mengubah dek. */
  function buatTanding({ seed, first, skill, randomFrom, publish }) {
    const def = {
      tanding: true, name: publish ? 'Naga teman' : 'Naga AI', jenis: 'naga', rona: 350,
      babak: 4, nyawa: 4800, sifat: {}, ukiran: {}, jimat: [],
    };
    const pemain = (sisi) => buatDuel(def, (ke) => randomFrom((seed + sisi + ke * 2) >>> 0));
    const aku = pemain(first ? 0 : 1);
    const lawan = pemain(first ? 1 : 0);
    aku.mulai();
    lawan.mulai();
    (first ? lawan : aku).fase = 'musuh';
    let giliran = 1;
    let langkah = [];
    let balasan = null;

    function ganti(dari, ke) {
      const pembuka = giliran++ === 1;
      ke.nyawa = dari.musuh.nyawa;
      ke.perisai = dari.musuh.zirah;
      ke.musuh.nyawa = dari.nyawa;
      ke.musuh.zirah = dari.perisai;
      if (ke.nyawa === 0) {
        ke.fase = 'tamat';
        ke.menang = false;
        return null;
      }
      if (!pembuka) return ke.mulai();
      ke.fase = 'pilih'; // Tangan pertama sudah dibagikan kepada keduanya.
      return { jenis: 'giliran', baru: [], terikat: [] };
    }

    function main(p, aksi, ids) {
      if (aksi === 'napas') return p.napasNaga();
      if (!ids.length || ids.length > PILIH || new Set(ids).size !== ids.length ||
          !ids.every((id) => p.tangan.some((k) => k.id === id && !k.kunci))) return null;
      if (aksi === 'buang') return p.buangKartu(ids);
      if (aksi === 'rona') return p.rona(ids);
      if (aksi === 'serang') return p.serang(ids);
      if (aksi === 'tahan') return p.tahan(ids);
      return null;
    }

    // Satu paket lengkap saat Serang/Tahan. Masker menunjuk posisi kartu dalam
    // tangan sebelum aksi, tanpa mengirim nilai kartu, isi dek, nyawa atau hasil.
    function mainkan(aksi, ids) {
      if (aku.fase !== 'pilih') return null;
      const mask = aku.tangan.reduce((m, k, i) => ids.includes(k.id) ? m | (1 << i) : m, 0);
      const napas = aku.napas && aksi === 'serang';
      const hasil = main(aku, aksi, ids);
      if (!hasil || aksi === 'napas') return hasil;
      langkah.push([aksi, mask]);
      if (aku.fase !== 'pilih') {
        const paket = { seed, turn: giliran, moves: langkah, napas };
        langkah = [];
        ganti(aku, lawan);
        if (publish) publish(paket);
      }
      return hasil;
    }

    function ulang(paket) {
      for (let i = 0; i < paket.moves.length; i++) {
        const item = paket.moves[i];
        if (!Array.isArray(item) || item.length !== 2) return null;
        const [aksi, mask] = item;
        if (!Number.isInteger(mask) || mask < 1 || mask >= (1 << lawan.tangan.length)) return null;
        const ids = lawan.tangan.filter((k, j) => mask & (1 << j)).map((k) => k.id);
        if (i === paket.moves.length - 1) {
          if (aksi !== 'serang' && aksi !== 'tahan') return null;
          if (paket.napas && (aksi !== 'serang' || !lawan.napasNaga())) return null;
          return main(lawan, aksi, ids);
        }
        if ((aksi !== 'buang' && aksi !== 'rona') || !main(lawan, aksi, ids)) return null;
      }
      return null;
    }

    function terima(paket) {
      if (!publish || balasan || lawan.fase !== 'pilih' || !paket || paket.seed !== seed || paket.turn !== giliran ||
          typeof paket.napas !== 'boolean' || !Array.isArray(paket.moves) || !paket.moves.length ||
          paket.moves.length > BUANG + Math.floor(ENERGI / BIAYA_RONA) + 1) return;
      // Buang dan Rona bisa mengubah kartu sebelum aksi terakhir divalidasi.
      // Batalkan seluruh rangkaian, termasuk kocokan ulang, bila salah satu ilegal.
      const { tangan, dek, bekas, kocokKe, energi, buang, napas } = lawan;
      const awal = JSON.parse(JSON.stringify({ tangan, dek, bekas, kocokKe, energi, buang, napas }));
      balasan = ulang(paket);
      if (!balasan) Object.assign(lawan, awal);
    }

    const rand = randomFrom(seed ^ 0x9e3779b9);
    const mahir = skill === 'easy' ? 0.18 : skill === 'hard' ? 0.96 : 0.62;
    function tanggapi() {
      if (aku.fase !== 'musuh') return null;
      if (!publish) {
        // Satu giliran dapat memuat beberapa Buang, satu Napas, lalu satu serangan.
        for (let i = 0; lawan.fase === 'pilih' && i < BUANG + 2; i++) {
          const { aksi, ids } = putuskan(lawan, mahir, rand);
          balasan = main(lawan, aksi, ids);
          if (!balasan) break;
        }
        if (lawan.fase === 'pilih') balasan = lawan.serang(lawan.tangan.slice(0, PILIH).map((k) => k.id));
      }
      if (!balasan) return null;
      const hasil = balasan;
      balasan = null;
      const baru = ganti(lawan, aku);
      return { hasil, baru };
    }

    return { aku, mainkan, terima, tanggapi };
  }

  /* ---------- Antarmuka ---------- */

  /* ---------- Gambar penjaga ----------
     Tiap penjaga digambar di sekitar (0, 0), kira-kira 105 ke segala arah. o: { h: rona, marah 0..1, rupa } */

  const TAU = Math.PI * 2;
  const hsl = (h, s, l, a) => 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a === undefined ? 1 : a) + ')';
  const jalurSiap = new Map();

  /** Isi dan garis tepi satu jalur SVG. Garis digambar dulu, jadi yang terlihat hanya sisi luarnya. */
  function j(ctx, d, isi, garis, tebal) {
    let jalur = jalurSiap.get(d);
    if (!jalur) jalurSiap.set(d, (jalur = new Path2D(d)));
    if (garis) {
      ctx.strokeStyle = garis;
      ctx.lineWidth = tebal || 7;
      ctx.stroke(jalur);
    }
    if (isi) {
      ctx.fillStyle = isi;
      ctx.fill(jalur);
    }
  }

  function gradasi(ctx, y0, y1, ...warna) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    warna.forEach((item, index) => g.addColorStop(index / (warna.length - 1), item));
    return g;
  }

  function bulat(ctx, x, y, r, isi, ry) {
    ctx.fillStyle = isi;
    ctx.beginPath();
    ctx.ellipse(x, y, r, ry || r, 0, 0, TAU);
    ctx.fill();
  }

  function pijar(ctx, x, y, r, warna, kuat) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, warna);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = kuat === undefined ? 1 : kuat;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  /** Gambar bagian yang simetris kiri dan kanan. */
  function dua(ctx, gambar) {
    gambar();
    ctx.save();
    ctx.scale(-1, 1);
    gambar();
    ctx.restore();
  }

  /** Sepasang mata menyala. marah menurunkan alis dan memerahkan mata. */
  function mata(ctx, x, y, r, t, o, warna) {
    const kedip = t % 4.3 < 0.13 ? 0.15 : 1;
    const nyala = o.marah > 0.3 ? '#ff4a3d' : warna || '#ffe066';
    dua(ctx, () => {
      pijar(ctx, x, y, r * 3, nyala, 0.5 + o.marah * 0.4);
      bulat(ctx, x, y, r * 1.2, '#1a0710', r * 1.2 * kedip);
      bulat(ctx, x, y, r, nyala, r * kedip);
      bulat(ctx, x - r * 0.1, y, r * 0.34, '#1a0710', r * 0.75 * kedip);
      bulat(ctx, x - r * 0.35, y - r * 0.4, r * 0.22, '#ffffff', r * 0.22 * kedip);
      ctx.strokeStyle = '#1a0710';
      ctx.lineCap = 'round';
      ctx.lineWidth = r * 0.5;
      ctx.beginPath();
      ctx.moveTo(x - r * 1.35, y - r * (0.75 - o.marah * 0.35));
      ctx.lineTo(x + r * 1.3, y - r * (1.35 + o.marah * 0.35));
      ctx.stroke();
    });
  }

  const GELAP = '#1c0a14';

  const gambarPenjaga = {
    kumbang(ctx, t, o) {
      const { h } = o;
      const kaki = Math.sin(t * 3) * 4;
      dua(ctx, () => {
        ctx.save();
        ctx.translate(0, kaki * 0.4);
        for (const d of ['M50 10C80-10 95 0 104 26', 'M56 38C88 26 100 44 106 66', 'M46 64C74 62 86 80 88 98']) {
          j(ctx, d, null, GELAP, 17);
          j(ctx, d, null, hsl(h, 45, 26), 10);
        }
        ctx.restore();
      });
      const kulit = gradasi(ctx, -45, 95, hsl(h, 75, 62), hsl(h, 70, 38), hsl(h + 25, 70, 18));
      dua(ctx, () => j(ctx, 'M0-38C48-44 72-4 68 38 64 76 34 96 2 98z', kulit, GELAP));
      dua(ctx, () => {
        j(ctx, 'M10-24C40-22 54 6 52 34', null, hsl(h, 90, 82, 0.55), 6);
        for (const [x, y, r] of [[26, 14, 8], [44, 42, 7], [24, 54, 9], [30, 78, 5]]) bulat(ctx, x, y, r, hsl(h + 40, 90, 66, 0.85));
      });
      j(ctx, 'M0-34V96', null, GELAP, 5);
      const tanduk = gradasi(ctx, -108, -20, hsl(h + 40, 80, 78), hsl(h + 20, 60, 34));
      dua(ctx, () => j(ctx, 'M22-52C46-62 52-84 38-104 40-84 28-72 12-66z', tanduk, GELAP, 6));
      j(ctx, 'M-46-34C-44-66-20-76 0-76S44-66 46-34C30-18-30-18-46-34z', gradasi(ctx, -76, -20, hsl(h, 62, 50), hsl(h, 65, 22)), GELAP);
      j(ctx, 'M-9-64C-12-92-22-104-32-112-8-112-4-100 0-92 4-100 8-112 32-112 22-104 12-92 9-64z', tanduk, GELAP, 6);
      mata(ctx, 21, -42, 9, t, o);
      dua(ctx, () => j(ctx, 'M3-22C14-20 18-12 12-2 8-8 6-10 2-12z', hsl(h + 40, 70, 74), GELAP, 4));
    },

    kera(ctx, t, o) {
      const { h } = o;
      const tepuk = Math.sin(t * 2.4) * 5 - o.marah * 16;
      const bulu = gradasi(ctx, -80, 100, hsl(h, 48, 46), hsl(h, 50, 24), hsl(h, 55, 13));
      j(ctx, 'M-58 98C-76 40-50 10 0 8S76 40 58 98z', bulu, GELAP);
      j(ctx, 'M-30 98C-38 54-22 36 0 36S38 54 30 98z', hsl(h + 8, 45, 58), null);
      dua(ctx, () => {
        ctx.save();
        ctx.translate(0, tepuk);
        j(ctx, 'M48 30C84 26 104 44 98 76', null, GELAP, 34);
        j(ctx, 'M48 30C84 26 104 44 98 76', null, hsl(h, 48, 30), 25);
        bulat(ctx, 96, 80, 23, GELAP);
        bulat(ctx, 96, 80, 19, hsl(h, 42, 44));
        j(ctx, 'M84 74v12M94 72v15M104 74v12', null, hsl(h, 45, 20), 4);
        ctx.restore();
        bulat(ctx, 60, -34, 21, GELAP);
        bulat(ctx, 60, -34, 16, hsl(h, 45, 36));
        bulat(ctx, 61, -33, 9, hsl(h + 5, 55, 66));
      });
      j(ctx, 'M-62-28C-62-76-34-94 0-94S62-76 62-28 36 28 0 28-62 20-62-28z', bulu, GELAP);
      j(ctx, 'M0-58C16-72 46-66 46-40 46-26 38-20 34-14 40 6 24 20 0 20S-40 6-34-14C-38-20-46-26-46-40-46-66-16-72 0-58z', gradasi(ctx, -66, 20, hsl(h + 6, 62, 76), hsl(h, 48, 54)));
      dua(ctx, () => j(ctx, 'M4-10C8-14 13-12 12-7', null, hsl(h, 50, 24), 5));
      j(ctx, o.marah > 0.3 ? 'M-24 2C-10-3 10-3 24 2 20 18-20 18-24 2z' : 'M-22 2C-8 14 8 14 22 2 14 20-14 20-22 2z', '#4a1020', GELAP, 4);
      dua(ctx, () => j(ctx, 'M9 5h9l-4 9z', '#fffbe8'));
      mata(ctx, 21, -38, 10, t, o);
      // Mahkota daun.
      for (let i = -3; i <= 3; i++) {
        ctx.save();
        ctx.translate(i * 17, -78 + Math.abs(i) * 6);
        ctx.rotate(i * 0.24 + Math.sin(t * 2 + i) * 0.05);
        j(ctx, 'M0 6C-14-8-9-28 0-38 9-28 14-8 0 6z', gradasi(ctx, -38, 6, hsl(100 + i * 8, 65, 58), hsl(135, 62, 24)), GELAP, 5);
        ctx.restore();
      }
      bulat(ctx, 0, -78, 9, GELAP);
      bulat(ctx, 0, -78, 6.5, '#ffd24d');
    },

    harimau(ctx, t, o) {
      const h = 28;
      const nafas = Math.sin(t * 2) * 2;
      // Surai api hijau rimba.
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + 0.17;
        ctx.save();
        ctx.translate(0, -8);
        ctx.rotate(a);
        ctx.translate(0, -68);
        ctx.rotate(Math.sin(t * 2.6 + i) * 0.1);
        const w = i % 2 ? hsl(150, 62, 30) : o.rupa ? hsl(4, 85, 48) : hsl(96, 60, 44);
        j(ctx, 'M-15 12C-15-14-4-28 0-42 4-28 15-14 15 12z', w, GELAP, 6);
        ctx.restore();
      }
      dua(ctx, () => {
        j(ctx, 'M34-66C42-94 66-98 78-84 78-62 66-44 54-38z', hsl(h, 88, 50), GELAP);
        j(ctx, 'M46-64C52-80 62-84 69-78 68-64 62-56 56-50z', '#ffd9b0');
      });
      const wajah = gradasi(ctx, -86, 66, '#ffc861', hsl(h, 92, 52), hsl(14, 85, 36));
      j(ctx, 'M0-84C44-84 74-54 72-12 70 22 44 34 38 52 26 74-26 74-38 52-44 34-70 22-72-12-74-54-44-84 0-84z', wajah, GELAP);
      dua(ctx, () => {
        j(ctx, 'M8-20C26-14 44 2 40 24 28 36 10 34 2 24z', '#fff3dc');
        j(ctx, 'M70-26C58-26 48-22 42-14 54-14 64-12 71-6zM68 4C56 2 48 6 42 14 52 14 60 16 62 22zM30-80C28-66 24-58 14-50 28-52 38-60 44-74z', '#3a1010');
      });
      j(ctx, 'M-7-84L0-46 7-84zM-20-62C-12-54-6-48-3-38-14-42-22-50-26-60zM20-62C12-54 6-48 3-38 14-42 22-50 26-60z', '#3a1010');
      mata(ctx, 29, -24, 12, t, o, o.rupa ? '#ff6a3d' : '#b8ff5c');
      j(ctx, 'M-15 0C-8-6 8-6 15 0 12 12 4 16 0 16S-12 12-15 0z', '#e2536a', GELAP, 5);
      const buka = 8 + nafas + o.marah * 12;
      j(ctx, 'M-32 24C-14 34 14 34 32 24 30 ' + 50 + ' 16 66 0 66S-30 50-32 24z', '#5c0d1e', GELAP, 5);
      j(ctx, 'M-14 54C-8 46 8 46 14 54 8 63-8 63-14 54z', '#f0788a');
      ctx.save();
      ctx.scale(1, 0.8 + buka / 40);
      dua(ctx, () => j(ctx, 'M12 26h13C24 40 20 48 17 53 14 46 12 38 12 26z', '#fffbe8', GELAP, 3));
      ctx.restore();
      dua(ctx, () => {
        j(ctx, 'M20 12C50 4 80 6 104 0M20 18C50 16 78 22 100 26', null, 'rgba(255,248,225,.85)', 2.4);
        ctx.save();
        ctx.translate(66, 88 - o.marah * 22);
        j(ctx, 'M-26 22C-30-8-16-22 2-22S34-8 28 22z', wajah, GELAP);
        for (const x of [-15, 1, 17]) j(ctx, 'M' + (x - 5) + ' 10C' + (x - 5) + ' 24 ' + x + ' 30 ' + x + ' 34 ' + (x + 1) + ' 28 ' + (x + 6) + ' 24 ' + (x + 5) + ' 10z', '#fffbe8', GELAP, 3);
        ctx.restore();
      });
    },

    kadal(ctx, t, o) {
      const { h } = o;
      // Jumbai leher berapi.
      for (let i = -4; i <= 4; i++) {
        ctx.save();
        ctx.translate(0, -6);
        ctx.rotate(i * 0.36 + Math.sin(t * 3 + i) * 0.04);
        j(ctx, 'M-15-30C-18-74-6-92 0-112 6-92 18-74 15-30z', gradasi(ctx, -112, -30, '#ffe27a', hsl(h + 14, 95, 56), hsl(h - 8, 85, 32)), GELAP, 6);
        j(ctx, 'M0-98V-34', null, hsl(h, 80, 24, 0.7), 4);
        ctx.restore();
      }
      j(ctx, 'M-40 98C-54 58-40 20 0 16S54 58 40 98z', gradasi(ctx, 16, 98, hsl(h, 62, 44), hsl(h, 65, 18)), GELAP);
      j(ctx, 'M-22 98C-30 62-20 36 0 34S30 62 22 98z', hsl(h + 32, 80, 68));
      j(ctx, 'M-22 54H22M-25 70H25M-25 86H25', null, hsl(h + 15, 60, 42), 3);
      dua(ctx, () => {
        const ayun = Math.sin(t * 2.6) * 4 - o.marah * 14;
        ctx.save();
        ctx.translate(0, ayun);
        j(ctx, 'M40 44C66 38 84 52 84 74', null, GELAP, 26);
        j(ctx, 'M40 44C66 38 84 52 84 74', null, hsl(h, 60, 34), 18);
        j(ctx, 'M70 78l-3 18 11-10 6 14 6-14 11 10-4-19z', '#ffeec0', GELAP, 4);
        ctx.restore();
      });
      const wajah = gradasi(ctx, -60, 34, hsl(h, 78, 58), hsl(h, 72, 32));
      j(ctx, 'M0-56C34-58 56-40 58-14 58 10 34 34 0 36S-58 10-58-14C-56-40-34-58 0-56z', wajah, GELAP);
      dua(ctx, () => {
        j(ctx, 'M30-50C40-66 56-62 58-48 58-36 48-28 40-30z', wajah, GELAP, 5);
        bulat(ctx, 8, 2, 3, GELAP);
        for (const [x, y] of [[42, -8], [34, 4], [46, 4]]) bulat(ctx, x, y, 4, hsl(h + 30, 90, 66, 0.8));
      });
      j(ctx, 'M-46 10C-22 24 22 24 46 10 34 34-34 34-46 10z', '#4f0d1c', GELAP, 4);
      for (let x = -34; x <= 34; x += 11) j(ctx, 'M' + (x - 5) + ' ' + (16 - Math.abs(x) * 0.12) + 'h9l-4 9z', '#fffbe8');
      const lidah = Math.sin(t * 5) > 0.4 ? 1 : 0.4;
      ctx.save();
      ctx.translate(0, 26);
      ctx.scale(1, lidah);
      j(ctx, 'M-4 0L-3 22-10 32 0 26 10 32 3 22 4 0z', '#ff5872', GELAP, 3);
      ctx.restore();
      mata(ctx, 40, -44, 10, t, o);
    },

    golem(ctx, t, o) {
      const { h } = o;
      const nyala = 0.65 + 0.35 * Math.sin(t * 3) + o.marah * 0.3;
      const batu = gradasi(ctx, -90, 95, hsl(h, 14, 46), hsl(h, 18, 24), hsl(h, 22, 12));
      const lava = hsl(h + 12, 100, 58);
      pijar(ctx, 0, 20, 130, hsl(h + 10, 100, 50, 0.5), nyala * 0.7);
      dua(ctx, () => {
        const naik = Math.sin(t * 1.8) * 5 - o.marah * 20;
        ctx.save();
        ctx.translate(0, naik);
        j(ctx, 'M66-26L98-22 104 6 78 14 60-2z', batu, GELAP);
        j(ctx, 'M74 28L112 26 118 66 98 86 68 74z', batu, GELAP);
        j(ctx, 'M84 38l10 14-6 12 12 10', null, lava, 4);
        pijar(ctx, 86, 20, 18, lava, nyala);
        ctx.restore();
      });
      j(ctx, 'M-48-22L48-22 62 26 40 74 28 98-28 98-40 74-62 26z', batu, GELAP);
      j(ctx, 'M-40 98L-34 66-6 74-8 98zM40 98L34 66 6 74 8 98z', hsl(h, 18, 18), GELAP, 5);
      ctx.globalAlpha = Math.min(1, nyala);
      j(ctx, 'M0-10L-10 12 6 28-4 52M-10 12L-34 22-42 38M6 28L32 34 42 18M-4 52L-20 62M-4 52L18 60', null, hsl(h, 100, 46), 9);
      j(ctx, 'M0-10L-10 12 6 28-4 52M-10 12L-34 22-42 38M6 28L32 34 42 18M-4 52L-20 62M-4 52L18 60', null, '#ffe89a', 3.5);
      ctx.globalAlpha = 1;
      j(ctx, 'M-36-22L-46-54-28-88 22-92 46-62 38-22z', batu, GELAP);
      j(ctx, 'M-28-88L-14-66 22-92zM46-62L24-52 38-22z', 'rgba(255,255,255,.14)');
      j(ctx, 'M-30-96L-24-114-12-92zM8-94L18-118 26-90z', batu, GELAP, 5);
      j(ctx, 'M-32-64L-6-56-10-42-34-48zM32-64L6-56 10-42 34-48z', o.marah > 0.3 ? '#ff5a3a' : '#ffd24d', GELAP, 5);
      pijar(ctx, -20, -52, 30, lava, nyala * 0.6);
      pijar(ctx, 20, -52, 30, lava, nyala * 0.6);
      j(ctx, 'M-22-32L-10-36 0-31 10-36 22-32 16-24H-16z', lava, GELAP, 4);
    },

    lahar(ctx, t, o) {
      const KEBAL = ['#ff5a2e', '#38a8ff', '#3fd06c', '#ffc93d'];
      const inti = KEBAL[o.kebal === null || o.kebal === undefined ? 0 : o.kebal];
      pijar(ctx, 0, 0, 150, inti, 0.45);
      // Lidah api di belakang.
      for (let i = -5; i <= 5; i++) {
        ctx.save();
        ctx.translate(i * 9, 10);
        ctx.rotate(i * 0.17 + Math.sin(t * 3 + i * 1.7) * 0.07);
        ctx.scale(1, 1 + Math.sin(t * 5 + i * 2.1) * 0.08);
        j(ctx, 'M-18 0C-24-52-8-72 0-122 8-72 24-52 18 0z', gradasi(ctx, -122, 0, '#ffe88a', i % 2 ? '#ff7a2a' : '#ff4d2a', '#8a1020'), null);
        ctx.restore();
      }
      // Gaun lahar.
      j(ctx, 'M-22 6C-34 40-78 66-88 100-60 92-46 104-28 98-14 106 14 106 28 98 46 104 60 92 88 100 78 66 34 40 22 6z', gradasi(ctx, 6, 104, '#ff9a3d', '#c21f2c', '#4a0a1c'), GELAP);
      for (let i = 0; i < 7; i++) {
        const y = ((t * 22 + i * 14) % 90) + 8;
        bulat(ctx, Math.sin(i * 2.4) * y * 0.6, y + 4, 3 + (i % 3), '#ffdf7a');
      }
      dua(ctx, () => {
        const ayun = Math.sin(t * 2 + 1) * 6 - o.marah * 24;
        j(ctx, 'M20 8C46 10 62 ' + (0 + ayun).toFixed(0) + ' 78 ' + (-18 + ayun).toFixed(0), null, GELAP, 19);
        j(ctx, 'M20 8C46 10 62 ' + (0 + ayun).toFixed(0) + ' 78 ' + (-18 + ayun).toFixed(0), null, '#d8402c', 12);
        const y = -28 + ayun;
        pijar(ctx, 82, y, 34, inti, 0.9);
        bulat(ctx, 82, y, 12, '#fff3c0');
        bulat(ctx, 82, y, 9, inti);
      });
      j(ctx, 'M-30 12C-20 26 20 26 30 12 22-4-22-4-30 12z', '#ffce5a', GELAP, 5);
      j(ctx, 'M0-68C28-68 40-48 36-22 32 2 14 14 0 14S-32 2-36-22C-40-48-28-68 0-68z', gradasi(ctx, -68, 14, '#ffe9bd', '#ff9a55', '#c93a2a'), GELAP);
      j(ctx, 'M-46-50L-34-88-18-66 0-104 18-66 34-88 46-50C22-62-22-62-46-50z', gradasi(ctx, -104, -50, '#fff2a8', '#e2951c'), GELAP, 6);
      bulat(ctx, 0, -72, 8, GELAP);
      bulat(ctx, 0, -72, 6, inti);
      mata(ctx, 16, -30, 9, t, o, '#fff2a0');
      j(ctx, 'M-11-4C-4 1 4 1 11-4 6 6-6 6-11-4z', '#7a1020', GELAP, 3);
      dua(ctx, () => j(ctx, 'M22-14l8 8-8 8-6-8z', inti));
    },

    kepiting(ctx, t, o) {
      const { h } = o;
      const kulit = gradasi(ctx, -50, 74, hsl(h, 82, 64), hsl(h, 78, 44), hsl(h - 10, 75, 22));
      dua(ctx, () => {
        for (let i = 0; i < 3; i++) {
          const a = Math.sin(t * 4 + i * 2) * 4;
          const d = 'M' + (48 - i * 8) + ' ' + (34 + i * 14) + 'C' + (84 - i * 8) + ' ' + (30 + i * 14 + a) + ' ' + (100 - i * 10) + ' ' + (50 + i * 14) + ' ' + (102 - i * 16) + ' ' + (80 + i * 8);
          j(ctx, d, null, GELAP, 16);
          j(ctx, d, null, hsl(h, 70, 36), 9);
        }
        const capit = Math.max(0, Math.sin(t * 2.2)) * 0.18 + o.marah * 0.3;
        ctx.save();
        ctx.translate(66, 4 - o.marah * 18);
        j(ctx, 'M-22 26C-8 12 0 0 12-14', null, GELAP, 28);
        j(ctx, 'M-22 26C-8 12 0 0 12-14', null, hsl(h, 74, 40), 20);
        ctx.translate(16, -26);
        ctx.save();
        ctx.rotate(-capit);
        j(ctx, 'M-16 10C-36-14-30-50-2-64-10-44-4-30 8-18 14-6 4 14-16 10z', kulit, GELAP);
        ctx.restore();
        ctx.save();
        ctx.rotate(capit);
        j(ctx, 'M-2 14C24 14 38-14 26-48 22-32 12-24 0-20-8-10-8 6-2 14z', kulit, GELAP);
        ctx.restore();
        ctx.restore();
        j(ctx, 'M20-34C22-50 24-58 24-66', null, GELAP, 13);
        j(ctx, 'M20-34C22-50 24-58 24-66', null, hsl(h, 74, 46), 7);
      });
      j(ctx, 'M0-44C48-46 82-18 80 16 76 54 38 78 0 78S-76 54-80 16C-82-18-48-46 0-44z', kulit, GELAP);
      dua(ctx, () => {
        j(ctx, 'M10-34C38-34 60-18 66 0', null, hsl(h, 95, 84, 0.6), 7);
        for (const [x, y, r] of [[24, -14, 8], [46, 2, 6], [56, 22, 5]]) {
          bulat(ctx, x, y, r + 2, hsl(h, 70, 26));
          bulat(ctx, x, y, r, hsl(h + 24, 85, 72));
        }
      });
      j(ctx, 'M-40 32C-18 44 18 44 40 32 34 62-34 62-40 32z', '#3d0a1c', GELAP, 5);
      for (let i = -3; i <= 3; i++) j(ctx, 'M' + (i * 10 - 5) + ' ' + (39 - Math.abs(i) * 1.6) + 'h10l-5 ' + (12 - Math.abs(i)) + 'z', '#fff6e0');
      ctx.save();
      ctx.translate(0, -70);
      mata(ctx, 24, 0, 14, t, o);
      ctx.restore();
    },

    ubur(ctx, t, o) {
      const { h } = o;
      const denyut = Math.sin(t * 2.4);
      pijar(ctx, 0, -20, 140, hsl(h, 95, 60, 0.6), 0.7 + denyut * 0.15);
      ctx.lineCap = 'round';
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        for (let k = 0; k <= 9; k++) ctx.lineTo(i * 14 + Math.sin(t * 2.6 + k * 0.7 + i) * k * 1.7 + i * k * 0.5, 18 + k * (9.4 - Math.abs(i) * 0.7));
        ctx.lineWidth = i % 2 ? 6 : 11;
        ctx.strokeStyle = hsl(h + i * 7, 80, i % 2 ? 78 : 58, 0.85);
        ctx.stroke();
      }
      ctx.save();
      ctx.scale(1 + denyut * 0.03, 1 - denyut * 0.04);
      j(ctx, 'M-76 18C-84-52-46-98 0-98S84-52 76 18C66 30 56 14 44 24 32 34 24 18 12 26 4 32-4 32-12 26-24 18-32 34-44 24-56 14-66 30-76 18z', gradasi(ctx, -98, 30, hsl(h, 95, 86, 0.95), hsl(h, 85, 60, 0.92), hsl(h + 30, 75, 34, 0.95)), hsl(h, 70, 18));
      j(ctx, 'M-54-34C-48-66-28-82-6-84', null, 'rgba(255,255,255,.75)', 9);
      dua(ctx, () => {
        for (const [x, y, r] of [[16, -66, 7], [44, -44, 8], [58, -14, 6]]) bulat(ctx, x, y, r, hsl(h + 60, 100, 82, 0.75 + 0.25 * Math.sin(t * 4 + x)));
      });
      mata(ctx, 24, -20, 12, t, o, '#fff7a8');
      j(ctx, 'M-13 6C-5 0 5 0 13 6 8 16-8 16-13 6z', hsl(h, 70, 16));
      ctx.restore();
    },

    gurita(ctx, t, o) {
      const { h } = o;
      const kulit = hsl(h, 58, 46);
      const gelap = hsl(h, 62, 24);
      for (let i = 0; i < 8; i++) {
        const sisi = i < 4 ? -1 : 1;
        const k = i % 4;
        const titik = [];
        for (let s = 0; s <= 11; s++) {
          const p = s / 11;
          const a = Math.sin(t * 1.9 + k * 1.5 + p * 4.2 + (sisi > 0 ? 0.8 : 0)) * 17 * p;
          titik.push([sisi * (18 + k * 9 + p * (40 + k * 17)) + a * 0.6 * sisi, 34 + Math.sin(p * 2.5) * (64 - k * 26) - (k > 1 ? p * p * (k - 1) * 62 : 0) + a - o.marah * p * 22]);
        }
        for (const [tambah, warna] of [[7, GELAP], [0, k % 2 ? kulit : hsl(h + 10, 60, 38)]]) {
          ctx.fillStyle = warna;
          for (let s = 0; s < 11; s++) {
            ctx.strokeStyle = warna;
            ctx.lineCap = 'round';
            ctx.lineWidth = 27 - s * 2 + tambah;
            ctx.beginPath();
            ctx.moveTo(titik[s][0], titik[s][1]);
            ctx.lineTo(titik[s + 1][0], titik[s + 1][1]);
            ctx.stroke();
          }
        }
        for (let s = 2; s < 11; s++) bulat(ctx, titik[s][0], titik[s][1] + 3, 6.4 - s * 0.42, hsl(h + 50, 85, 76));
      }
      j(ctx, 'M0-104C52-104 78-66 70-22 66 8 46 20 44 42 20 58-20 58-44 42-46 20-66 8-70-22-78-66-52-104 0-104z', gradasi(ctx, -104, 54, hsl(h + 10, 75, 72), kulit, gelap), GELAP);
      j(ctx, 'M-46-58C-40-80-24-90-6-92', null, 'rgba(255,255,255,.5)', 9);
      dua(ctx, () => {
        for (const [x, y, r] of [[16, -76, 9], [40, -62, 7], [54, -36, 6], [30, -48, 5]]) bulat(ctx, x, y, r, hsl(h + 40, 85, 74, 0.6));
      });
      mata(ctx, 28, -16, 15, t, o, '#ffe95c');
      j(ctx, 'M-20 20C-8 12 8 12 20 20 14 40-14 40-20 20z', '#2c0820', GELAP, 5);
      j(ctx, 'M-9 18L0 32 9 18z', '#ffcf6a');
      j(ctx, 'M-44-90L-34-122-18-104 0-132 18-104 34-122 44-90C20-104-20-104-44-90z', gradasi(ctx, -132, -90, '#fff0a0', '#e29a1c'), GELAP, 6);
      bulat(ctx, 0, -106, 6, '#ff5d7a');
    },

    topeng(ctx, t, o) {
      const { h } = o;
      pijar(ctx, 0, 0, 140, hsl(h, 90, 60, 0.45), 0.8);
      // Selendang melayang.
      dua(ctx, () => {
        const a = Math.sin(t * 1.8) * 10;
        const d = 'M44 30C80 ' + (30 + a).toFixed(0) + ' 70 80 104 ' + (92 - a).toFixed(0);
        j(ctx, d, null, GELAP, 21);
        j(ctx, d, null, hsl(h + 170, 65, 46), 14);
        j(ctx, d, null, '#ffd875', 3);
        ctx.save();
        ctx.translate(92, -4 + Math.sin(t * 2.2) * 7 - o.marah * 20);
        ctx.rotate(0.3);
        j(ctx, 'M-12 16C-20 0-14-14-8-16L-7-30C-3-34 1-32 1-28L2-34C6-38 10-35 10-30L11-29C15-32 19-29 18-24L16 2C14 14 0 22-12 16z', '#fff4e0', GELAP, 5);
        ctx.restore();
      });
      // Mahkota gunungan.
      j(ctx, 'M0-128C10-104 40-98 58-62 70-40 62-26 52-20H-52C-62-26-70-40-58-62-40-98-10-104 0-128z', gradasi(ctx, -128, -20, '#fff0a0', '#d98d1c', '#6e3208'), GELAP);
      j(ctx, 'M0-108C6-92 24-84 34-62 24-68 12-66 0-54-12-66-24-68-34-62-24-84-6-92 0-108z', hsl(h, 72, 44));
      dua(ctx, () => j(ctx, 'M10-46C22-56 36-54 46-40M20-80l12 10', null, '#fff2b8', 4));
      j(ctx, 'M0-56C36-58 58-40 56-6 54 40 24 82 0 84S-54 40-56-6C-58-40-36-58 0-56z', gradasi(ctx, -56, 84, hsl(h, 72, 66), hsl(h, 70, 46), hsl(h, 70, 26)), GELAP);
      dua(ctx, () => {
        j(ctx, 'M6-22C18-34 38-32 46-22', null, GELAP, 8);
        bulat(ctx, 38, 18, 11, hsl(h - 20, 85, 60, 0.75));
        j(ctx, 'M56 2C68 4 70 18 62 26 58 20 56 14 56 2z', '#ffd24d', GELAP, 4);
      });
      j(ctx, 'M0-14C8 2 14 12 10 20 4 24-4 24-10 20-14 12-8 2 0-14z', hsl(h, 65, 36, 0.8));
      j(ctx, 'M-30 34C-12 46 12 46 30 34 24 62-24 62-30 34z', '#35091a', GELAP, 5);
      j(ctx, 'M-24 38h48l-3 6h-42z', '#fff8e6');
      dua(ctx, () => j(ctx, 'M16 40h9C26 50 23 56 20 60 17 54 16 48 16 40z', '#fff8e6', GELAP, 2));
      mata(ctx, 24, -6, 10, t, o, '#fffbe0');
      bulat(ctx, 0, -38, 6, '#ff4d5e');
    },

    arca(ctx, t, o) {
      const { h } = o;
      const batu = gradasi(ctx, -100, 100, hsl(h, 16, 66), hsl(h, 14, 42), hsl(h, 20, 20));
      j(ctx, 'M-72 100V84H72V100z', hsl(h, 14, 30), GELAP);
      j(ctx, 'M-60 86C-72 52-52 34-38 26H38C52 34 72 52 60 86z', batu, GELAP);
      j(ctx, 'M-26 86C-30 62-16 54 0 54S30 62 26 86z', hsl(h, 14, 28));
      // Gada batu.
      ctx.save();
      ctx.translate(82, 34);
      ctx.rotate(0.12 + Math.sin(t * 1.6) * 0.05 - o.marah * 0.6);
      j(ctx, 'M-6 62V-20H6V62z', hsl(h, 22, 34), GELAP, 6);
      j(ctx, 'M-20-14C-28-40-16-64 0-72 16-64 28-40 20-14z', batu, GELAP);
      j(ctx, 'M-20-28H20M-18-46H18', null, GELAP, 3);
      bulat(ctx, 0, -76, 7, '#ffd24d');
      ctx.restore();
      dua(ctx, () => {
        j(ctx, 'M36 32C62 32 74 44 78 60', null, GELAP, 30);
        j(ctx, 'M36 32C62 32 74 44 78 60', null, hsl(h, 14, 46), 21);
        j(ctx, 'M52 28l10 18', null, '#ffd24d', 6);
      });
      j(ctx, 'M-34 34C-16 50 16 50 34 34L26 22H-26z', '#e0a02e', GELAP, 5);
      dua(ctx, () => j(ctx, 'M44-40C60-44 66-28 60-12 54-2 48 0 46 0z', batu, GELAP, 5));
      j(ctx, 'M0-78C34-78 52-56 50-24 48 6 30 28 0 28S-48 6-50-24C-52-56-34-78 0-78z', batu, GELAP);
      j(ctx, 'M-54-50C-46-62-40-64-40-78L-22-72-14-98 0-82 14-98 22-72 40-78C40-64 46-62 54-50 24-62-24-62-54-50z', gradasi(ctx, -98, -50, '#f5d27a', '#a86a18'), GELAP, 6);
      dua(ctx, () => j(ctx, 'M6-34C16-46 34-44 42-32', null, GELAP, 7));
      j(ctx, 'M-12-4C-8-14 8-14 12-4 8 4-8 4-12-4z', hsl(h, 14, 34), GELAP, 3);
      j(ctx, 'M-28 8C-12 14 12 14 28 8 22 26-22 26-28 8z', hsl(h, 20, 14), GELAP, 4);
      dua(ctx, () => j(ctx, 'M12 11h9l-4 13zM22 8C28 2 30-4 28-10 36-4 36 8 28 14z', '#f2ead2', GELAP, 2));
      mata(ctx, 22, -20, 11, t, o, '#7ff3ff');
      // Lumut dan retakan.
      j(ctx, 'M-46-38C-36-32-38-20-46-12zM30-70C40-66 46-58 48-46 38-50 32-58 30-70zM-58 60C-48 56-44 66-46 80L-60 82z', hsl(120, 45, 34, 0.8));
      j(ctx, 'M30 2L38 10 34 18M-30 66L-20 72-24 82', null, hsl(h, 20, 16), 3);
    },

    seribu(ctx, t, o) {
      const h = 44;
      const emas = gradasi(ctx, -100, 100, '#fff0a8', '#d9952a', '#6b3208');
      pijar(ctx, 0, -10, 155, 'rgba(255, 214, 110, .75)', 0.8);
      ctx.save();
      ctx.translate(0, -6);
      ctx.rotate(t * 0.12);
      for (let i = 0; i < 16; i++) {
        ctx.rotate(TAU / 16);
        j(ctx, 'M-7-96L0-124 7-96z', i % 2 ? '#ffd766' : '#ff7a4d', GELAP, 4);
      }
      ctx.restore();
      // Lengan berkipas.
      for (let lapis = 0; lapis < 2; lapis++) {
        for (let i = 0; i < 6; i++) {
          dua(ctx, () => {
            ctx.save();
            ctx.translate(18, 8);
            ctx.rotate(-1.15 + i * 0.36 + lapis * 0.18 + Math.sin(t * 1.5 + i * 0.8 + lapis) * 0.06 - o.marah * 0.12);
            const p = lapis ? 76 : 92;
            j(ctx, 'M0 0C' + p * 0.4 + '-16 ' + p * 0.7 + '-6 ' + p + '-14', null, GELAP, 17);
            j(ctx, 'M0 0C' + p * 0.4 + '-16 ' + p * 0.7 + '-6 ' + p + '-14', null, lapis ? '#e0a436' : '#a8701c', 11);
            bulat(ctx, p, -14, 11, GELAP);
            bulat(ctx, p, -14, 8, '#ffe49a');
            bulat(ctx, p, -14, 3.5, ['#ff5a4d', '#3fa8ff', '#3fd06c', '#ffc93d'][(i + lapis) % 4]);
            ctx.restore();
          });
        }
      }
      j(ctx, 'M-66 100C-70 74-44 58-30 20H30C44 58 70 74 66 100z', emas, GELAP);
      j(ctx, 'M-44 84C-20 70 20 70 44 84M-30 40C-12 52 12 52 30 40', null, '#8a4a0c', 5);
      j(ctx, 'M0 36l10 12-10 12-10-12z', '#ff4d5e', GELAP, 4);
      j(ctx, 'M0-70C30-70 46-50 44-20 42 8 24 26 0 26S-42 8-44-20C-46-50-30-70 0-70z', emas, GELAP);
      j(ctx, 'M-48-46L-40-78-22-66-16-94 0-116 16-94 22-66 40-78 48-46C24-58-24-58-48-46z', gradasi(ctx, -116, -46, '#fffbd6', '#e2a21c', '#96530e'), GELAP, 6);
      bulat(ctx, 0, -80, 7, '#3fd0ff');
      j(ctx, 'M0-46C7-40 7-32 0-26-7-32-7-40 0-46z', '#ff4d5e', GELAP, 3);
      dua(ctx, () => j(ctx, 'M44-26C56-24 56 4 48 12 44 6 42-4 42-14z', '#ffe08a', GELAP, 4));
      mata(ctx, 19, -14, 10, t, o, '#ffffff');
      j(ctx, 'M-14 8C-5 13 5 13 14 8 8 18-8 18-14 8z', '#5e200c', GELAP, 3);
    },

    elang(ctx, t, o) {
      const { h } = o;
      const kepak = Math.sin(t * 3) * 0.13 - o.marah * 0.25;
      dua(ctx, () => {
        ctx.save();
        ctx.translate(26, 0);
        ctx.rotate(kepak);
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate(-0.95 + i * 0.3);
          const p = 104 - i * 8;
          j(ctx, 'M0-12C' + p * 0.5 + '-22 ' + p * 0.9 + '-12 ' + p + ' 0 ' + p * 0.8 + ' 12 ' + p * 0.4 + ' 14 0 12z', hsl(h, 62, 26 + i * 6), GELAP, 6);
          ctx.restore();
        }
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate(-0.75 + i * 0.36);
          j(ctx, 'M0-9C24-16 44-10 56 0 44 9 22 11 0 9z', hsl(h + 25, 78, 66 - i * 5), GELAP, 4);
          ctx.restore();
        }
        ctx.restore();
      });
      j(ctx, 'M-14 70L-26 106-8 94 0 110 8 94 26 106 14 70z', hsl(h, 60, 30), GELAP, 6);
      j(ctx, 'M0-28C34-28 48 10 40 44 32 72 14 84 0 86S-32 72-40 44C-48 10-34-28 0-28z', gradasi(ctx, -28, 86, hsl(h, 60, 52), hsl(h, 62, 26)), GELAP);
      for (let b = 0; b < 4; b++) for (let k = -2 + (b % 2) / 2; k <= 2; k++) j(ctx, 'M' + (k * 14 - 7) + ' ' + (8 + b * 15) + 'q7 12 14 0', null, hsl(h + 25, 80, 74, 0.8), 3);
      dua(ctx, () => j(ctx, 'M10 84l-4 18 9-8 5 12 5-12 9 6-8-18z', '#ffc23d', GELAP, 4));
      const jambul = gradasi(ctx, -122, -50, '#fff3b0', hsl(h + 30, 90, 58));
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(i * 7, -62);
        ctx.rotate(i * 0.34 + Math.sin(t * 3 + i) * 0.05);
        j(ctx, 'M-8 0C-10-28-4-42 0-60 4-42 10-28 8 0z', jambul, GELAP, 5);
        ctx.restore();
      }
      j(ctx, 'M0-80C28-80 44-62 42-38 40-16 22-6 0-6S-40-16-42-38C-44-62-28-80 0-80z', gradasi(ctx, -80, -6, '#ffffff', hsl(h + 20, 45, 78)), GELAP);
      mata(ctx, 21, -44, 11, t, o, '#ffe14d');
      j(ctx, 'M-15-34C-8-42 8-42 15-34 14-16 6-6 0 6-6-6-14-16-15-34z', gradasi(ctx, -42, 6, '#ffe07a', '#e27a12'), GELAP, 5);
      j(ctx, 'M-12-24C-4-19 4-19 12-24', null, '#8a3c08', 3);
      if (Math.sin(t * 7) > 0.55) {
        dua(ctx, () => j(ctx, 'M96-40L80-14 92-10 74 22', null, '#d8f6ff', 4));
      }
    },

    ular(ctx, t, o) {
      const { h } = o;
      // Gulungan badan di atas awan.
      const badan = (x, y, r) => {
        bulat(ctx, x, y, r + 5, GELAP);
      };
      const titik = [];
      for (let i = 0; i <= 44; i++) {
        const p = i / 44;
        titik.push([Math.sin(p * 9.4 + Math.sin(t) * 0.25) * (22 + p * 60), -34 + p * 122 + Math.cos(p * 9.4) * 9, 20 + Math.sin(p * Math.PI) * 9 - p * 6]);
      }
      for (let i = 44; i >= 0; i--) badan(...titik[i]);
      for (let i = 44; i >= 0; i--) {
        const [x, y, r] = titik[i];
        bulat(ctx, x, y, r, hsl(h + i * 2.4, 68, 34 + (i % 4) * 4));
        if (i % 2) bulat(ctx, x, y - r * 0.35, r * 0.6, hsl(h + i * 2.4 + 20, 80, 62, 0.55));
        if (i % 4 === 0) j(ctx, 'M' + (x - 6) + ' ' + (y + r * 0.2) + 'l6-8 6 8-6 8z', hsl(h + 50, 95, 80));
      }
      // Tudung.
      dua(ctx, () => j(ctx, 'M0-104C40-112 82-84 80-44 78-12 46 4 0 4z', gradasi(ctx, -108, 4, hsl(h, 72, 60), hsl(h + 20, 70, 30)), GELAP));
      dua(ctx, () => {
        j(ctx, 'M20-90C48-90 66-70 66-46 64-26 46-14 26-8', null, hsl(h + 50, 95, 74), 6);
        bulat(ctx, 56, -46, 9, hsl(h + 50, 95, 80));
        bulat(ctx, 56, -46, 4.500, GELAP);
      });
      j(ctx, 'M0-88C28-88 42-68 40-44 38-18 20 8 0 10S-38-18-40-44C-42-68-28-88 0-88z', gradasi(ctx, -88, 10, hsl(h, 80, 74), hsl(h, 70, 42)), GELAP);
      j(ctx, 'M-22-96L-12-118 0-100 12-118 22-96C8-104-8-104-22-96z', '#ffd24d', GELAP, 5);
      mata(ctx, 20, -48, 11, t, o, '#fff27a');
      dua(ctx, () => bulat(ctx, 6, -20, 2.500, GELAP));
      j(ctx, 'M-24-10C-8-2 8-2 24-10 18 8-18 8-24-10z', '#4a0c22', GELAP, 4);
      dua(ctx, () => j(ctx, 'M10-6h7l-3 12z', '#fffbe8'));
      if (Math.sin(t * 4) > 0) j(ctx, 'M0 4V22L-7 31M0 22L7 31', null, '#ff4d6d', 4);
      dua(ctx, () => {
        for (const [x, y, r] of [[30, 98, 20], [62, 92, 24], [94, 98, 17]]) bulat(ctx, x + Math.sin(t * 0.8 + x) * 3, y, r, 'rgba(240, 248, 255, .92)');
      });
    },

    naga(ctx, t, o) {
      const rupa = [[48, '#ffd24d'], [265, '#b48cff'], [355, '#ff5a4d']][o.rupa || 0];
      const h = rupa[0];
      pijar(ctx, 0, -10, 165, rupa[1], 0.55);
      // Gulungan badan di belakang kepala.
      for (const tahap of [0, 1, 2]) {
        for (let i = 0; i <= 52; i++) {
          const a = (i / 52) * TAU * 1.12 + t * 0.35;
          const r = 88 + Math.sin(a * 3 + t) * 7;
          const x = Math.cos(a) * r * 1.08;
          const y = 2 + Math.sin(a) * r * 0.86;
          const s = 22 - (i / 52) * 9;
          if (tahap === 0) bulat(ctx, x, y, s + 5, GELAP);
          else if (tahap === 1) bulat(ctx, x, y, s, hsl(h, 72, 32 + (i % 3) * 6));
          else if (i % 2) bulat(ctx, x * 0.95, y * 0.95, s * 0.45, hsl(h + 12, 90, 74, 0.8));
        }
      }
      // Surai.
      for (let i = -6; i <= 6; i++) {
        ctx.save();
        ctx.rotate(i * 0.3 + Math.sin(t * 2.4 + i) * 0.05);
        j(ctx, 'M-15-34C-20-66-5-84 0-104 5-84 20-66 15-34z', gradasi(ctx, -104, -34, '#fffbe0', i % 2 ? hsl(h - 25, 90, 54) : hsl(h + 5, 95, 60)), GELAP, 5);
        ctx.restore();
      }
      dua(ctx, () => {
        j(ctx, 'M26-56C34-88 58-96 66-126 78-100 70-72 44-46z', gradasi(ctx, -126, -46, '#fffbe8', '#c98a2a'), GELAP, 6);
        j(ctx, 'M56-84C70-86 80-92 88-104 90-84 76-70 60-70z', '#ffe9b0', GELAP, 5);
        j(ctx, 'M44-28C66-36 78-30 88-18 74-10 60-6 46-8z', hsl(h, 70, 44), GELAP, 5);
      });
      const kulit = gradasi(ctx, -66, 70, hsl(h, 88, 66), hsl(h, 80, 46), hsl(h - 14, 78, 28));
      j(ctx, 'M0-64C34-64 52-42 48-14 46 6 38 14 40 34 40 58 20 70 0 70S-40 58-40 34C-38 14-46 6-48-14-52-42-34-64 0-64z', kulit, GELAP);
      j(ctx, 'M0-62L10-40 0-18-10-40zM-6-14h12l4 20H-10z', hsl(h + 10, 95, 78, 0.9));
      bulat(ctx, 0, -40, 9, GELAP);
      bulat(ctx, 0, -40, 6.500, rupa[1]);
      pijar(ctx, 0, -40, 26, '#ffffff', 0.6 + 0.3 * Math.sin(t * 4));
      mata(ctx, 27, -22, 12, t, o, '#ffffff');
      dua(ctx, () => {
        bulat(ctx, 13, 16, 9, hsl(h - 10, 80, 34));
        bulat(ctx, 13, 17, 5, GELAP);
      });
      const nganga = o.marah * 10;
      j(ctx, 'M-32 30C-14 40 14 40 32 30 32 54 16 ' + (66 + nganga).toFixed(0) + ' 0 ' + (66 + nganga).toFixed(0) + 'S-32 54-32 30z', '#4d0a1c', GELAP, 5);
      if (o.marah > 0.2) pijar(ctx, 0, 52, 40, rupa[1], o.marah);
      dua(ctx, () => j(ctx, 'M8 35h8l-4 12zM19 33h9C28 46 25 54 22 60 19 52 18 44 19 33z', '#fffbe8', GELAP, 2));
      dua(ctx, () => {
        const a = Math.sin(t * 2.2) * 10;
        j(ctx, 'M22 20C58 ' + (14 + a).toFixed(0) + ' 78 44 112 ' + (28 - a).toFixed(0), null, GELAP, 9);
        j(ctx, 'M22 20C58 ' + (14 + a).toFixed(0) + ' 78 44 112 ' + (28 - a).toFixed(0), null, '#fff0b0', 5);
      });
    },
  };

  /* ---------- Latar tiap babak, digambar sekali lalu dipakai ulang ---------- */

  const TEMA = {
    rimba: { langit: ['#0b2b2e', '#1c5b4a', '#d99a45'], tanah: ['#17402f', '#081b18'], aksen: '#ffd873', hiasan: ['#fff2a0', '#c8ff8a'], gerak: 'kunang', panel: '#0c2a26' },
    kawah: { langit: ['#1b0712', '#6d1520', '#ff7a2e'], tanah: ['#3b1015', '#120408'], aksen: '#ff9a4d', hiasan: ['#ffb347', '#ff5a2e'], gerak: 'bara', panel: '#2b0a12' },
    samudra: { langit: ['#0a4d6b', '#0a3358', '#061a3a'], tanah: ['#0f4a5e', '#04142a'], aksen: '#7df3ff', hiasan: ['#bff6ff', '#7fd4ff'], gerak: 'gelembung', panel: '#06233f' },
    candi: { langit: ['#120c33', '#3a2670', '#b26ba6'], tanah: ['#2a1d4f', '#0c0820'], aksen: '#e6b8ff', hiasan: ['#f3dcff', '#b99cff'], gerak: 'kabut', panel: '#1a1138' },
    langit: { langit: ['#10123f', '#6a2f7d', '#ffb25c'], tanah: ['#4a2a6b', '#130a2c'], aksen: '#ffe08a', hiasan: ['#fff6cf', '#ffd27a'], gerak: 'debu', panel: '#1f1240' },
  };

  /** Lukis latar satu tema. pusat dan alas: posisi kaki penjaga. */
  function lukisLatar(ctx, W, H, nama, pusat, alas, skala) {
    const tema = TEMA[nama];
    const acakan = Supis.randomFrom(nama.length * 97 + 11);
    const horizon = alas - 18 * skala;
    ctx.fillStyle = gradasi(ctx, 0, horizon + 20, ...tema.langit);
    ctx.fillRect(0, 0, W, H);

    if (nama === 'rimba') {
      pijar(ctx, pusat, horizon - 10, Math.max(W, H) * 0.42, 'rgba(255, 214, 120, .85)', 0.8);
      ctx.globalAlpha = 0.09;
      ctx.fillStyle = '#fff3c4';
      for (let i = 0; i < 9; i++) {
        const x = pusat + (i - 4) * W * 0.13;
        j2(ctx, [[pusat + (i - 4) * 14, -20], [pusat + (i - 4) * 14 + 16, -20], [x + 60, horizon + 30], [x - 10, horizon + 30]]);
      }
      ctx.globalAlpha = 1;
      for (let lapis = 0; lapis < 3; lapis++) {
        const warna = ['#2f6f55', '#184a3c', '#0a2722'][lapis];
        for (let i = 0; i < 9 - lapis * 2; i++) {
          let x = (i + acakan() * 0.8) * (W / (8 - lapis * 2));
          if (lapis === 2) x = i < 2 ? acakan() * W * 0.13 : i < 5 ? W * (0.88 + acakan() * 0.13) : -99;
          const lebar = (9 + lapis * 11) * (0.7 + acakan() * 0.6) * skala;
          ctx.fillStyle = warna;
          j2(ctx, [[x - lebar * 0.5, -10], [x + lebar * 0.5, -10], [x + lebar * 0.75, horizon + 14 + lapis * 12], [x - lebar * 0.75, horizon + 14 + lapis * 12]]);
          for (let k = 0; k < 7; k++) {
            bulat(ctx, x + (acakan() - 0.5) * lebar * 6, acakan() * horizon * 0.34 - 8, lebar * (1 + acakan() * 1.1), warna, lebar * (0.5 + acakan() * 0.5));
          }
        }
      }
    } else if (nama === 'kawah') {
      pijar(ctx, pusat, horizon, Math.max(W, H) * 0.5, 'rgba(255, 120, 40, .8)', 0.8);
      ctx.fillStyle = '#3d0e18';
      j2(ctx, [[-20, horizon + 20], [W * 0.1, horizon - 90 * skala], [W * 0.24, horizon - 40 * skala], [pusat - 74 * skala, horizon - 200 * skala], [pusat + 74 * skala, horizon - 200 * skala], [W * 0.78, horizon - 50 * skala], [W * 0.92, horizon - 110 * skala], [W + 20, horizon + 20]]);
      pijar(ctx, pusat, horizon - 205 * skala, 150 * skala, 'rgba(255, 190, 80, .95)', 1);
      ctx.strokeStyle = '#ff7a2a';
      ctx.lineWidth = 5 * skala;
      ctx.lineCap = 'round';
      for (const arah of [-1, 0.2, 1]) {
        ctx.beginPath();
        ctx.moveTo(pusat + arah * 40 * skala, horizon - 200 * skala);
        for (let k = 1; k < 7; k++) ctx.lineTo(pusat + arah * (40 + k * 24) * skala + (acakan() - 0.5) * 18, horizon - (200 - k * 32) * skala);
        ctx.stroke();
      }
      for (let i = 0; i < 9; i++) bulat(ctx, pusat + (acakan() - 0.5) * 360 * skala, horizon - (225 + acakan() * 80) * skala, (34 + acakan() * 40) * skala, 'rgba(40, 10, 20, .5)', 22 * skala);
    } else if (nama === 'samudra') {
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = '#c8fbff';
      for (let i = 0; i < 7; i++) {
        const x = (i + acakan() * 0.6) * (W / 6);
        j2(ctx, [[x, -10], [x + 34 * skala, -10], [x - 60, H], [x - 170, H]]);
      }
      ctx.globalAlpha = 1;
      pijar(ctx, pusat, horizon - 60, Math.max(W, H) * 0.4, 'rgba(90, 230, 255, .55)', 0.8);
      for (let lapis = 0; lapis < 3; lapis++) {
        ctx.fillStyle = ['#0e5876', '#0a3d5e', '#062443'][lapis];
        ctx.beginPath();
        ctx.moveTo(-10, H);
        for (let x = -10; x <= W + 20; x += 24) {
          const tepi = Math.abs(x - pusat) / W;
          ctx.lineTo(x, horizon + 24 + lapis * 14 - tepi * tepi * (330 - lapis * 90) * skala - acakan() * 20 * skala);
        }
        ctx.lineTo(W + 20, H);
        ctx.fill();
      }
      const karang = ['#ff6f7d', '#ffb14d', '#b06bff', '#3fe0c5'];
      for (let i = 0; i < 12; i++) {
        const x = i % 2 ? W * (0.76 + acakan() * 0.26) : W * acakan() * 0.24;
        const tepi = Math.abs(x - pusat) / W;
        const y = horizon + 44 - tepi * tepi * 150 * skala;
        ctx.strokeStyle = karang[i % 4];
        ctx.globalAlpha = 0.75;
        ctx.lineCap = 'round';
        for (let k = -2; k <= 2; k++) {
          ctx.lineWidth = (8 - Math.abs(k)) * skala;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + k * 8 * skala, y - 26 * skala, x + k * 16 * skala, y - (54 + acakan() * 26 - Math.abs(k) * 8) * skala);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    } else if (nama === 'candi') {
      const bx = pusat + W * 0.23;
      pijar(ctx, bx, 74 * skala, 170 * skala, 'rgba(255, 236, 200, .8)', 0.9);
      bulat(ctx, bx, 74 * skala, 38 * skala, '#fff3d6');
      bulat(ctx, bx - 10 * skala, 66 * skala, 8 * skala, 'rgba(210, 180, 170, .5)');
      for (let i = 0; i < 60; i++) bulat(ctx, acakan() * W, acakan() * horizon * 0.7, 0.6 + acakan() * 1.3, 'rgba(255, 245, 255, .8)');
      const menara = (x, y, s, warna) => {
        ctx.fillStyle = warna;
        for (let k = 0; k < 7; k++) {
          const lebar = (78 - k * 10) * s;
          ctx.fillRect(x - lebar / 2, y - (k + 1) * 26 * s, lebar, 27 * s);
          ctx.fillRect(x - lebar / 2 - 5 * s, y - (k + 1) * 26 * s, lebar + 10 * s, 6 * s);
          if (k < 5) for (const sisi of [-1, 1]) j2(ctx, [[x + sisi * lebar * 0.5 - 5 * s, y - (k + 1) * 26 * s], [x + sisi * lebar * 0.5, y - (k + 1.6) * 26 * s], [x + sisi * lebar * 0.5 + 5 * s, y - (k + 1) * 26 * s]]);
        }
        j2(ctx, [[x - 9 * s, y - 182 * s], [x, y - 232 * s], [x + 9 * s, y - 182 * s]]);
      };
      for (const [dx, s, warna] of [[-0.42, 0.8, '#4a3486'], [0.4, 0.72, '#4a3486'], [-0.24, 0.62, '#5d4299'], [0.23, 0.6, '#5d4299'], [-0.34, 1.05, '#291b57'], [0.34, 1.1, '#291b57']]) menara(pusat + dx * W, horizon + 26, s * skala, warna);
      for (let i = 0; i < 6; i++) bulat(ctx, acakan() * W, horizon + 6 - i * 9, W * (0.24 + acakan() * 0.2), 'rgba(226, 190, 255, .13)', 16 * skala);
    } else {
      pijar(ctx, pusat, horizon - 80 * skala, Math.max(W, H) * 0.52, 'rgba(255, 220, 150, .85)', 0.8);
      bulat(ctx, pusat, horizon - 110 * skala, 128 * skala, 'rgba(255, 246, 214, .32)');
      bulat(ctx, pusat, horizon - 110 * skala, 112 * skala, 'rgba(255, 250, 230, .4)');
      for (let i = 0; i < 40; i++) bulat(ctx, acakan() * W, acakan() * horizon * 0.5, 0.6 + acakan() * 1.4, 'rgba(255, 255, 255, .85)');
      for (let lapis = 0; lapis < 4; lapis++) {
        const warna = ['rgba(255, 190, 170, .4)', 'rgba(214, 130, 190, .5)', 'rgba(130, 78, 170, .7)', '#4a2a78'][lapis];
        for (let i = 0; i < 12; i++) {
          const x = (i + acakan()) * (W / 11);
          const tepi = Math.abs(x - pusat) / W;
          bulat(ctx, x, horizon - 40 * skala + lapis * 20 - tepi * 90 * skala, (34 + acakan() * 38) * skala, warna, (20 + acakan() * 16) * skala);
        }
      }
      for (const [dx, y, s] of [[-0.37, 0.34, 1], [0.36, 0.26, 0.8]]) {
        const x = pusat + dx * W;
        const yy = horizon * y;
        ctx.fillStyle = '#39205f';
        j2(ctx, [[x - 48 * s * skala, yy], [x + 48 * s * skala, yy], [x + 14 * s * skala, yy + 46 * s * skala], [x - 10 * s * skala, yy + 54 * s * skala]]);
        bulat(ctx, x, yy, 48 * s * skala, '#7d56b0', 9 * s * skala);
        for (let k = 0; k < 4; k++) ctx.fillRect(x + (-7 + k) * s * skala, yy - (12 + k * 9) * s * skala, (14 - k * 2) * s * skala, 10 * s * skala);
      }
    }

    // Tanah dan alas batu penjaga.
    ctx.fillStyle = gradasi(ctx, horizon + 6, H, tema.tanah[0], tema.tanah[1]);
    ctx.beginPath();
    ctx.moveTo(-10, H + 10);
    ctx.lineTo(-10, horizon + 18);
    ctx.quadraticCurveTo(pusat, horizon - 4, W + 10, horizon + 18);
    ctx.lineTo(W + 10, H + 10);
    ctx.fill();
    if (nama === 'kawah') {
      ctx.strokeStyle = '#ff8a35';
      for (let i = 0; i < 9; i++) {
        let x = acakan() * W;
        let y = horizon + 34 + acakan() * (H - horizon) * 0.5;
        ctx.lineWidth = 1.5 + acakan() * 2.5;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 5; k++) ctx.lineTo((x += 14 + acakan() * 20), (y += (acakan() - 0.5) * 20));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    const lebar = 128 * skala;
    bulat(ctx, pusat, alas + 13 * skala, lebar * 1.12, 'rgba(0, 0, 0, .4)', 27 * skala);
    bulat(ctx, pusat, alas + 9 * skala, lebar, tema.tanah[1], 24 * skala);
    bulat(ctx, pusat, alas, lebar, gradasi(ctx, alas - 22 * skala, alas + 22 * skala, tema.aksen, tema.tanah[0]), 22 * skala);
    bulat(ctx, pusat, alas, lebar * 0.92, gradasi(ctx, alas - 20 * skala, alas + 20 * skala, tema.tanah[0], tema.tanah[1]), 18 * skala);
    ctx.save();
    ctx.translate(pusat, alas);
    ctx.scale(1, 0.17);
    ctx.strokeStyle = tema.aksen;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * lebar * 0.72, Math.sin(a) * lebar * 0.72, lebar * 0.13, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    // Tepi gelap supaya kartu dan angka menonjol.
    const g = ctx.createRadialGradient(pusat, alas - 90 * skala, H * 0.2, pusat, H * 0.45, Math.max(W, H) * 0.72);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(4, 2, 12, .72)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = gradasi(ctx, alas + 10, H, 'rgba(6, 3, 14, 0)', 'rgba(6, 3, 14, .78)');
    ctx.fillRect(0, alas + 10, W, H - alas);
  }

  function j2(ctx, titik) {
    ctx.beginPath();
    titik.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
  }

  /* ---------- Keadaan layar ---------- */

  const { sound } = Supis;
  const diam = Supis.reducedMotion;
  // Hiasan memakai acak sendiri, supaya urutan Math.random milik duel (yang disamakan saat battle) tidak bergeser.
  const hias = Supis.randomFrom(20251);
  const angkaTeks = (nilai) => Supis.formatNumber(Math.round(nilai));
  const kaliTeks = (nilai) => Supis.formatNumber(Math.round(nilai * 10) / 10);
  const jepit = (nilai, bawah, atas) => Math.max(bawah, Math.min(atas, nilai));
  const halus = (p) => 1 - Math.pow(1 - p, 3);
  const mental = (p) => 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);

  // Tangga nada slendro: hitungan kombo naik seperti gamelan.
  const nada = (langkah) => [1, 1.149, 1.32, 1.516, 1.741][langkah % 5] * Math.pow(2, Math.floor(langkah / 5));
  sound.define({
    'naga-pilih': [['triangle', 520, 640, 0.06, 0.22, 0], ['noise', 3000, 1800, 0.03, 0.14, 0]],
    'naga-lepas': [['triangle', 460, 340, 0.06, 0.18, 0]],
    'naga-lonceng': [['sine', 523, 523, 0.34, 0.28, 0], ['sine', 1412, 1404, 0.16, 0.1, 0], ['triangle', 1046, 1046, 0.1, 0.09, 0]],
    'naga-sambung': [['triangle', 784, 1175, 0.08, 0.17, 0], ['sine', 2093, 2093, 0.1, 0.08, 0.02]],
    'naga-jimat': [['sine', 659, 659, 0.2, 0.22, 0], ['sine', 988, 988, 0.26, 0.17, 0.05], ['sine', 1760, 1750, 0.2, 0.09, 0.08]],
    'naga-ganda': [['sawtooth', 196, 392, 0.16, 0.13, 0], ['triangle', 784, 1568, 0.22, 0.24, 0.03], ['noise', 1800, 5200, 0.16, 0.17, 0]],
    'naga-gong': [['sine', 98, 94, 0.9, 0.55, 0], ['sine', 196, 190, 0.6, 0.24, 0], ['triangle', 277, 270, 0.4, 0.11, 0], ['noise', 900, 140, 0.24, 0.4, 0]],
    'naga-terkam': [['noise', 400, 3200, 0.3, 0.42, 0], ['sawtooth', 140, 420, 0.25, 0.14, 0]],
    'naga-tahan': [['noise', 1600, 500, 0.1, 0.32, 0], ['triangle', 330, 294, 0.2, 0.32, 0], ['sine', 660, 660, 0.2, 0.13, 0.03]],
    'naga-tarik': [['noise', 2600, 4200, 0.05, 0.17, 0]],
    'naga-pukul': [['sawtooth', 180, 70, 0.24, 0.2, 0], ['noise', 800, 160, 0.22, 0.5, 0]],
    'naga-siaga': [['sawtooth', 90, 180, 0.4, 0.17, 0], ['square', 180, 240, 0.3, 0.06, 0.1]],
    'naga-mantra': [['sine', 330, 247, 0.3, 0.24, 0], ['sine', 349, 262, 0.3, 0.16, 0.04]],
    'naga-napas': [['noise', 500, 2600, 0.4, 0.34, 0], ['sawtooth', 110, 330, 0.34, 0.13, 0]],
    'naga-tumbang': [['noise', 2400, 80, 0.8, 0.65, 0], ['sine', 98, 60, 0.9, 0.5, 0], ['triangle', 523, 523, 0.1, 0.2, 0.2], ['triangle', 687, 687, 0.1, 0.2, 0.3], ['triangle', 911, 911, 0.4, 0.2, 0.4]],
  });

  const shell = Supis.mount({
    id: 'dek-naga',
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'turn', label: 'Giliran', value: '-' },
      { id: 'best', label: 'Rekor', value: Supis.scores.text('dek-naga') },
    ],
    pausable: true,
    campaign,
    intro: { title: 'Dek Naga', text: 'Rangkai kartu yang cocok, lalu lepaskan nagamu.' },
    onStart: ({ level }) => mulai(level),
    onReady() {
      siapkan(shell ? shell.level : 1);
      shell.setHud('best', Supis.scores.text('dek-naga'));
    },
  });

  const view = Supis.canvas(shell.stage, 960, 600, 'Duel kartu Dek Naga');
  const { canvas } = view;
  let { ctx } = view;
  let skin = Supis.skins.data('dek-naga');
  const { lambang, kotak, UNSUR } = skin;

  let L = null; // tata letak
  let duel = null;
  let tanding = null;
  let aksiLawan = null;
  if (shell.net) shell.net.listen((data) => {
    if (tanding && shell.net.active) tanding.terima(data);
  });
  let tema = TEMA.rimba;
  let namaTema = 'rimba';
  let pilihan = []; // id kartu terpilih
  let ramal = null;
  let urutan = 'angka';
  let fokus = -1;
  let sorot = null; // yang ditunjuk mouse
  let saran = [];
  let mode = 'siap'; // siap, pilih, main (animasi), menunggu, jimat, panduan
  let halaman = 0;
  let jimatDibuka = 0;
  let jimatDitunjuk = null; // { id, sisa }
  let pesan = null; // { teks, sisa }
  let papan = null; // pemberitahuan di tengah { judul, isi, warna, umur, lama }
  let laju = 1;
  let waktu = 0;
  let selesaiLevel = 1;
  let solo = true;

  const layar = { musuh: 1, bayangMusuh: 1, zirah: 0, nyawa: NYAWA, bayangNyawa: NYAWA, perisai: 0, energi: 0, racun: 0, buang: 0, niat: null, berikut: null, kebal: null, skor: 0 };
  const monster = { marah: 0, luka: 0, dorong: 0, terkam: 0, muncul: 0, mati: 0, rupa: 0, getar: 0 };
  const hitungan = { ada: 0, nama: '', tenaga: 0, kali: 0, denyutT: 0, denyutK: 0, satu: 0, total: 0, warna: '#fff', baris: '' };
  const meja = [];
  const tampilan = new Map(); // id kartu: posisi di layar
  const terbang = []; // kartu yang dibuang
  const butir = [];
  const tulisan = [];
  const antrean = [];
  let guncang = 0;
  let kilat = 0;
  let henti = 0;

  /* ---------- Tata letak ---------- */

  function ruang() {
    const arena = Supis.bot || shell.root.closest('.arena');
    if (arena) {
      const kotakan = shell.stage.parentElement;
      return [kotakan.clientWidth || 600, kotakan.clientHeight || 600];
    }
    const lebar = shell.root.clientWidth || innerWidth;
    if (innerWidth < 600 && innerHeight > innerWidth) return [lebar - 8, innerHeight - 56 - 72 - 8];
    if (innerWidth >= 1000 && innerHeight > 520) return [lebar - 184, innerHeight - 168];
    if (innerHeight <= 520) return [lebar - 130, innerHeight - 32];
    return [lebar - 16, innerHeight - 222];
  }

  function tata() {
    const [lebar, tinggi] = ruang();
    const nisbah = lebar / Math.max(1, tinggi);
    const lebarMode = nisbah > 1.22;
    let W;
    let H;
    if (lebarMode) {
      H = Math.round(jepit(tinggi, 430, 600));
      W = Math.round(H * jepit(nisbah, 1.25, 2.05));
    } else {
      W = 420;
      H = Math.round(W / Math.max(nisbah, 0.5));
      if (H < 520) {
        H = 520;
        W = Math.round(H * nisbah);
      }
    }
    if (L && L.W === W && L.H === H) return;
    L = lebarMode ? tataLebar(W, H) : tataTegak(W, H);
    L.lebar = lebarMode;
    view.setSize(W, H);
    latar = null;
    sprite.clear();
    for (const item of tampilan.values()) item.baru = true;
  }

  function tombol(id, x, y, w, h, label, ikon, warna) {
    return { id, x, y, w, h, label, ikon, warna, tekan: 0 };
  }

  function tataLebar(W, H) {
    const kananW = 172;
    const kiriW = 146;
    const x0 = kiriW + 18;
    const x1 = W - kananW - 18;
    const pusat = (x0 + x1) / 2;
    let kh = Math.min(128, H * 0.215);
    let kw = kh * 0.7;
    const jarak = Math.min(kw + 8, (x1 - x0 - kw) / 7);
    if (jarak < kw * 0.72) kw = jarak / 0.72;
    kh = Math.min(kh, kw * 1.5);
    const tanganY = H - 12 - kh / 2;
    const mh = Math.min(62, H * 0.108);
    const rantaiY = H - 12 - kh - 28 - mh / 2;
    const rumusY = rantaiY - mh / 2 - 22;
    const atas = 56;
    const bawah = rumusY - 20;
    const skala = jepit((bawah - atas) / 245, 0.5, 1.3);
    const hitungY = atas + 60;
    const mejaH = Math.min(120, ((x1 - x0) / 5 - 16) * 1.36, H - 12 - kh - 30 - hitungY - 84);
    const kx = W - kananW - 10;
    const kecil = (kananW - 8) / 2;
    const kiriB = H - 12;
    return {
      W, H, pusat, kw, kh, atas, bawah, skala, mh, mw: mh * 0.74, rantaiY, rumusY,
      alas: bawah - 14, penjagaY: bawah - 14 - 98 * skala,
      tangan: Array.from({ length: 8 }, (_, i) => ({ x: pusat + (i - 3.5) * jarak, y: tanganY + Math.abs(i - 3.5) * Math.abs(i - 3.5) * 0.9, r: (i - 3.5) * 0.018 })),
      hp: { x: pusat - Math.min(210, (x1 - x0) / 2 - 30), y: 30, w: Math.min(420, x1 - x0 - 60), h: 17 },
      niat: { x: Math.min(x1 - 128, pusat + 92 * skala + 14), y: atas + 12, w: 136 },
      kiri: { x: 10, y: 10, w: kiriW },
      jimat: { x: 10, y: 122, w: kiriW, h: H - 122 - 176, kolom: H - 122 - 176 > 230 ? 1 : 2 },
      tabel: { x: kx, y: 10, w: kananW, h: H - 170 },
      meja: { y: hitungY + 84 + mejaH / 2, kw: mejaH / 1.36 },
      hitung: { x: pusat, y: hitungY },
      tombol: [
        tombol('serang', kx, H - 12 - 68, kananW, 68, 'SERANG', 'serang', ['#ff6b4a', '#c21f35', '#6b0c1e']),
        tombol('tahan', kx, H - 12 - 68 - 8 - 58, kecil, 58, 'Tahan', 'tahan', ['#5cb8ff', '#1d62c4', '#0b2a66']),
        tombol('buang', kx + kecil + 8, H - 12 - 68 - 8 - 58, kecil, 58, 'Buang', 'buang', ['#a99a92', '#5d4f55', '#2a2129']),
        tombol('rona', 10, kiriB - 44 - 8 - 48 - 8 - 48, kiriW, 48, 'Rona', 'rona', ['#c98bff', '#7a3bc9', '#331066']),
        tombol('napas', 10, kiriB - 44 - 8 - 48, kiriW, 48, 'Napas', 'napas', ['#ffb648', '#dd6a12', '#6b2604']),
        tombol('urut', 10, kiriB - 44, kiriW / 2 - 4, 44, 'Urut', 'urut', ['#6f7a94', '#3a4460', '#171d30']),
        tombol('panduan', 10 + kiriW / 2 + 4, kiriB - 44, kiriW / 2 - 4, 44, 'Info', 'tanya', ['#6f7a94', '#3a4460', '#171d30']),
      ],
    };
  }

  function tataTegak(W, H) {
    const satu = W >= 540;
    const bh = 56;
    const tombolY = H - 8 - bh;
    let kh = satu ? Math.min(104, H * 0.18) : jepit(H * 0.137, 70, 108);
    let kw = Math.min(kh * 0.8, satu ? (W - 24) / 8 - 6 : 88);
    kh = Math.min(kh, kw * 1.5);
    const baris = satu ? 1 : 2;
    const sela = 14; // ruang supaya kartu terpilih tidak menutupi baris atasnya
    const tanganH = kh * baris + (baris - 1) * sela;
    const tanganAtas = tombolY - 9 - tanganH;
    const pusat = W / 2;
    const batangY = tanganAtas - 14 - 22;
    const mh = jepit(H * 0.075, 44, 58);
    const rantaiY = batangY - 9 - mh / 2;
    const rumusY = rantaiY - mh / 2 - 17;
    const atas = 48;
    const bawah = rumusY - 16;
    const skala = jepit((bawah - atas) / 225, 0.42, 1.35);
    const hitungY = Math.max(atas + 54, atas + (bawah - atas) * 0.2);
    const mejaH = Math.min(103, ((W - 24) / 5 - 8) * 1.36, batangY - 34 - hitungY - 72);
    const lebarKolom = (W - 20) / (satu ? 8 : 4);
    const sw = 64;
    const tengah = W - 16 - sw * 4 - 24;
    return {
      W, H, pusat, kw, kh, atas, bawah, skala, mh, mw: mh * 0.74, rantaiY, rumusY, satu,
      alas: bawah - 8, penjagaY: bawah - 8 - 98 * skala,
      tangan: Array.from({ length: 8 }, (_, i) => {
        const kolom = satu ? i : i % 4;
        return { x: 10 + lebarKolom * (kolom + 0.5), y: tanganAtas + kh / 2 + (satu ? 0 : Math.floor(i / 4) * (kh + sela)), r: 0 };
      }),
      hp: { x: 12, y: 26, w: W - 24, h: 15 },
      niat: { x: W - 12 - 128, y: atas + 8, w: 128 },
      batang: { x: 10, y: batangY, w: W - 20 },
      jimat: { x: 8, y: atas + 8, w: 40, h: bawah - atas - 52, kolom: 1, medali: true },
      meja: { y: Math.max(hitungY + 72 + mejaH / 2, Math.min(atas + (bawah - atas) * 0.66, batangY - 34 - mejaH / 2)), kw: mejaH / 1.36 },
      hitung: { x: pusat, y: hitungY },
      tombol: [
        tombol('rona', 8, tombolY, sw, bh, 'Rona', 'rona', ['#c98bff', '#7a3bc9', '#331066']),
        tombol('napas', 8 + sw + 6, tombolY, sw, bh, 'Napas', 'napas', ['#ffb648', '#dd6a12', '#6b2604']),
        tombol('serang', 8 + sw * 2 + 12, tombolY - 2, tengah, bh + 2, 'SERANG', 'serang', ['#ff6b4a', '#c21f35', '#6b0c1e']),
        tombol('tahan', 8 + sw * 2 + 18 + tengah, tombolY, sw, bh, 'Tahan', 'tahan', ['#5cb8ff', '#1d62c4', '#0b2a66']),
        tombol('buang', 8 + sw * 3 + 24 + tengah, tombolY, sw, bh, 'Buang', 'buang', ['#a99a92', '#5d4f55', '#2a2129']),
        tombol('panduan', 8, rumusY - 27, 46, 44, '', 'tanya', ['#6f7a94', '#3a4460', '#171d30']),
        tombol('urut', W - 54, rumusY - 27, 46, 44, '', 'urut', ['#6f7a94', '#3a4460', '#171d30']),
      ],
    };
  }

  /* ---------- Gambar yang disimpan ---------- */

  let latar = null;
  let S = 1; // piksel per satuan logis
  let fk = 12; // ukuran huruf kecil yang masih terbaca
  const sprite = new Map();
  const kertas = document.createElement('canvas');
  const kertasCtx = kertas.getContext('2d');

  function gambarKartu(tujuan, isi, w, h, angka) {
    const kunci = isi.w + '|' + isi.n + '|' + isi.u + '|' + (angka === undefined ? '' : angka) + '|' + Math.round(w);
    let gambar = sprite.get(kunci);
    if (!gambar) {
      if (sprite.size > 220) sprite.clear();
      gambar = document.createElement('canvas');
      gambar.width = Math.ceil(w * S * 1.08);
      gambar.height = Math.ceil(h * S * 1.08);
      const g = gambar.getContext('2d');
      g.scale(gambar.width / w, gambar.height / h);
      skin.kartu(g, w, h, isi, angka);
      sprite.set(kunci, gambar);
    }
    tujuan.drawImage(gambar, 0, 0, w, h);
  }

  /** Bagian layar yang jarang berubah digambar sekali lalu ditempel. Kuncinya memuat semua yang memengaruhi gambarnya. */
  function simpan(id, kunci, x, y, w, h, gambar) {
    const x0 = Math.floor(x * S) / S;
    const y0 = Math.floor(y * S) / S;
    const lengkap = [kunci, x0, y0, w, h, fk].join('|');
    let isi = sprite.get('ui-' + id);
    if (!isi) sprite.set('ui-' + id, (isi = { kertas: document.createElement('canvas'), kunci: '' }));
    if (isi.kunci !== lengkap) {
      isi.kunci = lengkap;
      isi.kertas.width = Math.ceil(w * S) + 1;
      isi.kertas.height = Math.ceil(h * S) + 1;
      const utama = ctx;
      ctx = isi.kertas.getContext('2d');
      ctx.setTransform(S, 0, 0, S, -x0 * S, -y0 * S);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      gambar();
      ctx = utama;
    }
    ctx.drawImage(isi.kertas, x0, y0, isi.kertas.width / S, isi.kertas.height / S);
  }

  document.addEventListener('supis:skin', () => {
    skin = Supis.skins.data('dek-naga');
    sprite.clear();
  });

  function teks(isi, x, y, ukuran, warna, rata, tebal, garis) {
    ctx.font = (tebal || 600) + ' ' + ukuran + 'px ' + (tebal === 400 ? 'Bungee' : 'Lexend') + ', sans-serif';
    ctx.textAlign = rata || 'left';
    ctx.textBaseline = 'middle';
    if (garis) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, ukuran * 0.2);
      ctx.strokeStyle = garis === true ? '#14060f' : garis;
      ctx.strokeText(isi, x, y);
    }
    ctx.fillStyle = warna;
    ctx.fillText(isi, x, y);
  }

  /** Teks yang dipecah ke beberapa baris. Mengembalikan jumlah barisnya. */
  function paragraf(isi, x, y, lebar, ukuran, warna, rata, jarak, tebal) {
    ctx.font = (tebal || 500) + ' ' + ukuran + 'px Lexend, sans-serif';
    const baris = [];
    let jalan = '';
    for (const kata of isi.split(' ')) {
      const coba = jalan ? jalan + ' ' + kata : kata;
      if (ctx.measureText(coba).width > lebar && jalan) {
        baris.push(jalan);
        jalan = kata;
      } else jalan = coba;
    }
    baris.push(jalan);
    baris.forEach((item, index) => teks(item, x, y + index * (jarak || ukuran * 1.3), ukuran, warna, rata, tebal || 500));
    return baris.length;
  }

  function panel(x, y, w, h, r, pekat, garis) {
    kotak(ctx, x, y, w, h, r);
    ctx.globalAlpha = pekat === undefined ? 0.82 : pekat;
    ctx.fillStyle = tema.panel;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = garis || 'rgba(255, 216, 130, .5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /* ---------- Efek ---------- */

  function percik(x, y, banyak, warna, tenaga, bentuk) {
    if (diam) banyak = Math.min(4, Math.ceil(banyak / 5));
    for (let i = 0; i < banyak && butir.length < 190; i++) {
      const a = hias() * TAU;
      const v = tenaga * (0.25 + hias() * 0.85);
      butir.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - tenaga * 0.25, r: 1.6 + hias() * 3.4, warna: warna[Math.floor(hias() * warna.length)], umur: 0, lama: 0.45 + hias() * 0.6, bentuk: bentuk || (i % 3 ? 0 : 1), berat: 260 });
    }
  }

  function tulis(isi, x, y, ukuran, warna, lama, gerak) {
    if (tulisan.length > 26) tulisan.shift();
    tulisan.push({ isi, x, y, ukuran, warna, umur: 0, lama: lama || 0.9, gerak: gerak || 34 });
  }

  function goyang(kuat) {
    if (!diam) guncang = Math.max(guncang, kuat);
  }

  function umumkan(judul, isi, warna, lama) {
    papan = { judul, isi, warna: warna || '#ffd873', umur: 0, lama: lama || 1.5 };
  }

  const ingatkan = (isi) => { pesan = { isi, sisa: 1.8 }; };

  /* Naga peliharaan: kepala mengejar sasaran, badan mengikuti seperti tali. */
  const naga = { titik: Array.from({ length: 36 }, (_, i) => ({ x: -60 - i * 7, y: 200 })), sasaran: null, kejar: 5, buka: 0, besar: 10, tampak: 1 };

  function gerakNaga(dt) {
    naga.besar = L.lebar ? 10.5 * Math.min(1.1, L.skala + 0.1) : 7 + L.skala * 2;
    const ruas = naga.besar * 0.78;
    const kepala = naga.titik[0];
    let { sasaran } = naga;
    if (!sasaran) {
      const p = waktu * 0.75;
      const lebar = Math.min(L.W * 0.4, 165 * L.skala);
      sasaran = { x: L.pusat + Math.sin(p) * lebar, y: L.penjagaY + Math.sin(p * 2) * 62 * L.skala - 6 };
    }
    const k = 1 - Math.exp(-dt * (naga.sasaran ? naga.kejar : 2.6));
    kepala.x += (sasaran.x - kepala.x) * k;
    kepala.y += (sasaran.y - kepala.y) * k;
    for (let i = 1; i < naga.titik.length; i++) {
      const a = naga.titik[i - 1];
      const b = naga.titik[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > ruas) {
        b.x = a.x + (dx / d) * ruas;
        b.y = a.y + (dy / d) * ruas;
      }
    }
  }

  /* ---------- Antrean animasi ---------- */

  /** Tambah satu babak animasi: lama detik, saat mulai, tiap langkah (0..1), saat selesai. */
  function jadwal(lama, mulaiFn, jalan, selesai) {
    antrean.push({ lama: Math.max(0.01, lama), mulaiFn, jalan, selesai, t: 0, sudah: false });
  }

  function jalankan(dt) {
    let sisa = dt * laju;
    while (antrean.length && sisa > 0) {
      const babak = antrean[0];
      if (!babak.sudah) {
        babak.sudah = true;
        if (babak.mulaiFn) babak.mulaiFn();
        if (antrean[0] !== babak) return; // ronde diganti di tengah jalan
      }
      babak.t += sisa;
      const p = Math.min(1, babak.t / babak.lama);
      if (babak.jalan) babak.jalan(p);
      if (babak.t < babak.lama) return;
      sisa = babak.t - babak.lama;
      antrean.shift();
      if (babak.selesai) babak.selesai();
    }
    if (!antrean.length) laju = 1;
  }

  const sibuk = () => antrean.length > 0;

  /* ---------- Alur duel ---------- */

  function salin() {
    const { musuh } = duel;
    Object.assign(layar, { musuh: Math.max(0, musuh.nyawa), zirah: musuh.zirah, nyawa: duel.nyawa, perisai: duel.perisai, energi: duel.energi, racun: duel.racun, buang: duel.buang, niat: musuh.niat, berikut: musuh.berikut, kebal: musuh.kebal, skor: duel.skor() });
    monster.rupa = duel.def.sifat.bos === 'amuk' ? (musuh.nyawa < musuh.penuh / 2 ? 1 : 0) : musuh.rupa;
    papanAngka();
  }

  function papanAngka() {
    if (tanding) return;
    shell.setHud('score', layar.skor);
    shell.setHud('turn', Math.max(1, duel.giliran) + '/' + duel.def.patokan);
  }

  function siapkan(level, partai = null) {
    antrean.length = meja.length = terbang.length = butir.length = tulisan.length = 0;
    tampilan.clear();
    pilihan = [];
    saran = [];
    ramal = null;
    fokus = -1;
    papan = pesan = jimatDitunjuk = null;
    laju = 1;
    guncang = kilat = henti = 0;
    naga.sasaran = null;
    naga.buka = 0;
    Object.assign(hitungan, { ada: 0, satu: 0 });
    Object.assign(monster, { marah: 0, luka: 0, dorong: 0, terkam: 0, muncul: 0, mati: 0, rupa: 0, getar: 0 });
    selesaiLevel = level;
    tanding = partai;
    aksiLawan = null;
    duel = partai ? partai.aku : null;
    const def = duel ? duel.def : campaign[level - 1];
    if (namaTema !== BABAK[def.babak].tema) {
      namaTema = BABAK[def.babak].tema;
      latar = null;
    }
    tema = TEMA[namaTema];
    mode = 'siap';
    Object.assign(layar, { musuh: def.nyawa, bayangMusuh: def.nyawa, zirah: 0, nyawa: NYAWA, bayangNyawa: NYAWA, perisai: 0, energi: 1, racun: 0, buang: 3, niat: null, berikut: null, kebal: def.sifat.kebal === undefined ? null : def.sifat.kebal, skor: 0 });
    tata();
  }

  function mulai(level) {
    if (shell.duel && shell.duel.active) {
      const online = shell.net.active;
      siapkan(level, buatTanding({
        seed: shell.duel.seed, skill: shell.duel.skill, randomFrom: Supis.randomFrom,
        first: !online || shell.net.first,
        publish: online ? (data) => shell.net.publish(data) : null,
      }));
      solo = false;
      mode = 'main';
      salin();
      layar.bayangNyawa = duel.nyawa;
      monster.muncul = 1;
      bagikan(duel.tangan, []);
      jadwal(0.01, null, null, lanjut);
      return;
    }
    siapkan(level);
    const def = campaign[level - 1];
    duel = buatDuel(def);
    duel.mulai();
    solo = !Supis.bot;
    mode = 'main';
    const baru = baruDi(level);
    const kabar = [...baru.ukiran.map((id) => UKIRAN[id].nama + ': ' + UKIRAN[id].teks), ...baru.jimat.map((id) => 'Jimat ' + JIMAT[id].nama)];
    salin();
    jadwal(def.bos ? 1.9 : 1.5, () => {
      umumkan(def.name, def.bos ? SIFAT[def.sifat.bos].nama + ': ' + SIFAT[def.sifat.bos].teks : kabar.length ? 'Baru! ' + kabar.slice(0, 2).join('. ') : 'Babak ' + (def.babak + 1) + ', ' + BABAK[def.babak].nama, def.bos ? '#ff7a5c' : tema.aksen, def.bos ? 1.9 : 1.5);
      sound.play(def.bos ? 'naga-siaga' : 'naga-jimat', def.bos ? 0.8 : 1);
    }, (p) => { monster.muncul = halus(Math.min(1, p * 1.8)); });
    bagikan(duel.tangan, []);
    jadwal(0.01, null, null, lanjut);
  }

  /** Kartu baru terbang dari tumpukan satu per satu. */
  function bagikan(baru, terikat) {
    baru.forEach((kartu, index) => {
      tampilan.set(kartu.id, { x: L.W + 60, y: L.H * 0.62, r: 1.2, s: 0.7, tunda: 9 });
      jadwal(0.055, () => {
        const item = tampilan.get(kartu.id);
        if (item) item.tunda = 0;
        sound.play('naga-tarik', 1 + index * 0.05);
      });
    });
    if (terikat.length) jadwal(0.35, () => {
      sound.play('naga-mantra', 1.3);
      for (const kartu of terikat) {
        const item = tampilan.get(kartu.id);
        if (item) percik(item.tx || L.pusat, item.ty || L.H - 80, 6, ['#c08bff', '#6b3bb0'], 120);
      }
    });
  }

  /** Setelah animasi selesai: teruskan sesuai fase duel. */
  function lanjut() {
    aksiLawan = null;
    salin();
    if (duel.fase === 'tamat') akhir();
    else if (duel.fase === 'jimat') {
      mode = 'jimat';
      jimatDibuka = 0;
      fokus = 0;
      sound.play('naga-jimat', 0.8);
    } else if (tanding && duel.fase === 'musuh') {
      mode = 'menunggu';
      canvas.setAttribute('aria-label', 'Dek Naga, giliran lawan. Nyawa ' + duel.nyawa + ', nyawa lawan ' + duel.musuh.nyawa + '.');
      if (!shell.net.active) jadwal(0.65);
    } else if (duel.fase === 'musuh') {
      mode = 'main';
      giliranMusuh(duel.giliranMusuh());
    } else {
      mode = 'pilih';
      fokus = -1;
      saran = solo && duel.def.level <= 2 && duel.giliran <= 3 ? saranSerang(duel, 1, hias).ids : [];
      hitungUlang();
      canvas.setAttribute('aria-label', 'Dek Naga, giliran ' + duel.giliran + '. Nyawa ' + duel.nyawa + ', nyawa lawan ' + duel.musuh.nyawa + '. Tangan: ' + tanganUrut().map((kartu) => WARNA[kartu.w] + ' ' + kartu.n).join(', '));
    }
  }

  function hitungUlang() {
    pilihan = pilihan.filter((id) => duel.tangan.some((kartu) => kartu.id === id && !kartu.kunci));
    ramal = pilihan.length ? duel.ramal(pilihan) : null;
  }

  const tanganUrut = () => (duel ? duel.tangan.slice().sort((a, b) => (urutan === 'angka' ? a.n - b.n || a.w - b.w : a.w - b.w || a.n - b.n)) : []);

  function pilihKartu(kartu) {
    if (mode !== 'pilih' || !kartu) return;
    if (kartu.kunci) {
      ingatkan('Kartu ini terikat sampai giliran berikut');
      sound.play('error');
      return;
    }
    const at = pilihan.indexOf(kartu.id);
    if (at >= 0) {
      pilihan.splice(at, 1);
      sound.play('naga-lepas');
    } else if (pilihan.length >= PILIH) {
      ingatkan('Paling banyak 5 kartu');
      sound.play('error');
      return;
    } else {
      pilihan.push(kartu.id);
      sound.play('naga-pilih', nada(pilihan.length - 1));
      const item = tampilan.get(kartu.id);
      if (item) percik(item.x, item.y - L.kh * 0.4, 5, skin.percik, 90);
    }
    hitungUlang();
  }

  /** Semua yang membuang kartu dari tangan memindahkan gambarnya ke daftar kartu terbang. */
  function lempar(kartu, arah) {
    for (const item of kartu) {
      const v = tampilan.get(item.id);
      tampilan.delete(item.id);
      if (v) terbang.push({ kartu: Object.assign({}, item), x: v.x, y: v.y, r: v.r, vx: (hias() - 0.5) * 160, vy: arah * (260 + hias() * 160), vr: (hias() - 0.5) * 7, umur: 0 });
    }
  }

  const aksi = {
    serang() {
      if (!pilihan.length) return ingatkan('Pilih kartu dulu');
      const asal = new Map(pilihan.map((id) => [id, Object.assign({}, tampilan.get(id))]));
      const kejadian = tanding ? tanding.mainkan('serang', pilihan) : duel.serang(pilihan);
      if (!kejadian) return undefined;
      mode = 'main';
      for (const id of pilihan) tampilan.delete(id);
      pilihan = [];
      saran = [];
      ramal = null;
      return animasiSerang(kejadian, asal);
    },
    tahan() {
      if (!pilihan.length) return ingatkan('Pilih kartu untuk jadi perisai');
      const kejadian = tanding ? tanding.mainkan('tahan', pilihan) : duel.tahan(pilihan);
      if (!kejadian) return undefined;
      mode = 'main';
      pilihan = [];
      ramal = null;
      lempar(kejadian.kartu, -1);
      jadwal(0.55, () => {
        sound.play('naga-tahan');
        layar.perisai = duel.perisai;
        layar.energi = duel.energi;
        const x = L.lebar ? L.kiri.x + 70 : L.pusat;
        const y = L.lebar ? 60 : L.batang.y;
        percik(x, y, 18, ['#8fd6ff', '#ffffff', '#3f8cff'], 200);
        tulis('+' + kejadian.nilai + ' perisai', L.pusat, L.rumusY - 10, 24, '#9fe0ff', 1.1);
      });
      jadwal(0.15, null, null, lanjut);
      return undefined;
    },
    buang() {
      if (duel.buang < 1) return ingatkan('Buang habis, bertambah 1 tiap giliran');
      if (!pilihan.length) return ingatkan('Pilih kartu yang mau dibuang');
      const kejadian = tanding ? tanding.mainkan('buang', pilihan) : duel.buangKartu(pilihan);
      if (!kejadian) return undefined;
      mode = 'main';
      pilihan = [];
      saran = [];
      ramal = null;
      lempar(kejadian.kartu, 1);
      layar.buang = duel.buang;
      sound.play('naga-lepas', 0.8);
      jadwal(0.12);
      bagikan(kejadian.baru, []);
      jadwal(0.05, null, null, lanjut);
      return undefined;
    },
    rona() {
      if (duel.energi < BIAYA_RONA + (duel.napas ? BIAYA_NAPAS : 0)) return ingatkan('Rona butuh ' + BIAYA_RONA + ' Energi');
      const kejadian = tanding ? tanding.mainkan('rona', pilihan) : duel.rona(pilihan);
      if (!kejadian) return ingatkan('Pilih kartu beda warna untuk disamakan');
      layar.energi = duel.energi;
      sound.play('naga-ganda', 1.2);
      for (const kartu of kejadian.kartu) {
        const v = tampilan.get(kartu.id);
        if (v) {
          v.cat = 1;
          percik(v.x, v.y, 14, [UNSUR[kejadian.w].terang, '#ffffff', UNSUR[kejadian.w].utama], 180);
        }
      }
      hitungUlang();
      return undefined;
    },
    napas() {
      const kejadian = tanding ? tanding.mainkan('napas', pilihan) : duel.napasNaga();
      if (!kejadian) return ingatkan('Napas Naga butuh ' + BIAYA_NAPAS + ' Energi');
      if (kejadian.aktif) {
        sound.play('naga-napas');
        tulis('Serangan berikut Kali x' + (duel.jimat.jantung ? 3 : 2), L.pusat, L.rumusY - 34, 20, '#ffc25c', 1.2);
        percik(naga.titik[0].x, naga.titik[0].y, 20, ['#ffb648', '#ff6a2e', '#fff0b0'], 220);
      } else sound.play('naga-lepas');
      hitungUlang();
      return undefined;
    },
    urut() {
      urutan = urutan === 'angka' ? 'warna' : 'angka';
      sound.play('naga-tarik');
      ingatkan('Diurutkan menurut ' + urutan);
    },
    panduan() {
      modeSebelum = mode;
      mode = 'panduan';
      halaman = 0;
      sound.play('click');
    },
  };
  let modeSebelum = 'pilih';

  function tutupPanduan() {
    mode = modeSebelum;
    sound.play('click');
  }

  function lakukan(id) {
    if (mode !== 'pilih' && !(id === 'panduan' && mode === 'jimat')) return;
    const item = L.tombol.find((calon) => calon.id === id);
    if (item) item.tekan = 1;
    aksi[id]();
  }

  function pilihJimat(id) {
    if (mode !== 'jimat' || jimatDibuka < 0.5 || !duel.ambilJimat(id)) return;
    mode = 'main';
    sound.play('naga-ganda');
    kilat = diam ? 0 : 0.3;
    umumkan(JIMAT[id].nama, JIMAT[id].teks, '#ffd873', 1);
    percik(L.pusat, L.H * 0.42, 34, ['#ffe08a', '#ffffff', '#ff9d4d'], 320);
    jadwal(0.8);
    jadwal(0.01, null, null, lanjut);
  }

  /* ---------- Serangan: hitungan yang naik ---------- */

  function animasiSerang(kejadian, asal) {
    const { hasil } = kejadian;
    const { kw } = L.meja;
    const kh = kw * 1.36;
    const jarak = kw + (L.lebar ? 18 : 9);
    const banyak = hasil.urut.length;
    meja.length = 0;
    hasil.urut.forEach((kartu, index) => {
      const v = asal.get(kartu.id) || { x: L.pusat, y: L.H, r: 0 };
      meja.push({ kartu: Object.assign({}, kartu), angka: kartu.u === 'cermin' ? hasil.angka[index] : undefined, x0: v.x, y0: v.y, r0: v.r || 0, x: v.x, y: v.y, r: 0, x1: L.pusat + (index - (banyak - 1) / 2) * jarak, y1: L.meja.y, w: kw, h: kh, nyala: 0, lompat: 0, sambung: 0, hilang: 0 });
    });
    Object.assign(hitungan, { ada: 0, nama: hasil.nama, tenaga: 0, kali: 0, denyutT: 0, denyutK: 0, satu: 0, total: 0, baris: '' });

    jadwal(0.34, () => sound.play('naga-tarik', 0.7), (p) => {
      hitungan.ada = p;
      meja.forEach((item, index) => {
        const q = halus(jepit(p * 1.5 - index * 0.1, 0, 1));
        item.x = item.x0 + (item.x1 - item.x0) * q;
        item.y = item.y0 + (item.y1 - item.y0) * q - Math.sin(q * Math.PI) * 30;
        item.r = item.r0 * (1 - q);
      });
      naga.kejar = 6;
      naga.sasaran = { x: meja[0].x1 - kw * 1.4, y: L.meja.y - kh * 0.2 };
    });

    let tangga = 0;
    let tempo = 1;
    const kejar = (item) => {
      naga.kejar = 15;
      naga.sasaran = { x: item.x1 + kw * 0.1, y: item.y1 - kh * 0.34, putar: kw * 0.22 };
    };
    for (const langkah of hasil.langkah) {
      tempo *= 0.965;
      const catat = () => {
        if (langkah.plusTenaga || langkah.jenis === 'kombo') hitungan.denyutT = 1;
        if (langkah.plusKali || langkah.ganda !== 1 || langkah.jenis === 'kombo') hitungan.denyutK = 1;
        hitungan.tenaga = langkah.tenaga;
        hitungan.kali = langkah.kali;
      };
      if (langkah.jenis === 'kombo') {
        jadwal(0.36, () => {
          catat();
          sound.play('naga-jimat', 0.75);
        });
      } else if (langkah.jenis === 'kartu') {
        const item = meja[langkah.index];
        jadwal((langkah.id ? 0.17 : 0.21) * Math.max(0.55, tempo), () => {
          kejar(item);
          item.nyala = item.lompat = 1;
          catat();
          sound.play('naga-lonceng', nada(tangga++) * 0.8);
          percik(item.x1, item.y1 - kh * 0.3, 9, skin.percik, 170);
          if (langkah.plusTenaga) tulis('+' + langkah.plusTenaga, item.x1, item.y1 - kh * 0.5 + 4, 23, '#ffd27a', 0.6, 22);
          if (langkah.plusKali) tulis('+' + langkah.plusKali + ' Kali', item.x1, item.y1 + kh * 0.5 + 12, 18, '#8fdcff', 0.7, -10);
          if (langkah.id) hitungan.baris = JIMAT[langkah.id].nama;
        });
      } else if (langkah.jenis === 'sambung') {
        const item = meja[langkah.index];
        const berikut = meja[langkah.index + 1];
        jadwal(0.13 * Math.max(0.6, tempo), () => {
          item.sambung = langkah.kuat;
          catat();
          sound.play('naga-sambung', nada(tangga) * 0.8);
          const x = (item.x1 + berikut.x1) / 2;
          percik(x, item.y1, langkah.kuat * 6, ['#fff2b0', '#8fdcff'], 140);
          tulis('+' + langkah.plusKali, x, item.y1 + kh * 0.5 + 14, 19, '#8fdcff', 0.6, -14);
        });
      } else {
        const ganda = langkah.jenis === 'ganda';
        jadwal((ganda ? 0.34 : 0.27) * Math.max(0.65, tempo), () => {
          catat();
          const nama = langkah.id === 'napas' ? 'Napas Naga' : JIMAT[langkah.id] ? JIMAT[langkah.id].nama : UKIRAN[langkah.id] ? UKIRAN[langkah.id].nama : SIFAT[langkah.id].nama;
          hitungan.baris = nama + (ganda || langkah.jenis === 'lemah' ? '  x' + kaliTeks(langkah.ganda) : langkah.plusTenaga ? '  +' + langkah.plusTenaga + ' dan +' + langkah.plusKali + ' Kali' : '  +' + kaliTeks(langkah.plusKali) + ' Kali');
          if (duel.jimat[langkah.id]) denyutJimat[langkah.id] = 1;
          if (langkah.jenis === 'lemah') sound.play('error');
          else {
            sound.play(ganda ? 'naga-ganda' : 'naga-jimat', ganda ? 0.9 + tangga * 0.05 : nada(tangga) * 0.7);
            tangga += 1;
          }
          percik(L.hitung.x + 60, L.hitung.y, ganda ? 18 : 9, langkah.jenis === 'lemah' ? ['#8a8a9a'] : ['#8fdcff', '#fff2b0', '#ffffff'], ganda ? 260 : 170);
          if (ganda) goyang(4);
        });
      }
    }

    const nisbah = hasil.total / duel.def.nyawa;
    const besar = kejadian.mati || nisbah > 0.3 ? 3 : nisbah > 0.18 ? 2 : nisbah > 0.09 ? 1 : 0;
    jadwal(0.42, () => {
      hitungan.total = hasil.total;
      naga.sasaran = { x: L.pusat - L.W * 0.2, y: L.atas - 30 };
      naga.kejar = 7;
    }, (p) => {
      hitungan.satu = p;
      naga.buka = p;
      if (p > 0.45 && !hitungan.gong) {
        hitungan.gong = true;
        sound.play('naga-gong', 1.25 - besar * 0.1);
        percik(L.hitung.x, L.hitung.y, 16 + besar * 10, ['#fff2b0', '#ffb648', '#ff6a4a'], 240 + besar * 70);
        goyang(3 + besar * 2);
      }
    }, () => { hitungan.gong = false; });
    jadwal(0.3, () => {
      sound.play('naga-terkam');
      naga.kejar = 13;
    }, (p) => {
      naga.sasaran = { x: L.pusat + (p - 0.3) * 40 * L.skala, y: L.penjagaY - 10 };
      for (const item of meja) item.hilang = p;
      hitungan.ada = 1 - p * 0.4;
    });
    jadwal(kejadian.mati ? 0.55 : 0.6, () => {
      layar.musuh = Math.max(0, duel.musuh.nyawa);
      layar.zirah = duel.musuh.zirah;
      layar.nyawa = duel.nyawa;
      layar.energi = duel.energi;
      layar.skor = duel.skor();
      if (!kejadian.mati) papanAngka();
      monster.luka = 1;
      monster.dorong = 1;
      henti = diam ? 0 : 0.05 + besar * 0.035;
      goyang(7 + besar * 6);
      if (!diam) kilat = 0.18 + besar * 0.12;
      sound.play(besar > 1 ? 'bigExplode' : 'explode', 1.1 - besar * 0.12);
      sound.buzz(20 + besar * 20);
      percik(L.pusat, L.penjagaY, 26 + besar * 22, [...skin.percik, '#ffffff'], 330 + besar * 120);
      tulis(angkaTeks(hasil.total), L.pusat, Math.max(L.atas + 92, L.penjagaY - 20 * L.skala), (L.lebar ? 44 : 38) + besar * 9, ['#ffe9b0', '#ffd24d', '#ff9d3c', '#ff5a3d'][besar], 1.25);
      if (besar) tulis(kejadian.mati ? 'TUMBANG!' : ['', 'Mantap!', 'Dahsyat!', 'AMUK NAGA!'][besar], L.pusat, Math.max(L.atas + 92, L.penjagaY - 20 * L.skala) - 30 - besar * 7, 24 + besar * 5, '#ffffff', 1.3);
      if (kejadian.zirah) tulis('Zirah menyerap ' + angkaTeks(kejadian.zirah), L.pusat, L.penjagaY + 46 * L.skala, 16, '#b8cfe6', 1.2);
      if (kejadian.pulih) tulis('+' + kejadian.pulih + ' Nyawa', L.lebar ? 80 : 90, L.lebar ? 100 : L.batang.y - 14, 18, '#8dffa8', 1.1);
      hitungan.ada = 0;
      meja.length = 0;
    }, (p) => {
      naga.sasaran = { x: L.pusat + (40 + p * 150) * L.skala, y: L.penjagaY - p * 90 * L.skala };
    }, () => {
      naga.sasaran = null;
      naga.buka = 0;
    });
    if (kejadian.rupa && !kejadian.mati) jadwal(1.2, () => {
      const { bos } = duel.def.sifat;
      salin();
      umumkan(bos === 'amuk' ? 'Raja Rimba mengamuk!' : ['', 'Rupa kedua', 'Rupa terakhir'][duel.musuh.rupa], bos === 'amuk' ? 'Dia mencakar dua kali.' : ['', 'Belitan: 2 kartu terikat tiap giliran.', 'Hafal gerakan: ganti kombo tiap giliran.'][duel.musuh.rupa], '#ff7a5c', 1.2);
      sound.play('naga-siaga', 0.7);
      monster.marah = 1;
      goyang(8);
    });
    jadwal(0.12, null, null, lanjut);
  }

  // Terima boleh tiba ketika kombo kita masih dianimasikan. Putar balasan
  // sesudahnya, beserta kartu yang benar-benar dimainkan lawan.
  function balasTanding() {
    const aksi = tanding.tanggapi();
    if (!aksi) return;
    mode = 'main';
    aksiLawan = aksi.hasil;
    const serang = aksiLawan.jenis === 'serang';
    const kejadian = serang
      ? { jenis: 'pukul', kena: aksiLawan.kena, tertahan: aksiLawan.zirah, berat: aksiLawan.hasil.total >= 900 }
      : { jenis: 'zirah', nilai: aksiLawan.nilai };
    giliranMusuh(aksi.baru ? [kejadian, aksi.baru] : [kejadian]);
  }

  /* ---------- Giliran penjaga ---------- */

  function giliranMusuh(kejadian) {
    for (const item of kejadian) {
      const px = L.lebar ? L.pusat : L.pusat;
      const py = L.tangan[0].y;
      if (item.jenis === 'pukul') {
        jadwal(item.berat ? 0.4 : 0.26, () => { monster.marah = 1; }, (p) => { monster.terkam = -0.25 * Math.sin(p * Math.PI * 0.5); });
        jadwal(0.38, () => {
          layar.perisai = Math.max(0, layar.perisai - item.tertahan);
          layar.nyawa = Math.max(0, layar.nyawa - item.kena);
          sound.play(item.kena ? 'naga-pukul' : 'naga-tahan', item.berat ? 0.7 : 1);
          sound.buzz(item.kena ? 45 : 15);
          goyang(item.kena ? (item.berat ? 15 : 8) : 3);
          cakaran = { umur: 0, berat: item.berat, tahan: !item.kena };
          if (item.kena) {
            merah = 1;
            tulis('-' + item.kena, px, py - 30, item.berat ? 44 : 34, '#ff7a6b', 1);
          }
          if (item.tertahan) {
            tulis(item.kena ? 'Tertahan ' + item.tertahan : 'Tertangkis!', px, py + (item.kena ? 6 : -30), 22, '#9fe0ff', 1);
            percik(px, py - 20, 16, ['#8fd6ff', '#ffffff'], 240);
          }
        }, (p) => { monster.terkam = Math.sin(p * Math.PI) * (1 - p * 0.3); }, () => { monster.terkam = 0; });
      } else if (item.jenis === 'giliran') {
        jadwal(0.12, () => {
          salin();
          monster.marah = 0;
        });
        bagikan(item.baru, item.terikat);
        jadwal(0.05, null, null, lanjut);
      } else {
        const kata = { racun: 'Bisa -' + item.kena, siaga: 'Mengumpulkan tenaga...', zirah: '+' + angkaTeks(item.nilai || 0) + ' Zirah', bisa: 'Bisa menyebar', pulih: '+' + angkaTeks(item.nilai || 0) + ' nyawa', curi: 'Energi dicuri ' + item.nilai, kutuk: 'Kutukan mengikat kartu' }[item.jenis];
        const warna = { racun: '#b6ff6b', siaga: '#ffb04d', zirah: '#c9dcf2', bisa: '#b6ff6b', pulih: '#8dffa8', curi: '#ffe066', kutuk: '#d0a2ff' }[item.jenis];
        jadwal(0.62, () => {
          if (item.jenis === 'racun') {
            layar.nyawa = Math.max(0, layar.nyawa - item.kena);
            layar.racun = duel.racun;
            merah = 0.6;
          } else if (item.jenis === 'zirah') layar.zirah = duel.musuh.zirah;
          else if (item.jenis === 'pulih') layar.musuh = duel.musuh.nyawa;
          else if (item.jenis === 'curi') layar.energi = Math.max(0, layar.energi - item.nilai);
          else if (item.jenis === 'bisa') layar.racun = duel.racun;
          sound.play(item.jenis === 'siaga' ? 'naga-siaga' : item.jenis === 'zirah' ? 'naga-tahan' : 'naga-mantra', item.jenis === 'pulih' ? 1.5 : 1);
          tulis(kata, L.pusat, item.jenis === 'racun' ? L.tangan[0].y - 30 : L.penjagaY - 60 * L.skala, 22, warna, 1.1);
          percik(L.pusat, item.jenis === 'racun' ? L.tangan[0].y - 20 : L.penjagaY, 16, [warna, '#ffffff'], 210);
          if (item.jenis === 'siaga') monster.marah = 1;
        });
      }
    }
    if (duel.fase === 'tamat') jadwal(0.4, null, null, lanjut);
  }
  let cakaran = null;
  let merah = 0;

  function akhir() {
    if (tanding) {
      const menang = duel.menang;
      jadwal(0.65, () => sound.play(menang ? 'naga-tumbang' : 'fall'), null, () => {
        shell.finish({
          result: menang ? 'win' : 'lose',
          title: menang ? 'Kamu menang!' : 'Nagamu tumbang',
          message: menang ? 'Nagamu menghabiskan nyawa lawan.' : 'Lawan bertahan dengan ' + angkaTeks(duel.musuh.nyawa) + ' nyawa.',
        });
      });
      return;
    }
    const { def } = duel;
    const skor = duel.skor();
    if (duel.menang) {
      jadwal(1.5, () => {
        sound.play('naga-tumbang');
        goyang(16);
        naga.sasaran = null;
      }, (p) => {
        monster.mati = p;
        if (!diam && butir.length < 150 && p < 0.7) percik(L.pusat + (hias() - 0.5) * 150 * L.skala, L.penjagaY + (hias() - 0.5) * 160 * L.skala, 3, ['#ffe08a', '#ffffff', tema.aksen], 190);
      }, () => {
        const kurang = duel.bintang < 3 ? ' Untuk 3 bintang: menang dalam ' + def.patokan + ' giliran dengan nyawa minimal ' + NYAWA / 2 + '.' : '';
        shell.finish({
          result: 'win',
          title: def.bos ? 'Bos takluk!' : 'Penjaga tumbang!',
          message: 'Serangan terbesar ' + angkaTeks(duel.seranganTerbesar) + ', kombo terbaik ' + KOMBO[duel.komboTerbaik].nama + ', selesai dalam ' + duel.giliran + ' giliran.' + kurang,
          score: skor,
          stars: duel.bintang,
        });
      });
    } else {
      jadwal(0.7, () => sound.play('fall'), null, () => {
        const sisa = Math.max(1, Math.round((duel.musuh.nyawa / duel.musuh.penuh) * 100));
        shell.finish({
          result: 'lose',
          title: 'Nagamu kelelahan',
          message: 'Nyawa ' + def.name + ' tinggal ' + sisa + '%. ' + ['Pakai Tahan saat penjaga siaga menghantam.', 'Buang kartu lepas untuk mengejar Satu Rona.', 'Cari kartu yang saling tersambung di kedua sisi.'][duel.giliran % 3],
          score: skor,
        });
      });
    }
  }

  /* ---------- Gambar tiap frame ---------- */

  const denyutJimat = {};
  const hiasan = Array.from({ length: 30 }, () => ({ x: hias(), y: hias(), s: 0.5 + hias(), f: hias() * TAU }));

  function gambarHiasan() {
    const { gerak, hiasan: warna } = tema;
    const banyak = diam ? 8 : hiasan.length;
    for (let i = 0; i < banyak; i++) {
      const item = hiasan[i];
      const t = waktu * 0.05 * item.s;
      let x = item.x * L.W + Math.sin(waktu * 0.6 * item.s + item.f) * 24;
      let y = ((item.y - t) % 1 + 1) % 1;
      let a = 0.35 + 0.35 * Math.sin(waktu * 2 * item.s + item.f);
      let r = 1.2 + item.s * 1.6;
      if (gerak === 'kunang') y = item.y + Math.sin(waktu * 0.4 + item.f) * 0.04;
      else if (gerak === 'gelembung') r = 2 + item.s * 4;
      else if (gerak === 'debu') x = ((item.x + waktu * 0.02 * item.s) % 1) * L.W;
      else if (gerak === 'kabut') {
        r = 40 + item.s * 40;
        a = 0.05;
        x = ((item.x + waktu * 0.012 * item.s) % 1.3 - 0.15) * L.W;
        y = 0.35 + item.y * 0.4;
        if (i > 9) {
          r = 1 + item.s;
          a = 0.5 + 0.4 * Math.sin(waktu * 2 + item.f);
          y = item.y;
        }
      }
      y *= L.bawah + 30;
      ctx.globalAlpha = jepit(a, 0, 1);
      if (gerak === 'gelembung') {
        ctx.strokeStyle = warna[i % 2];
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.stroke();
      } else bulat(ctx, x, y, r, warna[i % 2], gerak === 'kabut' && i <= 9 ? r * 0.35 : r);
    }
    ctx.globalAlpha = 1;
  }

  /** Penjaga digambar ke kertas terpisah hanya saat perlu diputihkan, dipudarkan, atau diurai. */
  function siapkanKertas(px, gambar) {
    if (kertas.width !== px) kertas.width = kertas.height = px;
    kertasCtx.setTransform(1, 0, 0, 1, 0, 0);
    kertasCtx.clearRect(0, 0, px, px);
    kertasCtx.setTransform(px / 330, 0, 0, px / 330, px / 2, px / 2 + (20 * px) / 330);
    kertasCtx.lineJoin = 'round';
    gambar();
    if (monster.luka > 0.02) {
      kertasCtx.globalCompositeOperation = 'source-atop';
      kertasCtx.globalAlpha = diam ? monster.luka * 0.3 : monster.luka * 0.85;
      kertasCtx.fillStyle = '#ffffff';
      kertasCtx.fillRect(-165, -185, 330, 330);
      kertasCtx.globalAlpha = 1;
      kertasCtx.globalCompositeOperation = 'source-over';
    }
  }

  function gambarMonster() {
    const def = duel ? duel.def : campaign[selesaiLevel - 1];
    const sisi = 330 * L.skala;
    const langsung = monster.luka <= 0.02 && !monster.mati && (mode === 'siap' || monster.muncul >= 1) && !(hitungan.ada && meja.length);
    const wujud = { h: def.rona, marah: monster.marahHalus || 0, kebal: layar.kebal, rupa: monster.rupa };
    const saat = diam ? waktu * 0.35 : waktu;
    const px = Math.ceil(sisi * S);
    if (!langsung) siapkanKertas(px, () => gambarPenjaga[def.jenis](kertasCtx, saat, wujud));
    const napas = Math.sin(waktu * 2) * 2;
    const m = monster;
    const s = (0.7 + 0.3 * (mode === 'siap' ? 1 : m.muncul)) * (1 + m.terkam * 0.24);
    const x = L.pusat + (diam ? 0 : Math.sin(waktu * 70) * m.luka * 7);
    const y = L.penjagaY + napas - m.dorong * 12 + m.terkam * 46 * L.skala;
    ctx.save();
    ctx.globalAlpha = mode === 'siap' ? 1 : m.muncul;
    if (hitungan.ada && meja.length) ctx.globalAlpha *= 1 - hitungan.ada * 0.5;
    ctx.translate(x, y + 105 * L.skala);
    ctx.scale(s * (1 + m.dorong * 0.05), s * (1 - m.dorong * 0.07));
    ctx.translate(-sisi / 2, -sisi / 2 - 125 * L.skala);
    if (m.mati > 0) {
      // Tumbang: badannya terurai menjadi pita yang naik.
      const pita = 26;
      for (let i = 0; i < pita; i++) {
        const q = jepit(m.mati * 1.7 - (i / pita) * 0.7, 0, 1);
        ctx.globalAlpha = 1 - q;
        ctx.drawImage(kertas, 0, (i * px) / pita, px, px / pita, Math.sin(i * 1.7 + q * 5) * q * 60 * L.skala, (i * sisi) / pita - q * 70 * L.skala, sisi, sisi / pita + 0.6);
      }
    } else if (langsung) {
      ctx.translate(sisi / 2, sisi / 2 + 20 * L.skala);
      ctx.scale(L.skala, L.skala);
      gambarPenjaga[def.jenis](ctx, saat, wujud);
    } else ctx.drawImage(kertas, 0, 0, sisi, sisi);
    ctx.restore();
    if (layar.zirah > 0 && !m.mati) {
      ctx.save();
      ctx.translate(L.pusat, L.penjagaY);
      ctx.strokeStyle = 'rgba(190, 225, 255, .8)';
      ctx.fillStyle = 'rgba(130, 180, 230, .13)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) ctx.lineTo(Math.cos((i / 6) * TAU + waktu * 0.2) * 122 * L.skala, Math.sin((i / 6) * TAU + waktu * 0.2) * 112 * L.skala);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function batang(x, y, w, h, isi, bayang, warna, ancam) {
    kotak(ctx, x - 2, y - 2, w + 4, h + 4, h / 2 + 2);
    ctx.fillStyle = '#12060f';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 150, .75)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.save();
    kotak(ctx, x, y, w, h, h / 2);
    ctx.clip();
    ctx.fillStyle = '#3a1722';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fff0c0';
    ctx.fillRect(x, y, w * jepit(bayang, 0, 1), h);
    ctx.fillStyle = gradasi(ctx, y, y + h, ...warna);
    ctx.fillRect(x, y, w * jepit(isi, 0, 1), h);
    if (ancam > 0) {
      ctx.globalAlpha = 0.6 + 0.35 * Math.sin(waktu * 7);
      ctx.fillStyle = '#ffffff';
      const potong = Math.min(ancam, isi);
      ctx.fillRect(x + w * (isi - potong), y, w * potong, h);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(255, 255, 255, .28)';
    ctx.fillRect(x, y + 1.5, w, h * 0.28);
    ctx.restore();
  }

  function gambarMusuhInfo() {
    const def = duel ? duel.def : campaign[selesaiLevel - 1];
    const { hp } = L;
    const kunci = mode === 'pilih' && ramal ? Math.max(0, ramal.total - layar.zirah) / def.nyawa : 0;
    batang(hp.x, hp.y, hp.w, hp.h, layar.musuh / def.nyawa, layar.bayangMusuh / def.nyawa, def.bos ? ['#ff8a5c', '#c21f35', '#7a0f22'] : ['#ff9a8a', '#d8323c', '#8a1424'], kunci);
    teks((def.bos ? 'BOS  ' : '') + def.name, hp.x + 2, hp.y - 13, L.lebar ? 16 : 14.5, '#fff3d8', 'left', 400, true);
    teks(angkaTeks(layar.musuh) + (layar.zirah ? '  +' + angkaTeks(layar.zirah) : ''), hp.x + hp.w / 2, hp.y + hp.h / 2 + 0.5, fk, '#ffffff', 'center', 700, true);
    if (tanding) {
      const lawan = mode === 'menunggu' || aksiLawan;
      const giliran = duel.fase === 'tamat' ? 'Selesai' : lawan ? 'Giliran lawan' : 'Giliranmu';
      teks(giliran, hp.x + hp.w, hp.y - 13, fk, lawan ? '#ffbcaf' : '#92ffb8', 'right', 700, true);
      return;
    }
    // Sifat tetap penjaga.
    const sifat = [];
    if (layar.kebal !== null) sifat.push(['Kebal', layar.kebal]);
    if (def.sifat.lemah !== undefined) sifat.push(['Lemah', def.sifat.lemah]);
    let x = hp.x + hp.w;
    const y = hp.y - 13;
    for (const [kata, w] of sifat) {
      lambang(ctx, skin.UNSUR_LAMBANG[w], x - 9, y, 17, UNSUR[w].terang);
      teks(kata, x - 21, y, fk, kata === 'Lemah' ? '#a8ffb0' : '#ffb3a8', 'right', 600, true);
      ctx.font = '600 ' + fk + 'px Lexend, sans-serif';
      x -= 32 + ctx.measureText(kata).width;
    }
    const tetap = def.sifat.batu ? 'batu' : def.sifat.wajah ? 'wajah' : def.sifat.belit ? 'belit' : def.sifat.bos;
    if (tetap && !sifat.length) teks(SIFAT[tetap].nama, x, y, fk, '#ffd9a0', 'right', 600, true);
    if (layar.niat && !monster.mati) gambarNiat();
  }

  const NIAT = {
    serang: ['Serang', '#ff8a70', 'serang'], hantam: ['Hantam!', '#ff4d3d', 'hantam'], siaga: ['Siaga', '#ffb04d', 'siaga'], zirah: ['Zirah', '#bcd8f5', 'zirah'],
    bisa: ['Bisa', '#b6ff6b', 'bisa'], kutuk: ['Kutuk', '#d0a2ff', 'kutuk'], pulih: ['Pulih', '#8dffa8', 'pulih'], curi: ['Curi', '#ffe066', 'curi'],
  };

  function gambarNiat() {
    const { niat, berikut } = layar;
    const [nama, warna, ikon] = NIAT[niat.jenis];
    const { x, y, w } = L.niat;
    const h = 46;
    const denyut = mode === 'pilih' ? 1 + 0.02 * Math.sin(waktu * 5) : 1;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.scale(denyut, denyut);
    ctx.translate(-w / 2, -h / 2);
    if (hitungan.ada) ctx.globalAlpha = 1 - hitungan.ada * 0.8;
    kotak(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = 'rgba(18, 6, 16, .86)';
    ctx.fill();
    ctx.strokeStyle = warna;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    lambang(ctx, ikon, 23, h / 2, 26, warna);
    const pukulan = ancaman(niat);
    const besar = niat.kali > 1 ? niat.nilai + ' x' + niat.kali : pukulan ? String(pukulan) : niat.jenis === 'zirah' ? angkaTeks(niat.nilai) : niat.jenis === 'bisa' ? '+' + niat.nilai : '';
    if (besar) {
      teks(nama, 42, 14, fk, warna, 'left', 700);
      teks(besar, 42, 31, 17, '#ffffff', 'left', 400);
    } else teks(nama, 42, h / 2, 16, warna, 'left', 700);
    if (berikut) {
      ctx.globalAlpha *= 0.85;
      kotak(ctx, w - 34, h - 4, 34, 24, 8);
      ctx.fillStyle = 'rgba(18, 6, 16, .86)';
      ctx.fill();
      lambang(ctx, NIAT[berikut.jenis][2], w - 12, h + 8, 14, NIAT[berikut.jenis][1]);
      lambang(ctx, 'badai', w - 26, h + 8, 0.01, '#fff');
      teks('>', w - 27, h + 8, 12, '#cbb8c4', 'center', 700);
    }
    ctx.restore();
  }

  function gambarNyawa() {
    const bahaya = layar.niat && mode === 'pilih' ? Math.max(0, ancaman(layar.niat) - layar.perisai) + layar.racun : 0;
    const penuh = tanding ? duel.def.nyawa : NYAWA;
    const warna = layar.nyawa < penuh * 0.3 ? ['#ffb08a', '#ff5a3d', '#8a1a14'] : ['#b8ff9a', '#3fc25a', '#136b34'];
    if (L.lebar) {
      const { x, y, w } = L.kiri;
      panel(x, y, w, 104, 12);
      teks('Nyawa', x + 12, y + 15, fk, '#ffe9c4', 'left', 600);
      if (layar.racun) teks('Bisa ' + layar.racun, x + w - 12, y + 15, fk, '#b6ff6b', 'right', 700);
      batang(x + 12, y + 28, w - 24, 15, layar.nyawa / penuh, layar.bayangNyawa / penuh, warna, bahaya / penuh);
      teks(layar.nyawa + '/' + penuh, x + w / 2, y + 36, fk, '#ffffff', 'center', 700, true);
      lambang(ctx, 'zirah', x + 21, y + 61, 19, layar.perisai ? '#8fd6ff' : '#5a6a80');
      teks(String(layar.perisai), x + 35, y + 61.5, 15, layar.perisai ? '#cdefff' : '#8b98aa', 'left', 700);
      teks('Energi', x + w - 12, y + 61.5, fk, '#ffd98a', 'right', 600);
      energi(x + 12, y + 77, (w - 24) / ENERGI, 16);
    } else {
      const { x, y, w } = L.batang;
      batang(x + 2, y + 2, w * 0.44, 17, layar.nyawa / penuh, layar.bayangNyawa / penuh, warna, bahaya / penuh);
      teks('Nyawa ' + layar.nyawa + (layar.racun ? '  Bisa ' + layar.racun : ''), x + w * 0.22 + 2, y + 11, fk, '#ffffff', 'center', 700, true);
      lambang(ctx, 'zirah', x + w * 0.44 + 22, y + 11, 20, layar.perisai ? '#8fd6ff' : '#6b7a92');
      teks(String(layar.perisai), x + w * 0.44 + 35, y + 11.5, 15, layar.perisai ? '#cdefff' : '#9aa6b8', 'left', 700, true);
      energi(x + w * 0.6, y + 2, (w * 0.4) / ENERGI, 18);
    }
  }

  function energi(x, y, jarak, h) {
    for (let i = 0; i < ENERGI; i++) {
      const isi = i < layar.energi;
      kotak(ctx, x + i * jarak + 1, y, jarak - 4, h, 5);
      ctx.fillStyle = isi ? gradasi(ctx, y, y + h, '#fff0a8', '#ffab2e', '#c4560c') : 'rgba(20, 8, 16, .8)';
      ctx.fill();
      ctx.strokeStyle = isi ? '#fff3c9' : 'rgba(255, 216, 130, .4)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  /** Medali jimat di (x, y). */
  function medali(id, x, y, r) {
    const { warna } = JIMAT[id];
    const nyala = denyutJimat[id] || 0;
    if (nyala) pijar(ctx, x, y, r * 2.6, 'rgba(255, 230, 130, .95)', nyala);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 + nyala * 0.25, 1 + nyala * 0.25);
    bulat(ctx, 0, 1.5, r, 'rgba(0, 0, 0, .5)');
    bulat(ctx, 0, 0, r, gradasi(ctx, -r, r, '#fff1b0', '#d9952a', '#7a3f08'));
    bulat(ctx, 0, 0, r * 0.84, warna === undefined ? gradasi(ctx, -r, r, '#8a2038', '#3d0a20') : gradasi(ctx, -r, r, UNSUR[warna].utama, UNSUR[warna].gelap));
    lambang(ctx, id, 0, 0, r * 1.12, '#ffeec0');
    ctx.restore();
  }

  function tempatJimat() {
    const daftar = duel ? Object.keys(duel.jimat) : [];
    const J = L.jimat;
    return daftar.map((id, index) => {
      if (J.medali) {
        const jarak = Math.min(42, J.h / Math.max(3, Math.ceil(daftar.length / 2) - 0.2));
        const kanan = index % 2;
        return { id, x: kanan ? L.W - 28 : 28, y: (kanan ? J.y + 74 : J.y + 12) + Math.floor(index / 2) * jarak + 8, r: Math.min(18, jarak * 0.45) };
      }
      if (J.kolom === 1) return { id, x: J.x + 20, y: J.y + 16 + index * Math.min(40, J.h / 6), r: 16, nama: true };
      return { id, x: J.x + 24 + (index % 3) * 48, y: J.y + 20 + Math.floor(index / 3) * 44, r: 18 };
    });
  }

  function gambarJimat() {
    for (const item of tempatJimat()) {
      medali(item.id, item.x, item.y, item.r);
      if (item.nama) paragraf(JIMAT[item.id].nama, item.x + 23, item.y - (JIMAT[item.id].nama.length > 12 ? 6 : 0), 92, fk, '#ffe9c4', 'left', 13, 600);
    }
  }

  function gambarRantai() {
    const { pusat, rantaiY, rumusY, mw, mh } = L;
    const jarak = mw + 17;
    const lebar = jarak * 5 + 14;
    if (hitungan.ada && meja.length) return;
    const kosong = !ramal;
    panel(pusat - Math.max(lebar / 2, 146), rumusY - 17, Math.max(lebar, 292), rantaiY + mh / 2 + 6 - rumusY + 17, 14, 0.78, ramal ? '#ffd873' : undefined);
    if (kosong) {
      const pemula = saran.length > 0;
      let pesan = mode === 'siap' ? '' : mode === 'pilih' ? (pemula ? 'Ketuk kartu yang menyala' : 'Pilih sampai 5 kartu') : 'Giliran penjaga';
      if (tanding && mode !== 'pilih') {
        pesan = mode === 'menunggu' ? 'Menunggu lawan' : '';
        if (aksiLawan) pesan = aksiLawan.hasil ? 'Lawan · ' + aksiLawan.hasil.nama : 'Lawan bertahan';
      }
      teks(pesan, pusat, rumusY, 16, pemula ? '#fff2a0' : '#ffe9c4', 'center', 700);
    } else {
      // Nama kombo, Tenaga x Kali = kerusakan.
      const y = rumusY;
      const total = angkaTeks(ramal.total);
      const potong = [
        [ramal.nama, '#ffe08a', 700, 15], [String(Math.round(ramal.tenaga)), '#ffb04d', 400, 17], ['x', '#ffffff', 700, 13], [kaliTeks(ramal.kali), '#7fd4ff', 400, 17], ['=', '#ffffff', 700, 13], [total, ramal.total >= layar.musuh + layar.zirah ? '#8dffa8' : '#ffffff', 400, 20],
      ];
      let panjang = 0;
      for (const item of potong) {
        ctx.font = item[2] + ' ' + item[3] + 'px ' + (item[2] === 400 ? 'Bungee' : 'Lexend') + ', sans-serif';
        item.push(ctx.measureText(item[0]).width);
        panjang += item[4] + 7;
      }
      const s = Math.min(1, (Math.max(lebar, 292) - 14) / panjang);
      ctx.save();
      ctx.translate(pusat, y);
      ctx.scale(s, s);
      let x = -panjang / 2 + 3;
      for (const [isi, warna, tebal, ukuran, w] of potong) {
        teks(isi, x, 0, ukuran, warna, 'left', tebal);
        x += w + 7;
      }
      ctx.restore();
    }
    const kartuLawan = aksiLawan && (aksiLawan.hasil ? aksiLawan.hasil.urut : aksiLawan.kartu);
    for (let i = 0; i < 5; i++) {
      const x = pusat + (i - 2) * jarak;
      if (kartuLawan && kartuLawan[i]) {
        ctx.save();
        ctx.translate(x - mw / 2, rantaiY - mh / 2);
        gambarKartu(ctx, kartuLawan[i], mw, mh);
        ctx.restore();
      } else if (ramal && i < ramal.urut.length) {
        ctx.save();
        ctx.translate(x - mw / 2, rantaiY - mh / 2);
        const kartu = ramal.urut[i];
        gambarKartu(ctx, kartu, mw, mh, kartu.u === 'cermin' ? ramal.angka[i] : undefined);
        ctx.restore();
        if (i && ramal.sambungan[i - 1]) cincin(x - jarak / 2, rantaiY, 7.5, ramal.sambungan[i - 1]);
        else if (i) bulat(ctx, x - jarak / 2, rantaiY, 2.4, 'rgba(255, 255, 255, .3)');
      } else {
        kotak(ctx, x - mw / 2, rantaiY - mh / 2, mw, mh, mw * 0.13);
        ctx.fillStyle = 'rgba(255, 255, 255, .06)';
        ctx.fill();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255, 224, 150, .38)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  /** Mata rantai yang menyala di antara dua kartu. kuat 2 = warna dan angka sekaligus. */
  function cincin(x, y, r, kuat) {
    pijar(ctx, x, y, r * 2.4, kuat > 1 ? 'rgba(130, 225, 255, .95)' : 'rgba(255, 214, 110, .9)', 0.75 + 0.2 * Math.sin(waktu * 6));
    ctx.strokeStyle = '#1c0a14';
    ctx.lineWidth = r * 0.95;
    ctx.beginPath();
    ctx.ellipse(x - r * 0.5, y, r * 0.8, r * 0.55, 0, 0, TAU);
    ctx.ellipse(x + r * 0.5, y, r * 0.8, r * 0.55, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = kuat > 1 ? '#a5ecff' : '#ffd766';
    ctx.lineWidth = r * 0.42;
    ctx.beginPath();
    ctx.ellipse(x - r * 0.5, y, r * 0.8, r * 0.55, 0, 0, TAU);
    ctx.moveTo(x + r * 1.3, y);
    ctx.ellipse(x + r * 0.5, y, r * 0.8, r * 0.55, 0, 0, TAU);
    ctx.stroke();
  }

  function posisiKartu(dt) {
    if (!duel) return;
    tanganUrut().forEach((kartu, index) => {
      const tempat = L.tangan[index];
      if (!tempat) return;
      let v = tampilan.get(kartu.id);
      if (!v) tampilan.set(kartu.id, (v = { x: tempat.x, y: tempat.y, r: 0, s: 1, tunda: 0 }));
      const naik = pilihan.includes(kartu.id);
      v.tx = tempat.x;
      v.ty = tempat.y - (naik ? L.kh * (L.satu || L.lebar ? 0.1 : 0.05) : 0) - (sorot === kartu.id && mode === 'pilih' ? 4 : 0);
      v.tr = naik ? 0 : tempat.r;
      v.ts = naik ? 1.05 : 1;
      if (v.tunda > 0) return;
      if (v.baru) {
        v.baru = false;
        v.x = v.tx;
        v.y = v.ty;
      }
      const k = 1 - Math.exp(-dt * 15);
      v.x += (v.tx - v.x) * k;
      v.y += (v.ty - v.y) * k;
      v.r += (v.tr - v.r) * k;
      v.s += (v.ts - v.s) * k;
      if (v.cat) v.cat = Math.max(0, v.cat - dt * 2.5);
    });
  }

  function gambarTangan() {
    const { kw, kh } = L;
    const pudar = mode === 'pilih' ? 1 : 0.88;
    tanganUrut().forEach((kartu, index) => {
      const v = tampilan.get(kartu.id);
      if (!v || v.tunda > 0) return;
      const naik = pilihan.includes(kartu.id);
      ctx.save();
      ctx.translate(v.x, v.y);
      ctx.rotate(v.r);
      ctx.scale(v.s, v.s);
      ctx.translate(-kw / 2, -kh / 2);
      const disaran = saran.includes(kartu.id) && !naik && mode === 'pilih';
      if (naik || disaran) {
        ctx.globalAlpha = disaran ? 0.55 + 0.4 * Math.sin(waktu * 6) : 1;
        kotak(ctx, -4, -4, kw + 8, kh + 8, kw * 0.16);
        ctx.fillStyle = disaran ? '#fff27a' : 'rgba(' + skin.jejak + ', .95)';
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        kotak(ctx, 1, 4, kw, kh, kw * 0.13);
        ctx.fillStyle = 'rgba(0, 0, 0, .42)';
        ctx.fill();
      }
      ctx.globalAlpha = pudar;
      gambarKartu(ctx, kartu, kw, kh);
      ctx.globalAlpha = 1;
      if (v.cat) {
        kotak(ctx, 0, 0, kw, kh, kw * 0.13);
        ctx.fillStyle = 'rgba(255, 255, 255, ' + v.cat * 0.8 + ')';
        ctx.fill();
      }
      if (naik) skin.efek(ctx, kw, kh, diam ? 0 : waktu, diam);
      if (kartu.kunci) {
        kotak(ctx, 0, 0, kw, kh, kw * 0.13);
        ctx.fillStyle = 'rgba(40, 14, 66, .62)';
        ctx.fill();
        ctx.strokeStyle = '#c08bff';
        ctx.lineWidth = 5;
        ctx.setLineDash([9, 5]);
        ctx.beginPath();
        ctx.moveTo(3, kh * 0.2);
        ctx.lineTo(kw - 3, kh * 0.8);
        ctx.moveTo(kw - 3, kh * 0.2);
        ctx.lineTo(3, kh * 0.8);
        ctx.stroke();
        ctx.setLineDash([]);
        lambang(ctx, 'kutuk', kw / 2, kh / 2, kw * 0.44, '#f0dcff');
      }
      if (fokus === index && mode === 'pilih') {
        kotak(ctx, -5, -5, kw + 10, kh + 10, kw * 0.18);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    });
    for (const item of terbang) {
      ctx.save();
      ctx.globalAlpha = 1 - item.umur / 0.55;
      ctx.translate(item.x, item.y);
      ctx.rotate(item.r);
      ctx.translate(-kw / 2, -kh / 2);
      gambarKartu(ctx, item.kartu, kw, kh);
      ctx.restore();
    }
  }

  function bisaTombol(id) {
    if (!duel || mode !== 'pilih') return id === 'panduan' && mode === 'jimat';
    if (id === 'serang' || id === 'tahan') return pilihan.length > 0;
    if (id === 'buang') return pilihan.length > 0 && duel.buang > 0;
    if (id === 'rona') return duel.energi >= BIAYA_RONA + (duel.napas ? BIAYA_NAPAS : 0) && duel.tujuanRona(pilihan) !== null;
    if (id === 'napas') return duel.napas || duel.energi >= BIAYA_NAPAS;
    return true;
  }

  function gambarTombol() {
    for (const item of L.tombol) {
      const bisa = bisaTombol(item.id);
      const aktif = item.id === 'napas' && duel && duel.napas;
      const { x, w, h } = item;
      const y = item.y + item.tekan * 3;
      const ajak = bisa && item.id === 'serang';
      if (ajak && !diam) {
        ctx.globalAlpha = 0.35 + 0.3 * Math.sin(waktu * (saran.length ? 8 : 4));
        kotak(ctx, x - 5, y - 5, w + 10, h + 10, 17);
        ctx.fillStyle = '#ffd24d';
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      let angka = '';
      if (item.id === 'tahan' && pilihan.length && duel) angka = '+' + duel.nilaiTahan(pilihan);
      if (item.id === 'buang') angka = String(layar.buang);
      if (item.id === 'rona') angka = String(BIAYA_RONA);
      if (item.id === 'napas') angka = String(BIAYA_NAPAS);
      if (item.id === 'serang' && ramal) angka = angkaTeks(ramal.total);
      const kunci = [bisa, aktif, angka, item.tekan.toFixed(1), item.id === 'napas' && duel && duel.jimat.jantung].join();
      simpan(item.id, kunci, x - 3, y - 3, w + 6, h + 10, () => lukisTombol(item, y, bisa, aktif, angka));
    }
  }

  function lukisTombol(item, y, bisa, aktif, angka) {
    const { x, w, h, warna } = item;
    kotak(ctx, x, item.y + 4, w, h, 13);
    ctx.fillStyle = '#0a0308';
    ctx.fill();
    kotak(ctx, x, y, w, h, 13);
    ctx.fillStyle = bisa || aktif ? gradasi(ctx, y, y + h, ...warna) : gradasi(ctx, y, y + h, '#4b4350', '#2c2632');
    ctx.fill();
    ctx.strokeStyle = aktif ? '#fff6c0' : bisa ? 'rgba(255, 226, 150, .9)' : 'rgba(255, 226, 150, .3)';
    ctx.lineWidth = aktif ? 3.5 : 1.8;
    ctx.stroke();
    if (bisa) {
      kotak(ctx, x + 3, y + 3, w - 6, h * 0.36, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, .17)';
      ctx.fill();
    }
    const tinta = bisa || aktif ? '#fffaf0' : '#a79fae';
    const cx = x + w / 2;
    if (item.id === 'serang') {
      const besar = w > 150 ? 23 : 18;
      teks('SERANG', cx, y + (ramal ? h * 0.36 : h / 2), besar, tinta, 'center', 400, bisa ? '#5e0a1c' : undefined);
      if (ramal) teks(angkaTeks(ramal.total), cx, y + h * 0.73, w > 150 ? 19 : 16, '#ffe9a0', 'center', 400, '#5e0a1c');
      return;
    }
    if (!item.label) {
      lambang(ctx, item.ikon, cx, y + h / 2, 23, tinta);
      return;
    }
    const kata = aktif ? 'Siap!' : item.label;
    if (w > 120) {
      lambang(ctx, item.ikon, x + 25, y + h / 2, 25, tinta);
      teks(kata, x + 46, y + h / 2 - 7, 15, tinta, 'left', 700);
      teks(item.id === 'rona' ? 'satu warna' : 'Kali x' + (duel && duel.jimat.jantung ? 3 : 2), x + 46, y + h / 2 + 10, fk, bisa ? '#ffe9c4' : '#8d8595', 'left', 500);
      harga(x + w - 17, y + 15, angka, bisa || aktif);
    } else if (h > 50) {
      lambang(ctx, item.ikon, cx - (item.id === 'tahan' && angka ? 13 : 0), y + 20, 22, tinta);
      teks(kata, cx, y + h - 13, Math.max(fk, 12.5), tinta, 'center', 700);
      if (item.id === 'tahan' && angka) teks(angka, cx + 13, y + 21, 14, '#d9f3ff', 'center', 700);
      else if (item.id === 'buang') harga(x + w - 13, y + 13, angka, bisa, '#e9dccb');
      else if (angka) harga(x + w - 13, y + 13, angka, bisa || aktif);
    } else {
      lambang(ctx, item.ikon, x + 18, y + h / 2, 17, tinta);
      teks(kata, x + 31, y + h / 2 + 0.5, fk, tinta, 'left', 600);
    }
  }

  function harga(x, y, isi, nyala, warna) {
    bulat(ctx, x, y, 9.5, '#1c0a14');
    bulat(ctx, x, y, 8, nyala ? warna || '#ffc93d' : '#6d6472');
    teks(isi, x, y + 0.5, 12, '#2a0d12', 'center', 700);
  }

  function gambarTabel() {
    const T = L.tabel;
    if (!T) return;
    const nyala = ramal ? ramal.kombo : meja.length ? KOMBO.findIndex((item) => item.nama === hitungan.nama) : -1;
    simpan('tabel', nyala + tema.panel, T.x - 2, T.y - 2, T.w + 4, T.h + 4, () => lukisTabel(T, nyala));
  }

  function lukisTabel(T, nyala) {
    panel(T.x, T.y, T.w, T.h, 12);
    teks('Kombo', T.x + 12, T.y + 15, 13, '#ffd873', 'left', 700);
    teks('Tenaga x Kali', T.x + T.w - 10, T.y + 15, fk - 0.5, '#d9c3a4', 'right', 500);
    const tinggi = Math.min(27, (T.h - 34) / KOMBO.length);
    // Di layar pendek hurufnya besar, jadi dikecilkan seperlunya supaya nama dan nilainya tidak bertumpuk.
    ctx.font = '700 ' + fk + 'px Lexend, sans-serif';
    const huruf = fk * Math.min(1, (T.w - 28) / Math.max(...KOMBO.map((kombo) => ctx.measureText(kombo.nama + kombo.tenaga + ' x ' + kombo.kali).width)));
    KOMBO.slice().reverse().forEach((kombo, i) => {
      const index = KOMBO.length - 1 - i;
      const y = T.y + 28 + i * tinggi;
      if (index === nyala) {
        kotak(ctx, T.x + 4, y + 1, T.w - 8, tinggi - 2, 7);
        ctx.fillStyle = gradasi(ctx, y, y + tinggi, '#ffd24d', '#d9801c');
        ctx.fill();
      }
      teks(kombo.nama, T.x + 11, y + tinggi / 2, huruf, index === nyala ? '#2a0d12' : '#fff3dc', 'left', index === nyala ? 700 : 500);
      teks(kombo.tenaga + ' x ' + kombo.kali, T.x + T.w - 11, y + tinggi / 2, huruf, index === nyala ? '#2a0d12' : '#ffc98a', 'right', 700);
    });
  }

  function gambarMeja() {
    if (!meja.length && !hitungan.ada) return;
    ctx.fillStyle = 'rgba(8, 2, 14, ' + 0.42 * hitungan.ada + ')';
    ctx.fillRect(0, 0, L.W, L.H);
    meja.forEach((item) => {
      const naik = item.lompat * (diam ? 4 : 16);
      const s = 1 + item.lompat * 0.14;
      ctx.save();
      ctx.globalAlpha = 1 - item.hilang;
      ctx.translate(item.x, item.y - naik - item.hilang * 40);
      ctx.rotate(item.r);
      ctx.scale(s, s);
      if (item.nyala > 0) pijar(ctx, 0, 0, item.h * (0.7 + item.lompat * 0.35), 'rgba(' + skin.jejak + ', .9)', item.nyala * (0.5 + item.lompat * 0.5) * (1 - item.hilang));
      ctx.globalAlpha = 1 - item.hilang;
      ctx.translate(-item.w / 2, -item.h / 2);
      kotak(ctx, 2, 6, item.w, item.h, item.w * 0.13);
      ctx.fillStyle = 'rgba(0, 0, 0, .45)';
      ctx.fill();
      gambarKartu(ctx, item.kartu, item.w, item.h, item.angka);
      if (item.lompat > 0.02) {
        kotak(ctx, 0, 0, item.w, item.h, item.w * 0.13);
        ctx.fillStyle = 'rgba(255, 255, 240, ' + item.lompat * 0.65 + ')';
        ctx.fill();
      }
      if (item.nyala && !item.hilang) {
        kotak(ctx, 0, 0, item.w, item.h, item.w * 0.13);
        ctx.strokeStyle = '#fff3b8';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    });
    // Cincin Sambung di atas kartu, tepat di sela dua kartu.
    for (let i = 0; i < meja.length - 1; i++) {
      if (meja[i].sambung && !meja[i].hilang) cincin((meja[i].x1 + meja[i + 1].x1) / 2, meja[i].y1 + meja[i].h * 0.1, L.lebar ? 13 : 10, meja[i].sambung);
    }
    // Kilat antar kartu khas Dek Badai.
    if (skin.kilat && !diam) {
      for (let i = 0; i < meja.length - 1; i++) {
        if (!meja[i].sambung || meja[i].hilang || Math.sin(waktu * 30 + i * 2) < 0) continue;
        ctx.strokeStyle = '#d9f6ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) ctx.lineTo(meja[i].x1 + ((meja[i + 1].x1 - meja[i].x1) * k) / 6, meja[i].y1 - meja[i].h * 0.3 + (k % 6 ? Math.sin(k * 9 + Math.floor(waktu * 20)) * 12 : 0));
        ctx.stroke();
      }
    }
  }

  function gambarHitungan() {
    const h = hitungan;
    if (!h.ada || !(meja.length || h.satu)) return;
    const { x, y } = L.hitung;
    const s = L.lebar ? 1 : 0.86;
    ctx.save();
    ctx.globalAlpha = Math.min(1, h.ada * 1.4);
    ctx.translate(x, y);
    ctx.scale(s, s);
    const rapat = h.satu ? halus(Math.min(1, h.satu / 0.45)) : 0;
    if (rapat < 1) {
      teks(h.nama, 0, -47, 25, '#ffe9a0', 'center', 400, true);
      const w = 112;
      for (const [arah, isi, denyut, warna, label] of [[-1, angkaTeks(h.tenaga), h.denyutT, ['#ffc25c', '#e2681c', '#8a2c08'], 'Tenaga'], [1, kaliTeks(h.kali), h.denyutK, ['#8fe0ff', '#2a7fe0', '#0d3480'], 'Kali']]) {
        ctx.save();
        ctx.translate(arah * (w / 2 + 16) * (1 - rapat), 0);
        const b = 1 + denyut * 0.24;
        ctx.scale(b, b);
        ctx.rotate(denyut * arah * 0.05);
        kotak(ctx, -w / 2, -25, w, 50, 12);
        ctx.fillStyle = gradasi(ctx, -25, 25, ...warna);
        ctx.fill();
        ctx.strokeStyle = '#fff3d0';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        teks(isi, 0, -5, isi.length > 5 ? 21 : 27, '#ffffff', 'center', 400, 'rgba(20, 6, 16, .8)');
        teks(label, 0, 16, 11.5, '#fff6de', 'center', 600);
        ctx.restore();
      }
      if (!rapat) teks('x', 0, 0, 24, '#ffffff', 'center', 700, true);
      if (h.baris) teks(h.baris, 0, 44, 17, '#fff2b0', 'center', 700, true);
    } else {
      const q = (h.satu - 0.45) / 0.55;
      const besar = 58 * (1.7 - 0.7 * halus(jepit(q * 2, 0, 1)));
      const isi = angkaTeks(h.total);
      pijar(ctx, 0, 0, 170, 'rgba(255, 190, 80, .8)', 0.9);
      ctx.font = '400 ' + besar + 'px Bungee, sans-serif';
      const lebar = ctx.measureText(isi).width;
      ctx.scale(Math.min(1, (L.W * 0.92) / s / lebar), Math.min(1, (L.W * 0.92) / s / lebar));
      teks(isi, 0, 0, besar, gradasi(ctx, -30, 30, '#fffbe0', '#ffc93d', '#ff6a2e'), 'center', 400, true);
    }
    ctx.restore();
  }

  function gambarEfek() {
    for (const item of butir) {
      const p = item.umur / item.lama;
      ctx.globalAlpha = 1 - p * p;
      ctx.fillStyle = item.warna;
      const r = item.r * (1 - p * 0.6);
      ctx.beginPath();
      if (item.bentuk) {
        ctx.moveTo(item.x, item.y - r * 1.7);
        ctx.lineTo(item.x + r, item.y);
        ctx.lineTo(item.x, item.y + r * 1.7);
        ctx.lineTo(item.x - r, item.y);
      } else ctx.arc(item.x, item.y, r, 0, TAU);
      ctx.fill();
    }
    for (const item of tulisan) {
      const p = item.umur / item.lama;
      const s = p < 0.16 ? 0.4 + mental(p / 0.16) * 0.6 : 1;
      ctx.save();
      ctx.globalAlpha = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
      ctx.translate(item.x, item.y - halus(p) * item.gerak);
      ctx.scale(s, s);
      teks(item.isi, 0, 0, item.ukuran, item.warna, 'center', 400, true);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (cakaran) {
      const p = cakaran.umur / 0.34;
      ctx.strokeStyle = cakaran.tahan ? 'rgba(160, 225, 255, ' + (1 - p) + ')' : 'rgba(255, 90, 70, ' + (1 - p) + ')';
      ctx.lineCap = 'round';
      const n = cakaran.berat ? 4 : 3;
      const y = L.tangan[0].y;
      for (let i = 0; i < n; i++) {
        const x = L.pusat + (i - (n - 1) / 2) * 46;
        const q = halus(Math.min(1, p * 2));
        ctx.lineWidth = (cakaran.berat ? 13 : 8) * (1 - p);
        ctx.beginPath();
        ctx.moveTo(x + 40, y - 90);
        ctx.quadraticCurveTo(x + 14, y - 90 + 80 * q, x + 40 - 90 * q, y - 90 + 180 * q);
        ctx.stroke();
      }
    }
    if (merah > 0.01) {
      const g = ctx.createRadialGradient(L.W / 2, L.H / 2, L.H * 0.25, L.W / 2, L.H / 2, Math.max(L.W, L.H) * 0.68);
      g.addColorStop(0, 'rgba(255, 30, 30, 0)');
      g.addColorStop(1, 'rgba(255, 30, 30, ' + merah * 0.6 + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, L.W, L.H);
    }
    if (kilat > 0.01) {
      ctx.fillStyle = 'rgba(255, 248, 220, ' + kilat + ')';
      ctx.fillRect(0, 0, L.W, L.H);
    }
  }

  function gambarPapan() {
    if (papan) {
      const p = papan.umur / papan.lama;
      const a = Math.min(1, p * 7, (1 - p) * 6);
      const y = L.lebar ? L.H * 0.4 : L.atas + (L.bawah - L.atas) * 0.55;
      ctx.save();
      ctx.globalAlpha = jepit(a, 0, 1);
      ctx.translate(L.W / 2, y);
      const g = ctx.createLinearGradient(-L.W / 2, 0, L.W / 2, 0);
      g.addColorStop(0, 'rgba(10, 3, 16, 0)');
      g.addColorStop(0.2, 'rgba(10, 3, 16, .92)');
      g.addColorStop(0.8, 'rgba(10, 3, 16, .92)');
      g.addColorStop(1, 'rgba(10, 3, 16, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-L.W / 2, -48, L.W, 96);
      ctx.fillStyle = papan.warna;
      const w = L.W * 0.4 * halus(Math.min(1, p * 5));
      ctx.fillRect(-w, -49, w * 2, 2);
      ctx.fillRect(-w, 47, w * 2, 2);
      teks(papan.judul, 0, -17, L.lebar ? 32 : Math.min(27, 480 / papan.judul.length), papan.warna, 'center', 400, true);
      paragraf(papan.isi, 0, papan.isi.length > (L.lebar ? 70 : 44) ? 13 : 20, Math.min(L.W - 40, 520), 14, '#fff3dc', 'center', 18);
      ctx.restore();
    }
    if (pesan) {
      ctx.globalAlpha = Math.min(1, pesan.sisa * 3);
      ctx.font = '600 14px Lexend, sans-serif';
      const w = ctx.measureText(pesan.isi).width + 28;
      const y = L.rumusY - 38;
      panel(L.pusat - w / 2, y - 16, w, 32, 16, 0.95);
      teks(pesan.isi, L.pusat, y, 14, '#fff0c4', 'center', 600);
      ctx.globalAlpha = 1;
    }
    if (jimatDitunjuk && (mode === 'pilih' || mode === 'main')) {
      const { id, x, y } = jimatDitunjuk;
      const w = 210;
      const bx = jepit(x + 26, 6, L.W - w - 6);
      const by = jepit(y - 24, 6, L.H - 70);
      panel(bx, by, w, 62, 12, 0.96, '#ffd873');
      teks(JIMAT[id].nama, bx + 12, by + 15, 14, '#ffd873', 'left', 700);
      paragraf(JIMAT[id].teks, bx + 12, by + 32, w - 22, 12.5, '#fff3dc', 'left', 15.5);
    }
  }

  function kartuJimat() {
    const daftar = duel && duel.tawaran ? duel.tawaran : [];
    if (L.lebar) {
      const w = Math.min(212, (L.W - 80) / 3);
      const h = Math.min(236, L.H * 0.48);
      return daftar.map((id, i) => ({ id, x: L.W / 2 + (i - (daftar.length - 1) / 2) * (w + 18) - w / 2, y: L.H * 0.5 - h / 2 + 18, w, h }));
    }
    const h = Math.min(112, (L.H - 150) / 3 - 12);
    const w = Math.min(L.W - 32, 420);
    return daftar.map((id, i) => ({ id, x: (L.W - w) / 2, y: L.H / 2 + (i - (daftar.length - 1) / 2) * (h + 12) - h / 2 + 22, w, h, baris: true }));
  }

  function gambarPilihJimat() {
    const p = jimatDibuka;
    ctx.fillStyle = 'rgba(8, 2, 16, ' + 0.8 * Math.min(1, p * 2) + ')';
    ctx.fillRect(0, 0, L.W, L.H);
    const daftar = kartuJimat();
    if (!daftar.length) return;
    const atas = daftar[0].y;
    pijar(ctx, L.W / 2, L.H / 2, L.H * 0.6, 'rgba(255, 170, 60, .3)', Math.min(1, p));
    teks('Pilih 1 jimat naga', L.W / 2, atas - 44, L.lebar ? 30 : 25, '#ffe08a', 'center', 400, true);
    teks('Berlaku sampai duel selesai', L.W / 2, atas - 18, 14, '#ffeccb', 'center', 500);
    daftar.forEach((item, i) => {
      const q = mental(jepit(p * 2.4 - i * 0.35, 0, 1));
      if (q <= 0) return;
      const nyala = fokus === i;
      const data = JIMAT[item.id];
      ctx.save();
      ctx.translate(item.x + item.w / 2, item.y + item.h / 2 + (nyala ? -4 : 0));
      ctx.scale(q * (nyala ? 1.03 : 1), nyala ? 1.03 : 1);
      ctx.translate(-item.w / 2, -item.h / 2);
      if (nyala) {
        kotak(ctx, -5, -5, item.w + 10, item.h + 10, 20);
        ctx.fillStyle = 'rgba(255, 220, 110, ' + (0.6 + 0.25 * Math.sin(waktu * 5)) + ')';
        ctx.fill();
      }
      kotak(ctx, 0, 0, item.w, item.h, 16);
      ctx.fillStyle = gradasi(ctx, 0, item.h, '#6d1a30', '#3a0c22', '#1d0614');
      ctx.fill();
      ctx.strokeStyle = '#e8b04a';
      ctx.lineWidth = 3;
      ctx.stroke();
      kotak(ctx, 6, 6, item.w - 12, item.h - 12, 11);
      ctx.strokeStyle = 'rgba(255, 224, 150, .35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (item.baris) {
        medali(item.id, 48, item.h / 2, Math.min(32, item.h * 0.36));
        teks(data.nama, 92, item.h * 0.28, 18, '#ffe08a', 'left', 400);
        paragraf(data.teks, 92, item.h * 0.55, item.w - 108, 14, '#fff3dc', 'left', 18);
      } else {
        const r = Math.min(40, item.h * 0.19);
        pijar(ctx, item.w / 2, item.h * 0.3, r * 2.2, 'rgba(255, 200, 90, .55)');
        medali(item.id, item.w / 2, item.h * 0.3, r);
        teks(data.nama, item.w / 2, item.h * 0.6, Math.min(18, (item.w * 1.35) / data.nama.length), '#ffe08a', 'center', 400);
        paragraf(data.teks, item.w / 2, item.h * 0.74, item.w - 28, 13.5, '#fff3dc', 'center', 17.5);
      }
      if (data.dari === duel.def.level) {
        kotak(ctx, item.w - 58, -9, 52, 22, 11);
        ctx.fillStyle = '#ff4d5e';
        ctx.fill();
        teks('BARU', item.w - 32, 2.5, 12, '#ffffff', 'center', 700);
      }
      ctx.restore();
    });
  }

  function kotakPanduan() {
    const w = Math.min(L.W - 16, 620);
    const h = Math.min(L.H - 16, 560);
    return { x: (L.W - w) / 2, y: (L.H - h) / 2, w, h };
  }

  const CONTOH = {
    cakar: [[0, 7]], pasang: [[0, 7], [1, 7]], sayap: [[0, 7], [1, 7], [2, 4], [3, 4]], riak: [[0, 3], [1, 4], [0, 5], [3, 6]], taring: [[0, 7], [1, 7], [2, 7]], arus: [[0, 3], [1, 4], [2, 5], [3, 6], [0, 7]],
    rona: [[1, 2], [1, 4], [1, 5], [1, 7], [1, 9]], sarang: [[0, 8], [1, 8], [2, 8], [3, 5], [0, 5]], empat: [[0, 9], [1, 9], [2, 9], [3, 9]], purba: [[0, 5], [0, 6], [0, 7], [0, 8], [0, 9]], mahkota: [[0, 9], [1, 9], [2, 9], [3, 9], [0, 9]],
  };

  function gambarPanduan() {
    ctx.fillStyle = 'rgba(8, 2, 16, .82)';
    ctx.fillRect(0, 0, L.W, L.H);
    const P = kotakPanduan();
    panel(P.x, P.y, P.w, P.h, 16, 0.98, '#ffd873');
    ['Kombo', 'Jimat dan ukiran'].forEach((nama, i) => {
      const w = (P.w - 76) / 2;
      const x = P.x + 10 + i * (w + 4);
      kotak(ctx, x, P.y + 10, w, 44, 11);
      ctx.fillStyle = halaman === i ? gradasi(ctx, P.y + 10, P.y + 54, '#ffd24d', '#d9801c') : 'rgba(255, 255, 255, .1)';
      ctx.fill();
      teks(nama, x + w / 2, P.y + 32.5, 15, halaman === i ? '#2a0d12' : '#ffe9c4', 'center', 700);
    });
    teks('x', P.x + P.w - 32, P.y + 31, 24, '#ffffff', 'center', 700);
    const atas = P.y + 66;
    if (halaman === 0) {
      const sisa = P.h - 66 - 62;
      const tinggi = Math.min(38, sisa / KOMBO.length);
      const ch = tinggi - 5;
      const cw = ch * 0.74;
      KOMBO.slice().reverse().forEach((kombo, i) => {
        const y = atas + i * tinggi;
        CONTOH[kombo.id].forEach(([w, n], k) => {
          ctx.save();
          ctx.translate(P.x + 14 + k * (cw + 2), y);
          gambarKartu(ctx, { w, n, u: '' }, cw, ch);
          ctx.restore();
        });
        const x = P.x + 14 + 5 * (cw + 2) + 8;
        teks(kombo.nama, x, y + ch * 0.28, Math.min(14, ch * 0.5), '#ffe9c4', 'left', 700);
        teks(kombo.syarat, x, y + ch * 0.78, Math.min(fk, ch * 0.42 + 1), '#d9c3b4', 'left', 500);
        teks(kombo.tenaga + ' x ' + kombo.kali, P.x + P.w - 14, y + ch / 2, 14, '#ffc98a', 'right', 700);
      });
      cincin(P.x + 26, P.y + P.h - 32, 9, 1);
      paragraf('Kartu bersebelahan yang warnanya sama, atau angkanya sama atau beda 1, membuat Sambung: +1 Kali. Cocok keduanya: +2.', P.x + 48, P.y + P.h - 46, P.w - 62, Math.min(13, P.w / 30), '#fff3dc', 'left', 16);
    } else {
      let y = atas + 8;
      const isi = [
        ...(duel ? Object.keys(duel.jimat) : []).map((id) => [id, JIMAT[id].nama, JIMAT[id].teks, true]),
        ...Object.keys(UKIRAN).filter((id) => UKIRAN[id].dari <= (duel ? duel.def.level : 1)).map((id) => [id, UKIRAN[id].nama, 'Kartu berukir: ' + UKIRAN[id].teks]),
        ['tahan', 'Tahan', tanding ? 'Perisai 20 kali jumlah angka, +2 Energi' : 'Jumlah angka kartu jadi perisai, +2 Energi'],
        ['rona', 'Rona', 'Samakan warna kartu terpilih, 2 Energi'],
        ['napas', 'Napas Naga', 'Serangan berikut Kali x2, 4 Energi'],
        ['buang', 'Buang', 'Ganti kartu terpilih, +1 tiap giliran'],
      ];
      const sifat = duel && [duel.def.sifat.bos, duel.def.sifat.batu && 'batu', duel.def.sifat.wajah && 'wajah', duel.def.sifat.belit && 'belit'].filter(Boolean);
      if (sifat) for (const id of sifat) isi.unshift([SIFAT[id] && id !== 'amuk' && id !== 'lahar' && id !== 'purnama' && id !== 'belit' ? id : 'hantam', SIFAT[id].nama, SIFAT[id].teks]);
      const tinggi = Math.min(44, (P.h - 84) / isi.length);
      for (const [id, nama, kata, punya] of isi) {
        if (punya) medali(id, P.x + 32, y + tinggi / 2 - 4, Math.min(17, tinggi * 0.44));
        else lambang(ctx, id, P.x + 32, y + tinggi / 2 - 4, Math.min(24, tinggi * 0.62), '#ffd873');
        teks(nama, P.x + 58, y + tinggi * 0.22, Math.min(14, tinggi * 0.42), '#ffe08a', 'left', 700);
        teks(kata, P.x + 58, y + tinggi * 0.64, Math.min(fk + 0.5, tinggi * 0.4, (P.w - 68) / kata.length / 0.52), '#fff3dc', 'left', 500);
        y += tinggi;
      }
    }
  }

  function render() {
    if (!L) return;
    const skala = canvas.width / L.W;
    if (Math.abs(skala - S) > 0.01) {
      S = skala;
      latar = null;
      sprite.clear();
    }
    fk = jepit((11.3 * L.W) / (canvas.clientWidth || L.W), 12, 14.5);
    if (!latar) {
      latar = document.createElement('canvas');
      latar.width = canvas.width;
      latar.height = canvas.height;
      const g = latar.getContext('2d');
      g.scale(S, S);
      lukisLatar(g, L.W, L.H, namaTema, L.pusat, L.alas, L.skala);
    }
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.drawImage(latar, 0, 0, L.W, L.H);
    if (guncang > 0.3) ctx.translate(Math.sin(waktu * 91) * guncang, Math.cos(waktu * 77) * guncang * 0.7);
    gambarHiasan();
    const nagaDepan = naga.sasaran !== null;
    if (!nagaDepan) skin.gambarNaga(ctx, naga.titik, naga.besar, waktu, 0);
    gambarMonster();
    gambarMusuhInfo();
    gambarNyawa();
    gambarTabel();
    gambarJimat();
    if (mode !== 'siap') {
      gambarRantai();
      gambarTangan();
      gambarTombol();
    }
    gambarMeja();
    if (nagaDepan) {
      pijar(ctx, naga.titik[0].x, naga.titik[0].y, naga.besar * 6, 'rgba(' + skin.jejak + ', .8)', 0.7);
      skin.gambarNaga(ctx, naga.titik, naga.besar * 1.15, waktu, naga.buka);
    }
    gambarHitungan();
    gambarEfek();
    gambarPapan();
    if (mode === 'jimat') gambarPilihJimat();
    if (mode === 'panduan') gambarPanduan();
    ctx.restore();
  }

  function luruh(nilai, dt, cepat) {
    return nilai > 0.001 ? nilai * Math.exp(-dt * cepat) : 0;
  }

  function update(dt) {
    waktu += dt;
    if (henti > 0) {
      henti -= dt;
      return;
    }
    if (mode !== 'panduan') jalankan(dt);
    if (mode === 'menunggu' && !sibuk()) balasTanding();
    if (mode === 'jimat') jimatDibuka = Math.min(1.5, jimatDibuka + dt * 1.6);
    posisiKartu(dt);
    const { sasaran } = naga;
    if (sasaran && sasaran.putar) {
      // Kepala naga berputar kecil di atas kartu sambil menunggu kartu berikutnya.
      sasaran.x0 = sasaran.x0 === undefined ? sasaran.x : sasaran.x0;
      sasaran.y0 = sasaran.y0 === undefined ? sasaran.y : sasaran.y0;
      sasaran.x = sasaran.x0 + Math.cos(waktu * 11) * sasaran.putar;
      sasaran.y = sasaran.y0 + Math.sin(waktu * 11) * sasaran.putar * 0.6;
    }
    gerakNaga(dt);
    guncang = luruh(guncang, dt, 7);
    kilat = luruh(kilat, dt, 8);
    merah = luruh(merah, dt, 3);
    monster.luka = luruh(monster.luka, dt, 6);
    monster.dorong = luruh(monster.dorong, dt, 5);
    monster.marahHalus = (monster.marahHalus || 0) + ((layar.niat && layar.niat.jenis === 'hantam' ? 0.8 : monster.marah) - (monster.marahHalus || 0)) * Math.min(1, dt * 8);
    hitungan.denyutT = luruh(hitungan.denyutT, dt, 9);
    hitungan.denyutK = luruh(hitungan.denyutK, dt, 9);
    layar.bayangMusuh += (layar.musuh - layar.bayangMusuh) * Math.min(1, dt * 2.6);
    layar.bayangNyawa += (layar.nyawa - layar.bayangNyawa) * Math.min(1, dt * 2.6);
    for (const id in denyutJimat) denyutJimat[id] = luruh(denyutJimat[id], dt, 5);
    for (const item of meja) item.lompat = luruh(item.lompat, dt, 9);
    for (const item of L.tombol) item.tekan = luruh(item.tekan, dt, 12);
    if (cakaran && (cakaran.umur += dt) > 0.34) cakaran = null;
    if (papan && (papan.umur += dt * laju) >= papan.lama) papan = null;
    if (pesan && (pesan.sisa -= dt) <= 0) pesan = null;
    if (jimatDitunjuk && (jimatDitunjuk.sisa -= dt) <= 0) jimatDitunjuk = null;
    for (let i = butir.length - 1; i >= 0; i--) {
      const item = butir[i];
      item.umur += dt;
      if (item.umur >= item.lama) {
        butir[i] = butir[butir.length - 1];
        butir.pop();
        continue;
      }
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vy += item.berat * dt;
      item.vx *= 1 - dt * 1.4;
    }
    for (let i = tulisan.length - 1; i >= 0; i--) if ((tulisan[i].umur += dt) >= tulisan[i].lama) tulisan.splice(i, 1);
    for (let i = terbang.length - 1; i >= 0; i--) {
      const item = terbang[i];
      item.umur += dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.r += item.vr * dt;
      if (item.umur >= 0.55) terbang.splice(i, 1);
    }
  }

  /* ---------- Masukan ---------- */

  const dalam = (p, k) => p.x >= k.x && p.x <= k.x + k.w && p.y >= k.y && p.y <= k.y + k.h;

  function kartuDi(p) {
    const daftar = tanganUrut();
    // Kolom sentuh memenuhi jarak antar kartu, jadi tidak ada celah mati di antaranya.
    const setengah = Math.max(L.kw / 2, Math.min(L.kw * 0.62, Math.abs(L.tangan[1].x - L.tangan[0].x) / 2));
    for (let i = daftar.length - 1; i >= 0; i--) {
      const v = tampilan.get(daftar[i].id);
      if (v && Math.abs(p.x - v.x) <= setengah && Math.abs(p.y - v.y) <= L.kh / 2 + 5) return daftar[i];
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || event.button > 0 || !L) return;
    event.preventDefault();
    const p = view.toLogical(event);
    fokus = -1;
    if (mode === 'panduan') {
      const P = kotakPanduan();
      if (dalam(p, { x: P.x + 10, y: P.y + 6, w: P.w - 76, h: 52 })) {
        halaman = p.x < P.x + 10 + (P.w - 76) / 2 ? 0 : 1;
        sound.play('click');
      } else tutupPanduan();
      return;
    }
    if (mode === 'jimat') {
      const item = kartuJimat().find((calon) => dalam(p, calon));
      if (item) pilihJimat(item.id);
      return;
    }
    if (mode === 'main') {
      laju = 2.6; // ketuk untuk mempercepat animasi
      return;
    }
    const item = L.tombol.find((calon) => dalam(p, calon));
    if (item) {
      lakukan(item.id);
      return;
    }
    const kartu = kartuDi(p);
    if (kartu) {
      pilihKartu(kartu);
      return;
    }
    const jimat = tempatJimat().find((calon) => Math.hypot(p.x - calon.x, p.y - calon.y) < 24 || (calon.nama && dalam(p, { x: calon.x - 18, y: calon.y - 18, w: 130, h: 36 })));
    jimatDitunjuk = jimat ? { id: jimat.id, x: jimat.x, y: jimat.y, sisa: 3 } : null;
    if (L.tabel && dalam(p, L.tabel)) lakukan('panduan');
  });

  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || shell.state !== 'playing' || !L) return;
    const p = view.toLogical(event);
    let tangan = false;
    sorot = null;
    if (mode === 'jimat') {
      const at = kartuJimat().findIndex((calon) => dalam(p, calon));
      if (at >= 0) fokus = at;
      tangan = at >= 0;
    } else if (mode === 'pilih') {
      const kartu = kartuDi(p);
      if (kartu) sorot = kartu.id;
      tangan = Boolean(kartu) || L.tombol.some((calon) => dalam(p, calon) && bisaTombol(calon.id));
      const jimat = tempatJimat().find((calon) => Math.hypot(p.x - calon.x, p.y - calon.y) < 20);
      if (jimat) jimatDitunjuk = { id: jimat.id, x: jimat.x, y: jimat.y, sisa: 0.6 };
    } else tangan = mode === 'panduan';
    canvas.style.cursor = tangan ? 'pointer' : 'default';
  });

  shell.onKey((code, { repeat }) => {
    const angka = /^(Digit|Numpad)([1-8])$/.exec(code);
    if (mode === 'panduan') {
      if (repeat) return true;
      if (code === 'ArrowLeft' || code === 'ArrowRight') halaman = 1 - halaman;
      else tutupPanduan();
      return true;
    }
    if (mode === 'jimat') {
      const banyak = duel.tawaran.length;
      if (angka && Number(angka[2]) <= banyak) pilihJimat(duel.tawaran[angka[2] - 1]);
      else if (code === 'ArrowLeft' || code === 'ArrowUp') fokus = (Math.max(0, fokus) + banyak - 1) % banyak;
      else if (code === 'ArrowRight' || code === 'ArrowDown') fokus = (fokus + 1) % banyak;
      else if ((code === 'Enter' || code === 'Space') && !repeat) pilihJimat(duel.tawaran[Math.max(0, fokus)]);
      else return false;
      return true;
    }
    if (mode === 'main') {
      if (code !== 'Enter' && code !== 'Space') return false;
      if (!repeat) laju = 2.6;
      return true;
    }
    if (mode !== 'pilih') return false;
    const daftar = tanganUrut();
    if (angka) {
      if (!repeat) pilihKartu(daftar[angka[2] - 1]);
      return true;
    }
    if (code === 'ArrowLeft' || code === 'ArrowRight') {
      fokus = fokus < 0 ? (code === 'ArrowRight' ? 0 : daftar.length - 1) : (fokus + (code === 'ArrowRight' ? 1 : daftar.length - 1)) % daftar.length;
      sound.play('naga-tarik');
      return true;
    }
    if (repeat) return code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'Enter';
    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') {
      if (fokus >= 0) pilihKartu(daftar[fokus]);
      return true;
    }
    const perintah = { Enter: 'serang', NumpadEnter: 'serang', KeyT: 'tahan', KeyB: 'buang', KeyR: 'rona', KeyN: 'napas', KeyU: 'urut', KeyI: 'panduan' }[code];
    if (perintah) {
      lakukan(perintah);
      return true;
    }
    if (code === 'Backspace' || code === 'KeyC') {
      pilihan = [];
      hitungUlang();
      return true;
    }
    return false;
  });

  /* ---------- AI ---------- */

  // Memilih kartu satu per satu lewat aksi yang sama dengan pemain, dengan jeda berpikir menurut tingkatnya.
  let otak = {};
  shell.bot((dt, ai) => {
    if (tanding) return;
    if (otak.duel !== duel) otak = { duel, tunggu: 0.6, rencana: null };
    if (sibuk() || (mode !== 'pilih' && mode !== 'jimat')) return;
    otak.tunggu -= dt;
    if (otak.tunggu > 0) return;
    const lambat = 1 - ai.skill;
    if (mode === 'jimat') {
      if (jimatDibuka < 1) return;
      pilihJimat(saranJimat(duel, ai.skill, ai.rand));
      otak.tunggu = 0.4 + lambat * 1.5;
      return;
    }
    if (!otak.rencana) {
      otak.rencana = putuskan(duel, ai.skill, ai.rand);
      otak.tunggu = 0.35 + lambat * (2.2 + ai.rand() * 2.4);
      return;
    }
    const { aksi: nama, ids } = otak.rencana;
    const salah = pilihan.find((id) => !ids.includes(id));
    const kurang = ids.find((id) => !pilihan.includes(id));
    const beda = salah === undefined ? kurang : salah;
    if (beda !== undefined && duel.tangan.some((kartu) => kartu.id === beda)) {
      pilihKartu(duel.tangan.find((kartu) => kartu.id === beda));
      otak.tunggu = 0.13 + lambat * 0.35;
      return;
    }
    otak.rencana = null;
    otak.tunggu = 0.3;
    lakukan(nama === 'lewat' ? 'serang' : nama);
  });

  new ResizeObserver(tata).observe(shell.root);
  new ResizeObserver(() => { if (Supis.bot || shell.root.closest('.arena')) tata(); }).observe(shell.stage.parentElement);
  window.addEventListener('resize', tata);
  if (document.fonts && document.fonts.load) {
    // Kanvas tidak memicu unduhan font, jadi diminta sendiri lalu kartunya digambar ulang.
    Promise.all([document.fonts.load('400 20px Bungee'), document.fonts.load('600 14px Lexend')]).then(() => sprite.clear(), () => {});
  }

  shell.loop(update, render);
  shell.ready();
})();
