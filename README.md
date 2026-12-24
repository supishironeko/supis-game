# SUPIS GAME

Website mini arcade berisi lima game yang langsung bisa dimainkan di browser. Login tidak wajib, hanya untuk menyimpan riwayat. Dibuat dengan HTML, CSS, dan JavaScript murni, tanpa framework dan tanpa build step.

**Main di sini: https://supishironeko.github.io/supis-game/**

| Game | Cara menang atau mencetak skor |
| --- | --- |
| Snake | Apel 10 poin, koin bonus 30 poin. Ular makin cepat |
| Tic Tac Toe | Lawan komputer (Easy, Medium, Hard) atau teman. Rekornya kemenangan beruntun |
| Space Shooter | Gelombang musuh tanpa akhir, tiga nyawa, tiga jenis bonus |
| Flappy Bird Clone | Satu poin per pipa. Celah makin sempit |
| Sudoku | Easy, Medium, Hard. Setiap puzzle punya tepat satu solusi. Rekornya waktu tercepat |

## Fitur

- Start, Restart, dan jalan kembali ke beranda di semua game. Jeda di semua game kecuali Tic Tac Toe.
- Rekor dan riwayat bermain tersimpan di browser. Dengan login, keduanya ikut tersimpan di Google Sheet dan bisa dilihat dari perangkat lain.
- Tampilan yang menyesuaikan perangkat: bilah tab dan tombol sentuh di HP, panel samping di tablet dan desktop.
- Bisa dipasang sebagai aplikasi (PWA) dan dimainkan offline setelah sekali dibuka.
- 31 efek suara khas arcade, disintesis dengan Web Audio tanpa file audio. Musik latar buatan sendiri di beranda. Volume musik dan efek bisa diatur terpisah lewat ikon speaker, dan pilihannya diingat.
- Kontrol keyboard, mouse, dan layar sentuh, dari lebar 320px sampai layar 2560px.
- Jeda otomatis saat pindah tab atau membuka menu.
- Mengikuti pengaturan "kurangi gerakan" di perangkat.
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

Login memakai Google Sheet milikmu sendiri lewat Google Apps Script, gratis. Ikuti [backend/SETUP.md](backend/SETUP.md), lalu tempel URL `/exec` ke `API_URL` di `js/config.js` dan push. Selama `API_URL` kosong, situs berjalan dalam mode tamu.

## Struktur folder

```
supis-game/
├── index.html            homepage
├── akun.html             login, rekor, dan riwayat
├── manifest.webmanifest, sw.js   aplikasi dan mode offline
├── games/                satu halaman per game
├── css/
│   ├── tokens.css        warna dan font
│   ├── style.css         dasar, navigasi, tombol
│   ├── homepage.css, account.css
│   ├── games.css         HUD, overlay, tombol sentuh
│   └── games/            gaya khusus Tic Tac Toe dan Sudoku
├── js/
│   ├── config.js         daftar game
│   ├── core.js           rekor dan shell bersama
│   ├── sound.js, music.js   efek suara dan musik latar
│   ├── account.js        login, riwayat, sinkronisasi
│   ├── account-page.js   tampilan akun.html
│   ├── pwa.js
│   ├── navigation.js
│   ├── main.js           homepage
│   └── games/            satu skrip per game
├── backend/              Google Apps Script untuk login, dan panduannya
├── assets/               font, ikon, gambar
└── docs/ARCHITECTURE.md  kontrak antar-modul dan cara menambah game
```

## Keterbatasan

- Tanpa login, rekor dan riwayat hanya ada di satu browser dan hilang bila datanya dihapus.
- Skor dikirim dari browser, jadi pemain yang paham teknis bisa memalsukannya.
- Belum ada reset password otomatis. Cara manualnya ada di `backend/SETUP.md`.
- Selain Sudoku, permainan yang sedang berjalan hilang bila halaman dimuat ulang.
- Skor Snake, Space Shooter, dan Flappy Bird Clone dicatat saat Game Over. Restart di tengah permainan membuang skor itu.
- Restart Sudoku mengosongkan papan, tapi waktunya tetap jalan.
- Di HP yang sangat kecil (320x568), baris alat Sudoku perlu sedikit digulir.
- Butuh browser keluaran 2023 atau lebih baru.
- Sudah diuji di Chrome desktop dan simulasi layar sentuh Chrome. Belum diuji di Safari, Firefox, atau HP sungguhan.

## Aset dan lisensi

Semua ilustrasi dan suara dibuat sendiri dengan kode. Font Bungee dan Lexend memakai SIL Open Font License, salinannya ada di `assets/fonts/`.
