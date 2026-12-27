/* node tests/mahjong-naga.js
   Pengujian otomatis Node murni (< 20 detik) untuk Mahjong Naga:
   - 50 level valid dalam 5 babak (nama, tujuan, dan 50 layout unik, genap, berpenyangga, Bos 10/20/30/40/50)
   - Aturan ubin bebas vs terkunci (tertindih atas, terhimpit kiri+kanan, gembok)
   - Susun mundur menjamin 50/50 papan selalu bisa diselesaikan lewat urutan solusi & lewat agen bermain nyata
   - Ubin khusus Emas (2x + isi kombo), Gembok (terbuka otomatis), Kabut, & Naga Liar (bebas buntu paritas)
   - Kombo beruntun (x1..x5), Petunjuk terbatas, & Kocok terbatas yang menghasilkan papan terjamin bisa diselesaikan
   - 4 skin cocok config.js tanpa Path2D, preview(), scene SVG, 9 suara khusus, supis:skin, dan reset onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const t0 = Date.now();
const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/mahjong-naga.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/mahjong-naga.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/mahjong-naga.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/mahjong-naga.html'), 'utf8');
const cssSource = fs.readFileSync(path.join(rootDir, 'css/games/mahjong-naga.css'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');

/* ---------- 1. Cek larangan tanda pisah panjang, Path2D, & ISI ---------- */
for (const [name, src] of [
  ['js/games/mahjong-naga.js', gameSource],
  ['js/skins/mahjong-naga.js', skinSource],
  ['js/scenes/mahjong-naga.js', sceneSource],
  ['css/games/mahjong-naga.css', cssSource],
  ['games/mahjong-naga.html', htmlSource],
]) {
  assert(!/[—–]/.test(src), `${name} tidak boleh memakai tanda pisah panjang`);
}
assert(!/\bISI\b/.test(htmlSource), 'Semua placeholder ISI di games/mahjong-naga.html harus sudah diganti');
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/mahjong-naga.js tidak boleh memakai Path2D');

/* ---------- 2. Muat logika murni game ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di mahjong-naga.js');

const sim = vm.runInNewContext(
  logicPart + '\nreturn { W, H, COMBO_WINDOW, WILD_KIND, LAYOUTS, layoutSignature, campaign, isSlotFreeInList, createBoard }; })()'
);
const { LAYOUTS, layoutSignature, campaign, createBoard, WILD_KIND } = sim;

/* ---------- 3. Verifikasi 50 Level & 50 Layout Unik ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 level');
assert.equal(LAYOUTS.length, 50, 'Harus ada 50 layout');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama level harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 tujuan level harus unik');

const sigSet = new Set();
for (let i = 0; i < 50; i++) {
  const lv = campaign[i];
  assert.equal(lv.level, i + 1, 'Nomor level harus berurutan 1..50');
  assert.equal(lv.chapter, Math.floor(i / 10) + 1, 'Babak harus 1..5');
  assert.equal(lv.isBoss, (i + 1) % 10 === 0, `Status bos level ${lv.level} tidak sesuai`);

  const slots = lv.slots;
  assert(slots.length >= 24 && slots.length <= 72, `Jumlah ubin Lv ${lv.level} harus 24..72, didapat ${slots.length}`);
  assert.equal(slots.length % 2, 0, `Jumlah ubin Lv ${lv.level} harus genap`);

  const sig = layoutSignature(slots);
  assert(!sigSet.has(sig), `Layout Lv ${lv.level} (${lv.name}) duplikat dengan level lain!`);
  sigSet.add(sig);

  let maxHx = 0;
  let maxHy = 0;
  for (let a = 0; a < slots.length; a++) {
    const [hx, hy, z] = slots[a];
    assert(z >= 0 && z <= 3, `Lapisan z di Lv ${lv.level} harus 0..3`);
    if (hx + 2 > maxHx) maxHx = hx + 2;
    if (hy + 2 > maxHy) maxHy = hy + 2;

    // Tidak ada tumpang tindih di z sama
    for (let b = a + 1; b < slots.length; b++) {
      if (slots[b][2] === z) {
        assert(
          Math.abs(slots[b][0] - hx) >= 2 || Math.abs(slots[b][1] - hy) >= 2,
          `Tumpang tindih slot di Lv ${lv.level} z=${z}: (${hx},${hy}) vs (${slots[b][0]},${slots[b][1]})`
        );
      }
    }
    // Penyangga untuk z > 0
    if (z > 0) {
      const supported = slots.some((o) => o[2] === z - 1 && Math.abs(o[0] - hx) < 2 && Math.abs(o[1] - hy) < 2);
      assert(supported, `Slot melayang tanpa penyangga di Lv ${lv.level}: (${hx},${hy},z=${z})`);
    }
  }
  assert(maxHx <= 16, `Lebar layout Lv ${lv.level} terlalu lebar untuk HP: maxHx=${maxHx}`);
  assert(maxHy <= 14, `Tinggi layout Lv ${lv.level} terlalu tinggi untuk HP: maxHy=${maxHy}`);
}
assert.equal(sigSet.size, 50, 'Semua 50 layout harus unik');

/* ---------- 4. Verifikasi Aturan Bebas vs Terkunci ---------- */
{
  // 3 ubin berjejer mendatar di z=0: kiri (0,0), tengah (2,0), kanan (4,0), plus 1 menindih kiri (0,0,z=1)
  const testLv = {
    level: 1, chapter: 1, isBoss: false, name: 'Uji', goal: 'Uji',
    slots: [[0, 0, 0], [2, 0, 0], [4, 0, 0], [0, 0, 1]],
    kindCount: 2, goldPairs: 0, lockPairs: 0, lockSteps: 2, wildPairs: 0, mistTiles: 0,
    hintsMax: 3, shufflesMax: 2, parSec: 30,
  };
  const b = createBoard(testLv);
  const tLeft = b.tiles.find((t) => t.hx === 0 && t.z === 0);
  const tMid = b.tiles.find((t) => t.hx === 2 && t.z === 0);
  const tRight = b.tiles.find((t) => t.hx === 4 && t.z === 0);
  const tTop = b.tiles.find((t) => t.hx === 0 && t.z === 1);

  assert.equal(b.isFree(tTop), true, 'Ubin paling atas harus bebas');
  assert.equal(b.isFree(tRight), true, 'Ubin sisi kanan terbuka harus bebas');
  assert.equal(b.isFree(tLeft), false, 'Ubin yang tertindih lapisan z+1 harus terkunci');
  assert.equal(b.isFree(tMid), false, 'Ubin yang terhimpit kiri & kanan harus terkunci');

  // Hapus ubin atas -> kiri jadi bebas!
  tTop.removed = true;
  assert.equal(b.isFree(tLeft), true, 'Setelah penindih atas dihapus, ubin kiri harus bebas');
  // Hapus ubin kanan -> tengah jadi bebas!
  tRight.removed = true;
  assert.equal(b.isFree(tMid), true, 'Setelah kanan dihapus, ubin tengah harus bebas');
}

