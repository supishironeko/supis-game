/* node tests/menara-gema.js
   Verifikasi logika Menara Gema: 50 peta (5 Babak + Bos Raksasa Lv 10/20/30/40/50),
   Gelombang Gema (Resonance Overdrive), keseimbangan gelombang, 3 kesulitan,
   aksi menara/upgrade/jual/Badai Gema, kalah tanpa menara, menang dengan strategi,
   serta validasi 4 skin & preview Canvas 2D. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(root, 'js/games/menara-gema.js'), 'utf8');
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];

const api = vm.runInNewContext(
  logicPart +
    'return { W, MAP_H, H, PAD_RADIUS, RESONANCE_MAX, RESONANCE_MIN_MANUAL, DIFFICULTIES, TOWER_KEYS, TOWERS, ENEMIES, campaign, compilePath, distToSegment, createSession }; })();'
);

const {
  W,
  MAP_H,
  RESONANCE_MAX,
  RESONANCE_MIN_MANUAL,
  DIFFICULTIES,
  TOWER_KEYS,
  TOWERS,
  ENEMIES,
  campaign,
  compilePath,
  distToSegment,
  createSession,
} = api;

/* 1. Validasi 50 level (5 Babak), keunikan nama & misi, Bos Raksasa, serta batas geometri peta */
assert.equal(campaign.length, 50, 'Harus ada tepat 50 level');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 goal level harus unik');
assert(ENEMIES.titan, 'Musuh Bos Raksasa titan harus terdefinisi');

for (const bossLv of [10, 20, 30, 40, 50]) {
  const lv = campaign[bossLv - 1];
  const hasTitan = lv.waves.some((w) => w.some((g) => g.type === 'titan'));
  assert(hasTitan, `Level ${bossLv} harus memiliki gelombang Bos Raksasa Titan`);
}

for (const lv of campaign) {
  assert(lv.paths.length >= 1, `Level ${lv.level} harus punya minimal 1 jalur`);
  assert(lv.pads.length >= 7, `Level ${lv.level} harus punya cukup tapak`);
  assert(lv.waves.length >= 4, `Level ${lv.level} harus punya minimal 4 gelombang`);

  const compiledPaths = lv.paths.map(compilePath);
  for (const cp of compiledPaths) {
    assert(cp.length > 400, `Jalur level ${lv.level} terlalu pendek`);
    for (const [x, y] of cp.points) {
      assert(x >= 16 && x <= W - 16, `Waypoint x=${x} di luar batas pada level ${lv.level}`);
      assert(y >= 40 && y <= MAP_H - 12, `Waypoint y=${y} di luar batas pada level ${lv.level}`);
    }
  }

  for (let i = 0; i < lv.pads.length; i++) {
    const [px, py] = lv.pads[i];
    assert(px >= 24 && px <= W - 24, `Tapak ${i} x=${px} di luar batas pada level ${lv.level}`);
    assert(py >= 48 && py <= MAP_H - 24, `Tapak ${i} y=${py} di luar batas pada level ${lv.level}`);

    // Tidak menumpuk jalur
    for (const cp of compiledPaths) {
      for (const s of cp.segs) {
        const d = distToSegment(px, py, s.x1, s.y1, s.x2, s.y2);
        assert(
          d >= 24,
          `Level ${lv.level} tapak (${px},${py}) terlalu dekat ke jalur (${d.toFixed(1)}px)`
        );
      }
    }

    // Tidak menumpuk tapak lain
    for (let j = i + 1; j < lv.pads.length; j++) {
      const [qx, qy] = lv.pads[j];
      const d = Math.hypot(px - qx, py - qy);
      assert(
        d >= 44,
        `Level ${lv.level} tapak (${px},${py}) dan (${qx},${qy}) terlalu rapat (${d.toFixed(1)}px)`
      );
    }
  }
}

/* 2. Validasi 3 tingkat kesulitan */
assert.deepEqual(Object.keys(DIFFICULTIES), ['easy', 'normal', 'hard']);
const sEasy = createSession(1, 'easy');
const sNorm = createSession(1, 'normal');
const sHard = createSession(1, 'hard');

