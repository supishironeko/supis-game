/* Uji Node murni (tanpa Chrome) untuk Gabung Mahkota. Selesai di bawah 20 detik. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const gameSrc = fs.readFileSync(path.join(root, 'js/games/gabung-mahkota.js'), 'utf8');
const skinSrc = fs.readFileSync(path.join(root, 'js/skins/gabung-mahkota.js'), 'utf8');
const sceneSrc = fs.readFileSync(path.join(root, 'js/scenes/gabung-mahkota.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(root, 'css/games/gabung-mahkota.css'), 'utf8');
const configSrc = fs.readFileSync(path.join(root, 'js/config.js'), 'utf8');
const htmlSrc = fs.readFileSync(path.join(root, 'games/gabung-mahkota.html'), 'utf8');

function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeMockCtx() {
  const grad = { addColorStop() {} };
  const calls = [];
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    setTransform() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    ellipse() {},
    rect() {},
    clip() {},
    fill() { calls.push('fill'); },
    stroke() { calls.push('stroke'); },
    fillRect() { calls.push('fillRect'); },
    strokeRect() { calls.push('strokeRect'); },
    clearRect() {},
    fillText() { calls.push('fillText'); },
    strokeText() {},
    drawImage() { calls.push('drawImage'); },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    _calls: calls,
  };
}

/* ---------- 1. Cek aturan teks, HTML, dan CSS ---------- */
assert(!htmlSrc.includes('ISI'), 'games/gabung-mahkota.html tidak boleh menyisakan teks ISI');
for (const [name, src] of [
  ['games/gabung-mahkota.html', htmlSrc],
  ['js/games/gabung-mahkota.js', gameSrc],
  ['js/skins/gabung-mahkota.js', skinSrc],
  ['js/scenes/gabung-mahkota.js', sceneSrc],
  ['css/games/gabung-mahkota.css', cssSrc],
]) {
  assert(!/[—–]/.test(src), name + ' tidak boleh memakai tanda pisah panjang');
}
assert(!skinSrc.includes('Path2D'), 'js/skins/gabung-mahkota.js tidak boleh memakai Path2D');

/* ---------- 2. Muat logika murni game ---------- */
const logicPart = gameSrc.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSrc.length, 'Pemisah Antarmuka harus ada di js/games/gabung-mahkota.js');

function loadLogic(rng) {
  const mathClone = Object.create(Math);
  if (rng) mathClone.random = rng;
  return vm.runInNewContext(
    logicPart +
      '\nreturn { ID, W, H, GRID, CELLS, CURSE, MAX_ENERGY, gemName, mergePoints, simulateSlide, canSlideAny, countEmpty, countCurses, createOrder, describeOrder, createEngine, evaluateBoard }; })();',
    { Math: mathClone }
  );
}

const logic = loadLogic(makeRng(2026));
const { CELLS, CURSE, MAX_ENERGY, simulateSlide, canSlideAny, createEngine } = logic;

/* ---------- 3. Uji geser 4 arah & aturan gabung sekali per ubin ---------- */
{
  // Baris 0: [2, 2, 2, 2] -> geser kiri menjadi [3, 3, 0, 0]
  const b1 = [
    2, 2, 2, 2,
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ];
  const left = simulateSlide(b1, 'left');
  assert.equal(left.moved, true);
  assert.deepEqual(Array.from(left.board.slice(0, 4)), [3, 3, 0, 0]);
  assert.equal(left.merges.length, 2);

  // Geser kanan dari [0, 1, 1, 2] -> [0, 0, 2, 2]
  const b2 = [
    0, 1, 1, 2,
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ];
  const right = simulateSlide(b2, 'right');
  assert.deepEqual(Array.from(right.board.slice(0, 4)), [0, 0, 2, 2]);

  // Geser atas & bawah
  const b3 = [
    1, 0, 0, 0,
    0, 0, 0, 0,
    1, 0, 0, 0,
    3, 0, 0, 0,
  ];
  const up = simulateSlide(b3, 'up');
  assert.equal(up.board[0], 2);
  assert.equal(up.board[4], 3);
  const down = simulateSlide(b3, 'down');
  assert.equal(down.board[12], 3);
  assert.equal(down.board[8], 2);
}

