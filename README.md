# SUPIS GAME

SUPIS GAME berisi 28 game arcade yang bisa dimainkan di browser. Masuk dengan username bebas (anonim boleh, tanpa email), lalu kumpulkan gold untuk membeli skin. Situs ini memakai HTML, CSS, dan JavaScript murni tanpa proses build.

**Main di sini: https://supishironeko.github.io/supis-game/**

| Game | Cara menang atau mencetak skor |
| --- | --- |
| [Tambang Kilau](games/tambang-kilau.html) | Ayunkan capit, tarik emas & kristal, pakai Dinamit & TNT di 15 lorong tambang |
| [Pusaran Permata](games/pusaran-permata.html) | Tukar permata, picu permata garis/bom/pelangi, cairkan es & turunkan relik di 20 ruang bazar |
| [Gelembung Sihir](games/gelembung-sihir.html) | Bidik & pantulkan gelembung ramuan, jatuhkan gugus longsor di 20 ruang alkimia |
| [Panah Angin](games/panah-angin.html) | Tarik busur, baca angin, pantulkan gong & aktifkan Panah Belah di 20 ujian panahan |
| [Koki Kilat](games/koki-kilat.html) | Panggang, racik, dan sajikan pesanan pasar malam + Lonceng Kilat di 15 giliran sibuk |
| [Taktik Ranjau](games/taktik-ranjau.html) | Pindai peta sonar kepulauan, tandai ranjau & pakai Radar Sonar di 20 sektor samudra |
| [Labirin Cahaya](games/labirin-cahaya.html) | Kumpulkan butir cahaya, pakai Phase Dash & Lentera Super di 20 labirin neon |
| [Golf Mini](games/golf-mini.html) | Tarik, pantulkan dinding, lewati pasir/kincir/pipa di 18 lubang kejuaraan tropis |
| [Jatuh Warna](games/jatuh-warna.html) | Susun balok jatuh 7-bag dengan Hold & Hard Drop, gali permata di 20 misi |
| [Serbu Bintang](games/serbu-bintang.html) | Bertahan di arena 360°, kumpulkan XP, pilih 1 dari 3 upgrade & kalahkan bos di 15 sektor |
| [Benteng Prisma](games/benteng-prisma.html) | Pecahkan kaca kristal dengan bola & power-up di 20 benteng neon, pilih 3 tingkat kesulitan |
| [Menara Gema](games/menara-gema.html) | Bangun & upgrade 4 menara sihir, aktifkan Badai Gema, dan tahan gelombang monster di 15 peta rimba |
| [Laga Pantul](games/laga-pantul.html) | Bidik sudut pantulan, kumpulkan bola tambahan, picu guci ledak & Relik Emas di 20 ruang kuil |
| [Kilat Kartu](games/kilat-kartu.html) | Cocokkan kartu simbol, buka gembok, kejar kartu geser, dan jinakkan bom di 20 tantangan kilat |
| [Lompat Awan](games/lompat-awan.html) | Lompati awan, gunakan Lompat Udara & roket, kumpulkan bintang sampai puncak di 20 tingkat langit |
| [Orbit Rona](games/orbit-rona.html) | Tembakkan bola sewarna untuk memutus rantai di 50 lintasan. Kejar kombo sambil menghadapi es, kabut, arus dan batas peluru |
| [Raja Palung](games/raja-palung.html) | Tumbuh dari ikan kecil menjadi monster melewati lima zona. Gunakan Aum untuk menyedot mangsa dan menetralkan bahaya |
| [Embun Langit](games/embun-langit.html) | Potong tali untuk membangunkan bunga di 24 taman. Bawa dua biji bintang melewati angin, jamur pantul, duri dan portal |
| Snake | Apel 10 poin, koin bonus 30 poin. Ular makin cepat |
| Tic Tac Toe | Lawan komputer (Easy, Medium, Hard) atau teman, di satu perangkat atau online. Rekornya kemenangan beruntun |
| Space Shooter | Gelombang musuh tanpa akhir, tiga nyawa, tiga jenis bonus |
| Flappy Bird Clone | Satu poin per pipa. Celah makin sempit |
| Sudoku | Easy, Medium, Hard. Setiap puzzle punya tepat satu solusi. Rekornya waktu tercepat |
| Block Puzzle | Letakkan balok di papan 8x8. Baris dan kolom penuh hilang, beruntun memberi pengali kombo |
| Mini Racing | Mobil atau motor, tiga jalur, nitro. Kejar checkpoint sebelum waktu habis |
| Endless Runner | Lari di tiga jalur, lompat, meluncur, kumpulkan koin. Makin lama makin cepat |
| Fruit Merge | Jatuhkan buah, dua yang sama bergabung jadi lebih besar. Fisikanya buatan sendiri |
| Tower Stack | Satu ketukan per lantai. Bagian yang meleset terpotong |