assert.equal(sEasy.lives, 15);
assert.equal(sNorm.lives, 10);
assert.equal(sHard.lives, 7);
assert(sEasy.mana > sNorm.mana && sNorm.mana > sHard.mana, 'Mana awal harus sesuai tingkat kesulitan');

sEasy.launchNextWave(true);
sNorm.launchNextWave(true);
sHard.launchNextWave(true);
sEasy.update(0.1);
sNorm.update(0.1);
sHard.update(0.1);
assert(sEasy.enemies.length > 0 && sNorm.enemies.length > 0 && sHard.enemies.length > 0);
assert(sEasy.enemies[0].maxHp < sNorm.enemies[0].maxHp, 'HP easy harus < normal');
assert(sHard.enemies[0].maxHp > sNorm.enemies[0].maxHp, 'HP hard harus > normal');
assert(sHard.enemies[0].speed > sNorm.enemies[0].speed, 'Kecepatan hard harus > normal');

/* 3. Validasi aksi: bangun, upgrade, jual, Badai Gema, kecepatan, panggil gelombang */
{
  const s = createSession(1, 'easy');
  const startMana = s.mana;

  // Bangun Ketapel Biji
  assert.equal(s.buildTower(0, 'seed'), true);
  assert.equal(s.pads[0].tower.type, 'seed');
  assert.equal(s.pads[0].tower.level, 1);
  assert.equal(s.mana, startMana - TOWERS.seed.cost[0]);

  // Upgrade ke Lv 2 dan Lv 3
  s.mana = 500;
  assert.equal(s.upgradeTower(0), true);
  assert.equal(s.pads[0].tower.level, 2);
  assert.equal(s.upgradeTower(0), true);
  assert.equal(s.pads[0].tower.level, 3);
  assert.equal(s.upgradeTower(0), false, 'Tidak bisa upgrade melewati Lv 3');

  // Jual menara mengembalikan 70% total investasi
  const invested = TOWERS.seed.cost[0] + TOWERS.seed.cost[1] + TOWERS.seed.cost[2];
  const expectedRefund = Math.floor(invested * 0.7);
  const beforeSell = s.mana;
  assert.equal(s.sellTower(0), true);
  assert.equal(s.pads[0].tower, null);
  assert.equal(s.mana, beforeSell + expectedRefund);

  // Bangun semua 4 jenis menara
  s.mana = 1000;
  for (let i = 0; i < TOWER_KEYS.length; i++) {
    assert.equal(s.buildTower(i, TOWER_KEYS[i]), true, `Gagal bangun menara ${TOWER_KEYS[i]}`);
  }

  // Toggle kecepatan 1x / 2x
  assert.equal(s.speedMult, 1);
  assert.equal(s.toggleSpeed(), 2);
  assert.equal(s.toggleSpeed(), 1);

  // Panggil gelombang lebih cepat memberi bonus Mana
  const manaBeforeCall = s.mana;
  assert.equal(s.launchNextWave(true), true);
  assert(s.mana > manaBeforeCall, 'Panggil gelombang lebih awal harus memberi bonus Mana');

  // Badai Gema melukai & memperlambat musuh aktif
  for (let i = 0; i < 60; i++) s.update(1 / 60);
  const target = s.enemies[0];
  assert(target, 'Harus ada musuh aktif setelah gelombang dimulai');
  const hpBefore = target.hp;
  assert.equal(s.activateStorm(), true);
  assert(s.stormCooldown > 0, 'Badai Gema harus masuk cooldown');
  assert.equal(s.activateStorm(), false, 'Badai Gema tidak bisa dipakai saat cooldown');
  assert(target.dead || target.hp < hpBefore, 'Badai Gema harus melukai musuh');
  if (!target.dead) assert(target.slowTimer > 0, 'Badai Gema harus memperlambat musuh');

  // Uji Gelombang Gema (Resonance Overdrive): manual trigger >= 60%, aura kecepatan serang +38%, & bonus Mana
  const baseRate = s.towerStats('seed', 1).rate;
  s.resonance = RESONANCE_MIN_MANUAL - 10;
  assert.equal(s.activateResonance(false), false, 'Resonance < 60% tidak boleh bisa dipicu manual');
  s.resonance = RESONANCE_MIN_MANUAL;
  const manaBeforeRes = s.mana;
  assert.equal(s.activateResonance(false), true, 'Resonance >= 60% harus bisa dipicu manual');
  assert(s.resonanceTimer > 0, 'Timer Gelombang Gema harus aktif');
  assert(s.mana > manaBeforeRes, 'Aktivasi Gelombang Gema harus memberi bonus Mana');
  assert(s.towerStats('seed', 1).rate > baseRate * 1.3, 'Gelombang Gema harus meningkatkan kecepatan serang menara');
}

