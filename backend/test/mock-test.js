/* Uji Code.gs di Node dengan tiruan layanan Google, tanpa dependensi: node backend/test/mock-test.js
   Tiruan Sheets sengaja galak: teks mirip angka/tanggal diubah, rumus dijalankan, dan baris di luar batas sheet ditolak. */
'use strict';

const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

/* ---------- Tiruan layanan Google ---------- */

function createMocks() {
  const clock = { offset: 0 };
  class MockDate extends Date {
    constructor(...args) {
      if (args.length) super(...args);
      else super(Date.now() + clock.offset);
    }
    static now() {
      return Date.now() + clock.offset;
    }
  }

  const sheets = new Map();
  const props = new Map();
  const cache = new Map();
  const lock = { held: false, busy: false, dirty: false };
  const problems = []; // rumus yang lolos, tulisan tanpa lock, lock dilepas sebelum flush
  const calls = { cellsRead: 0 };

  /** Yang dilakukan Sheets pada nilai yang ditulis lewat script. */
  function coerce(value, format) {
    if (typeof value !== 'string') return format === '@' && typeof value === 'number' ? String(value) : value;
    if (value.startsWith("'")) return value.slice(1);
    if (/^[=+]/.test(value)) {
      problems.push('rumus tertulis: ' + value);
      return '#ERROR!';
    }
    if (format === '@' || value === '') return value;
    if (/^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(value)) return Number(value);
    if (/^(true|false)$/i.test(value)) return value.toLowerCase() === 'true';
    if (/^\d{1,4}[-/]\d{1,2}([-/]\d{1,4})?(T[\d:.]+Z?)?$/.test(value) && !isNaN(Date.parse(value))) return new Date(value);
    return value;
  }

  class Range {
    constructor(sheet, row, col, rows, cols) {
      if (row < 1 || col < 1 || rows < 1 || cols < 1 || row + rows - 1 > sheet.maxRows || col + cols - 1 > sheet.maxCols) {
        throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
      }
      Object.assign(this, { sheet, row, col, rows, cols });
    }
    each(fn) {
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) fn(this.row - 1 + r, this.col - 1 + c, r, c);
    }
    getValues() {
      const out = Array.from({ length: this.rows }, () => Array(this.cols));
      calls.cellsRead += this.rows * this.cols;
      this.each((y, x, r, c) => {
        const value = (this.sheet.rows[y] || [])[x];
        out[r][c] = value === undefined ? '' : value;
      });
      return out;
    }
    setValues(values) {
      assert.strictEqual(values.length, this.rows, 'jumlah baris setValues');
      values.forEach((row) => assert.strictEqual(row.length, this.cols, 'jumlah kolom setValues'));
      this.each((y, x, r, c) => this.sheet.write(y, x, values[r][c]));
      return this;
    }
    setValue(value) {
      this.sheet.write(this.row - 1, this.col - 1, value);
      return this;
    }
    setNumberFormats(formats) {
      this.each((y, x, r, c) => this.sheet.formats.set(y + ':' + x, formats[r][c]));
      return this;
    }
    clearContent() {
      this.each((y, x) => this.sheet.write(y, x, ''));
      return this;
    }
  }

  class Sheet {
    constructor(name) {
      Object.assign(this, { name, rows: [], formats: new Map(), maxRows: 1000, maxCols: 26, frozen: 0 });
    }
    write(y, x, value) {
      if (this.name !== 'Log' && this.rows.length) {
        if (!lock.held && y > 0) problems.push('menulis ' + this.name + ' tanpa lock');
        lock.dirty = true;
      }
      while (this.rows.length <= y) this.rows.push([]);
      this.rows[y][x] = coerce(value, this.formats.get(y + ':' + x));
    }
    getLastRow() {
      for (let y = this.rows.length; y > 0; y--) {
        if ((this.rows[y - 1] || []).some((value) => value !== '' && value !== undefined)) return y;
      }
      return 0;
    }
    getMaxRows() { return this.maxRows; }
    getMaxColumns() { return this.maxCols; }
    insertRowsAfter(after, count) { this.maxRows += count; }
    deleteColumns(from, count) { this.maxCols -= count; }
    deleteRows(from, count) {
      this.rows.splice(from - 1, count);
      this.maxRows -= count;
    }
    setFrozenRows(count) { this.frozen = count; }
    appendRow(values) {
      const y = this.getLastRow();
      if (y + 1 > this.maxRows) this.maxRows = y + 1;
      values.forEach((value, x) => this.write(y, x, value));
    }
    getRange(row, col, rows = 1, cols = 1) { return new Range(this, row, col, rows, cols); }
  }

  const spreadsheet = {
    getSheetByName: (name) => sheets.get(name) || null,
    insertSheet(name) {
      sheets.set(name, new Sheet(name));
      return sheets.get(name);
    },
  };
  const signed = (buffer) => Array.from(buffer, (byte) => (byte > 127 ? byte - 256 : byte));

  const globals = {
    Date: MockDate,
    console: { log() {}, error: (message) => problems.push('error server: ' + message) },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => spreadsheet,
      flush() { lock.dirty = false; },
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'utf8' },
      getUuid: () => crypto.randomUUID(),
      computeDigest(algorithm, value) {
        const input = typeof value === 'string' ? Buffer.from(value, 'utf8') : Buffer.from(value.map((byte) => byte & 255));
        return signed(crypto.createHash(algorithm).update(input).digest());
      },
      base64Encode: (bytes) => Buffer.from(bytes.map((byte) => byte & 255)).toString('base64'),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (key) => (props.has(key) ? props.get(key) : null),
        setProperty: (key, value) => props.set(key, String(value)),
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get(key) {
          assert.ok(key.length <= 250, 'kunci cache terlalu panjang');
          const item = cache.get(key);
          return item && item.until > MockDate.now() ? item.value : null;
        },
        put(key, value, ttl) {
          assert.ok(ttl >= 1 && ttl <= 21600, 'TTL cache di luar batas: ' + ttl);
          cache.set(key, { value: String(value), until: MockDate.now() + ttl * 1000 });
        },
        remove: (key) => cache.delete(key),
      }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock() {
          if (lock.busy || lock.held) throw new Error('Lock timeout');
          lock.held = true;
        },
        releaseLock() {
          if (lock.dirty) problems.push('lock dilepas sebelum flush');
          lock.held = false;
        },
      }),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text) => ({
        setMimeType() { return this; },
        getContent: () => text,
      }),
    },
  };
  return { sheets, props, cache, lock, clock, problems, calls, globals };
}

