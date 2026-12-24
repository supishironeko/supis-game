/* Daftar game: satu-satunya sumber data untuk homepage, navigasi, dan rekor.
   Menambah game baru: tambahkan satu entri di sini, lalu buat halaman dan skripnya. */
(function () {
  'use strict';

  const Supis = (window.Supis = window.Supis || {});

  /* Login dan riwayat lewat Google Sheet. Tempel URL Web App (/exec) di sini, lihat backend/SETUP.md.
     Selama kosong, situs berjalan dalam mode tamu dan riwayat hanya ada di browser. */
  Supis.config = {
    API_URL: 'https://script.google.com/macros/s/AKfycbxjXRVe7JxxkqiEufwKGybAqbXKLKxB8Ba07LNNFoGW8p4KHQvIFszzvKZL0PajG8rb0Q/exec',
    SESSION_DAYS: 30,
  };

  /* scores[].key    : kunci LocalStorage untuk rekor
     scores[].order  : 'high' = makin besar makin baik, 'low' = makin kecil makin baik
     scores[].format : 'number' atau 'time' (detik)
     modes           : nama mode untuk riwayat, selain easy, medium, dan hard */
  Supis.games = [
    {
      id: 'snake',
      title: 'Snake',
      tagline: 'Makan, memanjang, jangan tabrak diri sendiri.',
      scores: [{ key: 'snake', label: 'Rekor', order: 'high', format: 'number' }],
    },
    {
      id: 'tictactoe',
      title: 'Tic Tac Toe',
      tagline: 'Tiga sejajar lawan komputer atau teman di sebelahmu.',
      scores: [{ key: 'tictactoe', label: 'Menang beruntun', order: 'high', format: 'number' }],
    },
    {
      id: 'space-shooter',
      title: 'Space Shooter',
      tagline: 'Tahan gelombang musuh dengan tiga nyawa.',
      scores: [{ key: 'space-shooter', label: 'Rekor', order: 'high', format: 'number' }],
    },
    {
      id: 'flappy-bird',
      title: 'Flappy Bird Clone',
      tagline: 'Satu tombol, banyak pipa, refleks yang menentukan.',
      scores: [{ key: 'flappy-bird', label: 'Rekor', order: 'high', format: 'number' }],
    },
    {
      id: 'sudoku',
      title: 'Sudoku',
      tagline: 'Isi 81 kotak dengan logika, dari Easy sampai Hard.',
      scores: [
        { key: 'sudoku-easy', label: 'Easy', order: 'low', format: 'time' },
        { key: 'sudoku-medium', label: 'Medium', order: 'low', format: 'time' },
        { key: 'sudoku-hard', label: 'Hard', order: 'low', format: 'time' },
      ],
    },
    {
      id: 'block-puzzle',
      title: 'Block Puzzle',
      tagline: 'Susun balok, penuhi baris atau kolom, jangan sampai kehabisan ruang.',
      scores: [{ key: 'block-puzzle', label: 'Rekor', order: 'high', format: 'number' }],
    },
    {
      id: 'mini-racing',
      title: 'Mini Racing',
      tagline: 'Pilih mobil atau motor, simpan nitro untuk saat yang tepat.',
      scores: [{ key: 'mini-racing', label: 'Rekor', order: 'high', format: 'number' }],
      modes: { car: 'Mobil', bike: 'Motor' },
    },
    {
      id: 'endless-runner',
      title: 'Endless Runner',
      tagline: 'Lari di tiga jalur, lompat, meluncur, dan kumpulkan koin.',
      scores: [{ key: 'endless-runner', label: 'Rekor', order: 'high', format: 'number' }],
    },
  ];
})();
