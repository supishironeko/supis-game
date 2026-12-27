/* node tests/duel-strategi.js [--browser]
   Dua mesin terpisah bertukar paket yang melewati JSON, lalu tanding dengan tiga tingkat AI. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function rules(id, names) {
  const source = fs.readFileSync(path.join(__dirname, '../js/games', id + '.js'), 'utf8');
  const logic = source.split('  /* ---------- Antarmuka ---------- */')[0];
  assert(logic.length < source.length);
  return new Function(logic.replace('(function () {', 'return (function () {') + '\nreturn { ' + names + ' }; })()')();
}
function randomFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const wire = (data) => JSON.parse(JSON.stringify(data));
const { buatTanding, saranSerang } = rules('dek-naga', 'buatTanding, saranSerang');
const { createSeaDuel } = rules('perang-laut', 'createSeaDuel');
const skills = ['easy', 'medium', 'hard'];
const counts = { buang: 0, rona: 0, napas: 0, tahan: 0, kocok: 0, torpedo: 0, airstrike: 0, sonar: 0, cannon: 0 };

function cards(game, i, random) {
  const hand = () => game.aku.tangan.slice(0, 5).map(k => k.id);
  if (i % 3 === 0 && game.mainkan('buang', hand())) counts.buang++;
  if (i % 5 === 0 && game.mainkan('rona', hand())) counts.rona++;
  if (i % 6 === 2) {
    counts.tahan++;
    return game.mainkan('tahan', hand());
  }
  if (game.mainkan('napas', [])) counts.napas++;
  const best = saranSerang(game.aku, .7, random);
  return game.mainkan('serang', best.ids);
}
function dragons(seed) {
  let packet;
  const create = first => buatTanding({ first, seed, randomFrom, publish(data) { packet = wire(data); } });
  let a = create(true), b = create(false);
  const rand = randomFrom(seed * 15);
  for (let i = 0; i < 100; i++) {
    assert.equal(a.aku.fase, 'pilih');
    assert.equal(b.aku.fase, 'musuh');
    assert.equal(b.mainkan('serang', [b.aku.tangan[0].id]), null);
    assert.equal(b.tanggapi(), null, 'tidak ada AI di sisi teman');
    packet = null;
    const done = cards(a, i, rand);
    assert.equal(packet.turn, i + 1);
    assert.deepEqual(Object.keys(packet).sort(), ['moves', 'napas', 'seed', 'turn']);
    b.terima({ ...packet, turn: i });
    b.terima({ ...packet, seed: seed + 1 });
    b.terima({ ...packet, moves: [...packet.moves.slice(0, -1), ['serang', 511]] });
    assert.equal(b.tanggapi(), null);
    b.terima(packet);
    b.terima(packet);
    assert.deepEqual(b.tanggapi().hasil, done);
    assert.equal(a.aku.nyawa, b.aku.musuh.nyawa);
    assert.equal(a.aku.perisai, b.aku.musuh.zirah);
    assert.equal(b.aku.nyawa, a.aku.musuh.nyawa);
    assert.equal(b.aku.perisai, a.aku.musuh.zirah);
    if (a.aku.fase === 'tamat') {
      counts.kocok += a.aku.kocokKe + b.aku.kocokKe;
      assert.equal(a.aku.menang, true);
      assert.equal(b.aku.fase, 'tamat');
      assert.equal(b.aku.menang, false);
      assert.equal(b.aku.nyawa, 0);
      return;
    }
    [a, b] = [b, a];
  }
  assert.fail('Dek Naga macet');
}
function shoot(board, rand) {
  for (let i = 0; i < 4; i++) {
    const move = board.choosePlayerBotAction(.85, rand, true);
    assert(move);
    board.weapon = move.weapon;
    board.torpedoDir = move.dir;
    assert(board.fireAt(move.r, move.c));
    counts[move.weapon]++;
    if (move.weapon !== 'sonar') return;
    assert.equal(board.phase, 'player');
  }
  assert.fail('Sonar tidak diikuti tembakan');
}
function fleets(seed) {
  let packet;
  const results = [];
  const create = first => createSeaDuel({ first, seed, rand: randomFrom(seed), publish(data) { packet = wire(data); } },
    (name, data) => { if (name === 'end') results.push(data.result); });
  let a = create(true), b = create(false);
  const rand = randomFrom(seed * 49);
  assert.equal(a.randomizePlayerFleet(), false);
  for (let i = 0; i < 128; i++) {
    assert.equal(a.phase, 'player');
    assert.equal(b.phase, 'wait');
    assert.equal(b.fireAt(0, 0), false);
    assert.equal(b.selectWeapon('torpedo'), false);
    assert.equal(a.fireAt(0.5, 0), false);
    packet = null;
    shoot(a, rand);
    a.update(1);
    assert.equal(packet.turn, i + 1);
    assert.deepEqual(Object.keys(packet).sort(), ['c', 'dir', 'r', 'scans', 'seed', 'turn', 'weapon']);
    b.receive({ ...packet, turn: i });
    b.receive({ ...packet, r: -1 });
    b.receive({ ...packet, seed: seed + 1 });
    b.receive({ ...packet, scans: 999 });
    b.update(2);
    assert.equal(b.phase, 'wait', 'tanpa AI atau langkah ilegal');
    b.receive(packet);
    b.receive(packet);
    b.update(1);
    assert.deepEqual(a.enemyBoard, b.playerBoard);
    assert.deepEqual(a.playerView, b.aiView);
    assert.deepEqual(a.playerBoard, b.enemyBoard);
    if (a.done) {
      assert.equal(a.result, 'win');
      assert.equal(b.result, 'lose');
      assert.deepEqual(results, ['win', 'lose']);
      return;
    }
    [a, b] = [b, a];
  }
  assert.fail('Perang Laut macet');
}
for (let seed = 0; seed < 60; seed++) {
  dragons(seed);
  fleets(seed);
}
for (const skill of skills) {
  for (let seed = 1; seed <= 10; seed++) {
    const rand = randomFrom(13 * seed);
    const d = buatTanding({ first: true, seed, skill, randomFrom });
    for (let i = 0; i < 50 && d.aku.fase !== 'tamat'; i++) {
      assert(cards(d, i, rand));
      if (d.aku.fase !== 'tamat') assert(d.tanggapi());
    }
    assert.equal(d.aku.fase, 'tamat');
    const m = createSeaDuel({ first: true, seed, skill, rand: randomFrom(seed) }, () => {});
    for (let i = 0; i < 500 && !m.done; i++) {
      if (m.phase === 'player') shoot(m, rand);
      m.update(1);
    }
    assert(m.done);
  }
}
for (const [action, count] of Object.entries(counts)) assert(count > 0, action);
console.log('Dek Naga dan Perang Laut lulus, masing-masing 60 duel teman serta 30 duel AI.', counts);

