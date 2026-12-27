/* Uji halaman Teman, panel chat, undangan, dan pilih teman di Chrome: node tests/friends-ui.js (butuh playwright-core).
   Tampilannya diuji dengan Supis.social palsu supaya tiap keadaan bisa dibuat, lalu alur dua pemain diuji dengan
   js/social.js yang asli lewat tiruan server di tests/lib.js.
   --shots <folder> : simpan tangkapan layar
   --only laptop | hp | nav | dua : jalankan satu bagian saja */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { chromium } = require('playwright-core');
const { serve } = require('./lib');

const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
const SIZES = { laptop: { width: 1280, height: 720 }, hp: { width: 375, height: 812 } };
const issues = [];
let count = 0;
const ok = (name) => {
  count += 1;
  console.log('ok  ' + name);
};

/** Supis.social palsu, dijalankan di browser. Keadaannya diatur lewat window.fake. */
function fakeSocial() {
  const params = JSON.parse(sessionStorage.getItem('fake') || '{}');
  const { Supis } = window;
  if (Supis.bot) return;
  const now = Date.now();
  const long = 'Bimasakti_Nusantara99';
  const player = (id, name, more) => Object.assign({ id, name, online: false, win: 0, lose: 0, draw: 0, chatAt: 0 }, more);
  const logs = {
    SPB0D1XX: [
      { id: 'm1', mine: false, text: 'Kemarin seru banget battle Snake-nya', at: now - 86400000 },
      { id: 'm2', mine: true, text: 'Iya, tinggal dikit lagi aku menang', at: now - 86300000 },
      { id: 'm3', mine: false, text: '<b>Ayo</b> main lagi! Aku tunggu ya, kali ini Tower Stack biar adil', at: now - 60000 },
    ],
  };
  const loaded = new Set();
  const unread = new Set(params.quiet ? [] : ['SPB0D1XX']);
  const social = {
    supported: 'supported' in params ? params.supported : true,
    me: null, friends: [], incoming: [], outgoing: [], invites: [],
    calls: [],
    unread: (id) => unread.has(id),
    get unreadCount() { return this.me ? unread.size : 0; },
    idOf: () => 'SP7K2M9X',
    async refresh() {
      await wait(params.slow || 30);
      if (params.supported === false) return { ok: false, error: 'Aksi tidak dikenali.' };
      if (params.fail) return { ok: false, error: 'Server lama menjawab. Coba lagi sebentar lagi.' };
      if (!social.me) {
        social.me = { id: 'SP7K2M9X', name: 'uji.saya' };
        if (!params.empty) {
          social.friends = [
            player('SPA0B1C2', 'citra', { win: 0, lose: 0 }),
            player('SPB0D1XX', 'budi', { online: true, win: 12, lose: 3, draw: 1, chatAt: now - 60000 }),
            player('SPQQQQ11', long, { online: true, win: 1, lose: 104, draw: 20 }),
          ];
          social.incoming = [{ id: 'SPDEWI22', name: 'dewi' }];
          social.outgoing = [{ id: 'SPEKA333', name: 'Pemain SPEKA333' }];
        }
      }
      tell();
      return { ok: true };
    },
    async find(q) {
      await wait(30);
      const all = [
        { id: 'SPFAJAR4', name: 'fajar', relation: 'none' }, { id: 'SPB0D1XX', name: 'budi', relation: 'friend' },
        { id: 'SP7K2M9X', name: 'uji.saya', relation: 'self' }, { id: 'SPGAGA55', name: 'gagal', relation: 'none' },
      ];
      return { ok: true, players: all.filter((item) => q === 'semua' || item.id === q || item.name.includes(q)) };
    },
    async add(id) {
      await wait(30);
      if (id === 'SPGAGA55') return { ok: false, error: 'Dia sudah punya terlalu banyak teman.' };
      social.outgoing = [...social.outgoing, { id, name: 'fajar' }];
      tell();
      return { ok: true, relation: 'outgoing' };
    },
    async answer(id, accept) {
      await wait(30);
      social.calls.push(['answer', id, accept]);
      const from = social.incoming.find((item) => item.id === id);
      social.incoming = social.incoming.filter((item) => item !== from);
      if (accept) social.friends = [...social.friends, player(id, from.name, { online: true })];
      tell();
      return { ok: true, relation: accept ? 'friend' : 'none' };
    },
    async remove(id) {
      await wait(30);
      social.friends = social.friends.filter((item) => item.id !== id);
      social.outgoing = social.outgoing.filter((item) => item.id !== id);
      tell();
      return { ok: true, relation: 'none' };
    },
    async leaderboard(key) {
      await wait(30);
      if (key === 'snake') return { ok: true, rows: [], me: null };
      const time = key.startsWith('sudoku-');
      const score = (index) => (time ? 95 + index * 17 : key === 'battle' ? 40 - index : 98000 - index * 3100);
      const rows = Array.from({ length: 20 }, (_, index) => ({ id: 'SPROW0' + String(index).padStart(2, '0'), name: index === 4 ? long : 'pemain' + index, score: score(index), mine: false }));
      if (key === 'battle') Object.assign(rows[2], { name: 'uji.saya', mine: true });
      return { ok: true, rows, me: key === 'battle' ? { rank: 3, score: 38 } : { rank: 47, score: time ? 725 : 1250 } };
    },
    pace: (ms) => social.calls.push(['pace', ms]),
    chat: {
      log: (id) => (loaded.has(id) && logs[id]) || [],
      async load(id) { await wait(30); loaded.add(id); tell(); return { ok: true }; },
      async send(id, text) {
        await wait(800); // cukup lama supaya keadaan "Mengirim..." terlihat di komputer yang lambat
        if (params.failChat) return { ok: false, error: 'Server tidak bisa dihubungi.' };
        const message = { id: 'm' + Math.random(), at: Date.now() };
        (logs[id] = logs[id] || []).push(Object.assign({ mine: true, text }, message));
        tell();
        return { ok: true, message };
      },
      markRead(id) { if (unread.delete(id)) tell(); },
      receive() {},
    },
    battle: {
      async create(setup) {
        await wait(60);
        social.calls.push(['create', setup]);
        if (setup.to === 'SPA0B1C2') return { ok: false, error: 'Server sedang sibuk. Coba lagi.' };
        return { ok: true, battle: 'battle-uji-12345' };
      },
      async decline(id) { social.calls.push(['decline', id]); return { ok: true }; },
      async sync() { return { ok: false, code: 'gone', error: 'Undangannya sudah tidak berlaku.' }; },
    },
  };
  function wait(ms) { return new Promise((done) => setTimeout(done, ms)); }
  function tell() { document.dispatchEvent(new CustomEvent('supis:social')); }
  Supis.social = social;
  window.fake = {
    params, social,
    say(id, text) {
      (logs[id] = logs[id] || []).push({ id: 'x' + Math.random(), mine: false, text, at: Date.now() });
      unread.add(id);
      tell();
    },
    invite(more) {
      social.invites = [Object.assign({ battle: 'undangan-1234', from: { id: 'SPB0D1XX', name: 'budi' }, game: 'tower-stack', level: 1, options: {}, minutes: 3, at: Date.now() }, more)];
      tell();
    },
    clear() { social.invites = []; tell(); },
  };
  if (!params.supported && 'supported' in params) return;
  if (!document.body.classList.contains('page-friends') && !params.fail) setTimeout(() => social.refresh(), 50);
}

