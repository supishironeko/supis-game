/* Daftar dan pilihan skin. Nama dan harga ada di config.js, gambarnya di js/skins/<game>.js,
   kepemilikannya di wallet.js. Kontrak: docs/V4.md. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { store } = Supis;
  const painters = {}; // { [game]: { data: { [id]: object }, preview } }

  const listOf = (game) => (Supis.games.find((item) => item.id === game) || {}).skins || [];
  const free = (skin) => skin.price === 0;

  function key(game) {
    const session = store.get('session', null);
    return 'skin@' + (session && session.user ? session.user.id : 'guest') + ':' + game;
  }

  function owned(game, id) {
    const skin = listOf(game).find((item) => item.id === id);
    return Boolean(skin) && (free(skin) || Boolean(Supis.wallet && Supis.wallet.owns(game, id)));
  }

  Supis.skins = {
    /** [{ id, name, price, effect }], yang pertama gratis. Kosong bila gamenya tidak punya skin. */
    list: listOf,
    owned,
    /** Id skin yang dipakai. Kembali ke yang gratis bila pilihannya tidak dimiliki lagi. */
    current(game) {
      const chosen = store.get(key(game), null);
      if (owned(game, chosen)) return chosen;
      const first = listOf(game).find(free);
      return first ? first.id : null;
    },
    /** Pakai skin yang sudah dimiliki. Mengirim supis:skin di document. */
    equip(game, id) {
      if (!owned(game, id)) return false;
      store.set(key(game), id);
      document.dispatchEvent(new CustomEvent('supis:skin', { detail: { game, id } }));
      return true;
    },
    /** Dipanggil js/skins/<game>.js: data = { [id]: object }, preview(ctx, w, h, id, time) menggambar satu contoh. */
    define(game, data, preview) {
      painters[game] = { data, preview };
    },
    /** Data gambar skin yang sedang dipakai, atau skin tertentu. */
    data(game, id) {
      return painters[game].data[id || Supis.skins.current(game)];
    },
    preview(game, ctx, w, h, id, time) {
      painters[game].preview(ctx, w, h, id, time);
    },
  };
})();
