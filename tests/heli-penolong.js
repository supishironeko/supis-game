/* node tests/heli-penolong.js
   Pengujian otomatis Node murni untuk Heli Penolong (< 20 detik):
   - 50/50 misi valid unik dalam 5 tempat, Bos di Lv 10/20/30/40/50
   - Fisika naik/turun empuk, miring + auto-stabilizer, angin, bensin, isi ulang di Landasan H & permukaan air
   - Tali penyelamat (winch) angkut warga + antar kombo ke Landasan H
   - Semprotan air pemadam api hingga padam
   - Kondisi kalah (bensin habis, nyawa habis, waktu habis) & tidak menang sendiri saat diam
   - Determinisme battle seed
   - Pembuktian 50/50 misi BISA DITUNTASKAN oleh agen terbang
   - Perbedaan nyata bot easy / medium / hard
   - 4 skin cocok config.js tanpa Path2D + preview (termasuk reducedMotion), scene SVG, suara + loop rotor stop(), & reset onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/heli-penolong.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/heli-penolong.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/heli-penolong.js'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/heli-penolong.html'), 'utf8');

const t0 = Date.now();

/* ---------- 1. Muat logika murni game ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di heli-penolong.js');

function loadSim(customRandom) {
  const ctx = customRandom ? { Math: Object.assign(Object.create(Math), { random: customRandom }) } : {};
  return vm.runInNewContext(
    logicPart +
      '\nreturn { W, H, SKY_TOP, GROUND_Y, MAX_HP, CABIN_CAP, CHAPTERS, campaign, createRound, clamp }; })()',
    ctx
  );
}

const sim = loadSim();
const { SKY_TOP, GROUND_Y, MAX_HP, CHAPTERS, campaign, createRound, clamp } = sim;

/* ---------- 2. Verifikasi 50 Misi, 5 Tempat, Bos, & Teks Bersih ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 misi');
assert.equal(CHAPTERS.length, 5, 'Harus ada 5 tempat berbeda');
assert.equal(new Set(CHAPTERS.map((c) => c.title)).size, 5, 'Semua 5 nama tempat harus unik');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 nama misi harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 tujuan misi harus unik');
assert(!/\bISI\b/.test(htmlSource), 'games/heli-penolong.html tidak boleh menyisakan placeholder ISI');
assert(!/[—–]/.test(htmlSource), 'games/heli-penolong.html tidak boleh memakai tanda pisah panjang');

for (let i = 0; i < campaign.length; i++) {
  const lv = campaign[i];
  assert.equal(lv.level, i + 1, 'Nomor misi harus urut 1..50');
  assert.equal(lv.chapter, Math.floor(i / 10) + 1, 'Babak harus 1..5');
  assert(lv.worldW >= 1100 && lv.worldW <= 1850, `Misi ${lv.level} worldW harus lebih lebar dari kanvas`);
  assert(lv.civilians.length >= 2, `Misi ${lv.level} minimal punya 2 warga`);
  assert(lv.timeLimit >= 75, `Misi ${lv.level} waktu harus wajar`);
  assert(!/[—–]/.test(lv.name) && !/[—–]/.test(lv.goal), `Misi ${lv.level} tidak boleh memakai tanda pisah panjang`);
  for (const pl of lv.platforms) {
    if (pl.kind === 'boat' || pl.kind === 'trawler' || pl.kind === 'ship') {
      assert(pl.y >= GROUND_Y - 50, `Perahu/kapal di Misi ${lv.level} harus mengapung di permukaan air`);
    }
  }
}

for (const bossLv of [10, 20, 30, 40, 50]) {
  const lv = campaign[bossLv - 1];
  assert.equal(lv.isBoss, true, `Misi ${bossLv} harus ditandai isBoss`);
  assert(lv.fires.length >= 2 && lv.fires.every((f) => f.isBossFire), `Bos Lv ${bossLv} harus punya api bos`);
}
assert(campaign[9].risingWater > 0, 'Bos Lv 10 Banjir Bandang Jembatan harus punya air naik (risingWater)');
assert(campaign.slice(20, 30).every((lv) => lv.windBase >= 35), 'Babak 3 Gunung Salju harus punya angin gunung terasa');
assert(campaign.slice(30, 40).every((lv) => lv.hasWater), 'Babak 4 Laut Badai harus memiliki permukaan air');

/* ---------- 3. Uji Fisika Terbang, Auto-Stabilizer, Angin, Bensin & Isi Ulang ---------- */
{
  const r = createRound(campaign[0]);
  assert.equal(r.heli.grounded, true, 'Helikopter mulai mendarat di Landasan H');
  const startY = r.heli.y;
  const startX = r.heli.x;

  // Tahan NAIK 0.6 detik -> naik halus & konsumsi bensin
  r.setControl({ thrust: true, steer: 0, spray: false });
  for (let i = 0; i < 36; i++) r.update(1 / 60);
  assert(r.heli.y < startY - 40, 'Tahan NAIK harus mengangkat helikopter');
  assert(r.heli.grounded === false, 'Helikopter harus terangkat dari landasan');
  assert(r.fuel < 100, 'Terbang harus mengurangi bensin perlahan');

  // Lepas NAIK 1.0 detik -> cepat berhenti naik dan turun perlahan (redaman vertikal, tidak jatuh seperti batu)
  r.setControl({ thrust: false, steer: 0 });
  for (let i = 0; i < 60; i++) r.update(1 / 60);
  assert(r.heli.vy > 0 && r.heli.vy <= 135, `Saat lepas NAIK, helikopter harus turun terkendali (vy=${r.heli.vy})`);

  // Miring kanan 0.5 detik -> bergerak ke kanan & tilt positif
  r.setControl({ thrust: true, steer: 1 });
  for (let i = 0; i < 30; i++) r.update(1 / 60);
  assert(r.heli.x > startX + 20, 'Miring kanan harus menggerakkan helikopter ke kanan');
  assert(r.heli.tilt > 0.08, 'Miring kanan harus memiringkan badan helikopter (pitch tilt)');

  // Lepas miring -> auto-stabilizer meredam kecepatan horisontal & meluruskan badan
  const peakVx = r.heli.vx;
  r.setControl({ thrust: true, steer: 0 });
  for (let i = 0; i < 30; i++) r.update(1 / 60);
  assert(Math.abs(r.heli.vx) < Math.abs(peakVx) * 0.5, 'Auto-stabilizer harus meredam kecepatan horisontal');
  assert(Math.abs(r.heli.tilt) < 0.08, 'Auto-stabilizer harus meluruskan kemiringan badan');

  // Mendarat di Landasan H -> isi penuh bensin & air
  r.heli.x = r.pad.x + r.pad.w * 0.5;
  r.heli.y = r.pad.y - 34;
  r.heli.vx = 0;
  r.heli.vy = 40;
  r.fuel = 40;
  r.water = 35;
  r.setControl({ thrust: false, steer: 0 });
  for (let i = 0; i < 70; i++) r.update(1 / 60);
  assert.equal(r.heli.grounded, true, 'Helikopter harus mendarat mulus di Landasan H');
  assert(r.fuel >= 99 && r.water >= 99, 'Mendarat di Landasan H harus mengisi penuh bensin dan air');

  // Angin dinamis berubah di Gunung Salju
  let windChanged = false;
  const rw = createRound(campaign[22], (ev) => { if (ev === 'wind') windChanged = true; });
  for (let i = 0; i < 60 * 10 && !windChanged; i++) rw.update(1 / 60);
  assert.equal(windChanged, true, 'Angin gunung harus berubah secara dinamis');

  // Isi ulang air dari permukaan air di Babak 1
  const rWater = createRound(campaign[7]);
  rWater.water = 45;
  rWater.heli.grounded = false;
  rWater.heli.x = rWater.pad.x + rWater.pad.w + 90;
  rWater.heli.y = rWater.waterLevel - 22;
  rWater.heli.vx = 0;
  rWater.heli.vy = 10;
  rWater.setControl({ thrust: true, steer: 0 });
  for (let i = 0; i < 15; i++) {
    rWater.heli.y = rWater.waterLevel - 22;
    rWater.heli.vy = 10;
    rWater.update(1 / 60);
  }
  assert(rWater.water > 55, 'Meluncur dekat permukaan air harus mengisi tangki air');
}

