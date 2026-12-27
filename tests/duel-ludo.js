/* node tests/duel-ludo.js
   Dua papan independen. Jaringan hanya meneruskan slot terakhir tiap giliran. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
const context = { window: { matchMedia: () => ({ matches: false }) } };
vm.runInNewContext(read('core.js'), context);
const { randomFrom } = context.window.Supis;
const source = read('games/ludo-raja.js').split('  /* ---------- Antarmuka ---------- */')[0];
const createDuel = vm.runInNewContext(source + '\nreturn createDuel; })()');

// Tentukan mata dadu untuk menguji aturan khusus secara terpisah.
function controlled(...rolls) {
  const net = { active: true, first: true, publish() {} };
  return createDuel({ net, seed: 1, fast: true, dice: () => (rolls.shift() - 0.5) / 6 });
}

{
  const game = controlled(1, 6, 3);
  assert(game.players.every((p) => p.tokens.length === 4 && p.tokens.every((t) => t.steps === -1) && !p.cards.length));
  assert(game.startRoll());
  assert.equal(game.currentPlayer().seat, 2, 'Angka 1 tidak bisa keluar dari kandang');
  assert.equal(game.startRoll(), false, 'Pemain tidak boleh melempar untuk teman');
  for (const packet of [{ seed: 1, turn: 0, actions: 'r0' }, { seed: 1, turn: 1, actions: 'r9' },
    { seed: 2, turn: 1, actions: 'r' }, { seed: 1, turn: 2, actions: 'r' }]) game.receive(packet);
  for (let i = 0; i < 50; i++) game.update(1);
  assert.equal(game.totalTurns, 1, 'Tanpa aksi sah dari teman, tidak ada bot yang mengambil alih');
  game.receive({ seed: 1, turn: 1, actions: 'r', dieValue: 1 });
  game.update(1);
  assert.equal(game.dieValue, 6, 'Dadu selalu dihitung dari benih, bukan isi paket');
  assert.equal(game.commitMove(1), false, 'Tidak boleh menjalankan bidak teman');
  assert.equal(game.confirmSelectedMove(), false);
  game.receive({ seed: 1, turn: 1, actions: 'r2' });
  game.update(1);
  assert.equal(game.players[1].tokens[2].steps, 0);
  game.receive({ seed: 1, turn: 1, actions: 'r2r3' });
  game.update(1);
  game.update(1);
  assert.equal(game.totalTurns, 3);
  assert.equal(game.phase, 'choose');
  assert.equal(game.players[1].tokens[3].steps, -1, 'Menolak langkah lawan yang tidak sah');
  game.receive({ seed: 1, turn: 1, actions: 'r2r2' });
  game.update(1);
  assert.equal(game.players[1].tokens[2].steps, 3, 'Paket benar berikutnya masih bisa diproses');
}
{
  const game = controlled(6, 6, 6);
  for (let t = 0; t < 2; t++) {
    assert(game.startRoll());
    assert(game.commitMove(t));
  }
  assert(game.startRoll());
  assert.equal(game.currentPlayer().seat, 2, 'Enam ketiga mengakhiri giliran');
  assert.equal(game.players[0].tokens[2].steps, -1);
}
{
  const game = controlled(3, 1, 2);
  const [blue, green] = game.players;
  blue.tokens[0].steps = 2;
  green.tokens[0].steps = 31;
  assert(game.startRoll());
  assert(game.commitMove(0));
  assert.equal(green.tokens[0].steps, -1, 'Pukul mengembalikan bidak lawan');
  assert.equal(blue.cards.length, 0, 'Tidak ada hadiah kartu');
  blue.tokens[0].steps = 55;
  assert(game.startRoll(), 'Bonus pukul');
  assert(game.commitMove(0));
  assert.equal(blue.finished, 1);
  blue.tokens[1].steps = 55;
  assert(game.startRoll(), 'Bonus finis');
  assert.equal(blue.tokens[1].steps, 55, 'Angka harus pas untuk finis');
  assert.equal(game.currentPlayer().seat, 2);
}

// Animasi berjalan di kedua perangkat dengan kecepatan berbeda. Sesekali kirim
// paket duplikat dan usang. Satu rangkaian lempar/pilih/bonus bisa tiba sekaligus.
const winners = new Set();
for (let seed = 10; seed < 20; seed++) {
  const slots = [];
  const results = [[], []];
  const peers = [0, 1].map((i) => createDuel({
    seed, dice: randomFrom(seed),
    net: { active: true, first: i === 0, publish: (packet) => { slots[i] = packet; } },
  }, (event, data) => { if (event === 'end') results[i].push(data.result); }));
  const pick = randomFrom(seed + 123);
  for (let frame = 0; frame < 30000 && !peers.every((p) => p.done); frame++) {
    for (const [i, game] of peers.entries()) {
      if (frame % 13 === 0 && slots[1 - i]) game.receive(slots[1 - i]);
      game.update(i === 0 ? 0.16 : 0.25);
      if (game.currentPlayer().seat !== game.localSeat) continue;
      if (game.phase === 'await_roll') game.startRoll();
      if (game.phase === 'choose') game.commitMove(game.legalMoves[Math.floor(pick() * game.legalMoves.length)].tokenId);
    }
  }
  const [a, b] = peers;
  assert(a.done && b.done, 'Kedua pemain harus mencapai hasil akhir, benih ' + seed);
  assert.equal(a.winnerSeat, b.winnerSeat);
  assert.equal(a.totalTurns, b.totalTurns);
  assert.deepEqual(a.players.map((p) => p.tokens), b.players.map((p) => p.tokens));
  assert.deepEqual(results, a.winnerSeat === 0 ? [['win'], ['lose']] : [['lose'], ['win']]);
  assert.equal(a.currentPlayer().finished, 4);
  winners.add(a.winnerSeat);
}
assert.equal(winners.size, 2, 'Biru dan hijau sama-sama bisa menang');

for (const skill of ['easy', 'medium', 'hard']) {
  const game = createDuel({ net: { active: false }, skill, seed: 2, dice: randomFrom(2) });
  for (let tick = 0; tick < 10000 && !game.done; tick++) {
    game.update(0.3);
    if (game.currentPlayer().seat !== 0) continue;
    if (game.phase === 'await_roll') game.startRoll();
    if (game.phase === 'choose') game.confirmSelectedMove();
  }
  assert(game.done && game.currentPlayer().finished === 4, 'Duel harus tuntas melawan AI ' + skill);
  assert(game.players[1].trait !== 'player' && game.dieCallsBySeat[2] > 0);
}
console.log('Duel Ludo OK: aturan klasik, 10 partai jaringan hingga finis, AI mudah/sedang/sulit.');
