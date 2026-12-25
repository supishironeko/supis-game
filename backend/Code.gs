/**
 * Backend SUPIS GAME: login, riwayat bermain, gold, dan skin (Google Apps Script, terikat ke Google Sheet).
 *
 * Cara memasang: lihat backend/SETUP.md
 * Kontrak API: lihat docs/V2.md dan docs/V4.md
 * Jangan pernah menaruh password, email, ID spreadsheet, atau pepper di file ini.
 */

var SHEET_USERS = 'Users';
var SHEET_SESSIONS = 'Sessions';
var SHEET_LOG = 'Log';
var SHEET_HISTORY = 'History';
var SHEET_PURCHASES = 'Purchases'; // dibuat sendiri saat pembelian pertama

var HEADERS = {
  Users: ['user_id', 'created_at', 'name', 'email', 'salt', 'pass_hash', 'last_login_at', 'login_count', 'status'],
  Sessions: ['token_hash', 'user_id', 'created_at', 'expires_at', 'revoked'],
  Log: ['time', 'email', 'event', 'ok', 'note'],
  History: ['entry_id', 'user_id', 'game', 'mode', 'result', 'score', 'seconds', 'played_at', 'received_at'],
  Purchases: ['user_id', 'game', 'skin', 'price', 'bought_at']
};

/**
 * Game yang boleh dicatat. Menambah game di js/config.js berarti menambah satu baris juga di sini.
 * modes : mode yang diterima selain '' (tanpa mode)
 * order : 'high' makin besar makin baik, 'low' makin kecil makin baik
 * min, max : rentang skor yang masuk akal
 * winOnly : rekor hanya dihitung dari ronde yang menang
 * keyByMode : kunci rekor = '<game>-<mode>'
 */
var LEVELS = ['easy', 'medium', 'hard'];
var GAMES = {
  'tambang-kilau': { levels: 15, order: 'high', min: 0, max: 10000000 },
  'pusaran-permata': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'gelembung-sihir': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'panah-angin': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'koki-kilat': { levels: 15, order: 'high', min: 0, max: 10000000 },
  'taktik-ranjau': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'labirin-cahaya': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'golf-mini': { levels: 18, order: 'high', min: 0, max: 10000000 },
  'jatuh-warna': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'serbu-bintang': { levels: 15, order: 'high', min: 0, max: 10000000 },
  'benteng-prisma': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'menara-gema': { levels: 15, order: 'high', min: 0, max: 10000000 },
  'laga-pantul': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'kilat-kartu': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'lompat-awan': { levels: 20, order: 'high', min: 0, max: 10000000 },
  'orbit-rona': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'raja-palung': { modes: [], order: 'high', min: 0, max: 10000000 },
  'embun-langit': { levels: 24, order: 'high', min: 0, max: 900 },
  'snake': { modes: [], order: 'high', min: 0, max: 10000 },
  'tictactoe': { modes: LEVELS, order: 'high', min: 0, max: 10000, winOnly: true },
  'space-shooter': { modes: [], order: 'high', min: 0, max: 100000000 },
  'flappy-bird': { modes: [], order: 'high', min: 0, max: 100000 },
  'sudoku': { modes: LEVELS, order: 'low', min: 1, max: 604800, winOnly: true, keyByMode: true },
  'block-puzzle': { modes: [], order: 'high', min: 0, max: 10000000 },
  'mini-racing': { modes: ['car', 'bike'], order: 'high', min: 0, max: 10000000 },
  'endless-runner': { modes: [], order: 'high', min: 0, max: 10000000 },
  'fruit-merge': { modes: [], order: 'high', min: 0, max: 10000000 },
  'tower-stack': { modes: [], order: 'high', min: 0, max: 100000 }
};

/**
 * Gold per ronde dan harga skin, salinan dari js/config.js. Ubah keduanya bersamaan (mock-test.js memeriksanya).
 * Harga dan saldo selalu dihitung di sini, angka dari browser tidak dipakai.
 */
