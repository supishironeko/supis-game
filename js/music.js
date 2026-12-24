/* Musik latar SUPIS GAME: lagu asli "Lobi Arcade", disintesis langsung di browser.
   G mayor, 96 ketuk per menit, 64 birama: A B A' C, lalu diulang sekali dengan melodi dan iringan berbeda. */
(function () {
  'use strict';

  const { sound, store } = window.Supis;

  /* ---------- Lagu, ditulis sebagai data ----------
     Satu birama = 16 langkah. Nada ditulis "nama.langkah", tanda "-" berarti diam. */

  const BPM = 96;
  const STEPS = 16;
  const STEP = 60 / BPM / 4;
  const SWING = 0.12; // langkah ganjil sedikit terlambat supaya iramanya santai

  // Susunan nada akor. Nada dasarnya dimainkan bas.
  const CHORDS = {
    G: 'B3 D4 F#4 A4',
    Em: 'G3 B3 D4 F#4',
    C: 'G3 B3 D4 E4',
    D: 'A3 C4 E4 F#4',
    Dsus: 'A3 C4 E4 G4',
    Bm: 'A3 B3 D4 F#4',
    Am: 'G3 A3 C4 E4',
    E7: 'G#3 B3 D4 F#4',
    A7: 'G3 B3 C#4 E4',
    B7: 'A3 B3 D#4 F#4',
  };

  // Satu entri per birama, "X/Y" berarti berganti akor di tengah birama.
  const HARMONY = {
    a: 'G Em C D G Bm Am D',
    a2: 'G Em C Dsus/D G Bm Am D/B7',
    b: 'C Bm Am G C Bm/E7 Am D',
    c: 'Em A7 Em A7 C Bm Am Dsus/D',
  };

  const BASS = {
    a: [
      'G2.6 D3.2 -.2 G2.2 B2.2 F#2.2', 'E2.6 B2.2 -.2 E2.2 G2.2 B2.2', 'C3.6 G2.2 -.2 E2.2 G2.2 C3.2', 'D3.6 A2.2 -.2 D3.2 A2.2 F#2.2',
      'G2.6 D3.2 -.2 D3.2 G2.2 A2.2', 'B2.6 F#2.2 -.2 B2.2 F#2.2 B2.2', 'A2.6 E2.2 -.2 A2.2 C3.2 E3.2', 'D3.6 A2.2 -.2 D3.2 A2.2 D3.2',
    ],
    a2: [
      'G2.6 D3.2 -.2 G2.2 B2.2 F#2.2', 'E2.6 B2.2 -.2 E2.2 G2.2 B2.2', 'C3.6 G2.2 -.2 C3.2 G2.2 C3.2', 'D3.6 A2.2 -.2 D3.2 C3.2 A2.2',
      'G2.6 D3.2 -.2 G2.2 B2.2 D3.2', 'B2.6 F#2.2 -.2 B2.2 F#2.2 B2.2', 'A2.6 E2.2 -.2 A2.2 C3.2 E3.2', 'D3.6 A2.2 B2.4 F#2.4',
    ],
    b: [
      'C3.4 -.2 G2.2 C3.4 -.2 C3.2', 'B2.4 -.2 F#2.2 B2.4 -.2 B2.2', 'A2.4 -.2 E2.2 A2.4 -.2 A2.2', 'G2.4 -.2 D3.2 G2.4 A2.2 B2.2',
      'C3.4 -.2 G2.2 C3.4 -.2 C3.2', 'B2.4 F#2.2 -.2 E2.4 -.2 G#2.2', 'A2.4 -.2 E2.2 A2.4 A2.2 C3.2', 'D3.4 -.2 A2.2 D3.4 A2.2 F#2.2',
    ],
    c: [
      'E2.3 -.1 E2.2 -.2 B2.2 D3.2 E3.2 -.2', 'A2.3 -.1 A2.2 -.2 E2.2 G2.2 A2.2 -.2', 'E2.3 -.1 E2.2 -.2 B2.2 D3.2 E3.2 -.2', 'A2.3 -.1 A2.2 -.2 C#3.2 A2.2 B2.2 -.2',
      'C3.6 G2.2 C3.4 -.2 C3.2', 'B2.6 F#2.2 B2.4 -.2 B2.2', 'A2.6 E2.2 A2.4 A2.2 C3.2', 'D3.6 A2.2 D3.4 A2.2 F#2.2',
    ],
  };

  const LEAD = {
    a1: [
      '-.4 A5.1 B5.2 F#5.5 -.4', '-.6 F#5.2 A5.1 B5.2 D6.5', '-.4 D6.1 B5.2 G5.5 -.4', '-.2 E5.2 F#5.2 A5.4 -.6',
      '-.4 A5.1 B5.2 F#5.5 -.4', '-.6 F#5.2 A5.1 B5.2 D6.5', '-.4 C6.1 B5.2 G5.3 E5.2 G5.4', 'F#5.6 -.10',
    ],
    a2: [
      '-.4 A5.1 B5.2 F#5.3 D5.2 -.4', '-.6 F#5.2 A5.1 B5.2 D6.2 E6.3', '-.4 D6.1 B5.2 G5.2 A5.1 B5.2 -.4', '-.2 A5.2 G5.2 E5.4 -.6',
      '-.2 D5.2 A5.1 B5.2 F#5.5 -.4', '-.4 D6.2 B5.2 A5.1 F#5.4 -.3', '-.4 C6.1 B5.2 G5.3 A5.6', '-.16',
    ],
    a3: [ // melodi istirahat, hanya menjawab sesekali
      '-.16', '-.8 B5.1 A5.1 F#5.6', '-.16', '-.8 A5.2 F#5.2 D5.4', '-.16', '-.8 D6.1 B5.1 A5.6', '-.16', '-.4 F#5.2 A5.2 E5.6 -.2',
    ],
    b1: [
      'E5.3 G5.3 B5.6 -.4', '-.8 A5.2 F#5.2 D5.4', 'E5.3 G5.3 C6.6 -.4', '-.8 B5.2 A5.2 F#5.4',
      'E5.3 G5.3 B5.3 D6.5 -.2', '-.2 D6.2 B5.4 G#5.6 -.2', 'A5.4 C6.2 B5.2 -.2 E5.4 -.2', '-.4 F#5.2 A5.2 C6.3 A5.3 -.2',
    ],
    b2: [
      'B5.6 G5.4 E5.4 -.2', '-.6 F#5.2 A5.4 B5.4', 'C6.6 B5.4 G5.4 -.2', '-.6 D5.2 F#5.4 A5.4',
      'B5.4 D6.4 E6.6 -.2', 'D6.4 B5.2 -.2 G#5.2 B5.2 -.4', 'C6.3 B5.3 A5.4 -.6', '-.4 A5.2 F#5.2 E5.2 D5.4 -.2',
    ],
    c1: [
      'B5.2 -.1 B5.1 D6.2 B5.4 -.6', '-.10 E5.2 G5.2 A5.2', 'B5.2 -.1 B5.1 D6.2 E6.4 -.6', '-.2 E6.2 C#6.4 A5.4 -.4',
      '-.4 G5.3 E5.3 G5.6', '-.4 F#5.3 D5.3 F#5.6', '-.4 E5.2 G5.2 A5.3 C6.5', '-.4 B5.3 A5.3 -.6',
    ],
    c2: [
      '-.16', '-.8 E5.2 G5.2 B5.4', '-.16', '-.8 E6.2 C#6.2 B5.4',
      'D6.6 B5.4 -.6', 'D6.6 A5.4 -.6', 'C6.6 G5.4 -.6', 'A5.4 F#5.8 -.4',
    ],
  };

  // Hentakan akor "langkah.panjang" dan urutan petikan (nomor nada akor), bergantian tiap birama.
  const COMP = {
    calm: ['0.5 10.3', '4.2 10.4'],
    skip: ['0.3 6.2 12.3', '3.2 8.3 14.2'],
  };
  const ARP = {
    off: null,
    drops: ['0.-.2.-.3.-.1.-', '-.1.-.3.-.2.-.-'],
    flow: ['1.2.3.2.3.1.2.3', '3.1.2.0.1.2.3.-'],
  };

  // x = kuat, o = pelan
  const DRUMS = {
    soft: { kick: 'x.....o...x.....', snap: '....x.......x...', shake: 'o.x.o.x.o.x.o.xo' },
    light: { kick: 'x...............', snap: '............x...', shake: '..x...x...x...x.' },
    bounce: { kick: 'x..o..x...x.....', snap: '....x.......x..o', shake: 'o.x.o.xoo.x.o.x.' },
  };
  const FILL = { kick: 'x.....o.........', snap: '....x.....o.x.o.', shake: 'o.x.o.x.o.......', tok: '........x..x..o.' };

  const SONG = [
    { harmony: 'a', lead: 'a1', comp: 'calm', arp: 'off', drums: 'light' },
    { harmony: 'b', lead: 'b1', comp: 'skip', arp: 'off', drums: 'soft' },
    { harmony: 'a2', lead: 'a2', comp: 'calm', arp: 'drops', drums: 'soft' },
    { harmony: 'c', lead: 'c1', comp: 'skip', arp: 'flow', drums: 'bounce' },
    { harmony: 'a', lead: 'a3', comp: 'skip', arp: 'drops', drums: 'soft' },
    { harmony: 'b', lead: 'b2', comp: 'calm', arp: 'drops', drums: 'bounce' },
    { harmony: 'a2', lead: 'a1', comp: 'skip', arp: 'off', drums: 'soft' },
    { harmony: 'c', lead: 'c2', comp: 'calm', arp: 'flow', drums: 'light' },
  ];

  /* ---------- Data lagu menjadi daftar nada per langkah ---------- */

  const PITCH = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const midi = (name) => PITCH[name.slice(0, -1)] + 12 * (Number(name.slice(-1)) + 1);
  const hertz = (note) => 440 * 2 ** ((note - 69) / 12);
  const chordNotes = (name) => CHORDS[name].split(' ').map(midi);

  /** Hasil: timeline[langkah] = [{ part, notes, length, power }], lamanya dalam langkah. */
  function compose() {
    const timeline = Array.from({ length: SONG.length * 8 * STEPS }, () => []);
    SONG.forEach((section, index) => {
      for (let bar = 0; bar < 8; bar++) composeBar(timeline, section, bar, (index * 8 + bar) * STEPS);
    });
    return timeline;
  }

  function composeBar(timeline, section, bar, start) {
    const add = (step, part, notes, length, power) => timeline[start + step].push({ part, notes, length, power });
    const chords = HARMONY[section.harmony].split(' ')[bar].split('/').map(chordNotes);
    const span = STEPS / chords.length;
    const chordAt = (step) => chords[Math.floor(step / span)];

    chords.forEach((notes, i) => add(i * span, 'pad', notes, span, 1));
    for (const hit of COMP[section.comp][bar % 2].split(' ')) {
      const [step, length] = hit.split('.').map(Number);
      add(step, 'comp', chordAt(step), length, step ? 0.8 : 1);
    }
    if (ARP[section.arp]) {
      ARP[section.arp][bar % 2].split('.').forEach((tone, i) => {
        if (tone !== '-') add(i * 2, 'arp', [chordAt(i * 2)[tone] + 12], 2, i % 4 ? 0.75 : 1);
      });
    }
    composeLine(BASS[section.harmony][bar], (step, note, length) => add(step, 'bass', [note], length, step ? 0.85 : 1));
    composeLine(LEAD[section.lead][bar], (step, note, length) => add(step, 'lead', [note], length, length > 2 ? 1 : 0.85));

    const drums = bar === 7 ? FILL : DRUMS[section.drums];
    for (const part in drums) {
      [...drums[part]].forEach((mark, step) => {
        if (mark !== '.') add(step, part, [], 1, mark === 'x' ? 1 : 0.5);
      });
    }
  }

  function composeLine(text, add) {
    let step = 0;
    for (const token of text.split(' ')) {
      const [name, length] = token.split('.');
      if (name !== '-') add(step, midi(name), Number(length));
      step += Number(length);
    }
  }

  const timeline = compose();

  /* ---------- Alat musik ----------
     Tiap alat punya jalur tetap (filter, posisi kiri-kanan). Tiap nada hanya menambah satu gain dan osilatornya,
     yang dilepas lagi begitu selesai. */

  // wave, level, filter, pan, echo: jalur.  attack, decay, hold, release: bentuk nada (detik, hold = sisa volume setelah decay)
  const PARTS = {
    pad: { wave: 'triangle', level: 0.09, cutoff: 750, pan: 0, echo: 0, attack: 0.18, decay: 0.8, hold: 0.7, release: 0.3, detune: 5 },
    comp: { wave: 'triangle', level: 0.22, cutoff: 1500, pan: -0.25, echo: 0.12, attack: 0.008, decay: 0.35, hold: 0.25, release: 0.12, detune: -4 },
    arp: { wave: 'triangle', level: 0.185, cutoff: 2200, pan: 0.35, echo: 0.3, attack: 0.005, decay: 0.16, hold: 0.12, release: 0.1, detune: 0 },
    bass: { wave: 'triangle', level: 0.12, cutoff: 700, pan: 0, echo: 0, attack: 0.012, decay: 0.3, hold: 0.6, release: 0.06, detune: 0 },
    lead: { wave: 'reed', level: 0.195, cutoff: 2600, pan: 0.08, echo: 0.3, attack: 0.012, decay: 0.25, hold: 0.5, release: 0.14, detune: 0 },
    kick: { wave: 'sine', level: 0.16, cutoff: 900, pan: 0, echo: 0 },
    snap: { wave: 'noise', level: 0.35, cutoff: 3200, pan: 0.05, echo: 0.1, band: 1700, ring: 0.07 },
    shake: { wave: 'noise', level: 0.125, cutoff: 6500, pan: 0.2, echo: 0, band: 5200, ring: 0.035 },
    tok: { wave: 'sine', level: 0.125, cutoff: 3000, pan: -0.3, echo: 0.25 },
  };
  const REED = [0, 1, 0.28, 0.2, 0.05, 0.06]; // kekuatan tiap harmonik: lembut tapi masih terasa seperti mesin arcade

  /** Satu "panggung": semua jalur yang dipakai selama musik menyala. */
  function buildStage(ctx, output) {
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(output);
    const stage = { ctx, master, voices: new Set(), inputs: {}, reed: null, hiss: null };

    // Gema halus untuk melodi: pantulan tiap tiga langkah, makin lama makin redup.
    const echo = ctx.createDelay(1);
    const tone = ctx.createBiquadFilter();
    const again = ctx.createGain();
    echo.delayTime.value = STEP * 3;
    tone.type = 'lowpass';
    tone.frequency.value = 1700;
    again.gain.value = 0.3;
    echo.connect(tone).connect(master);
    tone.connect(again).connect(echo);

    for (const name in PARTS) {
      const part = PARTS[name];
      const input = ctx.createBiquadFilter();
      input.type = 'lowpass';
      input.frequency.value = part.cutoff;
      input.Q.value = 0.5;
      const level = ctx.createGain();
      level.gain.value = part.level;
      input.connect(level);
      if (part.pan && ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.value = part.pan;
        level.connect(panner).connect(master);
      } else {
        level.connect(master);
      }
      if (part.echo) {
        const send = ctx.createGain();
        send.gain.value = part.echo;
        level.connect(send).connect(echo);
      }
      stage.inputs[name] = input;
    }

    stage.reed = ctx.createPeriodicWave(new Float32Array(REED.length), Float32Array.from(REED));
    stage.hiss = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = stage.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return stage;
  }

  /** Mainkan sumber-sumber lewat satu gain, lalu lepas semuanya setelah selesai. */
  function sing(stage, name, sources, gain, at, end) {
    gain.connect(stage.inputs[name]);
    let left = sources.length;
    for (const source of sources) {
      stage.voices.add(source);
      source.onended = () => {
        source.disconnect();
        stage.voices.delete(source);
        if (--left === 0) gain.disconnect();
      };
      source.start(at);
      source.stop(end);
    }
  }

  function playTone(stage, name, { notes, length, power }, at) {
    const { ctx } = stage;
    const part = PARTS[name];
    const off = at + Math.max(part.attack, length * STEP - 0.02);
    const gain = ctx.createGain();
    const peak = power / Math.sqrt(notes.length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + part.attack);
    gain.gain.setTargetAtTime(peak * part.hold, at + part.attack, part.decay / 3);
    gain.gain.setTargetAtTime(0, off, part.release / 3);
    const sources = notes.map((note, i) => {
      const source = ctx.createOscillator();
      if (part.wave === 'reed') source.setPeriodicWave(stage.reed);
      else source.type = part.wave;
      source.frequency.value = hertz(note);
      source.detune.value = i % 2 ? -part.detune : part.detune;
      source.connect(gain);
      return source;
    });
    sing(stage, name, sources, gain, at, off + part.release * 2);
  }

  /** Nada pendek yang meluncur turun: kick dan ketukan kayu. */
  function playDrop(stage, name, power, at) {
    const [from, to, ring] = name === 'kick' ? [130, 48, 0.2] : [820, 640, 0.07];
    const source = stage.ctx.createOscillator();
    const gain = stage.ctx.createGain();
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + ring * 0.6);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(power, at + 0.004);
    gain.gain.setTargetAtTime(0, at + 0.004, ring / 3);
    source.connect(gain);
    sing(stage, name, [source], gain, at, at + ring * 2.5);
  }

  function playHiss(stage, name, power, at) {
    const { band, ring } = PARTS[name];
    const source = stage.ctx.createBufferSource();
    const filter = stage.ctx.createBiquadFilter();
    const gain = stage.ctx.createGain();
    source.buffer = stage.hiss;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = band;
    filter.Q.value = 0.9;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(power, at + 0.006);
    gain.gain.setTargetAtTime(0, at + 0.006, ring);
    source.connect(filter).connect(gain);
    sing(stage, name, [source], gain, at, at + ring * 7);
  }

  function playStep(stage, step, time) {
    const at = time + (step % 2 ? SWING * STEP : 0);
    for (const note of timeline[step]) {
      if (PARTS[note.part].attack) playTone(stage, note.part, note, at);
      else if (PARTS[note.part].wave === 'noise') playHiss(stage, note.part, note.power, at);
      else playDrop(stage, note.part, note.power, at);
    }
  }

  /* ---------- Penjadwal ---------- */

  const TICK_MS = 60;
  const AHEAD = 0.3; // detik yang dijadwalkan di muka, cukup untuk halaman yang sedang sibuk
  const FADE_IN = 0.35;
  const FADE_OUT = 0.07;
  const PHRASE = STEPS * 4; // setelah berhenti, musik dilanjutkan dari awal frasa empat birama

  let stage = null; // terisi selama musik terdengar
  let nextStep = Math.floor((store.get('music:step', 0) || 0) / PHRASE) * PHRASE % timeline.length;
  let nextTime = 0;
  let ticker = 0;

  function tick() {
    const now = stage.ctx.currentTime;
    // Browser sempat menahan timer: geser waktunya, jangan mainkan nada yang terlewat sekaligus.
    if (nextTime < now) nextTime = now + 0.05;
    while (nextTime < now + AHEAD) {
      playStep(stage, nextStep, nextTime);
      nextStep = (nextStep + 1) % timeline.length;
      nextTime += STEP;
    }
  }

  function begin(ctx) {
    stage = buildStage(ctx, sound.bus('music'));
    nextTime = ctx.currentTime + 0.08;
    stage.master.gain.setTargetAtTime(1, ctx.currentTime, FADE_IN);
    ticker = setInterval(tick, TICK_MS);
    tick();
  }

  function halt() {
    const old = stage;
    const now = old.ctx.currentTime;
    clearInterval(ticker);
    stage = null;
    nextStep -= nextStep % PHRASE;
    store.set('music:step', nextStep);
    old.master.gain.setTargetAtTime(0, now, FADE_OUT);
    for (const voice of old.voices) voice.stop(now + FADE_OUT * 6);
    setTimeout(() => old.master.disconnect(), FADE_OUT * 8000);
  }

  /* ---------- Kapan musik menyala ---------- */

  const START_DELAY = 250; // beri waktu bila interaksi pertama ternyata tombol musik atau tautan ke halaman lain

  let wanted = store.get('music', true) !== false; // pilihan pengguna, tersimpan
  let ready = false; // sudah ada interaksi, jadi browser mengizinkan suara
  let leaving = false;
  let startTimer = 0;
  let leaveTimer = 0;

  function announce() {
    document.dispatchEvent(new CustomEvent('supis:music', { detail: { playing: stage !== null, enabled: wanted } }));
  }

  /** Samakan keadaan musik dengan pilihan pengguna, volume, bisu, dan tab. */
  function refresh() {
    const audible = wanted && ready && !leaving && !document.hidden && !sound.muted && sound.volume('music') > 0;
    const ctx = audible ? sound.context() : null;
    const on = Boolean(ctx) && ctx.state === 'running';
    if (on === (stage !== null)) return;
    if (on) begin(ctx);
    else halt();
    announce();
  }

  /** Bangunkan AudioContext. Hanya berhasil saat atau setelah ada interaksi. */
  function unlock() {
    const active = navigator.userActivation;
    if (!wanted || sound.muted || (active && !active.hasBeenActive)) return;
    const ctx = sound.context();
    if (!ctx) return;
    ctx.onstatechange = refresh;
    if (ctx.state === 'running') return;
    const waking = ctx.resume();
    if (waking) waking.then(refresh, () => {}); // ditolak: dicoba lagi pada interaksi berikutnya
  }

  function onGesture() {
    if (stage || !wanted) return;
    unlock();
    clearTimeout(startTimer);
    startTimer = setTimeout(() => {
      const active = navigator.userActivation;
      ready = !active || active.hasBeenActive;
      refresh();
    }, START_DELAY);
  }

  function leavesPage(event) {
    const link = event.target.closest && event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return false;
    if ((link.target && link.target !== '_self') || link.hasAttribute('download') || !link.protocol.startsWith('http') && link.protocol !== 'file:') return false;
    return link.href.split('#')[0] !== location.href.split('#')[0];
  }

  // Pindah halaman: jangan mulai, atau redupkan dulu supaya tidak terputus kasar.
  function onClick(event) {
    if (!leavesPage(event)) {
      onGesture();
      return;
    }
    clearTimeout(startTimer);
    clearTimeout(leaveTimer);
    leaving = true;
    leaveTimer = setTimeout(stay, 4000); // ternyata tidak jadi pindah
    refresh();
  }

  function stay() {
    clearTimeout(leaveTimer);
    leaving = false;
    refresh();
  }

  for (const type of ['pointerup', 'touchend', 'keydown']) window.addEventListener(type, onGesture, { passive: true });
  window.addEventListener('pointerdown', () => {
    clearTimeout(startTimer); // tunggu sampai dilepas, bisa jadi ini tekan lama pada tombol musik
    unlock();
  }, { passive: true });
  window.addEventListener('click', onClick);
  window.addEventListener('pagehide', () => {
    leaving = true;
    refresh();
  });
  window.addEventListener('pageshow', stay);
  document.addEventListener('visibilitychange', refresh);
  document.addEventListener('supis:audio', refresh);
  window.addEventListener('storage', (event) => {
    if (event.key !== 'supis:music') return;
    wanted = store.get('music', true) !== false;
    refresh();
  });

  function setWanted(value) {
    wanted = value;
    store.set('music', value);
    clearTimeout(startTimer);
  }

  window.Supis.music = {
    /** true selama musik benar-benar terdengar. */
    get playing() {
      return stage !== null;
    },
    /** Pilihan pengguna: false setelah stop(), juga pada kunjungan berikutnya. */
    get enabled() {
      return wanted;
    },
    start() {
      setWanted(true);
      ready = true;
      if (!sound.volume('music')) sound.setVolume('music', 0.5); // diminta menyala, jadi harus terdengar
      unlock();
      if (stage) return;
      refresh();
      if (!stage) announce();
    },
    stop() {
      setWanted(false);
      if (stage) refresh();
      else announce();
    },
  };
})();
