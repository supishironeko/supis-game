/* node tests/irama-kilat.js
   Pengujian otomatis Node murni untuk Irama Kilat (< 20 detik):
   - Semua 50 lagu valid unik, durasi 45-75 detik, 5 babak genre berbeda, Bos di 10/20/30/40/50
   - Chart notasi 100% sinkron dengan timeline audio Web Audio (dari satu sumber melodi)
   - Penilaian PAS!/BAGUS/LEWAT untuk ketuk (tap), tahan (hold), dan geser (slide)
   - Gelombang Kilat (Overdrive 2x), kondisi kalah (Semangat 0 & akurasi < 55%)
   - Pembuktian 50/50 lagu BISA DITUNTASKAN dengan bintang 1-3 oleh simulasi agen
   - Perilaku pause/resume audio, visibilitychange, mode sunyi/muted, dan mode bot tanpa Web Audio
   - 4 skin cocok config.js tanpa Path2D + preview (termasuk reducedMotion)
   - Scene SVG, suara, supis:skin, dan reset penuh pada onStart. */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const rootDir = path.join(__dirname, '..');
const gameSource = fs.readFileSync(path.join(rootDir, 'js/games/irama-kilat.js'), 'utf8');
const skinSource = fs.readFileSync(path.join(rootDir, 'js/skins/irama-kilat.js'), 'utf8');
const sceneSource = fs.readFileSync(path.join(rootDir, 'js/scenes/irama-kilat.js'), 'utf8');
const configSource = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(rootDir, 'games/irama-kilat.html'), 'utf8');

const t0 = Date.now();

/* ---------- 1. Muat logika murni game ---------- */
const logicPart = gameSource.split('  /* ---------- Antarmuka ---------- */')[0];
assert(logicPart.length < gameSource.length, 'Pemisah Antarmuka harus ditemukan di irama-kilat.js');

const sim = vm.runInNewContext(
  logicPart +
    '\nreturn { W, H, PERFECT_WIN, GOOD_WIN, MISS_WIN, OVERDRIVE_DURATION, MIN_WIN_ACC, STAR2_ACC, STAR3_ACC, CHAPTERS, campaign, composeSong, createRound }; })()'
);

const {
  PERFECT_WIN, GOOD_WIN, MISS_WIN, CHAPTERS, campaign, composeSong, createRound,
} = sim;

/* ---------- 2. Verifikasi 50 Lagu, Durasi 45-75s, 5 Babak Genre & Bos ---------- */
assert.equal(campaign.length, 50, 'Campaign harus tepat 50 lagu');
assert.equal(new Set(campaign.map((l) => l.name)).size, 50, 'Semua 50 judul lagu harus unik');
assert.equal(new Set(campaign.map((l) => l.goal)).size, 50, 'Semua 50 tujuan lagu harus unik');
assert(!/\bISI\b/.test(htmlSource), 'games/irama-kilat.html tidak boleh menyisakan placeholder ISI');
assert(!/[—–]/.test(htmlSource), 'games/irama-kilat.html tidak boleh memakai tanda pisah panjang');

const expectedGenres = ['koplo', 'gamelan', 'citypop', 'chiptune', 'synthwave'];
assert.deepEqual(Array.from(CHAPTERS, (c) => c.genre), expectedGenres);

const expectedBossNames = {
  10: 'Panggung Koplo Raya',
  20: 'Gema Gong Elektronik',
  30: 'Lampu Kota Tengah Malam',
  40: 'Raja Piksel 8-Bit',
  50: 'Simfoni Kilat Agung',
};

let minDur = Infinity;
let maxDur = 0;
let totalHoldNotes = 0;
let totalSlideNotes = 0;

