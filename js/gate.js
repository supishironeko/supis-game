/* Gerbang login: dimuat di <head> setelah config.js, sebelum halaman digambar.
   Tanpa sesi, semua halaman dialihkan ke masuk.html?next=<halaman tujuan>. Bila API_URL kosong, gerbangnya terbuka.
   Ini pengatur alur, bukan pengaman: situsnya statis, jadi isi file tetap bisa dibaca siapa saja. */
(function () {
  'use strict';

  const Supis = (window.Supis = window.Supis || {});
  const root = new URL('../', document.currentScript.src).href;
  const LOGIN = 'masuk.html';
  // Hanya halaman situs ini yang boleh jadi tujuan, supaya ?next= tidak bisa dipakai mengarahkan ke situs lain.
  const SAFE = /^(index\.html|akun\.html|toko\.html|games\/[a-z-]+\.html)(#[a-z-]*)?$/;

  function signedIn() {
    if (!Supis.config.API_URL) return true;
    try {
      const session = JSON.parse(localStorage.getItem('supis:session'));
      return Boolean(session && session.token && session.user && session.user.id && Date.parse(session.expiresAt) > Date.now());
    } catch (err) {
      return false;
    }
  }

  function here() {
    const page = location.href.split(/[?#]/)[0].slice(root.length) || 'index.html';
    return page + location.hash;
  }

  const onLogin = () => here().startsWith(LOGIN);

  function target() {
    const next = new URLSearchParams(location.search).get('next') || '';
    return SAFE.test(next) ? next : 'index.html';
  }

  Supis.gate = {
    signedIn,
    /** Halaman tujuan setelah masuk, relatif dari akar situs. */
    target,
    /** Pindah halaman bila perlu. Mengembalikan true bila halaman ini akan ditinggalkan. */
    check() {
      if (signedIn() !== onLogin()) return false;
      const page = here();
      const next = page === 'index.html' || page === 'akun.html' || !SAFE.test(page) ? '' : '?next=' + encodeURIComponent(page);
      location.replace(root + (onLogin() ? target() : LOGIN + next));
      return true;
    },
  };

  if (Supis.gate.check()) document.documentElement.hidden = true;
  // Halaman yang dibuka lagi lewat tombol Kembali tidak menjalankan skrip dari awal.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) Supis.gate.check();
  });
})();