async function open(browser, base, size, { fake } = {}) {
  const phone = size.width < 700;
  const context = await browser.newContext(Object.assign({ viewport: size, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] }, phone && { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }));
  if (fake) await context.route('**/js/social.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: '(' + fakeSocial + ')();' }));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (error) => issues.push('error: ' + error.message));
  page.on('console', (message) => { if (message.type() === 'error') issues.push('console: ' + message.text()); });
  page.on('request', (request) => { if (!request.url().startsWith(base) && !/^(data|blob):/.test(request.url())) issues.push('permintaan keluar: ' + request.url()); });
  return page;
}

async function register(page, base, username) {
  await page.goto(base + 'masuk.html');
  await page.waitForFunction(() => window.Supis && Supis.account);
  const answer = await page.evaluate((name) => Supis.account.register({ username: name, password: 'Rahasia' + 123 }), username);
  assert.equal(answer.ok, true, JSON.stringify(answer));
}

async function shot(page, name) {
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), animations: 'disabled' });
}

async function fits(page, name) {
  const wide = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= width) return '';
    return [...document.querySelectorAll('body *')].filter((node) => node.getBoundingClientRect().right > width + 1).slice(0, 4).map((node) => node.className || node.tagName).join(' | ') || 'lebar halaman';
  });
  assert.equal(wide, '', name + ' meluber ke samping: ' + wide);
}

