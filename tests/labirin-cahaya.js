/* Jalankan dengan node tests/labirin-cahaya.js.
   Menguji kontrak Supis.mount, 50 level dalam 5 Babak (+5 Boss) dengan
   BFS keterjangkauan 100% di 50/50 labirin, Demam Neon (Light Rush Fever 2× &
   cooldown Dash cepat), 3 kesulitan, gerak + turn buffering + Phase Dash +
   Lentera Super + menang/kalah, AI bot, 8 Web Audio cues, dan 4 skin animatif tanpa Path2D. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeMockCtx(log, onOp, onText) {
  const grad = { addColorStop() {} };
  const txStack = [];
  let tx = 0;
  let ty = 0;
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
    save() { txStack.push([tx, ty]); },
    restore() { const prev = txStack.pop(); if (prev) { tx = prev[0]; ty = prev[1]; } },
    translate(x, y) { tx += x || 0; ty += y || 0; },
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
    fill() {
      const style = typeof this.fillStyle === 'string' ? this.fillStyle : 'grad';
      record('F', [style]);
      if (onOp) onOp('fill', style, tx, ty);
    },
    stroke() {
      const style = typeof this.strokeStyle === 'string' ? this.strokeStyle : 'grad';
      record('S', [style]);
      if (onOp) onOp('stroke', style, tx, ty);
    },
    fillText(text) {
      const str = String(text);
      record('T', [str]);
      if (onText) onText(str);
    },
    measureText(text) { return { width: String(text).length * 7 }; },
    createLinearGradient() { return grad; },
    createRadialGradient() { return grad; },
    setLineDash() {},
  };
}

// 1. Muat config.js dan cek kecocokan entri labirin-cahaya
const cfgCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/config.js'), 'utf8'), cfgCtx);
const gameCfg = cfgCtx.window.Supis.games.find((g) => g.id === 'labirin-cahaya');
assert(gameCfg, 'Entri labirin-cahaya harus ada di config.js');
assert.equal(gameCfg.levels, 50, 'config.js harus mendaftarkan 50 level');
const expectedSkinIds = Array.from(gameCfg.skins.map((s) => s.id));
assert.deepEqual(expectedSkinIds, ['lentera', 'api', 'prisma', 'naga']);

// 2. Siapkan harness Supis (tanpa Path2D)
let config = null;
let keyHandler = null;
let updateFn = null;
let renderFn = null;
let botFn = null;
let lastFinish = null;
let definedSounds = {};
const playedCues = new Set();
const skinRegistry = {};
const hud = {};
const handlers = {};
const keys = new Set();
const seenTexts = new Set();

let observedPlayer = { x: 0, y: 0, dash: false, super: false, fever: false };
let observedFeverSeen = false;
let observedGhosts = [];
let observedLaserClosed = false;
const GHOST_COLORS = new Set(['#ff4d6d', '#e056fd', '#00d2ff', '#ff9f1c', '#256bff', '#e8f4ff']);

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

const renderCtx = makeMockCtx(null, (op, style, tx, ty) => {
  if (op === 'fill' && GHOST_COLORS.has(style) && ty >= 35 && ty <= 550) {
    observedGhosts.push({ x: tx, y: ty, fright: style === '#256bff' || style === '#e8f4ff' });
  }
  if (op === 'stroke' && style === '#ff4d6d' && ty >= 35 && ty <= 550) {
    observedLaserClosed = true;
  }
}, (text) => {
  seenTexts.add(text);
});

const Supis = {
  reducedMotion: false,
  bot: true,
  formatNumber(n) { return String(n); },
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
      const base = skinRegistry[gameId] && skinRegistry[gameId].data.lentera;
      if (!base) return null;
      return {
        ...base,
        drawPlayer(ctx, x, y, r, dx, dy, t, opts) {
          const fever = Boolean(opts && opts.fever);
          if (fever) observedFeverSeen = true;
          observedPlayer = { x, y, dx, dy, dash: Boolean(opts && opts.dash), super: Boolean(opts && opts.super), fever };
          base.drawPlayer(ctx, x, y, r, dx, dy, t, opts);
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
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/skins/labirin-cahaya.js'), 'utf8'), sandbox);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/games/labirin-cahaya.js'), 'utf8'), sandbox);

// 3. Verifikasi 4 skin & preview() tanpa Path2D
const skinPack = skinRegistry['labirin-cahaya'];
assert(skinPack, 'Skin labirin-cahaya harus terdaftar');
assert.deepEqual(Array.from(Object.keys(skinPack.data)), expectedSkinIds);
const previewSignatures = new Set();
for (const id of expectedSkinIds) {
  const ops = [];
  const ctx = makeMockCtx(ops);
  skinPack.preview(ctx, 220, 140, id, 1.35);
  assert(ops.length > 25, 'Preview skin ' + id + ' harus menggambar elemen yang kaya');
  previewSignatures.add(JSON.stringify(ops));
}
assert.equal(previewSignatures.size, 4, 'Keempat preview skin harus berbeda satu sama lain');

for (const id of expectedSkinIds) {
  const s = skinPack.data[id];
  const ctx = makeMockCtx();
  s.drawTrail(ctx, [{ x: 100, y: 100 }, { x: 112, y: 100 }, { x: 124, y: 100 }], 11.5, 1.2, { dash: true });
  s.drawPlayer(ctx, 124, 100, 11.5, 1, 0, 1.2, { dash: true, super: true, chomp: 0.5 });
  s.drawPlayer(ctx, 124, 100, 11.5, 0, -1, 1.5, { dash: false, super: false, invuln: true });
  s.drawSpark(ctx, { x: 124, y: 100, size: 4, rot: 0.4, color: '#ffffff', alpha: 0.9 });
}

// 4. Verifikasi 8 Web Audio cues
const requiredCues = [
  'labirin-dot', 'labirin-super', 'labirin-eat',
  'labirin-dash', 'labirin-warp', 'labirin-hurt', 'labirin-relic', 'labirin-fever',
];
for (const cue of requiredCues) {
  assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, 'Cue suara ' + cue + ' harus terdefinisi');
}

// 5. Verifikasi 50 level: 5 Babak, 5 Boss, name & goal unik, dimensi 15x17, BFS keterjangkauan 100%
assert.equal(config.campaign.length, 50, 'Harus ada tepat 50 level');
assert.equal(new Set(config.campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(config.campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
assert.equal(config.campaign[0].name, 'Taman Kunang-Kunang', 'Level 1 harus tetap Taman Kunang-Kunang');
assert.equal(config.campaign[49].name, 'Takhta Cahaya Abadi', 'Level 50 harus bernama Takhta Cahaya Abadi');
assert.equal(canvas.style.touchAction, 'none', 'touchAction canvas harus none');

const diffOption = config.options.find((o) => o.id === 'diff');
assert(diffOption, 'Opsi kesulitan diff harus ada');
assert.deepEqual(Array.from(diffOption.choices.map((c) => c.value)), ['easy', 'normal', 'hard']);

const COLS = 15;
const ROWS = 17;
const MAP_X = 15;
const MAP_Y = 38;
const CELL = 30;

for (let i = 0; i < config.campaign.length; i++) {
  const lv = config.campaign[i];
  const expectedAct = Math.floor(i / 10) + 1;
  assert.equal(lv.act, expectedAct, 'Level ' + (i + 1) + ' harus di Babak ' + expectedAct);
  assert.equal(Boolean(lv.boss), (i + 1) % 10 === 0, 'Level ' + (i + 1) + ' status boss tidak sesuai');

  assert.equal(lv.map.length, ROWS, 'Level ' + (i + 1) + ' harus punya ' + ROWS + ' baris');
  let pCount = 0;
  let gCount = 0;
  let dotCount = 0;
  let superCount = 0;
  let start = null;
  const warpRows = new Set();

  for (let r = 0; r < ROWS; r++) {
    assert.equal(lv.map[r].length, COLS, 'Level ' + (i + 1) + ' baris ' + r + ' harus ' + COLS + ' kolom');
    if (lv.map[r][0] === 'W' || lv.map[r][COLS - 1] === 'W') {
      assert.equal(lv.map[r][0], 'W', 'Level ' + (i + 1) + ' baris ' + r + ' warp harus berpasangan kiri & kanan');
      assert.equal(lv.map[r][COLS - 1], 'W', 'Level ' + (i + 1) + ' baris ' + r + ' warp harus berpasangan kiri & kanan');
    }
    for (let c = 0; c < COLS; c++) {
      const ch = lv.map[r][c];
      if (ch === 'P') { pCount++; start = { c, r }; }
      if (ch === 'G') gCount++;
      if (ch === '.' || ch === 'R') dotCount++;
      if (ch === 'o') superCount++;
      if (ch === 'W') warpRows.add(r);
    }
  }

  assert.equal(pCount, 1, 'Level ' + (i + 1) + ' harus punya tepat 1 titik awal P');
  assert(gCount >= 2, 'Level ' + (i + 1) + ' harus punya minimal 2 titik penjaga G');
  assert(dotCount >= 40, 'Level ' + (i + 1) + ' (' + lv.name + ') harus punya >= 40 butir cahaya, dapat ' + dotCount);
  assert(superCount >= 4, 'Level ' + (i + 1) + ' harus punya minimal 4 Lentera Super');

  // BFS dari titik awal P untuk memastikan 100% sel non-dinding dapat dijangkau
  const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const queue = [start];
  visited[start.r][start.c] = true;
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      let nc = cur.c + dc;
      const nr = cur.r + dr;
      if (nr < 0 || nr >= ROWS) continue;
      if (nc < 0 || nc >= COLS) {
        if (warpRows.has(nr)) {
          nc = nc < 0 ? COLS - 1 : 0;
        } else {
          continue;
        }
      }
      if (visited[nr][nc] || lv.map[nr][nc] === '#') continue;
      visited[nr][nc] = true;
      queue.push({ c: nc, r: nr });
    }
  }

  let unreachable = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = lv.map[r][c];
      if (ch !== '#' && !visited[r][c]) {
        unreachable++;
      }
    }
  }
  assert.equal(unreachable, 0, 'Level ' + (i + 1) + ' (' + lv.name + ') tidak boleh punya sel jalan/butir yang terperangkap (BFS)');
}

function startRound(level, diffKey) {
  shell.level = level;
  shell.options.diff = diffKey;
  shell.state = 'playing';
  lastFinish = null;
  keys.clear();
  config.onStart({ reason: 'start', options: { diff: diffKey }, level });
}

// 6. Uji 3 tingkat kesulitan (nyawa awal & label HUD)
startRound(1, 'easy');
assert.equal(hud.lives, 4, 'Kesulitan easy harus mulai dengan 4 nyawa');
assert.equal(hud.level, '1/50');

startRound(1, 'normal');
assert.equal(hud.lives, 3, 'Kesulitan normal harus mulai dengan 3 nyawa');

startRound(1, 'hard');
assert.equal(hud.lives, 2, 'Kesulitan hard harus mulai dengan 2 nyawa');

// 7. Uji kontrol Keyboard, Swipe, D-Pad & Phase Dash
startRound(1, 'normal');
for (let i = 0; i < 20; i++) updateFn(1 / 60);
renderFn(0.3);
const startX = observedPlayer.x;

keyHandler('ArrowRight', { repeat: false });
for (let i = 0; i < 18; i++) updateFn(1 / 60);
renderFn(0.6);
assert(observedPlayer.x > startX + 10, 'ArrowRight harus menggerakkan Roh Lentera ke kanan');

keyHandler('Space', { repeat: false });
updateFn(1 / 60);
renderFn(0.62);
assert(observedPlayer.dash, 'Space harus mengaktifkan Phase Dash');
assert(playedCues.has('labirin-dash'), 'Phase Dash harus memutar cue labirin-dash');

const beforeSwipeX = observedPlayer.x;
handlers.pointerdown({ x: 240, y: 260, pointerId: 1 });
handlers.pointermove({ x: 200, y: 260, pointerId: 1 });
handlers.pointerup({ x: 200, y: 260, pointerId: 1 });
for (let i = 0; i < 18; i++) updateFn(1 / 60);
renderFn(0.95);
assert(observedPlayer.x < beforeSwipeX - 5, 'Swipe ke kiri harus membalik arah Roh Lentera ke kiri');

handlers.pointerdown({ x: 170, y: 614, pointerId: 2 });
handlers.pointerup({ x: 170, y: 614, pointerId: 2 });
for (let i = 0; i < 20; i++) updateFn(1 / 60);
renderFn(1.3);
assert(observedPlayer.dx === 1, 'Ketuk tombol D-Pad kanan harus mengarahkan ke kanan');

// 8. Simulasi Kalah saat nyawa habis
startRound(1, 'hard');
for (let f = 0; f < 4000 && !lastFinish; f++) {
  if (f % 30 === 0) keyHandler('ArrowUp', { repeat: false });
  if (f % 60 === 15) keyHandler('ArrowLeft', { repeat: false });
  updateFn(1 / 60);
}
assert.equal(lastFinish?.result, 'lose', 'Harus mencapai kondisi kalah saat nyawa habis');
assert.equal(lastFinish.stars, 0, 'Kalah harus mendapat 0 bintang');
assert(Number.isInteger(lastFinish.score) && lastFinish.score >= 0, 'Skor kalah harus integer >= 0');
assert(playedCues.has('labirin-hurt'), 'Terkena penjaga harus memutar labirin-hurt');

// 9. Simulasi Menang dengan Bot BFS sadar-penjaga di perwakilan seluruh 5 Babak & 3 Kesulitan
function makeBotWin(levelNum, diffKey) {
  startRound(levelNum, diffKey);
  const lv = config.campaign[levelNum - 1];
  const warpRows = new Set();
  const remaining = new Set();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const ch = lv.map[r][c];
      if (ch === 'W') warpRows.add(r);
      if (ch === '.' || ch === 'o' || ch === 'R') remaining.add(c + ',' + r);
    }
  }

  function dangerAt(c, r, dangers, radius) {
    for (const d of dangers) {
      if (Math.abs(d.c - c) + Math.abs(d.r - r) <= radius) return true;
    }
    return false;
  }

  function bfsNextStep(sc, sr, dangers, huntTargets, superTargets, ignoreDanger) {
    const dirs = [
      { dc: 0, dr: -1, key: 'ArrowUp' },
      { dc: 0, dr: 1, key: 'ArrowDown' },
      { dc: -1, dr: 0, key: 'ArrowLeft' },
      { dc: 1, dr: 0, key: 'ArrowRight' },
    ];

    function runSearch(dangerRad, targetSet) {
      if (targetSet.size === 0) return null;
      const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
      const queue = [{ c: sc, r: sr, firstKey: null }];
      visited[sr][sc] = true;
      let head = 0;
      while (head < queue.length) {
        const cur = queue[head++];
        if (cur.firstKey && targetSet.has(cur.c + ',' + cur.r)) {
          return cur.firstKey;
        }
        for (const d of dirs) {
          let nc = cur.c + d.dc;
          const nr = cur.r + d.dr;
          if (nr < 0 || nr >= ROWS) continue;
          if (nc < 0 || nc >= COLS) {
            if (warpRows.has(nr)) nc = nc < 0 ? COLS - 1 : 0;
            else continue;
          }
          if (visited[nr][nc] || lv.map[nr][nc] === '#') continue;
          if (!ignoreDanger && observedLaserClosed && lv.map[nr][nc] === 'L') continue;
          if (dangerRad > 0 && dangerAt(nc, nr, dangers, dangerRad)) continue;
          visited[nr][nc] = true;
          queue.push({ c: nc, r: nr, firstKey: cur.firstKey || d.key });
        }
      }
      return null;
    }

    if (huntTargets.size > 0) {
      const hunt = runSearch(0, huntTargets);
      if (hunt) return hunt;
    }
    if (ignoreDanger) {
      return runSearch(0, remaining);
    }
    const toSuper = runSearch(2, superTargets);
    if (toSuper && dangers.length >= 2) return toSuper;

    const safe4 = runSearch(4, remaining);
    if (safe4) return safe4;
    const safe3 = runSearch(3, remaining);
    if (safe3) return safe3;
    const safe2 = runSearch(2, remaining);
    if (safe2) return safe2;
    const safe1 = runSearch(1, remaining);
    if (safe1) return safe1;

    let bestKey = null;
    let bestScore = -1e9;
    for (const d of dirs) {
      let nc = sc + d.dc;
      const nr = sr + d.dr;
      if (nr < 0 || nr >= ROWS) continue;
      if (nc < 0 || nc >= COLS) {
        if (warpRows.has(nr)) nc = nc < 0 ? COLS - 1 : 0;
        else continue;
      }
      if (lv.map[nr][nc] === '#') continue;
      if (observedLaserClosed && lv.map[nr][nc] === 'L') continue;
      let minD = 99;
      for (const g of dangers) {
        const dd = Math.abs(nc - g.c) + Math.abs(nr - g.r);
        if (dd < minD) minD = dd;
      }
      let exits = 0;
      for (const d2 of dirs) {
        let n2c = nc + d2.dc;
        const n2r = nr + d2.dr;
        if (n2r >= 0 && n2r < ROWS) {
          if (n2c < 0 || n2c >= COLS) { if (warpRows.has(n2r)) exits++; }
          else if (lv.map[n2r][n2c] !== '#') exits++;
        }
      }
      const scVal = minD * 3 + exits * 1.2 + (remaining.has(nc + ',' + nr) ? 0.5 : 0);
      if (scVal > bestScore) {
        bestScore = scVal;
        bestKey = d.key;
      }
    }
    return bestKey || runSearch(0, remaining);
  }

  const superRemaining = new Set();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (lv.map[r][c] === 'o') superRemaining.add(c + ',' + r);
    }
  }

  for (let f = 0; f < 45000 && !lastFinish; f++) {
    observedGhosts = [];
    observedLaserClosed = false;
    renderFn(f / 60);
    const pc = Math.max(0, Math.min(COLS - 1, Math.floor((observedPlayer.x - MAP_X) / CELL)));
    const pr = Math.max(0, Math.min(ROWS - 1, Math.floor((observedPlayer.y - MAP_Y) / CELL)));
    const pxCenter = MAP_X + (pc + 0.5) * CELL;
    const pyCenter = MAP_Y + (pr + 0.5) * CELL;
    if (Math.hypot(observedPlayer.x - pxCenter, observedPlayer.y - pyCenter) < CELL * 0.40) {
      remaining.delete(pc + ',' + pr);
      superRemaining.delete(pc + ',' + pr);
    }

    if (f % 2 === 0) {
      const dangers = [];
      const huntTargets = new Set();
      let closestDanger = 99;
      for (const g of observedGhosts) {
        const gc = Math.max(0, Math.min(COLS - 1, Math.floor((g.x - MAP_X) / CELL)));
        const gr = Math.max(0, Math.min(ROWS - 1, Math.floor((g.y - MAP_Y) / CELL)));
        const dd = Math.hypot(gc - pc, gr - pr);
        if (g.fright) {
          if (dd <= 5) huntTargets.add(gc + ',' + gr);
        } else {
          dangers.push({ c: gc, r: gr });
          if (dd < closestDanger) closestDanger = dd;
        }
      }

      if (closestDanger <= 2.1) {
        keyHandler('Space', { repeat: false });
      }
      const nextKey = bfsNextStep(pc, pr, dangers, huntTargets, superRemaining, observedPlayer.dash);
      if (nextKey) keyHandler(nextKey, { repeat: false });
    }
    updateFn(1 / 60);
  }
  return lastFinish;
}

const sampleRuns = [
  [1, 'easy'],
  [2, 'hard'],
  [10, 'normal'],
  [20, 'easy'],
  [25, 'normal'],
  [30, 'normal'],
  [40, 'easy'],
  [50, 'easy'],
];

for (const [lvNum, diffKey] of sampleRuns) {
  const res = makeBotWin(lvNum, diffKey);
  assert.equal(res?.result, 'win', 'Simulasi Level ' + lvNum + ' (' + diffKey + ') harus mencapai menang');
  assert(res.stars >= 1 && res.stars <= 3, 'Level ' + lvNum + ' bintang harus 1..3, dapat ' + res.stars);
  assert(Number.isInteger(res.score) && res.score > 0, 'Level ' + lvNum + ' skor harus integer > 0');
}

// Verifikasi mekanik baru Demam Neon (Light Rush Fever)
assert(observedFeverSeen, 'Demam Neon (fever: true) harus aktif saat mengumpulkan butir cahaya beruntun');
assert(playedCues.has('labirin-fever'), 'Demam Neon harus memutar cue labirin-fever');
const sawFeverText = Array.from(seenTexts).some((t) => t.includes('DEMAM NEON') || t.includes('DEMAM 2×'));
assert(sawFeverText, 'HUD / popup harus menampilkan DEMAM NEON saat Light Rush aktif');

// Verifikasi cue suara inti terpicu selama simulasi
assert(playedCues.has('labirin-dot'), 'Cue labirin-dot harus terpicu');
assert(playedCues.has('labirin-super'), 'Cue labirin-super harus terpicu');
assert(playedCues.has('labirin-eat'), 'Cue labirin-eat harus terpicu');
assert(playedCues.has('labirin-dash'), 'Cue labirin-dash harus terpicu');
assert(playedCues.has('labirin-hurt'), 'Cue labirin-hurt harus terpicu');

// Uji AI shell.bot() berjalan lancar dan mampu menuntaskan Boss Babak 1 Lv 10 (normal)
assert.equal(typeof botFn, 'function', 'shell.bot harus terdaftar');
startRound(10, 'normal');
let rSeed = 42;
const aiStub = {
  level: 'hard',
  skill: 0.95,
  rand() { rSeed = (1664525 * rSeed + 1013904223) >>> 0; return rSeed / 4294967296; },
  press(code) { keyHandler(code, { repeat: false }); },
};
for (let f = 0; f < 30000 && !lastFinish; f++) {
  botFn(1 / 60, aiStub);
  updateFn(1 / 60);
}
assert.equal(lastFinish?.result, 'win', 'AI shell.bot harus mampu memenangkan Boss Babak 1 Lv 10 (normal)');

// Uji pause & resume
config.onPause();
config.onResume();

console.log('Labirin Cahaya: 50/50 labirin lolos BFS 100% (5 Babak + 5 Boss), Demam Neon 2×, 3 kesulitan, simulasi menang & kalah, AI bot, 4 skin & 8 suara lulus!');