/* ---------- 4. Uji Permata Terkutuk: menghalangi geser & pecah saat tetangga bergabung ---------- */
{
  // Kutukan di (0,1)=indeks 1 memecah baris 0: [1, -1, 1, 1]
  // Geser kiri: petak 0 diam, petak 2 & 3 bergabung di petak 2 menjadi Lv 2 -> tetangga indeks 1 (Kutukan) langsung pecah!
  const b = [
    1, CURSE, 1, 1,
    0, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ];
  const sim = simulateSlide(b, 'left');
  assert.equal(sim.moved, true);
  assert.equal(sim.board[0], 1, 'Permata kiri kutukan tetap terhalang di petak 0');
  assert.equal(sim.board[2], 2, 'Dua permata kanan bergabung di petak 2');
  assert.equal(sim.board[1], 0, 'Permata Terkutuk di tetangga gabungan harus pecah menjadi kosong');
  assert.deepEqual(Array.from(sim.cursesBroken), [1]);

  // Uji lewat engine penuh: bonus skor + energi + hitung cursesBroken
  const eng = createEngine();
  eng.state.board = b.slice();
  eng.state.score = 0;
  eng.state.energy = 0;
  const res = eng.slide('left');
  assert.equal(res.cursesBroken.length, 1);
  assert.equal(eng.state.cursesBroken, 1);
  assert(eng.state.score >= 6 + 55, 'Pecah kutukan harus memberi bonus skor +55 di atas skor gabungan');
  assert(eng.state.energy >= 17, 'Pecah kutukan dan gabungan harus mengisi Energi Palu Raja');
}

/* ---------- 5. Uji Pesanan Ratu tuntas & isi energi & kombo beruntun ---------- */
{
  const events = [];
  const eng = createEngine((t, d) => events.push({ t, d }));
  eng.state.board = [
    2, 2, 0, 0,
    1, 1, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ];
  eng.state.score = 0;
  eng.state.energy = 0;
  eng.state.order = {
    num: 1,
    type: 'forge',
    target: 3,
    progress: 0,
    movesLeft: 10,
    maxMoves: 10,
    reward: 200,
    energy: 45,
  };

  const res = eng.slide('left');
  assert.equal(res.orderDone, true, 'Menggabungkan dua Topas (Lv 2) jadi Zamrud (Lv 3) harus menuntaskan Pesanan Ratu Lv 3');
  assert.equal(eng.state.ordersDone, 1);
  assert.equal(eng.state.order.num, 2, 'Pesanan berikutnya harus otomatis berganti ke #2');
  assert(eng.state.score >= 200 + 18, 'Skor harus mencakup bonus Pesanan Ratu + multi-gabung');
  assert(eng.state.energy >= 50, 'Energi Palu Raja harus terisi besar saat Pesanan Ratu tuntas');
  assert(events.some((e) => e.t === 'orderDone'));
}

/* ---------- 6. Uji Jurus Palu Raja: Tempa Naik (+1) & Lebur Emas ---------- */
{
  const eng = createEngine();
  eng.state.board = [
    3, CURSE, 0, 0,
    6, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, 0, 0,
  ];
  eng.state.energy = 50;
  assert.equal(eng.useUpgrade(0).ok, false, 'Tidak boleh pakai Tempa Naik jika energi < 100');

  // Penuhkan energi -> Tempa Naik petak 0 (Lv 3 -> Lv 4) sekaligus memecahkan Kutukan di tetangga (petak 1)!
  eng.state.energy = MAX_ENERGY;
  eng.state.order = { num: 2, type: 'forge', target: 4, progress: 0, movesLeft: 12, maxMoves: 12, reward: 220, energy: 50 };
  const upRes = eng.useUpgrade(0);
  assert.equal(upRes.ok, true);
  assert.equal(eng.state.board[0], 4, 'Tempa Naik harus menaikkan Lv 3 menjadi Lv 4');
  assert.equal(eng.state.board[1], 0, 'Tempa Naik ke Lv 4 harus memecahkan Kutukan di petak tetangga');
  assert.equal(upRes.orderDone, true, 'Tempa Naik harus bisa langsung menuntaskan Pesanan Ratu');

  // Uji Lebur Emas pada Kutukan dan Permata Tinggi (Lv 6)
  eng.state.board[1] = CURSE;
  eng.state.energy = MAX_ENERGY;
  const meltCurse = eng.useMelt(1);
  assert.equal(meltCurse.ok, true);
  assert.equal(meltCurse.brokeCurse, true);
  assert.equal(eng.state.board[1], 0);
  assert.equal(eng.state.energy, 0);

  eng.state.energy = MAX_ENERGY;
  const scoreBefore = eng.state.score;
  const meltHigh = eng.useMelt(4); // Lv 6 Rubi
  assert.equal(meltHigh.ok, true);
  assert.equal(eng.state.board[4], 0, 'Lebur Emas harus mengosongkan petak');
  assert(eng.state.score - scoreBefore >= 55, 'Melebur permata tinggi harus memberi poin Mahkota besar');
}