/** Bilah atas: tidak ada yang bertumpuk, keluar layar, atau lebih kecil dari 44px. */
async function navFits(page, name) {
  const problems = await page.evaluate(() => {
    const items = [...document.querySelectorAll('.nav-bar > *, .nav-menu > button')].filter((node) => node.offsetWidth && !node.matches('.nav-menu'));
    const out = [];
    items.map((node) => [node, node.getBoundingClientRect()]).sort((a, b) => a[1].left - b[1].left).reduce((before, [node, box]) => {
      if (box.right > innerWidth + 0.5) out.push(node.className + ' keluar layar');
      if (before && box.left < before.right - 0.5) out.push(node.className + ' menumpuk');
      if (node.matches('.nav-button') && box.width < 44) out.push(node.className + ' sempit');
      return box;
    }, null);
    const title = document.querySelector('.nav-title');
    if (title && title.offsetWidth && title.scrollWidth > title.clientWidth + 1) out.push('judul terpotong ' + title.scrollWidth + '>' + title.clientWidth);
    if (title && title.offsetWidth && title.offsetHeight > 44) out.push('judul lebih dari dua baris');
    return out;
  });
  assert.deepEqual(problems, [], name);
}

/** Semua tombol dan tautan yang terlihat di satu kotak setinggi minimal 44px. */
async function targets(page, selector) {
  const small = await page.evaluate((root) => [...document.querySelectorAll(root + ' :is(button, a, select, input)')].filter((node) => {
    const box = node.getBoundingClientRect();
    return box.width && box.height < 43.5;
  }).map((node) => node.textContent.trim() || node.id), selector);
  assert.deepEqual(small, [], 'target sentuh terlalu kecil di ' + selector);
}

const fakeState = (page, state) => page.evaluate((value) => sessionStorage.setItem('fake', JSON.stringify(value)), state);

