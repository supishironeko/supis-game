/* node tests/dek-naga.js
   Uji Dek Naga tanpa Chrome: aturan kombo, Sambung, jimat, niat penjaga, dan 50 level.
   Tiap level dimainkan pemain tiruan yang wajar (hanya melihat yang terlihat pemain): semuanya harus bisa dituntaskan,
   lamanya masuk akal, dan pemain asal-asalan harus jauh lebih sulit menang di babak akhir. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const started = Date.now();

/* ---------- Muat aturan ---------- */

function randomFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const source = read('js/games/dek-naga.js');
const rules = source.split('  /* ---------- Antarmuka ---------- */')[0];
assert(rules.length < source.length, 'Pemisah Antarmuka tidak ditemukan');
let random = randomFrom(1);
const FakeMath = {};
for (const name of Object.getOwnPropertyNames(Math)) FakeMath[name] = Math[name];
FakeMath.random = () => random();
// new Function jauh lebih cepat daripada vm untuk ribuan duel.
const game = new Function('Math', rules.replace('(function () {', 'return (function () {') +
  '\nreturn { WARNA, NYAWA, ENERGI, KOMBO, UKIRAN, JIMAT, SIFAT, BABAK, campaign, baruDi, buatDuel, rinci, saranSerang, saranJimat, putuskan }; })()')(FakeMath);
const { KOMBO, JIMAT, UKIRAN, NYAWA, campaign, buatDuel, rinci } = game;

/* ---------- Kombo dan hitungan ---------- */

const ctx = (extra) => Object.assign({ jimat: {}, kebal: null, lemah: null, batu: false, wajah: false, komboLalu: -1, napas: false, kitab: {}, bonus: {}, bonusKali: 0 }, extra);
let id = 0;
const cards = (text) => text.split(' ').map((item) => ({ id: id++, w: 'ABCD'.indexOf(item[0]), n: Number(item[1]), u: item.slice(2), kunci: 0 }));
const play = (text, extra, rest) => rinci(cards(text), ctx(extra), rest || 0);
const jimat = (...ids) => ({ jimat: Object.fromEntries(ids.map((item) => [item, 1])) });

for (const [text, name] of [
  ['A7', 'cakar'], ['A7 B7', 'pasang'], ['A7 B7 C4 D4', 'sayap'], ['A3 B4 C5 D6', 'riak'], ['A7 B7 C7', 'taring'], ['A3 B4 C5 D6 A7', 'arus'],
  ['B2 B4 B5 B7 B9', 'rona'], ['A8 B8 C8 D5 A5', 'sarang'], ['A9 B9 C9 D9', 'empat'], ['A5 A6 A7 A8 A9', 'purba'], ['A9 B9 C9 D9 A1cermin', 'mahkota'],
]) assert.equal(KOMBO[play(text).kombo].id, name, text);

const full = play('A5 A6 A7 A8 A9');
assert.equal(full.penuh, 4);
assert.deepEqual(full.sambungan, [2, 2, 2, 2], 'urut dan sewarna memberi Sambung ganda');
assert.equal(full.total, (100 + 35) * (8 + 8));
assert.equal(play('A1 B9').penuh, 0, 'beda warna dan angka tidak tersambung');
// Urutan disusun otomatis: 7-7 lalu 8 tersambung semua walau dipilih acak.
assert.equal(play('A7 C8 B7').penuh, 2);
// Langkah animasi harus berakhir di angka yang sama.
for (let i = 0; i < 400; i++) {
  random = randomFrom(900 + i);
  const pick = (n) => Math.floor(random() * n);
  const hand = Array.from({ length: 1 + pick(5) }, () => ({ id: id++, w: pick(4), n: 1 + pick(9), u: ['', '', '', 'bara', 'kilat', 'pelangi', 'permata', 'cermin'][pick(8)], kunci: 0 }));
  const owned = Object.keys(JIMAT).filter(() => random() < 0.25);
  const bonus = { tambur: owned.includes('tambur') ? 3 : 0 };
  const result = rinci(hand, ctx({ jimat: Object.fromEntries(owned.map((item) => [item, 1])), kebal: pick(6) < 4 ? 1 : null, batu: pick(3) === 0, wajah: true, komboLalu: pick(11), napas: pick(2) === 0, kitab: { 1: 2, 6: 1 }, bonus, bonusKali: bonus.tambur }), 8 - hand.length);
  assert(Number.isSafeInteger(result.total) && result.total > 0);
  const last = result.langkah[result.langkah.length - 1];
  assert.equal(result.total, Math.max(1, Math.round(last.tenaga * last.kali)), 'langkah terakhir harus sama dengan hasil');
  assert.equal(result.urut.length, hand.length);
}

