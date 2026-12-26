/* Jalankan dengan: node tests/gelembung-sihir.js
   Menguji kontrak Supis.mount, 50 level unik (5 Babak + 5 Boss), keterhubungan hex grid, 3 kesulitan,
   simulasi tembak, pantul dinding, letup 3+, longsor gugus, Demam Alkimia (Elixir Fever), bom, tukar peluru,
   anti-scroll keyboard, AI bot, menang (1..3 bintang), kalah saat peluru habis,
   9 suara Web Audio, dan 4 skin animatif tanpa Path2D atau dependensi eksternal. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeMockCtx(log) {
  const grad = {
    stops: [],
    addColorStop(o, c) { this.stops.push([o, c]); },
  };
  const record = (op, args) => {
    if (log) log.push([op, ...args]);
  };
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    lineDashOffset: 0,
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
    fillText(text) { record('T', [String(text)]); },
    measureText(text) { return { width: String(text).length * 7 }; },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return grad; },
    setLineDash() {},
  };
}

// 1. Verifikasi kesesuaian dengan js/config.js
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'gelembung-sihir');
assert(gameCfg, 'Entri gelembung-sihir harus ada di js/config.js');
assert.equal(gameCfg.levels, 50, 'Config harus mencantumkan 50 level');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['alkimia', 'kupu', 'es', 'surya']);

// 2. Harness Supis tanpa Path2D
let config = null;
let keyHandler = null;
let botFn = null;
let updateFn = null;
let renderFn = null;
let lastFinish = null;
const definedSounds = {};
const playedCues = new Set();
const cueCounts = {};
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();

// Observasi render untuk memverifikasi sudut meriam & warna peluru aktif
let observedAngle = -Math.PI / 2;
let observedShotColor = null;
let observedShotRainbow = false;
let observedProjCount = 0;

// Pelacakan bubble yang tergambar di grid pada setiap render
let observedGridBubbles = [];
let lastGradColor = null;

function makeTrackingRenderCtx() {
  const base = makeMockCtx();
  let lastArc = null;
  return {
    ...base,
    createRadialGradient() {
      const stops = [];
      return {
        addColorStop(offset, color) {
          stops.push([offset, color]);
          if (offset === 0.68 || offset === 0.45) lastGradColor = color;
        },
        _stops: stops,
      };
    },
    arc(x, y, r) {
      lastArc = { x, y, r };
    },
    fill() {
      if (lastArc && Math.abs(lastArc.r - 19) <= 0.5 && lastArc.y < 525 && lastArc.y > 30) {
        observedGridBubbles.push({ x: lastArc.x, y: lastArc.y, color: lastGradColor });
      }
      lastArc = null;
    },
  };
}

const renderCtx = makeTrackingRenderCtx();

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

const Supis = {
  reducedMotion: false,
  bot: true,
  sound: {
    define(map) { Object.assign(definedSounds, map); },
    play(cue) {
      playedCues.add(cue);
      cueCounts[cue] = (cueCounts[cue] || 0) + 1;
    },
  },
  skins: {
    define(gameId, data, preview) {
      skinRegistry[gameId] = { data, preview };
    },
    data(gameId) {
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.alkimia;
      if (!base) return null;
      return {
        ...base,
        drawCannon(ctx, cx, cy, angle, t, opts) {
          observedAngle = angle;
          base.drawCannon(ctx, cx, cy, angle, t, opts);
        },
        drawBubbleGlow(ctx, x, y, r, color, t, opts) {
          if (y > 560) {
            observedShotColor = color;
            observedShotRainbow = !!(opts && opts.rainbow);
          } else {
            observedProjCount++;
          }
          base.drawBubbleGlow(ctx, x, y, r, color, t, opts);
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

// Deterministik PRNG agar simulasi stabil & konsisten setiap kali dijalankan
let seed = 133742;
function seededRandom() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const sandboxMath = Object.create(Math);
sandboxMath.random = seededRandom;

const sandbox = {
  window: { Supis },
  document: { addEventListener() {} },
  Math: sandboxMath,
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/gelembung-sihir.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/gelembung-sihir.js'), 'utf8'), sandbox);

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['gelembung-sihir'];
assert(skinPack, 'Skin gelembung-sihir harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);

const previewSignatures = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.35);
  assert(ops.length > 20, 'Preview skin ' + id + ' harus menggambar elemen yang kaya');
  previewSignatures.add(JSON.stringify(ops));

  // Uji semua method gambar skin tanpa Path2D
  const s = skinPack.data[id];
  const mctx = makeMockCtx();
  s.drawCannon(mctx, 240, 612, -Math.PI / 2 + 0.3, 1.2, { recoil: 0.5, rainbow: false });
  s.drawCannon(mctx, 240, 612, -Math.PI / 2 - 0.2, 1.5, { recoil: 0, rainbow: true });
  s.drawTrail(mctx, [{ x: 240, y: 580 }, { x: 245, y: 550 }, { x: 250, y: 520 }], 20, '#2de38b', 1.2, { rainbow: false });
  s.drawTrail(mctx, [{ x: 240, y: 580 }, { x: 245, y: 550 }, { x: 250, y: 520 }], 20, '#ffe899', 1.2, { rainbow: true });
  s.drawBubbleGlow(mctx, 240, 600, 18, '#ff4d6d', 1.2, { rainbow: false });
  s.drawPopEffect(mctx, { x: 200, y: 200, size: 4, rot: 0.5, color: '#38bdf8', alpha: 0.85, age: 0.2, kind: 'special' });
  s.drawPopEffect(mctx, { x: 210, y: 210, size: 3.5, rot: 0.2, color: '#fbbf24', alpha: 0.7, age: 0.1, kind: 'normal' });
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus unik satu sama lain');

// 4. Verifikasi 9 suara Web Audio custom
const requiredCues = [
  'sihir-shoot',
  'sihir-bounce',
  'sihir-stick',
  'sihir-pop',
  'sihir-drop',
  'sihir-bomb',
  'sihir-swap',
  'sihir-rainbow',
  'sihir-fever',
];
for (const cue of requiredCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus didefinisikan');
}

// 5. Verifikasi 50 level (name & goal unik, 5 Boss), canvas touchAction, dan 3 kesulitan
assert.equal(config.campaign.length, 50, 'Harus ada 50 level');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
assert.equal(config.campaign[0].name, 'Beranda Embun', 'Level 1 harus tetap Beranda Embun');
assert.equal(config.campaign[49].name, 'Mahkota Alkimia Abadi', 'Level 50 harus bernama Mahkota Alkimia Abadi');
for (const bossLv of [10, 20, 30, 40, 50]) {
  assert.equal(config.campaign[bossLv - 1].boss, true, 'Level ' + bossLv + ' harus bertanda boss: true');
}
assert.equal(canvas.style.touchAction, 'none', 'canvas.style.touchAction harus none');

const diffOpt = config.options.find((o) => o.id === 'diff');
assert(diffOpt, 'Opsi diff harus ada');
assert.deepEqual(Array.from(diffOpt.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

function startRound(level, diffKey) {
  shell.level = level;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  keys.clear();
  config.onStart({ reason: 'start', options: { diff: diffKey }, level });
}

function stepFrames(n) {
  for (let i = 0; i < n && !lastFinish; i++) {
    updateFn(1 / 60);
  }
}

function observeScene() {
  observedGridBubbles = [];
  observedProjCount = 0;
  renderFn(0.5);
  return {
    bubbles: observedGridBubbles.slice(),
    shotColor: observedShotColor,
    rainbow: observedShotRainbow,
    inFlight: observedProjCount > 0,
    angle: observedAngle,
  };
}

function shootAt(x, y) {
  handlers.pointerdown({ x, y, button: 0, pointerId: 1, pointerType: 'mouse' });
  handlers.pointerup({ x, y, button: 0, pointerId: 1, pointerType: 'mouse' });
  // Jalankan hingga peluru mendarat & jatuh selesai
  for (let f = 0; f < 220 && !lastFinish; f++) {
    updateFn(1 / 60);
    if (f % 4 === 0) {
      const s = observeScene();
      if (!s.inFlight && f > 12) break;
    }
  }
  stepFrames(40);
}

// Cek perbedaan jumlah peluru di 3 kesulitan
startRound(1, 'normal');
const normalShots = hud.shots;
assert.equal(hud.level, '1/50');
startRound(1, 'easy');
assert.equal(hud.shots, normalShots + 6, 'Kesulitan easy harus menambah +6 peluru');
startRound(1, 'hard');
assert.equal(hud.shots, Math.max(14, normalShots - 4), 'Kesulitan hard harus mengurangi 4 peluru (min 14)');

// 6. Uji kontrol keyboard: anti-scroll return true, putar kiri/kanan + Shift halus + tukar peluru (KeyX, klik kuali, klik kanan)
startRound(1, 'normal');
assert.equal(keyHandler('ArrowLeft', { repeat: false }), true, 'ArrowLeft harus mengembalikan true (anti-scroll)');
assert.equal(keyHandler('ArrowRight', { repeat: false }), true, 'ArrowRight harus mengembalikan true (anti-scroll)');
assert.equal(keyHandler('ArrowDown', { repeat: false }), true, 'ArrowDown harus mengembalikan true (anti-scroll)');
assert.equal(keyHandler('KeyQ', { repeat: false }), false, 'Tombol tak terpakai harus mengembalikan false');
const ang0 = observeScene().angle;
keys.add('ArrowLeft');
stepFrames(12);
keys.delete('ArrowLeft');
const angLeft = observeScene().angle;
assert(angLeft < ang0, 'ArrowLeft harus memutar bidikan ke kiri');

keys.add('KeyD');
keys.add('ShiftLeft');
stepFrames(12);
keys.delete('KeyD');
keys.delete('ShiftLeft');
const angFineRight = observeScene().angle;
assert(angFineRight > angLeft && (angFineRight - angLeft) < (ang0 - angLeft), 'Shift harus memperlambat putaran bidikan agar halus');

const swapBefore = cueCounts['sihir-swap'] || 0;
assert.equal(keyHandler('KeyX', { repeat: false }), true, 'KeyX harus mengembalikan true');
assert.equal(cueCounts['sihir-swap'], swapBefore + 1, 'KeyX harus menukar peluru');
// Klik kanan di canvas
handlers.pointerdown({ x: 240, y: 300, button: 2, pointerId: 1, pointerType: 'mouse' });
assert.equal(cueCounts['sihir-swap'], swapBefore + 2, 'Klik kanan harus menukar peluru');
// Klik area kuali cadangan
handlers.pointerdown({ x: 114, y: 620, button: 0, pointerId: 1, pointerType: 'touch' });
assert.equal(cueCounts['sihir-swap'], swapBefore + 3, 'Ketuk area cadangan harus menukar peluru');

// 6b. Uji AI bot (shell.bot) menembak nyata tanpa error
assert.equal(typeof botFn, 'function', 'shell.bot harus didaftarkan');
startRound(21, 'normal');
const shotsBeforeBot = hud.shots;
const aiMock = { skill: 0.85, level: 'hard', rand: seededRandom };
for (let f = 0; f < 300 && !lastFinish; f++) {
  botFn(1 / 60, aiMock);
  updateFn(1 / 60);
}
assert(hud.shots < shotsBeforeBot || lastFinish, 'AI bot harus membidik dan menembak peluru');

// 7. Uji Pantulan Dinding (tembak miring tajam ke dinding kiri)
startRound(2, 'normal');
const bounceBefore = cueCounts['sihir-bounce'] || 0;
shootAt(26, 510);
assert((cueCounts['sihir-bounce'] || 0) > bounceBefore, 'Tembakan miring ke dinding harus memantul dan memicu sihir-bounce');

// 8. Uji Bom & Ledakan (Lv 7 Tungku Percik)
startRound(7, 'easy');
const bombBefore = cueCounts['sihir-bomb'] || 0;
// Tembak lurus ke celah tengah (x = 240) mengarah ke Gelembung Bom di baris 3
shootAt(240, 140);
assert((cueCounts['sihir-bomb'] || 0) > bombBefore, 'Menyentuh Gelembung Bom di Lv 7 harus memicu sihir-bomb');

// 9. Uji Longsor Gugus (Avalanche) — Lv 4 Jembatan Senja: putus jangkar kiri & kanan (GG dan YY)
startRound(4, 'easy');
const dropBefore = cueCounts['sihir-drop'] || 0;
// Bot tembak warna cocok untuk memicu letupan 3+ dan longsor
function runSmartBot(maxShots) {
  for (let s = 0; s < maxShots && !lastFinish; s++) {
    const sc = observeScene();
    if (sc.bubbles.length === 0) break;

    // Cari gelembung yang warnanya cocok dengan peluru aktif (atau paling atas jika pelangi)
    let matches = sc.rainbow
      ? sc.bubbles
      : sc.bubbles.filter((b) => b.color === sc.shotColor);

    if (matches.length === 0) {
      // Coba tukar peluru
      keyHandler('KeyX', { repeat: false });
      const sc2 = observeScene();
      matches = sc2.rainbow ? sc2.bubbles : sc2.bubbles.filter((b) => b.color === sc2.shotColor);
    }

    // Prioritaskan target paling bawah di antara kecocokan agar garis tembak bebas halangan,
    // atau cek mana yang punya garis pandang paling bersih dari kuali!
    const pool = matches.length > 0 ? matches : sc.bubbles;
    let bestTarget = null;
    let bestScore = -Infinity;

    for (const b of pool) {
      const dx = b.x - 240;
      const dy = b.y - 612;
      const dist = Math.hypot(dx, dy);
      const ux = dx / dist;
      const uy = dy / dist;
      // Cek apakah ada gelembung lain yang menghalangi jalur lurus
      let blocked = false;
      for (const other of sc.bubbles) {
        if (other === b) continue;
        const ox = other.x - 240;
        const oy = other.y - 612;
        const proj = ox * ux + oy * uy;
        if (proj > 20 && proj < dist - 22) {
          const perp = Math.abs(ox * -uy + oy * ux);
          if (perp < 34) {
            blocked = true;
            break;
          }
        }
      }
      // Skor prioritas: tidak terhalang, lebih dekat ke puncak (memicu longsor!), dan ada teman sewarna di dekatnya
      const sameNearby = pool.filter((o) => o !== b && Math.hypot(o.x - b.x, o.y - b.y) < 46).length;
      const val = (blocked ? -500 : 200) + sameNearby * 70 - b.y * 0.25;
      if (val > bestScore) {
        bestScore = val;
        bestTarget = b;
      }
    }

    if (bestTarget) {
      // Jika terhalang, coba bidik lewat pantulan dinding terdekat
      if (bestScore < 0) {
        const mirrorX = bestTarget.x < 240 ? (40 - (bestTarget.x - 40)) : (440 + (440 - bestTarget.x));
        // Arahkan ke dinding pada sudut pantul menuju target
        const tWall = bestTarget.x < 240
          ? (40 - 240) / (mirrorX - 240)
          : (440 - 240) / (mirrorX - 240);
        const wallY = 612 + (bestTarget.y - 612) * tWall;
        shootAt(bestTarget.x < 240 ? 40 : 440, Math.min(520, Math.max(80, wallY)));
      } else {
        shootAt(bestTarget.x, bestTarget.y);
      }
    }
  }
  stepFrames(120);
}

runSmartBot(32);
assert((cueCounts['sihir-pop'] || 0) > 0, 'Simulasi harus memicu letupan 3+ (sihir-pop)');
assert((cueCounts['sihir-drop'] || 0) > dropBefore, 'Simulasi Lv 4 harus memicu longsor gugus (sihir-drop)');

// 10. Verifikasi Menang (result === 'win', stars 1..3, score integer > 0) pada beberapa level bervariasi termasuk Babak 3–5
const winTestLevels = [
  [1, 'easy'],
  [2, 'normal'],
  [3, 'easy'],
  [7, 'easy'],
  [11, 'easy'],
  [16, 'easy'],
  [21, 'easy'],
  [22, 'easy'],
];
let wonCount = 0;
for (const [lv, d] of winTestLevels) {
  startRound(lv, d);
  runSmartBot(hud.shots + 2);
  if (lastFinish && lastFinish.result === 'win') {
    wonCount++;
    assert(lastFinish.stars >= 1 && lastFinish.stars <= 3, 'Bintang menang harus 1..3 pada Lv ' + lv);
    assert(Number.isInteger(lastFinish.score) && lastFinish.score > 0, 'Skor menang harus integer > 0 pada Lv ' + lv);
  }
}
assert(wonCount >= 5, 'Bot simulasi harus memenangkan minimal 5 level uji (menang: ' + wonCount + ')');
assert((cueCounts['sihir-fever'] || 0) > 0, 'Demam Alkimia (sihir-fever) harus terpicu selama rangkaian simulasi');

// 11. Verifikasi Kondisi Kalah saat peluru habis (result === 'lose', stars === 0, score integer >= 0)
startRound(15, 'hard');
const totalHardShots = hud.shots;
assert(totalHardShots >= 14, 'Peluru hard minimal 14');
// Tembak bolak-balik ke sudut jauh agar meleset/menempel sampai peluru habis atau menyentuh garis bahaya
for (let i = 0; i < totalHardShots + 3 && !lastFinish; i++) {
  const aimX = i % 2 === 0 ? 40 : 440;
  shootAt(aimX, 420);
}
assert.equal(lastFinish?.result, 'lose', 'Kehabisan peluru atau melewati batas bahaya harus menghasilkan lose');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0, 'Skor kalah harus integer >= 0');

// 12. Verifikasi pause & resume callbacks aman, keterhubungan hex grid, serta render semua 50 level tanpa error
config.onPause();
config.onResume();

function verifyAnchoredMap(map, lvNum) {
  const rows = map.length;
  const g = [];
  for (let r = 0; r < rows; r++) {
    const line = map[r].replace(/\s+/g, '');
    const maxCols = (r & 1) === 1 ? 10 : 11;
    const rowArr = new Array(maxCols).fill(false);
    for (let c = 0; c < line.length && c < maxCols; c++) {
      if (line[c] !== '.') rowArr[c] = true;
    }
    g.push(rowArr);
  }
  const visited = new Set();
  const q = [];
  for (let c = 0; c < g[0].length; c++) {
    if (g[0][c]) {
      visited.add('0,' + c);
      q.push([0, c]);
    }
  }
  while (q.length) {
    const [r, c] = q.shift();
    const odd = (r & 1) === 1;
    const nbs = [
      [r, c - 1], [r, c + 1],
      [r - 1, odd ? c : c - 1], [r - 1, odd ? c + 1 : c],
      [r + 1, odd ? c : c - 1], [r + 1, odd ? c + 1 : c],
    ];
    for (const [nr, nc] of nbs) {
      if (nr >= 0 && nr < rows && nc >= 0 && nc < g[nr].length && g[nr][nc]) {
        const k = nr + ',' + nc;
        if (!visited.has(k)) {
          visited.add(k);
          q.push([nr, nc]);
        }
      }
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < g[r].length; c++) {
      if (g[r][c]) {
        assert(visited.has(r + ',' + c), 'Level ' + lvNum + ' punya gelembung melayang tak terjangkar di (' + r + ',' + c + ')');
      }
    }
  }
}

for (let i = 0; i < config.campaign.length; i++) {
  const lv = config.campaign[i];
  assert(lv.map.length >= 4 && lv.map.length <= 7, 'Level ' + (i + 1) + ' harus punya 4..7 baris peta');
  const clearable = lv.map.join('').replace(/[\.\s#]/g, '').length;
  assert(clearable > 0, 'Level ' + (i + 1) + ' harus punya target yang bisa dibersihkan');
  verifyAnchoredMap(lv.map, i + 1);
  if (i >= 15 && i <= 19) {
    assert(lv.map.join('').includes('*'), 'Level ' + (i + 1) + ' (Lv 16-20) harus memiliki Bintang Inti (*)');
  }
  startRound(i + 1, ['easy', 'normal', 'hard'][i % 3]);
  assert.equal(hud.level, (i + 1) + '/50');
  renderFn(0.25 * i);
}

// 13. Verifikasi seluruh 9 cue suara custom benar-benar terpicu selama rangkaian simulasi
for (const cue of requiredCues) {
  assert(playedCues.has(cue), 'Cue suara ' + cue + ' seharusnya terpicu selama pengujian');
}

console.log(
  'Gelembung Sihir: 50 level unik (5 Babak + 5 Boss) terjangkar valid, 3 kesulitan, 4 skin tanpa Path2D, semua 9 suara Web Audio terpicu, ' +
  'pantul/letup/longsor/Demam Alkimia/bom/tukar/pelangi, AI bot, menang (' + wonCount + '/' + winTestLevels.length + ' uji bot), dan kalah terverifikasi!'
);
