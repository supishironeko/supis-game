/* Gerbang login: dimuat di <head> setelah config.js, sebelum halaman digambar.
   Tanpa sesi, semua halaman dialihkan ke masuk.html?next=<halaman tujuan>. Bila API_URL kosong, gerbangnya terbuka.
   Ini pengatur alur, bukan pengaman: situsnya statis, jadi isi file tetap bisa dibaca siapa saja. */
(function () {
  'use strict';

  const Supis = (window.Supis = window.Supis || {});

  /* Lawan AI: halaman game yang sama dibuka di dalam arena (js/battle.js) sebagai games/<id>.html?bot=<tingkat>.
     Di mode ini tidak ada login, jaringan, suara, atau tulisan ke LocalStorage. */
  const SKILL = { easy: 0.35, medium: 0.65, hard: 0.92 };
  const botLevel = new URLSearchParams(location.search).get('bot');
  if (window.parent !== window && Object.prototype.hasOwnProperty.call(SKILL, botLevel)) {
    Supis.bot = { level: botLevel, skill: SKILL[botLevel] };
    Supis.config.API_URL = '';
    HTMLElement.prototype.focus = function () {}; // fokus di iframe akan menjeda permainan pemainnya
  }

  const root = new URL('../', document.currentScript.src).href;
  const LOGIN = 'masuk.html';
  // Hanya halaman situs ini yang boleh jadi tujuan, supaya ?next= tidak bisa dipakai mengarahkan ke situs lain.
  const SAFE = /^(index\.html|akun\.html|toko\.html|teman\.html|games\/[a-z-]+\.html)(\?(battle|lawan|id)=[A-Za-z0-9-]{6,40})?(#[a-z-]*)?$/;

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
    // Undangan battle dan tautan teman tetap terbawa walau pemain harus masuk dulu.
    const keep = /^\?(battle|lawan|id)=[A-Za-z0-9-]{6,40}$/.test(location.search) && page !== LOGIN ? location.search : '';
    return page + keep + location.hash;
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