/* ---------- Tiap jimat dan ukiran benar-benar berpengaruh ---------- */

const gain = (text, item, rest, extra) => play(text, Object.assign(jimat(item), extra), rest).total / play(text, extra, rest).total;
for (const [item, text, rest] of [
  ['api', 'A2 A5 B5'], ['air', 'B2 B5 A5'], ['rimba', 'C2 C5 A5'], ['surya', 'D2 D5 A5'], ['kembar', 'A5 B5'], ['tali', 'A3 B4 C5 D6'], ['kain', 'B2 B4 B5 B7 B9'], ['sisik', 'A5 A6'], ['telur', 'A2 B2'],
  ['puncak', 'A8 B9'], ['gema', 'A9 B9'], ['gerhana', 'A1 B3 C5 D7 A9'], ['empat', 'A1 A4 A6 A8'], ['senja', 'A1 D3 A5 D7 A9'], ['laut', 'B1 C3 B5 C7 B9'], ['ganjil', 'A3 B3'], ['genap', 'A4 B4'],
  ['kawah', 'A4'], ['badai', 'A5 A6 A7 A8 A9'], ['simpan', 'A4', 7], ['kaca', 'A4'], ['dua', 'A9 A8'],
]) assert(gain(text, item, rest) > 1.02, 'jimat ' + item + ' tidak berpengaruh');
assert(play('A5 B5', Object.assign(jimat('jantung'), { napas: true })).total > play('A5 B5', { napas: true }).total);
assert(play('A5 B5', Object.assign(jimat('kitab'), { kitab: { 1: 2 } })).total > play('A5 B5').total);
for (const item of Object.keys(UKIRAN)) assert(play('A3 B7 C5' + item).total > play('A3 B7 C5').total, 'ukiran ' + item);
assert.equal(play('A5 A6', { kebal: 0 }).tenaga, play('A5 A6').tenaga - 11, 'warna kebal tidak memberi Tenaga');
assert(play('A5 A6', { lemah: 0 }).total > play('A5 A6').total);
assert.equal(play('A1 B9', { batu: true }).total, Math.round(play('A1 B9').total / 2));

/* ---------- Aksi duel ---------- */

{
  random = randomFrom(5);
  const duel = buatDuel(campaign[0]);
  duel.mulai();
  assert.equal(duel.tangan.length, 8);
  assert.equal(duel.fase, 'pilih');
  const ids = duel.tangan.slice(0, 3).map((kartu) => kartu.id);
  const sum = duel.tangan.slice(0, 3).reduce((total, kartu) => total + kartu.n, 0);
  assert.equal(duel.ramal(ids).total, rinci(duel.tangan.slice(0, 3), duel.ctx(), 5).total);
  assert.equal(duel.buangKartu(ids).baru.length, 3);
  assert.equal(duel.buang, 2);
  assert.equal(duel.napasNaga(), null, 'Napas butuh Energi');
  assert.equal(duel.buangKartu(ids), null, 'kartu yang sudah dibuang tidak bisa dipakai');
  const blocked = duel.tangan.slice(0, 4).map((kartu) => kartu.id);
  const shield = duel.nilaiTahan(blocked);
  duel.tahan(blocked);
  assert.equal(duel.perisai, shield);
  assert.equal(duel.serang(blocked), null, 'tidak bisa menyerang dua kali');
  const before = duel.nyawa;
  const events = duel.giliranMusuh();
  assert.equal(events[events.length - 1].jenis, 'giliran');
  assert(duel.nyawa === before, 'perisai menahan serangan pertama');
  assert.equal(duel.tangan.length, 8);
  assert(sum > 0);
  // Kartu tidak pernah hilang atau dobel.
  const all = [...duel.tangan, ...duel.dek, ...duel.bekas].map((kartu) => kartu.id);
  assert.equal(new Set(all).size, 36);
  assert.equal(all.length, 36);
}

