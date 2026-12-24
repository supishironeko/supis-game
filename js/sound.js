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
    record: [['square', 784, 784, 0.09, 0.13, 0], ['square', 784, 784, 0.09, 0.13, 0.11], ['square', 1047, 1047, 0.16, 0.13, 0.22], ['square', 988, 988, 0.09, 0.13, 0.4], ['square', 1319, 1319, 0.42, 0.13, 0.5], ['triangle', 330, 330, 0.42, 0.28, 0.5]],
    lose: [['triangle', 392, 392, 0.15, 0.36, 0], ['triangle', 330, 330, 0.15, 0.36, 0.16], ['triangle', 262, 262, 0.15, 0.36, 0.32], ['triangle', 196, 165, 0.42, 0.36, 0.48]],
    draw: [['triangle', 440, 440, 0.12, 0.32, 0], ['triangle', 440, 440, 0.2, 0.32, 0.16]],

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

  const VOLUME = 1.5;
  const ATTACK = 0.004; // naik cepat tapi tidak seketika, supaya tidak ada bunyi "klik" di awal nada
  const RELEASE = 0.02;

  let audio = null;
  let output = null;
  let noise = null;
  let muted = Supis.store.get('muted', false) === true;

  function open() {
    if (audio) return;
    audio = new (window.AudioContext || window.webkitAudioContext)();
    output = audio.createGain();
    output.gain.value = VOLUME;
    // Kompresor menahan suara yang bertumpuk supaya tidak pecah.
    output.connect(audio.createDynamicsCompressor()).connect(audio.destination);

    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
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
    gain.connect(output);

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

  Supis.sound = {
    names: Object.keys(SOUNDS),
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = Boolean(value);
      if (output) output.gain.value = muted ? 0 : VOLUME; // suara yang sedang berbunyi ikut berhenti
      Supis.store.set('muted', muted);
      document.dispatchEvent(new CustomEvent('supis:mute', { detail: { muted } }));
    },
    /** pitch: pengali tinggi nada, 1 = normal, 2 = satu oktaf lebih tinggi. */
    play(name, pitch) {
      if (muted || !SOUNDS[name]) return;
      try {
        open();
        if (audio.state === 'suspended') audio.resume();
        for (const note of SOUNDS[name]) playNote(note, pitch || 1);
      } catch (err) {
        /* Suara hanya pelengkap: game tetap jalan tanpa audio. */
      }
    },
  };
})();