/* ---------- 4. Uji Tali Penyelamat (Winch), Antar Kombo & Semprotan Air Pemadam ---------- */
{
  const events = [];
  const r = createRound(campaign[6], (name, data) => events.push({ name, data })); // Lv 7: 3 warga + 1 api

  // Angkat 2 warga sekaligus untuk membuktikan kombo antar
  for (let idx = 0; idx < 2; idx++) {
    const cv = r.civilians[idx];
    const hoverX = cv.x;
    const hoverY = cv.y - 75;
    r.heli.grounded = false;
    for (let s = 0; s < 90 && cv.state !== 'onboard'; s++) {
      r.heli.x = hoverX;
      r.heli.y = hoverY;
      r.heli.vx = 0;
      r.heli.vy = 0;
      r.setControl({ thrust: true, steer: 0, spray: false });
      r.update(1 / 60);
    }
    assert.equal(cv.state, 'onboard', `Warga #${idx + 1} harus berhasil diangkat tali ke kabin`);
  }
  assert.equal(r.cabin, 2, 'Kabin harus berisi 2 warga');
  assert(events.some((e) => e.name === 'winch'), 'Event winch harus terpanggil');
  assert(events.some((e) => e.name === 'rescue'), 'Event rescue harus terpanggil');

  // Antar 2 warga ke Landasan H -> skor naik + bonus kombo
  const scoreBeforeDrop = r.score;
  r.heli.x = r.pad.x + r.pad.w * 0.5;
  r.heli.y = r.pad.y - 30;
  r.heli.vx = 0;
  r.heli.vy = 35;
  r.setControl({ thrust: false, steer: 0, spray: false });
  for (let s = 0; s < 30; s++) r.update(1 / 60);
  assert.equal(r.cabin, 0, 'Semua warga di kabin harus turun di Landasan H');
  assert.equal(r.rescued, 2, 'Jumlah warga selamat harus 2');
  assert(r.score >= scoreBeforeDrop + 520, 'Antar 2 warga sekaligus harus memberi bonus kombo (+520)');

  // Padamkan api dengan tombol AIR eksplisit (matikan autoSpray untuk uji tombol manual)
  const fire = r.fires[0];
  r.heli.grounded = false;
  r.heli.x = fire.x;
  r.heli.y = fire.y - 100;
  r.heli.vx = 0;
  r.heli.vy = 0;
  r.wind.x = 0;
  r.wind.targetX = 0;
  for (let s = 0; s < 240 && !fire.extinguished; s++) {
    r.heli.x = fire.x;
    r.heli.y = fire.y - 100;
    r.heli.vx = 0;
    r.heli.vy = 0;
    r.setControl({ thrust: true, steer: 0, spray: true, autoSpray: false });
    r.update(1 / 60);
  }
  assert.equal(fire.extinguished, true, 'Semprotan air pemadam harus memadamkan titik api');
  assert.equal(r.extinguished, 1, 'Jumlah api padam harus bertambah');
  assert(events.some((e) => e.name === 'extinguish'), 'Event extinguish harus terpanggil');
}

