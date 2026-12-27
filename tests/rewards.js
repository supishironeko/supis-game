/* Uji hadiah (docs/HADIAH.md). node tests/rewards.js menguji aturan dan sinkronisasi di Node, tanpa Chrome:
   beberapa perangkat dan tab palsu menjalankan account.js, wallet.js, dan rewards.js yang asli melawan tiruan server.
   Tambahkan --layar untuk menguji tampilannya juga (butuh playwright-core, jalankan lewat tests/antre.js). */
'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load, downgrade } = require('../backend/test/mock-test');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const OLD_COMMIT = 'b1f95da'; // versi 9, sebelum ada hadiah
const DAY = 86400000;
const PASSWORD = 'Rahasia123';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function until(check, name) {
  for (let i = 0; i < 200; i++) {
    if (check()) return;
    await sleep(25);
  }
  assert.fail('tidak pernah terjadi: ' + name);
}

/* ---------- Perangkat palsu ---------- */

/** Satu browser. Semua tab di dalamnya memakai LocalStorage yang sama. */
function browser(app, { ahead = 0 } = {}) {
  const data = new Map();
  const tabs = [];
  const state = { online: true, calls: [] };

  /** version: 'baru', 'lama' (kode versi 9), atau 'nanti' (versi yang punya game di luar GAMES). */
  function open(version = 'baru') {
    const doc = new EventTarget();
    const win = new EventTarget();
    class TabDate extends Date {
      constructor(...args) {
        if (args.length) super(...args);
        else super(TabDate.now());
      }
      static now() { return Date.now() + app.clock.offset + ahead; }
    }
    const storage = {
      getItem: (key) => (data.has(key) ? data.get(key) : null),
      setItem(key, value) {
        data.set(key, String(value));
        for (const tab of tabs) if (tab.win !== win) setImmediate(() => { if (!tab.closed) tab.win.dispatchEvent(Object.assign(new Event('storage'), { key })); });
      },
      removeItem: (key) => data.delete(key),
    };
    const tab = { win, closed: false, get gold() { return win.Supis.wallet.balance; } };
    const context = vm.createContext(Object.assign(win, {
      window: win, document: doc, localStorage: storage, location: { pathname: '/index.html' }, navigator: { get onLine() { return state.online; } },
      matchMedia: () => ({ matches: false }), setTimeout: (fn, ms) => setTimeout(() => { if (!tab.closed) fn(); }, ms), clearTimeout, console, crypto: globalThis.crypto,
      CustomEvent, Event, AbortController, Date: TabDate, performance,
      fetch: async (url, { body }) => {
        await sleep(2);
        if (!state.online || tab.closed) throw new Error('offline');
        state.calls.push(JSON.parse(body));
        const answer = app.raw(body);
        await sleep(2);
        return { json: async () => answer };
      },
    }));
    const source = (file) => (version === 'lama' ? execFileSync('git', ['show', OLD_COMMIT + ':' + file], { cwd: root, encoding: 'utf8' }) : read(file));
    let config = source('js/config.js').replace(/API_URL: '[^']*'/, "API_URL: 'http://uji.invalid/api'");
    if (version === 'nanti') config += "\nSupis.games = Supis.games.concat({ id: 'kota-awan', title: 'Kota Awan', levels: 60, gold: { per: 10, max: 60 }, scores: [{ key: 'kota-awan', order: 'high' }] });";
    vm.runInContext(config, context);
    for (const file of ['js/core.js', 'js/account.js', 'js/wallet.js'].concat(version === 'lama' ? [] : 'js/rewards.js')) vm.runInContext(source(file), context, { filename: version + '/' + file });
    const { Supis } = win;
    Object.assign(tab, {
      Supis,
      close() { tab.closed = true; tabs.splice(tabs.indexOf(tab), 1); },
      /** Selesaikan satu ronde, seperti yang dikirim core.js. */
      play(more) {
        doc.dispatchEvent(new CustomEvent('supis:finish', { detail: Object.assign({ id: Supis.uid(), game: 'snake', mode: '', result: 'over', score: 200, seconds: 60, at: new TabDate().toISOString() }, more) }));
      },
      async sync() {
        assert.equal((await Supis.account.refresh()).ok, true);
        await until(() => Supis.account.pending === 0 && Supis.account.status === 'idle', 'antrean habis');
      },
    });
    tabs.push(tab);
    return tab;
  }
  return { open, state, data };
}

