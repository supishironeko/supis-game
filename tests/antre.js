/* Uji Chrome bergantian, supaya komputer dengan RAM kecil tidak kehabisan memori.
   node tests/antre.js <perintah...>, contoh: node tests/antre.js node tests/bot.js snake
   Selama satu uji berjalan, pemanggil lain menunggu gilirannya. */
'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const lock = path.join(os.tmpdir(), 'supis-game-uji.lock');
const LIMIT = 12 * 60000; // uji yang lebih lama dari ini dianggap macet
const queue = path.join(os.tmpdir(), 'supis-game-uji-antrean'); // satu berkas per penunggu, supaya gilirannya urut
const ticket = String(Date.now()).padStart(15, process.env.RILIS ? '!' : '0') // uji rilis didahulukan
  + '-' + process.pid;
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Benar bila tidak ada penunggu lain yang datang lebih dulu. Tiket milik proses yang sudah mati dibuang. */
function isFirst() {
  for (const name of fs.readdirSync(queue).sort()) {
    if (name === ticket) return true;
    if (alive(Number(name.split('-')[1]))) return false;
    fs.rmSync(path.join(queue, name), { force: true });
  }
  return true;
}
const leave = () => fs.rmSync(path.join(queue, ticket), { force: true });

function take() {
  if (!isFirst()) return false;
  try {
    fs.writeFileSync(lock, String(process.pid), { flag: 'wx' });
    return true;
  } catch {
    try {
      const { mtimeMs } = fs.statSync(lock);
      const pid = Number(fs.readFileSync(lock, 'utf8'));
      if ((pid && !alive(pid)) || Date.now() - mtimeMs > LIMIT + 30000) fs.unlinkSync(lock);
    } catch { /* sudah dilepas pemiliknya */ }
    return false;
  }
}

(async () => {
  const [command, ...args] = process.argv.slice(2);
  if (!command) throw new Error('Tulis perintah ujinya.');
  const started = Date.now();
  fs.mkdirSync(queue, { recursive: true });
  fs.writeFileSync(path.join(queue, ticket), '');
  process.on('exit', leave);
  while (!take()) await sleep(400 + Math.random() * 400);
  leave();
  // Chrome yang dibuka saat RAM habis hanya akan macet. Tunggu lega dulu, paling lama dua menit.
  for (let i = 0; i < 60 && os.freemem() < 0.35e9; i++) await sleep(2000);
  const waited = Math.round((Date.now() - started) / 1000);
  if (waited > 2) console.log('(menunggu giliran ' + waited + ' detik)');
  const child = spawn(command === 'node' ? process.execPath : command, command === 'node' ? ['--require', path.join(__dirname, 'sabar.js'), ...args] : args, { stdio: 'inherit' });
  const timer = setTimeout(() => {
    console.log('Uji dihentikan: lebih dari ' + LIMIT / 60000 + ' menit.');
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/t', '/f']);
    else child.kill('SIGKILL');
  }, LIMIT);
  child.on('exit', (code) => {
    clearTimeout(timer);
    try { if (fs.readFileSync(lock, 'utf8') === String(process.pid)) fs.unlinkSync(lock); } catch { /* sudah hilang */ }
    process.exit(code === null ? 1 : code);
  });
})();