/* ---------- 5. Uji Kondisi Kalah (Bensin Habis, Nyawa Habis, Waktu Habis) & Diam Tidak Menang ---------- */
{
  // Kalah karena bensin habis di udara
  const rFuel = createRound(campaign[0]);
  rFuel.heli.grounded = false;
  rFuel.heli.x = rFuel.pad.x + rFuel.pad.w + 150;
  rFuel.heli.y = 220;
  rFuel.fuel = 0;
  for (let i = 0; i < 180 && !rFuel.done; i++) rFuel.update(1 / 60);
  assert.equal(rFuel.done, true);
  assert.equal(rFuel.result, 'lose', 'Bensin habis di udara harus menyebabkan kalah');

  // Kalah karena ketahanan 3 bar habis
  const rHp = createRound(campaign[5]);
  const fire = rHp.fires[0];
  for (let k = 0; k < MAX_HP && !rHp.done; k++) {
    rHp.heli.grounded = false;
    rHp.heli.invuln = 0;
    rHp.heli.x = fire.x;
    rHp.heli.y = fire.y - 26;
    rHp.heli.vx = 0;
    rHp.heli.vy = 0;
    rHp.update(1 / 60);
  }
  assert.equal(rHp.done, true);
  assert.equal(rHp.result, 'lose', 'Nyawa habis harus menyebabkan kalah');

  // Kalah karena waktu habis
  const rTime = createRound(campaign[0]);
  rTime.timeLeft = 0.05;
  rTime.update(0.1);
  assert.equal(rTime.done, true);
  assert.equal(rTime.result, 'lose', 'Waktu habis harus menyebabkan kalah');

  // Diam saja tanpa input tidak boleh menang atau cetak skor
  const rIdle = createRound(campaign[0]);
  while (!rIdle.done) rIdle.update(1 / 60);
  assert.equal(rIdle.result, 'lose', 'Diam tanpa input tidak boleh menang');
  assert.equal(rIdle.score, 0, 'Diam tanpa input tidak boleh mencetak skor');
}