for (let i = 0; i < campaign.length; i++) {
  const lv = campaign[i];
  const ch = Math.floor(i / 10) + 1;
  assert.equal(lv.level, i + 1, 'Nomor level harus urut 1..50');
  assert.equal(lv.chapter, ch, 'Babak harus 1..5');
  assert.equal(lv.genre, expectedGenres[ch - 1], `Genre Lv ${lv.level} harus ${expectedGenres[ch - 1]}`);
  assert.equal(lv.lanes, lv.level <= 6 ? 3 : 4, `Lv ${lv.level} jumlah jalur harus sesuai (1-6: 3 jalur, 7+: 4 jalur)`);
  assert(!/[—–]/.test(lv.name) && !/[—–]/.test(lv.goal), `Lv ${lv.level} tidak boleh memakai tanda pisah panjang`);

  const song = composeSong(lv);
  assert(song.duration >= 45 && song.duration <= 75, `Durasi Lv ${lv.level} (${lv.name}) = ${song.duration}s harus di rentang 45-75s`);
  if (lv.isBoss) {
    assert.equal(lv.name, expectedBossNames[lv.level], `Nama Bos Lv ${lv.level} harus ${expectedBossNames[lv.level]}`);
    assert(song.duration >= 64 && song.duration <= 75, `Durasi Bos Lv ${lv.level} (${song.duration}s) harus 64-75s`);
  }
  if (song.duration < minDur) minDur = song.duration;
  if (song.duration > maxDur) maxDur = song.duration;

  // Verifikasi sinkronisasi 100%: setiap notasi jatuh bertepatan dengan event 'lead' di audioEvents
  const leadTimes = new Set(
    song.audioEvents.filter((e) => e.part === 'lead').map((e) => e.time.toFixed(3))
  );
  assert(song.notes.length >= 24, `Lv ${lv.level} harus punya cukup notasi (${song.notes.length})`);
  for (let k = 0; k < song.notes.length; k++) {
    const n = song.notes[k];
    assert(leadTimes.has(n.time.toFixed(3)), `Notasi #${k} Lv ${lv.level} pada t=${n.time} harus cocok dengan event audio lead`);
    assert(n.lane >= 0 && n.lane < lv.lanes, `Lane notasi harus valid`);
    if (n.kind === 'hold') {
      assert(n.duration >= 0.24, `Nada hold Lv ${lv.level} harus punya durasi valid`);
      totalHoldNotes++;
    }
    if (n.kind === 'slide') {
      assert(n.targetLane >= 0 && n.targetLane < lv.lanes && n.targetLane !== n.lane, `Nada slide Lv ${lv.level} harus punya targetLane berbeda`);
      totalSlideNotes++;
    }
    if (k > 0) {
      assert(n.time > song.notes[k - 1].time, `Notasi Lv ${lv.level} harus terurut naik`);
    }
  }

  // Pastikan instrumen khas per genre benar-benar ada di audioEvents
  const parts = new Set(song.audioEvents.map((e) => e.part));
  assert(parts.has('lead') && parts.has('bass'), `Lv ${lv.level} harus punya lead & bass`);
  if (lv.genre === 'koplo') assert(parts.has('kendangDut') && parts.has('kendangTak'), `Koplo Lv ${lv.level} harus punya kendangDut & kendangTak`);
  if (lv.genre === 'gamelan') assert(parts.has('gong') && parts.has('bonang'), `Gamelan Lv ${lv.level} harus punya gong & bonang`);
  if (lv.genre === 'chiptune') assert(parts.has('arp') && parts.has('snare'), `Chiptune Lv ${lv.level} harus punya arp & snare`);
  if (lv.genre === 'citypop' || lv.genre === 'synthwave') assert(parts.has('chord') && parts.has('kick'), `${lv.genre} Lv ${lv.level} harus punya chord & kick`);
}
assert(totalHoldNotes > 120, `Kampanye harus mengandung banyak nada hold (${totalHoldNotes})`);
assert(totalSlideNotes > 100, `Kampanye harus mengandung banyak nada slide (${totalSlideNotes})`);

