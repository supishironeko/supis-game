/* Teman, chat, undangan, dan battle lewat server. Tanpa tampilan: yang menggambar adalah js/social-ui.js,
   js/friends-page.js, dan js/battle.js. Kontraknya ada di docs/V8.md. Semua waktu berupa milidetik jam server.

   Simpanan (lewat Supis.store):
     social:read:<userId> : { <id teman>: waktu pesan terakhir yang sudah dibaca }
     social:list:<userId> : daftar teman terakhir, supaya halaman berikutnya tidak menunggu server. Dihapus saat keluar. */
(function () {
  'use strict';

  const Supis = window.Supis;
  if (Supis.bot) return;
  const { store, account } = Supis;
  const API_URL = String((Supis.config && Supis.config.API_URL) || '').trim();

  const POLL = 20000;
  const FASTEST = 1500;
  const RETRY = 4000;
  const RETRY_MAX = 5 * 60000;
  const AFTER_LOAD = 500;
  const LIST_STALE = 5 * 60000; // status online di daftar teman
  const INVITE_TIME = 120000;
  const READ_TIMEOUT = 15000;
  const SAVE_TIMEOUT = 30000;
  const CHAT_MAX = 300;
  const LOG_LIMIT = 200;
  const ID_LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const UNKNOWN_ACTION = 'Aksi tidak dikenali.';

  const TEXT = {
    guest: 'Kamu belum masuk.',
    old: 'Fitur teman belum aktif di server. Coba lagi nanti.',
    offline: 'Kamu sedang offline. Coba lagi setelah internet nyambung.',
    timeout: 'Server lama menjawab. Coba lagi sebentar lagi.',
    unreachable: 'Server tidak bisa dihubungi. Coba lagi sebentar lagi.',
    odd: 'Jawaban server tidak dikenali. Coba lagi sebentar lagi.',
    find: 'Tulis ID pemain, atau paling sedikit 3 huruf username.',
    empty: 'Pesannya masih kosong.',
    long: 'Pesan paling panjang ' + CHAT_MAX + ' huruf.',
  };

  let supported = null;
  let owner = ''; // id akun yang keadaannya sedang dipegang di bawah ini
  let me, friends, incoming, outgoing, chats, invites, answered, logs, readAt, listKey, listAt;
  let shift = 0; // jam server dikurangi jam perangkat
  let refused = ''; // token yang ditolak server
  let pace = 0;
  let timer = 0;
  let expiry = 0;
  let polling = false;
  let failures = 0;
  let loading = null; // Promise daftar teman yang sedang diambil

  function empty() {
    me = null; // diisi bersama daftar teman, jadi null juga berarti daftarnya belum pernah diambil
    friends = [];
    incoming = [];
    outgoing = [];
    chats = {};
    invites = [];
    answered = new Set(); // undangan yang sudah dijawab dari halaman ini
    logs = new Map(); // id teman -> { list, seen, loading }
    readAt = {};
    listKey = '';
    listAt = 0;
  }

  const now = () => Date.now() + shift;
  const fail = (error, code) => ({ ok: false, error, code });
  const readKey = () => 'social:read:' + owner;
  const listStore = (id) => 'social:list:' + id;
  const people = (value) => (Array.isArray(value) ? value.filter((item) => item && typeof item.id === 'string') : []);

  /** Rumus yang sama dengan playerId_ di backend/Code.gs. */
  function idOf(userId) {
    const hex = /^u-([0-9a-f]{8})/i.exec(String(userId));
    if (!hex) return '';
    let bits = parseInt(hex[1], 16) >>> 2;
    let out = '';
    for (let i = 0; i < 6; i++) {
      out = ID_LETTERS[bits & 31] + out;
      bits >>>= 5;
    }
    return 'SP' + out;
  }

  /* ---------- Pemberitahuan ---------- */

  let announced = false;
  let shown = '';

  /** Kirim supis:social sekali untuk beberapa perubahan sekaligus, dan hanya bila memang ada yang berubah. */
  function announce() {
    if (announced) return;
    announced = true;
    Promise.resolve().then(() => {
      announced = false;
      const state = JSON.stringify([supported, me, friends, incoming, outgoing, openInvites(), chats, readAt, [...logs].map(([id, log]) => [id, log.list])]);
      if (state === shown) return;
      shown = state;
      document.dispatchEvent(new CustomEvent('supis:social'));
    });
  }

  /* ---------- Akun ---------- */

  function session() {
    if (!/^https?:\/\//.test(API_URL) || !account || !account.user) return null;
    const saved = store.get('session', null);
    return saved && saved.token && saved.user ? saved : null;
  }

  /** Samakan keadaan dengan akun yang sedang masuk. */
  function follow() {
    const current = session();
    const id = current ? current.user.id : '';
    if (id === owner) {
      if (current && current.token !== refused) plan(AFTER_LOAD, true);
      return;
    }
    if (owner && !current) store.set(listStore(owner), null);
    owner = id;
    empty();
    failures = 0;
    loading = null;
    stop();
    clearTimeout(expiry);
    if (owner) {
      readAt = store.get(readKey(), null) || {};
      const saved = store.get(listStore(owner), null);
      if (saved) takeList(saved);
      plan(AFTER_LOAD);
    }
    announce();
  }

  /* ---------- Jaringan ---------- */

  /** Selalu menghasilkan { ok, error?, code? }, tidak pernah reject. Bentuk permintaannya sama dengan js/account.js. */
  async function call(action, data, timeout) {
    const controller = new AbortController();
    const limit = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // menghindari CORS preflight
        body: JSON.stringify(Object.assign({ action }, data)),
        credentials: 'omit',
        cache: 'no-store',
        keepalive: true, // slot terakhir tetap terkirim walau halamannya ditutup
        signal: controller.signal,
      });
      const answer = await response.json();
      if (answer && answer.ok === true) return answer;
      if (answer && answer.ok === false) return fail(String(answer.error || TEXT.odd), answer.code);
      return fail(TEXT.odd);
    } catch (err) {
      const error = navigator.onLine === false ? TEXT.offline : controller.signal.aborted ? TEXT.timeout : TEXT.unreachable;
      return Object.assign(fail(error), { network: true });
    } finally {
      clearTimeout(limit);
    }
  }

  async function request(action, data, timeout = READ_TIMEOUT) {
    const current = session();
    if (!current) return fail(TEXT.guest, 'session');
    if (supported === false) return fail(TEXT.old, 'old');
    const { token, user } = current;
    const answer = await call(action, Object.assign({ token }, data), timeout);
    if (answer.error === UNKNOWN_ACTION) {
      // Code.gs belum di-deploy ulang. Tidak ditanya lagi sampai halaman berikutnya dibuka.
      supported = false;
      stop();
      announce();
      return fail(TEXT.old, 'old');
    }
    if (answer.code === 'session' && refused !== token) {
      refused = token;
      stop();
      if (user.id === owner) account.refresh(); // account.js yang memastikan lalu mengakhiri sesinya
    }
    if (answer.ok && supported === null) {
      supported = true;
      announce();
    }
    // Akunnya berganti selagi menunggu: jawabannya bukan untuk pemain yang sekarang.
    return user.id === owner ? answer : fail(TEXT.guest, 'session');
  }

  /* ---------- Poll ---------- */

  function stop() {
    clearTimeout(timer);
    timer = 0;
  }

  /** Jadwalkan poll berikutnya. later: jangan mengganggu jadwal yang sudah ada. */
  function plan(delay, later) {
    if (later && (timer || polling)) return;
    stop();
    const current = owner && supported !== false && !document.hidden && session();
    if (!current || current.token === refused) return;
    timer = setTimeout(tick, delay);
  }

  function wait() {
    const base = pace || POLL;
    const delay = failures ? Math.min(RETRY_MAX, Math.max(base, RETRY) * 2 ** Math.min(failures - 1, 7)) : base;
    return delay * (0.9 + Math.random() * 0.2);
  }

  async function tick() {
    timer = 0;
    if (polling) return;
    polling = true;
    const answer = navigator.onLine === false ? fail(TEXT.offline) : await request('poll');
    polling = false;
    failures = answer.ok ? 0 : failures + 1;
    if (answer.ok) accept(answer);
    plan(wait());
  }

  function accept(answer) {
    shift = (Number(answer.now) || Date.now()) - Date.now();
    const next = {};
    for (const [id, at] of Object.entries(answer.chats || {})) next[id] = Math.max(Number(at) || 0, chats[id] || 0);
    chats = next;
    invites = (Array.isArray(answer.invites) ? answer.invites : []).filter((item) => item && item.from && typeof item.battle === 'string');
    watchInvites();
    if (keyOf(answer) !== listKey || Date.now() - listAt > LIST_STALE) refresh();
    // Chat yang pernah dibuka di halaman ini ikut diperbarui.
    for (const [id, log] of logs) if (log.seen !== undefined && chats[id] > log.seen) load(id);
    announce();
  }

  function openInvites() {
    return invites.filter((item) => now() - item.at < INVITE_TIME && !answered.has(item.battle));
  }

  /** Undangan yang lewat waktu menghilang sendiri, tanpa menunggu poll berikutnya. */
  function watchInvites() {
    clearTimeout(expiry);
    const open = openInvites();
    if (!open.length) return;
    expiry = setTimeout(() => {
      watchInvites();
      announce();
    }, Math.max(100, Math.min(...open.map((item) => item.at)) + INVITE_TIME - now() + 50));
  }

  function setPace(ms) {
    const next = Number(ms) > 0 ? Math.max(FASTEST, Number(ms)) : 0;
    if (next === pace) return;
    const faster = next && (!pace || next < pace);
    pace = next;
    plan(faster ? 0 : wait());
  }

  /* ---------- Teman ---------- */

  // Berubah setiap kali daftar teman atau permintaannya berubah.
  const keyOf = (answer) => answer.friendsAt + ':' + answer.requests;

  function takeList(answer) {
    if (answer.me && answer.me.id) me = { id: answer.me.id, name: answer.me.name };
    friends = people(answer.friends);
    incoming = people(answer.incoming);
    outgoing = people(answer.outgoing);
    listKey = keyOf(answer);
    listAt = answer.savedAt || Date.now();
  }

  function saveList() {
    const [friendsAt, requests] = listKey.split(':');
    store.set(listStore(owner), { friendsAt, requests, savedAt: listAt, me, friends, incoming, outgoing });
  }

  function refresh() {
    if (loading) return loading;
    const job = request('friends').then((answer) => {
      if (loading === job) loading = null;
      if (answer.ok) {
        takeList(answer);
        saveList();
        announce();
      }
      return answer;
    });
    loading = job;
    return job;
  }

  async function changeFriend(action, id, data) {
    const answer = await request(action, Object.assign({ id }, data), SAVE_TIMEOUT);
    if (!answer.ok) return answer;
    // Daftar yang diminta sebelum perubahan ini belum memuatnya, jadi ditunggu dulu lalu diambil lagi.
    if (loading) await loading;
    await refresh();
    return answer;
  }

  function find(q) {
    const text = String(q === undefined || q === null ? '' : q).trim();
    return text.length < 3 ? Promise.resolve(fail(TEXT.find, 'invalid')) : request('findPlayer', { q: text });
  }

  /* ---------- Chat ---------- */

  const unread = (id) => (chats[id] || 0) > (readAt[id] || 0);

  function logOf(id) {
    if (!logs.has(id)) logs.set(id, { list: [], seen: undefined, loading: null });
    return logs.get(id);
  }

  /** Gabungkan tanpa dobel. Pesan dikenali dari id dan pengirimnya. */
  function add(log, messages) {
    for (const { id, mine, text, at } of messages) {
      const item = { id, mine: mine === true, text: String(text), at: Number(at) || 0 };
      const index = log.list.findIndex((other) => other.id === id && other.mine === item.mine);
      if (index === -1) log.list.push(item);
      else log.list[index] = item;
    }
    log.list.sort((a, b) => a.at - b.at);
    log.list = log.list.slice(-LOG_LIMIT);
  }

  function load(id) {
    const log = logOf(id);
    if (log.loading) return log.loading;
    const asked = chats[id] || 0;
    log.loading = request('chatLog', { with: id }).then((answer) => {
      log.loading = null;
      if (!answer.ok) return answer;
      log.seen = Math.max(asked, log.seen || 0);
      add(log, people(answer.messages));
      announce();
      return answer;
    });
    return log.loading;
  }

  async function send(id, text) {
    const clean = String(text === undefined || text === null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!clean) return fail(TEXT.empty, 'invalid');
    if (clean.length > CHAT_MAX) return fail(TEXT.long, 'invalid');
    const log = logOf(id);
    // Langsung tampil sambil dikirim. Bila gagal, hilang lagi dan pengirimnya mendapat pesan kesalahan.
    const message = { id: Supis.uid(), mine: true, text: clean, at: now(), pending: true };
    log.list = log.list.concat(message);
    announce();
    const data = { to: id, id: message.id, text: clean };
    let answer = await request('sendChat', data, SAVE_TIMEOUT);
    if (answer.network || answer.code === 'busy') {
      await new Promise((done) => setTimeout(done, 1500));
      answer = await request('sendChat', data, SAVE_TIMEOUT); // id-nya sama, jadi tidak bisa tercatat dua kali
    }
    log.list = log.list.filter((item) => item !== message);
    if (answer.ok) {
      const sent = { id: message.id, text: clean, at: Number(answer.message && answer.message.at) || now() };
      add(log, [Object.assign({ mine: true }, sent)]);
      if (logs.get(id) === log) document.dispatchEvent(new CustomEvent('supis:chat-sent', { detail: { to: id, message: sent } }));
    }
    announce();
    return answer;
  }

  /** Pesan yang datang lebih dulu lewat sambungan langsung. Isinya dari perangkat teman, jadi diperiksa. */
  function receive(id, message) {
    if (!owner || typeof id !== 'string' || !message || typeof message.id !== 'string' || typeof message.text !== 'string') return;
    const text = message.text.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').trim().slice(0, CHAT_MAX);
    if (!text || message.id.length > 64) return;
    const log = logOf(id);
    if (log.list.some((item) => item.id === message.id && !item.mine)) return;
    const at = Math.min(Number(message.at) || now(), now());
    add(log, [{ id: message.id, mine: false, text, at }]);
    chats[id] = Math.max(chats[id] || 0, at);
    announce();
  }

  function markRead(id) {
    const log = logs.get(id);
    const last = Math.max(chats[id] || 0, ...(log ? log.list.filter((item) => !item.mine).map((item) => item.at) : []));
    if (!owner || last <= (readAt[id] || 0)) return;
    readAt = Object.assign({}, store.get(readKey(), null), { [id]: last });
    store.set(readKey(), readAt);
    announce();
  }

  /* ---------- Battle ---------- */

  function hideInvite(id) {
    if (answered.has(id)) return;
    answered.add(id);
    announce();
  }

  /* ---------- API publik ---------- */

  Supis.social = {
    idOf,
    refresh,
    find,
    get supported() { return supported; },
    get me() { return me; },
    get friends() { return friends; },
    get incoming() { return incoming; },
    get outgoing() { return outgoing; },
    get invites() { return openInvites(); },
    unread,
    get unreadCount() { return friends.filter((friend) => unread(friend.id)).length; },
    add: (id) => changeFriend('addFriend', id),
    answer: (id, accept) => changeFriend('answerFriend', id, { accept: accept === true }),
    remove: (id) => changeFriend('removeFriend', id),
    leaderboard: (game) => request('leaderboard', { game }, SAVE_TIMEOUT),
    pace: setPace,
    chat: {
      log: (id) => (logs.has(id) ? logs.get(id).list.slice() : []),
      load,
      send,
      markRead,
      receive,
    },
    battle: {
      create: ({ to, game, level, options, minutes }) => request('newBattle', { to, game, level, options, minutes }, SAVE_TIMEOUT),
      decline(id) {
        hideInvite(id);
        return request('battle', { id, accept: false });
      },
      sync(id, slot) {
        hideInvite(id);
        return request('battle', { id, slot });
      },
    },
  };

  /* ---------- Mulai ---------- */

  empty();
  follow();
  document.addEventListener('supis:account', follow);
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === 'supis:session') follow();
    if (owner && event.key === 'supis:' + readKey()) {
      readAt = store.get(readKey(), null) || {};
      announce();
    }
  });
  document.addEventListener('visibilitychange', () => plan(300));
  window.addEventListener('online', () => {
    failures = 0;
    plan(300);
  });
})();
