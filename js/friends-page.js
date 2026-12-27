/* Halaman Teman: ID pemain, cari teman, permintaan, daftar teman, dan peringkat.
   Datanya dari Supis.social (js/social.js), potongan tampilannya dari js/social-ui.js. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, social, sound, ui, games } = Supis;
  const at = (id) => document.getElementById(id);
  const notice = at('friends-notice');
  const user = Supis.account && Supis.account.user;
  if (!user || !social || !Supis.socialUi) {
    notice.replaceChildren(el('p', { class: 'notice' }, 'Fitur teman butuh login, dan login belum aktif di sini.'));
    return;
  }
  const { avatar, lamp, sorted, swap, openDialog, UNSUPPORTED, FAILED } = Supis.socialUi;
  const ID = /^SP[0-9A-HJKMNP-TV-Z]{6}$/;

  const hidden = (text) => el('span', { class: 'visually-hidden' }, text);

  /* ---------- Kartu pemain ---------- */

  const myId = () => (social.me && social.me.id) || social.idOf(user.id);
  const myLink = () => new URL('teman.html?id=' + myId(), location.href).href;

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      const box = el('textarea', { class: 'visually-hidden', readonly: true });
      box.value = text;
      document.body.append(box);
      box.select();
      let done = false;
      try {
        done = document.execCommand('copy');
      } catch (error) {
        /* done tetap false */
      }
      box.remove();
      return done;
    }
  }

  function drawPass() {
    const id = myId();
    const card = at('my-id');
    if (!id || card.dataset.id === id) return;
    card.dataset.id = id;
    const HINT = 'Kirim ID ini ke temanmu, ya.';
    const status = el('p', { class: 'pass-status', role: 'status' }, HINT);
    let timer = 0;
    const say = (text) => {
      status.textContent = text;
      clearTimeout(timer);
      timer = setTimeout(() => { status.textContent = HINT; }, 4000);
    };
    const copyButton = el('button', { class: 'btn btn-primary', type: 'button', 'data-key': 'copy' }, 'Salin ID');
    copyButton.addEventListener('click', async () => {
      const done = await copy(id);
      if (done) sound.play('coin');
      say(done ? 'ID tersalin. Kirim ke temanmu!' : 'Belum bisa menyalin. Blok ID-nya lalu salin sendiri.');
    });
    const canShare = typeof navigator.share === 'function';
    const share = el('button', { class: 'btn', type: 'button', 'data-key': 'share' }, canShare ? 'Bagikan' : 'Salin link');
    share.addEventListener('click', async () => {
      if (canShare) {
        try {
          await navigator.share({ title: 'SUPIS GAME', text: 'Main bareng aku di SUPIS GAME! ID-ku ' + id + '.', url: myLink() });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return; // pemain menutup menu bagikan
        }
      }
      const done = await copy(myLink());
      say(done ? 'Link tersalin. Temanmu tinggal membukanya.' : 'Belum bisa menyalin link.');
    });
    card.replaceChildren(
      el('h2', {}, 'ID-mu'),
      el('p', { class: 'pass-id' }, [hidden(id), el('span', { class: 'pass-letters', 'aria-hidden': 'true' }, [...id].map((letter) => el('span', {}, letter)))]),
      el('div', { class: 'pass-actions' }, [copyButton, share]),
      status
    );
    card.hidden = false;
  }

  /* ---------- Aksi ke server ----------
     busy dan errors memakai kunci yang sama dengan data-key tombolnya. */

  const busy = new Set();
  const errors = new Map();

  async function act(key, run, name) {
    if (busy.has(key)) return null;
    busy.add(key);
    errors.delete(key);
    draw();
    let answer = await run();
    if (!answer) answer = { ok: false };
    busy.delete(key);
    if (!answer.ok) {
      errors.set(key, answer.error || FAILED);
      sound.play('error');
    } else sound.play(name || 'click');
    draw();
    return answer;
  }

  /** Tombol yang berganti teks selama menunggu server. */
  function action({ key, label, wait, about, primary, run }) {
    const waiting = busy.has(key);
    const button = el('button', { class: 'btn' + (primary ? ' btn-primary' : ''), type: 'button', 'data-key': key, 'aria-disabled': waiting && 'true' }, waiting ? wait || 'Tunggu...' : label);
    if (about) button.append(hidden(' ' + about));
    button.addEventListener('click', run);
    return button;
  }

  /** Hapus teman atau batalkan permintaan. Hasil pencarian yang masih tampil ikut memakai keadaan baru. */
  async function drop(id) {
    const answer = await social.remove(id);
    if (answer && answer.ok) for (const player of results || []) if (player.id === id) Object.assign(player, { relation: 'none', fresh: false });
    return answer;
  }

  const errorLine = (...keys) => {
    const key = keys.find((item) => errors.has(item));
    return key ? el('p', { class: 'row-error', role: 'alert' }, errors.get(key)) : '';
  };

  const who = (player, extra) => el('div', { class: 'who' }, [el('b', {}, player.name), extra || el('span', { class: 'who-id' }, player.id)]);

  /** Tombol terima dan tolak untuk permintaan yang masuk. */
  const answers = (player) => [
    action({ key: 'yes:' + player.id, label: 'Terima', about: player.name, primary: true, run: () => act('yes:' + player.id, () => social.answer(player.id, true), 'levelup') }),
    action({ key: 'no:' + player.id, label: 'Tolak', about: player.name, run: () => act('no:' + player.id, () => social.answer(player.id, false)) }),
  ];

  /* ---------- Permintaan ---------- */

  function drawRequests() {
    const box = at('requests');
    const incoming = social.incoming || [];
    const outgoing = social.outgoing || [];
    box.hidden = !incoming.length && !outgoing.length;
    swap(box, [
      el('h2', { id: 'requests-title' }, 'Permintaan teman'),
      incoming.length > 0 && el('ul', { class: 'people', 'data-list': 'incoming' }, incoming.map((player) => el('li', { class: 'person is-new' }, [
        avatar(player), who(player), el('div', { class: 'person-actions' }, answers(player)), errorLine('yes:' + player.id, 'no:' + player.id),
      ]))),
      outgoing.length > 0 && el('ul', { class: 'people', 'data-list': 'outgoing' }, outgoing.map((player) => el('li', { class: 'person is-line' }, [
        avatar(player),
        who(player, el('span', { class: 'who-id' }, 'Menunggu dia menerima')),
        el('div', { class: 'person-actions' }, action({ key: 'undo:' + player.id, label: 'Batalkan', about: 'permintaan ke ' + player.name, run: () => act('undo:' + player.id, () => drop(player.id)) })),
        errorLine('undo:' + player.id),
      ]))),
    ]);
  }

  /* ---------- Cari ---------- */

  const query = el('input', { id: 'find-input', type: 'search', maxlength: 40, autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'search', 'aria-describedby': 'find-note' });
  const findButton = el('button', { class: 'btn btn-primary', type: 'submit' }, 'Cari');
  const findNote = el('p', { class: 'field-note', id: 'find-note', role: 'status' });
  const found = el('div', {});
  let results = null;
  let search = 0;

  function sayFind(text, bad) {
    findNote.textContent = text;
    findNote.classList.toggle('is-bad', Boolean(bad));
  }

  async function find(text) {
    // Link undangan utuh yang ditempel juga boleh.
    const link = /[?&]id=(SP[0-9a-z]{6})/i.exec(text);
    let q = link ? link[1] : text.trim();
    if (/^sp[0-9a-z]{6}$/i.test(q) && ID.test(q.toUpperCase())) q = q.toUpperCase();
    if (q.length < 3) {
      sayFind(q ? 'Tulis minimal 3 huruf.' : 'Tulis ID atau nama temanmu dulu.', true);
      query.setAttribute('aria-invalid', 'true');
      query.focus();
      return;
    }
    query.removeAttribute('aria-invalid');
    const turn = (search += 1);
    results = null;
    drawFound();
    sayFind('Mencari...');
    findButton.setAttribute('aria-disabled', 'true');
    const answer = await social.find(q);
    if (turn !== search) return;
    findButton.removeAttribute('aria-disabled');
    if (!answer.ok) {
      sayFind(answer.error || FAILED, true);
      return;
    }
    results = answer.players || [];
    sayFind(results.length ? results.length + ' pemain ketemu.' : 'Tidak ada yang cocok dengan "' + q + '". Cek lagi ID atau ejaan namanya.');
    drawFound();
  }

  /** Hubungan terbaru: daftar teman lebih baru daripada hasil pencarian. */
  function relation(player) {
    const has = (list) => (list || []).some((item) => item.id === player.id);
    if (player.relation === 'self' || player.id === myId()) return 'self';
    if (has(social.friends)) return 'friend';
    if (has(social.incoming)) return 'incoming';
    if (has(social.outgoing)) return 'outgoing';
    return social.me && !player.fresh ? 'none' : player.relation;
  }

  function resultRow(player) {
    const kind = relation(player);
    const key = 'add:' + player.id;
    const does = {
      none: () => [action({ key, label: 'Tambah', wait: 'Mengirim...', about: player.name, primary: true, run: async () => {
        const answer = await act(key, () => social.add(player.id), 'coin');
        if (!answer || !answer.ok) return;
        Object.assign(player, { relation: answer.relation || 'outgoing', fresh: true });
        sayFind(player.relation === 'friend' ? 'Kamu dan ' + player.name + ' sekarang berteman!' : 'Permintaan terkirim ke ' + player.name + '.');
        drawFound();
      } })],
      incoming: () => answers(player),
      outgoing: () => el('span', { class: 'tag' }, 'Menunggu'),
      friend: () => el('span', { class: 'tag' }, 'Sudah berteman'),
      self: () => el('span', { class: 'tag' }, 'Ini kamu'),
    }[kind];
    return el('li', { class: 'person' + (kind === 'incoming' ? '' : ' is-line'), 'data-relation': kind }, [
      avatar(player),
      who(player),
      el('div', { class: 'person-actions' }, does ? does() : ''),
      errorLine(key, 'yes:' + player.id, 'no:' + player.id),
    ]);
  }

  const drawFound = () => swap(found, results && results.length ? [el('ul', { class: 'people', 'data-list': 'found' }, results.map(resultRow))] : []);

  const form = el('form', { class: 'find-form', role: 'search', novalidate: true }, [query, findButton]);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (findButton.getAttribute('aria-disabled') !== 'true') find(query.value);
  });
  at('find').append(
    el('h2', { id: 'find-title' }, 'Tambah teman'),
    el('label', { for: 'find-input' }, 'ID atau nama pemain'),
    form,
    findNote,
    found
  );

  /* ---------- Daftar teman ---------- */

  let loading = !social.me;
  let removing = ''; // id teman yang menunggu konfirmasi hapus

  function versus({ win = 0, lose = 0, draw: even = 0 }) {
    if (!win && !lose && !even) return el('p', { class: 'versus is-empty' }, 'Belum pernah battle');
    return el('dl', { class: 'versus' }, [['Menang', win], ['Kalah', lose], ['Seri', even]].map(([label, value]) => el('div', {}, [el('dt', {}, label), el('dd', {}, String(value))])));
  }

  function friendRow(friend) {
    const { id, name } = friend;
    const unread = social.unread(id);
    const focusOn = (key) => {
      const next = at('friend-list').querySelector('[data-key="' + key + '"]');
      if (next) next.focus();
    };
    const buttons = removing === id
      ? [
          el('p', { class: 'person-ask' }, 'Hapus ' + name + ' dari teman?'),
          action({ key: 'sure:' + id, label: 'Ya, hapus', wait: 'Menghapus...', run: async () => {
            const answer = await act('sure:' + id, () => drop(id));
            if (!answer || !answer.ok) return;
            removing = '';
            draw();
            at('friend-list').focus({ preventScroll: true });
          } }),
          action({ key: 'keep:' + id, label: 'Batal', run: () => {
            removing = '';
            errors.delete('sure:' + id);
            draw();
            focusOn('remove:' + id);
          } }),
        ]
      : [
          action({ key: 'duel:' + id, label: 'Tantang', about: name, primary: true, run: () => chooseGame(friend) }),
          (() => {
            const button = action({ key: 'chat:' + id, label: 'Chat', about: name + (unread ? ', ada pesan baru' : ''), run: () => Supis.chat.open(friend) });
            if (unread) button.append(el('span', { class: 'news-dot', 'aria-hidden': 'true' }, 'Baru'));
            return button;
          })(),
          (() => {
            const button = action({ key: 'remove:' + id, label: 'Hapus', about: name, run: () => {
              removing = id;
              draw();
              focusOn('keep:' + id);
            } });
            button.className = 'btn-link person-remove';
            return button;
          })(),
        ];
    return el('li', { class: 'person friend', 'data-id': id, 'data-asking': removing === id && 'true' }, [
      avatar(friend),
      who(friend, el('span', { class: 'who-line' }, [lamp(friend.online), el('span', { class: 'who-id' }, id)])),
      versus(friend),
      el('div', { class: 'person-actions' }, buttons),
      errorLine('sure:' + id),
    ]);
  }

  function drawFriends() {
    const friends = sorted(social.friends);
    const online = friends.filter((friend) => friend.online).length;
    let content;
    if (friends.length) content = el('ul', { class: 'people', 'data-list': 'friends' }, friends.map(friendRow));
    else if (loading) content = el('p', { class: 'people-empty', role: 'status' }, 'Memuat daftar teman...');
    else if (problem) content = el('p', { class: 'people-empty' }, 'Daftar temanmu belum bisa dimuat.');
    else {
      content = el('div', { class: 'people-empty' }, [
        el('p', {}, 'Belum ada siapa-siapa di sini. Kirim ID-mu ke teman, atau cari ID mereka di atas.'),
        action({ key: 'invite', label: 'Salin link undangan', run: async (event) => {
          const button = event.currentTarget;
          if (await copy(myLink())) button.textContent = 'Link tersalin!';
        } }),
      ]);
    }
    swap(at('friend-list'), [
      el('div', { class: 'block-head' }, [el('h2', { id: 'friend-title' }, 'Temanmu'), friends.length > 0 && el('p', {}, friends.length + ' teman, ' + online + ' online')].filter(Boolean)),
      content,
    ]);
  }

  /* ---------- Tantang: pilih game ---------- */

  function chooseGame(friend) {
    sound.play('click');
    const { body } = openDialog({ title: 'Tantang ' + friend.name, name: 'game', closed: () => {} });
    for (const direct of [true, false]) {
      const list = games.filter((game) => Boolean(game.duel) === direct);
      body.append(
        el('h3', { class: 'pick-about' }, direct ? 'Duel 1 lawan 1' : 'Lomba skor'),
        el('ul', { class: 'game-grid' }, list.map((game) => el('li', { 'data-game': game.id }, el('a', { href: 'games/' + game.id + '.html?lawan=' + encodeURIComponent(friend.id) }, [ui.gameIcon(game.id), el('span', {}, game.title)]))))
      );
    }
  }

  /* ---------- Peringkat ---------- */

  const boards = [{ key: 'battle', title: 'Menang battle', format: 'win' }];
  for (const game of games) {
    for (const item of game.scores) boards.push({ key: item.key, title: game.title + (game.scores.length > 1 ? ' ' + item.label : ''), format: item.format, game });
  }

  const select = el('select', { id: 'rank-game' }, boards.map((item) => el('option', { value: item.key }, item.title)));
  const rankBody = el('div', { class: 'rank-body' });
  const cache = new Map(); // kunci -> { answer, at }
  let rankTurn = 0;

  // Awalnya game yang terakhir dimainkan, karena di situ pemain paling mungkin menemukan namanya.
  const last = Supis.account.history().find((entry) => boards.some((item) => item.game && item.game.id === entry.game));
  if (last) {
    const own = boards.filter((item) => item.game && item.game.id === last.game);
    select.value = (own.find((item) => item.key.endsWith('-' + last.mode)) || own[0]).key;
  }

  const amount = (board, score) => (board.format === 'time' ? Supis.formatTime(score) : ui.number(score));

  function rankRow(board, { rank, name, score, mine }) {
    return el('tr', { 'data-mine': mine && 'true' }, [
      el('td', { class: 'rank-place' }, String(rank)),
      el('th', { scope: 'row' }, [el('span', { class: 'rank-name' }, name), mine ? el('span', { class: 'rank-you' }, 'Kamu') : '']),
      el('td', { class: 'rank-score' }, amount(board, score)),
    ]);
  }

  function drawRank(board, answer) {
    const rows = answer.rows || [];
    const { me } = answer;
    const play = board.game && el('a', { class: 'btn', href: 'games/' + board.game.id + '.html' }, 'Main ' + board.game.title);
    if (!rows.length) {
      rankBody.replaceChildren(el('div', { class: 'rank-empty' }, [
        el('p', {}, board.game ? 'Papannya masih kosong. Jadi yang pertama!' : 'Belum ada yang menang battle. Tantang temanmu dan jadi yang pertama!'),
        play || '',
      ]));
      return;
    }
    const listed = rows.some((row) => row.mine);
    const body = el('tbody', {}, rows.map((row, index) => rankRow(board, Object.assign({ rank: index + 1 }, row))));
    if (me && !listed) {
      body.append(el('tr', { class: 'rank-gap', 'aria-hidden': 'true' }, el('td', { colspan: 3 }, '· · ·')), rankRow(board, { rank: me.rank, name: (social.me && social.me.name) || user.name, score: me.score, mine: true }));
    }
    rankBody.replaceChildren(
      el('table', {}, [
        el('caption', { class: 'visually-hidden' }, '20 teratas ' + board.title),
        el('thead', {}, el('tr', {}, [el('th', { scope: 'col' }, 'No'), el('th', { scope: 'col' }, 'Pemain'), el('th', { scope: 'col' }, { time: 'Waktu', win: 'Menang' }[board.format] || 'Skor')])),
        body,
      ]),
      me || listed ? '' : el('div', { class: 'rank-empty' }, [el('p', {}, board.game ? 'Namamu belum ada. Main dulu satu ronde.' : 'Namamu belum ada. Menangkan satu battle dulu.'), play || ''])
    );
  }

  async function loadRank() {
    const board = boards.find((item) => item.key === select.value);
    const turn = (rankTurn += 1);
    const kept = cache.get(board.key);
    if (kept && Date.now() - kept.at < 60000) {
      drawRank(board, kept.answer);
      return;
    }
    rankBody.replaceChildren(el('p', { class: 'rank-empty', role: 'status' }, 'Memuat peringkat...'));
    const answer = await social.leaderboard(board.key);
    if (turn !== rankTurn) return;
    if (answer.ok) {
      cache.set(board.key, { answer, at: Date.now() });
      drawRank(board, answer);
      return;
    }
    const retry = el('button', { class: 'btn', type: 'button' }, 'Coba lagi');
    retry.addEventListener('click', loadRank);
    rankBody.replaceChildren(el('div', { class: 'rank-empty' }, [el('p', { role: 'alert' }, answer.error || 'Peringkat belum bisa dimuat.'), retry]));
  }

  select.addEventListener('change', () => {
    sound.play('click');
    loadRank();
  });
  at('rank').append(
    el('div', { class: 'rank-head' }, [el('h2', { id: 'rank-title' }, 'Peringkat'), el('div', { class: 'filter' }, [el('label', { class: 'visually-hidden', for: 'rank-game' }, 'Pilih papan peringkat'), select])]),
    rankBody
  );

  /* ---------- Keadaan halaman ---------- */

  let problem = '';
  let ranked = false;
  let drawn = '';

  function drawNotice() {
    const off = social.supported === false;
    const lines = off ? [UNSUPPORTED, 'ID-mu sudah bisa dibagikan dari sekarang.'] : problem ? [problem] : [];
    const text = lines.join(' ');
    if (notice.dataset.text === text) return;
    notice.dataset.text = text;
    const retry = el('button', { class: 'btn', type: 'button' }, 'Coba lagi');
    // Server lama baru ditanya lagi oleh js/social.js setelah halamannya dimuat ulang.
    retry.addEventListener('click', () => (off ? location.reload() : load()));
    notice.replaceChildren(...(text ? [el('div', { class: 'notice friends-notice', role: 'status' }, [...lines.map((line) => el('p', {}, line)), retry])] : []));
  }

  /** Dipanggil tiap ada kabar. Bagian yang isinya sama tidak digambar ulang, supaya klik dan fokus tidak terputus. */
  function draw() {
    drawPass();
    drawNotice();
    at('friends-main').hidden = social.supported === false;
    if (social.supported === false) return;
    const friends = social.friends || [];
    const state = JSON.stringify([
      social.me, friends, friends.map((friend) => social.unread(friend.id)), social.incoming, social.outgoing,
      [...busy], [...errors], removing, loading, problem,
    ]);
    if (state === drawn) return;
    drawn = state;
    drawRequests();
    drawFound();
    drawFriends();
  }

  async function load() {
    loading = true;
    problem = '';
    draw();
    const answer = await social.refresh();
    loading = false;
    if (!answer.ok && social.supported !== false) {
      problem = navigator.onLine === false ? 'Kamu sedang offline. Daftar teman dan peringkat muncul lagi setelah internet nyambung.' : answer.error || 'Server tidak bisa dihubungi.';
    }
    draw();
    if (answer.ok && !ranked) {
      ranked = true;
      loadRank();
    } else if (!ranked && social.supported !== false) {
      rankBody.replaceChildren(el('p', { class: 'rank-empty' }, 'Peringkat belum bisa dimuat.'));
    }
  }

  document.addEventListener('supis:social', draw);
  window.addEventListener('online', load);

  /** Kode dari link undangan (?id=SP...), disimpan sebelum gerbang login oleh skrip kecil di teman.html. */
  function invitedId() {
    let id = new URLSearchParams(location.search).get('id') || '';
    try {
      id = id || sessionStorage.getItem('supis:invited') || '';
      sessionStorage.removeItem('supis:invited');
    } catch (err) {
      /* cukup dari alamatnya */
    }
    return id.trim().toUpperCase();
  }

  const invited = invitedId();
  load().then(() => {
    if (!ID.test(invited) || social.supported === false) return;
    query.value = invited;
    find(invited);
  });
})();