const enter = async (tab, action, username) => {
  assert.equal((await tab.Supis.account[action]({ username, password: PASSWORD })).ok, true, username);
  if (tab.Supis.rewards) await until(() => tab.Supis.rewards.ready, 'hadiah siap');
};
const serverGold = (app, tab) => app.post({ action: 'history', token: tab.Supis.store.get('session').token }).gold;
/** Gold di perangkat sama dengan server, dan server tidak punya kunci ganda. */
function settled(app, tabs, gold, name) {
  for (const tab of tabs) {
    assert.equal(tab.gold, gold, name + ': di perangkat');
    assert.equal(tab.Supis.account.held, 0, name + ': tidak ada yang tertahan');
  }
  assert.equal(serverGold(app, tabs[0]), gold, name + ': di server');
  const keys = app.sheets.get('History').rows.filter((row) => row[2] === 'hadiah').map((row) => row[1] + String(row[0]).slice(-12));
  assert.equal(new Set(keys).size, keys.length, name + ': kunci ganda');
  assert.deepEqual(app.problems, []);
}

/* ---------- Aturan ---------- */

function rules(app) {
  const tab = browser(app).open();
  const { rewards } = tab.Supis;
  assert.equal(rewards.WHEEL.reduce((sum, item) => sum + item.share, 0), 100);
  const { REWARD_GOLD, REWARD_ONCE_MAX } = app.context;
  const inside = (gold, [low, high]) => assert.ok(gold >= low && gold <= high, String(gold));
  for (const { gold } of rewards.WHEEL) inside(gold, REWARD_GOLD.rod);
  for (const gold of rewards.DAILY) inside(gold, REWARD_GOLD.har);
  assert.equal(rewards.DAILY.length, 7);
  const codes = rewards.ACHIEVEMENTS.map((item) => item.key);
  assert.equal(new Set(codes).size, codes.length);
  assert.ok(codes.length >= 38 && codes.length <= REWARD_ONCE_MAX);
  for (const item of rewards.ACHIEVEMENTS) {
    assert.match(item.key, /^pre-[a-z0-9]{8}$/);
    inside(item.gold, REWARD_GOLD.pre);
    assert.equal(typeof rewards.numbers()[item.stat], 'number', item.stat);
  }

  const seen = {};
  const none = new Set();
  const kinds = new Set();
  for (let i = 0; i < 4000; i++) {
    const day = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10).replace(/-/g, '');
    const spin = rewards.wheel(none, day);
    seen[spin.gold] = (seen[spin.gold] || 0) + 1;
    assert.deepEqual({ ...rewards.wheel(none, day) }, { ...spin }, 'hasilnya tetap');
    let edge = 0;
    for (let n = 0; n < spin.index; n++) edge += rewards.WHEEL[n].share;
    assert.ok(spin.turn * 100 > edge && spin.turn * 100 < edge + rewards.WHEEL[spin.index].share, 'jarum menunjuk hasilnya');
    const list = rewards.missions(day, none);
    assert.equal(new Set(list.map((item) => item.kind)).size, 3, 'tiga misi berbeda');
    for (const item of list) {
      kinds.add(item.kind);
      inside(item.gold, REWARD_GOLD[item.key.slice(0, 3)]);
      assert.ok(item.text && !/undefined/.test(item.text));
    }
    assert.equal(list.map((item) => item.text).join(), rewards.missions(day, none).map((item) => item.text).join());
  }
  for (const { gold, share } of rewards.WHEEL) assert.ok(Math.abs(seen[gold] / 40 - share) < 2.5, 'peluang ' + gold + ' gold: ' + seen[gold] / 40 + '%');
  assert.equal(kinds.size, 9, 'semua jenis misi muncul');

  const chain = (count, day) => new Set(Array.from({ length: count }, (_, i) => 'har-' + new Date(Date.UTC(2027, 2, 3 - 1 - i)).toISOString().slice(0, 10).replace(/-/g, '')).concat(day || []));
  assert.deepEqual([0, 1, 6, 7, 8].map((count) => rewards.daily(chain(count), '20270303').gold), [10, 15, 50, 10, 15], 'hari ke-8 mulai lagi dari peti pertama');
  assert.deepEqual([0, 79, 80, 239, 240, 3600].map((xp) => rewards.levelOf(xp).level), [1, 1, 2, 2, 3, 10]);
  tab.close();
  console.log('ok  aturan: roda sesuai peluangnya, misi dan peti tetap untuk hari yang sama, prestasi muat di batas server');
}

