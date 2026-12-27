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
  const calls = { cellsRead: 0, cachePuts: 0 };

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
    insertColumnsAfter(after, count) { this.maxCols += count; }
    deleteColumns(from, count) { this.maxCols -= count; }
    deleteRows(from, count) {
      if (!lock.held) problems.push('menghapus baris ' + this.name + ' tanpa lock');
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
  const scriptCache = {
    get(key) {
      assert.ok(key && key.length <= 250, 'kunci cache kosong atau terlalu panjang');
      const item = cache.get(key);
      return item && item.until > MockDate.now() ? item.value : null;
    },
    // Seperti aslinya, kunci yang tidak ada tidak ikut di jawaban.
    getAll: (keys) => Object.fromEntries(keys.map((key) => [key, scriptCache.get(key)]).filter((item) => item[1] !== null)),
    put(key, value, ttl) {
      assert.ok(ttl >= 1 && ttl <= 21600, 'TTL cache di luar batas: ' + ttl);
      assert.strictEqual(typeof value, 'string', 'nilai cache harus teks: ' + key);
      assert.ok(Buffer.byteLength(value) <= 100 * 1024, 'nilai cache lebih dari 100 KB: ' + key);
      calls.cachePuts += 1;
      cache.set(key, { value, until: MockDate.now() + ttl * 1000 });
    },
    putAll(values, ttl) {
      for (const [key, value] of Object.entries(values)) scriptCache.put(key, value, ttl);
    },
    remove: (key) => cache.delete(key),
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
    CacheService: { getScriptCache: () => scriptCache },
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

/** Ubah server tiruan menjadi seperti sebelum versi 10: tanpa hadiah, dan game di luar GAMES ditolak.
    Mengembalikan fungsi untuk memasang yang baru. */
function downgrade({ context }) {
  const { NEW_GAME_ID, cleanReward_, knownGames_, claimedRewards_ } = context;
  Object.assign(context, { NEW_GAME_ID: /(?!)/, cleanReward_: () => null, knownGames_: () => Object.keys(context.GAMES), claimedRewards_: () => undefined });
  return () => Object.assign(context, { NEW_GAME_ID, cleanReward_, knownGames_, claimedRewards_ });
}

module.exports = { load, downgrade };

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
  const GAMES = ['hoki-neon', 'solitaire-istana', 'parkir-kilat', 'cermin-laser', 'heli-penolong', 'basket-bintang', 'tenis-meja', 'rally-bukit', 'domino-raja', 'pancing-juara', 'irama-kilat', 'mahjong-naga', 'perang-laut', 'katapel-raja', 'kereta-kota', 'dek-naga', 'lereng-neon', 'boling-kilau', 'tebas-buah', 'juragan-warung', 'ludo-raja', 'catur-raja', 'biliar-malam', 'pinball-galaksi', 'adu-penalti', 'tebak-kata', 'congklak-emas', 'layang-raja', 'balap-langit', 'petualang-gua', 'gabung-mahkota', 'tambang-kilau', 'pusaran-permata', 'gelembung-sihir', 'panah-angin', 'koki-kilat', 'taktik-ranjau', 'labirin-cahaya', 'golf-mini', 'jatuh-warna', 'serbu-bintang', 'benteng-prisma', 'menara-gema', 'laga-pantul', 'kilat-kartu', 'lompat-awan', 'orbit-rona', 'raja-palung', 'embun-langit', 'snake', 'tictactoe', 'space-shooter', 'flappy-bird', 'sudoku', 'block-puzzle', 'mini-racing', 'endless-runner', 'fruit-merge', 'tower-stack'];
  const KNOWN = GAMES.concat('hadiah'); // yang dikirim ke klien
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
    assert.deepStrictEqual(JSON.parse(app.context.doGet().getContent()), { ok: true, service: 'supis-game', games: GAMES, features: ['history', 'gold', 'skins', 'levels', 'social', 'bonus', 'hadiah', 'gamebaru'] });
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
    assert.deepStrictEqual([...sheets.keys()], ['Users', 'Sessions', 'Log', 'History', 'Purchases', 'Friends', 'Messages', 'Battles', 'Bonus']);
    // Seperti Sheet yang disiapkan sebelum versi 4: tab ini harus dibuat sendiri saat dibutuhkan.
    for (const name of ['Purchases', 'Friends', 'Messages', 'Battles', 'Bonus']) sheets.delete(name);
    assert.deepStrictEqual(sheets.get('History').rows, [['entry_id', 'user_id', 'game', 'mode', 'result', 'score', 'seconds', 'played_at', 'received_at', 'gold']]);
    sheets.forEach((sheet) => {
      assert.strictEqual(sheet.frozen, 1);
      assert.strictEqual(sheet.maxCols, sheet.rows[0].length);
    });
    // Sheet yang sudah dipakai sebelum versi 10 hanya punya 9 kolom di History.
    sheets.get('History').rows[0].pop();
    sheets.get('History').maxCols = 9;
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
    for (let i = 0; i < 3; i++) assert.deepStrictEqual(save(budi.token, list), { ok: true, saved: ids, rejected: [], games: KNOWN });
    assert.strictEqual(rows('History').length, 3);
    const more = entry();
    assert.deepStrictEqual(save(budi.token, [list[0], more, more]).saved, [ids[0], more.id]);
    assert.strictEqual(rows('History').length, 4);
    assert.deepStrictEqual(save(budi.token, []), { ok: true, saved: [], rejected: [], games: KNOWN });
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
    assert.deepStrictEqual(answer.games, KNOWN);
    assert.deepStrictEqual(save(token, bad).games, KNOWN, 'daftar game ikut walau semuanya ditolak');
    const history = post({ action: 'history', token });
    assert.deepStrictEqual(history.games, KNOWN);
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
    const good = [orbit('lv50-s3'), orbit('lv50-s1'), orbit('lv2-s0', 'lose'), dew('lv50-s3'), entry({ game: 'raja-palung', score: 1200 })];
    const bad = [orbit(''), orbit('lv51-s2'), orbit('lv0-s3'), orbit('lv1-s0'), orbit('lv1-s4'), orbit('lv2-s1', 'lose'), dew('lv51-s3'), dew('lv1-s2')];
    const answer = save(token, good.concat(bad));
    assert.deepStrictEqual(answer.saved, good.map((item) => item.id));
    assert.deepStrictEqual(answer.rejected, bad.map((item) => item.id));
    assert.strictEqual(purse(token).gold, 49);
    for (let i = 0; i < 6; i++) save(token, Array.from({ length: 50 }, () => entry({ at: new Date(MNow() - 1000).toISOString() })));
    const history = post({ action: 'history', token });
    assert.ok(!history.entries.some((item) => item.game === 'orbit-rona'));
    assert.deepStrictEqual(history.summary.games['orbit-rona'].stars, { 50: 3 });
    assert.deepStrictEqual(history.summary.games['embun-langit'].stars, { 50: 3 });
    assert.strictEqual(history.bests['raja-palung'], 1200);
  });

  test('versi 6: 5 game baru, batas level, bintang terbaik, gold, dan skinnya', () => {
    const { token } = register('v6uji', 'v6uji@pemain.invalid', secret());
    const good = [
      entry({ game: 'benteng-prisma', mode: 'lv50-s3', result: 'win', score: 4400 }),
      entry({ game: 'menara-gema', mode: 'lv50-s2', result: 'win', score: 3000 }),
      entry({ game: 'laga-pantul', mode: 'lv50-s3', result: 'win', score: 4000 }),
      entry({ game: 'kilat-kartu', mode: 'lv50-s3', result: 'win', score: 3200 }),
      entry({ game: 'lompat-awan', mode: 'lv50-s2', result: 'win', score: 3600 }),
      entry({ game: 'menara-gema', mode: 'lv1-s0', result: 'lose', score: 150 }),
    ];
    const bad = [
      entry({ game: 'benteng-prisma', mode: 'lv51-s3', result: 'win', score: 1000 }),
      entry({ game: 'menara-gema', mode: 'lv51-s1', result: 'win', score: 1000 }),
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
    assert.deepStrictEqual(history.summary.games['benteng-prisma'].stars, { 50: 3 });
    assert.deepStrictEqual(history.summary.games['menara-gema'].stars, { 50: 2 });
    assert.deepStrictEqual(history.summary.games['laga-pantul'].stars, { 50: 3 });
    assert.deepStrictEqual(history.summary.games['kilat-kartu'].stars, { 50: 3 });
    assert.deepStrictEqual(history.summary.games['lompat-awan'].stars, { 50: 2 });
  });

  test('versi 7: 10 game baru, batas level, bintang terbaik, dan gold', () => {
    const { token } = register('v7uji', 'v7uji@pemain.invalid', secret());
    const good = [
      entry({ game: 'tambang-kilau', mode: 'lv50-s3', result: 'win', score: 2200 }),
      entry({ game: 'pusaran-permata', mode: 'lv50-s3', result: 'win', score: 2500 }),
      entry({ game: 'gelembung-sihir', mode: 'lv50-s2', result: 'win', score: 2200 }),
      entry({ game: 'panah-angin', mode: 'lv50-s3', result: 'win', score: 1500 }),
      entry({ game: 'koki-kilat', mode: 'lv50-s2', result: 'win', score: 1400 }),
      entry({ game: 'taktik-ranjau', mode: 'lv50-s3', result: 'win', score: 1400 }),
      entry({ game: 'labirin-cahaya', mode: 'lv50-s2', result: 'win', score: 1800 }),
      entry({ game: 'golf-mini', mode: 'lv50-s3', result: 'win', score: 1400 }),
      entry({ game: 'jatuh-warna', mode: 'lv50-s2', result: 'win', score: 2200 }),
      entry({ game: 'serbu-bintang', mode: 'lv50-s3', result: 'win', score: 2000 }),
    ];
    const bad = [
      entry({ game: 'tambang-kilau', mode: 'lv51-s1', result: 'win', score: 1000 }),
      entry({ game: 'golf-mini', mode: 'lv51-s1', result: 'win', score: 1000 }),
      entry({ game: 'serbu-bintang', mode: 'lv51-s3', result: 'win', score: 1000 }),
      entry({ game: 'koki-kilat', mode: '', result: 'over', score: 1000 }),
    ];
    const answer = save(token, good.concat(bad));
    assert.deepStrictEqual(answer.saved, good.map((item) => item.id));
    assert.deepStrictEqual(answer.rejected, bad.map((item) => item.id));
    assert.strictEqual(purse(token).gold, 100);
    const history = post({ action: 'history', token });
    assert.deepStrictEqual(history.summary.games['golf-mini'].stars, { 50: 3 });
    assert.deepStrictEqual(history.summary.games['serbu-bintang'].stars, { 50: 3 });
  });

  test('daftar game, tarif gold, dan harga skin sama dengan js/config.js', () => {
    const window = { matchMedia: () => ({ matches: false }) };
    const site = vm.createContext({ window });
    for (const file of ['config.js', 'core.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'js', file), 'utf8'), site);
    window.Supis.games = window.Supis.allGames; // game draf juga harus cocok dengan server
    const { allGames: games, goldFor } = window.Supis;
    const plain = (value) => JSON.parse(JSON.stringify(value));
    assert.deepStrictEqual(plain(games.map((game) => game.id)), GAMES);
    for (const game of games) assert.strictEqual(game.levels, app.context.GAMES[game.id].levels);
    // Batas game yang belum terdaftar harus muat untuk semua tarif, kalau tidak goldnya berbeda dengan server.
    for (const { gold } of games) assert.ok((gold.win ? Math.max(...Object.values(gold.win)) : gold.max) <= app.context.NEW_GAME_GOLD);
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

  /* ---------- Hadiah dan game yang belum terdaftar (docs/HADIAH.md) ---------- */

  const DAY = 24 * HOUR;
  const dayKey = (offset = 0) => new Date(MNow() + offset * DAY).toISOString().slice(0, 10).replace(/-/g, '');
  const reward = (key, score, more) => entry(Object.assign({ id: 'hadiah-1234ABCD-' + key, game: 'hadiah', score, seconds: 0, at: new Date(MNow() - 1000).toISOString() }, more));

  test('hadiah: diterima sekali per jenis per hari, goldnya 1:1, dan bukan ronde', () => {
    const { token } = register('hadi', 'hadi@pemain.invalid', secret());
    const today = dayKey();
    const good = [reward('har-' + today, 50), reward('mi1-' + today, 15), reward('mi2-' + today, 25), reward('mi3-' + today, 40), reward('rod-' + today, 100), reward('pre-ronde001', 20)];
    const answer = save(token, good);
    assert.deepStrictEqual(answer, { ok: true, saved: good.map((item) => item.id), rejected: [], games: KNOWN });
    for (let i = 0; i < 2; i++) assert.deepStrictEqual(save(token, good).saved, good.map((item) => item.id), 'aman diulang');
    // Perangkat lain: id yang sama dengan jumlah lain, dan kunci yang sama dengan awalan lain.
    const twice = [reward('har-' + today, 10), reward('rod-' + today, 5, { id: 'hadiah-TAMU-rod-' + today }), reward('pre-ronde001', 20, { id: 'hadiah-TAMU-pre-ronde001' })];
    const again = save(token, twice);
    assert.deepStrictEqual(again.saved, [twice[0].id]);
    assert.deepStrictEqual(again.rejected, [twice[1].id, twice[2].id]);
    save(token, [entry({ score: 100 })]);
    const history = post({ action: 'history', token });
    assert.strictEqual(history.gold, 250 + 5);
    assert.strictEqual(history.summary.plays, 1);
    assert.deepStrictEqual(Object.keys(history.summary.games), ['snake']);
    assert.deepStrictEqual(history.bests, { snake: 100 });
    assert.deepStrictEqual(history.rewards.sort(), good.map((item) => item.id.slice(-12)).sort());
    assert.strictEqual(history.entries.filter((item) => item.game === 'hadiah').length, 6);
    assert.strictEqual(history.entries.find((item) => item.id === good[0].id).score, 50, 'yang datang pertama yang berlaku');
    assert.strictEqual(buy(token, 'snake', 'naga').ok, true, 'goldnya bisa dibelanjakan');
  });

  test('hadiah: kunci yang sama dalam satu kiriman hanya masuk sekali, dan akun lain tidak terpengaruh', () => {
    const today = dayKey();
    for (const name of ['kado', 'pita']) {
      const { token } = register(name, name + '@pemain.invalid', secret());
      const pair = [reward('har-' + today, 10), reward('har-' + today, 10, { id: 'hadiah-ZZZZ-har-' + today })];
      const answer = save(token, pair);
      assert.deepStrictEqual([answer.saved, answer.rejected], [[pair[0].id], [pair[1].id]]);
      assert.strictEqual(purse(token).gold, 10);
    }
  });

  test('hadiah: pola id, jumlah, dan tanggal diperiksa', () => {
    const { token } = register('kotak', 'kotak@pemain.invalid', secret());
    const today = dayKey();
    const bad = [
      reward('har-' + today, 9), reward('har-' + today, 51), reward('mi1-' + today, 14), reward('mi3-' + today, 41), reward('rod-' + today, 4), reward('rod-' + today, 101),
      reward('pre-ronde001', 19), reward('pre-ronde001', 101), reward('har-' + today, 10.5), reward('har-' + today, '20'), reward('har-' + today, null),
      reward('mi4-' + today, 20), reward('xyz-' + today, 20), reward('pre-pendek', 20), reward('pre-RONDE001', 20), reward('har-20261399', 10), reward('har-20270230', 10), reward('har-20261201', 10),
      reward('har-' + today, 10, { mode: 'easy' }), reward('har-' + today, 10, { result: 'win' }), reward('har-' + today, 10, { at: 'kemarin' }),
      entry({ game: 'hadiah', score: 50 }), reward('har-' + today, 20, { game: 'snake' }), reward('har-' + today, 20, { id: 'hadiah-ab-har-' + today }),
    ];
    const answer = save(token, bad);
    assert.deepStrictEqual(answer.saved, []);
    assert.strictEqual(answer.rejected.length, bad.length);
    assert.strictEqual(answer.early, undefined);
    assert.deepStrictEqual(purse(token).gold, 0);
    const near = [reward('har-' + dayKey(1), 10), reward('har-' + dayKey(-1), 10)]; // zona waktu di depan UTC, dan yang lama tertahan
    assert.strictEqual(save(token, near).saved.length, 2);
    const ahead = reward('har-' + dayKey(3), 10);
    const late = save(token, [ahead]);
    assert.deepStrictEqual([late.saved, late.rejected, late.early], [[], [ahead.id], [ahead.id]]);
    clock.offset += 3 * DAY;
    assert.deepStrictEqual(save(token, [ahead]).saved, [ahead.id], 'diterima setelah harinya tiba');
  });

  test('hadiah: jumlah prestasi per akun dibatasi', () => {
    const { token } = register('piala', 'piala@pemain.invalid', secret());
    const list = Array.from({ length: 90 }, (_, i) => reward('pre-uji' + String(i).padStart(5, '0'), 20));
    save(token, list.slice(0, 50));
    const answer = save(token, list.slice(50));
    assert.strictEqual(answer.saved.length, 30);
    assert.strictEqual(answer.rejected.length, 10);
    assert.strictEqual(purse(token).gold, 80 * 20);
  });

  test('hadiah: ditambahkan sendiri ke Sheet 9 kolom tanpa mengubah susunannya', () => {
    assert.strictEqual(sheets.get('History').maxCols, 9);
    assert.ok(rows('History').every((row) => row.length === 9));
  });

  test('game baru: diterima dengan gold dari klien, paling banyak 60, dan kolomnya dibuat sendiri', () => {
    const { token } = register('masa', 'masa@pemain.invalid', secret());
    const fresh = (more) => entry(Object.assign({ game: 'kota-awan', gold: 12 }, more));
    const good = [
      fresh({ mode: 'lv50-s3', result: 'win', score: 4000, gold: 35 }), fresh({ mode: 'lv2-s0', result: 'lose', score: 0, gold: 0 }), fresh({ gold: 1000 }), fresh({ gold: 7.9, score: null }),
      fresh({ mode: 'hard', result: 'win' }), fresh({ game: 'abc' }), fresh({ game: 'a'.repeat(24) }), entry({ score: 100, gold: 60 }),
    ];
    const bad = [
      fresh({ mode: 'lv51-s1', result: 'win' }), fresh({ mode: 'lv1-s3', result: 'lose' }), fresh({ mode: 'Kota!' }), fresh({ mode: 'x'.repeat(17) }), fresh({ score: 1e9 }), fresh({ score: -1 }), fresh({ result: 'juara' }),
      fresh({ gold: undefined }), fresh({ gold: '5' }), fresh({ gold: -1 }), fresh({ gold: null }),
      fresh({ game: 'ab' }), fresh({ game: 'a'.repeat(25) }), fresh({ game: 'Kota' }), fresh({ game: 'kota_awan' }), fresh({ game: '-kota' }), fresh({ game: 'kota-' }), fresh({ game: '=kota' }), fresh({ game: 'constructor' }), fresh({ game: 'battle' }), fresh({ game: 'sudoku-easy' }),
    ];
    const answer = save(token, good.concat(bad));
    assert.deepStrictEqual(answer.saved, good.map((item) => item.id));
    assert.deepStrictEqual(answer.rejected, bad.map((item) => item.id));
    assert.ok(!answer.games.includes('kota-awan'), 'klien harus tetap menahan yang ditolak');
    const sheet = sheets.get('History');
    assert.strictEqual(sheet.maxCols, 10);
    assert.strictEqual(sheet.rows[0][9], 'gold');
    const history = post({ action: 'history', token });
    // 35 + 0 + 60 + 7 + 12 + 12 + 12, dan Snake dihitung server: 100 / 20 = 5.
    assert.strictEqual(history.gold, 138 + 5);
    assert.strictEqual(history.entries.find((item) => item.id === good[2].id).gold, 60);
    assert.strictEqual(history.entries.find((item) => item.id === good[7].id).gold, undefined);
    assert.deepStrictEqual(history.summary.games['kota-awan'].stars, { 50: 3 });
    assert.strictEqual(history.summary.games['kota-awan'].wins, 2);
    assert.strictEqual(history.bests['kota-awan'], 4000);
    // Skinnya memakai harga standar.
    assert.strictEqual(buy(token, 'kota-awan', 'mahkota').code, 'gold');
    assert.deepStrictEqual(buy(token, 'kota-awan', 'perak'), { ok: true, game: 'kota-awan', skin: 'perak', price: 100 });
    for (const [game, skin] of [['kota-awan', 'lava'], ['Kota', 'perak'], ['hadiah', 'perak'], ['tictactoe', 'perak'], ['constructor', 'perak']]) assert.strictEqual(buy(token, game, skin).code, 'unknown');
    // Peringkat.
    const board = post({ action: 'leaderboard', token, game: 'kota-awan' });
    assert.deepStrictEqual(board.rows.map((row) => [row.name, row.score, row.mine]), [['masa', 4000, true]]);
    assert.deepStrictEqual(post({ action: 'leaderboard', token, game: 'game-sepi' }), { ok: true, rows: [], me: null });
    assert.strictEqual(post({ action: 'leaderboard', token, game: 'hadiah' }).code, 'unknown');
  });

  test('game baru: yang kemudian didaftarkan di GAMES dan GOLD memakai tarif server', () => {
    const { token } = register('nanti', 'nanti@pemain.invalid', secret());
    save(token, [entry({ game: 'kota-senja', score: 1000, gold: 10 })]);
    assert.strictEqual(purse(token).gold, 10);
    app.context.GAMES['kota-senja'] = { modes: [], order: 'high', min: 0, max: 10000000 };
    app.context.GOLD['kota-senja'] = { per: 100, max: 35 };
    assert.strictEqual(save(token, [entry({ game: 'kota-senja', score: 2000, gold: 60 })]).saved.length, 1);
    assert.strictEqual(purse(token).gold, 10 + 20);
    delete app.context.GAMES['kota-senja'];
    delete app.context.GOLD['kota-senja'];
  });

  test('tab Bonus buatan tangan menambah gold dan bisa dibelanjakan', () => {
    const { token, user } = register('mawar', 'mawar@pemain.invalid', secret());
    const other = register('melati', 'melati@pemain.invalid', secret());
    sheets.delete('Bonus');
    assert.deepStrictEqual(purse(token), { gold: 0, purchases: [] });
    const id = app.context.playerId_(user.id);
    const ss = app.context.SpreadsheetApp.getActiveSpreadsheet();
    ss.insertSheet('Bonus');
    sheets.get('Bonus').rows = [[' ' + id.toLowerCase() + ' ', 300, 'tanpa judul kolom'], ['', '', ''], [id, 'abc', ''], [id, -50, ''], ['bukan id', 999, ''], [id, 20.7, '']];
    assert.strictEqual(purse(token).gold, 320);
    assert.strictEqual(purse(other.token).gold, 0, 'pemain lain tidak kebagian');
    assert.strictEqual(buy(token, 'snake', 'naga').ok, true);
    assert.strictEqual(buy(token, 'snake', 'lava').code, 'gold'); // sisa 70
    sheets.delete('Bonus');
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

  /* ---------- Versi 8: teman, chat, battle ---------- */

  const people = {};
  const act = (name, action, more) => post(Object.assign({ action, token: people[name].token }, more));
  const poll = (name) => act(name, 'poll');
  const idOf = (userId) => {
    let bits = Number(BigInt('0x' + userId.slice(2, 10)) >> 2n);
    let out = '';
    for (let i = 0; i < 6; i++) {
      out = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'[bits % 32] + out;
      bits = Math.floor(bits / 32);
    }
    return 'SP' + out;
  };
  const join = (name, email) => {
    const answer = register(name, email || name.toLowerCase() + '@pemain.invalid', secret());
    assert.strictEqual(answer.ok, true, name);
    secrets.push(answer.token);
    people[name] = { token: answer.token, user: answer.user.id, id: idOf(answer.user.id), email: answer.user.email };
  };
  const befriend = (a, b) => {
    act(a, 'addFriend', { id: people[b].id });
    assert.deepStrictEqual(act(b, 'answerFriend', { id: people[a].id, accept: true }), { ok: true, relation: 'friend' });
  };
  // Tidak ada jawaban yang boleh memuat user_id atau email orang lain, atau nama asli akun lama bagi yang bukan teman.
  const clean = (answer, ...more) => {
    const text = JSON.stringify(answer);
    for (const item of Object.values(people)) for (const value of [item.user, item.email]) assert.ok(!text.includes(value), text);
    for (const value of more) assert.ok(!text.includes(value), text);
    return answer;
  };
  const chat = (from, to, text, id = crypto.randomUUID()) => act(from, 'sendChat', { to: people[to].id, id, text });

  test('versi 8: tanpa sesi semua aksi ditolak, tab baru belum dibuat', () => {
    clock.offset += 2 * HOUR; // batas pendaftaran per jam
    for (const name of ['ayu', 'bayu', 'cici', 'dodi']) join(name);
    join('Eka Asli Rahasia', mail('eka'));
    people.eka = people['Eka Asli Rahasia'];
    for (const action of ['poll', 'friends', 'findPlayer', 'addFriend', 'answerFriend', 'removeFriend', 'sendChat', 'chatLog', 'newBattle', 'battle', 'leaderboard']) {
      for (const token of [undefined, 'x'.repeat(80), {}]) assert.strictEqual(post({ action, token }).code, 'session', action);
    }
    const first = clean(poll('ayu'));
    assert.deepStrictEqual(Object.assign({}, first, { now: 0 }), { ok: true, now: 0, friendsAt: 0, requests: 0, chats: {}, invites: [] });
    assert.ok(Math.abs(first.now - MNow()) < 5000);
    assert.deepStrictEqual(clean(act('ayu', 'friends')), { ok: true, friendsAt: 0, requests: 0, me: { id: people.ayu.id, name: 'ayu' }, friends: [], incoming: [], outgoing: [] });
    assert.strictEqual(act('eka', 'friends').me.name, 'Eka Asli Rahasia');
    for (const name of ['Friends', 'Messages', 'Battles']) assert.strictEqual(sheets.has(name), false);
  });

  test('ID pemain: rumus dan contoh tetap', () => {
    const { playerId_, cleanPlayerId_ } = app.context;
    assert.strictEqual(playerId_('u-ffffffff-0000-4000-8000-000000000000'), 'SPZZZZZZ');
    assert.strictEqual(playerId_('u-00000004-0000-4000-8000-000000000000'), 'SP000001');
    assert.strictEqual(playerId_('u-12345678-0000-4000-8000-000000000000'), 'SP28T5CY');
    for (const item of Object.values(people)) assert.strictEqual(playerId_(item.user), item.id);
    for (const bad of ['', 'x', 'u-xyz', null, undefined]) assert.strictEqual(playerId_(bad), '');
    assert.strictEqual(cleanPlayerId_(' sp0o1il2 '), 'SP001112');
  });

  test('findPlayer: ID persis, potongan username, dan akun lama yang disamarkan', () => {
    const find = (q) => clean(act('ayu', 'findPlayer', { q }), 'Eka Asli Rahasia', 'pemain.invalid').players;
    assert.deepStrictEqual(find(' ' + people.bayu.id.toLowerCase() + ' '), [{ id: people.bayu.id, name: 'bayu', relation: 'none' }]);
    assert.deepStrictEqual(find('AYU'), [{ id: people.ayu.id, name: 'ayu', relation: 'self' }, { id: people.bayu.id, name: 'bayu', relation: 'none' }]);
    assert.deepStrictEqual(find(people.eka.id), [{ id: people.eka.id, name: 'Pemain ' + people.eka.id, relation: 'none' }]);
    for (const q of ['eka', 'Asli', 'example', 'pemain.invalid', '@pemain', 'SPZZZZZZ']) assert.deepStrictEqual(find(q), [], q);
    for (const q of ['', 'ay', undefined, null, 5, {}, ['ayu']]) assert.strictEqual(act('ayu', 'findPlayer', { q }).code, 'invalid');
    clock.offset += 2 * HOUR;
    for (let i = 0; i < 12; i++) join('kembar' + i);
    assert.strictEqual(find('kembar').length, 8);
    assert.strictEqual(find('kembar1')[0].name, 'kembar1', 'yang sama persis lebih dulu');
    let answer;
    for (let i = 0; i < 61; i++) answer = act('dodi', 'findPlayer', { q: 'ayu' });
    assert.strictEqual(answer.code, 'limit');
    assert.strictEqual(act('ayu', 'findPlayer', { q: 'ayu' }).ok, true);
  });

  test('pertemanan: minta, tolak, terima, hapus, dan siapa yang boleh', () => {
    const { ayu, bayu, cici } = people;
    poll('ayu');
    const before = poll('bayu').friendsAt;
    assert.deepStrictEqual(act('ayu', 'addFriend', { id: bayu.id }), { ok: true, relation: 'outgoing' });
    assert.deepStrictEqual(act('ayu', 'addFriend', { id: bayu.id }), { ok: true, relation: 'outgoing' });
    assert.strictEqual(rows('Friends').length, 1);
    assert.deepStrictEqual(sheets.get('Friends').rows[0], ['from_id', 'to_id', 'status', 'created_at', 'updated_at']);
    assert.strictEqual(poll('bayu').requests, 1);
    assert.ok(poll('bayu').friendsAt > before);
    assert.strictEqual(poll('ayu').requests, 0);
    assert.deepStrictEqual(clean(act('bayu', 'friends')).incoming, [{ id: ayu.id, name: 'ayu' }]);
    assert.deepStrictEqual(clean(act('ayu', 'friends')).outgoing, [{ id: bayu.id, name: 'bayu' }]);
    assert.strictEqual(act('bayu', 'findPlayer', { q: 'ayu' }).players[0].relation, 'incoming');

    assert.strictEqual(act('ayu', 'answerFriend', { id: bayu.id, accept: true }).code, 'gone', 'pengirim tidak bisa menerima permintaannya sendiri');
    assert.strictEqual(act('cici', 'answerFriend', { id: ayu.id, accept: true }).code, 'gone');
    assert.strictEqual(chat('ayu', 'bayu', 'halo').code, 'friend', 'belum diterima belum boleh chat');
    assert.deepStrictEqual(act('bayu', 'answerFriend', { id: ayu.id, accept: 'true' }), { ok: true, relation: 'none' });
    assert.strictEqual(poll('bayu').requests, 0);
    assert.deepStrictEqual(act('bayu', 'answerFriend', { id: ayu.id, accept: false }), { ok: true, relation: 'none' });

    act('ayu', 'addFriend', { id: bayu.id });
    assert.deepStrictEqual(act('bayu', 'addFriend', { id: ayu.id }), { ok: true, relation: 'friend' }, 'saling meminta langsung berteman');
    assert.strictEqual(rows('Friends').length, 1, 'satu baris per pasangan');
    assert.deepStrictEqual(act('ayu', 'friends').friends, [{ id: bayu.id, name: 'bayu', online: true, win: 0, lose: 0, draw: 0, chatAt: 0 }]);
    assert.strictEqual(act('ayu', 'findPlayer', { q: bayu.id }).players[0].relation, 'friend');

    assert.deepStrictEqual(act('ayu', 'removeFriend', { id: bayu.id }), { ok: true, relation: 'none' });
    assert.deepStrictEqual(act('ayu', 'removeFriend', { id: bayu.id }), { ok: true, relation: 'none' });
    assert.deepStrictEqual(act('bayu', 'friends').friends, []);
    act('ayu', 'addFriend', { id: cici.id });
    assert.strictEqual(act('ayu', 'removeFriend', { id: cici.id }).relation, 'none', 'membatalkan permintaan sendiri');
    assert.deepStrictEqual(act('cici', 'friends').incoming, []);
    assert.strictEqual(poll('cici').requests, 0);
    assert.strictEqual(act('ayu', 'addFriend', { id: ayu.id }).code, 'self');
    for (const id of ['SPZZZZZZ', '', null, 7, {}, ayu.user]) assert.strictEqual(act('ayu', 'addFriend', { id }).code, 'unknown');
  });

  test('pertemanan: nama akun lama baru terlihat setelah berteman', () => {
    const { eka, ayu } = people;
    act('eka', 'addFriend', { id: ayu.id });
    assert.deepStrictEqual(clean(act('ayu', 'friends'), 'Asli').incoming, [{ id: eka.id, name: 'Pemain ' + eka.id }]);
    act('ayu', 'answerFriend', { id: eka.id, accept: true });
    assert.strictEqual(clean(act('ayu', 'friends')).friends[0].name, 'Eka Asli Rahasia');
    act('ayu', 'removeFriend', { id: eka.id });
    clean(act('ayu', 'findPlayer', { q: eka.id }), 'Asli');
  });

  test('pertemanan: dibatasi, dan akun nonaktif tidak tampil', () => {
    let answer;
    for (let i = 0; i < 31; i++) answer = act('dodi', 'addFriend', { id: people['kembar' + (i % 12)].id });
    assert.strictEqual(answer.code, 'limit');
    clock.offset += 2 * HOUR;
    app.context.MAX_FRIENDS = 13;
    assert.strictEqual(act('dodi', 'addFriend', { id: people.cici.id }).relation, 'outgoing');
    assert.strictEqual(act('dodi', 'addFriend', { id: people.ayu.id }).code, 'full');
    act('ayu', 'addFriend', { id: people.dodi.id });
    assert.strictEqual(act('dodi', 'answerFriend', { id: people.ayu.id, accept: true }).code, 'full');
    act('ayu', 'removeFriend', { id: people.dodi.id });
    app.context.MAX_FRIENDS = 100;
    const row = sheets.get('Users').rows.find((item) => item[0] === people.kembar0.user);
    row[8] = 'disabled';
    assert.strictEqual(act('dodi', 'friends').outgoing.length, 12);
    assert.deepStrictEqual(act('ayu', 'findPlayer', { q: people.kembar0.id }).players, []);
    row[8] = 'active';
  });

  test('chat: dua arah, sekali walau diulang, dan hanya antarteman', () => {
    befriend('ayu', 'bayu');
    poll('bayu');
    const id = crypto.randomUUID();
    const first = chat('ayu', 'bayu', '  halo\n\u202eBayu\u0007  👨‍👩‍👧 ', id);
    assert.deepStrictEqual(Object.keys(first.message), ['id', 'at']);
    assert.ok(Math.abs(first.message.at - MNow()) < 5000);
    clock.offset += 5000;
    assert.deepStrictEqual(chat('ayu', 'bayu', 'halo lagi', id), first, 'pengulangan tidak menulis lagi');
    assert.strictEqual(rows('Messages').length, 1);
    assert.deepStrictEqual(poll('bayu').chats, { [people.ayu.id]: first.message.at });
    assert.deepStrictEqual(poll('ayu').chats, {}, 'pesan sendiri bukan pesan baru');
    const log = (name, other) => clean(act(name, 'chatLog', { with: people[other].id })).messages;
    assert.deepStrictEqual(log('bayu', 'ayu'), [{ id, mine: false, text: 'halo Bayu 👨‍👩‍👧', at: first.message.at }]);
    const reply = chat('bayu', 'ayu', 'hai', id); // id sama dari orang lain adalah pesan lain
    assert.deepStrictEqual(log('ayu', 'bayu').map((item) => [item.mine, item.text]), [[true, 'halo Bayu 👨‍👩‍👧'], [false, 'hai']]);
    assert.strictEqual(act('ayu', 'friends').friends[0].chatAt, reply.message.at);

    for (const text of ['', '   ', '\u0000\u200b', undefined, null, 5, ['x'], 'x'.repeat(301)]) assert.strictEqual(chat('ayu', 'bayu', text).code, 'invalid');
    for (const bad of ['pendek', '=1+1=1+1', null, 5, 'x'.repeat(65)]) assert.strictEqual(chat('ayu', 'bayu', 'x', bad).code, 'invalid');
    assert.strictEqual(chat('ayu', 'cici', 'halo').code, 'friend');
    assert.strictEqual(act('cici', 'chatLog', { with: people.ayu.id }).code, 'friend');
    assert.strictEqual(act('ayu', 'chatLog', { with: people.ayu.user }).code, 'friend');
    assert.strictEqual(act('ayu', 'chatLog', {}).code, 'friend');
    assert.strictEqual(rows('Messages').length, 2);
  });

  test('chat: teks yang mirip rumus, angka, dan HTML tetap utuh setelah dibaca dari sheet', () => {
    clock.offset += 61000;
    const texts = ['=1+1', '+62812', '-3', '@budi', '0812', '1-2', 'TRUE', '1e5', '<b>x</b>', "'=1", 'x'.repeat(300)];
    for (const text of texts) assert.strictEqual(chat('ayu', 'bayu', text).ok, true);
    for (const key of [...cache.keys()]) if (key.startsWith('log_')) cache.delete(key);
    const got = act('bayu', 'chatLog', { with: people.ayu.id }).messages.map((item) => item.text);
    assert.deepStrictEqual(got.slice(-texts.length), texts.map((text) => text.replace(/^'/, '’')));
  });

  test('chat: 60 terakhir, dibatasi, dan kotak yang hilang disusun lagi dari sheet', () => {
    let answer;
    clock.offset += 61000;
    for (let i = 0; i < 31; i++) answer = chat('bayu', 'ayu', 'pesan ' + i);
    assert.strictEqual(answer.code, 'limit');
    for (let n = 0; n < 2; n++) {
      clock.offset += 61000;
      for (let i = 0; i < 25; i++) chat('bayu', 'ayu', n + ' pesan ' + i);
    }
    const cached = act('ayu', 'chatLog', { with: people.bayu.id }).messages;
    assert.strictEqual(cached.length, 60);
    assert.strictEqual(cached[59].text, '1 pesan 24');
    const before = poll('ayu');
    cache.clear();
    assert.deepStrictEqual(act('ayu', 'chatLog', { with: people.bayu.id }).messages, cached);
    const after = poll('ayu');
    assert.deepStrictEqual([after.chats, after.requests], [before.chats, before.requests]);
    assert.ok(after.friendsAt > 0);
  });

  test('chat: berhenti berteman menutup chat dan battle', () => {
    act('bayu', 'removeFriend', { id: people.ayu.id });
    assert.strictEqual(chat('ayu', 'bayu', 'halo').code, 'friend');
    assert.strictEqual(act('ayu', 'chatLog', { with: people.bayu.id }).code, 'friend');
    assert.strictEqual(act('ayu', 'newBattle', { to: people.bayu.id, game: 'snake', level: 1, options: {}, minutes: 1 }).code, 'friend');
    assert.deepStrictEqual(poll('ayu').chats, {});
    befriend('ayu', 'bayu');
  });

  const duel = (from, to, more) => act(from, 'newBattle', Object.assign({ to: people[to].id, game: 'snake', level: 1, options: { resume: 'new' }, minutes: 3 }, more));
  const sync = (name, id, slot, more) => act(name, 'battle', Object.assign({ id, slot }, more));
  const slotOf = (more) => Object.assign({ v: 1, peer: 'p1', round: 0, ready: 0, score: 0, best: null, final: null, sig: null, react: null, game: null }, more);
  const final = (round, score, more) => Object.assign({ round, score, cleared: false, result: 'over' }, more);

  test('newBattle: diperiksa, lalu undangannya muncul di poll', () => {
    const bad = [{ game: 'hadiah' }, { game: 'constructor' }, { game: 'game-baru', level: 51 }, { minutes: 2 }, { minutes: '3' }, { options: [] }, { options: 'x' }, { options: { a: 1 } }, { options: { a: { b: 'c' } } },
      { options: { a: 'x'.repeat(25) } }, { options: { a: '<b>' } }, { options: { '1a': 'x' } }, { options: Object.fromEntries([...'abcdefghi'].map((key) => [key, 'x'])) },
      { game: 'orbit-rona', level: 51 }, { game: 'orbit-rona', level: 0 }, { game: 'orbit-rona', level: 1.5 }, { game: 'orbit-rona', level: '2' }];
    for (const more of bad) assert.ok(/invalid|unknown/.test(duel('ayu', 'bayu', more).code), JSON.stringify(more));
    assert.strictEqual(duel('ayu', 'cici').code, 'friend');
    assert.strictEqual(duel('ayu', 'ayu').code, 'friend');
    clock.offset += 11 * 60000;
    assert.strictEqual(duel('ayu', 'bayu', { game: 'game-baru' }).ok, true, 'game yang belum terdaftar');
    const { battle } = duel('ayu', 'bayu', { game: 'orbit-rona', level: 7, minutes: 5 });
    assert.match(battle, /^[A-Za-z0-9-]{8,40}$/);
    const { invites } = clean(poll('bayu'));
    assert.strictEqual(invites.length, 1, 'undangan baru menggantikan yang lama');
    const { at } = invites[0];
    assert.deepStrictEqual(invites, [{ battle, from: { id: people.ayu.id, name: 'ayu' }, game: 'orbit-rona', level: 7, options: { resume: 'new' }, minutes: 5, at }]);
    assert.ok(Math.abs(at - MNow()) < 5000);
    assert.deepStrictEqual(poll('ayu').invites, []);
    clock.offset += 121000;
    assert.deepStrictEqual(poll('bayu').invites, []);
    assert.strictEqual(sync('bayu', battle, slotOf()).code, 'gone', 'lewat 2 menit');
    assert.strictEqual(sync('ayu', battle, slotOf()).ok, true, 'tuan rumah sempat menutup layar tunggunya sendiri');
    clock.offset += 31000;
    assert.strictEqual(sync('ayu', battle, slotOf()).code, 'gone');
    let answer;
    for (let i = 0; i < 21; i++) answer = duel('ayu', 'bayu');
    assert.strictEqual(answer.code, 'limit');
    clock.offset += 11 * 60000;
  });

  let room = '';
  test('battle: slot sampai ke lawan, orang lain tidak bisa ikut', () => {
    room = duel('ayu', 'bayu', { game: 'sudoku', options: { difficulty: 'easy', resume: 'new' }, minutes: 1 }).battle;
    const mine = slotOf({ peer: 'ayu1', extra: { bebas: [1, 2] } });
    const host = clean(sync('ayu', room, mine));
    assert.deepStrictEqual([host.foe, host.foeSeen], [null, null]);
    assert.ok(host.battle.seed >= 0 && host.battle.seed < 4294967296 && host.battle.seed % 1 === 0);
    assert.deepStrictEqual(host.battle, { id: room, game: 'sudoku', level: 1, options: { difficulty: 'easy', resume: 'new' }, minutes: 1, seed: host.battle.seed, host: true, foe: { id: people.bayu.id, name: 'bayu' } });
    assert.strictEqual(poll('bayu').invites.length, 1);
    assert.strictEqual(act('bayu', 'battle', { id: room }).ok, true);
    assert.strictEqual(poll('bayu').invites.length, 1, 'mengintip belum bergabung');
    clock.offset += 3000;
    const guest = clean(sync('bayu', room, slotOf({ peer: 'bayu1' })));
    assert.deepStrictEqual(guest.foe, mine, 'slot disampaikan apa adanya');
    assert.ok(guest.foeSeen >= 3000 && guest.foeSeen < 5000);
    assert.deepStrictEqual(guest.battle, Object.assign({}, host.battle, { host: false, foe: { id: people.ayu.id, name: 'ayu' } }));
    assert.deepStrictEqual(poll('bayu').invites, [], 'sudah bergabung');
    assert.strictEqual(sync('ayu', room, mine).foe.peer, 'bayu1');

    assert.strictEqual(sync('cici', room, slotOf()).code, 'gone');
    for (const id of ['', null, 5, {}, 'x', '../../etc', 'ada-tapi-bukan', room + '_h']) assert.strictEqual(sync('ayu', id, slotOf()).code, 'gone');
    for (const slot of ['x', 5, [], true, slotOf({ big: 'x'.repeat(14400) })]) assert.strictEqual(sync('ayu', room, slot).code, 'invalid');
    assert.strictEqual(sync('bayu', room, slotOf({ peer: 'bayu1' })).foe.peer, 'ayu1', 'slot yang ditolak tidak menimpa');
    assert.strictEqual(sync('ayu', room, slotOf({ peer: 'ayu1', big: 'x'.repeat(14000) })).ok, true);

    sync('ayu', room, slotOf({ peer: 'ayu1', v: 9 }));
    sync('ayu', room, slotOf({ peer: 'ayu1', v: 8 }));
    assert.strictEqual(sync('bayu', room, slotOf({ peer: 'bayu1' })).foe.v, 9, 'kiriman terlambat tidak menimpa');
    sync('ayu', room, slotOf({ peer: 'ayu2', v: 1 }));
    assert.strictEqual(sync('bayu', room, slotOf({ peer: 'bayu1' })).foe.peer, 'ayu2', 'halaman yang dimuat ulang boleh mulai dari awal');
  });

  test('poll dan battle tidak membaca sheet, dan jarang menulis cache', () => {
    poll('ayu');
    app.calls.cellsRead = 0;
    app.calls.cachePuts = 0;
    for (let i = 0; i < 10; i++) {
      assert.strictEqual(poll('ayu').ok, true);
      assert.strictEqual(sync('ayu', room, slotOf({ peer: 'ayu2', v: 2 + i })).ok, true);
      assert.strictEqual(sync('bayu', room, slotOf({ peer: 'bayu1', v: 2 + i })).ok, true);
    }
    assert.strictEqual(app.calls.cellsRead, 0);
    assert.ok(app.calls.cachePuts <= 22, 'hanya slot masing-masing dan tanda online: ' + app.calls.cachePuts);
    lock.busy = true; // saat permintaan lain memegang lock pun tetap jalan
    assert.strictEqual(poll('ayu').ok, true);
    assert.strictEqual(sync('ayu', room, slotOf({ peer: 'ayu2', v: 20 })).ok, true);
    lock.busy = false;
  });

  test('battle: hasil dicatat sekali per ronde, dari sisi mana pun', () => {
    const play = (round, a, b) => {
      sync('ayu', room, slotOf({ peer: 'ayu2', v: 100 + round, final: a }));
      return sync('bayu', room, slotOf({ peer: 'bayu1', v: 100 + round, final: b }));
    };
    play(1, final(1, 99000.4, { cleared: true, result: 'win' }), null);
    play(1, final(1, 99000.4, { cleared: true, result: 'win' }), final(2, 5));
    assert.strictEqual(sheets.has('Battles'), false, 'baru satu yang selesai, atau rondenya beda');
    for (let i = 0; i < 3; i++) play(1, final(1, 40, { cleared: true, result: 'win' }), final(1, 80));
    assert.deepStrictEqual(sheets.get('Battles').rows[0], ['battle_id', 'round', 'host_id', 'guest_id', 'game', 'level', 'host_score', 'guest_score', 'winner', 'played_at']);
    assert.deepStrictEqual(rows('Battles').map((row) => row.slice(0, 9)), [[room, 1, people.ayu.user, people.bayu.user, 'sudoku', 1, 40, 80, 'host']], 'yang tuntas menang');
    cache.delete('battle_' + room + '_r');
    play(1, final(1, 40, { cleared: true, result: 'win' }), final(1, 80));
    assert.strictEqual(rows('Battles').length, 1, 'penanda cache hilang, sheet tetap diperiksa');

    const tie = (host, guest) => app.context.battleWinner_('embun-langit', Object.assign({ score: 300, cleared: true }, host), Object.assign({ score: 300, cleared: true }, guest));
    assert.deepStrictEqual([tie({ time: 20 }, { time: 31.5 }), tie({ time: 40 }, { time: 31.5 }), tie({ time: 20 }, { time: 20 }), tie({ time: 20, cleared: false }, { time: 31, cleared: false })], ['host', 'guest', 'draw', 'draw'], 'skor sama: yang tuntas lebih cepat');

    play(2, final(2, 10), null);
    play(2, final(2, 10), final(2, 1e300));
    play(3, final(3, -50), final(3, 0));
    sync('ayu', room, slotOf({ peer: 'ayu2', v: 104 }));
    lock.busy = true;
    assert.strictEqual(play(4, final(4, 10), final(4, 11)).ok, true, 'gagal mencatat tidak memutus battle');
    lock.busy = false;
    assert.strictEqual(rows('Battles').length, 3);
    sync('ayu', room, slotOf({ peer: 'ayu2', v: 105, final: final(4, 10) }));
    assert.deepStrictEqual(rows('Battles').slice(1).map((row) => [Number(row[1]), Number(row[6]), Number(row[7]), row[8]]), [[2, 10, 604800, 'guest'], [3, 0, 0, 'draw'], [4, 10, 11, 'guest']]);

    const bad = [{ round: 0 }, { round: 1.5 }, { round: '5' }, { round: 1e9 }, { score: null }, { score: '9' }, { result: 'curang' }].map((more) => Object.assign(final(5, 1), more));
    for (const item of bad.concat([null, 'x', []])) play(5, item, item);
    assert.strictEqual(rows('Battles').length, 4);
    assert.strictEqual(rows('History').some((row) => row[1] === people.ayu.user), false, 'riwayat dan gold tidak tersentuh');
    const [friend] = act('ayu', 'friends').friends;
    assert.deepStrictEqual([friend.win, friend.lose, friend.draw], [1, 2, 1]);
    const [other] = act('bayu', 'friends').friends;
    assert.deepStrictEqual([other.win, other.lose, other.draw], [2, 1, 1]);
  });

  test('battle: Tic Tac Toe butuh hasil yang saling cocok', () => {
    const { battle } = duel('bayu', 'ayu', { game: 'tictactoe', options: { mode: 'two' } });
    const before = rows('Battles').length;
    const play = (round, a, b) => {
      sync('bayu', battle, slotOf({ peer: 'b', v: round * 2 }));
      sync('ayu', battle, slotOf({ peer: 'a', v: round * 2, final: final(round, 0, { result: b, cleared: b === 'win' }) }));
      sync('bayu', battle, slotOf({ peer: 'b', v: round * 2 + 1, final: final(round, 0, { result: a, cleared: a === 'win' }) }));
    };
    play(1, 'win', 'win');
    play(1, 'win', 'draw');
    play(1, 'over', 'over');
    assert.strictEqual(rows('Battles').length, before);
    play(1, 'lose', 'win');
    play(2, 'draw', 'draw');
    play(3, 'win', 'lose');
    assert.deepStrictEqual(rows('Battles').slice(before).map((row) => row[8]), ['guest', 'draw', 'host']);
  });

  test('battle: ditolak, dibatalkan, ditinggal, dan cache yang hilang di tengah jalan', () => {
    const declined = duel('ayu', 'bayu').battle;
    sync('ayu', declined, slotOf());
    assert.strictEqual(act('bayu', 'battle', { id: declined, accept: false }).ok, true);
    assert.deepStrictEqual(poll('bayu').invites, []);
    assert.deepStrictEqual(sync('ayu', declined, slotOf()).foe, { declined: true });
    assert.strictEqual(sync('bayu', declined, slotOf()).code, 'gone', 'yang sudah ditolak tidak bisa dibuka lagi');

    const cancelled = duel('ayu', 'bayu').battle;
    assert.strictEqual(poll('bayu').invites.length, 1);
    sync('ayu', cancelled, slotOf({ left: true }));
    assert.deepStrictEqual(poll('bayu').invites, []);
    assert.strictEqual(sync('bayu', cancelled, slotOf()).code, 'gone');
    const unsent = duel('ayu', 'bayu').battle;
    assert.strictEqual(act('ayu', 'battle', { id: unsent, accept: false }).ok, true);
    assert.deepStrictEqual(poll('bayu').invites, [], 'dibatalkan sebelum tuan rumah masuk arena');

    const { battle } = duel('ayu', 'bayu');
    sync('ayu', battle, slotOf());
    sync('bayu', battle, slotOf());
    assert.strictEqual(act('bayu', 'battle', { id: battle, accept: false }).ok, true);
    assert.strictEqual(sync('ayu', battle, slotOf()).foe.declined, undefined, 'menolak setelah bergabung tidak berpengaruh');
    for (let i = 0; i < 6; i++) { // lebih lama dari masa simpan cache, tapi terus dipakai
      clock.offset += 25 * 60000;
      assert.strictEqual(sync('ayu', battle, slotOf()).ok, true);
      assert.strictEqual(sync('bayu', battle, slotOf()).ok, true);
    }
    sync('bayu', battle, slotOf({ left: true, v: 5 }));
    assert.strictEqual(sync('ayu', battle, slotOf()).foe.left, true);
    assert.strictEqual(sync('bayu', battle, slotOf({ peer: 'baru' })).code, 'gone');

    const lost = duel('ayu', 'bayu').battle;
    sync('ayu', lost, slotOf());
    sync('bayu', lost, slotOf());
    cache.delete('battle_' + lost + '_g');
    assert.strictEqual(sync('ayu', lost, slotOf()).foe, null);
    clock.offset += 5 * 60000;
    assert.strictEqual(sync('bayu', lost, slotOf()).ok, true, 'slot yang hilang ditulis lagi pemiliknya');
    cache.delete('battle_' + lost);
    assert.strictEqual(sync('ayu', lost, slotOf()).code, 'gone');
    assert.strictEqual(sync('bayu', lost, slotOf()).code, 'gone');
  });

  test('online: hanya sekitar 90 detik sejak terakhir terlihat', () => {
    poll('bayu');
    assert.strictEqual(act('ayu', 'friends').friends[0].online, true);
    clock.offset += 95000;
    assert.strictEqual(act('ayu', 'friends').friends[0].online, false);
  });

  test('sesi yang dicabut langsung ditolak walau masih ada di cache', () => {
    poll('cici');
    assert.ok([...cache.keys()].some((key) => key.startsWith('sess_')));
    assert.deepStrictEqual(act('cici', 'logout'), { ok: true });
    for (const action of ['poll', 'friends', 'battle']) assert.strictEqual(act('cici', action).code, 'session');

    const email = 'lala@pemain.invalid';
    const password = secret();
    const next = secret();
    const first = register('lala', email, password).token;
    const second = post({ action: 'login', email, password }).token;
    secrets.push(first, second, password, next);
    for (const token of [first, second]) assert.strictEqual(post({ action: 'poll', token }).ok, true);
    assert.strictEqual(post({ action: 'changePassword', token: second, oldPassword: password, newPassword: next }).ok, true);
    assert.strictEqual(post({ action: 'poll', token: first }).code, 'session');
    assert.strictEqual(post({ action: 'poll', token: second }).ok, true);

    const short = post({ action: 'login', email, password: next, sessionDays: 1 }).token;
    clock.offset += 24 * HOUR - 30000;
    assert.strictEqual(post({ action: 'poll', token: short }).ok, true);
    clock.offset += 40000;
    assert.strictEqual(post({ action: 'poll', token: short }).code, 'session', 'masa sesi tetap dihormati');
  });

  test('leaderboard: skor terbaik, urutan, cache, dan nama akun lama', () => {
    const top = (name, game) => clean(act(name, 'leaderboard', { game }));
    save(people.ayu.token, [entry({ score: 9000 }), entry({ score: 9500 }), entry({ game: 'sudoku', mode: 'easy', result: 'win', score: 200 }), entry({ game: 'sudoku', mode: 'hard', result: 'win', score: 900 }),
      entry({ game: 'tictactoe', mode: 'easy', result: 'lose', score: 9000 })]);
    save(people.eka.token, [entry({ score: 9999 }), entry({ game: 'sudoku', mode: 'hard', result: 'win', score: 100 }), entry({ game: 'sudoku', mode: 'easy', result: 'lose', score: 1 })]);
    cache.clear();
    const snake = top('bayu', 'snake');
    assert.deepStrictEqual(snake.rows.slice(0, 2), [
      { id: people.eka.id, name: 'Pemain ' + people.eka.id, score: 9999, mine: false },
      { id: people.ayu.id, name: 'ayu', score: 9500, mine: false },
    ]);
    assert.strictEqual(snake.me, null);
    assert.ok(snake.rows.length <= 20);
    assert.deepStrictEqual(top('ayu', 'snake').me, { rank: 2, score: 9500 });
    assert.strictEqual(top('ayu', 'snake').rows[1].mine, true);
    assert.strictEqual(act('eka', 'leaderboard', { game: 'snake' }).rows[0].name, 'Eka Asli Rahasia', 'dirinya sendiri');
    befriend('ayu', 'eka');
    assert.strictEqual(top('ayu', 'snake').rows[0].name, 'Eka Asli Rahasia', 'temannya');
    assert.strictEqual(top('bayu', 'snake').rows[0].name, 'Pemain ' + people.eka.id);

    const scores = (game) => top('ayu', game).rows.filter((row) => [people.ayu.id, people.eka.id].includes(row.id)).map((row) => [row.id, row.score]);
    assert.deepStrictEqual(scores('sudoku'), [[people.eka.id, 100], [people.ayu.id, 200]]);
    assert.deepStrictEqual(scores('sudoku-easy'), [[people.ayu.id, 200]]);
    assert.deepStrictEqual(scores('sudoku-hard'), [[people.eka.id, 100], [people.ayu.id, 900]]);
    assert.deepStrictEqual(scores('tictactoe'), []);
    const battle = top('ayu', 'battle');
    assert.deepStrictEqual(battle.rows.map((row) => [row.name, row.score]), [['bayu', 3], ['ayu', 2]]);
    assert.deepStrictEqual(battle.me, { rank: 2, score: 2 });
    for (const game of ['', 'ab', 'hadiah', 'constructor', 'snake-easy', 'sudoku-', 'X-besar', null, {}]) assert.strictEqual(act('ayu', 'leaderboard', { game }).code, 'unknown');

    app.calls.cellsRead = 0;
    for (const game of ['snake', 'sudoku', 'flappy-bird', 'battle']) top('ayu', game);
    assert.strictEqual(app.calls.cellsRead, 0, 'semua game dari satu kali baca');
    save(people.ayu.token, [entry({ score: 9998 })]);
    assert.strictEqual(top('ayu', 'snake').me.score, 9500);
    clock.offset += 301000;
    assert.strictEqual(top('ayu', 'snake').me.score, 9998);
  });

  test('Messages dipangkas ke 5000 baris saat bersih-bersih', () => {
    const sheet = sheets.get('Messages');
    const newest = sheet.rows[sheet.rows.length - 1][0];
    const filler = Array.from({ length: 6000 }, (_, i) => ['isi-' + i, 'u-lain', 'u-lain2', 'x', '2026-01-01T00:00:00.000Z']);
    sheet.rows.splice(1, 0, ...filler);
    sheet.maxRows += 6000;
    clock.offset += 7 * HOUR;
    const password = secret();
    register('sapu', 'sapu@pemain.invalid', password);
    assert.strictEqual(post({ action: 'login', email: 'sapu@pemain.invalid', password }).ok, true);
    assert.strictEqual(rows('Messages').length, 5000);
    assert.strictEqual(sheet.rows[sheet.rows.length - 1][0], newest);
    assert.strictEqual(sheet.rows[0][0], 'message_id');
  });

  test('versi 8: server sibuk memberi kode busy dan tidak menulis apa pun', () => {
    const count = () => ['Friends', 'Messages', 'Battles'].map((name) => rows(name).length);
    const before = count();
    poll('ayu');
    lock.busy = true;
    assert.strictEqual(chat('ayu', 'bayu', 'halo').code, 'busy');
    assert.strictEqual(act('ayu', 'removeFriend', { id: people.bayu.id }).code, 'busy');
    lock.busy = false;
    assert.deepStrictEqual(count(), before);
  });

  test('password dan token tidak pernah tersimpan di sheet atau cache', () => {
    const stored = JSON.stringify([...sheets].map(([name, sheet]) => [name, sheet.rows])) + JSON.stringify([...cache]);
    for (const value of secrets) assert.ok(!stored.includes(value));
    assert.ok(rows('Users').every((row) => String(row[5]).startsWith('sha256$2000$')));
  });

  console.log('\nSemua ' + count + ' uji backend lolos.');
}

if (require.main === module) run();
