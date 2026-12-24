# SUPIS GAME

Website mini arcade berisi sepuluh game yang bisa dimainkan di browser. Masuk dulu dengan username bebas (anonim boleh, tanpa email), lalu kumpulkan gold untuk membeli skin. Dibuat dengan HTML, CSS, dan JavaScript murni, tanpa framework dan tanpa build step.

**Main di sini: https://supishironeko.github.io/supis-game/**

| Game | Cara menang atau mencetak skor |
| --- | --- |
| Snake | Apel 10 poin, koin bonus 30 poin. Ular makin cepat |
| Tic Tac Toe | Lawan komputer (Easy, Medium, Hard) atau teman. Rekornya kemenangan beruntun |
| Space Shooter | Gelombang musuh tanpa akhir, tiga nyawa, tiga jenis bonus |
| Flappy Bird Clone | Satu poin per pipa. Celah makin sempit |
| Sudoku | Easy, Medium, Hard. Setiap puzzle punya tepat satu solusi. Rekornya waktu tercepat |
| Block Puzzle | Letakkan balok di papan 8x8. Baris dan kolom penuh hilang, beruntun memberi pengali kombo |
| Mini Racing | Mobil atau motor, tiga jalur, nitro. Kejar checkpoint sebelum waktu habis |
| Endless Runner | Lari di tiga jalur, lompat, meluncur, kumpulkan koin. Makin lama makin cepat |
| Fruit Merge | Jatuhkan buah, dua yang sama bergabung jadi lebih besar. Fisikanya buatan sendiri |
| Tower Stack | Satu ketukan per lantai. Bagian yang meleset terpotong |

## Fitur

- Start, Restart, dan jalan kembali ke beranda di semua game. Jeda di semua game kecuali Tic Tac Toe.
- Wajib login dengan username bebas. Riwayat, rekor, gold, dan skin tersimpan di akun (Google Sheet) dan ikut ke perangkat lain.
- Semua game memberi gold sesuai skornya. Tarifnya tertulis di toko.
- Toko skin: delapan game punya empat skin, satu gratis dan sisanya 100, 150, dan 250 gold. Setiap skin berbayar punya efek sendiri, tanpa mengubah permainannya.
- Tampilan yang menyesuaikan perangkat: bilah tab dan tombol sentuh di HP, panel samping di tablet dan desktop.
- Bisa dipasang sebagai aplikasi (PWA) dan dimainkan offline setelah sekali dibuka.
- Efek suara khas arcade, disintesis dengan Web Audio tanpa file audio. Musik latar buatan sendiri di beranda. Volume musik dan efek bisa diatur terpisah lewat ikon speaker, dan pilihannya diingat.
- Kontrol keyboard, mouse, dan layar sentuh, dari lebar 320px sampai layar 2560px.
- Jeda otomatis saat pindah tab atau membuka menu.
- Mengikuti pengaturan "kurangi gerakan" di perangkat.
- Block Puzzle: seret balok, ketuk, atau pakai keyboard. Ronde yang belum selesai tersimpan otomatis.
- Sudoku: puzzle yang belum selesai tersimpan otomatis, catatan, Undo, penanda angka bentrok, Cek jawaban, dan Menyerah.

## Menjalankan di komputer

Buka `index.html` langsung di browser. Kalau ingin lewat server lokal:

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Deployment ke GitHub Pages

1. Buat repository baru di GitHub, misalnya `supis-game`.
2. Dari folder ini, kirim kodenya:

   ```bash
   git init -b main
   git add .
   git commit -m "SUPIS GAME"
   git remote add origin https://github.com/USERNAME/supis-game.git
   git push -u origin main
   ```

3. Di GitHub, buka **Settings > Pages**.
4. Pada **Source** pilih **Deploy from a branch**, lalu branch `main` dan folder `/ (root)`. Klik **Save**.
5. Setelah proses selesai, situsnya ada di `https://USERNAME.github.io/supis-game/`.

Semua path relatif, jadi nama repository boleh apa saja.

## Mengaktifkan login

Login memakai Google Sheet milikmu sendiri lewat Google Apps Script, gratis. Ikuti [backend/SETUP.md](backend/SETUP.md), lalu tempel URL `/exec` ke `API_URL` di `js/config.js` dan push. Selama `API_URL` kosong, situs berjalan tanpa login dan semuanya tersimpan di browser.

## Struktur folder

```
supis-game/
├── index.html            homepage
├── masuk.html            halaman masuk dan daftar
├── akun.html             akun, rekor, dan riwayat
├── toko.html             toko skin
├── manifest.webmanifest, sw.js   aplikasi dan mode offline
├── games/                satu halaman per game
├── css/
│   ├── tokens.css        warna dan font
│   ├── style.css         dasar, navigasi, tombol
│   ├── homepage.css, login.css, shop.css, account.css, forms.css
│   ├── games.css         HUD, overlay, tombol sentuh
│   └── games/            gaya khusus Tic Tac Toe dan Sudoku
├── js/
│   ├── config.js         daftar game, tarif gold, dan harga skin
│   ├── gate.js           mengarahkan ke halaman masuk
│   ├── core.js           rekor dan shell bersama
│   ├── sound.js, music.js   efek suara dan musik latar
│   ├── account.js        login, riwayat, sinkronisasi
│   ├── wallet.js, skins.js   gold dan skin
│   ├── account-page.js   tampilan akun.html
│   ├── pwa.js
│   ├── navigation.js
│   ├── main.js           homepage
│   ├── games/            satu skrip per game
│   └── skins/            gambar dan efek skin per game
├── backend/              Google Apps Script untuk login, dan panduannya
├── assets/               font, ikon, gambar
└── docs/ARCHITECTURE.md  kontrak antar-modul dan cara menambah game
```

## Keterbatasan

- Wajib login diatur di browser. Situsnya statis, jadi orang yang paham teknis bisa melewatinya.
- Skor dikirim dari browser, jadi skor dan gold bisa dipalsukan oleh pemain yang paham teknis.
- Browser yang memblokir penyimpanan situs tidak bisa masuk.
- Pilihan skin yang sedang dipakai diingat per perangkat. Skin yang sudah dibeli ikut ke semua perangkat.
- Belum ada reset password otomatis. Cara manualnya ada di `backend/SETUP.md`.
- Selain Sudoku, Block Puzzle, dan Fruit Merge, permainan yang sedang berjalan hilang bila halaman dimuat ulang.
- Selain Tic Tac Toe dan Sudoku, skor dicatat saat Game Over. Restart di tengah permainan membuang skor itu.
- Mini Racing belum punya upgrade mesin dan nitro. Data kendaraannya sudah disiapkan untuk itu di `js/games/mini-racing-garage.js`.
- Setelah menambah game, `backend/Code.gs` di Apps Script perlu di-deploy ulang. Sebelum itu, riwayat game barunya tertahan di perangkat dan baru terkirim sesudahnya.
- Restart Sudoku mengosongkan papan, tapi waktunya tetap jalan.
- Di HP yang sangat kecil (320x568), baris alat Sudoku perlu sedikit digulir.
- Butuh browser keluaran 2023 atau lebih baru.
- Sudah diuji di Chrome desktop dan simulasi layar sentuh Chrome. Belum diuji di Safari, Firefox, atau HP sungguhan.

## Aset dan lisensi

Semua ilustrasi dan suara dibuat sendiri dengan kode. Font Bungee dan Lexend memakai SIL Open Font License, salinannya ada di `assets/fonts/`.