/* ---------- Sinkronisasi ---------- */

/** Ambil semua yang bisa diambil sekarang. Mengembalikan jumlah goldnya. */
function takeAll({ Supis: { rewards } }) {
  let gold = rewards.claim(rewards.daily().key) + rewards.claim(rewards.wheel().key);
  for (const item of rewards.missions()) if (item.complete) gold += rewards.claim(item.key);
  // Gold dari satu prestasi bisa menyelesaikan prestasi berikutnya.
  for (let last = -1; last < gold;) {
    last = gold;
    for (const item of rewards.achievements()) if (item.complete) gold += rewards.claim(item.key);
  }
  return gold;
}

async function oldServerThenNew() {
  const app = load();
  app.context.setup();
  const upgrade = downgrade(app);
  const laptop = browser(app);
  const phone = browser(app);
  const a = laptop.open();
  await enter(a, 'register', 'dua.alat');
  for (let i = 0; i < 12; i++) a.play({ game: ['snake', 'flappy-bird', 'fruit-merge'][i % 3], score: 2000, result: 'win' });
  const played = a.gold;
  const gained = takeAll(a);
  assert.ok(gained >= 10 + 5 + 20 * 3, 'hadiah laptop ' + gained);
  assert.equal(takeAll(a), 0, 'tidak bisa diambil dua kali');
  assert.equal(a.gold, played + gained);
  await a.sync();
  assert.ok(a.Supis.account.held >= 5, 'server lama: hadiah ditahan');
  assert.equal(a.gold, played + gained, 'server lama: gold tetap');
  assert.equal(serverGold(app, a), played);
  assert.equal(a.Supis.account.summary().plays, 12, 'hadiah bukan ronde');

  // HP belum tahu apa-apa soal hadiah di laptop, lalu mengambil hadiah hari yang sama.
  const b = phone.open();
  await enter(b, 'login', 'dua.alat');
  await b.sync();
  assert.equal(takeAll(b), gained);
  await b.sync();
  assert.equal(b.gold, played + gained);

  // Halaman ditutup dan dibuka lagi: semuanya masih ada.
  a.close();
  const again = laptop.open();
  assert.equal(again.gold, played + gained);
  assert.equal(takeAll(again), 0);

  upgrade();
  await b.sync();
  await until(() => b.Supis.account.held === 0, 'hadiah HP terkirim');
  await b.sync();
  await again.sync();
  await until(() => again.Supis.account.held === 0, 'hadiah laptop terkirim');
  await again.sync();
  settled(app, [again, b], played + gained, 'dua perangkat');
  assert.equal(again.Supis.account.summary().plays, 12);
  assert.ok(!('hadiah' in again.Supis.account.summary().games));

  // Keluar lalu masuk di perangkat ketiga: yang sudah diambil langsung ketahuan.
  const c = browser(app).open();
  await enter(c, 'login', 'dua.alat');
  assert.equal(takeAll(c), 0);
  settled(app, [c], played + gained, 'perangkat ketiga');
  console.log('ok  server lama lalu baru, dua perangkat mengambil hadiah hari yang sama: gold tetap ' + (played + gained));
}

async function differentAmounts() {
  const app = load();
  app.context.setup();
  const first = browser(app);
  const second = browser(app);
  const a = first.open();
  await enter(a, 'register', 'beda.jumlah');
  a.Supis.rewards.claim(a.Supis.rewards.daily().key);
  await a.sync();
  const b = second.open();
  await enter(b, 'login', 'beda.jumlah');
  app.clock.offset += DAY;
  // HP sedang offline saat laptop mengambil peti hari kedua, dan catatan petinya belum lengkap.
  second.state.online = false;
  const key = b.Supis.rewards.daily().key;
  assert.equal(b.Supis.account.rewards.claim(key, 10), true);
  assert.equal(a.Supis.rewards.claim(key), 15);
  await a.sync();
  assert.equal(b.gold, 20);
  second.state.online = true;
  await b.sync();
  await until(() => b.gold === 25, 'jumlah dari server yang dipakai');
  settled(app, [a, b], 25, 'jumlah berbeda');
  console.log('ok  peti yang sama dengan jumlah berbeda di dua perangkat: yang pertama sampai yang berlaku');
}

