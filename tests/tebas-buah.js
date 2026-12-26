/* Uji Node murni (tanpa Chrome) untuk Tebas Buah. Selesai di bawah 20 detik. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const gameSrc = fs.readFileSync(path.join(root, 'js/games/tebas-buah.js'), 'utf8');
const skinSrc = fs.readFileSync(path.join(root, 'js/skins/tebas-buah.js'), 'utf8');
const sceneSrc = fs.readFileSync(path.join(root, 'js/scenes/tebas-buah.js'), 'utf8');
const configSrc = fs.readFileSync(path.join(root, 'js/config.js'), 'utf8');
const htmlSrc = fs.readFileSync(path.join(root, 'games/tebas-buah.html'), 'utf8');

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
  const ctx = {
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
    roundRect() {},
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
  return ctx;
}

/* ---------- 1. Cek aturan teks & HTML ---------- */
assert(!htmlSrc.includes('ISI'), 'games/tebas-buah.html tidak boleh menyisakan teks ISI');
for (const [name, src] of [
  ['games/tebas-buah.html', htmlSrc],
  ['js/games/tebas-buah.js', gameSrc],
  ['js/skins/tebas-buah.js', skinSrc],
  ['js/scenes/tebas-buah.js', sceneSrc],
]) {
  assert(!/[—–]/.test(src), name + ' tidak boleh memakai tanda pisah panjang');
}
assert(!skinSrc.includes('Path2D'), 'js/skins/tebas-buah.js tidak boleh memakai Path2D');

/* ---------- 2. Muat logika murni game ---------- */
const logicPart = gameSrc.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSrc.length, 'Pemisah Antarmuka harus ada di js/games/tebas-buah.js');

function loadLogic(rng) {
  const mathClone = Object.create(Math);
  if (rng) mathClone.random = rng;
  return vm.runInNewContext(
    logicPart +
      '\nreturn { W, H, GRAVITY, MAX_LIVES, COMBO_WINDOW, FEVER_DURATION, FREEZE_DURATION, DOUBLE_DURATION, DURIAN_HP, DURIAN_HIT_CD, CATALOG, NORMAL_FRUITS, SPECIAL_FRUITS, segmentCircleHit, createEngine }; })();',
    { Math: mathClone }
  );
}

const logic = loadLogic(makeRng(12345));
const { W, H, MAX_LIVES, FEVER_DURATION, FREEZE_DURATION, DOUBLE_DURATION, DURIAN_HP, segmentCircleHit, createEngine } = logic;

/* ---------- 3. Uji geometri segmentCircleHit ---------- */
assert.equal(segmentCircleHit(0, 100, 200, 100, 100, 110, 20), true, 'Segmen melewati lingkaran harus kena');
assert.equal(segmentCircleHit(0, 100, 200, 100, 100, 150, 20), false, 'Segmen jauh tidak boleh kena');
assert.equal(segmentCircleHit(100, 100, 100, 100, 105, 105, 10), true, 'Ketuk titik tepat di dalam lingkaran harus kena');
assert.equal(segmentCircleHit(100, 100, 100, 100, 140, 140, 10), false, 'Ketuk di luar lingkaran tidak boleh kena');

/* ---------- 4. Uji tebas buah normal & kombo rantai 3+ ---------- */
{
  const events = [];
  const eng = createEngine((type, data) => events.push({ type, data }));
  eng.spawnItem('manggis', { x: 140, y: 300, vx: 0, vy: 0 });
  eng.spawnItem('salak', { x: 220, y: 300, vx: 0, vy: 0 });
  eng.spawnItem('semangka', { x: 300, y: 300, vx: 0, vy: 0 });

  const hits = eng.slashSegment(100, 300, 340, 300);
  assert.equal(hits, 3, 'Satu ayunan horizontal harus memotong 3 buah sekaligus');
  assert.equal(eng.state.items.length, 0);
  assert.equal(eng.state.slicedCount, 3);
  assert.equal(eng.state.score, 6 + 6 + 9, 'Skor awal 3 buah sebelum bonus kombo flush');

  // Biarkan jendela kombo selesai untuk memicu bonus kombo
  for (let i = 0; i < 20; i++) eng.step(1 / 60);
  const comboEv = events.find((e) => e.type === 'combo');
  assert(comboEv, 'Tebasan 3 buah harus memicu event combo');
  assert.equal(comboEv.data.count, 3);
  assert(eng.state.score > 21, 'Bonus kombo harus menambah skor');
  assert.equal(eng.state.bestCombo, 3);
  assert(eng.state.feverCharge > 16, 'Kombo 3 buah harus mengisi meteran Demam Panen');
}