## Fitur

- Tiga mode: Solo, Lawan AI (Santai, Tangguh, Jago), dan Lawan Teman. Battle tampil satu layar penuh yang dibagi dua. Di Tic Tac Toe, mode solonya sudah melawan komputer.
- Tiap pemain punya ID (contoh `SP7K2M9Q`). Cari teman lewat ID atau nama di halaman [Teman](teman.html), lalu tantang, chat, kirim reaksi, dan bicara lewat mic. Mic dan layar teman butuh jaringan yang mengizinkan sambungan langsung.
- Peringkat battle dan peringkat tiap game.
- Start, Restart, dan jalan kembali ke beranda di semua game. Jeda di semua game kecuali Tic Tac Toe.
- Wajib login dengan username bebas. Setelah [pembaruan Apps Script](backend/SETUP.md), riwayat, rekor, gold, skin yang dibeli, dan bintang terbaik bisa diakses dari perangkat lain.
- Tujuh belas game berlevel (10 game versi 7, 5 game versi 6, Orbit Rona, dan Embun Langit) menyimpan bintang terbaik per level. Lima belas game terbaru masing-masing punya tiga pilihan tingkat kesulitan dan tema visual unik.
- Semua game memberi gold sesuai skornya. Tarifnya tertulis di toko.
- Toko menyediakan 104 skin untuk 26 game. Setiap game tersebut punya satu skin gratis dan tiga pilihan berharga 100, 150, dan 250 gold. Efek visual tiap skin tidak mengubah aturan permainan.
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
│   ├── campaign.js       pemilih level, bintang dan misi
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
├── tests/                simulasi permainan dan uji integrasi
├── assets/               font, ikon, gambar
└── docs/ARCHITECTURE.md  kontrak antar-modul dan cara menambah game
```

## Pengujian

Jalankan perintah berikut dari akar repositori dengan Node.js.

```sh
node backend/test/mock-test.js
node tests/benteng-prisma.js
node tests/menara-gema.js
node tests/laga-pantul.js
node tests/kilat-kartu.js
node tests/lompat-awan.js
node tests/orbit-rona.js
node tests/raja-palung.js
node tests/embun-langit.js
```

Untuk menguji login, progres lintas perangkat, pembelian, dan mode offline di Chrome, pasang `playwright-core` khusus pengujian. Skrip membuat server lokal sementara dengan tiruan Google Sheet di memori.

```sh
npm install --no-save --no-package-lock playwright-core
node tests/arcade.js
```

Detail penyimpanan progres dan pengujian ada di [docs/V5.md](docs/V5.md), [docs/V6.md](docs/V6.md), dan [docs/V7.md](docs/V7.md).

## Keterbatasan

- Wajib login diatur di browser. Situsnya statis, jadi orang yang paham teknis bisa melewatinya.
- Skor dikirim dari browser, jadi skor dan gold bisa dipalsukan oleh pemain yang paham teknis.
- Browser yang memblokir penyimpanan situs tidak bisa masuk.
- Pilihan skin yang sedang dipakai diingat per perangkat. Skin yang sudah dibeli ikut ke semua perangkat.
- Belum ada reset password otomatis. Cara manualnya ada di `backend/SETUP.md`.
- Selain Sudoku, Block Puzzle, dan Fruit Merge, permainan yang sedang berjalan hilang bila halaman dimuat ulang.
- Orbit Rona dan Embun Langit mencatat hasil setiap level yang selesai. Raja Palung mencatat hasil setelah nyawa habis. Restart di tengah permainan melepas skor ronde berjalan.
- Mini Racing belum punya upgrade mesin dan nitro. Data kendaraannya sudah disiapkan untuk itu di `js/games/mini-racing-garage.js`.
- Setelah menambah game, `backend/Code.gs` di Apps Script perlu di-deploy ulang. Sebelum itu, riwayat game barunya tertahan di perangkat dan baru terkirim sesudahnya.
- Restart Sudoku mengosongkan papan, tapi waktunya tetap jalan.
- Di HP yang sangat kecil (320x568), baris alat Sudoku perlu sedikit digulir.
- Butuh browser keluaran 2023 atau lebih baru.
- Sudah diuji di Chrome desktop dan simulasi layar sentuh Chrome. Belum diuji di Safari, Firefox, atau HP sungguhan.

## Aset dan lisensi

Semua ilustrasi dan suara dibuat sendiri dengan kode. Font Bungee dan Lexend memakai SIL Open Font License, salinannya ada di `assets/fonts/`.