async function browserTest() {
  const { chromium } = require('playwright-core');
  const { serve } = require('./lib');
  const site = await serve();
  const chrome = await chromium.launch({ channel: 'chrome', headless: true });
  const issues = [];
  async function player(name, mobile) {
    const context = await chrome.newContext({ serviceWorkers: 'block', isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? { width: 375, height: 812 } : { width: 1280, height: 720 } });
    const page = await context.newPage();
    page.setDefaultTimeout(18000);
    page.on('pageerror', err => issues.push(name + ' ' + err.stack));
    await page.goto(site.base + 'masuk.html');
    assert((await page.evaluate(username => Supis.account.register({ username, password: 'Rahasia123' }), name)).ok);
    await page.goto(site.base + 'akun.html');
    await page.waitForFunction(() => Supis.social.supported && Supis.social.me);
    return page;
  }
  const label = (p, phrase) => p.waitForFunction(s => document.querySelector('.arena .stage-canvas')?.getAttribute('aria-label').includes(s), phrase);
  const read = p => p.locator('.arena .stage-canvas').getAttribute('aria-label');
  try {
    const [a, b] = await Promise.all([player('ani', false), player('budi', true)]);
    const both = fn => Promise.all([fn(a), fn(b)]);
    const id = await b.evaluate(() => Supis.social.me.id);
    await a.evaluate(id => Supis.social.add(id), id);
    await b.evaluate(async () => { await Supis.social.refresh(); return Supis.social.answer(Supis.social.incoming[0].id, true); });
    await a.evaluate(() => Supis.social.refresh());
    for (const game of ['dek-naga', 'perang-laut']) {
      const url = site.base + 'games/' + game + '.html';
      await a.goto(url);
      await b.goto(site.base + 'akun.html');
      await b.evaluate(() => Supis.social.pace(1000));
      await a.click('.arena-option label:has([value="friend"])');
      await a.click('[data-action="primary"]');
      await a.click('.pick-row .btn-primary');
      await b.click('[data-invite="accept"]');
      await both(async p => {
        await p.click('[data-arena="ready"]');
        await p.waitForSelector('.arena-duel .game-shell[data-state="playing"]');
        assert.equal(await p.locator('.level-mission:visible, .arena-screen, .arena-frame, video').count(), 0);
      });
      if (game === 'dek-naga') {
        await label(a, 'giliran 1.');
        await label(b, 'giliran lawan.');
        await b.keyboard.press('1');
        await b.keyboard.press('Enter');
        for (const n of ['1', '2', '3', '4', '5', 'Enter']) await a.keyboard.press(n);
        await label(b, 'giliran 1.');
        assert.match(await read(b), /Nyawa (?!4800)\d+, nyawa lawan 4800/);
        await b.keyboard.press('1');
        await b.keyboard.press('t');
        await label(a, 'giliran 2.');
        const remaining = (await read(b)).match(/Nyawa (\d+)/)[1];
        assert((await read(a)).includes('nyawa lawan ' + remaining));
      } else {
        await label(a, 'Giliranmu.');
        await label(b, 'Giliran lawan.');
        for (const key of ['2', 'Enter', '3', 'Enter']) await a.keyboard.press(key);
        await label(b, 'Torpedo lawan');
        const box = await b.locator('.arena .stage-canvas').boundingBox();
        await b.touchscreen.tap(box.x + box.width / 2, box.y + box.height * .3);
        await label(a, 'Meriam lawan');
        assert((await read(a)).includes('Giliranmu.'));
      }
      await a.click('[data-tool="exit"]');
      await a.click('[data-tool="exit"]');
      await both(p => p.waitForSelector('[data-arena="rematch"]'));
      assert.deepEqual(await both(p => p.getAttribute('.arena-card', 'data-kind')), ['lose', 'win']);
      await a.goto(url);
      await a.click('[data-action="primary"]');
      await a.waitForSelector('.arena-duel[data-kind="ai"] .game-shell[data-state="playing"]');
      if (game === 'dek-naga') {
        await label(a, 'giliran 1.');
        await a.keyboard.press('1');
        await a.keyboard.press('Enter');
        await label(a, 'giliran 2.');
      } else {
        await label(a, 'Giliranmu.');
        await a.keyboard.press('Enter');
        await label(a, 'Giliran lawan.');
        await label(a, 'Giliranmu.');
      }
      console.log(game + ' di Chrome lulus untuk dua akun, giliran, hasil menyerah, dan AI.');
    }
    assert.deepEqual(issues, []);
  } catch (error) {
    console.error(issues);
    throw error;
  } finally {
    await chrome.close();
    site.close();
  }
}
if (process.argv.includes('--browser')) browserTest().catch(err => { console.error(err); process.exitCode = 1; });
