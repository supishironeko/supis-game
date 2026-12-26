/* node tests/lompat-awan.js
   Verifikasi tanpa dependensi eksternal untuk Lompat Awan:
   - 50 level (5 babak + 5 Ujian Babak) dengan name & goal unik
   - 3 tingkat kesulitan (easy, normal, hard)
   - Generator deterministik bebas celah mustahil (<= 78% tinggi lompatan maks) + 3 bintang + puncak
   - Mode Roket Bintang (Cloud Fever: magnet bintang + pengali 2x), Awan Pegas Super, Awan Geser Cepat
   - Simulasi bot pendakian mencapai puncak di 50/50 level (win, stars 1..3, score > 0) & jatuh (lose, stars 0)
   - Integrasi penuh Supis.mount (HUD, kontrol keyboard/pointer, suara, render)
   - 4 skin (awan, rubah, bintang, naga) tanpa Path2D dan preview() berjalan mulus */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');

function makeMockCtx() {
  const calls = [];
  const grad = { addColorStop() {} };
  const handler = {
    get(target, prop) {
      if (prop in target) return target[prop];
      return function (...args) {
        calls.push(prop);
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return grad;
      };
    },
    set(target, prop, val) {
      target[prop] = val;
      return true;
    },
  };
  return new Proxy({ calls, fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textAlign: 'left' }, handler);
}

/* ---------- 1. Cek config.js & 4 skin (tanpa Path2D) ---------- */

const configSrc = fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8');
const skinSrc = fs.readFileSync(path.join(ROOT, 'js/skins/lompat-awan.js'), 'utf8');
assert(!/\bPath2D\b/.test(skinSrc), 'Skin lompat-awan.js tidak boleh bergantung pada Path2D');

const cfgWin = { Supis: {} };
vm.runInNewContext(configSrc, { window: cfgWin });
const gameMeta = cfgWin.Supis.games.find((g) => g.id === 'lompat-awan');
assert(gameMeta, 'lompat-awan harus terdaftar di config.js');
assert.equal(gameMeta.levels, 50);
const expectedSkinIds = Array.from(gameMeta.skins, (s) => s.id);
assert.deepEqual(expectedSkinIds, ['awan', 'rubah', 'bintang', 'naga']);

let registeredSkins = null;
const skinWin = {
  Supis: {
    skins: {
      define(id, data, preview) {
        assert.equal(id, 'lompat-awan');
        registeredSkins = { data, preview };
      },
    },
  },
};
vm.runInNewContext(skinSrc, { window: skinWin });
assert(registeredSkins, 'Skin harus memanggil Supis.skins.define');
assert.deepEqual(Object.keys(registeredSkins.data).sort(), [...expectedSkinIds].sort());

for (const id of expectedSkinIds) {
  const s = registeredSkins.data[id];
  assert.equal(typeof s.draw, 'function', 'skin ' + id + ' harus punya draw()');
  assert.equal(typeof s.drawTrail, 'function', 'skin ' + id + ' harus punya drawTrail()');
  const ctx = makeMockCtx();
  registeredSkins.preview(ctx, 180, 140, id, 0.75);
  assert(ctx.calls.length > 15, 'preview skin ' + id + ' harus menggambar konten');
  const ctx2 = makeMockCtx();
  s.draw(ctx2, { x: 240, y: 340, vx: 60, vy: 220, sx: 0.9, sy: 1.1, facing: 1, time: 1.2, airReady: true, power: 'propeller', shield: true, combo: 3 });
  assert(ctx2.calls.length > 10, 'draw skin ' + id + ' harus menggambar karakter');
}

/* ---------- 2. Uji inti generator & fisika di 50 level × 3 kesulitan ---------- */