/* ---------- 6. Uji Determinisme Battle Seed ---------- */
{
  function makeRng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const simA = loadSim(makeRng(77777));
  const simB = loadSim(makeRng(77777));
  const rA = simA.createRound(simA.campaign[24]);
  const rB = simB.createRound(simB.campaign[24]);
  for (let i = 0; i < 360; i++) {
    const ctrl = { steer: i % 90 < 45 ? 0.8 : -0.5, thrust: i % 4 !== 0, spray: i % 20 < 5 };
    rA.setControl(ctrl);
    rB.setControl(ctrl);
    rA.update(1 / 60);
    rB.update(1 / 60);
  }
  assert.equal(rA.heli.x, rB.heli.x, 'Seed battle sama harus menghasilkan posisi X identik');
  assert.equal(rA.heli.y, rB.heli.y, 'Seed battle sama harus menghasilkan posisi Y identik');
  assert.equal(rA.wind.x, rB.wind.x, 'Seed battle sama harus menghasilkan angin identik');
  assert.equal(rA.score, rB.score, 'Seed battle sama harus menghasilkan skor identik');

  // Cara bermain tidak boleh mengubah cuaca: satu pemain menyiram terus, lawannya tidak pernah.
  for (const n of [6, 14, 24, 39, 49]) {
    const windOf = (spray) => {
      const sim = loadSim(makeRng(4242));
      const r = sim.createRound(sim.campaign[n]);
      const log = [];
      let wet = 0;
      for (let i = 0; i < 60 * 40; i++) {
        r.setControl({ steer: 0, thrust: i % 3 !== 0, spray });
        const water = r.water;
        r.update(1 / 60);
        if (r.water < water) wet++;
        log.push(r.wind.targetX);
      }
      return { log, wet };
    };
    const wet = windOf(true);
    const dry = windOf(false);
    assert.ok(wet.wet > 0, `Lv ${n + 1}: air harus benar-benar tersiram dalam uji ini`);
    assert.ok(new Set(wet.log).size > 1, `Lv ${n + 1}: angin harus sempat berubah`);
    assert.deepEqual(wet.log, dry.log, `Lv ${n + 1}: menyiram air tidak boleh mengubah angin lawan`);
  }
}