var GOLD = {
  'tambang-kilau': { per: 220, max: 35 },
  'pusaran-permata': { per: 250, max: 35 },
  'gelembung-sihir': { per: 220, max: 35 },
  'panah-angin': { per: 150, max: 35 },
  'koki-kilat': { per: 140, max: 35 },
  'taktik-ranjau': { per: 140, max: 30 },
  'labirin-cahaya': { per: 180, max: 35 },
  'golf-mini': { per: 140, max: 30 },
  'jatuh-warna': { per: 220, max: 35 },
  'serbu-bintang': { per: 200, max: 35 },
  'benteng-prisma': { per: 220, max: 35 },
  'menara-gema': { per: 150, max: 35 },
  'laga-pantul': { per: 200, max: 35 },
  'kilat-kartu': { per: 160, max: 30 },
  'lompat-awan': { per: 180, max: 35 },
  'orbit-rona': { per: 180, max: 30 },
  'raja-palung': { per: 120, max: 60 },
  'embun-langit': { per: 100, max: 9 },
  'snake': { per: 20, max: 60 },
  'tictactoe': { win: { easy: 1, medium: 2, hard: 5 } },
  'space-shooter': { per: 150, max: 60 },
  'flappy-bird': { per: 1, max: 60 },
  'sudoku': { win: { easy: 10, medium: 20, hard: 35 } },
  'block-puzzle': { per: 30, max: 60 },
  'mini-racing': { per: 250, max: 60 },
  'endless-runner': { per: 90, max: 60 },
  'fruit-merge': { per: 100, max: 60 },
  'tower-stack': { per: 5, max: 60 }
};
var SKINS = {
  'tambang-kilau': { magma: 100, berlian: 150, naga: 250 },
  'pusaran-permata': { es: 100, api: 150, galaksi: 250 },
  'gelembung-sihir': { kupu: 100, es: 150, surya: 250 },
  'panah-angin': { daun: 100, petir: 150, phoenix: 250 },
  'koki-kilat': { neon: 100, keraton: 150, bintang: 250 },
  'taktik-ranjau': { kertas: 100, cyber: 150, emas: 250 },
  'labirin-cahaya': { api: 100, prisma: 150, naga: 250 },
  'golf-mini': { api: 100, pantai: 150, emas: 250 },
  'jatuh-warna': { neon: 100, kayu: 150, berlian: 250 },
  'serbu-bintang': { samurai: 100, listrik: 150, kaisar: 250 },
  'benteng-prisma': { sakura: 100, petir: 150, surya: 250 },
  'menara-gema': { lampion: 100, kristal: 150, kerajaan: 250 },
  'laga-pantul': { tembaga: 100, pasir: 150, fajar: 250 },
  'kilat-kartu': { stempel: 100, lentera: 150, sutera: 250 },
  'lompat-awan': { rubah: 100, bintang: 150, naga: 250 },
  'orbit-rona': { surya: 100, aurora: 150, kosmos: 250 },
  'raja-palung': { bara: 100, ubur: 150, naga: 250 },
  'embun-langit': { senja: 100, bulan: 150, pelangi: 250 },
  'snake': { lava: 100, bintang: 150, naga: 250 },
  'space-shooter': { komet: 100, kumbang: 150, garuda: 250 },
  'flappy-bird': { api: 100, hantu: 150, cendrawasih: 250 },
  'block-puzzle': { permen: 100, batik: 150, kristal: 250 },
  'mini-racing': { api: 100, ombak: 150, juara: 250 },
  'endless-runner': { astronot: 100, ninja: 150, gatotkaca: 250 },
  'fruit-merge': { jeli: 100, planet: 150, mahkota: 250 },
  'tower-stack': { kue: 100, es: 150, candi: 250 }
};
var FEATURES = ['history', 'gold', 'skins', 'levels'];
var RESULTS = ['win', 'lose', 'draw', 'over'];

var PROP_PEPPER = 'AUTH_PEPPER';
var PROP_SESSION_DAYS = 'SESSION_DAYS';

// 2.000 putaran SHA-256 dengan salt dan pepper, kira-kira 0,3 sampai 0,6 detik di Apps Script.
var HASH_ITERATIONS = 2000;
var DEFAULT_SESSION_DAYS = 30;
var MAX_LOGIN_ATTEMPTS = 5;
var LOCKOUT_SECONDS = 900;
var MAX_REGISTER_PER_HOUR = 30;

var MAX_BODY = 100000; // karakter
var MAX_ENTRIES_PER_CALL = 50;
var HISTORY_LIMIT = 300;
var MAX_SAVE_CALLS = 120; // per pengguna per 10 menit
var MAX_NEW_ENTRIES = 2000; // per pengguna per 6 jam
var MAX_BUY_CALLS = 60; // per pengguna per 10 menit
var MAX_SECONDS = 604800;

var CLEANUP_EVERY = 21600; // detik
var LOG_KEEP = 5000;

var NAME_MIN = 2;
var NAME_MAX = 60;
var EMAIL_MAX = 254;
var PASSWORD_MIN = 8;
var PASSWORD_MAX = 128;

var ERROR_LOGIN = 'Email atau password salah.';
var ERROR_LOCKED = 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.';
var ERROR_SESSION = 'Sesimu sudah berakhir. Masuk lagi, ya.';
var ERROR_PASSWORD = 'Password harus 8 sampai 128 karakter dan berisi minimal 1 huruf dan 1 angka.';
var ERROR_BUSY = 'Server sedang sibuk. Coba lagi sebentar lagi.';
var ERROR_SERVER = 'Ada masalah di server. Coba lagi sebentar lagi.';

/**
 * Jalankan SATU KALI dari editor Apps Script. Aman dijalankan ulang: data dan pepper lama tidak disentuh.
 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Script harus dibuka dari Google Sheet (menu Extensions > Apps Script).');

  Object.keys(HEADERS).forEach(function (name) {
    ensureSheet_(ss, name, HEADERS[name]);
  });

  var props = PropertiesService.getScriptProperties();
  var pepperCreated = false;
  if (!props.getProperty(PROP_PEPPER)) {
    props.setProperty(PROP_PEPPER, sha256Hex_([Utilities.getUuid(), Utilities.getUuid(), Date.now(), randomHex_(16)].join(':')));
    pepperCreated = true;
  }
  console.log('Setup selesai. Semua tab sudah siap.');
  return { ok: true, sheets: Object.keys(HEADERS), pepperCreated: pepperCreated };
}

/** Untuk mengecek dari browser apakah deployment hidup, dan versi mana yang jalan (lihat games dan features). */
function doGet() {
  return jsonResponse_({ ok: true, service: 'supis-game', games: Object.keys(GAMES), features: FEATURES });
}

