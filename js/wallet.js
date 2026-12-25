/* Dompet gold dan skin yang sudah dibeli. Gold didapat dihitung oleh account.js dari semua ronde, jadi
   saldonya selalu bisa dihitung ulang. Kontrak: docs/V4.md.

   Simpanan per profil ('guest' atau id pengguna), tetap ada setelah logout:
     wallet:<profil> : { items: { '<game>/<skin>': { price, at, sent, savedAt } }, parkedAt, refund }
       sent     : pembeliannya sudah dicatat server
       parkedAt : server belum mengenal pembelian (Code.gs lama), dicoba lagi sesekali
       refund   : pembelian terakhir yang ditolak server dan belum dilihat pemain */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { store, account } = Supis;

  const GUEST = 'guest';
  const PARK_TIME = 6 * 3600000;

  const TEXT = {
    unknown: 'Skin ini tidak ada di toko.',
    poor: (missing) => 'Gold kamu kurang ' + Supis.formatNumber(missing) + '.',
  };

  // Pembelian dari tab ini yang belum dicatat server, untuk jaga-jaga bila simpanannya tertimpa tab lain.
  const mine = new Map(); // '<profil>|<game>/<skin>' -> item

  const keyOf = (game, skin) => game + '/' + skin;
  const priceOf = (item) => (typeof item.price === 'number' && item.price > 0 ? item.price : 0);

  function skinOf(game, id) {
    const found = Supis.games.find((item) => item.id === game);
    return ((found && found.skins) || []).find((item) => item.id === id) || null;
  }

  /* ---------- Simpanan ---------- */

  function read(profile) {
    const saved = store.get('wallet:' + profile, null) || {};
    const wallet = { items: Object.assign({}, saved.items), parkedAt: saved.parkedAt || 0, refund: saved.refund || null };
    for (const [id, item] of mine) {
      const at = id.indexOf('|');
      const key = id.slice(at + 1);
      if (id.slice(0, at) !== profile) continue;
      const { refund } = wallet;
      const refused = refund && keyOf(refund.game, refund.skin) === key && refund.at >= item.at;
      if (refused || (wallet.items[key] && wallet.items[key].sent)) mine.delete(id);
      else if (!wallet.items[key]) wallet.items[key] = item;
    }
    return wallet;
  }

  const write = (profile, wallet) => store.set('wallet:' + profile, wallet);

  const spentOn = (items) => Object.values(items).reduce((sum, item) => sum + priceOf(item), 0);

  function put(wallet, profile, key, price) {
    const item = { price, at: Date.now(), sent: false };
    wallet.items[key] = item;
    if (profile !== GUEST) mine.set(profile + '|' + key, item);
  }

  /* ---------- Pemberitahuan ---------- */

  let shown = '';

  /** Kirim supis:wallet bila ada yang berubah sejak pemberitahuan terakhir. */
  function announce(detail) {
    const { profile, gold } = account;
    const { items, refund } = read(profile);
    const now = [profile, gold, spentOn(items), Object.keys(items), unsent(items), refund && refund.at].join();
    if (now === shown && !detail) return;
    shown = now;
    document.dispatchEvent(new CustomEvent('supis:wallet', { detail: detail || {} }));
  }

  /* ---------- Membeli ---------- */

  async function buy(game, skin) {
    const entry = skinOf(game, skin);
    if (!entry) return { ok: false, error: TEXT.unknown };
    const { profile } = account;
    const wallet = read(profile);
    const key = keyOf(game, skin);
    if (!entry.price || wallet.items[key]) return { ok: true }; // klik ganda tidak membayar dua kali
    const missing = entry.price - (account.gold - spentOn(wallet.items));
    if (missing > 0) return { ok: false, error: TEXT.poor(missing) };
    put(wallet, profile, key, entry.price);
    if (wallet.refund && keyOf(wallet.refund.game, wallet.refund.skin) === key) wallet.refund = null;
    write(profile, wallet);
    announce();
    account.push();
    return { ok: true };
  }

  /* ---------- Menyamakan dengan server (dipanggil account.js) ---------- */

  // Selisih mutlak: jam perangkat yang pernah maju tidak boleh menahan percobaan selamanya.
  const parked = (wallet) => wallet.parkedAt > 0 && Math.abs(Date.now() - wallet.parkedAt) < PARK_TIME;

  function next(profile) {
    const wallet = read(profile);
    if (parked(wallet)) return null;
    const waiting = Object.keys(wallet.items).filter((key) => !wallet.items[key].sent);
    if (!waiting.length) return null;
    const key = waiting.reduce((first, item) => (wallet.items[item].at < wallet.items[first].at ? item : first));
    const [game, skin] = key.split('/');
    return { action: 'buy', data: { game, skin } };
  }

  function settle(profile, { data }, answer) {
    const key = keyOf(data.game, data.skin);
    const wallet = read(profile);
    if (answer.ok) {
      const price = typeof answer.price === 'number' ? answer.price : priceOf(wallet.items[key] || {});
      wallet.items[key] = { price, at: Date.now(), sent: true, savedAt: Date.now() };
      wallet.parkedAt = 0;
      write(profile, wallet);
      announce();
      return { done: true };
    }
    // Server lama, skin yang belum dikenal server, atau masih ada ronde yang belum bisa dikirim: tahan dulu.
    if (answer.error === 'Aksi tidak dikenali.' || answer.code === 'unknown' || (answer.code === 'gold' && account.held)) {
      wallet.parkedAt = Date.now();
      write(profile, wallet);
      return { done: true };
    }
    if (answer.code !== 'gold') return { done: false };
    refund(profile, wallet, data);
    return { done: true, stale: true };
  }

  /** Server menghitung goldnya tidak cukup, misalnya karena sudah dibelanjakan di perangkat lain. */
  function refund(profile, wallet, { game, skin }) {
    const key = keyOf(game, skin);
    const entry = skinOf(game, skin);
    const worn = profile === account.profile && Supis.skins && Supis.skins.current(game) === skin;
    const item = wallet.items[key];
    delete wallet.items[key];
    mine.delete(profile + '|' + key);
    wallet.refund = { game, skin, name: entry ? entry.name : skin, price: item ? priceOf(item) : 0, at: Date.now() };
    write(profile, wallet);
    if (profile === account.profile) announce({ refund: wallet.refund });
    if (worn) document.dispatchEvent(new CustomEvent('supis:skin', { detail: { game, id: Supis.skins.current(game) } }));
  }

  /** Jawaban riwayat dari server baru memuat semua pembelian akun ini, termasuk dari perangkat lain. */
  function history(profile, answer, askedAt) {
    if (!Array.isArray(answer.purchases)) return;
    const wallet = read(profile);
    const items = {};
    for (const { game, skin, price } of answer.purchases) items[keyOf(game, skin)] = { price, at: askedAt, sent: true };
    for (const [key, item] of Object.entries(wallet.items)) {
      if (!items[key] && (!item.sent || item.savedAt >= askedAt)) items[key] = item;
    }
    wallet.items = items;
    wallet.parkedAt = 0;
    write(profile, wallet);
    announce();
  }

  /** Skin yang dibeli sebagai tamu ikut pindah ke akun, sama seperti rondenya. */
  function adopt(profile) {
    const guest = read(GUEST);
    const wallet = read(profile);
    for (const [key, item] of Object.entries(guest.items)) if (!wallet.items[key]) put(wallet, profile, key, priceOf(item));
    write(profile, wallet);
    store.set('wallet:' + GUEST, null);
  }

  /* ---------- API publik ---------- */

  const spent = () => spentOn(read(account.profile).items);
  const unsent = items => Object.values(items).filter(item => !item.sent).length;

  Supis.wallet = {
    get pending() {
      return unsent(read(account.profile).items);
    },
    get earned() {
      return account.gold;
    },
    get spent() {
      return spent();
    },
    get balance() {
      return Math.max(0, account.gold - spent());
    },
    owns: (game, skin) => Boolean(read(account.profile).items[keyOf(game, skin)]),
    buy,
    /** Pembelian yang ditolak server dan goldnya sudah kembali: { game, skin, name, price, at }, atau null.
        Tersimpan sampai clearRefund(), jadi bisa ditampilkan di halaman berikutnya. */
    get refund() {
      return read(account.profile).refund;
    },
    clearRefund() {
      const { profile } = account;
      const wallet = read(profile);
      if (!wallet.refund) return;
      wallet.refund = null;
      write(profile, wallet);
      announce();
    },
  };

  account.attach({ next, settle, history, adopt });
  document.addEventListener('supis:finish', () => announce()); // setelah account.js mencatat rondenya
  document.addEventListener('supis:account', () => announce());
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key.startsWith('supis:wallet:')) announce();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) announce();
  });
  announce();
})();
