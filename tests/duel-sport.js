/* node tests/duel-sport.js [--chrome]
   Dua mesin mandiri, dengan satu slot terbaru per pemain seperti pada server. */
'use strict';
const assert = require('node:assert/strict');
const pen = require('../js/games/adu-penalti');
const pool = require('../js/games/biliar-malam');
const dt = 1 / 60;

function rest(game) {
  for (let n = 0; n < 500 && !['aim', 'end'].includes(game.phase); n++) pool.tick(game, dt);
  assert.ok(['aim', 'end'].includes(game.phase));
}

function nineBall(seed) {
  const games = [true, false].map(first => pool.nineBall({ seed, skill: 'medium' }, { active: true, first }));
  const slots = [];
  const send = i => msg => { slots[i] = JSON.parse(JSON.stringify(msg)); };
  const bad = { a: -2, power: 1, follow: 0, side: 0 };
  assert.equal(pool.playShot(games[1], 1, bad, send(1)), false, 'Belum boleh membuka');
  pool.receive(games[0], { seed, seat: 1, n: 1, shot: bad });
  assert.equal(games[0].pending, null);
  let previous = -1, continued = 0, fouls = 0;
  while (games[0].phase !== 'end' && games[0].shots < 60) {
    const who = games[0].turn, them = 1 - who;
    const mine = games[who], other = games[them];
    if (who === previous) {
      continued++;
      assert.equal(pool.playShot(mine, who, bad, send(who)), false, 'Tunggu konfirmasi pukulan sebelumnya');
      pool.receive(mine, slots[them]);
    }
    const p = pool.plan(mine);
    const shot = { a: p.a, power: p.power, follow: 0, side: 0 };
    if (mine.inHand) {
      fouls++;
      assert.equal(pool.playShot(mine, who, { ...shot, cue: { x: 0, y: 0 } }, send(who)), false);
      shot.cue = { x: mine.balls[0].x, y: mine.balls[0].y };
    }
    assert.equal(pool.playShot(mine, who, shot, send(who)), true);
    const packet = slots[who];
    pool.receive(other, { ...packet, seed: seed + 1 });
    pool.receive(other, { ...packet, shot: { ...shot, power: 2 } });
    assert.equal(other.pending, null);
    pool.receive(other, packet);
    assert.ok(other.pending);
    const pending = other.pending;
    other.pending = null;
    assert.equal(pool.playShot(other, who, pending, send(them)), true);
    pool.receive(other, packet);
    assert.equal(other.pending, null, 'Pukulan ganda diabaikan');
    rest(mine);
    rest(other);
    assert.deepEqual(mine.balls, other.balls);
    assert.equal(mine.winner, other.winner);
    assert.equal(mine.turn, other.turn);
    previous = who;
  }
  assert.equal(games[0].phase, 'end');
  assert(continued && fouls);
  assert.equal(games.filter(g => g.winner === g.me).length, 1);
  return games[0].winner;
}

