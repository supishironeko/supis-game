// node tests/duel-layang.js
'use strict';
const assert = require('node:assert/strict');
const { createDuel, SKY_LEFT, SKY_RIGHT, SKY_TOP, SKY_BOTTOM } = require('../js/games/layang-raja');
const copy = v => JSON.parse(JSON.stringify(v));
const aim = (targetX, targetY, pull = false) => ({ hasTarget: true, targetX, targetY, pull });
const dt = 1 / 60;

function play(first) {
  const seed = 7;
  let host, guest, endPacket, frames = 0, inputs = 0;
  const results = [];
  const noop = () => {};
  host = createDuel({ seed }, {
    active: true, first: true,
    send(packet) {
      frames++;
      guest.receive(copy(packet), false);
      // Posisi kanvas sama, identitas lokal saling terbalik.
      assert.equal(host.player.x, guest.enemies[0].x);
      assert.equal(host.enemies[0].y, guest.player.y);
      assert.equal(host.player.hp, guest.enemies[0].hp);
      assert.equal(host.wind.x, guest.wind.x);
      assert.equal(host.crossings.length, guest.crossings.length);
      const old = copy(packet);
      old.kites[1].hp = 1;
      guest.receive(old, false);
      assert.equal(guest.player.hp, host.enemies[0].hp, 'paket kembar diabaikan');
    },
    publish(packet) { endPacket = copy(packet); },
  }, noop, r => results.push(r.result));
  guest = createDuel({ seed }, {
    active: true, first: false,
    send(packet) {
      inputs++;
      host.receive(copy(packet), false);
    },
  }, noop, r => results.push(r.result));

  const initial = host.player.x;
  host.receive({ seed, tick: 3, input: { pull: true } }, false);
  for (let i = 0; i < 180; i++) host.update(dt);
  assert.equal(host.player.x, initial, 'pemain belum tersambung, tidak boleh ada AI pengganti');
  const attacker = first ? host : guest;
  const other = first ? guest : host;
  let t = 0;
  while (!endPacket && t < 60 * 25) {
    attacker.setControl(aim(first ? 415 : 65, t % 100 < 50 ? 90 : 460, t % 180 < 141));
    other.setControl(aim(240, 270));
    if (attacker.charge >= 100) attacker.triggerBurst();
    guest.update(dt);
    host.update(dt);
    t++;
    if (t === 121) {
      host.pause();
      const here = host.player.x;
      for (let j = 0; j < 60; j++) host.update(dt);
      assert.equal(host.player.x, here, 'menunggu input baru setelah tersambung ulang');
    }
  }
  assert.ok(endPacket && JSON.stringify(endPacket).length < 8192);
  assert.ok(frames > 0 && frames <= Math.ceil(t / 2));
  assert.equal(inputs, Math.floor(t / 2));
  assert.equal(results.length, 1);
  guest.receive({ ...endPacket, seed: seed + 1 }, true);
  guest.update(dt);
  assert.equal(results.length, 1, 'abaikan hasil dari ronde lain');
  guest.receive(endPacket, true);
  guest.update(dt);
  guest.receive(endPacket, true);
  guest.update(dt);
  assert.deepEqual(results, first ? ['win', 'lose'] : ['lose', 'win']);
  assert.equal(host.player.hp, guest.enemies[0].hp);
  assert.equal(host.enemies[0].hp, guest.player.hp);
}
play(true);
play(false);
console.log('Layang Raja dua arah lulus, termasuk jeda, paket kembar, angin, perpotongan, dan hasil.');

for (const skill of ['easy', 'medium', 'hard']) {
  for (const x of [SKY_LEFT, SKY_RIGHT]) for (const y of [SKY_TOP, SKY_BOTTOM]) {
    let result;
    const game = createDuel({ seed: 6, skill }, null, () => {}, r => { result = r.result; });
    game.setControl(aim(x, y));
    for (let t = 0; !result && t < 60 * 60; t++) game.update(dt);
    assert.equal(result, 'lose', 'bersembunyi di sudut tidak membuat pemain kebal');
  }
  let result;
  const game = createDuel({ seed: 7, skill }, null, () => {}, r => { result = r.result; });
  for (let t = 0; !result && t < 60 * 30; t++) {
    game.setControl(aim(415, t % 100 < 50 ? 90 : 460, t % 24 < 20));
    if (game.charge >= 100) game.triggerBurst();
    game.update(dt);
  }
  assert.equal(result, 'win', 'tarik dan ulur dapat mengalahkan lawan ' + skill);
}
console.log('Ketiga lawan AI bisa menyerang ke semua sudut dan bisa dikalahkan.');