async function tabsAndOldVersion() {
  for (const old of [true, false]) {
    const app = load();
    app.context.setup();
    const upgrade = old ? downgrade(app) : () => {};
    const device = browser(app);
    const a = device.open();
    await enter(a, 'register', 'banyak.tab');
    const b = device.open();
    const v9 = device.open('lama');
    a.play();
    const key = a.Supis.rewards.wheel().key;
    const { gold } = a.Supis.rewards.wheel();
    const taken = [a.Supis.rewards.claim(key), b.Supis.rewards.claim(key)];
    assert.deepEqual(taken, [gold, 0], 'dua tab');
    // Tab versi lama yang mengirim antreannya, berkali-kali.
    for (let i = 0; i < 2; i++) await v9.sync();
    await v9.sync();
    assert.equal(b.gold, 10 + gold);
    a.close();
    b.close();
    await v9.sync();
    const later = device.open();
    assert.equal(later.gold, 10 + gold, 'setelah tab lama menyinkronkan');
    assert.equal(later.Supis.rewards.wheel().done, true);
    assert.equal(later.Supis.account.summary().plays, 1);
    upgrade();
    await later.sync();
    await until(() => later.Supis.account.held === 0, 'terkirim');
    await v9.sync();
    await later.sync();
    settled(app, [later], 10 + gold, 'tab versi lama');
  }
  console.log('ok  dua tab dan tab versi lama yang masih terbuka tidak menghilangkan atau menggandakan hadiah');
}

async function wrongClock() {
  const app = load();
  app.context.setup();
  const device = browser(app, { ahead: 5 * DAY });
  const a = device.open();
  await enter(a, 'register', 'jam.maju');
  a.play();
  const gold = 10 + takeAll(a);
  await a.sync();
  assert.equal(a.gold, gold, 'gold tetap walau tanggalnya belum tiba');
  assert.ok(a.Supis.account.held >= 2, 'ditahan, bukan dibuang');
  device.state.calls.length = 0;
  await sleep(500);
  assert.ok(device.state.calls.length < 5, 'tidak dikirim terus-menerus');
  app.clock.offset += 5 * DAY;
  await a.sync();
  await until(() => a.Supis.account.held === 0, 'diterima setelah harinya tiba');
  await a.sync();
  settled(app, [a], gold, 'jam maju');
  console.log('ok  jam perangkat maju 5 hari: hadiahnya menunggu, tidak hilang');
}

async function futureGame() {
  const app = load();
  app.context.setup();
  const device = browser(app);
  const next = device.open('nanti');
  await enter(next, 'register', 'game.baru');
  const other = device.open();
  device.state.online = false;
  next.play({ game: 'kota-awan', score: 420, mode: 'lv3-s2', result: 'win' });
  next.play({ game: 'kota-awan', score: 9000, mode: 'lv60-s1', result: 'win' }); // server baru mengenal 50 level
  assert.equal(next.gold, 42 + 60);
  assert.equal(other.gold, 102, 'tab yang belum mengenal gamenya memakai gold yang dicatat');
  next.close();
  device.state.online = true;
  await other.sync();
  assert.equal(other.gold, 102);
  assert.equal(other.Supis.account.held, 1);
  assert.equal(serverGold(app, other), 42);
  app.context.NEW_GAME.levels = 60;
  await other.sync();
  settled(app, [other], 102, 'game baru');
  const { rows } = app.post({ action: 'leaderboard', token: other.Supis.store.get('session').token, game: 'kota-awan' });
  assert.equal(rows[0].score, 9000);
  console.log('ok  game yang belum terdaftar di server: gold, peringkat, dan level barunya aman');
}

