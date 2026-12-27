/* node tests/catur-raja.js
   Uji Catur Raja tanpa Chrome:
   - aturan catur dibuktikan dengan perft, ditambah kasus remis, rokade, en passant, dan promosi
   - tiap teka-teki punya tepat satu kunci dan matnya benar dipaksakan
   - 50 level dimainkan sampai tuntas oleh mesin yang memegang bidak pemain
   - layarnya digambar dan dimainkan di DOM tiruan, untuk keempat skin, tanpa galat
   Level dibagi ke beberapa thread. --semua: tampilkan hasil tiap level. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Worker, isMainThread, parentPort } = require('node:worker_threads');

const root = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const source = read('js/games/catur-raja.js');
const logic = source.split('  /* Di dalam worker berkas ini berhenti di sini')[0];
assert(logic.length < source.length, 'Pemisah logika harus ada di catur-raja.js');
const C = new Function(logic.replace('(function () {', '') + '\nreturn { buatMesin, tulis, AWAL, TEKA, LEVEL, TOKOH, NILAI, buatRonde, kerjakan, tukarWarna, petakDari, promosiDari, tujuanDari, asalDari };')();

/* ---------- Satu level dimainkan sampai tuntas ---------- */

function selesaikan(mesin, nomor, benih) {
  const r = C.buatRonde(nomor, false);
  const { lv } = r;
  if (lv.jenis === 'teka') {
    for (;;) {
      while (true) {
        const { kunci } = C.kerjakan(mesin, r.tugas('kunci', { n: r.sisa }));
        assert(kunci.length > 0, 'Level ' + nomor + ': tidak ada kunci');
        const k = r.jalankan(kunci[0]);
        r.jam -= 6;
        if (--r.sisa === 0 || k.akhir === 'mat') { assert.equal(k.akhir, 'mat', 'Level ' + nomor + ': langkah terakhir harus mat'); break; }
        r.jalankan(C.kerjakan(mesin, r.tugas('tahan', { n: r.sisa })).langkah);
      }
      if (!r.soalBeres()) break;
      r.soal++;
      r.pasangPapan();
    }
    return r;
  }
  let acak = benih;
  const otak = [Math.min(lv.otak[0], 1800 + lv.otak[0] * 0.12), lv.otak[1]]; // kedua pihak berpikir lebih singkat supaya uji tetap cepat
  const gaya = C.TOKOH[lv.tokoh].gaya;
  let unggul = 0;
  while (!r.usai) {
    if (r.mesin.giliran === r.kita) {
      const a = C.kerjakan(mesin, r.tugas('pilih', { otak: [Math.max(2400, Math.round(otak[0] * 1.6)), 1], acak: 7, sasaran: lv.jenis }));
      r.jalankan(a.langkah);
      r.nilaiMutu(30, false);
      r.jam -= 5;
      // Sudah unggul jelas dan bertahan: jamnya boleh habis, juri memenangkan pemain. Bos babak 1 dimainkan sampai mat.
      unggul = r.selisih() >= 4 && a.nilai > 280 ? unggul + 1 : 0;
      if (!r.usai && (r.jam <= 0 || (lv.jenis === 'mat' && nomor !== 3 && nomor !== 10 && unggul >= 2))) r.habisWaktu();
    } else r.jalankan(C.kerjakan(mesin, r.tugas('pilih', { otak, gaya, acak: acak++ })).langkah);
  }
  return r;
}

