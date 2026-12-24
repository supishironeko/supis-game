/* PWA: mendaftarkan service worker dan menyediakan pemasangan aplikasi lewat Supis.pwa.
   Semua kegagalan dibiarkan diam, situs tetap jalan seperti biasa tanpa PWA. */
(function () {
  'use strict';

  const Supis = (window.Supis = window.Supis || {});

  /* Halaman versi lama yang tersimpan di perangkat tidak memuat gate.js. Bila ia terlanjur mendapat skrip baru,
     muat ulang supaya HTML dan skripnya sama-sama baru. Paling banyak sekali tiap setengah menit. */
  const RELOAD_KEY = 'supis:reloaded';
  function reloadOldPage() {
    try {
      if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY)) < 30000) return;
      sessionStorage.setItem(RELOAD_KEY, Date.now());
      location.reload();
    } catch (err) {
      /* sessionStorage diblokir: biarkan, pemain masih bisa memuat ulang sendiri */
    }
  }
  if (!Supis.gate) reloadOldPage();

  const standalone = window.matchMedia('(display-mode: standalone)');

  let prompt = null; // event beforeinstallprompt yang ditahan sampai pemain menekan tombol pasang
  let justInstalled = false;

  function changed() {
    document.dispatchEvent(new CustomEvent('supis:pwa'));
  }

  Supis.pwa = {
    /** true bila browser siap menampilkan dialog pasang. Di iPhone selalu false, pasangnya lewat menu Bagikan. */
    get canInstall() {
      return prompt !== null;
    },
    /** true bila sedang dibuka sebagai aplikasi, atau baru saja dipasang. */
    get installed() {
      return justInstalled || standalone.matches || navigator.standalone === true;
    },
    /** Tampilkan dialog pasang. Promise berisi true bila pemain setuju. Panggil dari klik. */
    async install() {
      if (!prompt) return false;
      const event = prompt;
      prompt = null; // satu event hanya bisa dipakai sekali
      let accepted = false;
      try {
        await event.prompt();
        accepted = (await event.userChoice).outcome === 'accepted';
      } catch (err) {
        /* dialog batal muncul */
      }
      changed();
      return accepted;
    },
  };

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    prompt = event;
    changed();
  });

  window.addEventListener('appinstalled', () => {
    prompt = null;
    justInstalled = true;
    changed();
  });

  if (standalone.addEventListener) standalone.addEventListener('change', changed);

  function register() {
    // Halaman game ada satu tingkat di bawah akar situs, tempat sw.js berada.
    const base = document.body.dataset.game ? '../' : '';
    try {
      navigator.serviceWorker.register(base + 'sw.js', { updateViaCache: 'none' }).catch(() => {});
    } catch (err) {
      /* service worker diblokir */
    }
  }

  // Tidak ada di file:// maupun http biasa. Didaftarkan setelah halaman selesai dimuat supaya tidak memperlambatnya.
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register);
  }
})();
