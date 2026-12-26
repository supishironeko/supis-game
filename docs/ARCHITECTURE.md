# Arsitektur dan kontrak integrasi

Akun, riwayat, musik, dan PWA dijelaskan di [V2.md](V2.md), termasuk urutan skrip yang terbaru. Block Puzzle, Mini Racing, dan Endless Runner ada di [V3.md](V3.md). Wajib login, gold, skin, Fruit Merge, dan Tower Stack ada di [V4.md](V4.md). Battle, teman, chat, dan lawan AI ada di [V8.md](V8.md); hanya fitur itu yang memakai layanan luar selain Apps Script, yaitu server STUN publik untuk mempertemukan dua browser.

Website statis multi-halaman tanpa build step. Skrip klasik (bukan ES module) dengan satu namespace global `window.Supis`, jadi bisa dibuka langsung dari file maupun dari GitHub Pages.

## Aturan umum

- Semua path relatif. Homepage memakai `games/snake.html`, halaman game memakai `../`. Tidak boleh ada path yang diawali `/`, karena GitHub Pages menaruh situs di subfolder.
- Tidak ada permintaan ke server lain: tanpa CDN, tanpa font jarak jauh, tanpa analytics.
- Teks antarmuka berbahasa Indonesia. Istilah game yang umum tetap dipakai: Start, Restart, Game Over, Easy, Medium, Hard.
- Setiap skrip dibungkus IIFE dengan `'use strict'`. Tidak menambah global selain `Supis`.
- Warna dan font diambil dari `css/tokens.css`.

## Urutan muat di halaman game

`tokens.css` > `style.css` > `games.css` > `games/<id>.css` (bila ada), lalu `config.js` > `core.js` > `sound.js` > `navigation.js` > `games/<id>.js`.

`<body data-game="<id>">` mengaktifkan warna game: `--game`, `--game-deep`, `--game-on`, `--game-tint`.

## Kepemilikan file

| Pemilik | File |
| --- | --- |
| Orchestrator | `js/config.js`, `js/core.js`, `js/sound.js`, `css/tokens.css`, `docs/`, `README.md` |
| Agent 1, UI/UX | `index.html`, `games/*.html`, `css/style.css`, `css/homepage.css`, `css/games.css`, `js/main.js`, `js/navigation.js`, `assets/images/`, `assets/icons/` |
| Agent 2, Classic | `js/games/snake.js`, `js/games/tictactoe.js`, `css/games/tictactoe.css` |
| Agent 3, Arcade | `js/games/space-shooter.js`, `js/games/flappy-bird.js` |
| Agent 4, Puzzle | `js/games/sudoku.js`, `css/games/sudoku.css` |

## Shell: `Supis.mount(config)`

Shell membangun HUD, toolbar (Jeda, Restart, Ganti mode), stage, overlay, dan area tombol sentuh di dalam `#game`. Game hanya mengisi `shell.stage` dan melaporkan hasil.

```js
const shell = Supis.mount({
  id: 'snake',                      // harus ada di config.js
  hud: [{ id: 'score', label: 'Skor', value: 0 }],
  pausable: true,                   // tombol Jeda, tombol P/Esc, jeda otomatis saat pindah tab
  confirmRestart: false,            // true: Restart dan Ganti mode perlu dua ketukan saat ronde berjalan
  menuLabel: 'Ganti mode',          // teks tombol kembali ke layar Start (muncul bila ada options)
  intro: { title, text },           // layar Start, opsional
  options: [{ id, label, value, choices: [{ value, label }] }],  // pilihan di layar Start dan akhir
  onStart({ reason, options }) {},  // reason: 'start' | 'restart' | 'again'. Wajib mereset semua keadaan
  onReady() {},                     // kembali ke layar Start
  onOption(id, value) {}, onPause() {}, onResume() {},
});
shell.ready();                      // panggil sekali di akhir
```