/* ---------- 5. Uji Durian multi-tebas (3 tebasan + mantul naik) ---------- */
{
  const events = [];
  const eng = createEngine((type, data) => events.push({ type, data }));
  const dur = eng.spawnItem('durian', { x: 240, y: 320, vx: 10, vy: 120 });
  assert.equal(dur.hp, DURIAN_HP);

  // Tebasan 1
  assert.equal(eng.slashSegment(180, 320, 300, 320), 1);
  assert.equal(dur.hp, 2, 'Tebasan 1 harus menurunkan HP durian jadi 2');
  assert(dur.vy < -200, 'Durian harus mantul naik setelah ditebas');
  // Tebasan langsung di frame sama harus tertahan hitCooldown
  assert.equal(eng.slashSegment(180, 320, 300, 320), 0, 'Cooldown durian mencegah 2 hit di frame sama');

  // Lewati cooldown lalu tebasan 2
  for (let i = 0; i < 10; i++) eng.step(1 / 60);
  assert.equal(eng.slashSegment(dur.x - 60, dur.y, dur.x + 60, dur.y), 1);
  assert.equal(dur.hp, 1, 'Tebasan 2 harus menurunkan HP durian jadi 1');

  // Lewati cooldown lalu tebasan 3 -> belah tuntas!
  for (let i = 0; i < 10; i++) eng.step(1 / 60);
  const scoreBefore = eng.state.score;
  assert.equal(eng.slashSegment(dur.x - 60, dur.y, dur.x + 60, dur.y), 1);
  assert.equal(eng.state.duriansCleared, 1, 'Tebasan ke-3 harus membelah durian tuntas');
  assert(eng.state.score >= scoreBefore + 34, 'Durian belah harus memberi poin besar');
  assert(events.some((e) => e.type === 'slice' && e.data.durianFinisher), 'Event durianFinisher harus muncul');
}

/* ---------- 6. Uji Buah Spesial (Beku, Ganda 2x, Naga Pelangi) ---------- */
{
  const events = [];
  const eng = createEngine((type, data) => events.push({ type, data }));

  // Beku
  eng.spawnItem('beku', { x: 200, y: 280, vx: 0, vy: 0 });
  eng.slashSegment(150, 280, 250, 280);
  assert.equal(eng.state.freezeTimer, FREEZE_DURATION, 'Kelapa Es harus mengaktifkan Beku 4 detik');

  // Ganda 2x
  eng.spawnItem('ganda', { x: 240, y: 280, vx: 0, vy: 0 });
  eng.slashSegment(190, 280, 290, 280);
  assert.equal(eng.state.doubleTimer, DOUBLE_DURATION, 'Nanas Emas harus mengaktifkan Skor 2x selama 6 detik');
  assert.equal(eng.scoreMult(), 2);

  // Uji skor benar-benar dikali 2
  const before = eng.state.score;
  eng.spawnItem('semangka', { x: 260, y: 260, vx: 0, vy: 0 });
  eng.slashSegment(210, 260, 310, 260);
  assert.equal(eng.state.score - before, 18, 'Semangka (9) saat 2x harus bernilai 18');

  // Naga Pelangi -> +30% Demam + gelombang 3 buah bonus
  const feverBefore = eng.state.feverCharge;
  eng.spawnItem('pelangi', { x: 240, y: 260, vx: 0, vy: 0 });
  eng.slashSegment(190, 260, 290, 260);
  assert(eng.state.items.length >= 3, 'Naga Pelangi harus memunculkan gelombang 3 buah bonus');
  assert(eng.state.feverCharge > feverBefore || eng.state.feverTimer > 0, 'Naga Pelangi harus mengisi meteran Demam secara besar');
}

/* ---------- 6b. Regresi: pemicu Demam di tengah slash tidak boleh crash saat bom ikut terhapus ---------- */
{
  const eng = createEngine();
  eng.state.feverCharge = 98;
  eng.spawnItem('bom', { x: 150, y: 280, vx: 0, vy: 0 });
  eng.spawnItem('bom', { x: 200, y: 280, vx: 0, vy: 0 });
  eng.spawnItem('semangka', { x: 280, y: 280, vx: 0, vy: 0 });
  const hits = eng.slashSegment(120, 280, 320, 280);
  assert(hits >= 1, 'Tebasan pemicu Demam dengan bom di layar harus aman tanpa error');
  assert.equal(eng.state.lives, MAX_LIVES, 'Bom yang ditepis oleh Demam tidak boleh mengurangi nyawa');
}

