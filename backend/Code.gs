/**
 * Backend SUPIS GAME: login, riwayat bermain, gold, skin, teman, chat, dan battle (Google Apps Script, terikat ke Google Sheet).
 *
 * Cara memasang: lihat backend/SETUP.md
 * Kontrak API: lihat docs/V2.md, docs/V4.md, docs/V8.md, dan docs/HADIAH.md
 * Jangan pernah menaruh password, email, ID spreadsheet, atau pepper di file ini.
 */

var SHEET_USERS = 'Users';
var SHEET_SESSIONS = 'Sessions';
var SHEET_LOG = 'Log';
var SHEET_HISTORY = 'History';
// Tab di bawah ini dibuat sendiri saat pertama kali dibutuhkan.
var SHEET_PURCHASES = 'Purchases';
var SHEET_FRIENDS = 'Friends';
var SHEET_MESSAGES = 'Messages';
var SHEET_BATTLES = 'Battles';
var SHEET_BONUS = 'Bonus'; // gold tambahan yang diketik pengelola dengan tangan

var HEADERS = {
  Users: ['user_id', 'created_at', 'name', 'email', 'salt', 'pass_hash', 'last_login_at', 'login_count', 'status'],
  Sessions: ['token_hash', 'user_id', 'created_at', 'expires_at', 'revoked'],
  Log: ['time', 'email', 'event', 'ok', 'note'],
  History: ['entry_id', 'user_id', 'game', 'mode', 'result', 'score', 'seconds', 'played_at', 'received_at', 'gold'], // gold hanya terisi untuk game yang belum ada di GAMES
  Purchases: ['user_id', 'game', 'skin', 'price', 'bought_at'],
  Friends: ['from_id', 'to_id', 'status', 'created_at', 'updated_at'], // satu baris per pasangan, status: pending, friend, none
  Messages: ['message_id', 'from_id', 'to_id', 'text', 'sent_at'],
  Battles: ['battle_id', 'round', 'host_id', 'guest_id', 'game', 'level', 'host_score', 'guest_score', 'winner', 'played_at'],
  Bonus: ['player_id', 'gold', 'note']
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
  'hoki-neon': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'solitaire-istana': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'parkir-kilat': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'cermin-laser': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'heli-penolong': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'basket-bintang': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'tenis-meja': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'rally-bukit': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'domino-raja': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'pancing-juara': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'irama-kilat': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'mahjong-naga': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'perang-laut': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'katapel-raja': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'kereta-kota': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'dek-naga': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'lereng-neon': { modes: [], order: 'high', min: 0, max: 10000000 },
  'boling-kilau': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'tebas-buah': { modes: [], order: 'high', min: 0, max: 10000000 },
  'juragan-warung': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'ludo-raja': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'catur-raja': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'biliar-malam': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'pinball-galaksi': { modes: [], order: 'high', min: 0, max: 10000000 },
  'adu-penalti': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'tebak-kata': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'congklak-emas': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'layang-raja': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'balap-langit': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'petualang-gua': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'gabung-mahkota': { modes: [], order: 'high', min: 0, max: 10000000 },
  'tambang-kilau': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'pusaran-permata': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'gelembung-sihir': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'panah-angin': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'koki-kilat': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'taktik-ranjau': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'labirin-cahaya': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'golf-mini': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'jatuh-warna': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'serbu-bintang': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'benteng-prisma': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'menara-gema': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'laga-pantul': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'kilat-kartu': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'lompat-awan': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'orbit-rona': { levels: 50, order: 'high', min: 0, max: 10000000 },
  'raja-palung': { modes: [], order: 'high', min: 0, max: 10000000 },
  'embun-langit': { levels: 50, order: 'high', min: 0, max: 900 },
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
  'hoki-neon': { per: 120, max: 35 },
  'solitaire-istana': { per: 120, max: 35 },
  'parkir-kilat': { per: 110, max: 35 },
  'cermin-laser': { per: 110, max: 35 },
  'heli-penolong': { per: 130, max: 35 },
  'basket-bintang': { per: 120, max: 35 },
  'tenis-meja': { per: 120, max: 35 },
  'rally-bukit': { per: 150, max: 35 },
  'domino-raja': { per: 120, max: 35 },
  'pancing-juara': { per: 120, max: 35 },
  'irama-kilat': { per: 120, max: 35 },
  'mahjong-naga': { per: 120, max: 35 },
  'perang-laut': { per: 120, max: 35 },
  'katapel-raja': { per: 150, max: 35 },
  'kereta-kota': { per: 120, max: 35 },
  'dek-naga': { per: 200, max: 35 },
  'lereng-neon': { per: 120, max: 60 },
  'boling-kilau': { per: 120, max: 35 },
  'tebas-buah': { per: 120, max: 60 },
  'juragan-warung': { per: 200, max: 35 },
  'ludo-raja': { per: 150, max: 35 },
  'catur-raja': { per: 150, max: 35 },
  'biliar-malam': { per: 150, max: 35 },
  'pinball-galaksi': { per: 2500, max: 60 },
  'adu-penalti': { per: 120, max: 35 },
  'tebak-kata': { per: 100, max: 35 },
  'congklak-emas': { per: 120, max: 35 },
  'layang-raja': { per: 120, max: 35 },
  'balap-langit': { per: 150, max: 35 },
  'petualang-gua': { per: 150, max: 35 },
  'gabung-mahkota': { per: 150, max: 60 },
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
  'hoki-neon': { perak: 100, safir: 150, mahkota: 250 },
  'solitaire-istana': { perak: 100, safir: 150, mahkota: 250 },
  'parkir-kilat': { perak: 100, safir: 150, mahkota: 250 },
  'cermin-laser': { perak: 100, safir: 150, mahkota: 250 },
  'heli-penolong': { perak: 100, safir: 150, mahkota: 250 },
  'basket-bintang': { perak: 100, safir: 150, mahkota: 250 },
  'tenis-meja': { perak: 100, safir: 150, mahkota: 250 },
  'rally-bukit': { perak: 100, safir: 150, mahkota: 250 },
  'domino-raja': { perak: 100, safir: 150, mahkota: 250 },
  'pancing-juara': { perak: 100, safir: 150, mahkota: 250 },
  'irama-kilat': { perak: 100, safir: 150, mahkota: 250 },
  'mahjong-naga': { perak: 100, safir: 150, mahkota: 250 },
  'perang-laut': { perak: 100, safir: 150, mahkota: 250 },
  'katapel-raja': { perak: 100, safir: 150, mahkota: 250 },
  'kereta-kota': { perak: 100, safir: 150, mahkota: 250 },
  'dek-naga': { perak: 100, safir: 150, mahkota: 250 },
  'lereng-neon': { perak: 100, safir: 150, mahkota: 250 },
  'boling-kilau': { perak: 100, safir: 150, mahkota: 250 },
  'tebas-buah': { perak: 100, safir: 150, mahkota: 250 },
  'juragan-warung': { perak: 100, safir: 150, mahkota: 250 },
  'ludo-raja': { perak: 100, safir: 150, mahkota: 250 },
  'catur-raja': { perak: 100, safir: 150, mahkota: 250 },
  'biliar-malam': { perak: 100, safir: 150, mahkota: 250 },
  'pinball-galaksi': { perak: 100, safir: 150, mahkota: 250 },
  'adu-penalti': { perak: 100, safir: 150, mahkota: 250 },
  'tebak-kata': { perak: 100, safir: 150, mahkota: 250 },
  'congklak-emas': { perak: 100, safir: 150, mahkota: 250 },
  'layang-raja': { perak: 100, safir: 150, mahkota: 250 },
  'balap-langit': { perak: 100, safir: 150, mahkota: 250 },
  'petualang-gua': { perak: 100, safir: 150, mahkota: 250 },
  'gabung-mahkota': { perak: 100, safir: 150, mahkota: 250 },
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
var FEATURES = ['history', 'gold', 'skins', 'levels', 'social', 'bonus', 'hadiah', 'gamebaru'];
var RESULTS = ['win', 'lose', 'draw', 'over'];

/**
 * Game yang belum terdaftar di GAMES tetap diterima, supaya file ini tidak perlu dipasang ulang tiap ada game baru.
 * Goldnya memakai angka dari klien (kolom gold di History), paling banyak NEW_GAME_GOLD per ronde.
 */
var NEW_GAME = { free: true, levels: 50, order: 'high', min: 0, max: 10000000 };
var NEW_GAME_ID = /^(?=.{3,24}$)[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
var NEW_GAME_GOLD = 60;
var NEW_GAME_SKINS = { perak: 100, safir: 150, mahkota: 250 };

/**
 * Hadiah dicatat sebagai entri riwayat dengan game semu 'hadiah' dan skor = goldnya. 12 huruf terakhir id-nya adalah
 * kunci hadiah, dan tiap kunci hanya diterima sekali per akun: '<jenis>-<yyyymmdd>' atau 'pre-<8 huruf>'.
 */
var REWARD = 'hadiah';
var REWARD_ID = /^hadiah-[A-Z0-9]{4,12}-(?:(har|mi1|mi2|mi3|rod)-(\d{8})|(pre)-[a-z0-9]{8})$/;
var REWARD_KEY = 12;
var REWARD_GOLD = { har: [10, 50], mi1: [15, 40], mi2: [15, 40], mi3: [15, 40], rod: [5, 100], pre: [20, 100] };
var REWARD_FROM = Date.UTC(2026, 11, 25); // sebelum ini belum ada hadiah
var REWARD_ONCE_MAX = 80; // prestasi per akun, lebih banyak dari daftar di js/rewards.js
var REWARD_DAYS = 62; // kunci harian yang dikirim ke klien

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
var MESSAGE_KEEP = 5000;

// Username disimpan sebagai alamat di domain yang tidak mungkin ada, sama dengan DOMAIN di js/account.js.
var USERNAME_DOMAIN = '@pemain.invalid';
var ID_LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

// Batas per pengguna: [banyaknya, dalam berapa detik]
var LIMIT_FRIENDS = [120, 600];
var LIMIT_FIND = [60, 600];
var LIMIT_ADD = [30, 3600];
var LIMIT_CHAT = [30, 60];
var LIMIT_CHATLOG = [200, 600];
var LIMIT_BATTLE = [20, 600];
var LIMIT_BOARD = [30, 600]; // peringkat yang belum ada di cache
var LIMIT_RECORD = [60, 3600]; // battle yang dicatat, per tuan rumah

var MAX_FRIENDS = 100; // termasuk permintaan yang belum dijawab
var MAX_FOUND = 8;
var CHAT_MAX = 300;
var CHAT_LOG = 60;
var MAX_SLOT = 14336; // karakter JSON
var MAX_INVITES = 5;
var BOARD_ROWS = 20;
var BOARD_RANKS = 1500; // supaya muat di satu kunci cache (100 KB)

// Lama simpan di cache, dalam detik.
var KEEP_SESSION = 120;
var KEEP_FRIENDS = 300;
var KEEP_PERSON = 600;
var KEEP_BOX = 21600;
var KEEP_LOG = 3600;
var KEEP_BATTLE = 7200;
var KEEP_BOARD = 300;
var KEEP_ONLINE = 90;
var TOUCH_EVERY = 30000; // ms
var INVITE_TIME = 120000; // ms
var REVOKED = '-';

var NAME_MIN = 2;
var NAME_MAX = 60;
var EMAIL_MAX = 254;
var PASSWORD_MIN = 8;
var PASSWORD_MAX = 128;

var ERROR_LOGIN = 'Email atau password salah.';
var ERROR_LOCKED = 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.';
var ERROR_SESSION = 'Sesimu sudah berakhir. Masuk lagi, ya.';
var ERROR_PASSWORD = 'Password harus 8 sampai 128 karakter dan berisi minimal 1 huruf dan 1 angka.';
var ERROR_LIMIT = 'Terlalu sering. Coba lagi sebentar lagi.';
var ERROR_NOT_FRIEND = 'Kalian belum berteman.';
var ERROR_BATTLE = 'Battle ini sudah tidak ada.';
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
  buy: handleBuy_,
  poll: social_(handlePoll_),
  friends: social_(handleFriends_, LIMIT_FRIENDS),
  findplayer: social_(handleFindPlayer_, LIMIT_FIND),
  addfriend: social_(handleAddFriend_, LIMIT_ADD),
  answerfriend: social_(handleAnswerFriend_),
  removefriend: social_(handleRemoveFriend_),
  sendchat: social_(handleSendChat_, LIMIT_CHAT),
  chatlog: social_(handleChatLog_, LIMIT_CHATLOG),
  newbattle: social_(handleNewBattle_, LIMIT_BATTLE),
  battle: social_(handleBattle_),
  leaderboard: social_(handleLeaderboard_)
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
      forgetSessions_([String(found.row[0])]);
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
  var early = []; // hadiah bertanggal lebih dari sehari di depan (jam perangkat maju): klien mencoba lagi nanti
  entries.forEach(function (entry) {
    var clean = cleanEntry_(entry, now);
    if (clean && clean.early) {
      early.push(clean.id);
      rejected.push(clean.id);
    } else if (clean) good[clean.id] = clean;
    else if (entry && typeof entry.id === 'string') rejected.push(entry.id);
  });
  saved = Object.keys(good);
  // games: supaya klien tahu apakah ronde ditolak karena isinya salah atau karena gamenya belum dikenal di sini.
  var answer = function () {
    var out = { ok: true, saved: saved, rejected: rejected, games: knownGames_() };
    if (early.length) out.early = early;
    return out;
  };
  if (!saved.length) return answer();

  return withLock_(function () {
    var history = getRequiredSheet_(ss, SHEET_HISTORY);
    var known = savedEntryIds_(history, session.userId);
    var taken = rewardKeys_(Object.keys(known));
    saved = saved.filter(function (id) {
      if (known[id] || good[id].game !== REWARD || takeReward_(taken, id)) return true;
      rejected.push(id);
      return false;
    });
    var fresh = saved.filter(function (id) {
      return !known[id];
    });
    var rows = fresh.map(function (id) {
      var e = good[id];
      return [e.id, session.userId, e.game, e.mode, e.result, e.score === null ? '' : e.score, e.seconds, e.at, now.toISOString()];
    });
    var priced = fresh.some(function (id) {
      return good[id].gold !== undefined;
    });
    if (priced) rows.forEach(function (row, i) {
      row.push(good[fresh[i]].gold === undefined ? '' : good[fresh[i]].gold);
    });
    if (rows.length) {
      if (overLimit_('rows_' + session.userId, rows.length, MAX_NEW_ENTRIES, 21600)) return error_('Riwayat yang dikirim terlalu banyak. Sisanya dikirim nanti.', 'limit');
      if (priced) ensureGoldColumn_(history);
      writeRows_(history, rows);
    }
    return answer();
  });
}

/** Aturan satu game: dari GAMES, aturan umum untuk game yang belum terdaftar, atau null bila id-nya tidak wajar.
    Akhiran tingkat dilarang karena '<game>-<mode>' adalah kunci peringkat. */
function rulesOf_(id) {
  if (typeof id !== 'string') return null;
  if (Object.prototype.hasOwnProperty.call(GAMES, id)) return GAMES[id];
  if (!NEW_GAME_ID.test(id) || /-(easy|medium|hard)$/.test(id) || [REWARD, 'battle', 'constructor'].indexOf(id) !== -1) return null;
  return NEW_GAME;
}

/** Dikirim ke klien sebagai games: ronde game di daftar ini yang tetap ditolak berarti isinya rusak. */
function knownGames_() {
  return Object.keys(GAMES).concat(REWARD);
}

// Level dan bintang berbagi kolom mode, jadi tidak perlu mengubah tabel History lama.
function campaignMode_(game, mode, result) {
  var parts = typeof mode === 'string' && /^lv([1-9]\d?)-s([0-3])$/.exec(mode);
  if (!parts || Number(parts[1]) > game.levels) return null;
  var stars = Number(parts[2]);
  return result === (stars ? 'win' : 'lose') ? { level: Number(parts[1]), stars: stars } : null;
}

/** Entri yang sudah diperiksa, atau null bila tidak akan pernah bisa diterima. */
function cleanEntry_(entry, now) {
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{7,63}$/.test(entry.id)) return null;
  if (entry.game === REWARD) return cleanReward_(entry, now);
  var game = rulesOf_(entry.game);
  if (!game || entry.id.indexOf(REWARD + '-') === 0) return null; // awalan itu khusus hadiah
  var mode = entry.mode === undefined || entry.mode === null ? '' : entry.mode;
  if (game.free) {
    // Tanpa gold, rondenya dikembalikan supaya ditahan klien, bukan disimpan dengan 0 gold.
    if (typeof mode !== 'string' || !/^[a-z0-9-]{0,16}$/.test(mode) || typeof entry.gold !== 'number' || !(entry.gold >= 0)) return null;
    if (/^lv\d/.test(mode) && !campaignMode_(game, mode, entry.result)) return null;
  } else if (game.levels) {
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

  var at = cleanTime_(entry.at, now);
  if (!at) return null;
  var clean = { id: entry.id, game: entry.game, mode: mode, result: entry.result, score: score, seconds: seconds, at: at };
  if (game.free) clean.gold = Math.min(NEW_GAME_GOLD, Math.floor(entry.gold));
  return clean;
}

/** Waktu entri sebagai ISO, atau '' bila tulisannya rusak. */
function cleanTime_(at, now) {
  if (typeof at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?(Z|[+-]\d\d:\d\d)$/.test(at)) return '';
  var time = Date.parse(at);
  if (isNaN(time)) return '';
  // Jam perangkat bisa salah. Rondenya tetap sah, jadi waktunya diganti jam server.
  if (time > now.getTime() || time < Date.UTC(2024, 0, 1)) time = now.getTime();
  return new Date(time).toISOString();
}

/** Hadiah: pola id, tanggal yang benar-benar ada, dan jumlah gold sesuai jenisnya. */
function cleanReward_(entry, now) {
  var parts = REWARD_ID.exec(entry.id);
  var at = cleanTime_(entry.at, now);
  if (!parts || !at || entry.result !== 'over' || entry.mode) return null;
  var range = REWARD_GOLD[parts[1] || parts[3]];
  if (typeof entry.score !== 'number' || entry.score % 1 !== 0 || entry.score < range[0] || entry.score > range[1]) return null;
  var clean = { id: entry.id, game: REWARD, mode: '', result: 'over', score: entry.score, seconds: 0, at: at };
  if (!parts[2]) return clean;
  var day = rewardDay_(parts[2]);
  if (!(day >= REWARD_FROM)) return null;
  // Tanggalnya hari lokal pemain, yang bisa sehari lebih maju dari UTC.
  if (day > now.getTime() + 86400000) clean.early = true;
  return clean;
}

/** '20261227' menjadi milidetik UTC, atau NaN bila tanggalnya tidak ada. */
function rewardDay_(text) {
  var time = Date.UTC(Number(text.slice(0, 4)), Number(text.slice(4, 6)) - 1, Number(text.slice(6)));
  return new Date(time).toISOString().slice(0, 10).replace(/-/g, '') === text ? time : NaN;
}

/** { <kunci>: true } dari id entri yang sudah tersimpan. */
function rewardKeys_(ids) {
  var keys = Object.create(null);
  ids.forEach(function (id) {
    if (id.indexOf(REWARD + '-') === 0) keys[id.slice(-REWARD_KEY)] = true;
  });
  return keys;
}

/** Pakai satu kunci hadiah. false bila sudah pernah diambil atau prestasinya melewati batas. */
function takeReward_(taken, id) {
  var key = id.slice(-REWARD_KEY);
  var once = Object.keys(taken).filter(function (item) {
    return item.indexOf('pre-') === 0;
  }).length;
  if (taken[key] || (key.indexOf('pre-') === 0 && once >= REWARD_ONCE_MAX)) return false;
  taken[key] = true;
  return true;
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
    gold: totalGold_(entries) + bonusGold_(ss, session.userId),
    purchases: readPurchases_(ss.getSheetByName(SHEET_PURCHASES), session.userId),
    rewards: claimedRewards_(entries),
    games: knownGames_()
  };
}