const gameSrc = fs.readFileSync(path.join(ROOT, 'js/games/lompat-awan.js'), 'utf8');
assert(!/\bPath2D\b/.test(gameSrc), 'Game lompat-awan.js tidak boleh bergantung pada Path2D');
const corePart = gameSrc.split('  /* ---------- Antarmuka & Renderer ---------- */')[0];
const core = vm.runInNewContext(
  corePart + '\nreturn { W, H, GRAVITY, JUMP_VY, MAX_JUMP_H, MAX_SAFE_GAP, CHAPTERS, DIFFS, LEVELS, buildLevel, createRound, updateRound, triggerDash, wrapDeltaX, addFeverCharge }; })()',
  { window: { Supis: {} } }
);

assert.equal(core.CHAPTERS.length, 5, 'Harus ada 5 babak');
assert.equal(core.LEVELS.length, 50, 'Harus ada 50 level');
assert.equal(new Set(core.LEVELS.map((l) => l.name)).size, 50, 'Semua nama level harus unik');
assert.equal(new Set(core.LEVELS.map((l) => l.goal)).size, 50, 'Semua goal level harus unik');
assert.deepEqual(
  Array.from(core.LEVELS.filter((l) => l.boss), (l) => l.level),
  [10, 20, 30, 40, 50],
  'Ujian Babak / Boss harus ada di Lv 10, 20, 30, 40, dan 50'
);
assert.deepEqual(Object.keys(core.DIFFS), ['easy', 'normal', 'hard']);
assert(core.DIFFS.hard.scoreMult === 1.35, 'Hard harus punya bonus skor 1.35x');
assert(core.DIFFS.easy.startShield === true, 'Easy harus mulai dengan perisai gratis');

const maxAllowedGap = core.MAX_JUMP_H * 0.78;
let sawSuperSpring = false;
let sawFastMoving = false;
let sawMovingStorm = false;

for (const diffKey of ['easy', 'normal', 'hard']) {
  for (const lv of core.LEVELS) {
    assert.equal(lv.chapter, Math.floor((lv.level - 1) / 10), 'Babak level ' + lv.level + ' harus tepat');
    const w1 = core.buildLevel(lv, diffKey);
    const w2 = core.buildLevel(lv, diffKey);
    // Deterministik: dua panggilan dengan seed sama menghasilkan pijakan identik
    assert.equal(w1.platforms.length, w2.platforms.length);
    assert.equal(w1.spine[1].x, w2.spine[1].x);
    assert.equal(w1.spine[1].y, w2.spine[1].y);

    if (w1.platforms.some((p) => p.type === 'superspring')) sawSuperSpring = true;
    if (w1.platforms.some((p) => p.type === 'fastmoving')) sawFastMoving = true;
    if (w1.platforms.some((p) => p.type === 'storm' && p.range > 0)) sawMovingStorm = true;

    // 3 bintang & 1 puncak
    assert.equal(w1.stars.length, 3, 'Level ' + lv.level + ' harus punya 3 bintang');
    const summit = w1.platforms.find((p) => p.type === 'summit');
    assert(summit && summit.y === lv.height, 'Level ' + lv.level + ' harus punya gerbang puncak');

    // Tidak ada celah mustahil pada tulang punggung pendakian
    for (let i = 1; i < w1.spine.length; i++) {
      const gap = w1.spine[i].y - w1.spine[i - 1].y;
      assert(gap > 0 && gap <= maxAllowedGap, `Celah mustahil di Lv ${lv.level} (${diffKey}): ${gap} > ${maxAllowedGap.toFixed(1)}`);
      assert(w1.spine[i].type !== 'storm', 'Awan petir tidak boleh memblokir jalur utama');
    }
  }
}

assert(sawSuperSpring, 'Babak 3-5 harus memunculkan Awan Pegas Super');
assert(sawFastMoving, 'Babak 3-5 harus memunculkan Awan Geser Cepat');
assert(sawMovingStorm, 'Babak 4-5 harus memunculkan Awan Petir patroli');

