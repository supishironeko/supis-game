/* Halaman akun: gold, pengaturan akun, papan rekor, dan daftar ronde yang pernah dimainkan.
   Form masuk dan daftar ada di js/login-page.js. Tanpa login (API_URL kosong) yang tampil hanya gold dan riwayatnya.
   Semua teks dari pengguna atau server ditulis sebagai teks biasa (lewat el), tidak pernah sebagai HTML. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, games, account, wallet, ui } = Supis;
  const { field, form, serverButton } = Supis.forms;
  const PAGE_SIZE = 30;

  const accountBox = document.getElementById('akun');
  const summaryBox = document.getElementById('summary');
  const roundsBox = document.getElementById('rounds');

  /* ---------- Tampilan di HP: Akun (dengan prestasi) dan Riwayat bergantian, dipilih lewat #akun atau #riwayat ---------- */

  function showView() {
    document.body.dataset.view = location.hash === '#riwayat' ? 'riwayat' : 'akun';
  }

  window.addEventListener('hashchange', () => {
    showView();
    if (location.hash === '#prestasi') {
      document.getElementById('prestasi').scrollIntoView();
      return;
    }
    // Tampilan baru selalu mulai dari atas, seperti pindah halaman di aplikasi.
    if (getComputedStyle(document.querySelector('.tab-bar')).display !== 'none') window.scrollTo(0, 0);
  });
  showView();

  /* ---------- Akun ---------- */

  function syncText() {
    const waiting = account.pending ? ui.number(account.pending) + ' catatan belum terkirim' : '';
    if (account.status === 'syncing') return 'Sedang menyamakan riwayat...';
    if (account.status === 'offline') return 'Server belum bisa dihubungi. ' + (waiting ? waiting + ', nanti dicoba lagi otomatis.' : 'Riwayat di sini mungkin belum yang terbaru.');
    if (account.held) return ui.number(account.held) + ' ronde game baru atau hadiah masih di perangkat ini. Goldnya sudah dihitung, dan dikirim otomatis setelah server diperbarui.';
    return waiting ? waiting + '.' : 'Riwayat sudah tersimpan di akunmu.';
  }

  function logoutButton() {
    const button = el('button', { class: 'btn', type: 'button' }, 'Keluar');
    let sure = false;
    button.addEventListener('click', async () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      if (account.pending && !sure) {
        sure = true;
        button.textContent = 'Ada ronde yang belum terkirim. Tetap keluar?';
        return;
      }
      button.setAttribute('aria-disabled', 'true');
      button.textContent = 'Sedang keluar...';
      await account.logout(); // js/navigation.js lalu mengantar ke halaman masuk
    });
    return button;
  }

  let live = {}; // bagian tampilan akun yang berubah tanpa membangun ulang form

  /** Gold sekarang, didapat, dan dibelanjakan, dengan pintu ke toko. */
  function goldView() {
    live.balance = el('b', {});
    live.goldNote = el('p', { class: 'purse-note' });
    return el('div', { class: 'purse' }, [
      el('p', { class: 'purse-amount', html: ui.icon('gold') }, [live.balance, ' gold']),
      live.goldNote,
      el('a', { class: 'btn', href: 'toko.html', html: ui.icon('shop') + '<span>Buka toko skin</span>' }),
    ]);
  }

  function memberView() {
    const sync = serverButton('Perbarui', 'Memperbarui...', () => account.refresh());
    const importer = serverButton('Pindahkan ke akun', 'Memindahkan...', () => account.importGuest());
    live = {
      syncLine: el('p', { class: 'sync-line', role: 'status' }),
      offerText: el('p', {}),
      offer: el('div', { class: 'offer' }),
    };
    live.offer.append(live.offerText, importer.button, importer.message);

    const password = el('details', { class: 'password-box' }, [
      el('summary', {}, 'Ganti password'),
      form({
        fields: [
          field({ name: 'oldPassword', label: 'Password sekarang', check: 'password', attrs: { type: 'password', autocomplete: 'current-password' } }),
          field({ name: 'newPassword', label: 'Password baru', check: 'newPassword', hint: 'Minimal 8 karakter, ada huruf dan angka.', attrs: { type: 'password', autocomplete: 'new-password' } }),
        ],
        submit: 'Simpan password',
        busy: 'Menyimpan...',
        send: (values) => account.changePassword(values),
        done: (message) => {
          password.querySelector('form').reset();
          message.textContent = 'Password sudah diganti.';
        },
      }),
    ]);

    return [
      el('div', { class: 'profile' }, [
        el('h2', {}, 'Halo, ' + account.user.name),
        account.user.username === account.user.name ? '' : el('p', { class: 'profile-email' }, account.user.username), // akun lama: emailnya
      ]),
      goldView(),
      el('div', { class: 'sync' }, [live.syncLine, sync.button, sync.message]),
      live.offer,
      password,
      logoutButton(),
    ];
  }

  function updateAccount() {
    live.balance.textContent = ui.number(wallet.balance);
    live.goldNote.textContent = 'Didapat ' + ui.number(wallet.earned) + ', dibelanjakan ' + ui.number(wallet.spent) + '.';
    if (!account.user) return;
    if (wallet.pending) live.goldNote.textContent += ' ' + wallet.pending + ' pembelian skin masih tersimpan di perangkat ini dan menunggu sinkronisasi.';
    live.syncLine.textContent = syncText();
    live.offer.hidden = !account.guestCount;
    if (account.guestCount) live.offerText.textContent = 'Ada ' + ui.number(account.guestCount) + ' ronde yang dimainkan di browser ini tanpa akun. Mau dipindahkan ke akunmu, termasuk gold-nya?';
  }

  let shown = null; // siapa yang sedang tampil, supaya form yang sedang diisi tidak terhapus

  function renderAccount() {
    const who = account.user ? account.user.id : 'guest';
    if (shown !== who) {
      shown = who;
      live = {};
      accountBox.replaceChildren(...(account.user ? memberView() : [goldView(), el('p', {}, 'Login belum dinyalakan di situs ini. Riwayat, rekor, dan gold tersimpan di browser ini.')]));
    }
    updateAccount();
  }

  /* ---------- Papan rekor ---------- */

  function gameCell(game) {
    return el('th', { scope: 'row' }, el('a', { href: 'games/' + game.id + '.html' }, [el('span', { class: 'swatch', 'data-game': game.id }), game.title]));
  }

  function recordCell(game) {
    const list = game.scores.map((item) =>
      el('span', { class: 'record' }, [game.scores.length > 1 ? el('span', { class: 'record-label' }, item.label) : '', el('b', {}, ui.best(item) || '-')])
    );
    return el('td', { class: 'records' }, list);
  }

  function renderSummary() {
    const total = account.summary();
    if (!total.plays) {
      summaryBox.replaceChildren();
      return;
    }
    const rows = games.map((game) => {
      const stats = total.games[game.id] || { plays: 0, wins: 0 };
      const plays = el('td', {}, ui.number(stats.plays));
      if (stats.wins) plays.append(el('span', { class: 'wins' }, ui.number(stats.wins) + ' menang'));
      if (game.levels) {
        const { cleared, stars } = account.progress(game.id);
        plays.append(el('span', { class: 'wins' }, cleared + '/' + game.levels + ' tuntas · ' + stars + ' ★'));
      }
      return el('tr', {}, [gameCell(game), plays, recordCell(game)]);
    });
    summaryBox.replaceChildren(
      el('div', { class: 'board' }, [
        el('dl', { class: 'board-total' }, [
          el('div', {}, [el('dt', {}, 'Ronde dimainkan'), el('dd', {}, ui.number(total.plays))]),
          el('div', {}, [el('dt', {}, 'Lama bermain'), el('dd', {}, ui.duration(total.seconds >= 3600 ? total.seconds : Math.max(total.seconds, 1)))]),
        ]),
        el('table', {}, [
          el('caption', { class: 'visually-hidden' }, 'Jumlah ronde dan rekor tiap game'),
          el('thead', {}, el('tr', {}, [el('th', { scope: 'col' }, 'Game'), el('th', { scope: 'col' }, 'Ronde'), el('th', { scope: 'col' }, 'Rekor')])),
          el('tbody', {}, rows),
        ]),
      ])
    );
  }

  /* ---------- Daftar ronde ---------- */

  let filter = '';
  let limit = PAGE_SIZE;

  const filterSelect = el('select', { id: 'filter' }, [el('option', { value: '' }, 'Semua'), el('option', { value: 'hadiah' }, 'Hadiah'), ...games.map((game) => el('option', { value: game.id }, game.title))]);
  filterSelect.addEventListener('change', () => {
    filter = filterSelect.value;
    limit = PAGE_SIZE;
    renderRounds();
  });

  const roundsHead = el('div', { class: 'rounds-head' }, [
    el('h2', {}, 'Daftar ronde'),
    el('div', { class: 'filter' }, [el('label', { for: 'filter', class: 'visually-hidden' }, 'Tampilkan game'), filterSelect]),
  ]);
  const roundsList = el('div', { class: 'rounds-list' });
  const moreButton = el('button', { class: 'btn', type: 'button' }, 'Tampilkan lagi');
  moreButton.addEventListener('click', () => {
    const before = limit;
    limit += PAGE_SIZE;
    renderRounds();
    const next = roundsList.querySelectorAll('.round')[before];
    if (next) next.focus({ preventScroll: true }); // lanjutkan dari ronde baru pertama
  });

  const goldCell = (gold) => el('span', { class: 'round-gold', html: gold ? ui.icon('gold') + '<b>+' + ui.number(gold) + '</b><span class="visually-hidden"> gold</span>' : '' });
  const timeCell = (entry) => el('time', { class: 'round-time', datetime: String(entry.at) }, ui.clock(entry.at));

  /** Hadiah tercatat di riwayat supaya goldnya jelas asalnya, tapi bukan ronde. */
  function rewardRow(entry) {
    return el('li', { class: 'round is-reward', tabindex: '-1' }, [
      el('span', { class: 'swatch' }),
      el('div', { class: 'round-main' }, [el('b', {}, Supis.rewards ? Supis.rewards.label(entry) : 'Hadiah'), el('span', { class: 'round-meta' }, 'Hadiah')]),
      el('div', { class: 'round-score' }),
      goldCell(Supis.goldFor(entry)),
      timeCell(entry),
    ]);
  }

  function round(entry) {
    if (entry.game === 'hadiah') return rewardRow(entry);
    const score = ui.score(entry);
    const mode = ui.mode(entry);
    const gold = Supis.goldFor(entry);
    return el('li', { class: 'round', tabindex: '-1' }, [
      el('span', { class: 'swatch', 'data-game': entry.game }),
      el('div', { class: 'round-main' }, [
        el('b', {}, ui.title(entry.game) + (mode ? ' ' + mode : '')),
        el('span', { class: 'round-meta' }, [el('span', { class: 'round-result', 'data-result': entry.result }, ui.result(entry)), ', ' + ui.duration(entry.seconds)]),
      ]),
      el('div', { class: 'round-score' }, score ? [el('span', { class: 'round-meta' }, score.label), el('b', {}, score.value)] : []),
      goldCell(gold),
      timeCell(entry),
    ]);
  }

  function emptyState() {
    if (filter === 'hadiah') return el('div', { class: 'empty' }, [el('p', {}, 'Belum ada hadiah yang diambil.'), el('a', { class: 'btn btn-primary', href: 'index.html#rewards' }, 'Lihat hadiah hari ini')]);
    const game = games.find((item) => item.id === filter);
    if (game) {
      return el('div', { class: 'empty' }, [el('p', {}, 'Belum ada ronde ' + game.title + ' yang tercatat.'), el('a', { class: 'btn btn-primary', href: 'games/' + game.id + '.html' }, 'Main ' + game.title)]);
    }
    return el('div', { class: 'empty' }, [
      el('h2', {}, 'Belum ada ronde yang tercatat'),
      el('p', {}, 'Selesaikan satu ronde, nanti skor dan waktunya muncul di sini. Mau mulai dari mana?'),
      el('ul', { class: 'empty-games' }, games.map((item) => el('li', { 'data-game': item.id }, el('a', { href: 'games/' + item.id + '.html' }, item.title)))),
    ]);
  }

  function renderRounds() {
    const all = account.history();
    if (!all.length) {
      roundsBox.replaceChildren(emptyState());
      return;
    }
    if (!roundsHead.isConnected) roundsBox.replaceChildren(roundsHead, roundsList, moreButton);

    const entries = filter ? all.filter((entry) => entry.game === filter) : all;
    const nodes = [];
    let day = '';
    let rows = null;
    for (const entry of entries.slice(0, limit)) {
      const label = ui.day(entry.at);
      if (label !== day) {
        day = label;
        rows = el('ol', { class: 'day' });
        nodes.push(el('h3', {}, day), rows);
      }
      rows.append(round(entry));
    }
    roundsList.replaceChildren(...(nodes.length ? nodes : [emptyState()]));
    moreButton.hidden = entries.length <= limit;
  }

  /* ---------- Tampilkan ---------- */

  function render() {
    renderAccount();
    renderSummary();
    renderRounds();
  }

  render();
  document.addEventListener('supis:account', render);
  document.addEventListener('supis:wallet', renderAccount);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) render();
  });
})();
