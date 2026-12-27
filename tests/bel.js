/* node tests/bel.js : bel battle. Kemenangan yang sudah terjadi saat waktu habis tetap dihitung, untuk pemain maupun AI,
   dan sesudah bel tidak ada masukan yang diterima. Gamenya tiruan kecil supaya waktunya pasti. */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { serve } = require('./lib');

// after: detik sesudah bel. score: angka di HUD selama bermain.
const ROUNDS = [
  { name: 'pemain menang sesudah bel', me: { score: 10, end: { after: 0.8, result: 'win', score: 500, stars: 3 } }, foe: { score: 900 }, title: 'Kamu menang!' },
  { name: 'AI menang sesudah bel', me: { score: 900 }, foe: { score: 10, end: { after: 0.8, result: 'win', score: 500, stars: 3 } }, title: 'Robo Tangguh menang' },
  { name: 'gagal sesudah bel, skor saat bel yang dihitung', me: { score: 40, end: { after: 0.5, result: 'lose', score: 5 } }, foe: { score: 30 }, title: 'Kamu menang!', mine: '40' },
  { name: 'tidak ada yang berubah sesudah bel', me: { score: 20 }, foe: { score: 30 }, title: 'Robo Tangguh menang', mine: '20', input: true },
  { name: 'ronde berikutnya menerima masukan lagi', me: { score: 50 }, foe: { score: 30 }, title: 'Kamu menang!', mine: '50' },
];

const STUB = `(() => {
  const S = window.Supis;
  const ROUNDS = ${JSON.stringify(ROUNDS)};
  const uji = window.__uji = { round: -1, taps: 0, moves: 0, keys: 0, pauses: 0, bellAt: 0 };
  const plan = () => ROUNDS[Math.min(uji.round, ROUNDS.length - 1)][S.bot ? 'foe' : 'me'];
  const root = document.getElementById('game');
  const shell = S.mount({
    id: 'katapel-raja', campaign: Array.from({ length: 50 }, (_, i) => ({ level: i + 1, name: 'Uji', goal: 'Uji' })), pausable: true,
    hud: [{ id: 'score', label: 'Skor', value: 0 }],
    onReady() {},
    onStart() { uji.round += 1; uji.bellAt = 0; shell.setHud('score', plan().score); },
    onPause() { uji.pauses += 1; },
  });
  const { canvas } = S.canvas(shell.stage, 400, 300, 'Uji bel');
  canvas.addEventListener('pointerdown', (event) => { uji.taps += 1; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener('pointermove', () => { uji.moves += 1; });
  shell.onKey(() => { uji.keys += 1; return true; });
  shell.loop(() => {
    if (!root.dataset.bell || uji.round < 0) return;
    uji.bellAt = uji.bellAt || performance.now();
    const { end } = plan();
    if (end && performance.now() - uji.bellAt > end.after * 1000) shell.finish(Object.assign({ title: 'Uji', message: 'Uji' }, end));
  }, () => {});
  shell.bot(() => {});
  shell.ready();
})();`;

(async () => {
  const { base, close } = await serve({ api: false });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
    await context.route('**/js/games/katapel-raja.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: STUB }));
    // Satu menit dipendekkan jadi tiga detik.
    await context.route('**/js/battle.js*', async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      const parts = body.split('room.setup.minutes * 60');
      assert.equal(parts.length, 3, 'lama ronde di battle.js berubah bentuk, sesuaikan tes ini');
      await route.fulfill({ response, body: parts.join('room.setup.minutes * 3') });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(base + 'games/katapel-raja.html');
    await page.evaluate(() => Supis.store.set('arena', { ai: 'medium', minutes: 1 }));
    await page.reload();
    await page.click('.arena-option label:has([value="ai"])');
    await page.click('[data-action="primary"]');

    for (const [index, round] of ROUNDS.entries()) {
      await page.waitForFunction((n) => window.__uji.round === n, index, { timeout: 30000 });
      const box = await page.locator('.arena-mine canvas').boundingBox();
      const spot = [box.x + box.width / 2, box.y + box.height / 2];
      const before = await page.evaluate(() => ({ ...window.__uji }));
      await page.mouse.move(...spot);
      await page.mouse.down(); // jari masih menahan saat bel berbunyi
      await page.keyboard.press('ArrowLeft');
      const live = await page.evaluate(() => ({ ...window.__uji }));
      assert(live.taps > before.taps && live.keys > before.keys, 'masukan diterima sebelum bel: ' + round.name);

      await page.waitForSelector('#game[data-bell]', { timeout: 15000 });
      const label = await page.evaluate(() => getComputedStyle(document.querySelector('.stage-frame'), '::after').content);
      assert.match(label, /Waktu habis/, 'label bel tampil');
      if (round.input) {
        const rung = await page.evaluate(() => ({ ...window.__uji }));
        assert.equal(rung.pauses, live.pauses + 1, 'seretan dilepas saat bel');
        await page.mouse.move(spot[0] + 40, spot[1] + 20, { steps: 4 });
        await page.mouse.up();
        await page.mouse.click(...spot);
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowRight');
        const after = await page.evaluate(() => ({ ...window.__uji }));
        assert.deepEqual([after.taps, after.moves, after.keys], [rung.taps, rung.moves, rung.keys], 'sesudah bel tidak ada masukan yang diterima');
      } else {
        await page.mouse.up();
      }

      await page.waitForSelector('.arena-card [data-arena="rematch"]:visible', { timeout: 15000 });
      const seen = await page.evaluate(() => ({
        title: document.querySelector('.arena-card .overlay-title').textContent,
        mine: document.querySelector('.arena-player[data-side="me"] .arena-score').textContent,
        bell: 'bell' in document.getElementById('game').dataset,
      }));
      assert.equal(seen.title, round.title, round.name);
      if (round.mine) assert.equal(seen.mine, round.mine, round.name);
      assert.equal(seen.bell, false, 'bel sudah dimatikan');
      console.log('ok  ' + round.name);
      if (index < ROUNDS.length - 1) {
        await page.waitForTimeout(700); // tombol kartu hasil terkunci sebentar supaya tidak terpencet tanpa sengaja
        await page.click('.arena-card [data-arena="rematch"]:not(:disabled)');
      }
    }
    assert.deepEqual(errors, []);
    console.log('Semua uji bel lolos.');
  } finally {
    await browser.close();
    close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