/* ---------- Perft: jumlah posisi harus sama persis dengan nilai baku ---------- */
const PERFT = [
  [C.AWAL, 4, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
  ['r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', 3, 89890],
];

function ujiPerft(m, [fen, dalam, jumlah]) {
  m.muat(fen);
  assert.equal(m.fen(), fen, 'FEN harus kembali sama');
  assert.equal(m.perft(dalam), jumlah, 'Perft ' + fen);
  assert.equal(m.fen(), fen, 'Papan harus pulih setelah perft');
}

/** Mesin membuktikan tiap teka-teki: mat paling cepat tepat n langkah dan kuncinya hanya satu. */
function ujiTeka(m, n) {
  for (const fen of C.TEKA[n]) for (const posisi of n === 3 ? [fen + ' - 0 1'] : [fen + ' - 0 1', C.tukarWarna(fen)]) {
    m.muat(posisi);
    assert.equal(m.jarakMat(n), n, 'Mat paling cepat harus ' + n + ': ' + posisi);
    assert.equal(m.semuaMat(n).length, 1, 'Kuncinya harus satu: ' + posisi);
  }
}

if (!isMainThread) {
  const mesin = C.buatMesin();
  parentPort.on('message', (nomor) => {
    try {
      if (nomor <= 0) {
        if (!nomor) layar(); else if (nomor < -3) ujiPerft(mesin, PERFT[-nomor - 4]); else ujiTeka(mesin, -nomor);
        parentPort.postMessage({ nomor });
        return;
      }
      let r, coba = 0;
      do r = selesaikan(mesin, nomor, 1000 * ++coba + nomor); while (r.usai.hasil !== 'win' && coba < 6);
      parentPort.postMessage({ nomor, hasil: r.usai, skor: r.skor, langkah: r.langkah, coba });
    } catch (error) {
      parentPort.postMessage({ nomor, galat: error.stack });
    }
  });
} else {
  utama().catch((error) => { console.error(error); process.exit(1); });
}

async function utama() {
  const mulai = Date.now();
  const m = C.buatMesin();
  const main = (teks) => teks.split(' ').forEach((t) => { const x = m.baca(t); assert(x, 'Langkah harus sah: ' + t); m.jalan(x); });

  /* ---------- Akhir permainan ---------- */
  const akhir = (fen) => { m.muat(fen); return m.akhir(); };
  assert.equal(akhir('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'), 'mat');
  assert.equal(akhir('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'), 'pat');
  assert.equal(akhir('8/8/4k3/8/8/3NK3/8/8 w - - 0 1'), 'kurang');
  assert.equal(akhir('8/8/4k3/8/2b5/4K3/3B4/8 w - - 0 1'), '', 'Gajah beda warna petak masih bisa mat');
  assert.equal(akhir('8/8/4k3/2b5/8/4K3/3B4/8 w - - 0 1'), 'kurang', 'Gajah sewarna petak tidak bisa mat');
  assert.equal(akhir('8/8/4k3/8/8/3RK3/8/8 w - - 100 90'), 'limapuluh');
  assert.equal(akhir('8/8/4k3/8/8/3RK3/8/8 w - - 99 90'), '');
  m.muat(C.AWAL);
  main('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
  assert.equal(m.akhir(), '');
  main('f6g8');
  assert.equal(m.akhir(), 'ulang', 'Posisi awal muncul tiga kali');

  /* ---------- Langkah khusus ---------- */
  m.muat('4k3/8/8/8/4p3/8/3P4/4K3 w - - 0 1');
  main('d2d4 e4d3');
  assert.equal(m.fen().split(' ')[0], '4k3/8/8/8/8/3p4/8/4K3', 'En passant mengangkat pion yang dilewati');
  m.mundur(); m.mundur();
  assert.equal(m.fen(), '4k3/8/8/8/4p3/8/3P4/4K3 w - - 0 1');
  m.muat('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  main('e1g1 e8c8');
  assert.equal(m.fen().split(' ')[0], '2kr3r/8/8/8/8/8/8/R4RK1');
  m.muat('4k3/8/8/8/8/5r2/8/R3K2R w KQ - 0 1');
  assert.equal(m.baca('e1g1'), 0, 'Tidak boleh rokade melewati petak yang diserang');
  assert(m.baca('e1c1'));
  m.muat('3r3k/2P5/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(m.legal().filter((x) => C.promosiDari(x)).length, 8, 'Promosi ke empat bidak, maju atau memakan');
  main('c7d8n');
  assert.equal(m.fen().split(' ')[0], '3N3k/8/8/8/8/8/8/4K3');

  /* ---------- Mesin menemukan mat dan tidak menyerahkan menteri ---------- */
  m.muat('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1');
  assert.equal(C.tulis(m.cari({ simpul: 3000 }).langkah), 'd1d8');
  m.muat('rnb1kbnr/pppp1ppp/8/4p1q1/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 1');
  assert.equal(C.tulis(m.cari({ simpul: 5000 }).langkah), 'c1g5');

  const semuaTeka = [1, 2, 3].flatMap((n) => C.TEKA[n]);
  assert.equal(new Set(semuaTeka).size, semuaTeka.length, 'Teka-teki kembar');

  /* ---------- Susunan level ---------- */
  assert.equal(C.LEVEL.length, 50);
  assert.equal(new Set(C.LEVEL.map((l) => l.name)).size, 50, 'Nama level unik');
  assert.equal(new Set(C.LEVEL.map((l) => l.goal)).size, 50, 'Tujuan level unik');
  const terpakai = new Set();
  C.LEVEL.forEach((lv, i) => {
    assert(!/—|–/.test(lv.name + lv.goal));
    assert(lv.jam <= 480, 'Paling lama 8 menit');
    if ((i + 1) % 10 === 0) assert(lv.bos && lv.jenis === 'mat' && lv.goal.startsWith('BOS'));
    if (lv.jenis === 'teka') {
      for (const [n, j] of lv.soal) {
        assert(C.TEKA[n][j], 'Level ' + (i + 1) + ': soal tidak ada');
        assert(!terpakai.has(n + ':' + j), 'Soal dipakai dua kali');
        terpakai.add(n + ':' + j);
      }
    } else {
      m.muat(lv.fen);
      assert.equal(m.fen(), lv.fen);
      assert(C.TOKOH[lv.tokoh]);
      assert.equal(m.akhir(), '');
    }
  });

  /* ---------- Ronde: juri, kalah, urungkan ---------- */
  let r = C.buatRonde(7, false);
  r.jalankan(r.mesin.baca('e2e4'));
  r.jalankan(r.mesin.baca('d7d5'));
  r.jalankan(r.mesin.baca('e4d5'));
  assert.equal(r.selisih(), 1);
  assert(!r.bisaUrung(), 'Tidak bisa diurungkan saat giliran lawan');
  r.jalankan(r.mesin.baca('g8f6'));
  r.urungkan();
  assert.equal(r.skor, 0);
  assert.equal(r.riwayat.length, 2);
  assert.equal(r.urung, 2);
  r.habisWaktu();
  assert.equal(r.usai.hasil, 'lose');
  r = C.buatRonde(3, false);
  r.habisWaktu();
  assert.equal(r.usai.hasil, 'win', 'Unggul menteri saat waktu habis: menang angka');
  assert.equal(r.usai.bintang, 1);
  r = C.buatRonde(2, false);
  for (let i = 0; i < 3; i++) r.salahLangkah();
  assert.equal(r.usai.hasil, 'lose');
  r = C.buatRonde(7, false);
  for (let i = 0; i < 5; i++) r.nilaiMutu(0, false);
  assert.equal(r.saran, C.LEVEL[6].saran + 1, 'Lima langkah tepat memberi satu saran');

  /* ---------- Urungkan di duel: tiga kali lawan AI, tidak ada lawan teman ---------- */
  const susul = (...langkah) => langkah.forEach((l) => r.jalankan(r.mesin.baca(l)));
  r = C.buatRonde(1, false, { teman: false, hitam: false });
  r.pasangPapan();
  susul('g1f3', 'd7d5');
  for (const sisa of [2, 1, 0]) {
    const awal = r.mesin.fen();
    susul('f3e5');
    assert(!r.bisaUrung(), 'Menunggu AI membalas dulu');
    susul('d8d6');
    assert(r.bisaUrung());
    assert.equal(r.urungkan().length, 2, 'Langkah pemain dan balasannya');
    assert.equal(r.mesin.fen(), awal, 'Papan kembali persis');
    assert.equal(r.riwayat.length, 2);
    assert.equal(r.urung, sisa);
  }
  susul('f3e5', 'd8d6');
  assert(!r.bisaUrung(), 'Jatah lawan AI habis');
  r = C.buatRonde(1, false, { teman: false, hitam: false });
  r.pasangPapan();
  assert(!r.bisaUrung(), 'Belum ada langkah');
  susul('f2f3', 'e7e5', 'g2g4', 'd8h4');
  assert.equal(r.usai.hasil, 'lose');
  assert(!r.bisaUrung(), 'Skakmat tidak bisa diurungkan');
  for (const hitam of [false, true]) {
    r = C.buatRonde(1, false, { teman: true, hitam });
    r.pasangPapan();
    susul('e2e4', 'e7e5', ...(hitam ? ['g1f3'] : []));
    assert.equal(r.mesin.giliran, r.kita);
    assert(!r.bisaUrung(), 'Lawan teman tidak punya urungkan');
  }

  /* ---------- Semua level ---------- */
  const lain = [0, -3, -2, -1].concat(PERFT.map((x, i) => -4 - i));
  const urutan = lain.concat(C.LEVEL.map((lv, i) => i + 1).sort((a, b) => (C.LEVEL[b - 1].otak || [0])[0] - (C.LEVEL[a - 1].otak || [0])[0])); // 0 layar, -1 sampai -3 teka-teki, selebihnya perft
  const hasil = [];
  await Promise.all(Array.from({ length: Math.min(8, Math.max(2, os.cpus().length - 2)) }, () => new Promise((resolve, reject) => {
    const w = new Worker(__filename);
    const lanjut = () => { const n = urutan.shift(); if (n !== undefined) w.postMessage(n); else { w.terminate(); resolve(); } };
    w.on('message', (x) => { if (x.galat) reject(new Error(x.galat)); else { hasil.push(x); lanjut(); } });
    w.on('error', reject);
    lanjut();
  })));
  hasil.sort((a, b) => a.nomor - b.nomor).splice(0, lain.length);
  if (process.argv.includes('--semua')) for (const h of hasil) console.log(String(h.nomor).padStart(2), C.LEVEL[h.nomor - 1].name.padEnd(24), h.hasil.hasil + '/' + h.hasil.alasan, h.langkah + ' langkah', 'skor ' + h.skor, 'percobaan ' + h.coba);
  for (const h of hasil) assert.equal(h.hasil.hasil, 'win', 'Level ' + h.nomor + ' harus bisa dituntaskan');
  assert.equal(hasil.length, 50);
  console.log('Catur Raja: perft, ' + semuaTeka.length + ' teka-teki, dan 50 level lulus dalam ' + ((Date.now() - mulai) / 1000).toFixed(1) + ' detik.');
}

/* ---------- Layar di DOM tiruan ---------- */

function layar() {
  const dicetak = []; // semua tulisan yang digambar: [isi, x, y]
  const gradien = { addColorStop(p, c) { assert(p >= 0 && p <= 1 && typeof c === 'string', 'Warna gradien'); } };
  const buatCtx = () => new Proxy({}, {
    get(simpan, nama) {
      if (nama in simpan) return simpan[nama];
      if (String(nama).startsWith('create')) return () => gradien;
      if (nama === 'measureText') return (t) => ({ width: String(t).length * 8 });
      if (nama === 'fillText') return (t, x, y) => { assert(Number.isFinite(x) && Number.isFinite(y), 'Letak tulisan ' + t); dicetak.push([String(t), x, y]); };
      return (...isi) => { for (const x of isi) if (typeof x === 'number') assert(Number.isFinite(x), 'Angka tidak sah di ctx.' + String(nama)); };
    },
    set(simpan, nama, nilai) { simpan[nama] = nilai; return true; },
  });
  const elemen = () => {
    const pendengar = {};
    return { width: 740, height: 600, style: { setProperty() {} }, setAttribute(nama, nilai) { this[nama] = nilai; }, pendengar, append() {}, closest: () => null, setPointerCapture() {}, getContext: buatCtx, addEventListener: (n, f) => { pendengar[n] = f; }, getBoundingClientRect: () => ukuran };
  };
  let ukuran = { width: 760, height: 600, left: 0, top: 0 };
  const dokumen = { createElement: elemen, addEventListener() {}, currentScript: { src: 'x' }, pendengar: {} };
  let config, gerak, gambar, tombol, otak, usai = null;
  const acakTetap = (benih) => () => { benih = (Math.imul(benih, 1103515245) + 12345) >>> 0; return benih / 4294967296; };
  const jendela = { Supis: { reducedMotion: false, randomFrom: acakTetap } };
  const paket = {};
  const Supis = jendela.Supis;
  new Function('window', read('js/config.js'))(jendela);
  const info = Supis.allGames.find((g) => g.id === 'catur-raja');
  let dipakai = 'dasar';
  Supis.skins = { define: (id, data, preview) => { paket.data = data; paket.preview = preview; }, data: () => paket.data[dipakai] };
  Supis.sound = { play(nama) { assert(read('js/sound.js').includes(nama), 'Suara tidak dikenal: ' + nama); } };
  const simpanan = {};
  Supis.store = { get: (k, d) => simpanan[k] || d, set: (k, v) => { simpanan[k] = v; } };
  Supis.formatTime = String;
  Supis.el = elemen;
  let layarGame;
  Supis.canvas = () => { const canvas = elemen(); return layarGame = { canvas, ctx: buatCtx(), w: 740, h: 600, setSize(w, h) { this.w = w; this.h = h; }, toLogical: (e) => ({ x: e.x, y: e.y }) }; };
  const duel = { active: false, skill: 'easy', seed: 7 };
  const net = { active: false, first: true, kiriman: [], publish(x) { this.kiriman.push(x); }, listen(f) { this.terima = f; } };
  Supis.mount = (c) => {
    config = c;
    return { duel, net, root: elemen(), stage: { parentElement: elemen() }, state: 'playing', level: 1, setHud(id, v) { assert(v !== undefined && !Number.isNaN(v), 'HUD ' + id); }, onKey: (f) => { tombol = f; }, loop: (u, g) => { gerak = u; gambar = g; }, bot: (f) => { otak = f; }, ready: () => config.onReady(), finish: (x) => { usai = x; } };
  };
  new Function('window', read('js/skins/catur-raja.js'))(jendela);
  assert.deepEqual(Object.keys(paket.data), info.skins.map((s) => s.id), 'Skin harus cocok dengan config.js');
  for (const s of info.skins) for (let t = 0; t < 3; t++) paket.preview(buatCtx(), 160, 120, s.id, t * 0.7);

  const tunda = [];
  let undian = 0;
  class Pekerja { constructor() { this.mesin = C.buatMesin(); } postMessage({ id, tugas }) { if (tugas.acak !== undefined && !('sasaran' in tugas)) undian++; tunda.push(() => this.onmessage({ data: { id, hasil: C.kerjakan(this.mesin, tugas) } })); } }
  class Pengamat { observe() {} }
  new Function('window', 'Supis', 'document', 'Worker', 'ResizeObserver', source)(jendela, Supis, dokumen, Pekerja, Pengamat);
  assert.equal(config.campaign.length, info.levels);
  let waktu = 0;
  const jalan = (detik, denganOtak) => {
    for (let i = 0; i < detik * 60 && !usai; i++) {
      if (denganOtak) otak(1 / 60, denganOtak);
      while (tunda.length) tunda.shift()();
      gerak(1 / 60);
      if (i % 15 === 0) gambar(waktu += 0.25, 1);
    }
  };
  for (const [i, [w, h]] of [[760, 600], [367, 640], [630, 560], [367, 420], [360, 190]].entries()) {
    ukuran = { width: w, height: h, left: 0, top: 0 };
    dipakai = info.skins[i % 4].id;
    for (const level of [i * 10 + 10, i * 10 + 2]) { // bos dan teka-teki
      usai = null;
      config.onStart({ reason: 'start', options: {}, level });
      const acak = { level: 'hard', skill: 0.92, rand: Math.random };
      tombol('ArrowUp', {}); tombol('Enter', {}); tombol('KeyH', {});
      jalan(level % 10 ? 60 : 9, acak);
      tombol('KeyU', {});
      jalan(1);
      if (level % 10) assert(usai && Number.isFinite(usai.score) && usai.title, 'Teka-teki harus selesai oleh AI');
    }
  }

  // Duel: tombol Urungkan yang tergambar diklik di tiap ukuran layar. Lawan teman tidak punya tombolnya.
  duel.active = true;
  const label = () => layarGame.canvas['aria-label'];
  const pion = () => { for (const kode of ['Enter', 'ArrowUp', 'ArrowUp', 'Enter']) tombol(kode, {}); };
  const letakTombol = () => { dicetak.length = 0; gambar(waktu += 0.25, 1); return dicetak.find(([t]) => t === 'Urungkan' || t === 'Batal'); };
  for (const [w, h] of [[1180, 690], [363, 575], [357, 461], [630, 560], [367, 420], [802, 300], [360, 190]]) {
    const nama = w + 'x' + h + ': ';
    ukuran = { width: w, height: h, left: 0, top: 0 };
    usai = null;
    net.active = false;
    config.onStart({ reason: 'start', options: {}, level: 1 });
    for (const sisa of [3, 2, 1, 0]) {
      assert.match(label(), new RegExp('Giliranmu\\. Urungkan tersisa ' + sisa), nama + 'belum ada langkah');
      pion();
      assert.match(label(), /AI berpikir\. Langkah terakhir e2e4/, nama + 'pemain jalan');
      jalan(1.5);
      assert.match(label(), /Giliranmu\. Langkah terakhir (?!e2e4)/, nama + 'AI membalas');
      const [, x, y] = letakTombol();
      const { w: W, h: H } = layarGame;
      assert(x > 0 && x < W && y > 0 && y < H && (W - H > 100 ? x > H : y > W), nama + 'tombol di luar papan');
      const sebelum = label();
      layarGame.canvas.pendengar.pointerdown({ type: 'pointerdown', pointerId: 1, x, y, preventDefault() {} });
      jalan(0.5);
      if (!sisa) assert.equal(label(), sebelum, nama + 'jatah habis, papan tetap');
      tombol('ArrowDown', {}); tombol('ArrowDown', {});
    }
    net.active = true;
    config.onStart({ reason: 'start', options: {}, level: 1 });
    pion();
    net.terima({ seed: 7, ply: 2, move: 'e7e5' });
    jalan(1);
    assert.equal(label(), 'Papan catur. Kamu putih. Giliranmu. Langkah terakhir e7e5.', nama + 'lawan teman');
    assert.equal(letakTombol(), undefined, nama + 'tanpa tombol saat lawan teman');
    assert.equal(tombol('KeyU', {}), false);
    assert.equal(tombol('Backspace', {}), false);
    assert.match(label(), /Langkah terakhir e7e5/);
    assert.deepEqual(net.kiriman.splice(0).map((k) => [k.seed, k.ply, k.move]), [[7, 1, 'e2e4']]);
  }
  duel.active = net.active = false;

  usai = null;
  config.onStart({ reason: 'battle', options: {}, level: 3 });
  // Acak bersama saat battle hanya boleh dipakai untuk langkah lawan, tidak untuk percikan dan pecahan bidak
  const acakAsli = Math.random, gambarAsli = gambar;
  let dipanggil = 0, menggambar = false;
  gambar = (...isi) => { menggambar = true; gambarAsli(...isi); menggambar = false; };
  Math.random = () => { if (!menggambar) dipanggil++; return acakAsli(); };
  undian = 0;
  jalan(240, { level: 'hard', skill: 0.92, rand: acakTetap(5) });
  Math.random = acakAsli;
  assert(usai && usai.score > 0, 'Battle selesai oleh juri atau mat');
  assert(undian > 0 && dipanggil === undian, 'Hiasan menggeser acak battle: ' + dipanggil + ' panggilan untuk ' + undian + ' langkah');
}