/* ---------- 5. Buktikan 50/50 Level Terjamin Bisa Diselesaikan (Solusi Mundur + Agen Nyata) ---------- */
let minWinScore = Infinity;
let maxWinScore = 0;
let totalShufflesNeeded = 0;

for (let i = 0; i < 50; i++) {
  const lv = campaign[i];

  // 5a. Pembuktian matematis: urutan solusi susun mundur langsung menuntaskan papan 100%
  const bProof = createBoard(lv);
  assert.equal(bProof.solution.length, lv.slots.length / 2);
  for (const [idA, idB] of bProof.solution) {
    const a = bProof.getTile(idA);
    const b = bProof.getTile(idB);
    assert(bProof.isFree(a), `Solusi mundur Lv ${lv.level}: ubin ${idA} harus bebas pada gilirannya (lock=${a.lockCount})`);
    assert(bProof.isFree(b), `Solusi mundur Lv ${lv.level}: ubin ${idB} harus bebas pada gilirannya (lock=${b.lockCount})`);
    assert(bProof.canMatch(a, b), `Solusi mundur Lv ${lv.level}: pasangan (${idA},${idB}) harus cocok`);
    const res = bProof.matchPair(idA, idB);
    assert.equal(res.ok, true);
  }
  assert.equal(bProof.remaining, 0, `Solusi mundur Lv ${lv.level} harus menyisakan 0 ubin`);
  assert.equal(bProof.done, true);
  assert.equal(bProof.result, 'win');

  // 5b. Simulasi agen pemain nyata (tanpa mengintip b.solution!) + uji paritas & skor
  let endEvt = null;
  const bPlay = createBoard(lv, (ev, data) => {
    if (ev === 'win') endEvt = data;
  });
  let guard = 0;
  while (!bPlay.done && guard < 200) {
    guard++;
    bPlay.update(1.4); // tempo bermain manusia 1.4 detik per pasang
    const pair = bPlay.chooseBestPair(Math.random, 0.92);
    if (pair) {
      const r1 = bPlay.selectTile(pair[0].id);
      assert(r1.ok);
      const r2 = bPlay.selectTile(pair[1].id);
      assert(r2.ok);
      // Cek invariant paritas wild
      const par = bPlay.getParityInfo();
      assert(par.oddCount <= par.wildCount, `Invariant paritas wild rusak di Lv ${lv.level}`);
      assert.equal((par.wildCount - par.oddCount) % 2, 0, `Selisih paritas wild harus genap di Lv ${lv.level}`);
    } else {
      const okShuf = bPlay.shuffleBoard();
      assert.equal(okShuf, true, `Kocok di Lv ${lv.level} harus selalu berhasil`);
      totalShufflesNeeded++;
      assert(bPlay.findFreePairs().length > 0, `Setelah kocok Lv ${lv.level}, harus ada minimal 1 pasangan bebas`);
    }
  }
  assert.equal(bPlay.done, true, `Agen pemain harus menuntaskan Lv ${lv.level}`);
  assert.equal(bPlay.remaining, 0);
  assert(endEvt && endEvt.stars >= 1 && endEvt.stars <= 3, `Bintang Lv ${lv.level} harus 1..3`);
  assert(endEvt.score >= 1600, `Skor kemenangan Lv ${lv.level} terlalu kecil: ${endEvt.score}`);
  minWinScore = Math.min(minWinScore, endEvt.score);
  maxWinScore = Math.max(maxWinScore, endEvt.score);
}