/* 4. Kalah saat tanpa menara */
{
  const events = [];
  const idle = createSession(1, 'normal', (ev, data) => {
    if (ev === 'finish') events.push(data);
  });
  for (let step = 0; !idle.done && step < 300 * 60; step++) {
    if (idle.canCallWave()) idle.launchNextWave(true);
    idle.update(1 / 60);
  }
  assert.equal(idle.done, true, 'Simulasi tanpa menara harus berakhir kalah');
  assert.equal(events.length, 1);
  assert.equal(events[0].result, 'lose');
  assert.equal(events[0].stars, 0);
}

/* 5. Bot strategi menara: verifikasi semua 15 level BISA DIMENANGKAN secara adil! */
function scorePadCoverage(sess, pad) {
  let hits = 0;
  for (const cp of sess.paths) {
    for (let d = 0; d <= cp.length; d += 24) {
      let local = d;
      for (const s of cp.segs) {
        if (local <= s.len) {
          const x = s.x1 + s.dx * local;
          const y = s.y1 + s.dy * local;
          if (Math.hypot(x - pad.x, y - pad.y) <= 135) hits += 1;
          break;
        }
        local -= s.len;
      }
    }
  }
  return hits;
}

function playWithBot(levelNum, diffId) {
  let finishData = null;
  const s = createSession(levelNum, diffId, (ev, data) => {
    if (ev === 'finish') {
      assert.equal(finishData, null, 'finish tidak boleh dipanggil dua kali');
      finishData = data;
    }
  });

  // Urutkan tapak terbaik berdasarkan cakupan jalur
  const rankedPads = s.pads
    .map((p) => ({ index: p.index, cov: scorePadCoverage(s, p) }))
    .sort((a, b) => b.cov - a.cov)
    .map((x) => x.index);

  const plan = ['seed', 'ice', 'thunder', 'beam', 'thunder', 'beam', 'ice', 'seed', 'beam'];

  for (let step = 0; !s.done && step < 420 * 60; step++) {
    // Bangun & upgrade secara taktis setiap 0.25 detik
    if (step % 15 === 0) {
      // Prioritas 1: isi 4 tapak terbaik dulu
      let acted = false;
      for (let i = 0; i < Math.min(rankedPads.length, 6); i++) {
        const idx = rankedPads[i];
        if (!s.pads[idx].tower) {
          const want = plan[i % plan.length];
          if (s.mana >= TOWERS[want].cost[0]) {
            s.buildTower(idx, want);
            acted = true;
            break;
          } else {
            // Tunggu mana cukup untuk menara kunci di slot awal
            if (i < 3) acted = true;
            break;
          }
        }
      }

      // Prioritas 2: upgrade menara yang sudah ada ke Lv 2 lalu Lv 3
      if (!acted) {
        for (let lvTarget = 1; lvTarget <= 2 && !acted; lvTarget++) {
          for (const idx of rankedPads) {
            const tw = s.pads[idx].tower;
            if (tw && tw.level === lvTarget) {
              const upCost = TOWERS[tw.type].cost[tw.level];
              if (s.mana >= upCost) {
                s.upgradeTower(idx);
                acted = true;
                break;
              }
            }
          }
        }
      }

      // Prioritas 3: isi sisa tapak
      if (!acted) {
        for (let i = 0; i < rankedPads.length; i++) {
          const idx = rankedPads[i];
          if (!s.pads[idx].tower) {
            const want = plan[i % plan.length];
            if (s.mana >= TOWERS[want].cost[0]) {
              s.buildTower(idx, want);
              break;
            }
          }
        }
      }

      // Aktifkan Gelombang Gema atau Badai Gema saat gelombang padat / bos
      if (s.resonanceTimer <= 0 && s.resonance >= RESONANCE_MIN_MANUAL && s.enemies.length >= 4) {
        s.activateResonance(false);
      }
      if (s.stormCooldown <= 0 && s.enemies.length > 0) {
        const danger = s.enemies.some((e) => e.progress > 0.55 || e.type === 'boss' || e.type === 'titan');
        if (danger || s.enemies.length >= 6) s.activateStorm();
      }
    }

    s.update(1 / 60);
  }

  assert(finishData, `Level ${levelNum} (${diffId}) tidak selesai dalam batas waktu`);
  assert(finishData.result === 'win' || finishData.result === 'lose', 'result hanya boleh win/lose');
  assert(Number.isSafeInteger(finishData.score) && finishData.score >= 0, 'score harus integer >= 0');
  return finishData;
}