| Anggota | Kegunaan |
| --- | --- |
| `shell.state` | `'ready'`, `'playing'`, `'paused'`, `'over'` |
| `shell.stage`, `shell.controls` | Elemen untuk isi game dan untuk kontrol di bawahnya |
| `shell.setHud(id, value)` | Perbarui satu nilai HUD |
| `shell.finish({ result, title, message, score, scoreKey })` | Akhiri ronde. `result`: `'win'`, `'lose'`, `'draw'`, `'over'`. Rekor disimpan otomatis lewat `score`. Mengembalikan `true` jika rekor baru |
| `shell.loop(update, render)` | `update(dt)` langkah tetap 1/60 detik hanya saat `playing`. `render(t)` tiap frame |
| `shell.onKey(fn)` | `fn(code, { repeat, virtual, key })` hanya saat `playing`. Kembalikan `true` bila tombol dipakai |
| `shell.keys` | `Set` kode tombol yang sedang ditahan |
| `shell.touchControls([{ code, label, icon }], layout)` | Tombol layar sentuh yang bertindak sebagai tombol keyboard. `layout`: `'dpad'` (urutan up, left, down, right) atau `'row'` |

Bantuan lain: `Supis.canvas(parent, w, h, label)`, `Supis.onSwipe(el, fn)`, `Supis.el(tag, attrs, children)`, `Supis.icon(name)`, `Supis.sound.play(name, pitch)`, `Supis.scores.best(key)`, `Supis.scores.text(key)`, `Supis.store.get/set`, `Supis.formatTime(detik)`, `Supis.reducedMotion`.

Daftar suara ada di `js/sound.js`. Suara Start, jeda, lanjut, dan akhir ronde sudah diputar oleh shell, jadi game cukup memutar suara aksinya sendiri.

Setelah ronde berakhir, tombol "Main lagi" terkunci sampai pemain berhenti menekan selama 450 ms. Semua game yang `pausable` juga menerima P atau Esc, dan berhenti saat navigasi mengirim event `supis:pause` (menu HP dibuka).

## Kelas CSS yang dihasilkan shell

`#game.game-shell[data-state]` > `.game-bar` (`dl.hud` > `.hud-item` > `.hud-label` + `.hud-value`; `.toolbar` > `.btn.btn-tool`), `.stage-frame` (`.stage` + `.overlay[data-kind]` > `.overlay-card` > `.overlay-badge`, `.overlay-title`, `.overlay-text`, `fieldset.option` > `.option-row` > `label.option-choice` > `input` + `span`, `.overlay-actions` > `.btn.btn-primary`, `.btn`), `.controls` > `.touch-controls[data-layout]` > `.touch-btn(.is-down)`.

`canvas.stage-canvas` membawa `--w` dan `--h` (ukuran logis) untuk rasio.

## Kontrol dan aturan game

| Game | Keyboard | Mouse / sentuh | Kondisi akhir |
| --- | --- | --- | --- |
| Snake | Panah atau WASD | Usap di papan, atau tombol arah | Menabrak dinding atau badan: Game Over. Papan penuh: menang |
| Tic Tac Toe | Panah untuk pindah, Enter atau Spasi untuk mengisi, angka 1-9 | Klik atau ketuk kotak | Menang, kalah, seri. Rekor: kemenangan beruntun lawan komputer |
| Space Shooter | Panah atau WASD, Spasi untuk menembak | Seret pesawat (menembak otomatis), atau tombol kiri, kanan, tembak | Tiga nyawa habis: Game Over |
| Flappy Bird Clone | Spasi, Panah atas, atau W | Klik atau ketuk papan | Menabrak pipa atau tanah: Game Over |
| Sudoku | Panah, 1-9, 0/Backspace/Delete, N untuk catatan | Pilih kotak lalu papan angka | Papan benar: menang. Menyerah: kalah |

Tata letak: mulai lebar 1000px, HUD dan toolbar berada di samping canvas, kecuali di Sudoku yang papan angkanya sudah di samping. `games.css` memberi padding pada `.stage` untuk game berbasis DOM.

## Menambah game baru

1. Tambahkan entri di `js/config.js`, dan satu baris di `GAMES` pada `backend/Code.gs` (lalu deploy ulang). Tanpa itu, server menolak riwayat game barunya.
2. Tambahkan warna `[data-game="<id>"]` di `css/tokens.css`.
3. Salin salah satu `games/*.html`, ganti `data-game`, teks, dan skripnya.
4. Tulis `js/games/<id>.js` memakai `Supis.mount`.
5. Tambahkan ilustrasi di `SCENES` dan `PANELS` pada `js/scenes.js` (bila tidak ada, kartu memakai latar polos).
6. Tambahkan halaman dan skripnya ke `SHELL` di `sw.js`, lalu naikkan `VERSION`.
