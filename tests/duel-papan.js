/* node tests/duel-papan.js
   Dua instans game terpisah memakai satu slot per pemain, seperti battle.sync.
   Masukan lewat keyboard dan pointer asli game. Waktu animasi dipercepat. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', 'js', file + '.js'), 'utf8');
const source = read('core');
const randomFrom = vm.runInNewContext('(' + source.match(/Supis\.randomFrom = (function [\s\S]*?\n  \});/)[1] + ')');
const noop = () => {};
const results = { win: 'lose', lose: 'win', draw: 'draw' };

function device(game) {
  const device = { shell: null, sent: [], end: null };
  const canvas = {
    style: {},
    addEventListener(type, fn) {
      if (type === 'pointerdown') device.tap = (x, y) => fn({ x, y, preventDefault: noop });
    },
  };
  const Supis = {
    randomFrom, reducedMotion: true,
    canvas: () => ({ canvas, toLogical: (event) => event }),
    skins: { data: () => ({}) },
    sound: { define: noop, play: noop },
    mount(config) {
      device.start = (seed, first, skill = 'medium') => {
        device.sent = [];
        device.end = null;
        device.shell.duel = { active: true, skill, seed };
        Object.assign(device.shell.net, { active: first !== undefined, first });
        config.onStart({ level: 50, reason: 'battle' });
      };
      device.shell = {
        level: 1,
        state: 'playing',
        net: {
          listen(fn) { device.receive = fn; },
          publish(data) { device.sent.push(JSON.parse(JSON.stringify(data))); },
        },
        onKey(fn) { device.key = fn; },
        setHud: noop,
        loop(fn) { device.step = () => fn(0.6); },
        ready: () => config.onReady(),
        finish(end) {
          assert.equal(device.end, null, 'Hasil dikirim dua kali');
          assert.ok(end.result in results);
          assert.ok(!/level|skor|target/i.test(end.message));
          device.end = end;
        },
      };
      return device.shell;
    },
  };
  const sandbox = { window: { Supis }, document: { addEventListener: noop } };
  vm.runInNewContext(read('games/' + game).replace('shell.ready();', 'shell.ready(); window.read = () => match;'), sandbox);
  device.read = sandbox.window.read;
  device.flush = () => {
    for (let i = 0; i < 8000; i++) {
      const phase = device.read().phase;
      if (['done', 'player_choose', 'player_turn', 'wait_friend'].includes(phase) && i > 0) return;
      device.step();
    }
    assert.fail('Animasi tidak tuntas');
  };
  return device;
}

function play(dev, n) {
  const m = dev.read();
  assert.equal(m.turn, 0);
  if (m.board) {
    const legal = m.legalFor(0);
    const pit = legal[n % legal.length];
    if (n % 2) dev.tap(96 + pit * 58, 364);
    else dev.key('Digit' + (pit + 1));
    return;
  }
  const legal = m.legalMovesFor(0);
  if (!legal.length) {
    if (n % 2) dev.tap(240, 450);
    else dev.key('Space');
    return;
  }
  const move = legal[n % legal.length];
  dev.key('Digit' + (move.cardIndex + 1));
  if (m.selectedCardIdx >= 0) dev.tap(move.side === 'left' ? 115 : 350, 450);
}

function compare(a, b) {
  if (a.board) {
    assert.equal(a.board.reduce((sum, value) => sum + value), 98);
    assert.deepEqual([...a.board], [...b.board.slice(8), ...b.board.slice(0, 8)]);
  } else {
    const ids = (hand) => Array.from(hand, (card) => card.id).sort();
    assert.deepEqual(ids(a.hands[0]), ids(b.hands[2]));
    assert.deepEqual(ids(a.hands[2]), ids(b.hands[0]));
    assert.deepEqual(Array.from(a.chain, (e) => e.card.id), Array.from(b.chain, (e) => e.card.id));
    assert.equal(a.leftEnd, b.leftEnd);
    assert.equal(a.rightEnd, b.rightEnd);
    assert.equal(a.hands[1].length + a.hands[3].length, 0);
  }
}

for (const game of ['congklak-emas', 'domino-raja']) {
  const a = device(game);
  const b = device(game);
  // A mulai, tetapi B sudah membalas sebelum animasi pada A selesai.
  a.start(249, true);
  b.start(249, false);
  if (a.read().board) {
    const pit = a.read().legalFor(0).find((id) => !a.read().previewPit(id).extraTurn);
    a.key('Digit' + (pit + 1));
  } else {
    a.tap(41, 590);
  }
  assert.ok(['card_anim', 'sowing'].includes(a.read().phase));
  b.receive(a.sent[0]);
  b.flush();
  play(b, 0);
  b.flush();
  a.receive(b.sent[0]);
  a.flush();
  a.flush();
  compare(a.read(), b.read());

  let skipped = 0, blocked = 0, drawn = 0;
  const count = 100;
  for (let seed = 0; seed < count; seed++) {
    const first = seed % 2 === 0;
    a.start(seed, first);
    b.start(seed, !first);
    let [active, waiting] = first ? [a, b] : [b, a];
    compare(a.read(), b.read());
    for (const bad of [{ moves: '7' }, { moves: false }, { ply: 1, pass: true }, { ply: 1, id: 44, side: 'center' }]) {
      waiting.receive(bad);
      waiting.flush();
    }
    waiting.key('Digit1');
    waiting.tap(154, 364);
    waiting.step();
    assert.equal(waiting.read().phase, 'wait_friend');
    assert.equal(waiting.sent.length, 0);
    assert.equal(waiting.read().aiStep(), false);
    for (let n = 0; n < 200 && !active.end; n++) {
      const sent = active.sent.length;
      play(active, n + seed);
      active.flush();
      assert.equal(active.sent.length, sent + 1);
      const data = active.sent.at(-1);
      if (active.read().board) {
        assert.deepEqual(Object.keys(data), ['moves']);
        if (active.read().phase === 'player_choose') {
          skipped++;
          continue; // Giliran bonus. Hanya paket terakhir akan disampaikan.
        }
      } else {
        assert.deepEqual(Object.keys(data).sort(), data.pass ? ['pass', 'ply'] : ['id', 'ply', 'side']);
      }
      waiting.receive(data);
      waiting.receive(data);
      if (active.sent.length > 1) waiting.receive(active.sent.at(-2));
      waiting.flush();
      while (waiting.read().board && waiting.read().phase === 'wait_friend' && waiting.read().turns < active.read().turns) {
        const before = waiting.read().turns;
        waiting.flush();
        assert.ok(waiting.read().turns > before);
      }
      waiting.receive(data);
      waiting.step();
      compare(a.read(), b.read());
      [active, waiting] = [waiting, active];
    }
    assert.ok(a.end && b.end);
    assert.equal(a.end.result, results[b.end.result]);
    if (a.end.result === 'draw') drawn++;
    if (a.end.message.includes('buntu')) blocked++;
  }
  assert.ok(drawn > 0);
  if (game === 'congklak-emas') assert.ok(skipped > 0);
  else assert.ok(blocked > 0);
  for (const skill of ['easy', 'medium', 'hard']) {
    a.start(35, undefined, skill);
    for (let n = 0; n < 200 && !a.end; n++) {
      play(a, n);
      a.flush();
    }
    assert.ok(a.end);
    assert.equal(a.sent.length, 0);
  }
  console.log(game, { parties: count, skipped, blocked, drawn, ai: 3 });
}