/* ---------- 6. Uji Spesifik Ubin Emas, Gembok, Kabut, Naga Liar, Kombo, Petunjuk, Kocok ---------- */
// 6a. Ubin Emas (Babak 2 - Lv 11): skor 2x + mengisi ulang bar kombo
{
  const b = createBoard(campaign[10]); // Lv 11
  const goldTiles = b.tiles.filter((t) => t.special === 'gold');
  assert(goldTiles.length >= 2, 'Lv 11 harus memiliki minimal 1 pasang Ubin Emas');
  // Simulasikan kecocokan Emas vs Biasa pada kombo 1
  const [gA, gB] = [goldTiles[0], goldTiles[1]];
  // Bebaskan sementara untuk menguji skor emas
  for (const t of b.tiles) {
    if (t !== gA && t !== gB) t.removed = true;
  }
  b.remaining = 2;
  b.comboTimer = 0.5;
  const res = b.matchPair(gA.id, gB.id);
  assert(res.ok);
  assert(res.pts >= 70, `Pasangan Ubin Emas harus memberi minimal 70 poin dasar, didapat ${res.pts}`);
  assert.equal(b.comboTimer, sim.COMBO_WINDOW, 'Ubin Emas harus mengisi penuh waktu kombo');
}

// 6b. Ubin Gembok (Babak 3 - Lv 21): terkunci saat awal, terbuka otomatis setelah 2 pasang biasa
{
  const b = createBoard(campaign[20]); // Lv 21
  const locked = b.tiles.filter((t) => t.lockCount > 0);
  assert(locked.length >= 2, 'Lv 21 harus memiliki Ubin Gembok');
  assert.equal(b.isFree(locked[0]), false, 'Ubin bergembok tidak boleh bebas');
  const blockedRes = b.selectTile(locked[0].id);
  assert.equal(blockedRes.ok, false);
  assert.equal(blockedRes.reason, 'locked');

  const need = locked[0].lockCount;
  for (let step = 0; step < need; step++) {
    const [idA, idB] = b.solution[step];
    const r = b.matchPair(idA, idB);
    assert.equal(r.ok, true);
  }
  assert.equal(locked[0].lockCount, 0, 'Gembok harus terbuka otomatis setelah pasangan biasa selesai');
}