/** Kunci hadiah yang sudah diambil: semua prestasi, dan yang harian dari dua bulan terakhir. */
function claimedRewards_(entries) {
  var ids = entries.filter(function (entry) {
    return entry.game === REWARD;
  }).map(function (entry) {
    return entry.id;
  });
  return Object.keys(rewardKeys_(ids)).filter(function (key) {
    return key.indexOf('pre-') === 0 || rewardDay_(key.slice(4)) > Date.now() - REWARD_DAYS * 86400000;
  });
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

  var width = Math.min(HEADERS.History.length, history.getMaxColumns()); // kolom gold baru ada bila pernah dibutuhkan
  return history.getRange(first + 2, 1, end - first + 1, width).getValues()
    .filter(function (row) {
      return String(row[1]) === userId;
    })
    .map(function (row) {
      var entry = {
        id: String(row[0]),
        game: String(row[2]),
        mode: String(row[3]),
        result: String(row[4]),
        score: toNumber_(row[5]),
        seconds: toNumber_(row[6]) || 0,
        at: toIso_(row[7])
      };
      var rules = rulesOf_(entry.game);
      if (rules && rules.free) entry.gold = Math.min(NEW_GAME_GOLD, Math.max(0, Math.floor(toNumber_(row[9]) || 0)));
      return entry;
    })
    .filter(function (entry) {
      return entry.at && (entry.game === REWARD || rulesOf_(entry.game)); // baris yang rusak karena diedit tangan dilewati
    });
}