/* ---------- 7. Uji Demam Panen (7 detik, 2x skor, tepis bom, tanpa kehilangan nyawa) ---------- */
{
  const events = [];
  const eng = createEngine((type, data) => events.push({ type, data }));
  eng.spawnItem('bom', { x: 200, y: 260, vx: 0, vy: 0 });
  eng.triggerFever();
  assert.equal(eng.state.feverTimer, FEVER_DURATION, 'Demam Panen harus aktif 7 detik');
  assert.equal(eng.scoreMult(), 2, 'Demam Panen menggandakan poin');
  assert.equal(eng.state.items.some((i) => i.category === 'bomb'), false, 'Bom di layar harus ditepis saat Demam dimulai');
  assert(events.some((e) => e.type === 'bombDeflect'), 'Event bombDeflect harus terkirim');

  // Bom ditebas saat Demam (jika ada) juga aman & tidak kurangi nyawa
  eng.spawnItem('bom', { x: 240, y: 240, vx: 0, vy: 0 });
  eng.slashSegment(200, 240, 280, 240);
  assert.equal(eng.state.lives, MAX_LIVES, 'Menebas bom saat Demam tidak boleh mengurangi nyawa');

  // Buah luput saat Demam tidak mengurangi nyawa
  eng.spawnItem('pepaya', { x: 240, y: H + 60, vx: 0, vy: 200 });
  eng.step(1 / 60);
  assert.equal(eng.state.lives, MAX_LIVES, 'Buah jatuh saat Demam tidak boleh mengurangi nyawa');

  // Simulasikan 5 detik gelombang Demam: pastikan tidak ada bom yang muncul
  for (let i = 0; i < 60 * 5; i++) {
    eng.step(1 / 60);
    assert.equal(eng.state.items.some((it) => it.category === 'bomb'), false, 'Tidak boleh ada bom muncul selama Demam Panen');
  }
}

/* ---------- 8. Uji Bom & Luput Buah -> Game Over ---------- */
{
  const events = [];
  const eng = createEngine((type, data) => events.push({ type, data }));
  eng.spawnItem('bom', { x: 240, y: 300, vx: 0, vy: 0 });
  eng.slashSegment(180, 300, 300, 300);
  assert.equal(eng.state.lives, MAX_LIVES - 1, 'Menebas bom harus mengurangi 1 nyawa');
  assert.equal(eng.state.combo, 0, 'Bom harus memutus kombo');

  // 2 buah biasa jatuh -> nyawa habis -> Game Over
  eng.spawnItem('mangga', { x: 200, y: H + 50, vx: 0, vy: 150 });
  eng.spawnItem('manggis', { x: 260, y: H + 50, vx: 0, vy: 150 });
  eng.step(1 / 60);
  assert.equal(eng.state.lives, 0);
  assert.equal(eng.state.over, true, 'Nyawa 0 harus mengakhiri permainan');
  assert(events.some((e) => e.type === 'over'));
}

/* ---------- 9. Uji Determinisme Math.random() (syarat battle) ---------- */
{
  const runA = loadLogic(makeRng(777)).createEngine();
  const runB = loadLogic(makeRng(777)).createEngine();
  for (let i = 0; i < 60 * 12; i++) {
    runA.step(1 / 60);
    runB.step(1 / 60);
  }
  assert.equal(runA.state.items.length, runB.state.items.length);
  for (let i = 0; i < runA.state.items.length; i++) {
    assert.equal(runA.state.items[i].kind, runB.state.items[i].kind);
    assert.equal(runA.state.items[i].x, runB.state.items[i].x);
    assert.equal(runA.state.items[i].y, runB.state.items[i].y);
  }
}

