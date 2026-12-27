/* Uji Chrome halaman masuk: email di kolom username, kunci setelah 5 kali gagal, dan username yang diingat.
   node tests/login.js [--shots <folder>] */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { serve } = require('./lib');

const at = process.argv.indexOf('--shots');
const shots = at === -1 ? '' : process.argv[at + 1];
const step = (text) => console.log('ok  ' + text);
const GOOD = 'Rahasia123';
const PHONE = { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true };

(async () => {
  const site = await serve();
  // Akun username, dan akun lama yang masih memakai email.
  for (const [name, email] of [['budi', 'budi@pemain.invalid'], ['Akun Lama', 'lama@contoh.id']]) {
    assert.equal(site.app.post({ action: 'register', name, email, password: GOOD }).ok, true);
  }
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const issues = [];

  async function visit(options) {
    const context = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, options));
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', (error) => issues.push(error.message));
    page.on('request', (request) => {
      if (!request.url().startsWith(site.base) && !/^(blob|data):/.test(request.url())) issues.push('permintaan keluar: ' + request.url());
    });
    await page.goto(site.base + 'masuk.html');
    return page;
  }

  const shot = (page, name) => shots && page.screenshot({ path: path.join(shots, name + '.png'), animations: 'disabled' });
  const username = (page) => page.inputValue('[name="username"]');
  const tips = (page) => page.locator('.field-note.is-tip').allInnerTexts();
  const fits = async (page) => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, 'tidak meluber ke samping');
  /** Kirim form masuk. Hasilnya pesan merah di bawah tombol, atau '' bila berhasil masuk. */
  async function login(page, name, password) {
    await page.fill('[name="username"]', name);
    await page.fill('[name="password"]', password);
    await page.click('form [type="submit"]');
    await page.waitForFunction(() => !location.pathname.endsWith('masuk.html') || document.querySelector('.form-message.is-bad:not(:empty)'));
    return page.url().includes('masuk.html') ? page.innerText('.form-message') : '';
  }
  async function leave(page) {
    await page.goto(site.base + 'akun.html');
    await page.getByRole('button', { name: 'Keluar', exact: true }).click();
    await page.waitForURL('**/masuk.html');
    await page.waitForSelector('[name="username"]');
  }

  try {
    /* Email terisi di kolom username, seperti isian otomatis dari situs lain */
    const phone = await visit(PHONE);
    await phone.click('#tab-login');
    assert.deepEqual(await tips(phone), []);
    await phone.fill('[name="username"]', 'budi@gmail.com');
    assert.match((await tips(phone)).join(), /pakai username, bukan email/);
    assert.equal(await login(phone, 'budi@gmail.com', GOOD), 'Email atau password salah.');
    assert.equal((await tips(phone)).length, 1, 'sarannya tetap terlihat setelah gagal');
    await fits(phone);
    await shot(phone, 'email-hp');
    await phone.click('.switch .btn-link');
    assert.equal(await username(phone), 'budi', 'email menjadi usulan username');
    await phone.click('#tab-login');
    assert.equal(await username(phone), 'budi');
    assert.deepEqual(await tips(phone), []);
    assert.equal(await login(phone, 'budi', GOOD), '');
    step('email di kolom username: ada saran, lalu masuk dengan usernamenya');

    /* Username diingat setelah keluar */
    await leave(phone);
    assert.equal(await phone.getAttribute('#tab-login', 'aria-selected'), 'true');
    assert.equal(await username(phone), 'budi');
    await phone.click('#tab-register');
    assert.equal(await username(phone), '', 'username sendiri tidak diusulkan untuk akun baru');
    await phone.click('#tab-login');
    assert.equal(await username(phone), 'budi');
    step('username terakhir terisi lagi di tab Masuk saja');

    /* Lima kali gagal */
    const laptop = await visit({ viewport: { width: 1280, height: 760 } });
    await laptop.click('#tab-login');
    for (let i = 0; i < 4; i++) assert.equal(await login(laptop, 'budi', 'Salah12345'), 'Username atau password salah.');
    const before = Date.now();
    const first = await login(laptop, 'budi', 'Salah12345');
    const [, hour, minute] = /^Login untuk budi dikunci sementara karena 5 kali gagal\. .*Coba lagi jam (\d\d)\.(\d\d)\.$/.exec(first);
    const open = new Date(before).setHours(Number(hour), Number(minute), 0, 0);
    const wait = (open < before ? open + 86400000 : open) - before; // lewat tengah malam
    assert.ok(wait >= 15 * 60000 && wait <= 17 * 60000, 'jam terbuka lagi 15 menit kemudian: ' + first);
    await shot(laptop, 'terkunci-laptop');
    await laptop.reload();
    await laptop.click('#tab-login');
    assert.equal(await login(laptop, 'budi', GOOD), first, 'password yang benar pun ditolak');
    // Anggap lima menit sudah lewat: jamnya tetap, tidak mundur setiap kali dicoba.
    const later = await laptop.evaluate(() => {
      const lock = Supis.store.get('login:lock');
      lock.until -= 5 * 60000;
      Supis.store.set('login:lock', lock);
      return lock.until;
    });
    await login(laptop, 'budi', GOOD);
    assert.equal(await laptop.evaluate(() => Supis.store.get('login:lock').until), later);
    step('terkunci: alasannya jelas, jamnya benar, dan tidak mundur');

    /* Nama lain tetap bisa masuk, termasuk akun lama dengan email */
    assert.equal(await login(laptop, 'lama@contoh.id', GOOD), '');
    await leave(laptop);
    assert.equal(await username(laptop), 'lama@contoh.id');
    assert.deepEqual(await tips(laptop), [], 'email yang memang akunnya tidak dipersoalkan');
    site.app.clock.offset += 16 * 60000;
    assert.equal(await login(laptop, 'budi', GOOD), '');
    assert.equal(await laptop.evaluate(() => Supis.store.get('login:lock')), null);
    step('nama lain dan akun email tetap bisa masuk, dan kuncinya terbuka sendiri');

    /* Ganti password memakai hitungan yang sama */
    await laptop.goto(site.base + 'akun.html');
    await laptop.click('.password-box summary');
    for (let i = 0; i < 5; i++) {
      await laptop.fill('[name="oldPassword"]', 'Salah12345');
      await laptop.fill('[name="newPassword"]', 'Baru12345');
      await laptop.click('.password-box [type="submit"]');
      await laptop.waitForSelector('.password-box .form-message.is-bad:not(:empty)');
    }
    assert.match(await laptop.innerText('.password-box .form-message'), /^Login untuk budi dikunci sementara/);
    step('ganti password menjelaskan kunci yang sama');

    /* Sesi yang kedaluwarsa juga meninggalkan usernamenya */
    await laptop.evaluate(() => {
      const session = Supis.store.get('session');
      Supis.store.set('session', Object.assign(session, { expiresAt: new Date(0).toISOString() }));
    });
    await laptop.goto(site.base + 'index.html');
    await laptop.waitForURL('**/masuk.html');
    await laptop.waitForSelector('[name="username"]');
    assert.equal(await username(laptop), 'budi');
    step('sesi kedaluwarsa: username tetap terisi');
    assert.deepEqual(issues, []);
  } catch (error) {
    console.error(error, issues);
    process.exitCode = 1;
  }
  await browser.close();
  site.close();
})();
