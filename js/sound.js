/* Efek suara SUPIS GAME. Semuanya disintesis dengan Web Audio, jadi tidak ada file suara yang diunduh. */
(function () {
  'use strict';

  const Supis = window.Supis;

  /* Satu suara = daftar nada: [bentuk gelombang, frekuensi awal, frekuensi akhir, durasi, volume, jeda mulai].
     Untuk 'noise' (desis), frekuensi adalah titik filter: rendah terdengar berat, tinggi terdengar tajam. */
  const SOUNDS = {
    // Tombol dan alur permainan
    click: [['triangle', 700, 500, 0.05, 0.3, 0]],
    start: [['square', 988, 988, 0.07, 0.13, 0], ['square', 1319, 1319, 0.24, 0.13, 0.07]],
    pause: [['triangle', 660, 660, 0.08, 0.3, 0], ['triangle', 440, 440, 0.13, 0.3, 0.08]],
    resume: [['triangle', 440, 440, 0.08, 0.3, 0], ['triangle', 660, 660, 0.13, 0.3, 0.08]],
    error: [['square', 180, 140, 0.09, 0.14, 0], ['square', 150, 120, 0.12, 0.14, 0.1]],
    levelup: [['square', 523, 523, 0.08, 0.12, 0], ['square', 659, 659, 0.08, 0.12, 0.08], ['square', 784, 784, 0.08, 0.12, 0.16], ['square', 1047, 1047, 0.18, 0.12, 0.24]],

    // Akhir ronde
    win: [['square', 523, 523, 0.1, 0.13, 0], ['square', 659, 659, 0.1, 0.13, 0.1], ['square', 784, 784, 0.1, 0.13, 0.2], ['square', 1047, 1047, 0.34, 0.13, 0.3], ['triangle', 262, 262, 0.34, 0.26, 0.3]],
    streak: [['triangle', 587, 587, 0.06, 0.24, 0], ['triangle', 740, 740, 0.06, 0.25, 0.055], ['square', 880, 880, 0.07, 0.12, 0.11], ['square', 1175, 1175, 0.16, 0.14, 0.165], ['sine', 1760, 1760, 0.2, 0.14, 0.22]],
    boss: [['square', 523, 523, 0.08, 0.13, 0], ['square', 659, 659, 0.08, 0.13, 0.085], ['square', 784, 784, 0.08, 0.13, 0.17], ['square', 1047, 1047, 0.14, 0.14, 0.255], ['square', 988, 988, 0.08, 0.12, 0.41], ['square', 1047, 1047, 0.08, 0.12, 0.495], ['square', 1319, 1319, 0.42, 0.15, 0.58], ['triangle', 523, 523, 0.42, 0.28, 0.58], ['triangle', 784, 784, 0.42, 0.22, 0.58], ['sine', 1568, 1568, 0.36, 0.16, 0.62]],
    record: [['square', 784, 784, 0.09, 0.13, 0], ['square', 784, 784, 0.09, 0.13, 0.11], ['square', 1047, 1047, 0.16, 0.13, 0.22], ['square', 988, 988, 0.09, 0.13, 0.4], ['square', 1319, 1319, 0.42, 0.13, 0.5], ['triangle', 330, 330, 0.42, 0.28, 0.5]],
    lose: [['triangle', 392, 392, 0.15, 0.36, 0], ['triangle', 330, 330, 0.15, 0.36, 0.16], ['triangle', 262, 262, 0.15, 0.36, 0.32], ['triangle', 196, 165, 0.42, 0.36, 0.48]],
    draw: [['triangle', 440, 440, 0.12, 0.32, 0], ['triangle', 440, 440, 0.2, 0.32, 0.16]],

    // Gold dan toko
    gold: [['square', 1568, 1568, 0.05, 0.08, 0], ['noise', 6500, 5200, 0.03, 0.14, 0], ['square', 1976, 1976, 0.05, 0.08, 0.07], ['triangle', 2349, 2349, 0.07, 0.2, 0.13], ['square', 1760, 1760, 0.05, 0.08, 0.2], ['noise', 7000, 5600, 0.03, 0.12, 0.2], ['square', 2093, 2093, 0.05, 0.08, 0.26], ['triangle', 2637, 2637, 0.07, 0.2, 0.32], ['square', 2093, 2093, 0.06, 0.08, 0.39], ['triangle', 3136, 3136, 0.24, 0.2, 0.45]],
    buy: [['noise', 3200, 1400, 0.05, 0.3, 0], ['square', 2093, 2093, 0.06, 0.1, 0.04], ['square', 2637, 2637, 0.14, 0.1, 0.1], ['square', 659, 659, 0.08, 0.12, 0.26], ['square', 784, 784, 0.08, 0.12, 0.35], ['square', 1047, 1047, 0.08, 0.12, 0.44], ['square', 1319, 1319, 0.36, 0.12, 0.54], ['triangle', 523, 523, 0.36, 0.26, 0.54], ['triangle', 784, 784, 0.36, 0.2, 0.54]],

    // Orbit Rona
    'orbit-shot': [['triangle', 860, 380, 0.09, 0.25, 0], ['sine', 1760, 1350, 0.06, 0.09, 0]],
    'orbit-pop': [['sine', 784, 880, 0.12, 0.22, 0], ['triangle', 1319, 1319, 0.17, 0.15, 0.04]],
    'orbit-chain': [['triangle', 988, 988, 0.14, 0.23, 0], ['triangle', 1319, 1319, 0.18, 0.21, 0.055], ['sine', 1976, 1976, 0.29, 0.18, 0.11]],
    'orbit-power': [['noise', 700, 3200, 0.28, 0.19, 0], ['triangle', 260, 784, 0.23, 0.3, 0], ['sine', 1568, 1568, 0.23, 0.17, 0.18]],

    // Raja Palung
    fishBite: [['sine', 360, 900, 0.09, 0.24, 0], ['sine', 540, 1050, 0.07, 0.13, 0.045]],
    fishDash: [['noise', 280, 1600, 0.21, 0.47, 0], ['sine', 124, 420, 0.17, 0.21, 0]],
    fishGrow: [['triangle', 294, 440, 0.15, 0.28, 0], ['sine', 440, 880, 0.17, 0.25, 0.1], ['triangle', 587, 1175, 0.24, 0.25, 0.21], ['sine', 880, 1760, 0.24, 0.16, 0.32]],
    fishHit: [['noise', 1100, 120, 0.2, 0.45, 0], ['triangle', 245, 60, 0.28, 0.35, 0]],

    // Embun Langit
    'dew-cut': [['noise', 5200, 2100, 0.05, 0.19, 0], ['triangle', 620, 392, 0.15, 0.28, 0]],
    'dew-star': [['sine', 1175, 1175, 0.22, 0.2, 0], ['sine', 1760, 1760, 0.26, 0.16, 0.06]],
    'dew-bloom': [['triangle', 523, 523, 0.25, 0.23, 0], ['sine', 784, 784, 0.24, 0.18, 0.08], ['sine', 1047, 1047, 0.39, 0.19, 0.16], ['triangle', 1568, 1568, 0.35, 0.13, 0.24]],
    'dew-spring': [['triangle', 210, 620, 0.13, 0.24, 0], ['sine', 640, 540, 0.09, 0.18, 0.09]],

    // Snake
    turn: [['triangle', 300, 360, 0.05, 0.17, 0]],
    eat: [['noise', 2600, 1200, 0.05, 0.2, 0], ['square', 440, 880, 0.1, 0.12, 0.02]],
    sparkle: [['triangle', 1319, 1319, 0.07, 0.2, 0], ['triangle', 1760, 1760, 0.07, 0.2, 0.07], ['triangle', 2093, 2093, 0.14, 0.2, 0.14]],
    coin: [['square', 988, 988, 0.07, 0.13, 0], ['square', 1480, 1480, 0.26, 0.13, 0.07]],
    hit: [['noise', 900, 200, 0.16, 0.5, 0], ['sawtooth', 200, 60, 0.18, 0.2, 0]],

    // Tic Tac Toe dan Sudoku
    place: [['noise', 1400, 500, 0.03, 0.28, 0], ['triangle', 392, 494, 0.11, 0.36, 0]],
    line: [['square', 659, 659, 0.08, 0.12, 0], ['square', 880, 880, 0.08, 0.12, 0.1], ['square', 1109, 1109, 0.18, 0.12, 0.2]],
    pencil: [['noise', 5200, 3600, 0.045, 0.34, 0], ['noise', 3800, 5400, 0.045, 0.28, 0.055]],
    erase: [['noise', 2600, 900, 0.14, 0.5, 0]],
    undo: [['triangle', 560, 300, 0.12, 0.32, 0]],

    // Space Shooter
    shoot: [['square', 1100, 260, 0.1, 0.17, 0]],
    enemyShoot: [['sawtooth', 420, 130, 0.18, 0.18, 0]],
    tap: [['square', 260, 200, 0.05, 0.2, 0]],
    explode: [['noise', 1800, 120, 0.32, 0.55, 0], ['triangle', 150, 40, 0.3, 0.34, 0]],
    bigExplode: [['noise', 2400, 80, 0.75, 0.7, 0], ['triangle', 180, 30, 0.7, 0.42, 0], ['noise', 900, 100, 0.4, 0.4, 0.22]],
    hurt: [['sawtooth', 520, 110, 0.28, 0.2, 0], ['noise', 1200, 200, 0.2, 0.36, 0]],
    shieldBreak: [['triangle', 1568, 400, 0.22, 0.28, 0], ['noise', 4800, 1600, 0.2, 0.3, 0]],
    powerup: [['square', 392, 784, 0.12, 0.11, 0], ['square', 523, 1047, 0.12, 0.11, 0.1], ['square', 784, 1568, 0.2, 0.11, 0.2]],

    // Flappy Bird Clone
    flap: [['noise', 700, 1500, 0.09, 0.42, 0], ['triangle', 300, 520, 0.09, 0.24, 0]],
    score: [['square', 880, 880, 0.05, 0.12, 0], ['square', 1175, 1175, 0.13, 0.12, 0.05]],
    fall: [['triangle', 900, 180, 0.5, 0.22, 0.08]],
  };

  /* Suara yang terus berbunyi, misalnya mesin: { layers: [[bentuk, frekuensi, volume], ...], cutoff }.
     cutoff meredam bagian tajamnya dan ikut naik bersama pitch. */
  const LOOPS = {};
  const LOOP_FADE = 0.05;

  const DEFAULTS = { music: 0.5, sfx: 0.8 };
  const SFX_LEVEL = 1.5; // kekuatan efek pada volume bawaan
  const RAMP = 0.012; // perubahan volume dihaluskan beberapa milidetik supaya tidak ada bunyi "klik"
  const ATTACK = 0.004; // naik cepat tapi tidak seketika, dengan alasan yang sama
  const RELEASE = 0.02;

  let audio = null;
  let noise = null;
  const buses = {};
  const volumes = {};
  let muted = false;

  /* ---------- Pengaturan ---------- */

  function readSettings() {
    muted = Supis.store.get('muted', false) === true;
    for (const kind in DEFAULTS) {
      const saved = Supis.store.get('volume:' + kind, DEFAULTS[kind]);
      volumes[kind] = typeof saved === 'number' && saved >= 0 && saved <= 1 ? saved : DEFAULTS[kind];
    }
  }
  readSettings();

  /** Telinga mendengar keras-pelan secara logaritmis, jadi volume dikuadratkan supaya penggeser terasa merata. */
  function busGain(kind) {
    if (muted) return 0;
    const value = volumes[kind];
    return kind === 'sfx' ? SFX_LEVEL * (value / DEFAULTS.sfx) ** 2 : value * value;
  }

  function applySettings() {
    for (const kind in buses) buses[kind].gain.setTargetAtTime(busGain(kind), audio.currentTime, RAMP);
    document.dispatchEvent(new CustomEvent('supis:audio', { detail: { muted, music: volumes.music, sfx: volumes.sfx } }));
  }

  function showMuted() {
    applySettings();
    document.dispatchEvent(new CustomEvent('supis:mute', { detail: { muted } }));
  }

  /** Ikuti perubahan dari tab lain, atau dari halaman lain saat pengguna menekan tombol Kembali. */
  function followSettings() {
    const before = [muted, volumes.music, volumes.sfx].join();
    const wasMuted = muted;
    readSettings();
    if ([muted, volumes.music, volumes.sfx].join() === before) return;
    if (muted === wasMuted) applySettings();
    else showMuted();
  }
  addEventListener('storage', followSettings);
  addEventListener('pageshow', (event) => {
    if (event.persisted) followSettings();
  });

  /* ---------- Jalur suara ---------- */

  function open() {
    if (audio) return audio;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    audio = new Context();
    for (const kind in DEFAULTS) {
      buses[kind] = audio.createGain();
      buses[kind].gain.value = busGain(kind);
    }
    // Kompresor menahan efek yang bertumpuk supaya tidak pecah. Musik lewat jalurnya sendiri.
    buses.sfx.connect(audio.createDynamicsCompressor()).connect(audio.destination);
    buses.music.connect(audio.destination);

    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return audio;
  }

  function wake() {
    if (audio.state === 'running') return;
    const waking = audio.resume();
    if (waking) waking.catch(() => {}); // ditolak browser: dicoba lagi pada interaksi berikutnya
  }

  function glide(param, from, to, at, duration) {
    param.setValueAtTime(from, at);
    param.exponentialRampToValueAtTime(to, at + duration);
  }

  function playNote([wave, from, to, duration, volume, delay], pitch) {
    const at = audio.currentTime + delay;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + ATTACK);
    gain.gain.exponentialRampToValueAtTime(volume * 0.12, at + duration);
    gain.gain.linearRampToValueAtTime(0, at + duration + RELEASE);
    gain.connect(buses.sfx);

    let source;
    if (wave === 'noise') {
      source = audio.createBufferSource();
      source.buffer = noise;
      const filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.8;
      glide(filter.frequency, from, to, at, duration);
      source.connect(filter).connect(gain);
    } else {
      source = audio.createOscillator();
      source.type = wave;
      glide(source.frequency, from * pitch, to * pitch, at, duration);
      source.connect(gain);
    }
    source.start(at);
    source.stop(at + duration + RELEASE);
  }

  /* ---------- Suara berulang ---------- */

  const activeLoops = new Set();
  const SILENT_LOOP = { set() {}, stop() {} };

  function startLoop({ layers, cutoff }) {
    const output = audio.createGain();
    const filter = audio.createBiquadFilter();
    output.gain.value = 0;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.connect(output).connect(buses.sfx);
    const voices = layers.map(([wave, frequency, volume]) => {
      const gain = audio.createGain();
      gain.gain.value = volume;
      let source;
      if (wave === 'noise') {
        source = audio.createBufferSource();
        source.buffer = noise;
        source.loop = true;
      } else {
        source = audio.createOscillator();
        source.type = wave;
        source.frequency.value = frequency;
      }
      source.connect(gain).connect(filter);
      source.start();
      return { source, param: wave === 'noise' ? null : source.frequency, frequency };
    });

    const loop = {
      set({ pitch, volume }) {
        if (!activeLoops.has(loop)) return;
        const now = audio.currentTime;
        if (volume !== undefined) output.gain.setTargetAtTime(volume, now, LOOP_FADE);
        if (pitch === undefined) return;
        filter.frequency.setTargetAtTime(cutoff * pitch, now, LOOP_FADE);
        for (const voice of voices) if (voice.param) voice.param.setTargetAtTime(voice.frequency * pitch, now, LOOP_FADE);
      },
      stop() {
        if (!activeLoops.delete(loop)) return;
        const now = audio.currentTime;
        output.gain.cancelScheduledValues(now);
        output.gain.setTargetAtTime(0, now, LOOP_FADE / 2);
        voices[0].source.onended = () => output.disconnect();
        for (const voice of voices) voice.source.stop(now + LOOP_FADE * 4);
      },
    };
    activeLoops.add(loop);
    return loop;
  }

  function stopLoops() {
    for (const loop of activeLoops) loop.stop();
  }
  // Pengaman: game seharusnya menghentikan suaranya sendiri, tapi tab tersembunyi tidak boleh tetap bersuara.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoops();
  });
  addEventListener('pagehide', stopLoops);

  Supis.sound = {
    names: Object.keys(SOUNDS),
    /** Tambah suara khusus satu game: define({ lompat: [[...nada]] }). Bentuk nada sama seperti SOUNDS. */
    define(sounds) {
      Object.assign(SOUNDS, sounds);
    },
    /** Tambah suara berulang: defineLoops({ mesin: { layers: [[bentuk, frekuensi, volume], ...], cutoff } }). */
    defineLoops(loops) {
      Object.assign(LOOPS, loops);
    },
    /** Mulai suara berulang, awalnya senyap. Mengembalikan { set({ pitch, volume }), stop() }. Mengikuti volume efek dan bisu.
        Pemanggil wajib stop() saat jeda dan akhir ronde. Setelah stop(), minta loop baru. */
    loop(name) {
      try {
        if (Supis.bot || !LOOPS[name] || !open()) return SILENT_LOOP;
        wake();
        return startLoop(LOOPS[name]);
      } catch (err) {
        return SILENT_LOOP;
      }
    },
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = Boolean(value);
      Supis.store.set('muted', muted);
      showMuted(); // suara yang sedang berbunyi ikut berhenti
    },
    /** kind: 'music' atau 'sfx'. Nilai 0 sampai 1. */
    volume(kind) {
      return volumes[kind];
    },
    setVolume(kind, value) {
      const number = Number(value);
      if (!(kind in DEFAULTS) || !isFinite(number)) return;
      volumes[kind] = Math.min(1, Math.max(0, number));
      Supis.store.set('volume:' + kind, volumes[kind]);
      applySettings();
    },
    /** AudioContext bersama, atau null bila browser tidak mendukung. Panggil setelah ada interaksi. */
    context: open,
    /** GainNode yang mengikuti volume dan bisu. */
    bus(kind) {
      return open() && buses[kind];
    },
    /** pitch: pengali tinggi nada, 1 = normal, 2 = satu oktaf lebih tinggi. */
    play(name, pitch) {
      if (Supis.bot || muted || !volumes.sfx || !SOUNDS[name]) return;
      try {
        if (!open()) return;
        wake();
        for (const note of SOUNDS[name]) playNote(note, pitch || 1);
      } catch (err) {
        /* Suara hanya pelengkap: game tetap jalan tanpa audio. */
      }
    },
    /** Getaran pendek (milidetik) untuk layar sentuh. Ikut diam saat suara dibisukan. */
    buzz(duration) {
      if (Supis.bot || muted || !navigator.vibrate || !window.matchMedia('(pointer: coarse)').matches) return;
      navigator.vibrate(duration);
    },
  };
})();
