/* Navigasi bersama: mengisi #site-nav di setiap halaman, dan #more-games di halaman game. */
(function () {
  'use strict';

  const { el, icon, sound, games } = window.Supis;
  const current = document.body.dataset.game || '';
  // Homepage ada di akar situs, halaman game ada satu tingkat di bawahnya.
  const base = current ? '../' : '';
  const LOGO =
    '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="var(--coin)"/>' +
    '<path d="M21.500 10.500H13a2.750 2.750 0 0 0 0 5.500h6a2.750 2.750 0 0 1 0 5.500h-8.500" fill="none" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/></svg>';

  function gameLink(game) {
    return el('a', { href: base + 'games/' + game.id + '.html', 'aria-current': game.id === current && 'page' }, game.title);
  }

  function listOf(items) {
    return items.map((game) => el('li', {}, gameLink(game)));
  }

  /* ---------- Bilah atas ---------- */

  const logo = el('a', { class: 'logo', href: base + 'index.html', 'aria-label': 'SUPIS GAME, ke beranda', html: LOGO + '<span><b>SUPIS</b> GAME</span>' });
  const list = el('ul', { class: 'nav-games', id: 'nav-games' }, listOf(games));
  const toggle = el('button', { class: 'nav-button nav-toggle', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'nav-games', html: icon('menu') + '<span>Game</span>' });
  const mute = el('button', { class: 'nav-button nav-mute', type: 'button', 'aria-label': 'Bisukan suara' });

  const nav = el('nav', { class: 'nav-bar wrap', 'aria-label': 'Navigasi utama' }, [logo, toggle, list, mute]);
  document.getElementById('site-nav').replaceChildren(nav);

  /* ---------- Menu di layar sempit ---------- */

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    list.classList.toggle('is-open', open);
  }

  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    sound.play('click');
    if (open) {
      document.dispatchEvent(new CustomEvent('supis:pause'));
      toggle.focus(); // layar jeda mengambil fokus, kembalikan ke menu
    }
    setOpen(open);
  });
  nav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
    // Escape di sini hanya menutup menu, jangan sampai ikut menjeda game.
    event.stopPropagation();
    setOpen(false);
    toggle.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!nav.contains(event.target)) setOpen(false);
  });
  nav.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) setOpen(false);
  });

  /* ---------- Suara ---------- */

  function showMute() {
    mute.setAttribute('aria-pressed', String(sound.muted));
    mute.title = sound.muted ? 'Suara mati' : 'Suara nyala';
    mute.innerHTML = icon(sound.muted ? 'sound-off' : 'sound-on');
  }

  mute.addEventListener('click', () => {
    sound.setMuted(!sound.muted);
    sound.play('click');
  });
  document.addEventListener('supis:mute', showMute);
  showMute();

  /* ---------- Game lain, di bawah petunjuk halaman game ---------- */

  const more = document.getElementById('more-games');
  if (more) more.append(el('h2', {}, 'Game lain'), el('ul', {}, listOf(games.filter((game) => game.id !== current))));
})();
