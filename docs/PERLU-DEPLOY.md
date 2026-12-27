# Yang perlu dipasang manual

Situsnya sendiri selalu terbit otomatis. Hanya server Apps Script yang harus dipasang dengan tangan, dan cukup **satu kali** untuk semua yang tertulis di bawah.

| Isi | Sebelum dipasang |
| --- | --- |
| Level 21 sampai 50 (versi 9) | Bintang dan gold level itu tersimpan di perangkat dulu |
| Game baru versi 10 ke atas | Bisa dimainkan. Riwayat, gold, dan skinnya tersimpan di perangkat dulu |
| Hadiah harian, misi, roda, dan prestasi | Bisa diambil. Goldnya tersimpan di perangkat dulu |

Tidak ada yang hilang selama data browsernya tidak dihapus. Setelah dipasang, semuanya terkirim sendiri.

Sesudah pemasangan ini, game dan prestasi baru tidak perlu memasang server lagi. Server menerima game yang belum ia kenal, asal mengikuti aturan di [HADIAH.md](HADIAH.md).

## Langkahnya

1. Buka https://raw.githubusercontent.com/supishironeko/supis-game/main/backend/Code.gs lalu salin semuanya (Ctrl+A, Ctrl+C).
2. Buka proyek Apps Script, hapus isi `Code.gs`, tempel (Ctrl+V), simpan (Ctrl+S).
3. **Deploy** > **Manage deployments** > ikon pensil > **Version: New version** > **Deploy**. Jangan membuat deployment baru, supaya alamatnya tetap.
4. Buka alamat `/exec` di browser. Daftar `features` harus memuat `hadiah` dan `gamebaru`.
5. Di situs, buka Akun lalu tekan **Perbarui**. Lakukan di setiap perangkat yang pernah dipakai bermain.
