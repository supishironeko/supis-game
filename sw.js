/* Service worker SUPIS GAME: utamakan jaringan supaya pemain selalu dapat versi terbaru,
   dan pakai cache saat offline atau koneksinya macet.
   Naikkan VERSION bila daftar SHELL berubah. Isi file lain diperbarui sendiri. */
'use strict';

const VERSION = 'v15';
// Domain github.io dipakai bersama proyek lain, jadi hanya cache berawalan ini yang boleh disentuh.
const PREFIX = 'supis-game-';
const CACHE = PREFIX + VERSION;
const TIMEOUT_MS = 3000;
const SLOW_MS = 20000; // setelah satu kali macet, langsung pakai cache selama ini
const PATIENT_MS = 12000; // selama versi baru sedang diambil, isi cache bisa usang, jadi jaringan ditunggu lebih lama
const SETTLE_MS = 5000; // halaman yang sedang dibuka diberi waktu selesai dimuat sebelum semua file diperbarui

const SHELL = [
  'index.html',
  'masuk.html',
  'akun.html',
  'toko.html',
  'teman.html',
  'games/hoki-neon.html',
  'games/solitaire-istana.html',
  'games/parkir-kilat.html',
  'games/cermin-laser.html',
  'games/heli-penolong.html',
  'games/basket-bintang.html',
  'games/tenis-meja.html',
  'games/rally-bukit.html',
  'games/domino-raja.html',
  'games/pancing-juara.html',
  'games/irama-kilat.html',
  'games/mahjong-naga.html',
  'games/perang-laut.html',
  'games/katapel-raja.html',
  'games/kereta-kota.html',
  'games/dek-naga.html',
  'games/lereng-neon.html',
  'games/boling-kilau.html',
  'games/tebas-buah.html',
  'games/juragan-warung.html',
  'games/ludo-raja.html',
  'games/catur-raja.html',
  'games/biliar-malam.html',
  'games/pinball-galaksi.html',
  'games/adu-penalti.html',
  'games/tebak-kata.html',
  'games/congklak-emas.html',
  'games/layang-raja.html',
  'games/balap-langit.html',
  'games/petualang-gua.html',
  'games/gabung-mahkota.html',
  'games/tambang-kilau.html',
  'games/pusaran-permata.html',
  'games/gelembung-sihir.html',
  'games/panah-angin.html',
  'games/koki-kilat.html',
  'games/taktik-ranjau.html',
  'games/labirin-cahaya.html',
  'games/golf-mini.html',
  'games/jatuh-warna.html',
  'games/serbu-bintang.html',
  'games/benteng-prisma.html',
  'games/menara-gema.html',
  'games/laga-pantul.html',
  'games/kilat-kartu.html',
  'games/lompat-awan.html',
  'games/orbit-rona.html',
  'games/raja-palung.html',
  'games/embun-langit.html',
  'games/snake.html',
  'games/tictactoe.html',
  'games/space-shooter.html',
  'games/flappy-bird.html',
  'games/sudoku.html',
  'games/block-puzzle.html',
  'games/mini-racing.html',
  'games/endless-runner.html',
  'games/fruit-merge.html',
  'games/tower-stack.html',
  'css/account.css',
  'css/battle.css',
  'css/forms.css',
  'css/games.css',
  'css/homepage.css',
  'css/login.css',
  'css/rewards.css',
  'css/shop.css',
  'css/social.css',
  'css/style.css',
  'css/tokens.css',
  'css/games/adu-penalti.css',
  'css/games/balap-langit.css',
  'css/games/basket-bintang.css',
  'css/games/benteng-prisma.css',
  'css/games/biliar-malam.css',
  'css/games/boling-kilau.css',
  'css/games/catur-raja.css',
  'css/games/cermin-laser.css',
  'css/games/congklak-emas.css',
  'css/games/dek-naga.css',
  'css/games/domino-raja.css',
  'css/games/gabung-mahkota.css',
  'css/games/gelembung-sihir.css',
  'css/games/golf-mini.css',
  'css/games/heli-penolong.css',
  'css/games/hoki-neon.css',
  'css/games/irama-kilat.css',
  'css/games/jatuh-warna.css',
  'css/games/juragan-warung.css',
  'css/games/katapel-raja.css',
  'css/games/kereta-kota.css',
  'css/games/kilat-kartu.css',
  'css/games/koki-kilat.css',
  'css/games/labirin-cahaya.css',
  'css/games/laga-pantul.css',
  'css/games/layang-raja.css',
  'css/games/lereng-neon.css',
  'css/games/lompat-awan.css',
  'css/games/ludo-raja.css',
  'css/games/mahjong-naga.css',
  'css/games/menara-gema.css',
  'css/games/panah-angin.css',
  'css/games/pancing-juara.css',
  'css/games/parkir-kilat.css',
  'css/games/perang-laut.css',
  'css/games/petualang-gua.css',
  'css/games/pinball-galaksi.css',
  'css/games/pusaran-permata.css',
  'css/games/rally-bukit.css',
  'css/games/serbu-bintang.css',
  'css/games/solitaire-istana.css',
  'css/games/sudoku.css',
  'css/games/taktik-ranjau.css',
  'css/games/tambang-kilau.css',
  'css/games/tebak-kata.css',
  'css/games/tebas-buah.css',
  'css/games/tenis-meja.css',
  'css/games/tictactoe.css',
  'js/account-page.js',
  'js/account.js',
  'js/battle.js',
  'js/campaign.js',
  'js/config.js',
  'js/core.js',
  'js/forms.js',
  'js/friends-page.js',
  'js/gate.js',
  'js/hero.js',
  'js/login-page.js',
  'js/main.js',
  'js/music.js',
  'js/navigation.js',
  'js/pwa.js',
  'js/rewards.js',
  'js/rtc.js',
  'js/scenes.js',
  'js/shop-page.js',
  'js/skins.js',
  'js/social-ui.js',
  'js/social.js',
  'js/sound.js',
  'js/wallet.js',
  'js/vendor/three.min.js',
  'js/scenes/adu-penalti.js',
  'js/scenes/balap-langit.js',
  'js/scenes/basket-bintang.js',
  'js/scenes/biliar-malam.js',
  'js/scenes/boling-kilau.js',
  'js/scenes/catur-raja.js',
  'js/scenes/cermin-laser.js',
  'js/scenes/congklak-emas.js',
  'js/scenes/dek-naga.js',
  'js/scenes/domino-raja.js',
  'js/scenes/gabung-mahkota.js',
  'js/scenes/heli-penolong.js',
  'js/scenes/hoki-neon.js',
  'js/scenes/irama-kilat.js',
  'js/scenes/juragan-warung.js',
  'js/scenes/katapel-raja.js',
  'js/scenes/kereta-kota.js',
  'js/scenes/layang-raja.js',
  'js/scenes/lereng-neon.js',
  'js/scenes/ludo-raja.js',
  'js/scenes/mahjong-naga.js',
  'js/scenes/pancing-juara.js',
  'js/scenes/parkir-kilat.js',
  'js/scenes/perang-laut.js',
  'js/scenes/petualang-gua.js',
  'js/scenes/pinball-galaksi.js',
  'js/scenes/rally-bukit.js',
  'js/scenes/solitaire-istana.js',
  'js/scenes/tebak-kata.js',
  'js/scenes/tebas-buah.js',
  'js/scenes/tenis-meja.js',
  'js/skins/adu-penalti.js',
  'js/skins/balap-langit.js',
  'js/skins/basket-bintang.js',
  'js/skins/benteng-prisma.js',
  'js/skins/biliar-malam.js',
  'js/skins/block-puzzle.js',
  'js/skins/boling-kilau.js',
  'js/skins/catur-raja.js',
  'js/skins/cermin-laser.js',
  'js/skins/congklak-emas.js',
  'js/skins/dek-naga.js',
  'js/skins/domino-raja.js',
  'js/skins/embun-langit.js',
  'js/skins/endless-runner.js',
  'js/skins/flappy-bird.js',
  'js/skins/fruit-merge.js',
  'js/skins/gabung-mahkota.js',
  'js/skins/gelembung-sihir.js',
  'js/skins/golf-mini.js',
  'js/skins/heli-penolong.js',
  'js/skins/hoki-neon.js',
  'js/skins/irama-kilat.js',
  'js/skins/jatuh-warna.js',
  'js/skins/juragan-warung.js',
  'js/skins/katapel-raja.js',
  'js/skins/kereta-kota.js',
  'js/skins/kilat-kartu.js',
  'js/skins/koki-kilat.js',
  'js/skins/labirin-cahaya.js',
  'js/skins/laga-pantul.js',
  'js/skins/layang-raja.js',
  'js/skins/lereng-neon.js',
  'js/skins/lompat-awan.js',
  'js/skins/ludo-raja.js',
  'js/skins/mahjong-naga.js',
  'js/skins/menara-gema.js',
  'js/skins/mini-racing.js',
  'js/skins/orbit-rona.js',
  'js/skins/panah-angin.js',
  'js/skins/pancing-juara.js',
  'js/skins/parkir-kilat.js',
  'js/skins/perang-laut.js',
  'js/skins/petualang-gua.js',
  'js/skins/pinball-galaksi.js',
  'js/skins/pusaran-permata.js',
  'js/skins/raja-palung.js',
  'js/skins/rally-bukit.js',
  'js/skins/serbu-bintang.js',
  'js/skins/snake.js',
  'js/skins/solitaire-istana.js',
  'js/skins/space-shooter.js',
  'js/skins/taktik-ranjau.js',
  'js/skins/tambang-kilau.js',
  'js/skins/tebak-kata.js',
  'js/skins/tebas-buah.js',
  'js/skins/tenis-meja.js',
  'js/skins/tower-stack.js',
  'js/games/adu-penalti.js',
  'js/games/balap-langit.js',
  'js/games/basket-bintang.js',
  'js/games/benteng-prisma.js',
  'js/games/biliar-malam.js',
  'js/games/block-puzzle.js',
  'js/games/boling-kilau.js',
  'js/games/catur-raja.js',
  'js/games/cermin-laser.js',
  'js/games/congklak-emas.js',
  'js/games/dek-naga.js',
  'js/games/domino-raja.js',
  'js/games/embun-langit.js',
  'js/games/endless-runner.js',
  'js/games/flappy-bird.js',
  'js/games/fruit-merge.js',
  'js/games/gabung-mahkota.js',
  'js/games/gelembung-sihir.js',
  'js/games/golf-mini.js',
  'js/games/heli-penolong.js',
  'js/games/hoki-neon.js',
  'js/games/irama-kilat.js',
  'js/games/jatuh-warna.js',
  'js/games/juragan-warung.js',
  'js/games/katapel-raja.js',
  'js/games/kereta-kota.js',
  'js/games/kilat-kartu.js',
  'js/games/koki-kilat.js',
  'js/games/labirin-cahaya.js',
  'js/games/laga-pantul.js',
  'js/games/layang-raja.js',
  'js/games/lereng-neon.js',
  'js/games/lompat-awan.js',
  'js/games/ludo-raja.js',
  'js/games/mahjong-naga.js',
  'js/games/menara-gema.js',
  'js/games/mini-racing-garage.js',
  'js/games/mini-racing.js',
  'js/games/orbit-rona.js',
  'js/games/panah-angin.js',
  'js/games/pancing-juara.js',
  'js/games/parkir-kilat.js',
  'js/games/perang-laut.js',
  'js/games/petualang-gua.js',
  'js/games/pinball-galaksi.js',
  'js/games/pusaran-permata.js',
  'js/games/raja-palung.js',
  'js/games/rally-bukit.js',
  'js/games/serbu-bintang.js',
  'js/games/snake.js',
  'js/games/solitaire-istana.js',
  'js/games/space-shooter.js',
  'js/games/sudoku.js',
  'js/games/taktik-ranjau.js',
  'js/games/tambang-kilau.js',
  'js/games/tebak-kata.js',
  'js/games/tebas-buah.js',
  'js/games/tenis-meja.js',
  'js/games/tictactoe.js',
  'js/games/tower-stack.js',
  'assets/fonts/bungee.woff2',
  'assets/fonts/lexend.woff2',
  'assets/images/carpet.svg',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/favicon.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/maskable-512.png',
  'manifest.webmanifest',
];