async function friendsPage(page, base, size) {
  const go = async (state, url = 'teman.html') => {
    await fakeState(page, state);
    await page.goto(base + url);
  };
  await go({ slow: 2500 });
  await page.waitForSelector('text=Memuat daftar teman');
  await page.waitForSelector('.friend');
  await page.waitForSelector('.rank tbody tr');
  assert.deepEqual(await page.locator('.friend .who b').allInnerTexts(), ['Bimasakti_Nusantara99', 'budi', 'citra'], 'online di atas');
  await fits(page, 'teman');
  await targets(page, 'main');
  await navFits(page, 'teman');
  assert.equal(await page.locator('.nav-news:visible').first().innerText().then((text) => text.trim()[0]), '2', 'lencana: 1 permintaan + 1 chat');
  if (SHOTS) await page.evaluate(() => document.querySelectorAll('.social-toast').forEach((node) => { node.hidden = true; }));
  await shot(page, size + '-teman');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, size + '-teman-penuh.png'), fullPage: true, animations: 'disabled' });
  ok(size + ': halaman teman, lencana, dan tata letak');

  await page.click('[data-key="copy"]');
  await page.waitForSelector('text=ID tersalin');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'SP7K2M9X');
  await page.fill('#find-input', 'ab');
  await page.click('.find-form .btn');
  await page.waitForSelector('text=minimal 3 huruf');
  await page.fill('#find-input', 'semua');
  await page.click('.find-form .btn');
  await page.waitForSelector('[data-list="found"]');
  assert.deepEqual(await page.locator('[data-list="found"] .person').evaluateAll((rows) => rows.map((row) => row.dataset.relation)), ['none', 'friend', 'self', 'none']);
  await page.click('[data-key="add:SPFAJAR4"]');
  await page.waitForSelector('text=Permintaan terkirim ke fajar');
  await page.waitForSelector('[data-list="found"] [data-relation="outgoing"]');
  await page.click('[data-key="add:SPGAGA55"]');
  await page.waitForSelector('text=terlalu banyak teman');
  await fits(page, 'hasil cari');
  await page.locator('#find').scrollIntoViewIfNeeded();
  await shot(page, size + '-cari');
  await page.click('[data-key="undo:SPFAJAR4"]');
  await page.waitForSelector('[data-list="found"] [data-key="add:SPFAJAR4"]');
  await page.click('[data-key="yes:SPDEWI22"]');
  await page.waitForSelector('.friend[data-id="SPDEWI22"]');
  ok(size + ': salin ID, cari, tambah, batalkan, terima');

  await page.click('[data-key="remove:SPDEWI22"]');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.key), 'keep:SPDEWI22', 'fokus pindah ke Batal');
  await page.locator('.friend[data-id="SPDEWI22"]').scrollIntoViewIfNeeded();
  await shot(page, size + '-hapus');
  await page.click('[data-key="keep:SPDEWI22"]');
  await page.click('[data-key="remove:SPDEWI22"]');
  await page.click('[data-key="sure:SPDEWI22"]');
  await page.waitForSelector('.friend[data-id="SPDEWI22"]', { state: 'detached' });
  ok(size + ': hapus teman dengan dua langkah');

  await page.selectOption('#rank-game', 'sudoku-easy');
  await page.waitForSelector('.rank tr[data-mine] :text("12:05")');
  assert.equal(await page.locator('.rank tr[data-mine] .rank-place').innerText(), '47');
  assert.equal(await page.locator('.rank .rank-score').first().innerText(), '1:35');
  await page.locator('.rank').scrollIntoViewIfNeeded();
  await shot(page, size + '-peringkat');
  await page.selectOption('#rank-game', 'snake');
  await page.waitForSelector('text=Papannya masih kosong');
  await page.selectOption('#rank-game', 'battle');
  await page.waitForSelector('.rank tr[data-mine] :text("38")');
  assert.equal(await page.locator('#rank-game option').count(), await page.evaluate(() => Supis.games.length) + 3);
  await fits(page, 'peringkat');
  ok(size + ': peringkat, format waktu, dan barisku');

  await page.click('[data-key="duel:SPB0D1XX"]');
  assert.equal(await page.locator('.game-grid a').count(), await page.evaluate(() => Supis.games.length));
  await targets(page, '.social-dialog');
  await shot(page, size + '-pilih-game');
  assert.equal(await page.locator('.game-grid [data-game="snake"] a').getAttribute('href'), 'games/snake.html?lawan=SPB0D1XX');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.social-dialog', { state: 'detached' });
  ok(size + ': tantang memilih game');

  await go({ empty: true, quiet: true }, 'teman.html?id=spfajar4');
  await page.waitForSelector('text=Belum ada siapa-siapa');
  await page.waitForSelector('[data-key="add:SPFAJAR4"]');
  assert.equal(await page.inputValue('#find-input'), 'SPFAJAR4');
  await shot(page, size + '-kosong');
  await go({ fail: true });
  await page.waitForSelector('.friends-notice :text("Server lama menjawab")');
  await fits(page, 'gagal');
  await shot(page, size + '-gagal');
  await go({ supported: false });
  await page.waitForSelector('text=Fitur teman belum aktif, server perlu diperbarui dulu.');
  assert.equal(await page.locator('.pass-id .visually-hidden').textContent(), 'SP7K2M9X');
  assert.equal(await page.locator('#friends-main').isVisible(), false);
  await shot(page, size + '-belum-aktif');
  ok(size + ': kosong, gagal, belum aktif, dan link undangan');
}

