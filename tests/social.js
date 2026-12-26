/* Uji Chrome untuk teman, chat, battle, dan sambungan langsung: dua pemain di dua konteks browser yang terpisah.
   Jalankan dengan node tests/social.js dan playwright-core. */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { serve } = require('./lib');

const step = (text) => console.log('ok  ' + text);

/** Dijalankan di halaman: sambungkan Supis.rtc hanya lewat slot battle, seperti js/battle.js. */
function arena(id) {
  const peer = Math.random().toString(36).slice(2, 10);
  const slot = { v: 0, peer, round: 0, ready: 0, score: 0, best: null, final: null, sig: null, react: null, game: null };
  const room = { id, peer, slot, foe: null, messages: [], opened: 0, closed: 0, voice: [], video: [], signals: [], stopped: false };
  window.room = room;
  room.sync = async () => {
    slot.v += 1;
    const answer = await Supis.social.battle.sync(id, slot);
    if (!answer.ok) {
      room.error = answer;
      return answer;
    }
    room.battle = answer.battle;
    if (!room.link) {
      room.link = Supis.rtc.open({
        host: answer.battle.host,
        peer,
        onSignal(signal) {
          slot.sig = signal;
          room.signals.push(signal);
        },
        onOpen: () => { room.opened += 1; },
        onClose: () => { room.closed += 1; },
        onMessage: (message) => room.messages.push(message),
        onVideo: (stream) => room.video.push(stream),
        onVoice: (on) => room.voice.push(on),
      });
    }
    if (answer.foe) {
      room.foe = answer.foe;
      room.link.meet(answer.foe.peer);
      if (answer.foe.sig) room.link.signal(answer.foe.sig);
    }
    return answer;
  };
  (async () => {
    while (!room.stopped) {
      await room.sync();
      await new Promise((done) => setTimeout(done, 250));
    }
  })();
}