var ACTIONS = {
  register: handleRegister_,
  login: handleLogin_,
  session: handleSession_,
  logout: handleLogout_,
  changepassword: handleChangePassword_,
  savehistory: handleSaveHistory_,
  history: handleHistory_,
  buy: handleBuy_
};

/** Semua permintaan berupa POST JSON, dikirim sebagai text/plain supaya tidak kena CORS preflight. */
function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw) return fail_('Permintaan kosong.');
    if (raw.length > MAX_BODY) return fail_('Permintaan terlalu besar.');

    var body;
    try {
      body = JSON.parse(raw);
    } catch (parseErr) {
      return fail_('Format JSON tidak valid.');
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail_('Format permintaan tidak valid.');

    var action = String(body.action || '').trim().toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(ACTIONS, action)) return fail_('Aksi tidak dikenali.');
    return jsonResponse_(ACTIONS[action](body));
  } catch (err) {
    if (err && err.busy) return fail_(ERROR_BUSY, 'busy');
    // Hanya terlihat oleh pemilik script di menu Executions. Tidak pernah memuat isi permintaan.
    console.error(err && err.stack ? err.stack : String(err));
    return fail_(ERROR_SERVER);
  }
}

/* =========================================================
   AKUN
   ========================================================= */

function handleRegister_(body) {
  var name = cleanName_(body.name);
  var email = normalizeEmail_(body.email);
  var password = body.password;

  if (name.length < NAME_MIN || name.length > NAME_MAX) return error_('Nama harus 2 sampai 60 karakter.');
  if (!isValidEmail_(email)) return error_('Format email tidak valid.');
  if (!isValidNewPassword_(password)) return error_(ERROR_PASSWORD);
  if (peekLimit_('register') >= MAX_REGISTER_PER_HOUR) return error_('Pendaftaran sedang dibatasi. Coba lagi nanti.');

  var salt = generateSalt_();
  var passHash = hashPassword_(password, salt, getPepper_(), HASH_ITERATIONS); // lambat, jadi di luar lock
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  return withLock_(function () {
    var users = getRequiredSheet_(ss, SHEET_USERS);
    if (findUserByEmail_(users, email)) {
      appendLog_(ss, email, 'register', false, 'duplicate_email');
      return error_('Email sudah terdaftar. Coba masuk.');
    }
    if (overLimit_('register', 1, MAX_REGISTER_PER_HOUR, 3600)) return error_('Pendaftaran sedang dibatasi. Coba lagi nanti.');

    var now = new Date().toISOString();
    var userId = 'u-' + Utilities.getUuid();
    writeRows_(users, [[userId, now, sanitizeForSheet_(name), sanitizeForSheet_(email), salt, passHash, now, 1, 'active']]);
    var session = createSession_(ss, userId, body.sessionDays);
    appendLog_(ss, email, 'register', true, '');
    return { ok: true, token: session.token, expiresAt: session.expiresAt, user: { id: userId, name: name, email: email } };
  });
}

function handleLogin_(body) {
  var email = normalizeEmail_(body.email);
  var password = body.password;
  if (!isValidEmail_(email) || typeof password !== 'string' || !password || password.length > PASSWORD_MAX) return error_(ERROR_LOGIN);

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var attempt = takeAttempt_(email);
  if (attempt > MAX_LOGIN_ATTEMPTS) return error_(ERROR_LOCKED, 'locked');

  var found = findUserByEmail_(getRequiredSheet_(ss, SHEET_USERS), email);
  // Email yang tidak ada tetap di-hash, supaya waktu jawabnya tidak membocorkan siapa yang terdaftar.
  var correct = verifyPassword_(password, found ? String(found.row[4]) : 'tidak-ada', found ? String(found.row[5]) : 'sha256$' + HASH_ITERATIONS + '$-');

  if (!found || !correct || !isActive_(found.row)) {
    return failedAttempt_(ss, email, 'login', attempt, !found ? 'not_found' : correct ? 'account_disabled' : 'bad_password', ERROR_LOGIN);
  }

  clearAttempts_(email);
  return withLock_(function () {
    cleanUpSometimes_(ss);
    var users = getRequiredSheet_(ss, SHEET_USERS);
    var user = findUserByEmail_(users, email); // baca ulang: password atau status bisa saja baru berubah
    if (!user || !isActive_(user.row) || String(user.row[5]) !== String(found.row[5])) return error_(ERROR_LOGIN);

    users.getRange(user.rowNumber, 7, 1, 2).setValues([[new Date().toISOString(), (Number(user.row[7]) || 0) + 1]]);
    var session = createSession_(ss, String(user.row[0]), body.sessionDays);
    appendLog_(ss, email, 'login', true, '');
    return { ok: true, token: session.token, expiresAt: session.expiresAt, user: publicUser_(user.row) };
  });
}