async function chatPanel(page, base, size) {
  await fakeState(page, {});
  await page.evaluate(() => sessionStorage.removeItem('supis:chat-toast'));
  await page.goto(base + 'games/snake.html');
  await page.waitForSelector('.social-toast[data-kind="chat"]');
  await navFits(page, 'game dengan kabar');
  await shot(page, size + '-kabar-chat');
  assert.equal(await page.locator('.toast-text b').count(), 0, 'teks chat bukan HTML');
  await page.click('.social-toast[data-kind="chat"] .btn');
  await page.waitForSelector('.chat-panel:visible');
  assert.equal(await page.locator('.social-toast').count(), 0);
  // Chat baru dianggap terbaca setelah isinya selesai dimuat, jadi tunggu lencananya turun.
  await page.waitForFunction(() => document.querySelector('.nav-friends .nav-news').innerText.trim()[0] === '1', null, { timeout: 5000 })
    .catch(() => assert.fail('chat harus jadi terbaca'));
  assert.deepEqual(await page.evaluate(() => fake.social.calls.pop()), ['pace', 4000]);
  await targets(page, '.chat-panel');
  await page.fill('#chat-input', 'Siap!');
  await page.press('#chat-input', 'Enter');
  await page.waitForSelector('.chat-message[data-state="sending"] :text("Siap!")');
  await page.waitForSelector('.chat-message[data-mine="true"][data-state="sent"] :text("Siap!")');
  assert.equal(await page.locator('.chat-text:text-is("Siap!")').count(), 1, 'pesan tidak dobel');
  await page.click('.chat-quick button >> nth=0');
  await page.waitForSelector('[data-state="sent"] .chat-text:text-is("Ayo battle!")');
  await page.evaluate(() => { fake.params.failChat = true; });
  await page.fill('#chat-input', 'Pesan ini gagal dulu');
  await page.press('#chat-input', 'Enter');
  await page.waitForSelector('.chat-message[data-state="failed"]');
  await fits(page, 'chat');
  await shot(page, size + '-chat');
  await page.evaluate(() => { fake.params.failChat = false; });
  await page.click('text=Kirim ulang');
  await page.waitForSelector('.chat-message[data-state="failed"]', { state: 'detached' });
  await page.evaluate(() => fake.say('SPB0D1XX', 'Oke gas'));
  await page.waitForSelector('.chat-text:text-is("Oke gas")');
  assert.equal(await page.evaluate(() => fake.social.unread('SPB0D1XX')), false);
  assert.equal(await page.locator('.social-toast').count(), 0, 'chat yang terbuka tidak memunculkan kabar');
  await page.press('#chat-input', 'Escape');
  assert.equal(await page.locator('.chat-panel').isVisible(), false);
  assert.deepEqual(await page.evaluate(() => fake.social.calls.pop()), ['pace', null]);
  ok(size + ': kabar chat, kirim, gagal, kirim ulang, tutup');

  // Ketikan tidak boleh sampai ke game, dan undangan tidak boleh mengganggu ronde yang berjalan.
  await page.click('[data-action="primary"]');
  await page.waitForSelector('#game[data-state="playing"]');
  await page.evaluate(() => {
    window.leaked = [];
    window.addEventListener('keydown', (event) => window.leaked.push(event.code));
    fake.invite();
  });
  await page.waitForSelector('.social-toast[data-kind="invite"]');
  assert.equal(await page.getAttribute('#game', 'data-state'), 'playing');
  assert.equal(await page.evaluate(() => document.activeElement.className), 'stage');
  await shot(page, size + '-undangan');
  await fits(page, 'undangan');
  await page.click('[data-invite="decline"]');
  assert.equal(await page.locator('.social-toast').count(), 0);
  assert.deepEqual(await page.evaluate(() => fake.social.calls.pop()), ['decline', 'undangan-1234']);
  assert.equal(await page.evaluate(() => document.activeElement.className), 'stage', 'fokus tetap di papan');
  await page.evaluate(() => Supis.chat.open({ id: 'SPB0D1XX', name: 'budi' }));
  await page.focus('#chat-input');
  await page.keyboard.type('wasd p');
  await page.keyboard.press('Escape');
  assert.deepEqual(await page.evaluate(() => window.leaked), []);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'primary', 'fokus kembali ke tombol Lanjut');
  await page.evaluate(() => Supis.chat.toggle({ id: 'SPB0D1XX', name: 'budi' }));
  assert.equal(await page.inputValue('#chat-input'), 'wasd p', 'tulisan yang belum dikirim disimpan');
  await page.evaluate(() => Supis.chat.toggle({ id: 'SPB0D1XX', name: 'budi' }));
  await page.evaluate(() => { fake.social.invites = []; fake.invite({ battle: 'undangan-5678' }); });
  await page.waitForSelector('.social-toast[data-kind="invite"]');
  await page.evaluate(() => fake.clear());
  assert.equal(await page.locator('.social-toast').count(), 0, 'undangan yang hilang ikut tertutup');
  ok(size + ': undangan dan ketikan tidak mengganggu game');

  await page.evaluate(() => fake.invite({ battle: 'undangan-9999' }));
  await Promise.all([page.waitForURL('**/games/tower-stack.html?battle=undangan-9999'), page.click('[data-invite="accept"]')]);
  ok(size + ': terima undangan membuka arena');
}