/* ---------- 3. Uji Penilaian PAS! / BAGUS / LEWAT untuk Tap, Hold, Slide & Overdrive ---------- */
{
  const events = [];
  const r = createRound(campaign[24], (name, data) => events.push({ name, data })); // Lv 25 City Pop (punya tap, hold, slide)
  const tapNote = r.notes.find((n) => n.kind === 'tap');
  const holdNote = r.notes.find((n) => n.kind === 'hold');
  const slideNote = r.notes.find((n) => n.kind === 'slide');
  assert(tapNote && holdNote && slideNote, 'Lv 25 harus memiliki tap, hold, dan slide');

  // Uji PAS! pada tapNote
  r.songTime = tapNote.time + 0.02; // dalam +-65ms
  assert.equal(r.pressLane(tapNote.lane), 'perfect');
  r.releaseLane(tapNote.lane);
  assert.equal(tapNote.result, 'perfect');

  // Uji BAGUS pada holdNote + lepas tepat di ujung
  r.songTime = holdNote.time + 0.09; // antara 65ms..135ms
  assert.equal(r.pressLane(holdNote.lane), 'good');
  assert.equal(holdNote.holding, true);
  r.songTime = holdNote.holdEnd - 0.03;
  r.releaseLane(holdNote.lane);
  assert.equal(holdNote.holdDone, true);
  assert(events.some((e) => e.name === 'holdEnd'), 'Melepas hold tepat di ujung harus memicu holdEnd');

  // Uji SLIDE dengan geser sentuh (swipeLane)
  r.songTime = slideNote.time + 0.01;
  assert.equal(r.swipeLane(slideNote.lane, slideNote.targetLane), true);
  assert.equal(slideNote.slideDone, true);
  assert(events.some((e) => e.name === 'slideComplete'), 'Menyelesaikan slide harus memicu slideComplete');

  // Uji LEWAT (miss) pada nada terlewat > MISS_WIN
  const r2 = createRound(campaign[0]);
  const first = r2.notes[0];
  const engBefore = r2.energy;
  r2.songTime = first.time + MISS_WIN + 0.02;
  r2.update(1 / 60);
  assert.equal(first.result, 'miss');
  assert(r2.energy < engBefore, 'LEWAT harus mengurangi Semangat Panggung');

  // Uji Gelombang Kilat (Overdrive 2x) menyala setelah rentetan PAS!
  const r3 = createRound(campaign[0]);
  for (let i = 0; i < 14 && i < r3.notes.length; i++) {
    const n = r3.notes[i];
    r3.songTime = n.time;
    r3.pressLane(n.lane);
    r3.releaseLane(n.lane);
  }
  assert(r3.overdriveCount >= 1 && r3.overdriveTimer > 0, 'Rentetan PAS harus memicu Gelombang Kilat 2x');
}

/* ---------- 4. Uji Kondisi Kalah (Semangat 0 & Akurasi < 55%) ---------- */
{
  let endEnergy = null;
  const rFail = createRound(campaign[0], (n, d) => { if (n === 'end') endEnergy = d; });
  for (let s = 0; s < 60 * 60 && !rFail.done; s++) rFail.update(1 / 60);
  assert.equal(rFail.done, true);
  assert.equal(rFail.result, 'lose');
  assert.equal(rFail.stars, 0);
  assert(endEnergy && endEnergy.result === 'lose', 'Tidak menekan nada harus membuat Semangat habis & kalah');

  // Akurasi < 55% di akhir lagu walau energi masih > 0
  let endAcc = null;
  const rLow = createRound(campaign[0], (n, d) => { if (n === 'end') endAcc = d; });
  for (let i = 0; i < rLow.notes.length; i++) {
    const n = rLow.notes[i];
    rLow.songTime = n.time;
    if (i % 3 === 0) {
      rLow.pressLane(n.lane);
      rLow.releaseLane(n.lane);
      rLow.energy = 80; // jaga energi tidak habis
    } else {
      rLow.songTime = n.time + MISS_WIN + 0.02;
      rLow.update(1 / 60);
      rLow.energy = 80;
    }
  }
  rLow.songTime = rLow.song.duration + 0.05;
  rLow.update(1 / 60);
  assert.equal(rLow.done, true);
  assert.equal(rLow.result, 'lose');
  assert(endAcc && endAcc.accuracy < 55, 'Akurasi di bawah 55% harus kalah');
}

