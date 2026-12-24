# Panduan pasang login dan riwayat (Google Sheet + Apps Script)

Login dan riwayat bermain SUPIS GAME disimpan di Google Sheet milikmu sendiri. Gratis, tidak perlu server. Kerjakan sekali saja, kira-kira 10 menit.

Selama langkah ini belum dikerjakan, situs tetap jalan seperti biasa. Riwayat hanya tersimpan di browser masing-masing pemain.

> **Penting, baca dulu**
> - Sheet ini berisi nama dan email orang. **Jangan pernah di-share**, apalagi "Anyone with the link".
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
4. Lihat Sheet-nya. Sekarang ada empat tab baru:

| Tab | Isi |
| --- | --- |
| `Users` | Daftar akun. Password disimpan dalam bentuk acak, jadi kamu pun tidak bisa membacanya |
| `Sessions` | Siapa yang sedang login, juga dalam bentuk acak |
| `Log` | Catatan daftar, login, gagal login, logout, ganti password |
| `History` | Satu baris untuk tiap ronde yang selesai |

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

## Update versi 3 (Block Puzzle, Mini Racing, Endless Runner)

Deployment yang sudah jalan belum kenal tiga game ini. Cukup perbarui kodenya, sekitar 2 menit. `setup` tidak perlu dijalankan lagi dan isi Sheet tidak berubah.

1. Buka Sheet-nya, klik **Extensions > Apps Script**.
2. Ganti seluruh isi `Code.gs` dengan isi file [`backend/Code.gs`](Code.gs) yang baru, lalu Ctrl+S.
3. Klik **Deploy > Manage deployments**, lalu ikon pensil (**Edit**).
4. Di **Version** pilih **New version**, lalu klik **Deploy**. URL-nya tetap sama, jadi `config.js` tidak perlu diubah.
5. Tes: buka URL `/exec` di browser. Di daftar `games` harus ada `block-puzzle`, `mini-racing`, dan `endless-runner`. Kalau tidak ada, berarti yang jalan masih versi lama.

Selama belum diperbarui, ronde dari tiga game itu disimpan dulu di browser masing-masing pemain dan tetap tampil di riwayatnya. Setelah server diperbarui, ronde itu terkirim sendiri saat pemain membuka situs lagi. Jadi tidak ada yang hilang, asalkan pemain tidak menghapus data browsernya.

## Kalau Code.gs berubah

Menyimpan kode saja belum cukup. Situs masih memakai versi lama sampai kamu melakukan ini:

1. Tempel kode baru, Ctrl+S.
2. **Deploy > Manage deployments**, klik ikon pensil.
3. Di **Version**, pilih **New version**, lalu **Deploy**.

URL-nya tetap sama. Jangan pakai **New deployment**, karena URL-nya jadi baru dan `config.js` harus diganti lagi.

Kalau suatu saat ada game baru di `js/config.js`, tambahkan juga di daftar `GAMES` bagian atas `Code.gs`. Selama belum ada di daftar itu, rondenya hanya tersimpan di browser pemain.

## Pemakaian sehari-hari

**Melihat riwayat satu orang.** Tab `History` memakai `user_id`, bukan email. Cara gampangnya, buat tab baru, tulis emailnya di `A1`, lalu tempel ini di `A2`:

```
=FILTER(History!A2:I; History!B2:B=XLOOKUP(A1; Users!D2:D; Users!A2:A))
```

Kalau muncul error rumus, ganti tanda `;` dengan `,`. Itu tergantung pengaturan bahasa Sheet.

Jam di kolom `played_at` memakai UTC (WIB dikurangi 7 jam). Skor Sudoku adalah waktu dalam detik, skor Tic Tac Toe adalah jumlah menang beruntun.

**Menonaktifkan akun.** Di tab `Users`, ubah kolom `status` dari `active` jadi `disabled`. Orang itu langsung tidak bisa login, dan yang sedang login akan dikeluarkan. Ubah balik ke `active` untuk membukanya lagi.

**Ada yang lupa password.** Belum ada reset otomatis. Caranya: daftar akun sementara di situs dengan password baru, lalu salin isi kolom `salt` dan `pass_hash` dari baris akun sementara itu ke baris akun yang lupa. Hapus baris akun sementaranya, dan minta orangnya segera ganti password.

**Terkunci.** Salah password 5 kali membuat akun terkunci 15 menit, lalu terbuka sendiri.

**Ada yang tidak beres.** Buka Apps Script, menu **Executions** di kiri. Error dari server tercatat di sana. Kalau situs bilang server tidak bisa dihubungi, cek lagi **Who has access** harus **Anyone**.

## Data orang adalah tanggung jawabmu

Kamu menyimpan nama, email, dan kebiasaan bermain orang lain. Jadi:

- Jangan share Sheet atau proyek Apps Script-nya, dan nyalakan verifikasi 2 langkah di akun Google kamu.
- Jangan pakai emailnya untuk hal lain, dan jangan sebar tangkapan layar isi Sheet.
- Kalau ada yang minta datanya dihapus, hapus baris dia di `Users`, `Sessions`, `Log`, dan `History` (cari dengan `user_id` dan emailnya).
- Beri tahu pemain di situs bahwa nama, email, dan riwayatnya disimpan di Google Sheet pengelola.
- Kalau `AUTH_PEPPER` di **Project Settings > Script Properties** terhapus atau diganti, semua password lama tidak berlaku lagi. Jangan disentuh.

Login ini cukup aman untuk situs game kecil. Jangan pakai untuk data penting.

## Batasnya

- Setiap permintaan butuh sekitar 1 sampai 3 detik, itu bawaan Apps Script. Situs mengirim riwayat di belakang layar, jadi permainan tidak ikut menunggu.
- Nyaman sampai kira-kira 50.000 baris di `History`. Lewat dari itu makin lambat, karena id tiap ronde dicek supaya tidak tersimpan dua kali. Salin baris yang lama ke Sheet lain, lalu hapus dari `History`. Akibatnya, ronde dan rekor dari baris itu ikut hilang dari hitungan di server.
- Google membatasi sekitar 30 permintaan berjalan bersamaan. Kalau penuh, situs mencoba lagi sendiri.
- Pendaftaran dibatasi 30 akun per jam untuk seluruh situs. Satu akun bisa mengirim maksimal 2.000 ronde baru per 6 jam.
- Skor dikirim dari browser pemain, jadi yang paham teknis tetap bisa memalsukan skor. Server hanya menolak angka yang tidak masuk akal.
- Tab `Log` hanya menyimpan sekitar 5.000 catatan terakhir. Sesi yang sudah mati dibersihkan otomatis.

## Menguji kode (opsional)

```
node backend/test/mock-test.js
```