/* ---------- 50 level ---------- */

assert.equal(campaign.length, 50);
assert.equal(new Set(campaign.map((level) => level.name)).size, 50, 'nama level harus unik');
assert.equal(new Set(campaign.map((level) => level.goal)).size, 50, 'tujuan level harus unik');
campaign.forEach((level, index) => {
  assert.equal(level.level, index + 1);
  assert.equal(level.bos, Boolean(level.sifat.bos), 'bos hanya di akhir babak');
  assert.equal(level.bos, level.level % 10 === 0);
  assert(level.nyawa > 0 && level.serang > 0 && level.patokan >= 8);
  assert(level.jimat.length >= 1 && level.jimat.every((at, i) => !i || at <= level.jimat[i - 1]));
});
assert.equal(new Set(campaign.filter((level) => level.bos).map((level) => level.sifat.bos)).size, 5, 'sifat bos harus berbeda');
assert(campaign.filter((level) => game.baruDi(level.level).jimat.length + game.baruDi(level.level).ukiran.length).length >= 20, 'hal baru dibagikan bertahap');

function run(level, skill, seed) {
  random = randomFrom(seed);
  const mind = randomFrom(seed + 77);
  const duel = buatDuel(campaign[level - 1]);
  duel.mulai();
  let steps = 0;
  let last = 0;
  while (duel.fase !== 'tamat') {
    assert((steps += 1) < 700, 'duel level ' + level + ' tidak pernah selesai');
    if (duel.fase === 'jimat') {
      assert(duel.tawaran.length === 3 && new Set(duel.tawaran).size === 3);
      assert(duel.tawaran.every((item) => !duel.jimat[item] && JIMAT[item].dari <= level));
      duel.ambilJimat(game.saranJimat(duel, skill, mind));
    } else if (duel.fase === 'musuh') duel.giliranMusuh();
    else {
      const { aksi, ids } = game.putuskan(duel, skill, mind);
      const done = { serang: () => duel.serang(ids), tahan: () => duel.tahan(ids), buang: () => duel.buangKartu(ids), napas: () => duel.napasNaga() }[aksi]();
      assert(done, 'aksi ' + aksi + ' ditolak');
    }
    assert(duel.energi >= 0 && duel.energi <= game.ENERGI && duel.nyawa >= 0 && duel.nyawa <= NYAWA && duel.tangan.length <= 8);
    assert(duel.musuh.niat.nilai >= 0);
    if (duel.fase !== 'tamat') last = duel.skor();
  }
  assert(Number.isInteger(duel.skor()) && duel.skor() >= 0);
  if (duel.menang) assert(duel.skor() > last);
  return duel;
}

const TRIES = 5;
const report = [];
let turns = 0;
let scores = [];
for (let level = 1; level <= 50; level++) {
  const wins = [];
  for (let i = 0; i < TRIES; i++) {
    const duel = run(level, 0.9, level * 1000 + i);
    if (duel.menang) wins.push(duel);
  }
  const mean = wins.reduce((sum, duel) => sum + duel.giliran, 0) / wins.length;
  report.push({ level, wins: wins.length, mean, stars: Math.max(...wins.map((duel) => duel.bintang)) });
  assert(wins.length >= TRIES / 2, 'Level ' + level + ' terlalu berat: menang ' + wins.length + '/' + TRIES);
  assert(mean >= 5 && mean <= 17, 'Level ' + level + ' lamanya tidak wajar: ' + mean.toFixed(1) + ' giliran');
  turns += mean;
  scores.push(...wins.map((duel) => duel.skor()));
}
const threeStars = report.filter((row) => row.stars === 3).length;
assert(threeStars >= 45, 'bintang tiga harus bisa diraih, baru ' + threeStars + ' level');

