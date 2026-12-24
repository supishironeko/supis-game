/* Garasi Mini Racing: data kendaraan, tabel upgrade, dan level upgrade per akun.
   Dimuat sebelum mini-racing.js. File ini tidak menyentuh layar. Skin kendaraan ada di js/skins/mini-racing.js.

   Gold dan kepemilikan bukan urusan file ini. Semuanya di Supis.wallet, supaya saldonya satu untuk seluruh situs.
   Bila nanti ada toko kendaraan:
   - Kendaraan baru: tambah satu entri di VEHICLES (stats + price), gambarnya di tiap skin pada js/skins/mini-racing.js,
     lalu namanya di `modes` pada config.js. Pilihan di layar Start disaring dengan
     `price === 0 || Supis.wallet.owns('mini-racing', id)`, dan tombol belinya memanggil `Supis.wallet.buy('mini-racing', id)`.
     Dompet hanya mengenal barang yang harganya terdaftar di config.js dan backend/Code.gs, jadi daftarkan dulu di sana.
   - Upgrade baru: tambah satu entri di UPGRADES. `effects` mengalikan stat per level, jadi statsFor tidak perlu diubah.
     Setelah pembayaran di dompet berhasil: `const p = garage.load()`, naikkan p.levels, lalu `garage.save(p)`.
     load() tidak pernah menulis, dan selama toko belum ada tidak ada yang memanggil save(). */
(function () {
  'use strict';

  const Supis = window.Supis;

  /* Satuan: topSpeed dan nitroSpeed km/jam, accel dan brake m/detik², handling jalur/detik,
     body jumlah benturan, nitroTank isi tangki, nitroAccel dorongan tambahan m/detik²,
     nearWindow detik terakhir yang dihitung "nyaris", length meter, reach setengah lebar dalam satuan jalur. */
  const VEHICLES = {
    car: {
      name: 'Mobil',
      price: 0,
      stats: { topSpeed: 190, accel: 13, brake: 34, handling: 3.9, body: 3, nitroTank: 100, nitroSpeed: 55, nitroAccel: 17, nearWindow: 0.7, length: 9.5, reach: 0.55 },
    },
    bike: {
      name: 'Motor',
      price: 0,
      stats: { topSpeed: 176, accel: 18, brake: 30, handling: 6.8, body: 2, nitroTank: 80, nitroSpeed: 58, nitroAccel: 20, nearWindow: 0.95, length: 6.5, reach: 0.38 },
    },
  };

  /* prices[i] adalah harga naik dari level i ke i + 1, jadi panjangnya sama dengan level tertinggi.
     effects: pengali yang ditambahkan ke stat untuk tiap level. */
  const UPGRADES = {
    engine: { name: 'Mesin', prices: [300, 700, 1500, 3000], effects: { topSpeed: 0.03, accel: 0.06 } },
    nitroPower: { name: 'Tenaga nitro', prices: [250, 600, 1300, 2600], effects: { nitroSpeed: 0.08, nitroAccel: 0.08 } },
    nitroTank: { name: 'Tangki NOS', prices: [200, 500, 1000, 2000], effects: { nitroTank: 0.15 } },
  };

  const VERSION = 1;

  const has = (table, id) => Object.prototype.hasOwnProperty.call(table, id);
  const whole = (value, max) => (Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0);

  function cleanLevels(raw) {
    const levels = {};
    for (const id in UPGRADES) levels[id] = whole(raw && raw[id], UPGRADES[id].prices.length);
    return levels;
  }

  /** Stat akhir sebuah kendaraan. Fungsi murni: levels = { engine: 0, nitroPower: 0, nitroTank: 0 }, boleh kosong. */
  function statsFor(vehicleId, levels) {
    const stats = Object.assign({}, VEHICLES[has(VEHICLES, vehicleId) ? vehicleId : 'car'].stats);
    const clean = cleanLevels(levels);
    for (const id in UPGRADES) {
      const { effects } = UPGRADES[id];
      for (const stat in effects) stats[stat] *= 1 + effects[stat] * clean[id];
    }
    return stats;
  }

  // Dipisah per akun, dengan pola yang sama seperti rekor di core.js.
  function profileKey() {
    const session = Supis.store.get('session', null);
    return session && session.user && session.user.id ? 'garage@' + session.user.id : 'garage';
  }

  /** Bentuk profil selalu lengkap dan masuk akal, apa pun isi simpanannya. */
  function cleanProfile(raw) {
    const data = raw && typeof raw === 'object' && raw.version === VERSION ? raw : {};
    const profile = { version: VERSION, levels: {} };
    for (const id in VEHICLES) profile.levels[id] = cleanLevels(data.levels && data.levels[id]);
    return profile;
  }

  Supis.garage = {
    VEHICLES,
    UPGRADES,
    statsFor,
    /** { version, levels: { [idKendaraan]: { [idUpgrade]: level } } } milik akun aktif. */
    load: () => cleanProfile(Supis.store.get(profileKey(), null)),
    save: (profile) => Supis.store.set(profileKey(), cleanProfile(profile)),
  };
})();