// Uji Mode Roket Bintang / Cloud Fever (magnet bintang + pengali skor 2x + suara awan-fever)
{
  const feverSounds = [];
  const r = core.createRound(23, 'normal', (ev, payload) => {
    if (ev === 'sound') feverSounds.push(payload);
  });
  core.addFeverCharge(r, 5);
  assert(r.feverTimer > 4.5, 'Cloud Fever harus aktif penuh setelah muatan mencapai 5');
  assert(feverSounds.includes('awan-fever'), 'Aktivasi Cloud Fever harus memicu suara awan-fever');
  // Posisikan bintang dalam radius magnet lalu perbarui -> bintang harus tertarik dan tertangkap
  const st = r.world.stars[0];
  st.x = r.player.x + 95;
  st.y = r.player.y + 40;
  const distBefore = Math.hypot(core.wrapDeltaX(r.player.x, st.x), (r.player.y + 19) - st.y);
  const scoreBefore = r.scoreBase;
  core.updateRound(r, 1 / 60, { left: false, right: false, pointerActive: false });
  const distAfter = Math.hypot(core.wrapDeltaX(r.player.x, st.x), (r.player.y + 19) - st.y);
  assert(st.collected || distAfter < distBefore, 'Magnet Cloud Fever harus menarik bintang mendekati Piko');
  // Koin saat fever memberi 2x skor (80 poin normal, bukan 40)
  r.world.coins[0].x = r.player.x;
  r.world.coins[0].y = r.player.y + 19;
  core.updateRound(r, 1 / 60, { left: false, right: false, pointerActive: false });
  assert(r.scoreBase - scoreBefore >= 80, 'Skor selama Cloud Fever harus berlipat 2x');
}

// Periksa efek kesulitan: easy punya pijakan lebih lebar daripada normal & hard
const easyLv1 = core.buildLevel(core.LEVELS[0], 'easy');
const normLv1 = core.buildLevel(core.LEVELS[0], 'normal');
const hardLv1 = core.buildLevel(core.LEVELS[0], 'hard');
assert(easyLv1.spine[0].w > normLv1.spine[0].w && normLv1.spine[0].w > hardLv1.spine[0].w);

/* ---------- 3. Simulasi bot pendakian untuk semua 50 level + simulasi jatuh ---------- */