const SCOPE = self.registration.scope;
let slowUntil = 0;
let refreshing = null;
let isRenewing = false; // ada versi baru, dan isi cache belum selesai diperbarui
// Halaman yang isinya diambil dari cache. Skripnya juga dari cache, supaya HTML lama tidak bertemu skrip baru.
const cachedPages = new Set();

/* ---------- Cache ---------- */

/** Kunci cache tanpa query dan hash. Alamat folder disamakan dengan index.html di dalamnya. */
function keyOf(url) {
  const { origin, pathname } = new URL(url);
  return origin + pathname + (pathname.endsWith('/') ? 'index.html' : '');
}

/** Header yang sama, tapi browser harus selalu bertanya ke service worker. Tanpa ini Chrome memakai lagi skrip lama
    dari memorinya selama 10 menit (max-age GitHub Pages), walau halamannya sudah versi baru. */
function freshHeaders(response) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-cache');
  return headers;
}

/** Baca isi respons sampai habis lalu simpan salinannya. Gagal bila koneksi putus di tengah jalan.
    Salinan dibuat dari nol supaya respons hasil redirect tetap boleh dipakai untuk membuka halaman. */
async function store(url, response) {
  const body = await response.clone().arrayBuffer();
  try {
    const cache = await caches.open(CACHE);
    await cache.put(keyOf(url), new Response(body, { status: 200, headers: freshHeaders(response) }));
  } catch (err) {
    /* penyimpanan penuh atau diblokir, respons aslinya tetap dipakai */
  }
}