async function run() {
  const site = await serve();
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--disable-features=WebRtcHideLocalIpsWithMdns'],
  });
  const issues = [];
  const open = async (context, name) => {
    const page = await context.newPage();
    page.on('pageerror', (error) => issues.push(name + ': ' + error.message));
    page.on('request', (request) => {
      if (!request.url().startsWith(site.base) && !/^(blob|data):/.test(request.url())) issues.push('permintaan keluar: ' + request.url());
    });
    await page.goto(site.base + 'akun.html');
    await page.waitForFunction(() => window.Supis && Supis.social);
    await page.addScriptTag({ url: 'js/rtc.js' });
    await page.evaluate(() => {
      window.events = 0;
      document.addEventListener('supis:social', () => { window.events += 1; });
    });
    return page;
  };
  const player = async (name) => {
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.goto(site.base + 'masuk.html');
    await page.waitForFunction(() => window.Supis && Supis.account);
    const answer = await page.evaluate((username) => Supis.account.register({ username, password: 'Rahasia123' }), name);
    assert.deepEqual(answer, { ok: true });
    await page.close();
    return { context, page: await open(context, name) };
  };

  try {
    const [a, b] = await Promise.all([player('andi'), player('bela')]);
    const until = (page, fn, arg, timeout = 15000) => page.waitForFunction(fn, arg, { timeout, polling: 50 });

    /* Teman */
    for (const { page } of [a, b]) await until(page, () => Supis.social.supported === true && Supis.social.me);
    const [idA, idB] = await Promise.all([a, b].map(({ page }) => page.evaluate(() => Supis.social.me.id)));
    assert.match(idA, /^SP[0-9A-HJKMNP-TV-Z]{6}$/);
    assert.equal(await a.page.evaluate(() => Supis.social.idOf(Supis.store.get('session').user.id)), idA);
    assert.equal(await a.page.evaluate(() => Supis.social.idOf('u-12345678-0000')), 'SP28T5CY');
    assert.equal((await a.page.evaluate(() => Supis.social.find('ab'))).ok, false);
    assert.deepEqual((await a.page.evaluate((id) => Supis.social.find(id), idB)).players, [{ id: idB, name: 'bela', relation: 'none' }]);
    assert.equal((await a.page.evaluate((id) => Supis.social.add(id), idB)).relation, 'outgoing');
    assert.equal(await a.page.evaluate(() => Supis.social.outgoing.length), 1);
    await b.page.evaluate(() => Supis.social.pace(1500));
    await until(b.page, () => Supis.social.incoming.length === 1);
    assert.ok(await b.page.evaluate(() => window.events > 0));
    assert.equal((await b.page.evaluate((id) => Supis.social.answer(id, true), idA)).relation, 'friend');
    await a.page.evaluate(() => Supis.social.pace(1500));
    await until(a.page, (id) => Supis.social.friends.some((friend) => friend.id === id && friend.online), idB);
    step('dua akun berteman lewat ID');

    /* Chat */
    await a.page.evaluate(() => {
      window.sent = [];
      document.addEventListener('supis:chat-sent', (event) => window.sent.push(event.detail));
    });
    const sending = await a.page.evaluate(async (id) => {
      const job = Supis.social.chat.send(id, '  halo   bela ');
      const during = Supis.social.chat.log(id);
      return { during, answer: await job, after: Supis.social.chat.log(id) };
    }, idB);
    assert.equal(sending.answer.ok, true);
    assert.deepEqual(sending.during.map((item) => [item.text, item.pending]), [['halo bela', true]]);
    assert.equal(sending.after.length, 1);
    assert.equal(sending.after[0].pending, undefined);
    const [sent] = await a.page.evaluate(() => window.sent);
    assert.deepEqual(sent, { to: idB, message: { id: sending.after[0].id, text: 'halo bela', at: sending.after[0].at } });
    await until(b.page, (id) => Supis.social.unread(id) && Supis.social.unreadCount === 1, idA);
    await b.page.evaluate((id) => Supis.social.chat.load(id), idA);
    // Pesan yang sama datang juga lewat sambungan langsung: tidak boleh dobel. Isi yang rusak diabaikan.
    await b.page.evaluate(([id, message]) => {
      const { receive } = Supis.social.chat;
      receive(id, message);
      for (const bad of [null, 'x', {}, { id: 5, text: 'x' }, { id: 'abc12345', text: '\u0000' }]) receive(id, bad);
    }, [idA, sent.message]);
    assert.deepEqual(await b.page.evaluate((id) => Supis.social.chat.log(id).map((item) => [item.mine, item.text]), idA), [[false, 'halo bela']]);
    await b.page.evaluate((id) => Supis.social.chat.markRead(id), idA);
    assert.deepEqual(await b.page.evaluate((id) => [Supis.social.unread(id), Supis.social.unreadCount], idA), [false, 0]);
    await a.page.evaluate((id) => Supis.social.chat.load(id), idB);
    assert.equal((await b.page.evaluate((id) => Supis.social.chat.send(id, 'hai andi'), idA)).ok, true);
    await until(a.page, (id) => Supis.social.chat.log(id).some((item) => !item.mine && item.text === 'hai andi'), idB);
    assert.equal((await b.page.evaluate((id) => Supis.social.chat.send(id, '   '), idA)).ok, false);
    assert.equal((await b.page.evaluate((id) => Supis.social.chat.send(id, 'x'.repeat(301)), idA)).ok, false);
    const failed = await b.page.evaluate(async (id) => {
      const real = window.fetch;
      window.fetch = () => Promise.reject(new TypeError('putus'));
      const answers = [await Supis.social.chat.send(id, 'tidak sampai'), await Supis.social.refresh(), await Supis.social.leaderboard('snake')];
      window.fetch = real;
      return { answers, log: Supis.social.chat.log(id).map((item) => item.text) };
    }, idA);
    assert.ok(failed.answers.every((answer) => answer.ok === false && answer.error), 'gagal tanpa reject');
    assert.ok(!failed.log.includes('tidak sampai'));
    step('chat dua arah, tanda belum dibaca, dan kegagalan jaringan');

    /* Battle ditolak, lalu diterima */
    const create = () => a.page.evaluate((to) => Supis.social.battle.create({ to, game: 'snake', level: 1, options: { resume: 'new' }, minutes: 3 }), idB);
    await until(b.page, () => Supis.social.supported);
    const refused = (await create()).battle;
    await until(b.page, () => Supis.social.invites.length === 1);
    await b.page.evaluate((id) => Supis.social.battle.decline(id), refused);
    assert.equal(await b.page.evaluate(() => Supis.social.invites.length), 0);
    const answer = await a.page.evaluate((id) => Supis.social.battle.sync(id, { v: 1, peer: 'x' }), refused);
    assert.equal(answer.foe.declined, true);
    const { battle } = await create();
    await until(b.page, (id) => Supis.social.invites.length === 1 && Supis.social.invites[0].battle === id, battle);
    assert.deepEqual(await b.page.evaluate(() => Supis.social.invites[0].from), { id: idA, name: 'andi' });
    await a.page.evaluate(arena, battle);
    await b.page.evaluate(arena, battle);
    await until(a.page, () => room.foe);
    await until(b.page, () => room.foe && Supis.social.invites.length === 0);
    assert.equal(await a.page.evaluate(() => room.battle.host), true);
    assert.equal(await b.page.evaluate(() => room.battle.host), false);
    assert.equal(await a.page.evaluate(() => room.battle.seed), await b.page.evaluate(() => room.battle.seed));
    step('undangan, tolak, dan slot battle');

    /* Sambungan langsung */
    for (const { page } of [a, b]) await until(page, () => room.link.connected && room.opened === 1);
    const sizes = await Promise.all([a, b].map(({ page }) => page.evaluate(() => room.signals.map((signal) => JSON.stringify(signal).length))));
    assert.ok(sizes.every((list) => list.length === 1 && list[0] < 8000), 'ukuran sinyal: ' + JSON.stringify(sizes));
    await a.page.evaluate(() => {
      room.link.send({ slot: { v: 7 } });
      room.link.send({ chat: { id: 'langsung-1', text: 'cepat', at: Date.now() } });
    });
    await b.page.evaluate(() => room.link.send({ slot: { v: 9 } }));
    await until(b.page, () => room.messages.length === 2);
    await until(a.page, () => room.messages.length === 1);
    assert.deepEqual(await b.page.evaluate(() => [room.messages[0], room.messages[1].chat.text]), [{ slot: { v: 7 } }, 'cepat']);
    step('tersambung langsung lewat slot, sinyal ' + sizes.flat().join(' dan ') + ' karakter');

    /* Gambar layar */
    const paint = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 640;
      const ctx = canvas.getContext('2d');
      let t = 0;
      setInterval(() => {
        ctx.fillStyle = 'rgb(220,' + (t++ % 60) + ',20)';
        ctx.fillRect(0, 0, 480, 640);
      }, 40);
      room.track = canvas.captureStream(20).getVideoTracks()[0];
      room.link.setVideo(room.track);
    };
    await a.page.evaluate(paint);
    await until(b.page, () => room.video.length === 1 && room.video[0]);
    const colour = await b.page.evaluate(async () => {
      const video = document.createElement('video');
      video.muted = true;
      video.srcObject = room.video[0];
      await video.play();
      await new Promise((done) => setTimeout(done, 500));
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 4;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, 4, 4);
      return { width: video.videoWidth, height: video.videoHeight, pixel: [...ctx.getImageData(1, 1, 1, 1).data] };
    });
    assert.ok(colour.width > 0 && colour.height > colour.width, JSON.stringify(colour));
    assert.ok(colour.pixel[0] > 150 && colour.pixel[2] < 90, 'warna gambar: ' + colour.pixel);
    assert.deepEqual(await a.page.evaluate(() => room.video), [], 'yang belum mengirim gambar tidak dilaporkan');
    step('gambar canvas sampai, ' + colour.width + ' x ' + colour.height);

    /* Mic */
    const mic = (page, on) => page.evaluate(async (value) => [await room.link.setMic(value), room.link.mic], on);
    assert.deepEqual(await mic(a.page, true), [{ ok: true }, true]);
    await until(b.page, () => room.voice.join() === 'true');
    await until(b.page, async () => {
      const audio = document.querySelector('audio[autoplay]');
      return audio && audio.srcObject && !audio.paused;
    });
    assert.deepEqual(await mic(b.page, true), [{ ok: true }, true]);
    await until(a.page, () => room.voice.join() === 'true');
    assert.deepEqual(await mic(a.page, false), [{ ok: true }, false]);
    await until(b.page, () => room.voice.join() === 'true,false');
    // Menyala lalu langsung mati sebelum izinnya selesai: mic tidak boleh tertinggal menyala.
    assert.equal(await a.page.evaluate(async () => {
      const on = room.link.setMic(true);
      await room.link.setMic(false);
      await on;
      return room.link.mic;
    }), false);
    assert.equal(await a.page.evaluate(async () => {
      const real = navigator.mediaDevices.getUserMedia;
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('x', 'NotAllowedError'));
      const { ok, error } = await room.link.setMic(true);
      navigator.mediaDevices.getUserMedia = real;
      return !ok && /ditolak/.test(error);
    }), true);
    step('mic menyala dan mati di kedua sisi');

    /* Tamu memuat ulang halamannya: tersambung lagi dari awal, gambar layarnya ikut kembali */
    await b.page.reload();
    await b.page.waitForFunction(() => window.Supis && Supis.social);
    await b.page.addScriptTag({ url: 'js/rtc.js' });
    await b.page.evaluate(arena, battle);
    await until(a.page, () => room.closed >= 1 && room.opened === 2 && room.link.connected);
    assert.deepEqual(await a.page.evaluate(() => room.voice), [true, false], 'teman yang terputus dianggap mati micnya');
    await until(b.page, () => room.link && room.link.connected && room.video.length === 1);
    await b.page.evaluate(() => room.link.send({ halo: 1 }));
    await until(a.page, () => room.messages.some((message) => message.halo === 1));
    step('halaman teman dimuat ulang lalu tersambung lagi');

    /* Tuan rumah memuat ulang juga */
    await a.page.reload();
    await a.page.waitForFunction(() => window.Supis && Supis.social);
    await a.page.addScriptTag({ url: 'js/rtc.js' });
    await a.page.evaluate(arena, battle);
    await until(b.page, () => room.opened === 2 && room.link.connected && room.video.length === 2 && room.video[1] === null);
    await until(a.page, () => room.link.connected);
    step('halaman tuan rumah dimuat ulang lalu tersambung lagi');

    /* Hasil dicatat, lalu keluar */
    for (const [page, score] of [[a.page, 120], [b.page, 80]]) {
      await page.evaluate((value) => { room.slot.final = { round: 1, score: value, cleared: false, result: 'over' }; }, score);
    }
    await until(a.page, () => room.foe.final);
    await until(b.page, () => room.foe.final);
    await a.page.evaluate(() => Supis.social.refresh());
    assert.deepEqual(await a.page.evaluate(() => Supis.social.friends.map(({ win, lose, draw }) => [win, lose, draw])), [[1, 0, 0]]);
    const board = await b.page.evaluate(() => Supis.social.leaderboard('battle'));
    assert.deepEqual(board.rows, [{ id: idA, name: 'andi', score: 1, mine: false }]);
    await a.page.evaluate(() => {
      room.stopped = true;
      room.link.close();
      room.link.close();
      room.slot.left = true;
      return room.sync();
    });
    assert.equal(await a.page.evaluate(() => room.link.send({ x: 1 })), false);
    await until(b.page, () => room.foe.left === true && !room.link.connected);
    await b.page.evaluate(() => {
      room.stopped = true;
      room.link.close();
    });
    step('hasil battle tercatat sekali dan keluar dengan rapi');

    /* Keluar akun, akun lain, dan server lama */
    site.app.clock.offset += 3 * 60000;
    await b.page.evaluate(() => { Supis.gate.check = () => false; }); // tetap di halaman ini supaya keadaannya bisa diperiksa
    await b.page.evaluate(() => Supis.account.logout());
    assert.deepEqual(await b.page.evaluate(async () => {
      const { social } = Supis;
      return [social.me, social.friends, social.unreadCount, (await social.refresh()).code, (await social.battle.sync('abcdefgh', {})).ok];
    }), [null, [], 0, 'session', false]);
    assert.equal(await b.page.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith('supis:social:list:') && localStorage.getItem(key) !== 'null')), false);

    const { ACTIONS } = site.app.context;
    for (const action of ['poll', 'friends', 'leaderboard']) delete ACTIONS[action];
    let asked = 0;
    a.page.on('request', (request) => { if (request.method() === 'POST' && /"action":"(poll|friends)"/.test(request.postData())) asked += 1; });
    await a.page.reload();
    await until(a.page, () => window.Supis && Supis.social && Supis.social.supported === false);
    assert.equal((await a.page.evaluate(() => Supis.social.leaderboard('snake'))).code, 'old');
    await a.page.evaluate(() => Supis.social.pace(1500));
    await a.page.waitForTimeout(2500);
    assert.ok(asked <= 2, 'server lama tidak ditanya terus: ' + asked);
    step('keluar akun membersihkan keadaan, server lama tidak ditanya terus');

    // Mode bot tidak boleh punya jaringan sosial sama sekali.
    const frame = await a.page.evaluate(async () => {
      const node = document.createElement('iframe');
      node.src = 'games/snake.html?bot=easy';
      document.body.append(node);
      await new Promise((done) => { node.onload = done; });
      const { Supis: inner } = node.contentWindow;
      return [Boolean(inner.bot), inner.social, inner.rtc];
    });
    assert.deepEqual(frame, [true, undefined, undefined]);
    step('mode bot tanpa social dan rtc');

    assert.deepEqual(issues, []);
    console.log('\nSemua uji sosial lolos.');
  } finally {
    await browser.close();
    site.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
