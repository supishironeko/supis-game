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
     draft           : belum dirilis. Tidak tampil di mana pun, kecuali halaman gamenya sendiri dibuka langsung
     gold dan skins disalin di backend/Code.gs. Ubah keduanya bersamaan, dan jangan menurunkan gold
     karena saldo pemain dihitung ulang dari riwayatnya. */
  Supis.games = [
    {
      id: 'dek-naga',
      title: 'Dek Naga',
      tagline: 'Susun kartu, rangkai kombo, dan taklukkan 50 penjaga naga.',
      draft: true, // rilis v10
      levels: 50,
      scores: [{ key: 'dek-naga', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 200, max: 35 },
      skins: [
        { id: 'dasar', name: 'Dek Perunggu', price: 0, effect: '' },
        { id: 'perak', name: 'Dek Giok', price: 100, effect: 'Bingkai giok dan kabut hijau' },
        { id: 'safir', name: 'Dek Badai', price: 150, effect: 'Kilat biru di tiap kombo' },
        { id: 'mahkota', name: 'Dek Mahkota', price: 250, effect: 'Naga emas melingkari kartu' },
      ],
    },
    {
      id: 'lereng-neon',
      title: 'Lereng Neon',
      tagline: 'Bola 3D meluncur di lereng cahaya. Seberapa jauh kamu bertahan?',
      draft: true, // rilis v10
      scores: [{ key: 'lereng-neon', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 120, max: 60 },
      skins: [
        { id: 'dasar', name: 'Bola Perak', price: 0, effect: '' },
        { id: 'perak', name: 'Bola Magma', price: 100, effect: 'Retakan lava dan jejak bara' },
        { id: 'safir', name: 'Bola Aurora', price: 150, effect: 'Pita cahaya kutub di belakang bola' },
        { id: 'mahkota', name: 'Bola Mahkota', price: 250, effect: 'Emas berputar dengan debu bintang' },
      ],
    },
    {
      id: 'boling-kilau',
      title: 'Boling Kilau',
      tagline: 'Boling 3D di 50 arena, dari aula neon sampai stasiun bintang.',
      draft: true, // rilis v10
      levels: 50,
      scores: [{ key: 'boling-kilau', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 120, max: 35 },
      skins: [
        { id: 'dasar', name: 'Bola Klasik', price: 0, effect: '' },
        { id: 'perak', name: 'Bola Rubi', price: 100, effect: 'Kilau merah dan percikan saat strike' },
        { id: 'safir', name: 'Bola Samudra', price: 150, effect: 'Air berputar di dalam bola kaca' },
        { id: 'mahkota', name: 'Bola Galaksi', price: 250, effect: 'Nebula hidup dan ledakan bintang' },
      ],
    },
    {
      id: 'tebas-buah',
      title: 'Tebas Buah',
      tagline: 'Tebas buah yang beterbangan, kejar kombo, jauhi bom.',
      draft: true, // rilis v10
      scores: [{ key: 'tebas-buah', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 120, max: 60 },
      skins: [
        { id: 'dasar', name: 'Bilah Baja', price: 0, effect: '' },
        { id: 'perak', name: 'Bilah Sakura', price: 100, effect: 'Jejak kelopak merah muda' },
        { id: 'safir', name: 'Bilah Petir', price: 150, effect: 'Kilat menyambar di tiap tebasan' },
        { id: 'mahkota', name: 'Bilah Naga', price: 250, effect: 'Api emas berbentuk naga' },
      ],
    },
    {
      id: 'juragan-warung',
      title: 'Juragan Warung',
      tagline: 'Dari gerobak kecil jadi kerajaan kuliner dalam 50 hari.',
      draft: true, // rilis v10
      levels: 50,
      scores: [{ key: 'juragan-warung', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 200, max: 35 },
      skins: [
        { id: 'dasar', name: 'Warung Kayu', price: 0, effect: '' },
        { id: 'perak', name: 'Warung Neon', price: 100, effect: 'Papan nama neon dan lampu warna-warni' },
        { id: 'safir', name: 'Warung Bali', price: 150, effect: 'Gapura, payung, dan bunga kamboja' },
        { id: 'mahkota', name: 'Istana Rasa', price: 250, effect: 'Marmer, emas, dan lampu kristal' },
      ],
    },
    {
      id: 'ludo-raja',
      title: 'Ludo Raja',
      tagline: 'Lempar dadu, kejar lawan, dan pulangkan empat bidakmu.',
      draft: true, // rilis v10
      levels: 50,
      scores: [{ key: 'ludo-raja', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 150, max: 35 },
      skins: [
        { id: 'dasar', name: 'Bidak Kayu', price: 0, effect: '' },
        { id: 'perak', name: 'Bidak Permata', price: 100, effect: 'Bidak kristal yang memantulkan cahaya' },
        { id: 'safir', name: 'Bidak Wayang', price: 150, effect: 'Siluet wayang dan ukiran emas' },
        { id: 'mahkota', name: 'Bidak Kerajaan', price: 250, effect: 'Mahkota, jubah, dan dadu emas' },
      ],
    },
    {
      id: 'catur-raja',
      title: 'Catur Raja',
      tagline: 'Catur lawan komputer, dari pemula sampai grandmaster, di 50 tantangan.',
      draft: true, // rilis v11
      levels: 50,
      scores: [{ key: 'catur-raja', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 150, max: 35 },
      skins: [
        { id: 'dasar', name: 'Bidak Klasik', price: 0, effect: '' },
        { id: 'perak', name: 'Bidak Es', price: 100, effect: 'Bidak beku dengan napas dingin' },
        { id: 'safir', name: 'Bidak Majapahit', price: 150, effect: 'Ukiran candi dan emas tua' },
        { id: 'mahkota', name: 'Bidak Naga', price: 250, effect: 'Raja naga dan papan obsidian' },
      ],
    },
    {
      id: 'biliar-malam',
      title: 'Biliar Malam',
      tagline: 'Biliar dengan pantulan halus di 50 meja klub malam.',
      draft: true, // rilis v11
      levels: 50,
      scores: [{ key: 'biliar-malam', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 150, max: 35 },
      skins: [
        { id: 'dasar', name: 'Meja Hijau', price: 0, effect: '' },
        { id: 'perak', name: 'Meja Rubi', price: 100, effect: 'Kain merah dan lampu gantung hangat' },
        { id: 'safir', name: 'Meja Neon', price: 150, effect: 'Bola menyala dan garis cahaya' },
        { id: 'mahkota', name: 'Meja Istana', price: 250, effect: 'Bingkai emas dan bola marmer' },
      ],
    },
    {
      id: 'pinball-galaksi',
      title: 'Pinball Galaksi',
      tagline: 'Pinball kosmik penuh lampu, multiball, dan jackpot.',
      draft: true, // rilis v11
      scores: [{ key: 'pinball-galaksi', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 2500, max: 60 },
      skins: [
        { id: 'dasar', name: 'Meja Orion', price: 0, effect: '' },
        { id: 'perak', name: 'Meja Mars', price: 100, effect: 'Badai merah dan percikan bara' },
        { id: 'safir', name: 'Meja Aurora', price: 150, effect: 'Bumper berpendar warna kutub' },
        { id: 'mahkota', name: 'Meja Supernova', price: 250, effect: 'Ledakan bintang di tiap jackpot' },
      ],
    },
    {
      id: 'adu-penalti',
      title: 'Adu Penalti',
      tagline: 'Adu penalti 3D. Tendang, tepis, dan angkat piala di 50 laga.',
      draft: true, // rilis v11
      levels: 50,
      scores: [{ key: 'adu-penalti', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 120, max: 35 },
      skins: [
        { id: 'dasar', name: 'Bola Klasik', price: 0, effect: '' },
        { id: 'perak', name: 'Bola Api', price: 100, effect: 'Jejak api di tiap tendangan' },
        { id: 'safir', name: 'Bola Es', price: 150, effect: 'Kristal salju dan gawang membeku' },
        { id: 'mahkota', name: 'Bola Juara', price: 250, effect: 'Emas berkilau dan konfeti piala' },
      ],
    },
    {
      id: 'tebak-kata',
      title: 'Tebak Kata',
      tagline: 'Tebak kata Indonesia dalam enam kali coba. Ada kata baru tiap hari.',
      draft: true, // rilis v11
      levels: 50,
      scores: [{ key: 'tebak-kata', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 100, max: 35 },
      skins: [
        { id: 'dasar', name: 'Ubin Kertas', price: 0, effect: '' },
        { id: 'perak', name: 'Ubin Batik', price: 100, effect: 'Motif batik muncul saat ubin dibalik' },
        { id: 'safir', name: 'Ubin Neon', price: 150, effect: 'Huruf menyala di kota malam' },
        { id: 'mahkota', name: 'Ubin Emas', price: 250, effect: 'Ubin emas dengan kilau berlian' },
      ],
    },
    {
      id: 'congklak-emas',
      title: 'Congklak Emas',
      tagline: 'Congklak tradisional lawan 50 jagoan dari seluruh Nusantara.',
      draft: true, // rilis v12
      levels: 50,
      scores: [{ key: 'congklak-emas', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 120, max: 35 },
      skins: [
        { id: 'dasar', name: 'Papan Jati', price: 0, effect: '' },
        { id: 'perak', name: 'Papan Laut', price: 100, effect: 'Biji kerang dan riak air' },
        { id: 'safir', name: 'Papan Songket', price: 150, effect: 'Tenunan emas dan benang berkilau' },
        { id: 'mahkota', name: 'Papan Naga', price: 250, effect: 'Ukiran naga dan biji permata' },
      ],
    },
    {
      id: 'layang-raja',
      title: 'Layang Raja',
      tagline: 'Adu layangan di langit sore. Tarik, ulur, dan putuskan benang lawan.',
      draft: true, // rilis v12
      levels: 50,
      scores: [{ key: 'layang-raja', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 120, max: 35 },
      skins: [
        { id: 'dasar', name: 'Layang Kertas', price: 0, effect: '' },
        { id: 'perak', name: 'Layang Merak', price: 100, effect: 'Ekor bulu merak yang melambai' },
        { id: 'safir', name: 'Layang Halilintar', price: 150, effect: 'Benang bermuatan listrik' },
        { id: 'mahkota', name: 'Layang Naga', price: 250, effect: 'Naga panjang meliuk di langit' },
      ],
    },
    {
      id: 'balap-langit',
      title: 'Balap Langit',
      tagline: 'Balap 3D di lintasan awan dengan drift, turbo, dan 50 lomba.',
      draft: true, // rilis v12
      levels: 50,
      scores: [{ key: 'balap-langit', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 150, max: 35 },
      skins: [
        { id: 'dasar', name: 'Mobil Kilat', price: 0, effect: '' },
        { id: 'perak', name: 'Mobil Ombak', price: 100, effect: 'Jejak air dan bodi berkilau biru' },
        { id: 'safir', name: 'Mobil Siber', price: 150, effect: 'Garis neon dan api ungu' },
        { id: 'mahkota', name: 'Mobil Mahkota', price: 250, effect: 'Bodi emas dan sayap cahaya' },
      ],
    },
    {
      id: 'petualang-gua',
      title: 'Petualang Gua',
      tagline: 'Lompat, panjat, dan rebut harta di 50 gua penuh jebakan.',
      draft: true, // rilis v12
      levels: 50,
      scores: [{ key: 'petualang-gua', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 150, max: 35 },
      skins: [
        { id: 'dasar', name: 'Penjelajah', price: 0, effect: '' },
        { id: 'perak', name: 'Ninja Bayangan', price: 100, effect: 'Bayangan yang tertinggal saat melompat' },
        { id: 'safir', name: 'Robot Kuno', price: 150, effect: 'Mata menyala dan jejak listrik' },
        { id: 'mahkota', name: 'Pangeran Naga', price: 250, effect: 'Jubah emas dan sayap api' },
      ],
    },
    {
      id: 'gabung-mahkota',
      title: 'Gabung Mahkota',
      tagline: 'Geser dan gabungkan permata sampai jadi mahkota raja.',
      draft: true, // rilis v12
      scores: [{ key: 'gabung-mahkota', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 150, max: 60 },
      skins: [
        { id: 'dasar', name: 'Permata Desa', price: 0, effect: '' },
        { id: 'perak', name: 'Permata Laut', price: 100, effect: 'Mutiara, buih, dan cahaya air' },
        { id: 'safir', name: 'Permata Malam', price: 150, effect: 'Bulan, bintang, dan kabut ungu' },
        { id: 'mahkota', name: 'Permata Kaisar', price: 250, effect: 'Kilau emas di tiap gabungan' },
      ],
    },
    {
      id: 'tambang-kilau',
      title: 'Tambang Kilau',
      tagline: 'Ayunkan capit, tarik emas & kristal, dan taklukkan 50 lorong tambang.',
      levels: 50,
      scores: [{ key: 'tambang-kilau', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 220, max: 35 },
      skins: [
        { id: 'perunggu', name: 'Capit Perunggu', price: 0, effect: '' },
        { id: 'magma', name: 'Capit Magma', price: 100, effect: 'Rantai berpijar dan percikan bara' },
        { id: 'berlian', name: 'Capit Berlian', price: 150, effect: 'Sinar kristal biru dan jejak kilau' },
        { id: 'naga', name: 'Capit Naga Emas', price: 250, effect: 'Cakar naga emas dan ledakan koin' },
      ],
    },
    {
      id: 'pusaran-permata',
      title: 'Pusaran Permata',
      tagline: 'Tukar permata, picu ledakan berantai, dan tuntaskan 50 ruang bazar.',
      levels: 50,
      scores: [{ key: 'pusaran-permata', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 250, max: 35 },
      skins: [
        { id: 'bazar', name: 'Permata Bazar', price: 0, effect: '' },
        { id: 'es', name: 'Kristal Salju', price: 100, effect: 'Kilau salju dan serpihan es saat pecah' },
        { id: 'api', name: 'Delima Bara', price: 150, effect: 'Pijar api dan cincin ledakan hangat' },
        { id: 'galaksi', name: 'Bintang Galaksi', price: 250, effect: 'Kabut nebula dan hujan bintang' },
      ],
    },
    {
      id: 'gelembung-sihir',
      title: 'Gelembung Sihir',
      tagline: 'Bidik ramuan sewarna, runtuhkan gugus gelembung di 50 ruang alkimia.',
      levels: 50,
      scores: [{ key: 'gelembung-sihir', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 220, max: 35 },
      skins: [
        { id: 'alkimia', name: 'Meriam Alkimia', price: 0, effect: '' },
        { id: 'kupu', name: 'Sayap Kupu', price: 100, effect: 'Kelopak cahaya dan jejak kupu-kupu' },
        { id: 'es', name: 'Kristal Embun', price: 150, effect: 'Cincin beku dan serpihan salju' },
        { id: 'surya', name: 'Kuali Emas', price: 250, effect: 'Aura surya dan letupan bintang emas' },
      ],
    },
    {
      id: 'panah-angin',
      title: 'Panah Angin',
      tagline: 'Tarik busur, baca arah angin, dan bidik sasaran di 50 ujian panahan.',
      levels: 50,
      scores: [{ key: 'panah-angin', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 150, max: 35 },
      skins: [
        { id: 'bambu', name: 'Busur Bambu', price: 0, effect: '' },
        { id: 'daun', name: 'Panah Senja', price: 100, effect: 'Jejak daun maple gugur' },
        { id: 'petir', name: 'Busur Halilintar', price: 150, effect: 'Kilatan listrik di ujung panah' },
        { id: 'phoenix', name: 'Busur Api Emas', price: 250, effect: 'Bulu api emas dan ledakan bara' },
      ],
    },
    {
      id: 'koki-kilat',
      title: 'Koki Kilat',
      tagline: 'Racik pesanan pasar malam dengan cepat dan taklukkan 50 giliran sibuk.',
      levels: 50,
      scores: [{ key: 'koki-kilat', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 140, max: 35 },
      skins: [
        { id: 'warung', name: 'Warung Klasik', price: 0, effect: '' },
        { id: 'neon', name: 'Dapur Neon', price: 100, effect: 'Piring bercahaya dan percikan neon' },
        { id: 'keraton', name: 'Dapur Keraton', price: 150, effect: 'Piring batik emas dan kilau rempah' },
        { id: 'bintang', name: 'Koki Bintang Lima', price: 250, effect: 'Tudung emas dan hujan bintang rasa' },
      ],
    },
    {
      id: 'taktik-ranjau',
      title: 'Taktik Ranjau',
      tagline: 'Pindai peta sonar, tandai ranjau, dan bersihkan 50 sektor samudra.',
      levels: 50,
      scores: [{ key: 'taktik-ranjau', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 140, max: 30 },
      skins: [
        { id: 'sonar', name: 'Sonar Laut', price: 0, effect: '' },
        { id: 'kertas', name: 'Peta Kuno', price: 100, effect: 'Kompas emas dan percikan tinta peta' },
        { id: 'cyber', name: 'Grid Siber', price: 150, effect: 'Pemindai neon hijau dan riak digital' },
        { id: 'emas', name: 'Ekspedisi Emas', price: 250, effect: 'Bendera mahkota emas dan kilau permata' },
      ],
    },
    {
      id: 'labirin-cahaya',
      title: 'Labirin Cahaya',
      tagline: 'Kumpulkan butir cahaya, hindari penjaga, dan kuasai 50 labirin neon.',
      levels: 50,
      scores: [{ key: 'labirin-cahaya', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 180, max: 35 },
      skins: [
        { id: 'lentera', name: 'Roh Lentera', price: 0, effect: '' },
        { id: 'api', name: 'Api Biru', price: 100, effect: 'Ekor api biru dan percikan cahaya' },
        { id: 'prisma', name: 'Bintang Prisma', price: 150, effect: 'Jejak pelangi dan denyut kristal' },
        { id: 'naga', name: 'Naga Bayangan', price: 250, effect: 'Aura emas gelap dan sambaran petir' },
      ],
    },
    {
      id: 'golf-mini',
      title: 'Golf Mini',
      tagline: 'Tarik, pantulkan di dinding pulau tropis, dan selesaikan 50 lubang.',
      levels: 50,
      scores: [{ key: 'golf-mini', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 140, max: 30 },
      skins: [
        { id: 'putih', name: 'Bola Klasik', price: 0, effect: '' },
        { id: 'api', name: 'Bola Meteor', price: 100, effect: 'Jejak asap api saat meluncur kencang' },
        { id: 'pantai', name: 'Bola Pantai', price: 150, effect: 'Putaran warna cerah dan cipratan air' },
        { id: 'emas', name: 'Bola Emas Juara', price: 250, effect: 'Kilau emas dan hujan konfeti' },
      ],
    },
    {
      id: 'jatuh-warna',
      title: 'Jatuh Warna',
      tagline: 'Susun balok jatuh, pecahkan batu permata, dan selesaikan 50 misi.',
      levels: 50,
      scores: [{ key: 'jatuh-warna', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 220, max: 35 },
      skins: [
        { id: 'akrilik', name: 'Balok Akrilik', price: 0, effect: '' },
        { id: 'neon', name: 'Kawat Neon', price: 100, effect: 'Tepi bercahaya dan percikan listrik' },
        { id: 'kayu', name: 'Balok Kayu', price: 150, effect: 'Serat kayu hangat dan serbuk emas' },
        { id: 'berlian', name: 'Berlian Langit', price: 250, effect: 'Kilau faset dan pecahan pelangi' },
      ],
    },
    {
      id: 'serbu-bintang',
      title: 'Serbu Bintang',
      tagline: 'Bertahan di arena 360°, naik level, pilih upgrade, dan kalahkan 50 sektor bos.',
      levels: 50,
      scores: [{ key: 'serbu-bintang', label: 'Rekor', order: 'high', format: 'number' }],
      gold: { per: 200, max: 35 },
      skins: [
        { id: 'perintis', name: 'Mecha Perintis', price: 0, effect: '' },
        { id: 'samurai', name: 'Mecha Samurai', price: 100, effect: 'Tebasan merah dan kelopak api' },
        { id: 'listrik', name: 'Mecha Volt', price: 150, effect: 'Aura petir biru dan percikan statis' },
        { id: 'kaisar', name: 'Mecha Kaisar Emas', price: 250, effect: 'Sayap cahaya emas dan ledakan supernova' },
      ],
    },
    {
      id: 'benteng-prisma',
      title: 'Benteng Prisma',
      tagline: 'Pecahkan kaca kristal, tangkap power-up, dan taklukkan 50 benteng neon.',
      levels: 50,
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
      tagline: 'Bangun menara sihir dan tahan serbuan monster di 50 peta rimba.',
      levels: 50,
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
      tagline: 'Bidik sudut pantulan, gandakan bola, dan runtuhkan 50 ruang kuil.',
      levels: 50,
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
      tagline: 'Cocokkan kartu simbol, jinakkan bom & gembok di 50 tantangan kilat.',
      levels: 50,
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
      tagline: 'Lompati awan, aktifkan roket udara, dan taklukkan 50 puncak langit.',
      levels: 50,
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
      tagline: 'Putuskan tali dan ayunkan embun ke bunga di 50 taman.',
      levels: 50,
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

  Supis.allGames = Supis.games;
  Supis.games = Supis.games.filter((game) => !game.draft || (typeof location === 'object' && location.pathname.endsWith('/games/' + game.id + '.html')));
})();