/* ---------- 7. Buktikan SEMUA 50/50 Misi Bisa Ditamatkan Agen Terbang ---------- */
function flyAgent(lv) {
  let endData = null;
  const r = createRound(lv, (ev, data) => {
    if (ev === 'end') {
      assert(!endData, 'Event end hanya boleh terpanggil sekali');
      endData = data;
    }
  });
  const maxSteps = Math.ceil((lv.timeLimit + 2) * 60);
  for (let step = 0; step < maxSteps && !r.done; step++) {
    const h = r.heli;
    const padCx = r.pad.x + r.pad.w * 0.5;
    const waiting = r.civilians.filter((c) => c.state === 'waiting' || c.state === 'hoisting');
    const activeFires = r.fires.filter((f) => !f.extinguished);

    const needPad =
      r.fuel < 28 ||
      r.cabin >= r.cabinCap ||
      (r.cabin > 0 && waiting.length === 0) ||
      (activeFires.length > 0 && r.water < 18) ||
      (h.grounded && (r.fuel < 92 || (activeFires.length > 0 && r.water < 92)));

    let goalX = padCx;
    let goalY = r.pad.y - 24;
    let mode = 'pad';

    if (!needPad) {
      let bestFire = null;
      let bestFireD = Infinity;
      if (r.water >= 18) {
        for (const f of activeFires) {
          const d = Math.abs(f.x - h.x);
          if (d < bestFireD) { bestFireD = d; bestFire = f; }
        }
      }
      let bestCiv = null;
      let bestCivD = Infinity;
      if (r.cabin < r.cabinCap) {
        for (const c of waiting) {
          const d = Math.abs(c.x - h.x);
          if (d < bestCivD) { bestCivD = d; bestCiv = c; }
        }
      }
      if (bestFire && (!bestCiv || bestFireD < bestCivD)) {
        mode = 'fire';
        goalX = bestFire.x;
        goalY = bestFire.y - 102;
      } else if (bestCiv) {
        mode = 'civ';
        goalX = bestCiv.x;
        goalY = bestCiv.y - 76;
      }
    }

    const distX = Math.abs(goalX - h.x);
    let safeY = goalY;
    if (distX > 65) {
      let topY = GROUND_Y;
      const minX = Math.min(h.x, goalX) - 24;
      const maxX = Math.max(h.x, goalX) + 24;
      for (const pl of r.platforms) {
        if (pl.x + pl.w > minX && pl.x < maxX && pl.y < topY) topY = pl.y;
      }
      safeY = Math.min(safeY, topY - 78);
    }
    safeY = clamp(safeY, SKY_TOP + 38, GROUND_Y - 34);

    const steer = clamp((goalX - h.x - h.vx * 0.44) / 56, -1, 1);
    let thrust = false;
    if (mode === 'pad' && distX < 32) {
      thrust = h.grounded ? false : h.vy > 80;
    } else {
      const wantVy = clamp((safeY - h.y) * 3.2, -175, 125);
      thrust = h.vy > wantVy - 6;
    }

    r.setControl({
      steer,
      thrust,
      spray: mode === 'fire' && distX < 52 && r.water > 0,
      autoSpray: true,
    });
    r.update(1 / 60);
  }
  return { r, endData };
}

let sumScore = 0;
let minScore = Infinity;
let maxScore = 0;
for (let i = 0; i < campaign.length; i++) {
  const lv = campaign[i];
  const { endData } = flyAgent(lv);
  assert(endData && endData.result === 'win', `Misi ${lv.level} (${lv.name}) harus bisa ditamatkan agen terbang (alasan: ${endData ? endData.reason : 'timeout'})`);
  assert(endData.stars >= 1 && endData.stars <= 3, `Bintang Misi ${lv.level} harus 1..3`);
  assert(Number.isSafeInteger(endData.score) && endData.score >= 1400, `Skor menang Misi ${lv.level} terlalu rendah (${endData.score})`);
  sumScore += endData.score;
  if (endData.score < minScore) minScore = endData.score;
  if (endData.score > maxScore) maxScore = endData.score;
}
const avgScore = Math.round(sumScore / campaign.length);

/* ---------- 8. Verifikasi 4 Skin Tanpa Path2D + Preview ---------- */
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/heli-penolong.js tidak boleh menggunakan Path2D');

const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'heli-penolong');
assert(gameCfg, 'heli-penolong harus terdaftar di js/config.js');
const expectedSkins = Array.from(gameCfg.skins, (s) => s.id);
assert.deepEqual(expectedSkins, ['dasar', 'perak', 'safir', 'mahkota']);