function simulateClimb(levelNum, diffKey) {
  let finished = null;
  const r = core.createRound(levelNum, diffKey, (ev, payload) => {
    if (ev === 'finish') finished = payload;
  });

  const dt = 1 / 60;
  for (let step = 0; step < 60 * 140 && !r.done; step++) {
    const p = r.player;
    // Hitung puncak vertikal saat ini jika tidak ada dorongan lagi
    const apexY = p.vy > 0 ? p.y + (p.vy * p.vy) / (2 * core.GRAVITY) : p.y;
    const tToApex = p.vy > 0 ? p.vy / core.GRAVITY : 0;

    let bestPlat = null;
    let bestScore = -Infinity;

    for (const plat of r.world.platforms) {
      if (plat.broken || plat.type === 'storm') continue;
      if (plat.y > apexY - 4) continue; // Tidak cukup tinggi untuk mendarat di atasnya
      if (plat.y < r.camY + 8) continue; // Terlalu dekat dasar kamera
      const fallDist = apexY - plat.y;
      const tFall = tToApex + Math.sqrt(Math.max(0, (2 * fallDist) / core.GRAVITY));
      // Prediksi posisi X pijakan bergerak / geser cepat saat tiba
      const predX = (plat.type === 'moving' || plat.type === 'fastmoving') && plat.range > 0
        ? plat.baseX + Math.sin((r.time + tFall) * plat.speed + plat.phase) * plat.range
        : plat.x;
      const dx = Math.abs(core.wrapDeltaX(p.x, predX));
      const maxReachX = tFall * 285 + plat.w * 0.35;
      if (dx > maxReachX) continue; // Tidak sempat sampai secara horizontal

      const sc = plat.y * 2.2 - dx * 0.6 + (plat.type === 'superspring' ? 110 : plat.type === 'spring' ? 75 : 0) + (plat.type === 'summit' ? 500 : 0) - (plat.type === 'fragile' ? 18 : 0);
      if (sc > bestScore) {
        bestScore = sc;
        bestPlat = { plat, predX };
      }
    }

    let targetX = bestPlat ? bestPlat.predX : core.W * 0.5;

    // Jika sedang naik dan ada bintang yang searah, belok sebentar untuk mengambilnya
    if (p.vy > 180) {
      for (const st of r.world.stars) {
        if (st.collected) continue;
        const dy = st.y - p.y;
        if (dy > -15 && dy < 120 && Math.abs(core.wrapDeltaX(p.x, st.x)) < 110) {
          targetX = st.x;
          break;
        }
      }
    }

    // Hindari drone hanya saat naik (jika turun dari atas, menginjak drone justru memberi pantulan besar!)
    if (p.vy > 0 && !p.power) {
      for (const d of r.world.drones) {
        if (!d.alive) continue;
        const dy = d.y - (p.y + 19);
        const dx = core.wrapDeltaX(p.x, d.x);
        if (dy > 0 && dy < 85 && Math.abs(dx) < 46) {
          targetX = dx > 0 ? p.x - 90 : p.x + 90;
        }
      }
    }

    // Gunakan Lompat Udara penyelamat bila jatuh, atau dorongan naik saat ada pijakan lebih tinggi di atas puncak
    if (p.airReady && !p.power) {
      if (p.vy < -60 && (!bestPlat || p.y < r.camY + 150)) {
        core.triggerDash(r);
      } else if (p.vy > -40 && p.vy < 180 && (!bestPlat || bestPlat.plat.y <= p.y - 25)) {
        // Cari pijakan lebih tinggi yang bisa dicapai dengan Lompat Udara
        const higher = r.world.platforms.find((pl) => !pl.broken && pl.type !== 'storm' && pl.y > apexY - 6 && pl.y <= p.y + 135);
        if (higher) {
          targetX = higher.x;
          core.triggerDash(r);
        }
      }
    }

    const dx = core.wrapDeltaX(p.x, targetX);
    core.updateRound(r, dt, {
      left: dx < -6,
      right: dx > 6,
      pointerActive: false,
    });
  }

  assert(finished, 'Bot gagal menyelesaikan level ' + levelNum + ' (' + diffKey + ')');
  assert.equal(finished.result, 'win', 'Bot harus menang di level ' + levelNum + ' (' + diffKey + ')');
  assert(finished.stars >= 1 && finished.stars <= 3, 'Stars harus 1..3');
  assert(Number.isSafeInteger(finished.score) && finished.score > 0, 'Score harus integer > 0');
  return finished;
}

const winSummary = [];
for (let lv = 1; lv <= 50; lv++) {
  const res = simulateClimb(lv, 'normal');
  winSummary.push({ lv, stars: res.stars, score: res.score });
}
const easyWin = simulateClimb(1, 'easy');
const hardWin = simulateClimb(1, 'hard');
const hardBossWin = simulateClimb(50, 'hard');
assert.equal(easyWin.result, 'win');
assert.equal(hardWin.result, 'win');
assert.equal(hardBossWin.result, 'win');

// Simulasi jatuh -> harus kalah dengan result: 'lose', stars: 0
{
  let fallRes = null;
  const r = core.createRound(1, 'normal', (ev, payload) => {
    if (ev === 'finish') fallRes = payload;
  });
  // Dorong jauh ke samping agar tidak mendarat di start cloud, lalu biarkan jatuh
  for (let step = 0; step < 60 * 10 && !r.done; step++) {
    core.updateRound(r, 1 / 60, { left: step < 45, right: false, pointerActive: false });
  }
  assert(fallRes, 'Simulasi jatuh harus mengakhiri ronde');
  assert.equal(fallRes.result, 'lose', 'Jatuh harus menghasilkan result: lose (bukan over)');
  assert.equal(fallRes.stars, 0, 'Kalah harus mendapat 0 bintang');
  assert(Number.isSafeInteger(fallRes.score) && fallRes.score >= 0);
}

