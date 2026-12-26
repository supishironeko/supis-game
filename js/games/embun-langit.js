/* Embun Langit — taman gantung, dua biji bintang, satu bunga. */
(function () {
  'use strict';

  const ID = 'embun-langit';
  const W = 480, H = 680;
  const R = 20;
  const TAU = 2 * Math.PI;
  const { sin, cos, hypot } = Math;
  const point = (x, y) => ({ x, y });
  const distance = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const clamp = (x, min, max) => Math.max(min, Math.min(x, max));

  // Format taman: embun, simpul (angka ketiga = radius tangkap), bunga,
  // dua bintang, lalu alat taman. Posisi benda yang bergeser: x, y, amplitudo, laju.
  function garden(name, goal, start, knots, flower, stars, tools = {}) {
    return { name, goal, start, knots, flower, stars, ...tools };
  }

  const levels = [
    garden('Tetes Pertama', 'Ketuk tali atau usap melintasinya agar embun jatuh ke bunga.',
      [240, 195], [[240, 73]], [240, 570], [[240, 298], [240, 435]]),
    garden('Dua Dahan', 'Potong tali kiri, lalu lepaskan tali kanan saat embun berayun ke kanan.',
      [145, 208], [[68, 85], [250, 82]], [365, 570], [[225, 245], [350, 404]]),
    garden('Bulan Sabit', 'Kirim embun ke kiri. Garis putus-putus meramal arah jatuhnya.',
      [366, 182], [[218, 86], [410, 78]], [105, 545], [[280, 242], [105, 390]]),
    garden('Teratai Menari', 'Bunga meluncur dari sisi ke sisi. Perhitungkan waktu jatuh.',
      [156, 166], [[156, 64]], [240, 565, 155, 1.55], [[156, 274], [156, 460]]),
    garden('Duri Merah', 'Ayunkan embun melewati duri sebelum melepas tali terakhir.',
      [110, 216], [[57, 86], [244, 103]], [400, 582], [[225, 278], [380, 425]],
      { thorns: [[126, 367], [242, 494]] }),
    garden('Simpul Baru', 'Jatuhkan embun ke lingkaran hijau. Tali baru akan menangkapnya.',
      [118, 168], [[118, 65], [235, 286, 151]], [365, 588], [[118, 237], [235, 438]]),

    // Angin: x, y, lebar, tinggi, percepatan mendatar.
    garden('Hembus Timur', 'Daun menunjukkan arah angin. Ikuti arusnya ke kanan.',
      [98, 167], [[98, 68]], [284, 565], [[125, 286], [219, 452]],
      { winds: [[40, 206, 362, 210, 520]] }),
    garden('Pagar Mawar', 'Tunggu sampai duri bergeser menjauhi jalur angin.',
      [394, 175], [[394, 70]], [184, 567], [[365, 284], [254, 464]],
      { winds: [[74, 211, 370, 199, -570]], thorns: [[318, 370, 106, 2]] }),
    garden('Pantulan Kaca', 'Tembus hembusan kencang lalu pantulkan embun dari tepi kanan.',
      [218, 162], [[218, 68]], [328, 553, 108, 1.48], [[293, 313], [445, 473]],
      { winds: [[115, 192, 345, 195, 800]] }),
    garden('Melawan Arus', 'Pakai momentum ayunan untuk melawan angin yang bertiup ke kiri.',
      [102, 170], [[52, 80], [240, 85]], [312, 580], [[212, 241], [350, 431]],
      { winds: [[34, 292, 412, 162, -605]], thorns: [[151, 398]] }),
    garden('Jalinan Angin', 'Angin kedua membelokkan embun. Cari celah di antara dua duri.',
      [100, 153], [[48, 65], [160, 65]], [288, 598], [[169, 284], [284, 476]],
      { winds: [[44, 180, 368, 134, 700], [66, 343, 384, 164, -1130]], thorns: [[157, 414], [410, 391, 52, 1.8]] }),
    garden('Peluk Awan', 'Biarkan simpul menangkap embun yang terbawa angin sebelum memotong lagi.',
      [80, 150], [[80, 62], [280, 324, 144]], [410, 578], [[119, 273], [279, 469]],
      { winds: [[32, 193, 300, 105, 500]], thorns: [[172, 517]] }),

    // Jamur memantulkan embun ke arah panah: x, y, kecepatan mendatar, dorongan ke atas.
    garden('Payung Jamur', 'Jatuhkan embun di atas jamur. Pantulannya mengikuti arah panah.',
      [99, 180], [[99, 63]], [385, 531], [[99, 323], [221, 379]],
      { springs: [[99, 459, 193, 285]] }),
    garden('Lengkung Jingga', 'Loncat dari jamur ke bunga sambil menghindari duri yang bergerak.',
      [370, 160], [[370, 70]], [83, 569], [[370, 264], [175, 351]],
      { springs: [[370, 446, -176, 321]], thorns: [[248, 306, 130, 1.43]] }),
    garden('Pendar Hijau', 'Tangkap pantulan jamur di simpul hijau, lalu lepas pada saat yang pas.',
      [90, 168], [[90, 73], [300, 212, 119]], [383, 536], [[90, 331], [291, 331]],
      { springs: [[90, 490, 203, 386]] }),
    garden('Dua Lompatan', 'Lompat dua kali. Pilih waktu yang tepat untuk menemui bunga berjalan.',
      [81, 151], [[81, 65]], [382, 593, 52, 2], [[169, 276], [320, 427]],
      { springs: [[81, 352, 115, 260], [248, 512, 112, 266]] }),
    garden('Persimpangan', 'Bidik jamur di sebelah kiri dengan melepas tali saat ayunan mendekati puncak.',
      [382, 194], [[246, 96], [418, 65]], [385, 563], [[241, 265], [234, 331]],
      { springs: [[115, 462, 174, 324]], thorns: [[274, 451]] }),
    garden('Taman Terbalik', 'Biarkan tali baru mengayun, lalu bidik jamur di seberang pagar duri.',
      [359, 156], [[359, 66], [251, 257, 133]], [400, 566], [[250, 390], [292, 435]],
      { springs: [[133, 521, 172, 294]], thorns: [[358, 405]] }),

    // Sepasang gerbang: masuk lewat pusaran ungu, keluar di pusaran biru.
    garden('Pintu Langit', 'Masuk ke pusaran ungu. Embun akan keluar dari pusaran biru dengan laju yang sama.',
      [113, 166], [[113, 65]], [370, 591], [[113, 288], [370, 350]],
      { gate: [[113, 424], [370, 130]], thorns: [[115, 551]] }),
    garden('Surat Kilat', 'Manfaatkan angin setelah berpindah, lalu hindari duri yang berpatroli.',
      [361, 169], [[320, 75], [423, 63]], [226, 581], [[361, 266], [131, 377]],
      { gate: [[361, 387], [81, 115]], winds: [[36, 178, 246, 215, 840]], thorns: [[245, 495, 169, 1.95]] }),
    garden('Jalan Pintas', 'Pantulkan embun ke pusaran ungu. Arah pantulnya bertahan di sisi seberang.',
      [97, 173], [[97, 63]], [322, 550, 97, 2.15], [[97, 286], [415, 361]],
      { springs: [[97, 497, 182, 370]], gate: [[226, 345], [294, 139]], thorns: [[210, 535]] }),
    garden('Tangga Sulur', 'Teruskan ayunan dari satu simpul hijau ke simpul berikutnya.',
      [96, 142], [[96, 57], [198, 219, 122], [340, 363, 133]], [371, 594], [[195, 337], [341, 496]],
      { thorns: [[96, 419]] }),
    garden('Tarian Terakhir', 'Lewati duri, susuri angin dan mendaratlah di jamur yang tepat.',
      [376, 157], [[313, 65], [436, 65]], [412, 579], [[293, 305], [263, 379]],
      { winds: [[76, 185, 366, 142, -692]], springs: [[137, 484, 154, 283]], thorns: [[208, 382, 140, 1.62]] }),
    garden('Mahkota Langit', 'Tuntun embun dari simpul ke jamur, lalu masuk ke gerbang untuk mekar terakhir kali.',
      [101, 147], [[101, 59], [215, 235, 138]], [240, 562, 90, 1.5], [[206, 349], [296, 245]],
      { springs: [[342, 493, -173, 294]], gate: [[192, 417], [382, 148]], thorns: [[137, 477]] }),
  ];

  function create(level) {
    const drop = point(...level.start);
    return {
      level, ...drop, vx: 0, vy: 0, time: 0, flying: 0, result: null, warped: false,
      ropes: level.knots.map(([x, y, radius]) => ({
        x, y, radius, state: radius ? 'waiting' : 'tied', length: distance(drop, { x, y }),
      })),
      taken: [false, false],
    };
  }

  function position([x, y, range = 0, speed = 0], time) {
    return point(x + range * sin(time * speed), y);
  }

  function cut(s, n) {
    const rope = s.ropes[n];
    if (s.result || !rope || rope.state !== 'tied') return false;
    rope.state = 'cut';
    return true;
  }

  // Simulasi tetap 180 Hz. Tiap sulur hanya menarik, membiarkan tali
  // mengendur saat embun lebih dekat daripada panjang sulur.
  function step(s, dt, effect) {
    if (s.result) return;
    const { level } = s;
    s.time += dt;
    if (!s.ropes.some(r => r.state === 'cut')) return;
    const prevY = s.y;
    let ax = 0;
    for (const [x, y, w, h, push] of level.winds || []) {
      if (s.x > x && s.x < x + w && s.y > y && s.y < y + h) ax += push;
    }
    s.vx += ax * dt;
    s.vy += 465 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    let tied = false;
    for (const rope of s.ropes) {
      if (rope.state === 'cut') continue;
      const d = distance(s, rope);
      if (rope.state === 'waiting') {
        if (tied || d > rope.radius) continue;
        rope.state = 'tied';
        rope.length = d;
        if (effect) effect('catch', rope.x, rope.y);
      }
      tied = true;
      if (d <= rope.length) continue;
      const nx = (s.x - rope.x) / d, ny = (s.y - rope.y) / d;
      s.x = rope.x + nx * rope.length;
      s.y = rope.y + ny * rope.length;
      const outward = Math.max(0, nx * s.vx + ny * s.vy);
      s.vx -= outward * nx;
      s.vy -= outward * ny;
    }
    if (s.x < R || s.x > W - R) {
      s.x = clamp(s.x, R, W - R);
      s.vx *= -0.65;
    }
    if (!tied) {
      for (const [x, y, vx, power] of level.springs || []) {
        if (prevY <= y - R && s.y >= y - R && Math.abs(s.x - x) <= 51) {
          s.vx = vx;
          s.vy = -power;
          s.y = y - R;
          if (effect) effect('bounce', x, y);
        }
      }
      if (level.gate && !s.warped && distance(s, point(...level.gate[0])) < 33) {
        s.warped = true;
        if (effect) effect('gate', s.x, s.y);
        [s.x, s.y] = level.gate[1];
        if (effect) effect('gate', s.x, s.y);
      }
    }
    for (let i = 0; i < level.stars.length; i++) {
      if (!s.taken[i] && distance(s, point(...level.stars[i])) < 38) {
        s.taken[i] = true;
        if (effect) effect('star', ...level.stars[i]);
      }
    }
    s.flying = tied ? 0 : s.flying + dt;
    if ((level.thorns || []).some(t => distance(s, position(t, s.time)) < 38)) s.result = 'thorn';
    else if (distance(s, position(level.flower, s.time)) < 49) s.result = 'bloom';
    else if (s.y > H + R || s.flying > 9) s.result = 'miss';
  }

  // Antarmuka
  const { Supis } = window;
  const still = Supis.reducedMotion;
  const sound = key => Supis.sound.play('dew-' + key);
  let s, skin, elapsed, scene, hover, pointer, landing, particles, trail, slash, forecast, frame;
  const shell = Supis.mount({
    id: ID,
    campaign: levels,
    pausable: true,
    intro: { text: 'Satu bunga, dua biji bintang. Raih ketiganya!' },
    hud: [
      { id: 'level', label: 'Level', value: '1/24' },
      { id: 'seeds', label: 'Biji bintang', value: '0/2' },
    ],
    onReady: reset,
    onStart: reset,
    onPause: cancel,
  });
  const view = Supis.canvas(shell.stage, W, H, 'Taman gantung. Potong tali dengan usapan, ketukan, atau angka 1 sampai 3.');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';
  document.addEventListener('supis:skin', () => { skin = Supis.skins.data(ID); frame = null; });

  function reset() {
    s = create(levels[shell.level - 1]);
    skin = Supis.skins.data(ID);
    elapsed = 0;
    scene = null;
    frame = null;
    landing = null;
    particles = [];
    trail = [];
    cancel();
    forecast = [];
    shell.setHud('level', shell.level + '/' + levels.length);
    shell.setHud('seeds', '0/2');
  }

  function cancel() {
    hover = -1;
    pointer = null;
    slash = [];
    canvas.style.cursor = 'crosshair';
  }

  function burst(x, y, paint, count) {
    if (still) return;
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count, speed = 60 + 80 * Math.random();
      particles.push({ x, y, vx: speed * cos(a), vy: speed * sin(a) - 40,
        paint: i % 3 ? paint : '#fff', age: 0, glyph: i % 2 === 1 });
    }
  }

  function effect(type, x, y) {
    if (type === 'star') {
      shell.setHud('seeds', s.taken.filter(Boolean).length + '/2');
      sound('star');
      burst(x, y, '#ffd23d', 14);
    } else {
      if (type === 'gate') trail = [];
      sound('spring');
      burst(x, y, type === 'gate' ? '#cc8cff' : '#82f9ba', 9);
    }
  }

  function snip(index) {
    if (shell.state !== 'playing' || !cut(s, index)) return;
    const r = s.ropes[index];
    const middle = point((s.x + r.x) / 2, (s.y + r.y) / 2);
    burst(middle.x, middle.y, '#fffab1', 9);
    r.remnant = { ...middle, age: 0 };
    hover = -1;
    sound('cut');
  }

  shell.onKey((code, { repeat }) => {
    if (!/^(Digit|Numpad)[1-3]$/.test(code)) return false;
    if (!repeat) snip(Number(code.slice(-1)) - 1);
    return true;
  });

  // Dengan tali kendur, bagi kurva menjadi ruas yang sama untuk gambar dan sentuhan.
  function spans(rope) {
    const gap = distance(rope, s);
    const sag = Math.sqrt(Math.max(0, rope.length ** 2 - gap ** 2)) * 0.83;
    const pieces = sag > 3 ? 12 : 1;
    const path = [rope];
    for (let i = 1; i <= pieces; i++) {
      const t = i / pieces;
      path.push(point(rope.x + (s.x - rope.x) * t, rope.y + (s.y - rope.y) * t + 2 * t * (1 - t) * sag));
    }
    return path;
  }

  function pointToLine(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
  }

  function findRope(p) {
    let best = -1, nearest = 24;
    s.ropes.forEach((rope, i) => {
      if (rope.state !== 'tied') return;
      const path = spans(rope);
      let d = distance(rope, p) - 9;
      for (let j = 1; j < path.length; j++) d = Math.min(d, pointToLine(p, path[j - 1], path[j]));
      if (d < nearest) {
        best = i;
        nearest = d;
      }
    });
    return best;
  }

  function side(a, b, p) {
    return (p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x);
  }

  function swipe(p) {
    const a = pointer.last;
    s.ropes.forEach((rope, i) => {
      if (rope.state !== 'tied') return;
      const path = spans(rope);
      for (let j = 1; j < path.length; j++) {
        const b = path[j - 1], c = path[j];
        if ((side(b, c, a) * side(b, c, p) < 0 && side(a, p, b) * side(a, p, c) <= 0) ||
            pointToLine(p, b, c) < 7) {
          snip(i);
          break;
        }
      }
    });
    pointer.last = p;
    slash.push({ ...p, age: 0 });
  }

  canvas.addEventListener('pointerdown', e => {
    if (shell.state !== 'playing' || s.result || pointer || e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const p = view.toLogical(e);
    pointer = { id: e.pointerId, last: p };
    slash = [{ ...p, age: 0 }];
    snip(findRope(p));
  });
  canvas.addEventListener('pointermove', e => {
    if (shell.state !== 'playing' || s.result) return;
    const p = view.toLogical(e);
    if (pointer && pointer.id === e.pointerId) swipe(p);
    else {
      hover = findRope(p);
      canvas.style.cursor = hover < 0 ? 'crosshair' : 'pointer';
    }
  });
  canvas.addEventListener('pointerup', e => {
    if (pointer && pointer.id === e.pointerId) {
      const p = view.toLogical(e);
      if (distance(pointer.last, p) > 3) swipe(p);
      pointer = null;
    }
  });
  for (const event of ['lostpointercapture', 'pointercancel']) {
    canvas.addEventListener(event, e => { if (pointer && pointer.id === e.pointerId) pointer = null; });
  }
  canvas.addEventListener('pointerleave', () => { hover = -1; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  function predict() {
    forecast = [];
    const tied = s.ropes.filter(r => r.state === 'tied');
    if (tied.length !== 1 || s.result) return;
    // Hanya tunjukkan bagian awal lintasan, sampai alat berikutnya.
    const copy = { ...s, taken: s.taken.slice(), ropes: s.ropes.map(r => ({ ...r })) };
    cut(copy, s.ropes.indexOf(tied[0]));
    let stop = false;
    for (let i = 0; i < 167 && !copy.result && !stop; i++) {
      step(copy, 1 / 180, type => { if (type !== 'star') stop = true; });
      if (!stop && distance(copy, forecast[forecast.length - 1] || s) > 19) forecast.push(point(copy.x, copy.y));
    }
  }

  function update(dt) {
    elapsed += dt;
    for (const r of s.ropes) if (r.remnant) r.remnant.age += dt;
    for (const p of slash) p.age += dt;
    slash = slash.filter(p => p.age < 0.18);
    particles = particles.filter(p => {
      p.age += dt;
      p.vy += 185 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.age < 0.58;
    });
    if (!s.result) {
      for (let i = 0; i < 3; i++) step(s, dt / 3, effect);
      if (!still && (!trail.length || distance(s, trail[trail.length - 1]) > 2)) {
        trail.push({ x: s.x, y: s.y, time: elapsed });
      }
      if (Math.round(elapsed * 60) % 3 === 1 || s.result) predict();
      if (s.result) {
        forecast = [];
        landing = position(s.level.flower, s.time);
        landing.age = 0;
        if (s.result === 'bloom') {
          sound('bloom');
          burst(landing.x, landing.y, '#ffbf39', 36);
        } else burst(s.x, s.y, skin.light, 17);
      }
    }
    trail = trail.filter(p => elapsed - p.time < 0.3);
    if (!s.result) return;
    landing.age += dt;
    const won = s.result === 'bloom';
    if (landing.age < (won ? 0.78 : 0.38)) return;
    const stars = won ? 1 + s.taken.filter(Boolean).length : 0;
    shell.finish({
      result: won ? 'win' : 'lose', score: 300 * stars, stars,
      title: won ? (stars === 3 ? 'Mekar sempurna!' : 'Bunga mekar!') :
        (s.result === 'thorn' ? 'Terkena duri' : 'Embun terlewat'),
      message: won ? (stars === 3 ? 'Kedua biji bintang ikut tumbuh.' : 'Bawa dua biji bintang untuk hasil sempurna.') :
        'Coba ubah urutan atau waktu memotong tali.',
    });
  }

  // Empat taman, dari hutan kabut sampai pulau terapung di malam hari.
  const worlds = [
    ['#58bdea', '#ffefb9', '#9edfd5', '#56bdad', '#258a85', '#145274', '#90dc72'],
    ['#5896d5', '#ffe6fb', '#aebbee', '#6e9fc6', '#3a758d', '#273d67', '#ff9da7'],
    ['#bc678e', '#ffe596', '#f59977', '#c36175', '#89385d', '#421f50', '#fe9e4a'],
    ['#212461', '#a9b7ff', '#6976cb', '#5950a7', '#3e3c8c', '#26225e', '#97e7de'],
  ];
  const ink = '#203459';
  const leaf = new Path2D('M0 0Q-18 -22 -43 -8Q-25 11 0 0');
  const seed = new Path2D('M0 -19L6 -7L19 -5L10 5L12 18L0 12L-12 18L-10 5L-19 -5L-6 -7Z');
  const shine = new Path2D('M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10Z');
  const petal = new Path2D('M0 5C-14 -7 -15 -27 0 -36C16 -25 15 -6 0 5Z');
  const arrow = new Path2D('M-9 -6L-4 -11L6 0L-4 11L-9 6L-3 0Z');
  const blade = new Path2D('M-7 -12L0 -28L6 -15Z');
  const cap = new Path2D('M-52 7C-48 -17 45 -20 52 7Q56 25 28 19Q0 13 -26 19Q-53 25 -52 7');
  const stem = new Path2D('M-14 11Q-22 43 0 42Q22 43 14 11Z');
  const smile = new Path2D('M-5 2Q0 10 5 2');

  function paint(c, path, color, border, width = 2.5) {
    if (color) {
      c.fillStyle = color;
      c.fill(path);
    }
    if (border) {
      c.strokeStyle = border;
      c.lineWidth = width;
      c.stroke(path);
    }
  }

  function oval(c, x, y, rx, ry, color, border, width) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, TAU);
    paint(c, path, color, border, width);
  }

  function mark(c, path, x, y, a, k, color, border) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(k, k);
    paint(c, path, color, border);
    c.restore();
  }

  function halo(c, x, y, radius, color) {
    const g = c.createRadialGradient(x, y, 1, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function tree(c, x, y, k, world) {
    const [, , , , trunk, shade, light] = worlds[world];
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    paint(c, new Path2D('M-6 5L-2 -26L-22 -40L0 -33L5 -58L7 -21L24 -34L5 -10L7 5Z'), shade);
    for (let i = 0; i < 5; i++) {
      const sx = (i - 2) * 12;
      const sy = -60 + Math.abs(i - 2) * 10;
      oval(c, sx, sy, 19, world % 2 ? 20 : 25, trunk);
      oval(c, sx - 3, sy - 9, 16, 14, light);
    }
    c.restore();
  }

  function island(c, x, y, size, world) {
    const [, , , cliff, stone, edge, grass] = worlds[world];
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    paint(c, new Path2D('M-93 0L-70 33L-53 36L-30 82L-7 66L13 101L42 53L75 42L92 0Z'), stone);
    paint(c, new Path2D('M-91 0L-73 31L-55 34L-52 15L-33 79L-26 6L-5 48L24 55L30 9L62 40L85 0Z'), cliff);
    paint(c, new Path2D('M-93 0Q-57 -34 0 -15Q48 -36 92 0Q88 20 44 13Q24 29 -14 16Q-72 23 -93 0'), edge);
    oval(c, 0, -5, 93, 13, grass);
    tree(c, -27, -8, 1, world);
    tree(c, 32, -6, 0.55, world);
    c.fillStyle = '#bbffff91';
    for (let i = 0; i < 4; i++) c.fillRect(8 + 5 * i, 1, 4, 100 + i % 3 * 32);
    c.restore();
  }

  // Gambar pemandangan cukup sekali per level, juga pada layar beresolusi tinggi.
  function background() {
    const world = Math.floor((shell.level - 1) / 6);
    const [sky, horizon, far, near, mid, ground, light] = worlds[world];
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = W * 2;
    skyCanvas.height = H * 2;
    const c = skyCanvas.getContext('2d');
    c.scale(2, 2);
    const wash = c.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, sky);
    wash.addColorStop(0.58, horizon);
    wash.addColorStop(1, far);
    c.fillStyle = wash;
    c.fillRect(0, 0, W, H);
    if (shell.level % 2 === 0) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    const sunY = [146, 210, 286, 146][world] + (shell.level % 3) * 19;
    halo(c, 368, sunY, 244, '#fff6be');
    oval(c, 368, sunY, 55, 55, '#fffbdc');
    if (world === 3) {
      oval(c, 383, sunY - 13, 47, 47, '#7478b7');
      for (let i = 0; i < 40; i++) {
        mark(c, shine, i * 87 % W, i * 113 % 300, 0, 0.4, '#ffffd492');
      }
    }
    for (let layer = 0; layer < 3; layer++) {
      // Pegunungan bertumpuk dan lautan awan.
      const y = 326 + 88 * layer;
      const ridges = new Path2D();
      ridges.moveTo(0, H);
      for (let x = -20; x < W + 40; x += 14) {
        const d = 0.035 * x + layer * 3 + shell.level;
        ridges.lineTo(x, y + 51 * sin(d) + 15 * sin(2.1 * d) + 9 * cos(3.8 * d));
      }
      ridges.lineTo(W, H);
      paint(c, ridges, [far, near, mid][layer]);
      for (let i = 0; i < 18; i++) {
        oval(c, i * 33, y + 46 + 10 * sin(i * 4), 83, 30 - i % 4 * 4, '#ffffff36');
      }
    }
    // Awan tipis dan teras kebun di belakang jalur permainan.
    for (let i = 0; i < 3; i++) {
      const x = [40, 378, 20][i], y = 146 + i * 97;
      for (let j = 0; j < 5; j++) oval(c, x + j * 21, y, 51, j === 2 ? 17 : 8, '#ffffff55');
    }
    island(c, 51, 290 + 11 * (shell.level % 3), 0.75, world);
    island(c, 453, 404, 0.52, world);
    c.fillStyle = world === 3 ? '#443d903d' : '#f2fded4d';
    c.fillRect(0, 0, W, H);

    // Daun di tepi layar membingkai taman.
    for (const side of [0, 1]) {
      c.save();
      c.translate(side * W, 0);
      c.scale(side ? -1 : 1, 1);
      tree(c, 21, 664, 0.96, world);
      for (let j = 0; j < 5; j++) {
        oval(c, j * 55, 659 + 22 * j, 94, 66, ground);
        oval(c, j * 28, 675 + 13 * j, 40, 53, mid);
        for (let i = 0; i < 10; i++) {
          const x = j * 42 + i * 4;
          const y = 640 + j * 14 + 11 * cos(i);
          mark(c, leaf, x, y, 0.67 + sin(i), 0.9, i % 2 ? ground : mid);
          if (i % 3 === 0) oval(c, x, y - 15, 3, 4.6, light);
        }
        oval(c, 5 + j * 21, -6, 33, 43 - j * 6, ground);
        mark(c, leaf, 10 + j * 22, 7, -1.4 + cos(j), 0.98, mid);
      }
      c.restore();
    }
    return skyCanvas;
  }

  function flower(at, t) {
    const won = s.result === 'bloom';
    const open = won ? Math.min(1, landing.age * 2.5) : 0;
    ctx.save();
    ctx.translate(at.x, at.y);
    const base = s.level.flower[0] - at.x;
    const range = s.level.flower[2];
    if (range) {
      const track = new Path2D();
      track.moveTo(base - range, 0);
      track.lineTo(base + range, 0);
      ctx.setLineDash([4, 9]);
      paint(ctx, track, null, '#614a79aa', 4);
      ctx.setLineDash([]);
    }
    halo(ctx, 0, 0, 81 + open * 27, '#fff19f');
    for (let i = 0; i < 6; i++) {
      mark(ctx, leaf, 0, 20, 0.6 * i, 1.35, i % 2 ? '#30b794' : '#8eda59', '#175375');
    }
    const k = 1 + open * 0.4 + sin(t * 3.2) * 0.035;
    ctx.scale(k, k);
    const petalColors = ['#ff7696', '#f68966', '#ff6cae', '#c385ff'];
    const color = petalColors[Math.floor((shell.level - 1) / 6)];
    for (let i = 0; i < 9; i++) {
      const a = i * TAU / 9 + open;
      mark(ctx, petal, sin(a) * 13, -cos(a) * 13, a, 1.05, color, '#892f66');
      mark(ctx, petal, sin(a) * 13, -cos(a) * 13, a, 0.77, '#ffdfda');
    }
    oval(ctx, 0, 0, 23, 22, '#ffc737', '#ac4a41', 3);
    oval(ctx, 0, -4, 19, 16, '#ffea7d');
    for (const side of [-1, 1]) {
      if (won) oval(ctx, 9 * side, 0, 2.4, 4.1, ink);
      else mark(ctx, smile, side * 9, -2, 0, 0.85, null, ink);
      oval(ctx, side * 14, 6.8, 4.3, 2.6, '#fa9078');
    }
    if (won) mark(ctx, smile, 0, 4, 0, 1, null, ink);
    else oval(ctx, 0, 8, 2.3, 3, ink);
    ctx.restore();
  }

  function equipment(t) {
    const { level } = s;
    for (const [x, y, w, h, push] of level.winds || []) {
      ctx.save();
      ctx.translate(x, y);
      if (push < 0) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      const gust = ctx.createLinearGradient(0, 0, w, 0);
      gust.addColorStop(0, '#7afff029');
      gust.addColorStop(0.5, '#17b8d072');
      gust.addColorStop(1, '#2fd3ff27');
      ctx.fillStyle = gust;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d3fff6b3';
      for (let i = 0; i < 12; i++) {
        const sx = ((i / 12 + t * 0.55) % 1) * (w - 32);
        ctx.fillRect(sx, (i * 41 + 9) % h, 25, 2);
      }
      for (let j = 0; j < 3; j++) {
        mark(ctx, arrow, 27 + 14 * j, h / 2, 0, 0.94, '#feffff', '#1975a8');
      }
      ctx.restore();
    }
    for (const [x, y, vx] of level.springs || []) {
      ctx.save();
      ctx.translate(x, y);
      paint(ctx, stem, '#fff3c9', ink);
      paint(ctx, cap, '#ef6a3b', ink, 3);
      oval(ctx, 0, -1, 42, 8, '#ffc646');
      for (let i = -2; i <= 2; i++) oval(ctx, i * 20, 11, 4, 3, '#fff6d9');
      mark(ctx, arrow, 0, 0, vx > 0 ? -0.97 : 0.97 + Math.PI, 1.34, '#fff', '#893431');
      ctx.restore();
    }
    if (level.gate) {
      level.gate.forEach(([x, y], i) => {
        ctx.save();
        ctx.translate(x, y);
        const tint = i ? '#50eeff' : '#e7a2ff';
        oval(ctx, 0, 0, 35, 35, '#342058', '#fff', 3.5);
        oval(ctx, 0, 0, 31, 31, i ? '#2963a2' : '#8c35c2', tint, 4);
        ctx.rotate((i ? -1 : 1) * t * 2);
        for (let a = 0; a < 3; a++) {
          ctx.rotate(TAU / 3);
          const swirl = new Path2D();
          swirl.moveTo(1, 2);
          swirl.quadraticCurveTo(22, 23, 25, -10);
          paint(ctx, swirl, null, tint, 4);
          mark(ctx, shine, 33, -9, t, 0.66, '#fff');
        }
        ctx.restore();
      });
    }
    for (const thorn of level.thorns || []) {
      const { x, y } = position(thorn, s.time);
      if (thorn[2]) {
        ctx.fillStyle = '#82163860';
        ctx.fillRect(thorn[0] - thorn[2], y - 1.5, thorn[2] * 2, 3);
      }
      ctx.save();
      ctx.translate(x, y);
      for (let i = 0; i < 9; i++) mark(ctx, blade, 0, 0, i * TAU / 9 + t, 1, '#ff4161', '#812247');
      oval(ctx, 0, 0, 17, 17, '#bd2049', '#812247');
      for (const a of [-0.78, 0.78]) {
        ctx.rotate(a);
        ctx.fillStyle = '#fff';
        ctx.fillRect(-9, -2, 18, 4);
        ctx.rotate(-a);
      }
      ctx.restore();
    }
  }

  function ropeArt(t) {
    s.ropes.forEach((r, i) => {
      const attached = r.state === 'tied';
      const waiting = r.state === 'waiting';
      const active = attached && hover === i;
      const rail = new Path2D();
      rail.moveTo(r.x, r.y);
      if (waiting) {
        ctx.setLineDash([8, 7]);
        oval(ctx, r.x, r.y, r.radius, r.radius, '#3bff7a11', '#14845b', 3);
        ctx.setLineDash([]);
        mark(ctx, shine, r.x + r.radius * sin(t), r.y + r.radius * cos(t), t, 0.9, '#fff', '#14845b');
      } else if (attached) {
        for (const p of spans(r)) rail.lineTo(p.x, p.y);
      } else if (r.remnant && r.remnant.age < 0.22 && !still) {
        const k = 1 - r.remnant.age / 0.22;
        rail.lineTo(r.x + (r.remnant.x - r.x) * k, r.y + (r.remnant.y - r.y) * k);
      }
      paint(ctx, rail, null, '#68334b', active ? 11 : 9);
      paint(ctx, rail, null, active ? '#fff' : '#ffbd4b', 5);
      ctx.setLineDash([3, 8]);
      paint(ctx, rail, null, '#ffec97', 5);
      ctx.setLineDash([]);
      if (!attached && !waiting) {
        oval(ctx, r.x, r.y, 8, 8, '#824e50', '#552e4b');
        oval(ctx, r.x, r.y - 2, 3, 3, '#ffd06a');
        return;
      }
      oval(ctx, r.x, r.y + 2, 21, 21, '#68334b', ink);
      oval(ctx, r.x, r.y, 21, 21, waiting ? '#61fca2' : '#ffcd66', ink);
      oval(ctx, r.x, r.y, 16.5, 16.5, active ? '#275588' : ink);
      ctx.font = '21px Bungee, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText(String(i + 1), r.x, r.y + 1);
    });
  }

  function render() {
    // Di menu dan saat jeda semua benda diam. Gambar ulang bila ukuran berubah.
    if (shell.state !== 'playing' && frame && frame.width === canvas.width && frame.height === canvas.height) return;
    frame = { width: canvas.width, height: canvas.height };
    if (!scene) scene = background();
    const t = still ? 0 : elapsed;
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.drawImage(scene, 0, 0, W, H);
    if (!still) {
      for (let i = 0; i < 14; i++) {
        const x = ((i * 89 + 14 * t) % (W + 20)) - 10;
        const y = H - ((i * 151 + 15 * t) % H);
        mark(ctx, shine, x, y, 0, 0.42 + 0.2 * sin(t * 2 + i), '#fff8be');
      }
    }
    equipment(t);
    flower(landing || position(s.level.flower, s.time), t);
    ropeArt(t);
    for (const p of forecast) oval(ctx, p.x, p.y, 3.6, 3.6, '#fff', '#33568083', 2);
    s.level.stars.forEach(([x, y], i) => {
      if (s.taken[i]) return;
      halo(ctx, x, y, 31, '#ffe73c');
      const a = 0.17 * sin(t * 3 + i);
      mark(ctx, seed, x, y, a, 1, '#ffd52d', '#9f4909');
      mark(ctx, seed, x, y - 1.5, a, 0.68, '#fff99d');
      mark(ctx, shine, x - 11, y - 10, t, 0.7, '#fff');
    });
    if (!s.result) skin.draw(ctx, skin, s.x, s.y, clamp(s.vx / 760, -0.55, 0.55), t, trail);
    if (shell.level === 1 && s.ropes[0].state === 'tied' && shell.state === 'playing') {
      const dx = 18 * sin(t * 4);
      const path = new Path2D();
      path.moveTo(174 + dx, 132);
      path.lineTo(303 + dx, 132);
      ctx.setLineDash([8, 7]);
      paint(ctx, path, null, '#1c3e5b', 4);
      ctx.setLineDash([]);
      mark(ctx, arrow, 307 + dx, 132, 0, 1.15, '#fff', ink);
      ctx.fillStyle = ink;
      ctx.font = 'bold 19px Lexend, sans-serif';
      ctx.fillText('Usap', 362, 137);
    }
    if (slash.length > 1) {
      const swish = new Path2D();
      swish.moveTo(slash[0].x, slash[0].y);
      for (const p of slash) swish.lineTo(p.x, p.y);
      paint(ctx, swish, null, '#116fbd94', 9);
      paint(ctx, swish, null, '#fff', 4);
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.min(1, (0.58 - p.age) * 4);
      if (p.glyph) mark(ctx, shine, p.x, p.y, t * 5, 0.95, p.paint);
      else oval(ctx, p.x, p.y, 3.6, 3.6, p.paint);
    }
    ctx.restore();
  }

  /* ---------- AI ---------- */

  /** Coba satu rencana di salinan taman: [[waktu potong, tali], ...]. Tali yang belum terikat ditunggu. */
  function rehearse(plan) {
    const copy = { ...s, taken: s.taken.slice(), ropes: s.ropes.map(r => ({ ...r })) };
    const from = s.time;
    let next = 0;
    while (!copy.result && copy.time < from + 9) {
      if (next < plan.length && copy.time >= plan[next][0] && cut(copy, plan[next][1])) next++;
      step(copy, 1 / 180);
    }
    return copy.result === 'bloom' ? 1 + copy.taken.filter(Boolean).length : 0;
  }

  // Membayangkan beberapa rencana tiap langkah. Yang terbaik dijalankan, dengan waktu potong yang meleset sesuai tingkatnya.
  let brain = {};
  if (Supis.bot) shell.bot((dt, ai) => {
    if (brain.s !== s) brain = { s, plan: null, stars: 0, wait: 0.7 + (1 - ai.skill) * (3 + ai.rand() * 3), rash: ai.rand() < (1 - ai.skill) * 0.75 };
    if (s.result) return;
    const left = [];
    s.ropes.forEach((rope, i) => { if (rope.state !== 'cut') left.push(i); });
    if (!left.length) return;
    const started = left.length < s.ropes.length;
    const wanted = ai.level === 'hard' ? 3 : ai.level === 'medium' ? 2 : 1;
    if (brain.stars < wanted) {
      for (let n = ai.level === 'hard' ? 4 : 2; n > 0; n--) {
        const order = left.slice().sort((a, b) => a - b);
        if (order.length > 1 && ai.rand() < 0.4) order.push(order.shift());
        let time = s.time + brain.wait * (started ? 0 : 1) + (ai.rand() < 0.3 ? 0 : ai.rand() * 1.8);
        const plan = order.map((rope, i) => [time += i ? 0.2 + ai.rand() * 2.1 : 0, rope]);
        const stars = brain.rash ? wanted : rehearse(plan); // kadang memotong tanpa membayangkan dulu
        if (stars > brain.stars || !brain.plan) Object.assign(brain, { plan, stars });
      }
    }
    brain.wait -= dt;
    if (!brain.plan || (brain.wait > 0 && !started)) return;
    // Belum ada rencana yang sampai ke bunga: pikir lagi sebentar selama embun masih diam.
    if (!brain.stars && !started && brain.wait > -3) return;
    const [time, rope] = brain.plan[0];
    if (brain.slip === undefined) brain.slip = (ai.rand() + ai.rand() - 0.7) * (1 - ai.skill) * 0.5;
    if (s.time < time + brain.slip || s.ropes[rope].state !== 'tied') return;
    snip(rope);
    // Sesudah memotong, sisa rencana dinilai ulang dari keadaan sebenarnya.
    const plan = brain.plan.slice(1);
    Object.assign(brain, { plan: plan.length ? plan : null, slip: undefined, stars: plan.length ? rehearse(plan) : 0 });
  });

  shell.ready();
  shell.loop(update, render);
})();
