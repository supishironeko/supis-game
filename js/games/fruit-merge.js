/* Fruit Merge: jatuhkan buah ke peti, dua buah yang sama bergabung jadi buah berikutnya.
   Bagian atas berisi fisika dan aturan murni (tanpa gambar), bagian bawah keadaan ronde, simpanan, input, dan gambar.
   Gambar buah, latar, dan efeknya ada di js/skins/fruit-merge.js. */
(function () {
  'use strict';

  // Acak khusus hiasan. Math.random diganti urutan berbenih saat battle, jadi partikel tidak boleh ikut memakainya.
  const flair = Math.random;

  const Supis = window.Supis;
  const { sound, reducedMotion } = Supis;

  /* ---------- Aturan dan angka ---------- */

  const ID = 'fruit-merge';
  const BOX = { left: 40, right: 440, floor: 636, line: 186 }; // bagian dalam peti dan garis batasnya
  const HANG_Y = 80; // sisi atas buah yang sedang dibidik

  const RADII = [14, 19, 25, 32, 39, 48, 58, 69, 81, 95, 110];
  const LAST = RADII.length - 1;
  const DROP_WEIGHTS = [30, 26, 20, 14, 10]; // peluang lima buah terkecil di tangan

  const POINTS = [2, 4, 7, 11, 16, 23, 32, 43, 56, 72]; // dua buah tingkat n bergabung
  const VANISH_POINTS = 500; // dua buah terbesar bergabung lalu hilang
  const COMBO_TIME = 1.2; // gabungan berikutnya dalam waktu ini menaikkan kombo
  const COMBO_MAX = 5; // pengali poin tertinggi

  const COOLDOWN = 0.45;
  const LIMIT_TIME = 2; // buah boleh melewati garis selama ini
  const WARN_TIME = 0.3; // setelah ini peringatannya muncul

  /* ---------- Fisika: lingkaran di dalam kotak ----------
     Tiap langkah 1/60 detik dibagi beberapa sub-langkah. Tumpukan ditahan impuls yang diingat dari langkah
     sebelumnya (warm start), dan tumpang tindih didorong keluar pelan-pelan, jadi tidak bergetar maupun meledak. */

  const MAX_BODIES = 128;
  const SUBSTEPS = 6;
  const GRAVITY = 1700;
  const MAX_SPEED = 1500;
  const FRICTION = 0.32;
  const ROLLING = 0.012; // hambatan gelinding, sebagian dari jari-jari
  const BOUNCE = 0.16;
  const BOUNCE_SPEED = 140; // benturan yang lebih pelan tidak memantul
  const SPIN_DAMPING = 0.6;
  const PUSH_SPEED = 190; // kecepatan terbesar untuk memisahkan buah yang tumpang tindih
  const GROW_PUSH = 700; // lebih cepat selama salah satunya sedang membesar
  const STIFFNESS = 2 * Math.PI * 70;
  const DAMPING_RATIO = 8;
  const SQUEEZE = 1; // tumpang tindih lebih dari ini mulai licin, dua kalinya licin sepenuhnya
  const WALL_SLACK = 1; // tembus dinding tidak pernah lebih dari ini
  const TOUCH = 0.6; // jarak yang dianggap bersentuhan
  const GROW_TIME = 0.16; // buah hasil gabungan membesar selama ini
  const MERGE_AGE = 0.1; // buah baru menunggu sebentar supaya rantai gabungan terlihat satu per satu
  const SHOVE = 70; // dorongan kecil ke buah di sekitar gabungan
  const REST_SPEED = 5;
  const REST_TIME = 0.5;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function makeBody(index) {
    return {
      index, alive: false, level: 0, x: 0, y: 0, angle: 0, vx: 0, vy: 0, spin: 0, r: 0, goal: 0, from: 0,
      im: 0, ii: 0, age: 0, landed: false, above: 0, jolt: 0, joltAge: 9, lastX: 0, lastY: 0, lastAngle: 0,
    };
  }

  const makeContact = () => ({ a: null, b: null, key: 0, nx: 0, ny: 0, gap: 0, normal: 0, tangent: 0, roll: 0, top: 0, speed: 0, push: 0 });

  /** Dunia fisika. bodies berisi buah yang ada, step(dt) memajukan satu langkah, onMerge dipanggil tiap dua buah sejenis bersentuhan. */
  function createWorld(onMerge) {
    const pool = Array.from({ length: MAX_BODIES }, (_, i) => makeBody(i));
    const contacts = Array.from({ length: MAX_BODIES * 6 }, makeContact);
    const bodies = [];
    let contactCount = 0;
    let quiet = 0; // detik sejak semuanya diam

    // Impuls langkah sebelumnya, satu tempat per pasangan. Tiga kolom terakhir untuk dinding kiri, kanan, dan lantai.
    const WIDTH = MAX_BODIES + 3;
    const memory = new Float32Array(MAX_BODIES * WIDTH * 3);
    const stamp = new Int32Array(MAX_BODIES * WIDTH);
    let tick = 2;

    function setSize(body, r) {
      const mass = (r / 20) ** 1.6; // lebih landai dari luasnya, supaya buah besar tidak meremas buah kecil
      body.r = r;
      body.im = 1 / mass;
      body.ii = 2 / (mass * r * r);
    }

    function add(level, x, y) {
      const body = pool.find((item) => !item.alive);
      if (!body) return null;
      Object.assign(body, {
        alive: true, level, x, y, angle: 0, vx: 0, vy: 0, spin: 0, goal: RADII[level], from: RADII[level],
        age: 0, landed: false, above: 0, jolt: 0, joltAge: 9, lastX: x, lastY: y, lastAngle: 0,
      });
      setSize(body, RADII[level]);
      forget(body.index);
      bodies.push(body);
      quiet = 0;
      return body;
    }

    /** Tempat ini dipakai buah baru: impuls buah lama tidak boleh terbawa. */
    function forget(index) {
      for (let i = 0; i < WIDTH; i++) stamp[index * WIDTH + i] = 0;
      for (let i = 0; i < MAX_BODIES; i++) stamp[i * WIDTH + index] = 0;
    }

    function remove(body) {
      body.alive = false;
      bodies.splice(bodies.indexOf(body), 1);
      quiet = 0;
    }

    function clear() {
      for (const body of bodies) body.alive = false;
      bodies.length = 0;
      contactCount = 0;
      quiet = 0;
    }

    /* Kontak. b = null berarti dinding, dengan arah (nx, ny) dari buah ke dinding. */

    function addContact(a, b, column, nx, ny) {
      if (contactCount === contacts.length) return;
      const contact = contacts[contactCount++];
      const key = a.index * WIDTH + column;
      const known = stamp[key] === tick - 1;
      contact.a = a;
      contact.b = b;
      contact.key = key;
      contact.nx = nx;
      contact.ny = ny;
      contact.normal = known ? memory[key * 3] : 0;
      contact.tangent = known ? memory[key * 3 + 1] : 0;
      contact.roll = known ? memory[key * 3 + 2] : 0;
      contact.top = 0;
      contact.push = a.r !== a.goal || (b && b.r !== b.goal) ? GROW_PUSH : PUSH_SPEED;
      measure(contact);
      contact.speed = b ? (b.vx - a.vx) * contact.nx + (b.vy - a.vy) * contact.ny : -(a.vx * nx + a.vy * ny);
    }

    /** Arah dan jarak antara dua permukaan. Negatif bila tumpang tindih. */
    function measure(contact) {
      const { a, b } = contact;
      if (!b) {
        contact.gap = (contact.ny ? BOX.floor - a.y : contact.nx < 0 ? a.x - BOX.left : BOX.right - a.x) - a.r;
        return;
      }
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance > 1e-6) {
        contact.nx = dx / distance;
        contact.ny = dy / distance;
      } else {
        contact.nx = 0;
        contact.ny = 1;
      }
      contact.gap = distance - a.r - b.r;
    }

    function findContacts(dt) {
      contactCount = 0;
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        const reachA = a.r + 1.5 + (Math.abs(a.vx) + Math.abs(a.vy) + GRAVITY * dt) * dt;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j];
          const reach = reachA + b.r + (Math.abs(b.vx) + Math.abs(b.vy)) * dt;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          if (dx > reach || dx < -reach || dy > reach || dy < -reach || dx * dx + dy * dy > reach * reach) continue;
          if (a.index < b.index) addContact(a, b, b.index, 0, 0);
          else addContact(b, a, a.index, 0, 0);
        }
        if (a.x - reachA < BOX.left) addContact(a, null, MAX_BODIES, -1, 0);
        if (a.x + reachA > BOX.right) addContact(a, null, MAX_BODIES + 1, 1, 0);
        if (a.y + reachA > BOX.floor) addContact(a, null, MAX_BODIES + 2, 0, 1);
      }
    }

    /** Beri impuls: normal searah kontak, tangent di permukaannya, roll hanya memutar. */
    function push(contact, normal, tangent, roll) {
      const { a, b, nx, ny } = contact;
      const x = nx * normal - ny * tangent;
      const y = ny * normal + nx * tangent;
      a.vx -= x * a.im;
      a.vy -= y * a.im;
      a.spin -= (a.r * tangent + roll) * a.ii;
      if (!b) return;
      b.vx += x * b.im;
      b.vy += y * b.im;
      b.spin -= (b.r * tangent - roll) * b.ii;
    }

    function solveFriction(contact) {
      const { a, b, nx, ny } = contact;
      const vx = (b ? b.vx : 0) - a.vx;
      const vy = (b ? b.vy : 0) - a.vy;
      const mass = a.im + a.r * a.r * a.ii + (b ? b.im + b.r * b.r * b.ii : 0);
      const slide = vy * nx - vx * ny - a.r * a.spin - (b ? b.r * b.spin : 0);
      // Yang terjepit sampai tumpang tindih jadi licin, supaya desakannya terurai dan tidak terkunci selamanya.
      const grip = clamp(1 + (contact.gap + SQUEEZE) / SQUEEZE, 0, 1);
      const limit = FRICTION * grip * contact.normal;
      const tangent = clamp(contact.tangent - slide / mass, -limit, limit);

      const rollLimit = ROLLING * (b ? Math.min(a.r, b.r) : a.r) * grip * contact.normal;
      const turning = (b ? b.spin : 0) - a.spin;
      const roll = clamp(contact.roll - turning / (a.ii + (b ? b.ii : 0)), -rollLimit, rollLimit);

      push(contact, 0, tangent - contact.tangent, roll - contact.roll);
      contact.tangent = tangent;
      contact.roll = roll;
    }

    function solveNormal(contact, bias, massScale, softness) {
      const { a, b, nx, ny } = contact;
      const speed = ((b ? b.vx : 0) - a.vx) * nx + ((b ? b.vy : 0) - a.vy) * ny;
      const mass = a.im + (b ? b.im : 0);
      const normal = Math.max(0, contact.normal - ((speed + bias) * massScale) / mass - softness * contact.normal);
      push(contact, normal - contact.normal, 0, 0);
      contact.normal = normal;
      if (normal > contact.top) contact.top = normal;
    }

    function subStep(h, soft) {
      for (const body of bodies) {
        body.vy += GRAVITY * h;
        body.spin *= 1 - SPIN_DAMPING * h;
      }
      for (let i = 0; i < contactCount; i++) {
        measure(contacts[i]);
        push(contacts[i], contacts[i].normal, contacts[i].tangent, contacts[i].roll);
      }
      for (let i = 0; i < contactCount; i++) {
        const contact = contacts[i];
        solveFriction(contact);
        // Belum bersentuhan: boleh mendekat sampai pas menempel. Tumpang tindih: didorong keluar perlahan.
        // Dinding tidak pernah mengalah, sebesar apa pun desakannya.
        if (contact.gap > 0) solveNormal(contact, contact.gap / h, 1, 0);
        else if (!contact.b) solveNormal(contact, Math.max(contact.gap * soft.rate, -contact.push), 1, 0);
        else solveNormal(contact, Math.max(contact.gap * soft.rate, -contact.push), soft.mass, soft.impulse);
      }
      for (const body of bodies) {
        const speed = Math.hypot(body.vx, body.vy);
        if (speed > MAX_SPEED) {
          body.vx *= MAX_SPEED / speed;
          body.vy *= MAX_SPEED / speed;
        }
        body.x += body.vx * h;
        body.y += body.vy * h;
        body.angle += body.spin * h;
      }
      // Ulangi tanpa dorongan keluar, supaya dorongan tadi tidak berubah jadi lompatan.
      for (let i = contactCount - 1; i >= 0; i--) {
        const contact = contacts[i];
        solveNormal(contact, contact.gap > 0 ? contact.gap / h : 0, 1, 0);
        solveFriction(contact);
      }
    }

    function softness(h) {
      const a1 = 2 * DAMPING_RATIO + h * STIFFNESS;
      const a2 = h * STIFFNESS * a1;
      return { rate: STIFFNESS / a1, mass: a2 / (1 + a2), impulse: 1 / (1 + a2) };
    }
    const soft = {}; // satu isian per lama langkah, supaya tidak dihitung ulang

    function bounce() {
      for (let i = 0; i < contactCount; i++) {
        const contact = contacts[i];
        if (contact.speed > -BOUNCE_SPEED || contact.top === 0) continue;
        solveNormal(contact, contact.speed * BOUNCE, 1, 0);
      }
    }

    /** Catat impuls, sentuhan, dan guncangan setelah satu langkah selesai. */
    function settle() {
      for (let i = 0; i < contactCount; i++) {
        const contact = contacts[i];
        const { a, b, key } = contact;
        memory[key * 3] = contact.normal;
        memory[key * 3 + 1] = contact.tangent;
        memory[key * 3 + 2] = contact.roll;
        stamp[key] = tick;
        if (contact.top === 0) continue;
        a.landed = true;
        if (b) b.landed = true;
        if (contact.speed > -BOUNCE_SPEED) continue;
        jolt(a, -contact.speed);
        if (b) jolt(b, -contact.speed);
      }
    }

    function jolt(body, speed) {
      const strength = Math.min(1, speed / 900);
      if (strength < body.jolt * Math.max(0, 1 - body.joltAge * 3)) return;
      body.jolt = strength;
      body.joltAge = 0;
    }

    /** Dinding bersifat mutlak, apa pun yang terjadi di dalam. */
    function keepInside(body) {
      const left = BOX.left + body.r - WALL_SLACK;
      const right = BOX.right - body.r + WALL_SLACK;
      const floor = BOX.floor - body.r + WALL_SLACK;
      if (body.x < left || body.x > right) {
        body.x = clamp(body.x, left, right);
        body.vx = 0;
      }
      if (body.y > floor) {
        body.y = floor;
        body.vy = Math.min(0, body.vy);
      }
    }

    function mergePairs() {
      for (let i = 0; i < contactCount; i++) {
        const { a, b } = contacts[i];
        if (!b || !a.alive || !b.alive || a.level !== b.level || a.age < MERGE_AGE || b.age < MERGE_AGE) continue;
        measure(contacts[i]);
        if (contacts[i].gap <= TOUCH) merge(a, b);
      }
    }

    function merge(a, b) {
      const { level } = a;
      const x = (a.x + b.x) / 2;
      const y = (a.y + b.y) / 2;
      const vx = (a.vx + b.vx) / 2;
      const vy = (a.vy + b.vy) / 2;
      const { angle } = a;
      const r = Math.min(a.r, b.r);
      remove(a);
      remove(b);
      let next = null;
      if (level < LAST) {
        next = add(level + 1, x, y);
        next.vx = vx;
        next.vy = vy;
        next.angle = next.lastAngle = angle;
        next.from = roomAt(next, r);
        next.landed = true;
        next.jolt = 0.7;
        next.joltAge = 0;
        setSize(next, next.from);
      }
      shove(next, x, y, level < LAST ? RADII[level + 1] : r * 1.6);
      onMerge(level, x, y, next);
    }

    /** Jari-jari terbesar yang belum menimpa buah lain, supaya buah kecil di sela tidak tertelan. */
    function roomAt(center, r) {
      let room = r;
      for (const body of bodies) {
        if (body !== center) room = Math.min(room, Math.hypot(body.x - center.x, body.y - center.y) - body.r);
      }
      return Math.max(room, r * 0.4);
    }

    /** Dorongan kecil ke sekeliling, makin jauh makin lemah. */
    function shove(center, x, y, r) {
      for (const body of bodies) {
        if (body === center) continue;
        const dx = body.x - x;
        const dy = body.y - y;
        const distance = Math.hypot(dx, dy) || 1;
        const near = 1 - (distance - r - body.r) / 24;
        if (near <= 0) continue;
        const speed = (SHOVE * Math.min(1, near) * Math.min(1, 40 / body.r)) / distance;
        body.vx += dx * speed;
        body.vy += dy * speed;
      }
    }

    function rest(dt) {
      let moving = false;
      for (const body of bodies) {
        if (body.r !== body.goal || Math.abs(body.vx) + Math.abs(body.vy) + Math.abs(body.spin) * body.r > REST_SPEED) moving = true;
      }
      quiet = moving ? 0 : quiet + dt;
    }

    function step(dt) {
      for (const body of bodies) {
        body.lastX = body.x;
        body.lastY = body.y;
        body.lastAngle = body.angle;
        body.age += dt;
        body.joltAge += dt;
        const top = body.y - body.r;
        body.above = body.landed && top < BOX.line ? body.above + dt : 0;
        if (body.r !== body.goal) setSize(body, body.age >= GROW_TIME ? body.goal : body.from + ((body.goal - body.from) * body.age) / GROW_TIME);
      }
      if (quiet >= REST_TIME) return; // semuanya diam: tidak ada yang perlu dihitung
      findContacts(dt);
      const h = dt / SUBSTEPS;
      soft[h] = soft[h] || softness(h);
      for (let i = 0; i < SUBSTEPS; i++) subStep(h, soft[h]);
      bounce();
      settle();
      tick++;
      mergePairs();
      for (const body of bodies) keepInside(body);
      rest(dt);
    }

    return {
      bodies,
      add,
      clear,
      step,
      get asleep() {
        return quiet >= REST_TIME;
      },
    };
  }

  /** Titik tengah buah berjari-jari r saat pertama kali menyentuh sesuatu, bila dijatuhkan lurus di x mulai dari y. */
  function landingY(bodies, x, r, y) {
    let lowest = BOX.floor - r;
    for (const body of bodies) {
      const reach = body.r + r;
      const dx = body.x - x;
      if (Math.abs(dx) >= reach) continue;
      const touch = body.y - Math.sqrt(reach * reach - dx * dx);
      if (body.y > y && touch < lowest) lowest = touch;
    }
    return lowest;
  }

  /** Poin satu gabungan. combo: jumlah gabungan beruntun termasuk yang ini. */
  function pointsFor(level, combo) {
    return (level === LAST ? VANISH_POINTS : POINTS[level]) * Math.min(combo, COMBO_MAX);
  }

  /** Buah berikutnya, chance: angka acak 0 sampai 1. */
  function pickLevel(chance) {
    let at = chance * DROP_WEIGHTS.reduce((sum, weight) => sum + weight, 0);
    for (let level = 0; level < DROP_WEIGHTS.length; level++) {
      at -= DROP_WEIGHTS[level];
      if (at < 0) return level;
    }
    return 0;
  }

  const aimLimit = (level, x) => clamp(x, BOX.left + RADII[level] + 1, BOX.right - RADII[level] - 1);

  /* ---------- Batas logika murni ---------- */

  const W = 480;
  const H = 680;
  const DISPLAY = '"Bungee", "Arial Black", sans-serif';
  const BODY = '"Lexend", system-ui, sans-serif';
  const RED = '#ff3b30';

  const KEY_SPEED = 130; // kecepatan membidik dengan keyboard, bertambah selama tombolnya ditahan
  const KEY_SPEED_MAX = 430;
  const KEY_RAMP = 0.4;
  const KEY_NUDGE = 4;
  const QUEUE_TIME = 0.3; // tekanan yang datang sedikit terlalu cepat tetap dihitung

  const BURST_TIME = 0.7;
  const FLOAT_TIME = 0.95;
  const APPEAR_TIME = 0.2;
  const ENDING_TIME = 1.7;
  const LINE_NEAR = 60; // garis batas makin jelas bila tumpukan sedekat ini
  const SIGN = { x: 316, y: 6, w: 156, h: 44 };
  const ALARM = { x: 8, y: 6, w: 150, h: 44 };

  sound.define({
    'fruit:drop': [['triangle', 520, 300, 0.07, 0.24, 0]],
    'fruit:land': [['noise', 420, 180, 0.05, 0.4, 0], ['triangle', 150, 96, 0.08, 0.3, 0]],
    'fruit:merge': [['triangle', 262, 523, 0.09, 0.4, 0], ['noise', 1900, 700, 0.05, 0.24, 0], ['square', 523, 523, 0.07, 0.07, 0.05]],
    'fruit:big': [['triangle', 131, 262, 0.2, 0.45, 0], ['square', 659, 659, 0.07, 0.09, 0.08], ['square', 988, 988, 0.16, 0.09, 0.15]],
    'fruit:combo': [['square', 784, 784, 0.05, 0.08, 0.09], ['square', 1047, 1047, 0.1, 0.08, 0.14]],
    'fruit:vanish': [
      ['noise', 3000, 200, 0.5, 0.5, 0], ['triangle', 98, 392, 0.4, 0.45, 0],
      ['square', 784, 784, 0.09, 0.11, 0.2], ['square', 1047, 1047, 0.09, 0.11, 0.3], ['square', 1319, 1319, 0.09, 0.11, 0.4], ['square', 1568, 1568, 0.32, 0.11, 0.5],
    ],
    'fruit:warn': [['square', 880, 880, 0.06, 0.09, 0], ['square', 880, 880, 0.06, 0.09, 0.1]],
    'fruit:over': [['triangle', 330, 311, 0.2, 0.32, 0], ['triangle', 247, 208, 0.4, 0.32, 0.2]],
  });

  /* ---------- Keadaan ronde ---------- */

  const world = createWorld(onMerge);
  let current = 0; // buah di tangan
  let next = 0;
  let aim = W / 2;
  let cooldown = 0;
  let isQueued = false;
  let falling = null; // buah terakhir yang dijatuhkan, sampai menyentuh sesuatu
  let score = 0;
  let combo = 0;
  let comboLeft = 0;
  let bestCombo = 0;
  let biggest = 0;
  let drops = 0;
  let seconds = 0;
  let danger = 0; // detik terlama sebuah buah melewati garis
  let culprit = null;
  let ending = -1; // -1 selama ronde berjalan
  let keyHeld = 0;
  let facing = 1;
  let pointerId = null;

  const bursts = Array.from({ length: 14 }, () => ({ time: BURST_TIME, x: 0, y: 0, r: 0, level: 0, seed: 0 }));
  const floats = Array.from({ length: 6 }, () => ({ time: FLOAT_TIME, x: 0, y: 0, text: '', note: '', big: false }));

  /* ---------- Shell dan canvas ---------- */

  const INTRO = 'Arahkan lalu jatuhkan buahnya. Dua buah yang sama bergabung jadi buah yang lebih besar.';
  const intro = { title: 'Fruit Merge', text: INTRO };
  const resumeOption = {
    id: 'resume',
    label: 'Ronde tersimpan',
    value: 'continue',
    choices: [
      { value: 'continue', label: 'Lanjutkan' },
      { value: 'new', label: 'Ronde baru' },
    ],
  };
  // Shell membaca daftar ini tiap kali layar Start dibuat, jadi isinya boleh berubah.
  const startOptions = [];

  const shell = Supis.mount({
    id: ID,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'combo', label: 'Kombo', value: '-' },
      { id: 'best', label: 'Rekor', value: Supis.scores.text(ID) },
    ],
    pausable: true,
    confirmRestart: true,
    intro,
    options: startOptions,
    onStart,
    onReady,
    onOption: showChoice,
    onPause() {
      dropPointer();
      save();
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Peti buah Fruit Merge');
  const { canvas, ctx } = view;

  /* ---------- Simpanan ronde yang belum selesai ----------
     Satu simpanan per profil. round mengenali rondenya, tab mengenali siapa yang sedang memainkannya,
     jadi ronde yang sama tidak bisa tercatat dua kali dari dua tab. */

  const SAVE_VERSION = 1;
  const tab = Supis.uid();
  let round = '';
  let saveKey = '';
  let saving = false;
  let isTaken = false; // ronde ini sudah dilanjutkan di tab lain
  let offer = null; // simpanan yang ditawarkan di layar Start
  let offeredKey = '';

  function profileKey() {
    const session = Supis.store.get('session', null);
    const id = session && session.user && session.user.id;
    return id ? 'fruit-merge:save@' + id : 'fruit-merge:save';
  }

  const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
  const isLevel = (value) => isCount(value) && value <= LAST;

  function isValidFruit(item) {
    if (!Array.isArray(item) || item.length !== 4 || !item.every(Number.isFinite) || !isLevel(item[0])) return false;
    const [level, x, y] = item;
    const r = RADII[level] - WALL_SLACK - 1;
    return x >= BOX.left + r && x <= BOX.right - r && y <= BOX.floor - r && y >= -H;
  }

  function isValidSave(data) {
    if (!data || data.version !== SAVE_VERSION || typeof data.round !== 'string') return false;
    if (![data.score, data.bestCombo, data.drops].every(isCount) || data.drops === 0) return false;
    if (![data.biggest, data.current, data.next].every(isLevel) || Math.max(data.current, data.next) >= DROP_WEIGHTS.length) return false;
    if (!Number.isFinite(data.seconds) || data.seconds < 0) return false;
    return Array.isArray(data.fruits) && data.fruits.length < MAX_BODIES && data.fruits.every(isValidFruit);
  }

  function readSave() {
    const data = Supis.store.get(profileKey(), null);
    return isValidSave(data) ? data : null;
  }

  const tidy = (value) => Math.round(value * 100) / 100;

  function writeSave() {
    Supis.store.set(saveKey, {
      version: SAVE_VERSION,
      tab,
      round,
      fruits: world.bodies.map((body) => [body.level, tidy(body.x), tidy(body.y), tidy(body.angle)]),
      current,
      next,
      score,
      bestCombo,
      biggest,
      drops,
      seconds: Math.round(seconds),
    });
  }

  /** Berhenti menyimpan bila simpanannya sudah dipakai tab lain. */
  function checkOwner() {
    if (!saving) return;
    const data = Supis.store.get(saveKey, null);
    if (data && data.tab === tab) return;
    saving = false;
    isTaken = Boolean(data) && data.round === round;
  }

  function save() {
    checkOwner();
    if (saving) writeSave();
  }

  function startSaving() {
    saveKey = profileKey();
    isTaken = false;
    writeSave();
    const data = Supis.store.get(saveKey, null);
    saving = Boolean(data) && data.tab === tab; // false bila penyimpanan browser menolak
  }

  function clearSave() {
    checkOwner();
    if (saving) Supis.store.set(saveKey, null);
    saving = false;
  }

  /* ---------- Layar Start ---------- */

  // Tumpukan hiasan di balik layar Start: tingkat, x, y, putaran.
  const SHOWCASE = [[9, 135, 541, -0.2], [8, 356, 555, 0.3], [1, 242, 617, -0.5], [7, 260, 435, 0.2], [5, 88, 406, -0.3], [6, 382, 401, 0.4], [3, 167, 395, 0.2], [4, 308, 338, -0.5], [2, 65, 336, -0.3], [0, 207, 371, -0.5], [3, 408, 315, 0.5], [1, 184, 347, 0.5], [2, 415, 259, 0]];

  function onReady() {
    saving = false;
    useSkin();
    offeredKey = profileKey();
    setOffer(readSave());
    shell.options.resume = offer ? 'continue' : 'new';
    showChoice();
  }

  function setOffer(data) {
    offer = data;
    startOptions.splice(0, startOptions.length, ...(offer ? [resumeOption] : []));
    intro.text = offer ? 'Ronde terakhirmu belum selesai. Skor: ' + Supis.formatNumber(offer.score) + '.' : INTRO;
  }

  /** Isi peti dan HUD di layar Start mengikuti pilihan: ronde tersimpan, atau ronde baru. */
  function showChoice() {
    if (shell.state !== 'ready') return;
    if (offer && shell.options.resume === 'continue') {
      loadRound(offer);
      return;
    }
    clearRound();
    fill(SHOWCASE);
    showHud();
  }

  // Tawaran disusun ulang bila simpanannya muncul, hilang, atau milik profil lain.
  function refreshOffer() {
    if (shell.state !== 'ready') return;
    const data = readSave();
    const same = data && offer ? data.round === offer.round && data.drops === offer.drops : !data && !offer;
    if (same && profileKey() === offeredKey) return;
    shell.ready();
  }

  window.addEventListener('storage', () => {
    checkOwner();
    refreshOffer();
  });
  document.addEventListener('supis:account', refreshOffer);
  window.addEventListener('pagehide', save);
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    checkOwner();
    if (isTaken) location.reload(); // halaman lama, rondenya sudah dilanjutkan di halaman lain
    else refreshOffer();
  });

  /* ---------- Alur ronde ---------- */

  function onStart({ reason, options }) {
    const saved = reason === 'start' && options.resume === 'continue' ? readSave() : null;
    setOffer(null);
    useSkin();
    if (saved) {
      loadRound(saved);
    } else {
      clearRound();
      round = Supis.uid();
      showHud();
    }
    startSaving();
  }

  function clearRound() {
    world.clear();
    current = pickLevel(Math.random());
    next = pickLevel(Math.random());
    aim = W / 2;
    cooldown = APPEAR_TIME;
    isQueued = false;
    falling = null;
    score = 0;
    combo = 0;
    comboLeft = 0;
    bestCombo = 0;
    biggest = 0;
    drops = 0;
    seconds = 0;
    danger = 0;
    culprit = null;
    ending = -1;
    dropPointer();
    for (const item of bursts) item.time = BURST_TIME;
    for (const item of floats) item.time = FLOAT_TIME;
  }

  function fill(fruits) {
    for (const [level, x, y, angle] of fruits) {
      const body = world.add(level, x, y);
      body.angle = body.lastAngle = angle;
    }
  }

  function loadRound(data) {
    clearRound();
    fill(data.fruits);
    ({ current, next, score, bestCombo, biggest, drops, seconds, round } = data);
    showHud();
  }

  function showHud() {
    shell.setHud('score', score);
    shell.setHud('combo', combo > 1 ? 'x' + combo : '-');
    shell.setHud('best', Supis.scores.text(ID));
  }

  const canPlay = () => shell.state === 'playing' && ending < 0;

  function requestDrop() {
    if (cooldown <= 0) dropFruit();
    else if (cooldown <= QUEUE_TIME) isQueued = true;
  }

  function dropFruit() {
    isQueued = false;
    const r = RADII[current];
    // Geser sehelai rambut, supaya buah tidak bisa ditumpuk lurus seperti tiang.
    const x = aimLimit(current, aimLimit(current, aim) + Math.random() - 0.5);
    const y = Math.min(HANG_Y + r, landingY(world.bodies, x, r, -H)); // tumpukan yang terlalu tinggi tidak ditimpa
    const body = world.add(current, x, y);
    if (!body) return;
    falling = body;
    biggest = Math.max(biggest, current);
    current = next;
    next = pickLevel(Math.random());
    cooldown = COOLDOWN;
    drops++;
    sound.play('fruit:drop');
    save();
  }

  function onMerge(level, x, y, merged) {
    combo = comboLeft > 0 ? combo + 1 : 1;
    comboLeft = COMBO_TIME;
    bestCombo = Math.max(bestCombo, combo);
    const gained = pointsFor(level, combo);
    score += gained;
    const isNew = merged !== null && merged.level > biggest;
    if (isNew) biggest = merged.level;
    showHud();
    startBurst(level, x, y);
    announce(level, x, y, gained, isNew);
  }

  function announce(level, x, y, gained, isNew) {
    const notes = [];
    if (combo > 1) notes.push('Kombo x' + combo);
    if (level === LAST) notes.push('Bonus besar!');
    else if (isNew && level >= 3) notes.push(skin.names[level + 1] + '!');
    const item = floats.reduce((oldest, other) => (other.time > oldest.time ? other : oldest));
    item.time = 0;
    item.text = '+' + gained;
    item.note = notes.join(', ');
    item.big = level >= 5 || combo >= 3;
    item.x = clamp(x, 110, W - 110);
    item.y = clamp(y, BOX.line, BOX.floor - 60);
    for (const other of floats) {
      if (other !== item && Math.abs(other.x - item.x) < 120 && Math.abs(other.y - item.y) < 60) other.time = FLOAT_TIME; // jangan bertumpuk
    }

    const pitch = 2 ** (level / 6); // satu nada penuh tiap tingkat
    if (level === LAST) sound.play('fruit:vanish');
    else sound.play(level >= 6 ? 'fruit:big' : 'fruit:merge', level >= 6 ? pitch / 2 : pitch);
    if (combo > 1) sound.play('fruit:combo', 2 ** ((Math.min(combo, 8) - 2) / 6));
    sound.buzz(level >= 6 ? 35 : 12);
  }

  function startBurst(level, x, y) {
    if (reducedMotion) return;
    const item = bursts.reduce((oldest, other) => (other.time > oldest.time ? other : oldest));
    item.time = 0;
    item.x = x;
    item.y = y;
    item.r = level === LAST ? RADII[LAST] * 1.4 : RADII[level + 1];
    item.level = level;
    item.seed = 1 + flair() * 50;
  }

  function endRound() {
    const finalScore = score;
    clearSave();
    if (isTaken) {
      shell.finish({ result: 'over', title: 'Game Over', message: 'Ronde ini sudah dilanjutkan di tab lain, jadi yang di sini tidak dicatat.', track: false });
      return;
    }
    shell.finish({
      result: 'over',
      title: 'Game Over',
      message: 'Tumpukannya melewati garis. Buah terbesar: ' + skin.names[biggest] + (bestCombo > 1 ? '. Kombo terbaik: x' + bestCombo + '.' : '.'),
      score: finalScore,
      seconds: Math.round(seconds),
    });
    shell.setHud('best', Supis.scores.text(ID));
  }

  /* ---------- Satu langkah waktu ---------- */

  function update(dt) {
    seconds += dt;
    if (ending >= 0) {
      ending += dt;
      if (ending >= ENDING_TIME) endRound();
      return;
    }
    moveByKeys(dt);
    cooldown -= dt;
    if (isQueued && cooldown <= 0) dropFruit();
    updateCombo(dt);
    world.step(dt);
    for (const item of bursts) item.time += dt;
    for (const item of floats) item.time += dt;
    if (falling && (falling.landed || !falling.alive)) {
      if (falling.alive) sound.play('fruit:land', 1.5 - falling.level * 0.12);
      falling = null;
    }
    watchLine();
  }

  function updateCombo(dt) {
    if (comboLeft <= 0) return;
    comboLeft -= dt;
    if (comboLeft > 0) return;
    combo = 0;
    shell.setHud('combo', '-');
  }

  /** Cari buah yang paling lama melewati garis, beri peringatan, lalu akhiri ronde. */
  function watchLine() {
    const before = danger;
    danger = 0;
    culprit = null;
    for (const body of world.bodies) {
      if (body.above <= danger) continue;
      danger = body.above;
      culprit = body;
    }
    if (danger >= LIMIT_TIME) {
      ending = 0;
      dropPointer();
      sound.play('fruit:over');
      sound.buzz(120);
    } else if (danger > WARN_TIME && Math.floor((danger - WARN_TIME) / 0.55) !== Math.floor((before - WARN_TIME) / 0.55)) {
      sound.play('fruit:warn');
    }
  }

  /* ---------- Input ---------- */

  const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
  const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
  const isDown = (code) => shell.keys.has(code);

  function aimAt(x) {
    const target = aimLimit(current, x);
    if (Math.abs(target - aim) > 0.5) facing = target > aim ? 1 : -1;
    aim = target;
  }

  function moveByKeys(dt) {
    const way = (RIGHT_KEYS.some(isDown) ? 1 : 0) - (LEFT_KEYS.some(isDown) ? 1 : 0);
    if (!way) {
      keyHeld = 0;
      return;
    }
    keyHeld += dt;
    const speed = KEY_SPEED + (KEY_SPEED_MAX - KEY_SPEED) * Math.min(1, keyHeld / KEY_RAMP);
    aimAt(aim + way * speed * dt);
  }

  shell.onKey((code, { repeat }) => {
    const way = RIGHT_KEYS.includes(code) ? 1 : LEFT_KEYS.includes(code) ? -1 : 0;
    const isDrop = code === 'Space' || code === 'Enter' || code === 'NumpadEnter' || code === 'ArrowDown' || code === 'KeyS';
    if (!way && !isDrop) return false;
    if (repeat || !canPlay()) return true;
    if (way) aimAt(aim + way * KEY_NUDGE);
    else requestDrop();
    return true;
  });

  function dropPointer() {
    pointerId = null;
    keyHeld = 0;
  }

  canvas.style.touchAction = 'none';

  canvas.addEventListener('pointerdown', (event) => {
    if (pointerId !== null || !canPlay() || event.button !== 0) return;
    pointerId = event.pointerId;
    aimAt(view.toLogical(event).x);
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (err) {
      /* pointer sudah dilepas */
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!canPlay()) return;
    const isHover = pointerId === null && event.pointerType === 'mouse';
    if (isHover || event.pointerId === pointerId) aimAt(view.toLogical(event).x);
  });

  canvas.addEventListener('pointerup', (event) => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    if (!canPlay()) return;
    aimAt(view.toLogical(event).x);
    requestDrop();
  });

  for (const type of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (event) => {
      if (event.pointerId === pointerId) pointerId = null;
    });
  }
  // Jari yang diangkat setelah layar jeda muncul tidak boleh ikut menekan tombolnya.
  canvas.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /* ---------- Gambar ---------- */

  let skin = Supis.skins.data(ID);
  const cache = { width: 0, skin: null, backdrop: document.createElement('canvas'), fruits: [] };
  let fontBig = '';
  let fontSmall = '';
  let fontNote = '';
  let fontSign = '';

  function useSkin() {
    skin = Supis.skins.data(ID);
  }

  document.addEventListener('supis:skin', (event) => {
    if (event.detail.game === ID) useSkin();
  });

  /** Siapkan ulang gambar yang ukurannya mengikuti layar atau skinnya berganti. */
  function refreshArt() {
    if (cache.width === canvas.width && cache.skin === skin) return;
    cache.width = canvas.width;
    cache.skin = skin;
    const scale = canvas.width / W;
    cache.fruits = RADII.map((r, level) => skin.sprite(level, r * scale));
    cache.backdrop.width = canvas.width;
    cache.backdrop.height = canvas.height;
    const g = cache.backdrop.getContext('2d');
    g.scale(scale, canvas.height / H);
    skin.backdrop(g, W, H, BOX);

    // Huruf dibesarkan di layar kecil supaya tetap terbaca.
    const cssScale = (canvas.clientWidth || W) / W;
    const size = (logical, minCss) => Math.max(logical, minCss / cssScale).toFixed(1) + 'px ';
    fontBig = size(34, 25) + DISPLAY;
    fontSmall = size(21, 16) + DISPLAY;
    fontNote = '700 ' + size(17, 14) + BODY;
    fontSign = '700 ' + Math.min(17, Math.max(15, 12 / cssScale)).toFixed(1) + 'px ' + BODY;
  }

  const between = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - (1 - t) ** 3;

  function roundedBox(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFruits(time, alpha) {
    for (const body of world.bodies) {
      const sway = reducedMotion || body.joltAge > 0.7 ? 0 : skin.bounce * body.jolt * Math.exp(-body.joltAge * 6) * Math.cos(body.joltAge * 30);
      const x = between(body.lastX, body.x, alpha);
      const y = between(body.lastY, body.y, alpha);
      skin.drawFruit(ctx, cache.fruits[body.level], x, y, body.r, between(body.lastAngle, body.angle, alpha), 1 + sway, 1 - sway);
    }
    // Cincin dan kilau digambar terakhir supaya tidak tertutup buah di sebelahnya.
    for (const body of world.bodies) skin.over(ctx, body.level, between(body.lastX, body.x, alpha), between(body.lastY, body.y, alpha), body.r, time);
  }

  /** Buah paling atas yang sudah diam, sebagai jarak ke garis batas. */
  function closeness() {
    let top = BOX.floor;
    for (const body of world.bodies) if (body.landed) top = Math.min(top, body.y - body.r);
    return clamp(1 - (top - BOX.line) / LINE_NEAR, 0, 1);
  }

  const DASH = [12, 9];
  const DOTS = [2, 9];
  const SOLID = [];

  function drawLine(time) {
    const isAlarm = danger > WARN_TIME || ending >= 0;
    const near = closeness();
    const pulse = isAlarm && !reducedMotion ? 0.5 + 0.5 * Math.sin(time * 14) : 1;
    ctx.setLineDash(isAlarm ? SOLID : DASH);
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(BOX.left, BOX.line);
    ctx.lineTo(BOX.right, BOX.line);
    if (isAlarm) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 9;
      ctx.stroke();
    }
    ctx.globalAlpha = isAlarm ? 1 : 0.45 + near * 0.55;
    ctx.strokeStyle = isAlarm ? RED : skin.line;
    ctx.lineWidth = isAlarm ? 3 + pulse * 3 : 3;
    ctx.stroke();
    ctx.setLineDash(SOLID);
    ctx.globalAlpha = 1;
  }

  function drawCulprit(time) {
    if (!culprit || !culprit.alive || (danger <= WARN_TIME && ending < 0)) return;
    const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(time * 14);
    ctx.beginPath();
    ctx.arc(culprit.x, culprit.y, culprit.r + 3 + pulse * 3, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  /** Papan kecil di kiri atas: sisa waktu sebelum Game Over. */
  function drawAlarm() {
    if (danger <= WARN_TIME || ending >= 0) return;
    const { x, y, w, h } = ALARM;
    roundedBox(x, y, w, h, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.font = fontSign;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#a3130b';
    ctx.fillText('Awas!', x + 13, y + h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    const left = 1 - (danger - WARN_TIME) / (LIMIT_TIME - WARN_TIME);
    ctx.fillStyle = '#ffd5d1';
    roundedBox(x + 72, y + 16, 64, 12, 6);
    ctx.fill();
    ctx.fillStyle = RED;
    roundedBox(x + 72, y + 16, Math.max(12, 64 * left), 12, 6);
    ctx.fill();
  }

  function drawSign() {
    const { x, y, w, h } = SIGN;
    const [edge, paper, ink] = skin.sign;
    roundedBox(x, y, w, h, 12);
    ctx.fillStyle = edge;
    ctx.fill();
    roundedBox(x + 3, y + 3, w - 6, h - 6, 9);
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.font = fontSign;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.fillText('Berikutnya', x + 13, y + h / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    const r = 10 + next * 1.5;
    skin.drawFruit(ctx, cache.fruits[next], x + w - 27, y + h / 2, r, 0);
  }

  /** Garis bidik sampai ke tempat buahnya akan mendarat. */
  function drawGuide(x) {
    const r = RADII[current];
    const top = HANG_Y + r * 2;
    const y = landingY(world.bodies, x, r, HANG_Y + r);
    if (y - r < top) return;
    ctx.strokeStyle = skin.guide;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.55;
    ctx.setLineDash(DOTS);
    ctx.beginPath();
    ctx.moveTo(x, top + 5);
    ctx.lineTo(x, y - r);
    ctx.stroke();
    ctx.setLineDash(SOLID);
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawHand(time) {
    const x = aimLimit(current, aim);
    const isReady = cooldown <= APPEAR_TIME;
    const grown = easeOut(clamp(1 - cooldown / APPEAR_TIME, 0, 1));
    if (isReady && ending < 0) {
      drawGuide(x);
      const r = RADII[current] * grown;
      if (r > 1) {
        skin.drawFruit(ctx, cache.fruits[current], x, HANG_Y + r, r, 0);
        skin.over(ctx, current, x, HANG_Y + r, r, time);
      }
    }
    ctx.save();
    ctx.translate(x, HANG_Y);
    skin.holder(ctx, reducedMotion ? 0 : time, facing);
    ctx.restore();
  }

  function drawBursts() {
    for (const item of bursts) {
      if (item.time >= BURST_TIME) continue;
      ctx.save();
      ctx.translate(item.x, item.y);
      skin.burst(ctx, item.r, item.level, item.time / BURST_TIME, item.seed);
      ctx.restore();
    }
  }

  function drawOutlined(text, x, y, width) {
    ctx.strokeStyle = skin.ink;
    ctx.lineWidth = width;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = skin.paper;
    ctx.fillText(text, x, y);
  }

  function drawFloats() {
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const item of floats) {
      if (item.time >= FLOAT_TIME) continue;
      const t = item.time / FLOAT_TIME;
      const y = item.y - (reducedMotion ? 0 : easeOut(t) * 32);
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      ctx.font = item.big ? fontBig : fontSmall;
      drawOutlined(item.text, item.x, y, item.big ? 8 : 6);
      if (item.note) {
        ctx.font = fontNote;
        drawOutlined(item.note, item.x, y + 24, 6);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawBanner() {
    if (ending < 0) return;
    const y = 330;
    ctx.globalAlpha = Math.min(1, ending / 0.18);
    ctx.fillStyle = skin.ink;
    ctx.fillRect(0, y - 36, W, 72);
    ctx.fillStyle = skin.paper;
    ctx.font = fontSmall;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Melewati garis!', W / 2, y + 1);
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 1;
  }

  function render(time, alpha) {
    refreshArt();
    const blend = ending >= 0 ? 1 : alpha;
    ctx.drawImage(cache.backdrop, 0, 0, W, H);
    drawFruits(time, blend);
    drawLine(time);
    drawCulprit(time);
    drawSign();
    drawAlarm();
    if (shell.state !== 'ready') drawHand(time);
    drawBursts();
    drawFloats();
    drawBanner();
  }

  shell.loop(update, render);
  /* ---------- AI ---------- */

  // Memilih tempat jatuh dari yang terlihat: menyentuh buah yang sama, menyiapkan rantai, dan menjaga tumpukan tetap rendah.
  const brain = { round: '', drops: -1, wait: 0, goal: W / 2 };

  function judgeDrop(level, x) {
    const r = RADII[level];
    const y = landingY(world.bodies, x, r, -H);
    // Buah besar di kiri, buah kecil di kanan, supaya yang berdekatan tingkatnya saling bertemu.
    let value = y * 0.14 - Math.abs(x - (BOX.right - 80 - level * 70)) * 0.02;
    if (y - r < BOX.line + 12) value -= 60;
    for (const body of world.bodies) {
      const gap = Math.hypot(body.x - x, body.y - y) - r - body.r;
      if (gap > 14) continue;
      if (body.level === level) {
        value += (gap < 3 ? 55 : 20) + level * 6;
        const grown = RADII[Math.min(LAST, level + 1)];
        if (world.bodies.some((other) => other.level === level + 1 && Math.hypot(other.x - body.x, other.y - body.y) < other.r + grown + 8)) value += 30;
      } else if (body.level < level) {
        value -= 5 + (level - body.level) * 4; // jangan menimbun buah kecil
      } else {
        value += body.level === level + 1 ? 10 : -(body.level - level);
      }
    }
    return value;
  }

  shell.bot((dt, ai) => {
    if (!canPlay()) return;
    if (brain.round !== round || brain.drops !== drops) {
      Object.assign(brain, { round, drops, wait: (2.9 - 2.6 * ai.skill) * (0.6 + 0.8 * ai.rand()) });
      brain.goal = 0;
    }
    brain.wait -= dt;
    if (brain.wait > 0 || cooldown > 0) return;
    if (!brain.goal) {
      let best = -Infinity;
      for (let x = aimLimit(current, 0); x <= aimLimit(current, W); x += 8) {
        const value = judgeDrop(current, x) + (ai.rand() - 0.5) * (1 - ai.skill) * 130;
        if (value > best) [best, brain.goal] = [value, x];
      }
      brain.goal = aimLimit(current, brain.goal + (ai.rand() + ai.rand() - 1) * (1 - ai.skill) * 60);
    }
    const step = (240 + 300 * ai.skill) * dt;
    aimAt(aim + clamp(brain.goal - aim, -step, step));
    if (Math.abs(brain.goal - aim) < 1) requestDrop();
  });

  shell.ready();
})();
