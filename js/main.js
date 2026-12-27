/* Beranda: panggung game unggulan di aula 3D (js/hero.js), tiket "terakhir main", dan rak kabinet per kategori
   dengan pencarian, favorit, dan urutan. Isinya dari Supis.games dan Supis.categories di js/config.js. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, games, ui, scenes, store, sound } = Supis;
  const still = Supis.reducedMotion;

  // Game yang ditempeli stiker "Baru" dan naik panggung. Diisi ulang oleh tools/rilis.js.
  const NEW_GAMES = ['hoki-neon', 'heli-penolong', 'parkir-kilat', 'cermin-laser', 'solitaire-istana'];

  const find = (id) => games.find((game) => game.id === id);
  const pageOf = (id) => 'games/' + id + '.html';
  const fresh = NEW_GAMES.filter(find);
  const featured = (fresh.length ? fresh : games.map((game) => game.id)).slice(0, 8);

  /** Klik biasa pada tautan, bukan buka di tab baru. */
  const plain = (event) => !event.defaultPrevented && event.button === 0 && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);

  const STAR = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.500 2.900 6.300 6.900.800-5.100 4.700 1.400 6.800L12 17.700l-6.100 3.400 1.400-6.800L2.200 9.600l6.900-.800z" fill="var(--fill, none)" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/></svg>';
  const DICE = '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2.800 3a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zm8.400 0a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zM12 10.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zm-4.200 4.200a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600zm8.400 0a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z" fill-rule="evenodd"/></svg>';
  const LENS = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5.500 5.500"/></svg>';

  /* ---------- Favorit, disimpan per akun ---------- */

  const favoriteKey = () => {
    const session = store.get('session', null);
    return 'favorites@' + (session && session.user ? session.user.id : 'guest');
  };
  const favorites = () => { const saved = store.get(favoriteKey(), []); return Array.isArray(saved) ? saved.filter(find) : []; };

  function toggleFavorite(id) {
    const now = favorites();
    const add = !now.includes(id);
    store.set(favoriteKey(), add ? [id, ...now] : now.filter((item) => item !== id));
    sound.play(add ? 'coin' : 'click');
    showFavorites();
    if (state.filter === 'favorit') arrange();
  }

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
    if (game.duel) {
      stats.append(el('div', {}, [el('dt', {}, 'Duel 1v1'), el('dd', {}, 'AI / Teman')]));
    } else if (game.levels) {
      const { cleared, stars } = Supis.account.progress(game.id);
      stats.append(
        el('div', { class: 'cab-level', style: '--done:' + (cleared / game.levels) * 100 + '%' }, [
          el('dt', {}, 'Level'),
          el('dd', {}, [cleared + '/' + game.levels, el('span', { class: 'cab-stars', html: '<span class="visually-hidden">, bintang </span>' + STAR + ui.number(stars) })]),
        ])
      );
    }
    return stats;
  }

  function cabinet(game) {
    const star = el('button', { class: 'cab-star', type: 'button', 'aria-pressed': 'false', 'aria-label': 'Favorit: ' + game.title, html: STAR });
    star.addEventListener('click', () => {
      toggleFavorite(game.id);
      star.classList.remove('is-pop');
      if (!still) requestAnimationFrame(() => star.classList.add('is-pop'));
    });
    const node = el('li', { class: 'cab', 'data-game': game.id }, el('div', { class: 'cab-body' }, [
      el('h3', { class: 'cab-marquee' }, el('span', {}, game.title)),
      el('div', { class: 'cab-screen', html: scenes.screen(game.id) + (NEW_GAMES.includes(game.id) ? '<span class="cab-new">' + STICKER + '<span>Baru</span></span>' : '') }),
      el('div', { class: 'cab-panel', html: scenes.panel(game.id) }),
      el('div', { class: 'cab-base' }, [
        el('p', { class: 'cab-tagline' }, game.tagline),
        records(game),
        el('div', { class: 'cab-actions' }, [
          el('a', { class: 'btn btn-primary cab-play', href: pageOf(game.id) }, ['Play', el('span', { class: 'visually-hidden' }, ' ' + game.title)]),
          star,
        ]),
      ]),
    ]));
    return { game, node, star, text: (game.title + ' ' + game.tagline + ' ' + (labels[game.category] || '')).toLowerCase() };
  }

  const categories = (Supis.categories || []).filter((item) => games.some((game) => game.category === item.id));
  // Game yang belum punya kategori tetap mendapat rak.
  if (games.some((game) => !categories.some((item) => item.id === game.category))) categories.push({ id: '', label: 'Lainnya', text: '' });
  const labels = Object.fromEntries(categories.map((item) => [item.id, item.label]));
  const shelfOf = (game) => (labels[game.category] ? game.category : '');
  // Yang baru di depan, sisanya mengikuti urutan config.js.
  const cabs = [...games].sort((a, b) => NEW_GAMES.includes(b.id) - NEW_GAMES.includes(a.id)).map(cabinet);

  function showFavorites() {
    const now = favorites();
    for (const cab of cabs) cab.star.setAttribute('aria-pressed', String(now.includes(cab.game.id)));
    favoriteChip.count.textContent = now.length || '';
    launcher.hidden = !now.length || !resting();
    launcher.lastChild.replaceChildren(...now.map((id) => el('li', { 'data-game': id }, el('a', { href: pageOf(id) }, [ui.gameIcon(id), el('span', {}, ui.title(id))]))));
  }

  /* ---------- Rak ---------- */

  // Lambang rak meminjam bentuk konfeti di karpet.
  const SHAPES = [
    ['var(--coral)', '<path d="M3 21 9 6l6 14L21 4" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round"/>'],
    ['var(--coin)', '<path d="M12 3 22 20H2z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'],
    ['var(--aqua)', '<path d="M2 15c4-13 8-13 10-3s6 9 10-4" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/>'],
    ['var(--coral)', '<path d="M12 4 21 19H3z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>'],
    ['var(--coin)', '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="5"/>'],
  ];

  function shelf(item, index) {
    const [color, shape] = SHAPES[index % SHAPES.length];
    const rail = el('ul', { class: 'rail' });
    const arrows = [['Geser ke kiri', 'left', -1], ['Geser ke kanan', 'right', 1]].map(([label, icon, way]) => {
      const button = el('button', { class: 'rail-arrow', type: 'button', 'aria-label': label + ', rak ' + item.label, html: Supis.icon(icon) });
      button.addEventListener('click', () => rail.scrollBy({ left: way * rail.clientWidth * 0.7, behavior: still ? 'auto' : 'smooth' }));
      return button;
    });
    const edges = () => {
      const room = rail.scrollWidth - rail.clientWidth;
      arrows[0].disabled = rail.scrollLeft < 8;
      arrows[1].disabled = rail.scrollLeft > room - 8;
      arrows[0].parentNode.hidden = room < 8;
    };
    rail.addEventListener('scroll', edges, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(edges).observe(rail);
    const count = el('span', { class: 'shelf-count' });
    const node = el('section', { class: 'shelf', style: '--accent:' + color, 'aria-label': 'Rak ' + item.label }, [
      el('div', { class: 'shelf-head wrap' }, [
        el('span', { class: 'shelf-mark', html: '<svg viewBox="0 0 24 24" aria-hidden="true">' + shape + '</svg>' }),
        el('h3', {}, item.label),
        count,
        el('p', {}, item.text),
        el('div', { class: 'shelf-arrows' }, arrows),
      ]),
      rail,
    ]);
    return { id: item.id, node, rail, count, edges };
  }

  const list = document.getElementById('game-list');
  const shelves = categories.map(shelf);
  const launcher = el('nav', { class: 'launcher wrap', 'aria-label': 'Favoritmu', hidden: true }, [el('h3', { html: STAR + 'Favoritmu' }), el('ul', {})]);
  const wall = el('ul', { class: 'cabinets wrap', hidden: true });
  const empty = el('div', { class: 'no-match wrap', hidden: true }, [el('p', {}), el('button', { class: 'btn', type: 'button' }, 'Tampilkan semua game')]);
  empty.lastChild.addEventListener('click', () => {
    search.value = '';
    choose('semua');
    search.focus();
  });
  list.append(launcher, ...shelves.map((item) => item.node), wall, empty);

  /* ---------- Cari, saring, urutkan ---------- */

  const finder = document.getElementById('finder');
  const state = { filter: 'semua', sort: 'baru' };
  const search = el('input', { type: 'search', id: 'game-search', placeholder: 'Cari game', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search' });
  const sorter = el('select', { id: 'game-sort' }, [['baru', 'Terbaru'], ['sering', 'Paling sering'], ['terakhir', 'Terakhir main'], ['nama', 'Nama A-Z']].map(([value, label]) => el('option', { value }, label)));
  const tally = el('p', { class: 'finder-tally', role: 'status' });

  function chip(id, label) {
    const count = el('span', { class: 'kind-count' });
    const button = el('button', { class: 'kind', type: 'button', 'aria-pressed': String(id === 'semua') }, [label, count]);
    if (id === 'favorit') button.insertAdjacentHTML('afterbegin', STAR);
    button.addEventListener('click', () => {
      sound.play('click');
      choose(id);
    });
    return { id, button, count };
  }
  const favoriteChip = chip('favorit', 'Favorit');
  const chips = [chip('semua', 'Semua'), favoriteChip, ...categories.map((item) => chip(item.id, item.label))];

  finder.append(
    el('div', { class: 'finder-bar wrap' }, [
      el('div', { class: 'finder-search', html: LENS + '<label class="visually-hidden" for="game-search">Cari game</label>' }),
      el('div', { class: 'kinds', role: 'group', 'aria-label': 'Kategori' }, chips.map((item) => item.button)),
      el('div', { class: 'finder-sort' }, [el('label', { for: 'game-sort' }, 'Urutan'), sorter]),
      tally,
    ])
  );
  finder.querySelector('.finder-search').append(search);
  finder.hidden = false;

  const resting = () => state.filter === 'semua' && !search.value.trim();

  function choose(id) {
    state.filter = id;
    for (const item of chips) item.button.setAttribute('aria-pressed', String(item.id === id));
    arrange();
  }

  function sorted(items) {
    if (state.sort === 'nama') return items.sort((a, b) => a.game.title.localeCompare(b.game.title, 'id'));
    if (state.sort === 'baru') return items;
    const played = plays();
    const weight = (cab) => { const item = played[cab.game.id]; return !item ? 0 : state.sort === 'sering' ? item.plays : Date.parse(item.lastAt) || 0; };
    return items.sort((a, b) => weight(b) - weight(a));
  }

  function plays() {
    const out = {};
    for (const entry of Supis.account.history()) {
      const item = (out[entry.game] = out[entry.game] || { plays: 0, lastAt: entry.at });
      item.plays++;
    }
    return out;
  }

  /** Taruh setiap kabinet di raknya, atau semua yang cocok di satu dinding bila sedang mencari. */
  function arrange() {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const rest = resting();
    const liked = favorites();
    const shown = sorted(cabs.filter((cab) => {
      if (state.filter === 'favorit' ? !liked.includes(cab.game.id) : state.filter !== 'semua' && shelfOf(cab.game) !== state.filter) return false;
      return words.every((word) => cab.text.includes(word));
    }));
    for (const item of shelves) {
      item.node.hidden = !rest;
      const own = rest ? shown.filter((cab) => shelfOf(cab.game) === item.id) : [];
      item.rail.replaceChildren(...own.map((cab) => cab.node));
      item.count.textContent = own.length + ' game';
      if (rest) item.edges();
    }
    wall.hidden = rest || !shown.length;
    wall.replaceChildren(...(rest ? [] : shown.map((cab) => cab.node)));
    empty.hidden = Boolean(shown.length);
    empty.firstChild.textContent = state.filter === 'favorit' && !words.length ? 'Belum ada favorit. Tekan bintang di kabinet yang kamu suka.' : 'Tidak ada game yang cocok. Coba kata lain.';
    tally.textContent = rest ? '' : shown.length + ' game';
    launcher.hidden = !liked.length || !rest;
  }

  search.addEventListener('input', arrange);
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && search.value) { search.value = ''; arrange(); }
    // Enter membuka satu-satunya hasil.
    if (event.key === 'Enter' && wall.children.length === 1) wall.querySelector('.cab-play').click();
  });
  sorter.addEventListener('change', () => { state.sort = sorter.value; arrange(); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, dialog, [role="dialog"]')) return;
    event.preventDefault();
    search.focus();
  });

  /* ---------- Kabinet hidup: muncul bertahap, miring mengikuti kursor, menyala di HP ---------- */

  if (!still && window.IntersectionObserver) {
    // Kabinet tidak pernah disembunyikan lebih dulu, jadi tetap terlihat walau pengamat ini terlambat bekerja.
    // Yang sudah terlihat banyak (halaman dilompati) tidak perlu dianimasikan lagi.
    const arrive = new IntersectionObserver((entries) => {
      let order = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        arrive.unobserve(entry.target);
        if (entry.intersectionRatio > 0.4) continue;
        entry.target.style.setProperty('--wait', order++ * 55 + 'ms');
        entry.target.classList.add('is-in');
      }
    });
    for (const cab of cabs) arrive.observe(cab.node);

    if (matchMedia('(hover: none)').matches) {
      // Tanpa kursor, layar di tengah pandangan yang menyala.
      const wake = new IntersectionObserver((entries) => {
        for (const entry of entries) entry.target.closest('.cab').classList.toggle('is-live', entry.isIntersecting);
      }, { rootMargin: '-34% -12% -34% -12%' });
      for (const cab of cabs) wake.observe(cab.node.querySelector('.cab-screen'));
    } else {
      let tilted = null;
      const level = () => {
        if (!tilted) return;
        for (const name of ['--rx', '--ry', '--gx', '--gy']) tilted.style.removeProperty(name);
        tilted = null;
      };
      list.addEventListener('pointermove', (event) => {
        const node = event.pointerType === 'mouse' && event.target.closest('.cab');
        if (node !== tilted) level();
        if (!node) return;
        tilted = node;
        const { left, top, width, height } = node.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (event.clientX - left) / width));
        const y = Math.min(1, Math.max(0, (event.clientY - top) / height));
        node.style.setProperty('--ry', ((x - 0.5) * 15).toFixed(2) + 'deg');
        node.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
        node.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        node.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      }, { passive: true });
      list.addEventListener('pointerleave', level);
    }
  }

  /* ---------- Pindah halaman: layar kabinet membesar menjadi layar gamenya ----------
     Aturan CSS-nya ada di css/style.css. Browser yang belum mendukung pindah seperti biasa. */

  const MORPH = 'mesin';
  const screenOf = (id) => { const cab = cabs.find((item) => item.game.id === id); return cab && cab.node.isConnected ? cab.node.querySelector('.cab-screen') : null; };
  const clearMorph = () => { for (const cab of cabs) cab.node.querySelector('.cab-screen').style.viewTransitionName = ''; };

  list.addEventListener('click', (event) => {
    const link = event.target.closest('.cab-play');
    if (!link || !plain(event)) return;
    clearMorph();
    link.closest('.cab').querySelector('.cab-screen').style.viewTransitionName = MORPH;
  });

  window.addEventListener('pagereveal', (event) => {
    if (!event.viewTransition) return;
    const from = window.navigation && navigation.activation && navigation.activation.from;
    const match = from && from.url && /\/games\/([a-z-]+)\.html/.exec(from.url);
    const target = match && screenOf(match[1]);
    if (!target) return;
    const { top, bottom } = target.getBoundingClientRect();
    clearMorph();
    if (bottom > 0 && top < innerHeight) target.style.viewTransitionName = MORPH;
    event.viewTransition.finished.finally(clearMorph);
  });

  /* ---------- Terakhir main ---------- */

  const ticket = document.getElementById('last-played');

  function lastPlayed() {
    return Supis.account.history().find((entry) => find(entry.game));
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
        el('a', { class: 'btn btn-primary', href: pageOf(entry.game) }, 'Main lagi'),
        el('a', { class: 'ticket-history', href: 'akun.html#riwayat' }, 'Lihat riwayat'),
      ])
    );
  }

  /* ---------- Panggung game unggulan ---------- */

  const spotlight = document.getElementById('spotlight');
  const frame = document.getElementById('hero-cab');
  const canvas = document.getElementById('hall');

  /** Cadangan tanpa WebGL: satu kabinet datar yang berganti isi. */
  function flatStage() {
    document.querySelector('.hero').classList.add('is-flat');
    const put = (id) => {
      if (frame.firstElementChild && frame.firstElementChild.dataset.game === id) return;
      const node = el('div', { class: 'flat-cab', 'data-game': id }, [
        el('div', { class: 'cab-marquee' }, el('span', {}, ui.title(id))),
        el('div', { class: 'cab-screen', html: scenes.screen(id) }),
        el('div', { class: 'cab-panel', html: scenes.panel(id) }),
        el('div', { class: 'flat-door' }),
      ]);
      frame.replaceChildren(node);
    };
    put(featured[0]);
    return {
      show(id) { put(id); return Promise.resolve(); },
      async spin(id, tick) {
        for (let wait = still ? 999 : 45; wait < 420; wait *= 1.17) {
          const other = games[Math.floor(Math.random() * games.length)].id;
          put(other);
          tick(other);
          await new Promise((resolve) => setTimeout(resolve, wait));
        }
        put(id);
      },
      dive: () => Promise.resolve(),
      surface() {},
      warm() {},
    };
  }

  // Aulanya dibuka setelah halaman selesai dimuat, supaya tombol dan raknya lebih dulu bisa dipakai.
  // Kalau lama, kabinet datar menggantikannya dulu.
  let stage = { show: () => Promise.resolve(), dive: () => Promise.resolve(), surface() {}, warm() {} };
  let spinning = null;
  const opened = new Promise((resolve) => {
    const patience = setTimeout(() => { stage = flatStage(); stage.show(now.id); resolve(); }, 1500);
    (Supis.hall ? Supis.hall.calm : Promise.resolve(false)).then(async (ready) => {
      await spinning;
      clearTimeout(patience);
      const { classList } = document.querySelector('.hero');
      // Kanvasnya harus terlihat dulu supaya ukurannya terbaca.
      classList.remove('is-flat');
      frame.replaceChildren();
      const hall = ready && Supis.hall.open(canvas, { frame, list: featured });
      if (hall) classList.add('is-ready');
      stage = hall || flatStage();
      stage.show(now.id);
      resolve();
    });
  });
  canvas.addEventListener('hall:lost', () => {
    stage = flatStage();
    stage.show(now.id);
  });

  const now = { id: featured[0], kind: '', busy: false };
  const spot = {
    label: el('p', { class: 'spot-label' }),
    title: el('h2', { class: 'spot-title' }),
    text: el('p', { class: 'spot-text' }),
    play: el('a', { class: 'btn btn-primary spot-play', id: 'spot-play' }),
    dice: el('button', { class: 'btn spot-dice', type: 'button' }),
    said: el('p', { class: 'visually-hidden', role: 'status' }),
    pause: el('button', { class: 'spot-pause', type: 'button' }),
  };
  const dots = featured.map((id) => {
    const dot = el('button', { class: 'spot-dot', type: 'button', 'data-game': id, 'aria-label': 'Tampilkan ' + ui.title(id), title: ui.title(id) }, ui.gameIcon(id));
    dot.addEventListener('click', () => {
      sound.play('click');
      halt();
      feature(id);
    });
    return dot;
  });

  spotlight.append(
    spot.label, spot.title, spot.text,
    el('div', { class: 'spot-actions' }, [spot.play, spot.dice]),
    el('div', { class: 'spot-pager', role: 'group', 'aria-label': 'Game unggulan' }, [...dots, spot.pause]),
    spot.said
  );
  spotlight.hidden = false;

  function showSpot(id, kind) {
    const game = find(id);
    Object.assign(now, { id, kind });
    spotlight.dataset.game = id;
    spot.label.textContent = kind || (NEW_GAMES.includes(id) ? 'Game baru' : 'Game unggulan');
    spot.title.textContent = game.title;
    spot.text.textContent = game.tagline;
    spot.play.href = pageOf(id);
    spot.play.innerHTML = Supis.icon('play') + '<span>Main sekarang</span><span class="visually-hidden"> ' + game.title + '</span>';
    spot.dice.innerHTML = DICE + '<span>' + (kind ? 'Putar lagi' : 'Kejutkan aku') + '</span>';
    dots.forEach((dot) => { if (dot.dataset.game === id && !kind) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current'); });
    if (still) return;
    for (const node of [spot.label, spot.title, spot.text]) { node.classList.remove('is-new'); void node.offsetWidth; node.classList.add('is-new'); }
  }

  function feature(id) {
    if (now.busy) return;
    showSpot(id, '');
    stage.show(id);
    wind();
  }

  const nextOf = (way) => featured[(featured.indexOf(now.id) + way + featured.length) % featured.length];

  /* Berganti sendiri tiap 7 detik. Diam saat disorot, difokus, atau dijeda pemain. */
  let timer = 0;
  let auto = !still && featured.length > 1;
  let held = false;

  function wind() {
    clearTimeout(timer);
    if (auto && !held && !now.busy && !now.kind) timer = setTimeout(() => (document.hidden || scrollY > innerHeight ? wind() : feature(nextOf(1))), 7000);
    spotlight.classList.toggle('is-running', auto && !held && !now.busy && !now.kind);
  }
  function halt() {
    auto = false;
    showPause();
    wind();
  }
  function showPause() {
    spot.pause.innerHTML = Supis.icon(auto ? 'pause' : 'play');
    spot.pause.setAttribute('aria-label', auto ? 'Hentikan pergantian' : 'Ganti otomatis');
  }
  spot.pause.hidden = still || featured.length < 2;
  spot.pause.addEventListener('click', () => {
    auto = !auto;
    sound.play('click');
    showPause();
    if (auto && now.kind) feature(featured[0]);
    else wind();
  });
  for (const [type, value] of [['pointerenter', true], ['pointerleave', false], ['focusin', true], ['focusout', false]]) {
    spotlight.addEventListener(type, (event) => {
      if (event.pointerType === 'touch') return;
      held = value;
      wind();
    });
  }

  /* Kejutan: deretan kabinet berputar seperti gulungan slot, lalu berhenti di satu game acak. */
  async function surprise() {
    if (now.busy) return;
    const recent = lastPlayed();
    const pool = games.filter((game) => game.id !== now.id && !(recent && recent.game === game.id));
    const pick = (pool.length ? pool : games)[Math.floor(Math.random() * (pool.length || games.length))].id;
    now.busy = true;
    clearTimeout(timer);
    spotlight.classList.add('is-spinning');
    spot.dice.setAttribute('aria-disabled', 'true');
    spot.play.setAttribute('tabindex', '-1');
    spot.label.textContent = 'Memilih...';
    spot.text.textContent = '';
    sound.play('start');
    sound.buzz(20);
    const { top } = frame.getBoundingClientRect();
    if (top < 0) scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    await opened;
    await (spinning = stage.spin(pick, (id, part) => {
      spot.title.textContent = ui.title(id);
      spotlight.dataset.game = id;
      sound.play('tap', 1 + (part || 0) * 0.9);
    }));
    now.busy = false;
    spotlight.classList.remove('is-spinning');
    spot.dice.removeAttribute('aria-disabled');
    spot.play.removeAttribute('tabindex');
    showSpot(pick, 'Kejutan untukmu');
    stage.show(pick);
    spot.said.textContent = 'Terpilih: ' + ui.title(pick);
    sound.play('gold');
    sound.buzz(60);
    if (document.activeElement === spot.dice || document.activeElement === document.body) spot.play.focus({ preventScroll: true });
    wind();
  }
  spot.dice.addEventListener('click', surprise);
  for (const type of ['pointerenter', 'focus']) spot.dice.addEventListener(type, () => opened.then(() => stage.warm()), { once: true });

  /* Masuk ke layarnya dulu, baru pindah halaman. */
  function enter(event) {
    if (now.busy) { event.preventDefault(); return; }
    if (still || !plain(event)) return;
    event.preventDefault();
    clearTimeout(timer);
    sound.play('start');
    const { href } = spot.play;
    document.querySelector('.hero').classList.add('is-entering');
    stage.dive().then(() => { location.href = href; });
  }
  spot.play.addEventListener('click', enter);

  /* Kabinet di panggung bisa diketuk untuk main dan diusap untuk berganti. */
  let grab = null;
  frame.addEventListener('pointerdown', (event) => { grab = event.button ? null : { x: event.clientX, y: event.clientY }; });
  window.addEventListener('pointerup', (event) => {
    if (!grab) return;
    const dx = event.clientX - grab.x;
    const dy = event.clientY - grab.y;
    grab = null;
    if (now.busy) return;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
      halt();
      feature(featured.includes(now.id) ? nextOf(dx < 0 ? 1 : -1) : featured[0]);
    } else if (Math.hypot(dx, dy) < 8 && frame.contains(event.target)) spot.play.click();
  });
  window.addEventListener('pointercancel', () => { grab = null; });

  /* ---------- Tampilkan ---------- */

  function render() {
    // Hanya rekornya yang diganti, jadi fokus keyboard di tombol Play tidak hilang.
    for (const cab of cabs) cab.node.querySelector('.cab-records').replaceWith(records(cab.game));
    showFavorites();
    renderTicket();
  }

  arrange();
  render();
  showSpot(now.id, '');
  showPause();
  wind();
  document.addEventListener('supis:account', render); // riwayat baru dari server
  window.addEventListener('storage', (event) => { if (event.key === null || event.key === 'supis:' + favoriteKey()) showFavorites(); });
  // Kembali dengan tombol Back bisa memakai halaman dari cache, jadi rekornya dibaca ulang.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    document.querySelector('.hero').classList.remove('is-entering');
    stage.surface();
    render();
    wind();
  });
})();