async function fromCache(url) {
  try {
    const cache = await caches.open(CACHE);
    const key = keyOf(url);
    // GitHub Pages juga melayani alamat tanpa .html
    return (await cache.match(key)) || (await cache.match(key + '.html'));
  } catch (err) {
    return undefined;
  }
}

// Hanya respons utuh dari situs sendiri: bukan 404, bukan potongan (206), bukan opaque.
function isStorable(response) {
  return response.status === 200 && response.type === 'basic';
}

/** Ambil seluruh SHELL. File yang gagal dilewati, jadi satu file hilang tidak menggagalkan pemasangan. */
function refreshShell() {
  refreshing =
    refreshing ||
    Promise.allSettled(
      SHELL.map(async (path) => {
        const url = new URL(path, SCOPE).href;
        const response = await fetch(url, { cache: 'no-cache' });
        if (isStorable(response)) await store(url, response);
      })
    ).then(() => {
      refreshing = null;
    });
  return refreshing;
}

/* ---------- Siklus hidup ---------- */

self.addEventListener('install', (event) => {
  self.skipWaiting(); // aktif tanpa memuat ulang halaman yang sedang dimainkan
  event.waitUntil(refreshShell());
});

async function removeOldCaches() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
}

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOldCaches().then(() => self.clients.claim()));
});