// 6c. Ubin Kabut & Naga Liar (Babak 4 - Lv 31)
{
  const b = createBoard(campaign[30]); // Lv 31
  const mist = b.tiles.filter((t) => t.special === 'mist');
  const wild = b.tiles.filter((t) => t.kind === WILD_KIND);
  assert(mist.length >= 2, 'Lv 31 harus memiliki Ubin Kabut');
  assert(wild.length >= 2, 'Lv 31 harus memiliki sepasang Naga Liar');
  for (const m of mist) {
    assert.equal(b.isFree(m), false, 'Ubin Kabut awal harus ditempatkan pada posisi belum bebas');
  }
  // Uji Naga Liar bisa cocok dengan ubin biasa & menjaga paritas
  const freeNormal = b.tiles.find((t) => t.kind !== WILD_KIND && b.isFree(t));
  const w1 = wild[0];
  const w2 = wild[1];
  // Kosongkan penghalang di atas w1/w2 supaya bisa diuji langsung
  const bWild = createBoard({
    level: 31, chapter: 4, isBoss: false, name: 'Uji Wild', goal: 'Uji',
    slots: [[0, 0, 0], [4, 0, 0], [0, 4, 0], [4, 4, 0]],
    kindCount: 4, goldPairs: 0, lockPairs: 0, lockSteps: 2, wildPairs: 1, mistTiles: 0,
    hintsMax: 3, shufflesMax: 2, parSec: 30,
  });
  const ws = bWild.tiles.filter((t) => t.kind === WILD_KIND);
  const ns = bWild.tiles.filter((t) => t.kind !== WILD_KIND);
  assert.equal(ws.length, 2);
  assert.equal(ns.length, 2);
  assert.equal(bWild.canMatch(ws[0], ns[0]), true, 'Naga Liar harus bisa dipasangkan dengan ubin biasa');
  assert.equal(bWild.matchPair(ws[0].id, ns[0].id).ok, true);
  assert.equal(bWild.canMatch(ws[1], ns[1]), true, 'Naga Liar kedua harus bisa menuntaskan ubin biasa tersisa');
  assert.equal(bWild.matchPair(ws[1].id, ns[1].id).ok, true);
  assert.equal(bWild.done, true);
  void freeNormal; void w1; void w2;
}

// 6d. Uji Kombo Beruntun, Petunjuk terbatas, & Kocok menghasilkan papan solvable
{
  const b = createBoard(campaign[4]); // Lv 5
  assert.equal(b.hintsLeft, 3);
  assert.equal(b.useHint(), true);
  assert.equal(b.hintsLeft, 2);
  assert(Array.isArray(b.hintPair) && b.hintPair.length === 2);

  // Pasangkan 3 kali berturut-turut dalam jendela kombo -> x1, x2, x3
  for (let k = 0; k < 3; k++) {
    const [idA, idB] = b.solution[k];
    assert.equal(b.matchPair(idA, idB).ok, true);
    assert.equal(b.combo, k + 1);
  }
  // Habiskan jendela kombo -> reset ke 0
  b.update(7.0);
  assert.equal(b.combo, 0);

  // Kocok ulang sisa papan -> buktikan hasil kocok 100% bisa dituntaskan lewat solusi barunya!
  assert.equal(b.shuffleBoard(), true);
  assert.equal(b.shufflesLeft, 1);
  for (const [idA, idB] of b.solution) {
    assert.equal(b.matchPair(idA, idB).ok, true, 'Solusi hasil kocok harus 100% valid');
  }
  assert.equal(b.remaining, 0);
  assert.equal(b.done, true);
}

/* ---------- 7. Verifikasi 4 Skin, Preview Tanpa Path2D, & Scene SVG ---------- */
const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'mahjong-naga');
assert(gameCfg, 'mahjong-naga harus terdaftar di js/config.js');
const expectedSkins = Array.from(gameCfg.skins, (s) => s.id);
assert.deepEqual(expectedSkins, ['dasar', 'perak', 'safir', 'mahkota']);

let registeredSkins = null;
let previewFn = null;
const skinCtx = {
  window: {
    Supis: {
      reducedMotion: false,
      skins: {
        define(gameId, data, preview) {
          assert.equal(gameId, 'mahjong-naga');
          registeredSkins = data;
          previewFn = preview;
        },
      },
    },
  },
};
vm.runInNewContext(skinSource, skinCtx);
assert(registeredSkins && previewFn, 'Skin harus terdaftar lewat Supis.skins.define');
assert.deepEqual(Object.keys(registeredSkins).sort(), expectedSkins.slice().sort());

function createMockCtx() {
  let ops = 0;
  const grad = { addColorStop() { ops++; } };
  const noop = () => { ops++; };
  return {
    get ops() { return ops; },
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, clip: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, ellipse: noop, quadraticCurveTo: noop, rect: noop,
    fill: noop, stroke: noop, fillRect: noop, strokeRect: noop, clearRect: noop,
    drawImage: noop, setLineDash: noop,
    fillText: noop, strokeText: noop,
    measureText: (t) => ({ width: String(t).length * 7 }),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    font: '', textAlign: '', textBaseline: '', lineCap: '', lineJoin: '',
  };
}

