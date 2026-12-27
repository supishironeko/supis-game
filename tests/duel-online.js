/* node tests/duel-online.js [id ...]   Chrome, WebRTC asli dan server akun lokal.
   Amati paket permainan di kanal data tanpa mengubah aksi maupun simulasi. */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { serve } = require('./lib');
const path = require('node:path');

(async () => {
  const site = await serve();
  const browser = await chromium.launch({ channel: 'chrome', headless: true,
    args: ['--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const errors = [];
  const gameIds = process.argv.slice(2);
  const player = async (username, mobile) => {
    const context = await browser.newContext({ serviceWorkers: 'block', isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? { width: 375, height: 812 } : { width: 1280, height: 720 } });
    await context.addInitScript(() => {
      window.framesSent = 0;
      window.captured = 0;
      const capture = HTMLCanvasElement.prototype.captureStream;
      HTMLCanvasElement.prototype.captureStream = function (...args) { captured++; return capture.apply(this, args); };
      const send = RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send = function (raw) {
        const app = JSON.parse(raw).app;
        if (app?.data) {
          window.latest = app.data;
          window.framesSent++;
        }
        if (app?.slot?.game) window.move = app.slot.game;
        return send.call(this, raw);
      };
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('pageerror', error => { errors.push(username + ' ' + error.stack); console.error(error); });
    await page.goto(site.base + 'masuk.html');
    assert.equal((await page.evaluate(username => Supis.account.register({ username, password: 'Rahasia123' }), username)).ok, true);
    await page.goto(site.base + 'akun.html');
    await page.waitForFunction(() => Supis.social.supported && Supis.social.me);
    return page;
  };
  try {
    const [a,b] = await Promise.all([player('ani', false), player('budi', true)]);
    const both = fn => Promise.all([fn(a), fn(b)]);
    const id = await b.evaluate(() => Supis.social.me.id);
    await a.evaluate(id => Supis.social.add(id), id);
    await b.evaluate(async () => { await Supis.social.refresh(); return Supis.social.answer(Supis.social.incoming[0].id, true); });
    await a.evaluate(() => Supis.social.refresh());
    const games = gameIds.length ? gameIds : await a.evaluate(() => Supis.games.filter(g => g.realtime).map(g => g.id));
    for (const game of games) {
      console.log('Mulai', game);
      const shots = suffix => process.env.SHOTS && both(p => p.screenshot({
        path: path.join(process.env.SHOTS, game + (p === a ? '-desktop' : '-hp') + suffix + '.png') }));
      try {
        const answer = await a.evaluate(({ to, game }) => Supis.social.battle.create({
          to, game, level: 1, minutes: 3, options: { play: 'duel1' },
        }), { to: id, game });
        assert.equal(answer.ok, true, JSON.stringify(answer));
        await both(p => p.goto(site.base + 'games/' + game + '.html?battle=' + answer.battle));
        await both(p => p.locator('.arena.is-linked [data-arena="ready"]:enabled').click());
        await both(p => p.waitForSelector('.arena-duel #game[data-state="playing"]'));
        await both(p => p.waitForFunction(() => document.querySelector('.arena-card').hidden));
        if (game === 'tenis-meja') {
          await a.waitForFunction(() => window.framesSent > 4);
          await a.keyboard.press('Space');
          await a.waitForFunction(() => window.latest?.phase === 'rally');
          await b.keyboard.press('Space');
          await b.waitForFunction(() => window.latest?.input);
          await a.waitForFunction(() => window.latest?.us + window.latest?.them > 0);
          await b.waitForFunction(() => [...document.querySelectorAll('.tm-point')].some(n => Number(n.textContent) > 0));
          const points = await both(p => p.locator('.tm-point').allTextContents());
          assert.equal(points[0].length, 2);
          assert.deepEqual(points[0], points[1].reverse());
        } else if (game === 'congklak-emas' || game === 'domino-raja') {
          await a.keyboard.press('Space');
          await a.waitForFunction(() => window.move);
          await b.waitForTimeout(1200);
        } else {
          const before = await b.evaluate(() => window.framesSent);
          await b.keyboard.down('ArrowRight');
          await b.waitForFunction(prev => window.framesSent > prev + 2, before);
          await both(p => p.waitForFunction(() => window.framesSent > 8));
          const [state, command] = await both(p => p.evaluate(() => window.latest));
          assert.equal(state.seed, command.seed);
          if (game === 'balap-langit') assert.ok(state.frame[1][0] > 0 && command.steer === 1);
          if (game === 'layang-raja') assert.ok(state.kites.length === 2 && command.input.dirX === 1);
          if (game === 'hoki-neon') assert.ok(state.mallets && state.puck && command.input.x > 0);
          await b.keyboard.up('ArrowRight');
        }
        await shots('');
        await both(async p => {
          assert.equal(await p.locator('.arena-screen, .arena-frame, .arena .hud:visible').count(), 0);
          assert.equal(await p.evaluate(() => window.captured), 0);
          const rect = await p.locator('.arena .stage-canvas').first().boundingBox();
          assert.ok(rect.width > 150 && rect.y >= -1 && rect.y + rect.height <= p.viewportSize().height + 1);
        });
        await b.click('[data-tool="exit"]');
        await b.click('[data-tool="exit"]');
        await both(p => p.waitForSelector('[data-arena="rematch"]'));
        assert.deepEqual(await both(p => p.getAttribute('.arena-card', 'data-kind')), ['win', 'lose']);
        assert.deepEqual(errors, []);
        console.log('ok', game, 'satu arena, aksi dan hasil konsisten');
      } catch (error) {
        console.error(await both(p => p.evaluate(() => [document.querySelector('.arena-card')?.innerText, window.latest, window.framesSent])));
        await shots('-gagal');
        throw error;
      }
    }
  } finally { await browser.close(); site.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
