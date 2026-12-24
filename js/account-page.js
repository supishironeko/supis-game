/* Halaman akun: masuk, daftar, pengaturan akun, papan rekor, dan daftar ronde yang pernah dimainkan.
   Semua teks dari pengguna atau server ditulis sebagai teks biasa (lewat el), tidak pernah sebagai HTML. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, games, account, ui } = Supis;
  const PAGE_SIZE = 30;

  const accountBox = document.getElementById('akun');
  const summaryBox = document.getElementById('summary');
  const roundsBox = document.getElementById('rounds');

  /* ---------- Tampilan di HP: Akun dan Riwayat bergantian, dipilih lewat #akun atau #riwayat ---------- */

  function showView() {
    document.body.dataset.view = location.hash === '#riwayat' ? 'riwayat' : 'akun';
  }

  window.addEventListener('hashchange', () => {
    showView();
    // Tampilan baru selalu mulai dari atas, seperti pindah halaman di aplikasi.
    if (getComputedStyle(document.querySelector('.tab-bar')).display !== 'none') window.scrollTo(0, 0);
  });
  showView();

  /* ---------- Form ---------- */

  const CHECKS = {
    name: (value) => (value.trim().length < 2 ? 'Isi nama, minimal 2 huruf.' : value.trim().length > 60 ? 'Nama paling panjang 60 karakter.' : ''),
    email: (value) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Isi email yang lengkap, misalnya nama@contoh.com.'),
    password: (value) => (value ? '' : 'Isi password.'),
    newPassword: (value) =>
      value.length < 8 ? 'Password minimal 8 karakter.' : value.length > 128 ? 'Password paling panjang 128 karakter.' : /\p{L}/u.test(value) && /\d/.test(value) ? '' : 'Pakai minimal satu huruf dan satu angka.',
  };

  let fieldCount = 0;

  /** Satu kolom isian: label, input, petunjuk, pesan salah, dan tombol lihat untuk password. */
  function field({ name, label, check, hint, attrs }) {
    const id = 'field-' + name + '-' + (fieldCount += 1);
    const input = el('input', Object.assign({ id, name, required: true, 'aria-describedby': id + '-note' }, attrs));
    const note = el('p', { class: 'field-note', id: id + '-note' }, hint || '');
    const row = el('div', { class: 'field-input' }, input);
    let touched = false;

    if (attrs.type === 'password') {
      const peek = el('button', { class: 'field-peek', type: 'button', 'aria-pressed': 'false', 'aria-label': 'Lihat password' }, 'Lihat');
      peek.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        peek.textContent = show ? 'Tutup' : 'Lihat';
        peek.setAttribute('aria-pressed', String(show));
      });
      row.append(peek);
    }

    function validate() {
      touched = true;
      const problem = CHECKS[check](input.value);
      note.textContent = problem || hint || '';
      note.classList.toggle('is-bad', Boolean(problem));
      input.setAttribute('aria-invalid', String(Boolean(problem)));
      return !problem;
    }

    input.addEventListener('blur', () => {
      if (input.value) validate();
    });
    input.addEventListener('input', () => {
      if (touched) validate();
    });

    return { name, input, validate, node: el('div', { class: 'field' }, [el('label', { for: id }, label), row, note]) };
  }

  /** Form dengan validasi, keadaan sibuk, dan pesan server di dekat tombol. */
  function form({ fields, submit, busy, send, done, extra }) {
    const button = el('button', { class: 'btn btn-primary', type: 'submit' }, submit);
    const message = el('p', { class: 'form-message', role: 'status' });
    const node = el('form', { class: 'form', novalidate: true }, [...fields.map((item) => item.node), button, message, ...(extra || [])]);
    let waiting = false;

    node.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (waiting) return;
      const wrong = fields.filter((item) => !item.validate());
      if (wrong.length) {
        wrong[0].input.focus();
        return;
      }

      waiting = true;
      const values = Object.fromEntries(fields.map((item) => [item.name, item.input.value]));
      fields.forEach((item) => { item.input.readOnly = true; });
      button.setAttribute('aria-disabled', 'true');
      button.textContent = busy;
      message.classList.remove('is-bad');
      message.textContent = '';
      const slow = setTimeout(() => { message.textContent = 'Servernya sedang bangun, tunggu beberapa detik lagi.'; }, 5000);

      let answer;
      try {
        answer = await send(values);
      } catch (err) {
        answer = { ok: false };
      }

      clearTimeout(slow);
      waiting = false;
      fields.forEach((item) => { item.input.readOnly = false; });
      button.removeAttribute('aria-disabled');
      button.textContent = submit;
      message.classList.toggle('is-bad', !answer.ok);
      message.textContent = answer.ok ? '' : answer.error || 'Gagal terhubung. Coba lagi sebentar lagi.';
      if (answer.ok) {
        Supis.sound.play('coin');
        done(message);
      }
    });
    return node;
  }

  /* ---------- Akun: tamu ---------- */

  let guestMode = 'login'; // 'login' atau 'register'

  function loginForm() {
    return form({
      fields: [
        field({ name: 'email', label: 'Email', check: 'email', attrs: { type: 'email', autocomplete: 'username', inputmode: 'email', autocapitalize: 'none', spellcheck: 'false' } }),
        field({ name: 'password', label: 'Password', check: 'password', attrs: { type: 'password', autocomplete: 'current-password' } }),
      ],
      submit: 'Masuk',
      busy: 'Sedang masuk...',
      send: ({ email, password }) => account.login({ email: email.trim(), password }),
      done: greet,
    });
  }

  function registerForm() {
    return form({
      fields: [
        field({ name: 'name', label: 'Nama', check: 'name', attrs: { type: 'text', autocomplete: 'name', maxlength: 60 } }),
        field({ name: 'email', label: 'Email', check: 'email', attrs: { type: 'email', autocomplete: 'username', inputmode: 'email', autocapitalize: 'none', spellcheck: 'false' } }),
        field({ name: 'password', label: 'Password', check: 'newPassword', hint: 'Minimal 8 karakter, ada huruf dan angka.', attrs: { type: 'password', autocomplete: 'new-password' } }),
      ],
      submit: 'Buat akun',
      busy: 'Membuat akun...',
      send: ({ name, email, password }) => account.register({ name: name.trim(), email: email.trim(), password }),
      done: greet,
      extra: [
        el('p', { class: 'privacy' }, 'Nama, email, dan password yang sudah diacak (hash) disimpan di Google Sheet milik pengelola situs. Jangan pakai password dari akun lain yang penting.'),
      ],
    });
  }

  function guestView() {
    if (!account.enabled) {
      return [
        el('h2', {}, 'Login belum aktif'),
        el('p', {}, 'Pengelola situs ini belum menyalakan login. Kamu tetap bisa main semua game, dan riwayat serta rekormu tersimpan di browser ini.'),
        el('p', { class: 'to-history' }, el('a', { class: 'btn', href: '#riwayat' }, 'Lihat riwayat')),
      ];
    }

    const box = el('div', { class: 'form-box' });
    const tabs = [['login', 'Masuk'], ['register', 'Daftar']].map(([id, label]) => {
      const tab = el('button', { type: 'button', role: 'tab', id: 'tab-' + id, 'aria-controls': 'form-panel' }, label);
      tab.addEventListener('click', () => choose(id));
      return { id, tab };
    });
    const panel = el('div', { role: 'tabpanel', id: 'form-panel' });

    function choose(id) {
      guestMode = id;
      for (const item of tabs) {
        item.tab.setAttribute('aria-selected', String(item.id === id));
        item.tab.tabIndex = item.id === id ? 0 : -1;
      }
      panel.setAttribute('aria-labelledby', 'tab-' + id);
      panel.replaceChildren(id === 'login' ? loginForm() : registerForm());
    }

    const tablist = el('div', { class: 'form-tabs', role: 'tablist', 'aria-label': 'Masuk atau daftar' }, tabs.map((item) => item.tab));
    tablist.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      choose(guestMode === 'login' ? 'register' : 'login');
      tabs.find((item) => item.id === guestMode).tab.focus();
    });
    choose(guestMode);
    box.append(tablist, panel);
    return [
      el('p', { class: 'account-intro' }, 'Dengan akun, riwayat dan rekormu ikut ke perangkat lain. Tanpa akun juga bisa, semuanya tersimpan di browser ini.'),
      box,
    ];
  }

  /** Setelah masuk, form hilang. Pindahkan fokus ke sapaan supaya pembaca layar tahu hasilnya. */
  function greet() {
    renderAccount();
    const title = accountBox.querySelector('h2');
    if (title) title.focus();
  }

  /* ---------- Akun: sudah masuk ---------- */

  function syncText() {
    const waiting = account.pending ? ui.number(account.pending) + ' ronde belum terkirim' : '';
    if (account.status === 'syncing') return 'Sedang menyamakan riwayat...';
    if (account.status === 'offline') return 'Server belum bisa dihubungi. ' + (waiting ? waiting + ', nanti dicoba lagi otomatis.' : 'Riwayat di sini mungkin belum yang terbaru.');
    return waiting ? waiting + '.' : 'Riwayat sudah tersimpan di akunmu.';
  }

  /** Tombol untuk aksi yang butuh server: berganti teks selama menunggu, dan error tampil di bawahnya. */
  function serverButton(label, busy, action) {
    const button = el('button', { class: 'btn', type: 'button' }, label);
    const message = el('p', { class: 'form-message is-bad', role: 'status' });
    button.addEventListener('click', async () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      button.setAttribute('aria-disabled', 'true');
      button.textContent = busy;
      message.textContent = '';
      let answer;
      try {
        answer = await action();
      } catch (err) {
        answer = { ok: false };
      }
      button.removeAttribute('aria-disabled');
      button.textContent = label;
      if (answer && !answer.ok) message.textContent = answer.error || 'Gagal terhubung. Coba lagi sebentar lagi.';
    });
    return { button, message };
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
      await account.logout();
      guestMode = 'login';
      renderAccount();
      accountBox.focus();
    });
    return button;
  }

  let live = {}; // bagian tampilan akun yang berubah tanpa membangun ulang form

  function memberView() {
    const sync = serverButton('Perbarui', 'Memperbarui...', () => account.refresh());
    const importer = serverButton('Pindahkan ke akun', 'Memindahkan...', () => account.importGuest());
    live = {
      user: account.user.id,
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
        el('h2', { tabindex: '-1' }, 'Halo, ' + account.user.name),
        el('p', { class: 'profile-email' }, account.user.email),
      ]),
      el('div', { class: 'sync' }, [live.syncLine, sync.button, sync.message]),
      live.offer,
      password,
      logoutButton(),
    ];
  }

  function updateMember() {
    live.syncLine.textContent = syncText();
    live.offer.hidden = !account.guestCount;
    if (account.guestCount) live.offerText.textContent = 'Ada ' + ui.number(account.guestCount) + ' ronde yang kamu mainkan di browser ini sebelum masuk. Mau dipindahkan ke akun?';
  }

  let shown = null; // siapa yang sedang tampil, supaya form yang sedang diisi tidak terhapus

  function renderAccount() {
    const who = account.user ? account.user.id : 'guest';
    if (shown !== who) {
      shown = who;
      accountBox.replaceChildren(...(account.user ? memberView() : guestView()));
    }
    if (account.user) updateMember();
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

  const filterSelect = el('select', { id: 'filter' }, [el('option', { value: '' }, 'Semua game'), ...games.map((game) => el('option', { value: game.id }, game.title))]);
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

  function round(entry) {
    const score = ui.score(entry);
    const mode = ui.mode(entry);
    return el('li', { class: 'round', tabindex: '-1' }, [
      el('span', { class: 'swatch', 'data-game': entry.game }),
      el('div', { class: 'round-main' }, [
        el('b', {}, ui.title(entry.game) + (mode ? ' ' + mode : '')),
        el('span', { class: 'round-meta' }, [el('span', { class: 'round-result', 'data-result': entry.result }, ui.result(entry)), ', ' + ui.duration(entry.seconds)]),
      ]),
      el('div', { class: 'round-score' }, score ? [el('span', { class: 'round-meta' }, score.label), el('b', {}, score.value)] : []),
      el('time', { class: 'round-time', datetime: String(entry.at) }, ui.clock(entry.at)),
    ]);
  }

  function emptyState() {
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
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) render();
  });
})();