/** Sheet lama hanya punya 9 kolom. Hanya dipanggil di dalam lock. */
function ensureGoldColumn_(history) {
  var width = HEADERS.History.length;
  var missing = width - history.getMaxColumns();
  if (missing > 0) history.insertColumnsAfter(width - missing, missing);
  if (String(history.getRange(1, width, 1, 1).getValues()[0][0]) !== 'gold') history.getRange(1, width).setValue('gold');
}

function summarize_(entries) {
  var summary = { plays: 0, seconds: 0, games: {} };
  entries.forEach(function (entry) {
    if (entry.game === REWARD) return; // hadiah bukan ronde
    var game = summary.games[entry.game] || (summary.games[entry.game] = { plays: 0, wins: 0, lastAt: '' });
    summary.plays += 1;
    summary.seconds += entry.seconds;
    game.plays += 1;
    if (entry.result === 'win') game.wins += 1;
    var rules = rulesOf_(entry.game);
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
    var game = rulesOf_(entry.game);
    if (!game || entry.score === null || entry.score <= 0 || (game.winOnly && entry.result !== 'win') || (game.keyByMode && !entry.mode)) return;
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
  if (entry.game === REWARD) return Math.min(100, Math.max(0, Math.floor(entry.score || 0)));
  var rule = GOLD[entry.game];
  if (!rule) return Math.min(NEW_GAME_GOLD, Math.max(0, Math.floor(entry.gold || 0)));
  if (rule.win) return (entry.result === 'win' && rule.win[entry.mode]) || 0;
  return Math.min(rule.max, Math.max(0, Math.floor((entry.score || 0) / rule.per)));
}

function totalGold_(entries) {
  return entries.reduce(function (sum, entry) {
    return sum + goldFor_(entry);
  }, 0);
}

/** Gold dari tab Bonus: kolom A ID pemain (SP...), kolom B jumlahnya. Tabnya boleh dibuat tangan tanpa judul kolom,
    jadi dibaca dari baris pertama, dan baris yang isinya bukan ID atau angka dilewati. */
function bonusGold_(ss, userId) {
  var sheet = ss.getSheetByName(SHEET_BONUS);
  var last = sheet ? sheet.getLastRow() : 0;
  var id = playerId_(userId);
  if (!last || !id) return 0;
  return sheet.getRange(1, 1, last, 2).getValues().reduce(function (sum, row) {
    var gold = cleanPlayerId_(String(row[0])) === id ? Math.floor(toNumber_(row[1]) || 0) : 0;
    return sum + Math.max(0, gold);
  }, 0);
}

/** Beli satu skin. Aman diulang: skin yang sudah dimiliki tidak dibayar dua kali. */
function handleBuy_(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var session = readSession_(ss, body.token);
  if (!session) return error_(ERROR_SESSION, 'session');
  var game = String(body.game || '');
  var skin = String(body.skin || '');
  var rules = rulesOf_(game);
  var prices = Object.prototype.hasOwnProperty.call(SKINS, game) ? SKINS[game] : rules && rules.free ? NEW_GAME_SKINS : {};
  if (!Object.prototype.hasOwnProperty.call(prices, skin)) return error_('Skin ini belum ada di server.', 'unknown');
  if (overLimit_('buy_' + session.userId, 1, MAX_BUY_CALLS, 600)) return error_('Terlalu sering membeli. Coba lagi nanti.', 'limit');

  // Riwayat hanya bisa bertambah, jadi goldnya boleh dihitung di luar lock. Yang dibelanjakan dibaca di dalam.
  var earned = totalGold_(readEntries_(getRequiredSheet_(ss, SHEET_HISTORY), session.userId)) + bonusGold_(ss, session.userId);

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
   TEMAN, CHAT, DAN BATTLE (docs/V8.md)
   user_id dan email pemain lain tidak pernah dikirim. Yang keluar hanya ID pemain dan nama.
   Semua waktu di jawaban berupa milidetik.
   ========================================================= */

/** Bungkus aksi yang butuh sesi: fn(me, body). limit: [banyaknya, detik] per pengguna. */
function social_(fn, limit) {
  return function (body) {
    var me = identify_(body.token);
    if (!me) return error_(ERROR_SESSION, 'session');
    if (limit && overLimit_(fn.name + me.u, 1, limit[0], limit[1])) return error_(ERROR_LIMIT, 'limit');
    return fn(me, body);
  };
}

function parse_(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (err) {
    return null;
  }
}

function isPlain_(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Tab yang boleh belum ada. Hanya dipanggil di dalam lock, tepat sebelum menulis. */
function openSheet_(ss, name) {
  return ss.getSheetByName(name) || ensureSheet_(ss, name, HEADERS[name]);
}

/* ---------- Pemain ---------- */

/** ID pemain dari user_id, rumus yang sama dengan Supis.social.idOf. '' bila bukan u-<uuid>. */
function playerId_(userId) {
  var hex = /^u-([0-9a-f]{8})/i.exec(String(userId));
  if (!hex) return '';
  var bits = parseInt(hex[1], 16) >>> 2;
  var out = '';
  for (var i = 0; i < 6; i++) {
    out = ID_LETTERS.charAt(bits & 31) + out;
    bits >>>= 5;
  }
  return 'SP' + out;
}

/** Rapikan ID yang diketik orang: huruf kecil, O untuk 0, I atau L untuk 1. '' bila bukan ID. */
function cleanPlayerId_(value) {
  if (typeof value !== 'string') return '';
  var id = value.trim().toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1');
  return /^SP[0-9A-HJKMNP-TV-Z]{6}$/.test(id) ? id : '';
}

/** Baris Users menjadi { u: user_id, id, username ('' untuk akun lama), full }. Hanya untuk dipakai di server. */
function person_(row) {
  var email = normalizeEmail_(unsanitizeFromSheet_(row[3]));
  var at = email.length - USERNAME_DOMAIN.length;
  return {
    u: String(row[0]),
    id: playerId_(row[0]),
    username: at > 0 && email.slice(at) === USERNAME_DOMAIN ? email.slice(0, at) : '',
    full: unsanitizeFromSheet_(row[2])
  };
}

/** Nama asli akun lama hanya untuk dirinya sendiri dan temannya (close). */
function nameOf_(person, close) {
  return person.username || (close && person.full) || 'Pemain ' + person.id;
}

function readPeople_(ss) {
  return readRows_(getRequiredSheet_(ss, SHEET_USERS), 1, HEADERS.Users.length).filter(isActive_).map(person_).filter(function (person) {
    return person.id;
  });
}

/** Cari satu pemain aktif, atau null. by: 'id' (ID pemain) atau 'u' (user_id). */
function findPerson_(ss, by, value) {
  var cache = CacheService.getScriptCache();
  var key = 'person_' + value;
  var saved = parse_(cache.get(key));
  if (saved) return saved;
  var person = readPeople_(ss).filter(function (item) {
    return item[by] === value;
  })[0] || null;
  if (person) cache.put(key, JSON.stringify(person), KEEP_PERSON);
  return person;
}

/** Tandai pemain sedang online. last: isi kunci online_ yang baru dibaca. */
function touch_(me, last) {
  var now = Date.now();
  if (now - (Number(last) || 0) >= TOUCH_EVERY) CacheService.getScriptCache().put('online_' + me.u, String(now), KEEP_ONLINE);
}

/* ---------- Pertemanan ---------- */

/** [{ row, from, to, status, created, at }] dari semua pasangan. */
function readFriendRows_(ss) {
  return readRows_(ss.getSheetByName(SHEET_FRIENDS), 1, 5).map(function (row, i) {
    return { row: i + 2, from: String(row[0]), to: String(row[1]), status: String(row[2]), created: toIso_(row[3]), at: Date.parse(toIso_(row[4])) || 0 };
  });
}

function pairOf_(rows, a, b) {
  return rows.filter(function (item) {
    return (item.from === a && item.to === b) || (item.from === b && item.to === a);
  }).pop() || null;
}

/** Hubungan dilihat dari userId: none, friend, incoming, atau outgoing. */
function relationOf_(item, userId) {
  if (!item) return 'none';
  if (item.status === 'friend') return 'friend';
  if (item.status !== 'pending') return 'none';
  return item.from === userId ? 'outgoing' : 'incoming';
}

/** user_id semua teman, lewat cache. */
function friendsOf_(userId) {
  var cache = CacheService.getScriptCache();
  var saved = parse_(cache.get('friends_' + userId));
  if (saved) return saved;
  var list = readFriendRows_(SpreadsheetApp.getActiveSpreadsheet()).filter(function (item) {
    return item.status === 'friend' && (item.from === userId || item.to === userId);
  }).map(function (item) {
    return item.from === userId ? item.to : item.from;
  });
  cache.put('friends_' + userId, JSON.stringify(list), KEEP_FRIENDS);
  return list;
}

/** user_id teman dari ID pemainnya, atau '' bila bukan teman. */
function friendById_(me, value) {
  var id = cleanPlayerId_(value);
  return (id && friendsOf_(me.u).filter(function (userId) {
    return playerId_(userId) === id;
  })[0]) || '';
}

/** Tulis status satu pasangan dan kabari kotak kedua pemain. Hanya dipanggil di dalam lock. */
function saveFriend_(ss, rows, item, from, to, status) {
  var time = Date.now();
  var now = new Date(time).toISOString();
  var sheet = openSheet_(ss, SHEET_FRIENDS);
  if (item) {
    sheet.getRange(item.row, 1, 1, 5).setValues([[from, to, status, item.created || now, now]]);
    item.from = from;
    item.to = to;
    item.status = status;
  } else {
    writeRows_(sheet, [[from, to, status, now, now]]);
    rows.push({ from: from, to: to, status: status });
  }
  [[from, to], [to, from]].forEach(function (pair) {
    CacheService.getScriptCache().remove('friends_' + pair[0]);
    var box = readBox_(pair[0]);
    if (!box) return;
    box.f = Math.max(time, box.f + 1);
    box.r = countRequests_(rows, pair[0]);
    if (status !== 'friend') {
      delete box.c[playerId_(pair[1])];
      delete box.s[playerId_(pair[1])];
    }
    writeBox_(pair[0], box);
  });
}

function countRequests_(rows, userId) {
  return rows.filter(function (item) {
    return item.status === 'pending' && item.to === userId;
  }).length;
}

/* ---------- Kotak pemain: satu kunci cache per pemain, supaya poll tidak membaca sheet ----------
   { f: kapan daftar teman berubah, r: jumlah permintaan masuk, i: undangan battle,
     c: { <id>: pesan terakhir dari dia }, s: { <id>: pesan terakhir untuk dia } }
   Hanya ditulis di dalam lock. Bila hilang, disusun lagi dari sheet (undangannya tidak ikut). */

function readBox_(userId) {
  return parse_(CacheService.getScriptCache().get('box_' + userId));
}

function writeBox_(userId, box) {
  CacheService.getScriptCache().put('box_' + userId, JSON.stringify(box), KEEP_BOX);
}

function getBox_(userId) {
  return readBox_(userId) || withLock_(function () {
    return readBox_(userId) || buildBox_(SpreadsheetApp.getActiveSpreadsheet(), userId);
  });
}

function buildBox_(ss, userId) {
  var rows = readFriendRows_(ss);
  var box = { f: 0, r: countRequests_(rows, userId), c: {}, s: {}, i: [] };
  var friends = {};
  rows.forEach(function (item) {
    if (item.from !== userId && item.to !== userId) return;
    box.f = Math.max(box.f, item.at);
    if (item.status === 'friend') friends[item.from === userId ? item.to : item.from] = true;
  });
  readRows_(ss.getSheetByName(SHEET_MESSAGES), 2, 4).forEach(function (row) {
    var from = String(row[0]);
    var to = String(row[1]);
    var other = to === userId ? from : from === userId ? to : '';
    if (!friends[other]) return;
    var times = to === userId ? box.c : box.s;
    var id = playerId_(other);
    times[id] = Math.max(times[id] || 0, Date.parse(toIso_(row[3])) || 0);
  });
  writeBox_(userId, box);
  return box;
}

function handlePoll_(me) {
  var saved = CacheService.getScriptCache().getAll(['box_' + me.u, 'online_' + me.u]);
  var box = parse_(saved['box_' + me.u]) || getBox_(me.u);
  touch_(me, saved['online_' + me.u]);
  return { ok: true, now: Date.now(), friendsAt: box.f, requests: box.r, chats: box.c, invites: openInvites_(box.i) };
}

/** Undangan yang belum lewat 2 menit, belum dijawab, dan belum dibatalkan pengirimnya. */
function openInvites_(invites) {
  var fresh = freshInvites_(invites);
  if (!fresh.length) return [];
  var keys = [];
  fresh.forEach(function (invite) {
    keys.push('battle_' + invite.battle, 'battle_' + invite.battle + '_h', 'battle_' + invite.battle + '_g');
  });
  var saved = CacheService.getScriptCache().getAll(keys);
  return fresh.filter(function (invite) {
    var key = 'battle_' + invite.battle;
    var room = parse_(saved[key]);
    var host = parse_(saved[key + '_h']);
    return room && !room.joined && !saved[key + '_g'] && !(host && host.s.left);
  });
}

function freshInvites_(invites) {
  return invites.filter(function (invite) {
    return Date.now() - invite.at < INVITE_TIME;
  });
}

function handleFriends_(me) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var box = getBox_(me.u);
  var people = {};
  readPeople_(ss).forEach(function (person) {
    people[person.u] = person;
  });
  // friendsAt dan requests sama dengan di poll, supaya klien tahu daftarnya sudah yang terbaru.
  var answer = { ok: true, friendsAt: box.f, requests: box.r, me: { id: me.id, name: nameOf_(me, true) }, friends: [], incoming: [], outgoing: [] };
  var tally = {};
  readFriendRows_(ss).forEach(function (item) {
    var other = item.from === me.u ? item.to : item.to === me.u ? item.from : '';
    var relation = relationOf_(item, me.u);
    if (!people[other] || relation === 'none') return;
    var entry = { id: people[other].id, name: nameOf_(people[other], relation === 'friend') };
    if (relation === 'friend') {
      Object.assign(entry, { online: false, win: 0, lose: 0, draw: 0, chatAt: Math.max(box.c[entry.id] || 0, box.s[entry.id] || 0) });
      tally[other] = entry;
    }
    answer[relation === 'friend' ? 'friends' : relation].push(entry);
  });

  var keys = Object.keys(tally);
  if (keys.length) {
    var online = CacheService.getScriptCache().getAll(keys.map(function (userId) {
      return 'online_' + userId;
    }));
    keys.forEach(function (userId) {
      tally[userId].online = Date.now() - (Number(online['online_' + userId]) || 0) < KEEP_ONLINE * 1000;
    });
    readRows_(ss.getSheetByName(SHEET_BATTLES), 3, 7).forEach(function (row) {
      var host = String(row[0]) === me.u;
      if (!host && String(row[1]) !== me.u) return;
      var entry = tally[String(row[host ? 1 : 0])];
      var winner = String(row[6]);
      if (entry) entry[winner === 'draw' ? 'draw' : (winner === 'host') === host ? 'win' : 'lose'] += 1;
    });
  }
  return answer;
}

/** ID persis, atau potongan username. Akun lama yang memakai email asli hanya ditemukan lewat ID. */
function handleFindPlayer_(me, body) {
  var q = typeof body.q === 'string' ? body.q.trim().slice(0, 40) : '';
  var id = cleanPlayerId_(q);
  var word = q.toLowerCase();
  if (word.length < 3) return error_('Tulis ID pemain, atau paling sedikit 3 huruf username.', 'invalid');

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var found = [];
  readPeople_(ss).forEach(function (person) {
    var at = person.username.indexOf(word);
    if (person.id !== id && at === -1) return;
    // ID yang sama persis, username yang sama persis, awalan, lalu sisanya.
    found.push({ person: person, order: person.id === id ? 0 : person.username === word ? 1 : at === 0 ? 2 : 3 });
  });
  found.sort(function (a, b) {
    return a.order - b.order || (a.person.username < b.person.username ? -1 : 1);
  });
  var rows = found.length ? readFriendRows_(ss) : [];
  return {
    ok: true,
    players: found.slice(0, MAX_FOUND).map(function (item) {
      var person = item.person;
      var relation = person.u === me.u ? 'self' : relationOf_(pairOf_(rows, me.u, person.u), me.u);
      return { id: person.id, name: nameOf_(person, relation === 'self' || relation === 'friend'), relation: relation };
    })
  };
}

/** Jalankan change(rows, item, relation, other) di dalam lock untuk pasangan saya dan pemain ber-ID body.id. */
function withPair_(me, body, change) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var id = cleanPlayerId_(body.id);
  if (id && id === me.id) return error_('Itu ID kamu sendiri.', 'self');
  var other = id && findPerson_(ss, 'id', id);
  if (!other) return error_('Pemain dengan ID itu tidak ditemukan.', 'unknown');
  return withLock_(function () {
    var rows = readFriendRows_(ss);
    var item = pairOf_(rows, me.u, other.u);
    return change(ss, rows, item, relationOf_(item, me.u), other.u);
  });
}

/** Jawaban gagal bila teman dan permintaan yang dikirim pengguna ini sudah penuh, selain itu null. */
function friendsFull_(rows, userId) {
  var count = rows.filter(function (row) {
    return (row.status === 'friend' && (row.from === userId || row.to === userId)) || (row.status === 'pending' && row.from === userId);
  }).length;
  return count < MAX_FRIENDS ? null : error_('Teman dan permintaanmu sudah ' + MAX_FRIENDS + '. Hapus salah satu dulu.', 'full');
}

function handleAddFriend_(me, body) {
  return withPair_(me, body, function (ss, rows, item, relation, other) {
    if (relation === 'friend' || relation === 'outgoing') return { ok: true, relation: relation };
    var full = friendsFull_(rows, me.u);
    if (full) return full;
    if (relation === 'incoming') {
      saveFriend_(ss, rows, item, other, me.u, 'friend');
      return { ok: true, relation: 'friend' };
    }
    saveFriend_(ss, rows, item, me.u, other, 'pending');
    return { ok: true, relation: 'outgoing' };
  });
}

function handleAnswerFriend_(me, body) {
  return withPair_(me, body, function (ss, rows, item, relation, other) {
    if (relation === 'incoming') {
      var full = body.accept === true ? friendsFull_(rows, me.u) : null;
      if (full) return full;
      relation = body.accept === true ? 'friend' : 'none';
      saveFriend_(ss, rows, item, other, me.u, relation);
    } else if (relation !== (body.accept === true ? 'friend' : 'none')) {
      return error_('Permintaan pertemanan itu sudah tidak ada.', 'gone');
    }
    return { ok: true, relation: relation };
  });
}

function handleRemoveFriend_(me, body) {
  return withPair_(me, body, function (ss, rows, item, relation) {
    if (relation !== 'none') saveFriend_(ss, rows, item, item.from, item.to, 'none');
    return { ok: true, relation: 'none' };
  });
}

/* ---------- Chat ---------- */

/** Buang karakter kontrol, pembalik arah tulisan, dan emoji yang terpotong. Penyambung emoji (200d) dibiarkan. */
function cleanChat_(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ')
    .replace(/[\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufffe\uffff]/g, '')
    .replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '')
    .replace(/ +/g, ' ')
    .trim()
    .replace(/^'/, '\u2019'); // tanda petik pertama dibuang Sheets
}

function logKey_(a, b) {
  return 'log_' + (a < b ? a + '_' + b : b + '_' + a);
}

/** Aman diulang: pesan dikenali dari pengirim dan id-nya. */
function handleSendChat_(me, body) {
  var id = body.id;
  if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{7,63}$/.test(id)) return error_('Pesan tidak valid.', 'invalid');
  var text = cleanChat_(body.text);
  if (!text) return error_('Pesannya masih kosong.', 'invalid');
  if (text.length > CHAT_MAX) return error_('Pesan paling panjang ' + CHAT_MAX + ' huruf.', 'invalid');
  var other = friendById_(me, body.to);
  if (!other) return error_(ERROR_NOT_FRIEND, 'friend');

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return withLock_(function () {
    var sheet = openSheet_(ss, SHEET_MESSAGES);
    var last = sheet.getLastRow();
    var from = Math.max(2, last - 499); // pengulangan selalu datang tidak lama setelah kiriman pertamanya
    var sent = last < 2 ? [] : sheet.getRange(from, 1, last - from + 1, 5).getValues().filter(function (row) {
      return String(row[0]) === id && String(row[1]) === me.u;
    });
    if (sent.length) return { ok: true, message: { id: id, at: Date.parse(toIso_(sent[0][4])) || Date.now() } };

    var at = Date.now();
    writeRows_(sheet, [[id, me.u, other, sanitizeForSheet_(text), new Date(at).toISOString()]]);

    var cache = CacheService.getScriptCache();
    var log = parse_(cache.get(logKey_(me.u, other)));
    if (log) {
      log.push({ id: id, from: me.u, text: text, at: at });
      cache.put(logKey_(me.u, other), JSON.stringify(log.slice(-CHAT_LOG)), KEEP_LOG);
    }
    [[other, 'c', me.id], [me.u, 's', playerId_(other)]].forEach(function (item) {
      var box = readBox_(item[0]);
      if (!box) return; // disusun dari sheet saat pemiliknya poll lagi
      box[item[1]][item[2]] = at;
      writeBox_(item[0], box);
    });
    return { ok: true, message: { id: id, at: at } };
  });
}

function handleChatLog_(me, body) {
  var other = friendById_(me, body.with);
  if (!other) return error_(ERROR_NOT_FRIEND, 'friend');
  var cache = CacheService.getScriptCache();
  var key = logKey_(me.u, other);
  var log = parse_(cache.get(key)) || withLock_(function () { // di dalam lock, supaya pesan yang baru masuk tidak terlewat
    var list = readRows_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_MESSAGES), 1, 5).filter(function (row) {
      return (String(row[1]) === me.u && String(row[2]) === other) || (String(row[1]) === other && String(row[2]) === me.u);
    }).slice(-CHAT_LOG).map(function (row) {
      return { id: String(row[0]), from: String(row[1]), text: unsanitizeFromSheet_(row[3]), at: Date.parse(toIso_(row[4])) || 0 };
    });
    cache.put(key, JSON.stringify(list), KEEP_LOG);
    return list;
  });
  return {
    ok: true,
    messages: log.map(function (item) {
      return { id: item.id, mine: item.from === me.u, text: item.text, at: item.at };
    })
  };
}