async function newLevelsOnOldServer() {
  const app = load();
  app.context.setup();
  downgrade(app);
  for (const game of Object.values(app.context.GAMES)) if (game.levels) game.levels = 20;
  const device = browser(app);
  const a = device.open();
  await enter(a, 'register', 'level.baru');
  for (let level = 18; level <= 30; level++) a.play({ game: 'golf-mini', mode: 'lv' + level + '-s3', result: 'win', score: 1400 });
  assert.equal(a.gold, 130);
  await a.sync();
  await a.sync();
  assert.equal(a.gold, 130, 'level di atas 20 tidak dibuang');
  assert.equal(a.Supis.account.held, 10);
  device.state.calls.length = 0;
  await sleep(500);
  assert.ok(device.state.calls.length < 5, 'tidak dikirim terus-menerus');
  for (const game of Object.values(app.context.GAMES)) if (game.levels) game.levels = 50;
  await a.sync();
  settled(app, [a], 130, 'level baru');
  console.log('ok  level 21 ke atas di server lama ditahan, lalu terkirim setelah server diperbarui');
}

async function longHistoryAndMissed() {
  const app = load();
  app.context.setup();
  const device = browser(app);
  const a = device.open();
  await enter(a, 'register', 'lama.main');
  a.play();
  const early = takeAll(a);
  await a.sync();
  for (let i = 0; i < 320; i++) a.play({ score: 0, seconds: 0 });
  await a.sync();
  const b = browser(app).open();
  await enter(b, 'login', 'lama.main');
  assert.ok(!b.Supis.account.history().some((entry) => entry.id.endsWith('pre-ronde001')), 'sudah di luar 300 entri');
  assert.equal(b.Supis.rewards.claim('pre-ronde001'), 0, 'tetap dikenali sudah diambil');
  assert.equal(b.gold, 10 + early);

  // Misi selesai kemarin tapi belum diambil.
  for (let i = 0; i < 8; i++) b.play({ game: ['snake', 'flappy-bird', 'fruit-merge', 'tower-stack', 'block-puzzle'][i % 5], score: 5000, seconds: 200, result: 'win' });
  const before = b.gold;
  const waiting = b.Supis.rewards.missions().filter((item) => item.complete && !item.done).reduce((sum, item) => sum + item.gold, 0);
  assert.ok(waiting > 0);
  app.clock.offset += DAY;
  assert.equal(b.Supis.rewards.collectMissed(), waiting);
  assert.equal(b.Supis.rewards.collectMissed(), 0);
  await b.sync();
  settled(app, [b], before + waiting, 'misi kemarin');
  console.log('ok  prestasi lama di luar 300 entri tidak bisa diambil lagi, misi kemarin tetap diberikan');
}

/* ---------- Tampilan ---------- */

