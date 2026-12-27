/* Uji Tebak Kata tanpa Chrome: node tests/tebak-kata.js [--semua]
   Memeriksa kamus, penilaian huruf, aturan ronde, kata harian, lalu memainkan semua level di aturan dan di layar tiruan. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const mulai = Date.now();
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const source = read('js/games/tebak-kata.js');
const inti = source.split('/* ---------- Antarmuka')[0].replace('(function () {', 'return (function () {');
const C = new Function('window', inti + '\nreturn { KATA, GOLONGAN, GOLONGAN_KATA, DITERIMA, LEVEL, HARIAN, JAM, BANTUAN, nilai, kataHarian, buatRonde, warnaKunci, teksBagikan, pikirkan }; })();')({ Supis: {} });

/** Acak yang selalu sama, supaya kegagalan bisa diulang. */
function acakTetap(benih) {
  let a = benih >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const acakAsli = Math.random;

/* ---------- Kamus ---------- */

for (const n of [4, 5, 6, 7]) {
  assert.equal(new Set(C.KATA[n]).size, C.KATA[n].length, 'Jawaban ' + n + ' huruf tidak boleh kembar');
  assert(C.KATA[n].length >= 180, 'Jawaban ' + n + ' huruf cukup banyak');
  for (const kata of C.KATA[n]) {
    assert(/^[a-z]+$/.test(kata) && kata.length === n, kata);
    assert(C.DITERIMA.has(kata), 'Jawaban harus bisa ditebak: ' + kata);
  }
  const diterima = [...C.DITERIMA].filter((k) => k.length === n).length;
  assert(diterima > C.KATA[n].length * 2.5, 'Daftar tebakan ' + n + ' huruf harus lebih luas');
}
for (const kata of ['menulis', 'menyapu', 'membaca', 'mengaji', 'berlari', 'rumahku', 'dibaca', 'tulisan']) assert(C.DITERIMA.has(kata), 'Bentuk berimbuhan: ' + kata);
for (const kata of ['xxxx', 'qwert', 'aaaaa', 'bcdfg']) assert(!C.DITERIMA.has(kata));

/* ---------- Nilai huruf, termasuk huruf ganda ---------- */

for (const [tebakan, jawaban, harap] of [
  ['pisau', 'pisau', '22222'], ['kakak', 'kapak', '22022'], ['malam', 'lemak', '10120'],
  ['anak', 'naga', '1110'], ['susu', 'suku', '2202'], ['suku', 'susu', '2202'], ['mama', 'amal', '1101'],
]) assert.equal(C.nilai(tebakan, jawaban).join(''), harap, tebakan + ' terhadap ' + jawaban);
{
  // Banyak hijau dan kuning satu huruf tidak pernah melebihi banyak huruf itu di jawaban.
  const daftar = C.KATA[5];
  for (let i = 0; i < 4000; i++) {
    const a = daftar[(i * 7) % daftar.length], b = daftar[(i * 13 + 5) % daftar.length], n = C.nilai(a, b);
    for (const h of new Set(a)) {
      const nyala = n.filter((v, j) => v && a[j] === h).length;
      assert.equal(nyala, Math.min(a.split(h).length, b.split(h).length) - 1, a + ' ' + b);
    }
  }
}

/* ---------- Level ---------- */

assert.equal(C.LEVEL.length, 50);
assert.equal(new Set(C.LEVEL.map((l) => l.name)).size, 50, 'Nama level unik');
assert.equal(new Set(C.LEVEL.map((l) => l.goal)).size, 50, 'Tujuan level unik');
assert(C.JAM <= 480);
C.LEVEL.forEach((lv, i) => {
  assert(!/—|–/.test(lv.name + lv.goal));
  assert.equal(Boolean(lv.ganda), (i + 1) % 10 === 0, 'Dua papan hanya di bos');
  if (lv.ganda) assert(lv.goal.startsWith('BOS'));
  if (lv.tema) assert(C.KATA[lv.huruf].filter((k) => C.GOLONGAN_KATA.get(k) === lv.tema).length >= 10, lv.name + ': golongan terlalu sedikit');
  if (i >= 10) assert(lv.huruf >= 5);
  if (i >= 40) assert.equal(lv.huruf, 7);
});

/* ---------- Aturan ronde ---------- */

// Battle: bantuan yang dibeli satu pemain tidak mengubah kata berikutnya
for (let benih = 0; benih < 20; benih++) {
  const kata = [false, true].map((beli) => {
    Math.random = acakTetap(benih);
    const r = C.buatRonde(C.LEVEL.find((lv) => lv.kata > 1), { battle: true }), semua = [];
    while (!r.usai) {
      if (beli) { r.skor = 999; assert(r.bantu('buang')); r.skor = 999; assert(r.bantu('huruf')); }
      semua.push(r.papan.map((p) => p.jawab).join());
      if (r.tebak(r.papan[0].jawab).selesai && !r.usai) r.lanjut();
    }
    return semua.join(' ');
  });
  assert.equal(kata[0], kata[1], 'Kata battle harus sama walau salah satu pemain membeli bantuan');
}

Math.random = acakTetap(11);
{
  let r = C.buatRonde(C.LEVEL[10]);
  const jawab = r.papan[0].jawab;
  assert.equal(r.tolak('abc'), 'Kurang 2 huruf');
  assert.equal(r.tolak('qwert'), 'Kata tidak ada di daftar');
  assert.equal(r.baris.length, 0, 'Tebakan yang ditolak tidak menghabiskan kesempatan');
  const salah = C.KATA[5].filter((k) => k !== jawab).slice(0, 6);
  r.tebak(salah[0]);
  assert.equal(r.tolak(salah[0]), 'Sudah pernah ditebak');
  assert(r.calon(0).includes(jawab), 'Jawaban selalu termasuk kata yang cocok');
  assert(r.sisa[0] < C.KATA[5].length);
  for (const k of salah.slice(1)) r.tebak(k);
  assert.equal(r.usai.hasil, 'lose');

  r = C.buatRonde(C.LEVEL[10]);
  r.skor = 1000;
  const n = r.sisa[0];
  const buka = r.bantu('huruf');
  assert.equal(r.buka[0][buka.letak], r.papan[0].jawab[buka.letak]);
  assert(r.sisa[0] < n && r.skor === 880);
  const buang = r.bantu('buang');
  assert.equal(buang.huruf.length, 3);
  for (const h of buang.huruf) assert(!r.papan[0].jawab.includes(h), 'Huruf yang dibuang tidak ada di jawaban');
  assert.equal(C.warnaKunci(r)[buang.huruf[0]], 0);
  assert.equal(r.bantu('golongan').golongan[0], C.GOLONGAN_KATA.get(r.papan[0].jawab));
  assert.equal(r.bantu('golongan'), null, 'Golongan hanya sekali');
  r.bantu('baris');
  assert.equal(r.coba, 7);
  assert.equal(r.bantu('baris'), null);
  r.skor = 0;
  assert.equal(r.cekBantu('huruf'), 'Butuh 120 poin');

  // Aturan gembok: petunjuk wajib dipakai lagi
  r = C.buatRonde(C.LEVEL[30]);
  r.papan[0].jawab = 'kancil';
  r.tebak('kambuh');
  assert.equal(r.tolak('lemper'), 'Huruf ke-1 harus K');
  assert.equal(r.tolak('kantor'), '', 'Hijau K dan A dipakai lagi');
  r.tebak('lancar');
  assert.equal(r.tolak('kancah'), 'Huruf L wajib dipakai');
  // Kata berantai: kata berikutnya diawali huruf terakhir kata sebelumnya
  for (let i = 0; i < 30; i++) {
    r = C.buatRonde(C.LEVEL[14]);
    const a = r.papan[0].jawab;
    r.tebak(a);
    r.lanjut();
    if (C.KATA[5].some((k) => k[0] === a.slice(-1))) assert.equal(r.papan[0].jawab[0], a.slice(-1));
    assert.equal(r.buka[0][0], r.papan[0].jawab[0]);
  }
  // Dua papan: satu tebakan dinilai di kedua papan, dan papan yang beres berhenti dinilai
  r = C.buatRonde(C.LEVEL[19]);
  const [p, q] = r.papan.map((x) => x.jawab);
  assert.notEqual(p, q);
  assert(!r.tebak(p).selesai);
  const h = r.tebak(q);
  assert(h.selesai && h.baris.nilai[0] === null);
  assert.equal(r.usai.hasil, 'win');
  assert.equal(r.usai.bintang, 3);
  // Teks bagikan: hanya kotak warna
  const teks = C.teksBagikan(r, 'Level 20');
  for (const k of [p, q]) assert(!teks.toLowerCase().includes(k), 'Hasil yang dibagikan tidak boleh memuat jawaban');
  assert(teks.includes('2/8') && teks.includes('\uD83D\uDFE9'.repeat(5)));
}

/* ---------- Kata harian ---------- */
{
  const muncul = new Set();
  for (let i = 0; i < 365; i++) muncul.add(C.kataHarian(new Date(2026, 0, 1 + i, 7)));
  assert.equal(muncul.size, 365, 'Tidak ada kata harian yang berulang dalam setahun');
  assert.equal(C.kataHarian(new Date(2026, 5, 3, 0, 1)), C.kataHarian(new Date(2026, 5, 3, 23, 59)), 'Satu hari satu kata');
}

/* ---------- Semua level bisa dituntaskan: 16 ronde acak tiap level, hanya memakai petunjuk yang tampak ---------- */

const ringkas = [];
C.LEVEL.forEach((lv, i) => {
  let menang = 0, skor = 0;
  const N = 16;
  for (let n = 0; n < N; n++) {
    Math.random = acakTetap(i * 100 + n);
    const r = C.buatRonde(lv, { battle: n % 4 === 3 }), ai = { level: n % 2 ? 'medium' : 'hard', rand: acakTetap(n + 7) };
    while (!r.usai) {
      r.lamaSoal = r.baris.length * 15;
      const kata = C.pikirkan(r, ai);
      assert(kata, 'Selalu ada kata yang boleh ditebak');
      assert.equal(r.tolak(kata), '');
      if (r.tebak(kata).selesai && !r.usai) r.lanjut();
    }
    if (r.usai.hasil === 'win') { menang++; skor += r.skor; }
  }
  assert(menang >= N * 0.85, 'Level ' + (i + 1) + ' hanya menang ' + menang + '/' + N);
  ringkas.push(String(i + 1).padStart(2) + ' ' + lv.name.padEnd(20) + menang + '/' + N + ' skor rata ' + Math.round(skor / menang));
});
if (process.argv.includes('--semua')) console.log(ringkas.join('\n'));
Math.random = acakAsli;

layar();
console.log('Tebak Kata: ' + [4, 5, 6, 7].map((n) => C.KATA[n].length).join('/') + ' jawaban, ' + C.DITERIMA.size + ' tebakan, 50 level lulus dalam ' + ((Date.now() - mulai) / 1000).toFixed(1) + ' detik.');

/* ---------- Layar di DOM tiruan ---------- */

function layar() {
  const gradien = { addColorStop(p, c) { assert(p >= 0 && p <= 1 && typeof c === 'string' && !c.includes('undefined'), 'Warna gradien'); } };
  const buatCtx = () => new Proxy({}, {
    get(simpan, nama) {
      if (nama in simpan) return simpan[nama];
      if (String(nama).startsWith('create')) return () => gradien;
      if (nama === 'measureText') return (t) => ({ width: String(t).length * 8 });
      return (...isi) => {
        for (const x of isi) if (typeof x === 'number') assert(Number.isFinite(x), 'Angka tidak sah di ctx.' + String(nama));
        if (nama === 'arc') assert(isi[2] >= 0, 'Jari-jari lingkaran');
      };
    },
    set(simpan, nama, nilai) { assert(nilai !== undefined, 'ctx.' + String(nama)); simpan[nama] = nilai; return true; },
  });
  let ukuran = { width: 760, height: 600, left: 0, top: 0 };
  const elemen = () => {
    const pendengar = {};
    return { width: 740, height: 600, style: { setProperty() {} }, dataset: {}, pendengar, append() {}, remove() {}, select() {}, closest: () => null, querySelector: () => null, getContext: buatCtx, addEventListener: (n, f) => { pendengar[n] = f; }, getBoundingClientRect: () => ukuran };
  };
  const pendengarDok = {};
  const dokumen = { createElement: elemen, addEventListener: (n, f) => { pendengarDok[n] = f; }, activeElement: null };
  let config, gerak, gambar, tombol, otak, usai = null, kanvas;
  const hud = {};
  const jendela = { Supis: { reducedMotion: false, randomFrom: acakTetap } };
  const paket = {}, Supis = jendela.Supis;
  new Function('window', read('js/config.js'))(jendela);
  const info = Supis.allGames.find((g) => g.id === 'tebak-kata');
  let dipakai = 'dasar';
  Supis.skins = { define: (id, data, preview) => { paket.data = data; paket.preview = preview; }, data: () => paket.data[dipakai] };
  const suara = read('js/sound.js');
  Supis.sound = { play(nama) { assert(new RegExp('\\b' + nama + '\\b').test(suara), 'Suara tidak dikenal: ' + nama); } };
  const simpanan = {};
  Supis.store = { get: (k, d) => (k in simpanan ? simpanan[k] : d), set: (k, v) => { simpanan[k] = v; } };
  Supis.formatTime = (n) => { assert(Number.isFinite(n)); return String(n); };
  Supis.el = elemen;
  Supis.canvas = () => { kanvas = elemen(); return { canvas: kanvas, ctx: buatCtx(), w: 740, h: 600, setSize(w, h) { this.w = w; this.h = h; }, toLogical: (e) => ({ x: e.x, y: e.y }) }; };
  const shell = { root: elemen(), stage: { parentElement: elemen() }, state: 'playing', level: 1, options: { mode: 'level' }, setHud(id, v) { assert(v !== undefined && !Number.isNaN(v), 'HUD ' + id); hud[id] = v; }, onKey: (f) => { tombol = f; }, loop: (u, g) => { gerak = u; gambar = g; }, bot: (f) => { otak = f; }, ready: () => config.onReady(), finish: (x) => { usai = x; } };
  Supis.mount = (c) => { config = c; return shell; };
  new Function('window', read('js/skins/tebak-kata.js'))(jendela);
  assert.deepEqual(Object.keys(paket.data), info.skins.map((s) => s.id), 'Skin harus cocok dengan config.js');
  for (const s of info.skins) for (let t = 0; t < 9; t++) paket.preview(buatCtx(), 160, 120, s.id, t * 0.6);

  class Pengamat { observe() {} }
  new Function('window', 'document', 'ResizeObserver', 'navigator', source)(jendela, dokumen, Pengamat, {});
  assert.equal(config.campaign.length, info.levels);
  let waktu = 0;
  const jalan = (detik, ai) => {
    for (let i = 0; i < detik * 30 && !usai; i++) {
      if (ai) otak(1 / 30, ai);
      gerak(1 / 30);
      if (i % 12 === 0) gambar(waktu += 0.4, 1);
    }
  };
  const cekUsai = () => {
    assert(usai && Number.isFinite(usai.score) && usai.title && usai.message, 'Ronde harus selesai');
    assert(!/undefined|NaN/.test(usai.title + usai.message));
  };
  Math.random = acakTetap(5);
  const ukuranUji = [[760, 600], [343, 590], [480, 590], [900, 420], [360, 190], [1240, 640]];
  ukuranUji.forEach(([w, h], i) => {
    ukuran = { width: w, height: h, left: 0, top: 0 };
    dipakai = info.skins[i % 4].id;
    for (const level of [((i % 5) + 1) * 10, i * 8 + 2]) {
      usai = null;
      shell.level = level;
      config.onStart({ reason: 'start', options: { mode: 'level' }, level });
      for (const k of ['KeyQ', 'Enter', 'Backspace', 'Digit1', 'Digit2', 'Digit3', 'Digit4']) assert(tombol(k, {}));
      pendengarDok.keydown({ code: 'KeyP', preventDefault() {}, stopPropagation() {} });
      tombol('Backspace', {});
      jalan(300, { level: ['easy', 'medium', 'hard'][i % 3], skill: 0.9, rand: acakTetap(i) });
      cekUsai();
    }
  });
  // Tanpa pemain: waktu habis berarti kalah, dan jawabannya dibuka
  usai = null;
  config.onStart({ reason: 'start', options: { mode: 'level' }, level: 7 });
  jalan(120);
  cekUsai();
  assert.equal(usai.result, 'lose');
  // Battle selalu memakai level, paling banyak dua kata
  usai = null;
  config.onStart({ reason: 'battle', options: { mode: 'harian' }, level: 15 });
  jalan(200, { level: 'hard', skill: 0.92, rand: acakTetap(9) });
  cekUsai();
  assert.equal(hud.words, '2/2');
  // Kata harian: tercatat sekali sehari dan tidak menuntaskan level
  for (const catat of [true, false]) {
    usai = null;
    config.onStart({ reason: 'start', options: { mode: 'harian' }, level: 1 });
    jalan(200, { level: 'hard', skill: 0.92, rand: acakTetap(3) });
    cekUsai();
    assert.notEqual(usai.result, 'win');
    assert.equal(usai.track, catat);
  }
  Math.random = acakAsli;
}