/* ---------- 4. Uji integrasi penuh lewat kontrak Supis.mount ---------- */

let mountCfg = null;
let keyHandler = null;
let loopUpdate = null;
let loopRender = null;
let lastFinish = null;
const definedSounds = {};
const playedSounds = new Set();
const hudValues = {};
const canvasListeners = {};
const mockCtx = makeMockCtx();
const mockCanvas = {
  style: {},
  setPointerCapture() {},
  addEventListener(name, fn) {
    canvasListeners[name] = fn;
  },
};
const activeKeys = new Set();
const mockShell = {
  state: 'playing',
  level: 1,
  stage: {},
  options: { diff: 'normal' },
  keys: activeKeys,
  setHud(id, val) {
    hudValues[id] = val;
  },
  onKey(fn) {
    keyHandler = fn;
  },
  loop(upd, rnd) {
    loopUpdate = upd;
    loopRender = rnd;
  },
  finish(res) {
    lastFinish = res;
    mockShell.state = 'over';
  },
  ready() {
    if (mountCfg && mountCfg.onReady) mountCfg.onReady();
  },
};

vm.runInNewContext(gameSrc, {
  window: {
    Supis: {
      sound: {
        define(obj) {
          Object.assign(definedSounds, obj);
        },
        play(name) {
          playedSounds.add(name);
        },
      },
      skins: {
        data() {
          return registeredSkins.data.awan;
        },
      },
      mount(cfg) {
        mountCfg = cfg;
        return mockShell;
      },
      canvas(parent, w, h) {
        assert.equal(w, 480);
        assert.equal(h, 680);
        return { canvas: mockCanvas, ctx: mockCtx, w, h, toLogical: (e) => ({ x: e.x, y: e.y }) };
      },
    },
  },
});

assert(mountCfg, 'Supis.mount harus dipanggil');
assert.equal(mountCfg.id, 'lompat-awan');
assert.equal(mountCfg.pausable, true);
assert.equal(mountCfg.campaign.length, 50);
assert.deepEqual(Array.from(mountCfg.options[0].choices, (c) => c.value), ['easy', 'normal', 'hard']);
assert.equal(mockCanvas.style.touchAction, 'none', 'touchAction canvas harus none');

for (const cue of ['awan-jump', 'awan-spring', 'awan-dash', 'awan-break', 'awan-star', 'awan-rocket', 'awan-stomp', 'awan-zap', 'awan-fever']) {
  assert(Array.isArray(definedSounds[cue]), 'Cue suara ' + cue + ' harus didefinisikan');
}

// Jalankan onStart, dash via Space, dash via tombol pointer, render, pause/resume
mockShell.state = 'playing';
mountCfg.onStart({ level: 50, options: { diff: 'easy' } });
assert.equal(hudValues.level, '50/50');
assert.equal(keyHandler('Space', { repeat: false }), true);
assert(playedSounds.has('awan-dash'), 'Space harus memicu suara awan-dash');
loopUpdate(1 / 60);
loopRender(0.5);
assert(mockCtx.calls.length > 25, 'render() harus menggambar arena dan HUD');
mountCfg.onPause();
mountCfg.onResume();
// Ketuk tombol DASH di pojok kanan bawah
canvasListeners.pointerdown({ x: 426, y: 626, pointerId: 1, preventDefault() {} });

console.log(
  'Lompat Awan OK:',
  winSummary.length + '/50 level ditaklukkan bot (termasuk Boss Lv 50 hard),',
  '5 babak & 5 Ujian Babak, Cloud Fever + Pegas Super + Awan Geser Cepat valid,',
  'semua celah aman <= ' + maxAllowedGap.toFixed(1) + 'px,',
  '4 skin & preview valid,',
  '9 cue suara & kontrak Supis.mount terverifikasi.'
);