/* ---------- Battle ----------
   battle_<id>   : data tetap { id, game, level, options, minutes, seed, at, h, g, joined, kept }, h dan g: { u, id, name }
   battle_<id>_h : { t: terakhir terlihat, s: slot } milik tuan rumah, battle_<id>_g milik tamu
   battle_<id>_r : ronde terakhir yang sudah dicatat
   Tiap slot hanya ditulis pemiliknya, dan data tetap hanya berubah sekali (saat tamu bergabung), jadi tidak perlu lock. */

/** Pilihan game: objek datar berisi teks pendek, atau null bila tidak valid. */
function cleanOptions_(options) {
  if (options === undefined || options === null) return {};
  if (!isPlain_(options)) return null;
  var keys = Object.keys(options);
  var valid = keys.length <= 8 && keys.every(function (key) {
    return /^[A-Za-z][A-Za-z0-9_-]{0,19}$/.test(key) && typeof options[key] === 'string' && /^[A-Za-z0-9 ._-]{0,24}$/.test(options[key]);
  });
  return valid ? options : null;
}

function handleNewBattle_(me, body) {
  var game = String(body.game || '');
  var rules = rulesOf_(game);
  if (!rules) return error_('Game ini belum ada di server.', 'unknown');
  var levels = rules.levels;
  var level = levels && !(rules.free && body.level === undefined) ? body.level : 1;
  var options = cleanOptions_(body.options);
  if (typeof level !== 'number' || level % 1 !== 0 || level < 1 || level > (levels || 1)) return error_('Level itu tidak ada.', 'invalid');
  if (!options || [1, 3, 5].indexOf(body.minutes) === -1) return error_('Pengaturan battle tidak valid.', 'invalid');
  var other = friendById_(me, body.to);
  if (!other) return error_(ERROR_NOT_FRIEND, 'friend');
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var foe = findPerson_(ss, 'u', other);
  if (!foe) return error_('Akun temanmu sedang tidak aktif.', 'unknown');

  var room = {
    id: Utilities.getUuid(), game: game, level: level, options: options, minutes: body.minutes,
    seed: Math.floor(Math.random() * 4294967296), at: Date.now(),
    h: { u: me.u, id: me.id, name: nameOf_(me, true) },
    g: { u: foe.u, id: foe.id, name: nameOf_(foe, true) }
  };
  CacheService.getScriptCache().put('battle_' + room.id, JSON.stringify(room), KEEP_BATTLE);
  return withLock_(function () {
    var box = readBox_(foe.u) || buildBox_(ss, foe.u);
    // Undangan baru menggantikan undangan lama dari orang yang sama.
    box.i = freshInvites_(box.i).filter(function (invite) {
      return invite.from.id !== me.id;
    }).concat({
      battle: room.id, from: { id: room.h.id, name: room.h.name }, game: game, level: level, options: options, minutes: room.minutes, at: room.at
    }).slice(-MAX_INVITES);
    writeBox_(foe.u, box);
    return { ok: true, battle: room.id };
  });
}