/* ---------- 10. Uji Skin (cocok dengan config.js, preview, tanpa Math.random) ---------- */
{
  const cfgCtx = { window: {}, location: { pathname: '/games/tebas-buah.html' } };
  cfgCtx.window = cfgCtx;
  vm.runInNewContext(configSrc, cfgCtx);
  const gameCfg = cfgCtx.Supis.allGames.find((g) => g.id === 'tebas-buah');
  assert(gameCfg, 'tebas-buah harus ada di js/config.js');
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
            assert.equal(id, 'tebas-buah');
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

  const pts = [
    { x: 40, y: 200, age: 0.12, maxAge: 0.22 },
    { x: 110, y: 160, age: 0.08, maxAge: 0.22 },
    { x: 190, y: 120, age: 0.04, maxAge: 0.22 },
    { x: 260, y: 90, age: 0.01, maxAge: 0.22 },
  ];
  for (const id of expectedSkins) {
    const ctx = makeMockCtx();
    definedPreview(ctx, 200, 150, id, 1.25);
    assert(ctx._calls.length > 5, 'Preview skin ' + id + ' harus menggambar ke ctx');
    const fx = [];
    definedData[id].spawnSliceFx(fx, 40, 120, 120, -0.5, false);
    assert(fx.length > 0, 'spawnSliceFx skin ' + id + ' harus menghasilkan partikel');
    definedData[id].drawTrail(ctx, pts, 1.25, false, false);
    definedData[id].drawTrail(ctx, pts, 1.25, true, true);
    for (const p of fx) definedData[id].drawFxParticle(ctx, p);
  }
  // Uji preview saat reducedMotion = true
  skinEnv.window.Supis.reducedMotion = true;
  for (const id of expectedSkins) {
    const ctx = makeMockCtx();
    definedPreview(ctx, 160, 120, id, 0);
    assert(ctx._calls.length > 5);
  }
  assert.equal(mathRandCalls, 0, 'Skin hiasan tidak boleh memanggil Math.random()');
}

/* ---------- 11. Uji Scene (js/scenes/tebas-buah.js) ---------- */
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
            assert.equal(id, 'tebas-buah');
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

/* ---------- 12. Uji Integrasi Shell, Suara, Skin Listener, dan Reset onStart ---------- */
{
  const definedSounds = {};
  const docListeners = {};
  let mountedCfg = null;
  let loopUpdate = null;
  let loopRender = null;
  let botFn = null;
  let currentSkinId = 'dasar';
  const hud = {};

  const skinEnv = {
    window: {
      Supis: {
        reducedMotion: false,
        skins: {
          _data: null,
          define(_id, data) {
            this._data = data;
          },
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
  const mockDoc = {
    addEventListener(type, fn) {
      docListeners[type] = docListeners[type] || [];
      docListeners[type].push(fn);
    },
    createElement() {
      return { width: 480, height: 680, getContext: () => makeMockCtx() };
    },
  };

  const fullEnv = {
    document: mockDoc,
    Math: Object.create(Math),
    window: {
      devicePixelRatio: 1,
      matchMedia: () => ({ matches: true }),
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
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
          return {
            stage: {},
            keys: new Set(),
            state: 'playing',
            setHud(k, v) { hud[k] = v; },
            onKey() {},
            loop(u, r) { loopUpdate = u; loopRender = r; },
            bot(fn) { botFn = fn; },
            finish() {},
            ready() { if (cfg.onReady) cfg.onReady(); },
          };
        },
      },
    },
  };
  vm.runInNewContext(gameSrc, fullEnv);

  assert(mountedCfg && mountedCfg.id === 'tebas-buah', 'Game harus memanggil Supis.mount dengan id tebas-buah');
  assert(typeof loopUpdate === 'function' && typeof loopRender === 'function', 'Game harus mendaftarkan shell.loop');
  assert(typeof botFn === 'function', 'Game harus mendaftarkan shell.bot');
  for (const s of ['tebas:slice', 'tebas:combo', 'tebas:durianHit', 'tebas:durianBreak', 'tebas:fever', 'tebas:boom', 'tebas:freeze', 'tebas:double', 'tebas:rainbow']) {
    assert(definedSounds[s], 'Suara ' + s + ' harus terdaftar lewat Supis.sound.define');
  }
  assert(docListeners['supis:skin'] && docListeners['supis:skin'].length > 0, 'Harus mendengarkan event supis:skin');

  // Ganti skin lewat event supis:skin
  currentSkinId = 'mahkota';
  docListeners['supis:skin'].forEach((fn) => fn());

  // Simulasikan bot bermain beberapa detik lalu reset lewat onStart
  const ai = { level: 'medium', skill: 0.65, rand: makeRng(99), press() {}, hold() {} };
  for (let i = 0; i < 60 * 6; i++) {
    botFn(1 / 60, ai);
    loopUpdate(1 / 60);
  }
  loopRender(6.0);
  assert(hud.score > 0, 'Bot harus mampu mencetak skor saat simulasi');

  // Restart lewat onStart -> skor dan nyawa harus kembali bersih
  mountedCfg.onStart({ reason: 'restart', options: {}, level: 1 });
  assert.equal(hud.score, 0, 'onStart harus menyetel ulang skor ke 0');
  assert.equal(hud.lives, MAX_LIVES, 'onStart harus menyetel ulang nyawa ke 3');
  loopRender(6.1);
}

console.log('Tebas Buah OK: logika tebas, kombo, durian 3-hit, spesial, bom, demam panen, determinisme, 4 skin, scene, suara, dan reset lulus.');