function handleSession_(body) {
  var session = readSession_(SpreadsheetApp.getActiveSpreadsheet(), body.token);
  if (!session) return error_(ERROR_SESSION, 'session');
  return { ok: true, expiresAt: session.expiresAt, user: publicUser_(session.user) };
}

function handleLogout_(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!isTokenLike_(body.token)) return { ok: true };
  return withLock_(function () {
    var sessions = getRequiredSheet_(ss, SHEET_SESSIONS);
    var found = findSession_(sessions, body.token);
    if (found) {
      sessions.getRange(found.rowNumber, 5).setValue(true);
      var user = findUserById_(getRequiredSheet_(ss, SHEET_USERS), String(found.row[1]));
      appendLog_(ss, user ? unsanitizeFromSheet_(user.row[3]) : '', 'logout', true, '');
    }
    return { ok: true };
  });
}

function handleChangePassword_(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var session = readSession_(ss, body.token);
  if (!session) return error_(ERROR_SESSION, 'session');
  if (!isValidNewPassword_(body.newPassword)) return error_(ERROR_PASSWORD);
  if (body.newPassword === body.oldPassword) return error_('Password baru harus berbeda dari yang lama.');

  var email = normalizeEmail_(unsanitizeFromSheet_(session.user[3]));
  var attempt = takeAttempt_(email); // hitungannya jadi satu dengan login
  if (attempt > MAX_LOGIN_ATTEMPTS) return error_(ERROR_LOCKED, 'locked');

  var old = typeof body.oldPassword === 'string' ? body.oldPassword : '';
  var oldHash = String(session.user[5]);
  if (old.length > PASSWORD_MAX || !verifyPassword_(old, String(session.user[4]), oldHash)) {
    return failedAttempt_(ss, email, 'change_password', attempt, 'bad_password', 'Password lama salah.');
  }

  clearAttempts_(email);
  var salt = generateSalt_();
  var passHash = hashPassword_(body.newPassword, salt, getPepper_(), HASH_ITERATIONS);

  return withLock_(function () {
    var users = getRequiredSheet_(ss, SHEET_USERS);
    var user = findUserById_(users, session.userId);
    if (!user || !readSession_(ss, body.token)) return error_(ERROR_SESSION, 'session');
    if (String(user.row[5]) !== oldHash) return error_('Password baru saja diganti dari tempat lain. Coba lagi.');
    users.getRange(user.rowNumber, 5, 1, 2).setValues([[salt, passHash]]);
    revokeOtherSessions_(ss, session.userId, hashToken_(body.token));
    appendLog_(ss, email, 'change_password', true, '');
    return { ok: true };
  });
}

/* =========================================================
   RIWAYAT
   ========================================================= */

/** Simpan sampai 50 ronde. Aman diulang: entri dikenali dari user_id + entry_id. */
function handleSaveHistory_(body) {
  var entries = body.entries;
  if (!Array.isArray(entries) || entries.length > MAX_ENTRIES_PER_CALL) return error_('Daftar riwayat tidak valid.', 'invalid');

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var session = readSession_(ss, body.token);
  if (!session) return error_(ERROR_SESSION, 'session');
  if (overLimit_('save_' + session.userId, 1, MAX_SAVE_CALLS, 600)) return error_('Terlalu sering menyimpan. Coba lagi nanti.', 'limit');

  var now = new Date();
  var good = {};
  var saved = [];
  var rejected = [];
  entries.forEach(function (entry) {
    var clean = cleanEntry_(entry, now);
    if (clean) good[clean.id] = clean;
    else if (entry && typeof entry.id === 'string') rejected.push(entry.id);
  });
  saved = Object.keys(good);
  // games: supaya klien tahu apakah ronde ditolak karena isinya salah atau karena gamenya belum dikenal di sini.
  if (!saved.length) return { ok: true, saved: [], rejected: rejected, games: Object.keys(GAMES) };

  return withLock_(function () {
    var history = getRequiredSheet_(ss, SHEET_HISTORY);
    var known = savedEntryIds_(history, session.userId);
    var rows = saved.filter(function (id) {
      return !known[id];
    }).map(function (id) {
      var e = good[id];
      return [e.id, session.userId, e.game, e.mode, e.result, e.score === null ? '' : e.score, e.seconds, e.at, now.toISOString()];
    });
    if (rows.length) {
      if (overLimit_('rows_' + session.userId, rows.length, MAX_NEW_ENTRIES, 21600)) return error_('Riwayat yang dikirim terlalu banyak. Sisanya dikirim nanti.', 'limit');
      writeRows_(history, rows);
    }
    return { ok: true, saved: saved, rejected: rejected, games: Object.keys(GAMES) };
  });
}

/** Entri yang sudah diperiksa, atau null bila tidak akan pernah bisa diterima. */
// Level dan bintang berbagi kolom mode, jadi tidak perlu mengubah tabel History lama.
function campaignMode_(game, mode, result) {
  var parts = typeof mode === 'string' && /^lv([1-9]\d?)-s([0-3])$/.exec(mode);
  if (!parts || Number(parts[1]) > game.levels) return null;
  var stars = Number(parts[2]);
  return result === (stars ? 'win' : 'lose') ? { level: Number(parts[1]), stars: stars } : null;
}

