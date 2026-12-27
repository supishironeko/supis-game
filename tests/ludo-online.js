/* node tests/antre.js node tests/ludo-online.js
   Dua akun di Chrome, lewat slot server lokal saja. --shots <folder> untuk foto. */
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { serve } = require('./lib');

(async () => {
  const site = await serve();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const issues = [];
  const shots = process.argv.indexOf('--shots');

  async function player(name, mobile) {
    const context = await browser.newContext({
      serviceWorkers: 'block', hasTouch: mobile, isMobile: mobile,
      viewport: mobile ? { width: 375, height: 812 } : { width: 1280, height: 720 },
    });
    const page = await context.newPage();
    await page.addInitScript(() => { window.RTCPeerConnection = undefined; });
    page.on('pageerror', (error) => issues.push(name + ': ' + error.message));
    await page.goto(site.base + 'masuk.html');
    const result = await page.evaluate((username) => Supis.account.register({ username, password: 'Rahasia123' }), name);
    assert.equal(result.ok, true);
    await page.goto(site.base + 'akun.html');
    await page.waitForFunction(() => Supis.social.supported && Supis.social.me);
    return page;
  }

  // Baca posisi yang benar-benar digambar dan teks tombol dadu tanpa mengubah mesin.
  const observe = (page) => page.evaluate(() => {
    const skin = Supis.skins.data('ludo-raja');
    const draw = skin.drawPawn;
    const text = CanvasRenderingContext2D.prototype.fillText;
    window.pawns = [];
    skin.drawPawn = function (ctx, x, y, r, pal, ...more) {
      pawns.push([pal.name, x, y]);
      if (pawns.length > 8) pawns.shift();
      return draw.call(this, ctx, x, y, r, pal, ...more);
    };
    CanvasRenderingContext2D.prototype.fillText = function (label, ...args) {
      if (/^(KETUK DADU|JALANKAN|TUNGGU|BERGULING)/.test(label)) window.diceText = label;
      return text.call(this, label, ...args);
    };
  });
  const expectDie = (page, value) => page.waitForFunction((label) => window.diceText === label, value);
  const tap = async (page, x, y) => {
    const box = await page.locator('.arena .stage-canvas').boundingBox();
    await page.touchscreen.tap(box.x + box.width * x / 480, box.y + box.height * y / 660);
  };

  try {
    const [ani, budi] = await Promise.all([player('ani', false), player('budi', true)]);
    const both = (fn) => Promise.all([fn(ani), fn(budi)]);
    await ani.evaluate((id) => Supis.social.add(id), await budi.evaluate(() => Supis.social.me.id));
    await budi.evaluate(async () => { await Supis.social.refresh(); return Supis.social.answer(Supis.social.incoming[0].id, true); });
    await ani.evaluate(() => Supis.social.refresh());
    // Benih server tiruan 1581 memberi lemparan 6, 3, 6, 5 di ronde pertama.
    site.app.context.Math = Object.assign(Object.create(Math), { random: () => 1581 / 4294967296 });
    await ani.goto(site.base + 'games/ludo-raja.html');
    await budi.goto(site.base + 'index.html');
    await budi.evaluate(() => Supis.social.pace(1000));
    await ani.click('.arena-option label:has([value="friend"])');
    assert.equal(await ani.locator('.level-mission:visible, [name="arena-time"]:visible').count(), 0);
    await ani.click('[data-action="primary"]');
    await ani.click('.pick-row .btn-primary');
    await budi.click('[data-invite="accept"]');
    await both(async (page) => {
      await page.waitForSelector('.arena-duel[data-kind="friend"]');
      await observe(page);
      await page.click('[data-arena="ready"]');
      await page.waitForSelector('.arena .game-shell[data-state="playing"]');
      assert.equal(await page.locator('.arena-screen, .arena-frame').count(), 0);
      const fits = await page.locator('.arena .stage-canvas').evaluate((c) => {
        const r = c.getBoundingClientRect();
        return r.width > 200 && r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
      });
      assert(fits, 'Papan tunggal harus muat pada layar');
    });
    await expectDie(ani, 'KETUK DADU');
    await tap(budi, 90, 575);
    await expectDie(budi, 'TUNGGU');
    await ani.keyboard.press('Space');
    await expectDie(ani, 'JALANKAN (6)');
    await ani.keyboard.press('Digit1');
    await expectDie(ani, 'KETUK DADU');
    await ani.keyboard.press('Space');
    await expectDie(ani, 'JALANKAN (3)');
    await ani.keyboard.press('Digit1');
    await expectDie(budi, 'KETUK DADU');
    await tap(budi, 90, 575);
    await expectDie(budi, 'JALANKAN (6)');
    await tap(budi, 340, 124);
    await expectDie(budi, 'KETUK DADU');
    await tap(budi, 90, 575);
    await expectDie(budi, 'JALANKAN (5)');
    await tap(budi, 270, 101);
    await expectDie(ani, 'KETUK DADU');
    const boards = await both((page) => page.evaluate(() => window.pawns));
    assert.deepEqual(boards[0], boards[1]);
    assert(boards[0].some(([color, x, y]) => color === 'Biru' && x === 210 && y === 371));
    assert(boards[0].some(([color, x, y]) => color === 'Hijau' && x === 300 && y === 251));
    if (shots !== -1) await both((page) => page.screenshot({ path: path.join(process.argv[shots + 1], page === ani ? 'ludo-laptop.png' : 'ludo-hp.png') }));
    console.log('Ludo dua akun: giliran, bonus dadu, keyboard, sentuh, dua posisi bidak sama lewat server.');
    await ani.click('.arena [data-tool="exit"]');
    await ani.click('.arena [data-tool="exit"]');
    await both((page) => page.waitForSelector('.arena [data-arena="rematch"]'));
    assert.deepEqual(await both((page) => page.getAttribute('.arena-card', 'data-kind')), ['lose', 'win']);
    await both(async (page) => {
      await page.waitForTimeout(500);
      await page.click('.arena [data-arena="rematch"]');
      await page.waitForSelector('.arena .game-shell[data-state="playing"]');
    });
    await expectDie(budi, 'KETUK DADU');
    await expectDie(ani, 'TUNGGU');
    assert.deepEqual(issues, []);
    console.log('Ludo dua akun: menyerah, hasil berlawanan dan pemain pertama berganti.');
  } finally {
    await browser.close();
    site.close();
  }
})().catch((err) => { console.error(err); process.exitCode = 1; });