let registeredSkins = null;
let previewFn = null;
const skinWin = {
  Supis: {
    reducedMotion: false,
    skins: {
      define(id, data, preview) {
        assert.equal(id, 'heli-penolong');
        registeredSkins = data;
        previewFn = preview;
      },
    },
  },
};
vm.runInNewContext(skinSource, { window: skinWin });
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
    fill: noop, stroke: noop, fillRect: noop, strokeRect: noop,
    fillText: noop, strokeText: noop, drawImage: noop, setLineDash: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    lineCap: 'butt', lineJoin: 'miter', font: '', textAlign: 'left', textBaseline: 'alphabetic',
  };
}

for (const id of expectedSkins) {
  for (const reduced of [false, true]) {
    skinWin.Supis.reducedMotion = reduced;
    const mock = createMockCtx();
    previewFn(mock, 200, 140, id, 1.4);
    assert(mock.ops > 25, `preview() skin ${id} (reduced=${reduced}) harus menggambar secara nyata`);
  }
  const sk = registeredSkins[id];
  const m2 = createMockCtx();
  sk.drawHeli(m2, 240, 260, 0.12, 1, 1.0, 2.0, { thrust: true, onboard: 2 });
  assert(m2.ops > 20, `drawHeli skin ${id} harus menggambar helikopter`);
  const parts = [];
  sk.spawnFx(parts, 200, 200, () => 0.5);
  assert(parts.length >= 5, `spawnFx skin ${id} harus menghasilkan partikel`);
}

/* ---------- 9. Verifikasi Scene SVG ---------- */
let definedScene = null;
const sceneSandbox = {
  Supis: {
    scenes: {
      kit: {
        WIDE: 'x="-120" y="-75" width="440" height="300"',
        STICK: '<circle cx="34" cy="0" r="9"/>',
        at: (pts, draw) => pts.map(() => draw).join(''),
        buttons: (list) => list.map(([x]) => `<ellipse cx="${x}" cy="13" rx="11" ry="6"/>`).join(''),
      },
      define(id, def) {
        assert.equal(id, 'heli-penolong');
        definedScene = def;
      },
    },
  },
};
vm.runInNewContext(sceneSource, sceneSandbox);
assert(definedScene && typeof definedScene.screen === 'function', 'Scene heli-penolong harus mendefinisikan screen()');
const svgScreen = definedScene.screen();
assert(svgScreen.includes('class="mv"') && svgScreen.includes('>H<'), 'Scene SVG harus berisi helikopter (.mv) dan landasan H');
assert(typeof definedScene.panel === 'string' && definedScene.panel.length > 10, 'Panel SVG kabinet harus terisi');

