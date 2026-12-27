/* Uji integrasi Chrome. Jalankan dengan node tests/arcade.js dan playwright-core.
   Hanya berkas statis di daftar offline dan tiruan Apps Script yang dilayani. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { chromium } = require('playwright-core');
const { load, downgrade } = require('../backend/test/mock-test');
const root = path.join(__dirname, '..');
const app = load();
app.context.setup();
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const files = new Set(['sw.js', ...Array.from(sw.matchAll(/^  '([^']+)',$/gm), m => m[1])]);
const types = {
  html: 'text/html', css: 'text/css', js: 'text/javascript', webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2',
};
let base;
const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api') {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(app.raw(body)));
    });
    return;
  }
  const file = req.url.split('?')[0].replace(/^\/supis-game\//, '') || 'index.html';
  if (!files.has(file)) return res.writeHead(404).end();
  let data = fs.readFileSync(path.join(root, file));
  if (file === 'js/config.js') {
    data = data.toString().replace(/API_URL: '[^']*'/, "API_URL: '" + new URL('/api', base).href + "'");
    assert.ok(!data.includes('script.google.com'));
  }
  res.writeHead(200, { 'Content-Type': types[file.split('.').pop()], 'Cache-Control': 'no-store' });
  res.end(data);
});

const issues = [];
const primary = '[data-action="primary"]';
const ready = '#game[data-state="ready"]';
const playing = '#game[data-state="playing"]';
const v7Games = ['tambang-kilau', 'pusaran-permata', 'gelembung-sihir', 'panah-angin', 'koki-kilat', 'taktik-ranjau', 'labirin-cahaya', 'golf-mini', 'jatuh-warna', 'serbu-bintang'];
const games = [...v7Games, 'benteng-prisma', 'menara-gema', 'laga-pantul', 'kilat-kartu', 'lompat-awan', 'orbit-rona', 'raja-palung', 'embun-langit'];
const levelCounts = {
  'tambang-kilau': 50, 'pusaran-permata': 50, 'gelembung-sihir': 50, 'panah-angin': 50, 'koki-kilat': 50,
  'taktik-ranjau': 50, 'labirin-cahaya': 50, 'golf-mini': 50, 'jatuh-warna': 50, 'serbu-bintang': 50,
};
const password = 'Tes7' + randomUUID();
async function player(browser, mobile) {
  const ctx = await browser.newContext(mobile
    ? { isMobile: true, hasTouch: true, viewport: { width: 375, height: 812 } }
    : { viewport: { width: 1280, height: 760 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => issues.push(error.message));
  page.on('response', r => { if (r.status() >= 400) issues.push(r.url()); });
  page.on('console', m => { if (m.type() === 'error' || m.text().includes('Contoh skin gagal')) issues.push(m.text()); });
  await page.goto(base + 'games/embun-langit.html');
  await page.waitForSelector('.booth-next');
  assert.equal(await page.locator('.booth-next b').innerText(), 'Embun Langit');
  if (!mobile) await page.click('#tab-login');
  await page.fill('[name="username"]', 'pemain.uji');
  await page.fill('[name="password"]', password);
  await page.click('form [type="submit"]');
  await page.waitForSelector(ready);
  return page;
}

async function campaign(page) {
  const before = app.context.GAMES['embun-langit'];
  delete app.context.GAMES['embun-langit']; // seperti server sebelum pembaruan
  const upgrade = downgrade(app);
  await page.tap('.level-select');
  assert.equal(await page.locator('.level-tile').count(), 50);
  assert.equal(await page.locator('.level-tile:disabled').count(), 49);
  await page.tap('.level-tile[data-level="1"]');
  await page.tap(primary);
  await page.tap('.toolbar [data-action="levels"]');
  await page.waitForSelector('#game[data-state="paused"]');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.level-map', { state: 'hidden' });
  await page.tap(primary);
  await page.waitForSelector(playing);
  const box = await page.locator('canvas').boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.19);
  await page.waitForSelector('.overlay[data-kind="win"]');
  await page.waitForFunction(() => Supis.account.held === 1);
  await page.waitForTimeout(520);
  assert.equal(await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {
    code: 'Enter', repeat: true, bubbles: true, cancelable: true,
  }))), false);
  assert.equal(await page.locator('.level-select .lit').count(), 3);
  assert.equal(await page.evaluate(() => Supis.wallet.balance), 9);
  await page.tap(primary);
  await page.waitForSelector(ready);
  assert.equal(await page.locator('[data-hud="level"]').innerText(), '2/50');
  await page.reload();
  await page.waitForSelector(ready);
  assert.equal(await page.locator('[data-hud="level"]').innerText(), '2/50');
  app.context.GAMES['embun-langit'] = before;
  upgrade();
  await page.evaluate(() => Supis.account.refresh());
  assert.deepEqual(await page.evaluate(() => [Supis.account.held, Supis.wallet.balance, Supis.account.history()[0].mode]), [0, 9, 'lv1-s3']);
  console.log('Login, kunci level, jeda, sentuh, menang, lanjut, muat ulang, dan sinkronisasi setelah pembaruan lulus.');
}

async function shop(page) {
  // Ronde uji untuk membayar sepuluh skin v7, tanpa mengubah dompet di browser.
  const token = await page.evaluate(() => Supis.store.get('session').token);
  const entries = Array.from({ length: 18 }, () => ({
    id: randomUUID(), game: 'raja-palung', result: 'over', score: 7200, seconds: 125, at: new Date().toISOString(),
  }));
  assert.equal(app.post({ action: 'saveHistory', token, entries }).saved.length, entries.length);
  await page.evaluate(() => Supis.account.refresh());
  await page.goto(base + 'toko.html');
  assert.equal(await page.locator('.skin').count(), await page.evaluate(() => Supis.games.reduce((sum, game) => sum + (game.skins || []).length, 0)));
  const buy = app.context.ACTIONS.buy;
  delete app.context.ACTIONS.buy; // server lama belum punya toko
  for (const id of v7Games) {
    const shelf = page.locator('#' + id);
    await shelf.scrollIntoViewIfNeeded();
    const distinct = await page.evaluate(game => {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 120;
      return new Set(Supis.skins.list(game).map(({ id }) => {
        const ctx = c.getContext('2d');
        ctx.save();
        Supis.skins.preview(game, ctx, 160, 120, id, 1.5);
        ctx.restore();
        return c.toDataURL();
      })).size;
    }, id);
    assert.equal(distinct, 4, '4 distinct skins for ' + id);
    await shelf.getByText('Beli 100 gold', { exact: true }).tap();
    await shelf.getByText('Ya, beli', { exact: true }).tap();
    await page.waitForTimeout(550);
    await shelf.getByText('Pakai saja', { exact: true }).tap();
    await page.waitForFunction(game => Supis.skins.current(game) === Supis.skins.list(game)[1].id, id);
  }
  assert.equal(await page.evaluate(() => Supis.wallet.pending), v7Games.length);
  assert.equal(app.post({ action: 'history', token }).purchases.length, 0);
  app.context.ACTIONS.buy = buy;
  await page.evaluate(() => Supis.account.refresh());
  await page.waitForFunction(() => Supis.wallet.pending === 0);
  assert.equal(await page.evaluate(() => Supis.wallet.balance), 18 * 60 + 9 - v7Games.length * 100);
  assert.equal(app.post({ action: 'history', token }).purchases.length, v7Games.length);
  console.log('40 pratinjau skin baru berbeda, beli, pakai dan sinkronisasi 10 skin dari server lama lulus.');
}

async function rounds(page, offline) {
  await page.goto(base);
  const ids = await page.locator('.cab').evaluateAll(items => items.map(e => e.dataset.game));
  assert.deepEqual(ids.slice().sort(), await page.evaluate(() => Supis.games.map((game) => game.id).sort()));
  for (const id of offline ? v7Games : ids) {
    await page.goto(base + 'games/' + id + '.html');
    await page.waitForSelector(ready);
    if (await page.locator('#game.is-duel').count()) {
      await page.click('.arena-option label:has([value="solo"])');
      assert.equal(await page.locator('.level-select:visible').count(), 1, id + ' menyimpan tantangan solo');
    }
    if (v7Games.includes(id)) {
      assert.equal(await page.locator('.option:not(.arena-option) .option-choice').count(), 3, '3 difficulty choices for ' + id);
      await page.click('.level-select');
      assert.equal(await page.locator('.level-tile').count(), levelCounts[id], 'level count for ' + id);
      await page.keyboard.press('Escape');
      await page.waitForSelector('.level-map', { state: 'hidden' });
    }
    await page.click(primary);
    await page.waitForSelector(playing);
    if (id === 'tambang-kilau' || id === 'gelembung-sihir' || id === 'panah-angin' || id === 'golf-mini' || id === 'jatuh-warna' || id === 'serbu-bintang' || id === 'labirin-cahaya') {
      await page.keyboard.press('Space');
      await page.waitForTimeout(160);
    }
    if (id === 'pusaran-permata' || id === 'taktik-ranjau') {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(120);
    }
    if (id === 'koki-kilat') {
      await page.keyboard.press('Digit1');
      await page.keyboard.press('Digit2');
      await page.waitForTimeout(120);
    }
    if (id === 'orbit-rona') {
      await page.keyboard.press('Space');
      await page.waitForFunction(() => Number(document.querySelector('[data-hud="score"]').textContent) > 0);
      await page.click('[data-action="levels"]');
      assert.equal(await page.locator('.level-tile').count(), 50);
      await page.keyboard.press('Escape');
      await page.click(primary);
    }
    if (id === 'raja-palung') {
      await page.keyboard.down('ArrowRight');
      await page.keyboard.press('Space');
      await page.waitForTimeout(200);
      await page.keyboard.up('ArrowRight');
    }
    if (v7Games.includes(id)) {
      await page.click('[data-action="pause"]');
      await page.waitForSelector('#game[data-state="paused"]');
      await page.click('[data-action="overlay-restart"]');
      await page.waitForSelector(playing);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no overflow on ' + id);
    }
  }
  console.log(offline ? 'Sepuluh game baru v7 bisa dimainkan offline.' : 'Start semua game, kesulitan, level, input, jeda dan restart lulus.');
}

async function run() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port + '/supis-game/';
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const phone = await player(browser, true);
    await campaign(phone);
    await shop(phone);
    await phone.context().close();
    const desktop = await player(browser, false);
    await desktop.evaluate(() => Supis.account.refresh());
    await desktop.waitForFunction(() => document.querySelector('[data-hud="level"]').textContent === '2/50');
    assert.deepEqual(await desktop.evaluate(() => [Supis.wallet.balance, Supis.wallet.spent]), [18 * 60 + 9 - v7Games.length * 100, v7Games.length * 100]);
    await desktop.goto(base + 'akun.html#riwayat');
    await desktop.selectOption('#filter', 'embun-langit');
    assert.match(await desktop.locator('.rounds-list').innerText(), /Level 1 · 3 bintang/);
    console.log('Progres, riwayat dan pembelian di perangkat kedua lulus.');
    await rounds(desktop, false);
    const cached = await desktop.evaluate(async () => {
      await navigator.serviceWorker.ready;
      return (await caches.keys()).filter(k => k.startsWith('supis-game-'));
    });
    assert.equal(cached.length, 1);
    await desktop.context().setOffline(true);
    await rounds(desktop, true);
    await desktop.context().setOffline(false);
    const next = await desktop.context().newPage();
    await next.goto(base + 'akun.html');
    await next.getByRole('button', { name: 'Keluar', exact: true }).click();
    await next.waitForURL('**/masuk.html');
    await desktop.waitForURL('**/masuk.html?next=*');
    await desktop.click('#tab-register');
    await desktop.fill('[name="username"]', 'pemain.kedua');
    await desktop.fill('[name="password"]', password);
    await desktop.click('form [type="submit"]');
    await desktop.waitForSelector(ready);
    assert.equal(await desktop.locator('[data-hud="level"]').innerText(), '1/50');
    assert.equal(await desktop.evaluate(() => Supis.wallet.spent), 0);
    console.log('Pergantian akun di tab lain menjaga pemisahan bintang dan skin.');
    assert.deepEqual(issues, []);
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error, issues); process.exitCode = 1; }).finally(() => server.close());