async function picker(page, base, size) {
  await page.goto(base + 'games/snake.html?lawan=SPB0D1XX');
  await page.waitForSelector('input[name="arena-mode"][value="friend"]:checked', { state: 'attached' });
  await page.click('[data-action="primary"]');
  await page.waitForSelector('.pick-row');
  assert.deepEqual(await page.locator('.pick-row').evaluateAll((rows) => rows.map((row) => row.dataset.id)), ['SPB0D1XX', 'SPQQQQ11', 'SPA0B1C2']);
  await page.click('.pick-row[data-id="SPA0B1C2"] .btn');
  await page.waitForSelector('.pick-row .row-error');
  await targets(page, '.social-dialog');
  await shot(page, size + '-pilih-teman');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.social-dialog', { state: 'detached' });
  assert.equal(await page.locator('.arena').count(), 0, 'batal tidak membuka arena');
  await page.click('[data-action="primary"]');
  await page.click('.pick-row.is-picked .btn');
  await page.waitForSelector('.arena');
  assert.ok(page.url().endsWith('?battle=battle-uji-12345'));
  await page.evaluate(() => fake.invite());
  await page.evaluate(() => Supis.chat.open({ id: 'SPB0D1XX', name: 'budi' }));
  await page.waitForSelector('.social-toast[data-kind="invite"]');
  // Chat dan undangan harus benar-benar bisa disentuh di atas arena.
  for (const selector of ['#chat-input', '[data-invite="accept"]']) {
    assert.ok(await page.evaluate((query) => {
      const node = document.querySelector(query);
      const box = node.getBoundingClientRect();
      return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === node;
    }, selector), selector + ' tertutup arena');
  }
  await fits(page, 'arena');
  await shot(page, size + '-arena');
  for (const [state, text] of [[{ empty: true, quiet: true }, 'Belum ada teman di daftarmu'], [{ fail: true }, 'Server lama menjawab'], [{ supported: false }, 'server perlu diperbarui dulu']]) {
    await fakeState(page, state);
    await page.goto(base + 'games/snake.html?lawan=SPB0D1XX');
    await page.click('[data-action="primary"]');
    await page.waitForSelector('.social-dialog :text("' + text + '")');
    await page.keyboard.press('Escape');
  }
  ok(size + ': pilih teman dan panel di atas arena');
}

