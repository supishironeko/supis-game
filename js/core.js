/* Inti SUPIS GAME: penyimpanan, rekor, ikon, dan "shell" yang membungkus setiap game.
   Kontrak lengkapnya ada di docs/ARCHITECTURE.md. */
(function () {
  'use strict';

  const Supis = (window.Supis = window.Supis || {});

  Supis.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Penyimpanan ---------- */

  // LocalStorage bisa diblokir (mode privat), jadi selalu ada cadangan di memori.
  const memory = {};
  Supis.store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem('supis:' + key);
        if (raw !== null) return JSON.parse(raw);
      } catch (err) {
        /* pakai memori */
      }
      return key in memory ? memory[key] : fallback;
    },
    set(key, value) {
      memory[key] = value;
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

  /** Gold untuk satu ronde, dihitung dari entri riwayatnya. Rumus yang sama ada di backend/Code.gs. */
  Supis.goldFor = function (entry) {
    const game = Supis.games.find((item) => item.id === entry.game);
    const rule = game && game.gold;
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

  /** Pasang game ke elemen #game. Lihat docs/ARCHITECTURE.md untuk semua opsi. */
  Supis.mount = function (config) {
    const { el, icon, sound } = Supis;
    const root = document.getElementById('game');
    const game = Supis.games.find((item) => item.id === config.id);
    const optionDefs = config.options || [];
    const options = {};
    const hudNodes = {};
    const keyHandlers = [];
    const keys = new Set();

    let state = 'ready';
    let playedMs = 0; // waktu bermain ronde ini, tanpa jeda
    let playingSince = 0;
    let guardUntil = 0;
    let guardTimer = 0;
    let focusPrimary = null;
    let confirmTimer = 0;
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
    const menuButton = optionDefs.length ? toolButton('menu', menuLabel, () => confirmed(menuButton, () => {
      sound.play('click');
      toReady();
    })) : null;
    const levelButton = campaign && toolButton('levels', 'Level', () => {
      pause();
      campaign.open();
    });
    const toolbar = el('div', { class: 'toolbar' }, [pauseButton, restartButton, menuButton, levelButton].filter(Boolean));

    const stage = el('div', { class: 'stage', tabindex: '-1' });
    const overlay = el('div', { class: 'overlay' });
    const frame = el('div', { class: 'stage-frame' }, [stage, overlay]);
    const controls = el('div', { class: 'controls' });
    root.classList.add('game-shell');
    root.append(el('div', { class: 'game-bar' }, [hud, toolbar]), frame, controls);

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

    function showOverlay({ kind, title, message, badge, gold, primary, onPrimary, withOptions, withRestart, stars }) {
      const card = el('div', { class: 'overlay-card' });
      if (badge) card.append(el('p', { class: 'overlay-badge' }, badge));
      card.append(el('h2', { class: 'overlay-title' }, title));
      if (campaign) card.append(campaign.panel(kind, stars));
      if (message) card.append(el('p', { class: 'overlay-text' }, message));
      if (gold) card.append(goldLine(gold));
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
      if (kind !== 'ready') {
        actions.append(el('a', { class: 'btn', href: '../index.html', html: icon('home') + '<span>Beranda</span>' }));
      }
      card.append(actions);
      overlay.replaceChildren(card);
      overlay.dataset.kind = kind;
      overlay.hidden = false;

      focusPrimary = () => {
        if (overlay.contains(main)) main.focus({ preventScroll: true });
      };
      clearTimeout(guardTimer);
      guardUntil = 0;
      if (kind === 'ready' || kind === 'paused') focusPrimary();
      else holdGuard();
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
      setState('playing');
      playedMs = 0;
      sound.play('start');
      stage.focus({ preventScroll: true });
      config.onStart({ reason, options: Object.assign({}, options), level: campaign ? campaign.level : 1 });
    }

    function toReady() {
      setState('ready');
      if (config.onReady) config.onReady();
      const intro = config.intro || {};
      showOverlay({
        kind: 'ready',
        title: intro.title || game.title,
        message: campaign && campaign.level > 1 ? '' : intro.text || game.tagline,
        primary: 'Start',
        onPrimary: () => begin('start'),
        withOptions: true,
      });
    }

    function pause() {
      if (!config.pausable || state !== 'playing') return;
      setState('paused');
      if (!document.hidden && document.hasFocus()) sound.play('pause'); // jeda otomatis saat pindah tab tidak berbunyi
      if (config.onPause) config.onPause();
      showOverlay({
        kind: 'paused',
        title: 'Jeda',
        message: campaign ? '' : 'Permainan berhenti sementara.',
        primary: 'Lanjut',
        onPrimary: resume,
        withRestart: true,
      });
    }

    function resume() {
      if (state !== 'paused') return;
      overlay.hidden = true;
      setState('playing');
      sound.play('resume');
      stage.focus({ preventScroll: true });
      if (config.onResume) config.onResume();
    }

    /** Akhiri ronde: { result: 'win'|'lose'|'draw'|'over', title, message, score, scoreKey, mode, seconds, track }
        mode  : mode atau tingkat untuk riwayat, bawaan: pilihan pertama di options
        seconds: lama bermain, bawaan: waktu ronde tanpa jeda
        track : false bila ronde ini tidak perlu masuk riwayat */
    function finish(end) {
      if (state !== 'playing') return false;
      setState('over');
      if (!samePlayer()) return false;
      const won = campaign && end.result === 'win';
      const stars = won ? Math.min(3, Math.max(1, Math.floor(end.stars) || 1)) : 0;
      let gold = 0;
      if (end.track !== false) {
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
      const isRecord = typeof end.score === 'number' && Supis.scores.submit(end.scoreKey || config.id, end.score);
      sound.play(isRecord ? 'record' : { win: 'win', draw: 'draw' }[end.result] || 'lose');
      showOverlay({
        kind: end.result,
        title: end.title,
        message: end.message,
        badge: isRecord ? 'Rekor baru!' : '',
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
      if (state !== 'playing') return false;
      keys.add(code);
      let handled = false;
      for (const handler of keyHandlers) handled = handler(code, info) === true || handled;
      return handled;
    }

    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (config.pausable && (event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) {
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
      if (press(event.code, { repeat: event.repeat, virtual: false, key: event.key })) event.preventDefault();
    });
    window.addEventListener('pointerdown', () => {
      if (state === 'over' && performance.now() < guardUntil) holdGuard();
    });
    document.addEventListener('supis:pause', pause); // dikirim navigasi saat menu dibuka
    window.addEventListener('keyup', (event) => keys.delete(event.code));
    window.addEventListener('blur', () => {
      keys.clear();
      pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
    });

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
    function loop(update, render) {
      let last = performance.now();
      let pending = 0;
      function frameTick(now) {
        const elapsed = Math.min(0.1, Math.max(0, (now - last) / 1000));
        last = now;
        if (state === 'playing') {
          pending += elapsed;
          while (pending >= STEP - 1e-6 && state === 'playing') {
            update(STEP);
            pending -= STEP;
          }
        } else {
          pending = 0;
        }
        // Bagian langkah yang belum dihitung (0..1), supaya gambar tetap mulus di layar 90 atau 120 Hz.
        render(now / 1000, state === 'playing' ? Math.max(0, pending / STEP) : 1);
        requestAnimationFrame(frameTick);
      }
      requestAnimationFrame(frameTick);
    }

    const shell = {
      get level() { return campaign ? campaign.level : 1; },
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
        const text = typeof value === 'number' ? Supis.formatNumber(value) : String(value);
        if (hudNodes[id].textContent !== text) hudNodes[id].textContent = text;
      },
      onKey(handler) {
        keyHandlers.push(handler);
      },
      /** Panggil sekali setelah game siap: menampilkan layar Start. */
      ready: toReady,
    };
    return shell;
  };
})();