async function penalties(goals) {
  const seed = 43;
  const games = [true, false].map(first => pen.shootout({ seed, skill: 'medium' }, { active: true, first }));
  const slots = [];
  const send = i => msg => { slots[i] = JSON.parse(JSON.stringify(msg)); };
  const noBot = () => { throw new Error('Jangan mainkan AI di laga teman'); };
  const shot = { x: 2.8, y: 1.65, power: .94, curve: .35 };
  for (let n = 0; n < goals.length; n++) {
    const i = n % 2, j = 1 - i, kicker = games[i], keeper = games[j];
    assert.equal(kicker.kick, true);
    assert.equal(kicker.phase, 'aim');
    await pen.choose(kicker, { ...shot, power: -1 }, send(i));
    await pen.choose(keeper, -2, send(j));
    assert.ok(!keeper.locked);
    assert.equal(kicker.locked, n % 2 === 1);
    const side = goals[n] ? 1 : -1;
    if (n % 2 === 0) await pen.choose(keeper, side, send(j));
    if (!kicker.locked) {
      await pen.choose(kicker, shot, send(i));
      assert.ok(slots[i].lock && !slots[i].shot);
      await pen.receive(keeper, slots[i], send(j));
    }
    if (!keeper.locked) await pen.choose(keeper, side, send(j));
    await pen.choose(keeper, -side, send(j));
    assert.equal(keeper.choice, side);
    await pen.receive(kicker, { ...slots[j], n: n - 1 }, send(i));
    assert.equal(kicker.phase, 'aim');
    await pen.receive(kicker, slots[j], send(i));
    assert.equal(kicker.phase, 'flight');
    if (globalThis.crypto?.subtle) {
      await pen.receive(keeper, { ...slots[i], shot: { ...shot, x: -2 } }, send(j));
      assert.equal(keeper.phase, 'aim', 'Tendangan yang berubah harus ditolak');
    }
    await pen.receive(keeper, slots[i], send(j));
    assert.equal(keeper.phase, 'flight');
    pen.dive(keeper, -side);
    assert.equal(keeper.choice, side);
    // Satu pemain sudah menembak lagi saat pemain lain masih melihat animasi.
    const early = n % 2 === 0 && n + 1 < goals.length;
    while (keeper.phase === 'flight' || keeper.phase === 'result') pen.tick(keeper, dt, noBot);
    if (early) {
      await pen.choose(keeper, shot, send(j));
      await pen.receive(kicker, slots[j], send(i));
    }
    while (kicker.phase === 'flight' || kicker.phase === 'result') pen.tick(kicker, dt, noBot);
    assert.equal(kicker.phase, keeper.phase);
    assert.equal(kicker.us, keeper.them);
    assert.equal(kicker.them, keeper.us);
    assert.equal(kicker.outcome, goals[n] ? 'Gol!' : 'Ditepis!');
    if (early) assert.equal(kicker.lock, slots[j].lock);
  }
  assert.equal(games[0].phase, 'end');
  assert.equal(games[0].us > games[0].them, goals.at(-2) === 1);
}

function ai(skill) {
  const config = { seed: 6, skill }, net = { active: false };
  const p = pen.shootout(config, net);
  let seed = 99;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 5000 && p.phase !== 'end'; n++) {
    if (p.phase === 'aim') pen.shoot(p, { x: 2.75, y: 1.6, power: .91, curve: 1 }, rand);
    if (p.phase === 'run') pen.dive(p, Math.sign(p.shot.x));
    pen.tick(p, dt, rand);
  }
  assert.equal(p.phase, 'end');
  assert(p.us > p.them && p.saves >= 3);
  const b = pool.nineBall(config, net);
  let replies = 0;
  while (b.phase !== 'end' && b.shots < 100) {
    const move = b.turn ? pool.rivalShot(b, rand) : pool.plan(b);
    if (b.turn) replies++;
    const shot = { a: Math.atan2(Math.sin(move.a), Math.cos(move.a)), power: move.power, follow: 0, side: 0 };
    if (b.inHand) shot.cue = { x: b.balls[0].x, y: b.balls[0].y };
    assert(pool.playShot(b, b.turn, shot));
    rest(b);
  }
  assert.equal(b.phase, 'end');
  assert(replies);
}

