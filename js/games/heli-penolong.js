/* Heli Penolong: helikopter penyelamat side-view, 50 misi dalam 5 tempat, tali winch, pemadam api, bensin & angin. */
(function () {
  'use strict';

  /* ---------- Konstanta Arena & Fisika ---------- */
  const W = 480;
  const H = 680;
  const HUD_H = 56;
  const SKY_TOP = 64;
  const GROUND_Y = 556;
  const DOCK_TOP = 584;
  const MAX_HP = 3;
  const CABIN_CAP = 3;

  const GRAVITY = 215;
  const THRUST_ACC = 545;
  const MAX_UP_SPEED = -232;
  const MAX_DOWN_SPEED = 178;
  const HORIZ_ACC = 580;
  const MAX_VX = 248;

  const CHAPTERS = [
    { id: 1, title: 'Banjir Desa', bossName: 'Banjir Bandang Jembatan', hasWater: true, weather: 'rain' },
    { id: 2, title: 'Hutan Terbakar', bossName: 'Kebakaran Menara Rimba', hasWater: false, weather: 'embers' },
    { id: 3, title: 'Gunung Salju', bossName: 'Longsor Puncak Es', hasWater: false, weather: 'snow' },
    { id: 4, title: 'Laut Badai', bossName: 'Kapal Bocor Badai', hasWater: true, weather: 'storm' },
    { id: 5, title: 'Kota Malam', bossName: 'Menara Api Metropolis', hasWater: false, weather: 'city' },
  ];

  /* ---------- Pembantu Matematika ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /* ---------- Pembuat 50 Misi Unik dalam 5 Tempat ---------- */
  const LEVEL_SPECS = [
    // BABAK 1: BANJIR DESA (Lv 1-10)
    { name: 'Atap Pertama', goal: 'Melayang di atas warga untuk mengait tali, lalu antar ke Landasan H.', worldW: 1120, time: 80, wind: 0, wRange: 0, civs: 2, fires: 0 },
    { name: 'Genteng Kampung', goal: 'Angkut tiga warga dari atap tergenang, bawa dua sekaligus untuk bonus kombo.', worldW: 1180, time: 84, wind: 4, wRange: 6, civs: 3, fires: 0 },
    { name: 'Lorong Kelapa', goal: 'Terbang mulus melewati atap tinggi dan isi penuh bensin di Landasan H.', worldW: 1240, time: 86, wind: 6, wRange: 8, civs: 3, fires: 0 },
    { name: 'Posko Jembatan', goal: 'Empat warga menunggu di atap kampung, manfaatkan kapasitas 3 kursi kabin.', worldW: 1300, time: 90, wind: 8, wRange: 10, civs: 4, fires: 0 },
    { name: 'Hujan Sore Desa', goal: 'Hujan mulai turun deras, jaga ketinggian dan bawa pulang semua warga.', worldW: 1340, time: 92, wind: 10, wRange: 12, civs: 4, fires: 0 },
    { name: 'Gardu Konslet', goal: 'Api pertama muncul di atap. Melayang di atas api dan semprot Air hingga padam.', worldW: 1280, time: 92, wind: 10, wRange: 12, civs: 2, fires: 1 },
    { name: 'Balai Desa Terkepung', goal: 'Padamkan api gardu dan evakuasi tiga warga sebelum bensin menipis.', worldW: 1360, time: 96, wind: 12, wRange: 14, civs: 3, fires: 1 },
    { name: 'Sungai Meluap', goal: 'Isi ulang tangki air dengan meluncur rendah di permukaan air atau di Landasan H.', worldW: 1420, time: 98, wind: 14, wRange: 16, civs: 3, fires: 2 },
    { name: 'Tanggul Barat', goal: 'Empat warga dan dua titik api di sepanjang tanggul desa yang terendam.', worldW: 1480, time: 102, wind: 16, wRange: 18, civs: 4, fires: 2 },
    { name: 'Banjir Bandang Jembatan', goal: 'BOS BABAK 1: Air banjir terus naik. Selamatkan 5 warga jembatan dan padamkan 2 gardu!', worldW: 1560, time: 112, wind: 18, wRange: 18, civs: 5, fires: 2, boss: true, risingWater: 1.15 },

    // BABAK 2: HUTAN TERBAKAR (Lv 11-20)
    { name: 'Asap Rimba Awal', goal: 'Masuki hutan pinus berasap. Padamkan dua titik api dan selamatkan penjaga rimba.', worldW: 1280, time: 92, wind: 16, wRange: 16, civs: 2, fires: 2 },
    { name: 'Menara Jaga Utara', goal: 'Pendaki terjebak di menara kayu tinggi, siram api di dekatnya lebih dulu.', worldW: 1340, time: 95, wind: 18, wRange: 18, civs: 3, fires: 2 },
    { name: 'Lembah Pinus Merah', goal: 'Bara api mulai menyebar di tiga titik, isi ulang air di Landasan H bila menipis.', worldW: 1400, time: 98, wind: 20, wRange: 20, civs: 3, fires: 3 },
    { name: 'Jalur Rimba Timur', goal: 'Empat petugas rimba terpisah jauh di antara menara, atur rute bensinmu.', worldW: 1460, time: 102, wind: 22, wRange: 20, civs: 4, fires: 2 },
    { name: 'Kabut Bara Senja', goal: 'Angin hutan mendorong lembut ke samping, tahan miring untuk hover stabil.', worldW: 1480, time: 104, wind: 24, wRange: 22, civs: 3, fires: 3 },
    { name: 'Pos Penjaga Selatan', goal: 'Tiga titik api besar mengapit pos kayu, padamkan cepat untuk skor tinggi.', worldW: 1520, time: 105, wind: 26, wRange: 24, civs: 4, fires: 3 },
    { name: 'Bukit Kayu Kering', goal: 'Empat warga dan tiga kobaran api tersebar melintasi lembah pinus.', worldW: 1560, time: 108, wind: 28, wRange: 24, civs: 4, fires: 3 },
    { name: 'Lingkar Api Rimba', goal: 'Empat titik api mengepung menara pengawas, padamkan sambil evakuasi.', worldW: 1600, time: 110, wind: 30, wRange: 26, civs: 4, fires: 4 },
    { name: 'Puncak Cemara Bara', goal: 'Persiapan terakhir sebelum misi bos, tuntaskan evakuasi lima warga rimba.', worldW: 1620, time: 112, wind: 32, wRange: 26, civs: 5, fires: 3 },
    { name: 'Kebakaran Menara Rimba', goal: 'BOS BABAK 2: Padamkan 3 kobaran raksasa menara rimba dan selamatkan 4 petugas!', worldW: 1660, time: 118, wind: 34, wRange: 28, civs: 4, fires: 3, boss: true },

    // BABAK 3: GUNUNG SALJU (Lv 21-30)
    { name: 'Lereng Salju Pertama', goal: 'Angin gunung mulai terasa kuat. Baca panah angin di HUD atas saat melayang.', worldW: 1320, time: 94, wind: 36, wRange: 28, civs: 3, fires: 0 },
    { name: 'Pondok Pendaki', goal: 'Tiga pendaki terjebak di pondok bersalju dan satu suar api perlu dipadamkan.', worldW: 1380, time: 98, wind: 40, wRange: 30, civs: 3, fires: 1 },
    { name: 'Tebing Angin Utara', goal: 'Hembusan angin gunung berubah arah berkala, jaga kemiringan tetap halus.', worldW: 1440, time: 100, wind: 44, wRange: 32, civs: 4, fires: 1 },
    { name: 'Celah Es Biru', goal: 'Dua suar darurat membakar pondok tebing, siram air lalu angkut pendaki.', worldW: 1480, time: 102, wind: 46, wRange: 34, civs: 3, fires: 2 },
    { name: 'Badai Salju Senja', goal: 'Empat pendaki menunggu di puncak tinggi, isi ulang bensin tepat waktu.', worldW: 1520, time: 105, wind: 50, wRange: 36, civs: 4, fires: 2 },
    { name: 'Stasiun Kabel Es', goal: 'Evakuasi empat pendaki di sekitar stasiun gantung dan padamkan dua api.', worldW: 1560, time: 108, wind: 52, wRange: 36, civs: 4, fires: 2 },
    { name: 'Punggung Puncak Putih', goal: 'Angin kencang bertiup melintasi tebing curam, antar tiga pendaki sekaligus.', worldW: 1600, time: 110, wind: 56, wRange: 38, civs: 5, fires: 2 },
    { name: 'Kabut Gletser', goal: 'Tiga kobaran suar di tengah salju dingin, jaga ketahanan helikoptermu.', worldW: 1620, time: 112, wind: 58, wRange: 40, civs: 4, fires: 3 },
    { name: 'Gerbang Puncak Es', goal: 'Lima pendaki terpisah di lima tebing salju sebelum misi puncak.', worldW: 1660, time: 114, wind: 60, wRange: 40, civs: 5, fires: 2 },
    { name: 'Longsor Puncak Es', goal: 'BOS BABAK 3: Angin kencang puncak es! Selamatkan 5 pendaki dan padamkan 2 suar besar!', worldW: 1700, time: 120, wind: 64, wRange: 42, civs: 5, fires: 2, boss: true },

    // BABAK 4: LAUT BADAI (Lv 31-40)
    { name: 'Ombak Badai Awal', goal: 'Terbang di atas samudra gelap, selamatkan nelayan dari perahu bergoyang.', worldW: 1360, time: 96, wind: 38, wRange: 30, civs: 3, fires: 1 },
    { name: 'Perahu Nelayan Timur', goal: 'Meluncur rendah di permukaan laut untuk mengisi air tanpa perlu jauh pulang.', worldW: 1420, time: 98, wind: 42, wRange: 32, civs: 3, fires: 2 },
    { name: 'Anjungan Laut Selatan', goal: 'Dua api dek menyala di anjungan minyak, padamkan dan bawa empat awak.', worldW: 1480, time: 102, wind: 44, wRange: 34, civs: 4, fires: 2 },
    { name: 'Kilat di Cakrawala', goal: 'Hujan badai dan ombak kencang mengguncang perahu, hover tenang di atas awak.', worldW: 1520, time: 104, wind: 48, wRange: 36, civs: 4, fires: 2 },
    { name: 'Kapal Tunda Terkepung', goal: 'Tiga titik api membakar geladak kapal tunda, padamkan sebelum merambat.', worldW: 1560, time: 108, wind: 50, wRange: 36, civs: 4, fires: 3 },
    { name: 'Karang Mercusuar', goal: 'Lima pelaut menunggu di perahu dan dermaga karang yang terombang-ambing.', worldW: 1600, time: 110, wind: 52, wRange: 38, civs: 5, fires: 2 },
    { name: 'Anjungan Badai Tengah', goal: 'Tiga titik api dan empat awak tersebar di dua anjungan laut tinggi.', worldW: 1640, time: 112, wind: 54, wRange: 38, civs: 4, fires: 3 },
    { name: 'Konvoi Laut Gelap', goal: 'Padamkan tiga kobaran di perahu konvoi dan evakuasi lima pelaut.', worldW: 1660, time: 114, wind: 56, wRange: 40, civs: 5, fires: 3 },
    { name: 'Pusaran Samudra', goal: 'Angin laut menderu kencang, tuntaskan penyelamatan empat awak dan empat api.', worldW: 1700, time: 116, wind: 58, wRange: 40, civs: 4, fires: 4 },
    { name: 'Kapal Bocor Badai', goal: 'BOS BABAK 4: Kapal raksasa terbakar di tengah ombak! Padamkan 3 dek dan angkut 5 awak!', worldW: 1740, time: 122, wind: 60, wRange: 42, civs: 5, fires: 3, boss: true },

    // BABAK 5: KOTA MALAM (Lv 41-50)
    { name: 'Langit Kota Malam', goal: 'Selamat datang di kota malam. Terbang di antara atap gedung pencakar langit.', worldW: 1420, time: 100, wind: 30, wRange: 26, civs: 3, fires: 2 },
    { name: 'Menara Lampu Sian', goal: 'Evakuasi empat warga dari atap bertingkat dan padamkan dua api gedung.', worldW: 1480, time: 104, wind: 34, wRange: 28, civs: 4, fires: 2 },
    { name: 'Lorong Pencakar Langit', goal: 'Celah antar gedung tinggi menuntut kendali halus agar tidak menyenggol dinding.', worldW: 1540, time: 106, wind: 36, wRange: 30, civs: 4, fires: 3 },
    { name: 'Distrik Pelabuhan Malam', goal: 'Lima warga menunggu di atap gedung selatan, kejar kombo antar tiga warga.', worldW: 1580, time: 110, wind: 38, wRange: 32, civs: 5, fires: 2 },
    { name: 'Jembatan Layang Cahaya', goal: 'Tiga kobaran api menyala di gedung perkantoran, atur persediaan air dan bensin.', worldW: 1620, time: 112, wind: 40, wRange: 32, civs: 4, fires: 3 },
    { name: 'Apartemen Bintang', goal: 'Lima warga dan tiga titik api di blok apartemen bertingkat malam hari.', worldW: 1660, time: 114, wind: 42, wRange: 34, civs: 5, fires: 3 },
    { name: 'Distrik Pusat Bisnis', goal: 'Empat titik api tersebar di gedung kembar, siram cepat dari atas.', worldW: 1680, time: 116, wind: 44, wRange: 34, civs: 4, fires: 4 },
    { name: 'Lampu Sorot Metropolis', goal: 'Lima warga terjebak di atap tinggi, padamkan tiga kobaran sebelum waktu habis.', worldW: 1720, time: 118, wind: 46, wRange: 36, civs: 5, fires: 3 },
    { name: 'Puncak Cakrawala', goal: 'Ujian terakhir sebelum menara bos: lima warga dan empat kobaran api kota.', worldW: 1740, time: 120, wind: 48, wRange: 36, civs: 5, fires: 4 },
    { name: 'Menara Api Metropolis', goal: 'BOS AKHIR BABAK 5: Padamkan 4 api besar menara kota dan selamatkan 6 warga!', worldW: 1780, time: 128, wind: 46, wRange: 36, civs: 6, fires: 4, boss: true },
  ];

  // PRNG deterministik khusus pembuatan tata letak level (agar selalu konsisten antar sesi)
  function layoutRng(seed) {
    let s = (seed * 2654435761) >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCampaign() {
    return LEVEL_SPECS.map((spec, idx) => {
      const level = idx + 1;
      const chapter = Math.floor(idx / 10) + 1;
      const chapInfo = CHAPTERS[chapter - 1];
      const rng = layoutRng(level * 97 + chapter * 31);
      const worldW = spec.worldW;
      const isBoss = Boolean(spec.boss);

      // Posisi Landasan H: selalu di kiri (atau tengah-kiri di level tertentu) & lapang
      const padW = 132;
      const padX = idx % 7 === 3 ? Math.round(worldW * 0.45 - padW / 2) : 64;
      const padY = chapter === 5 ? 430 : chapter === 3 ? 452 : 466;
      const pad = { x: padX, y: padY, w: padW, h: GROUND_Y - padY + 40 };

      // Bangun platform/bangunan di sepanjang dunia (tidak menimpa Landasan H)
      const platforms = [];
      const slotCount = Math.max(5, Math.min(9, spec.civs + spec.fires + 1));
      const marginL = 48;
      const marginR = 54;
      const usableW = worldW - marginL - marginR;

      for (let s = 0; s < slotCount; s++) {
        const cx = marginL + ((s + 0.5) / slotCount) * usableW + (rng() - 0.5) * 28;
        const pw = isBoss && s === Math.floor(slotCount * 0.65)
          ? 168
          : Math.round(92 + rng() * 44);
        const px = clamp(Math.round(cx - pw / 2), 36, worldW - pw - 36);

        // Lewati jika tumpang tindih dengan Landasan H (+ ruang bebas)
        if (px + pw > pad.x - 36 && px < pad.x + pad.w + 36) continue;
        // Lewati jika tumpang tindih terlalu rapat dengan platform sebelumnya
        if (platforms.some((pl) => px + pw > pl.x - 18 && px < pl.x + pl.w + 18)) continue;

        let py;
        if (chapter === 1) {
          py = isBoss ? Math.round(375 + (s % 2) * 32) : Math.round(410 + rng() * 64);
        } else if (chapter === 2) {
          py = Math.round(360 + rng() * 112);
        } else if (chapter === 3) {
          py = Math.round(325 + rng() * 130);
        } else if (chapter === 4) {
          py = isBoss && s >= slotCount - 3 ? Math.round(396 + (s % 2) * 22) : Math.round(418 + rng() * 68);
        } else {
          // Kota Malam: gedung bertingkat bervariasi ketinggiannya
          py = Math.round(305 + rng() * 155);
        }

        const kind = chapter === 1
          ? (isBoss ? 'bridge' : s % 3 === 0 ? 'boat' : 'house')
          : chapter === 2
            ? (py < 405 ? 'tower' : 'cabin')
            : chapter === 3
              ? (s % 2 === 0 ? 'cliff' : 'chalet')
              : chapter === 4
                ? (isBoss && pw > 130 ? 'ship' : s % 2 === 0 ? 'rig' : 'trawler')
                : (isBoss && pw > 130 ? 'skyscraper-boss' : 'skyscraper');

        // Perahu & kapal harus selalu mengapung tepat di permukaan air (tidak melayang!)
        if (kind === 'boat' || kind === 'trawler') {
          py = GROUND_Y - 34;
        } else if (kind === 'ship') {
          py = GROUND_Y - 46;
        }

        platforms.push({
          id: s + 1,
          x: px,
          y: py,
          baseY: py,
          w: pw,
          h: GROUND_Y - py + 50,
          kind,
          swayAmp: chapter === 4 && (kind === 'trawler' || kind === 'ship') ? 5.5 : chapter === 1 && kind === 'boat' ? 3.5 : 0,
          swayPhase: rng() * Math.PI * 2,
          colorIdx: Math.floor(rng() * 4),
        });
      }

      // Pastikan jumlah platform cukup untuk menempatkan warga & api
      if (platforms.length < 3) {
        const fallbackXs = [pad.x + pad.w + 120, Math.round(worldW * 0.58), worldW - 180];
        for (let k = 0; k < fallbackXs.length; k++) {
          const fx = clamp(fallbackXs[k], 40, worldW - 150);
          if (fx + 110 > pad.x - 24 && fx < pad.x + pad.w + 24) continue;
          if (platforms.some((pl) => fx + 110 > pl.x - 12 && fx < pl.x + pl.w + 12)) continue;
          platforms.push({
            id: 20 + k,
            x: fx,
            y: 420 - k * 24,
            baseY: 420 - k * 24,
            w: 112,
            h: 180,
            kind: chapter === 4 ? 'rig' : chapter === 5 ? 'skyscraper' : 'house',
            swayAmp: 0,
            swayPhase: 0,
            colorIdx: k % 4,
          });
        }
      }

      // Urutkan platform dari kiri ke kanan
      platforms.sort((a, b) => a.x - b.x);

      // Tempatkan warga di platform (tersebar merata, paling banyak 2 per platform)
      const civilians = [];
      for (let c = 0; c < spec.civs; c++) {
        const pl = platforms[c % platforms.length];
        const countOnPl = civilians.filter((cv) => cv.platId === pl.id).length;
        const offsetX = countOnPl === 0 ? pl.w * 0.36 : pl.w * 0.68;
        civilians.push({
          id: c + 1,
          platId: pl.id,
          x: Math.round(pl.x + offsetX),
          y: pl.y,
          shirtIdx: (c + level) % 5,
        });
      }

      // Tempatkan titik api di platform (tidak menumpuk langsung di koordinat warga)
      const fires = [];
      for (let f = 0; f < spec.fires; f++) {
        const pl = platforms[(platforms.length - 1 - (f % platforms.length))];
        const hasCivLeft = civilians.some((cv) => cv.platId === pl.id && cv.x < pl.x + pl.w * 0.5);
        const fx = Math.round(pl.x + (hasCivLeft ? pl.w * 0.74 : pl.w * 0.5));
        const maxInt = isBoss ? 145 + chapter * 10 : 95 + chapter * 6;
        fires.push({
          id: f + 1,
          platId: pl.id,
          x: fx,
          y: pl.y,
          maxIntensity: maxInt,
          radius: isBoss ? 30 : 23,
          isBossFire: isBoss,
        });
      }

      return {
        level,
        chapter,
        chapterTitle: chapInfo.title,
        hasWater: chapInfo.hasWater,
        weather: chapInfo.weather,
        name: spec.name,
        goal: spec.goal,
        worldW,
        timeLimit: spec.time,
        windBase: spec.wind,
        windRange: spec.wRange,
        windChangeSec: Math.max(4.5, 9.5 - chapter * 0.9),
        risingWater: spec.risingWater || 0,
        isBoss,
        pad,
        platforms,
        civilians,
        fires,
      };
    });
  }

  const campaign = makeCampaign();

  /* ---------- Simulasi Ronde Murni (Bisa Diuji di Node) ---------- */
  /** Acak kecil yang urutannya hanya bergantung pada benihnya. */
  function makeRand(seed) {
    let a = seed | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createRound(levelDef, onEvent) {
    const emit = onEvent || (() => {});
    // Angin punya acak sendiri. Kalau tidak, menyiram air mengubah arah angin dan kedua pemain battle mendapat cuaca berbeda.
    const gust = makeRand(Math.random() * 4294967296);
    const initWindDir = levelDef.windBase > 0 ? (gust() < 0.5 ? 1 : -1) : 1;
    const initWindX = initWindDir * levelDef.windBase;

    const platforms = levelDef.platforms.map((pl) => ({
      id: pl.id,
      x: pl.x,
      y: pl.baseY,
      baseY: pl.baseY,
      w: pl.w,
      h: pl.h,
      kind: pl.kind,
      swayAmp: pl.swayAmp,
      swayPhase: pl.swayPhase,
      colorIdx: pl.colorIdx,
    }));

    const platById = new Map(platforms.map((pl) => [pl.id, pl]));

    const civilians = levelDef.civilians.map((c) => ({
      id: c.id,
      platId: c.platId,
      x: c.x,
      y: c.y,
      shirtIdx: c.shirtIdx,
      state: 'waiting', // waiting | hoisting | onboard | rescued
      wavePhase: Math.random() * Math.PI * 2,
      hoistProg: 0,
    }));

    const fires = levelDef.fires.map((f) => ({
      id: f.id,
      platId: f.platId,
      x: f.x,
      y: f.y,
      intensity: f.maxIntensity,
      maxIntensity: f.maxIntensity,
      radius: f.radius,
      isBossFire: f.isBossFire,
      extinguished: false,
      phase: Math.random() * Math.PI * 2,
    }));

    const pad = Object.assign({}, levelDef.pad);

    const round = {
      level: levelDef.level,
      chapter: levelDef.chapter,
      levelDef,
      worldW: levelDef.worldW,
      elapsed: 0,
      timeLeft: levelDef.timeLimit,
      score: 0,
      hp: MAX_HP,
      fuel: 100,
      water: 100,
      cabin: 0,
      cabinCap: CABIN_CAP,
      rescued: 0,
      totalCivilians: civilians.length,
      extinguished: 0,
      totalFires: fires.length,
      comboDrops: 0,
      waterLevel: GROUND_Y - 12,
      lowFuelWarned: false,
      outOfFuelTimer: 0,
      done: false,
      result: null,
      stars: 0,
      endReason: '',
      pad,
      platforms,
      civilians,
      fires,
      drops: [],
      wind: {
        x: initWindX,
        targetX: initWindX,
        timer: levelDef.windChangeSec,
      },
      heli: {
        x: pad.x + pad.w * 0.5,
        y: pad.y - 21,
        vx: 0,
        vy: 0,
        tilt: 0,
        facing: 1,
        grounded: true,
        thrusting: false,
        spraying: false,
        scooping: false,
        invuln: 1.0,
        winchTargetId: null,
        winchLen: 0,
        sprayCooldown: 0,
      },
      camX: clamp(pad.x + pad.w * 0.5 - W * 0.5, 0, Math.max(0, levelDef.worldW - W)),
      control: {
        steer: 0,
        thrust: false,
        spray: false,
        autoSpray: true,
      },
    };

    function setControl(ctrl) {
      if ('steer' in ctrl) round.control.steer = clamp(Number(ctrl.steer) || 0, -1, 1);
      if ('thrust' in ctrl) round.control.thrust = Boolean(ctrl.thrust);
      if ('spray' in ctrl) round.control.spray = Boolean(ctrl.spray);
      if ('autoSpray' in ctrl) round.control.autoSpray = Boolean(ctrl.autoSpray);
    }

    function computeStars() {
      const ratio = round.timeLeft / levelDef.timeLimit;
      if (round.hp >= MAX_HP && ratio >= 0.28) return 3;
      if (round.hp >= 2 && ratio >= 0.18) return 2;
      return 1;
    }

    function finishRound(result, reason) {
      if (round.done) return;
      round.done = true;
      round.result = result;
      round.endReason = reason || '';
      if (result === 'win') {
        const clearBonus =
          320 +
          round.hp * 110 +
          Math.min(260, Math.round(round.timeLeft * 3.4)) +
          Math.round(round.fuel * 1.2);
        round.score = Math.round(round.score + clearBonus);
        round.stars = computeStars();
      } else {
        round.score = Math.round(round.score);
        round.stars = 0;
      }
      emit('end', {
        result: round.result,
        stars: round.stars,
        score: round.score,
        reason: round.endReason,
        hp: round.hp,
        rescued: round.rescued,
        extinguished: round.extinguished,
        timeLeft: round.timeLeft,
      });
    }

    function damageHeli(bounceVx, bounceVy, reason) {
      const h = round.heli;
      if (h.invuln > 0) return;
      round.hp = Math.max(0, round.hp - 1);
      h.invuln = 1.45;
      h.vx = bounceVx;
      h.vy = bounceVy;
      // Lepaskan tali bila sedang mengangkat warga (warga kembali aman ke tempatnya)
      if (h.winchTargetId !== null) {
        const cv = civilians.find((c) => c.id === h.winchTargetId);
        if (cv && cv.state === 'hoisting') {
          cv.state = 'waiting';
          cv.hoistProg = 0;
        }
        h.winchTargetId = null;
        h.winchLen = 0;
      }
      emit('bump', { x: h.x, y: h.y, hp: round.hp, reason });
      if (round.hp <= 0) {
        finishRound('lose', reason || 'Helikopter rusak berat!');
      }
    }

    function shiftWind() {
      if (levelDef.windBase <= 0) return;
      const dir = gust() < 0.5 ? -1 : 1;
      const mag = levelDef.windBase + (gust() - 0.35) * levelDef.windRange;
      round.wind.targetX = clamp(dir * Math.max(10, mag), -96, 96);
      round.wind.timer = levelDef.windChangeSec * (0.78 + gust() * 0.44);
      emit('wind', { x: round.wind.targetX });
    }

    function checkWin() {
      if (round.done) return;
      if (round.rescued >= round.totalCivilians && round.extinguished >= round.totalFires) {
        finishRound('win', 'Semua misi penyelamatan tuntas!');
      }
    }

    function updatePlatforms(dt) {
      if (levelDef.risingWater > 0) {
        // Air naik perlahan pada Bos Lv 10 sampai batas aman di bawah landasan
        round.waterLevel = Math.max(pad.y + 18, round.waterLevel - levelDef.risingWater * dt);
      }
      for (let i = 0; i < platforms.length; i++) {
        const pl = platforms[i];
        if (pl.swayAmp > 0) {
          pl.y = pl.baseY + Math.sin(round.elapsed * 2.1 + pl.swayPhase) * pl.swayAmp;
        }
      }
      for (let i = 0; i < civilians.length; i++) {
        const c = civilians[i];
        c.wavePhase += dt * 5.2;
        if (c.state === 'waiting') {
          const pl = platById.get(c.platId);
          if (pl) c.y = pl.y;
        }
      }
      for (let i = 0; i < fires.length; i++) {
        const f = fires[i];
        f.phase += dt * 7.5;
        const pl = platById.get(f.platId);
        if (pl) f.y = pl.y;
        // Api di Hutan Terbakar perlahan pulih sangat tipis bila tidak disiram
        if (!f.extinguished && levelDef.chapter === 2 && f.intensity < f.maxIntensity) {
          f.intensity = Math.min(f.maxIntensity, f.intensity + 2.2 * dt);
        }
      }
    }

    function updateHeliPhysics(dt) {
      const h = round.heli;
      const c = round.control;
      if (h.invuln > 0) h.invuln = Math.max(0, h.invuln - dt);

      const hasFuel = round.fuel > 0;
      const thrust = Boolean(c.thrust && hasFuel);
      h.thrusting = thrust;

      // Bensin berkurang saat terbang (lebih hemat saat diam di landasan)
      if (!h.grounded) {
        const burn = thrust ? 2.85 : 1.75;
        round.fuel = Math.max(0, round.fuel - burn * dt);
      }

      if (round.fuel < 25 && !round.lowFuelWarned && !h.grounded) {
        round.lowFuelWarned = true;
        emit('lowfuel', { fuel: round.fuel });
      } else if (round.fuel >= 35) {
        round.lowFuelWarned = false;
      }

      // Cek apakah heli sedang di dekat sasaran (hover assist lembut)
      let nearTarget = false;
      for (let i = 0; i < civilians.length; i++) {
        const cv = civilians[i];
        if (cv.state === 'waiting' || cv.state === 'hoisting') {
          if (Math.abs(h.x - cv.x) < 60 && cv.y - h.y > 20 && cv.y - h.y < 165) {
            nearTarget = true;
            break;
          }
        }
      }
      if (!nearTarget) {
        for (let i = 0; i < fires.length; i++) {
          const f = fires[i];
          if (!f.extinguished && Math.abs(h.x - f.x) < 62 && f.y - h.y > 25 && f.y - h.y < 200) {
            nearTarget = true;
            break;
          }
        }
      }

      // Fisika vertikal empuk
      if (h.grounded && !thrust) {
        h.vy = 0;
        h.vx *= Math.max(0, 1 - dt * 9);
        h.tilt = lerp(h.tilt, 0, clamp(dt * 12, 0, 1));
      } else {
        if (h.grounded && thrust) {
          h.grounded = false;
          h.vy = -58; // lepas landas langsung terasa ringan
        }
        let ay = GRAVITY;
        if (thrust) {
          ay -= THRUST_ACC;
        } else if (hasFuel) {
          // Redaman vertikal lembut agar cepat stabil saat lepas NAIK dan tidak jatuh seperti batu!
          const dampY = nearTarget ? 3.8 : h.vy > 0 ? 2.35 : 2.1;
          ay -= h.vy * dampY;
        }
        h.vy = clamp(h.vy + ay * dt, MAX_UP_SPEED, hasFuel ? MAX_DOWN_SPEED : 265);

        // Fisika horisontal + auto-stabilizer + angin
        const steer = hasFuel ? c.steer : c.steer * 0.25;
        let ax = steer * HORIZ_ACC + round.wind.x * 0.85;
        const dragX = Math.abs(steer) < 0.05 ? (nearTarget ? 4.4 : 3.2) : 1.75;
        ax -= h.vx * dragX;
        h.vx = clamp(h.vx + ax * dt, -MAX_VX, MAX_VX);

        // Kemiringan badan (pitch tilt) & arah hadap halus
        const targetTilt = clamp(steer * 0.28 + (h.vx / MAX_VX) * 0.1, -0.34, 0.34);
        h.tilt = lerp(h.tilt, targetTilt, clamp(dt * 9, 0, 1));
        if (steer > 0.12 || h.vx > 32) h.facing = 1;
        else if (steer < -0.12 || h.vx < -32) h.facing = -1;
      }

      const prevY = h.y;
      h.x += h.vx * dt;
      h.y += h.vy * dt;

      // Batas kiri, kanan, dan langit atas
      if (h.x < 34) { h.x = 34; h.vx = Math.max(0, h.vx * -0.3); }
      if (h.x > round.worldW - 34) { h.x = round.worldW - 34; h.vx = Math.min(0, h.vx * -0.3); }
      if (h.y < SKY_TOP + 24) { h.y = SKY_TOP + 24; h.vy = Math.max(0, h.vy * -0.2); }

      // Cek mendarat di Landasan H
      h.grounded = false;
      const skidY = h.y + 21;
      const prevSkidY = prevY + 21;
      if (h.x >= pad.x + 10 && h.x <= pad.x + pad.w - 10) {
        if (prevSkidY <= pad.y + 12 && skidY >= pad.y && h.vy >= -8) {
          if (h.vy > 195) {
            damageHeli(h.vx * 0.3, -110, 'Pendaratan terlalu keras!');
          } else {
            h.y = pad.y - 21;
            h.vy = 0;
            h.grounded = true;
            round.outOfFuelTimer = 0;
            // Turunkan warga yang diangkut di kabin
            if (round.cabin > 0) {
              const count = round.cabin;
              round.cabin = 0;
              round.rescued += count;
              for (let i = 0; i < civilians.length; i++) {
                if (civilians[i].state === 'onboard') civilians[i].state = 'rescued';
              }
              const comboBonus = count >= 3 ? 240 : count === 2 ? 100 : 0;
              const pts = count * 210 + comboBonus;
              round.score += pts;
              if (count >= 2) round.comboDrops += 1;
              emit('dropoff', { x: h.x, y: h.y, count, pts, comboBonus });
              checkWin();
            }
            // Isi penuh bensin & air secara cepat di Landasan H
            const needed = round.fuel < 99 || round.water < 99;
            round.fuel = Math.min(100, round.fuel + 115 * dt);
            round.water = Math.min(100, round.water + 135 * dt);
            if (needed && round.fuel >= 99 && round.water >= 99) {
              emit('refuel', { x: h.x, y: h.y });
            }
          }
        }
      }

      // Cek tabrakan dengan platform/atap/gedung
      if (!h.grounded) {
        for (let i = 0; i < platforms.length; i++) {
          const pl = platforms[i];
          const halfW = 24;
          const halfH = 19;
          if (h.x + halfW > pl.x + 4 && h.x - halfW < pl.x + pl.w - 4 && h.y + halfH > pl.y + 2 && h.y - halfH < pl.y + pl.h) {
            const fromTop = prevY + halfH <= pl.y + 16;
            if (fromTop) {
              const impact = Math.abs(h.vy);
              h.y = pl.y - halfH - 1;
              if (h.vy > 0 && impact >= 145) {
                damageHeli(h.vx * 0.4, -105, 'Menghantam atap terlalu keras!');
              } else if (h.vy > 0) {
                // Sentuhan lembut di atap: memantul halus tanpa kehilangan nyawa
                h.vy = -52;
                h.vx *= 0.6;
              }
            } else {
              // Tabrakan samping gedung/tebing
              const pushDir = h.x < pl.x + pl.w * 0.5 ? -1 : 1;
              h.x = pushDir < 0 ? pl.x - halfW - 1 : pl.x + pl.w + halfW + 1;
              const impact = Math.abs(h.vx);
              if (impact >= 95) {
                damageHeli(pushDir * 115, -75, 'Menabrak tebing atau dinding!');
              } else {
                h.vx = pushDir * 60;
              }
            }
          }
        }
      }

      // Cek permukaan air (isi ulang air otomatis bila meluncur dekat air, damage bila terjun dalam)
      h.scooping = false;
      if (!h.grounded) {
        if (levelDef.hasWater) {
          const surface = round.waterLevel;
          if (h.y + 21 >= surface - 14 && h.y + 21 <= surface + 10 && h.vy < 130) {
            if (round.water < 100) {
              h.scooping = true;
              const prevW = round.water;
              round.water = Math.min(100, round.water + 60 * dt);
              if (prevW < 98 && round.water >= 98) emit('refuel', { x: h.x, y: h.y, waterOnly: true });
            }
            if (h.y + 21 > surface + 2) {
              h.y = surface - 19;
              h.vy = Math.min(h.vy, -48);
            }
          } else if (h.y + 21 > surface + 10) {
            h.y = surface - 22;
            damageHeli(h.vx * 0.35, -145, 'Terjun ke permukaan air!');
          }
        } else if (h.y + 21 >= GROUND_Y) {
          const impact = Math.abs(h.vy);
          h.y = GROUND_Y - 21;
          if (impact >= 145) {
            damageHeli(h.vx * 0.4, -110, 'Menghantam tanah terlalu keras!');
          } else {
            h.vy = -52;
          }
        }
      }

      // Cek bensin habis di udara
      if (round.fuel <= 0 && !h.grounded) {
        round.outOfFuelTimer += dt;
        if (round.outOfFuelTimer >= 1.65) {
          finishRound('lose', 'Bensin helikopter habis di udara!');
        }
      } else {
        round.outOfFuelTimer = 0;
      }
    }

    function updateWinch(dt) {
      const h = round.heli;
      if (h.grounded || round.done) {
        if (h.winchTargetId !== null) {
          const cv = civilians.find((c) => c.id === h.winchTargetId);
          if (cv && cv.state === 'hoisting') {
            cv.state = 'waiting';
            cv.hoistProg = 0;
          }
          h.winchTargetId = null;
          h.winchLen = 0;
        }
        return;
      }

      // Jika sedang mengangkat warga
      if (h.winchTargetId !== null) {
        const cv = civilians.find((c) => c.id === h.winchTargetId);
        if (!cv || cv.state !== 'hoisting') {
          h.winchTargetId = null;
          h.winchLen = 0;
          return;
        }
        const pl = platById.get(cv.platId);
        const baseY = pl ? pl.y : cv.y;
        const dx = Math.abs(h.x - cv.x);
        const dy = baseY - h.y;
        if (dx > 84 || dy > 205 || dy < 8) {
          // Terlalu jauh, warga turun kembali aman ke platform
          cv.state = 'waiting';
          cv.hoistProg = 0;
          cv.y = baseY;
          h.winchTargetId = null;
          h.winchLen = 0;
          return;
        }
        cv.hoistProg = Math.min(1, cv.hoistProg + dt * 1.45);
        cv.y = lerp(baseY, h.y + 18, cv.hoistProg);
        h.winchLen = Math.max(0, cv.y - (h.y + 12));
        if (cv.hoistProg >= 1) {
          cv.state = 'onboard';
          round.cabin += 1;
          round.score += 110;
          h.winchTargetId = null;
          h.winchLen = 0;
          emit('rescue', { x: h.x, y: h.y, cabin: round.cabin, cap: round.cabinCap });
        }
        return;
      }

      // Cari warga terdekat di bawah helikopter jika kabin masih muat
      if (round.cabin >= round.cabinCap) {
        h.winchLen = lerp(h.winchLen, 0, clamp(dt * 10, 0, 1));
        return;
      }
      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < civilians.length; i++) {
        const cv = civilians[i];
        if (cv.state !== 'waiting') continue;
        const dx = Math.abs(h.x - cv.x);
        const dy = cv.y - h.y;
        if (dx <= 54 && dy >= 22 && dy <= 165) {
          const dist = dx + dy * 0.4;
          if (dist < bestDist) {
            bestDist = dist;
            best = cv;
          }
        }
      }
      if (best) {
        best.state = 'hoisting';
        best.hoistProg = 0.05;
        h.winchTargetId = best.id;
        h.winchLen = Math.max(12, best.y - (h.y + 12));
        emit('winch', { x: best.x, y: best.y });
      } else {
        h.winchLen = lerp(h.winchLen, 0, clamp(dt * 10, 0, 1));
      }
    }

    function updateFiresAndWater(dt) {
      const h = round.heli;
      if (round.done) return;

      // Cek apakah heli terlalu dekat masuk ke kobaran api
      for (let i = 0; i < fires.length; i++) {
        const f = fires[i];
        if (f.extinguished) continue;
        const dist = Math.hypot(h.x - f.x, h.y - (f.y - 16));
        if (dist < f.radius + 14) {
          const dir = h.x < f.x ? -1 : 1;
          damageHeli(dir * 95, -145, 'Helikopter tersambar kobaran api!');
          if (round.done) return;
        }
      }

      // Cek apakah sedang menyemprot (manual lewat tombol AIR atau bantu hover 1-jempol di atas api)
      let hoverOverFire = false;
      if (round.control.autoSpray && !h.grounded && round.water > 0 && Math.abs(h.vx) <= 105) {
        for (let i = 0; i < fires.length; i++) {
          const f = fires[i];
          if (!f.extinguished && Math.abs(h.x - f.x) <= 52 && f.y - h.y >= 26 && f.y - h.y <= 198) {
            hoverOverFire = true;
            break;
          }
        }
      }

      const wantSpray = Boolean((round.control.spray || hoverOverFire) && round.water > 0 && !h.grounded);
      h.spraying = wantSpray;
      if (h.sprayCooldown > 0) h.sprayCooldown = Math.max(0, h.sprayCooldown - dt);

      if (wantSpray) {
        const manualBoost = round.control.spray ? 1.28 : 1.0;
        round.water = Math.max(0, round.water - 13.5 * dt);
        if (h.sprayCooldown <= 0) {
          h.sprayCooldown = 0.045;
          round.drops.push({
            x: h.x + (Math.random() - 0.5) * 14,
            y: h.y + 18,
            vx: h.vx * 0.35 + round.wind.x * 0.25 + (Math.random() - 0.5) * 28,
            vy: 235 + Math.random() * 45,
            power: 6.4 * manualBoost,
            life: 1.0,
          });
          if (Math.random() < 0.3) emit('spray', { x: h.x, y: h.y + 18 });
        }
      }

      // Perbarui tetesan air pemadam & cek tumbukan dengan titik api
      for (let i = round.drops.length - 1; i >= 0; i--) {
        const d = round.drops[i];
        d.life -= dt;
        d.vy += 320 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;

        let hit = false;
        for (let j = 0; j < fires.length; j++) {
          const f = fires[j];
          if (f.extinguished) continue;
          if (Math.abs(d.x - f.x) <= f.radius + 20 && d.y >= f.y - 48 && d.y <= f.y + 16) {
            f.intensity -= d.power;
            hit = true;
            emit('steam', { x: f.x + (Math.random() - 0.5) * 20, y: f.y - 16 });
            if (f.intensity <= 0) {
              f.intensity = 0;
              f.extinguished = true;
              round.extinguished += 1;
              const pts = f.isBossFire ? 320 : 230;
              round.score += pts;
              emit('extinguish', { x: f.x, y: f.y, pts, isBossFire: f.isBossFire });
              checkWin();
            }
            break;
          }
        }
        if (hit || d.life <= 0 || d.y >= GROUND_Y) {
          round.drops.splice(i, 1);
        }
      }
    }

    function update(dt) {
      if (round.done) return;
      const step = Math.min(dt, 0.05);
      round.elapsed += step;
      round.timeLeft = Math.max(0, round.timeLeft - step);

      // Update angin dinamis
      if (levelDef.windBase > 0) {
        round.wind.timer -= step;
        if (round.wind.timer <= 0) shiftWind();
        round.wind.x = lerp(round.wind.x, round.wind.targetX, clamp(step * 1.6, 0, 1));
      }

      updatePlatforms(step);
      updateHeliPhysics(step);
      if (round.done) return;
      updateWinch(step);
      updateFiresAndWater(step);
      if (round.done) return;

      // Kamera mengikuti helikopter mulus dengan lead arah gerak
      const targetCam = clamp(round.heli.x + round.heli.vx * 0.28 - W * 0.5, 0, Math.max(0, round.worldW - W));
      round.camX = lerp(round.camX, targetCam, clamp(step * 5.8, 0, 1));

      if (round.timeLeft <= 0) {
        finishRound('lose', 'Waktu misi habis!');
      }
    }

    round.setControl = setControl;
    round.update = update;
    return round;
  }

  /* ---------- Antarmuka ---------- */
  const Supis = window.Supis;

  // Daftar efek suara & suara loop baling-baling
  Supis.sound.define({
    'heli-winch': [['triangle', 420, 680, 0.09, 0.22, 0]],
    'heli-rescue': [['triangle', 523, 523, 0.07, 0.24, 0], ['triangle', 659, 659, 0.07, 0.24, 0.06], ['sine', 880, 1047, 0.14, 0.22, 0.12]],
    'heli-drop': [['square', 587, 587, 0.07, 0.12, 0], ['triangle', 784, 784, 0.08, 0.24, 0.07], ['sine', 1175, 1175, 0.18, 0.22, 0.14]],
    'heli-combo': [['triangle', 659, 659, 0.06, 0.24, 0], ['triangle', 880, 880, 0.06, 0.24, 0.06], ['square', 1175, 1175, 0.08, 0.13, 0.12], ['sine', 1568, 1568, 0.22, 0.2, 0.18]],
    'heli-spray': [['noise', 2800, 1400, 0.06, 0.16, 0]],
    'heli-extinguish': [['noise', 3400, 900, 0.14, 0.22, 0], ['triangle', 660, 990, 0.16, 0.22, 0.04], ['sine', 1320, 1320, 0.18, 0.16, 0.12]],
    'heli-refuel': [['triangle', 440, 660, 0.08, 0.2, 0], ['triangle', 660, 880, 0.12, 0.22, 0.08]],
    'heli-bump': [['noise', 1100, 180, 0.16, 0.42, 0], ['sawtooth', 190, 65, 0.18, 0.2, 0]],
    'heli-warn': [['square', 740, 740, 0.08, 0.12, 0], ['square', 520, 520, 0.08, 0.12, 0.1]],
    'heli-boss': [['triangle', 392, 523, 0.14, 0.26, 0], ['square', 523, 784, 0.18, 0.13, 0.14], ['sine', 1047, 1047, 0.24, 0.18, 0.3]],
  });

  if (Supis.sound.defineLoops) {
    Supis.sound.defineLoops({
      'heli-rotor': {
        layers: [['triangle', 52, 0.07], ['noise', 220, 0.045]],
        cutoff: 240,
      },
    });
  }

  // PRNG visual terpisah agar efek/partikel tidak pernah mengganggu Math.random() gameplay/battle
  let fxSeed = 19450817;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  let round = null;
  let rotorLoop = null;
  let activeSkin = null;
  let shake = 0;
  let lightning = 0;
  let lightningTimer = 4.5;
  let bgCache = null;
  let bgChapter = 0;
  let bgWorldW = 0;

  const particles = [];
  const floaters = [];
  const weatherDrops = [];
  const clouds = [];

  // Tombol dok bawah 2 jempol (tinggi 68px logis >= 48px CSS di HP 375px!)
  const BTN_LEFT = { x: 12, y: 594, w: 98, h: 68 };
  const BTN_RIGHT = { x: 118, y: 594, w: 98, h: 68 };
  const BTN_UP = { x: 242, y: 594, w: 120, h: 68 };
  const BTN_SPRAY = { x: 370, y: 594, w: 98, h: 68 };

  // State input pointer (mendukung 1 jempol di langit & multi-touch dok bawah bersamaan)
  const btnPointers = new Map(); // pointerId -> 'left' | 'right' | 'up' | 'spray'
  const skyPointers = new Map(); // pointerId -> { x, y }
  let activeSkyId = null;

  function stopRotor() {
    if (rotorLoop) {
      try { rotorLoop.stop(); } catch (err) { /* abaikan */ }
      rotorLoop = null;
    }
  }

  function startRotor() {
    stopRotor();
    if (!Supis.bot && Supis.sound.loop) {
      rotorLoop = Supis.sound.loop('heli-rotor');
      if (rotorLoop) rotorLoop.set({ pitch: 0.9, volume: 0.35 });
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopRotor();
  });
  if (typeof addEventListener === 'function') {
    addEventListener('pagehide', stopRotor);
  }

  function readSkin() {
    activeSkin = Supis.skins.data('heli-penolong');
    return activeSkin;
  }

  document.addEventListener('supis:skin', (ev) => {
    if (!ev || !ev.detail || !ev.detail.game || ev.detail.game === 'heli-penolong') {
      readSkin();
    }
  });

  function addFloater(x, y, text, color, size) {
    floaters.push({ x, y, text, color: color || '#ffffff', size: size || 16, life: 1.05, maxLife: 1.05 });
    if (floaters.length > 14) floaters.shift();
  }

  function spawnParticles(x, y, color, count, kind) {
    const n = Supis.reducedMotion ? Math.min(4, count) : count;
    for (let i = 0; i < n; i++) {
      const a = fxRand() * Math.PI * 2;
      const spd = 45 + fxRand() * 115;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (kind === 'steam' ? 55 : 20),
        r: kind === 'steam' ? 5 + fxRand() * 6 : 2.5 + fxRand() * 3,
        life: 0.38 + fxRand() * 0.36,
        maxLife: 0.74,
        color,
        kind: kind || 'dot',
      });
    }
    if (particles.length > 90) particles.splice(0, particles.length - 90);
  }

  function initWeatherAndClouds() {
    clouds.length = 0;
    for (let i = 0; i < 8; i++) {
      clouds.push({
        x: fxRand() * (W + 120) - 60,
        y: 78 + fxRand() * 145,
        scale: 0.65 + fxRand() * 0.8,
        speed: 8 + fxRand() * 14,
        alpha: 0.16 + fxRand() * 0.18,
      });
    }
    weatherDrops.length = 0;
    const count = Supis.reducedMotion ? 16 : 42;
    for (let i = 0; i < count; i++) {
      weatherDrops.push({
        x: fxRand() * W,
        y: SKY_TOP + fxRand() * (GROUND_Y - SKY_TOP),
        speed: 140 + fxRand() * 170,
        size: 1.6 + fxRand() * 2.4,
        phase: fxRand() * Math.PI * 2,
      });
    }
  }

  function buildBgCache(chapter, worldW) {
    if (bgCache && bgChapter === chapter && bgWorldW === worldW) return;
    bgChapter = chapter;
    bgWorldW = worldW;
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const bctx = off.getContext('2d');

    // 1. Gradien langit berlapis sesuai 5 tempat
    const sky = bctx.createLinearGradient(0, 0, 0, GROUND_Y);
    if (chapter === 1) {
      // Banjir Desa: mendung-senja hangat
      sky.addColorStop(0, '#18344f');
      sky.addColorStop(0.45, '#3b6c88');
      sky.addColorStop(0.82, '#c88f6a');
      sky.addColorStop(1, '#e8b683');
    } else if (chapter === 2) {
      // Hutan Terbakar: langit oranye-merah berasap
      sky.addColorStop(0, '#36131a');
      sky.addColorStop(0.45, '#7c2419');
      sky.addColorStop(0.8, '#d95b26');
      sky.addColorStop(1, '#f59e3d');
    } else if (chapter === 3) {
      // Gunung Salju: langit alpine biru-ungu
      sky.addColorStop(0, '#182552');
      sky.addColorStop(0.5, '#3c5994');
      sky.addColorStop(0.85, '#8cb8dc');
      sky.addColorStop(1, '#dbeafe');
    } else if (chapter === 4) {
      // Laut Badai: langit badai biru-kelabu dramatis
      sky.addColorStop(0, '#0a1626');
      sky.addColorStop(0.5, '#19324a');
      sky.addColorStop(0.86, '#2f526e');
      sky.addColorStop(1, '#4a6e87');
    } else {
      // Kota Malam: langit malam berbintang
      sky.addColorStop(0, '#060a1c');
      sky.addColorStop(0.5, '#111d42');
      sky.addColorStop(0.88, '#1f2d5e');
      sky.addColorStop(1, '#31366e');
    }
    bctx.fillStyle = sky;
    bctx.fillRect(0, 0, W, H);

    // 2. Matahari / Bulan / Bintang di lapisan langit jauh
    if (chapter === 1) {
      const sun = bctx.createRadialGradient(365, 215, 8, 365, 215, 92);
      sun.addColorStop(0, 'rgba(255, 244, 200, 0.72)');
      sun.addColorStop(0.5, 'rgba(255, 198, 128, 0.25)');
      sun.addColorStop(1, 'rgba(255, 180, 100, 0)');
      bctx.fillStyle = sun;
      bctx.beginPath();
      bctx.arc(365, 215, 92, 0, Math.PI * 2);
      bctx.fill();
    } else if (chapter === 2) {
      const glow = bctx.createRadialGradient(240, 480, 20, 240, 480, 250);
      glow.addColorStop(0, 'rgba(255, 132, 42, 0.45)');
      glow.addColorStop(1, 'rgba(255, 90, 20, 0)');
      bctx.fillStyle = glow;
      bctx.fillRect(0, 220, W, 340);
    } else if (chapter === 5) {
      // Bintang & bulan sabit
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 73 + 19) % (W - 20)) + 10;
        const sy = SKY_TOP + 10 + ((i * 47 + 13) % 190);
        const r = i % 5 === 0 ? 1.8 : 1.1;
        bctx.fillStyle = i % 3 === 0 ? '#fef9c3' : '#e0f2fe';
        bctx.beginPath();
        bctx.arc(sx, sy, r, 0, Math.PI * 2);
        bctx.fill();
      }
      bctx.fillStyle = '#fef3c7';
      bctx.beginPath();
      bctx.arc(395, 124, 22, 0, Math.PI * 2);
      bctx.fill();
      bctx.fillStyle = '#0d1736';
      bctx.beginPath();
      bctx.arc(404, 118, 19, 0, Math.PI * 2);
      bctx.fill();
    }

    // 3. Lapisan pegunungan jauh statis
    bctx.fillStyle =
      chapter === 1 ? 'rgba(26, 48, 72, 0.55)'
      : chapter === 2 ? 'rgba(62, 20, 22, 0.6)'
      : chapter === 3 ? 'rgba(42, 65, 112, 0.62)'
      : chapter === 4 ? 'rgba(13, 30, 48, 0.65)'
      : 'rgba(15, 22, 52, 0.8)';
    bctx.beginPath();
    bctx.moveTo(0, GROUND_Y);
    bctx.lineTo(0, 390);
    bctx.lineTo(90, 318);
    bctx.lineTo(180, 376);
    bctx.lineTo(285, 294);
    bctx.lineTo(390, 362);
    bctx.lineTo(W, 314);
    bctx.lineTo(W, GROUND_Y);
    bctx.closePath();
    bctx.fill();

    // Puncak salju di Babak 3
    if (chapter === 3) {
      bctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
      for (const [px, py] of [[90, 318], [285, 294], [480, 314]]) {
        bctx.beginPath();
        bctx.moveTo(px, py);
        bctx.lineTo(px - 32, py + 34);
        bctx.lineTo(px - 10, py + 24);
        bctx.lineTo(px + 6, py + 34);
        bctx.lineTo(px + 30, py + 30);
        bctx.closePath();
        bctx.fill();
      }
    }

    bgCache = off;
  }

  function syncHud() {
    if (!round) return;
    shell.setHud('level', round.level + '/50');
    shell.setHud('score', round.score);
    const leftTasks = (round.totalCivilians - round.rescued) + (round.totalFires - round.extinguished);
    shell.setHud('target', leftTasks > 0 ? round.rescued + '/' + round.totalCivilians : 'Tuntas');
    shell.setHud('time', Math.ceil(round.timeLeft) + 'd');
  }

  const shell = Supis.mount({
    id: 'heli-penolong',
    pausable: true,
    confirmRestart: true,
    campaign,
    hud: [
      { id: 'level', label: 'Misi', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'target', label: 'Warga', value: '0/2' },
      { id: 'time', label: 'Waktu', value: '80d' },
    ],
    intro: {
      title: 'Heli Penolong',
      text: 'Terbang empuk, kait warga dengan tali, padamkan api, dan antar ke Landasan H!',
    },
    onReady() {
      stopRotor();
      btnPointers.clear();
      skyPointers.clear();
      activeSkyId = null;
      const lv = campaign[Math.max(0, (shell.level || 1) - 1)];
      buildBgCache(lv.chapter, lv.worldW);
      initWeatherAndClouds();
      readSkin();
    },
    onStart({ level }) {
      const lv = campaign[clamp((level || 1) - 1, 0, campaign.length - 1)];
      particles.length = 0;
      floaters.length = 0;
      btnPointers.clear();
      skyPointers.clear();
      activeSkyId = null;
      shake = 0;
      lightning = 0;
      readSkin();
      buildBgCache(lv.chapter, lv.worldW);
      initWeatherAndClouds();

      round = createRound(lv, (evName, data) => {
        if (evName === 'winch') {
          Supis.sound.play('heli-winch');
        } else if (evName === 'rescue') {
          Supis.sound.play('heli-rescue', 1 + (data.cabin - 1) * 0.08);
          addFloater(data.x, data.y - 26, '+110 WARGA NAIK!', '#fef08a', 16);
          if (activeSkin && activeSkin.spawnFx) activeSkin.spawnFx(particles, data.x, data.y, fxRand);
        } else if (evName === 'dropoff') {
          Supis.sound.play(data.count >= 2 ? 'heli-combo' : 'heli-drop');
          const msg = data.count >= 2
            ? 'KOMBO x' + data.count + '! +' + data.pts
            : 'SELAMAT! +' + data.pts;
          addFloater(data.x, data.y - 34, msg, '#86efac', data.count >= 2 ? 19 : 16);
          spawnParticles(data.x, data.y, '#fde047', 16, 'spark');
          Supis.sound.buzz(24);
        } else if (evName === 'spray') {
          Supis.sound.play('heli-spray');
        } else if (evName === 'steam') {
          spawnParticles(data.x, data.y, '#e2e8f0', 2, 'steam');
        } else if (evName === 'extinguish') {
          Supis.sound.play('heli-extinguish');
          addFloater(data.x, data.y - 38, 'API PADAM! +' + data.pts, '#7dd3fc', 18);
          spawnParticles(data.x, data.y - 12, '#f8fafc', 16, 'steam');
          Supis.sound.buzz(20);
        } else if (evName === 'refuel') {
          Supis.sound.play('heli-refuel');
          addFloater(data.x, data.y - 28, data.waterOnly ? 'AIR PENUH!' : 'BENSIN & AIR PENUH!', '#7dd3fc', 15);
        } else if (evName === 'bump') {
          Supis.sound.play('heli-bump');
          if (!Supis.reducedMotion) shake = 9;
          addFloater(data.x, data.y - 24, 'AWAS! -1', '#fca5a5', 16);
          spawnParticles(data.x, data.y, '#fb923c', 12, 'spark');
          Supis.sound.buzz(40);
        } else if (evName === 'lowfuel') {
          Supis.sound.play('heli-warn');
          addFloater(round.heli.x, round.heli.y - 34, 'BENSIN RENDAH!', '#fca5a5', 17);
        } else if (evName === 'end') {
          stopRotor();
          syncHud();
          const won = data.result === 'win';
          shell.finish({
            result: data.result,
            stars: data.stars,
            score: data.score,
            title: won ? (lv.isBoss ? 'Misi Bos Tuntas!' : 'Misi Tuntas!') : 'Misi Gagal',
            message: won
              ? 'Semua warga selamat (' + data.rescued + '/' + round.totalCivilians + ')' +
                (round.totalFires > 0 ? ' dan ' + data.extinguished + ' api padam!' : '!')
              : data.reason || 'Coba lagi dengan kendali lebih tenang.',
          });
        }
      });

      if (lv.isBoss) {
        Supis.sound.play('heli-boss');
        addFloater(round.heli.x + 80, round.heli.y - 50, 'MISI BOS: ' + lv.name.toUpperCase(), '#fde047', 16);
      }
      startRotor();
      syncHud();
    },
    onPause() {
      stopRotor();
      btnPointers.clear();
      skyPointers.clear();
      activeSkyId = null;
    },
    onResume() {
      if (round && !round.done) startRotor();
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena permainan Heli Penolong');
  const { canvas, ctx } = view;

  /* ---------- Pembantu Gambar Canvas ---------- */
  function roundRect(c, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function drawParallaxScenery(chapter, camX, time) {
    const p1 = -(camX * 0.28);
    const p2 = -(camX * 0.52);

    if (chapter === 1) {
      // Bukit desa & siluet pohon kelapa di latar tengah
      ctx.fillStyle = 'rgba(20, 44, 62, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = -80; x <= W + 160; x += 90) {
        const wx = x + ((p1 % 180) + 180) % 180 - 180;
        ctx.quadraticCurveTo(wx + 45, 422, wx + 90, 456);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Pohon kelapa desa di kejauhan
      const pStep = 148;
      const pOff = ((p2 % pStep) + pStep) % pStep;
      ctx.strokeStyle = 'rgba(18, 42, 58, 0.78)';
      ctx.fillStyle = 'rgba(18, 42, 58, 0.78)';
      for (let x = -pStep; x < W + pStep; x += pStep) {
        const tx = x + pOff + 42;
        const topX = tx + 10;
        const topY = 428;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(tx, GROUND_Y - 12);
        ctx.quadraticCurveTo(tx + 2, 470, topX, topY);
        ctx.stroke();
        ctx.lineWidth = 2.6;
        for (const [dx, dy] of [[-22, 6], [-18, -8], [22, 6], [18, -8], [0, -14]]) {
          ctx.beginPath();
          ctx.moveTo(topX, topY);
          ctx.quadraticCurveTo(topX + dx * 0.55, topY + dy - 7, topX + dx, topY + dy);
          ctx.stroke();
        }
      }
    } else if (chapter === 2) {
      // Barisan pohon pinus siluet berlapis
      ctx.fillStyle = '#3b1518';
      const step = 44;
      const off = ((p2 % step) + step) % step;
      for (let x = -step; x < W + step; x += step) {
        const tx = x + off;
        const h = 72 + ((Math.round((tx - p2) / step) * 29) & 31);
        ctx.beginPath();
        ctx.moveTo(tx, GROUND_Y - h);
        ctx.lineTo(tx - 18, GROUND_Y);
        ctx.lineTo(tx + 18, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }
    } else if (chapter === 3) {
      // Pegunungan es lapis tengah
      ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      const off = ((p1 % 220) + 220) % 220;
      for (let x = -220; x <= W + 220; x += 220) {
        ctx.lineTo(x + off, 430);
        ctx.lineTo(x + off + 95, 344);
        ctx.lineTo(x + off + 170, 405);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    } else if (chapter === 4) {
      // Ombak gelap di kejauhan
      ctx.fillStyle = 'rgba(12, 42, 66, 0.75)';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= W + 40; x += 40) {
        const wy = 492 + Math.sin(x * 0.03 + time * 2.2 + camX * 0.01) * 7;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(W, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    } else {
      // Kota Malam: lampu sorot lembut + siluet gedung pencakar langit dengan ratusan jendela kuning-sian
      if (!Supis.reducedMotion) {
        for (let b = 0; b < 2; b++) {
          const bx = 115 + b * 245;
          const ang = -Math.PI * 0.5 + Math.sin(time * (0.6 + b * 0.25) + b * 2) * 0.42;
          ctx.save();
          ctx.translate(bx, GROUND_Y);
          ctx.rotate(ang);
          const bg = ctx.createLinearGradient(0, 0, 320, 0);
          bg.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
          bg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(0, -4);
          ctx.lineTo(320, -34);
          ctx.lineTo(320, 34);
          ctx.lineTo(0, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      const bStep = 64;
      const off = ((p2 % bStep) + bStep) % bStep;
      for (let idx = -1; idx < 10; idx++) {
        const bx = idx * bStep + off;
        const seed = Math.abs(Math.floor((bx - p2) / bStep) * 37 + 13);
        const bh = 115 + (seed % 145);
        const bw = 46 + (seed % 14);
        const by = GROUND_Y - bh;
        ctx.fillStyle = '#0d1530';
        ctx.fillRect(bx, by, bw, bh);
        // Jendela menyala kuning dan sian
        for (let wy = by + 10; wy < GROUND_Y - 14; wy += 15) {
          for (let wx = bx + 6; wx < bx + bw - 8; wx += 11) {
            if (((wx * 7 + wy * 13 + seed) % 5) < 3) {
              ctx.fillStyle = ((wx + wy) % 3 === 0) ? '#38bdf8' : '#fde047';
              ctx.fillRect(wx, wy, 6, 8);
            }
          }
        }
      }
    }
  }

  function drawPlatform(pl, camX, chapter) {
    const x = pl.x - camX;
    if (x + pl.w < -40 || x > W + 40) return;
    const y = pl.y;

    ctx.save();
    if (pl.kind === 'house' || pl.kind === 'bridge') {
      // Rumah kampung terendam banjir / jembatan beton
      ctx.fillStyle = pl.kind === 'bridge' ? '#475569' : '#e2d4be';
      ctx.fillRect(x + 4, y + 6, pl.w - 8, pl.h);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 6, pl.w - 8, pl.h);

      // Atap genteng kampung atau dek jembatan
      if (pl.kind === 'house') {
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.moveTo(x - 6, y + 14);
        ctx.lineTo(x + 8, y);
        ctx.lineTo(x + pl.w - 8, y);
        ctx.lineTo(x + pl.w + 6, y + 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(x + 6, y, pl.w - 12, 5);
        // Garis genteng halus
        ctx.strokeStyle = 'rgba(124, 45, 18, 0.45)';
        ctx.lineWidth = 1.4;
        for (let gx = x + 14; gx < x + pl.w - 10; gx += 14) {
          ctx.beginPath();
          ctx.moveTo(gx, y + 2);
          ctx.lineTo(gx - 3, y + 13);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x, y, pl.w, 12);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x, y, pl.w, 4);
      }

      // Jendela hangat
      ctx.fillStyle = '#fef08a';
      for (let wx = x + 16; wx < x + pl.w - 22; wx += 26) {
        ctx.fillRect(wx, y + 22, 14, 16);
      }
    } else if (pl.kind === 'boat' || pl.kind === 'trawler' || pl.kind === 'ship') {
      // Perahu / Kapal mengapung di permukaan air
      const hullH = pl.kind === 'ship' ? 42 : 30;
      const hullColor = pl.kind === 'ship' ? '#7f1d1d' : '#1e3a5f';
      ctx.fillStyle = hullColor;
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + pl.w + 6, y);
      ctx.lineTo(x + pl.w - 10, y + hullH);
      ctx.lineTo(x + 10, y + hullH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Garis dek & kabin kapal
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x, y, pl.w, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + pl.w * 0.14, y - 16, pl.w * 0.28, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + pl.w * 0.18, y - 12, pl.w * 0.2, 7);
    } else if (pl.kind === 'tower' || pl.kind === 'cabin') {
      // Menara kayu rimba / pos penjaga
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 12, y + 10, 10, pl.h);
      ctx.fillRect(x + pl.w - 22, y + 10, 10, pl.h);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 14);
      ctx.lineTo(x + pl.w - 16, y + 72);
      ctx.moveTo(x + pl.w - 16, y + 14);
      ctx.lineTo(x + 16, y + 72);
      ctx.stroke();
      // Dek kayu datar
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x, y, pl.w, 13);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x + 4, y, pl.w - 8, 3);
    } else if (pl.kind === 'cliff' || pl.kind === 'chalet') {
      // Tebing batu es / pondok salju
      ctx.fillStyle = pl.kind === 'chalet' ? '#7c4a2d' : '#475569';
      ctx.fillRect(x + 4, y + 8, pl.w - 8, pl.h);
      // Lapisan salju putih tebal di atas
      ctx.fillStyle = '#f1f5f9';
      roundRect(ctx, x - 2, y, pl.w + 4, 14, 6);
      ctx.fill();
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(x + 6, y + 10, pl.w - 12, 4);
      if (pl.kind === 'chalet') {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x + pl.w * 0.4, y + 26, 16, 16);
      }
    } else if (pl.kind === 'rig') {
      // Anjungan laut baja
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 14, y + 12, 12, pl.h);
      ctx.fillRect(x + pl.w - 26, y + 12, 12, pl.h);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(x, y, pl.w, 14);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x + 6, y, pl.w - 12, 4);
    } else {
      // Gedung pencakar langit Kota Malam
      const shades = ['#1e293b', '#1e1b4b', '#172554', '#27272a'];
      ctx.fillStyle = shades[pl.colorIdx % shades.length];
      ctx.fillRect(x, y, pl.w, pl.h);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 1, y + 1, pl.w - 2, pl.h);
      // Pinggir atap neon
      ctx.fillStyle = pl.kind === 'skyscraper-boss' ? '#f43f5e' : '#38bdf8';
      ctx.fillRect(x, y, pl.w, 5);
      // Deretan jendela menyala
      for (let wy = y + 16; wy < GROUND_Y - 12; wy += 18) {
        for (let wx = x + 10; wx < x + pl.w - 14; wx += 16) {
          const lit = ((wx + wy + pl.id * 11) % 3) !== 0;
          ctx.fillStyle = lit ? ((wx % 32 === 0) ? '#7dd3fc' : '#fde047') : '#0f172a';
          ctx.fillRect(wx, wy, 9, 10);
        }
      }
    }
    ctx.restore();
  }

  function drawLandingPad(pad, camX, time) {
    const x = pad.x - camX;
    if (x + pad.w < -40 || x > W + 40) return;

    ctx.save();
    // Penyangga landasan
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 10, pad.y + 12, pad.w - 20, pad.h);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, pad.y, pad.w, 16);

    // Garis keselamatan kuning-hitam & papan H terang
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 2, pad.y, pad.w - 4, 5);

    // Lampu suar hijau berkedip lembut di kedua ujung landasan
    const glow = 0.6 + (Supis.reducedMotion ? 0.3 : Math.sin(time * 5.5) * 0.35);
    ctx.fillStyle = 'rgba(74, 222, 128, ' + glow.toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(x + 8, pad.y - 3, 5, 0, Math.PI * 2);
    ctx.arc(x + pad.w - 8, pad.y - 3, 5, 0, Math.PI * 2);
    ctx.fill();

    // Tanda H besar jelas
    ctx.fillStyle = '#10b981';
    roundRect(ctx, x + pad.w / 2 - 22, pad.y + 18, 44, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', x + pad.w / 2, pad.y + 30);

    // Label kecil "ISI & TURUN" bila perlu
    if (round && (round.cabin > 0 || round.fuel < 40)) {
      ctx.fillStyle = '#fef08a';
      ctx.font = '700 15px Lexend, sans-serif';
      ctx.fillText(round.cabin > 0 ? 'ANTAR SINI!' : 'ISI BENSIN', x + pad.w / 2, pad.y - 16);
    }
    ctx.restore();
  }

  function drawCivilian(cv, camX, time) {
    if (cv.state === 'onboard' || cv.state === 'rescued') return;
    const x = cv.x - camX;
    if (x < -30 || x > W + 30) return;
    const y = cv.y;
    const shirts = ['#f97316', '#38bdf8', '#facc15', '#a855f7', '#4ade80'];
    const wave = Supis.reducedMotion ? 0.4 : Math.sin(cv.wavePhase) * 0.9;

    ctx.save();
    ctx.translate(x, y);

    // Kaki
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -10);
    ctx.lineTo(-4, -1);
    ctx.moveTo(3, -10);
    ctx.lineTo(4, -1);
    ctx.stroke();

    // Badan baju cerah
    ctx.fillStyle = shirts[cv.shirtIdx % shirts.length];
    roundRect(ctx, -6, -22, 12, 13, 4);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Tangan melambai minta tolong
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-5, -18);
    ctx.lineTo(-11, -24 + wave * 5);
    ctx.moveTo(5, -18);
    ctx.lineTo(11, -24 - wave * 5);
    ctx.stroke();

    // Kepala
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -27, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Penanda panah kuning di atas warga yang masih menunggu
    if (cv.state === 'waiting') {
      const bob = Supis.reducedMotion ? 0 : Math.sin(time * 5 + cv.id) * 3;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -39 + bob);
      ctx.lineTo(-6, -48 + bob);
      ctx.lineTo(6, -48 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFire(f, camX, time) {
    if (f.extinguished) return;
    const x = f.x - camX;
    if (x < -50 || x > W + 50) return;
    const y = f.y;
    const ratio = clamp(f.intensity / f.maxIntensity, 0.15, 1);
    const scale = (f.isBossFire ? 1.28 : 1.0) * (0.45 + ratio * 0.65);
    const flick = Supis.reducedMotion ? 0 : Math.sin(time * 16 + f.phase) * 4;

    ctx.save();
    ctx.translate(x, y);

    // Pijar oranye lembut di sekitar api
    const glow = ctx.createRadialGradient(0, -18 * scale, 4, 0, -18 * scale, 42 * scale);
    glow.addColorStop(0, 'rgba(255, 150, 40, 0.42)');
    glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -18 * scale, 42 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Lidah api luar (merah-jingga)
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-20 * scale, 0);
    ctx.quadraticCurveTo(-24 * scale, -24 * scale, -4 * scale + flick, -44 * scale);
    ctx.quadraticCurveTo(6 * scale, -24 * scale, 12 * scale - flick * 0.5, -36 * scale);
    ctx.quadraticCurveTo(24 * scale, -20 * scale, 20 * scale, 0);
    ctx.closePath();
    ctx.fill();

    // Lidah api tengah (oranye-kuning)
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-13 * scale, 0);
    ctx.quadraticCurveTo(-14 * scale, -18 * scale, flick * 0.6, -32 * scale);
    ctx.quadraticCurveTo(14 * scale, -18 * scale, 13 * scale, 0);
    ctx.closePath();
    ctx.fill();

    // Inti kuning cerah
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(-7 * scale, 0);
    ctx.quadraticCurveTo(0, -22 * scale, 7 * scale, 0);
    ctx.closePath();
    ctx.fill();

    // Bar kecil daya tahan api saat sedang disiram
    if (f.intensity < f.maxIntensity * 0.99) {
      const bw = 42;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      roundRect(ctx, -bw / 2, -52 * scale - 10, bw, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      roundRect(ctx, -bw / 2 + 1, -52 * scale - 9, (bw - 2) * ratio, 5, 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWaterSurface(surfaceY, chapter, camX, time) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, surfaceY, 0, DOCK_TOP);
    if (chapter === 4) {
      grad.addColorStop(0, 'rgba(14, 74, 110, 0.9)');
      grad.addColorStop(1, 'rgba(6, 28, 48, 0.98)');
    } else {
      grad.addColorStop(0, 'rgba(20, 116, 138, 0.86)');
      grad.addColorStop(1, 'rgba(12, 62, 82, 0.96)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, DOCK_TOP);
    for (let x = 0; x <= W + 24; x += 24) {
      const wave = Supis.reducedMotion ? 0 : Math.sin((x + camX) * 0.035 + time * 3.4) * (chapter === 4 ? 5 : 3);
      ctx.lineTo(x, surfaceY + wave);
    }
    ctx.lineTo(W, DOCK_TOP);
    ctx.closePath();
    ctx.fill();

    // Kilap buih permukaan air
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W + 24; x += 24) {
      const wave = Supis.reducedMotion ? 0 : Math.sin((x + camX) * 0.035 + time * 3.4) * (chapter === 4 ? 5 : 3);
      if (x === 0) ctx.moveTo(x, surfaceY + wave);
      else ctx.lineTo(x, surfaceY + wave);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawEdgeIndicators() {
    if (!round) return;
    const markers = [];

    // 1. Warga menunggu di luar layar
    for (let i = 0; i < round.civilians.length; i++) {
      const c = round.civilians[i];
      if (c.state !== 'waiting') continue;
      const sx = c.x - round.camX;
      if (sx < 10) markers.push({ side: 'left', y: clamp(c.y - 40, SKY_TOP + 34, GROUND_Y - 40), color: '#facc15', text: 'WARGA' });
      else if (sx > W - 10) markers.push({ side: 'right', y: clamp(c.y - 40, SKY_TOP + 34, GROUND_Y - 40), color: '#facc15', text: 'WARGA' });
    }

    // 2. Titik api menyala di luar layar
    for (let i = 0; i < round.fires.length; i++) {
      const f = round.fires[i];
      if (f.extinguished) continue;
      const sx = f.x - round.camX;
      if (sx < 10) markers.push({ side: 'left', y: clamp(f.y - 50, SKY_TOP + 66, GROUND_Y - 40), color: '#fb7185', text: 'API' });
      else if (sx > W - 10) markers.push({ side: 'right', y: clamp(f.y - 50, SKY_TOP + 66, GROUND_Y - 40), color: '#fb7185', text: 'API' });
    }

    // 3. Landasan H bila di luar layar dan pemain membawa warga / bensin rendah / air rendah
    const needPad = round.cabin > 0 || round.fuel < 42 || (round.totalFires > round.extinguished && round.water < 25);
    const padCenter = round.pad.x + round.pad.w * 0.5 - round.camX;
    if (needPad && (padCenter < 12 || padCenter > W - 12)) {
      markers.push({
        side: padCenter < 12 ? 'left' : 'right',
        y: SKY_TOP + 30,
        color: '#4ade80',
        text: 'H',
      });
    }

    // Gambar maksimal 1 penunjuk per tipe di tiap sisi agar bersih
    const drawn = new Set();
    ctx.save();
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      const key = m.side + ':' + m.text;
      if (drawn.has(key)) continue;
      drawn.add(key);
      const isLeft = m.side === 'left';
      const bw = 86;
      const bx = isLeft ? 8 : W - bw - 8;
      const by = m.y;
      roundRect(ctx, bx, by - 14, bw, 28, 8);
      ctx.fillStyle = 'rgba(10, 22, 38, 0.88)';
      ctx.fill();
      ctx.strokeStyle = m.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = m.color;
      ctx.textAlign = 'center';
      ctx.fillText((isLeft ? '< ' : '') + m.text + (isLeft ? '' : ' >'), bx + bw / 2, by + 1);
    }
    ctx.restore();
  }

  function drawTopBar(time) {
    if (!round) return;
    ctx.save();
    ctx.fillStyle = 'rgba(9, 21, 36, 0.86)';
    ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.fillRect(0, HUD_H - 2, W, 2);

    // 1. BENSIN (kiri)
    const fuelLow = round.fuel < 25;
    const blink = fuelLow && !Supis.reducedMotion && Math.floor(time * 8) % 2 === 0;
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = blink ? '#fca5a5' : '#fef08a';
    ctx.fillText('BBM', 10, 17);
    roundRect(ctx, 10, 29, 108, 16, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    const fW = Math.max(0, (round.fuel / 100) * 104);
    if (fW > 0) {
      roundRect(ctx, 12, 31, fW, 12, 4);
      ctx.fillStyle = fuelLow ? '#ef4444' : '#facc15';
      ctx.fill();
    }

    // 2. AIR PEMADAM
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('AIR', 128, 17);
    roundRect(ctx, 128, 29, 98, 16, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    const wW = Math.max(0, (round.water / 100) * 94);
    if (wW > 0) {
      roundRect(ctx, 130, 31, wW, 12, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
    }

    // 3. ANGIN (tengah kanan)
    ctx.textAlign = 'center';
    const windSpd = Math.round(Math.abs(round.wind.x));
    const windArrow = windSpd < 4 ? '=' : round.wind.x > 0 ? '>>' : '<<';
    ctx.fillStyle = windSpd >= 40 ? '#fde047' : '#cbd5e1';
    ctx.fillText('ANGIN', 274, 17);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(windArrow + ' ' + windSpd, 274, 37);

    // 4. KABIN & API
    ctx.fillStyle = '#86efac';
    ctx.fillText('KABIN ' + round.cabin + '/' + round.cabinCap, 362, 17);
    if (round.totalFires > 0) {
      const fireLeft = round.totalFires - round.extinguished;
      ctx.fillStyle = fireLeft > 0 ? '#fca5a5' : '#86efac';
      ctx.fillText('API ' + round.extinguished + '/' + round.totalFires, 362, 37);
    } else {
      ctx.fillStyle = '#fef08a';
      ctx.fillText('WARGA ' + round.rescued + '/' + round.totalCivilians, 362, 37);
    }

    // 5. NYAWA / KETAHANAN (3 bar hati/perisai kanan)
    for (let i = 0; i < MAX_HP; i++) {
      const hx = 426 + i * 18;
      const hy = 28;
      ctx.fillStyle = i < round.hp ? '#ef4444' : '#334155';
      ctx.beginPath();
      ctx.arc(hx, hy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = i < round.hp ? '#fef2f2' : '#475569';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBottomDock() {
    ctx.save();
    ctx.fillStyle = '#0a1829';
    ctx.fillRect(0, DOCK_TOP, W, H - DOCK_TOP);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.4)';
    ctx.fillRect(0, DOCK_TOP, W, 2);

    const isLeft = hasBtn('left') || shell.keys.has('ArrowLeft') || shell.keys.has('KeyA');
    const isRight = hasBtn('right') || shell.keys.has('ArrowRight') || shell.keys.has('KeyD');
    const isUp = hasBtn('up') || shell.keys.has('ArrowUp') || shell.keys.has('KeyW') || shell.keys.has('Space') || (round && round.heli.thrusting);
    const isSpray = hasBtn('spray') || shell.keys.has('ShiftLeft') || shell.keys.has('ShiftRight') || shell.keys.has('KeyF') || shell.keys.has('KeyE') || shell.keys.has('ArrowDown') || (round && round.heli.spraying);
    const hasFire = round && round.totalFires > round.extinguished;

    const btns = [
      { rect: BTN_LEFT, label: '< KIRI', active: isLeft, bg: '#1e3a5f', bgOn: '#2563eb', border: '#93c5fd' },
      { rect: BTN_RIGHT, label: 'KANAN >', active: isRight, bg: '#1e3a5f', bgOn: '#2563eb', border: '#93c5fd' },
      { rect: BTN_UP, label: 'NAIK', sub: 'Tahan', active: isUp, bg: '#991b1b', bgOn: '#ef4444', border: '#fde047' },
      { rect: BTN_SPRAY, label: 'AIR', sub: hasFire ? 'Padamkan' : 'Siap', active: isSpray, bg: hasFire ? '#0369a1' : '#1e293b', bgOn: '#0ea5e9', border: hasFire ? '#7dd3fc' : '#64748b' },
    ];

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < btns.length; i++) {
      const b = btns[i];
      roundRect(ctx, b.rect.x, b.rect.y, b.rect.w, b.rect.h, 12);
      ctx.fillStyle = b.active ? b.bgOn : b.bg;
      ctx.fill();
      ctx.strokeStyle = b.active ? '#ffffff' : b.border;
      ctx.lineWidth = b.active ? 2.6 : 1.6;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 17px Lexend, sans-serif';
      ctx.fillText(b.label, b.rect.x + b.rect.w / 2, b.sub ? b.rect.y + 24 : b.rect.y + b.rect.h / 2);
      if (b.sub) {
        ctx.fillStyle = '#e0f2fe';
        ctx.font = '600 14px Lexend, sans-serif';
        ctx.fillText(b.sub, b.rect.x + b.rect.w / 2, b.rect.y + 48);
      }
    }
    ctx.restore();
  }

  function render(time) {
    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    const chapter = round ? round.chapter : (campaign[Math.max(0, (shell.level || 1) - 1)].chapter);
    const camX = round ? round.camX : 0;

    // 1. Latar langit & gunung jauh
    if (bgCache) ctx.drawImage(bgCache, 0, 0);
    else {
      ctx.fillStyle = '#18344f';
      ctx.fillRect(0, 0, W, H);
    }

    // Kilat badai lembut di kejauhan (Babak 4, nonaktif saat reducedMotion)
    if (chapter === 4 && lightning > 0.02 && !Supis.reducedMotion) {
      ctx.fillStyle = 'rgba(224, 242, 254, ' + (lightning * 0.28).toFixed(2) + ')';
      ctx.fillRect(0, SKY_TOP, W, GROUND_Y - SKY_TOP);
    }

    // 2. Awan bergerak lembut
    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.scale(cl.scale, cl.scale);
      ctx.fillStyle = chapter === 2 ? 'rgba(254, 215, 170, ' + cl.alpha + ')' : 'rgba(241, 245, 249, ' + cl.alpha + ')';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.arc(18, -6, 22, 0, Math.PI * 2);
      ctx.arc(38, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Latar paralaks tengah
    drawParallaxScenery(chapter, camX, time);

    if (round) {
      // 4. Tanah dasar untuk babak darat
      if (!round.levelDef.hasWater) {
        ctx.fillStyle = chapter === 3 ? '#cbd5e1' : chapter === 5 ? '#090d1e' : '#2a1c15';
        ctx.fillRect(0, GROUND_Y, W, DOCK_TOP - GROUND_Y);
      }

      // 5. Bangunan / platform dunia
      for (let i = 0; i < round.platforms.length; i++) {
        drawPlatform(round.platforms[i], camX, chapter);
      }

      // 6. Landasan H
      drawLandingPad(round.pad, camX, time);

      // 7. Air banjir / laut bergelombang
      if (round.levelDef.hasWater) {
        drawWaterSurface(round.waterLevel, chapter, camX, time);
      }

      // 8. Warga menunggu / diangkat tali
      for (let i = 0; i < round.civilians.length; i++) {
        drawCivilian(round.civilians[i], camX, time);
      }

      // 9. Titik api
      for (let i = 0; i < round.fires.length; i++) {
        drawFire(round.fires[i], camX, time);
      }

      // 10. Tali penyelamat (winch) dari helikopter
      const h = round.heli;
      const hx = h.x - camX;
      if (h.winchLen > 4) {
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(hx, h.y + 12);
        const cv = h.winchTargetId ? round.civilians.find((c) => c.id === h.winchTargetId) : null;
        const tipX = cv ? cv.x - camX : hx;
        const tipY = cv ? cv.y - 16 : h.y + 12 + h.winchLen;
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 11. Tetesan air pemadam
      ctx.fillStyle = '#38bdf8';
      for (let i = 0; i < round.drops.length; i++) {
        const d = round.drops[i];
        const dx = d.x - camX;
        if (dx < -10 || dx > W + 10) continue;
        ctx.beginPath();
        ctx.ellipse(dx, d.y, 3.6, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 12. Efek sedot air saat meluncur rendah di permukaan air
      if (h.scooping) {
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(hx, h.y + 16);
        ctx.lineTo(hx, round.waterLevel);
        ctx.stroke();
      }

      // 13. Helikopter pemain (dengan skin aktif!)
      const sk = activeSkin || readSkin();
      const blink = h.invuln > 0 && Math.floor(time * 14) % 2 === 0;
      ctx.save();
      if (blink) ctx.globalAlpha = 0.52;
      sk.drawHeli(ctx, hx, h.y, h.tilt, h.facing, 1.0, time, {
        thrust: h.thrusting,
        onboard: round.cabin,
      });
      ctx.restore();

      // 14. Cuaca hidup (hujan miring, bara, salju, atau pita angin)
      const wx = round.wind.x;
      ctx.save();
      for (let i = 0; i < weatherDrops.length; i++) {
        const wd = weatherDrops[i];
        if (chapter === 1 || chapter === 4) {
          ctx.strokeStyle = chapter === 4 ? 'rgba(186, 230, 253, 0.5)' : 'rgba(224, 242, 254, 0.42)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(wd.x, wd.y);
          ctx.lineTo(wd.x + wx * 0.14 - 3, wd.y + 13);
          ctx.stroke();
        } else if (chapter === 2) {
          ctx.fillStyle = 'rgba(251, 146, 60, 0.72)';
          ctx.beginPath();
          ctx.arc(wd.x, wd.y, wd.size * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (chapter === 3) {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.76)';
          ctx.beginPath();
          ctx.arc(wd.x, wd.y, wd.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (Math.abs(wx) > 12) {
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.2)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(wd.x, wd.y);
          ctx.lineTo(wd.x + (wx > 0 ? 18 : -18), wd.y);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 15. Partikel percikan & uap putih
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const a = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x - camX, pt.y, pt.r * (pt.kind === 'steam' ? 1.4 - 0.4 * a : 0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 16. Teks melayang
      for (let i = 0; i < floaters.length; i++) {
        const fl = floaters[i];
        const a = clamp(fl.life / fl.maxLife, 0, 1);
        const fx = clamp(fl.x - camX, 74, W - 74);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '700 ' + fl.size + 'px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(9, 18, 32, 0.92)';
        ctx.strokeText(fl.text, fx, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fx, fl.y);
        ctx.restore();
      }

      // 17. Penunjuk panah tepi layar (warga / api / landasan H)
      drawEdgeIndicators();
      // 18. HUD atas & Panel tombol 2 jempol bawah
      drawTopBar(time);
    }

    drawBottomDock();
    ctx.restore();
  }

  /* ---------- Kontrol Sentuh (1 & 2 Jempol), Mouse & Keyboard ---------- */
  function hitRect(pt, rect) {
    return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
  }

  function hasBtn(name) {
    for (const v of btnPointers.values()) {
      if (v === name) return true;
    }
    return false;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (shell.state !== 'playing' || !round || round.done) return;
    ev.preventDefault();
    const pt = view.toLogical(ev);
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(ev.pointerId); } catch (err) { /* abaikan */ }
    }

    if (hitRect(pt, BTN_LEFT)) { btnPointers.set(ev.pointerId, 'left'); return; }
    if (hitRect(pt, BTN_RIGHT)) { btnPointers.set(ev.pointerId, 'right'); return; }
    if (hitRect(pt, BTN_UP)) { btnPointers.set(ev.pointerId, 'up'); return; }
    if (hitRect(pt, BTN_SPRAY)) { btnPointers.set(ev.pointerId, 'spray'); return; }

    // Mode 1 Jempol: sentuh/geser di langit
    if (pt.y < DOCK_TOP) {
      skyPointers.set(ev.pointerId, pt);
      activeSkyId = ev.pointerId;
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    if (!skyPointers.has(ev.pointerId)) return;
    const pt = view.toLogical(ev);
    skyPointers.set(ev.pointerId, pt);
  });

  function releasePointer(ev) {
    btnPointers.delete(ev.pointerId);
    skyPointers.delete(ev.pointerId);
    if (ev.pointerId === activeSkyId) {
      const remaining = [...skyPointers.keys()];
      activeSkyId = remaining.length ? remaining[remaining.length - 1] : null;
    }
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  shell.onKey((code) => {
    if (
      code === 'Space' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'KeyA' ||
      code === 'KeyD' ||
      code === 'KeyW' ||
      code === 'KeyS' ||
      code === 'KeyF' ||
      code === 'KeyE' ||
      code === 'KeyX' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight'
    ) {
      return true;
    }
    return false;
  });

  function applyHumanInput() {
    if (!round || Supis.bot) return;
    let steer = 0;
    if (shell.keys.has('ArrowLeft') || shell.keys.has('KeyA') || hasBtn('left')) steer -= 1;
    if (shell.keys.has('ArrowRight') || shell.keys.has('KeyD') || hasBtn('right')) steer += 1;

    let thrust = Boolean(
      shell.keys.has('ArrowUp') || shell.keys.has('KeyW') || shell.keys.has('Space') || hasBtn('up')
    );

    const spray = Boolean(
      shell.keys.has('ShiftLeft') ||
      shell.keys.has('ShiftRight') ||
      shell.keys.has('KeyF') ||
      shell.keys.has('KeyE') ||
      shell.keys.has('KeyX') ||
      shell.keys.has('ArrowDown') ||
      shell.keys.has('KeyS') ||
      hasBtn('spray')
    );

    // Mode 1 Jempol di langit: arahkan lembut ke posisi sentuh & naik jika disentuh
    if (activeSkyId !== null && skyPointers.has(activeSkyId)) {
      const sp = skyPointers.get(activeSkyId);
      const targetWorldX = sp.x + round.camX;
      const dx = targetWorldX - round.heli.x;
      if (steer === 0 && Math.abs(dx) > 14) {
        steer = clamp(dx / 92, -1, 1);
      }
      // Naik otomatis saat menahan langit kecuali jari sengaja sangat rendah di bawah heli
      if (sp.y <= round.heli.y + 72) {
        thrust = true;
      }
    }

    round.setControl({ steer, thrust, spray, autoSpray: true });
  }

  function updateAmbient(dt) {
    const calm = Boolean(Supis.reducedMotion);
    const wx = round ? round.wind.x : 18;
    const chapter = round ? round.chapter : 1;

    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      cl.x += (cl.speed + wx * 0.25) * dt * (calm ? 0.2 : 1);
      if (cl.x > W + 70) cl.x = -70;
      if (cl.x < -70) cl.x = W + 70;
    }

    for (let i = 0; i < weatherDrops.length; i++) {
      const wd = weatherDrops[i];
      const mult = calm ? 0.25 : 1;
      if (chapter === 2) {
        // Bara api naik perlahan
        wd.y -= wd.speed * 0.35 * dt * mult;
        wd.x += (wx * 0.6 + Math.sin(wd.phase + (round ? round.elapsed * 2 : 0)) * 18) * dt * mult;
        if (wd.y < SKY_TOP) { wd.y = GROUND_Y - 10; wd.x = fxRand() * W; }
      } else if (chapter === 3) {
        // Salju melayang miring
        wd.y += wd.speed * 0.38 * dt * mult;
        wd.x += (wx * 1.15 + Math.sin(wd.phase) * 16) * dt * mult;
        if (wd.y > GROUND_Y) { wd.y = SKY_TOP; wd.x = fxRand() * W; }
      } else {
        // Hujan miring
        wd.y += wd.speed * 1.45 * dt * mult;
        wd.x += (wx * 0.9 - 24) * dt * mult;
        if (wd.y > GROUND_Y) { wd.y = SKY_TOP; wd.x = fxRand() * W; }
      }
      if (wd.x > W + 10) wd.x = -10;
      if (wd.x < -10) wd.x = W + 10;
    }

    if (chapter === 4 && !calm) {
      lightning = Math.max(0, lightning - dt * 3.2);
      lightningTimer -= dt;
      if (lightningTimer <= 0) {
        lightning = 0.9;
        lightningTimer = 3.8 + fxRand() * 5.2;
      }
    } else {
      lightning = 0;
    }
  }

  function update(dt) {
    if (!round) return;
    applyHumanInput();
    round.update(dt);
    syncHud();
    updateAmbient(dt);

    if (rotorLoop) {
      rotorLoop.set({
        pitch: round.heli.grounded ? 0.72 : round.heli.thrusting ? 1.15 : 0.92,
        volume: round.heli.grounded ? 0.22 : round.heli.thrusting ? 0.44 : 0.32,
      });
    }

    if (shake > 0) shake = Math.max(0, shake - dt * 24);

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.kind === 'steam' ? -30 : 140) * dt;
      }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const fl = floaters[i];
      fl.life -= dt;
      fl.y -= 28 * dt;
      if (fl.life <= 0) floaters.splice(i, 1);
    }
  }

  shell.loop(update, render);

  /* ---------- Otak AI Battle (shell.bot) ---------- */
  let brain = {};
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!round || round.done) return;
      if (brain.round !== round) {
        brain = {
          round,
          thinkTimer: 0,
          goalX: round.heli.x,
          goalY: 220,
          mode: 'seek', // seek | pad | fire
          jitterX: 0,
          jitterY: 0,
          wobble: 0,
        };
      }

      const h = round.heli;
      const lvl = ai.level; // easy | medium | hard
      brain.thinkTimer -= dt;
      brain.wobble += dt * (lvl === 'easy' ? 2.4 : 1.5);

      const desiredBatch = lvl === 'hard' ? round.cabinCap : lvl === 'medium' ? 2 : 1;
      const refuelAt = lvl === 'hard' ? 26 : lvl === 'medium' ? 36 : 56;
      const waitingCivs = round.civilians.filter((c) => c.state === 'waiting' || c.state === 'hoisting');
      const activeFires = round.fires.filter((f) => !f.extinguished);

      if (brain.thinkTimer <= 0) {
        brain.thinkTimer = lvl === 'easy'
          ? 0.95 + ai.rand() * 0.55
          : lvl === 'medium'
            ? 0.24 + ai.rand() * 0.16
            : 0.07 + ai.rand() * 0.05;
        const err = lvl === 'easy' ? 76 : lvl === 'medium' ? 22 : 3;
        brain.jitterX = (ai.rand() - 0.5) * err;
        brain.jitterY = (ai.rand() - 0.5) * err * 0.65;

        const padCx = round.pad.x + round.pad.w * 0.5;
        const mustLand =
          round.fuel < refuelAt ||
          (round.cabin >= desiredBatch) ||
          (round.cabin > 0 && waitingCivs.length === 0) ||
          (activeFires.length > 0 && round.water < 18) ||
          (h.grounded && (round.fuel < 94 || (activeFires.length > 0 && round.water < 94)));

        if (mustLand) {
          brain.mode = 'pad';
          brain.goalX = padCx;
          brain.goalY = round.pad.y - 24;
        } else {
          // Pilih target terdekat antara warga menunggu & api menyala
          let bestFire = null;
          let bestFireDist = Infinity;
          if (round.water >= 18) {
            for (let i = 0; i < activeFires.length; i++) {
              const d = Math.abs(activeFires[i].x - h.x);
              if (d < bestFireDist) { bestFireDist = d; bestFire = activeFires[i]; }
            }
          }
          let bestCiv = null;
          let bestCivDist = Infinity;
          if (round.cabin < round.cabinCap) {
            for (let i = 0; i < waitingCivs.length; i++) {
              const d = Math.abs(waitingCivs[i].x - h.x);
              if (d < bestCivDist) { bestCivDist = d; bestCiv = waitingCivs[i]; }
            }
          }

          if (bestFire && (!bestCiv || bestFireDist < bestCivDist * 0.9)) {
            brain.mode = 'fire';
            brain.goalX = bestFire.x;
            brain.goalY = bestFire.y - 108;
          } else if (bestCiv) {
            brain.mode = 'seek';
            brain.goalX = bestCiv.x;
            brain.goalY = bestCiv.y - 78;
          } else {
            brain.mode = 'pad';
            brain.goalX = padCx;
            brain.goalY = round.pad.y - 24;
          }
        }
      }

      // Pastikan terbang cukup tinggi melintasi gedung/atap sebelum turun ke target
      let safeY = brain.goalY + brain.jitterY;
      const distToGoalX = Math.abs(brain.goalX - h.x);
      if (distToGoalX > 72) {
        let highestObs = GROUND_Y;
        const minX = Math.min(h.x, brain.goalX) - 24;
        const maxX = Math.max(h.x, brain.goalX) + 24;
        for (let i = 0; i < round.platforms.length; i++) {
          const pl = round.platforms[i];
          if (pl.x + pl.w > minX && pl.x < maxX && pl.y < highestObs) {
            highestObs = pl.y;
          }
        }
        safeY = Math.min(safeY, highestObs - 74);
      }
      safeY = clamp(safeY, SKY_TOP + 40, GROUND_Y - 36);

      // Kendali PD halus mengikuti tingkat keahlian AI
      const tx = brain.goalX + brain.jitterX + (lvl === 'easy' ? Math.sin(brain.wobble) * 46 : 0);
      const dx = tx - h.x;
      const kd = lvl === 'hard' ? 0.44 : lvl === 'medium' ? 0.34 : 0.14;
      const maxSteer = lvl === 'easy' ? 0.42 : lvl === 'medium' ? 0.78 : 1.0;
      const steer = clamp((dx - h.vx * kd) / 62, -maxSteer, maxSteer);

      let thrust = false;
      if (brain.mode === 'pad' && distToGoalX < 34) {
        // Mendarat mulus di Landasan H
        if (h.grounded) {
          thrust = false;
        } else {
          // Rem kecepatan turun agar mendarat empuk
          thrust = h.vy > (lvl === 'easy' ? 70 : 88);
        }
      } else {
        const wantVy = clamp((safeY - h.y) * (lvl === 'hard' ? 3.2 : lvl === 'medium' ? 2.4 : 1.7), -170, 120);
        thrust = h.vy > wantVy - (lvl === 'easy' ? 22 : 6);
      }

      const overFire = brain.mode === 'fire' && distToGoalX < 54 && round.water > 0;
      round.setControl({
        steer,
        thrust,
        spray: overFire && (lvl !== 'easy' || ai.rand() < 0.55),
        autoSpray: true,
      });
    });
  }

  shell.ready();
})();
