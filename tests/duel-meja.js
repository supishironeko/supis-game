// node tests/duel-meja.js
// Simulasi berpasangan. Hanya kursi pertama yang boleh menghitung fisika dan menentukan pemenang.
'use strict';
const assert = require('node:assert/strict');
const tenis = require('../js/games/tenis-meja');
const hoki = require('../js/games/hoki-neon');
const seed = 12345;
const random = () => .88;
const shot = { x: .3, top: .2, side: -.12, power: .4 };
const copy = data => JSON.parse(JSON.stringify(data));

function pair(game) {
  return [true, false].map(first => game.duelMatch({ seed }, { active: true, first }));
}
function sync(game, host, guest) {
  const final = host.phase === 'end';
  host.peer.events.push(...host.events.splice(0));
  const msg = copy(game.snapshot(host));
  if (final) assert.ok(JSON.stringify(msg).length < 8192);
  game.receive(guest, msg, final);
  assert.equal(guest.peer.frame, msg.frame);
  assert.deepEqual([guest.us, guest.them], [host.them, host.us]);
  assert.equal(guest.phase, ({ serve: 'toss', toss: 'serve' })[host.phase] || host.phase);
  assert.equal(guest.score + host.score + guest.stars + host.stars, 0);
  const count = guest.events.length;
  game.receive(guest, msg, final);
  assert.equal(guest.events.length, count, 'paket kembar tidak menghasilkan kejadian tambahan');
  guest.events.length = 0;
  return msg;
}

for (const active of ['us', 'them']) {
  const [host, guest] = pair(tenis);
  const send = msg => tenis.receive(host, msg, false, random);
  const start = sync(tenis, host, guest);
  send({ seed, frame: start.frame, input: shot });
  assert.equal(host.phase, 'serve', 'teman tidak bisa mencuri servis');
  let rallies = 0;
  for (let step = 0; host.phase !== 'end' && step < 3600; step++) {
    if (host.phase === 'serve') tenis.swing(host, shot, random);
    else if (host.phase === 'toss') {
      // Tidak ada AI yang boleh mengambil alih servis pemain kedua.
      for (let i = 0; i < 360; i++) tenis.advance(host, 1 / 240, random);
      assert.equal(host.phase, 'toss');
      const serve = { seed, frame: guest.peer.frame, input: shot };
      send({ ...serve, seed: seed + 1 });
      send({ ...serve, frame: start.frame });
      send({ ...serve, input: { ...shot, x: NaN } });
      assert.equal(host.phase, 'toss');
      send(serve);
      assert.equal(host.phase, 'rally');
      assert.equal(host.ball.by, 'them');
    } else if (host.phase === 'rally' && host.ball.by !== active &&
      host.ball.bounced && tenis.untilIdeal(host) <= 0) {
      if (active === 'us') tenis.swing(host, shot, random);
      else {
        const packet = { seed, frame: guest.peer.frame, input: shot };
        // Pukulan yang terlambat 50 ms merujuk gambar yang memang sempat dilihat.
        for (let i = 0; i < 12; i++) tenis.advance(host, 1 / 240, random);
        send(packet);
        send(packet);
      }
      assert.equal(host.ball.by, active);
      assert.equal(host.rally, 2);
      rallies++;
    }
    for (let i = 0; i < 8; i++) tenis.advance(host, 1 / 240, random);
    sync(tenis, host, guest);
    assert.equal(host.ball.z, -guest.ball.z);
    assert.equal(host.ball.x, -guest.ball.x);
    assert.equal(host.ball.side, -guest.ball.side);
  }
  assert.ok(rallies >= 5);
  assert.equal(host.phase, 'end');
  assert.equal(host[active], 11);
  assert.equal(host.us + host.them, 11);
}

{
  const [host, guest] = pair(tenis);
  host.us = host.them = 10;
  for (const side of ['us', 'them', 'us', 'them', 'us', 'us']) {
    tenis.setup(host);
    assert.equal(host.server, (host.us + host.them) % 2 ? 'them' : 'us');
    host.phase = 'rally';
    tenis.award(host, side, 'Bola masuk');
    assert.equal(host.outcome.last, host.us === 14, '13-12 belum cukup untuk menang');
    if (host.outcome.last) tenis.advance(host, 1.6, random);
    sync(tenis, host, guest);
  }
  assert.equal(guest.phase, 'end');
  assert.deepEqual([guest.us, guest.them], [12, 14]);
}
console.log('Tenis Meja dua sisi lulus untuk servis, reli, paket terlambat, kemenangan kedua sisi dan deuce.');

const idle = { x: .48, z: .8, v: 3.4 };
for (const active of ['us', 'them']) {
  const [host, guest] = pair(hoki);
  hoki.receive(host, { seed, input: { x: NaN, z: 0, v: 0 } });
  hoki.receive(host, { seed: seed + 1, input: idle });
  assert.equal(host.peer.ready, undefined);
  const original = sync(hoki, host, guest);
  host.play = hoki.TIME;
  let strikes = 0;
  for (let tick = 0; host.phase !== 'end' && tick < 2400; tick++) {
    // Pemain aktif mundur lalu menyerang saat keping kembali ke sisinya.
    const puck = host.pucks[0];
    const own = (active === 'us' ? 1 : -1) * puck.z;
    const want = { x: 0, z: !puck.out && own > .1 ? .05 : .72, v: 3.4 };
    hoki.receive(host, { seed, input: active === 'them' ? want : idle });
    for (let i = 0; i < 16; i++) hoki.step(host, 1 / 480, active === 'us' ? want : idle, () => .5);
    if (host.events.some(e => e.type === 'hit' && e.by === active)) strikes++;
    sync(hoki, host, guest);
    assert.equal(guest.mallets.us.x, -host.mallets.them.x);
    assert.equal(guest.mallets.us.z, -host.mallets.them.z);
    assert.equal(guest.pucks[0].z, -puck.z);
    assert.equal(host.gold, false);
    const frame = guest.peer.frame;
    hoki.receive(guest, original);
    assert.equal(guest.peer.frame, frame);
  }
  assert.ok(strikes);
  assert.equal(host.phase, 'end');
  assert.equal(host[active], 5);
  assert.ok(Math.min(host.us, host.them) < 5);
}
console.log('Hoki Neon dua sisi lulus untuk kendali kedua pemukul, pantulan, paket lama dan lima gol.');

for (const skill of ['easy', 'medium', 'hard']) {
  const t = tenis.duelMatch({ skill, seed }, { active: false });
  const h = hoki.duelMatch({ skill, seed }, { active: false });
  const rand = (() => { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  for (let i = 0; t.phase !== 'end' && i < 240 * 200; i++) {
    if (t.phase === 'serve') tenis.swing(t, shot, rand);
    tenis.advance(t, 1 / 240, rand);
  }
  for (let i = 0; h.phase !== 'end' && i < 480 * 300; i++) hoki.step(h, 1 / 480, idle, rand);
  assert.equal(t.phase, 'end');
  assert.equal(h.phase, 'end');
  assert.equal(t.them, 11);
  assert.equal(h.them, 5);
  assert.equal(t.stars + h.stars + t.score + h.score, 0);
}
console.log('Tiga tingkat AI membalas pada meja yang sama sampai tuntas.');