function cleanEntry_(entry, now) {
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{7,63}$/.test(entry.id)) return null;
  if (typeof entry.game !== 'string' || !Object.prototype.hasOwnProperty.call(GAMES, entry.game)) return null;
  var game = GAMES[entry.game];
  var mode = entry.mode === undefined || entry.mode === null ? '' : entry.mode;
  if (game.levels) {
    var stage = campaignMode_(game, mode, entry.result);
    if (!stage || typeof entry.score !== 'number') return null;
    if (entry.game === 'embun-langit' && entry.score !== stage.stars * 300) return null;
  } else if (mode !== '' && game.modes.indexOf(mode) === -1) return null;
  if (RESULTS.indexOf(entry.result) === -1) return null;

  var score = entry.score === undefined ? null : entry.score;
  if (score !== null) {
    if (typeof score !== 'number' || !isFinite(score)) return null;
    score = Math.round(score);
    if (score < game.min || score > game.max) return null;
  }
  if (typeof entry.seconds !== 'number' || !isFinite(entry.seconds)) return null;
  var seconds = Math.min(MAX_SECONDS, Math.max(0, Math.round(entry.seconds)));

  if (typeof entry.at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?(Z|[+-]\d\d:\d\d)$/.test(entry.at)) return null;
  var time = Date.parse(entry.at);
  if (isNaN(time)) return null;
  // Jam perangkat bisa salah. Rondenya tetap sah, jadi waktunya diganti jam server.
  if (time > now.getTime() || time < Date.UTC(2024, 0, 1)) time = now.getTime();

  return { id: entry.id, game: entry.game, mode: mode, result: entry.result, score: score, seconds: seconds, at: new Date(time).toISOString() };
}

/** Riwayat terbaru, ringkasan semua ronde, rekor, total gold, dan skin satu pengguna. */
function handleHistory_(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var session = readSession_(ss, body.token);
  if (!session) return error_(ERROR_SESSION, 'session');

  var entries = readEntries_(getRequiredSheet_(ss, SHEET_HISTORY), session.userId);
  entries.sort(function (a, b) {
    return a.at < b.at ? 1 : a.at > b.at ? -1 : 0;
  });
  return {
    ok: true,
    entries: entries.slice(0, HISTORY_LIMIT),
    summary: summarize_(entries),
    bests: bestScores_(entries),
    gold: totalGold_(entries),
    purchases: readPurchases_(ss.getSheetByName(SHEET_PURCHASES), session.userId),
    games: Object.keys(GAMES)
  };
}

function savedEntryIds_(history, userId) {
  var known = Object.create(null);
  var last = history.getLastRow();
  if (last < 2) return known;
  history.getRange(2, 1, last - 1, 2).getValues().forEach(function (row) {
    if (String(row[1]) === userId) known[String(row[0])] = true;
  });
  return known;
}

/** Baca kolom user_id dulu, lalu hanya blok baris yang memuat pengguna ini. */
function readEntries_(history, userId) {
  var last = history.getLastRow();
  if (last < 2) return [];
  var owners = history.getRange(2, 2, last - 1, 1).getValues();
  var first = -1;
  var end = -1;
  owners.forEach(function (row, i) {
    if (String(row[0]) !== userId) return;
    if (first === -1) first = i;
    end = i;
  });
  if (first === -1) return [];

  return history.getRange(first + 2, 1, end - first + 1, 8).getValues()
    .filter(function (row) {
      return String(row[1]) === userId;
    })
    .map(function (row) {
      return {
        id: String(row[0]),
        game: String(row[2]),
        mode: String(row[3]),
        result: String(row[4]),
        score: toNumber_(row[5]),
        seconds: toNumber_(row[6]) || 0,
        at: toIso_(row[7])
      };
    })
    .filter(function (entry) {
      return entry.at && Object.prototype.hasOwnProperty.call(GAMES, entry.game); // baris yang rusak karena diedit tangan dilewati
    });
}

function summarize_(entries) {
  var summary = { plays: 0, seconds: 0, games: {} };
  entries.forEach(function (entry) {
    var game = summary.games[entry.game] || (summary.games[entry.game] = { plays: 0, wins: 0, lastAt: '' });
    summary.plays += 1;
    summary.seconds += entry.seconds;
    game.plays += 1;
    if (entry.result === 'win') game.wins += 1;
    var rules = GAMES[entry.game];
    if (rules.levels && entry.result === 'win') {
      var stage = campaignMode_(rules, entry.mode, entry.result);
      if (stage) {
        if (!game.stars) game.stars = {};
        game.stars[stage.level] = Math.max(game.stars[stage.level] || 0, stage.stars);
      }
    }
    if (entry.at > game.lastAt) game.lastAt = entry.at;
  });
  return summary;
}

function bestScores_(entries) {
  var bests = {};
  entries.forEach(function (entry) {
    var game = GAMES[entry.game];
    if (entry.score === null || entry.score <= 0 || (game.winOnly && entry.result !== 'win') || (game.keyByMode && !entry.mode)) return;
    var key = game.keyByMode ? entry.game + '-' + entry.mode : entry.game;
    var best = bests[key];
    if (best === undefined || (game.order === 'high' ? entry.score > best : entry.score < best)) bests[key] = entry.score;
  });
  return bests;
}

