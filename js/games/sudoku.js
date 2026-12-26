/* Sudoku. Bagian atas berisi logika murni (generator, solver, bentrok), bagian bawah tampilan dan input. */
(function () {
  'use strict';

  const { el } = Supis;

  /* ---------- Logika murni: papan = array 81 angka, 0 berarti kosong ---------- */

  const LEVELS = {
    easy: { label: 'Easy', min: 40, max: 45 },
    medium: { label: 'Medium', min: 32, max: 35 },
    hard: { label: 'Hard', min: 26, max: 29 },
  };
  const ALL_DIGITS = 0x1ff;
  const TIME_LIMIT_MS = 250; // batas total pembuatan puzzle
  const NODE_LIMIT = 3000; // batas langkah satu kali pengecekan solusi
  const BATTLE_TRIES = 4; // battle: batasnya jumlah percobaan, supaya hasilnya sama di perangkat cepat dan lambat

  const rowOf = (i) => Math.floor(i / 9);
  const colOf = (i) => i % 9;
  const boxOf = (i) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

  // 20 kotak lain yang satu baris, kolom, atau box dengan kotak i
  const PEERS = Array.from({ length: 81 }, (_, i) =>
    Array.from({ length: 81 }, (_, j) => j).filter(
      (j) => j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))
    )
  );

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function bitCount(mask) {
    let count = 0;
    for (; mask; mask &= mask - 1) count++;
    return count;
  }

  /** Backtracking: selalu mulai dari kotak dengan kandidat paling sedikit.
      Berhenti setelah `limit` solusi, atau setelah maxNodes langkah (exhausted = true). */
  function search(cells, { limit, random = false, maxNodes = Infinity }) {
    const grid = cells.slice();
    const rows = new Array(9).fill(0);
    const cols = new Array(9).fill(0);
    const boxes = new Array(9).fill(0);
    const result = { count: 0, solution: null, exhausted: false };
    let nodes = 0;

    function toggle(i, bit) {
      rows[rowOf(i)] ^= bit;
      cols[colOf(i)] ^= bit;
      boxes[boxOf(i)] ^= bit;
    }

    for (let i = 0; i < 81; i++) if (grid[i]) toggle(i, 1 << (grid[i] - 1));

    // Mengembalikan true bila pencarian harus berhenti.
    function step() {
      if (++nodes > maxNodes) {
        result.exhausted = true;
        return true;
      }
      let target = -1;
      let options = 0;
      let fewest = 10;
      for (let i = 0; i < 81 && fewest > 1; i++) {
        if (grid[i]) continue;
        const mask = ALL_DIGITS & ~(rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]);
        const count = bitCount(mask);
        if (count < fewest) {
          fewest = count;
          target = i;
          options = mask;
        }
      }
      if (target < 0) {
        result.count++;
        result.solution = result.solution || grid.slice();
        return result.count >= limit;
      }
      const digits = [];
      for (let d = 1; d <= 9; d++) if (options & (1 << (d - 1))) digits.push(d);
      if (random) shuffle(digits);
      for (const digit of digits) {
        const bit = 1 << (digit - 1);
        grid[target] = digit;
        toggle(target, bit);
        const stop = step();
        toggle(target, bit);
        grid[target] = 0;
        if (stop) return true;
      }
      return false;
    }

    step();
    return result;
  }

  function hasOneSolution(cells) {
    const { count, exhausted } = search(cells, { limit: 2, maxNodes: NODE_LIMIT });
    return count === 1 && !exhausted;
  }

  /** Hapus angka satu per satu selama solusinya tetap tunggal.
      Bila waktu habis, puzzle yang ada tetap sah, hanya petunjuknya lebih banyak.
      isBattle: tidak melihat jam, jadi benih acak yang sama selalu menghasilkan puzzle yang sama. */
  function generate(level, isBattle) {
    const { min, max } = LEVELS[level];
    const deadline = isBattle ? Infinity : performance.now() + TIME_LIMIT_MS;
    let best = null;
    let tries = 0;
    do {
      tries++;
      const solution = search(new Array(81).fill(0), { limit: 1, random: true }).solution;
      const givens = solution.slice();
      const target = min + Math.floor(Math.random() * (max - min + 1));
      let count = 81;
      for (const i of shuffle(Array.from({ length: 81 }, (_, n) => n))) {
        if (count <= target || performance.now() > deadline) break;
        givens[i] = 0;
        if (hasOneSolution(givens)) count--;
        else givens[i] = solution[i];
      }
      if (!best || count < best.count) best = { level, givens, solution, count, revealed: false, solved: false };
    } while (best.count > max && performance.now() < deadline && !(isBattle && tries >= BATTLE_TRIES));
    return best;
  }

  /** Set berisi indeks semua kotak yang angkanya kembar dalam baris, kolom, atau box. */
  function findConflicts(cells) {
    const found = new Set();
    for (let i = 0; i < 81; i++) {
      if (cells[i] && PEERS[i].some((j) => cells[j] === cells[i])) found.add(i);
    }
    return found;
  }

  /* ---------- Keadaan ronde ---------- */

  const REVEAL_MS = 1500;
  const CONFIRM_MS = 2500;
  const SAVE_EVERY_MS = 5000;
  const HELP = 'Pilih kotak, lalu isi angkanya.';
  const INTRO = 'Isi angka 1 sampai 9 tanpa ada yang kembar di baris, kolom, dan kotak 3x3.';
  const DETACHED = 'Sudoku dibuka di tab lain. Progres dan rekor di tab ini tidak dicatat.';

  let puzzle = null; // null = papan kosong di layar Start
  let values = new Array(81).fill(0);
  let notes = new Array(81).fill(0); // bitmask per kotak
  let wrong = new Set(); // kotak yang ditandai oleh Cek jawaban
  let history = [];
  let selected = 40;
  let noteMode = false;
  let concealed = false; // true saat jeda
  let revealing = false; // true saat solusi ditampilkan setelah menyerah
  let revealTimer = 0;
  let confirmTimer = 0;

  // Waktu dijumlahkan dari performance.now, jadi interval yang telat tidak berpengaruh.
  const clock = {
    total: 0,
    since: null,
    reset() {
      this.total = 0;
      this.since = null;
    },
    start() {
      if (this.since === null) this.since = performance.now();
    },
    stop() {
      this.total = this.elapsed();
      this.since = null;
    },
    elapsed() {
      return this.total + (this.since === null ? 0 : performance.now() - this.since);
    },
    seconds() {
      return Math.floor(this.elapsed() / 1000);
    },
  };

  /* ---------- Simpanan puzzle yang belum selesai ----------
     Satu simpanan per profil. Simpanan dipegang tab yang terakhir memulai atau melanjutkan (tab),
     jadi satu puzzle tidak bisa dimainkan dobel untuk mengejar waktu yang lebih pendek. */

  const tab = Supis.uid();
  let saveKey = '';
  let saving = false; // true selama ronde ini punya progres yang perlu disimpan
  let savedAt = 0;
  let offer = null; // simpanan yang ditawarkan di layar Start
  let offeredKey = ''; // profil pemilik tawaran itu

  function profileKey() {
    const session = Supis.store.get('session', null);
    const id = session && session.user && session.user.id;
    return id ? 'sudoku:save@' + id : 'sudoku:save';
  }

  function isList(list, max) {
    return Array.isArray(list) && list.length === 81 && list.every((n) => Number.isInteger(n) && n >= 0 && n <= max);
  }

  function isValidSave(data) {
    if (!data || data.version !== 1 || !Object.hasOwn(LEVELS, data.level)) return false;
    const { givens, solution, values: filled, notes: marks, wrong: marked, elapsed } = data;
    if (!isList(givens, 9) || !isList(solution, 9) || !isList(filled, 9) || !isList(marks, ALL_DIGITS)) return false;
    if (!Array.isArray(marked) || !marked.every((i) => Number.isInteger(i) && filled[i] > 0)) return false;
    if (typeof elapsed !== 'number' || !isFinite(elapsed) || elapsed < 0) return false;
    if (solution.includes(0) || findConflicts(solution).size) return false;
    if (givens.some((given, i) => given && (given !== solution[i] || given !== filled[i]))) return false;
    if (filled.every((value, i) => value === solution[i])) return false;
    return hasOneSolution(givens);
  }

  function readSave() {
    const data = Supis.store.get(profileKey(), null);
    return isValidSave(data) ? data : null;
  }

  function writeSave() {
    savedAt = performance.now();
    Supis.store.set(saveKey, {
      version: 1,
      tab,
      level: puzzle.level,
      givens: puzzle.givens,
      solution: puzzle.solution,
      revealed: puzzle.revealed,
      solved: puzzle.solved,
      values,
      notes,
      wrong: [...wrong],
      selected,
      elapsed: Math.round(clock.elapsed()),
    });
  }

  function ownsSave() {
    const data = Supis.store.get(saveKey, null);
    return Boolean(data) && data.tab === tab;
  }

  function save() {
    checkOwner();
    if (saving) writeSave();
  }

  /** Bila simpanan sudah diambil alih atau dihapus tab lain, ronde di sini lanjut tanpa dicatat. */
  function checkOwner() {
    if (!saving || ownsSave()) return;
    saving = false;
    puzzle.detached = true;
    say(DETACHED, 'bad');
  }

  function clearSave() {
    checkOwner();
    if (saving) Supis.store.set(saveKey, null);
    saving = false;
  }

  /* ---------- Shell dan DOM ---------- */

  const intro = { title: 'Sudoku', text: INTRO };
  const levelOption = {
    id: 'difficulty',
    label: 'Tingkat',
    value: 'easy',
    choices: Object.keys(LEVELS).map((value) => ({ value, label: LEVELS[value].label })),
  };
  const resumeOption = {
    id: 'resume',
    label: 'Puzzle tersimpan',
    value: 'continue',
    choices: [
      { value: 'continue', label: 'Lanjutkan' },
      { value: 'new', label: 'Puzzle baru' },
    ],
  };
  // Shell membaca daftar ini tiap kali layar Start dibuat, jadi isinya boleh berubah.
  const startOptions = [levelOption];

  const shell = Supis.mount({
    id: 'sudoku',
    hud: [
      { id: 'level', label: 'Tingkat', value: '-' },
      { id: 'time', label: 'Waktu', value: '0:00' },
      { id: 'filled', label: 'Terisi', value: '0/81' },
      { id: 'best', label: 'Rekor', value: '-' },
    ],
    pausable: true,
    confirmRestart: true,
    menuLabel: 'Puzzle baru',
    intro,
    options: startOptions,
    onStart,
    onReady,
    onOption,
    onPause() {
      clock.stop();
      save();
      clearTimeout(revealTimer);
      resetGiveUp();
      concealed = true;
      view.inert = true;
      render();
    },
    onResume() {
      concealed = false;
      view.inert = false;
      render();
      cells[selected].node.focus({ preventScroll: true });
      if (revealing) revealTimer = setTimeout(finishGiveUp, REVEAL_MS);
      else clock.start();
    },
  });

  const TOOL_ICONS = {
    note: '<path d="m4 16.500-1 4.500 4.500-1L19.500 8 16 4.500zM17 3.500 20.500 7l1.200-1.200a1.500 1.500 0 0 0 0-2.100l-1.400-1.400a1.500 1.500 0 0 0-2.100 0z"/>',
    erase: '<path d="M8.500 5H22v14H8.500L2 12zm3.200 3.300L10.300 9.700l2.300 2.300-2.300 2.300 1.400 1.400 2.300-2.300 2.300 2.300 1.400-1.400-2.300-2.300 2.300-2.300-1.400-1.400-2.300 2.300z" fill-rule="evenodd"/>',
    undo: '<path d="M9 3 2.500 8.500 9 14v-4h5a3.500 3.500 0 0 1 0 7H7v3h7a6.500 6.500 0 0 0 0-13H9z"/>',
    check: '<path d="m9.500 19.500-7-7L5 10l4.500 4.500L19 5l2.500 2.500z"/>',
    flag: '<path d="M5 2.500h2.500V4H20l-3 4.500 3 4.500H7.500v8.500H5z"/>',
  };

  function toolContent(iconName, label) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + TOOL_ICONS[iconName] + '</svg><span>' + label + '</span>';
  }

  function toolButton(name, iconName, label, action) {
    const button = el('button', { class: 'sdk-tool', type: 'button', 'data-tool': name, html: toolContent(iconName, label) });
    button.addEventListener('click', () => {
      if (!canPlay()) return;
      if (name !== 'giveup') resetGiveUp();
      action();
    });
    return button;
  }

  const cells = [];
  const board = el('div', { class: 'sdk-board', role: 'grid', 'aria-label': 'Papan Sudoku 9 x 9' });
  for (let r = 0; r < 9; r++) {
    const row = el('div', { class: 'sdk-row', role: 'row' });
    for (let c = 0; c < 9; c++) {
      const digit = el('span', { class: 'sdk-digit' });
      const marks = Array.from({ length: 9 }, () => el('span', {}));
      const noteGrid = el('span', { class: 'sdk-notes' }, marks);
      const node = el('button', { class: 'sdk-cell', type: 'button', role: 'gridcell', tabindex: '-1', 'data-cell': r * 9 + c }, [digit, noteGrid]);
      // Kolom dan baris ke-4 dan ke-8 di grid CSS dipakai garis tebal antarbox.
      node.style.gridArea = r + Math.floor(r / 3) + 1 + ' / ' + (c + Math.floor(c / 3) + 1);
      cells.push({ node, digit, marks });
      row.append(node);
    }
    board.append(row);
  }
  board.addEventListener('click', (event) => {
    const node = event.target.closest('.sdk-cell');
    if (node && canPlay()) select(Number(node.dataset.cell));
  });

  const pad = el('div', { class: 'sdk-pad', role: 'group', 'aria-label': 'Papan angka' });
  const padKeys = [];
  for (let d = 1; d <= 9; d++) {
    const left = el('span', { class: 'sdk-left' });
    const node = el('button', { class: 'sdk-key', type: 'button', 'data-digit': d }, [el('span', { class: 'sdk-key-digit' }, String(d)), left]);
    node.addEventListener('click', () => canPlay() && enter(d));
    padKeys.push({ node, left });
    pad.append(node);
  }
  const eraseButton = toolButton('erase', 'erase', 'Hapus', erase);
  eraseButton.classList.add('sdk-erase');
  pad.append(eraseButton);

  const noteButton = toolButton('note', 'note', 'Catatan', toggleNoteMode);
  const undoButton = toolButton('undo', 'undo', 'Undo', undo);
  const giveUpButton = toolButton('giveup', 'flag', 'Menyerah', onGiveUp);
  const tools = el('div', { class: 'sdk-tools', role: 'group', 'aria-label': 'Alat bantu' }, [
    noteButton,
    undoButton,
    toolButton('check', 'check', 'Cek jawaban', check),
    giveUpButton,
  ]);

  const status = el('p', { class: 'sdk-status', role: 'status', 'aria-live': 'polite' });
  const view = el('div', { class: 'sdk' }, [board, status, pad, tools]);
  shell.stage.append(view);
  // Safari di iPhone baru menampilkan :active bila ada pendengar touchstart.
  view.addEventListener('touchstart', () => {}, { passive: true });

  /** Beri tahu CSS berapa tinggi yang sudah terpakai di atas papan, supaya papan dan tombolnya
      pas di layar apa pun isi header halamannya. */
  function fit() {
    const top = Math.round(shell.stage.getBoundingClientRect().top + window.scrollY) + 'px';
    if (view.style.getPropertyValue('--sdk-top') !== top) view.style.setProperty('--sdk-top', top);
  }
  new ResizeObserver(fit).observe(document.body);
  window.addEventListener('resize', fit);
  fit();

  /* ---------- Tampilan ---------- */

  function say(text, tone) {
    status.textContent = text;
    status.dataset.tone = tone || 'info';
  }

  function sayHelp() {
    if (puzzle.detached) say(DETACHED, 'bad');
    else say(noteMode ? 'Mode catatan aktif.' : HELP);
  }

  function showLevel(level) {
    shell.setHud('level', LEVELS[level].label);
    shell.setHud('best', Supis.scores.text('sudoku-' + level));
  }

  function showTime() {
    shell.setHud('time', Supis.formatTime(clock.seconds()));
  }

  function countFilled(list) {
    return list.filter(Boolean).length;
  }

  function digitsIn(mask) {
    const list = [];
    for (let d = 1; d <= 9; d++) if (mask & (1 << (d - 1))) list.push(d);
    return list;
  }

  function cellLabel(i, info) {
    const parts = ['Baris ' + (rowOf(i) + 1), 'kolom ' + (colOf(i) + 1)];
    if (concealed) parts.push('disembunyikan');
    else if (info.value) parts.push('angka ' + info.value);
    else parts.push('kosong');
    if (!concealed) {
      if (info.given) parts.push('bawaan');
      if (!info.value && notes[i]) parts.push('catatan ' + digitsIn(notes[i]).join(' '));
      if (info.conflict) parts.push('bentrok');
      if (info.wrong) parts.push('masih salah');
      if (info.shown) parts.push(info.was ? 'jawaban benar, kamu mengisi ' + info.was : 'jawaban');
    }
    return parts.join(', ');
  }

  function render() {
    const conflicts = findConflicts(values);
    const focusDigit = concealed || revealing ? 0 : values[selected];
    const showSelection = puzzle !== null && !concealed && !revealing;

    cells.forEach(({ node, digit, marks }, i) => {
      const given = puzzle !== null && puzzle.givens[i] > 0;
      const shown = revealing && values[i] !== puzzle.solution[i];
      const info = {
        given,
        shown,
        was: shown ? values[i] : 0,
        value: shown ? puzzle.solution[i] : values[i],
        conflict: !revealing && conflicts.has(i),
        wrong: !revealing && wrong.has(i),
      };
      const visibleValue = concealed ? 0 : info.value;
      const visibleNotes = concealed || info.value ? 0 : notes[i];

      const digitText = visibleValue ? String(visibleValue) : '';
      if (digit.textContent !== digitText) digit.textContent = digitText;
      marks.forEach((mark, n) => {
        const on = Boolean(visibleNotes & (1 << n));
        const text = on ? String(n + 1) : '';
        if (mark.textContent !== text) mark.textContent = text;
        mark.classList.toggle('is-same', on && focusDigit === n + 1);
      });

      node.classList.toggle('has-notes', visibleNotes > 0);
      node.classList.toggle('is-given', given && !concealed);
      node.classList.toggle('is-peer', showSelection && PEERS[selected].includes(i));
      node.classList.toggle('is-same', showSelection && focusDigit > 0 && values[i] === focusDigit);
      node.classList.toggle('is-selected', showSelection && i === selected);
      node.classList.toggle('is-conflict', info.conflict && !concealed);
      node.classList.toggle('is-wrong', info.wrong && !concealed);
      node.classList.toggle('is-shown', shown && !concealed);
      if (info.was && !concealed) node.dataset.was = info.was;
      else delete node.dataset.was;
      node.tabIndex = i === selected ? 0 : -1;
      node.setAttribute('aria-label', cellLabel(i, info));
      node.setAttribute('aria-selected', String(showSelection && i === selected));
      node.setAttribute('aria-readonly', String(given));
      node.setAttribute('aria-invalid', String(!concealed && (info.conflict || info.wrong)));
    });

    padKeys.forEach(({ node, left }, n) => {
      const remaining = Math.max(0, 9 - values.filter((value) => value === n + 1).length);
      left.textContent = remaining;
      node.classList.toggle('is-done', remaining === 0);
      node.setAttribute('aria-label', 'Angka ' + (n + 1) + ', sisa ' + remaining);
    });

    view.classList.toggle('is-locked', revealing);
    noteButton.setAttribute('aria-pressed', String(noteMode));
    pad.classList.toggle('is-notes', noteMode);
    undoButton.setAttribute('aria-disabled', String(history.length === 0));
    shell.setHud('filled', countFilled(values) + '/81');
  }

  /* ---------- Battle ---------- */

  const PUBLISH_MS = 1500;
  let publishedAt = -PUBLISH_MS;
  let publishTimer = 0;
  let published = '';

  /** Nilai battle: kotak kosong yang sudah terisi benar. Teman hanya menerima letak yang terisi, tanpa angkanya. */
  function report() {
    shell.live(puzzle.revealed ? 0 : values.filter((value, i) => !puzzle.givens[i] && value === puzzle.solution[i]).length);
    if (!shell.net.active || publishTimer) return;
    publishTimer = setTimeout(publish, Math.max(0, publishedAt + PUBLISH_MS - performance.now()));
  }

  function publish() {
    publishTimer = 0;
    if (!puzzle || !shell.net.active) return;
    const mask = values.map((value, i) => (puzzle.givens[i] ? 1 : value ? 2 : 0)).join('');
    if (mask === published) return;
    published = mask;
    publishedAt = performance.now();
    shell.net.publish({ mask });
  }

  /* ---------- Aksi pemain ---------- */

  function canPlay() {
    return shell.state === 'playing' && !revealing;
  }

  function select(i) {
    selected = i;
    render();
    cells[i].node.focus({ preventScroll: true });
  }

  /** Ubah beberapa kotak sekaligus dan simpan keadaan lamanya sebagai satu langkah Undo. */
  function change(updates) {
    history.push(updates.map(({ i }) => ({ i, value: values[i], notes: notes[i] })));
    apply(updates);
  }

  function apply(updates) {
    for (const { i, value, notes: mask } of updates) {
      if (values[i] !== value) wrong.delete(i);
      values[i] = value;
      notes[i] = mask;
    }
    render();
    save();
    report();
  }

  function rejectGiven() {
    if (!puzzle.givens[selected]) return false;
    say('Angka bawaan tidak bisa diubah.', 'bad');
    Supis.sound.play('error');
    return true;
  }

  function enter(digit) {
    resetGiveUp();
    if (rejectGiven()) return;
    if (noteMode) enterNote(digit);
    else enterDigit(digit);
  }

  function enterNote(digit) {
    if (values[selected]) {
      say('Hapus angkanya dulu untuk menulis catatan.', 'bad');
      Supis.sound.play('error');
      return;
    }
    change([{ i: selected, value: 0, notes: notes[selected] ^ (1 << (digit - 1)) }]);
    sayHelp();
    Supis.sound.play('pencil');
  }

  function enterDigit(digit) {
    if (values[selected] === digit) return;
    const bit = 1 << (digit - 1);
    const updates = [{ i: selected, value: digit, notes: 0 }];
    for (const j of PEERS[selected]) {
      if (notes[j] & bit) updates.push({ i: j, value: values[j], notes: notes[j] & ~bit });
    }
    change(updates);
    pop(cells[selected].digit);

    if (values.every((value, i) => value === puzzle.solution[i])) {
      win();
      return;
    }
    const conflicts = findConflicts(values);
    if (values.every(Boolean)) say('Papan penuh, tapi masih ada yang salah.', 'bad');
    else if (conflicts.has(selected)) say('Angka ' + digit + ' bentrok dengan kotak lain.', 'bad');
    else sayHelp();

    const digitDone = values.filter((value) => value === digit).length === 9 && !values.some((value, i) => value === digit && conflicts.has(i));
    if (conflicts.has(selected)) Supis.sound.play('error');
    else if (digitDone) Supis.sound.play('levelup');
    else if (completesUnit(selected, conflicts)) Supis.sound.play('line');
    else Supis.sound.play('place', 0.8 + digit * 0.07); // tiap angka punya nada sendiri
  }

  /** True bila baris, kolom, atau box kotak ini sekarang penuh tanpa bentrok. */
  function completesUnit(i, conflicts) {
    return [rowOf, colOf, boxOf].some((unitOf) =>
      values.every((value, j) => unitOf(j) !== unitOf(i) || (value > 0 && !conflicts.has(j)))
    );
  }

  function erase() {
    if (rejectGiven()) return;
    if (!values[selected] && !notes[selected]) {
      say('Kotak ini sudah kosong.');
      return;
    }
    change([{ i: selected, value: 0, notes: 0 }]);
    sayHelp();
    Supis.sound.play('erase');
  }

  function undo() {
    const last = history.pop();
    if (!last) {
      say('Belum ada yang bisa dibatalkan.');
      return;
    }
    selected = last[0].i;
    apply(last);
    say('Langkah terakhir dibatalkan.');
    Supis.sound.play('undo');
  }

  function toggleNoteMode() {
    noteMode = !noteMode;
    render();
    sayHelp();
    Supis.sound.play('click');
  }

  function check() {
    const mine = values.map((_, i) => i).filter((i) => values[i] && !puzzle.givens[i]);
    if (!mine.length) {
      say('Belum ada angka yang kamu isi.');
      return;
    }
    wrong = new Set(mine.filter((i) => values[i] !== puzzle.solution[i]));
    render();
    save();
    if (wrong.size) say(wrong.size + ' angka masih salah.', 'bad');
    else say('Semua angka sejauh ini benar.', 'ok');
    Supis.sound.play(wrong.size ? 'error' : 'levelup');
  }

  // Animasi kecil saat angka ditaruh, dilewati bila pengguna memilih gerakan minimal.
  function pop(node) {
    if (Supis.reducedMotion || !node.animate) return;
    node.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 140, easing: 'ease-out' });
  }

  /* ---------- Menyerah ---------- */

  function resetGiveUp() {
    clearTimeout(confirmTimer);
    if (!giveUpButton.dataset.confirm) return;
    delete giveUpButton.dataset.confirm;
    giveUpButton.innerHTML = toolContent('flag', 'Menyerah');
  }

  function onGiveUp() {
    if (!giveUpButton.dataset.confirm) {
      giveUpButton.dataset.confirm = 'true';
      giveUpButton.innerHTML = toolContent('flag', 'Yakin?');
      say('Ketuk sekali lagi untuk menyerah.');
      Supis.sound.play('click');
      confirmTimer = setTimeout(resetGiveUp, CONFIRM_MS);
      return;
    }
    resetGiveUp();
    clock.stop();
    clearSave();
    showTime();
    revealing = true;
    puzzle.revealed = true;
    report();
    say('Ini solusinya.');
    render();
    revealTimer = setTimeout(finishGiveUp, REVEAL_MS);
  }

  function finishGiveUp() {
    view.inert = true;
    shell.finish({
      mode: puzzle.level,
      seconds: clock.seconds(),
      result: 'lose',
      title: 'Menyerah dulu',
      message: 'Tidak apa-apa. Coba puzzle lain, atau tekan Restart untuk mengulang yang ini.',
    });
  }

  /* ---------- Awal dan akhir ronde ---------- */

  function win() {
    clock.stop();
    clearSave();
    showTime();
    view.inert = true;
    say('Papan selesai.', 'ok');
    const level = puzzle.level;
    const time = Supis.formatTime(clock.seconds());
    const end = { mode: level, seconds: clock.seconds(), result: 'win', title: 'Sudoku beres!', message: 'Tingkat ' + LEVELS[level].label + ' selesai dalam ' + time + '.' };
    if (puzzle.revealed) {
      // Solusinya sudah pernah dibuka lewat Menyerah, jadi tidak adil dihitung sebagai rekor atau dibayar gold.
      end.track = false;
      end.message += ' Rekor dan gold tidak dihitung karena solusinya sudah dibuka.';
    } else if (puzzle.solved) {
      end.track = false;
      end.message += ' Rekor dan gold tidak dihitung karena puzzle ini sudah pernah kamu selesaikan.';
    } else if (puzzle.detached) {
      end.message += ' Rekor tidak dicatat karena Sudoku juga dibuka di tab lain.';
    } else {
      end.score = clock.seconds();
      end.scoreKey = 'sudoku-' + level;
    }
    puzzle.solved = true;
    shell.finish(end);
    showLevel(level);
  }

  function resetRound() {
    clearTimeout(revealTimer);
    resetGiveUp();
    values = puzzle ? puzzle.givens.slice() : new Array(81).fill(0);
    notes = new Array(81).fill(0);
    wrong = new Set();
    history = [];
    noteMode = false;
    concealed = false;
    revealing = false;
    selected = puzzle ? values.indexOf(0) : 40;
  }

  function onStart({ reason, options }) {
    setOffer(null);
    // Restart memakai tingkat puzzle itu sendiri, walau pilihan di layar akhir sudah diganti.
    if (reason === 'restart' && puzzle) restartPuzzle();
    else if (reason === 'start' && options.resume === 'continue') continuePuzzle(options.difficulty);
    else newPuzzle(options.difficulty, reason === 'battle');
    view.inert = false;
    showLevel(puzzle.level);
    select(selected);
    clock.start();
    showTime();
    saving = !puzzle.detached;
    if (saving) writeSave();
    report();
  }

  function newPuzzle(level, isBattle) {
    saveKey = profileKey();
    puzzle = generate(level, isBattle);
    clock.reset();
    resetRound();
    sayHelp();
  }

  /** Waktu tetap jalan, karena angka yang sudah ketemu bisa diisi ulang dalam sekejap.
      Baru mulai dari nol bila puzzle ini memang sudah tidak dihitung untuk rekor. */
  function restartPuzzle() {
    const unranked = puzzle.revealed || puzzle.solved;
    if (unranked) clock.reset();
    resetRound();
    if (unranked || puzzle.detached) sayHelp();
    else say('Papan dikosongkan. Waktunya tetap jalan.');
  }

  function continuePuzzle(level) {
    const data = readSave();
    if (!data) {
      newPuzzle(level);
      say('Puzzle tersimpan sudah tidak ada, jadi ini puzzle baru.');
      return;
    }
    saveKey = profileKey();
    puzzle = { level: data.level, givens: data.givens, solution: data.solution, revealed: data.revealed === true, solved: data.solved === true };
    resetRound();
    values = data.values;
    notes = data.notes;
    wrong = new Set(data.wrong);
    if (cells[data.selected]) selected = data.selected;
    clock.reset();
    clock.total = data.elapsed;
    say('Puzzle dilanjutkan dari ' + Supis.formatTime(clock.seconds()) + '.', 'ok');
  }

  /* ---------- Layar Start ---------- */

  function onReady() {
    // Dari tombol "Puzzle baru" progresnya tetap tersimpan sampai puzzle baru benar-benar dimulai.
    const leaving = puzzle !== null;
    clock.stop();
    save();
    saving = false;
    puzzle = null;
    clock.reset();
    resetRound();
    view.inert = true;
    offeredKey = profileKey();
    setOffer(readSave());
    shell.options.resume = offer && !leaving ? 'continue' : 'new';
    if (shell.options.resume === 'continue') shell.options.difficulty = offer.level;
    say('');
    render();
    showChoice();
  }

  function setOffer(data) {
    offer = data;
    startOptions.splice(0, startOptions.length, ...(offer ? [resumeOption, levelOption] : [levelOption]));
    intro.text = offer
      ? 'Puzzle ' + LEVELS[offer.level].label + ' kamu belum selesai: ' + countFilled(offer.values) + ' dari 81 kotak terisi, waktu ' + Supis.formatTime(offer.elapsed / 1000) + '.'
      : INTRO;
  }

  function onOption(id, value) {
    if (id === 'resume' && value === 'continue') choose('difficulty', offer.level);
    if (id === 'difficulty' && offer && value !== offer.level) choose('resume', 'new');
    if (shell.state === 'ready') showChoice();
    else showLevel(value);
  }

  // Memilih tingkat lain berarti puzzle baru, dan sebaliknya "Lanjutkan" memakai tingkat yang tersimpan.
  function choose(id, value) {
    shell.options[id] = value;
    shell.root.querySelector('input[name="opt-' + id + '"][value="' + value + '"]').checked = true;
  }

  /** HUD di layar Start mengikuti pilihan: progres tersimpan, atau puzzle baru. */
  function showChoice() {
    const saved = offer && shell.options.resume === 'continue' ? offer : null;
    showLevel(shell.options.difficulty);
    shell.setHud('time', Supis.formatTime(saved ? saved.elapsed / 1000 : 0));
    shell.setHud('filled', (saved ? countFilled(saved.values) : 0) + '/81');
  }

  /* ---------- Perubahan dari luar: tab lain, akun, tombol kembali browser ---------- */

  // Tawaran di layar Start disusun ulang bila simpanannya muncul, hilang, atau milik profil lain.
  function refreshOffer() {
    if (shell.state !== 'ready') return;
    if (profileKey() === offeredKey && Boolean(readSave()) === Boolean(offer)) return;
    shell.ready();
  }

  window.addEventListener('storage', () => {
    checkOwner();
    refreshOffer();
  });
  document.addEventListener('supis:account', refreshOffer);
  window.addEventListener('pagehide', save);
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    if (saving && !ownsSave()) location.reload(); // halaman lama, puzzlenya sudah dilanjutkan di halaman lain
    else refreshOffer();
  });

  /* ---------- Keyboard ---------- */

  const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  const ERASE_KEYS = ['Backspace', 'Delete', 'Digit0', 'Numpad0'];

  shell.onKey((code, { repeat }) => {
    if (!canPlay()) return false;
    if (ARROWS[code]) {
      const [dr, dc] = ARROWS[code];
      const row = Math.min(8, Math.max(0, rowOf(selected) + dr));
      const col = Math.min(8, Math.max(0, colOf(selected) + dc));
      select(row * 9 + col);
      return true;
    }
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    if (!digit && !ERASE_KEYS.includes(code) && code !== 'KeyN') return false;
    if (repeat) return true;
    if (digit) {
      enter(Number(digit[1]));
    } else {
      resetGiveUp();
      if (code === 'KeyN') toggleNoteMode();
      else erase();
    }
    return true;
  });

  // Interval hanya menyegarkan angka di HUD, bukan sumber waktunya.
  setInterval(() => {
    if (shell.state !== 'playing') return;
    showTime();
    if (performance.now() - savedAt > SAVE_EVERY_MS) save();
  }, 250);

  /* ---------- AI ---------- */

  // AI tahu solusinya, jadi yang dibatasi kecepatannya: mencari satu kotak selama pemain biasa,
  // mulai dari kotak yang paling mudah, dan sesekali salah isi lalu memperbaikinya.
  const HARDER = { easy: 1, medium: 1.2, hard: 1.45 };
  const brain = { puzzle: null, wait: 0, target: -1, digit: 0, slips: [] };

  const candidatesAt = (i) => digitsIn(ALL_DIGITS & ~PEERS[i].reduce((mask, j) => (values[j] ? mask | (1 << (values[j] - 1)) : mask), 0));

  /** Kotak berikutnya: memperbaiki yang salah bila sudah waktunya, atau kotak kosong yang paling mudah di dekat kotak terakhir. */
  function pickCell(ai) {
    for (const slip of brain.slips) slip.left -= 1;
    const empty = values.flatMap((value, i) => (value ? [] : i));
    const slip = brain.slips.findIndex((item) => item.left <= 0 || !empty.length);
    if (slip >= 0) return { i: brain.slips.splice(slip, 1)[0].i, effort: 0.7 };
    let best = null;
    for (const i of empty) {
      const options = candidatesAt(i).length;
      const cost = options * 3 + Math.hypot(rowOf(i) - rowOf(selected), colOf(i) - colOf(selected)) * 0.4 + ai.rand() * 3;
      if (!best || cost < best.cost) best = { i, cost, effort: 0.6 + 0.2 * Math.min(4, options) };
    }
    return best;
  }

  shell.bot((dt, ai) => {
    if (brain.puzzle !== puzzle) Object.assign(brain, { puzzle, wait: 0.5, target: -1, slips: [] });
    brain.wait -= dt;
    if (brain.wait > 0 || !canPlay()) return;
    if (brain.target >= 0) {
      enter(brain.digit);
      brain.target = -1;
      brain.wait = 0.5;
      return;
    }
    const next = pickCell(ai);
    if (!next) return;
    const right = puzzle.solution[next.i];
    const others = candidatesAt(next.i).filter((digit) => digit !== right);
    const slips = values[next.i] === 0 && others.length > 0 && ai.rand() < (1 - ai.skill) * 0.2;
    brain.target = next.i;
    brain.digit = slips ? others[Math.floor(ai.rand() * others.length)] : right;
    if (slips) brain.slips.push({ i: next.i, left: 2 + Math.floor(ai.rand() * 5) });
    select(next.i);
    brain.wait = (24.6 - 20 * ai.skill) * HARDER[puzzle.level] * next.effort * (0.6 + 0.8 * ai.rand());
  });

  shell.ready();
})();
