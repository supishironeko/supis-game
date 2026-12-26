/* Serbu Bintang — 360° Arena Auto-Fire Wave Survivor dengan Upgrade Roguelite, Overdrive Supernova & 50 Sektor Kosmik (5 Babak).
   Vanilla JS (IIFE, 'use strict'), tanpa Path2D, kontrol mulus desktop & mobile. */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;

  const Supis = window.Supis;
  const TAU = Math.PI * 2;
  const W = 480;
  const H = 680;

  // Batas arena dek kosmik di bawah HUD kanvas atas
  const ARENA = { x: 14, y: 66, w: 452, h: 600 };
  const DASH_BTN = { x: 420, y: 616, r: 34 };

  // Definisi 8 suara Web Audio kustom
  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'serbu-fire': [
        ['triangle', 920, 410, 0.055, 0.16, 0],
        ['square', 640, 290, 0.04, 0.06, 0],
      ],
      'serbu-hit': [
        ['noise', 1800, 520, 0.05, 0.18, 0],
        ['triangle', 320, 140, 0.065, 0.16, 0],
      ],
      'serbu-xp': [
        ['sine', 980, 1420, 0.07, 0.16, 0],
        ['triangle', 1480, 1760, 0.05, 0.09, 0.03],
      ],
      'serbu-lvl': [
        ['triangle', 523, 523, 0.08, 0.24, 0],
        ['triangle', 659, 659, 0.08, 0.24, 0.07],
        ['triangle', 784, 784, 0.09, 0.24, 0.14],
        ['square', 1047, 1319, 0.22, 0.13, 0.22],
      ],
      'serbu-dash': [
        ['noise', 900, 3200, 0.16, 0.26, 0],
        ['sine', 260, 880, 0.14, 0.2, 0],
      ],
      'serbu-zap': [
        ['sawtooth', 1400, 480, 0.09, 0.14, 0],
        ['noise', 4200, 1600, 0.09, 0.2, 0.01],
        ['square', 960, 320, 0.07, 0.1, 0.05],
      ],
      'serbu-hurt': [
        ['sawtooth', 320, 95, 0.18, 0.22, 0],
        ['noise', 1100, 180, 0.16, 0.34, 0],
      ],
      'serbu-boss': [
        ['sawtooth', 165, 110, 0.32, 0.24, 0],
        ['sawtooth', 130, 82, 0.42, 0.26, 0.26],
        ['noise', 700, 180, 0.5, 0.28, 0.12],
      ],
      'serbu-overdrive': [
        ['triangle', 440, 880, 0.14, 0.24, 0],
        ['sine', 880, 1320, 0.16, 0.22, 0.08],
        ['sine', 1320, 1760, 0.24, 0.24, 0.16],
        ['noise', 3200, 1200, 0.22, 0.18, 0.05],
      ],
      'serbu-nova': [
        ['sine', 520, 160, 0.2, 0.24, 0],
        ['noise', 2400, 420, 0.18, 0.22, 0.02],
      ],
    });
  }

  function playSound(cue, pitch) {
    if (Supis.sound && Supis.sound.play) Supis.sound.play(cue, pitch);
  }

  // 3 Tingkat Kesulitan
  const DIFFS = {
    easy: {
      label: 'Santai',
      heroHp: 130,
      enemyHpMult: 0.8,
      enemySpeedMult: 0.8,
      spawnMult: 0.85,
      scoreMult: 1.0,
    },
    normal: {
      label: 'Normal',
      heroHp: 100,
      enemyHpMult: 1.0,
      enemySpeedMult: 1.0,
      spawnMult: 1.0,
      scoreMult: 1.0,
    },
    hard: {
      label: 'Huru-Hara',
      heroHp: 85,
      enemyHpMult: 1.1,
      enemySpeedMult: 1.1,
      spawnMult: 1.22,
      scoreMult: 1.35,
    },
  };

  // 8 Jenis Upgrade Tengah Ronde
  const UPGRADES = [
    {
      id: 'multishot',
      name: 'Meriam Ganda',
      short: '+1 Peluru',
      desc: '+1 peluru tiap tembakan meriam',
      color: '#ff527b',
      max: 5,
    },
    {
      id: 'orbit',
      name: 'Pedang Orbit',
      short: '+1 Bilah',
      desc: '+1 bilah pedang menebas di sekitar',
      color: '#ffd24c',
      max: 5,
    },
    {
      id: 'chain',
      name: 'Rantai Petir',
      short: 'Petir x3',
      desc: 'Sambaran petir berkala ke 3+ musuh',
      color: '#4de3ff',
      max: 5,
    },
    {
      id: 'firerate',
      name: 'Tembakan Cepat',
      short: '+25% Laju',
      desc: '+25% kecepatan tembak meriam',
      color: '#ff9642',
      max: 5,
    },
    {
      id: 'nova',
      name: 'Ledakan Nova',
      short: 'Cincin AoE',
      desc: 'Gelombang plasma menghantam musuh sekitar',
      color: '#ff66e0',
      max: 5,
    },
    {
      id: 'missile',
      name: 'Rudal Pelacak',
      short: 'Rudal Homing',
      desc: 'Luncurkan rudal bintang pengejar musuh',
      color: '#7cff6b',
      max: 5,
    },
    {
      id: 'magnet',
      name: 'Magnet & Laju',
      short: 'Sedot +45%',
      desc: '+45% jangkauan sedot XP & +15% laju',
      color: '#c77dff',
      max: 5,
    },
    {
      id: 'heal',
      name: 'Pulih & Perisai',
      short: '+30 HP',
      desc: 'Pulihkan +30 HP & dorong musuh menjauh',
      color: '#4dff9c',
      max: 99,
    },
  ];

  // 50 Sektor Kosmik unik dalam 5 Babak (Mini-Bos tiap kelipatan 5, Bos Besar di 10/20/30/40/50)
  const SECTOR_META = [
    // === BABAK 1: SABUK PERINTIS (Lv 1–10) ===
    { name: 'Dek Pengintaian', goal: 'Bertahan 45 detik dan kumpulkan kristal XP untuk memilih upgrade pertama.' },
    { name: 'Sabuk Asteroid', goal: 'Tahan gelombang Pengisi Cepat dan isi bilah Overdrive Supernova.' },
    { name: 'Gerbang Orbit', goal: 'Bertahan dari kepungan 360° dan manfaatkan Dash kebal saat terdesak.' },
    { name: 'Menara Sinyal', goal: 'Padukan Meriam Ganda dengan Pedang Orbit untuk membersihkan kawanan.' },
    { name: 'Pos Meriam', goal: 'Hadapi Drone Penembak serta Mini-Bos Elit perdana di Pos Meriam!' },
    { name: 'Stasiun Komet', goal: 'Hindari peluru plasma sambil menyedot kristal XP untuk naik level cepat.' },
    { name: 'Baja Kosmik', goal: 'Hancurkan Pelindung Baja untuk XP ungu raksasa dan aktifkan Overdrive.' },
    { name: 'Lorong Satelit', goal: 'Kuasai manuver melingkar di antara peluru plasma dan barisan baja.' },
    { name: 'Kubah Perintis', goal: 'Siapkan kombinasi senjata terbaik sebelum menghadapi Bos Babak 1.' },
    { name: 'Benteng Penjaga Orbit', goal: 'BOS BABAK 1: Bertahan di benteng lalu tumbangkan Bos Penjaga Orbit!', boss: { name: 'Penjaga Orbit', hp: 460, speed: 60, fireCd: 1.95, spread: 8, color: '#ff4770' } },

    // === BABAK 2: NEBULA PLASMA (Lv 11–20) ===
    { name: 'Pinggir Nebula', goal: 'Masuki Nebula Plasma dan uji upgrade Ledakan Nova serta Rudal Pelacak.' },
    { name: 'Lorong Plasma', goal: 'Tembus hujan peluru plasma dan barisan pelindung baja tanpa celah.' },
    { name: 'Kubah Nebula', goal: 'Kuasai arena Kubah Nebula menghadapi formasi serangan berlapis.' },
    { name: 'Jembatan Foton', goal: 'Gunakan Mode Overdrive untuk menyapu drone penembak secara kilat.' },
    { name: 'Gardu Elit Nebula', goal: 'Tumbangkan Mini-Bos Elit di tengah badai plasma Gardu Nebula!' },
    { name: 'Lintasan Kilat', goal: 'Baca garis merah Penyerbu Dash sebelum mereka melesat ke arahmu.' },
    { name: 'Awan Ion Biru', goal: 'Kombinasikan Rantai Petir dan Rudal Pelacak di Awan Ion Biru.' },
    { name: 'Menara Reaktor', goal: 'Jaga jarak dari Pelindung Baja sambil menghancurkan penembak tepi.' },
    { name: 'Pintu Komandan', goal: 'Bertahan melewati serangan Penyerbu Dash menuju arena Bos Babak 2.' },
    { name: 'Markas Komandan Plasma', goal: 'BOS BABAK 2: Kalahkan Bos Komandan Plasma dengan hujan peluru kipas!', boss: { name: 'Komandan Plasma', hp: 580, speed: 66, fireCd: 1.8, spread: 9, color: '#38e4ff', canDash: false } },

    // === BABAK 3: BADAI DELIMA (Lv 21–30) ===
    { name: 'Gerbang Delima', goal: 'Masuki sektor merah delima dengan kepungan drone dan penyerbu agresif.' },
    { name: 'Benteng Elit', goal: 'Hancurkan pasukan elit dan ubah kristal ungu menjadi Ledakan Nova.' },
    { name: 'Medan Badai', goal: 'Lewati badai Penyerbu Dash menggunakan Dash kebal di saat genting.' },
    { name: 'Lembah Meteorit', goal: 'Serap XP beruntun untuk menyalakan Supernova Overdrive dua kali!' },
    { name: 'Pos Panglima', goal: 'Kalahkan Mini-Bos Elit ganda dan rebut medkit darurat di Pos Panglima!' },
    { name: 'Cincin Kristal Merah', goal: 'Putar arena 360° sambil menghujani gerombolan dengan Rudal Pelacak.' },
    { name: 'Terowongan Pulsar', goal: 'Tembus kepungan penembak plasma dan pengisi cepat di Terowongan Pulsar.' },
    { name: 'Kawah Delima', goal: 'Pecahkan formasi baja lapis demi lapis di pinggir Kawah Delima.' },
    { name: 'Pelataran Panglima', goal: 'Kumpulkan upgrade puncak menjelang duel sengit melawan Panglima Delima.' },
    { name: 'Tahta Panglima Delima', goal: 'BOS BABAK 3: Hindari serbuan dash dan tumbangkan Bos Panglima Delima!', boss: { name: 'Panglima Delima', hp: 700, speed: 70, fireCd: 1.7, spread: 10, color: '#ff5277', canDash: true } },

    // === BABAK 4: BENTENG TITAN (Lv 31–40) ===
    { name: 'Perbatasan Titan', goal: 'Masuki wilayah baja Titan: prioritaskan daya hancur tinggi sejak awal.' },
    { name: 'Cincin Titan', goal: 'Pecahkan kepungan pelindung baja tebal dengan Rantai Petir & Nova.' },
    { name: 'Galangan Mecha', goal: 'Bertahan di galangan tempur penuh Penyerbu Dash dan penembak elit.' },
    { name: 'Menara Gravitasi', goal: 'Gunakan Magnet & Laju agar tidak ada kristal XP yang tertinggal.' },
    { name: 'Bilik Titan Elit', goal: 'Tumbangkan pengawal Mini-Bos Elit di pusat Bilik Titan!' },
    { name: 'Jalur Superkonduktor', goal: 'Rangkai sambaran petir dan tembakan cepat selama gelombang padat.' },
    { name: 'Kubah Baja Purba', goal: 'Hadapi komposisi semua jenis musuh secara serentak di Kubah Baja.' },
    { name: 'Gerbang Kronos', goal: 'Tahan serangan tanpa henti sambil menjaga HP tinggi untuk 3 bintang.' },
    { name: 'Koridor Pengawal', goal: 'Bersihkan pasukan pengawal elit sebelum Titan Kronos turun ke arena.' },
    { name: 'Benteng Titan Kronos', goal: 'BOS BABAK 4: Tumbangkan Bos Titan Kronos beserta pasukan pengawalnya!', boss: { name: 'Titan Kronos', hp: 840, speed: 73, fireCd: 1.62, spread: 11, color: '#c77dff', canDash: true, summons: true } },

    // === BABAK 5: SINGGASANA SUPERNOVA (Lv 41–50) ===
    { name: 'Gerbang Supernova', goal: 'Masuki Babak Akhir: bertahan di gerbang cahaya penuh musuh kecepatan tinggi!' },
    { name: 'Lautan Bintang Jatuh', goal: 'Nyalakan Mode Overdrive berulang kali untuk membelah gelombang kosmik.' },
    { name: 'Orbit Matahari Kembar', goal: 'Hindari tembakan silang dan balas dengan hujan Meriam Ganda & Rudal.' },
    { name: 'Menara Cahaya Abadi', goal: 'Perkuat Pedang Orbit dan Ledakan Nova untuk pertahanan jarak dekat.' },
    { name: 'Pos Pengawal Kaisar', goal: 'Runtuhkan dua Mini-Bos Elit penjaga gerbang menuju Kaisar Supernova!' },
    { name: 'Badai Kosmos Puncak', goal: 'Kuasai arena tersengit menghadapi kombinasi lengkap drone, tank & dasher.' },
    { name: 'Cincin Galaksi Emas', goal: 'Kejar skor tertinggi lewat rentetan kill Overdrive di Cincin Galaksi.' },
    { name: 'Jembatan Bintang Akhir', goal: 'Pertahankan HP di atas 80% di jembatan terakhir menuju singgasana.' },
    { name: 'Gerbang Kaisar', goal: 'Ujian pra-final: tahan serbuan seluruh armada elit Kaisar Supernova!' },
    { name: 'Singgasana Supernova', goal: 'BOS BABAK 5 (FINAL): Tahan badai kosmos dan tumbangkan Kaisar Supernova!', boss: { name: 'Kaisar Supernova', hp: 980, speed: 76, fireCd: 1.55, spread: 12, color: '#ffd24c', canDash: true, summons: true } },
  ];

  const LEVELS = SECTOR_META.map((m, idx) => {
    const lv = idx + 1;
    const act = Math.floor(idx / 10) + 1;
    const isBoss = lv % 10 === 0;
    const isMini5 = lv % 5 === 0;
    const duration = Math.min(64, 42 + Math.floor(idx * 0.45) + (isBoss ? 4 : 0));

    let weights;
    if (lv <= 4) {
      weights = { drone: Math.max(46, 82 - idx * 9), rusher: Math.min(54, 18 + idx * 9) };
    } else if (lv <= 6) {
      weights = { drone: 46, rusher: 28, shooter: 26 };
    } else if (lv <= 15) {
      weights = { drone: 36, rusher: 26, shooter: 22, tank: 16 };
    } else {
      const dashW = Math.min(20, 12 + Math.floor((lv - 16) / 5));
      const tankW = Math.min(18, 12 + Math.floor((lv - 16) / 6));
      weights = {
        drone: Math.max(20, 34 - act * 2),
        rusher: 22,
        shooter: 18 + Math.min(3, act - 2),
        tank: tankW,
        dasher: dashW,
      };
    }

    const miniBossAt = [];
    if (isMini5) {
      miniBossAt.push(Math.round(duration * 0.52));
    }
    if ((lv >= 25 && isMini5) || lv === 45 || lv === 49 || lv === 50) {
      miniBossAt.push(Math.round(duration * 0.25));
    }

    return {
      name: m.name,
      goal: m.goal,
      act,
      boss: m.boss || null,
      isBoss,
      duration,
      spawnRate: Math.max(0.66, 1.24 - idx * 0.0118),
      maxEnemies: Math.min(32, 16 + Math.floor(idx * 0.33)),
      weights,
      miniBossAt,
      hpScale: +(0.85 + idx * 0.0155).toFixed(2),
      speedScale: +(0.9 + idx * 0.0052).toFixed(2),
      targetScore: Math.round(800 + idx * 115 + (isBoss ? 700 : 0)),
    };
  });

  // Bintang latar statis deterministik
  const BG_STARS = [];
  for (let i = 0; i < 42; i++) {
    BG_STARS.push({
      x: ((i * 97 + 31) % (W - 24)) + 12,
      y: ((i * 151 + 47) % (H - 80)) + 72,
      r: (i % 3 === 0 ? 1.8 : 1.1),
      phase: i * 1.17,
      tint: i % 4 === 0 ? '#ffd86b' : i % 3 === 0 ? '#ff8aa8' : '#d6c2ff',
    });
  }

  // Kartu layout saat naik level (3 kartu rapi di tengah kanvas)
  const CARD_RECTS = [
    { x: 24, y: 214, w: 432, h: 102 },
    { x: 24, y: 332, w: 432, h: 102 },
    { x: 24, y: 450, w: 432, h: 102 },
  ];

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function distSq(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return dx * dx + dy * dy;
  }

  function roundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawHex(ctx, cx, cy, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (rot || 0) + (i * TAU) / 6;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawStar(ctx, x, y, outerR, innerR, points, rot, fill) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const rr = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function formatTimer(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  // State utama permainan
  let state = null;
  let currentLevelIndex = 0;
  let currentDiffKey = 'normal';
  let elapsedRender = 0;

  // Joystick virtual pointer
  const joy = {
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
  };
  let hoveredCard = -1;

  function activeSkin() {
    if (Supis.skins && Supis.skins.data) {
      const d = Supis.skins.data('serbu-bintang');
      if (d) return d;
    }
    return {
      id: 'perintis',
      color: '#ff426b',
      secondary: '#ffd257',
      accent: '#78f3ff',
      sparkColors: ['#ffd86b', '#ff547d', '#fff4cc'],
      bulletColor: '#ffd96b',
      dashColor: '#ff6e94',
      drawHero(ctx, x, y, r) {
        ctx.fillStyle = '#ff426b';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      },
      drawBullet(ctx, x, y, a, r) {
        ctx.fillStyle = '#ffd96b';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      },
      drawBlade(ctx, x, y, a, r) {
        ctx.fillStyle = '#ffd86b';
        ctx.beginPath();
        ctx.arc(x, y, r * 0.6, 0, TAU);
        ctx.fill();
      },
      drawDashGhost() {},
      drawSpark() {},
    };
  }

  function xpRequiredFor(lvl) {
    return Math.round(45 + (lvl - 1) * 30 + Math.pow(lvl - 1, 1.3) * 10);
  }

  function makeState(levelIndex, diffKey) {
    const lv = LEVELS[levelIndex] || LEVELS[0];
    const diff = DIFFS[diffKey] || DIFFS.normal;
    return {
      levelIndex,
      level: lv,
      diffKey,
      diff,
      time: 0,
      timeLeft: lv.duration,
      score: 0,
      kills: 0,
      bossSpawned: false,
      bossDefeated: false,
      bossBanner: 0,
      miniBossTriggers: (lv.miniBossAt || []).slice(),
      spawnTimer: 0.25,
      scoreTick: 0,
      xpPitchCombo: 0,
      xpComboTimer: 0,
      overdriveCharge: 0,
      overdriveTimer: 0,
      overdriveBanner: 0,
      shake: 0,
      hero: {
        x: W / 2,
        y: ARENA.y + ARENA.h * 0.56,
        r: 15,
        hp: diff.heroHp,
        maxHp: diff.heroHp,
        speed: 192,
        aimAngle: -Math.PI / 2,
        moveAngle: -Math.PI / 2,
        moving: false,
        fireCd: 0.15,
        recoil: 0,
        dashTimer: 0,
        dashCd: 0,
        dashMaxCd: 3.2,
        dashVx: 0,
        dashVy: 0,
        invuln: 0.6,
        hitFlash: 0,
        xp: 0,
        xpNeed: xpRequiredFor(1),
        lvl: 1,
        magnetRadius: 104,
        orbitAngle: 0,
        chainCd: 1.5,
        novaCd: 2.2,
        missileCd: 1.8,
        upgrades: {
          multishot: 0,
          orbit: 0,
          chain: 0,
          firerate: 0,
          nova: 0,
          missile: 0,
          magnet: 0,
          heal: 0,
        },
      },
      upgradeMenu: {
        active: false,
        cards: [],
        pendingLevels: 0,
        openedAt: 0,
      },
      enemies: [],
      bullets: [],
      missiles: [],
      enemyBullets: [],
      gems: [],
      medkits: [],
      particles: [],
      ghosts: [],
      bolts: [],
      rings: [],
      popups: [],
      nextEnemyId: 1,
    };
  }

  function resetJoystick() {
    joy.active = false;
    joy.pointerId = null;
    joy.dx = 0;
    joy.dy = 0;
  }

  function addShake(amount) {
    if (!state || Supis.reducedMotion) return;
    state.shake = Math.min(10, Math.max(state.shake, amount));
  }

  function addPopup(x, y, text, color) {
    if (!state) return;
    if (state.popups.length > 24) state.popups.shift();
    state.popups.push({ x, y, text, color: color || '#ffd86b', life: 0.85, maxLife: 0.85 });
  }

  function addRing(x, y, maxR, color) {
    if (!state) return;
    state.rings.push({ x, y, r: 10, maxR, color, life: 0.42, maxLife: 0.42 });
  }

  function spawnParticles(x, y, count, colors, speedMin, speedMax, sizeMin, sizeMax) {
    if (!state) return;
    const maxCap = Supis.reducedMotion ? 32 : 95;
    for (let i = 0; i < count; i++) {
      if (state.particles.length >= maxCap) state.particles.shift();
      const a = flair() * TAU;
      const spd = speedMin + flair() * (speedMax - speedMin);
      const life = 0.25 + flair() * 0.35;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: sizeMin + flair() * (sizeMax - sizeMin),
        rot: flair() * TAU,
        vrot: (flair() - 0.5) * 9,
        color: colors[i % colors.length],
        life,
        maxLife: life,
        alpha: 1,
      });
    }
  }

  function pickEnemyType(weights) {
    let total = 0;
    const keys = Object.keys(weights);
    for (const k of keys) total += weights[k];
    let r = Math.random() * total;
    for (const k of keys) {
      r -= weights[k];
      if (r <= 0) return k;
    }
    return keys[0] || 'drone';
  }

  function randomEdgePos(pad) {
    const side = Math.floor(Math.random() * 4);
    if (side === 0) return { x: ARENA.x + pad + Math.random() * (ARENA.w - pad * 2), y: ARENA.y + pad };
    if (side === 1) return { x: ARENA.x + pad + Math.random() * (ARENA.w - pad * 2), y: ARENA.y + ARENA.h - pad };
    if (side === 2) return { x: ARENA.x + pad, y: ARENA.y + pad + Math.random() * (ARENA.h - pad * 2) };
    return { x: ARENA.x + ARENA.w - pad, y: ARENA.y + pad + Math.random() * (ARENA.h - pad * 2) };
  }

  function spawnEnemy(type, posOverride) {
    if (!state) return null;
    const lv = state.level;
    const diff = state.diff;
    const hpMul = lv.hpScale * diff.enemyHpMult;
    const spdMul = lv.speedScale * diff.enemySpeedMult;

    let pos = posOverride;
    if (!pos) {
      for (let tries = 0; tries < 8; tries++) {
        const cand = randomEdgePos(18);
        if (distSq(cand.x, cand.y, state.hero.x, state.hero.y) > 130 * 130) {
          pos = cand;
          break;
        }
      }
      if (!pos) pos = randomEdgePos(18);
    }

    const base = {
      id: state.nextEnemyId++,
      type,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      r: 12,
      hp: 24,
      maxHp: 24,
      speed: 74,
      damage: 11,
      score: 25,
      xp: 12,
      hitFlash: 0,
      bladeCd: 0,
      fireCd: 1.4 + Math.random() * 0.8,
      dashState: 'chase',
      dashTimer: 0,
      dashAngle: 0,
      rot: flair() * TAU,
      isBoss: false,
      isMiniBoss: false,
      name: '',
      color: '#ff5277',
    };

    if (type === 'drone') {
      base.r = 11.5;
      base.hp = Math.round(22 * hpMul);
      base.speed = 76 * spdMul;
      base.damage = 10;
      base.score = 25;
      base.xp = 12;
      base.color = '#ff5978';
    } else if (type === 'rusher') {
      base.r = 10.5;
      base.hp = Math.round(16 * hpMul);
      base.speed = 114 * spdMul;
      base.damage = 12;
      base.score = 35;
      base.xp = 15;
      base.color = '#ff44cc';
    } else if (type === 'shooter') {
      base.r = 13.5;
      base.hp = Math.round(34 * hpMul);
      base.speed = 64 * spdMul;
      base.damage = 12;
      base.score = 55;
      base.xp = 22;
      base.fireCd = 1.5 + Math.random() * 0.9;
      base.color = '#38e4ff';
    } else if (type === 'tank') {
      base.r = 19;
      base.hp = Math.round(92 * hpMul);
      base.speed = 46 * spdMul;
      base.damage = 18;
      base.score = 95;
      base.xp = 56;
      base.color = '#b270ff';
    } else if (type === 'dasher') {
      base.r = 13;
      base.hp = Math.round(36 * hpMul);
      base.speed = 70 * spdMul;
      base.damage = 14;
      base.score = 75;
      base.xp = 28;
      base.color = '#ff8c38';
    } else if (type === 'miniboss') {
      base.r = 25;
      base.hp = Math.round(240 * hpMul);
      base.speed = 58 * spdMul;
      base.damage = 20;
      base.score = 360;
      base.xp = 120;
      base.fireCd = 1.7;
      base.isMiniBoss = true;
      base.name = 'Mini-Bos Elit';
      base.color = '#d957ff';
    } else if (type === 'boss') {
      const b = lv.boss || { name: 'Bos Sektor', hp: 620, speed: 68, fireCd: 1.7, spread: 8, color: '#ff3864' };
      base.r = 35;
      base.hp = Math.round(b.hp * diff.enemyHpMult);
      base.speed = b.speed * diff.enemySpeedMult;
      base.damage = 24;
      base.score = 1200;
      base.xp = 180;
      base.fireCd = 1.4;
      base.bossCfg = b;
      base.patternStep = 0;
      base.isBoss = true;
      base.name = b.name;
      base.color = b.color;
    }

    base.maxHp = base.hp;
    state.enemies.push(base);
    return base;
  }

  function spawnBoss() {
    if (!state || state.bossSpawned) return;
    state.bossSpawned = true;
    state.bossBanner = 2.4;
    // Bersihkan peluru musuh lama agar pertarungan bos dimulai adil
    state.enemyBullets.length = 0;
    // Dorong musuh kecil menjauh dari tengah atas
    for (const e of state.enemies) {
      if (e.y < ARENA.y + 150) e.y = ARENA.y + 160;
    }
    const bossX = ARENA.x + ARENA.w / 2;
    const bossY = ARENA.y + 82;
    spawnEnemy('boss', { x: bossX, y: bossY });
    addRing(bossX, bossY, 120, '#ffd24c');
    addShake(7);
    playSound('serbu-boss');
    shell.setHud('time', 'BOS');
  }

  function dropGem(x, y, xp, tier) {
    if (!state) return;
    if (state.gems.length > 90) {
      // Gabungkan XP ke kristal tertua agar tidak membebani performa
      state.gems[0].xp += xp;
      return;
    }
    const a = flair() * TAU;
    const d = 4 + flair() * 10;
    state.gems.push({
      x: clamp(x + Math.cos(a) * d, ARENA.x + 12, ARENA.x + ARENA.w - 12),
      y: clamp(y + Math.sin(a) * d, ARENA.y + 12, ARENA.y + ARENA.h - 12),
      xp,
      tier: tier || (xp >= 45 ? 'epic' : xp >= 20 ? 'rare' : 'gold'),
      r: tier === 'epic' || xp >= 45 ? 8.5 : xp >= 20 ? 6.5 : 5.2,
      magnetized: false,
      speed: 0,
      phase: flair() * TAU,
    });
  }

  function damageEnemy(enemy, amount, knockX, knockY) {
    if (!state || enemy.hp <= 0) return;
    enemy.hp -= amount;
    enemy.hitFlash = 0.11;
    if (knockX || knockY) {
      const resist = enemy.isBoss ? 0.08 : enemy.isMiniBoss ? 0.25 : enemy.type === 'tank' ? 0.3 : 1;
      enemy.x = clamp(enemy.x + knockX * resist, ARENA.x + enemy.r, ARENA.x + ARENA.w - enemy.r);
      enemy.y = clamp(enemy.y + knockY * resist, ARENA.y + enemy.r, ARENA.y + ARENA.h - enemy.r);
    }

    if (enemy.hp <= 0) {
      killEnemy(enemy);
    }
  }

  function addOverdriveCharge(amount) {
    if (!state || state.overdriveTimer > 0) return;
    state.overdriveCharge = Math.min(100, state.overdriveCharge + amount);
    if (state.overdriveCharge >= 100) {
      state.overdriveCharge = 0;
      state.overdriveTimer = 7.5;
      state.overdriveBanner = 1.8;
      const h = state.hero;
      h.hp = Math.min(h.maxHp, h.hp + 8);
      h.invuln = Math.max(h.invuln, 0.85);
      addShake(6.5);
      addRing(h.x, h.y, 185, '#ffd24c');
      addRing(h.x, h.y, 130, '#ff4fd8');
      addPopup(h.x, h.y - 28, 'SUPERNOVA OVERDRIVE!', '#ffe866');
      spawnParticles(h.x, h.y, 20, ['#ffe866', '#ff4fd8', '#6ef2ff', '#ffffff'], 85, 220, 3, 5.5);
      playSound('serbu-overdrive');
      // Dorong musuh & sapu peluru musuh di dekat mecha
      for (const e of state.enemies) {
        const dx = e.x - h.x;
        const dy = e.y - h.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 175) {
          const push = e.isBoss ? 18 : e.isMiniBoss ? 44 : 95;
          e.x = clamp(e.x + (dx / d) * push, ARENA.x + e.r, ARENA.x + ARENA.w - e.r);
          e.y = clamp(e.y + (dy / d) * push, ARENA.y + e.r, ARENA.y + ARENA.h - e.r);
        }
      }
      state.enemyBullets = state.enemyBullets.filter((b) => distSq(b.x, b.y, h.x, h.y) > 160 * 160);
    }
  }

  function killEnemy(enemy) {
    const sk = activeSkin();
    state.kills++;
    const odMult = state.overdriveTimer > 0 ? 1.35 : 1.0;
    const pts = Math.round(enemy.score * state.diff.scoreMult * odMult);
    state.score += pts;
    shell.setHud('score', state.score);
    addOverdriveCharge(enemy.isMiniBoss ? 24 : enemy.type === 'tank' ? 12 : 7);

    const sparkCols = enemy.isBoss
      ? ['#ffd24c', '#ff3864', '#ffffff']
      : sk.sparkColors;
    spawnParticles(
      enemy.x,
      enemy.y,
      enemy.isBoss ? 28 : enemy.isMiniBoss ? 18 : 8,
      sparkCols,
      65,
      enemy.isBoss ? 260 : 170,
      2.6,
      enemy.isBoss ? 6.5 : 4.5
    );
    playSound('serbu-hit', enemy.isBoss ? 0.65 : enemy.type === 'tank' ? 0.82 : 1.05);

    if (enemy.isBoss) {
      addRing(enemy.x, enemy.y, 175, '#ffd24c');
      addRing(enemy.x, enemy.y, 120, '#ff3864');
      addShake(9);
      state.bossDefeated = true;
      finishRound('win');
      return;
    }

    if (enemy.isMiniBoss) {
      addRing(enemy.x, enemy.y, 90, '#d957ff');
      addPopup(enemy.x, enemy.y - 12, 'ELIT TUMBANG!', '#ffd86b');
      for (let i = 0; i < 3; i++) dropGem(enemy.x, enemy.y, 45, 'epic');
      state.medkits.push({ x: enemy.x, y: enemy.y, heal: 18, r: 9, phase: 0 });
    } else if (enemy.type === 'tank') {
      addRing(enemy.x, enemy.y, 46, '#b270ff');
      dropGem(enemy.x, enemy.y, enemy.xp, 'epic');
    } else {
      dropGem(enemy.x, enemy.y, enemy.xp, enemy.xp >= 20 ? 'rare' : 'gold');
    }
  }

  function damageHero(amount) {
    if (!state) return;
    const h = state.hero;
    if (h.invuln > 0 || h.dashTimer > 0) return;

    h.hp = Math.max(0, h.hp - amount);
    h.invuln = 0.45;
    h.hitFlash = 0.24;
    addShake(6);
    addPopup(h.x, h.y - 20, '-' + Math.round(amount) + ' HP', '#ff5277');
    spawnParticles(h.x, h.y, 10, ['#ff3864', '#ffd24c', '#ffffff'], 70, 170, 2.5, 4.5);
    playSound('serbu-hurt');
    if (Supis.sound && Supis.sound.buzz) Supis.sound.buzz(35);

    if (h.hp <= 0) {
      finishRound('lose');
    }
  }

  function openUpgradeMenu() {
    if (!state) return;
    const h = state.hero;
    const pool = UPGRADES.filter((u) => (h.upgrades[u.id] || 0) < u.max);
    // Acak 3 kartu berbeda
    const copy = pool.slice();
    const chosen = [];
    while (chosen.length < 3 && copy.length > 0) {
      const idx = Math.floor(Math.random() * copy.length);
      chosen.push(copy.splice(idx, 1)[0]);
    }
    // Cadangan jika semua upgrade lain sudah mentok (isi dengan heal)
    const healCard = UPGRADES.find((u) => u.id === 'heal') || UPGRADES[UPGRADES.length - 1];
    while (chosen.length < 3) {
      chosen.push(healCard);
    }

    state.upgradeMenu.active = true;
    state.upgradeMenu.cards = chosen;
    state.upgradeMenu.openedAt = state.time;
    hoveredCard = -1;
    resetJoystick();
    playSound('serbu-lvl');
  }

  function applyUpgrade(cardIndex) {
    if (!state || !state.upgradeMenu.active) return false;
    const card = state.upgradeMenu.cards[cardIndex];
    if (!card) return false;

    const h = state.hero;
    h.upgrades[card.id] = (h.upgrades[card.id] || 0) + 1;

    if (card.id === 'magnet') {
      h.magnetRadius = Math.round(104 * (1 + h.upgrades.magnet * 0.45));
      h.speed = Math.round(192 * (1 + h.upgrades.magnet * 0.15));
    } else if (card.id === 'heal') {
      const prevHp = h.hp;
      h.hp = Math.min(h.maxHp, h.hp + 30);
      const healed = Math.round(h.hp - prevHp);
      addPopup(h.x, h.y - 24, healed > 0 ? '+' + healed + ' HP!' : 'PERISAI!', '#4dff9c');
      // Gelombang dorong menjauhkan semua musuh di sekitar
      addRing(h.x, h.y, 170, '#4dff9c');
      for (const e of state.enemies) {
        const dx = e.x - h.x;
        const dy = e.y - h.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 190) {
          const push = e.isBoss ? 22 : e.isMiniBoss ? 48 : 105;
          e.x = clamp(e.x + (dx / d) * push, ARENA.x + e.r, ARENA.x + ARENA.w - e.r);
          e.y = clamp(e.y + (dy / d) * push, ARENA.y + e.r, ARENA.y + ARENA.h - e.r);
        }
      }
      // Bersihkan peluru musuh di dekat mecha
      state.enemyBullets = state.enemyBullets.filter((b) => distSq(b.x, b.y, h.x, h.y) > 150 * 150);
    } else {
      addPopup(h.x, h.y - 24, card.name + ' Lv.' + h.upgrades[card.id], card.color);
    }

    addRing(h.x, h.y, 78, card.color);
    spawnParticles(h.x, h.y, 12, [card.color, '#ffffff', '#ffd86b'], 60, 150, 2.5, 4.5);
    h.invuln = Math.max(h.invuln, 0.5);

    if (state.upgradeMenu.pendingLevels > 0) {
      state.upgradeMenu.pendingLevels--;
      openUpgradeMenu();
    } else {
      state.upgradeMenu.active = false;
      state.upgradeMenu.cards = [];
    }
    return true;
  }

  function triggerDash() {
    if (!state || state.upgradeMenu.active) return false;
    const h = state.hero;
    if (h.dashCd > 0 || h.dashTimer > 0) return false;

    const angle = h.moving ? h.moveAngle : h.aimAngle;
    h.dashTimer = 0.22;
    h.invuln = Math.max(h.invuln, 0.35);
    h.dashCd = h.dashMaxCd;
    h.dashVx = Math.cos(angle) * 650;
    h.dashVy = Math.sin(angle) * 650;
    addShake(3.2);
    addRing(h.x, h.y, 44, activeSkin().dashColor);
    spawnParticles(h.x, h.y, 10, activeSkin().sparkColors, 55, 145, 2.4, 4.2);
    playSound('serbu-dash');
    return true;
  }

  function findNearestEnemy(x, y, maxRangeSq, excludeSet) {
    let best = null;
    let bestD = maxRangeSq || Infinity;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (excludeSet && excludeSet.has(e.id)) continue;
      const d = distSq(x, y, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  function fireAutoCannon() {
    const h = state.hero;
    const target = findNearestEnemy(h.x, h.y, Infinity);
    if (!target) return;

    const baseAngle = Math.atan2(target.y - h.y, target.x - h.x);
    h.aimAngle = baseAngle;
    h.recoil = 1;

    const odActive = state.overdriveTimer > 0;
    const count = 1 + (h.upgrades.multishot || 0) + (odActive ? 1 : 0);
    const bulletSpeed = odActive ? 660 : 580;
    const bulletDamage = (20 + (h.lvl - 1) * 2.4) * (odActive ? 1.25 : 1.0);

    if (count === 1) {
      state.bullets.push({
        x: h.x + Math.cos(baseAngle) * 16,
        y: h.y + Math.sin(baseAngle) * 16,
        vx: Math.cos(baseAngle) * bulletSpeed,
        vy: Math.sin(baseAngle) * bulletSpeed,
        angle: baseAngle,
        r: 4.8,
        damage: bulletDamage,
        life: 1.35,
      });
    } else if (count === 2) {
      // Meriam kembar sejajar
      const px = -Math.sin(baseAngle) * 7;
      const py = Math.cos(baseAngle) * 7;
      for (const side of [-1, 1]) {
        state.bullets.push({
          x: h.x + Math.cos(baseAngle) * 15 + px * side,
          y: h.y + Math.sin(baseAngle) * 15 + py * side,
          vx: Math.cos(baseAngle) * bulletSpeed,
          vy: Math.sin(baseAngle) * bulletSpeed,
          angle: baseAngle,
          r: 4.8,
          damage: bulletDamage,
          life: 1.35,
        });
      }
    } else {
      const spreadStep = 0.14;
      const start = -((count - 1) * spreadStep) / 2;
      for (let i = 0; i < count; i++) {
        const a = baseAngle + start + i * spreadStep;
        state.bullets.push({
          x: h.x + Math.cos(a) * 16,
          y: h.y + Math.sin(a) * 16,
          vx: Math.cos(a) * bulletSpeed,
          vy: Math.sin(a) * bulletSpeed,
          angle: a,
          r: 4.6,
          damage: bulletDamage * 0.94,
          life: 1.35,
        });
      }
    }

    const rateMult = Math.pow(1.25, h.upgrades.firerate || 0) * (odActive ? 1.45 : 1.0);
    h.fireCd = Math.max(0.085, 0.36 / rateMult);
    playSound('serbu-fire', (odActive ? 1.12 : 0.96) + flair() * 0.12);
  }

  function fireNovaWave() {
    const h = state.hero;
    const lvl = h.upgrades.nova || 0;
    if (lvl <= 0) return;

    const radius = 105 + lvl * 14 + (state.overdriveTimer > 0 ? 22 : 0);
    const dmg = 34 + lvl * 14 + (h.lvl - 1) * 2;
    addRing(h.x, h.y, radius, '#ff66e0');
    addRing(h.x, h.y, radius * 0.65, '#ffe866');
    playSound('serbu-nova');
    // Hapus peluru musuh di cincin dalam Ledakan Nova
    const clearR2 = (radius * 0.72) * (radius * 0.72);
    state.enemyBullets = state.enemyBullets.filter((b) => distSq(b.x, b.y, h.x, h.y) > clearR2);
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - h.x;
      const dy = e.y - h.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d <= radius + e.r) {
        damageEnemy(e, dmg, (dx / d) * 26, (dy / d) * 26);
        if (shell.state !== 'playing') return;
      }
    }
    h.novaCd = Math.max(1.5, 3.6 - (lvl - 1) * 0.42);
  }

  function fireHomingMissiles() {
    const h = state.hero;
    const lvl = h.upgrades.missile || 0;
    if (lvl <= 0 || state.enemies.length === 0) return;

    const count = 1 + Math.floor(lvl / 2);
    const dmg = 34 + lvl * 11 + (h.lvl - 1) * 2.5;
    for (let i = 0; i < count; i++) {
      const a = h.aimAngle + (i - (count - 1) / 2) * 0.65;
      state.missiles.push({
        x: h.x + Math.cos(a) * 14,
        y: h.y + Math.sin(a) * 14,
        vx: Math.cos(a) * 240,
        vy: Math.sin(a) * 240,
        angle: a,
        speed: 350,
        damage: dmg,
        r: 6,
        life: 3.2,
      });
    }
    playSound('serbu-fire', 0.72);
    h.missileCd = Math.max(1.05, 2.55 - (lvl - 1) * 0.3);
  }

  function fireChainLightning() {
    const h = state.hero;
    const lvl = h.upgrades.chain || 0;
    if (lvl <= 0) return;

    const first = findNearestEnemy(h.x, h.y, 240 * 240);
    if (!first) {
      h.chainCd = 0.35;
      return;
    }

    const maxTargets = 2 + lvl; // minimal 3 musuh di Lv 1!
    const dmg = 28 + lvl * 10;
    const hitSet = new Set();
    const points = [{ x: h.x, y: h.y }];

    let curr = first;
    for (let i = 0; i < maxTargets && curr; i++) {
      hitSet.add(curr.id);
      points.push({ x: curr.x, y: curr.y });
      damageEnemy(curr, dmg, 0, 0);
      spawnParticles(curr.x, curr.y, 5, ['#4de3ff', '#ffe64d', '#ffffff'], 50, 120, 2, 3.6);
      curr = findNearestEnemy(curr.x, curr.y, 175 * 175, hitSet);
    }

    state.bolts.push({ points, life: 0.24, maxLife: 0.24 });
    playSound('serbu-zap');
    h.chainCd = Math.max(0.95, 2.35 - (lvl - 1) * 0.28);
  }

  function finishRound(result) {
    if (!state || shell.state !== 'playing') return;
    resetJoystick();
    state.upgradeMenu.active = false;

    const lv = state.level;
    const h = state.hero;
    if (result === 'win') {
      const hpRatio = h.hp / h.maxHp;
      // Bonus skor ketuntasan & sisa HP
      const bonus = Math.round((250 + state.levelIndex * 60 + Math.round(hpRatio * 300)) * state.diff.scoreMult);
      state.score += bonus;
      shell.setHud('score', state.score);

      let stars = 1;
      if (hpRatio >= 0.8 || (h.lvl >= 4 && state.score >= lv.targetScore)) stars = 3;
      else if (hpRatio >= 0.5) stars = 2;

      shell.finish({
        result: 'win',
        stars,
        score: Math.max(0, Math.round(state.score)),
        title: 'Sektor ' + (state.levelIndex + 1) + ' Tuntas!',
        message: lv.name + ' berhasil diamankan. Mecha mencapai Lv ' + h.lvl + ' dengan ' + state.kills + ' drone tumbang!',
      });
    } else {
      shell.finish({
        result: 'lose',
        stars: 0,
        score: Math.max(0, Math.round(state.score)),
        title: 'Mecha Lumpuh',
        message: 'Pertahanan jebol di ' + lv.name + '. Manfaatkan Dash kebal dan kumpulkan kristal XP lebih cepat!',
      });
    }
  }

  function update(dt) {
    if (!state || shell.state !== 'playing') return;

    // Jika sedang memilih 1 dari 3 kartu upgrade, aksi arena membeku sejenak
    if (state.upgradeMenu.active) return;

    const h = state.hero;
    const lv = state.level;
    state.time += dt;

    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);
    if (state.bossBanner > 0) state.bossBanner = Math.max(0, state.bossBanner - dt);
    if (state.overdriveBanner > 0) state.overdriveBanner = Math.max(0, state.overdriveBanner - dt);
    if (state.overdriveTimer > 0) state.overdriveTimer = Math.max(0, state.overdriveTimer - dt);
    if (state.xpComboTimer > 0) {
      state.xpComboTimer -= dt;
      if (state.xpComboTimer <= 0) state.xpPitchCombo = 0;
    }

    // Timer sektor & fase Bos
    if (!state.bossSpawned) {
      state.timeLeft -= dt;
      shell.setHud('time', formatTimer(state.timeLeft));

      // Cek Mini-Bos Elit di pertengahan ronde
      for (let i = state.miniBossTriggers.length - 1; i >= 0; i--) {
        if (state.timeLeft <= state.miniBossTriggers[i]) {
          state.miniBossTriggers.splice(i, 1);
          spawnEnemy('miniboss');
          addPopup(W / 2, ARENA.y + 70, 'MINI-BOS ELIT MUNCUL!', '#d957ff');
          playSound('serbu-boss', 1.25);
        }
      }

      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        if (lv.boss) {
          spawnBoss();
        } else {
          finishRound('win');
          return;
        }
      }
    }

    // Bonus skor bertahan kecil tiap detik
    state.scoreTick += dt;
    if (state.scoreTick >= 1) {
      state.scoreTick -= 1;
      state.score += Math.round(5 * state.diff.scoreMult);
      shell.setHud('score', state.score);
    }

    // Cooldown & status Mecha
    if (h.invuln > 0) h.invuln = Math.max(0, h.invuln - dt);
    if (h.hitFlash > 0) h.hitFlash = Math.max(0, h.hitFlash - dt);
    if (h.recoil > 0) h.recoil = Math.max(0, h.recoil - dt * 6);
    if (h.dashCd > 0) h.dashCd = Math.max(0, h.dashCd - dt);

    // Input gerak: Keyboard 8 arah atau Joystick virtual 360°
    let mx = 0;
    let my = 0;
    if (shell.keys.has('ArrowLeft') || shell.keys.has('KeyA')) mx -= 1;
    if (shell.keys.has('ArrowRight') || shell.keys.has('KeyD')) mx += 1;
    if (shell.keys.has('ArrowUp') || shell.keys.has('KeyW')) my -= 1;
    if (shell.keys.has('ArrowDown') || shell.keys.has('KeyS')) my += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
    } else if (joy.active) {
      mx = joy.dx;
      my = joy.dy;
    }

    if (h.dashTimer > 0) {
      h.dashTimer = Math.max(0, h.dashTimer - dt);
      h.x += h.dashVx * dt;
      h.y += h.dashVy * dt;
      h.moving = true;
      // Tinggalkan bayangan neon Dash
      state.ghosts.push({ x: h.x, y: h.y, angle: h.aimAngle, alpha: 0.56 });
    } else {
      const mag = Math.hypot(mx, my);
      h.moving = mag > 0.05;
      const moveSpd = state.overdriveTimer > 0 ? h.speed * 1.25 : h.speed;
      if (h.moving) {
        h.moveAngle = Math.atan2(my, mx);
        h.x += mx * moveSpd * dt;
        h.y += my * moveSpd * dt;
      }
    }

    h.x = clamp(h.x, ARENA.x + h.r + 4, ARENA.x + ARENA.w - h.r - 4);
    h.y = clamp(h.y, ARENA.y + h.r + 4, ARENA.y + ARENA.h - h.r - 4);

    // Auto-aim ke musuh terdekat
    const nearest = findNearestEnemy(h.x, h.y, Infinity);
    if (nearest) {
      h.aimAngle = Math.atan2(nearest.y - h.y, nearest.x - h.x);
    } else if (h.moving) {
      h.aimAngle = h.moveAngle;
    }

    // Auto-fire meriam kembar
    h.fireCd -= dt;
    if (h.fireCd <= 0 && state.enemies.length > 0) {
      fireAutoCannon();
    }

    // Pedang Orbit berputar & menebas musuh
    const blades = h.upgrades.orbit || 0;
    if (blades > 0) {
      h.orbitAngle = (h.orbitAngle + dt * 3.9) % TAU;
      const orbitR = 62;
      const bladeHitR = 16;
      const bladeDmg = 28 + (h.lvl - 1) * 3;
      for (let i = 0; i < blades; i++) {
        const a = h.orbitAngle + (i * TAU) / blades;
        const bx = h.x + Math.cos(a) * orbitR;
        const by = h.y + Math.sin(a) * orbitR;
        for (const e of state.enemies) {
          if (e.hp <= 0 || e.bladeCd > 0) continue;
          const rr = e.r + bladeHitR;
          if (distSq(bx, by, e.x, e.y) <= rr * rr) {
            e.bladeCd = 0.28;
            const kx = (e.x - h.x) / (Math.hypot(e.x - h.x, e.y - h.y) || 1);
            const ky = (e.y - h.y) / (Math.hypot(e.x - h.x, e.y - h.y) || 1);
            damageEnemy(e, bladeDmg, kx * 14, ky * 14);
            spawnParticles(bx, by, 4, activeSkin().sparkColors, 40, 110, 2, 3.6);
            if (shell.state !== 'playing') return;
          }
        }
      }
    }

    // Rantai Petir berkala
    if (h.upgrades.chain > 0) {
      h.chainCd -= dt;
      if (h.chainCd <= 0 && state.enemies.length > 0) {
        fireChainLightning();
        if (shell.state !== 'playing') return;
      }
    }

    // Ledakan Nova berkala
    if (h.upgrades.nova > 0) {
      h.novaCd -= dt;
      if (h.novaCd <= 0 && state.enemies.length > 0) {
        fireNovaWave();
        if (shell.state !== 'playing') return;
      }
    }

    // Rudal Pelacak berkala
    if (h.upgrades.missile > 0) {
      h.missileCd -= dt;
      if (h.missileCd <= 0 && state.enemies.length > 0) {
        fireHomingMissiles();
      }
    }

    // Spawn gelombang musuh (lebih lambat saat Bos sudah muncul)
    state.spawnTimer -= dt;
    const cap = state.bossSpawned ? Math.min(10, lv.maxEnemies) : Math.round(lv.maxEnemies * state.diff.spawnMult);
    if (state.spawnTimer <= 0 && state.enemies.length < cap) {
      const progress = 1 - state.timeLeft / lv.duration;
      const baseInterval = lv.spawnRate / state.diff.spawnMult;
      const ramp = 1 - progress * 0.28;
      state.spawnTimer = state.bossSpawned ? baseInterval * 2.4 : Math.max(0.28, baseInterval * ramp);

      const batch = !state.bossSpawned && progress > 0.55 && Math.random() < 0.35 ? 2 : 1;
      for (let i = 0; i < batch && state.enemies.length < cap; i++) {
        spawnEnemy(pickEnemyType(lv.weights));
      }
    }

    // Update peluru Mecha
    for (let i = state.bullets.length - 1; i >= 0; i--) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (
        b.life <= 0 ||
        b.x < ARENA.x - 16 ||
        b.x > ARENA.x + ARENA.w + 16 ||
        b.y < ARENA.y - 16 ||
        b.y > ARENA.y + ARENA.h + 16
      ) {
        state.bullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        const rr = e.r + b.r;
        if (distSq(b.x, b.y, e.x, e.y) <= rr * rr) {
          hit = true;
          damageEnemy(e, b.damage, Math.cos(b.angle) * 7, Math.sin(b.angle) * 7);
          spawnParticles(b.x, b.y, 3, activeSkin().sparkColors, 35, 95, 1.8, 3.2);
          if (shell.state !== 'playing') return;
          break;
        }
      }
      if (hit) state.bullets.splice(i, 1);
    }

    // Update Rudal Pelacak (Homing)
    for (let i = state.missiles.length - 1; i >= 0; i--) {
      const m = state.missiles[i];
      m.life -= dt;
      if (m.life <= 0) {
        state.missiles.splice(i, 1);
        continue;
      }
      const target = findNearestEnemy(m.x, m.y, Infinity);
      if (target) {
        const want = Math.atan2(target.y - m.y, target.x - m.x);
        let diffA = want - m.angle;
        while (diffA > Math.PI) diffA -= TAU;
        while (diffA < -Math.PI) diffA += TAU;
        m.angle += clamp(diffA, -6.5 * dt, 6.5 * dt);
      }
      m.vx = Math.cos(m.angle) * m.speed;
      m.vy = Math.sin(m.angle) * m.speed;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      let exploded = false;
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        const rr = e.r + m.r + 3;
        if (distSq(m.x, m.y, e.x, e.y) <= rr * rr) {
          exploded = true;
          addRing(m.x, m.y, 44, '#7cff6b');
          spawnParticles(m.x, m.y, 8, ['#7cff6b', '#ffe866', '#ffffff'], 50, 140, 2.2, 4);
          // Splash damage AoE
          for (const near of state.enemies) {
            if (near.hp <= 0) continue;
            if (distSq(m.x, m.y, near.x, near.y) <= (46 + near.r) * (46 + near.r)) {
              damageEnemy(near, near === e ? m.damage : m.damage * 0.55, 0, 0);
              if (shell.state !== 'playing') return;
            }
          }
          break;
        }
      }
      if (exploded) state.missiles.splice(i, 1);
    }

    // Update musuh & AI tiap jenis
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hp <= 0) {
        state.enemies.splice(i, 1);
        continue;
      }
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.bladeCd > 0) e.bladeCd = Math.max(0, e.bladeCd - dt);

      const dx = h.x - e.x;
      const dy = h.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      e.rot = Math.atan2(dy, dx);

      if (e.type === 'shooter') {
        // Jaga jarak ideal 155px dan tembak peluru merah lambat
        if (dist > 175) {
          e.x += nx * e.speed * dt;
          e.y += ny * e.speed * dt;
        } else if (dist < 115) {
          e.x -= nx * e.speed * 0.7 * dt;
          e.y -= ny * e.speed * 0.7 * dt;
        } else {
          // Gerak mengorbit perlahan
          e.x += -ny * e.speed * 0.55 * dt;
          e.y += nx * e.speed * 0.55 * dt;
        }
        e.fireCd -= dt;
        if (e.fireCd <= 0) {
          e.fireCd = 2.35 / state.diff.enemySpeedMult;
          const bSpd = 148 * state.diff.enemySpeedMult;
          state.enemyBullets.push({
            x: e.x + nx * (e.r + 4),
            y: e.y + ny * (e.r + 4),
            vx: nx * bSpd,
            vy: ny * bSpd,
            r: 5.5,
            damage: 11,
            life: 4.0,
            color: '#ff3b5c',
          });
        }
      } else if (e.type === 'dasher') {
        if (e.dashState === 'chase') {
          e.x += nx * e.speed * dt;
          e.y += ny * e.speed * dt;
          if (dist < 215) {
            e.dashState = 'telegraph';
            e.dashTimer = 0.65;
            e.dashAngle = Math.atan2(dy, dx);
          }
        } else if (e.dashState === 'telegraph') {
          e.dashTimer -= dt;
          if (e.dashTimer <= 0) {
            e.dashState = 'dashing';
            e.dashTimer = 0.36;
          }
        } else if (e.dashState === 'dashing') {
          const dashSpd = 320 * state.diff.enemySpeedMult;
          e.x += Math.cos(e.dashAngle) * dashSpd * dt;
          e.y += Math.sin(e.dashAngle) * dashSpd * dt;
          e.dashTimer -= dt;
          if (e.dashTimer <= 0) {
            e.dashState = 'recover';
            e.dashTimer = 1.05;
          }
        } else {
          e.dashTimer -= dt;
          if (e.dashTimer <= 0) e.dashState = 'chase';
        }
      } else if (e.isMiniBoss) {
        e.x += nx * e.speed * dt;
        e.y += ny * e.speed * dt;
        e.fireCd -= dt;
        if (e.fireCd <= 0) {
          e.fireCd = 2.25;
          const baseA = Math.atan2(dy, dx);
          const bSpd = 152 * state.diff.enemySpeedMult;
          for (let k = -2; k <= 2; k++) {
            const a = baseA + k * 0.24;
            state.enemyBullets.push({
              x: e.x + Math.cos(a) * e.r,
              y: e.y + Math.sin(a) * e.r,
              vx: Math.cos(a) * bSpd,
              vy: Math.sin(a) * bSpd,
              r: 6,
              damage: 13,
              life: 4.2,
              color: '#e56bff',
            });
          }
        }
      } else if (e.isBoss) {
        const cfg = e.bossCfg;
        if (e.dashState === 'telegraph') {
          e.dashTimer -= dt;
          if (e.dashTimer <= 0) {
            e.dashState = 'dashing';
            e.dashTimer = 0.42;
          }
        } else if (e.dashState === 'dashing') {
          e.x += Math.cos(e.dashAngle) * 290 * dt;
          e.y += Math.sin(e.dashAngle) * 290 * dt;
          e.dashTimer -= dt;
          if (e.dashTimer <= 0) e.dashState = 'chase';
        } else {
          // Mendekat dan mengorbit arena tengah
          if (dist > 140) {
            e.x += nx * e.speed * dt;
            e.y += ny * e.speed * dt;
          } else {
            e.x += -ny * e.speed * 0.75 * dt;
            e.y += nx * e.speed * 0.75 * dt;
          }
        }

        e.fireCd -= dt;
        if (e.fireCd <= 0) {
          e.patternStep = (e.patternStep + 1) % 4;
          const bSpd = 148 * state.diff.enemySpeedMult;
          if (e.patternStep === 1) {
            // Pola 1: Cincin radial merata dengan celah jelas
            const count = cfg.spread || 8;
            const offset = state.time * 0.9;
            for (let k = 0; k < count; k++) {
              const a = offset + (k * TAU) / count;
              state.enemyBullets.push({
                x: e.x + Math.cos(a) * e.r,
                y: e.y + Math.sin(a) * e.r,
                vx: Math.cos(a) * bSpd,
                vy: Math.sin(a) * bSpd,
                r: 6.5,
                damage: 14,
                life: 4.5,
                color: '#ff4770',
              });
            }
          } else if (e.patternStep === 2) {
            // Pola 2: Semburan kipas 5 peluru ke arah Mecha
            const baseA = Math.atan2(dy, dx);
            for (let k = -2; k <= 2; k++) {
              const a = baseA + k * 0.22;
              state.enemyBullets.push({
                x: e.x + Math.cos(a) * e.r,
                y: e.y + Math.sin(a) * e.r,
                vx: Math.cos(a) * (bSpd * 1.15),
                vy: Math.sin(a) * (bSpd * 1.15),
                r: 6,
                damage: 14,
                life: 4.2,
                color: '#ffd24c',
              });
            }
          } else if (e.patternStep === 3 && cfg.canDash && e.dashState === 'chase') {
            // Pola 3: Dash ber-telegraph
            e.dashState = 'telegraph';
            e.dashTimer = 0.72;
            e.dashAngle = Math.atan2(dy, dx);
          } else if (cfg.summons && state.enemies.length < 9) {
            // Panggil 2 drone pengawal (Bos Sektor 15)
            spawnEnemy('drone', { x: clamp(e.x - 45, ARENA.x + 20, ARENA.x + ARENA.w - 20), y: clamp(e.y + 30, ARENA.y + 20, ARENA.y + ARENA.h - 20) });
            spawnEnemy('drone', { x: clamp(e.x + 45, ARENA.x + 20, ARENA.x + ARENA.w - 20), y: clamp(e.y + 30, ARENA.y + 20, ARENA.y + ARENA.h - 20) });
          } else {
            // Cadangan tembakan silang
            for (let k = 0; k < 6; k++) {
              const a = (k * TAU) / 6 + 0.3;
              state.enemyBullets.push({
                x: e.x + Math.cos(a) * e.r,
                y: e.y + Math.sin(a) * e.r,
                vx: Math.cos(a) * bSpd,
                vy: Math.sin(a) * bSpd,
                r: 6,
                damage: 13,
                life: 4.2,
                color: '#ff4770',
              });
            }
          }
          e.fireCd = cfg.fireCd || 1.75;
        }
      } else {
        // Drone Kecil, Pengisi Cepat, Pelindung Baja: mengejar langsung
        e.x += nx * e.speed * dt;
        e.y += ny * e.speed * dt;
      }

      e.x = clamp(e.x, ARENA.x + e.r, ARENA.x + ARENA.w - e.r);
      e.y = clamp(e.y, ARENA.y + e.r, ARENA.y + ARENA.h - e.r);

      // Tabrakan badan musuh dengan Mecha
      const hitR = e.r + h.r - 3;
      if (distSq(e.x, e.y, h.x, h.y) <= hitR * hitR) {
        damageHero(e.damage);
        if (shell.state !== 'playing') return;
        // Sedikit dorong mundur musuh biasa agar tidak menempel terus
        if (!e.isBoss) {
          e.x = clamp(e.x - nx * 22, ARENA.x + e.r, ARENA.x + ARENA.w - e.r);
          e.y = clamp(e.y - ny * 22, ARENA.y + e.r, ARENA.y + ARENA.h - e.r);
        }
      }
    }

    // Pisahkan musuh yang bertumpuk agar terlihat rapi sebagai gerombolan
    for (let i = 0; i < state.enemies.length; i++) {
      const a = state.enemies[i];
      for (let j = i + 1; j < state.enemies.length; j++) {
        const b = state.enemies[j];
        const minDist = a.r + b.r;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.01 && d2 < minDist * minDist) {
          const d = Math.sqrt(d2);
          const overlap = (minDist - d) * 0.35;
          const ox = (dx / d) * overlap;
          const oy = (dy / d) * overlap;
          if (!a.isBoss) {
            a.x = clamp(a.x - ox, ARENA.x + a.r, ARENA.x + ARENA.w - a.r);
            a.y = clamp(a.y - oy, ARENA.y + a.r, ARENA.y + ARENA.h - a.r);
          }
          if (!b.isBoss) {
            b.x = clamp(b.x + ox, ARENA.x + b.r, ARENA.x + ARENA.w - b.r);
            b.y = clamp(b.y + oy, ARENA.y + b.r, ARENA.y + ARENA.h - b.r);
          }
        }
      }
    }

    // Update peluru musuh
    for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
      const b = state.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (
        b.life <= 0 ||
        b.x < ARENA.x - 10 ||
        b.x > ARENA.x + ARENA.w + 10 ||
        b.y < ARENA.y - 10 ||
        b.y > ARENA.y + ARENA.h + 10
      ) {
        state.enemyBullets.splice(i, 1);
        continue;
      }
      const hitR = h.r + b.r - 2;
      if (distSq(b.x, b.y, h.x, h.y) <= hitR * hitR) {
        state.enemyBullets.splice(i, 1);
        damageHero(b.damage);
        if (shell.state !== 'playing') return;
      }
    }

    // Update medkit
    for (let i = state.medkits.length - 1; i >= 0; i--) {
      const m = state.medkits[i];
      m.phase += dt * 4;
      const d2 = distSq(m.x, m.y, h.x, h.y);
      if (d2 < h.magnetRadius * h.magnetRadius) {
        const d = Math.sqrt(d2) || 1;
        m.x += ((h.x - m.x) / d) * 240 * dt;
        m.y += ((h.y - m.y) / d) * 240 * dt;
      }
      if (d2 <= (h.r + m.r + 6) * (h.r + m.r + 6)) {
        h.hp = Math.min(h.maxHp, h.hp + m.heal);
        addPopup(h.x, h.y - 22, '+' + m.heal + ' HP', '#4dff9c');
        playSound('serbu-xp', 1.3);
        state.medkits.splice(i, 1);
      }
    }

    // Update Kristal XP & Magnet Sedot
    let leveledUp = false;
    for (let i = state.gems.length - 1; i >= 0; i--) {
      const g = state.gems[i];
      g.phase += dt * 5;
      const dx = h.x - g.x;
      const dy = h.y - g.y;
      const d2 = dx * dx + dy * dy;

      if (!g.magnetized && d2 <= h.magnetRadius * h.magnetRadius) {
        g.magnetized = true;
        g.speed = 130;
      }
      if (g.magnetized) {
        g.speed = Math.min(480, g.speed + 720 * dt);
        const d = Math.sqrt(d2) || 1;
        g.x += (dx / d) * g.speed * dt;
        g.y += (dy / d) * g.speed * dt;
      }

      const pickR = h.r + g.r + 5;
      if (d2 <= pickR * pickR) {
        h.xp += g.xp;
        state.gems.splice(i, 1);
        state.xpPitchCombo = Math.min(10, state.xpPitchCombo + 1);
        state.xpComboTimer = 0.7;
        addOverdriveCharge(2.5);
        playSound('serbu-xp', 0.95 + state.xpPitchCombo * 0.045);

        while (h.xp >= h.xpNeed) {
          h.xp -= h.xpNeed;
          h.lvl++;
          h.xpNeed = xpRequiredFor(h.lvl);
          if (!leveledUp) {
            leveledUp = true;
          } else {
            state.upgradeMenu.pendingLevels++;
          }
        }
      }
    }

    if (leveledUp) {
      openUpgradeMenu();
      return;
    }

    // Update bayangan Dash, partikel, sambaran petir, cincin, teks popup
    for (let i = state.ghosts.length - 1; i >= 0; i--) {
      state.ghosts[i].alpha -= dt * 2.8;
      if (state.ghosts[i].alpha <= 0) state.ghosts.splice(i, 1);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rot += p.vrot * dt;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.bolts.length - 1; i >= 0; i--) {
      state.bolts[i].life -= dt;
      if (state.bolts[i].life <= 0) state.bolts.splice(i, 1);
    }

    for (let i = state.rings.length - 1; i >= 0; i--) {
      const r = state.rings[i];
      r.life -= dt;
      r.r = r.maxR * (1 - r.life / r.maxLife);
      if (r.life <= 0) state.rings.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const p = state.popups[i];
      p.y -= 34 * dt;
      p.life -= dt;
      if (p.life <= 0) state.popups.splice(i, 1);
    }
  }

  /* ---------- Rendering Dek Mecha Kosmik ---------- */

  function drawArenaBackground(ctx, time) {
    // Gradasi dasar luar angkasa merah-delima & ungu gelap
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#150a20');
    bg.addColorStop(0.52, '#221030');
    bg.addColorStop(1, '#14091e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Cahaya nebula lembut di tengah dek
    const neb = ctx.createRadialGradient(W / 2, ARENA.y + ARENA.h * 0.5, 20, W / 2, ARENA.y + ARENA.h * 0.5, 290);
    neb.addColorStop(0, 'rgba(255, 64, 112, 0.14)');
    neb.addColorStop(0.6, 'rgba(255, 190, 72, 0.06)');
    neb.addColorStop(1, 'rgba(21, 10, 32, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

    // Bintang kosmik berkedip
    for (const s of BG_STARS) {
      ctx.globalAlpha = 0.35 + Math.sin(time * 2.2 + s.phase) * 0.3;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Grid dek heksagonal kosmik di dalam arena
    ctx.save();
    roundedRect(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 14);
    ctx.clip();

    ctx.strokeStyle = 'rgba(255, 196, 86, 0.08)';
    ctx.lineWidth = 1;
    const hexR = 34;
    const dx = hexR * 1.732;
    const dy = hexR * 1.5;
    for (let row = 0; row * dy < ARENA.h + hexR * 2; row++) {
      const offsetX = row % 2 ? dx / 2 : 0;
      for (let col = 0; col * dx < ARENA.w + hexR * 2; col++) {
        drawHex(ctx, ARENA.x + col * dx + offsetX, ARENA.y + row * dy, hexR * 0.94, Math.PI / 6);
        ctx.stroke();
      }
    }

    // Garis sektor bercahaya & cincin radar pusat
    const cx = ARENA.x + ARENA.w / 2;
    const cy = ARENA.y + ARENA.h / 2;
    ctx.strokeStyle = 'rgba(255, 78, 122, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ARENA.x, cy);
    ctx.lineTo(ARENA.x + ARENA.w, cy);
    ctx.moveTo(cx, ARENA.y);
    ctx.lineTo(cx, ARENA.y + ARENA.h);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 206, 86, 0.17)';
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 178, 0, TAU);
    ctx.stroke();

    ctx.restore();

    // Bingkai dek bercahaya
    roundedRect(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 14);
    ctx.strokeStyle = 'rgba(255, 190, 82, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawEnemy(ctx, e, time) {
    ctx.save();

    // Garis telegraph merah untuk Penyerbu Dash / Bos sebelum melesat!
    if (e.dashState === 'telegraph') {
      ctx.save();
      const pulse = 0.45 + Math.sin(time * 36) * 0.4;
      ctx.strokeStyle = 'rgba(255, 56, 92, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = e.isBoss ? 5 : 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(e.dashAngle) * 220, e.y + Math.sin(e.dashAngle) * 220);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.translate(e.x, e.y);
    const fill = e.hitFlash > 0 ? '#ffffff' : e.color;

    // Aura musuh elit / bos
    if (e.isBoss || e.isMiniBoss) {
      const aura = ctx.createRadialGradient(0, 0, e.r * 0.4, 0, 0, e.r * 1.9);
      aura.addColorStop(0, e.color + '66');
      aura.addColorStop(1, e.color + '00');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 1.9, 0, TAU);
      ctx.fill();
    }

    if (e.type === 'drone') {
      // Belah ketupat neon berputar
      ctx.rotate(time * 3 + e.id);
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -e.r);
      ctx.lineTo(e.r * 0.9, 0);
      ctx.lineTo(0, e.r);
      ctx.lineTo(-e.r * 0.9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1b0824';
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.34, 0, TAU);
      ctx.fill();
    } else if (e.type === 'rusher') {
      // Segitiga cepat tajam menghadap mecha
      ctx.rotate(e.rot);
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#ffe5f6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(e.r * 1.2, 0);
      ctx.lineTo(-e.r * 0.95, -e.r * 0.85);
      ctx.lineTo(-e.r * 0.55, 0);
      ctx.lineTo(-e.r * 0.95, e.r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === 'shooter') {
      // Segi enam neon cyan dengan mata merah
      ctx.rotate(e.rot);
      drawHex(ctx, 0, 0, e.r, 0);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ff2b55';
      ctx.beginPath();
      ctx.arc(e.r * 0.36, 0, e.r * 0.34, 0, TAU);
      ctx.fill();
    } else if (e.type === 'tank') {
      // Oktagon pelindung baja + perisai emas
      ctx.rotate(time * 0.8);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8;
        const px = Math.cos(a) * e.r;
        const py = Math.sin(a) * e.r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = '#ffd24c';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.fillStyle = '#2d1245';
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.48, 0, TAU);
      ctx.fill();
      drawStar(ctx, 0, 0, e.r * 0.36, e.r * 0.16, 4, -time * 2, '#ffd24c');
    } else if (e.type === 'dasher') {
      // Panah oranye-merah agresif
      ctx.rotate(e.dashState === 'chase' ? e.rot : e.dashAngle);
      ctx.fillStyle = e.dashState === 'telegraph' ? '#ffe066' : fill;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(e.r * 1.35, 0);
      ctx.lineTo(-e.r * 0.7, -e.r * 0.95);
      ctx.lineTo(-e.r * 0.3, 0);
      ctx.lineTo(-e.r * 0.7, e.r * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.isMiniBoss) {
      // Mini-Bos bermahkota neon
      ctx.rotate(time * 1.4);
      drawStar(ctx, 0, 0, e.r * 1.08, e.r * 0.74, 8, 0, fill);
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#1b0828';
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.45, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ff3864';
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.24, 0, TAU);
      ctx.fill();
    } else if (e.isBoss) {
      // Bos Sektor Raksasa dengan cincin berputar & inti reaktor
      ctx.strokeStyle = '#ffd24c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 1.24, time * 1.8, time * 1.8 + Math.PI * 1.45);
      ctx.stroke();

      drawStar(ctx, 0, 0, e.r * 1.12, e.r * 0.76, 10, -time * 1.1, fill);
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = '#1c0724';
      ctx.beginPath();
      ctx.arc(0, 0, e.r * 0.56, 0, TAU);
      ctx.fill();
      drawStar(ctx, 0, 0, e.r * 0.42, e.r * 0.2, 5, time * 2.5, '#ffd24c');
    }

    ctx.restore();

    // Bilah HP mini di atas Tank / Mini-Bos
    if ((e.type === 'tank' || e.isMiniBoss) && e.hp < e.maxHp) {
      const bw = e.isMiniBoss ? 48 : 32;
      const bx = e.x - bw / 2;
      const by = e.y - e.r - 10;
      ctx.fillStyle = 'rgba(14, 5, 24, 0.85)';
      ctx.fillRect(bx, by, bw, 5);
      ctx.fillStyle = e.isMiniBoss ? '#ff5277' : '#ffd24c';
      ctx.fillRect(bx, by, bw * clamp(e.hp / e.maxHp, 0, 1), 5);
    }
  }

  function drawTopCanvasHud(ctx) {
    const h = state.hero;
    // Panel atas kanvas (XP, HP, Level, Upgrade badges)
    ctx.fillStyle = 'rgba(18, 7, 30, 0.92)';
    ctx.fillRect(0, 0, W, 60);
    ctx.fillStyle = 'rgba(255, 190, 82, 0.35)';
    ctx.fillRect(0, 59, W, 1.5);

    // Bilah XP penuh di paling atas
    const xpRatio = clamp(h.xp / h.xpNeed, 0, 1);
    roundedRect(ctx, 14, 8, W - 28, 14, 7);
    ctx.fillStyle = '#2a123f';
    ctx.fill();
    if (xpRatio > 0.005) {
      const xpGrad = ctx.createLinearGradient(14, 8, W - 14, 8);
      xpGrad.addColorStop(0, '#ffae2b');
      xpGrad.addColorStop(0.55, '#ffe46b');
      xpGrad.addColorStop(1, '#ff5988');
      roundedRect(ctx, 14, 8, Math.max(12, (W - 28) * xpRatio), 14, 7);
      ctx.fillStyle = xpGrad;
      ctx.fill();
    }
    roundedRect(ctx, 14, 8, W - 28, 14, 7);
    ctx.strokeStyle = 'rgba(255, 224, 128, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('LV ' + h.lvl + '  •  XP ' + Math.floor(h.xp) + '/' + h.xpNeed, W / 2, 15.5);

    // Bilah HP Mecha di sisi kiri bawah bar atas
    const hpX = 14;
    const hpY = 30;
    const hpW = 200;
    const hpH = 20;
    const hpRatio = clamp(h.hp / h.maxHp, 0, 1);
    roundedRect(ctx, hpX, hpY, hpW, hpH, 6);
    ctx.fillStyle = '#2d0f22';
    ctx.fill();
    if (hpRatio > 0) {
      roundedRect(ctx, hpX, hpY, Math.max(8, hpW * hpRatio), hpH, 6);
      ctx.fillStyle = hpRatio > 0.5 ? '#3be38e' : hpRatio > 0.25 ? '#ffb838' : '#ff3864';
      ctx.fill();
    }
    roundedRect(ctx, hpX, hpY, hpW, hpH, 6);
    ctx.strokeStyle = 'rgba(255, 232, 240, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('HP ' + Math.ceil(h.hp) + '/' + h.maxHp, hpX + 8, hpY + 10.5);

    // Lencana upgrade aktif & Bilah Overdrive Supernova di kanan bar atas
    let bx = 222;
    const by = 30;
    const odW = 74;
    roundedRect(ctx, bx, by, odW, 20, 6);
    ctx.fillStyle = state.overdriveTimer > 0 ? '#5c1452' : '#261036';
    ctx.fill();
    const odPct = state.overdriveTimer > 0 ? state.overdriveTimer / 7.5 : state.overdriveCharge / 100;
    if (odPct > 0.01) {
      roundedRect(ctx, bx + 1, by + 1, Math.max(6, (odW - 2) * odPct), 18, 5);
      ctx.fillStyle = state.overdriveTimer > 0 ? '#ff4fd8' : '#ffb838';
      ctx.fill();
    }
    roundedRect(ctx, bx, by, odW, 20, 6);
    ctx.strokeStyle = state.overdriveTimer > 0 ? '#ffe866' : 'rgba(255, 214, 107, 0.55)';
    ctx.lineWidth = state.overdriveTimer > 0 ? 1.8 : 1.2;
    ctx.stroke();
    ctx.font = 'bold 9.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.overdriveTimer > 0 ? 'NOVA ' + state.overdriveTimer.toFixed(1) + 's' : 'NOVA ' + Math.floor(state.overdriveCharge) + '%', bx + odW / 2, by + 10.5);
    bx += odW + 6;

    for (const u of UPGRADES) {
      if (u.id === 'heal') continue;
      const lvl = h.upgrades[u.id] || 0;
      if (lvl <= 0) continue;
      roundedRect(ctx, bx, by, 40, 20, 6);
      ctx.fillStyle = 'rgba(42, 16, 62, 0.95)';
      ctx.fill();
      ctx.strokeStyle = u.color;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.font = 'bold 9.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = u.color;
      const abbr =
        u.id === 'multishot' ? 'MRM'
        : u.id === 'orbit' ? 'PDG'
        : u.id === 'chain' ? 'PTR'
        : u.id === 'firerate' ? 'CPT'
        : u.id === 'nova' ? 'NVA'
        : u.id === 'missile' ? 'RDL'
        : 'MGN';
      ctx.fillText(abbr + lvl, bx + 20, by + 10.5);
      bx += 43;
      if (bx > W - 42) break;
    }

    // Jika Bos Sektor sedang aktif, gambar bilah HP Bos mencolok di atas arena
    const boss = state.enemies.find((e) => e.isBoss);
    if (boss) {
      const bw = W - 64;
      const bX = 32;
      const bY = ARENA.y + 12;
      roundedRect(ctx, bX, bY, bw, 22, 8);
      ctx.fillStyle = 'rgba(22, 6, 30, 0.9)';
      ctx.fill();
      roundedRect(ctx, bX + 2, bY + 2, Math.max(0, (bw - 4) * clamp(boss.hp / boss.maxHp, 0, 1)), 18, 6);
      const bGrad = ctx.createLinearGradient(bX, bY, bX + bw, bY);
      bGrad.addColorStop(0, '#ff2a55');
      bGrad.addColorStop(1, '#ffd24c');
      ctx.fillStyle = bGrad;
      ctx.fill();
      roundedRect(ctx, bX, bY, bw, 22, 8);
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('BOS: ' + boss.name.toUpperCase() + '  (' + Math.ceil(boss.hp) + ')', W / 2, bY + 11.5);
    }
  }

  function drawDashButton(ctx) {
    const h = state.hero;
    const ready = h.dashCd <= 0;
    const ratio = ready ? 1 : 1 - h.dashCd / h.dashMaxCd;

    ctx.save();
    ctx.translate(DASH_BTN.x, DASH_BTN.y);

    // Dasar tombol
    ctx.beginPath();
    ctx.arc(0, 0, DASH_BTN.r, 0, TAU);
    ctx.fillStyle = ready ? 'rgba(228, 36, 86, 0.85)' : 'rgba(34, 14, 52, 0.78)';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = ready ? '#ffd86b' : 'rgba(255, 190, 82, 0.35)';
    ctx.stroke();

    // Busur progres cooldown
    if (!ready) {
      ctx.beginPath();
      ctx.arc(0, 0, DASH_BTN.r - 4, -Math.PI / 2, -Math.PI / 2 + ratio * TAU);
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }

    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ready ? '#ffffff' : '#cfb8cc';
    ctx.fillText('DASH', 0, -4);

    ctx.font = 'bold 9px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = ready ? '#ffe48a' : '#a88fa8';
    ctx.fillText(ready ? 'SPACE' : h.dashCd.toFixed(1) + 's', 0, 10);

    ctx.restore();
  }

  function drawVirtualJoystick(ctx) {
    if (!joy.active) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(joy.originX, joy.originY, 46, 0, TAU);
    ctx.fillStyle = 'rgba(255, 196, 86, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 107, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const kx = joy.originX + joy.dx * 36;
    const ky = joy.originY + joy.dy * 36;
    ctx.beginPath();
    ctx.arc(kx, ky, 18, 0, TAU);
    ctx.fillStyle = 'rgba(255, 66, 107, 0.65)';
    ctx.fill();
    ctx.strokeStyle = '#ffd86b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawUpgradeIcon(ctx, id, cx, cy, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.2;
    if (id === 'multishot') {
      for (const ang of [-0.28, 0, 0.28]) {
        ctx.save();
        ctx.rotate(ang - Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-8, -4);
        ctx.lineTo(-8, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (id === 'orbit') {
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, TAU);
      ctx.stroke();
      drawStar(ctx, 14, 0, 6, 2.5, 4, 0, '#ffffff');
      drawStar(ctx, -14, 0, 6, 2.5, 4, 0, color);
    } else if (id === 'chain') {
      ctx.beginPath();
      ctx.moveTo(4, -15);
      ctx.lineTo(-8, 1);
      ctx.lineTo(1, 1);
      ctx.lineTo(-5, 16);
      ctx.lineTo(9, -2);
      ctx.lineTo(0, -2);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'firerate') {
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 9 - 2, -10);
        ctx.lineTo(i * 9 + 7, 0);
        ctx.lineTo(i * 9 - 2, 10);
        ctx.stroke();
      }
    } else if (id === 'nova') {
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, TAU);
      ctx.stroke();
      drawStar(ctx, 0, 0, 9, 4, 8, 0, color);
    } else if (id === 'missile') {
      ctx.rotate(-Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 6);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'magnet') {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 2, 11, Math.PI, 0);
      ctx.lineTo(11, 12);
      ctx.moveTo(-11, 2);
      ctx.lineTo(-11, 12);
      ctx.stroke();
    } else {
      // Pulih & Perisai (tanda plus)
      ctx.fillRect(-4, -13, 8, 26);
      ctx.fillRect(-13, -4, 26, 8);
    }
    ctx.restore();
  }

  function drawUpgradeOverlay(ctx, time) {
    const menu = state.upgradeMenu;
    if (!menu.active) return;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 4, 22, 0.8)';
    ctx.fillRect(0, 0, W, H);

    // Header naik level
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffd86b';
    ctx.fillText('NAIK KE LV ' + state.hero.lvl + '!', W / 2, 134);

    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#f2d9e6';
    ctx.fillText('Pilih 1 dari 3 Upgrade  •  Ketuk kartu atau tekan [1] [2] [3]', W / 2, 170);

    for (let i = 0; i < menu.cards.length; i++) {
      const card = menu.cards[i];
      const rect = CARD_RECTS[i];
      const isHover = hoveredCard === i;
      const nextLvl = (state.hero.upgrades[card.id] || 0) + 1;

      roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
      const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
      grad.addColorStop(0, isHover ? '#3d1957' : '#26103a');
      grad.addColorStop(1, isHover ? '#4d1a46' : '#1b0b2b');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.lineWidth = isHover ? 3 : 2;
      ctx.strokeStyle = isHover ? '#ffffff' : card.color;
      ctx.stroke();

      // Lingkaran ikon di kiri kartu
      ctx.beginPath();
      ctx.arc(rect.x + 52, rect.y + rect.h / 2, 28, 0, TAU);
      ctx.fillStyle = 'rgba(15, 6, 26, 0.85)';
      ctx.fill();
      ctx.strokeStyle = card.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawUpgradeIcon(ctx, card.id, rect.x + 52, rect.y + rect.h / 2, card.color);

      // Lencana tombol [1] [2] [3]
      roundedRect(ctx, rect.x + rect.w - 44, rect.y + 12, 30, 24, 6);
      ctx.fillStyle = card.color;
      ctx.fill();
      ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#180824';
      ctx.fillText(String(i + 1), rect.x + rect.w - 29, rect.y + 24.5);

      // Teks judul, level baru & deskripsi
      ctx.textAlign = 'left';
      ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(card.name, rect.x + 96, rect.y + 34);

      ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = card.color;
      const lvlText = card.id === 'heal' ? 'INSTAN' : 'LV ' + nextLvl + ' / ' + card.max;
      ctx.fillText(lvlText + '  •  ' + card.short, rect.x + 96, rect.y + 56);

      ctx.font = '500 12.5px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#e5cfe0';
      ctx.fillText(card.desc, rect.x + 96, rect.y + 78);
    }

    // Petunjuk pulse di bawah
    ctx.globalAlpha = 0.7 + Math.sin(time * 5) * 0.25;
    ctx.textAlign = 'center';
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffd86b';
    ctx.fillText('Aksi dilanjutkan otomatis setelah memilih', W / 2, 586);
    ctx.restore();
  }

  function render(time) {
    elapsedRender = time || 0;
    const ctx = view.ctx;
    if (!state) state = makeState(currentLevelIndex, currentDiffKey);
    const sk = activeSkin();
    const h = state.hero;

    ctx.save();
    if (state.shake > 0.1) {
      const sx = (Math.random() - 0.5) * state.shake;
      const sy = (Math.random() - 0.5) * state.shake;
      ctx.translate(sx, sy);
    }

    drawArenaBackground(ctx, elapsedRender);

    // Cincin gelombang dorong & efek
    for (const r of state.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.75;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Lingkaran magnet halus di sekitar Mecha
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 214, 107, 0.13)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.magnetRadius, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Kristal XP
    for (const g of state.gems) {
      const col = g.tier === 'epic' ? '#d470ff' : g.tier === 'rare' ? '#56e6ff' : '#ffd86b';
      const pulse = 1 + Math.sin(g.phase) * 0.14;
      drawStar(ctx, g.x, g.y, g.r * pulse, g.r * 0.45 * pulse, 4, g.phase * 0.4, col);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r * 0.28, 0, TAU);
      ctx.fill();
    }

    // Medkit
    for (const m of state.medkits) {
      const bob = Math.sin(m.phase) * 2.5;
      ctx.save();
      ctx.translate(m.x, m.y + bob);
      ctx.fillStyle = '#143828';
      ctx.strokeStyle = '#4dff9c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.r, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4dff9c';
      ctx.fillRect(-2.5, -5.5, 5, 11);
      ctx.fillRect(-5.5, -2.5, 11, 5);
      ctx.restore();
    }

    // Bayangan Dash
    for (const gh of state.ghosts) {
      sk.drawDashGhost(ctx, gh.x, gh.y, h.r, gh.angle, gh.alpha);
    }

    // Peluru Mecha
    for (const b of state.bullets) {
      sk.drawBullet(ctx, b.x, b.y, b.angle, b.r, elapsedRender);
    }

    // Rudal Pelacak (Homing)
    for (const m of state.missiles) {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.fillStyle = '#7cff6b';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, -4.5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.arc(-5, 0, 2.6, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Musuh
    for (const e of state.enemies) {
      drawEnemy(ctx, e, elapsedRender);
    }

    // Peluru Musuh
    for (const b of state.enemyBullets) {
      ctx.save();
      ctx.fillStyle = b.color + '44';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 1.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.45, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Pedang Orbit mengitari Mecha
    const blades = h.upgrades.orbit || 0;
    if (blades > 0) {
      const orbitR = 62;
      for (let i = 0; i < blades; i++) {
        const a = h.orbitAngle + (i * TAU) / blades;
        sk.drawBlade(ctx, h.x + Math.cos(a) * orbitR, h.y + Math.sin(a) * orbitR, a, 12, elapsedRender);
      }
    }

    // Aura kosmik Mode Overdrive / Supernova di sekitar Mecha & bingkai arena
    if (state.overdriveTimer > 0) {
      const auraR = 32 + Math.sin(elapsedRender * 12) * 5;
      const odAura = ctx.createRadialGradient(h.x, h.y, 8, h.x, h.y, auraR);
      odAura.addColorStop(0, 'rgba(255, 232, 102, 0.52)');
      odAura.addColorStop(0.6, 'rgba(255, 79, 216, 0.28)');
      odAura.addColorStop(1, 'rgba(255, 79, 216, 0)');
      ctx.fillStyle = odAura;
      ctx.beginPath();
      ctx.arc(h.x, h.y, auraR, 0, TAU);
      ctx.fill();

      roundedRect(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, 14);
      ctx.strokeStyle = 'rgba(255, 224, 90, ' + (0.65 + 0.25 * Math.sin(elapsedRender * 10)).toFixed(2) + ')';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Mecha Pahlawan
    sk.drawHero(ctx, h.x, h.y, h.r, h.aimAngle, h.moveAngle, elapsedRender, {
      moving: h.moving,
      invuln: h.invuln > 0,
      dashing: h.dashTimer > 0,
      hitFlash: h.hitFlash,
      recoil: h.recoil,
    });

    // Sambaran Rantai Petir
    for (const bolt of state.bolts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, bolt.life / bolt.maxLife);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? '#4de3ff' : '#ffffff';
        ctx.lineWidth = pass === 0 ? 5 : 2;
        ctx.beginPath();
        for (let i = 0; i < bolt.points.length; i++) {
          const p = bolt.points[i];
          if (i === 0) {
            ctx.moveTo(p.x, p.y);
          } else {
            const prev = bolt.points[i - 1];
            const mx = (prev.x + p.x) / 2 + Math.sin(elapsedRender * 60 + i * 7) * 9;
            const my = (prev.y + p.y) / 2 + Math.cos(elapsedRender * 55 + i * 5) * 9;
            ctx.lineTo(mx, my);
            ctx.lineTo(p.x, p.y);
          }
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Partikel ledakan & percikan skin
    for (const p of state.particles) {
      sk.drawSpark(ctx, p);
    }

    // Teks popup
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 13px system-ui, -apple-system, sans-serif';
    for (const p of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }

    // Banner peringatan Bos Sektor
    if (state.bossBanner > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.bossBanner);
      roundedRect(ctx, 56, H * 0.42, W - 112, 66, 14);
      ctx.fillStyle = 'rgba(138, 12, 46, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#ffd86b';
      ctx.fillText('PERINGATAN: BOS SEKTOR TIBA!', W / 2, H * 0.42 + 24);
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Kalahkan ' + (state.level.boss ? state.level.boss.name : 'Bos') + ' untuk menuntaskan sektor', W / 2, H * 0.42 + 46);
      ctx.restore();
    }

    drawTopCanvasHud(ctx);
    drawVirtualJoystick(ctx);
    drawDashButton(ctx);
    drawUpgradeOverlay(ctx, elapsedRender);

    ctx.restore();
  }

  /* ---------- Mount Shell & Input ---------- */

  const shell = Supis.mount({
    id: 'serbu-bintang',
    hud: [
      { id: 'level', label: 'Sektor', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'time', label: 'Sisa', value: '0:45' },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Serbu Bintang',
      text: 'Bertahan di 50 sektor kosmik (5 Babak), nyalakan Mode Overdrive Supernova, pilih 8 upgrade roguelite, dan tumbangkan 5 Bos Besar!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Huru-Hara' },
        ],
      },
    ],
    campaign: LEVELS,
    onStart({ options, level }) {
      currentLevelIndex = clamp((level || 1) - 1, 0, LEVELS.length - 1);
      currentDiffKey = options && DIFFS[options.diff] ? options.diff : 'normal';
      state = makeState(currentLevelIndex, currentDiffKey);
      resetJoystick();
      hoveredCard = -1;

      shell.setHud('level', (currentLevelIndex + 1) + '/' + LEVELS.length);
      shell.setHud('score', 0);
      shell.setHud('time', formatTimer(state.timeLeft));

      // Spawn gelombang pembuka langsung agar aksi langsung hidup di detik pertama
      for (let i = 0; i < 3; i++) {
        spawnEnemy(pickEnemyType(state.level.weights));
      }
    },
    onReady() {
      currentLevelIndex = clamp((shell.level || 1) - 1, 0, LEVELS.length - 1);
      currentDiffKey = shell.options && DIFFS[shell.options.diff] ? shell.options.diff : 'normal';
      state = makeState(currentLevelIndex, currentDiffKey);
      resetJoystick();
      shell.setHud('level', (currentLevelIndex + 1) + '/' + LEVELS.length);
      shell.setHud('score', 0);
      shell.setHud('time', formatTimer(state.timeLeft));
    },
    onPause() {
      resetJoystick();
    },
    onResume() {
      resetJoystick();
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Serbu Bintang');
  view.canvas.style.touchAction = 'none';

  function cardAt(pt) {
    for (let i = 0; i < CARD_RECTS.length; i++) {
      const r = CARD_RECTS[i];
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) return i;
    }
    return -1;
  }

  // Pointer: Joystick Virtual 360°, tombol DASH, dan tap kartu Upgrade
  view.canvas.addEventListener('pointerdown', (e) => {
    if (!state || shell.state !== 'playing') return;
    const pt = view.toLogical(e);

    if (state.upgradeMenu.active) {
      const idx = cardAt(pt);
      if (idx >= 0) applyUpgrade(idx);
      return;
    }

    // Cek ketuk tombol DASH di pojok kanan bawah
    if (distSq(pt.x, pt.y, DASH_BTN.x, DASH_BTN.y) <= (DASH_BTN.r + 10) * (DASH_BTN.r + 10)) {
      triggerDash();
      return;
    }

    // Aktifkan joystick virtual 360° di mana saja di arena
    joy.active = true;
    joy.pointerId = e.pointerId !== undefined ? e.pointerId : 1;
    joy.originX = pt.x;
    joy.originY = pt.y;
    joy.x = pt.x;
    joy.y = pt.y;
    joy.dx = 0;
    joy.dy = 0;
    if (view.canvas.setPointerCapture && e.pointerId !== undefined) {
      try {
        view.canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        /* abaikan */
      }
    }
  });

  view.canvas.addEventListener('pointermove', (e) => {
    if (!state || shell.state !== 'playing') return;
    const pt = view.toLogical(e);

    if (state.upgradeMenu.active) {
      hoveredCard = cardAt(pt);
      return;
    }

    if (!joy.active) return;
    const pid = e.pointerId !== undefined ? e.pointerId : 1;
    if (joy.pointerId !== pid) return;

    joy.x = pt.x;
    joy.y = pt.y;
    const dx = pt.x - joy.originX;
    const dy = pt.y - joy.originY;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      joy.dx = 0;
      joy.dy = 0;
    } else {
      const mag = Math.min(1, dist / 46);
      joy.dx = (dx / dist) * mag;
      joy.dy = (dy / dist) * mag;
    }
  });

  function onPointerEnd(e) {
    if (!joy.active) return;
    const pid = e && e.pointerId !== undefined ? e.pointerId : 1;
    if (joy.pointerId === pid) resetJoystick();
  }

  view.canvas.addEventListener('pointerup', onPointerEnd);
  view.canvas.addEventListener('pointercancel', onPointerEnd);

  // Keyboard: WASD / Arrow 8 arah, Space Dash, Digit1/Digit2/Digit3 pilih kartu upgrade
  shell.onKey((code, info) => {
    if (!state || shell.state !== 'playing') return false;

    if (state.upgradeMenu.active) {
      if (info && info.repeat) return true;
      if (code === 'Digit1' || code === 'Numpad1') return applyUpgrade(0);
      if (code === 'Digit2' || code === 'Numpad2') return applyUpgrade(1);
      if (code === 'Digit3' || code === 'Numpad3') return applyUpgrade(2);
      return false;
    }

    if (code === 'Space') {
      if (!info || !info.repeat) triggerDash();
      return true;
    }

    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD'
    ) {
      return true;
    }

    return false;
  });

  /* ---------- AI ----------
     Meriamnya menembak sendiri, jadi AI cukup mengurus gerak: menjauh dari musuh dan peluru, sambil memungut kristal XP.
     every: jeda berpikir (detik). look: sejauh apa bahaya diperkirakan (detik). blind: peluang lengah. rest: peluang diam sejenak.
     fear: jarak aman ke musuh (piksel). rash: peluang nekat mendekati musuh tiap 1,5 detik. pick: lama memilih kartu upgrade (detik). */
  const BRAIN = {
    easy: { every: 0.6, look: 0.3, blind: 0.75, rest: 0.45, fear: 6, rash: 0.6, pick: 3.4, dash: false },
    medium: { every: 0.26, look: 0.5, blind: 0.35, rest: 0.15, fear: 24, rash: 0.2, pick: 1.8, dash: false },
    hard: { every: 0.09, look: 0.8, blind: 0, rest: 0, fear: 60, rash: 0, pick: 0.5, dash: true },
  };
  const FAVORITES = ['multishot', 'firerate', 'missile', 'nova', 'chain', 'orbit', 'magnet', 'heal'];
  const brain = { state: null, wait: 0, pick: 0, mood: 0, rash: false };

  /** Perkiraan letak musuh t detik lagi. Penyerbu melesat lurus di garis merahnya, yang lain mengejar. */
  function enemyAt(e, t) {
    if (e.dashState === 'telegraph' || e.dashState === 'dashing') {
      const run = 320 * (e.dashState === 'dashing' ? t : Math.max(0, t - e.dashTimer));
      return [e.x + Math.cos(e.dashAngle) * run, e.y + Math.sin(e.dashAngle) * run];
    }
    const away = Math.hypot(state.hero.x - e.x, state.hero.y - e.y) || 1;
    const run = e.type === 'shooter' ? 0 : Math.min(away, e.speed * t);
    return [e.x + ((state.hero.x - e.x) / away) * run, e.y + ((state.hero.y - e.y) / away) * run];
  }

  function peril(dx, dy, mind) {
    const h = state.hero;
    const pace = h.speed / (dx && dy ? Math.SQRT2 : 1);
    let sum = 0;
    for (let t = 0.08; t <= mind.look; t += 0.12) {
      const x = clamp(h.x + dx * pace * t, ARENA.x + h.r + 4, ARENA.x + ARENA.w - h.r - 4);
      const y = clamp(h.y + dy * pace * t, ARENA.y + h.r + 4, ARENA.y + ARENA.h - h.r - 4);
      for (const e of state.enemies) {
        const [ex, ey] = enemyAt(e, t);
        const room = Math.hypot(ex - x, ey - y) - e.r - h.r;
        if (room < mind.fear) sum += (mind.fear - room + (room < 0 ? 60 : 0)) * (1.2 - t);
      }
      for (const b of state.enemyBullets) {
        const room = Math.hypot(b.x + b.vx * t - x, b.y + b.vy * t - y) - b.r - h.r;
        if (room < 16) sum += (room < 0 ? 90 : 16 - room) * (1.2 - t);
      }
    }
    return sum;
  }

  /** Kristal atau medkit yang paling berharga dibanding jaraknya. Bila tidak ada, kembali ke tengah. */
  function chooseGoal() {
    const h = state.hero;
    let best = { x: W / 2, y: ARENA.y + ARENA.h / 2, worth: 0 };
    const weigh = (item, value) => {
      const worth = value / (60 + Math.hypot(item.x - h.x, item.y - h.y));
      if (worth > best.worth) best = { x: item.x, y: item.y, worth };
    };
    for (const g of state.gems) if (!g.magnetized) weigh(g, 20 + g.xp);
    for (const m of state.medkits) if (h.hp < h.maxHp) weigh(m, 120);
    return best;
  }

  function chooseCard(ai) {
    const { cards } = state.upgradeMenu;
    if (ai.level === 'easy') return Math.floor(ai.rand() * cards.length);
    const rank = (card) => (card.id === 'heal' && state.hero.hp < state.hero.maxHp * 0.5 ? -1 : FAVORITES.indexOf(card.id));
    return cards.reduce((best, card, i) => (rank(card) < rank(cards[best]) ? i : best), 0);
  }

  function think(dt, ai) {
    const mind = BRAIN[ai.level];
    if (brain.state !== state) Object.assign(brain, { state, wait: 0, pick: 0, mood: 0 }); // ronde baru
    if (state.upgradeMenu.active) {
      brain.pick += dt;
      if (brain.pick < mind.pick) return;
      brain.pick = 0;
      ai.press('Digit' + (chooseCard(ai) + 1));
      return;
    }
    if ((brain.wait -= dt) > 0) return;
    brain.wait = mind.every;
    if ((brain.mood -= mind.every) <= 0) Object.assign(brain, { mood: 1.5, rash: ai.rand() < mind.rash });
    const h = state.hero;
    const goal = (brain.rash && findNearestEnemy(h.x, h.y)) || chooseGoal();
    const lazy = brain.rash || ai.rand() < mind.blind;
    let best = null;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const reach = 24 / (dx && dy ? Math.SQRT2 : 1);
        const risk = lazy ? 0 : peril(dx, dy, mind);
        const cost = risk + Math.hypot(h.x + dx * reach - goal.x, h.y + dy * reach - goal.y) * 0.8;
        if (!best || cost < best.cost) best = { dx, dy, risk, cost };
      }
    }
    if (!brain.rash && ai.rand() < mind.rest) best = { dx: 0, dy: 0, risk: 0 };
    ai.hold('ArrowLeft', best.dx < 0);
    ai.hold('ArrowRight', best.dx > 0);
    ai.hold('ArrowUp', best.dy < 0);
    ai.hold('ArrowDown', best.dy > 0);
    if (mind.dash && best.risk > 220 && h.dashCd <= 0) ai.press('Space');
  }
  if (Supis.bot) shell.bot(think);

  shell.loop(update, render);
  shell.ready();
})();