/* =========================================================
   GOLD DAN SKIN
   ========================================================= */

/** Rumus yang sama dengan Supis.goldFor di js/core.js. */
function goldFor_(entry) {
  var rule = GOLD[entry.game];
  if (!rule) return 0;
  if (rule.win) return (entry.result === 'win' && rule.win[entry.mode]) || 0;
  return Math.min(rule.max, Math.max(0, Math.floor((entry.score || 0) / rule.per)));
}

function totalGold_(entries) {
  return entries.reduce(function (sum, entry) {
    return sum + goldFor_(entry);
  }, 0);
}

/** Beli satu skin. Aman diulang: skin yang sudah dimiliki tidak dibayar dua kali. */
function handleBuy_(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var session = readSession_(ss, body.token);
  if (!session) return error_(ERROR_SESSION, 'session');
  var game = String(body.game || '');
  var skin = String(body.skin || '');
  var prices = Object.prototype.hasOwnProperty.call(SKINS, game) ? SKINS[game] : {};
  if (!Object.prototype.hasOwnProperty.call(prices, skin)) return error_('Skin ini belum ada di server.', 'unknown');
  if (overLimit_('buy_' + session.userId, 1, MAX_BUY_CALLS, 600)) return error_('Terlalu sering membeli. Coba lagi nanti.', 'limit');

  // Riwayat hanya bisa bertambah, jadi goldnya boleh dihitung di luar lock. Yang dibelanjakan dibaca di dalam.
  var earned = totalGold_(readEntries_(getRequiredSheet_(ss, SHEET_HISTORY), session.userId));

  return withLock_(function () {
    var sheet = ss.getSheetByName(SHEET_PURCHASES);
    var owned = readPurchases_(sheet, session.userId);
    var spent = 0;
    for (var i = 0; i < owned.length; i++) {
      if (owned[i].game === game && owned[i].skin === skin) return { ok: true, game: game, skin: skin, price: owned[i].price };
      spent += owned[i].price;
    }
    if (earned - spent < prices[skin]) return error_('Gold kamu belum cukup.', 'gold');
    sheet = sheet || ensureSheet_(ss, SHEET_PURCHASES, HEADERS.Purchases);
    writeRows_(sheet, [[session.userId, game, skin, prices[skin], new Date().toISOString()]]);
    return { ok: true, game: game, skin: skin, price: prices[skin] };
  });
}

/** [{ game, skin, price }] milik satu pengguna. sheet boleh null: belum pernah ada yang membeli. */
function readPurchases_(sheet, userId) {
  var last = sheet ? sheet.getLastRow() : 0;
  if (last < 2) return [];
  return sheet.getRange(2, 1, last - 1, 4).getValues()
    .filter(function (row) {
      return String(row[0]) === userId;
    })
    .map(function (row) {
      return { game: String(row[1]), skin: String(row[2]), price: Math.max(0, toNumber_(row[3]) || 0) };
    });
}

/* =========================================================
   SESI
   ========================================================= */

function isTokenLike_(token) {
  return typeof token === 'string' && token.length >= 32 && token.length <= 256;
}

// Diawali huruf, jadi Sheets tidak pernah mengira hash ini angka atau rumus.
function hashToken_(token) {
  return 'h' + sha256Hex_(token);
}

/** { userId, user (baris Users), expiresAt } bila token masih berlaku, selain itu null. */
function readSession_(ss, token) {
  if (!isTokenLike_(token)) return null;
  var found = findSession_(getRequiredSheet_(ss, SHEET_SESSIONS), token);
  if (!found || isTrue_(found.row[4])) return null;
  var expiresAt = toIso_(found.row[3]);
  if (!expiresAt || Date.parse(expiresAt) <= Date.now()) return null;
  var user = findUserById_(getRequiredSheet_(ss, SHEET_USERS), String(found.row[1]));
  if (!user || !isActive_(user.row)) return null;
  return { userId: String(user.row[0]), user: user.row, expiresAt: expiresAt };
}

function findSession_(sessions, token) {
  var hash = hashToken_(token);
  return findRow_(sessions, HEADERS.Sessions.length, function (row) {
    return constantTimeEqual_(String(row[0]), hash);
  });
}

/** Hanya dipanggil di dalam lock. */
function createSession_(ss, userId, sessionDays) {
  var now = Date.now();
  var token = Utilities.getUuid() + '-' + Utilities.getUuid() + '-' + randomHex_(16);
  var expiresAt = new Date(now + resolveSessionDays_(sessionDays) * 86400000).toISOString();
  writeRows_(getRequiredSheet_(ss, SHEET_SESSIONS), [[hashToken_(token), userId, new Date(now).toISOString(), expiresAt, false]]);
  return { token: token, expiresAt: expiresAt };
}