const { gold } = (() => {
  // Draf hanya terdaftar di halaman gamenya sendiri.
  const box = { window: {}, location: { pathname: '/games/dek-naga.html' } };
  vm.runInNewContext(read('js/config.js'), box);
  return box.window.Supis.games.find((item) => item.id === 'dek-naga');
})();
const golds = scores.map((score) => Math.min(gold.max, Math.floor(score / gold.per)));
const meanGold = golds.reduce((sum, value) => sum + value, 0) / golds.length;
assert(meanGold >= 15 && meanGold <= 30 && Math.min(...golds) >= 12, 'gold rata-rata ' + meanGold.toFixed(1));

/** Persen menang pemain dengan kemahiran tertentu. */
const rate = (levels, skill) => {
  let won = 0;
  for (const level of levels) for (let i = 0; i < 4; i++) won += run(level, skill, level * 77 + i).menang ? 1 : 0;
  return Math.round((won / levels.length / 4) * 100);
};
const beginner = rate([1, 2, 3, 4, 5, 6], 0.5);
const careless = rate([41, 43, 45, 47, 49, 50], 0.2);
assert(beginner >= 75, 'pemula harus nyaman di awal, menang ' + beginner + '%');
assert(careless <= 50, 'babak akhir harus menuntut strategi, asal main menang ' + careless + '%');

/* ---------- Skin, adegan, dan halaman ---------- */

{
  const defined = {};
  const paint = new Proxy({}, { get: (target, key) => (key in target ? target[key] : (key === 'createLinearGradient' || key === 'createRadialGradient') ? () => ({ addColorStop() {} }) : key === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (target, key, value) => { target[key] = value; return true; } });
  class Path2D {}
  const box = { window: { Supis: { skins: { define: (game, data, preview) => Object.assign(defined, { game, data, preview }) }, scenes: { kit: { WIDE: '', at: () => '', buttons: () => '' }, define: (game, scene) => { defined.scene = scene; } } } }, Path2D, Math };
  vm.runInNewContext(read('js/skins/dek-naga.js'), box);
  vm.runInNewContext(read('js/scenes/dek-naga.js'), box);
  assert.deepEqual(Object.keys(defined.data), ['dasar', 'perak', 'safir', 'mahkota']);
  for (const skin of Object.keys(defined.data)) for (const time of [0, 1.7, 9]) defined.preview(paint, 160, 120, skin, time);
  const symbols = read('js/skins/dek-naga.js');
  for (const item of [...Object.keys(JIMAT), ...Object.keys(UKIRAN)]) assert(new RegExp('^    ' + item + ': \\{', 'm').test(symbols), 'lambang ' + item);
  assert(defined.scene.screen().includes('<path') && defined.scene.panel.includes('<rect'));
}
const page = read('games/dek-naga.html');
assert(!/\bISI\b/.test(page), 'petunjuk masih berisi ISI');
for (const file of ['games/dek-naga.html', 'js/games/dek-naga.js', 'js/skins/dek-naga.js', 'js/scenes/dek-naga.js', 'css/games/dek-naga.css']) assert(!/[\u2013\u2014]/.test(read(file)), 'tanda pisah panjang di ' + file);

console.log('Dek Naga lulus: 50 level tuntas, rata-rata ' + (turns / 50).toFixed(1) + ' giliran, 3 bintang di ' + threeStars + ' level, gold rata-rata ' + meanGold.toFixed(1) +
  ', menang ' + Math.round((report.reduce((sum, row) => sum + row.wins, 0) / 50 / TRIES) * 100) + '% (wajar), ' + beginner + '% (pemula, awal), ' + careless + '% (asal, akhir). ' + ((Date.now() - started) / 1000).toFixed(1) + ' detik.');