const summary = [];
let totalResonanceTriggers = 0;
for (let lv = 1; lv <= 50; lv++) {
  const res = playWithBot(lv, 'normal');
  assert.equal(res.result, 'win', `Level ${lv} (${campaign[lv - 1].name}) gagal dimenangkan bot pada normal!`);
  assert(res.stars >= 1 && res.stars <= 3, `Bintang level ${lv} tidak valid: ${res.stars}`);
  assert(res.score > 0, `Skor level ${lv} harus > 0`);
  summary.push({ level: lv, name: campaign[lv - 1].name, stars: res.stars, lives: res.lives, score: res.score });
}

// Verifikasi kemenangan juga di easy dan hard (termasuk level Bos Raksasa)
const easyWin = playWithBot(10, 'easy');
assert.equal(easyWin.result, 'win');
assert(easyWin.stars >= 1 && easyWin.stars <= 3);

const hardWin = playWithBot(1, 'hard');
assert.equal(hardWin.result, 'win');
assert(hardWin.stars >= 1 && hardWin.stars <= 3);

const hardBossWin = playWithBot(20, 'hard');
assert.equal(hardBossWin.result, 'win');
assert(hardBossWin.stars >= 1 && hardBossWin.stars <= 3);

/* 6. Validasi 4 Skin di js/skins/menara-gema.js cocok dengan config.js & bebas Path2D */
const configSource = fs.readFileSync(path.join(root, 'js/config.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(root, 'js/skins/menara-gema.js'), 'utf8');
assert(!/\bPath2D\b/.test(skinSource), 'Skin Menara Gema tidak boleh bergantung pada Path2D');

const skinSandbox = {
  window: {
    Supis: {
      games: [],
      skins: {
        _defined: null,
        define(gameId, data, preview) {
          this._defined = { gameId, data, preview };
        },
      },
    },
  },
};
skinSandbox.Supis = skinSandbox.window.Supis;
vm.runInNewContext(configSource, skinSandbox);
vm.runInNewContext(skinSource, skinSandbox);

const cfgGame = skinSandbox.window.Supis.games.find((g) => g.id === 'menara-gema');
assert(cfgGame, 'menara-gema harus terdaftar di config.js');
const expectedSkinIds = Array.from(cfgGame.skins, (s) => s.id);
assert.deepEqual(expectedSkinIds, ['rimba', 'lampion', 'kristal', 'kerajaan']);

const defSkin = skinSandbox.window.Supis.skins._defined;
assert(defSkin && defSkin.gameId === 'menara-gema');
assert.deepEqual(Array.from(Object.keys(defSkin.data)), expectedSkinIds);

function makeMockCtx() {
  const grad = { addColorStop() {} };
  return new Proxy(
    {
      createLinearGradient: () => grad,
      createRadialGradient: () => grad,
      setLineDash() {},
    },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        return () => {};
      },
      set() {
        return true;
      },
    }
  );
}

for (const id of expectedSkinIds) {
  const mockCtx = makeMockCtx();
  defSkin.preview(mockCtx, 240, 160, id, 1.25);
  for (const type of TOWER_KEYS) {
    defSkin.data[id].drawTower(mockCtx, 100, 100, type, 3, 0.5, 0.2, 2.0, true);
  }
  defSkin.data[id].drawShotParticle(mockCtx, { x: 50, y: 50, size: 3, life: 0.2, maxLife: 0.4, color: '#fff', kind: 'crown', rot: 1 });
}