function revokeOtherSessions_(ss, userId, keepHash) {
  var sessions = getRequiredSheet_(ss, SHEET_SESSIONS);
  var last = sessions.getLastRow();
  if (last < 2) return;
  var revoked = sessions.getRange(2, 1, last - 1, 5).getValues().map(function (row) {
    return [isTrue_(row[4]) || (String(row[1]) === userId && String(row[0]) !== keepHash)];
  });
  sessions.getRange(2, 5, revoked.length, 1).setValues(revoked);
}

/** Beberapa jam sekali: buang sesi yang sudah mati dan pangkas Log. Hanya dipanggil di dalam lock. */
function cleanUpSometimes_(ss) {
  var cache = CacheService.getScriptCache();
  if (cache.get('cleaned')) return;
  cache.put('cleaned', '1', CLEANUP_EVERY);

  var sessions = getRequiredSheet_(ss, SHEET_SESSIONS);
  var count = sessions.getLastRow() - 1;
  if (count > 0) {
    var rows = sessions.getRange(2, 1, count, 5).getValues();
    var alive = rows.filter(function (row) {
      return !isTrue_(row[4]) && Date.parse(toIso_(row[3])) > Date.now();
    }).map(function (row) {
      return [String(row[0]), String(row[1]), toIso_(row[2]), toIso_(row[3]), false];
    });
    if (alive.length < count) {
      if (alive.length) sessions.getRange(2, 1, alive.length, 5).setValues(alive);
      sessions.getRange(2 + alive.length, 1, count - alive.length, 5).clearContent();
    }
  }

  var log = ss.getSheetByName(SHEET_LOG);
  var extra = log ? log.getLastRow() - 1 - LOG_KEEP : 0;
  if (extra > 0) log.deleteRows(2, extra);
}

/* =========================================================
   BATAS PERCOBAAN DAN LOCK
   ========================================================= */

/** Jalankan fn sendirian. Isi sheet dipastikan tertulis sebelum giliran berikutnya. */
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    throw { busy: true };
  }
  try {
    var result = fn();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}

function limitState_(name) {
  var parts = String(CacheService.getScriptCache().get('limit_' + name) || '').split(':');
  var until = Number(parts[1]) || 0;
  return until > Date.now() ? { count: Number(parts[0]) || 0, until: until } : null;
}

function peekLimit_(name) {
  var state = limitState_(name);
  return state ? state.count : 0;
}

/** Tambah hitungan dalam jendela waktu tetap. true berarti melewati batas (dan tidak ikut dihitung). */
function overLimit_(name, amount, max, windowSeconds) {
  var state = limitState_(name) || { count: 0, until: Date.now() + windowSeconds * 1000 };
  if (state.count + amount > max) return true;
  CacheService.getScriptCache().put('limit_' + name, (state.count + amount) + ':' + state.until, Math.max(1, Math.ceil((state.until - Date.now()) / 1000)));
  return false;
}

function attemptKey_(email) {
  return 'fail_' + sha256Hex_(email).slice(0, 48);
}

/** Percobaan dihitung sebelum password diperiksa, jadi tebakan yang dikirim serentak tetap terhitung semua. */
function takeAttempt_(email) {
  return withLock_(function () {
    var cache = CacheService.getScriptCache();
    var count = (parseInt(cache.get(attemptKey_(email)) || '0', 10) || 0) + 1;
    if (count <= MAX_LOGIN_ATTEMPTS) cache.put(attemptKey_(email), String(count), LOCKOUT_SECONDS);
    return count;
  });
}

function clearAttempts_(email) {
  CacheService.getScriptCache().remove(attemptKey_(email));
}

function failedAttempt_(ss, email, event, attempt, note, message) {
  var locked = attempt >= MAX_LOGIN_ATTEMPTS;
  appendLog_(ss, email, locked ? 'locked' : event, false, note);
  return locked ? error_(ERROR_LOCKED, 'locked') : error_(message);
}

/* =========================================================
   SHEET
   ========================================================= */

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    // Kolom kosong ikut dihitung dalam batas 10 juta sel, jadi dibuang.
    var spare = sheet.getMaxColumns() - headers.length;
    if (spare > 0) sheet.deleteColumns(headers.length + 1, spare);
  }
  sheet.setFrozenRows(1);
  return sheet;
}

function getRequiredSheet_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) throw new Error('Tab "' + name + '" belum ada. Jalankan setup() dulu.');
  return sheet;
}

/** Tambah baris sekaligus. Teks dipaksa jadi teks biasa, supaya "0812" atau "1-2" tidak diubah Sheets.
    Hanya dipanggil di dalam lock. */
function writeRows_(sheet, rows) {
  var start = sheet.getLastRow() + 1;
  var missing = start + rows.length - 1 - sheet.getMaxRows();
  if (missing > 0) sheet.insertRowsAfter(sheet.getMaxRows(), missing + 200);
  var range = sheet.getRange(start, 1, rows.length, rows[0].length);
  range.setNumberFormats(rows.map(function (row) {
    return row.map(function (value) {
      return typeof value === 'string' ? '@' : '0';
    });
  }));
  range.setValues(rows);
}

/** Baris terakhir yang cocok, atau null. */
function findRow_(sheet, width, matches) {
  var last = sheet.getLastRow();
  if (last < 2) return null;
  var values = sheet.getRange(2, 1, last - 1, width).getValues();
  for (var i = values.length - 1; i >= 0; i--) {
    if (matches(values[i])) return { rowNumber: i + 2, row: values[i] };
  }
  return null;
}