async function navigation(page, base) {
  await fakeState(page, {});
  const navProblems = [];
  for (const url of ['index.html', 'teman.html', 'toko.html', 'games/snake.html', 'games/pusaran-permata.html', 'games/gelembung-sihir.html']) {
    await page.goto(base + url);
    await page.waitForFunction(() => Supis.social.me);
    await page.evaluate(() => {
      document.querySelector('.social-toasts').remove();
      document.querySelector('.nav-gold b').textContent = '12.345'; // saldo pemain lama
    });
    for (const width of [320, 360, 375, 414, 600, 700, 768, 820, 1000, 1280]) {
      await page.setViewportSize({ width, height: 740 });
      await fits(page, url + ' ' + width);
      await navFits(page, url + ' ' + width).catch((error) => navProblems.push(url + ' ' + width + ': ' + JSON.stringify(error.actual)));
      if (width <= 375 && ['index.html', 'games/pusaran-permata.html'].includes(url)) await shot(page, 'nav-' + width + '-' + url.replace(/\W/g, '-'));
    }
  }
  await page.setViewportSize(SIZES.hp);
  await page.goto(base + 'games/snake.html');
  await page.click('.toast-close');
  await page.click('.nav-toggle');
  assert.ok(await page.isVisible('.nav-extra a[href="../teman.html"]'));
  assert.deepEqual(navProblems, []);
  ok('bilah atas muat di 320 sampai 1280px');
}