/* 7. Uji integrasi Antarmuka penuh (Supis.mount, sound.define, canvas, render, pointer & keyboard) */
{
  const definedSounds = {};
  const hudValues = {};
  let mountConfig = null;
  let loopUpdate = null;
  let loopRender = null;
  let keyHandler = null;
  const canvasListeners = {};
  const mockCtx = makeMockCtx();

  const mockCanvas = {
    style: {},
    addEventListener(type, fn) {
      canvasListeners[type] = fn;
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 680 }),
  };

  let shellState = 'ready';
  let finishedPayload = null;

  const uiSandbox = {
    performance: { now: () => 1000 },
    document: {},
    window: {
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
        sound: {
          define(map) {
            Object.assign(definedSounds, map);
          },
          play() {},
        },
        skins: {
          data: () => defSkin.data.rimba,
        },
        canvas(parent, w, h) {
          assert.equal(w, 480);
          assert.equal(h, 680);
          return {
            canvas: mockCanvas,
            ctx: mockCtx,
            w,
            h,
            toLogical: (ev) => ({ x: ev.clientX, y: ev.clientY }),
          };
        },
        mount(cfg) {
          mountConfig = cfg;
          return {
            get level() {
              return 1;
            },
            get state() {
              return shellState;
            },
            stage: {},
            options: { diff: 'normal' },
            setHud(id, val) {
              hudValues[id] = val;
            },
            onKey(fn) {
              keyHandler = fn;
            },
            loop(u, r) {
              loopUpdate = u;
              loopRender = r;
            },
            finish(payload) {
              finishedPayload = payload;
              shellState = 'over';
            },
            ready() {
              shellState = 'ready';
              if (cfg.onReady) cfg.onReady();
            },
          };
        },
      },
    },
  };
  uiSandbox.Supis = uiSandbox.window.Supis;

  vm.runInNewContext(gameSource, uiSandbox);

  assert(mountConfig && mountConfig.id === 'menara-gema');
  assert.equal(mountConfig.campaign.length, 50);
  assert.equal(mockCanvas.style.touchAction, 'none');

  // Pastikan 10 cue suara wajib (termasuk gema-resonance) terdefinisi
  for (const cue of [
    'gema-build',
    'gema-up',
    'gema-sell',
    'gema-seed',
    'gema-ice',
    'gema-boom',
    'gema-beam',
    'gema-storm',
    'gema-resonance',
    'gema-leak',
  ]) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Cue suara ${cue} belum terdefinisi`);
  }

  // Mulai permainan, uji keyboard & pointer, serta render frame
  shellState = 'playing';
  mountConfig.onStart({ reason: 'start', options: { diff: 'normal' }, level: 1 });
  assert.equal(hudValues.level, '1/50');

  // Keyboard: pindah tapak, bangun, upgrade, panggil gelombang, aktifkan Badai Gema, Gelombang Gema, toggle 2x
  assert.equal(keyHandler('ArrowRight', { repeat: false }), true);
  assert.equal(keyHandler('Digit1', { repeat: false }), true);
  assert.equal(keyHandler('KeyF', { repeat: false }), true);
  assert.equal(keyHandler('KeyN', { repeat: false }), true);
  assert.equal(keyHandler('KeyG', { repeat: false }), true);
  assert.equal(keyHandler('Space', { repeat: false }), true);

  // Pointer: ketuk tapak pertama & render 3 frame
  canvasListeners.pointerdown({ preventDefault() {}, clientX: 140, clientY: 168 });
  canvasListeners.pointermove({ clientX: 50, clientY: 630 });
  loopUpdate(1 / 60);
  loopRender(1.5, 1);
  assert.equal(finishedPayload, null);
}

if (process.argv.includes('--details')) {
  console.table(summary);
}
console.log(
  'Menara Gema: semua 50 level (5 Babak + 5 Bos Raksasa) lolos validasi & tuntas oleh bot (easy/normal/hard OK), Gelombang Gema, UI/suara/4 skin OK!'
);
