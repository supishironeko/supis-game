/* Orbit Rona • tembak warna di orbit bintang. Semua panjang dalam piksel logis,
   kecepatan dalam piksel/detik. Urutan rantai dari gerbang akhir ke pintu masuk. */
(function () {
  'use strict';

  const ID = 'orbit-rona';
  const W = 480, H = 680, X = 240, Y = 340;
  const TAU = 2 * Math.PI;
  const D = 32; // jarak pusat dua bola di sepanjang lintasan
  const WILD = -1;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const routes = [
    // sudut awal (putaran), panjang (putaran), jumlah kelopak, lekuk, susut jari-jari
    [0.28, 0.91, 2, 0.05, 0.00], [0.09, 0.89, 3, 0.20, 0.03],
    [0.53, 0.93, 4, 0.18, 0.00], [0.66, 1.19, 2, 0.08, 0.37],
    [0.19, 0.92, 5, 0.18, 0.01], [0.85, 0.88, 2, 0.33, 0.00],
    [0.35, 1.28, 3, 0.08, 0.39], [0.73, 0.94, 4, 0.25, 0.00],
    [0.97, 0.91, 6, 0.16, 0.04], [0.38, 1.40, 2, 0.04, 0.43],
  ];

  const bonusText = {
    streak: n => n + ' kombo beruntun',
    time: n => 'Tuntas dalam ' + n + ' detik',
    shots: n => 'Maksimal ' + n + ' tembakan',
    chain: n => n + ' reaksi berantai',
  };

  // Setiap baris mengatur pola, tekanan waktu, dan misi bintangnya sendiri.
  // ice/nova: selang kemunculan, pulse: periode arus, mist: banyak sektor,
  // limit: batas detik, ammo: batas tembakan. Misi bintang tidak mengunci progres.
  const campaign = [
    // Teluk fajar
    ['Cincin Fajar', 0, 18, 13, 'streak', 2, {}],
    ['Daun Komet', 1, 22, 15, 'time', 40, {}],
    ['Bujur Cahaya', 2, 24, 16, 'shots', 20, { nova: 8 }],
    ['Pusaran Muda', 3, 26, 15, 'chain', 1, {}],
    ['Bunga Api', 4, 28, 18, 'streak', 3, { nova: 6 }],
    ['Pasang Naik', 5, 26, 15, 'shots', 20, { pulse: 8 }],
    ['Dua Lengan', 6, 30, 18, 'time', 42, { nova: 7 }],
    ['Jendela Surya', 7, 28, 17, 'chain', 1, { pulse: 7 }],
    ['Bintang Enam', 8, 32, 19, 'streak', 3, { limit: 65 }],
    ['Mercusuar', 9, 36, 20, 'shots', 26, { pulse: 6, nova: 8 }],

    // Sabuk kristal
    ['Butir Embun', 1, 28, 16, 'time', 45, { ice: 8 }],
    ['Danau Kaca', 5, 30, 17, 'shots', 24, { ice: 7, nova: 9 }],
    ['Rasi Dingin', 0, 34, 19, 'streak', 3, { ice: 6 }],
    ['Gua Biru', 6, 36, 18, 'chain', 1, { ice: 6, pulse: 8 }],
    ['Mahkota Es', 8, 34, 20, 'time', 45, { ice: 5, nova: 7 }],
    ['Kilau Terakhir', 3, 36, 18, 'shots', 27, { ammo: 45, nova: 9 }],
    ['Sayap Beku', 2, 40, 20, 'streak', 4, { ice: 8, limit: 72 }],
    ['Roda Salju', 4, 38, 19, 'chain', 1, { ice: 5, pulse: 7 }],
    ['Pecahan Bulan', 9, 42, 21, 'time', 48, { ice: 7, nova: 8, ammo: 49 }],
    ['Istana Embun', 7, 44, 21, 'shots', 33, { ice: 5, pulse: 6, nova: 9 }],

    // Gurun gerhana
    ['Selubung', 2, 34, 18, 'streak', 3, { mist: 1 }],
    ['Jam Pasir', 4, 36, 19, 'time', 42, { mist: 1, limit: 64 }],
    ['Kubah Surya', 3, 38, 21, 'shots', 30, { mist: 1, nova: 7 }],
    ['Debu Merah', 8, 40, 19, 'chain', 1, { mist: 1, pulse: 7 }],
    ['Mata Gerhana', 0, 42, 20, 'streak', 4, { mist: 2, nova: 8 }],
    ['Bukit Senja', 7, 44, 20, 'time', 54, { mist: 1, ice: 7 }],
    ['Dua Bayang', 6, 46, 22, 'shots', 35, { mist: 2, ammo: 52 }],
    ['Lembah Jingga', 5, 42, 21, 'chain', 2, { mist: 1, ice: 8, pulse: 6 }],
    ['Pulau Bara', 9, 48, 22, 'time', 55, { mist: 2, nova: 8, limit: 78 }],
    ['Pintu Malam', 1, 50, 21, 'streak', 4, { mist: 2, ice: 6, nova: 7 }],

    // Hutan aurora
    ['Rona Kelima', 5, 42, 19, 'shots', 32, { ammo: 52 }],
    ['Api Utara', 9, 46, 21, 'streak', 4, { pulse: 5, nova: 7 }],
    ['Pucuk Cemara', 7, 46, 20, 'time', 52, { ice: 4, nova: 9 }],
    ['Belah Langit', 0, 48, 22, 'chain', 2, { mist: 1, limit: 82 }],
    ['Gelombang', 6, 50, 21, 'shots', 38, { pulse: 5, ammo: 57, ice: 9 }],
    ['Taman Cahaya', 8, 54, 23, 'streak', 5, { ice: 7, nova: 6, limit: 76 }],
    ['Arus Hijau', 1, 50, 21, 'time', 56, { mist: 2, pulse: 5 }],
    ['Teratai Neon', 3, 54, 22, 'shots', 46, { mist: 1, ammo: 62, ice: 6 }],
    ['Jarum Angin', 4, 56, 23, 'chain', 2, { pulse: 6, ice: 6, limit: 94 }],
    ['Tirai Kutub', 2, 58, 22, 'streak', 5, { mist: 2, pulse: 6, nova: 7, ice: 8 }],

    // Inti nebula
    ['Pijar Ungu', 8, 52, 22, 'time', 56, { mist: 2, limit: 78, nova: 8 }],
    ['Ruang Hampa', 6, 54, 23, 'shots', 39, { ammo: 57, ice: 7, nova: 9 }],
    ['Kembang Nova', 4, 62, 25, 'streak', 5, { nova: 5, pulse: 4 }],
    ['Sisa Planet', 1, 56, 22, 'chain', 2, { ice: 4, mist: 1, limit: 95 }],
    ['Tepi Waktu', 7, 58, 23, 'time', 62, { pulse: 5, limit: 85, ammo: 64 }],
    ['Simpul Gelap', 3, 60, 24, 'shots', 45, { mist: 2, ice: 6, pulse: 6 }],
    ['Badai Komet', 5, 62, 22, 'streak', 5, { ice: 5, pulse: 4, nova: 8 }],
    ['Satelit Sunyi', 0, 64, 24, 'chain', 2, { mist: 2, pulse: 5, ammo: 72 }],
    ['Segel Bintang', 2, 66, 25, 'time', 68, { mist: 1, ice: 5, limit: 96, nova: 7 }],
    ['Jantung Rona', 9, 72, 26, 'shots', 52, { mist: 2, ice: 6, pulse: 5, nova: 7, limit: 110 }],
  ].map(([name, route, count, speed, mission, target, extra], i) => {
    const world = Math.floor(i / 10);
    const rules = [];
    if (extra.nova) rules.push('nova meledak');
    if (extra.pulse) rules.push('arus tiap ' + extra.pulse + ' dtk');
    if (extra.ice) rules.push('es dua lapis');
    if (extra.mist) rules.push(extra.mist + ' zona kabut');
    if (extra.limit) rules.push(extra.limit + ' detik');
    if (extra.ammo) rules.push(extra.ammo + ' peluru');
    const bonus = bonusText[mission](target);
    const goal = 'Habiskan ' + count + ' bola' + (rules.length ? ' • ' + rules.join(', ') : '') + '. ★ ' + bonus + '.';
    return { name, goal, bonus, route, count, speed, mission, target, world, level: i + 1, colors: i < 6 ? 3 : i < 30 ? 4 : 5, ...extra };
  });

  // Panjang busur, bukan sudut, menentukan posisi. Jadinya kecepatan dan
  // jarak antarbola tetap sama di lintasan bersudut, bergelombang, atau spiral.
  function track(level) {
    const [start, turns, lobes, dip, taper] = routes[level.route];
    const direction = level.level % 2 ? 1 : -1;
    const points = [];
    let length = 0;
    for (let i = 0; i <= 720; i++) {
      const t = i / 720;
      const a = (start + level.world * 0.176 + direction * turns * t) * TAU;
      const p = level.world * 1.31;
      const r = (1 - taper * t) * (1 - dip * (0.5 + 0.5 * Math.cos(lobes * a + p)));
      const x = X + 202 * r * Math.cos(a);
      const y = Y + 244 * r * Math.sin(a);
      if (i) length += Math.hypot(x - points[i - 1].x, y - points[i - 1].y);
      points.push({ x, y, s: length });
    }
    function at(s) {
      let lo = 0, hi = points.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (points[mid].s <= s) lo = mid;
        else hi = mid;
      }
      const a = points[lo], b = points[hi];
      const f = clamp((s - a.s) / (b.s - a.s), 0, 1);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    }
    return { length, points, at };
  }

  // Satu level punya urutan yang konsisten agar rute dapat dipelajari.
  function generator(seed) {
    let n = seed;
    return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  function makeRound(level, event) {
    const random = generator(level.level * 3779);
    const route = track(level);
    const train = [];
    let color = 0, run = 0;
    for (let i = 0; i < level.count; i++) {
      if (!run) {
        color = (color + 1 + Math.floor(random() * (level.colors - 1))) % level.colors;
        run = random() < (level.world ? 0.68 : 0.85) ? 2 : 1;
      }
      const nova = !!level.nova && (i + 2) % level.nova === 0;
      train.push({ color, nova, ice: !!level.ice && !nova && (i + 1) % level.ice === 0 });
      run--;
    }
    let head = 0, cursor = 0, cascade = 0, wait = 0, pending = null;
    const chain = [];
    const state = {
      level, route, chain, time: 0, score: 0, streak: 0, best: 0, reactions: 0, missed: 0,
      fired: 0, charge: 0, left: level.count, pulse: false, fever: 0, feverMult: 1, done: false, shot: null,
      update, fire, swap, aim, hidden, bonusMet,
    };

    function bonusMet() {
      const n = level.target;
      switch (level.mission) {
        case 'shots': return state.fired <= n;
        case 'time': return state.time <= n;
        case 'chain': return state.reactions >= n;
        case 'streak': return state.best >= n;
      }
    }

    function fill() {
      // Rombongan berikut langsung terlihat saat seluruh layar bersih.
      if (!chain.length) head = (Math.min(12 + level.world, train.length - cursor) - 1) * D;
      while (cursor < train.length && head >= D * chain.length) {
        chain.push(train[cursor++]);
      }
      state.left = train.length - cursor + chain.length;
    }

    function place(dt) {
      for (let i = 0; i < chain.length; i++) {
        const b = chain[i];
        const s = head - i * D;
        b.s = b.s === undefined || !wait ? s : b.s + (s - b.s) * Math.min(1, dt * 25);
        const p = route.at(b.s);
        b.x = p.x;
        b.y = p.y;
      }
    }

    function pick(avoid) {
      const bag = [];
      for (let i = 0; i < chain.length; i++) {
        const color = chain[i].color;
        if (color !== avoid) {
          bag.push(color);
          if (i && chain[i - 1].color === color) bag.push(color, color);
        }
      }
      return bag.length ? bag[Math.floor(random() * bag.length)] : avoid;
    }

    function reload() {
      if (!chain.length) return;
      const absent = c => c !== WILD && !chain.some(b => b.color === c);
      if (state.charge >= 4) {
        state.current = WILD;
        state.charge = 0;
      } else if (absent(state.current)) {
        state.current = pick();
      }
      if (absent(state.next)) state.next = pick(state.current);
    }

    function hidden(b) {
      if (!level.mist || b.nova) return false;
      return Math.cos(level.mist * Math.atan2(b.y - Y, b.x - X) - state.time * 1.22) > 0.895;
    }

    // Balok bidik dan peluru memakai hasil raycast yang sama, termasuk sisi sisip.
    function aim(angle) {
      const dx = Math.cos(angle), dy = Math.sin(angle);
      let distance = 460, hit = -1;
      for (let i = 0; i < chain.length; i++) {
        const x = chain[i].x - X, y = chain[i].y - Y;
        const along = x * dx + y * dy;
        const cross = x * dy - y * dx;
        if (along < 0 || Math.abs(cross) > 25) continue;
        const d = along - Math.sqrt(625 - cross * cross);
        if (d < distance) {
          distance = d;
          hit = i;
        }
      }
      const x = X + distance * dx, y = Y + distance * dy;
      let index = hit;
      if (hit >= 0) {
        const b = chain[hit];
        const a = route.at(b.s - 2), z = route.at(b.s + 2);
        if ((x - b.x) * (z.x - a.x) + (y - b.y) * (z.y - a.y) < 0) index++;
      }
      return { x, y, hit, index, dx, dy, distance };
    }

    function swap() {
      if (state.done || state.shot || wait > 0) return false;
      [state.current, state.next] = [state.next, state.current];
      return true;
    }

    function fire(angle) {
      if (state.done || state.shot || wait > 0 || state.time >= level.limit) return false;
      state.shot = { ...aim(angle), d: 26, color: state.current };
      state.fired++;
      event('fire');
      return true;
    }

    function match(index) {
      const color = chain[index].color;
      let from = index, to = index + 1;
      while (from > 0 && chain[from - 1].color === color) from--;
      while (to < chain.length && chain[to].color === color) to++;
      return to - from >= 3 ? { from, to } : null;
    }

    function burst(group) {
      let { from, to } = group;
      const nova = chain.slice(from, to).some(b => b.nova);
      if (nova) {
        from = Math.max(0, from - 2);
        to = Math.min(chain.length, to + 2);
      }
      const hit = chain.slice(from, to);
      const saved = [];
      for (const b of hit) {
        if (b.ice && !nova) {
          b.ice = false;
          saved.push(b);
        } else event('spark', b);
      }
      if (cascade++) state.reactions++;
      else state.streak++;
      state.best = Math.max(state.best, state.streak);
      state.charge++;
      const wasFever = state.fever > 0;
      if (state.streak >= 3 || cascade >= 2) state.fever = 7;
      else if (state.fever > 0) state.fever = Math.min(7, state.fever + 2.5);
      const fever = state.fever > 0;
      const feverStart = fever && !wasFever;
      const mult = fever ? (cascade >= 3 || state.streak >= 5 ? 3 : 2) : 1;
      state.feverMult = mult;
      const baseScore = (hit.length - saved.length) * (30 + 5 * Math.min(5, state.streak - 1)) + (cascade - 1) * 100;
      const score = baseScore * mult;
      state.score += score;
      event('burst', { at: hit[Math.floor(hit.length / 2)], score, cascade, nova, streak: state.streak, ice: saved.length, fever, mult, feverStart });
      chain.splice(from, hit.length, ...saved);
      const removed = hit.length - saved.length;
      head = Math.max((chain.length - 1) * D, head - D * removed * (from === 0 ? 1 : 0.67));
      // Setelah ujung merapat, hanya sambungan baru yang dapat memicu reaksi berikut.
      const edge = from + saved.length;
      pending = edge > 0 && edge < chain.length && chain[edge - 1].color === chain[edge].color ? match(edge) : null;
      if (saved.length && from > 0 && chain[from - 1].color === saved[0].color) pending = match(from) || pending;
      wait = 0.16;
    }

    function land(shot) {
      state.shot = null;
      state.current = state.next;
      state.next = undefined;
      cascade = 0;
      if (shot.hit < 0) {
        state.missed++;
        state.streak = 0;
        state.fever = 0;
        state.feverMult = 1;
        wait = 0.04;
        return;
      }
      const color = shot.color === WILD ? chain[shot.hit].color : shot.color;
      head += D;
      chain.splice(shot.index, 0, { color, x: shot.x, y: shot.y });
      const group = match(shot.index);
      if (group) burst(group);
      else {
        state.streak = 0;
        state.fever = Math.max(0, state.fever - 2.5);
        if (!state.fever) state.feverMult = 1;
        wait = 0.10;
      }
    }

    function end(win, reason) {
      place(0); // bola yang baru masuk pada frame terakhir sudah punya tempat
      state.left = train.length - cursor + chain.length;
      state.done = true;
      const stars = win ? 1 + Number(state.missed <= 2) + Number(bonusMet()) : 0;
      event('end', { win, stars, reason });
    }

    function update(dt) {
      if (state.done) return;
      state.time += dt;
      if (state.fever > 0) {
        state.fever = Math.max(0, state.fever - dt);
        if (!state.fever) state.feverMult = 1;
      }
      state.pulse = Boolean(level.pulse && state.time % level.pulse > level.pulse - 1.4);
      head += level.speed * (state.pulse ? 2.65 : 1) * dt;
      if (state.shot) {
        state.shot.d += dt * 1450;
        if (state.shot.d >= state.shot.distance) land(state.shot);
      } else if (wait > 0) {
        wait = Math.max(0, wait - dt);
        if (!wait) {
          if (pending) burst(pending);
          else {
            fill();
            if (!chain.length) return end(true);
            reload();
            if (state.fired >= level.ammo) return end(false, 'Peluru habis');
          }
        }
      } else {
        if (state.time >= level.limit) return end(false, 'Waktu habis');
        // Tidak ada lompatan ke depan untuk pemain yang menyisakan sedikit bola.
        const feed = cursor < train.length && chain.length < 8 && head < route.length * 0.4;
        if (feed) head += 115 * dt;
        fill();
      }
      // Tembakan yang dilepas tepat waktu dan reaksi berantainya tetap dihitung.
      if (!wait && !state.shot && head >= route.length) return end(false, 'Gerbang terbuka');
      place(dt);
    }

    fill();
    place(0);
    state.current = chain[0].color;
    reload();
    return state;
  }


  /* ---------- Antarmuka, masukan, dan efek ---------- */

  const { mount, sound, skins, reducedMotion, formatNumber } = window.Supis;
  const shell = mount({
    id: ID,
    intro: { text: 'Ketuk bola sewarna. Tiga berderet akan pecah. Ketuk pelontar untuk menukar warna.' },
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'left', label: 'Bola', value: 0 },
      { id: 'streak', label: 'Kombo', value: 0 },
    ],
    campaign,
    pausable: true,
    onReady: reset,
    onStart: reset,
    onPause: () => { pointer = null; buffered = null; },
  });
  const view = window.Supis.canvas(shell.stage, W, H, 'Pelontar Orbit Rona. Bidik tiga bola sewarna sebelum mencapai gerbang merah.');
  const { ctx, canvas } = view;
  const effects = [];
  const clouds = document.createElement('canvas');
  clouds.width = W * 2;
  clouds.height = H * 2;
  const sky = clouds.getContext('2d');
  sky.scale(2, 2);

  let round, angle, skin, pointer, buffered, kick, feverFlash, theme, sceneLevel;
  document.addEventListener('supis:skin', () => { skin = skins.data(ID); });

  function reset() {
    skin = skins.data(ID);
    const level = campaign[shell.level - 1];
    round = makeRound(level, feedback);
    pointer = null;
    buffered = null;
    kick = 0;
    feverFlash = 0;
    effects.length = 0;
    const first = round.chain[0];
    angle = Math.atan2(first.y - Y, first.x - X);
    if (sceneLevel !== level) {
      sceneLevel = level;
      theme = worlds[level.world];
      paintSky();
    }
    hud();
  }

  function hud() {
    shell.setHud('score', round.score);
    shell.setHud('left', round.left);
    shell.setHud('streak', round.streak);
  }

  function feedback(name, data) {
    if (name === 'fire') {
      kick = 1;
      sound.play('orbit-shot');
    }
    if (name === 'spark' && !reducedMotion) {
      for (let i = 0; i < 8 && effects.length < 120; i++) {
        const a = Math.random() * TAU;
        const v = 45 + 98 * Math.random();
        effects.push({ age: 0, span: 0.28 + Math.random() * 0.3, x: data.x, y: data.y,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v, color: i % 3 ? gems[data.color][1] : '#fff7b8' });
      }
    }
    if (name === 'burst') {
      const { at, score, cascade, nova, streak, ice, fever, mult, feverStart } = data;
      const prefix = cascade > 1 ? 'Rantai ×' + cascade : nova ? 'Nova' : ice ? 'Es retak' : streak > 1 ? '×' + streak : '';
      const multTag = mult > 1 ? ' [×' + mult + ']' : '';
      effects.push({ age: 0, span: 0.72, text: (prefix ? prefix + '  ' : '') + '+' + score + multTag,
        color: fever ? '#fff49c' : gold,
        x: clamp(at.x, 96, W - 96), y: clamp(at.y - 22, 95, H - 99) });
      const shout = cascade >= 3 || (nova && (cascade >= 2 || fever)) ? 'SUPERNOVA!'
        : cascade === 2 ? 'BERANTAI!'
        : feverStart ? 'DEMAM ORBIT!'
        : streak >= 3 ? 'KILAT!' : '';
      if (shout) {
        const accent = shout === 'SUPERNOVA!' ? '#ff7ad9' : shout === 'BERANTAI!' ? '#69f7ff' : shout === 'DEMAM ORBIT!' ? '#ffd84d' : '#8dff9a';
        effects.push({ age: 0, span: 0.96, shout, sub: mult > 1 ? 'DEMAM ×' + mult : '', accent,
          x: clamp(at.x, 112, W - 112), y: clamp(at.y - 58, 108, H - 138) });
        if (!reducedMotion) {
          feverFlash = Math.max(feverFlash, shout === 'SUPERNOVA!' || feverStart ? 1 : 0.55);
          for (let i = 0; i < 10 && effects.length < 130; i++) {
            const a = (TAU * i) / 10 + Math.random() * 0.3;
            const v = 70 + 120 * Math.random();
            effects.push({ age: 0, span: 0.36 + Math.random() * 0.25, x: at.x, y: at.y,
              vx: Math.cos(a) * v, vy: Math.sin(a) * v, color: i % 2 ? accent : '#fff7b8' });
          }
        }
      }
      const pitch = 2 ** (Math.min(streak, 8) / 12);
      if (feverStart || cascade >= 3) sound.play('streak', Math.min(1.25, pitch));
      sound.play(cascade > 1 ? 'orbit-chain' : nova || round.charge === 4 ? 'orbit-power' : 'orbit-pop', pitch);
      if (cascade > 1 || nova || feverStart) sound.buzz(25);
    }
    if (name === 'end') {
      const note = round.missed > 2 ? 'Coba meleset maksimal dua kali.' : !round.bonusMet() ? 'Kejar misi bintang.' : 'Semua bintang diraih!';
      const message = 'Skor ' + formatNumber(round.score) + ' • ' + round.fired + ' tembakan. ' + (data.win ? note : 'Sisa ' + round.left + ' bola.');
      shell.finish({ result: data.win ? 'win' : 'lose', title: data.win ? 'Orbit bersih!' : data.reason,
        score: round.score, stars: data.stars, message });
    }
  }

  function command(swap) {
    if (shell.state !== 'playing') return;
    buffered = { angle, swap, age: 0 };
  }

  shell.onKey((key, info) => {
    if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(key)) return true;
    if (!['Space', 'Enter', 'KeyX', 'ArrowDown'].includes(key)) return false;
    if (!info.repeat) command(key === 'KeyX' || key === 'ArrowDown');
    return true;
  });

  function aimAt(event) {
    const { x, y } = view.toLogical(event);
    if (Math.hypot(x - X, y - Y) < 48 || (x > 330 && y > 605)) return false;
    angle = Math.atan2(y - Y, x - X);
    return true;
  }

  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'crosshair';
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (shell.state !== 'playing' || pointer !== null) return;
    e.preventDefault();
    if (e.button === 2) return command(true);
    if (e.button !== 0) return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    aimAt(e);
  });
  canvas.addEventListener('pointermove', e => {
    if (shell.state !== 'playing') return;
    if (pointer === e.pointerId || (pointer === null && e.pointerType === 'mouse')) aimAt(e);
  });
  canvas.addEventListener('pointerup', e => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    command(!aimAt(e));
  });
  canvas.addEventListener('lostpointercapture', e => { if (e.pointerId === pointer) pointer = null; });

  function update(dt) {
    const keys = shell.keys;
    const fast = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 0.82 : 2.8;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) angle -= fast * dt;
    if (keys.has('ArrowRight') || keys.has('KeyD')) angle += fast * dt;
    if (buffered) {
      const ok = buffered.swap ? round.swap() : round.fire(buffered.angle);
      if (ok && buffered.swap) sound.play('click');
      buffered.age += dt;
      if (ok || buffered.age > 0.22) buffered = null;
    }
    kick = Math.max(0, kick - 5 * dt);
    feverFlash = Math.max(0, feverFlash - 2.4 * dt);
    for (let i = effects.length - 1; i >= 0; i--) {
      effects[i].age += dt;
      if (effects[i].age > effects[i].span) effects.splice(i, 1);
    }
    round.update(dt);
    hud();
  }

  /* ---------- Gambar ---------- */

  const worlds = [
    // langit, cakrawala, cahaya orbit, planet, bayangan
    ['#080f39', '#533077', '#66f3f5', '#ffbb87', '#ca477b'],
    ['#08142d', '#08537a', '#99edff', '#b2fcff', '#2877bc'],
    ['#250e35', '#9f3a53', '#ffcf73', '#fff0ad', '#f4444a'],
    ['#090d36', '#076579', '#70ffba', '#8bf4e6', '#2477cc'],
    ['#140b39', '#4e167d', '#ea96ff', '#fa9ceb', '#8924cb'],
  ];
  const gems = [
    ['#ffe0d4', '#ff526b', '#9a1144', '#650e31'],
    ['#d8f9ff', '#3abaff', '#1650bc', '#072d70'],
    ['#ffffca', '#ffd533', '#de7b0f', '#873607'],
    ['#e4ffcc', '#61f996', '#029b69', '#005746'],
    ['#fff2ff', '#ce92ff', '#8724da', '#561075'],
  ];
  const ink = '#0d1133';
  const white = '#fffbed';
  const gold = '#ffdc72';

  function disk(c, x, y, radius, color) {
    c.beginPath();
    c.arc(x, y, radius, 0, TAU);
    c.fillStyle = color;
    c.fill();
  }

  function ring(c, x, y, radius, width, color) {
    c.beginPath();
    c.arc(x, y, radius, 0, TAU);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }

  function shine(c, x, y, size, color) {
    c.fillStyle = color;
    c.beginPath();
    for (let j = 0; j < 8; j++) {
      const r = j % 2 ? size * 0.29 : size;
      c.lineTo(x + Math.cos(j * TAU / 8) * r, y + Math.sin(j * TAU / 8) * r);
    }
    c.fill();
  }

  function label(text, x, y, size, color, align = 'center', max = W) {
    ctx.fillStyle = color;
    ctx.font = '700 ' + size + 'px "Lexend", sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y, max);
  }

  function glow(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    disk(c, x, y, r, g);
  }

  // Leher gunung, es, dan pohon digambar sekali per lintasan.
  function horizon(world, random) {
    for (let layer = 0; layer < 3; layer++) {
      const color = [theme[4] + '77', theme[0] + '99', '#080d2d'][layer];
      const y = 495 + layer * 57;
      sky.beginPath();
      sky.moveTo(0, H);
      for (let x = 0; x <= W + 30; x += 24) {
        const h = Math.sin(x / 80 + layer * 1.5) * 46;
        sky.lineTo(x, y + h - (world === 2 ? 0 : random() * 33));
      }
      sky.lineTo(W, H);
      sky.fillStyle = color;
      sky.fill();
      if (world === 3) {
        for (let x = 4; x < W; x += 10) {
          const base = y + Math.sin(x / 80 + layer * 1.5) * 46;
          const height = 20 + random() * 75;
          sky.beginPath();
          sky.moveTo(x - 14, base);
          sky.lineTo(x, base - height);
          sky.lineTo(x + 14, base);
          sky.fill();
        }
      }
    }
  }

  function paintSky() {
    const world = round.level.world;
    const random = generator(round.level.level * 7919);
    const gradient = sky.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, theme[0]);
    gradient.addColorStop(0.78, theme[1]);
    gradient.addColorStop(1, theme[3]);
    sky.fillStyle = gradient;
    sky.fillRect(0, 0, W, H);
    glow(sky, 65, 386, 265, theme[2] + '33');
    glow(sky, 385, 212, 235, theme[4] + '66');
    if (world === 3) {
      for (let x = -180; x < W; x += 4) {
        const y = 145 + 60 * Math.sin(x / 60) + 36 * Math.cos(x / 32);
        const light = sky.createLinearGradient(x, y, x + 30, y + 175);
        light.addColorStop(0, '#4deafa00');
        light.addColorStop(0.82, '#51ffcb40');
        light.addColorStop(1, '#51ffcb00');
        sky.beginPath();
        sky.moveTo(x, y);
        sky.lineTo(x + 106, y + 178);
        sky.lineWidth = 7;
        sky.strokeStyle = light;
        sky.stroke();
      }
    }
    for (let i = 0; i < 240; i++) {
      const x = random() * W, y = 14 + random() * 530;
      if (i % 19 === 0) shine(sky, x, y, random() * 6 + 2, white + '88');
      else disk(sky, x, y, 0.35 + random() * 1.15, white + '88');
    }
    if (world === 1 || world === 4) {
      for (let i = 0; i < 18; i++) {
        sky.save();
        sky.translate(random() * W, 65 + random() * 465);
        const size = 0.3 + 1.6 * random();
        sky.scale(size, size);
        sky.rotate(random() * 0.8);
        sky.fillStyle = theme[3] + '45';
        sky.fill(new Path2D('M0 -21 L13 -8 L0 31 L-10 -5 Z'));
        sky.fillStyle = theme[2] + '80';
        sky.fill(new Path2D('M0 -21 L4 -5 L0 31 L-10 -5 Z'));
        sky.restore();
      }
    }

    // Benda langit pada setiap dunia. Cincin depan berada di atas badan planet.
    const x = [350, 123, 265, 358, 139][world], y = [172, 194, 163, 176, 196][world];
    const r = [61, 47, 85, 48, 59][world];
    glow(sky, x, y, r * 1.95, theme[3] + '83');
    const planet = sky.createLinearGradient(x - r, y - r, x + r, y + 0.5 * r);
    planet.addColorStop(0, '#fff3c9');
    planet.addColorStop(0.35, theme[3]);
    planet.addColorStop(0.89, theme[4]);
    planet.addColorStop(1, theme[1]);
    disk(sky, x, y, r, planet);
    if (world === 2 || world === 4) disk(sky, x + 8, y - 8, r - 5, theme[0]);
    else {
      sky.save();
      sky.beginPath();
      sky.arc(x, y, r, 0, TAU);
      sky.clip();
      for (let i = 0; i < 6; i++) {
        sky.beginPath();
        sky.ellipse(x - 23, y - 55 + i * 19, r + 25, 6, 0.26, 0, TAU);
        sky.fillStyle = '#ffffff1c';
        sky.fill();
      }
      sky.restore();
    }
    if (world === 0 || world === 4) {
      for (const width of [2, 8]) {
        sky.beginPath();
        sky.ellipse(x, y, r * 1.74, r * (width === 2 ? 0.5 : 0.35), -0.42, -0.91, Math.PI + 0.91);
        sky.lineWidth = width;
        sky.strokeStyle = theme[3] + 'cb';
        sky.stroke();
      }
    }
    horizon(world, random);
    disk(sky, X, Y, 109, '#0a0c3520');
    ring(sky, X, Y, 89, 1.4, theme[2] + '42');
    ring(sky, X, Y, 81, 0.9, theme[2] + '60');
    for (let j = 0; j < 12; j++) {
      const a = TAU * j / 12;
      shine(sky, X + 85 * Math.cos(a), Y + 85 * Math.sin(a), j % 3 ? 3 : 7, theme[2] + 'a0');
    }

    const p = new Path2D();
    for (const pt of round.route.points) p.lineTo(pt.x, pt.y);
    sky.lineCap = 'round';
    for (const [w, color] of [[48, '#06092472'], [41, theme[2] + '99'], [38, '#161841'], [32, '#0c1130'], [26, '#15173d']]) {
      sky.lineWidth = w;
      sky.strokeStyle = color;
      sky.stroke(p);
    }
    for (let s = 60; s < round.route.length - 42; s += 69) {
      const a = round.route.at(s - 4), b = round.route.at(s + 4);
      sky.save();
      sky.translate(a.x, a.y);
      sky.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      sky.strokeStyle = theme[2] + '8c';
      sky.lineWidth = 2.5;
      sky.stroke(new Path2D('M0 -5 L5 0 L0 5'));
      sky.restore();
    }
  }

  // Masing-masing warna juga memiliki tanda sendiri.
  const marks = [
    new Path2D('M0 -8 L8 0 L0 8 L-8 0 Z'),
    new Path2D('M-7 0 A7 7 0 1 1 7 0 A7 7 0 1 1 -7 0 Z'),
    new Path2D('M0 -8 L8 6 L-8 6 Z'),
    new Path2D('M-6 -6 H6 V6 H-6 Z'),
    new Path2D('M-6 -6 L6 6 M-6 6 L6 -6'),
  ];

  function texture(index) {
    const image = document.createElement('canvas');
    image.width = image.height = 80;
    const c = image.getContext('2d');
    c.scale(2, 2);
    c.translate(20, 20);
    disk(c, 0, 1, 16.5, '#080622');
    const colors = gems[index];
    const g = c.createRadialGradient(-4, -8, 0, 0, 0, 17);
    if (index === WILD) {
      ['#fffde0', '#ffe867', '#ff6082', '#b07dff', '#40e4ff', '#86ff90'].forEach((color, i) => g.addColorStop(i / 5, color));
    } else {
      g.addColorStop(0, colors[0]);
      g.addColorStop(0.38, colors[1]);
      g.addColorStop(0.82, colors[2]);
      g.addColorStop(1, colors[3]);
    }
    disk(c, 0, 0, 15.6, g);
    ring(c, 0, 0, 14.5, 1.2, '#ffffff95');
    if (index === WILD) shine(c, 0, 0, 10, white);
    else {
      c.lineJoin = c.lineCap = 'round';
      c.strokeStyle = colors[3];
      c.lineWidth = 4.7;
      c.stroke(marks[index]);
      c.strokeStyle = '#fffcec';
      c.lineWidth = 2.3;
      c.stroke(marks[index]);
    }
    disk(c, -7.5, -8.5, 2.4, '#ffffffeb');
    disk(c, -10, -4, 1, '#ffffffcf');
    return image;
  }
  const textures = gems.map((_, i) => texture(i));
  textures[WILD] = texture(WILD);

  function gem(x, y, radius, color) {
    if (color === undefined) return;
    const size = radius * 1.25;
    ctx.drawImage(textures[color], x - size, y - size, size * 2, size * 2);
  }

  function marble(b, time) {
    if (round.hidden(b)) {
      disk(ctx, b.x, b.y, 15.5, '#343456');
      ring(ctx, b.x, b.y, 14, 2, '#b5b1cd');
      label('?', b.x, b.y, 20, white);
    } else {
      gem(b.x, b.y, 16, b.color);
    }
    if (b.ice) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) ctx.lineTo(Math.cos(i * TAU / 6) * 18, Math.sin(i * TAU / 6) * 18);
      ctx.closePath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#b3fcff';
      ctx.stroke();
      ctx.fillStyle = '#a6ffff3a';
      ctx.fill();
      ctx.restore();
    }
    if (b.nova) {
      ring(ctx, b.x, b.y, 16, 2, gold);
      shine(ctx, b.x + 10, b.y - 11, 8 + Math.sin(time * 4.6), '#ffae1d');
      shine(ctx, b.x + 10, b.y - 11, 6 + Math.sin(time * 4.6), white);
    }
  }

  function gate(end, time) {
    const p = round.route.at(end ? round.route.length : 0);
    const color = end ? '#ff5973' : theme[2];
    glow(ctx, p.x, p.y, end ? 47 : 32, color + 'ac');
    disk(ctx, p.x, p.y, 24, ink);
    ring(ctx, p.x, p.y, 22, 3, color);
    ring(ctx, p.x, p.y, 15, 1.5, color);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(time * (end ? -0.6 : 0.6));
    for (let i = 0; i < 6; i++) {
      ctx.rotate(TAU / 6);
      disk(ctx, 0, -22, 2.1, white);
    }
    ctx.restore();
    if (end) label('!', p.x, p.y, 21, '#ff97a3');
    else shine(ctx, p.x, p.y, 10, theme[2]);
  }

  function status() {
    const l = round.level;
    const danger = round.chain.length && round.route.length - round.chain[0].s < D * 5;
    const time = l.limit && Math.max(0, Math.ceil(l.limit - round.time));
    const ammo = l.ammo && l.ammo - round.fired;
    const limits = [l.ammo && (ammo + ' peluru'), l.limit && (time + ' dtk')].filter(Boolean);
    const right = limits.join(' • ') || (danger ? 'Awas gerbang!' : round.pulse ? 'Arus cepat!' : 'Orbit ' + l.level + '/50');
    ctx.fillStyle = '#0b0f2bc9';
    ctx.fillRect(0, 0, W, 59);
    ctx.fillRect(0, 610, W, 70);
    label(l.name, 17, 28, 21, white, 'left', 225);
    label(right, 463, 29, 19, danger || time < 10 || ammo < 6 ? '#ff8b99' : theme[2], 'right', 214);
    ctx.fillStyle = '#414469';
    ctx.fillRect(0, 56, W, 4);
    ctx.fillStyle = danger ? '#ff6881' : theme[2];
    const head = round.chain[0];
    if (head) ctx.fillRect(0, 56, W * clamp(head.s / round.route.length, 0, 1), 4);
    const goal = l.mission === 'time' ? Math.ceil(round.time) + ' / ' + l.target + ' detik'
      : l.mission === 'shots' ? round.fired + ' / ' + l.target + ' tembakan'
      : l.mission === 'chain' ? round.reactions + ' / ' + l.target + ' reaksi berantai'
      : round.best + ' / ' + l.target + ' kombo beruntun';
    label('★', 26, 633, 22, round.bonusMet() ? gold : '#a2a8c4');
    label(goal, 47, 633, 18, white, 'left', 273);
    for (let i = 0; i < 4; i++) {
      shine(ctx, 25 + i * 20, 659, 9, i < round.charge ? gold : '#5e5f86');
    }
    const hint = round.fever > 0 ? 'DEMAM ORBIT ×' + round.feverMult + '!' : round.current === WILD ? 'Pelangi siap!' : round.pulse ? 'Arus cepat!' : danger ? 'Awas gerbang!' : 'Isi pelangi';
    label(hint, 104, 659, 17, round.fever > 0 ? gold : theme[2], 'left', 205);

    if (round.fever > 0) {
      const ratio = clamp(round.fever / 7, 0, 1);
      const hue = reducedMotion ? 45 : (round.time * 180) % 360;
      ctx.fillStyle = '#0d0b2ed8';
      ctx.beginPath();
      ctx.roundRect(142, 66, 196, 26, 13);
      ctx.fill();
      ctx.strokeStyle = 'hsl(' + hue + ', 95%, 68%)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'hsla(' + hue + ', 95%, 60%, 0.32)';
      ctx.beginPath();
      ctx.roundRect(146, 70, 188 * ratio, 18, 9);
      ctx.fill();
      label('DEMAM ORBIT ×' + round.feverMult, X, 79, 13.5, '#fff8c9');
    }

    ctx.fillStyle = '#27274e';
    ctx.beginPath();
    ctx.roundRect(337, 620, 128, 48, 24);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme[2];
    ctx.stroke();
    gem(363, 644, 15, round.next);
    label('Tukar', 417, 644, 18, white);
  }

  function drawShot(time) {
    const shot = round.shot;
    if (shot) {
      for (let i = 3; i >= 0; i--) {
        const d = shot.d - i * 9;
        ctx.globalAlpha = i ? 0.26 : 1;
        gem(X + d * shot.dx, Y + d * shot.dy, 15 - i * 2, shot.color);
      }
      return;
    }
    const a = round.aim(angle);
    const b = round.chain[a.hit];
    const feverDot = round.fever > 0;
    for (let d = 52 + (time * 31) % 15; d < a.distance; d += 15) {
      const dotColor = feverDot ? 'hsl(' + (((time * 220 + d * 1.4) % 360 + 360) % 360) + ', 98%, 72%)' : skin.color;
      disk(ctx, X + a.dx * d, Y + a.dy * d, feverDot ? 3.2 : 2.7, dotColor);
    }
    if (b) {
      ring(ctx, b.x, b.y, 19.5, 3, '#111536');
      ring(ctx, b.x, b.y, 19.5, 2, white);
      disk(ctx, a.x, a.y, 4.5, white);
    }
  }

  function paintFeverAura(time) {
    if (round.fever <= 0) return;
    const strength = clamp(round.fever / 1.4, 0.25, 1);
    const hue = reducedMotion ? 44 : (time * 170) % 360;
    const pulse = reducedMotion ? 1 : 1 + 0.08 * Math.sin(time * 9);
    ctx.save();
    ctx.globalAlpha = 0.55 * strength;
    const aura = ctx.createRadialGradient(X, Y, 12, X, Y, 78 * pulse);
    aura.addColorStop(0, 'hsla(' + hue + ', 100%, 72%, 0.95)');
    aura.addColorStop(0.55, 'hsla(' + ((hue + 55) % 360) + ', 98%, 60%, 0.45)');
    aura.addColorStop(1, 'hsla(' + ((hue + 110) % 360) + ', 95%, 55%, 0)');
    disk(ctx, X, Y, 78 * pulse, aura);
    ctx.globalAlpha = 0.92 * strength;
    ctx.translate(X, Y);
    ctx.rotate(reducedMotion ? 0 : time * 1.6);
    ctx.setLineDash([14, 10]);
    ring(ctx, 0, 0, 56 * pulse, 3.2, 'hsl(' + hue + ', 98%, 72%)');
    ctx.rotate(reducedMotion ? 0.5 : -time * 3.1);
    ctx.setLineDash([8, 14]);
    ring(ctx, 0, 0, 65 * pulse, 2.2, gold);
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6;
      shine(ctx, Math.cos(a) * 60 * pulse, Math.sin(a) * 60 * pulse, 6.5, i % 2 ? '#fff8c4' : 'hsl(' + ((hue + i * 60) % 360) + ', 100%, 76%)');
    }
    ctx.restore();
  }

  function paintEffects() {
    for (const p of effects) {
      const t = p.age / p.span;
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      if (p.shout) {
        const y = p.y - (reducedMotion ? 0 : t * 28);
        const pop = reducedMotion ? 1 : t < 0.16 ? 0.72 + (t / 0.16) * 0.42 : 1.14 - Math.min(1, (t - 0.16) / 0.2) * 0.14;
        ctx.save();
        ctx.translate(p.x, y);
        ctx.scale(pop, pop);
        const w = Math.max(136, p.shout.length * 14.5 + 26);
        ctx.fillStyle = '#090728ee';
        ctx.beginPath();
        ctx.roundRect(-w / 2, -19, w, p.sub ? 44 : 36, 18);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = p.accent;
        ctx.stroke();
        label(p.shout, 0, p.sub ? -3 : 0, 20, p.accent);
        if (p.sub) label(p.sub, 0, 14, 12.5, gold);
        ctx.restore();
      } else if (p.text) {
        const y = p.y - (reducedMotion ? 0 : t * 22);
        const w = p.text.length * 11.5 + 20;
        ctx.fillStyle = '#0b092edd';
        ctx.beginPath();
        ctx.roundRect(p.x - w / 2, y - 16, w, 32, 16);
        ctx.fill();
        label(p.text, p.x, y, 18.5, p.color || gold);
      } else {
        shine(ctx, p.x + p.vx * p.age, p.y + p.vy * p.age + p.age ** 2 * 130, 7 * (1 - t), p.color);
      }
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    const t = reducedMotion ? 0 : round.time;
    ctx.drawImage(clouds, 0, 0, W, H);
    if (feverFlash > 0 && !reducedMotion) {
      const edge = ctx.createRadialGradient(X, Y, 150, X, Y, 360);
      edge.addColorStop(0, '#ffd84d00');
      edge.addColorStop(1, 'rgba(255, 216, 77, ' + (0.28 * feverFlash).toFixed(3) + ')');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, W, H);
    }
    gate(false, t);
    gate(true, t);
    for (const b of round.chain) marble(b, t);
    drawShot(t);
    paintFeverAura(t);
    skin.draw(ctx, X, Y, angle, t, reducedMotion ? 0 : kick, (x, y, r, next) => {
      gem(x, y, r, next ? round.next : round.shot ? round.next : round.current);
    });
    paintEffects();
    status();
  }

  /* ---------- AI ---------- */

  /** Warna yang terlihat di rantai setelah satu bola disisipkan, dan skor yang didapat bila berderet tiga atau lebih. */
  function insert(row, index, tone, streak) {
    const next = row.slice();
    next.splice(index, 0, tone);
    let gain = 0, chained = 0, at = index;
    for (;;) {
      let from = at, to = at + 1;
      while (from > 0 && next[from - 1] === next[at]) from--;
      while (to < next.length && next[to] === next[at]) to++;
      if (to - from < 3) break;
      gain += (to - from) * (30 + 5 * Math.min(5, streak)) + chained++ * 100;
      next.splice(from, to - from);
      at = from;
      if (!from || from >= next.length || next[from] !== next[from - 1]) break;
    }
    return { row: next, gain };
  }

  /** Nilai menembak satu warna ke sudut ini. far: ikut membayangkan tembakan berikutnya. */
  function worth(at, color, after, far) {
    const { chain } = round;
    const { hit, index } = round.aim(at);
    if (hit < 0 || round.hidden(chain[hit])) return -1;
    const row = chain.map(b => (round.hidden(b) ? -9 : b.color));
    const tone = color === WILD ? row[hit] : color;
    const { row: rest, gain } = insert(row, index, tone, round.streak);
    let value = gain - (color === WILD && gain < 120 ? 40 : 0);
    if (gain && [index - 1, index].some(i => chain[i] && chain[i].nova)) value += 60;
    if (!gain && row[hit] === tone) value += 25;
    if (gain && index < 5) value += 15; // yang terdepan paling dekat ke gerbang
    if (far) {
      // Selama gerbang masih jauh, bola tambahan nanti menjadi skor. Kombo yang panjang lebih sayang diputus.
      if (!gain && chain[0].s < round.route.length * 0.45) value += 55 - round.streak * 12;
      let best = 0;
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === after) best = Math.max(best, insert(rest, i, after, gain ? round.streak + 1 : 0).gain);
      }
      value += best * 0.8;
    }
    return value;
  }

  // Memindai rantai saat pelontar siap, menukar bila warna berikutnya lebih berguna, lalu memutar bidikan.
  let brain = {};
  if (window.Supis.bot) shell.bot((dt, ai) => {
    if (brain.round !== round) brain = { round, wait: 0.9 };
    const slack = 1 - ai.skill;
    brain.wait -= dt;
    if (round.shot || buffered || brain.wait > 0) return;
    if (!brain.plan) {
      const best = { value: -2 };
      const far = ai.rand() < ai.skill * 2 - 0.8;
      for (const swap of [false, true]) {
        const [color, after] = swap ? [round.next, round.current] : [round.current, round.next];
        if (swap && ai.level === 'easy') continue;
        for (const b of round.chain) {
          if (ai.rand() < slack * 0.6) continue; // bola yang luput dari perhatian
          const value = worth(Math.atan2(b.y - Y, b.x - X), color, after, far) + ai.rand() * slack * 60 - swap * 5;
          if (value > best.value) Object.assign(best, { value, target: b, swap });
        }
      }
      if (best.value < 0) return;
      if (best.swap) command(true);
      brain.plan = best;
      brain.error = (ai.rand() + ai.rand() - 1) * slack * 0.3;
      return;
    }
    const { target } = brain.plan;
    if (!round.chain.includes(target)) { brain.plan = null; return; }
    const goal = Math.atan2(target.y - Y, target.x - X) + brain.error;
    const turn = Math.atan2(Math.sin(goal - angle), Math.cos(goal - angle));
    const most = (0.8 + 5 * ai.skill) * dt;
    angle += clamp(turn, -most, most);
    if (Math.abs(turn) > 0.02) return;
    command(false);
    brain.plan = null;
    brain.wait = 0.2 + slack ** 2 * (6 + ai.rand() * 5);
  });

  shell.ready();
  shell.loop(update, render);
})();
