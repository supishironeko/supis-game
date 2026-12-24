/* Homepage: kabinet game dari Supis.games, rekor tersimpan, dan tiket "terakhir main". */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, games, ui } = Supis;

  /* ---------- Ilustrasi layar ----------
     Kanvas gambar 200x150. Latar digambar lebih lebar (x -120 sampai 320) supaya layar kabinet
     yang lebar tetap terisi. Elemen .mv bergerak sedikit saat kabinet disorot (css/homepage.css). */

  const WIDE = 'x="-120" y="-75" width="440" height="300"';

  function svg(content, viewBox) {
    return '<svg viewBox="' + (viewBox || '0 0 200 150') + '" aria-hidden="true" focusable="false">' + content + '</svg>';
  }

  /** Ulangi potongan gambar untuk tiap [x, y]. */
  function at(points, draw) {
    return points.map(([x, y]) => '<g transform="translate(' + x + ' ' + y + ')">' + draw + '</g>').join('');
  }

  function snakeScene() {
    return (
      '<defs><pattern id="sc-snake" width="50" height="50" patternUnits="userSpaceOnUse">' +
      '<path d="M0 0h25v25H0zM25 25h25v25H25z" fill="var(--surface)" opacity=".65"/></pattern></defs>' +
      '<rect ' + WIDE + ' fill="var(--game-tint)"/><rect ' + WIDE + ' fill="url(#sc-snake)"/>' +
      '<circle cx="162.500" cy="37.500" r="9" fill="var(--coral)"/><path d="M162 29q1-6 7-7" fill="none" stroke="var(--game-deep)" stroke-width="3" stroke-linecap="round"/>' +
      '<g fill="none" stroke="var(--game-deep)" stroke-width="19" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M37.500 62.500v50h50v-75"/></g>' +
      '<g class="mv"><path d="M87.500 37.500h25" stroke="var(--game-deep)" stroke-width="19" stroke-linecap="round"/>' +
      '<circle cx="112.500" cy="37.500" r="12.500" fill="var(--game-deep)"/>' +
      '<circle cx="115.500" cy="32.500" r="3" fill="var(--surface)"/><circle cx="115.500" cy="42.500" r="3" fill="var(--surface)"/></g>'
    );
  }

  function ticTacToeScene() {
    const x = '<path d="m-10-10 20 20m0-20-20 20" stroke="var(--game-deep)" stroke-width="7" stroke-linecap="round"/>';
    const o = '<circle r="11" fill="none" stroke="var(--ink)" stroke-width="7"/>';
    return (
      '<rect ' + WIDE + ' fill="var(--game-tint)"/>' +
      '<path d="M79 12v126M121 12v126M37 54h126M37 96h126" stroke="var(--game)" stroke-width="5" stroke-linecap="round"/>' +
      at([[58, 33], [100, 75], [142, 33]], x) +
      at([[100, 33], [142, 75]], o) +
      '<g transform="translate(58 117)"><g class="mv">' + x + '</g></g>'
    );
  }

  function shooterScene() {
    const drone = (color) =>
      '<path d="M0-9 15-3 9 8H-9l-6-11z" fill="' + color + '"/><path d="M-15-3-21 6M15-3l6 9" stroke="' + color + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cy="0" r="3.500" fill="var(--carpet-deep)"/>';
    const stars = [[-90, 30], [-60, 100], [-30, 60], [14, 74], [40, 120], [66, 92], [158, 86], [182, 128], [140, 12], [22, 12], [230, 40], [262, 96], [296, 66]];
    return (
      '<rect ' + WIDE + ' fill="var(--carpet)"/>' +
      at(stars, '<rect width="2.500" height="2.500" fill="var(--aqua)" opacity=".8"/>') +
      at([[48, 26], [100, 26], [152, 26]], drone('var(--coral)')) +
      at([[74, 54], [126, 54]], drone('var(--aqua)')) +
      '<path class="mv" d="M100 82v13" stroke="var(--coin)" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="m100 102 8 18 18 12v6H74v-6l18-12z" fill="var(--surface)"/><path d="m100 112 5 13H95z" fill="var(--game)"/>' +
      '<path d="M88 138h7v6h-7zM105 138h7v6h-7z" fill="var(--coin)"/>'
    );
  }

  function flappyScene() {
    // Tiang kertas bergaris dan burung layang-layang, sama seperti di gamenya (js/games/flappy-bird.js).
    const pole = (x, tip, dir) => {
      let stripes = '';
      for (let y = 26; y < 110; y += 28) stripes += '<path d="M0 ' + y + 'h30v14H0z" fill="var(--coral)"/>';
      return (
        '<g transform="translate(' + x + ' ' + tip + ') scale(1 ' + dir + ')"><path d="M0 7q0-7 7-7h16q7 0 7 7v113H0z" fill="var(--surface)"/>' + stripes +
        '<path d="M0 11V7q0-7 7-7h16q7 0 7 7v4z" fill="var(--coral)"/><path d="M0 120V7q0-7 7-7h16q7 0 7 7v113" fill="none" stroke="var(--ink)" stroke-width="2.500"/></g>'
      );
    };
    const gap = (x, top, bottom) => pole(x, top, -1) + pole(x, bottom, 1);
    return (
      '<rect ' + WIDE + ' fill="var(--game)"/><rect x="-120" y="70" width="440" height="160" fill="var(--surface)" opacity=".28"/>' +
      '<path d="M-120 128q40-36 80-14t80-10 80 12 80-14 120 26v40h-440z" fill="var(--game-deep)" opacity=".55"/>' +
      gap(-50, 50, 118) + gap(26, 30, 100) + gap(144, 50, 118) + gap(236, 30, 96) +
      '<path d="M-120 137h440v88h-440z" fill="var(--carpet)"/><path d="M-120 138h440" stroke="var(--aqua)" stroke-width="4"/>' +
      '<g transform="translate(100 72)"><g class="mv"><path d="m-12-4-23-7 12 11-12 8 23-3z" fill="var(--ink)"/><path d="m17-7 12 6-11 3z" fill="var(--coin)"/>' +
      '<path d="M20-2C16-17-4-17-15-3l-5 4C-8 17 14 15 20-2z" fill="var(--ink)"/><path d="M19 1C8 5-8 5-19 1-8 16 13 14 19 1z" fill="var(--surface)"/>' +
      '<path d="M20-3C14-1 10 1 8 5c5 4 11 0 12-8z" fill="var(--coral)"/><circle cx="11" cy="-5" r="3.600" fill="var(--surface)"/><circle cx="12" cy="-5" r="1.800" fill="var(--ink)"/>' +
      '<path d="M9-1C5-11-9-23-23-25-19-13-13-3-4 2z" fill="var(--game-deep)"/></g></g>'
    );
  }

  function sudokuScene() {
    // Sebagian papan yang diperbesar. Tiap kotak 25x25, kuncinya 'kolom,baris'.
    const digits = { '0,-3': 4, '5,-3': 9, '2,-2': 7, '7,-2': 5, '1,7': 9, '4,7': 3, '6,8': 2, '3,8': 6, '1,0': 5, '4,0': 2, '6,0': 9, '0,1': 7, '3,1': 4, '7,1': 3, '2,2': 1, '5,2': 6, '6,2': 8, '0,3': 3, '1,4': 2, '3,4': 5, '6,4': 4, '2,5': 8, '5,5': 1, '7,5': 6, '0,-1': 8, '3,-1': 1, '1,6': 1, '5,6': 7, '-2,0': 6, '-3,1': 8, '-1,3': 4, '9,0': 1, '8,2': 7, '9,4': 8 };
    const text = Object.entries(digits)
      .map(([cell, digit]) => {
        const [col, row] = cell.split(',');
        return '<text x="' + (col * 25 + 12.5) + '" y="' + (row * 25 + 18.5) + '">' + digit + '</text>';
      })
      .join('');
    return (
      '<defs><pattern id="sc-sudoku" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0v25" fill="none" stroke="var(--line)" stroke-width="1.500"/></pattern>' +
      '<pattern id="sc-sudoku-box" width="75" height="75" patternUnits="userSpaceOnUse"><path d="M75 0H0v75" fill="none" stroke="var(--ink)" stroke-width="4"/></pattern></defs>' +
      '<rect ' + WIDE + ' fill="var(--surface)"/>' +
      '<path d="M-120 75h440v25h-440zM100-75h25v300h-25z" fill="var(--game-tint)"/>' +
      '<rect ' + WIDE + ' fill="url(#sc-sudoku)"/><rect ' + WIDE + ' fill="url(#sc-sudoku-box)"/>' +
      '<rect x="100" y="75" width="25" height="25" fill="var(--game)"/>' +
      '<g font-size="17" font-weight="500" text-anchor="middle" fill="var(--ink)">' + text + '</g>' +
      '<text class="mv" x="112.500" y="93.500" font-size="17" font-weight="700" text-anchor="middle" fill="var(--game-on)">7</text>'
    );
  }

  const SCENES = {
    snake: snakeScene,
    tictactoe: ticTacToeScene,
    'space-shooter': shooterScene,
    'flappy-bird': flappyScene,
    sudoku: sudokuScene,
  };

  /* ---------- Panel kontrol kabinet: tiap game punya susunan tombol sendiri ---------- */

  const STICK = '<path d="M34 18V4" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><ellipse cx="34" cy="20" rx="14" ry="4" fill="var(--ink)"/><circle cx="34" cy="0" r="9" fill="var(--coin)" stroke="var(--ink)" stroke-width="2.500"/>';

  function buttons(list) {
    return list
      .map(([x, color]) => '<ellipse cx="' + x + '" cy="17" rx="11" ry="6" fill="var(--ink)"/><ellipse cx="' + x + '" cy="13" rx="11" ry="6" fill="' + color + '" stroke="var(--ink)" stroke-width="2"/>')
      .join('');
  }

  const PANELS = {
    snake: STICK + buttons([[162, 'var(--coral)']]),
    tictactoe: buttons([[84, 'var(--surface)'], [116, 'var(--aqua)']]),
    'space-shooter': STICK + buttons([[136, 'var(--coin)'], [166, 'var(--coral)']]),
    'flappy-bird': buttons([[100, 'var(--coral)']]),
    sudoku: buttons([[52, 'var(--surface)'], [84, 'var(--surface)'], [116, 'var(--surface)'], [148, 'var(--coin)']]),
  };

  /* ---------- Kabinet ---------- */

  function records(game) {
    return el(
      'dl',
      { class: 'cab-records' },
      game.scores.map((item) => {
        let value = ui.best(item);
        const empty = !value;
        if (empty) value = game.scores.length === 1 ? 'Belum ada' : [el('span', { 'aria-hidden': 'true' }, '-'), el('span', { class: 'visually-hidden' }, 'belum ada')];
        return el('div', {}, [el('dt', {}, item.label), el('dd', { class: empty && 'is-empty' }, value)]);
      })
    );
  }

  function cabinet(game) {
    const scene = SCENES[game.id] ? SCENES[game.id]() : '<rect ' + WIDE + ' fill="var(--game-tint)"/>';
    return el('li', { class: 'cab', 'data-game': game.id }, [
      el('h2', { class: 'cab-marquee' }, game.title),
      el('div', { class: 'cab-screen', html: svg(scene) }),
      el('div', { class: 'cab-panel', html: svg(PANELS[game.id] || STICK, '0 0 200 26') }),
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
    const history = Supis.account ? Supis.account.history() : [];
    return history.find((entry) => games.some((game) => game.id === entry.game));
  }

  function renderTicket() {
    const entry = lastPlayed();
    ticket.hidden = !entry;
    if (!entry) return;
    const score = ui.score(entry);
    const outcome = [ui.mode(entry), !(score && entry.result === 'over') && ui.result(entry), score && score.label + ' ' + score.value].filter(Boolean).join(', ');
    ticket.dataset.game = entry.game;
    ticket.replaceChildren(
      el('div', { class: 'ticket-scene', html: SCENES[entry.game] ? svg(SCENES[entry.game]()) : '' }),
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
    document.getElementById('login-hint').hidden = !(Supis.account && Supis.account.enabled && !Supis.account.user);
  }

  render();
  document.addEventListener('supis:account', render); // masuk, keluar, atau riwayat baru dari server
  // Kembali dengan tombol Back bisa memakai halaman dari cache, jadi rekornya dibaca ulang.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) render();
  });
})();
