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
     modes           : nama mode untuk riwayat, selain easy, medium, dan hard
     gold            : { per, max } = 1 gold tiap `per` poin, paling banyak `max` per ronde,
                       atau { win: { [mode]: gold } } untuk ronde yang menang
     skins           : yang pertama gratis. Semua skin berbayar punya efek, dan efeknya hanya hiasan
     gold dan skins disalin di backend/Code.gs. Ubah keduanya bersamaan, dan jangan menurunkan gold
     karena saldo pemain dihitung ulang dari riwayatnya. */
  Supis.games = [
    {
      id: 'benteng-prisma',
      title: 'Benteng Prisma',
      tagline: 'Pecahkan kaca kristal, tangkap power-up, dan taklukkan 20 benteng neon.',
      levels: 20,
      scores: [{ key: 'benteng-prisma', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 220, max: 35 },
      skins: [
        { id: 'neon', name: 'Prisma Neon', price: 0, effect: '' },
        { id: 'sakura', name: 'Kaca Sakura', price: 100, effect: 'Kelopak melayang dan jejak merah muda' },
        { id: 'petir', name: 'Palang Petir', price: 150, effect: 'Busur listrik dan bola halilintar' },
        { id: 'surya', name: 'Cakram Emas', price: 250, effect: 'Perisai emas berkilau dan ledakan komet' },
      ],
    },
    {
      id: 'menara-gema',
      title: 'Menara Gema',
      tagline: 'Bangun menara sihir dan tahan serbuan monster di 15 peta rimba.',
      levels: 15,
      scores: [{ key: 'menara-gema', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 150, max: 35 },
      skins: [
        { id: 'rimba', name: 'Penjaga Rimba', price: 0, effect: '' },
        { id: 'lampion', name: 'Lampion Senja', price: 100, effect: 'Cahaya hangat dan percikan bara lampion' },
        { id: 'kristal', name: 'Menara Kristal', price: 150, effect: 'Kilau prisma dan jejak berlian' },
        { id: 'kerajaan', name: 'Benteng Kerajaan', price: 250, effect: 'Kubah emas dan hujan mahkota bintang' },
      ],
    },
    {
      id: 'laga-pantul',
      title: 'Laga Pantul',
      tagline: 'Bidik sudut pantulan, gandakan bola, dan runtuhkan 20 ruang kuil.',
      levels: 20,
      scores: [{ key: 'laga-pantul', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 200, max: 35 },
      skins: [
        { id: 'giok', name: 'Bola Giok', price: 0, effect: '' },
        { id: 'tembaga', name: 'Tembaga Kuno', price: 100, effect: 'Jejak percikan tembaga dan kilau emas' },
        { id: 'pasir', name: 'Badai Gurun', price: 150, effect: 'Pusaran pasir berkilau saat memantul' },
        { id: 'fajar', name: 'Permata Fajar', price: 250, effect: 'Cincin cahaya pelangi dan ledakan kristal' },
      ],
    },
    {
      id: 'kilat-kartu',
      title: 'Kilat Kartu',
      tagline: 'Cocokkan kartu simbol, jinakkan bom & gembok di 20 tantangan kilat.',
      levels: 20,
      scores: [{ key: 'kilat-kartu', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 160, max: 30 },
      skins: [
        { id: 'kertas', name: 'Kertas Lipat', price: 0, effect: '' },
        { id: 'stempel', name: 'Stempel Merah', price: 100, effect: 'Cap emas dan percikan tinta saat cocok' },
        { id: 'lentera', name: 'Malam Lentera', price: 150, effect: 'Bingkai berkilau dan kunang-kunang hangat' },
        { id: 'sutera', name: 'Sutera Ningrat', price: 250, effect: 'Pola emas mengkilap dan hujan kelopak' },
      ],
    },
    {
      id: 'lompat-awan',
      title: 'Lompat Awan',
      tagline: 'Lompati awan, aktifkan roket udara, dan taklukkan 20 puncak langit.',
      levels: 20,
      scores: [{ key: 'lompat-awan', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 180, max: 35 },
      skins: [
        { id: 'awan', name: 'Piko Awan', price: 0, effect: '' },
        { id: 'rubah', name: 'Rubah Senja', price: 100, effect: 'Ekor berapi lembut dan jejak daun gugur' },
        { id: 'bintang', name: 'Roh Bintang', price: 150, effect: 'Mahkota sabit dan debu galaksi' },
        { id: 'naga', name: 'Naga Langit', price: 250, effect: 'Sayap awan emas dan percikan petir pelangi' },
      ],
    },
    {
      id: 'orbit-rona',
      title: 'Orbit Rona',
      tagline: 'Bidik bola sewarna dan putus rantainya di 50 lintasan.',
      levels: 50,
      scores: [{ key: 'orbit-rona', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 180, max: 30 },
      skins: [
        { id: 'prisma', name: 'Prisma', price: 0, effect: '' },
        { id: 'surya', name: 'Sayap Surya', price: 100, effect: 'Sayap emas dan bara matahari' },
        { id: 'aurora', name: 'Aurora', price: 150, effect: 'Pita cahaya dan serpihan es' },
        { id: 'kosmos', name: 'Mata Kosmos', price: 250, effect: 'Cincin orbit dan gugus bintang' },
      ],
    },
    {
      id: 'raja-palung',
      title: 'Raja Palung',
      tagline: 'Buru ikan kecil, hindari pemangsa, lalu tumbuh jadi monster laut.',
      scores: [{ key: 'raja-palung', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 120, max: 60 },
      skins: [
        { id: 'karang', name: 'Sirip Karang', price: 0, effect: '' },
        { id: 'bara', name: 'Hiu Bara', price: 100, effect: 'Ekor berpijar dan jejak percikan api' },
        { id: 'ubur', name: 'Pari Aurora', price: 150, effect: 'Sirip tembus cahaya dan pita neon bergelombang' },
        { id: 'naga', name: 'Naga Samudra', price: 250, effect: 'Tanduk emas, kumis panjang, dan sisik berkilau' },
      ],
    },
    {
      id: 'embun-langit',
      title: 'Embun Langit',
      tagline: 'Putuskan tali dan ayunkan embun ke bunga di 24 taman.',
      levels: 24,
      scores: [{ key: 'embun-langit', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 100, max: 9 },
      skins: [
        { id: 'pagi', name: 'Pagi', price: 0, effect: '' },
        { id: 'senja', name: 'Madu Senja', price: 100, effect: 'Jejak kelopak dan kilau madu' },
        { id: 'bulan', name: 'Rembulan', price: 150, effect: 'Bulan sabit dan debu bintang' },
        { id: 'pelangi', name: 'Pelangi', price: 250, effect: 'Pita tujuh warna dan percikan prisma' },
      ],
    },
    {
      id: 'snake',
      title: 'Snake',
      tagline: 'Makan, memanjang, jangan tabrak diri sendiri.',
      scores: [{ key: 'snake', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 20, max: 60 },
      skins: [
        { id: 'kebun', name: 'Ular Kebun', price: 0, effect: '' },
        { id: 'lava', name: 'Ular Lava', price: 100, effect: 'Bara berjatuhan dari ekornya' },
        { id: 'bintang', name: 'Ular Bintang', price: 150, effect: 'Jejak bintang dan badan yang berkelip' },
        { id: 'naga', name: 'Naga Emas', price: 250, effect: 'Bertanduk, bersisik emas, dan menyembur api saat makan' },
      ],
    },
    {
      id: 'tictactoe',
      title: 'Tic Tac Toe',
      tagline: 'Tiga sejajar lawan komputer atau teman di sebelahmu.',
      scores: [{ key: 'tictactoe', label: 'Menang beruntun', order: 'high', format: 'number' }],
      gold: { win: { easy: 1, medium: 2, hard: 5 } },
    },
    {
      id: 'space-shooter',
      title: 'Space Shooter',
      tagline: 'Tahan gelombang musuh dengan tiga nyawa.',
      scores: [{ key: 'space-shooter', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 150, max: 60 },
      skins: [
        { id: 'perintis', name: 'Perintis', price: 0, effect: '' },
        { id: 'komet', name: 'Komet', price: 100, effect: 'Ekor komet panjang dan peluru es' },
        { id: 'kumbang', name: 'Kumbang Baja', price: 150, effect: 'Sayap mengepak dan peluru petir' },
        { id: 'garuda', name: 'Garuda', price: 250, effect: 'Sayap emas berapi dan ledakan kembang api' },
      ],
    },
    {
      id: 'flappy-bird',
      title: 'Flappy Bird Clone',
      tagline: 'Satu tombol, banyak pipa, refleks yang menentukan.',
      scores: [{ key: 'flappy-bird', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 1, max: 60 },
      skins: [
        { id: 'layang', name: 'Burung Layang', price: 0, effect: '' },
        { id: 'api', name: 'Burung Api', price: 100, effect: 'Bulu api tertinggal tiap kepakan' },
        { id: 'hantu', name: 'Burung Hantu Malam', price: 150, effect: 'Debu bulan dan mata yang menyala' },
        { id: 'cendrawasih', name: 'Cendrawasih', price: 250, effect: 'Ekor panjang yang berkibar dan menebar bunga' },
      ],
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
      gold: { win: { easy: 10, medium: 20, hard: 35 } },
    },
    {
      id: 'block-puzzle',
      title: 'Block Puzzle',
      tagline: 'Susun balok, penuhi baris atau kolom, jangan sampai kehabisan ruang.',
      scores: [{ key: 'block-puzzle', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 30, max: 60 },
      skins: [
        { id: 'tegel', name: 'Ubin Tegel', price: 0, effect: '' },
        { id: 'permen', name: 'Permen', price: 100, effect: 'Meletup jadi butiran gula saat hilang' },
        { id: 'batik', name: 'Batik Emas', price: 150, effect: 'Garis emas menyapu saat baris hilang' },
        { id: 'kristal', name: 'Kristal', price: 250, effect: 'Berkilau, lalu pecah berkeping-keping' },
      ],
    },
    {
      id: 'mini-racing',
      title: 'Mini Racing',
      tagline: 'Pilih mobil atau motor, simpan nitro untuk saat yang tepat.',
      scores: [{ key: 'mini-racing', label: 'Rekor', order: 'high', format: 'number' }],
      modes: { car: 'Mobil', bike: 'Motor' },
      gold: { per: 250, max: 60 },
      skins: [
        { id: 'harian', name: 'Harian', price: 0, effect: '' },
        { id: 'api', name: 'Lidah Api', price: 100, effect: 'Jejak api di aspal saat melaju kencang' },
        { id: 'ombak', name: 'Ombak', price: 150, effect: 'Cipratan air dan nitro berbusa' },
        { id: 'juara', name: 'Juara Malam', price: 250, effect: 'Lampu berjalan dan nitro pelangi' },
      ],
    },
    {
      id: 'endless-runner',
      title: 'Endless Runner',
      tagline: 'Lari di tiga jalur, lompat, meluncur, dan kumpulkan koin.',
      scores: [{ key: 'endless-runner', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 90, max: 60 },
      skins: [
        { id: 'kurir', name: 'Raka si Kurir', price: 0, effect: '' },
        { id: 'astronot', name: 'Raka Astronot', price: 100, effect: 'Roket kecil di punggung dan jejak bintang' },
        { id: 'ninja', name: 'Raka Ninja', price: 150, effect: 'Bayangan ganda dan kepulan asap' },
        { id: 'gatotkaca', name: 'Raka Gatotkaca', price: 250, effect: 'Jubah berkibar dan petir saat melompat' },
      ],
    },
    {
      id: 'fruit-merge',
      title: 'Fruit Merge',
      tagline: 'Jatuhkan buah, gabungkan yang sama, sampai jadi durian raksasa.',
      scores: [{ key: 'fruit-merge', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 100, max: 60 },
      skins: [
        { id: 'pasar', name: 'Buah Pasar', price: 0, effect: '' },
        { id: 'jeli', name: 'Jeli', price: 100, effect: 'Kenyal dan memercik saat bergabung' },
        { id: 'planet', name: 'Tata Surya', price: 150, effect: 'Cincin planet berputar dan ledakan bintang' },
        { id: 'mahkota', name: 'Buah Kerajaan', price: 250, effect: 'Berlapis emas dengan hujan permata' },
      ],
    },
    {
      id: 'tower-stack',
      title: 'Tower Stack',
      tagline: 'Satu ketukan per lantai. Makin pas, makin tinggi menaranya.',
      scores: [{ key: 'tower-stack', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 5, max: 60 },
      skins: [
        { id: 'rumah', name: 'Rumah Susun', price: 0, effect: '' },
        { id: 'kue', name: 'Kue Lapis', price: 100, effect: 'Krim meleleh dan taburan gula' },
        { id: 'es', name: 'Istana Es', price: 150, effect: 'Butiran salju dan retakan kristal' },
        { id: 'candi', name: 'Candi Emas', price: 250, effect: 'Ukiran menyala dan lampion terbang' },
      ],
    },
  ];
})();