function findUserByEmail_(users, email) {
  return findRow_(users, HEADERS.Users.length, function (row) {
    return normalizeEmail_(unsanitizeFromSheet_(row[3])) === email;
  });
}

function findUserById_(users, userId) {
  return findRow_(users, HEADERS.Users.length, function (row) {
    return String(row[0]) === userId;
  });
}

function isActive_(userRow) {
  return String(userRow[8]).trim().toLowerCase() === 'active';
}

function publicUser_(userRow) {
  return { id: String(userRow[0]), name: unsanitizeFromSheet_(userRow[2]), email: unsanitizeFromSheet_(userRow[3]) };
}

function appendLog_(ss, email, event, ok, note) {
  var log = ss.getSheetByName(SHEET_LOG);
  if (log) log.appendRow([new Date().toISOString(), sanitizeForSheet_(email), event, Boolean(ok), note]);
}

/* Sheets bisa mengembalikan Date atau angka walau yang ditulis teks (misalnya setelah diedit tangan). */

function toIso_(value) {
  if (value === '' || value === null || value === undefined) return '';
  var time = Object.prototype.toString.call(value) === '[object Date]' ? value.getTime() : Date.parse(String(value));
  return isNaN(time) ? '' : new Date(time).toISOString();
}

function toNumber_(value) {
  if (value === '' || value === null || value === undefined) return null;
  var number = Number(value);
  return isFinite(number) ? number : null;
}

function isTrue_(value) {
  return value === true || String(value).toLowerCase() === 'true';
}

/** Cegah formula injection: teks dari pengguna yang diawali =, +, -, atau @ diberi tanda petik di depan. */
function sanitizeForSheet_(value) {
  var text = String(value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function unsanitizeFromSheet_(value) {
  var text = String(value === null || value === undefined ? '' : value);
  return /^'[=+\-@]/.test(text) ? text.slice(1) : text;
}

/* =========================================================
   KEAMANAN DAN VALIDASI
   ========================================================= */

function getPepper_() {
  var pepper = PropertiesService.getScriptProperties().getProperty(PROP_PEPPER);
  if (!pepper) throw new Error('AUTH_PEPPER belum dibuat. Jalankan setup() dulu.');
  return pepper;
}

function resolveSessionDays_(requested) {
  var days = parseInt(requested, 10);
  if (days >= 1 && days <= 30) return days;
  days = parseInt(PropertiesService.getScriptProperties().getProperty(PROP_SESSION_DAYS), 10);
  return days >= 1 && days <= 30 ? days : DEFAULT_SESSION_DAYS;
}

function generateSalt_() {
  return 's-' + Utilities.getUuid() + '-' + Utilities.getUuid();
}

function randomHex_(length) {
  var out = '';
  for (var i = 0; i < length; i++) out += Math.floor(Math.random() * 16).toString(16);
  return out;
}

function sha256Hex_(text) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8)
    .map(function (byte) {
      return ((byte + 256) % 256).toString(16).padStart(2, '0');
    })
    .join('');
}

function hashPassword_(password, salt, pepper, rounds) {
  var algorithm = Utilities.DigestAlgorithm.SHA_256;
  var digest = Utilities.computeDigest(algorithm, pepper + ':' + salt + ':' + password, Utilities.Charset.UTF_8);
  var saltDigest = Utilities.computeDigest(algorithm, pepper + ':' + salt, Utilities.Charset.UTF_8);
  for (var i = 1; i < rounds; i++) digest = Utilities.computeDigest(algorithm, digest.concat(saltDigest));
  return 'sha256$' + rounds + '$' + Utilities.base64Encode(digest);
}

/** Jumlah putaran ikut tersimpan, jadi HASH_ITERATIONS boleh dinaikkan tanpa merusak akun lama. */
function verifyPassword_(password, salt, storedHash) {
  var parts = storedHash.split('$');
  var rounds = parseInt(parts[1], 10);
  if (parts.length !== 3 || parts[0] !== 'sha256' || !(rounds >= 1 && rounds <= 20000)) return false;
  return constantTimeEqual_(hashPassword_(password, salt, getPepper_(), rounds), storedHash);
}

function constantTimeEqual_(a, b) {
  var diff = a.length ^ b.length;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ (i < b.length ? b.charCodeAt(i) : 0);
  return diff === 0;
}

function cleanName_(name) {
  if (typeof name !== 'string') return '';
  return name.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
}

function normalizeEmail_(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function isValidEmail_(email) {
  return email.length > 0 && email.length <= EMAIL_MAX && /^[^\s@\u0000-\u001f]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function isValidNewPassword_(password) {
  return typeof password === 'string' && password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX &&
    /[A-Za-z]/.test(password) && /[0-9]/.test(password);
}

/* =========================================================
   JAWABAN
   ========================================================= */

function error_(message, code) {
  return code ? { ok: false, error: message, code: code } : { ok: false, error: message };
}

function fail_(message, code) {
  return jsonResponse_(error_(message, code));
}

function jsonResponse_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
