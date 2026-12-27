/* Inti SUPIS GAME: penyimpanan, rekor, ikon, dan "shell" yang membungkus setiap game.
   Kontrak lengkapnya ada di docs/ARCHITECTURE.md. */
(function () {
  'use strict';

  const Supis = (window.Supis = window.Supis || {});

  Supis.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Penyimpanan ---------- */

  // LocalStorage bisa diblokir (mode privat), jadi selalu ada cadangan di memori.
  const memory = {};
  // Selama battle, ronde Sudoku, Block Puzzle, dan Fruit Merge yang tersimpan tidak boleh dibaca atau ditimpa.
  const ROUND_SAVE = /:save(@|$)/;
  let saves = Supis.bot ? {} : null;
  Supis.store = {
    /** Simpanan ronde dipisah sampai halaman ditutup. Dipanggil arena sebelum battle. */
    isolate() {
      saves = saves || {};
    },
    get(key, fallback) {
      if (saves && ROUND_SAVE.test(key)) return key in saves ? JSON.parse(saves[key]) : fallback;
      if (Supis.bot && key in memory) return memory[key];
      try {
        const raw = localStorage.getItem('supis:' + key);
        if (raw !== null) return JSON.parse(raw);
      } catch (err) {
        /* pakai memori */
      }
      return key in memory ? memory[key] : fallback;
    },
    set(key, value) {
      if (saves && ROUND_SAVE.test(key)) {
        saves[key] = JSON.stringify(value);
        return;
      }
      memory[key] = value;
      if (Supis.bot) return;
      try {
        localStorage.setItem('supis:' + key, JSON.stringify(value));
      } catch (err) {
        /* cukup di memori */
      }
    },
  };

  /* ---------- Rekor ---------- */

  function scoreConfig(key) {
    for (const game of Supis.games) {
      const found = game.scores.find((item) => item.key === key);
      if (found) return found;
    }
    throw new Error('Kunci rekor tidak terdaftar di config.js: ' + key);
  }

  Supis.formatTime = function (seconds) {
    const total = Math.max(0, Math.floor(seconds));
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  };

  // Rekor dipisah per akun, jadi dua orang yang memakai browser yang sama tidak saling menimpa.
  function bestKey(key) {
    const session = Supis.store.get('session', null);
    return session && session.user && session.user.id ? 'best@' + session.user.id + ':' + key : 'best:' + key;
  }

  Supis.scores = {
    /** Rekor tersimpan, atau null bila belum ada. */
    best(key) {
      const value = Supis.store.get(bestKey(key), null);
      return typeof value === 'number' && isFinite(value) ? value : null;
    },
    /** Rekor sebagai teks siap tampil. */
    text(key) {
      const value = this.best(key);
      if (value === null) return '-';
      return scoreConfig(key).format === 'time' ? Supis.formatTime(value) : Supis.formatNumber(value);
    },
    /** Simpan bila lebih baik. Mengembalikan true jika menjadi rekor baru. */
    submit(key, value) {
      const { order } = scoreConfig(key);
      const best = this.best(key);
      if (order === 'high' && value <= 0) return false;
      if (best !== null && (order === 'high' ? value <= best : value >= best)) return false;
      Supis.store.set(bestKey(key), value);
      return true;
    },
  };

  /* ---------- Gold ---------- */

  /** Gold untuk satu ronde, dihitung dari entri riwayatnya. Rumus yang sama ada di backend/Code.gs.
      Hadiah (docs/HADIAH.md) bernilai skornya. Ronde dari game yang belum dikenal halaman ini memakai gold yang
      dicatat bersamanya, supaya tab versi lama tidak menghitungnya 0. */
  Supis.goldFor = function (entry) {
    if (entry.game === 'hadiah') return Math.min(100, Math.max(0, Math.floor(entry.score || 0)));
    const game = Supis.games.find((item) => item.id === entry.game);
    if (!game) return Math.min(60, Math.max(0, Math.floor(entry.gold || 0)));
    const rule = game.gold;
    if (!rule) return 0;
    if (rule.win) return (entry.result === 'win' && rule.win[entry.mode]) || 0;
    return Math.min(rule.max, Math.max(0, Math.floor((entry.score || 0) / rule.per)));
  };

  /* ---------- Ikon SVG ---------- */

  const ICONS = {
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    pause: '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>',
    restart: '<path d="M12 5V1.5L6.5 6 12 10.500V7a5.500 5.500 0 1 1-5.500 5.500h-2A7.500 7.500 0 1 0 12 5z"/>',
    home: '<path d="M12 3 2.500 11H5v9h5v-6h4v6h5v-9h2.500z"/>',
    menu: '<path d="M4 6h16v2.500H4zM4 10.800h16v2.500H4zM4 15.500h16V18H4z"/>',
    levels: '<path d="M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"/>',
    left: '<path d="M16 4.500v15L4.500 12z"/>',
    right: '<path d="M8 4.500v15L19.500 12z"/>',
    up: '<path d="M4.500 16h15L12 4.500z"/>',
    down: '<path d="M4.500 8h15L12 19.500z"/>',
    gas: '<path d="M12 3 4 11h5v9h6v-9h5z"/>',
    brake: '<path d="M5 5h14v14H5z"/>',
    nitro: '<path d="M13.500 2 5 13.500h5.500L9 22l9.500-12.500H13z"/>',
    gold: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3.500 1.900 4.300 4.600.500-3.500 3.100 1 4.600-4-2.400-4 2.400 1-4.600-3.500-3.100 4.600-.500z" fill-rule="evenodd"/>',
    shop: '<path d="M4 3h16l1.500 6a3.200 3.200 0 0 1-2.500 3v9H5v-9a3.200 3.200 0 0 1-2.500-3zm3.500 10v5h5v-5z" fill-rule="evenodd"/>',
    lock: '<path d="M7 10V7.500a5 5 0 0 1 10 0V10h2v11H5V10zm2.500 0h5V7.500a2.500 2.500 0 0 0-5 0z" fill-rule="evenodd"/>',
    check: '<path d="m4 12.500 5.500 5.500L20 6.500" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
    fire: '<circle cx="12" cy="12" r="4"/><path d="M11 1.500h2v5h-2zM11 17.500h2v5h-2zM1.500 11h5v2h-5zM17.500 11h5v2h-5z"/>',
    full: '<path d="M4 9.500V4h5.500M14.500 4H20v5.500M20 14.500V20h-5.500M9.500 20H4v-5.500" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
    shrink: '<path d="M9.500 4v5.500H4M20 9.500h-5.500V4M14.500 20v-5.500H20M4 14.500h5.500V20" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
    star: '<path d="M12 1.800 15.100 8.400l7.200.900-5.300 5 1.400 7.200L12 17.900l-6.400 3.600 1.400-7.200-5.300-5 7.200-.900z"/>',
    'sound-on': '<path d="M3 9v6h4l5 4.500v-15L7 9z"/><path d="M15 8.500a4.500 4.500 0 0 1 0 7M17.500 5.500a8.500 8.500 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    'sound-off': '<path d="M3 9v6h4l5 4.500v-15L7 9z"/><path d="m15.500 9.500 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };

  Supis.icon = function (name) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };

  Supis.formatNumber = (value) => value.toLocaleString('id-ID');

  Supis.uid = function () {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) + '-' + Math.random().toString(36).slice(2, 12);
  };

  /* ---------- Acak yang bisa disamakan ---------- */

  const trueRandom = Math.random;
  let dealt = trueRandom;

  /** Generator acak dengan benih, dipakai juga oleh AI supaya tidak mengganggu urutan milik game. */
  Supis.randomFrom = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /** Battle: kedua pemain mendapat urutan acak yang sama. Gambar (render) tetap memakai acak biasa. */
  Supis.seed = function (seed) {
    dealt = Supis.randomFrom(seed);
    Math.random = dealt;
  };

  /* ---------- Bantuan DOM dan canvas ---------- */

  /** Buat elemen: el('button', { class: 'btn', type: 'button' }, 'teks' | [anak]) */
  Supis.el = function (tag, attrs, children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs || {})) {
      if (value === false || value === null || value === undefined) continue;
      if (name === 'html') node.innerHTML = value;
      else node.setAttribute(name, value === true ? '' : value);
    }
    if (children !== undefined) node.append(...[].concat(children));
    return node;
  };

  /** Canvas berukuran logis w x h yang selalu tajam dan mengikuti lebar layar.
      Gambar memakai koordinat logis. toLogical(event) mengubah posisi pointer. */
  Supis.canvas = function (parent, w, h, label) {
    const canvas = Supis.el('canvas', { class: 'stage-canvas', role: 'img', 'aria-label': label });
    canvas.style.setProperty('--w', w);
    canvas.style.setProperty('--h', h);
    parent.append(canvas);
    const ctx = canvas.getContext('2d');

    function resize() {
      const { w, h } = view;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round((canvas.clientWidth || w) * dpr));
      const height = Math.max(1, Math.round((width * h) / w));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    }

    const view = {
      canvas,
      ctx,
      w,
      h,
      /** Ganti ukuran logis, misalnya saat HP diputar. Baca view.w dan view.h tiap menggambar. */
      setSize(nextW, nextH) {
        view.w = nextW;
        view.h = nextH;
        canvas.style.setProperty('--w', nextW);
        canvas.style.setProperty('--h', nextH);
        resize();
      },
      toLogical(event) {
        const box = canvas.getBoundingClientRect();
        return {
          x: ((event.clientX - box.left) * view.w) / box.width,
          y: ((event.clientY - box.top) * view.h) / box.height,
        };
      },
    };
    new ResizeObserver(resize).observe(canvas);
    resize();
    return view;
  };

  /** Panggil handler('up' | 'down' | 'left' | 'right') saat jari diusap di elemen.
      Arah dikirim begitu jari bergerak 24px, dan usapan bisa disambung tanpa mengangkat jari. */
  Supis.onSwipe = function (element, handler) {
    const MIN = 24;
    let start = null;
    element.style.touchAction = 'none';
    element.addEventListener('pointerdown', (event) => {
      start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    });
    window.addEventListener('pointermove', (event) => {
      if (!start || event.pointerId !== start.id) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < MIN) return;
      start.x = event.clientX;
      start.y = event.clientY;
      handler(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    });
    for (const type of ['pointerup', 'pointercancel']) {
      window.addEventListener(type, (event) => {
        if (start && event.pointerId === start.id) start = null;
      });
    }
  };

  /* ---------- Shell game ---------- */

  const STEP = 1 / 60;
  const END_GUARD_MS = 450;
  const GAME_KEYS = ['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  const LAST_CALL = 2500; // ms, lihat lastCall

  /** Pasang game ke elemen #game. Lihat docs/ARCHITECTURE.md untuk semua opsi. */
  Supis.mount = function (config) {
    const { el, icon, sound } = Supis;
    const root = document.getElementById('game');
    const game = Supis.games.find((item) => item.id === config.id);
    const optionDefs = config.options || [];
    const options = {};
    const hudNodes = {};
    const hudValues = {};
    const keyHandlers = [];
    const keys = new Set();

    let state = 'ready';
    let bell = null; // bel battle sedang berbunyi, lihat lastCall
    let playedMs = 0; // waktu bermain ronde ini, tanpa jeda
    let playingSince = 0;
    let guardUntil = 0;
    let guardTimer = 0;
    let focusPrimary = null;
    let confirmTimer = 0;
    let arena = null; // battle dan layar penuh, lihat js/battle.js
    let roundSeed = 0;
    const duel = {
      get active() { return Boolean(game.duel && arena && arena.active && !Supis.bot); },
      get skill() { return arena && arena.skill || 'medium'; },
      get seed() { return roundSeed; },
    };
    let thinker = null; // otak AI milik game, lihat shell.bot
    let counted = true; // false: battle di level yang belum terbuka, tidak memberi bintang atau gold
    let full = false; // layar penuh solo, lihat setFull
    let flight = null; // koin yang sedang terbang ke dompet
    let winStreak = 0; // rentetan menang di sesi solo/campaign saat ini
    const campaign = config.campaign ? Supis.campaign(game, config.campaign, toReady, () => state) : null;
    const owner = Supis.account && Supis.account.profile;

    // Tab yang terbuka sebelum akun berganti tidak boleh memberi progres ke akun baru.
    function samePlayer() {
      if (!Supis.account || owner === Supis.account.profile) return true;
      if (!Supis.gate.check()) location.reload();
      return false;
    }
    window.addEventListener('storage', event => {
      if (event.key === null || event.key === 'supis:session') samePlayer();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) samePlayer();
    });

    for (const def of optionDefs) {
      const saved = Supis.store.get('option:' + config.id + ':' + def.id, def.value);
      options[def.id] = def.choices.some((choice) => choice.value === saved) ? saved : def.value;
    }

    /* Kerangka DOM */
    const hud = el('dl', { class: 'hud' });
    for (const item of config.hud || []) {
      const value = el('dd', { class: 'hud-value', 'data-hud': item.id }, String(item.value));
      hudNodes[item.id] = value;
      hud.append(el('div', { class: 'hud-item' }, [el('dt', { class: 'hud-label' }, item.label), value]));
    }

    function toolButton(name, label, action) {
      const button = el('button', { class: 'btn btn-tool', type: 'button', 'data-action': name });
      setToolButton(button, name, label);
      button.addEventListener('click', action);
      return button;
    }

    function setToolButton(button, iconName, label) {
      button.innerHTML = icon(iconName) + '<span>' + label + '</span>';
    }

    const pauseButton = config.pausable ? toolButton('pause', 'Jeda', () => (state === 'paused' ? resume() : pause())) : null;
    const restartButton = toolButton('restart', 'Restart', () => confirmed(restartButton, () => begin('restart')));
    const menuLabel = config.menuLabel || 'Ganti mode';
    const menuButton = optionDefs.length || Supis.battle ? toolButton('menu', menuLabel, () => confirmed(menuButton, () => {
      sound.play('click');
      toReady();
    })) : null;
    const levelButton = campaign && toolButton('levels', 'Level', () => {
      pause();
      campaign.open();
    });
    const fullButton = Supis.bot ? null : toolButton('full', 'Layar penuh', () => setFull(!full));
    const toolbar = el('div', { class: 'toolbar' }, [pauseButton, restartButton, menuButton, levelButton, fullButton].filter(Boolean));

    const stage = el('div', { class: 'stage', tabindex: '-1' });
    const overlay = el('div', { class: 'overlay' });
    const frame = el('div', { class: 'stage-frame' }, [stage, overlay]);
    const controls = el('div', { class: 'controls' });
    root.classList.add('game-shell');
    // Papan nama mesin. Hanya hiasan, judul untuk pembaca layar tetap h1 di halamannya.
    const sign = el('div', { class: 'machine-sign', 'aria-hidden': 'true' }, [gameIcon(), el('span', {}, game.title)].filter(Boolean));
    root.append(el('div', { class: 'game-bar' }, [sign, hud, toolbar]), frame, controls);

    function gameIcon() {
      return Supis.ui && Supis.ui.gameIcon ? Supis.ui.gameIcon(config.id) : null;
    }

    /* ---------- Layar penuh (mode Solo) ----------
       Susunannya dari CSS (.is-full di css/games.css), jadi tetap jalan di iPhone yang tidak punya layar penuh
       untuk halaman. Kelas has-arena menahan gulir dan kabar hadiah, sama seperti saat battle. */
    function setFull(on, keepScreen) {
      if (!fullButton || on === full || (on && root.closest('.arena'))) return;
      const page = document.documentElement;
      full = on;
      root.classList.toggle('is-full', on);
      page.classList.toggle('has-full', on);
      page.classList.toggle('has-arena', on);
      setToolButton(fullButton, on ? 'shrink' : 'full', on ? 'Layar biasa' : 'Layar penuh');
      if (on && !document.fullscreenElement && page.requestFullscreen) {
        try {
          const asked = page.requestFullscreen({ navigationUI: 'hide' });
          if (asked && asked.catch) asked.catch(() => {});
        } catch (err) {
          /* susunan CSS-nya sudah cukup */
        }
      } else if (!on && !keepScreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      window.dispatchEvent(new Event('resize')); // sebagian game mengukur ruangnya sendiri
      if (state === 'playing') stage.focus({ preventScroll: true });
    }

    // Esc di layar penuh browser tidak sampai ke halaman, hanya mengirim kejadian ini.
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement || !full) return;
      pause();
      setFull(false);
    });

    /* Overlay */
    function optionField(def) {
      const field = el('fieldset', { class: 'option' }, el('legend', {}, def.label));
      const row = el('div', { class: 'option-row' });
      for (const choice of def.choices) {
        const input = el('input', { type: 'radio', name: 'opt-' + def.id, value: choice.value });
        input.checked = options[def.id] === choice.value;
        input.addEventListener('change', () => {
          options[def.id] = choice.value;
          Supis.store.set('option:' + config.id + ':' + def.id, choice.value);
          sound.play('click');
          if (config.onOption) config.onOption(def.id, choice.value);
        });
        row.append(el('label', { class: 'option-choice' }, [input, el('span', {}, choice.label)]));
      }
      field.append(row);
      return field;
    }

    /** Baris gold di kartu Game Over: hadiah ronde ini dan saldo sekarang. */
    function goldLine(gold) {
      const balance = Supis.wallet ? ' Saldo ' + Supis.formatNumber(Supis.wallet.balance) + '.' : '';
      return el('p', { class: 'overlay-gold' }, [el('span', { class: 'gold-amount', html: icon('gold') + '<b>+' + Supis.formatNumber(gold) + ' gold</b>' }), balance]);
    }

    /** Skin yang sedang dipakai, dengan tautan ke toko. */
    function skinLink() {
      const skin = Supis.skins.list(config.id).find((item) => item.id === Supis.skins.current(config.id));
      return el('a', { class: 'overlay-skin', href: '../toko.html#' + config.id }, [el('span', {}, 'Skin: ' + skin.name), el('b', {}, 'Ganti')]);
    }

    /** Papan skor di kartu akhir ronde. Angkanya menghitung naik, pembaca layar langsung mendapat nilai akhirnya. */
    function scoreBoard({ value, best, record }) {
      const text = Supis.formatNumber(value);
      const count = el('b', { 'aria-hidden': 'true' }, text);
      if (!Supis.reducedMotion && value > 0) {
        const began = performance.now();
        const length = Math.min(1100, 450 + value * 4);
        const step = (now) => {
          const part = Math.min(1, Math.max(0, (now - began) / length));
          count.textContent = Supis.formatNumber(Math.round(value * (1 - Math.pow(1 - part, 3))));
          if (part < 1 && count.isConnected) requestAnimationFrame(step);
          else count.textContent = text;
        };
        count.textContent = '0';
        requestAnimationFrame(step);
      }
      return el('p', { class: 'overlay-score' }, [el('span', {}, 'Skor'), count, el('span', { class: 'visually-hidden' }, ' ' + text)].concat(record || best === '-' ? [] : el('small', {}, 'Rekormu ' + best)));
    }

    function starRow(stars) {
      const row = el('div', { class: 'overlay-stars', 'aria-hidden': 'true' });
      for (let i = 0; i < 3; i++) {
        row.insertAdjacentHTML('beforeend', icon('star').replace('class="icon"', 'class="' + (i < stars ? 'is-lit' : '') + '" style="--i:' + i + '"'));
      }
      return row;
    }

    /** Beberapa koin terbang dari kartu ke dompet di bilah atas. Dilewati bila salah satunya tidak terlihat. */
    function flyGold(from) {
      const wallet = document.querySelector('#site-nav .nav-gold');
      if (Supis.reducedMotion || full || !wallet || !from || !from.animate) return;
      setTimeout(() => {
        if (!from.isConnected || full) return;
        const start = from.getBoundingClientRect();
        const end = wallet.querySelector('.icon').getBoundingClientRect();
        if (!end.width || end.bottom < 0 || start.top > innerHeight || start.bottom < 0) return;
        const layer = el('div', { class: 'gold-flight', 'aria-hidden': 'true' });
        const x = start.left + 4;
        const y = start.top;
        const dx = end.left + end.width / 2 - 13 - x;
        const dy = end.top + end.height / 2 - 13 - y;
        for (let i = 0; i < 9; i++) {
          const coin = el('i', { html: icon('gold') });
          const side = (i % 2 ? 1 : -1) * (18 + (i % 4) * 16);
          coin.style.left = x + 'px';
          coin.style.top = y + 'px';
          coin.animate([
            { transform: 'scale(0.3)', opacity: 0 },
            { transform: 'translate(' + side + 'px, ' + (-22 - (i % 3) * 14) + 'px) scale(1.1)', opacity: 1, offset: 0.28, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' },
            { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.75)', opacity: 1 },
          ], { duration: 820, delay: i * 55, easing: 'ease-out', fill: 'both' });
          layer.append(coin);
        }
        document.body.append(layer);
        flight = layer;
        setTimeout(() => wallet.classList.add('is-paid'), 760);
        setTimeout(() => {
          layer.remove();
          wallet.classList.remove('is-paid');
        }, 1500);
      }, 520);
    }

    const CONFETTI_COLORS = ['#ffcf4d', '#ff5b77', '#4ce8ff', '#62f798', '#c98bff', '#ff9a44'];

    /** Konfeti CSS ringan untuk merayakan kemenangan tanpa memakai loop JS. */
    function confettiLayer() {
      const wrap = el('div', { class: 'overlay-confetti', 'aria-hidden': 'true' });
      for (let i = 0; i < 16; i++) {
        const piece = el('i');
        piece.style.setProperty('--x', ((i * 6.4 + (i % 3) * 1.7) % 96 + 2).toFixed(1) + '%');
        piece.style.setProperty('--d', ((i % 6) * 0.08).toFixed(2) + 's');
        piece.style.setProperty('--t', (1.15 + (i % 4) * 0.18).toFixed(2) + 's');
        piece.style.setProperty('--r', ((i % 2 ? 1 : -1) * (140 + (i % 5) * 45)) + 'deg');
        piece.style.setProperty('--c', CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
        wrap.append(piece);
      }
      return wrap;
    }

    function showOverlay({ kind, title, message, badge, hype, bossWin, score, gold, primary, onPrimary, withOptions, withRestart, stars }) {
      const card = el('div', { class: 'overlay-card', 'data-boss-win': bossWin ? 'true' : false });
      const cheer = kind === 'win' || Boolean(score && score.record);
      if (cheer && !Supis.reducedMotion) card.append(confettiLayer());
      if (badge) card.append(el('p', { class: 'overlay-badge' }, badge));
      const crest = kind === 'ready' && gameIcon();
      card.append(el('h2', { class: 'overlay-title' }, crest ? [crest, el('span', {}, title)] : title));
      if (kind === 'win' && stars) card.append(starRow(stars));
      if (hype && hype.length) {
        card.append(el('div', { class: 'overlay-hype' }, hype.map((item) => el('span', { class: 'hype-chip', 'data-tone': item.tone }, item.text))));
      }
      if (campaign && !duel.active) card.append(campaign.panel(kind, stars));
      if (score) card.append(scoreBoard(score));
      if (message) card.append(el('p', { class: 'overlay-text' }, message));
      if (arena && kind === 'ready') card.append(arena.picker());
      if (kind === 'ready' && game.scores.length === 1 && Supis.scores.best(config.id) !== null) {
        card.append(el('p', { class: 'overlay-best' }, [game.scores[0].label + ' ', el('b', {}, Supis.scores.text(config.id))]));
      }
      const prize = gold ? goldLine(gold) : null;
      if (prize) card.append(prize);
      if (withOptions) card.append(...optionDefs.map(optionField));
      if (withOptions && Supis.skins && Supis.skins.list(config.id).length) card.append(skinLink());

      const main = el('button', { class: 'btn btn-primary', type: 'button', 'data-action': 'primary', html: icon('play') + '<span>' + primary + '</span>' });
      main.addEventListener('click', () => {
        if (performance.now() < guardUntil) return;
        onPrimary();
      });
      const actions = el('div', { class: 'overlay-actions' }, main);
      if (withRestart) {
        const again = el('button', { class: 'btn', type: 'button', 'data-action': 'overlay-restart', html: icon('restart') + '<span>' + (campaign ? 'Ulang' : 'Restart') + '</span>' });
        again.addEventListener('click', () => {
          if (performance.now() >= guardUntil) begin('restart');
        });
        actions.append(again);
      }
      if (kind !== 'ready' && !(arena && arena.active)) {
        actions.append(el('a', { class: 'btn', href: '../index.html', html: icon('home') + '<span>Beranda</span>' }));
      }
      card.append(actions);
      if (arena && kind === 'ready') arena.label(main.querySelector('span'));
      overlay.replaceChildren(card);
      if (kind === 'ready' || cheer) overlay.prepend(el('div', { class: 'overlay-rays', 'aria-hidden': 'true', 'data-record': Boolean(score && score.record) }, el('i')));
      overlay.dataset.kind = kind;
      overlay.hidden = false;

      focusPrimary = () => {
        if (overlay.contains(main)) main.focus({ preventScroll: true });
      };
      clearTimeout(guardTimer);
      guardUntil = 0;
      if (kind === 'ready' || kind === 'paused') focusPrimary();
      else holdGuard();
      if (prize) flyGold(prize.querySelector('.gold-amount'));
    }

    /** Setelah game berakhir, tombol "Main lagi" baru aktif setelah pemain berhenti menekan sebentar,
        supaya tekanan yang tersisa dari permainan tidak langsung memulai ulang. */
    function holdGuard() {
      clearTimeout(guardTimer);
      guardUntil = performance.now() + END_GUARD_MS;
      guardTimer = setTimeout(focusPrimary, END_GUARD_MS);
    }

    function setState(next) {
      if (state === 'playing') playedMs += performance.now() - playingSince;
      playingSince = performance.now();
      state = next;
      root.dataset.state = next;
      bell = null;
      delete root.dataset.bell;
      if (next !== 'playing') keys.clear();
      if (pauseButton) {
        pauseButton.disabled = next !== 'playing' && next !== 'paused';
        setToolButton(pauseButton, next === 'paused' ? 'play' : 'pause', next === 'paused' ? 'Lanjut' : 'Jeda');
      }
      restartButton.disabled = next === 'ready';
      if (menuButton) menuButton.disabled = next === 'ready';
      resetConfirm();
    }

    function begin(reason) {
      if (!samePlayer()) return;
      clearTimeout(guardTimer);
      overlay.hidden = true;
      if (flight) flight.remove();
      setState('playing');
      playedMs = 0;
      sound.play('start');
      if (!Supis.bot) stage.focus({ preventScroll: true });
      config.onStart({ reason, options: Object.assign({}, options), level: !duel.active && campaign ? campaign.level : 1 });
    }

    function toReady() {
      setState('ready');
      if (config.onReady) config.onReady();
      if (arena && arena.active) {
        overlay.hidden = true;
        arena.lobby();
        return;
      }
      const intro = config.intro || {};
      showOverlay({
        kind: 'ready',
        title: intro.title || game.title,
        message: campaign && campaign.level > 1 ? '' : intro.text || game.tagline,
        primary: 'Start',
        onPrimary: start,
        withOptions: true,
      });
    }

    /** Tombol Start. Solo dengan centang layar penuh memakai layar penuh di atas, battle diurus arena. */
    function start() {
      const mode = overlay.querySelector('[name="arena-mode"]:checked');
      if (!arena || (mode && mode.value === 'solo')) {
        const box = overlay.querySelector('.arena-full input');
        if (box && box.checked) setFull(true);
        begin('start');
        return;
      }
      setFull(false, Boolean(mode && mode.value === 'ai'));
      arena.go();
    }

    function pause(force = false) {
      // Satu pemain tidak boleh menghentikan papan lawan atau kehilangan langkah saat berpindah tab.
      if (duel.active && arena.withFriend && force !== true) return;
      if (!config.pausable || state !== 'playing') return;
      setState('paused');
      if (!document.hidden && document.hasFocus()) sound.play('pause'); // jeda otomatis saat pindah tab tidak berbunyi
      if (config.onPause) config.onPause();
      if (arena) arena.paused(true);
      showOverlay({
        kind: 'paused',
        title: 'Jeda',
        message: arena && arena.note ? arena.note : campaign ? '' : 'Permainan berhenti sementara.',
        primary: 'Lanjut',
        onPrimary: resume,
        withRestart: !(arena && arena.active),
      });
    }

    function resume() {
      if (state !== 'paused') return;
      if (duel.active && arena.withFriend && !arena.canResume) return;
      overlay.hidden = true;
      setState('playing');
      sound.play('resume');
      stage.focus({ preventScroll: true });
      if (config.onResume) config.onResume();
      if (arena) arena.paused(false);
    }

    /** Satu ronde battle: benih acak, level, dan pilihan yang sama untuk kedua pemain. Pilihan solo tidak ikut berubah. */
    function beginBattle({ seed, level, options: given }) {
      roundSeed = seed >>> 0;
      Supis.seed(seed);
      Object.assign(options, given);
      // Duel dicatat sebagai pertandingan. Ia tidak membuka misi, mencetak rekor solo, atau memberi bintang.
      counted = duel.active ? false : campaign ? campaign.force(level) : true;
      begin('battle');
    }

    const hudScore = () => ('score' in hudValues ? readNumber(hudValues.score) : campaign ? 0 : null);

    /** Bel battle. Kendali berhenti, tetapi gerak yang sudah berjalan boleh selesai sebentar: animasi skakmat, bola yang
        masih melayang, atau kereta terakhir. Bila berujung menang, rondenya tetap tuntas.
        true selama masih ditunggu. Sesudahnya panggil timeUp(). */
    function lastCall() {
      if (!campaign || !hasLoop || state !== 'playing') return false;
      if (!bell) {
        bell = { until: performance.now() + LAST_CALL, score: hudScore() };
        root.dataset.bell = 'true';
        keys.clear();
        // Lepaskan seretan dan tombol yang masih ditahan, sama seperti jeda lalu lanjut.
        if (config.onPause) config.onPause();
        if (config.onResume) config.onResume();
      }
      return performance.now() < bell.until;
    }

    for (const type of ['pointerdown', 'pointermove', 'touchstart', 'click']) {
      window.addEventListener(type, (event) => {
        if (bell && frame.contains(event.target)) event.stopImmediatePropagation();
      }, true);
    }

    /** Waktu battle habis: skor saat ini jadi hasil rondenya. */
    function timeUp() {
      if (state !== 'playing' && state !== 'paused') return;
      if (state === 'playing' && config.onPause) config.onPause();
      if (state === 'paused') setState('playing');
      const score = hudScore();
      finish({ result: campaign ? 'lose' : 'over', title: 'Waktu habis', score, track: score !== null });
    }

    /** Angka dari nilai HUD: 1200, '1.200', atau '2/3' (diambil depannya). */
    function readNumber(value) {
      if (typeof value === 'number') return isFinite(value) ? Math.round(value) : 0;
      const digits = String(value).split('/')[0].replace(/\D/g, '');
      return digits ? Number(digits) : 0;
    }

    /** Akhiri ronde: { result: 'win'|'lose'|'draw'|'over', title, message, score, scoreKey, mode, seconds, track }
        mode  : mode atau tingkat untuk riwayat, bawaan: pilihan pertama di options
        seconds: lama bermain, bawaan: waktu ronde tanpa jeda
        track : false bila ronde ini tidak perlu masuk riwayat */
    function finish(end) {
      if (state !== 'playing') return false;
      // Sesudah bel hanya kemenangan yang mengubah hasil. Skornya tidak pernah lebih kecil dari saat bel berbunyi.
      if (bell && end.result !== 'win') end = { result: 'lose', title: 'Waktu habis', score: Math.max(bell.score, end.score || 0) };
      setState('over');
      if (!samePlayer()) return false;
      const won = !duel.active && campaign && end.result === 'win';
      const stars = won ? Math.min(3, Math.max(1, Math.floor(end.stars) || 1)) : 0;
      const inBattle = Boolean(arena && arena.active);
      if (!inBattle) {
        if (end.result === 'win') winStreak += 1;
        else if (end.result === 'lose' || end.result === 'over') winStreak = 0;
      }
      let gold = 0;
      if (end.track !== false && counted) {
        const detail = {
          id: Supis.uid(),
          game: config.id,
          mode: campaign ? 'lv' + campaign.level + '-s' + stars : end.mode || (optionDefs.length ? options[optionDefs[0].id] : ''),
          result: end.result,
          score: typeof end.score === 'number' ? end.score : null,
          seconds: typeof end.seconds === 'number' ? end.seconds : Math.round(playedMs / 1000),
          at: new Date().toISOString(),
        };
        gold = Supis.goldFor(detail);
        document.dispatchEvent(new CustomEvent('supis:finish', { detail })); // dicatat oleh account.js
      }
      const isBossWin = Boolean(won && campaign.level % 10 === 0);
      const isRecord = counted && typeof end.score === 'number' && Supis.scores.submit(end.scoreKey || config.id, end.score);
      const finishSound = isBossWin
        ? 'boss'
        : isRecord
          ? 'record'
          : !inBattle && won && stars === 3
            ? 'boss'
            : !inBattle && end.result === 'win' && winStreak >= 2
              ? 'streak'
              : { win: 'win', draw: 'draw' }[end.result] || 'lose';
      if (!duel.active) sound.play(finishSound);
      if (inBattle) {
        overlay.hidden = true;
        arena.finished({ result: end.result, title: end.title, message: end.message, score: end.score, seconds: typeof end.seconds === 'number' ? end.seconds : Math.round(playedMs / 1000), gold, stars, isRecord });
        return isRecord;
      }
      const hype = [];
      if (end.result === 'win') {
        if (isBossWin) hype.push({ tone: 'boss', text: '👑 Ujian Babak Tuntas!' });
        if (winStreak >= 2) hype.push({ tone: 'streak', text: '🔥 Rentetan ' + winStreak + '× Menang!' });
      }
      showOverlay({
        kind: end.result,
        title: end.title,
        message: end.message,
        badge: isRecord ? 'Rekor baru!' : '',
        hype,
        bossWin: isBossWin,
        score: typeof end.score === 'number' && 'score' in hudValues ? { value: end.score, best: Supis.scores.text(end.scoreKey || config.id), record: isRecord } : null,
        gold,
        stars,
        primary: won ? (campaign.last ? 'Pilih level' : 'Lanjut ke level ' + (campaign.level + 1)) : 'Main lagi',
        onPrimary: won ? (campaign.last ? campaign.open : campaign.next) : () => begin('again'),
        withRestart: won,
        withOptions: true,
      });
      return isRecord;
    }

    /* Konfirmasi dua ketukan untuk game yang progresnya sayang bila hilang */
    function resetConfirm() {
      clearTimeout(confirmTimer);
      for (const [button, iconName, label] of [[restartButton, 'restart', 'Restart'], [menuButton, 'menu', menuLabel]]) {
        if (!button || !button.dataset.confirm) continue;
        delete button.dataset.confirm;
        setToolButton(button, iconName, label);
      }
    }

    function confirmed(button, action) {
      const inProgress = state === 'playing' || state === 'paused';
      if (!config.confirmRestart || !inProgress || button.dataset.confirm) {
        action();
        return;
      }
      resetConfirm();
      sound.play('click');
      button.dataset.confirm = 'true';
      setToolButton(button, button.dataset.action, 'Yakin?');
      confirmTimer = setTimeout(resetConfirm, 2500);
    }

    /* Input: keyboard dan tombol sentuh masuk lewat jalur yang sama */
    function press(code, info) {
      if (state !== 'playing' || bell) return false;
      keys.add(code);
      let handled = false;
      for (const handler of keyHandlers) handled = handler(code, info) === true || handled;
      return handled;
    }

    const isTyping = (node) => Boolean(node.closest && node.closest('textarea, select, input:not([type="radio"], [type="checkbox"]), [contenteditable]'));

    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (full && event.code === 'Escape' && !event.repeat && state !== 'playing' && !document.querySelector('dialog[open]')) {
        setFull(false);
        event.preventDefault();
        return;
      }
      if (config.pausable && !isTyping(event.target) && (event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) {
        if (state === 'playing') pause();
        else if (state === 'paused') resume();
        else return;
        event.preventDefault();
        return;
      }
      // Biarkan Enter dan Spasi mengaktifkan tombol atau tautan yang sedang fokus.
      const onControl = event.target.closest && event.target.closest('button, a, input, select, textarea');
      if (onControl && (event.code === 'Enter' || event.code === 'Space')) {
        if (event.repeat && overlay.contains(onControl)) event.preventDefault();
        return;
      }
      if (state === 'over' && GAME_KEYS.includes(event.code)) {
        event.preventDefault(); // jangan menggulir halaman
        if (performance.now() < guardUntil) holdGuard();
        return;
      }
      const used = press(event.code, { repeat: event.repeat, virtual: false, key: event.key });
      // Selama bermain, Spasi dan panah tidak menggulir halaman walau gamenya tidak memakainya.
      if (used || (state === 'playing' && !onControl && GAME_KEYS.includes(event.code))) event.preventDefault();
      else if (event.code === 'KeyF' && !event.repeat && !isTyping(event.target) && !document.querySelector('dialog[open]')) setFull(!full); // game yang memakai F didahulukan
    });
    window.addEventListener('pointerdown', () => {
      if (state === 'over' && performance.now() < guardUntil) holdGuard();
    });
    document.addEventListener('supis:pause', pause); // dikirim navigasi saat menu dibuka
    window.addEventListener('keyup', (event) => keys.delete(event.code));
    if (!Supis.bot) {
      window.addEventListener('blur', () => {
        keys.clear();
        pause();
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) pause();
      });
    }

    /** Tombol layar sentuh yang bertindak sebagai tombol keyboard: [{ code, label, icon }] */
    function touchControls(buttons, layout) {
      const group = el('div', { class: 'touch-controls', 'data-layout': layout || 'row' });
      for (const def of buttons) {
        const button = el('button', { class: 'touch-btn', type: 'button', tabindex: '-1', 'data-code': def.code, 'aria-label': def.label, html: icon(def.icon) });
        const release = () => {
          keys.delete(def.code);
          button.classList.remove('is-down');
        };
        button.addEventListener('pointerdown', (event) => {
          event.preventDefault();
          if (button.setPointerCapture) {
            try {
              button.setPointerCapture(event.pointerId);
            } catch (err) {
              /* pointer sudah dilepas */
            }
          }
          button.classList.add('is-down');
          press(def.code, { repeat: false, virtual: true, key: '' });
        });
        button.addEventListener('pointerup', release);
        button.addEventListener('pointercancel', release);
        button.addEventListener('lostpointercapture', release);
        button.addEventListener('contextmenu', (event) => event.preventDefault());
        group.append(button);
      }
      controls.append(group);
      return group;
    }

    /** update(dt) berjalan 60x per detik hanya saat bermain. render(waktu, alpha) berjalan tiap frame. */
    let hasLoop = false;
    function loop(update, render) {
      hasLoop = true;
      let last = performance.now();
      let pending = 0;
      function frameTick(now) {
        const elapsed = Math.min(0.1, Math.max(0, (now - last) / 1000));
        last = now;
        if (state === 'playing') {
          pending += elapsed;
          while (pending >= STEP - 1e-6 && state === 'playing') {
            if (thinker && !bell) think(STEP);
            if (state !== 'playing') break;
            update(STEP);
            pending -= STEP;
          }
        } else {
          pending = 0;
        }
        // Bagian langkah yang belum dihitung (0..1), supaya gambar tetap mulus di layar 90 atau 120 Hz.
        Math.random = trueRandom;
        render(now / 1000, state === 'playing' ? Math.max(0, pending / STEP) : 1);
        Math.random = dealt;
        requestAnimationFrame(frameTick);
      }
      requestAnimationFrame(frameTick);
    }

    /* ---------- AI ---------- */

    const ai = Supis.bot && {
      level: Supis.bot.level,
      skill: Supis.bot.skill,
      rand: Supis.randomFrom(Date.now()),
      /** Ketuk tombol keyboard sekali. */
      press(code) {
        const used = press(code, { repeat: false, virtual: true, key: '' });
        keys.delete(code);
        return used;
      },
      /** Tahan (true) atau lepas (false) tombol, untuk game yang membaca shell.keys. */
      hold(code, down) {
        if (!down) keys.delete(code);
        else if (!keys.has(code)) press(code, { repeat: false, virtual: true, key: '' });
      },
    };

    function think(dt) {
      try {
        thinker(dt, ai);
      } catch (err) {
        console.error('AI ' + config.id, err);
      }
    }

    // Game tanpa shell.loop (Sudoku, Tic Tac Toe) berpikir 10 kali per detik.
    if (ai) setInterval(() => {
      if (!hasLoop && thinker && state === 'playing') think(0.1);
    }, 100);

    const host = {
      root, stage, frame, toolbar, game, campaign, options, optionDefs, hudValues, readNumber,
      begin, beginBattle, lastCall, timeUp, pause, resume, toReady,
      endDuel(result) {
        if (!duel.active || (state !== 'playing' && state !== 'paused')) return;
        if (state === 'paused') setState('playing');
        finish({ result, track: false });
      },
      get state() { return state; },
      get canThink() { return Boolean(thinker); },
      get level() { return campaign ? campaign.level : 1; },
      get streak() { return winStreak; },
    };

    const shell = {
      /** Otak AI untuk mode Lawan AI: think(dt, { level, skill, rand, press, hold }). Lihat docs/V8.md. */
      bot(fn) {
        if (ai) thinker = fn;
      },
      duel,
      /** Pertandingan bersama. publish/listen menyimpan aksi, send/onData untuk gerak real-time. */
      net: {
        /** true: ronde ini lawan teman. */
        get active() { return Boolean(arena && arena.withFriend); },
        /** Pemain yang jalan duluan. Bergantian tiap ronde. */
        get first() { return Boolean(arena && arena.first); },
        /** Kirim keadaan (objek kecil) ke teman. Yang terbaru menggantikan yang lama. */
        publish(data) { if (arena) arena.publish(data); },
        /** fn(data) dipanggil saat keadaan teman berubah pada ronde yang sama. */
        listen(fn) { if (arena) arena.listen(fn); },
        send(data) { return Boolean(arena && arena.send(data)); },
        onData(fn) { if (arena && arena.onData) arena.onData(fn); },
      },
      get level() { return !duel.active && campaign ? campaign.level : 1; },
      get streak() { return winStreak; },
      root,
      stage,
      controls,
      options,
      keys,
      touchControls,
      loop,
      finish,
      pause,
      get state() {
        return state;
      },
      setHud(id, value) {
        hudValues[id] = value;
        if (arena) arena.hud(id, value);
        const text = typeof value === 'number' ? Supis.formatNumber(value) : String(value);
        if (hudNodes[id].textContent !== text) hudNodes[id].textContent = text;
      },
      /** Nilai sementara untuk battle, bagi game yang HUD-nya tidak memuat Skor (Sudoku). */
      live(value) {
        hudValues.live = value;
        if (arena) arena.hud('live', value);
      },
      onKey(handler) {
        keyHandlers.push(handler);
      },
      /** Panggil sekali setelah game siap: menampilkan layar Start. */
      ready: toReady,
    };
    if (Supis.battle) arena = Supis.battle.attach(host);
    return shell;
  };
})();
