/* Akun dan riwayat bermain. Semua data disimpan dulu di browser, lalu dikirim ke Google Sheet
   lewat backend/Code.gs bila pemain login. Kontraknya ada di docs/V2.md, docs/V4.md, dan docs/HADIAH.md.

   Simpanan (lewat Supis.store):
     session              : { token, expiresAt, user }
     account:log:<profil> : { entries, total, syncedAt }, profil = 'guest' atau id pengguna
     account:queue:<id>   : ronde pengguna itu yang belum diterima server, terlama dulu
     account:kept:<id>    : { entries, triedAt }, ronde yang ditolak karena server belum mengenal gamenya
                            (Code.gs belum di-deploy ulang). Tetap tampil di riwayat dan dicoba lagi sesekali.
     account:purse:<profil> : { total, ids }, gold dari semua ronde yang diketahui, dan ronde mana saja yang sudah
                            dihitung. Tidak ikut dihapus saat logout, karena server lama tidak mengirim totalnya.
     account:rewards:<profil> : { keys }, kunci hadiah yang sudah diambil menurut server. Hadiah yang belum terkirim
                            ada di antrean atau ronde tertahan, sama seperti ronde biasa.
     login:name           : username yang terakhir masuk di browser ini, diisikan lagi di halaman masuk
     login:lock           : { name, until }, nama yang sedang dikunci server

   Tab atau cache versi lama bisa masih terbuka dan belum mengenal game baru. Ronde seperti itu tidak boleh dihitung
   0 gold atau dibuang. Versi sampai v7 masih melakukannya di account:gold dan account:held, jadi kedua kunci lama
   itu hanya dibaca untuk dipindahkan, tidak dipakai lagi. */