for (const id of expectedSkins) {
  const mock = createMockCtx();
  previewFn(mock, 200, 140, id, 1.25);
  assert(mock.ops > 35, `preview() skin ${id} harus menggambar tumpukan ubin secara nyata`);

  skinCtx.window.Supis.reducedMotion = true;
  const mockRm = createMockCtx();
  previewFn(mockRm, 160, 120, id, 3.0);
  assert(mockRm.ops > 30);
  skinCtx.window.Supis.reducedMotion = false;

  const sk = registeredSkins[id];
  const mock2 = createMockCtx();
  for (let k = 0; k <= 20; k++) {
    sk.drawTile(mock2, 20, 20, 52, 64, { kind: k, special: k === 19 ? 'gold' : k === 10 ? 'mist' : null, lockCount: k === 5 ? 2 : 0 }, 1.0, {
      free: k !== 10, selected: k === 0, hinted: k === 1, cursor: k === 2, wildTarget: k === 3, z: 1,
    });
  }
  assert(mock2.ops > 200);
  sk.drawDragonSweep(mock2, { x1: 50, y1: 100, x2: 200, y2: 120, life: 0.25, maxLife: 0.5 }, 1.0);
  const parts = [];
  sk.spawnFx(parts, 120, 140, 'gold', () => 0.4);
  assert(parts.length >= 12);
}

// Uji scene kabinet SVG
let definedScene = null;
const sceneCtx = {
  window: {
    Supis: {
      scenes: {
        kit: {
          WIDE: 'x="-120" y="-75" width="440" height="300"',
          STICK: '<g/>',
          at: (pts, draw) => pts.map(() => draw).join(''),
          buttons: (list) => list.map(() => '<circle/>').join(''),
        },
        define(id, def) {
          assert.equal(id, 'mahjong-naga');
          definedScene = def;
        },
      },
    },
  },
};
vm.runInNewContext(sceneSource, sceneCtx);
assert(definedScene && typeof definedScene.screen === 'function' && typeof definedScene.panel === 'string');
assert(definedScene.screen().includes('<rect'), 'Scene screen harus mengembalikan SVG valid');

/* ---------- 8. Verifikasi Integrasi UI, Suara, supis:skin, & Reset onStart ---------- */
{
  const definedSounds = {};
  const hud = {};
  const listeners = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  const mockCanvas = {
    width: 480, height: 660, style: {},
    addEventListener() {},
    getContext: () => createMockCtx(),
  };

  const uiSandbox = {
    performance: { now: () => 1000 },
    document: {
      addEventListener(ev, fn) { listeners[ev] = fn; },
      createElement() { return { width: 0, height: 0, getContext: () => createMockCtx() }; },
    },
    window: {
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
        sound: {
          define(map) { Object.assign(definedSounds, map); },
          play() {},
        },
        skins: { data: () => registeredSkins.dasar },
        canvas() { return { canvas: mockCanvas, ctx: createMockCtx(), toLogical: (e) => e }; },
        mount(def) {
          mountDef = def;
          return {
            level: 1,
            state: 'playing',
            options: {},
            keys: new Set(),
            stage: {},
            setHud(id, v) { hud[id] = v; },
            onKey() {},
            loop(u, r) { loopUpdate = u; loopRender = r; },
            ready() { if (def.onReady) def.onReady(); },
            finish() {},
          };
        },
      },
    },
  };
  vm.runInNewContext(gameSource, uiSandbox);
  assert.equal(mountDef.campaign.length, 50);
  assert.equal(hud.level, '1/50');
  assert(typeof listeners['supis:skin'] === 'function', 'Game harus mendengarkan event supis:skin');

  for (const cue of ['mn-select', 'mn-deselect', 'mn-match', 'mn-gold', 'mn-unlock', 'mn-wild', 'mn-hint', 'mn-shuffle', 'mn-blocked']) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Cue suara ${cue} harus terdefinisi`);
  }

  mountDef.onStart({ level: 1, reason: 'start' });
  loopUpdate(1 / 60);
  loopRender(1.0);

  mountDef.onStart({ level: 50, reason: 'restart' });
  assert.equal(hud.level, '50/50');
  assert.equal(hud.score, 0, 'Skor harus kembali ke 0 saat onStart');
  assert.equal(hud.tiles, 72, 'Lv 50 harus memuat 72 ubin');
  listeners['supis:skin']();
  loopRender(2.0);
}

const elapsedMs = Date.now() - t0;
console.log(
  `Mahjong Naga OK (${elapsedMs} ms): 50/50 layout unik & 50/50 level tuntas (susun mundur + agen nyata, total kocok ${totalShufflesNeeded}, skor menang ${minWinScore}-${maxWinScore}), aturan bebas/terkunci, Emas/Gembok/Kabut/Naga Liar, kombo/petunjuk/kocok, 4 skin & scene & 9 suara OK.`
);
