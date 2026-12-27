/* Catur Raja • Partai penuh melawan teman atau mesin catur, serta 50 tantangan solo.
   Berkas ini dimuat dua kali: sekali sebagai game di halaman, sekali sebagai Web Worker yang hanya berpikir. */
(function () {
  'use strict';

  /* ---------- Papan 0x88: petak = baris * 16 + kolom, baris 0 paling atas (baris 8), putih maju ke atas ---------- */

  const PION = 1, KUDA = 2, GAJAH = 3, BENTENG = 4, MENTERI = 5, RAJA = 6;
  const HITAM = 8;
  const HURUF = ' pnbrqk';
  const NILAI = [0, 1, 3, 3, 5, 9, 0]; // nilai umum untuk papan skor
  const AWAL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const LANGKAH_KUDA = [-33, -31, -18, -14, 14, 18, 31, 33];
  const LANGKAH_RAJA = [-17, -16, -15, -1, 1, 15, 16, 17];
  const LURUS = [-16, -1, 1, 16];
  const MIRING = [-17, -15, 15, 17];
  const EP = 1, ROKADE = 2, GANDA = 3; // tanda khusus sebuah langkah
  const BESAR = 30000; // nilai mat, dikurangi jarak langkahnya

  /* Langkah = satu bilangan: asal | tujuan << 7 | promosi << 14 | tanda << 17 */
  const asalDari = (m) => m & 127;
  const tujuanDari = (m) => (m >> 7) & 127;
  const promosiDari = (m) => (m >> 14) & 7;
  const tandaDari = (m) => (m >> 17) & 3;
  const namaPetak = (sq) => 'abcdefgh'[sq & 7] + (8 - (sq >> 4));
  const petakDari = (nama) => (8 - Number(nama[1])) * 16 + 'abcdefgh'.indexOf(nama[0]);
  const tulis = (m) => namaPetak(asalDari(m)) + namaPetak(tujuanDari(m)) + (promosiDari(m) ? HURUF[promosiDari(m)] : '');

  /* Bilangan acak tetap untuk sidik jari posisi. */
  const acak32 = (function () {
    let s = 20261;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) | 0;
    };
  })();
  const larikAcak = (n) => Int32Array.from({ length: n }, acak32);
  const Z1 = larikAcak(16 * 128), Z2 = larikAcak(16 * 128);
  const ZR1 = larikAcak(16), ZR2 = larikAcak(16), ZE1 = larikAcak(128), ZE2 = larikAcak(128);
  const ZG1 = acak32(), ZG2 = acak32();

  /* Hak rokade yang tersisa setelah petak ini disentuh. Bit: 1 K, 2 Q, 4 k, 8 q. */
  const HAK = new Int32Array(128).fill(15);
  HAK[112] = 13; HAK[119] = 14; HAK[116] = 12; HAK[0] = 7; HAK[7] = 11; HAK[4] = 3;

  /* Nilai bidak dan petaknya, dalam seperseratus pion: tengah permainan dan akhir permainan. */
  const BOBOT_T = [0, 88, 330, 345, 495, 1010, 0];
  const BOBOT_A = [0, 110, 295, 315, 530, 960, 0];
  const FASE = [0, 0, 1, 1, 2, 4, 0];
  const T_TENGAH = new Int32Array(16 * 128), T_AKHIR = new Int32Array(16 * 128);
  (function () {
    const majuT = [0, 0, 3, 10, 22, 42, 72, 0], majuA = [0, 0, 6, 16, 34, 66, 115, 0];
    for (let warna = 0; warna < 2; warna++) {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        const sq = r * 16 + c;
        const maju = warna ? r : 7 - r; // 0 = baris sendiri
        const tepi = Math.min(c, 7 - c); // 0 di pinggir, 3 di tengah
        const pusat = Math.max(Math.abs(c - 3.5), Math.abs(maju - 3.5)) - 0.5; // 0 di pusat, 3 di pinggir
        const tanda = warna ? -1 : 1;
        const isi = (jenis, t, a) => {
          const i = ((jenis | (warna ? HITAM : 0)) << 7) | sq;
          T_TENGAH[i] = tanda * Math.round(BOBOT_T[jenis] + t);
          T_AKHIR[i] = tanda * Math.round(BOBOT_A[jenis] + a);
        };
        const tengah = tepi === 3 ? 1 : 0;
        isi(PION, majuT[maju] + (tengah ? (maju === 1 ? -14 : maju === 3 ? 22 : maju === 2 ? 8 : 10) : tepi === 2 && maju === 3 ? 6 : 0) - (tepi === 0 ? 4 : 0), majuA[maju]);
        isi(KUDA, 22 - 15 * pusat + (maju > 2 && maju < 6 ? 8 : 0) - (maju === 0 ? 8 : 0), 14 - 12 * pusat);
        isi(GAJAH, 14 - 7 * pusat - (maju === 0 ? 12 : 0) + ((maju === 1 && tepi === 1) ? 12 : 0), 8 - 6 * pusat);
        isi(BENTENG, (maju === 6 ? 18 : 0) + tepi * 3 - (maju === 0 && tepi === 0 ? 4 : 0), maju === 6 ? 12 : 4);
        isi(MENTERI, 6 - 3 * pusat - (maju > 1 && maju < 4 ? 4 : 0), 18 - 10 * pusat);
        isi(RAJA, (maju === 0 ? (c === 6 ? 36 : c === 2 ? 28 : c === 1 || c === 7 ? 24 : c === 4 ? 6 : -4) : -18 - maju * 16) - (maju > 0 ? tepi * 6 : 0), 26 - 17 * pusat);
      }
    }
  })();

  /** Satu papan dengan aturan lengkap dan pencari langkah. Dipakai layar, worker, dan uji. */
  function buatMesin() {
    const B = new Uint8Array(128);
    const raja = new Int32Array(2);
    const TUMPUK = 1400;
    const uTangkap = new Uint8Array(TUMPUK), uHak = new Uint8Array(TUMPUK), uSetengah = new Uint8Array(TUMPUK);
    const uEp = new Int32Array(TUMPUK), uH1 = new Int32Array(TUMPUK), uH2 = new Int32Array(TUMPUK), uM = new Int32Array(TUMPUK);
    const uT = new Int32Array(TUMPUK), uA = new Int32Array(TUMPUK), uF = new Int32Array(TUMPUK);
    let giliran = 0, hak = 0, ep = -1, setengah = 0, nomor = 1, h1 = 0, h2 = 0, ply = 0;
    let nT = 0, nA = 0, fase = 0; // nilai bidak berjalan, positif untuk putih

    function pasang(sq, p) {
      const i = (p << 7) | sq;
      B[sq] = p;
      h1 ^= Z1[i]; h2 ^= Z2[i];
      nT += T_TENGAH[i]; nA += T_AKHIR[i]; fase += FASE[p & 7];
    }
    function angkat(sq) {
      const p = B[sq], i = (p << 7) | sq;
      B[sq] = 0;
      h1 ^= Z1[i]; h2 ^= Z2[i];
      nT -= T_TENGAH[i]; nA -= T_AKHIR[i]; fase -= FASE[p & 7];
    }

    function muat(fen) {
      const [susunan, jalan, rokade, lewat, st, no] = fen.split(' ');
      B.fill(0);
      h1 = h2 = nT = nA = fase = ply = 0;
      let sq = 0;
      for (const ch of susunan) {
        if (ch === '/') sq = (sq & 112) + 16;
        else if (ch > '0' && ch < '9') sq += Number(ch);
        else {
          const jenis = HURUF.indexOf(ch.toLowerCase());
          const warna = ch === ch.toLowerCase() ? 1 : 0;
          pasang(sq, jenis | (warna ? HITAM : 0));
          if (jenis === RAJA) raja[warna] = sq;
          sq++;
        }
      }
      giliran = jalan === 'b' ? 1 : 0;
      hak = 0;
      for (const ch of rokade || '-') hak |= { K: 1, Q: 2, k: 4, q: 8 }[ch] || 0;
      ep = lewat && lewat !== '-' ? petakDari(lewat) : -1;
      setengah = Number(st) || 0;
      nomor = Number(no) || 1;
      if (giliran) { h1 ^= ZG1; h2 ^= ZG2; }
      h1 ^= ZR1[hak]; h2 ^= ZR2[hak];
      if (ep >= 0) { h1 ^= ZE1[ep]; h2 ^= ZE2[ep]; }
    }

    function fen() {
      const baris = [];
      for (let r = 0; r < 8; r++) {
        let teks = '', kosong = 0;
        for (let c = 0; c < 8; c++) {
          const p = B[r * 16 + c];
          if (!p) { kosong++; continue; }
          if (kosong) teks += kosong;
          kosong = 0;
          const ch = HURUF[p & 7];
          teks += p & HITAM ? ch : ch.toUpperCase();
        }
        baris.push(teks + (kosong || ''));
      }
      const hakTeks = (hak & 1 ? 'K' : '') + (hak & 2 ? 'Q' : '') + (hak & 4 ? 'k' : '') + (hak & 8 ? 'q' : '');
      return baris.join('/') + (giliran ? ' b ' : ' w ') + (hakTeks || '-') + ' ' + (ep >= 0 ? namaPetak(ep) : '-') + ' ' + setengah + ' ' + nomor;
    }

    /** Apakah petak ini diserang oleh warna itu. */
    function diserang(sq, oleh) {
      const w = oleh ? HITAM : 0;
      const d = oleh ? -16 : 16; // pion penyerang berada di arah ini
      let s = sq + d - 1;
      if (!(s & 0x88) && B[s] === (PION | w)) return true;
      s = sq + d + 1;
      if (!(s & 0x88) && B[s] === (PION | w)) return true;
      for (let i = 0; i < 8; i++) {
        s = sq + LANGKAH_KUDA[i];
        if (!(s & 0x88) && B[s] === (KUDA | w)) return true;
      }
      for (let i = 0; i < 8; i++) {
        const arah = LANGKAH_RAJA[i];
        const lurus = i === 1 || i === 3 || i === 4 || i === 6;
        s = sq + arah;
        if (s & 0x88) continue;
        if (B[s] === (RAJA | w)) return true;
        while (!(s & 0x88)) {
          const p = B[s];
          if (p) {
            if ((p & HITAM) === w) {
              const j = p & 7;
              if (j === MENTERI || j === (lurus ? BENTENG : GAJAH)) return true;
            }
            break;
          }
          s += arah;
        }
      }
      return false;
    }
    const skak = () => diserang(raja[giliran], giliran ^ 1);

    /* Daftar langkah semu disimpan di satu larik per kedalaman supaya tidak membuat sampah memori. */
    const LEBAR = 256;
    const DALAM = 96;
    const daftar = new Int32Array(LEBAR * DALAM);
    const urut = new Int32Array(LEBAR * DALAM);

    function buat(dasar, hanyaTangkap) {
      let n = dasar;
      const w = giliran ? HITAM : 0;
      const maju = giliran ? 16 : -16;
      const barisAwal = giliran ? 1 : 6, barisAkhir = giliran ? 7 : 0;
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = B[sq];
        if (!p || (p & HITAM) !== w) continue;
        const j = p & 7;
        if (j === PION) {
          let t = sq + maju;
          const naik = (t >> 4) === barisAkhir;
          if (!B[t] && (!hanyaTangkap || naik)) {
            if (naik) {
              for (let q = MENTERI; q >= KUDA; q--) daftar[n++] = sq | (t << 7) | (q << 14);
            } else {
              daftar[n++] = sq | (t << 7);
              if ((sq >> 4) === barisAwal && !B[t + maju]) daftar[n++] = sq | ((t + maju) << 7) | (GANDA << 17);
            }
          }
          for (let k = -1; k <= 1; k += 2) {
            t = sq + maju + k;
            if (t & 0x88) continue;
            if (B[t] ? (B[t] & HITAM) !== w : false) {
              if (naik) for (let q = MENTERI; q >= KUDA; q--) daftar[n++] = sq | (t << 7) | (q << 14);
              else daftar[n++] = sq | (t << 7);
            } else if (t === ep) daftar[n++] = sq | (t << 7) | (EP << 17);
          }
          continue;
        }
        if (j === KUDA || j === RAJA) {
          const arah = j === KUDA ? LANGKAH_KUDA : LANGKAH_RAJA;
          for (let i = 0; i < 8; i++) {
            const t = sq + arah[i];
            if (t & 0x88) continue;
            const q = B[t];
            if (q ? (q & HITAM) !== w : !hanyaTangkap) daftar[n++] = sq | (t << 7);
          }
          if (j === RAJA && !hanyaTangkap) {
            const pendek = giliran ? 4 : 1, panjang = giliran ? 8 : 2;
            if ((hak & pendek) && !B[sq + 1] && !B[sq + 2] && !diserang(sq, giliran ^ 1) && !diserang(sq + 1, giliran ^ 1)) daftar[n++] = sq | ((sq + 2) << 7) | (ROKADE << 17);
            if ((hak & panjang) && !B[sq - 1] && !B[sq - 2] && !B[sq - 3] && !diserang(sq, giliran ^ 1) && !diserang(sq - 1, giliran ^ 1)) daftar[n++] = sq | ((sq - 2) << 7) | (ROKADE << 17);
          }
          continue;
        }
        for (let i = 0; i < 8; i++) {
          const lurus = i === 1 || i === 3 || i === 4 || i === 6;
          if (j === GAJAH ? lurus : j === BENTENG ? !lurus : false) continue;
          const arah = LANGKAH_RAJA[i];
          let t = sq + arah;
          while (!(t & 0x88)) {
            const q = B[t];
            if (q) {
              if ((q & HITAM) !== w) daftar[n++] = sq | (t << 7);
              break;
            }
            if (!hanyaTangkap) daftar[n++] = sq | (t << 7);
            t += arah;
          }
        }
      }
      return n;
    }

    /** Jalankan langkah semu. false: rajanya sendiri terserang, langkahnya sudah dibatalkan. */
    function jalan(m) {
      const a = m & 127, t = (m >> 7) & 127, q = (m >> 14) & 7, tanda = m >> 17;
      const p = B[a];
      uM[ply] = m; uHak[ply] = hak; uEp[ply] = ep; uSetengah[ply] = setengah; uH1[ply] = h1; uH2[ply] = h2;
      uT[ply] = nT; uA[ply] = nA; uF[ply] = fase;
      uTangkap[ply] = B[t];
      setengah++;
      if (B[t]) { angkat(t); setengah = 0; }
      angkat(a);
      pasang(t, q ? (p & HITAM) | q : p);
      if ((p & 7) === PION) {
        setengah = 0;
        if (tanda === EP) angkat(t + (giliran ? -16 : 16));
      } else if ((p & 7) === RAJA) {
        raja[giliran] = t;
        if (tanda === ROKADE) {
          const kanan = t > a;
          const ra = kanan ? t + 1 : t - 2, rt = kanan ? t - 1 : t + 1;
          const b = B[ra];
          angkat(ra);
          pasang(rt, b);
        }
      }
      if (ep >= 0) { h1 ^= ZE1[ep]; h2 ^= ZE2[ep]; }
      ep = -1;
      if (tanda === GANDA) {
        // Petak en passant hanya dicatat bila memang ada pion lawan di sampingnya (penting untuk hitungan ulang posisi).
        const musuh = PION | (giliran ? 0 : HITAM);
        if ((!((t - 1) & 0x88) && B[t - 1] === musuh) || (!((t + 1) & 0x88) && B[t + 1] === musuh)) {
          ep = (a + t) >> 1;
          h1 ^= ZE1[ep]; h2 ^= ZE2[ep];
        }
      }
      const hakBaru = hak & HAK[a] & HAK[t];
      if (hakBaru !== hak) {
        h1 ^= ZR1[hak] ^ ZR1[hakBaru]; h2 ^= ZR2[hak] ^ ZR2[hakBaru];
        hak = hakBaru;
      }
      if (giliran) nomor++;
      giliran ^= 1;
      h1 ^= ZG1; h2 ^= ZG2;
      ply++;
      if (diserang(raja[giliran ^ 1], giliran)) { mundur(); return false; }
      return true;
    }

    function mundur() {
      ply--;
      giliran ^= 1;
      if (giliran) nomor--;
      const m = uM[ply];
      const a = m & 127, t = (m >> 7) & 127, q = (m >> 14) & 7, tanda = m >> 17;
      const p = q ? (B[t] & HITAM) | PION : B[t];
      B[a] = p;
      B[t] = uTangkap[ply];
      if ((p & 7) === RAJA) {
        raja[giliran] = a;
        if (tanda === ROKADE) {
          const kanan = t > a;
          const ra = kanan ? t + 1 : t - 2, rt = kanan ? t - 1 : t + 1;
          B[ra] = B[rt];
          B[rt] = 0;
        }
      } else if (tanda === EP) B[t + (giliran ? -16 : 16)] = PION | (giliran ? 0 : HITAM);
      hak = uHak[ply]; ep = uEp[ply]; setengah = uSetengah[ply]; h1 = uH1[ply]; h2 = uH2[ply];
      nT = uT[ply]; nA = uA[ply]; fase = uF[ply];
    }

    function legal() {
      const akhir = buat(LEBAR * (DALAM - 1), false);
      const hasil = [];
      for (let i = LEBAR * (DALAM - 1); i < akhir; i++) {
        const m = daftar[i];
        if (jalan(m)) { mundur(); hasil.push(m); }
      }
      return hasil;
    }

    function adaLangkah(dalam) {
      const dasar = LEBAR * dalam;
      const akhir = buat(dasar, false);
      for (let i = dasar; i < akhir; i++) if (jalan(daftar[i])) { mundur(); return true; }
      return false;
    }

    /** Berapa kali posisi sekarang sudah terjadi, termasuk yang sekarang. */
    function ulang() {
      let n = 1;
      for (let i = ply - 2; i >= 0 && i >= ply - setengah; i -= 2) if (uH1[i] === h1 && uH2[i] === h2) n++;
      return n;
    }

    /** Bidak yang tersisa tidak mungkin membuat mat. */
    function kurangBidak() {
      let kecil = 0, terang = 0, gelap = 0, kuda = 0;
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const j = B[sq] & 7;
        if (!j || j === RAJA) continue;
        if (j === PION || j === BENTENG || j === MENTERI) return false;
        kecil++;
        if (j === KUDA) kuda++;
        else if (((sq >> 4) + sq) & 1) gelap++;
        else terang++;
      }
      return kecil <= 1 || (!kuda && (!terang || !gelap));
    }

    /** '' masih berjalan, 'mat', 'pat', 'ulang', 'limapuluh', 'kurang' */
    function akhir() {
      if (!adaLangkah(DALAM - 1)) return skak() ? 'mat' : 'pat';
      if (kurangBidak()) return 'kurang';
      if (setengah >= 100) return 'limapuluh';
      if (ulang() >= 3) return 'ulang';
      return '';
    }

    function perft(dalam) {
      if (!dalam) return 1;
      const dasar = LEBAR * dalam;
      const akhirnya = buat(dasar, false);
      let n = 0;
      for (let i = dasar; i < akhirnya; i++) {
        if (!jalan(daftar[i])) continue;
        n += dalam === 1 ? 1 : perft(dalam - 1);
        mundur();
      }
      return n;
    }

    /* ---------- Penilaian posisi ---------- */

    const pionP = new Int32Array(10), pionH = new Int32Array(10); // jumlah pion per lajur, digeser satu
    const depanP = new Int32Array(10), depanH = new Int32Array(10); // pion paling belakang per lajur
    const isi = new Int32Array(64); // petak yang terisi, supaya papan cukup dibaca sekali

    function nilai() {
      let t = nT, a = nA;
      for (let i = 0; i < 10; i++) { pionP[i] = pionH[i] = 0; depanP[i] = -1; depanH[i] = 9; }
      let banyak = 0;
      for (let sq = 0; sq < 120; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = B[sq];
        if (!p) continue;
        isi[banyak++] = sq;
        if (p === PION) { const c = (sq & 7) + 1; pionP[c]++; depanP[c] = Math.max(depanP[c], sq >> 4); }
        else if (p === (PION | HITAM)) { const c = (sq & 7) + 1; pionH[c]++; depanH[c] = Math.min(depanH[c], sq >> 4); }
      }
      let gajahP = 0, gajahH = 0;
      for (let x = 0; x < banyak; x++) {
        const sq = isi[x], p = B[sq];
        const j = p & 7, hitam = p >> 3, s = hitam ? -1 : 1;
        const c = (sq & 7) + 1, r = sq >> 4;
        if (j === PION) {
          const kawan = hitam ? pionH : pionP;
          if (!kawan[c - 1] && !kawan[c + 1]) { t -= s * 12; a -= s * 14; }
          if (kawan[c] > 1) { t -= s * 8; a -= s * 16; }
          // Pion bebas: tidak ada pion lawan di depannya, di lajur sendiri atau tetangga.
          const bebas = hitam ? depanP[c - 1] <= r && depanP[c] <= r && depanP[c + 1] <= r : depanH[c - 1] >= r && depanH[c] >= r && depanH[c + 1] >= r;
          if (bebas) {
            const maju = hitam ? r : 7 - r;
            t += s * maju * maju * 1.6;
            a += s * (12 + maju * maju * 4);
          }
        } else if (j === GAJAH || j === KUDA || j === BENTENG) {
          if (j === GAJAH) { if (hitam) gajahH++; else gajahP++; }
          let gerak = 0;
          if (j === KUDA) {
            for (let i = 0; i < 8; i++) { const q = sq + LANGKAH_KUDA[i]; if (!(q & 0x88) && (!B[q] || (B[q] >> 3) !== hitam)) gerak++; }
            t += s * (gerak - 4) * 4; a += s * (gerak - 4) * 4;
          } else {
            const arah = j === GAJAH ? MIRING : LURUS;
            for (let i = 0; i < 4; i++) {
              let q = sq + arah[i];
              while (!(q & 0x88)) { gerak++; if (B[q]) break; q += arah[i]; }
            }
            if (j === GAJAH) { t += s * (gerak - 6) * 5; a += s * (gerak - 6) * 5; }
            else {
              const sendiri = hitam ? pionH[c] : pionP[c], lawan = hitam ? pionP[c] : pionH[c];
              t += s * ((gerak - 7) * 2 + (sendiri ? 0 : lawan ? 12 : 24));
              a += s * ((gerak - 7) * 4 + (sendiri ? 0 : 8));
            }
          }
        }
      }
      if (gajahP > 1) { t += 28; a += 42; }
      if (gajahH > 1) { t -= 28; a -= 42; }
      // Perisai pion di depan raja yang masih di baris belakang.
      for (let w = 0; w < 2; w++) {
        const k = raja[w], c = (k & 7) + 1, s = w ? -1 : 1, pion = w ? pionH : pionP;
        let terbuka = 0;
        for (let i = Math.max(1, c - 1); i <= Math.min(8, c + 1); i++) if (!pion[i]) terbuka++;
        t -= s * terbuka * 16;
      }
      // Akhir permainan yang sudah menang: giring raja lawan ke tepi, dekatkan raja sendiri.
      if (fase <= 8 && Math.abs(a) > 280) {
        const kalah = raja[a > 0 ? 1 : 0], menang = raja[a > 0 ? 0 : 1];
        const tepi = Math.max(Math.abs((kalah & 7) - 3.5), Math.abs((kalah >> 4) - 3.5));
        const jarak = Math.max(Math.abs((kalah & 7) - (menang & 7)), Math.abs((kalah >> 4) - (menang >> 4)));
        a += (a > 0 ? 1 : -1) * (tepi * 14 + (7 - jarak) * 9);
      }
      const f = Math.min(24, fase);
      let hasil = (t * f + a * (24 - f)) / 24;
      if (setengah > 40) hasil *= (120 - setengah) / 80; // makin dekat ke remis 50 langkah, makin kecil artinya
      return Math.round(giliran ? -hasil : hasil) + 8;
    }

    /* ---------- Pencari: alpha-beta bertahap dengan tabel ingatan ---------- */

    const UKURAN = 1 << 16;
    const tKunci = new Int32Array(UKURAN), tLangkah = new Int32Array(UKURAN), tNilai = new Int32Array(UKURAN);
    const pembunuh = new Int32Array(DALAM * 2);
    const riwayat = new Int32Array(16 * 128);
    let simpul = 0, jatah = 0, stop = false;

    function beri(dasar, n, utama, dalam) {
      for (let i = dasar; i < n; i++) {
        const m = daftar[i];
        const t = (m >> 7) & 127, korban = B[t] & 7;
        let v;
        if (m === utama) v = 1 << 28;
        else if (korban || m >> 17 === EP) v = (1 << 24) + (korban || PION) * 64 - (B[m & 127] & 7);
        else if ((m >> 14) & 7) v = (1 << 23) + ((m >> 14) & 7);
        else if (m === pembunuh[dalam * 2]) v = (1 << 22) + 1;
        else if (m === pembunuh[dalam * 2 + 1]) v = 1 << 22;
        else v = riwayat[(B[m & 127] << 7) | t];
        urut[i] = v;
      }
    }

    function ambil(i, n) {
      let k = i;
      for (let x = i + 1; x < n; x++) if (urut[x] > urut[k]) k = x;
      const m = daftar[k];
      if (k !== i) { daftar[k] = daftar[i]; urut[k] = urut[i]; }
      return m;
    }

    /** Tuntaskan tangkapan sebelum menilai, supaya tidak salah hitung di tengah pertukaran. */
    function tenang(alpha, beta, dalam) {
      if (++simpul >= jatah) { stop = true; return 0; }
      const diam = nilai();
      if (diam >= beta || dalam >= DALAM - 3) return diam;
      if (diam > alpha) alpha = diam;
      const dasar = dalam * LEBAR;
      const n = buat(dasar, true);
      beri(dasar, n, 0, dalam);
      let baik = diam;
      for (let i = dasar; i < n; i++) {
        const m = ambil(i, n);
        const korban = B[(m >> 7) & 127] & 7, q = (m >> 14) & 7;
        if (q && q !== MENTERI) continue;
        if (diam + BOBOT_A[korban || PION] + (q ? 850 : 0) + 160 < alpha) continue;
        if (!jalan(m)) continue;
        const v = -tenang(-beta, -alpha, dalam + 1);
        mundur();
        if (stop) return 0;
        if (v > baik) {
          baik = v;
          if (v > alpha) alpha = v;
          if (v >= beta) break;
        }
      }
      return baik;
    }

    function cariDalam(alpha, beta, sisa, dalam, bolehLewat) {
      if (dalam >= DALAM - 4) return nilai();
      if (setengah >= 100) return 0;
      if (setengah > 3) for (let i = ply - 4; i >= 0 && i >= ply - setengah; i -= 2) if (uH1[i] === h1 && uH2[i] === h2) return 0;
      const dalamSkak = skak();
      if (dalamSkak) sisa++;
      if (sisa <= 0) return tenang(alpha, beta, dalam);
      if (++simpul >= jatah) { stop = true; return 0; }
      if (fase <= 2 && kurangBidak()) return 0;

      const slot = h1 & (UKURAN - 1);
      let utama = 0;
      if (tKunci[slot] === h2) {
        utama = tLangkah[slot] & 0x7ffff;
        const isi = tNilai[slot];
        const dSimpan = (isi >> 2) & 63, jenis = isi & 3;
        let v = isi >> 8;
        if (v > 28000) v -= dalam; else if (v < -28000) v += dalam;
        if (dSimpan >= sisa && (jenis === 1 || (jenis === 2 && v >= beta) || (jenis === 3 && v <= alpha))) return v;
      }

      // Lewati giliran: bila tetap unggul jauh tanpa melangkah, cabang ini tidak perlu dilihat.
      if (bolehLewat && sisa >= 3 && !dalamSkak && fase > 2 && beta < 28000 && nilai() >= beta) {
        const epLama = ep;
        uH1[ply] = h1; uH2[ply] = h2;
        if (ep >= 0) { h1 ^= ZE1[ep]; h2 ^= ZE2[ep]; }
        ep = -1;
        giliran ^= 1; h1 ^= ZG1; h2 ^= ZG2; ply++;
        const setLama = setengah;
        setengah = 0;
        const v = -cariDalam(-beta, -beta + 1, sisa - 3, dalam + 1, false);
        setengah = setLama;
        ply--;
        giliran ^= 1; h1 = uH1[ply]; h2 = uH2[ply];
        ep = epLama;
        if (stop) return 0;
        if (v >= beta) return v > 28000 ? beta : v;
      }

      const dasar = dalam * LEBAR;
      const n = buat(dasar, false);
      beri(dasar, n, utama, dalam);
      const alphaAwal = alpha;
      let baik = -BESAR, pilihan = 0, sah = 0;
      for (let i = dasar; i < n; i++) {
        const m = ambil(i, n);
        const biasa = !B[(m >> 7) & 127] && !(m >> 14);
        if (!jalan(m)) continue;
        sah++;
        let v;
        if (sah === 1) v = -cariDalam(-beta, -alpha, sisa - 1, dalam + 1, true);
        else {
          let kurangi = 0;
          if (sisa >= 3 && sah > 4 && biasa && !dalamSkak) kurangi = sah > 14 ? 2 : 1;
          v = -cariDalam(-alpha - 1, -alpha, sisa - 1 - kurangi, dalam + 1, true);
          if (v > alpha && (kurangi || v < beta) && !stop) v = -cariDalam(-beta, -alpha, sisa - 1, dalam + 1, true);
        }
        mundur();
        if (stop) return 0;
        if (v > baik) {
          baik = v;
          pilihan = m;
          if (v > alpha) alpha = v;
          if (v >= beta) {
            if (biasa) {
              if (pembunuh[dalam * 2] !== m) { pembunuh[dalam * 2 + 1] = pembunuh[dalam * 2]; pembunuh[dalam * 2] = m; }
              const k = (B[m & 127] << 7) | ((m >> 7) & 127);
              riwayat[k] = Math.min(1 << 20, riwayat[k] + sisa * sisa);
            }
            break;
          }
        }
      }
      if (!sah) return dalamSkak ? -BESAR + dalam : 0;
      let simpan = baik;
      if (simpan > 28000) simpan += dalam; else if (simpan < -28000) simpan -= dalam;
      tKunci[slot] = h2;
      tLangkah[slot] = pilihan;
      tNilai[slot] = (simpan << 8) | (Math.min(63, sisa) << 2) | (baik >= beta ? 2 : baik <= alphaAwal ? 3 : 1);
      return baik;
    }

    /** Cari langkah terbaik. { simpul, dalam, lebar }
        lebar > 0: nilai semua langkah yang selisihnya masih di bawah lebar dihitung tepat, untuk lawan yang bisa keliru.
        Batasnya jumlah posisi, bukan waktu, jadi hasilnya sama di perangkat cepat dan lambat. */
    function cari(opsi) {
      const maksDalam = Math.min(40, (opsi && opsi.dalam) || 40);
      const lebar = (opsi && opsi.lebar) || 0;
      jatah = (opsi && opsi.simpul) || 20000;
      simpul = 0;
      stop = false;
      tKunci.fill(0); tLangkah.fill(0); tNilai.fill(0); pembunuh.fill(0); riwayat.fill(0);
      let akar = legal().map((m) => ({ m, v: 0 }));
      if (!akar.length) return { langkah: 0, nilai: skak() ? -BESAR : 0, daftar: [], dalam: 0, simpul: 0 };
      // Urutan awal: tangkapan besar dulu.
      akar.forEach((x) => { x.v = (B[tujuanDari(x.m)] & 7) * 100 - (B[asalDari(x.m)] & 7); });
      akar.sort((x, y) => y.v - x.v);
      let selesai = akar.map((x) => ({ m: x.m, v: 0 }));
      let tercapai = 0;
      for (let d = 1; d <= maksDalam; d++) {
        let alpha = -BESAR;
        const baru = [];
        for (let i = 0; i < akar.length; i++) {
          const m = akar[i].m;
          jalan(m);
          let v;
          const bawah = lebar && i ? Math.max(-BESAR, alpha - lebar) : alpha;
          if (!i || lebar) v = -cariDalam(-BESAR, -bawah, d - 1, 1, true);
          else {
            v = -cariDalam(-alpha - 1, -alpha, d - 1, 1, true);
            if (v > alpha && !stop) v = -cariDalam(-BESAR, -alpha, d - 1, 1, true);
          }
          mundur();
          if (stop) break;
          baru.push({ m, v });
          if (v > alpha) alpha = v;
        }
        if (stop && baru.length < 2) break;
        // Bila terpotong, langkah yang belum sempat dihitung menyusul di belakang dengan nilai lamanya.
        if (stop) {
          const sudah = new Set(baru.map((x) => x.m));
          const batas = Math.min(...baru.map((x) => x.v));
          for (const x of selesai) if (!sudah.has(x.m)) baru.push({ m: x.m, v: Math.min(x.v, batas) - 1 });
        }
        baru.sort((x, y) => y.v - x.v);
        akar = baru;
        selesai = baru;
        if (stop) break;
        tercapai = d;
        if (Math.abs(alpha) > 28000 && BESAR - Math.abs(alpha) <= d) break;
        if (akar.length === 1 && d >= 4) break;
      }
      return { langkah: selesai[0].m, nilai: selesai[0].v, daftar: selesai, dalam: tercapai, simpul };
    }

    /* ---------- Pembukti mat ---------- */

    let hitung = 0, batasHitung = 0;

    /** Pihak yang jalan bisa memaksa mat dalam n langkah atau kurang? Mengembalikan langkah pertamanya, atau 0. */
    function paksa(n, dalam) {
      const dasar = dalam * LEBAR;
      const akhirnya = buat(dasar, false);
      for (let putaran = 0; putaran < 2; putaran++) { // skak dicoba dulu
        if (putaran && n === 1) break;
        for (let i = dasar; i < akhirnya; i++) {
          const m = daftar[i];
          if (!m || !jalan(m)) { daftar[i] = 0; continue; }
          if (++hitung > batasHitung) { mundur(); return -1; }
          const dariSkak = skak();
          if (dariSkak !== !putaran) { mundur(); continue; }
          const kena = terpaksa(n - 1, dalam + 1, dariSkak);
          mundur();
          if (kena < 0) return -1;
          if (kena) return m;
        }
      }
      return 0;
    }
    /** Pihak yang bertahan: semua jawabannya tetap kena mat dalam n langkah lagi? */
    function terpaksa(n, dalam, dariSkak) {
      const dasar = dalam * LEBAR;
      const akhirnya = buat(dasar, false);
      let ada = false;
      for (let i = dasar; i < akhirnya; i++) {
        if (!jalan(daftar[i])) continue;
        ada = true;
        if (!n) { mundur(); return 0; }
        const m = paksa(n, dalam + 1);
        mundur();
        if (m < 0) return -1;
        if (!m) return 0;
      }
      return ada || dariSkak ? 1 : 0;
    }

    /** Semua langkah yang memaksa mat dalam n langkah. null bila hitungannya terlalu banyak. */
    function semuaMat(n, batas) {
      hitung = 0;
      batasHitung = batas || 4e6;
      const hasil = [];
      for (const m of legal()) {
        jalan(m);
        const kena = terpaksa(n - 1, 1, skak());
        mundur();
        if (kena < 0) return null;
        if (kena) hasil.push(m);
      }
      return hasil;
    }

    /** Jarak mat paling pendek untuk pihak yang jalan, sampai n langkah. 0 bila tidak ada. */
    function jarakMat(n) {
      hitung = 0;
      batasHitung = 6e6;
      for (let i = 1; i <= n; i++) if (paksa(i, 1) > 0) return i;
      return 0;
    }

    /** Jawaban yang paling lama bertahan saat kena mat dalam n langkah. */
    function tahanTerlama(n) {
      let baik = 0, lama = -1;
      for (const m of legal()) {
        jalan(m);
        const d = jarakMat(n);
        const nilaiTahan = d || 99;
        mundur();
        const tangkap = B[tujuanDari(m)] ? 0.5 : 0;
        if (nilaiTahan + tangkap > lama) { lama = nilaiTahan + tangkap; baik = m; }
      }
      return baik;
    }

    muat(AWAL);
    return {
      B, muat, fen, legal, jalan, mundur, skak, akhir, ulang, kurangBidak, perft, nilai, cari, semuaMat, jarakMat, tahanTerlama, diserang,
      raja: (w) => raja[w],
      get giliran() { return giliran; },
      get setengah() { return setengah; },
      get ply() { return ply; },
      langkahKe: (i) => uM[i],
      tangkapanKe: (i) => (uM[i] >> 17 === EP ? PION | (B[tujuanDari(uM[i])] & HITAM ? 0 : HITAM) : uTangkap[i]),
      /** Cari langkah sah dari teks seperti e2e4 atau e7e8q. */
      baca(teks) { return legal().find((m) => tulis(m) === teks) || 0; },
    };
  }

  /* ---------- Teka-teki mat. Semuanya lahir dari permainan mesin ini sendiri dan kuncinya hanya satu,
     dibuktikan lagi oleh tests/catur-raja.js ---------- */

  const TEKA = {
    1: [
      '7k/8/5N1p/8/5P1P/P4P2/2P1r3/2K3R1 w -',
      'k7/5R2/p1N3P1/5P2/p1P4P/1P6/8/6K1 w -',
      '3k4/2R2Q2/r7/p3P2P/P4Pq1/8/1P6/4K3 w -',
      '8/P2R4/4k3/3R4/2r2PP1/2p5/P1P4P/6K1 w -',
      '1Q2R3/p2k3r/2p5/2P5/7q/7P/2P2PP1/6K1 w -',
      '6q1/rp4k1/p3Q2R/3P2p1/6P1/3B3P/1P3P2/6K1 w -',
      'rn4Q1/7R/p2k1p2/4p3/4P3/1p1P1P2/1q4P1/3K1B2 w -',
      'r2R4/2k5/b1p3P1/1pP2P1B/p6P/P7/2P5/1K1R4 w -',
      'R7/R2nk1r1/8/3p1Q1p/1P1P1p2/4P2P/6P1/5nK1 w -',
      '1n6/1b3Q2/1P1R4/p3p1N1/Pq2P1nk/8/5P2/5BK1 w -',
      'R4br1/7p/6kp/1B2Qp2/8/1P3N1P/2q2PP1/6K1 w -',
      '2R3r1/2Q1b3/4k1p1/1P3RPp/3PP3/7q/PP1K4/8 w -',
      '1rbk4/6q1/ppQ3p1/8/2PN1b1p/P2P3P/1P4P1/4R1K1 w -',
      'rn1q2kr/1pR5/4N1pp/p4p2/P1B2BnP/P4N2/2P2PP1/6K1 w -',
      'r1bqkb1r/pp1np2p/5np1/4Np2/1PBPpB2/2N5/2P2PPP/R2QK2R w KQkq',
      '2bq1k1r/rpp1b3/4PnQ1/7p/p3N2P/P3n1PB/1P2K3/1R5R w -',
      '1r1q1b1r/p1p2ppp/n2k1n2/1B1p4/1p1P2bP/1P6/P1PNQPP1/R3K1NR w KQ',
      'r5k1/1p3b2/n4P1Q/p3R3/Pq1p2P1/1P6/2P5/4R1K1 w -',
      '2n1k1r1/2r5/qpp2Qpp/2p5/P3P3/2N1B1PP/P1P5/1R1R2K1 w -',
      '1Q5r/p3kq1n/7p/1B2P1p1/3B1pP1/P4P2/7P/5R1K w -',
      'r5R1/1q1p1k2/p3p2p/1p1nQN1P/1P3P2/N1P5/P7/2K5 w -',
      'b1q1k1r1/R4p2/4pQ2/1N1p3p/3P4/3B4/1PPP2Pb/2B4K w -',
      'k4r2/3Q1p1p/npN1pb1q/2P3p1/2P3P1/7P/PP3P1R/R3K3 w Q',
      '1R1nkq1r/3b3p/3p2p1/2pBp1B1/p3P1nP/P1PQ1N2/2P2PP1/6K1 w k',
      'r1q3kr/p2b2np/2p2Qp1/3N4/P2p2P1/3P4/1PP2P1P/2K1R2R w -',
      '6R1/q2pN2k/r4n2/pp1P3B/3Q4/8/PP1B2PP/5RK1 w -',
      'r1bQ4/ppP2r2/4kp1p/3p2p1/2B1PP2/4B3/PP5P/R3K2R w KQ',
      'r2q2n1/5kP1/7p/p2PQ3/1p3P1P/1P6/2r1B3/R3R1K1 w -',
      '1rbq1br1/p1p1k1p1/1pQ5/4Np2/1P1PPN1p/P3B3/2P3PP/R4RK1 w -',
      'rn1qkb1r/p2np3/bpp3pp/3p4/Q1P3pP/2NBPN2/PP1P1P2/R1BR2K1 w kq',
      '1rb2b2/5n1p/n2ppNpk/1pq2p1P/5P2/1PB1PN2/1PP2QPR/R3K3 w Q',
      'rn3R2/p5rp/PkpB4/R3N3/3PN1P1/1P6/8/6K1 w -',
      '2rqkb1r/Q3p3/5ppp/7B/PPPBP3/2NP3b/5PnP/R4K1R w k',
      '3kr3/p2pb3/3q1p2/PP1BN1p1/4P2r/4B2P/4QP1P/2R1K2R w -',
      '3kqbr1/prp2n2/3p4/1PNN1Q1p/8/1P2P3/P4PPP/2R1KR2 w -',
      'r2n1b1r/1b2kpq1/4pN1p/1ppp2PQ/PB1P4/1B2P1P1/1PP2P2/R3K2R w KQ',
    ],
    2: [
      '3n4/6R1/8/8/P4P1k/3PB3/6P1/7K w -',
      '1Bk5/3R4/3Q4/7p/7P/5KP1/8/2qn4 w -',
      '4k3/2R5/r7/p2QP2P/P4Pq1/8/1P6/4K3 w -',
      '1r2R3/p1k4r/2p5/2P5/7q/7P/2P2PP1/1Q4K1 w -',
      'rn3R2/p1k3rp/P1p5/R3N3/1B1PN1P1/1P6/8/6K1 w -',
      'r1r3k1/p3R3/4R3/1p5p/4B1P1/2P1B3/P1P2PP1/6K1 w -',
      'rqb2k1r/2p1p2p/p7/1p1PRnQ1/P1B5/2N5/1PP3PP/5R1K w -',
      '2r2qkr/5nbp/p2p4/3B4/P5Q1/1P5P/1BP3P1/2RK1R2 w -',
      '4qbr1/prpk1n2/3pN3/1P1N1Q1p/8/1P2P3/P4PPP/2R1KR2 w -',
      'r1q4r/p2b1knp/2p2pp1/3N4/P2p2P1/3P1Q2/1PP2P1P/2K1R2R w -',
      'r1b2k2/1npr3q/1p1p1B2/p2P3B/1PP1N3/P3PQP1/5P1P/R3K2R w KQ',
      '1r1q1b1r/p1p1kppp/n4n2/1B1pB3/1p1P2bP/1P6/P1PNQPP1/R3K1NR w KQ',
      '2n1q2r/2k2b2/B1p2p1b/2B1pP1p/3P2pP/6P1/P1PPNR2/1Q4K1 w -',
      '2rq3r/1b2b1k1/2pp1p2/p4Q1B/Pn2PR2/2N1B1P1/1PPR3P/6K1 w -',
      '4Qb2/1k4pr/3pN2p/3NpP1P/P7/1P3P2/2P4P/R4RK1 w -',
    ],
    3: [
      'rn3k1r/1pR5/5qpp/p4p2/P1BN1BnP/P4N2/2P2PP1/3Q2K1 w -',
      '2rk3r/2qn4/2n1Q3/1BB2R2/PP6/2b1P1P1/2P3P1/3R2K1 w -',
      'r1k5/5R2/3p2B1/3P4/p5P1/1Rp4P/6P1/7K w -',
      'r4bnr/p1p1p1p1/1p2N3/5k1p/3Pp3/P7/1PQ2P1P/R3K1R1 w Q',
      '2q4r/4k3/bp3R1p/p1p4Q/2Pn4/3PB1P1/PP5P/R5K1 w -',
      '5krn/1R6/p3P3/P1pp1N2/6P1/2N5/1PPb3P/4K3 w -',
      '2Q5/2b2k2/2Pp2pq/P2p1p1p/1B1n1P1P/6P1/7R/4R1K1 w -',
      'k4r2/7R/p1p3P1/p3NP2/2P4P/1P6/8/6K1 w -',
      'q4bnr/pp2kpp1/4b3/2p1Q2p/2BP1B2/5N2/PPP2PPP/R3K2R w KQ',
    ],
  };

  /** Tukar warna: papan dibalik atas bawah dan hitam jadi putih, supaya pemain kadang memegang hitam. */
  function tukarWarna(fen) {
    const [susunan, jalan, rokade] = fen.split(' ');
    const ganti = (teks) => teks.replace(/[a-z]/gi, (ch) => (ch === ch.toLowerCase() ? ch.toUpperCase() : ch.toLowerCase()));
    return susunan.split('/').reverse().map(ganti).join('/') + (jalan === 'w' ? ' b ' : ' w ') + (rokade === '-' ? '-' : ganti(rokade)) + ' - 0 1';
  }

  /* ---------- Lawan: tiap tokoh punya kesukaan sendiri ---------- */

  const TOKOH = {
    kancil: { nama: 'Kancil Iseng', gaya: 'acak', kata: ['Lompat ke mana ya?', 'Hihihi, giliranmu!', 'Aduh, kok begitu?'] },
    kerbau: { nama: 'Kerbau Lugu', gaya: 'pion', kata: ['Pionku maju terus!', 'Pelan asal sampai.', 'Hmm... berat juga.'] },
    merak: { nama: 'Merak Pamer', gaya: 'menteri', kata: ['Lihat menteriku, cantik kan?', 'Minggir, aku mau lewat!', 'Buluku rontok!'] },
    buaya: { nama: 'Buaya Rakus', gaya: 'rakus', kata: ['Nyam! Apa saja kumakan.', 'Lapar... lapar...', 'Gigiku ngilu!'] },
    kura: { nama: 'Kura-kura Sabar', gaya: 'bertahan', kata: ['Rumahku kuat.', 'Tidak usah buru-buru.', 'Cangkangku retak...'] },
    ular: { nama: 'Ular Licik', gaya: 'ringan', kata: ['Ssst... kejutan.', 'Kudaku melilitmu.', 'Desis... sial.'] },
    hantu: { nama: 'Burung Hantu', gaya: 'imbang', kata: ['Aku sudah hitung.', 'Malam masih panjang.', 'Huu... menarik.'] },
    banteng: { nama: 'Banteng Nekat', gaya: 'serang', kata: ['Seruduk rajanya!', 'Serang! Serang!', 'Tandukku patah!'] },
    elang: { nama: 'Elang Tajam', gaya: 'gajah', kata: ['Terlihat dari jauh.', 'Garis miring milikku.', 'Sayapku kena!'] },
    gajah: { nama: 'Gajah Baja', gaya: 'tukar', kata: ['Tukar saja semua.', 'Bentengku tak goyah.', 'Bum... aduh.'] },
    harimau: { nama: 'Harimau Bayangan', gaya: 'serang', kata: ['Aku sudah di belakangmu.', 'Satu terkaman lagi.', 'Grr... hebat juga.'] },
    naga: { nama: 'Naga Agung', gaya: 'imbang', kata: ['Seribu tahun aku berlatih.', 'Papan ini milikku.', 'Akhirnya... lawan sejati.'] },
  };

  const BABAK = ['Taman Pagi', 'Muara Sungai', 'Hutan Bambu', 'Kawah Api', 'Istana Langit'];

  /* Tiap level: jenis 'teka' (soal: [jumlah langkah mat, nomor]) atau permainan dengan target:
     mat = kalahkan rajanya, promosi, rebut (nilai bidak), skak (berapa kali), tahan (bertahan sekian langkah).
     otak: [batas posisi yang dihitung, kekacauan]. Makin besar kekacauan, makin sering keliru. */
  const teka = (name, goal, soal, jam, lain) => Object.assign({ jenis: 'teka', name, goal, soal, jam }, lain);
  const duel = (name, goal, tokoh, otak, fen, jam, lain) => Object.assign({ jenis: 'mat', name, goal, tokoh, otak, fen: fen || AWAL, jam }, lain);
  const misi = (jenis, target, batas, name, goal, tokoh, otak, fen, jam, lain) => Object.assign({ jenis, target, batas, name, goal, tokoh, otak, fen: fen || AWAL, jam }, lain);
  const deret = (n, dari, sampai) => Array.from({ length: sampai - dari + 1 }, (_, i) => [n, dari + i]);

  const LEVEL = [
    /* Babak 1: Taman Pagi */
    misi('promosi', 1, 20, 'Balapan Pion', 'Antar satu pion sampai ujung papan dalam 20 langkah.', 'kancil', [150, 320], '4k3/2ppp3/8/8/8/8/1PPPPP2/4K3 w - - 0 1', 240),
    teka('Kunci Pertama', 'Tiga soal. Temukan satu langkah yang membuat mat.', deret(1, 0, 2), 180),
    duel('Kancil Tanpa Menteri', 'Buat mat. Kancil lupa membawa menterinya.', 'kancil', [250, 260], 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 300),
    misi('rebut', 8, 16, 'Panen Pagi', 'Tangkap bidak senilai 8 poin dalam 16 langkah.', 'kerbau', [250, 240], '', 240),
    teka('Empat Gembok', 'Empat soal mat satu langkah.', deret(1, 3, 6), 200),
    misi('skak', 4, 16, 'Ketuk Pintu', 'Beri skak 4 kali dalam 16 langkah.', 'kura', [300, 200], 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R w KQkq - 0 1', 240),
    duel('Kerbau di Sawah', 'Buat mat, atau unggul 3 poin saat waktumu habis.', 'kerbau', [400, 220], '', 300),
    teka('Dua Pintu', 'Tiga mat satu langkah, lalu satu mat dua langkah.', [...deret(1, 7, 9), [2, 0]], 240),
    misi('tahan', 10, 10, 'Pagar Taman', 'Bertahan 10 langkah. Jangan sampai kena mat.', 'merak', [500, 150], 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1', 240),
    duel('Merak Bermenteri Dua', 'BOS: Merak membawa dua menteri, tapi tanpa benteng. Kalahkan dia!', 'merak', [600, 170], '1nbqkbn1/ppppqppp/4p3/8/8/8/PPPPPPPP/RNBQKBNR w KQ - 0 1', 360, { saran: 4 }),

    /* Babak 2: Muara Sungai */
    duel('Umpan Buaya', 'Buaya makan apa saja yang diumpankan. Jebak dia!', 'buaya', [700, 175], '', 330),
    teka('Lima Riak', 'Lima soal mat satu langkah.', deret(1, 10, 14), 200),
    misi('promosi', 1, 24, 'Pion Menyeberang', 'Promosikan satu pion dalam 24 langkah. Kuda lawan berjaga.', 'ular', [700, 170], '2n1k3/p5pp/8/8/8/8/PPPP1PPP/2N1K3 w - - 0 1', 240),
    duel('Cangkang Kura', 'Kamu memegang hitam. Bongkar benteng Kura-kura.', 'kura', [700, 160], 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 1', 330, { hitam: true }),
    teka('Arus Bawah', 'Dua soal mat dua langkah.', deret(2, 1, 2), 240),
    misi('rebut', 12, 16, 'Jala Penuh', 'Tangkap bidak senilai 12 poin dalam 16 langkah.', 'buaya', [900, 150], 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 0 1', 270),
    duel('Kuda Lawan Gajah', 'Kudamu melawan gajahnya. Buat mat atau unggul 3 poin.', 'elang', [900, 135], '2b1kb2/pppppppp/8/8/8/8/PPPPPPPP/1N2K1NR w - - 0 1', 300),
    teka('Tiga Pusaran', 'Tiga soal mat dua langkah.', deret(2, 3, 5), 300),
    duel('Rawa Ular', 'Ular bermain tanpa satu benteng. Tetap hati-hati.', 'ular', [1100, 120], '1nbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQk - 0 1', 330),
    duel('Raja Muara', 'BOS: Buaya tua melahap semua yang mendekat. Kalahkan dia!', 'buaya', [1500, 110], 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 390, { saran: 4 }),

    /* Babak 3: Hutan Bambu */
    duel('Benteng di Malam Hari', 'Akhir permainan. Kamu punya satu benteng lebih, jangan sampai lepas.', 'hantu', [1200, 110], '2r3k1/1b3ppp/p7/1p6/8/1P3P2/PBP3PP/1R1R2K1 w - - 0 1', 300),
    teka('Suara Bambu', 'Dua mat dua langkah. Cari langkah yang tidak terduga.', deret(2, 6, 7), 220),
    misi('tahan', 12, 12, 'Kepungan Malam', 'Bertahan 12 langkah melawan pasukan yang lebih besar.', 'banteng', [1200, 130], 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQK1NR w KQkq - 0 1', 270),
    duel('Tanduk Patah', 'Kamu hitam. Banteng main tanpa satu gajah tapi terus menyeruduk.', 'banteng', [1400, 110], 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RN1QKBNR w KQkq - 0 1', 330, { hitam: true }),
    teka('Badai Kunang-kunang', 'Delapan soal mat satu langkah. Cepat!', deret(1, 15, 22), 240),
    misi('skak', 4, 20, 'Lonceng Hutan', 'Beri skak 4 kali dalam 20 langkah.', 'hantu', [1400, 110], 'r2q1rk1/pp2bppp/2n1b3/3p4/8/2NB1N2/PP3PPP/R2QR1K1 w - - 0 1', 270),
    duel('Perang Menteri', 'Hanya menteri dan pion. Satu langkah salah bisa fatal.', 'merak', [1500, 95], '3qk3/pppp1ppp/8/8/8/8/PPPPPPPP/3QK3 w - - 0 1', 300),
    teka('Tiga Lentera', 'Dua mat dua langkah, lalu satu mat tiga langkah.', [...deret(2, 8, 9), [3, 0]], 330),
    duel('Bulan Miring', 'Elang kehilangan satu kuda. Hati-hati garis miringnya.', 'elang', [1800, 95], 'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 330),
    duel('Banteng Merah', 'BOS: Banteng Merah menyerang rajamu sejak awal. Tahan dan balas!', 'banteng', [2400, 80], '', 420, { saran: 4 }),

    /* Babak 4: Kawah Api */
    duel('Dinding Lava', 'Gajah Baja menyimpan dua benteng. Kamu punya menteri.', 'gajah', [2000, 90], 'r3k2r/pppp1ppp/8/8/8/8/PPPPPPPP/3QK3 w kq - 0 1', 330),
    teka('Batu Pijar', 'Satu mat dua langkah, lalu satu mat tiga langkah.', [[2, 10], [3, 1]], 300),
    misi('promosi', 1, 20, 'Lewat Celah Api', 'Promosikan satu pion dalam 20 langkah. Benteng lawan menunggu.', 'gajah', [2000, 90], '3r2k1/5ppp/8/8/8/8/PPPP1PPP/3R2K1 w - - 0 1', 270),
    duel('Terkaman Pertama', 'Kamu hitam. Harimau main tanpa satu kuda.', 'harimau', [2400, 80], 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1', 360, { hitam: true }),
    teka('Tiga Bara', 'Tiga mat dua langkah. Jangan takut berkorban.', deret(2, 11, 13), 300),
    misi('rebut', 20, 20, 'Bongkar Kawah', 'Tangkap bidak senilai 20 poin dalam 20 langkah.', 'gajah', [2400, 80], 'r1bq1rk1/ppp2ppp/2n2n2/3pp3/1b1PP3/2N1BN2/PPP1BPPP/R2QK2R w KQ - 0 1', 300),
    duel('Barisan Acak', 'Letak bidak diacak dan tidak ada rokade. Pikir sendiri dari awal.', 'ular', [2800, 80], 'nrbbqknr/pppppppp/8/8/8/8/PPPPPPPP/NRBBQKNR w - - 0 1', 360),
    teka('Dua Letusan', 'Dua soal mat tiga langkah.', deret(3, 2, 3), 330),
    misi('tahan', 14, 14, 'Di Bibir Kawah', 'Bertahan 14 langkah tanpa satu benteng dan satu kuda.', 'harimau', [2800, 80], 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKB1R w Kkq - 0 1', 300),
    duel('Harimau Bayangan', 'BOS: Harimau Bayangan jarang keliru. Cari celahnya!', 'harimau', [4000, 50], '', 450, { saran: 5 }),

    /* Babak 5: Istana Langit */
    duel('Sayap Badai', 'Elang membuka serangan dari garis miring.', 'elang', [3500, 60], 'rn1qkbnr/pbpppppp/1p6/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 390),
    teka('Tangga Awan', 'Dua mat tiga langkah. Bayangkan sampai ujungnya.', deret(3, 4, 5), 330),
    duel('Tiga Perwira', 'Menterimu melawan benteng, gajah, dan kuda.', 'gajah', [3500, 60], 'rnb1k3/pppppppp/8/8/8/8/PPPPPPPP/2BQK3 w q - 0 1', 360),
    misi('skak', 5, 26, 'Genta Istana', 'Beri skak 5 kali dalam 26 langkah.', 'hantu', [3500, 60], '2kr3r/ppp2ppp/2n1bn2/2b1p3/4P3/2NB1N2/PPPB1PPP/R2Q1RK1 w - - 0 1', 300),
    teka('Hujan Bintang', 'Sepuluh soal mat satu langkah. Rekor menunggu!', deret(1, 23, 32), 270),
    duel('Tembok Emas', 'Kamu hitam melawan Gajah Baja yang tenang.', 'gajah', [4500, 50], '', 420, { hitam: true }),
    misi('promosi', 1, 26, 'Tangga ke Langit', 'Promosikan satu pion dalam 26 langkah melawan benteng dan gajah.', 'hantu', [4500, 50], '2r3k1/pb4pp/8/8/3P4/2P5/PP3PPP/2RB2K1 w - - 0 1', 300),
    teka('Tiga Mahkota', 'Tiga soal mat tiga langkah. Ujian terakhir sebelum Naga.', deret(3, 6, 8), 420),
    duel('Naga Muda', 'Naga muda bermain tanpa satu gajah. Pemanasan sebelum ayahnya.', 'naga', [6000, 40], 'rn1qkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 420),
    duel('Naga Agung', 'BOS TERAKHIR: Kalahkan Naga Agung dan rebut mahkota Catur Raja!', 'naga', [12000, 20], '', 480, { saran: 6, urung: 4 }),
  ];
  LEVEL.forEach((lv, i) => {
    lv.level = i + 1;
    lv.bos = (i + 1) % 10 === 0;
    lv.babak = Math.floor(i / 10);
    lv.saran = lv.saran || (lv.jenis === 'teka' ? 1 : 3);
    lv.urung = lv.jenis === 'teka' ? 0 : lv.urung || 3;
  });

  /* ---------- Pekerjaan mesin: dipanggil worker, uji, atau langsung bila worker tidak tersedia ---------- */

  function acakDari(benih) {
    let a = benih >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Kesukaan tokoh, ditambahkan ke nilai langkah (seperseratus pion). */
  function selera(mesin, m, gaya) {
    const B = mesin.B;
    const a = asalDari(m), t = tujuanDari(m), j = B[a] & 7, korban = B[t] & 7;
    const saya = mesin.giliran;
    const rajaLawan = mesin.raja(saya ^ 1);
    const maju = saya ? (t >> 4) - (a >> 4) : (a >> 4) - (t >> 4);
    switch (gaya) {
      case 'pion': return j === PION ? 26 + maju * 8 : 0;
      case 'menteri': return j === MENTERI ? 38 : 0;
      case 'rakus': return korban ? 40 + NILAI[korban] * 12 : 0;
      case 'bertahan': return (maju < 0 ? 10 : 0) - (korban ? 12 : 0) - (maju > 1 ? 14 : 0) + (tandaDari(m) === ROKADE ? 60 : 0);
      case 'ringan': return j === KUDA ? 26 : j === GAJAH ? 10 : 0;
      case 'gajah': return j === GAJAH ? 26 : 0;
      case 'tukar': return korban && NILAI[korban] >= NILAI[j] ? 34 : j === BENTENG ? 8 : 0;
      case 'serang': {
        const jarak = (s) => Math.max(Math.abs((s & 7) - (rajaLawan & 7)), Math.abs((s >> 4) - (rajaLawan >> 4)));
        return j === RAJA ? -10 : (jarak(a) - jarak(t)) * 7 + (korban ? 8 : 0);
      }
      default: return 0;
    }
  }

  /** Dorongan kecil untuk pemain AI menuju target misinya. */
  function dorongan(mesin, m, sasaran) {
    const j = mesin.B[asalDari(m)] & 7;
    if (sasaran === 'rebut') return NILAI[mesin.B[tujuanDari(m)] & 7] * 30;
    if (sasaran === 'promosi') return promosiDari(m) ? 900 : j === PION ? 35 : 0;
    if (sasaran !== 'skak') return 0;
    mesin.jalan(m);
    const kena = mesin.skak();
    mesin.mundur();
    return kena ? 110 : 0;
  }

  function langkahTokoh(mesin, otak, gaya, acak, sasaran) {
    const [simpul, kacau] = otak;
    const rand = acakDari(acak);
    const kasar = kacau >= 150;
    const r = mesin.cari({ simpul, dalam: kasar ? 3 : 40, lebar: Math.min(400, 60 + kacau * 1.5) });
    let baik = r.langkah, puncak = -1e9;
    for (const { m, v } of r.daftar) {
      if (v < r.nilai - 60 - kacau * 1.5) continue;
      // Mat yang sudah terlihat tidak dilewatkan, kecuali oleh lawan yang masih pemula.
      const s = Math.max(-3000, Math.min(3000, v)) + (rand() + rand() - 1) * kacau + selera(mesin, m, gaya) * (0.4 + Math.min(1, kacau / 100)) + (sasaran ? dorongan(mesin, m, sasaran) : 0) + (v > 28000 && !kasar ? 1e6 + v : 0);
      if (s > puncak) { puncak = s; baik = m; }
    }
    return { langkah: baik, nilai: r.nilai };
  }

  /** Mutu langkah pemain dibanding langkah terbaik menurut mesin. */
  function mutu(rugi, korban) {
    if (rugi <= 18) return korban ? 'brilian' : 'tepat';
    if (rugi <= 60) return 'bagus';
    if (rugi <= 140) return 'biasa';
    return rugi <= 280 ? 'meleset' : 'blunder';
  }

  /** Bidak yang baru jalan sengaja ditaruh di petak yang bisa dimakan bidak lebih murah. */
  function pengorbanan(mesin, m) {
    const t = tujuanDari(m), nilai = NILAI[mesin.B[t] & 7];
    if (nilai < 3 || promosiDari(m)) return false;
    const makan = NILAI[mesin.tangkapanKe(mesin.ply - 1) & 7];
    if (nilai <= makan + 1) return false;
    return mesin.legal().some((x) => tujuanDari(x) === t && (NILAI[mesin.B[asalDari(x)] & 7] || 10) < nilai);
  }

  const ANALISIS = 9000;

  /** tugas: { jenis, fen, riwayat: [langkah], ... }. Hanya data polos, supaya bisa dikirim ke worker. */
  function kerjakan(mesin, tugas) {
    mesin.muat(tugas.fen);
    for (const m of tugas.riwayat) mesin.jalan(m);
    const hemat = tugas.hemat || 1;
    if (tugas.jenis === 'tinjau') { // giliran pemain: cari langkah terbaik untuk saran dan bilah keunggulan
      const r = mesin.cari({ simpul: Math.round((tugas.simpul || ANALISIS) * hemat) });
      return { langkah: r.langkah, nilai: r.nilai };
    }
    if (tugas.jenis === 'balas') { // pemain baru jalan: nilai mutunya, lalu pilih langkah lawan
      const korban = pengorbanan(mesin, tugas.riwayat[tugas.riwayat.length - 1]);
      const cek = mesin.cari({ simpul: Math.round(ANALISIS * 0.8 * hemat) });
      const r = langkahTokoh(mesin, [Math.round(tugas.otak[0] * hemat), tugas.otak[1]], tugas.gaya, tugas.acak);
      return { langkah: r.langkah, nilai: -cek.nilai, korban };
    }
    if (tugas.jenis === 'pilih') return langkahTokoh(mesin, [Math.round(tugas.otak[0] * hemat), tugas.otak[1]], tugas.gaya || 'imbang', tugas.acak, tugas.sasaran);
    if (tugas.jenis === 'kunci') return { kunci: mesin.semuaMat(tugas.n) || [] }; // semua langkah yang tetap memaksa mat
    if (tugas.jenis === 'tahan') return { langkah: mesin.tahanTerlama(tugas.n) };
    throw new Error('Tugas tidak dikenal');
  }

  /* ---------- Ronde: aturan target, poin, dan bintang, tanpa gambar ---------- */

  const POIN_MUTU = { brilian: 150, tepat: 30, bagus: 15, biasa: 5, meleset: 0, blunder: 0 };
  const POIN_TEKA = [0, 220, 450, 760];
  const RANTAI_SARAN = 5; // sekian langkah tepat berturut-turut memberi satu saran
  const NYAWA = 3;
  const URUNG_AI = 3; // jatah urungkan per partai lawan AI. Lawan teman tidak punya, karena papannya milik berdua
  const BATAS_BATTLE = 16; // battle: juri menilai setelah sekian langkah, supaya satu ronde muat dalam semenit

  function buatRonde(nomor, battle, duel) {
    const lv = duel
      ? { jenis: 'duel', fen: AWAL, hitam: duel.hitam, babak: 0, saran: 0, urung: duel.teman ? 0 : URUNG_AI, jam: 0 }
      : LEVEL[nomor - 1];
    const mesin = buatMesin();
    const r = {
      lv, mesin, duel, battle: Boolean(battle),
      fen: '', riwayat: [], kita: 0, // warna pemain
      langkah: 0, rebut: 0, hilang: 0, skak: 0, salah: 0, bantuan: 0,
      saran: lv.saran, urung: lv.urung, jam: lv.jam, skor: 0, rantai: 0, rantaiTerbaik: 0, brilian: 0,
      soal: 0, sisa: 0, soalMulai: lv.jam, // khusus teka-teki
      jejak: [], // keadaan sebelum tiap langkah pemain, untuk urungkan
      usai: null,
    };

    r.batas = lv.jenis === 'mat' ? (r.battle ? BATAS_BATTLE : 0) : lv.batas || 0;

    r.pasangPapan = function () {
      let fen = lv.jenis === 'teka' ? TEKA[lv.soal[r.soal][0]][lv.soal[r.soal][1]] + ' - 0 1' : lv.fen;
      if (lv.jenis === 'teka') {
        r.sisa = lv.soal[r.soal][0];
        r.soalMulai = r.jam;
        // Mulai babak 2, tiap soal kedua dimainkan sebagai hitam.
        if (nomor > 10 && r.soal % 2) fen = tukarWarna(fen);
        r.kita = fen.split(' ')[1] === 'b' ? 1 : 0;
      } else r.kita = lv.hitam ? 1 : 0;
      r.fen = fen;
      r.riwayat = [];
      mesin.muat(fen);
    };

    r.tugas = (jenis, isi) => Object.assign({ jenis, fen: r.fen, riwayat: r.riwayat.slice() }, isi);

    /** Selisih nilai bidak di papan, positif bila pemain unggul. */
    r.selisih = function () {
      let n = 0;
      for (let sq = 0; sq < 120; sq++) {
        const p = mesin.B[sq];
        if (p && !(sq & 0x88)) n += (p >> 3) === r.kita ? NILAI[p & 7] : -NILAI[p & 7];
      }
      return n;
    };

    function selesai(hasil, alasan, bintang) {
      if (r.usai) return;
      if (!duel && hasil === 'win') r.skor += 600 + nomor * 15 + Math.round(Math.max(0, r.jam) * (lv.jenis === 'teka' ? 2 : 1.5)) + (r.saran + r.urung) * 40;
      r.usai = { hasil, alasan, bintang: hasil === 'win' ? bintang : 0 };
    }
    r.selesai = selesai;

    /** Jalankan satu langkah sah milik siapa pun. Mengembalikan kejadiannya untuk layar. */
    r.jalankan = function (m) {
      const milikKita = mesin.giliran === r.kita;
      if (milikKita && lv.urung) {
        r.jejak.push({ n: r.riwayat.length, skor: r.skor, langkah: r.langkah, rebut: r.rebut, hilang: r.hilang, skak: r.skak, rantai: r.rantai });
      }
      const bidak = mesin.B[asalDari(m)];
      mesin.jalan(m);
      r.riwayat.push(m);
      const tangkap = mesin.tangkapanKe(mesin.ply - 1);
      const kejadian = { m, bidak, milikKita, tangkap, skak: mesin.skak(), akhir: mesin.akhir(), promosi: promosiDari(m), rokade: tandaDari(m) === ROKADE, ep: tandaDari(m) === EP };
      if (duel) {
        if (kejadian.akhir === 'mat') selesai(milikKita ? 'win' : 'lose', 'mat', 0);
        else if (kejadian.akhir) selesai('draw', kejadian.akhir);
        return kejadian;
      }
      const harga = NILAI[tangkap & 7];
      if (milikKita) {
        r.langkah++;
        if (tangkap) { r.rebut += harga; r.skor += harga * 55; }
        if (kejadian.skak) { r.skak++; r.skor += 30; }
        if (kejadian.promosi) r.skor += 250;
      } else if (tangkap) r.hilang += harga;
      if (lv.jenis !== 'teka') periksa(kejadian);
      return kejadian;
    };

    function bintangMisi() {
      const hemat = lv.jenis === 'tahan' ? 1 : (r.batas - r.langkah) / r.batas;
      const n = hemat >= 0.25 ? 3 : hemat >= 0.1 ? 2 : 1;
      return Math.max(1, n - (r.bantuan > 2 ? 1 : 0));
    }

    function periksa(k) {
      const { akhir, milikKita } = k;
      if (akhir === 'mat') {
        if (!milikKita) selesai('lose', 'mat');
        else selesai('win', 'mat', lv.jenis === 'mat' ? (r.bantuan > 2 ? 2 : 3) : 3);
        return;
      }
      if (milikKita) {
        if (lv.jenis === 'promosi' && k.promosi) selesai('win', 'target', bintangMisi());
        else if (lv.jenis === 'rebut' && r.rebut >= lv.target) selesai('win', 'target', bintangMisi());
        else if (lv.jenis === 'skak' && r.skak >= lv.target) selesai('win', 'target', bintangMisi());
        if (r.usai) return;
      }
      if (akhir) {
        if (lv.jenis === 'tahan') selesai('win', akhir, bintangMisi());
        else selesai('draw', akhir);
        return;
      }
      if (r.batas && r.langkah >= r.batas && !milikKita) {
        if (lv.jenis === 'tahan') selesai('win', 'target', bintangMisi());
        else if (lv.jenis === 'mat') juri();
        else selesai('lose', 'batas');
      }
    }

    /** Waktu atau langkah habis di permainan biasa: yang unggul 3 poin bidak menang. */
    function juri() {
      const n = r.selisih();
      if (n >= (r.battle ? 2 : 3)) selesai('win', 'juri', r.battle && n >= 6 ? 2 : 1);
      else selesai('lose', 'juri');
    }

    r.habisWaktu = function () {
      if (duel) return;
      r.jam = 0;
      if (lv.jenis === 'mat') juri();
      else selesai('lose', 'waktu');
    };

    /** Poin mutu langkah dan rantai langkah tepat. Mengembalikan { mutu, bonus, dapatSaran }. */
    r.nilaiMutu = function (rugi, korban) {
      const jenis = mutu(rugi, korban);
      const lanjut = jenis === 'tepat' || jenis === 'brilian';
      let bonus = POIN_MUTU[jenis], dapatSaran = false;
      if (lanjut) {
        r.rantai++;
        r.rantaiTerbaik = Math.max(r.rantaiTerbaik, r.rantai);
        bonus += Math.min(8, r.rantai - 1) * 8;
        if (r.rantai % RANTAI_SARAN === 0) { r.saran++; dapatSaran = true; }
        if (jenis === 'brilian') r.brilian++;
      } else if (jenis !== 'bagus') r.rantai = 0;
      r.skor += bonus;
      return { mutu: jenis, bonus, dapatSaran };
    };

    r.bisaUrung = () => r.urung > 0 && r.jejak.length > 0 && !r.usai && mesin.giliran === r.kita;
    /** Batalkan langkah pemain yang terakhir beserta balasannya. Mengembalikan langkah yang dibatalkan. */
    r.urungkan = function () {
      const s = r.jejak.pop();
      const batal = r.riwayat.splice(s.n);
      batal.forEach(() => mesin.mundur());
      r.skor = s.skor; r.langkah = s.langkah; r.rebut = s.rebut; r.hilang = s.hilang; r.skak = s.skak; r.rantai = 0;
      r.urung--;
      r.bantuan++;
      return batal;
    };

    /* Teka-teki */
    r.salahLangkah = function () {
      r.salah++;
      r.rantai = 0;
      if (r.salah >= NYAWA) selesai('lose', 'nyawa');
    };
    /** Soal ini terpecahkan. true bila masih ada soal berikutnya. */
    r.soalBeres = function () {
      const n = lv.soal[r.soal][0];
      const cepat = Math.max(0, 1 - (r.soalMulai - r.jam) / (n * 25));
      const poin = Math.round(POIN_TEKA[n] * (1 + cepat * 0.5));
      r.skor += poin;
      r.rantai++;
      r.poinSoal = poin;
      if (r.soal + 1 >= lv.soal.length) {
        const kurang = r.salah + r.bantuan;
        selesai('win', 'teka', kurang ? (kurang === 1 ? 2 : 1) : 3);
        return false;
      }
      return true;
    };

    r.pasangPapan();
    return r;
  }

  /* Di dalam worker berkas ini berhenti di sini: hanya berpikir dan menjawab. */
  if (typeof window === 'undefined' && typeof importScripts === 'function') {
    const mesin = buatMesin();
    self.onmessage = (event) => {
      const { id, tugas } = event.data;
      self.postMessage({ id, hasil: kerjakan(mesin, tugas) });
    };
    return;
  }

  /* ---------- Antarmuka ---------- */

  const { sound, skins } = Supis;
  const TAU = Math.PI * 2;
  const HEMAT = Supis.reducedMotion;
  const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
  const campur = (a, b, t) => a + (b - a) * t;
  const halus = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  /* ---------- Pikiran mesin di worker, supaya layar tidak macet ---------- */

  const otakMesin = (function () {
    const berkas = document.currentScript && document.currentScript.src;
    const tunggu = new Map();
    let pekerja = null, nomor = 0, cadangan = null;

    // Tanpa worker (misalnya dibuka langsung dari berkas), dihitung di sini dengan jatah lebih kecil.
    function sendiri(id) {
      setTimeout(() => {
        const isi = tunggu.get(id);
        if (!isi) return;
        tunggu.delete(id);
        cadangan = cadangan || buatMesin();
        isi.jawab(kerjakan(cadangan, Object.assign({ hemat: 0.3 }, isi.tugas)));
      }, 30);
    }
    try {
      pekerja = new Worker(berkas);
      pekerja.onmessage = ({ data }) => {
        const isi = tunggu.get(data.id);
        tunggu.delete(data.id);
        if (isi) isi.jawab(data.hasil);
      };
      pekerja.onerror = (event) => {
        event.preventDefault();
        pekerja = null;
        for (const id of tunggu.keys()) sendiri(id);
      };
    } catch (err) {
      pekerja = null;
    }
    return {
      tanya(tugas, jawab) {
        const id = ++nomor;
        tunggu.set(id, { tugas, jawab });
        if (pekerja) pekerja.postMessage({ id, tugas });
        else sendiri(id);
      },
      lupakan: () => tunggu.clear(),
    };
  })();

  const shell = Supis.mount({
    id: 'catur-raja',
    campaign: LEVEL,
    hud: [{ id: 'score', label: 'Skor', value: 0 }, { id: 'time', label: 'Waktu', value: '-' }, { id: 'steps', label: 'Langkah', value: 0 }],
    pausable: true,
    confirmRestart: true,
    menuLabel: 'Menu',
    intro: { title: 'Catur Raja', text: 'Putih jalan dulu. Skakmat raja lawan atau akhiri partai dengan remis.' },
    onStart: ({ reason, level }) => mulai(level, reason === 'battle'),
    onReady: () => siapkan(shell.level, false),
    onPause: () => { seret = null; },
  });
  const view = Supis.canvas(shell.stage, 480, 640, 'Papan catur');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  /* ---------- Keadaan layar ---------- */

  let r = null; // ronde
  let fase = 'diam'; // diam, siap, cek, pikir, jeda, promosi, usai
  let tahap = 0; // penghitung waktu fase
  let nomorRonde = 0;
  let skin = null;
  let bidakTampil = []; // { p, sq, x, y, dari, t, lama, angkat }
  let gugur = [], serpih = [], teks = [], cincin = [], panah = null;
  let pilih = -1, sah = [], kursor = -1, tampilKursor = false, seret = null, sorot = -1;
  let akhirLangkah = null, tinjauan = null, balasan = null, kunci = null, menungguCek = null;
  let promosi = null; // { pilihan: [langkah], fokus }
  let bilah = 0, bilahTuju = 0; // keunggulan pemain -1..1
  let goyang = 0, kilat = 0, ucapan = null, tangkapanKita = [], tangkapanLawan = [], perayaan = null, robohRaja = 0;
  let skorTampil = 0, detikTerakhir = -1, pengumuman = null;

  /* ---------- Tata letak: satuan canvas sama dengan piksel layar ---------- */

  const L = { lebar: false, W: 480, H: 640, u: 56, bx: 16, by: 80, b: 12, tombol: [] };
  const penggaris = Supis.el('div', { class: 'cr-ukur', 'aria-hidden': 'true' });
  shell.root.append(penggaris);
  let latar = null, latarKunci = '';
  const cap = new Map(); // gambar bidak siap pakai

  function ruang() {
    const arena = Supis.bot || shell.root.closest('.arena');
    const kotak = (arena ? shell.stage.parentElement : penggaris).getBoundingClientRect();
    return [Math.max(120, kotak.width), Math.max(120, kotak.height)];
  }

  function tata() {
    let [w, h] = ruang();
    const besar = Math.max(1, 330 / Math.min(w, h)); // layar sangat kecil digambar utuh lalu diperkecil
    w *= besar; h *= besar;
    L.lebar = w - h >= 108;
    if (L.lebar) {
      L.H = Math.round(Math.min(h, 900));
      L.panel = Math.round(jepit(w - L.H - 14, 94, 300));
      L.W = L.H + 14 + L.panel;
      L.b = Math.round(L.H * 0.036);
      L.u = (L.H - 2 * L.b - 4) / 8;
      L.bx = L.b + 2; L.by = L.b + 2;
      L.px = L.H + 14;
    } else {
      L.W = Math.round(Math.min(w, h - 104));
      L.H = Math.round(Math.min(h, L.W * 1.62));
      L.b = Math.max(6, Math.round(L.W * 0.018));
      L.u = (L.W - 2 * L.b - 4) / 8;
      const sisa = L.H - (L.u * 8 + 2 * L.b);
      L.atas = jepit(sisa * 0.42, 42, 92);
      L.bawah = sisa - L.atas;
      L.bx = L.b + 2; L.by = L.atas + L.b;
      L.panel = 0;
    }
    if (view.w !== L.W || view.h !== L.H) view.setSize(L.W, L.H);
    latarKunci = '';
    susunTombol();
    for (const b of bidakTampil) if (b.t >= b.lama) [b.x, b.y] = titik(b.sq);
  }

  /** Tinggi panel pemain di duel dan letak panel kita. Dipakai panelnya dan tombolnya. */
  function ruangDuel() {
    const h = L.lebar ? Math.min(130, L.H * 0.26) : L.atas - 4;
    return { h, bawah: L.lebar ? L.H - h - 3 : L.by + L.u * 8 + L.b + 3 };
  }

  function susunTombol() {
    if (r.duel && r.duel.teman) { L.tombol = []; return; }
    const t = [];
    if (r.duel) {
      const { bawah } = ruangDuel();
      if (L.lebar) { // di antara daftar langkah dan panel kita
        const h = jepit(L.H * 0.085, 44, 56);
        t.push({ id: 'urung', x: L.px + 2, y: bawah - h - 8, w: L.panel - 4, h });
      } else { // di kanan panel kita
        const tinggi = L.H - bawah - 2, h = jepit(tinggi - 10, 40, 50), w = jepit(L.W * 0.4, 92, 150);
        t.push({ id: 'urung', x: L.W - w - 10, y: bawah + (tinggi - h) / 2, w, h });
      }
    } else if (L.lebar) {
      const h = jepit(L.H * 0.085, 44, 56), w = L.panel, x = L.px;
      if (w >= 190) {
        t.push({ id: 'saran', x, y: L.H - h - 4, w: (w - 8) / 2, h }, { id: 'urung', x: x + (w + 8) / 2, y: L.H - h - 4, w: (w - 8) / 2, h });
      } else t.push({ id: 'saran', x, y: L.H - 2 * h - 12, w, h }, { id: 'urung', x, y: L.H - h - 4, w, h });
    } else {
      const h = jepit(L.bawah - 12, 44, 52), y = L.H - h - 3, w = Math.max(92, L.W * 0.27);
      t.push({ id: 'saran', x: L.W - 2 * w - 10, y, w, h }, { id: 'urung', x: L.W - w - 3, y, w, h });
    }
    L.tombol = t;
  }

  const balik = () => Boolean(r && r.kita);
  /** Titik kaki bidak (tengah bawah petak). */
  function titik(sq) {
    let c = sq & 7, b = sq >> 4;
    if (balik()) { c = 7 - c; b = 7 - b; }
    return [L.bx + (c + 0.5) * L.u, L.by + (b + 0.9) * L.u];
  }
  function sudut(sq) {
    let c = sq & 7, b = sq >> 4;
    if (balik()) { c = 7 - c; b = 7 - b; }
    return [L.bx + c * L.u, L.by + b * L.u];
  }
  function petakDi(x, y) {
    let c = Math.floor((x - L.bx) / L.u), b = Math.floor((y - L.by) / L.u);
    if (c < 0 || c > 7 || b < 0 || b > 7) return -1;
    if (balik()) { c = 7 - c; b = 7 - b; }
    return b * 16 + c;
  }

  /* ---------- Gambar siap pakai ---------- */

  function gambarBidak(p) {
    const kunciCap = skin.id + p + '@' + Math.round(L.u * 10) + '@' + canvas.width;
    let c = cap.get(kunciCap);
    if (!c) {
      if (cap.size > 60) cap.clear();
      const skala = canvas.width / L.W;
      const s = Math.ceil(L.u * 1.24 * skala);
      c = document.createElement('canvas');
      c.width = c.height = Math.max(8, s);
      const g = c.getContext('2d');
      g.scale(s / 1.24, s / 1.24);
      skin.bidak(g, p & 7, p >> 3, 0.62, 1.12, 1);
      cap.set(kunciCap, c);
    }
    return c;
  }

  function cetak(p, x, y, skala, alfa) {
    const s = L.u * 1.24 * (skala || 1);
    if (alfa !== undefined) ctx.globalAlpha = alfa;
    ctx.drawImage(gambarBidak(p), x - s / 2, y - s * (1.12 / 1.24), s, s);
    ctx.globalAlpha = 1;
  }

  const PEMANDANGAN = [
    { langit: ['#8fd3c1', '#e9f6d2', '#6aa867'], panel: 'rgba(16,58,46,0.82)', tepi: '#f2d27a' },
    { langit: ['#123a56', '#e58a5b', '#175064'], panel: 'rgba(9,38,56,0.84)', tepi: '#ffb27a' },
    { langit: ['#07231f', '#12493a', '#04130f'], panel: 'rgba(3,26,20,0.84)', tepi: '#b9f27c' },
    { langit: ['#1c0a14', '#7a1f16', '#260a0a'], panel: 'rgba(36,8,8,0.84)', tepi: '#ff9d4a' },
    { langit: ['#1b1147', '#6c3f96', '#241352'], panel: 'rgba(24,13,60,0.84)', tepi: '#ffd76a' },
  ];

  function lukisLatar(g, W, H, babak) {
    const s = PEMANDANGAN[babak];
    const langit = g.createLinearGradient(0, 0, 0, H);
    langit.addColorStop(0, s.langit[0]);
    langit.addColorStop(0.55, s.langit[1]);
    langit.addColorStop(1, s.langit[2]);
    g.fillStyle = langit;
    g.fillRect(0, 0, W, H);
    const bukit = (y, t, warna, n) => {
      g.fillStyle = warna;
      g.beginPath();
      g.moveTo(0, H);
      for (let i = 0; i <= 40; i++) g.lineTo((i / 40) * W, y + Math.sin((i / 40) * n + n) * t + Math.sin((i / 40) * n * 2.3) * t * 0.4);
      g.lineTo(W, H);
      g.fill();
    };
    const lingkar = (x, y, rad, warna) => { g.fillStyle = warna; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); };
    const cahaya = (x, y, rad, warna) => {
      const c = g.createRadialGradient(x, y, 0, x, y, rad);
      c.addColorStop(0, warna);
      c.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = c;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    };
    if (babak === 0) {
      cahaya(W * 0.86, H * 0.1, W * 0.4, 'rgba(255,246,190,0.95)');
      bukit(H * 0.34, 16, '#9ccf9a', 6);
      bukit(H * 0.62, 18, '#6fb074', 8);
      for (let i = 0; i < 9; i++) { // semak berbentuk pion
        const x = W * (i / 8), y = H * 0.9 + (i % 2) * 14;
        g.fillStyle = i % 2 ? '#3f7f4d' : '#357045';
        g.beginPath(); g.ellipse(x, y, 26, 10, 0, 0, TAU); g.fill();
        g.fillRect(x - 7, y - 30, 14, 30);
        lingkar(x, y - 38, 14, g.fillStyle);
      }
    } else if (babak === 1) {
      cahaya(W * 0.8, H * 0.42, W * 0.36, 'rgba(255,214,140,0.95)');
      lingkar(W * 0.8, H * 0.46, 34, '#ffe2a1');
      g.fillStyle = '#1b5a6e';
      g.fillRect(0, H * 0.54, W, H);
      g.fillStyle = 'rgba(255,214,150,0.5)';
      for (let i = 0; i < 26; i++) g.fillRect(W * 0.8 - (i * 37) % 90, H * 0.55 + i * H * 0.017, 26 + (i * 17) % 60, 2);
      g.strokeStyle = '#0a2b38';
      for (let i = 0; i < 7; i++) {
        const x = W * (i / 6), y = H * (0.6 + (i % 3) * 0.12);
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 60); g.moveTo(x, y); g.lineTo(x - 18, y + 14); g.moveTo(x, y); g.lineTo(x + 18, y + 14); g.stroke();
        lingkar(x + 4, y - 66, 24, '#0c3a3f'); lingkar(x + 24, y - 56, 16, '#0c3a3f'); lingkar(x - 16, y - 56, 17, '#0c3a3f');
      }
    } else if (babak === 2) {
      cahaya(W * 0.84, H * 0.14, W * 0.3, 'rgba(214,255,190,0.55)');
      lingkar(W * 0.84, H * 0.14, 30, '#eaffd6');
      for (let i = 0; i < 20; i++) {
        const x = ((i * 137) % 100) / 100 * W, t = 7 + (i % 4) * 4;
        g.fillStyle = ['#0d3a2b', '#145239', '#1c6b45', '#0a2f24'][i % 4];
        g.fillRect(x, 0, t, H);
        g.fillStyle = 'rgba(190,255,150,0.25)';
        for (let y = (i * 53) % 90; y < H; y += 84) g.fillRect(x - 1, y, t + 2, 3);
      }
    } else if (babak === 3) {
      cahaya(W * 0.75, H * 0.3, W * 0.5, 'rgba(255,110,40,0.55)');
      g.fillStyle = '#2a0b0e';
      g.beginPath(); g.moveTo(W * 0.36, H * 0.75); g.lineTo(W * 0.68, H * 0.24); g.lineTo(W * 0.8, H * 0.24); g.lineTo(W * 1.1, H * 0.75); g.fill();
      g.strokeStyle = '#ff7a2a';
      g.lineCap = 'round';
      for (const [w, c] of [[14, 'rgba(255,90,20,0.35)'], [5, '#ffb347']]) {
        g.lineWidth = w; g.strokeStyle = c;
        g.beginPath(); g.moveTo(W * 0.74, H * 0.25); g.bezierCurveTo(W * 0.7, H * 0.4, W * 0.84, H * 0.5, W * 0.78, H * 0.75); g.stroke();
      }
      bukit(H * 0.78, 20, '#1a0608', 9);
      cahaya(W * 0.3, H, W * 0.5, 'rgba(255,80,20,0.4)');
    } else {
      for (let i = 0; i < 70; i++) { g.globalAlpha = 0.3 + ((i * 7) % 10) / 14; lingkar(((i * 193) % 997) / 997 * W, ((i * 379) % 991) / 991 * H * 0.7, 0.8 + (i % 3) * 0.6, '#fff6d8'); }
      g.globalAlpha = 1;
      cahaya(W * 0.8, H * 0.2, W * 0.35, 'rgba(255,215,130,0.6)');
      g.fillStyle = '#3a2070';
      for (let i = 0; i < 5; i++) {
        const x = W * (0.1 + i * 0.22), t = H * (0.24 + (i % 2) * 0.1);
        g.fillRect(x - 22, H * 0.86 - t, 44, t);
        g.beginPath(); g.moveTo(x - 34, H * 0.86 - t); g.quadraticCurveTo(x - 6, H * 0.84 - t, x, H * 0.74 - t); g.quadraticCurveTo(x + 6, H * 0.84 - t, x + 34, H * 0.86 - t); g.fill();
      }
      g.fillStyle = 'rgba(244,226,255,0.3)';
      for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(W * (i / 13), H * (0.86 + (i % 3) * 0.05), 74, 22, 0, 0, TAU); g.fill(); }
    }
  }

  function siapLatar() {
    const babak = r ? r.lv.babak : 0;
    const kunciBaru = [skin.id, babak, canvas.width, canvas.height, L.W, L.H, balik()].join();
    if (kunciBaru === latarKunci) return;
    latarKunci = kunciBaru;
    latar = latar || document.createElement('canvas');
    latar.width = canvas.width;
    latar.height = canvas.height;
    const g = latar.getContext('2d');
    g.scale(canvas.width / L.W, canvas.height / L.H);
    lukisLatar(g, L.W, L.H, babak);
    // Bayangan papan
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.fillRect(L.bx - L.b + 3, L.by - L.b + 5, L.u * 8 + L.b * 2, L.u * 8 + L.b * 2);
    skin.papan(g, L.bx, L.by, L.u, L.b, balik());
  }

  /* ---------- Avatar satwa ---------- */

  function avatar(id, x, y, rad, time, kaget) {
    const S = { kancil: ['#b8743a', '#f3dfbc'], kerbau: ['#4d4a55', '#8d8794'], merak: ['#1577a8', '#38c5a8'], buaya: ['#4f8a3a', '#d7e8a0'], kura: ['#6fa05a', '#8a6236'], ular: ['#7a4fb0', '#e7c64f'], hantu: ['#7c5a3e', '#f1ddb8'], banteng: ['#a52a22', '#f0c9a8'], elang: ['#4a3324', '#ffffff'], gajah: ['#7d93a8', '#b8c8d6'], harimau: ['#f08a24', '#fff1dc'], naga: ['#1f8f63', '#ffd257'] }[id];
    const [a, b] = S;
    const kedip = (time + rad) % 3.7 < 0.13;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rad / 50, rad / 50);
    const g = ctx.createRadialGradient(-12, -16, 4, 0, 0, 52);
    g.addColorStop(0, '#fff7dd');
    g.addColorStop(1, PEMANDANGAN[r ? r.lv.babak : 0].tepi);
    ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU);
    ctx.fillStyle = g; ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.translate(0, HEMAT ? 4 : 4 + Math.sin(time * 1.8) * 1.4);
    const bulat = (px, py, rx, ry, w, rot) => { ctx.fillStyle = w; ctx.beginPath(); ctx.ellipse(px, py, rx, ry, rot || 0, 0, TAU); ctx.fill(); };
    const segi = (w, ...t) => { ctx.fillStyle = w; ctx.beginPath(); t.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.fill(); };
    const dua = (f) => { f(-1); f(1); };
    if (id === 'merak') for (let i = -4; i <= 4; i++) { const t = i * 0.34; bulat(Math.sin(t) * 38, 4 - Math.cos(t) * 38, 8, 15, '#2f9f7c', t); bulat(Math.sin(t) * 42, 4 - Math.cos(t) * 42, 5, 6, '#f1c84a', t); bulat(Math.sin(t) * 42, 4 - Math.cos(t) * 42, 2.6, 3.2, '#17386e', t); }
    if (id === 'kura') { bulat(0, 26, 44, 32, '#8a6236'); bulat(0, 24, 34, 23, '#a97c46'); }
    if (id === 'kerbau' || id === 'banteng') dua((s) => { ctx.strokeStyle = '#f3e6cc'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s * 20, -16); ctx.quadraticCurveTo(s * 46, id === 'kerbau' ? -8 : -20, s * 38, id === 'kerbau' ? -34 : -44); ctx.stroke(); });
    if (id === 'naga') dua((s) => { segi(b, [s * 10, -22], [s * 30, -46], [s * 24, -14]); segi('#ff7a2b', [s * 24, -10], [s * 46, -14], [s * 30, 4], [s * 46, 12], [s * 24, 18]); });
    if (id === 'gajah') dua((s) => { bulat(s * 34, 0, 18, 26, a); bulat(s * 34, 2, 11, 18, '#e8b8bf'); });
    if (id === 'kancil') dua((s) => { bulat(s * 24, -24, 8, 18, a, s * 0.5); bulat(s * 24, -24, 4, 12, b, s * 0.5); });
    if (id === 'harimau') dua((s) => { bulat(s * 22, -24, 11, 11, a); bulat(s * 22, -24, 6, 6, '#3a1d0a'); });
    if (id === 'hantu') dua((s) => segi(a, [s * 8, -24], [s * 28, -40], [s * 28, -10]));
    // Kepala
    const lebar = { buaya: 26, ular: 24, merak: 17, elang: 26, kura: 20, gajah: 27 }[id] || 29;
    bulat(0, id === 'merak' ? 2 : 0, lebar, id === 'buaya' ? 24 : id === 'merak' ? 20 : 30, a);
    if (id === 'elang') bulat(0, -4, 25, 24, b);
    if (id === 'harimau') { ctx.strokeStyle = '#3a1d0a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(0, -17); dua((s) => { ctx.moveTo(s * 9, -27); ctx.lineTo(s * 7, -17); ctx.moveTo(s * 28, -2); ctx.lineTo(s * 18, 0); ctx.moveTo(s * 27, 8); ctx.lineTo(s * 18, 8); }); ctx.stroke(); }
    if (id === 'hantu') dua((s) => bulat(s * 11, -5, 13, 13, b));
    if (id === 'ular') { segi(b, [0, -26], [8, -16], [0, -7], [-8, -16]); ctx.strokeStyle = '#e2364a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, 36); ctx.lineTo(-5, 42); ctx.moveTo(0, 36); ctx.lineTo(5, 42); ctx.stroke(); }
    // Moncong
    if (id === 'buaya') { bulat(0, 22, 22, 18, a); bulat(0, 28, 20, 9, b); dua((s) => { bulat(s * 7, 12, 2.6, 2, '#1d3813'); segi('#ffffff', [s * 6, 24], [s * 9, 31], [s * 12, 24]); segi('#ffffff', [s * 14, 23], [s * 17, 29], [s * 19, 22]); }); }
    else if (id === 'merak' || id === 'elang' || id === 'hantu') segi('#f2a72e', [-7, 3], [7, 3], [0, id === 'elang' ? 22 : 15]);
    else if (id === 'gajah') { ctx.strokeStyle = a; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(0, 34, 13, 36); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); dua((s) => { ctx.moveTo(s * 13, 16); ctx.lineTo(s * 17, 30); }); ctx.stroke(); }
    else if (id !== 'ular') {
      bulat(0, 14, id === 'kerbau' || id === 'banteng' ? 19 : 15, 12, b);
      if (id === 'kerbau' || id === 'banteng') { dua((s) => bulat(s * 7, 12, 3, 4, '#2a1410')); if (id === 'banteng') { ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 20, 6, 0.2, Math.PI - 0.2); ctx.stroke(); } }
      else { bulat(0, 8, 5, 3.6, '#2a1410'); ctx.strokeStyle = '#2a1410'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 13, 6, 0.3, Math.PI - 0.3); ctx.stroke(); }
      if (id === 'naga') dua((s) => { segi('#ffffff', [s * 6, 20], [s * 9, 29], [s * 12, 19]); });
    }
    // Mata
    const my = { buaya: -12, merak: -4, kura: -6 }[id] || -6, mx = { merak: 6, hantu: 11, buaya: 13 }[id] || 11;
    dua((s) => {
      bulat(s * mx, my, kaget ? 7.4 : 6, kedip ? 0.8 : kaget ? 8 : 6.4, '#ffffff');
      if (!kedip) bulat(s * mx + 0.8, my + 0.8, kaget ? 2.4 : 3.3, kaget ? 2.4 : 3.6, id === 'naga' ? '#c8230f' : '#161016');
      if (id === 'banteng' || id === 'harimau' || id === 'naga' || id === 'elang' || id === 'buaya') { ctx.strokeStyle = '#1c0d08'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(s * (mx - 7), my - 5); ctx.lineTo(s * (mx + 7), my - 10); ctx.stroke(); }
    });
    if (id === 'merak') { ctx.strokeStyle = '#38c5a8'; ctx.lineWidth = 2; ctx.beginPath(); for (const s of [-6, 0, 6]) { ctx.moveTo(0, -16); ctx.lineTo(s, -30); } ctx.stroke(); for (const s of [-6, 0, 6]) bulat(s, -31, 2.6, 2.6, '#f1c84a'); }
    ctx.restore();
    if (r && r.lv.bos) { // mahkota kecil bos
      segi('#ffcf3a', [-17, -42], [-21, -62], [-9, -53], [0, -67], [9, -53], [21, -62], [17, -42]);
      ctx.lineWidth = 2.4; ctx.strokeStyle = '#6b3d05'; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, 49, 0, TAU);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,10,4,0.75)'; ctx.stroke();
    ctx.restore();
  }

  /* ---------- Efek ---------- */

  // Hiasan memakai acak sendiri, supaya acak untuk langkah lawan sama bagi kedua pemain battle.
  const hias = Supis.randomFrom(20253);

  function percik(x, y, n, warna, tenaga) {
    if (HEMAT) return;
    for (let i = 0; i < n && serpih.length < 130; i++) {
      const a = hias() * TAU, v = (0.4 + hias()) * (tenaga || 90);
      serpih.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 1.4 + hias() * 3, t: 0, lama: 0.5 + hias() * 0.5, c: warna[(hias() * warna.length) | 0], berat: 200 });
    }
  }
  /** Teks melompat. Bila ada teks lain di tempat yang sama, yang baru turun satu baris. */
  function lompatTeks(isi, x, y, warna, ukuran) {
    const u = ukuran || 16;
    x = jepit(x, 60, L.W - 60);
    y = Math.max(30, y);
    for (let i = 0; i < 4 && teks.some((t) => Math.abs(t.x - x) < 90 && Math.abs(t.y - y) < (t.u + u) * 0.55); i++) y += u * 1.2;
    teks.push({ isi, x, y, c: warna, u, t: 0 });
  }

  /** Bidak yang dimakan pecah jadi kepingan sesuai bahan skinnya. */
  function pecahkan(p, x, y) {
    const c = gambarBidak(p), s = L.u * 1.24, keping = [];
    const n = HEMAT ? 1 : 3;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = Math.atan2(j - 1, i - 1) + (hias() - 0.5);
      keping.push({ i, j, vx: Math.cos(a) * 70 * hias() + (i - 1) * 60, vy: -60 - hias() * 90 + (j - 1) * 30, vr: (hias() - 0.5) * 9 });
    }
    gugur.push({ c, n, s, x: x - s / 2, y: y - s * (1.12 / 1.24), keping, t: 0 });
    percik(x, y - L.u * 0.4, 16, skin.warna.pecah, 130);
  }

  function bicara(tokoh, i) {
    if (!tokoh) return;
    ucapan = { isi: TOKOH[tokoh].kata[i], t: 0, kaget: i === 2 };
  }

  /* ---------- Alur ronde ---------- */

  const kalahKe = () => Supis.store.get('catur-raja:kalah', {}) || {};

  function siapkan(nomor, battle, duel) {
    nomorRonde++;
    otakMesin.lupakan();
    skin = skins.data('catur-raja');
    r = buatRonde(nomor, battle, duel);
    // Kalah berkali-kali di level yang sama: lawannya makin sering lengah. Tidak berlaku di battle.
    const kalah = battle || duel ? 0 : Math.min(4, kalahKe()[nomor] || 0);
    r.otak = duel ? OTAK_AI[duel.skill] : r.lv.otak && [r.lv.otak[0], Math.round(r.lv.otak[1] * (1 + kalah * 0.35) + kalah * 8)];
    balasan = null;
    gugur = []; serpih = []; teks = []; cincin = []; panah = null; seret = null; promosi = null; ucapan = null; perayaan = null; pengumuman = null;
    akhirLangkah = null; bilah = bilahTuju = 0; goyang = kilat = robohRaja = 0; skorTampil = 0; detikTerakhir = -1;
    kursor = balik() ? petakDari('e7') : petakDari('e2');
    tampilKursor = false;
    pasangTampil();
    tata();
    fase = 'diam';
    hud();
  }

  function pasangTampil() {
    const B = r.mesin.B;
    bidakTampil = [];
    tangkapanKita = [];
    tangkapanLawan = [];
    for (let sq = 0; sq < 120; sq++) if (!(sq & 0x88) && B[sq]) {
      const [x, y] = titik(sq);
      bidakTampil.push({ p: B[sq], sq, x, y, dari: [x, y], t: 1, lama: 0, angkat: 0 });
    }
    pilih = -1; sah = [];
  }

  function mulai(nomor, battle) {
    const duel = shell.duel && shell.duel.active && {
      teman: shell.net.active, hitam: shell.net.active && !shell.net.first,
      skill: shell.duel.skill, seed: shell.duel.seed,
    };
    siapkan(nomor, battle, duel);
    if (!HEMAT) for (const b of bidakTampil) { // bidak berjatuhan ke papan
      b.dari = [b.x, b.y - L.u * 2.4];
      b.t = -((b.sq & 7) * 0.025 + (b.sq >> 4) * 0.02);
      b.lama = 0.34;
      b.masuk = true;
    }
    if (duel) {
      if (r.kita) { fase = 'pikir'; tahap = 0; }
      else giliranKita();
      return;
    }
    umumkan(r.lv.jenis === 'teka' ? 'Mat dalam ' + r.sisa + ' langkah' : r.lv.bos ? 'BOS: ' + TOKOH[r.lv.tokoh].nama : TOKOH[r.lv.tokoh].nama, r.lv.jenis === 'teka' ? 'Kamu ' + (r.kita ? 'hitam' : 'putih') : r.kita ? 'Kamu hitam, lawan jalan dulu' : 'Kamu putih, silakan jalan');
    bicara(r.lv.tokoh, 0);
    if (r.mesin.giliran === r.kita) giliranKita();
    else { fase = 'pikir'; tahap = -0.7; balasan = null; mintaLawan(); }
  }

  const umumkan = (isi, bawah) => { pengumuman = { isi, bawah, t: 0 }; };

  function tanya(tugas, jawab) {
    const milik = nomorRonde;
    otakMesin.tanya(tugas, (hasil) => { if (milik === nomorRonde) jawab(hasil); });
  }

  function giliranKita() {
    fase = 'siap';
    tahap = 0;
    tinjauan = null;
    kunci = null;
    if (r.duel) return;
    const saat = r.riwayat.length, soal = r.soal;
    const masih = () => r.riwayat.length === saat && r.soal === soal;
    if (r.lv.jenis === 'teka') {
      tanya(r.tugas('kunci', { n: r.sisa }), (h) => { if (masih()) kunci = h.kunci; });
      return;
    }
    tanya(r.tugas('tinjau'), (h) => {
      tinjauan = Object.assign({ saat }, h);
      if (masih()) bilahTuju = keBilah(h.nilai);
    });
  }
  const keBilah = (n) => 2 / (1 + Math.exp(-n / 260)) - 1;

  function mintaLawan() {
    const saat = r.riwayat.length;
    const gaya = r.duel ? 'imbang' : TOKOH[r.lv.tokoh].gaya;
    tanya(r.tugas('pilih', { otak: r.otak, gaya, acak: (Math.random() * 4294967296) >>> 0 }), (h) => { if (r.riwayat.length === saat) balasan = h; });
  }

  // Setiap pemain harus menerima langkah sebelumnya sebelum bisa membalas. Satu langkah
  // bernomor di slot cukup, sekalipun pesan yang sama datang lewat server dan WebRTC.
  if (shell.net) shell.net.listen((data) => {
    if (!r || !r.duel || !r.duel.teman || fase !== 'pikir' || balasan || r.usai) return;
    if (!data || data.seed !== r.duel.seed || data.ply !== r.riwayat.length + 1 || r.mesin.giliran === r.kita) return;
    const langkah = r.mesin.baca(data.move); // cocokkan dengan semua langkah sah di posisi lokal
    if (langkah) balasan = { langkah };
  });

  /** Semua langkah sah dari satu petak. */
  function pilihPetak(sq) {
    pilih = sq;
    sah = sq < 0 ? [] : r.mesin.legal().filter((m) => asalDari(m) === sq);
    if (sq >= 0) sound.play('tap', 1.5);
  }

  function coba(dari, ke) {
    const cocok = r.mesin.legal().filter((m) => asalDari(m) === dari && tujuanDari(m) === ke);
    if (!cocok.length) return false;
    if (cocok.length > 1) {
      promosi = { pilihan: cocok, fokus: 0 };
      fase = 'promosi';
      return true;
    }
    langkahKita(cocok[0]);
    return true;
  }

  function langkahKita(m) {
    if (r.mesin.giliran !== r.kita || r.usai) return;
    promosi = null;
    panah = null;
    if (r.lv.jenis === 'teka') {
      fase = 'cek';
      menungguCek = m;
      pilih = -1; sah = [];
      if (kunci) periksaTeka();
      return;
    }
    const sebelum = tinjauan && tinjauan.saat === r.riwayat.length ? tinjauan : null;
    const saat = r.riwayat.length;
    const k = gerakkan(m);
    pilih = -1; sah = [];
    if (r.duel && r.duel.teman) shell.net.publish({ seed: r.duel.seed, ply: r.riwayat.length, move: tulis(m) });
    if (r.usai) { berakhir(); return; }
    fase = 'pikir';
    tahap = 0;
    balasan = null;
    if (r.duel) {
      if (!r.duel.teman) mintaLawan();
      return;
    }
    const [x, y] = titik(tujuanDari(m));
    tanya(r.tugas('balas', { otak: r.otak, gaya: TOKOH[r.lv.tokoh].gaya, acak: (Math.random() * 4294967296) >>> 0 }), (h) => {
      // Pekerjaan datang berurutan, jadi tinjauan posisi sebelumnya pasti sudah ada di sini.
      const awal = sebelum || (tinjauan && tinjauan.saat === saat ? tinjauan : null);
      balasan = h;
      balasan.awal = awal;
      balasan.m = m;
      balasan.x = x;
      balasan.y = y - L.u;
    });
    return k;
  }

  const LABEL = { brilian: ['Brilian!', '#5ff2ff'], tepat: ['Tepat', '#9dff8a'], bagus: ['Bagus', '#e6ff9c'], meleset: ['Meleset', '#ffb35c'], blunder: ['Aduh!', '#ff7a6b'] };

  function umumkanMutu(h) {
    if (!h.awal || h.dinilai) return;
    h.dinilai = true;
    const rugi = h.awal.langkah === h.m ? 0 : jepit(h.awal.nilai, -1200, 1200) - jepit(h.nilai, -1200, 1200);
    const hasil = r.nilaiMutu(rugi, h.korban);
    bilahTuju = keBilah(h.nilai);
    const label = LABEL[hasil.mutu];
    if (label) lompatTeks(label[0] + (hasil.bonus ? ' +' + hasil.bonus : ''), h.x, h.y, label[1], hasil.mutu === 'brilian' ? 22 : 16);
    if (hasil.mutu === 'brilian') {
      sound.play('sparkle');
      cincin.push({ x: h.x, y: h.y + L.u * 0.6, t: 0, c: '#5ff2ff', besar: 1.7 });
      percik(h.x, h.y + L.u * 0.5, 22, ['#5ff2ff', '#ffffff', '#ffe27a'], 150);
    } else if (hasil.mutu === 'tepat') sound.play('score', 0.8 + Math.min(8, r.rantai) * 0.07);
    else if (hasil.mutu === 'blunder') bicara(r.lv.tokoh, 1);
    if (hasil.dapatSaran) {
      sound.play('powerup');
      umumkan('Rantai ' + r.rantai + ' langkah tepat!', '+1 saran gratis');
    }
    hud();
  }

  /** Jalankan langkah di aturan dan di layar, dengan suara dan efeknya. */
  function gerakkan(m) {
    const k = r.jalankan(m);
    const a = asalDari(m), t = tujuanDari(m);
    akhirLangkah = [a, t];
    if (k.tangkap) {
      const petakKorban = k.ep ? t + (k.bidak & HITAM ? -16 : 16) : t;
      const i = bidakTampil.findIndex((b) => b.sq === petakKorban && b.p === k.tangkap);
      if (i >= 0) bidakTampil.splice(i, 1);
      const [x, y] = titik(petakKorban);
      k.pecah = { p: k.tangkap, x, y };
      (k.milikKita ? tangkapanKita : tangkapanLawan).push(k.tangkap);
    }
    const geser = (dari, ke, lama, isi) => {
      const b = bidakTampil.find((x) => x.sq === dari);
      if (!b) return null;
      b.dari = [b.x, b.y];
      b.sq = ke;
      b.t = 0;
      b.lama = HEMAT ? 0.08 : lama;
      b.masuk = false;
      return Object.assign(b, isi);
    };
    const jarak = Math.max(Math.abs((a & 7) - (t & 7)), Math.abs((a >> 4) - (t >> 4)));
    const diseret = seret && seret.sq === a;
    geser(a, t, diseret ? 0.07 : 0.2 + jarak * 0.025, { kejadian: k, loncat: (k.bidak & 7) === KUDA && !diseret });
    if (k.rokade) geser(t > a ? t + 1 : t - 2, t > a ? t - 1 : t + 1, 0.34, { loncat: true });
    hud();
    return k;
  }

  /** Bidak mendarat: saatnya bunyi, pecahan, dan skak. */
  function mendarat(b) {
    const k = b.kejadian;
    if (b.masuk) { b.masuk = false; if (b.sq % 5 === 0) sound.play('tap', 0.7 + (b.sq & 7) * 0.05); return; }
    if (!k) return;
    b.kejadian = null;
    if (k.promosi) {
      b.p = r.mesin.B[b.sq] || b.p;
      cincin.push({ x: b.x, y: b.y - L.u * 0.4, t: 0, c: '#ffe27a', besar: 2.4 });
      percik(b.x, b.y - L.u * 0.4, 30, ['#ffe27a', '#ffffff', '#ffb52e'], 170);
      sound.play('levelup');
      if (k.milikKita) lompatTeks(r.duel ? 'Promosi!' : 'Promosi! +250', b.x, b.y - L.u, '#ffe27a', 19);
    }
    if (k.pecah) {
      pecahkan(k.pecah.p, k.pecah.x, k.pecah.y);
      const berat = NILAI[k.pecah.p & 7];
      sound.play(berat >= 5 ? 'explode' : 'hit', berat >= 5 ? 1.15 : 1.3);
      if (!HEMAT) goyang = Math.min(9, 2 + berat);
      if (k.milikKita && !r.duel) lompatTeks('+' + berat * 55, k.pecah.x, k.pecah.y - L.u * 1.1, '#ffe9a8', 15);
      else if (berat >= 5) bicara(r.lv.tokoh, 1);
      if (k.milikKita && berat >= 5) bicara(r.lv.tokoh, 2);
    } else if (!k.promosi) sound.play('place', k.milikKita ? 1 : 0.8);
    if (k.skak && k.akhir !== 'mat') {
      const [x, y] = titik(r.mesin.raja(k.milikKita ? r.kita ^ 1 : r.kita));
      cincin.push({ x, y: y - L.u * 0.4, t: 0, c: '#ff4a3d', besar: 1.8 });
      lompatTeks('Skak!', x, y - L.u * 1.05, '#ff8d7f', 18);
      sound.play('line', k.milikKita ? 1.1 : 0.75);
    }
  }

  function berakhir() {
    fase = 'usai';
    tahap = 0;
    const { hasil, alasan } = r.usai;
    if (alasan === 'mat') {
      robohRaja = 0.001;
      if (hasil === 'win') bicara(r.lv.tokoh, 2);
    }
    if (hasil === 'win') perayaan = { t: 0 };
    hud();
  }

  const REMIS = { pat: 'Pat: tidak ada langkah sah.', ulang: 'Posisi yang sama terjadi tiga kali.', limapuluh: 'Lima puluh langkah tanpa pion atau tangkapan.', kurang: 'Bidak tersisa tidak cukup untuk mat.' };

  function tutupRonde() {
    const { hasil, alasan, bintang } = r.usai;
    if (r.duel) {
      const judul = hasil === 'draw' ? 'Remis' : hasil === 'win' ? 'Skakmat!' : 'Rajamu skakmat';
      const pesan = REMIS[alasan] || (r.mesin.giliran ? 'Putih' : 'Hitam') + ' menang dengan skakmat.';
      shell.finish({ result: hasil, title: judul, message: pesan });
      return;
    }
    const n = r.selisih();
    const unggul = (n > 0 ? '+' : '') + n;
    const nomor = r.lv.level;
    if (!r.battle && !Supis.bot) {
      const kalah = kalahKe();
      if (hasil === 'win') delete kalah[nomor];
      else kalah[nomor] = (kalah[nomor] || 0) + 1;
      Supis.store.set('catur-raja:kalah', kalah);
    }
    const judul = hasil === 'win'
      ? alasan === 'mat' ? 'Skakmat!' : alasan === 'juri' ? 'Menang angka!' : alasan === 'teka' ? 'Terpecahkan!' : 'Target tercapai!'
      : hasil === 'draw' ? 'Remis'
        : { mat: 'Rajamu tumbang', juri: 'Belum unggul', waktu: 'Waktu habis', batas: 'Langkah habis', nyawa: 'Kesempatan habis' }[alasan];
    const pesan = hasil === 'win'
      ? alasan === 'teka' ? r.lv.soal.length + ' soal, ' + r.salah + ' salah langkah.' : alasan === 'juri' ? 'Kamu unggul ' + unggul + ' poin bidak. Buat mat untuk bintang lebih.' : r.langkah + ' langkah. Rantai tepat terpanjang ' + r.rantaiTerbaik + (r.brilian ? ', ' + r.brilian + ' brilian' : '') + '.'
      : hasil === 'draw' ? REMIS[alasan]
        : { mat: 'Lihat petak rajamu sebelum menyerang.', juri: 'Selisih bidak ' + unggul + '. Butuh +' + (r.battle ? 2 : 3) + ' saat waktu habis.', waktu: 'Pikirkan lebih cepat, atau pakai saran.', batas: 'Targetnya belum tercapai.', nyawa: 'Coba skak dan pengorbanan dulu.' }[alasan];
    shell.finish({ result: hasil, title: judul, message: pesan, score: Math.round(r.skor), stars: bintang });
  }

  /* ---------- Teka-teki ---------- */

  function periksaTeka() {
    const m = menungguCek;
    menungguCek = null;
    if (kunci.includes(m)) {
      const k = gerakkan(m);
      r.sisa--;
      const [x, y] = titik(tujuanDari(m));
      if (k.akhir === 'mat') {
        const lanjut = r.soalBeres();
        lompatTeks('Mat! +' + r.poinSoal, x, y - L.u, '#9dff8a', 21);
        if (!lanjut) { berakhir(); robohRaja = 0.001; return; }
        robohRaja = 0.001;
        fase = 'jeda';
        tahap = 0;
        sound.play('levelup');
        hud();
        return;
      }
      lompatTeks('Betul!', x, y - L.u, '#9dff8a', 19);
      sound.play('score');
      fase = 'pikir';
      tahap = 0;
      balasan = null;
      const saat = r.riwayat.length;
      tanya(r.tugas('tahan', { n: r.sisa }), (h) => { if (r.riwayat.length === saat) balasan = h; });
      return;
    }
    // Salah: bidak maju sebentar, bergetar, lalu kembali.
    const b = bidakTampil.find((q) => q.sq === asalDari(m));
    if (b) { [b.x, b.y] = titik(tujuanDari(m)); b.dari = [b.x, b.y]; b.t = -0.22; b.lama = 0.3; b.salah = true; }
    r.salahLangkah();
    sound.play('error');
    const [x, y] = titik(tujuanDari(m));
    lompatTeks('Bukan itu', x, y - L.u, '#ff9a8a', 18);
    if (!HEMAT) goyang = 6;
    if (r.usai) {
      panah = { m: kunci[0], t: 0 };
      berakhir();
    } else fase = 'siap';
    hud();
  }

  function soalBaru() {
    r.soal++;
    r.pasangPapan();
    robohRaja = 0;
    akhirLangkah = null;
    panah = null;
    pasangTampil();
    latarKunci = '';
    if (!HEMAT) for (const b of bidakTampil) { b.dari = [b.x, b.y - L.u * 1.4]; b.t = -hias() * 0.14; b.lama = 0.26; b.masuk = true; }
    umumkan('Mat dalam ' + r.sisa + ' langkah', 'Kamu ' + (r.kita ? 'hitam' : 'putih') + '. Soal ' + (r.soal + 1) + ' dari ' + r.lv.soal.length);
    kursor = balik() ? petakDari('e7') : petakDari('e2');
    giliranKita();
  }

  /* ---------- Tombol ---------- */

  function saran() {
    if (fase !== 'siap' || r.saran < 1) { sound.play('error'); return; }
    const m = r.lv.jenis === 'teka' ? kunci && kunci[0] : tinjauan && tinjauan.langkah;
    if (!m) return;
    r.saran--;
    r.bantuan++;
    panah = { m, t: 0, asalSaja: r.lv.jenis === 'teka' };
    sound.play('pencil');
    pilihPetak(asalDari(m));
  }

  function urung() {
    if (fase !== 'siap' || !r.bisaUrung()) { sound.play('error'); return; }
    const batal = r.urungkan();
    pasangTampil();
    for (const m of batal) {
      const b = bidakTampil.find((x) => x.sq === asalDari(m));
      if (!b) continue;
      b.dari = titik(tujuanDari(m));
      [b.x, b.y] = b.dari;
      b.t = 0;
      b.lama = HEMAT ? 0.05 : 0.26;
    }
    hitungTangkapan();
    const akhir = r.riwayat[r.riwayat.length - 1];
    akhirLangkah = akhir ? [asalDari(akhir), tujuanDari(akhir)] : null;
    panah = null;
    sound.play('undo');
    giliranKita();
    hud();
  }

  function hitungTangkapan() {
    tangkapanKita = [];
    tangkapanLawan = [];
    for (let i = 0; i < r.mesin.ply; i++) {
      const p = r.mesin.tangkapanKe(i);
      if (p) ((p >> 3) === r.kita ? tangkapanLawan : tangkapanKita).push(p);
    }
  }

  /* ---------- Masukan ---------- */

  function tekan(sq) {
    if (sq < 0) { pilihPetak(-1); return; }
    const p = r.mesin.B[sq];
    if (p && (p >> 3) === r.kita) { pilihPetak(pilih === sq ? -1 : sq); return; }
    if (pilih >= 0 && !coba(pilih, sq)) {
      sound.play('error', 1.3);
      pilihPetak(-1);
    }
  }

  function kotakPromosi() {
    const s = Math.min(92, L.u * 1.55), w = s * 4 + 24;
    const x = jepit(L.bx + L.u * 4 - w / 2, 4, L.W - w - 4), y = L.by + L.u * 4 - s / 2;
    return { s, x, y, w };
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (shell.state !== 'playing' || Supis.bot) return;
    event.preventDefault();
    const { x, y } = view.toLogical(event);
    tampilKursor = false;
    if (promosi) {
      const k = kotakPromosi();
      const i = Math.floor((x - k.x - 12) / k.s);
      if (y > k.y - 6 && y < k.y + k.s + 6 && i >= 0 && i < 4) langkahKita(promosi.pilihan[i]);
      else { promosi = null; fase = 'siap'; pilihPetak(-1); }
      return;
    }
    const t = L.tombol.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y - 4 && y <= q.y + q.h + 4);
    if (t) { t.tekan = 0.15; (t.id === 'saran' ? saran : urung)(); return; }
    if (fase !== 'siap') return;
    const sq = petakDi(x, y);
    const p = sq >= 0 ? r.mesin.B[sq] : 0;
    if (p && (p >> 3) === r.kita) {
      const lagi = pilih === sq;
      if (!lagi) pilihPetak(sq);
      seret = { sq, x, y, mx: x, my: y, id: event.pointerId, lagi, jauh: false };
      try { canvas.setPointerCapture(event.pointerId); } catch (err) { /* penunjuk sudah lepas */ }
    } else tekan(sq);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!r) return;
    const { x, y } = view.toLogical(event);
    sorot = event.pointerType === 'mouse' ? petakDi(x, y) : -1;
    canvas.style.cursor = shell.state === 'playing' && fase === 'siap' && ((sorot >= 0 && r.mesin.B[sorot] && (r.mesin.B[sorot] >> 3) === r.kita) || L.tombol.some((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h)) ? 'pointer' : '';
    if (!seret || event.pointerId !== seret.id) return;
    seret.mx = x; seret.my = y;
    if (Math.hypot(x - seret.x, y - seret.y) > 7) seret.jauh = true;
  });
  const lepas = (event) => {
    if (!seret || event.pointerId !== seret.id) return;
    const s = seret;
    if (event.type === 'pointerup' && fase === 'siap' && shell.state === 'playing') {
      const sq = petakDi(s.mx, s.my);
      if (s.jauh && sq !== s.sq) {
        const b = bidakTampil.find((q) => q.sq === s.sq);
        if (b) { b.x = s.mx; b.y = s.my + L.u * 0.5; b.dari = [b.x, b.y]; }
        if (sq < 0 || !coba(s.sq, sq)) {
          if (b) { b.t = 0; b.lama = 0.18; }
          if (sq >= 0) sound.play('error', 1.3);
        }
      } else if (s.lagi && !s.jauh) pilihPetak(-1);
    }
    seret = null;
  };
  canvas.addEventListener('pointerup', lepas);
  canvas.addEventListener('pointercancel', lepas);
  canvas.addEventListener('pointerleave', () => { sorot = -1; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  shell.onKey((code) => {
    if (promosi) {
      if (code === 'ArrowLeft' || code === 'ArrowRight') promosi.fokus = (promosi.fokus + (code === 'ArrowLeft' ? 3 : 1)) % 4;
      else if (code === 'Enter' || code === 'Space') langkahKita(promosi.pilihan[promosi.fokus]);
      else if (/^Digit[1-4]$/.test(code)) langkahKita(promosi.pilihan[Number(code[5]) - 1]);
      else return false;
      return true;
    }
    const arah = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[code];
    if (arah) {
      const s = balik() ? -1 : 1;
      const c = jepit((kursor & 7) + arah[0] * s, 0, 7), b = jepit((kursor >> 4) + arah[1] * s, 0, 7);
      kursor = b * 16 + c;
      tampilKursor = true;
      return true;
    }
    if (code === 'Enter' || code === 'Space') {
      tampilKursor = true;
      if (fase === 'siap') tekan(kursor);
      return true;
    }
    if (!r.duel && code === 'KeyH') { saran(); return true; }
    if (!(r.duel && r.duel.teman) && (code === 'KeyU' || code === 'Backspace')) { urung(); return true; }
    return false;
  });

  document.addEventListener('supis:skin', () => { skin = skins.data('catur-raja'); latarKunci = ''; cap.clear(); });
  new ResizeObserver(() => { if (r) tata(); }).observe(shell.stage.parentElement);
  new ResizeObserver(() => { if (r) tata(); }).observe(penggaris);

  /* ---------- Langkah waktu ---------- */

  function hud() {
    if (r.duel) {
      const warna = r.kita ? 'hitam' : 'putih';
      const terakhir = r.riwayat.length ? ' Langkah terakhir ' + tulis(r.riwayat.at(-1)) + '.' : '';
      const sisa = r.duel.teman ? '' : ' Urungkan tersisa ' + r.urung + '.';
      canvas.setAttribute('aria-label', 'Papan catur. Kamu ' + warna + '. ' + statusDuel() + '.' + terakhir + sisa);
      return;
    }
    if (canvas.setAttribute) canvas.setAttribute('aria-label', 'Papan catur');
    shell.setHud('score', Math.round(r.skor));
    shell.setHud('time', Supis.formatTime(Math.ceil(r.jam)));
    shell.setHud('steps', r.lv.jenis === 'teka' ? r.soal + 1 + '/' + r.lv.soal.length : r.batas ? r.langkah + '/' + r.batas : String(r.langkah));
  }

  function update(dt) {
    for (const b of bidakTampil) {
      if (b.t >= b.lama) continue;
      b.t += dt;
      const [x, y] = titik(b.sq);
      const f = jepit(b.t / b.lama, 0, 1), e = b.masuk ? f * f : halus(f);
      b.x = campur(b.dari[0], x, e);
      b.y = campur(b.dari[1], y, e);
      b.angkat = Math.sin(f * Math.PI) * L.u * (b.loncat ? 0.55 : 0.12);
      if (b.salah && b.t < 0) b.x += Math.sin(b.t * 70) * 4;
      if (b.t >= b.lama) { b.x = x; b.y = y; b.angkat = 0; b.salah = b.loncat = false; mendarat(b); }
    }
    for (const g of gugur) g.t += dt;
    gugur = gugur.filter((g) => g.t < 0.7);
    for (const s of serpih) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += s.berat * dt; }
    serpih = serpih.filter((s) => s.t < s.lama);
    for (const t of teks) { t.t += dt; t.y -= 26 * dt; }
    teks = teks.filter((t) => t.t < 1.3);
    for (const c of cincin) c.t += dt;
    cincin = cincin.filter((c) => c.t < 0.7);
    for (const t of L.tombol) if (t.tekan) t.tekan = Math.max(0, t.tekan - dt);
    if (goyang) goyang = Math.max(0, goyang - 26 * dt);
    if (panah) panah.t += dt;
    if (ucapan && (ucapan.t += dt) > 3.4) ucapan = null;
    if (pengumuman && (pengumuman.t += dt) > 1.9) pengumuman = null;
    if (perayaan) perayaan.t += dt;
    if (robohRaja) robohRaja = Math.min(1, robohRaja + dt * 1.6);
    bilah = campur(bilah, bilahTuju, 1 - 0.04 ** dt);
    tahap += dt;

    if (fase === 'siap' || fase === 'promosi') {
      if (r.duel) return;
      r.jam -= dt;
      const detik = Math.ceil(r.jam);
      if (detik !== detikTerakhir) {
        detikTerakhir = detik;
        shell.setHud('time', Supis.formatTime(Math.max(0, detik)));
        if (detik <= 10 && detik > 0) sound.play('tap', 1.2);
      }
      if (r.jam <= 0) {
        promosi = null;
        r.habisWaktu();
        berakhir();
      }
      return;
    }
    if (fase === 'cek') {
      if (kunci && menungguCek) periksaTeka();
      return;
    }
    if (fase === 'pikir') {
      if (!balasan) return;
      if (balasan.awal && tahap > 0.3) umumkanMutu(balasan);
      if (tahap < (r.duel && r.duel.teman ? 0.25 : r.battle ? 0.5 : 0.75)) return;
      gerakkan(balasan.langkah);
      balasan = null;
      if (r.usai) berakhir();
      else giliranKita();
      return;
    }
    if (fase === 'jeda' && tahap > 1.25) { soalBaru(); return; }
    if (fase === 'usai' && tahap > (r.usai.alasan === 'nyawa' ? 2.2 : 1.7)) {
      fase = 'diam';
      tutupRonde();
    }
  }

  /* ---------- Gambar ---------- */

  function kotak(x, y, w, h, rad) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, rad);
    else ctx.rect(x, y, w, h);
  }
  function tulisan(isi, x, y, ukuran, warna, rata, tebal, batas) {
    ctx.font = (tebal || 600) + ' ' + ukuran + 'px Lexend, sans-serif';
    ctx.textAlign = rata || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = warna;
    ctx.fillText(isi, x, y, batas);
  }
  function bungkus(isi, lebar, ukuran, tebal) {
    ctx.font = (tebal || 600) + ' ' + ukuran + 'px Lexend, sans-serif';
    const baris = [];
    let kini = '';
    for (const kata of isi.split(' ')) {
      if (kini && ctx.measureText(kini + ' ' + kata).width > lebar) { baris.push(kini); kini = kata; } else kini = kini ? kini + ' ' + kata : kata;
    }
    baris.push(kini);
    return baris;
  }

  function misiTeks() {
    const { lv } = r;
    const sisa = r.batas - r.langkah;
    if (lv.jenis === 'teka') return ['Mat dalam ' + Math.max(1, r.sisa), 'Soal ' + (r.soal + 1) + ' dari ' + lv.soal.length];
    if (lv.jenis === 'mat') {
      const n = r.selisih();
      return ['Buat skakmat', (n > 0 ? 'Unggul +' + n : n < 0 ? 'Tertinggal ' + n : 'Bidak imbang') + (r.batas ? ', juri ' + sisa + ' lagi' : '')];
    }
    if (lv.jenis === 'promosi') return ['Promosikan 1 pion', 'Sisa ' + sisa + ' langkah'];
    if (lv.jenis === 'rebut') return ['Rebut ' + Math.min(r.rebut, lv.target) + '/' + lv.target + ' poin', 'Sisa ' + sisa + ' langkah'];
    if (lv.jenis === 'skak') return ['Skak ' + r.skak + '/' + lv.target + ' kali', 'Sisa ' + sisa + ' langkah'];
    return ['Bertahan hidup', 'Sisa ' + sisa + ' langkah'];
  }

  function gambarBaki(daftar, x, y, w, ukuran) {
    const urutan = daftar.slice().sort((a, b) => (b & 7) - (a & 7));
    if (!urutan.length) return;
    const langkah = Math.min(ukuran * 0.62, (w - ukuran) / Math.max(1, urutan.length - 1));
    urutan.forEach((p, i) => ctx.drawImage(gambarBidak(p), x + i * langkah, y, ukuran, ukuran));
  }

  function gambarNyawa(x, y, s) {
    for (let i = 0; i < NYAWA; i++) {
      const hidup = i < NYAWA - r.salah, px = x + i * s * 1.25;
      ctx.beginPath();
      ctx.moveTo(px, y + s * 0.32);
      ctx.bezierCurveTo(px - s * 0.75, y - s * 0.2, px - s * 0.3, y - s * 0.62, px, y - s * 0.24);
      ctx.bezierCurveTo(px + s * 0.3, y - s * 0.62, px + s * 0.75, y - s * 0.2, px, y + s * 0.32);
      ctx.fillStyle = hidup ? '#ff5d6c' : 'rgba(255,255,255,0.2)';
      ctx.fill();
      if (hidup) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(px - s * 0.2, y - s * 0.16, s * 0.09, 0, TAU); ctx.fill(); }
    }
  }

  /** Lima permata rantai: penuh berarti dapat satu saran. */
  function gambarRantai(x, y, w, time) {
    const isi = r.rantai % RANTAI_SARAN, s = Math.min(w / 5.6, 20);
    for (let i = 0; i < RANTAI_SARAN; i++) {
      const px = x + s * 0.55 + i * ((w - s * 1.1) / 4), nyala = i < isi || (r.rantai && !isi);
      const d = s * (nyala ? 0.5 + (HEMAT ? 0 : Math.sin(time * 5 + i) * 0.05) : 0.4);
      ctx.beginPath();
      ctx.moveTo(px, y - d); ctx.lineTo(px + d * 0.8, y - d * 0.25); ctx.lineTo(px, y + d); ctx.lineTo(px - d * 0.8, y - d * 0.25);
      ctx.closePath();
      ctx.fillStyle = nyala ? '#ffd24a' : 'rgba(255,255,255,0.14)';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = nyala ? '#fff6cf' : 'rgba(255,255,255,0.35)';
      ctx.stroke();
      if (nyala) { ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.moveTo(px, y - d); ctx.lineTo(px, y - d * 0.25); ctx.lineTo(px - d * 0.8, y - d * 0.25); ctx.fill(); }
    }
  }

  function gambarTombol(t) {
    const warna = PEMANDANGAN[r.lv.babak];
    const nilaiTombol = t.id === 'saran' ? r.saran : r.urung;
    const aktif = fase === 'siap' && (t.id === 'saran' ? r.saran > 0 : r.bisaUrung());
    const turun = t.tekan ? 2 : 0;
    ctx.globalAlpha = aktif ? 1 : 0.55;
    kotak(t.x, t.y + 3, t.w, t.h, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
    kotak(t.x, t.y + turun, t.w, t.h, 12);
    const g = ctx.createLinearGradient(0, t.y, 0, t.y + t.h);
    if (t.id === 'saran') { g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#e5a02c'); } else { g.addColorStop(0, '#fbf3e2'); g.addColorStop(1, '#cdb68f'); }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = aktif ? '#fffbe8' : warna.tepi;
    ctx.stroke();
    const cy = t.y + t.h / 2 + turun, ix = t.x + 19;
    ctx.strokeStyle = ctx.fillStyle = '#3a1f06';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (t.id === 'saran') { // bohlam
      ctx.arc(ix, cy - 3, 6.4, 0.75 * Math.PI, 0.25 * Math.PI);
      ctx.moveTo(ix - 3.4, cy + 5); ctx.lineTo(ix + 3.4, cy + 5);
      ctx.moveTo(ix - 2.4, cy + 9); ctx.lineTo(ix + 2.4, cy + 9);
      ctx.stroke();
    } else {
      ctx.arc(ix, cy, 6.6, -0.9 * Math.PI, 0.6 * Math.PI);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ix - 11, cy - 1); ctx.lineTo(ix - 2.5, cy - 2.5); ctx.lineTo(ix - 8, cy - 9); ctx.fill();
    }
    ctx.lineCap = 'butt';
    const sempit = t.w < 104;
    tulisan(t.id === 'saran' ? 'Saran' : sempit ? 'Batal' : 'Urungkan', t.x + (sempit ? 31 : 33), cy + 0.5, t.w < 118 ? 13 : 14, '#3a1f06', 'left', 700, t.w - (sempit ? 57 : 60));
    ctx.beginPath(); ctx.arc(t.x + t.w - 14, cy, 10, 0, TAU);
    ctx.fillStyle = '#3a1f06'; ctx.fill();
    tulisan(String(nilaiTombol), t.x + t.w - 14, cy + 0.5, 12.5, '#ffe9b0', 'center', 700);
    ctx.globalAlpha = 1;
  }

  function gambarUcapan(x, y, w, arah, minTinggi) {
    if (!ucapan) return;
    const a = Math.min(1, ucapan.t * 6, (3.4 - ucapan.t) * 4);
    const baris = bungkus(ucapan.isi, w - 20, 13);
    const h = Math.max(minTinggi || 0, baris.length * 16 + 12), atas = y + (h - (baris.length - 1) * 16) / 2;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = '#fffaf0';
    kotak(x, y, w, h, 10);
    ctx.fill();
    ctx.beginPath();
    if (arah === 'atas') { ctx.moveTo(x + 24, y + 1); ctx.lineTo(x + 32, y - 9); ctx.lineTo(x + 42, y + 1); } else { ctx.moveTo(x + 1, y + h / 2 - 7); ctx.lineTo(x - 9, y + h / 2); ctx.lineTo(x + 1, y + h / 2 + 7); }
    ctx.fill();
    baris.forEach((t, i) => tulisan(t, x + 10, atas + i * 16, 13, '#2a1a0c', 'left', 600));
    ctx.globalAlpha = 1;
    return h;
  }

  function gambarBilah(x, y, w, h, tegak) {
    kotak(x, y, w, h, Math.min(w, h) / 2);
    ctx.fillStyle = 'rgba(20,14,10,0.85)';
    ctx.fill();
    ctx.save();
    ctx.clip();
    const f = (bilah + 1) / 2;
    const g = tegak ? ctx.createLinearGradient(0, y, 0, y + h) : ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#fff6d8');
    g.addColorStop(1, '#f1c65a');
    ctx.fillStyle = g;
    if (tegak) ctx.fillRect(x, y + h * (1 - f), w, h * f);
    else ctx.fillRect(x, y, w * f, h);
    ctx.fillStyle = 'rgba(255,90,70,0.9)';
    if (tegak) ctx.fillRect(x, y + h / 2 - 1, w, 2);
    else ctx.fillRect(x + w / 2 - 1, y, 2, h);
    ctx.restore();
  }

  function statusDuel() {
    if (r.usai) return r.usai.hasil === 'draw' ? 'Remis' : 'Skakmat';
    const kita = r.mesin.giliran === r.kita;
    const status = kita ? 'Giliranmu' : r.duel.teman ? 'Giliran lawan' : 'AI berpikir';
    return r.mesin.skak() ? 'Skak! ' + status : status;
  }

  // Panel duel menampilkan warna dan tangkapan masing-masing, serta urutan langkah.
  function panelDuel() {
    const s = PEMANDANGAN[r.lv.babak];
    const x = L.lebar ? L.px : 2, w = L.lebar ? L.panel : L.W - 4;
    const { h, bawah: yBawah } = ruangDuel();
    const tombol = L.tombol[0]; // urungkan, hanya saat lawan AI
    const riwayat = r.riwayat;
    const terakhir = riwayat.length ? tulis(riwayat[riwayat.length - 1]) : 'Putih mulai';
    const warna = r.mesin.skak() ? '#ff9289' : '#ffde85';
    for (const kita of [false, true]) {
      const hitam = kita ? r.kita : !r.kita;
      const aktif = !r.usai && Boolean(hitam) === Boolean(r.mesin.giliran);
      const y = kita ? yBawah : 2, tinggi = kita ? L.H - yBawah - 2 : h;
      const nama = kita ? 'Kamu' : r.duel.teman ? 'Lawan' : 'AI';
      const info = nama + ' · ' + (hitam ? 'Hitam' : 'Putih');
      const baki = kita ? tangkapanKita : tangkapanLawan;
      kotak(x, y, w, tinggi, 10);
      ctx.fillStyle = s.panel;
      ctx.fill();
      ctx.strokeStyle = aktif ? '#ffe180' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = aktif ? 2.5 : 1;
      ctx.stroke();
      if (L.lebar) {
        const u = Math.min(50, tinggi * 0.42);
        ctx.drawImage(gambarBidak(RAJA | (hitam ? HITAM : 0)), x + (w - u) / 2, y + 3, u, u);
        tulisan(info, x + w / 2, y + u + 13, 16, '#fff3d4', 'center', 700, w - 14);
        gambarBaki(baki, x + 8, y + u + 24, w - 16, Math.min(32, tinggi - u - 25));
      } else {
        const u = Math.min(50, tinggi - 6);
        ctx.drawImage(gambarBidak(RAJA | (hitam ? HITAM : 0)), x + 4, y + (tinggi - u) / 2, u, u);
        const lebar = w * 0.55 - u - 12, tengah = y + tinggi / 2;
        tulisan(info, x + u + 8, tengah - (baki.length ? 10 : 0), 15, '#fff3d4', 'left', 700, lebar);
        gambarBaki(baki, x + u + 8, tengah - 2, lebar, Math.min(26, tinggi / 2));
        if (!tombol) tulisan(kita ? terakhir : statusDuel(), x + w - 10, tengah, 16, kita ? s.tepi : warna, 'right', 700, w * 0.42);
        else if (!kita) { // kanan panel kita dipakai tombol, jadi langkah terakhir ditulis di bawah status
          tulisan(statusDuel(), x + w - 10, tengah - 10, 16, warna, 'right', 700, w * 0.42);
          tulisan(terakhir, x + w - 10, tengah + 11, 14, s.tepi, 'right', 600, w * 0.42);
        }
      }
    }
    if (!L.lebar) return;
    const y = h + 10, tinggi = (tombol ? tombol.y : yBawah) - y - 8;
    kotak(x, y, w, tinggi, 10);
    ctx.fillStyle = s.panel;
    ctx.fill();
    tulisan(statusDuel(), x + w / 2, y + 22, 17, warna, 'center', 700, w - 12);
    const akhir = Math.ceil(riwayat.length / 2);
    const awal = Math.max(0, akhir - Math.floor((tinggi - 46) / 24));
    if (!akhir) tulisan(terakhir, x + w / 2, y + 53, 14, s.tepi, 'center', 600, w - 12);
    for (let i = awal; i < akhir; i++) {
      const baris = y + 53 + (i - awal) * 24, putih = riwayat[i * 2], hitam = riwayat[i * 2 + 1];
      tulisan((i + 1) + '.', x + w * 0.19, baris, 12, s.tepi, 'right', 500, w * 0.16);
      tulisan(tulis(putih), x + w * 0.4, baris, 14, '#fff3d4', 'center', 600, w * 0.33);
      if (hitam) tulisan(tulis(hitam), x + w * 0.8, baris, 14, '#fff3d4', 'center', 600, w * 0.33);
    }
  }

  function panelLebar(time) {
    const { lv } = r;
    const s = PEMANDANGAN[lv.babak];
    const x = L.px, w = L.panel, teka = lv.jenis === 'teka';
    const atasTombol = Math.min(...L.tombol.map((t) => t.y)) - 10;
    kotak(x, 4, w, atasTombol - 4, 14);
    ctx.fillStyle = s.panel;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = s.tepi;
    ctx.stroke();
    if (!teka) gambarBilah(L.H + 2, 8, 9, L.H - 16, true);
    const luas = w >= 190, pendek = L.H < 430;
    const rad = pendek ? 22 : luas ? 34 : 30;
    let y = 12 + rad + (lv.bos ? 10 : 0);
    if (teka) {
      cetakMahkota(x + (luas ? 14 + rad : w / 2), y, rad, time);
      if (luas) { tulisan('Teka-teki', x + 26 + rad * 2, y - 9, 16, '#fff3d4', 'left', 700); tulisan(BABAK[lv.babak], x + 26 + rad * 2, y + 12, 13, s.tepi, 'left', 600, w - rad * 2 - 34); y += rad + 14; } else { y += rad + 14; tulisan('Teka-teki', x + w / 2, y, 14, '#fff3d4', 'center', 700); y += 18; }
    } else {
      const tokoh = TOKOH[lv.tokoh];
      avatar(lv.tokoh, x + (luas ? 14 + rad : w / 2), y, rad, time, ucapan && ucapan.kaget);
      if (luas) {
        bungkus(tokoh.nama, w - rad * 2 - 34, 16, 700).forEach((t, i, a) => tulisan(t, x + 26 + rad * 2, y - (a.length - 1) * 9 - 6 + i * 18, 16, '#fff3d4', 'left', 700));
        tulisan(fase === 'pikir' ? 'Berpikir' + '.'.repeat(1 + (Math.floor(time * 3) % 3)) : BABAK[lv.babak], x + 26 + rad * 2, y + 22, 13, s.tepi, 'left', 600, w - rad * 2 - 34);
        y += rad + 14;
      } else {
        y += rad + 13;
        bungkus(tokoh.nama, w - 10, 13, 700).forEach((t) => { tulisan(t, x + w / 2, y, 13, '#fff3d4', 'center', 700); y += 15; });
        if (!pendek) { tulisan(fase === 'pikir' ? 'Berpikir' + '.'.repeat(1 + (Math.floor(time * 3) % 3)) : BABAK[lv.babak], x + w / 2, y + 1, 12, s.tepi, 'center', 600, w - 8); y += 14; }
      }
    }
    const yUcapan = y + 6;
    // Misi, dari bawah panel ke atas
    const [a, b] = misiTeks();
    let by = atasTombol - 12;
    tulisan('Rantai tepat', x + 12, by - 24, 12, 'rgba(255,255,255,0.8)', 'left', 600);
    gambarRantai(x + 8, by - 5, w - 16, time);
    by -= 44;
    if (teka) { gambarNyawa(x + 22, by - 8, 20); by -= 34; }
    const baris = bungkus(a, w - 24, luas ? 17 : 14, 700);
    tulisan(b, x + 12, by - 4, luas ? 13 : 12, s.tepi, 'left', 600, w - 20);
    by -= 22;
    baris.reverse().forEach((t) => { tulisan(t, x + 12, by, luas ? 17 : 14, '#ffffff', 'left', 700); by -= 19; });
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + 12, by, w - 24, 1.5);
    if (!teka && by - yUcapan > 62) {
      const uk = jepit((by - yUcapan) / 4, 24, 34);
      gambarBaki(tangkapanKita, x + 8, by - uk - 6, w - 16, uk);
      if (by - yUcapan > 130) gambarBaki(tangkapanLawan, x + 8, by - uk * 2 - 12, w - 16, uk);
    }
    if (!teka) gambarUcapan(x + 8, yUcapan + 4, w - 16, 'atas');
  }

  function cetakMahkota(x, y, rad, time) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 1.25);
    g.addColorStop(0, 'rgba(255,226,130,0.95)');
    g.addColorStop(1, 'rgba(255,190,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, rad * 1.25, 0, TAU); ctx.fill();
    const s = rad * 2.1, naik = HEMAT ? 0 : Math.sin(time * 2) * 2;
    ctx.drawImage(gambarBidak(RAJA | (r.kita ? 0 : HITAM)), x - s / 2, y - s * 0.54 + naik, s, s);
  }

  function panelTegak(time) {
    const { lv } = r;
    const s = PEMANDANGAN[lv.babak], teka = lv.jenis === 'teka';
    const h = L.atas - 4;
    kotak(2, 1, L.W - 4, h, 11);
    ctx.fillStyle = s.panel;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = s.tepi;
    ctx.stroke();
    const rad = Math.min(34, h / 2 - 3), cy = 1 + h / 2 + (lv.bos && h > 50 ? 5 : 0);
    const besar = h > 58;
    if (teka) cetakMahkota(8 + rad, cy, rad, time);
    else avatar(lv.tokoh, 9 + rad, cy, lv.bos ? rad * 0.86 : rad, time, ucapan && ucapan.kaget);
    const x = 20 + rad * 2, uk = besar ? 26 : 22;
    tulisan(teka ? 'Teka-teki' : TOKOH[lv.tokoh].nama, x, besar ? cy - 13 : cy - (tangkapanLawan.length ? 8 : 0), 14, '#fff3d4', 'left', 700, L.W * 0.42);
    if (besar) tulisan(fase === 'pikir' && !teka ? 'Berpikir' + '.'.repeat(1 + (Math.floor(time * 3) % 3)) : BABAK[lv.babak], x, cy + 5, 12, s.tepi, 'left', 600);
    if (tangkapanLawan.length && !teka) gambarBaki(tangkapanLawan, x - 4, besar ? cy + 10 : cy - 2, L.W * 0.42, besar ? uk - 2 : 19);
    const [a, b] = misiTeks();
    ctx.font = '700 14px Lexend, sans-serif';
    const lebarMisi = Math.min(L.W * 0.42, Math.max(ctx.measureText(a).width, ctx.measureText(b).width * 0.86));
    const muat = L.W - x - 14 - lebarMisi >= 90; // di layar sempit ucapan menggantikan tujuan sebentar
    if (muat || !ucapan || teka) {
      tulisan(a, L.W - 12, cy - 9, 14, '#ffffff', 'right', 700, L.W * 0.4);
      tulisan(b, L.W - 12, cy + 9, 12, s.tepi, 'right', 600, L.W * 0.42);
    }
    if (ucapan && !teka) gambarUcapan(x - 5, besar ? cy - 25 : Math.max(3, cy - 15), besar ? jepit(L.W - x - 14 - lebarMisi, 110, 230) : muat ? Math.min(190, L.W - x - 14 - lebarMisi) : L.W - x - 14, 'kiri', besar ? 44 : 0);
    // Bawah
    const y0 = L.by + L.u * 8 + L.b + 3, tinggi = L.H - y0 - 1;
    kotak(2, y0, L.W - 4, tinggi, 11);
    ctx.fillStyle = s.panel;
    ctx.fill();
    const wKiri = L.tombol[0].x - 14;
    const tengah = L.tombol[0].y + L.tombol[0].h / 2;
    if (tinggi > 96) {
      if (!teka) gambarBilah(12, y0 + 10, L.W - 24, 9);
      else gambarNyawa(24, y0 + 22, 20);
      tulisan('Rantai tepat', 12, tengah - 20, 12, 'rgba(255,255,255,0.85)', 'left', 600);
      gambarRantai(10, tengah + 4, Math.min(wKiri, 140), time);
      if (!teka) gambarBaki(tangkapanKita, 8, y0 + 24, L.W - 20, Math.min(30, L.tombol[0].y - y0 - 28));
      else tulisan('Tiga salah langkah, soal gagal.', L.W - 12, y0 + 22, 12, '#fff3d4', 'right', 600, L.W * 0.6);
    } else {
      if (teka) gambarNyawa(22, tengah - 10, 18);
      else { gambarBilah(8, y0 + 6, wKiri, 7); gambarBaki(tangkapanKita, 6, y0 + 13, wKiri, 20); }
      gambarRantai(8, tengah + 15, Math.min(wKiri, 120), time);
    }
  }

  function petakSorot(sq, warna) {
    const [x, y] = sudut(sq);
    ctx.fillStyle = warna;
    ctx.fillRect(x, y, L.u, L.u);
  }

  function gambarPanah(m, time, asalSaja) {
    const [x0, y0] = sudut(asalDari(m)), [x1, y1] = sudut(tujuanDari(m));
    const h = L.u / 2, den = HEMAT ? 1 : 0.75 + Math.sin(time * 6) * 0.25;
    ctx.globalAlpha = den;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffe27a';
    kotak(x0 + 3, y0 + 3, L.u - 6, L.u - 6, 8);
    ctx.stroke();
    if (!asalSaja) {
      const ax = x0 + h, ay = y0 + h, bx = x1 + h, by = y1 + h, a = Math.atan2(by - ay, bx - ax);
      const ux = bx - Math.cos(a) * L.u * 0.32, uy = by - Math.sin(a) * L.u * 0.32;
      ctx.lineCap = 'round';
      for (const [w, c] of [[L.u * 0.24, 'rgba(90,45,0,0.75)'], [L.u * 0.15, '#ffd24a']]) {
        ctx.lineWidth = w;
        ctx.strokeStyle = ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ux, uy); ctx.stroke();
        const k = L.u * 0.18 + w * 0.8;
        ctx.beginPath(); ctx.moveTo(bx + Math.cos(a) * w * 0.3, by + Math.sin(a) * w * 0.3); ctx.lineTo(ux + Math.cos(a + 1.9) * k, uy + Math.sin(a + 1.9) * k); ctx.lineTo(ux + Math.cos(a - 1.9) * k, uy + Math.sin(a - 1.9) * k); ctx.fill();
      }
      ctx.lineCap = 'butt';
    }
    ctx.globalAlpha = 1;
  }

  function hiasan(time) { // kunang-kunang, bara, kelopak: murah, hanya titik
    if (HEMAT) return;
    const b = r.lv.babak;
    const warna = ['#fff2b0', '#ffe0b0', '#d8ff8a', '#ff9a4a', '#ffe9a8'][b];
    ctx.fillStyle = warna;
    for (let i = 0; i < 12; i++) {
      const arah = b === 3 || b === 4 ? -1 : 1;
      const y = (((i * 97.3 + time * (9 + i % 5) * arah) % L.H) + L.H) % L.H;
      const x = ((i * 173.7) % L.W) + Math.sin(time * 0.7 + i) * 18;
      ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(time * 1.7 + i * 1.3));
      ctx.beginPath(); ctx.arc(x, y, 1.4 + (i % 3) * 0.7, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function render(time) {
    if (!r || !skin) return;
    siapLatar();
    ctx.drawImage(latar, 0, 0, L.W, L.H);
    ctx.save();
    if (goyang > 0.2) ctx.translate((Math.random() - 0.5) * goyang, (Math.random() - 0.5) * goyang);
    if (akhirLangkah) for (const sq of akhirLangkah) petakSorot(sq, 'rgba(255,214,70,0.4)');
    // Raja yang terkena skak berdenyut merah
    if (r.mesin.skak() && fase !== 'diam') {
      const [x, y] = sudut(r.mesin.raja(r.mesin.giliran));
      const g = ctx.createRadialGradient(x + L.u / 2, y + L.u / 2, L.u * 0.1, x + L.u / 2, y + L.u / 2, L.u * 0.75);
      g.addColorStop(0, 'rgba(255,40,30,' + (HEMAT ? 0.8 : 0.7 + Math.sin(time * 8) * 0.25) + ')');
      g.addColorStop(1, 'rgba(255,40,30,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, L.u, L.u);
    }
    if (pilih >= 0) petakSorot(pilih, 'rgba(120,230,140,0.55)');
    const tujuanSeret = seret && seret.jauh ? petakDi(seret.mx, seret.my) : -1;
    for (const m of sah) {
      if (promosiDari(m) && promosiDari(m) !== MENTERI) continue;
      const t = tujuanDari(m), [x, y] = sudut(t);
      if (t === tujuanSeret || t === sorot) petakSorot(t, 'rgba(120,230,140,0.5)');
      ctx.beginPath();
      if (r.mesin.B[t] || tandaDari(m) === EP) {
        ctx.arc(x + L.u / 2, y + L.u / 2, L.u * 0.43, 0, TAU);
        ctx.lineWidth = L.u * 0.085;
        ctx.strokeStyle = 'rgba(255,84,64,0.85)';
        ctx.stroke();
      } else {
        ctx.arc(x + L.u / 2, y + L.u / 2, L.u * (0.15 + (HEMAT ? 0 : Math.sin(time * 4) * 0.012)), 0, TAU);
        ctx.fillStyle = 'rgba(22,96,52,0.8)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(214,255,214,0.95)';
        ctx.stroke();
      }
    }
    if (tampilKursor) {
      const [x, y] = sudut(kursor);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#2fd6ff';
      ctx.strokeRect(x + 2.5, y + 2.5, L.u - 5, L.u - 5);
    }

    // Bidak: urut dari belakang ke depan, yang bergerak paling atas
    const urutan = bidakTampil.slice().sort((a, b) => (a.t < a.lama ? 1e5 : 0) + a.y - ((b.t < b.lama ? 1e5 : 0) + b.y));
    const pengikut = seret && seret.jauh ? bidakTampil.find((b) => b.sq === seret.sq) : null;
    const rajaKalah = robohRaja && r.mesin.raja(r.mesin.giliran);
    for (const b of urutan) {
      if (b === pengikut || (b.masuk && b.t < 0)) continue;
      const angkat = b.angkat + (b.sq === pilih && b.t >= b.lama && !HEMAT ? L.u * 0.05 + Math.sin(time * 5) * L.u * 0.02 : 0);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.3 - Math.min(0.18, angkat / L.u * 0.3)) + ')';
      ctx.beginPath();
      ctx.ellipse(b.x + angkat * 0.25, b.y + 1, L.u * 0.31, L.u * 0.09, 0, 0, TAU);
      ctx.fill();
      if (robohRaja && b.sq === rajaKalah && (b.p & 7) === RAJA) {
        const f = robohRaja < 0.72 ? (robohRaja / 0.72) ** 2 : 1 - Math.sin(((robohRaja - 0.72) / 0.28) * Math.PI) * 0.07;
        ctx.save();
        ctx.translate(b.x + L.u * 0.24 * f, b.y);
        ctx.rotate(1.5 * f);
        cetak(b.p, -L.u * 0.24 * f, 0);
        ctx.restore();
        continue;
      }
      cetak(b.p, b.x, b.y - angkat, b.masuk ? 1 : 1 + angkat / L.u * 0.16);
      if ((b.p & 7) === RAJA && !HEMAT) skin.aura(ctx, b.x, b.y - angkat, L.u, time, b.p >> 3);
    }
    if (pengikut) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(seret.mx, seret.my + L.u * 0.4, L.u * 0.3, L.u * 0.1, 0, 0, TAU); ctx.fill();
      cetak(pengikut.p, seret.mx, seret.my + L.u * 0.3, 1.2);
    }
    if (panah) gambarPanah(panah.m, time, panah.asalSaja);

    for (const g of gugur) {
      const f = g.t / 0.7, s = g.s / g.n, k = g.c.width / g.n;
      for (const q of g.keping) {
        const x = g.x + q.i * s + q.vx * g.t, y = g.y + q.j * s + q.vy * g.t + 260 * g.t * g.t;
        ctx.save();
        ctx.globalAlpha = 1 - f;
        ctx.translate(x + s / 2, y + s / 2);
        if (!HEMAT) ctx.rotate(q.vr * g.t);
        ctx.drawImage(g.c, q.i * k, q.j * k, k, k, -s / 2, -s / 2, s, s);
        ctx.restore();
      }
    }
    for (const c of cincin) {
      const f = c.t / 0.7;
      ctx.globalAlpha = 1 - f;
      ctx.lineWidth = 6 * (1 - f) + 1;
      ctx.strokeStyle = c.c;
      ctx.beginPath(); ctx.arc(c.x, c.y, L.u * (0.35 + (c.besar - 0.35) * (1 - (1 - f) ** 3)), 0, TAU); ctx.stroke();
    }
    for (const s of serpih) {
      ctx.globalAlpha = 1 - s.t / s.lama;
      ctx.fillStyle = s.c;
      ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    hiasan(time);
    if (r.duel) panelDuel();
    else if (L.lebar) panelLebar(time); else panelTegak(time);
    L.tombol.forEach(gambarTombol);

    if (perayaan) { // sinar kemenangan
      const [x, y] = titik(r.mesin.raja(r.kita));
      const f = Math.min(1, perayaan.t * 1.4);
      ctx.save();
      ctx.translate(x, y - L.u * 0.45);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12 + (HEMAT ? 0 : time * 0.35);
        ctx.fillStyle = 'rgba(255,205,90,' + 0.13 * f + ')';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, L.u * 5 * f, a, a + 0.2); ctx.fill();
      }
      ctx.restore();
      cetak(RAJA | (r.kita ? HITAM : 0), x, y, 1 + 0.35 * f);
      if (!HEMAT && Math.random() < 0.35) percik(x + (Math.random() - 0.5) * L.u * 3, y - L.u, 2, ['#ffe27a', '#ffffff', '#ff9d4a', '#8af0ff'], 120);
    }

    ctx.lineJoin = 'round';
    for (const t of teks) {
      const a = Math.min(1, (1.3 - t.t) * 2.4), s = t.t < 0.14 ? 0.6 + (t.t / 0.14) * 0.55 : Math.max(1, 1.15 - (t.t - 0.14) * 1.2);
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = '700 ' + (t.u * s).toFixed(1) + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(24,12,4,0.88)';
      ctx.strokeText(t.isi, t.x, t.y);
      ctx.fillStyle = t.c;
      ctx.fillText(t.isi, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    if (promosi) {
      ctx.fillStyle = 'rgba(8,4,2,0.55)';
      ctx.fillRect(0, 0, L.W, L.H);
      const k = kotakPromosi();
      kotak(k.x, k.y - 34, k.w, k.s + 46, 16);
      ctx.fillStyle = PEMANDANGAN[r.lv.babak].panel;
      ctx.fill();
      ctx.fillStyle = 'rgba(30,18,10,0.75)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffd76a';
      ctx.stroke();
      tulisan('Pion naik jadi apa?', k.x + k.w / 2, k.y - 15, 15, '#fff3d4', 'center', 700);
      promosi.pilihan.forEach((m, i) => {
        const x = k.x + 12 + i * k.s;
        kotak(x + 3, k.y + 3, k.s - 6, k.s - 6, 10);
        ctx.fillStyle = i === promosi.fokus ? '#f3d58a' : 'rgba(255,244,214,0.75)';
        ctx.fill();
        cetak(promosiDari(m) | (r.kita ? HITAM : 0), x + k.s / 2, k.y + k.s * 0.88, (k.s * 0.92) / L.u);
      });
    }

    if (pengumuman) {
      const t = pengumuman.t, a = Math.min(1, t * 5, (1.9 - t) * 4);
      const cx = L.bx + L.u * 4, cy = L.by + L.u * 4;
      const geser = HEMAT ? 0 : (1 - Math.min(1, t * 5)) ** 2 * -60;
      ctx.globalAlpha = Math.max(0, a);
      const g = ctx.createLinearGradient(L.bx, 0, L.bx + L.u * 8, 0);
      g.addColorStop(0, 'rgba(20,10,4,0)');
      g.addColorStop(0.2, 'rgba(20,10,4,0.88)');
      g.addColorStop(0.8, 'rgba(20,10,4,0.88)');
      g.addColorStop(1, 'rgba(20,10,4,0)');
      ctx.fillStyle = g;
      ctx.fillRect(L.bx, cy - 38, L.u * 8, 76);
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(L.bx + L.u * 1.2, cy - 38, L.u * 5.6, 2);
      ctx.fillRect(L.bx + L.u * 1.2, cy + 36, L.u * 5.6, 2);
      ctx.font = '400 ' + Math.min(26, L.u * 0.5) + 'px Bungee, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(pengumuman.isi, cx + geser, cy - 9, L.u * 7.4);
      if (pengumuman.bawah) tulisan(pengumuman.bawah, cx - geser, cy + 19, 14, '#ffffff', 'center', 600, L.u * 7);
      ctx.globalAlpha = 1;
    }
  }

  shell.loop(update, render);

  /* ---------- AI: memegang bidak pemain, dengan mesin yang sama dan kekuatan menurut tingkatnya ---------- */

  const OTAK_AI = { easy: [160, 260], medium: [1500, 80], hard: [7000, 14] };
  let otak = {};
  shell.bot((dt, ai) => {
    if (fase !== 'siap' || r.duel) return;
    const saat = nomorRonde + ':' + r.soal + ':' + r.riwayat.length + ':' + r.salah;
    if (otak.saat !== saat) {
      const lambat = { easy: 3.6, medium: 2, hard: 1 }[ai.level];
      otak = { saat, tunggu: lambat * (0.7 + ai.rand() * 0.9) + (r.lv.jenis === 'teka' ? lambat * r.sisa : 0), langkah: 0 };
      if (r.lv.jenis !== 'teka') {
        tanya(r.tugas('pilih', { otak: OTAK_AI[ai.level], gaya: 'imbang', acak: (ai.rand() * 4294967296) >>> 0, sasaran: r.lv.jenis }), (h) => { if (otak.saat === saat) otak.langkah = h.langkah; });
      }
    }
    otak.tunggu -= dt;
    if (otak.tunggu > 0) return;
    if (r.lv.jenis === 'teka') {
      if (!kunci) return;
      const jitu = ai.rand() < { easy: 0.5, medium: 0.8, hard: 0.97 }[ai.level] || r.salah === NYAWA - 1;
      const semua = r.mesin.legal();
      otak.langkah = jitu ? kunci[0] : semua[Math.floor(ai.rand() * semua.length)];
    }
    if (otak.langkah) langkahKita(otak.langkah);
  });

  shell.ready();
})();
