/* Hadiah: peti harian, misi, roda, level pemain, dan prestasi. Kontraknya ada di docs/HADIAH.md.
   Semuanya dihitung dari riwayat dan simpanan yang sudah ada, jadi game tidak perlu diubah.
   Mengambil hadiah berarti menambah satu entri riwayat lewat Supis.account.rewards.claim, dan kunci hadiah yang sama
   hanya diterima sekali, di perangkat mana pun.

   Bagian tampilan: loket di #rewards (beranda), galeri di #prestasi (akun), dan kabar kecil di semua halaman. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { account, store } = Supis;
  if (Supis.bot || !account || !account.rewards) return;

  /* ---------- Aturan ---------- */

  const FROM = '20261225'; // server menolak hadiah bertanggal sebelum ini
  const DAILY = [10, 15, 20, 25, 30, 40, 50];
  const MISSION_GOLD = [15, 25, 40];
  const LOOK_BACK = 7; // misi yang sudah selesai tapi belum diambil masih diberikan selama ini
  // Lebar potongan (dalam persen) sama dengan peluangnya. Jumlahnya harus 100.
  const WHEEL = [
    { gold: 5, share: 20 }, { gold: 40, share: 8 }, { gold: 10, share: 22 }, { gold: 100, share: 3 },
    { gold: 15, share: 18 }, { gold: 60, share: 4 }, { gold: 20, share: 14 }, { gold: 25, share: 11 },
  ];
  const TITLES = [[1, 'Pendatang Baru'], [5, 'Penjelajah'], [10, 'Jagoan'], [18, 'Ksatria Arcade'], [28, 'Juara'], [40, 'Legenda'], [60, 'Raja Arcade']];

  /* ---------- Tanggal lokal: 'yyyymmdd' ---------- */

  function dayOf(value) {
    const date = new Date(value);
    return isNaN(date) ? '' : date.getFullYear() + String(date.getMonth() + 1).padStart(2, '0') + String(date.getDate()).padStart(2, '0');
  }

  const today = () => dayOf(Date.now());
  const move = (day, days) => dayOf(new Date(Number(day.slice(0, 4)), Number(day.slice(4, 6)) - 1, Number(day.slice(6)) + days, 12));

  /** Acak yang selalu sama untuk akun, hari, dan keperluan yang sama. */
  function luck(day, use) {
    let hash = 2166136261;
    for (const letter of account.profile + '|' + day + '|' + use) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
    const random = Supis.randomFrom(hash);
    random(); // angka pertama dari benih yang berdekatan masih mirip
    return random;
  }

  /* ---------- Hadiah harian ---------- */

  function runBefore(keys, day) {
    let count = 0;
    while (keys.has('har-' + move(day, -count - 1))) count += 1;
    return count;
  }

  function daily(keys = account.rewards.keys(), day = today()) {
    const key = 'har-' + day;
    const step = runBefore(keys, day) % DAILY.length;
    return { key, step, day: step + 1, gold: DAILY[step], done: keys.has(key) };
  }

  function longestRun(keys) {
    let best = 0;
    for (const key of keys) {
      if (!key.startsWith('har-') || keys.has('har-' + move(key.slice(4), -1))) continue;
      let count = 1;
      while (keys.has('har-' + move(key.slice(4), count))) count += 1;
      best = Math.max(best, count);
    }
    return best;
  }

  /* ---------- Misi ---------- */

  const sumOf = (list, fn) => list.reduce((sum, item) => sum + fn(item), 0);
  const starsIn = (entry) => Number((/^lv[1-9]\d?-s([1-3])$/.exec(entry.mode) || [])[1] || 0);

  const KINDS = {
    rounds: { text: (n) => 'Selesaikan ' + n + ' ronde', value: (list) => list.length },
    games: { text: (n) => 'Main ' + n + ' game berbeda', value: (list) => new Set(list.map((entry) => entry.game)).size },
    minutes: { text: (n) => 'Bermain selama ' + n + ' menit', value: (list) => Math.floor(sumOf(list, (entry) => entry.seconds || 0) / 60) },
    gold: { text: (n) => 'Kumpulkan ' + n + ' gold dari bermain', value: (list) => sumOf(list, Supis.goldFor) },
    wins: { text: (n) => 'Menangkan ' + n + ' ronde', value: (list) => list.filter((entry) => entry.result === 'win').length },
    single: { text: (n) => 'Raih ' + n + ' gold dalam satu ronde', value: (list) => Math.max(0, ...list.map(Supis.goldFor)) },
    perfect: { text: (n) => 'Raih 3 bintang ' + n + ' kali', value: (list) => list.filter((entry) => starsIn(entry) === 3).length },
    visit: { text: (n, game) => 'Selesaikan ' + n + ' ronde ' + game.title, value: (list, game) => list.filter((entry) => entry.game === game.id).length },
    harvest: { text: (n, game) => 'Kumpulkan ' + n + ' gold dari ' + game.title, value: (list, game) => sumOf(list.filter((entry) => entry.game === game.id), Supis.goldFor) },
  };
  const POOL = [
    [['rounds', 3], ['games', 2], ['minutes', 5], ['gold', 15]],
    [['rounds', 6], ['games', 3], ['minutes', 10], ['gold', 40], ['wins', 3], ['visit', 2]],
    [['gold', 80], ['games', 5], ['minutes', 20], ['single', 20], ['perfect', 2], ['harvest', 25]],
  ];

  function roundsOn(day, history = account.history()) {
    return history.filter((entry) => entry.game !== 'hadiah' && dayOf(entry.at) === day);
  }

  /** Tiga misi satu hari. Pilihannya tetap untuk akun dan tanggal yang sama. */
  function missions(day = today(), keys = account.rewards.keys(), history) {
    const random = luck(day, 'misi');
    const games = Supis.games.filter((game) => !game.draft && game.gold && game.gold.max >= 30);
    const rounds = roundsOn(day, history);
    const used = [];
    return POOL.map((pool, index) => {
      const options = pool.filter(([kind]) => !used.includes(kind));
      const [kind, need] = options[Math.floor(random() * options.length)];
      const pick = random();
      const game = kind === 'visit' || kind === 'harvest' ? games[Math.floor(pick * games.length)] : null;
      used.push(kind);
      const value = Math.min(need, KINDS[kind].value(rounds, game));
      const key = 'mi' + (index + 1) + '-' + day;
      return { key, kind, need, value, game, gold: MISSION_GOLD[index], text: KINDS[kind].text(need, game), complete: value >= need, done: keys.has(key) };
    });
  }

  /* ---------- Roda ---------- */

  /** Hasil hari ini. turn: letak jarum di roda, 0 sampai 1 searah jarum jam dari atas. */
  function wheel(keys = account.rewards.keys(), day = today()) {
    const point = luck(day, 'roda')() * 100;
    let start = 0;
    let index = 0;
    while (index < WHEEL.length - 1 && point >= start + WHEEL[index].share) {
      start += WHEEL[index].share;
      index += 1;
    }
    const { gold, share } = WHEEL[index];
    const turn = Math.min(start + share - 0.5, Math.max(start + 0.5, point)) / 100; // jarum tidak berhenti tepat di garis
    const key = 'rod-' + day;
    return { key, gold, index, turn, done: keys.has(key) };
  }

  /* ---------- Angka pemain, level, dan prestasi ---------- */

  function numbers(keys = account.rewards.keys()) {
    const total = account.summary();
    const played = Object.values(total.games);
    const levels = Supis.games.filter((game) => game.levels).map((game) => account.progress(game.id));
    const items = Object.values((store.get('wallet:' + account.profile, null) || {}).items || {});
    const wins = sumOf(played, (game) => game.wins || 0);
    const stars = sumOf(levels, (item) => item.stars);
    const xp = total.plays * 10 + Math.floor(total.seconds / 60) * 2 + wins * 5 + stars * 10;
    return {
      plays: total.plays,
      minutes: Math.floor(total.seconds / 60),
      games: played.filter((game) => game.plays > 0).length,
      wins,
      stars,
      deepest: Math.max(0, ...levels.map((item) => item.cleared)),
      perfect: sumOf(levels, (item) => Object.values(item.best).filter((count) => count === 3).length),
      records: Supis.games.filter((game) => game.scores.some((item) => Supis.scores.best(item.key) !== null)).length,
      skins: items.length,
      royal: items.filter((item) => item.price >= 250).length,
      gold: account.gold,
      run: longestRun(keys),
      sudoku: Supis.scores.best('sudoku-hard') === null ? 0 : 1,
      streak: Supis.scores.best('tictactoe') || 0,
      xp,
      level: levelOf(xp).level,
    };
  }

  const xpFor = (level) => 40 * level * (level - 1); // XP saat level itu dimulai

  function levelOf(xp) {
    const level = Math.floor((1 + Math.sqrt(1 + xp / 10)) / 2);
    const from = xpFor(level);
    return { level, xp, into: xp - from, size: xpFor(level + 1) - from, title: TITLES.filter(([start]) => level >= start).pop()[1] };
  }

  /* Kode 8 huruf adalah kuncinya di server. Jangan pernah diganti atau dipakai ulang untuk prestasi lain,
     karena yang sudah diambil dikenali dari kode itu. Goldnya 20 sampai 100. */
  const ACHIEVEMENTS = [
    ['ronde001', 'Koin Pertama', 'Selesaikan 1 ronde', 'plays', 1, 20, 'play'],
    ['ronde010', 'Mulai Panas', 'Selesaikan 10 ronde', 'plays', 10, 20, 'play'],
    ['ronde050', 'Betah di Sini', 'Selesaikan 50 ronde', 'plays', 50, 30, 'play'],
    ['ronde100', 'Seratus Ronde', 'Selesaikan 100 ronde', 'plays', 100, 40, 'play'],
    ['ronde250', 'Langganan Tetap', 'Selesaikan 250 ronde', 'plays', 250, 50, 'play'],
    ['ronde500', 'Penghuni Arcade', 'Selesaikan 500 ronde', 'plays', 500, 70, 'play'],
    ['ronde1k0', 'Seribu Ronde', 'Selesaikan 1.000 ronde', 'plays', 1000, 100, 'play'],
    ['jenis003', 'Suka Mencoba', 'Main 3 game berbeda', 'games', 3, 20, 'levels'],
    ['jenis010', 'Keliling Aula', 'Main 10 game berbeda', 'games', 10, 30, 'levels'],
    ['jenis020', 'Tahu Semua Sudut', 'Main 20 game berbeda', 'games', 20, 50, 'levels'],
    ['jenis028', 'Kolektor Mesin', 'Main 28 game berbeda', 'games', 28, 80, 'levels'],
    ['menang01', 'Menang Perdana', 'Menangkan 1 ronde', 'wins', 1, 20, 'cup'],
    ['menang10', 'Sepuluh Kemenangan', 'Menangkan 10 ronde', 'wins', 10, 30, 'cup'],
    ['menang50', 'Susah Dikalahkan', 'Menangkan 50 ronde', 'wins', 50, 50, 'cup'],
    ['menang1h', 'Seratus Kemenangan', 'Menangkan 100 ronde', 'wins', 100, 70, 'cup'],
    ['menang3h', 'Tidak Terbendung', 'Menangkan 300 ronde', 'wins', 300, 100, 'cup'],
    ['bintang1', 'Pemetik Bintang', 'Kumpulkan 10 bintang', 'stars', 10, 20, 'star'],
    ['bintang2', 'Langit Cerah', 'Kumpulkan 50 bintang', 'stars', 50, 40, 'star'],
    ['bintang3', 'Rasi Sendiri', 'Kumpulkan 150 bintang', 'stars', 150, 60, 'star'],
    ['bintang4', 'Satu Galaksi', 'Kumpulkan 500 bintang', 'stars', 500, 100, 'star'],
    ['sempurna', 'Tanpa Cela', 'Raih 3 bintang di 10 level', 'perfect', 10, 40, 'star'],
    ['sempurn2', 'Perfeksionis', 'Raih 3 bintang di 50 level', 'perfect', 50, 80, 'star'],
    ['babak010', 'Babak Pertama', 'Tuntaskan 10 level di satu game', 'deepest', 10, 30, 'flag'],
    ['babak025', 'Setengah Jalan', 'Tuntaskan 25 level di satu game', 'deepest', 25, 60, 'flag'],
    ['babak050', 'Tamat', 'Tuntaskan 50 level di satu game', 'deepest', 50, 100, 'flag'],
    ['waktu01j', 'Sejam Lewat', 'Bermain selama 60 menit', 'minutes', 60, 20, 'clock'],
    ['waktu05j', 'Lupa Waktu', 'Bermain selama 300 menit', 'minutes', 300, 40, 'clock'],
    ['waktu10j', 'Napas Panjang', 'Bermain selama 600 menit', 'minutes', 600, 60, 'clock'],
    ['waktu50j', 'Maraton Arcade', 'Bermain selama 3.000 menit', 'minutes', 3000, 100, 'clock'],
    ['rekor005', 'Papan Nama', 'Cetak rekor di 5 game', 'records', 5, 20, 'crown'],
    ['rekor015', 'Pemburu Rekor', 'Cetak rekor di 15 game', 'records', 15, 50, 'crown'],
    ['skin0001', 'Gaya Baru', 'Beli 1 skin', 'skins', 1, 20, 'shop'],
    ['skin0005', 'Lemari Penuh', 'Beli 5 skin', 'skins', 5, 40, 'shop'],
    ['skin0015', 'Kolektor Skin', 'Beli 15 skin', 'skins', 15, 80, 'shop'],
    ['skinraja', 'Selera Raja', 'Beli skin seharga 250 gold', 'royal', 1, 50, 'crown'],
    ['gold0500', 'Kantong Berat', 'Kumpulkan total 500 gold', 'gold', 500, 20, 'gold'],
    ['gold2500', 'Peti Harta', 'Kumpulkan total 2.500 gold', 'gold', 2500, 50, 'gold'],
    ['gold10k0', 'Gudang Emas', 'Kumpulkan total 10.000 gold', 'gold', 10000, 100, 'gold'],
    ['rajin003', 'Datang Lagi', 'Buka peti harian 3 hari beruntun', 'run', 3, 20, 'flame'],
    ['rajin007', 'Seminggu Penuh', 'Buka peti harian 7 hari beruntun', 'run', 7, 40, 'flame'],
    ['rajin030', 'Sebulan Setia', 'Buka peti harian 30 hari beruntun', 'run', 30, 100, 'flame'],
    ['level005', 'Naik Pangkat', 'Capai level pemain 5', 'level', 5, 20, 'nitro'],
    ['level010', 'Nama Besar', 'Capai level pemain 10', 'level', 10, 40, 'nitro'],
    ['level025', 'Bintang Aula', 'Capai level pemain 25', 'level', 25, 80, 'nitro'],
    ['sudokuha', 'Otak Encer', 'Tuntaskan Sudoku Hard', 'sudoku', 1, 50, 'pencil'],
    ['silang05', 'Raja Silang', 'Menang Tic Tac Toe 5 kali beruntun', 'streak', 5, 40, 'close'],
  ].map(([code, name, text, stat, need, gold, icon]) => ({ key: 'pre-' + code, name, text, stat, need, gold, icon }));

  function achievements(keys = account.rewards.keys(), stats = numbers(keys)) {
    return ACHIEVEMENTS.map((item) => {
      const value = Math.min(item.need, stats[item.stat]);
      const done = keys.has(item.key);
      return Object.assign({ value, done, complete: done || value >= item.need }, item);
    });
  }

  /** Nama satu entri hadiah di riwayat. */
  function label({ id }) {
    const key = String(id).slice(-12);
    const award = ACHIEVEMENTS.find((item) => item.key === key);
    if (award) return 'Prestasi ' + award.name;
    return { har: 'Hadiah harian', mi1: 'Misi 1', mi2: 'Misi 2', mi3: 'Misi 3', rod: 'Roda keberuntungan', pre: 'Prestasi' }[key.slice(0, 3)] || 'Hadiah';
  }

  /* ---------- Mengambil ---------- */

  const ready = () => account.rewards.ready;

  /** Ambil hadiah yang memang sudah berhak. Mengembalikan goldnya, atau 0. */
  function claim(key) {
    if (!ready()) return 0;
    const keys = account.rewards.keys();
    const kind = key.slice(0, 3);
    const day = key.slice(4);
    let item = null;
    if (kind === 'har') item = daily(keys);
    else if (kind === 'rod') item = wheel(keys);
    else if (kind === 'pre') item = achievements(keys).find((award) => award.key === key && award.complete);
    else item = missions(day, keys).find((mission) => mission.key === key && mission.complete);
    return item && item.key === key && !item.done && account.rewards.claim(key, item.gold) ? item.gold : 0;
  }

  /** Misi beberapa hari terakhir yang sudah selesai tapi lupa diambil. Mengembalikan jumlah goldnya. */
  function collectMissed() {
    if (!ready()) return 0;
    const history = account.history();
    const keys = account.rewards.keys();
    let gold = 0;
    for (let back = 1; back <= LOOK_BACK; back++) {
      const day = move(today(), -back);
      if (day < FROM || !roundsOn(day, history).length) continue;
      for (const mission of missions(day, keys, history)) {
        if (mission.complete && !mission.done && account.rewards.claim(mission.key, mission.gold)) gold += mission.gold;
      }
    }
    return gold;
  }

  Supis.rewards = {
    DAILY, WHEEL, ACHIEVEMENTS,
    get ready() { return ready(); },
    today, daily, missions, wheel, achievements, numbers, levelOf, label, claim, collectMissed,
  };

  if (typeof document.createElement === 'function') show();

  /* =========================================================
     TAMPILAN
     ========================================================= */

  function show() {
    const { el, sound, ui } = Supis;
    const calm = Supis.reducedMotion;
    const base = document.body.dataset.game ? '../' : '';
    const number = (value) => Supis.formatNumber(value);
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));

    const GLYPHS = {
      cup: '<path d="M6 3h12v2h3v3a4 4 0 0 1-4 4 6 6 0 0 1-4 3v3h4v3H7v-3h4v-3a6 6 0 0 1-4-3 4 4 0 0 1-4-4V5h3zm0 4H5v1a2 2 0 0 0 1 1.700zm12 0v2.700A2 2 0 0 0 19 8V7z" fill-rule="evenodd"/>',
      star: '<path d="m12 2 3 6.700 7.300.800-5.400 4.900 1.500 7.200L12 18l-6.400 3.600 1.500-7.200L1.700 9.500 9 8.700z"/>',
      flag: '<path d="M5 2h2.500v20H5zM8.500 3.500H20l-3 4 3 4H8.500z"/>',
      clock: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1.300 4.500v5l3.700 3.700-1.800 1.800-4.500-4.500v-6z" fill-rule="evenodd"/>',
      crown: '<path d="m2 6 5 4.500L12 3l5 7.500L22 6l-2 11H4zM4 19h16v2.500H4z"/>',
      flame: '<path d="M13 1.500c1 4 6 6 6 12a7 7 0 0 1-14 0c0-3 1.500-5 3-6.500.200 2 .800 3 2 3.500C9.500 7 10.500 3.500 13 1.500z"/>',
      pencil: '<path d="M16.500 2.500 21.500 7.500 8 21l-6 1 1-6z"/>',
      close: '<path d="m5 5 14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round"/>',
    };
    const glyph = (name) => (GLYPHS[name] ? '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + GLYPHS[name] + '</svg>' : Supis.icon(name));

    /* Peti dari depan. Tutupnya terangkat ke belakang saat dibuka, dan isinya baru terlihat. */
    const CHEST =
      '<svg class="chest" viewBox="0 0 80 72" aria-hidden="true">' +
      '<path class="chest-inside" d="M9 38V25a14 14 0 0 1 14-14h34a14 14 0 0 1 14 14v13z"/>' +
      '<g class="chest-gold"><circle cx="24" cy="35" r="8"/><circle cx="56" cy="35" r="8"/><circle cx="34" cy="30" r="8.500"/><circle cx="47" cy="30" r="8.500"/><circle cx="40" cy="36" r="8.500"/></g>' +
      '<g class="chest-body"><path class="wood" d="M8 36h64v24a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z"/><path class="shade" d="M10 57h60v3a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z"/><path class="band" d="M16 36h8v29h-8zM56 36h8v29h-8z"/><path class="edge" d="M8 36h64v24a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z"/></g>' +
      '<g class="chest-lid"><path class="wood" d="M6 38V24A16 16 0 0 1 22 8h36a16 16 0 0 1 16 16v14z"/><path class="shine" d="M14 22a9 9 0 0 1 9-9h32a9 9 0 0 1 7 3.500H26A12 12 0 0 0 14 28z"/><path class="band" d="M16 9.500q3-1.500 8-1.500v30h-8zM56 8q5 0 8 1.500V38h-8z"/><path class="band" d="M6 32h68v6H6z"/><path class="edge" d="M6 38V24A16 16 0 0 1 22 8h36a16 16 0 0 1 16 16v14z"/>' +
      '<g class="chest-lock"><path d="M33 30h14v11a7 7 0 0 1-14 0z"/><path class="hole" d="M40 35a2.500 2.500 0 0 1 1.300 4.600l.700 3.400h-4l.700-3.400A2.500 2.500 0 0 1 40 35z"/></g></g></svg>';

    /* ---------- Percikan koin ---------- */

    function coins(count) {
      const wrap = el('span', { class: 'coins', 'aria-hidden': 'true' });
      if (calm) return wrap;
      for (let i = 0; i < count; i++) {
        const piece = el('i');
        const angle = -Math.PI / 2 + ((i + 0.5) / count - 0.5) * 2.6;
        const reach = 70 + ((i * 37) % 60);
        piece.style.setProperty('--x', Math.round(Math.cos(angle) * reach * 1.25) + 'px');
        piece.style.setProperty('--y', Math.round(Math.sin(angle) * reach) + 'px');
        piece.style.setProperty('--d', (i % 5) * 45 + 'ms');
        piece.style.setProperty('--s', 0.7 + ((i * 13) % 6) / 10);
        wrap.append(piece);
      }
      return wrap;
    }

    /** Beberapa koin terbang ke saldo di bilah atas, bila saldonya sedang terlihat. */
    function flyToWallet(from) {
      const goal = document.querySelector('.nav-gold');
      if (calm || !goal || !from || !from.animate) return;
      const a = from.getBoundingClientRect();
      const b = goal.getBoundingClientRect();
      if (!b.width || b.bottom < 0) return;
      const x = a.left + a.width / 2;
      const y = a.top + a.height / 2;
      for (let i = 0; i < 6; i++) {
        const piece = el('i', { class: 'coin-fly', 'aria-hidden': 'true' });
        piece.style.left = x + 'px';
        piece.style.top = y + 'px';
        document.body.append(piece);
        const dx = b.left + 18 - x;
        const dy = b.top + b.height / 2 - y;
        const side = (i - 2.5) * 26;
        const run = piece.animate([
          { transform: 'translate(0, 0) scale(0.6)', opacity: 0 },
          { transform: 'translate(' + side + 'px, -46px) scale(1.1)', opacity: 1, offset: 0.3, easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)' },
          { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.5)', opacity: 0.9 },
        ], { duration: 820, delay: i * 55, easing: 'ease-out', fill: 'both' });
        run.onfinish = run.oncancel = () => piece.remove();
      }
    }

    function countUp(node, gold) {
      if (calm) {
        node.textContent = '+' + gold;
        return;
      }
      const start = performance.now();
      const tick = (now) => {
        const part = Math.min(1, Math.max(0, (now - start) / 650));
        node.textContent = '+' + Math.round(gold * (1 - (1 - part) ** 3));
        if (part < 1) requestAnimationFrame(tick);
      };
      tick(start);
    }

    const voice = el('p', { class: 'visually-hidden', role: 'status' });
    document.body.append(voice);
    const say = (text) => { voice.textContent = text; };

    /** Panggung hadiah di atas satu bilik: sinar, percikan koin, dan jumlah goldnya. Selesai sendiri. */
    async function celebrate(box, gold, art, note) {
      const amount = el('b', { class: 'prize-gold' }, '+' + gold);
      const layer = el('div', { class: 'prize' }, [
        el('span', { class: 'prize-rays', 'aria-hidden': 'true' }),
        el('span', { class: 'prize-art', html: art }),
        coins(18),
        el('p', { class: 'prize-text' }, [amount, el('span', {}, 'gold')]),
        el('p', { class: 'prize-note' }, note),
      ]);
      box.append(layer);
      const chest = layer.querySelector('.chest');
      if (chest && !calm) {
        layer.classList.add('is-shut');
        await wait(620);
        layer.classList.remove('is-shut');
      }
      layer.classList.add('is-open');
      sound.play('gold');
      sound.buzz(20);
      countUp(amount, gold);
      say('Kamu mendapat ' + gold + ' gold. ' + note);
      flyToWallet(layer.querySelector('.prize-art'));
      await Promise.race([wait(calm ? 1600 : 2300), new Promise((done) => layer.addEventListener('click', done, { once: true }))]);
      layer.classList.add('is-leaving');
      await wait(calm ? 0 : 220);
      layer.remove();
    }

    /* ---------- Lencana level ---------- */

    function levelBadge() {
      const face = el('b', {});
      const name = el('strong', {});
      const fill = el('span', { class: 'xp-fill' });
      const bar = el('span', { class: 'xp-bar', role: 'progressbar', 'aria-label': 'XP menuju level berikutnya', 'aria-valuemin': '0' }, fill);
      const note = el('small', {});
      const node = el('div', { class: 'rank' }, [el('span', { class: 'rank-face' }, [el('small', {}, 'Level'), face]), el('div', { class: 'rank-info' }, [name, bar, note])]);
      return {
        node,
        update(stats) {
          const { level, title, into, size } = levelOf(stats.xp);
          face.textContent = level;
          name.textContent = title;
          fill.style.transform = 'scaleX(' + (into / size).toFixed(3) + ')';
          bar.setAttribute('aria-valuemax', size);
          bar.setAttribute('aria-valuenow', into);
          note.textContent = number(into) + ' / ' + number(size) + ' XP';
        },
      };
    }

    const progressBar = (value, need) => {
      const fill = el('span', {});
      fill.style.transform = 'scaleX(' + (value / need).toFixed(3) + ')';
      return el('span', { class: 'meter', 'aria-hidden': 'true' }, fill);
    };

    /** Ganti isi satu kotak tanpa menghilangkan fokus keyboard. Tombol yang sama dikenali dari data-key. */
    function swap(box, nodes) {
      const active = document.activeElement;
      const key = active && box.contains(active) ? active.dataset.key : '';
      box.replaceChildren(...nodes);
      const next = key && box.querySelector('[data-key="' + CSS.escape(key) + '"]');
      if (next) next.focus({ preventScroll: true });
    }

    const counter = document.getElementById('rewards');
    const gallery = document.getElementById('prestasi');
    if (counter) buildCounter(counter);
    if (gallery) buildGallery(gallery);
    buildNews();

    /* ---------- Loket di beranda ---------- */

    function buildCounter(root) {
      const rank = levelBadge();
      const chests = el('ol', { class: 'chests' });
      const dailyNote = el('p', { class: 'booth-note' });
      const openButton = el('button', { class: 'btn btn-primary booth-action', type: 'button', 'data-reward': 'harian' });
      const missionList = el('ul', { class: 'missions' });
      const missionNote = el('p', { class: 'booth-note' });
      const wheelNote = el('p', { class: 'booth-note' });
      const spinButton = el('button', { class: 'btn btn-primary booth-action', type: 'button', 'data-reward': 'roda' });
      const { node: wheelNode, disc, needle } = drawWheel();
      const awards = el('a', { class: 'counter-awards', href: base + 'akun.html#prestasi' });

      const booths = [
        ['harian', 'Harian', 'Peti harian', [dailyNote, chests, openButton]],
        ['misi', 'Misi', 'Misi hari ini', [missionNote, missionList]],
        ['roda', 'Roda', 'Roda keberuntungan', [wheelNode, el('div', { class: 'wheel-side' }, [wheelNote, spinButton])]],
      ].map(([id, short, title, content]) => {
        const node = el('div', { class: 'booth-box', 'data-booth': id, role: 'group', 'aria-labelledby': 'booth-' + id }, [el('h3', { id: 'booth-' + id }, title), ...content]);
        const tab = el('button', { class: 'counter-tab', type: 'button', 'data-tab': id }, [short, el('span', { class: 'tab-dot', hidden: true }, el('span', { class: 'visually-hidden' }, ' (ada hadiah)'))]);
        tab.addEventListener('click', () => {
          sound.play('click');
          pick(id);
        });
        return { id, node, tab };
      });
      const boxOf = (id) => booths.find((item) => item.id === id).node;

      function pick(id) {
        panel.dataset.open = id;
        for (const { id: other, tab } of booths) tab.setAttribute('aria-pressed', String(other === id));
      }

      const panel = el('div', { class: 'counter' }, [
        el('div', { class: 'counter-sign' }, [el('h2', { id: 'rewards-title' }, 'Loket Hadiah'), rank.node]),
        el('div', { class: 'counter-tabs', role: 'group', 'aria-label': 'Pilih hadiah' }, booths.map((item) => item.tab)),
        el('div', { class: 'counter-body' }, booths.map((item) => item.node)),
        awards,
      ]);
      root.classList.add('rewards');
      root.setAttribute('aria-labelledby', 'rewards-title');
      root.replaceChildren(el('div', { class: 'wrap' }, panel));

      let busy = false; // animasi sedang berjalan, tampilannya diperbarui setelahnya
      let picked = false;

      openButton.addEventListener('click', async () => {
        const { key, day } = daily();
        const gold = busy ? 0 : claim(key);
        if (!gold) return update();
        busy = true;
        sound.play('click');
        await celebrate(boxOf('harian'), gold, '<span class="chest-big" data-tier="' + day + '">' + CHEST + '</span>', day === 7 ? 'Peti raja! Besok mulai lagi dari peti pertama.' : 'Datang lagi besok untuk peti ke-' + (day + 1) + '.');
        busy = false;
        update();
      });

      spinButton.addEventListener('click', async () => {
        const result = wheel();
        if (busy || result.done || !ready()) return update();
        busy = true;
        spinButton.disabled = true;
        // Menutup halaman saat roda masih berputar tidak menghilangkan hadiahnya.
        const leave = () => claim(result.key);
        window.addEventListener('pagehide', leave);
        await spin(disc, needle, result);
        window.removeEventListener('pagehide', leave);
        const gold = claim(result.key);
        if (gold) await celebrate(boxOf('roda'), gold, '<span class="prize-coin">' + Supis.icon('gold') + '</span>', gold >= 60 ? 'Hoki besar hari ini!' : 'Roda bisa diputar lagi besok.');
        busy = false;
        update();
      });

      missionList.addEventListener('click', (event) => {
        const button = event.target.closest('[data-claim]');
        const gold = button && !busy ? claim(button.dataset.claim) : 0;
        if (!gold) return;
        sound.play('gold');
        sound.buzz(15);
        say('Kamu mendapat ' + gold + ' gold.');
        flyToWallet(button);
      });

      function chestItem(gold, index, state) {
        const day = index + 1;
        const done = index < state.step || (index === state.step && state.done);
        const now = index === state.step && !state.done;
        const spoken = 'Hari ' + day + ', ' + gold + ' gold' + (done ? ', sudah diambil' : now ? ', bisa dibuka sekarang' : '');
        return el('li', { class: 'chest-slot' + (done ? ' is-done' : now ? ' is-now' : ''), 'data-tier': day }, [
          el('span', { class: 'visually-hidden' }, spoken),
          el('span', { class: 'chest-day', 'aria-hidden': 'true' }, 'Hari ' + day),
          el('span', { class: 'chest-art' + (done ? ' is-open' : ''), 'aria-hidden': 'true', html: CHEST }),
          el('span', { class: 'chest-sum', 'aria-hidden': 'true', html: done ? Supis.icon('check') : Supis.icon('gold') + '<b>' + gold + '</b>' }),
        ]);
      }

      function missionItem(mission) {
        const { key, text, value, need, gold, complete, done, game } = mission;
        const side = done
          ? el('span', { class: 'mission-done', html: Supis.icon('check') + '<span>Diambil</span>' })
          : complete
            ? el('button', { class: 'btn btn-primary', type: 'button', 'data-claim': key, 'data-key': key, html: Supis.icon('gold') + '<span>Ambil ' + gold + '</span>' })
            : el('span', { class: 'mission-gold', html: Supis.icon('gold') + '<b>' + gold + '</b><span class="visually-hidden"> gold</span>' });
        const title = game && !complete ? el('a', { href: base + 'games/' + game.id + '.html', 'data-key': 'go-' + key }, text) : el('b', {}, text);
        return el('li', { class: 'mission' + (done ? ' is-done' : complete ? ' is-ready' : '') }, [
          el('div', { class: 'mission-body' }, [title, el('span', { class: 'mission-line' }, [progressBar(value, need), el('span', { class: 'mission-count' }, number(value) + '/' + number(need))])]),
          side,
        ]);
      }

      function untilMidnight() {
        const now = new Date();
        const minutes = Math.max(1, Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000));
        return minutes >= 60 ? Math.floor(minutes / 60) + ' jam' : minutes + ' menit';
      }

      function update() {
        if (busy) return;
        root.hidden = !Supis.gate.signedIn();
        const keys = account.rewards.keys();
        const stats = numbers(keys);
        const isReady = ready();
        const chest = daily(keys);
        const list = missions(today(), keys);
        const lucky = wheel(keys);
        const all = achievements(keys, stats);
        const waiting = all.filter((item) => item.complete && !item.done).length;

        rank.update(stats);
        chests.replaceChildren(...DAILY.map((gold, index) => chestItem(gold, index, chest)));
        dailyNote.textContent = chest.done ? 'Peti berikutnya terbuka ' + untilMidnight() + ' lagi.' : 'Datang tiap hari, isinya makin banyak.';
        openButton.disabled = !isReady || chest.done;
        openButton.textContent = chest.done ? 'Sudah dibuka hari ini' : isReady ? 'Buka peti hari ke-' + chest.day : 'Menyamakan akun...';

        missionNote.textContent = 'Berganti ' + untilMidnight() + ' lagi.';
        swap(missionList, list.map(missionItem));
        for (const button of missionList.querySelectorAll('[data-claim]')) button.disabled = !isReady;

        wheelNote.textContent = lucky.done ? 'Kamu dapat ' + lucky.gold + ' gold. Putar lagi besok.' : 'Gratis sekali sehari. Lebar potongan sama dengan peluangnya.';
        spinButton.disabled = !isReady || lucky.done;
        spinButton.textContent = lucky.done ? 'Sudah diputar' : isReady ? 'Putar roda' : 'Menyamakan akun...';
        disc.style.transform = 'rotate(' + (lucky.done ? -lucky.turn * 360 : 0) + 'deg)';

        const news = { harian: !chest.done, misi: list.some((item) => item.complete && !item.done), roda: !lucky.done };
        for (const { id, tab } of booths) tab.querySelector('.tab-dot').hidden = !isReady || !news[id];
        if (!picked) {
          picked = isReady;
          pick(['harian', 'misi', 'roda'].find((id) => news[id]) || 'misi');
        }
        awards.innerHTML = glyph('cup') + '<span>' + (waiting ? '<b>' + waiting + ' prestasi siap diambil</b>' : 'Prestasi ' + all.filter((item) => item.done).length + ' dari ' + all.length) + '</span>' + Supis.icon('right');
        awards.classList.toggle('is-ready', waiting > 0);
      }

      onChange(update);
      setInterval(() => { if (!document.hidden) update(); }, 60000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
      update();
    }

    /* ---------- Roda ---------- */

    function drawWheel() {
      const TONES = ['#ff6552', '#7fdcd2', '#ffc531', '#8150d3', '#4cc06a', '#ffffff', '#3db8ea', '#ff9a44'];
      const point = (turn, radius) => {
        const angle = turn * Math.PI * 2;
        return (Math.sin(angle) * radius).toFixed(2) + ' ' + (-Math.cos(angle) * radius).toFixed(2);
      };
      let start = 0;
      let slices = '';
      let words = '';
      WHEEL.forEach(({ gold, share }, index) => {
        const end = start + share / 100;
        slices += '<path d="M0 0L' + point(start, 92) + 'A92 92 0 0 1 ' + point(end, 92) + 'z" fill="' + TONES[index] + '"/>';
        words += '<text transform="rotate(' + (((start + end) / 2) * 360 - 90).toFixed(2) + ') translate(84 0)" text-anchor="end" dominant-baseline="central" fill="' + (index === 3 ? '#ffffff' : '#0b2a33') + '"' + (share < 6 ? ' class="is-thin"' : '') + '>' + gold + '</text>';
        start = end;
      });
      let bulbs = '';
      for (let i = 0; i < 20; i++) bulbs += '<circle class="bulb" data-odd="' + (i % 2) + '" cx="' + point((i + 0.5) / 20, 102).replace(' ', '" cy="') + '" r="3.200"/>';
      const disc = el('div', { class: 'wheel-disc', html: '<svg viewBox="-94 -94 188 188">' + slices + words + '<circle r="92" fill="none" stroke="#0b2a33" stroke-width="3"/></svg>' });
      const needle = el('span', { class: 'wheel-needle', html: '<svg viewBox="0 0 30 40"><path d="M15 38 3 12a13 13 0 1 1 24 0z" fill="var(--coral)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/><circle cx="15" cy="12" r="4.500" fill="#fff"/></svg>' });
      const node = el('div', { class: 'wheel', role: 'img', 'aria-label': 'Roda berisi ' + WHEEL.map((item) => item.gold).sort((a, b) => a - b).join(', ') + ' gold' }, [
        el('div', { class: 'wheel-rim', html: '<svg viewBox="-110 -110 220 220"><circle r="108" fill="#0b2a33"/><circle r="102" fill="none" stroke="#d99a00" stroke-width="9"/>' + bulbs + '</svg>' }),
        disc,
        el('span', { class: 'wheel-hub', html: Supis.icon('gold') }),
        needle,
      ]);
      return { node, disc, needle };
    }

    /** Putar sampai jarum menunjuk result.turn. Hasilnya sudah tetap sejak awal, putarannya hanya mengantarnya. */
    function spin(disc, needle, { turn }) {
      const goal = 360 * 6 - turn * 360;
      if (calm) {
        disc.style.transform = 'rotate(' + goal + 'deg)';
        return wait(250);
      }
      const edges = [];
      WHEEL.reduce((sum, { share }) => {
        edges.push(sum);
        return sum + share;
      }, 0);
      const pegAt = (angle) => {
        const under = (((-angle / 3.6) % 100) + 100) % 100; // persen roda yang sedang di bawah jarum
        return edges.filter((edge) => edge <= under).length;
      };
      const LONG = 5200;
      const node = disc.parentNode;
      node.classList.add('is-spinning');
      return new Promise((done) => {
        const begin = performance.now();
        let peg = pegAt(0);
        let quietUntil = 0;
        const frame = (now) => {
          const part = Math.min(1, Math.max(0, (now - begin) / LONG));
          const angle = goal * (1 - (1 - part) ** 3.6);
          disc.style.transform = 'rotate(' + angle.toFixed(2) + 'deg)';
          const next = pegAt(angle);
          if (next !== peg && now > quietUntil) {
            sound.play('tap', 1.2 + part * 0.6);
            if (needle.animate) needle.animate([{ transform: 'rotate(-16deg)' }, { transform: 'rotate(0deg)' }], { duration: 130, easing: 'ease-out' });
            quietUntil = now + 55;
          }
          peg = next;
          if (part < 1) return requestAnimationFrame(frame);
          node.classList.remove('is-spinning');
          setTimeout(done, 260);
        };
        requestAnimationFrame(frame);
      });
    }

    /* ---------- Galeri prestasi di halaman akun ---------- */

    function buildGallery(root) {
      const FEW = 8;
      const rank = levelBadge();
      const status = el('p', { class: 'awards-status' });
      const takeAll = el('button', { class: 'btn btn-primary', type: 'button', 'data-key': 'semua' });
      const list = el('ul', { class: 'awards' });
      const more = el('button', { class: 'btn', type: 'button', 'aria-expanded': 'false' });
      let open = false;

      root.classList.add('awards-box');
      root.replaceChildren(el('div', { class: 'awards-head' }, [el('h2', {}, 'Prestasi'), rank.node]), el('div', { class: 'awards-bar' }, [status, takeAll]), list, more);

      function award(item) {
        const tone = item.gold >= 70 ? 'emas' : item.gold >= 40 ? 'perak' : 'perunggu';
        const waiting = item.complete && !item.done;
        return el('li', { class: 'award' + (item.done ? ' is-done' : waiting ? ' is-ready' : ''), 'data-tone': tone }, [
          el('span', { class: 'medal', html: glyph(item.icon) }),
          el('div', { class: 'award-body' }, [
            el('b', {}, item.name),
            el('span', { class: 'award-text' }, item.text),
            item.complete ? '' : el('span', { class: 'mission-line' }, [progressBar(item.value, item.need), el('span', { class: 'mission-count' }, number(item.value) + '/' + number(item.need))]),
          ]),
          item.done
            ? el('span', { class: 'mission-done', html: Supis.icon('check') + '<span class="visually-hidden">Sudah diambil</span>' })
            : waiting
              ? el('button', { class: 'btn btn-primary', type: 'button', 'data-claim': item.key, 'data-key': item.key, html: Supis.icon('gold') + '<span>Ambil ' + item.gold + '</span>' })
              : el('span', { class: 'mission-gold', html: Supis.icon('gold') + '<b>' + item.gold + '</b><span class="visually-hidden"> gold</span>' }),
        ]);
      }

      function update() {
        const keys = account.rewards.keys();
        const stats = numbers(keys);
        const all = achievements(keys, stats);
        const waiting = all.filter((item) => item.complete && !item.done);
        rank.update(stats);
        status.textContent = all.filter((item) => item.done).length + ' dari ' + all.length + ' prestasi sudah diambil.';
        takeAll.hidden = waiting.length < 2;
        takeAll.disabled = !ready();
        takeAll.textContent = 'Ambil semua, ' + number(sumOf(waiting, (item) => item.gold)) + ' gold';
        // Yang siap diambil dulu, lalu yang paling dekat, dan yang sudah selesai di belakang.
        const rate = (item) => (item.done ? -1 : item.complete ? 2 : item.value / item.need);
        const order = all.map((item, index) => ({ item, index })).sort((a, b) => rate(b.item) - rate(a.item) || a.index - b.index).map(({ item }) => item);
        swap(list, order.slice(0, open ? order.length : Math.max(FEW, Math.min(waiting.length, FEW * 2))).map(award));
        for (const button of list.querySelectorAll('[data-claim]')) button.disabled = !ready();
        more.textContent = open ? 'Ringkas' : 'Lihat semua ' + all.length + ' prestasi';
        more.setAttribute('aria-expanded', String(open));
      }

      function take(keys, from) {
        const gold = sumOf(keys, claim);
        if (!gold) return;
        sound.play('gold');
        sound.buzz(15);
        say('Kamu mendapat ' + gold + ' gold.');
        flyToWallet(from);
        update();
      }

      list.addEventListener('click', (event) => {
        const button = event.target.closest('[data-claim]');
        if (button) take([button.dataset.claim], button);
      });
      takeAll.addEventListener('click', () => take(achievements().filter((item) => item.complete && !item.done).map((item) => item.key), takeAll));
      more.addEventListener('click', () => {
        open = !open;
        update();
      });

      onChange(update);
      update();
      // Isinya baru ada sekarang, jadi tautan akun.html#prestasi digulirkan sendiri.
      if (location.hash === '#prestasi') requestAnimationFrame(() => root.scrollIntoView());
    }

    /* ---------- Kabar kecil ----------
       Menempel di bilah navigasi dan tidak mengambil fokus. Selama ronde berjalan, battle, atau layar penuh, kabarnya
       menunggu, jadi tidak pernah menutupi permainan. */

    function buildNews() {
      const game = document.getElementById('game');
      const occupied = () => document.documentElement.classList.contains('has-arena') || Boolean(game && game.dataset.state === 'playing');
      const tray = el('div', { class: 'reward-news', role: 'log', 'aria-live': 'polite', 'aria-label': 'Hadiah' });
      tray.addEventListener('mousedown', (event) => event.preventDefault());
      document.body.append(tray);
      const queue = [];
      let showing = false;

      async function next() {
        if (showing || !queue.length) return;
        if (occupied()) {
          setTimeout(next, 1500);
          return;
        }
        showing = true;
        const note = queue.shift();
        const { icon, title, text, key, gold } = note;
        const since = performance.now();
        const node = el('div', { class: 'reward-note' }, [el('span', { class: 'medal', html: glyph(icon) }), el('p', {}, [el('b', {}, title), el('span', {}, text)])]);
        const closed = new Promise((done) => {
          node.addEventListener('click', done, { once: true });
          setTimeout(done, 5200);
          if (!game) return;
          const watch = new MutationObserver(() => {
            if (!node.isConnected) watch.disconnect();
            else if (occupied()) {
              if (performance.now() - since < 2000) queue.unshift(note); // belum sempat terbaca
              done();
            }
          });
          watch.observe(game, { attributes: true, attributeFilter: ['data-state'] });
        });
        if (key) {
          const button = el('button', { class: 'btn btn-primary', type: 'button', tabindex: '-1', html: Supis.icon('gold') + '<span>Ambil ' + gold + '</span>' });
          button.addEventListener('click', () => {
            if (claim(key)) sound.play('gold');
          });
          node.append(button);
        }
        tray.replaceChildren(node);
        await closed;
        node.classList.add('is-leaving');
        await wait(calm ? 0 : 200);
        node.remove();
        showing = false;
        next();
      }

      function push(note) {
        queue.push(note);
        next();
      }

      /** Semua yang sudah selesai saat ini, supaya hanya yang baru selesai yang dikabarkan. */
      function finished() {
        const keys = account.rewards.keys();
        const out = new Map();
        for (const item of missions(today(), keys)) if (item.complete) out.set(item.key, { icon: 'flag', title: 'Misi selesai', text: item.text, key: item.key, gold: item.gold, done: item.done });
        for (const item of achievements(keys)) if (item.complete) out.set(item.key, { icon: item.icon, title: 'Prestasi baru', text: item.name, key: item.key, gold: item.gold, done: item.done });
        return out;
      }

      let known = null;
      let checking = false;
      const remember = () => { known = new Set(finished().keys()); };

      document.addEventListener('supis:finish', () => {
        if (checking || !known) return;
        checking = true;
        setTimeout(() => { // rekornya baru disimpan setelah event ini
          checking = false;
          const now = finished();
          const fresh = [...now].filter(([key, item]) => !known.has(key) && !item.done).map((pair) => pair[1]);
          known = new Set(now.keys());
          if (fresh.length <= 2) fresh.forEach(push);
          else push({ icon: 'cup', title: fresh.length + ' hadiah menunggu', text: 'Ambil di beranda dan halaman akun' });
        }, 80);
      });
      // Riwayat dari server atau tab lain bukan hasil ronde ini.
      onChange(() => { if (!checking && known) remember(); });
      // Data misi hari sebelumnya baru lengkap setelah riwayat datang.
      let collected = false;
      const collect = () => {
        if (collected || !ready() || !Supis.gate.signedIn()) return;
        collected = true;
        const gold = collectMissed();
        if (gold) push({ icon: 'flag', title: '+' + gold + ' gold', text: 'Dari misi kemarin yang belum diambil' });
      };
      const start = () => {
        remember();
        collect();
        onChange(collect);
      };
      if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 1500 });
      else setTimeout(start, 300);
    }

    /** Panggil fn sekali setelah satu atau beberapa perubahan riwayat, gold, atau pembelian. */
    function onChange(fn) {
      let waiting = false;
      const later = () => {
        if (waiting) return;
        waiting = true;
        Promise.resolve().then(() => {
          waiting = false;
          fn();
        });
      };
      document.addEventListener('supis:account', later);
      document.addEventListener('supis:wallet', later);
      window.addEventListener('pageshow', (event) => { if (event.persisted) later(); });
    }
  }
})();
