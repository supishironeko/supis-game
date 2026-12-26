/* Jalankan dengan node tests/serbu-bintang.js.
   Menguji kontrak Supis.mount, 50 sektor kosmik (5 Babak, Mini-Bos tiap 5 & Bos Besar di 10/20/30/40/50),
   3 tingkat kesulitan, Mode Overdrive Supernova, 8 upgrade roguelite (termasuk Ledakan Nova & Rudal Pelacak),
   kontrol keyboard & joystick 360°, auto-tembak, sedot XP, naik level & pilih upgrade (Digit1-3 & tap),
   Dash kebal, bertahan & kalahkan Bos sampai menang 50/50 (1..3★), kalah saat HP habis,
   10 Web Audio cues, dan 4 skin animatif tanpa Path2D & tanpa dependensi eksternal. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeMockCtx(log, textLog) {
  const grad = { addColorStop() {} };
  const record = (op, args) => {
    if (log) log.push([op, ...args]);
  };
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
    clip() {},
    beginPath() {},
    closePath() {},
    moveTo(x, y) { record('M', [Math.round(x), Math.round(y)]); },
    lineTo(x, y) { record('L', [Math.round(x), Math.round(y)]); },
    quadraticCurveTo(cx, cy, x, y) { record('Q', [Math.round(x), Math.round(y)]); },
    arc(x, y, r) { record('A', [Math.round(x), Math.round(y), Math.round(r)]); },
    ellipse(x, y, rx, ry) { record('E', [Math.round(x), Math.round(y), Math.round(rx), Math.round(ry)]); },
    rect(x, y, w, h) { record('R', [Math.round(x), Math.round(y), Math.round(w), Math.round(h)]); },
    fillRect(x, y, w, h) { record('FR', [Math.round(x), Math.round(y), Math.round(w), Math.round(h)]); },
    strokeRect() {},
    fill() { record('F', [typeof this.fillStyle === 'string' ? this.fillStyle : 'grad']); },
    stroke() { record('S', [typeof this.strokeStyle === 'string' ? this.strokeStyle : 'grad']); },
    fillText(text) {
      const s = String(text);
      record('T', [s]);
      if (textLog) textLog.push(s);
    },
    measureText(text) { return { width: String(text).length * 7 }; },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    setLineDash() {},
  };
}

// 1. Verifikasi kecocokan dengan config.js
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'serbu-bintang');
assert(gameCfg, 'Entri serbu-bintang harus ada di config.js');
assert.equal(gameCfg.levels, 50, 'config.js harus mencantumkan 50 level');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['perintis', 'samurai', 'listrik', 'kaisar']);

// 2. Siapkan harness Supis (tanpa Path2D)
let config = null;
let keyHandler = null;
let updateFn = null;
let renderFn = null;
let botFn = null;
let lastFinish = null;
const definedSounds = {};
const playedCues = new Set();
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();
let renderedTexts = [];
let observedHero = { x: 240, y: 400, dashing: false };
let observedBullets = 0;
let observedBlades = 0;

const shell = {
  state: 'ready',
  level: 1,
  options: { diff: 'normal' },
  keys,
  stage: {},
  onKey(fn) { keyHandler = fn; },
  setHud(id, value) { hud[id] = value; },
  bot(fn) { botFn = fn; },
  loop(u, r) { updateFn = u; renderFn = r; },
  ready() {
    shell.state = 'ready';
    if (config.onReady) config.onReady();
  },
  finish(result) {
    shell.state = 'over';
    lastFinish = result;
  },
};

const canvas = {
  style: {},
  setPointerCapture() {},
  addEventListener(name, fn) { handlers[name] = fn; },
};

const renderCtx = makeMockCtx(null, renderedTexts);

const Supis = {
  reducedMotion: false,
  bot: true,
  sound: {
    define(map) { Object.assign(definedSounds, map); },
    play(cue) { playedCues.add(cue); },
    buzz() {},
  },
  skins: {
    define(gameId, data, preview) {
      skinRegistry[gameId] = { data, preview };
    },
    data(gameId) {
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.perintis;
      if (!base) return null;
      return {
        ...base,
        drawHero(ctx, x, y, r, aim, move, t, opts) {
          observedHero = { x, y, dashing: Boolean(opts && opts.dashing), invuln: Boolean(opts && opts.invuln) };
          base.drawHero(ctx, x, y, r, aim, move, t, opts);
        },
        drawBullet(ctx, x, y, a, r, t, opts) {
          observedBullets++;
          base.drawBullet(ctx, x, y, a, r, t, opts);
        },
        drawBlade(ctx, x, y, oa, r, t) {
          observedBlades++;
          base.drawBlade(ctx, x, y, oa, r, t);
        },
      };
    },
  },
  mount(def) {
    config = def;
    return shell;
  },
  canvas(parent, w, h) {
    assert.equal(w, 480);
    assert.equal(h, 680);
    return { canvas, ctx: renderCtx, w, h, toLogical: (e) => e };
  },
};

// PRNG deterministik agar simulasi tes 100% stabil di setiap eksekusi
let seed = 20261225;
function seededRandom() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const seededMath = Object.create(Math);
seededMath.random = seededRandom;

const sandbox = { window: { Supis }, document: { addEventListener() {} }, Math: seededMath };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/serbu-bintang.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/serbu-bintang.js'), 'utf8'), sandbox);

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['serbu-bintang'];
assert(skinPack, 'Skin serbu-bintang harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);
const previewSignatures = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.35);
  assert(ops.length > 25, 'Preview skin ' + id + ' harus menggambar banyak elemen');
  previewSignatures.add(JSON.stringify(ops));

  // Uji semua method gambar skin secara langsung
  const s = skinPack.data[id];
  const mctx = makeMockCtx();
  s.drawHero(mctx, 240, 340, 15, 0.5, 0.2, 1.0, { moving: true, dashing: true, invuln: true, recoil: 0.5 });
  s.drawBullet(mctx, 260, 340, 0.5, 5, 1.0);
  s.drawBlade(mctx, 300, 340, 1.2, 12, 1.0);
  s.drawDashGhost(mctx, 220, 340, 15, 0.5, 0.4);
  s.drawSpark(mctx, { x: 250, y: 340, size: 4, rot: 0.7, color: '#ffd86b', alpha: 0.8 });
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus unik');

// 4. Verifikasi 10 suara Web Audio kustom (termasuk Overdrive Supernova & Ledakan Nova)
const requiredCues = [
  'serbu-fire',
  'serbu-hit',
  'serbu-xp',
  'serbu-lvl',
  'serbu-dash',
  'serbu-zap',
  'serbu-hurt',
  'serbu-boss',
  'serbu-overdrive',
  'serbu-nova',
];
for (const cue of requiredCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi 50 sektor (5 Babak, Mini-Bos tiap kelipatan 5, Bos Besar di 10/20/30/40/50), nama & goal unik, 3 kesulitan
assert.equal(config.campaign.length, 50, 'Harus ada 50 sektor');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama sektor harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal sektor harus unik');
for (let lv = 5; lv <= 50; lv += 5) {
  assert((config.campaign[lv - 1].miniBossAt || []).length >= 1, 'Sektor ' + lv + ' harus memiliki Mini-Bos');
}
for (const bossLv of [10, 20, 30, 40, 50]) {
  assert(config.campaign[bossLv - 1].boss, 'Sektor ' + bossLv + ' harus memiliki Bos Besar');
}
assert.equal(config.campaign[49].name, 'Singgasana Supernova', 'Sektor 50 harus bernama Singgasana Supernova');
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

const diffOption = config.options.find((o) => o.id === 'diff');
assert(diffOption, 'Opsi kesulitan diff harus ada');
assert.deepEqual(Array.from(diffOption.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

function startRound(level, diffKey) {
  shell.level = level;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  keys.clear();
  config.onStart({ reason: 'start', options: { diff: diffKey }, level });
}

function renderAndReadTexts(t) {
  renderedTexts.length = 0;
  observedBullets = 0;
  observedBlades = 0;
  renderFn(t || 0);
  return renderedTexts.slice();
}

// 6. Cek HP awal di 3 tingkat kesulitan
for (const [diffKey, expectedHp] of [['easy', 'HP 130/130'], ['normal', 'HP 100/100'], ['hard', 'HP 85/85']]) {
  startRound(1, diffKey);
  const texts = renderAndReadTexts(0);
  assert(texts.includes(expectedHp), 'Kesulitan ' + diffKey + ' harus menampilkan ' + expectedHp);
}

// 7. Uji kontrol gerak keyboard, joystick virtual 360°, dan tombol DASH
startRound(1, 'normal');
renderAndReadTexts(0);
const startX = observedHero.x;
const startY = observedHero.y;

keys.add('KeyD');
keys.add('KeyW');
keyHandler('KeyD', { repeat: false });
for (let i = 0; i < 12; i++) updateFn(1 / 60);
keys.clear();
renderAndReadTexts(0.2);
assert(observedHero.x > startX + 10 && observedHero.y < startY - 10, 'WASD harus menggerakkan mecha diagonal');

// Joystick virtual 360° (seret ke kiri bawah)
const beforeJoyX = observedHero.x;
const beforeJoyY = observedHero.y;
handlers.pointerdown({ x: 160, y: 420, pointerId: 7 });
handlers.pointermove({ x: 120, y: 460, pointerId: 7 });
for (let i = 0; i < 15; i++) updateFn(1 / 60);
handlers.pointerup({ x: 120, y: 460, pointerId: 7 });
renderAndReadTexts(0.45);
assert(observedHero.x < beforeJoyX - 10 && observedHero.y > beforeJoyY + 10, 'Joystick virtual harus menggerakkan mecha 360°');

// Ketuk tombol DASH di pojok kanan bawah
handlers.pointerdown({ x: 420, y: 616, pointerId: 9 });
updateFn(1 / 60);
renderAndReadTexts(0.5);
assert(observedHero.dashing, 'Ketuk tombol DASH harus mengaktifkan Dash kebal');
assert(playedCues.has('serbu-dash'), 'Cue serbu-dash harus terpicu saat Dash');

// 8. Simulasi Kalah (diam saja tanpa menghindar sampai musuh menghabiskan HP Mecha)
startRound(28, 'hard');
for (let f = 0; f < 9000 && !lastFinish; f++) {
  updateFn(1 / 60);
  if (f % 15 === 0) {
    const texts = renderAndReadTexts(f / 60);
    if (texts.some((txt) => txt.startsWith('NAIK KE LV '))) {
      keyHandler('Digit1', { repeat: false });
    }
  }
}
assert.equal(lastFinish?.result, 'lose', 'Mecha yang diam saja harus bisa mencapai kondisi kalah');
assert.equal(lastFinish.stars, 0, 'Kalah harus 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0, 'Skor kalah harus integer >= 0');
assert(playedCues.has('serbu-hurt'), 'Cue serbu-hurt harus terpicu saat terkena serangan');

// 9. Simulasi Menang semua 15 sektor (termasuk naik level, pilih upgrade Digit1-3 & ketuk kartu, Dash Space, & kalahkan Bos!)
let totalUpgradesPicked = 0;
let pickedByKeyboard = 0;
let pickedByTap = 0;
let sawAutoFire = false;
let sawOrbitBlade = false;

const smartAi = {
  level: 'hard',
  skill: 0.95,
  rand: seededRandom,
  hold(code, down) { if (down) keys.add(code); else keys.delete(code); },
  press(code) { keyHandler(code, { repeat: false }); },
};

function simulateWin(level, diffKey) {
  startRound(level, diffKey);
  const dt = 1 / 60;
  let upgradeWait = 0;

  for (let frame = 0; frame < 18000 && !lastFinish; frame++) {
    const t = frame * dt;
    if ((diffKey === 'hard' || level === 50) && botFn) {
      // Gunakan AI penghindar peluru (shell.bot) untuk sektor Huru-Hara & Final Bos agar turut menguji AI tempur!
      botFn(dt, smartAi);
    } else {
      // Gerak kiting oval searah jarum jam mengelilingi arena (menyeret gerombolan di belakang mecha)
      const targetX = 240 + Math.cos(t * 1.65) * 158;
      const targetY = 366 + Math.sin(t * 1.65) * 218;

      const dx = targetX - observedHero.x;
      const dy = targetY - observedHero.y;
      keys.clear();
      if (dx < -8) keys.add('ArrowLeft');
      else if (dx > 8) keys.add('ArrowRight');
      if (dy < -8) keys.add('ArrowUp');
      else if (dy > 8) keys.add('ArrowDown');

      // Dash berkala dengan Space saat cooldown siap (~3.3 detik)
      if (frame > 0 && frame % 205 === 0) {
        keyHandler('Space', { repeat: false });
      }
    }

    updateFn(dt);

    // Cek render tiap 6 frame untuk melacak posisi mecha, peluru, bilah, dan overlay kartu upgrade
    if (frame % 6 === 0) {
      const texts = renderAndReadTexts(t);
      if (observedBullets > 0) sawAutoFire = true;
      if (observedBlades > 0) sawOrbitBlade = true;

      // Deteksi overlay kartu upgrade aktif
      const upgradeActive = texts.some((txt) => txt.startsWith('NAIK KE LV '));
      if (upgradeActive) {
        const hpText = texts.find((txt) => txt.startsWith('HP ')) || 'HP 100/100';
        const hpParts = hpText.slice(3).split('/').map(Number);
        const lowHp = hpParts.length === 2 && hpParts[0] < hpParts[1] * 0.85;

        const cardNames = texts.filter((txt) =>
          txt === 'Meriam Ganda' ||
          txt === 'Pedang Orbit' ||
          txt === 'Rantai Petir' ||
          txt === 'Tembakan Cepat' ||
          txt === 'Ledakan Nova' ||
          txt === 'Rudal Pelacak' ||
          txt === 'Magnet & Laju' ||
          txt === 'Pulih & Perisai'
        );

        let chosenIdx = totalUpgradesPicked % 3;
        if (lowHp && cardNames.indexOf('Pulih & Perisai') >= 0) {
          chosenIdx = cardNames.indexOf('Pulih & Perisai');
        } else if (!playedCues.has('serbu-zap') && cardNames.indexOf('Rantai Petir') >= 0) {
          chosenIdx = cardNames.indexOf('Rantai Petir');
        } else if (!playedCues.has('serbu-nova') && cardNames.indexOf('Ledakan Nova') >= 0) {
          chosenIdx = cardNames.indexOf('Ledakan Nova');
        } else if (!sawOrbitBlade && cardNames.indexOf('Pedang Orbit') >= 0) {
          chosenIdx = cardNames.indexOf('Pedang Orbit');
        } else {
          for (const pref of ['Ledakan Nova', 'Meriam Ganda', 'Rudal Pelacak', 'Rantai Petir', 'Pedang Orbit', 'Tembakan Cepat', 'Magnet & Laju']) {
            const idx = cardNames.indexOf(pref);
            if (idx >= 0) {
              chosenIdx = idx;
              break;
            }
          }
        }

        if (totalUpgradesPicked % 2 === 0) {
          const digitCode = 'Digit' + (chosenIdx + 1);
          assert.equal(keyHandler(digitCode, { repeat: false }), true, digitCode + ' harus memilih kartu upgrade');
          pickedByKeyboard++;
        } else {
          const cardY = 214 + chosenIdx * 118 + 50;
          handlers.pointerdown({ x: 240, y: cardY, pointerId: 3 });
          pickedByTap++;
        }
        totalUpgradesPicked++;
        upgradeWait++;
      }
    }
  }
  return lastFinish;
}

const diffCycle = ['easy', 'normal', 'hard'];
for (let lv = 1; lv <= 50; lv++) {
  // Uji semua 50 sektor di rotasi easy/normal/hard (termasuk Bos Besar 10/20/30/40/50!)
  const diffKey = lv === 50 ? 'normal' : diffCycle[(lv - 1) % 3];
  const res = simulateWin(lv, diffKey);
  assert.equal(res?.result, 'win', 'Sektor ' + lv + ' (' + diffKey + ' - ' + config.campaign[lv - 1].name + ') harus bisa disimulasikan sampai menang');
  assert(res.stars >= 1 && res.stars <= 3, 'Sektor ' + lv + ' bintang harus 1..3, dapat ' + res.stars);
  assert(Number.isInteger(res.score) && res.score > 0, 'Sektor ' + lv + ' skor harus integer > 0, dapat ' + res.score);
  assert.equal(hud.level, lv + '/50');
}

assert(totalUpgradesPicked >= 50, 'Harus banyak naik level & pilih upgrade selama 50 sektor, dapat ' + totalUpgradesPicked);
assert(pickedByKeyboard > 0 && pickedByTap > 0, 'Pilihan upgrade via Digit1-3 dan tap kartu harus keduanya teruji');
assert(sawAutoFire, 'Auto-fire meriam kembar harus menembakkan peluru');
assert(sawOrbitBlade, 'Pedang Orbit harus tergambar saat dipilih');

// Verifikasi seluruh 10 suara kustom (termasuk Overdrive Supernova & Ledakan Nova) benar-benar terpicu selama permainan
for (const cue of requiredCues) {
  assert(playedCues.has(cue), 'Cue suara ' + cue + ' seharusnya terpicu dalam simulasi 50 sektor');
}

// Uji bot AI (shell.bot) berjalan mulus tanpa error
assert.equal(typeof botFn, 'function', 'shell.bot harus mendaftarkan fungsi AI');
startRound(1, 'normal');
const mockAi = {
  level: 'hard',
  skill: 0.9,
  rand: seededRandom,
  hold(code, down) { if (down) keys.add(code); else keys.delete(code); },
  press(code) { keyHandler(code, { repeat: false }); },
};
for (let f = 0; f < 60 && !lastFinish; f++) {
  botFn(1 / 60, mockAi);
  updateFn(1 / 60);
}

// Uji pause / resume
config.onPause();
config.onResume();

console.log(
  'Serbu Bintang: 50/50 sektor tuntas (5 Babak + 5 Bos Besar) di 3 kesulitan (' +
  totalUpgradesPicked +
  ' upgrade dipilih), Overdrive Supernova + Nova + Rudal Pelacak, kondisi kalah terverifikasi, 4 skin & 10 suara lulus!'
);
