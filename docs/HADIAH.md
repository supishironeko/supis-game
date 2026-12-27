# Hadiah dan game masa depan

Kontrak antara `js/rewards.js` (aturan dan tampilan), `js/account.js` (penyimpanan dan pengiriman), dan `backend/Code.gs`.

## Entri hadiah

Hadiah adalah entri riwayat biasa: `game: 'hadiah'`, `result: 'over'`, `mode: ''`, `seconds: 0`, dan `score` = jumlah gold (1:1). Entri ini tidak dihitung sebagai ronde, jadi tidak masuk statistik, rekor, peringkat, dan "Terakhir main".

Id: `hadiah-<8 huruf awal id pengguna, atau TAMU>-<kunci 12 huruf>`

| Kunci | Hadiah | Batas gold | Berapa kali |
| --- | --- | --- | --- |
| `har-yyyymmdd` | Peti harian: 10, 15, 20, 25, 30, 40, 50, lalu mulai lagi | 10 sampai 50 | Sekali per hari |
| `mi1-`, `mi2-`, `mi3-yyyymmdd` | Misi: 15, 25, 40 | 15 sampai 40 | Sekali per hari |
| `rod-yyyymmdd` | Roda | 5 sampai 100 | Sekali per hari |
| `pre-xxxxxxxx` | Prestasi | 20 sampai 100 | Sekali seumur akun, paling banyak 80 per akun |

- Kuncinya yang unik per akun. Dua perangkat membuat id yang sama, jadi server hanya menyimpan satu. Kalau jumlahnya berbeda, yang pertama sampai yang berlaku.
- 12 huruf itu juga yang dipakai tab versi lama untuk mengenali entri yang sudah dihitung. Jangan mengubah panjangnya.
- Tanggal memakai hari lokal pemain, mulai 20261225. Tanggal yang lebih dari sehari di depan jam server dijawab lewat `early`: ditahan di perangkat dan dicoba lagi, tidak dibuang.
- Jawaban `history` membawa `rewards`: semua kunci prestasi dan kunci harian 62 hari terakhir. Klien menyimpannya, sehingga hadiah lama tetap dikenali walau riwayat lokal hanya memuat 300 entri.
- Server lama menolak game `hadiah`. Entrinya masuk ke ronde tertahan (`account:kept`), goldnya tetap dihitung, dan dikirim lagi setelah server mengenalnya.

## Untuk kode situs

`Supis.account.rewards`: `ready`, `keys()` (Set), `claim(kunci, gold)`. Hadiah baru bisa diambil setelah riwayat dari server dimuat sekali.

`Supis.rewards`: `today()`, `daily()`, `missions()`, `wheel()`, `achievements()`, `numbers()`, `levelOf(xp)`, `label(entri)`, `claim(kunci)` (mengembalikan goldnya, 0 kalau tidak bisa), `collectMissed()`. Tidak ada di iframe bot.

- Misi dan roda ditentukan benih akun + tanggal, jadi memuat ulang halaman tidak mengubah hasilnya. Lebar potongan roda sama dengan peluangnya.
- Misi dihitung dari riwayat hari itu. Misi selesai yang lupa diambil diberikan sendiri selama 7 hari.
- XP = ronde x 10 + menit x 2 + menang x 5 + bintang x 10. XP dihitung dari riwayat, tidak disimpan.
- Kode prestasi harus 8 huruf kecil atau angka dan tidak boleh diganti setelah terbit. Prestasi baru cukup ditambah di `ACHIEVEMENTS`, tanpa memasang server lagi.
- Kabar kecil menunggu selama ronde atau battle berjalan.

## Game yang belum ada di server

Server menerima id game yang tidak ada di `GAMES` kalau polanya wajar: huruf kecil, angka, dan tanda hubung, 3 sampai 24 huruf, tidak berakhiran `-easy`, `-medium`, atau `-hard`. Jadi game baru tidak perlu memasang `Code.gs` lagi, selama mengikuti aturan ini:

- `gold.max` paling besar 60. Klien menulis `gold` di setiap entri, server memakainya hanya untuk game yang tidak ia kenal, dan memotongnya di 60 per ronde. Angkanya disimpan di kolom `gold` tab `History`. Tarif game yang sudah ada di `GAMES` tetap dihitung server sendiri.
- Skor 0 sampai 10.000.000 dan `order: 'high'`.
- Level paling banyak 50, dengan mode `lv1-s1` sampai `lv50-s3`.
- Skin: `perak` 100, `safir` 150, `mahkota` 250.

Kalau nanti `Code.gs` memang dipasang ulang, game itu boleh ditambahkan ke `GAMES`, `GOLD`, dan `SKINS`. Pakai tarif yang sama supaya gold pemain tidak berubah.

`features` di `doGet` memuat `hadiah` dan `gamebaru`.

## Uji

```
node backend/test/mock-test.js
node tests/rewards.js
node tests/antre.js node tests/rewards.js --layar
```

Yang kedua menjalankan kode klien asli melawan tiruan server: server lama lalu baru, dua perangkat, dua tab, tab versi lama, jam yang maju, dan game yang belum dikenal. Yang ketiga menambah uji tampilan di Chrome.
