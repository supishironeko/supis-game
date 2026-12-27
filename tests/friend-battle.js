/* Uji Chrome battle dengan teman lewat tombol yang sama dengan pemain: laptop melawan hp, dua akun terpisah.
   node tests/friend-battle.js [--shots <folder>] [--only snake|sudoku|tictactoe]
   Tiap bagian punya server sendiri, jadi boleh dijalankan bersamaan. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { serve } = require('./lib');

const at = process.argv.indexOf('--shots');
const shots = at === -1 ? '' : process.argv[at + 1];
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '';
const step = (text) => console.log('ok  ' + text);

(async () => {
  const site = await serve();
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const issues = [];
  const shot = (page, name) => shots && page.screenshot({ path: path.join(shots, name + '.png') });

  async function player(name, options) {
    const context = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, options));
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', (error) => issues.push(name + ': ' + error.message));
    page.on('request', (request) => {
      if (!request.url().startsWith(site.base) && !/^(blob|data):/.test(request.url())) issues.push('permintaan keluar: ' + request.url());
    });
    await page.goto(site.base + 'masuk.html');
    await page.waitForFunction(() => window.Supis && Supis.account);
    assert.deepEqual(await page.evaluate((username) => Supis.account.register({ username, password: 'Rahasia123' }), name), { ok: true });
    await page.goto(site.base + 'akun.html');
    await page.waitForFunction(() => Supis.social.supported === true && Supis.social.me);
    return page;
  }

  const until = (page, fn, arg, timeout = 20000) => page.waitForFunction(fn, arg, { timeout, polling: 60 });
  const tap = async (page, id) => {
    await page.waitForSelector('.arena-card [data-arena="' + id + '"]:not(:disabled)', { timeout: 30000 });
    await page.waitForTimeout(450); // kartu hasil menahan klik yang terlalu cepat
    await page.click('.arena-card [data-arena="' + id + '"]');
  };
  const both = (fn) => Promise.all([fn(ani), fn(budi)]);
  const title = (page) => page.textContent('.arena-card .overlay-title');

  const [ani, budi] = await Promise.all([
    player('ani', { viewport: { width: 1280, height: 720 } }),
    player('budi', { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true }),
  ]);

  /** ani menantang dari layar Start, budi menerima dari pemberitahuan di beranda. */
  async function challenge(game) {
    await ani.goto(site.base + 'games/' + game + '.html');
    await budi.goto(site.base + 'index.html');
    await budi.evaluate(() => Supis.social.pace(1000));
    await ani.click('.arena-option label:has([value="friend"])');
    await ani.click('[data-action="primary"]');
    await ani.click('.pick-row .btn-primary');
    await budi.click('[data-invite="accept"]', { timeout: 20000 });
    await both((page) => page.waitForSelector('.arena[data-kind="friend"]'));
    await both((page) => tap(page, 'ready'));
  }

  const playing = (page) => until(page, () => document.querySelector('.arena-card').hidden && document.querySelector('.game-shell').dataset.state === 'playing');
  const layout = async (page, name) => {
    const box = await page.evaluate(() => {
      const size = (selector) => {
        const { left, top, width, height, right, bottom } = document.querySelector(selector).getBoundingClientRect();
        return { left, top, width, height, right, bottom };
      };
      return { mine: size('.arena-mine'), foe: document.querySelector('.arena-screen') && size('.arena-screen'), stage: size('.arena .stage'), w: innerWidth, h: innerHeight, scroll: document.documentElement.scrollWidth };
    });
    if (name === 'tictactoe') assert.ok(!box.foe && box.mine.width > box.w * .9, 'satu papan bersama');
    else assert.ok(box.mine.width > 100 && box.foe.width > 100 && box.foe.height > 100, name + ': dua sisi terlihat ' + JSON.stringify(box));
    assert.ok(box.stage.left >= -1 && box.stage.right <= box.w + 1 && box.stage.bottom <= box.h + 1, name + ': papan muat di layar ' + JSON.stringify(box));
    assert.ok(box.scroll <= box.w, name + ': tidak bisa digeser ke samping');
  };

  try {
    const id = await budi.evaluate(() => Supis.social.me.id);
    await ani.evaluate((to) => Supis.social.add(to), id);
    await budi.evaluate(async () => { await Supis.social.refresh(); return Supis.social.answer(Supis.social.incoming[0].id, true); });
    await ani.evaluate(() => Supis.social.refresh());
    step('ani dan budi berteman');

    /* Snake: game berskor */
    if (!only || only === 'snake') {
    await challenge('snake');
    await shot(ani, 'snake-hitung');
    await both(playing);
    await both((page) => layout(page, 'snake'));
    await ani.waitForTimeout(1200);
    await both((page) => shot(page, 'snake-main-' + (page === ani ? 'laptop' : 'hp')));
    await both((page) => tap(page, 'enough')); // ularnya menabrak dinding sendiri
    await both((page) => page.waitForSelector('.arena-final', { timeout: 30000 }));
    const scores = await both((page) => page.$$eval('.arena-final b', (list) => list.map((node) => node.textContent)));
    assert.deepEqual(scores[0], [...scores[1]].reverse(), 'kedua layar melihat skor yang sama');
    await both((page) => shot(page, 'snake-hasil-' + (page === ani ? 'laptop' : 'hp')));
    step('snake: tantang, main, dan hasil yang sama di kedua layar ' + scores[0].join(' - '));
    await budi.click('[data-tool="exit"]');
    await until(ani, () => /keluar/.test(document.querySelector('.arena-card .overlay-title').textContent));
    step('teman keluar terlihat di layar lawan');
    }

    /* Sudoku: papannya dari tombol, jadi teman melihat peta kotak yang terisi */
    if (only === 'sudoku') {
      await challenge('sudoku');
      await both(playing);
      await both((page) => layout(page, 'sudoku'));
      const free = await ani.evaluate(() => [...document.querySelectorAll('.sdk-cell')].findIndex((cell) => !cell.textContent.trim()));
      await ani.click('.sdk-cell >> nth=' + free);
      await ani.click('.sdk-key >> nth=0');
      await until(budi, () => document.querySelectorAll('.arena-mask i[data-cell="2"]').length === 1);
      await both((page) => shot(page, 'sudoku-main-' + (page === ani ? 'laptop' : 'hp')));
      step('sudoku: isian lawan terlihat di petanya');
    }

    /* Tic Tac Toe: satu papan, bergiliran */
    if (!only || only === 'tictactoe') {
    await challenge('tictactoe');
    await both(playing);
    await both((page) => layout(page, 'tictactoe'));
    const move = async (from, to, index) => {
      await until(from, () => document.querySelector('.ttt-status').textContent.includes('Giliranmu'));
      await from.click('.ttt-tile >> nth=' + index);
      await until(to, (n) => document.querySelectorAll('.ttt-tile')[n].dataset.mark, index);
    };
    await budi.click('.ttt-tile >> nth=8', { force: true });
    assert.equal(await budi.evaluate(() => document.querySelectorAll('.ttt-tile')[8].dataset.mark), undefined, 'bukan gilirannya');
    await move(ani, budi, 0);
    await move(budi, ani, 3);
    await both((page) => shot(page, 'ttt-main-' + (page === ani ? 'laptop' : 'hp')));
    await move(ani, budi, 1);
    await move(budi, ani, 4);
    await move(ani, budi, 2);
    await both((page) => page.waitForSelector('.arena-card [data-arena="rematch"]'));
    assert.equal(await title(ani), 'Kamu menang!');
    assert.equal(await title(budi), 'ani menang');
    await both((page) => shot(page, 'ttt-hasil-' + (page === ani ? 'laptop' : 'hp')));
    step('tictactoe: bergiliran di satu papan dan pemenangnya cocok');

    await both((page) => tap(page, 'rematch'));
    await both(playing);
    await move(budi, ani, 4);
    step('tictactoe: ronde kedua budi yang mulai');
    await budi.reload();
    await tap(budi, 'ready');
    await tap(ani, 'ready');
    await both(playing);
    await move(ani, budi, 4);
    step('tictactoe: teman memuat ulang halaman, ronde baru dimulai');

    }

    const rows = (site.app.sheets.get('Battles') || { rows: [] }).rows.slice(1).map((row) => [row[4], row[1], row[8]]);
    assert.deepEqual(rows.map((row) => row[0]), only ? [only].filter((game) => game !== 'sudoku') : ['snake', 'tictactoe']);
    if (!only || only === 'tictactoe') assert.deepEqual(rows.at(-1), ['tictactoe', 1, 'host']);
    step('hasilnya tercatat di server ' + JSON.stringify(rows));

    /* Undangan tetap terbawa bila harus masuk dulu */
    const guest = await (await browser.newContext({ serviceWorkers: 'block' })).newPage();
    await guest.goto(site.base + 'games/snake.html?battle=abcdefgh1234');
    await guest.waitForURL(/masuk\.html/);
    assert.equal(new URL(guest.url()).searchParams.get('next'), 'games/snake.html?battle=abcdefgh1234');
    step('undangan tetap terbawa lewat halaman masuk');
    assert.deepEqual(issues, []);
  } catch (error) {
    await both((page) => Promise.resolve(shot(page, 'gagal-' + (page === ani ? 'ani' : 'budi'))).catch(() => {}));
    console.error(error, issues);
    process.exitCode = 1;
  }
  await browser.close();
  site.close();
})();