/* ---------- 10. Verifikasi UI, Suara, Loop Rotor stop(), supis:skin & Reset onStart ---------- */
{
  const definedSounds = {};
  const definedLoops = {};
  let loopStarts = 0;
  let loopStops = 0;
  const hud = {};
  const docListeners = {};
  const winListeners = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  let activeSkinId = 'dasar';

  const uiSandbox = {
    performance: { now: () => 1000 },
    addEventListener(name, fn) { winListeners[name] = fn; },
    document: {
      hidden: false,
      addEventListener(name, fn) { docListeners[name] = fn; },
      createElement() { return { width: 480, height: 680, getContext: () => createMockCtx() }; },
    },
    window: {
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
        sound: {
          define(map) { Object.assign(definedSounds, map); },
          defineLoops(map) { Object.assign(definedLoops, map); },
          loop() {
            loopStarts += 1;
            return {
              set() {},
              stop() { loopStops += 1; },
            };
          },
          play() {},
          buzz() {},
        },
        skins: { data: () => registeredSkins[activeSkinId] },
        canvas() { return { canvas: { style: {}, addEventListener() {} }, ctx: createMockCtx(), toLogical: (e) => e }; },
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
  assert(definedLoops['heli-rotor'], 'Loop suara heli-rotor harus terdefinisi');
  for (const cue of ['heli-winch', 'heli-rescue', 'heli-drop', 'heli-combo', 'heli-spray', 'heli-extinguish', 'heli-refuel', 'heli-bump']) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Suara ${cue} harus terdefinisi`);
  }

  assert(typeof docListeners['supis:skin'] === 'function', 'Game harus mendengarkan event supis:skin');
  activeSkinId = 'mahkota';
  docListeners['supis:skin']({ detail: { game: 'heli-penolong', id: 'mahkota' } });

  // Uji onStart -> loop rotor mulai, onPause -> loop rotor berhenti, onResume -> mulai lagi, visibilitychange -> berhenti!
  mountDef.onStart({ level: 10, options: {} });
  assert.equal(hud.level, '10/50');
  assert.equal(hud.score, 0);
  assert.equal(loopStarts, 1);
  loopUpdate(1 / 60);
  loopRender(1.2);
  mountDef.onPause();
  assert.equal(loopStops, 1, 'onPause wajib menghentikan loop rotor');
  mountDef.onResume();
  assert.equal(loopStarts, 2);
  uiSandbox.document.hidden = true;
  docListeners.visibilitychange();
  assert.equal(loopStops, 2, 'visibilitychange hidden wajib menghentikan loop rotor');

  mountDef.onStart({ level: 1, options: {} });
  assert.equal(hud.level, '1/50');
  assert.equal(hud.score, 0);
  mountDef.onReady();
  assert.equal(loopStops, 3, 'onReady wajib menghentikan loop rotor');
}

/* ---------- 11. Verifikasi Otak AI (shell.bot) & Perbedaan Nyata easy / medium / hard ---------- */
const botStats = {};
for (const [lvl, skill] of [['easy', 0.35], ['medium', 0.65], ['hard', 0.92]]) {
  let botFn = null;
  let loopUpdate = null;
  let finished = null;
  const botHud = {};
  const botSandbox = {
    performance: { now: () => 1000 },
    addEventListener() {},
    document: {
      hidden: false,
      addEventListener() {},
      createElement() { return { width: 480, height: 680, getContext: () => createMockCtx() }; },
    },
    window: {
      Supis: {
        reducedMotion: false,
        bot: { level: lvl, skill },
        formatNumber: (n) => String(n),
        sound: { define() {}, defineLoops() {}, loop: () => ({ set() {}, stop() {} }), play() {}, buzz() {} },
        skins: { data: () => registeredSkins.dasar },
        canvas() { return { canvas: { style: {}, addEventListener() {} }, ctx: createMockCtx(), toLogical: (e) => e }; },
        mount(def) {
          return {
            level: 7,
            state: 'playing',
            options: {},
            keys: new Set(),
            stage: {},
            bot(fn) { botFn = fn; },
            setHud(id, v) { botHud[id] = v; },
            onKey() {},
            loop(u) { loopUpdate = u; },
            ready() { def.onStart({ level: 7, options: {} }); },
            finish(res) { finished = res; },
          };
        },
      },
    },
  };
  vm.runInNewContext(gameSource, botSandbox);
  assert(typeof botFn === 'function', `shell.bot harus terdaftar untuk tingkat ${lvl}`);

  let seed = 4242;
  const ai = {
    level: lvl,
    skill,
    rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; },
  };
  let steps = 0;
  // Uji jendela 25 detik (seperti di tests/bot.js)
  for (let step = 0; step < 60 * 25 && !finished; step++) {
    steps = step + 1;
    botFn(1 / 60, ai);
    loopUpdate(1 / 60);
  }
  const sc = finished ? finished.score : botHud.score;
  assert(sc > 0, `Bot ${lvl} harus mencetak skor > 0 dalam 25 detik`);
  botStats[lvl] = { score: sc, finished: Boolean(finished && finished.result === 'win'), steps };
}
assert(
  botStats.hard.score > botStats.medium.score * 0.95 && botStats.medium.score > botStats.easy.score,
  `Bot easy < medium <= hard harus terlihat nyata (${JSON.stringify(botStats)})`
);

const elapsedMs = Date.now() - t0;
assert(elapsedMs < 20000, `Uji Node harus selesai < 20 detik (tercatat ${elapsedMs}ms)`);
console.log(
  `Heli Penolong OK (${elapsedMs}ms): 50/50 misi valid & tuntas (skor rata-rata ${avgScore}, rentang ${minScore}-${maxScore}), ` +
  `bot easy=${botStats.easy.score} medium=${botStats.medium.score} hard=${botStats.hard.score}, 4 skin, scene SVG, suara+loop rotor, & reset onStart lulus.`
);