/** Muat Code.gs yang asli di atas tiruan. Dipakai juga oleh server uji end-to-end.
    source: isi Code.gs lain, misalnya versi lama. */
function load(source) {
  const mocks = createMocks();
  const context = vm.createContext(mocks.globals);
  vm.runInContext(source || fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8'), context, { filename: 'Code.gs' });
  const raw = (contents) => JSON.parse(context.doPost({ postData: { contents } }).getContent());
  return Object.assign({ context, raw, post: (payload) => raw(JSON.stringify(payload)) }, mocks);
}

module.exports = { load };

/* ---------- Uji ---------- */

function run() {
  const app = load();
  const { post, raw, sheets, clock, problems, cache, lock } = app;
  let count = 0;
  const test = (name, fn) => {
    fn();
    assert.deepStrictEqual(problems, [], name);
    count += 1;
    console.log('ok  ' + name);
  };
  const rows = (name) => sheets.get(name).rows.slice(1).filter((row) => row.some((value) => value !== '' && value !== undefined));
  const secret = () => 'Uji' + crypto.randomBytes(6).toString('hex') + '7';
  const mail = (name) => name + '.' + crypto.randomBytes(4).toString('hex') + '@example.invalid';
  const register = (name, email, password, more) => post(Object.assign({ action: 'register', name, email, password }, more));
  const entry = (more) => Object.assign({
    id: crypto.randomUUID(), game: 'snake', mode: '', result: 'over', score: 50, seconds: 12, at: new Date(MNow() - 60000).toISOString(),
  }, more);
  const MNow = () => Date.now() + clock.offset;
  const save = (token, entries) => post({ action: 'saveHistory', token, entries });
  const HOUR = 3600000;
  const GAMES = ['tambang-kilau', 'pusaran-permata', 'gelembung-sihir', 'panah-angin', 'koki-kilat', 'taktik-ranjau', 'labirin-cahaya', 'golf-mini', 'jatuh-warna', 'serbu-bintang', 'benteng-prisma', 'menara-gema', 'laga-pantul', 'kilat-kartu', 'lompat-awan', 'orbit-rona', 'raja-palung', 'embun-langit', 'snake', 'tictactoe', 'space-shooter', 'flappy-bird', 'sudoku', 'block-puzzle', 'mini-racing', 'endless-runner', 'fruit-merge', 'tower-stack'];
  const buy = (token, game, skin) => post({ action: 'buy', token, game, skin });
  const purse = (token) => {
    const { gold, purchases } = post({ action: 'history', token });
    return { gold, purchases };
  };
  // Ronde Snake yang nilainya tepat sekian gold (maksimal 60 per ronde).
  const earn = (token, gold) => {
    const list = [];
    for (let left = gold; left > 0; left -= 60) list.push(entry({ score: Math.min(60, left) * 20 }));
    assert.strictEqual(save(token, list).saved.length, list.length);
  };

  const budi = { email: mail('budi'), password: secret() };
  const secrets = [budi.password];

  test('doGet menjawab', () => {
    assert.deepStrictEqual(JSON.parse(app.context.doGet().getContent()), { ok: true, service: 'supis-game', games: GAMES, features: ['history', 'gold', 'skins', 'levels'] });
  });

  test('sebelum setup(): pesan umum, tanpa detail', () => {
    const answer = register('Budi', budi.email, budi.password);
    assert.strictEqual(answer.ok, false);
    assert.ok(!/setup|pepper/i.test(answer.error));
    problems.length = 0; // error-nya memang tercatat di log eksekusi
  });

  test('setup() membuat semua tab dan pepper, aman diulang', () => {
    assert.strictEqual(app.context.setup().pepperCreated, true);
    const pepper = app.props.get('AUTH_PEPPER');
    assert.ok(pepper.length >= 64);
    assert.strictEqual(app.context.setup().pepperCreated, false);
    assert.strictEqual(app.props.get('AUTH_PEPPER'), pepper);
    assert.deepStrictEqual([...sheets.keys()], ['Users', 'Sessions', 'Log', 'History', 'Purchases']);
    sheets.delete('Purchases'); // seperti Sheet yang disiapkan sebelum versi 4: tab ini harus dibuat sendiri saat dibutuhkan
    assert.deepStrictEqual(sheets.get('History').rows, [['entry_id', 'user_id', 'game', 'mode', 'result', 'score', 'seconds', 'played_at', 'received_at']]);
    sheets.forEach((sheet) => {
      assert.strictEqual(sheet.frozen, 1);
      assert.strictEqual(sheet.maxCols, sheet.rows[0].length);
    });
  });

  test('permintaan rusak ditolak dengan rapi', () => {
    for (const contents of ['', 'bukan json', 'null', '[]', '3', '{"action":"hapus"}', '{"action":"constructor"}', '{"action":"__proto__"}', '{}', '"' + 'x'.repeat(100001) + '"']) {
      assert.strictEqual(raw(contents).ok, false, contents.slice(0, 40));
    }
    assert.strictEqual(JSON.parse(app.context.doPost().getContent()).ok, false);
  });

  test('register: hasil, normalisasi, dan masa sesi', () => {
    const answer = register('  Budi   Santoso ', '  ' + budi.email.toUpperCase() + ' ', budi.password, { sessionDays: 30 });
    assert.strictEqual(answer.ok, true);
    assert.deepStrictEqual(Object.keys(answer.user), ['id', 'name', 'email']);
    assert.strictEqual(answer.user.name, 'Budi Santoso');
    assert.strictEqual(answer.user.email, budi.email);
    assert.ok(Math.abs(Date.parse(answer.expiresAt) - Date.now() - 30 * 24 * HOUR) < 60000);
    Object.assign(budi, { token: answer.token, id: answer.user.id });
    secrets.push(answer.token);
  });

  test('register: input salah dan email ganda', () => {
    const bad = [['B', mail('a'), secret()], ['x'.repeat(61), mail('a'), secret()], ['Budi', 'bukan-email', secret()], ['Budi', 'a b@c.id', secret()],
      ['Budi', mail('a'), 'pendek1'], ['Budi', mail('a'), 'tanpaangka'], ['Budi', mail('a'), '1234567890'], ['Budi', mail('a'), 'a1'.repeat(65)],
      [null, mail('a'), secret()], [{}, [], 12345678], ['\u0000\u0007\u202e ', mail('a'), secret()]];
    for (const [name, email, password] of bad) assert.strictEqual(register(name, email, password).ok, false);
    assert.match(register('Orang lain', budi.email.toUpperCase(), secret()).error, /sudah terdaftar/);
    assert.strictEqual(rows('Users').length, 1);
  });

  test('login: benar, salah, dan email tak dikenal', () => {
    const good = post({ action: 'login', email: ' ' + budi.email.toUpperCase(), password: budi.password });
    assert.strictEqual(good.ok, true);
    assert.notStrictEqual(good.token, budi.token);
    assert.deepStrictEqual(good.user, { id: budi.id, name: 'Budi Santoso', email: budi.email });
    assert.strictEqual(Number(rows('Users')[0][7]), 2);
    const wrong = post({ action: 'login', email: budi.email, password: secret() });
    const unknown = post({ action: 'login', email: mail('siapa'), password: secret() });
    assert.deepStrictEqual(wrong, unknown);
    for (const password of [undefined, null, '', 5, {}, 'x'.repeat(500)]) assert.strictEqual(post({ action: 'login', email: budi.email, password }).error, wrong.error);
    assert.strictEqual(post({ action: 'login', email: budi.email, password: budi.password }).ok, true);
  });

  test('lima kali salah: terkunci 15 menit, lalu normal lagi', () => {
    const email = mail('kunci');
    const password = secret();
    register('Kunci', email, password);
    const wrong = () => post({ action: 'login', email, password: 'Salah12345' });
    for (let i = 0; i < 4; i++) assert.strictEqual(wrong().code, undefined);
    assert.strictEqual(wrong().code, 'locked');
    assert.strictEqual(post({ action: 'login', email, password }).code, 'locked');
    assert.strictEqual(post({ action: 'login', email: budi.email, password: budi.password }).ok, true, 'akun lain tidak ikut terkunci');
    clock.offset += 16 * 60000;
    assert.strictEqual(post({ action: 'login', email, password }).ok, true);
    assert.strictEqual(wrong().code, undefined, 'hitungan mulai dari nol lagi');
  });

  test('nama aneh: rumus, HTML, angka, tanggal, boolean', () => {
    const names = ['=HYPERLINK("http://example.invalid","klik")', '+1234', '-2+3', '@SUM(A1)', '<img src=x onerror=alert(1)>', '0812', '1-2', '2024-01-02', 'TRUE', '1e5', "O'Neil", '小明'];
    for (const name of names) {
      const email = mail('nama');
      const password = secret();
      const reg = register(name, email, password);
      assert.strictEqual(reg.user.name, name);
      assert.strictEqual(post({ action: 'login', email, password }).user.name, name, 'nama utuh setelah dibaca dari sheet');
      assert.strictEqual(post({ action: 'session', token: reg.token }).user.name, name);
    }
    const plus = '+aneh' + mail('x');
    register('Plus', plus, budi.password);
    assert.strictEqual(post({ action: 'login', email: plus, password: budi.password }).user.email, plus);
  });

  test('batas pendaftaran per jam', () => {
    let refused = 0;
    for (let i = 0; i < 25; i++) if (!register('Spam', mail('spam'), secret()).ok) refused += 1;
    assert.ok(refused > 0);
    assert.ok(rows('Users').length <= 30);
    clock.offset += 61 * 60000;
    assert.strictEqual(register('Boleh lagi', mail('lagi'), secret()).ok, true);
  });

  test('session: berlaku, palsu, dan tanpa token', () => {
    assert.strictEqual(post({ action: 'session', token: budi.token }).user.id, budi.id);
    for (const token of [undefined, null, '', 'x', 'x'.repeat(80), 'y'.repeat(5000), {}, 7]) {
      for (const action of ['session', 'history', 'changePassword']) assert.strictEqual(post({ action, token }).code, 'session');
      assert.strictEqual(save(token, []).code, 'session');
    }
  });

  test('saveHistory: tersimpan sekali walau dikirim berulang', () => {
    const list = [entry({ score: 120 }), entry({ game: 'sudoku', mode: 'easy', result: 'win', score: 300, seconds: 300 }), entry({ game: 'tictactoe', mode: 'hard', result: 'draw', score: null })];
    const ids = list.map((item) => item.id);
    for (let i = 0; i < 3; i++) assert.deepStrictEqual(save(budi.token, list), { ok: true, saved: ids, rejected: [], games: GAMES });
    assert.strictEqual(rows('History').length, 3);
    const more = entry();
    assert.deepStrictEqual(save(budi.token, [list[0], more, more]).saved, [ids[0], more.id]);
    assert.strictEqual(rows('History').length, 4);
    assert.deepStrictEqual(save(budi.token, []), { ok: true, saved: [], rejected: [], games: GAMES });
  });

  test('saveHistory: entri buruk ditolak satu per satu, yang baik tetap masuk', () => {
    const before = rows('History').length;
    const bad = [{ game: 'catur' }, { game: 'constructor' }, { mode: 'hard' }, { game: 'sudoku', mode: 'two' }, { result: 'menang' }, { score: -1 }, { score: 1e9 }, { score: '50' },
      { score: NaN, seconds: null }, { seconds: 'x' }, { at: 'kemarin' }, { at: '2026-13-45T00:00:00Z' }, { at: 5 }, { id: 'pendek' }, { id: '=1+1=1+1' }, { id: '-abcdefgh' }, { id: 'x'.repeat(65) },
      { game: 'sudoku', mode: 'easy', result: 'win', score: 0 }, { mode: ['easy'] }, { result: null }].map(entry);
    const good = [entry(), entry({ mode: undefined }), entry({ score: 10.4, seconds: -5 })];
    const answer = save(budi.token, bad.concat(good, [null, 5, 'x', {}, []]));
    assert.deepStrictEqual(answer.saved, good.map((item) => item.id));
    assert.deepStrictEqual(answer.rejected, bad.map((item) => item.id));
    assert.strictEqual(rows('History').length, before + 3);
    assert.strictEqual(save(budi.token, 'x').ok, false);
    assert.strictEqual(save(budi.token, Array.from({ length: 51 }, () => entry())).ok, false);
  });

  test('saveHistory: jam perangkat ngawur memakai jam server', () => {
    const future = entry({ at: new Date(MNow() + 400 * 24 * HOUR).toISOString() });
    const past = entry({ at: '1970-01-01T00:00:00.000Z' });
    const zone = entry({ at: '2025-01-01T07:00:00+07:00' });
    assert.strictEqual(save(budi.token, [future, past, zone]).saved.length, 3);
    const byId = Object.fromEntries(post({ action: 'history', token: budi.token }).entries.map((item) => [item.id, item]));
    for (const item of [future, past]) assert.ok(Math.abs(Date.parse(byId[item.id].at) - MNow()) < 5000);
    assert.strictEqual(byId[zone.id].at, '2025-01-01T00:00:00.000Z');
  });

  const siti = { email: mail('siti'), password: secret() };
  test('id yang mirip angka, dan id sama milik dua pengguna', () => {
    const reg = register('Siti', siti.email, siti.password);
    Object.assign(siti, { token: reg.token, id: reg.user.id });
    const odd = ['0000012345678', '12345678901234567890', '1234567e5', '2024-01-02'].map((id) => entry({ id }));
    for (const user of [budi, siti]) for (let i = 0; i < 2; i++) assert.strictEqual(save(user.token, odd).saved.length, 4);
    for (const item of odd) assert.strictEqual(rows('History').filter((row) => row[0] === item.id).length, 2);
  });

  test('history: urutan, ringkasan, rekor, dan terpisah per pengguna', () => {
    const list = [
      entry({ id: 'sitirow-1', score: 90, seconds: 10, at: '2026-01-03T00:00:00.000Z' }),
      entry({ id: 'sitirow-2', game: 'sudoku', mode: 'hard', result: 'win', score: 700, seconds: 700, at: '2026-01-01T00:00:00.000Z' }),
      entry({ id: 'sitirow-3', game: 'sudoku', mode: 'hard', result: 'win', score: 650, seconds: 650, at: '2026-01-02T00:00:00.000Z' }),
      entry({ id: 'sitirow-4', game: 'sudoku', mode: 'hard', result: 'lose', score: null, seconds: 5, at: '2026-01-04T00:00:00.000Z' }),
      entry({ id: 'sitirow-5', game: 'sudoku', mode: 'hard', result: 'lose', score: 3, seconds: 3, at: '2026-01-05T00:00:00.000Z' }),
      entry({ id: 'sitirow-6', game: 'tictactoe', mode: 'easy', result: 'win', score: 4, seconds: 9, at: '2026-01-06T00:00:00.000Z' }),
      entry({ id: 'sitirow-7', game: 'flappy-bird', result: 'over', score: 0, seconds: 2, at: '2026-01-07T00:00:00.000Z' }),
    ];
    save(siti.token, list);
    const answer = post({ action: 'history', token: siti.token });
    assert.deepStrictEqual(answer.entries.map((item) => item.id).filter((id) => id.startsWith('sitirow')), [7, 6, 5, 4, 1, 3, 2].map((n) => 'sitirow-' + n));
    assert.deepStrictEqual(answer.entries.find((item) => item.id === 'sitirow-3'), list[2]);
    assert.deepStrictEqual(answer.bests, { snake: 90, tictactoe: 4, 'sudoku-hard': 650 });
    assert.deepStrictEqual(answer.summary.games.sudoku, { plays: 4, wins: 2, lastAt: '2026-01-05T00:00:00.000Z' });
    assert.strictEqual(answer.summary.plays, 11);
    assert.strictEqual(answer.summary.seconds, 10 + 700 + 650 + 5 + 3 + 9 + 2 + 4 * 12);
    assert.ok(!answer.entries.some((item) => 'user_id' in item || 'userId' in item));
  });

  test('game versi 3: diterima, mode diperiksa, rekor dan ringkasannya ikut', () => {
    const email = mail('tono');
    const { token } = register('Tono', email, secret());
    const good = [
      entry({ game: 'block-puzzle', score: 1240 }), entry({ game: 'block-puzzle', score: 980 }),
      entry({ game: 'mini-racing', mode: 'car', score: 3000 }), entry({ game: 'mini-racing', mode: 'bike', score: 4100 }),
      entry({ game: 'endless-runner', score: 2875, seconds: 131 }), entry({ game: 'endless-runner', score: 0 }),
    ];
    const bad = [
      entry({ game: 'block-puzzle', mode: 'easy' }), entry({ game: 'mini-racing', mode: 'truck' }), entry({ game: 'endless-runner', mode: 'car' }),
      entry({ game: 'endless-runner', score: 10000001 }), entry({ game: 'block-puzzle', score: -1 }),
    ];
    const answer = save(token, good.concat(bad));
    assert.deepStrictEqual(answer.saved, good.map((item) => item.id));
    assert.deepStrictEqual(answer.rejected, bad.map((item) => item.id));
    assert.deepStrictEqual(answer.games, GAMES);
    assert.deepStrictEqual(save(token, bad).games, GAMES, 'daftar game ikut walau semuanya ditolak');
    const history = post({ action: 'history', token });
    assert.deepStrictEqual(history.games, GAMES);
    assert.deepStrictEqual(history.bests, { 'block-puzzle': 1240, 'mini-racing': 4100, 'endless-runner': 2875 });
    assert.strictEqual(history.summary.games['mini-racing'].plays, 2);
    assert.strictEqual(history.entries.find((item) => item.score === 4100).mode, 'bike');
  });

  test('game versi 4: Fruit Merge dan Tower Stack diterima', () => {
    const { token } = register('dina', 'dina@pemain.invalid', secret());
    const good = [entry({ game: 'fruit-merge', score: 2450 }), entry({ game: 'tower-stack', score: 31 }), entry({ game: 'tower-stack', score: 0 })];
    const bad = [entry({ game: 'fruit-merge', mode: 'easy' }), entry({ game: 'tower-stack', score: 100001 })];
    const answer = save(token, good.concat(bad));
    assert.deepStrictEqual(answer.saved, good.map((item) => item.id));
    assert.deepStrictEqual(answer.rejected, bad.map((item) => item.id));
    const history = post({ action: 'history', token });
    assert.deepStrictEqual(history.bests, { 'fruit-merge': 2450, 'tower-stack': 31 });
    assert.strictEqual(history.gold, 24 + 6);
    assert.deepStrictEqual(history.purchases, []);
  });

  test('versi 5: batas level, hasil, gold, dan bintang terbaik dari semua ronde', () => {
    const { token } = register('nuri', 'nuri@pemain.invalid', secret());
    const orbit = (mode, result = 'win') => entry({ game: 'orbit-rona', mode, result, score: 1800 });
    const dew = (mode, score = 900) => entry({ game: 'embun-langit', mode, score, result: 'win' });
    const good = [orbit('lv50-s3'), orbit('lv50-s1'), orbit('lv2-s0', 'lose'), dew('lv24-s3'), entry({ game: 'raja-palung', score: 1200 })];
    const bad = [orbit(''), orbit('lv51-s2'), orbit('lv0-s3'), orbit('lv1-s0'), orbit('lv1-s4'), orbit('lv2-s1', 'lose'), dew('lv25-s3'), dew('lv1-s2')];
    const answer = save(token, good.concat(bad));
    assert.deepStrictEqual(answer.saved, good.map((item) => item.id));
    assert.deepStrictEqual(answer.rejected, bad.map((item) => item.id));
    assert.strictEqual(purse(token).gold, 49);
    for (let i = 0; i < 6; i++) save(token, Array.from({ length: 50 }, () => entry({ at: new Date(MNow() - 1000).toISOString() })));
    const history = post({ action: 'history', token });
    assert.ok(!history.entries.some((item) => item.game === 'orbit-rona'));
    assert.deepStrictEqual(history.summary.games['orbit-rona'].stars, { 50: 3 });
    assert.deepStrictEqual(history.summary.games['embun-langit'].stars, { 24: 3 });
    assert.strictEqual(history.bests['raja-palung'], 1200);
  });

  test('versi 6: 5 game baru, batas level, bintang terbaik, gold, dan skinnya', () => {
    const { token } = register('v6uji', 'v6uji@pemain.invalid', secret());
    const good = [
      entry({ game: 'benteng-prisma', mode: 'lv20-s3', result: 'win', score: 4400 }),
      entry({ game: 'menara-gema', mode: 'lv15-s2', result: 'win', score: 3000 }),
      entry({ game: 'laga-pantul', mode: 'lv20-s3', result: 'win', score: 4000 }),
      entry({ game: 'kilat-kartu', mode: 'lv20-s3', result: 'win', score: 3200 }),
      entry({ game: 'lompat-awan', mode: 'lv20-s2', result: 'win', score: 3600 }),
      entry({ game: 'menara-gema', mode: 'lv1-s0', result: 'lose', score: 150 }),
    ];
    const bad = [
      entry({ game: 'benteng-prisma', mode: 'lv21-s3', result: 'win', score: 1000 }),
      entry({ game: 'menara-gema', mode: 'lv16-s1', result: 'win', score: 1000 }),
      entry({ game: 'laga-pantul', mode: 'lv1-s0', result: 'win', score: 1000 }),
      entry({ game: 'kilat-kartu', mode: 'lv1-s2', result: 'lose', score: 1000 }),
      entry({ game: 'lompat-awan', mode: '', result: 'over', score: 1000 }),
    ];
    const answer = save(token, good.concat(bad));
    assert.deepStrictEqual(answer.saved, good.map((item) => item.id));
    assert.deepStrictEqual(answer.rejected, bad.map((item) => item.id));
    // Gold: 20 + 20 + 20 + 20 + 20 + 1 = 101
    assert.strictEqual(purse(token).gold, 101);
    const history = post({ action: 'history', token });
    assert.deepStrictEqual(history.summary.games['benteng-prisma'].stars, { 20: 3 });
    assert.deepStrictEqual(history.summary.games['menara-gema'].stars, { 15: 2 });
    assert.deepStrictEqual(history.summary.games['laga-pantul'].stars, { 20: 3 });
    assert.deepStrictEqual(history.summary.games['kilat-kartu'].stars, { 20: 3 });
    assert.deepStrictEqual(history.summary.games['lompat-awan'].stars, { 20: 2 });
  });

  test('versi 7: 10 game baru, batas level, bintang terbaik, dan gold', () => {
    const { token } = register('v7uji', 'v7uji@pemain.invalid', secret());
    const good = [
      entry({ game: 'tambang-kilau', mode: 'lv15-s3', result: 'win', score: 2200 }),
      entry({ game: 'pusaran-permata', mode: 'lv20-s3', result: 'win', score: 2500 }),
      entry({ game: 'gelembung-sihir', mode: 'lv20-s2', result: 'win', score: 2200 }),
      entry({ game: 'panah-angin', mode: 'lv20-s3', result: 'win', score: 1500 }),
      entry({ game: 'koki-kilat', mode: 'lv15-s2', result: 'win', score: 1400 }),
      entry({ game: 'taktik-ranjau', mode: 'lv20-s3', result: 'win', score: 1400 }),
      entry({ game: 'labirin-cahaya', mode: 'lv20-s2', result: 'win', score: 1800 }),
      entry({ game: 'golf-mini', mode: 'lv18-s3', result: 'win', score: 1400 }),
      entry({ game: 'jatuh-warna', mode: 'lv20-s2', result: 'win', score: 2200 }),
      entry({ game: 'serbu-bintang', mode: 'lv15-s3', result: 'win', score: 2000 }),
    ];
    const bad = [
      entry({ game: 'tambang-kilau', mode: 'lv16-s1', result: 'win', score: 1000 }),
      entry({ game: 'golf-mini', mode: 'lv19-s1', result: 'win', score: 1000 }),
      entry({ game: 'serbu-bintang', mode: 'lv16-s3', result: 'win', score: 1000 }),
      entry({ game: 'koki-kilat', mode: '', result: 'over', score: 1000 }),
    ];
    const answer = save(token, good.concat(bad));
    assert.deepStrictEqual(answer.saved, good.map((item) => item.id));
    assert.deepStrictEqual(answer.rejected, bad.map((item) => item.id));
    assert.strictEqual(purse(token).gold, 100);
    const history = post({ action: 'history', token });
    assert.deepStrictEqual(history.summary.games['golf-mini'].stars, { 18: 3 });
    assert.deepStrictEqual(history.summary.games['serbu-bintang'].stars, { 15: 3 });
  });

  test('daftar game, tarif gold, dan harga skin sama dengan js/config.js', () => {
    const window = { matchMedia: () => ({ matches: false }) };
    const site = vm.createContext({ window });
    for (const file of ['config.js', 'core.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js', file), 'utf8'), site);
    const { games, goldFor } = window.Supis;
    const plain = (value) => JSON.parse(JSON.stringify(value));
    assert.deepStrictEqual(plain(games.map((game) => game.id)), GAMES);
    for (const game of games) assert.strictEqual(game.levels, app.context.GAMES[game.id].levels);
    assert.deepStrictEqual(plain(app.context.GOLD), plain(Object.fromEntries(games.filter((game) => game.gold).map((game) => [game.id, game.gold]))));
    const prices = games.filter((game) => game.skins).map((game) => [game.id, Object.fromEntries(game.skins.filter((skin) => skin.price > 0).map((skin) => [skin.id, skin.price]))]);
    assert.deepStrictEqual(plain(app.context.SKINS), plain(Object.fromEntries(prices)));
    // Rumusnya juga harus sama, untuk setiap game, hasil, mode, dan skor.
    for (const game of GAMES) {
      for (const result of ['win', 'lose', 'draw', 'over']) {
        for (const mode of ['', 'easy', 'medium', 'hard', 'car']) {
          for (const score of [null, 0, 1, 4, 5, 19, 20, 29, 30, 89, 90, 99, 100, 149, 150, 249, 250, 1199, 1200, 5000, 9999999]) {
            const item = { game, result, mode, score };
            assert.strictEqual(app.context.goldFor_(item), goldFor(item), JSON.stringify(item));
          }
        }
      }
    }
  });

  const rani = { password: secret() };
  test('buy: tab dibuat sendiri, harga dari server, sekali bayar walau diulang', () => {
    rani.token = register('rani', 'rani@pemain.invalid', rani.password).token;
    assert.strictEqual(sheets.has('Purchases'), false);
    assert.strictEqual(buy(rani.token, 'snake', 'lava').code, 'gold');
    assert.strictEqual(sheets.has('Purchases'), false, 'penolakan tidak membuat tab');
    earn(rani.token, 260);
    assert.deepStrictEqual(purse(rani.token), { gold: 260, purchases: [] });
    for (let i = 0; i < 3; i++) {
      const answer = post({ action: 'buy', token: rani.token, game: 'snake', skin: 'lava', price: 0 });
      assert.deepStrictEqual(answer, { ok: true, game: 'snake', skin: 'lava', price: 100 });
    }
    assert.strictEqual(rows('Purchases').length, 1);
    assert.deepStrictEqual(sheets.get('Purchases').rows[0], ['user_id', 'game', 'skin', 'price', 'bought_at']);
    assert.strictEqual(sheets.get('Purchases').frozen, 1);
    assert.deepStrictEqual(purse(rani.token), { gold: 260, purchases: [{ game: 'snake', skin: 'lava', price: 100 }] });
  });

  test('buy: saldo dihitung dari riwayat dikurangi belanja', () => {
    assert.strictEqual(buy(rani.token, 'flappy-bird', 'cendrawasih').code, 'gold'); // sisa 160
    assert.strictEqual(buy(rani.token, 'flappy-bird', 'hantu').ok, true); // sisa 10
    assert.strictEqual(buy(rani.token, 'snake', 'bintang').code, 'gold');
    earn(rani.token, 139);
    assert.strictEqual(buy(rani.token, 'snake', 'bintang').code, 'gold'); // sisa 149
    earn(rani.token, 1);
    assert.strictEqual(buy(rani.token, 'snake', 'bintang').ok, true); // pas 150
    assert.strictEqual(purse(rani.token).purchases.length, 3);
  });

  test('buy: skin gratis, tidak dikenal, dan token salah ditolak', () => {
    for (const [game, skin] of [['snake', 'kebun'], ['snake', 'emas'], ['catur', 'lava'], ['tictactoe', 'x'], ['constructor', 'name'], ['snake', '__proto__'], ['__proto__', 'toString'], [null, null], [{}, []]]) {
      assert.strictEqual(buy(rani.token, game, skin).code, 'unknown');
    }
    for (const token of [undefined, 'x'.repeat(80)]) assert.strictEqual(buy(token, 'snake', 'naga').code, 'session');
    assert.strictEqual(rows('Purchases').length, 3);
  });

  test('buy: pembelian terpisah per pengguna, server sibuk tidak menulis apa pun', () => {
    const { token } = register('joko', 'joko@pemain.invalid', secret());
    earn(token, 100);
    lock.busy = true;
    assert.strictEqual(buy(token, 'snake', 'lava').code, 'busy');
    lock.busy = false;
    assert.strictEqual(buy(token, 'snake', 'lava').ok, true);
    assert.deepStrictEqual(purse(token).purchases, [{ game: 'snake', skin: 'lava', price: 100 }]);
    assert.strictEqual(purse(rani.token).purchases.length, 3);
  });

  test('buy: skin 5 game versi 6 diterima dengan harga server', () => {
    const { token } = register('v6beli', 'v6beli@pemain.invalid', secret());
    earn(token, 500);
    for (const [g, s] of [['benteng-prisma', 'sakura'], ['menara-gema', 'lampion'], ['laga-pantul', 'tembaga'], ['kilat-kartu', 'stempel'], ['lompat-awan', 'rubah']]) {
      assert.deepStrictEqual(buy(token, g, s), { ok: true, game: g, skin: s, price: 100 });
    }
    assert.strictEqual(purse(token).purchases.length, 5);
  });

  test('buy: skin 10 game versi 7 diterima dengan harga server', () => {
    const { token } = register('v7beli', 'v7beli@pemain.invalid', secret());
    earn(token, 1000);
    for (const [g, s] of [
      ['tambang-kilau', 'magma'], ['pusaran-permata', 'es'], ['gelembung-sihir', 'kupu'], ['panah-angin', 'daun'], ['koki-kilat', 'neon'],
      ['taktik-ranjau', 'kertas'], ['labirin-cahaya', 'api'], ['golf-mini', 'api'], ['jatuh-warna', 'neon'], ['serbu-bintang', 'samurai'],
    ]) {
      assert.deepStrictEqual(buy(token, g, s), { ok: true, game: g, skin: s, price: 100 });
    }
    assert.strictEqual(purse(token).purchases.length, 10);
  });

  test('buy: dibatasi per pengguna, dan harga lama tetap berlaku untuk yang sudah membeli', () => {
    const row = sheets.get('Purchases').rows.find((item) => item[2] === 'hantu');
    row[3] = '120'; // misalnya harganya dulu lebih murah, atau selnya diedit tangan
    assert.strictEqual(purse(rani.token).purchases.find((item) => item.skin === 'hantu').price, 120);
    row[3] = 150;
    let answer;
    for (let i = 0; i < 60; i++) answer = buy(rani.token, 'snake', 'lava');
    assert.strictEqual(answer.code, 'limit');
    clock.offset += 11 * 60000;
    assert.strictEqual(buy(rani.token, 'snake', 'lava').ok, true);
  });

  test('gold menghitung semua ronde, bukan hanya 300 yang dikirim', () => {
    const { token } = register('lina', 'lina@pemain.invalid', secret());
    for (let i = 0; i < 8; i++) save(token, Array.from({ length: 50 }, () => entry({ score: 25 })));
    const answer = post({ action: 'history', token });
    assert.strictEqual(answer.entries.length, 300);
    assert.strictEqual(answer.gold, 400);
  });

  test('history: sel yang diubah tangan menjadi Date atau angka tetap terbaca', () => {
    const row = sheets.get('History').rows.find((item) => item[0] === 'sitirow-1');
    row[7] = new Date('2026-01-03T00:00:00.000Z');
    row[5] = '90';
    row[6] = '10';
    sheets.get('History').rows.push(['rusak-123', siti.id, 'snake', '', 'over', 5, 1, 'entah kapan', '']);
    const session = sheets.get('Sessions').rows.find((item) => item[1] === siti.id);
    session[3] = new Date(session[3]);
    const answer = post({ action: 'history', token: siti.token });
    assert.strictEqual(answer.bests.snake, 90);
    assert.strictEqual(answer.entries.find((item) => item.id === 'sitirow-1').at, '2026-01-03T00:00:00.000Z');
    assert.ok(!answer.entries.some((item) => item.id === 'rusak-123'));
  });

  test('lebih dari 1000 baris dan 300 entri', () => {
    clock.offset += 7 * HOUR;
    for (let i = 0; i < 24; i++) {
      const batch = Array.from({ length: 50 }, (_, n) => entry({ score: i * 50 + n, at: new Date(Date.UTC(2026, 1, 1) + (i * 50 + n) * 60000).toISOString() }));
      assert.strictEqual(save(budi.token, batch).saved.length, 50);
    }
    const answer = post({ action: 'history', token: budi.token });
    assert.strictEqual(answer.entries.length, 300);
    assert.ok(answer.summary.plays > 1200);
    assert.strictEqual(answer.bests.snake, 1199);
    app.calls.cellsRead = 0;
    post({ action: 'history', token: siti.token });
    assert.ok(app.calls.cellsRead < rows('History').length * 9 + 2000, 'hanya blok milik pengguna yang dibaca');
  });

  test('puluhan ribu baris: hanya kolom pemilik dan blok pemain ini yang dibaca', () => {
    const { token, user } = register('gita', 'gita@pemain.invalid', secret());
    const history = sheets.get('History');
    const filler = Array.from({ length: 40000 }, (_, i) => ['isi-' + i, 'u-lain', 'snake', '', 'over', 120, 10, '2026-01-01T00:00:00.000Z', '']);
    const start = history.rows.length;
    history.rows.push(...filler);
    history.maxRows += filler.length + 1000;
    earn(token, 300);
    app.calls.cellsRead = 0;
    assert.strictEqual(post({ action: 'history', token }).gold, 300);
    assert.strictEqual(buy(token, 'snake', 'naga').ok, true);
    assert.ok(app.calls.cellsRead < 2 * (history.getLastRow() + 5000), 'sel terbaca: ' + app.calls.cellsRead);
    assert.strictEqual(rows('Purchases').filter((row) => row[0] === user.id).length, 1);
    history.rows.splice(start, filler.length);
  });

  test('batas simpan per pengguna', () => {
    let answer;
    for (let i = 0; i < 125; i++) answer = save(siti.token, [entry({ id: 'sama-terus-1' })]);
    assert.strictEqual(answer.code, 'limit');
    assert.strictEqual(save(budi.token, [entry()]).ok, true, 'pengguna lain tidak kena');
    clock.offset += 11 * 60000;
    assert.strictEqual(save(siti.token, [entry()]).ok, true);
    let saved = 0;
    for (let i = 0; i < 45; i++) {
      answer = save(siti.token, Array.from({ length: 50 }, () => entry()));
      if (answer.ok) saved += 50;
    }
    assert.strictEqual(answer.code, 'limit');
    assert.ok(saved <= 2000);
  });

  test('server sibuk: kode busy, tidak ada yang tertulis', () => {
    const before = rows('History').length;
    lock.busy = true;
    assert.strictEqual(save(budi.token, [entry()]).code, 'busy');
    assert.strictEqual(post({ action: 'login', email: budi.email, password: budi.password }).code, 'busy');
    lock.busy = false;
    assert.strictEqual(rows('History').length, before);
  });

  test('changePassword: sesi lain dicabut, password lama mati', () => {
    const other = post({ action: 'login', email: budi.email, password: budi.password }).token;
    const next = secret();
    secrets.push(next, other);
    const change = (oldPassword, newPassword) => post({ action: 'changePassword', token: budi.token, oldPassword, newPassword });
    assert.match(change('Salah12345', next).error, /lama salah/);
    assert.strictEqual(change(budi.password, 'lemah').ok, false);
    assert.strictEqual(change(budi.password, budi.password).ok, false);
    assert.strictEqual(change(undefined, next).ok, false);
    assert.deepStrictEqual(change(budi.password, next), { ok: true });
    assert.strictEqual(post({ action: 'session', token: budi.token }).ok, true, 'sesi ini tetap hidup');
    assert.strictEqual(post({ action: 'session', token: other }).code, 'session');
    assert.strictEqual(post({ action: 'session', token: siti.token }).ok, true, 'sesi pengguna lain tidak tersentuh');
    assert.strictEqual(post({ action: 'login', email: budi.email, password: budi.password }).ok, false);
    budi.password = next;
    assert.strictEqual(post({ action: 'login', email: budi.email, password: next }).ok, true);
  });

  test('changePassword: salah lima kali ikut mengunci login', () => {
    for (let i = 0; i < 5; i++) post({ action: 'changePassword', token: siti.token, oldPassword: 'Salah12345', newPassword: secret() });
    assert.strictEqual(post({ action: 'login', email: siti.email, password: siti.password }).code, 'locked');
    clock.offset += 16 * 60000;
  });

  test('logout mencabut token', () => {
    const token = post({ action: 'login', email: siti.email, password: siti.password }).token;
    assert.deepStrictEqual(post({ action: 'logout', token }), { ok: true });
    assert.strictEqual(post({ action: 'session', token }).code, 'session');
    assert.strictEqual(save(token, [entry()]).code, 'session');
    assert.strictEqual(buy(token, 'snake', 'lava').code, 'session');
    assert.deepStrictEqual(post({ action: 'logout', token: 'entah' }), { ok: true });
  });

  test('akun dinonaktifkan: sesi dan login ditolak', () => {
    const row = sheets.get('Users').rows.find((item) => item[0] === siti.id);
    row[8] = 'disabled';
    assert.strictEqual(save(siti.token, [entry()]).code, 'session');
    assert.strictEqual(post({ action: 'login', email: siti.email, password: siti.password }).error, 'Email atau password salah.');
    row[8] = 'active';
    assert.strictEqual(post({ action: 'session', token: siti.token }).ok, true);
  });

  test('sesi kedaluwarsa ditolak, lalu dibersihkan', () => {
    const short = post({ action: 'login', email: budi.email, password: budi.password, sessionDays: 1 }).token;
    clock.offset += 25 * HOUR;
    assert.strictEqual(post({ action: 'session', token: short }).code, 'session');
    assert.strictEqual(post({ action: 'session', token: budi.token }).ok, true);
    const before = rows('Sessions').length;
    for (let i = 0; i < 6000; i++) sheets.get('Log').rows.push(['x', '', '', '', '']);
    post({ action: 'login', email: budi.email, password: budi.password });
    assert.ok(rows('Sessions').length < before);
    assert.ok(rows('Log').length <= 5001);
    assert.strictEqual(post({ action: 'session', token: budi.token }).ok, true, 'sesi yang masih hidup tetap ada');
    assert.strictEqual(post({ action: 'session', token: siti.token }).ok, true);
    clock.offset += 30 * 24 * HOUR;
    assert.strictEqual(post({ action: 'session', token: budi.token }).code, 'session');
  });

  test('password dan token tidak pernah tersimpan di sheet atau cache', () => {
    const stored = JSON.stringify([...sheets].map(([name, sheet]) => [name, sheet.rows])) + JSON.stringify([...cache]);
    for (const value of secrets) assert.ok(!stored.includes(value));
    assert.ok(rows('Users').every((row) => String(row[5]).startsWith('sha256$2000$')));
  });

  console.log('\nSemua ' + count + ' uji backend lolos.');
}

if (require.main === module) run();
