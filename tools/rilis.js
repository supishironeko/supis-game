/* Menyiapkan satu rilis. node tools/rilis.js <versi> [id game draf...]
   Membuka game draf yang disebut, menaikkan ?v= dan VERSION, lalu menyusun ulang semua daftar yang mengikuti
   js/config.js: SHELL di sw.js, tautan noscript, skrip skin dan gambar kabinet, dan jumlah game serta skin.
   Tidak membuat commit. Aman diulang. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const [version, ...open] = process.argv.slice(2);
if (!/^\d+$/.test(version || '')) throw new Error('Tulis nomor versinya, misalnya: node tools/rilis.js 10 dek-naga');
const file = (name) => path.join(root, name);
const has = (name) => fs.existsSync(file(name));
const read = (name) => fs.readFileSync(file(name), 'utf8');
const write = (name, text) => { if (read(name) !== text) { fs.writeFileSync(file(name), text); console.log('ditulis  ' + name); } };
const list = (dir) => fs.readdirSync(file(dir)).filter((name) => fs.statSync(file(dir + '/' + name)).isFile()).map((name) => (dir === '.' ? '' : dir + '/') + name);
function swap(text, pattern, to, name) {
  if (!pattern.test(text)) throw new Error('Pola tidak ditemukan di ' + name + ': ' + pattern);
  return text.replace(pattern, typeof to === 'string' ? () => to : to);
}
const eol = (text) => (text.includes('\r\n') ? '\r\n' : '\n');

/* ---------- Buka game draf ---------- */

let config = read('js/config.js');
for (const id of open) {
  const pattern = new RegExp("(id: '" + id + "',[\\s\\S]*?tagline: [^\\n]*\\n)\\s*draft: true,[^\\n]*\\n");
  const block = config.slice(config.indexOf("id: '" + id + "'"), config.indexOf('skins:', config.indexOf("id: '" + id + "'")));
  if (!block) throw new Error('Game tidak dikenal: ' + id);
  if (block.includes('draft: true')) config = config.replace(pattern, '$1');
}
write('js/config.js', config);

const window = {};
vm.runInNewContext(config, { window });
const games = window.Supis.games;
const skins = games.reduce((sum, game) => sum + (game.skins || []).length, 0);

/* ---------- Periksa berkas tiap game ---------- */

const drafts = window.Supis.allGames.filter((game) => !games.includes(game)).map((game) => game.id);
const missing = [];
for (const { id, skins: own } of games) {
  const page = 'games/' + id + '.html';
  if (!has(page)) { missing.push(page); continue; }
  const html = read(page);
  if (/>\s*ISI\b/.test(html)) missing.push(page + ' (petunjuknya masih ISI)');
  for (const [, link] of html.matchAll(/(?:src|href)="\.\.\/([^"?#]+)/g)) if (!has(link)) missing.push(link + ' (dipakai ' + page + ')');
  if (own && !has('js/skins/' + id + '.js')) missing.push('js/skins/' + id + '.js');
}
const scenesText = read('js/scenes.js');
for (const { id } of games) if (!has('js/scenes/' + id + '.js') && !new RegExp("^    '?" + id + "'?: \\w+Scene,", 'm').test(scenesText)) missing.push('js/scenes/' + id + '.js');
if (missing.length) throw new Error('Belum lengkap:\n  ' + [...new Set(missing)].join('\n  '));

/* ---------- Halaman ---------- */

const count = (text) => text.replace(/\b\d+ game( arcade| di HP)/g, games.length + ' game$1').replace(/\b\d+ skin dengan/g, skins + ' skin dengan');
const scenes = games.map((game) => game.id).filter((id) => has('js/scenes/' + id + '.js'));
for (const name of [...list('.'), ...list('games')].filter((item) => item.endsWith('.html'))) {
  let html = read(name);
  const nl = eol(html);
  html = html.replace(/\?v=\d+/g, '?v=' + version);
  const tags = (dir, ids) => ids.map((id) => '  <script src="js/' + dir + '/' + id + '.js?v=' + version + '"></script>' + nl).join('');
  if (/src="js\/scenes\.js/.test(html)) {
    html = html.replace(/ *<script src="js\/scenes\/[^"]+"><\/script>\r?\n/g, '');
    html = swap(html, /( *<script src="js\/scenes\.js[^\n]*\n)/, (line) => line + tags('scenes', scenes), name);
  }
  if (name === 'toko.html') {
    html = swap(html, /(?: *<script src="js\/skins\/[^"]+"><\/script>\r?\n)+/, tags('skins', games.filter((game) => game.skins).map((game) => game.id)), name);
  }
  if (name === 'index.html') {
    html = swap(html, /(?: *<li><a href="games\/[^\n]*\n)+/, games.map((game) => '            <li><a href="games/' + game.id + '.html">' + game.title + '</a></li>' + nl).join(''), name);
  }
  if (!name.startsWith('games/')) html = count(html);
  write(name, html);
}
write('README.md', read('README.md').replace(/berisi \d+ game/, 'berisi ' + games.length + ' game').replace(/menyediakan \d+ skin untuk \d+ game/, 'menyediakan ' + skins + ' skin untuk ' + games.filter((game) => game.skins).length + ' game'));

/* ---------- Service worker ---------- */

const known = new Set(window.Supis.allGames.map((game) => game.id));
// Berkas milik game draf tidak ikut disimpan offline. Berkas pembantu (misalnya mini-racing-garage) ikut.
const live = (name) => {
  const id = path.basename(name).replace(/\.\w+$/, '');
  return !drafts.some((draft) => id === draft || (id.startsWith(draft + '-') && !known.has(id)));
};
const shell = [
  ...['index', 'masuk', 'akun', 'toko', 'teman'].map((name) => name + '.html'),
  ...list('.').filter((name) => name.endsWith('.html')),
  ...games.map((game) => 'games/' + game.id + '.html'),
  ...['css', 'css/games', 'js', 'js/vendor', 'js/scenes', 'js/skins', 'js/games'].flatMap(list).filter((name) => /\.(css|js)$/.test(name) && live(name)),
  ...list('assets/fonts').filter((name) => name.endsWith('.woff2')),
  ...list('assets/images'),
  ...list('assets/icons'),
  'manifest.webmanifest',
];
const items = [...new Set(shell)];
let worker = read('sw.js');
worker = swap(worker, /const VERSION = '[^']*'/, "const VERSION = 'v" + version + "'", 'sw.js');
worker = swap(worker, /const SHELL = \[[\s\S]*?\];/, 'const SHELL = [' + eol(worker) + items.map((name) => "  '" + name + "'," + eol(worker)).join('') + '];', 'sw.js');
write('sw.js', worker);

if (open.length) write('js/main.js', swap(read('js/main.js'), /const NEW_GAMES = \[[^\]]*\]/, 'const NEW_GAMES = [' + open.map((id) => "'" + id + "'").join(', ') + ']', 'js/main.js'));
console.log('v' + version + ': ' + games.length + ' game, ' + skins + ' skin, ' + items.length + ' berkas offline. Draf: ' + (drafts.join(', ') || '-'));
