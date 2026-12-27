/* Navigasi bersama: bilah atas dengan menu Game, Teman, dan saldo gold, menu bawah di HP, panel suara, dan tombol
   pasang aplikasi. Di halaman masuk isinya hanya logo dan suara.
   Di akhir berkas ada Supis.ui: format riwayat dan aturan gold yang dipakai skrip halaman lain. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, sound, games } = Supis;
  const current = document.body.dataset.game || '';
  const page = current ? 'game' : document.body.className.replace('page-', ''); // 'home', 'account', 'shop', 'friends', atau 'login'
  const isLogin = page === 'login';
  // Halaman game berada satu tingkat di bawah akar situs, halaman lain tepat di akarnya.
  const base = current ? '../' : '';

  const LOGO =
    '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="var(--coin)"/>' +
    '<path d="M21.500 10.500H13a2.750 2.750 0 0 0 0 5.500h6a2.750 2.750 0 0 1 0 5.500h-8.500" fill="none" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/></svg>';

  // Ikon yang hanya dipakai navigasi. Sisanya dari Supis.icon di core.js.
  const EXTRA_ICONS = {
    user: '<circle cx="12" cy="7.500" r="4.500"/><path d="M3 21c0-5 4-8 9-8s9 3 9 8z"/>',
    friends: '<circle cx="8.500" cy="8" r="4"/><path d="M1 20.500c0-4.500 3-7.500 7.500-7.500s7.500 3 7.500 7.500z"/><path d="M14.500 4.300a4 4 0 1 1 0 7.400 6 6 0 0 0 0-7.400zM16 13.200c4.300-.400 7 2.700 7 7.300h-4.700c0-3-.700-5.300-2.300-7.300z"/>',
    history: '<path d="M5 3h14v18l-3.500-2-3.500 2-3.500-2L5 21zM8 7v2h8V7zm0 4.500v2h8v-2z" fill-rule="evenodd"/>',
    caret: '<path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    back: '<path d="M15 4.500 7.500 12l7.500 7.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  };

  function icon(name) {
    if (!EXTRA_ICONS[name]) return Supis.icon(name);
    return '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + EXTRA_ICONS[name] + '</svg>';
  }

  /* Ikon kecil tiap game, di atas ubin warna gamenya. Game tanpa ikon tetap tampil sebagai ubin polos. */
  const GAME_ICONS = {
    'hoki-neon': '<path d="M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 2v7h3.100a5 5 0 0 1 9.800 0H20V4zm0 9v7h16v-7h-3.100a5 5 0 0 1-9.800 0zm8-4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" fill-rule="evenodd"/>',
    'solitaire-istana': '<path d="M4 3h9a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm4.500 5C6.500 10 5 11.300 5 13a2 2 0 0 0 3 1.700L7.500 17h2L9 14.700A2 2 0 0 0 12 13c0-1.700-1.500-3-3.500-5z" fill-rule="evenodd"/><path d="M17 5l3.500 1a2 2 0 0 1 1.400 2.400l-3 11A2 2 0 0 1 17 20.800z"/>',
    'parkir-kilat': '<path d="M5 2h14a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zm3 4v12h3v-4h2a4 4 0 0 0 0-8zm3 2.500h2a1.500 1.500 0 0 1 0 3h-2z" fill-rule="evenodd"/>',
    'cermin-laser': '<path d="M2 4l8.500 8L2 20v-3l5.500-5L2 7z"/><path d="M12 2h3v20h-3z"/><path d="M17 11h5v2h-5zM16.500 8l4-4 1.500 1.500-4 4zM16.500 16l1.500-1.500 4 4-1.500 1.500z"/>',
    'heli-penolong': '<path d="M4 2h15v2h-6.500v2H15a6 6 0 0 1 6 6v3H12a5 5 0 0 1-4.600-3L2 11V7h2l1.500 2H9V6h1.500V4H4zm11 6v4h4a4 4 0 0 0-4-4z" fill-rule="evenodd"/><path d="M9 18h13v2H9zM12 15h2v4h-2zM17 15h2v4h-2z"/>',
    'basket-bintang': '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 2.100V11H4.100A8 8 0 0 1 11 4.100zm2 0A8 8 0 0 1 19.900 11H13zM4.100 13H11v6.900A8 8 0 0 1 4.100 13zM13 13h6.900A8 8 0 0 1 13 19.900z" fill-rule="evenodd"/>',
    'tenis-meja': '<path d="M10 2a8 8 0 0 1 7 11.800l5 5-3 3-5-5A8 8 0 1 1 10 2z"/><circle cx="20" cy="5" r="2.500"/>',
    'rally-bukit': '<path d="M3 8h4l2-4h7l3 5h3v6h-2a3.500 3.500 0 0 0-7 0h-2a3.500 3.500 0 0 0-7 0H2z"/><circle cx="7.500" cy="16" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/><path d="M1 22l7-2 7 1.500 8-2V23H1z"/>',
    'domino-raja': '<path d="M7 1h10a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2zm-.500 10.250v1.500h11v-1.500zM12 4.500a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM9 14.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm6 3a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z" fill-rule="evenodd"/>',
    'pancing-juara': '<path d="M13 2h2v11a5.500 5.500 0 0 1-11 0v-3l3.500 3.500H6A3.500 3.500 0 0 0 13 13zM16 12c2-3 5-3 7-1-2 2-5 2-7-1z"/><path d="M14 0a2 2 0 1 0 .010 0z"/>',
    'irama-kilat': '<path d="M9 3l11-2v14.500a3.500 3 0 1 1-2.500-2.800V6L11.500 7.200v11.300a3.500 3 0 1 1-2.500-2.800z"/>',
    'mahjong-naga': '<path d="M6 2h13v17H6zM3 5h2v15h11v2H3zM12.500 5l-4 5.500 4 5.500 4-5.500z" fill-rule="evenodd"/>',
    'perang-laut': '<path d="M2 14h20l-3 6H5zM11 2h2v3h5v3h-5v2h6v3H5v-3h6V8H6V5h5z"/>',
    'katapel-raja': '<path d="M4 2h3v5a5 5 0 0 0 10 0V2h3v5a8 8 0 0 1-6.500 7.850V22h-3v-7.150A8 8 0 0 1 4 7z"/><circle cx="12" cy="5" r="2.500"/>',
    'kereta-kota': '<path d="M7 2h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3l3 4h-3l-2-3H9l-2 3H4l3-4a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zm0 3v5h10V5zm1.500 7.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm7 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z" fill-rule="evenodd"/>',
    'dek-naga': '<path d="M3 6.500 10 4l4.500 13-7 2.500zM12 4h9v14h-5L12.500 7.500z"/>',
    'lereng-neon': '<path d="M2 21 14 9l8 12z"/><circle cx="15" cy="5" r="3.500"/>',
    'boling-kilau': '<path d="M8 2a2.500 2.500 0 0 1 2.500 2.500c0 2-1 2.500-.5 4.500s2 3 2 6.500S10.500 22 8 22s-4-3-4-6.500S5.500 11 6 9 5.500 6.500 5.500 4.500A2.500 2.500 0 0 1 8 2z"/><circle cx="17.500" cy="17" r="5"/>',
    'tebas-buah': '<path d="M21 2 9 13l2 2zM8 14l-5 5 2 2 5-5z"/><path d="M4 10a6 6 0 0 1 8-6zM20 12a6 6 0 0 1-8 7z"/>',
    'juragan-warung': '<path d="M3 4h18l1 6H2zM4 11h2v5h12v-5h2v10H4z"/>',
    'ludo-raja': '<path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm4 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" fill-rule="evenodd"/>',
    'catur-raja': '<path d="M11 1h2v2h2v2h-2v2c4-1 7 0 7 4 0 3-2 4-3 7H7c-1-3-3-4-3-7 0-4 3-5 7-4V5H9V3h2zM6 19h12v3H6z"/>',
    'biliar-malam': '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4.500a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.500a1.600 1.600 0 0 0-1.200 2.700 1.900 1.900 0 1 0 2.400 0A1.600 1.600 0 0 0 12 8z" fill-rule="evenodd"/>',
    'pinball-galaksi': '<circle cx="12" cy="7" r="4.500"/><path d="M2 14l8 5-1.500 2.500L2 18zM22 14l-8 5 1.500 2.500L22 18z"/>',
    'adu-penalti': '<path d="M2 4h20v14h-2V6H4v12H2z"/><circle cx="12" cy="17" r="4.500"/>',
    'tebak-kata': '<path d="M2 3h9v9H2zM13 3h9v9h-9zM2 14h9v7H2zM13 14h9v7h-9z"/>',
    'congklak-emas': '<path d="M6 7h12a5 5 0 0 1 0 10H6A5 5 0 0 1 6 7zm.5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm5.500 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm5.500 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" fill-rule="evenodd"/>',
    'layang-raja': '<path d="M14 2 22 9 12 17 6 8z"/><path d="M12 17q-1 5-5 3t-5 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    'balap-langit': '<path d="M9 5h6l2 6 4 1v5h-3v2h-4v-2h-4v2H6v-2H3v-5l4-1z"/>',
    'petualang-gua': '<path d="M2 22V11C2 5 6 2 12 2s10 3 10 9v11h-5l-2-8-3-2-3 2-2 8z"/>',
    'gabung-mahkota': '<path d="m2 7 5 4 5-8 5 8 5-4-2 11H4zM4 19.500h16V22H4z"/>',
    'tambang-kilau': '<path d="M12 2v7m0 0-5 5 2.5 5M12 9l5 5-2.5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="18" r="3"/>',
    'pusaran-permata': '<polygon points="12,2 21,10 12,22 3,10"/>',
    'gelembung-sihir': '<circle cx="8" cy="8" r="4"/><circle cx="16" cy="8" r="4"/><circle cx="12" cy="16" r="4.5"/>',
    'panah-angin': '<circle cx="13" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="13" cy="12" r="3"/><path d="M2 20 12 12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    'koki-kilat': '<path d="M5 13h14v4a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zm2-2a4 4 0 0 1 2-7.5 4.5 4.5 0 0 1 6 0A4 4 0 0 1 17 11z"/>',
    'taktik-ranjau': '<circle cx="12" cy="12" r="5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>',
    'labirin-cahaya': '<path d="M12 3a9 9 0 1 0 7.8 13.5L12 12l7.8-4.5A9 9 0 0 0 12 3z"/>',
    'golf-mini': '<path d="M9 3v15m0-15 9 4-9 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="12" cy="20" rx="7" ry="2"/>',
    'jatuh-warna': '<rect x="4" y="5" width="5" height="5" rx="1"/><rect x="10" y="5" width="5" height="5" rx="1"/><rect x="16" y="5" width="5" height="5" rx="1"/><rect x="10" y="11" width="5" height="5" rx="1"/><rect x="4" y="17" width="17" height="3" rx="1"/>',
    'serbu-bintang': '<polygon points="12,2 14.8,8.5 22,9.2 16.5,14 18.2,21 12,17.3 5.8,21 7.5,14 2,9.2 9.2,8.5"/>',
    'benteng-prisma': '<rect x="3" y="4" width="8" height="4" rx="1"/><rect x="13" y="4" width="8" height="4" rx="1"/><rect x="6" y="10" width="12" height="4" rx="1"/><circle cx="15" cy="16.5" r="2.2"/><rect x="5" y="19" width="14" height="3" rx="1.5"/>',
    'menara-gema': '<path d="M7 21h10l-1.5-10h-7zM6 9h12V5h-2.5v2h-2V5h-3v2h-2V5H6z"/><circle cx="12" cy="15" r="2"/>',
    'laga-pantul': '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><path d="M5 20 12 12l5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="18" cy="18" r="3"/>',
    'kilat-kartu': '<rect x="3" y="4" width="10" height="14" rx="2"/><rect x="11" y="6" width="10" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    'lompat-awan': '<path d="M6 19h12a4 4 0 0 0 .5-7.9A5.5 5.5 0 0 0 8 9.5 4 4 0 0 0 6 19z"/><path d="M12 2v5m0-5-2.5 2.5M12 2l2.5 2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    'orbit-rona': '<circle cx="5" cy="8" r="3.5"/><circle cx="13" cy="5" r="3.5"/><circle cx="20" cy="10" r="3.5"/><path d="m12 10 7 12-7-3-7 3z"/>',
    'raja-palung': '<path d="m1 5 6 4q8-9 16 3-8 12-16 3l-6 4 1-7zM16 9a1.6 1.6 0 1 0 .1 0" fill-rule="evenodd"/>',
    'embun-langit': '<path d="M11 1C9 6 3 11 3 15a8 8 0 1 0 16 0C19 11 13 6 11 1zM6 13h2q0 4 4 4v2q-6 0-6-6z" fill-rule="evenodd"/><path d="m20 1 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
    snake: '<path d="M5 19h8.500a3.500 3.500 0 0 0 0-7h-3a3.500 3.500 0 0 1 0-7H15" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="17" cy="5" r="3.500"/>',
    tictactoe: '<path d="m4 4 7 7m0-7-7 7" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round"/><circle cx="16.500" cy="16.500" r="4" fill="none" stroke="currentColor" stroke-width="3.200"/>',
    'space-shooter': '<path d="m12 2 3 8 6 5v3h-6v3H9v-3H3v-3l6-5z"/>',
    'flappy-bird': '<path d="M2 12c2-6 12-8 16-2l4 1.500-4 2C16 20 5 20 2 12zm3.500 0c1.500 4 6 4 8 0z" fill-rule="evenodd"/>',
    sudoku: '<path d="M3 3h18v18H3zm2 2v4h4V5zm5.500 0v4h4V5zM16 5v4h3V5zM5 10.500v4h4v-4zm11 0v4h3v-4zM5 16v3h4v-3zm5.500 0v3h4v-3zm5.500 0v3h3v-3z" fill-rule="evenodd"/>',
    'block-puzzle': '<path d="M3 4h5.500v5.500H3zM3 10.500h5.500V16H3zM9.500 10.500H15V16H9.500zM16 10.500h5.500V16H16z"/>',
    'mini-racing': '<path d="M2 11.500 6.500 11 9 7h7l3.500 4 2.500 1v4h-2a3 3 0 0 0-6 0h-4a3 3 0 0 0-6 0H2zM10 8.500 8.500 11H13V8.500z" fill-rule="evenodd"/><circle cx="7" cy="16.500" r="2"/><circle cx="17" cy="16.500" r="2"/>',
    'endless-runner': '<circle cx="14.500" cy="4" r="2.500"/><path d="M5.500 10 10 7.500l3.500 1.500 2 3h3.500M12 9.500 10 14l4 2.500V21M10 14l-1.500 4H4" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
    'fruit-merge': '<path d="M12.500 7.500c.500-3 2.500-5 6-5.500-.300 3.500-2.500 5.500-6 5.500z"/><circle cx="7.500" cy="15" r="5.500"/><path d="M14.200 9.600a5.500 5.500 0 1 1 .100 10.700 7.500 7.500 0 0 0-.100-10.700z"/>',
    'tower-stack': '<path d="M8 2h11v4.500H8zM5 8h12v4.500H5zM6 14h12v4.500H6zM3 20h18v2.500H3z"/>',
  };

  /** Ubin kecil berisi ikon satu game. */
  function gameIcon(id) {
    return el('span', { class: 'game-icon', html: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + (GAME_ICONS[id] || '') + '</svg>' });
  }

  function gameLink(game) {
    return el('a', { href: base + 'games/' + game.id + '.html', 'aria-current': game.id === current && 'page' }, [
      gameIcon(game.id),
      el('span', {}, game.title),
    ]);
  }

  function listOf(items) {
    return items.map((game) => el('li', { 'data-game': game.id }, gameLink(game)));
  }

  /* ---------- Kabar teman ----------
     Lencana berisi jumlah permintaan teman dan chat yang belum dibaca. Angkanya dari js/social.js, yang dimuat
     setelah berkas ini, jadi diisi lewat event supis:social. */

  const badges = [];
  function newsBadge() {
    const badge = el('span', { class: 'nav-news', hidden: true });
    badges.push(badge);
    return badge;
  }

  /* ---------- Bilah atas ---------- */

  const logo = el(isLogin ? 'span' : 'a', {
    class: 'logo',
    href: !isLogin && base + 'index.html',
    'aria-label': !isLogin && 'SUPIS GAME, ke beranda',
    'aria-current': page === 'home' && 'page',
    html: (current ? '<span class="logo-back">' + icon('back') + '</span>' : '') + LOGO + '<span class="logo-text"><b>SUPIS</b> GAME</span>',
  });
  const toggle = el('button', { class: 'nav-button nav-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'nav-games', html: icon('menu') + '<span>Game</span>' + icon('caret') });
  const list = el('ul', { class: 'nav-games', id: 'nav-games' }, [
    ...listOf(games),
    el('li', { class: 'nav-extra' }, el('a', { href: base + 'teman.html' }, ['Teman', newsBadge()])),
    el('li', { class: 'nav-extra' }, el('a', { href: base + 'toko.html' }, 'Toko skin')),
    el('li', { class: 'nav-extra' }, el('a', { href: base + 'akun.html#riwayat' }, 'Riwayat dan akun')),
  ]);

  const friendsLink = el('a', { class: 'nav-button nav-friends', href: base + 'teman.html', 'aria-current': page === 'friends' && 'page', html: icon('friends') + '<span class="nav-friends-label">Teman</span>' });
  friendsLink.append(newsBadge());

  const goldAmount = el('b', {});
  const goldLink = el('a', { class: 'nav-button nav-gold', href: base + 'toko.html', 'aria-current': page === 'shop' && 'page', html: icon('gold') });
  goldLink.append(goldAmount);

  const accountName = el('span', { class: 'nav-account-name' });
  const accountLink = el('a', { class: 'nav-button nav-account', 'aria-current': page === 'account' && 'page' });

  const soundButton = el('button', { class: 'nav-button nav-sound-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'sound-panel' });
  const soundPanel = el('div', { class: 'sound-panel', id: 'sound-panel', role: 'group', 'aria-label': 'Pengaturan suara', hidden: true });

  const nav = el('nav', { class: 'nav-bar wrap', 'aria-label': 'Navigasi utama' }, [logo]);
  // Di HP judul halaman game pindah ke bilah ini. h1 aslinya tetap ada untuk pembaca layar.
  if (current) nav.append(el('span', { class: 'nav-title', 'aria-hidden': 'true' }, games.find((game) => game.id === current).title));
  if (!isLogin) nav.append(el('div', { class: 'nav-menu' }, [toggle, list]), friendsLink, goldLink, accountLink);
  nav.append(el('div', { class: 'nav-sound' }, [soundButton, soundPanel]));
  document.getElementById('site-nav').replaceChildren(nav);

  /* ---------- Akun dan gold ---------- */

  function showAccount() {
    const account = Supis.account || {};
    const name = account.user ? account.user.name : 'Riwayat';
    accountName.textContent = name;
    accountLink.innerHTML = icon(account.user ? 'user' : 'history');
    accountLink.append(accountName);
    accountLink.title = account.user ? 'Akun ' + name : '';
    accountLink.setAttribute('href', base + 'akun.html' + (account.user ? '#akun' : '#riwayat'));
  }

  function showGold() {
    const { balance } = Supis.wallet;
    goldAmount.textContent = Supis.formatNumber(balance);
    goldLink.setAttribute('aria-label', Supis.formatNumber(balance) + ' gold, buka toko skin');
    goldLink.hidden = !Supis.gate.signedIn();
  }

  function showNews() {
    const { social } = Supis;
    const requests = social && social.incoming ? social.incoming.length : 0;
    const chats = (social && social.unreadCount) || 0;
    const count = requests + chats;
    const spoken = [requests && requests + ' permintaan teman', chats && chats + ' chat belum dibaca'].filter(Boolean).join(', ');
    for (const badge of badges) {
      badge.hidden = !count;
      badge.replaceChildren(el('span', { 'aria-hidden': 'true' }, count > 9 ? '9+' : String(count)), el('span', { class: 'visually-hidden' }, ' (' + spoken + ')'));
    }
    friendsLink.classList.toggle('has-news', count > 0);
    friendsLink.title = count ? 'Teman: ' + spoken : 'Teman';
  }

  document.addEventListener('supis:social', showNews);
  document.addEventListener('DOMContentLoaded', showNews); // social.js dimuat setelah berkas ini
  document.addEventListener('supis:wallet', showGold);
  document.addEventListener('supis:account', () => {
    showAccount();
    showGold();
  });
  showAccount();
  showGold();

  /* Halaman game mengecek pemilik ronde di core.js. Halaman lain langsung kembali ke gerbang. */
  if (page !== 'game' && !isLogin) {
    document.addEventListener('supis:account', () => Supis.gate.check());
    window.addEventListener('storage', () => Supis.gate.check());
  }

  /* ---------- Menu bawah (HP, di luar halaman game dan halaman masuk) ---------- */

  if (!current && !isLogin) {
    const tabs = [
      ['home', 'index.html', 'home', 'Beranda'],
      ['shop', 'toko.html', 'shop', 'Toko'],
      ['friends', 'teman.html', 'friends', 'Teman'],
      ['riwayat', 'akun.html#riwayat', 'history', 'Riwayat'],
      ['akun', 'akun.html#akun', 'user', 'Akun'],
    ].map(([id, href, iconName, label]) => {
      const link = el('a', { href, html: icon(iconName) + '<span>' + label + '</span>' });
      link.dataset.tab = id;
      if (id === 'friends') link.append(newsBadge());
      return link;
    });

    const showTab = () => {
      const active = page !== 'account' ? page : location.hash === '#riwayat' ? 'riwayat' : 'akun';
      for (const link of tabs) {
        if (link.dataset.tab === active) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
    };
    window.addEventListener('hashchange', showTab);
    showTab();
    document.body.append(el('nav', { class: 'tab-bar', 'aria-label': 'Menu bawah' }, tabs));
  }

  /* ---------- Buka dan tutup: menu game dan panel suara ---------- */

  const popovers = [
    { button: toggle, show: (open) => list.classList.toggle('is-open', open) },
    { button: soundButton, show: (open) => { soundPanel.hidden = !open; } },
  ];

  const isOpen = (item) => item.button.getAttribute('aria-expanded') === 'true';

  function setOpen(item, open) {
    item.button.setAttribute('aria-expanded', String(open));
    item.show(open);
  }

  function closeAll() {
    for (const item of popovers) if (isOpen(item)) setOpen(item, false);
  }

  for (const item of popovers) {
    item.button.addEventListener('click', () => {
      const open = !isOpen(item);
      closeAll();
      sound.play('click');
      if (open) {
        document.dispatchEvent(new CustomEvent('supis:pause'));
        item.button.focus(); // layar jeda mengambil fokus, kembalikan ke tombol ini
      }
      setOpen(item, open);
    });
  }

  nav.addEventListener('keydown', (event) => {
    const open = popovers.find(isOpen);
    if (!open) return;
    // Selama panel terbuka, tombol keyboard tidak boleh sampai ke game (Esc dan P melanjutkan permainan).
    event.stopPropagation();
    if (event.key !== 'Escape') return;
    closeAll();
    open.button.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!nav.contains(event.target)) closeAll();
  });
  nav.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) closeAll();
  });

  /* ---------- Panel suara ---------- */

  const allSwitch = el('input', { type: 'checkbox', role: 'switch', id: 'sound-all' });
  const musicButton = el('button', { class: 'btn', type: 'button' });
  const sliders = [];

  function slider(kind, label) {
    const id = 'sound-' + kind;
    const input = el('input', { type: 'range', id, min: 0, max: 100, step: 5 });
    const output = el('span', { class: 'sound-value', 'aria-hidden': 'true' });
    input.addEventListener('input', () => sound.setVolume(kind, input.value / 100));
    if (kind === 'sfx') input.addEventListener('change', () => sound.play('coin'));
    sliders.push({ kind, input, output });
    return el('div', { class: 'sound-row' }, [el('label', { for: id }, label), output, input]);
  }

  soundPanel.append(
    el('label', { class: 'sound-switch', for: 'sound-all' }, [el('span', {}, 'Suara'), allSwitch]),
    slider('music', 'Musik'),
    slider('sfx', 'Efek'),
    current ? el('p', { class: 'sound-note' }, 'Musik diputar di luar halaman game.') : musicButton
  );

  function showSound() {
    soundButton.innerHTML = icon(sound.muted ? 'sound-off' : 'sound-on');
    soundButton.setAttribute('aria-label', sound.muted ? 'Pengaturan suara, sekarang mati' : 'Pengaturan suara');
    soundButton.classList.toggle('is-muted', sound.muted);
    allSwitch.checked = !sound.muted;
    for (const { kind, input, output } of sliders) {
      const percent = Math.round(sound.volume(kind) * 100);
      if (Number(input.value) !== percent) input.value = percent;
      input.style.setProperty('--fill', percent + '%');
      input.setAttribute('aria-valuetext', percent + '%');
      input.disabled = sound.muted;
      output.textContent = percent + '%';
    }
  }

  allSwitch.addEventListener('change', () => {
    sound.setMuted(!allSwitch.checked);
    sound.play('click');
  });
  document.addEventListener('supis:audio', showSound);
  document.addEventListener('supis:mute', showSound);
  showSound();

  function showMusic() {
    const playing = Boolean(Supis.music && Supis.music.playing);
    musicButton.hidden = !Supis.music;
    musicButton.innerHTML = icon(playing ? 'pause' : 'play') + '<span>' + (playing ? 'Hentikan musik' : 'Putar musik') + '</span>';
  }

  musicButton.addEventListener('click', () => {
    if (Supis.music.playing) {
      Supis.music.stop();
      return;
    }
    if (sound.muted) sound.setMuted(false);
    Supis.music.start();
  });
  document.addEventListener('supis:music', showMusic);
  showMusic();

  /* ---------- Pasang aplikasi: semua tombol [data-install] ---------- */

  function showInstall() {
    const ready = Boolean(Supis.pwa && Supis.pwa.canInstall);
    for (const button of document.querySelectorAll('[data-install]')) button.hidden = !ready;
  }

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-install]') && Supis.pwa) Supis.pwa.install();
  });
  document.addEventListener('supis:pwa', showInstall);
  document.addEventListener('DOMContentLoaded', showInstall); // pwa.js dimuat setelah berkas ini

  /* ---------- Game lain, di bawah petunjuk halaman game ---------- */

  const more = document.getElementById('more-games');
  if (more) more.append(el('h2', {}, 'Game lain'), el('ul', {}, listOf(games.filter((game) => game.id !== current))));

  /* ---------- Supis.ui: format riwayat ---------- */

  const RESULTS = { win: 'Menang', lose: 'Kalah', draw: 'Seri', over: 'Game Over' };
  const LEVELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  const dayFormat = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const clockFormat = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });

  Supis.ui = {
    icon,
    gameIcon,

    /** Aturan gold satu game dalam satu kalimat, dihitung dari game.gold. */
    goldRule({ gold }) {
      if (gold.win) return 'Menang di ' + Object.entries(gold.win).map(([mode, amount]) => LEVELS[mode] + ' memberi ' + amount + ' gold').join(', ').replace(/, ([^,]*)$/, ', dan $1') + '.';
      const rate = gold.per >= 1 ? '1 gold tiap ' + this.number(gold.per) + ' poin' : this.number(1 / gold.per) + ' gold tiap poin';
      return rate + ', paling banyak ' + gold.max + ' gold per ronde.';
    },

    number: (value) => Number(value || 0).toLocaleString('id-ID'),
    title(id) {
      const game = games.find((item) => item.id === id);
      return game ? game.title : String(id);
    },
    result: (entry) => RESULTS[entry.result] || 'Selesai',
    /** Nama mode atau tingkat. Mode khusus satu game ditulis di game.modes (js/config.js). */
    mode(entry) {
      const game = games.find((item) => item.id === entry.game);
      const stage = game && game.levels && /^lv([1-9]\d?)-s([0-3])$/.exec(entry.mode);
      if (stage) return 'Level ' + stage[1] + (stage[2] === '0' ? '' : ' · ' + stage[2] + ' bintang');
      const names = Object.assign({}, LEVELS, game && game.modes);
      return Object.hasOwn(names, entry.mode) ? names[entry.mode] : '';
    },

    /** { label, value } untuk skor satu ronde, atau null bila ronde itu tidak punya skor. */
    score(entry) {
      const game = games.find((item) => item.id === entry.game);
      if (!game || typeof entry.score !== 'number') return null;
      const { format, label } = game.scores[0];
      if (format === 'time') return { label: 'Waktu', value: Supis.formatTime(entry.score) };
      if (label === 'Rekor') return { label: 'Skor', value: this.number(entry.score) };
      return entry.score > 0 ? { label, value: this.number(entry.score) } : null;
    },

    /** Rekor satu kunci di config.js, atau '' bila belum ada. */
    best(item) {
      const value = Supis.scores.best(item.key);
      return value === null ? '' : item.format === 'time' ? Supis.formatTime(value) : this.number(value);
    },

    /** Lama bermain: "45 detik", "3 menit 5 detik", "2 jam 10 menit". */
    duration(seconds) {
      const total = Math.max(0, Math.round(Number(seconds) || 0));
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      if (hours) return this.number(hours) + ' jam' + (minutes ? ' ' + minutes + ' menit' : '');
      if (minutes) return minutes + ' menit' + (total % 60 ? ' ' + (total % 60) + ' detik' : '');
      return total + ' detik';
    },

    /** "Hari ini", "Kemarin", atau tanggal lengkap. */
    day(iso) {
      const date = new Date(iso);
      if (isNaN(date)) return 'Tanggal tidak diketahui';
      const midnight = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
      const days = Math.round((midnight(new Date()) - midnight(date)) / 86400000);
      return days === 0 ? 'Hari ini' : days === 1 ? 'Kemarin' : dayFormat.format(date);
    },
    clock(iso) {
      const date = new Date(iso);
      return isNaN(date) ? '' : clockFormat.format(date);
    },
  };

  /* ---------- Aturan gold di halaman game: <p data-gold-rule> ---------- */

  const goldNote = document.querySelector('[data-gold-rule]');
  if (goldNote) goldNote.textContent = 'Gold: ' + Supis.ui.goldRule(games.find((game) => game.id === current)).replace(/^M/, 'm');
})();