async function chrome() {
  const { chromium } = require('playwright-core');
  const site = await require('./lib').serve();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];
  const player = async (name, small) => {
    const page = await browser.newPage({
      viewport: small ? { width: 375, height: 812 } : { width: 1280, height: 720 },
      isMobile: small, hasTouch: small, serviceWorkers: 'block',
    });
    page.on('pageerror', e => errors.push(name + ' ' + e.message));
    await page.goto(site.base + 'masuk.html');
    assert.equal((await page.evaluate(username => Supis.account.register({ username, password: 'Rahasia123' }), name)).ok, true);
    await page.goto(site.base + 'akun.html');
    await page.waitForFunction(() => Supis.social.supported && Supis.social.me);
    return page;
  };
  try {
    const [a, b] = await Promise.all([player('ani', false), player('budi', true)]);
    const both = fn => Promise.all([fn(a), fn(b)]);
    const to = await b.evaluate(() => Supis.social.me.id);
    await a.evaluate(id => Supis.social.add(id), to);
    await b.evaluate(async () => { await Supis.social.refresh(); return Supis.social.answer(Supis.social.incoming[0].id, true); });
    await a.evaluate(() => Supis.social.refresh());
    const game = async id => {
      const invite = await a.evaluate(({ to, game }) =>
        Supis.social.battle.create({ to, game, level: 1, minutes: 3, options: { play: 'duel1' } }), { to, game: id });
      assert(invite.ok);
      await both(async page => {
        await page.goto(site.base + 'games/' + id + '.html?battle=' + invite.battle);
        await page.click('[data-arena="ready"]');
        await page.waitForSelector('.arena-duel #game[data-state="playing"]');
        assert.equal(await page.locator('.arena-screen, .arena-frame, .hud:visible, .level-mission:visible').count(), 0);
      });
    };
    const wait = (page, sel, label) => page.waitForFunction(([sel, label]) =>
      document.querySelector(sel)?.textContent.includes(label), [sel, label], { timeout: 20000 });
    await game('adu-penalti');
    for (let n = 0; n < 6; n++) {
      const kicker = n % 2 ? b : a, keeper = n % 2 ? a : b;
      await wait(kicker, '.pen-tip', 'Usap');
      await wait(keeper, '.pen-tip', 'Kiper');
      if (keeper === b) {
        const box = await b.locator('.stage-canvas').boundingBox();
        await b.touchscreen.tap(box.x + box.width * .86, box.y + box.height / 2);
      } else await keeper.keyboard.press('ArrowDown');
      await wait(keeper, '.pen-tip', 'Menunggu');
      if (kicker === b) {
        const box = await b.locator('.stage-canvas').boundingBox();
        const x = box.x + box.width / 2;
        await b.mouse.move(x, box.y + box.height * .8);
        await b.mouse.down();
        await b.mouse.move(x, box.y + box.height * .48);
        await b.mouse.up();
      } else {
        await a.keyboard.down('Space');
        await wait(a, '.pen-tip', 'Tenaga');
        await a.keyboard.up('Space');
      }
    }
    await both(page => page.waitForSelector('[data-arena="rematch"]'));
    assert.deepEqual(await both(p => p.getAttribute('.arena-card', 'data-kind')), ['win', 'lose']);
    await wait(a, '.arena-card', '3 : 0');
    await wait(b, '.arena-card', '0 : 3');
    console.log('Chrome, penalti 3 : 0 sampai selesai dengan keyboard, sentuhan dan usapan.');

    await game('biliar-malam');
    const tip = '.biliar-strip span';
    await wait(a, tip, 'Giliranmu');
    await wait(b, tip, 'Giliran Teman');
    await b.keyboard.press('Space');
    await a.keyboard.press('Space');
    await wait(b, tip, 'Letakkan putih');
    const box = await b.locator('.stage-canvas').boundingBox();
    await b.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 4);
    await b.keyboard.press('Space');
    await wait(a, tip, 'Letakkan putih');
    await wait(b, tip, 'Giliran Teman');
    assert.deepEqual(errors, []);
    console.log('Chrome, giliran dan hak penempatan bola putih berpindah dua kali.');
  } catch (error) {
    console.error(errors);
    throw error;
  } finally {
    await browser.close();
    site.close();
  }
}

(async () => {
  assert.equal(nineBall(1), 0);
  assert.equal(nineBall(6), 1);
  console.log('Biliar dua pemain, giliran lanjutan, pelanggaran, hasil kedua sisi dan seluruh posisi bola cocok.');
  await penalties([1, 0, 1, 0, 1, 0]);
  await penalties([1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1]);
  console.log('Penalti dua pemain, pilihan terkunci, giliran cepat, kemenangan dini dan babak tambahan lulus.');
  for (const skill of ['easy', 'medium', 'hard']) ai(skill);
  console.log('Tiga tingkat AI menyelesaikan kedua pertandingan.');
  if (process.argv.includes('--chrome')) await chrome();
})().catch(error => { console.error(error); process.exitCode = 1; });