(function () {
  'use strict';

  const { store } = Supis;
  const API_URL = String((Supis.config && Supis.config.API_URL) || '').trim();
  const enabled = /^https?:\/\//.test(API_URL);

  const GUEST = 'guest';
  const HISTORY_LIMIT = 300;
  const BATCH = 50; // batas saveHistory per permintaan
  // Kira-kira 400 KB, jauh di bawah kuota LocalStorage. Bila penuh, yang terlama yang dilepas.
  const QUEUE_LIMIT = 2000;
  const HELD_LIMIT = 2000;
  const HELD_RETRY = 6 * 3600000;
  const HELD_SAMPLE = 5; // ronde contoh per game saat mencoba lagi, sisanya menyusul bila diterima
  const COUNTED_LIMIT = 6000; // lebih banyak dari riwayat, antrean, dan ronde tertahan digabung

  // Hadiah adalah entri dengan game semu ini. 12 huruf terakhir id-nya (kunci) tetap untuk hadiah yang sama.
  const REWARD = 'hadiah';
  const REWARD_KEY = /^((har|mi1|mi2|mi3|rod)-\d{8}|pre-[a-z0-9]{8})$/;
  const REWARD_KEEP = 320; // kunci harian yang diingat, kira-kira dua bulan

  // Server mengenal akun lewat email. Username dikirim sebagai alamat di domain yang tidak mungkin ada.
  const DOMAIN = '@pemain.invalid';

  const READ_TIMEOUT = 15000;
  const SAVE_TIMEOUT = 30000;
  const LOGIN_TIMEOUT = 45000; // Apps Script yang baru bangun ditambah hashing bisa lama
  const LOCK_TIME = 15 * 60000; // sama dengan LOCKOUT_SECONDS di backend/Code.gs

  const AFTER_FINISH = 300;
  const AFTER_LOAD = 700;
  const RETRY_FIRST = 4000;
  const RETRY_MAX = 5 * 60000;
  const RETRY_LIMITED = 10 * 60000;
  const STALE_AFTER = 15 * 60000; // selang memeriksa sesi dan mengambil rekor baru saat halaman dibuka

  const TEXT = {
    offline: 'Kamu sedang offline. Coba lagi setelah internet nyambung.',
    timeout: 'Server lama menjawab. Coba lagi sebentar lagi.',
    unreachable: 'Server tidak bisa dihubungi. Coba lagi sebentar lagi.',
    odd: 'Jawaban server tidak dikenali. Coba lagi sebentar lagi.',
    disabled: 'Login belum diaktifkan di situs ini.',
    guest: 'Kamu belum masuk.',
    clock: 'Tanggal di perangkat ini sepertinya salah. Betulkan dulu, lalu masuk lagi.',
    username: 'Username harus 3 sampai 20 karakter, hanya huruf, angka, titik, dan garis bawah.',
    taken: 'Username sudah dipakai. Pilih yang lain.',
    password: 'Password harus 8 sampai 128 karakter dan berisi minimal 1 huruf dan 1 angka.',
    login: 'Isi username dan password dulu.',
    samePassword: 'Password baru harus berbeda dari yang lama.',
    oldPassword: 'Isi password lama dulu.',
  };

  let status = 'idle';
  let flushing = null; // Promise pengiriman yang sedang berjalan
  let refreshing = null; // { token, promise }
  let timer = 0;
  let failures = 0;
  let announced = false;
  let courier = null; // titipan dari wallet.js, lihat attach()

  const sending = new Set(); // id yang sedang dalam perjalanan
  // Ronde dari tab ini yang belum diterima server. Bila tab lain kebetulan menimpa antrean
  // pada saat yang sama, ronde ini ditulis lagi pada penyimpanan berikutnya.
  const own = new Map(); // id -> { userId, entry, held }

  /* ---------- Pemberitahuan ---------- */

  /** Kirim supis:account setelah pekerjaan yang sedang berjalan selesai, sekali untuk beberapa perubahan. */
  function announce() {
    if (announced) return;
    announced = true;
    Promise.resolve().then(() => {
      announced = false;
      document.dispatchEvent(new CustomEvent('supis:account'));
    });
  }

  function setStatus(next) {
    if (status === next) return;
    status = next;
    announce();
  }

  /* ---------- Sesi ---------- */

  function readSession() {
    const session = store.get('session', null);
    if (!session) return null;
    const { token, expiresAt, user } = session;
    const usable = enabled && typeof token === 'string' && user && typeof user.id === 'string' && user.id && Date.parse(expiresAt) > Date.now();
    if (usable) return session;
    endSession();
    return null;
  }

  // Antrean pengguna itu sengaja dibiarkan, dan dikirim setelah ia login lagi.
  function endSession() {
    const { user } = store.get('session', null) || {};
    if (user) store.set('login:name', publicUser(user).username);
    store.set('session', null);
    clearTimeout(timer);
    failures = 0;
    status = 'idle';
    announce();
  }

  /** Server menolak token. Diabaikan bila sementara itu sudah ada sesi lain. */
  function rejectToken(token) {
    const session = store.get('session', null);
    if (session && session.token === token) endSession();
  }

  function profile() {
    const session = readSession();
    return session ? session.user.id : GUEST;
  }

  function publicUser({ id, name, email, username }) {
    const address = String(email || username || '');
    return { id, name, username: address.endsWith(DOMAIN) ? address.slice(0, -DOMAIN.length) : address };
  }

  /* ---------- Riwayat lokal ---------- */

  const list = (value) => (Array.isArray(value) ? value.filter((item) => item && typeof item.id === 'string' && typeof item.at === 'string') : []);
  const ids = (entries) => new Set(entries.map((entry) => entry.id));
  const emptyTotal = () => ({ plays: 0, seconds: 0, games: {} });

  function readLog(name) {
    const log = store.get('account:log:' + name, null) || {};
    const total = log.total && log.total.games ? log.total : emptyTotal();
    if (total.games[REWARD]) { // dihitung sebagai ronde oleh tab versi lama
      total.plays = Math.max(0, total.plays - total.games[REWARD].plays);
      delete total.games[REWARD];
    }
    return { entries: list(log.entries), total, syncedAt: log.syncedAt || 0 };
  }

  const writeLog = (name, log) => store.set('account:log:' + name, log);

  // Simpan bintang terpisah dari 300 ronde terbaru. Sinkronisasi atau mengulang level
  // dengan hasil lebih rendah tidak boleh mengunci kembali level yang sudah terbuka.
  const starKey = (profileId, game) => 'stars@' + profileId + ':' + game;
  function mergeStars(profileId, game, incoming) {
    const key = starKey(profileId, game.id);
    const best = store.get(key, {}) || {};
    let changed = false;
    for (let level = 1; level <= game.levels; level++) {
      const stars = incoming[level];
      if (Number.isInteger(stars) && stars <= 3 && stars > (best[level] || 0)) {
        best[level] = stars;
        changed = true;
      }
    }
    if (changed) store.set(key, best);
  }

  function progress(id) {
    const game = Supis.games.find((item) => item.id === id);
    const best = store.get(starKey(profile(), id), {}) || {};
    let cleared = 0;
    let highest = 0;
    let stars = 0;
    for (let level = 1; level <= game.levels; level++) {
      const count = best[level];
      if (Number.isInteger(count) && count >= 1 && count <= 3) {
        cleared++;
        highest = level;
        stars += count;
      }
    }
    return { best, stars, cleared, unlocked: Math.min(highest + 1, game.levels) };
  }

  /** Gabungkan tanpa id ganda, terbaru dulu. Untuk id yang sama, daftar pertama yang dipakai. */
  function merge(first, second) {
    const taken = ids(first);
    return first
      .concat(second.filter((entry) => !taken.has(entry.id)))
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .slice(0, HISTORY_LIMIT);
  }

  function addToTotal(total, entries) {
    const next = { plays: total.plays || 0, seconds: total.seconds || 0, games: Object.assign({}, total.games) };
    for (const entry of entries) {
      if (entry.game === REWARD) continue; // hadiah bukan ronde
      const game = Object.assign({ plays: 0, wins: 0, lastAt: '' }, next.games[entry.game]);
      next.plays += 1;
      next.seconds += entry.seconds || 0;
      game.plays += 1;
      if (entry.result === 'win') game.wins += 1;
      if (!game.lastAt || Date.parse(entry.at) > Date.parse(game.lastAt)) game.lastAt = entry.at;
      next.games[entry.game] = game;
    }
    return next;
  }

  function addToLog(name, entries) {
    const log = readLog(name);
    const known = ids(log.entries);
    const fresh = entries.filter((entry) => !known.has(entry.id));
    log.entries = merge(log.entries, fresh);
    log.total = addToTotal(log.total, fresh);
    writeLog(name, log);
    if (name === GUEST || readRewards(name)) addRewards(name, rewardKeys(fresh));
  }

  /* ---------- Hadiah ---------- */

  const rewardKeys = (entries) => entries.filter((entry) => entry.game === REWARD).map((entry) => shortId(entry.id));

  /** Kunci yang sudah ada di server, atau null bila riwayat akun ini belum pernah diambil di sini. */
  function readRewards(name) {
    const saved = store.get('account:rewards:' + name, null);
    return saved && Array.isArray(saved.keys) ? saved.keys : null;
  }

  function addRewards(name, keys) {
    const old = readRewards(name);
    const all = [...new Set((old || []).concat(keys))];
    if (old && all.length === old.length) return;
    const once = all.filter((key) => key.startsWith('pre-'));
    const daily = all.filter((key) => !key.startsWith('pre-')).sort((a, b) => (a.slice(4) < b.slice(4) ? -1 : 1));
    store.set('account:rewards:' + name, { keys: once.concat(daily.slice(-REWARD_KEEP)) });
  }

  /** Semua kunci yang sudah diambil profil ini, termasuk yang belum sampai di server. */
  function claimed(name) {
    const { entries } = readLog(name);
    return new Set((readRewards(name) || []).concat(rewardKeys(entries), name === GUEST ? [] : rewardKeys(unsent(name))));
  }

  /** Sebelum riwayat pertama datang, hadiah yang sudah diambil di perangkat lain belum ketahuan. */
  function rewardsReady() {
    if (!enabled) return true;
    const session = readSession();
    return Boolean(session && readRewards(session.user.id));
  }

  /** Ambil satu hadiah. Mengembalikan false bila sudah pernah diambil atau belum siap. */
  function claimReward(key, gold) {
    const name = profile();
    if (!REWARD_KEY.test(key) || !rewardsReady() || claimed(name).has(key)) return false;
    const owner = /[0-9a-f]{8}/i.exec(name);
    keep({
      id: REWARD + '-' + (owner ? owner[0].toUpperCase() : 'TAMU') + '-' + key,
      game: REWARD, mode: '', result: 'over', score: gold, seconds: 0, at: new Date().toISOString(),
    });
    return true;
  }

  /* ---------- Gold yang didapat ---------- */

  // Riwayat lokal hanya memuat 300 ronde, jadi totalnya dicatat sendiri. Potongan id cukup untuk mengenali ronde.
  const shortId = (id) => id.slice(-12);

  /** Bisakah halaman ini menghitung goldnya? Entri dari versi yang lebih baru membawa goldnya sendiri. */
  const isKnown = (entry) => entry.game === REWARD || typeof entry.gold === 'number' || Supis.games.some((game) => game.id === entry.game);

  function readGold(name) {
    const saved = store.get('account:purse:' + name, null);
    if (!saved) return moveGold(name);
    return { total: saved.total || 0, ids: Array.isArray(saved.ids) ? saved.ids : [] };
  }

  /** Pindahkan catatan lama. Totalnya bisa terlanjur dihitung terlalu kecil oleh tab versi lama, jadi paling sedikit
      sebesar gold dari ronde yang masih ada di sini, lalu dicocokkan lagi dengan server. */
  function moveGold(name) {
    const old = store.get('account:gold:' + name, null);
    if (!old) return { total: 0, ids: [] };
    const log = readLog(name);
    const waiting = name === GUEST ? [] : unsent(name);
    const queued = ids(waiting);
    const here = log.entries.filter((entry) => !queued.has(entry.id)).concat(waiting).filter(isKnown);
    const counted = new Set(Array.isArray(old.ids) ? old.ids : []);
    const missing = here.filter((entry) => !counted.has(shortId(entry.id)));
    const sum = (entries) => entries.reduce((total, entry) => total + Supis.goldFor(entry), 0);
    const gold = {
      total: Math.max((old.total || 0) + sum(missing), sum(here)),
      ids: [...counted, ...missing.map((entry) => shortId(entry.id))].slice(-COUNTED_LIMIT),
    };
    store.set('account:purse:' + name, gold);
    if (name !== GUEST && log.syncedAt) writeLog(name, Object.assign(log, { syncedAt: 0 }));
    return gold;
  }

  /** Tambahkan ronde yang belum pernah dihitung. Mengembalikan total yang baru. */
  function countGold(name, entries, start) {
    const gold = start || readGold(name);
    const counted = new Set(gold.ids);
    let changed = Boolean(start);
    for (const entry of entries) {
      const id = shortId(entry.id);
      // Game yang belum dikenal halaman ini tidak ditandai, supaya dihitung nanti oleh versi yang mengenalnya.
      if (counted.has(id) || !isKnown(entry)) continue;
      counted.add(id);
      gold.total += Supis.goldFor(entry);
      changed = true;
    }
    if (changed) store.set('account:purse:' + name, { total: gold.total, ids: [...counted].slice(-COUNTED_LIMIT) });
    return gold.total;
  }

  /** Total dari server mencakup semua ronde yang ada di sana, jadi tinggal ditambah ronde yang belum sampai. */
  function acceptGold(userId, total, onServer, newer) {
    const missing = newer.concat(unsent(userId));
    const skip = new Set(missing.map((entry) => shortId(entry.id)));
    const counted = readGold(userId).ids.concat(onServer.map((entry) => shortId(entry.id))).filter((id) => !skip.has(id));
    countGold(userId, missing, { total, ids: counted });
  }

  /** Total profil aktif, termasuk ronde yang masih menunggu dikirim. */
  function goldEarned() {
    const name = profile();
    const { entries } = readLog(name);
    return countGold(name, name === GUEST ? entries : entries.concat(unsent(name)));
  }

  /* ---------- Antrean kirim ---------- */

  function readQueue(userId) {
    const queue = list(store.get('account:queue:' + userId, []));
    if (!own.size) return queue;
    const queued = ids(queue);
    const done = ids(readLog(userId).entries.concat(readHeld(userId).entries)); // sudah diurus oleh tab lain
    for (const [id, item] of own) {
      if (item.userId !== userId || item.held || queued.has(id)) continue;
      if (done.has(id)) own.delete(id);
      else queue.push(item.entry);
    }
    return queue;
  }

  const writeQueue = (userId, queue) => store.set('account:queue:' + userId, queue.slice(-QUEUE_LIMIT));

  function enqueue(userId, entries) {
    const queue = readQueue(userId);
    const known = ids(queue);
    writeQueue(userId, queue.concat(entries.filter((entry) => !known.has(entry.id))));
  }

  /* ---------- Ronde yang gamenya belum dikenal server ---------- */

  function readHeld(userId) {
    const held = store.get('account:kept:' + userId, null) || {};
    const entries = list(held.entries);
    const lost = lostHeld(userId, entries);
    return { entries: lost.length ? entries.concat(lost) : entries, triedAt: held.triedAt || (lost.length ? Date.now() : 0) };
  }

  /** Ronde tertahan dari tab ini yang hilang dari simpanan karena tertimpa tab lain. */
  function lostHeld(userId, entries) {
    const mine = [...own.values()].filter((item) => item.held && item.userId === userId);
    if (!mine.length) return mine;
    const found = ids(entries.concat(readLog(userId).entries, list(store.get('account:queue:' + userId, []))));
    return mine.filter((item) => !found.has(item.entry.id)).map((item) => item.entry);
  }

  function restoreHeld() {
    const session = own.size ? readSession() : null;
    if (!session) return;
    const { entries, triedAt } = readHeld(session.user.id);
    const stored = store.get('account:kept:' + session.user.id, null);
    if (entries.length > (stored ? list(stored.entries).length : 0)) writeHeld(session.user.id, entries, triedAt);
  }

  /** Ambil ronde tertahan dari kunci lama. Kunci lamanya hanya dikosongkan saat halaman dimuat, karena tab versi lama
      menulisnya lagi setiap kali kosong. */
  function moveHeld(clear) {
    const session = readSession();
    const userId = session && session.user.id;
    const old = session && store.get('account:held:' + userId, null);
    if (!old) return;
    const { entries, triedAt } = readHeld(userId);
    const found = ids(entries.concat(readLog(userId).entries, readQueue(userId)));
    const fresh = list(old.entries).filter((entry) => !found.has(entry.id));
    if (fresh.length) writeHeld(userId, entries.concat(fresh), triedAt || old.triedAt || Date.now());
    if (clear) store.set('account:held:' + userId, null);
  }

  function writeHeld(userId, entries, triedAt) {
    let extra = entries.length - HELD_LIMIT; // lepas yang terlama, kecuali hadiah dan pemegang rekor
    const kept = extra > 0 ? entries.filter((entry) => entry.game === REWARD || entry.score === Supis.scores.best(entry.game) || extra-- <= 0) : entries;
    store.set('account:kept:' + userId, kept.length ? { entries: kept.slice(-HELD_LIMIT), triedAt } : null);
  }

  // Selisih mutlak: jam perangkat yang pernah maju tidak boleh menahan percobaan selamanya.
  function heldDue(userId) {
    const { entries, triedAt } = readHeld(userId);
    return entries.length > 0 && Math.abs(Date.now() - triedAt) > HELD_RETRY;
  }

  function markHeld(userId, triedAt) {
    writeHeld(userId, readHeld(userId).entries, triedAt);
  }

  /** Beberapa ronde terbaru dari tiap game, cukup satu permintaan untuk tahu apakah server sudah diperbarui. */
  function heldSample(userId) {
    const count = {};
    return readHeld(userId).entries.reverse().filter((entry) => {
      count[entry.game] = (count[entry.game] || 0) + 1;
      return count[entry.game] <= HELD_SAMPLE;
    }).slice(0, BATCH);
  }

  /** Ronde campaign yang benar menurut halaman ini. Bila tetap ditolak, server belum mengenal levelnya
      (misalnya level 21 ke atas di Code.gs lama), jadi harus ditahan, bukan dibuang. */
  function isSound({ game, mode, result, score }) {
    const { levels } = Supis.games.find((item) => item.id === game) || {};
    const stage = levels && /^lv([1-9]\d?)-s([0-3])$/.exec(mode);
    return Boolean(stage) && Number(stage[1]) <= levels && result === (stage[2] === '0' ? 'lose' : 'win') && typeof score === 'number';
  }

  /** Baru saja ditolak satu per satu, padahal gamenya dikenal server. Tanpa ini ia dikirim terus-menerus. */
  const resting = (entry) => typeof entry.triedAt === 'number' && Math.abs(Date.now() - entry.triedAt) < HELD_RETRY;

  /** Pilah antrean dan ronde tertahan setelah server menjawab.
      saved: baru diterima, rejected: ditolak, stored: sudah ada di server dan di riwayat lokal.
      games: daftar game yang dikenal server (server lama tidak mengirimnya).
      early: hadiah yang tanggalnya masih di depan menurut server, karena jam perangkat ini pernah maju. */
  function settle(userId, { saved = new Set(), rejected = new Set(), stored = new Set(), early = new Set(), games = [] }) {
    const queue = readQueue(userId);
    const queued = ids(queue);
    const held = readHeld(userId);
    const waiting = held.entries.filter((entry) => !queued.has(entry.id));
    const known = new Set(games);
    const seen = readLog(userId).total.games;
    for (const entry of queue) if (saved.has(entry.id) && !seen[entry.game]) known.add(entry.game);
    const revived = new Set(); // yang dulu ditolak sekarang diterima, jadi sisanya layak dicoba juga
    for (const entry of waiting) {
      if (!saved.has(entry.id)) continue;
      known.add(entry.game);
      if (entry.triedAt) revived.add(entry.game);
    }
    addToLog(userId, queue.concat(waiting).filter((entry) => saved.has(entry.id)));

    const nextQueue = [];
    const nextHeld = [];
    for (const entry of waiting.concat(queue)) {
      const { id, game } = entry;
      if (saved.has(id) || stored.has(id)) continue;
      if (!rejected.has(id)) (queued.has(id) || (known.has(game) && (!resting(entry) || revived.has(game))) ? nextQueue : nextHeld).push(entry);
      else if (early.has(id) || (games.includes(game) && isSound(entry))) nextHeld.push(Object.assign({}, entry, { triedAt: Date.now() }));
      // Gamenya dikenal server tapi rondenya tetap ditolak: isinya rusak, dibuang. Game yang tidak dikenal
      // halaman ini tetap disimpan, karena bisa jadi halamannya yang versi lama.
      else if (!games.includes(game)) nextHeld.push(entry);
    }
    const kept = ids(nextHeld);
    for (const id of [...saved, ...rejected, ...stored]) if (!kept.has(id)) own.delete(id);
    for (const [id, item] of own) if (item.userId === userId) item.held = kept.has(id);
    writeQueue(userId, nextQueue);
    if (held.entries.length || nextHeld.length) writeHeld(userId, nextHeld, held.entries.length ? held.triedAt : Date.now());
    announce();
  }

  /* ---------- Jaringan ---------- */

  /** Selalu menghasilkan { ok, error?, code? }. network: true berarti server tidak terjangkau. */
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
        keepalive: true, // tetap terkirim walau pemain langsung pindah halaman
        signal: controller.signal,
      });
      const answer = await response.json();
      if (answer && answer.ok === true) return answer;
      if (answer && answer.ok === false) return { ok: false, error: String(answer.error || TEXT.odd), code: answer.code };
      return { ok: false, error: TEXT.odd };
    } catch (err) {
      const error = navigator.onLine === false ? TEXT.offline : controller.signal.aborted ? TEXT.timeout : TEXT.unreachable;
      return { ok: false, error, network: true };
    } finally {
      clearTimeout(limit);
    }
  }

  const gamesOf = (answer) => (Array.isArray(answer.games) ? answer.games : []);
  const parcelFor = (userId) => (courier ? courier.next(userId) : null);
  const hasWork = (userId) => readQueue(userId).length > 0 || heldDue(userId) || parcelFor(userId) !== null;

  async function sendBatch(session, batch) {
    const { token, user } = session;
    batch.forEach((entry) => sending.add(entry.id));
    // Server menyimpan gold ini hanya untuk game yang belum ada di daftarnya.
    const entries = batch.map((entry) => (isKnown(entry) && entry.gold === undefined ? Object.assign({}, entry, { gold: Supis.goldFor(entry) }) : entry));
    const answer = await call('saveHistory', { token, entries }, SAVE_TIMEOUT);
    batch.forEach((entry) => sending.delete(entry.id));
    if (answer.code === 'session') rejectToken(token);
    if (!answer.ok) return answer;

    const saved = new Set([].concat(answer.saved || []));
    const rejected = new Set([].concat(answer.rejected || []));
    if (!batch.some((entry) => saved.has(entry.id) || rejected.has(entry.id))) return { ok: false, error: TEXT.odd };
    const early = new Set([].concat(answer.early || []));
    const games = gamesOf(answer);
    settle(user.id, { saved, rejected, early, games });
    // Hadiah yang sama bisa sudah diambil di perangkat lain dengan jumlah berbeda. Yang berlaku yang ada di server.
    if (batch.some(({ id, game }) => game === REWARD && !early.has(id) && (saved.has(id) || (rejected.has(id) && games.includes(REWARD))))) askAgain(user.id);
    return answer;
  }

  /** Riwayat perlu diambil ulang dari server begitu antreannya selesai. */
  function askAgain(userId) {
    const log = readLog(userId);
    if (log.syncedAt) writeLog(userId, Object.assign(log, { syncedAt: 0 }));
  }

  /** Satu permintaan milik wallet.js. Mengembalikan jawaban gagal bila harus diulang nanti. */
  async function sendParcel({ token, user }, parcel) {
    const answer = await call(parcel.action, Object.assign({ token }, parcel.data), SAVE_TIMEOUT);
    if (answer.code === 'session') {
      rejectToken(token);
      return answer;
    }
    const { done, stale } = courier.settle(user.id, parcel, answer);
    if (stale) askAgain(user.id);
    return done ? { ok: true } : answer;
  }

  /** Kirim antrean sampai habis, terlama dulu supaya urutan di Sheet ikut waktu. Setelah itu baru ronde
      yang tertahan, bila sudah waktunya dicoba, lalu pembelian, karena server menghitung gold dari rondenya. */
  async function drain() {
    for (;;) {
      const session = readSession();
      if (!session) return { ok: true };
      const batch = readQueue(session.user.id).slice(0, BATCH);
      const retry = !batch.length && heldDue(session.user.id);
      const parcel = batch.length || retry ? null : parcelFor(session.user.id);
      if (!batch.length && !retry && !parcel) return { ok: true };
      setStatus('syncing');
      const answer = parcel ? await sendParcel(session, parcel) : await sendBatch(session, retry ? heldSample(session.user.id) : batch);
      if (!answer.ok) return answer;
      if (retry) markHeld(session.user.id, Date.now());
    }
  }

  function flush() {
    if (!flushing) {
      flushing = drain().then((answer) => {
        flushing = null;
        return conclude(answer);
      });
    }
    return flushing;
  }

  /** Perbarui status dan atur percobaan berikutnya, makin lama makin jarang. */
  function conclude(answer) {
    const session = readSession();
    if (answer.ok || !session) {
      failures = 0;
      setStatus('idle');
      // Ada ronde yang selesai saat riwayat sedang diambil, atau riwayatnya perlu diambil ulang.
      if (session && (hasWork(session.user.id) || !readLog(session.user.id).syncedAt)) schedule(AFTER_FINISH);
    } else {
      const wait = answer.code === 'limit' ? RETRY_LIMITED : Math.min(RETRY_MAX, RETRY_FIRST * 2 ** failures);
      failures += 1;
      setStatus(answer.network ? 'offline' : 'idle');
      schedule(wait * (0.8 + Math.random() * 0.4));
    }
    return answer;
  }

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(syncNow, delay);
  }

  function syncNow() {
    clearTimeout(timer);
    const session = readSession();
    if (!session) return;
    if (navigator.onLine === false) {
      setStatus('offline'); // event 'online' yang melanjutkan
      return;
    }
    if (Date.now() - readLog(session.user.id).syncedAt > STALE_AFTER) refresh();
    else if (hasWork(session.user.id)) flush();
    else setStatus('idle');
  }

  /** Halaman ditinggalkan: kirim yang belum dalam perjalanan. Jawabannya boleh tidak sempat dibaca,
      karena ronde yang sama akan dikirim lagi dan server mengenali id-nya. */
  function sendBeforeLeaving() {
    const session = readSession();
    if (!session || navigator.onLine === false) return;
    const batch = readQueue(session.user.id).filter((entry) => !sending.has(entry.id)).slice(0, BATCH);
    if (!batch.length) return;
    clearTimeout(timer);
    if (flushing) sendBatch(session, batch).then(conclude);
    else flush();
  }

  /* ---------- Ambil dari server ---------- */

  function refresh() {
    const session = readSession();
    if (!session) return Promise.resolve({ ok: true });
    if (refreshing && refreshing.token === session.token) return refreshing.promise;
    const job = { token: session.token };
    job.promise = download(session).then((answer) => {
      if (refreshing === job) refreshing = null;
      return answer.ok ? { ok: true } : { ok: false, error: answer.error };
    });
    refreshing = job;
    return job.promise;
  }

  /** Tombol Perbarui: ronde yang tertahan ikut dicoba lagi sekarang juga. */
  function refreshByUser() {
    const session = readSession();
    if (session && readHeld(session.user.id).entries.length) markHeld(session.user.id, 0);
    return refresh();
  }

  async function download(session) {
    const { token, user } = session;
    const sent = await flush();
    if (sent.network || sent.code === 'session') return sent;

    setStatus('syncing');
    const before = ids(readLog(user.id).entries);
    const askedAt = Date.now();
    const answer = await call('history', { token }, READ_TIMEOUT);
    if (answer.code === 'session') rejectToken(token);
    if (answer.ok) acceptHistory(user.id, answer, before, askedAt);
    // Kegagalan menyimpan tadi sudah punya jadwal ulang sendiri, jangan dianggap beres.
    if (answer.ok && !sent.ok) setStatus('idle');
    else conclude(answer);
    return answer;
  }

  function acceptHistory(userId, answer, before, askedAt) {
    const server = list(answer.entries);
    const onServer = ids(server);
    const log = readLog(userId);
    addRewards(userId, rewardKeys(server).concat(Array.isArray(answer.rewards) ? answer.rewards : []));
    // Hadiah lama bisa sudah di luar 300 entri yang dikirim, jadi dikenali dari kuncinya.
    const taken = new Set(answer.rewards || []);
    for (const entry of log.entries.concat(unsent(userId))) if (entry.game === REWARD && taken.has(shortId(entry.id))) onServer.add(entry.id);
    // Baru diterima server saat permintaan ini berjalan, jadi belum tentu ikut di jawabannya.
    const newer = log.entries.filter((entry) => !before.has(entry.id) && !onServer.has(entry.id));
    const total = answer.summary && answer.summary.games ? answer.summary : addToTotal(emptyTotal(), server);
    for (const game of Supis.games) {
      const stats = total.games[game.id];
      if (game.levels && stats && stats.stars) mergeStars(userId, game, stats.stars);
    }
    writeLog(userId, { entries: merge(server, newer), total: addToTotal(total, newer), syncedAt: Date.now() });
    settle(userId, { stored: onServer, games: gamesOf(answer) });
    if (typeof answer.gold === 'number' && answer.gold >= 0) acceptGold(userId, answer.gold, server, newer);
    else countGold(userId, server); // server lama: jumlahkan dari ronde yang pernah terlihat
    if (courier) courier.history(userId, answer, askedAt);
    if (profile() === userId) submitBests(answer.bests || {});
    announce();
  }

  function submitBests(bests) {
    for (const game of Supis.games) {
      for (const { key } of game.scores) {
        if (typeof bests[key] === 'number' && isFinite(bests[key])) Supis.scores.submit(key, bests[key]);
      }
    }
  }

  /* ---------- Ronde selesai ---------- */

  /** Simpan satu entri baru di profil aktif, lalu kirim. */
  function keep(entry) {
    const session = readSession();
    if (session) {
      own.set(entry.id, { userId: session.user.id, entry });
      enqueue(session.user.id, [entry]);
      schedule(AFTER_FINISH);
    } else {
      addToLog(GUEST, [entry]);
    }
    countGold(session ? session.user.id : GUEST, [entry]);
    announce();
  }

  function record(event) {
    try {
      const { id, game, mode, result, score, seconds, at } = event.detail;
      const entry = { id, game, mode, result, score, seconds, at };
      entry.gold = Supis.goldFor(entry); // ikut disimpan, supaya tab dan server yang belum mengenal gamenya tetap tahu
      const session = readSession();
      const campaign = Supis.games.find((item) => item.id === game && item.levels);
      const stage = campaign && result === 'win' && /^lv([1-9]\d?)-s([1-3])$/.exec(mode);
      if (stage) mergeStars(session ? session.user.id : GUEST, campaign, { [stage[1]]: Number(stage[2]) });
      keep(entry);
    } catch (err) {
      /* riwayat tidak boleh mengganggu permainan */
    }
  }

  /* ---------- Data tamu ---------- */

  /** Rekor tamu yang rondenya tidak ada di riwayat (misalnya dari sebelum riwayat dicatat), sebagai entri.
      Id-nya tetap untuk rekor yang sama, jadi tidak bisa masuk dua kali. */
  function recordsWithoutEntry(entries) {
    const oldest = entries.length ? Date.parse(entries[entries.length - 1].at) - 1000 : Date.now();
    const found = [];
    for (const game of Supis.games) {
      for (const { key, format } of game.scores) {
        const score = store.get('best:' + key, null);
        const mode = key === game.id ? '' : key.slice(game.id.length + 1);
        if (typeof score !== 'number' || !isFinite(score) || score <= 0) continue;
        if (entries.some((entry) => entry.game === game.id && entry.score === score && (!mode || entry.mode === mode))) continue;
        found.push({
          id: 'rekor-' + key + '-' + String(score).replace(/\D/g, '_'),
          game: game.id,
          mode,
          result: mode || game.id === 'tictactoe' ? 'win' : 'over',
          score,
          seconds: format === 'time' ? score : 0,
          at: new Date(oldest).toISOString(),
        });
      }
    }
    return found;
  }

  function guestEntries() {
    const { entries } = readLog(GUEST);
    return entries.concat(recordsWithoutEntry(entries));
  }

  async function importGuest() {
    const session = readSession();
    if (!session) return { ok: false, error: TEXT.guest };
    const known = ids(readLog(session.user.id).entries.concat(readHeld(session.user.id).entries));
    const taken = claimed(session.user.id);
    const isTaken = (entry) => entry.game === REWARD && taken.has(shortId(entry.id));
    enqueue(session.user.id, guestEntries().filter((entry) => !known.has(entry.id) && !isTaken(entry)).reverse());
    for (const game of Supis.games) {
      for (const { key } of game.scores) {
        const score = store.get('best:' + key, null);
        if (score === null) continue;
        if (typeof score === 'number' && isFinite(score)) Supis.scores.submit(key, score);
        store.set('best:' + key, null);
      }
    }
    goldEarned(); // hitung ronde pindahannya sebelum antreannya berjalan
    store.set('account:log:' + GUEST, null);
    store.set('account:gold:' + GUEST, null);
    store.set('account:purse:' + GUEST, null);
    store.set('account:rewards:' + GUEST, null);
    if (courier) courier.adopt(session.user.id);
    announce();
    await flush(); // bila gagal, datanya sudah aman di antrean akun
    return { ok: true };
  }

  /* ---------- Masuk, keluar, password ---------- */

  const clean = (value) => (typeof value === 'string' ? value.trim() : '');
  const strongPassword = (value) => typeof value === 'string' && value.length >= 8 && value.length <= 128 && /[A-Za-z]/.test(value) && /[0-9]/.test(value);
  const refuse = (error) => Promise.resolve({ ok: false, error });

  async function enter(action, data) {
    const answer = await call(action, Object.assign({ sessionDays: Supis.config.SESSION_DAYS }, data), LOGIN_TIMEOUT);
    if (!answer.ok) return answer;
    const { token, expiresAt, user } = answer;
    if (!token || !user || !user.id) return { ok: false, error: TEXT.odd };
    store.set('session', { token, expiresAt, user: { id: user.id, name: user.name, email: user.email } });
    if (!readSession()) return { ok: false, error: TEXT.clock };
    failures = 0;
    moveHeld(true);
    announce();
    refresh();
    return { ok: true };
  }

  const validUsername = (value) => /^[a-z0-9._]{3,20}$/.test(value);

  /** Server berbicara tentang email. Pemain yang memakai username membaca pesan yang sama dengan kata username. */
  function forUsername(answer) {
    if (answer.ok) return answer;
    if (/email sudah terdaftar/i.test(answer.error)) return { ok: false, error: TEXT.taken };
    if (/format email/i.test(answer.error)) return { ok: false, error: TEXT.username };
    return Object.assign({}, answer, { error: answer.error.replace(/\bEmail\b/g, 'Username').replace(/\bemail\b/g, 'username') });
  }

  /** Lima kali gagal mengunci satu nama, dan password yang benar pun ditolak sampai kuncinya habis. Server tidak
      mengirim sisa waktunya, jadi dihitung dari saat kunci itu pertama terlihat di sini. Bila sebenarnya sudah lebih
      lama terkunci, jam yang tampil hanya terlalu lambat, tidak pernah terlalu cepat. */
  function explainLock(name, answer) {
    const seen = store.get('login:lock', null);
    const mine = Boolean(seen) && seen.name === name;
    if (answer.code !== 'locked') {
      if (mine && !answer.network) store.set('login:lock', null);
      return answer;
    }
    const now = Date.now();
    const until = mine && seen.until > now && seen.until <= now + LOCK_TIME ? seen.until : now + LOCK_TIME;
    store.set('login:lock', { name, until });
    const open = new Date(Math.ceil(until / 60000) * 60000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    return { ok: false, error: 'Login untuk ' + name + ' dikunci sementara karena 5 kali gagal. Selama dikunci, password yang benar pun ditolak. Coba lagi jam ' + open + '.' };
  }

  async function register(data) {
    const username = clean(data && data.username).toLowerCase();
    const password = data && data.password;
    if (!enabled) return refuse(TEXT.disabled);
    if (!validUsername(username)) return refuse(TEXT.username);
    if (!strongPassword(password)) return refuse(TEXT.password);
    return forUsername(await enter('register', { name: username, email: username + DOMAIN, password }));
  }

  /** Akun lama masuk dengan email aslinya, dan pesan dari server dibiarkan apa adanya. */
  async function login(data) {
    const username = clean(data && data.username).toLowerCase();
    const password = data && data.password;
    if (!enabled) return refuse(TEXT.disabled);
    if (!username || !password) return refuse(TEXT.login);
    if (username.includes('@') && !username.endsWith(DOMAIN)) return explainLock(username, await enter('login', { email: username, password }));
    const name = username.replace(DOMAIN, '');
    if (!validUsername(name)) return refuse(TEXT.username);
    return explainLock(name, forUsername(await enter('login', { email: name + DOMAIN, password })));
  }

  async function logout() {
    const session = readSession();
    if (session) {
      endSession();
      store.set('account:log:' + session.user.id, null); // salinannya ada di server, yang belum terkirim tetap di antrean atau tertahan
      await call('logout', { token: session.token }, READ_TIMEOUT);
    }
    return { ok: true };
  }

  async function changePassword(data) {
    const { oldPassword, newPassword } = data || {};
    const session = readSession();
    if (!session) return { ok: false, error: TEXT.guest };
    if (!oldPassword) return { ok: false, error: TEXT.oldPassword };
    if (!strongPassword(newPassword)) return { ok: false, error: TEXT.password };
    if (oldPassword === newPassword) return { ok: false, error: TEXT.samePassword };
    const answer = await call('changePassword', { token: session.token, oldPassword, newPassword }, LOGIN_TIMEOUT);
    if (answer.code === 'session') rejectToken(session.token);
    return explainLock(publicUser(session.user).username, answer); // hitungannya jadi satu dengan login
  }

  /* ---------- API publik ---------- */

  function unsent(userId) {
    const queue = readQueue(userId);
    const queued = ids(queue);
    return queue.concat(readHeld(userId).entries.filter((entry) => !queued.has(entry.id)));
  }

  Supis.account = {
    progress,
    enabled,
    register,
    login,
    logout,
    changePassword,
    refresh: refreshByUser,
    importGuest,
    get user() {
      const session = readSession();
      return session ? publicUser(session.user) : null;
    },
    get status() {
      return status;
    },
    get pending() {
      const session = readSession();
      return session ? readQueue(session.user.id).length : 0;
    },
    /** Ronde yang menunggu server diperbarui. Tidak termasuk pending, karena tidak ada yang perlu dilakukan pemain. */
    get held() {
      const session = readSession();
      return session ? readHeld(session.user.id).entries.length : 0;
    },
    /** Gold dari semua ronde profil aktif. Dipakai wallet.js. */
    get gold() {
      return goldEarned();
    },
    /** Id pemilik simpanan yang aktif: id pengguna atau 'guest'. */
    get profile() {
      return profile();
    },
    /** Hadiah harian, misi, roda, dan prestasi. Dipakai rewards.js, aturannya di docs/HADIAH.md. */
    rewards: {
      get ready() {
        return rewardsReady();
      },
      /** Set berisi kunci yang sudah diambil profil aktif. */
      keys: () => claimed(profile()),
      /** true bila goldnya masuk, false bila hadiah itu sudah pernah diambil atau belum siap. */
      claim: claimReward,
    },
    /** Khusus wallet.js, supaya pembelian memakai antrean, jadwal ulang, dan status yang sama dengan ronde:
        next(userId) permintaan berikutnya { action, data } atau null,
        settle(userId, permintaan, jawaban) { done, stale }: tidak perlu diulang, riwayat perlu diambil ulang,
        history(userId, jawaban, askedAt) jawaban riwayat baru, adopt(userId) data tamu dipindahkan. */
    attach(handlers) {
      courier = handlers;
    },
    /** Kirim yang menunggu sekarang juga. */
    push() {
      failures = 0;
      schedule(0);
    },
    get guestCount() {
      return readSession() ? guestEntries().length : 0;
    },
    history() {
      const name = profile();
      const { entries } = readLog(name);
      return name === GUEST ? entries : merge(entries, unsent(name));
    },
    summary() {
      const name = profile();
      const log = readLog(name);
      if (name === GUEST) return log.total;
      const known = ids(log.entries);
      return addToTotal(log.total, unsent(name).filter((entry) => !known.has(entry.id)));
    },
  };

  /* ---------- Mulai ---------- */

  document.addEventListener('supis:finish', record);
  readSession(); // sesi yang sudah lewat dibuang sebelum rekor pertama dibaca
  moveHeld(true);

  if (enabled) {
    // Akun yang terakhir disinkronkan versi lama belum punya daftar hadiah dari server.
    if (readSession() && !rewardsReady()) askAgain(profile());
    if (navigator.onLine === false && readSession()) status = 'offline';
    schedule(AFTER_LOAD);
    window.addEventListener('online', () => {
      failures = 0;
      syncNow();
    });
    window.addEventListener('offline', () => {
      if (readSession()) setStatus('offline');
    });
    window.addEventListener('pagehide', sendBeforeLeaving);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) sendBeforeLeaving();
      else syncNow();
    });
  }
  // Tab lain masuk, keluar, atau menambah riwayat.
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === 'supis:session' || event.key.startsWith('supis:account:') || event.key.startsWith('supis:stars@')) announce();
    if (event.key && event.key.startsWith('supis:account:kept:')) restoreHeld();
    if (event.key && event.key.startsWith('supis:account:held:')) moveHeld(false);
  });
})();