function handleBattle_(me, body) {
  var gone = error_(ERROR_BATTLE, 'gone');
  if (typeof body.id !== 'string' || !/^[A-Za-z0-9-]{8,40}$/.test(body.id)) return gone;
  var slot = body.slot === undefined ? null : body.slot;
  if (slot !== null && (!isPlain_(slot) || JSON.stringify(slot).length > MAX_SLOT)) return error_('Data battle tidak valid.', 'invalid');

  var cache = CacheService.getScriptCache();
  var key = 'battle_' + body.id;
  var saved = cache.getAll([key, key + '_h', key + '_g', key + '_r', 'online_' + me.u]);
  var room = parse_(saved[key]);
  if (!room || (room.h.u !== me.u && room.g.u !== me.u)) return gone;
  var host = room.h.u === me.u;
  var mine = parse_(saved[key + (host ? '_h' : '_g')]);
  var foe = parse_(saved[key + (host ? '_g' : '_h')]);
  var now = Date.now();
  touch_(me, saved['online_' + me.u]);

  if (mine && (mine.s.left || mine.s.declined)) return gone; // yang sudah keluar atau menolak tidak kembali lagi
  if (!room.joined) {
    if (body.accept === false) { // tamu menolak, atau tuan rumah membatalkan
      cache.put(key + (host ? '_h' : '_g'), JSON.stringify({ t: now, s: host ? { left: true } : { declined: true } }), KEEP_BATTLE);
      return { ok: true, battle: battleView_(room, host), foe: null, foeSeen: null };
    }
    var late = now - room.at;
    if (host && late > INVITE_TIME + 30000) return gone; // tuan rumah diberi waktu menutup layar menunggunya sendiri
    if (!host && (late > INVITE_TIME || (foe && foe.s.left))) return gone;
  }

  if (slot) {
    // Kiriman lama yang datang terlambat tidak menimpa yang lebih baru.
    var old = mine && mine.s.peer === slot.peer && Number(slot.v) < Number(mine.s.v);
    mine = { t: now, s: old ? mine.s : slot };
    cache.put(key + (host ? '_h' : '_g'), JSON.stringify(mine), KEEP_BATTLE);
    if (!host && !room.joined) room.joined = now;
    if (room.joined && now - (room.kept || 0) > 600000) {
      room.kept = now;
      cache.put(key, JSON.stringify(room), KEEP_BATTLE);
    }
  }
  if (mine && foe) recordBattle_(room, host ? mine.s : foe.s, host ? foe.s : mine.s, saved[key + '_r']);
  return { ok: true, battle: battleView_(room, host), foe: foe ? foe.s : null, foeSeen: foe ? Math.max(0, now - foe.t) : null };
}