/* ---------- 5. Buktikan 50/50 Lagu BISA DITUNTASKAN dengan Bintang 1-3 ---------- */
function simulateSong(lv, mode) {
  let endData = null;
  const r = createRound(lv, (n, d) => {
    if (n === 'end') {
      assert(!endData, 'Event end hanya boleh terpanggil sekali');
      endData = d;
    }
  });
  let idx = 0;
  const releases = [];
  const step = 1 / 60;
  const maxSteps = Math.ceil((r.song.duration + 2) * 60);

  for (let s = 0; s < maxSteps && !r.done; s++) {
    const now = r.songTime;
    for (let k = releases.length - 1; k >= 0; k--) {
      if (now >= releases[k].at) {
        r.releaseLane(releases[k].lane);
        releases.splice(k, 1);
      }
    }
    while (idx < r.notes.length && r.notes[idx].time <= now + 0.012) {
      const n = r.notes[idx++];
      if (mode === 'star1' && idx % 3 === 0) continue; // ~66% -> 1 bintang
      if (mode === 'star2' && idx % 6 === 0) continue; // ~83% -> 2 bintang
      r.pressLane(n.lane);
      if (n.kind === 'hold') {
        releases.push({ lane: n.lane, at: n.holdEnd - 0.01 });
      } else if (n.kind === 'slide') {
        r.swipeLane(n.lane, n.targetLane);
        releases.push({ lane: n.lane, at: now + 0.04 });
      } else {
        releases.push({ lane: n.lane, at: now + 0.04 });
      }
    }
    r.update(step);
  }
  return { r, endData };
}

let minScore = Infinity;
let maxScore = 0;
let sumScore = 0;

for (let i = 0; i < campaign.length; i++) {
  const lv = campaign[i];
  const { endData } = simulateSong(lv, 'perfect');
  assert(endData && endData.result === 'win', `Lv ${lv.level} (${lv.name}) harus bisa dituntaskan agen`);
  assert.equal(endData.stars, 3, `Simulasi sempurna Lv ${lv.level} harus meraih 3 bintang (acc=${endData.accuracy}%)`);
  assert(endData.score >= 1800 && endData.score <= 4200, `Skor menang Lv ${lv.level} (${endData.score}) harus selaras tarif gold`);
  if (endData.score < minScore) minScore = endData.score;
  if (endData.score > maxScore) maxScore = endData.score;
  sumScore += endData.score;
}

// Uji juga bintang 1 dan bintang 2 pada contoh lagu
const s1 = simulateSong(campaign[0], 'star1').endData;
assert(s1 && s1.result === 'win' && s1.stars === 1, `Simulasi 1 bintang harus menghasilkan bintang 1 (got ${s1 && s1.stars}, acc ${s1 && s1.accuracy})`);
const s2 = simulateSong(campaign[14], 'star2').endData;
assert(s2 && s2.result === 'win' && s2.stars === 2, `Simulasi 2 bintang harus menghasilkan bintang 2 (got ${s2 && s2.stars}, acc ${s2 && s2.accuracy})`);

/* ---------- 6. Verifikasi 4 Skin, Tanpa Path2D, & Preview ---------- */
assert(!/\bPath2D\b/.test(skinSource), 'js/skins/irama-kilat.js tidak boleh menggunakan Path2D');

const cfgCtx = { window: {} };
vm.runInNewContext(configSource, cfgCtx);
const gameCfg = cfgCtx.window.Supis.allGames.find((g) => g.id === 'irama-kilat');
assert(gameCfg, 'irama-kilat harus terdaftar di js/config.js');
const expectedSkins = Array.from(gameCfg.skins, (s) => s.id);
assert.deepEqual(expectedSkins, ['dasar', 'perak', 'safir', 'mahkota']);