async function screens() {
  const { chromium } = require('playwright-core');
  const { serve } = require('./lib');
  const shots = path.join(root, '.kerja', 'hadiah');
  const shoot = (page, name) => (fs.existsSync(shots) ? page.screenshot({ path: path.join(shots, name + '.png') }) : null);
  const site = await serve();
  const chrome = await chromium.launch({ channel: 'chrome', headless: true });
  const issues = [];
  try {
    const context = await chrome.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
    // window.tahan membuat jeda tampilan jauh lebih lama, supaya sempat diperiksa walau komputernya lambat.
    await context.addInitScript(() => {
      const real = window.setTimeout;
      window.setTimeout = (fn, ms, ...rest) => real(fn, window.tahan && ms >= 900 && ms < 10000 ? ms * 30 : ms, ...rest);
    });
    const page = await context.newPage();
    const hold = (on) => page.evaluate((value) => { window.tahan = value; }, on);
    page.setDefaultTimeout(45000);
    page.on('pageerror', (error) => issues.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') issues.push(message.text()); });
    const goldOf = () => page.evaluate(() => Supis.wallet.balance);
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

    const failed = [];
    /** Satu bagian yang gagal tidak menghalangi bagian berikutnya, karena giliran Chrome mahal. */
    const part = async (name, run) => {
      try {
        await run();
        console.log('ok  layar: ' + name);
      } catch (error) {
        failed.push(name);
        console.error('GAGAL  layar: ' + name + '\n' + error.stack);
        await shoot(page, 'gagal-' + failed.length);
      }
    };

    await page.goto(site.base + 'masuk.html', { waitUntil: 'domcontentloaded' });
    assert.deepEqual(await page.evaluate((password) => Supis.account.register({ username: 'uji.hadiah', password }), PASSWORD), { ok: true });
    await page.goto(site.base + 'index.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Supis.rewards.ready);
    await page.evaluate(() => {
      for (let i = 0; i < 25; i++) document.dispatchEvent(new CustomEvent('supis:finish', { detail: { id: Supis.uid(), game: ['snake', 'flappy-bird', 'fruit-merge', 'tower-stack', 'block-puzzle'][i % 5], mode: '', result: 'win', score: 3000, seconds: 90, at: new Date().toISOString() } }));
    });

    await part('peti, roda, dan misi di laptop', async () => {
      await page.locator('#rewards').scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await page.locator('#rewards').evaluate((node) => window.scrollTo(0, node.getBoundingClientRect().top + scrollY - 40));
      assert.equal(await page.locator('.chest-slot').count(), 7);
      assert.equal(await page.locator('.mission').count(), 3);
      await shoot(page, 'loket-laptop');

      let gold = await goldOf();
      const open = page.locator('[data-reward="harian"]');
      await open.focus();
      await hold(true);
      await page.keyboard.press('Enter');
      await page.waitForSelector('.prize.is-open');
      await page.waitForTimeout(450);
      await shoot(page, 'peti-terbuka');
      assert.equal(await goldOf(), gold + 10);
      await page.click('.prize');
      await page.waitForSelector('.prize', { state: 'detached' });
      assert.equal(await open.isDisabled(), true);
      assert.equal(await page.locator('.chest-slot.is-done').count(), 1);

      gold = await goldOf();
      const lucky = await page.evaluate(() => Supis.rewards.wheel());
      await page.click('[data-reward="roda"]');
      await page.waitForTimeout(700);
      assert.equal(await goldOf(), gold, 'hasil roda belum bocor saat masih berputar');
      await shoot(page, 'roda-berputar');
      await page.waitForSelector('.booth-box[data-booth="roda"] .prize.is-open');
      assert.equal(await goldOf(), gold + lucky.gold);
      await page.waitForTimeout(300);
      await shoot(page, 'roda-hasil');
      await page.click('.prize');
      await page.waitForSelector('.prize', { state: 'detached' });
      const pointed = await page.evaluate(() => {
        const box = document.querySelector('.wheel').getBoundingClientRect();
        for (const node of document.querySelectorAll('.wheel-needle, .wheel-rim')) node.style.pointerEvents = 'none';
        const slice = document.elementFromPoint(box.left + box.width / 2, box.top + box.height * 0.12);
        return [...document.querySelectorAll('.wheel-disc path')].indexOf(slice.closest('path'));
    });
    assert.equal(pointed, lucky.index, 'potongan di bawah jarum adalah hasilnya');

    const mission = page.locator('.mission [data-claim]').first();
    if (await mission.count()) {
      gold = await goldOf();
      const before = await page.locator('.mission.is-done').count();
      await mission.click();
      assert.ok((await goldOf()) > gold);
      assert.equal(await page.locator('.mission.is-done').count(), before + 1);
    }
    assert.ok((await wide()) <= 0);
    });

    await part('HP 320 px', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.reload();
      await page.waitForFunction(() => Supis.rewards.ready);
      await page.evaluate(() => scrollTo(0, 0));
      for (const id of ['harian', 'misi', 'roda']) {
        await page.click('[data-tab="' + id + '"]');
        assert.equal(await page.locator('.booth-box:visible').count(), 1);
        assert.ok((await wide()) <= 0, 'melebar di 320 px: ' + id);
        await page.locator('#rewards').evaluate((node) => window.scrollTo(0, node.getBoundingClientRect().top + scrollY - 60));
        await shoot(page, 'hp-' + id);
      }
    });

    await part('galeri prestasi dan riwayat hadiah', async () => {
      let gold = 0;
      await page.goto(site.base + 'akun.html#prestasi', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.award');
      await page.waitForTimeout(300);
      await shoot(page, 'hp-prestasi');
      assert.ok((await wide()) <= 0);
      gold = await goldOf();
      const all = await page.evaluate(() => Supis.rewards.achievements().filter((item) => item.complete && !item.done).reduce((sum, item) => sum + item.gold, 0));
      await page.click('.awards-bar .btn-primary');
      assert.equal(await goldOf(), gold + all);
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.getByText(/^Lihat semua/).click();
      assert.equal(await page.locator('.award').count(), await page.evaluate(() => Supis.rewards.ACHIEVEMENTS.length));
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(300);
      await shoot(page, 'laptop-prestasi');
      assert.equal(await page.locator('.board-total dd').first().innerText(), '25', 'hadiah tidak dihitung sebagai ronde');
      await page.selectOption('#filter', 'hadiah');
      assert.ok((await page.locator('.rounds-list').innerText()).includes('Hadiah harian'));
      assert.equal(await page.locator('.round:not(.is-reward)').count(), 0);
      await page.waitForFunction(() => Supis.account.pending === 0 && Supis.account.status === 'idle');
      const token = await page.evaluate(() => Supis.store.get('session').token);
      assert.equal(site.app.post({ action: 'history', token }).gold, await goldOf());
    });

    await part('kabar di halaman game dan iframe bot', async () => {
      let gold = 0;
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(site.base + 'games/snake.html', { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#game[data-state="ready"]');
      await page.waitForTimeout(1200);
      assert.equal(await page.locator('.reward-note').count(), 0, 'yang sudah lama selesai tidak dikabarkan');
      const finish = () => page.evaluate(() => { for (let i = 0; i < 25; i++) document.dispatchEvent(new CustomEvent('supis:finish', { detail: { id: Supis.uid(), game: 'snake', mode: '', result: 'over', score: 20, seconds: 5, at: new Date().toISOString() } })); });
      await page.evaluate(() => document.documentElement.classList.add('has-arena'));
      await finish(); // ronde ke-26 sampai 50: Betah di Sini
      await page.waitForTimeout(700);
      assert.equal(await page.locator('.reward-note').count(), 0, 'tidak muncul saat battle');
      await hold(true);
      await page.evaluate(() => document.documentElement.classList.remove('has-arena'));
      await page.waitForSelector('.reward-note');
      await page.waitForTimeout(500);
      await shoot(page, 'kabar-game');
      const [note, stage] = [await page.locator('.reward-note').boundingBox(), await page.locator('.stage-frame').boundingBox()];
      assert.ok(note.y + note.height <= stage.y, 'kabar tidak menutupi permainan');
      gold = await goldOf();
      await page.click('.reward-note .btn');
      assert.ok((await goldOf()) > gold);
      await page.click('[data-action="primary"]');
      await page.waitForSelector('#game[data-state="playing"]');
      assert.equal(await page.evaluate(async () => {
        const frame = document.createElement('iframe');
        frame.src = 'snake.html?bot=easy';
        document.body.append(frame);
        await new Promise((done) => { frame.onload = done; });
        return Boolean(frame.contentWindow.Supis.bot) && !frame.contentWindow.Supis.rewards && !frame.contentDocument.querySelector('.reward-news');
      }), true, 'iframe bot tanpa hadiah');
    });

    await part('sedikit gerak', async () => {
      const calm = await chrome.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const quiet = await calm.newPage();
      quiet.on('pageerror', (error) => issues.push(error.message));
      quiet.setDefaultTimeout(45000);
      await quiet.goto(site.base + 'masuk.html', { waitUntil: 'domcontentloaded' });
      assert.deepEqual(await quiet.evaluate((password) => Supis.account.register({ username: 'uji.tenang', password }), PASSWORD), { ok: true });
      await quiet.goto(site.base + 'index.html', { waitUntil: 'domcontentloaded' });
      await quiet.waitForFunction(() => Supis.rewards.ready && !document.querySelector('[data-reward="roda"]').disabled);
      await quiet.click('[data-reward="roda"]');
      await quiet.waitForSelector('.prize.is-open', { timeout: 2500 });
      assert.equal(await quiet.locator('.coins i').count(), 0);
    });
    assert.deepEqual(issues, []);
    assert.deepEqual(failed, []);
  } finally {
    await chrome.close();
    site.close();
  }
}

(async () => {
  if (!process.argv.includes('--hanya-layar')) {
    const app = load();
    app.context.setup();
    rules(app);
    await oldServerThenNew();
    await differentAmounts();
    await tabsAndOldVersion();
    await wrongClock();
    await futureGame();
    await newLevelsOnOldServer();
    await longHistoryAndMissed();
  }
  if (process.argv.some((item) => item.endsWith('layar'))) await screens();
  console.log('Semua uji hadiah lolos.');
})().then(() => process.exit(0), (error) => {
  console.error(error);
  process.exit(1);
});
