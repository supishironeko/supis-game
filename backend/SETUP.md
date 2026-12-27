# Panduan pasang login dan riwayat (Google Sheet + Apps Script)

Login, riwayat bermain, teman, chat, dan hasil battle SUPIS GAME disimpan di Google Sheet milikmu sendiri. Gratis, tidak perlu server. Kerjakan sekali saja, kira-kira 10 menit.

Selama langkah ini belum dikerjakan (`API_URL` di `js/config.js` masih kosong), situs tetap bisa dipakai tanpa login. Riwayat, gold, dan skin hanya tersimpan di browser masing-masing pemain. Begitu `API_URL` diisi, pemain wajib login sebelum bermain.

> **Penting, baca dulu**
> - Sheet ini berisi data akun orang, dan akun lama memakai nama serta email asli. **Jangan pernah di-share**, apalagi "Anyone with the link".
> - Yang boleh masuk ke GitHub cuma URL Web App yang berakhiran `/exec`. ID spreadsheet, email, dan isi `AUTH_PEPPER` jangan.
> - Pakai Sheet baru. Jangan digabung dengan Sheet login proyek lain.

## 1. Buat Google Sheet

1. Buka [sheets.new](https://sheets.new) dengan akun Google kamu.
2. Ganti namanya jadi **SUPIS GAME Data**.
3. Cek tombol **Share** di kanan atas, statusnya harus **Private to only me**.

## 2. Tempel kodenya

1. Di Sheet itu, klik **Extensions > Apps Script**. Harus dari menu ini, supaya scriptnya menempel ke Sheet.
2. Hapus semua isi `Code.gs`, lalu tempel seluruh isi file [`backend/Code.gs`](Code.gs).
3. Ganti nama proyeknya jadi **SUPIS GAME**, lalu tekan Ctrl+S.
4. Klik ikon gerigi (**Project Settings**), centang **Show "appsscript.json" manifest file in editor**.
5. Kembali ke **Editor**, buka `appsscript.json`, ganti isinya dengan isi file [`backend/appsscript.json`](appsscript.json), lalu Ctrl+S.

## 3. Jalankan `setup` sekali

1. Buka `Code.gs`. Di bagian atas, pilih fungsi **setup**, lalu klik **Run**.
2. Google minta izin. Klik **Review permissions**, pilih akunmu. Kalau muncul "Google hasn't verified this app", klik **Advanced > Go to SUPIS GAME (unsafe) > Allow**. Ini wajar, karena scriptnya buatanmu sendiri.
3. Tunggu tulisan **Execution completed**.
4. Lihat Sheet-nya. Sekarang ada sembilan tab baru:

| Tab | Isi |
| --- | --- |
| `Users` | Daftar akun. Password disimpan dalam bentuk acak, jadi kamu pun tidak bisa membacanya |
| `Sessions` | Siapa yang sedang login, juga dalam bentuk acak |
| `Log` | Catatan daftar, login, gagal login, logout, ganti password |
| `History` | Satu baris untuk tiap ronde yang selesai |
| `Purchases` | Satu baris untuk tiap skin yang dibeli |
| `Friends` | Satu baris untuk tiap pasangan pemain: `pending` (belum dijawab), `friend`, atau `none` (ditolak atau dihapus) |
| `Messages` | Isi chat antarteman, sekitar 5.000 pesan terakhir |
| `Battles` | Satu baris untuk tiap ronde Lawan Teman yang selesai di kedua sisi |
| `Bonus` | Gold tambahan yang kamu ketik sendiri untuk pemain tertentu |

`Sheet1` yang kosong boleh dihapus. Jangan mengubah nama tab, judul kolom, atau urutan kolom.

## 4. Deploy sebagai Web App

1. Klik **Deploy > New deployment**.
2. Klik ikon gerigi di samping **Select type**, pilih **Web app**.
3. Isi seperti ini:
   - **Execute as**: **Me**
   - **Who has access**: **Anyone** (bukan "Anyone with Google account")
4. Klik **Deploy**, lalu salin **Web app URL** yang berakhiran `/exec`.
5. Tes: buka URL itu di browser. Harus muncul `{"ok":true,"service":"supis-game", ...}` dengan daftar gamenya.

## 5. Pasang URL-nya di situs

1. Buka `js/config.js`, tempel URL tadi di antara tanda kutip `API_URL`:

   ```js
   Supis.config = {
     API_URL: 'https://script.google.com/macros/s/xxxxx/exec',
     SESSION_DAYS: 30,
   };
   ```

2. Commit dan push. Tunggu GitHub Pages selesai, biasanya 1 sampai 2 menit.
3. Buka situsnya, daftar akun, main satu ronde Snake, lalu cek tab `History`. Barisnya muncul dalam beberapa detik.

`SESSION_DAYS` adalah berapa hari pemain tetap login, 1 sampai 30.

## Pembaruan hingga versi 5

Satu pembaruan `Code.gs` mencakup seluruh 13 game, pembelian skin, gold, progres level dan bintang. Tab History tetap memakai susunan kolom yang sama dan data lama tetap bisa dibaca. Fungsi `setup` tidak perlu dijalankan lagi.

1. Buka Sheet-nya, klik **Extensions > Apps Script**.
2. Ganti seluruh isi `Code.gs` dengan isi file [`backend/Code.gs`](Code.gs) yang baru, lalu Ctrl+S.
3. Klik **Deploy > Manage deployments**, lalu ikon pensil (**Edit**).
4. Di **Version** pilih **New version**, lalu klik **Deploy**. URL-nya tetap sama, jadi `config.js` tidak perlu diubah.
5. Buka URL `/exec` di browser. Pastikan `games` memuat `orbit-rona`, `raja-palung`, dan `embun-langit`. Daftar `features` harus memuat `gold`, `skins`, dan `levels`.
6. Di perangkat tempat bermain, buka **Akun** lalu klik **Perbarui** agar riwayat yang menunggu langsung dicoba lagi. Cek jumlah level dan bintang di riwayat.

Tab `Purchases` muncul sendiri di Sheet saat ada yang membeli skin untuk pertama kali.

Sebelum server diperbarui, pemain tetap bisa masuk, bermain, mendapat gold, dan membeli skin. Progres dan pembelian yang belum tersinkron hanya tersedia di browser tersebut. Jangan hapus data situs sebelum sinkronisasi selesai. Browser menampung hingga 2.000 ronde yang ditolak karena server masih lama.

## Pembaruan versi 8

Versi ini menambah teman, chat, dan battle lawan teman. Selama `Code.gs` belum diperbarui, game, gold, skin, dan Lawan AI tetap jalan. Hanya fitur teman yang memberi tahu pemain bahwa servernya belum siap.

1. Buka Sheet-nya, klik **Extensions > Apps Script**.
2. Ganti seluruh isi `Code.gs` dengan isi file [`backend/Code.gs`](Code.gs) yang baru, lalu Ctrl+S.
3. Klik **Deploy > Manage deployments**, lalu ikon pensil (**Edit**).
4. Di **Version** pilih **New version**, lalu klik **Deploy**. URL-nya tetap sama.
5. Buka URL `/exec` di browser. Daftar `features` harus memuat `social`.
6. Tes dengan dua akun di dua browser: buka halaman Teman, tambah teman lewat ID, kirim satu chat, lalu coba satu battle 1 menit.

Tab `Friends`, `Messages`, dan `Battles` muncul sendiri saat pertama kali dibutuhkan. Fungsi `setup` tidak perlu dijalankan lagi, tapi aman kalau mau dijalankan. Tidak ada izin baru dari Google.

> **Chat bisa dibaca pemilik Sheet.** Isi chat tersimpan apa adanya di tab `Messages`, tidak dienkripsi. Siapa pun yang bisa membuka Sheet-nya bisa membaca semua chat. Beri tahu pemain soal ini, dan jangan buka tab itu tanpa alasan. Suara mic dan gambar layar saat battle tidak lewat server dan tidak disimpan. Keduanya dikirim langsung antarperangkat, jadi alamat IP kedua pemain terlihat oleh perangkat lawannya.

Undangan dan jalannya battle hanya disimpan sementara di cache Google, bukan di Sheet. Kalau cache itu dibersihkan Google di tengah battle, kedua pemain melihat "Battle ini sudah tidak ada" dan tinggal membuat yang baru.

## Pembaruan versi 10

Versi ini menambah hadiah (peti harian, misi, roda, prestasi) dan membuat server menerima game yang belum terdaftar. Caranya sama seperti pembaruan versi 8. Setelah **Deploy**, buka URL `/exec` dan pastikan `features` memuat `hadiah` dan `gamebaru`.

- Hadiah tercatat di tab `History` dengan `game` berisi `hadiah` dan `score` berisi jumlah goldnya. Kalau barisnya dihapus, goldnya ikut hilang.
- Kolom ke-10 bernama `gold` muncul sendiri di tab `History` saat ada ronde dari game yang belum terdaftar. Isinya gold ronde itu. Untuk game lain kolomnya kosong.
- Selama belum dipasang, hadiah, game baru, dan level 21 ke atas tersimpan di browser pemain dan goldnya tetap terhitung.

Aturan lengkapnya ada di [`docs/HADIAH.md`](../docs/HADIAH.md).

## Kalau Code.gs berubah

Menyimpan kode saja belum cukup. Situs masih memakai versi lama sampai kamu melakukan ini:

1. Tempel kode baru, Ctrl+S.
2. **Deploy > Manage deployments**, klik ikon pensil.
3. Di **Version**, pilih **New version**, lalu **Deploy**.

URL-nya tetap sama. Jangan pakai **New deployment**, karena URL-nya jadi baru dan `config.js` harus diganti lagi.

Game baru di `js/config.js` tidak perlu memasang `Code.gs` lagi, asal mengikuti aturan di [`docs/HADIAH.md`](../docs/HADIAH.md): gold paling banyak 60 per ronde dan skin dengan harga standar.

Untuk game yang sudah ada di `GAMES`, tarif gold dan harga skinnya dihitung server. Daftar `GOLD` dan `SKINS` di `Code.gs` harus sama persis dengan `js/config.js`, karena server menghitung ulang gold dan harga sendiri. Tes di bagian paling bawah halaman ini langsung gagal kalau ada yang berbeda.

## Pemakaian sehari-hari

**Akun dengan username.** Sejak versi 4 pemain mendaftar pakai username saja, tanpa nama dan email. Di tab `Users`, kolom `name` berisi username itu, dan kolom `email` berisi `username@pemain.invalid`. Alamat itu bukan email sungguhan, cuma supaya bentuk tabelnya tetap sama. Akun lama yang memakai email masih bisa masuk seperti biasa dengan emailnya.

**Melihat riwayat satu orang.** Tab `History` memakai `user_id`, bukan email. Cara gampangnya, buat tab baru, tulis emailnya di `A1` (untuk akun username: `username@pemain.invalid`, misalnya `budi@pemain.invalid`), lalu tempel ini di `A2`:

```
=FILTER(History!A2:J; History!B2:B=XLOOKUP(A1; Users!D2:D; Users!A2:A))
```

Kalau muncul error rumus, ganti tanda `;` dengan `,`. Itu tergantung pengaturan bahasa Sheet.

Jam di kolom `played_at` memakai UTC (WIB dikurangi 7 jam). Skor Sudoku adalah waktu dalam detik, skor Tic Tac Toe adalah jumlah menang beruntun.

**Menonaktifkan akun.** Di tab `Users`, ubah kolom `status` dari `active` jadi `disabled`. Orang itu langsung tidak bisa login, dan yang sedang login akan dikeluarkan. Ubah balik ke `active` untuk membukanya lagi.

**Ada yang lupa password.** Akun username tidak punya email, jadi tidak ada reset otomatis. Kamu yang meresetnya:

1. Pastikan dulu yang minta memang pemilik akunnya. Siapa pun bisa mengaku punya sebuah username.
2. Buka situs di jendela samaran (incognito), lalu daftar akun sementara, misalnya `reset123`, dengan password baru yang akan kamu berikan.
3. Di tab `Users`, cari baris `reset123@pemain.invalid`. Salin isi kolom `salt` dan `pass_hash`-nya ke baris akun yang lupa, yaitu `username@pemain.invalid`. Dua kolom itu harus disalin bersama. Kolom lain jangan diubah.
4. Hapus baris akun sementaranya.
5. Berikan password barunya, dan minta orangnya langsung menggantinya di halaman Akun.

Riwayat, gold, dan skinnya tetap utuh. Untuk akun lama yang memakai email caranya sama, cari saja barisnya lewat email.

**Memberi gold.** Buka tab `Bonus` (kalau belum ada, buat tab baru dengan nama persis `Bonus`). Isi kolom A dengan ID pemain, misalnya `SP7K2M9Q`, dan kolom B dengan jumlah goldnya, tanpa titik. Kolom C bebas untuk catatan. Satu pemain boleh punya beberapa baris, semuanya dijumlahkan. Pemain melihatnya setelah menekan Perbarui di halaman Akun. Kalau barisnya dihapus, goldnya ikut hilang.

**Memberi atau mencabut skin.** Tab `Purchases` berisi `user_id`, `game`, `skin`, `price`, dan `bought_at`. Untuk memberi skin gratis, tambah satu baris dengan `price` 0. Tulisan `game` dan `skin` harus sama dengan yang ada di `SKINS` di `Code.gs`, misalnya `snake` dan `naga`. Untuk mencabut, hapus barisnya, dan goldnya otomatis kembali. Pemain melihat perubahannya setelah riwayatnya dimuat ulang.

**Terkunci.** Gagal masuk 5 kali membuat nama itu terkunci 15 menit, lalu terbuka sendiri. Nama lain tidak ikut terkunci.

**Tidak bisa masuk padahal merasa benar.** Lihat baris terbawah di tab `Log`. Kolom `email` berisi nama yang diketik, dan kolom `note` berisi sebabnya:

- `not_found`: nama itu tidak terdaftar. Biasanya pemainnya mengetik email, atau browser mengisinya dengan akun situs lain. Cari username yang benar di tab `Users`.
- `bad_password`: namanya ada, tapi passwordnya salah. Kalau memang lupa, ikuti langkah **Ada yang lupa password** di atas.
- `account_disabled`: kolom `status` akun itu bukan `active`.

**Ada yang tidak beres.** Buka Apps Script, menu **Executions** di kiri. Error dari server tercatat di sana. Kalau situs bilang server tidak bisa dihubungi, cek lagi **Who has access** harus **Anyone**.

## Data orang adalah tanggung jawabmu

Kamu menyimpan username dan kebiasaan bermain orang lain, plus nama dan email dari akun lama. Jadi:

- Jangan share Sheet atau proyek Apps Script-nya, dan nyalakan verifikasi 2 langkah di akun Google kamu.
- Jangan pakai emailnya untuk hal lain, dan jangan sebar tangkapan layar isi Sheet.
- Kalau ada yang minta datanya dihapus, hapus baris dia di `Users`, `Sessions`, `Log`, `History`, `Purchases`, `Friends`, `Messages`, dan `Battles` (cari dengan `user_id` dan isi kolom `email`-nya).
- Beri tahu pemain di situs bahwa username, riwayat, dan chatnya disimpan di Google Sheet pengelola, dan bisa dibaca pengelolanya.
- Kalau `AUTH_PEPPER` di **Project Settings > Script Properties** terhapus atau diganti, semua password lama tidak berlaku lagi. Jangan disentuh.

Login ini cukup aman untuk situs game kecil. Jangan pakai untuk data penting.

## Batasnya

- Setiap permintaan butuh sekitar 1 sampai 3 detik, itu bawaan Apps Script. Situs mengirim riwayat di belakang layar, jadi permainan tidak ikut menunggu.
- Nyaman sampai kira-kira 50.000 baris di `History`. Lewat dari itu makin lambat, karena id tiap ronde dicek supaya tidak tersimpan dua kali. Salin baris yang lama ke Sheet lain, lalu hapus dari `History`. Akibatnya, ronde, rekor, dan **gold** dari baris itu ikut hilang dari hitungan di server. Skin yang sudah dibeli tidak hilang, tapi saldo gold pemainnya bisa turun jadi 0.
- Google membatasi sekitar 30 permintaan berjalan bersamaan. Kalau penuh, situs mencoba lagi sendiri. Halaman yang terbuka bertanya ke server tiap 20 detik, dan battle tiap 1,5 sampai 10 detik. Jadi belasan battle sekaligus sudah terasa berat, terutama yang tidak tersambung langsung.
- Sambungan langsung (mic dan layar lawan) tidak selalu berhasil, misalnya di jaringan kantor atau sebagian paket data. Battle tetap jalan lewat server, hanya tanpa mic dan gambar.
- Satu akun paling banyak punya 100 teman, dan 30 pesan chat per menit. Peringkat dihitung ulang tiap 5 menit.
- Status, hubungan teman, dan nama diingat di cache beberapa menit. Kalau kamu mengubah tab `Friends` atau menonaktifkan akun dengan tangan, fitur teman baru mengikuti setelah sekitar 10 menit.
- Pendaftaran dibatasi 30 akun per jam untuk seluruh situs. Satu akun bisa mengirim maksimal 2.000 ronde baru per 6 jam.
- Skor dikirim dari browser pemain, jadi yang paham teknis tetap bisa memalsukan skor, dan otomatis goldnya juga. Server hanya menolak angka yang tidak masuk akal.
- Tab `Log` hanya menyimpan sekitar 5.000 catatan terakhir. Sesi yang sudah mati dibersihkan otomatis.

## Menguji kode (opsional)

```
node backend/test/mock-test.js
node tests/rewards.js
node tests/social.js
```

Yang ketiga memakai Chrome dan `playwright-core`, dengan server tiruan di komputer sendiri.