function battleView_(room, host) {
  var foe = host ? room.g : room.h;
  return {
    id: room.id, game: room.game, level: room.level, options: room.options, minutes: room.minutes, seed: room.seed,
    host: host, foe: { id: foe.id, name: foe.name }
  };
}

function cleanFinal_(slot, game) {
  var end = slot.final;
  if (!isPlain_(end) || typeof end.round !== 'number' || end.round % 1 !== 0 || end.round < 1 || end.round > 9999) return null;
  if (typeof end.score !== 'number' || !isFinite(end.score) || RESULTS.indexOf(end.result) === -1) return null;
  // Skor battle Sudoku dan Embun Langit punya hitungan sendiri, jadi batasnya tidak lebih kecil dari 100.000.
  var score = Math.min(Math.max(rulesOf_(game).max, 100000), Math.max(0, end.score));
  var time = typeof end.time === 'number' && end.time >= 0 && end.time <= 3600 ? end.time : 0; // detik sampai tuntas
  return { round: end.round, score: score, cleared: end.cleared === true, time: time, result: end.result };
}

/** 'host', 'guest', 'draw', atau '' bila kedua hasil tidak cocok. */
function battleWinner_(game, host, guest) {
  if (game === 'tictactoe') {
    var both = host.result + '-' + guest.result;
    return { 'win-lose': 'host', 'lose-win': 'guest', 'draw-draw': 'draw' }[both] || '';
  }
  if (host.cleared !== guest.cleared) return host.cleared ? 'host' : 'guest';
  if (host.score !== guest.score) return host.score > guest.score ? 'host' : 'guest';
  if (!host.cleared || host.time === guest.time) return 'draw';
  return host.time < guest.time ? 'host' : 'guest'; // sama-sama tuntas: yang lebih cepat
}

