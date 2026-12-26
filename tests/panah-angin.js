/* Jalankan dengan node tests/panah-angin.js.
   Menguji kontrak Supis.mount, 50 level (5 Babak, name & goal unik), 3 kesulitan,
   Fokus Badai (Fever Panah), Target Emas Bonus, Angin Bergelombang, fisika panah
   (gravitasi, angin, pantul gong, lampion ledak, perisai kayu, apel), simulasi menang 50/50 (1..3★)
   & kalah saat panah habis, kontrol pointer & keyboard, 9 cue suara Web Audio, dan 4 skin tanpa Path2D. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeMockCtx(log) {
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
    fillText(text) { record('T', [String(text)]); },
    measureText(text) { return { width: String(text).length * 7 }; },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    setLineDash() {},
  };
}

// 1. Muat config.js dan verifikasi kesesuaian skin & jumlah level
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'panah-angin');
assert(gameCfg, 'Entri panah-angin harus ada di config.js');
assert.equal(gameCfg.levels, 50, 'Jumlah level di config.js harus 50');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['bambu', 'daun', 'petir', 'phoenix']);

// 2. Siapkan harness Supis tanpa Path2D
let config = null;
let keyHandler = null;
let updateFn = null;
let renderFn = null;
let lastFinish = null;
const definedSounds = {};
const playedCues = [];
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();

// Lacak posisi panah dan busur dari pemanggilan drawArrow / drawBow untuk verifikasi fisika
let observedArrows = [];
let observedBow = null;

const shell = {
  state: 'ready',
  level: 1,
  options: { diff: 'normal' },
  keys,
  stage: {},
  onKey(fn) { keyHandler = fn; },
  setHud(id, value) { hud[id] = value; },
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

const renderCtx = makeMockCtx();

const Supis = {
  reducedMotion: false,
  sound: {
    define(map) { Object.assign(definedSounds, map); },
    play(cue) { playedCues.push(cue); },
  },
  skins: {
    define(gameId, data, preview) {
      skinRegistry[gameId] = { data, preview };
    },
    data(gameId) {
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.bambu;
      if (!base) return null;
      return {
        ...base,
        drawBow(ctx, x, y, angle, pull, t, opts) {
          observedBow = { x, y, angle, pull, opts };
          base.drawBow(ctx, x, y, angle, pull, t, opts);
        },
        drawArrow(ctx, x, y, angle, t, opts) {
          observedArrows.push({ x, y, angle });
          base.drawArrow(ctx, x, y, angle, t, opts);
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

const sandbox = { window: { Supis }, document: { addEventListener() {} } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/panah-angin.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/panah-angin.js'), 'utf8'), sandbox);

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['panah-angin'];
assert(skinPack, 'Skin panah-angin harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);
const previewSignatures = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.25);
  assert(ops.length > 25, 'Preview skin ' + id + ' harus menggambar banyak elemen');
  previewSignatures.add(JSON.stringify(ops));

  const s = skinPack.data[id];
  const mctx = makeMockCtx();
  s.drawBow(mctx, 76, 532, -0.5, 0.7, 1.2, { readyArrow: true, splitArmed: true });
  s.drawArrow(mctx, 220, 320, -0.2, 1.2, { len: 38, split: true });
  s.drawTrail(mctx, [{ x: 180, y: 340 }, { x: 200, y: 330 }, { x: 220, y: 320 }], 1.2, { split: true });
  s.drawSpark(mctx, { x: 220, y: 320, size: 5, rot: 0.4, color: '#ffe066', alpha: 0.9 });
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus unik satu sama lain');

// 4. Verifikasi 9 cue suara Web Audio (termasuk Fokus Badai & Target Emas)
const expectedCues = [
  'panah-draw',
  'panah-release',
  'panah-hit',
  'panah-bull',
  'panah-wood',
  'panah-gong',
  'panah-boom',
  'panah-fever',
  'panah-gold',
];
for (const cue of expectedCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi 50 level (`name` & `goal` unik, 5 Babak, Boss di 10/20/30/40/50) & 3 kesulitan
assert.equal(config.campaign.length, 50, 'Harus ada 50 level');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
for (const bossLv of [10, 20, 30, 40, 50]) {
  assert.equal(config.campaign[bossLv - 1].boss, true, 'Level ' + bossLv + ' harus bertanda boss');
}
assert.equal(config.campaign[19].name, 'Ujian Pendekar Angin', 'Level 20 harus bernama Ujian Pendekar Angin');
assert.equal(config.campaign[49].name, 'Mahkota Dewa Angin', 'Level 50 harus bernama Mahkota Dewa Angin');
assert(config.campaign.some((l) => (l.targets || []).some((t) => t.gold)), 'Harus ada Target Emas Bonus di Babak 3–5');
assert(config.campaign.some((l) => l.gustWave), 'Harus ada Angin Bergelombang di Babak 4–5');
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

const diffOption = config.options.find((o) => o.id === 'diff');
assert(diffOption, 'Opsi diff harus ada');
assert.deepEqual(Array.from(diffOption.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

function startRound(level, diffKey) {
  shell.level = level;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  playedCues.length = 0;
  keys.clear();
  config.onStart({ reason: 'start', options: { diff: diffKey }, level });
}

// Cek jumlah panah awal di 3 kesulitan
startRound(1, 'easy');
assert.equal(hud.arrows, 11, 'Lv 1 easy harus 8 + 3 = 11 panah');
assert.equal(hud.level, '1/50');

startRound(1, 'normal');
assert.equal(hud.arrows, 8, 'Lv 1 normal harus 8 panah');

startRound(1, 'hard');
assert.equal(hud.arrows, 7, 'Lv 1 hard harus 8 - 1 = 7 panah');

// Fungsi bantu menembak dengan seret pointer pada sudut & power tertentu
function dragShoot(angle, power) {
  const dist = Math.max(15, Math.min(145, power * 145));
  const sx = 240;
  const sy = 400;
  const ex = sx - Math.cos(angle) * dist;
  const ey = sy - Math.sin(angle) * dist;
  handlers.pointerdown({ x: sx, y: sy, pointerId: 1 });
  handlers.pointermove({ x: ex, y: ey, pointerId: 1 });
  handlers.pointerup({ x: ex, y: ey, pointerId: 1 });
}

function stepFrames(count) {
  for (let i = 0; i < count; i++) {
    updateFn(1 / 60);
    if (lastFinish) break;
  }
}

// Solver balistik presisi untuk membidik titik (tx, ty) dengan gravitasi & angin
function solveShot(tx, ty, windVal, highArc) {
  const GRAVITY = 560;
  const WIND_ACCEL = 22;
  const MIN_SPEED = 360;
  const MAX_SPEED = 940;
  const BOW_X = 76;
  const BOW_Y = 532;
  const ax = windVal * WIND_ACCEL;

  let best = { angle: -0.5, power: 0.7, err: Infinity };
  const tMin = highArc ? 1.45 : 0.28;
  const tMax = highArc ? 1.85 : 1.05;
  for (let t = tMin; t <= tMax; t += 0.02) {
    let sx = BOW_X;
    let sy = BOW_Y;
    let ang = -0.5;
    let spd = 650;
    for (let it = 0; it < 3; it++) {
      const vx = (tx - sx - 0.5 * ax * t * t) / t;
      const vy = (ty - sy - 0.5 * GRAVITY * t * t) / t;
      spd = Math.hypot(vx, vy);
      ang = Math.atan2(vy, vx);
      sx = BOW_X + Math.cos(ang) * 26;
      sy = BOW_Y + Math.sin(ang) * 26;
    }
    if (spd < MIN_SPEED || spd > MAX_SPEED) continue;
    if (ang < -1.42 || ang > 0.36) continue;
    const vx = Math.cos(ang) * spd;
    const vy = Math.sin(ang) * spd;
    const px = sx + vx * t + 0.5 * ax * t * t;
    const py = sy + vy * t + 0.5 * GRAVITY * t * t;
    const err = Math.hypot(px - tx, py - ty);
    if (err < best.err) {
      best = { angle: ang, power: (spd - MIN_SPEED) / (MAX_SPEED - MIN_SPEED), err };
    }
  }
  return best;
}

// 6. Uji Fisika Gravitasi & Angin
function measureArrowAfter(level, diffKey, angle, power, frames) {
  startRound(level, diffKey);
  dragShoot(angle, power);
  stepFrames(frames);
  observedArrows = [];
  renderFn(frames / 60);
  assert(observedArrows.length >= 1, 'Panah harus tergambar saat terbang');
  return observedArrows[observedArrows.length - 1];
}

// Gravitasi: tembak mendatar (angle 0) -> y harus jatuh jauh di bawah BOW_Y (532)
const flatArrow = measureArrowAfter(1, 'normal', 0, 0.7, 25);
assert(flatArrow.y > 532 + 30, 'Gravitasi harus menurunkan lintasan panah, dapat y=' + flatArrow.y);
assert(flatArrow.angle > 0.15, 'Sudut panah harus menukik mengikuti gravitasi');

// Angin: tembakan identik melambung tinggi (tanpa mengenai target) di Lv 5 (angin +3.2) harus meluncur lebih jauh ke kanan dibanding Lv 6 (angin -3.5)
const tailwindArrow = measureArrowAfter(5, 'normal', -1.15, 0.58, 36);
const headwindArrow = measureArrowAfter(6, 'normal', -1.15, 0.58, 36);
assert(
  tailwindArrow.x > headwindArrow.x + 20,
  'Angin dorong harus membawa panah lebih jauh ke kanan (' + tailwindArrow.x + ' vs ' + headwindArrow.x + ')'
);

// 7. Uji Pantulan Gong Perunggu (Lv 13: gong di (345, 180))
startRound(13, 'normal');
const gongShot = solveShot(345, 180, 0, false);
dragShoot(gongShot.angle, gongShot.power);
stepFrames(90);
assert(playedCues.includes('panah-gong'), 'Menembak gong di Lv 13 harus memicu suara panah-gong & pantulan');
assert(hud.score >= 40, 'Pantulan gong harus memberi poin pantulan');

// 8. Uji Lampion Ledak (Lv 10: lampion di (365, 425), 3 sasaran di sekitarnya)
startRound(10, 'normal');
const lanternShot = solveShot(365, 425, -1.5, false);
dragShoot(lanternShot.angle, lanternShot.power);
stepFrames(90);
assert(playedCues.includes('panah-boom'), 'Memanah lampion di Lv 10 harus memicu ledakan panah-boom');
assert(hud.score >= 300, 'Ledakan lampion harus menghancurkan sasaran di sekitarnya dan memberi skor besar');

// 9. Uji Perisai Kayu Penghalang (Lv 9: perisai di x=250, y=470) & Apel Berayun (Lv 7)
startRound(9, 'normal');
const shieldShot = solveShot(250, 470, 1.5, false);
dragShoot(shieldShot.angle, shieldShot.power);
stepFrames(60);
assert(playedCues.includes('panah-wood'), 'Menembak perisai kayu harus memicu suara panah-wood');

startRound(7, 'easy'); // angin 2.0 * 0.5 = 1.0, apel pertama berayun di sekitar (290, 330)
const ap7 = config.campaign[6].apples[0];
const sAp = solveShot(ap7.px, ap7.py + ap7.rope, 1.0, false);
// Prediksi posisi apel saat t terbang (~0.45s) dengan membidik titik tengah ayunan saat apel melintas
for (let attempt = 0; attempt < 3 && !playedCues.includes('panah-bull'); attempt++) {
  dragShoot(sAp.angle, sAp.power);
  stepFrames(35);
}
assert(playedCues.includes('panah-bull'), 'Memanah apel berayun di Lv 7 harus memicu bonus Tepat Jantung (panah-bull)');

// 10. Uji Kondisi Kalah saat panah habis
startRound(1, 'hard');
for (let i = 0; i < 8 && !lastFinish; i++) {
  dragShoot(0.32, 0.25); // Tembak ke tanah dekat pemanah agar meleset
  stepFrames(35);
}
stepFrames(90);
assert.equal(lastFinish?.result, 'lose', 'Harus kalah saat semua panah habis dan sasaran masih tersisa');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0, 'Skor kalah harus integer >= 0');

// 11. Uji Kondisi Menang 3★ (sisa panah >= 3 & minimal 1 Bullseye) di Lv 1
startRound(1, 'normal');
const lv1 = config.campaign[0];
for (const t of lv1.targets) {
  const s = solveShot(t.x, t.y, 0, false);
  dragShoot(s.angle, s.power);
  stepFrames(65);
}
stepFrames(60);
assert.equal(lastFinish?.result, 'win', 'Lv 1 harus menang setelah semua sasaran tertembak');
assert.equal(lastFinish.stars, 3, 'Lv 1 dengan 2 tembakan bullseye (sisa 6 panah) harus mendapat 3 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score > 0, 'Skor menang harus integer > 0');
assert(playedCues.includes('panah-bull'), 'Tembakan tepat pusat harus memicu panah-bull');

// 12. Uji Kondisi Menang 2★ (sisa tepat 2 panah) & 1★ (sisa 1 panah)
startRound(1, 'hard'); // 7 panah awal
// Buang 3 panah ke tanah (sisa 4 panah), lalu tembak 2 sasaran -> sisa 2 panah -> 2★
for (let i = 0; i < 3; i++) {
  dragShoot(0.32, 0.22);
  stepFrames(25);
}
for (const t of lv1.targets) {
  const s = solveShot(t.x, t.y, 0, false);
  dragShoot(s.angle, s.power);
  stepFrames(65);
}
stepFrames(60);
assert.equal(lastFinish?.result, 'win', 'Lv 1 hard harus menang');
assert.equal(lastFinish.stars, 2, 'Menang dengan sisa 2 panah harus mendapat 2 bintang');

startRound(1, 'hard'); // 7 panah awal
// Buang 4 panah ke tanah (sisa 3 panah), lalu tembak 2 sasaran -> sisa 1 panah -> 1★
for (let i = 0; i < 4; i++) {
  dragShoot(0.32, 0.22);
  stepFrames(25);
}
for (const t of lv1.targets) {
  const s = solveShot(t.x, t.y, 0, false);
  dragShoot(s.angle, s.power);
  stepFrames(65);
}
stepFrames(60);
assert.equal(lastFinish?.result, 'win', 'Lv 1 hard sisa 1 panah harus menang');
assert.equal(lastFinish.stars, 1, 'Menang dengan sisa 1 panah harus mendapat 1 bintang');

// 13. Uji Menang pada level Perisai (Lv 9), Lampion (Lv 10), dan Angin (Lv 5)
startRound(5, 'normal');
for (const t of config.campaign[4].targets) {
  const s = solveShot(t.x, t.y, 3.2, false);
  dragShoot(s.angle, s.power);
  stepFrames(75);
}
stepFrames(60);
assert.equal(lastFinish?.result, 'win', 'Lv 5 (angin +3.2) harus bisa dimenangkan');

startRound(9, 'easy'); // Angin 0.5 * 1.5 = 0.75, tembak melambung melewati perisai!
for (const t of config.campaign[8].targets) {
  const s = solveShot(t.x, t.y, 0.75, true);
  dragShoot(s.angle, s.power);
  stepFrames(125);
}
stepFrames(60);
assert.equal(lastFinish?.result, 'win', 'Lv 9 (perisai kayu) harus bisa dimenangkan dengan tembakan melambung');

startRound(10, 'normal');
// Tembak lampion (menghancurkan 3 target bawah) lalu target atas (415, 235)
const l10 = solveShot(365, 425, -1.5, false);
dragShoot(l10.angle, l10.power);
stepFrames(75);
const t10 = solveShot(415, 235, -1.5, false);
dragShoot(t10.angle, t10.power);
stepFrames(75);
stepFrames(60);
assert.equal(lastFinish?.result, 'win', 'Lv 10 (lampion ledak) harus bisa dimenangkan hanya dengan 2 tembakan');
assert(lastFinish.stars >= 2, 'Lv 10 menang cepat harus mendapat minimal 2 bintang');

// 14. Uji Kontrol Keyboard (ArrowUp/Down/Left/Right + Space + KeyE Panah Belah) & Fokus Badai + Bonus Panah
startRound(2, 'normal');
const lv2Fever = config.campaign[1];
const arrowsAtStartLv2 = hud.arrows;
for (const t of lv2Fever.targets) {
  const s = solveShot(t.x, t.y, 0, false);
  dragShoot(s.angle, s.power);
  stepFrames(65);
}
stepFrames(60);
assert.equal(lastFinish?.result, 'win', 'Lv 2 harus menang');
assert(playedCues.includes('panah-fever'), '3 tembakan kena beruntun harus memicu Fokus Badai (panah-fever)');
assert.equal(hud.arrows, arrowsAtStartLv2 - 3 + 1, '3 Bullseye beruntun harus memberi +1 panah ekstra!');

// 15. Uji Simulasi Menang untuk SEMUA 50 level di 3 kesulitan menggunakan simulasi balistik akurat!
const WIND_MULTS = { easy: 0.5, normal: 1.0, hard: 1.4 };

function simulateLevelBallistic(level, diffKey) {
  startRound(level, diffKey);
  const def = config.campaign[level - 1];
  const windMult = WIND_MULTS[diffKey];
  const dt = 1 / 60;
  let simT = 0;

  function windAt(t) {
    let raw = def.wind || 0;
    if (def.gust) {
      const gs = def.gustSpeed || 0.75;
      raw += Math.sin(t * gs) * def.gust;
      if (def.gustWave) raw += Math.sin(t * gs * 2.1 + 1.1) * def.gust * 0.32;
    }
    return raw * windMult;
  }

  function simTrace(angle, power, t0, hitTargets, hitApples, explodedLanterns) {
    const speed = 360 + (940 - 360) * power;
    let x = 76 + Math.cos(angle) * 26;
    let y = 532 + Math.sin(angle) * 26;
    let vx = Math.cos(angle) * speed;
    let vy = Math.sin(angle) * speed;
    let bounces = 0;
    let gongCd = 0;
    const sdt = 1 / 120;
    const hitT = [];
    const hitA = [];
    const hitL = [];
    for (let i = 0; i < 240; i++) {
      const t = t0 + i * sdt;
      const w = windAt(t);
      const px = x;
      const py = y;
      vx += w * 22 * sdt;
      vy += 560 * sdt;
      x += vx * sdt;
      y += vy * sdt;
      if (gongCd > 0) gongCd -= sdt;

      // Gong bounce
      if (gongCd <= 0 && bounces < 3) {
        for (const g of (def.gongs || [])) {
          const half = (g.len || 96) * 0.5;
          const x1 = g.x - Math.cos(g.angle) * half;
          const y1 = g.y - Math.sin(g.angle) * half;
          const x2 = g.x + Math.cos(g.angle) * half;
          const y2 = g.y + Math.sin(g.angle) * half;
          const dx = x2 - x1;
          const dy = y2 - y1;
          const u = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
          const cx = x1 + dx * u;
          const cy = y1 + dy * u;
          if (Math.hypot(x - cx, y - cy) <= 10.5) {
            let nx = -Math.sin(g.angle);
            let ny = Math.cos(g.angle);
            if (vx * nx + vy * ny > 0) { nx = -nx; ny = -ny; }
            const dot = vx * nx + vy * ny;
            vx = (vx - 2 * dot * nx) * 0.94;
            vy = (vy - 2 * dot * ny) * 0.94;
            x = cx + nx * 12;
            y = cy + ny * 12;
            bounces++;
            gongCd = 0.055;
            break;
          }
        }
      }

      // Lanterns
      const lanterns = def.lanterns || [];
      for (let li = 0; li < lanterns.length; li++) {
        if (explodedLanterns.has(li)) continue;
        const l = lanterns[li];
        const lx = l.x + Math.sin(t * 1.8 + (l.phase || 0)) * 5 + w * 0.9;
        const ly = l.y + (l.my ? Math.sin(t * (l.speed || 0) + (l.phase || 0)) * l.my : 0);
        if (Math.hypot(x - lx, y - ly) <= (l.r || 20) + 1) {
          hitL.push(li);
          const blast = l.blast || 110;
          for (let ti = 0; ti < (def.targets || []).length; ti++) {
            if (hitTargets.has(ti)) continue;
            const tg = def.targets[ti];
            const tx = tg.x + (tg.mx ? Math.sin(t * (tg.speed || 0) + (tg.phase || 0)) * tg.mx : 0);
            const ty = tg.y + (tg.my ? Math.sin(t * (tg.speed || 0) + (tg.phase || 0)) * tg.my : 0);
            if (Math.hypot(tx - lx, ty - ly) <= blast + (tg.r || 26)) hitT.push(ti);
          }
          for (let ai = 0; ai < (def.apples || []).length; ai++) {
            if (hitApples.has(ai)) continue;
            const ap = def.apples[ai];
            const theta = Math.sin(t * (ap.speed || 2) + (ap.phase || 0)) * (ap.swing || 0.4) + w * 0.015;
            const ax = ap.px + Math.sin(theta) * (ap.rope || 95);
            const ay = ap.py + Math.cos(theta) * (ap.rope || 95);
            if (Math.hypot(ax - lx, ay - ly) <= blast + 15) hitA.push(ai);
          }
          return { val: hitT.length * 160 + hitA.length * 220 + 20, hitT, hitA, hitL };
        }
      }

      // Apples
      const apples = def.apples || [];
      for (let ai = 0; ai < apples.length; ai++) {
        if (hitApples.has(ai) || hitA.includes(ai)) continue;
        const ap = apples[ai];
        const theta = Math.sin(t * (ap.speed || 2) + (ap.phase || 0)) * (ap.swing || 0.4) + w * 0.015;
        const ax = ap.px + Math.sin(theta) * (ap.rope || 95);
        const ay = ap.py + Math.cos(theta) * (ap.rope || 95);
        if (Math.hypot(x - ax, y - ay) <= 14) hitA.push(ai);
      }

      // Targets
      const targets = def.targets || [];
      for (let ti = 0; ti < targets.length; ti++) {
        const tg = targets[ti];
        const tx = tg.x + (tg.mx ? Math.sin(t * (tg.speed || 0) + (tg.phase || 0)) * tg.mx : 0);
        const ty = tg.y + (tg.my ? Math.sin(t * (tg.speed || 0) + (tg.phase || 0)) * tg.my : 0);
        const r = tg.r || 26;
        let d = Infinity;
        if ((px - tx) * (x - tx) <= 0) d = Math.abs(y - ty);
        else if ((py - ty) * (y - ty) <= 0) d = Math.abs(x - tx);
        if (d <= r - 1) {
          if (!hitTargets.has(ti)) hitT.push(ti);
          return { val: (hitTargets.has(ti) ? 0 : (tg.gold ? 300 : 180) - d * 2) + hitA.length * 220, hitT, hitA, hitL };
        }
      }

      // Shields
      for (const s of (def.shields || [])) {
        const sx = s.x + (s.mx ? Math.sin(t * (s.speed || 0) + (s.phase || 0)) * s.mx : 0);
        const sy = s.y + (s.my ? Math.sin(t * (s.speed || 0) + (s.phase || 0)) * s.my : 0);
        if (Math.abs(x - sx) <= (s.w || 18) * 0.5 + 3 && Math.abs(y - sy) <= (s.h || 140) * 0.5 + 3) {
          return { val: hitA.length * 220, hitT, hitA, hitL };
        }
      }
      if (y >= 626 || x > 575 || x < -95) break;
    }
    return { val: hitA.length * 220, hitT, hitA, hitL };
  }

  const hitTargets = new Set();
  const hitApples = new Set();
  const explodedLanterns = new Set();

  for (let shot = 0; shot < 26 && !lastFinish && hud.arrows > 0; shot++) {
    let best = { val: 0, angle: -0.5, power: 0.7, hitT: [], hitA: [], hitL: [] };
    // Cari sudut & power terbaik secara grid cepat
    for (let ang = -1.38; ang <= 0.24; ang += 0.04) {
      for (let pwr = 0.24; pwr <= 1.0; pwr += 0.06) {
        const res = simTrace(ang, pwr, simT, hitTargets, hitApples, explodedLanterns);
        if (res.val > best.val) best = { ...res, angle: ang, power: pwr };
      }
    }
    // Fine-tune di sekitar kandidat terbaik
    if (best.val > 0) {
      const ba = best.angle;
      const bp = best.power;
      for (let da = -0.035; da <= 0.035; da += 0.008) {
        for (let dp = -0.045; dp <= 0.045; dp += 0.012) {
          const a = Math.max(-1.42, Math.min(0.36, ba + da));
          const p = Math.max(0.18, Math.min(1, bp + dp));
          const res = simTrace(a, p, simT, hitTargets, hitApples, explodedLanterns);
          if (res.val > best.val) best = { ...res, angle: a, power: p };
        }
      }
    }

    if (best.val <= 0) {
      // Jika semua perkiraan target ditandai selesai padahal ronde belum selesai, reset perkiraan & tunggu sebentar
      if (hitTargets.size >= (def.targets || []).length && hitApples.size >= (def.apples || []).length) {
        hitTargets.clear();
        hitApples.clear();
        explodedLanterns.clear();
      }
      for (let f = 0; f < 18 && !lastFinish; f++) { updateFn(dt); simT += dt; }
      continue;
    }

    const scoreBefore = hud.score;
    dragShoot(best.angle, best.power);
    for (let f = 0; f < 120 && !lastFinish; f++) {
      updateFn(dt);
      simT += dt;
    }
    // Hanya tandai kena bila tembakan benar-benar mencetak skor (bukan meleset/terhalang)
    if (hud.score > scoreBefore) {
      for (const ti of best.hitT) hitTargets.add(ti);
      for (const ai of best.hitA) hitApples.add(ai);
      for (const li of best.hitL) explodedLanterns.add(li);
    }
  }
  for (let f = 0; f < 90 && !lastFinish; f++) { updateFn(dt); simT += dt; }
  return lastFinish;
}

const diffsCycle = ['easy', 'normal', 'hard'];
let sawGoldCue = false;
for (let lv = 1; lv <= 50; lv++) {
  const dk = diffsCycle[(lv - 1) % 3];
  const res = simulateLevelBallistic(lv, dk);
  if (playedCues.includes('panah-gold')) sawGoldCue = true;
  assert.equal(res?.result, 'win', 'Level ' + lv + ' (' + dk + ' - ' + config.campaign[lv - 1].name + ') harus bisa dimenangkan, dapat: ' + JSON.stringify(res));
  assert(res.stars >= 1 && res.stars <= 3, 'Level ' + lv + ' bintang harus 1..3');
  assert(Number.isInteger(res.score) && res.score > 0, 'Level ' + lv + ' skor harus integer > 0');
  assert.equal(hud.level, lv + '/50');
}
assert(sawGoldCue, 'Target Emas Bonus (panah-gold) harus terpicu selama pengujian Babak 3–5');

// Uji Keyboard + Panah Belah + Pause/Resume
startRound(1, 'normal');
renderFn(0);
const angleBefore = observedBow.angle;
keys.add('ArrowUp');
keyHandler('ArrowUp', { repeat: false });
stepFrames(12);
keys.delete('ArrowUp');
renderFn(0.2);
assert(observedBow.angle < angleBefore, 'ArrowUp harus menaikkan sudut bidik');

const arrowsBeforeSpace = hud.arrows;
keyHandler('Space', { repeat: false });
assert.equal(hud.arrows, arrowsBeforeSpace - 1, 'Space harus menembakkan 1 panah');
assert(playedCues.includes('panah-release'), 'Menembak harus memicu panah-release');

// Isi Panah Belah dengan 2 Bullseye di Lv 2 (3 sasaran), lalu uji KeyE & tembakan 3 panah kipas
startRound(2, 'normal');
const lv2 = config.campaign[1];
for (let i = 0; i < 2; i++) {
  const s = solveShot(lv2.targets[i].x, lv2.targets[i].y, 0, false);
  dragShoot(s.angle, s.power);
  stepFrames(65);
}
keyHandler('KeyE', { repeat: false });
keyHandler('KeyE', { repeat: false });
const arrowsBeforeSplit = hud.arrows;
keyHandler('Space', { repeat: false });
assert.equal(hud.arrows, arrowsBeforeSplit - 1, 'Panah Belah hanya mengurangi 1 panah');
stepFrames(5);
observedArrows = [];
renderFn(2.5);
assert(observedArrows.length >= 5, 'Panah Belah harus meluncurkan 3 panah kipas sekaligus (total >= 5 panah tergambar)');

// Uji pause / resume
config.onPause();
config.onResume();

console.log('Panah Angin: 50/50 level unik (5 Babak), 3 kesulitan, Fokus Badai + Target Emas + Angin Bergelombang, menang (1-3★) & kalah, 4 skin & 9 suara LULUS!');