/* ---------- 7. Uji Game Over & Penyelamatan oleh Palu Raja ---------- */
{
  const fullStuck = [
    1, 2, 3, 4,
    5, 6, 7, 8,
    2, 3, 4, 5,
    6, 7, 8, 9,
  ];
  assert.equal(canSlideAny(fullStuck), false, 'Papan penuh tanpa pasangan tidak punya langkah sah');

  const eng = createEngine();
  eng.state.board = fullStuck.slice();
  eng.state.energy = MAX_ENERGY;
  assert.equal(eng.checkOver(), false, 'Saat papan penuh tapi Palu Raja penuh (100%), belum Game Over');

  eng.state.energy = 40;
  assert.equal(eng.checkOver(), true, 'Saat papan penuh tanpa langkah sah dan energi < 100%, harus Game Over');
  assert.equal(eng.state.over, true);
}

/* ---------- 8. Uji Determinisme Math.random() (syarat battle) ---------- */
{
  const a = loadLogic(makeRng(9090)).createEngine();
  const b = loadLogic(makeRng(9090)).createEngine();
  const dirs = ['left', 'down', 'right', 'up', 'left', 'down', 'left', 'up'];
  for (const d of dirs) {
    a.slide(d);
    b.slide(d);
  }
  assert.deepEqual(Array.from(a.state.board), Array.from(b.state.board));
  assert.equal(a.state.score, b.state.score);
  assert.deepEqual(Object.assign({}, a.state.order), Object.assign({}, b.state.order));
}

/* ---------- 9. Uji 4 Skin (cocok config.js, preview, tanpa Math.random) ---------- */
{
  const cfgCtx = { window: {}, location: { pathname: '/games/gabung-mahkota.html' } };
  cfgCtx.window = cfgCtx;
  vm.runInNewContext(configSrc, cfgCtx);
  const gameCfg = cfgCtx.Supis.allGames.find((g) => g.id === 'gabung-mahkota');
  assert(gameCfg, 'gabung-mahkota harus ada di js/config.js');
  const expectedSkins = Array.from(gameCfg.skins.map((s) => s.id));
  assert.deepEqual(expectedSkins, ['dasar', 'perak', 'safir', 'mahkota']);

  let definedData = null;
  let definedPreview = null;
  let mathRandCalls = 0;
  const strictMath = Object.create(Math);
  strictMath.random = () => {
    mathRandCalls++;
    return 0.5;
  };
  const skinEnv = {
    Math: strictMath,
    window: {
      Supis: {
        reducedMotion: false,
        skins: {
          define(id, data, preview) {
            assert.equal(id, 'gabung-mahkota');
            definedData = data;
            definedPreview = preview;
          },
        },
      },
    },
  };
  vm.runInNewContext(skinSrc, skinEnv);
  assert(definedData && definedPreview, 'Skin harus memanggil Supis.skins.define');
  assert.deepEqual(Object.keys(definedData).sort(), expectedSkins.slice().sort());

  for (const id of expectedSkins) {
    const ctx = makeMockCtx();
    definedPreview(ctx, 200, 150, id, 0.9);
    definedPreview(ctx, 160, 120, id, 1.5);
    assert(ctx._calls.length > 10, 'Preview skin ' + id + ' harus menggambar ke ctx');
    const fx = [];
    definedData[id].spawnMergeFx(fx, 100, 100, 6, 'merge');
    assert(fx.length > 0);
    for (const p of fx) definedData[id].drawParticle(ctx, p);
  }
  skinEnv.window.Supis.reducedMotion = true;
  for (const id of expectedSkins) {
    const ctx = makeMockCtx();
    definedPreview(ctx, 160, 120, id, 0);
    assert(ctx._calls.length > 10);
  }
  assert.equal(mathRandCalls, 0, 'Skin hiasan tidak boleh memanggil Math.random()');
}

