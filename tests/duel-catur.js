/* node tests/duel-catur.js [--server] [--shots folder]
   Dua akun di Chrome dengan Apps Script tiruan. --server mematikan WebRTC. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { serve } = require('./lib');

const shots = process.argv.includes('--shots') && process.argv[process.argv.indexOf('--shots') + 1];
const board = '.stage-canvas';
const press = (page, { x, y }) => (page.viewportSize().width < 500 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
const waitLabel = (page, part) => page.waitForFunction((text) => document.querySelector('.stage-canvas')?.getAttribute('aria-label').includes(text), part, { timeout: 20000 });

// Klik pusat petak di papan asli. Layar HP menghadap hitam pada partai pertama.
async function move(page, move, black) {
  const [from, to] = await page.locator(board).evaluate((canvas, arg) => {
    const box = canvas.getBoundingClientRect();
    const w = Number(canvas.style.getPropertyValue('--w')), h = Number(canvas.style.getPropertyValue('--h'));
    const wide = w > h;
    const border = wide ? Math.round(h * 0.036) : Math.max(6, Math.round(w * 0.018));
    const top = wide ? 2 : Math.max(42, Math.min(92, (h - w + 4) * 0.42));
    const cell = (Math.min(w, h) - 2 * border - 4) / 8;
    return [arg.move.slice(0, 2), arg.move.slice(2)].map(([file, rank]) => {
      const col = 'abcdefgh'.indexOf(file), row = 8 - Number(rank);
      return {
        x: box.left + box.width * (border + 2 + ((arg.black ? 7 - col : col) + 0.5) * cell) / w,
        y: box.top + box.height * (border + top + ((arg.black ? 7 - row : row) + 0.5) * cell) / h,
      };
    });
  }, { move, black });
  for (const spot of [from, to]) await press(page, spot);
}

// Tombol Urungkan: di atas panel "Kamu" di laptop, di kanan panel itu di HP.
async function undo(page) {
  await press(page, await page.locator(board).evaluate((canvas) => {
    const box = canvas.getBoundingClientRect();
    const w = Number(canvas.style.getPropertyValue('--w')), h = Number(canvas.style.getPropertyValue('--h'));
    const top = Math.max(42, Math.min(92, (h - w + 4) * 0.42));
    const [x, y] = w > h ? [(w + h + 14) / 2, h - Math.min(130, h * 0.26) - 35] : [w - 60, (top + w + h - 3) / 2];
    return { x: box.left + box.width * x / w, y: box.top + box.height * y / h };
  }));
}

(async () => {
  const site = await serve();
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];
  const url = site.base + 'games/catur-raja.html';
  const player = async (username, mobile) => {
    const context = await browser.newContext({
      serviceWorkers: 'block', isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? { width: 375, height: 812 } : { width: 1280, height: 720 },
    });
    if (process.argv.includes('--server')) await context.addInitScript(() => { window.RTCPeerConnection = undefined; });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(site.base + 'masuk.html');
    const result = await page.evaluate((username) => Supis.account.register({ username, password: 'Rahasia123' }), username);
    assert.equal(result.ok, true);
    await page.goto(site.base + 'akun.html');
    await page.waitForFunction(() => Supis.social.supported && Supis.social.me);
    return page;
  };
  try {
    const [a, b] = await Promise.all([player('ani', false), player('budi', true)]);
    const both = (fn) => Promise.all([fn(a), fn(b)]);
    const shot = (name) => shots && both((p) => p.screenshot({ path: path.join(shots, name + (p === a ? '-laptop.png' : '-hp.png')) }));
    const tap = (action) => both(async (page) => {
      const button = page.locator('[data-arena="' + action + '"]:not(:disabled)');
      await button.waitFor();
      if (action === 'rematch') await page.waitForTimeout(500);
      await button.click();
    });
    const play = async (white, black, moves) => {
      await Promise.all([waitLabel(white, 'Kamu putih. Giliranmu'), waitLabel(black, 'Kamu hitam. Giliran lawan')]);
      for (const [i, m] of moves.split(' ').entries()) {
        const current = i % 2 ? black : white;
        await waitLabel(current, 'Giliranmu');
        await move(current, m, Boolean(i % 2));
        await both((p) => waitLabel(p, 'Langkah terakhir ' + m));
        if (i !== 1) continue;
        await both(async (p) => { // lawan teman: papan milik berdua, jadi tidak ada urungkan
          const before = await p.locator(board).getAttribute('aria-label');
          await p.keyboard.press('u');
          await p.keyboard.press('Backspace');
          assert.equal(await p.locator(board).getAttribute('aria-label'), before);
          assert.doesNotMatch(before, /Urungkan/);
        });
      }
      return both(async (p) => {
        await p.waitForSelector('[data-arena="rematch"]');
        return p.locator('.arena-card').getAttribute('data-kind');
      });
    };
    try {
      await a.evaluate((id) => Supis.social.add(id), await b.evaluate(() => Supis.social.me.id));
      await b.evaluate(async () => { await Supis.social.refresh(); return Supis.social.answer(Supis.social.incoming[0].id, true); });
      await a.evaluate(() => Supis.social.refresh());
      await a.goto(url);
      if (shots) {
        await b.goto(url);
        await shot('mulai');
        await b.goto(site.base + 'akun.html');
        await b.waitForFunction(() => Supis.social.supported && Supis.social.me);
      }
      assert.equal(await a.locator('.level-mission:visible, [data-action="levels"]:visible').count(), 0);
      await b.evaluate(() => Supis.social.pace(1000));
      await a.click('.arena-option label:has([value="friend"])');
      await a.click('[data-action="primary"]');
      await a.click('.pick-row .btn-primary');
      await b.click('[data-invite="accept"]');
      await tap('ready');
      await both((p) => waitLabel(p, 'Papan catur. Kamu'));
      await both(async (p) => {
        assert.equal(await p.locator('.arena .hud:visible, .arena-screen:visible').count(), 0);
        const size = await p.locator(board).boundingBox();
        assert(size.width > 0.7 * p.viewportSize().width && size.height > 0.5 * p.viewportSize().height);
      });
      await move(b, 'e7e5', true); // belum giliran hitam
      await move(a, 'e2e5', false); // pion tidak boleh maju tiga petak
      await move(a, 'e7e5', false); // tidak boleh memindahkan bidak lawan
      await both(async (p) => assert.doesNotMatch(await p.locator(board).getAttribute('aria-label'), /terakhir/));
      await shot('awal');
      assert.deepEqual(await play(a, b, 'f2f3 e7e5 g2g4 d8h4'), ['lose', 'win']);
      await shot('mat');
      console.log('Catur dua akun lulus untuk giliran, gerakan ilegal, sentuhan, dan skakmat.');
      await tap('rematch');
      assert.deepEqual(await play(b, a, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'), ['draw', 'draw']);
      const rows = site.app.sheets.get('Battles').rows.slice(1);
      assert.deepEqual(rows.map((row) => [row[4], row[1], row[8]]), [['catur-raja', 1, 'guest'], ['catur-raja', 2, 'draw']]);
      console.log('Tukar warna, remis tiga pengulangan, dan kedua hasil di server lulus.');
      await both(async (p) => {
        await p.goto(url);
        assert(await p.isChecked('input[name="arena-mode"][value="ai"]'));
        await p.click('[data-action="primary"]');
        await waitLabel(p, 'Kamu putih. Giliranmu. Urungkan tersisa 3');
        assert.equal(await p.locator('.arena-frame').count(), 0);
        const turn = async () => {
          await move(p, 'e2e4', false);
          await waitLabel(p, 'AI berpikir');
          await waitLabel(p, 'Giliranmu');
          assert.match(await p.locator(board).getAttribute('aria-label'), /terakhir [a-h][78][a-h][56]/);
        };
        for (const [left, back] of [[2, undo], [1, undo], [0, () => p.keyboard.press('u')]]) {
          await turn();
          await back(p);
          await waitLabel(p, 'Giliranmu. Urungkan tersisa ' + left);
        }
        await turn(); // jatah habis: papan tidak berubah lagi
        const before = await p.locator(board).getAttribute('aria-label');
        await undo(p);
        await p.keyboard.press('u');
        await p.waitForTimeout(300);
        assert.equal(await p.locator(board).getAttribute('aria-label'), before);
      });
      await shot('lawan-ai');
      assert.deepEqual(errors, []);
      console.log('Mesin catur membalas di papan yang sama tanpa iframe. Urungkan berlaku tiga kali lawan AI, tidak ada lawan teman.');
    } catch (error) {
      await shot('gagal');
      console.error(errors, await both((p) => p.locator(board + ', .arena-card').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label') || el.textContent))));
      throw error;
    }
  } finally {
    await browser.close();
    site.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