/** Catat ronde yang sudah selesai di kedua sisi, sekali saja. Kegagalan mencatat tidak boleh memutus battle,
    dan akan dicoba lagi pada sinkronisasi berikutnya. */
function recordBattle_(room, hostSlot, guestSlot, done) {
  var host = cleanFinal_(hostSlot, room.game);
  var guest = cleanFinal_(guestSlot, room.game);
  if (!host || !guest || host.round !== guest.round || Number(done) >= host.round) return;
  var winner = battleWinner_(room.game, host, guest);
  if (!winner) return;
  try {
    withLock_(function () {
      var cache = CacheService.getScriptCache();
      var key = 'battle_' + room.id + '_r';
      if (Number(cache.get(key)) >= host.round) return;
      var sheet = openSheet_(SpreadsheetApp.getActiveSpreadsheet(), SHEET_BATTLES);
      var known = readRows_(sheet, 1, 2).some(function (row) {
        return String(row[0]) === room.id && Number(row[1]) === host.round;
      });
      if (!known && !overLimit_('record_' + room.h.u, 1, LIMIT_RECORD[0], LIMIT_RECORD[1])) {
        writeRows_(sheet, [[room.id, host.round, room.h.u, room.g.u, room.game, room.level, Math.round(host.score), Math.round(guest.score), winner, new Date().toISOString()]]);
      }
      cache.put(key, String(host.round), KEEP_BATTLE);
    });
  } catch (err) {
    if (!err || !err.busy) console.error(err && err.stack ? err.stack : String(err));
  }
}

