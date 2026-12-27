/* Uji gold saat server belum diperbarui dan ada tab versi lama yang belum mengenal game baru.
   Jalankan dengan node tests/gold-sync.js dan playwright-core. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { load, downgrade } = require('../backend/test/mock-test');

const root = path.join(__dirname, '..');
const NEW_GAME = 'golf-mini';
const app = load();
app.context.setup();
let oldSite = false;
let base;

const server = http.createServer((req, res) => {
  if (req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(app.raw(body))));
    return;
  }
  const file = path.join(root, req.url.split('?')[0]);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  let data = fs.readFileSync(file);
  if (file.endsWith('config.js')) {
    data = data.toString().replace(/API_URL: '[^']*'/, "API_URL: '" + base + "api'");
    if (oldSite) data += "\nSupis.games = Supis.games.filter((game) => game.id !== '" + NEW_GAME + "');";
  }
  const type = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml' }[file.split('.').pop()];
  res.writeHead(200, { 'Content-Type': type || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(data);
});

const state = (page) => page.evaluate(() => [Supis.wallet.balance, Supis.account.held]);
const refresh = (page) => page.evaluate(() => Supis.account.refresh());

async function run() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const issues = [];
  try {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const open = async (old) => {
      oldSite = old;
      const page = await context.newPage();
      page.on('pageerror', (error) => issues.push(error.message));
      await page.goto(base + 'akun.html');
      await page.waitForFunction(() => window.Supis && Supis.wallet && Supis.ui);
      return page;
    };
    const rules = app.context.GAMES[NEW_GAME];
    delete app.context.GAMES[NEW_GAME]; // Code.gs belum di-deploy ulang
    const upgrade = downgrade(app);

    const login = await open(false);
    await login.evaluate(() => Supis.account.register({ username: 'uji.gold', password: 'Rahasia123' }));
    await login.waitForURL('**/index.html').catch(() => {});
    await login.close();

    const old = await open(true);
    const page = await open(false);
    await page.evaluate((game) => {
      for (let i = 0; i < 12; i++) {
        document.dispatchEvent(new CustomEvent('supis:finish', { detail: {
          id: Supis.uid(), game, mode: 'lv1-s3', result: 'win', score: 9000, seconds: 60, at: new Date().toISOString(),
        } }));
      }
    }, NEW_GAME);
    await page.waitForFunction(() => Supis.account.held === 12);
    assert.deepEqual(await state(page), [360, 12]);
    await page.close(); // tidak ada lagi tab yang mengingat rondenya

    await refresh(old);
    await refresh(old);
    const later = await open(false);
    assert.deepEqual(await state(later), [360, 12]);
    console.log('Tab versi lama tidak menghapus gold dan ronde game baru.');

    // Keadaan yang ditinggalkan versi 7: gold terlanjur 0, rondenya masih di kunci lama.
    await old.close();
    await later.evaluate(() => {
      const { store, account } = Supis;
      const id = account.profile;
      const held = store.get('account:kept:' + id);
      const { ids } = store.get('account:purse:' + id);
      localStorage.removeItem('supis:account:kept:' + id);
      localStorage.removeItem('supis:account:purse:' + id);
      localStorage.setItem('supis:account:held:' + id, JSON.stringify(held));
      localStorage.setItem('supis:account:gold:' + id, JSON.stringify({ total: 0, ids }));
    });
    await later.close();
    const healed = await open(false);
    assert.deepEqual(await state(healed), [360, 12]);
    await refresh(healed);
    assert.deepEqual(await state(healed), [360, 12]);
    console.log('Gold yang terlanjur 0 di versi 7 pulih saat halaman dibuka.');

    app.context.GAMES[NEW_GAME] = rules;
    upgrade();
    await refresh(healed);
    await healed.waitForFunction(() => Supis.account.held === 0 && Supis.account.pending === 0);
    assert.deepEqual(await state(healed), [360, 0]);
    const token = await healed.evaluate(() => Supis.store.get('session').token);
    assert.equal(app.post({ action: 'history', token }).gold, 360);
    console.log('Setelah Code.gs diperbarui, semua ronde dan gold sampai di server.');
    assert.deepEqual(issues, []);
  } finally {
    await browser.close();
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
