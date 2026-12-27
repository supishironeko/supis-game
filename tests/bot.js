/* Uji lawan AI di Chrome. node tests/bot.js [--shots <folder>] [--level medium] [--seconds 25] [id game...]
   Lomba skor memeriksa bot di iframe. Duel memeriksa arena bersama, tanpa iframe dan misi.
   Keputusan AI tiap duel juga diuji di tests/duel-*.js. */
'use strict';
const { chromium } = require('playwright-core');
const { serve } = require('./lib');
const fs = require('node:fs');
const path = require('node:path');
const { freemem } = require('node:os');

const args = process.argv.slice(2);
const take = (name, fallback) => {
  const at = args.indexOf('--' + name);
  return at === -1 ? fallback : args.splice(at, 2)[1];
};
const shots = take('shots', '');
const level = take('level', 'medium');
const seconds = Number(take('seconds', 25));
const all = fs.readdirSync(path.join(__dirname, '..', 'games')).map((file) => file.replace('.html', '')).filter((id) => id !== 'tictactoe');
const ids = args.length ? args : all;

async function check(browser, base, id) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
  const issues = [];
  let best = 0;
  let cleared = false;
  let ends = 0;
  let direct = false;
  try {
    const page = await context.newPage();
    page.on('pageerror', (error) => issues.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') issues.push(message.text()); });
    await page.exposeFunction('botSays', (data) => {
      if (data.type === 'ready' && !data.able) issues.push('belum punya otak AI (shell.bot)');
      if (data.type === 'live' || data.type === 'end') best = Math.max(best, data.score || 0);
      if (data.type === 'end') { ends += 1; cleared = cleared || data.cleared; }
    });
    await page.addInitScript(() => {
      if (window.top === window) window.addEventListener('message', (event) => { if (event.data && event.data.supis) window.botSays(event.data); });
    });
    await page.goto(base + 'games/' + id + '.html');
    await page.evaluate((ai) => Supis.store.set('arena', { ai, minutes: 1 }), level);
    await page.reload();
    direct = await page.evaluate(id => Boolean(Supis.games.find(g => g.id === id).duel), id);
    if (direct && await page.locator('.level-select:visible, [name="arena-time"]:visible').count()) issues.push('misi atau waktu muncul di duel');
    await page.click('.arena-option label:has([value="ai"])');
    await page.click('[data-action="primary"]');
    await page.waitForSelector('.arena[data-kind="ai"]');
    if (direct) {
      await page.waitForSelector('.arena-duel #game[data-state="playing"]');
      if (await page.locator('.arena-frame, .arena-screen, .hud:visible, .level-select:visible').count()) issues.push('arena masih terbagi atau berlevel');
      await page.waitForTimeout(800);
      if (shots) await page.screenshot({ path: path.join(shots, id + '.png') });
      await page.click('[data-tool="pause"]');
      await page.waitForSelector('#game[data-state="paused"]');
      if (await page.locator('.level-mission:visible, [data-action="overlay-restart"]:visible').count()) issues.push('jeda masih menampilkan misi');
      await page.click('[data-tool="pause"]');
      await page.waitForSelector('#game[data-state="playing"]');
      await page.click('[data-tool="exit"]');
      await page.click('[data-tool="exit"]');
      await page.waitForSelector('.arena-card[data-kind="lose"] [data-arena="rematch"]');
      ends++;
    } else {
      await page.waitForTimeout(3500);
      const until = Date.now() + seconds * 1000;
      if (shots) {
        await page.waitForTimeout(Math.min(6000, seconds * 500));
        await page.screenshot({ path: path.join(shots, id + '.png') });
      }
      while (Date.now() < until && !cleared) await page.waitForTimeout(250);
    }
  } catch (error) {
    issues.push(error.message.split('\n')[0]);
  }
  await context.close();
  const ok = !issues.length && (direct ? ends > 0 : best > 0 || cleared);
  console.log((ok ? 'ok    ' : 'GAGAL ') + id.padEnd(18) + (direct ? ' duel AI' : ' skor ' + String(best).padStart(7)) + (cleared ? '  tuntas' : '') + '  ronde selesai ' + ends + (issues.length ? '  ' + [...new Set(issues)].slice(0, 3).join(' | ') : ''));
  return ok;
}

(async () => {
  const { base, close } = await serve({ api: false });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const queue = ids.slice();
  let failed = 0;
  const pages = Math.max(1, Math.min(4, queue.length, Math.floor(freemem() / 1e9))); // tiap arena berisi dua game, jadi mengikuti RAM bebas
  await Promise.all(Array.from({ length: pages }, async () => {
    while (queue.length) if (!(await check(browser, base, queue.shift()))) failed += 1;
  }));
  await browser.close();
  close();
  console.log(ids.length - failed + '/' + ids.length + ' AI lulus di tingkat ' + level + '.');
  if (failed) process.exitCode = 1;
})();