let registeredSkins = null;
let previewFn = null;
const skinWin = {
  Supis: {
    reducedMotion: false,
    skins: {
      define(id, data, preview) {
        assert.equal(id, 'irama-kilat');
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
    arc: noop, ellipse: noop, quadraticCurveTo: noop, rect: noop, roundRect: noop,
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
    previewFn(mock, 200, 140, id, 1.8);
    assert(mock.ops > 35, `preview() skin ${id} (reduced=${reduced}) harus menggambar secara nyata`);
  }
  const sk = registeredSkins[id];
  const m2 = createMockCtx();
  sk.drawStage(m2, 480, 680, 2.2, { beatPulse: 0.8, combo: 12, overdrive: true });
  assert(m2.ops > 10, `drawStage skin ${id} harus berjalan normal`);
  const parts = [];
  sk.spawnHitFx(parts, 240, 540, '#ff4fd8', 12, true, () => 0.5);
  assert(parts.length >= 4, `spawnHitFx skin ${id} harus menghasilkan partikel`);
}

/* ---------- 7. Verifikasi Scene SVG ---------- */
let definedScene = null;
const sceneSandbox = {
  Supis: {
    scenes: {
      kit: {
        WIDE: 'x="-120" y="-75" width="440" height="300"',
        at: (pts, draw) => pts.map(() => draw).join(''),
        buttons: (list) => list.map(([x]) => `<ellipse cx="${x}" cy="13" rx="11" ry="6"/>`).join(''),
      },
      define(id, def) {
        assert.equal(id, 'irama-kilat');
        definedScene = def;
      },
    },
  },
};
vm.runInNewContext(sceneSource, sceneSandbox);
assert(definedScene && typeof definedScene.screen === 'function', 'Scene irama-kilat harus punya fungsi screen()');
const svgScreen = definedScene.screen();
assert(svgScreen.includes('<polygon') && svgScreen.includes('class="mv"'), 'Scene SVG harus berisi panggung dan grup .mv');
assert(typeof definedScene.panel === 'string' && definedScene.panel.length > 10, 'Panel SVG kabinet harus terisi');

/* ---------- 8. Verifikasi Audio Pause/Resume, Mode Sunyi, Suara, supis:skin & Reset onStart ---------- */
{
  const definedSounds = {};
  const hud = {};
  const docListeners = {};
  const winListeners = {};
  let mountDef = null;
  let loopUpdate = null;
  let loopRender = null;
  let activeSkinId = 'dasar';
  let isMuted = false;
  let musicVol = 0.5;
  let fakeTime = 10.0;
  let activeOscs = 0;
  let totalStarts = 0;
  let totalStops = 0;

  function makeFakeParam() {
    return { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} };
  }
  const fakeAudioCtx = {
    get currentTime() { return fakeTime; },
    state: 'running',
    sampleRate: 44100,
    resume() { return Promise.resolve(); },
    createGain() { return { gain: makeFakeParam(), connect(d) { return d; }, disconnect() {} }; },
    createBiquadFilter() { return { type: 'lowpass', frequency: makeFakeParam(), Q: makeFakeParam(), connect(d) { return d; }, disconnect() {} }; },
    createOscillator() {
      return {
        type: 'sine', frequency: makeFakeParam(), detune: makeFakeParam(),
        setPeriodicWave() {}, connect(d) { return d; }, disconnect() {},
        start() { activeOscs++; totalStarts++; },
        stop() { totalStops++; if (activeOscs > 0) activeOscs--; },
      };
    },
    createBufferSource() {
      return {
        buffer: null, connect(d) { return d; }, disconnect() {},
        start() { activeOscs++; totalStarts++; },
        stop() { totalStops++; if (activeOscs > 0) activeOscs--; },
      };
    },
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; },
    createPeriodicWave() { return {}; },
  };
  const fakeBus = { connect() {}, disconnect() {} };
  const timers = new Set();

  const uiSandbox = {
    performance: { now: () => fakeTime * 1000 },
    setInterval(fn) { const id = Symbol(); timers.add(id); void fn; return id; },
    clearInterval(id) { timers.delete(id); },
    setTimeout(fn) { fn(); return 1; },
    clearTimeout() {},
    document: {
      hidden: false,
      addEventListener(name, fn) { docListeners[name] = fn; },
    },
    window: {
      addEventListener(name, fn) { winListeners[name] = fn; },
      Supis: {
        reducedMotion: false,
        formatNumber: (n) => String(n),
        sound: {
          define(map) { Object.assign(definedSounds, map); },
          play() {},
          buzz() {},
          get muted() { return isMuted; },
          volume(kind) { return kind === 'music' ? musicVol : 0.8; },
          context() { return fakeAudioCtx; },
          bus() { return fakeBus; },
        },
        skins: { data: () => registeredSkins[activeSkinId] },
        canvas() { return { canvas: { style: {}, addEventListener() {} }, ctx: createMockCtx(), toLogical: (e) => e }; },
        mount(def) {
          mountDef = def;
          return {
            level: 1, state: 'playing', options: {}, keys: new Set(), stage: {},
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
  for (const cue of ['kilat-pas', 'kilat-bagus', 'kilat-slide', 'kilat-hold', 'kilat-lewat', 'kilat-overdrive']) {
    assert(Array.isArray(definedSounds[cue]) && definedSounds[cue].length > 0, `Suara ${cue} harus terdefinisi`);
  }

  // Mulai Lv 10 -> audio scheduler berjalan & menyinkronkan waktu dengan AudioContext
  mountDef.onStart({ level: 10, options: {} });
  assert.equal(hud.level, '10/50');
  assert.equal(hud.score, 0);
  assert(timers.size === 1, 'Scheduler audio harus aktif saat onStart dengan suara menyala');
  fakeTime += 0.5;
  loopUpdate(1 / 60);
  loopRender(1.0);

  // Jeda -> scheduler berhenti & semua voice dihentikan
  mountDef.onPause();
  assert.equal(timers.size, 0, 'onPause wajib menghentikan interval scheduler audio');
  assert.equal(activeOscs, 0, 'onPause wajib menghentikan semua voice Web Audio yang aktif');

  // Lanjut -> scheduler hidup lagi tepat dari posisi terakhir
  mountDef.onResume();
  assert.equal(timers.size, 1, 'onResume wajib menghidupkan kembali scheduler audio');

  // Tab tersembunyi -> berhenti langsung
  uiSandbox.document.hidden = true;
  docListeners.visibilitychange();
  assert.equal(timers.size, 0, 'visibilitychange (hidden) wajib menghentikan audio');
  uiSandbox.document.hidden = false;

  // Mode sunyi (muted) -> tidak membuka scheduler, tapi game tetap maju mulus
  isMuted = true;
  mountDef.onStart({ level: 1, options: {} });
  assert.equal(timers.size, 0, 'Mode muted tidak boleh menjalankan scheduler audio');
  for (let i = 0; i < 60; i++) loopUpdate(1 / 60);
  loopRender(2.0);
  assert.equal(hud.level, '1/50');
  assert.equal(hud.score, 0);

  // Event supis:skin membaca ulang skin
  assert(typeof docListeners['supis:skin'] === 'function');
  activeSkinId = 'mahkota';
  docListeners['supis:skin']({ detail: { game: 'irama-kilat', skin: 'mahkota' } });
  loopRender(2.5);
}

/* ---------- 8b. Setelah geser, kedua jalur harus lepas saat jari diangkat ---------- */
{
  const awal = gameSource.indexOf("  canvas.addEventListener('pointerdown'"), akhir = gameSource.indexOf("  canvas.addEventListener('pointerup'", awal);
  assert(awal > 0 && akhir > awal);
  const sentuh = {}, tekan = new Set();
  const kanvas = { addEventListener(nama, fn) { sentuh[nama] = fn; } };
  const round = { lanes: 3, pressLane: (l) => tekan.add(l), releaseLane: (l) => tekan.delete(l), swipeLane() {} };
  new Function('canvas', 'shell', 'round', 'view', 'pointToLane', 'clamp', 'activePointers', 'TRACK_TOP_Y',
    gameSource.slice(awal, akhir) + 'canvas.lepas = endPointer;'
  )(kanvas, { state: 'playing' }, round, { toLogical: (e) => e }, (p) => Math.floor(p.x / 100), (v, lo, hi) => Math.max(lo, Math.min(hi, v)), new Map(), 0);
  const jari = (id, x) => ({ pointerId: id, x, y: 300, preventDefault() {} });
  sentuh.pointerdown(jari(1, 50));
  sentuh.pointermove(jari(1, 150));
  kanvas.lepas(jari(1, 150));
  assert.equal(tekan.size, 0, 'Jalur asal harus dilepas setelah geser');
  sentuh.pointerdown(jari(1, 50));
  sentuh.pointermove(jari(1, 150));
  sentuh.pointerdown(jari(2, 50));
  kanvas.lepas(jari(1, 150));
  assert(tekan.has(0), 'Jari lain yang masih menahan jalur asal tidak ikut dilepas');
}

/* ---------- 9. Verifikasi Bot (shell.bot) Tanpa Web Audio pada easy / medium / hard ---------- */
const botScores = {};
for (const [lvl, skill] of [['easy', 0.35], ['medium', 0.65], ['hard', 0.92]]) {
  let botFn = null;
  let loopUpdate = null;
  let finished = null;
  let audioOpened = false;
  const botHud = {};
  const botSandbox = {
    performance: { now: () => 1000 },
    setInterval() { return 1; },
    clearInterval() {},
    setTimeout(fn) { fn(); return 1; },
    clearTimeout() {},
    document: { hidden: false, addEventListener() {} },
    window: {
      addEventListener() {},
      Supis: {
        reducedMotion: false,
        bot: { level: lvl, skill },
        formatNumber: (n) => String(n),
        sound: {
          define() {}, play() {}, buzz() {},
          muted: false,
          volume: () => 0.5,
          context() { audioOpened = true; return null; },
          bus() { audioOpened = true; return null; },
        },
        skins: { data: () => registeredSkins.dasar },
        canvas() { return { canvas: { style: {}, addEventListener() {} }, ctx: createMockCtx(), toLogical: (e) => e }; },
        mount(def) {
          return {
            level: 1, state: 'playing', options: {}, keys: new Set(), stage: {},
            bot(fn) { botFn = fn; },
            setHud(id, v) { botHud[id] = v; },
            onKey() {},
            loop(u) { loopUpdate = u; },
            ready() { def.onStart({ level: 1, options: {} }); },
            finish(res) { finished = res; },
          };
        },
      },
    },
  };
  vm.runInNewContext(gameSource, botSandbox);
  assert(typeof botFn === 'function', `shell.bot harus terdaftar untuk ${lvl}`);
  let seed = lvl === 'easy' ? 17 : lvl === 'medium' ? 41 : 97;
  const ai = {
    level: lvl,
    skill,
    rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; },
  };
  for (let step = 0; step < 60 * 55 && !finished; step++) {
    botFn(1 / 60, ai);
    loopUpdate(1 / 60);
  }
  assert.equal(audioOpened, false, `Mode bot (${lvl}) DILARANG membuka Web Audio`);
  const sc = finished ? finished.score : botHud.score;
  assert(sc > 0, `Bot ${lvl} harus mencetak skor > 0`);
  botScores[lvl] = { score: sc, result: finished ? finished.result : 'running', stars: finished ? finished.stars : 0 };
}
assert(botScores.hard.score > botScores.medium.score && botScores.medium.score > botScores.easy.score,
  `Urutan skor AI harus hard > medium > easy (${JSON.stringify(botScores)})`);

const elapsedMs = Date.now() - t0;
assert(elapsedMs < 20000, `Uji Node harus selesai < 20 detik (tercatat ${elapsedMs}ms)`);
console.log(
  `Irama Kilat OK (${elapsedMs}ms): 50/50 lagu valid & tuntas (durasi ${minDur.toFixed(1)}-${maxDur.toFixed(1)}s, skor bintang-3 ${minScore}-${maxScore}, rata-rata ${Math.round(sumScore / 50)}), bot easy=${botScores.easy.score} medium=${botScores.medium.score} hard=${botScores.hard.score}, 4 skin, scene SVG, audio sync & pause/resume lulus.`
);
