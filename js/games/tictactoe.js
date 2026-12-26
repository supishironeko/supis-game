/* Tic Tac Toe: papan dari sembilan tombol asli, lawan komputer (tiga tingkat) atau teman. */
(function () {
  'use strict';

  const { el } = Supis;
  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  const THINK_MS = 400;
  const WIN_SHOW_MS = 700;
  const DRAW_SHOW_MS = 500;
  const EASY_SMART_CHANCE = 0.2;

  const MARKS = {
    X: '<svg class="ttt-mark" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M24 24 76 76"/><path pathLength="1" d="M76 24 24 76"/></svg>',
    O: '<svg class="ttt-mark" viewBox="0 0 100 100" aria-hidden="true"><circle pathLength="1" cx="50" cy="50" r="28" transform="rotate(-90 50 50)"/></svg>',
  };

  const shell = Supis.mount({
    id: 'tictactoe',
    menuLabel: 'Ganti lawan',
    hud: [
      { id: 'win', label: 'Menang', value: 0 },
      { id: 'draw', label: 'Seri', value: 0 },
      { id: 'lose', label: 'Kalah', value: 0 },
      { id: 'streak', label: 'Beruntun', value: 0 },
    ],
    intro: {
      title: 'Tic Tac Toe',
      text: 'Susun tiga tanda sejajar sebelum lawanmu. Kamu memegang X.',
    },
    options: [
      {
        id: 'mode',
        label: 'Lawan',
        value: 'medium',
        choices: [
          { value: 'easy', label: 'Easy' },
          { value: 'medium', label: 'Medium' },
          { value: 'hard', label: 'Hard' },
          { value: 'two', label: '2 Pemain' },
        ],
      },
    ],
    onStart: startRound,
    onReady() {
      leaveRound();
      clearBoard();
      root.inert = true;
      setStatus('', 'Pilih lawan, lalu tekan Start');
      showHud(shell.options.mode);
    },
    onOption: (id, value) => showHud(value),
  });

  let board; // 9 isi: '', 'X', atau 'O'
  let mode = null; // easy, medium, hard, two, atau net (battle online)
  let myMark = 'X'; // hanya untuk battle online
  let turn = 'X';
  let starter = 'X';
  let locked = true; // giliran komputer atau ronde hampir selesai
  let roundDone = false;
  let timer = 0; // satu-satunya timer: langkah komputer atau jeda akhir ronde
  let focusIndex = 4;

  // Hitungan sesi. Lawan komputer dan dua pemain dipisah supaya angkanya tidak tercampur.
  const tally = {
    computer: { win: 0, draw: 0, lose: 0 },
    two: { win: 0, draw: 0, lose: 0 },
    net: { win: 0, draw: 0, lose: 0 },
  };
  let streak = 0;
  let unsavedStreak = 0; // kemenangan yang belum sempat dilaporkan lewat finish

  /* ---------- Papan ---------- */

  const status = el('p', { class: 'ttt-status', role: 'status', 'aria-live': 'polite' });
  const grid = el('div', { class: 'ttt-board', role: 'group', 'aria-label': 'Papan Tic Tac Toe' });
  const root = el('div', { class: 'ttt' }, [status, grid]);
  shell.stage.append(root);

  const tiles = Array.from({ length: 9 }, (_, index) => {
    const tile = el('button', { class: 'ttt-tile', type: 'button' });
    tile.addEventListener('click', () => choose(index));
    tile.addEventListener('focus', () => setRoving(index));
    grid.append(tile);
    return tile;
  });

  // Enter yang masih ditahan dari tombol Start tidak boleh langsung mengisi kotak.
  grid.addEventListener('keydown', (event) => {
    if (event.repeat && event.code === 'Enter') event.preventDefault();
  });

  const place = (index) => 'baris ' + (Math.floor(index / 3) + 1) + ' kolom ' + ((index % 3) + 1);

  function labelTile(index) {
    const content = board[index] ? 'terisi ' + board[index] : 'kosong';
    tiles[index].setAttribute('aria-label', 'Kotak ' + place(index) + ', ' + content);
  }

  function refreshTiles() {
    tiles.forEach((tile, index) => tile.setAttribute('aria-disabled', String(locked || board[index] !== '')));
  }

  function clearBoard() {
    clearTimeout(timer);
    // Restart ditekan saat garis pemenang masih disorot: rekornya tetap dihitung.
    if (unsavedStreak) Supis.scores.submit('tictactoe', unsavedStreak);
    unsavedStreak = 0;
    board = Array(9).fill('');
    netMoves = [];
    locked = true;
    delete grid.dataset.winner;
    tiles.forEach((tile, index) => {
      tile.replaceChildren();
      tile.classList.remove('is-win');
      delete tile.dataset.mark;
      labelTile(index);
    });
    refreshTiles();
    setRoving(4);
  }

  function setRoving(index) {
    focusIndex = index;
    tiles.forEach((tile, i) => (tile.tabIndex = i === index ? 0 : -1));
  }

  function setStatus(mark, text, spoken) {
    status.dataset.mark = mark;
    const parts = [el('span', { class: 'ttt-chip', html: MARKS[mark] || '' }), el('span', {}, text)];
    if (spoken) parts.unshift(el('span', { class: 'ttt-spoken' }, spoken + ' '));
    status.replaceChildren(...parts);
  }

  /* ---------- HUD ---------- */

  function showHud(forMode) {
    const two = forMode === 'two';
    const counts = tallyOf(forMode);
    const labels = two
      ? { win: 'X menang', draw: 'Seri', lose: 'O menang' }
      : { win: 'Menang', draw: 'Seri', lose: 'Kalah' };
    for (const id of Object.keys(labels)) {
      hudItem(id).querySelector('.hud-label').textContent = labels[id];
      shell.setHud(id, counts[id]);
    }
    hudItem('streak').style.display = two || forMode === 'net' ? 'none' : '';
    shell.setHud('streak', forMode === mode ? streak : 0);
  }

  const hudItem = (id) => shell.root.querySelector('[data-hud="' + id + '"]').closest('.hud-item');

  /* ---------- Alur ronde ---------- */

  const tallyOf = (id) => tally[id] || tally.computer;

  /** Ronde yang ditinggal setelah melangkah memutus rentetan, supaya Restart tidak dipakai untuk menghindari kekalahan. */
  function leaveRound() {
    if (board && board.includes('X') && !roundDone) streak = 0;
  }

  function startRound({ reason, options }) {
    leaveRound();
    if (reason === 'battle' && shell.net.active) {
      startNet();
      return;
    }
    const modeChanged = options.mode !== mode;
    if (modeChanged) streak = 0;
    if (modeChanged || reason === 'start') starter = 'X';
    else if (reason === 'again' || roundDone) starter = starter === 'X' ? 'O' : 'X';
    mode = options.mode;
    roundDone = false;

    clearBoard();
    root.inert = false;
    showHud(mode);
    tiles[focusIndex].focus({ preventScroll: true });
    beginTurn(starter);
  }

  /* ---------- Battle online: tiap pemain mengirim daftar langkahnya sendiri ---------- */

  function startNet() {
    mode = 'net';
    myMark = shell.net.first ? 'X' : 'O';
    roundDone = false;
    clearBoard();
    root.inert = false;
    showHud(mode);
    beginTurn('X');
  }

  const movesOf = (mark) => netMoves.filter((move) => move.mark === mark).map((move) => move.index);
  let netMoves = [];

  shell.net.listen((data) => {
    if (mode !== 'net' || shell.state !== 'playing' && shell.state !== 'paused' || roundDone) return;
    const foeMark = myMark === 'X' ? 'O' : 'X';
    const next = Array.isArray(data.moves) ? data.moves[movesOf(foeMark).length] : undefined;
    if (turn !== foeMark || !Number.isInteger(next) || next < 0 || next > 8 || board[next]) return;
    putMark(next, foeMark);
  });

  function beginTurn(mark, spoken) {
    turn = mark;
    if (mode === 'net') {
      locked = mark !== myMark;
      refreshTiles();
      setStatus(mark, locked ? 'Giliran temanmu' : 'Giliranmu', spoken);
      return;
    }
    const computer = mode !== 'two' && mark === 'O';
    locked = computer;
    refreshTiles();
    if (computer) {
      setStatus(mark, 'Komputer berpikir...');
      timer = setTimeout(() => {
        putMark(computerMove(board, mode), 'O');
      }, THINK_MS);
    } else {
      setStatus(mark, mode === 'two' ? 'Giliran ' + mark : 'Giliranmu', spoken);
    }
  }

  function choose(index) {
    if (shell.state !== 'playing' || locked) return;
    if (board[index]) {
      Supis.sound.play('error');
      return;
    }
    putMark(index, turn);
  }

  function putMark(index, mark) {
    board[index] = mark;
    netMoves.push({ index, mark });
    if (mode === 'net' && mark === myMark) shell.net.publish({ moves: movesOf(mark) });
    tiles[index].dataset.mark = mark;
    tiles[index].innerHTML = MARKS[mark];
    labelTile(index);
    Supis.sound.play('place', mark === 'X' ? 1.2 : 0.8);

    const line = winningLine(board);
    if (line) endRound(mark, line);
    else if (!board.includes('')) endRound(null, []);
    else beginTurn(mark === 'X' ? 'O' : 'X', mark + ' mengisi ' + place(index) + '.');
  }

  function endRound(winner, line) {
    locked = true;
    roundDone = true;
    refreshTiles();
    if (winner) {
      grid.dataset.winner = winner;
      Supis.sound.play('line');
    }
    line.forEach((index) => tiles[index].classList.add('is-win'));

    const report = countResult(winner);
    setStatus(winner || '', report.title);
    showHud(mode);
    unsavedStreak = report.score || 0;
    timer = setTimeout(() => {
      unsavedStreak = 0;
      shell.finish(report);
      root.inert = true;
    }, winner ? WIN_SHOW_MS : DRAW_SHOW_MS);
  }

  /** Catat hasil ke hitungan sesi, lalu susun laporan untuk layar akhir. */
  function countResult(winner) {
    const counts = tallyOf(mode);
    if (mode === 'net') {
      const result = !winner ? 'draw' : winner === myMark ? 'win' : 'lose';
      counts[result] += 1;
      return { track: false, result, title: { win: 'Kamu menang!', lose: 'Temanmu menang', draw: 'Seri' }[result] };
    }
    counts[winner === 'X' ? 'win' : winner === 'O' ? 'lose' : 'draw'] += 1;

    if (mode === 'two') {
      return winner
        ? { track: false, result: 'win', title: winner + ' menang!', message: 'Tiga sejajar. Ronde berikutnya giliran pembuka ditukar.' }
        : { track: false, result: 'draw', title: 'Seri', message: 'Papan penuh tanpa pemenang. Tanding ulang?' };
    }

    if (winner === 'X') {
      streak += 1;
      const best = Math.max(streak, Supis.scores.best('tictactoe') || 0);
      return {
        result: 'win',
        title: 'Kamu menang!',
        message: 'Menang beruntun: ' + streak + '. Rekor: ' + best + '.',
        score: streak,
      };
    }

    const lost = streak;
    streak = 0;
    const ended = lost ? ' Rentetan ' + lost + ' kemenanganmu berakhir.' : '';
    return winner
      ? { result: 'lose', title: 'Komputer menang', message: 'Komputer lebih dulu tiga sejajar.' + ended }
      : { result: 'draw', title: 'Seri', message: 'Papan penuh tanpa pemenang.' + ended };
  }

  /* ---------- Komputer ---------- */

  const winningLine = (cells) =>
    LINES.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) || null;

  const emptyCells = (cells) => cells.reduce((list, mark, index) => (mark ? list : list.concat(index)), []);

  const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

  function computerMove(cells, level) {
    const free = emptyCells(cells);
    if (level === 'hard') return pickRandom(bestMoves(cells));
    const smart = level === 'medium' || Math.random() < EASY_SMART_CHANCE;
    const urgent = smart ? [completing(cells, 'O'), completing(cells, 'X')].find((index) => index !== -1) : undefined;
    return urgent === undefined ? pickRandom(free) : urgent;
  }

  /** Kotak kosong yang langsung melengkapi tiga sejajar untuk mark, atau -1. */
  function completing(cells, mark) {
    for (const line of LINES) {
      const own = line.filter((index) => cells[index] === mark).length;
      const gap = line.find((index) => !cells[index]);
      if (own === 2 && gap !== undefined) return gap;
    }
    return -1;
  }

  /** Semua langkah O yang sama baiknya menurut minimax. */
  function bestMoves(cells) {
    const rated = emptyCells(cells).map((index) => ({ index, value: rate(cells, index, 'O') }));
    const top = Math.max(...rated.map((move) => move.value));
    return rated.filter((move) => move.value === top).map((move) => move.index);
  }

  function rate(cells, index, mark) {
    const next = cells.slice();
    next[index] = mark;
    return minimax(next, mark === 'O' ? 'X' : 'O');
  }

  const known = new Map(); // posisi yang sudah dihitung

  /** Nilai posisi untuk O. Menang cepat dan kalah lambat bernilai lebih tinggi. */
  function minimax(cells, mover) {
    const key = cells.map((mark) => mark || '-').join('') + mover;
    if (known.has(key)) return known.get(key);
    const free = emptyCells(cells);
    let value = 0;
    if (winningLine(cells)) {
      value = mover === 'X' ? 1 + free.length : -1 - free.length;
    } else if (free.length) {
      const values = free.map((index) => rate(cells, index, mover));
      value = mover === 'O' ? Math.max(...values) : Math.min(...values);
    }
    known.set(key, value);
    return value;
  }

  /* ---------- Keyboard ---------- */

  const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

  function moveFocus([dx, dy]) {
    const inside = grid.contains(document.activeElement);
    const x = Math.min(2, Math.max(0, (focusIndex % 3) + (inside ? dx : 0)));
    const y = Math.min(2, Math.max(0, Math.floor(focusIndex / 3) + (inside ? dy : 0)));
    tiles[y * 3 + x].focus({ preventScroll: true });
  }

  shell.onKey((code, info) => {
    if (ARROWS[code]) {
      moveFocus(ARROWS[code]);
      return true;
    }
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    if (!digit) return false;
    if (!info.repeat) {
      const index = Number(digit[1]) - 1;
      tiles[index].focus({ preventScroll: true });
      choose(index);
    }
    return true;
  });

  shell.ready();
})();