/* ---------- Peringkat ---------- */

/** game: id game, '<game>-<mode>' untuk game yang rekornya dipisah per mode, atau 'battle'. */
function handleLeaderboard_(me, body) {
  var game = String(body.game || '');
  if (boardKeys_().indexOf(game) === -1 && !rulesOf_(game)) return error_('Peringkat ini tidak ada.', 'unknown');
  var board = parse_(CacheService.getScriptCache().get('board_' + game));
  if (!board && overLimit_('board_' + me.u, 1, LIMIT_BOARD[0], LIMIT_BOARD[1])) return error_(ERROR_LIMIT, 'limit');
  board = board || buildBoards_(game);
  var friends = friendsOf_(me.u);
  var rank = board.ranks.map(function (item) {
    return item[0];
  }).indexOf(me.u);
  return {
    ok: true,
    rows: board.top.map(function (item) {
      var mine = item.u === me.u;
      return { id: item.id, name: nameOf_(item, mine || friends.indexOf(item.u) !== -1), score: item.score, mine: mine };
    }),
    me: rank === -1 ? null : { rank: rank + 1, score: board.ranks[rank][1] }
  };
}

function boardKeys_() {
  var keys = ['battle'];
  Object.keys(GAMES).forEach(function (id) {
    keys.push(id);
    if (GAMES[id].keyByMode) GAMES[id].modes.forEach(function (mode) {
      keys.push(id + '-' + mode);
    });
  });
  return keys;
}

/** History cukup dibaca sekali untuk peringkat semua game terdaftar, lalu masing-masing disimpan di cache.
    Game yang belum terdaftar disusun sendiri saat diminta. */
function buildBoards_(wanted) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var lists = wanted === 'battle' ? { battle: battleWins_(ss) } : gameBests_(ss, wanted);
  var people = {};
  readPeople_(ss).forEach(function (person) {
    people[person.u] = person;
  });
  var values = {};
  var boards = {};
  Object.keys(lists).forEach(function (key) {
    var low = key !== 'battle' && (rulesOf_(key) || GAMES[key.slice(0, key.lastIndexOf('-'))]).order === 'low';
    var ranks = Object.keys(lists[key]).filter(function (userId) {
      return people[userId];
    }).map(function (userId) {
      return [userId, lists[key][userId]];
    }).sort(function (a, b) {
      return low ? a[1] - b[1] : b[1] - a[1];
    }).slice(0, BOARD_RANKS);
    boards[key] = {
      ranks: ranks,
      top: ranks.slice(0, BOARD_ROWS).map(function (item) {
        return Object.assign({ score: item[1] }, people[item[0]]);
      })
    };
    values['board_' + key] = JSON.stringify(boards[key]);
  });
  CacheService.getScriptCache().putAll(values, KEEP_BOARD);
  return boards[wanted];
}

/** { <kunci>: { <user_id>: skor terbaik } }, aturannya sama dengan bestScores_. */
function gameBests_(ss, wanted) {
  var lists = {};
  var keys = boardKeys_();
  (keys.indexOf(wanted) === -1 ? [wanted] : keys).forEach(function (key) {
    if (key !== 'battle') lists[key] = {};
  });
  readRows_(getRequiredSheet_(ss, SHEET_HISTORY), 2, 5).forEach(function (row) {
    var id = String(row[1]);
    var game = rulesOf_(id);
    if (!game || !lists[id]) return;
    var score = toNumber_(row[4]);
    if (score === null || score <= 0 || (game.winOnly && String(row[3]) !== 'win')) return;
    var userId = String(row[0]);
    var keys = [id];
    if (game.keyByMode) {
      if (!lists[id + '-' + row[2]]) return;
      keys.push(id + '-' + row[2]);
    }
    keys.forEach(function (key) {
      var best = lists[key][userId];
      if (best === undefined || (game.order === 'high' ? score > best : score < best)) lists[key][userId] = score;
    });
  });
  return lists;
}

function battleWins_(ss) {
  var wins = {};
  readRows_(ss.getSheetByName(SHEET_BATTLES), 3, 7).forEach(function (row) {
    var winner = row[6] === 'host' ? String(row[0]) : row[6] === 'guest' ? String(row[1]) : '';
    if (winner) wins[winner] = (wins[winner] || 0) + 1;
  });
  return wins;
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
  var gone = [];
  var revoked = sessions.getRange(2, 1, last - 1, 5).getValues().map(function (row) {
    if (isTrue_(row[4])) return [true];
    var other = String(row[1]) === userId && String(row[0]) !== keepHash;
    if (other) gone.push(String(row[0]));
    return [other];
  });
  sessions.getRange(2, 5, revoked.length, 1).setValues(revoked);
  forgetSessions_(gone);
}

/* poll dan battle dipanggil terus, jadi sesinya diingat sebentar di cache. Aksi lain tetap membaca sheet. */

/** Pemilik token sebagai person_ ditambah until, atau null. */
function identify_(token) {
  if (!isTokenLike_(token)) return null;
  var cache = CacheService.getScriptCache();
  var key = 'sess_' + hashToken_(token);
  var saved = cache.get(key);
  if (saved === REVOKED) return null;
  var known = parse_(saved);
  if (known && known.until > Date.now()) return known;

  var session = readSession_(SpreadsheetApp.getActiveSpreadsheet(), token);
  if (!session) return null;
  var me = person_(session.user);
  me.until = Date.parse(session.expiresAt);
  var keep = Math.min(KEEP_SESSION, Math.floor((me.until - Date.now()) / 1000));
  // Diperiksa lagi: bisa saja pemainnya keluar saat sheet sedang dibaca.
  if (keep >= 1 && cache.get(key) !== REVOKED) cache.put(key, JSON.stringify(me), keep);
  return me;
}

/** Sesi yang dicabut ditandai, bukan dihapus dari cache, supaya permintaan yang sedang berjalan tidak menghidupkannya lagi. */
function forgetSessions_(hashes) {
  if (!hashes.length) return;
  var values = {};
  hashes.forEach(function (hash) {
    values['sess_' + hash] = REVOKED;
  });
  CacheService.getScriptCache().putAll(values, KEEP_SESSION * 3);
}

/** Beberapa jam sekali: buang sesi yang sudah mati, pangkas Log dan Messages. Hanya dipanggil di dalam lock. */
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

  trimSheet_(ss.getSheetByName(SHEET_LOG), LOG_KEEP);
  trimSheet_(ss.getSheetByName(SHEET_MESSAGES), MESSAGE_KEEP);
}

/** Sisakan sekian baris terbaru. */
function trimSheet_(sheet, keep) {
  var extra = sheet ? sheet.getLastRow() - 1 - keep : 0;
  if (extra > 0) sheet.deleteRows(2, extra);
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

/** Semua baris isi, kolom from sampai from + width - 1. sheet boleh null: tabnya belum pernah dibutuhkan. */
function readRows_(sheet, from, width) {
  var last = sheet ? sheet.getLastRow() : 0;
  return last < 2 ? [] : sheet.getRange(2, from, last - 1, width).getValues();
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