/* ---------- Permintaan ---------- */

function isNewer(response, cached) {
  return ['etag', 'last-modified'].some((name) => response.headers.get(name) !== cached.headers.get(name));
}

/** Perbarui semua file, setelah halaman yang sedang dibuka selesai dimuat supaya tidak berebut koneksi. */
async function renew() {
  if (isRenewing) return;
  isRenewing = true;
  await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
  await refreshShell();
  isRenewing = false;
}

async function fromNetwork(event, cachedPromise) {
  const { request } = event;
  // no-cache: tanya server dulu, karena GitHub Pages menyuruh browser menyimpan file selama 10 menit.
  const response = await fetch(request, { cache: 'no-cache' });
  if (response.status >= 500 && (await cachedPromise)) throw new Error('Server bermasalah');
  const isWhole = isStorable(response) && !response.redirected;
  if (isWhole) {
    const cached = await cachedPromise;
    await store(request.url, response);
    // Halamannya berubah berarti ada versi baru: perbarui semua file supaya versi offline tidak campur aduk.
    if (request.mode === 'navigate' && cached && isNewer(response, cached)) event.waitUntil(renew());
  }
  slowUntil = 0;
  return isWhole ? new Response(response.body, { status: 200, headers: freshHeaders(response) }) : response;
}

function timeoutFor(request) {
  if (isRenewing && request.mode !== 'navigate') return PATIENT_MS;
  return Date.now() < slowUntil ? 0 : TIMEOUT_MS;
}

/** Isi cache setelah jaringan tidak menjawab selama batas waktunya. */
async function afterTimeout(request, network, cachedPromise) {
  let answered = false;
  const done = () => {
    answered = true;
  };
  network.then(done, done);
  const timeout = timeoutFor(request);
  await new Promise((resolve) => setTimeout(resolve, timeout));
  const cached = await cachedPromise;
  if (answered || !cached) return network; // tidak ada cadangan: tunggu saja jaringannya
  if (timeout) slowUntil = Date.now() + SLOW_MS;
  return cached;
}

async function answer(event, network, cachedPromise) {
  const { request } = event;
  const isPage = request.mode === 'navigate';
  try {
    const response = await Promise.race([network, afterTimeout(request, network, cachedPromise)]);
    if (isPage && response === (await cachedPromise)) cachedPages.add(event.resultingClientId);
    return response;
  } catch (err) {
    const cached = await cachedPromise;
    if (isPage) cachedPages.add(event.resultingClientId);
    if (cached) return cached;
    // Halaman yang belum pernah tersimpan: antar pemain ke beranda.
    if (isPage && keyOf(request.url) !== keyOf(SCOPE)) return Response.redirect(SCOPE);
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Domain lain (termasuk backend), proyek lain di domain yang sama, selain GET, dan
  // permintaan sebagian (Range) dibiarkan langsung ke jaringan.
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE) || request.headers.has('range')) return;
  const cachedPromise = fromCache(request.url);
  if (request.mode !== 'navigate' && cachedPages.has(event.clientId)) {
    event.respondWith(cachedPromise.then((cached) => cached || fetch(request)));
    return;
  }
  const network = fromNetwork(event, cachedPromise);
  event.waitUntil(network.catch(() => {}));
  event.respondWith(answer(event, network, cachedPromise));
});
