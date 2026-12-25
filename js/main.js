/* Homepage: kabinet game dari Supis.games, rekor tersimpan, dan tiket "terakhir main". */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, games, ui, scenes } = Supis;

  // Kabinet yang ditempeli stiker "Baru". Hapus id-nya di sini kalau gamenya sudah tidak baru lagi.
  const NEW_GAMES = ['tambang-kilau', 'pusaran-permata', 'gelembung-sihir', 'panah-angin', 'koki-kilat', 'taktik-ranjau', 'labirin-cahaya', 'golf-mini', 'jatuh-warna', 'serbu-bintang'];

  /* ---------- Kabinet ---------- */

  // Stiker guntingan tangan, ujung-ujungnya sengaja tidak rata.
  const STICKER = '<svg viewBox="0 0 100 74" aria-hidden="true" focusable="false"><path d="m50 3 8 11 13-8 1 13 17-3-6 12 14 5-12 8 9 10-15 1 3 13-15-5-5 11-11-9-10 9-5-11-15 5 2-13-17-1 10-10L2 33l14-5-7-13 18 3 2-12 13 8z" fill="var(--coin)" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round"/></svg>';

  function records(game) {
    const stats = el(
      'dl',
      { class: 'cab-records' },
      game.scores.map((item) => {
        let value = ui.best(item);
        const empty = !value;
        if (empty) value = game.scores.length === 1 ? 'Belum ada' : [el('span', { 'aria-hidden': 'true' }, '-'), el('span', { class: 'visually-hidden' }, 'belum ada')];
        return el('div', {}, [el('dt', {}, item.label), el('dd', { class: empty && 'is-empty' }, value)]);
      })
    );
    if (game.levels) {
      const { cleared } = Supis.account.progress(game.id);
      stats.append(el('div', {}, [el('dt', {}, 'Tuntas'), el('dd', {}, cleared + '/' + game.levels)]));
    }
    return stats;
  }

  function cabinet(game) {
    return el('li', { class: 'cab', 'data-game': game.id }, [
      el('h2', { class: 'cab-marquee' }, game.title),
      el('div', { class: 'cab-screen', html: scenes.screen(game.id) + (NEW_GAMES.includes(game.id) ? '<span class="cab-new">' + STICKER + '<span>Baru</span></span>' : '') }),
      el('div', { class: 'cab-panel', html: scenes.panel(game.id) }),
      el('div', { class: 'cab-base' }, [
        el('p', { class: 'cab-tagline' }, game.tagline),
        records(game),
        el('a', { class: 'btn btn-primary cab-play', href: 'games/' + game.id + '.html' }, ['Play', el('span', { class: 'visually-hidden' }, ' ' + game.title)]),
      ]),
    ]);
  }

  /* ---------- Terakhir main ---------- */

  const ticket = document.getElementById('last-played');

  function lastPlayed() {
    return Supis.account.history().find((entry) => games.some((game) => game.id === entry.game));
  }

  function renderTicket() {
    const entry = lastPlayed();
    ticket.hidden = !entry;
    if (!entry) return;
    const score = ui.score(entry);
    const outcome = [ui.mode(entry), !(score && entry.result === 'over') && ui.result(entry), score && score.label + ' ' + score.value].filter(Boolean).join(', ');
    ticket.dataset.game = entry.game;
    ticket.replaceChildren(
      el('div', { class: 'ticket-scene', html: scenes.screen(entry.game) }),
      el('div', { class: 'ticket-body' }, [
        el('h2', { id: 'ticket-title' }, [el('span', {}, 'Terakhir main'), ' ', el('b', {}, ui.title(entry.game))]),
        el('p', {}, outcome),
        el('p', { class: 'ticket-when' }, ui.day(entry.at) + ', ' + ui.clock(entry.at)),
      ]),
      el('div', { class: 'ticket-actions' }, [
        el('a', { class: 'btn btn-primary', href: 'games/' + entry.game + '.html' }, 'Main lagi'),
        el('a', { class: 'ticket-history', href: 'akun.html#riwayat' }, 'Lihat riwayat'),
      ])
    );
  }

  /* ---------- Tampilkan ---------- */

  const list = document.getElementById('game-list');
  list.append(...games.map(cabinet));

  function render() {
    // Hanya rekornya yang diganti, jadi fokus keyboard di tombol Play tidak hilang.
    games.forEach((game, index) => list.children[index].querySelector('.cab-records').replaceWith(records(game)));
    renderTicket();
  }

  render();
  document.addEventListener('supis:account', render); // riwayat baru dari server
  // Kembali dengan tombol Back bisa memakai halaman dari cache, jadi rekornya dibaca ulang.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) render();
  });
})();
