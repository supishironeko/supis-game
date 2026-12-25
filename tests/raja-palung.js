/* Jalankan dengan node tests/raja-palung.js. Simulasi yang sama dengan game, tanpa DOM dan audio. */
'use strict';
const assert = require('node:assert/strict');
const { Sea, zones } = require('../js/games/raja-palung.js');
const dt = 1 / 60;
const random = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

function play(sea, frames, x = 0, y = 0) {
  for (let n = 0; n < frames; n++) sea.step(dt, x, y);
}

{
  const sea = new Sea(random(7));
  const h = sea.hero;
  sea.fish.length = 0;
  sea.spawn('hunter', h.x, h.y, 1);
  play(sea, 30);
  assert.equal(h.hearts, 3, 'selama peringatan pemangsa belum bisa menggigit');
  play(sea, 35);
  assert.equal(h.hearts, 2, 'sentuhan pertama merusak');
  sea.hurt();
  assert.equal(h.hearts, 2, 'perlindungan sementara sesudah digigit');
  play(sea, 3600);
  assert.equal(h.hearts, 0, 'berdiam diri mengakhiri ronde');
  const last = sea.score;
  play(sea, 30);
  assert.equal(sea.score, last, 'skor berhenti saat mati');
}

{
  const sea = new Sea(random(4));
  const h = sea.hero;
  sea.dash(1, 0);
  play(sea, 6, 1, 0);
  assert.ok(h.x > 270 && h.shield > 0 && h.wait > 0);
  sea.dash(-1, 0);
  assert.ok(h.vx > 0, 'tombol lesat tidak bisa dipakai saat mengisi');
  sea.enter(1);
  sea.bite({ kind: 'prey' });
  assert.equal(sea.progress, 0, 'ikan biasa tidak menyelesaikan misi emas');
  sea.bite({ kind: 'gold' });
  assert.equal(sea.progress, 1);
  assert.equal(sea.combo, 2);
  sea.enter(3);
  sea.bite({ kind: 'gold' });
  assert.equal(sea.progress, 0, 'hanya hiu yang menghitung misi lava');
  sea.enter(4);
  sea.fish.length = 0;
  sea.spawn('shark', h.x - 125, h.y, -1);
  sea.hazards.push({ x: h.x, y: h.y, vent: false }, { x: h.x + 175, y: h.y, vent: true, timer: 1 });
  sea.dash(0, 0);
  assert.equal(sea.hazards.length, 1, 'aum hanya menetralkan bahaya dalam jangkauan');
  play(sea, 12);
  assert.equal(sea.progress, 1, 'aum menyedot hiu');
}

for (const level of [2, 3]) {
  const sea = new Sea(random(42));
  sea.enter(level);
  play(sea, 120);
  assert.equal(sea.hazards.length, 1);
  assert.equal(sea.hazards[0].vent, level === 3);
  assert.ok(sea.hazards[0].timer > 1);
  assert.equal(sea.hero.hearts, 3);
  play(sea, 95);
  assert.equal(sea.hero.hearts, 2, 'bahaya aktif tepat setelah peringatan');
}

// Main dari ikan terkecil, mengincar sasaran terdekat delapan frame sekali.
// Tanpa memindahkan karakter, menyentuh nyawa, atau melompati fase.
for (let seed = 0; seed < 50; seed++) {
  const sea = new Sea(random(seed));
  const h = sea.hero;
  let x = 0, y = 0, last = 0, lastSize = h.r;
  for (let i = 0; i < 60 * 90 && h.hearts && !sea.wave; i++) {
    if (i % 8 === 0) {
      const distance = f => Math.hypot(f.x - h.x, f.y - h.y);
      const allowed = f => f.kind !== 'hunter' && f.x >= 0 && f.x <= 480 && (!sea.hunt.target || f.kind === sea.hunt.target);
      const prey = sea.fish.filter(allowed).sort((a, b) => distance(a) - distance(b))[0];
      x = (prey ? prey.x + 0.12 * prey.speed * prey.dir : 240) - h.x;
      y = (prey ? prey.y : 330) - h.y;
      const hunter = sea.fish.some(f => f.kind === 'hunter' && f.warning <= 0 && distance(f) < h.r + f.r + 27);
      const danger = sea.hazards.some(d => d.timer < 0.3 && Math.hypot(h.x - d.x, d.vent ? 0 : h.y - d.y) < d.r + h.r + 16);
      if ((hunter || danger) && !h.shield) sea.dash(x, y);
    }
    sea.step(dt, x, y);
    assert.ok(h.r >= lastSize && sea.score >= last && h.x >= 0 && h.x <= 480 && h.y >= 0 && h.y <= 680);
    lastSize = h.r;
    last = sea.score;
  }
  assert.equal(sea.level, zones.length - 1, 'wujud monster, seed ' + seed);
  assert.ok(sea.score > 3000);
}
console.log('Raja Palung OK · tabrakan, misi, kombo, ranjau, lava, lesat, aum, akhir ronde, 50 simulasi sampai monster');
