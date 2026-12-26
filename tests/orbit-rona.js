/* node tests/orbit-rona.js
   Jalankan aturan yang sama dengan arena dalam VM tanpa DOM, tanpa melompati
   tumbukan, mengedit keadaan permainan, atau memasang pengait di situs. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../js/games/orbit-rona.js'), 'utf8');
const logic = source.split('  /* ---------- Antarmuka')[0];
const { campaign, track, makeRound, X, Y } = vm.runInNewContext(logic + 'return {campaign, track, makeRound, X, Y}; })()');
assert.equal(campaign.length, 50);
assert.equal(new Set(campaign.map(l => l.name)).size, 50);
assert.equal(new Set(campaign.map(l => l.goal)).size, 50);

const angleOf = b => Math.atan2(b.y - Y, b.x - X);

// Bot sederhana. Pilih pasangan yang terlihat lebih dulu, lalu tunggal.
// Cuma membidik warna yang terlihat, termasuk ketika ada kabut.
function choose(r, color) {
  let best = { weight: -1 };
  for (const b of r.chain) {
    const angle = angleOf(b);
    const aim = r.aim(angle);
    if (aim.hit < 0) continue;
    const t = r.chain[aim.hit];
    if (r.hidden(t)) continue;
    let weight = 0;
    if (t.color === color || color === -1) {
      weight = 1;
      for (const j of [aim.hit - 1, aim.hit + 1]) {
        const n = r.chain[j];
        if (n && !r.hidden(n) && n.color === t.color) weight += 2;
      }
      if (t.nova) weight += 1;
    }
    if (weight > best.weight) best = { weight, angle };
  }
  return best;
}

function run(level, delay) {
  let end;
  let sawFever = false;
  const r = makeRound(level, (name, data) => {
    if (name === 'end') {
      assert(!end);
      end = data;
    }
    if (name === 'burst' && data.fever) sawFever = true;
    if (name === 'spark') assert(Number.isFinite(data.x) && Number.isFinite(data.y));
  });
  for (let step = 0; !r.done && step < 180 * 60; step++) {
    if (delay && step % delay === 0) {
      const first = choose(r, r.current), second = choose(r, r.next);
      const aim = second.weight > first.weight && r.swap() ? second : first;
      if (aim.weight >= 0) r.fire(aim.angle);
    }
    r.update(1 / 60);
    assert(!r.chain.length || r.chain.every(b => Number.isFinite(b.x) && Number.isFinite(b.y)));
  }
  assert(end, level.name);
  assert(Number.isSafeInteger(r.score) && r.score >= 0);
  return { ...end, level: level.level, shots: r.fired, time: Math.ceil(r.time), score: r.score, chains: r.reactions, best: r.best, sawFever };
}

/** Menembak asal secepatnya sampai kalah. Bola yang masuk pada frame terakhir pun harus sudah punya tempat. */
function spray(level, seed) {
  const r = makeRound(level, () => {});
  for (let step = 0; !r.done && step < 180 * 60; step++) {
    if (step % 8 === 0) r.fire((step * 0.37 + seed) % (Math.PI * 2));
    r.update(1 / 60);
  }
  assert(r.done && r.chain.every(b => Number.isFinite(b.x) && Number.isFinite(b.y)), level.name + ': letak bola saat ronde berakhir');
}

const tracks = new Set();
const results = [];
for (const level of campaign) {
  const route = track(level);
  assert(route.length > 900);
  tracks.add(JSON.stringify(route.points[60]));
  for (const { x, y } of route.points) {
    assert(x >= 30 && y >= 80 && x <= 450 && y <= 600);
    assert(Math.hypot(x - X, y - Y) > 95);
  }
  const idle = run(level, 0);
  assert.equal(idle.win, false);
  // Mengubah jeda bidik mengubah sudut tembak, isi antrean, dan posisi kabut.
  const normal = run(level, 51);
  assert(normal.win, level.name);
  let best = normal;
  for (const delay of [52, 62, 43]) {
    if (best.stars === 3) break;
    const attempt = run(level, delay);
    if (attempt.stars > best.stars) best = attempt;
  }
  for (let seed = 0; seed < 6; seed++) spray(level, seed);
  results.push(best);
}
assert.equal(tracks.size, 50);
if (process.argv.includes('--details')) console.table(results);
const won = results.filter(r => r.win);
assert.equal(won.length, 50, JSON.stringify(results.filter(r => !r.win)));
assert.equal(results.filter(r => r.stars === 3).length, 50, JSON.stringify(results.filter(r => r.stars !== 3)));
assert(results.some(r => r.sawFever), 'Demam Orbit harus aktif saat kombo/reaksi tinggi');
console.log('Orbit Rona:', won.length, 'level tuntas,', results.filter(r => r.stars === 3).length, 'dengan tiga bintang,', results.filter(r => r.sawFever).length, 'level memicu Demam Orbit. 50 uji tanpa input juga lolos.');
