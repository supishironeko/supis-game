/* Uji Chrome bergantian, supaya komputer dengan RAM kecil tidak kehabisan memori.
   node tests/antre.js <perintah...>, contoh: node tests/antre.js node tests/bot.js snake
   Selama satu uji berjalan, pemanggil lain menunggu gilirannya. */
'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const lock = path.join(os.tmpdir(), 'supis-game-uji.lock');
const LIMIT = 8 * 60000; // uji yang lebih lama dari ini dianggap macet
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function take() {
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
  while (!take()) await sleep(400 + Math.random() * 400);
  const waited = Math.round((Date.now() - started) / 1000);
  if (waited > 2) console.log('(menunggu giliran ' + waited + ' detik)');
  const child = spawn(command === 'node' ? process.execPath : command, args, { stdio: 'inherit' });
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