/* ---------- 10. Uji Scene SVG ---------- */
{
  let registered = null;
  const sceneEnv = {
    window: {
      Supis: {
        scenes: {
          kit: {
            WIDE: 'x="-120" y="-75" width="440" height="300"',
            STICK: '<g/>',
            at: (pts, draw) => pts.map(() => draw).join(''),
            buttons: (list) => list.map(() => '<ellipse/>').join(''),
          },
          define(id, def) {
            assert.equal(id, 'gabung-mahkota');
            registered = def;
          },
        },
      },
    },
  };
  vm.runInNewContext(sceneSrc, sceneEnv);
  assert(registered && typeof registered.screen === 'function' && typeof registered.panel === 'string');
  const svgBody = registered.screen();
  assert(svgBody.includes('class="mv"'), 'Scene harus punya elemen animasi .mv');
  assert(registered.panel.length > 10, 'Panel kabinet tidak boleh kosong');
}

/* ---------- 11. Uji Integrasi Shell, Simpanan :save, Isolasi Battle, Suara, & AI ---------- */
{
  const storeMap = {};
  const isolatedMap = {};
  let isolated = false;
  const ROUND_SAVE = /:save(@|$)/;

  const store = {
    isolate() { isolated = true; },
    get(k, fb) {
      if (isolated && ROUND_SAVE.test(k)) return k in isolatedMap ? JSON.parse(isolatedMap[k]) : fb;
      return k in storeMap ? JSON.parse(storeMap[k]) : fb;
    },
    set(k, v) {
      if (isolated && ROUND_SAVE.test(k)) {
        isolatedMap[k] = JSON.stringify(v);
        return;
      }
      storeMap[k] = JSON.stringify(v);
    },
  };

  function mountInstance(opts) {
    const definedSounds = {};
    const docListeners = {};
    const keyHandlers = [];
    let mountedCfg = null;
    let loopUpdate = null;
    let loopRender = null;
    let botFn = null;
    let currentSkinId = 'dasar';
    const hud = {};
    const shellObj = {
      stage: {},
      keys: new Set(),
      state: 'ready',
      options: { resume: 'continue' },
      setHud(k, v) { hud[k] = v; },
      onKey(fn) { keyHandlers.push(fn); },
      loop(u, r) { loopUpdate = u; loopRender = r; },
      bot(fn) { botFn = fn; },
      finish() { shellObj.state = 'over'; },
      ready() { shellObj.state = 'ready'; if (mountedCfg.onReady) mountedCfg.onReady(); },
    };

    const skinEnv = {
      window: {
        Supis: {
          reducedMotion: false,
          skins: {
            _data: null,
            define(_id, data) { this._data = data; },
          },
        },
      },
    };
    vm.runInNewContext(skinSrc, skinEnv);
    const skinMap = skinEnv.window.Supis.skins._data;

    const mockCanvas = {
      width: 480,
      height: 680,
      style: {},
      addEventListener() {},
      getContext() { return makeMockCtx(); },
    };

    let uidCounter = 1;
    const env = {
      document: {
        addEventListener(type, fn) {
          docListeners[type] = docListeners[type] || [];
          docListeners[type].push(fn);
        },
        createElement() {
          return { width: 480, height: 680, getContext: () => makeMockCtx() };
        },
      },
      Math: Object.assign(Object.create(Math), { random: makeRng(opts.seed || 42) }),
      window: {
        addEventListener() {},
        devicePixelRatio: 1,
        matchMedia: () => ({ matches: true }),
        Supis: {
          bot: Boolean(opts.bot),
          reducedMotion: false,
          uid: () => 'uid-' + (opts.tag || 'a') + '-' + uidCounter++,
          formatNumber: (n) => String(n),
          store,
          scores: { text: () => '0' },
          sound: {
            define(map) { Object.assign(definedSounds, map); },
            play() {},
            buzz() {},
          },
          skins: {
            data: () => skinMap[currentSkinId],
          },
          canvas() {
            return { canvas: mockCanvas, ctx: makeMockCtx(), w: 480, h: 680, toLogical: (e) => ({ x: e.x, y: e.y }) };
          },
          mount(cfg) {
            mountedCfg = cfg;
            return shellObj;
          },
        },
      },
    };
    vm.runInNewContext(gameSrc, env);
    return {
      mountedCfg,
      shellObj,
      hud,
      keyHandlers,
      definedSounds,
      docListeners,
      loopUpdate,
      loopRender,
      botFn,
      setSkin(id) {
        currentSkinId = id;
        (docListeners['supis:skin'] || []).forEach((fn) => fn());
      },
    };
  }

  // Sesi 1 (solo): mulai, main beberapa langkah dengan keyboard, simpan otomatis ke :save@u-test
  store.set('session', { user: { id: 'u-test' } });
  const s1 = mountInstance({ seed: 101, tag: 's1' });
  for (const name of ['mahkota:slide', 'mahkota:merge', 'mahkota:order', 'mahkota:curse', 'mahkota:break', 'mahkota:anvil', 'mahkota:crown']) {
    assert(s1.definedSounds[name], 'Suara ' + name + ' harus terdaftar');
  }
  s1.shellObj.state = 'playing';
  s1.mountedCfg.onStart({ reason: 'start', options: { resume: 'new' } });
  for (const key of ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowLeft', 'ArrowDown']) {
    s1.keyHandlers.forEach((h) => h(key));
    s1.loopUpdate(0.05);
  }
  s1.setSkin('mahkota');
  s1.loopRender(1.0);

  const savedRaw = store.get('gabung-mahkota:save@u-test', null);
  assert(savedRaw && savedRaw.moves > 0, 'Progres solo harus tersimpan di kunci gabung-mahkota:save@u-test');
  const savedScore = savedRaw.score;
  const savedBoard = savedRaw.board.slice();

  // Sesi 2 (buka ulang halaman -> Start continue): harus memuat papan & skor yang sama!
  const s2 = mountInstance({ seed: 999, tag: 's2' });
  assert(s2.mountedCfg.options.length === 1 && s2.mountedCfg.options[0].id === 'resume', 'Layar Start harus menawarkan pilihan Lanjutkan saat ada simpanan');
  s2.shellObj.state = 'playing';
  s2.mountedCfg.onStart({ reason: 'start', options: { resume: 'continue' } });
  assert.equal(s2.hud.score, savedScore, 'Skor setelah muat ulang harus sama persis dengan simpanan');
  s2.loopRender(1.1);

  // Sesi 3 (isolasi battle): battle tidak boleh menimpa atau memuat simpanan solo!
  store.isolate();
  const sBattle = mountInstance({ seed: 303, tag: 'bt', bot: false });
  sBattle.shellObj.state = 'playing';
  sBattle.mountedCfg.onStart({ reason: 'battle', options: {} });
  assert.equal(sBattle.hud.score, 0, 'Mode battle harus mulai dari skor 0 (bukan simpanan solo)');
  const ai = { level: 'medium', skill: 0.65, rand: makeRng(77), press() {}, hold() {} };
  for (let i = 0; i < 60 * 15; i++) {
    sBattle.botFn(1 / 60, ai);
    sBattle.loopUpdate(1 / 60);
  }
  sBattle.loopRender(15.0);
  assert(sBattle.hud.score > 0, 'AI battle harus mampu mencetak skor > 0 dalam simulasi');

  // Pastikan simpanan solo asli tetap utuh di storeMap (tidak tertimpa battle)
  const soloAfterBattle = JSON.parse(storeMap['gabung-mahkota:save@u-test']);
  assert.deepEqual(soloAfterBattle.board, savedBoard, 'Battle tidak boleh mengubah papan simpanan solo');

  // Uji Restart bersih
  s2.mountedCfg.onStart({ reason: 'restart', options: {} });
  assert.equal(s2.hud.score, 0, 'Restart harus menyetel ulang skor menjadi 0');
}

console.log('Gabung Mahkota OK: geser 4 arah, kutukan & pecah tetangga, Pesanan Ratu, Palu Raja, simpan/muat :save + isolasi battle, Game Over, 4 skin, scene, suara, dan AI lulus.');