/** Dua pemain sungguhan: js/social.js yang asli dan tiruan Code.gs. */
async function twoPlayers(browser, { base, app }) {
  const ani = await open(browser, base, SIZES.laptop);
  const budi = await open(browser, base, SIZES.hp);
  await register(ani, base, 'ani.uji');
  await ani.goto(base + 'teman.html');
  await ani.waitForSelector('text=Belum ada siapa-siapa');
  const id = await ani.textContent('.pass-id .visually-hidden');
  assert.match(id, /^SP[0-9A-Z]{6}$/);

  // Budi membuka link undangan sebelum punya akun: ID-nya tidak boleh hilang di gerbang login.
  await budi.goto(base + 'teman.html?id=' + id);
  await budi.waitForURL('**/masuk.html**');
  await budi.waitForSelector('[name="username"]');
  await register(budi, base, 'budi.uji');
  await budi.goto(base + 'teman.html');
  await budi.click('[data-key="add:' + id + '"]');
  await budi.waitForSelector('text=Permintaan terkirim ke ani.uji');
  await budi.waitForSelector('[data-list="outgoing"] :text("ani.uji")');
  await ani.evaluate(() => Supis.social.pace(1500));
  await ani.click('[data-list="incoming"] .btn-primary');
  await ani.waitForSelector('.friend :text("budi.uji")');
  await budi.evaluate(() => Supis.social.pace(1500));
  await budi.waitForSelector('.friend :text("ani.uji")');
  ok('dua pemain: link undangan lewat login, minta, terima');

  await ani.click('.friend .btn:has-text("Chat")');
  await ani.fill('#chat-input', 'Halo  budi, main yuk');
  await ani.press('#chat-input', 'Enter');
  await ani.waitForSelector('.chat-message[data-state="sent"]');
  assert.equal(await ani.locator('.chat-message').count(), 1);
  await budi.waitForSelector('.social-toast :text("Halo budi, main yuk")');
  await shot(budi, 'dua-kabar');
  await budi.click('.social-toast .btn');
  await budi.click('.chat-quick button >> nth=0');
  await budi.waitForSelector('.chat-message[data-mine="true"][data-state="sent"]');
  await ani.waitForSelector('.chat-message[data-mine="false"] :text("Ayo battle!")');
  assert.equal(await ani.locator('.social-toast').count(), 0);
  await budi.click('.chat-close');
  await shot(ani, 'dua-chat');
  ok('dua pemain: chat, kabar baru, dan balasan');

  await ani.click('.chat-close');
  await ani.click('.friend .btn-primary');
  await ani.click('.game-grid [data-game="snake"] a');
  await ani.waitForSelector('#game[data-state="ready"]');
  await ani.click('[data-action="primary"]');
  await ani.click('.pick-row.is-picked .btn');
  await ani.waitForSelector('.arena');
  await budi.evaluate(() => Supis.social.pace(1500));
  await budi.waitForSelector('.social-toast[data-kind="invite"]');
  await shot(budi, 'dua-undangan');
  await budi.click('[data-invite="accept"]');
  await budi.waitForURL('**/games/snake.html?battle=*');
  await budi.waitForSelector('[data-arena="ready"]');
  const since = Date.now();
  await ani.waitForSelector('[data-arena="ready"]', { timeout: 25000 });
  console.log('    lobi penantang siap setelah ' + (Date.now() - since) + ' ms');
  await ani.click('[data-tool="chat"]');
  await ani.waitForSelector('.chat-panel .chat-text:text-is("Ayo battle!")');
  await ani.click('.chat-quick button >> nth=2');
  await budi.waitForSelector('.social-toast :text("GG!")');
  await shot(ani, 'dua-arena-laptop');
  await shot(budi, 'dua-arena-hp');
  ok('dua pemain: tantang, terima, dan chat di atas arena');

  // Server lama: Code.gs belum di-deploy ulang, jadi aksi sosial tidak dikenali.
  for (const action of ['poll', 'friends', 'findplayer', 'leaderboard', 'chatlog', 'battle', 'newbattle']) delete app.context.ACTIONS[action];
  await budi.goto(base + 'teman.html');
  await budi.waitForSelector('text=Fitur teman belum aktif, server perlu diperbarui dulu.');
  assert.match(await budi.textContent('.pass-id .visually-hidden'), /^SP/);
  await budi.goto(base + 'games/snake.html');
  await budi.click('input[name="arena-mode"][value="friend"]');
  await budi.click('[data-action="primary"]');
  await budi.waitForSelector('.social-dialog :text("server perlu diperbarui dulu")');
  ok('server lama: pesan yang jelas, ID tetap tampil');
  await ani.context().close();
  await budi.context().close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const site = await serve();
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '';
  try {
    for (const [name, size] of Object.entries(SIZES)) {
      if (only && only !== name) continue;
      const page = await open(browser, site.base, size, { fake: true });
      await register(page, site.base, 'uji.' + randomUUID().slice(0, 6));
      await friendsPage(page, site.base, name);
      await chatPanel(page, site.base, name);
      await picker(page, site.base, name);
      await page.context().close();
    }
    if (!only || only === 'nav') {
      const page = await open(browser, site.base, SIZES.laptop, { fake: true });
      await register(page, site.base, 'uji.' + randomUUID().slice(0, 6));
      await navigation(page, site.base);
      await page.context().close();
    }
    if (!only || only === 'dua') await twoPlayers(browser, site);
    assert.deepEqual(issues, []);
    console.log(count + ' uji lolos');
  } catch (error) {
    console.error(error.message, (error.stack || '').split('\n').filter((line) => line.includes('friends-ui')).join('\n'));
    let left = 0;
    for (const context of browser.contexts()) for (const page of context.pages()) await shot(page, 'gagal-' + (left += 1)).then(() => console.error(page.url()));
    if (issues.length) console.error(issues);
    process.exitCode = 1;
  } finally {
    await browser.close();
    site.close();
  }
})();
